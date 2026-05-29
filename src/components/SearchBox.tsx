import { Search } from "lucide-react";
import type { SearchBoxTheme, SearchMode } from "@/lib/types";
import { Button } from "./ui/button";
import { Badge } from "./Badge";

export function SearchBox({
  query,
  onQueryChange,
  theme,
  onThemeChange,
  topK,
  onTopKChange,
  onSubmit,
  themes,
  mode,
  loading,
}: {
  query: string;
  onQueryChange: (v: string) => void;
  theme: string;
  onThemeChange: (v: string) => void;
  topK: number;
  onTopKChange: (v: number) => void;
  onSubmit: () => void;
  themes: SearchBoxTheme[];
  mode: SearchMode | null;
  loading: boolean;
}) {
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit();
      }}
      className="space-y-3"
    >
      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <input
          autoFocus
          value={query}
          onChange={(e) => onQueryChange(e.target.value)}
          placeholder="Ask anything, e.g. how to automate Safari with AppleScript"
          className="h-12 w-full rounded-lg border border-input bg-background pl-10 pr-3 text-base outline-none focus:ring-2 focus:ring-ring"
        />
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <select
          value={theme}
          onChange={(e) => onThemeChange(e.target.value)}
          className="h-9 rounded-md border border-input bg-background px-2 text-sm outline-none focus:ring-2 focus:ring-ring"
        >
          <option value="">All themes</option>
          {themes.map((t) => (
            <option key={t.slug} value={t.slug}>
              {t.title}
            </option>
          ))}
        </select>

        <label className="flex items-center gap-2 text-sm text-muted-foreground">
          Top K
          <select
            value={topK}
            onChange={(e) => onTopKChange(Number(e.target.value))}
            className="h-9 rounded-md border border-input bg-background px-2 text-sm outline-none focus:ring-2 focus:ring-ring"
          >
            {[5, 10, 20, 30].map((k) => (
              <option key={k} value={k}>
                {k}
              </option>
            ))}
          </select>
        </label>

        <Button type="submit" disabled={loading || !query.trim()}>
          {loading ? "Searching…" : "Search"}
        </Button>

        {mode === "semantic" && (
          <Badge tone="success">● Semantic search active</Badge>
        )}
        {mode === "keyword" && (
          <Badge tone="muted">● Keyword fallback active</Badge>
        )}
      </div>
    </form>
  );
}
