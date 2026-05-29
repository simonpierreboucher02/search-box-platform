import type { SearchBoxTheme } from "@/lib/types";
import { Badge } from "./Badge";

export function ThemeHeader({ theme }: { theme: SearchBoxTheme }) {
  return (
    <div className="mb-6 border-b border-border pb-6">
      <div className="mb-2 flex items-center gap-2">
        <h1 className="text-3xl font-bold tracking-tight">{theme.title}</h1>
        <Badge tone="primary">{theme.docCount} docs</Badge>
      </div>
      <p className="font-mono text-sm text-muted-foreground">
        content/themes/{theme.slug}
      </p>
    </div>
  );
}
