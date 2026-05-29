export type SourceType =
  | "official_docs"
  | "github"
  | "manual"
  | "generated"
  | "unknown";

export type DocFrontmatter = {
  title?: string;
  slug?: string;
  order?: number;
  description?: string;
  tags?: string[];
  agent_ready?: boolean;
  source_url?: string;
  source_type?: SourceType;
  last_updated?: string;
};

export type SearchBoxDoc = {
  theme: string;
  fileName: string;
  slug: string;
  title: string;
  order: number;
  content: string;
  excerpt?: string;
  description?: string;
  tags?: string[];
  headings: string[];
  agentReady: boolean;
  sourceUrl?: string;
  sourceType: SourceType;
  fetchPath: string;
  fetchUrl: string;
  docPath: string;
};

export type SearchBoxTheme = {
  slug: string;
  title: string;
  docCount: number;
  docs: SearchBoxDoc[];
};

export type ThemeSummary = {
  slug: string;
  title: string;
  docCount: number;
  indexUrl: string;
  allMarkdownUrl: string;
  themePath: string;
};

export type SearchResult = {
  rank: number;
  score: number;
  theme: string;
  title: string;
  fileName: string;
  heading?: string;
  snippet: string;
  fetchPath: string;
  fetchUrl: string;
  docPath: string;
};

export type SearchResponse = {
  query: string;
  model: string;
  topK: number;
  theme: string | null;
  results: SearchResult[];
};

export type SearchMode = "semantic" | "keyword";
