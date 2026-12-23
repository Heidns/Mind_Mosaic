import { useEffect, useRef, useState } from 'react';
import { ALARMS, playAlarm, primeAudio } from '../../utils/alarm';

/** The five alarms, playable, at a size that suits something you are meant to notice. */
export function Tones({ preferences, onChange }) {
  const [ringing, setRinging] = useState(null);
  const [blocked, setBlocked] = useState(false);
  const timers = useRef([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const play = (alarm) => {
    onChange({ alarmId: alarm.id });
    primeAudio();
    timers.current.forEach(clearTimeout);
    setRinging(null);
    // The first press also has to wake the audio system, which takes a moment.
    timers.current = [
      setTimeout(() => {
        const started = playAlarm(alarm.id, preferences.volume);
        setBlocked(!started);
        setRinging(started ? alarm.id : null);
      }, 60),
      setTimeout(() => setRinging(null), 1500),
    ];
  };

  return (
    <section className="lp-tones">
      <h2>Hear how a session ends.</h2>
      <div className="lp-tone-list">
        {ALARMS.map((alarm) => (
          <button
            key={alarm.id}
            type="button"
            aria-label={`Play ${alarm.name}`}
            data-ringing={ringing === alarm.id}
            data-kept={preferences.alarmId === alarm.id}
            onClick={() => play(alarm)}
          >
            {[...alarm.name].map((letter, i) => (
              <span key={i} style={{ '--i': i }}>
                {letter}
              </span>
            ))}
          </button>
        ))}
      </div>
      <p role="status">
        {blocked
          ? 'Your browser blocked the sound. Press it again.'
          : `${ALARMS.find((a) => a.id === preferences.alarmId)?.name} is set as your alarm.`}
      </p>
    </section>
  );
}
