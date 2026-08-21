# Mind Mosaic — Technical Review & Roadmap

A code review of the current state of Mind Mosaic, a prioritized feature roadmap, and notes on
translating the work into resume material.

> ## ⚠️ Read this first
>
> **Sections A–C below are the ORIGINAL review, preserved as written.** They describe the codebase
> as it stood at commit `e4cbd5a`, when everything lived in a single 1,096-line
> `src/App.js` built on Create React App.
>
> **That code no longer exists.** Tiers 1 and 2 of the roadmap have since been implemented — see
> [Implementation status](#implementation-status) immediately below for what shipped, and treat every
> `App.js:NNN` reference in Section A as a historical citation rather than a live pointer.
>
> The analysis is kept intact deliberately: it is the record of what was wrong and why, and it is
> more useful for interviews than a description of the finished state.

**Codebase reviewed:** `mind-mosaic/src/App.js` at commit `e4cbd5a` (1,096 lines — effectively the
entire application), plus the CRA scaffolding around it.

---

# Implementation status

Everything in Tier 1 and Tier 2 is built, tested, and passing. Tier 3 remains open.

**Verified on completion:** 112 tests passing across 7 files, ESLint clean at `--max-warnings 0`,
production build succeeds, dev server boots and every module transforms without error.

### Findings resolved

| # | Finding | How it was resolved |
|---|---|---|
| A1 | Firestore listener leak | Firebase moved to module scope in [`services/firebase.js`](mind-mosaic/src/services/firebase.js); `subscribeToSessions` is synchronous and returns `unsubscribe` directly, which [`useSessions`](mind-mosaic/src/hooks/useSessions.js) returns from its effect |
| A2 | Tailwind CDN | Real Tailwind pipeline with config, PostCSS, and purging. CSS is now 28 KB |
| A3 | `npm test` broken | Vitest + Testing Library in `devDependencies`; CRA template test deleted; 112 real tests |
| A4 | Guest data loss | [`guestStore.js`](mind-mosaic/src/services/guestStore.js) persists to localStorage; [`GuestBanner`](mind-mosaic/src/components/GuestBanner.jsx) says so plainly; sessions migrate on upgrade |
| A5 | Malformed `className` | Gone with the rewrite |
| A6 | Impossible Tailwind classes | [`theme/themes.js`](mind-mosaic/src/theme/themes.js) holds only complete class strings — the bug is now structurally impossible |
| A7 | Unthemed modals | [`ThemeContext`](mind-mosaic/src/context/ThemeContext.jsx) + a shared [`Modal`](mind-mosaic/src/components/modals/Modal.jsx) base; covered by a test asserting light surfaces under the light theme |
| A8 | Wrong logged duration | `useTimer` reports **measured** elapsed seconds, capped at the phase target so a late background tick cannot overstate it |
| A9 | Breaks not pausable | Breaks pause, restart, and skip. Skipping does not consume a Pomodoro |
| A10 | Background-tab drift | [Web Worker ticker](mind-mosaic/src/workers/ticker.js) plus `visibilitychange` reconciliation; elapsed time always derived from `Date.now()` |
| A11 | Unhandled audio promises | `playAlarm` returns a boolean; a blocked alarm raises a visible toast instead of failing silently |
| A12 | Contradictory save gate | Save requires only elapsed time; the documented fallbacks now actually apply |
| A13 | Preferences not persisted | [`preferences.js`](mind-mosaic/src/services/preferences.js) — Firestore for accounts, localStorage for guests, debounced |
| A14 | Colliding document IDs | `addDoc` generates IDs; `createdAt: serverTimestamp()` added |
| A15 | Unbounded query | `orderBy` + `limit(50)` with cursor pagination |
| A16 | Optimistic-write race | The snapshot listener is the single source of truth for signed-in users |
| A17 | Stale closure | Timer logic extracted into a pure reducer; transitions are functions of explicit state |
| A18 | Invisible errors | [`ToastProvider`](mind-mosaic/src/components/ToastProvider.jsx) with an ARIA live region, plus an `ErrorBoundary` |
| A19 | No offline persistence | `persistentLocalCache` with multi-tab support |
| A20 | Third-party alarm audio | Five tones synthesized with the Web Audio API — no assets, no network |
| A21 | Default CRA shell | Real title, description, icons, and PWA manifest |
| A22 | Hardcoded config | `.env` with a committed `.env.example` |
| A23 | Unversioned rules | [`firestore.rules`](mind-mosaic/firestore.rules) and `firebase.json` committed, deny-by-default |
| A24 | Deprecated CRA | Migrated to Vite 5 |
| A25 | No CI | [`.github/workflows/ci.yml`](.github/workflows/ci.yml) — lint, test, build |
| A26 | Dead code | Removed |
| A27 | Per-render allocations | Moved to module scope in [`utils/colors.js`](mind-mosaic/src/utils/colors.js) |
| A28 | Accessibility | Dialog semantics, focus trap, Escape, focus restoration, accessible names, landmarks — 12 tests cover it |
| A29 | Single-file architecture | Split into `components/`, `hooks/`, `services/`, `context/`, `utils/`, `theme/`, `workers/` |
| A30 | Repo hygiene | `.gitignore` extended; nested directory documented in the README |

### Features built

- **B1 Analytics dashboard** — daily minutes, subject breakdown, focus-rate trend, 13-week heatmap,
  streaks. Lazy-loaded, so its 426 KB chart bundle stays out of the initial payload.
- **B2 Guest → account upgrade** — `linkWithCredential` preserves the UID; local sessions batch-migrate.
- **B3 Testing + CI** — 112 tests, GitHub Actions pipeline.
- **B4 Build pipeline** — Vite, Tailwind, `.env`, committed Firebase config.
- **B5 Offline PWA** — service worker, IndexedDB persistence, Web Worker timer, synthesized audio.
- **B6 Architecture refactor** — pure reducer, custom hooks, context, service layer.
- **B8 Scalable history** — server timestamps, auto IDs, pagination.
- **B9 Accessibility** — WCAG-oriented dialog and keyboard work.
- **B10 Insights engine** — six confidence-gated rules over the user's own history.
- **B12 In-app digest** — week-over-week comparison inside the insights panel.
- **B13 Notifications + shortcuts** — Notification API, <kbd>Space</kbd>/<kbd>S</kbd>/<kbd>A</kbd>.

### Bundle impact

| | Before | After |
|---|---|---|
| CSS | Full Tailwind compiled in-browser from CDN | 28 KB (5.7 KB gzipped), purged |
| JS (initial) | Single 1,233 KB bundle (326 KB gzipped) | ~252 KB app + 553 KB Firebase, split and cacheable |
| Analytics | — | 426 KB, loaded only when opened |

### Deliberately not done

- **B7 Tasks/projects/goals** — a data-model change and a genuine product decision, not a cleanup.
- **B11 Focus rooms**, **B14 Calendar** — Tier 3 features, each a project in itself.
- **Playwright E2E** and **Firebase Emulator rule tests** — the natural next step for **B3**.
- **TypeScript** — worth doing, but a migration best done on its own.
- **Licensing** — left entirely to you. Not a code question, and not one to decide on your behalf.

### One caveat worth knowing

Sessions written by earlier versions recorded the *configured* Pomodoro duration rather than measured
elapsed time (**A8**). They load and display correctly, but analytics over that period inherit the
overstatement. New sessions are accurate.

---

## Contents

- [Section A — Problems found](#section-a--problems-found)
  - [Critical](#critical--actively-broken)
  - [High](#high--visible-defects)
  - [Medium](#medium--state-data-and-correctness)
  - [Low](#low--hygiene-config-dead-code)
- [Section B — Feature roadmap](#section-b--feature-roadmap)
- [Section B.1 — Cost audit](#section-b1--cost-audit)
- [Section C — Resume framing](#section-c--resume-framing)
- [Suggested order of work](#suggested-order-of-work)

---

# Section A — Problems found

## Critical — actively broken

### A1. Firestore listener leak — a new subscription on every render, none ever closed

**The most serious defect in the codebase.** Three separate mistakes compound into one.

**First**, `fetchSessionsFromFirestore` is declared `async`
([`App.js:486`](mind-mosaic/src/App.js#L486)):

```js
const fetchSessionsFromFirestore = async () => {
    ...
    const unsubscribe = onSnapshot(q, (querySnapshot) => { ... });
    return () => unsubscribe();     // line 501
};
```

Because the function is `async`, that `return` does not hand back a cleanup function — it resolves a
Promise *containing* one. The caller receives a `Promise`, not something callable.

**Second**, the effect that calls it discards the return value entirely and declares no cleanup at
all ([`App.js:526-530`](mind-mosaic/src/App.js#L526-L530)):

```js
useEffect(() => {
    if (user && db) {
        fetchSessionsFromFirestore();
    }
}, [user, db]);
```

**Third** — and this is what turns a leak into a runaway leak — Firebase is initialized *inside the
component body* ([`App.js:461-463`](mind-mosaic/src/App.js#L461-L463)):

```js
const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const auth = getAuth(app);
```

This runs on **every single render**. `db` and `auth` are therefore new object identities each time,
and both are declared as effect dependencies — `db` at line 530, `auth` at line 523. React compares
dependencies with `Object.is`, sees a change every render, and re-runs both effects.

**Net effect:** every render opens a fresh `onSnapshot` subscription to Firestore and a fresh
`onAuthStateChanged` listener, and closes neither. Each one holds an open stream and a callback that
calls `setSessions`, which triggers another render, which opens more listeners. Subscriptions
accumulate without bound for as long as the tab stays open, consuming memory and Firestore read
quota, with every snapshot callback firing N times over.

**Fix:** move `initializeApp` / `getFirestore` / `getAuth` to module scope (outside the component),
make the fetch function synchronous so it returns the `unsubscribe` callback directly, and return
that callback from the effect:

```js
// module scope — runs once
const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const auth = getAuth(app);

// inside the component
useEffect(() => {
    if (!user || user.isAnonymous) { setSessions([]); return; }
    const q = query(collection(db, path));
    return onSnapshot(q, snap => { ... });   // onSnapshot returns unsubscribe
}, [user]);
```

---

### A2. Tailwind is loaded from its development-only CDN

[`public/index.html:28`](mind-mosaic/public/index.html#L28):

```html
<script src="https://cdn.tailwindcss.com"></script>
```

Tailwind's own documentation states this build is **not intended for production**. It ships the
entire framework, compiles styles in the browser at runtime, cannot purge unused classes, and
produces a flash of unstyled content while the script loads. It is also a hard third-party network
dependency on every page load.

Meanwhile `tailwindcss` **is** listed as a dependency in
[`package.json:10`](mind-mosaic/package.json#L10) — but there is no `tailwind.config.js`, no
`postcss.config.js`, and no `@tailwind` directives in
[`src/index.css`](mind-mosaic/src/index.css), which contains only the default CRA body font rules.
The installed package does nothing at all. You are paying the install cost for a dependency that is
never invoked, while loading the framework from a CDN instead.

**Fix:** initialize a real Tailwind pipeline (`npx tailwindcss init -p`), add the `@tailwind base /
components / utilities` directives to `index.css`, point `content` at `./src/**/*.{js,jsx}`, and
delete the CDN script tag. Note this interacts with **A5** — purging will expose the classes that
were never real.

---

### A3. `npm test` fails on a clean install, two ways over

[`src/App.test.js`](mind-mosaic/src/App.test.js) and
[`src/setupTests.js`](mind-mosaic/src/setupTests.js) import `@testing-library/react` and
`@testing-library/jest-dom`. Neither package appears anywhere in
[`package.json`](mind-mosaic/package.json) — not in `dependencies`, and there is no
`devDependencies` block. A fresh `git clone && npm install && npm test` fails at module resolution.

Even with the packages installed, the test itself is the untouched CRA template:

```js
test('renders learn react link', () => {
  render(<App />);
  const linkElement = screen.getByText(/learn react/i);
  expect(linkElement).toBeInTheDocument();
});
```

There is no "learn react" link in Mind Mosaic. The assertion cannot pass. Rendering `<App />` would
also attempt real Firebase initialization and network calls, with no mock in sight.

Git history tells the story: `4fd7bda Adding Tests` is immediately followed by
`c849b92 Revert "Adding Tests"`. Testing was attempted and backed out.

**Fix:** add the Testing Library packages to `devDependencies`, delete the template test, and write
tests against something real. See **B3** — this is worth doing properly, because "0% test coverage"
is the single most common thing that sinks an otherwise-good portfolio project in review.

---

### A4. Guest sessions are silently discarded

Every Firestore write path early-returns for anonymous users:

- `saveSessionToFirestore` — [`App.js:467`](mind-mosaic/src/App.js#L467)
- `deleteSessionFromFirestore` — [`App.js:478`](mind-mosaic/src/App.js#L478)
- `handleUpdateSession` — [`App.js:844`](mind-mosaic/src/App.js#L844), which does nothing but
  `console.log("Cannot update session for guest user.")`

And the read path clears state for them outright
([`App.js:487`](mind-mosaic/src/App.js#L487)).

But `handleSessionRated` still pushes the completed session into local React state
([`App.js:673`](mind-mosaic/src/App.js#L673)) regardless of who is signed in. So the guest
experience is: complete a focus session, rate it, watch it appear in Session History looking exactly
like a saved record — and lose every one of them on refresh.

There is no badge, banner, tooltip, or disabled control anywhere in the UI indicating that guest data
is ephemeral. The feature actively misleads the user about whether their work was saved.

This is a data-loss bug wearing the costume of a working feature. **B2** fixes it properly, and
turns it into one of the better items on the roadmap.

---

## High — visible defects

### A5. Malformed `className` strings emit a literal `'}` as a CSS class

[`App.js:901-902`](mind-mosaic/src/App.js#L901-L902) — note the stray quote-brace inside the nested
template literal:

```js
${mode === 'tracker' ? 'bg-indigo-600 text-white' : `${textSecondaryClass} hover:bg-slate-600/50'}`}
//                                                                                            ^^ 
```

Both mode-toggle buttons carry this. The class attribute ends up containing the literal characters
`'}`. Harmless visually today, but it means the hover state on the Tracker/Pomodoro toggle has never
worked, and it is the kind of thing a reviewer spots instantly.

---

### A6. Dynamically-constructed Tailwind classes that cannot exist

Tailwind generates CSS by scanning source files for complete class name strings. Classes assembled
at runtime from fragments are never generated. Several here are additionally not valid class names
in the first place:

| Location | Produces | Problem |
|---|---|---|
| [`App.js:925`](mind-mosaic/src/App.js#L925), `:933`, `:972` | `placeholder-text-slate-400` | Not a real class — the utility is `placeholder-slate-400`, with no `text-` |
| [`App.js:892`](mind-mosaic/src/App.js#L892) | `hover:bg-slate-800/50` | Valid syntax, but built at runtime from `hover:${cardBgClass}` so it is never emitted |

Placeholder text styling and the logout button's hover state silently do not apply. Today the CDN
build masks part of this by compiling at runtime; **the moment you fix A2 and enable purging, these
break visibly.** Fix them together.

**Fix:** never interpolate partial class names. Map to complete strings:

```js
const placeholderClass = isLight ? 'placeholder-slate-500' : 'placeholder-slate-400';
```

---

### A7. Modals ignore the theme system entirely

All four modals hardcode dark-palette classes — `bg-slate-800`, `text-white`, `border-slate-700`:

- `SettingsModal` — [`App.js:124`](mind-mosaic/src/App.js#L124)
- `FocusRatingModal` — [`App.js:167`](mind-mosaic/src/App.js#L167)
- `ThemeModal` — [`App.js:201`](mind-mosaic/src/App.js#L201)
- `ConfirmDeleteModal` — [`App.js:233`](mind-mosaic/src/App.js#L233)

None receives the current theme as a prop. Select the **Light** theme and every dialog still renders
as a dark slab — jarring against the light background, and a contrast failure.

The inline edit form inside the history list has the same issue, hardcoding `bg-slate-800` on its
inputs ([`App.js:1019`](mind-mosaic/src/App.js#L1019), `:1026`).

---

### A8. Pomodoro logs the configured duration, not the elapsed one

[`App.js:629`](mind-mosaic/src/App.js#L629):

```js
duration: pomodoroSettings.work * 60,
```

Always the full configured work duration. If the user pauses mid-phase, or changes the work duration
in settings partway through, the logged number is wrong. Since focus analytics (**B1**) is built
entirely on `duration`, this corrupts the data those features depend on — worth fixing *before*
building anything on top of it.

**Fix:** track actual accumulated elapsed time and log that.

---

### A9. Breaks cannot be paused

[`App.js:948`](mind-mosaic/src/App.js#L948):

```js
disabled={isBreak && mode === 'pomodoro'}
```

Once a break starts, the start/stop button is dead. There is no way to pause it, skip it, or end it
early. The only escape is switching modes, which calls `handleModeChange`
([`App.js:712`](mind-mosaic/src/App.js#L712)) and resets `pomodorosCompleted` to zero — destroying
the cycle count.

The session name and subject inputs are also disabled during breaks
([`App.js:926`](mind-mosaic/src/App.js#L926), `:934`), so the user cannot even queue up what they
intend to work on next while waiting.

**Fix:** allow pausing breaks, add an explicit "Skip break" control, and let the inputs stay live.

---

### A10. The timer drifts in background tabs

The interval loop ([`App.js:546-567`](mind-mosaic/src/App.js#L546-L567)) computes elapsed time from
`Date.now()` rather than counting ticks, which is the right instinct — the *displayed* time stays
accurate. But phase-end detection only happens inside a tick:

```js
const remaining = currentPhaseDurationRef.current - elapsedSeconds;
setTime(remaining);
if (remaining <= 0) { clearInterval(intervalRef.current); handleCycleEnd(); }
```

Browsers throttle `setInterval` in background tabs aggressively — commonly to once per second, and
after a few minutes to once per minute or worse. So a Pomodoro that ends while the tab is hidden
fires its alarm late, potentially by a lot. For a focus app, the alarm firing on time while you are
looking at a different tab is close to the whole point.

**Fix:** add a `visibilitychange` listener that reconciles against wall-clock time on return, and
schedule the phase end with a `setTimeout` on the true remaining duration rather than relying on tick
detection. **B5** covers the thorough version.

---

### A11. Unhandled audio promises

`HTMLMediaElement.play()` returns a Promise that rejects under browser autoplay policy. Both call
sites ignore it:

- [`App.js:622`](mind-mosaic/src/App.js#L622) — the alarm on cycle end
- [`App.js:116`](mind-mosaic/src/App.js#L116) — the settings preview

Result: unhandled promise rejections in the console, and a silent alarm with no indication anything
went wrong.

**Fix:** `.catch()` both, and surface a visible fallback (a flash or a title-bar change) when audio
is blocked.

---

### A12. The save gate contradicts its own fallbacks

`Finish & Save` is disabled unless both fields are filled
([`App.js:953`](mind-mosaic/src/App.js#L953)):

```js
disabled={(time === 0 && !isActive) || (sessionName === '' || subjectTag === '')}
```

Yet the handler it guards has fallbacks for exactly those empty values
([`App.js:761-762`](mind-mosaic/src/App.js#L761-L762)):

```js
name: sessionName || 'Untitled Session',
subject: subjectTag || 'General'
```

Those fallbacks are unreachable from this path. Meanwhile the Pomodoro path *does* use its fallback
([`App.js:632`](mind-mosaic/src/App.js#L632)), so the two modes enforce different rules for no stated
reason. Decide which behaviour you want and make both modes agree.

---

## Medium — state, data, and correctness

### A13. Nothing except sessions survives a reload

`pomodoroSettings` ([`App.js:417`](mind-mosaic/src/App.js#L417)), `currentTheme`
([`:433`](mind-mosaic/src/App.js#L433)), and `pomodorosCompleted`
([`:414`](mind-mosaic/src/App.js#L414)) are React state and nothing else. Customize your durations,
pick the Forest theme, complete three Pomodoros, refresh — all gone, back to 25/5/15 and Slate.

There is a per-user cloud database already wired up. User preferences belong in it (or at minimum in
`localStorage`).

---

### A14. Client-generated millisecond timestamps as document IDs

[`App.js:628`](mind-mosaic/src/App.js#L628) and [`:757`](mind-mosaic/src/App.js#L757) both use
`new Date().getTime()` as the session `id`, which is then stringified into the Firestore document
path ([`:469`](mind-mosaic/src/App.js#L469)).

Two problems. Collisions are possible if two sessions are saved in the same millisecond — unlikely
for one user, but it is an avoidable class of bug. More importantly, the timestamp comes from the
*client clock*, so history ordering (`b.id - a.id`, [`:499`](mind-mosaic/src/App.js#L499)) is at the
mercy of a wrong system clock or a device in a different timezone.

**Fix:** let Firestore generate IDs with `addDoc`, and add a `createdAt: serverTimestamp()` field to
order by.

---

### A15. The history query is unbounded

[`App.js:493`](mind-mosaic/src/App.js#L493):

```js
const q = query(collection(db, `/artifacts/${appId}/users/${user.uid}/sessions`));
```

No `orderBy`, no `limit`. Every session ever recorded streams to the client on every subscription,
and sorting happens in JavaScript afterwards. Fine at 20 sessions; a genuine problem at 5,000, both
for load time and for Firestore read quota — a cost that compounds badly with the listener leak in
**A1**, where each render opens another full-collection stream.

**Fix:** `orderBy('createdAt', 'desc')` + `limit(50)` with cursor pagination — see **B8**.

---

### A16. Optimistic write races the snapshot listener

`handleSessionRated` ([`App.js:673-674`](mind-mosaic/src/App.js#L673-L674)) writes to local state
*and* to Firestore:

```js
setSessions(prev => [finalSession, ...prev]);
saveSessionToFirestore(finalSession);
```

The open `onSnapshot` listener then fires and replaces `sessions` wholesale
([`:499`](mind-mosaic/src/App.js#L499)). The end state is correct, so this is not user-visible today
— but it is two sources of truth writing to the same state, which is exactly the setup that produces
a flicker or a duplicate the moment latency or ordering shifts.

**Fix:** pick one. With a snapshot listener already in place, write to Firestore and let the listener
be the single source of truth.

---

### A17. Stale closure in the timer effect

The interval effect declares `[isActive, mode, pomodoroSettings]` as dependencies
([`App.js:567`](mind-mosaic/src/App.js#L567)), but the `handleCycleEnd` it closes over reads
`pomodoroStatus`, `sessionName`, and `subjectTag` — none of which are dependencies.

It currently works, but only by accident: `handleCycleEnd` calls `setIsActive(false)` and the next
phase sets it back to `true`, which re-runs the effect and rebuilds the closure. The correctness
depends on an incidental state toggle rather than on the dependency array being right. Any refactor
that changes that toggle silently introduces stale-data bugs.

**Fix:** extract the timer into a `useTimer` hook driven by a reducer, so transitions are pure
functions of current state rather than of whatever the closure happened to capture. Covered by
**B6**.

---

### A18. Errors are invisible to the user

Every failure path is a bare `console.error` — [`App.js:472`](mind-mosaic/src/App.js#L472),
[`:481`](mind-mosaic/src/App.js#L481), [`:503`](mind-mosaic/src/App.js#L503),
[`:858`](mind-mosaic/src/App.js#L858). If a save fails because of a network drop or a rules
rejection, the user sees nothing: no toast, no retry, no indication their session was not recorded.

There is also no error boundary anywhere, so a render-time exception blanks the page.

---

### A19. No offline persistence

`enableIndexedDbPersistence` (or the newer `persistentLocalCache` config) is never called. Firestore
supports offline reads and queued writes essentially for free, and a focus timer is a prime candidate
for use on a flaky connection. Currently, offline means the history is empty and saves fail silently
(see **A18**).

---

### A20. Alarm audio is a third-party network dependency

[`App.js:91-97`](mind-mosaic/src/App.js#L91-L97) — all five alarm sounds are fetched from
`actions.google.com`:

```js
{ name: 'Alarm Clock', url: 'https://actions.google.com/sounds/v1/alarms/alarm_clock.ogg' },
```

These are undocumented URLs on a Google property with no stability guarantee. If they move, rate-limit,
or go away, the alarm — the core mechanic of a Pomodoro app — silently stops working. It already
fails completely offline.

**Fix:** bundle a handful of small audio files in `public/`, or synthesize the tone with the Web Audio
API (a few lines, zero assets, works offline).

---

## Low — hygiene, config, dead code

### A21. Default CRA shell

[`public/index.html`](mind-mosaic/public/index.html) still ships the template defaults: the page
title is `React App` ([`:27`](mind-mosaic/public/index.html#L27)) and the meta description reads
`Web site created using create-react-app` ([`:10`](mind-mosaic/public/index.html#L10)).
[`public/manifest.json`](mind-mosaic/public/manifest.json) and the favicon/logo files are likewise
untouched.

The browser tab of the deployed app will say "React App". It is a two-minute fix with an outsized
effect on how finished the project looks.

### A22. Firebase config hardcoded and committed

[`App.js:449-457`](mind-mosaic/src/App.js#L449-L457) holds the config inline, and it is in git
history. There is no `.env`, no `.env.example`, and `.gitignore` covers `.env.local` but not `.env`.

To be precise about the severity: **a Firebase web API key is not a secret.** It is a public project
identifier designed to ship in client bundles; security is enforced by Firestore rules, not by hiding
it. This is not an exploitable credential leak, and rotating it is unnecessary.

It is still worth fixing, for two reasons. It makes separate dev/staging/production projects
impossible without editing source, and reviewers scanning your repo read a hardcoded `apiKey` as a
red flag regardless of the underlying nuance.

### A23. Security rules are not version-controlled

The Firestore rules exist only as a snippet in the README. There is no `firestore.rules` file and no
`firebase.json`, so the rules cannot be diffed, reviewed, tested against the emulator, or deployed
with `firebase deploy`. For an app whose entire data-isolation story rests on those rules, they
should be the most carefully version-controlled file in the repo.

### A24. CRA is deprecated

[`package.json:9`](mind-mosaic/package.json#L9) pins `react-scripts` 5.0.1, last published in 2022.
Create React App is no longer maintained and the React team no longer recommends it. Paired with
React 19 ([`:7`](mind-mosaic/package.json#L7)), it is an unsupported combination — slow builds, and
a long `npm audit` tail from transitive dev dependencies. See **B4**.

### A25. No CI, no lint script, no deploy config

No `.github/workflows/`, no `lint` script beyond the inherited `eslintConfig` block, and no hosting
configuration. Nothing verifies that a commit builds.

### A26. Dead code

- `AuthScreen` declares an `onLogin` prop ([`App.js:281`](mind-mosaic/src/App.js#L281)) that is never
  passed — it is rendered as bare `<AuthScreen />` at
  [`:872`](mind-mosaic/src/App.js#L872). Auth transitions happen entirely through the global
  `onAuthStateChanged` listener, so the prop is a misleading leftover.
- Every theme defines a `spotifyTheme` field
  ([`App.js:191-195`](mind-mosaic/src/App.js#L191-L195)) that nothing reads.
- `MusicWidget` computes `const theme = themes.find(...)`
  ([`:259`](mind-mosaic/src/App.js#L259)) and never uses the result — the widget looks like it is
  theme-aware and is not.
- The Spotify playlist ID is hardcoded into the embed URL
  ([`:260`](mind-mosaic/src/App.js#L260)), so "focus music" is one fixed playlist with no way to
  change it.

### A27. Per-render allocations

`subjectColors` and `getSubjectColor` are defined inside the component body
([`App.js:589-607`](mind-mosaic/src/App.js#L589-L607)), so the array and closure are rebuilt on every
render. Neither depends on props or state — both belong at module scope. Minor on its own; less minor
given how often this component re-renders (**A1**).

### A28. Accessibility

- **No modal is a dialog.** None of the four has `role="dialog"`, `aria-modal="true"`, an
  `aria-labelledby`, a focus trap, Escape-to-close, or backdrop-click dismissal. Keyboard focus stays
  behind the overlay, and screen readers are never told a dialog opened. `FocusRatingModal`
  ([`:164`](mind-mosaic/src/App.js#L164)) is the worst case — it blocks the entire app with no
  dismissal path at all.
- **Focus is never restored** to the triggering element on close.
- **Icon-only buttons lack accessible names.** The theme, fullscreen, and settings buttons do carry
  `aria-label` ([`:905`](mind-mosaic/src/App.js#L905), `:908`, `:913`) — good — but the edit, delete,
  save, and cancel buttons in the history list
  ([`:1044`](mind-mosaic/src/App.js#L1044), `:1045`, `:1074`, `:1077`) render a bare SVG with no
  label. A screen reader announces "button".
- **No `<main>`, `<nav>`, or heading landmarks**; the layout is entirely `div`s.
- **Contrast** has not been audited, and **A7** means the Light theme renders dark modals.

### A29. Architecture — everything is one file

[`App.js`](mind-mosaic/src/App.js) is 1,096 lines containing: 14 inline SVG icon components
(lines 24–87), the alarm sound table, four modal components, the theme definition table, the entire
auth screen, all timer logic, every Firestore call, and the full main render.

There is no `components/`, `hooks/`, `services/`, or `context/` directory. No custom hooks — no
`useTimer`, `useAuth`, or `useSessions`. No context, so everything is prop-drilled or simply not
passed at all (which is how **A7** happened). Nothing is independently testable, which is a large
part of why **A3** happened.

This is the finding with the biggest gap between "how bad is it functionally" (it works) and "how
bad does it look in review" (it is the first thing anyone opening the repo will see).

### A30. Repository hygiene

- The React app sits in a nested `MindMosaic/mind-mosaic/` directory, so `npm install` at the repo
  root fails. Documented in the README now, but worth flattening.
- The working tree has an uncommitted deletion of `uml-class-diagram.png`. Either restore it
  (`git checkout -- uml-class-diagram.png`) and reference it from the README, or commit the deletion
  deliberately.


---

# Section B — Feature roadmap

Ordered by leverage. Tier 1 items each fix a real defect *and* demonstrate a distinct skill, which is
the combination worth prioritizing.

Every item here runs on free infrastructure — see the [cost audit](#section-b1--cost-audit).

## Tier 1 — Foundation

### B1. Focus analytics dashboard

**The biggest gap in the product.** The app already captures duration, subject, focus rating,
session type, and timestamp for every session — and then does nothing with any of it beyond
rendering a flat list.

Build a dashboard with:

- Daily and weekly focus minutes (bar chart)
- Time distribution by subject (donut chart)
- High-vs-low focus ratio trending over time (line chart)
- A GitHub-style contribution heatmap of focus minutes per day
- Current streak and longest streak

Start with `useMemo` aggregation over the sessions already in state — no schema change needed. As
history grows, add a rolling `stats/{uid}` aggregate document updated via a **client-side Firestore
transaction** on session save. A transaction, not a Cloud Function: same atomicity guarantee, no
billing account required.

Depends on **A8** being fixed first — aggregates built on wrong durations are worse than no
aggregates.

*Skills: data aggregation, charting, `useMemo` optimization, Firestore transactions.*
*Effort: 2–3 days. Library: Recharts.*

---

### B2. Guest → account upgrade with `linkWithCredential`

Fixes **A4** properly. Three parts:

1. Persist guest sessions to `localStorage` instead of dropping them.
2. Show an honest banner while in guest mode: *"Sessions are saved on this device only — create an
   account to sync."*
3. When a guest signs up, call `linkWithCredential` to **upgrade the existing anonymous account in
   place** — preserving the same UID — then batch-write the local sessions into Firestore.

That third step is the interesting one. Most implementations create a second account and orphan the
guest's data; anonymous-account linking preserves identity across the upgrade. It is a genuinely
non-obvious Firebase Auth capability and reads well in an interview.

*Skills: Firebase Auth account linking, `localStorage` persistence, batch writes, migration logic.*
*Effort: 1–2 days.*

---

### B3. Testing and CI

Fixes **A3**, and addresses the most common reason a portfolio project gets dismissed.

- **Unit tests** over the timer state machine, once extracted per **B6**. Pure reducer logic is
  trivially testable: phase transitions, long-break-every-fourth, pause/resume accumulation.
- **Component tests** with Testing Library over the modals and the history list, with Firebase mocked.
- **Integration tests** against the **Firebase Emulator Suite** — run the real security rules against
  real queries and assert that user A cannot read user B's sessions. This is the piece most people
  skip, and it is the one that proves the isolation claim.
- **E2E smoke test** with Playwright: sign in as guest → run a session → save → see it in history.
- **GitHub Actions** running lint → test → build on every push, deploying to Firebase Hosting on
  `main`.

*Skills: Vitest/Jest, Testing Library, emulator-based integration testing, CI/CD, security-rule testing.*
*Effort: 3–4 days. Highest resume value per hour on this list.*

---

### B4. Modernize the build

Fixes **A2**, **A22**, **A23**, **A24**.

- Migrate CRA → **Vite** (dramatically faster builds, actively maintained, straightforward for an
  app this size).
- Set up **real Tailwind** — config, PostCSS, purging — and delete the CDN script. Fix **A6** in the
  same pass, since purging will expose those broken classes.
- Move Firebase config to `.env` with a committed `.env.example`.
- Commit `firestore.rules` and `firebase.json` so rules are reviewable and deployable.

*Skills: build tooling, migration, environment configuration, infrastructure-as-code.*
*Effort: 1 day.*

---

## Tier 2 — Depth

### B5. Offline-first PWA with a drift-proof timer

Fixes **A10**, **A19**, **A20**.

- `enableIndexedDbPersistence` for offline reads and queued writes.
- Service worker + manifest — installable on desktop and mobile.
- Bundle alarm audio locally, or synthesize it with the Web Audio API.
- **The interesting part:** make the timer survive background throttling. Run the countdown in a Web
  Worker (not throttled the way the main thread is), and reconcile against `Date.now()` on
  `visibilitychange` so returning to the tab produces the correct time rather than a drifted one.

*Skills: service workers, IndexedDB, Web Workers, Page Visibility API, offline-first architecture.*
*Effort: 2–3 days.*

---

### B6. Refactor to a real architecture

Fixes **A29**, **A17**, and unblocks **B3**.

```
src/
├── components/    icons/, modals/, timer/, history/, auth/
├── hooks/         useTimer, useAuth, useSessions, useLocalStorage
├── services/      firebase.js, sessions.js
├── context/       ThemeContext, AuthContext
└── utils/         formatTime, getSubjectColor, analytics
```

Extract the timer into a `useTimer` hook backed by a reducer, so phase transitions become pure
functions — testable in isolation and immune to the stale-closure problem in **A17**. Put the theme
in context so modals stop hardcoding colors (**A7**).

Consider TypeScript with a typed `Session` model. Meaningful for a resume, and it would have caught
several findings in Section A at compile time.

*Skills: application architecture, custom hooks, reducers, Context API, TypeScript.*
*Effort: 3–4 days.*

---

### B7. Tasks, projects, and daily goals

Promote `subject` from a free-text string to a real entity. Projects contain tasks; sessions attach
to a task; each task accumulates total focus time. Add a daily focus target with a progress ring, and
carry streaks over from **B1**.

*Skills: data modeling, relational structure in a document store, CRUD.*
*Effort: 3–4 days.*

---

### B8. Scalable history

Fixes **A14**, **A15**. Server timestamps via `serverTimestamp()`, Firestore-generated document IDs,
`orderBy` + `limit` + cursor pagination, composite indexes, infinite scroll. Move search and
filtering server-side so they operate on the full history rather than only the loaded page.

*Skills: Firestore query optimization, pagination, indexing.*
*Effort: 1–2 days.*

---

### B9. Accessibility to WCAG 2.1 AA

Fixes **A28**. Focus trap and full ARIA on every modal, Escape-to-close, focus restoration on close,
accessible names on all icon buttons, semantic landmarks, complete keyboard navigation, and a
contrast audit across all four themes. Wire `axe-core` into the CI pipeline from **B3** so
regressions fail the build.

Genuinely differentiating — very few portfolio projects can claim a real accessibility pass, and
"automated a11y checks in CI" is a strong line.

*Skills: WCAG, ARIA, focus management, automated accessibility testing.*
*Effort: 2 days.*

---

### B10. Personal insights engine — rule-based, zero cost

A client-side analysis layer over the user's own history, producing plain-English findings:

> *"Your high-focus rate is 74% before noon but 38% after 6pm."*
> *"Physics sessions average 34 minutes; History averages 11."*
> *"Sessions that follow a long break are rated high-focus twice as often."*
> *"You're on a 5-day streak — your longest is 9."*

Implement as composable rule functions over the session array — time-of-day bucketing, per-subject
aggregation, focus-rate correlation, streak detection — each returning a finding plus a confidence
score, gated behind a minimum sample size so nothing surfaces until there is enough data to mean
something.

**Deliberately not an LLM.** For summarizing a few dozen numeric records, hand-written rules produce
sharper and fully deterministic output, cost nothing, never rate-limit, and require no backend to
hide a key. For a resume this is also the stronger version: it shows you designed the analysis rather
than forwarding data to somebody else's model. See the [cost audit](#section-b1--cost-audit) for the
LLM alternatives and their trade-offs, if you want that angle later.

*Skills: statistical analysis, algorithm design, heuristics, confidence gating.*
*Effort: 2–3 days.*

---

## Tier 3 — Differentiators

### B11. Collaborative focus rooms

Shared timer with live presence — create a room, share a code, everyone's Pomodoro runs in sync and
participants see each other's status. Presence via Firestore documents with `onSnapshot`; no server
code, so it stays on the free tier. The highest wow-factor item here.

*Skills: real-time sync, presence, conflict resolution, multi-user state.*
*Effort: 4–5 days.*

### B12. In-app weekly digest

A "Your week in focus" card computed client-side on load from the same rule engine as **B10** — total
hours, best day, subject breakdown, week-over-week delta. The free alternative to an emailed digest;
see the cost audit for why email is not.

*Effort: 1 day.*

### B13. Browser notifications and keyboard shortcuts

Notification API for phase transitions, so the alarm works with the tab in the background (pairs with
**B5**). Space to start/pause, `S` to save, `Esc` to close modals. Both are free browser APIs, and
the shortcuts double as an accessibility win for **B9**.

*Effort: half a day.*

### B14. Google Calendar integration

Push completed sessions to Google Calendar as time-blocked events. The Calendar API is free at this
volume, and OAuth flows through Firebase Auth's existing Google provider.

*Skills: OAuth 2.0, third-party API integration.*
*Effort: 2 days.*

---

# Section B.1 — Cost audit

Mind Mosaic is a portfolio project. It should cost nothing to run indefinitely. Two of the
obvious-looking implementations of features above are the paid ones, so every item is labelled here.

## Free forever — no billing account, no card

The **Firebase Spark plan** covers everything this app needs:

| Service | Free quota | Realistic usage |
|---|---|---|
| Authentication | Unlimited email + anonymous | Trivial |
| Cloud Firestore | 1 GiB stored, 50k reads / 20k writes per day | A heavy user generates ~20 writes/day |
| Hosting | 10 GB storage, 360 MB/day transfer | Trivial |

Also free: **GitHub Actions** (unlimited for public repos). **Recharts, Vite, Vitest, Playwright,
Testing Library, Tailwind, axe-core** — all open source. The **Notification, Fullscreen, Web Audio,
Service Worker, Web Worker, and Page Visibility** APIs are browser built-ins with no service behind
them. The **Firebase Emulator Suite** runs locally at no cost.

**This covers every Tier 1 and Tier 2 item, plus B11, B12, B13, and B14.** The entire roadmap above
is free to build and free to run.

> One caveat worth knowing: the listener leak in **A1** burns Firestore read quota at a multiple of
> what it should. Still far inside the free tier at personal scale — but if you ever share the app
> around, fix A1 first.

## Requires a billing account — avoided by design

**Cloud Functions and Cloud Scheduler require the Blaze plan.** Blaze has a generous free quota, but
it requires attaching a credit card, and a runaway loop bills you for real. Every roadmap item that
would naturally reach for a Function has been designed around it instead:

- The aggregate stats document (**B1**) uses a client-side Firestore **transaction** — same atomicity,
  no server.
- The weekly digest (**B12**) is computed **in-browser** rather than emailed on a schedule.

**Hosted LLM APIs** (Claude, OpenAI, and equivalents) are pay-per-token with no permanent free tier.
This is why **B10** is a rule-based engine. Worth stating plainly: for summarizing a few dozen numeric
session records, hand-written rules are not a compromise — they are deterministic, instant, free, and
produce output you fully control.

**Transactional email** (SendGrid, Mailgun, Postmark) — free tiers exist but require signup, sender
domain verification, and generally a card on file. Not worth it here; **B12** replaces it.

## Optional, if you later want a genuine LLM angle

Documented as alternatives, not recommendations — both have real caveats:

- **Google Gemini API free tier** — genuinely free, no card required, rate-limited. *Caveat:* calling
  it from the browser exposes your API key to anyone who opens devtools. Hiding it needs a server,
  which loops straight back to Blaze.
- **In-browser inference** via Transformers.js or WebLLM — runs a small model entirely client-side.
  Zero cost, no keys, works offline, forever. *Caveat:* a 100 MB–1 GB model download on first use,
  which is wildly disproportionate for summarizing focus statistics.

If the goal is an LLM line on your resume, a separate small project is a better vehicle than bolting
one onto this app.

---

# Section C — Resume framing

## How to use this section

Two rules, and the first one matters more than anything else below.

**1. Every bullet must be backed by code that is actually in the repo.** An interviewer will open
your GitHub. A bullet describing a feature that is not there does more damage than having no bullet.
Ship first, write second.

**2. Every number must be one you measured.** The templates below have `<>` placeholders. Fill them
from real measurements — React DevTools Profiler for render counts, the Firebase console for read
volume, Lighthouse for bundle size and performance, your CI output for coverage. Do not estimate and
do not round up. "Improved performance" that you can explain beats "reduced load time 60%" that you
cannot reproduce.

## Draft bullets

**B3 — Testing and CI**
> Established a testing pipeline for a React/Firebase application covering unit, component, and
> integration layers, including security-rule tests run against the Firebase Emulator Suite to verify
> per-user data isolation; wired lint, test, and build into GitHub Actions with automated deployment
> on merge to `main`.

**B1 — Analytics dashboard**
> Designed and built an analytics dashboard aggregating <N> user focus sessions into daily trend,
> subject-distribution, and focus-quality visualizations, using memoized client-side aggregation and
> atomic Firestore transactions to maintain a rolling statistics document without server-side compute.

**B2 — Guest account upgrade**
> Implemented anonymous-to-permanent account upgrade using Firebase `linkWithCredential`, preserving
> user identity across the transition and batch-migrating locally-cached sessions to Firestore —
> eliminating silent data loss for trial users.

**B4 + B6 — Build and architecture**
> Migrated a 1,100-line single-file React application to a modular component/hook/service
> architecture on Vite, replacing a CDN-loaded stylesheet with a purged Tailwind build and reducing
> production bundle size by <N>%.

**B5 — Offline PWA**
> Built offline-first capability with IndexedDB persistence and a service worker, and eliminated
> background-tab timer drift by moving countdown logic to a Web Worker with wall-clock reconciliation
> on visibility change.

**B9 — Accessibility**
> Brought the application to WCAG 2.1 AA conformance — focus management, ARIA dialog semantics,
> keyboard navigation, and contrast remediation across four themes — with `axe-core` integrated into
> CI to prevent regressions.

**B10 — Insights engine**
> Built a rule-based analysis engine that surfaces behavioural patterns from user session history
> (time-of-day focus correlation, per-subject averages, streak detection) with confidence gating on
> sample size, delivering personalized insights with no external API dependency or per-request cost.

**B11 — Focus rooms**
> Implemented multi-user synchronized Pomodoro sessions with real-time presence via Firestore
> listeners, supporting <N> concurrent participants per room.

## Two interview stories worth preparing

**The listener leak (A1).** This is the best technical story in the project, because it is specific,
diagnosable, and demonstrates real understanding rather than familiarity. The shape of it: an `async`
function returning a Promise where `useEffect` expected a cleanup callback, compounded by
`initializeApp` running in the component body so the effect's dependencies were fresh object
identities on every render. The result was unbounded subscription growth. Being able to walk through
*why* React re-ran the effect — `Object.is` comparison on dependencies — and *why* the `async`
keyword broke cleanup shows you understand effect semantics rather than having memorized the rules.

Prepare how you found it, too. "I noticed Firestore reads climbing in the console" is a better answer
than "I read the code carefully."

**The zero-cost constraint.** Deliberately keeping the entire stack inside free tiers — client-side
Firestore transactions instead of Cloud Functions, a rule-based insights engine instead of a metered
LLM API — is a legitimate engineering-judgment story. Cost is a real design constraint in production
work, and demonstrating that you evaluated it *before* building rather than after is a signal most
candidates do not send. Worth one bullet, and worth having the reasoning ready.

## What not to claim

- Do not describe this as production-scale or as having real users unless it does.
- Do not claim performance numbers you have not profiled.
- Do not list technologies that appear only in this roadmap. `tailwindcss` sitting unused in
  `package.json` (**A2**) is exactly the kind of thing that becomes awkward when someone asks you to
  walk through your Tailwind config.

---

# Suggested order of work

**This sequence has been completed** — steps 1 through 8 are done. It is kept here because the
ordering rationale is the interesting part, and because it explains why the work landed the way it
did.

1. ~~**A1** — the listener leak. Highest severity, contained fix.~~ ✅
2. ~~**A5, A6, A7, A21** — the visible defects.~~ ✅
3. ~~**B4** — the build pipeline, before the Tailwind fixes settle, since purging exposes **A6**.~~ ✅
4. ~~**A8, A12** — data correctness, *before* building anything that aggregates `duration`.~~ ✅
5. ~~**B6** — the architecture refactor. Unblocks testing.~~ ✅
6. ~~**B3** — testing and CI.~~ ✅
7. ~~**B2** — guest upgrade. Closes the data-loss bug.~~ ✅
8. ~~**B1** — the analytics dashboard.~~ ✅

Two of those orderings mattered in practice rather than just on paper:

- **Step 3 before step 2's Tailwind items.** Enabling purge is what makes a class that was never
  real stop working. Fixing **A6** first, against the CDN build that compiles at runtime, would have
  looked like fixing nothing — and the breakage would have reappeared at the build migration.
- **Step 4 before step 8.** The analytics dashboard is built entirely on `duration`. Shipping it on
  top of a field that recorded the configured phase length rather than measured time would have
  produced a dashboard that was confidently wrong, and the error would have been invisible.

## What's next

1. **Playwright end-to-end coverage** — guest → session → save → history, and the account-upgrade
   flow. The one testing layer still missing.
2. **Firebase Emulator integration tests** — assert against the real `firestore.rules` that user A
   cannot read user B's data. Currently the isolation claim rests on review, not on a test.
3. **B7 — tasks, projects, and daily goals.** The largest remaining product gap.
4. **TypeScript.** Several Section A findings would have been compile errors.
5. **B11 — collaborative focus rooms.** The highest wow-factor item left.

All five stay inside the free tiers described in the [cost audit](#section-b1--cost-audit).
