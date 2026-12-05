import { generateText, isStepCount, Output, tool } from "ai";
import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { z } from "zod";
import { detect, DETECT_DESCRIPTION, search, SEARCH_DESCRIPTION } from "./toolCore.ts";
import { instructionsFor, MAX_STEPS, TriageOutput, type CaseRun, type ToolCall, type Variant } from "./variant.ts";

/**
 * Runs a benchmarked variant in the visitor's browser with their own Gemini key.
 * Mastra needs Node (async_hooks, child_process), so the browser uses the AI SDK that Mastra is built on,
 * with the same instructions, tools, output schema, step limit and temperature as the bench.
 * The key goes from this browser straight to generativelanguage.googleapis.com.
 */
export async function runInBrowser(v: Variant, apiKey: string, title: string, body: string): Promise<CaseRun> {
  const started = Date.now();
  const google = createGoogleGenerativeAI({ apiKey });
  const tools = v.tools
    ? {
        detectKnownErrors: tool({
          description: DETECT_DESCRIPTION,
          inputSchema: z.object({ message: z.string().describe("The full customer message, including any error text") }),
          execute: async ({ message }) => detect(message),
        }),
        searchDocs: tool({
          description: SEARCH_DESCRIPTION,
          inputSchema: z.object({ query: z.string().describe("A few keywords, e.g. 'pooler ipv6 connection'") }),
          execute: async ({ query }) => search(query),
        }),
      }
    : undefined;
  try {
    const res = await generateText({
      model: google(v.model),
      system: instructionsFor(v),
      prompt: `Title: ${title}\n\n${body}`,
      tools,
      output: Output.object({ schema: TriageOutput }),
      stopWhen: isStepCount(MAX_STEPS),
      temperature: 0,
      maxRetries: 1,
    });
    const toolCalls: ToolCall[] = res.steps.flatMap((s) => s.toolCalls.map((c) => ({ tool: c.toolName, args: c.input })));
    return {
      output: res.output,
      toolCalls,
      steps: res.steps.length,
      tokens: res.usage?.totalTokens ?? 0,
      latencyMs: Date.now() - started,
    };
  } catch (err) {
    return { output: null, toolCalls: [], steps: 0, tokens: 0, latencyMs: Date.now() - started, error: explainError(err) };
  }
}

/** A short message for the visitor. Never includes the key. */
export function explainError(err: unknown): string {
  const text = String((err as { message?: string })?.message ?? err);
  if (/API key not valid|API_KEY_INVALID|PERMISSION_DENIED|401|403/i.test(text)) return "Google did not accept this key. Check it in Google AI Studio.";
  if (/quota|429|RESOURCE_EXHAUSTED/i.test(text)) return "Your key hit its Gemini rate limit. Wait a minute and try again.";
  if (/fetch|network/i.test(text)) return "Could not reach Google. Check your connection.";
  return "The model call failed. Try again.";
}
