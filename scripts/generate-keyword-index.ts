/**
 * generate-keyword-index.ts — build the static keyword search index used as a
 * fallback when the semantic search server is unavailable.
 *
 *   public/search/keyword-index.json
 *   src/data/keyword-search.generated.json
 */
import fs from "fs-extra";
import path from "node:path";
import { ROOT, scanThemes } from "./content-core.js";

const CONTENT_CAP = 4000; // cap per-doc content to keep the index reasonable

async function main() {
  const { docs } = await scanThemes();

  const records = docs.map((d, i) => ({
    id: `${d.theme}:${d.fileName}`,
    idx: i,
    theme: d.theme,
    title: d.title,
    slug: d.slug,
    fileName: d.fileName,
    headings: d.headings,
    excerpt: d.excerpt ?? "",
    tags: d.tags ?? [],
    content: d.content.slice(0, CONTENT_CAP),
    fetchPath: d.fetchPath,
    fetchUrl: d.fetchUrl,
    docPath: d.docPath,
  }));

  const payload = {
    generatedAt: process.env.SEARCHBOX_BUILD_TIME || new Date(0).toISOString(),
    count: records.length,
    fields: ["title", "headings", "excerpt", "tags", "content"],
    storeFields: [
      "theme",
      "title",
      "slug",
      "fileName",
      "excerpt",
      "fetchPath",
      "fetchUrl",
      "docPath",
    ],
    records,
  };

  const publicSearch = path.join(ROOT, "public", "search");
  await fs.ensureDir(publicSearch);
  await fs.writeJson(path.join(publicSearch, "keyword-index.json"), payload, {
    spaces: 0,
  });

  const dataDir = path.join(ROOT, "src", "data");
  await fs.ensureDir(dataDir);
  await fs.writeJson(
    path.join(dataDir, "keyword-search.generated.json"),
    payload,
    { spaces: 0 },
  );

  console.log("SearchBox keyword index generated");
  console.log(`  Records: ${records.length}`);
  console.log(`  Output:  public/search/keyword-index.json`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
