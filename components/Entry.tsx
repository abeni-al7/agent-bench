import Link from "next/link";
import type { Run } from "@/lib/db";
import { fmtInt, fmtPct, fmtSec, silks, tripNotes, variantName, variantNote, type Mark } from "@/lib/form";
import RunningLine from "./RunningLine";

export function Figures({ run, best }: { run: Run; best: boolean }) {
  const m = run.metrics;
  return (
    <>
      <div className={`fig test ${best ? "best" : ""}`} aria-label={`Held-out test accuracy ${fmtPct(m.testAccuracy)} percent`}>
        {fmtPct(m.testAccuracy)}
      </div>
      <div className="fig">{fmtPct(m.trainAccuracy)}</div>
      <div className="fig">{m.avgToolCalls}</div>
      <div className="fig">{fmtInt(m.avgTokens)}</div>
      <div className="fig">{fmtSec(m.p50LatencyMs)}</div>
    </>
  );
}

export function FigureHeads() {
  return (
    <div className="entry-grid heads" aria-hidden>
      <span />
      <span className="k">Entry</span>
      <span className="k r">Test %</span>
      <span className="k r">Train %</span>
      <span className="k r">Tools / case</span>
      <span className="k r">Tokens / case</span>
      <span className="k r">p50</span>
    </div>
  );
}

export default function Entry({ run, marks, best, index, link = true }: { run: Run; marks: Map<string, Mark>; best: boolean; index: number; link?: boolean }) {
  const notes = tripNotes([...marks.values()]);
  const name = (
    <>
      <span className="num">#{run.id}</span> {variantName(run)}
    </>
  );
  return (
    <article className="entry" aria-labelledby={`entry-${run.id}`}>
      <div className="entry-grid">
        <span className="silk" style={{ background: silks(run.variant_id, index) }} aria-hidden />
        <h3 className="name" id={`entry-${run.id}`}>
          {link ? <Link href={`/runs/${run.id}`}>{name}</Link> : name}
          <span className="sub">{variantNote(run)}</span>
        </h3>
        <Figures run={run} best={best} />
      </div>
      <div className="entry-body">
        <RunningLine marks={marks} runId={run.id} />
        {notes.length === 0 ? (
          <p className="note">Clean run: every case correct, escalation {run.metrics.escalationAccuracy}%.</p>
        ) : (
          <ul className="notes">
            {notes.map((n) => (
              <li key={n.caseId} className="note">
                <span className={`tag ${n.split}`}>{n.split}</span>{" "}
                <Link href={`/runs/${run.id}#${n.caseId}`} className="cid">
                  {n.caseId}
                </Link>{" "}
                {n.text}
              </li>
            ))}
          </ul>
        )}
      </div>
    </article>
  );
}
