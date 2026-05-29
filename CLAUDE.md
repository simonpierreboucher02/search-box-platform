# CLAUDE.md — SearchBox Platform

- **Author:** Simon-Pierre Boucher
- **Project:** SearchBox
- **Domain:** https://www.search-box.ai
- **Goal:** A full React documentation platform where each documentation theme is a folder
  containing Markdown files. The platform exposes human-readable documentation and
  agent-friendly fetch/search endpoints.

## 1. Core Idea

SearchBox is an open documentation platform for AI agents and human developers.

> A **theme** is a folder. A **document** is a Markdown file inside that folder.

```
content/themes/
  applescript_docs/
    01_introduction_and_fundamentals.md
    ...
```

The platform automatically scans folders and Markdown files. No theme is hardcoded; no
fixed documentation structure is required. Each theme contains ~10–30 Markdown files.

## 2. Official Domain

Production runs on `https://www.search-box.ai`. All examples/fetch commands/agent endpoints
use this domain.

```bash
curl https://www.search-box.ai/fetch/applescript_docs/all.md
curl https://www.search-box.ai/fetch/applescript_docs/01_introduction_and_fundamentals.md
curl "https://www.search-box.ai/fetch/search?q=how to automate Safari with AppleScript"
```

## 3. Conventions

### Theme folder → title
`applescript_docs` → "AppleScript Docs". Replace underscores with spaces, capitalize
words, preserve known acronyms. No `metadata.json` / `README.md` required.

### Markdown file → metadata
`NN_descriptive_slug.md`. Numeric prefix = order. Remove `.md` and prefix. Underscores →
hyphens for URL slug, underscores → spaces for title. Sort by numeric prefix; unnumbered
files sort alphabetically after numbered ones.

### Frontmatter (optional, overrides inferred metadata)
`title, slug, order, description, tags[], agent_ready, source_url, source_type, last_updated`.

## 4. Tech Stack

- **Frontend:** React, TypeScript, Vite, Tailwind CSS, shadcn-style UI, lucide-react,
  react-router-dom, react-markdown, remark-gfm, rehype-slug, rehype-autolink-headings.
- **Node scripts:** Node.js, TypeScript, tsx, fast-glob, gray-matter, zod, fs-extra, MiniSearch.
- **Semantic search backend:** Python, FastAPI, Uvicorn, sentence-transformers, NumPy, Pydantic.
- **Default embedding model:** `sentence-transformers/all-MiniLM-L6-v2` (configurable via
  `SEARCHBOX_EMBEDDING_MODEL`; alternatives: bge-small/base-en-v1.5, nomic-embed-text-v1.5).

## 5. Endpoints (generated static + live search)

- `/fetch/index.json` — global index of themes
- `/fetch/{theme}/index.json` — per-theme index
- `/fetch/{theme}/all.md` — full theme concatenated in order
- `/fetch/{theme}/{filename}.md` — individual document
- `/searchbox.json` — platform metadata
- `/fetch/search?q=...&topK=10&theme=...` — semantic search (FastAPI, cosine similarity)

## 6. Semantic Search

Local-only. No external paid API. Pipeline: parse Markdown → chunk by heading →
embed chunks locally (sentence-transformers) → store `data/embeddings/{chunks,vectors,manifest}.json`
→ embed query → cosine similarity → ranked top-K. Cosine implemented manually:
`cos(a,b) = dot(a,b) / (||a|| * ||b||)`. Keyword (MiniSearch) fallback when the server is down.

## 7. NPM Scripts

```
dev, build, preview, scan, validate, generate:fetch, generate:keyword,
embeddings:build, refresh:all, search:server
```

## 8. Environment Variables

Frontend: `VITE_SEARCHBOX_DOMAIN`, `VITE_SEARCHBOX_SEARCH_API`.
Backend: `SEARCHBOX_EMBEDDING_MODEL`, `SEARCHBOX_EMBEDDING_CHUNKS_PATH`, `SEARCHBOX_EMBEDDING_VECTORS_PATH`.

## 9. Build / Run

```bash
npm install
npm run refresh:all        # scan + generate fetch + keyword index
npm run dev                # frontend at http://localhost:5173

# semantic search backend
cd server
pip install -r requirements.txt
python build_index.py      # build chunks/vectors from content
uvicorn main:app --reload --port 8787

npm run build              # production build
```

## 10. Acceptance

Dynamic theme/doc scanning, inferred metadata, rendered Markdown, copyable fetch commands,
generated fetch endpoints + all.md, keyword fallback, FastAPI semantic search with local
embeddings and cosine ranking, theme filter + topK. Content must be practical and agent-ready,
never marketing copy. When a source is unverified, state `## Source Status — requires verification`.
