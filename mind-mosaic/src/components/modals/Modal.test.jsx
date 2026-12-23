import { useState } from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Modal } from './Modal';
import { getTheme } from '../../theme/themes';
import { ThemeProvider } from '../../context/ThemeContext';

function renderModal(props = {}) {
  return render(
    <ThemeProvider themeId="theme-slate">
      <Modal title="Test dialog" onClose={props.onClose || vi.fn()} {...props}>
        <button type="button">First</button>
        <button type="button">Second</button>
      </Modal>
    </ThemeProvider>
  );
}

describe('Modal accessibility', () => {
  it('exposes dialog semantics and is labelled by its title', () => {
    renderModal();
    const dialog = screen.getByRole('dialog');

    expect(dialog).toHaveAttribute('aria-modal', 'true');
    expect(within(dialog).getByRole('heading', { name: 'Test dialog' })).toBeInTheDocument();
    // aria-labelledby must actually resolve to the heading.
    expect(dialog.getAttribute('aria-labelledby')).toBe(
      within(dialog).getByRole('heading').getAttribute('id')
    );
  });

  it('associates a description when one is given', () => {
    renderModal({ description: 'Some helpful context.' });
    const dialog = screen.getByRole('dialog');
    const describedBy = dialog.getAttribute('aria-describedby');

    expect(describedBy).toBeTruthy();
    expect(document.getElementById(describedBy)).toHaveTextContent('Some helpful context.');
  });

  it('moves focus into the dialog on open', () => {
    renderModal();
    expect(screen.getByRole('button', { name: 'First' })).toHaveFocus();
  });

  it('leaves focus alone when the parent re-renders with a new onClose', () => {
    // The app re-renders on every timer tick with inline callbacks. This used to send focus back
    // to the first field each second, so a password could land in the email box.
    const ui = (onClose) => (
      <ThemeProvider themeId="theme-slate">
        <Modal title="Test dialog" onClose={onClose}>
          <input aria-label="Email" />
          <input aria-label="Password" />
        </Modal>
      </ThemeProvider>
    );
    const { rerender } = render(ui(() => {}));
    screen.getByLabelText('Password').focus();

    rerender(ui(() => {}));
    expect(screen.getByLabelText('Password')).toHaveFocus();
  });

  it('uses the latest onClose', async () => {
    const [first, second] = [vi.fn(), vi.fn()];
    const ui = (onClose) => <Modal title="Test dialog" onClose={onClose} />;
    const { rerender } = render(ui(first));
    rerender(ui(second));

    await userEvent.keyboard('{Escape}');
    expect(first).not.toHaveBeenCalled();
    expect(second).toHaveBeenCalledTimes(1);
  });

  it('closes on Escape', async () => {
    const onClose = vi.fn();
    renderModal({ onClose });

    await userEvent.keyboard('{Escape}');
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('does not close on Escape when not dismissible', async () => {
    const onClose = vi.fn();
    renderModal({ onClose, dismissible: false });

    await userEvent.keyboard('{Escape}');
    expect(onClose).not.toHaveBeenCalled();
  });

  it('omits the close button when not dismissible', () => {
    renderModal({ dismissible: false });
    expect(screen.queryByRole('button', { name: /close dialog/i })).not.toBeInTheDocument();
  });

  it('traps Tab inside the dialog, wrapping at the end', async () => {
    renderModal();
    const first = screen.getByRole('button', { name: 'First' });
    const close = screen.getByRole('button', { name: /close dialog/i });

    expect(first).toHaveFocus();
    await userEvent.tab(); // Second
    await userEvent.tab(); // Close
    expect(close).toHaveFocus();

    await userEvent.tab(); // wraps back to the start
    expect(first).toHaveFocus();
  });

  it('wraps backwards on Shift+Tab', async () => {
    renderModal();
    const close = screen.getByRole('button', { name: /close dialog/i });

    await userEvent.tab({ shift: true });
    expect(close).toHaveFocus();
  });

  it('restores focus to the triggering element on close', async () => {
    // A real open/close cycle driven by state, so the trigger node stays mounted throughout —
    // focus can only be restored to an element still in the document.
    function Harness() {
      const [open, setOpen] = useState(false);
      return (
        <ThemeProvider themeId="theme-slate">
          <button type="button" onClick={() => setOpen(true)}>
            Open
          </button>
          {open && (
            <Modal title="Test dialog" onClose={() => setOpen(false)}>
              <button type="button">Inside</button>
            </Modal>
          )}
        </ThemeProvider>
      );
    }

    render(<Harness />);
    const trigger = screen.getByRole('button', { name: 'Open' });

    await userEvent.click(trigger);
    expect(screen.getByRole('button', { name: 'Inside' })).toHaveFocus();

    await userEvent.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
  });

  it('locks body scroll while open and restores it after', () => {
    const { unmount } = renderModal();
    expect(document.body.style.overflow).toBe('hidden');
    unmount();
    expect(document.body.style.overflow).not.toBe('hidden');
  });
});

describe('Modal theming', () => {
  it('uses light surfaces under the light theme', () => {
    render(
      <ThemeProvider themeId="theme-light">
        <Modal title="Light dialog" onClose={vi.fn()}>
          <p>Body</p>
        </Modal>
      </ThemeProvider>
    );

    const dialog = screen.getByRole('dialog');
    // Previously every modal hardcoded bg-slate-800, so the light theme rendered dark dialogs.
    expect(dialog.className).toContain('bg-white');
    expect(dialog.className).not.toContain('bg-slate-800');
  });

  it('uses dark surfaces under a dark theme', () => {
    render(
      <ThemeProvider themeId="theme-slate">
        <Modal title="Dark dialog" onClose={vi.fn()}>
          <p>Body</p>
        </Modal>
      </ThemeProvider>
    );
    expect(screen.getByRole('dialog').className).toContain(getTheme('theme-slate').surfaceSolid);
  });
});
