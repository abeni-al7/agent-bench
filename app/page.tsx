import Link from "next/link";
import { listRuns, type Run } from "@/lib/db";
import Bar from "@/components/Bar";
import cases from "@/data/cases.json";

export const dynamic = "force-dynamic";

function Delta({ from, to }: { from: number; to: number }) {
  const d = Math.round((to - from) * 10) / 10;
  return <span className={d > 0 ? "delta-up" : d < 0 ? "delta-down" : "muted"}>{d > 0 ? `+${d}` : d} pts</span>;
}

export default async function Runs() {
  const runs = await listRuns();
  const byId = new Map(runs.map((r) => [r.id, r]));
  const rounds = runs.filter((r) => r.suggestion && r.parent_run_id && byId.has(r.parent_run_id));
  const train = cases.filter((c) => c.split === "train").length;

  return (
    <>
      <h1>Measure, explain, improve</h1>
      <p className="lead">
        A Mastra support-triage agent is run on {cases.length} labeled Postgres and Supabase tickets ({train} train,{" "}
        {cases.length - train} held-out test). Each variant changes one thing: the model, the tools, or the instructions.
        Every case is stored with its tool calls, so a failure can be traced. The last variant uses rules that Gemini
        wrote from the train failures only, and is scored on the test split it never saw.
      </p>

      {runs.length === 0 ? (
        <div className="panel muted">No completed runs yet. Run <code>npm run bench</code>.</div>
      ) : (
        <div className="panel" style={{ overflowX: "auto" }}>
          <table>
            <thead>
              <tr>
                <th>Run</th>
                <th>Variant</th>
                <th>Test acc.</th>
                <th>Train acc.</th>
                <th>Escalation</th>
                <th>Tool calls</th>
                <th>Tokens</th>
                <th>p50</th>
              </tr>
            </thead>
            <tbody>
              {runs.map((r: Run) => (
                <tr key={r.id}>
                  <td><Link href={`/runs/${r.id}`}>#{r.id}</Link></td>
                  <td>
                    <Link href={`/runs/${r.id}`}>{r.variant_id}</Link>
                    <div className="muted" style={{ fontSize: 12 }}>{r.model}</div>
                  </td>
                  <td><Bar value={r.metrics.testAccuracy} /></td>
                  <td><Bar value={r.metrics.trainAccuracy} /></td>
                  <td>{r.metrics.escalationAccuracy}%</td>
                  <td>{r.metrics.avgToolCalls}</td>
                  <td>{r.metrics.avgTokens.toLocaleString("en-US")}</td>
                  <td>{(r.metrics.p50LatencyMs / 1000).toFixed(1)}s</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {rounds.map((child) => {
        const parent = byId.get(child.parent_run_id!)!;
        return (
          <div key={child.id}>
            <h2>
              Suggestion round: <Link href={`/runs/${parent.id}`}>#{parent.id}</Link> to{" "}
              <Link href={`/runs/${child.id}`}>#{child.id}</Link>
            </h2>
            <div className="grid2">
              <div className="panel">
                <div className="muted">Held-out test accuracy</div>
                <div className="kpi">
                  {parent.metrics.testAccuracy}% to {child.metrics.testAccuracy}%
                </div>
                <Delta from={parent.metrics.testAccuracy} to={child.metrics.testAccuracy} />
              </div>
              <div className="panel">
                <div className="muted">Train accuracy (the cases the rules were learned from)</div>
                <div className="kpi">
                  {parent.metrics.trainAccuracy}% to {child.metrics.trainAccuracy}%
                </div>
                <Delta from={parent.metrics.trainAccuracy} to={child.metrics.trainAccuracy} />
              </div>
            </div>
            <div className="panel" style={{ marginTop: 14 }}>
              <h2 style={{ marginTop: 0 }}>Failure patterns found</h2>
              <ul className="hints">
                {child.suggestion!.failurePatterns.map((p, i) => <li key={i}>{p}</li>)}
              </ul>
              <h2>Rules added to the instructions</h2>
              <ul className="hints">
                {child.suggestion!.addedRules.map((p, i) => <li key={i}>{p}</li>)}
              </ul>
              <p className="muted" style={{ marginBottom: 0 }}>
                Learned from {child.suggestion!.basedOnFailures.length} train failures. Rules that quoted a ticket were dropped.
              </p>
            </div>
          </div>
        );
      })}

      <p className="muted">
        The dataset is small and hand-written, and the model is not fully deterministic, so treat a few points of
        difference as noise. The point is the loop: run, read traces, change one thing, measure on unseen cases.
      </p>
    </>
  );
}
