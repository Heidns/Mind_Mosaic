// This file mocks the 'firebase/firestore' import
export const getFirestore = jest.fn();
export const doc = jest.fn();
export const setDoc = jest.fn();
export const collection = jest.fn();
export const onSnapshot = jest.fn(() => jest.fn()); // Returns 'unsubscribe'
export const query = jest.fn();
export const updateDoc = jest.fn();
export const deleteDoc = jest.fn();