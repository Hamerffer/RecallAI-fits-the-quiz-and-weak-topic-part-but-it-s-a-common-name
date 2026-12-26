// Run: npm run ask -- "What is 2NF?"
import { pool } from "../lib/db.js";
import { ask } from "../lib/rag.js";

const question = process.argv.slice(2).join(" ");
if (!question) throw new Error('Usage: npm run ask -- "your question"');
const { answer, sources } = await ask(question);
console.log(answer);
console.log("\nSources:");
for (const s of sources) console.log(`- ${s.file}, page ${s.page} (distance ${Number(s.distance).toFixed(3)})`);
await pool.end();
