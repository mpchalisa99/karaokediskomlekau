import { McUniformType, SmartMcAnnouncement, SmartMcTier } from '../types/karaoke';
import { audioFx } from './audioFx';

interface PantunTemplate {
  id: string;
  tier: SmartMcTier;
  badge: string;
  pantunLines: [string, string, string, string];
  commentaryTemplate: string;
}

/**
 * Daftar Puluhan Pantun Jenaka & Komentar MC Militer TNI AU / Korps Elektronika (DISKOMLEKAU)
 * 100% Lokal di dalam kode (Tanpa API Key Eksternal, Tanpa OpenRouter/Gemini).
 * Dioptimalkan dengan karakter UTF-8 bersih agar bebas karakter acak di Samsung Smart TV (Tizen OS).
 * Mendukung variabel dinamis: {singer}, {song}, {score}
 */
export const SMART_MC_TEMPLATES: PantunTemplate[] = [
  // ============================================================================
  // KATEGORI 1: NILAI RENDAH (< 60) - SUPER PENDEK, KOCAK, PANTANG MUNDUR
  // ============================================================================
  {
    id: 'low-1',
    tier: 'low',
    badge: 'RADAR JAMMING // NILAI < 60',
    pantunLines: [
      'Layar radar berkedip hijau,',
      'Sinyal masuk dari angkasa.',
      'Walau suara agak kacau,',
      '{singer} tetap juara!',
    ],
    commentaryTemplate:
      'Laporan Puskodal Diskomlekau! Lagu "{song}" selesai oleh {singer} dengan skor {score}. Pantang mundur walau suara hancur!',
  },
  {
    id: 'low-2',
    tier: 'low',
    badge: 'PANTANG MUNDUR // NILAI < 60',
    pantunLines: [
      'Rudal siap di peluncur,',
      'Target terkunci tepat sasaran.',
      'Pantang mundur walau hancur,',
      'Nada meleset tetap bertahan!',
    ],
    commentaryTemplate:
      'Skor {score} untuk {singer} di lagu "{song}". Mikrofon sempat siaga satu, tapi mental juara tetap kokoh!',
  },
  {
    id: 'low-3',
    tier: 'low',
    badge: 'MENTAL PAHLAWAN // NILAI < 60',
    pantunLines: [
      'Pesawat tempur terbang rendah,',
      'Manuver tajam membelah awan.',
      'Suara fals bukan masalah,',
      'Yang penting mental pahlawan!',
    ],
    commentaryTemplate:
      'Luar biasa jiwa korsa {singer}! Skor {score} di lagu "{song}", fals dikit anggap manuver hindari radar!',
  },
  {
    id: 'low-4',
    tier: 'low',
    badge: 'SIAGA KALIBRASI // NILAI < 60',
    pantunLines: [
      'Radar Thomson berputar terang,',
      'Pantau langit siang malam.',
      'Walau nada meleset terbang,',
      '{singer} tampil tetap tenang!',
    ],
    commentaryTemplate:
      'Nilai {score} untuk {singer} pada lagu "{song}"! Segera lapor bengkel avionik untuk kalibrasi pita suara!',
  },
  {
    id: 'low-5',
    tier: 'low',
    badge: 'TEMPO KILAT // NILAI < 60',
    pantunLines: [
      'Rudal melesat secepat kilat,',
      'Asap putih tinggalkan jejak.',
      'Tempo lagu agak terlambat,',
      '{singer} gaspol terus menanjak!',
    ],
    commentaryTemplate:
      'Skor {score} berhasil diamankan {singer} lewat "{song}". Semangat tempurnya bintang lima!',
  },
  {
    id: 'low-6',
    tier: 'low',
    badge: 'LAGU BARU // NILAI < 60',
    pantunLines: [
      'Pesawat angkut mendarat mulus,',
      'Bawa logistik tepat waktu.',
      'Niat {singer} sudah tulus,',
      'Fals dikit anggap lagu baru!',
    ],
    commentaryTemplate:
      'Terima kasih {singer} untuk aksi "{song}" dengan nilai {score}. Duta Pantang Mundur Diskomlekau!',
  },

  // ============================================================================
  // KATEGORI 2: NILAI SEDANG (60 - 80) - SUPER PENDEK, STABIL, MANTAP
  // ============================================================================
  {
    id: 'med-1',
    tier: 'medium',
    badge: 'FREKUENSI JERNIH // NILAI 60 - 80',
    pantunLines: [
      'Antena komlek berdiri tegak,',
      'Frekuensi jernih tanpa gangguan.',
      'Suara {singer} mantap bergerak,',
      'Skor {score} jadi kebanggaan!',
    ],
    commentaryTemplate:
      'Frekuensi terkunci rapi! {singer} membawakan "{song}" dan meraih nilai {score} dari Dewan Juri!',
  },
  {
    id: 'med-2',
    tier: 'medium',
    badge: 'GAYA BERKELAS // NILAI 60 - 80',
    pantunLines: [
      'F-16 lepas landas pagi,',
      'Suara mesin menggelegar keras.',
      '{singer} tampil penuh energi,',
      'Skor {score} gaya berkelas!',
    ],
    commentaryTemplate:
      'Penampilan solid dari {singer}! Skor {score} di lagu "{song}" bikin ruangan makin hangat!',
  },
  {
    id: 'med-3',
    tier: 'medium',
    badge: 'DRONE PANTAU // NILAI 60 - 80',
    pantunLines: [
      'Drone quadcopter terbang melayang,',
      'Kamera fokus pantau lapangan.',
      '{singer} paling disayang,',
      'Nilai {score} resmi di tangan!',
    ],
    commentaryTemplate:
      'Dewan Juri mencatat skor {score} untuk {singer} pada lagu "{song}". Mantap komando!',
  },
  {
    id: 'med-4',
    tier: 'medium',
    badge: 'RADAR BERSIH // NILAI 60 - 80',
    pantunLines: [
      'Sinyal radar bersih sekali,',
      'Tak ada gangguan di monitor.',
      '{singer} nyanyi memikat hati,',
      'Skor {score} makin gacor!',
    ],
    commentaryTemplate:
      'Monitor utama menampilkan skor {score} untuk {singer} di lagu "{song}". Siap lanjut lagu berikutnya!',
  },
  {
    id: 'med-5',
    tier: 'medium',
    badge: 'STANDAR KOMANDAN // NILAI 60 - 80',
    pantunLines: [
      'Radio taktis ganti frekuensi,',
      'Laporan masuk dari pos depan.',
      '{singer} tampil penuh aksi,',
      'Skor {score} standar komandan!',
    ],
    commentaryTemplate:
      'Kerja bagus {singer}! Membawakan "{song}" dengan nilai {score} tanpa interferensi!',
  },
  {
    id: 'med-6',
    tier: 'medium',
    badge: 'RUDAL HANUD // NILAI 60 - 80',
    pantunLines: [
      'Rudal hanud tegak siaga,',
      'Jaga langit ibu pertiwi.',
      'Skor {score} bikin bangga,',
      '{singer} sukses menghibur kami!',
    ],
    commentaryTemplate:
      'Nilai {score} diraih {singer} pada lagu "{song}". Tetap semangat keluarga besar Diskomlekau!',
  },

  // ============================================================================
  // KATEGORI 3: NILAI TINGGI (> 80) - SUPER PENDEK, SUPERSONIK, JENDERAL VOKAL
  // ============================================================================
  {
    id: 'high-1',
    tier: 'high',
    badge: 'SUPERSONIK // NILAI > 80',
    pantunLines: [
      'Radar GCI sapu angkasa,',
      'Deteksi dini musuh mendekat.',
      '{singer} luar biasa,',
      'Skor {score} bikin terpikat!',
    ],
    commentaryTemplate:
      'LUAR BIASA! {singer} membawakan "{song}" dan meraih nilai fantastis {score}!',
  },
  {
    id: 'high-2',
    tier: 'high',
    badge: 'SUKHOI MACH 2 // NILAI > 80',
    pantunLines: [
      'Sukhoi terbang belah awan,',
      'Manuver tajam penuh gaya.',
      'Skor {score} sangat menawan,',
      '{singer} penyanyi kelas dunia!',
    ],
    commentaryTemplate:
      'Hormat komando untuk {singer}! Lagu "{song}" ditaklukkan dengan nilai tinggi {score}!',
  },
  {
    id: 'high-3',
    tier: 'high',
    badge: 'BATERAI RUDAL // NILAI > 80',
    pantunLines: [
      'Baterai rudal posisi siaga,',
      'Komando tembak tunggu perintah.',
      '{singer} tampil bangga,',
      'Skor {score} bikin meriah!',
    ],
    commentaryTemplate:
      'Rekor panggung terguncang! {singer} mencetak skor {score} di lagu "{song}"!',
  },
  {
    id: 'high-4',
    tier: 'high',
    badge: 'SATELIT EMAS // NILAI > 80',
    pantunLines: [
      'Satelit komlek pancar data,',
      'Jaringan kuat tembus samudra.',
      '{singer} meraih skor {score},',
      'Satu ruangan bersorak gembira!',
    ],
    commentaryTemplate:
      'Kejernihan vokal Ultra-HD dari {singer}! Skor {score} mutlak dari Dewan Juri Prajurit!',
  },
  {
    id: 'high-5',
    tier: 'high',
    badge: 'RADAR GM-403 // NILAI > 80',
    pantunLines: [
      'Radar GM-403 kunci sasaran,',
      'Deteksi jauh tanpa celah.',
      '{singer} dapat {score} gemilang,',
      'Bikin juri langsung menyerah!',
    ],
    commentaryTemplate:
      'Akurasi nada seakurat radar GM-403! Selamat untuk {singer} dengan nilai {score}!',
  },
  {
    id: 'high-6',
    tier: 'high',
    badge: 'MAESTRO DISKOMLEKAU // NILAI > 80',
    pantunLines: [
      'Korps Elektronika penuh inovasi,',
      'Teknologi canggih jadi andalan.',
      '{singer} nilai {score} tinggi,',
      'Panggung Diskomlekau jadi panutan!',
    ],
    commentaryTemplate:
      'Maestro vokal Korps Elektronika! {singer} menutup "{song}" dengan nilai {score}!',
  },

  // ============================================================================
  // KATEGORI 4: PANTUN UTAMA SUPER PENDEK (AWAL LAGU & TOMBOL "PANTUN MC")
  // 20 Pantun Basis Utama + 10 Tambahan Sukhoi/T-50/Thomson/GM-403/Hanud/Satelit
  // ============================================================================
  {
    id: 'man-1',
    tier: 'manual',
    badge: 'RADAR HIJAU // SMART MC',
    pantunLines: [
      'Layar radar berkedip hijau,',
      'Sinyal masuk dari angkasa.',
      'Walau suara agak kacau,',
      '{singer} tetap juara!',
    ],
    commentaryTemplate:
      'Smart MC Diskomlekau memanggil {singer} di lagu "{song}". Tetap semangat juara!',
  },
  {
    id: 'man-2',
    tier: 'manual',
    badge: 'PANTANG MUNDUR // SMART MC',
    pantunLines: [
      'Rudal siap di peluncur,',
      'Target terkunci tepat sasaran.',
      'Pantang mundur walau hancur,',
      'Nada meleset tetap bertahan!',
    ],
    commentaryTemplate:
      'Semboyan komando untuk {singer} di lagu "{song}": pantang mundur walau nada meleset!',
  },
  {
    id: 'man-3',
    tier: 'manual',
    badge: 'MENTAL PAHLAWAN // SMART MC',
    pantunLines: [
      'Pesawat tempur terbang rendah,',
      'Manuver tajam membelah awan.',
      'Suara fals bukan masalah,',
      'Yang penting mental pahlawan!',
    ],
    commentaryTemplate:
      'Ayo {singer}, hajar lagu "{song}" dengan mental pahlawan TNI Angkatan Udara!',
  },
  {
    id: 'man-4',
    tier: 'manual',
    badge: 'DRONE INTAI // SMART MC',
    pantunLines: [
      'Drone intai terbang tinggi,',
      'Kirim data ke ruang kendali.',
      'Mic digenggam sepenuh hati,',
      'Lagu selesai tepuk tangan beri!',
    ],
    commentaryTemplate:
      'Seluruh penonton siapkan tepuk tangan paling meriah untuk {singer} di lagu "{song}"!',
  },
  {
    id: 'man-5',
    tier: 'manual',
    badge: 'ANTENA KOMLEK // SMART MC',
    pantunLines: [
      'Antena komlek berdiri tegak,',
      'Frekuensi jernih tanpa gangguan.',
      'Tarik napas jangan mendadak,',
      'Nada tinggi jangan dipaksakan!',
    ],
    commentaryTemplate:
      'Pesan hangat Smart MC untuk {singer}: santai saja menaklukkan nada tinggi "{song}"!',
  },
  {
    id: 'man-6',
    tier: 'manual',
    badge: 'RADAR GCI // SMART MC',
    pantunLines: [
      'Radar GCI sapu angkasa,',
      'Deteksi dini musuh mendekat.',
      '{singer} luar biasa,',
      'Suara berat bikin terpikat!',
    ],
    commentaryTemplate:
      'Radar GCI mengunci penampilan memikat {singer} pada lagu "{song}"!',
  },
  {
    id: 'man-7',
    tier: 'manual',
    badge: 'RUDAL KILAT // SMART MC',
    pantunLines: [
      'Rudal melesat secepat kilat,',
      'Asap putih tinggalkan jejak.',
      'Tempo lagu agak terlambat,',
      'Tetap gaspol jangan menginjak!',
    ],
    commentaryTemplate:
      'Gaspol terus {singer} kejar ketukan lagu "{song}"!',
  },
  {
    id: 'man-8',
    tier: 'manual',
    badge: 'F-16 FIGHTING // SMART MC',
    pantunLines: [
      'F-16 lepas landas pagi,',
      'Suara mesin menggelegar keras.',
      'Kalah merdu tak usah rugi,',
      'Yang penting gaya paling berkelas!',
    ],
    commentaryTemplate:
      'Gaya panggung {singer} di lagu "{song}" resmi paling berkelas malam ini!',
  },
  {
    id: 'man-9',
    tier: 'manual',
    badge: 'SATELIT ORBIT // SMART MC',
    pantunLines: [
      'Satelit orbit jaga jaringan,',
      'Komando nyambung seluruh nusantara.',
      'Pegang mic kayak pegang senapan,',
      'Bidik nada jangan sampai cedera!',
    ],
    commentaryTemplate:
      'Bidik setiap nada "{song}" dengan presisi tinggi, semangat {singer}!',
  },
  {
    id: 'man-10',
    tier: 'manual',
    badge: 'DRONE QUADCOPTER // SMART MC',
    pantunLines: [
      'Drone quadcopter terbang melayang,',
      'Kamera fokus pantau lapangan.',
      '{singer} paling disayang,',
      'Walau lirik sering ketinggalan!',
    ],
    commentaryTemplate:
      'Kamera drone menyorot {singer}! Jangan berkedip baca lirik "{song}"!',
  },
  {
    id: 'man-11',
    tier: 'manual',
    badge: 'TAMBAH LAGI // SMART MC',
    pantunLines: [
      'Sinyal radar bersih sekali,',
      'Tak ada gangguan di monitor.',
      'Nyanyi satu lagu kurang kali,',
      'Tambah lagi biar makin gacor!',
    ],
    commentaryTemplate:
      'Habis lagu "{song}", langsung masukkan lagu baru dari HP biar makin gacor!',
  },
  {
    id: 'man-12',
    tier: 'manual',
    badge: 'RUDAL JARAK JAUH // SMART MC',
    pantunLines: [
      'Rudal jarak jauh siap siaga,',
      'Menjaga langit ibu pertiwi.',
      'Suara serak tetap terjaga,',
      'Diskomlekau selalu di hati!',
    ],
    commentaryTemplate:
      'Salam Swa Bhuwana Paksa! Bersama {singer} di lagu "{song}", Diskomlekau selalu di hati!',
  },
  {
    id: 'man-13',
    tier: 'manual',
    badge: 'PESAWAT ANGKUT // SMART MC',
    pantunLines: [
      'Pesawat angkut mendarat mulus,',
      'Bawa logistik tepat waktu.',
      'Niat menghibur sudah tulus,',
      'Fals dikit anggap lagu baru!',
    ],
    commentaryTemplate:
      'Yang penting niat menghibur! Lanjutkan aksi {singer} di lagu "{song}"!',
  },
  {
    id: 'man-14',
    tier: 'manual',
    badge: 'RADIO TAKTIS // SMART MC',
    pantunLines: [
      'Radio taktis ganti frekuensi,',
      'Laporan masuk dari pos depan.',
      '{singer} penuh aksi,',
      'Suara emas standar komandan!',
    ],
    commentaryTemplate:
      'Transmisi jernih dari {singer} membawakan "{song}" berstandar komandan!',
  },
  {
    id: 'man-15',
    tier: 'manual',
    badge: 'GELOMBANG RADAR // SMART MC',
    pantunLines: [
      'Gelombang radar berputar cepat,',
      'Memantau batas wilayah udara.',
      'Jangan takut nada melompat,',
      'Semua prajurit siap gembira!',
    ],
    commentaryTemplate:
      'Mari bergembira bersama {singer} pada lagu "{song}"!',
  },
  {
    id: 'man-16',
    tier: 'manual',
    badge: 'TEKNISI KOMLEK // SMART MC',
    pantunLines: [
      'Teknisi komlek cek kabel,',
      'Semua sistem dalam kondisi siap.',
      'Suara tinggi bikin sebel,',
      'Turunin oktaf tetap mantap!',
    ],
    commentaryTemplate:
      'Taktik jitu untuk {singer}: nada tinggi tinggal turunin satu oktaf di "{song}"!',
  },
  {
    id: 'man-17',
    tier: 'manual',
    badge: 'SONIC BOOM // SMART MC',
    pantunLines: [
      'Tempuh udara kecepatan tinggi,',
      'Sonic boom pecahkan sunyi.',
      'Ayo prajurit jangan berhenti,',
      'Goyang santai ikut bernyanyi!',
    ],
    commentaryTemplate:
      'Semua prajurit ayo ikut goyang santai menemani {singer} di lagu "{song}"!',
  },
  {
    id: 'man-18',
    tier: 'manual',
    badge: 'BATERAI RUDAL // SMART MC',
    pantunLines: [
      'Baterai rudal posisi siaga,',
      'Komando tembak tunggu perintah.',
      '{singer} tampil bangga,',
      'Suara menggelegar bikin meriah!',
    ],
    commentaryTemplate:
      'Suasana makin meriah bersama {singer} di lagu "{song}"!',
  },
  {
    id: 'man-19',
    tier: 'manual',
    badge: 'DRONE MALAM // SMART MC',
    pantunLines: [
      'Drone malam nyalakan sensor,',
      'Terbang senyap di atas awan.',
      'Jangan ragu tarik suara,',
      'Kaca aman takkan bergetar!',
    ],
    commentaryTemplate:
      'Kaca ruangan aman terkendali! Tarik suara penuh {singer} di "{song}"!',
  },
  {
    id: 'man-20',
    tier: 'manual',
    badge: 'KORPS ELEKTRONIKA // SMART MC',
    pantunLines: [
      'Korps Elektronika penuh inovasi,',
      'Teknologi canggih jadi andalan.',
      'Panggung karaoke siap beraksi,',
      '{singer} jadi panutan!',
    ],
    commentaryTemplate:
      'Panggung Diskomlekau siap beraksi! Beri semangat untuk panutan kita {singer}!',
  },

  // --- 10 Pantun Tambahan Super Pendek (Sukhoi, T-50, Thomson, GM-403, Hanud, Satelit) ---
  {
    id: 'man-21',
    tier: 'manual',
    badge: 'SUKHOI SU-30 // SMART MC',
    pantunLines: [
      'Sukhoi terbang belah awan,',
      'Manuver tajam penuh gaya.',
      '{singer} tampil bak pahlawan,',
      'Fals dikit tetap percaya!',
    ],
    commentaryTemplate:
      'Kecepatan Sukhoi mengawal {singer} menaklukkan lagu "{song}"!',
  },
  {
    id: 'man-22',
    tier: 'manual',
    badge: 'JET T-50I // SMART MC',
    pantunLines: [
      'Jet T-50 melesat cepat,',
      'Menari lincah di angkasa.',
      '{singer} nyanyi penuh semangat,',
      'Tetap menghibur semua pemirsa!',
    ],
    commentaryTemplate:
      'Manuver lincah ala T-50i dari {singer} pada lagu "{song}"!',
  },
  {
    id: 'man-23',
    tier: 'manual',
    badge: 'RADAR THOMSON // SMART MC',
    pantunLines: [
      'Radar Thomson berputar terang,',
      'Pantau langit siang malam.',
      'Suara {singer} makin lantang,',
      'Semua hadirin ikut tentram!',
    ],
    commentaryTemplate:
      'Radar Thomson menangkap gelombang merdu dari {singer} di lagu "{song}"!',
  },
  {
    id: 'man-24',
    tier: 'manual',
    badge: 'RADAR GM-403 // SMART MC',
    pantunLines: [
      'Radar GM-403 kunci sasaran,',
      'Deteksi jauh tanpa celah.',
      'Mic dipegang penuh harapan,',
      '{singer} nyanyi tak kenal lelah!',
    ],
    commentaryTemplate:
      'Jangkauan vokal {singer} di "{song}" setara ketajaman radar GM-403!',
  },
  {
    id: 'man-25',
    tier: 'manual',
    badge: 'RUDAL HANUD // SMART MC',
    pantunLines: [
      'Rudal hanud tegak siaga,',
      'Jaga langit ibu pertiwi.',
      'Suara {singer} bikin bangga,',
      'Mari joget sampai pagi!',
    ],
    commentaryTemplate:
      'Pertahanan udara solid, panggung pun heboh bersama {singer}!',
  },
  {
    id: 'man-26',
    tier: 'manual',
    badge: 'KOMUNIKASI SATELIT // SMART MC',
    pantunLines: [
      'Satelit komlek pancar data,',
      'Jaringan kuat tembus samudra.',
      '{singer} nyanyi penuh cinta,',
      'Bikin goyang satu tentara!',
    ],
    commentaryTemplate:
      'Sinyal satelit Diskomlekau memancarkan lagu "{song}" bersama {singer}!',
  },
  {
    id: 'man-27',
    tier: 'manual',
    badge: 'SUKHOI COBRA // SMART MC',
    pantunLines: [
      'Sukhoi manuver di atas awan,',
      'Suara jet menggelegar keras.',
      'Gaya {singer} paling menawan,',
      'Nada tinggi sikat tuntas!',
    ],
    commentaryTemplate:
      'Manuver Cobra vokal dari {singer} melibas nada tinggi "{song}"!',
  },
  {
    id: 'man-28',
    tier: 'manual',
    badge: 'FORMASI T-50 // SMART MC',
    pantunLines: [
      'Jet T-50i siap mengudara,',
      'Terbang formasi sangat rapi.',
      'Jangan malu tarik suara,',
      '{singer} pasti bikin happy!',
    ],
    commentaryTemplate:
      'Formasi tempur vokal siap mengudara bersama {singer}!',
  },
  {
    id: 'man-29',
    tier: 'manual',
    badge: 'SINYAL GM-403 // SMART MC',
    pantunLines: [
      'Radar GM-403 tangkap sinyal,',
      'Monitor nyala sangat terang.',
      'Suara {singer} tetap spesial,',
      'Walau tempo kadang menghilang!',
    ],
    commentaryTemplate:
      'Spesial tanpa batas untuk {singer} di tembang "{song}"!',
  },
  {
    id: 'man-30',
    tier: 'manual',
    badge: 'SATELIT & HANUD // SMART MC',
    pantunLines: [
      'Sinyal satelit tembus angkasa,',
      'Rudal hanud siap menjaga.',
      '{singer} tampil luar biasa,',
      'Satu panggung ikut bangga!',
    ],
    commentaryTemplate:
      'Seluruh keluarga besar Diskomlekau bangga menyaksikan aksi {singer}!',
  },
];

// Riwayat ID pantun terakhir agar tidak mengulang pantun yang sama berturut-turut
const recentTemplateIds: string[] = [];

// Pelacak seragam MC bergantian (biru langit <-> loreng) agar tampilan selalu bervariasi
let lastGeneratedMcUniform: McUniformType = 'loreng';

export function getNextMcUniform(): McUniformType {
  lastGeneratedMcUniform = lastGeneratedMcUniform === 'biru' ? 'loreng' : 'biru';
  return lastGeneratedMcUniform;
}

export function getTierFromScore(score?: number | null): SmartMcTier {
  if (typeof score !== 'number' || isNaN(score)) return 'manual';
  if (score < 60) return 'low';
  if (score <= 80) return 'medium';
  return 'high';
}

export interface GenerateSmartMcOptions {
  singerName?: string;
  songTitle?: string;
  score?: number | null;
  forceTier?: SmartMcTier;
  mcUniform?: McUniformType;
  triggeredBy?: string;
  isManual?: boolean;
  nextSongTitle?: string;
}

export function generateSmartMcAnnouncement(options: GenerateSmartMcOptions = {}): SmartMcAnnouncement {
  const cleanSinger = (options.singerName || 'Prajurit Diskomlekau').trim();
  const rawCleanSong =
    (options.songTitle || 'Lagu Pilihan Prajurit')
      .replace(/\(.*?\)|\[.*?\]/g, ' ')
      .replace(/\b(official|music\s*video|video\s*klip|mv|karaoke|instrumental|no\s*vocal|vokal|hd|4k|lyrics?|lirik|full\s*album|audio|cover)\b/gi, ' ')
      .replace(/\s+/g, ' ')
      .trim() || 'Lagu Favorit';
  const cleanSong = rawCleanSong.length > 48 ? rawCleanSong.slice(0, 48).trim() : rawCleanSong;

  const numericScore =
    typeof options.score === 'number' && !isNaN(options.score)
      ? Math.max(0, Math.min(100, Math.round(options.score)))
      : 85;

  const tier: SmartMcTier = options.forceTier || getTierFromScore(options.score);

  const pool = SMART_MC_TEMPLATES.filter((t) => t.tier === tier);
  const available = pool.filter((t) => !recentTemplateIds.includes(t.id));
  const lastId = recentTemplateIds[recentTemplateIds.length - 1];
  const nonImmediateRepeat = pool.filter((t) => t.id !== lastId);
  const candidates =
    available.length > 0 ? available : nonImmediateRepeat.length > 0 ? nonImmediateRepeat : pool;

  const chosen = candidates[Math.floor(Math.random() * candidates.length)] || SMART_MC_TEMPLATES[0];

  recentTemplateIds.push(chosen.id);
  const maxHistory = Math.max(8, Math.min(29, pool.length - 1));
  while (recentTemplateIds.length > maxHistory) {
    recentTemplateIds.shift();
  }

  const interpolate = (text: string) =>
    text
      .replace(/\{singer\}/g, cleanSinger)
      .replace(/\{song\}/g, cleanSong)
      .replace(/\{score\}/g, String(numericScore));

  const pantunLines = chosen.pantunLines.map(interpolate) as [string, string, string, string];
  const commentary = chosen.commentaryTemplate ? interpolate(chosen.commentaryTemplate) : '';
  const sampiran: [string, string] = [pantunLines[0], pantunLines[1]];
  const isi: [string, string] = [pantunLines[2], pantunLines[3]];

  // Narasi audio MC ringkas: HANYA vokalis yang memilih lagu, judul lagu, dan pantun
  const fullSpeechText = `Vokalis ${cleanSinger}, lagu ${cleanSong}. ${pantunLines.join(', ')}.`;
  const resolvedUniform: McUniformType = options.mcUniform || getNextMcUniform();

  return {
    id: `mc-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
    tier,
    badge: chosen.badge,
    mcUniform: resolvedUniform,
    pantunLines,
    sampiran,
    isi,
    komentar: commentary,
    namaVokalis: cleanSinger,
    judulLagu: cleanSong,
    commentary,
    fullSpeechText,
    singerName: cleanSinger,
    songTitle: cleanSong,
    score: typeof options.score === 'number' ? numericScore : undefined,
    triggeredBy: options.triggeredBy || 'Smart MC',
    isManual: Boolean(options.isManual),
    nextSongTitle: options.nextSongTitle,
    timestamp: Date.now(),
  };
}

// Referensi global tunggal untuk elemen HTML5 <audio> Smart MC (terisolasi penuh & aman untuk Tizen OS)
let singletonMcAudioEl: HTMLAudioElement | null = null;
let activeMcAudioRef: HTMLAudioElement | null = null;
let activePlayingBlobUrl: string | null = null;
let pendingRevokeBlobUrls: string[] = [];
let fallbackSpeechTimerRef: ReturnType<typeof setTimeout> | null = null;
let isMcAudioUnlocked = false;
let isPlaybackActive = false;
let activePlaybackSessionId = 0;

// Tiny silent WAV data URI for unlocking HTML5 <audio> on Samsung Tizen OS / Android TV / iOS
const SILENT_UNLOCK_WAV =
  'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA';

export function isTizenBrowser(): boolean {
  if (typeof navigator === 'undefined') return false;
  return /tizen|smart-tv|smarttv|samsung/i.test(navigator.userAgent || '');
}

/**
 * Ambil satu-satunya instance HTML5 <audio> Smart MC (singleton) agar tidak membocorkan
 * hardware audio decoder di Samsung Smart TV (Tizen OS).
 */
function getSingletonMcAudio(): HTMLAudioElement {
  if (!singletonMcAudioEl) {
    singletonMcAudioEl = new Audio();
    singletonMcAudioEl.preload = 'none';
  }
  return singletonMcAudioEl;
}

function detachAudioHandlers(audio: HTMLAudioElement): void {
  audio.onended = null;
  audio.onerror = null;
  audio.onabort = null;
  audio.onloadedmetadata = null;
  audio.onplaying = null;
  audio.onpause = null;
  audio.ontimeupdate = null;
  audio.onstalled = null;
}

/**
 * Lepas sumber media dengan benar (`removeAttribute('src')` + `load()`) agar Tizen OS
 * segera mengembalikan hardware audio decoder ke pemutar video YouTube tanpa request bogus `src=""`.
 */
function releaseMcAudio(audio: HTMLAudioElement | null): void {
  if (!audio) return;
  try {
    detachAudioHandlers(audio);
    audio.pause();
    audio.removeAttribute('src');
    audio.load();
  } catch {
    // Abaikan error pelepasan audio di Tizen OS lama
  }
}

function flushPendingBlobRevokes(): void {
  if (pendingRevokeBlobUrls.length === 0) return;
  const keep: string[] = [];
  for (const url of pendingRevokeBlobUrls) {
    if (url === activePlayingBlobUrl) {
      keep.push(url);
    } else {
      try {
        URL.revokeObjectURL(url);
      } catch {}
    }
  }
  pendingRevokeBlobUrls = keep;
}

// ============================================================================
// CACHE PANTUN & AUDIO TTS TERBATAS (BOUNDED FIFO + MAKS 1 REQUEST BERSAMAAN)
// Mencegah loop berat & rebutan bandwidth dengan buffering video YouTube di Tizen OS
// ============================================================================
interface CachedPantunEntry {
  key: string;
  songId: string;
  singerName: string;
  announcement: SmartMcAnnouncement;
  blobUrl?: string;
  fetchState: 'idle' | 'fetching' | 'ready' | 'failed';
  createdAt: number;
}

const MAX_PANTUN_CACHE_ENTRIES = 6;
const pantunCache = new Map<string, CachedPantunEntry>();
const prefetchQueueKeys: string[] = [];
let isPrefetchRunning = false;
let prefetchTimer: ReturnType<typeof setTimeout> | null = null;
let prefetchAbortController: AbortController | null = null;

function makePantunCacheKey(songId: string, singerName?: string): string {
  const cleanId = (songId || '').trim();
  const cleanSinger = (singerName || 'Prajurit Diskomlekau').trim().toLowerCase();
  return `${cleanId}::${cleanSinger}`;
}

function buildTtsEndpoint(text: string, tier: SmartMcTier): string {
  return `/api/tts?text=${encodeURIComponent(text.slice(0, 360))}&tier=${encodeURIComponent(tier)}`;
}

function evictOldestPantunCacheIfNeeded(): void {
  while (pantunCache.size > MAX_PANTUN_CACHE_ENTRIES) {
    const oldestKey = pantunCache.keys().next().value;
    if (!oldestKey) break;
    const entry = pantunCache.get(oldestKey);
    pantunCache.delete(oldestKey);
    if (entry?.blobUrl) {
      if (entry.blobUrl === activePlayingBlobUrl) {
        pendingRevokeBlobUrls.push(entry.blobUrl);
      } else {
        try {
          URL.revokeObjectURL(entry.blobUrl);
        } catch {}
      }
    }
  }
}

function processNextPantunPrefetch(): void {
  if (typeof window === 'undefined' || isPrefetchRunning) return;
  if (prefetchQueueKeys.length === 0) return;

  // Jangan rebutan bandwidth/decoder saat Smart MC sedang aktif berbicara
  if (isPlaybackActive) {
    if (prefetchTimer) clearTimeout(prefetchTimer);
    prefetchTimer = setTimeout(processNextPantunPrefetch, 2500);
    return;
  }

  const nextKey = prefetchQueueKeys.shift();
  if (!nextKey) return;

  const entry = pantunCache.get(nextKey);
  if (!entry || entry.fetchState === 'ready' || entry.fetchState === 'fetching' || entry.fetchState === 'failed') {
    if (prefetchQueueKeys.length > 0) {
      prefetchTimer = setTimeout(processNextPantunPrefetch, 150);
    }
    return;
  }

  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    entry.fetchState = 'failed';
    return;
  }

  isPrefetchRunning = true;
  entry.fetchState = 'fetching';

  const speechText = (entry.announcement.fullSpeechText || '').trim();
  const endpoint = buildTtsEndpoint(speechText, entry.announcement.tier);
  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
  prefetchAbortController = controller;
  const timeoutMs = isTizenBrowser() ? 4000 : 5000;
  const abortTimer = setTimeout(() => {
    try {
      controller?.abort();
    } catch {}
  }, timeoutMs);

  fetch(endpoint, {
    signal: controller?.signal,
    cache: 'force-cache',
  })
    .then(async (res) => {
      if (!res.ok) throw new Error('tts_fetch_failed');
      const contentType = res.headers.get('content-type') || '';
      if (!contentType.includes('audio') && !contentType.includes('mpeg') && !contentType.includes('octet-stream')) {
        throw new Error('tts_invalid_type');
      }
      const blob = await res.blob();
      if (!blob || blob.size < 256) throw new Error('tts_empty_blob');
      const current = pantunCache.get(nextKey);
      if (current && current === entry) {
        current.blobUrl = URL.createObjectURL(blob);
        current.fetchState = 'ready';
      }
    })
    .catch(() => {
      const current = pantunCache.get(nextKey);
      if (current && current === entry) {
        current.fetchState = 'failed';
      }
    })
    .finally(() => {
      clearTimeout(abortTimer);
      if (prefetchAbortController === controller) {
        prefetchAbortController = null;
      }
      isPrefetchRunning = false;
      if (prefetchQueueKeys.length > 0) {
        // Beri jeda antar request agar tidak mengganggu buffering video YouTube di Smart TV
        const gapMs = isTizenBrowser() ? 1800 : 700;
        prefetchTimer = setTimeout(processNextPantunPrefetch, gapMs);
      }
    });
}

/**
 * Jadwalkan preload cache pantun secara ringan & berurutan (maks 2 lagu terdepan, maks 1 request aktif).
 * Aman dipanggil saat antrean berubah tanpa menimbulkan loop berat atau lonjakan request jaringan.
 */
export function schedulePantunPrefetch(
  items: Array<{ songId: string; songTitle: string; singerName?: string }>
): void {
  if (typeof window === 'undefined' || !Array.isArray(items) || items.length === 0) return;

  // Batasi ketat maksimal 2 lagu terdekat di antrean (1 untuk Tizen jika sedang hemat resource, maks 2)
  const maxUpcoming = isTizenBrowser() ? 1 : 2;
  const targets = items.slice(0, maxUpcoming);

  for (const item of targets) {
    if (!item?.songId || !item?.songTitle) continue;
    const key = makePantunCacheKey(item.songId, item.singerName);
    let entry = pantunCache.get(key);
    if (!entry) {
      const announcement = generateSmartMcAnnouncement({
        singerName: item.singerName || 'Prajurit Diskomlekau',
        songTitle: item.songTitle,
        triggeredBy: 'Awal Lagu',
        isManual: false,
      });
      entry = {
        key,
        songId: item.songId,
        singerName: item.singerName || 'Prajurit Diskomlekau',
        announcement,
        fetchState: 'idle',
        createdAt: Date.now(),
      };
      pantunCache.set(key, entry);
      evictOldestPantunCacheIfNeeded();
    }

    if (entry.fetchState === 'idle' && !prefetchQueueKeys.includes(key)) {
      prefetchQueueKeys.push(key);
    }
  }

  // Batasi panjang antrean prefetch
  while (prefetchQueueKeys.length > 2) {
    prefetchQueueKeys.pop();
  }

  if (!isPrefetchRunning && prefetchQueueKeys.length > 0 && !prefetchTimer) {
    const initialDelay = isTizenBrowser() ? 2200 : 900;
    prefetchTimer = setTimeout(() => {
      prefetchTimer = null;
      processNextPantunPrefetch();
    }, initialDelay);
  }
}

/**
 * Ambil cache pantun (teks + blob audio MP3 jika sudah siap) untuk lagu yang akan diputar.
 */
export function getCachedSongPantun(
  songId?: string,
  singerName?: string
): { announcement: SmartMcAnnouncement; audioUrl?: string } | null {
  if (!songId) return null;
  const key = makePantunCacheKey(songId, singerName);
  const entry = pantunCache.get(key);
  if (!entry) return null;
  return {
    announcement: entry.announcement,
    audioUrl: entry.blobUrl,
  };
}

/**
 * Batalkan jadwal prefetch aktif (misal saat masuk Mode Compact).
 */
export function cancelPantunPrefetch(): void {
  prefetchQueueKeys.length = 0;
  if (prefetchTimer) {
    clearTimeout(prefetchTimer);
    prefetchTimer = null;
  }
  if (prefetchAbortController) {
    try {
      prefetchAbortController.abort();
    } catch {}
    prefetchAbortController = null;
  }
  isPrefetchRunning = false;
}

/**
 * Mengecek secara sinkron apakah Smart MC masih sedang membacakan pantun
 */
export function isSmartMcPlaying(): boolean {
  return isPlaybackActive;
}

/**
 * Mengecek dengan aman apakah Web Speech API browser sedang membacakan suara
 */
export function isBrowserSpeechSpeaking(): boolean {
  if (typeof window === 'undefined' || isTizenBrowser()) return false;
  try {
    if ('speechSynthesis' in window && window.speechSynthesis) {
      return Boolean(window.speechSynthesis.speaking || window.speechSynthesis.pending);
    }
  } catch {
    return false;
  }
  return false;
}

/**
 * Menghitung durasi tampil minimum papan pantun secara dinamis berdasarkan panjang teks pantun lengkap.
 */
export function calculateSmartMcDisplayDurationMs(
  announcement?: SmartMcAnnouncement | string | null
): number {
  let fullReadableText = '';

  if (typeof announcement === 'string') {
    fullReadableText = announcement;
  } else if (announcement) {
    if (announcement.fullSpeechText && announcement.fullSpeechText.trim()) {
      fullReadableText = announcement.fullSpeechText.trim();
    } else {
      const parts = [
        announcement.namaVokalis || announcement.singerName || '',
        announcement.judulLagu || announcement.songTitle || '',
        ...(announcement.pantunLines || [...(announcement.sampiran || []), ...(announcement.isi || [])]),
      ]
        .map((s) => (s || '').trim())
        .filter(Boolean);
      fullReadableText = parts.join(' ');
    }
  }

  const charCount = fullReadableText.replace(/\s+/g, ' ').trim().length;
  const wordCount = fullReadableText
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;

  // Durasi tampilan minimum nyaman agar pantun selesai dibacakan tuntas (8s - 14s di Tizen, 10s - 16s standar)
  const charBasedMs = 5500 + charCount * 50;
  const wordBasedMs = 5500 + wordCount * 350;
  const computedMs = Math.max(charBasedMs, wordBasedMs);

  if (isTizenBrowser()) {
    return Math.max(7000, Math.min(13000, Math.round(computedMs)));
  }
  return Math.max(9000, Math.min(15000, Math.round(computedMs)));
}

/**
 * Membuka kunci policy autoplay HTML5 <audio> saat interaksi pertama di layar TV Samsung / Android TV / browser.
 * Menggunakan elemen singleton yang sama dan langsung melepas source agar decoder Tizen OS tidak tertahan.
 */
export function unlockSmartMcAudio(): void {
  if (typeof window === 'undefined') return;
  const tizen = isTizenBrowser();
  if (!tizen) {
    try {
      if ('speechSynthesis' in window && window.speechSynthesis) {
        window.speechSynthesis.getVoices();
      }
    } catch {}
  }
  if (isMcAudioUnlocked || isPlaybackActive) return;
  try {
    const audio = getSingletonMcAudio();
    detachAudioHandlers(audio);
    audio.volume = 0.01;
    audio.src = SILENT_UNLOCK_WAV;
    const cleanupUnlock = () => {
      isMcAudioUnlocked = true;
      if (!isPlaybackActive) {
        releaseMcAudio(audio);
      }
    };
    const p = audio.play();
    if (p && typeof p.then === 'function') {
      p.then(cleanupUnlock).catch(() => {
        if (!isPlaybackActive) {
          releaseMcAudio(audio);
        }
      });
    } else {
      cleanupUnlock();
    }
  } catch {
    // Abaikan jika browser belum mengizinkan
  }
}

/**
 * File MP3 lokal yang tersedia di /public/sounds/ sebagai cadangan offline.
 */
export const SMART_MC_OFFLINE_FALLBACK_FILES: Record<SmartMcTier, string[]> = {
  high: ['/sounds/mc-high.mp3', '/sounds/mc-pantun.mp3', '/sounds/cheer.mp3', '/sounds/applause.mp3'],
  medium: ['/sounds/mc-medium.mp3', '/sounds/mc-pantun.mp3', '/sounds/applause.mp3', '/sounds/cheer.mp3'],
  low: ['/sounds/mc-low.mp3', '/sounds/mc-pantun.mp3', '/sounds/boo.mp3', '/sounds/cheer.mp3'],
  manual: ['/sounds/mc-pantun.mp3', '/sounds/hormat.mp3', '/sounds/cheer.mp3', '/sounds/applause.mp3'],
};

function tryBrowserSpeechFallback(
  text: string,
  sessionId: number,
  onDone: () => void,
  onFailed: () => void
): boolean {
  if (
    typeof window === 'undefined' ||
    isTizenBrowser() ||
    !('speechSynthesis' in window) ||
    typeof SpeechSynthesisUtterance === 'undefined'
  ) {
    return false;
  }

  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'id-ID';
    utterance.rate = 1.18;
    utterance.pitch = 1.1;
    utterance.volume = 1.0;

    let voices: SpeechSynthesisVoice[] = [];
    try {
      voices = window.speechSynthesis.getVoices() || [];
    } catch {
      voices = [];
    }
    const indoFemale =
      voices.find((v) => /id[-_]?id/i.test(v.lang) && /female|wanita|gadis|damayanti|putri|google/i.test(v.name)) ||
      voices.find((v) => /id[-_]?id/i.test(v.lang));
    if (indoFemale) {
      utterance.voice = indoFemale;
    }

    let settled = false;
    let resumeInterval: ReturnType<typeof setInterval> | null = null;
    const stopKeepAlive = () => {
      if (resumeInterval) {
        clearInterval(resumeInterval);
        resumeInterval = null;
      }
    };

    const finishSpeech = () => {
      if (settled || sessionId !== activePlaybackSessionId) return;
      settled = true;
      stopKeepAlive();
      onDone();
    };

    utterance.onend = finishSpeech;
    utterance.onerror = () => {
      if (settled || sessionId !== activePlaybackSessionId) return;
      settled = true;
      stopKeepAlive();
      onFailed();
    };
    window.speechSynthesis.speak(utterance);

    // Keep-alive agar Web Speech API tidak terjeda di browser desktop/Android
    resumeInterval = setInterval(() => {
      if (settled || sessionId !== activePlaybackSessionId) {
        stopKeepAlive();
        return;
      }
      try {
        if (window.speechSynthesis.paused) {
          window.speechSynthesis.resume();
        }
      } catch {}
    }, 450);

    // Fallback check in case speechSynthesis silently drops on Android WebView
    setTimeout(() => {
      try {
        if (
          !settled &&
          sessionId === activePlaybackSessionId &&
          !window.speechSynthesis.speaking &&
          !window.speechSynthesis.pending
        ) {
          settled = true;
          stopKeepAlive();
          onFailed();
        }
      } catch {
        if (!settled && sessionId === activePlaybackSessionId) {
          settled = true;
          stopKeepAlive();
          onFailed();
        }
      }
    }, 2200);
    return true;
  } catch {
    return false;
  }
}

/**
 * Menghentikan pemutaran audio Smart MC yang sedang berjalan dan melepas decoder audio.
 */
export function stopSmartMcSpeech(): void {
  activePlaybackSessionId += 1;
  isPlaybackActive = false;
  speechQueue.length = 0;
  activePlayingBlobUrl = null;

  if (fallbackSpeechTimerRef) {
    clearTimeout(fallbackSpeechTimerRef);
    fallbackSpeechTimerRef = null;
  }
  if (activeMcAudioRef) {
    releaseMcAudio(activeMcAudioRef);
    activeMcAudioRef = null;
  } else if (singletonMcAudioEl) {
    releaseMcAudio(singletonMcAudioEl);
  }
  flushPendingBlobRevokes();

  if (typeof window !== 'undefined' && !isTizenBrowser() && 'speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {}
  }
}

interface SpeechQueueItem {
  tierOrText: SmartMcTier | string;
  onStart?: () => void;
  onEnd?: (usedRealSpeech?: boolean) => void;
  speechText?: string;
  preferredAudioUrl?: string;
}

const speechQueue: SpeechQueueItem[] = [];

function processSpeechQueue() {
  if (isPlaybackActive || speechQueue.length === 0) return;
  const next = speechQueue.shift();
  if (next) {
    playSmartMcAudio(next.tierOrText, next.onStart, next.onEnd, next.speechText, next.preferredAudioUrl);
  }
}

/**
 * Memutar suara MC Wanita menggunakan SATU instance HTML5 <audio> singleton terisolasi.
 * - Tidak memicu re-render komponen React manapun.
 * - Menggunakan cache Blob MP3 bila tersedia untuk menghindari buffering & request ulang.
 * - Melepas decoder audio segera setelah selesai (`removeAttribute('src')` + `load()`) agar video YouTube
 *   di Smart TV Samsung (Tizen OS) tidak stuck atau buffering berulang.
 */
export function playSmartMcAudio(
  tierOrText: SmartMcTier | string = 'manual',
  onStart?: () => void,
  onEnd?: (usedRealSpeech?: boolean) => void,
  speechText?: string,
  preferredAudioUrl?: string
): void {
  // Jika sedang berbicara, antrekan maks 1 item terbaru agar tidak menumpuk
  if (isPlaybackActive) {
    while (speechQueue.length >= 1) {
      const dropped = speechQueue.shift();
      try {
        dropped?.onEnd?.(false);
      } catch {}
    }
    speechQueue.push({ tierOrText, onStart, onEnd, speechText, preferredAudioUrl });
    return;
  }

  activePlaybackSessionId += 1;
  const sessionId = activePlaybackSessionId;
  isPlaybackActive = true;
  const tizen = isTizenBrowser();

  if (fallbackSpeechTimerRef) {
    clearTimeout(fallbackSpeechTimerRef);
    fallbackSpeechTimerRef = null;
  }

  const isTier =
    tierOrText === 'low' || tierOrText === 'medium' || tierOrText === 'high' || tierOrText === 'manual';
  const resolvedTier: SmartMcTier = isTier ? tierOrText : 'manual';
  const resolvedText =
    (speechText && speechText.trim()) ||
    (!isTier && tierOrText.trim()) ||
    'Vokalis Prajurit Diskomlekau, mari bernyanyi bersama.';

  let hasCompleted = false;
  let candidateStallTimer: ReturnType<typeof setTimeout> | null = null;

  const clearCandidateStallTimer = () => {
    if (candidateStallTimer) {
      clearTimeout(candidateStallTimer);
      candidateStallTimer = null;
    }
  };

  const finishOnce = (usedRealSpeech = false) => {
    if (hasCompleted || sessionId !== activePlaybackSessionId) return;
    hasCompleted = true;
    isPlaybackActive = false;
    activePlayingBlobUrl = null;
    clearCandidateStallTimer();
    if (fallbackSpeechTimerRef) {
      clearTimeout(fallbackSpeechTimerRef);
      fallbackSpeechTimerRef = null;
    }
    if (activeMcAudioRef) {
      releaseMcAudio(activeMcAudioRef);
      activeMcAudioRef = null;
    }
    flushPendingBlobRevokes();

    // Di Tizen OS, beri jeda singkat 140ms agar pipeline hardware audio benar-benar lepas
    // sebelum callback onEnd memicu autoplay video YouTube.
    const notifyDone = () => {
      try {
        onEnd?.(usedRealSpeech);
      } catch {}
      setTimeout(processSpeechQueue, tizen ? 180 : 60);
    };
    if (tizen) {
      setTimeout(notifyDone, 140);
    } else {
      notifyDone();
    }
  };

  if (typeof window === 'undefined') {
    finishOnce(false);
    return;
  }

  onStart?.();

  const ttsEndpoint = buildTtsEndpoint(resolvedText, resolvedTier);
  const offlineFallbacks = SMART_MC_OFFLINE_FALLBACK_FILES[resolvedTier] || SMART_MC_OFFLINE_FALLBACK_FILES.manual;
  // Di Tizen OS batasi daftar fallback MP3 lokal ke 2 file utama agar tidak memutar loop error berkepanjangan
  const scopedOffline = tizen ? offlineFallbacks.slice(0, 2) : offlineFallbacks;
  const candidateFiles = preferredAudioUrl
    ? [preferredAudioUrl, ttsEndpoint, ...scopedOffline]
    : [ttsEndpoint, ...scopedOffline];

  // Batas aman maksimal agar pantun tidak pernah menggantung selamanya dan lagu pasti auto-play
  const MAX_MC_AUDIO_MS = tizen ? 17000 : 22000;
  fallbackSpeechTimerRef = setTimeout(() => {
    if (hasCompleted || sessionId !== activePlaybackSessionId) return;
    const stillSpeaking = Boolean(
      (activeMcAudioRef && !activeMcAudioRef.paused && !activeMcAudioRef.ended) || isBrowserSpeechSpeaking()
    );
    finishOnce(stillSpeaking);
  }, MAX_MC_AUDIO_MS);

  let speechAttempted = false;
  const firstOfflineIndex = preferredAudioUrl ? 2 : 1;

  const tryPlayCandidate = (index: number) => {
    if (hasCompleted || sessionId !== activePlaybackSessionId) return;
    clearCandidateStallTimer();

    // Jika TTS gagal (non-Tizen), coba Web Speech API bahasa Indonesia sebelum jingle MP3
    if (!tizen && index === firstOfflineIndex && !speechAttempted) {
      speechAttempted = true;
      const startedSpeech = tryBrowserSpeechFallback(
        resolvedText,
        sessionId,
        () => finishOnce(true),
        () => tryPlayCandidate(firstOfflineIndex)
      );
      if (startedSpeech) {
        return;
      }
    }

    if (index >= candidateFiles.length) {
      if (!tizen) {
        try {
          audioFx.playSmartMc(resolvedTier);
        } catch {}
      }
      setTimeout(() => finishOnce(false), tizen ? 400 : 1000);
      return;
    }

    const src = candidateFiles[index];
    const isBlobSrc = src.startsWith('blob:');
    const isTtsOrVoiceMp3 = isBlobSrc || src.startsWith('/api/tts') || src.includes('/sounds/mc-');
    let attemptSettled = false;

    try {
      // Gunakan ulang SATU elemen HTML5 <audio> singleton (tidak membuat new Audio() berulang)
      const audio = getSingletonMcAudio();
      detachAudioHandlers(audio);
      try {
        audio.pause();
      } catch {}

      // Di Tizen OS, JANGAN ubah playbackRate (tetap 1.0) karena time-stretching MP3 sering macet di Chromium TV
      const targetRate = !tizen && isTtsOrVoiceMp3 ? 1.15 : 1.0;
      const applyVoiceSpeed = () => {
        if (tizen) return;
        try {
          audio.defaultPlaybackRate = targetRate;
          audio.playbackRate = targetRate;
          if ('preservesPitch' in audio) (audio as any).preservesPitch = true;
          if ('webkitPreservesPitch' in audio) (audio as any).webkitPreservesPitch = true;
        } catch {}
      };

      const advanceToNext = () => {
        if (attemptSettled || hasCompleted || sessionId !== activePlaybackSessionId) return;
        attemptSettled = true;
        activePlayingBlobUrl = null;
        clearCandidateStallTimer();
        releaseMcAudio(audio);
        if (activeMcAudioRef === audio) {
          activeMcAudioRef = null;
        }
        tryPlayCandidate(index + 1);
      };

      let pauseResumeAttempts = 0;

      audio.onloadedmetadata = applyVoiceSpeed;
      audio.onplaying = () => {
        clearCandidateStallTimer();
        isMcAudioUnlocked = true;
        applyVoiceSpeed();
      };
      audio.ontimeupdate = () => {
        if (audio.currentTime > 0) {
          clearCandidateStallTimer();
        }
      };
      audio.onstalled = () => {
        if (attemptSettled || hasCompleted || sessionId !== activePlaybackSessionId) return;
        if (audio.currentTime === 0 && !candidateStallTimer) {
          candidateStallTimer = setTimeout(() => {
            if (!attemptSettled && audio.currentTime === 0) {
              advanceToNext();
            }
          }, tizen ? 2000 : 2800);
        }
      };

      // Di Tizen OS: JANGAN paksa retry .play() berulang saat onpause agar tidak rebutan fokus audio dengan YouTube
      audio.onpause = () => {
        if (tizen) return;
        if (attemptSettled || hasCompleted || sessionId !== activePlaybackSessionId || audio.ended) return;
        if (pauseResumeAttempts < 2) {
          pauseResumeAttempts += 1;
          setTimeout(() => {
            if (
              !attemptSettled &&
              !hasCompleted &&
              sessionId === activePlaybackSessionId &&
              audio.paused &&
              !audio.ended
            ) {
              try {
                const resumePromise = audio.play();
                if (resumePromise && typeof resumePromise.catch === 'function') {
                  resumePromise.catch(() => {});
                }
              } catch {}
            }
          }, 180 * pauseResumeAttempts);
        }
      };

      audio.onended = () => {
        if (attemptSettled || hasCompleted || sessionId !== activePlaybackSessionId) return;
        attemptSettled = true;
        clearCandidateStallTimer();
        finishOnce(isTtsOrVoiceMp3);
      };
      audio.onerror = advanceToNext;
      audio.onabort = advanceToNext;

      audio.preload = 'auto';
      audio.volume = 1.0;
      activePlayingBlobUrl = isBlobSrc ? src : null;
      audio.src = src;
      applyVoiceSpeed();
      activeMcAudioRef = audio;

      // Guard jika sumber audio stall (belum mulai memutar sama sekali)
      candidateStallTimer = setTimeout(() => {
        if (!attemptSettled && audio.currentTime === 0 && (audio.readyState < 2 || audio.paused)) {
          advanceToNext();
        }
      }, tizen ? 3200 : 4200);

      const playPromise = audio.play();
      if (playPromise && typeof playPromise.then === 'function') {
        playPromise.then(applyVoiceSpeed).catch(advanceToNext);
      }
    } catch {
      if (!attemptSettled) {
        attemptSettled = true;
        clearCandidateStallTimer();
        tryPlayCandidate(index + 1);
      }
    }
  };

  tryPlayCandidate(0);
}

/**
 * Alias kompatibilitas untuk pemanggilan Smart MC di KaraokeContext
 */
export function speakSmartMcIndonesian(
  tierOrText: SmartMcTier | string,
  onStart?: () => void,
  onEnd?: (usedRealSpeech?: boolean) => void,
  speechText?: string,
  preferredAudioUrl?: string
): void {
  playSmartMcAudio(tierOrText, onStart, onEnd, speechText, preferredAudioUrl);
}
