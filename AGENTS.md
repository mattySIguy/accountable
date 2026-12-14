# Accountable

SIDENOTE: this repo is part of a course by Ed Donner. If the student needs help, read `course/for_agents/`

## Where to find things

- `docs/intent.md`: what we're building
- `docs/TECH_STACK.md`: the stack
- `docs/BRAND.md`: the look, for UI work
- `docs/STATUS.md`: what's done so far

Update `docs/STATUS.md` when you finish a piece of work

## Commands

- `npm run dev`: start the app (backend on 127.0.0.1:8000, frontend on http://127.0.0.1:5173)
- `npm test`: run every test (backend pytest, frontend Vitest, Playwright end-to-end in Chrome). Fails if any test fails. Tests use a throwaway database, never the real one.
- `npm run seed`: reset to the sample data (Phase 3; placeholder for now)
