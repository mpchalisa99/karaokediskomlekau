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
  Disc3,
  Palette,
  Headphones,
  Lock,
  Unlock,
} from 'lucide-react';
import { useKaraoke } from '../context/KaraokeContext';
import { Song, SavedPlaylist, CompactTheme, THEMES } from '../types/karaoke';
import { CATEGORY_PRESETS } from '../services/youtube';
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
import { compactBackgroundEngine } from '../utils/backgroundPlayback';

const SLIDE_LABELS = ['Pemutar', 'Pilih Lagu', 'Antrean', 'Playlist'] as const;
const BG_PLAYBACK_STORAGE_KEY = 'diskomlekau_compact_bg_play_v1';
const POCKET_UNLOCK_HOLD_MS = 1600;

declare global {
  interface Window {
    YT: any;
    onYouTubeIframeAPIReady: () => void;
  }
}

/**
 * Target DOM iframe YouTube terisolasi penuh dengan React.memo.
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
  playbackNonce: number;
  songTitle: string;
  isPlaying: boolean;
  audioVolume: number;
  isMuted: boolean;
  backgroundPlaybackEnabled: boolean;
  explicitUserPauseRef: React.MutableRefObject<boolean>;
  setIsPlaying: (playing: boolean) => void;
  handlePlayerEnded: () => void;
  replaceUnembeddableSong: (failedSong?: Song | null, errorCode?: number) => Promise<void>;
  notifyPlaybackTime: (currentTime: number, totalDuration?: number, isRealPlayerTime?: boolean) => void;
  skipNextSong: () => void;
  playerRef: React.MutableRefObject<any>;
  currentSong: Song | null;
  onRequestPickSong: () => void;
  stageContainerRef: React.RefObject<HTMLDivElement | null>;
  theme: typeof THEMES['militer'];
}

const CompactVideoStage = React.memo<CompactVideoStageProps>(
  ({
    videoId,
    playbackNonce,
    isPlaying,
    audioVolume,
    isMuted,
    backgroundPlaybackEnabled,
    explicitUserPauseRef,
    setIsPlaying,
    handlePlayerEnded,
    replaceUnembeddableSong,
    notifyPlaybackTime,
    skipNextSong,
    playerRef,
    currentSong,
    onRequestPickSong,
    stageContainerRef,
    theme,
  }) => {
    const internalPlayerRef = useRef<any>(null);
    const loadedVideoIdRef = useRef<string | null>(null);
    const loadedPlaybackNonceRef = useRef<number>(playbackNonce);
    const isTransitioningRef = useRef<boolean>(false);
    const transitionTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const endPauseFallbackTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const bgResumeTimersRef = useRef<ReturnType<typeof setTimeout>[]>([]);
    const lastHiddenTransitionAtRef = useRef<number>(0);
    const lastBgNudgeAtRef = useRef<number>(0);
    const isPlayingRef = useRef<boolean>(isPlaying);
    const backgroundPlaybackEnabledRef = useRef<boolean>(backgroundPlaybackEnabled);
    const currentSongRef = useRef<Song | null>(currentSong);
    const audioVolumeRef = useRef<number>(audioVolume);
    const isMutedRef = useRef<boolean>(isMuted);
    const handlePlayerEndedRef = useRef(handlePlayerEnded);
    const replaceUnembeddableSongRef = useRef(replaceUnembeddableSong);
    const notifyPlaybackTimeRef = useRef(notifyPlaybackTime);
    const setIsPlayingRef = useRef(setIsPlaying);

    // Sinkronkan ref secara langsung saat render agar initPlayer & event listener tidak membaca nilai lama
    isPlayingRef.current = isPlaying;
    backgroundPlaybackEnabledRef.current = backgroundPlaybackEnabled;
    currentSongRef.current = currentSong;
    audioVolumeRef.current = audioVolume;
    isMutedRef.current = isMuted;
    handlePlayerEndedRef.current = handlePlayerEnded;
    replaceUnembeddableSongRef.current = replaceUnembeddableSong;
    notifyPlaybackTimeRef.current = notifyPlaybackTime;
    setIsPlayingRef.current = setIsPlaying;

    const [isPlayerReady, setIsPlayerReady] = useState(false);
    const [playerError, setPlayerError] = useState<string | null>(null);

    const clearBgResumeTimers = useCallback(() => {
      bgResumeTimersRef.current.forEach((t) => clearTimeout(t));
      bgResumeTimersRef.current = [];
    }, []);

    const resumePlayerInBackground = useCallback(() => {
      if (!backgroundPlaybackEnabledRef.current || explicitUserPauseRef.current || !isPlayingRef.current) {
        return;
      }
      compactBackgroundEngine.reinforceIfPlaying();
      try {
        const p = internalPlayerRef.current;
        if (p) {
          const st = p.getPlayerState?.();
          if (st !== 0 && st !== 1 && st !== 3) {
            if (!isMutedRef.current) {
              p.unMute?.();
              p.setVolume?.(audioVolumeRef.current);
            }
            p.playVideo?.();
          }
        }
      } catch {}

      try {
        const targetContainer = document.getElementById('compact-yt-iframe-target');
        const iframe =
          targetContainer?.tagName === 'IFRAME'
            ? (targetContainer as HTMLIFrameElement)
            : (targetContainer?.querySelector?.('iframe') as HTMLIFrameElement | null);
        if (iframe?.contentWindow) {
          iframe.contentWindow.postMessage(
            JSON.stringify({ event: 'command', func: isMutedRef.current ? 'mute' : 'unMute', args: [] }),
            '*'
          );
          iframe.contentWindow.postMessage(
            JSON.stringify({ event: 'command', func: 'setVolume', args: [audioVolumeRef.current] }),
            '*'
          );
          iframe.contentWindow.postMessage(
            JSON.stringify({ event: 'command', func: 'playVideo', args: [] }),
            '*'
          );
        }
      } catch {}
    }, [explicitUserPauseRef]);

    const scheduleBgResumeRetries = useCallback(() => {
      clearBgResumeTimers();
      const delays = [40, 180, 500, 1100, 2200];
      delays.forEach((delay) => {
        const timer = setTimeout(() => {
          resumePlayerInBackground();
        }, delay);
        bgResumeTimersRef.current.push(timer);
      });
    }, [clearBgResumeTimers, resumePlayerInBackground]);

    const beginTrackTransition = useCallback(() => {
      isTransitioningRef.current = true;
      if (transitionTimerRef.current) {
        clearTimeout(transitionTimerRef.current);
      }
      if (endPauseFallbackTimerRef.current) {
        clearTimeout(endPauseFallbackTimerRef.current);
        endPauseFallbackTimerRef.current = null;
      }
      transitionTimerRef.current = setTimeout(() => {
        isTransitioningRef.current = false;
        transitionTimerRef.current = null;
      }, 1800);
    }, []);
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
                isTransitioningRef.current = false;
                clearBgResumeTimers();
                if (transitionTimerRef.current) {
                  clearTimeout(transitionTimerRef.current);
                  transitionTimerRef.current = null;
                }
                if (endPauseFallbackTimerRef.current) {
                  clearTimeout(endPauseFallbackTimerRef.current);
                  endPauseFallbackTimerRef.current = null;
                }
                handlePlayerEndedRef.current();
              } else if (event.data === 1) {
                isTransitioningRef.current = false;
                explicitUserPauseRef.current = false;
                clearBgResumeTimers();
                if (transitionTimerRef.current) {
                  clearTimeout(transitionTimerRef.current);
                  transitionTimerRef.current = null;
                }
                if (endPauseFallbackTimerRef.current) {
                  clearTimeout(endPauseFallbackTimerRef.current);
                  endPauseFallbackTimerRef.current = null;
                }
                setPlayerError(null);
                setIsPlayingRef.current(true);
                if (backgroundPlaybackEnabledRef.current) {
                  compactBackgroundEngine.setPlaying(true);
                }
              } else if (event.data === 2) {
                // Abaikan state PAUSED transien saat perpindahan lagu / replay
                if (isTransitioningRef.current) {
                  return;
                }
                // Di browser HP, YouTube sering mengirim PAUSED (2) sesaat di akhir video sebelum ENDED (0).
                // Jangan set isPlaying=false atau memanggil pauseVideo() bila durasi sudah di ujung akhir lagu.
                let cur = 0;
                let dur = 0;
                try {
                  cur = Number(event.target?.getCurrentTime?.() || 0);
                  dur = Number(event.target?.getDuration?.() || 0);
                } catch {}
                if (dur > 15 && cur >= dur - 1.0) {
                  if (endPauseFallbackTimerRef.current) {
                    clearTimeout(endPauseFallbackTimerRef.current);
                  }
                  endPauseFallbackTimerRef.current = setTimeout(() => {
                    endPauseFallbackTimerRef.current = null;
                    try {
                      const p = internalPlayerRef.current;
                      const st = p?.getPlayerState?.();
                      const c = Number(p?.getCurrentTime?.() || 0);
                      const d = Number(p?.getDuration?.() || 0);
                      if (st === 0 || (st === 2 && d > 15 && c >= d - 1.0)) {
                        handlePlayerEndedRef.current();
                      }
                    } catch {}
                  }, 500);
                  return;
                }

                // Perisai Background & Layar Mati: cegah jeda paksa dari sistem ketika layar ditutup atau aplikasi di-minimize
                const isBackgroundState =
                  typeof document !== 'undefined' &&
                  (document.hidden ||
                    document.visibilityState === 'hidden' ||
                    Date.now() - lastHiddenTransitionAtRef.current < 3500);
                if (
                  backgroundPlaybackEnabledRef.current &&
                  !explicitUserPauseRef.current &&
                  isPlayingRef.current &&
                  isBackgroundState
                ) {
                  resumePlayerInBackground();
                  scheduleBgResumeRetries();
                  return;
                }

                explicitUserPauseRef.current = true;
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
        clearBgResumeTimers();
        if (transitionTimerRef.current) {
          clearTimeout(transitionTimerRef.current);
          transitionTimerRef.current = null;
        }
        if (endPauseFallbackTimerRef.current) {
          clearTimeout(endPauseFallbackTimerRef.current);
          endPauseFallbackTimerRef.current = null;
        }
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
    }, [initPlayer, playerRef, clearBgResumeTimers]);

    // Listener perubahan visibilitas layar / minimize agar musik tetap berjalan saat layar ditutup
    useEffect(() => {
      const handleVisibilityChange = () => {
        if (document.visibilityState === 'hidden') {
          lastHiddenTransitionAtRef.current = Date.now();
          if (
            backgroundPlaybackEnabledRef.current &&
            isPlayingRef.current &&
            !explicitUserPauseRef.current
          ) {
            compactBackgroundEngine.reinforceIfPlaying();
            try {
              internalPlayerRef.current?.setPlaybackQuality?.('small');
            } catch {}
            resumePlayerInBackground();
            scheduleBgResumeRetries();
          }
        } else if (document.visibilityState === 'visible') {
          try {
            internalPlayerRef.current?.setPlaybackQuality?.('medium');
          } catch {}
          if (isPlayingRef.current && !explicitUserPauseRef.current) {
            resumePlayerInBackground();
          }
        }
      };

      const handlePageHideOrBlur = () => {
        lastHiddenTransitionAtRef.current = Date.now();
        if (
          backgroundPlaybackEnabledRef.current &&
          isPlayingRef.current &&
          !explicitUserPauseRef.current
        ) {
          compactBackgroundEngine.reinforceIfPlaying();
          resumePlayerInBackground();
          scheduleBgResumeRetries();
        }
      };

      document.addEventListener('visibilitychange', handleVisibilityChange);
      window.addEventListener('pagehide', handlePageHideOrBlur);
      window.addEventListener('blur', handlePageHideOrBlur);
      return () => {
        document.removeEventListener('visibilitychange', handleVisibilityChange);
        window.removeEventListener('pagehide', handlePageHideOrBlur);
        window.removeEventListener('blur', handlePageHideOrBlur);
      };
    }, [resumePlayerInBackground, scheduleBgResumeRetries]);

    useEffect(() => {
      if (videoId) {
        setPlayerError(null);
        if (!internalPlayerRef.current) {
          beginTrackTransition();
          initPlayer();
        } else if (
          isPlayerReady &&
          (loadedVideoIdRef.current !== videoId || loadedPlaybackNonceRef.current !== playbackNonce)
        ) {
          beginTrackTransition();
          loadedVideoIdRef.current = videoId;
          loadedPlaybackNonceRef.current = playbackNonce;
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
        loadedPlaybackNonceRef.current = playbackNonce;
        setPlayerError(null);
        if (internalPlayerRef.current && isPlayerReady) {
          try {
            internalPlayerRef.current.stopVideo?.();
          } catch {}
        }
      }
    }, [videoId, playbackNonce, isPlayerReady, initPlayer, beginTrackTransition]);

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
          explicitUserPauseRef.current = false;
          internalPlayerRef.current.playVideo?.();
        } else if (!isPlaying && state === 1 && !isTransitioningRef.current) {
          const cur = Number(internalPlayerRef.current.getCurrentTime?.() || 0);
          const dur = Number(internalPlayerRef.current.getDuration?.() || 0);
          // Jangan pause player jika sudah di ujung akhir lagu agar event ENDED tetap terpicu alami
          if (!(dur > 15 && cur >= dur - 1.0)) {
            explicitUserPauseRef.current = true;
            clearBgResumeTimers();
            internalPlayerRef.current.pauseVideo?.();
          }
        }
      } catch {}
    }, [isPlaying, isPlayerReady, explicitUserPauseRef, clearBgResumeTimers]);

    useEffect(() => {
      if (!isPlaying || !isPlayerReady || !internalPlayerRef.current) return;
      const timer = setInterval(() => {
        try {
          const p = internalPlayerRef.current;
          if (!p) return;
          const state = p.getPlayerState?.();
          const cur = p.getCurrentTime?.();
          const dur = p.getDuration?.();
          if (state === 0) {
            handlePlayerEndedRef.current();
            return;
          }
          if (state === 2 && typeof cur === 'number' && typeof dur === 'number' && dur > 15 && cur >= dur - 1.0) {
            handlePlayerEndedRef.current();
            return;
          }
          if (
            backgroundPlaybackEnabledRef.current &&
            !explicitUserPauseRef.current &&
            (state === 2 || state === 5 || state === -1) &&
            (document.hidden || Date.now() - lastHiddenTransitionAtRef.current < 3500)
          ) {
            const now = Date.now();
            if (now - lastBgNudgeAtRef.current > 1800) {
              lastBgNudgeAtRef.current = now;
              resumePlayerInBackground();
            }
            return;
          }
          if (state === 1 && typeof cur === 'number' && cur > 0) {
            const validDur = typeof dur === 'number' && dur > 15 ? dur : undefined;
            notifyPlaybackTimeRef.current(cur, validDur, true);
            if (backgroundPlaybackEnabledRef.current) {
              compactBackgroundEngine.updatePositionState(cur, validDur);
            }
          }
        } catch {}
      }, 1000);
      return () => clearInterval(timer);
    }, [isPlaying, isPlayerReady, explicitUserPauseRef, resumePlayerInBackground]);

    return (
      <div
        ref={stageContainerRef}
        className={`relative aspect-video w-full shrink-0 overflow-hidden rounded-2xl bg-black border ${theme.border} shadow-xl shadow-black/40`}
      >
        <MemoizedCompactYouTubeTarget hidden={!videoId} />

        {!videoId && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-gradient-to-b from-black/80 to-black px-5 text-center">
            <div className={`flex h-12 w-12 items-center justify-center rounded-2xl ${theme.surface} border ${theme.border} mb-3`}>
              <Music2 className={`h-6 w-6 ${theme.accent}`} />
            </div>
            <p className={`text-sm font-bold ${theme.text}`}>Belum ada lagu diputar</p>
            <p className={`text-xs ${theme.subText} mt-1 max-w-xs`}>
              Geser ke kanan atau ketuk tombol di bawah untuk memilih lagu dan playlist.
            </p>
            <button
              type="button"
              onClick={onRequestPickSong}
              className={`mt-3 min-h-[44px] rounded-xl ${theme.primaryBtn} px-4 py-2 text-xs font-extrabold active:scale-[0.98] transition-transform whitespace-nowrap`}
            >
              Pilih Lagu Sekarang
            </button>
          </div>
        )}

        {playerError && (
          <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-black/95 p-4 text-center">
            <p className={`text-xs font-semibold ${theme.accent}`}>{playerError}</p>
            <button
              type="button"
              onClick={skipNextSong}
              className={`mt-3 min-h-[44px] rounded-xl ${theme.primaryBtn} px-4 py-2 text-xs font-extrabold whitespace-nowrap`}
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
    prev.playbackNonce === next.playbackNonce &&
    prev.songTitle === next.songTitle &&
    prev.isPlaying === next.isPlaying &&
    prev.audioVolume === next.audioVolume &&
    prev.isMuted === next.isMuted &&
    prev.backgroundPlaybackEnabled === next.backgroundPlaybackEnabled &&
    prev.theme === next.theme
);

interface CompactSongThumbnailProps {
  src: string;
  alt: string;
  theme: typeof THEMES['militer'];
}

const CompactSongThumbnail: React.FC<CompactSongThumbnailProps> = ({ src, alt, theme }) => {
  const [hasError, setHasError] = useState(false);

  if (hasError || !src) {
    return (
      <div className={`flex h-12 w-20 shrink-0 items-center justify-center rounded-xl ${theme.surface} border ${theme.border}`}>
        <Music2 className={`h-5 w-5 ${theme.accent}`} />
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
      className={`h-12 w-20 shrink-0 rounded-xl object-cover bg-black border ${theme.border}`}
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
    setPlaybackPlaying,
    togglePlayPause,
    skipNextSong,
    replayCurrentSong,
    replaceUnembeddableSong,
    handlePlayerEnded,
    notifyPlaybackTime,
    playbackNonce,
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
    appTheme,
    setAppTheme,
  } = useKaraoke();

  const [showThemePicker, setShowThemePicker] = useState<boolean>(false);

  const theme = THEMES[appTheme] || THEMES.militer;

  const handleThemeChange = (newTheme: CompactTheme) => {
    setAppTheme(newTheme);
    setShowThemePicker(false);
  };

  // 0: Pemutar, 1: Pilih Lagu, 2: Antrean, 3: Playlist
  const [activeSlide, setActiveSlide] = useState<number>(0);
  const [dragOffsetPx, setDragOffsetPx] = useState<number>(0);
  const [isDragging, setIsDragging] = useState<boolean>(false);

  const touchStartRef = useRef<{ x: number; y: number; time: number } | null>(null);
  const swipeLockRef = useRef<'none' | 'horizontal' | 'vertical' | 'ignored'>('none');

  const [savedPlaylists, setSavedPlaylists] = useState<SavedPlaylist[]>(() => loadSavedPlaylists());
  const [expandedPlaylistId, setExpandedPlaylistId] = useState<string | null>(null);
  const [confirmDeletePlaylistId, setConfirmDeletePlaylistId] = useState<string | null>(null);
  const [confirmClearQueue, setConfirmClearQueue] = useState(false);
  const [recentlyQueuedId, setRecentlyQueuedId] = useState<string | null>(null);
  const [actionFeedback, setActionFeedback] = useState<string | null>(null);

  const [playlistSheetSongs, setPlaylistSheetSongs] = useState<Song[] | null>(null);
  const [playlistSheetTitle, setPlaylistSheetTitle] = useState<string>('Simpan ke Playlist');
  const [newPlaylistNameInput, setNewPlaylistNameInput] = useState<string>('');
  const [showCreatePlaylistBar, setShowCreatePlaylistBar] = useState<boolean>(false);
  const [standalonePlaylistName, setStandalonePlaylistName] = useState<string>('');

  const [isStageFullscreen, setIsStageFullscreen] = useState<boolean>(false);
  const [backgroundPlaybackEnabled, setBackgroundPlaybackEnabled] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem(BG_PLAYBACK_STORAGE_KEY);
      return saved === null ? true : saved === 'true';
    } catch {
      return true;
    }
  });
  const explicitUserPauseRef = useRef<boolean>(false);
  const [isPocketLocked, setIsPocketLocked] = useState<boolean>(false);
  const [unlockProgress, setUnlockProgress] = useState<number>(0);
  const [isHoldingUnlock, setIsHoldingUnlock] = useState<boolean>(false);
  const unlockRafRef = useRef<number | null>(null);
  const unlockStartAtRef = useRef<number>(0);
  const stageContainerRef = useRef<HTMLDivElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setIsStageFullscreen(isFullScreenActive());
    return addFullScreenChangeListener((isFull) => {
      setIsStageFullscreen(isFull);
    });
  }, []);

  // Buka kunci audio latar pada interaksi sentuh/klik pertama di Mode Compact
  useEffect(() => {
    if (!backgroundPlaybackEnabled) return;
    const handleFirstUnlock = () => {
      compactBackgroundEngine.unlock();
    };
    window.addEventListener('pointerdown', handleFirstUnlock, { passive: true, once: true });
    window.addEventListener('touchstart', handleFirstUnlock, { passive: true, once: true });
    return () => {
      window.removeEventListener('pointerdown', handleFirstUnlock);
      window.removeEventListener('touchstart', handleFirstUnlock);
    };
  }, [backgroundPlaybackEnabled]);

  // Sinkronkan MediaSession metadata (layar kunci & notifikasi sistem HP) saat lagu berubah
  useEffect(() => {
    if (!backgroundPlaybackEnabled) {
      compactBackgroundEngine.updateMetadata({ song: null });
      return;
    }
    compactBackgroundEngine.updateMetadata({
      song: currentSong,
      singerName: currentSingerName || defaultSingerName,
    });
  }, [backgroundPlaybackEnabled, currentSong, currentSingerName, defaultSingerName]);

  // Sinkronkan status keep-alive audio & playbackState MediaSession
  useEffect(() => {
    if (!backgroundPlaybackEnabled || !currentSong) {
      compactBackgroundEngine.setPlaying(false);
      return;
    }
    compactBackgroundEngine.setPlaying(isPlaying);
  }, [backgroundPlaybackEnabled, isPlaying, currentSong]);

  // Daftarkan kontrol Layar Kunci / Headphone / Notifikasi Sistem
  useEffect(() => {
    if (!backgroundPlaybackEnabled) {
      compactBackgroundEngine.registerHandlers(null);
      return;
    }
    compactBackgroundEngine.registerHandlers({
      onPlay: () => {
        explicitUserPauseRef.current = false;
        compactBackgroundEngine.unlock();
        setPlaybackPlaying(true, true);
        compactBackgroundEngine.setPlaying(true);
        try {
          playerRef.current?.playVideo?.();
        } catch {}
      },
      onPause: () => {
        explicitUserPauseRef.current = true;
        compactBackgroundEngine.setPlaying(false);
        setPlaybackPlaying(false, true);
        try {
          playerRef.current?.pauseVideo?.();
        } catch {}
      },
      onNextTrack: () => {
        explicitUserPauseRef.current = false;
        compactBackgroundEngine.unlock();
        skipNextSong();
      },
      onPreviousTrack: () => {
        explicitUserPauseRef.current = false;
        compactBackgroundEngine.unlock();
        replayCurrentSong();
      },
      onSeekTo: (seekTime) => {
        try {
          playerRef.current?.seekTo?.(seekTime, true);
          const dur = playerRef.current?.getDuration?.();
          compactBackgroundEngine.updatePositionState(seekTime, typeof dur === 'number' && dur > 15 ? dur : undefined);
        } catch {}
      },
      onSeekBy: (offsetSeconds) => {
        try {
          const cur = Number(playerRef.current?.getCurrentTime?.() || 0);
          const dur = Number(playerRef.current?.getDuration?.() || 0);
          const target = Math.max(0, dur > 0 ? Math.min(dur, cur + offsetSeconds) : cur + offsetSeconds);
          playerRef.current?.seekTo?.(target, true);
          compactBackgroundEngine.updatePositionState(target, dur > 15 ? dur : undefined);
        } catch {}
      },
      onStop: () => {
        explicitUserPauseRef.current = true;
        compactBackgroundEngine.setPlaying(false);
        setPlaybackPlaying(false, true);
        try {
          playerRef.current?.pauseVideo?.();
        } catch {}
      },
    });
  }, [backgroundPlaybackEnabled, setPlaybackPlaying, skipNextSong, replayCurrentSong, playerRef]);

  // Bersihkan engine background hanya saat keluar dari Mode Compact
  useEffect(() => {
    return () => {
      compactBackgroundEngine.cleanup();
    };
  }, []);

  const showToast = useCallback((message: string) => {
    setActionFeedback(message);
    setTimeout(() => {
      setActionFeedback((prev) => (prev === message ? null : prev));
    }, 2200);
  }, []);

  const goToSlide = useCallback((index: number) => {
    const clamped = Math.max(0, Math.min(3, index));
    setActiveSlide(clamped);
    setDragOffsetPx(0);
    setIsDragging(false);
  }, []);

  const stopUnlockHold = useCallback(() => {
    if (unlockRafRef.current !== null) {
      cancelAnimationFrame(unlockRafRef.current);
      unlockRafRef.current = null;
    }
    setIsHoldingUnlock(false);
    setUnlockProgress(0);
  }, []);

  const startUnlockHold = useCallback(() => {
    if (unlockRafRef.current !== null) {
      cancelAnimationFrame(unlockRafRef.current);
      unlockRafRef.current = null;
    }
    setIsHoldingUnlock(true);
    unlockStartAtRef.current = performance.now();

    const tick = (now: number) => {
      const elapsed = now - unlockStartAtRef.current;
      const pct = Math.min(100, (elapsed / POCKET_UNLOCK_HOLD_MS) * 100);
      setUnlockProgress(pct);

      if (pct >= 100) {
        unlockRafRef.current = null;
        setIsHoldingUnlock(false);
        setUnlockProgress(0);
        setIsPocketLocked(false);
        try {
          navigator.vibrate?.(35);
        } catch {}
        showToast('Layar Gelap dibuka');
        return;
      }
      unlockRafRef.current = requestAnimationFrame(tick);
    };

    unlockRafRef.current = requestAnimationFrame(tick);
  }, [showToast]);

  useEffect(() => {
    return () => {
      if (unlockRafRef.current !== null) {
        cancelAnimationFrame(unlockRafRef.current);
        unlockRafRef.current = null;
      }
    };
  }, []);

  const handleActivatePocketLock = () => {
    if (backgroundPlaybackEnabled) {
      compactBackgroundEngine.unlock();
    }
    stopUnlockHold();
    setShowThemePicker(false);
    setIsPocketLocked(true);
  };

  const handleTouchStart = useCallback(
    (e: React.TouchEvent<HTMLDivElement>) => {
      if (isPocketLocked) return;
      if (e.touches.length !== 1) return;
      const target = e.target as HTMLElement | null;
      if (target && target.closest('[data-no-swipe="true"]')) {
        swipeLockRef.current = 'ignored';
        touchStartRef.current = null;
        return;
      }
      const touch = e.touches[0];
      touchStartRef.current = {
        x: touch.clientX,
        y: touch.clientY,
        time: Date.now(),
      };
      swipeLockRef.current = 'none';
    },
    [isPocketLocked]
  );

  const handleTouchMove = useCallback(
    (e: React.TouchEvent<HTMLDivElement>) => {
      if (isPocketLocked) return;
      if (!touchStartRef.current || swipeLockRef.current === 'ignored' || swipeLockRef.current === 'vertical') {
        return;
      }
      const touch = e.touches[0];
      const dx = touch.clientX - touchStartRef.current.x;
      const dy = touch.clientY - touchStartRef.current.y;

      if (swipeLockRef.current === 'none') {
        if (Math.abs(dx) < 10 && Math.abs(dy) < 10) return;
        if (Math.abs(dx) > Math.abs(dy) * 1.15) {
          swipeLockRef.current = 'horizontal';
          setIsDragging(true);
        } else {
          swipeLockRef.current = 'vertical';
          return;
        }
      }

      if (swipeLockRef.current === 'horizontal') {
        const isAtStartEdge = activeSlide === 0 && dx > 0;
        const isAtEndEdge = activeSlide === 3 && dx < 0;
        const damped = isAtStartEdge || isAtEndEdge ? dx * 0.25 : dx;
        setDragOffsetPx(damped);
      }
    },
    [activeSlide]
  );

  const handleTouchEnd = useCallback(() => {
    if (swipeLockRef.current === 'horizontal' && touchStartRef.current) {
      const elapsed = Date.now() - touchStartRef.current.time;
      const threshold = elapsed < 260 ? 32 : 64;
      if (dragOffsetPx < -threshold && activeSlide < 3) {
        setActiveSlide((prev) => Math.min(3, prev + 1));
      } else if (dragOffsetPx > threshold && activeSlide > 0) {
        setActiveSlide((prev) => Math.max(0, prev - 1));
      }
    }
    setDragOffsetPx(0);
    setIsDragging(false);
    touchStartRef.current = null;
    swipeLockRef.current = 'none';
  }, [dragOffsetPx, activeSlide]);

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
    explicitUserPauseRef.current = false;
    if (backgroundPlaybackEnabled) compactBackgroundEngine.unlock();
    playPlaylist(playlist.songs, true);
    showToast(`Memutar "${playlist.name}" (${playlist.songs.length} lagu)`);
  };

  const handleToggleBackgroundPlayback = () => {
    const next = !backgroundPlaybackEnabled;
    setBackgroundPlaybackEnabled(next);
    try {
      localStorage.setItem(BG_PLAYBACK_STORAGE_KEY, String(next));
    } catch {}
    if (next) {
      compactBackgroundEngine.unlock();
      if (isPlaying && currentSong) {
        compactBackgroundEngine.setPlaying(true);
      }
      showToast('Putar di latar & layar mati AKTIF — musik tetap jalan saat layar ditutup');
    } else {
      compactBackgroundEngine.setPlaying(false);
      showToast('Putar di latar dinonaktifkan');
    }
  };

  const displayedSongs =
    !searchQuery.trim() && activeCategory === 'hits-indonesia' ? hitsIndonesiaSongs : searchResults;

  return (
    <div className={`h-[100dvh] w-full overflow-hidden ${theme.bg} ${theme.text} flex flex-col font-sans select-none transition-colors duration-300`}>
      {/* Header Ringkas dengan Tema Picker & Mode Toggle */}
      <header className={`shrink-0 z-30 h-[52px] border-b ${theme.border} ${theme.surfaceHeader} px-3 flex items-center justify-between gap-2`}>
        <div className="flex items-center gap-2 min-w-0">
          <img
            src="/assets/aistudio/1795037935766_8c0daa07.jpg"
            alt="Logo DISKOMLEKAU"
            referrerPolicy="no-referrer"
            className={`h-8 w-8 rounded-full object-cover border ${theme.border} shrink-0 bg-black`}
          />
          <div className="flex items-center gap-1.5 min-w-0">
            <span className="font-display text-sm font-black tracking-tight whitespace-nowrap">
              DISKOMLEK<span className={theme.accent}>AU</span>
            </span>
            <span className={`${theme.subText} text-xs shrink-0`} aria-hidden="true">
              ·
            </span>
            <span className={`text-[11px] font-mono font-bold ${theme.accent} truncate`}>
              {roomId}
            </span>
          </div>
        </div>

        {/* Kontrol Kanan: Tema Selector & Mode Toggle */}
        <div className="flex items-center gap-2 shrink-0">
          {/* Tombol Pilih Tema (Militer, Modern, Klasik, Merah Putih, Black) */}
          <div className="relative" data-no-swipe="true">
            <button
              type="button"
              onClick={() => setShowThemePicker((prev) => !prev)}
              aria-label="Pilih tema tampilan"
              className={`flex h-9 items-center gap-1.5 rounded-xl ${theme.surface} border ${theme.border} px-2.5 text-[11px] font-bold ${theme.text} hover:opacity-90 transition whitespace-nowrap`}
            >
              <Palette className={`h-3.5 w-3.5 ${theme.accent}`} />
              <span>{theme.name}</span>
            </button>

            {showThemePicker && (
              <div
                data-no-swipe="true"
                className={`absolute right-0 top-11 z-50 w-44 rounded-2xl border ${theme.border} ${theme.surface} p-1.5 shadow-2xl flex flex-col gap-1`}
              >
                {(Object.keys(THEMES) as CompactTheme[]).map((tKey) => {
                  const t = THEMES[tKey];
                  const isSelected = appTheme === tKey;
                  return (
                    <button
                      key={tKey}
                      type="button"
                      onClick={() => handleThemeChange(tKey)}
                      className={`flex items-center justify-between rounded-xl px-3 py-2 text-xs font-bold transition ${
                        isSelected
                          ? `${t.accentBg} ${t.accentText}`
                          : `hover:bg-white/10 ${theme.text}`
                      }`}
                    >
                      <span className="flex items-center gap-2 whitespace-nowrap">
                        <span
                          className="h-2.5 w-2.5 rounded-full border border-white/40 shrink-0"
                          style={{
                            background:
                              tKey === 'merah_putih'
                                ? 'linear-gradient(180deg, #DC2626 50%, #FFFFFF 50%)'
                                : tKey === 'black'
                                ? '#050505'
                                : t.hexAccent,
                          }}
                        />
                        {t.name}
                      </span>
                      {isSelected && <Check className="h-3.5 w-3.5 shrink-0" />}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Pill Toggle: Compact | Mode TV */}
          <div
            role="group"
            aria-label="Pilih mode tampilan"
            className={`flex items-center rounded-xl ${theme.inputBg} border ${theme.border} p-0.5`}
          >
            <button
              type="button"
              onClick={() => setIsCompactMode(true)}
              className={`flex items-center gap-1 rounded-lg ${theme.accentBg} ${theme.accentText} px-2.5 py-1.5 text-[11px] font-extrabold whitespace-nowrap shrink-0`}
            >
              <Smartphone className="h-3.5 w-3.5" />
              <span>Compact</span>
            </button>
            <button
              type="button"
              onClick={() => setIsCompactMode(false)}
              className={`flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[11px] font-bold ${theme.subText} hover:${theme.text} transition-colors whitespace-nowrap shrink-0`}
              title="Beralih ke Mode TV"
            >
              <Tv className={`h-3.5 w-3.5 ${theme.accent}`} />
              <span>TV</span>
            </button>
          </div>
        </div>
      </header>

      {/* Toast Umpan Balik */}
      {actionFeedback && (
        <div role="status" className="fixed top-[58px] left-3 right-3 z-40 mx-auto max-w-xl">
          <div className={`rounded-2xl border ${theme.border} ${theme.surface}/95 px-3.5 py-2.5 text-xs font-semibold ${theme.text} shadow-xl flex items-center justify-between gap-2 backdrop-blur-sm`}>
            <span className="truncate">{actionFeedback}</span>
            <button
              type="button"
              onClick={() => setActionFeedback(null)}
              className={`${theme.accent} hover:opacity-80 shrink-0`}
              aria-label="Tutup notifikasi"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* Area Utama 4-Slide Full-Screen Swipeable */}
      <div
        className="flex-1 min-h-0 w-full overflow-hidden relative"
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        onTouchCancel={handleTouchEnd}
      >
        <div
          className="flex h-full w-full"
          style={{
            transform: `translate3d(calc(-${activeSlide * 100}% + ${dragOffsetPx}px), 0, 0)`,
            transition: isDragging ? 'none' : 'transform 280ms cubic-bezier(0.22, 1, 0.36, 1)',
            willChange: 'transform',
          }}
        >
          {/* SLIDE 1: PEMUTAR UTAMA */}
          <section
            aria-label="Pemutar Utama"
            className="w-full h-full shrink-0 overflow-y-auto px-3 py-3"
          >
            <div className="mx-auto flex h-full w-full max-w-2xl flex-col gap-3">
              <CompactVideoStage
                videoId={currentSong?.id || null}
                playbackNonce={playbackNonce}
                songTitle={currentSong?.title || ''}
                isPlaying={isPlaying}
                audioVolume={audioVolume}
                isMuted={isMuted}
                backgroundPlaybackEnabled={backgroundPlaybackEnabled}
                explicitUserPauseRef={explicitUserPauseRef}
                setIsPlaying={setIsPlaying}
                handlePlayerEnded={handlePlayerEnded}
                replaceUnembeddableSong={replaceUnembeddableSong}
                notifyPlaybackTime={notifyPlaybackTime}
                skipNextSong={skipNextSong}
                playerRef={playerRef}
                currentSong={currentSong}
                onRequestPickSong={() => {
                  goToSlide(1);
                  setTimeout(() => searchInputRef.current?.focus(), 220);
                }}
                stageContainerRef={stageContainerRef}
                theme={theme}
              />

              {/* Kartu SEDANG DIPUTAR */}
              <div className={`flex-1 min-h-[250px] rounded-2xl ${theme.cardBg} border ${theme.border} p-4 flex flex-col justify-between gap-3 shadow-lg`}>
                <div className="flex items-start justify-between gap-3 min-w-0">
                  <div className="min-w-0 flex-1">
                    <p className={`text-[11px] font-extrabold uppercase tracking-wider ${theme.accent}`}>
                      {currentSong ? 'Sedang Diputar' : 'Siap Memutar'}
                    </p>
                    <h1 className="mt-1 text-base sm:text-lg font-bold leading-snug line-clamp-2">
                      {currentSong ? currentSong.title : 'Belum ada lagu aktif'}
                    </h1>
                    <p className={`mt-1 text-xs ${theme.subText} truncate`}>
                      {currentSong
                        ? `${currentSong.channelTitle} · Vokalis: ${currentSingerName || defaultSingerName}`
                        : `Vokalis aktif: ${defaultSingerName}`}
                    </p>
                  </div>

                  {currentSong && (
                    <button
                      type="button"
                      onClick={() => openSaveSongSheet(currentSong)}
                      className={`min-h-[44px] shrink-0 flex items-center gap-1.5 rounded-2xl border ${theme.border} ${theme.surface} px-3.5 py-2 text-xs font-bold ${theme.accent} hover:opacity-80 active:scale-[0.98] transition whitespace-nowrap`}
                    >
                      <BookmarkPlus className="h-4 w-4 shrink-0" />
                      <span>+ Playlist</span>
                    </button>
                  )}
                </div>

                {/* Kontrol Pemutar Besar */}
                <div className="flex items-center justify-between gap-2 py-1">
                  <button
                    type="button"
                    onClick={() => {
                      explicitUserPauseRef.current = false;
                      if (backgroundPlaybackEnabled) compactBackgroundEngine.unlock();
                      replayCurrentSong();
                    }}
                    disabled={!currentSong}
                    aria-label="Replay lagu"
                    title="Ulangi Lagu"
                    className={`flex h-12 w-12 items-center justify-center rounded-2xl ${theme.surface} border ${theme.border} hover:opacity-80 active:scale-95 transition disabled:opacity-40`}
                  >
                    <RotateCcw className="h-5 w-5" />
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      const nextPlaying = !isPlaying;
                      explicitUserPauseRef.current = !nextPlaying;
                      if (nextPlaying && backgroundPlaybackEnabled) {
                        compactBackgroundEngine.unlock();
                      }
                      togglePlayPause();
                    }}
                    disabled={!currentSong}
                    aria-label={isPlaying ? 'Jeda lagu' : 'Putar lagu'}
                    title={isPlaying ? 'Jeda' : 'Putar'}
                    className={`flex h-14 w-14 items-center justify-center rounded-2xl ${theme.primaryBtn} shadow-lg active:scale-95 transition disabled:opacity-40`}
                  >
                    {isPlaying ? (
                      <Pause className="h-7 w-7 fill-current" />
                    ) : (
                      <Play className="h-7 w-7 fill-current ml-0.5" />
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      explicitUserPauseRef.current = false;
                      if (backgroundPlaybackEnabled) compactBackgroundEngine.unlock();
                      skipNextSong();
                    }}
                    disabled={!currentSong && queue.length === 0}
                    aria-label="Lagu berikutnya"
                    title="Lagu Berikutnya"
                    className={`flex h-12 w-12 items-center justify-center rounded-2xl ${theme.surface} border ${theme.border} hover:opacity-80 active:scale-95 transition disabled:opacity-40`}
                  >
                    <SkipForward className="h-5 w-5" />
                  </button>

                  <button
                    type="button"
                    onClick={handleToggleFullscreen}
                    aria-label="Layar penuh video"
                    title="Fullscreen Video"
                    className={`flex h-12 w-12 items-center justify-center rounded-2xl ${theme.surface} border ${theme.border} hover:opacity-80 active:scale-95 transition`}
                  >
                    {isStageFullscreen ? <Minimize2 className="h-5 w-5" /> : <Maximize2 className="h-5 w-5" />}
                  </button>

                  <button
                    type="button"
                    onClick={() => setIsTvMode(true)}
                    aria-label="Kirim ke Layar TV"
                    title="Kirim ke Mode TV Penuh"
                    className={`flex h-12 px-3 items-center justify-center gap-1.5 rounded-2xl ${theme.surface} border ${theme.border} ${theme.accent} hover:opacity-80 active:scale-95 transition whitespace-nowrap`}
                  >
                    <Tv className="h-4 w-4 shrink-0" />
                    <span className="text-xs font-bold hidden sm:inline">TV</span>
                  </button>
                </div>

                {/* Slider Volume */}
                <div
                  data-no-swipe="true"
                  className={`flex items-center gap-2.5 rounded-2xl ${theme.surface} border ${theme.border} px-3 py-2`}
                >
                  <button
                    type="button"
                    onClick={() => setIsMuted(!isMuted)}
                    aria-label={isMuted ? 'Buka suara' : 'Bisukan suara'}
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${theme.accent} hover:bg-white/10`}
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
                    data-no-swipe="true"
                    aria-label="Volume musik"
                    value={isMuted ? 0 : audioVolume}
                    onChange={(e) => {
                      setAudioVolume(Number(e.target.value));
                      if (isMuted) setIsMuted(false);
                    }}
                    className={`flex-1 h-2.5 touch-none rounded-lg cursor-pointer accent-current ${theme.accent}`}
                  />
                  <span className={`w-10 text-right text-xs font-mono font-bold tabular-nums ${theme.accent}`}>
                    {isMuted ? '0%' : `${audioVolume}%`}
                  </span>
                </div>

                <div className={`flex flex-wrap items-center justify-between gap-2 text-[11px] ${theme.subText} pt-0.5`}>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      data-no-swipe="true"
                      onClick={handleToggleBackgroundPlayback}
                      aria-pressed={backgroundPlaybackEnabled}
                      title="Izinkan musik tetap berjalan saat aplikasi di latar atau layar ditutup"
                      className={`inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-[11px] font-bold transition active:scale-[0.98] whitespace-nowrap ${
                        backgroundPlaybackEnabled
                          ? `${theme.surfaceAlt} ${theme.borderAccent} ${theme.accent}`
                          : `${theme.surface} ${theme.border} ${theme.subText}`
                      }`}
                    >
                      <Headphones className="h-3.5 w-3.5 shrink-0" />
                      <span>{backgroundPlaybackEnabled ? 'Putar Latar: Aktif' : 'Putar Latar: Mati'}</span>
                    </button>

                    <button
                      type="button"
                      data-no-swipe="true"
                      onClick={handleActivatePocketLock}
                      title="Gelapkan & kunci layar agar aman dimasukkan ke saku sementara musik tetap berjalan"
                      className={`inline-flex items-center gap-1.5 rounded-xl border ${theme.border} ${theme.surface} px-2.5 py-1.5 text-[11px] font-bold ${theme.text} hover:opacity-90 transition active:scale-[0.98] whitespace-nowrap`}
                    >
                      <Lock className={`h-3.5 w-3.5 shrink-0 ${theme.accent}`} />
                      <span>Layar Gelap</span>
                    </button>
                  </div>

                  <div className="flex items-center gap-3 ml-auto">
                    <span>Antrean: <strong className="tabular-nums">{queue.length}</strong></span>
                    <button
                      type="button"
                      onClick={() => goToSlide(1)}
                      className={`font-bold ${theme.accent} hover:underline whitespace-nowrap`}
                    >
                      Pilih Lagu &rarr;
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* SLIDE 2: PILIH LAGU */}
          <section
            aria-label="Pilih Lagu"
            className="w-full h-full shrink-0 overflow-y-auto px-3 py-3"
          >
            <div className="mx-auto w-full max-w-2xl flex flex-col gap-3 pb-4">
              <div className={`rounded-2xl ${theme.cardBg} border ${theme.border} p-3 flex flex-col gap-2.5 shadow-lg`}>
                <form onSubmit={handleSearchSubmit} className="flex flex-col gap-2">
                  <div className="flex items-center gap-2">
                    <div className="relative flex-1 min-w-0">
                      <Search className={`pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 ${theme.accent}`} />
                      <input
                        ref={searchInputRef}
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Cari lagu karaoke atau artis..."
                        className={`w-full min-h-[44px] rounded-xl border ${theme.border} ${theme.inputBg} pl-10 pr-9 py-2.5 text-sm placeholder:opacity-60 outline-none focus:border-current`}
                      />
                      {searchQuery && (
                        <button
                          type="button"
                          onClick={() => setSearchQuery('')}
                          aria-label="Hapus pencarian"
                          className={`absolute right-2 top-1/2 -translate-y-1/2 flex h-8 w-8 items-center justify-center rounded-lg ${theme.subText} hover:opacity-100`}
                        >
                          <X className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                    <button
                      type="submit"
                      disabled={isSearching || !searchQuery.trim()}
                      className={`min-h-[44px] rounded-xl ${theme.primaryBtn} px-4 py-2 text-xs font-extrabold active:scale-95 transition disabled:opacity-40 whitespace-nowrap shrink-0`}
                    >
                      {isSearching ? 'Mencari...' : 'Cari'}
                    </button>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setSuffixFilter('karaoke')}
                      className={`min-h-[38px] rounded-xl px-3 py-1.5 text-xs font-bold transition whitespace-nowrap ${
                        suffixFilter === 'karaoke'
                          ? `${theme.accentBg} ${theme.accentText}`
                          : `${theme.surface} ${theme.subText} border ${theme.border}`
                      }`}
                    >
                      Mode Karaoke
                    </button>
                    <button
                      type="button"
                      onClick={() => setSuffixFilter('none')}
                      className={`min-h-[38px] rounded-xl px-3 py-1.5 text-xs font-bold transition whitespace-nowrap ${
                        suffixFilter === 'none'
                          ? `${theme.accentBg} ${theme.accentText}`
                          : `${theme.surface} ${theme.subText} border ${theme.border}`
                      }`}
                    >
                      Semua Video YouTube
                    </button>
                  </div>
                </form>

                <div data-no-swipe="true" className="flex items-center gap-2 overflow-x-auto pb-1">
                  {CATEGORY_PRESETS.map((cat) => {
                    const isSelected = activeCategory === cat.id && !searchQuery.trim();
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => executeSearch(cat.query, cat.id)}
                        className={`min-h-[40px] rounded-xl px-3.5 py-2 text-xs font-bold transition whitespace-nowrap shrink-0 border ${
                          isSelected
                            ? `${theme.accentBg} ${theme.accentText} border-current`
                            : `${theme.surface} border ${theme.border} hover:opacity-80`
                        }`}
                      >
                        {cat.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 px-1">
                <h2 className="font-display text-sm font-bold truncate">
                  {!searchQuery.trim() && activeCategory === 'hits-indonesia'
                    ? `Favorit Hits Indonesia (${displayedSongs.length})`
                    : `Daftar Lagu (${displayedSongs.length})`}
                </h2>
                {!searchQuery.trim() && activeCategory === 'hits-indonesia' && (
                  <button
                    type="button"
                    onClick={() => refreshHitsIndonesia()}
                    disabled={isRefreshingHits}
                    className={`flex items-center gap-1.5 text-xs font-bold ${theme.accent} hover:opacity-85 whitespace-nowrap shrink-0 py-1 px-2`}
                  >
                    <RefreshCw className={`h-3.5 w-3.5 ${isRefreshingHits ? 'animate-spin' : ''}`} />
                    <span>{isRefreshingHits ? 'Memuat...' : 'Segarkan'}</span>
                  </button>
                )}
              </div>

              {searchError && (
                <div className={`rounded-2xl border ${theme.border} ${theme.cardBg} px-3.5 py-2.5 text-xs ${theme.accent}`}>
                  {searchError}
                </div>
              )}

              {isSearching ? (
                <div className="flex flex-col gap-2">
                  {[1, 2, 3, 4, 5].map((i) => (
                    <div key={i} className={`h-24 rounded-2xl ${theme.cardBg} border ${theme.border} animate-pulse`} />
                  ))}
                </div>
              ) : displayedSongs.length === 0 ? (
                <div className={`rounded-2xl border ${theme.border} ${theme.cardBg} p-6 text-center`}>
                  <p className="text-sm font-bold">Lagu belum ditemukan</p>
                  <p className={`text-xs ${theme.subText} mt-1`}>
                    Coba kata kunci lain atau pilih kategori Favorit Hits Indonesia.
                  </p>
                </div>
              ) : (
                <div className="flex flex-col gap-2.5">
                  {displayedSongs.map((song) => {
                    const isAdded = recentlyQueuedId === song.id;
                    return (
                      <div key={song.id} className={`rounded-2xl ${theme.cardBg} border ${theme.border} p-3 flex flex-col gap-2.5 shadow`}>
                        <div className="flex items-center gap-3 min-w-0">
                          <CompactSongThumbnail src={song.thumbnailUrl} alt={song.title} theme={theme} />
                          <div className="min-w-0 flex-1">
                            <h3 className="text-sm font-semibold leading-snug line-clamp-2">{song.title}</h3>
                            <p className={`text-xs ${theme.subText} mt-0.5 truncate`}>
                              {song.channelTitle}
                              {song.duration ? ` · ${song.duration}` : ''}
                            </p>
                          </div>
                        </div>

                        <div className="grid grid-cols-[1fr_1fr_44px] gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              explicitUserPauseRef.current = false;
                              if (backgroundPlaybackEnabled) compactBackgroundEngine.unlock();
                              playSongNow(song, defaultSingerName);
                              showToast(`Memutar: ${song.title.slice(0, 32)}`);
                            }}
                            className={`min-h-[44px] flex items-center justify-center gap-1.5 rounded-xl ${theme.primaryBtn} px-3 text-xs font-extrabold active:scale-[0.98] transition whitespace-nowrap`}
                          >
                            <Play className="h-3.5 w-3.5 fill-current" />
                            <span>Putar Langsung</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => handleQuickQueue(song)}
                            className={`min-h-[44px] flex items-center justify-center gap-1.5 rounded-xl px-3 text-xs font-bold active:scale-[0.98] transition whitespace-nowrap border ${
                              isAdded
                                ? `${theme.accentBg}/20 border-current ${theme.accent}`
                                : `${theme.surface} border ${theme.border} hover:opacity-80`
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
                            className={`min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl ${theme.surface} border ${theme.border} ${theme.accent} hover:opacity-80 active:scale-95 transition`}
                          >
                            <BookmarkPlus className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </section>

          {/* SLIDE 3: ANTREAN */}
          <section
            aria-label="Antrean Lagu"
            className="w-full h-full shrink-0 overflow-y-auto px-3 py-3"
          >
            <div className="mx-auto w-full max-w-2xl flex flex-col gap-3 pb-4">
              <div className={`rounded-2xl ${theme.cardBg} border ${theme.border} p-3.5 flex flex-wrap items-center justify-between gap-2.5 shadow`}>
                <div>
                  <h2 className="font-display text-base font-bold">Antrean Lagu ({queue.length})</h2>
                  <p className={`text-xs ${theme.subText}`}>Urutan lagu berikutnya setelah lagu aktif selesai</p>
                </div>

                {(queue.length > 0 || currentSong) && (
                  <button
                    type="button"
                    onClick={openSaveQueueAsPlaylistSheet}
                    className={`min-h-[44px] flex items-center gap-1.5 rounded-xl ${theme.primaryBtn} px-3.5 py-2 text-xs font-extrabold active:scale-[0.98] transition whitespace-nowrap`}
                  >
                    <BookmarkCheck className="h-4 w-4 shrink-0" />
                    <span>Simpan Antrean Jadi Playlist</span>
                  </button>
                )}
              </div>

              {queue.length === 0 ? (
                <div className={`rounded-2xl border ${theme.border} ${theme.cardBg} p-8 text-center flex flex-col items-center gap-2.5 shadow`}>
                  <ListMusic className={`h-10 w-10 ${theme.accent}`} />
                  <p className="text-sm font-bold">Antrean masih kosong</p>
                  <p className={`text-xs ${theme.subText} max-w-xs`}>
                    Tambahkan lagu dari halaman Pilih Lagu atau putar playlist tersimpan.
                  </p>
                  <button
                    type="button"
                    onClick={() => goToSlide(1)}
                    className={`mt-2 min-h-[44px] rounded-xl ${theme.primaryBtn} px-4 py-2 text-xs font-extrabold whitespace-nowrap`}
                  >
                    Cari & Pilih Lagu
                  </button>
                </div>
              ) : (
                <>
                  <div className="flex flex-col gap-2">
                    {queue.map((item, idx) => (
                      <div key={item.queueId} className={`rounded-2xl ${theme.cardBg} border ${theme.border} p-3 flex items-center gap-2.5 min-w-0 shadow`}>
                        <span className={`w-6 text-center text-xs font-mono tabular-nums font-bold ${theme.accent} shrink-0`}>
                          {String(idx + 1).padStart(2, '0')}
                        </span>
                        <CompactSongThumbnail src={item.song.thumbnailUrl} alt={item.song.title} theme={theme} />
                        <div className="min-w-0 flex-1">
                          <h3 className="text-sm font-semibold leading-snug line-clamp-2">{item.song.title}</h3>
                          <p className={`text-xs ${theme.subText} truncate mt-0.5`}>
                            Vokalis: {item.singerName || defaultSingerName}
                          </p>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              explicitUserPauseRef.current = false;
                              if (backgroundPlaybackEnabled) compactBackgroundEngine.unlock();
                              playSongNow(item.song, item.singerName || defaultSingerName);
                              removeFromQueue(item.queueId);
                              showToast(`Memutar sekarang: ${item.song.title.slice(0, 28)}`);
                            }}
                            aria-label={`Putar sekarang ${item.song.title}`}
                            title="Putar Langsung"
                            className={`min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl ${theme.primaryBtn} active:scale-95 transition`}
                          >
                            <Play className="h-4 w-4 fill-current" />
                          </button>
                          <button
                            type="button"
                            onClick={() => removeFromQueue(item.queueId)}
                            aria-label={`Hapus ${item.song.title} dari antrean`}
                            title="Hapus dari Antrean"
                            className={`min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl ${theme.surface} border ${theme.border} text-rose-300 hover:bg-rose-500/20 active:scale-95 transition`}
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
                            className={`min-h-[40px] rounded-xl border ${theme.border} ${theme.surface} px-3 text-xs font-semibold`}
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
            </div>
          </section>

          {/* SLIDE 4: PLAYLIST */}
          <section
            aria-label="Playlist Tersimpan"
            className="w-full h-full shrink-0 overflow-y-auto px-3 py-3"
          >
            <div className="mx-auto w-full max-w-2xl flex flex-col gap-3 pb-4">
              <div className={`rounded-2xl ${theme.cardBg} border ${theme.border} p-3.5 flex flex-wrap items-center justify-between gap-2.5 shadow`}>
                <div>
                  <h2 className="font-display text-base font-bold">Playlist Tersimpan ({savedPlaylists.length})</h2>
                  <p className={`text-xs ${theme.subText}`}>Tersimpan pribadi di perangkat Anda</p>
                </div>

                <button
                  type="button"
                  onClick={() => setShowCreatePlaylistBar((prev) => !prev)}
                  className={`min-h-[44px] flex items-center gap-1.5 rounded-xl ${theme.primaryBtn} px-3.5 py-2 text-xs font-extrabold active:scale-[0.98] transition whitespace-nowrap`}
                >
                  <FolderPlus className="h-4 w-4 shrink-0" />
                  <span>+ Playlist Baru</span>
                </button>
              </div>

              {showCreatePlaylistBar && (
                <form
                  onSubmit={(e) => handleCreateStandalonePlaylist(e)}
                  className={`rounded-2xl ${theme.cardBg} border ${theme.border} p-3.5 flex flex-col gap-3 shadow`}
                >
                  <div className="flex items-center justify-between">
                    <span className={`text-xs font-bold ${theme.accent}`}>Buat Playlist Pribadi Baru</span>
                    <button
                      type="button"
                      onClick={() => setShowCreatePlaylistBar(false)}
                      className={`${theme.subText} hover:opacity-100`}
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
                      className={`flex-1 min-h-[44px] rounded-xl border ${theme.border} ${theme.inputBg} px-3 py-2 text-sm placeholder:opacity-60 outline-none focus:border-current`}
                    />
                    <button
                      type="submit"
                      disabled={!standalonePlaylistName.trim()}
                      className={`min-h-[44px] rounded-xl ${theme.primaryBtn} px-4 text-xs font-extrabold disabled:opacity-40 whitespace-nowrap`}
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
                        className={`min-h-[34px] rounded-lg border ${theme.border} ${theme.surface} px-2.5 py-1 text-[11px] font-semibold hover:opacity-80`}
                      >
                        {name}
                      </button>
                    ))}
                  </div>
                </form>
              )}

              {savedPlaylists.length === 0 ? (
                <div className={`rounded-2xl border ${theme.border} ${theme.cardBg} p-8 text-center flex flex-col items-center gap-2.5 shadow`}>
                  <BookmarkCheck className={`h-10 w-10 ${theme.accent}`} />
                  <p className="text-sm font-bold">Belum ada playlist tersimpan</p>
                  <p className={`text-xs ${theme.subText} max-w-xs`}>
                    Buat playlist baru atau simpan lagu dari pemutar dan antrean.
                  </p>
                  <div className="flex flex-wrap justify-center gap-2 mt-2">
                    {['Dangdut Asik', 'Slow Rock', 'Favorit Pribadi'].map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => handleCreateStandalonePlaylist(undefined, preset)}
                        className={`min-h-[40px] rounded-xl border ${theme.border} ${theme.surface} px-3 py-2 text-xs font-bold ${theme.accent} hover:opacity-80`}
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
                      <div key={playlist.id} className={`rounded-2xl ${theme.cardBg} border ${theme.border} overflow-hidden shadow`}>
                        <div className="p-3.5 flex items-center justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => setExpandedPlaylistId(isExpanded ? null : playlist.id)}
                            className="min-w-0 flex-1 text-left flex items-center gap-2"
                          >
                            <div className="min-w-0 flex-1">
                              <h3 className="text-sm font-bold truncate">{playlist.name}</h3>
                              <p className={`text-xs ${theme.subText} tabular-nums mt-0.5`}>
                                {playlist.songs.length} lagu · Ketuk untuk lihat isi
                              </p>
                            </div>
                            {isExpanded ? (
                              <ChevronUp className={`h-4 w-4 ${theme.subText} shrink-0`} />
                            ) : (
                              <ChevronDown className={`h-4 w-4 ${theme.subText} shrink-0`} />
                            )}
                          </button>

                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              disabled={playlist.songs.length === 0}
                              onClick={() => handlePlayWholePlaylist(playlist)}
                              className={`min-h-[44px] flex items-center gap-1.5 rounded-xl ${theme.primaryBtn} px-3 py-2 text-xs font-extrabold active:scale-95 transition disabled:opacity-40 whitespace-nowrap`}
                            >
                              <Play className="h-3.5 w-3.5 fill-current" />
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
                                className={`min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl ${theme.surface} border ${theme.border} text-rose-300 hover:bg-rose-500/20`}
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            )}
                          </div>
                        </div>

                        {isExpanded && (
                          <div className={`border-t ${theme.border} ${theme.surface} p-3 flex flex-col gap-2`}>
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              {currentSong && (
                                <button
                                  type="button"
                                  disabled={hasCurrentSong}
                                  onClick={() => handleAddCurrentSongToPlaylist(playlist.id)}
                                  className={`min-h-[40px] flex items-center gap-1.5 rounded-xl border ${theme.border} ${theme.cardBg} px-3 py-1.5 text-xs font-semibold disabled:opacity-50`}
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
                                onClick={() => goToSlide(1)}
                                className={`min-h-[40px] text-xs font-bold ${theme.accent} hover:underline px-2`}
                              >
                                + Cari lagu untuk ditambahkan
                              </button>
                            </div>

                            {playlist.songs.length === 0 ? (
                              <p className={`text-xs ${theme.subText} py-2`}>
                                Playlist ini masih kosong. Simpan lagu dari tab Pilih Lagu atau pemutar utama.
                              </p>
                            ) : (
                              <div className="flex flex-col gap-1.5">
                                {playlist.songs.map((song, sIdx) => (
                                  <div
                                    key={song.id}
                                    className={`flex items-center gap-2.5 rounded-xl ${theme.cardBg} p-2 border ${theme.border}`}
                                  >
                                    <span className={`w-5 text-center text-[11px] font-mono tabular-nums ${theme.accent} shrink-0`}>
                                      {sIdx + 1}
                                    </span>
                                    <div className="min-w-0 flex-1">
                                      <p className="text-xs font-semibold truncate">{song.title}</p>
                                      <p className={`text-[11px] ${theme.subText} truncate`}>{song.channelTitle}</p>
                                    </div>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        explicitUserPauseRef.current = false;
                                        if (backgroundPlaybackEnabled) compactBackgroundEngine.unlock();
                                        playSongNow(song, defaultSingerName);
                                        showToast(`Memutar: ${song.title.slice(0, 28)}`);
                                      }}
                                      aria-label={`Putar ${song.title}`}
                                      className={`min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg ${theme.primaryBtn}`}
                                    >
                                      <Play className="h-3.5 w-3.5 fill-current" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleQuickQueue(song)}
                                      aria-label={`Tambah ${song.title} ke antrean`}
                                      className={`min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg ${theme.surface} border ${theme.border}`}
                                    >
                                      <Plus className="h-4 w-4" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleRemoveSongFromPlaylist(playlist.id, song.id)}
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
            </div>
          </section>
        </div>
      </div>

      {/* Bottom Sheet: Simpan ke Playlist */}
      {playlistSheetSongs && playlistSheetSongs.length > 0 && (
        <div
          data-no-swipe="true"
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-sm"
          onClick={() => setPlaylistSheetSongs(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={playlistSheetTitle}
            onClick={(e) => e.stopPropagation()}
            className={`w-full max-w-lg rounded-t-3xl sm:rounded-2xl border ${theme.border} ${theme.surfaceHeader} p-4 pb-6 flex flex-col gap-3.5 max-h-[82vh] overflow-y-auto shadow-2xl`}
          >
            <div className={`w-10 h-1.5 rounded-full ${theme.border} mx-auto sm:hidden`} />

            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <h2 className="font-display text-base font-bold">{playlistSheetTitle}</h2>
                <p className={`text-xs ${theme.subText} truncate mt-0.5`}>
                  {playlistSheetSongs.length === 1
                    ? playlistSheetSongs[0].title
                    : `${playlistSheetSongs.length} lagu siap disimpan`}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPlaylistSheetSongs(null)}
                className={`min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl ${theme.subText} hover:bg-white/10 hover:opacity-100`}
                aria-label="Tutup"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {savedPlaylists.length > 0 && (
              <div className="flex flex-col gap-1.5">
                <p className={`text-xs font-semibold ${theme.text}`}>Pilih Playlist Tersimpan:</p>
                {savedPlaylists.map((pl) => (
                  <button
                    key={pl.id}
                    type="button"
                    onClick={() => handleAddSongsToExistingPlaylist(pl.id)}
                    className={`min-h-[48px] w-full flex items-center justify-between gap-3 rounded-xl border ${theme.border} ${theme.cardBg} px-3.5 py-2.5 text-left hover:border-current active:scale-[0.99] transition`}
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-bold truncate">{pl.name}</p>
                      <p className={`text-[11px] ${theme.subText} tabular-nums`}>{pl.songs.length} lagu</p>
                    </div>
                    <span className={`text-xs font-bold ${theme.accent} shrink-0`}>+ Tambah</span>
                  </button>
                ))}
              </div>
            )}

            <form
              onSubmit={(e) => handleCreatePlaylistFromSheet(e)}
              className={`flex flex-col gap-2.5 pt-2 border-t ${theme.border}`}
            >
              <label className={`text-xs font-semibold ${theme.accent}`}>Atau Buat Playlist Baru:</label>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={newPlaylistNameInput}
                  onChange={(e) => setNewPlaylistNameInput(e.target.value)}
                  placeholder="Nama playlist baru..."
                  className={`flex-1 min-h-[44px] rounded-xl border ${theme.border} ${theme.inputBg} px-3 py-2 text-sm placeholder:opacity-60 outline-none focus:border-current`}
                />
                <button
                  type="submit"
                  disabled={!newPlaylistNameInput.trim()}
                  className={`min-h-[44px] rounded-xl ${theme.primaryBtn} px-4 text-xs font-extrabold disabled:opacity-40 whitespace-nowrap`}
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
                    className={`min-h-[36px] rounded-lg border ${theme.border} ${theme.surface} px-2.5 py-1 text-[11px] font-semibold hover:opacity-80`}
                  >
                    + {preset}
                  </button>
                ))}
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Footer Navigasi Bawah */}
      <footer className={`shrink-0 z-30 border-t ${theme.border} ${theme.surfaceHeader}`}>
        <div className="flex items-center justify-center gap-2 pt-1.5 pb-1">
          {SLIDE_LABELS.map((label, idx) => {
            const isCurrent = activeSlide === idx;
            return (
              <button
                key={label}
                type="button"
                onClick={() => goToSlide(idx)}
                aria-label={`Buka halaman ${label}`}
                className={`h-1.5 rounded-full transition-all duration-200 ${
                  isCurrent ? `w-5 ${theme.accentBg}` : `w-1.5 ${theme.surface} opacity-60 hover:opacity-100`
                }`}
              />
            );
          })}
        </div>

        <nav
          aria-label="Navigasi halaman Mode Compact"
          className="mx-auto grid h-[54px] max-w-2xl grid-cols-4 items-center"
        >
          <button
            type="button"
            onClick={() => goToSlide(0)}
            className={`flex h-full flex-col items-center justify-center gap-0.5 transition-colors ${
              activeSlide === 0 ? theme.accent : `${theme.subText} hover:${theme.text}`
            }`}
          >
            <Disc3 className="h-5 w-5" />
            <span className="text-[11px] font-bold whitespace-nowrap">Pemutar</span>
          </button>

          <button
            type="button"
            onClick={() => goToSlide(1)}
            className={`flex h-full flex-col items-center justify-center gap-0.5 transition-colors ${
              activeSlide === 1 ? theme.accent : `${theme.subText} hover:${theme.text}`
            }`}
          >
            <Search className="h-5 w-5" />
            <span className="text-[11px] font-bold whitespace-nowrap">Pilih Lagu</span>
          </button>

          <button
            type="button"
            onClick={() => goToSlide(2)}
            className={`relative flex h-full flex-col items-center justify-center gap-0.5 transition-colors ${
              activeSlide === 2 ? theme.accent : `${theme.subText} hover:${theme.text}`
            }`}
          >
            <div className="relative">
              <ListMusic className="h-5 w-5" />
              {queue.length > 0 && (
                <span className={`absolute -right-3 -top-1 rounded-full ${theme.accentBg} px-1.5 text-[10px] font-black tabular-nums ${theme.accentText}`}>
                  {queue.length}
                </span>
              )}
            </div>
            <span className="text-[11px] font-bold whitespace-nowrap">Antrean</span>
          </button>

          <button
            type="button"
            onClick={() => goToSlide(3)}
            className={`relative flex h-full flex-col items-center justify-center gap-0.5 transition-colors ${
              activeSlide === 3 ? theme.accent : `${theme.subText} hover:${theme.text}`
            }`}
          >
            <div className="relative">
              <BookmarkCheck className="h-5 w-5" />
              {savedPlaylists.length > 0 && (
                <span className={`absolute -right-3 -top-1 rounded-full ${theme.accentBg} px-1.5 text-[10px] font-black tabular-nums ${theme.accentText}`}>
                  {savedPlaylists.length}
                </span>
              )}
            </div>
            <span className="text-[11px] font-bold whitespace-nowrap">Playlist</span>
          </button>
        </nav>
      </footer>

      {/* Overlay Layar Gelap / Pocket Lock (menutupi penuh layar tanpa menghentikan pemutar YouTube) */}
      {isPocketLocked && (
        <div
          data-no-swipe="true"
          role="dialog"
          aria-modal="true"
          aria-label="Layar Gelap Pocket Lock"
          onClick={(e) => e.stopPropagation()}
          onTouchStart={(e) => e.stopPropagation()}
          onTouchMove={(e) => e.stopPropagation()}
          onTouchEnd={(e) => e.stopPropagation()}
          onContextMenu={(e) => e.preventDefault()}
          className="fixed inset-0 z-50 bg-black touch-none flex flex-col items-center justify-between px-6 py-12 select-none"
        >
          <div className="flex flex-col items-center gap-2 text-center pt-4">
            <div className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-[11px] font-bold uppercase tracking-widest text-white/45">
              <Lock className="h-3 w-3" />
              <span>Mode Saku / Layar Gelap</span>
            </div>
          </div>

          <div className="flex flex-col items-center text-center max-w-xs gap-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-white/35">
              {currentSong ? (isPlaying ? 'Musik Tetap Berjalan' : 'Pemutar Dijeda') : 'Belum Ada Lagu'}
            </p>
            {currentSong && (
              <>
                <p className="text-sm font-bold text-white/55 line-clamp-2 leading-snug">
                  {currentSong.title}
                </p>
                <p className="text-[11px] text-white/30 truncate max-w-full">
                  {currentSong.channelTitle} · Antrean: {queue.length}
                </p>
              </>
            )}
          </div>

          <div className="flex flex-col items-center gap-4 pb-4">
            <button
              type="button"
              data-no-swipe="true"
              onPointerDown={(e) => {
                e.stopPropagation();
                startUnlockHold();
              }}
              onPointerUp={(e) => {
                e.stopPropagation();
                stopUnlockHold();
              }}
              onPointerCancel={(e) => {
                e.stopPropagation();
                stopUnlockHold();
              }}
              onPointerLeave={(e) => {
                e.stopPropagation();
                stopUnlockHold();
              }}
              onContextMenu={(e) => e.preventDefault()}
              aria-label="Tekan dan tahan untuk membuka kunci layar gelap"
              className="relative touch-none flex flex-col items-center gap-3 rounded-3xl border border-white/15 bg-white/[0.04] px-7 py-5 active:scale-[0.98] transition-transform focus:outline-none"
            >
              <div className="relative flex h-16 w-16 items-center justify-center">
                <svg className="h-16 w-16 -rotate-90" viewBox="0 0 64 64" aria-hidden="true">
                  <circle
                    cx="32"
                    cy="32"
                    r="28"
                    fill="none"
                    stroke="rgba(255,255,255,0.12)"
                    strokeWidth="4"
                  />
                  <circle
                    cx="32"
                    cy="32"
                    r="28"
                    fill="none"
                    stroke={theme.hexAccent}
                    strokeWidth="4"
                    strokeLinecap="round"
                    strokeDasharray={175.93}
                    strokeDashoffset={175.93 * (1 - unlockProgress / 100)}
                  />
                </svg>
                <div className="absolute inset-0 flex items-center justify-center">
                  {isHoldingUnlock ? (
                    <Unlock className="h-6 w-6 text-white/80" />
                  ) : (
                    <Lock className="h-6 w-6 text-white/55" />
                  )}
                </div>
              </div>

              <div className="flex flex-col items-center gap-1.5 w-48">
                <span className="text-xs font-bold tracking-wide text-white/75">
                  {isHoldingUnlock ? 'Menahan... Buka Kunci' : 'Tahan 1,5 Detik Buka Kunci'}
                </span>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                  <div
                    className="h-full rounded-full transition-[width] duration-75"
                    style={{
                      width: `${unlockProgress}%`,
                      backgroundColor: theme.hexAccent,
                    }}
                  />
                </div>
              </div>
            </button>

            <p className="text-[11px] text-white/25 text-center max-w-[240px]">
              Sentuhan di layar diblokir agar aman saat HP masuk saku.
            </p>
          </div>
        </div>
      )}
    </div>
  );
};
