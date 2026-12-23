import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useShortcuts } from './useShortcuts';

function Harness({ enabled = true, onSpace, onH, onPress }) {
  useShortcuts({ enabled, onSpace, keys: { h: onH } });
  return (
    <>
      <button type="button" onClick={onPress}>History</button>
      <input aria-label="Name" />
    </>
  );
}

function setup(props = {}) {
  const spies = { onSpace: vi.fn(), onH: vi.fn(), onPress: vi.fn() };
  render(<Harness {...spies} {...props} />);
  return spies;
}

describe('useShortcuts', () => {
  it('runs shortcuts from the page itself', async () => {
    const { onSpace, onH } = setup();
    await userEvent.keyboard(' h');
    expect(onSpace).toHaveBeenCalledTimes(1);
    expect(onH).toHaveBeenCalledTimes(1);
  });

  it('lets Space press the focused button instead of toggling the timer', async () => {
    const { onSpace, onPress } = setup();
    screen.getByRole('button').focus();
    await userEvent.keyboard(' ');
    expect(onPress).toHaveBeenCalledTimes(1);
    expect(onSpace).not.toHaveBeenCalled();
  });

  it('does nothing while a dialog is open', async () => {
    const { onSpace, onH } = setup({ enabled: false });
    await userEvent.keyboard(' h');
    expect(onSpace).not.toHaveBeenCalled();
    expect(onH).not.toHaveBeenCalled();
  });

  it('does nothing while typing', async () => {
    const { onSpace, onH } = setup();
    await userEvent.type(screen.getByLabelText('Name'), 'h h');
    expect(onSpace).not.toHaveBeenCalled();
    expect(onH).not.toHaveBeenCalled();
  });
});
