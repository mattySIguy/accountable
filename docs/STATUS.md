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

Tests today: 62 pytest, 7 Vitest, 6 Playwright, all passing.

## Next

- Phase 5–7 tests from the plan's Proof section not written yet: `DataTable`, `DealForm`, `ConfirmDelete` Vitest tests, and the e2e specs (organizations, contacts, deals, pipeline drag, activities, dashboard, persist, local).
- Drag and drop has not been tested in a browser yet.
- Phase 8: speed check, 1280px screenshots, smoke script and GitHub Actions on three systems, walk-through by hand, AGENTS.md.
