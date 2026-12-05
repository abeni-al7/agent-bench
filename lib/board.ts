import { listMarks, listRuns, type Run } from "./db";
import type { Mark } from "./form";

/** Best first: held-out test accuracy, then fewer tokens. The same order picks the variant for "Try the agent". */
export function rank(runs: Run[]): Run[] {
  return [...runs].sort((a, b) => b.metrics.testAccuracy - a.metrics.testAccuracy || a.metrics.avgTokens - b.metrics.avgTokens);
}

export async function loadBoard(): Promise<{ runs: Run[]; marks: Map<number, Map<string, Mark>> }> {
  const runs = rank(await listRuns());
  const rows = await listMarks(runs.map((r) => r.id));
  const marks = new Map<number, Map<string, Mark>>();
  for (const r of rows) {
    const m = marks.get(r.run_id) ?? new Map<string, Mark>();
    m.set(r.case_id, {
      caseId: r.case_id,
      split: r.split,
      correct: r.correct,
      expected: r.expected,
      predicted: r.predicted,
      tools: (r.tool_calls ?? []).map((t) => t.tool),
    });
    marks.set(r.run_id, m);
  }
  return { runs, marks };
}
