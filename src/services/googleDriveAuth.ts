import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  getAuth,
  signInWithPopup,
  GoogleAuthProvider,
  onAuthStateChanged,
  User,
} from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';
import { AuthenticatedAccountProfile } from '../types';

export const SCOPES = [
  'https://www.googleapis.com/auth/drive.file',
  'https://www.googleapis.com/auth/drive.metadata.readonly',
] as const;

const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
const auth = getAuth(app);

const provider = new GoogleAuthProvider();
for (const scope of SCOPES) {
  provider.addScope(scope);
}
provider.setCustomParameters({
  prompt: 'select_account',
});

// Flag to indicate if we are in the middle of a sign-in flow.
let isSigningIn = false;
// Cache the OAuth access token strictly in memory (never in localStorage/sessionStorage).
let cachedAccessToken: string | null = null;

export const extractAuthenticatedAccount = async (
  user: User,
  forceRefreshToken = false
): Promise<AuthenticatedAccountProfile> => {
  let idTokenIssuedAt: string | null = null;
  let idTokenExpiresAt: string | null = null;
  let signInProvider = user.providerData[0]?.providerId || 'google.com';

  try {
    const tokenResult = await user.getIdTokenResult(forceRefreshToken);
    idTokenIssuedAt = tokenResult.issuedAtTime || null;
    idTokenExpiresAt = tokenResult.expirationTime || null;
    if (tokenResult.signInProvider) {
      signInProvider = tokenResult.signInProvider;
    }
  } catch {
    // Keep user metadata even if ID token refresh fails transiently
  }

  const email = user.email || '';
  const displayName = user.displayName || email.split('@')[0] || 'Google Account';

  return {
    uid: user.uid,
    email,
    displayName,
    photoURL: user.photoURL || null,
    emailVerified: Boolean(user.emailVerified),
    providerId: signInProvider,
    creationTime: user.metadata.creationTime || null,
    lastSignInTime: user.metadata.lastSignInTime || null,
    idTokenIssuedAt,
    idTokenExpiresAt,
  };
};

export const refreshAccountTokenMetadata = async (
  forceRefresh = true
): Promise<AuthenticatedAccountProfile | null> => {
  const currentUser = auth.currentUser;
  if (!currentUser) return null;
  return extractAuthenticatedAccount(currentUser, forceRefresh);
};

export const initDriveAuth = (
  onAuthSuccess?: (user: User, token: string) => void,
  onAuthFailure?: (knownUser: User | null) => void
) => {
  return onAuthStateChanged(auth, (user: User | null) => {
    if (user) {
      if (cachedAccessToken) {
        onAuthSuccess?.(user, cachedAccessToken);
      } else if (!isSigningIn) {
        cachedAccessToken = null;
        onAuthFailure?.(user);
      }
    } else {
      cachedAccessToken = null;
      onAuthFailure?.(null);
    }
  });
};

export const googleDriveSignIn = async (
  loginHint?: string
): Promise<{
  user: User;
  accessToken: string;
} | null> => {
  try {
    isSigningIn = true;
    const customParams: Record<string, string> = {
      prompt: 'select_account',
    };
    if (loginHint && loginHint.includes('@')) {
      customParams.login_hint = loginHint.trim();
    }
    provider.setCustomParameters(customParams);

    const result = await signInWithPopup(auth, provider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    if (!credential?.accessToken) {
      throw new Error('Failed to obtain Google Drive access token.');
    }

    cachedAccessToken = credential.accessToken;
    return { user: result.user, accessToken: cachedAccessToken };
  } finally {
    isSigningIn = false;
  }
};

export const getDriveAccessToken = (): string | null => {
  return cachedAccessToken;
};

export const invalidateDriveAccessToken = (): void => {
  cachedAccessToken = null;
};

export const googleDriveLogout = async (): Promise<void> => {
  cachedAccessToken = null;
  await auth.signOut();
};
