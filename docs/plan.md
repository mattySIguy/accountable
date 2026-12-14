# Plan: building the Accountable MVP

This plan builds what `docs/spec.md` describes, for the goals in `docs/intent.md`. The intent wins if the two disagree, as the spec says. The look is Option B (`docs/mockups/b-open-topbar.html`), as recorded in the spec's "Chosen look". Option B sets the look only: where it leaves out something the spec asks for, the spec wins (see Phase 6 and 7). The stack is `docs/TECH_STACK.md`. R-numbers are the spec's requirements.

## Files that change

Nothing exists yet besides docs, so almost every file is new. `README.md` and `course/` are not touched.

### Repo root

| File | What it holds |
|---|---|
| `package.json` | npm workspace (`frontend`), scripts `dev`, `test`, `seed`, `test:unit`, `test:e2e`. Dev tools: `concurrently`, `@playwright/test`. Scripts `test` and `seed` refuse to run against the default database file when `ACCOUNTABLE_TEST=1`. |
| `package-lock.json` | Locked npm versions. |
| `pyproject.toml`, `uv.lock` | Python 3.12 project for `backend/`: fastapi, uvicorn, sqlalchemy; dev: pytest, httpx. |
| `playwright.config.ts` | Uses installed Chrome (`channel: 'chrome'`), starts the app itself on test ports with a test database. |
| `scripts/run.mjs` | Small Node helper so `dev` and `seed` call `uv` the same way on Mac, Linux and Windows. |
| `scripts/smoke.mjs` | Startup smoke check: starts the app on a temp database, calls `/api/health` and one list endpoint, runs a reset, stops. |
| `.github/workflows/smoke.yml` | Runs `scripts/smoke.mjs` on Mac, Linux and Windows on every push. |
| `.gitignore` | Add `backend/data/`, `.venv/`, `__pycache__/`, `test-results/`, `playwright-report/`. |

### Backend (`backend/`)

| File | What it holds |
|---|---|
| `backend/__init__.py` | Package marker. |
| `backend/config.py` | Database path from `ACCOUNTABLE_DB` env var, default `backend/data/accountable.db`. If `ACCOUNTABLE_TEST=1` and the path is the default file (or missing), it stops with an error instead of starting. |
| `backend/db.py` | SQLAlchemy Core engine, the four tables plus a one-row `meta` table (`first_setup_done`), foreign keys on (`PRAGMA foreign_keys=ON`), `create_all`. |
| `backend/rules.py` | Pure functions: stage probabilities, `apply_stage_change`, midpoint position and renumbering, late check, expected revenue. No database calls, so they are easy to test. |
| `backend/schemas.py` | Pydantic models for request and response bodies, with the required fields (R10). |
| `backend/repo.py` | All database reads and writes, one function per action. Transactions live here. |
| `backend/dashboard.py` | Builds the `GET /api/dashboard` response: headline figures, 12-month series, funnel, recent activity, follow-ups. |
| `backend/seed.py` | Sample data with dates relative to today, a fixed random seed so it is the same each run. Callable as `python -m backend.seed`. |
| `backend/main.py` | FastAPI app, routes under `/api`, seeds only on the very first start (when `meta.first_setup_done` is unset), never because the tables are empty. |
| `backend/tests/conftest.py` | Fresh temp database per test, a test client, small factory helpers. |
| `backend/tests/test_*.py` | Unit tests listed under Proof. |

### Frontend (`frontend/`)

| File | What it holds |
|---|---|
| `frontend/package.json` | react, react-dom, react-router-dom, @tanstack/react-query, @tanstack/react-table, recharts, @dnd-kit/core, @dnd-kit/sortable, @fontsource/instrument-sans, @fontsource/instrument-serif, @fontsource/jetbrains-mono; dev: vite, typescript, vitest, @testing-library/react, jsdom. |
| `frontend/vite.config.ts` | Proxy `/api` to the backend port. Vitest settings. |
| `frontend/index.html`, `frontend/tsconfig.json` | Standard Vite files. |
| `frontend/src/main.tsx` | Fonts, router, query client. |
| `frontend/src/theme.css` | Brand colours as CSS variables, page and panel styles, badges, buttons. |
| `frontend/src/lib/api.ts` | Typed fetch calls for every endpoint. |
| `frontend/src/lib/types.ts` | Organization, Contact, Deal, Activity, Dashboard types. |
| `frontend/src/lib/format.ts` | Money (`$12,500`, `$1.2M`), dates, percentages (R6). |
| `frontend/src/lib/deals.ts` | Stage list with colours and probabilities, `isLate`, `expected`, column and board totals, drop position helper. |
| `frontend/src/components/TopBar.tsx` | Logo and pill tabs (Option B). |
| `frontend/src/components/DataTable.tsx` | One table built on TanStack Table: search, sort, Add, edit and delete per row (R7–R9). |
| `frontend/src/components/SidePanel.tsx` | Right-hand panel that holds forms. |
| `frontend/src/components/ConfirmDelete.tsx` | Delete dialog that reads `GET /api/delete-check` and shows what will happen (R14, R15). |
| `frontend/src/components/forms/*.tsx` | OrganizationForm, ContactForm, DealForm (contact picker limited to the organization), ActivityForm. |
| `frontend/src/components/Timeline.tsx` | Activities newest first, icons per type, edit, delete, mark done (R22, R24). |
| `frontend/src/components/Badges.tsx` | Stage, status and Late badges. |
| `frontend/src/pages/Dashboard.tsx` | Serif headline sentence, hero (figures + line chart), funnel, bar chart, recent activity, follow-ups. |
| `frontend/src/pages/Organizations.tsx`, `Contacts.tsx`, `Deals.tsx` | The three tables. |
| `frontend/src/pages/OrganizationPage.tsx`, `ContactPage.tsx`, `DealPage.tsx` | Record pages (R19–R21). |
| `frontend/src/pages/Pipeline.tsx` | Summary boxes, stacked bar, six columns, cards, drag and drop. |
| `frontend/src/**/*.test.ts(x)` | Vitest tests listed under Proof. |

### End to end (`e2e/`)

| File | What it holds |
|---|---|
| `e2e/fixtures.ts` | Each test run makes its own throwaway database file and passes it, with `ACCOUNTABLE_TEST=1`, to every server and command the tests start (including `npm run seed`). Resets that file to sample data before each test file; fails a test on any console error. |
| `e2e/*.spec.ts` | Browser tests listed under Proof. |

### Docs

| File | Change |
|---|---|
| `docs/STATUS.md` | How to start, test and reset the app; what is done. Updated at the end of each phase. |
| `docs/screenshots/` | Playwright screenshots from Phase 8 (see Proof, visual check). |
| `AGENTS.md` | Add the three commands. |

## Order of work

Each phase ends with its tests passing. Don't start a phase until the one before it is green.

### Phase 1: Skeleton

1. Root `package.json` with the workspace and scripts; `pyproject.toml` with uv.
2. Empty FastAPI app with `GET /api/health`. Empty Vite React app with the top bar and five blank pages.
3. `npm run dev` starts both with `concurrently` and prints the address. `/api` is proxied. Both servers listen on `127.0.0.1` only, never on the network.
4. One pytest, one Vitest and one Playwright test that just load something, and `npm test` running all three.

Done when: `npm run dev` opens a blank dashboard, and `npm test` passes and fails if any test fails.

### Phase 2: Data and rules (backend)

1. Tables in `db.py`, foreign keys on, RESTRICT on organization links, SET NULL on contact links, CASCADE on deal-to-activity.
2. `rules.py`: stage probabilities, `apply_stage_change` (probability, close date today on Won/Lost, stage entry text), midpoint positions with renumbering, late check.
3. `repo.py` and the CRUD routes for all four records, with required fields and the activity rules, enforced on create and on edit: a stage entry can't take a follow-up or change type; users can't create a `stage` activity; every activity needs a contact or a deal.
4. Delete rules: blocked organization returns 409 with linked records; contact delete copies the name into `deleted_contact_name` on their activities, then deletes; deal delete cascades.
5. Contact company change: when a contact's organization changes, in the same transaction, clear them as main contact on every deal of the old organization. Their activities keep all their links.
6. `GET /api/delete-check/{kind}/{id}`.
7. `POST /api/deals/{id}/move` in one transaction. A stage change through `PUT /api/deals/{id}` uses the same `apply_stage_change` and the same placement code: the deal goes to the top of its new column, and it writes one stage entry.

Done when: every backend rule test in Proof passes.

### Phase 3: Sample data and dashboard API

1. `seed.py`: about 25 organizations, 70 contacts, 80 deals, 250 activities, dates relative to today, 4–5 late deals, 5 overdue and 8 upcoming follow-ups, stage entries for every closed deal.
2. Seed only on the very first start, tracked by `meta.first_setup_done`. A user who deletes every record does not get samples back on restart. `npm run seed` wipes and reseeds in one transaction, so a failed reset leaves the old data in place.
3. `dashboard.py` and `GET /api/dashboard`.

Done when: seed and dashboard tests pass, and the seeded counts match the spec.

### Phase 4: Frontend base

1. `theme.css` with brand colours, fonts loaded from `@fontsource`.
2. `api.ts`, `types.ts`, `format.ts`, `deals.ts`, with their unit tests.
3. `DataTable`, `SidePanel`, `ConfirmDelete`, badges.

Done when: frontend unit tests pass.

### Phase 5: Tables, forms and record pages

1. Organizations, Contacts (with status filter), Deals (with Late badge) tables.
2. The four forms. The deal form limits the contact list to the chosen organization and clears a contact who doesn't work there.
3. Delete dialogs with the right message for each kind.
4. Record pages and timelines, Log activity, edit, delete, mark done.

Done when: the tables, deletes and timeline end-to-end tests pass.

### Phase 6: Pipeline

1. Six columns, cards with value, close date, probability bar, Late badge and tint.
2. dnd-kit drag across and within columns. On drop, update the cache at once (so totals change at once), then call `move`; on error, show a message and reload the whole board from the server, so the screen always matches what is saved.
3. Board summary boxes and stacked bar: total value and expected revenue of open deals (R30). Every one of the six column headers shows its card count, total value and expected revenue, Won and Lost included (their totals cover the cards shown). Expected revenue uses each deal's saved probability, not the stage default. Won and Lost limited to 90 days with the "more in Deals" line.
4. "Add deal" in all six columns, Won and Lost included (R31; Option B leaves it out of those two).

Done when: the pipeline end-to-end tests pass, including after a refresh.

### Phase 7: Dashboard

1. Serif headline sentence, hero with four figures and the revenue line chart (the one gradient).
2. Funnel of open stages with expected revenue, won and lost bar chart, recent activity with each item linked to its contact or deal (R38), follow-ups in two groups, Overdue and Coming up, with Mark done (R39). Option B shows one merged list and plain text; the spec wins.
3. Refresh dashboard data after any change elsewhere (TanStack Query invalidation).

Done when: dashboard end-to-end tests pass and the page matches the Option B screenshot by eye.

### Phase 8: Finish

1. Speed check (R5), two data sets: (a) 5,000 records split about 500 organizations, 1,500 contacts, 1,000 deals, 2,000 activities; (b) 5,000 records with 2,000 open deals, to stress the board. The clock starts at navigation and stops when real rows or cards are visible. Each of Organizations, Contacts, Deals, Pipeline and Dashboard must be under 1 second in both sets.
2. Visual check: Playwright screenshots of Dashboard and Pipeline at 1280px and 1440px, compared with the Option B screenshot; screenshots of every table, form, delete dialog and record page at 1280px, checked against the spec and the brand. Saved in `docs/screenshots/`.
3. Walk through every section in Chrome as a salesperson would, no console errors (criterion 8).
4. Update `docs/STATUS.md` and `AGENTS.md`.

## Risks

| Risk | Why it matters | What we do |
|---|---|---|
| Drag and drop is the riskiest step | dnd-kit across columns plus a saved order is the hardest part, and the easiest to get subtly wrong (card jumps back, wrong spot after refresh). | Keep position math in pure functions with unit tests. Send `before_id` and `after_id`, not an index. Server works out the midpoint. E2E test reloads the page and checks order. |
| Totals lag behind the drag | Criterion 4 says figures change as soon as the card moves. | Update the query cache at once on drop. If a move fails, reload the board from the server instead of undoing by hand, so two fast drags can't leave a wrong picture. |
| `npm run dev` on Windows and Linux | Shell commands differ. | Use `concurrently` and a Node helper, no shell-only syntax. GitHub Actions runs the smoke check on Mac, Linux and Windows. R1 is not done until all three pass. |
| Tests touching real data | The tech stack says tests never change your data. | Every test run gets its own throwaway file through `ACCOUNTABLE_DB`. With `ACCOUNTABLE_TEST=1`, the app and `seed` refuse the default file. A test checks the default file is untouched after reset and restart. |
| Dates near midnight and month ends | Late, overdue, "this month" and 12-month charts can be off by one, and the screen and server could disagree. | One rule: "today" is the computer's local date, on both the server and the browser. Date-only fields are compared as plain dates, no time zones. All "today" logic takes a date parameter; tests cover midnight, the last day of a month, and the 14-day and 90-day cutoffs. |
| App open to the network | There is no sign-in, so anyone who can reach it sees the customer records. | Both servers listen on `127.0.0.1` only; a test checks it. |
| Fake data coming back | Samples mixed into real records. | Seed only on the very first start, tracked separately from record count. |
| SQLite foreign keys are off by default | Cascades and blocks silently fail. | Turn on per connection; a test checks it. |
| A deleted contact's activities lose their link | Concern 3 needs the name kept. | Copy the name in the same transaction as the delete; test it. |
| Seed data looks stale or random | Screens must look alive and tests need stable data. | Dates relative to today, fixed random seed. |
| Fonts from the internet | R4 says it must work offline. | Bundle with `@fontsource`; E2E test blocks outside network requests. |
| The serif headline stretches the brand | The brand keeps serif for taglines. | The spec treats it as the dashboard's tagline. Easy to swap to sans if the owner changes their mind. |

What could this break? Only the course's own files, and the plan doesn't touch them.

Decided against:

- Server-side search and sorting: not needed at a few thousand rows (spec).
- Integer positions with a full reorder on every drop: more writes and more chance of clashes than midpoints.
- A state library like Redux: TanStack Query covers the data.
- An ORM: the stack says SQLAlchemy Core.
- A separate stage-history table: stage changes are activities (concern 2).
- Rechecking the delete preview inside the delete: only one person uses the app, so the preview going stale while the dialog is open is very unlikely.
- Building the board before Phase 6: the position math is unit-tested in Phase 2; Phase 6 adds the browser cases instead.
- A move queue for fast drags: reloading the board after a failed move is simpler and keeps the screen right.

## Proof

`npm test` runs all three groups and fails if any test fails.

### Backend unit tests (pytest, `backend/tests/`)

`test_rules.py`
- Each stage gives its usual probability (New 5 … Lost 0).
- Moving to Won or Lost sets close date to today; moving out keeps the close date (concern 6).
- A hand-set probability is kept on an edit with no stage change, and replaced when the stage changes (R26).
- Stage entry text reads "Moved from Proposal to Negotiation".
- Midpoint between two positions; top and bottom of a column; empty column; renumbering when two positions get too close.
- Late: open and past close date is late; Won/Lost is never late; today is not late.

`test_crud.py`
- Create, read, update, delete for each record.
- Missing required field returns 422 and names it; contact or deal without organization is refused (R10).
- Contact status filter returns only that status.
- Deal main contact from another organization is refused (concern 4).
- Moving a contact to another organization clears them as main contact on the old organization's deals, in one transaction; their activities keep their links.
- A stage change through `PUT /api/deals/{id}` sets stage, probability, close date (Won/Lost), puts the deal at the top of the new column, and writes exactly one stage entry.
- Backend refuses to start with `ACCOUNTABLE_TEST=1` and the default database path.

`test_deletes.py`
- Organization with contacts or deals returns 409 and lists them (R15); empty organization deletes.
- Contact delete: deals stay with no main contact; activities stay with `deleted_contact_name` set (R16, concern 3).
- Deal delete removes its activities, including stage entries (R17).
- Activity delete removes only that one (R18).
- `delete-check` reports the right counts for each kind.
- Foreign keys are on.

`test_activities.py`
- Activity logged from a deal also links the deal's main contact (concern 1).
- A stage entry can be edited and deleted, but adding a follow-up or changing its type returns 422 (concern 2).
- Creating an activity of type `stage` returns 422; an activity with no contact and no deal returns 422.
- An activity kept after its contact was deleted can still be edited.
- Mark follow-up done.
- Timeline is newest first.

`test_move.py`
- Move across columns changes stage, probability, writes one stage entry, sets position between neighbours.
- Move within a column changes only position, writes no stage entry.
- Move to Won sets close date to today.
- Order survives a fresh read.

`test_dashboard.py` (with a fixed "today" and known data)
- Revenue won this month, open pipeline value, expected revenue, overdue count.
- 12 monthly points for revenue and won/lost counts, current month included.
- Funnel values per open stage.
- Expected revenue uses each deal's saved probability: a $10,000 Proposal deal set to 10% counts $1,000.
- Date cutoffs with fixed "today": midnight, last day of a month, follow-ups at exactly 14 days, Won/Lost at exactly 90 days.
- Recent activity: latest 10, includes stage entries and deleted-contact entries.
- Follow-ups split into Overdue and Coming up (14 days); done ones excluded.
- Figures change after a deal is won and after a follow-up is added (R40).

`test_seed.py`
- Counts are in range (≈25/70/80/250); 4–5 late deals; 5 overdue and 8 upcoming follow-ups; every closed deal has a stage entry; running seed twice gives the same data.
- First start seeds; a restart after deleting every record does not seed again.
- A reset that fails part way leaves the old data in place.

### Frontend unit tests (Vitest, `frontend/src/`)

- `format.test.ts`: `$12,500`, `$1.2M`, `$85K`, `$0`; dates; percentages.
- `deals.test.ts`: `isLate`; expected revenue = value × probability; board totals count only open deals; each of the six column totals (Won and Lost included) adds up its own cards, checked against exact dollar amounts that use each deal's saved probability; drop helper picks the right `before_id` and `after_id` for top, middle, bottom and empty column.
- `DataTable.test.tsx`: search filters rows; clicking a heading sorts, clicking again reverses.
- `DealForm.test.tsx`: contact list shows only the chosen organization's contacts and clears on organization change; save is blocked without organization.
- `ConfirmDelete.test.tsx`: blocked organization shows only "Close" and lists the linked records.

### End-to-end tests (Playwright with Chrome, `e2e/`)

Each starts from fresh sample data and fails on any browser console error.

- `start.spec.ts`: opening the app lands on the dashboard with sample data; line chart, bar chart and funnel are visible; no request leaves the computer (fonts bundled).
- `organizations.spec.ts`: add, search, sort, edit, delete an empty organization; delete of one with contacts is blocked and lists them; open a page and see its contacts and deals.
- `contacts.spec.ts`: add a lead, filter by status, edit, delete; their deal keeps going with no main contact; their activity shows as deleted contact on the dashboard.
- `deals.spec.ts`: add, search, sort, edit, delete; a late deal shows the Late badge; a deal can't be saved without an organization.
- `pipeline.spec.ts`: drag a card to the next column, check stage, probability and totals change at once, refresh and check it stayed; drag within a column and refresh; drag to Won and check close date is today in Deals; Add deal in each of the six columns starts at that stage; late card shows Late; drop into an empty column; drop at the top, middle and bottom of another column and refresh; column headers show exact count, value and expected revenue; a move that fails (server error forced in the test) shows a message and the board then matches the server.
- `deals.spec.ts` also: changing stage in the deal form moves the card to the new column and adds one timeline entry.
- `activities.spec.ts`: log a call with a follow-up on a contact; see it at the top of the timeline and on the dashboard as coming up; mark it done and it leaves the dashboard; a stage change shows in the deal timeline.
- `dashboard.spec.ts`: win a deal on the pipeline and see revenue won this month and the line chart go up.
- `persist.spec.ts`: a change survives a page refresh and an app restart; `npm run seed` brings back the sample data; after reset and restart the default database file is unchanged.
- `local.spec.ts`: both servers answer on `127.0.0.1` and refuse a connection on the computer's network address.
- `dashboard.spec.ts` also: recent activity items link to their contact or deal; follow-ups show Overdue and Coming up as two groups.

### Smoke check on all three systems (R1)

`scripts/smoke.mjs` on Mac, Linux and Windows through GitHub Actions: startup, one API call, reset. All three must pass.

### Visual check

Playwright screenshots in `docs/screenshots/`: Dashboard and Pipeline at 1280px and 1440px against Option B; tables, forms, dialogs and record pages at 1280px against the spec and brand. Nothing cut off at 1280px.

### Speed check (R5)

Both data sets from Phase 8; every list, the board and the dashboard show real data in under 1 second.

### By hand (criterion 8)

Before calling it done: use every section and action in Chrome, look over the screenshots, and confirm the console is clean. Tests passing is not enough on its own.
