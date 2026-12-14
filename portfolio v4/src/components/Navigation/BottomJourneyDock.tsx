import {
  ChevronDown,
  ChevronUp,
  Compass,
  Hand,
  LayoutGrid,
  Map,
  Settings,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  CERTIFICATIONS,
  CHAPTERS,
  CITY_BUILDINGS,
  EXPERIMENTS,
  PROJECTS,
  STORY_ROOMS,
  getSortedProjects,
  type ChapterId,
} from '../../data/portfolioData';
import type { SelectedWorldItem } from '../World/JourneyCanvas';
import type { ActiveInteractionPrompt } from '../../interactions/worldInteractions';
import { useAudio } from '../../audio/hooks/useAudio';

interface BottomJourneyDockProps {
  activeChapter: ChapterId;
  selectedItem: SelectedWorldItem | null;
  nearbyItem: SelectedWorldItem | null;
  activeInteraction: ActiveInteractionPrompt | null;
  collapsed: boolean;
  cameraFollow: boolean;
  onToggleCollapsed: () => void;
  onSelectChapter: (chapter: ChapterId) => void;
  onSelectItem: (item: SelectedWorldItem) => void;
  onTriggerInteraction: () => void;
  onToggleFollow: () => void;
  onWave: () => void;
  onOpenMap: () => void;
  onOpenSettings: () => void;
}

export function BottomJourneyDock({
  activeChapter,
  selectedItem,
  nearbyItem,
  activeInteraction,
  collapsed,
  cameraFollow,
  onToggleCollapsed,
  onSelectChapter,
  onSelectItem,
  onTriggerInteraction,
  onToggleFollow,
  onWave,
  onOpenMap,
  onOpenSettings,
}: BottomJourneyDockProps) {
  const { isUnlocked, settings, toggleMute, playSFX } = useAudio();
  const soundActive = isUnlocked && !settings.muted;

  const chapterExhibits: Array<{
    label: string;
    item: SelectedWorldItem;
    isGallery?: boolean;
  }> = (() => {
    switch (activeChapter) {
      case 'workshop':
        return [
          {
            label: `All Projects (${PROJECTS.length})`,
            item: { kind: 'projects-gallery', id: 'all-projects', label: 'All Projects' },
            isGallery: true,
          },
          ...getSortedProjects(PROJECTS)
            .slice(0, 5)
            .map((p) => ({
              label: p.title,
              item: { kind: 'project' as const, id: p.id, label: p.title },
            })),
        ];
      case 'digital-city':
        return CITY_BUILDINGS.map((b) => ({
          label: b.title,
          item: { kind: 'building' as const, id: b.id, label: b.title },
        }));
      case 'library':
        return [
          {
            label: 'All certificates',
            item: {
              kind: 'certificates-gallery',
              id: 'all-certificates',
              label: 'All Certifications',
            },
            isGallery: true,
          },
          // Programmes and current study only; the gallery holds every course
          ...CERTIFICATIONS.filter((c) => c.type === 'program' || c.status === 'in-progress')
            .slice(0, 4)
            .map((c) => ({
              label: c.status === 'completed' ? c.shortTitle : `${c.shortTitle} (learning)`,
              item: { kind: 'certification' as const, id: c.id, label: c.title },
            })),
        ];
      case 'experimental-island':
        return EXPERIMENTS.map((e) => ({
          label: e.title,
          item: { kind: 'experiment' as const, id: e.id, label: e.title },
        }));
      case 'story-house':
        return STORY_ROOMS.map((r) => ({
          label: r.title.split(' — ')[0],
          item: { kind: 'story' as const, id: r.id, label: r.title },
        }));
      case 'connection-station':
        return [
          {
            label: 'Contact & Links',
            item: { kind: 'contact', id: 'connection-hub', label: 'Connection Station' },
          },
        ];
      default:
        return [];
    }
  })();

  return (
    <div className="fixed bottom-3 left-1/2 -translate-x-1/2 z-20 w-[min(900px,96vw)] flex flex-col items-center gap-1.5 pointer-events-none">
      {activeInteraction && !selectedItem ? (
        <button
          type="button"
          data-testid="world-interaction-prompt"
          onClick={onTriggerInteraction}
          onMouseEnter={() => playSFX('ui-hover')}
          className="pointer-events-auto inline-flex items-center gap-2 px-3.5 py-1.5 text-xs font-semibold text-[#141C27] bg-[#F2BE63] hover:bg-[#F7CE82] active:scale-[0.98] rounded-lg shadow-lg border border-[#FFF5DF]/40 transition-all cursor-pointer"
        >
          <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded bg-[#141C27]/16">
            E
          </span>
          <span>{activeInteraction.promptText}</span>
          <span className="hidden sm:inline text-[#141C27]/70 font-medium">
            · {activeInteraction.label}
          </span>
        </button>
      ) : nearbyItem && !selectedItem ? (
        <button
          type="button"
          data-testid="world-interaction-prompt"
          onClick={() => onSelectItem(nearbyItem)}
          onMouseEnter={() => playSFX('ui-hover')}
          className="pointer-events-auto inline-flex items-center gap-2 px-3.5 py-1.5 text-xs font-semibold text-[#141C27] bg-[#F2BE63] hover:bg-[#F7CE82] active:scale-[0.98] rounded-lg shadow-lg transition-all cursor-pointer"
        >
          <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded bg-[#141C27]/15">
            E
          </span>
          <span>Inspect {nearbyItem.label ?? 'Exhibit'}</span>
        </button>
      ) : null}

      {!collapsed && chapterExhibits.length > 0 && (
        <div className="pointer-events-auto max-w-full bg-[#121A24]/90 border border-white/12 rounded-xl px-2 py-1 flex items-center gap-1 overflow-x-auto journey-scroll shadow-md">
          {chapterExhibits.map((ex) => {
            const isSelected =
              selectedItem?.kind === ex.item.kind && selectedItem?.id === ex.item.id;
            return (
              <button
                key={`${ex.item.kind}-${ex.item.id}`}
                type="button"
                onClick={() => onSelectItem(ex.item)}
                onMouseEnter={() => playSFX('ui-hover')}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isSelected
                    ? 'bg-[#F2BE63] text-[#141C27] font-semibold'
                    : ex.isGallery
                      ? 'text-[#F7CE82] bg-white/8 hover:bg-white/15 font-semibold'
                      : 'text-[#FAF6EE]/82 hover:text-[#FAF6EE] hover:bg-white/10'
                }`}
              >
                {ex.isGallery && <LayoutGrid className="w-3 h-3" aria-hidden="true" />}
                <span>{ex.label}</span>
              </button>
            );
          })}
        </div>
      )}

      {collapsed ? (
        <button
          type="button"
          onClick={() => {
            playSFX('ui-click');
            onToggleCollapsed();
          }}
          aria-label="Show navigation dock"
          className="pointer-events-auto inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-[#FAF6EE] bg-[#121A24]/92 hover:bg-[#121A24] border border-white/14 rounded-xl shadow-md transition-colors cursor-pointer"
        >
          <ChevronUp className="w-3.5 h-3.5 text-[#F2BE63]" />
          <span>Chapters</span>
        </button>
      ) : (
        <div className="pointer-events-auto w-full bg-[#121A24]/92 border border-white/14 rounded-xl shadow-xl px-2 py-1.5 flex items-center justify-between gap-2">
          <div
            className="flex items-center gap-0.5 overflow-x-auto journey-scroll min-w-0 flex-1 pr-2"
            role="tablist"
            aria-label="World chapters"
          >
            {CHAPTERS.map((ch) => {
              const isActive = activeChapter === ch.id;
              return (
                <button
                  key={ch.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => onSelectChapter(ch.id)}
                  onMouseEnter={() => playSFX('ui-hover')}
                  className={`px-2.5 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#F2BE63] ${
                    isActive
                      ? 'bg-[#F2BE63] text-[#141C27] font-semibold shadow-sm'
                      : 'text-[#FAF6EE]/82 hover:text-[#FAF6EE] hover:bg-white/10'
                  }`}
                >
                  <span className="font-mono text-[10px] tabular-nums opacity-70 mr-1">
                    {ch.chapterNumber}
                  </span>
                  {ch.shortLabel}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-0.5 shrink-0 pl-1.5 border-l border-white/12">
            <button
              type="button"
              onClick={onOpenMap}
              aria-label="Open Journey Map"
              title="Journey Map (M)"
              className="hidden sm:flex w-8 h-8 items-center justify-center rounded-md text-[#FAF6EE]/78 hover:text-[#FAF6EE] hover:bg-white/10 transition-colors cursor-pointer"
            >
              <Map className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => {
                playSFX('ui-click');
                onToggleFollow();
              }}
              aria-label={cameraFollow ? 'Switch to free camera orbit' : 'Follow explorer character'}
              title={cameraFollow ? 'Following Explorer' : 'Follow Explorer'}
              className={`hidden sm:flex w-8 h-8 items-center justify-center rounded-md transition-colors cursor-pointer ${
                cameraFollow
                  ? 'bg-[#F2BE63]/20 text-[#F2BE63]'
                  : 'text-[#FAF6EE]/78 hover:text-[#FAF6EE] hover:bg-white/10'
              }`}
            >
              <Compass className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={onWave}
              aria-label="Trigger explorer wave reaction"
              title="Wave"
              className="hidden sm:flex w-8 h-8 items-center justify-center rounded-md text-[#FAF6EE]/78 hover:text-[#FAF6EE] hover:bg-white/10 transition-colors cursor-pointer"
            >
              <Hand className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              data-testid="dock-sound-toggle"
              onClick={toggleMute}
              aria-label={soundActive ? 'Mute audio' : 'Enable sound'}
              aria-pressed={soundActive}
              title={soundActive ? 'Sound On — Click to Mute' : 'Sound Off — Click to Enable'}
              className={`w-8 h-8 flex items-center justify-center rounded-md transition-colors cursor-pointer ${
                soundActive
                  ? 'bg-[#F2BE63]/20 text-[#F2BE63] hover:bg-[#F2BE63]/28'
                  : 'text-[#FAF6EE]/78 hover:text-[#FAF6EE] hover:bg-white/10'
              }`}
            >
              {soundActive ? (
                <Volume2 className="w-3.5 h-3.5" />
              ) : (
                <VolumeX className="w-3.5 h-3.5" />
              )}
            </button>
            <button
              type="button"
              onClick={onOpenSettings}
              aria-label="Open visual and audio settings"
              title="Audio & Visual Settings"
              className="w-8 h-8 flex items-center justify-center rounded-md text-[#FAF6EE]/78 hover:text-[#FAF6EE] hover:bg-white/10 transition-colors cursor-pointer"
            >
              <Settings className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => {
                playSFX('ui-click');
                onToggleCollapsed();
              }}
              aria-label="Hide navigation dock"
              title="Minimize (H)"
              className="w-8 h-8 flex items-center justify-center rounded-md text-[#FAF6EE]/68 hover:text-[#FAF6EE] hover:bg-white/10 transition-colors cursor-pointer"
            >
              <ChevronDown className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {!collapsed && (
        <p className="hidden md:block text-[10px] font-mono tracking-wide text-[#FAF6EE] bg-[#121A24]/70 rounded-md px-2 py-0.5">
          WASD Move · Space Jump · Shift Sprint · E Interact · Drag Orbit · Click Ground or Landmarks
        </p>
      )}
    </div>
  );
}
