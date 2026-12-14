import type { Vec3Tuple } from './profile';

export type SkillLevel = 'Working experience' | 'Project experience' | 'Familiar';

export interface Skill {
  name: string;
  level: SkillLevel;
  learning?: boolean;
}

const working = (...names: string[]): Skill[] => names.map((name) => ({ name, level: 'Working experience' }));
const project = (...names: string[]): Skill[] => names.map((name) => ({ name, level: 'Project experience' }));
const familiar = (...names: string[]): Skill[] => names.map((name) => ({ name, level: 'Familiar' }));

export interface CityBuilding {
  id: string;
  title: string;
  districtRole: string;
  summary: string;
  skills: Skill[];
  /** Skill names, derived from `skills` (used by the 3D world) */
  areas: string[];
  accentHex: string;
  badgeCode: string;
  worldPosition: Vec3Tuple;
  cameraOffset: Vec3Tuple;
}

export type SkillCategory = CityBuilding;

/**
 * Technical skills, grouped by the four Digital City buildings. Edit the lists below; the 3D
 * noticeboard and every skills panel update from them. Levels replace percentage bars.
 */
const BUILDINGS: Array<Omit<CityBuilding, 'areas'>> = [
  {
    id: 'programming-tower',
    title: 'Programming Tower',
    districtRole: 'Languages & Frontend',
    summary:
      'The languages and interface tools behind the web projects.',
    skills: [
      ...working('Python', 'JavaScript', 'TypeScript', 'React', 'HTML & CSS', 'Tailwind CSS', 'Responsive UI'),
      ...project('Next.js', 'Zustand', 'GSAP & Motion', 'React Hook Form & Zod'),
      ...familiar('Vite'),
    ],
    accentHex: '#2C6E91',
    badgeCode: 'PY',
    worldPosition: { x: -23.5, y: 0, z: -25.5 },
    cameraOffset: { x: 7, y: 7, z: 8.5 },
  },
  {
    id: 'ai-research-centre',
    title: 'AI Research Centre',
    districtRole: 'LLM & Multi-Agent Engineering',
    summary:
      'Building applications on language models: routing agents, calling tools and validating what comes back.',
    skills: [
      ...working('LLM API integration', 'Prompt engineering', 'AI application development', 'Groq API'),
      ...project('Multi-agent workflows', 'Tool calling', 'Schema-validated output'),
      ...familiar('Model routing', 'Forecasting & anomaly detection'),
    ],
    accentHex: '#C67D3B',
    badgeCode: 'AI',
    worldPosition: { x: -13.5, y: 0, z: -26.0 },
    cameraOffset: { x: 7, y: 6.5, z: 8.5 },
  },
  {
    id: 'software-dev-studio',
    title: 'Software Development Studio',
    districtRole: 'Backend & Delivery',
    summary:
      'APIs, real-time delivery and the workflow that gets a project running online.',
    skills: [
      ...working('FastAPI', 'REST APIs', 'Server-Sent Events', 'Pydantic & HTTPX', 'Git & GitHub'),
      ...project('Node.js & Express', 'Background scheduling', 'Service Workers & Web Push', 'Pytest', 'Vercel'),
    ],
    accentHex: '#2F8F77',
    badgeCode: 'API',
    worldPosition: { x: -23.0, y: 0, z: -17.5 },
    cameraOffset: { x: 7, y: 6, z: 8.5 },
  },
  {
    id: 'cybersecurity-centre',
    title: 'Data & Security Centre',
    districtRole: 'Databases, Auth & Security Study',
    summary:
      'Storing data safely and signing users in, alongside ongoing cybersecurity study.',
    skills: [
      ...project('PostgreSQL', 'SQLAlchemy', 'Drizzle ORM', 'Supabase', 'Firebase Authentication'),
      ...familiar('SQLite', 'JWT validation', 'Google Cloud SQL'),
      { name: 'Cybersecurity', level: 'Familiar', learning: true },
    ],
    accentHex: '#6F5A8E',
    badgeCode: 'DB',
    worldPosition: { x: -13.5, y: 0, z: -18.0 },
    cameraOffset: { x: 7, y: 6, z: 8.5 },
  },
];

export const CITY_BUILDINGS: CityBuilding[] = BUILDINGS.map((b) => ({
  ...b,
  areas: b.skills.map((s) => s.name),
}));

export const SKILL_CATEGORIES = CITY_BUILDINGS;

export interface NoticeboardTile {
  code: string;
  label: string;
  bg: string;
  fg: string;
}

function makeShortCode(skillName: string): string {
  const clean = skillName.trim();
  const known: Record<string, string> = {
    Python: 'PY',
    JavaScript: 'JS',
    TypeScript: 'TS',
    'LLM API integration': 'LLM',
    'Prompt engineering': 'PRM',
    FastAPI: 'API',
    'REST APIs': 'REST',
    PostgreSQL: 'SQL',
    SQLAlchemy: 'ORM',
    React: 'RE',
  };
  if (known[clean]) return known[clean];
  const words = clean.split(/\s+/);
  if (words.length >= 2) {
    return `${words[0][0]}${words[1][0]}`.toUpperCase();
  }
  return clean.slice(0, 3).toUpperCase();
}

function shortenTileLabel(skillName: string): string {
  if (skillName.length <= 12) return skillName;
  const map: Record<string, string> = {
    'LLM API integration': 'LLM APIs',
    'Prompt engineering': 'Prompting',
  };
  return map[skillName] ?? skillName.split(' ')[0];
}

/**
 * Dynamically generates up to `maxTiles` balanced tiles for the 3D wooden "Skills" noticeboard
 * directly from SKILL_CATEGORIES—picking representative skills round-robin across every category
 * so adding new skills automatically updates the 3D noticeboard!
 */
export function getNoticeboardSkillTiles(
  categories: SkillCategory[] = SKILL_CATEGORIES,
  maxTiles = 6
): NoticeboardTile[] {
  const tiles: NoticeboardTile[] = [];
  const paletteCycle = [
    { bg: '#2B628F', fg: '#FFD95A' },
    { bg: '#BE7435', fg: '#FFF8EC' },
    { bg: '#3B5673', fg: '#E6F1FA' },
    { bg: '#2A826C', fg: '#F4FFF9' },
    { bg: '#236855', fg: '#8EF2C8' },
    { bg: '#5E5184', fg: '#EFEAFF' },
  ];

  let depth = 0;
  while (tiles.length < maxTiles && depth < 8) {
    let addedInRound = false;
    for (const cat of categories) {
      if (tiles.length >= maxTiles) break;
      const skill = cat.areas[depth];
      if (skill) {
        const pal = paletteCycle[tiles.length % paletteCycle.length];
        tiles.push({
          code: makeShortCode(skill),
          label: shortenTileLabel(skill),
          bg: pal.bg,
          fg: pal.fg,
        });
        addedInRound = true;
      }
    }
    if (!addedInRound) break;
    depth++;
  }
  return tiles;
}

export function getTotalSkillCount(categories: SkillCategory[] = SKILL_CATEGORIES): number {
  return categories.reduce((acc, c) => acc + c.areas.length, 0);
}
