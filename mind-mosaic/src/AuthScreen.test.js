import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import { AuthScreen } from './App'; // Import the component from App.js

// Import the mocked functions we need to check
import { 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword, 
  signInAnonymously,
  sendPasswordResetEmail 
} from 'firebase/auth';

// Tell Jest to mock all firebase imports
jest.mock('firebase/app');
jest.mock('firebase/auth');
jest.mock('firebase/firestore');

describe('AuthScreen', () => {

  // Clear mock history before each test
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders login form by default', () => {
    render(<AuthScreen />);
    expect(screen.getByPlaceholderText('Email')).toBeInTheDocument();
    expect(screen.getByPlaceholderText('Password')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Login' })).toBeInTheDocument();
    expect(screen.getByText(/Don't have an account?/i)).toBeInTheDocument();
  });

  it('switches to sign-up mode', () => {
    render(<AuthScreen />);
    fireEvent.click(screen.getByRole('button', { name: 'Sign Up' }));
    
    expect(screen.getByPlaceholderText('Create Password')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Sign Up' })).toBeInTheDocument();
    expect(screen.getByText(/Already have an account?/i)).toBeInTheDocument();
  });

  it('calls signInWithEmailAndPassword on login', async () => {
    signInWithEmailAndPassword.mockResolvedValue({ user: {} });

    render(<AuthScreen />);
    fireEvent.change(screen.getByPlaceholderText('Email'), { target: { value: 'test@example.com' } });
    fireEvent.change(screen.getByPlaceholderText('Password'), { target: { value: 'password123' } });
    fireEvent.click(screen.getByRole('button', { name: 'Login' }));

    await waitFor(() => {
      expect(signInWithEmailAndPassword).toHaveBeenCalledWith(
        undefined, 
        'test@example.com',
        'password123'
      );
    });
  });

  it('shows an error message on failed login', async () => {
    signInWithEmailAndPassword.mockRejectedValue({ message: 'Invalid credentials' });

    render(<AuthScreen />);
    fireEvent.change(screen.getByPlaceholderText('Email'), { target: { value: 'test@example.com' } });
    fireEvent.change(screen.getByPlaceholderText('Password'), { target: { value: 'wrong' } });
    fireEvent.click(screen.getByRole('button', { name: 'Login' }));

    expect(await screen.findByText('Invalid credentials')).toBeInTheDocument();
  });
  
  it('calls sendPasswordResetEmail', async () => {
    sendPasswordResetEmail.mockResolvedValue();

    render(<AuthScreen />);
    fireEvent.change(screen.getByPlaceholderText('Email'), { target: { value: 'forgot@example.com' } });
    fireEvent.click(screen.getByRole('button', { name: 'Forgot Password?' }));

    await waitFor(() => {
        expect(sendPasswordResetEmail).toHaveBeenCalledWith(undefined, 'forgot@example.com');
    });
    
    expect(await screen.findByText('Password reset email sent! Check your inbox.')).toBeInTheDocument();
  });
});