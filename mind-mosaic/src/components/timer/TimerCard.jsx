import { useTheme } from '../../context/ThemeContext';
import { formatTime } from '../../utils/formatTime';
import { MODES, PHASE_LABELS } from '../../hooks/timerReducer';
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
} from '../Icons';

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
  isFullScreen,
  onToggleFullScreen,
}) {
  const theme = useTheme();
  const { state, seconds, progress, isBreak, actions } = timer;
  const isPomodoro = state.mode === MODES.POMODORO;
  const canSave = state.mode === MODES.TRACKER && seconds > 0;

  const iconButton = `rounded-lg p-2 transition-colors ${theme.textMuted} ${theme.hoverSurface} ${theme.hoverText}`;
  const inputClass = `w-full rounded-lg border p-3 ${theme.input} ${theme.border} ${theme.textPrimary} ${theme.placeholder} focus:outline-none focus:ring-2 focus:ring-indigo-500 disabled:opacity-60`;

  return (
    <section
      className={`z-10 mx-auto w-full max-w-md rounded-2xl border p-6 text-center shadow-2xl backdrop-blur-sm md:p-8 ${theme.surface} ${theme.border}`}
      aria-label="Timer"
    >
      <div className="mb-5 flex items-center justify-between gap-2">
        <h1 className={`text-2xl font-bold tracking-tight md:text-3xl ${theme.accent}`}>
          Mind Mosaic
        </h1>
        <div className="flex items-center">
          <button
            type="button"
            onClick={onToggleAnalytics}
            className={iconButton}
            aria-label={showAnalytics ? 'Hide analytics' : 'Show analytics'}
            aria-pressed={showAnalytics}
          >
            <ChartIcon />
          </button>
          <button type="button" onClick={onOpenTheme} className={iconButton} aria-label="Change theme">
            <ThemeIcon size={20} />
          </button>
          <button
            type="button"
            onClick={onToggleFullScreen}
            className={iconButton}
            aria-label={isFullScreen ? 'Exit fullscreen' : 'Enter fullscreen'}
          >
            {isFullScreen ? <ExitFullScreenIcon size={20} /> : <FullScreenIcon size={20} />}
          </button>
          <button
            type="button"
            onClick={onOpenSettings}
            className={iconButton}
            aria-label="Timer settings"
          >
            <SettingsIcon size={20} />
          </button>
        </div>
      </div>

      {/* Mode switcher */}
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
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={selected}
              onClick={() => actions.setMode(tab.id)}
              className={`w-1/2 rounded-md px-4 py-2 text-sm font-medium transition-colors ${
                selected ? 'bg-indigo-600 text-white' : `${theme.textSecondary} ${theme.hoverSurface}`
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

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

      {/* Clock */}
      <div className="relative mx-auto mb-8 flex aspect-square max-w-[300px] items-center justify-center">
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
            onClick={actions.resetPhase}
            className={`${iconButton} h-12 w-12`}
            aria-label="Restart this phase"
          >
            <ResetIcon />
          </button>
        )}

        <button
          type="button"
          onClick={actions.toggle}
          className={`flex h-20 w-20 items-center justify-center rounded-full text-white shadow-lg transition-all focus:outline-none focus:ring-4 focus:ring-opacity-50 ${
            state.running
              ? 'bg-yellow-500 hover:bg-yellow-600 focus:ring-yellow-400'
              : 'bg-green-500 hover:bg-green-600 focus:ring-green-400'
          }`}
          aria-label={state.running ? 'Pause timer' : 'Start timer'}
        >
          {state.running ? <PauseIcon /> : <PlayIcon />}
        </button>

        {state.mode === MODES.TRACKER && (
          <button
            type="button"
            onClick={onSave}
            disabled={!canSave}
            className="flex h-14 items-center gap-2 rounded-lg bg-indigo-600 px-5 font-semibold text-white transition-colors hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 disabled:cursor-not-allowed disabled:bg-slate-700 disabled:text-slate-400"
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
    </section>
  );
}
