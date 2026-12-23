import { memo, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useTheme } from '../../context/ThemeContext';
import { MODES } from '../../hooks/timerReducer';
import { getSubjectHex } from '../../utils/colors';
import { dayKey, formatDuration } from '../../utils/formatTime';
import { hash, shade } from './mosaicUtils';

const SWELL = 13;
const JOINT = 3;
const BREAK_COLOUR = '#14b8a6';
/** Longer than any session worth drawing minute by minute. */
const MOST_TILES = 720;

const swell = (x, y) => Math.sin(x * 0.0046 + y * 0.009 + 0.6) * SWELL * 0.7 + Math.sin(x * 0.0101 - y * 0.006) * SWELL * 0.3;

/** A tile between two x positions, its top and bottom following the swell of the wall. */
function outline(left, right, top, bottom) {
  const steps = Math.max(1, Math.ceil((right - left) / 28));
  const at = (i, y) => {
    const x = left + ((right - left) * i) / steps;
    return `${x.toFixed(1)} ${(y + swell(x, y)).toFixed(1)}`;
  };
  const points = [];
  for (let i = 0; i <= steps; i += 1) points.push(at(i, top));
  for (let i = steps; i >= 0; i -= 1) points.push(at(i, bottom));
  return `M${points.join('L')}Z`;
}

/** Tiles for the session in hand, laid from the bottom left like a wall. */
function layBed(count, width, top, height) {
  const rows = Math.max(1, Math.min(count, Math.round(Math.sqrt((1.25 * count * height) / width))));
  const rowHeight = height / rows;
  const tiles = [];
  for (let r = 0; r < rows; r += 1) {
    const inRow = Math.floor((count * (r + 1)) / rows) - Math.floor((count * r) / rows);
    const weights = Array.from({ length: inRow }, (_, i) => 0.78 + hash(i, r + 4) * 0.44);
    const scale = width / weights.reduce((sum, w) => sum + w, 0);
    const y = top + height - (r + 1) * rowHeight;
    let x = 0;
    for (const weight of weights) {
      tiles.push({ left: x, right: x + weight * scale - JOINT, top: y, bottom: y + rowHeight - JOINT });
      x += weight * scale;
    }
  }
  return tiles;
}

/** Today's finished sessions, five hours to a row and never stretched past two hours a screen. */
function layDay(sessions, width, top, rowHeight, rows) {
  const total = sessions.reduce((sum, s) => sum + s.duration / 60, 0);
  const perRow = Math.max(120, total / rows);
  const scale = width / perRow;
  const cursor = Array(rows).fill(0);
  let run = 0;
  return sessions.map((session) => {
    const minutes = session.duration / 60;
    const row = Math.min(rows - 1, Math.floor((run + minutes / 2) / perRow));
    run += minutes;
    const left = cursor[row];
    cursor[row] += Math.max(8, minutes * scale);
    const y = top + row * rowHeight;
    return { session, d: outline(left, Math.max(left + 4, cursor[row] - JOINT), y, y + rowHeight - JOINT) };
  });
}

const Laid = memo(function Laid({ tiles, count, pours }) {
  return tiles.slice(0, count).map((tile, i) => (
    <path
      key={i}
      className="wall-minute"
      d={outline(tile.left, tile.right, tile.top, tile.bottom)}
      fill={pours[Math.floor(hash(i, 5) * pours.length)]}
    />
  ));
});

/**
 * The picture the app is named after. The session in hand is laid one tile a minute, on top of the
 * sessions already finished today.
 */
export function DayWall({ timer, subject, sessions, children }) {
  const theme = useTheme();
  const boxRef = useRef(null);
  const [size, setSize] = useState({ width: 1200, height: 320 });

  useLayoutEffect(() => {
    const box = boxRef.current;
    const measure = () => {
      if (box.clientWidth && box.clientHeight) {
        setSize({ width: box.clientWidth, height: box.clientHeight });
      }
    };
    const watcher = new ResizeObserver(measure);
    watcher.observe(box);
    measure();
    return () => watcher.disconnect();
  }, []);

  const isPomodoro = timer.state.mode === MODES.POMODORO;
  const target = Math.max(1, Math.round(timer.state.targetMs / 60000));
  const minutes = isPomodoro ? timer.progress * target : timer.seconds / 60;
  // The Tracker has no target, so its wall simply gains another hour of room each time it fills.
  const count = Math.min(
    MOST_TILES,
    isPomodoro ? target : (Math.floor(minutes / 60) + 1) * 60
  );
  const whole = Math.min(count, Math.floor(minutes + 1e-6));
  const part = whole < count ? minutes - whole : 0;

  const colour = timer.isBreak ? BREAK_COLOUR : getSubjectHex(subject.trim() || 'General');
  const pours = useMemo(() => [-0.06, -0.01, 0.04, 0.08].map((a) => shade(colour, a)), [colour]);

  const today = dayKey(new Date().toISOString());
  const finished = useMemo(
    () => sessions.filter((s) => s.duration > 0 && dayKey(s.date) === today).reverse(),
    [sessions, today]
  );
  const finishedSeconds = finished.reduce((sum, s) => sum + s.duration, 0);

  const { bed, day } = useMemo(() => {
    const { width, height } = size;
    const rows = finished.length ? Math.min(3, Math.ceil(finishedSeconds / 18000)) : 0;
    const rowHeight = Math.max(24, Math.min(46, height * 0.15));
    const bedHeight = height - SWELL * 2 - rows * rowHeight;
    return {
      bed: layBed(count, width, SWELL, bedHeight),
      day: rows ? layDay(finished, width, SWELL + bedHeight, rowHeight, rows) : [],
    };
  }, [size, count, finished, finishedSeconds]);

  // The empty places are one path per shade, so an hour of them costs four elements.
  const places = useMemo(() => {
    const shades = [[], [], [], []];
    bed.forEach((t, i) => {
      shades[Math.floor(hash(i, 8) * 4)].push(outline(t.left, t.right, t.top, t.bottom));
    });
    return shades.map((paths) => paths.join(''));
  }, [bed]);

  const next = bed[whole];
  const summary = finished.length
    ? `Today: ${formatDuration(finishedSeconds)} in ${finished.length} session${finished.length === 1 ? '' : 's'}.`
    : 'Nothing laid today yet.';

  return (
    <div className="flex flex-1 flex-col">
      <div ref={boxRef} className="relative min-h-[13rem] flex-1 overflow-hidden">
        <svg
          role="img"
          aria-label={`${summary} ${whole} minute${whole === 1 ? '' : 's'} laid in the current ${timer.isBreak ? 'break' : 'session'}.`}
          className="absolute inset-0 h-full w-full"
          viewBox={`0 0 ${size.width} ${size.height}`}
          preserveAspectRatio="none"
        >
          {/* A new phase is a new wall. Without the key, the old one's colours fade into its places. */}
          <g key={`${timer.state.mode}-${timer.state.phase}`}>
            <g fill={colour} className="wall-places">
              {places.map((d, i) => (
                <path key={i} d={d} opacity={0.17 + i * 0.04} />
              ))}
            </g>
            <Laid tiles={bed} count={whole} pours={pours} />
            {next && part > 0 && (
              <path
                d={outline(next.left, next.left + (next.right - next.left) * part, next.top, next.bottom)}
                fill={pours[Math.floor(hash(whole, 5) * 4)]}
              />
            )}
          </g>
          {day.map(({ session, d }) => (
            <path
              key={session.docId}
              className="wall-tile"
              d={d}
              fill={getSubjectHex(session.subject || 'General')}
              fillOpacity={session.focusLevel === 'low' ? 0.4 : 1}
            >
              <title>{`${session.name || 'Untitled Session'}, ${formatDuration(session.duration)}`}</title>
            </path>
          ))}
        </svg>
      </div>
      <div className="stage-inset flex min-h-[4rem] flex-wrap items-center justify-between gap-x-6 gap-y-2 py-2">
        <p className={`text-base ${theme.textSecondary}`}>
          <span className={`font-semibold ${theme.textPrimary}`}>{summary}</span> One tile a minute.
        </p>
        {children}
      </div>
    </div>
  );
}
