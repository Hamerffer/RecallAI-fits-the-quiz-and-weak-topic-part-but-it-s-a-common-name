"use client";

import { useEffect, useState } from "react";
import { jsonInit, request } from "./request.js";

type Question = { question: string; options: string[]; answer: number; topicId: number; topic: string; file: string; page: number };
type TopicScore = { id: number; file: string; name: string; attempts: number; correct: number; score: number | null; weak: boolean };
type Recent = { question: string; correct: boolean; topic: string };
type Memory = { topics: TopicScore[]; recent: Recent[] };

// Weak topics first, then tested topics by lowest score, then topics not tested yet.
const rank = (t: TopicScore) => (t.weak ? 0 : t.score === null ? 2 : 1);
const byWeakness = (a: TopicScore, b: TopicScore) => rank(a) - rank(b) || (a.score ?? 0) - (b.score ?? 0);

export default function Quiz() {
  const [questions, setQuestions] = useState<Question[]>([]);
  const [picked, setPicked] = useState<(number | null)[]>([]);
  const [submitted, setSubmitted] = useState(false);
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
    run(async () => setMemory(await request("/api/memory")));
  }, []);

  const newQuiz = () =>
    run(async () => {
      const { questions } = await request("/api/quiz", { method: "POST" });
      setQuestions(questions);
      setPicked(questions.map(() => null));
      setSubmitted(false);
    });

  const submit = () =>
    run(async () => {
      const results = questions.map((q, i) => ({ topicId: q.topicId, question: q.question, correct: picked[i] === q.answer }));
      setMemory(await request("/api/memory", jsonInit("POST", { results })));
      setSubmitted(true);
    });

  const clear = () => {
    if (!confirm("Delete all quiz history? Topic scores will reset. This cannot be undone.")) return;
    run(async () => setMemory(await request("/api/memory", { method: "DELETE" })));
  };

  const score = questions.filter((q, i) => picked[i] === q.answer).length;
  const totalAnswers = memory?.topics.reduce((sum, t) => sum + t.attempts, 0) ?? 0;

  return (
    <>
      <section className="quiz">
        <button onClick={newQuiz} disabled={busy}>
          {questions.length ? "New quiz" : "Make quiz"}
        </button>
        {busy && <p className="log">Working...</p>}
        {error && <p className="msg error">{error}</p>}

        {questions.map((q, i) => (
          <fieldset key={i} className="question" disabled={submitted}>
            <legend>
              {i + 1}. {q.question}
            </legend>
            {q.options.map((option, j) => {
              const state = !submitted ? "" : j === q.answer ? "right" : j === picked[i] ? "wrong" : "";
              return (
                <label key={j} className={`option ${state}`}>
                  <input
                    type="radio"
                    name={`q${i}`}
                    checked={picked[i] === j}
                    onChange={() => setPicked((p) => p.map((v, k) => (k === i ? j : v)))}
                  />{" "}
                  {option}
                </label>
              );
            })}
            {submitted && (
              <p className="log">
                {picked[i] === q.answer ? "Correct" : "Wrong"} · {q.topic} · {q.file}, page {q.page}
              </p>
            )}
          </fieldset>
        ))}

        {questions.length > 0 && !submitted && (
          <button onClick={submit} disabled={busy || picked.some((p) => p === null)}>
            Submit
          </button>
        )}
        {submitted && (
          <p>
            Score: {score}/{questions.length}. Saved to memory.
          </p>
        )}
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
