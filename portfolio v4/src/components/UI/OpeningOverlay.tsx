import { BookOpen, ChevronRight, Code2, Volume2, VolumeX } from 'lucide-react';
import { DEVELOPER_PROFILE, type ChapterId } from '../../data/portfolioData';
import { useAudio } from '../../audio/hooks/useAudio';

interface OpeningOverlayProps {
  reducedMotion?: boolean;
  onStartJourney: () => void;
  onExplorePortfolio: () => void;
  onSkipIntro: () => void;
  onJumpChapter?: (chapter: ChapterId) => void;
}

/**
 * Clean animated-film opening overlay with tasteful autoplay-compliant "Enable Sound" control.
 * Starts muted by default; clicking Enable Sound unlocks Web Audio and begins the
 * Horizon Overture orchestral intro theme synchronized with the hilltop vista.
 */
export function OpeningOverlay({
  reducedMotion = false,
  onStartJourney,
  onExplorePortfolio,
  onSkipIntro,
  onJumpChapter,
}: OpeningOverlayProps) {
  const { settings, isUnlocked, needsGestureToResume, toggleMute, playSFX } = useAudio();
  const isAudible = isUnlocked && !settings.muted;

  return (
    <div
      className="fixed inset-0 z-20 pointer-events-none flex flex-col justify-between p-5 sm:p-8"
      data-testid="opening-sequence"
    >
      {/* Subtle left-side scrim so white display copy stays razor-legible over golden sky */}
      <div className="pointer-events-none fixed inset-y-0 left-0 w-[min(600px,80vw)] bg-gradient-to-r from-[#0F1724]/82 via-[#0F1724]/42 to-transparent -z-10" />
      <div className="pointer-events-none fixed inset-x-0 top-0 h-28 bg-gradient-to-b from-[#0F1724]/62 to-transparent -z-10" />

      {/* Minimal Top Navigation Bar */}
      <div className="w-full max-w-6xl mx-auto flex items-center justify-between gap-4">
        <div className="pointer-events-auto flex items-center gap-2 text-[#FAF6EE]">
          <Code2 className="w-5 h-5 text-[#F2BE63]" aria-hidden="true" />
          <span className="font-display text-sm sm:text-base font-bold tracking-tight drop-shadow-[0_1px_6px_rgba(0,0,0,0.45)]">
            {DEVELOPER_PROFILE.name}
          </span>
        </div>

        <nav
          aria-label="Opening chapter shortcuts"
          className="hidden md:flex pointer-events-auto items-center gap-6 text-sm font-medium text-[#FAF6EE]/88"
        >
          <button
            type="button"
            onMouseEnter={() => playSFX('ui-hover')}
            onClick={onSkipIntro}
            className="text-white font-semibold border-b-2 border-[#F2BE63] pb-0.5 cursor-pointer"
          >
            Home
          </button>
          <button
            type="button"
            onMouseEnter={() => playSFX('ui-hover')}
            onClick={() => onJumpChapter?.('story-house')}
            className="hover:text-white transition-colors cursor-pointer"
          >
            About
          </button>
          <button
            type="button"
            onMouseEnter={() => playSFX('ui-hover')}
            onClick={() => onJumpChapter?.('workshop')}
            className="hover:text-white transition-colors cursor-pointer"
          >
            Projects
          </button>
          <button
            type="button"
            onMouseEnter={() => playSFX('ui-hover')}
            onClick={() => onJumpChapter?.('digital-city')}
            className="hover:text-white transition-colors cursor-pointer"
          >
            Skills
          </button>
          <button
            type="button"
            onMouseEnter={() => playSFX('ui-hover')}
            onClick={() => onJumpChapter?.('connection-station')}
            className="hover:text-white transition-colors cursor-pointer"
          >
            Contact
          </button>
        </nav>

        <div className="pointer-events-auto flex items-center gap-2">
          <button
            type="button"
            data-testid="enable-sound-btn"
            onClick={() => {
              toggleMute();
            }}
            aria-label={isAudible ? 'Mute world sound' : 'Enable sound and orchestral score'}
            className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              isAudible
                ? 'bg-[#F2BE63] text-[#141C27] border-[#F2BE63] hover:bg-[#F7CE82]'
                : 'bg-[#121A24]/88 hover:bg-[#121A24] text-[#FAF6EE] border-white/18'
            }`}
          >
            {isAudible ? (
              <>
                <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Sound On</span>
              </>
            ) : (
              <>
                <VolumeX className="w-3.5 h-3.5 text-[#F2BE63]" aria-hidden="true" />
                <span>{needsGestureToResume ? 'Resume Sound' : 'Enable Sound'}</span>
              </>
            )}
          </button>

          <button
            type="button"
            onMouseEnter={() => playSFX('ui-hover')}
            onClick={onSkipIntro}
            className="px-3.5 py-2 text-xs font-medium text-[#FAF6EE]/92 hover:text-white bg-[#121A24]/86 hover:bg-[#121A24] border border-white/15 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Skip Intro
          </button>
        </div>
      </div>

      {/* Left-side Hero Typography & Primary CTA leaving the 3D Explorer & Sunlit Village unobstructed */}
      <div className={`w-full max-w-6xl mx-auto my-auto pb-8 ${reducedMotion ? '' : 'animate-fade-up'}`}>
        <div className="max-w-md pointer-events-none">
          <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#F7CA74] mb-2 drop-shadow-[0_1px_4px_rgba(0,0,0,0.6)]">
            {DEVELOPER_PROFILE.roleLine}
          </p>
          <h1
            className="font-display text-4xl sm:text-5xl md:text-[3.5rem] font-bold tracking-tight text-[#FAF6EE] leading-[1.06] drop-shadow-[0_3px_14px_rgba(0,0,0,0.48)]"
            style={{ textWrap: 'balance' }}
          >
            Hi, I’m {DEVELOPER_PROFILE.name}
          </h1>
          <p className="mt-3 text-base sm:text-lg text-[#FAF6EE]/92 font-medium drop-shadow-[0_2px_8px_rgba(0,0,0,0.5)]">
            Let’s explore my interactive 3D journey together...
          </p>
          <p className="mt-2 text-xs sm:text-sm text-[#FAF6EE]/82 drop-shadow-[0_2px_8px_rgba(0,0,0,0.6)]">
            {DEVELOPER_PROFILE.status}
          </p>
        </div>

        <div className="pointer-events-auto mt-6 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onMouseEnter={() => playSFX('ui-hover')}
            onClick={onStartJourney}
            className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-[#141C27] bg-[#FAF6EE] hover:bg-[#F7CE82] active:scale-[0.98] rounded-xl shadow-lg transition-all whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F2BE63]"
          >
            <span>Start Exploring</span>
            <ChevronRight className="w-4 h-4" />
          </button>

          <button
            type="button"
            onMouseEnter={() => playSFX('ui-hover')}
            onClick={onExplorePortfolio}
            className="inline-flex items-center gap-2 px-5 py-3 text-sm font-medium text-[#FAF6EE] bg-[#121A24]/88 hover:bg-[#121A24] active:scale-[0.98] border border-white/18 rounded-xl shadow-md transition-all whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F2BE63]"
          >
            <BookOpen className="w-4 h-4 text-[#F2BE63]" />
            <span>Classic Portfolio</span>
          </button>

          <a
            href={DEVELOPER_PROFILE.resumeUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center px-5 py-3 text-sm font-medium text-[#FAF6EE] bg-[#121A24]/88 hover:bg-[#121A24] border border-white/18 rounded-xl shadow-md transition-colors"
          >
            Résumé
          </a>
        </div>
      </div>

      {/* Quiet bottom helper line */}
      <div className="w-full max-w-6xl mx-auto flex items-center justify-between text-[11px] font-mono text-[#FAF6EE]/82 drop-shadow-[0_1px_4px_rgba(0,0,0,0.65)]">
        <span>3D Interactive Archipelago · WASD / Click to Explore</span>
        <span className="hidden sm:inline">“{DEVELOPER_PROFILE.tagline}”</span>
      </div>
    </div>
  );
}
