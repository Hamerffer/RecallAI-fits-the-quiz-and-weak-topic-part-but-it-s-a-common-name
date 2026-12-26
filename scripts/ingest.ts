// Run: npm run ingest -- data/notes.pdf [more.pdf ...]
import { pool } from "../lib/db.js";
import { ingestPdf } from "../lib/ingest.js";

const paths = process.argv.slice(2);
if (paths.length === 0) throw new Error("Usage: npm run ingest -- <file.pdf> [more.pdf ...]");
for (const path of paths) console.log(`${path}: ${await ingestPdf(path)} chunks saved`);
await pool.end();
