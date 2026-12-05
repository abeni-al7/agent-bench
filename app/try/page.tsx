"use client";

import Link from "next/link";
import { useState } from "react";

type Result = {
  variant: { runId: number; id: string; model: string; testAccuracy: number };
  output: { category: string; escalate: boolean; reason: string };
  toolCalls: { tool: string; args: unknown }[];
  tokens: number;
  latencyMs: number;
};

export default function Try() {
  const [title, setTitle] = useState("Live updates stopped");
  const [body, setBody] = useState(
    "Our dashboard listens to postgres_changes on the orders table. Since yesterday no events arrive, but inserts work fine.",
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<Result | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setResult(null);
    try {
      const res = await fetch("/api/triage", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ title, body }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Request failed");
      setResult(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Request failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <h1>Try the agent</h1>
      <p className="lead">This runs the variant with the best held-out test accuracy. The trace shows which tools it called.</p>
      <form className="panel stack" onSubmit={submit}>
        <div>
          <label htmlFor="t">Title</label>
          <input id="t" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={140} />
        </div>
        <div>
          <label htmlFor="b">Ticket</label>
          <textarea id="b" value={body} onChange={(e) => setBody(e.target.value)} maxLength={4000} />
        </div>
        <div className="row">
          <button type="submit" disabled={busy}>{busy ? "Running…" : "Triage"}</button>
          {error && <span className="error">{error}</span>}
        </div>
      </form>

      {result && (
        <div className="panel stack" style={{ marginTop: 18 }}>
          <div className="row">
            <span className="badge">{result.output.category.replace(/_/g, " ")}</span>
            {result.output.escalate && <span className="badge sev-high">escalate</span>}
            <span className="muted" style={{ fontSize: 12 }}>
              variant <Link href={`/runs/${result.variant.runId}`}>{result.variant.id}</Link> ({result.variant.testAccuracy}% test) ·{" "}
              {result.tokens.toLocaleString("en-US")} tokens · {(result.latencyMs / 1000).toFixed(1)}s
            </span>
          </div>
          <p style={{ margin: 0 }}>{result.output.reason}</p>
          <div>
            <label>Trace</label>
            {result.toolCalls.length ? (
              <pre>{result.toolCalls.map((t) => `${t.tool}(${JSON.stringify(t.args).slice(0, 200)})`).join("\n")}</pre>
            ) : (
              <p className="muted" style={{ margin: 0 }}>No tool calls.</p>
            )}
          </div>
        </div>
      )}
    </>
  );
}
