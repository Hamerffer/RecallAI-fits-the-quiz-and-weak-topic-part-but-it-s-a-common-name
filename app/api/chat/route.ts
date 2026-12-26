import { errorResponse } from "../../../lib/http.js";
import { ask, NOT_FOUND } from "../../../lib/rag.js";

export const runtime = "nodejs"; // pg needs Node, not edge

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const question = typeof body?.question === "string" ? body.question.trim() : "";
  if (!question || question.length > 1000) {
    return Response.json({ error: "Send a question between 1 and 1000 characters." }, { status: 400 });
  }
  try {
    const { answer, sources } = await ask(question);
    // No answer in the notes = the nearest chunks are unrelated, so don't show them as sources.
    const shown = answer.startsWith(NOT_FOUND) ? [] : sources;
    return Response.json({ answer, sources: shown.map(({ file, page, text }) => ({ file, page, text })) });
  } catch (err) {
    return errorResponse(err);
  }
}
