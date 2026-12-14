import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import {
  createCharacterMachine,
  setCharacterExpressionOverride,
  stepCharacterMachine,
  transitionCharacterState,
  triggerCharacterJump,
  type CharacterExpression,
} from '../animations/characterStateMachine';
import {
  CollisionWorld,
  createCylinderCollider,
  createOBBCollider,
  localToWorldXZ,
} from '../physics/collisionSystem';
import {
  buildSceneInteractions,
  findBestInteraction,
} from '../interactions/worldInteractions';
import {
  dampValue,
  groundHeightAt,
  isWalkablePosition,
  selectDefaultQualityTier,
  shortestAngleDelta,
  stepCharacterTowardTarget,
} from './worldMath';
import {
  ACHIEVEMENTS,
  CERTIFICATIONS,
  CHAPTERS,
  CITY_BUILDINGS,
  CONTACT_CHANNELS,
  EXPERIMENTS,
  PROJECTS,
  SKILL_CATEGORIES,
  STORY_ROOMS,
  filterCertificates,
  filterExperiments,
  filterProjects,
  getExperimentPodAllocations,
  getLibraryPodiumAllocations,
  getNoticeboardSkillTiles,
  getProjectCategories,
  getSortedProjects,
  formatIssueDate,
  getCertificateIssuers,
  sortCertificates,
  getWorkshopExhibitAllocations,
  type CertificationItem,
  type ProjectItem,
} from '../data/portfolioData';
import {
  CHAPTER_TO_AMBIENCE,
  CHAPTER_TO_MUSIC,
  MUSIC_TRACK_META,
  detectSurfaceAt,
} from '../audio/audioConfig';
import {
  AUDIO_STORAGE_KEY,
  DEFAULT_AUDIO_SETTINGS,
  clampVolume,
  loadSavedAudioSettings,
  normalizeAudioSettings,
  saveAudioSettings,
} from '../audio/AudioSettings';

const publicFileExists = (path: string) =>
  existsSync(new URL(`../../public/${decodeURIComponent(path).replace(/^\//, '')}`, import.meta.url));

test('character state machine handles smooth transitions, turn banking, and jump spring physics', () => {
  const m = createCharacterMachine();
  assert.equal(m.current, 'idle');

  transitionCharacterState(m, 'waving');
  assert.equal(m.current, 'waving');
  assert.equal(m.blend, 0);

  const midWave = stepCharacterMachine(m, 0.07, 0);
  assert.ok(m.blend > 0 && m.blend < 1, 'blend should crossfade smoothly');
  assert.ok(midWave.rightArmX < -0.5, 'right arm should raise during wave');

  for (let i = 0; i < 32; i++) {
    stepCharacterMachine(m, 0.08, 0);
  }
  assert.equal(m.current, 'idle');

  const walkPose = stepCharacterMachine(m, 0.05, 4.0, false, 1.5);
  assert.equal(m.current, 'walking');
  assert.ok(walkPose.bodyTiltZ < 0, 'turning should produce subtle banking lean');
  assert.equal(walkPose.scarfAngles.length, 4);

  stepCharacterMachine(m, 0.05, 7.5);
  assert.equal(m.current, 'running');

  assert.equal(triggerCharacterJump(m), true);
  assert.equal(m.grounded, false);
  const airPose = stepCharacterMachine(m, 0.06, 4.0);
  assert.ok(airPose.airY > 0.1, 'character should rise into air');

  for (let i = 0; i < 20; i++) {
    stepCharacterMachine(m, 0.06, 0);
  }
  assert.equal(m.grounded, true, 'character should return to ground cleanly');
});

test('character reduced-motion mode suppresses bobbing, squash, and stride oscillation', () => {
  const m = createCharacterMachine();
  const pose = stepCharacterMachine(m, 0.05, 4.0, true, 1.2);
  assert.equal(pose.bodyBobY, 0);
  assert.equal(pose.leftLegX, 0);
  assert.equal(pose.rightLegX, 0);
  assert.equal(pose.squashScaleY, 1);
});

test('3D archipelago terrain keeps every chapter stop and allocated exhibit above water and walkable', () => {
  for (const chapter of CHAPTERS) {
    const h = groundHeightAt(chapter.characterStop.x, chapter.characterStop.z);
    assert.ok(h > 0.2, `${chapter.id} characterStop should be above water (got ${h})`);
    assert.equal(
      isWalkablePosition(chapter.characterStop.x, chapter.characterStop.z),
      true,
      `${chapter.id} characterStop must be walkable`
    );
  }

  for (const alloc of getWorkshopExhibitAllocations(PROJECTS)) {
    assert.ok(
      groundHeightAt(alloc.worldPosition.x, alloc.worldPosition.z) > 0.2,
      `project ${alloc.project.id} should sit above water`
    );
  }
  for (const b of CITY_BUILDINGS) {
    assert.ok(
      groundHeightAt(b.worldPosition.x, b.worldPosition.z) > 0.2,
      `building ${b.id} should sit above water`
    );
  }
  for (const alloc of getLibraryPodiumAllocations(CERTIFICATIONS)) {
    assert.ok(
      groundHeightAt(alloc.worldPosition.x, alloc.worldPosition.z) > 0.2,
      `certification ${alloc.certificate.id} should sit above water`
    );
  }
  for (const alloc of getExperimentPodAllocations(EXPERIMENTS)) {
    assert.ok(
      groundHeightAt(alloc.worldPosition.x, alloc.worldPosition.z) > 0.2,
      `experiment ${alloc.experiment.id} should sit above water`
    );
  }
  for (const r of STORY_ROOMS) {
    assert.ok(
      groundHeightAt(r.worldPosition.x, r.worldPosition.z) > 0.2,
      `story room ${r.id} should sit above water`
    );
  }

  // Footbridge to Experimental Island must be walkable across the cove
  for (let bx = 14; bx <= 25; bx += 2) {
    assert.equal(isWalkablePosition(bx, 4.2), true, `bridge at x=${bx} must be walkable`);
  }

  // Far ocean must be below water
  assert.ok(groundHeightAt(85, 85) < 0);
});

test('character steering converges smoothly to target and reports arrival', () => {
  let pos = { x: 0, y: groundHeightAt(0, 22), z: 22 };
  let yaw = 0;
  const target = { x: -12, y: 0, z: 12 };

  let arrived = false;
  for (let i = 0; i < 60; i++) {
    const res = stepCharacterTowardTarget(pos, yaw, target, 0.08, 6.5);
    pos = res.pos;
    yaw = res.yaw;
    if (res.arrived) {
      arrived = true;
      break;
    }
  }
  assert.equal(arrived, true, 'character should reach destination cleanly');
  assert.ok(Math.hypot(pos.x - target.x, pos.z - target.z) < 0.3);
});

test('math utilities handle angular wrapping, damping, and quality selection', () => {
  const delta = shortestAngleDelta(Math.PI - 0.1, -Math.PI + 0.1);
  assert.ok(Math.abs(delta - 0.2) < 0.001, 'shortest angle should wrap across PI');
  assert.ok(dampValue(0, 10, 5, 0.1) > 0 && dampValue(0, 10, 5, 0.1) < 10);
  assert.equal(selectDefaultQualityTier(1440, false), 'fallback');
  assert.equal(selectDefaultQualityTier(390, true), 'balanced');
  assert.equal(selectDefaultQualityTier(1440, true), 'high');
});

test('portfolio content is complete, consistent and every referenced file exists', () => {
  assert.ok(PROJECTS.length >= 1);
  for (const project of PROJECTS) {
    assert.ok(project.title && project.description, `${project.id} needs a title and description`);
    for (const media of [...project.screenshots, ...project.diagrams]) {
      assert.ok(publicFileExists(media.src), `${media.src} is missing`);
    }
  }
  for (const cert of CERTIFICATIONS) {
    for (const file of [cert.file, cert.preview, cert.thumbnail]) {
      if (file) assert.ok(publicFileExists(file), `${file} is missing`);
    }
    if (cert.status === 'in-progress') {
      assert.equal(cert.credentialUrl, '', 'unfinished study must not carry a credential link');
    }
  }
  for (const achievement of ACHIEVEMENTS) {
    if (achievement.projectId) assert.ok(PROJECTS.some((p) => p.id === achievement.projectId));
  }
  for (const experiment of EXPERIMENTS) {
    if (experiment.image) assert.ok(publicFileExists(experiment.image), `${experiment.image} is missing`);
  }
  assert.equal(CITY_BUILDINGS.length, 4);
  assert.ok(CITY_BUILDINGS.every((b) => b.areas.length === b.skills.length));
  assert.equal(CONTACT_CHANNELS.find((c) => c.id === 'email')?.value, 'dhruvans777@gmail.com');
});

test('new projects, certificates and skills are picked up without code changes', () => {
  const extraProject: ProjectItem = {
    id: 'sample-rag-notebook',
    title: 'Sample RAG Notebook',
    subtitle: 'Document question answering',
    description: 'Grounded retrieval over study notes.',
    problem: '',
    category: 'Developer Tools',
    technologies: ['TypeScript', 'Vector Search'],
    features: [],
    status: 'completed',
    statusLabel: 'Prototype complete',
    role: '',
    note: '',
    links: {},
    screenshots: [],
    diagrams: [],
    featured: true,
    order: 0,
  };
  const projects = [...PROJECTS, extraProject];
  assert.equal(getSortedProjects(projects)[0].id, extraProject.id, 'lower order sorts first');
  assert.ok(getProjectCategories(projects).includes('Developer Tools'));
  assert.deepEqual(filterProjects(projects, { query: 'vector search' }).map((p) => p.id), [extraProject.id]);

  const pedestals = getWorkshopExhibitAllocations(projects, 5);
  assert.equal(pedestals.length, 5, 'the courtyard never exceeds five pedestals');
  assert.ok(groundHeightAt(pedestals[0].worldPosition.x, pedestals[0].worldPosition.z) > 0.2);

  const extraCert: CertificationItem = {
    ...CERTIFICATIONS[0],
    id: 'sample-cloud',
    title: 'Sample Cloud Foundations',
    issuer: 'Sample Institute',
    type: 'course',
    status: 'completed',
    issueDate: '2099-01-01',
  };
  const certs = [...CERTIFICATIONS, extraCert];
  assert.ok(getCertificateIssuers(certs).includes('Sample Institute'));
  assert.equal(filterCertificates(certs, { issuer: 'Sample Institute' }).length, 1);
  assert.equal(sortCertificates(certs).find((c) => c.type === 'course')?.id, 'sample-cloud', 'newest course first');

  const podiums = getLibraryPodiumAllocations(certs, 6);
  assert.equal(podiums.length, 6);
  assert.ok(podiums.every((p) => groundHeightAt(p.worldPosition.x, p.worldPosition.z) > 0.2));

  const tiles = getNoticeboardSkillTiles(SKILL_CATEGORIES, 6);
  assert.equal(tiles.length, 6);
  assert.ok(tiles.every((t) => t.code && t.label));
  assert.ok(filterExperiments(EXPERIMENTS, 'Technical Exploration').length > 0);
  assert.equal(formatIssueDate('2026-11-06'), '6 Nov 2026');
});

test('audio surface classifier matches wood bridges/porches, stone plazas, library indoor floor, and open grass', () => {
  assert.equal(detectSurfaceAt(19, 4.2), 'wood', 'footbridge to Experimental Island is wood');
  assert.equal(detectSurfaceAt(-24, 0), 'wood', 'workshop timber deck is wood');
  assert.equal(detectSurfaceAt(19.2, 22.8), 'wood', 'Story House porch is wood');
  assert.equal(detectSurfaceAt(0, -38), 'wood', 'Connection Station sky-dock pier is wood');
  assert.equal(detectSurfaceAt(18, -22), 'indoor', 'Knowledge Library rotunda is indoor stone');
  assert.equal(detectSurfaceAt(-24, 8), 'stone', 'Workshop courtyard is cobblestone');
  assert.equal(detectSurfaceAt(-18, -22), 'stone', 'Digital City plaza is stone');
  assert.equal(detectSurfaceAt(0, 10), 'stone', 'North garden stepping-stone path is stone');
  assert.equal(detectSurfaceAt(8, 16), 'grass', 'open meadow lawn is grass');
  assert.equal(detectSurfaceAt(32, 4), 'grass', 'Experimental Island grass terrace is grass');
});

test('audio settings persistence clamps volumes and strictly enforces autoplay-safe muted start on reload', () => {
  assert.equal(clampVolume(-0.4), 0);
  assert.equal(clampVolume(1.8), 1);
  assert.equal(clampVolume(Number.NaN), 0);

  const normalized = normalizeAudioSettings({
    masterVolume: 1.5,
    musicVolume: -0.2,
    sfxVolume: 0.55,
    ambientVolume: 0.4,
    musicEnabled: false,
    preferredEnabled: true,
    muted: false,
  });
  assert.equal(normalized.masterVolume, 1);
  assert.equal(normalized.musicVolume, 0);
  assert.equal(normalized.sfxVolume, 0.55);
  assert.equal(normalized.musicEnabled, false);

  const mem = new Map<string, string>();
  const mockStorage = {
    getItem: (k: string) => mem.get(k) ?? null,
    setItem: (k: string, v: string) => {
      mem.set(k, v);
    },
  };

  // Fresh visit defaults to muted
  assert.deepEqual(loadSavedAudioSettings(mockStorage), DEFAULT_AUDIO_SETTINGS);

  // Save active user preferences, then simulate page reload
  saveAudioSettings(
    {
      ...DEFAULT_AUDIO_SETTINGS,
      muted: false,
      preferredEnabled: true,
      masterVolume: 0.65,
      musicVolume: 0.5,
      ambientEnabled: false,
    },
    mockStorage
  );
  assert.ok(mem.has(AUDIO_STORAGE_KEY));

  const reloaded = loadSavedAudioSettings(mockStorage);
  assert.equal(reloaded.muted, true, 'must always reload muted for browser autoplay compliance');
  assert.equal(reloaded.preferredEnabled, true, 'remembers visitor opted in so UI offers Resume Sound');
  assert.equal(reloaded.masterVolume, 0.65);
  assert.equal(reloaded.musicVolume, 0.5);
  assert.equal(reloaded.ambientEnabled, false);
});

test('every chapter maps to a distinct music composition and ambience with valid crossfade metadata', () => {
  const seenMusic = new Set<string>();
  const seenAmbience = new Set<string>();

  for (const ch of CHAPTERS) {
    const trackId = CHAPTER_TO_MUSIC[ch.id];
    const ambId = CHAPTER_TO_AMBIENCE[ch.id];
    assert.ok(trackId, `chapter ${ch.id} has a music track`);
    assert.ok(ambId, `chapter ${ch.id} has an ambience bed`);
    seenMusic.add(trackId);
    seenAmbience.add(ambId);
    const meta = MUSIC_TRACK_META[trackId];
    assert.ok(meta.title.length > 0);
    assert.ok(meta.bpm >= 60 && meta.bpm <= 130);
    assert.ok(meta.crossfadeSec >= 1.5 && meta.crossfadeSec <= 3.0);
  }

  assert.equal(seenMusic.size, CHAPTERS.length, 'all 7 chapters have distinct musical themes');
  assert.equal(seenAmbience.size, CHAPTERS.length, 'all 7 chapters have distinct ambience profiles');
  assert.ok(MUSIC_TRACK_META.intro.crossfadeSec >= 1.5);
});

test('CollisionWorld blocks solid trees/buildings/fences and smoothly slides along diagonal walls', () => {
  const world = new CollisionWorld(8);
  const charR = 0.56;

  // Add a tree trunk at (0, 0) with radius 0.55
  world.add(createCylinderCollider('tree-test', 0, 0, 0.55, 0, 3.2, 'tree'));
  // Add a rotated cottage wall OBB at (10, 0), halfW=3.4, halfD=2.5, rotY=0.4
  world.add(createOBBCollider('cottage-test', 10, 0, 3.4, 2.5, 0.4, 0, 5.5, 'building'));

  // Moving straight toward tree trunk must stop outside combined radius (0.55 + 0.56 = 1.11)
  const hitTree = world.resolveCapsuleMove(-2.0, 0, 0.2, 0, 0.7, charR, 2.1);
  assert.ok(hitTree.hitCount > 0, 'should detect tree trunk collision');
  assert.equal(hitTree.hitCategory, 'tree');
  assert.ok(Math.hypot(hitTree.x, hitTree.z) >= 1.1, 'must never penetrate tree trunk');

  // Moving diagonally into the tree should slide smoothly along Z rather than freezing completely
  const slideTree = world.resolveCapsuleMove(-1.15, 0.25, -0.4, 1.0, 0.7, charR, 2.1);
  assert.ok(slideTree.z > 0.6, 'diagonal push against cylinder must slide smoothly around it');
  assert.ok(Math.hypot(slideTree.x, slideTree.z) >= 1.1, 'sliding must preserve clearance');

  // Moving diagonally into a rotated building wall slides along the wall face without penetrating
  const wallStartX = 10;
  const wallStartZ = 4.6;
  const wallMove = world.resolveCapsuleMove(wallStartX, wallStartZ, 11.4, 1.2, 0.7, charR, 2.1);
  assert.ok(wallMove.hitCount > 0, 'should collide with rotated building OBB');
  assert.equal(wallMove.hitCategory, 'building');
  assert.ok(wallMove.x > wallStartX + 0.3, 'should smoothly slide sideways along rotated wall');
  assert.equal(world.isPointClear(wallMove.x, wallMove.z, 0.7, charR - 0.01, 2.1), true);

  // Jumpable low obstacle (e.g. stone hearth maxY = 0.55) allows jumping cleanly over it
  world.add(createCylinderCollider('low-hearth', -8, 0, 0.9, 0, 0.55, 'prop'));
  assert.equal(world.isPointClear(-8, 0, 0.1, charR, 2.1), false, 'blocked when walking on ground');
  assert.equal(world.isPointClear(-8, 0, 0.7, charR, 2.1), true, 'clear when jumping above hearth');
});

test('CollisionWorld allows passing through About archway center & bridge while blocking rails/pillars', () => {
  const world = new CollisionWorld(8);
  const charR = 0.56;

  // About archway side pillars at local ±2.25
  const archX = 14.8;
  const archZ = 24.4;
  const archRot = -1.08;
  [-2.25, 2.25].forEach((px, idx) => {
    const pos = localToWorldXZ(archX, archZ, archRot, px, 0);
    world.add(createCylinderCollider(`arch-p-${idx}`, pos.x, pos.z, 0.54, 0, 4.4, 'wall'));
  });
  assert.equal(world.isPointClear(archX, archZ, 1.0, charR, 2.1), true, 'center of archway must be clear');

  // Suspension bridge guardrails at z = 4.2 ± 1.24
  world.add(createOBBCollider('rail-n', 19.25, 4.2 - 1.24, 6.28, 0.14, 0, 0.4, 3.2, 'fence'));
  world.add(createOBBCollider('rail-s', 19.25, 4.2 + 1.24, 6.28, 0.14, 0, 0.4, 3.2, 'fence'));
  assert.equal(world.isPointClear(19.25, 4.2, 1.5, charR, 2.1), true, 'bridge center corridor must be clear');
  const railHit = world.resolveCapsuleMove(19.25, 4.2, 19.25, 6.0, 1.5, charR, 2.1);
  assert.ok(railHit.hitCount > 0, 'bridge guardrail must block walking off the side');
  assert.ok(railHit.z < 5.1, 'character stays safely inside bridge corridor');

  // Connection Station wooden sky-dock pier is elevated & walkable
  assert.equal(isWalkablePosition(8.0, -39.5), true, 'sky-dock pier deck must be walkable');
  assert.ok(groundHeightAt(8.0, -39.5) > 1.2, 'sky-dock pier deck sits elevated above water');
});

test('Character 2.0 state machine supports sprint, stop, fall, land, discover, interact and 7 blended expressions', () => {
  const m = createCharacterMachine();

  // Sprinting -> focused expression
  const sprintPose = stepCharacterMachine(m, 0.05, 8.6);
  assert.equal(m.current, 'sprinting');
  assert.equal(sprintPose.expression, 'focused');

  // Sudden stop from sprint enters smooth stopping state before settling to idle
  stepCharacterMachine(m, 0.05, 0);
  assert.equal(m.current, 'stopping');
  for (let i = 0; i < 8; i++) stepCharacterMachine(m, 0.05, 0);
  assert.equal(m.current, 'idle');

  // Jump -> Falling -> Landing cycle
  assert.equal(triggerCharacterJump(m, 8.2), true);
  assert.equal(m.current, 'jumping');
  let sawFalling = false;
  let sawLanding = false;
  for (let i = 0; i < 30; i++) {
    stepCharacterMachine(m, 0.05, 0);
    if (m.current === 'falling') sawFalling = true;
    if (m.current === 'landing') sawLanding = true;
  }
  assert.equal(sawFalling, true, 'descending arc should enter falling pose');
  assert.equal(sawLanding, true, 'touchdown at rest should enter landing absorption pose');

  // All 7 natural expressions blend cleanly without NaN
  const allExpressions: CharacterExpression[] = [
    'neutral',
    'happy',
    'curious',
    'surprised',
    'thinking',
    'excited',
    'focused',
  ];
  for (const expr of allExpressions) {
    setCharacterExpressionOverride(m, expr, 1.0);
    const p = stepCharacterMachine(m, 0.08, 0);
    assert.equal(p.expression, expr);
    assert.ok(Number.isFinite(p.browHeight) && Number.isFinite(p.mouthSmile) && Number.isFinite(p.mouthOpen));
  }
});

test('WorldInteraction selector picks single highest-priority closest interaction and clears outside range', () => {
  const interactions = buildSceneInteractions([
    { kind: 'project', id: 'room-in-the-box', label: 'Room in the Box', x: -30.5, z: 4.0 },
  ]);

  // Standing beside Meadow Signpost triggers single trail sign prompt
  const nearSign = findBestInteraction(-5.0, 18.2, interactions);
  assert.ok(nearSign, 'should detect meadow signpost in range');
  assert.equal(nearSign?.interaction.id, 'ix-meadow-signpost');
  assert.equal(nearSign?.interaction.promptText, 'Read Trail Sign');

  // Standing beside Room in the Box pedestal triggers View Project
  const nearProj = findBestInteraction(-28.0, 4.0, interactions);
  assert.equal(nearProj?.interaction.promptText, 'View Project');

  // Standing far away in open grass clears prompt cleanly
  const farAway = findBestInteraction(0, 5, interactions);
  assert.equal(farAway, null, 'must return null when outside all interaction ranges');
});

