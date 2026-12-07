# Ads: setup and rules

App: Google AdMob (`react-native-google-mobile-ads`, pinned; native, needs a dev build after
changes). Website: Google AdSense. Both free; each pays out once earnings pass its threshold.

## Placement rules (decided with the user, Dec 2026; do not change without discussing)

- **One banner anchored to the bottom of every screen**, in the app and on the website.
- **Not** on Pay, either Settle screen, or the first-run welcome: a mis-tap there costs money, and
  it's where AdMob/AdSense are strictest about ads next to buttons.
- **Not while typing**: hidden while the keyboard is open (app) or a field is focused on a phone
  (web). This also covers sign-in. Website only: not on `/join` (the invite code is in the address)
  or `/account`.
- **No** interstitials, app-open or rewarded ads. Family-safe content only (`maxAdContentRating: PG`).
- Where it mustn't show, the banner is **unmounted**, never hidden with opacity or clipping
  (invalid traffic). It takes no space until an ad arrives; a failed load retries after a minute.

Code: `src/features/ads/adPolicy.ts` (rules, tested), `adsRuntime.ts` (consent + init),
`BottomBanner.tsx` (the bar, mounted once in `src/app/_layout.tsx`). Web: `web/src/ads/`.

## Development builds

Always Google's test app ID and test ad units, whatever the env says. Tapping test ads is safe.
Never put real unit IDs in a dev build: clicks on your own live ads get the account suspended.

## One-time AdMob setup (for production)

1. **AdMob → Apps → Add app → Android**, "not yet published" for now, name "Expense Splitter".
   Link it to the Play listing (`in.ssoftapp.split`) after the first release.
   Copy the **App ID** (`ca-app-pub-…~…`).
2. **Ad units → Banner**: the `Home banner` unit is the bottom banner on every screen (you can
   rename it in AdMob; the ID stays). The `Activity banner` unit is no longer used.
3. **Privacy & messaging → European regulations (GDPR)**: create a message for the app (default
   options; add the privacy policy URL `https://expense-splitter.ssoftapp.in/privacy`) and publish it. Without
   it, EEA/UK users get no ads at all.
4. **app-ads.txt**: served from `web/public/app-ads.txt` at
   `https://expense-splitter.ssoftapp.in/app-ads.txt` (publisher `pub-1294432140413899`). Put the
   same website on the Play listing. If the listing uses `ssoftapp.in` instead, copy the file there.
5. **GitHub → Settings → Secrets and variables → Actions** (used by the release workflow, `docs/release.md`):
   - `ADMOB_ANDROID_APP_ID`: the App ID (config time: the production build fails without it).
   - `EXPO_PUBLIC_ADMOB_HOME_BANNER_ID`: the bottom banner's unit ID (bundled into the JS).
     Missing or malformed → the release workflow refuses to build.
     None of these are secret (they ship inside the APK), but keeping them with the other release
     values keeps the release workflow in one place.

## Play Console

- **App content → Ads**: "Yes, my app contains ads".
- **Data safety**: the Google Mobile Ads SDK collects device identifiers (advertising ID), approximate
  location from IP and app interactions for advertising and fraud prevention; shared with Google.
  The SDK adds the `AD_ID` permission automatically.
- **Target audience**: not designed for children (keeps the Families policy out of scope).

## Checking it works (dev build)

- First-run guide → no banner. Then Home → a test banner at the bottom, under the tab bar.
- Open a group, an expense, Household services → the same banner stays at the bottom.
- Settle tab, a group's Settle, Pay → no banner. Back → it returns.
- Tap a text field → the banner goes while the keyboard is open.
- Airplane mode → no empty bar, no errors; back online → an ad within about a minute.
- EEA test: in `adsRuntime.ts`, temporarily pass
  `{ debugGeography: AdsConsentDebugGeography.EEA, testDeviceIdentifiers: ['<hash from logcat>'] }`
  to `gatherConsent` → the consent form appears and Account shows "Ad privacy choices".

## Website (AdSense)

1. Sign up at **adsense.google.com** with the same Google account as AdMob. Add the site
   `expense-splitter.ssoftapp.in`.
2. Copy the **publisher ID** (`ca-pub-…`) into `web/.env` → `VITE_ADSENSE_CLIENT=`, commit, push.
   Cloudflare rebuilds: the site now has AdSense's verification tag, its script and `/ads.txt`.
3. In AdSense, **Sites → Request review**. Approval takes days to a few weeks. AdSense may refuse
   pages that are mostly forms; the About, Privacy and Contact pages help.
4. Keep **Auto ads off** (it would place ads everywhere, including `/join`).
5. After approval: **Ads → By ad unit → Display ads**, name it "Bottom bar", **horizontal**, then
   copy its 10-digit ID into `web/.env` → `VITE_ADSENSE_SLOT=`, commit, push.
6. **Privacy & messaging → European regulations**: publish a consent message for the site.

Check after deploying: DevTools console has no CSP errors from `googlesyndication.com`; if it
does, add the host named in the error to `web/public/_headers`.
