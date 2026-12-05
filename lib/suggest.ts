import { Agent } from "@mastra/core/agent";
import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { z } from "zod";
import type { Suggestion } from "./db.ts";

export type Failure = {
  caseId: string;
  title: string;
  body: string;
  expected: string;
  predicted: string | null;
  reason: string | null;
  toolCalls: { tool: string; args: unknown }[];
};

const SuggestionSchema = z.object({
  failurePatterns: z.array(z.string()).max(6).describe("Patterns behind the mistakes, in general terms"),
  addedRules: z
    .array(z.string())
    .min(1)
    .max(6)
    .describe("New general rules to append to the instructions. Each rule must apply to many future tickets."),
});

const ANALYST = `You improve the instructions of a support-ticket triage agent.
You get the current instructions and the tickets it got wrong (expected vs predicted category, its reason, and tool calls).
Find the general patterns behind the mistakes and write a few short rules that fix them.
Rules must be general: never quote a ticket, never name a specific customer, table, function or error string from the examples.
A rule should help on unseen tickets of the same kind. Prefer rules about which category owns a kind of problem.`;

/**
 * Asks Gemini for instruction changes based only on train-split failures, then drops any rule that
 * leaks a ticket title. The test split is never shown to this step, so test accuracy stays honest.
 */
export async function suggestRules(currentInstructions: string, failures: Failure[], model = "gemini-3.5-flash-lite"): Promise<Suggestion> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error("GEMINI_API_KEY is not set");
  const analyst = new Agent({
    id: "instruction-analyst",
    name: "Instruction analyst",
    instructions: ANALYST,
    model: createGoogleGenerativeAI({ apiKey })(model),
  });

  const prompt = [
    `Current instructions:\n${currentInstructions}`,
    `Mistakes (${failures.length}):`,
    ...failures.map(
      (f, i) =>
        `#${i + 1}\nTicket: ${f.title}\n${f.body}\nExpected: ${f.expected}\nPredicted: ${f.predicted ?? "error"}\nAgent reason: ${f.reason ?? "-"}\nTool calls: ${f.toolCalls.map((t) => t.tool).join(", ") || "none"}`,
    ),
  ].join("\n\n");

  const res = await analyst.generate(prompt, { structuredOutput: { schema: SuggestionSchema }, modelSettings: { temperature: 0.2 } });
  const out = res.object as z.infer<typeof SuggestionSchema>;
  const titles = failures.map((f) => f.title.toLowerCase());
  const addedRules = out.addedRules.filter((r) => !titles.some((t) => r.toLowerCase().includes(t)));
  return { failurePatterns: out.failurePatterns, addedRules, basedOnFailures: failures.map((f) => f.caseId) };
}

export function applySuggestion(instructions: string, s: Suggestion): string {
  return `${instructions}\nExtra rules learned from past mistakes:\n${s.addedRules.map((r) => `- ${r}`).join("\n")}`;
}
