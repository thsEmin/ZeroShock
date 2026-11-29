# ZeroShock — Bridge Your Journey

Travel and relocation companion that removes culture shock: compare cultural norms before
you fly, find familiar or local food, follow optimised transit routes, ask a 24/7 AI guide,
and see transparent prices (local + home currency) everywhere. Azerbaijani, English and Russian.

## Repository layout

| Path | What it is |
|---|---|
| `mobile/` | Expo (React Native) app — web + Android from one codebase |
| `country pairs/` | Cultural comparison data; `npm run data` in `mobile/` bundles it into the app |
| `supabase/` | Database migrations and Edge Functions: `guide` (Claude-powered RAG guide), `fx` (exchange rates), `places`, `events`, `transit` (live data), `inbound-email`, `alerts` (flights and notifications), `delete-account`; tests in `supabase/tests` |
| `DEPLOY.md` | How to run locally and deploy for free (Vercel, EAS, Supabase) |
| `Medeni_Beledci_Spesifikasiya.docx` | Product spec (Azerbaijani) |
| `theme/`, `app-state/` | Early drafts — superseded by `mobile/src/theme` and `mobile/src/state` |

## Quick start

```bash
cd mobile
npm install
npm run web        # http://localhost:8081
npx expo start     # scan the QR code with Expo Go
```

Without keys the app runs on bundled cultural comparisons and Tokyo sample data, with guest sign-in.
To connect Supabase and Claude, follow `DEPLOY.md`.
