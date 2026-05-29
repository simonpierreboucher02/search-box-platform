/** Browser-side markdown helpers. Raw content is fetched from /fetch at runtime. */

/** GitHub-style heading slug, matching rehype-slug output closely enough for TOC. */
export function slugifyHeading(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
}

/** Fetch a raw Markdown document from the generated /fetch endpoint. */
export async function fetchRawMarkdown(fetchPath: string): Promise<string> {
  const res = await fetch(fetchPath);
  if (!res.ok) {
    throw new Error(`Failed to fetch ${fetchPath} (${res.status})`);
  }
  return res.text();
}

/** Strip YAML frontmatter for display (the fetch files keep frontmatter intact). */
export function stripFrontmatter(markdown: string): string {
  return markdown.replace(/^---\n[\s\S]*?\n---\n?/, "");
}
