/**
 * Firebase auth error codes are developer-facing by default ("auth/invalid-credential").
 * Translate the ones a user can actually encounter into something actionable.
 */
const MESSAGES = {
  'auth/invalid-email': 'That email address does not look right.',
  'auth/user-disabled': 'This account has been disabled.',
  'auth/user-not-found': 'No account found with that email.',
  'auth/wrong-password': 'Incorrect email or password.',
  'auth/invalid-credential': 'Incorrect email or password.',
  'auth/email-already-in-use': 'An account with that email already exists.',
  'auth/weak-password': 'Passwords must be at least 6 characters.',
  'auth/too-many-requests': 'Too many attempts. Please wait a moment and try again.',
  'auth/network-request-failed': 'Network error — check your connection.',
  'auth/credential-already-in-use': 'That email is already linked to another account.',
  'auth/requires-recent-login': 'Please log in again to complete this change.',
  'auth/operation-not-allowed':
    'That sign-in method is not enabled for this project. Check your Firebase Auth settings.',
};

export function friendlyAuthError(err) {
  return MESSAGES[err?.code] || err?.message || 'Something went wrong. Please try again.';
}
