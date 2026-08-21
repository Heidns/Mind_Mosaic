# Mind Mosaic 🧩

A dual-mode focus tracker that lets you piece together your working day — a structured Pomodoro
timer for disciplined intervals, and an open-ended stopwatch for the work that refuses to fit into
25-minute boxes. Every session is rated, tagged, synced to the cloud, and fed into a focus analytics
dashboard that tells you when you actually work best.

Built with React 19, Vite, Tailwind CSS, and Firebase.

[![CI](https://github.com/Heidns/Mind_Mosaic/actions/workflows/ci.yml/badge.svg)](https://github.com/Heidns/Mind_Mosaic/actions/workflows/ci.yml)

---

## Demo

> **No public deployment yet.** Run it locally with the steps below — it takes about a minute.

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
- Installable PWA with offline persistence
- Five alarm tones synthesized with the Web Audio API — no external assets, works offline
- Optional desktop notifications on phase change
- Keyboard shortcuts: <kbd>Space</kbd> start/pause, <kbd>S</kbd> save, <kbd>A</kbd> analytics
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
| `npm run build` | Production bundle into `build/` |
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

### Hosting (optional)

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

Preferences live alongside at `/artifacts/{appId}/users/{uid}/meta/preferences`.

---

## Testing

```bash
npm test
```

112 tests covering the timer state machine (phase transitions, pause accumulation, drift under
background throttling), the analytics aggregations, the insights rules and their confidence gating,
guest storage including quota and private-browsing failures, dialog accessibility (focus trap,
Escape, focus restoration, theming), and the history list's search, filter, and edit behaviour.

The timer is a pure reducer with pure selectors, so its logic is tested without rendering anything
or mocking a clock.

---

## Project structure

```
src/
├── components/     UI, grouped by feature (analytics, auth, history, modals, timer)
├── context/        ThemeContext
├── hooks/          useAuth, useSessions, usePreferences, useTimer, useTicker, timerReducer
├── services/       firebase, sessions, preferences, guestStore
├── theme/          theme token definitions
├── utils/          analytics, insights, alarm, formatTime, colors, authErrors
└── workers/        ticker worker
```

---

## Known limitations

- **Older sessions from earlier versions** load and display normally, but were written with the
  configured Pomodoro duration rather than measured elapsed time, so their `duration` may overstate
  actual focus time. Analytics computed over that period inherit the inaccuracy.
- The Spotify embed requires a network connection; everything else works offline.
- Search and focus filtering apply to loaded sessions; paginating past the first page while a filter
  is active is not yet supported (the "Load older" control hides in that case rather than paging the
  wrong set).
- No end-to-end test suite yet — see the roadmap.

---

## Roadmap

Detailed and prioritized in **[implementation.md](implementation.md)**, which also carries a cost
audit keeping the whole stack inside free tiers. Next up: tasks and daily goals, collaborative focus
rooms with live presence, Playwright end-to-end coverage, and Firebase Emulator integration tests
for the security rules.

---

## Author

**Dhruv Chaturvedi**

- LinkedIn — `<add your profile URL>`
- GitHub — `<add your profile URL>`

---

## License

Released under the MIT License.
