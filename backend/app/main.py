import json
import uuid
from pathlib import Path
from typing import Dict, List

from fastapi import FastAPI, File, Form, HTTPException, UploadFile, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from .chain import build_chain, history_to_messages
from .ingest import ingest_documents, list_collections

UPLOAD_DIR = Path("./uploads")
UPLOAD_DIR.mkdir(exist_ok=True)

app = FastAPI(title="RAG Chatbot API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# session_id -> list of {human, ai} turns
sessions: Dict[str, List[dict]] = {}


# ── Models ────────────────────────────────────────────────────────────────────

class IngestURLRequest(BaseModel):
    urls: List[str]
    collection_name: str = "default"


class ChatRequest(BaseModel):
    message: str
    session_id: str
    collection_name: str = "default"


# ── Routes ────────────────────────────────────────────────────────────────────

@app.get("/health")
async def health():
    return {"status": "ok"}


@app.post("/session")
async def create_session():
    sid = str(uuid.uuid4())
    sessions[sid] = []
    return {"session_id": sid}


@app.get("/collections")
async def get_collections():
    return {"collections": list_collections()}


@app.post("/ingest/files")
async def ingest_files(
    files: List[UploadFile] = File(...),
    collection_name: str = Form("default"),
):
    saved_paths: List[str] = []
    for upload in files:
        dest = UPLOAD_DIR / upload.filename
        dest.write_bytes(await upload.read())
        saved_paths.append(str(dest))

    try:
        chunk_count = ingest_documents(file_paths=saved_paths, collection_name=collection_name)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))

    return {
        "message": f"Ingested {len(saved_paths)} file(s) → {chunk_count} chunks",
        "collection": collection_name,
    }


@app.post("/ingest/urls")
async def ingest_urls(req: IngestURLRequest):
    try:
        chunk_count = ingest_documents(urls=req.urls, collection_name=req.collection_name)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))

    return {
        "message": f"Ingested {len(req.urls)} URL(s) → {chunk_count} chunks",
        "collection": req.collection_name,
    }


# ── WebSocket streaming chat ──────────────────────────────────────────────────

@app.websocket("/ws/chat")
async def websocket_chat(websocket: WebSocket):
    await websocket.accept()
    try:
        while True:
            raw = await websocket.receive_text()
            data = json.loads(raw)

            session_id: str = data.get("session_id", "anon")
            message: str = data["message"]
            collection_name: str = data.get("collection_name", "default")

            if session_id not in sessions:
                sessions[session_id] = []

            history = history_to_messages(sessions[session_id])
            chain = build_chain(collection_name=collection_name)

            full_answer = ""
            source_documents = []

            async for chunk in chain.astream(
                {"question": message, "chat_history": history}
            ):
                if "answer" in chunk:
                    token = chunk["answer"]
                    full_answer += token
                    await websocket.send_text(json.dumps({"type": "token", "content": token}))
                if "source_documents" in chunk:
                    source_documents = chunk["source_documents"]

            sessions[session_id].append({"human": message, "ai": full_answer})

            sources = [
                {
                    "content": doc.page_content,
                    "source": doc.metadata.get("source", "Unknown"),
                    "page": doc.metadata.get("page", None),
                }
                for doc in source_documents
            ]
            await websocket.send_text(json.dumps({"type": "done", "sources": sources}))

    except WebSocketDisconnect:
        pass
    except Exception as e:
        await websocket.send_text(json.dumps({"type": "error", "content": str(e)}))
