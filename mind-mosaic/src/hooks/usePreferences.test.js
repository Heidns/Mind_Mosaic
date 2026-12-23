import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { act, renderHook } from '@testing-library/react';
import * as service from '../services/preferences';
import { usePreferences } from './usePreferences';

vi.mock('../services/firebase', () => ({ db: {}, preferencesPath: () => '' }));

const saved = () => JSON.parse(window.localStorage.getItem('mindmosaic.preferences.v1'));

beforeEach(() => {
  window.localStorage.clear();
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

it('saves the latest change, not the one before it', async () => {
  const { result } = renderHook(() => usePreferences(null));
  await act(async () => {});

  act(() => result.current.update({ work: 50 }));
  act(() => result.current.update({ alarmId: 'marimba' }));
  act(() => vi.advanceTimersByTime(600));

  expect(saved()).toMatchObject({ work: 50, alarmId: 'marimba' });
});

it('saves a change made just before leaving', async () => {
  const { result, unmount } = renderHook(() => usePreferences(null));
  await act(async () => {});

  act(() => result.current.update({ alarmId: 'bell' }));
  unmount();
  expect(saved().alarmId).toBe('bell');
});

it('carries a choice made while signed out into the guest session', async () => {
  const guest = { uid: 'g', isAnonymous: true };
  const { result, rerender } = renderHook(({ user }) => usePreferences(user), {
    initialProps: { user: null },
  });
  await act(async () => {});

  act(() => result.current.update({ themeId: 'theme-forest' }));
  await act(async () => rerender({ user: guest }));
  expect(result.current.preferences.themeId).toBe('theme-forest');
});

it('never writes a signed-out choice over a real account', async () => {
  const account = { uid: 'real', isAnonymous: false };
  const stored = { ...service.DEFAULT_PREFERENCES, themeId: 'theme-ocean' };
  vi.spyOn(service, 'loadPreferences').mockImplementation(async (user) =>
    user ? stored : service.DEFAULT_PREFERENCES
  );
  const save = vi.spyOn(service, 'savePreferences').mockImplementation(() => {});
  const { result, rerender } = renderHook(({ user }) => usePreferences(user), {
    initialProps: { user: null },
  });
  await act(async () => {});

  act(() => result.current.update({ themeId: 'theme-forest' }));
  await act(async () => rerender({ user: account }));
  act(() => vi.advanceTimersByTime(1000));

  expect(save.mock.calls.map(([user]) => user)).toEqual([null]);
  expect(result.current.preferences.themeId).toBe('theme-ocean');
});
