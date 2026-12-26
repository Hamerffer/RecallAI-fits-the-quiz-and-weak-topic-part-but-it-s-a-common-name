// Turns any error from the API routes into a safe JSON response for the browser.
import { ApiError } from "@google/genai";

// An error whose message is safe to show to the user as-is (bad PDF, no notes yet, ...).
export class UserError extends Error {}

export function errorResponse(err: unknown): Response {
  if (err instanceof UserError) return Response.json({ error: err.message }, { status: 400 });
  if (err instanceof ApiError && err.status === 429) {
    return Response.json({ error: "Gemini rate limit hit. Wait a minute and try again." }, { status: 429 });
  }
  if (err instanceof ApiError && err.status === 503) {
    return Response.json({ error: "Gemini is busy right now. Try again in a moment." }, { status: 503 });
  }
  console.error(err); // full details stay in the server terminal, never sent to the browser
  return Response.json({ error: "Something went wrong on the server." }, { status: 500 });
}
