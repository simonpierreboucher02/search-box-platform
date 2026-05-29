import { Link, NavLink } from "react-router-dom";
import { FileText } from "lucide-react";
import type { SearchBoxTheme } from "@/lib/types";
import { routes } from "@/lib/routes";
import { cn } from "@/lib/utils";

/** Document navigation for a single theme (used on theme + doc pages). */
export function Sidebar({
  theme,
  activeDocSlug,
}: {
  theme: SearchBoxTheme;
  activeDocSlug?: string;
}) {
  return (
    <nav className="thin-scroll sticky top-24 max-h-[calc(100vh-7rem)] overflow-y-auto pr-2">
      <Link
        to={routes.theme(theme.slug)}
        className="mb-3 block text-sm font-semibold text-foreground hover:text-primary"
      >
        {theme.title}
      </Link>
      <ul className="space-y-0.5 border-l border-border">
        {theme.docs.map((doc) => (
          <li key={doc.slug}>
            <NavLink
              to={routes.doc(theme.slug, doc.slug)}
              className={cn(
                "-ml-px flex items-center gap-2 border-l-2 py-1.5 pl-3 text-sm transition-colors",
                doc.slug === activeDocSlug
                  ? "border-primary font-medium text-foreground"
                  : "border-transparent text-muted-foreground hover:border-border hover:text-foreground",
              )}
            >
              <FileText className="h-3.5 w-3.5 shrink-0 opacity-70" />
              <span className="truncate">{doc.title}</span>
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
