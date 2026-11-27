# Rumah Tangga

[![make.fun · best-household-budget-site-20261126-1457](https://make.fun/badge/best-household-budget-site-20261126-1457.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457?utm_source=github&utm_medium=readme&utm_campaign=best-household-budget-site-20261126-1457)
[![rank](https://make.fun/badge/best-household-budget-site-20261126-1457/AT79x/best-household-budget-site-20261126/rank.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-household-budget-site-20261126-1457)
[![reward](https://make.fun/badge/best-household-budget-site-20261126-1457/AT79x/best-household-budget-site-20261126/reward.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457?utm_source=github&utm_medium=readme&utm_campaign=best-household-budget-site-20261126-1457)

A working household budget site for the make.fun
[best household budget site bounty](https://make.fun/bounty/best-household-budget-site-20261126-1457).

Rumah Tangga is the Rivera household's ledger for November 2026: two incomes,
28 transactions across 8 categories, 6 recurring bills and 3 savings goals.
Every figure on the site is computed from one transaction list, so the
dashboard, the budget table, the reports and the CSV export always agree with
each other. It runs offline in a browser on a desktop and on a phone, from its
own files — no network requests, no build step.

## Pages

- **Dashboard** — the month at a glance: money in, money out, set aside for
  goals, and what is left, plus spending by category, bills still to pay and
  savings-goal progress.
- **Budget** — budget vs actual per category, with inline budget editing.
- **Transactions** — the full list: add, edit and delete, filter by category
  and month, sort by date or amount, running total for the visible rows.
- **Bills** — recurring bills with due dates; marking one paid records it as a
  transaction in the same month.
- **Goals** — savings goals with progress bars; adding money moves it out of
  the month's leftover.
- **Reports** — spending by category (hand-rolled SVG donut), a six-month
  income-vs-spending trend, and CSV export.
- **About** — what the figures are, how the math works, and where the data lives.

## Run it

Serve `app/` with any static server and open `app/index.html` in desktop
Chrome (or on a phone). For local development:

```sh
node serve.ts
# app/ is on http://localhost:8080
```

Data persists in the browser's local storage. Restore the sample data or clear
everything from the About page.

## Hand in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` copies `app/` and `screenshots/` to `/output` and writes
`dossier.json` with the vendored make.fun library.

## Money math

Amounts are stored as whole cents and rounded once, when typed in — never in
the middle of a sum. The money module (`app/money.js`) is DOM-free and covered
by `node --test tests/money.test.js`.

## Screenshots

`screenshots/` holds 4 real renders of the site's own code (see `shots.json`):
dashboard, budget vs actual, transactions with the add-expense form open, and
the dashboard at phone size.

## License

MIT — see `LICENSE`.

---
Built with [make.fun](https://make.fun) — referral code `t4a9a15t`.
