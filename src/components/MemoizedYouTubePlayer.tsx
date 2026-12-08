import React, { useEffect, useMemo, useRef } from 'react';

interface MemoizedTvYouTubeEmbedProps {
  videoId: string;
  isPlaying: boolean;
  audioVolume: number;
  isMuted: boolean;
}

/**
 * Komponen pemutar YouTube TV yang terisolasi penuh dengan React.memo.
 * - Iframe TIDAK pernah reload atau berubah src saat isPlaying, volume, atau status Smart MC berubah.
 * - Mencegah re-buffering berulang di Samsung Smart TV (Tizen OS):
 *   1. `autoplay` di-freeze per videoId (autoplay=0 jika pantun sedang dibacakan agar tidak rebutan decoder audio).
 *   2. Tanpa parameter `vq=medium` yang memaksa perpindahan kualitas/flush buffer di Tizen.
 *   3. Deduplikasi perintah `postMessage` (`playVideo` / `pauseVideo` / `setVolume`) berdasarkan playerState YouTube
 *      agar `playVideo` tidak pernah dikirim berulang saat video sudah playing (1) atau buffering (3).
 *   4. Tanpa `willChange: 'transform'` pada layer full-screen agar memori GPU Smart TV tidak terkuras.
 */
const TvYouTubeEmbedComponent: React.FC<MemoizedTvYouTubeEmbedProps> = ({
  videoId,
  isPlaying,
  audioVolume,
  isMuted,
}) => {
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const audioVolumeRef = useRef<number>(audioVolume);
  const isMutedRef = useRef<boolean>(isMuted);
  const isPlayingRef = useRef<boolean>(isPlaying);

  const hasLoadedRef = useRef<boolean>(false);
  const initialAutoplayRef = useRef<boolean>(isPlaying);
  // YouTube playerState: -1 unstarted, 0 ended, 1 playing, 2 paused, 3 buffering, 5 cued
  const playerStateRef = useRef<number>(-1);
  const lastPlayCmdAtRef = useRef<number>(0);
  const lastPauseCmdAtRef = useRef<number>(0);
  const lastAppliedMuteRef = useRef<boolean | null>(null);
  const lastAppliedVolumeRef = useRef<number | null>(null);
  const postLoadCheckTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const playTransitionTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  audioVolumeRef.current = audioVolume;
  isMutedRef.current = isMuted;
  isPlayingRef.current = isPlaying;

  // Bangun URL iframe HANYA ketika videoId berubah (isPlaying sengaja dibaca dari ref agar iframe TIDAK pernah reload)
  const iframeSrc = useMemo(() => {
    if (!videoId) return '';
    const autoplayFlag = isPlayingRef.current ? 1 : 0;
    initialAutoplayRef.current = autoplayFlag === 1;
    const videoOrigin = typeof window !== 'undefined' ? window.location.origin : '';
    return `https://www.youtube.com/embed/${videoId}?autoplay=${autoplayFlag}&enablejsapi=1&rel=0&iv_load_policy=3&cc_load_policy=0&playsinline=1&controls=0&modestbranding=1&origin=${encodeURIComponent(
      videoOrigin
    )}`;
  }, [videoId]);

  const sendCommand = (func: string, args: unknown[] = []) => {
    const win = iframeRef.current?.contentWindow;
    if (!win) return;
    try {
      win.postMessage(JSON.stringify({ event: 'command', func, args }), '*');
    } catch {}
  };

  const syncVolumeIfNeeded = (force = false) => {
    if (!hasLoadedRef.current) return;
    const muted = isMutedRef.current;
    const vol = audioVolumeRef.current;
    if (force || lastAppliedMuteRef.current !== muted) {
      lastAppliedMuteRef.current = muted;
      sendCommand(muted ? 'mute' : 'unMute');
    }
    if (!muted && (force || lastAppliedVolumeRef.current !== vol)) {
      lastAppliedVolumeRef.current = vol;
      sendCommand('setVolume', [vol]);
    }
  };

  const requestPlayOnce = () => {
    if (!hasLoadedRef.current || !isPlayingRef.current) return;
    const st = playerStateRef.current;
    // Jangan kirim playVideo ulang jika sudah playing (1) atau sedang buffering (3)
    if (st === 1 || st === 3) return;
    const now = Date.now();
    if (now - lastPlayCmdAtRef.current < 1200) return;
    lastPlayCmdAtRef.current = now;
    syncVolumeIfNeeded(false);
    sendCommand('playVideo');
  };

  const requestPauseOnce = () => {
    if (!hasLoadedRef.current || isPlayingRef.current) return;
    const st = playerStateRef.current;
    // Jangan kirim pauseVideo jika belum pernah mulai dengan autoplay=0 atau sudah pause/cued
    if (st === 2 || st === 5 || (st === -1 && !initialAutoplayRef.current)) return;
    const now = Date.now();
    if (now - lastPauseCmdAtRef.current < 800) return;
    lastPauseCmdAtRef.current = now;
    sendCommand('pauseVideo');
  };

  // Pantau playerState khusus dari iframe YouTube ini untuk mencegah perintah playVideo/pauseVideo duplikat
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const handleMessage = (event: MessageEvent) => {
      const iframeWin = iframeRef.current?.contentWindow;
      if (!iframeWin || event.source !== iframeWin) return;
      if (typeof event.data !== 'string') return;
      try {
        const parsed = JSON.parse(event.data);
        if (parsed.event === 'onStateChange') {
          const nextState = typeof parsed.info === 'number' ? parsed.info : parsed.data;
          if (typeof nextState === 'number') {
            playerStateRef.current = nextState;
          }
        } else if (parsed.event === 'infoDelivery' && typeof parsed.info?.playerState === 'number') {
          playerStateRef.current = parsed.info.playerState;
        }
      } catch {}
    };
    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, []);

  // Reset state pelacakan secara bersih hanya saat videoId benar-benar berganti
  useEffect(() => {
    hasLoadedRef.current = false;
    playerStateRef.current = -1;
    lastPlayCmdAtRef.current = 0;
    lastPauseCmdAtRef.current = 0;
    lastAppliedMuteRef.current = null;
    lastAppliedVolumeRef.current = null;

    if (postLoadCheckTimerRef.current) {
      clearTimeout(postLoadCheckTimerRef.current);
      postLoadCheckTimerRef.current = null;
    }
    if (playTransitionTimerRef.current) {
      clearTimeout(playTransitionTimerRef.current);
      playTransitionTimerRef.current = null;
    }

    return () => {
      if (postLoadCheckTimerRef.current) {
        clearTimeout(postLoadCheckTimerRef.current);
        postLoadCheckTimerRef.current = null;
      }
      if (playTransitionTimerRef.current) {
        clearTimeout(playTransitionTimerRef.current);
        playTransitionTimerRef.current = null;
      }
    };
  }, [videoId]);

  // Sinkronisasi play/pause via postMessage TANPA reload iframe & TANPA spam saat buffering
  useEffect(() => {
    if (playTransitionTimerRef.current) {
      clearTimeout(playTransitionTimerRef.current);
      playTransitionTimerRef.current = null;
    }
    if (!hasLoadedRef.current) return;

    if (isPlaying) {
      requestPlayOnce();
      // Satu kali verifikasi ringan jika YouTube player di Tizen belum sempat merespons saat pantun baru selesai
      playTransitionTimerRef.current = setTimeout(() => {
        playTransitionTimerRef.current = null;
        if (isPlayingRef.current && hasLoadedRef.current) {
          const st = playerStateRef.current;
          if (st !== 1 && st !== 3) {
            requestPlayOnce();
          }
        }
      }, 1500);
    } else {
      requestPauseOnce();
    }
  }, [isPlaying]);

  // Sinkronisasi volume & mute via postMessage hanya jika nilainya berubah (tanpa ducking)
  useEffect(() => {
    syncVolumeIfNeeded(false);
  }, [audioVolume, isMuted]);

  if (!videoId || !iframeSrc) return null;

  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        position: 'relative',
        backgroundColor: '#000000',
      }}
    >
      <iframe
        ref={iframeRef}
        key={videoId}
        src={iframeSrc}
        loading="eager"
        className="tv-stage-iframe"
        style={{
          width: '100%',
          height: '100%',
          border: 0,
          display: 'block',
          backgroundColor: '#000000',
          position: 'relative',
          zIndex: 1,
        }}
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
        allowFullScreen
        title="DISKOMLEK KARAOKE Video Player"
        onLoad={() => {
          hasLoadedRef.current = true;
          try {
            const win = iframeRef.current?.contentWindow;
            if (!win) return;
            win.postMessage(JSON.stringify({ event: 'listening', id: 1 }), '*');
            syncVolumeIfNeeded(true);

            if (isPlayingRef.current && !initialAutoplayRef.current) {
              // Video dimuat dengan autoplay=0 selama pantun, lalu pantun sudah selesai sebelum onLoad
              requestPlayOnce();
            } else if (!isPlayingRef.current && initialAutoplayRef.current) {
              requestPauseOnce();
            }

            // Satu kali pengecekan aman setelah load hanya jika isPlaying=true tapi player belum playing/buffering
            if (postLoadCheckTimerRef.current) {
              clearTimeout(postLoadCheckTimerRef.current);
            }
            postLoadCheckTimerRef.current = setTimeout(() => {
              postLoadCheckTimerRef.current = null;
              if (isPlayingRef.current && playerStateRef.current !== 1 && playerStateRef.current !== 3) {
                requestPlayOnce();
              }
            }, 1600);
          } catch {}
        }}
      />
    </div>
  );
};

export const MemoizedTvYouTubeEmbed = React.memo(
  TvYouTubeEmbedComponent,
  (prev, next) =>
    prev.videoId === next.videoId &&
    prev.isPlaying === next.isPlaying &&
    prev.audioVolume === next.audioVolume &&
    prev.isMuted === next.isMuted
);

/**
 * Container DOM target untuk YouTube IFrame API di tampilan Master Cockpit.
 * Dibungkus React.memo agar node DOM iframe YouTube tidak pernah disentuh ulang oleh React reconciliation.
 */
export const MemoizedMasterYouTubeTarget = React.memo(
  ({ hidden }: { hidden: boolean }) => (
    <div
      style={{
        width: '100%',
        height: '100%',
        display: hidden ? 'none' : 'block',
        backgroundColor: '#000000',
      }}
    >
      <div id="karaoke-yt-iframe-target" style={{ width: '100%', height: '100%', position: 'relative', zIndex: 1 }} />
    </div>
  ),
  (prev, next) => prev.hidden === next.hidden
);
