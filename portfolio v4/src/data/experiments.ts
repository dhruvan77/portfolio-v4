import type { Vec3Tuple } from './profile';

export type ExperimentCategory =
  | 'Technical Exploration'
  | 'Prototype'
  | 'Research Direction'
  | 'Future Concept';

export type ExperimentMaturity = 'Active Exploration' | 'Early Prototype' | 'Concept Stage';

export interface ExperimentItem {
  id: string;
  title: string;
  category: ExperimentCategory;
  maturity: ExperimentMaturity;
  summary: string;
  focusAreas: string[];
  image?: string;
  worldPosition?: Vec3Tuple;
}

export type Experiment = ExperimentItem;

export const EXPERIMENT_POD_SLOTS: Vec3Tuple[] = [
  { x: 29.0, y: 1.5, z: 0.0 },
  { x: 35.0, y: 2.2, z: 1.5 },
  { x: 32.0, y: 2.8, z: 7.2 },
  { x: 36.2, y: 1.4, z: -4.2 },
  { x: 28.4, y: 1.6, z: 6.4 },
  { x: 35.8, y: 1.8, z: 6.0 },
];

/**
 * Technical explorations and design concepts, kept separate from the projects. Add `image`
 * (a path inside public/) to show a picture with an item.
 */
export const EXPERIMENTS: ExperimentItem[] = [
  {
    id: 'exp-model-routing',
    title: 'Complexity-aware model routing',
    category: 'Technical Exploration',
    maturity: 'Early Prototype',
    summary:
      'Can a light, explainable classifier decide how much model a request needs? Explored as a team in the Green AI hackathon prototype.',
    focusAreas: ['Model efficiency', 'Task classification'],
  },
  {
    id: 'exp-manager-agent',
    title: 'Manager-routed agent discussions',
    category: 'Technical Exploration',
    maturity: 'Early Prototype',
    summary:
      'Letting one agent choose who speaks next over a shared transcript, so specialist roles challenge each other and then converge. Built into Room in the Box.',
    focusAreas: ['Multi-agent orchestration', 'Shared context'],
  },
  {
    id: 'exp-deterministic-ai',
    title: 'Models explain, code calculates',
    category: 'Technical Exploration',
    maturity: 'Early Prototype',
    summary:
      'A design rule from FinWise AI: the language model picks tools and explains results, while deterministic services produce every number.',
    focusAreas: ['Tool calling', 'Auditable output'],
  },
  {
    id: 'exp-companion-room',
    title: 'AI Companion Room',
    category: 'Future Concept',
    maturity: 'Concept Stage',
    summary:
      'A Google Stitch interface design for talking with four AI companions seated around a sunlit table. A design concept only; nothing has been built.',
    focusAreas: ['Conversational UX', 'Interface design'],
    image: 'content/island/ai-companion-room.webp',
  },
];

export interface AllocatedExperimentPod {
  experiment: ExperimentItem;
  worldPosition: Vec3Tuple;
}

export function getExperimentPodAllocations(
  list: ExperimentItem[] = EXPERIMENTS,
  maxPods = EXPERIMENT_POD_SLOTS.length
): AllocatedExperimentPod[] {
  return list.slice(0, maxPods).map((experiment, idx) => ({
    experiment,
    worldPosition: experiment.worldPosition ?? EXPERIMENT_POD_SLOTS[idx % EXPERIMENT_POD_SLOTS.length],
  }));
}

export function filterExperiments(
  list: ExperimentItem[],
  category: 'All' | ExperimentCategory = 'All'
): ExperimentItem[] {
  if (category === 'All') return list;
  return list.filter((e) => e.category === category);
}
