import type { ChapterId } from '../data/portfolioData';

export type MusicTrackId =
  | 'intro'
  | 'overview'
  | 'workshop'
  | 'digital-city'
  | 'library'
  | 'experimental-island'
  | 'story-house'
  | 'connection-station';

export type AmbienceId =
  | 'overview'
  | 'workshop'
  | 'digital-city'
  | 'library'
  | 'experimental-island'
  | 'story-house'
  | 'connection-station';

export type FootstepSurface = 'grass' | 'stone' | 'wood' | 'indoor';

export type SfxId =
  // UI feedback
  | 'ui-hover'
  | 'ui-click'
  | 'ui-nav'
  | 'ui-panel-open'
  | 'ui-panel-close'
  | 'ui-toggle-on'
  | 'ui-toggle-off'
  | 'ui-map-select'
  | 'ui-external-link'
  | 'ui-slider'
  // Character foley & reactions
  | 'footstep-grass'
  | 'footstep-stone'
  | 'footstep-wood'
  | 'footstep-indoor'
  | 'character-jump'
  | 'character-land'
  | 'character-wave'
  | 'character-celebrate'
  | 'character-interact'
  | 'door-open'
  // Discovery & cinematic events
  | 'discover-project'
  | 'discover-certificate'
  | 'discover-experiment'
  | 'discover-story'
  | 'chapter-transition'
  | 'station-arrival'
  | 'journey-start';

export interface MusicTrackMeta {
  id: MusicTrackId;
  title: string;
  subtitle: string;
  bpm: number;
  crossfadeSec: number;
}

export const MUSIC_TRACK_META: Record<MusicTrackId, MusicTrackMeta> = {
  intro: {
    id: 'intro',
    title: 'Horizon Overture',
    subtitle: 'Cinematic Opening Theme',
    bpm: 82,
    crossfadeSec: 2.2,
  },
  overview: {
    id: 'overview',
    title: 'Sunlit Archipelago',
    subtitle: 'Explorer’s Meadow Theme',
    bpm: 86,
    crossfadeSec: 2.0,
  },
  workshop: {
    id: 'workshop',
    title: 'Clockwork Curiosity',
    subtitle: 'Invention Workshop Theme',
    bpm: 102,
    crossfadeSec: 1.8,
  },
  'digital-city': {
    id: 'digital-city',
    title: 'Terraces of Light',
    subtitle: 'Digital City Theme',
    bpm: 108,
    crossfadeSec: 1.8,
  },
  library: {
    id: 'library',
    title: 'Quiet Constellations',
    subtitle: 'Knowledge Library Theme',
    bpm: 70,
    crossfadeSec: 2.4,
  },
  'experimental-island': {
    id: 'experimental-island',
    title: 'Floating Hypothesis',
    subtitle: 'Experimental Island Theme',
    bpm: 78,
    crossfadeSec: 2.2,
  },
  'story-house': {
    id: 'story-house',
    title: 'Hearth & Notebook',
    subtitle: 'Story House Theme',
    bpm: 74,
    crossfadeSec: 2.2,
  },
  'connection-station': {
    id: 'connection-station',
    title: 'Lantern to the Sky',
    subtitle: 'Connection Station Theme',
    bpm: 80,
    crossfadeSec: 2.5,
  },
};

export const CHAPTER_TO_MUSIC: Record<ChapterId, MusicTrackId> = {
  overview: 'overview',
  workshop: 'workshop',
  'digital-city': 'digital-city',
  library: 'library',
  'experimental-island': 'experimental-island',
  'story-house': 'story-house',
  'connection-station': 'connection-station',
};

export const CHAPTER_TO_AMBIENCE: Record<ChapterId, AmbienceId> = {
  overview: 'overview',
  workshop: 'workshop',
  'digital-city': 'digital-city',
  library: 'library',
  'experimental-island': 'experimental-island',
  'story-house': 'story-house',
  'connection-station': 'connection-station',
};

/** Minimum cooldown in milliseconds between repeated triggers of the same SFX */
export const SFX_COOLDOWN_MS: Partial<Record<SfxId, number>> = {
  'ui-hover': 120,
  'ui-slider': 90,
  'ui-click': 55,
  'ui-nav': 75,
  'footstep-grass': 140,
  'footstep-stone': 140,
  'footstep-wood': 140,
  'footstep-indoor': 140,
  'character-jump': 260,
  'character-land': 220,
  'chapter-transition': 380,
};

/** SFX that softly duck background music for a clean cinematic spotlight */
export const SFX_DUCK_PROFILE: Partial<
  Record<SfxId, { depth: number; holdMs: number; releaseMs: number }>
> = {
  'discover-project': { depth: 0.68, holdMs: 420, releaseMs: 950 },
  'discover-certificate': { depth: 0.65, holdMs: 460, releaseMs: 1050 },
  'discover-experiment': { depth: 0.66, holdMs: 440, releaseMs: 950 },
  'discover-story': { depth: 0.72, holdMs: 360, releaseMs: 850 },
  'chapter-transition': { depth: 0.64, holdMs: 380, releaseMs: 1100 },
  'station-arrival': { depth: 0.62, holdMs: 520, releaseMs: 1200 },
  'journey-start': { depth: 0.75, holdMs: 480, releaseMs: 1200 },
};

export const MAX_CONCURRENT_SFX = 10;

/**
 * Pure spatial surface classifier for synchronized character footsteps & landings.
 * Matches the actual 3D world geometry (timber bridge, porches, stone plazas, library floor, meadow grass).
 */
export function detectSurfaceAt(x: number, z: number): FootstepSurface {
  // Timber footbridge connecting main island to Experimental Island
  if (x >= 13 && x <= 25.5 && Math.abs(z - 4.2) < 2.6) {
    return 'wood';
  }
  // Workshop timber porch deck
  if (x >= -29.5 && x <= -18.5 && z >= -3.5 && z <= 3.5) {
    return 'wood';
  }
  // Story House wooden cottage porch & garden steps
  if (Math.hypot(x - 19.2, z - 22.8) < 4.6) {
    return 'wood';
  }
  // Connection Station wooden sky-dock pier
  if (Math.abs(x) < 4.5 && z <= -32 && z >= -46) {
    return 'wood';
  }
  // Knowledge Library marble rotunda terrace / indoor stone hall
  if (Math.hypot(x - 18, z + 22) < 11.2) {
    return 'indoor';
  }
  // Cobblestone plazas: Workshop courtyard, Digital City terrace, Connection Station promontory
  if (
    Math.hypot(x + 24, z - 8) < 11.5 ||
    Math.hypot(x + 18, z + 22) < 12.2 ||
    Math.hypot(x, z + 38) < 9.5
  ) {
    return 'stone';
  }
  // Stepping stone garden path heading north from Explorer's Meadow
  if (Math.abs(x) < 2.4 && z >= -14 && z <= 23) {
    return 'stone';
  }
  return 'grass';
}
