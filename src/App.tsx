import React, { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Compass,
  Edit3,
  HardDrive,
  Heart,
  Home,
  Library,
  ListMusic,
  Mic2,
  Plus,
  Search,
  Sparkles,
  Trash2,
  WifiOff,
  X,
} from 'lucide-react';
import { resolvePlaylistCover } from './constants/playlistCovers';
import { AppSplashIntro } from './components/AppSplashIntro';
import { AuthButton } from './components/AuthButton';
import { DownloadProgressTray } from './components/DownloadProgressTray';
import { ErrorBoundary } from './components/ErrorBoundary';
import { OfflinePersistentPlayer } from './components/OfflinePersistentPlayer';
import { PersistentPlayer } from './components/PersistentPlayer';
import { PWAInstallButton } from './components/PWAInstallButton';
import { VibraLogo } from './components/VibraLogo';
import { isJioKeypadDevice, JioKeypadShell } from './components/JioKeypadShell';
import { useAuth } from './context/AuthContext';
import { ConfirmProvider, useConfirm } from './context/ConfirmContext';
import { LibraryProvider, useLibrary } from './context/LibraryContext';
import {
  ArtistNavigationProvider,
  type SelectedArtistTarget,
} from './context/ArtistNavigationContext';
import { OfflineMusicProvider, useOfflineMusic } from './context/OfflineMusicContext';
import { OfflinePlayerProvider, useOfflinePlayer } from './context/OfflinePlayerContext';
import { PlayerProvider, usePlayer } from './context/PlayerContext';
import { HomePage } from './pages/HomePage';
import { SignInBackupModal } from './components/SignInBackupModal';
import {
  clearIncomingShareFromUrl,
  detectIncomingSharedPlaylist,
  fetchSharedPlaylist,
  type SharedPlaylistData,
} from './services/sharedPlaylists';
import type { LibrarySectionTab } from './pages/LibraryPage';
import type { NavTab, OfflineTrack, Playlist, Track } from './types/music';

const ExplorePage = lazy(() => import('./pages/ExplorePage').then((m) => ({ default: m.ExplorePage })));
const SearchPage = lazy(() => import('./pages/SearchPage').then((m) => ({ default: m.SearchPage })));
const LibraryPage = lazy(() => import('./pages/LibraryPage').then((m) => ({ default: m.LibraryPage })));
const FavouritesPage = lazy(() => import('./pages/FavouritesPage').then((m) => ({ default: m.FavouritesPage })));
const ArtistPage = lazy(() => import('./pages/ArtistPage').then((m) => ({ default: m.ArtistPage })));
const PlaylistModal = lazy(() => import('./components/PlaylistModal').then((m) => ({ default: m.PlaylistModal })));
const OfflinePlaylistModal = lazy(() =>
  import('./components/OfflinePlaylistModal').then((m) => ({ default: m.OfflinePlaylistModal }))
);
const SharePlaylistModal = lazy(() =>
  import('./components/SharePlaylistModal').then((m) => ({ default: m.SharePlaylistModal }))
);
const SharedPlaylistView = lazy(() =>
  import('./components/SharedPlaylistView').then((m) => ({ default: m.SharedPlaylistView }))
);

function PageRouteFallback() {
  return (
    <div className="space-y-5 py-2 animate-pulse" aria-hidden="true">
      <div className="h-8 w-48 rounded-xl bg-white/[0.06]" />
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {Array.from({ length: 8 }).map((_, idx) => (
          <div key={idx} className="rounded-xl bg-[#11131A] border border-white/[0.06] p-3">
            <div className="aspect-video w-full rounded-lg bg-white/[0.06] mb-3" />
            <div className="h-4 bg-white/[0.07] rounded w-4/5 mb-2" />
            <div className="h-3 bg-white/[0.05] rounded w-1/2" />
          </div>
        ))}
      </div>
    </div>
  );
}

interface NavSnapshot {
  tab: NavTab;
  artistName: string;
  expanded: boolean;
  mobileView: 'player' | 'queue' | 'related' | 'lyrics';
  queueOpen: boolean;
  playlistModal: boolean;
  offlineExpanded: boolean;
  offlineMobileView: 'player' | 'queue' | 'lyrics';
  offlineQueueOpen: boolean;
  offlinePlaylistModal: boolean;
}

interface VibraHistoryState extends NavSnapshot {
  vibraApp: true;
  depth: number;
}

function sameSnapshot(a: NavSnapshot, b: NavSnapshot): boolean {
  return (
    a.tab === b.tab &&
    a.artistName === b.artistName &&
    a.expanded === b.expanded &&
    a.mobileView === b.mobileView &&
    a.queueOpen === b.queueOpen &&
    a.playlistModal === b.playlistModal &&
    a.offlineExpanded === b.offlineExpanded &&
    a.offlineMobileView === b.offlineMobileView &&
    a.offlineQueueOpen === b.offlineQueueOpen &&
    a.offlinePlaylistModal === b.offlinePlaylistModal
  );
}

const NAV_ITEMS: Array<{
  id: NavTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  activeDesktop: string;
  activeIcon: string;
  activeMobile: string;
  mobileBar: string;
}> = [
  {
    id: 'home',
    label: 'Home',
    icon: Home,
    activeDesktop:
      'bg-[#9D7AFF]/14 text-white border border-[#A78BFA]/35 shadow-[0_0_20px_-10px_rgba(157,122,255,0.65)]',
    activeIcon: 'text-[#C4B5FD]',
    activeMobile: 'text-[#C4B5FD]',
    mobileBar: 'bg-gradient-to-r from-[#9D7AFF] to-[#F2B8A2] shadow-[0_2px_10px_rgba(157,122,255,0.7)]',
  },
  {
    id: 'explore',
    label: 'Explore',
    icon: Compass,
    activeDesktop:
      'bg-[#9D7AFF]/14 text-white border border-[#A78BFA]/35 shadow-[0_0_20px_-10px_rgba(157,122,255,0.65)]',
    activeIcon: 'text-[#C4B5FD]',
    activeMobile: 'text-[#C4B5FD]',
    mobileBar: 'bg-gradient-to-r from-[#9D7AFF] to-[#F2B8A2] shadow-[0_2px_10px_rgba(157,122,255,0.7)]',
  },
  {
    id: 'search',
    label: 'Search',
    icon: Search,
    activeDesktop:
      'bg-[#9D7AFF]/14 text-white border border-[#A78BFA]/35 shadow-[0_0_20px_-10px_rgba(157,122,255,0.65)]',
    activeIcon: 'text-[#C4B5FD]',
    activeMobile: 'text-[#C4B5FD]',
    mobileBar: 'bg-gradient-to-r from-[#9D7AFF] to-[#F2B8A2] shadow-[0_2px_10px_rgba(157,122,255,0.7)]',
  },
  {
    id: 'library',
    label: 'Library',
    icon: Library,
    activeDesktop:
      'bg-[#9D7AFF]/14 text-white border border-[#A78BFA]/35 shadow-[0_0_20px_-10px_rgba(157,122,255,0.65)]',
    activeIcon: 'text-[#C4B5FD]',
    activeMobile: 'text-[#C4B5FD]',
    mobileBar: 'bg-gradient-to-r from-[#9D7AFF] to-[#F2B8A2] shadow-[0_2px_10px_rgba(157,122,255,0.7)]',
  },
  {
    id: 'favourites',
    label: 'Favourites',
    icon: Heart,
    activeDesktop:
      'bg-[#9D7AFF]/14 text-white border border-[#A78BFA]/35 shadow-[0_0_20px_-10px_rgba(157,122,255,0.65)]',
    activeIcon: 'text-[#F2B8A2]',
    activeMobile: 'text-[#F2B8A2]',
    mobileBar: 'bg-gradient-to-r from-[#9D7AFF] to-[#F2B8A2] shadow-[0_2px_10px_rgba(157,122,255,0.7)]',
  },
];

function AcousticMenuButton({
  isOpen,
  onClick,
  ariaLabel,
  className = '',
}: {
  isOpen: boolean;
  onClick: () => void;
  ariaLabel: string;
  className?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={ariaLabel}
      aria-expanded={isOpen}
      title={isOpen ? 'Close menu' : 'Open menu'}
      className={`group relative w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-white/[0.045] hover:bg-[#9D7AFF]/18 border border-white/[0.09] hover:border-[#A78BFA]/50 flex items-center justify-center shrink-0 transition-all active:scale-95 ${
        isOpen ? 'bg-[#9D7AFF]/16 border-[#A78BFA]/45 shadow-[0_0_16px_-6px_rgba(157,122,255,0.8)]' : ''
      } ${className}`}
    >
      <span className="flex flex-col items-start justify-center gap-[3.5px] sm:gap-[4px] w-[15px] sm:w-[17px]" aria-hidden="true">
        <span
          className={`h-[2px] rounded-full bg-gradient-to-r from-[#C4B5FD] to-[#9D7AFF] transition-all duration-200 ${
            isOpen ? 'w-[15px] sm:w-[17px] translate-y-[5.5px] sm:translate-y-[6px] rotate-45' : 'w-[15px] sm:w-[17px] group-hover:w-[12px]'
          }`}
        />
        <span
          className={`h-[2px] rounded-full bg-gradient-to-r from-[#F2B8A2] to-[#C4B5FD] transition-all duration-200 ${
            isOpen ? 'w-0 opacity-0' : 'w-[10px] sm:w-[11px] group-hover:w-[15px] sm:group-hover:w-[17px]'
          }`}
        />
        <span
          className={`h-[2px] rounded-full bg-gradient-to-r from-[#9D7AFF] to-[#E4B4FF] transition-all duration-200 ${
            isOpen ? 'w-[15px] sm:w-[17px] -translate-y-[5.5px] sm:-translate-y-[6px] -rotate-45' : 'w-[12px] sm:w-[14px] group-hover:w-[9px]'
          }`}
        />
      </span>
    </button>
  );
}

function VibraShell() {
  const { user } = useAuth();
  const confirm = useConfirm();
  const { playlists, favourites, toast, renamePlaylist, deletePlaylist } = useLibrary();
  const {
    currentTrack,
    togglePlay,
    nextTrack,
    prevTrack,
    seekBy,
    toggleMute,
    isExpanded,
    setIsExpanded,
    mobilePlayerView,
    setMobilePlayerView,
    isQueueOpen,
    setIsQueueOpen,
  } = usePlayer();

  const { isOnline, offlineTracks } = useOfflineMusic();
  const {
    currentTrack: offlineTrack,
    togglePlay: toggleOfflinePlay,
    nextTrack: nextOfflineTrack,
    prevTrack: prevOfflineTrack,
    seekBy: seekOfflineBy,
    toggleMute: toggleOfflineMute,
    isExpanded: isOfflineExpanded,
    setIsExpanded: setIsOfflineExpanded,
    mobilePlayerView: offlineMobileView,
    setMobilePlayerView: setOfflineMobileView,
    isQueueOpen: isOfflineQueueOpen,
    setIsQueueOpen: setIsOfflineQueueOpen,
  } = useOfflinePlayer();

  const [activeTab, setActiveTab] = useState<NavTab>('home');
  const [previousNonArtistTab, setPreviousNonArtistTab] = useState<NavTab>('home');
  const [selectedArtist, setSelectedArtist] = useState<SelectedArtistTarget | null>(null);
  const [requestedLibrarySection, setRequestedLibrarySection] = useState<LibrarySectionTab | null>(null);
  const [requestedPlaylistId, setRequestedPlaylistId] = useState<string | null>(null);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [headerSearch, setHeaderSearch] = useState('');
  const [pendingSearchQuery, setPendingSearchQuery] = useState<string | undefined>(undefined);
  const [playlistModalTrack, setPlaylistModalTrack] = useState<Track | null>(null);
  const [offlinePlaylistModalTrack, setOfflinePlaylistModalTrack] = useState<OfflineTrack | null>(null);
  const [shareModalPlaylist, setShareModalPlaylist] = useState<Playlist | null>(null);
  const [sharedPlaylistActive, setSharedPlaylistActive] = useState(false);
  const [sharedPlaylistData, setSharedPlaylistData] = useState<SharedPlaylistData | null>(null);
  const [sharedPlaylistLoading, setSharedPlaylistLoading] = useState(false);
  const [sharedPlaylistError, setSharedPlaylistError] = useState<string | null>(null);
  const [splashTriggerCount, setSplashTriggerCount] = useState<number>(0);
  const headerSearchInputRef = useRef<HTMLInputElement | null>(null);

  // Detect incoming shared playlist links (?share=<id> or #sp=<encoded>)
  useEffect(() => {
    const incoming = detectIncomingSharedPlaylist();
    if (!incoming) return;

    setSharedPlaylistActive(true);
    setSharedPlaylistError(null);

    if (incoming.kind === 'link') {
      setSharedPlaylistData(incoming.data);
      setSharedPlaylistLoading(false);
      return;
    }

    let cancelled = false;
    setSharedPlaylistLoading(true);
    fetchSharedPlaylist(incoming.shareId)
      .then((found) => {
        if (cancelled) return;
        if (!found) {
          setSharedPlaylistError('This shared playlist link was not found or has been removed.');
        } else {
          setSharedPlaylistData(found);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setSharedPlaylistError('Could not load this shared playlist right now. Please try again.');
        }
      })
      .finally(() => {
        if (!cancelled) setSharedPlaylistLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const closeSharedPlaylist = useCallback(() => {
    setSharedPlaylistActive(false);
    setSharedPlaylistData(null);
    setSharedPlaylistError(null);
    setSharedPlaylistLoading(false);
    clearIncomingShareFromUrl();
  }, []);

  const navigateToTab = useCallback(
    (next: NavTab) => {
      if (sharedPlaylistActive) {
        closeSharedPlaylist();
      }
      setActiveTab(next);
    },
    [closeSharedPlaylist, sharedPlaylistActive]
  );

  const effectiveExpanded = Boolean(isExpanded && currentTrack);
  const effectiveOfflineExpanded = Boolean(isOfflineExpanded && offlineTrack);
  const activeArtistName = activeTab === 'artist' ? selectedArtist?.name || '' : '';
  const currentSnapshot: NavSnapshot = {
    tab: activeTab,
    artistName: activeArtistName,
    expanded: effectiveExpanded,
    mobileView: effectiveExpanded ? mobilePlayerView : 'player',
    queueOpen: isQueueOpen,
    playlistModal: Boolean(playlistModalTrack),
    offlineExpanded: effectiveOfflineExpanded,
    offlineMobileView: effectiveOfflineExpanded ? offlineMobileView : 'player',
    offlineQueueOpen: isOfflineQueueOpen,
    offlinePlaylistModal: Boolean(offlinePlaylistModalTrack),
  };

  const currentSnapshotRef = useRef<NavSnapshot>(currentSnapshot);
  currentSnapshotRef.current = currentSnapshot;

  const historyStackRef = useRef<NavSnapshot[]>([currentSnapshot]);
  const historyCursorRef = useRef<number>(0);
  const isApplyingPopRef = useRef<boolean>(false);
  const historyInitializedRef = useRef<boolean>(false);

  // Sync mobile hardware Back button & browser history across tabs, both players, queues, and modals
  useEffect(() => {
    const initialState: VibraHistoryState = {
      vibraApp: true,
      depth: 0,
      ...currentSnapshotRef.current,
    };
    window.history.replaceState(initialState, '');
    historyStackRef.current = [currentSnapshotRef.current];
    historyCursorRef.current = 0;
    historyInitializedRef.current = true;

    const handlePopState = (event: PopStateEvent) => {
      const state = event.state as Partial<VibraHistoryState> | null;
      const targetDepth =
        state && state.vibraApp && typeof state.depth === 'number'
          ? Math.max(0, state.depth)
          : 0;

      const targetSnap: NavSnapshot =
        state && state.vibraApp && state.tab
          ? {
              tab: state.tab,
              artistName: typeof state.artistName === 'string' ? state.artistName : '',
              expanded: Boolean(state.expanded),
              mobileView: state.mobileView || 'player',
              queueOpen: Boolean(state.queueOpen),
              playlistModal: Boolean(state.playlistModal),
              offlineExpanded: Boolean(state.offlineExpanded),
              offlineMobileView: state.offlineMobileView || 'player',
              offlineQueueOpen: Boolean(state.offlineQueueOpen),
              offlinePlaylistModal: Boolean(state.offlinePlaylistModal),
            }
          : historyStackRef.current[targetDepth] ?? {
              tab: 'home',
              artistName: '',
              expanded: false,
              mobileView: 'player',
              queueOpen: false,
              playlistModal: false,
              offlineExpanded: false,
              offlineMobileView: 'player',
              offlineQueueOpen: false,
              offlinePlaylistModal: false,
            };

      historyCursorRef.current = targetDepth;
      if (!historyStackRef.current[targetDepth]) {
        historyStackRef.current[targetDepth] = targetSnap;
      }

      if (sameSnapshot(currentSnapshotRef.current, targetSnap)) {
        return;
      }

      isApplyingPopRef.current = true;
      if (!targetSnap.playlistModal) {
        setPlaylistModalTrack(null);
      }
      if (!targetSnap.offlinePlaylistModal) {
        setOfflinePlaylistModalTrack(null);
      }
      if (targetSnap.tab === 'artist' && targetSnap.artistName) {
        setSelectedArtist((prev) =>
          prev && prev.name === targetSnap.artistName ? prev : { name: targetSnap.artistName }
        );
      }
      setIsQueueOpen(targetSnap.queueOpen);
      setIsExpanded(targetSnap.expanded);
      setMobilePlayerView(targetSnap.mobileView);
      setIsOfflineQueueOpen(targetSnap.offlineQueueOpen);
      setIsOfflineExpanded(targetSnap.offlineExpanded);
      setOfflineMobileView(targetSnap.offlineMobileView);
      setActiveTab(targetSnap.tab);
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [
    setIsExpanded,
    setIsQueueOpen,
    setMobilePlayerView,
    setIsOfflineExpanded,
    setIsOfflineQueueOpen,
    setOfflineMobileView,
  ]);

  useEffect(() => {
    if (!historyInitializedRef.current) return;
    if (isApplyingPopRef.current) {
      isApplyingPopRef.current = false;
      return;
    }

    const stack = historyStackRef.current;
    const cursor = historyCursorRef.current;
    const prev = stack[cursor];
    const curr = currentSnapshot;

    if (prev && sameSnapshot(prev, curr)) {
      return;
    }

    const overlayClosedOnSameTab =
      prev &&
      prev.tab === curr.tab &&
      ((prev.playlistModal && !curr.playlistModal) ||
        (prev.offlinePlaylistModal && !curr.offlinePlaylistModal) ||
        (prev.queueOpen && !curr.queueOpen) ||
        (prev.offlineQueueOpen && !curr.offlineQueueOpen) ||
        (prev.expanded && !curr.expanded) ||
        (prev.offlineExpanded && !curr.offlineExpanded) ||
        (prev.expanded && curr.expanded && prev.mobileView !== 'player' && curr.mobileView === 'player') ||
        (prev.offlineExpanded &&
          curr.offlineExpanded &&
          prev.offlineMobileView !== 'player' &&
          curr.offlineMobileView === 'player'));

    if (overlayClosedOnSameTab) {
      for (let i = cursor - 1; i >= 0; i--) {
        if (sameSnapshot(stack[i], curr)) {
          const delta = i - cursor;
          historyCursorRef.current = i;
          historyStackRef.current = stack.slice(0, i + 1);
          window.history.go(delta);
          return;
        }
      }
    }

    const nextStack = stack.slice(0, cursor + 1);
    nextStack.push(curr);
    const nextDepth = nextStack.length - 1;
    historyStackRef.current = nextStack;
    historyCursorRef.current = nextDepth;

    const nextState: VibraHistoryState = {
      vibraApp: true,
      depth: nextDepth,
      ...curr,
    };
    window.history.pushState(nextState, '');
  }, [
    activeTab,
    activeArtistName,
    effectiveExpanded,
    mobilePlayerView,
    isQueueOpen,
    playlistModalTrack,
    effectiveOfflineExpanded,
    offlineMobileView,
    isOfflineQueueOpen,
    offlinePlaylistModalTrack,
  ]);

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
  }, [activeTab, activeArtistName]);

  // PC & Tablet Hardware Keyboard Shortcuts (Space, Arrows, M, F, /, Escape)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const tagName = target?.tagName?.toLowerCase();
      const isEditable =
        tagName === 'input' ||
        tagName === 'textarea' ||
        tagName === 'select' ||
        Boolean(target?.isContentEditable);

      if (e.key === 'Escape') {
        if (shareModalPlaylist) {
          setShareModalPlaylist(null);
          return;
        }
        if (isMobileMenuOpen) {
          setIsMobileMenuOpen(false);
          return;
        }
        if (offlinePlaylistModalTrack) {
          setOfflinePlaylistModalTrack(null);
          return;
        }
        if (playlistModalTrack) {
          setPlaylistModalTrack(null);
          return;
        }
        if (isOfflineQueueOpen) {
          setIsOfflineQueueOpen(false);
          return;
        }
        if (isQueueOpen) {
          setIsQueueOpen(false);
          return;
        }
        if (isOfflineExpanded) {
          setIsOfflineExpanded(false);
          return;
        }
        if (isExpanded) {
          setIsExpanded(false);
          return;
        }
      }

      if (isEditable || e.metaKey || e.ctrlKey || e.altKey) return;

      if (e.key === '/') {
        e.preventDefault();
        if (window.innerWidth >= 768 && headerSearchInputRef.current) {
          headerSearchInputRef.current.focus();
        } else {
          setActiveTab('search');
        }
        return;
      }

      if (offlineTrack && !currentTrack) {
        if (e.code === 'Space') {
          e.preventDefault();
          toggleOfflinePlay();
        } else if (e.key === 'ArrowRight' && e.shiftKey) {
          e.preventDefault();
          nextOfflineTrack();
        } else if (e.key === 'ArrowLeft' && e.shiftKey) {
          e.preventDefault();
          prevOfflineTrack();
        } else if (e.key === 'ArrowRight') {
          e.preventDefault();
          seekOfflineBy(5);
        } else if (e.key === 'ArrowLeft') {
          e.preventDefault();
          seekOfflineBy(-5);
        } else if (e.key.toLowerCase() === 'm') {
          e.preventDefault();
          toggleOfflineMute();
        } else if (e.key.toLowerCase() === 'f') {
          e.preventDefault();
          setIsOfflineExpanded(!isOfflineExpanded);
        }
        return;
      }

      if (!currentTrack) return;

      if (e.code === 'Space') {
        e.preventDefault();
        togglePlay();
      } else if (e.key === 'ArrowRight' && e.shiftKey) {
        e.preventDefault();
        nextTrack();
      } else if (e.key === 'ArrowLeft' && e.shiftKey) {
        e.preventDefault();
        prevTrack();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        seekBy(5);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        seekBy(-5);
      } else if (e.key.toLowerCase() === 'm') {
        e.preventDefault();
        toggleMute();
      } else if (e.key.toLowerCase() === 'f') {
        e.preventDefault();
        setIsExpanded(!isExpanded);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    currentTrack,
    isExpanded,
    isQueueOpen,
    nextTrack,
    playlistModalTrack,
    prevTrack,
    seekBy,
    setIsExpanded,
    setIsQueueOpen,
    toggleMute,
    togglePlay,
    offlineTrack,
    isOfflineExpanded,
    isOfflineQueueOpen,
    isMobileMenuOpen,
    offlinePlaylistModalTrack,
    shareModalPlaylist,
    toggleOfflinePlay,
    nextOfflineTrack,
    prevOfflineTrack,
    seekOfflineBy,
    toggleOfflineMute,
    setIsOfflineExpanded,
    setIsOfflineQueueOpen,
  ]);

  const runSearchQuery = (query: string) => {
    setPendingSearchQuery(query);
    navigateToTab('search');
  };

  const handleHeaderSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!headerSearch.trim()) {
      navigateToTab('search');
      return;
    }
    runSearchQuery(headerSearch.trim());
    setHeaderSearch('');
  };

  const openArtistPage = useCallback(
    (artistName: string, seedTrack?: Track) => {
      const clean = artistName.trim();
      if (!clean) return;
      if (activeTab !== 'artist') {
        setPreviousNonArtistTab(activeTab);
      }
      if (sharedPlaylistActive) {
        closeSharedPlaylist();
      }
      setSelectedArtist({ name: clean, seedTrack });
      setActiveTab('artist');
      setIsExpanded(false);
      setIsOfflineExpanded(false);
      setIsQueueOpen(false);
      setIsOfflineQueueOpen(false);
    },
    [activeTab, closeSharedPlaylist, setIsExpanded, setIsOfflineExpanded, setIsOfflineQueueOpen, setIsQueueOpen, sharedPlaylistActive]
  );

  const closeArtistPage = useCallback(() => {
    navigateToTab(previousNonArtistTab || 'home');
  }, [navigateToTab, previousNonArtistTab]);

  const artistNavValue = useMemo(
    () => ({
      selectedArtist,
      openArtistPage,
      closeArtistPage,
    }),
    [selectedArtist, openArtistPage, closeArtistPage]
  );

  const handleBrandLogoClick = () => {
    if (sharedPlaylistActive) {
      closeSharedPlaylist();
      setActiveTab('home');
      return;
    }
    if (activeTab === 'home') {
      setSplashTriggerCount((c) => c + 1);
    } else {
      navigateToTab('home');
    }
  };

  const handleOpenPlaylistFromMenu = (playlistId: string) => {
    setRequestedLibrarySection('playlists');
    setRequestedPlaylistId(playlistId);
    navigateToTab('library');
    setIsMobileMenuOpen(false);
  };

  const [editingMenuPlaylistId, setEditingMenuPlaylistId] = useState<string | null>(null);
  const [editingMenuPlaylistName, setEditingMenuPlaylistName] = useState('');

  const handleOpenPlaylistsManager = () => {
    setRequestedLibrarySection('playlists');
    navigateToTab('library');
    setIsMobileMenuOpen(false);
  };

  const handleStartMenuPlaylistRename = (e: React.MouseEvent, playlist: Playlist) => {
    e.stopPropagation();
    setEditingMenuPlaylistId(playlist.id);
    setEditingMenuPlaylistName(playlist.name);
  };

  const handleCancelMenuPlaylistRename = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    setEditingMenuPlaylistId(null);
    setEditingMenuPlaylistName('');
  };

  const handleSaveMenuPlaylistRename = (e: React.FormEvent, playlistId: string) => {
    e.preventDefault();
    e.stopPropagation();
    const trimmed = editingMenuPlaylistName.trim();
    if (!trimmed) return;
    renamePlaylist(playlistId, trimmed);
    setEditingMenuPlaylistId(null);
    setEditingMenuPlaylistName('');
  };

  const handleDeleteMenuPlaylist = async (e: React.MouseEvent, playlist: Playlist) => {
    e.stopPropagation();
    const ok = await confirm({
      title: 'Delete Playlist?',
      message: `Are you sure you want to delete "${playlist.name}"? This action cannot be undone.`,
      confirmText: 'Delete Playlist',
    });
    if (!ok) return;
    deletePlaylist(playlist.id);
    if (editingMenuPlaylistId === playlist.id) {
      setEditingMenuPlaylistId(null);
      setEditingMenuPlaylistName('');
    }
    if (requestedPlaylistId === playlist.id) {
      setRequestedPlaylistId(null);
    }
  };

  return (
    <ArtistNavigationProvider value={artistNavValue}>
    <div
      data-sidebar-collapsed={isSidebarCollapsed ? 'true' : 'false'}
      className="vibra-shell min-h-screen w-full max-w-full overflow-x-clip bg-transparent text-[#F4F5F8] flex"
    >
      {/* Aesthetic App Opening Splash Animation */}
      <AppSplashIntro forceTriggerCount={splashTriggerCount} />

      {/* Tablet Navigation Rail (md: 768px–1023px) & Laptop/Desktop Studio Sidebar (lg: 1024px+) */}
      <aside
        className={`hidden md:flex md:flex-col md:w-[76px] lg:w-60 xl:w-64 md:fixed md:inset-y-0 md:left-0 bg-[#080510]/96 backdrop-blur-xl border-r border-white/[0.06] z-30 transition-transform duration-250 ease-out ${
          isSidebarCollapsed ? 'md:-translate-x-full md:pointer-events-none' : 'md:translate-x-0'
        }`}
      >
        <div className="h-14 lg:h-16 px-2 lg:px-4 flex items-center justify-center lg:justify-between gap-2 border-b border-white/[0.05] shrink-0">
          <button
            type="button"
            onClick={handleBrandLogoClick}
            title="VIBRA — Click on Home to replay intro animation"
            className="flex items-center gap-2.5 hover:opacity-90 transition-opacity min-w-0"
            aria-label="Go to Home"
          >
            <VibraLogo size="md" />
            <span className="hidden lg:inline font-display font-bold text-[16px] tracking-[0.2em] whitespace-nowrap text-gradient-vibe">
              VIBRA
            </span>
          </button>
          <AcousticMenuButton
            isOpen={!isSidebarCollapsed}
            onClick={() => setIsSidebarCollapsed(true)}
            ariaLabel="Collapse menu sidebar"
            className="hidden lg:flex"
          />
        </div>

        <nav className="p-2 lg:px-3.5 lg:py-4 space-y-1.5 shrink-0" aria-label="Primary navigation">
          {NAV_ITEMS.filter((item) => item.id === 'home' || item.id === 'explore' || item.id === 'search').map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => navigateToTab(item.id)}
                title={item.label}
                className={`relative w-full py-2 lg:py-0 lg:h-11 px-1.5 lg:px-3.5 rounded-2xl flex flex-col lg:flex-row items-center justify-center lg:justify-start gap-1 lg:gap-3.5 text-xs lg:text-[14px] font-medium transition-all whitespace-nowrap ${
                  active
                    ? 'bg-gradient-to-r from-[#2D184E]/80 via-[#1E1235]/85 to-[#140D24]/70 border border-[#C084FC]/45 text-white shadow-[0_0_24px_-10px_rgba(192,132,252,0.85),inset_0_1px_0_rgba(255,255,255,0.09)]'
                    : 'border border-transparent text-[#A59BC0] hover:text-white hover:bg-white/[0.04]'
                }`}
              >
                <Icon className={`w-[18px] h-[18px] shrink-0 ${active ? 'text-[#E879F9] drop-shadow-[0_0_8px_rgba(232,121,249,0.65)]' : ''}`} />
                <span className="text-[10px] lg:text-[14px]">{item.label}</span>
              </button>
            );
          })}

          {/* Compact tablet-only icons for Library, Favourites & Singers */}
          <div className="lg:hidden space-y-1 pt-2 border-t border-white/[0.06]">
            {NAV_ITEMS.filter((item) => item.id === 'library' || item.id === 'favourites').map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigateToTab(item.id)}
                  title={item.label}
                  className={`w-full py-2 px-1.5 rounded-2xl flex flex-col items-center justify-center gap-1 text-[10px] font-medium transition-all ${
                    active
                      ? 'bg-[#2D184E]/80 border border-[#C084FC]/45 text-white'
                      : 'border border-transparent text-[#A59BC0] hover:text-white hover:bg-white/[0.04]'
                  }`}
                >
                  <Icon className={`w-[18px] h-[18px] shrink-0 ${active ? 'text-[#E879F9]' : ''}`} />
                  <span>{item.label}</span>
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => openArtistPage(selectedArtist?.name || 'Arijit Singh')}
              title="Singers"
              className={`w-full py-2 px-1.5 rounded-2xl flex flex-col items-center justify-center gap-1 text-[10px] font-medium transition-all ${
                activeTab === 'artist'
                  ? 'bg-[#2D184E]/80 border border-[#C084FC]/45 text-white'
                  : 'border border-transparent text-[#A59BC0] hover:text-white hover:bg-white/[0.04]'
              }`}
            >
              <Mic2 className={`w-[18px] h-[18px] shrink-0 ${activeTab === 'artist' ? 'text-[#E879F9]' : ''}`} />
              <span>Singers</span>
            </button>
          </div>
        </nav>

        {/* Desktop Sidebar "Your Library" Section with Glowing Square Tiles & Playlist Covers (lg: 1024px+) */}
        <div className="hidden lg:flex lg:flex-col px-3.5 pt-3.5 border-t border-white/[0.06] flex-1 min-h-0 overflow-hidden">
          <div className="flex items-center justify-between px-1.5 mb-2.5 shrink-0">
            <span className="text-[12px] font-semibold tracking-[0.02em] text-[#D8D0EB]">
              Your Library
            </span>
            <button
              type="button"
              onClick={handleOpenPlaylistsManager}
              title="Create new playlist"
              className="px-2 py-1 rounded-lg hover:bg-white/[0.06] text-[12px] font-medium text-[#C4B5FD] hover:text-white inline-flex items-center gap-1 transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>New</span>
            </button>
          </div>

          <div className="flex-1 min-h-0 overflow-y-auto no-scrollbar pb-3 space-y-1.5">
            {/* Pinned Liked Songs Tile */}
            <button
              type="button"
              onClick={() => navigateToTab('favourites')}
              className={`w-full p-2 rounded-2xl flex items-center gap-3 text-left transition-all border ${
                activeTab === 'favourites'
                  ? 'bg-gradient-to-r from-[#2D184E]/75 to-[#160F28]/60 border-[#C084FC]/40 text-white shadow-[0_0_20px_-10px_rgba(192,132,252,0.7)]'
                  : 'border-transparent hover:bg-white/[0.045] text-[#EFEAF8]'
              }`}
            >
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#6D28D9] via-[#7E22CE] to-[#A855F7] shadow-[0_0_18px_-4px_rgba(168,85,247,0.75)] flex items-center justify-center shrink-0">
                <Heart className="w-[18px] h-[18px] text-[#F5E1FF]" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-[13px] font-semibold truncate leading-tight">Liked Songs</p>
                <p className="text-[11px] text-[#9A8FB6] font-mono-tabular leading-tight mt-0.5">
                  {favourites.length} {favourites.length === 1 ? 'track' : 'tracks'}
                </p>
              </div>
            </button>

            {/* Pinned My Music / Library Tile */}
            <button
              type="button"
              onClick={() => {
                setRequestedLibrarySection('mymusic');
                navigateToTab('library');
              }}
              className={`w-full p-2 rounded-2xl flex items-center gap-3 text-left transition-all border ${
                activeTab === 'library' && requestedLibrarySection !== 'playlists'
                  ? 'bg-gradient-to-r from-[#1A2932]/75 to-[#111924]/60 border-[#6EE7B7]/35 text-white'
                  : 'border-transparent hover:bg-white/[0.045] text-[#EFEAF8]'
              }`}
            >
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#0F766E]/90 via-[#1E3A5F] to-[#312E81] shadow-[0_0_16px_-5px_rgba(52,211,153,0.45)] flex items-center justify-center shrink-0">
                <Library className="w-[18px] h-[18px] text-[#CCFBF1]" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-[13px] font-semibold truncate leading-tight">My Library</p>
                <p className="text-[11px] text-[#9A8FB6] font-mono-tabular leading-tight mt-0.5">
                  {offlineTracks.length} {offlineTracks.length === 1 ? 'offline song' : 'offline songs'}
                </p>
              </div>
            </button>

            {/* Pinned Singers Tile */}
            <button
              type="button"
              onClick={() => openArtistPage(selectedArtist?.name || 'Arijit Singh')}
              className={`w-full p-2 rounded-2xl flex items-center gap-3 text-left transition-all border ${
                activeTab === 'artist'
                  ? 'bg-gradient-to-r from-[#3B1B4A]/75 to-[#1A102B]/60 border-[#F2B8A2]/40 text-white'
                  : 'border-transparent hover:bg-white/[0.045] text-[#EFEAF8]'
              }`}
            >
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#9D4EDD]/85 via-[#C084FC]/70 to-[#F2B8A2]/80 shadow-[0_0_16px_-5px_rgba(242,184,162,0.45)] flex items-center justify-center shrink-0">
                <Mic2 className="w-[18px] h-[18px] text-white" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-[13px] font-semibold truncate leading-tight">Singers</p>
                <p className="text-[11px] text-[#9A8FB6] leading-tight mt-0.5">
                  Artist collections
                </p>
              </div>
            </button>

            {/* Divider before custom playlists */}
            {playlists.length > 0 && (
              <div className="pt-2.5 pb-1 px-1.5">
                <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#7E7499]">
                  Playlists
                </span>
              </div>
            )}

            {playlists.length === 0 ? (
              <div className="mx-1 mt-2 rounded-xl bg-white/[0.025] border border-white/[0.05] p-3 flex items-center justify-between gap-2">
                <p className="text-[11px] text-[#8E84A8] leading-snug">
                  {user ? 'No playlists yet' : 'Sign in to sync'}
                </p>
                <button
                  type="button"
                  onClick={handleOpenPlaylistsManager}
                  className="text-[11px] font-semibold text-[#C4B5FD] hover:text-white shrink-0 transition-colors"
                >
                  Create
                </button>
              </div>
            ) : (
              playlists.map((pl) => {
                const coverSrc = resolvePlaylistCover(pl);
                const isSelected = activeTab === 'library' && requestedPlaylistId === pl.id;
                const isEditing = editingMenuPlaylistId === pl.id;
                if (isEditing) {
                  return (
                    <form
                      key={pl.id}
                      onSubmit={(e) => handleSaveMenuPlaylistRename(e, pl.id)}
                      onClick={(e) => e.stopPropagation()}
                      className="w-full p-2 rounded-2xl flex items-center gap-1.5 bg-[#1B1230] border border-[#C084FC]/50"
                    >
                      <input
                        type="text"
                        autoFocus
                        value={editingMenuPlaylistName}
                        onChange={(e) => setEditingMenuPlaylistName(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Escape') {
                            e.stopPropagation();
                            handleCancelMenuPlaylistRename();
                          }
                        }}
                        maxLength={60}
                        aria-label="Edit playlist name"
                        className="flex-1 min-w-0 bg-black/30 border border-white/[0.12] focus:border-[#C084FC] rounded-lg px-2 py-1 text-[12px] text-white outline-none"
                      />
                      <button
                        type="submit"
                        disabled={!editingMenuPlaylistName.trim()}
                        title="Save name"
                        aria-label="Save playlist name"
                        className="w-7 h-7 rounded-lg bg-[#7E22CE] hover:bg-[#9333EA] disabled:opacity-40 flex items-center justify-center text-white shrink-0 transition-colors"
                      >
                        <Check className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={handleCancelMenuPlaylistRename}
                        title="Cancel"
                        aria-label="Cancel rename"
                        className="w-7 h-7 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] flex items-center justify-center text-[#BEB4D6] hover:text-white shrink-0 transition-colors"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </form>
                  );
                }
                return (
                  <div
                    key={pl.id}
                    className={`group w-full p-2 rounded-2xl flex items-center gap-2 transition-all border ${
                      isSelected
                        ? 'bg-gradient-to-r from-[#2D184E]/75 to-[#160F28]/60 border-[#C084FC]/40 text-white'
                        : 'border-transparent text-[#DDD5EC] hover:text-white hover:bg-white/[0.045]'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => handleOpenPlaylistFromMenu(pl.id)}
                      className="flex-1 min-w-0 flex items-center gap-2.5 text-left"
                    >
                      <div className="w-10 h-10 rounded-xl bg-[#1A132D] border border-white/[0.08] overflow-hidden shrink-0 flex items-center justify-center text-[#C4B5FD]">
                        {coverSrc ? (
                          <img
                            src={coverSrc}
                            alt={pl.name}
                            referrerPolicy="no-referrer"
                            decoding="async"
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <ListMusic className="w-4.5 h-4.5" />
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-[13px] font-medium truncate leading-tight">{pl.name}</p>
                        <p className="text-[11px] text-[#9A8FB6] font-mono-tabular leading-tight mt-0.5">
                          {pl.tracks.length} {pl.tracks.length === 1 ? 'track' : 'tracks'}
                        </p>
                      </div>
                    </button>
                    <div
                      className={`items-center gap-0.5 shrink-0 ${
                        isSelected ? 'flex' : 'hidden group-hover:flex group-focus-within:flex'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={(e) => handleStartMenuPlaylistRename(e, pl)}
                        title="Rename playlist"
                        aria-label={`Rename ${pl.name}`}
                        className="w-6.5 h-6.5 rounded-lg hover:bg-white/[0.12] flex items-center justify-center text-[#A99FC4] hover:text-white transition-colors"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => void handleDeleteMenuPlaylist(e, pl)}
                        title="Delete playlist"
                        aria-label={`Delete ${pl.name}`}
                        className="w-6.5 h-6.5 rounded-lg hover:bg-red-500/20 flex items-center justify-center text-[#A99FC4] hover:text-red-300 transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Desktop Sidebar Google Account / Cloud Sync Footer — pinned cleanly to the bottom */}
        <div className="hidden lg:block p-3 border-t border-white/[0.06] bg-[#080510] mt-auto shrink-0">
          <AuthButton variant="sidebar" />
        </div>
      </aside>

      {/* Mobile Slide-In Full Menu Drawer (< 768px) */}
      {isMobileMenuOpen && (
        <div
          className="md:hidden fixed inset-0 z-50 flex"
          role="dialog"
          aria-modal="true"
          aria-label="Navigation menu"
        >
          <div
            className="absolute inset-0 bg-[#040208]/78 vibra-backdrop-in"
            onClick={() => setIsMobileMenuOpen(false)}
          />
          <aside className="relative z-10 w-[82vw] max-w-[308px] h-full bg-[#090612] border-r border-white/[0.08] flex flex-col pt-safe shadow-[18px_0_48px_rgba(0,0,0,0.85)] vibra-drawer-in">
            <div className="h-14 px-4 flex items-center justify-between border-b border-white/[0.06] shrink-0">
              <button
                type="button"
                onClick={() => {
                  setIsMobileMenuOpen(false);
                  handleBrandLogoClick();
                }}
                className="flex items-center gap-2.5"
              >
                <VibraLogo size="sm" />
                <span className="font-display font-bold text-[15px] tracking-[0.18em] text-gradient-vibe">
                  VIBRA
                </span>
              </button>
              <button
                type="button"
                onClick={() => setIsMobileMenuOpen(false)}
                aria-label="Close menu"
                className="w-9 h-9 rounded-xl bg-white/[0.04] hover:bg-white/[0.09] flex items-center justify-center text-[#BEB4D6] hover:text-white"
              >
                <X className="w-4.5 h-4.5" />
              </button>
            </div>

            {/* Primary Nav Pills */}
            <div className="p-3 space-y-1 shrink-0">
              {NAV_ITEMS.filter((i) => i.id === 'home' || i.id === 'explore' || i.id === 'search').map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      navigateToTab(item.id);
                      setIsMobileMenuOpen(false);
                    }}
                    className={`w-full h-11 px-3.5 rounded-2xl flex items-center gap-3.5 text-[14px] font-medium transition-all ${
                      active
                        ? 'bg-gradient-to-r from-[#2D184E]/85 via-[#1E1235]/85 to-[#140D24]/70 border border-[#C084FC]/45 text-white shadow-[0_0_22px_-10px_rgba(192,132,252,0.8)]'
                        : 'border border-transparent text-[#AFA5C8] hover:text-white hover:bg-white/[0.04]'
                    }`}
                  >
                    <Icon className={`w-[18px] h-[18px] shrink-0 ${active ? 'text-[#E879F9]' : ''}`} />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Mobile Drawer "Your Library" Section with Glowing Square Tiles & Playlist Covers */}
            <div className="flex-1 min-h-0 flex flex-col px-3 pt-3 border-t border-white/[0.06] overflow-hidden">
              <div className="flex items-center justify-between px-1.5 mb-2 shrink-0">
                <span className="text-[12px] font-semibold text-[#D8D0EB]">
                  Your Library
                </span>
                <button
                  type="button"
                  onClick={handleOpenPlaylistsManager}
                  className="px-2 py-1 rounded-lg text-[12px] font-medium text-[#C4B5FD] inline-flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>New</span>
                </button>
              </div>
              <div className="flex-1 min-h-0 overflow-y-auto no-scrollbar pb-3 space-y-1.5">
                <button
                  type="button"
                  onClick={() => {
                    navigateToTab('favourites');
                    setIsMobileMenuOpen(false);
                  }}
                  className={`w-full p-2 rounded-2xl flex items-center gap-3 text-left border transition-colors ${
                    activeTab === 'favourites'
                      ? 'bg-[#2D184E]/75 border-[#C084FC]/40 text-white'
                      : 'border-transparent text-[#EFEAF8] active:bg-white/[0.05]'
                  }`}
                >
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#6D28D9] via-[#7E22CE] to-[#A855F7] flex items-center justify-center shrink-0">
                    <Heart className="w-[18px] h-[18px] text-[#F5E1FF]" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-[13px] font-semibold truncate">Liked Songs</p>
                    <p className="text-[11px] text-[#9A8FB6] font-mono-tabular">
                      {favourites.length} {favourites.length === 1 ? 'track' : 'tracks'}
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setRequestedLibrarySection('mymusic');
                    navigateToTab('library');
                    setIsMobileMenuOpen(false);
                  }}
                  className="w-full p-2 rounded-2xl flex items-center gap-3 text-left text-[#EFEAF8] active:bg-white/[0.05] transition-colors"
                >
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#0F766E]/90 via-[#1E3A5F] to-[#312E81] flex items-center justify-center shrink-0">
                    <Library className="w-[18px] h-[18px] text-[#CCFBF1]" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-[13px] font-semibold truncate">My Library</p>
                    <p className="text-[11px] text-[#9A8FB6] font-mono-tabular">
                      {offlineTracks.length} {offlineTracks.length === 1 ? 'offline song' : 'offline songs'}
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    openArtistPage(selectedArtist?.name || 'Arijit Singh');
                    setIsMobileMenuOpen(false);
                  }}
                  className="w-full p-2 rounded-2xl flex items-center gap-3 text-left text-[#EFEAF8] active:bg-white/[0.05] transition-colors"
                >
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#9D4EDD]/85 via-[#C084FC]/70 to-[#F2B8A2]/80 flex items-center justify-center shrink-0">
                    <Mic2 className="w-[18px] h-[18px] text-white" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-[13px] font-semibold truncate">Singers</p>
                    <p className="text-[11px] text-[#9A8FB6]">Artist collections</p>
                  </div>
                </button>

                {playlists.length > 0 && (
                  <div className="pt-2.5 pb-1 px-1.5">
                    <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#7E7499]">
                      Playlists
                    </span>
                  </div>
                )}

                {playlists.map((pl) => {
                  const coverSrc = resolvePlaylistCover(pl);
                  const isEditing = editingMenuPlaylistId === pl.id;
                  if (isEditing) {
                    return (
                      <form
                        key={pl.id}
                        onSubmit={(e) => handleSaveMenuPlaylistRename(e, pl.id)}
                        onClick={(e) => e.stopPropagation()}
                        className="w-full p-2 rounded-2xl flex items-center gap-1.5 bg-[#1B1230] border border-[#C084FC]/50"
                      >
                        <input
                          type="text"
                          autoFocus
                          value={editingMenuPlaylistName}
                          onChange={(e) => setEditingMenuPlaylistName(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Escape') {
                              e.stopPropagation();
                              handleCancelMenuPlaylistRename();
                            }
                          }}
                          maxLength={60}
                          aria-label="Edit playlist name"
                          className="flex-1 min-w-0 bg-black/30 border border-white/[0.12] focus:border-[#C084FC] rounded-lg px-2.5 py-1.5 text-[13px] text-white outline-none"
                        />
                        <button
                          type="submit"
                          disabled={!editingMenuPlaylistName.trim()}
                          title="Save name"
                          aria-label="Save playlist name"
                          className="w-8 h-8 rounded-lg bg-[#7E22CE] active:bg-[#9333EA] disabled:opacity-40 flex items-center justify-center text-white shrink-0"
                        >
                          <Check className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={handleCancelMenuPlaylistRename}
                          title="Cancel"
                          aria-label="Cancel rename"
                          className="w-8 h-8 rounded-lg bg-white/[0.06] active:bg-white/[0.12] flex items-center justify-center text-[#BEB4D6] shrink-0"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </form>
                    );
                  }
                  return (
                    <div
                      key={pl.id}
                      className="w-full p-2 rounded-2xl flex items-center gap-2 text-[#DDD5EC] hover:text-white active:bg-[#9D7AFF]/16 transition-colors"
                    >
                      <button
                        type="button"
                        onClick={() => handleOpenPlaylistFromMenu(pl.id)}
                        className="flex-1 min-w-0 flex items-center gap-3 text-left"
                      >
                        <div className="w-10 h-10 rounded-xl bg-[#1A132D] border border-white/[0.08] overflow-hidden shrink-0 flex items-center justify-center text-[#C4B5FD]">
                          {coverSrc ? (
                            <img
                              src={coverSrc}
                              alt={pl.name}
                              referrerPolicy="no-referrer"
                              decoding="async"
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <ListMusic className="w-4.5 h-4.5" />
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-[13px] font-medium truncate">{pl.name}</p>
                          <p className="text-[11px] text-[#9A8FB6] font-mono-tabular">
                            {pl.tracks.length} {pl.tracks.length === 1 ? 'track' : 'tracks'}
                          </p>
                        </div>
                      </button>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={(e) => handleStartMenuPlaylistRename(e, pl)}
                          title="Rename playlist"
                          aria-label={`Rename ${pl.name}`}
                          className="w-8 h-8 rounded-lg bg-white/[0.04] active:bg-white/[0.12] flex items-center justify-center text-[#B5AACF] hover:text-white transition-colors"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => void handleDeleteMenuPlaylist(e, pl)}
                          title="Delete playlist"
                          aria-label={`Delete ${pl.name}`}
                          className="w-8 h-8 rounded-lg bg-white/[0.04] active:bg-red-500/20 flex items-center justify-center text-[#B5AACF] hover:text-red-300 transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Mobile Drawer Google Account / Cloud Sync Card — pinned cleanly at bottom */}
            <div className="p-3 pb-[calc(0.75rem+env(safe-area-inset-bottom,0px))] border-t border-white/[0.06] bg-[#07050C] mt-auto shrink-0">
              <AuthButton variant="sidebar" />
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Shell */}
      <div
        className={`flex-1 flex flex-col w-full max-w-full min-w-0 overflow-x-clip transition-[padding] duration-250 ease-out ${
          isSidebarCollapsed ? 'md:pl-0' : 'md:pl-[76px] lg:pl-60 xl:pl-64'
        }`}
      >
        {/* Sticky Top Bar with Whisper Luminous Hairline */}
        <header className="sticky top-0 z-30 w-full max-w-full h-13 md:h-14 lg:h-16 px-2 sm:px-6 lg:px-8 pt-safe bg-[#07050C]/95 md:bg-[#07050C]/82 md:backdrop-blur-xl flex items-center justify-between gap-1.5 sm:gap-5">
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-[1px] vibra-hairline-glow opacity-80"
          />
          {/* Left Header Cluster: Unique Menu Button + VIBRA Brand (Mobile always, Desktop when sidebar collapsed or tablet) */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <AcousticMenuButton
              isOpen={isMobileMenuOpen}
              onClick={() => setIsMobileMenuOpen((v) => !v)}
              ariaLabel="Open menu"
              className="md:hidden"
            />
            <AcousticMenuButton
              isOpen={!isSidebarCollapsed}
              onClick={() => setIsSidebarCollapsed((v) => !v)}
              ariaLabel={isSidebarCollapsed ? 'Open menu sidebar' : 'Collapse menu sidebar'}
              className={isSidebarCollapsed ? 'hidden md:flex' : 'hidden md:flex lg:hidden'}
            />
            <button
              type="button"
              onClick={handleBrandLogoClick}
              title="VIBRA — Tap on Home to replay intro"
              className={`items-center gap-1 sm:gap-1.5 whitespace-nowrap shrink-0 active:scale-95 transition-transform ${
                isSidebarCollapsed ? 'flex' : 'flex md:hidden'
              }`}
            >
              <VibraLogo size="sm" />
              <span className="font-display font-bold text-[13px] sm:text-[15px] tracking-[0.11em] sm:tracking-[0.14em] text-gradient-vibe">
                VIBRA
              </span>
            </button>
          </div>

          {/* Tablet & Desktop Quick Search Bar */}
          <form onSubmit={handleHeaderSearchSubmit} className="hidden md:flex flex-1 max-w-sm lg:max-w-md relative">
            <Search className="w-4 h-4 text-[#A78BFA]/75 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              ref={headerSearchInputRef}
              type="text"
              value={headerSearch}
              onChange={(e) => setHeaderSearch(e.target.value)}
              placeholder="Search songs, artists, or videos... ( / )"
              className="w-full h-9.5 pl-10 pr-4 rounded-full bg-[#120D1E]/90 border border-white/[0.08] text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-[#A78BFA]/55 focus:ring-2 focus:ring-[#9D7AFF]/20 transition-all"
            />
          </form>

          {/* Right Actions (Compact jewel pills on phones, full pills on tablet/laptop/PC) */}
          <div className="flex items-center gap-1 sm:gap-2 shrink-0 min-w-0">
            <button
              type="button"
              onClick={() => navigateToTab('search')}
              aria-label="Open search"
              className="md:hidden h-7.5 w-7.5 flex items-center justify-center rounded-full text-[#CFC8DE] hover:text-white hover:bg-white/[0.06] shrink-0"
            >
              <Search className="w-3.5 h-3.5" />
            </button>

            <PWAInstallButton />

            <button
              type="button"
              onClick={() => openArtistPage(selectedArtist?.name || 'Arijit Singh')}
              aria-label="Singers"
              className={`h-7.5 px-2 sm:h-9 sm:px-3.5 rounded-full border text-[10px] sm:text-xs font-medium inline-flex items-center gap-1 sm:gap-1.5 whitespace-nowrap shrink-0 transition-all active:scale-95 ${
                activeTab === 'artist'
                  ? 'bg-[#9D7AFF]/22 border-[#C084FC]/55 text-white shadow-[0_0_14px_-5px_rgba(192,132,252,0.75)]'
                  : 'bg-[#120D1E]/95 hover:bg-[#1B142C] border-white/[0.1] hover:border-[#A78BFA]/40 text-[#E0D9EE] hover:text-white'
              }`}
            >
              <Mic2 className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-[#C4B5FD] shrink-0" />
              <span className="hidden min-[380px]:inline">Singers</span>
            </button>

            <button
              type="button"
              onClick={() => navigateToTab('explore')}
              aria-label="AI Studio"
              className="h-7.5 px-2 sm:h-9 sm:px-4 rounded-full bg-gradient-to-r from-[#7C5CE0] to-[#B07CFF] hover:brightness-110 shadow-[0_0_18px_-5px_rgba(157,122,255,0.82)] text-white text-[10px] sm:text-xs font-semibold inline-flex items-center gap-1 sm:gap-1.5 whitespace-nowrap shrink-0 transition-all active:scale-95"
            >
              <Sparkles className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" />
              <span className="sm:hidden">AI</span>
              <span className="hidden sm:inline">AI Studio</span>
            </button>

            <AuthButton variant="header" />
          </div>
        </header>

        {/* Scrollable Viewport */}
        <main
          className={`flex-1 max-w-7xl w-full min-w-0 overflow-x-clip mx-auto px-3 sm:px-6 lg:px-8 pt-3.5 sm:pt-6 ${
            currentTrack || offlineTrack
              ? 'pb-[calc(162px+env(safe-area-inset-bottom,0px))] md:pb-32'
              : 'pb-[calc(76px+env(safe-area-inset-bottom,0px))] md:pb-12'
          }`}
        >
          {!isOnline && (
            <div className="mb-5 rounded-2xl bg-amber-500/10 border border-amber-500/30 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <WifiOff className="w-4 h-4 text-amber-300 shrink-0" />
                <p className="text-xs sm:text-sm text-amber-100 leading-snug">
                  You are offline. Listen to your {offlineTracks.length} downloaded{' '}
                  {offlineTracks.length === 1 ? 'song' : 'songs'} and offline playlists in My Music.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setRequestedLibrarySection('mymusic');
                  navigateToTab('library');
                }}
                className="h-9 px-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold inline-flex items-center gap-1.5 self-start sm:self-auto whitespace-nowrap shrink-0 transition-colors"
              >
                <HardDrive className="w-3.5 h-3.5" />
                <span>Open My Music</span>
              </button>
            </div>
          )}

          <Suspense fallback={<PageRouteFallback />}>
            {sharedPlaylistActive ? (
              <SharedPlaylistView
                data={sharedPlaylistData}
                loading={sharedPlaylistLoading}
                error={sharedPlaylistError}
                onClose={closeSharedPlaylist}
                onAddToPlaylist={(t) => setPlaylistModalTrack(t)}
                onShare={(pl) => setShareModalPlaylist(pl)}
              />
            ) : (
              <>
                {activeTab === 'home' && (
                  <HomePage
                    onAddToPlaylist={(t) => setPlaylistModalTrack(t)}
                    onNavigate={navigateToTab}
                  />
                )}
                {activeTab === 'explore' && (
                  <ExplorePage
                    onAddToPlaylist={(t) => setPlaylistModalTrack(t)}
                    onRunSearchQuery={runSearchQuery}
                  />
                )}
                {activeTab === 'search' && (
                  <SearchPage
                    initialQuery={pendingSearchQuery}
                    onConsumeInitialQuery={() => setPendingSearchQuery(undefined)}
                    onAddToPlaylist={(t) => setPlaylistModalTrack(t)}
                  />
                )}
                {activeTab === 'library' && (
                  <LibraryPage
                    onAddToPlaylist={(t) => setPlaylistModalTrack(t)}
                    onAddToOfflinePlaylist={(t) => setOfflinePlaylistModalTrack(t)}
                    onRunSearchQuery={runSearchQuery}
                    onNavigate={navigateToTab}
                    requestedSection={requestedLibrarySection}
                    onConsumeRequestedSection={() => setRequestedLibrarySection(null)}
                    requestedPlaylistId={requestedPlaylistId}
                    onConsumeRequestedPlaylistId={() => setRequestedPlaylistId(null)}
                    onSharePlaylist={(pl) => setShareModalPlaylist(pl)}
                  />
                )}
                {activeTab === 'favourites' && (
                  <FavouritesPage
                    onAddToPlaylist={(t) => setPlaylistModalTrack(t)}
                    onNavigate={navigateToTab}
                  />
                )}
                {activeTab === 'artist' && (
                  <ArtistPage
                    artistName={selectedArtist?.name || 'Arijit Singh'}
                    seedTrack={selectedArtist?.seedTrack}
                    onAddToPlaylist={(t) => setPlaylistModalTrack(t)}
                    onBack={closeArtistPage}
                  />
                )}
              </>
            )}
          </Suspense>
        </main>
      </div>

      {/* Mobile Fixed Bottom Navigation Bar (< 768px) */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 min-h-[56px] pb-safe bg-[#090612]/98 grid grid-cols-5 items-stretch"
      >
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-[1px] vibra-hairline-glow opacity-80"
        />
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => navigateToTab(item.id)}
              className={`relative h-[56px] flex flex-col items-center justify-center gap-0.5 transition-colors active:scale-95 ${
                active ? item.activeMobile : 'text-slate-400 hover:text-white'
              }`}
            >
              {active && (
                <span
                  aria-hidden="true"
                  className={`absolute top-0 left-1/2 -translate-x-1/2 w-8 h-[3px] rounded-b-full ${item.mobileBar}`}
                />
              )}
              <Icon className="w-5 h-5" />
              <span className="text-[10px] font-bold tracking-tight">{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Persistent Online Music & Video Player */}
      <PersistentPlayer onAddToPlaylist={(t) => setPlaylistModalTrack(t)} />

      {/* Dedicated Persistent Offline Downloaded Music Player */}
      <OfflinePersistentPlayer onAddToOfflinePlaylist={(t) => setOfflinePlaylistModalTrack(t)} />

      {/* Online Playlist Modal */}
      {playlistModalTrack && (
        <Suspense fallback={null}>
          <PlaylistModal track={playlistModalTrack} onClose={() => setPlaylistModalTrack(null)} />
        </Suspense>
      )}

      {/* Offline Downloaded Songs Playlist Modal */}
      {offlinePlaylistModalTrack && (
        <Suspense fallback={null}>
          <OfflinePlaylistModal
            track={offlinePlaylistModalTrack}
            onClose={() => setOfflinePlaylistModalTrack(null)}
          />
        </Suspense>
      )}

      {/* Share Playlist Link & Card Export Modal */}
      {shareModalPlaylist && (
        <Suspense fallback={null}>
          <SharePlaylistModal
            playlist={shareModalPlaylist}
            onClose={() => setShareModalPlaylist(null)}
          />
        </Suspense>
      )}

      {/* One-Time Google Sign-In Backup Prompt */}
      <SignInBackupModal />

      {/* Live Multi-Track Download Percentage Tray */}
      <DownloadProgressTray />

      {/* Toast Feedback */}
      {toast && (
        <div
          key={toast.id}
          role="status"
          aria-live="polite"
          className="vibra-toast-enter fixed top-[calc(3.75rem+env(safe-area-inset-top,0px))] md:top-18 right-3 sm:right-4 z-50 px-4 py-2.5 rounded-xl bg-[#140F24] border border-[#A78BFA]/35 text-xs font-medium text-white shadow-[0_16px_40px_-10px_rgba(0,0,0,0.85),0_0_24px_-12px_rgba(157,122,255,0.6)] max-w-[calc(100vw-1.5rem)] sm:max-w-md break-words"
        >
          {toast.text}
        </div>
      )}
    </div>
    </ArtistNavigationProvider>
  );
}

export default function App() {
  const [jioMode, setJioMode] = useState<boolean>(() => isJioKeypadDevice());

  useEffect(() => {
    const handleResize = () => {
      const detected = isJioKeypadDevice();
      setJioMode((prev) => (detected !== prev ? detected : prev));
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  if (jioMode) {
    return (
      <ErrorBoundary>
        <JioKeypadShell onExitJioMode={() => setJioMode(false)} />
      </ErrorBoundary>
    );
  }

  return (
    <ErrorBoundary>
      <ConfirmProvider>
        <LibraryProvider>
          <OfflineMusicProvider>
            <PlayerProvider>
              <OfflinePlayerProvider>
                <VibraShell />
              </OfflinePlayerProvider>
            </PlayerProvider>
          </OfflineMusicProvider>
        </LibraryProvider>
      </ConfirmProvider>
    </ErrorBoundary>
  );
}
