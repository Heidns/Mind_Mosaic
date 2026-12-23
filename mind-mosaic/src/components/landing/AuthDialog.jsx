import { useState } from 'react';
import { Modal } from '../modals/Modal';
import { useTheme } from '../../context/ThemeContext';
import { friendlyAuthError } from '../../utils/authErrors';

/** Log in, sign up and password reset. */
export function AuthDialog({ initialMode = 'login', actions, guestSessionCount = 0, onClose }) {
  const theme = useTheme();
  const [mode, setMode] = useState(initialMode);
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
      setMessage({ type: 'success', text: 'Password reset email sent. Check your inbox.' });
    });
  };

  const field = `w-full rounded-lg border p-3 ${theme.inputSolid} ${theme.border} ${theme.textPrimary} ${theme.placeholder} focus:outline-none focus:ring-2 focus:ring-indigo-500`;
  const link = `rounded font-semibold underline underline-offset-4 ${theme.accentStrong} disabled:opacity-50`;

  return (
    <Modal title={isLogin ? 'Log in' : 'Create an account'} onClose={onClose}>
      {guestSessionCount > 0 && !isLogin && (
        <p className={`mb-4 text-sm ${theme.textSecondary}`}>
          The {guestSessionCount} session{guestSessionCount === 1 ? '' : 's'} saved on this device
          will move into your account.
        </p>
      )}
      <form onSubmit={submit} noValidate className="space-y-4">
        <div>
          <label htmlFor="email" className={`mb-1 block text-sm font-medium ${theme.textSecondary}`}>
            Email
          </label>
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            spellCheck={false}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className={field}
            placeholder="you@example.com"
          />
        </div>
        <div>
          <label
            htmlFor="password"
            className={`mb-1 block text-sm font-medium ${theme.textSecondary}`}
          >
            {isLogin ? 'Password' : 'Create a password'}
          </label>
          <input
            id="password"
            name="password"
            type="password"
            autoComplete={isLogin ? 'current-password' : 'new-password'}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className={field}
            placeholder={isLogin ? '' : 'At least 6 characters'}
          />
        </div>
        {message && (
          <p
            role="alert"
            className={`text-sm ${message.type === 'success' ? theme.success : theme.danger}`}
          >
            {message.text}
          </p>
        )}
        <button
          type="submit"
          disabled={busy}
          className="w-full rounded-lg bg-indigo-600 p-3 font-semibold text-white transition-colors hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {busy ? 'Please wait…' : isLogin ? 'Log in' : 'Create account'}
        </button>
      </form>
      <div className="mt-5 flex flex-wrap justify-between gap-x-4 gap-y-2 text-sm">
        <button
          type="button"
          className={link}
          onClick={() => {
            setMode(isLogin ? 'signup' : 'login');
            setMessage(null);
          }}
        >
          {isLogin ? 'Create an account' : 'Log in instead'}
        </button>
        {isLogin && (
          <button type="button" className={link} onClick={resetPassword} disabled={busy}>
            Forgot password?
          </button>
        )}
      </div>
    </Modal>
  );
}
