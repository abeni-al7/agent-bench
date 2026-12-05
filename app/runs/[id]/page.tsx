import Link from "next/link";
import { notFound } from "next/navigation";
import Entry, { FigureHeads } from "@/components/Entry";
import { getRun } from "@/lib/db";
import { loadBoard } from "@/lib/board";
import { fmtSec, TITLES } from "@/lib/form";

export const dynamic = "force-dynamic";

export default async function RunPage({ params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id);
  if (!Number.isInteger(id)) notFound();
  const [data, board] = await Promise.all([getRun(id), loadBoard()]);
  if (!data) notFound();
  const { run, results } = data;
  const index = Math.max(0, board.runs.findIndex((r) => r.id === id));
  const m = run.metrics;
  const ordered = [...results].sort((a, b) => Number(a.correct) - Number(b.correct) || (a.split === b.split ? a.case_id.localeCompare(b.case_id) : a.split === "test" ? -1 : 1));

  return (
    <div className="runpage">
      <p className="crumb">
        <Link href="/">← All runs</Link>
      </p>
      <h1>
        Run #{run.id}: {run.variant_id}
      </h1>
      <p className="lead">
        {run.model} · temperature 0 · tools {run.tools ? "on (detectKnownErrors, searchDocs)" : "off"} · escalation{" "}
        {m.escalationAccuracy}% · p90 {fmtSec(m.p90LatencyMs)}
        {run.parent_run_id && (
          <>
            {" "}
            · improved from <Link href={`/runs/${run.parent_run_id}`}>#{run.parent_run_id}</Link>
          </>
        )}
      </p>

      <FigureHeads />
      <Entry run={run} marks={board.marks.get(run.id) ?? new Map()} best={index === 0 && board.runs[0]?.id === run.id} index={index} link={false} />

      <h2>Cases, mistakes first</h2>
      <div className="tablewrap">
        <table className="cases">
          <thead>
            <tr>
              <th scope="col">Case</th>
              <th scope="col">Split</th>
              <th scope="col">Expected</th>
              <th scope="col">Said</th>
              <th scope="col">Trace</th>
            </tr>
          </thead>
          <tbody>
            {ordered.map((r) => (
              <tr key={r.case_id} id={r.case_id} className={r.correct ? "" : "missrow"}>
                <td>
                  <code className="cid">{r.case_id}</code>
                  <div className="muted small">{TITLES.get(r.case_id)}</div>
                </td>
                <td data-label="Split">
                  <span className={`tag ${r.split}`}>{r.split}</span>
                  {!r.correct && <span className="tag misstag">Miss</span>}
                </td>
                <td data-label="Expected">{r.expected}</td>
                <td data-label="Said" className={r.correct ? "" : "miss"}>
                  {r.predicted ?? "error"}
                  {r.escalate_predicted !== r.escalate_expected && <div className="miss small">escalate: {String(r.escalate_predicted)}</div>}
                </td>
                <td data-label="Trace" className="trace">
                  {r.tool_calls.length > 0 && (
                    <div className="calls">
                      {r.tool_calls.map((t, i) => (
                        <code key={i}>{t.tool}</code>
                      ))}
                    </div>
                  )}
                  {r.reason && <p className="reason">{r.reason}</p>}
                  {r.error && <p className="miss small">{r.error.slice(0, 160)}</p>}
                  {!r.correct && (
                    <a className="back small" href={`#line-${run.id}`}>
                      Back to the running line
                    </a>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {run.suggestion && (
        <>
          <h2>What the analyst learned</h2>
          <ul className="rules plain">
            {run.suggestion.failurePatterns.map((p, i) => (
              <li key={i}>{p}</li>
            ))}
          </ul>
        </>
      )}

      <h2>Instructions</h2>
      <pre className="instructions">{run.instructions}</pre>
    </div>
  );
}
