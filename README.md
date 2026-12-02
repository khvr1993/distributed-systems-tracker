# DS Tracker

A mobile-first tracker for a 26-week distributed systems study plan (135 study-only sessions across 6 phases: concepts, failure case studies, and Sunday teach-backs — no labs or builds). Pick a faster pace and the same plan finishes in roughly 15, 11, or 7 weeks. No accounts, no backend, no build step — your progress stays in your browser and the app works offline.

## What's inside

- **Today** — a 2-minute flashcard (reveal, then *Again* or *Got it*, with spaced repetition), the day's sessions, overdue catch-up list, current streak, overall progress ring, plus an expandable study reference link, 1-tap Socratic AI prompt, note, and 1–5 confidence rating on every session.
- **Plan** — all 26 weeks grouped by phase; check off any session early or late.
- **Progress** — overall completion, current/best streak, 26×7 heatmap, and the 26-week roadmap by phase.
- **Setup** — pace and schedule, calendar reminders, JSON backup/import (notes and confidence included), Socratic AI tutor setup, install, and reset. Replace and reset keep a snapshot you can undo.
- **Learning log** — notes and confidence ratings feed a weak-topics list on Today, including the Sunday teach-back.
- **Primary papers** — 14 sessions that introduce a core idea also link the original paper (Dynamo, Raft, SSI, Spanner, Percolator, HLC, and more) as a second *Paper* link in the study guide.
- **Daily flashcard** — one card per plan session (135 total), authored in plain English: a question, a short answer, and a "go deeper" link to the session's reference. Cards are independent of plan progress, so a broken study streak never blocks them. See [Flashcards](#flashcards).
- **Socratic AI Tutor** — each session includes a `socratic-tutor` prompt; install the skill from [janestreet/agent_skills](https://github.com/janestreet/agent_skills/tree/master/socratic-tutor). In Command Code, invoke `/socratic-tutor` and paste the session prompt after it; the prompt also tells other agents how to fall back if the skill is unavailable.

The plan covers: networking (IP/OSI/DNS/TCP/UDP, REST/GraphQL/gRPC, WebSockets/SSE, proxies, load balancing), time and ordering, CAP/PACELC/availability/scalability, consensus (Paxos/Raft), storage (block/file/object, B-Tree/LSM), replication, partitioning/sharding/federation, SQL/NoSQL/normalization/transactions, queues/pub-sub/Kafka/EDA/event sourcing/CQRS, scheduling, coordination, failure patterns, idempotency, performance/caching, rate limiting/API gateway, observability, containers/deployment, disaster recovery, security (OAuth/OIDC/SSO/TLS/mTLS), then two advanced weeks — Raft in depth (snapshots, joint consensus, leases, ReadIndex), Zab/VR/flexible quorums, chain replication/CRAQ, BFT; snapshot isolation and write skew, SSI, MVCC/2PL/OCC, Calvin/Spanner TrueTime/Percolator, hybrid logical clocks, CRDTs — plus a capstone and case studies (URL Shortener, WhatsApp, Twitter, Netflix, and Uber).

## Run locally

```bash
npm start
# http://localhost:4173
```

Or any static server, e.g. `python3 -m http.server 4173`.

## Use it on your phone (GitHub Pages)

1. Create a GitHub repository and push this folder.
2. Repo **Settings → Pages → Build and deployment**: source **Deploy from a branch**, branch **main**, folder **/ (root)**, save.
3. Open `https://<your-user>.github.io/<repo>/` on your phone.
4. Install it: iPhone Safari **Share → Add to Home Screen**; Android menu **Install app**.
5. Open **Setup → Schedule** and pick your pace and start date (a Monday works best).

No build or CI is required for hosting. Everything is static.

## Pick your pace

The plan is the same 26 weeks of content on every pace; what changes is how many sessions land on one calendar day. The teach-back stays with its week.

| Pace | Sessions per day | Days off | Length |
| --- | --- | --- | --- |
| Standard | 1 | Sat (teach-back Sun) | 26 weeks |
| Focused | 2 | Weekends | about 15 weeks (≈108 days) |
| Accelerated | 2 | none | about 11 weeks (78 days) |
| Intensive | 3 | none | about 7.5 weeks (52 days) |

Focused and Accelerated land inside a 60–120 day window at 2 hours a day; Intensive is 3 hours a day. **Setup → Schedule** shows the exact end date for the pace and start date you picked. Changing the pace re-dates every session, including calendar exports, and completed items stay checked.

## Daily use

- Open the app and check off today's session from **Today**, or browse **Plan** to work ahead.
- Progress saves automatically in `localStorage` on that device.
- Open a session's study guide to add a one-line note and rate confidence 1–5; low-confidence topics surface in the weak-topics list before the Sunday teach-back.
- Use **Setup → Backup** to move data between phones/browsers.
- Each session includes the 60-minute daily ritual: learn 30 min, recall 15 min, note 15 min. Friday adds a postmortem; the week ends with a 60-minute teach-back (Sunday on Standard, the last study day of the week on faster paces). Saturday is unscheduled on Standard.
- Sessions marked with a **Paper** link point at the original publication; skim the abstract and figures if the full text is heavy.

## Reminders

A static site cannot schedule OS notifications while it is closed — that requires a push server and VAPID keys, and iOS only allows web push for installed PWAs. The two reliable options below are built in.

### Option A — Calendar alerts (recommended)

1. Open **Setup → Reminders**.
2. Tap **Export remaining** (or **Export full plan**).
3. Import the downloaded `.ics` file into Apple/Google Calendar.

Every session becomes a calendar event with a **10-minute alert**, its estimated duration, the week/context, and a link back to the app. Re-export whenever you move your start date or want to top up after checking items off. Stable event IDs mean most calendar apps update existing events instead of duplicating them. Reminder times come from the Schedule settings.

### Option B — Daily push via ntfy + GitHub Actions (optional)

The repo includes [`.github/workflows/reminder.yml`](.github/workflows/reminder.yml) and [`scripts/reminder.mjs`](scripts/reminder.mjs), which push the day's sessions to your phone at a fixed time using [ntfy](https://ntfy.sh) (free, no account).

1. Install the ntfy app (iOS/Android) and subscribe to a private topic, e.g. `ds-tracker-7f3k9x`.
2. In the GitHub repo: **Settings → Secrets and variables → Actions**:
   - **Secret** `NTFY_TOPIC` = your topic.
   - **Variables**
     - `START_DATE` = plan start date, e.g. `2026-12-01` (required).
     - `PACE` = `standard`, `focused`, `accelerated`, or `intensive` (optional; defaults to `standard`). Must match the pace chosen in the app, or the push names the wrong sessions.
     - `APP_URL` = your Pages URL (optional, used as the tap-through link).
     - `TZ_OFFSET` = e.g. `+05:30` (required for correct "today"; defaults to UTC).
     - `NTFY_SERVER` = alternative server (optional; defaults to `https://ntfy.sh`).
3. Enable workflows on the **Actions** tab. Scheduled workflows only run on the default branch.
4. Default schedule is **02:30 UTC ≈ 08:00 IST**; edit the cron in the workflow if needed.
5. Test immediately with **Actions → Daily study reminder → Run workflow**.

Limitations: this sends the day's scheduled sessions; it can't know which items you checked because progress is stored only on your device. It is a nudge, not a sync service. The push also includes the flashcard for the first session of the day; the app may show a different card if you have due reviews or have already seen that one.

## Flashcards

- The card at the top of **Today** is the smallest unit of study: read the question, think of your answer, tap to reveal, then rate it.
- **Again** brings the card back tomorrow. **Got it** schedules it in 3, 7, 16, 35, 70, then 150 days.
- One new card is introduced per day, in plan order. Due reviews come first and are unlimited; when more than one is due you can stop after any card with *Done for today*.
- The card streak counts days with at least one rating, separately from the session streak.
- Progress lives in `localStorage` and is included in JSON backup/import and in the undo snapshot for replace/reset.
- To edit cards, change `FLASHCARDS` in `js/flashcards.js` (keys are session ids) and bump `CACHE_NAME` in `sw.js`. `npm test` checks that every session has a card.

## Testing

```bash
npm test
```

Validates the session data (counts, unique IDs, phase coverage, date math, 60-minute budget), the pace schedules, the paper links, and the `.ics` generator. CI runs the same check on every push and pull request via `.github/workflows/test.yml`.

## Project structure

```
index.html               app shell
css/styles.css           mobile-first UI, dark/light themes
js/plan-data.js          the 26-week plan (edit here to customize)
js/app.js                views, scheduling, streaks, check-ins, settings
js/study-guides.js      per-session reference link, paper link, summary, Socratic prompt
js/flashcards.js        135 flashcards + spaced-repetition scheduler
js/store.js              localStorage settings/progress/flashcards
js/util.js               date + download helpers
js/schedule.js           pace → calendar dates for every session
js/ics.js                calendar export (sessions on the same day get successive times)
sw.js                    offline cache (PWA)
manifest.webmanifest     installable app metadata
scripts/reminder.mjs      ntfy push script
scripts/self-check.mjs    data/calendar self-check
.github/workflows/reminder.yml
.github/workflows/test.yml   CI self-check
LICENSE                   MIT
```

If you edit the plan or anything cached, bump `CACHE_NAME` in `sw.js` so installed phones pick up the new version.

## Privacy

No accounts, analytics, or network calls from the app. Progress and settings live in `localStorage`; exports happen locally. The ntfy workflow is entirely optional and sends only the day's public plan text.
