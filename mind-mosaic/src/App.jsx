import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Analytics } from '@vercel/analytics/react';
import { ThemeProvider, useTheme } from './context/ThemeContext';
import { ToastProvider, useToast } from './components/ToastProvider';
import { useAuth } from './hooks/useAuth';
import { useSessions } from './hooks/useSessions';
import { useTasks } from './hooks/useTasks';
import { usePreferences } from './hooks/usePreferences';
import { useTimer } from './hooks/useTimer';
import { MODES } from './hooks/timerReducer';
import { AuthScreen } from './components/auth/AuthScreen';
import { TimerCard } from './components/timer/TimerCard';
import { SessionHistory } from './components/history/SessionHistory';
import { TaskPanel } from './components/tasks/TaskPanel';
import { GuestBanner } from './components/GuestBanner';
import { MusicWidget } from './components/MusicWidget';
import { SettingsModal } from './components/modals/SettingsModal';
import { ThemeModal } from './components/modals/ThemeModal';
import { FocusRatingModal } from './components/modals/FocusRatingModal';
import { ConfirmDeleteModal } from './components/modals/ConfirmDeleteModal';
import { UpgradeAccountModal } from './components/modals/UpgradeAccountModal';
import { playAlarm, primeAudio } from './utils/alarm';
import { loadGuestSessions } from './services/guestStore';

// The dashboard pulls in the whole charting library and sits behind a toggle most sessions never
// touch — loading it on demand keeps it out of the initial bundle.
const AnalyticsDashboard = lazy(() =>
  import('./components/analytics/AnalyticsDashboard').then((m) => ({
    default: m.AnalyticsDashboard,
  }))
);

/**
 * The workspace, for a signed-in (or guest) user.
 *
 * `auth` and `preferences` are passed in rather than re-derived here: calling `useAuth()` in two
 * components would open two auth listeners, which is the class of bug this rewrite exists to
 * remove.
 */
function Workspace({ auth, preferencesApi }) {
  const theme = useTheme();
  const toast = useToast();
  const { user, isGuest, actions: authActions } = auth;
  const { preferences, update: updatePreferences } = preferencesApi;

  const onSessionsError = useCallback((message) => toast.error(message), [toast]);
  const {
    sessions,
    loading: sessionsLoading,
    hasMore,
    loadingMore,
    actions: sessionActions,
  } = useSessions(user, { onError: onSessionsError });

  const {
    tasks,
    loading: tasksLoading,
    stats: taskStats,
    actions: taskActions,
  } = useTasks(user, { onError: onSessionsError });

  const [sessionName, setSessionName] = useState('');
  const [subjectTag, setSubjectTag] = useState('');
  const [pendingSession, setPendingSession] = useState(null);
  const [sessionToDelete, setSessionToDelete] = useState(null);
  const [openModal, setOpenModal] = useState(null); // 'settings' | 'theme' | 'upgrade' | null
  const [showAnalytics, setShowAnalytics] = useState(false);
  const [showTasks, setShowTasks] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [activeTaskId, setActiveTaskId] = useState(null);
  const [isFullScreen, setIsFullScreen] = useState(false);

  // Derived rather than stored, so a task that is deleted or completed elsewhere stops being the
  // active one without needing a separate cleanup path.
  const activeTask = useMemo(
    () => tasks.find((t) => t.docId === activeTaskId && !t.done) ?? null,
    [tasks, activeTaskId]
  );

  /** Picking a task to focus on also seeds the session name, which is almost always what you want. */
  const handleSetActiveTask = useCallback((task) => {
    setActiveTaskId(task?.docId ?? null);
    if (task) setSessionName(task.text);
  }, []);

  // Session metadata read from inside the phase-end callback. A ref avoids rebuilding that callback
  // (and with it the timer effect) on every keystroke.
  const metaRef = useRef({ sessionName, subjectTag, activeTask });
  metaRef.current = { sessionName, subjectTag, activeTask };

  // Bridges the cycle between handlePhaseEnd and the timer it belongs to.
  const timerRef = useRef(null);

  /** A Pomodoro phase ran out. Work phases become a session to rate; breaks roll straight on. */
  const handlePhaseEnd = useCallback(
    ({ elapsedSeconds, wasWork }) => {
      const played = playAlarm(preferences.alarmId, preferences.volume);
      if (!played) {
        // Autoplay was blocked — say so rather than letting the user assume they were alerted.
        toast.notify('Phase complete — your browser blocked the alarm sound.', 'info');
      }

      if (
        preferences.notificationsEnabled &&
        typeof Notification !== 'undefined' &&
        Notification.permission === 'granted'
      ) {
        try {
          new Notification(wasWork ? 'Work session complete' : 'Break over', {
            body: wasWork ? 'Time for a break.' : 'Back to it.',
            icon: '/logo192.png',
          });
        } catch {
          /* some browsers only permit notifications from a service worker context */
        }
      }

      if (wasWork) {
        setPendingSession({
          id: Date.now(),
          duration: elapsedSeconds,
          date: new Date().toISOString(),
          type: 'Pomodoro',
          name: metaRef.current.sessionName.trim() || 'Pomodoro Session',
          subject: metaRef.current.subjectTag.trim() || 'General',
          taskId: metaRef.current.activeTask?.docId ?? null,
        });
      } else {
        timerRef.current?.actions.advance({ autoStart: true });
      }
    },
    [preferences.alarmId, preferences.volume, preferences.notificationsEnabled, toast]
  );

  const timer = useTimer({ settings: preferences, onPhaseEnd: handlePhaseEnd });
  timerRef.current = timer;

  /** Tracker mode: Finish & Save. */
  const handleSaveTracker = useCallback(() => {
    const elapsed = timerRef.current.elapsedSeconds;
    if (elapsed <= 0) return;
    // Target Tracker explicitly: the two timers are independent, so an untargeted action would
    // apply to whichever mode happens to be on screen.
    timerRef.current.actions.pause(MODES.TRACKER);
    setPendingSession({
      id: Date.now(),
      duration: elapsed,
      date: new Date().toISOString(),
      type: 'Tracker',
      name: metaRef.current.sessionName.trim() || 'Untitled Session',
      subject: metaRef.current.subjectTag.trim() || 'General',
      taskId: metaRef.current.activeTask?.docId ?? null,
    });
  }, []);

  /** Focus rating chosen — persist, then continue the cycle. */
  const handleRate = useCallback(
    async (focusLevel) => {
      const session = pendingSession;
      setPendingSession(null);
      if (!session) return;

      await sessionActions.add({ ...session, focusLevel });

      // Credit the time to whatever task was being worked on, so each task accumulates a real
      // focus total rather than the two features living side by side.
      if (session.taskId) {
        await taskActions.logFocus(session.taskId, session.duration);
      }

      setSessionName('');
      setSubjectTag('');

      if (session.type === 'Pomodoro') {
        // advance() always targets Pomodoro — a phase can end while the Tracker is on screen.
        timerRef.current.actions.advance({ autoStart: true });
      } else {
        timerRef.current.actions.clear(MODES.TRACKER);
      }
    },
    [pendingSession, sessionActions, taskActions]
  );

  const handleConfirmDelete = useCallback(async () => {
    const target = sessionToDelete;
    setSessionToDelete(null);
    if (target) await sessionActions.remove(target.docId);
  }, [sessionToDelete, sessionActions]);

  const handleUpgrade = useCallback(
    async (email, password) => {
      const { migrated } = await authActions.signUp(email, password);
      toast.success(
        migrated > 0
          ? `Account created — ${migrated} session${migrated === 1 ? '' : 's'} synced to the cloud.`
          : 'Account created. Your sessions now sync across devices.'
      );
    },
    [authActions, toast]
  );

  const toggleFullScreen = useCallback(() => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch((err) => {
        toast.error(`Could not enter fullscreen: ${err.message}`);
      });
    } else {
      document.exitFullscreen?.();
    }
  }, [toast]);

  useEffect(() => {
    const onChange = () => setIsFullScreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onChange);
    return () => document.removeEventListener('fullscreenchange', onChange);
  }, []);

  // Unlock the audio context on first interaction, so the first alarm isn't silently blocked.
  useEffect(() => {
    const prime = () => primeAudio();
    window.addEventListener('pointerdown', prime, { once: true });
    window.addEventListener('keydown', prime, { once: true });
    return () => {
      window.removeEventListener('pointerdown', prime);
      window.removeEventListener('keydown', prime);
    };
  }, []);

  // Keyboard shortcuts. Ignored while typing, and while any dialog is open.
  useEffect(() => {
    const onKeyDown = (event) => {
      const tag = event.target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      if (pendingSession || openModal) return;

      if (event.code === 'Space') {
        event.preventDefault();
        timerRef.current.actions.toggle();
      } else if (event.key.toLowerCase() === 's') {
        if (timerRef.current.state.mode === MODES.TRACKER) {
          event.preventDefault();
          handleSaveTracker();
        }
      } else if (event.key.toLowerCase() === 'a') {
        setShowAnalytics((prev) => !prev);
      } else if (event.key.toLowerCase() === 't') {
        setShowTasks((prev) => !prev);
      } else if (event.key.toLowerCase() === 'h') {
        setShowHistory((prev) => !prev);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleSaveTracker, pendingSession, openModal]);

  // Live document title, so a backgrounded tab still shows the countdown.
  useEffect(() => {
    const mins = Math.floor(timer.seconds / 60);
    const secs = String(timer.seconds % 60).padStart(2, '0');
    document.title = timer.state.running
      ? `${mins}:${secs} — ${timer.isBreak ? 'Break' : 'Focus'} · Mind Mosaic`
      : 'Mind Mosaic — Focus Tracker';
  }, [timer.seconds, timer.state.running, timer.isBreak]);

  const background = timer.isBreak ? theme.breakBg : theme.appBg;

  return (
    <div
      className={`relative flex min-h-screen flex-col items-center overflow-x-hidden p-4 font-sans transition-colors duration-700 ${background} ${theme.text}`}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0 opacity-5"
        style={{
          backgroundImage:
            'linear-gradient(45deg, #4f46e5 25%, transparent 25%), linear-gradient(-45deg, #4f46e5 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #4f46e5 75%), linear-gradient(-45deg, transparent 75%, #4f46e5 75%)',
          backgroundSize: '20px 20px',
          backgroundPosition: '0 0, 0 10px, 10px -10px, -10px 0px',
        }}
      />

      <header className="z-20 flex w-full items-center justify-end gap-3 p-2">
        <span className={`text-xs ${theme.textMuted}`}>{isGuest ? 'Guest' : user.email}</span>
        <button
          type="button"
          onClick={() => authActions.logout()}
          className={`rounded-lg px-3 py-2 text-sm font-semibold transition-colors ${theme.textSecondary} ${theme.hoverSurface} ${theme.hoverText}`}
        >
          Log out
        </button>
      </header>

      <main className="z-10 flex w-full flex-col items-center gap-6 pb-16 pt-4">
        {isGuest && (
          <GuestBanner sessionCount={sessions.length} onSignUp={() => setOpenModal('upgrade')} />
        )}

        {/*
          A grid of uniform tracks rather than flex-wrap.

          Wrapping mismatched widths (448 / 448 / 672) left the widest panel dropping onto its own
          row where `justify-center` re-centred it independently of the row above — visibly ragged.
          Equal `auto-fit` tracks make every panel line up in a real grid at any width, and the
          browser picks the column count from the space available, so there are no breakpoints to
          keep in sync as panels open and close.
        */}
        <div className="grid w-full max-w-[1760px] grid-cols-[repeat(auto-fit,minmax(0,26rem))] items-start justify-center gap-6">
          <TimerCard
          timer={timer}
          sessionName={sessionName}
          subjectTag={subjectTag}
          onNameChange={setSessionName}
          onSubjectChange={setSubjectTag}
          onSave={handleSaveTracker}
          onOpenSettings={() => setOpenModal('settings')}
          onOpenTheme={() => setOpenModal('theme')}
          onToggleAnalytics={() => setShowAnalytics((prev) => !prev)}
          showAnalytics={showAnalytics}
          onToggleTasks={() => setShowTasks((prev) => !prev)}
          showTasks={showTasks}
          taskStats={taskStats}
          activeTask={activeTask}
          onClearActiveTask={() => handleSetActiveTask(null)}
            onToggleHistory={() => setShowHistory((prev) => !prev)}
            showHistory={showHistory}
            sessionCount={sessions.length}
            isFullScreen={isFullScreen}
            onToggleFullScreen={toggleFullScreen}
          />

          {showTasks && (
            <TaskPanel
              tasks={tasks}
              loading={tasksLoading}
              stats={taskStats}
              activeTask={activeTask}
              actions={{ ...taskActions, setActive: handleSetActiveTask }}
            />
          )}

          {showHistory && (
            <SessionHistory
              sessions={sessions}
              loading={sessionsLoading}
              hasMore={hasMore}
              loadingMore={loadingMore}
              onLoadMore={sessionActions.loadMore}
              onEdit={sessionActions.edit}
              onDelete={setSessionToDelete}
            />
          )}

          {/* Spans two tracks where there is room: it holds a two-column chart grid that would be
              cramped in a single 26rem column. */}
          {showAnalytics && (
            <div className="lg:col-span-2">
              <Suspense
                fallback={<p className={`text-sm ${theme.textMuted}`}>Loading analytics…</p>}
              >
                <AnalyticsDashboard sessions={sessions} />
              </Suspense>
            </div>
          )}
        </div>

        {/* Shortcuts existed but were documented only in the README, so nothing in the app hinted
            they were there. */}
        <p
          className={`mt-8 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-xs ${theme.textMuted}`}
        >
          {[
            ['Space', 'start / pause'],
            ['S', 'save session'],
            ['T', 'tasks'],
            ['H', 'history'],
            ['A', 'analytics'],
            ['Esc', 'close dialog'],
          ].map(([key, label]) => (
            <span key={key} className="flex items-center gap-1.5">
              <kbd className={`rounded px-1.5 py-0.5 font-mono text-[10px] ${theme.chip}`}>
                {key}
              </kbd>
              {label}
            </span>
          ))}
        </p>
      </main>

      {openModal === 'settings' && (
        <SettingsModal
          preferences={preferences}
          onSave={updatePreferences}
          onClose={() => setOpenModal(null)}
        />
      )}

      {openModal === 'theme' && (
        <ThemeModal
          currentThemeId={preferences.themeId}
          onSelect={(themeId) => updatePreferences({ themeId })}
          onClose={() => setOpenModal(null)}
        />
      )}

      {openModal === 'upgrade' && (
        <UpgradeAccountModal
          sessionCount={sessions.length}
          onUpgrade={handleUpgrade}
          onClose={() => setOpenModal(null)}
        />
      )}

      {pendingSession && <FocusRatingModal session={pendingSession} onRate={handleRate} />}

      {sessionToDelete && (
        <ConfirmDeleteModal
          sessionName={sessionToDelete.name}
          onConfirm={handleConfirmDelete}
          onCancel={() => setSessionToDelete(null)}
        />
      )}

      <MusicWidget />
    </div>
  );
}

/**
 * Owns the auth and preferences state — each hook is called exactly once for the whole app — and
 * makes the resolved theme available to everything below, including portalled dialogs.
 */
function Root() {
  const auth = useAuth();
  const preferencesApi = usePreferences(auth.user);

  // Read once, only while signed out, for the auth screen's migration hint.
  const guestSessionCount = useMemo(
    () => (auth.user ? 0 : loadGuestSessions().length),
    [auth.user]
  );

  if (auth.loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-900">
        <div
          role="status"
          aria-label="Loading"
          className="h-24 w-24 animate-spin rounded-full border-b-2 border-t-2 border-indigo-500"
        />
      </div>
    );
  }

  if (!auth.user) {
    return <AuthScreen actions={auth.actions} guestSessionCount={guestSessionCount} />;
  }

  return (
    <ThemeProvider themeId={preferencesApi.preferences.themeId}>
      <Workspace auth={auth} preferencesApi={preferencesApi} />
    </ThemeProvider>
  );
}

export default function App() {
  return (
    <ToastProvider>
      <Root />
      <Analytics />
    </ToastProvider>
  );
}
