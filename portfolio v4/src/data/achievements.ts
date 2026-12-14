import content from './generated/content.json';

/** Hackathons, presentations and awards, from public/content/achievements.json. */
export interface AchievementItem {
  title: string;
  kind: string;
  description?: string;
  date?: string;
  projectId?: string;
  url?: string;
}

export const ACHIEVEMENTS = content.achievements as AchievementItem[];
