// All Gemini calls in one place: embeddings for chunks and questions, plus text generation.
import { ApiError, type Content, type FunctionDeclaration, GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

// Gemini sometimes answers 503 ("high demand") or the network drops; both usually pass in seconds.
// Retries twice (after 2s, then 4s). 429 is not retried here: a rate limit needs a longer wait.
async function retry<T>(call: () => Promise<T>): Promise<T> {
  for (let attempt = 0; ; attempt++) {
    try {
      return await call();
    } catch (err) {
      const transient = (err instanceof ApiError && err.status === 503) || (err instanceof TypeError && err.message === "fetch failed");
      if (!transient || attempt === 2) throw err;
      await new Promise((r) => setTimeout(r, 2000 * 2 ** attempt));
    }
  }
}

const EMBED_MODEL = "gemini-embedding-001";
const EMBED_DIM = 768; // must match vector(768) in lib/schema.ts
const BATCH = 100; // max texts per embedContent request

async function embed(texts: string[], taskType: string): Promise<number[][]> {
  const out: number[][] = [];
  for (let i = 0; i < texts.length; i += BATCH) {
    const batch = texts.slice(i, i + BATCH);
    const res = await retry(() =>
      ai.models.embedContent({ model: EMBED_MODEL, contents: batch, config: { outputDimensionality: EMBED_DIM, taskType } }),
    );
    const vectors = (res.embeddings ?? []).map((e) => e.values ?? []);
    // A missing vector would shift every later embedding onto the wrong chunk.
    if (vectors.length !== batch.length || vectors.some((v) => v.length !== EMBED_DIM)) {
      throw new Error(`Embedding failed: sent ${batch.length} texts, got ${vectors.length} vectors`);
    }
    out.push(...vectors);
  }
  return out;
}

export const embedDocs = (texts: string[]) => embed(texts, "RETRIEVAL_DOCUMENT");

export const embedQueries = (texts: string[]) => embed(texts, "RETRIEVAL_QUERY");

export async function embedQuery(text: string): Promise<number[]> {
  const [vector] = await embedQueries([text]);
  return vector;
}

export async function generate(prompt: string): Promise<string> {
  const res = await retry(() => ai.models.generateContent({ model: process.env.GEMINI_MODEL!, contents: prompt }));
  return res.text ?? "";
}

// One agent step: the model either answers with text or asks for tool calls (res.functionCalls).
export function generateWithTools(contents: Content[], systemInstruction: string, functionDeclarations: FunctionDeclaration[]) {
  return retry(() =>
    ai.models.generateContent({
      model: process.env.GEMINI_MODEL!,
      contents,
      config: { systemInstruction, tools: [{ functionDeclarations }] },
    }),
  );
}

// Asks for JSON shaped by `schema` (JSON Schema). The caller must still check the values.
export async function generateJson<T>(prompt: string, schema: object): Promise<T> {
  const res = await retry(() =>
    ai.models.generateContent({
      model: process.env.GEMINI_MODEL!,
      contents: prompt,
      config: { responseMimeType: "application/json", responseJsonSchema: schema },
    }),
  );
  return JSON.parse(res.text ?? "null") as T;
}
