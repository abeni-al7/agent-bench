import { createTool } from "@mastra/core/tools";
import { z } from "zod";
import { detect, DETECT_DESCRIPTION, search, SEARCH_DESCRIPTION } from "./toolCore.ts";

export const detectKnownErrors = createTool({
  id: "detect-known-errors",
  description: DETECT_DESCRIPTION,
  inputSchema: z.object({ message: z.string().describe("The full customer message, including any error text") }),
  outputSchema: z.object({
    matches: z.array(z.object({ rule: z.string(), category: z.string(), message: z.string(), fixSql: z.string().optional() })),
  }),
  execute: async ({ message }) => detect(message),
});

export const searchDocs = createTool({
  id: "search-docs",
  description: SEARCH_DESCRIPTION,
  inputSchema: z.object({ query: z.string().describe("A few keywords, e.g. 'pooler ipv6 connection'") }),
  outputSchema: z.object({ results: z.array(z.object({ id: z.string(), title: z.string(), url: z.string() })) }),
  execute: async ({ query }) => search(query),
});
