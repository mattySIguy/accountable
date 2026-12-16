# Spec: Accountable

This spec describes the whole product as it stands today. It is the authority on what Accountable does. Each change has its own folder, `docs/changes/<branch name>/`, with an `intent.md` and a `plan.md`; when a change is merged, this spec is updated to match. The look follows the brand skill (`.claude/skills/brand/SKILL.md`). The stack follows `docs/TECH_STACK.md`.

## Problem

A small business keeps track of its customers and sales in spreadsheets, inboxes and people's heads. Nobody can see at a glance which companies we deal with, who our contacts are, what's in the sales pipeline, what happened last with a customer or what needs doing next.

## Product

Accountable is a business management system: a sales CRM that will grow into a full Business OS, including ERP. Today it is a complete sales CRM for one person, running on their own computer: a private Salesforce that does the everyday CRM essentials really well, and feels sharp, modern and professional.

- **Who uses it:** one salesperson, every day, on their own computer. The sample data pictures a small data and BI consulting firm, but the app works for any small business.
- **Five sections:** Dashboard (the landing page), Organizations, Contacts, Deals and Pipeline.
- **Four kinds of record:** organization, contact, deal and activity.
- **How it runs:** locally, with one documented command, on Mac, Linux and Windows. It needs no internet connection and is reachable only from the computer it runs on. Every change is saved at once and is still there after a refresh or restart. One command resets the data to the sample data.
- **Not built yet:** sign-in, user accounts or several users; dark mode or a layout for phones; AI features; email, calendar or phone integrations; currencies other than US dollars; reports beyond the dashboard; tags or custom fields; changing the pipeline stages; importing or exporting data.

## Decisions

1. **What an activity links to.** It can link to a contact, a deal, or both. Logged from a deal, it links to that deal and to the deal's main contact, if it has one. Logged from a contact, it links only to the contact. So a call logged on a deal also shows on the contact's timeline.
2. **Stage-change entries.** They are stored as activities of a fourth type, `stage`, that the app writes by itself. They show in timelines and recent activity with their own icon. They can be edited and deleted like any other activity. They have no follow-up, and their type can't be changed.
3. **A deleted contact's name.** Their kept activities are marked as belonging to a deleted contact: each activity keeps a copy of the contact's name, so recent activity reads "Call with Dana Reyes (deleted contact)".
4. **The main contact must work at the deal's organization.** On the deal form, the contact picker lists only contacts at the chosen organization. If the organization changes, a main contact who doesn't work there is cleared. If a contact moves to another organization, they are taken off as main contact of the old organization's deals; their activities are kept.
5. **Won and Lost columns over time.** The board shows every open deal, but Won and Lost show only deals closed in the last 90 days, with a line such as "Showing the last 90 days. 42 more in Deals." The Deals table always shows everything.
6. **Moving a deal out of Won or Lost.** Its probability becomes the new stage's figure. Its close date stays as it was, and the user can change it by hand.
7. **"When it happened" for an activity.** A date and time, set to now by default. A follow-up date is a date only, with no time.
8. **Charts** cover the last 12 months, including the current one, by close date.
9. **"Today"** is the computer's local date, on both the server and the browser. Date-only fields are compared as plain dates, with no time zones.
10. **Sample data** is written only on the very first start, or by `npm run seed`. Deleting every record never brings the samples back on its own.
11. **Local only.** Both servers listen on `127.0.0.1`, never on the network, because there is no sign-in.
12. **A failed move on the board** shows a message and reloads the board from the server, so the screen always matches what is saved.

## Requirements

### General

- R1. `npm run dev` starts the backend and frontend together, the same way on Mac, Linux and Windows, and prints the address to open. The browser lands on the dashboard. `docs/STATUS.md` documents it.
- R2. On first start, or after `npm run seed`, the database holds the sample data.
- R3. Every change is saved to the database at once. A refresh or restart shows it.
- R4. Works with no internet connection. Fonts are bundled with the app, not loaded from Google at run time.
- R5. Lists, the board and the dashboard load in under one second with 5,000 records in all.
- R6. Money is always shown in US dollars with the currency, such as `$12,500` in tables and `$1.2M` in chart labels, with the full figure on hover.

### Tables (Organizations, Contacts, Deals)

- R7. Each table has a search box that matches any text column as you type.
- R8. Clicking a column heading sorts by it. Clicking again reverses the order.
- R9. An "Add" button opens a form in a side panel. Each row has edit and delete actions.
- R10. A required field left empty blocks saving and says which field is missing. A contact or deal can't be saved without an organization.
- R11. Clicking a row's name opens its page.
- R12. Contacts has a status filter: All, Lead, Qualified, Customer.
- R13. Deals shows stage, value, probability, close date, organization and main contact. A late deal (open, with a close date before today) has a Raspberry "Late" badge and its date in Raspberry.

### Deleting

- R14. Every delete asks first, in a dialog that says what will happen to linked records.
- R15. An organization with contacts or deals can't be deleted. The dialog says so, lists them with links, and offers only "Close".
- R16. Deleting a contact keeps their deals with no main contact and keeps their activities, per decision 3.
- R17. Deleting a deal deletes its activities, including its stage-change entries.
- R18. Deleting an activity deletes only that activity.

### Record pages

- R19. An organization's page shows its details, its contacts and its deals.
- R20. A contact's page shows their details, a link to their organization, their deals, and their timeline.
- R21. A deal's page shows its details, links to its organization and main contact, and its timeline.
- R22. Timelines list activities newest first, with type icon, description, date, and follow-up if any.
- R23. A "Log activity" button on contact and deal pages opens a form: type (note, call, email), description, when it happened, optional follow-up date.
- R24. Activities in a timeline can be edited, deleted, and their follow-up marked done. Stage-change entries can be edited and deleted too, but have no follow-up (decision 2).

### Deals and stages

- R25. When a deal's stage changes, by drag or by form:
  - its probability becomes the new stage's usual figure (New 5, Qualified 20, Proposal 40, Negotiation 70, Won 100, Lost 0);
  - a stage-change activity "Moved from Proposal to Negotiation" is written;
  - if the new stage is Won or Lost, its close date becomes today.
- R26. A probability set by hand is kept until the stage changes.
- R27. Expected revenue of a deal is value × probability.

### Pipeline

- R28. Six columns, one per stage, in order: New, Qualified, Proposal, Negotiation, Won, Lost.
- R29. Dragging a card to another column changes its stage (R25). Dragging within or across columns puts it exactly where it was dropped, and it stays there after a refresh.
- R30. The board header shows the total value and expected revenue of all open deals. Each column header shows its card count, total value and expected revenue. All of these update as soon as a card moves.
- R31. Each column has "Add deal", which opens the deal form with that stage set.
- R32. A late card shows the Raspberry "Late" badge.
- R33. Won and Lost show the last 90 days only (decision 5).

### Dashboard

- R34. Four headline figures: revenue won this month, open pipeline value, expected revenue, and follow-ups overdue.
- R35. Line chart: revenue won by month, last 12 months.
- R36. Bar chart: deals won and lost by month, last 12 months, side by side.
- R37. Pipeline visual: a funnel of the open stages, showing value at each stage and expected revenue.
- R38. Recent activity: the latest 10 activities of any kind, including stage changes, each linked to its contact or deal.
- R39. Follow-ups: open follow-ups in two groups, Overdue and Coming up (next 14 days), each with a checkbox to mark it done.
- R40. All figures come from the data and update after a deal is won or a follow-up is added, without a restart.

## Design

### Data model

SQLite file at `backend/data/accountable.db`. Tests use their own file. Tables through SQLAlchemy Core.

| Table | Columns |
|---|---|
| organizations | id, name (required), website, industry, notes, created_at, updated_at |
| contacts | id, name (required), email, phone, job_title, organization_id (required, FK), status (`lead`, `qualified`, `customer`), created_at, updated_at |
| deals | id, name (required), organization_id (required, FK), contact_id (nullable FK, set null on contact delete), stage, value_usd (integer, whole dollars), probability (0–100), close_date, position (float, order within column), created_at, updated_at |
| activities | id, type (`note`, `call`, `email`, `stage`), description, occurred_at, contact_id (nullable FK, set null on delete), deal_id (nullable FK, cascade on delete), deleted_contact_name (nullable), follow_up_date (nullable), follow_up_done (bool), created_at, updated_at |

- An activity must have a contact or a deal, except one whose contact was deleted.
- `organizations` delete is blocked in code when contacts or deals exist (R15); the foreign keys use RESTRICT as a backstop.
- Card order uses `position`. A drop sets the card's position to the midpoint of its new neighbours. Positions are renumbered in the rare case two get too close.

### API

FastAPI, JSON, under `/api`. The frontend's Vite dev server proxies `/api` to the backend.

- `GET/POST /api/organizations`, `GET/PUT/DELETE /api/organizations/{id}`. Delete returns 409 with the linked contacts and deals when blocked.
- `GET/POST /api/contacts` (filter `?status=`), `GET/PUT/DELETE /api/contacts/{id}`.
- `GET/POST /api/deals`, `GET/PUT/DELETE /api/deals/{id}`.
- `POST /api/deals/{id}/move` with `{stage, before_id, after_id}` for drags. Applies R25 and the new position in one transaction.
- `GET /api/activities?contact_id=&deal_id=`, `POST /api/activities`, `PUT/DELETE /api/activities/{id}`. A stage entry can't be given a follow-up or have its type changed (422).
- `GET /api/dashboard` returns the headline figures, both chart series, the funnel, recent activity and follow-ups in one response.
- `GET /api/delete-check/{kind}/{id}` returns what a delete would affect, for the dialog text.

Search, sorting and filtering run in the browser on the full list. At a few thousand rows this is fast and keeps the API simple.

### Frontend

- React + Vite + TypeScript, React Router for pages.
- TanStack Table for the tables, Recharts for the charts, dnd-kit for the board, TanStack Query for fetching and refreshing after changes.
- Fonts bundled from `@fontsource` packages: Instrument Sans, Instrument Serif, JetBrains Mono.

### Chosen look

The product owner chose **Option B, "Open top bar"** (`docs/mockups/b-open-topbar.html`, screenshot beside it) from three mockups. Why: it feels open and modern, the dashboard has a bold hero (a Midnight column of headline figures beside a big revenue line chart), the funnel tapers so the pipeline reads at a glance, and the board's solid coloured column headers and probability bars make stages easy to tell apart.

Where Option B and the layout below differ, Option B wins:

- A white top bar with the logo and pill-shaped section tabs replaces the Midnight sidebar. The current tab is filled Midnight.
- The dashboard opens with one Instrument Serif sentence, such as "December so far: $30,500 won, with $168,450 expected from the open pipeline." The brand keeps serif for taglines; this sentence is treated as the page's tagline.
- The pipeline page has summary boxes and a stacked bar of open value by stage above the board. Late cards have a light Raspberry tint as well as the "Late" badge.

### Layout

```
┌──────────┬──────────────────────────────────────────────┐
│ Account- │  Page title                       [ + Add ]  │
│ able     │                                              │
│          │  ┌────────┐┌────────┐┌────────┐┌────────┐    │
│ Dashboard│  │ figure ││ figure ││ figure ││ figure │    │
│ Organiz. │  └────────┘└────────┘└────────┘└────────┘    │
│ Contacts │  ┌────────────────────┐┌──────────────────┐  │
│ Deals    │  │ line chart         ││ funnel           │  │
│ Pipeline │  └────────────────────┘└──────────────────┘  │
│          │  ┌──────────┐┌──────────┐┌───────────────┐   │
│          │  │ bar chart││ recent   ││ follow-ups    │   │
│          │  └──────────┘└──────────┘└───────────────┘   │
└──────────┴──────────────────────────────────────────────┘
```

- Navigation is a white top bar with pill tabs (see Chosen look); the sketch above shows the panel layout only.
- Page background `#F0F4F5`. White panels, rounded (12px), no outlines, a soft shadow. No one-edge borders and no rule along the top of the page. Flat colour fills; at most one soft gradient, under the revenue line.
- Built for screens 1280px wide and up.
- Forms open in a side panel from the right. Delete confirmations open in a centred dialog.

### Brand use

- Headings and body in Instrument Sans. Instrument Serif only for the dashboard's headline sentence and the Pipeline page title (see Chosen look). All money, percentages, dates and counts in JetBrains Mono.
- Stage colours, used on badges, column headers and charts, in the brand's order: New Sea Green `#06D6A0`, Qualified Marigold `#FFC145`, Proposal Coral `#F78C6B`, Negotiation Cerulean `#118AB2`. Won is Midnight `#073B4C` and Lost is a muted grey `#8A9BA1`, so closed deals sit apart from open ones. Raspberry is kept for alerts, so it isn't a stage colour.
- Chart series follow the same order: Sea Green first, Marigold second, Coral third. In the won-and-lost bar chart, won is Sea Green and lost is grey.
- Raspberry `#EF476F` only for late and overdue.
- Sea Green and Marigold are never used for small text on white. Text on them is Midnight.
- Status badges, three side by side: Lead Sea Green, Qualified Marigold, Customer Coral, all with Midnight text.
- Primary buttons Sea Green with Midnight text. Delete buttons Raspberry with white text.
- Labels are short and plain: "Add deal", "Log activity", "Mark done". No exclamation marks. Empty states say what to do, such as "No deals yet. Add one to get started."

### Sample data

Written by `npm run seed`, and on the very first start only (decision 10). Dates are relative to the day it runs, so the data always looks current.

- About 25 organizations: clinics, hospitals, a health system, manufacturers, logistics firms, software companies, a law firm, a nonprofit.
- About 70 contacts across all three statuses.
- About 80 deals: around 30 won and 15 lost over the past 12 months, about 35 open across all four open stages, with 4–5 late. Names like "Patient wait-time dashboard", "Power BI rollout", "Monthly finance reporting", "CRM data cleanup". Values from $2,500 to $85,000.
- About 250 activities, including stage changes for every won and lost deal, with 5 follow-ups overdue and 8 due in the next two weeks.

### Testing

- Backend (pytest): stage rules (R25, R26), delete rules (R15–R18), move and positions (R29), dashboard figures against known data (R40), seeding.
- Frontend (Vitest): money formatting, late detection, expected revenue, column totals.
- End to end (Playwright with Chrome): start on the dashboard; add, search, sort, edit and delete in each table; blocked organization delete; contact status filter; drag a card across and within columns and refresh; win a deal and see the dashboard change; log a follow-up and mark it done; check the browser console has no errors.
