# Household services

Milk, newspaper, water cans (paid per unit) and a maid or cook (a monthly fee) tracked inside a
group, with the month's bill posted to the group as an ordinary expense.

## Where to find it

- **Home page (app and web):** *Household services today*, one line per group with services, those
  with a bill to post first (`homeServicesOverview`). Before the first service, an invitation to
  add one (*Not now* hides it on that phone / browser).
- **App:** a *Household services* row on every group screen, under the balance card (before the first
  service: "Track milk, maid or newspaper…" → Add, which opens the add form). Also in group
  settings.
- **Web:** a *Household services* button in the group's header, and the same card under
  Add expense / Settle up.
- Both use `householdSummary` (`src/features/household/view.ts`), so they say the same thing,
  including last month's bill when it still needs posting.

## Model

| Piece | Where |
| ----- | ----- |
| Rules: bill maths, schedules, validation, text | `src/domain/household.ts` (shared with the server) |
| Commands | `household.create / update / delete / mark / postBill` in `src/domain/commands.ts` |
| Tables, RLS, snapshot, apply layer | `supabase/migrations/20261102120000_household_services.sql` |
| Screens (app) | `src/app/groups/[groupId]/household/` (list, calendar + bill, add/edit) |
| Screens (web) | `web/src/screens/Household.tsx`, `HouseholdEdit.tsx`; routes `/groups/:id/home…` |
| View models (testable, web-ready) | `src/features/household/view.ts`, `serviceForm.ts` |

- **Only exceptions are stored.** A day without a mark is "as usual": the usual quantity on the
  service's weekdays, nothing otherwise. A month of milk is usually 0–5 rows.
- **Quantities** are hundredths of a unit (1.5 L = 150). Litres and kilos step by 0.5, everything
  else by 1.
- **Prices have history.** A new price starts on a date ("1st of this month", "today" or "all
  days"); earlier days keep the old price. The edit form builds the history, the planner checks it.
- **Monthly fee** = fee × paid days ÷ working days of the whole month (the service's weekdays).
  So a mid-month start or a mid-month raise is pro rata. The first `paidLeaves` absences in a month
  are free; later ones are cut.
- **Rounding:** one half-up rounding per price in the month, and the bill total is the sum of
  those lines, so the breakdown always adds up to the posted amount exactly.

## Marking a day

`household.mark { serviceId, date, qty | null, expected }`

- The mark id is `uuidv5(HOUSEHOLD_NAMESPACE, '<service>/<date>')`, checked by the table: two phones
  marking the same day write the same row.
- Marks are never deleted. `qty: null` = back to usual, and the row keeps its version.
- `expected` is what the day was on this phone. If someone else changed it meanwhile the server
  answers `MARK_CONFLICT` instead of overwriting. If they set the same thing, it's a no-op.
- Needs a connection, like every change. A refused mark from an older version's offline queue
  stays on *Not saved yet*: **Try again** re-bases it on the current value (keep mine),
  **Discard** keeps theirs. Never silently overwritten.
- No history entry per mark (it would flood Activity). Service create / edit / remove are logged.
- Days can be changed from 366 days back to 62 days ahead (planned absences while travelling).

## Posting the bill

`household.postBill { serviceId, month, upTo, expenseId, expectedExpenseVersion, paidByMemberId, memberIds }`

- The **amount is computed by the planner** from the marks: the phone never sends it.
- It becomes an ordinary expense (category Other, label "Home", equal split, the breakdown as its
  note), so balances, simplify-debts, UPI settle-up, insights and history need nothing new.
- The service row keeps `bills['YYYY-MM'] = expense id` in the same all-or-nothing command.
  Posting again updates that expense in place (version-checked); if someone deleted it, a new one
  is posted.
- In the current month `upTo` is the phone's today (the server allows one day ahead of UTC). When
  marks change after posting, the screens say "bill changed" and offer **Update the posted bill**.

## Saving a day: one at a time

`saveMark` (`src/features/household/actions.ts`) sends changes to the same day one after another.
`expected` is read only when a save's turn comes, after the previous save of that day has
settled: read earlier, it would include our own change still on its way, and two quick taps could
reach the server in the wrong order (a false "someone changed this day", and the day left at the
older value). Taps that pile up meanwhile collapse into the newest. After a refusal the group is
refetched, so the other person's mark is on screen, and the taps queued behind it aren't sent.

## Bill status

`postedState` (`src/features/household/view.ts`) compares the posted expense with the marks:

- **current**: same amount.
- **behind**: posted mid-month; it still matches the days it covered (up to its date). Shown as
  "Posted till 20 Nov", with **Update to today** / **Update to the full month**. Not a warning.
- **changed**: a day it covered was changed, or the expense was edited by hand. Shown as a warning.

The list shows last month's bill ("Nov bill ₹900 not posted yet · Post") until it is posted as it
stands, and opens that month (`?month=YYYY-MM`).

Switching a service between per unit and monthly uses the new price for every day (₹30 a litre
can't become ₹30 a month for past days).

## If the migration is missing

The `api` function refuses `household.*` commands with `NOT_READY` when the group snapshot has no
home-services tables, so nothing is half-saved ("Household services aren't switched on on the server
yet"). Fix: `npm run db:push`.

## Snapshot size

`group_snapshot` carries live services and their marks from the last 400 days (older days can't be
changed or billed). `group_rev` includes both tables, so a mark refreshes other phones like any edit.

## Deploy

```bash
npm run db:push                       # the migration
npm run functions:deploy -- api       # the planner knows the new commands
```

Both before releasing the app build: an `api` function that doesn't know the new commands refuses
the whole request (`INVALID_COMMANDS`), and a batch that contains one would show as not
saved. Old app builds never send or see these tables.

Test: `psql -v ON_ERROR_STOP=1 -f supabase/tests/household_smoke.sql` (rolled back).

## Free tier

- Each saved mark is one Edge Function call (free plan: 500,000 a month). Days are as usual by
  default and the − / + stepper waits 0.7 s before saving, so a typical home sends a few a week.
- Rows: one per changed day, ~150 bytes. 10,000 active homes ≈ a few MB a year.

## Not yet

- Vendor's UPI ID on a service (pay the milkman from the bill). Needs the same masking as member
  UPI IDs in the history.
- Daily reminder ("Mark today's milk?") through the existing local notifications.
- Hindi / Marathi labels for units.
