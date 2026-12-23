import { Modal } from './Modal';
import { useTheme } from '../../context/ThemeContext';
import { HighFocusIcon, LowFocusIcon } from '../Icons';
import { getSubjectHex } from '../../utils/colors';
import { formatDuration } from '../../utils/formatTime';

/**
 * Prompts for a focus rating after a session ends.
 *
 * `dismissible={false}` — this dialog gates saving the session, so there is no meaningful "cancel".
 * It is still fully keyboard-navigable, and both choices are reachable by Tab.
 */
export function FocusRatingModal({ session, onRate }) {
  const theme = useTheme();

  const buttonBase =
    'flex w-full items-center justify-center gap-2 rounded-lg px-4 py-3 font-semibold text-white transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-transparent';

  return (
    <Modal
      title="Rate your session"
      description={`How was your focus during “${session?.name || 'this session'}”? (${formatDuration(session?.duration)})`}
      dismissible={false}
      onClose={() => {}}
    >
      <div
        aria-hidden="true"
        className="mosaic-tile mb-5 h-20 rounded-md"
        style={{ backgroundColor: getSubjectHex(session?.subject || 'General') }}
      />
      <div className="flex gap-3">
        <button
          type="button"
          onClick={() => onRate('high')}
          className={`${buttonBase} bg-emerald-700 hover:bg-emerald-800 focus:ring-emerald-400`}
        >
          <HighFocusIcon />
          High Focus
        </button>
        <button
          type="button"
          onClick={() => onRate('low')}
          className={`${buttonBase} bg-amber-700 hover:bg-amber-800 focus:ring-amber-400`}
        >
          <LowFocusIcon />
          Low Focus
        </button>
      </div>
      <p className={`mt-4 text-center text-xs ${theme.textMuted}`}>
        Ratings power your focus insights — they are only ever visible to you.
      </p>
    </Modal>
  );
}
