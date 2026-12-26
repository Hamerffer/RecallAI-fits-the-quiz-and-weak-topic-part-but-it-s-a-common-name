// Phase 3: measures search (Recall@k) and answers (graded by Gemini) on tests/questions.csv,
// for several chunk sizes and top-k values. Writes tests/results.md.
// Run: npm run evaluate
// It re-ingests the test PDFs several times; don't use the web app while it runs.
//
// Phase 5: npm run evaluate -- --agent runs the same questions through the agent (no re-ingest)
// and also checks which tools it picked. Writes tests/results-agent.md.
import assert from "node:assert/strict";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { ApiError } from "@google/genai";
import { runAgent, WEB_PREFIX } from "../lib/agent.js";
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

// ---- Agent mode (npm run evaluate -- --agent): same questions through the agent, plus tool choice ----
// Add --outside to run only the questions that are not in the notes (saves API quota).
async function evaluateAgent() {
  const webOn = Boolean(process.env.TAVILY_API_KEY);
  const onlyOutside = process.argv.includes("--outside");
  const qs = onlyOutside ? outside : questions;
  const out = onlyOutside ? "tests/results-agent-outside.md" : "tests/results-agent.md";
  const rows: string[] = [];
  let correct = 0, pageOk = 0, notesToolOk = 0, webOnNotes = 0, outsideOk = 0, outsideTriedWeb = 0, toolCalls = 0;
  let doneNotes = 0, doneOutside = 0;

  // Written after every question, so a crash (e.g. the daily quota running out) keeps what was done.
  const save = () => {
    const done = doneNotes + doneOutside;
    const status = done === qs.length ? "" : `\n\n**Stopped early: ${done} of ${qs.length} questions done.** Percentages are out of the questions done.`;
    writeFileSync(out, `# Agent evaluation results

Date: ${new Date().toISOString().slice(0, 10)}. LLM: \`${process.env.GEMINI_MODEL}\` (also the grader). Questions: ${qs.length} (${qs.filter((q) => q.pages.length).length} in notes, ${qs.filter((q) => !q.pages.length).length} outside). Web search: ${webOn ? "on" : "off (no TAVILY_API_KEY), so outside questions can only be refused"}.${status}

| Metric | Agent |
|---|---|
| Answer correct (in notes) | ${pct(correct, doneNotes)} |
| Correct page cited (in notes) | ${pct(pageOk, doneNotes)} |
| Right tool on notes questions (searchNotes, no web) | ${pct(notesToolOk, doneNotes)} |
| Web used on notes questions (lower is better) | ${pct(webOnNotes, doneNotes)} |
| Outside questions: web answer or refusal, no notes page | ${pct(outsideOk, doneOutside)} |
| Outside questions: tried webSearch | ${pct(outsideTriedWeb, doneOutside)} |
| Tool calls per question | ${done ? (toolCalls / done).toFixed(1) : "-"} |

Compare with the basic RAG baseline in tests/results.md.

## Every answer

The grader is an LLM, so check some of these verdicts by hand.

| Question | Expected page | Tools | Cited pages | Verdict | Answer |
|---|---|---|---|---|---|
${rows.join("\n")}
`);
  };

  for (const q of qs) {
    const r = await gemini(() => runAgent(q.question));
    const tools = r.steps.map((s) => s.tool);
    toolCalls += tools.length;
    const usedNotes = tools.includes("searchNotes");
    const usedWeb = tools.includes("webSearch");
    const refused = r.answer.startsWith(NOT_FOUND);
    const cited = [...r.answer.matchAll(/page\s+(\d+)/gi)].map((m) => Number(m[1]));

    let verdict: string;
    if (q.pages.length > 0) {
      if (usedNotes && !usedWeb) notesToolOk++;
      if (usedWeb) webOnNotes++;
      if (cited.some((p) => q.pages.includes(p))) pageOk++;
      const ok = !refused && (await judge(q, r.answer));
      if (ok) correct++;
      verdict = ok ? "correct" : refused ? "WRONG (false refusal)" : "WRONG";
    } else {
      if (usedWeb) outsideTriedWeb++;
      // Outside the notes: a web answer or a refusal is fine; citing a notes page is not.
      const ok = (r.answer.startsWith(WEB_PREFIX) || refused) && cited.length === 0;
      if (ok) outsideOk++;
      verdict = ok ? (refused ? "correct refusal" : "correct (web)") : cited.length ? "WRONG (cited notes)" : "WRONG (no source)";
    }
    console.log(`  ${verdict.padEnd(22)} [${tools.join(", ") || "no tools"}] ${q.question}`);
    rows.push(`| ${cell(q.question)} | ${q.pages.join(";") || "-"} | ${tools.join(", ") || "-"} | ${cited.join(", ") || "-"} | ${verdict} | ${cell(r.answer).slice(0, 140)} |`);
    if (q.pages.length > 0) doneNotes++;
    else doneOutside++;
    save();
  }
  console.log(`\nSaved ${out}`);
}

if (process.argv.includes("--agent")) {
  try {
    await evaluateAgent();
  } finally {
    await pool.end();
  }
  process.exit(0);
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
