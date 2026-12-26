"use client";

import { useState } from "react";
import { jsonInit, request } from "./request.js";

export type Question = { question: string; options: string[]; answer: number; topicId: number; topic: string; file: string; page: number };

// One quiz: pick answers, submit, see right/wrong. Results are saved to memory on submit.
// Used by the Quiz tab and by the chat when the agent makes a quiz.
export default function QuizCard({ questions, onSaved }: { questions: Question[]; onSaved?: (memory: unknown) => void }) {
  const [picked, setPicked] = useState<(number | null)[]>(() => questions.map(() => null));
  const [submitted, setSubmitted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit() {
    setBusy(true);
    setError("");
    try {
      const results = questions.map((q, i) => ({ topicId: q.topicId, question: q.question, correct: picked[i] === q.answer }));
      onSaved?.(await request("/api/memory", jsonInit("POST", { results })));
      setSubmitted(true);
    } catch (err) {
      setError((err as Error).message);
    }
    setBusy(false);
  }

  const score = questions.filter((q, i) => picked[i] === q.answer).length;

  return (
    <div className="quiz-card">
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
                  name={`q${i}-${q.question}`}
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
      {error && <p className="msg error">{error}</p>}
      {!submitted ? (
        <button onClick={submit} disabled={busy || picked.some((p) => p === null)}>
          {busy ? "Saving..." : "Submit"}
        </button>
      ) : (
        <p>
          Score: {score}/{questions.length}. Saved to memory.
        </p>
      )}
    </div>
  );
}
