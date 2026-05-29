/**
 * validate-content.ts — sanity-check the content tree and generated artifacts.
 * Exits non-zero on errors; warnings do not fail the build.
 */
import fs from "fs-extra";
import path from "node:path";
import fg from "fast-glob";
import { CONTENT_DIR, ROOT, scanThemes } from "./content-core.js";

async function main() {
  const errors: string[] = [];
  const warnings: string[] = [];

  // 1. content/themes exists
  if (!(await fs.pathExists(CONTENT_DIR))) {
    console.error(`ERROR: content/themes does not exist (${CONTENT_DIR})`);
    process.exit(1);
  }

  const { themes } = await scanThemes();

  // 2. at least one theme
  if (themes.length === 0) errors.push("No theme folders with Markdown found.");

  for (const theme of themes) {
    // 3. each theme has >= 1 doc
    if (theme.docCount === 0) {
      errors.push(`Theme '${theme.slug}' has no Markdown documents.`);
    }

    const seenSlugs = new Map<string, string>();
    for (const doc of theme.docs) {
      // 4. .md extension
      if (!/\.md$/i.test(doc.fileName)) {
        errors.push(`${theme.slug}/${doc.fileName} is not a .md file.`);
      }
      // 5. numeric prefix validity (when present)
      const prefix = doc.fileName.match(/^(\d+)/);
      if (prefix && Number.isNaN(parseInt(prefix[1], 10))) {
        errors.push(`${theme.slug}/${doc.fileName} has an invalid numeric prefix.`);
      }
      // 6. duplicate slugs
      if (seenSlugs.has(doc.slug)) {
        errors.push(
          `Duplicate slug '${doc.slug}' in ${theme.slug}: ` +
            `${seenSlugs.get(doc.slug)} & ${doc.fileName}`,
        );
      }
      seenSlugs.set(doc.slug, doc.fileName);

      // 7. empty content
      if (!doc.content.trim()) {
        errors.push(`${theme.slug}/${doc.fileName} is empty.`);
      }

      // 8. broken local related-file links (warn only)
      const links = doc.content.matchAll(/\]\((\.?\/?[\w./-]+\.md)\)/g);
      for (const link of links) {
        const target = link[1].replace(/^\.\//, "");
        const base = path.basename(target);
        const exists = await fs.pathExists(
          path.join(CONTENT_DIR, theme.slug, base),
        );
        if (!exists) {
          warnings.push(
            `${theme.slug}/${doc.fileName}: related link not found -> ${link[1]}`,
          );
        }
      }
    }
  }

  // 9 & 10. generated fetch + search index (warn if missing — they get built later)
  const fetchIndex = path.join(ROOT, "public", "fetch", "index.json");
  if (!(await fs.pathExists(fetchIndex))) {
    warnings.push("public/fetch/index.json not generated yet (run generate:fetch).");
  }
  const kw = path.join(ROOT, "public", "search", "keyword-index.json");
  if (!(await fs.pathExists(kw))) {
    warnings.push("public/search/keyword-index.json not generated yet (run generate:keyword).");
  }

  const mdCount = (await fg("**/*.md", { cwd: CONTENT_DIR })).length;
  console.log("SearchBox content validation");
  console.log(`  Themes:        ${themes.length}`);
  console.log(`  Markdown files: ${mdCount}`);
  console.log(`  Warnings:      ${warnings.length}`);
  console.log(`  Errors:        ${errors.length}`);

  if (warnings.length) {
    console.log("\nWarnings:");
    for (const w of warnings.slice(0, 40)) console.log(`  - ${w}`);
    if (warnings.length > 40) console.log(`  … and ${warnings.length - 40} more`);
  }
  if (errors.length) {
    console.log("\nErrors:");
    for (const e of errors) console.log(`  - ${e}`);
    process.exit(1);
  }
  console.log("\nValidation passed.");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
