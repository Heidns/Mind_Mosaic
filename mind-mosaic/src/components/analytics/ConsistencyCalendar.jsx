import { useMemo } from 'react';
import { useTheme } from '../../context/ThemeContext';
import { shortDate } from '../../utils/formatTime';

// More time always moves further from the panel colour: brighter on dark themes, deeper on light.
const LEVELS_DARK = [
  'bg-slate-500/25',
  'bg-indigo-800',
  'bg-indigo-600',
  'bg-indigo-400',
  'bg-indigo-200',
];
const LEVELS_LIGHT = [
  'bg-slate-200',
  'bg-indigo-200',
  'bg-indigo-400',
  'bg-indigo-600',
  'bg-indigo-900',
];

const parse = (key) => new Date(`${key}T00:00:00`);
const WEEKDAYS = ['Mon', '', 'Wed', '', 'Fri', '', 'Sun'];

/** One column per week, Monday at the top, so a weekday habit reads as a row. */
export function ConsistencyCalendar({ cells }) {
  const theme = useTheme();
  const levels = theme.dark ? LEVELS_DARK : LEVELS_LIGHT;

  const { lead, weeks, months, summary } = useMemo(() => {
    const leading = (parse(cells[0].key).getDay() + 6) % 7;
    const count = Math.ceil((leading + cells.length) / 7);

    const labels = [];
    let previous = null;
    for (let week = 0; week < count; week += 1) {
      const date = parse(cells[Math.max(0, week * 7 - leading)].key);
      if (date.getMonth() !== previous) {
        labels.push({ week, text: date.toLocaleDateString(undefined, { month: 'short' }) });
        previous = date.getMonth();
      }
    }
    // A sliver of a month at the start would collide with the next label.
    if (labels.length > 1 && labels[1].week - labels[0].week < 3) labels.shift();

    const active = cells.filter((c) => c.minutes > 0);
    const best = active.reduce((a, b) => (b.minutes > a.minutes ? b : a), active[0]);
    return {
      lead: leading,
      weeks: count,
      months: labels,
      summary: best
        ? `Focused on ${active.length} of the last ${cells.length} days. Longest: ${shortDate(parse(best.key))}, ${Math.round(best.minutes)} min.`
        : `No focus time in the last ${cells.length} days.`,
    };
  }, [cells]);

  return (
    <div>
      <p className={`mb-4 text-sm ${theme.textMuted}`}>{summary}</p>
      <div
        aria-hidden="true"
        className={`grid max-w-sm gap-1 text-xs ${theme.textMuted}`}
        style={{ gridTemplateColumns: `2rem repeat(${weeks}, minmax(0, 1fr))` }}
      >
        {months.map(({ week, text }) => (
          <span key={week} className="whitespace-nowrap" style={{ gridRow: 1, gridColumn: week + 2 }}>
            {text}
          </span>
        ))}
        {WEEKDAYS.map(
          (day, row) =>
            day && (
              <span
                key={day}
                className="self-center leading-none"
                style={{ gridRow: row + 2, gridColumn: 1 }}
              >
                {day}
              </span>
            )
        )}
        {cells.map((cell, i) => (
          <span
            key={cell.key}
            className={`aspect-square rounded-sm ${levels[cell.level]}`}
            style={{
              gridRow: ((lead + i) % 7) + 2,
              gridColumn: Math.floor((lead + i) / 7) + 2,
            }}
            title={`${shortDate(parse(cell.key))}: ${Math.round(cell.minutes)} min`}
          />
        ))}
      </div>
      <div
        aria-hidden="true"
        className={`mt-3 flex items-center gap-1.5 text-xs ${theme.textMuted}`}
      >
        <span>Less</span>
        {levels.map((cls) => (
          <span key={cls} className={`h-3 w-3 rounded-sm ${cls}`} />
        ))}
        <span>More</span>
      </div>
    </div>
  );
}
