"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import KeyBox from "@/components/KeyBox";
import { useApiKey } from "@/lib/apiKey";
import { runInBrowser } from "@/lib/browserAgent";
import type { Metrics } from "@/lib/metrics";
import type { CaseRun, Variant } from "@/lib/variant";
import { fmtInt, fmtPct, fmtSec } from "@/lib/form";

const SAMPLES = [
  {
    id: "realtime",
    title: "Live updates stopped",
    body: "Our dashboard listens to postgres_changes on the orders table. Since yesterday no events arrive, but inserts work fine.",
  },
  {
    id: "storage",
    title: "Avatar upload fails",
    body: 'Uploading to the avatars bucket from the browser returns: new row violates row-level security policy. Signed-in users should be able to upload their own avatar.',
  },
  {
    id: "billing",
    title: "Charged twice in December",
    body: "Our card was charged twice for the Pro plan this month. Please refund the second charge.",
  },
  {
    id: "pooler",
    title: "prepared statement already exists",
    body: 'After moving to the pooler on port 6543 our Prisma app throws: prepared statement "s0" already exists.',
  },
];

type Run = { id: number; name: string; silks: string; metrics: Metrics };

export default function TryAgent({ variant, run }: { variant: Variant; run: Run }) {
  const key = useApiKey();
  const [title, setTitle] = useState(SAMPLES[0].title);
  const [body, setBody] = useState(SAMPLES[0].body);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<CaseRun | null>(null);
  const keyRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (key) setError(null);
  }, [key]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!key) {
      setError("Add your Gemini key below first. It stays in this browser.");
      keyRef.current?.focus();
      return;
    }
    if (title.trim().length < 3 || body.trim().length < 10) {
      setError("Add a title and a few words about the problem.");
      return;
    }
    setBusy(true);
    setError(null);
    setResult(null);
    const r = await runInBrowser(variant, key, title.trim(), body.trim());
    setBusy(false);
    if (r.error || !r.output) setError(r.error ?? "The model returned no answer. Try again.");
    else setResult(r);
  }

  return (
    <div className="trypage">
      <section>
        <h1>Try the best variant</h1>
        <p className="lead">
          This runs entry <Link href={`/runs/${run.id}`}>#{run.id}</Link> with the same instructions, tools, output schema
          and settings as the bench, in your browser, with your key.
        </p>

        <div className="sheet">
          <form id="ticket" className="stack" onSubmit={submit} aria-label="Ticket">
            <div>
              <span className="k" id="samples-label">
                Sample tickets
              </span>
              <div className="chips" role="group" aria-labelledby="samples-label">
                {SAMPLES.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    className="chip"
                    aria-pressed={title === s.title && body === s.body}
                    onClick={() => {
                      setTitle(s.title);
                      setBody(s.body);
                      setResult(null);
                    }}
                  >
                    {s.title}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label htmlFor="t">Title</label>
              <input id="t" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={140} />
            </div>
            <div>
              <label htmlFor="b">Ticket</label>
              <textarea id="b" value={body} onChange={(e) => setBody(e.target.value)} maxLength={4000} />
            </div>
          </form>
          <div className="row">
            <button type="submit" form="ticket" className="btn" disabled={busy}>
              {busy ? "Running…" : "Triage"}
            </button>
            {!key && !error && <span className="muted">Needs your Gemini key below.</span>}
          </div>
          {error && (
            <p className="miss" role="alert">
              {error}
            </p>
          )}
          <KeyBox inputRef={keyRef} />
        </div>
      </section>

      <aside className="side" aria-live="polite">
        <h2 className="tryname">
          <span className="silk" style={{ background: run.silks }} aria-hidden /> #{run.id} {run.name}
        </h2>
        <p className="muted small">
          {variant.model} · tools {variant.tools ? "on" : "off"} · bench: {fmtPct(run.metrics.testAccuracy)}% held-out test,{" "}
          {fmtInt(run.metrics.avgTokens)} tokens, {fmtSec(run.metrics.p50LatencyMs)} p50
        </p>

        <div className="result">
          {busy && <p className="muted">Running in your browser…</p>}
          {!busy && !result && <p className="muted">The answer appears here: a category, whether to escalate, the reason and the trace.</p>}
          {result && result.output && (
            <>
              <div className="verdict">
                <div>
                  <span className="k">Category</span>
                  <strong>{result.output.category}</strong>
                </div>
                <div>
                  <span className="k">Escalate</span>
                  <strong className={result.output.escalate ? "plate" : ""}>{result.output.escalate ? "Yes" : "No"}</strong>
                </div>
              </div>
              <span className="k">Reason</span>
              <p className="note">{result.output.reason}</p>
              <span className="k">Trace</span>
              {result.toolCalls.length ? (
                <pre className="instructions">
                  {result.toolCalls.map((t) => `${t.tool}(${JSON.stringify(t.args).slice(0, 160)})`).join("\n")}
                </pre>
              ) : (
                <p className="muted small">No tool calls. This variant answers from its instructions.</p>
              )}
              <p className="figs small">
                {result.steps} step{result.steps === 1 ? "" : "s"} · {fmtInt(result.tokens)} tokens · {fmtSec(result.latencyMs)}
              </p>
            </>
          )}
        </div>

        <details className="instr">
          <summary>Instructions this variant runs</summary>
          <pre className="instructions">{variant.instructions}</pre>
        </details>
        <p className="muted small">
          The bench runs with Mastra in Node. Mastra does not run in a browser, so this page uses the AI SDK that Mastra
          is built on, with the same definition.
        </p>
      </aside>
    </div>
  );
}
