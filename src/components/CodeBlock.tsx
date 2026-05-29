import { CopyButton } from "./CopyButton";

/** A standalone command/code block with a copy button (for fetch commands etc). */
export function CodeBlock({
  code,
  language,
}: {
  code: string;
  language?: string;
}) {
  return (
    <div className="group relative overflow-hidden rounded-lg border border-border bg-[hsl(222_47%_5%)]">
      <div className="flex items-center justify-between border-b border-border/60 px-3 py-1.5">
        <span className="font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
          {language ?? "shell"}
        </span>
        <CopyButton value={code} />
      </div>
      <pre className="thin-scroll overflow-x-auto p-3 text-sm">
        <code className="font-mono text-foreground/90">{code}</code>
      </pre>
    </div>
  );
}
