// Question -> embedding -> top chunks -> Gemini answer with page number.
import { cosineDistance } from "drizzle-orm";
import { db } from "./db.js";
import { embedQuery, generate } from "./gemini.js";
import { chunks } from "./schema.js";

const TOP_K = 3;
export const NOT_FOUND = "Notes mein nahi mila";

export async function ask(question: string) {
  const distance = cosineDistance(chunks.embedding, await embedQuery(question));
  const sources = await db
    .select({ file: chunks.file, page: chunks.page, text: chunks.text, distance })
    .from(chunks)
    .orderBy(distance)
    .limit(TOP_K);

  if (sources.length === 0) return { answer: NOT_FOUND, sources }; // nothing ingested yet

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

  return { answer: (await generate(prompt)).trim(), sources };
}
