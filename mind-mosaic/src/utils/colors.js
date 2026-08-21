/**
 * Deterministic colors for subject tags — the same subject always gets the same color.
 *
 * Defined at module scope. The previous implementation rebuilt this array and the hash function on
 * every render of a component that re-rendered once per second.
 */

const SUBJECT_COLORS = [
  { bg: 'bg-red-900', text: 'text-red-200', hex: '#ef4444' },
  { bg: 'bg-green-900', text: 'text-green-200', hex: '#22c55e' },
  { bg: 'bg-blue-900', text: 'text-blue-200', hex: '#3b82f6' },
  { bg: 'bg-yellow-900', text: 'text-yellow-200', hex: '#eab308' },
  { bg: 'bg-purple-900', text: 'text-purple-200', hex: '#a855f7' },
  { bg: 'bg-pink-900', text: 'text-pink-200', hex: '#ec4899' },
  { bg: 'bg-teal-900', text: 'text-teal-200', hex: '#14b8a6' },
  { bg: 'bg-orange-900', text: 'text-orange-200', hex: '#f97316' },
];

const NEUTRAL = { bg: 'bg-slate-700', text: 'text-slate-200', hex: '#64748b' };

export function getSubjectColor(subject) {
  if (!subject) return NEUTRAL;

  let hash = 0;
  for (let i = 0; i < subject.length; i += 1) {
    hash = subject.charCodeAt(i) + ((hash << 5) - hash);
    hash |= 0; // keep it a 32-bit int so long strings don't lose precision
  }
  return SUBJECT_COLORS[Math.abs(hash) % SUBJECT_COLORS.length];
}

/** Chart-friendly hex for a subject. */
export function getSubjectHex(subject) {
  return getSubjectColor(subject).hex;
}

export const FOCUS_COLORS = {
  high: { bg: 'bg-emerald-900', text: 'text-emerald-200', hex: '#10b981', label: 'High Focus' },
  low: { bg: 'bg-amber-900', text: 'text-amber-200', hex: '#f59e0b', label: 'Low Focus' },
};

export function getFocusColor(level) {
  return level === 'low' ? FOCUS_COLORS.low : FOCUS_COLORS.high;
}
