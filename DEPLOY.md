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
   supabase functions deploy guide
   supabase functions deploy fx
   ```
   Load the guide's knowledge (about 4,900 entries in az/en/ru, built from the comparisons). Put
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
5. Authentication → URL Configuration → Redirect URLs: add `zeroshock://login`, `zeroshock://reset`,
   `http://localhost:8081/login`, `http://localhost:8081/reset` and your Vercel URL + `/login` and `/reset`.

**Cost note:** Supabase and Vercel are free. The Claude API is pay-per-use (the guide uses
`claude-haiku-5-5` at low effort, the cheapest Claude model). Set a monthly spend limit
in the Anthropic Console.

**Guide limits:** guests get 5 questions a minute and 40 a day, signed-in users 10 and 200, and everyone
together 2,000 a day. Change the last one with `supabase secrets set GUIDE_DAILY_LIMIT=500`.

**Exchange rates** come from the free Exchange Rate API, refreshed at most every 6 hours. Its terms require
the "Rates By Exchange Rate API" link on screens that use the rates (`RatesCredit`); keep it there.

## 3. Website on Vercel (free)

```bash
cd mobile
npm run export:web        # builds static site into mobile/dist
npx vercel deploy dist --prod
```
Add `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_ANON_KEY` to the build environment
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
| Restaurants, events | `[Restoran N]` / `[Event name]` placeholders per city; real Tokyo events | Google Places API, Ticketmaster / PredictHQ |
| Map on the website | OpenStreetMap tiles (fine for demos; use a tile provider for production traffic) | Mapbox / MapTiler / Google Maps JS |
| Route legs and fares | Demo legs + distance estimates | Google Routes API (`computeRouteMatrix`, TRANSIT) |
| Exchange rates | Live from the `fx` function; fixed sample rates without Supabase | — |
| AI guide | Demo answers without Supabase; **real Claude** with it. SIM, transit, payment and emergency facts exist only for Japan | Verified facts for the other countries |
| Flight detection, push | UI + demo notification banner | Inbound-email webhook + Expo push |
