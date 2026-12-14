import { assetUrl } from './assets';

export type ChapterId =
  | 'overview'
  | 'workshop'
  | 'digital-city'
  | 'library'
  | 'experimental-island'
  | 'story-house'
  | 'connection-station';

export interface Vec3Tuple {
  x: number;
  y: number;
  z: number;
}

export interface ChapterMeta {
  id: ChapterId;
  chapterNumber: string;
  title: string;
  shortLabel: string;
  subtitle: string;
  description: string;
  accentHex: string;
  mapCoords: { x: number; y: number };
  worldAnchor: Vec3Tuple;
  characterStop: Vec3Tuple;
  cameraPosition: Vec3Tuple;
  cameraLookAt: Vec3Tuple;
  explorerLine: string;
}

export interface StoryRoom {
  id: string;
  title: string;
  theme: string;
  narrative: string;
  highlights: string[];
  worldPosition: Vec3Tuple;
}

export interface ContactChannel {
  id: string;
  label: string;
  value: string;
  href: string;
  description: string;
  external: boolean;
  copyable?: boolean;
}

export const HERO_WORLD_IMAGE = assetUrl('media/world-hero.webp');

export const DEVELOPER_PROFILE = {
  name: 'Dhruvan S S',
  roleLine: 'AI Product Developer · Full-Stack Builder',
  status: 'Second-year B.Tech CSE student · Mar Athanasius College of Engineering, Kerala',
  tagline: 'Every idea begins somewhere.',
  email: 'dhruvans777@gmail.com',
  github: 'https://github.com/dhruvan77',
  linkedin: 'https://www.linkedin.com/in/dhruvan-ss-707662381/',
  resumeUrl: assetUrl('Dhruvan_S_S_Resume.pdf'),
  lookingFor: 'Open to software engineering and AI product internships, collaborations and small freelance builds.',
  bioSummary:
    'I build full-stack and AI-powered applications and take ideas from concept to working prototype, mostly around LLM integration and multi-agent workflows.',
};

export const CHAPTERS: ChapterMeta[] = [
  {
    id: 'overview',
    chapterNumber: '00',
    title: 'Explorer’s Meadow',
    shortLabel: 'Overview',
    subtitle: 'Where every idea begins',
    description:
      'A sunlit hilltop overlooking the entire connected archipelago—linking inventions, software architecture, learning, research, and personal story.',
    accentHex: '#C67D3B',
    mapCoords: { x: 495, y: 690 },
    worldAnchor: { x: 0, y: 0, z: 22 },
    characterStop: { x: 0, y: 0, z: 22 },
    cameraPosition: { x: 0, y: 28, z: 54 },
    cameraLookAt: { x: 0, y: 2, z: -4 },
    explorerLine: 'Welcome to the archipelago. Pick any landmark to begin exploring Dhruvan’s work.',
  },
  {
    id: 'workshop',
    chapterNumber: '01',
    title: 'The Invention Workshop',
    shortLabel: 'Workshop',
    subtitle: 'Projects & built products',
    description:
      'An open-air inventor’s pavilion housing interactive project exhibits—from multi-agent AI chambers and decision intelligence machines to storefront craft.',
    accentHex: '#C67D3B',
    mapCoords: { x: 240, y: 550 },
    worldAnchor: { x: -24, y: 0, z: 8 },
    characterStop: { x: -17.5, y: 0, z: 12.2 },
    cameraPosition: { x: -9.5, y: 12.0, z: 24.5 },
    cameraLookAt: { x: -24.5, y: 2.2, z: 6.5 },
    explorerLine: 'Here in the Invention Workshop, each pedestal showcases a real project. Select any exhibit or the Projects screen to browse all builds.',
  },
  {
    id: 'digital-city',
    chapterNumber: '02',
    title: 'The Digital City',
    shortLabel: 'Digital City',
    subtitle: 'Technical skills & engineering foundations',
    description:
      'A miniature terraced town of specialized architectural districts representing programming languages, AI research, software engineering, and security.',
    accentHex: '#256D85',
    mapCoords: { x: 310, y: 310 },
    worldAnchor: { x: -18, y: 0, z: -22 },
    characterStop: { x: -14.5, y: 0, z: -12.6 },
    cameraPosition: { x: -3.2, y: 12.2, z: -3.5 },
    cameraLookAt: { x: -18.5, y: 3.1, z: -22.2 },
    explorerLine: 'Each tower and studio in the Digital City represents a core technical discipline—no inflated percentages, just honest capabilities.',
  },
  {
    id: 'library',
    chapterNumber: '03',
    title: 'The Knowledge Library',
    shortLabel: 'Library',
    subtitle: 'Certifications & continuous study',
    description:
      'A domed sunlit rotunda with orbiting books and open reading terraces separating completed credentials from ongoing study.',
    accentHex: '#B68938',
    mapCoords: { x: 675, y: 315 },
    worldAnchor: { x: 18, y: 0, z: -22 },
    characterStop: { x: 14.2, y: 0, z: -14.5 },
    cameraPosition: { x: 22.5, y: 11.8, z: -5.5 },
    cameraLookAt: { x: 18.0, y: 4.2, z: -23.5 },
    explorerLine: 'Welcome to the Knowledge Library. Completed certifications sit on sunlit podiums, while active studies stay clearly marked in progress.',
  },
  {
    id: 'experimental-island',
    chapterNumber: '04',
    title: 'The Experimental Island',
    shortLabel: 'Lab Island',
    subtitle: 'AI experiments, prototypes & future ideas',
    description:
      'A rocky research isle connected by a timber footbridge, featuring levitating platforms dedicated to technical explorations and early concepts.',
    accentHex: '#2F8F77',
    mapCoords: { x: 805, y: 525 },
    worldAnchor: { x: 32, y: 0, z: 3 },
    characterStop: { x: 25.5, y: 0, z: 5.5 },
    cameraPosition: { x: 22.0, y: 14.5, z: 21.5 },
    cameraLookAt: { x: 32.5, y: 4.4, z: 2.5 },
    explorerLine: 'Across the bridge lies the Experimental Island—where active prototypes and early research directions live distinctly from shipped projects.',
  },
  {
    id: 'story-house',
    chapterNumber: '05',
    title: 'The Story House',
    shortLabel: 'Story House',
    subtitle: 'The developer behind the work',
    description:
      'A warm hillside cottage with glowing windows and garden walkways introducing Dhruvan S S’s background, technical focus, and ambitions.',
    accentHex: '#B95C42',
    mapCoords: { x: 695, y: 725 },
    worldAnchor: { x: 20, y: 0, z: 22 },
    characterStop: { x: 14.5, y: 0, z: 23.5 },
    cameraPosition: { x: 12.0, y: 9.8, z: 36.5 },
    cameraLookAt: { x: 20.5, y: 3.0, z: 21.5 },
    explorerLine: 'Step up to the Story House to learn about Dhruvan’s academic curiosity, engineering philosophy, and where his journey is headed next.',
  },
  {
    id: 'connection-station',
    chapterNumber: '06',
    title: 'The Connection Station',
    shortLabel: 'Station',
    subtitle: 'Reach out & continue the conversation',
    description:
      'A northern coastal lighthouse and moored airship sky-dock at the end of the journey—ready to send messages and connect.',
    accentHex: '#3B6E8C',
    mapCoords: { x: 500, y: 135 },
    worldAnchor: { x: 0, y: 0, z: -38 },
    characterStop: { x: 0, y: 0, z: -30.5 },
    cameraPosition: { x: 11.5, y: 11.5, z: -21.5 },
    cameraLookAt: { x: 2.2, y: 4.8, z: -39.0 },
    explorerLine: 'We’ve reached the Connection Station. Send a note, explore live work, and wave goodbye whenever you’re ready.',
  },
];

export const STORY_ROOMS: StoryRoom[] = [
  {
    id: 'room-identity',
    title: 'The Study — Who I Am',
    theme: 'Student & builder',
    narrative:
      'I’m Dhruvan S S, a second-year B.Tech Computer Science and Engineering student at Mar Athanasius College of Engineering, Kerala. I build full-stack and AI-powered applications and take them from idea to a working prototype.',
    highlights: [
      'My main project is Kestrel, a proactive AI companion I built solo.',
      'Looking for internships and project opportunities in software engineering and AI products.',
    ],
    worldPosition: { x: 18.0, y: 0, z: 20.5 },
  },
  {
    id: 'room-engineering',
    title: 'The Drafting Table — How I Build',
    theme: 'Engineering habits',
    narrative:
      'I care about the unglamorous parts that make AI features usable: schema-validated model output, transactional writes, idempotent schedulers, and keeping calculations in deterministic code while the model explains the results.',
    highlights: [
      'LLM integration and multi-agent workflows across Kestrel, Room in the Box and FinWise AI.',
      'I used AI-assisted coding on Room in the Box, and I say so plainly.',
    ],
    worldPosition: { x: 22.0, y: 0, z: 20.5 },
  },
  {
    id: 'room-learning',
    title: 'The Reading Nook — Learning',
    theme: 'Structured growth',
    narrative:
      'In November 2026 I completed the Google AI Professional Certificate, Vanderbilt University’s Generative AI Strategic Leader Specialization and the University of Michigan’s introductory Python course. Cybersecurity is what I am studying next.',
    highlights: [
      'Every certificate can be opened and verified in the Knowledge Library.',
      'Currently learning: Google Cybersecurity Professional Certificate.',
    ],
    worldPosition: { x: 18.5, y: 0, z: 24.5 },
  },
  {
    id: 'room-ambitions',
    title: 'The Horizon Window — Milestones',
    theme: 'So far, and ahead',
    narrative:
      'Project and hackathon experience so far, with no formal employment yet. Next I want to work with a team that ships software and AI products people rely on.',
    highlights: [], // milestones come from public/content/achievements.json
    worldPosition: { x: 21.5, y: 0, z: 24.5 },
  },
];

export const CONTACT_CHANNELS: ContactChannel[] = [
  {
    id: 'email',
    label: 'Email',
    value: DEVELOPER_PROFILE.email,
    href: `mailto:${DEVELOPER_PROFILE.email}?subject=Hello%20from%20The%20Journey%20Portfolio`,
    description: 'Best way to reach me about roles, collaborations or projects.',
    external: false,
    copyable: true,
  },
  {
    id: 'github',
    label: 'GitHub',
    value: 'github.com/dhruvan77',
    href: DEVELOPER_PROFILE.github,
    description: 'Code for Room in the Box, Little Things Studio and FinWise AI.',
    external: true,
  },
  {
    id: 'linkedin',
    label: 'LinkedIn',
    value: 'linkedin.com/in/dhruvan-ss-707662381',
    href: DEVELOPER_PROFILE.linkedin,
    description: 'Connect professionally.',
    external: true,
  },
  {
    id: 'resume',
    label: 'Résumé',
    value: 'Download PDF',
    href: DEVELOPER_PROFILE.resumeUrl,
    description: 'Education, skills and selected projects on one document.',
    external: true,
  },
];

export function getChapterById(id: ChapterId): ChapterMeta {
  return CHAPTERS.find((c) => c.id === id) ?? CHAPTERS[0];
}
