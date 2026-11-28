# ZeroShock — run and deploy for free

The app is one Expo (React Native) codebase in `mobile/`. It runs as a **website** (free on Vercel)
and as an **Android APK** (free EAS build, installed by link). iPhone users use the website.
The backend is **Supabase** (free tier): database, sign-in (Google / Apple / email) and the
`guide` Edge Function that calls the Claude API.

Without any keys the app runs fully on built-in Tokyo sample data with guest sign-in, so you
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
   supabase db push                                   # creates tables + seeds Japan knowledge
   supabase secrets set ANTHROPIC_API_KEY=sk-ant-...  # Claude key — never put it in the app
   supabase functions deploy guide
   ```
4. Sign-in providers (Authentication → Providers):
   - **Email** is on by default.
   - **Google**: create an OAuth client in Google Cloud Console, paste client ID/secret.
   - **Apple**: needs an Apple Developer account (paid) — skip for the free version.
5. Authentication → URL Configuration → Redirect URLs: add `zeroshock://login`,
   `http://localhost:8081/login` and your Vercel URL + `/login`.

**Cost note:** Supabase and Vercel are free. The Claude API is pay-per-use (the guide uses
`claude-opus-5-5` at low effort — a few cents per dozen questions). Set a monthly spend limit
in the Anthropic Console.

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

## 5. What is sample data today

| Feature | Now | Real source (next step) |
|---|---|---|
| Cultural comparison | AZ → JP demo text (az/en/ru) | `comparisons` table, batch-generated with Claude |
| Restaurants, events | Tokyo samples, `[Restoran N]` names | Google Places API, Ticketmaster / PredictHQ |
| Route legs and fares | Demo legs + distance estimates | Google Routes API (`computeRouteMatrix`, TRANSIT) |
| Exchange rates | Fixed sample rates | FX API on the backend |
| AI guide | Demo answers without Supabase; **real Claude** with it | — |
| Flight detection, push | UI + demo notification banner | Inbound-email webhook + Expo push |
