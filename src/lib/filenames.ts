/**
 * Filename + theme-slug parsing utilities.
 *
 * Shared by the React app (src) and the Node scripts (scripts/). Keep this file
 * dependency-free so it can be imported from both the browser and Node contexts.
 */

/** Acronyms that should be upper-cased when turning a slug into a title. */
const ACRONYMS = new Set([
  "api",
  "apis",
  "cli",
  "sql",
  "sqlite",
  "json",
  "html",
  "css",
  "jsx",
  "tsx",
  "http",
  "https",
  "url",
  "urls",
  "ui",
  "tcc",
  "os",
  "io",
  "id",
  "ids",
  "orm",
  "orms",
  "arc",
  "rest",
  "grpc",
  "rag",
  "llm",
  "llms",
  "ml",
  "ai",
  "xctest",
  "swiftui",
  "duckdb",
  "mongodb",
  "postgresql",
  "mysql",
  "scylladb",
  "cockroachdb",
  "yugabytedb",
  "tidb",
  "opentsdb",
  "lancedb",
  "ravendb",
  "arangodb",
  "couchdb",
  "janusgraph",
  "tigergraph",
  "bigquery",
  "dynamodb",
  "rocksdb",
  "leveldb",
  "lmdb",
  "hnsw",
  "knn",
  "gsi",
  "xdr",
  "wal",
  "ssd",
  "sdk",
  "sdks",
  "jdk",
  "jdks",
  "tcp",
  "udp",
  "ssh",
  "xdcr",
  "ha",
  "ci",
  "cd",
  "iam",
  "rbac",
  "tls",
  "mtls",
  "oidc",
  "jwt",
  "mfa",
  "sso",
  "ycql",
  "ysql",
  "gsql",
  "aql",
  "rql",
  "n1ql",
  "ilp",
  "ttl",
  "pdo",
  "php",
  "ios",
  "macos",
  "ipfs",
  "usdc",
  "sec",
  "edgar",
  "xbrl",
  "fred",
  "fdic",
  "oecd",
  "crsp",
  "wrds",
]);

const KNOWN_CASING: Record<string, string> = {
  applescript: "AppleScript",
  javascript: "JavaScript",
  typescript: "TypeScript",
  nodejs: "Node.js",
  nextjs: "Next.js",
  authjs: "Auth.js",
  questdb: "QuestDB",
  influxdb: "InfluxDB",
  timescaledb: "TimescaleDB",
  singlestore: "SingleStore",
  foundationdb: "FoundationDB",
  cosmos: "Cosmos",
  greenplum: "Greenplum",
  opensearch: "OpenSearch",
  meilisearch: "Meilisearch",
  typesense: "Typesense",
  redis: "Redis",
  valkey: "Valkey",
  aerospike: "Aerospike",
  pinecone: "Pinecone",
  weaviate: "Weaviate",
  milvus: "Milvus",
  chroma: "Chroma",
  vespa: "Vespa",
  qdrant: "Qdrant",
  snowflake: "Snowflake",
  redshift: "Redshift",
  databricks: "Databricks",
};

export function capitalizeWord(word: string): string {
  if (!word) return word;
  const lower = word.toLowerCase();
  if (KNOWN_CASING[lower]) return KNOWN_CASING[lower];
  if (ACRONYMS.has(lower)) return lower.toUpperCase();
  return lower.charAt(0).toUpperCase() + lower.slice(1);
}

export function titleizeWords(words: string[]): string {
  return words.map(capitalizeWord).join(" ");
}

/** `applescript_docs` -> `AppleScript Docs` */
export function themeSlugToTitle(themeSlug: string): string {
  return titleizeWords(themeSlug.split(/[_-]+/).filter(Boolean));
}

/** `introduction-and-fundamentals` -> `Introduction and Fundamentals` */
export function docSlugToTitle(slug: string): string {
  const small = new Set(["and", "or", "the", "of", "to", "for", "with", "in", "a", "an", "vs"]);
  return slug
    .split(/[-_]+/)
    .filter(Boolean)
    .map((word, idx) => {
      const lower = word.toLowerCase();
      if (idx > 0 && small.has(lower)) return lower;
      return capitalizeWord(word);
    })
    .join(" ");
}

/** `01_introduction_and_fundamentals.md` -> `introduction-and-fundamentals` */
export function fileNameToDocSlug(fileName: string): string {
  return stripExt(fileName)
    .replace(/^\d+[_-]?/, "")
    .replace(/_/g, "-")
    .toLowerCase();
}

/** `01_introduction.md` -> 1 ; returns a large number when no numeric prefix. */
export function fileNameToOrder(fileName: string): number {
  const match = fileName.match(/^(\d+)/);
  return match ? parseInt(match[1], 10) : Number.MAX_SAFE_INTEGER;
}

export function stripExt(fileName: string): string {
  return fileName.replace(/\.md$/i, "");
}

export type ParsedDocFileName = {
  order: number;
  slug: string;
  title: string;
};

/** `01_introduction_and_fundamentals.md` -> { order, slug, title } */
export function parseDocFileName(fileName: string): ParsedDocFileName {
  const slug = fileNameToDocSlug(fileName);
  return {
    order: fileNameToOrder(fileName),
    slug,
    title: docSlugToTitle(slug),
  };
}

/** Stable comparator: numbered docs first (by number), then alphabetical. */
export function compareDocs(
  a: { order: number; fileName: string },
  b: { order: number; fileName: string },
): number {
  if (a.order !== b.order) return a.order - b.order;
  return a.fileName.localeCompare(b.fileName);
}
