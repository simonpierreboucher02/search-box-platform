import { Bot } from "lucide-react";
import { Card } from "./ui/card";
import { CodeBlock } from "./CodeBlock";
import { DOMAIN } from "@/lib/constants";

/** Compact "for agents" panel shown on theme pages. */
export function AgentEndpointBox({ themeSlug }: { themeSlug: string }) {
  return (
    <Card className="p-4">
      <div className="mb-3 flex items-center gap-2">
        <Bot className="h-4 w-4 text-primary" />
        <h3 className="text-sm font-semibold">Agent endpoints</h3>
      </div>
      <div className="space-y-3">
        <CodeBlock code={`curl ${DOMAIN}/fetch/${themeSlug}/all.md`} />
        <CodeBlock code={`curl ${DOMAIN}/fetch/${themeSlug}/index.json`} />
        <CodeBlock
          code={`curl "${DOMAIN}/fetch/search?q=...&theme=${themeSlug}"`}
        />
      </div>
      <p className="mt-3 text-xs text-muted-foreground">
        Agents can fetch the full theme, the JSON index, or run semantic search
        scoped to this theme.
      </p>
    </Card>
  );
}
