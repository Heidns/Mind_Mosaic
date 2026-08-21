import { useState } from 'react';
import { useTheme } from '../../context/ThemeContext';
import { getTagStyle, getPriorityStyle } from '../../utils/taskStyles';
import { formatDuration } from '../../utils/formatTime';
import { CheckIcon, DeleteIcon, EditIcon, SaveIcon, CancelIcon, PlayIcon } from '../Icons';

export function TaskItem({ task, isActive, onToggle, onEdit, onDelete, onSetActive }) {
  const theme = useTheme();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(task.text);

  const tag = getTagStyle(task.tag, theme.dark);
  const priority = getPriorityStyle(task.priority, theme.dark);

  const commit = () => {
    const text = draft.trim();
    if (text) onEdit(task.docId, { text });
    else setDraft(task.text);
    setEditing(false);
  };

  const iconButton = `rounded-md p-2 transition-colors ${theme.textMuted} ${theme.hoverSurface}`;

  return (
    <li
      className={`flex items-center gap-3 rounded-xl border border-l-4 p-3 transition-colors ${theme.input} ${theme.border} ${priority.bar} ${
        task.done ? 'opacity-60' : ''
      } ${isActive ? 'ring-2 ring-indigo-500' : ''}`}
    >
      <button
        type="button"
        onClick={() => onToggle(task)}
        role="checkbox"
        aria-checked={task.done}
        aria-label={`Mark "${task.text}" as ${task.done ? 'not done' : 'done'}`}
        className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 transition-colors ${
          task.done
            ? 'border-emerald-500 bg-emerald-500 text-white'
            : `${theme.border} ${theme.hoverSurface}`
        }`}
      >
        {task.done && <CheckIcon size={12} />}
      </button>

      <div className="min-w-0 flex-1">
        {editing ? (
          <input
            type="text"
            value={draft}
            maxLength={120}
            autoFocus
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') commit();
              if (e.key === 'Escape') {
                setDraft(task.text);
                setEditing(false);
              }
            }}
            aria-label="Task text"
            className={`w-full rounded-md border p-1.5 text-sm ${theme.inputSolid} ${theme.border} ${theme.textPrimary} focus:outline-none focus:ring-1 focus:ring-indigo-500`}
          />
        ) : (
          <p
            className={`break-words text-sm font-medium ${
              task.done ? `line-through ${theme.textMuted}` : theme.textPrimary
            }`}
          >
            {task.text}
          </p>
        )}

        <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
          {tag && (
            <span className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${tag.className}`}>
              {tag.label}
            </span>
          )}
          <span
            className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${priority.className}`}
          >
            {priority.label}
          </span>
          {task.focusSeconds > 0 && (
            <span className={`text-[11px] ${theme.textMuted}`}>
              {formatDuration(task.focusSeconds)} focused
            </span>
          )}
          {isActive && (
            <span className="rounded-full bg-indigo-600 px-2 py-0.5 text-[11px] font-medium text-white">
              Working on this
            </span>
          )}
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-0.5">
        {editing ? (
          <>
            <button
              type="button"
              onClick={() => {
                setDraft(task.text);
                setEditing(false);
              }}
              className={iconButton}
              aria-label="Cancel editing"
              title="Cancel"
            >
              <CancelIcon />
            </button>
            <button
              type="button"
              onClick={commit}
              className="rounded-md p-2 text-emerald-400 transition-colors hover:bg-emerald-600 hover:text-white"
              aria-label="Save task"
              title="Save"
            >
              <SaveIcon />
            </button>
          </>
        ) : (
          <>
            {!task.done && (
              <button
                type="button"
                onClick={() => onSetActive(isActive ? null : task)}
                className={`${iconButton} ${isActive ? theme.accent : ''}`}
                aria-label={
                  isActive ? `Stop focusing on "${task.text}"` : `Focus on "${task.text}"`
                }
                aria-pressed={isActive}
                title={isActive ? 'Stop focusing on this' : 'Focus on this task'}
              >
                <PlayIcon size={14} />
              </button>
            )}
            <button
              type="button"
              onClick={() => setEditing(true)}
              className={iconButton}
              aria-label={`Edit "${task.text}"`}
              title="Edit"
            >
              <EditIcon />
            </button>
            <button
              type="button"
              onClick={() => onDelete(task)}
              className={`rounded-md p-2 transition-colors ${theme.textMuted} hover:bg-red-900 hover:text-red-200`}
              aria-label={`Delete "${task.text}"`}
              title="Delete"
            >
              <DeleteIcon />
            </button>
          </>
        )}
      </div>
    </li>
  );
}
