"""SearchBox semantic search API (FastAPI).

Endpoints:
  GET /              -> service banner
  GET /health        -> health + index status
  GET /fetch/search  -> cosine-similarity semantic search
"""
from __future__ import annotations

from fastapi import FastAPI, Query
from fastapi.middleware.cors import CORSMiddleware

from config import model_name
from embedding_model import EmbeddingModel
from index_loader import SearchIndex, load_index
from schemas import HealthResponse, SearchResponse
from search import cosine_search

app = FastAPI(title="SearchBox Search", version="0.1.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["GET"],
    allow_headers=["*"],
)

model = EmbeddingModel()
index: SearchIndex = SearchIndex()


@app.on_event("startup")
def _startup() -> None:
    global index
    index = load_index()
    if index.loaded:
        # Warm the model so the first query is fast.
        try:
            model.embed_query("warmup")
        except Exception as exc:  # pragma: no cover - model optional at boot
            print(f"[searchbox] model warmup skipped: {exc}")


@app.get("/")
def root() -> dict:
    return {
        "name": "SearchBox Search",
        "model": model.name,
        "indexLoaded": index.loaded,
        "chunkCount": index.count,
        "search": "/fetch/search?q=...&topK=10&theme=...",
    }


@app.get("/health", response_model=HealthResponse)
def health() -> HealthResponse:
    return HealthResponse(
        status="ok",
        model=model.name,
        indexLoaded=index.loaded,
        chunkCount=index.count,
    )


@app.get("/fetch/search", response_model=SearchResponse)
def search(
    q: str = Query(..., min_length=1, description="search query"),
    topK: int = Query(10, ge=1, le=100),
    theme: str | None = Query(None),
) -> SearchResponse:
    if not index.loaded:
        return SearchResponse(query=q, model=model.name, topK=topK, theme=theme, results=[])
    query_vec = model.embed_query(q)
    results = cosine_search(index, query_vec, top_k=topK, theme=theme)
    return SearchResponse(
        query=q,
        model=model_name(),
        topK=topK,
        theme=theme,
        results=results,
    )
