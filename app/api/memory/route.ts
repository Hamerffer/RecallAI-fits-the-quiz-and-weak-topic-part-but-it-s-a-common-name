import { errorResponse } from "../../../lib/http.js";
import { clearMemory, type QuizResult, recentResults, saveResults, topicScores } from "../../../lib/memory.js";

export const runtime = "nodejs"; // pg needs Node, not edge

const memory = async () => ({ topics: await topicScores(), recent: await recentResults() });

export async function GET() {
  try {
    return Response.json(await memory());
  } catch (err) {
    return errorResponse(err);
  }
}

// Save quiz answers: { results: [{ topicId, question, correct }] }
export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const results: unknown[] = Array.isArray(body?.results) ? body.results : [];
  const valid = results.every(
    (r: any) =>
      Number.isInteger(r?.topicId) && typeof r.question === "string" && r.question.length > 0 &&
      r.question.length <= 1000 && typeof r.correct === "boolean",
  );
  if (results.length === 0 || results.length > 20 || !valid) {
    return Response.json({ error: "Send 1 to 20 results as { topicId, question, correct }." }, { status: 400 });
  }
  try {
    // Copy only the 3 fields, so a client can't set columns like id or created_at.
    await saveResults((results as QuizResult[]).map(({ topicId, question, correct }) => ({ topicId, question, correct })));
    return Response.json(await memory());
  } catch (err) {
    return errorResponse(err);
  }
}

export async function DELETE() {
  try {
    await clearMemory();
    return Response.json(await memory());
  } catch (err) {
    return errorResponse(err);
  }
}
