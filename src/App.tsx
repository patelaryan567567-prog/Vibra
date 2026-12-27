import React, { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Compass,
  HardDrive,
  Heart,
  Home,
  Library,
  ListMusic,
  Mic2,
  Search,
  Sparkles,
  WifiOff,
} from 'lucide-react';
import { AppSplashIntro } from './components/AppSplashIntro';
import { DownloadProgressTray } from './components/DownloadProgressTray';
import { ErrorBoundary } from './components/ErrorBoundary';
import { OfflinePersistentPlayer } from './components/OfflinePersistentPlayer';
import { PersistentPlayer } from './components/PersistentPlayer';
import { PWAInstallButton } from './components/PWAInstallButton';
import { VibraLogo } from './components/VibraLogo';
import { isJioKeypadDevice, JioKeypadShell } from './components/JioKeypadShell';
import { ConfirmProvider } from './context/ConfirmContext';
import { LibraryProvider, useLibrary } from './context/LibraryContext';
import {
  ArtistNavigationProvider,
  type SelectedArtistTarget,
} from './context/ArtistNavigationContext';
import { OfflineMusicProvider, useOfflineMusic } from './context/OfflineMusicContext';
import { OfflinePlayerProvider, useOfflinePlayer } from './context/OfflinePlayerContext';
import { PlayerProvider, usePlayer } from './context/PlayerContext';
import { HomePage } from './pages/HomePage';
import type { LibrarySectionTab } from './pages/LibraryPage';
import type { NavTab, OfflineTrack, Track } from './types/music';

const ExplorePage = lazy(() => import('./pages/ExplorePage').then((m) => ({ default: m.ExplorePage })));
const SearchPage = lazy(() => import('./pages/SearchPage').then((m) => ({ default: m.SearchPage })));
const LibraryPage = lazy(() => import('./pages/LibraryPage').then((m) => ({ default: m.LibraryPage })));
const FavouritesPage = lazy(() => import('./pages/FavouritesPage').then((m) => ({ default: m.FavouritesPage })));
const ArtistPage = lazy(() => import('./pages/ArtistPage').then((m) => ({ default: m.ArtistPage })));
const PlaylistModal = lazy(() => import('./components/PlaylistModal').then((m) => ({ default: m.PlaylistModal })));
const OfflinePlaylistModal = lazy(() =>
  import('./components/OfflinePlaylistModal').then((m) => ({ default: m.OfflinePlaylistModal }))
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
    activeDesktop: 'bg-gradient-to-r from-[#FF2E97]/25 via-[#A855F7]/15 to-transparent text-white border border-[#FF2E97]/55 shadow-[0_0_16px_-6px_rgba(255,46,151,0.7)]',
    activeIcon: 'text-[#FF85C0]',
    activeMobile: 'text-[#FF85C0]',
    mobileBar: 'bg-gradient-to-r from-[#FF2E97] to-[#FFBE0B] shadow-[0_2px_12px_rgba(255,46,151,0.9)]',
  },
  {
    id: 'explore',
    label: 'Explore',
    icon: Compass,
    activeDesktop: 'bg-gradient-to-r from-[#00F5FF]/22 via-[#00F5A0]/12 to-transparent text-white border border-[#00F5FF]/55 shadow-[0_0_16px_-6px_rgba(0,245,255,0.65)]',
    activeIcon: 'text-[#67E8F9]',
    activeMobile: 'text-[#67E8F9]',
    mobileBar: 'bg-gradient-to-r from-[#00F5FF] to-[#00F5A0] shadow-[0_2px_12px_rgba(0,245,255,0.9)]',
  },
  {
    id: 'search',
    label: 'Search',
    icon: Search,
    activeDesktop: 'bg-gradient-to-r from-[#A855F7]/26 via-[#FF2E97]/12 to-transparent text-white border border-[#C084FC]/55 shadow-[0_0_16px_-6px_rgba(192,132,252,0.7)]',
    activeIcon: 'text-[#E879F9]',
    activeMobile: 'text-[#E879F9]',
    mobileBar: 'bg-gradient-to-r from-[#A855F7] to-[#FF2E97] shadow-[0_2px_12px_rgba(192,132,252,0.9)]',
  },
  {
    id: 'library',
    label: 'Library',
    icon: Library,
    activeDesktop: 'bg-gradient-to-r from-[#00F5A0]/22 via-[#00D4FF]/12 to-transparent text-white border border-[#00F5A0]/50 shadow-[0_0_16px_-6px_rgba(0,245,160,0.65)]',
    activeIcon: 'text-[#6EE7B7]',
    activeMobile: 'text-[#6EE7B7]',
    mobileBar: 'bg-gradient-to-r from-[#00F5A0] to-[#00D4FF] shadow-[0_2px_12px_rgba(0,245,160,0.9)]',
  },
  {
    id: 'favourites',
    label: 'Favourites',
    icon: Heart,
    activeDesktop: 'bg-gradient-to-r from-[#FF5400]/24 via-[#FF2E97]/16 to-transparent text-white border border-[#FF7A18]/55 shadow-[0_0_16px_-6px_rgba(255,84,0,0.7)]',
    activeIcon: 'text-[#FF9E64]',
    activeMobile: 'text-[#FF9E64]',
    mobileBar: 'bg-gradient-to-r from-[#FF5400] to-[#FF2E97] shadow-[0_2px_12px_rgba(255,84,0,0.9)]',
  },
];

function VibraShell() {
  const { playlists, favourites, toast } = useLibrary();
  const {
    currentTrack,
    playTrack,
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
  const [headerSearch, setHeaderSearch] = useState('');
  const [pendingSearchQuery, setPendingSearchQuery] = useState<string | undefined>(undefined);
  const [playlistModalTrack, setPlaylistModalTrack] = useState<Track | null>(null);
  const [offlinePlaylistModalTrack, setOfflinePlaylistModalTrack] = useState<OfflineTrack | null>(null);
  const [splashTriggerCount, setSplashTriggerCount] = useState<number>(0);
  const headerSearchInputRef = useRef<HTMLInputElement | null>(null);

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
    offlinePlaylistModalTrack,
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
    setActiveTab('search');
  };

  const handleHeaderSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!headerSearch.trim()) {
      setActiveTab('search');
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
      setSelectedArtist({ name: clean, seedTrack });
      setActiveTab('artist');
      setIsExpanded(false);
      setIsOfflineExpanded(false);
      setIsQueueOpen(false);
      setIsOfflineQueueOpen(false);
    },
    [activeTab, setIsExpanded, setIsOfflineExpanded, setIsOfflineQueueOpen, setIsQueueOpen]
  );

  const closeArtistPage = useCallback(() => {
    setActiveTab(previousNonArtistTab || 'home');
  }, [previousNonArtistTab]);

  const artistNavValue = useMemo(
    () => ({
      selectedArtist,
      openArtistPage,
      closeArtistPage,
    }),
    [selectedArtist, openArtistPage, closeArtistPage]
  );

  const handleBrandLogoClick = () => {
    if (activeTab === 'home') {
      setSplashTriggerCount((c) => c + 1);
    } else {
      setActiveTab('home');
    }
  };

  return (
    <ArtistNavigationProvider value={artistNavValue}>
    <div className="min-h-screen w-full max-w-full overflow-x-clip bg-transparent text-[#F4F5F8] flex">
      {/* Aesthetic App Opening Splash Animation */}
      <AppSplashIntro forceTriggerCount={splashTriggerCount} />

      {/* Tablet Navigation Rail (md: 768px–1023px) & Laptop/Desktop Studio Sidebar (lg: 1024px+) */}
      <aside className="hidden md:flex md:flex-col md:w-[76px] lg:w-56 xl:w-64 md:fixed md:inset-y-0 md:left-0 bg-gradient-to-b from-[#130826]/95 via-[#0E071D]/96 to-[#091221]/95 backdrop-blur-xl border-r border-[#FF2E97]/25 z-30 transition-all shadow-[4px_0_32px_-12px_rgba(255,46,151,0.35)]">
        <button
          type="button"
          onClick={handleBrandLogoClick}
          title="VIBRA — Click on Home to replay intro animation"
          className="h-14 lg:h-16 px-2 lg:px-6 flex items-center justify-center lg:justify-start gap-3 border-b border-white/[0.08] hover:bg-white/[0.03] transition-colors"
          aria-label="Go to Home"
        >
          <VibraLogo size="md" />
          <span className="hidden lg:inline font-retro-neon text-xl tracking-wider whitespace-nowrap text-gradient-vibe">
            VIBRA
          </span>
        </button>

        <nav className="p-2 lg:p-3 space-y-1.5" aria-label="Primary navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                title={item.label}
                className={`w-full py-2.5 lg:py-0 lg:h-11 px-1.5 lg:px-3.5 rounded-xl flex flex-col lg:flex-row items-center justify-center lg:justify-between gap-1 lg:gap-0 text-xs lg:text-sm font-semibold transition-all whitespace-nowrap ${
                  active
                    ? item.activeDesktop
                    : 'text-slate-300/80 hover:text-white hover:bg-white/[0.06] border border-transparent'
                }`}
              >
                <span className="flex flex-col lg:flex-row items-center gap-1 lg:gap-3">
                  <Icon className={`w-4 h-4 ${active ? item.activeIcon : ''}`} />
                  <span className="text-[10px] lg:text-sm">{item.label}</span>
                </span>
                {item.id === 'favourites' && favourites.length > 0 && (
                  <span className="hidden lg:inline font-mono-tabular text-xs text-[#FF9E64]">
                    {favourites.length}
                  </span>
                )}
              </button>
            );
          })}

          <button
            type="button"
            onClick={() => openArtistPage(selectedArtist?.name || 'Arijit Singh')}
            title="Popular Singers & Categorized Catalogs"
            className={`w-full py-2.5 lg:py-0 lg:h-11 px-1.5 lg:px-3.5 rounded-xl flex flex-col lg:flex-row items-center justify-center lg:justify-between gap-1 lg:gap-0 text-xs lg:text-sm font-semibold transition-all whitespace-nowrap ${
              activeTab === 'artist'
                ? 'bg-gradient-to-r from-[#FFBE0B]/25 via-[#FF5400]/14 to-transparent text-white border border-[#FFBE0B]/55 shadow-[0_0_16px_-6px_rgba(255,190,11,0.7)]'
                : 'text-slate-300/80 hover:text-white hover:bg-white/[0.06] border border-transparent'
            }`}
          >
            <span className="flex flex-col lg:flex-row items-center gap-1 lg:gap-3">
              <Mic2 className={`w-4 h-4 ${activeTab === 'artist' ? 'text-[#FFE066]' : ''}`} />
              <span className="text-[10px] lg:text-sm">Singers</span>
            </span>
          </button>
        </nav>

        {/* Desktop Sidebar Playlists (lg: 1024px+) */}
        <div className="hidden lg:flex lg:flex-col mt-4 px-4 pt-4 border-t border-white/[0.08] flex-1 overflow-y-auto pb-28">
          <div className="flex items-center justify-between px-2 mb-2">
            <span className="text-xs font-bold text-[#E879F9]">Your Playlists</span>
            <button
              type="button"
              onClick={() => setActiveTab('library')}
              className="text-xs font-semibold text-[#7EF9FF] hover:text-white transition-colors"
            >
              Manage
            </button>
          </div>

          {playlists.length === 0 ? (
            <p className="px-2 py-2 text-xs text-slate-500">
              Create playlists in your Library to access them here.
            </p>
          ) : (
            <div className="space-y-1">
              {playlists.map((pl) => (
                <button
                  key={pl.id}
                  type="button"
                  onClick={() => {
                    if (pl.tracks.length > 0) {
                      playTrack(pl.tracks[0], pl.tracks);
                    } else {
                      setActiveTab('library');
                    }
                  }}
                  className="w-full px-2.5 py-2 rounded-lg flex items-center gap-2.5 text-left text-xs text-slate-300 hover:text-white hover:bg-white/[0.04] transition-colors"
                >
                  <ListMusic className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                  <span className="truncate flex-1">{pl.name}</span>
                  <span className="font-mono-tabular text-[11px] text-slate-500">
                    {pl.tracks.length}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      </aside>

      {/* Main Content Shell */}
      <div className="flex-1 md:pl-[76px] lg:pl-56 xl:pl-64 flex flex-col w-full max-w-full min-w-0 overflow-x-clip">
        {/* Sticky Top Bar with Glowing Rainbow Hairline */}
        <header className="sticky top-0 z-30 w-full max-w-full overflow-x-clip h-13 md:h-14 lg:h-16 px-2.5 sm:px-6 lg:px-8 bg-[#0D071E]/86 backdrop-blur-xl shadow-[0_10px_30px_-14px_rgba(255,46,151,0.38)] flex items-center justify-between gap-1.5 sm:gap-6">
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-[1.5px] vibra-rainbow-bar opacity-80"
          />
          {/* Mobile Brand Mark */}
          <button
            type="button"
            onClick={handleBrandLogoClick}
            title="VIBRA"
            className="md:hidden flex items-center gap-1.5 whitespace-nowrap shrink-0 active:scale-95 transition-transform"
          >
            <VibraLogo size="sm" />
            <span className="font-retro-neon text-[15px] tracking-wider text-gradient-vibe">
              VIBRA
            </span>
          </button>

          {/* Tablet & Desktop Quick Search Bar */}
          <form onSubmit={handleHeaderSearchSubmit} className="hidden md:flex flex-1 max-w-sm lg:max-w-md relative">
            <Search className="w-4 h-4 text-[#7EF9FF] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              ref={headerSearchInputRef}
              type="text"
              value={headerSearch}
              onChange={(e) => setHeaderSearch(e.target.value)}
              placeholder="Search songs, artists, or music videos... ( / )"
              className="w-full h-10 pl-10 pr-4 rounded-full bg-[#180D32]/90 border border-[#00F5FF]/35 text-xs text-white placeholder:text-slate-400 focus:outline-none focus:border-[#FF2E97] focus:ring-2 focus:ring-[#FF2E97]/30 transition-all"
            />
          </form>

          {/* Primary Action */}
          <div className="flex items-center gap-1 sm:gap-2 shrink-0 min-w-0">
            <button
              type="button"
              onClick={() => setActiveTab('search')}
              aria-label="Open search"
              className="md:hidden h-8 w-8 flex items-center justify-center rounded-lg text-[#7EF9FF] hover:text-white hover:bg-white/[0.08] shrink-0"
            >
              <Search className="w-4 h-4" />
            </button>

            <PWAInstallButton />

            <button
              type="button"
              onClick={() => openArtistPage(selectedArtist?.name || 'Arijit Singh')}
              className={`h-8 sm:h-10 px-2 sm:px-3.5 rounded-full border text-[10.5px] sm:text-xs font-bold inline-flex items-center gap-1 sm:gap-1.5 whitespace-nowrap shrink-0 transition-all active:scale-95 ${
                activeTab === 'artist'
                  ? 'bg-[#FFBE0B]/25 border-[#FFBE0B]/70 text-[#FFE066] shadow-[0_0_16px_-4px_rgba(255,190,11,0.75)]'
                  : 'bg-[#180C32] hover:bg-[#24124A] border-[#00F5A0]/45 text-[#E8FFF6] hover:text-white shadow-[0_0_12px_-6px_rgba(0,245,160,0.65)]'
              }`}
            >
              <Mic2 className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-[#00F5A0] shrink-0" />
              <span>Singers</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('explore')}
              className="h-8 sm:h-10 px-2.5 sm:px-4 rounded-full bg-gradient-to-r from-[#FF2E97] via-[#A855F7] to-[#00F5FF] hover:brightness-110 shadow-[0_0_20px_-4px_rgba(255,46,151,0.85)] text-white text-[10.5px] sm:text-xs font-extrabold inline-flex items-center gap-1 sm:gap-1.5 whitespace-nowrap shrink-0 transition-all active:scale-95"
            >
              <Sparkles className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" />
              <span>AI Discovery</span>
            </button>
          </div>
        </header>

        {/* Scrollable Viewport */}
        <main
          className={`flex-1 max-w-7xl w-full min-w-0 overflow-x-clip mx-auto px-3 sm:px-6 lg:px-8 pt-4 sm:pt-6 ${
            currentTrack || offlineTrack ? 'pb-40 md:pb-32' : 'pb-24 md:pb-12'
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
                  setActiveTab('library');
                }}
                className="h-9 px-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold inline-flex items-center gap-1.5 self-start sm:self-auto whitespace-nowrap shrink-0 transition-colors"
              >
                <HardDrive className="w-3.5 h-3.5" />
                <span>Open My Music</span>
              </button>
            </div>
          )}

          <Suspense fallback={<PageRouteFallback />}>
            {activeTab === 'home' && (
              <HomePage
                onAddToPlaylist={(t) => setPlaylistModalTrack(t)}
                onNavigate={setActiveTab}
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
                onNavigate={setActiveTab}
                requestedSection={requestedLibrarySection}
                onConsumeRequestedSection={() => setRequestedLibrarySection(null)}
              />
            )}
            {activeTab === 'favourites' && (
              <FavouritesPage
                onAddToPlaylist={(t) => setPlaylistModalTrack(t)}
                onNavigate={setActiveTab}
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
          </Suspense>
        </main>
      </div>

      {/* Mobile Fixed Bottom Navigation Bar (< 768px) */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 h-[56px] pb-safe bg-[#0C071E]/95 backdrop-blur-2xl shadow-[0_-10px_30px_-14px_rgba(255,46,151,0.45)] grid grid-cols-5 items-center"
      >
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-[1.5px] vibra-rainbow-bar opacity-75"
        />
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id)}
              className={`relative min-h-[44px] flex flex-col items-center justify-center gap-0.5 transition-colors active:scale-95 ${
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

      {/* Live Multi-Track Download Percentage Tray */}
      <DownloadProgressTray />

      {/* Toast Feedback */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed top-15 md:top-18 right-3.5 sm:right-4 z-50 px-4 py-2.5 rounded-xl bg-[#181B26] border border-white/15 text-xs font-medium text-white shadow-2xl max-w-[calc(100vw-2rem)] sm:max-w-md break-words"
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
