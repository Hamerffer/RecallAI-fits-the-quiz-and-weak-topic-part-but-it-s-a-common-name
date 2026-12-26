// Web search through the Tavily REST API (plain fetch, no extra package).
// Only the search query is sent to Tavily, never the notes.
import { UserError } from "./http.js";

export type WebResult = { title: string; url: string; content: string };

export async function webSearch(query: string): Promise<WebResult[]> {
  const key = process.env.TAVILY_API_KEY;
  if (!key) throw new UserError("Web search is not set up: add TAVILY_API_KEY to .env.");
  const res = await fetch("https://api.tavily.com/search", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
    body: JSON.stringify({ query, max_results: 3 }),
    signal: AbortSignal.timeout(15_000),
  });
  if (!res.ok) throw new Error(`Tavily search failed (${res.status})`);
  const data = await res.json();
  return (Array.isArray(data?.results) ? data.results : []).slice(0, 3).map((r: Record<string, unknown>) => ({
    title: String(r.title ?? ""),
    url: String(r.url ?? ""),
    content: String(r.content ?? "").slice(0, 1000),
  }));
}
