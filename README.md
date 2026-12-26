# Notes Assistant

Upload your class notes as PDFs, ask questions, and get answers with the page they came from. An agent decides on its own whether to search your notes, search the web, or quiz you, and the app remembers which topics you are weak in.

Built with TypeScript, Next.js, Postgres + pgvector and the Gemini API.

## The problem

Searching a 100-page PDF for one definition is slow, and a general chatbot answers from its own memory, so you can't tell whether the answer matches what your course taught. This app answers only from your notes and always shows the file and page, so you can check it. When the notes don't have the answer, it says so, or searches the web and labels the answer as coming from the web.

## Features

- **Answers with sources.** Every answer from the notes ends with `(file, page N)`, and you can open the exact text it used.
- **Agent with tools.** Gemini function calling picks between `searchNotes`, `webSearch` and `makeQuiz`, searches again with different words when the first results are not enough, and stops after at most 5 steps. The screen shows which tools ran.
- **Quiz and memory.** Multiple-choice quizzes from your notes. Every answer is saved per topic in Postgres, and topics with a score under 60% (after at least 3 answers) are shown as weak. You can view and delete this history.
- **Several PDFs**, clear errors for scanned or empty PDFs and for Gemini rate limits, and the API key stays on the server.
- **Measured.** A 45-question test set and an evaluation script report search and answer accuracy (see [Results](#results)).

## How it works

```text
Upload:   PDF -> text per page -> 800-character chunks (150 overlap, never across pages)
              -> Gemini embeddings (768 dims) -> Postgres + pgvector

Question: agent loop (max 5 Gemini calls)
            searchNotes -> embed question -> 3 closest chunks (cosine distance)
            webSearch   -> Tavily, only when the notes don't have the answer
            makeQuiz    -> 5 MCQs from random chunks, optionally one topic
          -> answer with (file, page N), or "(From the web)" with links

Quiz:     topics made once per PDF (name + start page) -> each question's topic comes
          from its page -> results saved in quiz_results -> score per topic -> weak topics
```

## Tech stack

| Part | Tool |
|---|---|
| Language | TypeScript, Node.js |
| LLM and embeddings | Gemini API (`@google/genai`), `gemini-embedding-001` |
| PDF text | `unpdf` |
| Database | Postgres 17 + `pgvector` in Docker, Drizzle ORM |
| Web app | Next.js (App Router), React |
| Web search | Tavily REST API (plain `fetch`) |

## Setup

You need Node.js 22+, Docker Desktop, a [Gemini API key](https://aistudio.google.com/apikey) and, for web search, a [Tavily API key](https://tavily.com).

```bash
git clone <this repo>
cd <repo folder>
npm install

# Postgres + pgvector on port 5433 (data stays in a Docker volume)
docker compose up -d
```

Create a `.env` file in the project folder:

```bash
GEMINI_API_KEY=your-gemini-key
GEMINI_MODEL=gemini-3.5-flash-lite      # check the current model name in Google AI Studio
DATABASE_URL=postgres://postgres:postgres@localhost:5433/postgres
TAVILY_API_KEY=your-tavily-key          # optional: without it the agent can't search the web
```

Then create the tables and check that everything connects:

```bash
npm run db:push    # creates the vector extension and the tables
npm run check      # prints a Gemini reply, embedding size 768, SELECT 1 and a web search
npm run dev        # http://localhost:3000
```

Upload a PDF in the app, or from the terminal:

```bash
npm run ingest -- data/notes.pdf
npm run ask -- "What is 2NF?"                 # basic search + answer
npm run ask -- --agent "Quiz me on trees"     # the agent picks the tools
```

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Web app at http://localhost:3000 |
| `npm run check` | Checks Gemini, embeddings, the database and web search |
| `npm run ingest -- <file.pdf>` | Adds a PDF from the terminal (re-adding replaces its old chunks) |
| `npm run ask -- [--agent] "<question>"` | Asks from the terminal |
| `npm run make-test-notes` | Writes `data/cs-notes.pdf`, the 20-page test notes |
| `npm run evaluate` | Search and answer accuracy for chunk sizes 400/800/1200 and top-1/3/5 (about 20 min) |
| `npm run evaluate -- --agent` | Same questions through the agent, plus tool choice (about 25 min) |
| `npm run check:quiz` | Checks the quiz validation code, no API calls |
| `npm run db:studio` | Browse the database in the browser |

## Results

Test set: [tests/questions.csv](tests/questions.csv), 45 questions on 20 pages of generated notes (DBMS, operating systems, networks, data structures): 37 answerable from the notes, including paraphrased and Hinglish questions, and 8 that are not, including two CS questions the notes don't cover. Gemini grades the answers against the expected answer, and the verdicts were checked by hand.

**Search** (chunk 800/150): the correct page is in the top 3 chunks for 100% of questions (top 1: 97%). With 1200-character chunks, top-1 drops to 89%. Details: [tests/results.md](tests/results.md).

**Answers:**

| | Basic search + answer | Agent |
|---|---|---|
| Correct answer (37 notes questions) | 95% (35/37) | 100% (37/37) |
| Correct page cited | 95% | 100% |
| Wrongly said "not in notes" | 5% (2/37) | 0% |
| Right tool on notes questions (notes only, no web) | – | 100% |
| Outside questions handled (web answer or refusal, never a notes page) | 100% (8/8, refusal only) | 4 of 4 checked so far answered from the web (full run pending) |

The agent got 37/37 in two separate runs. Both errors of the basic version were refusals even though search had found the right page; the agent fixes them by searching again with different words. The run with web search stopped after 41 of 45 questions when the free-tier daily quota ran out; all 41 were correct. Details of the complete run without web search: [tests/results-agent.md](tests/results-agent.md).

**Limits of these numbers.** The test notes have one main topic per page, so search is easier than on real class notes. The same model answers and grades. The model is not fully deterministic: the same question can pass in one run and fail in the next.

## Project structure

```text
app/
  page.tsx               chat + tabs, agent steps, web links
  Quiz.tsx, QuizCard.tsx quiz tab, topic scores, memory
  api/chat/route.ts      agent answer
  api/upload/route.ts    PDF upload
  api/quiz/route.ts      new quiz
  api/memory/route.ts    quiz results: read, save, delete
lib/
  agent.ts               agent loop and tools
  rag.ts                 search + answer from notes
  ingest.ts              PDF -> chunks -> embeddings -> database
  quiz.ts                topics and MCQs
  memory.ts              scores and weak topics
  gemini.ts              all Gemini calls (with retry on 503)
  web.ts                 Tavily web search
  schema.ts, db.ts       tables and the Postgres connection
scripts/                 check, ingest, ask, evaluate, make-test-notes
tests/                   questions.csv, results, quiz check
docker-compose.yml       Postgres + pgvector
```

## Privacy

- The Gemini API receives your notes' text (to embed it and to answer). Don't upload private documents on the free tier: its terms let Google use the data to improve its products.
- Web search sends only the search query to Tavily, never your notes.
- `.env` (API keys) and `data/` (your PDFs) are in `.gitignore`.
