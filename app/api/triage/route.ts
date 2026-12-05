import { NextResponse } from "next/server";
import { z } from "zod";
import { buildAgent, runCase } from "@/lib/agent";
import { listRuns } from "@/lib/db";

export const runtime = "nodejs";
export const maxDuration = 60;

const Input = z.object({ title: z.string().trim().min(3).max(140), body: z.string().trim().min(10).max(4000) });

// The demo runs on a free-tier Gemini key, so keep traffic low: per-IP and global per-minute caps.
const hits = new Map<string, number[]>();
let global: number[] = [];
function limited(ip: string): boolean {
  const now = Date.now();
  global = global.filter((t) => now - t < 60_000);
  const mine = (hits.get(ip) ?? []).filter((t) => now - t < 60_000);
  if (mine.length >= 3 || global.length >= 5) return true;
  mine.push(now);
  global.push(now);
  hits.set(ip, mine);
  return false;
}

export async function POST(req: Request) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0].trim() || "local";
  if (limited(ip)) return NextResponse.json({ error: "Busy right now. Please try again in a minute." }, { status: 429 });
  const parsed = Input.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Title (3-140 chars) and message (10-4000 chars) are required." }, { status: 400 });

  // Serve the variant with the best held-out test accuracy; break ties with fewer tokens.
  const runs = await listRuns();
  const best = [...runs].sort((a, b) => b.metrics.testAccuracy - a.metrics.testAccuracy || a.metrics.avgTokens - b.metrics.avgTokens)[0];
  if (!best) return NextResponse.json({ error: "No benchmarked variant yet." }, { status: 503 });

  const agent = buildAgent({ id: best.variant_id, model: best.model, tools: best.tools, instructions: best.instructions });
  const result = await runCase(agent, parsed.data.title, parsed.data.body);
  if (result.error) {
    console.error("agent failed", result.error);
    const quota = /quota|429/i.test(result.error);
    return NextResponse.json({ error: quota ? "The model quota is used up for this minute. Please retry soon." : "The agent failed. Please retry." }, { status: quota ? 429 : 502 });
  }
  return NextResponse.json({ variant: { runId: best.id, id: best.variant_id, model: best.model, testAccuracy: best.metrics.testAccuracy }, ...result });
}
