import { useTheme } from '../../context/ThemeContext';

/** Says what the Pomodoro timer will do, using the lengths set in Settings. Opens for the how and why. */
export function PomodoroGuide({ intervals }) {
  const theme = useTheme();
  const { work, shortBreak, longBreak, longBreakInterval } = intervals;

  return (
    <details className="pb-5 text-base">
      <summary
        className={`flex min-h-[2.75rem] w-fit cursor-pointer list-none flex-wrap items-center gap-x-3 rounded-md [&::-webkit-details-marker]:hidden ${theme.textSecondary}`}
      >
        <span>
          {work} min of work, then a {shortBreak} min break.
        </span>
        <span className={`font-semibold underline underline-offset-4 ${theme.accentStrong}`}>
          How Pomodoro works
        </span>
      </summary>

      <div className={`grid max-w-5xl gap-x-12 gap-y-5 pt-3 sm:grid-cols-2 ${theme.textSecondary}`}>
        <div>
          <h3 className={`mb-1.5 text-lg font-semibold ${theme.textPrimary}`}>How to use it</h3>
          <ol className="list-decimal space-y-1 pl-5">
            <li>Choose one thing to work on and press start.</li>
            <li>Work on only that until the alarm, then rate your focus.</li>
            <li>Step away for the {shortBreak} min break. It starts by itself.</li>
            <li>
              After {longBreakInterval} work sessions, take a longer {longBreak} min break.
            </li>
          </ol>
        </div>
        <div>
          <h3 className={`mb-1.5 text-lg font-semibold ${theme.textPrimary}`}>Why it can help</h3>
          <p className="max-w-[44ch]">
            A short, fixed stretch is easier to start than an open-ended one, and knowing a break is
            coming makes distractions easier to put off. If {work} min feels too long or too short,
            change it in Settings.
          </p>
        </div>
      </div>
    </details>
  );
}
