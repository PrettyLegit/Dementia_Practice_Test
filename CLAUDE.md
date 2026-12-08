# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands
- `npm run dev` — Vite dev server
- `npm run build` — type-check (`tsc -b`) + production build
- `npm test` — Vitest (all tests); single file: `npx vitest run src/lib/parseTest.test.ts`; single test: add `-t "<name>"`
- `npm run lint` — oxlint

## What this is
A Vite + React + TypeScript practice-test site (spec in `input.md`): 20 questions per page with Previous/Next, instant vs end-of-test feedback toggle ("Reveal answer" after a wrong instant answer), progress bar, shuffle toggle (off by default), and a dropdown to choose the test.

## Architecture
- **Tests are data.** Every `tests/*.md` file is a practice test. `src/tests/registry.ts` loads them with `import.meta.glob('/tests/*.md', { query: '?raw' })` and parses them at runtime; the `# Title` heading becomes the dropdown label. Adding a test = adding a markdown file in the same format; no code changes. `parseTest.test.ts` checks every file in `tests/` has questions with answers.
- `src/lib/parseTest.ts` — markdown → `PracticeTest` / `Question` (types in `src/lib/types.ts`). Each question gets a `kind`: `mc`, `tf`, `matching` (auto-graded) or `selfcheck` (everything else).
- `src/lib/grading.ts` — `isAnswered` / `isCorrect` / `score`, shared by the progress bar, cards and results.
- `src/state/useQuiz.ts` — single `useReducer` holding test id, mode, shuffle order, page, per-question `Response`s (keyed by question id so shuffling keeps answers) and `submitted`. Mode + selected test persist to `localStorage` globally; progress persists per test and is discarded if the test's question ids change.
- `src/components/QuestionCard.tsx` — renders by kind. Feedback shows when `mode === 'instant'` or after submit; after submit the same cards act as the review view (results summary in `Results.tsx` at the top).
- Self-check questions: type an answer → Show answer → mark yourself Got it / Missed it; the mark is what gets scored. In end-of-test mode the model answers and marking appear after Finish.
- Prompts and answers are markdown rendered with `react-markdown` + `remark-gfm` (they contain tables and bold text).

## Question source format (`tests/*.md`)
- `# Title` first; `## Part N: Title` sections; the questions section ends at `# Answer Key`.
- Questions start with `**N. (Type)**` + prompt. Types: `MC`, `T/F`, `Fill in the blank`, `Short answer`, `Matching`. Numbering is global, not per part.
- MC options: `- A. ...` lines. Matching: markdown table with `1. ...` left cells and `A. ...` right cells.
- Case studies: `**N. Case: ...**` header (no type tag) + narrative + `- a) ...` sub-questions.
- Answer key: `### Part N` then `N. answer`; following lines (e.g. a table) continue that answer. MC = `**C**` (optionally `**B.** explanation`); T/F = `**False.** explanation`; matching = `1-B, 2-C, 3-A`.
- A matching question whose answer isn't in `1-B, …` form (e.g. #23, #51, #152) falls back to self-check, as does any MC/T/F whose key can't be parsed.
