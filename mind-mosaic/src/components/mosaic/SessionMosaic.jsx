import { getSubjectHex } from '../../utils/colors';
import { formatDuration } from '../../utils/formatTime';

/**
 * Sessions as tiles, oldest first: width follows length, colour is the subject, and sessions rated
 * low focus are faded.
 */
export function SessionMosaic({ sessions, label, tileHeight = 34, minuteWidth = 1.5 }) {
  return (
    <div role="img" aria-label={label} className="flex flex-wrap gap-[3px]">
      {sessions.map((session) => {
        const minutes = session.duration / 60;
        return (
          <span
            key={session.docId}
            title={`${session.subject || 'General'}, ${formatDuration(session.duration)}`}
            className="mosaic-tile rounded-[3px]"
            style={{
              height: tileHeight,
              flex: `${minutes} 1 ${Math.max(6, minutes * minuteWidth)}px`,
              backgroundColor: getSubjectHex(session.subject),
              opacity: session.focusLevel === 'low' ? 0.4 : 1,
            }}
          />
        );
      })}
      {/* Takes the slack in the last row, so its tiles keep their proportions. */}
      <span aria-hidden="true" style={{ flex: '100000 1 0' }} />
    </div>
  );
}
