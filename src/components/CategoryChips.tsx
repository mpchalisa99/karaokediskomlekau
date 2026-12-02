import React from 'react';
import { Flame, Sun, Radio, Music, Disc, Sparkles, Shield, Globe } from 'lucide-react';
import { CATEGORY_PRESETS } from '../services/youtube';
import { useKaraoke } from '../context/KaraokeContext';
import { THEMES } from '../types/karaoke';

const ICON_MAP: Record<string, React.ReactNode> = {
  Flame: <Flame className="h-3.5 w-3.5" />,
  Sun: <Sun className="h-3.5 w-3.5" />,
  Radio: <Radio className="h-3.5 w-3.5" />,
  Music: <Music className="h-3.5 w-3.5" />,
  Disc: <Disc className="h-3.5 w-3.5" />,
  Sparkles: <Sparkles className="h-3.5 w-3.5" />,
  Globe: <Globe className="h-3.5 w-3.5" />,
  Shield: <Shield className="h-3.5 w-3.5" />,
};

export const CategoryChips: React.FC = () => {
  const {
    executeSearch,
    activeCategory,
    setSearchQuery,
    appTheme,
  } = useKaraoke();
  const theme = THEMES[appTheme] || THEMES.militer;

  const handleChipClick = (id: string, query: string) => {
    if (id === 'hits-indonesia') {
      setSearchQuery('');
      executeSearch('', id);
      return;
    }
    setSearchQuery(query);
    executeSearch(query, id);
  };

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <span className={`text-xs font-bold ${theme.text} flex items-center gap-1.5`}>
          <Music className={`h-3.5 w-3.5 ${theme.accent}`} />
          <span>Kategori Lagu Populer:</span>
        </span>
        <span className={`hidden sm:inline text-[11px] ${theme.subText}`}>Sentuh untuk memuat daftar lagu</span>
      </div>

      <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
        {CATEGORY_PRESETS.map((cat) => {
          const isActive = activeCategory === cat.id;
          return (
            <button
              key={cat.id}
              onClick={() => handleChipClick(cat.id, cat.query)}
              className={`flex items-center gap-2 rounded-xl px-3.5 py-1.5 text-xs font-bold whitespace-nowrap transition-all duration-150 border ${
                isActive
                  ? `${theme.borderAccent} ${theme.accentBg} ${theme.accentText} shadow-md`
                  : `${theme.border} ${theme.surface} ${theme.text} hover:opacity-90`
              }`}
            >
              <span className={isActive ? theme.accentText : theme.accent}>
                {ICON_MAP[cat.iconName] || <Music className="h-3.5 w-3.5" />}
              </span>
              <span>{cat.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
