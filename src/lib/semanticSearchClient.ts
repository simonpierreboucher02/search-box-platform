import { SEARCH_API } from "./constants";
import type { SearchResponse } from "./types";

export async function semanticHealth(): Promise<boolean> {
  try {
    const res = await fetch(`${SEARCH_API}/health`, {
      signal: AbortSignal.timeout(2500),
    });
    if (!res.ok) return false;
    const data = (await res.json()) as { status?: string; indexLoaded?: boolean };
    return data.status === "ok" && data.indexLoaded === true;
  } catch {
    return false;
  }
}

export async function semanticSearch(
  query: string,
  opts: { theme?: string; topK?: number } = {},
): Promise<SearchResponse> {
  const params = new URLSearchParams({ q: query });
  if (opts.theme) params.set("theme", opts.theme);
  if (opts.topK) params.set("topK", String(opts.topK));

  const res = await fetch(`${SEARCH_API}/fetch/search?${params.toString()}`, {
    signal: AbortSignal.timeout(15000),
  });
  if (!res.ok) {
    throw new Error(`semantic search failed (${res.status})`);
  }
  return (await res.json()) as SearchResponse;
}
