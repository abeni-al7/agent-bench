import Link from "next/link";
import Entry, { FigureHeads } from "@/components/Entry";
import { loadBoard } from "@/lib/board";
import { fmtInt, fmtPct, TEST, TRAIN } from "@/lib/form";

export const dynamic = "force-dynamic";

function Delta({ from, to, unit }: { from: number; to: number; unit: string }) {
  const d = Math.round((to - from) * 10) / 10;
  return (
    <em className={d > 0 ? "up" : d < 0 ? "down" : ""}>
      {d > 0 ? "+" : ""}
      {d} {unit}
    </em>
  );
}

export default async function Board() {
  const { runs, marks } = await loadBoard();
  const byId = new Map(runs.map((r) => [r.id, r]));
  const rounds = runs.filter((r) => r.suggestion && r.parent_run_id && byId.has(r.parent_run_id));

  return (
    <div className="board">
      <section className="entries" aria-labelledby="board-title">
        <h1 id="board-title">
          {runs.length} variants, {TRAIN.length + TEST.length} tickets, one held-out judge
        </h1>
        <p className="lead">
          A Mastra agent triages Postgres and Supabase support tickets. Each variant changes one thing: the tools or the
          instructions. The {TEST.length} test tickets were never used to improve it, so the test figure is the one that
          counts. Every cell links to its trace.
        </p>
        {runs.length === 0 ? (
          <p className="empty">
            No completed runs yet. Run <code>npm run bench</code>.
          </p>
        ) : (
          <>
            <FigureHeads />
            {runs.map((r, i) => (
              <Entry key={r.id} run={r} marks={marks.get(r.id) ?? new Map()} best={i === 0} index={i} />
            ))}
            <p className="legend">
              <span className="key">
                <span className="cell ok" aria-hidden /> correct
              </span>
              <span className="key">
                <span className="cell miss" aria-hidden /> wrong category
              </span>
              <span>Gemini 3.5 Flash-Lite, temperature 0. The set is small and hand-written, so a few points are noise.</span>
            </p>
          </>
        )}
      </section>

      <aside className="side" aria-label="Improvement round and try the agent">
        {rounds.map((child) => {
          const parent = byId.get(child.parent_run_id!)!;
          const s = child.suggestion!;
          return (
            <section key={child.id} className="round">
              <h2>
                Improvement round <Link href={`/runs/${parent.id}`}>#{parent.id}</Link> →{" "}
                <Link href={`/runs/${child.id}`}>#{child.id}</Link>
              </h2>
              <p className="muted">
                {s.addedRules.length} rules learned from {s.basedOnFailures.length} train misses.
              </p>
              <div className="deltas">
                <div>
                  <span className="k">Held-out test</span>
                  <strong>
                    {fmtPct(parent.metrics.testAccuracy)} → {fmtPct(child.metrics.testAccuracy)}
                  </strong>
                  <Delta from={parent.metrics.testAccuracy} to={child.metrics.testAccuracy} unit="pts" />
                </div>
                <div>
                  <span className="k">Cost</span>
                  <strong>
                    {fmtInt(parent.metrics.avgTokens)} → {fmtInt(child.metrics.avgTokens)}
                  </strong>
                  <span className="muted">tokens / case</span>
                </div>
              </div>
              <span className="k">Rules added to the instructions</span>
              <ol className="rules">
                {s.addedRules.map((rule, i) => (
                  <li key={i}>{rule}</li>
                ))}
              </ol>
              <p className="muted small">
                The analyst agent saw only{" "}
                {s.basedOnFailures.map((f, i) => (
                  <span key={f}>
                    {i > 0 && " and "}
                    <Link href={`/runs/${parent.id}#${f}`} className="cid">
                      {f}
                    </Link>
                  </span>
                ))}
                . Rules that quoted a ticket were dropped.
              </p>
            </section>
          );
        })}
        <section className="trybox">
          <h2>Try the best variant</h2>
          <p>Run #{runs[0]?.id} on your own ticket. You bring a free Gemini key; it goes from your browser to Google only.</p>
          <Link href="/try" className="btn">
            Try the agent
          </Link>
        </section>
      </aside>
    </div>
  );
}
