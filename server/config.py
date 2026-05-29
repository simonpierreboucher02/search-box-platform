"""Shared configuration + paths for the SearchBox semantic search backend."""
from __future__ import annotations

import os
from pathlib import Path

# Repo root = parent of this server/ directory.
ROOT = Path(__file__).resolve().parent.parent

DEFAULT_MODEL = "sentence-transformers/all-MiniLM-L6-v2"


def model_name() -> str:
    return os.environ.get("SEARCHBOX_EMBEDDING_MODEL", DEFAULT_MODEL)


def _resolve(env_key: str, default_rel: str) -> Path:
    raw = os.environ.get(env_key)
    if raw:
        p = Path(raw)
        return p if p.is_absolute() else (Path.cwd() / p).resolve()
    return ROOT / default_rel


def chunks_path() -> Path:
    return _resolve("SEARCHBOX_EMBEDDING_CHUNKS_PATH", "data/embeddings/chunks.json")


def vectors_path() -> Path:
    return _resolve("SEARCHBOX_EMBEDDING_VECTORS_PATH", "data/embeddings/vectors.json")


def manifest_path() -> Path:
    return ROOT / "data" / "embeddings" / "manifest.json"


def domain() -> str:
    return os.environ.get("VITE_SEARCHBOX_DOMAIN", "https://www.search-box.ai").rstrip("/")
