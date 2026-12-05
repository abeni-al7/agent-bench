import Link from "next/link";
import { notFound } from "next/navigation";
import { getRun } from "@/lib/db";
import cases from "@/data/cases.json";

export const dynamic = "force-dynamic";

const titles = new Map(cases.map((c) => [c.id, c.title]));

export default async function RunPage({ params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id);
  if (!Number.isInteger(id)) notFound();
  const data = await getRun(id);
  if (!data) notFound();
  const { run, results } = data;
  const m = run.metrics;

  return (
    <>
      <h1>
        Run #{run.id}: {run.variant_id}
      </h1>
      <p className="lead">
        {run.model} · tools {run.tools ? "on" : "off"}
        {run.parent_run_id && (
          <>
            {" "}· improved from <Link href={`/runs/${run.parent_run_id}`}>#{run.parent_run_id}</Link>
          </>
        )}
      </p>

      <div className="grid2">
        <div className="panel">
          <div className="muted">Accuracy (all / train / test)</div>
          <div className="kpi">
            {m.accuracy}% <span className="muted" style={{ fontSize: 16 }}>/ {m.trainAccuracy}% / {m.testAccuracy}%</span>
          </div>
        </div>
        <div className="panel">
          <div className="muted">Escalation · tool calls · tokens · p50 / p90</div>
          <div className="kpi" style={{ fontSize: 20 }}>
            {m.escalationAccuracy}% · {m.avgToolCalls} · {m.avgTokens.toLocaleString("en-US")} ·{" "}
            {(m.p50LatencyMs / 1000).toFixed(1)}s / {(m.p90LatencyMs / 1000).toFixed(1)}s
          </div>
        </div>
      </div>

      <h2>Cases (mistakes first)</h2>
      <div className="panel" style={{ overflowX: "auto" }}>
        <table>
          <thead>
            <tr>
              <th>Case</th>
              <th>Split</th>
              <th>Expected</th>
              <th>Predicted</th>
              <th>Trace</th>
            </tr>
          </thead>
          <tbody>
            {results.map((r) => (
              <tr key={r.case_id}>
                <td>
                  <code>{r.case_id}</code>
                  <div className="muted" style={{ fontSize: 12 }}>{titles.get(r.case_id)}</div>
                </td>
                <td className="muted">{r.split}</td>
                <td>{r.expected}</td>
                <td className={r.correct ? "good" : "error"}>
                  {r.predicted ?? "error"}
                  {r.escalate_predicted !== r.escalate_expected && (
                    <div className="error" style={{ fontSize: 12 }}>escalate: {String(r.escalate_predicted)}</div>
                  )}
                </td>
                <td style={{ fontSize: 13 }}>
                  {r.tool_calls.length ? (
                    r.tool_calls.map((t, i) => (
                      <div key={i}>
                        <code>{t.tool}</code>
                      </div>
                    ))
                  ) : (
                    <span className="muted">no tools</span>
                  )}
                  {r.reason && <div className="muted">{r.reason}</div>}
                  {r.error && <div className="error">{r.error.slice(0, 160)}</div>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h2>Instructions</h2>
      <pre>{run.instructions}</pre>
    </>
  );
}
