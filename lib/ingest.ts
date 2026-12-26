// PDF -> page-wise text -> chunks -> embeddings -> chunks table.
import { basename } from "node:path";
import { eq } from "drizzle-orm";
import { extractText, getDocumentProxy } from "unpdf";
import { db } from "./db.js";
import { embedDocs } from "./gemini.js";
import { chunks } from "./schema.js";

const CHUNK_SIZE = 800;
const OVERLAP = 150;

export type Chunking = { size: number; overlap: number };
const DEFAULT_CHUNKING: Chunking = { size: CHUNK_SIZE, overlap: OVERLAP };

// Splits one page only, so every chunk keeps a correct page number.
export function chunkPage(text: string, { size, overlap }: Chunking = DEFAULT_CHUNKING): string[] {
  if (overlap >= size) throw new Error("overlap must be smaller than chunk size"); // else the loop never moves
  const out: string[] = [];
  for (let i = 0; i < text.length; i += size - overlap) {
    out.push(text.slice(i, i + size));
    if (i + size >= text.length) break; // last chunk reached the end, no tiny leftover
  }
  return out;
}

// Thrown for PDFs we can't read text from; the upload route shows it to the user as-is.
export class NoTextError extends Error {}

export async function ingestPdf(bytes: Uint8Array, fileName: string, chunking = DEFAULT_CHUNKING): Promise<number> {
  const file = basename(fileName); // browsers can send names like "../../x.pdf"
  let pages: string[];
  try {
    const pdf = await getDocumentProxy(bytes);
    pages = (await extractText(pdf, { mergePages: false })).text;
  } catch {
    throw new NoTextError(`${file} could not be read as a PDF.`);
  }

  const rows = pages.flatMap((pageText, i) =>
    chunkPage(pageText.trim(), chunking).map((text) => ({ file, page: i + 1, text })),
  );
  if (rows.length === 0) throw new NoTextError(`No text found in ${file}. It may be a scanned PDF (needs OCR).`);

  // Embed first: if Gemini fails, the old rows for this file are still there.
  const embeddings = await embedDocs(rows.map((r) => r.text));

  // Delete + insert together, so a failed insert never leaves the file with zero rows.
  await db.transaction(async (tx) => {
    await tx.delete(chunks).where(eq(chunks.file, file));
    await tx.insert(chunks).values(rows.map((r, i) => ({ ...r, embedding: embeddings[i] })));
  });
  return rows.length;
}
