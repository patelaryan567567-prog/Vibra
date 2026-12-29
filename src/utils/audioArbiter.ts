/**
 * Global single-owner playback arbiter.
 * Guarantees that only ONE audio engine (online HTMLAudio, online YouTube IFrame,
 * or offline HTMLAudio) can actively produce sound at any moment.
 */

export type PlaybackOwner = 'online-audio' | 'online-yt' | 'offline';

type StopHandler = () => void;

const stopHandlers = new Map<PlaybackOwner, StopHandler>();
let activeOwner: PlaybackOwner | null = null;
let claimEpoch = 0;

export function registerPlaybackStopHandler(owner: PlaybackOwner, handler: StopHandler): () => void {
  stopHandlers.set(owner, handler);
  return () => {
    if (stopHandlers.get(owner) === handler) {
      stopHandlers.delete(owner);
    }
  };
}

/**
 * Claim exclusive playback ownership for `owner`.
 * Synchronously invokes the stop handler for every OTHER registered engine.
 * Returns a monotonic epoch token for optional staleness checks.
 */
export function claimPlaybackOwner(owner: PlaybackOwner): number {
  activeOwner = owner;
  claimEpoch += 1;
  stopHandlers.forEach((stop, otherOwner) => {
    if (otherOwner !== owner) {
      try {
        stop();
      } catch {
        // Ignore teardown errors from an inactive player engine.
      }
    }
  });
  return claimEpoch;
}

export function releasePlaybackOwner(owner: PlaybackOwner): void {
  if (activeOwner === owner) {
    activeOwner = null;
  }
}

export function getActivePlaybackOwner(): PlaybackOwner | null {
  return activeOwner;
}

export function getPlaybackEpoch(): number {
  return claimEpoch;
}
