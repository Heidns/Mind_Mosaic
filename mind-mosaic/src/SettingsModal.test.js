import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import '@testing-library/jest-dom';
import { SettingsModal } from './App'; // Import the component from App.js

// No mocks needed here as it's a "dumb" component

describe('SettingsModal', () => {

  const mockSettings = { work: 25, shortBreak: 5, longBreak: 15 };
  const mockSetSettings = jest.fn();
  const mockOnClose = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
    render(
      <SettingsModal 
        settings={mockSettings} 
        setSettings={mockSetSettings} 
        onClose={mockOnClose} 
      />
    );
  });

  it('renders with initial settings values', () => {
    expect(screen.getByLabelText(/Work Duration/i)).toHaveValue(25);
    expect(screen.getByLabelText(/Short Break/i)).toHaveValue(5);
    expect(screen.getByLabelText(/Long Break/i)).toHaveValue(15);
  });

  it('calls onClose when "Cancel" is clicked', () => {
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(mockOnClose).toHaveBeenCalledTimes(1);
    expect(mockSetSettings).not.toHaveBeenCalled();
  });

  it('updates local state on input change', () => {
    const workInput = screen.getByLabelText(/Work Duration/i);
    fireEvent.change(workInput, { target: { value: '30' } });
    expect(workInput).toHaveValue(30);
  });

  it('calls setSettings and onClose with new values on "Save"', () => {
    fireEvent.change(screen.getByLabelText(/Work Duration/i), { target: { value: '30' } });
    fireEvent.change(screen.getByLabelText(/Short Break/i), { target: { value: '10' } });

    fireEvent.click(screen.getByRole('button', { name: 'Save' }));

    expect(mockSetSettings).toHaveBeenCalledWith({
      work: 30,
      shortBreak: 10,
      longBreak: 15 
    });
    expect(mockOnClose).toHaveBeenCalledTimes(1);
  });
});