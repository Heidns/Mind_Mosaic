import { useMemo } from 'react';
import {
  BarChart,
  Bar,
  LineChart,
  Line,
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
import { SessionMosaic } from '../mosaic/SessionMosaic';
import { ConsistencyCalendar } from './ConsistencyCalendar';
import { InsightsPanel } from './InsightsPanel';
import { formatDuration } from '../../utils/formatTime';

function Stat({ label, value, sub }) {
  const theme = useTheme();
  return (
    <div>
      <p className={`text-base ${theme.textSecondary}`}>{label}</p>
      <p
        className={`text-4xl font-semibold tabular-nums leading-tight sm:text-5xl xl:text-6xl ${theme.textPrimary}`}
      >
        {value}
      </p>
      <p className={`mt-1 text-base ${theme.textSecondary}`}>{sub}</p>
    </div>
  );
}

function Block({ title, children }) {
  const theme = useTheme();
  return (
    <div className="min-w-0">
      <h3 className={`mb-4 text-xl font-semibold ${theme.textPrimary}`}>{title}</h3>
      {children}
    </div>
  );
}

/** The chart itself is hidden from assistive tech; the same figures are in the table below it. */
function Chart({ children }) {
  return (
    <div aria-hidden="true" className="h-[260px]">
      <ResponsiveContainer width="100%" height="100%">
        {children}
      </ResponsiveContainer>
    </div>
  );
}

/** Time per subject, longest first, each bar labelled where it is drawn. */
function SubjectBars({ subjects }) {
  const theme = useTheme();
  const longest = Math.max(...subjects.map((s) => s.minutes));
  const total = subjects.reduce((sum, s) => sum + s.minutes, 0);

  return (
    <ul className="space-y-3">
      {subjects.map((entry) => (
        <li key={entry.subject}>
          <div className={`mb-1 flex justify-between gap-3 text-sm ${theme.textSecondary}`}>
            <span className="min-w-0 break-words">
              {`${entry.subject} · ${Math.round(entry.minutes)}m`}
            </span>
            <span className="tabular-nums">{Math.round((entry.minutes / total) * 100)}%</span>
          </div>
          <div
            aria-hidden="true"
            className="h-2.5 rounded-sm"
            style={{
              width: `${Math.max(1, (entry.minutes / longest) * 100)}%`,
              backgroundColor: entry.hex,
            }}
          />
        </li>
      ))}
    </ul>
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

  // Newest first in state; a mosaic grows, so it reads oldest to newest.
  const tiles = useMemo(
    () => sessions.filter((s) => s.duration > 0).slice(0, 150).reverse(),
    [sessions]
  );

  const axisStyle = { fontSize: 12, fill: 'currentColor' };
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
        className="w-full px-4 py-10 sm:px-8 lg:px-14"
        aria-label="Focus analytics"
      >
        <h2 className={`mb-3 text-4xl font-semibold ${theme.textPrimary}`}>Focus Analytics</h2>
        <p className={`text-lg ${theme.textSecondary}`}>
          Complete a few sessions and your focus trends will appear here.
        </p>
      </section>
    );
  }

  return (
    <section
      className={`w-full px-4 py-12 sm:px-8 lg:px-14 lg:py-16 ${theme.textPrimary}`}
      aria-label="Focus analytics"
    >
      <h2 className={`mb-8 text-5xl font-semibold leading-none lg:text-7xl ${theme.textPrimary}`}>Focus Analytics</h2>

      <div>
        <Block title="Your mosaic">
          <SessionMosaic
            sessions={tiles}
            label={`Your last ${tiles.length} sessions as tiles. Each one is listed in Session History.`}
            tileHeight={56}
            minuteWidth={2.6}
          />
          <p className={`mt-4 text-base ${theme.textSecondary}`}>
            Each tile is a session. Wider is longer, colour is the subject, faded was low focus.
          </p>
        </Block>
      </div>

      <div className="my-12 grid grid-cols-2 gap-x-6 gap-y-9 lg:grid-cols-4">
        <Stat
          label="Today"
          value={formatDuration(stats.todayMinutes * 60)}
          sub={`${stats.totalSessions} sessions all time`}
        />
        <Stat
          label="Total focus"
          value={formatDuration(stats.totalMinutes * 60)}
          sub={`avg ${Math.round(stats.averageMinutes)} min/session`}
        />
        <Stat
          label="High focus"
          value={stats.highFocusRate === null ? '—' : `${stats.highFocusRate}%`}
          sub="of rated sessions"
        />
        <Stat
          label="Streak"
          value={`${stats.streak.current} day${stats.streak.current === 1 ? '' : 's'}`}
          sub={`longest ${stats.streak.longest}`}
        />
      </div>

      <InsightsPanel sessions={sessions} />

      <div className="mt-16 grid gap-x-16 gap-y-14 lg:grid-cols-2">
        <Block title="Focus minutes, last 14 days">
          <Chart>
            <BarChart data={daily} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
              <CartesianGrid stroke={gridColor} vertical={false} />
              <XAxis dataKey="label" tick={axisStyle} interval="preserveStartEnd" tickLine={false} />
              <YAxis tick={axisStyle} tickLine={false} axisLine={false} />
              <Tooltip
                contentStyle={tooltipStyle}
                cursor={{ fill: gridColor, opacity: 0.2 }}
                formatter={(value) => [`${value} min`, 'Focus']}
              />
              <Bar dataKey="minutes" fill="#6366f1" radius={[3, 3, 0, 0]} />
            </BarChart>
          </Chart>
        </Block>

        <Block title="High-focus rate, last 14 days">
          <Chart>
            {/* Straight segments, broken on days without sessions: a smoothed line drew rates that
                were never recorded. */}
            <LineChart data={trend} margin={{ top: 4, right: 8, left: -12, bottom: 0 }}>
              <CartesianGrid stroke={gridColor} vertical={false} />
              <XAxis dataKey="label" tick={axisStyle} interval="preserveStartEnd" tickLine={false} />
              <YAxis
                tick={axisStyle}
                domain={[0, 100]}
                ticks={[0, 50, 100]}
                unit="%"
                tickLine={false}
                axisLine={false}
              />
              <Tooltip
                contentStyle={tooltipStyle}
                formatter={(value) => [`${value}%`, 'High focus']}
              />
              <Line
                type="linear"
                dataKey="highFocusRate"
                stroke={theme.dark ? '#34d399' : '#047857'}
                strokeWidth={2}
                dot={{ r: 3, fill: theme.dark ? '#34d399' : '#047857' }}
                isAnimationActive={false}
              />
            </LineChart>
          </Chart>
        </Block>

        <Block title="Time by subject">
          <SubjectBars subjects={subjects} />
        </Block>

        <Block title="Consistency, last 13 weeks">
          <ConsistencyCalendar cells={heatmap} />
        </Block>
      </div>

      <details className={`mt-8 text-sm ${theme.textSecondary}`}>
        <summary className="w-fit cursor-pointer rounded py-1 font-semibold">
          Daily figures as a table
        </summary>
        <table className="mt-3 w-full max-w-md text-left tabular-nums">
          <caption className="sr-only-text">Focus per day, last 14 days</caption>
          <thead>
            <tr>
              <th scope="col" className="py-1.5 pr-3 font-semibold">Day</th>
              <th scope="col" className="py-1.5 pr-3 text-right font-semibold">Minutes</th>
              <th scope="col" className="py-1.5 text-right font-semibold">Rated high</th>
            </tr>
          </thead>
          <tbody>
            {daily.map((day, i) => (
              <tr key={day.key} className={`border-t ${theme.border}`}>
                <th scope="row" className="py-1.5 pr-3 font-normal">{day.label}</th>
                <td className="py-1.5 pr-3 text-right">{Math.round(day.minutes)}</td>
                <td className="py-1.5 text-right">
                  {trend[i].highFocusRate === null ? 'No sessions' : `${trend[i].highFocusRate}%`}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </section>
  );
}
