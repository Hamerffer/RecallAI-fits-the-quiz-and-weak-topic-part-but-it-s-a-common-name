// Phase 0 check: Gemini LLM, Gemini embedding, and Postgres connection.
// Run: npm run check
import { GoogleGenAI } from "@google/genai";
import { pool } from "../lib/db.js";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

const reply = await ai.models.generateContent({
  model: process.env.GEMINI_MODEL!,
  contents: "Say hello in one short sentence.",
});
console.log("LLM:", reply.text);

const emb = await ai.models.embedContent({
  model: "gemini-embedding-001",
  contents: "hello",
  config: { outputDimensionality: 768, taskType: "RETRIEVAL_QUERY" },
});
console.log("Embedding size:", emb.embeddings?.[0]?.values?.length);

const { rows } = await pool.query("SELECT 1 AS ok");
console.log("Database:", rows[0]);
await pool.end();

// Phase 5: web search key (optional until then)
if (process.env.TAVILY_API_KEY) {
  const { webSearch } = await import("../lib/web.js");
  const results = await webSearch("pgvector");
  console.log("Web search:", results.length, "results, first:", results[0]?.url);
} else {
  console.log("Web search: skipped (no TAVILY_API_KEY in .env)");
}
