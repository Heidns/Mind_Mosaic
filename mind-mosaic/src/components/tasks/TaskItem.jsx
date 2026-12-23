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

  const iconButton = `rounded-md p-2.5 transition-colors ${
    isActive ? 'text-white hover:bg-indigo-700' : `${theme.textMuted} ${theme.hoverSurface}`
  }`;

  return (
    <li
      className={`-mx-3 flex items-start gap-3 rounded-lg border-t px-3 py-4 transition-colors first:border-t-0 ${isActive ? 'border-transparent bg-indigo-600 text-white' : theme.border}`}
    >
      <button
        type="button"
        onClick={() => onToggle(task)}
        role="checkbox"
        aria-checked={task.done}
        aria-label={`Mark "${task.text}" as ${task.done ? 'not done' : 'done'}`}
        className={`flex mt-0.5 h-7 w-7 shrink-0 items-center justify-center rounded border-2 transition-colors ${
          task.done
            ? 'border-emerald-700 bg-emerald-700 text-white'
            : isActive
              ? 'border-white hover:bg-indigo-700'
              : `${theme.border} ${theme.hoverSurface}`
        }`}
      >
        {task.done && <CheckIcon size={15} />}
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
            className={`break-words text-lg font-medium leading-snug ${
              task.done ? `line-through ${theme.textMuted}` : isActive ? 'text-white' : theme.textPrimary
            }`}
          >
            {task.text}
          </p>
        )}

        <div className="mt-1.5 flex flex-wrap items-center gap-2">
          {tag && (
            <span className={`rounded px-2 py-0.5 text-sm font-medium ${tag.className}`}>
              {tag.label}
            </span>
          )}
          <span
            className={`rounded px-2 py-0.5 text-sm font-medium ${priority.className}`}
          >
            {priority.label}
          </span>
          {task.focusSeconds > 0 && (
            <span className={`text-sm ${isActive ? 'text-white' : theme.textSecondary}`}>
              {formatDuration(task.focusSeconds)} focused
            </span>
          )}
          {isActive && (
            <span className="text-sm font-semibold text-white">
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
              className={`rounded-md p-2 transition-colors ${theme.success} ${theme.hoverSurface}`}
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
                className={iconButton}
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
              className={`rounded-md p-2.5 transition-colors ${isActive ? 'text-white' : theme.textMuted} hover:bg-red-900 hover:text-red-200`}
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
