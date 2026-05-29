import { CodeBlock } from "@/components/CodeBlock";
import { FetchCommandBox } from "@/components/FetchCommandBox";
import { Card } from "@/components/ui/card";
import { globalFetchCommands } from "@/lib/fetchCommands";
import { DOMAIN } from "@/lib/constants";

export function AgentPage() {
  return (
    <div className="mx-auto max-w-3xl space-y-8">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">
          Using SearchBox with agents
        </h1>
        <p className="mt-3 text-muted-foreground">
          SearchBox is designed so AI agents can retrieve documentation directly.
          Agents can fetch a full theme, a single Markdown file, a JSON index, or
          semantic search results — all over plain HTTP, no authentication.
        </p>
      </div>

      <Card className="p-5">
        <FetchCommandBox title="Discover" commands={globalFetchCommands()} />
      </Card>

      <section className="space-y-2">
        <h2 className="text-lg font-semibold">Full theme</h2>
        <p className="text-sm text-muted-foreground">
          Retrieve every document in a theme as one Markdown file.
        </p>
        <CodeBlock code={`curl ${DOMAIN}/fetch/applescript_docs/all.md`} />
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-semibold">Theme index</h2>
        <CodeBlock code={`curl ${DOMAIN}/fetch/applescript_docs/index.json`} />
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-semibold">Single document</h2>
        <CodeBlock
          code={`curl ${DOMAIN}/fetch/applescript_docs/07_safari_automation.md`}
        />
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-semibold">Semantic search</h2>
        <p className="text-sm text-muted-foreground">
          Returns the most relevant chunks ranked by cosine similarity, computed
          locally with a sentence-transformers model.
        </p>
        <CodeBlock
          code={`curl "${DOMAIN}/fetch/search?q=run JavaScript in Safari using AppleScript"`}
        />
        <CodeBlock
          code={`curl "${DOMAIN}/fetch/search?q=click a menu item&theme=applescript_docs&topK=20"`}
        />
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-semibold">Response shape</h2>
        <CodeBlock
          language="json"
          code={`{
  "query": "run JavaScript in Safari using AppleScript",
  "model": "sentence-transformers/all-MiniLM-L6-v2",
  "topK": 10,
  "theme": null,
  "results": [
    {
      "rank": 1,
      "score": 0.8421,
      "theme": "applescript_docs",
      "title": "Safari Automation",
      "fileName": "07_safari_automation.md",
      "heading": "Running JavaScript in Safari",
      "snippet": "Safari can be controlled with AppleScript by targeting tabs...",
      "fetchPath": "/fetch/applescript_docs/07_safari_automation.md",
      "fetchUrl": "${DOMAIN}/fetch/applescript_docs/07_safari_automation.md",
      "docPath": "/theme/applescript_docs/safari-automation"
    }
  ]
}`}
        />
      </section>
    </div>
  );
}
