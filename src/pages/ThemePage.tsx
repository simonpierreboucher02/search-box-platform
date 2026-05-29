import { Link, useParams } from "react-router-dom";
import { FileText } from "lucide-react";
import { getTheme } from "@/lib/content";
import { ThemeHeader } from "@/components/ThemeHeader";
import { FetchCommandBox } from "@/components/FetchCommandBox";
import { AgentEndpointBox } from "@/components/AgentEndpointBox";
import { Card } from "@/components/ui/card";
import { themeFetchCommands } from "@/lib/fetchCommands";
import { routes } from "@/lib/routes";
import { NotFoundPage } from "./NotFoundPage";

export function ThemePage() {
  const { themeSlug = "" } = useParams();
  const theme = getTheme(themeSlug);
  if (!theme) return <NotFoundPage />;

  return (
    <div>
      <ThemeHeader theme={theme} />
      <div className="grid gap-8 lg:grid-cols-[1fr_320px]">
        <div>
          <h2 className="mb-3 text-lg font-semibold">Documents</h2>
          <div className="space-y-2">
            {theme.docs.map((doc) => (
              <Link
                key={doc.slug}
                to={routes.doc(theme.slug, doc.slug)}
                className="flex items-start gap-3 rounded-lg border border-border p-3 transition-colors hover:border-primary/60"
              >
                <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-muted text-xs font-semibold text-muted-foreground">
                  {doc.order === Number.MAX_SAFE_INTEGER
                    ? <FileText className="h-3.5 w-3.5" />
                    : String(doc.order).padStart(2, "0")}
                </span>
                <div className="min-w-0">
                  <div className="font-medium">{doc.title}</div>
                  {doc.excerpt && (
                    <p className="line-clamp-2 text-sm text-muted-foreground">
                      {doc.excerpt}
                    </p>
                  )}
                </div>
              </Link>
            ))}
          </div>
        </div>

        <aside className="space-y-6">
          <Card className="p-4">
            <FetchCommandBox
              title="Fetch this theme"
              commands={themeFetchCommands(theme.slug)}
            />
          </Card>
          <AgentEndpointBox themeSlug={theme.slug} />
        </aside>
      </div>
    </div>
  );
}
