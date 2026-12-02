import React, { useState } from 'react';
import {
  Radio,
  Tv,
  Smartphone,
  KeyRound,
  ListMusic,
  UserCheck,
  Shield,
  Zap,
  Mic,
  Volume2,
  Sparkles,
  ExternalLink,
  Maximize2,
  Palette,
  Check,
} from 'lucide-react';
import { useKaraoke } from '../context/KaraokeContext';
import { PWAInstallButton } from './PWAInstallButton';
import { toggleFullScreen } from '../utils/fullscreen';
import { CompactTheme, THEMES } from '../types/karaoke';

export const Header: React.FC = () => {
  const {
    queue,
    remoteConnectedDevices,
    isTvMode,
    setIsTvMode,
    isCompactMode,
    setIsCompactMode,
    isQueueOpenMobile,
    setIsQueueOpenMobile,
    defaultSingerName,
    setDefaultSingerName,
    roomId,
    connectionStatus,
    appTheme,
    setAppTheme,
  } = useKaraoke();

  const [isEditingSinger, setIsEditingSinger] = useState(false);
  const [singerInput, setSingerInput] = useState(defaultSingerName);
  const [showThemeDropdown, setShowThemeDropdown] = useState(false);

  const theme = THEMES[appTheme] || THEMES.militer;

  const handleSingerSave = () => {
    if (singerInput.trim()) {
      setDefaultSingerName(singerInput.trim());
    }
    setIsEditingSinger(false);
  };

  return (
    <header className={`sticky top-0 z-30 border-b ${theme.border} ${theme.surfaceHeader} backdrop-blur-md px-3 sm:px-5 py-2.5 shadow-xl`}>
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3">
        {/* Brand Logo & Military Slogan */}
        <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
          <div className="relative flex h-10 w-10 sm:h-11 sm:w-11 items-center justify-center rounded-full bg-[#02060d] shadow-md shadow-sky-500/30 border-2 border-sky-400/60 shrink-0 overflow-hidden">
            <img
              src="/assets/aistudio/1795037935766_8c0daa07.jpg"
              alt="Logo DISKOMLEKAU Karaoke"
              className="h-full w-full object-cover"
            />
          </div>
          <div className="flex items-center gap-2 flex-nowrap whitespace-nowrap min-w-0">
            <div className="flex items-center gap-1 shrink-0">
              <span className="font-display text-base sm:text-xl lg:text-2xl font-black tracking-tight text-white drop-shadow-[0_0_15px_rgba(56,189,248,0.55)]">
                DISKOMLEK<span className="text-sky-400">AU</span>
              </span>
              <span className="rounded bg-sky-900/80 px-1 py-0.5 text-[8px] sm:text-[9px] font-black text-sky-200 border border-sky-400/50 tracking-wider shadow-sm">
                TNI AU
              </span>
            </div>
            <span className="text-sky-500/40 font-bold shrink-0 hidden sm:inline-block">·</span>
            <span className="font-display text-[11px] sm:text-xs md:text-sm font-black text-amber-300 uppercase tracking-wide drop-shadow-[0_0_8px_rgba(251,191,36,0.6)] bg-gradient-to-r from-amber-300 via-yellow-200 to-amber-400 bg-clip-text text-transparent whitespace-nowrap shrink-0 hidden sm:inline-block">
              &ldquo;Prajurit Yang Pantang Mundur Walau Suara Hancur&rdquo;
            </span>
          </div>
        </div>

        {/* Judul Utama: VOCAL SIMULATION SYSTEM DISKOMLEKAU (Terlihat Besar Semua & Proporsional) */}
        <div
          className="flex flex-1 items-center justify-center px-1 sm:px-2 min-w-0 max-w-[540px] md:max-w-[700px] lg:max-w-[820px] xl:max-w-[920px]"
          style={{
            display: 'flex',
            flex: '1 1 0%',
            alignItems: 'center',
            justifyContent: 'center',
            minWidth: 0,
            padding: '0 6px',
          }}
        >
          <div
            className="w-full h-10 sm:h-11 md:h-12 flex items-center justify-center border-[1.5px] border-sky-400/80 rounded-xl bg-[#082f49] px-2 sm:px-3 shadow-md overflow-hidden"
            style={{
              width: '100%',
              height: '46px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              border: '2px solid rgba(56, 189, 248, 0.85)',
              borderRadius: '10px',
              backgroundColor: '#082f49',
              padding: '2px 8px',
              boxSizing: 'border-box',
              overflow: 'hidden',
            }}
          >
            <svg
              viewBox="0 0 1000 58"
              preserveAspectRatio="xMidYMid meet"
              style={{
                width: '100%',
                height: '100%',
                maxHeight: '42px',
                display: 'block',
                userSelect: 'none',
              }}
              role="heading"
              aria-label="VOCAL SIMULATION SYSTEM DISKOMLEKAU"
            >
              <text
                x="500"
                y="43"
                textAnchor="middle"
                textLength="972"
                lengthAdjust="spacingAndGlyphs"
                fontFamily="'Arial Black', 'Outfit', 'Segoe UI', Roboto, sans-serif"
                fontWeight="900"
                fontSize="46"
              >
                <tspan
                  fill="#7dd3fc"
                  stroke="#02163b"
                  strokeWidth="4"
                  strokeLinejoin="round"
                  paintOrder="stroke fill"
                >
                  VOCAL SIMULATION&#160;
                </tspan>
                <tspan
                  fill="#ffffff"
                  stroke="#dc2626"
                  strokeWidth="4"
                  strokeLinejoin="round"
                  paintOrder="stroke fill"
                >
                  SYSTEM DISKOMLEKAU
                </tspan>
              </text>
            </svg>
          </div>
        </div>

        {/* Singer / Callsign Quick Badge */}
        <div className="hidden lg:flex items-center gap-2 rounded-xl bg-[#0b1c3e] px-3 py-1.5 border border-sky-800/80 shadow-inner">
          <Shield className="h-4 w-4 text-sky-400 shrink-0" />
          {isEditingSinger ? (
            <div className="flex items-center gap-1.5">
              <input
                type="text"
                value={singerInput}
                onChange={(e) => setSingerInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSingerSave()}
                className="w-32 rounded bg-[#061026] px-2 py-0.5 text-xs text-white outline-none border border-sky-500 focus:ring-1 focus:ring-sky-400"
                autoFocus
              />
              <button
                onClick={handleSingerSave}
                className="rounded bg-sky-600 px-2 py-0.5 text-[11px] font-semibold text-white hover:bg-sky-500"
              >
                OK
              </button>
            </div>
          ) : (
            <button
              onClick={() => {
                setSingerInput(defaultSingerName);
                setIsEditingSinger(true);
              }}
              className="group flex items-center gap-1.5 text-xs text-slate-300 hover:text-white"
              title="Klik untuk mengubah nama penyanyi / callsign prajurit"
            >
              <span className="text-sky-400/80 font-mono text-[11px]">VOKALIS:</span>
              <span className="font-bold text-sky-200 group-hover:underline">
                {defaultSingerName}
              </span>
            </button>
          )}
        </div>

        {/* Primary Controls */}
        <div className="flex items-center gap-2 shrink-0">
          {/* Room, Connection Status & Live HP Connected Badge */}
          <div className="flex items-center gap-1.5 rounded-xl border border-sky-500/40 bg-[#091b3e] px-2.5 py-1 text-xs font-mono shadow-sm">
            <Smartphone className="h-3.5 w-3.5 text-sky-400" />
            <span className="text-amber-300 font-bold">{roomId}</span>
            <span className="text-slate-500">·</span>
            <span
              className={`flex items-center gap-1 text-[11px] font-bold ${
                connectionStatus === 'connected'
                  ? 'text-emerald-400'
                  : connectionStatus === 'reconnecting'
                  ? 'text-amber-300'
                  : 'text-rose-400'
              }`}
              title={
                connectionStatus === 'connected'
                  ? 'Koneksi Master & Server Terhubung'
                  : connectionStatus === 'reconnecting'
                  ? 'Menyambung Ulang ke Server...'
                  : 'Koneksi Terputus'
              }
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  connectionStatus === 'connected'
                    ? 'bg-emerald-400 animate-pulse'
                    : connectionStatus === 'reconnecting'
                    ? 'bg-amber-400 animate-pulse'
                    : 'bg-rose-500'
                }`}
              />
              <span className="hidden xl:inline">
                {connectionStatus === 'connected'
                  ? 'Terhubung'
                  : connectionStatus === 'reconnecting'
                  ? 'Menyambung Ulang'
                  : 'Terputus'}
              </span>
              <span className="text-slate-500 hidden xl:inline">·</span>
              <span className="text-emerald-300">{remoteConnectedDevices} HP</span>
            </span>
          </div>

          {/* PWA Install Button (HP Android, iOS, Smart TV) */}
          <PWAInstallButton variant="header" />

          {/* Global Theme Selector (Militer, Modern, Klasik) */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setShowThemeDropdown((prev) => !prev)}
              aria-label="Pilih tema aplikasi"
              className={`flex h-9 items-center gap-1.5 rounded-xl ${theme.surface} border ${theme.border} px-3 text-xs font-bold ${theme.text} hover:opacity-95 transition`}
            >
              <Palette className={`h-4 w-4 ${theme.accent}`} />
              <span className="capitalize">{theme.name}</span>
            </button>

            {showThemeDropdown && (
              <div
                className={`absolute right-0 top-11 z-50 w-36 rounded-2xl border ${theme.border} ${theme.surface} p-1.5 shadow-2xl flex flex-col gap-1`}
              >
                {(Object.keys(THEMES) as CompactTheme[]).map((tKey) => {
                  const t = THEMES[tKey];
                  const isSelected = appTheme === tKey;
                  return (
                    <button
                      key={tKey}
                      type="button"
                      onClick={() => {
                        setAppTheme(tKey);
                        setShowThemeDropdown(false);
                      }}
                      className={`flex items-center justify-between rounded-xl px-3 py-2 text-xs font-bold transition ${
                        isSelected
                          ? `${theme.accentBg} ${theme.accentText}`
                          : `hover:bg-white/10 ${theme.text}`
                      }`}
                    >
                      <span>{t.name}</span>
                      {isSelected && <Check className="h-3.5 w-3.5" />}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Switcher Mode Tampilan: Mode TV (Full) vs Mode Compact (HP) */}
          <div className="flex items-center gap-1">
            <div
              role="group"
              aria-label="Pengalih Mode Tampilan"
              className="flex items-center rounded-xl border border-sky-800/80 bg-[#061229] p-0.5 shadow"
            >
              <button
                type="button"
                onClick={() => {
                  setIsCompactMode(false);
                  setIsTvMode(false);
                }}
                className={`flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-bold transition whitespace-nowrap ${
                  !isCompactMode && !isTvMode
                    ? 'bg-sky-600 text-white shadow-sm'
                    : 'text-slate-300 hover:text-white'
                }`}
                title="Mode TV / Cockpit Lengkap"
              >
                <Tv className="h-3.5 w-3.5 text-amber-300" />
                <span className="hidden sm:inline">Mode Full</span>
              </button>
              <button
                type="button"
                onClick={() => setIsCompactMode(true)}
                className={`flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-bold transition whitespace-nowrap ${
                  isCompactMode
                    ? 'bg-amber-400 text-slate-950 shadow-sm'
                    : 'text-amber-300 hover:bg-amber-400/15'
                }`}
                title="Beralih ke Mode Compact (Layar HP Vertikal & Playlist)"
              >
                <Smartphone className="h-3.5 w-3.5" />
                <span className="sm:hidden">Compact</span>
                <span className="hidden sm:inline">Mode Compact</span>
              </button>
            </div>

            <button
              onClick={() => setIsTvMode(!isTvMode)}
              className={`flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition shadow whitespace-nowrap ${
                isTvMode
                  ? 'border-sky-400 bg-sky-600 text-white shadow-sky-600/30'
                  : 'border-sky-800/80 bg-[#0a1a3a] text-slate-200 hover:border-sky-400 hover:bg-sky-900/40'
              }`}
              title="Tampilkan Layar Panggung TV Penuh (Tekan ESC untuk kembali)"
            >
              <Tv className="h-3.5 w-3.5 text-amber-400" />
              <span className="hidden md:inline">Layar TV</span>
            </button>
            <button
              onClick={() => toggleFullScreen()}
              className="flex items-center justify-center h-8 w-8 rounded-xl border border-sky-800/80 bg-[#0a1a3a] text-sky-300 hover:bg-sky-600 hover:text-white transition shadow cursor-pointer"
              title="Layar Penuh TV / Monitor (F11)"
            >
              <Maximize2 className="h-3.5 w-3.5" />
            </button>
            <a
              href={`/?mode=tv&room=${encodeURIComponent(roomId)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-center h-8 w-8 rounded-xl border border-sky-800/80 bg-[#0a1a3a] text-sky-300 hover:bg-sky-600 hover:text-white transition shadow"
              title="Buka Layar TV di Tab Baru / Monitor Kedua (HDMI / Proyektor)"
            >
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>

          {/* Mobile Queue Toggle Drawer Trigger */}
          <button
            onClick={() => setIsQueueOpenMobile(!isQueueOpenMobile)}
            className="relative flex items-center gap-1.5 rounded-xl bg-sky-600 px-3 py-1.5 text-xs font-bold text-white shadow-md shadow-sky-600/30 transition hover:bg-sky-500 lg:hidden"
            aria-label="Buka Antrean Lagu"
          >
            <ListMusic className="h-4 w-4" />
            <span>Antrean</span>
            {queue.length > 0 && (
              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-amber-400 text-[11px] font-black text-slate-950">
                {queue.length}
              </span>
            )}
          </button>
        </div>
      </div>
    </header>
  );
};

