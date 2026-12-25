import { headers } from "next/headers";
import { eq } from "drizzle-orm";
import { auth } from "@/lib/auth";
import { db } from "@/db";
import { document } from "@/db/schema/document-schema";
import { savePdf } from "@/lib/documents";

export const maxDuration = 60;

const MAX_BYTES = 4 * 1024 * 1024; // Vercel rejects request bodies above about 4.5 MB
const MAX_DOCUMENTS = 5; // per user, to limit embedding cost

const fail = (error: string, status: number) => Response.json({ error }, { status });

export async function POST(request: Request) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user.id) return fail("Please sign in first.", 401);

  const form = await request.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) return fail("No file received.", 400);
  if (file.size > MAX_BYTES) return fail("The PDF must be under 4 MB.", 413);

  const bytes = new Uint8Array(await file.arrayBuffer());
  if (new TextDecoder().decode(bytes.slice(0, 5)) !== "%PDF-") return fail("Only PDF files are supported.", 415);

  const existing = await db.$count(document, eq(document.userId, session.user.id));
  if (existing >= MAX_DOCUMENTS) return fail(`You can upload up to ${MAX_DOCUMENTS} PDFs.`, 403);

  try {
    const saved = await savePdf(session.user.id, file.name, bytes);
    return Response.json(saved);
  } catch (error) {
    console.error("PDF upload failed:", error);
    return fail("Could not read this PDF. Scanned or very long PDFs are not supported.", 422);
  }
}
