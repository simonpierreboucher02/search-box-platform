"""Load chunks + vectors into memory for fast cosine search."""
from __future__ import annotations

import json
from dataclasses import dataclass, field
from typing import Dict, List

import numpy as np

from config import chunks_path, vectors_path


@dataclass
class SearchIndex:
    chunks: List[dict] = field(default_factory=list)
    matrix: np.ndarray | None = None  # (N, dim), L2-normalized rows
    by_theme: Dict[str, np.ndarray] = field(default_factory=dict)

    @property
    def loaded(self) -> bool:
        return self.matrix is not None and len(self.chunks) > 0

    @property
    def count(self) -> int:
        return len(self.chunks)


def load_index() -> SearchIndex:
    cpath, vpath = chunks_path(), vectors_path()
    if not cpath.exists() or not vpath.exists():
        return SearchIndex()

    chunks = json.loads(cpath.read_text())
    vectors = json.loads(vpath.read_text())

    # vectors.json: [{ "chunkId": str, "embedding": [float, ...] }]
    emb_by_id = {v["chunkId"]: v["embedding"] for v in vectors}

    rows: List[List[float]] = []
    kept: List[dict] = []
    for ch in chunks:
        emb = emb_by_id.get(ch["id"])
        if emb is None:
            continue
        rows.append(emb)
        kept.append(ch)

    if not rows:
        return SearchIndex()

    matrix = np.asarray(rows, dtype=np.float32)
    # Ensure rows are normalized (defensive; the model already normalizes).
    norms = np.linalg.norm(matrix, axis=1, keepdims=True)
    norms[norms == 0] = 1.0
    matrix = matrix / norms

    # Precompute per-theme row index arrays for fast filtering.
    by_theme: Dict[str, List[int]] = {}
    for i, ch in enumerate(kept):
        by_theme.setdefault(ch["theme"], []).append(i)

    return SearchIndex(
        chunks=kept,
        matrix=matrix,
        by_theme={k: np.asarray(v, dtype=np.int64) for k, v in by_theme.items()},
    )
