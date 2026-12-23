import { useTheme } from '../context/ThemeContext';

/**
 * Tells guests, honestly and up front, that their sessions live only on this device.
 *
 * One quiet line rather than a warning card: it has to be seen, but it must not outrank the timer.
 */
export function GuestBanner({ sessionCount, onSignUp }) {
  const theme = useTheme();

  return (
    <p
      className={`flex max-w-full flex-wrap items-center gap-x-2 text-sm sm:gap-x-3 sm:text-base ${theme.textSecondary}`}
    >
      <span>
        {sessionCount > 0
          ? `${sessionCount} session${sessionCount === 1 ? '' : 's'} on this device only.`
          : 'Saved on this device only.'}
      </span>
      <button
        type="button"
        onClick={onSignUp}
        className={`rounded py-1.5 font-semibold underline underline-offset-4 ${theme.accentStrong} ${theme.hoverText}`}
      >
        Create an account
      </button>
    </p>
  );
}
