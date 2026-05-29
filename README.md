# SearchBox Platform

Agent-ready documentation, served as Markdown. Each **theme** is a folder under
`content/themes/`; each **document** is a Markdown file inside it. The platform scans
folders dynamically, renders a React docs site, generates static fetch endpoints for
agents, and provides local semantic search (cosine similarity over sentence-transformers
embeddings) with a keyword fallback.

Production domain: **https://www.search-box.ai**

## Quick start

```bash
npm install
npm run refresh:all      # validate + scan + generate fetch endpoints + keyword index
npm run dev              # http://localhost:5173
```

### Semantic search backend (optional but recommended)

```bash
cd server
python3 -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
cd ..
npm run embeddings:build         # chunk docs + embed locally -> data/embeddings/
npm run search:server            # FastAPI at http://localhost:8787
```

When the server is up, the React `/search` page uses semantic search; otherwise it
falls back to the static keyword index and shows "Keyword fallback active".

## Project layout

```
content/themes/<theme>_docs/NN_slug.md   # source content (a theme = a folder)
src/                                      # React app (Vite + TS + Tailwind)
scripts/                                  # content scanner + generators (tsx)
server/                                   # FastAPI semantic search (Python)
public/fetch/, public/search/             # generated static endpoints
data/embeddings/                          # chunks.json, vectors.json, manifest.json
```

## NPM scripts

| Script | Purpose |
| --- | --- |
| `dev` | Vite dev server |
| `build` | validate → scan → generate fetch → generate keyword → tsc → vite build |
| `scan` | scan content → `src/data/*.generated.json` |
| `validate` | validate the content tree + generated artifacts |
| `generate:fetch` | build `public/fetch/**` + `public/searchbox.json` |
| `generate:keyword` | build `public/search/keyword-index.json` |
| `embeddings:build` | chunk + locally embed → `data/embeddings/**` |
| `refresh:all` | validate + scan + generate fetch + generate keyword |
| `search:server` | run the FastAPI search server on port 8787 |

## Fetch endpoints (for agents)

```bash
curl https://www.search-box.ai/fetch/index.json
curl https://www.search-box.ai/fetch/applescript_docs/index.json
curl https://www.search-box.ai/fetch/applescript_docs/all.md
curl https://www.search-box.ai/fetch/applescript_docs/01_introduction_and_fundamentals.md
curl "https://www.search-box.ai/fetch/search?q=how to automate Finder with AppleScript&topK=10"
```

## Adding a theme

Create a folder `content/themes/<name>_docs/` and drop in `NN_descriptive_slug.md`
files. Re-run `npm run refresh:all` (and `npm run embeddings:build` for semantic search).
No metadata file is required; frontmatter is optional and overrides inferred metadata.

## Deployment

Frontend builds to static files (`dist/`) — deploy to Vercel / Cloudflare Pages.
Set `VITE_SEARCHBOX_DOMAIN` and `VITE_SEARCHBOX_SEARCH_API`. Deploy the FastAPI server
separately and route `https://www.search-box.ai/fetch/search` to it.
