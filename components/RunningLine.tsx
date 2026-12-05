import Link from "next/link";
import { TEST, TITLES, TRAIN, type Mark } from "@/lib/form";

function Half({ cases, marks, runId, label }: { cases: { id: string }[]; marks: Map<string, Mark>; runId: number; label: string }) {
  const right = cases.filter((c) => marks.get(c.id)?.correct).length;
  return (
    <div className="half">
      <ol className="cells" aria-label={`${label}: ${right} of ${cases.length} correct`}>
        {cases.map((c) => {
          const m = marks.get(c.id);
          const state = !m ? "none" : m.correct ? "ok" : "miss";
          return (
            <li key={c.id}>
              <Link
                href={`/runs/${runId}#${c.id}`}
                className={`cell ${state}`}
                title={`${c.id}: ${TITLES.get(c.id)}${m && !m.correct ? ` (said ${m.predicted ?? "nothing"})` : ""}`}
                aria-label={`${c.id}, ${state === "ok" ? "correct" : state === "miss" ? `wrong, said ${m?.predicted ?? "nothing"}` : "no result"}`}
              />
            </li>
          );
        })}
      </ol>
      <div className="halfhead">
        <span>{label}</span>
        <span>
          {right}/{cases.length}
        </span>
      </div>
    </div>
  );
}

/** 15 train cells on the left, 15 held-out test cells on the right; the same case is in the same cell on every run. */
export default function RunningLine({ marks, runId }: { marks: Map<string, Mark>; runId: number }) {
  return (
    <div className="line" id={`line-${runId}`}>
      <Half cases={TRAIN} marks={marks} runId={runId} label="Train" />
      <Half cases={TEST} marks={marks} runId={runId} label="Held-out test" />
    </div>
  );
}
