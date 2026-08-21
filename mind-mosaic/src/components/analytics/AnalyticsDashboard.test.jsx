import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { AnalyticsDashboard } from './AnalyticsDashboard';
import { ThemeProvider } from '../../context/ThemeContext';
import { makeSession, resetFactoryCounter } from '../../test/factories';

function renderDashboard(sessions) {
  return render(
    <ThemeProvider themeId="theme-slate">
      <AnalyticsDashboard sessions={sessions} />
    </ThemeProvider>
  );
}

/** Local-midnight ISO for `daysAgo` days before now. */
function daysAgoIso(daysAgo, hour = 10) {
  const d = new Date();
  d.setHours(hour, 0, 0, 0);
  d.setDate(d.getDate() - daysAgo);
  return d.toISOString();
}

beforeEach(() => resetFactoryCounter());

describe('AnalyticsDashboard', () => {
  it('explains itself rather than rendering blank charts when there is no history', () => {
    renderDashboard([]);

    expect(screen.getByRole('region', { name: /focus analytics/i })).toBeInTheDocument();
    expect(screen.getByText(/complete a few sessions/i)).toBeInTheDocument();
  });

  it('renders the headline stat tiles from real sessions', () => {
    renderDashboard([
      makeSession({ date: daysAgoIso(0), duration: 1500, focusLevel: 'high' }),
      makeSession({ date: daysAgoIso(0), duration: 900, focusLevel: 'high' }),
      makeSession({ date: daysAgoIso(1), duration: 1200, focusLevel: 'low' }),
    ]);

    expect(screen.getByText('Today')).toBeInTheDocument();
    expect(screen.getByText('Total focus')).toBeInTheDocument();
    expect(screen.getByText('High focus')).toBeInTheDocument();
    expect(screen.getByText('Streak')).toBeInTheDocument();

    // 1500s + 900s today = 40m; 67% of three sessions rated high.
    expect(screen.getByText('40m')).toBeInTheDocument();
    expect(screen.getByText('67%')).toBeInTheDocument();
    // Two consecutive days with sessions.
    expect(screen.getByText('2 days')).toBeInTheDocument();
  });

  it('renders every chart section and the subject legend', () => {
    const sessions = Array.from({ length: 10 }, (_, i) =>
      makeSession({
        date: daysAgoIso(i % 5),
        subject: i % 2 === 0 ? 'Physics' : 'History',
        duration: 1500,
      })
    );
    renderDashboard(sessions);

    expect(screen.getByText(/focus minutes/i)).toBeInTheDocument();
    expect(screen.getByText(/time by subject/i)).toBeInTheDocument();
    expect(screen.getByText(/high-focus rate/i)).toBeInTheDocument();
    expect(screen.getByText(/consistency/i)).toBeInTheDocument();

    // The donut carries no labels of its own, so the legend has to name the subjects.
    expect(screen.getByText(/Physics · \d+m/)).toBeInTheDocument();
    expect(screen.getByText(/History · \d+m/)).toBeInTheDocument();
  });

  it('tells the user how much more history the insights need', () => {
    renderDashboard([makeSession({ date: daysAgoIso(0) })]);
    expect(screen.getByText(/7 more sessions/i)).toBeInTheDocument();
  });

  it('surfaces insight findings once there is enough history', () => {
    const sessions = [
      ...Array.from({ length: 6 }, (_, i) =>
        makeSession({ date: daysAgoIso(i, 9), focusLevel: 'high' })
      ),
      ...Array.from({ length: 6 }, (_, i) =>
        makeSession({ date: daysAgoIso(i, 23), focusLevel: 'low' })
      ),
    ];
    renderDashboard(sessions);

    expect(screen.getByText(/your patterns/i)).toBeInTheDocument();
    expect(screen.getByText(/focus depends on when you work/i)).toBeInTheDocument();
  });

  it('ignores unusable records instead of rendering NaN', () => {
    renderDashboard([
      makeSession({ date: daysAgoIso(0), duration: 1200 }),
      makeSession({ duration: 0 }),
      makeSession({ date: 'not-a-date' }),
    ]);

    expect(screen.queryByText(/NaN/)).not.toBeInTheDocument();
    // Only the one usable record counts, so Today and Total both read 20m.
    expect(screen.getAllByText('20m')).toHaveLength(2);
    expect(screen.getByText(/1 sessions all time/)).toBeInTheDocument();
  });
});
