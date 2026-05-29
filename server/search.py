"""Cosine-similarity search over the in-memory index."""
from __future__ import annotations

from typing import List, Optional

import numpy as np

from index_loader import SearchIndex
from schemas import SearchResult


def _snippet(text: str, max_len: int = 240) -> str:
    # chunk content is "Title — Heading\n\n<body>"; show the body.
    parts = text.split("\n\n", 1)
    body = parts[1] if len(parts) == 2 else text
    body = " ".join(body.split())
    return body[:max_len].rstrip() + ("…" if len(body) > max_len else "")


def cosine_search(
    index: SearchIndex,
    query_vec: np.ndarray,
    top_k: int = 10,
    theme: Optional[str] = None,
) -> List[SearchResult]:
    if not index.loaded:
        return []

    # Restrict the candidate rows by theme when requested.
    if theme:
        rows = index.by_theme.get(theme)
        if rows is None or len(rows) == 0:
            return []
        sub = index.matrix[rows]
    else:
        rows = None
        sub = index.matrix

    # query_vec is normalized; rows are normalized -> dot product == cosine.
    scores = sub @ query_vec  # (M,)
    k = min(top_k, scores.shape[0])
    # argpartition for top-k, then sort those k by score desc.
    top_idx = np.argpartition(-scores, k - 1)[:k]
    top_idx = top_idx[np.argsort(-scores[top_idx])]

    results: List[SearchResult] = []
    for rank, local_i in enumerate(top_idx, start=1):
        global_i = int(rows[local_i]) if rows is not None else int(local_i)
        ch = index.chunks[global_i]
        results.append(
            SearchResult(
                rank=rank,
                score=round(float(scores[local_i]), 4),
                theme=ch["theme"],
                title=ch["title"],
                fileName=ch["fileName"],
                heading=ch.get("heading"),
                snippet=_snippet(ch["content"]),
                fetchPath=ch["fetchPath"],
                fetchUrl=ch["fetchUrl"],
                docPath=ch["docPath"],
            )
        )
    return results
