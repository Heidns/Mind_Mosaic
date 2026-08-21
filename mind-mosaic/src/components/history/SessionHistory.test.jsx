import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { SessionHistory } from './SessionHistory';
import { ThemeProvider } from '../../context/ThemeContext';
import { makeSession, resetFactoryCounter } from '../../test/factories';

function renderHistory(props = {}) {
  const defaults = {
    sessions: [],
    loading: false,
    hasMore: false,
    loadingMore: false,
    onLoadMore: vi.fn(),
    onEdit: vi.fn(),
    onDelete: vi.fn(),
  };
  return render(
    <ThemeProvider themeId="theme-slate">
      <SessionHistory {...defaults} {...props} />
    </ThemeProvider>
  );
}

beforeEach(() => resetFactoryCounter());

describe('SessionHistory', () => {
  it('explains what the panel is for when there are no sessions yet', () => {
    // Rendering nothing at all read as a missing feature rather than an empty one.
    renderHistory();
    expect(screen.getByRole('region', { name: /session history/i })).toBeInTheDocument();
    expect(screen.getByText(/finish a session and it lands here/i)).toBeInTheDocument();
    // No search box or filters until there is something to search.
    expect(screen.queryByRole('searchbox')).not.toBeInTheDocument();
  });

  it('shows a loading state', () => {
    renderHistory({ loading: true });
    expect(screen.getByText(/loading your sessions/i)).toBeInTheDocument();
  });

  it('lists sessions with their metadata', () => {
    renderHistory({
      sessions: [makeSession({ name: 'Chapter 5', subject: 'Physics', duration: 1500 })],
    });

    expect(screen.getByText('Chapter 5')).toBeInTheDocument();
    expect(screen.getByText('Physics')).toBeInTheDocument();
    expect(screen.getByText('00:25:00')).toBeInTheDocument();
  });

  it('filters by name and by subject', async () => {
    renderHistory({
      sessions: [
        makeSession({ name: 'Chapter 5', subject: 'Physics' }),
        makeSession({ name: 'Essay draft', subject: 'History' }),
      ],
    });

    const search = screen.getByRole('searchbox', { name: /search sessions/i });

    await userEvent.type(search, 'chapter');
    expect(screen.getByText('Chapter 5')).toBeInTheDocument();
    expect(screen.queryByText('Essay draft')).not.toBeInTheDocument();

    await userEvent.clear(search);
    await userEvent.type(search, 'history');
    expect(screen.getByText('Essay draft')).toBeInTheDocument();
    expect(screen.queryByText('Chapter 5')).not.toBeInTheDocument();
  });

  it('filters by focus level, treating unrated records as high focus', async () => {
    renderHistory({
      sessions: [
        makeSession({ name: 'Good one', focusLevel: 'high' }),
        makeSession({ name: 'Bad one', focusLevel: 'low' }),
        makeSession({ name: 'Legacy record', focusLevel: undefined }),
      ],
    });

    await userEvent.click(screen.getByRole('button', { name: /low focus/i }));
    expect(screen.getByText('Bad one')).toBeInTheDocument();
    expect(screen.queryByText('Good one')).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: /high focus/i }));
    expect(screen.getByText('Good one')).toBeInTheDocument();
    // Records predating focus ratings display as high focus, so they must filter that way too.
    expect(screen.getByText('Legacy record')).toBeInTheDocument();
  });

  it('reports an empty result rather than showing a blank list', async () => {
    renderHistory({ sessions: [makeSession({ name: 'Chapter 5' })] });

    await userEvent.type(
      screen.getByRole('searchbox', { name: /search sessions/i }),
      'nothing matches this'
    );
    expect(screen.getByText(/no sessions match those filters/i)).toBeInTheDocument();
  });

  it('summarises the filtered total, not the unfiltered one', async () => {
    renderHistory({
      sessions: [
        makeSession({ name: 'A', subject: 'Physics', duration: 1800 }),
        makeSession({ name: 'B', subject: 'History', duration: 600 }),
      ],
    });

    expect(screen.getByText(/2 sessions · 40m total/i)).toBeInTheDocument();

    await userEvent.type(screen.getByRole('searchbox', { name: /search sessions/i }), 'physics');
    expect(screen.getByText(/1 session · 30m total/i)).toBeInTheDocument();
  });

  it('asks to delete via the parent rather than deleting directly', async () => {
    const onDelete = vi.fn();
    const session = makeSession({ name: 'Chapter 5' });
    renderHistory({ sessions: [session], onDelete });

    await userEvent.click(screen.getByRole('button', { name: /delete chapter 5/i }));
    expect(onDelete).toHaveBeenCalledWith(session);
  });

  it('hides "load older" while a filter is active, since it would page the wrong set', async () => {
    renderHistory({ sessions: [makeSession({ name: 'Chapter 5' })], hasMore: true });

    expect(screen.getByRole('button', { name: /load older sessions/i })).toBeInTheDocument();

    await userEvent.type(screen.getByRole('searchbox', { name: /search sessions/i }), 'chapter');
    expect(screen.queryByRole('button', { name: /load older sessions/i })).not.toBeInTheDocument();
  });
});

describe('SessionItem editing', () => {
  it('saves edited fields against the document id', async () => {
    const onEdit = vi.fn();
    renderHistory({
      sessions: [makeSession({ docId: 'abc123', name: 'Old name', subject: 'Physics' })],
      onEdit,
    });

    await userEvent.click(screen.getByRole('button', { name: /edit old name/i }));

    const nameInput = screen.getByRole('textbox', { name: /session name/i });
    await userEvent.clear(nameInput);
    await userEvent.type(nameInput, 'New name');

    await userEvent.click(screen.getByRole('radio', { name: /low/i }));
    await userEvent.click(screen.getByRole('button', { name: /save changes/i }));

    expect(onEdit).toHaveBeenCalledWith('abc123', {
      name: 'New name',
      subject: 'Physics',
      focusLevel: 'low',
    });
  });

  it('falls back to placeholder values when fields are cleared', async () => {
    const onEdit = vi.fn();
    renderHistory({ sessions: [makeSession({ docId: 'abc123', name: 'Old' })], onEdit });

    await userEvent.click(screen.getByRole('button', { name: /edit old/i }));
    await userEvent.clear(screen.getByRole('textbox', { name: /session name/i }));
    await userEvent.clear(screen.getByRole('textbox', { name: /subject/i }));
    await userEvent.click(screen.getByRole('button', { name: /save changes/i }));

    expect(onEdit).toHaveBeenCalledWith(
      'abc123',
      expect.objectContaining({ name: 'Untitled Session', subject: 'General' })
    );
  });

  it('discards changes on cancel', async () => {
    const onEdit = vi.fn();
    renderHistory({ sessions: [makeSession({ name: 'Original' })], onEdit });

    await userEvent.click(screen.getByRole('button', { name: /edit original/i }));
    await userEvent.type(screen.getByRole('textbox', { name: /session name/i }), ' edited');
    await userEvent.click(screen.getByRole('button', { name: /cancel editing/i }));

    expect(onEdit).not.toHaveBeenCalled();
    expect(screen.getByText('Original')).toBeInTheDocument();
  });
});
