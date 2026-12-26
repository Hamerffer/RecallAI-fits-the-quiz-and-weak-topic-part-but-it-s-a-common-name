"use client";

import { useState } from "react";

type Source = { file: string; page: number; text: string };
type Message = { role: "user" | "assistant" | "error"; text: string; sources?: Source[] };

// POST and return parsed JSON, or throw with the server's error message.
async function post(url: string, body: BodyInit, json = false) {
  const res = await fetch(url, {
    method: "POST",
    body,
    headers: json ? { "Content-Type": "application/json" } : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error ?? `Request failed (${res.status})`);
  return data;
}

export default function Home() {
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
        const { chunks } = await post("/api/upload", form);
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
    setQuestion("");
    setMessages((m) => [...m, { role: "user", text: q }]);
    setBusy(true);
    try {
      const { answer, sources } = await post("/api/chat", JSON.stringify({ question: q }), true);
      setMessages((m) => [...m, { role: "assistant", text: answer, sources }]);
    } catch (err) {
      setMessages((m) => [...m, { role: "error", text: (err as Error).message }]);
    }
    setBusy(false);
  }

  return (
    <main>
      <h1>Notes Assistant</h1>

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

      <section className="chat">
        {messages.map((m, i) => (
          <div key={i} className={`msg ${m.role}`}>
            <p>{m.text}</p>
            {m.sources?.map((s, j) => (
              <details key={j}>
                <summary>{s.file}, page {s.page}</summary>
                <p>{s.text}</p>
              </details>
            ))}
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
    </main>
  );
}
