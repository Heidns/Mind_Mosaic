import { useState } from 'react';
import { friendlyAuthError } from '../../utils/authErrors';

/**
 * Sign-in / sign-up screen.
 *
 * Receives its actions as props rather than reaching for `getAuth()` itself, which makes it
 * testable without Firebase. (The previous version declared an `onLogin` prop that was never passed
 * — it was rendered as a bare `<AuthScreen />` and relied entirely on a global auth listener.)
 */
export function AuthScreen({ actions, guestSessionCount = 0 }) {
  const [mode, setMode] = useState('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState(null);
  const [busy, setBusy] = useState(false);

  const isLogin = mode === 'login';

  const run = async (task) => {
    setBusy(true);
    setMessage(null);
    try {
      await task();
    } catch (err) {
      setMessage({ type: 'error', text: friendlyAuthError(err) });
    } finally {
      setBusy(false);
    }
  };

  const submit = (event) => {
    event.preventDefault();
    if (!email || !password) {
      setMessage({ type: 'error', text: 'Enter both an email address and a password.' });
      return;
    }
    if (!isLogin && password.length < 6) {
      setMessage({ type: 'error', text: 'Passwords must be at least 6 characters.' });
      return;
    }
    run(() => (isLogin ? actions.login(email, password) : actions.signUp(email, password)));
  };

  const resetPassword = () => {
    if (!email) {
      setMessage({ type: 'error', text: 'Enter your email address first.' });
      return;
    }
    run(async () => {
      await actions.resetPassword(email);
      setMessage({ type: 'success', text: 'Password reset email sent — check your inbox.' });
    });
  };

  const inputClass =
    'w-full rounded-lg border border-slate-600 bg-slate-900 p-3 text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500';

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-slate-900 p-4">
      <div className="w-full max-w-sm rounded-2xl bg-slate-800 p-6 shadow-2xl md:p-8">
        <h1 className="mb-2 text-center text-3xl font-bold tracking-tight text-indigo-400">
          Mind Mosaic
        </h1>
        <p className="mb-8 text-center text-sm text-slate-400">
          Your focus and productivity partner.
        </p>

        {guestSessionCount > 0 && (
          <p className="mb-5 rounded-lg border border-indigo-700 bg-indigo-950 p-3 text-center text-xs text-indigo-200">
            You have {guestSessionCount} session{guestSessionCount === 1 ? '' : 's'} saved on this
            device. Create an account and {guestSessionCount === 1 ? 'it' : 'they'} will move across
            with you.
          </p>
        )}

        <form onSubmit={submit} className="space-y-4">
          <div>
            <label htmlFor="email" className="mb-1 block text-sm font-medium text-slate-300">
              Email
            </label>
            <input
              id="email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className={inputClass}
              placeholder="you@example.com"
            />
          </div>

          <div>
            <label htmlFor="password" className="mb-1 block text-sm font-medium text-slate-300">
              {isLogin ? 'Password' : 'Create a password'}
            </label>
            <input
              id="password"
              type="password"
              autoComplete={isLogin ? 'current-password' : 'new-password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className={inputClass}
              placeholder={isLogin ? '' : 'At least 6 characters'}
            />
          </div>

          {message && (
            <p
              role="alert"
              className={`text-center text-sm ${
                message.type === 'success' ? 'text-emerald-400' : 'text-red-400'
              }`}
            >
              {message.text}
            </p>
          )}

          <button
            type="submit"
            disabled={busy}
            className="w-full rounded-lg bg-indigo-600 p-3 font-semibold text-white transition-colors hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-slate-700"
          >
            {busy ? 'Please wait…' : isLogin ? 'Log in' : 'Sign up'}
          </button>
        </form>

        {isLogin && (
          <button
            type="button"
            onClick={resetPassword}
            disabled={busy}
            className="mt-3 w-full text-sm font-medium text-indigo-400 hover:underline disabled:opacity-50"
          >
            Forgot password?
          </button>
        )}

        <button
          type="button"
          onClick={() => run(actions.loginAsGuest)}
          disabled={busy}
          className="mt-3 w-full rounded-lg bg-slate-700 p-3 font-semibold text-slate-200 transition-colors hover:bg-slate-600 disabled:opacity-50"
        >
          Continue as guest
        </button>
        <p className="mt-2 text-center text-xs text-slate-500">
          Guest sessions are saved on this device only.
        </p>

        <p className="mt-6 text-center text-sm text-slate-400">
          {isLogin ? "Don't have an account?" : 'Already have an account?'}{' '}
          <button
            type="button"
            onClick={() => {
              setMode(isLogin ? 'signup' : 'login');
              setMessage(null);
            }}
            className="font-medium text-indigo-400 hover:underline"
          >
            {isLogin ? 'Sign up' : 'Log in'}
          </button>
        </p>
      </div>
    </main>
  );
}
