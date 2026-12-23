import { useEffect, useRef, useState } from 'react';
import { SessionMosaic } from '../mosaic/SessionMosaic';
import { HighFocusIcon, LowFocusIcon } from '../Icons';
import { getSubjectHex } from '../../utils/colors';

const LONGEST = 60;

/** The whole loop of the app in a few seconds: time it, rate it, keep it. */
export function LayATile({ laid, onLay, onReset }) {
  const [subject, setSubject] = useState('Physics');
  const [phase, setPhase] = useState('idle'); // idle | running | rating
  const [minutes, setMinutes] = useState(0);
  const startedAt = useRef(0);
  const mainRef = useRef(null);
  const highRef = useRef(null);

  useEffect(() => {
    if (phase !== 'running') return undefined;
    const id = setInterval(() => {
      const passed = Math.min(LONGEST, (Date.now() - startedAt.current) / 1000);
      setMinutes(passed);
      if (passed >= LONGEST) setPhase('rating');
    }, 80);
    return () => clearInterval(id);
  }, [phase]);

  // The pressed button is replaced by the rating pair, so focus follows it there.
  useEffect(() => {
    if (phase === 'rating') highRef.current?.focus({ preventScroll: true });
  }, [phase]);

  const start = () => {
    startedAt.current = Date.now();
    setMinutes(0);
    setPhase('running');
  };
  const stop = () => {
    setMinutes(Math.max(1, Math.min(LONGEST, (Date.now() - startedAt.current) / 1000)));
    setPhase('rating');
  };
  const rate = (focusLevel) => {
    onLay({
      docId: `demo-${Date.now()}`,
      subject: subject.trim() || 'General',
      duration: Math.round(minutes) * 60,
      focusLevel,
    });
    setPhase('idle');
    setMinutes(0);
    requestAnimationFrame(() => mainRef.current?.focus({ preventScroll: true }));
  };

  const shown = phase === 'running' ? Math.floor(minutes) : Math.round(minutes);
  const last = laid[laid.length - 1];

  return (
    <section className="lp-lay" id="try">
      <div className="lp-lay-head">
        <h2>Lay one yourself.</h2>
        <p>Here, one second counts as a minute.</p>
      </div>

      <div className="lp-lay-bench">
        <div
          className="lp-lay-tile"
          data-phase={phase}
          style={{
            backgroundColor: getSubjectHex(subject.trim() || 'General'),
            width: `${3 + (minutes / LONGEST) * 97}%`,
          }}
        />
        <p className="lp-lay-count">
          <strong>{shown}</strong> min
        </p>
      </div>

      <div className="lp-lay-controls">
        <label>
          Subject
          <input
            type="text"
            name="demo-subject"
            autoComplete="off"
            maxLength={24}
            value={subject}
            disabled={phase === 'running'}
            onChange={(e) => setSubject(e.target.value)}
          />
        </label>
        {phase === 'rating' ? (
          <div className="lp-lay-rate" role="group" aria-label="How focused were you?">
            <span>How focused were you?</span>
            <button ref={highRef} type="button" className="lp-btn" onClick={() => rate('high')}>
              <HighFocusIcon /> High focus
            </button>
            <button type="button" className="lp-btn is-quiet" onClick={() => rate('low')}>
              <LowFocusIcon /> Low focus
            </button>
          </div>
        ) : (
          <button
            ref={mainRef}
            type="button"
            className="lp-btn"
            onClick={phase === 'running' ? stop : start}
          >
            {phase === 'running' ? 'Stop the timer' : 'Start the timer'}
          </button>
        )}
      </div>

      <div className="lp-lay-result">
        <p role="status">
          {last
            ? `${last.subject}, ${last.duration / 60} min, ${last.focusLevel} focus. ${laid.length === 1 ? 'Your first tile.' : `${laid.length} tiles so far.`}`
            : 'Your tiles will line up here.'}
        </p>
        {laid.length > 0 && (
          <>
            <SessionMosaic
              sessions={laid}
              label={`${laid.length} practice tiles`}
              tileHeight={64}
              minuteWidth={11}
            />
            <button type="button" className="lp-text-btn" onClick={onReset}>
              Clear the tiles
            </button>
          </>
        )}
      </div>
    </section>
  );
}
