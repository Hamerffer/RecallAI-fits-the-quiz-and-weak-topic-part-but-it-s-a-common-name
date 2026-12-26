import { errorResponse } from "../../../lib/http.js";
import { makeQuiz } from "../../../lib/quiz.js";

export const runtime = "nodejs"; // pg needs Node, not edge

// New quiz questions. Nothing is saved until the answers are posted to /api/memory.
export async function POST() {
  try {
    return Response.json({ questions: await makeQuiz(5) });
  } catch (err) {
    return errorResponse(err);
  }
}
