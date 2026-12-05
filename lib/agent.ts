import { Agent } from "@mastra/core/agent";
import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { z } from "zod";
import { CATEGORIES } from "./rules.ts";
import { detectKnownErrors, searchDocs } from "./tools.ts";

export type Variant = {
  id: string;
  model: string;
  tools: boolean;
  instructions: string;
  parentId?: string;
};

export const TriageOutput = z.object({
  category: z.enum(CATEGORIES),
  escalate: z.boolean().describe("true only when the platform team must act: outage, billing or account changes"),
  reason: z.string().describe("One sentence: the evidence for the category"),
});
export type TriageOutput = z.infer<typeof TriageOutput>;

export const BASE_INSTRUCTIONS = `You triage support tickets for a hosted Postgres platform (Postgres, Auth, Storage, Realtime, Edge Functions, PostgREST API).
Pick the single category that names where the fix lives:
- rls_permissions: Row Level Security policies or GRANTs block or hide data
- auth: sign-in, sessions, JWTs, OAuth, magic links, auth hooks
- performance: slow queries, indexes, timeouts, locks
- connections_pooling: connection limits, pooler modes, network reachability of the database
- schema_migrations: tables or migrations missing or out of sync, data import issues
- api_postgrest: PostgREST/API errors, rpc, schema cache, .single()
- storage, realtime, edge_functions: problems inside those products
- billing_account: invoices, charges, plans, paused projects, account changes
- platform_incident: platform outage or degradation the customer did not cause
- other: none of the above
Set escalate to true only when the platform team must act (incident, billing or account change). Customer code and configuration problems are not escalated.`;

let provider: ReturnType<typeof createGoogleGenerativeAI> | null = null;
function google() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error("GEMINI_API_KEY is not set");
  provider ??= createGoogleGenerativeAI({ apiKey });
  return provider;
}

export function buildAgent(v: Variant): Agent {
  return new Agent({
    id: `triage-${v.id}`,
    name: `Triage ${v.id}`,
    instructions: v.tools
      ? `${v.instructions}\nTools: call detect-known-errors first with the full message. Use search-docs only if you are unsure which product area is involved.`
      : v.instructions,
    model: google()(v.model),
    tools: v.tools ? { detectKnownErrors, searchDocs } : {},
  });
}

export type ToolCall = { tool: string; args: unknown };

export type CaseRun = {
  output: TriageOutput | null;
  toolCalls: ToolCall[];
  steps: number;
  tokens: number;
  latencyMs: number;
  error?: string;
};

export async function runCase(agent: Agent, title: string, body: string): Promise<CaseRun> {
  const started = Date.now();
  try {
    const res = await agent.generate(`Title: ${title}\n\n${body}`, {
      structuredOutput: { schema: TriageOutput },
      maxSteps: 4,
      modelSettings: { temperature: 0 },
    });
    const steps = res.steps ?? [];
    const toolCalls: ToolCall[] = steps.flatMap((s) =>
      (s.toolCalls ?? []).map((c) => {
        const call = ((c as { payload?: unknown }).payload ?? c) as { toolName: string; args: unknown };
        return { tool: call.toolName, args: call.args };
      }),
    );
    return {
      output: (res.object as TriageOutput) ?? null,
      toolCalls,
      steps: steps.length,
      tokens: res.totalUsage?.totalTokens ?? res.usage?.totalTokens ?? 0,
      latencyMs: Date.now() - started,
    };
  } catch (err) {
    return { output: null, toolCalls: [], steps: 0, tokens: 0, latencyMs: Date.now() - started, error: String(err).slice(0, 500) };
  }
}
