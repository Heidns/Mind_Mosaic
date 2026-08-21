/** Format seconds as HH:MM:SS. Negative input clamps to zero. */
export function formatTime(totalSeconds) {
  const clean = Math.max(0, Math.ceil(totalSeconds || 0));
  const hours = Math.floor(clean / 3600);
  const minutes = Math.floor((clean % 3600) / 60);
  const seconds = clean % 60;
  return [hours, minutes, seconds].map((v) => String(v).padStart(2, '0')).join(':');
}

/** Compact human duration for summaries: "1h 24m", "45m", "30s". */
export function formatDuration(totalSeconds) {
  const clean = Math.max(0, Math.round(totalSeconds || 0));
  if (clean < 60) return `${clean}s`;

  const hours = Math.floor(clean / 3600);
  const minutes = Math.round((clean % 3600) / 60);

  if (hours === 0) return `${minutes}m`;
  if (minutes === 0) return `${hours}h`;
  return `${hours}h ${minutes}m`;
}

/** Minutes, rounded to one decimal place at most. */
export function toMinutes(totalSeconds) {
  return Math.round(((totalSeconds || 0) / 60) * 10) / 10;
}

/** Local YYYY-MM-DD key for an ISO date string. Used to bucket sessions by day. */
export function dayKey(isoDate) {
  const d = new Date(isoDate);
  if (Number.isNaN(d.getTime())) return null;
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${month}-${day}`;
}

/** Short label for charts: "Mar 4". */
export function shortDate(isoOrKey) {
  const d = new Date(isoOrKey);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}
