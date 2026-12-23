export const DURATION_FIELDS = [
  { name: 'work', label: 'Work duration', unit: 'minutes', min: 1, max: 180 },
  { name: 'shortBreak', label: 'Short break', unit: 'minutes', min: 1, max: 60 },
  { name: 'longBreak', label: 'Long break', unit: 'minutes', min: 1, max: 120 },
  { name: 'longBreakInterval', label: 'Long break after', unit: 'pomodoros', min: 2, max: 12 },
];

/**
 * Pure clamp function for boundary value analysis.
 * Clamps any numeric or string input to within [min, max].
 */
export function clampDuration(value, min, max) {
  if (value === '' || value === null || value === undefined) return min;
  const num = Number(value);
  if (!Number.isFinite(num) || num < min) return min;
  if (num > max) return max;
  return num;
}

