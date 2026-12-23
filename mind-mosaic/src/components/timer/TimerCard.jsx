import { useTheme } from '../../context/ThemeContext';
import { formatTime } from '../../utils/formatTime';
import { handleRovingKeys } from '../../utils/rovingFocus';
import { MODES, PHASE_LABELS, displaySeconds, elapsedMs } from '../../hooks/timerReducer';
import { PomodoroGuide } from './PomodoroGuide';
import { PlayIcon, PauseIcon, FlagIcon, SkipIcon, ResetIcon, CloseIcon } from '../Icons';

/** The clock, at the size of the thing you came for, with what it is timing written under it. */
export function TimerCard({
  timer,
  sessionName,
  subjectTag,
  onNameChange,
  onSubjectChange,
  onSave,
  activeTask,
  onClearActiveTask,
  aside,
  intervals,
}) {
  const theme = useTheme();
  const { state, timers, now, seconds, isBreak, actions } = timer;
  const isPomodoro = state.mode === MODES.POMODORO;
  const fullClock = formatTime(seconds);
  // Hours are dropped from a countdown while they are zero, which lets the digits be larger.
  const clock = isPomodoro ? fullClock.replace(/^00:/, '') : fullClock;
  const canSave = state.mode === MODES.TRACKER && seconds > 0;

  const smallButton = `flex h-14 w-14 items-center justify-center rounded-lg transition-colors ${theme.chip} ${theme.textPrimary} ${theme.hoverSurface}`;
  const inputClass = `w-full rounded-none border-0 border-b-2 bg-transparent px-0 py-1.5 text-xl font-medium sm:text-2xl ${theme.border} ${theme.textPrimary} ${theme.placeholder} transition-colors focus:border-indigo-500 focus:outline-none`;
  const labelClass = `block text-base ${theme.textSecondary}`;

  return (
    <section className="stage-inset" aria-label="Timer">
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
        {/*
          Each tab shows whether that timer is running, because the two are independent and
          switching between them neither stops nor resets either one — a running stopwatch you
          can't see would otherwise be invisible.
        */}
        <div
          role="tablist"
          aria-label="Timer mode"
          onKeyDown={handleRovingKeys}
          className={`flex w-full gap-1 rounded-lg p-1 sm:w-auto ${theme.chip}`}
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
                tabIndex={selected ? 0 : -1}
                onClick={() => actions.setMode(tab.id)}
                className={`flex min-h-[3.5rem] flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-md px-3 text-lg font-semibold transition-colors sm:min-w-[11rem] sm:px-6 ${
                  selected
                    ? theme.raised
                    : `${theme.textSecondary} ${theme.hoverSurface} ${theme.hoverText}`
                }`}
              >
                {tab.label}
                {!selected && !idle && (
                  <span className="text-sm tabular-nums sm:text-base">{formatTime(tabSeconds)}</span>
                )}
                {!selected && tabTimer.running && (
                  <span className="sr-only-text">(running in the background)</span>
                )}
              </button>
            );
          })}
        </div>
        {aside}
      </div>

      <div className="stage-row">
        <div
          role="timer"
          aria-live="off"
          className={`stage-clock ${clock.length > 5 ? 'is-long' : ''} ${theme.textPrimary}`}
        >
          {clock}
        </div>

        <div className="stage-controls">
          {isPomodoro && (
            <p className={`stage-phase w-full text-lg font-semibold ${theme.textPrimary}`}>
              {PHASE_LABELS[state.phase]}
              <span className={`text-base font-normal ${theme.textSecondary}`}>
                {`${state.completedPomodoros} completed`}
              </span>
            </p>
          )}
          <button
            type="button"
            onClick={() => actions.toggle()}
            className={`flex h-20 w-24 items-center justify-center rounded-lg transition-colors ${
              state.running
                ? `${theme.chip} ${theme.textPrimary} ${theme.hoverSurface}`
                : 'bg-indigo-600 text-white hover:bg-indigo-700'
            }`}
            aria-label={state.running ? 'Pause timer' : 'Start timer'}
            title={`${state.running ? 'Pause' : 'Start'} (Space)`}
          >
            {state.running ? (
              <PauseIcon size={32} fill="currentColor" />
            ) : (
              <PlayIcon size={32} fill="currentColor" />
            )}
          </button>

          {isPomodoro ? (
            <>
              <button
                type="button"
                onClick={() => actions.resetPhase()}
                className={smallButton}
                aria-label="Restart this phase"
                title="Restart this phase"
              >
                <ResetIcon />
              </button>
              <button
                type="button"
                onClick={actions.skip}
                className={smallButton}
                aria-label={isBreak ? 'Skip break' : 'Skip to break'}
                title={isBreak ? 'Skip break' : 'Skip to break'}
              >
                <SkipIcon />
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={onSave}
              disabled={!canSave}
              className={`flex h-14 items-center gap-2 whitespace-nowrap rounded-lg px-4 text-lg font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${
                state.running
                  ? 'bg-indigo-600 text-white hover:bg-indigo-700'
                  : `${theme.chip} ${theme.textPrimary}`
              }`}
              title="Finish and save this session (S)"
            >
              <FlagIcon />
              Finish &amp; Save
            </button>
          )}
        </div>
      </div>

      {/* Editable while running and during breaks, so the next session can be queued. */}
      <div className="stage-fields">
        <div>
          <label htmlFor="session-name" className={labelClass}>
            Session name
          </label>
          <input
            id="session-name"
            type="text"
            autoComplete="off"
            placeholder="e.g. Essay draft"
            value={sessionName}
            onChange={(e) => onNameChange(e.target.value)}
            className={inputClass}
          />
        </div>
        <div>
          <label htmlFor="session-subject" className={labelClass}>
            Topic
          </label>
          <input
            id="session-subject"
            type="text"
            autoComplete="off"
            placeholder="e.g. History"
            value={subjectTag}
            onChange={(e) => onSubjectChange(e.target.value)}
            className={inputClass}
          />
        </div>
        {activeTask && (
          <div className="stage-task min-w-0">
            <p className={labelClass}>Working on</p>
            <p className={`flex items-center gap-1 border-b-2 border-indigo-500 ${theme.textPrimary}`}>
              <span className="min-w-0 flex-1 truncate py-1.5 text-xl font-medium sm:text-2xl">
                {activeTask.text}
              </span>
              <button
                type="button"
                onClick={onClearActiveTask}
                className={`shrink-0 rounded-md p-2 ${theme.textSecondary} ${theme.hoverSurface} ${theme.hoverText}`}
                aria-label="Stop working on this task"
                title="Stop working on this task"
              >
                <CloseIcon size={18} />
              </button>
            </p>
          </div>
        )}
      </div>

      {isPomodoro && intervals && <PomodoroGuide intervals={intervals} />}
    </section>
  );
}
