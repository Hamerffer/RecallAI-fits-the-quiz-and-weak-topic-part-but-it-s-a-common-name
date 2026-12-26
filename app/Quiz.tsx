"use client";

import { useEffect, useState } from "react";
import QuizCard, { type Question } from "./QuizCard.js";
import { request } from "./request.js";

type TopicScore = { id: number; file: string; name: string; attempts: number; correct: number; score: number | null; weak: boolean };
type Recent = { question: string; correct: boolean; topic: string };
type Memory = { topics: TopicScore[]; recent: Recent[] };

// Weak topics first, then tested topics by lowest score, then topics not tested yet.
const rank = (t: TopicScore) => (t.weak ? 0 : t.score === null ? 2 : 1);
const byWeakness = (a: TopicScore, b: TopicScore) => rank(a) - rank(b) || (a.score ?? 0) - (b.score ?? 0);

// `visible`: reload scores each time the tab opens, since a quiz in the chat may have changed them.
export default function Quiz({ visible }: { visible: boolean }) {
  const [questions, setQuestions] = useState<Question[]>([]);
  const [quizId, setQuizId] = useState(0); // new id = fresh QuizCard with empty answers
  const [memory, setMemory] = useState<Memory | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function run(task: () => Promise<void>) {
    setBusy(true);
    setError("");
    try {
      await task();
    } catch (err) {
      setError((err as Error).message);
    }
    setBusy(false);
  }

  useEffect(() => {
    if (visible) run(async () => setMemory(await request("/api/memory")));
  }, [visible]);

  const newQuiz = () =>
    run(async () => {
      const { questions } = await request("/api/quiz", { method: "POST" });
      setQuestions(questions);
      setQuizId((id) => id + 1);
    });

  const clear = () => {
    if (!confirm("Delete all quiz history? Topic scores will reset. This cannot be undone.")) return;
    run(async () => setMemory(await request("/api/memory", { method: "DELETE" })));
  };

  const totalAnswers = memory?.topics.reduce((sum, t) => sum + t.attempts, 0) ?? 0;

  return (
    <>
      <section className="quiz">
        <button onClick={newQuiz} disabled={busy}>
          {questions.length ? "New quiz" : "Make quiz"}
        </button>
        {busy && <p className="log">Working...</p>}
        {error && <p className="msg error">{error}</p>}
        {questions.length > 0 && <QuizCard key={quizId} questions={questions} onSaved={(m) => setMemory(m as Memory)} />}
      </section>

      <section className="topics">
        <h2>Topics</h2>
        {memory && memory.topics.length === 0 && <p className="log">No topics yet. Make a quiz first.</p>}
        {memory?.topics.toSorted(byWeakness).map((t) => (
          <div key={t.id} className={`topic ${t.weak ? "weak" : ""}`} title={t.file}>
            <div className="topic-row">
              <span>
                {t.name}
                {t.weak && " · weak"}
              </span>
              <span className="log">
                {t.score === null ? "not tested yet" : `${t.correct}/${t.attempts} (${Math.round(t.score * 100)}%)`}
              </span>
            </div>
            <div className="bar">
              <div style={{ width: `${(t.score ?? 0) * 100}%` }} />
            </div>
          </div>
        ))}
      </section>

      <section className="memory">
        <details>
          <summary>Memory: {totalAnswers} answers saved</summary>
          <ul>
            {memory?.recent.map((r, i) => (
              <li key={i}>
                {r.correct ? "✓" : "✗"} {r.topic}: {r.question}
              </li>
            ))}
          </ul>
        </details>
        <button className="danger" onClick={clear} disabled={busy || totalAnswers === 0}>
          Delete memory
        </button>
      </section>
    </>
  );
}
