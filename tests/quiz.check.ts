// Checks that bad quiz questions from the model are dropped, options are shuffled correctly,
// and pages map to the right topic. Run: npm run check:quiz   (no API calls)
import assert from "node:assert/strict";
import { cleanQuestions, type Excerpt, type RawQuestion, topicForPage } from "../lib/quiz.js";

// topicForPage: a topic covers its start page up to the next topic's start page.
const fileTopics = [
  { id: 2, file: "a.pdf", name: "Trees", startPage: 5 },
  { id: 1, file: "a.pdf", name: "Arrays", startPage: 2 },
];
assert.equal(topicForPage(fileTopics, 1).name, "Arrays"); // before the first topic -> first topic
assert.equal(topicForPage(fileTopics, 4).name, "Arrays");
assert.equal(topicForPage(fileTopics, 5).name, "Trees");
assert.equal(topicForPage(fileTopics, 99).name, "Trees");

// cleanQuestions
const excerpts: Excerpt[] = [{ file: "a.pdf", page: 3, text: "...", topicId: 7, topic: "Normalization" }];
const good: RawQuestion = { excerpt: 1, question: "What is 2NF?", options: ["w", "x", "y", "z"], answer: 2 };

const [q] = cleanQuestions([good], excerpts);
assert.equal(q.topicId, 7);
assert.equal(q.page, 3);
assert.equal(q.options[q.answer], "y"); // after the shuffle, answer still points at the right option
assert.deepEqual([...q.options].sort(), ["w", "x", "y", "z"]);

const bad: RawQuestion[] = [
  { ...good, excerpt: 2 },
  { ...good, options: ["w", "x", "y"] },
  { ...good, options: ["w", "w", "y", "z"] },
  { ...good, options: ["w", "", "y", "z"] },
  { ...good, answer: 4 },
  { ...good, answer: 1.5 },
  { ...good, question: "  " },
];
assert.equal(cleanQuestions(bad, excerpts).length, 0);
assert.equal(cleanQuestions([good, { ...good, question: "what is 2nf? " }], excerpts).length, 1); // repeats dropped
const many = Array.from({ length: 8 }, (_, i) => ({ ...good, question: `Q${i}` }));
assert.equal(cleanQuestions(many, excerpts, 5).length, 5); // several per excerpt allowed, capped at max
assert.equal(cleanQuestions(null as unknown as RawQuestion[], excerpts).length, 0);

console.log("quiz checks passed");
