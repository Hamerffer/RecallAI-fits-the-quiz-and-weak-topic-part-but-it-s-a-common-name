// Phase 3: measures search (Recall@k) and answers (graded by Gemini) on tests/questions.csv,
// for several chunk sizes and top-k values. Writes tests/results.md.
// Run: npm run evaluate
// It re-ingests the test PDFs several times; don't use the web app while it runs.
import assert from "node:assert/strict";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { ApiError } from "@google/genai";
import { pool } from "../lib/db.js";
import { embedQueries, generate } from "../lib/gemini.js";
import { type Chunking, ingestPdf } from "../lib/ingest.js";
import { answer, NOT_FOUND, search } from "../lib/rag.js";

const BASELINE = { size: 800, overlap: 150, topK: 3 }; // what the app uses
const CHUNKINGS: Chunking[] = [{ size: 400, overlap: 75 }, { size: 800, overlap: 150 }, { size: 1200, overlap: 200 }];
const TOP_KS = [1, 3, 5];
const DELAY_MS = 4000; // pause before each Gemini call, to stay under free-tier rate limits

type Question = { question: string; expected: string; file: string; pages: number[] };
type Config = Chunking & { topK: number };

// One CSV line -> fields. Handles "quoted, fields" and "" escapes.
function parseCsvLine(line: string): string[] {
  return [...line.matchAll(/(?:^|,)(?:"((?:[^"]|"")*)"|([^,]*))/g)].map((m) =>
    m[1] !== undefined ? m[1].replace(/""/g, '"') : m[2],
  );
}
assert.deepEqual(parseCsvLine('"a, ""b""",c,,'), ['a, "b"', "c", "", ""]); // self-check of the parser

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

// Every Gemini call goes through here: wait first, retry up to 3 times on 429.
async function gemini<T>(call: () => Promise<T>): Promise<T> {
  for (let attempt = 1; ; attempt++) {
    await sleep(DELAY_MS);
    try {
      return await call();
    } catch (err) {
      if (!(err instanceof ApiError && err.status === 429) || attempt === 3) throw err;
      console.log("  429 rate limit, waiting 60s...");
      await sleep(60_000);
    }
  }
}

async function judge(q: Question, got: string): Promise<boolean> {
  const verdict = await gemini(() =>
    generate(`You are grading answers from a notes assistant.
Question: ${q.question}
Expected answer: ${q.expected}
Assistant answer: ${got}
Is the assistant answer correct and does it match the expected answer? Extra correct detail is fine. Missing the main point, or saying something wrong, is not.
Reply with exactly one word: CORRECT or WRONG.`),
  );
  return verdict.trim().toUpperCase().startsWith("CORRECT");
}

const pct = (n: number, total: number) => (total ? `${Math.round((100 * n) / total)}%` : "-");
const label = (c: Config) => `${c.size}/${c.overlap}, top-${c.topK}`;
const cell = (s: string) => s.replace(/\s+/g, " ").replace(/\|/g, "\\|");

// ---- Load questions ----
const [, ...lines] = readFileSync("tests/questions.csv", "utf8").split(/\r?\n/).filter((l) => l.trim());
const questions: Question[] = lines.map((line, i) => {
  const fields = parseCsvLine(line);
  if (fields.length !== 4) throw new Error(`tests/questions.csv line ${i + 2}: expected 4 fields, got ${fields.length}`);
  const [question, expected, file, page] = fields;
  return { question, expected, file, pages: page ? page.split(";").map(Number) : [] };
});
const inNotes = questions.filter((q) => q.pages.length > 0);
const outside = questions.filter((q) => q.pages.length === 0);
const files = [...new Set(inNotes.map((q) => q.file))];
for (const f of files) {
  if (!existsSync(`data/${f}`)) throw new Error(`data/${f} not found. Run: npm run make-test-notes`);
}
console.log(`${questions.length} questions (${inNotes.length} in notes, ${outside.length} outside), files: ${files.join(", ")}`);

let current: Chunking | null = null;
async function ingestAll(c: Chunking) {
  if (current?.size === c.size && current.overlap === c.overlap) return;
  for (const f of files) {
    const n = await gemini(() => ingestPdf(new Uint8Array(readFileSync(`data/${f}`)), f, c));
    console.log(`ingested ${f} with ${c.size}/${c.overlap}: ${n} chunks`);
  }
  current = c;
}

// Rank of the first chunk from the right file and page, or -1.
const hitRank = (q: Question, top: { file: string; page: number }[]) =>
  top.findIndex((s) => s.file === q.file && q.pages.includes(s.page));

try {
  // The question embedding doesn't depend on chunking, so embed all questions once.
  const vectors = await gemini(() => embedQueries(questions.map((q) => q.question)));
  const vectorOf = new Map(questions.map((q, i) => [q, vectors[i]]));

  // ---- 1. Search: Recall@k for every chunking x top-k ----
  const maxK = Math.max(...TOP_KS);
  const recall: (Config & { hits: number })[] = [];
  const baselineMisses: string[] = [];
  for (const c of CHUNKINGS) {
    await ingestAll(c);
    const ranks: number[] = [];
    for (const q of inNotes) {
      const top = await search(vectorOf.get(q)!, maxK, files); // top-5 contains top-1 and top-3
      const rank = hitRank(q, top);
      ranks.push(rank);
      if (c.size === BASELINE.size && (rank < 0 || rank >= BASELINE.topK)) {
        baselineMisses.push(`| ${cell(q.question)} | ${q.pages.join(";")} | ${top.slice(0, BASELINE.topK).map((s) => s.page).join(", ")} |`);
      }
    }
    for (const k of TOP_KS) {
      const hits = ranks.filter((r) => r >= 0 && r < k).length;
      recall.push({ ...c, topK: k, hits });
      console.log(`Recall@${k} (${c.size}/${c.overlap}): ${pct(hits, inNotes.length)}`);
    }
  }

  // ---- 2. Answers: baseline + the best other search setup ----
  const isBaseline = (c: Config) => c.size === BASELINE.size && c.topK === BASELINE.topK;
  const best = recall
    .filter((c) => !isBaseline(c))
    .sort((a, b) => b.hits - a.hits || a.topK - b.topK || Math.abs(a.size - 800) - Math.abs(b.size - 800))[0];
  const answerConfigs: Config[] = [best, BASELINE]; // baseline last, so the app's chunks end up as default

  const answerResults: { config: Config; rows: string[]; correct: number; pageOk: number; refusedOk: number; falseRefusals: number }[] = [];
  for (const config of answerConfigs) {
    await ingestAll(config);
    console.log(`\nAnswers for ${label(config)}`);
    const result = { config, rows: [] as string[], correct: 0, pageOk: 0, refusedOk: 0, falseRefusals: 0 };
    for (const q of questions) {
      const sources = await search(vectorOf.get(q)!, config.topK, files);
      const got = await gemini(() => answer(q.question, sources));
      const refused = got.startsWith(NOT_FOUND);
      const cited = [...got.matchAll(/page\s+(\d+)/gi)].map((m) => Number(m[1]));
      let verdict: string;
      if (q.pages.length === 0) {
        verdict = refused ? "correct refusal" : "WRONG (answered)";
        if (refused) result.refusedOk++;
      } else if (refused) {
        verdict = "WRONG (false refusal)";
        result.falseRefusals++;
      } else {
        const ok = await judge(q, got);
        verdict = ok ? "correct" : "WRONG";
        if (ok) result.correct++;
        if (cited.some((p) => q.pages.includes(p))) result.pageOk++;
      }
      console.log(`  ${verdict.padEnd(22)} ${q.question}`);
      result.rows.push(`| ${cell(q.question)} | ${q.pages.join(";") || "-"} | ${cited.join(", ") || "-"} | ${verdict} | ${cell(got).slice(0, 140)} |`);
    }
    answerResults.push(result);
  }

  // ---- 3. Write tests/results.md ----
  const recallTable = CHUNKINGS.map((c) => {
    const cells = TOP_KS.map((k) => pct(recall.find((r) => r.size === c.size && r.topK === k)!.hits, inNotes.length));
    return `| ${c.size}/${c.overlap} | ${cells.join(" | ")} |`;
  });
  const answerTable = answerResults.map(
    (r) =>
      `| ${label(r.config)} | ${pct(r.correct, inNotes.length)} | ${pct(r.pageOk, inNotes.length)} | ${pct(r.refusedOk, outside.length)} | ${pct(r.falseRefusals, inNotes.length)} |`,
  );
  const md = `# Evaluation results

Date: ${new Date().toISOString().slice(0, 10)}. LLM: \`${process.env.GEMINI_MODEL}\` (also the grader). Questions: ${questions.length} (${inNotes.length} in notes, ${outside.length} outside). Notes: ${files.join(", ")}.

## Search: Recall@k (correct page in the top-k chunks)

| Chunk size/overlap | ${TOP_KS.map((k) => `top-${k}`).join(" | ")} |
|---|${TOP_KS.map(() => "---").join("|")}|
${recallTable.join("\n")}

## Answers

| Setup | Answer correct | Correct page cited | Correct refusal (outside) | False refusal |
|---|---|---|---|---|
${answerTable.join("\n")}

"Answer correct" and "Correct page cited" are out of ${inNotes.length} in-notes questions. "Correct refusal" is out of ${outside.length} outside questions.

## Search misses at baseline (${BASELINE.size}/${BASELINE.overlap}, top-${BASELINE.topK})

| Question | Expected page | Pages found |
|---|---|---|
${baselineMisses.join("\n") || "| none | | |"}
${answerResults
  .map(
    (r) => `
## Every answer: ${label(r.config)}

The grader is an LLM, so check some of these verdicts by hand.

| Question | Expected page | Cited pages | Verdict | Answer |
|---|---|---|---|---|
${r.rows.join("\n")}`,
  )
  .join("\n")}
`;
  writeFileSync("tests/results.md", md);
  console.log("\nSaved tests/results.md");
} finally {
  // Leave the app with its normal chunks, even if the run failed midway.
  await ingestAll(BASELINE).catch((err) => console.error("Could not restore default chunks:", err));
  await pool.end();
}
