"use client";

import { useState } from "react";
import Quiz from "./Quiz.js";
import QuizCard, { type Question } from "./QuizCard.js";
import { jsonInit, request } from "./request.js";

type Source = { file: string; page: number; text: string };
type Step = { tool: string; input: string; error?: string };
type WebResult = { title: string; url: string };
type Message = {
  role: "user" | "assistant" | "error";
  text: string;
  sources?: Source[];
  steps?: Step[];
  web?: WebResult[];
  quiz?: Question[];
};

const TOOL_ICON: Record<string, string> = { searchNotes: "🔍", webSearch: "🌐", makeQuiz: "📝" };

export default function Home() {
  const [tab, setTab] = useState<"chat" | "quiz">("chat");
  const [uploadLog, setUploadLog] = useState<string[]>([]);
  const [messages, setMessages] = useState<Message[]>([]);
  const [question, setQuestion] = useState("");
  const [busy, setBusy] = useState(false);

  async function upload(files: FileList | null) {
    if (!files?.length) return;
    setBusy(true);
    for (const file of Array.from(files)) {
      const form = new FormData();
      form.append("file", file);
      try {
        const { chunks } = await request("/api/upload", { method: "POST", body: form });
        setUploadLog((log) => [...log, `${file.name}: ${chunks} chunks saved`]);
      } catch (err) {
        setUploadLog((log) => [...log, `${file.name}: ${(err as Error).message}`]);
      }
    }
    setBusy(false);
  }

  async function send(e: React.FormEvent) {
    e.preventDefault();
    const q = question.trim();
    if (!q) return;
    // Last few turns go along, so follow-ups like "quiz me on that" make sense to the agent.
    const history = messages
      .filter((m) => m.role !== "error")
      .slice(-4)
      .map(({ role, text }) => ({ role, text }));
    setQuestion("");
    setMessages((m) => [...m, { role: "user", text: q }]);
    setBusy(true);
    try {
      const { answer, sources, steps, web, quiz } = await request("/api/chat", jsonInit("POST", { question: q, history }));
      setMessages((m) => [...m, { role: "assistant", text: answer, sources, steps, web, quiz }]);
    } catch (err) {
      setMessages((m) => [...m, { role: "error", text: (err as Error).message }]);
    }
    setBusy(false);
  }

  return (
    <main>
      <h1>Notes Assistant</h1>

      <nav className="tabs">
        {(["chat", "quiz"] as const).map((t) => (
          <button key={t} className={tab === t ? "active" : ""} aria-pressed={tab === t} onClick={() => setTab(t)}>
            {t === "chat" ? "Chat" : "Quiz"}
          </button>
        ))}
      </nav>

      <section className="upload">
        <label>
          Upload PDF notes:{" "}
          <input
            type="file"
            accept="application/pdf"
            multiple
            disabled={busy}
            onChange={(e) => {
              upload(e.target.files);
              e.target.value = ""; // lets the same file be picked again
            }}
          />
        </label>
        {uploadLog.map((line, i) => (
          <p key={i} className="log">{line}</p>
        ))}
      </section>

      {/* Quiz stays mounted (just hidden) so switching tabs doesn't lose an unfinished quiz. */}
      <div hidden={tab !== "quiz"}>
        <Quiz visible={tab === "quiz"} />
      </div>

      <div hidden={tab !== "chat"}>
      <section className="chat">
        {messages.map((m, i) => (
          <div key={i} className={`msg ${m.role}`}>
            {m.steps && m.steps.length > 0 && (
              <p className="steps">
                {m.steps.map((s, j) => (
                  <span key={j} className={s.error ? "failed" : ""} title={s.error}>
                    {TOOL_ICON[s.tool] ?? "⚙️"} {s.tool}
                    {s.input && ` "${s.input}"`}
                  </span>
                ))}
              </p>
            )}
            <p>{m.text}</p>
            {m.quiz && <QuizCard questions={m.quiz} />}
            {m.sources?.map((s, j) => (
              <details key={j}>
                <summary>{s.file}, page {s.page}</summary>
                <p>{s.text}</p>
              </details>
            ))}
            {m.web && m.web.length > 0 && (
              <ul className="web">
                {m.web.map((w, j) => (
                  <li key={j}>
                    <a href={w.url} target="_blank" rel="noopener noreferrer">
                      {w.title || w.url}
                    </a>
                  </li>
                ))}
              </ul>
            )}
          </div>
        ))}
        {busy && <p className="log">Working...</p>}
      </section>

      <form onSubmit={send}>
        <input
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder="Ask a question about your notes"
          aria-label="Question"
          maxLength={1000}
          disabled={busy}
        />
        <button disabled={busy || !question.trim()}>Ask</button>
      </form>
      </div>
    </main>
  );
}
