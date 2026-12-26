# College Notes Assistant: Roadmap

## 1. Goal
Student apne notes ki PDF daale, sawal pooche, aur page number ke saath jawab paaye.
Baad mein app weak topics yaad rakhega aur khud decide karega ki notes dekhne hain, web search karna hai ya quiz banana hai.

## 2. Flow
- **Ingest:** PDF -> Text -> Chunks -> Embeddings -> Postgres (pgvector)
- **Sawal:** Sawal -> Embedding -> Top chunks -> Gemini -> Jawab + page number

## 3. Tech stack
| Kaam | Tool | Phase |
|---|---|---|
| Language | TypeScript + Node.js | 0 |
| LLM | Gemini API (`gemini-3.5-flash-lite`) | 0 |
| Embeddings | Gemini API (`gemini-embedding-001`) | 0 |
| Code save karna | Git + GitHub | 0 |
| PDF padhna | `unpdf` | 1 |
| Database (vectors + memory) | Postgres + `pgvector`, Docker mein (`pg` package) | 0 |
| Database code + data dekhna | Drizzle ORM (`drizzle-orm`, `drizzle-kit`) | 0 |
| Screen + backend | Next.js | 2 |
| Testing | TypeScript script + CSV | 3 |
| Memory | Postgres (wahi database) | 4 |
| Agent | Plain TypeScript | 5 |
| Web search | Search API, jaise Tavily | 5 |

Model ke naam badalte rehte hain. Shuru karne se pehle Google AI Studio mein check karo ki model abhi available hai. LLM model ka naam `.env` mein rakho, taaki badalna ek line ka kaam ho.

## 4. Final folder structure
```text
notes-assistant/
├── app/
│   ├── page.tsx              # chat screen
│   └── api/
│       ├── upload/route.ts   # PDF upload
│       └── chat/route.ts     # sawal-jawab
├── lib/
│   ├── db.ts                 # Postgres connection (Drizzle)
│   ├── schema.ts             # tables: chunks, baad mein quiz_results
│   ├── gemini.ts             # LLM + embeddings
│   ├── ingest.ts             # PDF -> chunks -> database
│   ├── rag.ts                # search + jawab
│   ├── memory.ts             # Phase 4
│   └── agent.ts              # Phase 5
├── scripts/check.ts          # Phase 0 setup check
├── scripts/evaluate.ts       # Phase 3
├── drizzle.config.ts
├── docker-compose.yml        # Postgres + pgvector
├── tests/questions.csv       # Phase 1 se shuru
├── data/                     # PDFs
├── .env                      # API key, GitHub par nahi
├── .gitignore
├── README.md
└── ROADMAP.md
```
Sab files ek saath mat banao. Jis phase mein zaroorat ho, tab banao.

## 5. Build steps

### Phase 0: Setup
- [x] Node.js, Git aur Docker Desktop install karo
- [x] `docker compose up -d` se `pgvector` wala Postgres chalao
- [x] Google AI Studio se API key banao
- [x] Project banao aur packages install karo
- [x] `.env` mein `GEMINI_API_KEY`, `GEMINI_MODEL` aur `DATABASE_URL` daalo
- [x] `.gitignore` mein `.env`, `node_modules` aur `data` daalo
- [x] `npm run db:push` se `vector` extension aur tables banao
- [x] `npm run check` se LLM, embedding aur database connection check karo

```bash
mkdir notes-assistant
cd notes-assistant
git init
npm init -y
npm install @google/genai unpdf pg drizzle-orm
npm install -D tsx typescript @types/node @types/pg drizzle-kit

# Postgres + pgvector (settings docker-compose.yml mein hain, data volume mein rehta hai)
docker compose up -d
```

`.env` mein: `DATABASE_URL=postgres://postgres:postgres@localhost:5433/postgres`

Port 5433 isliye, kyunki is computer par Windows wala Postgres pehle se 5432 par chal raha hai.

**Done jab:** Gemini ka jawab, embedding size aur database se `SELECT 1` ka result terminal mein dikhe.

### Phase 1: Basic RAG
- [x] PDF se page-wise text nikalo
- [x] Har page ke andar 800 characters ke chunks banao, 150 overlap ke saath. Chunk do pages mein mat todo, taaki page number hamesha sahi rahe
- [x] Har chunk ke saath file ka naam aur page number rakho
- [x] Embedding ka size ek baar fix karo (jaise `outputDimensionality: 768`)
- [x] Chunks ke liye `taskType: RETRIEVAL_DOCUMENT` aur sawal ke liye `taskType: RETRIEVAL_QUERY` use karo
- [x] Ek request mein kai chunks bhejkar embeddings banao (batch), taaki badi PDF par 429 error na aaye
- [x] Embeddings ko `chunks` table mein save karo (`db.insert(chunks)`). Embedding seedha `number[]` ke roop mein jaata hai
- [x] Wahi PDF dobara daalne par pehle us file ki purani rows delete karo (`db.delete(chunks).where(eq(chunks.file, file))`), phir naye chunks daalo
- [x] Sawal ke liye top 3 chunks nikalo (`orderBy(cosineDistance(chunks.embedding, sawalEmbedding)).limit(3)`)
- [ ] `npm run db:studio` se browser mein chunks dekho
- [x] Gemini se sirf un chunks ke basis par jawab lo
- [x] 5 sawal test karo: 3 notes se, 2 bahar ke
- [x] `tests/questions.csv` shuru karo: 10 sawal, sahi jawab aur sahi page

Chalane ke liye: `npm run ingest -- data/notes.pdf` aur `npm run ask -- "sawal"`.

**Note:** Embedding model ya size baad mein badla toh `chunks` table khaali karo, `lib/schema.ts` mein naya size likho, `npm run db:push` chalao, aur saari PDFs dobara ingest karo.

**Done jab:** 3 jawab sahi page ke saath aayein aur 2 par "Notes mein nahi mila" aaye.

### Phase 2: Web app
- [x] Next.js app banao aur Phase 1 ka code `lib/` mein le jao
- [x] API routes Node runtime par chalao (edge par nahi), kyunki `pg` ko Node chahiye
- [x] `lib/db.ts` mein ek hi `Pool` banao aur dev mode mein use `globalThis` par rakho, taaki hot reload par naye connections na bante rahein
- [x] PDF upload aur chat screen banao
- [x] Kai PDFs ka support do
- [x] Jawab ke saath file, page aur source text dikhao
- [x] Scanned PDF, khaali PDF aur rate limit par saaf error do
- [x] API key sirf server par use karo, browser mein nahi

Chalane ke liye: `npm run dev`, phir http://localhost:3000 kholo.

**Done jab:** app restart ke baad bhi purane notes par jawab de.

### Phase 3: Testing
- [x] `questions.csv` ko 10 se badhakar 30-50 sawal karo, sahi jawab aur sahi page ke saath
- [x] Napo ki sahi page top chunks mein kitni baar aaya
- [x] Napo ki jawab kitni baar sahi tha
- [x] Chunk size aur top-k badalkar compare karo
- [x] Results ek table mein likho

**Done jab:** tumhare paas baseline accuracy ka number ho.

Chalane ke liye: `npm run make-test-notes` (20 page wali `data/cs-notes.pdf` banata hai), phir `npm run evaluate` (~20 minute, chalte waqt app use mat karo). Results `tests/results.md` mein.

**Baseline (800/150, top-3):** Recall@3 100%, jawab sahi 95% (35/37), sahi page 95%, bahar wale sawalon par sahi "Notes mein nahi mila" 100% (8/8), galat "Notes mein nahi mila" 5% (2/37).

### Phase 4: Memory
- [x] Topics ki ek fixed list banao (jaise PDF ke chapter headings)
- [x] Simple "Quiz banao" button banao: Gemini notes se sawal banaye aur har sawal ko list mein se ek topic de
- [x] `lib/schema.ts` mein `quiz_results` table add karo aur `npm run db:push` chalao
- [x] Usme quiz ke sawal, topic aur result save karo
- [x] Har topic ka score nikalo
- [x] Weak topics screen par dikhao
- [x] Memory dekhne aur delete karne ka option do

**Done jab:** app restart ke baad bhi weak topics yaad rakhe.

Kaise bana:
- **Topics:** pehle quiz par Gemini har PDF ke topics aur unka start page ek baar banata hai (`topics` table). PDF dobara daalne par topics wahi rehte hain, taaki purane scores na tootein.
- **Topic kaun dega:** roadmap se alag, sawal ka topic Gemini nahi, page number deta hai. Pehle test mein Gemini ne arrays ke sawal ko "Unit 1: DBMS" de diya tha.
- **Weak topic:** kam se kam 3 jawab, aur score 60% se kam.
- **Check:** `npm run check:quiz` quiz ke validation ka check hai, bina API call ke.

### Phase 5: Agent
- [x] `.env` mein `TAVILY_API_KEY` daalo
- [x] Teen tools banao: `searchNotes`, `webSearch`, `makeQuiz`. `makeQuiz` mein Phase 4 wala quiz code hi use karo
- [x] Gemini function calling se sahi tool chunne do
- [x] Result kaafi na ho toh dobara search karne do
- [x] Maximum 5 steps ki limit lagao
- [x] Screen par dikhao ki kaunsa tool chala
- [x] Phase 3 ke test dobara chalakar basic RAG se compare karo

**Done jab:** agent alag-alag sawalon par sahi tool chune.

Chalane ke liye: `npm run ask -- --agent "sawal"`, aur `npm run evaluate -- --agent` (~25 minute). Sirf bahar wale 8 sawal: `npm run evaluate -- --agent --outside`.

**Result (agent):** notes wale sawal 37/37 sahi (basic RAG: 35/37), sahi page 100%, galat "Notes mein nahi mila" 0%, notes wale sawalon par web kabhi nahi. Web ke saath run 41/45 par ruka (daily quota). Jitne hue, sab sahi the, bahar wale 4/4 web se. Bache 4 bahar wale sawal `--outside` se chalane hain.

- **Web search:** sirf query Tavily ko jaati hai, notes nahi. Web ka text "data" maana jaata hai, uski instructions follow nahi hoti.
- **Chat history:** pichhle 4 messages agent ko jaate hain, taaki "is topic par quiz do" samajh aaye.

### Phase 6: Resume ready
- [ ] README mein problem, flow, setup aur results likho
- [ ] 2 minute ka demo video banao
- [ ] GitHub par daalne se pehle check karo ki API key aur private notes usme nahi hain
- [ ] Live deploy karna ho toh `pgvector` support wala hosted Postgres lo aur `DATABASE_URL` hosting ki settings mein daalo
- [ ] Resume mein sirf apne asli numbers likho

**Done jab:** koi naya insaan README padhkar app chala sake.

## 6. Common problems
| Problem | Pehle kya check karein |
|---|---|
| API key error | `.env` ka naam aur key sahi hai ya nahi |
| 429 error | Rate limit hai, ruk kar dobara try karo |
| PDF se text nahi aaya | PDF scanned ho sakti hai, OCR chahiye |
| Sahi chunk nahi mila | Chunk size ya top-k badlo |
| Sahi chunk mila, jawab galat | Prompt ya LLM model badlo |
| Database se connect nahi hua | `docker ps` se dekho container chal raha hai ya nahi, aur `DATABASE_URL` sahi hai ya nahi |
| `type "vector" does not exist` | `npm run db:push` chalao, woh extension bhi banata hai |
| `drizzle-kit push` atak gaya ya galat database se juda | Port 5432 par koi aur Postgres to nahi chal raha? `.env` mein port 5433 hai ya nahi |
| `too many clients already` | Har request par naya `Pool` ban raha hai, `lib/db.ts` wala ek hi Pool use karo |
| Ek hi jawab do baar ya same chunks repeat | PDF dobara upload hui, purani rows delete nahi hui |
| Embedding model ya size badla, search toot gaya | `chunks` khaali karo, `lib/schema.ts` mein size badlo, `npm run db:push`, phir saari PDFs dobara ingest karo |
| Search slow ho gaya (hazaron chunks) | `embedding` column par `hnsw` index lagao |

## 7. Rules
1. Ek phase poora karke hi agla shuru karo.
2. Har phase ke baad Git commit karo.
3. API key kabhi chat ya GitHub par mat daalo.
4. Free tier par private documents mat daalo.
5. Jo code samajh na aaye, use samjhe bina aage mat badho.

## 8. Progress log
| Date | Kya kiya | Kya seekha | Problem |
|---|---|---|---|
| 2026-12-26 | Phase 0 poora: Docker mein Postgres + pgvector, `chunks` table, `npm run check` pass (LLM, embedding size 768, `SELECT 1`) | `vector` extension `db:push` se banti hai; Windows Postgres 5432 par hai, isliye 5433 | `.env` mein `GEMINI_API_KEY` khaali tha, 403 `PERMISSION_DENIED` aaya. Key daalne ke baad theek |
| 2026-12-26 | Phase 1: `lib/gemini.ts`, `lib/ingest.ts`, `lib/rag.ts`, `ingest`/`ask` scripts, `tests/questions.csv`. Test PDF (5 pages) se 10 chunks; 5 test sawal sahi (3 sahi page ke saath, 2 par "Notes mein nahi mila") | Delete + insert ek transaction mein rakho; embedding pehle banao taaki fail hone par purani rows bachi rahein. Notes wale sawalon ka distance ~0.23-0.33, bahar wale ~0.47+ | Model kabhi source ko `([file, page 3])` likhta hai, extra brackets ke saath. Sirf dikhne ki baat hai |
| 2026-12-26 | Phase 2: Next.js 16 isi project mein, `/api/upload` aur `/api/chat` routes, chat screen (sources ke saath), `lib/http.ts` se saaf errors. Server restart ke baad bhi purane notes par sahi jawab | Upload ko temp file ki zaroorat nahi, bytes seedha `ingestPdf` ko do. "Notes mein nahi mila" par sources mat dikhao, woh unrelated chunks hote hain | Next ne pehle build par `tsconfig.json` khud badla (normal hai). `npm install` ne 4 moderate vulnerabilities batayi, `audit fix --force` nahi chalaya |
| 2026-12-26 | Phase 3: 20 page test notes (`scripts/make-test-notes.ts`), 45 sawal (37 notes se, 8 bahar ke), `scripts/evaluate.ts`. Baseline 800/150 top-3: Recall@3 100%, jawab 95%, refusal 100% | Saari galtiyan galat refusal thi, search sahi tha, toh kamzori prompt/model mein hai. Top-1 par 1200 size kharab (89% vs 97%). Same sawal kabhi sahi kabhi galat, model thoda random hai | Search test aasaan hai (har page ek topic), asli notes par number kam aayega. Grader bhi wahi LLM hai, isliye verdicts haath se check kiye. Free tier par 429 aaye, 60s retry se chala |
| 2026-12-26 | Phase 4: `topics` + `quiz_results` tables, `lib/quiz.ts` (MCQ, JSON output), `lib/memory.ts` (score, weak topics), `/api/quiz` aur `/api/memory`, Quiz tab. Test: 1/4 wala topic weak dikha, naye process mein bhi scores wahi rahe, delete ke baad history khaali | Model ka output untrusted hai, har sawal check karo (4 alag options, answer 0-3). Options shuffle karo, warna sahi jawab ek hi jagah aata hai. Topic page se do, model se nahi | Gemini 503 ("high demand") aur `fetch failed` aaye, kuch der baad chala. 503 ke liye "Gemini is busy" message add kiya. Pehle 15 topics ki limit thi, 20 units ke liye 30 ki |
| 2026-12-26 | Phase 5: `lib/agent.ts` (function calling loop, max 5 steps), `lib/web.ts` (Tavily), `makeQuiz` mein topic, chat mein steps + web links + quiz, `evaluate --agent`. Notes wale sawal 37/37, sahi tool 100% | Agent khud dobara search karta hai, isse purane false refusals khatam hue. Search result ke saath topic bhejo, taaki "is topic par quiz" sahi topic chune. Model ko saaf rule do ki facts apni jaankari se na de: pehle "capital of France" bina source ke jawab diya | Gemini free tier: 500 requests/day/model khatam, web wala run 41/45 par ruka. Ab evaluation har sawal ke baad save hota hai, aur `--outside` se kam requests lagti hain. 503 aur `fetch failed` ke liye `gemini.ts` mein 2 retries |