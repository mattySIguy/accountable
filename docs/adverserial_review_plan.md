# Adversarial review of docs/plan.md

- **Reviewer:** Codex, model `gpt-6.2-sol`, high effort, read-only
- **Date:** 2026-12-14
- **What it reviewed:** `docs/plan.md`, checked against `docs/intent.md`, `docs/spec.md`, `docs/TECH_STACK.md`, `docs/mockups/` and `AGENTS.md`
- **Verdict:** FIX FIRST — 15 findings: 4 High, 11 Medium

## Checked by Claude

- **#3 is real.** Spec R30 says every column header shows its totals, including Won and Lost. Plan line 227 says column totals count only open deals.
- **#10 is real.** Spec line 3 says the intent wins if the two disagree. Plan line 3 says the spec wins.

## Codex's findings (as written)

1. **High — A reset test can wipe real data.** The fixtures reset once per file, the proof promises a fresh database per test, and the restart test runs the same destructive `npm run seed` command users run. If that subprocess loses `ACCOUNTABLE_DB`, it can fall back to the user's file. Give each test run its own database, require every test subprocess to use it, and verify that reset and restart leave the default file untouched. [Plan, lines 25–32](plan.md) · [Fixtures](plan.md) · [Persistence proof](plan.md)

2. **High — Moving a contact can leave a deal tied to the wrong company.** The plan checks the main contact when saving a deal. Moving Dana from Acme to Northlight through the contact form can still leave Dana as the main contact on Acme's deal. Clear affected main-contact links in the same transaction as the contact move, and test that existing activity links survive. [Plan, lines 93–96](plan.md) · [Deal validation test](plan.md) · [Spec, concern 4](spec.md)

3. **High — The pipeline proof accepts wrong sales figures.** It says column totals count only open deals, though R30 requires totals for all six columns. Option B also uses stage defaults, so copying its math would show $4,000 expected for a $10,000 Proposal deal whose probability was manually set to 10%. Test exact figures using each deal's saved probability, with open-only board totals and separate totals for the cards shown in Won and Lost. [Plan, line 227](plan.md) · [Spec, R26–R33](spec.md) · [Mockup math](mockups/b-open-topbar.html)

4. **High — Overlapping drags can leave the board showing the wrong saved order.** Phase 6 says to put the card back on error. If a second move succeeds before the first fails, restoring the first move's saved view can undo the second move on screen and leave totals wrong until refresh. Define how moves are queued or reconciled, validate destination neighbors on the server, and test a failed move followed by a successful one. [Plan, Phase 6](plan.md) · [Move proof](plan.md)

5. **Med — Startup and reset have no clear data-loss boundary.** The file list says to seed an “empty database,” while Phase 3 says to seed a new one. A user who deletes every record could see the samples return on restart. Track first-time setup separately from record count, make explicit reset atomic, and test both an empty restart and a failed reset. [Plan, line 32](plan.md) · [Phase 3](plan.md) · [Intent, persistence](intent.md)

6. **Med — The private app has no local-only startup check.** Phase 1 starts two servers without specifying where they listen. If either server is configured to listen on the network, the sign-in-free CRM can expose customer records to other devices. Bind both servers to loopback in the launcher and verify the running listeners. [Plan, Phase 1](plan.md) · [Intent, local and single-user scope](intent.md)

7. **Med — The form path can pass tests while breaking stage changes.** The pure rules and drag endpoint have detailed checks, but the deal edit endpoint only gets generic CRUD coverage. A form edit could mark a deal Won without writing its timeline entry, or carry its old position into the Won column and collide with another card. Define placement for form moves and test the stored stage, probability, date, position, and one timeline entry through the edit endpoint. [Plan, line 96](plan.md) · [CRUD and move proof](plan.md) · [Spec, R25](spec.md)

8. **Med — The activity rules leave invalid records open to normal API writes.** The plan tests editing a stage entry, but never proves that ordinary activity creation refuses a user-created `stage` entry or a note with no contact or deal. Enforce those rules on writes and test that an activity kept after contact deletion can still be edited. [Plan, line 93](plan.md) · [Activity proof](plan.md) · [Spec, activity model](spec.md)

9. **Med — The delete dialog can promise less than the delete removes.** The preview and delete are separate calls. If another tab adds an activity after a deal's dialog opens, confirming can silently delete that activity too. Recheck the affected records inside the delete transaction and show a fresh preview if they changed. [Plan, delete dialog](plan.md) · [Spec, delete API](spec.md)

10. **Med — Copying Option B can drop required controls and links.** The mockup merges follow-ups into one list, renders recent activity as plain text, and omits Add Deal from Won and Lost. The plan also reverses the spec's rule that intent comes first. Restore that rule, use Option B for the look, and explicitly test the two follow-up groups, live record links, and Add Deal in all six columns. [Plan, line 3](plan.md) · [Spec, R31 and R38–R39](spec.md) · [Option B markup](mockups/b-open-topbar.html)

11. **Med — The riskiest browser behavior waits until Phase 6.** Phase 2 can prove the position math while leaving the actual drop targets untested. An empty column could still be impossible to drop into, and the browser test only names a move to the next column and a reorder. Build a small browser test as soon as the move endpoint exists. Cover empty columns and exact top, middle, and bottom placement across columns after refresh. [Plan, Phase 2](plan.md) · [Drag risk](plan.md) · [Browser proof](plan.md)

12. **Med — “Today” can differ between the browser and server.** Passing a fixed date into unit tests doesn't prove both sides use the same local day. A deal due today can show as late on the card while the server treats it as due today. Define one local-day rule for date-only fields and test the 14-day and 90-day cutoffs, midnight, and month rollover. [Plan, date risk](plan.md) · [Date proof](plan.md) · [Spec, date rules](spec.md)

13. **Med — The speed check can pass while the board misses one second.** Phase 8 doesn't say how to split the 5,000 records or when to stop the clock. A database full of activities could leave the board nearly empty and hide slow rendering. Measure from navigation until real data is visible on all three lists, the board, and the dashboard, including a fixture with many open deals. [Plan, Phase 8](plan.md) · [Spec, R5](spec.md)

14. **Med — The cross-platform startup requirement has no pass gate.** The plan accepts a note that Windows went untested. A launcher that starts the frontend but fails to start Python on Windows could still be called done. Require a startup, API, and reset smoke check on Mac, Linux, and Windows, and keep R1 open until all three pass. [Plan, line 154](plan.md) · [Spec, R1](spec.md)

15. **Med — The visual check has no screenshot deliverable and asks for comparisons that don't exist.** Option B covers only Dashboard and Pipeline, but the plan says to compare every screen to it by eye. The course asks for Playwright screenshots, and a 1440px comparison could miss clipping at the required 1280px width. Capture Dashboard and Pipeline at both widths and check tables, forms, dialogs, and record pages against the spec and brand. [Plan, Phase 8](plan.md) · [Spec, layout](spec.md) · [Course, visual check](../course/instructions/week1day3.md)
