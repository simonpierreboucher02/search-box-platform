import { DOMAIN } from "./constants";

export type FetchCommand = {
  label: string;
  command: string;
  description: string;
};

export function themeFetchCommands(themeSlug: string): FetchCommand[] {
  return [
    {
      label: "Full theme (all.md)",
      command: `curl ${DOMAIN}/fetch/${themeSlug}/all.md`,
      description: "Fetch every document in this theme as one Markdown file.",
    },
    {
      label: "Theme index (JSON)",
      command: `curl ${DOMAIN}/fetch/${themeSlug}/index.json`,
      description: "Machine-readable list of all docs and their fetch URLs.",
    },
  ];
}

export function docFetchCommand(themeSlug: string, fileName: string): FetchCommand {
  return {
    label: "This document",
    command: `curl ${DOMAIN}/fetch/${themeSlug}/${fileName}`,
    description: "Fetch the raw Markdown for exactly this page.",
  };
}

export function searchFetchCommand(query: string, theme?: string, topK?: number): FetchCommand {
  const params = new URLSearchParams({ q: query || "your query" });
  if (theme) params.set("theme", theme);
  if (topK && topK !== 10) params.set("topK", String(topK));
  return {
    label: "Semantic search",
    command: `curl "${DOMAIN}/fetch/search?${params.toString()}"`,
    description: "Return the most relevant chunks ranked by cosine similarity.",
  };
}

export function globalFetchCommands(): FetchCommand[] {
  return [
    {
      label: "All themes",
      command: `curl ${DOMAIN}/fetch/index.json`,
      description: "List every documentation theme on SearchBox.",
    },
    {
      label: "Platform metadata",
      command: `curl ${DOMAIN}/searchbox.json`,
      description: "Platform-level metadata and endpoint reference.",
    },
  ];
}
