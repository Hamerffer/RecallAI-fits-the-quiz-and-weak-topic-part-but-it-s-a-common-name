// Question -> embedding -> top chunks -> Gemini answer with page number.
import { cosineDistance, inArray } from "drizzle-orm";
import { db } from "./db.js";
import { embedQuery, generate } from "./gemini.js";
import { chunks } from "./schema.js";

const TOP_K = 3;
export const NOT_FOUND = "Notes mein nahi mila";

type Source = { file: string; page: number; text: string };

// Nearest chunks to a question embedding. `files` limits the search (the evaluation uses it).
export function search(queryEmbedding: number[], topK = TOP_K, files?: string[]) {
  const distance = cosineDistance(chunks.embedding, queryEmbedding);
  return db
    .select({ file: chunks.file, page: chunks.page, text: chunks.text, distance })
    .from(chunks)
    .where(files ? inArray(chunks.file, files) : undefined)
    .orderBy(distance)
    .limit(topK);
}

export async function answer(question: string, sources: Source[]): Promise<string> {
  if (sources.length === 0) return NOT_FOUND; // nothing ingested yet

  const context = sources.map((s) => `[${s.file}, page ${s.page}]\n${s.text}`).join("\n\n---\n\n");
  const prompt = `Answer the question using only the notes below.
Rules:
- Use only the notes. Do not use outside knowledge.
- Answer in the same language as the question.
- End the answer with its source as (file, page N).
- If the notes do not contain the answer, reply exactly: ${NOT_FOUND}

Notes:
${context}

Question: ${question}`;

  return (await generate(prompt)).trim();
}

export async function ask(question: string, topK = TOP_K) {
  const sources = await search(await embedQuery(question), topK);
  return { answer: await answer(question, sources), sources };
}
