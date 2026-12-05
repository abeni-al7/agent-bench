# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users
Primary: an engineer at a hiring company that builds AI agents (for example the Mastra team) who opens the live link
from a job application and has one or two minutes to judge whether the author can measure and improve an agent, not
only build one. Secondary: an engineer building an agent who wants to see a small, honest eval loop they could copy.

## Product Purpose
agent-bench shows the loop of improving an LLM agent with evidence: run each variant on labeled tickets, keep every
trace, let a second agent learn rules from train failures only, and check the change on a held-out test split. The
agent triages Postgres and Supabase support tickets. Success: in one minute a reviewer sees the runs, understands why
tools lost and why the learned rules won, opens one traced mistake, and can try the best agent on their own ticket.

## Positioning
Evidence over claims: three stored runs on 30 hand-written tickets (15 train, 15 held-out test).
Flash-Lite without tools: 93.3% test. With tools: 86.7% test at 4.4x the tokens and 1.8x the latency.
With two rules learned from two train failures: 100% test, fixing a held-out case the rules never saw, for about 60
more tokens per case. Every case keeps its tool calls and reason.

## Operating Context
The stored runs and traces are read-only data in Neon Postgres; reading them needs no AI call. Visitors who want to
try the agent bring their own Gemini API key; the browser runs the best variant (same instructions, tools, schema
and settings as the bench) and calls Google directly. Nothing the visitor types reaches our server. The bench itself
runs locally with Mastra, because Mastra needs Node; the browser uses the AI SDK that Mastra is built on.

## Capabilities and Constraints
- Next.js App Router on Vercel, TypeScript, Neon Postgres (read-only), Mastra agents and tools for the bench,
  AI SDK + `@ai-sdk/google` in the browser, Zod structured output.
- No server-side model key in production.
- 11 categories, an escalate flag, a one-line reason; tools: a deterministic rule engine and a docs search.

## Evidence on Hand
- Runs #3, #4, #6 with metrics (train, test, escalation, tool calls, tokens, p50/p90) and per-case traces.
- The suggestion round record: failure patterns found, rules added, failures it learned from.
- 5 unit tests, README, demo video. Small hand-written dataset, stated as such.
- No users, customers or testimonials exist; never imply them.

## Product Principles
1. The held-out split is the judge; train numbers are shown but never headlined.
2. Every number can be traced to the cases behind it.
3. Cost sits next to accuracy (tokens, latency), because tools that cost 4.4x must earn it.
4. The visitor's key and text never touch our server.
