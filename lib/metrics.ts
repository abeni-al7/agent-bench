export type ResultRow = {
  case_id: string;
  split: "train" | "test";
  expected: string;
  predicted: string | null;
  escalate_expected: boolean;
  escalate_predicted: boolean | null;
  correct: boolean;
  tool_calls: { tool: string; args: unknown }[];
  tokens: number;
  latency_ms: number;
  error: string | null;
};

export type Metrics = {
  n: number;
  accuracy: number;
  trainAccuracy: number;
  testAccuracy: number;
  escalationAccuracy: number;
  errors: number;
  avgToolCalls: number;
  avgTokens: number;
  p50LatencyMs: number;
  p90LatencyMs: number;
};

const pct = (n: number, d: number) => (d ? Math.round((1000 * n) / d) / 10 : 0);

function quantile(values: number[], q: number): number {
  if (!values.length) return 0;
  const s = [...values].sort((a, b) => a - b);
  return s[Math.min(s.length - 1, Math.floor(q * s.length))];
}

export function computeMetrics(rows: ResultRow[]): Metrics {
  const train = rows.filter((r) => r.split === "train");
  const test = rows.filter((r) => r.split === "test");
  const ok = rows.filter((r) => !r.error);
  return {
    n: rows.length,
    accuracy: pct(rows.filter((r) => r.correct).length, rows.length),
    trainAccuracy: pct(train.filter((r) => r.correct).length, train.length),
    testAccuracy: pct(test.filter((r) => r.correct).length, test.length),
    escalationAccuracy: pct(ok.filter((r) => r.escalate_predicted === r.escalate_expected).length, ok.length),
    errors: rows.length - ok.length,
    avgToolCalls: ok.length ? Math.round((10 * ok.reduce((a, r) => a + r.tool_calls.length, 0)) / ok.length) / 10 : 0,
    avgTokens: ok.length ? Math.round(ok.reduce((a, r) => a + r.tokens, 0) / ok.length) : 0,
    p50LatencyMs: quantile(ok.map((r) => r.latency_ms), 0.5),
    p90LatencyMs: quantile(ok.map((r) => r.latency_ms), 0.9),
  };
}
