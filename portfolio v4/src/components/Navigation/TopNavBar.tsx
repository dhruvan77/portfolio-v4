import { useState } from 'react';
import { Code2, Menu, Settings, Volume2, VolumeX, X } from 'lucide-react';
import { getChapterById, type ChapterId } from '../../data/portfolioData';
import { useAudio } from '../../audio/hooks/useAudio';

interface TopNavBarProps {
  activeChapter: ChapterId;
  viewMode: '3d' | 'portfolio';
  onGoHome: () => void;
  onOpenMap: () => void;
  onOpenSettings?: () => void;
  onNavigateChapter: (chapter: ChapterId) => void;
  onToggleViewMode: () => void;
}

export function TopNavBar({
  activeChapter,
  viewMode,
  onGoHome,
  onOpenMap,
  onOpenSettings,
  onNavigateChapter,
  onToggleViewMode,
}: TopNavBarProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { isUnlocked, settings, toggleMute, playSFX } = useAudio();
  const soundActive = isUnlocked && !settings.muted;
  const currentChapter = getChapterById(activeChapter);

  const navItems: Array<{ label: string; active: boolean; onClick: () => void }> = [
    {
      label: 'Map',
      active: false,
      onClick: () => {
        setMobileMenuOpen(false);
        onOpenMap();
      },
    },
    {
      label: 'Projects',
      active: activeChapter === 'workshop',
      onClick: () => {
        setMobileMenuOpen(false);
        onNavigateChapter('workshop');
      },
    },
    {
      label: 'Skills',
      active: activeChapter === 'digital-city',
      onClick: () => {
        setMobileMenuOpen(false);
        onNavigateChapter('digital-city');
      },
    },
    {
      label: 'Library',
      active: activeChapter === 'library',
      onClick: () => {
        setMobileMenuOpen(false);
        onNavigateChapter('library');
      },
    },
    {
      label: 'About',
      active: activeChapter === 'story-house',
      onClick: () => {
        setMobileMenuOpen(false);
        onNavigateChapter('story-house');
      },
    },
    {
      label: 'Contact',
      active: activeChapter === 'connection-station',
      onClick: () => {
        setMobileMenuOpen(false);
        onNavigateChapter('connection-station');
      },
    },
  ];

  if (viewMode === '3d') {
    return (
      <header className="fixed top-0 left-0 right-0 z-30 pointer-events-none px-4 sm:px-6 py-3 flex items-center justify-between gap-4">
        <div className="pointer-events-auto flex items-center gap-2.5 bg-[#121A24]/92 border border-white/14 rounded-xl px-3.5 py-2 shadow-lg">
          <button
            type="button"
            onClick={() => {
              setMobileMenuOpen(false);
              onGoHome();
            }}
            className="inline-flex items-center gap-2 font-display text-sm sm:text-base font-bold tracking-tight text-[#FAF6EE] hover:text-[#F2BE63] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F2BE63]"
          >
            <Code2 className="w-4 h-4 text-[#F2BE63]" aria-hidden="true" />
            <span>Dhruvan S S</span>
          </button>

          <span className="hidden sm:inline-block w-px h-3.5 bg-white/18" aria-hidden="true" />

          <span className="hidden sm:inline-flex items-center gap-1.5 text-xs text-[#FAF6EE]/82 whitespace-nowrap">
            <span className="font-mono text-[10px] text-[#F2BE63] tabular-nums">
              {currentChapter.chapterNumber}
            </span>
            <span className="font-medium">{currentChapter.title}</span>
          </span>
        </div>

        <div className="pointer-events-auto flex items-center gap-1 bg-[#121A24]/92 border border-white/14 rounded-xl p-1.5 shadow-lg">
          <nav
            aria-label="Primary portfolio navigation"
            className="hidden md:flex items-center gap-0.5 text-xs font-medium text-[#FAF6EE]/82 pr-1"
          >
            {navItems.map((item) => (
              <button
                key={item.label}
                type="button"
                onClick={item.onClick}
                onMouseEnter={() => playSFX('ui-hover')}
                className={`px-2.5 py-1.5 rounded-lg whitespace-nowrap shrink-0 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#F2BE63] ${
                  item.active
                    ? 'bg-white/14 text-[#F2BE63] font-semibold'
                    : 'hover:text-[#FAF6EE] hover:bg-white/8'
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>

          <button
            type="button"
            onClick={onToggleViewMode}
            onMouseEnter={() => playSFX('ui-hover')}
            className="px-3 py-1.5 text-xs font-semibold text-[#141C27] bg-[#F2BE63] hover:bg-[#F7CE82] active:scale-[0.98] rounded-lg transition-all whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FAF6EE]"
          >
            Portfolio View
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
            className="md:hidden w-8 h-8 flex items-center justify-center rounded-lg text-[#FAF6EE] hover:bg-white/10 cursor-pointer"
          >
            {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
        </div>

        {mobileMenuOpen && (
          <nav
            aria-label="Mobile portfolio navigation"
            className="md:hidden pointer-events-auto fixed top-16 right-4 z-40 w-52 bg-[#121A24]/96 border border-white/14 rounded-xl p-2 flex flex-col gap-0.5 shadow-xl"
          >
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onGoHome();
              }}
              className="text-left px-3 py-2 text-xs font-medium text-[#FAF6EE] hover:bg-white/10 rounded-lg"
            >
              Home Overview
            </button>
            {navItems.map((item) => (
              <button
                key={item.label}
                type="button"
                onClick={item.onClick}
                className="text-left px-3 py-2 text-xs font-medium text-[#FAF6EE] hover:bg-white/10 rounded-lg"
              >
                {item.label}
              </button>
            ))}
          </nav>
        )}
      </header>
    );
  }

  return (
    <header className="fixed top-0 left-0 right-0 z-30 h-14 px-4 sm:px-6 flex items-center justify-between gap-4 bg-[#FAF8F4] border-b border-[#17202A]/10">
      <button
        type="button"
        onClick={() => {
          setMobileMenuOpen(false);
          onGoHome();
        }}
        className="inline-flex items-center gap-2 font-display text-lg font-bold tracking-tight text-[#17202A] hover:text-[#B5692B] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
      >
        <Code2 className="w-4 h-4 text-[#B5692B]" aria-hidden="true" />
        <span>Dhruvan S S</span>
      </button>

      <nav
        aria-label="Primary portfolio navigation"
        className="hidden md:flex items-center gap-6 text-sm font-medium text-[#3F4B58]"
      >
        {navItems.map((item) => (
          <button
            key={item.label}
            type="button"
            onClick={item.onClick}
            onMouseEnter={() => playSFX('ui-hover')}
            className={`relative py-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              item.active
                ? 'text-[#17202A] font-semibold after:absolute after:bottom-0 after:left-0 after:right-0 after:h-0.5 after:bg-[#B5692B] after:rounded-full'
                : 'hover:text-[#17202A]'
            }`}
          >
            {item.label}
          </button>
        ))}
      </nav>

      <div className="flex items-center gap-1.5 shrink-0">
        <button
          type="button"
          data-testid="portfolio-sound-toggle"
          onClick={toggleMute}
          aria-label={soundActive ? 'Mute audio' : 'Enable sound'}
          aria-pressed={soundActive}
          title={soundActive ? 'Sound On — Click to Mute' : 'Sound Off — Click to Enable'}
          className={`w-9 h-9 flex items-center justify-center rounded-lg border transition-colors cursor-pointer ${
            soundActive
              ? 'border-[#B5692B]/40 bg-[#F8EFE5] text-[#9C5720]'
              : 'border-[#17202A]/12 text-[#3F4B58] hover:text-[#17202A] hover:bg-[#17202A]/6'
          }`}
        >
          {soundActive ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
        </button>

        {onOpenSettings && (
          <button
            type="button"
            onClick={onOpenSettings}
            aria-label="Open visual and audio settings"
            title="Audio & Visual Settings"
            className="w-9 h-9 flex items-center justify-center rounded-lg border border-[#17202A]/12 text-[#3F4B58] hover:text-[#17202A] hover:bg-[#17202A]/6 transition-colors cursor-pointer"
          >
            <Settings className="w-4 h-4" />
          </button>
        )}

        <button
          type="button"
          onClick={onToggleViewMode}
          onMouseEnter={() => playSFX('ui-hover')}
          className="px-3.5 py-2 text-xs font-semibold text-[#FAF8F4] bg-[#17202A] hover:bg-[#2B3948] active:scale-[0.98] rounded-lg transition-all whitespace-nowrap shrink-0 cursor-pointer"
        >
          3D World
        </button>

        <button
          type="button"
          onClick={() => setMobileMenuOpen((v) => !v)}
          aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
          aria-expanded={mobileMenuOpen}
          className="md:hidden w-9 h-9 flex items-center justify-center rounded-lg border border-[#17202A]/12 text-[#17202A] cursor-pointer"
        >
          {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
        </button>
      </div>

      {mobileMenuOpen && (
        <nav
          aria-label="Mobile portfolio navigation"
          className="md:hidden fixed top-14 left-0 right-0 z-40 bg-[#FAF8F4] border-b border-[#17202A]/12 px-5 py-3 flex flex-col gap-1 shadow-lg"
        >
          {navItems.map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={item.onClick}
              className="text-left py-2 text-sm font-medium text-[#17202A] border-b border-[#17202A]/8 last:border-b-0"
            >
              {item.label}
            </button>
          ))}
        </nav>
      )}
    </header>
  );
}
