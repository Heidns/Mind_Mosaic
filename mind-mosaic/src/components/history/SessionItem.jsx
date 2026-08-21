import { useState } from 'react';
import { useTheme } from '../../context/ThemeContext';
import { formatTime } from '../../utils/formatTime';
import { getSubjectColor, getFocusColor } from '../../utils/colors';
import { EditIcon, SaveIcon, CancelIcon, DeleteIcon, HighFocusIcon, LowFocusIcon } from '../Icons';

export function SessionItem({ session, onSave, onDelete }) {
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

  const subjectColor = getSubjectColor(editing ? draft.subject : session.subject);
  const focusColor = getFocusColor(editing ? draft.focusLevel : session.focusLevel);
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

          <div role="radiogroup" aria-label="Focus level" className="flex gap-2">
            {[
              { level: 'high', label: 'High', Icon: HighFocusIcon, on: 'bg-emerald-600' },
              { level: 'low', label: 'Low', Icon: LowFocusIcon, on: 'bg-amber-600' },
            ].map(({ level, label, Icon, on }) => (
              <button
                key={level}
                type="button"
                role="radio"
                aria-checked={draft.focusLevel === level}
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
              className="rounded-md p-2 text-emerald-400 transition-colors hover:bg-emerald-600 hover:text-white"
            >
              <SaveIcon />
            </button>
          </div>
        </div>
      </li>
    );
  }

  return (
    <li className={`rounded-lg border p-3 ${theme.input} ${theme.border}`}>
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0 flex-grow">
          <p className={`truncate font-bold ${theme.textPrimary}`}>
            {session.name || 'Untitled Session'}
          </p>
          <div className="mt-1.5 flex flex-wrap items-center gap-2">
            <span
              className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                session.type === 'Pomodoro'
                  ? 'bg-green-900 text-green-200'
                  : 'bg-sky-900 text-sky-200'
              }`}
            >
              {session.type}
            </span>
            {session.subject && (
              <span
                className={`rounded-full px-2 py-0.5 text-xs font-semibold ${subjectColor.bg} ${subjectColor.text}`}
              >
                {session.subject}
              </span>
            )}
            <span
              className={`flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold ${focusColor.bg} ${focusColor.text}`}
            >
              {session.focusLevel === 'low' ? <LowFocusIcon /> : <HighFocusIcon />}
              {focusColor.label}
            </span>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          <div className="text-right">
            <span
              className={`rounded px-2 py-1 font-mono text-lg ${theme.chip} ${theme.accentStrong}`}
            >
              {formatTime(session.duration)}
            </span>
            <div className={`mt-1 text-xs ${theme.textMuted}`}>
              {new Date(session.date).toLocaleDateString()}
            </div>
          </div>
          <button
            type="button"
            onClick={startEditing}
            aria-label={`Edit ${session.name || 'session'}`}
            className={iconButton}
          >
            <EditIcon />
          </button>
          <button
            type="button"
            onClick={() => onDelete(session)}
            aria-label={`Delete ${session.name || 'session'}`}
            className={`rounded-md p-2 transition-colors ${theme.textMuted} hover:bg-red-900 hover:text-red-200`}
          >
            <DeleteIcon />
          </button>
        </div>
      </div>
    </li>
  );
}
