# ZeroShock — run and deploy for free

The app is one Expo (React Native) codebase in `mobile/`. It runs as a **website** (free on Vercel)
and as an **Android APK** (free EAS build, installed by link). iPhone users use the website.
The backend is **Supabase** (free tier): database, sign-in (Google / Apple / email) and the
Edge Functions: `guide` calls the Claude API, `fx` serves exchange rates.

Without any keys the app runs fully on bundled cultural comparisons and Tokyo sample data with guest sign-in, so you
can demo it right away.

---

## 1. Run locally

```bash
cd mobile
npm install
npm run web          # opens http://localhost:8081
npx expo start       # scan the QR code with the Expo Go app on a phone
```

## 2. Supabase (free) — database, sign-in, AI guide

1. Create a project at supabase.com (Free plan). Copy **Project URL** and **anon public key**
   (Project Settings → API).
2. In `mobile/`, copy `.env.example` to `.env` and paste both values.
3. Install the Supabase CLI, then from the project root:
   ```bash
   supabase login
   supabase link --project-ref <your-project-ref>
   supabase db push                                   # creates tables, guide search, limits, Japan basics
   supabase secrets set ANTHROPIC_API_KEY=sk-ant-...  # Claude key — never put it in the app
   supabase functions deploy                          # every function
   supabase config push                               # sign-in redirect addresses from config.toml
   ```
   Load the guide's knowledge (about 5,250 entries in az/en/ru: the comparisons plus emergency, SIM,
   transport and payment facts from `mobile/scripts/essentials.mjs`). Emergency numbers there were checked
   against GOV.UK; most SIM, transport and payment facts were not, so review them first. Put
   `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` in `supabase/.env` (git-ignored; the service key
   has full access, so never put it in `mobile/.env`), then:
   ```bash
   cd mobile
   npm run kb           # safe to repeat after the comparisons change
   ```
4. Sign-in providers (Authentication → Providers):
   - **Email** is on by default.
   - **Google**: create an OAuth client in Google Cloud Console, paste client ID/secret.
   - **Apple**: needs an Apple Developer account (paid) — skip for the free version.
   The app shows a Google or Apple button only while that provider is switched on here.
5. Redirect addresses live in `supabase/config.toml`. After the website is deployed, set `site_url` to it, add it
   + `/login`, `/reset` and `/confirm`, and run `supabase config push` again (it shows the changes first).
6. Email: Supabase's built-in mail is heavily limited and only meant for testing. Before real users sign up,
   add an SMTP provider under Authentication → Emails → SMTP Settings.

**Cost note:** Supabase and Vercel are free. The Claude API is pay-per-use (the guide uses
`claude-haiku-5-5` at low effort, the cheapest Claude model). Set a monthly spend limit
in the Anthropic Console.

**Guide limits:** guests get 5 questions a minute and 40 a day, signed-in users 10 and 200, and everyone
together 2,000 a day, of which guests can use 1,000. Change the last two with
`supabase secrets set GUIDE_DAILY_LIMIT=500 GUIDE_GUEST_DAILY_LIMIT=250`.

**Web fallback:** when the guide's own knowledge doesn't answer a question, the guide searches the web
(at most 2 searches per answer, $10 per 1,000 searches) and says the answer comes from the internet.
Change the number with `supabase secrets set GUIDE_WEB_SEARCHES=1`, or turn it off with
`supabase secrets set GUIDE_WEB_SEARCH=off`. Web search must also be allowed for your organization in the Claude Console.

**Exchange rates** come from the free Exchange Rate API, refreshed at most every 6 hours. Its terms require
the "Rates By Exchange Rate API" link on screens that use the rates (`RatesCredit`); keep it there.

## 2b. Optional: live data, flights and notifications

Each part stays off until its keys are set; the app then uses its bundled data.

| Part | Set up |
|---|---|
| Restaurants and transit | Google Cloud key with **Places API (New)** and **Routes API** enabled, restricted to those two: `supabase secrets set GOOGLE_MAPS_KEY=...`. Then add `places,transit` to `EXPO_PUBLIC_LIVE`. Defaults: 30 restaurant searches and 30 routes (up to 10 calls each) a day, meant to fit Google's free monthly use; check the current pricing page and set a budget alert. Change with `PLACES_DAILY_LIMIT` / `TRANSIT_DAILY_LIMIT`. Google has no transit data for Japan, so Tokyo keeps its estimates |
| Events | Free Ticketmaster Discovery key: `supabase secrets set TICKETMASTER_KEY=...`, add `events` to `EXPO_PUBLIC_LIVE`. Not every country is covered |
| Flights from emails | A domain whose mail goes to a webhook (for example Postmark inbound). `supabase secrets set INBOUND_SECRET=<long random text>`; webhook address `https://hook:<that text>@<project-ref>.supabase.co/functions/v1/inbound-email`; set `EXPO_PUBLIC_INBOUND_DOMAIN`. Signed-in people then see their own private address in Profile. Other providers can POST `{to, subject, text}` with an `x-webhook-secret` header |
| Notifications | `npx eas-cli@latest init`, Firebase project with an FCM V1 key uploaded through `eas credentials`, `google-services.json` in `mobile/` and `android.googleServicesFile` in `app.json`, then a new build (not Expo Go). iPhone and web have no push in the free version |
| 5-day and landing alerts | `supabase secrets set CRON_SECRET=<long random text>`, then in the SQL editor run the two `vault.create_secret` lines at the top of the `alert_schedule` migration |

"Landing" uses the ticket's scheduled arrival time, not live flight status.

## 3. Website on Vercel (free)

```bash
cd mobile
npm run export:web        # builds static site into mobile/dist
npx vercel deploy dist --prod
```
Add `EXPO_PUBLIC_SUPABASE_URL`, `EXPO_PUBLIC_SUPABASE_ANON_KEY` and any other `EXPO_PUBLIC_*` you use to the build environment
(they are baked in at build time). Netlify or Cloudflare Pages work the same way with `dist/`.

## 4. Android APK (free)

```bash
cd mobile
npx eas-cli@latest login
npx eas-cli@latest build -p android --profile preview
```
EAS builds the APK in the cloud (free tier, queued) and gives a download link/QR code.
Put the `EXPO_PUBLIC_*` values in EAS environment variables (`eas env:create`).

## 5. Cultural comparisons

The source files are in `country pairs/` (58 pairs: Azerbaijan to and from the other 29
countries, in az/en/ru). The app bundles them, so they work offline and without Supabase.
After adding or editing a batch file, rebuild the bundle and commit the result:

```bash
cd mobile
npm run data         # validates, then writes src/data/comparisons.json
npm run kb           # uploads the same facts to the AI guide (needs Supabase)
```

## 6. What is sample data today

| Feature | Now | Real source (next step) |
|---|---|---|
| Cities (one per country) | `mobile/src/data/cities.ts`: real landmarks and coordinates, approximate prices, emergency numbers to verify | Google Places API |
| Restaurants, events | Real ones bundled for the main destinations, placeholders elsewhere; live ones with keys (2b) | — |
| Map on the website | OpenStreetMap tiles (fine for demos; use a tile provider for production traffic) | Mapbox / MapTiler / Google Maps JS |
| Route legs and fares | Distance estimates; real legs with a Google key (2b) | — |
| Exchange rates | Live from the `fx` function; fixed sample rates without Supabase | — |
| AI guide | Demo answers without Supabase; **real Claude** with it. Emergency numbers checked against GOV.UK; most SIM, transit and payment facts are unreviewed | A person's review of `essentials.mjs` |
| Flight detection, push | Built; off until set up (2b). Calendar sync is still only a switch | Calendar access |

## 7. Tests

```bash
cd supabase/tests
npm install
npm test             # functions' input checks, and the migrations in an in-process Postgres
```
GitHub Actions runs these, the app's typecheck and lint, and a Deno check of the functions on every pull request.
