import { useMemo } from 'react';
import { useTheme } from '../../context/ThemeContext';
import { THEMES } from '../../theme/themes';
import { DayWall } from '../mosaic/DayWall';
import { TimerCard } from '../timer/TimerCard';
import {
  MODES,
  createTimersState,
  displaySeconds,
  progress,
  timersReducer,
} from '../../hooks/timerReducer';

const nothing = () => {};

/** The real timer card, stopped part-way through a session, in the theme you pick. */
export function Themes({ preferences, onChange }) {
  const theme = useTheme();
  const { work, shortBreak, longBreak, longBreakInterval } = preferences;

  const timer = useMemo(() => {
    const settings = { work, shortBreak, longBreak, longBreakInterval };
    const timers = timersReducer(createTimersState(settings, MODES.POMODORO), {
      type: 'START',
      now: 1000, // any start but zero, which the reducer reads as "not started"
      settings,
    });
    const now = 1000 + work * 60000 * 0.62;
    const state = timers[MODES.POMODORO];
    return {
      state,
      timers,
      now,
      seconds: displaySeconds(state, now),
      progress: progress(state, now),
      isBreak: false,
      actions: { setMode: nothing, resetPhase: nothing, toggle: nothing, skip: nothing },
    };
  }, [work, shortBreak, longBreak, longBreakInterval]);

  return (
    <section className={`lp-themes transition-colors duration-700 ${theme.appBg} ${theme.text}`}>
      <div className="lp-themes-copy">
        <h2>Pick the light you work in.</h2>
        <fieldset>
          <legend className="sr-only-text">Theme</legend>
          {THEMES.map((option) => (
            <label key={option.id} className={`${option.appBg} ${option.text}`}>
              <input
                type="radio"
                name="site-theme"
                checked={preferences.themeId === option.id}
                onChange={() => onChange({ themeId: option.id })}
              />
              {option.name}
            </label>
          ))}
        </fieldset>
      </div>
      <div className={`stage lp-themes-card ${theme.surface}`} inert aria-hidden="true">
        <TimerCard
          timer={timer}
          sessionName="Problem set 4"
          subjectTag="Physics"
          onNameChange={nothing}
          onSubjectChange={nothing}
          onSave={nothing}
        />
        <DayWall timer={timer} subject="Physics" sessions={[]} />
      </div>
    </section>
  );
}
