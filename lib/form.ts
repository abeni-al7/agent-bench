// Shared shapes for the racing-form pages: fixed case order, silks colours and trip notes.
import cases from "@/data/cases.json";
import type { Run } from "./db";

type Case = { id: string; title: string; split: "train" | "test"; expected: string };
const all = cases as Case[];

/** One fixed armature: the same case sits in the same cell on every run. Train left, test right. */
export const TRAIN = all.filter((c) => c.split === "train");
export const TEST = all.filter((c) => c.split === "test");
export const TITLES = new Map(all.map((c) => [c.id, c.title]));

/** Each variant wears the same silks on every page. */
const SILKS: Record<string, string> = {
  "flash-lite": "#24418f",
  "flash-lite+tools": "#d9822b",
  "flash-lite+suggested": "#8a1c3c",
};
const SPARE = ["#3d6b4f", "#6b4f8a", "#4f6b8a", "#8a6b2f"];
export function silks(variantId: string, index = 0): string {
  return SILKS[variantId] ?? SPARE[index % SPARE.length];
}

/** A readable name for a variant id. */
export function variantName(r: Pick<Run, "variant_id" | "tools" | "parent_run_id">): string {
  if (r.parent_run_id) return "flash-lite + learned rules";
  if (r.tools) return "flash-lite + tools";
  return "flash-lite";
}

export function variantNote(r: Pick<Run, "tools" | "parent_run_id">): string {
  if (r.parent_run_id) return `rules from #${r.parent_run_id}`;
  return r.tools ? "rule engine + docs search" : "no tools";
}

export type Mark = { caseId: string; split: "train" | "test"; correct: boolean; expected: string; predicted: string | null; tools: string[] };

export type TripNote = { split: "train" | "test"; caseId: string; text: string };

/** Trip notes are written from the stored trace, never by hand. */
export function tripNotes(marks: Mark[]): TripNote[] {
  return marks
    .filter((m) => !m.correct)
    .sort((a, b) => (a.split === b.split ? 0 : a.split === "test" ? -1 : 1))
    .map((m) => ({
      split: m.split,
      caseId: m.caseId,
      text: `said ${m.predicted ?? "nothing"}, not ${m.expected}${m.tools.length ? `, after ${[...new Set(m.tools)].join(" and ")}` : ""}`,
    }));
}

export const fmtPct = (n: number) => n.toFixed(1);
export const fmtSec = (ms: number) => `${(ms / 1000).toFixed(1)}s`;
export const fmtInt = (n: number) => n.toLocaleString("en-US");
