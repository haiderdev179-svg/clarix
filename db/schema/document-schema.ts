import { pgTable, text, timestamp, integer, vector, index } from "drizzle-orm/pg-core";
import { schema } from "./auth-schema";

// One row per uploaded PDF
export const document = pgTable("document", {
  id: text("id").primaryKey(),
  userId: text("user_id").notNull().references(() => schema.user.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (table) => [index("document_user_id_idx").on(table.userId)]);

// The PDF's text, cut into small pieces, each with its embedding
export const documentChunk = pgTable("document_chunk", {
  id: text("id").primaryKey(),
  documentId: text("document_id").notNull().references(() => document.id, { onDelete: "cascade" }),
  page: integer("page").notNull(),
  content: text("content").notNull(),
  embedding: vector("embedding", { dimensions: 1536 }).notNull(), // 1536 = OpenAI text-embedding-3-small
}, (table) => [index("document_chunk_document_id_idx").on(table.documentId)]);
