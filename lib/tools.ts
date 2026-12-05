import { createTool } from "@mastra/core/tools";
import { z } from "zod";
import { DOCS, type DocId } from "./docs.ts";
import { runRules } from "./rules.ts";

// Short summaries so the agent can search docs by topic, not only by exact error text.
const DOC_TOPICS: Record<DocId, string> = {
  rls: "row level security policies select insert update using with check auth.uid empty results hidden rows",
  connecting: "connection strings direct connection pooler transaction mode session mode ipv6 ipv4 port 5432 6543 ci",
  "conn-mgmt": "max connections connection limits serverless pool size too many clients",
  "query-opt": "slow queries indexes explain analyze query performance optimization",
  inspect: "debugging monitoring cache hit bloat long running queries inspect",
  timeouts: "statement timeout canceling statement role timeout",
  auth: "authentication login sign in oauth redirect urls magic link email otp providers",
  jwts: "jwt access token expiry refresh custom claims auth hook",
  "storage-ac": "storage buckets upload policies storage.objects file size limits",
  functions: "edge functions deno http invoke secrets environment variables limits",
  "realtime-pc": "realtime postgres changes publication subscription events rls",
  migrations: "migrations db push db pull schema drift local development cli",
  "api-schemas": "exposed schemas custom schema grants api",
  "debugging-api": "api slow requests debugging performance rest",
  billing: "billing invoices plans charges refunds vat tax subscription",
  "pgrst-errors": "postgrest error codes PGRST rpc functions schema cache",
  "pg-errcodes": "postgres sqlstate error codes",
  "pg-explain": "explain plan seq scan index scan cost rows",
  "pg-indexes": "indexes btree gin trigram expression index ilike lower",
  "pg-locking": "locks deadlock row locks for update",
  "pg-vacuum": "vacuum autovacuum bloat dead tuples",
};

export const detectKnownErrors = createTool({
  id: "detect-known-errors",
  description:
    "Runs a deterministic rule engine over the customer's message. Returns known Postgres, PostgREST and Supabase error patterns with a category, explanation and safe SQL. Call it once with the full message.",
  inputSchema: z.object({ message: z.string().describe("The full customer message, including any error text") }),
  outputSchema: z.object({
    matches: z.array(z.object({ rule: z.string(), category: z.string(), message: z.string(), fixSql: z.string().optional() })),
  }),
  execute: async ({ message }) => ({
    matches: runRules(message).map(({ rule, category, message: m, fixSql }) => ({ rule, category, message: m, fixSql })),
  }),
});

export const searchDocs = createTool({
  id: "search-docs",
  description: "Searches a checked list of Supabase and PostgreSQL docs by keywords. Returns the best matching doc ids, titles and URLs.",
  inputSchema: z.object({ query: z.string().describe("A few keywords, e.g. 'pooler ipv6 connection'") }),
  outputSchema: z.object({ results: z.array(z.object({ id: z.string(), title: z.string(), url: z.string() })) }),
  execute: async ({ query }) => {
    const words = query.toLowerCase().split(/\W+/).filter((w) => w.length > 2);
    const scored = (Object.keys(DOCS) as DocId[])
      .map((id) => {
        const hay = `${DOCS[id].title} ${DOC_TOPICS[id]}`.toLowerCase();
        return { id, score: words.filter((w) => hay.includes(w)).length };
      })
      .filter((d) => d.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 3);
    return { results: scored.map(({ id }) => ({ id, title: DOCS[id].title, url: DOCS[id].url })) };
  },
});
