import React, { useEffect, useState } from 'react';
import { useSmartMcViewState } from '../services/smartMcStore';
import { isTizenBrowser } from '../services/smartMc';
import {
  MC_WANITA_TNI_AU_BIRU_DATA_URL,
  MC_WANITA_TNI_AU_LORENG_DATA_URL,
} from '../assets/mcCharacterAsset';
import { McUniformType } from '../types/karaoke';

interface SmartMcBannerProps {
  isTvMode?: boolean;
}

/**
 * Fallback SVG Avatar MC Wanita TNI AU jika asset gambar utama gagal dimuat
 */
const McWanitaSvgFallback: React.FC<{ uniform: McUniformType }> = ({ uniform }) => {
  const isBiru = uniform === 'biru';
  return (
    <svg
      viewBox="0 0 180 220"
      style={{ width: '100%', height: 'auto', display: 'block' }}
      aria-label={isBiru ? 'MC Wanita TNI AU Seragam Biru Langit' : 'MC Wanita TNI AU Seragam Loreng'}
    >
      <ellipse
        cx="90"
        cy="120"
        rx="75"
        ry="90"
        fill={isBiru ? '#0c4a6e' : '#14532d'}
      />
      <path d="M52,65 C52,32 128,32 128,65 L126,95 L54,95 Z" fill="#1e1b18" />
      <ellipse cx="90" cy="68" rx="26" ry="30" fill="#f5cba7" />
      <path d="M62,56 C70,40 112,38 122,56 C108,47 78,48 62,56 Z" fill="#171412" />
      <circle cx="80" cy="67" r="2.8" fill="#1c1917" />
      <circle cx="100" cy="67" r="2.8" fill="#1c1917" />
      <path d="M82,81 Q90,87 98,81" stroke="#b91c1c" strokeWidth="2.4" fill="none" strokeLinecap="round" />
      <rect x="81" y="95" width="18" height="16" rx="5" fill="#f5cba7" />
      <path
        d="M38,218 L48,122 C52,110 70,106 90,106 C110,106 128,110 132,122 L142,218 Z"
        fill={isBiru ? '#0284c7' : '#365314'}
        stroke={isBiru ? '#7dd3fc' : '#84cc16'}
        strokeWidth="1.5"
      />
      <rect x="102" y="132" width="24" height="10" rx="2" fill="#1c1917" stroke="#facc15" strokeWidth="0.8" />
      <text x="114" y="139.5" textAnchor="middle" fill="#fde047" fontSize="6.5" fontWeight="bold" fontFamily="monospace">
        TNI AU
      </text>
      <rect x="47" y="136" width="12" height="5" fill="#dc2626" />
      <rect x="47" y="141" width="12" height="5" fill="#ffffff" />
    </svg>
  );
};

/**
 * Komponen Papan Pantun & Karakter MC Wanita TNI AU DISKOMLEKAU (Ultra-Ringan untuk Tizen OS).
 * - Terisolasi TOTAL: TIDAK memanggil `useKaraoke()`, hanya subscribe ke `smartMcStore`.
 *   Perubahan status pantun tidak memicu re-render pada pemutar video maupun komponen induk,
 *   dan update sync/antrean/koneksi tidak memicu re-render papan pantun.
 * - Tanpa animasi CSS berulang, tanpa backdrop-filter blur, tanpa box-shadow/drop-shadow berat.
 * - Tanpa tombol pantun/play manual (tampil & hilang otomatis, lagu auto-play setelah pantun selesai).
 */
const SmartMcBannerComponent: React.FC<SmartMcBannerProps> = ({ isTvMode: isTvModeProp }) => {
  const { activeMcAnnouncement, isSmartMcVisible, isMcSpeaking } = useSmartMcViewState();

  const [imgStage, setImgStage] = useState<'dataurl' | 'public' | 'svg'>('dataurl');
  const [viewportWidth, setViewportWidth] = useState<number>(() =>
    typeof window !== 'undefined' ? window.innerWidth : 1280
  );

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const handleResize = () => setViewportWidth(window.innerWidth);
    window.addEventListener('resize', handleResize);

    // Di non-Tizen pre-decode ringan; di Tizen OS hindari decode base64 ganda saat video baru mulai
    let warmupTimer: ReturnType<typeof setTimeout> | null = null;
    if (!isTizenBrowser()) {
      warmupTimer = setTimeout(() => {
        try {
          [MC_WANITA_TNI_AU_BIRU_DATA_URL, MC_WANITA_TNI_AU_LORENG_DATA_URL].forEach((src) => {
            const img = new Image();
            img.decoding = 'async';
            img.src = src;
          });
        } catch {}
      }, 2500);
    }

    return () => {
      window.removeEventListener('resize', handleResize);
      if (warmupTimer) clearTimeout(warmupTimer);
    };
  }, []);

  const uniform: McUniformType = activeMcAnnouncement?.mcUniform === 'biru' ? 'biru' : 'loreng';

  useEffect(() => {
    setImgStage('dataurl');
  }, [uniform]);

  if (!isSmartMcVisible || !activeMcAnnouncement) return null;

  const isTvMode =
    typeof isTvModeProp === 'boolean'
      ? isTvModeProp
      : typeof document !== 'undefined' && document.documentElement.classList.contains('tv-mode-active');

  const { pantunLines } = activeMcAnnouncement;
  const sampiran1 = (activeMcAnnouncement.sampiran && activeMcAnnouncement.sampiran[0]) || pantunLines[0] || '';
  const sampiran2 = (activeMcAnnouncement.sampiran && activeMcAnnouncement.sampiran[1]) || pantunLines[1] || '';
  const isi1 = (activeMcAnnouncement.isi && activeMcAnnouncement.isi[0]) || pantunLines[2] || '';
  const isi2 = (activeMcAnnouncement.isi && activeMcAnnouncement.isi[1]) || pantunLines[3] || '';

  const isBiruUniform = uniform === 'biru';
  const dataUrlSrc = isBiruUniform ? MC_WANITA_TNI_AU_BIRU_DATA_URL : MC_WANITA_TNI_AU_LORENG_DATA_URL;
  const publicFallbackSrc = isBiruUniform ? '/images/mc-wanita-tniau-biru.png' : '/images/mc-wanita-tniau.png';
  const mcLabelText = isBiruUniform ? 'MC BIRU LANGIT • ON AIR' : 'MC LORENG • ON AIR';

  const isSmallMobile = viewportWidth < 560;
  const isCompactLayout = viewportWidth < 900;
  const mcWidthPx = isSmallMobile ? 74 : isCompactLayout ? 130 : isTvMode ? 180 : 164;

  return (
    <aside
      role="status"
      aria-live="polite"
      aria-label="Papan Pantun Smart MC Diskomlekau"
      id="smart-mc-tv-card"
      style={
        isTvMode
          ? {
              position: 'fixed',
              bottom: '50px',
              left: '16px',
              right: '276px',
              zIndex: 99999,
              pointerEvents: 'none',
              boxSizing: 'border-box',
              overflow: 'visible',
            }
          : {
              position: 'fixed',
              bottom: isSmallMobile ? '12px' : '18px',
              left: '50%',
              transform: 'translateX(-50%)',
              width: 'calc(100vw - 24px)',
              maxWidth: '960px',
              zIndex: 99999,
              pointerEvents: 'none',
              boxSizing: 'border-box',
              overflow: 'visible',
            }
      }
    >
      <div
        style={{
          width: '100%',
          display: 'flex',
          flexDirection: 'row',
          alignItems: 'flex-end',
          justifyContent: isTvMode ? 'flex-start' : 'center',
          pointerEvents: 'none',
        }}
      >
        {/* PANEL PANTUN ULTRA-RINGAN: Warna solid kontras tinggi, nol blur, nol shadow, nol animasi */}
        <div
          style={{
            flex: '1 1 auto',
            minWidth: 0,
            pointerEvents: 'none',
            backgroundColor: '#54090e',
            border: '2px solid #ef4444',
            borderRadius: '10px',
            padding: isSmallMobile ? '10px 12px' : isCompactLayout ? '13px 16px' : '14px 26px 14px 22px',
            color: '#ffffff',
            boxSizing: 'border-box',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
            textAlign: 'center',
            gap: isSmallMobile ? '5px' : '7px',
            wordWrap: 'break-word',
            overflowWrap: 'break-word',
          }}
        >
          {/* Sampiran Pantun */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
            <p
              style={{
                margin: 0,
                fontSize: isSmallMobile
                  ? '19px'
                  : isCompactLayout
                  ? '25px'
                  : '32px',
                fontWeight: 800,
                color: '#ffffff',
                lineHeight: 1.22,
              }}
            >
              {sampiran1}
            </p>
            <p
              style={{
                margin: 0,
                fontSize: isSmallMobile
                  ? '19px'
                  : isCompactLayout
                  ? '25px'
                  : '32px',
                fontWeight: 800,
                color: '#ffffff',
                lineHeight: 1.22,
              }}
            >
              {sampiran2}
            </p>
          </div>

          {/* Isi Komando */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
            <p
              style={{
                margin: 0,
                fontSize: isSmallMobile
                  ? '21px'
                  : isCompactLayout
                  ? '28px'
                  : '36px',
                fontWeight: 900,
                color: '#fef08a',
                lineHeight: 1.2,
              }}
            >
              {isi1}
            </p>
            <p
              style={{
                margin: 0,
                fontSize: isSmallMobile
                  ? '21px'
                  : isCompactLayout
                  ? '28px'
                  : '36px',
                fontWeight: 900,
                color: '#ffffff',
                lineHeight: 1.2,
              }}
            >
              {isi2}
            </p>
          </div>
        </div>

        {/* KARAKTER MC WANITA TNI AU DI SISI KANAN PAPAN PANTUN (TANPA RE-MOUNT IMG & TANPA SHADOW) */}
        <div
          style={{
            width: `${mcWidthPx}px`,
            flexShrink: 0,
            marginLeft: isSmallMobile ? '4px' : '-18px',
            marginBottom: '-2px',
            position: 'relative',
            zIndex: 2,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'flex-end',
            pointerEvents: 'none',
          }}
        >
          <div
            style={{
              width: '100%',
              display: 'flex',
              alignItems: 'flex-end',
              justifyContent: 'center',
            }}
          >
            {imgStage !== 'svg' ? (
              <img
                src={imgStage === 'dataurl' ? dataUrlSrc : publicFallbackSrc}
                alt={isBiruUniform ? 'MC Wanita TNI AU Seragam Biru Langit' : 'MC Wanita TNI AU Seragam Loreng'}
                decoding="async"
                onError={() => {
                  setImgStage((prev) => (prev === 'dataurl' ? 'public' : 'svg'));
                }}
                style={{
                  width: '100%',
                  height: 'auto',
                  display: 'block',
                  userSelect: 'none',
                }}
              />
            ) : (
              <McWanitaSvgFallback uniform={uniform} />
            )}
          </div>

          {/* Label Ringan Status & Seragam MC (Statis, tanpa animasi) */}
          <div
            style={{
              marginTop: isSmallMobile ? '-4px' : '-6px',
              position: 'relative',
              zIndex: 3,
              display: 'inline-flex',
              alignItems: 'center',
              gap: '5px',
              padding: isSmallMobile ? '2px 6px' : '3px 8px',
              borderRadius: '4px',
              backgroundColor: isBiruUniform ? '#082f49' : '#052e16',
              border: isBiruUniform ? '1px solid #38bdf8' : '1px solid #4ade80',
              color: isBiruUniform ? '#e0f2fe' : '#dcfce7',
              fontSize: isSmallMobile ? '8px' : isCompactLayout ? '9px' : '10px',
              fontWeight: 900,
              letterSpacing: '0.05em',
              whiteSpace: 'nowrap',
              textTransform: 'uppercase',
            }}
          >
            <span
              style={{
                width: isSmallMobile ? '5px' : '6px',
                height: isSmallMobile ? '5px' : '6px',
                borderRadius: '50%',
                backgroundColor: isBiruUniform ? '#38bdf8' : isMcSpeaking ? '#fde047' : '#4ade80',
                flexShrink: 0,
              }}
            />
            <span>{mcLabelText}</span>
          </div>
        </div>
      </div>
    </aside>
  );
};

export const SmartMcBanner = React.memo(
  SmartMcBannerComponent,
  (prev, next) => prev.isTvMode === next.isTvMode
);
