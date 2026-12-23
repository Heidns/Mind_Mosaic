import { useMemo } from 'react';
import { generateInsights } from '../../utils/insights';
import { getSubjectHex } from '../../utils/colors';

const HOURS = Array.from({ length: 15 }, (_, i) => i + 8);
const hourLabel = (hour) =>
  new Date(2026, 0, 1, hour).toLocaleTimeString(undefined, { hour: 'numeric' });

/** The sample term stacked by hour, beside what the app's own rules say about it. */
export function Patterns({ sessions }) {
  const findings = useMemo(
    () =>
      generateInsights(sessions, new Date(), 6).findings.filter((f) => f.kind === 'pattern').slice(0, 2),
    [sessions]
  );
  const byHour = useMemo(
    () =>
      HOURS.map((hour) => ({
        hour,
        sessions: sessions
          .filter((s) => new Date(s.date).getHours() === hour)
          .sort((a, b) => a.focusLevel.localeCompare(b.focusLevel)),
      })),
    [sessions]
  );

  return (
    <section className="lp-patterns">
      <h2>After eight sessions, it starts to notice things.</h2>
      <div className="lp-hours" aria-hidden="true">
        {byHour.map(({ hour, sessions: stack }) => (
          <div key={hour}>
            {stack.map((s) => (
              <span
                key={s.docId}
                style={{
                  backgroundColor: getSubjectHex(s.subject),
                  opacity: s.focusLevel === 'low' ? 0.3 : 1,
                }}
              />
            ))}
            <small>{hour % 2 === 0 ? hourLabel(hour) : ''}</small>
          </div>
        ))}
      </div>
      <p className="lp-note">Sample term, stacked by starting hour. Faded tiles were low focus.</p>
      <ul className="lp-findings">
        {findings.map((finding) => (
          <li key={finding.id}>
            <h3>{finding.title}</h3>
            <p>{finding.detail}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
