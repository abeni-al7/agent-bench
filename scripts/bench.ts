// Benchmarks agent variants on data/cases.json, stores every case result in Postgres,
// then runs one "suggest and roll out" round: learn rules from the TRAIN failures of the baseline with the most
// mistakes, run the improved variant, and compare on the held-out TEST split.
//
// Usage: npm run bench            (all baseline variants + one suggestion round)
//        npm run bench -- --only flash-lite+tools
//        npm run bench -- --improve 3      (suggestion round on a stored run)
import { readFileSync } from "node:fs";
import { BASE_INSTRUCTIONS, buildAgent, runCase, type Variant } from "../lib/agent.ts";
import { createRun, getRun, saveMetrics, saveResult } from "../lib/db.ts";
import { computeMetrics, type ResultRow } from "../lib/metrics.ts";
import { applySuggestion, suggestRules, type Failure } from "../lib/suggest.ts";

type Case = { id: string; title: string; body: string; expected: string; escalate: boolean; split: "train" | "test" };
const cases: Case[] = JSON.parse(readFileSync(new URL("../data/cases.json", import.meta.url), "utf8"));

const BASELINES: Variant[] = [
  { id: "flash-lite", model: "gemini-3.5-flash-lite", tools: false, instructions: BASE_INSTRUCTIONS },
  { id: "flash-lite+tools", model: "gemini-3.5-flash-lite", tools: true, instructions: BASE_INSTRUCTIONS },
  // gemini-3.5-flash is not a baseline: its free tier allows only 20 requests a day, less than one full run.
];

async function pool<T, R>(items: T[], size: number, fn: (t: T) => Promise<R>): Promise<R[]> {
  const out: R[] = new Array(items.length);
  let next = 0;
  await Promise.all(
    Array.from({ length: size }, async () => {
      while (next < items.length) {
        const i = next++;
        out[i] = await fn(items[i]);
      }
    }),
  );
  return out;
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const isQuota = (e?: string) => !!e && /quota|429|RESOURCE_EXHAUSTED|rate limit/i.test(e);

// Free-tier Gemini allows about 15 requests per minute, and one case can take 2-3 calls.
// Run cases one by one, keep about 5 s per model call, and back off on 429.
async function runPaced(agent: ReturnType<typeof buildAgent>, title: string, body: string) {
  for (let attempt = 0; ; attempt++) {
    const r = await runCase(agent, title, body);
    if (isQuota(r.error) && attempt < 5) {
      process.stdout.write("  (rate limited, waiting 35s)\n");
      await sleep(35_000);
      continue;
    }
    await sleep(Math.max(0, Math.max(r.steps, 1) * 5_000 - r.latencyMs));
    return r;
  }
}

async function runVariant(v: Variant, parentRunId: number | null, suggestion: Parameters<typeof createRun>[0]["suggestion"]) {
  const runId = await createRun({ variantId: v.id, parentRunId, model: v.model, tools: v.tools, instructions: v.instructions, suggestion });
  const agent = buildAgent(v);
  const rows = await pool(cases, 1, async (c) => {
    const r = await runPaced(agent, c.title, c.body);
    const row: ResultRow & { reason: string | null; steps: number } = {
      case_id: c.id,
      split: c.split,
      expected: c.expected,
      predicted: r.output?.category ?? null,
      escalate_expected: c.escalate,
      escalate_predicted: r.output?.escalate ?? null,
      correct: r.output?.category === c.expected,
      reason: r.output?.reason ?? null,
      tool_calls: r.toolCalls,
      steps: r.steps,
      tokens: r.tokens,
      latency_ms: r.latencyMs,
      error: r.error ?? null,
    };
    await saveResult(runId, row);
    return row;
  });
  const metrics = computeMetrics(rows);
  await saveMetrics(runId, metrics);
  console.log(
    `run #${runId} ${v.id.padEnd(28)} acc=${metrics.accuracy}% train=${metrics.trainAccuracy}% test=${metrics.testAccuracy}% esc=${metrics.escalationAccuracy}% tools=${metrics.avgToolCalls} tok=${metrics.avgTokens} p50=${metrics.p50LatencyMs}ms err=${metrics.errors}`,
  );
  return { runId, rows, metrics };
}

const arg = (name: string) => (process.argv.includes(name) ? process.argv[process.argv.indexOf(name) + 1] : null);
const ANALYST_MODEL = "gemini-3.5-flash-lite";

// Suggestion round: learn rules from the TRAIN failures of a run, then run the improved variant on all cases.
async function improve(runId: number, rows: { case_id: string; split: string; correct: boolean; error: string | null; predicted: string | null; reason: string | null; tool_calls: { tool: string; args: unknown }[] }[], v: Variant) {
  const failures: Failure[] = rows
    .filter((r) => r.split === "train" && !r.correct && !r.error)
    .map((r) => {
      const c = cases.find((x) => x.id === r.case_id)!;
      return { caseId: c.id, title: c.title, body: c.body, expected: c.expected, predicted: r.predicted, reason: r.reason, toolCalls: r.tool_calls };
    });
  if (failures.length === 0) return console.log(`run #${runId}: no train failures to learn from`);
  const suggestion = await suggestRules(v.instructions, failures, ANALYST_MODEL);
  console.log("suggested rules:\n" + suggestion.addedRules.map((r) => `  - ${r}`).join("\n"));
  const improved: Variant = { ...v, id: `${v.id}+suggested`, instructions: applySuggestion(v.instructions, suggestion), parentId: v.id };
  await runVariant(improved, runId, suggestion);
}

const improveId = arg("--improve");
if (improveId) {
  const stored = await getRun(Number(improveId));
  if (!stored) throw new Error(`run ${improveId} not found`);
  const { run, results } = stored;
  await improve(run.id, results, { id: run.variant_id, model: run.model, tools: run.tools, instructions: run.instructions });
} else {
  const only = arg("--only");
  const results: ({ v: Variant } & Awaited<ReturnType<typeof runVariant>>)[] = [];
  for (const v of BASELINES.filter((b) => !only || b.id === only)) results.push({ v, ...(await runVariant(v, null, null)) });
  // Improve the baseline with the most clean train failures: that is where better instructions can help.
  const trainFails = (r: (typeof results)[number]) => r.rows.filter((x) => x.split === "train" && !x.correct && !x.error).length;
  const target = [...results].sort((a, b) => trainFails(b) - trainFails(a))[0];
  if (target) await improve(target.runId, target.rows, target.v);
}
