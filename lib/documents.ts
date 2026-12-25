import { randomUUID } from "node:crypto";
import { OpenAIEmbeddings } from "@langchain/openai";
import { cosineDistance, eq } from "drizzle-orm";
import { extractText, getDocumentProxy } from "unpdf";
import { db } from "@/db";
import { document, documentChunk } from "@/db/schema/document-schema";

const CHUNK_SIZE = 800;
const CHUNK_OVERLAP = 150;
const MAX_CHUNKS = 500; // limits the embedding cost of one upload

export const embeddings = new OpenAIEmbeddings({
  model: "text-embedding-3-small",
  apiKey: process.env.OPENAI_API_KEY,
});

// Cuts text into overlapping pieces, ending each piece at a space where possible
export function splitText(text: string) {
  const clean = text.replace(/\s+/g, " ").trim();
  const chunks: string[] = [];

  let start = 0;
  while (start < clean.length) {
    let end = start + CHUNK_SIZE;
    if (end < clean.length) {
      const space = clean.lastIndexOf(" ", end);
      if (space > start + CHUNK_OVERLAP) end = space;
    }
    chunks.push(clean.slice(start, end).trim());
    if (end >= clean.length) break;
    start = end - CHUNK_OVERLAP;
  }

  return chunks;
}

// The chunks closest in meaning to the question, only from this user's PDFs
export async function searchDocuments(userId: string, query: string, limit = 5) {
  const vector = await embeddings.embedQuery(query);

  return db
    .select({ file: document.name, page: documentChunk.page, content: documentChunk.content })
    .from(documentChunk)
    .innerJoin(document, eq(document.id, documentChunk.documentId))
    .where(eq(document.userId, userId))
    .orderBy(cosineDistance(documentChunk.embedding, vector))
    .limit(limit);
}

// Read the PDF -> split each page into chunks -> embed -> save for this user
export async function savePdf(userId: string, name: string, file: Uint8Array) {
  const pdf = await getDocumentProxy(file);
  const { text: pages } = await extractText(pdf, { mergePages: false });

  const chunks = pages.flatMap((pageText, i) =>
    splitText(pageText).map((content) => ({ page: i + 1, content })),
  );

  if (chunks.length === 0) throw new Error("No text found in this PDF. Scanned pages are not supported.");
  if (chunks.length > MAX_CHUNKS) throw new Error("This PDF is too long.");

  const vectors = await embeddings.embedDocuments(chunks.map((c) => c.content));
  const documentId = randomUUID();

  // a transaction saves everything or nothing
  await db.transaction(async (tx) => {
    await tx.insert(document).values({ id: documentId, userId, name });
    await tx.insert(documentChunk).values(
      chunks.map((chunk, i) => ({ id: randomUUID(), documentId, ...chunk, embedding: vectors[i]! })),
    );
  });

  return { documentId, pages: pages.length, chunks: chunks.length };
}
