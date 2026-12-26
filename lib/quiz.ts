// Quiz from the notes: multiple-choice questions, each tagged with a topic from the file's fixed list.
import { and, asc, eq, gte, inArray, lt, or, sql } from "drizzle-orm";
import { db } from "./db.js";
import { generateJson } from "./gemini.js";
import { UserError } from "./http.js";
import { chunks, topics } from "./schema.js";

const MAX_TOPICS = 30;

export type QuizQuestion = {
  question: string;
  options: string[];
  answer: number; // index of the correct option
  topicId: number;
  topic: string;
  file: string;
  page: number;
};
type Topic = { id: number; file: string; name: string; startPage: number };
export type Excerpt = { file: string; page: number; text: string; topicId: number; topic: string };
export type RawQuestion = { excerpt: number; question: string; options: string[]; answer: number };

// Makes a file's topic list once, from the start of each page. Existing topics are kept,
// so old quiz scores still point at the same topics after the PDF is uploaded again.
async function ensureTopics(file: string) {
  const [existing] = await db.select({ id: topics.id }).from(topics).where(eq(topics.file, file)).limit(1);
  if (existing) return;

  const pageStarts = await db
    .selectDistinctOn([chunks.page], { page: chunks.page, text: chunks.text })
    .from(chunks)
    .where(eq(chunks.file, file))
    .orderBy(chunks.page, chunks.id);
  const outline = pageStarts.map((p) => `Page ${p.page}: ${p.text.slice(0, 200).replace(/\s+/g, " ")}`).join("\n");

  const { topics: found } = await generateJson<{ topics: { name: string; startPage: number }[] }>(
    `Below is the start of every page of a student's notes. List the main topics of the notes, such as chapter or unit headings, in page order, with the page where each topic starts. Give 3 to ${MAX_TOPICS} short topic names.\n\n${outline}`,
    {
      type: "object",
      properties: {
        topics: {
          type: "array",
          items: {
            type: "object",
            properties: { name: { type: "string" }, startPage: { type: "integer" } },
            required: ["name", "startPage"],
          },
        },
      },
      required: ["topics"],
    },
  );

  const seen = new Set<string>();
  const clean = (Array.isArray(found) ? found : [])
    .map((t) => ({ name: String(t?.name ?? "").trim(), startPage: Math.max(1, Math.trunc(Number(t?.startPage)) || 1) }))
    .filter((t) => t.name && !seen.has(t.name.toLowerCase()) && seen.add(t.name.toLowerCase()))
    .slice(0, MAX_TOPICS);
  if (clean.length === 0) throw new Error(`Gemini returned no topics for ${file}`);
  await db.insert(topics).values(clean.map((t) => ({ file, ...t }))).onConflictDoNothing();
}

// The topic a page belongs to: the last topic that starts on or before it (or the first topic).
export function topicForPage(fileTopics: Topic[], page: number): Topic {
  const sorted = [...fileTopics].sort((a, b) => a.startPage - b.startPage);
  return sorted.findLast((t) => t.startPage <= page) ?? sorted[0];
}

// Model output is untrusted: keep only well-formed questions, and shuffle the options
// so the correct one isn't always in the same place.
export function cleanQuestions(raw: RawQuestion[], excerpts: Excerpt[], max = 5, random = Math.random): QuizQuestion[] {
  const out: QuizQuestion[] = [];
  const seen = new Set<string>();
  for (const q of Array.isArray(raw) ? raw : []) {
    if (out.length === max) break;
    const ex = excerpts[q?.excerpt - 1];
    const text = String(q?.question ?? "").trim();
    const options = Array.isArray(q?.options) ? q.options.map((o) => String(o).trim()) : [];
    const valid =
      ex && text && !seen.has(text.toLowerCase()) && options.length === 4 &&
      new Set(options).size === 4 && options.every(Boolean) &&
      Number.isInteger(q.answer) && q.answer >= 0 && q.answer <= 3;
    if (!valid) continue;
    seen.add(text.toLowerCase()); // drop repeated questions

    const order = [0, 1, 2, 3];
    for (let i = 3; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [order[i], order[j]] = [order[j], order[i]];
    }
    out.push({
      question: text,
      options: order.map((i) => options[i]),
      answer: order.indexOf(q.answer),
      topicId: ex.topicId,
      topic: ex.topic,
      file: ex.file,
      page: ex.page,
    });
  }
  return out;
}

// Chunks that belong to topics whose name contains `topic`: each topic's pages run from its
// start page up to (not including) the next topic's start page in the same file.
async function topicFilter(topic: string) {
  const files = await db.selectDistinct({ file: chunks.file }).from(chunks);
  for (const { file } of files) await ensureTopics(file);
  const all = await db.select().from(topics);
  const wanted = topic.trim().toLowerCase();
  const matches = all.filter((t) => t.name.toLowerCase().includes(wanted) || wanted.includes(t.name.toLowerCase()));
  if (matches.length === 0) throw new UserError(`No topic called "${topic}" in the notes.`);
  return or(
    ...matches.map((t) => {
      const next = all
        .filter((o) => o.file === t.file && o.startPage > t.startPage)
        .sort((a, b) => a.startPage - b.startPage)[0];
      return and(eq(chunks.file, t.file), gte(chunks.page, t.startPage), next ? lt(chunks.page, next.startPage) : undefined);
    }),
  );
}

export async function makeQuiz(n = 5, topic?: string): Promise<QuizQuestion[]> {
  const picked = await db
    .select({ file: chunks.file, page: chunks.page, text: chunks.text })
    .from(chunks)
    .where(topic ? await topicFilter(topic) : undefined)
    .orderBy(sql`random()`)
    .limit(n);
  if (picked.length === 0) throw new UserError("No notes yet. Upload a PDF first.");

  const files = [...new Set(picked.map((e) => e.file))];
  for (const f of files) await ensureTopics(f);
  const topicList = await db.select().from(topics).where(inArray(topics.file, files)).orderBy(asc(topics.startPage));
  const excerpts: Excerpt[] = picked.map((e) => {
    const t = topicForPage(topicList.filter((t) => t.file === e.file), e.page);
    return { ...e, topicId: t.id, topic: t.name };
  });

  const prompt = `Write ${n} multiple-choice questions in total from the note excerpts below. Cover every excerpt; if there are fewer than ${n} excerpts, ask more than one question about some of them.
Rules:
- Each question tests one important fact or idea from one excerpt. The question and the correct option must be fully supported by that excerpt's text.
- Don't ask the same thing twice.
- Give exactly 4 different options with exactly one correct option. "answer" is the index (0-3) of the correct option.
- "excerpt" is the excerpt number.
- Write in the same language as the notes.

${excerpts.map((e, i) => `Excerpt ${i + 1}:\n${e.text}`).join("\n\n---\n\n")}`;

  const { questions } = await generateJson<{ questions: RawQuestion[] }>(prompt, {
    type: "object",
    properties: {
      questions: {
        type: "array",
        items: {
          type: "object",
          properties: {
            excerpt: { type: "integer" },
            question: { type: "string" },
            options: { type: "array", items: { type: "string" } },
            answer: { type: "integer" },
          },
          required: ["excerpt", "question", "options", "answer"],
        },
      },
    },
    required: ["questions"],
  });

  const quiz = cleanQuestions(questions, excerpts, n);
  if (quiz.length === 0) throw new UserError("Could not make a quiz this time. Try again.");
  return quiz;
}
