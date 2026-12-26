// Run: npm run ask -- "What is 2NF?"            (basic RAG: search + answer)
//      npm run ask -- --agent "Quiz me on trees"  (agent: picks tools itself)
import { runAgent } from "../lib/agent.js";
import { pool } from "../lib/db.js";
import { ask } from "../lib/rag.js";

const args = process.argv.slice(2);
const agent = args.includes("--agent");
const question = args.filter((a) => a !== "--agent").join(" ");
if (!question) throw new Error('Usage: npm run ask -- [--agent] "your question"');

if (agent) {
  const r = await runAgent(question);
  for (const s of r.steps) console.log(`> ${s.tool} "${s.input}"${s.error ? ` (error: ${s.error})` : ""}`);
  console.log(`\n${r.answer}`);
  if (r.sources.length) console.log("\nSources:\n" + r.sources.map((s) => `- ${s.file}, page ${s.page}`).join("\n"));
  if (r.web.length) console.log("\nWeb:\n" + r.web.map((w) => `- ${w.title}: ${w.url}`).join("\n"));
  if (r.quiz) console.log("\nQuiz:\n" + r.quiz.map((q, i) => `${i + 1}. [${q.topic}] ${q.question}`).join("\n"));
} else {
  const { answer, sources } = await ask(question);
  console.log(answer);
  console.log("\nSources:");
  for (const s of sources) console.log(`- ${s.file}, page ${s.page} (distance ${Number(s.distance).toFixed(3)})`);
}
await pool.end();
