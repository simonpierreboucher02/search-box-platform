import { Link } from "react-router-dom";
import { ArrowRight, FolderOpen } from "lucide-react";
import type { SearchBoxTheme } from "@/lib/types";
import { Card } from "./ui/card";
import { Badge } from "./Badge";
import { routes } from "@/lib/routes";

export function ThemeCard({ theme }: { theme: SearchBoxTheme }) {
  return (
    <Link to={routes.theme(theme.slug)} className="group block">
      <Card className="h-full p-5 transition-colors hover:border-primary/60">
        <div className="mb-3 flex items-center justify-between">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/15 text-primary">
            <FolderOpen className="h-4.5 w-4.5" />
          </span>
          <Badge tone="muted">{theme.docCount} docs</Badge>
        </div>
        <h3 className="mb-1 font-semibold text-foreground">{theme.title}</h3>
        <p className="font-mono text-xs text-muted-foreground">{theme.slug}</p>
        <div className="mt-4 flex items-center gap-1 text-sm font-medium text-primary opacity-0 transition-opacity group-hover:opacity-100">
          Browse <ArrowRight className="h-3.5 w-3.5" />
        </div>
      </Card>
    </Link>
  );
}
