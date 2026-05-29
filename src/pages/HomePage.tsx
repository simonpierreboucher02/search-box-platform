import { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Bot, Search, Sparkles } from "lucide-react";
import { getThemes, themeCount, totalDocCount } from "@/lib/content";
import { ThemeCard } from "@/components/ThemeCard";
import { CodeBlock } from "@/components/CodeBlock";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/Badge";
import { DOMAIN } from "@/lib/constants";
import { routes } from "@/lib/routes";

export function HomePage() {
  const themes = getThemes();
  const navigate = useNavigate();
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState("");

  const shown = useMemo(() => {
    const f = filter.trim().toLowerCase();
    if (!f) return themes;
    return themes.filter(
      (t) => t.title.toLowerCase().includes(f) || t.slug.includes(f),
    );
  }, [themes, filter]);

  return (
    <div className="space-y-14">
      {/* Hero */}
      <section className="mx-auto max-w-3xl text-center">
        <Badge tone="primary" className="mb-4">
          <Sparkles className="mr-1 h-3 w-3" /> Agent-native documentation
        </Badge>
        <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">SearchBox</h1>
        <p className="mt-4 text-lg text-muted-foreground">
          Agent-ready documentation, served as Markdown. SearchBox organizes technical
          knowledge into simple theme folders. Each theme contains Markdown files that
          humans can read and AI agents can fetch.
        </p>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            navigate(routes.search(q));
          }}
          className="mx-auto mt-6 flex max-w-xl gap-2"
        >
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search semantically across all themes…"
              className="h-11 w-full rounded-lg border border-input bg-background pl-10 pr-3 outline-none focus:ring-2 focus:ring-ring"
            />
          </div>
          <Button type="submit" className="h-11">
            Search
          </Button>
        </form>

        <div className="mt-4 flex items-center justify-center gap-4 text-sm text-muted-foreground">
          <span>
            <strong className="text-foreground">{themeCount}</strong> themes
          </span>
          <span>
            <strong className="text-foreground">{totalDocCount}</strong> documents
          </span>
          <Link to={routes.agents()} className="text-primary hover:underline">
            <Bot className="mr-1 inline h-3.5 w-3.5" />
            For agents
          </Link>
        </div>
      </section>

      {/* Fetch examples */}
      <section className="grid gap-4 md:grid-cols-3">
        <div className="space-y-2">
          <h3 className="text-sm font-semibold">Fetch a full theme</h3>
          <CodeBlock code={`curl ${DOMAIN}/fetch/applescript_docs/all.md`} />
        </div>
        <div className="space-y-2">
          <h3 className="text-sm font-semibold">Fetch one document</h3>
          <CodeBlock
            code={`curl ${DOMAIN}/fetch/applescript_docs/01_introduction_and_fundamentals.md`}
          />
        </div>
        <div className="space-y-2">
          <h3 className="text-sm font-semibold">Search semantically</h3>
          <CodeBlock
            code={`curl "${DOMAIN}/fetch/search?q=how to automate Safari with AppleScript"`}
          />
        </div>
      </section>

      {/* Themes */}
      <section>
        <div className="mb-4 flex items-center justify-between gap-4">
          <h2 className="text-2xl font-semibold">Browse themes</h2>
          <input
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            placeholder="Filter themes…"
            className="h-9 w-48 rounded-md border border-input bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-ring"
          />
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {shown.map((theme) => (
            <ThemeCard key={theme.slug} theme={theme} />
          ))}
        </div>
        {shown.length === 0 && (
          <p className="py-8 text-center text-muted-foreground">
            No themes match “{filter}”.
          </p>
        )}
      </section>
    </div>
  );
}
