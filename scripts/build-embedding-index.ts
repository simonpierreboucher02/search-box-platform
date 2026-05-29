/**
 * build-embedding-index.ts — chunk all docs and (optionally) embed them locally.
 *
 * 1. Scans content/themes.
 * 2. Splits each document into heading-based chunks (~300–1000 tokens).
 * 3. Writes data/embeddings/chunks.json + manifest.json.
 * 4. Invokes the local Python embedder (server/embed_chunks.py) to produce
 *    data/embeddings/vectors.json. If Python/model is unavailable, chunks are
 *    still written and instructions are printed.
 */
import fs from "fs-extra";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { DOMAIN, ROOT, scanThemes } from "./content-core.js";

const MAX_CHARS = 3200; // ~800 tokens
const MIN_CHARS = 120;

type Chunk = {
  id: string;
  theme: string;
  fileName: string;
  docSlug: string;
  title: string;
  heading: string;
  content: string;
  fetchPath: string;
  fetchUrl: string;
  themePath: string;
  docPath: string;
};

/** Split a markdown body into (heading, text) sections, keeping code fences intact. */
function splitByHeadings(markdown: string): { heading: string; text: string }[] {
  const sections: { heading: string; text: string }[] = [];
  let heading = "Overview";
  let buf: string[] = [];
  let inFence = false;

  const flush = () => {
    const text = buf.join("\n").trim();
    if (text) sections.push({ heading, text });
    buf = [];
  };

  for (const line of markdown.split("\n")) {
    if (/^\s*```/.test(line)) {
      inFence = !inFence;
      buf.push(line);
      continue;
    }
    const m = !inFence && line.match(/^(#{1,6})\s+(.+?)\s*#*\s*$/);
    if (m) {
      flush();
      heading = m[2].trim();
      continue;
    }
    buf.push(line);
  }
  flush();
  return sections;
}

/** Further split oversized text into <= MAX_CHARS pieces on paragraph boundaries. */
function packParagraphs(text: string): string[] {
  if (text.length <= MAX_CHARS) return [text];
  const paras = text.split(/\n{2,}/);
  const out: string[] = [];
  let cur = "";
  for (const p of paras) {
    if ((cur + "\n\n" + p).length > MAX_CHARS && cur) {
      out.push(cur.trim());
      cur = p;
    } else {
      cur = cur ? cur + "\n\n" + p : p;
    }
  }
  if (cur.trim()) out.push(cur.trim());
  return out;
}

async function main() {
  const { themes, docs } = await scanThemes();
  const chunks: Chunk[] = [];

  for (const doc of docs) {
    const sections = splitByHeadings(doc.content);
    let n = 0;
    for (const section of sections) {
      for (const piece of packParagraphs(section.text)) {
        if (piece.length < MIN_CHARS && sections.length > 1) continue;
        n += 1;
        const id = `${doc.theme}:${doc.fileName.replace(/\.md$/, "")}:chunk_${String(
          n,
        ).padStart(3, "0")}`;
        chunks.push({
          id,
          theme: doc.theme,
          fileName: doc.fileName,
          docSlug: doc.slug,
          title: doc.title,
          heading: section.heading,
          content: `${doc.title} — ${section.heading}\n\n${piece}`,
          fetchPath: doc.fetchPath,
          fetchUrl: doc.fetchUrl,
          themePath: `/theme/${doc.theme}`,
          docPath: doc.docPath,
        });
      }
    }
  }

  const embeddingsDir = path.join(ROOT, "data", "embeddings");
  await fs.ensureDir(embeddingsDir);
  await fs.writeJson(path.join(embeddingsDir, "chunks.json"), chunks, {
    spaces: 0,
  });

  const model =
    process.env.SEARCHBOX_EMBEDDING_MODEL ||
    "sentence-transformers/all-MiniLM-L6-v2";

  await fs.writeJson(
    path.join(embeddingsDir, "manifest.json"),
    {
      model,
      createdAt: process.env.SEARCHBOX_BUILD_TIME || new Date(0).toISOString(),
      chunkCount: chunks.length,
      themeCount: themes.length,
      dimensions: null,
      vectorsBuilt: false,
      domain: DOMAIN,
    },
    { spaces: 2 },
  );

  console.log("SearchBox Embedding Index — chunks built");
  console.log(`  Themes:    ${themes.length}`);
  console.log(`  Documents: ${docs.length}`);
  console.log(`  Chunks:    ${chunks.length}`);
  console.log(`  Model:     ${model}`);
  console.log(`  Output:    data/embeddings/chunks.json`);

  // Try to embed locally via the Python helper.
  const py = process.env.PYTHON_BIN || "python3";
  const helper = path.join(ROOT, "server", "embed_chunks.py");
  console.log(`\nEmbedding chunks via ${py} ${path.relative(ROOT, helper)} …`);
  const res = spawnSync(py, [helper], {
    cwd: ROOT,
    stdio: "inherit",
    env: process.env,
  });
  if (res.status !== 0) {
    console.log(
      "\n[note] Local embedding step did not complete (Python or " +
        "sentence-transformers may be missing).\n" +
        "Chunks are written. To build vectors:\n" +
        "  cd server && pip install -r requirements.txt && cd ..\n" +
        "  python3 server/embed_chunks.py",
    );
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
