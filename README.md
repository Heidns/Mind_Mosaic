# Mind Mosaic 🧩

A dual-mode focus tracker that lets you piece together your working day — a structured Pomodoro
timer for disciplined intervals, and an open-ended stopwatch for the work that refuses to fit into
25-minute boxes. Every session is rated, tagged, synced to the cloud, and fed into a focus analytics
dashboard that tells you when you actually work best.

Built with React 19, Vite, Tailwind CSS, and Firebase.

[![CI](https://github.com/Heidns/Mind_Mosaic/actions/workflows/ci.yml/badge.svg)](https://github.com/Heidns/Mind_Mosaic/actions/workflows/ci.yml)

---

## Live demo

**[mind-mosaic-den.vercel.app](https://mind-mosaic-den.vercel.app)**

Deployed on Vercel from `main`. "Continue as guest" needs no sign-up — guest sessions are kept in
`localStorage` and migrate into your account if you later create one.

---

## Features

### Dual timing modes

- **Pomodoro** — customizable work / short break / long break durations and a configurable
  long-break interval. The cycle advances automatically.
- **Tracker** — an open-ended stopwatch for deep work, saved on demand.

Both modes derive elapsed time from wall-clock timestamps rather than counting interval ticks, and
the countdown runs in a **Web Worker** with reconciliation on `visibilitychange`. The result is a
timer that stays accurate — and an alarm that fires on time — even when the tab has been in the
background for hours.

Breaks can be paused, restarted, or skipped. Skipping doesn't cost you your Pomodoro count.

### Focus analytics

Every session records duration, subject, focus rating, type, and timestamp. The dashboard turns that
into:

- Daily focus minutes over a trailing two weeks
- Time distribution by subject
- High-focus rate trending over time
- A 13-week consistency heatmap with quartile-scaled intensity
- Current and longest streak

### Personal insights

A rule-based engine surfaces plain-English patterns from your own history:

> *"Your high-focus rate is 74% before noon but 38% after 6pm."*
> *"Physics sessions average 34 minutes; History averages 11."*
> *"You're on a 5-day streak — your longest is 9."*

Every rule is gated behind a minimum sample size, so nothing appears until there is enough data for
it to mean something. No AI API, no key, no per-request cost, and it works offline.

### Tasks

- Add tasks with a tag (Work / Personal / Urgent) and priority; tick off, edit inline, delete
- Filter by All / Active / Completed / High priority, with stat pills, a progress bar, and
  clear-completed
- **Linked to the timer** — pick a task to focus on and it seeds the session name; the elapsed time
  of a finished session is credited to that task through an atomic Firestore increment, so each task
  accumulates a real focus total

### Session logging

- Name and tag every session; rate focus quality (High / Low) when it ends
- Live Firestore sync — history updates across open tabs without a refresh
- Inline editing, delete with confirmation, paginated history
- Search by name or subject, filter by focus level

### Authentication

- Email and password, with password reset
- **Guest mode** backed by `localStorage`, so trial sessions survive a refresh
- **In-place account upgrade** — a guest who signs up keeps the same UID via
  `linkWithCredential`, and their local sessions migrate into Firestore automatically

### Interface

- Four themes (Slate, Ocean, Forest, Light) applied consistently, dialogs included
- Background shifts during breaks so the current phase reads from across the room
- Tasks, history, and analytics each open as a side panel, laid out in responsive columns so wide
  screens use the horizontal space instead of one long scroll
- Installable PWA with offline persistence
- Five alarm tones synthesized with the Web Audio API — no external assets, works offline
- Optional desktop notifications on phase change
- Keyboard shortcuts: <kbd>Space</kbd> start/pause, <kbd>S</kbd> save, <kbd>T</kbd> tasks,
  <kbd>H</kbd> history, <kbd>A</kbd> analytics, <kbd>Esc</kbd> close dialog
- Accessible dialogs: focus trap, Escape to close, focus restoration, full ARIA semantics
- Collapsible Spotify focus playlist

---

## Tech stack

| Layer | Choice |
|---|---|
| UI | React 19 (function components, hooks, context) |
| Build | Vite 5 |
| Styling | Tailwind CSS 3 (compiled and purged) |
| Charts | Recharts |
| Auth | Firebase Authentication |
| Database | Cloud Firestore, with IndexedDB offline persistence |
| PWA | `vite-plugin-pwa` / Workbox |
| Testing | Vitest + Testing Library |
| CI | GitHub Actions |

---

## Getting started

### Prerequisites

- Node.js 18 or newer
- A Firebase project (the free Spark plan is sufficient)

### Install and run

```bash
git clone https://github.com/Heidns/Mind_Mosaic.git
cd Mind_Mosaic/mind-mosaic
npm install
cp .env.example .env.local   # then fill in your Firebase values
npm run dev
```

> **Note the second `cd`.** The app lives in a `mind-mosaic/` subdirectory, not at the repository
> root. Running `npm install` from the root will fail.

The app runs at <http://localhost:3000>.

### Scripts

Run from inside `mind-mosaic/`:

| Command | What it does |
|---|---|
| `npm run dev` | Development server with hot reload |
| `npm run build` | Production bundle into `dist/` |
| `npm run preview` | Serve the production build locally |
| `npm test` | Run the test suite once |
| `npm run test:watch` | Test runner in watch mode |
| `npm run test:coverage` | Tests with a coverage report |
| `npm run lint` | ESLint across the project |

---

## Firebase setup

1. Create a project at the [Firebase Console](https://console.firebase.google.com/).
2. Under **Authentication → Sign-in method**, enable both **Email/Password** and **Anonymous**.
   Anonymous is required for guest mode and for the account-upgrade flow.
3. Under **Firestore Database**, create a database in production mode.
4. Register a web app to obtain your config.
5. Copy `.env.example` to `.env.local` and fill in the values:

```bash
VITE_FIREBASE_API_KEY=your-api-key
VITE_FIREBASE_AUTH_DOMAIN=your-project.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your-project-id
VITE_FIREBASE_STORAGE_BUCKET=your-project.firebasestorage.app
VITE_FIREBASE_MESSAGING_SENDER_ID=your-sender-id
VITE_FIREBASE_APP_ID=your-app-id
VITE_APP_ID=mindmosaic-dv
```

A Firebase web API key is a public project identifier, not a secret — it is designed to ship in
client bundles, and access is enforced by security rules rather than by hiding the key. It lives in
`.env` so dev and production can point at separate Firebase projects, not for secrecy.

### Deploy the security rules

Rules are version-controlled in [`firestore.rules`](mind-mosaic/firestore.rules):

```bash
npm install -g firebase-tools
firebase login
firebase deploy --only firestore:rules
```

The rules deny everything by default and permit access only where the authenticated UID matches the
document path:

```
match /artifacts/{appId}/users/{userId}/{documents=**} {
  allow read, write: if request.auth != null && request.auth.uid == userId;
}
```

---

## Deployment

Deployed on **Vercel** at [mind-mosaic-den.vercel.app](https://mind-mosaic-den.vercel.app), built
from `main`.

Project settings:

| Setting | Value |
|---|---|
| Framework preset | Vite |
| Root directory | `mind-mosaic` — the app is not at the repository root |
| Build command / output | defaults (`vite build` → `dist`) |

Add the same seven `VITE_*` variables from `.env.example` under **Settings → Environment
Variables**. They are public project identifiers rather than secrets — Vite inlines every
`VITE_`-prefixed variable into the client bundle at build time, so nothing with that prefix can ever
be hidden. Access is enforced by `firestore.rules`, not by concealing these.

One step that is easy to miss: **add the deployed domain to Firebase → Authentication → Settings →
Authorized domains**, or every sign-in attempt fails with `auth/unauthorized-domain`. Wildcards are
not accepted, so preview deployments need their own entries.

### Firebase Hosting (alternative)

```bash
npm run build
firebase deploy --only hosting
```

---

## Data model

Sessions are stored per user at:

```
/artifacts/{VITE_APP_ID}/users/{uid}/sessions/{autoGeneratedId}
```

| Field | Type | Notes |
|---|---|---|
| `id` | number | Client `Date.now()` at creation; the ordering key |
| `duration` | number | **Measured** elapsed seconds, not the configured phase length |
| `date` | string | ISO 8601 timestamp |
| `type` | string | `"Pomodoro"` or `"Tracker"` |
| `name` | string | Defaults to `"Untitled Session"` / `"Pomodoro Session"` |
| `subject` | string | Defaults to `"General"` |
| `focusLevel` | string | `"high"` or `"low"` |
| `createdAt` | timestamp | Server-side, authoritative |

Document IDs are Firestore-generated, so two sessions saved in the same millisecond can no longer
collide. Ordering uses `id` rather than `createdAt` for backwards compatibility: every historical
record has an `id`, while `createdAt` only exists on records written by this version, and ordering by
it would silently hide older sessions.

`taskId` links a session to the task it was spent on, or is `null` when none was selected.

Tasks live at `/artifacts/{VITE_APP_ID}/users/{uid}/tasks/{autoGeneratedId}`:

| Field | Type | Notes |
|---|---|---|
| `id` | number | Client `Date.now()` at creation; the ordering key |
| `text` | string | Up to 120 characters |
| `tag` | string | `"none"`, `"work"`, `"personal"`, or `"urgent"` |
| `priority` | string | `"low"`, `"medium"`, or `"high"` |
| `done` | boolean | |
| `focusSeconds` | number | Accumulated from linked sessions via atomic `increment` |
| `date` | string | ISO 8601 timestamp |
| `completedAt` | string \| null | ISO 8601 timestamp, or null while open |
| `createdAt` | timestamp | Server-side, authoritative |

Preferences live alongside at `/artifacts/{VITE_APP_ID}/users/{uid}/meta/preferences`.

Guest data mirrors both collections in `localStorage` under `mindmosaic.guest.sessions.v1` and
`mindmosaic.guest.tasks.v1`, with generated document IDs so two records created in the same
millisecond cannot collide.

---

## Testing

```bash
npm test
```

**184 tests across 12 files**, covering:

- the timer state machine — phase transitions, pause accumulation, independent per-mode state, and
  correct behaviour when a tick arrives late from a throttled background tab
- the analytics aggregations and the insights rules with their confidence gating
- task CRUD through the hook, including that a delete reaches Firestore as a document ID string
- guest storage, including quota exhaustion, private-browsing failures, and colliding timestamps
- dialog accessibility — focus trap, Escape, focus restoration, theming
- the history list's search, filter, and edit behaviour
- layout regressions, such as the clock reserving square space only when the progress ring needs it

The timer is a pure reducer with pure selectors, so its logic is tested without rendering anything
or mocking a clock.

---

## Project structure

```
src/
├── components/     UI by feature — analytics, auth, history, modals, tasks, timer
├── context/        ThemeContext
├── hooks/          useAuth, useSessions, useTasks, usePreferences, useTimer, useTicker,
│                   timerReducer (pure state machine)
├── services/       firebase, sessions, tasks, preferences, guestStore, localCollection
├── theme/          theme token definitions
├── utils/          analytics, insights, alarm, formatTime, colors, taskStyles, authErrors
└── workers/        ticker worker
```

Replaced a single 1,096-line `App.js`. Tests sit beside the modules they cover.

---

## Known limitations

- **Older sessions from earlier versions** load and display normally, but were written with the
  configured Pomodoro duration rather than measured elapsed time, so their `duration` may overstate
  actual focus time. Analytics computed over that period inherit the inaccuracy.
- The Spotify embed requires a network connection; everything else works offline.
- Search and focus filtering apply to loaded sessions; paginating past the first page while a filter
  is active is not yet supported (the "Load older" control hides in that case rather than paging the
  wrong set).
- Task filtering applies to the loaded set; tasks are fetched in a single page of 200.
- No end-to-end test suite yet, and the Firestore security rules are covered by review rather than
  by emulator tests — both on the roadmap.

---

## Roadmap

Detailed and prioritized in **[implementation.md](implementation.md)**, which also carries a cost
audit keeping the whole stack inside free tiers.

Shipped since that review: the analytics dashboard, the insights engine, the guest-to-account
upgrade, the offline PWA, the architecture refactor, the test suite and CI, and task management.

Next up: projects and daily goals on top of tasks, collaborative focus rooms with live presence,
Playwright end-to-end coverage, and Firebase Emulator integration tests asserting the security rules
actually isolate one user's data from another's.

---

## Author

**Dhruv Chaturvedi**

- LinkedIn — [linkedin.com/in/chaturvedi-dhruv](https://www.linkedin.com/in/chaturvedi-dhruv/)
- GitHub — [github.com/Heidns](https://github.com/Heidns)

---

## License

Released under the MIT License.
