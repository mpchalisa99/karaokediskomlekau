import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  Play,
  Pause,
  SkipForward,
  RotateCcw,
  Volume2,
  VolumeX,
  Maximize2,
  Minimize2,
  Search,
  ListMusic,
  BookmarkPlus,
  BookmarkCheck,
  Plus,
  Check,
  Trash2,
  Tv,
  Smartphone,
  Music2,
  ChevronDown,
  ChevronUp,
  X,
  RefreshCw,
  FolderPlus,
} from 'lucide-react';
import { useKaraoke } from '../context/KaraokeContext';
import { Song, SavedPlaylist } from '../types/karaoke';
import { CATEGORY_PRESETS } from '../services/youtube';
import { useSmartMcViewState } from '../services/smartMcStore';
import {
  loadSavedPlaylists,
  createSavedPlaylist,
  addSongToSavedPlaylist,
  removeSongFromSavedPlaylist,
  deleteSavedPlaylist,
  PLAYLIST_NAME_SUGGESTIONS,
} from '../services/playlistStorage';
import {
  enterFullScreen,
  exitFullScreen,
  isFullScreenActive,
  addFullScreenChangeListener,
} from '../utils/fullscreen';

type CompactTab = 'pilih' | 'antrean' | 'playlist';

declare global {
  interface Window {
    YT: any;
    onYouTubeIframeAPIReady: () => void;
  }
}

/**
 * Target DOM iframe YouTube terisolasi penuh dengan React.memo.
 * Tidak akan pernah re-render atau reload saat berpindah tab di Mode Compact.
 */
const MemoizedCompactYouTubeTarget = React.memo(
  ({ hidden }: { hidden: boolean }) => (
    <div
      style={{
        width: '100%',
        height: '100%',
        display: hidden ? 'none' : 'block',
        backgroundColor: '#000000',
        transform: 'translateZ(0)',
        backfaceVisibility: 'hidden',
      }}
    >
      <div
        id="compact-yt-iframe-target"
        style={{ width: '100%', height: '100%', position: 'relative', zIndex: 1 }}
      />
    </div>
  ),
  (prev, next) => prev.hidden === next.hidden
);

interface CompactVideoStageProps {
  videoId: string | null;
  songTitle: string;
  isPlaying: boolean;
  audioVolume: number;
  isMuted: boolean;
  setIsPlaying: (playing: boolean) => void;
  handlePlayerEnded: () => void;
  replaceUnembeddableSong: (failedSong?: Song | null, errorCode?: number) => Promise<void>;
  notifyPlaybackTime: (currentTime: number, totalDuration?: number) => void;
  skipNextSong: () => void;
  playerRef: React.MutableRefObject<any>;
  currentSong: Song | null;
  onRequestPickSong: () => void;
  stageContainerRef: React.RefObject<HTMLDivElement | null>;
}

const CompactVideoStage = React.memo<CompactVideoStageProps>(
  ({
    videoId,
    isPlaying,
    audioVolume,
    isMuted,
    setIsPlaying,
    handlePlayerEnded,
    replaceUnembeddableSong,
    notifyPlaybackTime,
    skipNextSong,
    playerRef,
    currentSong,
    onRequestPickSong,
    stageContainerRef,
  }) => {
    const internalPlayerRef = useRef<any>(null);
    const loadedVideoIdRef = useRef<string | null>(null);
    const currentSongRef = useRef<Song | null>(currentSong);
    const audioVolumeRef = useRef<number>(audioVolume);
    const isMutedRef = useRef<boolean>(isMuted);
    const handlePlayerEndedRef = useRef(handlePlayerEnded);
    const replaceUnembeddableSongRef = useRef(replaceUnembeddableSong);
    const notifyPlaybackTimeRef = useRef(notifyPlaybackTime);
    const setIsPlayingRef = useRef(setIsPlaying);

    const [isPlayerReady, setIsPlayerReady] = useState(false);
    const [playerError, setPlayerError] = useState<string | null>(null);

    useEffect(() => {
      currentSongRef.current = currentSong;
    }, [currentSong]);
    useEffect(() => {
      audioVolumeRef.current = audioVolume;
    }, [audioVolume]);
    useEffect(() => {
      isMutedRef.current = isMuted;
    }, [isMuted]);
    useEffect(() => {
      handlePlayerEndedRef.current = handlePlayerEnded;
    }, [handlePlayerEnded]);
    useEffect(() => {
      replaceUnembeddableSongRef.current = replaceUnembeddableSong;
    }, [replaceUnembeddableSong]);
    useEffect(() => {
      notifyPlaybackTimeRef.current = notifyPlaybackTime;
    }, [notifyPlaybackTime]);
    useEffect(() => {
      setIsPlayingRef.current = setIsPlaying;
    }, [setIsPlaying]);

    const initPlayer = useCallback(() => {
      if (!window.YT || !window.YT.Player || internalPlayerRef.current || !currentSongRef.current?.id) {
        return;
      }
      const targetEl = document.getElementById('compact-yt-iframe-target');
      if (!targetEl) return;

      try {
        new window.YT.Player('compact-yt-iframe-target', {
          height: '100%',
          width: '100%',
          videoId: currentSongRef.current.id,
          playerVars: {
            autoplay: 1,
            controls: 1,
            rel: 0,
            modestbranding: 1,
            fs: 1,
            playsinline: 1,
            enablejsapi: 1,
            cc_load_policy: 0,
            iv_load_policy: 3,
            vq: 'medium',
            origin: window.location.origin,
          },
          events: {
            onReady: (event: any) => {
              setIsPlayerReady(true);
              playerRef.current = event.target;
              internalPlayerRef.current = event.target;
              loadedVideoIdRef.current = currentSongRef.current?.id || null;
              try {
                if (typeof event.target.unloadModule === 'function') {
                  event.target.unloadModule('captions');
                  event.target.unloadModule('cc');
                }
                if (isMutedRef.current) {
                  event.target.mute();
                } else {
                  event.target.unMute();
                  event.target.setVolume(audioVolumeRef.current);
                }
                event.target.playVideo();
                setIsPlayingRef.current(true);
              } catch {}
            },
            onStateChange: (event: any) => {
              try {
                if (event.target && typeof event.target.unloadModule === 'function') {
                  event.target.unloadModule('captions');
                  event.target.unloadModule('cc');
                }
              } catch {}
              if (event.data === 0) {
                handlePlayerEndedRef.current();
              } else if (event.data === 1) {
                setPlayerError(null);
                setIsPlayingRef.current(true);
              } else if (event.data === 2) {
                setIsPlayingRef.current(false);
              }
            },
            onError: (event: any) => {
              const errCode = Number(event.data || 150);
              setPlayerError(
                errCode === 101 || errCode === 150
                  ? 'Video dibatasi pemilik. Mencari versi karaoke pengganti...'
                  : 'Video tidak dapat diputar. Mencari versi karaoke lain...'
              );
              replaceUnembeddableSongRef.current(currentSongRef.current, errCode);
            },
          },
        });
      } catch (err) {
        console.warn('[CompactPlayer] YT init error:', err);
      }
    }, [playerRef]);

    useEffect(() => {
      if (window.YT && window.YT.Player) {
        initPlayer();
      } else {
        if (!document.getElementById('youtube-iframe-api')) {
          const tag = document.createElement('script');
          tag.id = 'youtube-iframe-api';
          tag.src = 'https://www.youtube.com/iframe_api';
          const firstScriptTag = document.getElementsByTagName('script')[0];
          firstScriptTag?.parentNode?.insertBefore(tag, firstScriptTag);
        }
        const prevOnReady = window.onYouTubeIframeAPIReady;
        window.onYouTubeIframeAPIReady = () => {
          if (prevOnReady) prevOnReady();
          initPlayer();
        };
      }

      return () => {
        if (internalPlayerRef.current) {
          try {
            if (playerRef.current === internalPlayerRef.current) {
              playerRef.current = null;
            }
            internalPlayerRef.current.destroy?.();
          } catch {}
          internalPlayerRef.current = null;
          loadedVideoIdRef.current = null;
        }
      };
    }, [initPlayer, playerRef]);

    useEffect(() => {
      if (videoId) {
        setPlayerError(null);
        if (!internalPlayerRef.current) {
          initPlayer();
        } else if (isPlayerReady && loadedVideoIdRef.current !== videoId) {
          loadedVideoIdRef.current = videoId;
          try {
            internalPlayerRef.current.loadVideoById({ videoId, startSeconds: 0 });
            if (!isMutedRef.current) {
              internalPlayerRef.current.unMute?.();
              internalPlayerRef.current.setVolume?.(audioVolumeRef.current);
            }
            internalPlayerRef.current.playVideo?.();
            setIsPlayingRef.current(true);
          } catch {
            try {
              internalPlayerRef.current.loadVideoById(videoId);
              internalPlayerRef.current.playVideo?.();
            } catch {}
          }
        }
      } else {
        loadedVideoIdRef.current = null;
        setPlayerError(null);
        if (internalPlayerRef.current && isPlayerReady) {
          try {
            internalPlayerRef.current.stopVideo?.();
          } catch {}
        }
      }
    }, [videoId, isPlayerReady, initPlayer]);

    useEffect(() => {
      if (!internalPlayerRef.current || !isPlayerReady) return;
      try {
        if (isMuted) {
          internalPlayerRef.current.mute?.();
        } else {
          internalPlayerRef.current.unMute?.();
          internalPlayerRef.current.setVolume?.(audioVolume);
        }
      } catch {}
    }, [audioVolume, isMuted, isPlayerReady]);

    useEffect(() => {
      if (!internalPlayerRef.current || !isPlayerReady) return;
      try {
        const state = internalPlayerRef.current.getPlayerState?.();
        if (isPlaying && state !== 1 && state !== 3) {
          internalPlayerRef.current.playVideo?.();
        } else if (!isPlaying && state === 1) {
          internalPlayerRef.current.pauseVideo?.();
        }
      } catch {}
    }, [isPlaying, isPlayerReady]);

    useEffect(() => {
      if (!isPlaying || !isPlayerReady || !internalPlayerRef.current) return;
      const timer = setInterval(() => {
        try {
          const cur = internalPlayerRef.current?.getCurrentTime?.();
          const dur = internalPlayerRef.current?.getDuration?.();
          if (typeof cur === 'number' && cur > 0) {
            notifyPlaybackTimeRef.current(cur, dur);
          }
        } catch {}
      }, 1000);
      return () => clearInterval(timer);
    }, [isPlaying, isPlayerReady]);

    return (
      <div
        ref={stageContainerRef}
        className="relative aspect-video w-full overflow-hidden rounded-2xl bg-black border border-sky-400/20 shadow-xl shadow-black/50"
      >
        <MemoizedCompactYouTubeTarget hidden={!videoId} />

        {!videoId && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-gradient-to-b from-[#0b1b3a] to-[#050d1e] px-5 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-sky-500/15 border border-sky-400/30 mb-3">
              <Music2 className="h-6 w-6 text-amber-400" />
            </div>
            <p className="text-sm font-bold text-white">Belum ada lagu diputar</p>
            <p className="text-xs text-slate-400 mt-1 max-w-xs">
              Pilih lagu favorit atau buka playlist tersimpan untuk langsung bernyanyi.
            </p>
            <button
              type="button"
              onClick={onRequestPickSong}
              className="mt-3 min-h-[44px] rounded-xl bg-amber-400 px-4 py-2 text-xs font-extrabold text-slate-950 active:scale-[0.98] transition-transform whitespace-nowrap"
            >
              Pilih Lagu Sekarang
            </button>
          </div>
        )}

        {playerError && (
          <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-slate-950/95 p-4 text-center">
            <p className="text-xs font-semibold text-amber-300">{playerError}</p>
            <button
              type="button"
              onClick={skipNextSong}
              className="mt-3 min-h-[44px] rounded-xl bg-sky-600 px-4 py-2 text-xs font-bold text-white whitespace-nowrap"
            >
              Lewati Lagu Berikutnya
            </button>
          </div>
        )}
      </div>
    );
  },
  (prev, next) =>
    prev.videoId === next.videoId &&
    prev.songTitle === next.songTitle &&
    prev.isPlaying === next.isPlaying &&
    prev.audioVolume === next.audioVolume &&
    prev.isMuted === next.isMuted
);

/**
 * Notifikasi Pantun MC tipis 1 baris yang tidak menutupi pemutar video maupun layar HP.
 * Terisolasi penuh di komponen terpisah agar state pantun tidak me-render ulang pemutar.
 */
const CompactSmartMcToast: React.FC = () => {
  const { activeMcAnnouncement, isSmartMcVisible } = useSmartMcViewState();
  const { dismissSmartMc } = useKaraoke();

  if (!isSmartMcVisible || !activeMcAnnouncement) return null;

  const lineText =
    (activeMcAnnouncement.isi && activeMcAnnouncement.isi.filter(Boolean).join(' · ')) ||
    activeMcAnnouncement.pantunLines?.slice(2, 4).filter(Boolean).join(' · ') ||
    activeMcAnnouncement.commentary;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-[68px] left-3 right-3 z-30 mx-auto max-w-xl"
    >
      <div className="flex items-center justify-between gap-2 rounded-xl border border-amber-400/40 bg-[#0c1c3a]/95 px-3 py-2 text-xs text-slate-100 shadow-lg backdrop-blur-md">
        <div className="flex items-center gap-2 min-w-0">
          <span className="text-amber-300 font-bold shrink-0">Pantun MC:</span>
          <span className="truncate text-slate-100">{lineText}</span>
        </div>
        <button
          type="button"
          onClick={dismissSmartMc}
          aria-label="Tutup notifikasi pantun"
          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-slate-400 hover:bg-white/10 hover:text-white"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
};

interface CompactSongThumbnailProps {
  src: string;
  alt: string;
}

const CompactSongThumbnail: React.FC<CompactSongThumbnailProps> = ({ src, alt }) => {
  const [hasError, setHasError] = useState(false);

  if (hasError || !src) {
    return (
      <div className="flex h-12 w-20 shrink-0 items-center justify-center rounded-lg bg-[#0d1f42] border border-sky-400/15">
        <Music2 className="h-5 w-5 text-sky-400/70" />
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      loading="lazy"
      onError={() => setHasError(true)}
      className="h-12 w-20 shrink-0 rounded-lg object-cover bg-[#0a162e]"
    />
  );
};

export const CompactMobilePlayer: React.FC = () => {
  const {
    currentSong,
    currentSingerName,
    defaultSingerName,
    queue,
    isPlaying,
    setIsPlaying,
    togglePlayPause,
    skipNextSong,
    replayCurrentSong,
    replaceUnembeddableSong,
    handlePlayerEnded,
    notifyPlaybackTime,
    playerRef,
    audioVolume,
    setAudioVolume,
    isMuted,
    setIsMuted,
    searchQuery,
    setSearchQuery,
    suffixFilter,
    setSuffixFilter,
    searchResults,
    isSearching,
    searchError,
    activeCategory,
    executeSearch,
    hitsIndonesiaSongs,
    isRefreshingHits,
    refreshHitsIndonesia,
    addToQueue,
    removeFromQueue,
    clearQueue,
    playSongNow,
    playPlaylist,
    roomId,
    setIsCompactMode,
    setIsTvMode,
  } = useKaraoke();

  const [activeTab, setActiveTab] = useState<CompactTab>('pilih');
  const [savedPlaylists, setSavedPlaylists] = useState<SavedPlaylist[]>(() => loadSavedPlaylists());
  const [expandedPlaylistId, setExpandedPlaylistId] = useState<string | null>(null);
  const [confirmDeletePlaylistId, setConfirmDeletePlaylistId] = useState<string | null>(null);
  const [confirmClearQueue, setConfirmClearQueue] = useState(false);
  const [recentlyQueuedId, setRecentlyQueuedId] = useState<string | null>(null);
  const [actionFeedback, setActionFeedback] = useState<string | null>(null);

  // Bottom sheet state untuk "+ Simpan ke Playlist" & "Simpan Antrean Jadi Playlist"
  const [playlistSheetSongs, setPlaylistSheetSongs] = useState<Song[] | null>(null);
  const [playlistSheetTitle, setPlaylistSheetTitle] = useState<string>('Simpan ke Playlist');
  const [newPlaylistNameInput, setNewPlaylistNameInput] = useState<string>('');
  const [showCreatePlaylistBar, setShowCreatePlaylistBar] = useState<boolean>(false);
  const [standalonePlaylistName, setStandalonePlaylistName] = useState<string>('');

  const [isStageFullscreen, setIsStageFullscreen] = useState<boolean>(false);
  const stageContainerRef = useRef<HTMLDivElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setIsStageFullscreen(isFullScreenActive());
    return addFullScreenChangeListener((isFull) => {
      setIsStageFullscreen(isFull);
    });
  }, []);

  const showToast = useCallback((message: string) => {
    setActionFeedback(message);
    setTimeout(() => {
      setActionFeedback((prev) => (prev === message ? null : prev));
    }, 2200);
  }, []);

  const handleToggleFullscreen = async () => {
    if (isFullScreenActive()) {
      await exitFullScreen();
    } else {
      await enterFullScreen(stageContainerRef.current || undefined);
    }
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      executeSearch();
    }
  };

  const handleQuickQueue = (song: Song) => {
    addToQueue(song, defaultSingerName, false);
    setRecentlyQueuedId(song.id);
    showToast(`Ditambahkan ke antrean: ${song.title.slice(0, 32)}`);
    setTimeout(() => {
      setRecentlyQueuedId((prev) => (prev === song.id ? null : prev));
    }, 1500);
  };

  const openSaveSongSheet = (song: Song) => {
    setPlaylistSheetSongs([song]);
    setPlaylistSheetTitle('Simpan Lagu ke Playlist');
    setNewPlaylistNameInput('');
  };

  const openSaveQueueAsPlaylistSheet = () => {
    const queueSongs = queue.map((q) => q.song);
    const combined =
      currentSong && !queueSongs.some((s) => s.id === currentSong.id)
        ? [currentSong, ...queueSongs]
        : queueSongs;
    if (combined.length === 0) return;
    setPlaylistSheetSongs(combined);
    setPlaylistSheetTitle(`Simpan ${combined.length} Lagu Antrean`);
    setNewPlaylistNameInput('Antrean Favorit');
  };

  const handleAddSongsToExistingPlaylist = (playlistId: string) => {
    if (!playlistSheetSongs || playlistSheetSongs.length === 0) return;
    let updated = savedPlaylists;
    let addedCount = 0;
    for (const song of playlistSheetSongs) {
      const res = addSongToSavedPlaylist(updated, playlistId, song);
      updated = res.playlists;
      if (res.added) addedCount += 1;
    }
    setSavedPlaylists(updated);
    const targetName = updated.find((p) => p.id === playlistId)?.name || 'Playlist';
    showToast(
      addedCount > 0
        ? `Disimpan ke "${targetName}" (${addedCount} lagu)`
        : `Sudah ada di "${targetName}"`
    );
    setPlaylistSheetSongs(null);
  };

  const handleCreatePlaylistFromSheet = (e?: React.FormEvent, presetName?: string) => {
    e?.preventDefault();
    const targetName = (presetName ?? newPlaylistNameInput).trim();
    if (!targetName || !playlistSheetSongs || playlistSheetSongs.length === 0) return;
    const { playlists, created } = createSavedPlaylist(savedPlaylists, targetName, playlistSheetSongs);
    setSavedPlaylists(playlists);
    setExpandedPlaylistId(created.id);
    setNewPlaylistNameInput('');
    setPlaylistSheetSongs(null);
    showToast(`Playlist "${created.name}" dibuat (${created.songs.length} lagu)`);
  };

  const handleCreateStandalonePlaylist = (e?: React.FormEvent, presetName?: string) => {
    e?.preventDefault();
    const targetName = (presetName ?? standalonePlaylistName).trim();
    if (!targetName) return;
    const { playlists, created } = createSavedPlaylist(
      savedPlaylists,
      targetName,
      currentSong ? [currentSong] : []
    );
    setSavedPlaylists(playlists);
    setExpandedPlaylistId(created.id);
    setStandalonePlaylistName('');
    setShowCreatePlaylistBar(false);
    showToast(
      currentSong
        ? `Playlist "${created.name}" dibuat beserta lagu aktif`
        : `Playlist "${created.name}" berhasil dibuat`
    );
  };

  const handleAddCurrentSongToPlaylist = (playlistId: string) => {
    if (!currentSong) return;
    const { playlists, added } = addSongToSavedPlaylist(savedPlaylists, playlistId, currentSong);
    setSavedPlaylists(playlists);
    const plName = playlists.find((p) => p.id === playlistId)?.name || 'Playlist';
    showToast(added ? `Lagu aktif ditambahkan ke "${plName}"` : `Lagu sudah ada di "${plName}"`);
  };

  const handleRemoveSongFromPlaylist = (playlistId: string, songId: string) => {
    const next = removeSongFromSavedPlaylist(savedPlaylists, playlistId, songId);
    setSavedPlaylists(next);
  };

  const handleDeletePlaylist = (playlistId: string) => {
    const target = savedPlaylists.find((p) => p.id === playlistId);
    const next = deleteSavedPlaylist(savedPlaylists, playlistId);
    setSavedPlaylists(next);
    setConfirmDeletePlaylistId(null);
    if (expandedPlaylistId === playlistId) setExpandedPlaylistId(null);
    if (target) showToast(`Playlist "${target.name}" dihapus`);
  };

  const handlePlayWholePlaylist = (playlist: SavedPlaylist) => {
    if (playlist.songs.length === 0) return;
    playPlaylist(playlist.songs, true);
    showToast(`Memutar "${playlist.name}" (${playlist.songs.length} lagu)`);
  };

  const displayedSongs =
    !searchQuery.trim() && activeCategory === 'hits-indonesia' ? hitsIndonesiaSongs : searchResults;

  return (
    <div className="min-h-screen w-full overflow-x-hidden bg-[#050c1a] text-slate-100 flex flex-col font-sans">
      {/* Compact Sticky Top Bar (~52px) */}
      <header className="sticky top-0 z-30 h-[52px] border-b border-sky-400/15 bg-[#071126]/95 backdrop-blur-md px-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <img
            src="/assets/aistudio/1795037935766_8c0daa07.jpg"
            alt="Logo DISKOMLEKAU"
            referrerPolicy="no-referrer"
            className="h-8 w-8 rounded-full object-cover border border-amber-400/50 shrink-0 bg-[#040a16]"
          />
          <div className="flex items-center gap-1.5 min-w-0">
            <span className="font-display text-sm font-black tracking-tight text-white whitespace-nowrap">
              DISKOMLEK<span className="text-sky-400">AU</span>
            </span>
            <span className="text-slate-500 text-xs shrink-0" aria-hidden="true">
              ·
            </span>
            <span className="text-[11px] font-mono font-semibold text-amber-300 truncate">
              {roomId}
            </span>
          </div>
        </div>

        {/* Switch Mode: Mode Compact vs Mode TV (Full) */}
        <div className="flex items-center gap-1 shrink-0">
          <div
            role="group"
            aria-label="Pilih mode tampilan"
            className="flex items-center rounded-xl bg-[#040a16] border border-sky-400/20 p-0.5"
          >
            <button
              type="button"
              onClick={() => setIsCompactMode(true)}
              className="flex items-center gap-1 rounded-lg bg-amber-400 px-2.5 py-1.5 text-[11px] font-extrabold text-slate-950 whitespace-nowrap shrink-0"
            >
              <Smartphone className="h-3.5 w-3.5" />
              <span>Compact</span>
            </button>
            <button
              type="button"
              onClick={() => setIsCompactMode(false)}
              className="flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[11px] font-bold text-slate-300 hover:text-white transition-colors whitespace-nowrap shrink-0"
              title="Beralih ke tampilan penuh / Mode TV"
            >
              <Tv className="h-3.5 w-3.5 text-sky-400" />
              <span>Mode TV</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Container (Portrait-first, zero horizontal overflow) */}
      <main className="flex-1 w-full max-w-2xl mx-auto px-3 pt-3 pb-24 flex flex-col gap-3.5 min-w-0">
        {/* 1. Area Pemutar Utama (Tetap terisolasi React.memo agar tidak reload saat pindah tab) */}
        <section aria-label="Pemutar Video Karaoke" className="flex flex-col gap-3">
          <CompactVideoStage
            videoId={currentSong?.id || null}
            songTitle={currentSong?.title || ''}
            isPlaying={isPlaying}
            audioVolume={audioVolume}
            isMuted={isMuted}
            setIsPlaying={setIsPlaying}
            handlePlayerEnded={handlePlayerEnded}
            replaceUnembeddableSong={replaceUnembeddableSong}
            notifyPlaybackTime={notifyPlaybackTime}
            skipNextSong={skipNextSong}
            playerRef={playerRef}
            currentSong={currentSong}
            onRequestPickSong={() => {
              setActiveTab('pilih');
              setTimeout(() => searchInputRef.current?.focus(), 80);
            }}
            stageContainerRef={stageContainerRef}
          />

          {/* Now Playing Info + Kontrol Cepat Satu Tangan */}
          <div className="rounded-2xl bg-[#0a1731] border border-sky-400/15 p-3.5 flex flex-col gap-3">
            <div className="flex items-start justify-between gap-2 min-w-0">
              <div className="min-w-0 flex-1">
                <p className="text-[11px] font-semibold text-amber-300 uppercase tracking-wider">
                  {currentSong ? 'Sedang Diputar' : 'Siap Memutar'}
                </p>
                <h1 className="text-base font-bold text-white leading-snug line-clamp-2 mt-0.5">
                  {currentSong ? currentSong.title : 'Pilih lagu karaoke atau playlist'}
                </h1>
                <p className="text-xs text-slate-400 mt-0.5 truncate">
                  {currentSong
                    ? `${currentSong.channelTitle} · Vokalis: ${currentSingerName || defaultSingerName}`
                    : `Vokalis aktif: ${defaultSingerName}`}
                </p>
              </div>

              {currentSong && (
                <button
                  type="button"
                  onClick={() => openSaveSongSheet(currentSong)}
                  className="min-h-[44px] shrink-0 flex items-center gap-1.5 rounded-xl border border-amber-400/40 bg-amber-400/10 px-3 py-2 text-xs font-bold text-amber-300 hover:bg-amber-400/20 active:scale-[0.98] transition whitespace-nowrap"
                >
                  <BookmarkPlus className="h-4 w-4 shrink-0" />
                  <span>+ Playlist</span>
                </button>
              )}
            </div>

            {/* Primary Transport & Fullscreen Controls (Thumb-Friendly >= 44px) */}
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={replayCurrentSong}
                  disabled={!currentSong}
                  aria-label="Ulangi lagu"
                  className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#0f2247] border border-sky-400/20 text-slate-200 hover:text-white active:scale-95 transition disabled:opacity-40"
                >
                  <RotateCcw className="h-5 w-5" />
                </button>

                <button
                  type="button"
                  onClick={() => togglePlayPause()}
                  disabled={!currentSong}
                  aria-label={isPlaying ? 'Jeda lagu' : 'Putar lagu'}
                  className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-tr from-amber-400 to-yellow-300 text-slate-950 shadow-md shadow-amber-500/20 active:scale-95 transition disabled:opacity-40"
                >
                  {isPlaying ? (
                    <Pause className="h-6 w-6 fill-slate-950" />
                  ) : (
                    <Play className="h-6 w-6 fill-slate-950 ml-0.5" />
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => skipNextSong()}
                  disabled={!currentSong && queue.length === 0}
                  aria-label="Lagu berikutnya"
                  className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#0f2247] border border-sky-400/20 text-slate-200 hover:text-white active:scale-95 transition disabled:opacity-40"
                >
                  <SkipForward className="h-5 w-5" />
                </button>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleToggleFullscreen}
                  aria-label="Fullscreen pemutar video"
                  className="flex h-11 items-center gap-1.5 rounded-xl bg-[#0f2247] border border-sky-400/20 px-3 text-xs font-semibold text-sky-200 hover:text-white active:scale-95 transition whitespace-nowrap"
                >
                  {isStageFullscreen ? (
                    <Minimize2 className="h-4 w-4" />
                  ) : (
                    <Maximize2 className="h-4 w-4" />
                  )}
                  <span className="hidden sm:inline">Layar Penuh</span>
                </button>

                <button
                  type="button"
                  onClick={() => setIsTvMode(true)}
                  aria-label="Buka Layar TV Penuh"
                  title="Buka Mode Layar Panggung TV Penuh"
                  className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#0f2247] border border-sky-400/20 text-amber-300 hover:text-white active:scale-95 transition"
                >
                  <Tv className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Volume & Mute Slider */}
            <div className="flex items-center gap-2.5 pt-1 border-t border-sky-400/10">
              <button
                type="button"
                onClick={() => setIsMuted(!isMuted)}
                aria-label={isMuted ? 'Buka suara' : 'Bisukan suara'}
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-sky-300 hover:bg-white/5"
              >
                {isMuted || audioVolume === 0 ? (
                  <VolumeX className="h-5 w-5 text-rose-400" />
                ) : (
                  <Volume2 className="h-5 w-5" />
                )}
              </button>
              <input
                type="range"
                min="0"
                max="100"
                aria-label="Volume musik"
                value={isMuted ? 0 : audioVolume}
                onChange={(e) => {
                  setAudioVolume(Number(e.target.value));
                  if (isMuted) setIsMuted(false);
                }}
                className="flex-1 h-2 accent-amber-400 bg-[#050d1e] rounded-lg cursor-pointer"
              />
              <span className="w-10 text-right text-xs font-mono tabular-nums text-slate-300">
                {isMuted ? '0%' : `${audioVolume}%`}
              </span>
            </div>
          </div>
        </section>

        {/* Feedback Toast Bar */}
        {actionFeedback && (
          <div
            role="status"
            className="rounded-xl border border-emerald-400/30 bg-emerald-950/70 px-3.5 py-2.5 text-xs font-semibold text-emerald-200 flex items-center justify-between gap-2"
          >
            <span className="truncate">{actionFeedback}</span>
            <button
              type="button"
              onClick={() => setActionFeedback(null)}
              className="text-emerald-300 hover:text-white shrink-0"
              aria-label="Tutup notifikasi"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* 2. Konten 3 Tab Utama di Bawah Pemutar */}
        {/* TAB 1: PILIH LAGU (Search + Favorit Hits Indonesia) */}
        {activeTab === 'pilih' && (
          <section aria-label="Pilih Lagu" className="flex flex-col gap-3 min-w-0">
            <form onSubmit={handleSearchSubmit} className="flex flex-col gap-2">
              <div className="flex items-center gap-2">
                <div className="relative flex-1 min-w-0">
                  <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-sky-400" />
                  <input
                    ref={searchInputRef}
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Cari lagu karaoke atau artis..."
                    className="w-full min-h-[44px] rounded-xl border border-sky-400/20 bg-[#0a1731] pl-10 pr-9 py-2.5 text-sm text-white placeholder-slate-400 outline-none focus:border-sky-400"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      aria-label="Hapus pencarian"
                      className="absolute right-2 top-1/2 -translate-y-1/2 flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:text-white"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  )}
                </div>
                <button
                  type="submit"
                  disabled={isSearching || !searchQuery.trim()}
                  className="min-h-[44px] rounded-xl bg-sky-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-sky-400 active:scale-95 transition disabled:opacity-40 whitespace-nowrap shrink-0"
                >
                  {isSearching ? 'Mencari...' : 'Cari'}
                </button>
              </div>

              {/* Filter singkat Karaoke vs Bebas */}
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                <button
                  type="button"
                  onClick={() => setSuffixFilter('karaoke')}
                  className={`min-h-[38px] rounded-lg px-3 py-1.5 text-xs font-semibold transition whitespace-nowrap shrink-0 ${
                    suffixFilter === 'karaoke'
                      ? 'bg-sky-500 text-slate-950'
                      : 'bg-[#0a1731] text-slate-300 border border-sky-400/15'
                  }`}
                >
                  Mode Karaoke
                </button>
                <button
                  type="button"
                  onClick={() => setSuffixFilter('none')}
                  className={`min-h-[38px] rounded-lg px-3 py-1.5 text-xs font-semibold transition whitespace-nowrap shrink-0 ${
                    suffixFilter === 'none'
                      ? 'bg-amber-400 text-slate-950'
                      : 'bg-[#0a1731] text-slate-300 border border-sky-400/15'
                  }`}
                >
                  Semua Video YouTube
                </button>
              </div>
            </form>

            {/* Horizontal Category Quick Picks */}
            <div className="flex items-center gap-2 overflow-x-auto pb-1">
              {CATEGORY_PRESETS.map((cat) => {
                const isSelected = activeCategory === cat.id && !searchQuery.trim();
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => executeSearch(cat.query, cat.id)}
                    className={`min-h-[40px] rounded-xl px-3.5 py-2 text-xs font-bold transition whitespace-nowrap shrink-0 border ${
                      isSelected
                        ? 'bg-amber-400 text-slate-950 border-amber-300'
                        : 'bg-[#0a1731] text-slate-200 border-sky-400/15 hover:border-sky-400/40'
                    }`}
                  >
                    {cat.label}
                  </button>
                );
              })}
            </div>

            {/* Section Header */}
            <div className="flex items-center justify-between gap-2 pt-1">
              <h2 className="font-display text-sm font-bold text-white truncate">
                {!searchQuery.trim() && activeCategory === 'hits-indonesia'
                  ? `Favorit Hits Indonesia (${displayedSongs.length})`
                  : `Daftar Lagu (${displayedSongs.length})`}
              </h2>
              {!searchQuery.trim() && activeCategory === 'hits-indonesia' && (
                <button
                  type="button"
                  onClick={() => refreshHitsIndonesia()}
                  disabled={isRefreshingHits}
                  className="flex items-center gap-1.5 text-xs font-semibold text-sky-300 hover:text-sky-200 whitespace-nowrap shrink-0 py-1 px-2"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${isRefreshingHits ? 'animate-spin' : ''}`} />
                  <span>{isRefreshingHits ? 'Memuat...' : 'Segarkan'}</span>
                </button>
              )}
            </div>

            {searchError && (
              <div className="rounded-xl border border-amber-400/30 bg-amber-950/30 px-3 py-2 text-xs text-amber-200">
                {searchError}
              </div>
            )}

            {/* Song List */}
            {isSearching ? (
              <div className="flex flex-col gap-2">
                {[1, 2, 3, 4].map((i) => (
                  <div
                    key={i}
                    className="h-20 rounded-xl bg-[#0a1731] border border-sky-400/10 animate-pulse"
                  />
                ))}
              </div>
            ) : displayedSongs.length === 0 ? (
              <div className="rounded-2xl border border-sky-400/15 bg-[#0a1731] p-6 text-center">
                <p className="text-sm font-semibold text-slate-200">Lagu belum ditemukan</p>
                <p className="text-xs text-slate-400 mt-1">
                  Coba kata kunci lain atau pilih kategori Favorit Hits Indonesia di atas.
                </p>
              </div>
            ) : (
              <div className="flex flex-col gap-2">
                {displayedSongs.map((song) => {
                  const isAdded = recentlyQueuedId === song.id;
                  return (
                    <div
                      key={song.id}
                      className="rounded-xl bg-[#0a1731] border border-sky-400/15 p-2.5 flex flex-col gap-2.5"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <CompactSongThumbnail src={song.thumbnailUrl} alt={song.title} />
                        <div className="min-w-0 flex-1">
                          <h3 className="text-sm font-semibold text-white leading-snug line-clamp-2">
                            {song.title}
                          </h3>
                          <p className="text-xs text-slate-400 mt-0.5 truncate">
                            {song.channelTitle}
                            {song.duration ? ` · ${song.duration}` : ''}
                          </p>
                        </div>
                      </div>

                      <div className="grid grid-cols-[1fr_1fr_44px] gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            playSongNow(song, defaultSingerName);
                            showToast(`Memutar: ${song.title.slice(0, 32)}`);
                          }}
                          className="min-h-[44px] flex items-center justify-center gap-1.5 rounded-xl bg-amber-400 px-3 text-xs font-extrabold text-slate-950 active:scale-[0.98] transition whitespace-nowrap"
                        >
                          <Play className="h-3.5 w-3.5 fill-slate-950" />
                          <span>Putar Langsung</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleQuickQueue(song)}
                          className={`min-h-[44px] flex items-center justify-center gap-1.5 rounded-xl px-3 text-xs font-bold active:scale-[0.98] transition whitespace-nowrap border ${
                            isAdded
                              ? 'bg-emerald-500/20 border-emerald-400/40 text-emerald-300'
                              : 'bg-[#0f2247] border-sky-400/20 text-sky-200 hover:text-white'
                          }`}
                        >
                          {isAdded ? (
                            <>
                              <Check className="h-3.5 w-3.5" />
                              <span>Di Antrean</span>
                            </>
                          ) : (
                            <>
                              <Plus className="h-3.5 w-3.5" />
                              <span>+ Antrean</span>
                            </>
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={() => openSaveSongSheet(song)}
                          aria-label={`Simpan ${song.title} ke playlist`}
                          title="Simpan ke Playlist"
                          className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl bg-[#0f2247] border border-sky-400/20 text-amber-300 hover:bg-amber-400/15 active:scale-95 transition"
                        >
                          <BookmarkPlus className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {/* TAB 2: ANTREAN (Queue) */}
        {activeTab === 'antrean' && (
          <section aria-label="Antrean Lagu" className="flex flex-col gap-3 min-w-0">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-base font-bold text-white">
                  Antrean Lagu ({queue.length})
                </h2>
                <p className="text-xs text-slate-400">
                  Urutan lagu berikutnya setelah lagu aktif selesai
                </p>
              </div>

              {(queue.length > 0 || currentSong) && (
                <button
                  type="button"
                  onClick={openSaveQueueAsPlaylistSheet}
                  className="min-h-[44px] flex items-center gap-1.5 rounded-xl bg-amber-400 px-3.5 py-2 text-xs font-extrabold text-slate-950 active:scale-[0.98] transition whitespace-nowrap"
                >
                  <BookmarkCheck className="h-4 w-4 shrink-0" />
                  <span>Simpan Antrean Jadi Playlist</span>
                </button>
              )}
            </div>

            {queue.length === 0 ? (
              <div className="rounded-2xl border border-sky-400/15 bg-[#0a1731] p-6 text-center flex flex-col items-center gap-2">
                <ListMusic className="h-9 w-9 text-sky-400/60" />
                <p className="text-sm font-bold text-white">Antrean masih kosong</p>
                <p className="text-xs text-slate-400 max-w-xs">
                  Tambahkan lagu dari tab Pilih Lagu atau putar playlist tersimpan Anda.
                </p>
                <button
                  type="button"
                  onClick={() => setActiveTab('pilih')}
                  className="mt-2 min-h-[44px] rounded-xl bg-sky-500 px-4 py-2 text-xs font-bold text-slate-950 whitespace-nowrap"
                >
                  Cari & Pilih Lagu
                </button>
              </div>
            ) : (
              <>
                <div className="flex flex-col gap-2">
                  {queue.map((item, idx) => (
                    <div
                      key={item.queueId}
                      className="rounded-xl bg-[#0a1731] border border-sky-400/15 p-3 flex items-center gap-2.5 min-w-0"
                    >
                      <span className="w-6 text-center text-xs font-mono tabular-nums font-bold text-amber-300 shrink-0">
                        {String(idx + 1).padStart(2, '0')}
                      </span>

                      <CompactSongThumbnail src={item.song.thumbnailUrl} alt={item.song.title} />

                      <div className="min-w-0 flex-1">
                        <h3 className="text-sm font-semibold text-white leading-snug line-clamp-2">
                          {item.song.title}
                        </h3>
                        <p className="text-xs text-slate-400 truncate mt-0.5">
                          Vokalis: {item.singerName || defaultSingerName}
                        </p>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            playSongNow(item.song, item.singerName || defaultSingerName);
                            removeFromQueue(item.queueId);
                            showToast(`Memutar sekarang: ${item.song.title.slice(0, 28)}`);
                          }}
                          aria-label={`Putar sekarang ${item.song.title}`}
                          title="Putar Sekarang"
                          className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl bg-amber-400 text-slate-950 active:scale-95 transition"
                        >
                          <Play className="h-4 w-4 fill-slate-950" />
                        </button>
                        <button
                          type="button"
                          onClick={() => removeFromQueue(item.queueId)}
                          aria-label={`Hapus ${item.song.title} dari antrean`}
                          title="Hapus dari Antrean"
                          className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl bg-[#0f2247] border border-rose-400/25 text-rose-300 hover:bg-rose-500/20 active:scale-95 transition"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                {queue.length > 1 && (
                  <div className="flex justify-end pt-1">
                    {confirmClearQueue ? (
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setConfirmClearQueue(false)}
                          className="min-h-[40px] rounded-xl border border-slate-600 px-3 text-xs font-semibold text-slate-300"
                        >
                          Batal
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            clearQueue();
                            setConfirmClearQueue(false);
                            showToast('Antrean dikosongkan');
                          }}
                          className="min-h-[40px] rounded-xl bg-rose-600 px-3 text-xs font-bold text-white"
                        >
                          Ya, Kosongkan Semua
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmClearQueue(true)}
                        className="min-h-[40px] rounded-xl px-3 text-xs font-semibold text-rose-300 hover:bg-rose-500/10"
                      >
                        Kosongkan Antrean
                      </button>
                    )}
                  </div>
                )}
              </>
            )}
          </section>
        )}

        {/* TAB 3: PLAYLIST TERSIMPAN (Save Playlist di localStorage) */}
        {activeTab === 'playlist' && (
          <section aria-label="Playlist Tersimpan" className="flex flex-col gap-3 min-w-0">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-base font-bold text-white">
                  Playlist Tersimpan ({savedPlaylists.length})
                </h2>
                <p className="text-xs text-slate-400">
                  Tersimpan pribadi di perangkat Anda
                </p>
              </div>

              <button
                type="button"
                onClick={() => setShowCreatePlaylistBar((prev) => !prev)}
                className="min-h-[44px] flex items-center gap-1.5 rounded-xl bg-amber-400 px-3.5 py-2 text-xs font-extrabold text-slate-950 active:scale-[0.98] transition whitespace-nowrap"
              >
                <FolderPlus className="h-4 w-4 shrink-0" />
                <span>+ Playlist Baru</span>
              </button>
            </div>

            {/* Inline Create Playlist Panel */}
            {showCreatePlaylistBar && (
              <form
                onSubmit={(e) => handleCreateStandalonePlaylist(e)}
                className="rounded-2xl bg-[#0a1731] border border-amber-400/30 p-3.5 flex flex-col gap-3"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-amber-300">Buat Playlist Pribadi Baru</span>
                  <button
                    type="button"
                    onClick={() => setShowCreatePlaylistBar(false)}
                    className="text-slate-400 hover:text-white"
                    aria-label="Tutup form playlist"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={standalonePlaylistName}
                    onChange={(e) => setStandalonePlaylistName(e.target.value)}
                    placeholder="Contoh: Dangdut Asik, Slow Rock..."
                    className="flex-1 min-h-[44px] rounded-xl border border-sky-400/20 bg-[#050d1e] px-3 py-2 text-sm text-white placeholder-slate-400 outline-none focus:border-amber-400"
                  />
                  <button
                    type="submit"
                    disabled={!standalonePlaylistName.trim()}
                    className="min-h-[44px] rounded-xl bg-amber-400 px-4 text-xs font-extrabold text-slate-950 disabled:opacity-40 whitespace-nowrap"
                  >
                    Simpan
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  {PLAYLIST_NAME_SUGGESTIONS.map((name) => (
                    <button
                      key={name}
                      type="button"
                      onClick={() => setStandalonePlaylistName(name)}
                      className="min-h-[34px] rounded-lg border border-sky-400/20 bg-[#0f2247] px-2.5 py-1 text-[11px] font-semibold text-sky-200 hover:border-amber-400/50"
                    >
                      {name}
                    </button>
                  ))}
                </div>
              </form>
            )}

            {savedPlaylists.length === 0 ? (
              <div className="rounded-2xl border border-sky-400/15 bg-[#0a1731] p-6 text-center flex flex-col items-center gap-2">
                <BookmarkCheck className="h-9 w-9 text-amber-400/70" />
                <p className="text-sm font-bold text-white">Belum ada playlist tersimpan</p>
                <p className="text-xs text-slate-400 max-w-xs">
                  Buat playlist seperti &ldquo;Dangdut Asik&rdquo;, &ldquo;Slow Rock&rdquo;, atau simpan lagu dari pemutar dan antrean.
                </p>
                <div className="flex flex-wrap justify-center gap-2 mt-2">
                  {['Dangdut Asik', 'Slow Rock', 'Favorit Pribadi'].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => handleCreateStandalonePlaylist(undefined, preset)}
                      className="min-h-[40px] rounded-xl border border-amber-400/30 bg-[#0f2247] px-3 py-2 text-xs font-bold text-amber-300 hover:bg-amber-400/15"
                    >
                      + Buat &ldquo;{preset}&rdquo;
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="flex flex-col gap-2.5">
                {savedPlaylists.map((playlist) => {
                  const isExpanded = expandedPlaylistId === playlist.id;
                  const isConfirmingDelete = confirmDeletePlaylistId === playlist.id;
                  const hasCurrentSong =
                    Boolean(currentSong) && playlist.songs.some((s) => s.id === currentSong?.id);

                  return (
                    <div
                      key={playlist.id}
                      className="rounded-2xl bg-[#0a1731] border border-sky-400/15 overflow-hidden"
                    >
                      <div className="p-3.5 flex items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedPlaylistId(isExpanded ? null : playlist.id)
                          }
                          className="min-w-0 flex-1 text-left flex items-center gap-2"
                        >
                          <div className="min-w-0 flex-1">
                            <h3 className="text-sm font-bold text-white truncate">
                              {playlist.name}
                            </h3>
                            <p className="text-xs text-slate-400 tabular-nums mt-0.5">
                              {playlist.songs.length} lagu · Ketuk untuk lihat isi
                            </p>
                          </div>
                          {isExpanded ? (
                            <ChevronUp className="h-4 w-4 text-slate-400 shrink-0" />
                          ) : (
                            <ChevronDown className="h-4 w-4 text-slate-400 shrink-0" />
                          )}
                        </button>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            disabled={playlist.songs.length === 0}
                            onClick={() => handlePlayWholePlaylist(playlist)}
                            className="min-h-[44px] flex items-center gap-1.5 rounded-xl bg-amber-400 px-3 py-2 text-xs font-extrabold text-slate-950 active:scale-95 transition disabled:opacity-40 whitespace-nowrap"
                          >
                            <Play className="h-3.5 w-3.5 fill-slate-950" />
                            <span>Putar Semua</span>
                          </button>

                          {isConfirmingDelete ? (
                            <button
                              type="button"
                              onClick={() => handleDeletePlaylist(playlist.id)}
                              className="min-h-[44px] rounded-xl bg-rose-600 px-3 text-xs font-bold text-white whitespace-nowrap"
                            >
                              Hapus?
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeletePlaylistId(playlist.id)}
                              aria-label={`Hapus playlist ${playlist.name}`}
                              className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl bg-[#0f2247] border border-rose-400/20 text-rose-300 hover:bg-rose-500/15"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          )}
                        </div>
                      </div>

                      {isExpanded && (
                        <div className="border-t border-sky-400/10 bg-[#071126] p-3 flex flex-col gap-2">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            {currentSong && (
                              <button
                                type="button"
                                disabled={hasCurrentSong}
                                onClick={() => handleAddCurrentSongToPlaylist(playlist.id)}
                                className="min-h-[40px] flex items-center gap-1.5 rounded-xl border border-sky-400/25 bg-[#0f2247] px-3 py-1.5 text-xs font-semibold text-sky-200 disabled:opacity-50"
                              >
                                <Plus className="h-3.5 w-3.5" />
                                <span>
                                  {hasCurrentSong
                                    ? 'Lagu aktif sudah ada di playlist'
                                    : '+ Tambah Lagu yang Sedang Diputar'}
                                </span>
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => setActiveTab('pilih')}
                              className="min-h-[40px] text-xs font-semibold text-amber-300 hover:underline px-2"
                            >
                              + Cari lagu untuk ditambahkan
                            </button>
                          </div>

                          {playlist.songs.length === 0 ? (
                            <p className="text-xs text-slate-400 py-2">
                              Playlist ini masih kosong. Simpan lagu dari tab Pilih Lagu atau pemutar utama.
                            </p>
                          ) : (
                            <div className="flex flex-col gap-1.5">
                              {playlist.songs.map((song, sIdx) => (
                                <div
                                  key={song.id}
                                  className="flex items-center gap-2.5 rounded-xl bg-[#0a1731] p-2 border border-sky-400/10"
                                >
                                  <span className="w-5 text-center text-[11px] font-mono tabular-nums text-slate-400 shrink-0">
                                    {sIdx + 1}
                                  </span>
                                  <div className="min-w-0 flex-1">
                                    <p className="text-xs font-semibold text-white truncate">
                                      {song.title}
                                    </p>
                                    <p className="text-[11px] text-slate-400 truncate">
                                      {song.channelTitle}
                                    </p>
                                  </div>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      playSongNow(song, defaultSingerName);
                                      showToast(`Memutar: ${song.title.slice(0, 28)}`);
                                    }}
                                    aria-label={`Putar ${song.title}`}
                                    className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg bg-amber-400 text-slate-950"
                                  >
                                    <Play className="h-3.5 w-3.5 fill-slate-950" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleQuickQueue(song)}
                                    aria-label={`Tambah ${song.title} ke antrean`}
                                    className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg bg-[#0f2247] text-sky-200"
                                  >
                                    <Plus className="h-4 w-4" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleRemoveSongFromPlaylist(playlist.id, song.id)
                                    }
                                    aria-label={`Hapus ${song.title} dari playlist`}
                                    className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-rose-300 hover:bg-rose-500/15"
                                  >
                                    <X className="h-4 w-4" />
                                  </button>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        )}
      </main>

      {/* Thin Non-Blocking Smart MC Toast */}
      <CompactSmartMcToast />

      {/* Bottom Sheet: Simpan ke Playlist */}
      {playlistSheetSongs && playlistSheetSongs.length > 0 && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-sm"
          onClick={() => setPlaylistSheetSongs(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={playlistSheetTitle}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg rounded-t-3xl sm:rounded-2xl border border-sky-400/25 bg-[#09152d] p-4 pb-6 flex flex-col gap-3.5 max-h-[82vh] overflow-y-auto"
          >
            <div className="w-10 h-1.5 rounded-full bg-slate-600 mx-auto sm:hidden" />

            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <h2 className="font-display text-base font-bold text-white">
                  {playlistSheetTitle}
                </h2>
                <p className="text-xs text-slate-400 truncate mt-0.5">
                  {playlistSheetSongs.length === 1
                    ? playlistSheetSongs[0].title
                    : `${playlistSheetSongs.length} lagu siap disimpan`}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPlaylistSheetSongs(null)}
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-400 hover:bg-white/10 hover:text-white"
                aria-label="Tutup modal simpan playlist"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Daftar Playlist Tersimpan untuk 1-Tap Simpan */}
            {savedPlaylists.length > 0 && (
              <div className="flex flex-col gap-1.5">
                <p className="text-xs font-semibold text-slate-300">Pilih Playlist Tersimpan:</p>
                {savedPlaylists.map((pl) => (
                  <button
                    key={pl.id}
                    type="button"
                    onClick={() => handleAddSongsToExistingPlaylist(pl.id)}
                    className="min-h-[48px] w-full flex items-center justify-between gap-3 rounded-xl border border-sky-400/20 bg-[#0d1e3f] px-3.5 py-2.5 text-left hover:border-amber-400/50 active:scale-[0.99] transition"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-white truncate">{pl.name}</p>
                      <p className="text-[11px] text-slate-400 tabular-nums">
                        {pl.songs.length} lagu
                      </p>
                    </div>
                    <span className="text-xs font-bold text-amber-300 shrink-0">+ Tambah</span>
                  </button>
                ))}
              </div>
            )}

            {/* Buat Playlist Baru Langsung */}
            <form
              onSubmit={(e) => handleCreatePlaylistFromSheet(e)}
              className="flex flex-col gap-2.5 pt-2 border-t border-sky-400/15"
            >
              <label className="text-xs font-semibold text-amber-300">
                Atau Buat Playlist Baru:
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={newPlaylistNameInput}
                  onChange={(e) => setNewPlaylistNameInput(e.target.value)}
                  placeholder="Nama playlist baru..."
                  className="flex-1 min-h-[44px] rounded-xl border border-sky-400/25 bg-[#050d1e] px-3 py-2 text-sm text-white placeholder-slate-400 outline-none focus:border-amber-400"
                />
                <button
                  type="submit"
                  disabled={!newPlaylistNameInput.trim()}
                  className="min-h-[44px] rounded-xl bg-amber-400 px-4 text-xs font-extrabold text-slate-950 disabled:opacity-40 whitespace-nowrap"
                >
                  Buat & Simpan
                </button>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {PLAYLIST_NAME_SUGGESTIONS.slice(0, 3).map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => handleCreatePlaylistFromSheet(undefined, preset)}
                    className="min-h-[36px] rounded-lg border border-sky-400/20 bg-[#0f2247] px-2.5 py-1 text-[11px] font-semibold text-sky-200 hover:border-amber-400/50"
                  >
                    + {preset}
                  </button>
                ))}
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Fixed Bottom Thumb Navigation Bar (3 Tab Utama, <= 60px) */}
      <nav
        aria-label="Navigasi utama Mode Compact"
        className="fixed bottom-0 left-0 right-0 z-30 h-[60px] border-t border-sky-400/20 bg-[#071126]/95 backdrop-blur-md"
      >
        <div className="mx-auto grid h-full max-w-2xl grid-cols-3 items-center">
          <button
            type="button"
            onClick={() => setActiveTab('pilih')}
            className={`flex h-full flex-col items-center justify-center gap-0.5 transition-colors ${
              activeTab === 'pilih' ? 'text-amber-400' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Search className="h-5 w-5" />
            <span className="text-[11px] font-bold whitespace-nowrap">Pilih Lagu</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('antrean')}
            className={`relative flex h-full flex-col items-center justify-center gap-0.5 transition-colors ${
              activeTab === 'antrean' ? 'text-amber-400' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <div className="relative">
              <ListMusic className="h-5 w-5" />
              {queue.length > 0 && (
                <span className="absolute -right-3 -top-1 rounded-full bg-sky-500 px-1.5 text-[10px] font-black tabular-nums text-slate-950">
                  {queue.length}
                </span>
              )}
            </div>
            <span className="text-[11px] font-bold whitespace-nowrap">Antrean</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('playlist')}
            className={`relative flex h-full flex-col items-center justify-center gap-0.5 transition-colors ${
              activeTab === 'playlist' ? 'text-amber-400' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <div className="relative">
              <BookmarkCheck className="h-5 w-5" />
              {savedPlaylists.length > 0 && (
                <span className="absolute -right-3 -top-1 rounded-full bg-amber-400 px-1.5 text-[10px] font-black tabular-nums text-slate-950">
                  {savedPlaylists.length}
                </span>
              )}
            </div>
            <span className="text-[11px] font-bold whitespace-nowrap">Playlist</span>
          </button>
        </div>
      </nav>
    </div>
  );
};
