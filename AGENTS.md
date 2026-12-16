# Accountable

SIDENOTE: this repo is part of a course by Ed Donner. If the student needs help, read `course/for_agents/`

## Where to find things

- `docs/spec.md`: read this first. It describes the whole product as it stands today
- `docs/changes/<branch name>/`: one folder per change, holding its `intent.md` (what this change is for) and `plan.md` (how it gets built). Read only the folder for the current branch; the others are history
- `docs/TECH_STACK.md`: the stack
- `docs/STANDARDS.md`: how code is written in this repo. Follow it for every change
- `docs/BRAND.md`: the look, for UI work
- `docs/STATUS.md`: what's done so far

Update `docs/STATUS.md` when you finish a piece of work

## Commands

- `npm run dev`: start the app (backend on 127.0.0.1:8000, frontend on http://127.0.0.1:5173)
- `npm test`: run every test (backend pytest, frontend Vitest, Playwright end-to-end in Chrome). Fails if any test fails, or if unit test coverage is under 80%. Tests use a throwaway database, never the real one.
- `npm run check`: run this before saying a change is done. It runs every check and fails if any fails: Prettier and ESLint (TypeScript, React Hooks, accessibility), ruff format and ruff check, a complexity limit of 15 per function, tsc and ty, gitleaks, and `npm test`. Fix what it finds; don't weaken a rule without asking
- `npm run check:quick`: the same checks without the end-to-end tests
- `npm run format`: fix the formatting (Prettier and ruff format)
- `npm run seed`: reset to the sample data (Phase 3; placeholder for now)
