# Google Play launch checklist

Builds and signing: `docs/release.md` (GitHub Actions → signed `.aab`, no EAS). This file is
everything Play Console asks for around it, with the answers that match the app today.

## Costs (read first)

| Item | Cost | Note |
| ---- | ---- | ---- |
| Play Console developer account | **US$25, one time** | The only unavoidable cost. No free alternative for Play. |
| Release builds | Free | GitHub Actions minutes (see release.md). |
| Hosting, database, email | Free tiers | Cloudflare Pages, Supabase, Brevo. |

## Timeline for a new personal account

Personal developer accounts created after 13 Nov 2023 must run a **closed test with at least 12
testers, opted in for 14 days in a row**, before they can apply for production. Plan for it:

1. Week 0: internal testing (you + family), fix what breaks.
2. Week 0–2: closed testing with 12+ testers (friends, colleagues). Keep them opted in all 14 days;
   ask them to actually use it (create a group, add expenses). Ship one or two updates in between.
3. Then: Play Console → **Apply for production** (answer the questions about the test honestly).

An organisation account (needs a D-U-N-S number) skips the 12-tester rule.

## URLs Play asks for

| Field | Value |
| ----- | ----- |
| Privacy policy | `https://expense-splitter.ssoftapp.in/privacy/` |
| Delete account (Data safety → data deletion) | `https://expense-splitter.ssoftapp.in/privacy/#delete` |
| Terms of use | `https://expense-splitter.ssoftapp.in/terms/` |
| Website | `https://expense-splitter.ssoftapp.in` |
| Support email | `support@ssoftapp.in` |

The privacy page is generated from `src/features/legal/privacy.ts` at web build time, so the app's
Privacy screen and the URL above always say the same thing. **Deploy the website before submitting**:
the reviewer opens the URL.

In-app deletion path (required when an app lets users create accounts): **Account → Delete my
account** → Contact screen → *Delete my account*, which opens a pre-filled email with the account id.
Requests must be handled within the 30 days the policy promises. A self-serve delete (an Edge
Function that removes the auth user) is the better long-term answer; see "Next" below.

## Store listing

- **App name:** Expense Splitter
- **Short description (≤ 80 chars):** Split bills with friends & flatmates. Settle up by UPI. Free, in ₹.
- **Full description:**

  > Split trips, rent, groceries and office lunches without the awkward maths.
  >
  > • Groups for anything: a trip, your flat, a family function. Friends don't need the app to be added.
  > • Split equally, by exact amounts, percentages or shares. Paise always add up.
  > • See who owes whom, simplified to the fewest payments.
  > • Settle up with UPI: your UPI app opens with the amount filled in. Or record cash.
  > • Household services: track milk, maid and newspaper by the day and post the monthly bill to the group.
  > • Amounts in ₹ with lakh and crore. Other currencies for trips abroad.
  > • Repeating expenses, spending insights, CSV/PDF export and reminders.
  > • No sign-up to start. Save your account with Google or email to use it on the web too.
  >
  > Free. Light on data. Made for India.

- **Category:** Finance. **Tags:** expense splitter, bill split, UPI.
- **Graphics:** icon 512×512 PNG, feature graphic 1024×500, at least 2 phone screenshots
  (1080×1920 or similar). Suggested shots: Home, a group with balances, add expense with split,
  settle up with UPI, Household services month, About page.

## Content rating, audience, ads

- Content rating questionnaire: no violence, no user-to-user chat, no gambling → "Everyone"/3+.
- Target audience: **18+** (finance app, shows ads; avoids Families policy).
- Contains ads: **Yes** (an AdMob banner at the bottom of most screens; see `docs/ads.md`).
- Financial features declaration: the app doesn't move money, lend or hold funds; it only opens
  the user's UPI app via a deep link. Declare "none of the above" for regulated financial services.

## Data safety (matches the privacy policy)

| Data type | Collected | Shared | Why | Optional |
| --------- | --------- | ------ | --- | -------- |
| Email address | Yes | No | Account management | Yes (only when saving the account) |
| Name | Yes | No | App functionality, account | Yes (Google profile name; names typed into groups) |
| User IDs | Yes | No | Account management | No (anonymous account id) |
| Phone number | Yes | No | App functionality | Yes (only as a Pix, PayNow or PromptPay payment ID) |
| User payment info | Yes | No | App functionality | Yes (UPI ID, bank account, IFSC/IBAN members add) |
| Photos | Yes | No | App functionality | Yes (receipt photos) |
| Other financial info | Yes | No | App functionality | No (expense and payment amounts) |
| Other user-generated content | Yes | No | App functionality | No (group names, notes, household services) |
| Device or other IDs | Yes | **Yes (AdMob)** | Advertising, analytics, fraud prevention, push notifications | No |
| Approximate location | Yes | **Yes (AdMob)** | Advertising, analytics, fraud prevention (from IP; the app asks for no location permission) | No |
| App interactions | Yes | **Yes (AdMob)** | Advertising, analytics, fraud prevention (ad views and taps only) | No |
| Diagnostics | Yes | **Yes (AdMob)** | Advertising, analytics, fraud prevention (ads SDK performance data) | No |

- Data encrypted in transit: **Yes**. Users can request deletion: **Yes** (URL above).
- No precise location, contacts, SMS, call logs, health or browsing history.
- Everything marked AdMob is collected by Google's ads SDK, not by our code, and counts as sharing
  with a third party: declare it (Google's own SDK guide lists the same types). Keep this table,
  `src/features/legal/privacy.ts` and `docs/ads.md` in step.

## User-generated content

- **Reporting:** app: group settings → *Report group or content*; web: link at the bottom of a
  group. Both open a pre-filled email with the group id (`src/features/legal/report.ts`). In the
  content rating questionnaire, answer **Yes** to reporting once a build with it is uploaded.
- **Terms of use:** `https://expense-splitter.ssoftapp.in/terms/` (`src/features/legal/terms.ts`).
  Agreed to with a tick before creating or joining a group; remembered per device. Changing
  `TERMS_VERSION` asks everyone again.
- Check the support inbox for "Report:" emails and act on them.

## App access (for the reviewer)

Give instructions plus an invite code to a "Review demo" group with made-up data. Codes last 7
days, which a review can outlast: run `supabase/checks/review_invite.sql` to extend that one code
to 90 days. After approval: the group's Invite screen → *Stop all invite links*.

## Before pressing "Send for review"

- [ ] `docs/production-supabase.md` done; migrations applied (`npm run db:push`), `api` deployed.
- [ ] Website deployed (privacy page live at the URL above).
- [ ] Release `.aab` from `Actions → Android release`, uploaded to Internal testing first.
- [ ] App signing SHA-1/SHA-256 added to Google OAuth (Android client) and Firebase (release.md).
- [ ] `assetlinks.json` updated with the app signing SHA-256.
- [ ] Tested on a low-end phone: first launch, Google sign-in, add expense, UPI pay, Household services.
- [ ] Support inbox checked regularly (deletion requests have a 30-day promise).

## Next (after launch)

- Self-serve account deletion in the app (Edge Function using the service role to delete the auth
  user and blank their member links), replacing the email request.
- Play In-App Review prompt after a settle-up.
