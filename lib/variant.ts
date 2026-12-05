import { z } from "zod";
import { CATEGORIES } from "./rules.ts";

// Shared by the Mastra bench (Node) and the browser runner, so both run the same variant definition.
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

export const TOOL_NOTE =
  "Tools: call detect-known-errors first with the full message. Use search-docs only if you are unsure which product area is involved.";

export function instructionsFor(v: Pick<Variant, "tools" | "instructions">): string {
  return v.tools ? `${v.instructions}\n${TOOL_NOTE}` : v.instructions;
}

export const MAX_STEPS = 4;

export type ToolCall = { tool: string; args: unknown };

export type CaseRun = {
  output: TriageOutput | null;
  toolCalls: ToolCall[];
  steps: number;
  tokens: number;
  latencyMs: number;
  error?: string;
};
