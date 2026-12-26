import { errorResponse } from "../../../lib/http.js";
import { ingestPdf } from "../../../lib/ingest.js";

export const runtime = "nodejs"; // pg needs Node, not edge

const MAX_BYTES = 20 * 1024 * 1024; // 20 MB

export async function POST(req: Request) {
  const form = await req.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) return Response.json({ error: "No file sent." }, { status: 400 });
  if (file.type !== "application/pdf") return Response.json({ error: "Only PDF files are allowed." }, { status: 400 });
  if (file.size > MAX_BYTES) return Response.json({ error: "PDF is larger than 20 MB." }, { status: 400 });

  try {
    const chunks = await ingestPdf(new Uint8Array(await file.arrayBuffer()), file.name);
    return Response.json({ file: file.name, chunks });
  } catch (err) {
    return errorResponse(err);
  }
}
