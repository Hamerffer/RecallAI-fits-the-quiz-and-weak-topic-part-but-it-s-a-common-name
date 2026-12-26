// Turns any error from the API routes into a safe JSON response for the browser.
import { ApiError } from "@google/genai";
import { NoTextError } from "./ingest.js";

export function errorResponse(err: unknown): Response {
  if (err instanceof NoTextError) return Response.json({ error: err.message }, { status: 400 });
  if (err instanceof ApiError && err.status === 429) {
    return Response.json({ error: "Gemini rate limit hit. Wait a minute and try again." }, { status: 429 });
  }
  console.error(err); // full details stay in the server terminal, never sent to the browser
  return Response.json({ error: "Something went wrong on the server." }, { status: 500 });
}
