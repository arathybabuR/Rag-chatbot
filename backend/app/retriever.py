from typing import List

from langchain.schema import Document
from langchain_chroma import Chroma
from rank_bm25 import BM25Okapi

from .config import settings
from .ingest import get_embeddings


def get_vectorstore(collection_name: str) -> Chroma:
    return Chroma(
        collection_name=collection_name,
        embedding_function=get_embeddings(),
        persist_directory=settings.chroma_persist_dir,
    )


def hybrid_retrieve(query: str, collection_name: str = "default") -> List[Document]:
    vectorstore = get_vectorstore(collection_name)

    # --- Semantic search via ChromaDB ---
    semantic_docs = vectorstore.similarity_search(query, k=settings.retrieval_k)

    # --- BM25 keyword search over stored corpus ---
    raw = vectorstore.get()
    corpus_texts = raw.get("documents", [])
    corpus_metas = raw.get("metadatas", []) or [{}] * len(corpus_texts)

    if not corpus_texts:
        return semantic_docs

    tokenized = [text.split() for text in corpus_texts]
    bm25 = BM25Okapi(tokenized)
    scores = bm25.get_scores(query.split())

    top_indices = sorted(range(len(scores)), key=lambda i: scores[i], reverse=True)[
        : settings.retrieval_k
    ]
    bm25_docs = [
        Document(page_content=corpus_texts[i], metadata=corpus_metas[i])
        for i in top_indices
    ]

    # --- Reciprocal Rank Fusion to merge both lists ---
    return _rrf_merge(semantic_docs, bm25_docs)[: settings.top_k]


def _rrf_merge(
    list_a: List[Document], list_b: List[Document], k: int = 60
) -> List[Document]:
    scores: dict[str, float] = {}
    doc_map: dict[str, Document] = {}

    for rank, doc in enumerate(list_a):
        key = doc.page_content[:120]
        scores[key] = scores.get(key, 0) + 1 / (k + rank + 1)
        doc_map[key] = doc

    for rank, doc in enumerate(list_b):
        key = doc.page_content[:120]
        scores[key] = scores.get(key, 0) + 1 / (k + rank + 1)
        doc_map[key] = doc

    return [doc_map[key] for key in sorted(scores, key=scores.__getitem__, reverse=True)]
