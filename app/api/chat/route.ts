import { type ChatTurn, runAgent } from "../../../lib/agent.js";
import { errorResponse } from "../../../lib/http.js";

export const runtime = "nodejs"; // pg needs Node, not edge

// { question, history?: [{ role: "user" | "assistant", text }] } -> agent answer with steps, sources, web links, quiz
export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const question = typeof body?.question === "string" ? body.question.trim() : "";
  if (!question || question.length > 1000) {
    return Response.json({ error: "Send a question between 1 and 1000 characters." }, { status: 400 });
  }
  const rawHistory: unknown[] = Array.isArray(body?.history) ? body.history.slice(-8) : [];
  const history: ChatTurn[] = rawHistory
    .filter((t: any) => (t?.role === "user" || t?.role === "assistant") && typeof t.text === "string")
    .map((t: any) => ({ role: t.role, text: t.text.slice(0, 4000) }));

  try {
    const r = await runAgent(question, history);
    return Response.json({
      answer: r.answer,
      steps: r.steps,
      sources: r.sources.map(({ file, page, text }) => ({ file, page, text })),
      web: r.web,
      quiz: r.quiz,
    });
  } catch (err) {
    return errorResponse(err);
  }
}
