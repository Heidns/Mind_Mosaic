import { useMemo } from 'react';
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from 'recharts';
import { useTheme } from '../../context/ThemeContext';
import {
  dailyTotals,
  subjectBreakdown,
  focusTrend,
  summaryStats,
  heatmapData,
} from '../../utils/analytics';
import { InsightsPanel } from './InsightsPanel';
import { formatDuration } from '../../utils/formatTime';

const HEAT_LEVELS = [
  'bg-slate-700/40',
  'bg-indigo-900',
  'bg-indigo-700',
  'bg-indigo-500',
  'bg-indigo-400',
];

function StatTile({ label, value, sub }) {
  const theme = useTheme();
  return (
    <div className={`rounded-xl border p-4 ${theme.input} ${theme.border}`}>
      <p className={`text-xs font-medium uppercase tracking-wide ${theme.textMuted}`}>{label}</p>
      <p className={`mt-1 text-2xl font-bold ${theme.textPrimary}`}>{value}</p>
      {sub && <p className={`mt-0.5 text-xs ${theme.textMuted}`}>{sub}</p>}
    </div>
  );
}

function ChartCard({ title, children, height = 200 }) {
  const theme = useTheme();
  return (
    <div className={`rounded-xl border p-4 ${theme.input} ${theme.border}`}>
      <h3 className={`mb-3 text-sm font-semibold ${theme.textSecondary}`}>{title}</h3>
      <div style={{ height }}>
        <ResponsiveContainer width="100%" height="100%">
          {children}
        </ResponsiveContainer>
      </div>
    </div>
  );
}

/**
 * Focus analytics.
 *
 * The app has always captured duration, subject, focus rating, and timestamp for every session and
 * never surfaced any of it. Aggregation is memoized and runs entirely client-side over the sessions
 * already loaded — no extra reads, and no server compute to pay for.
 */
export function AnalyticsDashboard({ sessions }) {
  const theme = useTheme();

  const stats = useMemo(() => summaryStats(sessions), [sessions]);
  const daily = useMemo(() => dailyTotals(sessions, 14), [sessions]);
  const subjects = useMemo(() => subjectBreakdown(sessions), [sessions]);
  const trend = useMemo(() => focusTrend(sessions, 14), [sessions]);
  const heatmap = useMemo(() => heatmapData(sessions, 91), [sessions]);

  const axisStyle = { fontSize: 11, fill: 'currentColor' };
  const gridColor = theme.dark ? '#334155' : '#cbd5e1';
  const tooltipStyle = {
    backgroundColor: theme.dark ? '#1e293b' : '#ffffff',
    border: `1px solid ${gridColor}`,
    borderRadius: '8px',
    fontSize: '12px',
    color: theme.dark ? '#f1f5f9' : '#0f172a',
  };

  if (stats.totalSessions === 0) {
    return (
      <section
        className={`z-10 mx-auto mt-8 w-full max-w-md rounded-2xl border p-8 text-center shadow-2xl backdrop-blur-sm ${theme.surface} ${theme.border}`}
        aria-label="Focus analytics"
      >
        <h2 className={`mb-2 text-2xl font-bold ${theme.accent}`}>Focus Analytics</h2>
        <p className={`text-sm ${theme.textMuted}`}>
          Complete a few sessions and your focus trends will appear here.
        </p>
      </section>
    );
  }

  return (
    <section
      className={`z-10 mx-auto mt-8 w-full max-w-3xl rounded-2xl border p-6 shadow-2xl backdrop-blur-sm md:p-8 ${theme.surface} ${theme.border} ${theme.textPrimary}`}
      aria-label="Focus analytics"
    >
      <h2 className={`mb-6 text-center text-2xl font-bold ${theme.accent}`}>Focus Analytics</h2>

      <div className="mb-6 grid grid-cols-2 gap-3 md:grid-cols-4">
        <StatTile
          label="Today"
          value={formatDuration(stats.todayMinutes * 60)}
          sub={`${stats.totalSessions} sessions all time`}
        />
        <StatTile
          label="Total focus"
          value={formatDuration(stats.totalMinutes * 60)}
          sub={`avg ${Math.round(stats.averageMinutes)} min/session`}
        />
        <StatTile
          label="High focus"
          value={stats.highFocusRate === null ? '—' : `${stats.highFocusRate}%`}
          sub="of rated sessions"
        />
        <StatTile
          label="Streak"
          value={`${stats.streak.current} day${stats.streak.current === 1 ? '' : 's'}`}
          sub={`longest ${stats.streak.longest}`}
        />
      </div>

      <InsightsPanel sessions={sessions} />

      <div className="mt-6 grid gap-4 md:grid-cols-2">
        <ChartCard title="Focus minutes — last 14 days">
          <BarChart data={daily} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
            <XAxis dataKey="label" tick={axisStyle} interval="preserveStartEnd" />
            <YAxis tick={axisStyle} />
            <Tooltip
              contentStyle={tooltipStyle}
              cursor={{ fill: gridColor, opacity: 0.2 }}
              formatter={(value) => [`${value} min`, 'Focus']}
            />
            <Bar dataKey="minutes" fill="#6366f1" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ChartCard>

        <ChartCard title="Time by subject">
          <PieChart>
            <Pie
              data={subjects}
              dataKey="minutes"
              nameKey="subject"
              innerRadius="52%"
              outerRadius="80%"
              paddingAngle={2}
            >
              {subjects.map((entry) => (
                <Cell key={entry.subject} fill={entry.hex} stroke="none" />
              ))}
            </Pie>
            <Tooltip
              contentStyle={tooltipStyle}
              formatter={(value, name) => [`${value} min`, name]}
            />
          </PieChart>
        </ChartCard>
      </div>

      {/* Subject legend — a donut with no labels is unreadable on its own. */}
      <ul className="mt-3 flex flex-wrap justify-center gap-x-4 gap-y-1">
        {subjects.map((entry) => (
          <li key={entry.subject} className={`flex items-center gap-1.5 text-xs ${theme.textMuted}`}>
            <span
              className="inline-block h-2.5 w-2.5 rounded-full"
              style={{ backgroundColor: entry.hex }}
              aria-hidden="true"
            />
            {entry.subject} · {Math.round(entry.minutes)}m
          </li>
        ))}
      </ul>

      <div className="mt-4">
        <ChartCard title="High-focus rate — last 14 days">
          <LineChart data={trend} margin={{ top: 4, right: 8, left: -20, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
            <XAxis dataKey="label" tick={axisStyle} interval="preserveStartEnd" />
            <YAxis tick={axisStyle} domain={[0, 100]} unit="%" />
            <Tooltip
              contentStyle={tooltipStyle}
              formatter={(value) => [value === null ? 'No sessions' : `${value}%`, 'High focus']}
            />
            <Line
              type="monotone"
              dataKey="highFocusRate"
              stroke="#10b981"
              strokeWidth={2}
              dot={{ r: 3 }}
              connectNulls
            />
          </LineChart>
        </ChartCard>
      </div>

      <div className={`mt-4 rounded-xl border p-4 ${theme.input} ${theme.border}`}>
        <h3 className={`mb-3 text-sm font-semibold ${theme.textSecondary}`}>
          Consistency — last 13 weeks
        </h3>
        <div className="flex flex-wrap gap-1">
          {heatmap.map((cell) => (
            <span
              key={cell.key}
              className={`h-3.5 w-3.5 rounded-sm ${HEAT_LEVELS[cell.level]}`}
              title={`${cell.key}: ${Math.round(cell.minutes)} min`}
            />
          ))}
        </div>
        <div className={`mt-3 flex items-center justify-end gap-1.5 text-xs ${theme.textMuted}`}>
          <span>Less</span>
          {HEAT_LEVELS.map((cls, i) => (
            <span key={cls} className={`h-3 w-3 rounded-sm ${cls}`} aria-hidden="true" data-level={i} />
          ))}
          <span>More</span>
        </div>
      </div>
    </section>
  );
}
