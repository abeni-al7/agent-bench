// Curated documentation links. The model may only cite ids from this list,
// so a reply can never contain an invented URL. Every URL was checked to return 200.
export const DOCS = {
  rls: { title: "Row Level Security", url: "https://supabase.com/docs/guides/database/postgres/row-level-security" },
  connecting: { title: "Connecting to Postgres", url: "https://supabase.com/docs/guides/database/connecting-to-postgres" },
  "conn-mgmt": { title: "Connection management", url: "https://supabase.com/docs/guides/database/connection-management" },
  "query-opt": { title: "Query optimization", url: "https://supabase.com/docs/guides/database/query-optimization" },
  inspect: { title: "Debugging and monitoring (inspect)", url: "https://supabase.com/docs/guides/database/inspect" },
  timeouts: { title: "Timeouts", url: "https://supabase.com/docs/guides/database/postgres/timeouts" },
  auth: { title: "Auth overview", url: "https://supabase.com/docs/guides/auth" },
  jwts: { title: "JSON Web Tokens (JWT)", url: "https://supabase.com/docs/guides/auth/jwts" },
  "storage-ac": { title: "Storage access control", url: "https://supabase.com/docs/guides/storage/security/access-control" },
  functions: { title: "Edge Functions", url: "https://supabase.com/docs/guides/functions" },
  "realtime-pc": { title: "Realtime: Postgres Changes", url: "https://supabase.com/docs/guides/realtime/postgres-changes" },
  migrations: { title: "Database migrations", url: "https://supabase.com/docs/guides/deployment/database-migrations" },
  "api-schemas": { title: "Using custom schemas", url: "https://supabase.com/docs/guides/api/using-custom-schemas" },
  "debugging-api": { title: "Debugging API performance", url: "https://supabase.com/docs/guides/api/rest/debugging-performance" },
  billing: { title: "Billing on Supabase", url: "https://supabase.com/docs/guides/platform/billing-on-supabase" },
  "pgrst-errors": { title: "PostgREST error codes", url: "https://docs.postgrest.org/en/stable/references/errors.html" },
  "pg-errcodes": { title: "PostgreSQL error codes", url: "https://www.postgresql.org/docs/current/errcodes-appendix.html" },
  "pg-explain": { title: "Using EXPLAIN", url: "https://www.postgresql.org/docs/current/using-explain.html" },
  "pg-indexes": { title: "PostgreSQL indexes", url: "https://www.postgresql.org/docs/current/indexes.html" },
  "pg-locking": { title: "Explicit locking", url: "https://www.postgresql.org/docs/current/explicit-locking.html" },
  "pg-vacuum": { title: "Routine vacuuming", url: "https://www.postgresql.org/docs/current/routine-vacuuming.html" },
} as const;

export type DocId = keyof typeof DOCS;
export const DOC_IDS = Object.keys(DOCS) as DocId[];

export function isDocId(id: string): id is DocId {
  return id in DOCS;
}
