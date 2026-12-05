---
version: 1
slug: "app-page-tsx"
primary_target: "app/page.tsx"
related_targets: ["app/runs/[id]/page.tsx","app/try/page.tsx"]
---

# Surface: agent-bench app (runs board, run detail, try the agent)

Mode: operate. Audience: hiring reviewer at an agent-framework company, one to two minutes, desk, daylight.
Job: see three variants judged on a held-out split, understand why tools lost and learned rules won, open one traced
mistake, then try the best variant on their own ticket with their own Gemini key. Key and ticket stay in the browser.
Constraints: standard web controls (tabs, table semantics, form), keyboard and screen-reader friendly, works at 390 px.

## Direction contract

THESIS: Each agent variant is an entry in a racing form's past-performance pages: one figure that matters (held-out
test accuracy) on a reversed plate, a running line of every case, and short trip notes that explain each bad run.
It refuses the category default of an indigo eval dashboard with stat cards.

OWN-WORLD: Newsprint ground, turf-green top rail, ink black, one red for misses only, each variant wears fixed silks
colours (navy, orange, crimson) on every page. Archivo across widths: condensed heavy for names and figures, normal
width for prose, condensed italic for trip notes; JetBrains Mono for case ids, tool names and instructions. Tabular
numerals, one 1px hairline system, 2px ink rules between entries.

STORY: The reviewer reads the board (100 / 93.3 / 86.7 on held-out test), sees the running lines and trip notes,
opens #4 to see the tool call that misled it, reads the two learned rules, and tries #6 on a ticket with their key.

FIRST VIEWPORT: Green rail with brand, tabs (Runs, Try the agent), GitHub. Left: title, lead, column heads, entries
sorted by test figure with silks, figures, 15+15 running line (train left, test right) and a trip note. Right column:
the improvement round #3 to #6 with test delta, token cost and the rules added, and the try link with the key note.

RAISES: columns never move across board, run page and try page; one figure size inside an entry, rank by weight and
the reversed plate; the 15+15 case grid is one fixed armature (same case, same cell); every case cell deep-links to
its trace and back; one 1px hairline system; train and test are hard halves, test on the right and headlined.

FORM: Racing Form, position 7 of my grounded list. seed:1f881bff856cdaf4

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
