import { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { getThemes } from "@/lib/content";
import { SearchBox } from "@/components/SearchBox";
import { SearchResultCard } from "@/components/SearchResultCard";
import { FetchCommandBox } from "@/components/FetchCommandBox";
import { Card } from "@/components/ui/card";
import { semanticHealth, semanticSearch } from "@/lib/semanticSearchClient";
import { keywordSearch } from "@/lib/keywordSearch";
import { searchFetchCommand } from "@/lib/fetchCommands";
import { DEFAULT_TOP_K } from "@/lib/constants";
import type { SearchMode, SearchResult } from "@/lib/types";

export function SearchPage() {
  const themes = getThemes();
  const [params, setParams] = useSearchParams();

  const [query, setQuery] = useState(params.get("q") ?? "");
  const [theme, setTheme] = useState(params.get("theme") ?? "");
  const [topK, setTopK] = useState(Number(params.get("topK")) || DEFAULT_TOP_K);

  const [results, setResults] = useState<SearchResult[]>([]);
  const [mode, setMode] = useState<SearchMode | null>(null);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const [model, setModel] = useState<string | null>(null);

  const runSearch = useCallback(
    async (q: string, t: string, k: number) => {
      if (!q.trim()) return;
      setLoading(true);
      setSearched(true);
      setParams(
        { q, ...(t ? { theme: t } : {}), ...(k !== DEFAULT_TOP_K ? { topK: String(k) } : {}) },
        { replace: true },
      );
      try {
        if (await semanticHealth()) {
          const resp = await semanticSearch(q, { theme: t || undefined, topK: k });
          setResults(resp.results);
          setMode("semantic");
          setModel(resp.model);
        } else {
          const res = await keywordSearch(q, { theme: t || undefined, topK: k });
          setResults(res);
          setMode("keyword");
          setModel(null);
        }
      } catch {
        const res = await keywordSearch(q, { theme: t || undefined, topK: k });
        setResults(res);
        setMode("keyword");
        setModel(null);
      } finally {
        setLoading(false);
      }
    },
    [setParams],
  );

  // Auto-run when arriving with a ?q= in the URL.
  useEffect(() => {
    const q = params.get("q");
    if (q && !searched) runSearch(q, theme, topK);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="mx-auto max-w-3xl space-y-8">
      <div>
        <h1 className="mb-2 text-3xl font-bold tracking-tight">Search</h1>
        <p className="text-muted-foreground">
          Semantic search over every theme, ranked by cosine similarity using a
          local embedding model. Falls back to keyword search when the search
          server is offline.
        </p>
      </div>

      <SearchBox
        query={query}
        onQueryChange={setQuery}
        theme={theme}
        onThemeChange={setTheme}
        topK={topK}
        onTopKChange={setTopK}
        onSubmit={() => runSearch(query, theme, topK)}
        themes={themes}
        mode={mode}
        loading={loading}
      />

      {query.trim() && (
        <FetchCommandBox
          commands={[searchFetchCommand(query, theme || undefined, topK)]}
        />
      )}

      <div className="space-y-3">
        {model && (
          <p className="text-xs text-muted-foreground">
            Model: <span className="font-mono">{model}</span>
          </p>
        )}
        {results.map((r) => (
          <SearchResultCard key={`${r.theme}-${r.fileName}-${r.rank}`} result={r} />
        ))}
        {searched && !loading && results.length === 0 && (
          <Card className="p-6 text-center text-muted-foreground">
            No results found. Try different keywords or a broader query.
          </Card>
        )}
      </div>
    </div>
  );
}
