# Overnight handoff: 2026-12-07 → demo on Tue 2026-12-08

Branch `feat/view-as-brochure` (off `origin/main` @ `aa1f750`). Draft PR: see `gh pr view feat/view-as-brochure`.

## What shipped

**View as Brochure** on the Culture screen: a compact pill under the route banner opens a tri-fold travel
brochure for the selected origin → destination pair, built from the app's own bundled data.

| Panel | Content |
|---|---|
| 1. Cover & quick guide | Landmark photo, `AZ → JP` badge, title and tagline, culture-gap meter, currency (with rate from the home currency), emergency number, airport, transit fare |
| 2. Culture & etiquette | Top 3 culture shocks (most severe first), Do (etiquette), Don't (taboos), 2 phrases with pronunciation |
| 3. Food & local spots | Real local restaurants with area and price range, "tastes of home" restaurants, tipping and greeting tips |

- **Desktop/web wide:** 3-column spread. **Phones:** swipeable pages with a pinned `‹ • • • 1 / 3 ›` bar and a **Full spread** preview.
- **Download PNG (web):** Canvas 2D renderer, 2970×2100 (A4 landscape at 10 px/mm), file `zeroshock-az-to-jp-brochure.png`.
- **Print / PDF (web):** only the brochure prints, A4 landscape, no margins.
- **Share:** Web Share API (with the PNG on phones that can share files), otherwise copies a text summary and shows a toast; native uses the system share sheet.
- AZ / EN / RU throughout. The Culture layout is unchanged (two added lines in `culture.tsx`).
- Works for all 30 countries. Pairs without a comparison (e.g. France → Samoa) show a clean "notes coming" panel.
- `docs/BROCHURE_GEMINI_PROMPTS.md`: two Gemini image prompts (Azerbaijan → Japan, Azerbaijan → France; Germany is not among the 30 countries), plus the `staticBrochures` hook that adds a "Poster" toggle once an image is added.

## Checks run (all on this branch)

| Check | Result |
|---|---|
| `npm run typecheck` | 0 errors (the 13 errors seen earlier were stale `.expo/types` typed routes; they clear once `expo start` regenerates them) |
| `npm run lint` | clean |
| `npm test` (new) | 10/10: builder over 870 pairs × 3 languages, i18n parity, sparse fallbacks, share text |
| `npm run data` | no diff |
| `npm run export:web` | builds; the brochure is lazy-loaded inside the `culture` chunk |
| `supabase/tests: npm test` | 30/30 |
| Headless Chromium, dev server | 73/73 checks, 0 console errors, 0 page errors, 0 failed local requests |
| Headless Chromium, production `dist/` | 73/73, the same |
| Trial merge into `origin/dev` + browser | 72/73; brochure fine in Emin's merged Explore tab. The one miss was Home being blank for about 2 s while the cold dev server compiled it; on a re-check it rendered with 0 errors |

The browser checks cover desktop 1280×800 (EN, AZ, RU) and mobile 390×844 (EN, RU): label, no overlap with
the Guide button or tab bar, all panels, PNG download (size and file name), share to clipboard (text read back),
print sheet, pager 1 → 2 → 3, full spread, close, the sparse pair, and Home, Culture, Explore, Route,
Community and Profile.

**Not verified:** native iOS/Android on a device. That path is typechecked only, and no new native modules were added.

Screenshots (outside the repo): `~/Other/coding/zeroshock-overnight-2026-12-07/`

## Merging with `dev` (Emin's Culture + Explore tab)

Merging into `main` is clean. Merging `dev` into a main that contains this branch conflicts in
`mobile/src/components/CultureView.tsx`, in the import block only: `dev` rewrote all import paths. Resolution:
keep `dev`'s imports and add

```ts
import { BrochureLauncher } from './BrochureLauncher';
```

`<BrochureLauncher />` after the banner card merges by itself. This was tested: typecheck 0, tests pass,
and the brochure works in the browser. (`RouteAiDrawer.tsx` conflicts between main and dev whether or not
this branch is merged.)

## GitHub issues

| Issue | Status |
|---|---|
| #3 F-24 guide cost | Already fixed on main by `72a62a2` (`MAX_ANSWER` 2000, `max_tokens` 2048). Can be closed. |
| #1 F-27 hidden travel history | **Still open.** Murad's `634c347` fixed seeded feed authors, not this. Not fixed overnight; spec below. `stash@{0}` left untouched. |
| #4 F-16 `zeroshock.app` | Native share/QR only (web uses the real origin). Not demo-relevant; fix with `EXPO_PUBLIC_WEB_URL` after the demo. |
| #2, #5, #7 | Keys, auth and backend items; not safe for an overnight change. |

### F-27 spec (ready to run after the demo)

Why not overnight: `public_profiles.travel_history` is the only server copy of a user's history (restored on
sign-in). Blanking it while hidden, as the stash test expects, would delete real data on other devices.

1. Migration: `alter table profiles add column if not exists travel_history jsonb not null default '[]'` (owner-only RLS
   already); backfill from `public_profiles` with `update profiles p set travel_history = pp.travel_history from public_profiles pp where pp.id = p.id`.
2. Trigger `before insert or update on public_profiles`: `if not new.show_travel_history then new.travel_history := '[]'`; backfill `update public_profiles set travel_history = '[]' where show_travel_history = false`.
3. Client (`mobile/src/lib/publicProfileSync.ts`): write the real list to `profiles.travel_history`; restore own history from `profiles`, not `public_profiles`.
4. Finish the stash test (`supabase/tests/database.test.js`): update as the owner H, not A; assert anon reads `[]` while hidden and the owner still reads the list from `profiles`.

## Found during QA (not fixed)

- Samoa's festival photo (`eventPhotos`, Wikimedia `Sasa dance performance, ASB Polyfest.jpg`) returns 404. It also shows broken in Explore events for Samoa. The brochure falls back to its typographic cover.

## 30-second demo script (for Anar bəy)

1. Open the app → **Culture** (on `dev`: **Explore → Culture**). Pair: Azerbaijan → Japan.
2. Tap **View as Brochure** (pill under the blue route card).
3. Desktop: the tri-fold spread. Point out cover and quick facts → culture shocks, Do/Don't, phrases → real Tokyo restaurants.
4. Click **Download PNG**: the A4 brochure image downloads. Optionally **Print / PDF**.
5. Switch the language to **AZ** (Profile → Preferences), reopen: the same brochure in Azerbaijani.
6. On a phone: swipe 1 / 3 → 3 / 3, tap **Full spread**, then **Share**.

## 2-minute morning checklist (Toghrul)

- [ ] `gh pr view feat/view-as-brochure`: Draft, MERGEABLE, diff is 13 files with the brochure only.
- [ ] Look at `~/Other/coding/zeroshock-overnight-2026-12-07/2-desktop-brochure-spread.png` and `5-exported-az-to-jp.png`.
- [ ] Decide with Emin: merge this into `main` before or after `dev` → `main` (resolution above is two lines).
- [ ] After merging, check the Vercel preview: Culture → View as Brochure → Download PNG.
- [ ] Optional: close #3 (fixed by `72a62a2`).

## Phase 3: Poll posts (spec only, not built)

Not started by anyone (no branch, PR or code). Not built overnight: Community changed every day from Dec 5 to Dec 7
(Murad on `main`; `communitySync.ts` and `social.ts` also changed on `dev`), so a poll feature would collide
with active work the night before the demo. Suggested owner: Murad. Branch `feat/community-polls` off `main` **after** `dev` is merged.

1. **Migration** (additive, follows `20261207000000_community_social.sql` patterns):
   - `alter table community_posts add column if not exists poll jsonb` → `{ "question": text, "options": [text, 2..4], "closes_at": timestamptz|null }`, with a check constraint on `jsonb_array_length(poll->'options') between 2 and 4`.
   - `create table post_poll_votes (post_id uuid references community_posts on delete cascade, user_id uuid references auth.users on delete cascade, option_index smallint not null, created_at timestamptz default now(), primary key (post_id, user_id))`.
   - RLS: select for everyone; insert/update/delete only `user_id = auth.uid()`; a trigger rejects `option_index` out of range or a vote after `closes_at`.
2. **Client:** add `poll?: { question; options; closesAt? }` to the post type; a "Poll" toggle in `CreatePostModal` (2–4 options, 80 characters each); a `PollBlock` in `PostCard` showing percentage bars after voting; guests vote locally (store) like likes do today; strings in AZ/EN/RU.
3. **Seed:** one poll post in `communityPosts.ts` ("Best first stop in Baku?") so the feature can be shown offline.
4. **Tests:** pglite tests in `supabase/tests/database.test.js` (one vote per user, out-of-range rejected, others can't vote as you); a pure tally helper with a Node test.
