"""Embed data/embeddings/chunks.json -> data/embeddings/vectors.json (local model).

Run after `npm run embeddings:build` has produced chunks.json (the Node script also
invokes this automatically). Standalone usage:

    cd server && pip install -r requirements.txt && cd ..
    python3 server/embed_chunks.py
"""
from __future__ import annotations

import json
from datetime import datetime, timezone

from config import chunks_path, manifest_path, model_name, vectors_path
from embedding_model import EmbeddingModel


def main() -> None:
    cpath = chunks_path()
    if not cpath.exists():
        raise SystemExit(
            f"chunks not found at {cpath}. Run `npm run embeddings:build` first."
        )

    chunks = json.loads(cpath.read_text())
    if not chunks:
        raise SystemExit("chunks.json is empty.")

    print(f"[searchbox] loading model: {model_name()}")
    model = EmbeddingModel()
    model.load()
    dim = model.dimensions

    texts = [c["content"] for c in chunks]
    print(f"[searchbox] embedding {len(texts)} chunks (dim={dim}) …")
    embeddings = model.embed_documents(texts, batch_size=64)

    vectors = [
        {"chunkId": c["id"], "embedding": emb}
        for c, emb in zip(chunks, embeddings)
    ]
    vpath = vectors_path()
    vpath.parent.mkdir(parents=True, exist_ok=True)
    vpath.write_text(json.dumps(vectors))

    manifest = {
        "model": model_name(),
        "createdAt": datetime.now(timezone.utc).isoformat(),
        "chunkCount": len(chunks),
        "dimensions": dim,
        "vectorsBuilt": True,
    }
    mpath = manifest_path()
    existing = {}
    if mpath.exists():
        try:
            existing = json.loads(mpath.read_text())
        except Exception:
            existing = {}
    existing.update(manifest)
    mpath.write_text(json.dumps(existing, indent=2))

    print(f"[searchbox] wrote {len(vectors)} vectors -> {vpath}")
    print(f"[searchbox] updated manifest -> {mpath}")


if __name__ == "__main__":
    main()
