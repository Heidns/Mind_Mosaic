import { useEffect, useRef } from 'react';
import { hash, prefersReducedMotion, shade } from './mosaicUtils';

/** Glass colours, top of the picture to the bottom. Repeats widen a band. */
const BANDS = [
  '#e9b949', '#e07a3f', '#d65a8a', '#8a63d2', '#4f46e5', '#4f46e5', '#3f74e0', '#149a92',
  '#8fd0c6', '#3f74e0', '#4338ca', '#4338ca', '#2b2a7c', '#1f1d5c',
];
const MARK = '#ffd35c';

// Glass is never one flat colour, so each band comes in four pours.
const POURS = BANDS.map((hex) => [-0.07, -0.02, 0.03, 0.08].map((a) => shade(hex, a)));

/**
 * Rows of tiles laid along a slow current. Moving a pointer across it turns the tiles it touches
 * to gold, and they fade one by one.
 *
 * Decorative: hidden from assistive tech, still under reduced motion, and stopped off screen.
 */
export function FlowMosaic({ paused = false, className = '' }) {
  const canvasRef = useRef(null);
  const pausedRef = useRef(paused);
  const wakeRef = useRef(() => {});
  pausedRef.current = paused;

  useEffect(() => wakeRef.current(), [paused]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext?.('2d');
    if (!ctx) return undefined;

    const still = prefersReducedMotion();
    const pointer = { x: -999, y: -999, tx: -999, ty: -999, strength: 0 };
    let width = 0;
    let height = 0;
    let size = 26;
    let cols = 0;
    let rows = 0;
    let marks = new Float32Array(0);
    let clock = 8;
    let last = 0;
    let frame = 0;
    let visible = true;

    const current = (x, r) =>
      Math.sin(x * 0.0042 + r * 0.085 + clock * 0.32) * size * 1.15 +
      Math.sin(x * 0.0093 - r * 0.05 + clock * 0.21) * size * 0.5;

    // Push a corner away from the pointer, so the joints open up around it.
    const press = (x, y) => {
      const dx = x - pointer.x;
      const dy = y - pointer.y;
      const d = Math.hypot(dx, dy) || 1;
      const reach = size * 5.5;
      if (d > reach) return [x, y];
      const k = ((1 - d / reach) ** 2 * size * 0.85 * pointer.strength) / d;
      return [x + dx * k, y + dy * k];
    };

    const draw = (dt) => {
      ctx.clearRect(0, 0, width, height);
      const batches = new Map();
      const gap = size * 0.1;
      const top = size * 1.8; // clear of the highest wave, so loose tiles are never cut off

      for (let r = 0; r < rows; r += 1) {
        const offset = hash(r, 7) * size - size * 2;
        const density = Math.min(1, (r + 0.3) / 6);
        for (let c = 0; c < cols; c += 1) {
          const seed = hash(c, r);
          if (seed > density) continue; // loose tiles at the top edge

          const edge = (i) => offset + (i + (hash(i, r + 31) - 0.5) * 0.5) * size * 1.15;
          const xl = edge(c) + gap / 2;
          const xr = edge(c + 1) - gap / 2;
          const yt = top + r * size + gap / 2;
          const yb = yt + size - gap;
          const corners = [
            press(xl, yt + current(xl, r)),
            press(xr, yt + current(xr, r)),
            press(xr, yb + current(xr, r + 1)),
            press(xl, yb + current(xl, r + 1)),
          ];

          const index = r * cols + c;
          const cx = (corners[0][0] + corners[2][0]) / 2;
          const cy = (corners[0][1] + corners[2][1]) / 2;
          if (pointer.strength > 0.2 && Math.hypot(cx - pointer.x, cy - pointer.y) < size * 1.7) {
            marks[index] = 1;
          } else if (marks[index] > 0) {
            marks[index] = Math.max(0, marks[index] - dt / 6);
          }

          let fill;
          if (marks[index] > hash(r, c + 90) * 0.8 + 0.05) {
            fill = MARK;
          } else {
            const drift = Math.sin(cx * 0.0031 + r * 0.12 + clock * 0.12) * 0.13;
            const position = r / rows + drift + (hash(c + 5, r) - 0.5) * 0.09;
            const band = Math.max(0, Math.min(BANDS.length - 1, Math.floor(position * BANDS.length)));
            fill = POURS[band][Math.floor(hash(c, r + 60) * 4)];
          }
          if (!batches.has(fill)) batches.set(fill, []);
          batches.get(fill).push(corners);
        }
      }

      for (const [fill, quads] of batches) {
        ctx.fillStyle = fill;
        ctx.beginPath();
        for (const [a, b, c, d] of quads) {
          ctx.moveTo(a[0], a[1]);
          ctx.lineTo(b[0], b[1]);
          ctx.lineTo(c[0], c[1]);
          ctx.lineTo(d[0], d[1]);
          ctx.closePath();
        }
        ctx.fill();
      }
    };

    const step = (time) => {
      frame = 0;
      const dt = Math.min(0.05, (time - last) / 1000 || 0);
      last = time;
      clock += dt;
      pointer.x += (pointer.tx - pointer.x) * 0.18;
      pointer.y += (pointer.ty - pointer.y) * 0.18;
      draw(dt);
      wake();
    };

    const wake = () => {
      const run = visible && !still && !pausedRef.current && !document.hidden;
      if (run && !frame) {
        frame = requestAnimationFrame(step);
      } else if (!run && frame) {
        cancelAnimationFrame(frame);
        frame = 0;
      }
    };
    wakeRef.current = wake;

    const resize = () => {
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      if (!width || !height) return;
      const ratio = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      size = width < 700 ? 19 : 27;
      cols = Math.ceil(width / (size * 1.15)) + 4;
      rows = Math.ceil(height / size) + 5;
      marks = new Float32Array(cols * rows);
      draw(0);
    };

    const onMove = (event) => {
      const box = canvas.getBoundingClientRect();
      pointer.tx = event.clientX - box.left;
      pointer.ty = event.clientY - box.top;
      if (pointer.strength === 0) {
        pointer.x = pointer.tx;
        pointer.y = pointer.ty;
      }
      pointer.strength = 1;
    };
    const onLeave = () => {
      pointer.strength = 0;
    };

    const sizes = new ResizeObserver(resize);
    sizes.observe(canvas);
    const sight =
      typeof IntersectionObserver === 'function'
        ? new IntersectionObserver(([entry]) => {
            visible = entry.isIntersecting;
            wake();
          })
        : null;
    sight?.observe(canvas);
    canvas.addEventListener('pointermove', onMove);
    canvas.addEventListener('pointerleave', onLeave);
    canvas.addEventListener('pointercancel', onLeave);
    document.addEventListener('visibilitychange', wake);
    resize();
    wake();

    return () => {
      cancelAnimationFrame(frame);
      wakeRef.current = () => {};
      sizes.disconnect();
      sight?.disconnect();
      canvas.removeEventListener('pointermove', onMove);
      canvas.removeEventListener('pointerleave', onLeave);
      canvas.removeEventListener('pointercancel', onLeave);
      document.removeEventListener('visibilitychange', wake);
    };
  }, []);

  return <canvas ref={canvasRef} aria-hidden="true" className={className} />;
}
