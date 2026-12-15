# ZeroShock status

Last updated: 2026-12-16. Update at milestones (PR opened/merged, issue closed, priority change), not after every commit.

## Goal now
Current task: the desktop version of the web app (PR #11). It is done when the owner (thsEmin) reviews and merges PR #11 and redeploys zeroshock.vercel.app.
The open issues below are tracked as a to-do list and backlog for later work; they are not part of this task.

## In review
| PR | What | Checked |
|---|---|---|
| [#11](https://github.com/thsEmin/ZeroShock/pull/11) `feat/desktop-layout` | Desktop layout at ≥1024px: side rail, multi-column Home/Explore, Route map + side panel, wider Community feed. Phones unchanged. | `npm test` 10/10, `tsc` clean, `expo lint` clean, screenshots at 1920×1080, 1366×768, 390×844; `vbs-scan-security` PASS (0 findings). Not checked: signed-in Profile on desktop, Android build. |

## To do (label `todo`, in this order)
| # | Priority | Issue | Note |
|---|---|---|---|
| [#1](https://github.com/thsEmin/ZeroShock/issues/1) | P1 | Hidden travel history still readable through the API (F-27) | Privacy leak; first |
| [#3](https://github.com/thsEmin/ZeroShock/issues/3) | P2 | Guide function allows expensive requests (F-24) | Costs money |
| [#5](https://github.com/thsEmin/ZeroShock/issues/5) | P2 | OAuth accounts confirm delete/freeze by typing the shown email (F-06) | |
| [#4](https://github.com/thsEmin/ZeroShock/issues/4) | P2 | Android profile link and QR point to zeroshock.app (F-16) | |

## Backlog (label `backlog`)
| # | Priority | Issue | Note |
|---|---|---|---|
| [#2](https://github.com/thsEmin/ZeroShock/issues/2) | P1 risk | Android release APK has no Google Maps key (F-21) | Blocked: needs a key only the owner can create |
| [#7](https://github.com/thsEmin/ZeroShock/issues/7) | — | QA backlog: lower-priority findings | |
| [#12](https://github.com/thsEmin/ZeroShock/issues/12) | P3 | Home hero animation runs every frame on web, even on other tabs | Likely part of the TV slowness; not measured |

Each fix: its own branch and PR with `Fixes #N` in the body, so the issue closes on merge.

## Decisions
- 2026-12-15: Desktop layout is a real multi-column layout, not a centered phone column (the 560px column already existed and was the "phone view" complaint). Breakpoint 1024px (`mobile/src/lib/layout.ts`).
- 2026-12-15: Opening the site on a TV browser is not a requirement; presentations use a laptop or phone over HDMI.

## Known gaps / hardening
- Catalog `website` URLs open without an `http/https` scheme check (`mobile/src/lib/confirm.ts:48`). Only the service role/ETL writes them today. See the scan report in `vbsec-reports/` (gitignored, local only).

## Docs
- QA audit: `docs/QA_REPORT_2026-12-04.md`
- Brochure handoff: `docs/OVERNIGHT_HANDOFF_2026-12-07.md`
- Run and deploy: `DEPLOY.md`
