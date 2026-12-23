import { useState } from 'react';
import { formatDuration } from '../../utils/formatTime';

const TASKS = [
  { id: 'essay', text: 'Draft the history essay', minutes: 75 },
  { id: 'set', text: 'Finish problem set 4', minutes: 50 },
  { id: 'read', text: 'Read chapter 6', minutes: 0 },
];

/** Pick a task, finish a session, and the time lands on it. */
export function Credit() {
  const [active, setActive] = useState('set');
  const [added, setAdded] = useState({});
  const current = TASKS.find((t) => t.id === active);

  return (
    <section className="lp-credit">
      <h2>Give the time to a task.</h2>
      <fieldset>
        <legend>Choose what you’re working on</legend>
        {TASKS.map((task) => {
          const minutes = task.minutes + (added[task.id] || 0);
          return (
            <label key={task.id} data-on={active === task.id}>
              <input
                type="radio"
                name="sample-task"
                checked={active === task.id}
                onChange={() => setActive(task.id)}
              />
              <span className="lp-credit-name">{task.text}</span>
              <span className="lp-credit-time">
                {minutes ? formatDuration(minutes * 60) : 'Not started'}
              </span>
            </label>
          );
        })}
      </fieldset>
      <div className="lp-credit-action">
        <button
          type="button"
          className="lp-btn is-light"
          onClick={() => setAdded((a) => ({ ...a, [active]: (a[active] || 0) + 25 }))}
        >
          Finish a 25 min session
        </button>
        <p role="status">
          {added[active] ? `${added[active]} min added to “${current.text}”.` : ''}
        </p>
      </div>
    </section>
  );
}
