import type { CharacterAnimState, CharacterExpression } from '../animations/characterStateMachine';
import type { SfxId } from '../audio/audioConfig';

export type WorldInteractionType =
  | 'project'
  | 'exhibit'
  | 'door'
  | 'sign'
  | 'building'
  | 'landmark'
  | 'companion';

export type WorldInteractionAction =
  | { kind: 'open-item'; itemKind: 'project' | 'building' | 'certification' | 'experiment' | 'story' | 'contact' | 'projects-gallery' | 'certificates-gallery'; itemId: string }
  | { kind: 'open-door'; target: 'story-house' | 'library-rotunda'; itemKind: 'story' | 'certificates-gallery'; itemId: string }
  | { kind: 'show-note'; title: string; subtitle: string; body: string; ctaLabel?: string; ctaChapterId?: string };

export interface WorldInteraction {
  id: string;
  type: WorldInteractionType;
  label: string;
  promptText: string;
  range: number;
  priority: number;
  x: number;
  z: number;
  animation: CharacterAnimState;
  expression: CharacterExpression;
  sfx: SfxId;
  action: WorldInteractionAction;
}

export interface ActiveInteractionPrompt {
  id: string;
  type: WorldInteractionType;
  label: string;
  promptText: string;
  distance: number;
}

export interface WorldInfoNote {
  id: string;
  title: string;
  subtitle: string;
  body: string;
  ctaLabel?: string;
  ctaChapterId?: string;
}

export interface HitboxSummary {
  kind:
    | 'chapter'
    | 'project'
    | 'building'
    | 'certification'
    | 'experiment'
    | 'story'
    | 'contact'
    | 'projects-gallery'
    | 'certificates-gallery';
  id: string;
  label: string;
  x: number;
  z: number;
}

/**
 * Selects the single highest-priority closest world interaction within range.
 * Guarantees only one prompt is active at a time and prevents multi-triggering.
 */
export function findBestInteraction(
  charX: number,
  charZ: number,
  interactions: readonly WorldInteraction[]
): { interaction: WorldInteraction; distance: number } | null {
  let best: WorldInteraction | null = null;
  let bestDist = Infinity;
  let bestScore = Infinity;

  for (let i = 0; i < interactions.length; i++) {
    const it = interactions[i];
    const d = Math.hypot(charX - it.x, charZ - it.z);
    if (d > it.range) continue;

    // Normalized distance penalized slightly by lower priority so close signs/doors beat wide landmarks
    const score = d / Math.max(1, it.range) - it.priority * 0.08;
    if (score < bestScore) {
      bestScore = score;
      bestDist = d;
      best = it;
    }
  }

  return best ? { interaction: best, distance: bestDist } : null;
}

/**
 * Builds the complete reusable registry of world interactions from scene hitboxes
 * plus handcrafted environmental props (signs, doors, hearth, companion cat).
 */
export function buildSceneInteractions(hitboxes: readonly HitboxSummary[]): WorldInteraction[] {
  const list: WorldInteraction[] = [];

  for (const hb of hitboxes) {
    if (hb.kind === 'chapter') continue;

    if (hb.kind === 'project') {
      list.push({
        id: `ix-project-${hb.id}`,
        type: 'project',
        label: hb.label,
        promptText: 'View Project',
        range: 4.5,
        priority: 3,
        x: hb.x,
        z: hb.z,
        animation: 'discovering',
        expression: 'excited',
        sfx: 'discover-project',
        action: { kind: 'open-item', itemKind: 'project', itemId: hb.id },
      });
    } else if (hb.kind === 'projects-gallery') {
      list.push({
        id: `ix-projects-gallery`,
        type: 'exhibit',
        label: hb.label,
        promptText: 'Browse All Projects',
        range: 6.4,
        priority: 2,
        x: hb.x,
        z: hb.z,
        animation: 'interacting',
        expression: 'curious',
        sfx: 'character-interact',
        action: { kind: 'open-item', itemKind: 'projects-gallery', itemId: hb.id },
      });
    } else if (hb.kind === 'building') {
      list.push({
        id: `ix-building-${hb.id}`,
        type: 'building',
        label: hb.label,
        promptText: 'Inspect District',
        range: 5.4,
        priority: 2,
        x: hb.x,
        z: hb.z,
        animation: 'discovering',
        expression: 'curious',
        sfx: 'character-interact',
        action: { kind: 'open-item', itemKind: 'building', itemId: hb.id },
      });
    } else if (hb.kind === 'certification') {
      list.push({
        id: `ix-cert-${hb.id}`,
        type: 'exhibit',
        label: hb.label,
        promptText: 'Inspect Certificate',
        range: 3.8,
        priority: 3,
        x: hb.x,
        z: hb.z,
        animation: 'discovering',
        expression: 'happy',
        sfx: 'discover-certificate',
        action: { kind: 'open-item', itemKind: 'certification', itemId: hb.id },
      });
    } else if (hb.kind === 'certificates-gallery') {
      list.push({
        id: `ix-cert-gallery`,
        type: 'sign',
        label: hb.label,
        promptText: 'Explore Library Archive',
        range: 4.4,
        priority: 3,
        x: hb.x,
        z: hb.z,
        animation: 'interacting',
        expression: 'curious',
        sfx: 'discover-certificate',
        action: { kind: 'open-item', itemKind: 'certificates-gallery', itemId: hb.id },
      });
    } else if (hb.kind === 'experiment') {
      list.push({
        id: `ix-exp-${hb.id}`,
        type: 'exhibit',
        label: hb.label,
        promptText: 'Inspect Experiment',
        range: 4.2,
        priority: 3,
        x: hb.x,
        z: hb.z,
        animation: 'discovering',
        expression: 'excited',
        sfx: 'discover-experiment',
        action: { kind: 'open-item', itemKind: 'experiment', itemId: hb.id },
      });
    } else if (hb.kind === 'story' && hb.label !== 'The Story House') {
      list.push({
        id: `ix-story-${hb.id}`,
        type: 'landmark',
        label: hb.label,
        promptText: 'Read Story Lantern',
        range: 3.4,
        priority: 3,
        x: hb.x,
        z: hb.z,
        animation: 'interacting',
        expression: 'happy',
        sfx: 'discover-story',
        action: { kind: 'open-item', itemKind: 'story', itemId: hb.id },
      });
    } else if (hb.kind === 'contact' && hb.id === 'connection-hub' && hb.label === 'Contact Dhruvan S S') {
      list.push({
        id: `ix-contact-sign`,
        type: 'sign',
        label: 'Contact Station',
        promptText: 'Open Contact Hub',
        range: 4.6,
        priority: 3,
        x: hb.x,
        z: hb.z,
        animation: 'waving',
        expression: 'happy',
        sfx: 'character-wave',
        action: { kind: 'open-item', itemKind: 'contact', itemId: 'connection-hub' },
      });
    }
  }

  // Handcrafted Environmental Props: Signs, Doors, Meadow Hearth & Companion Cat
  list.push(
    {
      id: 'ix-meadow-signpost',
      type: 'sign',
      label: 'Archipelago Trail Signpost',
      promptText: 'Read Trail Sign',
      range: 3.4,
      priority: 4,
      x: -5.2,
      z: 17.4,
      animation: 'interacting',
      expression: 'curious',
      sfx: 'character-interact',
      action: {
        kind: 'show-note',
        title: 'Archipelago Trail Signpost',
        subtitle: "Explorer's Meadow Crossroads",
        body: 'West leads to the Invention Workshop (Projects) and Digital City (Skills). North leads to the Knowledge Library and Connection Station Airship Dock. East leads through the About Arch to the Story House and Suspension Bridge to Lab Island.',
        ctaLabel: 'Visit Workshop',
        ctaChapterId: 'workshop',
      },
    },
    {
      id: 'ix-meadow-hearth',
      type: 'landmark',
      label: 'Stone Compass Hearth',
      promptText: 'Inspect Hearth',
      range: 3.1,
      priority: 3,
      x: 3.2,
      z: 19.8,
      animation: 'discovering',
      expression: 'happy',
      sfx: 'discover-story',
      action: {
        kind: 'show-note',
        title: 'Stone Compass Hearth',
        subtitle: 'Warm Starting Camp',
        body: "A sunlit crystal beacon marking the start of Dhruvan S S's interactive journey. Walk freely with WASD, hold Shift to sprint, press Space to jump, or click anywhere on the island to explore.",
      },
    },
    {
      id: 'ix-city-skills-sign',
      type: 'sign',
      label: 'Skills Noticeboard',
      promptText: 'Read Skills Board',
      range: 4.2,
      priority: 4,
      x: -17.5,
      z: -15.6,
      animation: 'interacting',
      expression: 'curious',
      sfx: 'character-interact',
      action: { kind: 'open-item', itemKind: 'building', itemId: 'programming-tower' },
    },
    {
      id: 'ix-lab-sign',
      type: 'sign',
      label: 'Lab Island Trail Sign',
      promptText: 'Read Lab Sign',
      range: 3.6,
      priority: 4,
      x: 26.4,
      z: 7.2,
      animation: 'interacting',
      expression: 'curious',
      sfx: 'discover-experiment',
      action: {
        kind: 'show-note',
        title: 'Experimental Island',
        subtitle: 'Research & Prototypes',
        body: 'Welcome across the lantern suspension bridge! Approach any levitating prototype pod around the observatory deck to inspect AI agent experiments, voice systems, and developer tools.',
      },
    },
    {
      id: 'ix-story-house-door',
      type: 'door',
      label: 'Story House Front Door',
      promptText: 'Open Story House',
      range: 3.6,
      priority: 5,
      x: 19.3,
      z: 24.4,
      animation: 'interacting',
      expression: 'happy',
      sfx: 'door-open',
      action: {
        kind: 'open-door',
        target: 'story-house',
        itemKind: 'story',
        itemId: 'room-identity',
      },
    },
    {
      id: 'ix-story-cat',
      type: 'companion',
      label: 'Sleeping Ginger Cat',
      promptText: 'Pet Ginger Cat',
      range: 2.8,
      priority: 5,
      x: 19.95,
      z: 25.15,
      animation: 'interacting',
      expression: 'happy',
      sfx: 'discover-story',
      action: {
        kind: 'show-note',
        title: 'Porch Ginger Cat',
        subtitle: 'Purring in the Sunlight',
        body: 'The cottage cat stretches lazily on the warm wooden porch steps and lets out a contented purr. Every great engineering story needs a cozy pause.',
      },
    },
    {
      id: 'ix-library-door',
      type: 'door',
      label: 'Knowledge Rotunda Entrance',
      promptText: 'Enter Knowledge Hall',
      range: 3.9,
      priority: 4,
      x: 18.0,
      z: -17.4,
      animation: 'interacting',
      expression: 'curious',
      sfx: 'discover-certificate',
      action: {
        kind: 'open-door',
        target: 'library-rotunda',
        itemKind: 'certificates-gallery',
        itemId: 'all-certificates',
      },
    }
  );

  return list;
}
