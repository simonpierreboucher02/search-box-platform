/** Production documentation domain (used for displayed curl commands). */
export const DOMAIN: string = (
  import.meta.env.VITE_SEARCHBOX_DOMAIN || "https://www.search-box.ai"
).replace(/\/$/, "");

/** Base URL of the semantic search API (FastAPI). */
export const SEARCH_API: string = (
  import.meta.env.VITE_SEARCHBOX_SEARCH_API || "http://localhost:8787"
).replace(/\/$/, "");

export const DEFAULT_TOP_K = 10;
