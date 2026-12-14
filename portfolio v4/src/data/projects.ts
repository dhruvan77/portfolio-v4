import content from './generated/content.json';
import { assetUrl } from './assets';
import type { Vec3Tuple } from './profile';

export type ProjectStatus = 'completed' | 'in-progress' | 'prototype' | 'concept';

export interface MediaItem {
  src: string;
  caption: string;
}

export interface ProjectItem {
  /** Folder name under public/content/projects/ */
  id: string;
  title: string;
  subtitle: string;
  description: string;
  problem: string;
  category: string;
  status: ProjectStatus;
  statusLabel: string;
  role: string;
  /** Honest scope or limitation note shown with the project */
  note: string;
  features: string[];
  technologies: string[];
  links: { live?: string; github?: string; video?: string };
  screenshots: MediaItem[];
  diagrams: MediaItem[];
  featured: boolean;
  order: number;
  /** Which hand-built 3D exhibit to show. Omit for the generic orb. */
  exhibitStyle?: string;
  worldPosition?: Vec3Tuple;
  cameraOffset?: Vec3Tuple;
}

export type Project = ProjectItem;

/**
 * Default 3D pedestal coordinates inside Chapter 01 — The Invention Workshop.
 * When new featured projects are added without explicit coordinates, they automatically
 * slot into these balanced courtyard pedestals (up to 5 featured pedestals in 3D, with
 * all additional projects automatically accessible in the Projects Showcase Gallery).
 */
export const WORKSHOP_PEDESTAL_SLOTS: Array<{ worldPosition: Vec3Tuple; cameraOffset: Vec3Tuple }> = [
  { worldPosition: { x: -30.5, y: 0, z: 5.5 }, cameraOffset: { x: 5.8, y: 4.4, z: 6.4 } },
  { worldPosition: { x: -24.0, y: 0, z: 2.2 }, cameraOffset: { x: 4.8, y: 4.6, z: 6.8 } },
  { worldPosition: { x: -17.5, y: 0, z: 5.5 }, cameraOffset: { x: 5.4, y: 4.2, z: 6.5 } },
  { worldPosition: { x: -28.0, y: 0, z: 12.2 }, cameraOffset: { x: 5.6, y: 4.5, z: 6.2 } },
  { worldPosition: { x: -20.0, y: 0, z: 12.2 }, cameraOffset: { x: 5.2, y: 4.2, z: 6.2 } },
];

/**
 * All projects, built from public/content/projects/<slug>/.
 * To add one, create a folder there (see CONTENT_GUIDE.md). Do not edit this list by hand.
 */
export const PROJECTS: ProjectItem[] = (content.projects as unknown as ProjectItem[]).map((p) => ({
  ...p,
  screenshots: p.screenshots.map((m) => ({ ...m, src: assetUrl(m.src) })),
  diagrams: p.diagrams.map((m) => ({ ...m, src: assetUrl(m.src) })),
}));

export interface AllocatedWorkshopExhibit {
  project: ProjectItem;
  worldPosition: Vec3Tuple;
  cameraOffset: Vec3Tuple;
}

/**
 * Returns projects ordered by featured priority first, then ascending numeric `order`, then title.
 */
export function getSortedProjects(list: ProjectItem[] = PROJECTS): ProjectItem[] {
  return [...list].sort((a, b) => {
    if (a.featured !== b.featured) return a.featured ? -1 : 1;
    if (a.order !== b.order) return a.order - b.order;
    return a.title.localeCompare(b.title);
  });
}

/**
 * Dynamically allocates up to `maxSlots` featured projects onto the 3D Workshop courtyard pedestals
 * without overcrowding the 3D scene. Any additional projects remain available in the scalable UI gallery.
 */
export function getWorkshopExhibitAllocations(
  list: ProjectItem[] = PROJECTS,
  maxSlots = WORKSHOP_PEDESTAL_SLOTS.length
): AllocatedWorkshopExhibit[] {
  const sorted = getSortedProjects(list).slice(0, maxSlots);
  return sorted.map((project, idx) => {
    const fallbackSlot = WORKSHOP_PEDESTAL_SLOTS[idx % WORKSHOP_PEDESTAL_SLOTS.length];
    return {
      project,
      worldPosition: project.worldPosition ?? fallbackSlot.worldPosition,
      cameraOffset: project.cameraOffset ?? fallbackSlot.cameraOffset,
    };
  });
}

/**
 * Extracts unique project categories dynamically from the data list.
 */
export function getProjectCategories(list: ProjectItem[] = PROJECTS): string[] {
  const seen = new Set<string>();
  for (const p of list) {
    if (p.category) seen.add(p.category);
  }
  return Array.from(seen);
}

/**
 * Pure filter helper powering ProjectGallery search, category, and status tabs.
 */
export function filterProjects(
  list: ProjectItem[],
  options: {
    category?: string;
    status?: 'all' | ProjectStatus;
    query?: string;
  }
): ProjectItem[] {
  const q = (options.query ?? '').trim().toLowerCase();
  return getSortedProjects(list).filter((p) => {
    if (options.category && options.category !== 'All' && p.category !== options.category) {
      return false;
    }
    if (options.status && options.status !== 'all' && p.status !== options.status) {
      return false;
    }
    if (q) {
      const hay = `${p.title} ${p.subtitle} ${p.description} ${p.problem} ${p.category} ${p.technologies.join(' ')} ${p.statusLabel}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}
