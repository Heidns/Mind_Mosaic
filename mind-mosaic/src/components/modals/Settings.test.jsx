import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Settings } from './Settings';
import { clampDuration } from './settingsConfig';
import { ThemeProvider } from '../../context/ThemeContext';

/**
 * =========================================================================
 * BLACK-BOX TESTING: BOUNDARY VALUE ANALYSIS (BVA)
 * Component Target: Settings (SettingsModal.jsx)
 * 
 * Formal Definition of Input Domains:
 * 1. Work Duration:           Domain = [1, 180] minutes
 *    - Lower Boundary:        min - 1 (0, negative numbers) -> Invalid (clamped to 1)
 *                             min (1)                       -> Valid boundary
 *                             min + 1 (2)                   -> Valid boundary
 *    - Upper Boundary:        max - 1 (179)                 -> Valid boundary
 *                             max (180)                     -> Valid boundary
 *                             max + 1 (181, 999)            -> Invalid (clamped to 180)
 * 
 * 2. Short Break Duration:    Domain = [1, 60] minutes
 *    - Lower Boundary:        0, negative                   -> Clamped to 1
 *    - Upper Boundary:        61, 999                       -> Clamped to 60
 * 
 * 3. Long Break Duration:     Domain = [1, 120] minutes
 *    - Lower Boundary:        0, negative                   -> Clamped to 1
 *    - Upper Boundary:        121, 999                      -> Clamped to 120
 * 
 * 4. Long Break Interval:     Domain = [2, 12] pomodoros
 *    - Lower Boundary:        0, 1, negative                -> Clamped to 2
 *    - Upper Boundary:        13, 999                       -> Clamped to 12
 * =========================================================================
 */

const defaultPreferences = {
  work: 25,
  shortBreak: 5,
  longBreak: 15,
  longBreakInterval: 4,
  alarmId: 'chime',
  volume: 0.7,
  themeId: 'theme-slate',
  notificationsEnabled: false,
};

function renderSettings(props = {}) {
  const onSave = vi.fn();
  const onClose = vi.fn();
  const user = userEvent.setup();

  const utils = render(
    <ThemeProvider themeId="theme-slate">
      <Settings
        preferences={{ ...defaultPreferences, ...(props.preferences || {}) }}
        onSave={onSave}
        onClose={onClose}
        {...props}
      />
    </ThemeProvider>
  );

  return { ...utils, user, onSave, onClose };
}

// Limits apply when the field loses focus, so entering a value means change + blur.
function enterValue(input, value) {
  fireEvent.change(input, { target: { value } });
  fireEvent.blur(input);
}

describe('BLACK-BOX: Boundary Value Analysis (Pure Unit Function: clampDuration)', () => {
  it('// BLACK-BOX: Boundary Value Analysis (BVA) - verifies pure clamp function at exact boundaries', () => {
    // Lower boundary tests for [min=1, max=180]
    expect(clampDuration(-10, 1, 180)).toBe(1);  // Extreme negative
    expect(clampDuration(0, 1, 180)).toBe(1);    // min - 1 (Lower invalid)
    expect(clampDuration(1, 1, 180)).toBe(1);    // min (Lower valid)
    expect(clampDuration(2, 1, 180)).toBe(2);    // min + 1 (Lower valid interior)

    // Nominal
    expect(clampDuration(25, 1, 180)).toBe(25);  // Nominal

    // Upper boundary tests for [min=1, max=180]
    expect(clampDuration(179, 1, 180)).toBe(179); // max - 1 (Upper valid interior)
    expect(clampDuration(180, 1, 180)).toBe(180); // max (Upper valid)
    expect(clampDuration(181, 1, 180)).toBe(180); // max + 1 (Upper invalid)
    expect(clampDuration(999, 1, 180)).toBe(180); // Extreme high
  });
});

describe('BLACK-BOX: Boundary Value Analysis (Work Duration Input)', () => {
  it('// BLACK-BOX: Boundary Value Analysis for negative inputs (Work Duration)', async () => {
    const { onSave } = renderSettings();
    const workInput = screen.getByLabelText(/work duration/i);

    // Negative boundary input: -5
    enterValue(workInput, '-5');

    // Assert that the UI clamps the negative value to the valid minimum limit of 1
    expect(workInput).toHaveValue(1);

    // Assert that saving commits the clamped boundary value
    await userEvent.click(screen.getByRole('button', { name: /save/i }));
    expect(onSave).toHaveBeenCalledWith(
      expect.objectContaining({ work: 1 })
    );
  });

  it('// BLACK-BOX: Boundary Value Analysis for zero boundary [min - 1] (Work Duration)', async () => {
    const { onSave } = renderSettings();
    const workInput = screen.getByLabelText(/work duration/i);

    // min - 1 boundary input: 0
    enterValue(workInput, '0');

    // Assert that 0 is clamped to minimum limit 1
    expect(workInput).toHaveValue(1);

    await userEvent.click(screen.getByRole('button', { name: /save/i }));
    expect(onSave).toHaveBeenCalledWith(
      expect.objectContaining({ work: 1 })
    );
  });

  it('// BLACK-BOX: Boundary Value Analysis at exact minimum boundary [min = 1] (Work Duration)', async () => {
    const { onSave } = renderSettings();
    const workInput = screen.getByLabelText(/work duration/i);

    // min boundary input: 1
    enterValue(workInput, '1');
    expect(workInput).toHaveValue(1);

    await userEvent.click(screen.getByRole('button', { name: /save/i }));
    expect(onSave).toHaveBeenCalledWith(
      expect.objectContaining({ work: 1 })
    );
  });

  it('// BLACK-BOX: Boundary Value Analysis just above minimum boundary [min + 1 = 2] (Work Duration)', async () => {
    const { onSave } = renderSettings();
    const workInput = screen.getByLabelText(/work duration/i);

    // min + 1 boundary input: 2
    enterValue(workInput, '2');
    expect(workInput).toHaveValue(2);

    await userEvent.click(screen.getByRole('button', { name: /save/i }));
    expect(onSave).toHaveBeenCalledWith(
      expect.objectContaining({ work: 2 })
    );
  });

  it('// BLACK-BOX: Boundary Value Analysis at exact maximum boundary [max = 180] (Work Duration)', async () => {
    const { onSave } = renderSettings();
    const workInput = screen.getByLabelText(/work duration/i);

    // max boundary input: 180
    enterValue(workInput, '180');
    expect(workInput).toHaveValue(180);

    await userEvent.click(screen.getByRole('button', { name: /save/i }));
    expect(onSave).toHaveBeenCalledWith(
      expect.objectContaining({ work: 180 })
    );
  });

  it('// BLACK-BOX: Boundary Value Analysis just above maximum boundary [max + 1 = 181] (Work Duration)', async () => {
    const { onSave } = renderSettings();
    const workInput = screen.getByLabelText(/work duration/i);

    // max + 1 boundary input: 181
    enterValue(workInput, '181');

    // Assert that the UI clamps values exceeding maximum to the valid limit 180
    expect(workInput).toHaveValue(180);

    await userEvent.click(screen.getByRole('button', { name: /save/i }));
    expect(onSave).toHaveBeenCalledWith(
      expect.objectContaining({ work: 180 })
    );
  });

  it('// BLACK-BOX: Boundary Value Analysis for extremely high numbers (Work Duration)', async () => {
    const { onSave } = renderSettings();
    const workInput = screen.getByLabelText(/work duration/i);

    // Extremely high input: 9999
    enterValue(workInput, '9999');
    expect(workInput).toHaveValue(180);

    await userEvent.click(screen.getByRole('button', { name: /save/i }));
    expect(onSave).toHaveBeenCalledWith(
      expect.objectContaining({ work: 180 })
    );
  });
});

describe('BLACK-BOX: Boundary Value Analysis (Break Duration Inputs)', () => {
  it('// BLACK-BOX: Boundary Value Analysis for Short Break (min=1, max=60)', async () => {
    const { onSave } = renderSettings();
    const shortBreakInput = screen.getByLabelText(/short break/i);

    // 1. Negative input -> Clamped to min (1)
    enterValue(shortBreakInput, '-10');
    expect(shortBreakInput).toHaveValue(1);

    // 2. Zero boundary [min - 1 = 0] -> Clamped to min (1)
    enterValue(shortBreakInput, '0');
    expect(shortBreakInput).toHaveValue(1);

    // 3. Valid boundary [max = 60] -> Retained as 60
    enterValue(shortBreakInput, '60');
    expect(shortBreakInput).toHaveValue(60);

    // 4. Above max boundary [max + 1 = 61] -> Clamped to max (60)
    enterValue(shortBreakInput, '61');
    expect(shortBreakInput).toHaveValue(60);

    // 5. Extremely high input -> Clamped to max (60)
    enterValue(shortBreakInput, '500');
    expect(shortBreakInput).toHaveValue(60);

    await userEvent.click(screen.getByRole('button', { name: /save/i }));
    expect(onSave).toHaveBeenCalledWith(
      expect.objectContaining({ shortBreak: 60 })
    );
  });

  it('// BLACK-BOX: Boundary Value Analysis for Long Break (min=1, max=120)', async () => {
    const { onSave } = renderSettings();
    const longBreakInput = screen.getByLabelText((_, el) => el?.id === 'longBreak');

    // 1. Negative input -> Clamped to 1
    enterValue(longBreakInput, '-1');
    expect(longBreakInput).toHaveValue(1);

    // 2. Zero input -> Clamped to 1
    enterValue(longBreakInput, '0');
    expect(longBreakInput).toHaveValue(1);

    // 3. Valid upper boundary [max = 120] -> Retained as 120
    enterValue(longBreakInput, '120');
    expect(longBreakInput).toHaveValue(120);

    // 4. Above upper boundary [max + 1 = 121] -> Clamped to 120
    enterValue(longBreakInput, '121');
    expect(longBreakInput).toHaveValue(120);

    // 5. Extremely high input -> Clamped to 120
    enterValue(longBreakInput, '999');
    expect(longBreakInput).toHaveValue(120);

    await userEvent.click(screen.getByRole('button', { name: /save/i }));
    expect(onSave).toHaveBeenCalledWith(
      expect.objectContaining({ longBreak: 120 })
    );
  });

  it('// BLACK-BOX: Boundary Value Analysis for Long Break Interval (min=2, max=12)', async () => {
    const { onSave } = renderSettings();
    const intervalInput = screen.getByLabelText(/long break after/i);

    // 1. Below minimum [min - 1 = 1] -> Clamped to min (2)
    enterValue(intervalInput, '1');
    expect(intervalInput).toHaveValue(2);

    // 2. Zero / negative boundary -> Clamped to min (2)
    enterValue(intervalInput, '0');
    expect(intervalInput).toHaveValue(2);
    enterValue(intervalInput, '-5');
    expect(intervalInput).toHaveValue(2);

    // 3. Exact minimum boundary [min = 2] -> Retained as 2
    enterValue(intervalInput, '2');
    expect(intervalInput).toHaveValue(2);

    // 4. Exact maximum boundary [max = 12] -> Retained as 12
    enterValue(intervalInput, '12');
    expect(intervalInput).toHaveValue(12);

    // 5. Above maximum boundary [max + 1 = 13] -> Clamped to max (12)
    enterValue(intervalInput, '13');
    expect(intervalInput).toHaveValue(12);

    await userEvent.click(screen.getByRole('button', { name: /save/i }));
    expect(onSave).toHaveBeenCalledWith(
      expect.objectContaining({ longBreakInterval: 12 })
    );
  });
});

describe('BLACK-BOX: Boundary Value Analysis (onBlur Clamping & Modal Actions)', () => {
  it('// BLACK-BOX: Boundary Value Analysis - Clamps empty or invalid values on blur', async () => {
    renderSettings();
    const workInput = screen.getByLabelText(/work duration/i);

    // Simulate clearing the input during active editing
    fireEvent.change(workInput, { target: { value: '' } });
    expect(workInput).toHaveValue(null);

    // On blur (focus loss), the UI must clamp the empty value back to valid minimum limit
    fireEvent.blur(workInput);
    expect(workInput).toHaveValue(1);
  });

  it.each([10, 11, 12])('keeps %i when typed one key at a time into a field with minimum 2', async (value) => {
    const { user, onSave } = renderSettings();
    const intervalInput = screen.getByLabelText(/long break after/i);

    await user.clear(intervalInput);
    await user.type(intervalInput, String(value));
    expect(intervalInput).toHaveValue(value);

    await user.click(screen.getByRole('button', { name: /save/i }));
    expect(onSave).toHaveBeenCalledWith(expect.objectContaining({ longBreakInterval: value }));
  });

  it('// BLACK-BOX: Cancelling settings dialog leaves preferences uncommitted', async () => {
    const { onSave, onClose } = renderSettings();

    await userEvent.click(screen.getByRole('button', { name: /cancel/i }));
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(onSave).not.toHaveBeenCalled();
  });
});
