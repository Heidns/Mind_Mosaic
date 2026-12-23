import { useState } from 'react';
import { Modal, ModalButton } from './Modal';
import { useTheme } from '../../context/ThemeContext';
import { friendlyAuthError } from '../../utils/authErrors';

/**
 * Upgrade a guest account in place.
 *
 * Deliberately NOT "log out, then sign up". Signing an anonymous user out orphans that account
 * permanently — the UID is gone and there is nothing left to link to. Doing it from inside the
 * session lets `linkWithCredential` promote the existing account, preserving the UID, and carry the
 * locally-stored sessions across.
 */
export function UpgradeAccountModal({ onUpgrade, onClose, sessionCount }) {
  const theme = useTheme();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    if (!email || !password) {
      setError('Enter both an email address and a password.');
      return;
    }
    if (password.length < 6) {
      setError('Passwords must be at least 6 characters.');
      return;
    }

    setBusy(true);
    setError(null);
    try {
      await onUpgrade(email, password);
      onClose();
    } catch (err) {
      setError(friendlyAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  const inputClass = `w-full rounded-lg border p-3 ${theme.inputSolid} ${theme.border} ${theme.textPrimary} focus:outline-none focus:ring-2 focus:ring-indigo-500`;

  return (
    <Modal
      title="Create your account"
      description={
        sessionCount > 0
          ? `Your ${sessionCount} saved session${sessionCount === 1 ? '' : 's'} will move across and sync from here on.`
          : 'Sync your sessions across devices.'
      }
      onClose={onClose}
      size="max-w-sm"
    >
      <form onSubmit={submit} className="space-y-4">
        <div>
          <label
            htmlFor="upgrade-email"
            className={`mb-1 block text-sm font-medium ${theme.textSecondary}`}
          >
            Email
          </label>
          <input
            id="upgrade-email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className={inputClass}
            placeholder="you@example.com"
          />
        </div>

        <div>
          <label
            htmlFor="upgrade-password"
            className={`mb-1 block text-sm font-medium ${theme.textSecondary}`}
          >
            Password
          </label>
          <input
            id="upgrade-password"
            type="password"
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className={inputClass}
            placeholder="At least 6 characters"
          />
        </div>

        {error && (
          <p role="alert" className={`text-center text-sm ${theme.danger}`}>
            {error}
          </p>
        )}

        <div className="flex justify-end gap-3 pt-1">
          <ModalButton onClick={onClose} disabled={busy}>
            Not now
          </ModalButton>
          <ModalButton variant="primary" type="submit" disabled={busy}>
            {busy ? 'Creating…' : 'Create account'}
          </ModalButton>
        </div>
      </form>
    </Modal>
  );
}
