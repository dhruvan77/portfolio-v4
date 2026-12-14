import { lazy, Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import {
  CERTIFICATIONS,
  CITY_BUILDINGS,
  EXPERIMENTS,
  PROJECTS,
  STORY_ROOMS,
  type ChapterId,
} from './data/portfolioData';
import { X } from 'lucide-react';
import type { CharacterAnimState } from './animations/characterStateMachine';
import type { SelectedWorldItem } from './components/World/JourneyCanvas';
import type { ActiveInteractionPrompt, WorldInfoNote } from './interactions/worldInteractions';
import { TopNavBar } from './components/Navigation/TopNavBar';
import { BottomJourneyDock } from './components/Navigation/BottomJourneyDock';
import { OpeningOverlay } from './components/UI/OpeningOverlay';
import { DetailDrawer } from './components/ProjectPanels/DetailDrawer';
import { JourneyMapModal } from './components/JourneyMap/JourneyMapModal';
import { SettingsModal } from './components/UI/SettingsModal';
import { IllustratedFallbackPortfolio } from './components/UI/IllustratedFallbackPortfolio';
import { LoadingCurtain } from './components/Loading/LoadingCurtain';
import { AudioProvider } from './audio/AudioProvider';
import { useAudio } from './audio/hooks/useAudio';
import { audioManager } from './audio/AudioManager';
import { selectDefaultQualityTier, type QualityTier } from './utils/worldMath';

// The 3D engine is loaded separately so the loading screen (and classic view) appear quickly.
// Fonts are awaited first because the world paints text onto signboard textures.
const JourneyCanvas = lazy(async () => {
  try {
    const [module] = await Promise.all([
      import('./components/World/JourneyCanvas'),
      document.fonts?.load('800 48px "Plus Jakarta Sans"'),
      document.fonts?.load('600 20px "Plus Jakarta Sans"'),
    ]);
    return { default: module.JourneyCanvas };
  } catch {
    // Download failed: fall back to the classic portfolio instead of a blank screen
    return {
      default: ({ onWebGLFailed }: { onWebGLFailed?: () => void }) => {
        useEffect(() => onWebGLFailed?.(), []);
        return null;
      },
    } as never;
  }
});

function checkWebGLAvailable(): boolean {
  try {
    const canvas = document.createElement('canvas');
    return Boolean(
      window.WebGLRenderingContext &&
        (canvas.getContext('webgl2') ||
          canvas.getContext('webgl') ||
          canvas.getContext('experimental-webgl'))
    );
  } catch {
    return false;
  }
}

export default function App() {
  useEffect(() => {
    return () => {
      audioManager.dispose();
    };
  }, []);

  return (
    <AudioProvider>
      <JourneyApp />
    </AudioProvider>
  );
}

function JourneyApp() {
  const { setChapterAudio, playSFX } = useAudio();

  const initialAutoStart = useMemo(() => {
    if (typeof window === 'undefined') return false;
    return new URLSearchParams(window.location.search).get('autostart') === '1';
  }, []);

  const initialReducedMotion = useMemo(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }, []);

  const [webglAvailable, setWebglAvailable] = useState<boolean>(() => checkWebGLAvailable());
  const [qualityTier, setQualityTier] = useState<QualityTier>(() =>
    selectDefaultQualityTier(
      typeof window !== 'undefined' ? window.innerWidth : 1440,
      checkWebGLAvailable()
    )
  );
  const [viewMode, setViewMode] = useState<'3d' | 'portfolio'>(() =>
    checkWebGLAvailable() ? '3d' : 'portfolio'
  );
  const [journeyMode, setJourneyMode] = useState<'intro' | 'exploring'>(
    initialAutoStart ? 'exploring' : 'intro'
  );
  const [sceneReady, setSceneReady] = useState(false);

  const initialChapter = useMemo<ChapterId>(() => {
    if (typeof window === 'undefined') return initialAutoStart ? 'workshop' : 'overview';
    const raw = new URLSearchParams(window.location.search).get('chapter');
    const valid: ChapterId[] = [
      'overview',
      'workshop',
      'digital-city',
      'library',
      'experimental-island',
      'story-house',
      'connection-station',
    ];
    if (raw && valid.includes(raw as ChapterId)) return raw as ChapterId;
    return initialAutoStart ? 'workshop' : 'overview';
  }, [initialAutoStart]);

  const [activeChapter, setActiveChapter] = useState<ChapterId>(initialChapter);
  const [visitedChapters, setVisitedChapters] = useState<ChapterId[]>(['overview']);
  const [selectedItem, setSelectedItem] = useState<SelectedWorldItem | null>(null);
  const [nearbyItem, setNearbyItem] = useState<SelectedWorldItem | null>(null);
  const [activeInteraction, setActiveInteraction] = useState<ActiveInteractionPrompt | null>(null);
  const [worldNote, setWorldNote] = useState<WorldInfoNote | null>(null);
  const [interactionTriggerSeq, setInteractionTriggerSeq] = useState(0);
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [cameraFollow, setCameraFollow] = useState(true);
  const [reducedMotion, setReducedMotion] = useState(initialReducedMotion);
  const [mapOpen, setMapOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [reactionSignal, setReactionSignal] = useState<{
    state: CharacterAnimState;
    seq: number;
  } | null>(null);

  const handleTriggerInteraction = useCallback(() => {
    setInteractionTriggerSeq((n) => n + 1);
  }, []);

  useEffect(() => {
    document.body.dataset.state =
      viewMode === 'portfolio' ? 'portfolio-2d' : journeyMode;
    document.body.dataset.chapter = activeChapter;
  }, [viewMode, journeyMode, activeChapter]);

  // Synchronize adaptive music + environmental ambience seamlessly with current chapter & mode
  useEffect(() => {
    setChapterAudio(activeChapter, journeyMode);
  }, [activeChapter, journeyMode, setChapterAudio]);

  const markVisited = useCallback((chapter: ChapterId) => {
    setVisitedChapters((prev) => (prev.includes(chapter) ? prev : [...prev, chapter]));
  }, []);

  const handleSelectWorldItem = useCallback(
    (item: SelectedWorldItem) => {
      setWorldNote(null);
      setSelectedItem(item);

      if (
        item.kind === 'projects-gallery' ||
        (item.kind === 'project' && PROJECTS.some((p) => p.id === item.id))
      ) {
        playSFX('discover-project');
        setActiveChapter('workshop');
        markVisited('workshop');
      } else if (item.kind === 'building' && CITY_BUILDINGS.some((b) => b.id === item.id)) {
        playSFX('ui-panel-open');
        setActiveChapter('digital-city');
        markVisited('digital-city');
      } else if (
        item.kind === 'certificates-gallery' ||
        (item.kind === 'certification' && CERTIFICATIONS.some((c) => c.id === item.id))
      ) {
        playSFX('discover-certificate');
        setActiveChapter('library');
        markVisited('library');
      } else if (item.kind === 'experiment' && EXPERIMENTS.some((e) => e.id === item.id)) {
        playSFX('discover-experiment');
        setActiveChapter('experimental-island');
        markVisited('experimental-island');
      } else if (item.kind === 'story' && STORY_ROOMS.some((r) => r.id === item.id)) {
        playSFX('discover-story');
        setActiveChapter('story-house');
        markVisited('story-house');
      } else if (item.kind === 'contact') {
        playSFX('station-arrival');
        setActiveChapter('connection-station');
        markVisited('connection-station');
      } else {
        playSFX('ui-panel-open');
      }
    },
    [markVisited, playSFX]
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        document.activeElement &&
        ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement.tagName)
      ) {
        return;
      }
      if (e.key === 'Escape') {
        if (settingsOpen) {
          playSFX('ui-panel-close');
          setSettingsOpen(false);
        } else if (mapOpen) {
          playSFX('ui-panel-close');
          setMapOpen(false);
        } else if (worldNote) {
          playSFX('ui-panel-close');
          setWorldNote(null);
        } else if (selectedItem) {
          playSFX('ui-panel-close');
          setSelectedItem(null);
        }
      } else if (
        (e.key === 'Enter' || e.key.toLowerCase() === 'e') &&
        journeyMode === 'exploring' &&
        viewMode === '3d' &&
        (activeInteraction || nearbyItem) &&
        !selectedItem &&
        !mapOpen &&
        !settingsOpen
      ) {
        e.preventDefault();
        if (activeInteraction) {
          handleTriggerInteraction();
        } else if (nearbyItem) {
          handleSelectWorldItem(nearbyItem);
        }
      } else if (e.key.toLowerCase() === 'm' && journeyMode === 'exploring') {
        setMapOpen((v) => {
          playSFX(v ? 'ui-panel-close' : 'ui-panel-open');
          return !v;
        });
      } else if (e.key.toLowerCase() === 'h' && journeyMode === 'exploring' && viewMode === '3d') {
        playSFX('ui-click');
        setDockCollapsed((v) => !v);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    journeyMode,
    viewMode,
    settingsOpen,
    mapOpen,
    worldNote,
    selectedItem,
    activeInteraction,
    nearbyItem,
    handleTriggerInteraction,
    handleSelectWorldItem,
    playSFX,
  ]);

  const handleNavigateChapter = useCallback(
    (chapter: ChapterId) => {
      playSFX(chapter === 'connection-station' ? 'station-arrival' : 'chapter-transition');
      setActiveChapter(chapter);
      markVisited(chapter);
      setJourneyMode('exploring');
      setSelectedItem(null);

      if (viewMode === 'portfolio') {
        const el = document.getElementById(`chapter-${chapter}`);
        if (el) {
          el.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth' });
        }
      }
    },
    [markVisited, viewMode, reducedMotion, playSFX]
  );

  const handleStartJourney = useCallback(() => {
    playSFX('journey-start');
    setJourneyMode('exploring');
    setActiveChapter('workshop');
    markVisited('workshop');
  }, [markVisited, playSFX]);

  const handleExplorePortfolio = useCallback(() => {
    playSFX('ui-nav');
    setJourneyMode('exploring');
    setViewMode('portfolio');
  }, [playSFX]);

  const handleSkipIntro = useCallback(() => {
    playSFX('ui-nav');
    setJourneyMode('exploring');
    setActiveChapter('overview');
  }, [playSFX]);

  const handleTriggerReaction = useCallback((state: CharacterAnimState) => {
    setReactionSignal((prev) => ({ state, seq: (prev?.seq ?? 0) + 1 }));
  }, []);

  const handleSelectQuality = useCallback(
    (tier: QualityTier) => {
      setQualityTier(tier);
      if (tier === 'fallback') {
        setViewMode('portfolio');
      } else if (webglAvailable) {
        setViewMode('3d');
      }
    },
    [webglAvailable]
  );

  const handleWebGLFailed = useCallback(() => {
    setWebglAvailable(false);
    setQualityTier('fallback');
    setViewMode('portfolio');
    setSceneReady(true);
  }, []);

  const show3DWorld = webglAvailable && viewMode === '3d';

  return (
    <div className="relative w-full h-full overflow-hidden">
      {show3DWorld && (
        <Suspense fallback={null}>
          <JourneyCanvas
            mode={journeyMode}
            activeChapter={activeChapter}
            selectedItem={selectedItem}
            cameraFollowCharacter={cameraFollow}
            reducedMotion={reducedMotion}
            qualityTier={qualityTier}
            reactionSignal={reactionSignal}
            interactionTriggerSeq={interactionTriggerSeq}
            onSelectItem={handleSelectWorldItem}
            onNearbyItemChange={setNearbyItem}
            onActiveInteractionChange={setActiveInteraction}
            onShowWorldNote={setWorldNote}
            onReachChapter={markVisited}
            onWebGLFailed={handleWebGLFailed}
            onSceneReady={() => setSceneReady(true)}
          />
        </Suspense>
      )}

      <LoadingCurtain visible={show3DWorld && !sceneReady} />

      {show3DWorld && journeyMode === 'intro' && (
        <OpeningOverlay
          reducedMotion={reducedMotion}
          onStartJourney={handleStartJourney}
          onExplorePortfolio={handleExplorePortfolio}
          onSkipIntro={handleSkipIntro}
          onJumpChapter={handleNavigateChapter}
        />
      )}

      {(journeyMode === 'exploring' || viewMode === 'portfolio') && (
        <TopNavBar
          activeChapter={activeChapter}
          viewMode={viewMode}
          onGoHome={() => {
            if (viewMode === 'portfolio') {
              playSFX('ui-nav');
              const mainEl = document.querySelector('[data-testid="illustrated-portfolio-view"]');
              mainEl?.scrollTo({ top: 0, behavior: reducedMotion ? 'auto' : 'smooth' });
            } else {
              handleNavigateChapter('overview');
            }
          }}
          onOpenMap={() => {
            playSFX('ui-panel-open');
            setMapOpen(true);
          }}
          onOpenSettings={() => {
            playSFX('ui-panel-open');
            setSettingsOpen(true);
          }}
          onNavigateChapter={handleNavigateChapter}
          onToggleViewMode={() => {
            playSFX('ui-nav');
            if (viewMode === '3d') {
              setViewMode('portfolio');
            } else if (webglAvailable) {
              setViewMode('3d');
              setQualityTier('high');
            }
          }}
        />
      )}

      {show3DWorld && journeyMode === 'exploring' && (
        <>
          <DetailDrawer
            selectedItem={selectedItem}
            reducedMotion={reducedMotion}
            onClose={() => {
              playSFX('ui-panel-close');
              setSelectedItem(null);
            }}
            onSelectItem={handleSelectWorldItem}
            onTriggerFarewell={() => handleTriggerReaction('farewell')}
          />

          {worldNote && !selectedItem && (
            <div
              role="dialog"
              aria-label={worldNote.title}
              data-testid="world-info-note"
              className="fixed bottom-28 left-1/2 -translate-x-1/2 z-30 w-[min(420px,92vw)] bg-[#121A24]/95 border border-[#F2BE63]/35 rounded-xl p-4 shadow-2xl text-[#FAF6EE]"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-[10px] font-mono uppercase tracking-wider text-[#F2BE63]">
                    {worldNote.subtitle}
                  </p>
                  <h3 className="text-sm font-bold text-[#FAF6EE] mt-0.5">{worldNote.title}</h3>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    playSFX('ui-panel-close');
                    setWorldNote(null);
                  }}
                  aria-label="Close note"
                  className="w-7 h-7 flex items-center justify-center rounded-md text-[#FAF6EE]/70 hover:text-[#FAF6EE] hover:bg-white/10 transition-colors cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
              <p className="text-xs leading-relaxed text-[#FAF6EE]/85 mt-2">{worldNote.body}</p>
              {worldNote.ctaLabel && worldNote.ctaChapterId && (
                <button
                  type="button"
                  onClick={() => {
                    const chId = worldNote.ctaChapterId as ChapterId;
                    setWorldNote(null);
                    handleNavigateChapter(chId);
                  }}
                  className="mt-3 px-3 py-1.5 text-xs font-semibold rounded-lg bg-[#F2BE63] text-[#141C27] hover:bg-[#F7CE82] transition-colors cursor-pointer"
                >
                  {worldNote.ctaLabel}
                </button>
              )}
            </div>
          )}

          <BottomJourneyDock
            activeChapter={activeChapter}
            selectedItem={selectedItem}
            nearbyItem={nearbyItem}
            activeInteraction={activeInteraction}
            collapsed={dockCollapsed}
            cameraFollow={cameraFollow}
            onToggleCollapsed={() => setDockCollapsed((v) => !v)}
            onSelectChapter={handleNavigateChapter}
            onSelectItem={handleSelectWorldItem}
            onTriggerInteraction={handleTriggerInteraction}
            onToggleFollow={() => setCameraFollow((v) => !v)}
            onWave={() => handleTriggerReaction('waving')}
            onOpenMap={() => {
              playSFX('ui-panel-open');
              setMapOpen(true);
            }}
            onOpenSettings={() => {
              playSFX('ui-panel-open');
              setSettingsOpen(true);
            }}
          />
        </>
      )}

      {viewMode === 'portfolio' && (
        <IllustratedFallbackPortfolio
          webglUnavailable={!webglAvailable}
          activeChapterAnchor={activeChapter}
          onReturnTo3D={
            webglAvailable
              ? () => {
                  playSFX('ui-nav');
                  setViewMode('3d');
                  setJourneyMode('exploring');
                  setQualityTier('high');
                }
              : undefined
          }
        />
      )}

      <JourneyMapModal
        open={mapOpen}
        activeChapter={activeChapter}
        visitedChapters={visitedChapters}
        onClose={() => {
          playSFX('ui-panel-close');
          setMapOpen(false);
        }}
        onTravelToChapter={(chapter) => {
          if (viewMode === 'portfolio' && webglAvailable) {
            setViewMode('3d');
          }
          handleNavigateChapter(chapter);
        }}
      />

      <SettingsModal
        open={settingsOpen}
        reducedMotion={reducedMotion}
        qualityTier={qualityTier}
        onToggleReducedMotion={() => setReducedMotion((v) => !v)}
        onSelectQuality={handleSelectQuality}
        onClose={() => {
          playSFX('ui-panel-close');
          setSettingsOpen(false);
        }}
      />
    </div>
  );
}
