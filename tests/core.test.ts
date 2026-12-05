import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { computeMetrics, type ResultRow } from "../lib/metrics.ts";
import { detectKnownErrors, searchDocs } from "../lib/tools.ts";
import { detect, search } from "../lib/toolCore.ts";
import { CATEGORIES } from "../lib/rules.ts";

const row = (p: Partial<ResultRow>): ResultRow => ({
  case_id: "x",
  split: "train",
  expected: "auth",
  predicted: "auth",
  escalate_expected: false,
  escalate_predicted: false,
  correct: true,
  tool_calls: [],
  tokens: 100,
  latency_ms: 1000,
  error: null,
  ...p,
});

test("metrics split train and test and ignore errors for averages", () => {
  const m = computeMetrics([
    row({ split: "train", correct: true, tool_calls: [{ tool: "a", args: {} }], tokens: 200 }),
    row({ split: "train", correct: false, predicted: "storage" }),
    row({ split: "test", correct: true }),
    row({ split: "test", correct: false, predicted: null, escalate_predicted: null, error: "429", tokens: 0 }),
  ]);
  assert.equal(m.accuracy, 50);
  assert.equal(m.trainAccuracy, 50);
  assert.equal(m.testAccuracy, 50);
  assert.equal(m.errors, 1);
  assert.equal(m.escalationAccuracy, 100);
  assert.equal(m.avgToolCalls, 0.3);
  assert.equal(m.avgTokens, 133);
});

test("detect-known-errors tool returns rule matches", async () => {
  const out = (await detectKnownErrors.execute!({ message: 'new row violates row-level security policy for table "posts"' }, {} as never)) as {
    matches: { rule: string }[];
  };
  assert.deepEqual(out.matches.map((m) => m.rule), ["rls-violation"]);
});

test("search-docs tool ranks by keyword overlap", async () => {
  const out = (await searchDocs.execute!({ query: "pooler ipv6 connection" }, {} as never)) as { results: { id: string }[] };
  assert.equal(out.results[0].id, "connecting");
});

test("dataset is balanced across splits and uses known categories", () => {
  const cases = JSON.parse(readFileSync(new URL("../data/cases.json", import.meta.url), "utf8")) as { id: string; expected: string; split: string }[];
  assert.equal(new Set(cases.map((c) => c.id)).size, cases.length);
  assert.ok(cases.every((c) => (CATEGORIES as readonly string[]).includes(c.expected)));
  const train = cases.filter((c) => c.split === "train").length;
  assert.ok(Math.abs(train - (cases.length - train)) <= 1);
});

test("browser and Mastra tools share the same logic", async () => {
  const msg = 'new row violates row-level security policy for table "posts"';
  const viaMastra = await detectKnownErrors.execute!({ message: msg }, {} as never);
  assert.deepEqual(viaMastra, detect(msg));
  assert.deepEqual(await searchDocs.execute!({ query: "pooler ipv6" }, {} as never), search("pooler ipv6"));
});
