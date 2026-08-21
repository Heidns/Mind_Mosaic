/**
 * Alarm tones, synthesized with the Web Audio API.
 *
 * The previous implementation fetched five .ogg files from undocumented `actions.google.com` URLs.
 * That made the core mechanic of a Pomodoro app depend on a third-party host staying up, and it
 * failed completely offline. These tones are generated in-browser: no assets, no network, no
 * licensing question, and they work offline — which matters now that the app is installable.
 */

export const ALARMS = [
  { id: 'chime', name: 'Chime' },
  { id: 'bell', name: 'Bell' },
  { id: 'digital', name: 'Digital' },
  { id: 'marimba', name: 'Marimba' },
  { id: 'pulse', name: 'Pulse' },
];

export const DEFAULT_ALARM_ID = 'chime';

/**
 * Tone patterns: a list of notes, each with a frequency (Hz), a start offset and duration
 * (seconds), and an oscillator type.
 */
const PATTERNS = {
  chime: [
    { freq: 880, start: 0, dur: 0.5, type: 'sine' },
    { freq: 1108.73, start: 0.16, dur: 0.5, type: 'sine' },
    { freq: 1318.51, start: 0.32, dur: 0.7, type: 'sine' },
  ],
  bell: [
    { freq: 660, start: 0, dur: 1.2, type: 'sine' },
    { freq: 1320, start: 0, dur: 0.9, type: 'sine', gain: 0.3 },
    { freq: 1980, start: 0, dur: 0.5, type: 'sine', gain: 0.12 },
  ],
  digital: [
    { freq: 1200, start: 0, dur: 0.1, type: 'square', gain: 0.25 },
    { freq: 1200, start: 0.18, dur: 0.1, type: 'square', gain: 0.25 },
    { freq: 1200, start: 0.36, dur: 0.1, type: 'square', gain: 0.25 },
    { freq: 1600, start: 0.54, dur: 0.22, type: 'square', gain: 0.25 },
  ],
  marimba: [
    { freq: 523.25, start: 0, dur: 0.35, type: 'triangle' },
    { freq: 659.25, start: 0.12, dur: 0.35, type: 'triangle' },
    { freq: 783.99, start: 0.24, dur: 0.35, type: 'triangle' },
    { freq: 1046.5, start: 0.36, dur: 0.6, type: 'triangle' },
  ],
  pulse: [
    { freq: 440, start: 0, dur: 0.28, type: 'sawtooth', gain: 0.18 },
    { freq: 554.37, start: 0.3, dur: 0.28, type: 'sawtooth', gain: 0.18 },
    { freq: 440, start: 0.6, dur: 0.28, type: 'sawtooth', gain: 0.18 },
    { freq: 554.37, start: 0.9, dur: 0.4, type: 'sawtooth', gain: 0.18 },
  ],
};

let ctx = null;

function getContext() {
  if (typeof window === 'undefined') return null;
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return null;
  if (!ctx) ctx = new AudioCtx();
  return ctx;
}

/**
 * Browsers refuse to start audio until the user has interacted with the page. Call this from a
 * click handler once so the context is running by the time an alarm actually needs to fire —
 * otherwise the first alarm of a session is silent.
 */
export function primeAudio() {
  const audioCtx = getContext();
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {
      /* still blocked; playAlarm reports this to the caller */
    });
  }
}

/**
 * Play an alarm.
 *
 * @returns {boolean} whether audio actually started. `false` means the browser blocked it, and the
 *   caller should fall back to a visual cue rather than assuming the user was notified. The old
 *   code ignored the rejected `play()` promise entirely, producing console noise and a silent alarm.
 */
export function playAlarm(alarmId = DEFAULT_ALARM_ID, volume = 0.7) {
  const audioCtx = getContext();
  if (!audioCtx) return false;

  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
    if (audioCtx.state === 'suspended') return false;
  }

  const pattern = PATTERNS[alarmId] || PATTERNS[DEFAULT_ALARM_ID];
  const master = audioCtx.createGain();
  master.gain.value = Math.max(0, Math.min(1, volume));
  master.connect(audioCtx.destination);

  const now = audioCtx.currentTime;

  for (const note of pattern) {
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    const peak = note.gain ?? 0.35;
    const start = now + note.start;
    const end = start + note.dur;

    osc.type = note.type;
    osc.frequency.value = note.freq;

    // Quick attack, exponential decay — an instant on/off would click audibly.
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(peak, start + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, end);

    osc.connect(gain);
    gain.connect(master);
    osc.start(start);
    osc.stop(end + 0.02);
  }

  return true;
}
