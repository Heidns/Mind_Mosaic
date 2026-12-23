import { useTheme } from '../context/ThemeContext';
import { ChartIcon, HistoryIcon, TaskIcon } from './Icons';

const PANELS = [
  { id: 'tasks', label: 'Tasks', shortcut: 'T', Icon: TaskIcon },
  { id: 'history', label: 'History', shortcut: 'H', Icon: HistoryIcon },
  { id: 'analytics', label: 'Analytics', shortcut: 'A', Icon: ChartIcon },
];

/** Opens and closes the panels: beside the name on a wide screen, under the thumb on a phone. */
export function PanelNav({ open, onToggle, tasksLeft = 0 }) {
  const theme = useTheme();

  return (
    <nav
      aria-label="Panels"
      className={`fixed inset-x-0 bottom-0 z-20 grid grid-cols-3 gap-1 border-t px-2 pb-[max(0.375rem,env(safe-area-inset-bottom))] pt-1.5 md:static md:flex md:border-0 md:bg-transparent md:p-0 ${theme.surfaceSolid} ${theme.border}`}
    >
      {PANELS.map(({ id, label, shortcut, Icon }) => (
        <button
          key={id}
          type="button"
          onClick={() => onToggle(id)}
          aria-expanded={open[id]}
          title={`${open[id] ? 'Hide' : 'Show'} ${label.toLowerCase()} (${shortcut})`}
          className={`flex flex-col items-center justify-center gap-0.5 rounded-md px-4 py-1.5 text-sm font-semibold transition-colors md:min-h-[2.75rem] md:flex-row md:text-base ${
            open[id]
              ? theme.selected
              : `${theme.textSecondary} ${theme.hoverSurface} ${theme.hoverText}`
          }`}
        >
          <span className="md:hidden">
            <Icon />
          </span>
          <span>
            {label}
            {id === 'tasks' && tasksLeft > 0 && (
              <>
                <span aria-hidden="true" className="ml-1.5 tabular-nums">
                  {tasksLeft}
                </span>
                <span className="sr-only-text">, {tasksLeft} left to do</span>
              </>
            )}
          </span>
        </button>
      ))}
    </nav>
  );
}
