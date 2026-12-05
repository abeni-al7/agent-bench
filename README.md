# agent-bench

Measure and improve a [Mastra](https://mastra.ai) agent with evals, traces and a held-out split.

Live: https://agent-bench-abeni.vercel.app (reading the runs needs nothing; trying the agent needs your own free
Gemini key)

![Runs board](docs/screenshot.png)

Each variant is shown like an entry in a racing form: its held-out test figure on a dark plate, a running line of
all 30 cases (15 train on the left, 15 held-out test on the right, the same case in the same cell on every run), and
short notes for each mistake, written from the stored trace. Every cell links to its trace.

The agent triages support tickets for a hosted Postgres platform (Postgres, Auth, Storage, Realtime, Edge
Functions, PostgREST). For each ticket it returns a category, whether to escalate, and a one-line reason.

## The loop

1. **Run** each agent variant over 30 labeled tickets (`data/cases.json`, 15 train and 15 held-out test). A variant
   changes one thing: the model (Gemini 3.5 Flash-Lite or Flash), the tools (on or off), or the instructions.
2. **Store every case** in Postgres with the predicted category, the reason, every tool call, the steps, tokens and
   latency, so each mistake can be traced back.
3. **Suggest:** a second Mastra agent reads only the **train** failures of a run and writes
   general rules for the instructions. Rules that quote a ticket title are dropped.
4. **Roll out:** the variant with the new rules runs on all cases. The **test** split was never shown to the
   suggestion step, so test accuracy shows whether the rules generalize or only memorize.

## Results

Gemini 3.5 Flash-Lite, temperature 0, 30 cases (15 train / 15 held-out test):

| Run | Variant | Train | Test (held out) | Escalation | Tool calls / case | Tokens / case | p50 |
|---|---|---|---|---|---|---|---|
| #3 | flash-lite (no tools) | 86.7% | 93.3% | 100% | 0 | 331 | 3.4 s |
| #4 | flash-lite + tools | 100% | 86.7% | 100% | 1.4 | 1,460 | 6.1 s |
| #6 | flash-lite + suggested rules (from #3) | 100% | **100%** | 100% | 0 | 391 | 3.4 s |

What I learned:

- **Tools were not free.** They fixed both train mistakes of #3 but cost 4.4x the tokens and 1.8x the latency, and
  the test score went down: the agent trusted the RLS error found by `detect-known-errors` in a Realtime ticket
  (`realtime-after-rls`), and called a cron job that broke after a key rotation `other`.
- **Suggestions generalized.** The analyst saw only the two train failures of #3 (a storage upload blocked by a
  storage policy, and silent Realtime subscriptions) and wrote two rules: Realtime words go to `realtime`, and
  storage policy errors go to `storage`. With those rules the agent also fixed `realtime-after-rls`, a **test** case
  it never saw, for about 60 more tokens per case.
- `gemini-3.5-flash` is not in the table. Its free tier allows only 20 requests a day, less than one run. The run
  that hit this limit is kept in the database and hidden from the dashboard.

The dataset is small and written by hand, and Gemini is not fully deterministic, so a few points are noise. I use
it as a regression check and to compare variants, not as a public benchmark.

## Bring your own key

The live site has no AI key. The stored runs and traces are read-only data. On "Try the agent" you paste your own
Gemini key, and your browser runs the best variant and calls Google directly. The key and your ticket never go to
the agent-bench server. The key is kept in `sessionStorage` (or `localStorage` if you tick "Remember on this
device"), and "Forget key" deletes it.

The bench runs with Mastra in Node. Mastra needs Node modules (`async_hooks`, `child_process`), so it does not run
in a browser. The try page uses the AI SDK that Mastra is built on, with the same definition: instructions, tools,
output schema, step limit and temperature all come from `lib/variant.ts` and `lib/toolCore.ts`, which both sides
import. A unit test checks that the Mastra tools and the browser tools return the same results.

`scripts/check-byok.mjs` checks the key path end to end: it runs a sample in a real browser and fails if any
request other than one to `generativelanguage.googleapis.com` carries the key.

## Agent and tools

- `detect-known-errors`: a deterministic rule engine for known Postgres, PostgREST and Supabase errors (RLS
  violations `42501`, missing grants, `PGRST116`, schema cache, prepared statements behind a transaction pooler,
  connection limits, deadlocks, sequences out of sync, Realtime publications, Edge Function limits). It comes from
  my other project, [pg-triage](https://github.com/abeni-al7/pg-triage).
- `search-docs`: keyword search over a checked list of Supabase and PostgreSQL docs.
- Structured output with a Zod schema (`category` is an enum), `maxSteps: 4`, temperature 0.

## Run it

```bash
cp .env.example .env.local            # DATABASE_URL; GEMINI_API_KEY only for the bench, never deployed
psql "$DATABASE_URL" -f db/schema.sql
npm install
npm test                              # metrics, tools and dataset checks
npm run bench                         # baseline variants + one suggestion round
npm run bench -- --improve 3          # suggestion round on a stored run
npm run dev                           # paste your key on the try page
```

The runner is paced for the Gemini free tier (about 15 requests a minute): one case at a time, about 5 seconds per
model call, and a 35 second back-off on HTTP 429. Runs with errors are kept in the database but hidden from the
dashboard.

## Stack

TypeScript, Mastra (`@mastra/core` agents and tools) for the bench, the AI SDK (`ai`, `@ai-sdk/google`) in the
browser, Gemini, Zod, Next.js on Vercel, Neon Postgres.
