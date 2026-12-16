# Status

## How to run

- Start: `npm run dev`, then open http://127.0.0.1:5173
- Test: `npm test` (runs all backend, frontend and browser tests; fails if any fail)
- Reset sample data: `npm run seed`

## Done

- Phase 1 (skeleton): FastAPI, React top bar, `npm test` runs pytest + Vitest + Playwright.
- Phase 2 (data and rules): tables, stage rules, positions, CRUD, delete rules, delete-check, move. Tested (pytest).
- Phase 3 (sample data and dashboard API): seed on first start only, `npm run seed` resets in one transaction, `GET /api/dashboard`. Tested (pytest).
- Phase 4 (frontend base): theme, fonts bundled, api/format/deals helpers (Vitest), DataTable, SidePanel, ConfirmDelete, badges.
- Phases 5–7, first pass: all three tables, four forms, delete dialogs, record pages with timelines, pipeline board with drag and drop, dashboard with line chart, bar chart, funnel, recent activity and follow-ups. Built and type-checked; each page loads with data and a clean console (`e2e/screens.spec.ts`). Screenshots at 1440px in `docs/screenshots/`.

- Phase 5–7 tests: `DataTable`, `DealForm`, `ConfirmDelete` Vitest; e2e for organizations, contacts, deals and pipeline (drag across columns, drag to Won, failed move, Add deal per column). Fixed: deleting a record no longer re-asks the server about it (404 in console).

- Pipeline: clicking anywhere on a card opens the deal (a drop doesn't). Fixed a crash when a card crossed into another column (it bounced between columns in a loop).

- Review (Stage 5, `docs/REVIEW.md`): no Important findings. Added the missing e2e tests from plan.md's Proof: `start.spec` (lands on dashboard with charts; no request leaves the computer), `activities.spec` (log a call with a follow-up, see it on the dashboard, mark it done; stage change in the deal timeline), `dashboard.spec` (win a deal on the board, revenue won this month goes up), and drag within a column in `pipeline.spec`.

Tests today: 62 pytest, 14 Vitest, 27 Playwright, all passing.

## Next

- e2e still to write: data kept after restart; drop at the top, middle and bottom of another column.
- Phase 8: speed check, 1280px screenshots, smoke script and GitHub Actions on three systems, walk-through by hand, AGENTS.md.
