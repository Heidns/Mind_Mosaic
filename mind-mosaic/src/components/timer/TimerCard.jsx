import { useTheme } from '../../context/ThemeContext';
import { formatTime } from '../../utils/formatTime';
import { MODES, PHASE_LABELS, displaySeconds, elapsedMs } from '../../hooks/timerReducer';
import {
  PlayIcon,
  PauseIcon,
  FlagIcon,
  SkipIcon,
  ResetIcon,
  SettingsIcon,
  ThemeIcon,
  FullScreenIcon,
  ExitFullScreenIcon,
  ChartIcon,
  TaskIcon,
  HistoryIcon,
  CloseIcon,
} from '../Icons';

/**
 * One side-panel toggle.
 *
 * The visible text is the accessible name, so tests and screen readers agree; the shortcut lives in
 * the tooltip and the legend at the foot of the page rather than bloating the label.
 */
function PanelToggle({ icon, label, shortcut, badge, open, onClick }) {
  const theme = useTheme();

  return (
    <button
      type="button"
      onClick={onClick}
      aria-expanded={open}
      title={`${open ? 'Hide' : 'Show'} ${label.toLowerCase()} (${shortcut})`}
      className={`flex flex-col items-center justify-center gap-1 rounded-lg border py-2.5 text-xs font-semibold transition-colors ${
        open
          ? 'border-indigo-500 bg-indigo-600 text-white'
          : `${theme.border} ${theme.textSecondary} ${theme.hoverSurface} ${theme.hoverText}`
      }`}
    >
      <span className="relative">
        {icon}
        {badge > 0 && (
          // aria-hidden so the count does not get glued onto the front of the button's name
          // ("2Tasks"); it is announced properly by the sr-only text below instead.
          <span
            aria-hidden="true"
            className="absolute -right-2.5 -top-1.5 rounded-full bg-indigo-500 px-1.5 text-[10px] font-bold text-white"
          >
            {badge > 99 ? '99+' : badge}
          </span>
        )}
      </span>
      {label}
      {badge > 0 && <span className="sr-only-text">, {badge} outstanding</span>}
    </button>
  );
}

/** Circular progress ring behind the Pomodoro countdown. */
function ProgressRing({ progress, isBreak }) {
  const radius = 130;
  const circumference = 2 * Math.PI * radius;

  return (
    <svg
      className="pointer-events-none absolute inset-0 h-full w-full -rotate-90"
      viewBox="0 0 300 300"
      aria-hidden="true"
    >
      <circle
        cx="150"
        cy="150"
        r={radius}
        fill="none"
        strokeWidth="6"
        className="stroke-current opacity-10"
      />
      <circle
        cx="150"
        cy="150"
        r={radius}
        fill="none"
        strokeWidth="6"
        strokeLinecap="round"
        className={isBreak ? 'stroke-sky-400' : 'stroke-indigo-500'}
        strokeDasharray={circumference}
        strokeDashoffset={circumference * (1 - progress)}
        style={{ transition: 'stroke-dashoffset 300ms linear' }}
      />
    </svg>
  );
}

export function TimerCard({
  timer,
  sessionName,
  subjectTag,
  onNameChange,
  onSubjectChange,
  onSave,
  onOpenSettings,
  onOpenTheme,
  onToggleAnalytics,
  showAnalytics,
  onToggleTasks,
  showTasks,
  onToggleHistory,
  showHistory,
  sessionCount,
  taskStats,
  activeTask,
  onClearActiveTask,
  isFullScreen,
  onToggleFullScreen,
}) {
  const theme = useTheme();
  const { state, timers, now, seconds, progress, isBreak, actions } = timer;
  const isPomodoro = state.mode === MODES.POMODORO;
  const canSave = state.mode === MODES.TRACKER && seconds > 0;

  const iconButton = `rounded-lg p-2 transition-colors ${theme.textMuted} ${theme.hoverSurface} ${theme.hoverText}`;
  const inputClass = `w-full rounded-lg border p-3 ${theme.input} ${theme.border} ${theme.textPrimary} ${theme.placeholder} focus:outline-none focus:ring-2 focus:ring-indigo-500 disabled:opacity-60`;

  return (
    <section
      className={`z-10 w-full rounded-2xl border p-6 text-center shadow-2xl backdrop-blur-sm md:p-8 ${theme.surface} ${theme.border}`}
      aria-label="Timer"
    >
      <div className="mb-5 flex items-center justify-between gap-2">
        <h1 className={`text-2xl font-bold tracking-tight md:text-3xl ${theme.accent}`}>
          Mind Mosaic
        </h1>
        <div className="flex items-center">
          {/* title= as well as aria-label=: the label alone reaches screen readers but leaves a
              sighted mouse user with an unexplained glyph and no tooltip. */}
          <button
            type="button"
            onClick={onOpenTheme}
            className={iconButton}
            aria-label="Change theme"
            title="Change theme"
          >
            <ThemeIcon size={20} />
          </button>
          <button
            type="button"
            onClick={onToggleFullScreen}
            className={iconButton}
            aria-label={isFullScreen ? 'Exit fullscreen' : 'Enter fullscreen'}
            title={isFullScreen ? 'Exit fullscreen' : 'Enter fullscreen'}
          >
            {isFullScreen ? <ExitFullScreenIcon size={20} /> : <FullScreenIcon size={20} />}
          </button>
          <button
            type="button"
            onClick={onOpenSettings}
            className={iconButton}
            aria-label="Timer settings"
            title="Timer settings — durations, alarm, notifications"
          >
            <SettingsIcon size={20} />
          </button>
        </div>
      </div>

      {/*
        Mode switcher. Each tab shows whether that timer is running, because the two are
        independent and switching between them neither stops nor resets either one — a running
        stopwatch you can't see would otherwise be invisible.
      */}
      <div
        role="tablist"
        aria-label="Timer mode"
        className={`mx-auto mb-6 flex w-full max-w-xs rounded-lg p-1 ${theme.chip}`}
      >
        {[
          { id: MODES.TRACKER, label: 'Tracker' },
          { id: MODES.POMODORO, label: 'Pomodoro' },
        ].map((tab) => {
          const selected = state.mode === tab.id;
          const tabTimer = timers[tab.id];
          const tabSeconds = displaySeconds(tabTimer, now);
          const idle = !tabTimer.running && elapsedMs(tabTimer, now) === 0;

          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={selected}
              onClick={() => actions.setMode(tab.id)}
              className={`flex w-1/2 items-center justify-center gap-1.5 rounded-md px-3 py-2 text-sm font-medium transition-colors ${
                selected ? 'bg-indigo-600 text-white' : `${theme.textSecondary} ${theme.hoverSurface}`
              }`}
            >
              {tabTimer.running && (
                <span
                  className="h-1.5 w-1.5 shrink-0 animate-pulse rounded-full bg-green-400"
                  aria-hidden="true"
                />
              )}
              {tab.label}
              {!selected && !idle && (
                <span className="font-mono text-xs tabular-nums opacity-70">
                  {formatTime(tabSeconds)}
                </span>
              )}
              {!selected && tabTimer.running && (
                <span className="sr-only-text">(running in the background)</span>
              )}
            </button>
          );
        })}
      </div>

      {/* What you picked in the task list, so the timer says what it is timing. */}
      {activeTask && (
        <div
          className={`mb-4 flex items-center gap-2 rounded-lg border px-3 py-2 text-left ${theme.input} ${theme.border}`}
        >
          <span className={`shrink-0 text-[10px] font-semibold uppercase tracking-wide ${theme.textMuted}`}>
            Working on
          </span>
          <span className={`min-w-0 flex-1 truncate text-sm font-medium ${theme.textPrimary}`}>
            {activeTask.text}
          </span>
          <button
            type="button"
            onClick={onClearActiveTask}
            className={`shrink-0 rounded p-1 ${theme.textMuted} ${theme.hoverSurface} ${theme.hoverText}`}
            aria-label="Stop working on this task"
            title="Stop working on this task"
          >
            <CloseIcon size={14} />
          </button>
        </div>
      )}

      {/* Session metadata. Editable during breaks so the next task can be queued up. */}
      <div className="mb-6 space-y-3">
        <label htmlFor="session-name" className="sr-only-text">
          Session name
        </label>
        <input
          id="session-name"
          type="text"
          placeholder="Session name (e.g. Chapter 5 reading)"
          value={sessionName}
          onChange={(e) => onNameChange(e.target.value)}
          className={inputClass}
        />
        <label htmlFor="session-subject" className="sr-only-text">
          Subject
        </label>
        <input
          id="session-subject"
          type="text"
          placeholder="Subject (e.g. Physics)"
          value={subjectTag}
          onChange={(e) => onSubjectChange(e.target.value)}
          className={inputClass}
        />
      </div>

      {isPomodoro && (
        <p className={`mb-4 font-semibold ${theme.accentStrong}`}>{PHASE_LABELS[state.phase]}</p>
      )}

      {/*
        Clock. The square aspect ratio exists only to give the progress ring room, so it is applied
        only when the ring is actually rendered — Tracker mode was reserving a 300px-tall box for a
        single line of text, leaving a large dead gap above and below the digits and pushing the
        controls below the fold.
      */}
      <div
        className={`relative mx-auto flex items-center justify-center ${
          isPomodoro ? 'mb-6 aspect-square w-full max-w-[260px]' : 'mb-6 py-4'
        }`}
      >
        {isPomodoro && <ProgressRing progress={progress} isBreak={isBreak} />}
        <div
          role="timer"
          aria-live="off"
          className={`font-mono text-5xl tabular-nums tracking-wider md:text-6xl ${theme.textPrimary}`}
        >
          {formatTime(seconds)}
        </div>
      </div>

      {/* Controls */}
      <div className="flex items-center justify-center gap-3">
        {isPomodoro && (
          <button
            type="button"
            onClick={() => actions.resetPhase()}
            className={`${iconButton} h-12 w-12`}
            aria-label="Restart this phase"
            title="Restart this phase"
          >
            <ResetIcon />
          </button>
        )}

        <button
          type="button"
          onClick={() => actions.toggle()}
          className={`flex h-20 w-20 items-center justify-center rounded-full text-white shadow-lg transition-all focus:outline-none focus:ring-4 focus:ring-opacity-50 ${
            state.running
              ? 'bg-yellow-500 hover:bg-yellow-600 focus:ring-yellow-400'
              : 'bg-green-500 hover:bg-green-600 focus:ring-green-400'
          }`}
          aria-label={state.running ? 'Pause timer' : 'Start timer'}
          title={`${state.running ? 'Pause' : 'Start'} (Space)`}
        >
          {state.running ? <PauseIcon /> : <PlayIcon />}
        </button>

        {state.mode === MODES.TRACKER && (
          <button
            type="button"
            onClick={onSave}
            disabled={!canSave}
            className="flex h-14 items-center gap-2 rounded-lg bg-indigo-600 px-5 font-semibold text-white transition-colors hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 disabled:cursor-not-allowed disabled:bg-slate-700 disabled:text-slate-400"
            title="Finish and save this session (S)"
          >
            <FlagIcon />
            Finish &amp; Save
          </button>
        )}

        {isPomodoro && (
          <button
            type="button"
            onClick={actions.skip}
            className={`${iconButton} h-12 w-12`}
            aria-label={isBreak ? 'Skip break' : 'Skip to break'}
            title={isBreak ? 'Skip break' : 'Skip to break'}
          >
            <SkipIcon />
          </button>
        )}
      </div>

      {isPomodoro && (
        <p className={`mt-5 text-sm ${theme.textMuted}`}>
          Completed Pomodoros:{' '}
          <span className={`font-bold ${theme.accentStrong}`}>{state.completedPomodoros}</span>
        </p>
      )}

      {state.mode === MODES.TRACKER && !canSave && (
        <p className={`mt-5 text-xs ${theme.textMuted}`}>
          Start the timer, then save when you&apos;re done. Untitled sessions are fine.
        </p>
      )}

      {/*
        Analytics gets a labelled control of its own rather than a seat in the icon row above.
        It was previously a bare chart glyph among four unlabelled icons, which made the app's
        headline feature effectively undiscoverable.
      */}
      {/* Panel toggles. Every side panel opens from here, so none of them is a permanent fixture. */}
      <div className="mt-6 grid grid-cols-3 gap-2">
        <PanelToggle
          icon={<TaskIcon />}
          label="Tasks"
          shortcut="T"
          badge={taskStats?.remaining}
          open={showTasks}
          onClick={onToggleTasks}
        />
        <PanelToggle
          icon={<HistoryIcon />}
          label="History"
          shortcut="H"
          badge={sessionCount}
          open={showHistory}
          onClick={onToggleHistory}
        />
        <PanelToggle
          icon={<ChartIcon />}
          label="Analytics"
          shortcut="A"
          open={showAnalytics}
          onClick={onToggleAnalytics}
        />
      </div>
    </section>
  );
}
