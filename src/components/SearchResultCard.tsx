import { Link } from "react-router-dom";
import { ExternalLink, FileText } from "lucide-react";
import type { SearchResult } from "@/lib/types";
import { Card } from "./ui/card";
import { Badge } from "./Badge";
import { CopyButton } from "./CopyButton";
import { themeSlugToTitle } from "@/lib/filenames";
import { DOMAIN } from "@/lib/constants";

export function SearchResultCard({ result }: { result: SearchResult }) {
  const curl = `curl ${DOMAIN}${result.fetchPath}`;
  return (
    <Card className="p-4">
      <div className="mb-2 flex items-start justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-muted text-xs font-semibold text-muted-foreground">
            {result.rank}
          </span>
          <Link
            to={result.docPath}
            className="font-semibold text-foreground hover:text-primary"
          >
            {result.title}
          </Link>
        </div>
        <Badge tone="primary">{result.score.toFixed(3)}</Badge>
      </div>

      <div className="mb-2 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
        <Badge tone="muted">{themeSlugToTitle(result.theme)}</Badge>
        {result.heading && <span>§ {result.heading}</span>}
        <span className="font-mono">{result.fileName}</span>
      </div>

      <p className="mb-3 text-sm text-foreground/80">{result.snippet}</p>

      <div className="flex flex-wrap items-center gap-2">
        <Link
          to={result.docPath}
          className="inline-flex items-center gap-1.5 rounded-md border border-border px-2.5 py-1 text-xs font-medium hover:bg-accent"
        >
          <FileText className="h-3.5 w-3.5" /> Open document
        </Link>
        <a
          href={result.fetchPath}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1.5 rounded-md border border-border px-2.5 py-1 text-xs font-medium hover:bg-accent"
        >
          <ExternalLink className="h-3.5 w-3.5" /> Raw .md
        </a>
        <CopyButton value={curl} label="Copy curl" />
      </div>
    </Card>
  );
}
