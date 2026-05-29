import MiniSearch from "minisearch";
import type { SearchResult } from "./types";

type KeywordRecord = {
  id: string;
  theme: string;
  title: string;
  slug: string;
  fileName: string;
  headings: string[];
  excerpt: string;
  tags: string[];
  content: string;
  fetchPath: string;
  fetchUrl: string;
  docPath: string;
};

let indexPromise: Promise<{
  mini: MiniSearch<KeywordRecord & { text: string }>;
  byId: Map<string, KeywordRecord>;
}> | null = null;

async function loadIndex() {
  if (!indexPromise) {
    indexPromise = (async () => {
      const res = await fetch("/search/keyword-index.json");
      if (!res.ok) throw new Error(`keyword index unavailable (${res.status})`);
      const data = (await res.json()) as { records: KeywordRecord[] };
      const byId = new Map<string, KeywordRecord>();
      const docs = data.records.map((r) => {
        byId.set(r.id, r);
        return {
          ...r,
          text: [
            r.title,
            r.headings.join(" "),
            r.excerpt,
            r.tags.join(" "),
            r.content,
          ].join("\n"),
        };
      });
      const mini = new MiniSearch<KeywordRecord & { text: string }>({
        fields: ["title", "text"],
        storeFields: ["id"],
        searchOptions: {
          boost: { title: 3 },
          prefix: true,
          fuzzy: 0.2,
        },
      });
      mini.addAll(docs);
      return { mini, byId };
    })();
  }
  return indexPromise;
}

export async function keywordSearch(
  query: string,
  opts: { theme?: string; topK?: number } = {},
): Promise<SearchResult[]> {
  const { theme, topK = 10 } = opts;
  if (!query.trim()) return [];
  const { mini, byId } = await loadIndex();

  const hits = mini.search(query);
  const maxScore = hits.length ? hits[0].score : 1;
  const results: SearchResult[] = [];

  for (const hit of hits) {
    const rec = byId.get(hit.id as string);
    if (!rec) continue;
    if (theme && rec.theme !== theme) continue;
    results.push({
      rank: results.length + 1,
      score: Math.min(1, hit.score / maxScore),
      theme: rec.theme,
      title: rec.title,
      fileName: rec.fileName,
      heading: rec.headings[0],
      snippet: rec.excerpt || rec.content.slice(0, 200),
      fetchPath: rec.fetchPath,
      fetchUrl: rec.fetchUrl,
      docPath: rec.docPath,
    });
    if (results.length >= topK) break;
  }
  return results;
}
