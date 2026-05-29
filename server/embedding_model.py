"""Local embedding model wrapper.

Loads a sentence-transformers model once and produces L2-normalized embeddings,
so cosine similarity reduces to a dot product. The model name is configurable via
the SEARCHBOX_EMBEDDING_MODEL environment variable.
"""
from __future__ import annotations

from typing import List, Sequence

import numpy as np

from config import model_name


class EmbeddingModel:
    def __init__(self, name: str | None = None) -> None:
        self.name = name or model_name()
        self._model = None  # lazy-loaded

    def load(self) -> None:
        if self._model is None:
            # Imported lazily so the module can be inspected without the heavy dep.
            from sentence_transformers import SentenceTransformer

            self._model = SentenceTransformer(self.name)

    @property
    def dimensions(self) -> int:
        self.load()
        return int(self._model.get_sentence_embedding_dimension())

    def _encode(self, texts: Sequence[str], batch_size: int) -> np.ndarray:
        self.load()
        vecs = self._model.encode(
            list(texts),
            batch_size=batch_size,
            convert_to_numpy=True,
            normalize_embeddings=True,
            show_progress_bar=len(texts) > 256,
        )
        return np.asarray(vecs, dtype=np.float32)

    def embed_query(self, text: str) -> np.ndarray:
        """Return a single normalized (dim,) vector."""
        return self._encode([text], batch_size=1)[0]

    def embed_documents(
        self, texts: Sequence[str], batch_size: int = 64
    ) -> List[List[float]]:
        """Return normalized embeddings as plain lists (JSON-serializable)."""
        arr = self._encode(texts, batch_size=batch_size)
        return arr.tolist()
