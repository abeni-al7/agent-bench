---
name: agent-bench
description: Agent eval results as a racing form's past-performance pages; the held-out test figure is the one that counts
colors:
  newsprint: "#f2efe6"
  newsprint-deep: "#e9e5d9"
  sheet: "#f8f6f0"
  turf: "#1f4d3a"
  turf-light: "#2a6249"
  ink: "#1b1b1b"
  ink-soft: "#4a4a44"
  ink-faint: "#66665e"
  miss-red: "#b3261e"
  silks-navy: "#24418f"
  silks-orange: "#d9822b"
  silks-crimson: "#8a1c3c"
typography:
  headline:
    fontFamily: "Archivo Narrow, Arial Narrow, sans-serif"
    fontSize: "32px"
    fontWeight: 700
    lineHeight: 1.08
  figure:
    fontFamily: "Archivo Narrow, Arial Narrow, sans-serif"
    fontSize: "19px"
    fontWeight: 700
    lineHeight: 1
    fontFeature: "tnum"
  label:
    fontFamily: "Archivo Narrow, Arial Narrow, sans-serif"
    fontSize: "11px"
    fontWeight: 700
    letterSpacing: "0.12em"
  body:
    fontFamily: "Archivo, Helvetica Neue, Arial, sans-serif"
    fontSize: "15px"
    fontWeight: 400
    lineHeight: 1.5
  trip-note:
    fontFamily: "Archivo Narrow, Arial Narrow, sans-serif"
    fontSize: "15px"
    fontWeight: 500
    lineHeight: 1.4
  code:
    fontFamily: "JetBrains Mono, ui-monospace, monospace"
    fontSize: "12.5px"
    fontWeight: 600
rounded:
  cell: "1px"
  plate: "2px"
  control: "3px"
spacing:
  cell-gap: "3px"
  column-gap: "12px"
  entry: "16px"
  side: "28px"
  board-gap: "40px"
components:
  button-primary:
    backgroundColor: "{colors.turf}"
    textColor: "{colors.sheet}"
    typography: "{typography.label}"
    rounded: "{rounded.control}"
    padding: "12px 18px"
  test-plate:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.newsprint}"
    typography: "{typography.figure}"
    rounded: "{rounded.plate}"
    padding: "5px 8px"
  test-plate-best:
    backgroundColor: "{colors.turf}"
    textColor: "{colors.newsprint}"
  input:
    backgroundColor: "{colors.sheet}"
    textColor: "{colors.ink}"
    rounded: "{rounded.control}"
    padding: "10px 12px"
  chip-selected:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.newsprint}"
---

# Design System: agent-bench

## Overview

**Creative North Star: "The Past-Performance Page"**

Each agent variant is an entry in a racing form. It wears its silks, carries one figure that matters on a reversed plate (held-out test accuracy), shows a running line of every case it ran, and gets short trip notes that explain each bad run, written from the stored trace. The reader judges variants the way a handicapper reads a form: fast, by figures and lines, with the reasons one glance away.

The page is a working tool on newsprint, not a costume: standard tabs, tables, forms and links. The world lends only type (condensed figures, italic trip notes), palette (newsprint, turf green, ink, silks), density (ruled entries) and one signature move, the running line.

**Key Characteristics:**
- Entries ruled by 2px ink lines; figures in tabular condensed numerals, one size per entry.
- The running line: 15 train cells, then 15 held-out test cells, the same case in the same cell on every run.
- Trip notes in condensed italic, generated from the trace, case ids in red mono.
- Silks colours fixed per variant everywhere.

## Colors

### Primary
- **Turf Green** (turf): the top rail, primary buttons, the best entry's test plate, positive deltas, focus rings.
- **Ink** (ink): text, entry rules, correct cells, normal test plates.

### Neutral
- **Newsprint** (newsprint): page ground. **Sheet** (sheet): inputs, key box, code blocks. **Ink Soft / Faint**: secondary text and labels.

### State
- **Miss Red** (miss-red): wrong cells, trip-note case ids, errors, the escalate plate. Nothing else is red.

### Silks
- **Navy, Orange, Crimson** (silks-*): one per variant (flash-lite, +tools, +learned rules), as a square swatch before the entry name.

### Named Rules
**The Held-out Rule.** Only the test figure gets a reversed plate. Train is printed plain beside it.

**The One Red Rule.** Red means the agent was wrong. It never decorates.

## Typography

**Display / figures:** Archivo Narrow 700. **Body:** Archivo 400. **Code:** JetBrains Mono for case ids, tool names, instructions and ticket text.

### Hierarchy
- **Headline** (700, 32px): page titles.
- **Section** (700, 21px): section and side headings.
- **Entry name / figure** (700, 19px): one size inside an entry; rank comes from the plate, not size.
- **Label** (700, 11px, caps, 0.12em): column heads and field labels only, never above a heading.
- **Trip note** (italic 500, 15px): reasons and trace notes.
- **Body** (400, 15px, 1.5): prose, under 68ch.

## Layout

1344px max container, 24px gutters. Board and try page: main column plus a 380px side column with a 1px hairline divider and a 40px gap; stacks below 1080px. The entry grid is silk 26px, name, then five fixed figure columns (test, train, tools, tokens, p50) that never move between pages. Below 720px the figures wrap to a labelled second row (test, train, tokens), the running line stacks train over test, and case tables become stacked labelled blocks.

## Elevation & Depth

Flat. No shadows. Depth is only ruled lines: 2px ink between entries and above sections, 1px hairlines elsewhere.

## Shapes

Square-cut: 1px on cells, 2px on plates and tags, 3px on controls. No pills or circles.

## Components

### Buttons
- **Primary:** turf green, newsprint caps label, 12px 18px; darker on hover, 1px press on active; disabled goes to newsprint-deep.
- **Link button:** underlined turf text (Forget key).

### Chips
- Sample tickets: sheet with hairline border; selected reverses to ink.

### Inputs / Fields
- Sheet background, hairline border; focus turns the border turf with a soft turf ring. Ticket text in mono.

### Navigation
- Turf rail: brand, tabs in caps (current tab is a newsprint tab), key chip (none / ready), GitHub.

### Running line (signature component)
Two halves of 15 linked cells. Correct is a solid ink cell, wrong is a newsprint cell with a 2px red border, missing is a faint cell. Every cell links to its trace row; each trace row of a miss links back to the line. Half heads show the count, with the test half in ink.

## Do's and Don'ts

### Do:
- **Do** keep the five figure columns in the same order on every page.
- **Do** generate trip notes from stored traces only.
- **Do** keep train left, test right, and headline test.

### Don't:
- **Don't** add odds, horses, betting slips or newsprint texture; the world lends type, palette, density and the running line only.
- **Don't** put small-caps labels above headings.
- **Don't** use red for anything but a wrong answer or an escalation.
