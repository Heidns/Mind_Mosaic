import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Analytics } from '@vercel/analytics/react';
import { ThemeProvider, useTheme } from './context/ThemeContext';
import { ToastProvider, useToast } from './components/ToastProvider';
import { useAuth } from './hooks/useAuth';
import { useSessions } from './hooks/useSessions';
import { useTasks } from './hooks/useTasks';
import { usePreferences } from './hooks/usePreferences';
import { useTimer } from './hooks/useTimer';
import { useShortcuts } from './hooks/useShortcuts';
import { MODES } from './hooks/timerReducer';
import { TimerCard } from './components/timer/TimerCard';
import { SessionHistory } from './components/history/SessionHistory';
import { TaskPanel } from './components/tasks/TaskPanel';
import { AppHeader } from './components/AppHeader';
import { GuestBanner } from './components/GuestBanner';
import { PanelNav } from './components/PanelNav';
import { DayWall } from './components/mosaic/DayWall';
import { prefersReducedMotion } from './components/mosaic/mosaicUtils';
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

// Only signed-out visitors need the public page.
const Landing = lazy(() =>
  import('./components/landing/Landing').then((m) => ({ default: m.Landing }))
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
  const [panels, setPanels] = useState({ tasks: false, history: false, analytics: false });
  const lastOpened = useRef(null);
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

  // The undo message goes up straight away rather than after the write: offline, Firestore applies
  // the delete locally but does not settle the promise until the connection returns.
  const handleRemoveTask = useCallback(
    (task) => {
      taskActions.remove(task);
      toast.undo(`Deleted “${task.text}”.`, () => taskActions.restore([task]));
    },
    [taskActions, toast]
  );

  const handleClearCompleted = useCallback(() => {
    const completed = tasks.filter((t) => t.done);
    if (completed.length === 0) return;
    taskActions.clearCompleted();
    toast.undo(
      `Cleared ${completed.length} completed task${completed.length === 1 ? '' : 's'}.`,
      () => taskActions.restore(completed)
    );
  }, [tasks, taskActions, toast]);

  const togglePanel = useCallback((id) => {
    setPanels((prev) => {
      lastOpened.current = prev[id] ? null : id;
      // Panels stack on a small screen, where a long history would bury the next one.
      const roomForSeveral = window.matchMedia?.('(min-width: 1024px)').matches ?? true;
      const others = roomForSeveral ? prev : { tasks: false, history: false, analytics: false };
      return { ...others, [id]: !prev[id] };
    });
  }, []);

  // A panel that opens below the fold is brought into view; one already on screen stays put.
  useEffect(() => {
    const panel = lastOpened.current && document.getElementById(`panel-${lastOpened.current}`);
    lastOpened.current = null;
    if (panel && panel.getBoundingClientRect().top > window.innerHeight * 0.5) {
      panel.scrollIntoView?.({ behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
    }
  }, [panels]);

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

  useShortcuts({
    enabled: !pendingSession && !openModal && !sessionToDelete,
    onSpace: () => timerRef.current.actions.toggle(),
    keys: {
      s: () => {
        if (timerRef.current.state.mode === MODES.TRACKER) handleSaveTracker();
      },
      t: () => togglePanel('tasks'),
      h: () => togglePanel('history'),
      a: () => togglePanel('analytics'),
    },
  });

  // Live document title, so a backgrounded tab still shows the countdown.
  useEffect(() => {
    const mins = Math.floor(timer.seconds / 60);
    const secs = String(timer.seconds % 60).padStart(2, '0');
    document.title = timer.state.running
      ? `${mins}:${secs} — ${timer.isBreak ? 'Break' : 'Focus'} · Mind Mosaic`
      : 'Mind Mosaic — Focus Tracker';
  }, [timer.seconds, timer.state.running, timer.isBreak]);

  const background = timer.isBreak ? theme.breakBg : theme.appBg;

  const sidePanels = panels.tasks || panels.history;

  return (
    <div
      className={`relative min-h-screen pb-20 font-sans transition-colors duration-700 md:pb-0 ${background} ${theme.text}`}
    >
      <AppHeader
        className={background}
        accountLabel={isGuest ? 'Guest' : user.email}
        onLogout={() => authActions.logout()}
        onOpenTheme={() => setOpenModal('theme')}
        onOpenSettings={() => setOpenModal('settings')}
        isFullScreen={isFullScreen}
        onToggleFullScreen={toggleFullScreen}
      >
        <PanelNav open={panels} onToggle={togglePanel} tasksLeft={taskStats.remaining} />
      </AppHeader>

      <main>
        <div className="lg:flex lg:items-start">
          <div className="stage min-w-0 flex-1">
            <div className="flex min-h-[calc(100svh-9rem)] flex-col pt-1 md:min-h-[calc(100svh-4rem)]">
              <TimerCard
                timer={timer}
                sessionName={sessionName}
                subjectTag={subjectTag}
                onNameChange={setSessionName}
                onSubjectChange={setSubjectTag}
                onSave={handleSaveTracker}
                intervals={preferences}
                activeTask={activeTask}
                onClearActiveTask={() => handleSetActiveTask(null)}
                aside={
                  isGuest && (
                    <GuestBanner
                      sessionCount={sessions.length}
                      onSignUp={() => setOpenModal('upgrade')}
                    />
                  )
                }
              />
              <DayWall timer={timer} subject={subjectTag} sessions={sessions}>
                <MusicWidget />
              </DayWall>
            </div>
          </div>

          {/* Scrolls on its own, so a long history neither moves the clock nor buries Analytics. */}
          {sidePanels && (
            <div
              className={`panel-in lg:sticky lg:top-16 lg:h-[calc(100svh-4rem)] lg:overflow-y-auto lg:w-[clamp(24rem,32vw,31rem)] lg:shrink-0 ${theme.surface} ${
                panels.tasks && panels.history
                  ? 'min-[1700px]:grid min-[1700px]:w-[56rem] min-[1700px]:grid-cols-2 min-[1700px]:overflow-hidden'
                  : ''
              }`}
            >
              {panels.tasks && (
                <div id="panel-tasks" className="scroll-mt-4 lg:scroll-mt-0 min-[1700px]:overflow-y-auto">
                  <TaskPanel
                    tasks={tasks}
                    loading={tasksLoading}
                    stats={taskStats}
                    activeTask={activeTask}
                    actions={{
                      ...taskActions,
                      setActive: handleSetActiveTask,
                      remove: handleRemoveTask,
                      clearCompleted: handleClearCompleted,
                    }}
                  />
                </div>
              )}
              {panels.history && (
                <div id="panel-history" className="scroll-mt-4 lg:scroll-mt-0 min-[1700px]:overflow-y-auto">
                  <SessionHistory
                    sessions={sessions}
                    loading={sessionsLoading}
                    hasMore={hasMore}
                    loadingMore={loadingMore}
                    onLoadMore={sessionActions.loadMore}
                    onEdit={sessionActions.edit}
                    onDelete={setSessionToDelete}
                  />
                </div>
              )}
            </div>
          )}
        </div>

        {panels.analytics && (
          <div id="panel-analytics" className={`relative min-h-screen scroll-mt-16 ${theme.surface}`}>
            <Suspense
              fallback={<p className={`p-8 text-base ${theme.textMuted}`}>Loading analytics…</p>}
            >
              <AnalyticsDashboard sessions={sessions} />
            </Suspense>
          </div>
        )}
      </main>

      <footer
        className={`hidden flex-wrap items-center gap-x-6 gap-y-2 px-6 py-5 text-sm md:flex ${theme.textSecondary}`}
      >
        {[
          ['Space', 'start or pause'],
          ['S', 'save session'],
          ['T', 'tasks'],
          ['H', 'history'],
          ['A', 'analytics'],
          ['Esc', 'close dialog'],
        ].map(([key, label]) => (
          <span key={key} className="flex items-center gap-2">
            <kbd className={`rounded px-2 py-0.5 font-sans font-semibold ${theme.chip} ${theme.textPrimary}`}>
              {key}
            </kbd>
            {label}
          </span>
        ))}
      </footer>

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

  const opening = (
    <div className="flex min-h-screen items-center justify-center bg-[#12122e]">
      <div
        role="status"
        aria-label="Loading"
        className="h-16 w-16 animate-spin rounded-full border-b-2 border-t-2 border-indigo-500"
      />
    </div>
  );

  if (auth.loading) return opening;

  if (!auth.user) {
    return (
      <ThemeProvider themeId={preferencesApi.preferences.themeId}>
        <Suspense fallback={opening}>
          <Landing
            actions={auth.actions}
            guestSessionCount={guestSessionCount}
            preferences={preferencesApi.preferences}
            onPreferences={preferencesApi.update}
          />
        </Suspense>
      </ThemeProvider>
    );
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
