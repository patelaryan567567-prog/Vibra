import React, { useEffect, useRef, useState } from 'react';
import { Cloud, CloudOff, Loader2, LogOut, RefreshCw } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLibrary } from '../context/LibraryContext';

function GoogleMark({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path
        fill="#EA4335"
        d="M12 10.2v3.9h5.4c-.2 1.2-1.5 3.6-5.4 3.6-3.2 0-5.9-2.7-5.9-6s2.7-6 5.9-6c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.7 3.2 14.6 2.3 12 2.3 6.6 2.3 2.3 6.6 2.3 12s4.3 9.7 9.7 9.7c5.6 0 9.3-3.9 9.3-9.5 0-.6-.1-1.1-.2-1.6H12z"
      />
      <path
        fill="#34A853"
        d="M3.4 7.4l3.2 2.4C7.5 7.6 9.6 6 12 6c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.7 3.2 14.6 2.3 12 2.3c-3.8 0-7 2.2-8.6 5.1z"
        opacity="0.01"
      />
      <path
        fill="#4285F4"
        d="M21.3 12.2c0-.6-.1-1.1-.2-1.6H12v3.9h5.4c-.2 1.1-.9 2.1-1.9 2.8l3 2.3c1.8-1.6 2.8-4.1 2.8-7.4z"
      />
      <path
        fill="#FBBC05"
        d="M6.4 14.3c-.2-.7-.4-1.5-.4-2.3s.1-1.6.4-2.3L3.3 7.3C2.7 8.7 2.3 10.3 2.3 12s.4 3.3 1 4.7l3.1-2.4z"
      />
      <path
        fill="#34A853"
        d="M12 21.7c2.6 0 4.9-.9 6.5-2.3l-3-2.3c-.9.6-2 1-3.5 1-2.7 0-5-1.8-5.8-4.3l-3.1 2.4c1.6 3.2 4.9 5.5 8.9 5.5z"
      />
    </svg>
  );
}

interface AuthButtonProps {
  variant?: 'header' | 'sidebar';
}

export function AuthButton({ variant = 'header' }: AuthButtonProps) {
  const {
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
  } = useAuth();
  const { cloudSyncState, favourites, playlists, syncLibraryNow, showToast } = useLibrary();

  const [menuOpen, setMenuOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const onPointerDown = (e: MouseEvent | TouchEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('touchstart', onPointerDown, { passive: true });
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('touchstart', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [menuOpen]);

  useEffect(() => {
    if (authError) {
      showToast(authError);
      clearAuthError();
    }
  }, [authError, clearAuthError, showToast]);

  const handleSignIn = async () => {
    const signedIn = await signInWithGoogle();
    if (signedIn) {
      showToast(`Signed in as ${signedIn.displayName || signedIn.email || 'Listener'} · Cloud sync active`);
    }
  };

  const handleSignOut = async () => {
    setMenuOpen(false);
    await signOutUser();
    showToast('Signed out. Local cache remains on this device.');
  };

  const initials = (user?.displayName || user?.email || 'V')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('');

  if (!authReady) {
    return (
      <div
        className={
          variant === 'sidebar'
            ? 'h-11 rounded-xl bg-white/[0.04] border border-white/[0.06] animate-pulse'
            : 'h-8 w-8 sm:h-9 sm:w-24 rounded-full bg-white/[0.05] border border-white/[0.08] animate-pulse shrink-0'
        }
        aria-hidden="true"
      />
    );
  }

  if (!user) {
    if (variant === 'sidebar') {
      return (
        <div className="space-y-1.5">
          <button
            type="button"
            onClick={() => void handleSignIn()}
            disabled={signingIn}
            className="w-full h-11 px-3 rounded-xl bg-gradient-to-r from-[#1A132C] to-[#130E22] hover:from-[#241A3D] hover:to-[#19122D] border border-[#A78BFA]/30 hover:border-[#C4B5FD]/55 text-xs font-semibold text-[#F4F1FA] shadow-[0_0_20px_-10px_rgba(157,122,255,0.55)] inline-flex items-center justify-center gap-2.5 transition-all active:scale-[0.98] disabled:opacity-60"
          >
            {signingIn ? (
              <Loader2 className="w-4 h-4 text-[#C4B5FD] animate-spin shrink-0" />
            ) : (
              <GoogleMark className="w-4 h-4 shrink-0" />
            )}
            <span className="truncate">{signingIn ? 'Connecting...' : 'Sign in with Google'}</span>
          </button>
          {suggestRedirectFallback && !signingIn && (
            <div className="space-y-1">
              <button
                type="button"
                onClick={() => void signInWithGoogleRedirect()}
                className="w-full h-8 px-2.5 rounded-lg bg-[#9D7AFF]/15 hover:bg-[#9D7AFF]/25 border border-[#A78BFA]/35 text-[11px] font-medium text-[#E4DCFA] transition-colors"
              >
                Popup refreshed? Try Redirect Login
              </button>
              <button
                type="button"
                onClick={() => void resetAuthCache()}
                className="w-full h-7 px-2.5 rounded-lg bg-white/[0.04] hover:bg-white/[0.1] border border-white/[0.08] text-[10.5px] font-medium text-slate-300 transition-colors"
              >
                Reset Login Cache
              </button>
            </div>
          )}
        </div>
      );
    }

    return (
      <div className="relative shrink-0">
        <button
          type="button"
          onClick={() => void handleSignIn()}
          disabled={signingIn}
          title="Sign in with Google to save your playlists and favourites permanently"
          className="h-8 sm:h-9 px-2.5 sm:px-3.5 rounded-full bg-[#150F24]/95 hover:bg-[#201736] border border-[#A78BFA]/35 hover:border-[#C4B5FD]/60 shadow-[0_0_18px_-8px_rgba(157,122,255,0.6)] text-[11px] sm:text-xs font-semibold text-[#F4F1FA] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-all active:scale-95 disabled:opacity-60"
        >
          {signingIn ? (
            <Loader2 className="w-3.5 h-3.5 text-[#C4B5FD] animate-spin shrink-0" />
          ) : (
            <GoogleMark className="w-3.5 h-3.5 shrink-0" />
          )}
          <span className="hidden min-[380px]:inline">Sign in</span>
        </button>

        {suggestRedirectFallback && !signingIn && (
          <div className="absolute top-full mt-2 right-0 z-50 w-64 max-w-[calc(100vw-16px)] rounded-xl bg-[#140E24] border border-[#A78BFA]/40 shadow-[0_14px_36px_-10px_rgba(0,0,0,0.9)] p-3 space-y-2">
            <p className="text-[11px] leading-snug text-[#D8D0EB]">
              Phone refreshed during login? Try redirect login or reset stale login cache on this device.
            </p>
            {authErrorCode && (
              <p className="font-mono-tabular text-[10px] text-[#B8ABD8] truncate">
                Reason: {authErrorCode}
              </p>
            )}
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => void signInWithGoogleRedirect()}
                className="flex-1 h-8 px-2.5 rounded-lg bg-[#8B5CF6] hover:bg-[#9D7AFF] text-[11px] font-semibold text-white transition-colors"
              >
                Redirect Login
              </button>
              <button
                type="button"
                onClick={dismissRedirectFallback}
                className="h-8 px-2 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] text-[11px] text-slate-300"
              >
                Close
              </button>
            </div>
            <button
              type="button"
              onClick={() => void resetAuthCache()}
              className="w-full h-7 px-2.5 rounded-lg bg-white/[0.04] hover:bg-white/[0.1] border border-white/[0.08] text-[10.5px] font-medium text-slate-300 transition-colors"
            >
              Reset Login Cache &amp; Reload
            </button>
          </div>
        )}
      </div>
    );
  }

  // Signed in view
  const syncLabel =
    cloudSyncState === 'syncing'
      ? 'Syncing...'
      : cloudSyncState === 'error'
        ? 'Sync paused'
        : 'Synced to cloud';

  return (
    <div ref={containerRef} className="relative shrink-0">
      {variant === 'sidebar' ? (
        <button
          type="button"
          onClick={() => setMenuOpen((v) => !v)}
          className="w-full p-2 rounded-xl bg-[#150F24]/90 hover:bg-[#1E1633] border border-[#A78BFA]/25 hover:border-[#A78BFA]/45 flex items-center gap-2.5 text-left transition-all"
        >
          {user.photoURL ? (
            <img
              src={user.photoURL}
              alt={user.displayName || 'Account'}
              referrerPolicy="no-referrer"
              className="w-8 h-8 rounded-full object-cover ring-1 ring-[#A78BFA]/55 shrink-0"
            />
          ) : (
            <span className="w-8 h-8 rounded-full bg-gradient-to-tr from-[#7C5CE0] to-[#C084FC] text-white text-xs font-bold flex items-center justify-center shrink-0">
              {initials}
            </span>
          )}
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold text-white truncate">
              {user.displayName || 'VIBRA Listener'}
            </p>
            <p className="text-[10.5px] text-[#C4B5FD]/85 flex items-center gap-1 truncate">
              {cloudSyncState === 'syncing' ? (
                <Loader2 className="w-2.5 h-2.5 animate-spin shrink-0" />
              ) : cloudSyncState === 'error' ? (
                <CloudOff className="w-2.5 h-2.5 text-amber-300 shrink-0" />
              ) : (
                <Cloud className="w-2.5 h-2.5 text-emerald-300 shrink-0" />
              )}
              <span className="truncate">{syncLabel}</span>
            </p>
          </div>
        </button>
      ) : (
        <button
          type="button"
          onClick={() => setMenuOpen((v) => !v)}
          aria-label="Open account menu"
          aria-expanded={menuOpen}
          className="h-8 sm:h-9 pl-1 pr-1 sm:pr-3 rounded-full bg-[#150F24]/95 hover:bg-[#201736] border border-[#A78BFA]/35 hover:border-[#C4B5FD]/60 inline-flex items-center gap-2 transition-all active:scale-95"
        >
          {user.photoURL ? (
            <img
              src={user.photoURL}
              alt={user.displayName || 'Account'}
              referrerPolicy="no-referrer"
              className="w-6 h-6 sm:w-7 sm:h-7 rounded-full object-cover ring-1 ring-[#A78BFA]/60 shrink-0"
            />
          ) : (
            <span className="w-6 h-6 sm:w-7 sm:h-7 rounded-full bg-gradient-to-tr from-[#7C5CE0] to-[#C084FC] text-white text-[10.5px] font-bold flex items-center justify-center shrink-0">
              {initials}
            </span>
          )}
          <span className="hidden sm:inline text-xs font-medium text-[#F4F1FA] max-w-[96px] truncate">
            {(user.displayName || 'Account').split(' ')[0]}
          </span>
        </button>
      )}

      {menuOpen && (
        <div
          role="menu"
          className={`absolute z-50 w-64 max-w-[calc(100vw-16px)] rounded-2xl bg-[#120D1F] md:bg-[#120D1F]/96 md:backdrop-blur-xl border border-[#A78BFA]/28 shadow-[0_20px_48px_-10px_rgba(0,0,0,0.85)] p-3 space-y-2.5 ${
            variant === 'sidebar' ? 'bottom-full mb-2 left-0' : 'top-full mt-2 right-0'
          }`}
        >
          <div className="flex items-center gap-2.5 pb-2.5 border-b border-white/[0.08]">
            {user.photoURL ? (
              <img
                src={user.photoURL}
                alt={user.displayName || 'Account'}
                referrerPolicy="no-referrer"
                className="w-10 h-10 rounded-full object-cover ring-1 ring-[#A78BFA]/55 shrink-0"
              />
            ) : (
              <span className="w-10 h-10 rounded-full bg-gradient-to-tr from-[#7C5CE0] to-[#C084FC] text-white text-sm font-bold flex items-center justify-center shrink-0">
                {initials}
              </span>
            )}
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-white truncate">
                {user.displayName || 'VIBRA Listener'}
              </p>
              <p className="text-[11px] text-slate-400 truncate">{user.email}</p>
            </div>
          </div>

          <div className="flex items-center justify-between text-[11px] px-1">
            <span className="inline-flex items-center gap-1.5 text-slate-300">
              {cloudSyncState === 'syncing' ? (
                <Loader2 className="w-3.5 h-3.5 text-[#C4B5FD] animate-spin" />
              ) : cloudSyncState === 'error' ? (
                <CloudOff className="w-3.5 h-3.5 text-amber-300" />
              ) : (
                <Cloud className="w-3.5 h-3.5 text-emerald-300" />
              )}
              <span>{syncLabel}</span>
            </span>
            <span className="font-mono-tabular text-slate-400">
              {favourites.length} · {playlists.length} pl
            </span>
          </div>

          <div className="space-y-1 pt-0.5">
            <button
              type="button"
              onClick={() => {
                void syncLibraryNow();
                showToast('Syncing your library to cloud...');
              }}
              className="w-full h-9 px-3 rounded-xl bg-white/[0.04] hover:bg-[#9D7AFF]/15 border border-white/[0.06] text-xs font-medium text-slate-200 hover:text-white flex items-center gap-2 transition-colors"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 text-[#C4B5FD] ${
                  cloudSyncState === 'syncing' ? 'animate-spin' : ''
                }`}
              />
              <span>Backup &amp; sync now</span>
            </button>

            <button
              type="button"
              onClick={() => void handleSignOut()}
              className="w-full h-9 px-3 rounded-xl hover:bg-rose-500/12 text-xs font-medium text-slate-300 hover:text-rose-200 flex items-center gap-2 transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign out</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
