// This file mocks the 'firebase/auth' import
export const getAuth = jest.fn(() => ({
  // Returns a mock auth object
}));

export const signInWithEmailAndPassword = jest.fn();
export const createUserWithEmailAndPassword = jest.fn();
export const signInAnonymously = jest.fn();
export const onAuthStateChanged = jest.fn(() => jest.fn()); // Returns 'unsubscribe'
export const signOut = jest.fn();
export const sendPasswordResetEmail = jest.fn();