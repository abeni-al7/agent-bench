import { neon } from "@neondatabase/serverless";
import type { Metrics, ResultRow } from "./metrics.ts";

export type Run = {
  id: number;
  created_at: string;
  variant_id: string;
  parent_run_id: number | null;
  model: string;
  tools: boolean;
  instructions: string;
  suggestion: Suggestion | null;
  metrics: Metrics;
};

export type Suggestion = {
  failurePatterns: string[];
  addedRules: string[];
  basedOnFailures: string[];
};

export type StoredResult = ResultRow & { run_id: number; reason: string | null; steps: number };

function sql() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set");
  return neon(url);
}

export async function createRun(r: {
  variantId: string;
  parentRunId: number | null;
  model: string;
  tools: boolean;
  instructions: string;
  suggestion: Suggestion | null;
}): Promise<number> {
  const rows = await sql()`
    INSERT INTO runs (variant_id, parent_run_id, model, tools, instructions, suggestion)
    VALUES (${r.variantId}, ${r.parentRunId}, ${r.model}, ${r.tools}, ${r.instructions},
            ${r.suggestion ? JSON.stringify(r.suggestion) : null})
    RETURNING id`;
  return Number(rows[0].id);
}

export async function saveResult(runId: number, r: ResultRow & { reason: string | null; steps: number }) {
  await sql()`
    INSERT INTO results (run_id, case_id, split, expected, predicted, escalate_expected, escalate_predicted,
                         correct, reason, tool_calls, steps, tokens, latency_ms, error)
    VALUES (${runId}, ${r.case_id}, ${r.split}, ${r.expected}, ${r.predicted}, ${r.escalate_expected},
            ${r.escalate_predicted}, ${r.correct}, ${r.reason}, ${JSON.stringify(r.tool_calls)}, ${r.steps},
            ${r.tokens}, ${r.latency_ms}, ${r.error})`;
}

export async function saveMetrics(runId: number, m: Metrics) {
  await sql()`UPDATE runs SET metrics = ${JSON.stringify(m)} WHERE id = ${runId}`;
}

export async function listRuns(): Promise<Run[]> {
  const rows = await sql()`SELECT id::int AS id, created_at, variant_id, parent_run_id::int AS parent_run_id, model, tools,
                                  instructions, suggestion, metrics
                           FROM runs WHERE metrics <> '{}' AND (metrics->>'errors')::int = 0 ORDER BY id`;
  return rows as Run[];
}

export async function getRun(id: number): Promise<{ run: Run; results: StoredResult[] } | null> {
  const q = sql();
  const runs = await q`SELECT id::int AS id, created_at, variant_id, parent_run_id::int AS parent_run_id, model, tools,
                              instructions, suggestion, metrics FROM runs WHERE id = ${id}`;
  if (!runs[0]) return null;
  const results = await q`SELECT run_id::int AS run_id, * FROM results WHERE run_id = ${id} ORDER BY correct, split, case_id`;
  return { run: runs[0] as Run, results: results as StoredResult[] };
}

export type CaseMark = { run_id: number; case_id: string; split: "train" | "test"; correct: boolean; predicted: string | null; expected: string; tool_calls: { tool: string }[] };

/** Per-case outcomes for several runs, for the running lines on the board. */
export async function listMarks(runIds: number[]): Promise<CaseMark[]> {
  if (!runIds.length) return [];
  const rows = await sql()`SELECT run_id::int AS run_id, case_id, split, correct, predicted, expected, tool_calls
                           FROM results WHERE run_id = ANY(${runIds})`;
  return rows as CaseMark[];
}
