import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import App from './App'; // This is the default export
import { onAuthStateChanged } from 'firebase/auth'; // We need this to mock login

// --- Mocks for Browser-specific features ---
window.HTMLMediaElement.prototype.play = jest.fn();
Object.defineProperty(document, 'fullscreenElement', { value: null, writable: true });
document.documentElement.requestFullscreen = jest.fn(() => Promise.resolve());
jest.mock('firebase/app');
jest.mock('firebase/auth');
jest.mock('firebase/firestore');
jest.useFakeTimers(); // Use fake timers

// Helper function to simulate a user logging in
const mockLogin = () => {
  onAuthStateChanged.mockImplementationOnce((auth, callback) => {
    // Immediately call the callback with a fake user
    callback({ uid: 'testUser123', isAnonymous: false });
    return jest.fn(); // Return an unsubscribe function
  });
};

describe('App - Tracker Mode Logic', () => {

  beforeEach(() => {
    // Clear all mocks and log in a new user for each test
    jest.clearAllMocks();
    mockLogin();
  });

  it('starts, pauses, and resumes the timer', async () => {
    render(<App />);
    
    // Wait for the login to finish and the main app to render
    await waitFor(() => {
        expect(screen.getByRole('button', { name: 'Tracker' })).toBeInTheDocument();
    });

    // 1. Click Start
    fireEvent.click(screen.getByLabelText('Start timer'));
    expect(screen.getByLabelText('Pause timer')).toBeInTheDocument();

    // 2. Advance time by 5 seconds
    jest.advanceTimersByTime(5000);
    expect(screen.getByText('00:00:05')).toBeInTheDocument();

    // 3. Click Pause
    fireEvent.click(screen.getByLabelText('Pause timer'));
    expect(screen.getByLabelText('Start timer')).toBeInTheDocument();

    // 4. Advance time 10 more seconds (timer should NOT change)
    jest.advanceTimersByTime(10000);
    expect(screen.getByText('00:00:05')).toBeInTheDocument();

    // 5. Click Resume (Start)
    fireEvent.click(screen.getByLabelText('Start timer'));
    jest.advanceTimersByTime(3000); // Advance 3 seconds
    expect(screen.getByText('00:00:08')).toBeInTheDocument(); // 5 + 3 = 8
  });

  it('enables "Finish & Save" only when inputs are filled', async () => {
    render(<App />);
    // Wait for the login to finish and the main app to render
    await waitFor(() => {
        expect(screen.getByRole('button', { name: 'Tracker' })).toBeInTheDocument();
    });

    const saveButton = screen.getByRole('button', { name: /Finish & Save/i });
    expect(saveButton).toBeDisabled();

    // Fill in Session Name
    fireEvent.change(screen.getByPlaceholderText(/Session Name/i), {
      target: { value: 'My Test Session' },
    });
    expect(saveButton).toBeDisabled(); // Subject is still missing

    // Fill in Subject
    fireEvent.change(screen.getByPlaceholderText(/Subject/i), {
      target: { value: 'Testing' },
    });
    expect(saveButton).toBeEnabled(); // Both are filled
  });

  it('opens FocusRatingModal when saving a session', async () => {
    render(<App />);
    // Wait for the login to finish and the main app to render
    await waitFor(() => {
        expect(screen.getByRole('button', { name: 'Tracker' })).toBeInTheDocument();
    });

    // Fill inputs
    fireEvent.change(screen.getByPlaceholderText(/Session Name/i), { target: { value: 'My Session' } });
    fireEvent.change(screen.getByPlaceholderText(/Subject/i), { target: { value: 'My Subject' } });

    // Start timer and run for 10 seconds
    fireEvent.click(screen.getByLabelText('Start timer'));
    jest.advanceTimersByTime(10000);
    
    // Click save
    fireEvent.click(screen.getByRole('button', { name: /Finish & Save/i }));

    // Check that the rating modal appears
    expect(await screen.findByText('Rate Your Session')).toBeInTheDocument();
  });
});