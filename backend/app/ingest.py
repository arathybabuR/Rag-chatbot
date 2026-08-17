from pathlib import Path
from typing import List, Optional

from langchain.schema import Document
from langchain.text_splitter import RecursiveCharacterTextSplitter
from langchain_community.document_loaders import (
    PyPDFLoader,
    Docx2txtLoader,
    TextLoader,
    CSVLoader,
    WebBaseLoader,
)
from langchain_chroma import Chroma
from langchain_google_genai import GoogleGenerativeAIEmbeddings

from .config import settings

LOADER_MAP = {
    ".pdf": PyPDFLoader,
    ".docx": Docx2txtLoader,
    ".txt": TextLoader,
    ".csv": CSVLoader,
}


def load_file(file_path: str) -> List[Document]:
    ext = Path(file_path).suffix.lower()
    loader_cls = LOADER_MAP.get(ext)
    if not loader_cls:
        raise ValueError(f"Unsupported file type: {ext}. Supported: {list(LOADER_MAP)}")
    return loader_cls(file_path).load()


def load_url(url: str) -> List[Document]:
    return WebBaseLoader(url).load()


def get_embeddings() -> GoogleGenerativeAIEmbeddings:
    return GoogleGenerativeAIEmbeddings(
        model=settings.gemini_embedding_model,
        google_api_key=settings.google_api_key,
    )


def ingest_documents(
    file_paths: Optional[List[str]] = None,
    urls: Optional[List[str]] = None,
    collection_name: str = "default",
) -> int:
    docs: List[Document] = []

    for path in file_paths or []:
        docs.extend(load_file(path))

    for url in urls or []:
        docs.extend(load_url(url))

    if not docs:
        raise ValueError("No documents provided.")

    splitter = RecursiveCharacterTextSplitter(
        chunk_size=settings.chunk_size,
        chunk_overlap=settings.chunk_overlap,
    )
    chunks = splitter.split_documents(docs)

    Chroma.from_documents(
        documents=chunks,
        embedding=get_embeddings(),
        collection_name=collection_name,
        persist_directory=settings.chroma_persist_dir,
    )

    return len(chunks)


def list_collections() -> List[str]:
    import chromadb
    client = chromadb.PersistentClient(path=settings.chroma_persist_dir)
    return [col.name for col in client.list_collections()]
