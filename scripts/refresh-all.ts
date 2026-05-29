/**
 * refresh-all.ts — run the full content pipeline (no embeddings):
 * validate -> scan -> generate fetch -> generate keyword index.
 */
import { spawnSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const steps: [string, string][] = [
  ["validate", "validate-content.ts"],
  ["scan", "scan-content.ts"],
  ["generate:fetch", "generate-public-fetch.ts"],
  ["generate:keyword", "generate-keyword-index.ts"],
];

const env = { ...process.env, SEARCHBOX_BUILD_TIME: new Date().toISOString() };

for (const [label, file] of steps) {
  console.log(`\n=== ${label} ===`);
  const res = spawnSync("tsx", [path.join(__dirname, file)], {
    stdio: "inherit",
    env,
  });
  if (res.status !== 0) {
    console.error(`Step '${label}' failed.`);
    process.exit(res.status ?? 1);
  }
}

console.log("\nSearchBox refresh complete.");
console.log("Next: `npm run dev` (frontend) and optionally `npm run embeddings:build`.");
