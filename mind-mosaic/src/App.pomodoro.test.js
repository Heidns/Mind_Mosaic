import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import App from './App';
import { onAuthStateChanged } from 'firebase/auth';
import { setDoc } from 'firebase/firestore'; // We need this to check saving

// --- Mocks (Same as before) ---
window.HTMLMediaElement.prototype.play = jest.fn();
Object.defineProperty(document, 'fullscreenElement', { value: null, writable: true });
document.documentElement.requestFullscreen = jest.fn(() => Promise.resolve());
jest.mock('firebase/app');
jest.mock('firebase/auth');
jest.mock('firebase/firestore');
jest.useFakeTimers();

// Mock Login
const mockLogin = () => {
  onAuthStateChanged.mockImplementationOnce((auth, callback) => {
    callback({ uid: 'testUser123', isAnonymous: false });
    return jest.fn();
  });
};

describe('App - Pomodoro Mode Logic', () => {

  beforeEach(() => {
    jest.clearAllMocks();
    mockLogin();
    // Mock the setDoc function to instantly resolve
    setDoc.mockResolvedValue();
  });

  it('completes a work cycle and starts a short break', async () => {
    render(<App />);
    // Wait for the login to finish and the main app to render
    await waitFor(() => {
        expect(screen.getByRole('button', { name: 'Tracker' })).toBeInTheDocument();
    });

    // 1. Switch to Pomodoro mode
    fireEvent.click(screen.getByRole('button', { name: 'Pomodoro' }));
    expect(screen.getByText('00:25:00')).toBeInTheDocument(); // Default 25 min
    expect(screen.getByText('Time to Focus')).toBeInTheDocument();

    // 2. Start the timer
    fireEvent.click(screen.getByLabelText('Start timer'));

    // 3. Fast-forward time by 25 minutes to end the cycle
    jest.advanceTimersByTime(25 * 60 * 1000);

    // 4. Rating modal should appear
    expect(await screen.findByText('Rate Your Session')).toBeInTheDocument();

    // 5. Click a rating. This will save the session and start the next phase.
    fireEvent.click(screen.getByRole('button', { name: /High Focus/i }));

    // 6. Check that the session was "saved" (setDoc was called)
    await waitFor(() => expect(setDoc).toHaveBeenCalled());

    // 7. Check that we are now in a short break
    expect(screen.getByText('Take a Short Break')).toBeInTheDocument();
    expect(screen.getByText('00:05:00')).toBeInTheDocument(); // Default 5 min
    expect(screen.getByText('Completed Pomodoros: 1')).toBeInTheDocument();
  });
});