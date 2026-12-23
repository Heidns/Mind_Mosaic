import { describe, it, expect, vi } from 'vitest';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Landing } from './Landing';
import { sampleTerm } from './sampleSessions';
import { ThemeProvider } from '../../context/ThemeContext';
import { DEFAULT_PREFERENCES } from '../../services/preferences';
import { generateInsights } from '../../utils/insights';

vi.mock('../../services/firebase', () => ({ db: {}, preferencesPath: () => '' }));

function setup(props = {}) {
  const actions = {
    login: vi.fn(async () => {}),
    signUp: vi.fn(async () => {}),
    loginAsGuest: vi.fn(async () => {}),
    resetPassword: vi.fn(async () => {}),
  };
  const onPreferences = vi.fn();
  render(
    <ThemeProvider themeId="theme-slate">
      <Landing
        actions={actions}
        guestSessionCount={0}
        preferences={DEFAULT_PREFERENCES}
        onPreferences={onPreferences}
        {...props}
      />
    </ThemeProvider>
  );
  return { actions, onPreferences };
}

describe('getting in', () => {
  it('starts a guest session from the opening', async () => {
    const { actions } = setup();
    await userEvent.click(screen.getAllByRole('button', { name: 'Start as a guest' })[0]);
    expect(actions.loginAsGuest).toHaveBeenCalledTimes(1);
  });

  it('logs in with the details entered', async () => {
    const { actions } = setup();
    await userEvent.click(screen.getByRole('button', { name: 'Log in' }));
    const dialog = within(screen.getByRole('dialog', { name: 'Log in' }));
    await userEvent.type(dialog.getByLabelText('Email'), 'a@example.com');
    await userEvent.type(dialog.getByLabelText('Password'), 'secret1');
    await userEvent.click(dialog.getByRole('button', { name: 'Log in' }));
    expect(actions.login).toHaveBeenCalledWith('a@example.com', 'secret1');
  });

  it('explains a failed login and refuses a short new password', async () => {
    const { actions } = setup();
    actions.login.mockRejectedValueOnce({ code: 'auth/invalid-credential' });
    await userEvent.click(screen.getByRole('button', { name: 'Log in' }));
    const dialog = within(screen.getByRole('dialog'));
    await userEvent.type(dialog.getByLabelText('Email'), 'a@example.com');
    await userEvent.type(dialog.getByLabelText('Password'), 'nope');
    await userEvent.click(dialog.getByRole('button', { name: 'Log in' }));
    expect(await dialog.findByRole('alert')).toHaveTextContent(/incorrect email or password/i);

    await userEvent.click(dialog.getByRole('button', { name: 'Create an account' }));
    await userEvent.click(dialog.getByRole('button', { name: 'Create account' }));
    expect(dialog.getByRole('alert')).toHaveTextContent(/at least 6/i);
    expect(actions.signUp).not.toHaveBeenCalled();
  });
});

describe('the demos', () => {
  it('times, rates and keeps a practice tile', () => {
    vi.useFakeTimers();
    try {
      setup();
      // The theme preview further down holds a second, inert Subject field.
      fireEvent.change(screen.getAllByLabelText('Subject')[0], { target: { value: 'Law' } });
      fireEvent.click(screen.getByRole('button', { name: 'Start the timer' }));
      act(() => vi.advanceTimersByTime(12_000));
      fireEvent.click(screen.getByRole('button', { name: 'Stop the timer' }));
      fireEvent.click(screen.getByRole('button', { name: 'Low focus' }));

      expect(screen.getByText('Law, 12 min, low focus. Your first tile.')).toBeInTheDocument();
      expect(screen.getByRole('heading', { name: 'Now lay a real one.' })).toBeInTheDocument();
    } finally {
      vi.useRealTimers();
    }
  });

  it('keeps chosen intervals within their limits', async () => {
    const { onPreferences } = setup();
    const work = screen.getByLabelText(/work duration/i);
    await userEvent.clear(work);
    await userEvent.type(work, '500');
    expect(onPreferences).not.toHaveBeenCalled();
    await userEvent.tab();
    expect(onPreferences).toHaveBeenCalledWith({ work: 180 });
  });

  it('credits a session to the chosen task only', async () => {
    setup();
    await userEvent.click(screen.getByRole('radio', { name: /read chapter 6/i }));
    await userEvent.click(screen.getByRole('button', { name: /finish a 25 min session/i }));
    expect(screen.getByRole('radio', { name: /read chapter 6 ?25m/i })).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: /problem set 4 ?50m/i })).toBeInTheDocument();
  });

  it('saves the theme picked', async () => {
    const { onPreferences } = setup();
    await userEvent.click(screen.getByRole('radio', { name: 'Forest' }));
    expect(onPreferences).toHaveBeenCalledWith({ themeId: 'theme-forest' });
  });
});

it('has two real patterns to show on any day of the year', () => {
  for (let day = 0; day < 365; day += 5) {
    const today = new Date(2027, 0, 1 + day, 12);
    const { findings } = generateInsights(sampleTerm(today), today, 6);
    expect(findings.filter((f) => f.kind === 'pattern').length).toBeGreaterThanOrEqual(2);
  }
});
