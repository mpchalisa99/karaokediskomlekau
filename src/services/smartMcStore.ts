import { useSyncExternalStore } from 'react';
import { SmartMcAnnouncement } from '../types/karaoke';

export interface SmartMcViewState {
  activeMcAnnouncement: SmartMcAnnouncement | null;
  isSmartMcVisible: boolean;
  isMcSpeaking: boolean;
}

let state: SmartMcViewState = {
  activeMcAnnouncement: null,
  isSmartMcVisible: false,
  isMcSpeaking: false,
};

const listeners = new Set<() => void>();

function emitChange(): void {
  listeners.forEach((listener) => {
    try {
      listener();
    } catch {}
  });
}

export function getSmartMcSnapshot(): SmartMcViewState {
  return state;
}

export function subscribeSmartMc(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function updateSmartMcStore(patch: Partial<SmartMcViewState>): void {
  const nextAnnouncement =
    patch.activeMcAnnouncement !== undefined ? patch.activeMcAnnouncement : state.activeMcAnnouncement;
  const nextVisible =
    patch.isSmartMcVisible !== undefined ? patch.isSmartMcVisible : state.isSmartMcVisible;
  const nextSpeaking =
    patch.isMcSpeaking !== undefined ? patch.isMcSpeaking : state.isMcSpeaking;

  if (
    nextAnnouncement === state.activeMcAnnouncement &&
    nextVisible === state.isSmartMcVisible &&
    nextSpeaking === state.isMcSpeaking
  ) {
    return;
  }

  state = {
    activeMcAnnouncement: nextAnnouncement,
    isSmartMcVisible: nextVisible,
    isMcSpeaking: nextSpeaking,
  };
  if (typeof document !== 'undefined') {
    try {
      document.documentElement.classList.toggle('tv-pantun-active', Boolean(nextVisible && nextAnnouncement));
    } catch {}
  }
  emitChange();
}

export function resetSmartMcStore(): void {
  updateSmartMcStore({
    activeMcAnnouncement: null,
    isSmartMcVisible: false,
    isMcSpeaking: false,
  });
}

export function useSmartMcViewState(): SmartMcViewState {
  return useSyncExternalStore(subscribeSmartMc, getSmartMcSnapshot, getSmartMcSnapshot);
}
