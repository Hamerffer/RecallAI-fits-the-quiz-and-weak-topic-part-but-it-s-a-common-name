// Quiz memory: saved results, score per topic, weak topics.
import { desc, eq, sql } from "drizzle-orm";
import { db } from "./db.js";
import { quizResults, topics } from "./schema.js";

const MIN_ATTEMPTS = 3; // fewer answers than this is too little to call a topic weak
const WEAK_BELOW = 0.6; // score under 60% = weak

export type QuizResult = { topicId: number; question: string; correct: boolean };

export async function saveResults(results: QuizResult[]) {
  if (results.length > 0) await db.insert(quizResults).values(results);
}

// Every topic with its attempts and score. Topics never quizzed have score null.
export async function topicScores() {
  const rows = await db
    .select({
      id: topics.id,
      file: topics.file,
      name: topics.name,
      attempts: sql<number>`count(${quizResults.id})::int`,
      correct: sql<number>`(count(*) filter (where ${quizResults.correct}))::int`,
    })
    .from(topics)
    .leftJoin(quizResults, eq(quizResults.topicId, topics.id))
    .groupBy(topics.id)
    .orderBy(topics.id);
  return rows.map((r) => {
    const score = r.attempts > 0 ? r.correct / r.attempts : null;
    return { ...r, score, weak: score !== null && r.attempts >= MIN_ATTEMPTS && score < WEAK_BELOW };
  });
}

export function recentResults(limit = 30) {
  return db
    .select({
      question: quizResults.question,
      correct: quizResults.correct,
      topic: topics.name,
      createdAt: quizResults.createdAt,
    })
    .from(quizResults)
    .innerJoin(topics, eq(quizResults.topicId, topics.id))
    .orderBy(desc(quizResults.createdAt), desc(quizResults.id))
    .limit(limit);
}

// Deletes quiz history only. Topic lists stay, so the next quiz doesn't need to rebuild them.
export async function clearMemory() {
  await db.delete(quizResults);
}
