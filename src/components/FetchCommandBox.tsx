import type { FetchCommand } from "@/lib/fetchCommands";
import { CodeBlock } from "./CodeBlock";

export function FetchCommandBox({
  commands,
  title,
}: {
  commands: FetchCommand[];
  title?: string;
}) {
  return (
    <div className="space-y-3">
      {title && (
        <h3 className="text-sm font-semibold text-foreground">{title}</h3>
      )}
      {commands.map((cmd) => (
        <div key={cmd.command} className="space-y-1.5">
          <div className="flex items-baseline justify-between gap-3">
            <span className="text-xs font-medium text-foreground">
              {cmd.label}
            </span>
            <span className="text-xs text-muted-foreground">
              {cmd.description}
            </span>
          </div>
          <CodeBlock code={cmd.command} />
        </div>
      ))}
    </div>
  );
}
