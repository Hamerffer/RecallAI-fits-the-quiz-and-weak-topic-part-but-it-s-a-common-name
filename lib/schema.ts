import { integer, pgTable, serial, text, vector } from "drizzle-orm/pg-core";


export const chunks = pgTable("chunks", {
  id: serial("id").primaryKey(),
  file: text("file").notNull(),
  page: integer("page").notNull(),
  text: text("text").notNull(),
  embedding: vector("embedding", { dimensions: 768 }).notNull(),
});
