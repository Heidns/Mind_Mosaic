import { useCallback, useMemo, useState } from 'react';
import { FlowMosaic } from '../mosaic/FlowMosaic';
import { prefersReducedMotion } from '../mosaic/mosaicUtils';
import { SessionMosaic } from '../mosaic/SessionMosaic';
import { useToast } from '../ToastProvider';
import { friendlyAuthError } from '../../utils/authErrors';
import { AuthDialog } from './AuthDialog';
import { Credit } from './Credit';
import { Intervals } from './Intervals';
import { LayATile } from './LayATile';
import { Patterns } from './Patterns';
import { PullBack } from './PullBack';
import { Themes } from './Themes';
import { Tones } from './Tones';
import { sampleTerm } from './sampleSessions';
import './landing.css';

const QUESTIONS = [
  [
    'Do I need an account?',
    'No. As a guest, your sessions and tasks are saved in this browser, on this device only.',
  ],
  [
    'What if I create one later?',
    'Do it from inside the app and your guest sessions and tasks move into the account. After that they sync between your devices.',
  ],
  [
    'Does it keep time in a background tab?',
    'Yes. Time is worked out from the clock, not by counting ticks, so it stays right when the tab is hidden.',
  ],
  [
    'Can I use it offline?',
    'Yes, once you have opened it online. You can also install it from your browser. Logging in and the Spotify playlists need a connection.',
  ],
];

/** The public page. Every demo on it runs the app's own code. */
export function Landing({ actions, guestSessionCount, preferences, onPreferences }) {
  const toast = useToast();
  const [auth, setAuth] = useState(null); // 'login' | 'signup' | null
  const [entering, setEntering] = useState(false);
  const [paused, setPaused] = useState(false);
  const [moving] = useState(() => !prefersReducedMotion());
  const [laid, setLaid] = useState([]);
  const term = useMemo(() => sampleTerm(), []);

  const closeAuth = useCallback(() => setAuth(null), []);
  const enter = async () => {
    setEntering(true);
    try {
      await actions.loginAsGuest();
    } catch (err) {
      toast.error(friendlyAuthError(err));
      setEntering(false);
    }
  };
  const guestLabel = entering
    ? 'Opening…'
    : guestSessionCount > 0
      ? 'Continue as guest'
      : 'Start as a guest';

  return (
    <div className="lp">
      <a className="lp-skip" href="#main">
        Skip to content
      </a>
      <main id="main">
        <section className="lp-hero">
          <header>
            <span className="lp-name" translate="no">
              Mind Mosaic
            </span>
            <button type="button" className="lp-text-btn" onClick={() => setAuth('login')}>
              Log in
            </button>
          </header>
          <h1>
            <span>
              Every <b>focused hour</b>
            </span> <span>leaves a mark.</span>
          </h1>
          <div className="lp-hero-offer">
            <p>
              Time your work and say how focused you were. Each session becomes a tile in a picture
              of how you work.
            </p>
            <button type="button" className="lp-btn" onClick={enter} disabled={entering}>
              {guestLabel}
            </button>
          </div>
          <div className="lp-hero-art">
            <FlowMosaic paused={paused} />
            {moving && (
              <button
                type="button"
                className="lp-pause"
                aria-pressed={paused}
                onClick={() => setPaused((p) => !p)}
              >
                Pause motion
              </button>
            )}
          </div>
        </section>

        <PullBack sessions={term} />
        <LayATile
          laid={laid}
          onLay={(tile) => setLaid((all) => [...all, tile])}
          onReset={() => setLaid([])}
        />
        <Intervals preferences={preferences} onChange={onPreferences} />
        <Credit />
        <Patterns sessions={term} />
        <Tones preferences={preferences} onChange={onPreferences} />
        <Themes preferences={preferences} onChange={onPreferences} />

        <section className="lp-questions">
          <h2>Before you start</h2>
          <div>
            {QUESTIONS.map(([question, answer]) => (
              <details key={question}>
                <summary>{question}</summary>
                <p>{answer}</p>
              </details>
            ))}
          </div>
        </section>

        <section className="lp-close">
          <FlowMosaic paused={paused} className="lp-close-art" />
          <div className="lp-close-copy">
            <h2>{laid.length > 0 ? 'Now lay a real one.' : 'Lay your first tile.'}</h2>
            {laid.length > 0 && (
              <SessionMosaic
                sessions={laid}
                label={`Your ${laid.length} practice tiles`}
                tileHeight={28}
                minuteWidth={3}
              />
            )}
            <div className="lp-close-actions">
              <button type="button" className="lp-btn is-light" onClick={enter} disabled={entering}>
                {guestLabel}
              </button>
              <button
                type="button"
                className="lp-text-btn"
                onClick={() => setAuth('signup')}
              >
                Create an account
              </button>
            </div>
          </div>
        </section>
      </main>

      {auth && (
        <AuthDialog
          initialMode={auth}
          actions={actions}
          guestSessionCount={guestSessionCount}
          onClose={closeAuth}
        />
      )}
    </div>
  );
}
