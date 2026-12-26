// PDF -> page-wise text -> chunks -> embeddings -> chunks table.
import { readFileSync } from "node:fs";
import { basename } from "node:path";
import { eq } from "drizzle-orm";
import { extractText, getDocumentProxy } from "unpdf";
import { db } from "./db.js";
import { embedDocs } from "./gemini.js";
import { chunks } from "./schema.js";

const CHUNK_SIZE = 800;
const OVERLAP = 150;

// Splits one page only, so every chunk keeps a correct page number.
export function chunkPage(text: string): string[] {
  const out: string[] = [];
  for (let i = 0; i < text.length; i += CHUNK_SIZE - OVERLAP) {
    out.push(text.slice(i, i + CHUNK_SIZE));
    if (i + CHUNK_SIZE >= text.length) break; // last chunk reached the end, no tiny leftover
  }
  return out;
}

export async function ingestPdf(path: string): Promise<number> {
  const file = basename(path);
  const pdf = await getDocumentProxy(new Uint8Array(readFileSync(path)));
  const { text: pages } = await extractText(pdf, { mergePages: false });

  const rows = pages.flatMap((pageText, i) =>
    chunkPage(pageText.trim()).map((text) => ({ file, page: i + 1, text })),
  );
  if (rows.length === 0) throw new Error(`No text found in ${file}. It may be a scanned PDF (needs OCR).`);

  // Embed first: if Gemini fails, the old rows for this file are still there.
  const embeddings = await embedDocs(rows.map((r) => r.text));

  // Delete + insert together, so a failed insert never leaves the file with zero rows.
  await db.transaction(async (tx) => {
    await tx.delete(chunks).where(eq(chunks.file, file));
    await tx.insert(chunks).values(rows.map((r, i) => ({ ...r, embedding: embeddings[i] })));
  });
  return rows.length;
}
