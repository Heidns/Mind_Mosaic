import { useTheme } from '../context/ThemeContext';
import { AlertIcon } from './Icons';

/**
 * Tells guests, honestly and up front, that their sessions live only on this device.
 *
 * Previously there was no indication at all: a guest's sessions appeared in the history looking
 * exactly like saved records and vanished on refresh. They are now persisted to localStorage and
 * migrate into the cloud on sign-up, but the user should still know the difference.
 */
export function GuestBanner({ sessionCount, onSignUp }) {
  const theme = useTheme();

  return (
    <div
      className={`z-10 mx-auto mb-4 flex w-full max-w-md items-start gap-3 rounded-xl border border-amber-600/60 bg-amber-950/50 p-3 text-sm ${theme.dark ? 'text-amber-100' : 'text-amber-900'}`}
    >
      <span className="mt-0.5 shrink-0 text-amber-400">
        <AlertIcon />
      </span>
      <div className="flex-1">
        <p className="font-semibold">You&apos;re in guest mode</p>
        <p className="mt-0.5 text-xs opacity-90">
          {sessionCount > 0
            ? `${sessionCount} session${sessionCount === 1 ? '' : 's'} saved on this device only. `
            : 'Sessions are saved on this device only. '}
          Create an account to sync across devices — anything already saved comes with you.
        </p>
        <button
          type="button"
          onClick={onSignUp}
          className="mt-2 rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-amber-700"
        >
          Create an account
        </button>
      </div>
    </div>
  );
}
