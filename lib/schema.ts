import { boolean, integer, pgTable, serial, text, timestamp, unique, vector } from "drizzle-orm/pg-core";


export const chunks = pgTable("chunks", {
  id: serial("id").primaryKey(),
  file: text("file").notNull(),
  page: integer("page").notNull(),
  text: text("text").notNull(),
  embedding: vector("embedding", { dimensions: 768 }).notNull(),
});

// Fixed topic list per PDF (like chapter headings), made once by Gemini. Quiz scores are kept per topic.
// A topic covers its start page up to the next topic's start page.
export const topics = pgTable(
  "topics",
  {
    id: serial("id").primaryKey(),
    file: text("file").notNull(),
    name: text("name").notNull(),
    startPage: integer("start_page").notNull(),
  },
  (t) => [unique().on(t.file, t.name)],
);

export const quizResults = pgTable("quiz_results", {
  id: serial("id").primaryKey(),
  topicId: integer("topic_id").notNull().references(() => topics.id, { onDelete: "cascade" }),
  question: text("question").notNull(),
  correct: boolean("correct").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});
