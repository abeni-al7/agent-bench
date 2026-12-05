import type { DocId } from "./docs.ts";

export const CATEGORIES = [
  "rls_permissions",
  "auth",
  "performance",
  "connections_pooling",
  "schema_migrations",
  "api_postgrest",
  "storage",
  "realtime",
  "edge_functions",
  "billing_account",
  "platform_incident",
  "other",
] as const;
export type Category = (typeof CATEGORIES)[number];

export type RuleHint = {
  rule: string;
  category: Category;
  message: string;
  docIds: DocId[];
  fixSql?: string;
};

type Rule = (text: string) => RuleHint | null;

// Quote an identifier only when it needs quoting, so suggested SQL stays readable.
function ident(name: string): string {
  return /^[a-z_][a-z0-9_]*$/.test(name) ? name : `"${name.replace(/"/g, '""')}"`;
}

function qualified(name: string): string {
  return name.split(".").map(ident).join(".");
}

const storageRls: Rule = (t) =>
  /row-level security policy for table "objects"/i.test(t) || /storage\.objects/i.test(t)
    ? {
        rule: "storage-rls",
        category: "storage",
        message:
          "Storage uploads are checked by RLS policies on storage.objects. The user needs an INSERT policy (and SELECT/UPDATE for upsert) for this bucket.",
        docIds: ["storage-ac", "rls"],
      }
    : null;

const rlsViolation: Rule = (t) =>
  /new row violates row-level security policy/i.test(t) ||
  (/42501/.test(t) && /row-level security/i.test(t))
    ? {
        rule: "rls-violation",
        category: "rls_permissions",
        message:
          "The write was blocked by Row Level Security. Check that an INSERT/UPDATE policy exists for this role and that its WITH CHECK expression is true for the new row (for example user_id = auth.uid()).",
        docIds: ["rls"],
      }
    : null;

const permissionDenied: Rule = (t) => {
  const m = t.match(/permission denied for (table|relation|schema|sequence) ([\w."]+)/i);
  if (!m) return null;
  const obj = m[2].replace(/"/g, "");
  return {
    rule: "permission-denied",
    category: "rls_permissions",
    message: `The role has no GRANT on ${m[1]} ${obj}. This is different from RLS: the role cannot touch the object at all. Tables created with plain SQL in a custom schema often miss grants for anon/authenticated.`,
    docIds: ["api-schemas", "rls"],
    fixSql:
      m[1].toLowerCase() === "schema"
        ? `GRANT USAGE ON SCHEMA ${qualified(obj)} TO anon, authenticated;`
        : m[1].toLowerCase() === "sequence"
          ? `GRANT USAGE, SELECT ON SEQUENCE ${qualified(obj)} TO authenticated;`
          : `GRANT SELECT, INSERT, UPDATE, DELETE ON ${qualified(obj)} TO authenticated;`,
  };
};

const rlsAuthUidPerf: Rule = (t) => {
  if (!/create policy|using\s*\(/i.test(t)) return null;
  if (!/auth\.(uid|jwt)\(\)/i.test(t)) return null;
  if (/\(\s*select\s+auth\.(uid|jwt)\(\)\s*\)/i.test(t)) return null;
  return {
    rule: "rls-auth-uid-initplan",
    category: "performance",
    message:
      "The policy calls auth.uid() directly, so Postgres may run it once per row. Wrap it as (select auth.uid()) so it runs once per statement, and index the column it is compared to.",
    docIds: ["rls", "query-opt"],
  };
};

const seqScan: Rule = (t) => {
  const scan = t.match(/Seq Scan on ([\w."]+)/);
  if (!scan) return null;
  const removed = Number(t.match(/Rows Removed by Filter:\s*(\d+)/)?.[1] ?? 0);
  if (removed < 10_000) return null;
  const table = scan[1].replace(/"/g, "");
  const col = t.match(/Filter:\s*\(+\s*"?(\w+)"?\s*(=|<|>|<=|>=|~~)/)?.[1];
  const shortTable = table.split(".").pop()!;
  return {
    rule: "seq-scan-filter",
    category: "performance",
    message: `Sequential scan on ${table} threw away ${removed.toLocaleString("en-US")} rows in the filter. An index on the filtered column should turn this into an index scan.`,
    docIds: ["query-opt", "pg-explain", "pg-indexes"],
    fixSql: col
      ? `CREATE INDEX CONCURRENTLY IF NOT EXISTS ${ident(`${shortTable}_${col}_idx`)} ON ${qualified(table)} (${ident(col)});`
      : undefined,
  };
};

const tooManyConnections: Rule = (t) =>
  /too many (clients|connections)|remaining connection slots|53300|max client connections|MaxClientsInSessionMode/i.test(t)
    ? {
        rule: "too-many-connections",
        category: "connections_pooling",
        message:
          "The database ran out of connection slots. Serverless functions should use the pooler in transaction mode (port 6543) and keep the client pool small; long-lived servers can use session mode or a direct connection.",
        docIds: ["conn-mgmt", "connecting"],
      }
    : null;

const preparedStatements: Rule = (t) =>
  /prepared statement "?\w+"? (already exists|does not exist)/i.test(t)
    ? {
        rule: "prepared-statements-transaction-pooler",
        category: "connections_pooling",
        message:
          "Prepared statements do not work through a pooler in transaction mode. Turn them off in the client (for example prepare: false in postgres.js, or ?pgbouncer=true for Prisma) or use session mode.",
        docIds: ["connecting"],
      }
    : null;

const statementTimeout: Rule = (t) =>
  /canceling statement due to statement timeout|57014/i.test(t)
    ? {
        rule: "statement-timeout",
        category: "performance",
        message:
          "The query hit statement_timeout. First find why it is slow (EXPLAIN ANALYZE, missing index). Raise the timeout for a role only if the work is really long.",
        docIds: ["timeouts", "query-opt", "pg-explain"],
        fixSql: "ALTER ROLE authenticated SET statement_timeout = '15s';",
      }
    : null;

const deadlock: Rule = (t) =>
  /deadlock detected|40P01/i.test(t)
    ? {
        rule: "deadlock",
        category: "performance",
        message:
          "Two transactions locked rows in opposite order. Lock rows in a consistent order (for example ORDER BY id ... FOR UPDATE) and keep transactions short; retry on 40P01.",
        docIds: ["pg-locking"],
      }
    : null;

const jwt: Rule = (t) =>
  /JWT expired|PGRST30[0-3]|invalid JWT|jwt malformed|JWSError|invalid signature/i.test(t)
    ? {
        rule: "jwt",
        category: "auth",
        message:
          "The request carried an expired or invalid JWT. Make sure the client refreshes sessions (autoRefreshToken) and that server code uses the current session token, not a cached one.",
        docIds: ["jwts", "auth"],
      }
    : null;

const singleRow: Rule = (t) =>
  /PGRST116|JSON object requested, multiple \(or no\) rows returned/i.test(t)
    ? {
        rule: "pgrst116-single",
        category: "api_postgrest",
        message:
          ".single() needs exactly one row. Zero rows usually means RLS hid the row or the filter is wrong; use .maybeSingle() when no row is a valid result.",
        docIds: ["pgrst-errors", "rls"],
      }
    : null;

const schemaCache: Rule = (t) =>
  /PGRST20[0-5]|in the schema cache/i.test(t)
    ? {
        rule: "schema-cache",
        category: "api_postgrest",
        message:
          "PostgREST does not see the table, column or relationship yet. Reload its schema cache after DDL changes, and check the schema is exposed in the API settings.",
        docIds: ["pgrst-errors", "api-schemas"],
        fixSql: "NOTIFY pgrst, 'reload schema';",
      }
    : null;

const missingRelation: Rule = (t) => {
  const m = t.match(/relation "([\w.]+)" does not exist/i);
  if (!m && !/42P01/.test(t)) return null;
  return {
    rule: "missing-relation",
    category: "schema_migrations",
    message: `The table ${m ? `"${m[1]}" ` : ""}does not exist for this connection. Check that the migration ran on this project/branch, and the search_path or schema prefix.`,
    docIds: ["migrations", "api-schemas"],
  };
};

const sequenceOutOfSync: Rule = (t) => {
  const m = t.match(/duplicate key value violates unique constraint "(\w+)_pkey"/i);
  if (!m) return null;
  const table = m[1];
  return {
    rule: "sequence-out-of-sync",
    category: "schema_migrations",
    message: `Primary key clash on ${table}. After a data import with explicit ids, the id sequence is often behind max(id). Move the sequence forward.`,
    docIds: ["pg-errcodes"],
    fixSql: `SELECT setval(pg_get_serial_sequence('${table}', 'id'), (SELECT max(id) FROM ${ident(table)}));`,
  };
};

const realtime: Rule = (t) =>
  /supabase_realtime|postgres_changes|CHANNEL_ERROR/i.test(t)
    ? {
        rule: "realtime-publication",
        category: "realtime",
        message:
          "Postgres Changes only sends events for tables in the supabase_realtime publication, and RLS still decides who receives them.",
        docIds: ["realtime-pc", "rls"],
      }
    : null;

const edgeFunctions: Rule = (t) =>
  /FunctionsHttpError|FunctionsFetchError|FunctionsRelayError|WORKER_LIMIT|edge function/i.test(t)
    ? {
        rule: "edge-functions",
        category: "edge_functions",
        message:
          "Edge Function error. Check the function logs for the real exception; WORKER_LIMIT means memory or CPU time ran out.",
        docIds: ["functions"],
      }
    : null;

// Order matters: more specific rules first.
const RULES: Rule[] = [
  storageRls,
  rlsViolation,
  permissionDenied,
  seqScan,
  rlsAuthUidPerf,
  preparedStatements,
  tooManyConnections,
  statementTimeout,
  deadlock,
  jwt,
  singleRow,
  schemaCache,
  sequenceOutOfSync,
  missingRelation,
  realtime,
  edgeFunctions,
];

export function runRules(text: string): RuleHint[] {
  const hints: RuleHint[] = [];
  for (const rule of RULES) {
    const hint = rule(text);
    if (hint && !hints.some((h) => h.rule === hint.rule)) hints.push(hint);
  }
  return hints;
}

/** Baseline classifier used by the evals: the first matching rule wins. */
export function rulesOnlyCategory(text: string): Category {
  return runRules(text)[0]?.category ?? "other";
}
