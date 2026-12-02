import { SavedPlaylist, Song } from '../types/karaoke';

const PLAYLIST_STORAGE_KEY = 'diskomlekau_saved_playlists_v1';

export const PLAYLIST_NAME_SUGGESTIONS: string[] = [
  'Dangdut Asik',
  'Slow Rock',
  'Favorit Pribadi',
  'Tembang Kenangan',
  'Pop Indo Hits',
];

function sanitizeSong(raw: any): Song | null {
  if (!raw || typeof raw.id !== 'string' || !raw.id.trim()) return null;
  return {
    id: raw.id.trim(),
    title: typeof raw.title === 'string' && raw.title.trim() ? raw.title.trim() : 'Lagu Karaoke',
    channelTitle: typeof raw.channelTitle === 'string' ? raw.channelTitle : 'YouTube Karaoke',
    thumbnailUrl:
      typeof raw.thumbnailUrl === 'string' && raw.thumbnailUrl.trim()
        ? raw.thumbnailUrl.trim()
        : `https://img.youtube.com/vi/${raw.id.trim()}/hqdefault.jpg`,
    duration: typeof raw.duration === 'string' ? raw.duration : undefined,
    publishedAt: typeof raw.publishedAt === 'string' ? raw.publishedAt : undefined,
    isCurated: typeof raw.isCurated === 'boolean' ? raw.isCurated : undefined,
  };
}

export function loadSavedPlaylists(): SavedPlaylist[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(PLAYLIST_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((p) => p && typeof p.id === 'string' && typeof p.name === 'string')
      .map((p) => ({
        id: p.id,
        name: p.name.trim() || 'Playlist Pribadi',
        songs: Array.isArray(p.songs) ? p.songs.map(sanitizeSong).filter(Boolean) as Song[] : [],
        createdAt: typeof p.createdAt === 'number' ? p.createdAt : Date.now(),
        updatedAt: typeof p.updatedAt === 'number' ? p.updatedAt : Date.now(),
      }));
  } catch {
    return [];
  }
}

export function saveSavedPlaylists(playlists: SavedPlaylist[]): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(PLAYLIST_STORAGE_KEY, JSON.stringify(playlists));
  } catch (err) {
    console.warn('[PlaylistStorage] Failed to persist playlists:', err);
  }
}

export function createSavedPlaylist(
  current: SavedPlaylist[],
  name: string,
  initialSongs: Song[] = []
): { playlists: SavedPlaylist[]; created: SavedPlaylist } {
  const cleanName = name.trim() || 'Playlist Baru';
  const deduplicatedSongs: Song[] = [];
  const seen = new Set<string>();
  for (const s of initialSongs) {
    const clean = sanitizeSong(s);
    if (clean && !seen.has(clean.id)) {
      seen.add(clean.id);
      deduplicatedSongs.push(clean);
    }
  }

  const now = Date.now();
  const created: SavedPlaylist = {
    id: `pl-${now}-${Math.random().toString(36).slice(2, 7)}`,
    name: cleanName,
    songs: deduplicatedSongs,
    createdAt: now,
    updatedAt: now,
  };
  const next = [created, ...current];
  saveSavedPlaylists(next);
  return { playlists: next, created };
}

export function addSongToSavedPlaylist(
  current: SavedPlaylist[],
  playlistId: string,
  song: Song
): { playlists: SavedPlaylist[]; added: boolean } {
  const clean = sanitizeSong(song);
  if (!clean) return { playlists: current, added: false };

  let added = false;
  const next = current.map((pl) => {
    if (pl.id !== playlistId) return pl;
    if (pl.songs.some((s) => s.id === clean.id)) {
      return pl;
    }
    added = true;
    return {
      ...pl,
      songs: [...pl.songs, clean],
      updatedAt: Date.now(),
    };
  });

  if (added) {
    saveSavedPlaylists(next);
  }
  return { playlists: next, added };
}

export function removeSongFromSavedPlaylist(
  current: SavedPlaylist[],
  playlistId: string,
  songId: string
): SavedPlaylist[] {
  const next = current.map((pl) => {
    if (pl.id !== playlistId) return pl;
    return {
      ...pl,
      songs: pl.songs.filter((s) => s.id !== songId),
      updatedAt: Date.now(),
    };
  });
  saveSavedPlaylists(next);
  return next;
}

export function deleteSavedPlaylist(
  current: SavedPlaylist[],
  playlistId: string
): SavedPlaylist[] {
  const next = current.filter((pl) => pl.id !== playlistId);
  saveSavedPlaylists(next);
  return next;
}

export function renameSavedPlaylist(
  current: SavedPlaylist[],
  playlistId: string,
  newName: string
): SavedPlaylist[] {
  const trimmed = newName.trim();
  if (!trimmed) return current;
  const next = current.map((pl) =>
    pl.id === playlistId ? { ...pl, name: trimmed, updatedAt: Date.now() } : pl
  );
  saveSavedPlaylists(next);
  return next;
}
