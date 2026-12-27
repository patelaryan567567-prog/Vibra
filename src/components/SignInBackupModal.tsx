import React, { useEffect, useState } from 'react';
import { Cloud, ShieldCheck, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import {
  hasSeenOneTimeSignInPrompt,
  markOneTimeSignInPromptSeen,
  SIGNIN_PROMPT_EVENT,
  type SignInPromptDetail,
} from '../utils/signInPrompt';

export function SignInBackupModal() {
  const { user, authReady, signingIn, signInWithGoogle } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const [reason, setReason] = useState('your playlists and saved songs');

  useEffect(() => {
    const handlePrompt = (event: Event) => {
      if (!authReady || user) return;
      if (hasSeenOneTimeSignInPrompt()) return;

      const detail = (event as CustomEvent<SignInPromptDetail>).detail;
      if (detail?.reason) {
        setReason(detail.reason);
      }
      // Mark immediately so this popup never appears again on this device.
      markOneTimeSignInPromptSeen();
      setIsOpen(true);
    };

    window.addEventListener(SIGNIN_PROMPT_EVENT, handlePrompt);
    return () => window.removeEventListener(SIGNIN_PROMPT_EVENT, handlePrompt);
  }, [authReady, user]);

  useEffect(() => {
    if (user && isOpen) {
      setIsOpen(false);
    }
  }, [isOpen, user]);

  if (!isOpen || user) return null;

  const handleSignIn = async () => {
    try {
      await signInWithGoogle();
      setIsOpen(false);
    } catch {
      // AuthContext handles error messaging
    }
  };

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="vibra-backup-prompt-title"
    >
      <div
        className="absolute inset-0 bg-[#040208]/80 vibra-backdrop-in"
        onClick={() => setIsOpen(false)}
      />
      <div className="relative z-10 w-full max-w-sm rounded-2xl bg-[#110C1E] border border-[#A78BFA]/30 p-5 sm:p-6 shadow-[0_24px_60px_rgba(0,0,0,0.85)] vibra-backdrop-in">
        <button
          type="button"
          onClick={() => setIsOpen(false)}
          aria-label="Close popup"
          className="absolute top-3.5 right-3.5 w-8 h-8 rounded-lg flex items-center justify-center text-[#9E93BA] hover:text-white hover:bg-white/[0.08] transition-colors"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#7C5CE0] to-[#B07CFF] flex items-center justify-center mb-4 shadow-[0_8px_24px_-8px_rgba(157,122,255,0.8)]">
          <Cloud className="w-6 h-6 text-white" />
        </div>

        <h2
          id="vibra-backup-prompt-title"
          className="font-display text-lg font-bold text-white tracking-tight"
        >
          Keep your music safe
        </h2>

        <p className="text-xs sm:text-[13px] text-[#C8BEDE] leading-relaxed mt-2">
          Sign in with Google to back up {reason}. Without an account, saved playlists and library data are only stored in this browser and can be deleted if storage is cleared.
        </p>

        <div className="mt-3.5 flex items-start gap-2 rounded-xl bg-white/[0.04] border border-white/[0.07] px-3 py-2.5 text-[11.5px] text-[#B8AED0]">
          <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
          <span>Syncs automatically across your phone and PC whenever you sign in.</span>
        </div>

        <div className="mt-5 flex flex-col gap-2">
          <button
            type="button"
            disabled={signingIn}
            onClick={() => void handleSignIn()}
            className="w-full h-11 rounded-xl bg-white hover:bg-slate-100 disabled:opacity-60 text-[#0B0714] text-sm font-semibold inline-flex items-center justify-center gap-2.5 transition-colors"
          >
            <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="#4285F4"
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
              />
              <path
                fill="#34A853"
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
              />
              <path
                fill="#FBBC05"
                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
              />
              <path
                fill="#EA4335"
                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
              />
            </svg>
            <span>{signingIn ? 'Signing in...' : 'Sign in with Google'}</span>
          </button>

          <button
            type="button"
            onClick={() => setIsOpen(false)}
            className="w-full h-10 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] border border-white/[0.08] text-xs font-medium text-[#C8BEDE] hover:text-white transition-colors"
          >
            Not now
          </button>
        </div>
      </div>
    </div>
  );
}
