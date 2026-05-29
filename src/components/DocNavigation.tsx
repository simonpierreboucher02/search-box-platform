import { Link } from "react-router-dom";
import { ArrowLeft, ArrowRight } from "lucide-react";
import type { SearchBoxDoc } from "@/lib/types";
import { routes } from "@/lib/routes";

export function DocNavigation({
  themeSlug,
  prev,
  next,
}: {
  themeSlug: string;
  prev?: SearchBoxDoc;
  next?: SearchBoxDoc;
}) {
  return (
    <div className="mt-10 grid grid-cols-1 gap-3 border-t border-border pt-6 sm:grid-cols-2">
      {prev ? (
        <Link
          to={routes.doc(themeSlug, prev.slug)}
          className="flex flex-col rounded-lg border border-border p-4 transition-colors hover:border-primary/60"
        >
          <span className="flex items-center gap-1 text-xs text-muted-foreground">
            <ArrowLeft className="h-3.5 w-3.5" /> Previous
          </span>
          <span className="mt-1 font-medium">{prev.title}</span>
        </Link>
      ) : (
        <span />
      )}
      {next ? (
        <Link
          to={routes.doc(themeSlug, next.slug)}
          className="flex flex-col rounded-lg border border-border p-4 text-right transition-colors hover:border-primary/60"
        >
          <span className="flex items-center justify-end gap-1 text-xs text-muted-foreground">
            Next <ArrowRight className="h-3.5 w-3.5" />
          </span>
          <span className="mt-1 font-medium">{next.title}</span>
        </Link>
      ) : (
        <span />
      )}
    </div>
  );
}
