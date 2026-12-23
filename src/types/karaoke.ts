export interface Song {
  id: string; // YouTube Video ID
  title: string;
  channelTitle: string;
  thumbnailUrl: string;
  duration?: string;
  publishedAt?: string;
  isCurated?: boolean;
}

export interface QueueItem {
  queueId: string;
  song: Song;
  singerName: string;
  addedAt: number;
  priority?: boolean;
}

export interface SavedPlaylist {
  id: string;
  name: string;
  songs: Song[];
  createdAt: number;
  updatedAt: number;
}

export type SuffixFilter = 'karaoke' | 'no vocal' | 'instrumental' | 'none';

export interface CategoryPreset {
  id: string;
  label: string;
  query: string;
  description: string;
  iconName: string;
  badgeColor: string;
}

export type SoundFxType =
  | 'applause'
  | 'cheer'
  | 'airhorn'
  | 'ding'
  | 'rimshot'
  | 'boo'
  | 'laugh'
  | 'sawer'
  | 'hormat'
  | 'telor'
  | 'score_reveal';

export interface ScreenReaction {
  id: string;
  type: SoundFxType;
  label: string;
  emoji: string;
  senderName: string;
  timestamp: number;
}

export interface RemoteClientInfo {
  id: string;
  name: string;
  role: 'master' | 'client';
}

export interface RemoteNotification {
  id: string;
  message: string;
  senderName?: string;
  type?: 'info' | 'success' | 'alert';
  timestamp: number;
}

export interface JuryVote {
  clientId: string;
  juryName: string;
  score: number;
  songId: string;
  songTitle?: string;
  submittedAt: number;
}

export interface JuryScoreSummary {
  votes: JuryVote[];
  averageScore: number;
  totalVoters: number;
  calculationFormula: string;
}

export interface SongScoreData {
  song: Song;
  singerName: string;
  totalScore: number;
  grade: 'SS' | 'S' | 'A' | 'B' | 'C' | 'D';
  rankTitle: string;
  commentary: string;
  pitchAccuracy: number;
  vocalPower: number;
  stagePresence: number;
  combatSpirit: number;
  nextSong?: Song;
  nextSingerName?: string;
  evaluatedAt: number;
  juryVotes?: JuryVote[];
  juryAverageScore?: number;
  isJuryAverage?: boolean;
}

export type ConnectionStatus = 'connected' | 'reconnecting' | 'disconnected';

const SCORE_QUOTE_TIERS: Record<number, string[]> = {
  10: [
    'Signal suara hilang dari radar! Mic minta izin pulang ke markas!',
    'Menggetarkan kaca tetangga — mode pemanasan ekstrim!',
    'Frekuensi darurat! Warga sekitar siap evakuasi telinga!',
  ],
  20: [
    'Pantang mundur walau hancur, kaca tetangga ikut bergetar!',
    'Mode pemanasan berat! Yang penting niat dan nyali tetap komando!',
    'Radar menangkap suara penuh perjuangan, tetap semangat prajurit!',
  ],
  30: [
    'Penuh penghayatan meski nada masih merdeka ke segala arah!',
    'Nada ke utara, suara ke selatan — kompas vokal perlu kalibrasi!',
    'Anti-mainstream sejati! Musik ke kiri, vokal terbang ke kanan!',
  ],
  40: [
    'Lumayan buat uji nyali telinga, penuh penghayatan meski nada bebas merdeka!',
    'Vokal eksperimental tingkat lanjut — unik dan penuh keberanian!',
    'Bikin komandan tersenyum penuh makna, lanjutkan latihan!',
  ],
  50: [
    'Aman terkendali di jalur tengah, bikin tetangga standby nelpon damkar!',
    'Setengah jalan menuju panggung juara, napas masih hemat kuota!',
    'Stabil di zona aman — sedikit lagi tembus batas kecepatan suara!',
  ],
  60: [
    'Aman terkendali di jalur tengah! Nada pas, gaya tetap gagah!',
    'Sudah mulai terdeteksi radar merdu, tinggal tambah power dikit!',
    'Penampilan solid kelas prajurit, bikin suasana makin hangat!',
  ],
  70: [
    'Mulai bikin seisi ruangan ikut bergoyang! Bintang konser panggung!',
    'Vokal mantap mengudara! Penonton mulai rebutan tepuk tangan!',
    'Goyang terus komando! Irama masuk, penghayatan tembus!',
  ],
  80: [
    'Lolos audisi tingkat markas! Mulai bikin seisi ruangan ikut bergoyang!',
    'Suara jernih sejernih layar radar! Siap jadi andalan panggung!',
    'Penampilan berkelas, seluruh ruangan langsung ikut bernyanyi!',
  ],
  90: [
    'Hampir sempurna seperti rekaman studio! Suara dahsyat, TV mau retak!',
    'Kualitas audio HD! Dewan juri langsung angkat jempol dua!',
    'Nyaris tanpa celah! Bisa bikin penyanyi aslinya ketar-ketir!',
  ],
  100: [
    'Legenda panggung Diskomlekau! Penyanyi dadakan resmi naik pangkat!',
    'Fix penyanyi asli nyamar! Nilai mutlak 100, langsung masuk hall of fame!',
    'Puncak kejayaan vokal TNI AU! Satu kompi langsung standing ovation!',
  ],
};

export function getScoreQuote(score: number, seed?: string | number): string {
  const s = Math.max(0, Math.min(100, Math.round(score)));
  const tier = Math.min(100, Math.max(10, Math.round(s / 10) * 10));
  const pool = SCORE_QUOTE_TIERS[tier] || SCORE_QUOTE_TIERS[80];
  let offset = s;
  if (seed !== undefined) {
    const str = String(seed);
    for (let i = 0; i < str.length; i++) {
      offset = (offset * 31 + str.charCodeAt(i)) >>> 0;
    }
  }
  return pool[offset % pool.length];
}

export type SmartMcTier = 'low' | 'medium' | 'high' | 'manual';

export type McUniformType = 'biru' | 'loreng';

export interface SmartMcAnnouncement {
  id: string;
  tier: SmartMcTier;
  badge: string;
  mcUniform?: McUniformType;
  pantunLines: [string, string, string, string];
  sampiran?: [string, string] | string[];
  isi?: [string, string] | string[];
  komentar?: string;
  namaVokalis?: string;
  judulLagu?: string;
  commentary: string;
  fullSpeechText: string;
  singerName: string;
  songTitle: string;
  score?: number;
  triggeredBy?: string;
  isManual?: boolean;
  nextSongTitle?: string;
  timestamp: number;
}

export type WebSocketMessageType =
  | 'PING'
  | 'PONG'
  | 'HEARTBEAT'
  | 'CLIENT_CONNECTED'
  | 'JOIN_ROOM'
  | 'INIT_STATE'
  | 'STATE_UPDATE'
  | 'CLIENT_COUNT_UPDATE'
  | 'SYNC_STATE'
  | 'SYNC_QUEUE'
  | 'ADD_QUEUE_ITEM'
  | 'REMOVE_QUEUE_ITEM'
  | 'MOVE_QUEUE_ITEM'
  | 'PLAY_NOW'
  | 'SKIP_NEXT'
  | 'TOGGLE_PAUSE'
  | 'PLAY_SOUND_FX'
  | 'SET_SINGER'
  | 'MUSIC_SYNC_DELAY'
  | 'SET_MUSIC_VOLUME'
  | 'CLIENT_MIC_AUDIO_DATA'
  | 'RTC_MIC_LEVEL'
  | 'RTC_OFFER'
  | 'RTC_ANSWER'
  | 'RTC_ICE_CANDIDATE'
  | 'RTC_MIC_PARAMS'
  | 'RTC_MIC_STATUS'
  | 'SUBMIT_JURY_SCORE'
  | 'SYNC_JURY_SCORES'
  | 'TRIGGER_SMART_MC'
  | 'SHOW_PANTUN'
  | 'SMART_MC_STATUS'
  | 'PANTUN_ENABLED_UPDATE'
  | 'THEME_UPDATE';

export interface WebSocketMessage {
  type: WebSocketMessageType;
  roomId?: string;
  payload?: any;
  senderName?: string;
  timestamp: number;
}

export type CompactTheme = 'militer' | 'modern' | 'klasik' | 'merah_putih' | 'black';

export const THEMES: Record<
  CompactTheme,
  {
    name: string;
    bg: string;
    bgDeep: string;
    surface: string;
    surfaceAlt: string;
    surfaceHeader: string;
    border: string;
    borderAccent: string;
    pillBg: string;
    accent: string;
    accentBg: string;
    accentText: string;
    primaryBtn: string;
    subText: string;
    text: string;
    cardBg: string;
    inputBg: string;
    headerBg: string;
    hexBg: string;
    hexBgDeep: string;
    hexSurface: string;
    hexHeader: string;
    hexBorder: string;
    hexAccent: string;
    hexAccentSoft: string;
  }
> = {
  militer: {
    name: 'Militer',
    bg: 'bg-[#1E241E]',
    bgDeep: 'bg-[#171C17]',
    surface: 'bg-[#313930]',
    surfaceAlt: 'bg-[#283027]',
    surfaceHeader: 'bg-[#242B23]',
    border: 'border-[#4A5448]',
    borderAccent: 'border-[#E5A95C]/60',
    pillBg: 'bg-[#191E19]',
    accent: 'text-[#E5A95C]',
    accentBg: 'bg-[#E5A95C]',
    accentText: 'text-[#181C17]',
    primaryBtn: 'bg-[#E5A95C] hover:bg-[#D49B4B] text-[#181C17]',
    subText: 'text-[#B5BEB2]',
    text: 'text-[#F4F5F0]',
    cardBg: 'bg-[#313930]',
    inputBg: 'bg-[#1E241E]',
    headerBg: 'bg-[#242B23]',
    hexBg: '#1E241E',
    hexBgDeep: '#151A15',
    hexSurface: '#313930',
    hexHeader: '#242B23',
    hexBorder: '#4A5448',
    hexAccent: '#E5A95C',
    hexAccentSoft: 'rgba(229, 169, 92, 0.38)',
  },
  modern: {
    name: 'Modern',
    bg: 'bg-[#0F172A]',
    bgDeep: 'bg-[#060E20]',
    surface: 'bg-[#1E293B]',
    surfaceAlt: 'bg-[#091838]',
    surfaceHeader: 'bg-[#07132C]',
    border: 'border-[#334155]',
    borderAccent: 'border-sky-400/60',
    pillBg: 'bg-[#061229]',
    accent: 'text-[#38BDF8]',
    accentBg: 'bg-[#38BDF8]',
    accentText: 'text-[#0F172A]',
    primaryBtn: 'bg-gradient-to-r from-[#38BDF8] to-[#818CF8] hover:opacity-90 text-[#0F172A]',
    subText: 'text-[#94A3B8]',
    text: 'text-[#F8FAFC]',
    cardBg: 'bg-[#1E293B]',
    inputBg: 'bg-[#0B0F19]',
    headerBg: 'bg-[#07132C]',
    hexBg: '#0F172A',
    hexBgDeep: '#060E20',
    hexSurface: '#1E293B',
    hexHeader: '#07132C',
    hexBorder: '#334155',
    hexAccent: '#38BDF8',
    hexAccentSoft: 'rgba(56, 189, 248, 0.4)',
  },
  klasik: {
    name: 'Klasik',
    bg: 'bg-[#181512]',
    bgDeep: 'bg-[#120F0D]',
    surface: 'bg-[#26211D]',
    surfaceAlt: 'bg-[#211C18]',
    surfaceHeader: 'bg-[#1F1B18]',
    border: 'border-[#443831]',
    borderAccent: 'border-[#F59E0B]/60',
    pillBg: 'bg-[#14110F]',
    accent: 'text-[#F59E0B]',
    accentBg: 'bg-[#F59E0B]',
    accentText: 'text-[#181512]',
    primaryBtn: 'bg-[#F59E0B] hover:bg-[#D97706] text-[#181512]',
    subText: 'text-[#A89F91]',
    text: 'text-[#FAF5FF]',
    cardBg: 'bg-[#26211D]',
    inputBg: 'bg-[#181512]',
    headerBg: 'bg-[#1F1B18]',
    hexBg: '#181512',
    hexBgDeep: '#120F0D',
    hexSurface: '#26211D',
    hexHeader: '#1F1B18',
    hexBorder: '#443831',
    hexAccent: '#F59E0B',
    hexAccentSoft: 'rgba(245, 158, 11, 0.4)',
  },
  merah_putih: {
    name: 'Merah Putih',
    bg: 'bg-[#1A070B]',
    bgDeep: 'bg-[#110306]',
    surface: 'bg-[#2C0C12]',
    surfaceAlt: 'bg-[#22080D]',
    surfaceHeader: 'bg-[#7F1D1D]',
    border: 'border-[#EF4444]/45',
    borderAccent: 'border-white/75',
    pillBg: 'bg-[#140407]',
    accent: 'text-[#FF5A5F]',
    accentBg: 'bg-[#DC2626]',
    accentText: 'text-white',
    primaryBtn: 'bg-white hover:bg-rose-50 text-[#991B1B]',
    subText: 'text-[#FECACA]',
    text: 'text-white',
    cardBg: 'bg-[#2C0C12]',
    inputBg: 'bg-[#140407]',
    headerBg: 'bg-[#7F1D1D]',
    hexBg: '#1A070B',
    hexBgDeep: '#110306',
    hexSurface: '#2C0C12',
    hexHeader: '#7F1D1D',
    hexBorder: '#EF4444',
    hexAccent: '#FFFFFF',
    hexAccentSoft: 'rgba(239, 68, 68, 0.45)',
  },
  black: {
    name: 'Black',
    bg: 'bg-[#050505]',
    bgDeep: 'bg-[#000000]',
    surface: 'bg-[#121212]',
    surfaceAlt: 'bg-[#0A0A0A]',
    surfaceHeader: 'bg-[#080808]',
    border: 'border-[#27272A]',
    borderAccent: 'border-white/55',
    pillBg: 'bg-[#000000]',
    accent: 'text-[#E4E4E7]',
    accentBg: 'bg-[#FFFFFF]',
    accentText: 'text-[#09090B]',
    primaryBtn: 'bg-[#F4F4F5] hover:bg-white text-[#09090B]',
    subText: 'text-[#A1A1AA]',
    text: 'text-[#FAFAFA]',
    cardBg: 'bg-[#121212]',
    inputBg: 'bg-[#090909]',
    headerBg: 'bg-[#080808]',
    hexBg: '#050505',
    hexBgDeep: '#000000',
    hexSurface: '#121212',
    hexHeader: '#080808',
    hexBorder: '#27272A',
    hexAccent: '#FFFFFF',
    hexAccentSoft: 'rgba(255, 255, 255, 0.28)',
  },
};

export function isValidTheme(theme: unknown): theme is CompactTheme {
  return typeof theme === 'string' && theme in THEMES;
}
