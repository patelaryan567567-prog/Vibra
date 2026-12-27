export const SIGNIN_PROMPT_SEEN_KEY = 'vibra_signin_prompt_seen_v1';
export const SIGNIN_PROMPT_EVENT = 'vibra:signin-prompt';

export interface SignInPromptDetail {
  reason: string;
}

export function hasSeenOneTimeSignInPrompt(): boolean {
  try {
    return localStorage.getItem(SIGNIN_PROMPT_SEEN_KEY) === '1';
  } catch {
    return true;
  }
}

export function markOneTimeSignInPromptSeen(): void {
  try {
    localStorage.setItem(SIGNIN_PROMPT_SEEN_KEY, '1');
  } catch {
    // ignore storage errors
  }
}

/**
 * Triggers the one-time Google sign-in backup popup when a signed-out user
 * performs a data-storage action (creating a playlist, saving favourites,
 * downloading a song, or saving a shared playlist).
 * Guaranteed to fire at most once per device/browser.
 */
export function requestOneTimeSignInPrompt(reason: string): void {
  if (typeof window === 'undefined') return;
  if (hasSeenOneTimeSignInPrompt()) return;
  window.dispatchEvent(
    new CustomEvent<SignInPromptDetail>(SIGNIN_PROMPT_EVENT, {
      detail: { reason },
    })
  );
}
