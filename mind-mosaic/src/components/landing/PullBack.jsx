import { useEffect, useRef, useState } from 'react';
import { getSubjectHex } from '../../utils/colors';
import { formatDuration } from '../../utils/formatTime';
import { layOutTiles, prefersReducedMotion } from '../mosaic/mosaicUtils';

const smooth = (t) => t * t * (3 - 2 * t);
const between = (value, from, to) => Math.max(0, Math.min(1, (value - from) / (to - from)));

/** The high-focus tile whose shape best fills the screen, so the opening view is mostly one tile. */
function bestFit(tiles, width, height) {
  let best = 0;
  let least = Infinity;
  tiles.forEach((tile, i) => {
    if (tile.session.focusLevel !== 'high') return;
    const misfit = Math.abs(Math.log(tile.w / tile.h / (width / height)));
    const offCentre = Math.abs(i / tiles.length - 0.5);
    if (misfit + offCentre < least) {
      least = misfit + offCentre;
      best = i;
    }
  });
  return best;
}

/** Scrolling pulls the view back from a single session, to a week, to the whole term. */
export function PullBack({ sessions }) {
  const rootRef = useRef(null);
  const canvasRef = useRef(null);
  const [stage, setStage] = useState(0);
  const [reduced] = useState(prefersReducedMotion);

  const [focusIndex, setFocusIndex] = useState(() => Math.floor(sessions.length / 2));
  const focus = sessions[focusIndex];
  const total = sessions.reduce((sum, s) => sum + s.duration, 0);

  useEffect(() => {
    const root = rootRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext?.('2d');
    if (!ctx) return undefined;
    let frame = 0;
    let layout = null;
    let chosen = 0;
    let width = 0;
    let height = 0;

    const render = () => {
      frame = 0;
      if (!layout) return;
      const travel = root.offsetHeight - window.innerHeight;
      const progress =
        reduced || travel <= 0 ? 1 : between(-root.getBoundingClientRect().top / travel, 0, 1);
      setStage(progress < 0.24 ? 0 : progress < 0.62 ? 1 : 2);

      const target = layout.tiles[chosen];
      const near = Math.min((width * 0.78) / target.w, (height * 0.74) / target.h);
      // A week is about a thirteenth of the term's area, so a little over three times closer.
      const middle = Math.min(near * 0.7, 3.2);
      const toWeek = smooth(between(progress, 0.06, 0.4));
      const toTerm = smooth(between(progress, 0.52, 0.92));
      const scale = Math.exp(
        Math.log(near) + (Math.log(middle) - Math.log(near)) * toWeek - Math.log(middle) * toTerm
      );
      // Zoom about the chosen tile, easing the picture back to centre as the scale returns to 1.
      const away = near > 1 ? (scale - 1) / (near - 1) : 0;
      const pull = Math.min(1, away * 4);
      // Held inside the picture, so a tile near an edge does not show empty ground beside it.
      const hold = (at, length) => {
        const half = length / 2 / scale;
        return Math.max(half, Math.min(length - half, length / 2 + (at - length / 2) * pull));
      };
      const cx = hold(target.x + target.w / 2, width);
      const cy = hold(target.y + target.h / 2, height);

      ctx.clearRect(0, 0, width, height);
      ctx.textBaseline = 'top';
      for (const tile of layout.tiles) {
        const x = (tile.x - cx) * scale + width / 2;
        const y = (tile.y - cy) * scale + height / 2;
        const w = tile.w * scale;
        const h = tile.h * scale;
        if (x > width || y > height || x + w < 0 || y + h < 0) continue;
        const gap = Math.min(10, 1.5 + scale * 0.8);
        const low = tile.session.focusLevel === 'low';
        ctx.globalAlpha = low ? 0.36 : 1;
        ctx.fillStyle = getSubjectHex(tile.session.subject);
        ctx.beginPath();
        ctx.roundRect(x + gap, y + gap, Math.max(1, w - gap * 2), Math.max(1, h - gap * 2), Math.min(14, 2 + scale));
        ctx.fill();

        const type = Math.min(h * 0.2, w * 0.11, 84);
        if (type > 16) {
          ctx.globalAlpha = Math.min(1, (type - 16) / 4);
          ctx.fillStyle = low ? '#ffffff' : '#12122e';
          ctx.font = `600 ${type}px Figtree, sans-serif`;
          ctx.fillText(tile.session.subject, x + gap + type * 0.6, y + gap + type * 0.55);
          ctx.fillText(formatDuration(tile.session.duration), x + gap + type * 0.6, y + gap + type * 1.7);
        }
      }
      ctx.globalAlpha = 1;
    };
    const request = () => {
      if (!frame) frame = requestAnimationFrame(render);
    };
    const resize = () => {
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      if (!width || !height) return;
      const ratio = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      layout = layOutTiles(sessions, width, height);
      chosen = bestFit(layout.tiles, width, height);
      setFocusIndex(chosen);
      render();
    };

    const sizes = new ResizeObserver(resize);
    sizes.observe(canvas);
    window.addEventListener('scroll', request, { passive: true });
    document.fonts?.ready.then(request);
    resize();
    return () => {
      cancelAnimationFrame(frame);
      sizes.disconnect();
      window.removeEventListener('scroll', request);
    };
  }, [sessions, reduced]);

  const lines = [
    {
      title: 'One session is one tile.',
      text: `${focus.subject}, ${formatDuration(focus.duration)}, ${focus.focusLevel} focus.`,
    },
    {
      title: 'A week starts to take shape.',
      text: 'Colour is the subject. Wider tiles are longer sessions.',
    },
    {
      title: 'A term shows how you work.',
      text: `${sessions.length} sessions, ${Math.round(total / 3600)} hours. Faded tiles were rated low focus. Sample data.`,
    },
  ];

  return (
    <section ref={rootRef} className={`lp-pull ${reduced ? 'is-still' : ''}`}>
      <div className="lp-pull-stage">
        <div className="lp-pull-lines">
          {lines.map((line, i) => (
            <div key={line.title} className="lp-pull-line" data-on={reduced || stage === i}>
              <h2>{line.title}</h2>
              <p>{line.text}</p>
            </div>
          ))}
        </div>
        <canvas ref={canvasRef} aria-hidden="true" />
      </div>
    </section>
  );
}
