import { it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { AppHeader } from './AppHeader';

it('gives every icon button a hover tooltip as well as an accessible name', () => {
  render(<AppHeader accountLabel="Guest" />);
  for (const name of [/change theme/i, /enter fullscreen/i, /timer settings/i]) {
    expect(screen.getByRole('button', { name })).toHaveAttribute('title');
  }
});
