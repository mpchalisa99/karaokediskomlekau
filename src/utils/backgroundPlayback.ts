import { Song } from '../types/karaoke';

interface MediaMetadataPayload {
  song: Song | null;
  singerName?: string | null;
}

interface MediaHandlers {
  onPlay: () => void;
  onPause: () => void;
  onNextTrack: () => void;
  onPreviousTrack: () => void;
  onSeekTo?: (seekTime: number) => void;
  onSeekBy?: (offsetSeconds: number) => void;
  onStop?: () => void;
}

/**
 * Menghasilkan WAV PCM 16-bit mono berdurasi 2 detik dengan dither sub-audible (-90 dB).
 * Dither sangat kecil (±1 / 32767) memastikan OS (Android/iOS) mengenali aliran audio aktif
 * tanpa terdengar sama sekali oleh telinga manusia.
 */
function createSubAudibleWavUrl(): string {
  const sampleRate = 8000;
  const durationSec = 2;
  const numSamples = sampleRate * durationSec;
  const dataBytes = numSamples * 2;
  const buffer = new ArrayBuffer(44 + dataBytes);
  const view = new DataView(buffer);

  const writeStr = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  };

  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + dataBytes, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true); // PCM chunk size
  view.setUint16(20, 1, true); // PCM format
  view.setUint16(22, 1, true); // Mono
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true); // Byte rate
  view.setUint16(32, 2, true); // Block align
  view.setUint16(34, 16, true); // Bits per sample
  writeStr(36, 'data');
  view.setUint32(40, dataBytes, true);

  for (let i = 0; i < numSamples; i++) {
    // ±1 LSB dither (-90 dBFS): tidak terdengar, tetapi mencegah suspensi tab di latar belakang
    view.setInt16(44 + i * 2, i % 2 === 0 ? 1 : -1, true);
  }

  const blob = new Blob([buffer], { type: 'audio/wav' });
  return URL.createObjectURL(blob);
}

class CompactBackgroundAudioEngine {
  private audioEl: HTMLAudioElement | null = null;
  private wavUrl: string | null = null;
  private audioCtx: AudioContext | null = null;
  private oscNode: OscillatorNode | null = null;
  private gainNode: GainNode | null = null;
  private isUnlocked = false;
  private isActive = false;

  private ensureAudioElement(): HTMLAudioElement | null {
    if (typeof window === 'undefined' || typeof document === 'undefined') return null;
    if (this.audioEl) return this.audioEl;

    try {
      if (!this.wavUrl) {
        this.wavUrl = createSubAudibleWavUrl();
      }
      const audio = document.createElement('audio');
      audio.src = this.wavUrl;
      audio.loop = true;
      audio.preload = 'auto';
      audio.muted = false;
      audio.volume = 0.02;
      audio.setAttribute('playsinline', '');
      audio.setAttribute('webkit-playsinline', '');
      audio.setAttribute('aria-hidden', 'true');
      audio.style.display = 'none';
      document.body.appendChild(audio);
      this.audioEl = audio;
      return audio;
    } catch {
      return null;
    }
  }

  private ensureWebAudioKeepAlive(): void {
    if (typeof window === 'undefined') return;
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    try {
      if (!this.audioCtx) {
        this.audioCtx = new AudioCtx();
      }
      if (this.audioCtx.state === 'suspended') {
        this.audioCtx.resume().catch(() => {});
      }
      if (!this.oscNode) {
        const osc = this.audioCtx.createOscillator();
        const gain = this.audioCtx.createGain();
        osc.type = 'sine';
        osc.frequency.value = 1;
        gain.gain.value = 0.00001;
        osc.connect(gain);
        gain.connect(this.audioCtx.destination);
        osc.start();
        this.oscNode = osc;
        this.gainNode = gain;
      }
    } catch {
      // Abaikan jika browser membatasi AudioContext
    }
  }

  public unlock(): void {
    this.isUnlocked = true;
    const audio = this.ensureAudioElement();
    if (audio && audio.paused) {
      audio.volume = 0.02;
      const playPromise = audio.play();
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch(() => {});
      }
    }
    this.ensureWebAudioKeepAlive();
  }

  public setPlaying(playing: boolean): void {
    this.isActive = playing;
    const audio = this.ensureAudioElement();

    if (playing) {
      if (audio) {
        audio.volume = 0.02;
        if (audio.paused) {
          const p = audio.play();
          if (p && typeof p.catch === 'function') {
            p.catch(() => {});
          }
        }
      }
      if (this.isUnlocked) {
        this.ensureWebAudioKeepAlive();
      }
      this.setMediaPlaybackState('playing');
    } else {
      if (audio && !audio.paused) {
        try {
          audio.pause();
        } catch {}
      }
      if (this.audioCtx && this.audioCtx.state === 'running') {
        this.audioCtx.suspend().catch(() => {});
      }
      this.setMediaPlaybackState('paused');
    }
  }

  public reinforceIfPlaying(): void {
    if (!this.isActive) return;
    const audio = this.ensureAudioElement();
    if (audio && audio.paused) {
      audio.volume = 0.02;
      const p = audio.play();
      if (p && typeof p.catch === 'function') {
        p.catch(() => {});
      }
    }
    if (this.audioCtx && this.audioCtx.state === 'suspended') {
      this.audioCtx.resume().catch(() => {});
    }
    this.setMediaPlaybackState('playing');
  }

  public setMediaPlaybackState(state: 'none' | 'paused' | 'playing'): void {
    if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) return;
    try {
      navigator.mediaSession.playbackState = state;
    } catch {}
  }

  public updateMetadata({ song, singerName }: MediaMetadataPayload): void {
    if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) return;
    if (typeof MediaMetadata === 'undefined') return;

    if (!song) {
      try {
        navigator.mediaSession.metadata = null;
        this.setMediaPlaybackState('none');
      } catch {}
      return;
    }

    const thumb = song.thumbnailUrl || `https://i.ytimg.com/vi/${song.id}/hqdefault.jpg`;
    const artistParts = [song.channelTitle || 'Karaoke Diskomlekau'];
    if (singerName) {
      artistParts.push(`Vokalis: ${singerName}`);
    }

    try {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: song.title || 'Karaoke Diskomlekau',
        artist: artistParts.join(' · '),
        album: 'Karaoke Diskomlekau Compact',
        artwork: [
          { src: thumb, sizes: '480x360', type: 'image/jpeg' },
          { src: `https://i.ytimg.com/vi/${song.id}/mqdefault.jpg`, sizes: '320x180', type: 'image/jpeg' },
          { src: '/pwa-512x512.png', sizes: '512x512', type: 'image/png' },
        ],
      });
    } catch {}
  }

  public updatePositionState(currentTime: number, duration?: number): void {
    if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) return;
    if (typeof navigator.mediaSession.setPositionState !== 'function') return;
    if (typeof duration !== 'number' || !Number.isFinite(duration) || duration <= 0) return;
    if (typeof currentTime !== 'number' || !Number.isFinite(currentTime) || currentTime < 0) return;

    try {
      navigator.mediaSession.setPositionState({
        duration,
        playbackRate: 1,
        position: Math.min(currentTime, duration),
      });
    } catch {}
  }

  public registerHandlers(handlers: MediaHandlers | null): void {
    if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) return;
    const ms = navigator.mediaSession;

    const setHandler = (
      action: MediaSessionAction,
      fn: MediaSessionActionHandler | null
    ) => {
      try {
        ms.setActionHandler(action, fn);
      } catch {
        // Sebagian browser tidak mendukung action tertentu (mis. stop / seekto)
      }
    };

    if (!handlers) {
      setHandler('play', null);
      setHandler('pause', null);
      setHandler('nexttrack', null);
      setHandler('previoustrack', null);
      setHandler('seekto', null);
      setHandler('seekbackward', null);
      setHandler('seekforward', null);
      setHandler('stop', null);
      return;
    }

    setHandler('play', () => handlers.onPlay());
    setHandler('pause', () => handlers.onPause());
    setHandler('nexttrack', () => handlers.onNextTrack());
    setHandler('previoustrack', () => handlers.onPreviousTrack());
    setHandler('stop', () => (handlers.onStop ? handlers.onStop() : handlers.onPause()));
    setHandler('seekto', (details) => {
      if (typeof details.seekTime === 'number' && handlers.onSeekTo) {
        handlers.onSeekTo(details.seekTime);
      }
    });
    setHandler('seekbackward', (details) => {
      if (handlers.onSeekBy) {
        handlers.onSeekBy(-(details.seekOffset || 10));
      }
    });
    setHandler('seekforward', (details) => {
      if (handlers.onSeekBy) {
        handlers.onSeekBy(details.seekOffset || 10);
      }
    });
  }

  public cleanup(): void {
    this.isActive = false;
    this.registerHandlers(null);
    this.setMediaPlaybackState('none');

    if (this.audioEl) {
      try {
        this.audioEl.pause();
        this.audioEl.removeAttribute('src');
        this.audioEl.remove();
      } catch {}
      this.audioEl = null;
    }

    if (this.oscNode) {
      try {
        this.oscNode.stop();
        this.oscNode.disconnect();
      } catch {}
      this.oscNode = null;
    }
    if (this.gainNode) {
      try {
        this.gainNode.disconnect();
      } catch {}
      this.gainNode = null;
    }
    if (this.audioCtx) {
      try {
        this.audioCtx.close().catch(() => {});
      } catch {}
      this.audioCtx = null;
    }
  }
}

export const compactBackgroundEngine = new CompactBackgroundAudioEngine();
