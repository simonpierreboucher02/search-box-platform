/**
 * scan-content.ts — scan content/themes and emit metadata JSON for the React app.
 * The app fetches raw Markdown at runtime from /fetch, so generated JSON omits
 * the heavy `content` field (metadata only).
 */
import fs from "fs-extra";
import path from "node:path";
import { ROOT, scanThemes } from "./content-core.js";
import type { SearchBoxDoc } from "../src/lib/types.js";

/** Lightweight projection for the app bundle (no heavy content/headings). */
function slimDoc(d: SearchBoxDoc) {
  return {
    theme: d.theme,
    fileName: d.fileName,
    slug: d.slug,
    title: d.title,
    order: d.order,
    excerpt: d.excerpt,
    tags: d.tags,
    agentReady: d.agentReady,
    fetchPath: d.fetchPath,
    fetchUrl: d.fetchUrl,
    docPath: d.docPath,
  };
}

async function main() {
  const { themes, docs } = await scanThemes();
  const dataDir = path.join(ROOT, "src", "data");
  await fs.ensureDir(dataDir);

  const themesOut = themes.map((t) => ({
    slug: t.slug,
    title: t.title,
    docCount: t.docCount,
    docs: t.docs.map(slimDoc),
  }));
  const docsOut = docs.map(slimDoc);

  await fs.writeJson(path.join(dataDir, "themes.generated.json"), themesOut, {
    spaces: 0,
  });
  await fs.writeJson(path.join(dataDir, "docs.generated.json"), docsOut, {
    spaces: 0,
  });

  console.log("SearchBox content scanned");
  console.log(`  Themes:    ${themes.length}`);
  console.log(`  Documents: ${docs.length}`);
  console.log(`  Output:    src/data/themes.generated.json, docs.generated.json`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
