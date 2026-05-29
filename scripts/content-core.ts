/**
 * Content scanning core — shared by all Node scripts.
 *
 * Scans content/themes, parses Markdown + optional frontmatter, and produces
 * normalized SearchBoxTheme / SearchBoxDoc records. Node-only (uses gray-matter / fs).
 */
import fg from "fast-glob";
import matter from "gray-matter";
import fs from "fs-extra";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  compareDocs,
  parseDocFileName,
  themeSlugToTitle,
} from "../src/lib/filenames.js";
import type {
  DocFrontmatter,
  SearchBoxDoc,
  SearchBoxTheme,
  SourceType,
} from "../src/lib/types.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const ROOT = path.resolve(__dirname, "..");
export const CONTENT_DIR = path.join(ROOT, "content", "themes");
export const DOMAIN =
  process.env.VITE_SEARCHBOX_DOMAIN?.replace(/\/$/, "") || "https://www.search-box.ai";

/** Extract markdown headings (## …) while skipping fenced code blocks. */
export function extractHeadings(markdown: string): string[] {
  const headings: string[] = [];
  let inFence = false;
  for (const line of markdown.split("\n")) {
    if (/^\s*```/.test(line)) {
      inFence = !inFence;
      continue;
    }
    if (inFence) continue;
    const m = line.match(/^#{1,6}\s+(.+?)\s*#*\s*$/);
    if (m) headings.push(m[1].trim());
  }
  return headings;
}

/** First meaningful paragraph, used as an excerpt. */
export function makeExcerpt(markdown: string, max = 220): string {
  let inFence = false;
  for (const rawLine of markdown.split("\n")) {
    const line = rawLine.trim();
    if (/^```/.test(line)) {
      inFence = !inFence;
      continue;
    }
    if (inFence) continue;
    if (!line) continue;
    if (/^#{1,6}\s+/.test(line)) continue;
    if (/^[-*>|]/.test(line)) continue;
    if (/^---+$/.test(line)) continue;
    const clean = line
      .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
      .replace(/[`*_]/g, "")
      .trim();
    if (clean.length < 20) continue;
    return clean.length > max ? clean.slice(0, max).trimEnd() + "…" : clean;
  }
  return "";
}

function asString(v: unknown): string | undefined {
  return typeof v === "string" && v.trim() ? v.trim() : undefined;
}

function buildDoc(theme: string, fileName: string, raw: string): SearchBoxDoc {
  const parsed = matter(raw);
  const fm = parsed.data as DocFrontmatter;
  const body = parsed.content;
  const inferred = parseDocFileName(fileName);

  const title = asString(fm.title) ?? inferred.title;
  const slug = asString(fm.slug) ?? inferred.slug;
  const order =
    typeof fm.order === "number" && Number.isFinite(fm.order)
      ? fm.order
      : inferred.order;

  const fetchPath = `/fetch/${theme}/${fileName}`;
  const docPath = `/theme/${theme}/${slug}`;

  return {
    theme,
    fileName,
    slug,
    title,
    order,
    content: body,
    excerpt: asString(fm.description) ?? makeExcerpt(body),
    description: asString(fm.description),
    tags: Array.isArray(fm.tags) ? fm.tags.map(String) : undefined,
    headings: extractHeadings(body),
    agentReady: fm.agent_ready !== false,
    sourceUrl: asString(fm.source_url),
    sourceType: (asString(fm.source_type) as SourceType) ?? "unknown",
    fetchPath,
    fetchUrl: `${DOMAIN}${fetchPath}`,
    docPath,
  };
}

/** Scan the whole content tree into themes + flat docs list. */
export async function scanThemes(): Promise<{
  themes: SearchBoxTheme[];
  docs: SearchBoxDoc[];
}> {
  if (!(await fs.pathExists(CONTENT_DIR))) {
    throw new Error(`Content directory not found: ${CONTENT_DIR}`);
  }

  const themeDirs = (await fs.readdir(CONTENT_DIR, { withFileTypes: true }))
    .filter((d) => d.isDirectory())
    .map((d) => d.name)
    .sort((a, b) => a.localeCompare(b));

  const themes: SearchBoxTheme[] = [];
  const allDocs: SearchBoxDoc[] = [];

  for (const theme of themeDirs) {
    const files = await fg("*.md", {
      cwd: path.join(CONTENT_DIR, theme),
      onlyFiles: true,
    });
    const docs: SearchBoxDoc[] = [];
    for (const fileName of files) {
      if (/^readme\.md$/i.test(fileName)) continue; // skip meta READMEs
      const raw = await fs.readFile(
        path.join(CONTENT_DIR, theme, fileName),
        "utf8",
      );
      if (!raw.trim()) continue; // skip empty
      docs.push(buildDoc(theme, fileName, raw));
    }
    docs.sort(compareDocs);
    if (docs.length === 0) continue;

    // Ensure slugs are unique within a theme (disambiguate by numeric prefix).
    const slugSeen = new Map<string, number>();
    for (const doc of docs) {
      const n = (slugSeen.get(doc.slug) ?? 0) + 1;
      slugSeen.set(doc.slug, n);
      if (n > 1) {
        const suffix =
          doc.order === Number.MAX_SAFE_INTEGER ? String(n) : String(doc.order);
        doc.slug = `${doc.slug}-${suffix}`;
        doc.docPath = `/theme/${theme}/${doc.slug}`;
      }
    }
    themes.push({
      slug: theme,
      title: themeSlugToTitle(theme),
      docCount: docs.length,
      docs,
    });
    allDocs.push(...docs);
  }

  return { themes, docs: allDocs };
}

/** Strip the heavy `content` field for metadata-only outputs. */
export function stripContent(doc: SearchBoxDoc): SearchBoxDoc {
  return { ...doc, content: "" };
}
