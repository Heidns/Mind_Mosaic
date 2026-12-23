import { useState } from 'react';
import { DURATION_FIELDS, clampDuration } from '../modals/settingsConfig';
import { formatDuration } from '../../utils/formatTime';

/** Your Pomodoro round, drawn to scale while you change it. */
export function Intervals({ preferences, onChange }) {
  const [drafts, setDrafts] = useState({});

  const commit = (field) => {
    if (drafts[field.name] === undefined) return;
    const value = Math.round(clampDuration(drafts[field.name], field.min, field.max));
    onChange({ [field.name]: value });
    setDrafts(({ [field.name]: _done, ...rest }) => rest);
  };

  // Follow the typing while it is a usable number, otherwise keep the last good round on screen.
  const live = Object.fromEntries(
    DURATION_FIELDS.map((f) => {
      const typed = Number(drafts[f.name]);
      const usable = drafts[f.name] && Number.isInteger(typed) && typed >= f.min && typed <= f.max;
      return [f.name, usable ? typed : preferences[f.name]];
    })
  );
  const round = [];
  for (let i = 1; i <= live.longBreakInterval; i += 1) {
    round.push({ kind: 'work', minutes: live.work });
    round.push(
      i === live.longBreakInterval
        ? { kind: 'long', minutes: live.longBreak }
        : { kind: 'short', minutes: live.shortBreak }
    );
  }
  const total = round.reduce((sum, part) => sum + part.minutes, 0);

  return (
    <section className="lp-intervals">
      <div className="lp-intervals-copy">
        <h2>Set the rhythm, or just start the clock.</h2>
        <p>
          Pomodoro runs work and breaks in rounds. Tracker is a stopwatch that runs until you stop
          it. They keep separate time, so you can switch between them.
        </p>
      </div>

      <div
        className="lp-round"
        role="img"
        aria-label={`${live.longBreakInterval} work sessions of ${live.work} minutes with ${live.shortBreak}-minute breaks, then a ${live.longBreak}-minute break.`}
      >
        {round.map((part, i) => (
          <span key={i} data-kind={part.kind} style={{ flexGrow: part.minutes }} />
        ))}
      </div>
      <p className="lp-round-total">One round takes {formatDuration(total * 60)}.</p>

      <div className="lp-fields">
        {DURATION_FIELDS.map((field) => (
          <label key={field.name}>
            <span>
              {field.label} <small>({field.unit})</small>
            </span>
            <input
              type="number"
              inputMode="numeric"
              name={`round-${field.name}`}
              min={field.min}
              max={field.max}
              value={drafts[field.name] ?? preferences[field.name]}
              onChange={(e) => setDrafts((d) => ({ ...d, [field.name]: e.target.value }))}
              onBlur={() => commit(field)}
              onKeyDown={(e) => e.key === 'Enter' && commit(field)}
            />
          </label>
        ))}
      </div>
      <p className="lp-note">Saved on this device. Start as a guest and your timer uses them.</p>
    </section>
  );
}
