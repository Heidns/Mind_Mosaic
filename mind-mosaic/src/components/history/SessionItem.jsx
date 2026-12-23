import { useState } from 'react';
import { useTheme } from '../../context/ThemeContext';
import { formatTime } from '../../utils/formatTime';
import { getSubjectHex, getFocusColor } from '../../utils/colors';
import { handleRovingKeys } from '../../utils/rovingFocus';
import { EditIcon, SaveIcon, CancelIcon, DeleteIcon, HighFocusIcon, LowFocusIcon } from '../Icons';

export function SessionItem({ session, share = 1, onSave, onDelete }) {
  const theme = useTheme();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState({
    name: session.name || '',
    subject: session.subject || '',
    focusLevel: session.focusLevel || 'high',
  });

  const startEditing = () => {
    setDraft({
      name: session.name || '',
      subject: session.subject || '',
      focusLevel: session.focusLevel || 'high',
    });
    setEditing(true);
  };

  const commit = () => {
    onSave(session.docId, {
      name: draft.name.trim() || 'Untitled Session',
      subject: draft.subject.trim() || 'General',
      focusLevel: draft.focusLevel,
    });
    setEditing(false);
  };

  const iconButton = `rounded-md p-2 transition-colors ${theme.textMuted} ${theme.hoverSurface}`;
  const editInput = `w-full rounded-md border p-2 ${theme.inputSolid} ${theme.border} ${theme.textPrimary} focus:outline-none focus:ring-1 focus:ring-indigo-500`;

  if (editing) {
    return (
      <li className={`rounded-lg border border-indigo-500 p-3 ${theme.input}`}>
        <div className="space-y-3">
          <label className="sr-only-text" htmlFor={`name-${session.docId}`}>
            Session name
          </label>
          <input
            id={`name-${session.docId}`}
            type="text"
            value={draft.name}
            onChange={(e) => setDraft((d) => ({ ...d, name: e.target.value }))}
            placeholder="Untitled Session"
            className={`${editInput} font-bold`}
          />

          <label className="sr-only-text" htmlFor={`subject-${session.docId}`}>
            Subject
          </label>
          <input
            id={`subject-${session.docId}`}
            type="text"
            value={draft.subject}
            onChange={(e) => setDraft((d) => ({ ...d, subject: e.target.value }))}
            placeholder="General"
            className={`${editInput} text-sm`}
          />

          <div
            role="radiogroup"
            aria-label="Focus level"
            onKeyDown={handleRovingKeys}
            className="flex gap-2"
          >
            {[
              { level: 'high', label: 'High', Icon: HighFocusIcon, on: 'bg-emerald-700' },
              { level: 'low', label: 'Low', Icon: LowFocusIcon, on: 'bg-amber-700' },
            ].map(({ level, label, Icon, on }) => (
              <button
                key={level}
                type="button"
                role="radio"
                aria-checked={draft.focusLevel === level}
                tabIndex={draft.focusLevel === level ? 0 : -1}
                onClick={() => setDraft((d) => ({ ...d, focusLevel: level }))}
                className={`flex items-center gap-2 rounded-md px-3 py-1 text-xs transition-colors ${
                  draft.focusLevel === level
                    ? `${on} text-white`
                    : `${theme.chip} ${theme.textSecondary}`
                }`}
              >
                <Icon />
                {label}
              </button>
            ))}
          </div>

          <div className="mt-2 flex items-center justify-end gap-2">
            <span className={`mr-auto font-mono text-lg ${theme.accentStrong}`}>
              {formatTime(session.duration)}
            </span>
            <button
              type="button"
              onClick={() => setEditing(false)}
              aria-label="Cancel editing"
              className={iconButton}
            >
              <CancelIcon />
            </button>
            <button
              type="button"
              onClick={commit}
              aria-label="Save changes"
              className={`rounded-md p-2 transition-colors ${theme.success} ${theme.hoverSurface}`}
            >
              <SaveIcon />
            </button>
          </div>
        </div>
      </li>
    );
  }

  const lowFocus = session.focusLevel === 'low';
  const FocusIcon = lowFocus ? LowFocusIcon : HighFocusIcon;

  return (
    <li className="flex items-start gap-1 py-2.5">
      <div className="min-w-0 flex-1">
        {/* The same tile it has on the wall: length is time, colour is the subject. */}
        <span
          aria-hidden="true"
          className="mosaic-tile mb-2 block h-4 min-w-[0.75rem] rounded-sm"
          style={{
            width: `${share * 100}%`,
            backgroundColor: getSubjectHex(session.subject || 'General'),
            opacity: lowFocus ? 0.45 : 1,
          }}
        />
        <div className="flex items-baseline gap-3">
          <p
            className={`line-clamp-2 min-w-0 flex-1 break-words text-lg font-medium leading-snug ${theme.textPrimary}`}
            title={session.name}
          >
            {session.name || 'Untitled Session'}
          </p>
          <span className={`shrink-0 text-lg tabular-nums ${theme.textPrimary}`}>
            {formatTime(session.duration)}
          </span>
        </div>
        <div
          className={`mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm ${theme.textSecondary}`}
        >
          {session.subject && (
            <span className="min-w-0 break-words">{session.subject}</span>
          )}
          <span>{session.type}</span>
          <span
            className={`flex items-center gap-1 ${lowFocus ? theme.warning : theme.success}`}
          >
            <FocusIcon />
            {getFocusColor(session.focusLevel).label}
          </span>
        </div>
      </div>

      <div className="mt-4 flex shrink-0">
        <button
          type="button"
          onClick={startEditing}
          aria-label={`Edit ${session.name || 'session'}`}
          title="Edit"
          className={iconButton}
        >
          <EditIcon />
        </button>
        <button
          type="button"
          onClick={() => onDelete(session)}
          aria-label={`Delete ${session.name || 'session'}`}
          title="Delete"
          className={`rounded-md p-2 transition-colors ${theme.textMuted} hover:bg-red-900 hover:text-red-200`}
        >
          <DeleteIcon />
        </button>
      </div>
    </li>
  );
}
