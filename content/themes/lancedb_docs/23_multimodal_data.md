# LanceDB
## 23. Multimodal Data

LanceDB is built as a **multimodal AI lakehouse**: it stores text, images, audio, video frames, and embeddings together in one table. The Lance format handles large binary blobs efficiently alongside scalar and vector columns, and CLIP-style embedding functions enable cross-modal search (e.g., find images with a text query). This topic covers storing and searching multimodal data.

### Storing Raw Bytes Alongside Vectors

A single table can hold the **raw asset** (image/audio bytes or a URI), its **embedding**, and **metadata** columns. This co-location means a vector hit immediately returns the underlying asset — no separate object lookup needed.

```python
import lancedb
import pyarrow as pa

schema = pa.schema([
    pa.field("id", pa.int64()),
    pa.field("caption", pa.string()),
    pa.field("image_bytes", pa.large_binary()),       # raw image data
    pa.field("vector", pa.list_(pa.float32(), 512)),  # CLIP embedding
])

db = lancedb.connect("./media_db")
table = db.create_table("images", schema=schema)
```

For very large assets, you may prefer storing a **URI** (path on object storage) instead of inlining bytes, keeping the table lean while still co-locating metadata and embeddings.

### Multimodal Embeddings with CLIP

Use a CLIP-style embedding function so text and images share an embedding space, enabling text-to-image and image-to-image search.

```python
from lancedb.embeddings import get_registry
from lancedb.pydantic import LanceModel, Vector

clip = get_registry().get("open-clip").create()

class Media(LanceModel):
    label: str
    image_uri: str = clip.SourceField()       # path/URL feeds the image encoder
    vector: Vector(clip.ndims()) = clip.VectorField()

db = lancedb.connect("./media_db")
table = db.create_table("media", schema=Media)
table.add([
    {"label": "beach", "image_uri": "imgs/beach.jpg"},
    {"label": "forest", "image_uri": "imgs/forest.jpg"},
])
```

### Cross-Modal Search

Because text and images live in the same space, you can query images using natural language:

```python
# Text query -> nearest images
hits = table.search("a sunny tropical shoreline").limit(5).to_pandas()
print(hits[["label", "_distance"]])
```

You can also search with an image (image-to-image) by embedding a query image and searching the same column.

### Working with Binary Columns

Reading back inlined bytes:

```python
row = table.search("forest").limit(1).to_list()[0]
img_bytes = row["image_bytes"]
with open("result.jpg", "wb") as f:
    f.write(img_bytes)
```

The Lance format's adaptive encodings and large-blob support (improved in recent file versions) make storing wide binary columns efficient without hurting scan/point-lookup performance.

### Video and Audio

- **Video** is typically handled frame-by-frame or clip-by-clip: extract frames/segments, embed each, and store with timestamps and a source-video reference. Vector search then retrieves the relevant moment.
- **Audio** follows the same pattern: embed segments with an audio model and store embeddings plus offsets.

```python
# Example row layout for video frames
{
  "video_id": "vid_001",
  "frame_ts": 12.5,           # seconds into the video
  "frame_uri": "frames/vid_001_00125.jpg",
  "vector": [...],            # frame embedding
}
```

### Multimodal RAG

Combining LanceDB with frameworks like LlamaIndex enables **multimodal RAG**, e.g., retrieving relevant video frames or images and feeding them (with text) to a vision-language model such as GPT-4V. LanceDB serves as the unified store and retriever across modalities.

### Best Practices

- Inline **small** assets; store **URIs** for large ones (big video files, high-res images).
- Keep **timestamps/offsets** for video/audio so retrieval maps back to the exact moment.
- Use **CLIP-style** functions for cross-modal search; pin the model version.
- Store modality and source metadata as **filterable scalar columns** (index them).
- Use **multiple vector columns** if you maintain separate text and image embeddings.

### Key Takeaways

- LanceDB co-locates **raw assets, embeddings, and metadata** in one multimodal table.
- **CLIP-style** embedding functions enable **cross-modal** (text↔image) search.
- Video/audio are handled by embedding **frames/segments** with timestamps.
- Inline small blobs, reference large ones by **URI**.
- LanceDB powers **multimodal RAG** with vision-language models.

### References

- Multimodal lakehouse: https://www.lancedb.com/
- Multimodal RAG (LlamaIndex + LanceDB): https://www.llamaindex.ai/blog/multimodal-rag-for-advanced-video-processing-with-llamaindex-lancedb-33be4804822e
