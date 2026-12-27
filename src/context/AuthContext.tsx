import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  getRedirectResult,
  onAuthStateChanged,
  signInWithPopup,
  signInWithRedirect,
  signOut as firebaseSignOut,
  type User,
} from 'firebase/auth';
import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import { auth, db, googleProvider, handleFirestoreError, OperationType } from '../firebase';

const AUTH_ATTEMPT_KEY = 'vibra_auth_attempt_v1';
const AUTH_ATTEMPT_TTL_MS = 2 * 60 * 1000;

interface AuthAttemptRecord {
  mode: 'popup' | 'redirect';
  ts: number;
}

function writeAuthAttempt(mode: 'popup' | 'redirect'): void {
  try {
    const payload: AuthAttemptRecord = { mode, ts: Date.now() };
    localStorage.setItem(AUTH_ATTEMPT_KEY, JSON.stringify(payload));
  } catch {
    // ignore storage errors
  }
}

function readAuthAttempt(): AuthAttemptRecord | null {
  try {
    const raw = localStorage.getItem(AUTH_ATTEMPT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<AuthAttemptRecord>;
    if ((parsed.mode === 'popup' || parsed.mode === 'redirect') && typeof parsed.ts === 'number') {
      if (Date.now() - parsed.ts <= AUTH_ATTEMPT_TTL_MS) {
        return { mode: parsed.mode, ts: parsed.ts };
      }
    }
    localStorage.removeItem(AUTH_ATTEMPT_KEY);
    return null;
  } catch {
    return null;
  }
}

function clearAuthAttempt(): void {
  try {
    localStorage.removeItem(AUTH_ATTEMPT_KEY);
  } catch {
    // ignore storage errors
  }
}

function isStandalonePwa(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    window.matchMedia?.('(display-mode: standalone)').matches ||
    (window.navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

function getAuthErrorCode(error: unknown): string {
  return typeof error === 'object' && error !== null && 'code' in error
    ? String((error as { code?: unknown }).code)
    : '';
}

function formatAuthError(code: string): string {
  if (code === 'auth/popup-blocked') {
    return 'Popup was blocked by your browser. Switching to redirect sign-in...';
  }
  if (code === 'auth/unauthorized-domain') {
    return 'This domain is not yet authorized in Firebase Authentication settings.';
  }
  if (code === 'auth/network-request-failed') {
    return 'Network error while signing in. Check your connection and try again.';
  }
  if (code === 'auth/web-storage-unsupported' || code === 'auth/missing-initial-state') {
    return 'Browser storage was blocked during sign-in. Open VIBRA in Chrome or Safari and try again.';
  }
  if (code === 'auth/operation-not-supported-in-this-environment') {
    return 'This browser window cannot complete popup login. Switching to redirect sign-in...';
  }
  return 'Sign in failed. Please try again.';
}

interface AuthContextValue {
  user: User | null;
  authReady: boolean;
  signingIn: boolean;
  authError: string | null;
  authErrorCode: string | null;
  suggestRedirectFallback: boolean;
  clearAuthError: () => void;
  dismissRedirectFallback: () => void;
  signInWithGoogle: () => Promise<User | null>;
  signInWithGoogleRedirect: () => Promise<void>;
  resetAuthCache: () => Promise<void>;
  signOutUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function sanitizeDisplayName(user: User): string {
  const raw = (user.displayName || user.email?.split('@')[0] || 'VIBRA Listener').trim();
  return raw.slice(0, 120) || 'VIBRA Listener';
}

export async function ensureUserProfileDoc(user: User): Promise<void> {
  if (!user.uid || !user.emailVerified) return;
  const userPath = `users/${user.uid}`;
  const ref = doc(db, 'users', user.uid);
  const displayName = sanitizeDisplayName(user);
  const email = (user.email || '').slice(0, 200);
  const photoURL = (user.photoURL || '').slice(0, 1000);

  let existingSnap = null;
  try {
    existingSnap = await getDoc(ref);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, userPath);
  }

  try {
    if (!existingSnap || !existingSnap.exists()) {
      await setDoc(ref, {
        uid: user.uid,
        displayName,
        ...(email ? { email } : {}),
        ...(photoURL ? { photoURL } : {}),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      const existingData = existingSnap.data();
      const needsUpdate =
        existingData.displayName !== displayName ||
        (email && existingData.email !== email) ||
        (photoURL && existingData.photoURL !== photoURL);
      if (needsUpdate) {
        await setDoc(
          ref,
          {
            displayName,
            ...(email ? { email } : {}),
            ...(photoURL ? { photoURL } : {}),
            updatedAt: serverTimestamp(),
          },
          { merge: true }
        );
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, userPath);
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [signingIn, setSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authErrorCode, setAuthErrorCode] = useState<string | null>(null);
  const [suggestRedirectFallback, setSuggestRedirectFallback] = useState(false);
  const redirectCheckedRef = useRef(false);

  useEffect(() => {
    let active = true;
    let authStateArrived = false;
    let redirectDone = false;
    let currentAuthUser: User | null = null;

    const finishInitIfReady = () => {
      if (!active || !authStateArrived || !redirectDone) return;

      if (currentAuthUser) {
        clearAuthAttempt();
        setAuthErrorCode(null);
        setSuggestRedirectFallback(false);
      } else {
        const pendingAttempt = readAuthAttempt();
        if (pendingAttempt) {
          clearAuthAttempt();
          setSuggestRedirectFallback(true);
          if (pendingAttempt.mode === 'popup') {
            setAuthErrorCode('popup-tab-reloaded');
            setAuthError(
              'Your phone refreshed the page during login. Tap "Try Redirect Login" or allow pop-ups in Chrome.'
            );
          } else {
            setAuthErrorCode('redirect-storage-blocked');
            setAuthError(
              'Your browser blocked login cookies after redirect. Allow third-party cookies in Chrome and try again.'
            );
          }
        }
      }

      setAuthReady(true);
    };

    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      if (!active) return;
      currentAuthUser = nextUser;
      setUser(nextUser);
      if (nextUser) {
        clearAuthAttempt();
        setSuggestRedirectFallback(false);
        try {
          await ensureUserProfileDoc(nextUser);
        } catch (err) {
          console.warn('Could not sync user profile document yet:', err);
        }
      }
      authStateArrived = true;
      finishInitIfReady();
    });

    if (!redirectCheckedRef.current) {
      redirectCheckedRef.current = true;
      const pendingBeforeRedirect = readAuthAttempt();
      if (pendingBeforeRedirect?.mode === 'redirect') {
        setSigningIn(true);
      }

      const redirectTimeout = window.setTimeout(() => {
        if (!active || redirectDone) return;
        setSigningIn(false);
        redirectDone = true;
        finishInitIfReady();
      }, 4500);

      getRedirectResult(auth)
        .then(async (cred) => {
          if (!active) return;
          if (cred?.user) {
            currentAuthUser = cred.user;
            setUser(cred.user);
            clearAuthAttempt();
            setAuthErrorCode(null);
            setSuggestRedirectFallback(false);
            try {
              await ensureUserProfileDoc(cred.user);
            } catch (err) {
              console.warn('Could not sync user profile after redirect:', err);
            }
          }
        })
        .catch((error: unknown) => {
          if (!active) return;
          const code = getAuthErrorCode(error);
          if (code && code !== 'auth/popup-closed-by-user' && code !== 'auth/cancelled-popup-request') {
            clearAuthAttempt();
            setAuthErrorCode(code);
            setSuggestRedirectFallback(true);
            setAuthError(formatAuthError(code));
          }
        })
        .finally(() => {
          window.clearTimeout(redirectTimeout);
          if (!active) return;
          setSigningIn(false);
          redirectDone = true;
          finishInitIfReady();
        });
    } else {
      redirectDone = true;
      finishInitIfReady();
    }

    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  const clearAuthError = useCallback(() => setAuthError(null), []);
  const dismissRedirectFallback = useCallback(() => {
    setSuggestRedirectFallback(false);
    setAuthErrorCode(null);
  }, []);

  const resetAuthCache = useCallback(async (): Promise<void> => {
    clearAuthAttempt();
    setAuthError(null);
    setAuthErrorCode(null);
    try {
      for (const store of [localStorage, sessionStorage]) {
        const keysToRemove: string[] = [];
        for (let i = 0; i < store.length; i += 1) {
          const k = store.key(i);
          if (k && (k.startsWith('firebase:') || k.startsWith('vibra_auth_'))) {
            keysToRemove.push(k);
          }
        }
        for (const k of keysToRemove) store.removeItem(k);
      }
    } catch {
      // ignore storage restrictions
    }
    try {
      if ('caches' in window) {
        const names = await caches.keys();
        await Promise.all(
          names
            .filter((n) => n.startsWith('vibra-offline-shell'))
            .map((n) => caches.delete(n))
        );
      }
      if ('serviceWorker' in navigator) {
        const regs = await navigator.serviceWorker.getRegistrations();
        await Promise.all(regs.map((r) => r.unregister()));
      }
    } catch {
      // ignore SW/cache cleanup errors
    }
    window.location.reload();
  }, []);

  const signInWithGoogleRedirect = useCallback(async (): Promise<void> => {
    setSigningIn(true);
    setAuthError(null);
    setAuthErrorCode(null);
    setSuggestRedirectFallback(false);
    writeAuthAttempt('redirect');
    try {
      await signInWithRedirect(auth, googleProvider);
    } catch (error: unknown) {
      const code = getAuthErrorCode(error);
      clearAuthAttempt();
      setSigningIn(false);
      setAuthErrorCode(code || 'redirect-failed');
      setSuggestRedirectFallback(true);
      setAuthError(formatAuthError(code));
    }
  }, []);

  const signInWithGoogle = useCallback(async (): Promise<User | null> => {
    setSigningIn(true);
    setAuthError(null);
    setSuggestRedirectFallback(false);

    // Installed standalone PWAs on mobile often kill/break popup openers; use redirect directly.
    if (isStandalonePwa()) {
      writeAuthAttempt('redirect');
      try {
        await signInWithRedirect(auth, googleProvider);
      } catch (error: unknown) {
        clearAuthAttempt();
        setSigningIn(false);
        setAuthError(formatAuthError(getAuthErrorCode(error)));
      }
      return null;
    }

    writeAuthAttempt('popup');
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      clearAuthAttempt();
      if (cred.user) {
        setUser(cred.user);
        try {
          await ensureUserProfileDoc(cred.user);
        } catch (err) {
          console.warn('Could not sync user profile document yet:', err);
        }
      }
      return cred.user;
    } catch (error: unknown) {
      const code = getAuthErrorCode(error);
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        clearAuthAttempt();
        return null;
      }

      if (
        code === 'auth/popup-blocked' ||
        code === 'auth/operation-not-supported-in-this-environment' ||
        code === 'auth/web-storage-unsupported'
      ) {
        writeAuthAttempt('redirect');
        try {
          await signInWithRedirect(auth, googleProvider);
          return null;
        } catch (redirectError: unknown) {
          clearAuthAttempt();
          setSuggestRedirectFallback(true);
          setAuthError(formatAuthError(getAuthErrorCode(redirectError)));
          return null;
        }
      }

      clearAuthAttempt();
      setSuggestRedirectFallback(true);
      setAuthError(formatAuthError(code));
      return null;
    } finally {
      setSigningIn(false);
    }
  }, []);

  const signOutUser = useCallback(async () => {
    setAuthError(null);
    setSuggestRedirectFallback(false);
    clearAuthAttempt();
    try {
      await firebaseSignOut(auth);
    } catch {
      setAuthError('Could not sign out right now. Please try again.');
    }
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      authReady,
      signingIn,
      authError,
      authErrorCode,
      suggestRedirectFallback,
      clearAuthError,
      dismissRedirectFallback,
      signInWithGoogle,
      signInWithGoogleRedirect,
      resetAuthCache,
      signOutUser,
    }),
    [
      user,
      authReady,
      signingIn,
      authError,
      authErrorCode,
      suggestRedirectFallback,
      clearAuthError,
      dismissRedirectFallback,
      signInWithGoogle,
      signInWithGoogleRedirect,
      resetAuthCache,
      signOutUser,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
