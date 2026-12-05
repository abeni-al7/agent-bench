import { Agent } from "@mastra/core/agent";
import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { detectKnownErrors, searchDocs } from "./tools.ts";
import { instructionsFor, MAX_STEPS, TriageOutput, type CaseRun, type ToolCall, type Variant } from "./variant.ts";

export { BASE_INSTRUCTIONS, TriageOutput, type CaseRun, type ToolCall, type Variant } from "./variant.ts";

/**
 * Build the agent for a variant. In the browser the visitor passes their own key, so the model call goes
 * from their browser straight to Google; the bench scripts pass nothing and use GEMINI_API_KEY locally.
 */
function google(apiKey?: string) {
  const key = apiKey ?? (typeof process !== "undefined" ? process.env.GEMINI_API_KEY : undefined);
  if (!key) throw new Error("A Gemini API key is required");
  return createGoogleGenerativeAI({ apiKey: key });
}

export function buildAgent(v: Variant, apiKey?: string): Agent {
  return new Agent({
    id: `triage-${v.id}`,
    name: `Triage ${v.id}`,
    instructions: instructionsFor(v),
    model: google(apiKey)(v.model),
    tools: v.tools ? { detectKnownErrors, searchDocs } : {},
  });
}

export async function runCase(agent: Agent, title: string, body: string): Promise<CaseRun> {
  const started = Date.now();
  try {
    const res = await agent.generate(`Title: ${title}\n\n${body}`, {
      structuredOutput: { schema: TriageOutput },
      maxSteps: MAX_STEPS,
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
