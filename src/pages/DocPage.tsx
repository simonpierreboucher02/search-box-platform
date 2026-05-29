import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { getAdjacentDocs, getDoc, getTheme } from "@/lib/content";
import { Sidebar } from "@/components/Sidebar";
import { MarkdownRenderer } from "@/components/MarkdownRenderer";
import { DocNavigation } from "@/components/DocNavigation";
import { FetchCommandBox } from "@/components/FetchCommandBox";
import { CopyButton } from "@/components/CopyButton";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/Badge";
import { docFetchCommand } from "@/lib/fetchCommands";
import { fetchRawMarkdown, stripFrontmatter } from "@/lib/markdown";
import { NotFoundPage } from "./NotFoundPage";

export function DocPage() {
  const { themeSlug = "", docSlug = "" } = useParams();
  const theme = getTheme(themeSlug);
  const doc = getDoc(themeSlug, docSlug);

  const [raw, setRaw] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!doc) return;
    let active = true;
    setRaw(null);
    setError(null);
    fetchRawMarkdown(doc.fetchPath)
      .then((text) => active && setRaw(text))
      .catch((e) => active && setError(String(e)));
    return () => {
      active = false;
    };
  }, [doc?.fetchPath]);

  if (!theme || !doc) return <NotFoundPage />;
  const { prev, next } = getAdjacentDocs(themeSlug, docSlug);
  const body = raw ? stripFrontmatter(raw) : "";

  return (
    <div className="grid gap-10 lg:grid-cols-[240px_1fr]">
      <aside className="hidden lg:block">
        <Sidebar theme={theme} activeDocSlug={docSlug} />
      </aside>

      <article className="min-w-0">
        <div className="mb-4 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
          <Badge tone="muted">{theme.title}</Badge>
          {doc.agentReady && <Badge tone="success">agent-ready</Badge>}
          {doc.tags?.slice(0, 4).map((t) => (
            <Badge key={t} tone="default">
              {t}
            </Badge>
          ))}
        </div>

        <div className="mb-5 flex items-center gap-2">
          {raw && <CopyButton value={body} label="Copy raw Markdown" />}
          <a
            href={doc.fetchPath}
            target="_blank"
            rel="noreferrer"
            className="rounded-md border border-border px-2.5 py-1 text-xs font-medium text-muted-foreground hover:bg-accent hover:text-foreground"
          >
            Open .md
          </a>
        </div>

        {!raw && !error && (
          <p className="text-muted-foreground">Loading document…</p>
        )}
        {error && (
          <Card className="border-red-500/40 p-4 text-sm text-red-400">
            Could not load <span className="font-mono">{doc.fetchPath}</span>.
            Run <span className="font-mono">npm run generate:fetch</span> to
            generate fetch files. ({error})
          </Card>
        )}
        {raw && <MarkdownRenderer content={body} />}

        <div className="mt-8">
          <Card className="p-4">
            <FetchCommandBox
              title="Fetch this document"
              commands={[docFetchCommand(theme.slug, doc.fileName)]}
            />
          </Card>
        </div>

        <DocNavigation themeSlug={theme.slug} prev={prev} next={next} />
      </article>
    </div>
  );
}
