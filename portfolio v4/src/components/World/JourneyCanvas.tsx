import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  CHAPTERS,
  CITY_BUILDINGS,
  STORY_ROOMS,
  getChapterById,
  getExperimentPodAllocations,
  getLibraryPodiumAllocations,
  getWorkshopExhibitAllocations,
  type ChapterId,
  type Vec3Tuple,
} from '../../data/portfolioData';
import {
  createCharacterMachine,
  setCharacterExpressionOverride,
  stepCharacterMachine,
  transitionCharacterState,
  triggerCharacterJump,
  type CharacterAnimState,
  type CharacterExpression,
} from '../../animations/characterStateMachine';
import {
  dampValue,
  groundHeightAt,
  isWalkablePosition,
  shortestAngleDelta,
  type QualityTier,
} from '../../utils/worldMath';
import { CollisionWorld } from '../../physics/collisionSystem';
import {
  buildSceneInteractions,
  findBestInteraction,
  type ActiveInteractionPrompt,
  type WorldInfoNote,
  type WorldInteraction,
} from '../../interactions/worldInteractions';
import { audioManager } from '../../audio/AudioManager';
import { detectSurfaceAt } from '../../audio/audioConfig';
import { createWorldMaterials, type InteractableHitbox } from '../../scenes/materials';
import { createExplorerCharacter } from '../Character/ExplorerCharacter';
import { buildWorldEnvironment } from './buildWorldEnvironment';
import { buildWorkshopScene } from '../../scenes/Workshop/buildWorkshop';
import { buildDigitalCityScene } from '../../scenes/DigitalCity/buildDigitalCity';
import { buildLibraryScene } from '../../scenes/Library/buildLibrary';
import { buildExperimentalIslandScene } from '../../scenes/ExperimentalIsland/buildExperimentalIsland';
import { buildStoryHouseScene } from '../../scenes/StoryHouse/buildStoryHouse';
import { buildConnectionStationScene } from '../../scenes/ConnectionStation/buildConnectionStation';

export interface SelectedWorldItem {
  kind:
    | 'project'
    | 'building'
    | 'certification'
    | 'experiment'
    | 'story'
    | 'contact'
    | 'projects-gallery'
    | 'certificates-gallery';
  id: string;
  label?: string;
}

interface JourneyCanvasProps {
  mode: 'intro' | 'exploring';
  activeChapter: ChapterId;
  selectedItem: SelectedWorldItem | null;
  cameraFollowCharacter: boolean;
  reducedMotion: boolean;
  qualityTier: QualityTier;
  reactionSignal: { state: CharacterAnimState; seq: number } | null;
  interactionTriggerSeq: number;
  onSelectItem: (item: SelectedWorldItem) => void;
  onNearbyItemChange?: (item: SelectedWorldItem | null) => void;
  onActiveInteractionChange?: (prompt: ActiveInteractionPrompt | null) => void;
  onShowWorldNote?: (note: WorldInfoNote) => void;
  onReachChapter: (chapter: ChapterId) => void;
  onWebGLFailed: () => void;
  onSceneReady: () => void;
}

const CHAPTER_MOOD_COLORS: Record<ChapterId, { fog: number; sun: number; rim: number }> = {
  overview: { fog: 0xe6cdb0, sun: 0xffe2b5, rim: 0x84b8e8 },
  workshop: { fog: 0xe8c9a8, sun: 0xffdeb0, rim: 0x8bb6e0 },
  'digital-city': { fog: 0xd9d7cf, sun: 0xffe6c2, rim: 0x76b8e6 },
  library: { fog: 0xe6d3b8, sun: 0xffe4b8, rim: 0x90bae6 },
  'experimental-island': { fog: 0xd6d8cf, sun: 0xffe5bd, rim: 0x6ec9b8 },
  'story-house': { fog: 0xe8c7a6, sun: 0xffd9a4, rim: 0x96b4dc },
  'connection-station': { fog: 0xe2bfa4, sun: 0xffd199, rim: 0x8aa8db },
};

function getFocusPoseForItem(
  item: SelectedWorldItem
): { pos: Vec3Tuple; camPos: Vec3Tuple; lookAt: Vec3Tuple } | null {
  if (item.kind === 'projects-gallery') {
    const ch = getChapterById('workshop');
    return {
      pos: ch.worldAnchor,
      camPos: { x: -18.5, y: groundHeightAt(-24, 8) + 6.4, z: 12.8 },
      lookAt: { x: -25.4, y: groundHeightAt(-24, 8) + 3.1, z: -2.2 },
    };
  }
  if (item.kind === 'certificates-gallery') {
    const ch = getChapterById('library');
    return {
      pos: ch.worldAnchor,
      camPos: { x: 22.0, y: groundHeightAt(18, -22) + 8.5, z: -9.5 },
      lookAt: { x: 18.0, y: groundHeightAt(18, -22) + 3.2, z: -22.5 },
    };
  }
  if (item.kind === 'project') {
    const alloc = getWorkshopExhibitAllocations().find((a) => a.project.id === item.id);
    if (!alloc) {
      // Newly added project beyond top 5 pedestals: frame the Workshop Projects Showcase pavilion!
      const wy = groundHeightAt(-24, 8);
      return {
        pos: { x: -24, y: wy, z: 6 },
        camPos: { x: -18.2, y: wy + 6.2, z: 13.5 },
        lookAt: { x: -25.4, y: wy + 3.0, z: -2.0 },
      };
    }
    const { worldPosition: wp, cameraOffset: co } = alloc;
    const py = groundHeightAt(wp.x, wp.z);
    return {
      pos: wp,
      camPos: { x: wp.x + co.x, y: py + co.y, z: wp.z + co.z },
      lookAt: { x: wp.x, y: py + 1.8, z: wp.z },
    };
  }
  if (item.kind === 'building') {
    const b = CITY_BUILDINGS.find((x) => x.id === item.id);
    if (!b) return null;
    const by = groundHeightAt(b.worldPosition.x, b.worldPosition.z);
    return {
      pos: b.worldPosition,
      camPos: {
        x: b.worldPosition.x + b.cameraOffset.x,
        y: by + b.cameraOffset.y,
        z: b.worldPosition.z + b.cameraOffset.z,
      },
      lookAt: { x: b.worldPosition.x, y: by + 3.2, z: b.worldPosition.z },
    };
  }
  if (item.kind === 'certification') {
    // Podiums stand close against the rotunda, so keep the whole-library framing and lean toward
    // the chosen one. A tight close-up would put the camera inside the roof.
    const ly = groundHeightAt(18, -22);
    const alloc = getLibraryPodiumAllocations().find((a) => a.certificate.id === item.id);
    const lean = alloc ? (alloc.worldPosition.x - 18) * 0.35 : 0;
    return {
      pos: alloc?.worldPosition ?? { x: 18, y: ly, z: -22 },
      camPos: { x: 22.0 + lean, y: ly + 8.5, z: -9.5 },
      lookAt: { x: 18 + lean, y: ly + 3.2, z: -22.5 },
    };
  }
  if (item.kind === 'experiment') {
    const alloc = getExperimentPodAllocations().find((a) => a.experiment.id === item.id);
    if (!alloc) return null;
    const wp = alloc.worldPosition;
    const ey = groundHeightAt(wp.x, wp.z);
    return {
      pos: wp,
      camPos: { x: wp.x - 5.2, y: ey + 4.8, z: wp.z + 6.4 },
      lookAt: { x: wp.x, y: ey + 1.8, z: wp.z },
    };
  }
  if (item.kind === 'story') {
    // Rooms sit inside the Story House, so view the house from the chapter camera and lean toward the room.
    const r = STORY_ROOMS.find((x) => x.id === item.id);
    if (!r) return null;
    const ch = getChapterById('story-house');
    const lean = (r.worldPosition.x - ch.worldAnchor.x) * 0.3;
    return {
      pos: r.worldPosition,
      camPos: { x: ch.cameraPosition.x + lean, y: ch.cameraPosition.y, z: ch.cameraPosition.z },
      lookAt: { x: ch.cameraLookAt.x + lean, y: ch.cameraLookAt.y, z: ch.cameraLookAt.z },
    };
  }
  if (item.kind === 'contact') {
    const cy = groundHeightAt(0, -38);
    return {
      pos: { x: 0, y: cy, z: -33 },
      camPos: { x: 9.2, y: cy + 6.5, z: -23.5 },
      lookAt: { x: 1.5, y: cy + 3.6, z: -37.5 },
    };
  }
  return null;
}

/**
 * Interactive 3D Three.js WebGL World Engine for "The Journey — Dhruvan S S".
 * Preserves existing character movement, controls, and camera behavior while elevating:
 * - Sculptural animated-film golden-hour lighting with cool/warm bounce & per-chapter mood harmony
 * - Tab-visibility pause/resume so hidden tabs consume zero GPU/CPU
 * - Smooth wind-swaying foliage, rippling ocean, upgraded buildings & scalable 3D displays
 */
export function JourneyCanvas({
  mode,
  activeChapter,
  selectedItem,
  cameraFollowCharacter,
  reducedMotion,
  qualityTier,
  reactionSignal,
  interactionTriggerSeq,
  onSelectItem,
  onNearbyItemChange,
  onActiveInteractionChange,
  onShowWorldNote,
  onReachChapter,
  onWebGLFailed,
  onSceneReady,
}: JourneyCanvasProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [hoverLabel, setHoverLabel] = useState<string | null>(null);
  const [hoverPos, setHoverPos] = useState<{ x: number; y: number }>({ x: 0, y: 0 });

  const stateRef = useRef({
    mode,
    activeChapter,
    selectedItem,
    cameraFollowCharacter,
    reducedMotion,
    qualityTier,
    onSelectItem,
    onNearbyItemChange,
    onActiveInteractionChange,
    onShowWorldNote,
    onReachChapter,
    onSceneReady,
  });

  stateRef.current = {
    mode,
    activeChapter,
    selectedItem,
    cameraFollowCharacter,
    reducedMotion,
    qualityTier,
    onSelectItem,
    onNearbyItemChange,
    onActiveInteractionChange,
    onShowWorldNote,
    onReachChapter,
    onSceneReady,
  };

  // Trigger character travel & cinematic chapter framing whenever activeChapter changes
  const travelTargetRef = useRef<Vec3Tuple | null>(null);
  const chapterFocusTimerRef = useRef<number>(0);
  const lastChapterRef = useRef<ChapterId>(activeChapter);
  const pendingReactionRef = useRef<{ state: CharacterAnimState; seq: number } | null>(null);
  const pendingInteractionSeqRef = useRef<number>(interactionTriggerSeq);
  const isInitialMountRef = useRef(true);

  useEffect(() => {
    if (isInitialMountRef.current) {
      isInitialMountRef.current = false;
      lastChapterRef.current = activeChapter;
      if (mode === 'exploring') {
        chapterFocusTimerRef.current = 1.6;
      }
      return;
    }
    if (activeChapter !== lastChapterRef.current) {
      lastChapterRef.current = activeChapter;
      const ch = getChapterById(activeChapter);
      travelTargetRef.current = {
        x: ch.characterStop.x,
        y: groundHeightAt(ch.characterStop.x, ch.characterStop.z),
        z: ch.characterStop.z,
      };
      chapterFocusTimerRef.current = 2.6;
    }
  }, [activeChapter, mode]);

  useEffect(() => {
    if (reactionSignal) {
      pendingReactionRef.current = reactionSignal;
    }
  }, [reactionSignal]);

  useEffect(() => {
    pendingInteractionSeqRef.current = interactionTriggerSeq;
  }, [interactionTriggerSeq]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    let isSoftwareGl = false;

    try {
      const probeCanvas = document.createElement('canvas');
      const probeGl =
        probeCanvas.getContext('webgl2') ||
        probeCanvas.getContext('webgl') ||
        probeCanvas.getContext('experimental-webgl');
      if (!probeGl) {
        onWebGLFailed();
        return;
      }
      const glProbe = probeGl as WebGLRenderingContext;
      const dbg = glProbe.getExtension('WEBGL_debug_renderer_info');
      const rendererStr = dbg ? String(glProbe.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || '') : '';
      isSoftwareGl = /swiftshader|llvmpipe|softpipe|mesa|software/i.test(rendererStr);
      glProbe.getExtension('WEBGL_lose_context')?.loseContext();

      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
        alpha: false,
      });
    } catch {
      onWebGLFailed();
      return;
    }

    const initialW = container.clientWidth || window.innerWidth;
    const initialH = container.clientHeight || window.innerHeight;
    const maxDpr = isSoftwareGl
      ? 1
      : stateRef.current.qualityTier === 'balanced'
      ? 1.25
      : Math.min(window.devicePixelRatio || 1, 2);

    renderer.setPixelRatio(maxDpr);
    renderer.setSize(initialW, initialH);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.02;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';

    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    // --- SCENE, ENVIRONMENT IBL & SCULPTURAL ANIMATED-FILM LIGHTING ---
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xcde2f2);
    const fog = new THREE.FogExp2(0xe6cdb0, 0.0038);
    scene.fog = fog;

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTarget = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    scene.environmentIntensity = 0.44;

    // Cool azure sky bounce + deep mossy ground shadow bounce (eliminates washed-out white fill!)
    const hemiLight = new THREE.HemisphereLight(0x8bc2f2, 0x35572c, 0.68);
    scene.add(hemiLight);

    // Lower-angle golden-hour directional key light for crisp sculptural modeling & warm highlights
    const sunLight = new THREE.DirectionalLight(0xffe2b5, 2.38);
    sunLight.position.set(48, 36, 26);
    if (!isSoftwareGl) {
      sunLight.castShadow = true;
      sunLight.shadow.mapSize.set(2048, 2048);
      sunLight.shadow.camera.near = 5;
      sunLight.shadow.camera.far = 165;
      const d = 54;
      sunLight.shadow.camera.left = -d;
      sunLight.shadow.camera.right = d;
      sunLight.shadow.camera.top = d;
      sunLight.shadow.camera.bottom = -d;
      sunLight.shadow.bias = -0.0005;
      sunLight.shadow.normalBias = 0.025;
    }
    scene.add(sunLight);

    // Soft cool atmospheric rim backlight separating silhouettes cleanly from background hills
    const rimLight = new THREE.DirectionalLight(0x84b8e8, 0.56);
    rimLight.position.set(-40, 22, -46);
    scene.add(rimLight);

    // Subtle warm sunset bounce from northern horizon
    const horizonBounce = new THREE.DirectionalLight(0xffb575, 0.32);
    horizonBounce.position.set(16, 10, -56);
    scene.add(horizonBounce);

    const targetFogColor = new THREE.Color(0xe6cdb0);
    const targetSunColor = new THREE.Color(0xffe2b5);
    const targetRimColor = new THREE.Color(0x84b8e8);

    // --- BUILD 3D MATERIALS, WORLD, ALL 6 CHAPTERS & EXPLORER CHARACTER ---
    const maxAnisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    const mats = createWorldMaterials(maxAnisotropy);

    const worldEnv = buildWorldEnvironment(mats);
    scene.add(worldEnv.group);

    const workshop = buildWorkshopScene(mats);
    const digitalCity = buildDigitalCityScene(mats);
    const library = buildLibraryScene(mats);
    const expIsland = buildExperimentalIslandScene(mats);
    const storyHouse = buildStoryHouseScene(mats);
    const station = buildConnectionStationScene(mats);

    scene.add(
      workshop.group,
      digitalCity.group,
      library.group,
      expIsland.group,
      storyHouse.group,
      station.group
    );

    const allHitboxes: InteractableHitbox[] = [
      ...workshop.hitboxes,
      ...digitalCity.hitboxes,
      ...library.hitboxes,
      ...expIsland.hitboxes,
      ...storyHouse.hitboxes,
      ...station.hitboxes,
    ];
    const hitboxMeshes = allHitboxes.map((h) => h.mesh);

    // --- REAL SOLID COLLISION WORLD (Trees, Buildings, Rocks, Fences, Pedestals, Signs, Poles) ---
    const CHAR_RADIUS = 0.56;
    const CHAR_HEIGHT = 2.15;
    const collisionWorld = new CollisionWorld(8);
    collisionWorld.addMany(worldEnv.colliders);
    collisionWorld.addMany(workshop.colliders);
    collisionWorld.addMany(digitalCity.colliders);
    collisionWorld.addMany(library.colliders);
    collisionWorld.addMany(expIsland.colliders);
    collisionWorld.addMany(storyHouse.colliders);
    collisionWorld.addMany(station.colliders);

    // --- REUSABLE CONTEXT-AWARE WORLD INTERACTIONS ---
    const worldInteractions: WorldInteraction[] = buildSceneInteractions(
      allHitboxes.map((h) => ({
        kind: h.kind,
        id: h.id,
        label: h.label,
        x: h.worldTarget.x,
        z: h.worldTarget.z,
      }))
    );

    const explorer = createExplorerCharacter(mats);
    const startChapter = getChapterById(stateRef.current.activeChapter);
    const startPos =
      stateRef.current.mode === 'intro'
        ? { x: 0.4, y: groundHeightAt(0.4, 22.0), z: 22.0 }
        : {
            x: startChapter.characterStop.x,
            y: groundHeightAt(startChapter.characterStop.x, startChapter.characterStop.z),
            z: startChapter.characterStop.z,
          };

    const charPos = new THREE.Vector3(startPos.x, startPos.y, startPos.z);
    const charVel = new THREE.Vector3();
    let charYaw = Math.PI;
    let prevCharYaw = charYaw;
    const charMachine = createCharacterMachine();

    explorer.root.position.copy(charPos);
    explorer.root.rotation.y = charYaw;
    scene.add(explorer.root);

    // --- CLICK-TO-WALK ANIMATED GROUND RING ---
    const walkMarkerMat = new THREE.MeshBasicMaterial({
      color: 0xf7c968,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const walkMarker = new THREE.Mesh(new THREE.RingGeometry(0.45, 0.72, 28), walkMarkerMat);
    walkMarker.rotation.x = -Math.PI / 2;
    walkMarker.renderOrder = 3;
    scene.add(walkMarker);
    let walkMarkerLife = 0;

    // --- POOLED FOOTSTEP & JUMP DUST PUFF PARTICLES ---
    interface DustPuff {
      mesh: THREE.Mesh;
      vel: THREE.Vector3;
      life: number;
      maxLife: number;
    }
    const dustPool: DustPuff[] = [];
    const dustGeo = new THREE.SphereGeometry(0.18, 7, 6);
    for (let i = 0; i < 18; i++) {
      const m = new THREE.Mesh(
        dustGeo,
        new THREE.MeshBasicMaterial({
          color: 0xf6eedf,
          transparent: true,
          opacity: 0,
          depthWrite: false,
        })
      );
      m.visible = false;
      scene.add(m);
      dustPool.push({ mesh: m, vel: new THREE.Vector3(), life: 0, maxLife: 0.55 });
    }
    let dustIdx = 0;
    const spawnDust = (x: number, y: number, z: number, count = 1, burst = 1) => {
      for (let c = 0; c < count; c++) {
        const p = dustPool[dustIdx % dustPool.length];
        dustIdx++;
        const ang = Math.random() * Math.PI * 2;
        p.mesh.position.set(
          x + (Math.random() - 0.5) * 0.35,
          y + 0.14,
          z + (Math.random() - 0.5) * 0.35
        );
        p.vel.set(
          Math.cos(ang) * 0.85 * burst,
          0.7 + Math.random() * 0.65 * burst,
          Math.sin(ang) * 0.85 * burst
        );
        p.life = 0.42 + Math.random() * 0.2;
        p.maxLife = p.life;
        p.mesh.scale.setScalar(0.55);
        p.mesh.visible = true;
      }
    };

    // --- CINEMATIC CAMERA SETUP (Preserved behavior!) ---
    const camera = new THREE.PerspectiveCamera(44, initialW / initialH, 0.25, 380);
    const camPos = new THREE.Vector3();
    const camLookAt = new THREE.Vector3();
    const desiredCamPos = new THREE.Vector3();
    const desiredLookAt = new THREE.Vector3();

    const meadowY = groundHeightAt(0.4, 22.0);
    if (stateRef.current.mode === 'intro') {
      camPos.set(-1.35, meadowY + 2.85, 29.4);
      camLookAt.set(-1.8, meadowY + 2.5, -14.0);
    } else {
      camPos.set(
        startChapter.cameraPosition.x,
        startChapter.cameraPosition.y,
        startChapter.cameraPosition.z
      );
      camLookAt.set(
        startChapter.cameraLookAt.x,
        startChapter.cameraLookAt.y,
        startChapter.cameraLookAt.z
      );
    }
    camera.position.copy(camPos);
    camera.lookAt(camLookAt);

    let orbitYaw = 0;
    let orbitPitch = 0.44;
    let orbitDist = 13.5;
    let mouseNdcX = 0;
    let mouseNdcY = 0;
    let isDragging = false;
    let dragMoved = false;
    let pointerDownX = 0;
    let pointerDownY = 0;
    let lastPointerX = 0;
    let lastPointerY = 0;

    // Pre-allocated scratch objects (zero per-frame GC allocations!)
    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();
    const camForward = new THREE.Vector3();
    const camRight = new THREE.Vector3();
    const moveDir = new THREE.Vector3();
    const worldUp = new THREE.Vector3(0, 1, 0);

    // Keyboard input state (Preserved!)
    const keys = new Set<string>();
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        document.activeElement &&
        ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement.tagName)
      ) {
        return;
      }
      const k = e.key.toLowerCase();
      keys.add(k);
      if (k === ' ' && stateRef.current.mode === 'exploring') {
        e.preventDefault();
        if (triggerCharacterJump(charMachine, 8.6)) {
          spawnDust(charPos.x, charPos.y, charPos.z, 5, 1.35);
          audioManager.playSFX('character-jump');
        }
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keys.delete(e.key.toLowerCase());
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    // Pointer interaction (orbit drag, hover tooltip, click-to-inspect & click-to-walk — preserved!)
    const domEl = renderer.domElement;
    let hoveredHitboxId: string | null = null;
    let lastNearbyKey = '';

    const updatePointerNdc = (clientX: number, clientY: number) => {
      const rect = domEl.getBoundingClientRect();
      pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      mouseNdcX = pointerNdc.x;
      mouseNdcY = pointerNdc.y;
    };

    const onPointerDown = (e: PointerEvent) => {
      if (e.button !== 0) return;
      isDragging = true;
      dragMoved = false;
      pointerDownX = e.clientX;
      pointerDownY = e.clientY;
      lastPointerX = e.clientX;
      lastPointerY = e.clientY;
      updatePointerNdc(e.clientX, e.clientY);
    };

    const onPointerMove = (e: PointerEvent) => {
      updatePointerNdc(e.clientX, e.clientY);

      if (isDragging) {
        const dx = e.clientX - lastPointerX;
        const dy = e.clientY - lastPointerY;
        lastPointerX = e.clientX;
        lastPointerY = e.clientY;

        if (Math.hypot(e.clientX - pointerDownX, e.clientY - pointerDownY) > 6) {
          dragMoved = true;
          if (stateRef.current.mode === 'exploring') {
            chapterFocusTimerRef.current = 0;
            orbitYaw -= dx * 0.0055;
            orbitPitch = THREE.MathUtils.clamp(orbitPitch + dy * 0.0042, 0.16, 1.05);
          }
        }
        return;
      }

      if (stateRef.current.mode === 'exploring') {
        raycaster.setFromCamera(pointerNdc, camera);
        const hits = raycaster.intersectObjects(hitboxMeshes, false);
        if (hits.length > 0) {
          const ud = hits[0].object.userData as {
            kind: SelectedWorldItem['kind'];
            id: string;
            label: string;
          };
          hoveredHitboxId = `${ud.kind}:${ud.id}`;
          domEl.style.cursor = 'pointer';
          setHoverLabel(ud.label);
          setHoverPos({ x: e.clientX, y: e.clientY });
        } else {
          hoveredHitboxId = null;
          domEl.style.cursor = 'grab';
          setHoverLabel(null);
        }
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      if (!isDragging) return;
      isDragging = false;
      if (dragMoved || stateRef.current.mode !== 'exploring') return;

      updatePointerNdc(e.clientX, e.clientY);
      raycaster.setFromCamera(pointerNdc, camera);

      const objHits = raycaster.intersectObjects(hitboxMeshes, false);
      if (objHits.length > 0) {
        const ud = objHits[0].object.userData as {
          kind: SelectedWorldItem['kind'];
          id: string;
          label: string;
        };
        const hitObj = allHitboxes.find((h) => h.mesh === objHits[0].object);
        if (hitObj) {
          const dx = charPos.x - hitObj.worldTarget.x;
          const dz = charPos.z - hitObj.worldTarget.z;
          const dist = Math.hypot(dx, dz) || 1;
          const standDist =
            ud.kind === 'building' || ud.kind === 'contact' || ud.kind === 'projects-gallery'
              ? 4.6
              : 2.9;
          const tx = hitObj.worldTarget.x + (dx / dist) * standDist;
          const tz = hitObj.worldTarget.z + (dz / dist) * standDist;
          if (isWalkablePosition(tx, tz)) {
            travelTargetRef.current = { x: tx, y: groundHeightAt(tx, tz), z: tz };
          }
        }
        transitionCharacterState(charMachine, 'pointing', true);
        if (ud.kind === 'story') {
          audioManager.playSFX('door-open');
        }
        stateRef.current.onSelectItem({ kind: ud.kind, id: ud.id, label: ud.label });
        return;
      }

      const terrainHits = raycaster.intersectObject(worldEnv.terrainMesh, false);
      if (terrainHits.length > 0) {
        const pt = terrainHits[0].point;
        if (isWalkablePosition(pt.x, pt.z)) {
          chapterFocusTimerRef.current = 0;
          travelTargetRef.current = { x: pt.x, y: groundHeightAt(pt.x, pt.z), z: pt.z };
          walkMarker.position.set(pt.x, groundHeightAt(pt.x, pt.z) + 0.08, pt.z);
          walkMarkerLife = 1.0;
          audioManager.playSFX('character-interact');
        }
      }
    };

    const onWheel = (e: WheelEvent) => {
      if (stateRef.current.mode !== 'exploring') return;
      chapterFocusTimerRef.current = 0;
      orbitDist = THREE.MathUtils.clamp(orbitDist + e.deltaY * 0.008, 7.5, 26.5);
    };

    domEl.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    domEl.addEventListener('wheel', onWheel, { passive: true });

    const onContextLost = (e: Event) => {
      e.preventDefault();
    };
    const onContextRestored = () => {
      renderer.setSize(
        container.clientWidth || window.innerWidth,
        container.clientHeight || window.innerHeight
      );
    };
    domEl.addEventListener('webglcontextlost', onContextLost);
    domEl.addEventListener('webglcontextrestored', onContextRestored);

    const resizeObserver = new ResizeObserver(() => {
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    resizeObserver.observe(container);

    // --- ANIMATION LOOP WITH TAB VISIBILITY PAUSE & SOFTWARE WEBGL FENCESYNC ---
    let disposed = false;
    let paused = document.hidden;
    let rafId = 0;
    let timeoutId = 0;
    let lastTime = performance.now();
    let elapsed = 0;
    let stridePhase = Math.PI * 0.65;
    let wasGrounded = true;
    let lastReactionSeq = -1;
    let lastInteractionSeq = pendingInteractionSeqRef.current;
    let readyNotified = false;
    let activeInteraction: WorldInteraction | null = null;
    let lastInteractionKey = '';
    let autoWalkBlockedTime = 0;
    let lastCollisionInfo: { hitId: string | null; hitCategory: string | null; hitCount: number } = {
      hitId: null,
      hitCategory: null,
      hitCount: 0,
    };
    let closeUpPreview = false;
    let customCamPose: { pos: [number, number, number]; look: [number, number, number] } | null = null;

    const executeInteraction = (ix: WorldInteraction) => {
      // Gently turn character toward the interacted landmark/sign/door
      const faceYaw = Math.atan2(ix.x - charPos.x, ix.z - charPos.z);
      charYaw = faceYaw;
      travelTargetRef.current = null;

      transitionCharacterState(charMachine, ix.animation, true);
      setCharacterExpressionOverride(charMachine, ix.expression, 1.8);
      audioManager.playSFX(ix.sfx);

      if (ix.action.kind === 'open-door') {
        if (ix.action.target === 'story-house') {
          storyHouse.triggerDoorOpen();
          audioManager.playSFX('door-open');
        }
        stateRef.current.onSelectItem({
          kind: ix.action.itemKind,
          id: ix.action.itemId,
          label: ix.label,
        });
      } else if (ix.action.kind === 'open-item') {
        stateRef.current.onSelectItem({
          kind: ix.action.itemKind,
          id: ix.action.itemId,
          label: ix.label,
        });
      } else if (ix.action.kind === 'show-note') {
        stateRef.current.onShowWorldNote?.({
          id: ix.id,
          title: ix.action.title,
          subtitle: ix.action.subtitle,
          body: ix.action.body,
          ctaLabel: ix.action.ctaLabel,
          ctaChapterId: ix.action.ctaChapterId,
        });
      }
    };

    // Lightweight diagnostic & QA hook (non-visual, used for automated physics/close-up tests)
    (window as unknown as Record<string, unknown>).__JOURNEY_CHAR__ = {
      getState: () => ({
        x: Number(charPos.x.toFixed(3)),
        y: Number(charPos.y.toFixed(3)),
        z: Number(charPos.z.toFixed(3)),
        yaw: Number(charYaw.toFixed(3)),
        animState: charMachine.current,
        expression: charMachine.expression,
        grounded: charMachine.grounded,
        colliderCount: collisionWorld.getColliderCount(),
        lastCollision: lastCollisionInfo,
        activeInteraction: activeInteraction
          ? { id: activeInteraction.id, promptText: activeInteraction.promptText, label: activeInteraction.label }
          : null,
      }),
      getColliders: () =>
        collisionWorld.getAllColliders().map((c) => ({
          id: c.id,
          kind: c.kind,
          x: c.x,
          z: c.z,
          category: c.category,
          radius: c.kind === 'cylinder' ? c.radius : Math.max(c.halfW, c.halfD),
        })),
      teleport: (x: number, z: number, yaw?: number) => {
        travelTargetRef.current = null;
        chapterFocusTimerRef.current = 0;
        charPos.set(x, groundHeightAt(x, z), z);
        if (typeof yaw === 'number') {
          charYaw = yaw;
          prevCharYaw = yaw;
        }
        explorer.root.position.copy(charPos);
        explorer.root.rotation.y = charYaw;
      },
      setExpression: (expr: CharacterExpression, duration = 4) => {
        setCharacterExpressionOverride(charMachine, expr, duration);
      },
      setCameraCloseUp: (enabled: boolean) => {
        closeUpPreview = enabled;
        customCamPose = null;
        if (enabled) {
          chapterFocusTimerRef.current = 0;
          const frontX = Math.sin(charYaw);
          const frontZ = Math.cos(charYaw);
          const sideX = Math.cos(charYaw);
          const sideZ = -Math.sin(charYaw);
          camPos.set(
            charPos.x + frontX * 2.85 + sideX * 0.65,
            charPos.y + 1.88,
            charPos.z + frontZ * 2.85 + sideZ * 0.65
          );
          camLookAt.set(charPos.x, charPos.y + 1.54, charPos.z);
          camera.position.copy(camPos);
          camera.lookAt(camLookAt);
        }
      },
      setCameraView: (pos: [number, number, number] | null, look?: [number, number, number]) => {
        if (!pos || !look) {
          customCamPose = null;
          return;
        }
        closeUpPreview = false;
        chapterFocusTimerRef.current = 0;
        customCamPose = { pos, look };
        camPos.set(pos[0], pos[1], pos[2]);
        camLookAt.set(look[0], look[1], look[2]);
        camera.position.copy(camPos);
        camera.lookAt(camLookAt);
      },
      stepMoveTest: (dx: number, dz: number, steps = 12) => {
        let totalHits = 0;
        let lastHitCat: string | null = null;
        let lastHitId: string | null = null;
        for (let i = 0; i < steps; i++) {
          const res = collisionWorld.resolveCapsuleMove(
            charPos.x,
            charPos.z,
            charPos.x + dx / steps,
            charPos.z + dz / steps,
            charPos.y,
            CHAR_RADIUS,
            CHAR_HEIGHT,
            isWalkablePosition
          );
          charPos.x = res.x;
          charPos.z = res.z;
          charPos.y = groundHeightAt(res.x, res.z);
          totalHits += res.hitCount;
          if (res.hitCategory) lastHitCat = res.hitCategory;
          if (res.hitId) lastHitId = res.hitId;
        }
        explorer.root.position.copy(charPos);
        lastCollisionInfo = { hitId: lastHitId, hitCategory: lastHitCat, hitCount: totalHits };
        return {
          x: Number(charPos.x.toFixed(3)),
          z: Number(charPos.z.toFixed(3)),
          totalHits,
          lastHitCat,
          lastHitId,
        };
      },
      triggerActiveInteraction: () => {
        if (!activeInteraction) return false;
        executeInteraction(activeInteraction);
        return true;
      },
    };

    const afterDraw = (next: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (typeof gl.fenceSync !== 'function') {
        timeoutId = window.setTimeout(() => {
          if (!disposed && !paused) rafId = requestAnimationFrame(next);
        }, 80);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      if (!sync) {
        timeoutId = window.setTimeout(() => {
          if (!disposed && !paused) rafId = requestAnimationFrame(next);
        }, 80);
        return;
      }
      gl.flush();
      const poll = () => {
        if (disposed || paused) {
          gl.deleteSync(sync);
          return;
        }
        const status = gl.clientWaitSync(sync, 0, 0);
        if (status === gl.ALREADY_SIGNALED || status === gl.CONDITION_SATISFIED) {
          gl.deleteSync(sync);
          timeoutId = window.setTimeout(() => {
            if (!disposed && !paused) rafId = requestAnimationFrame(next);
          }, 80);
        } else {
          timeoutId = window.setTimeout(poll, 16);
        }
      };
      poll();
    };

    const tick = () => {
      if (disposed || paused) return;

      const now = performance.now();
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      elapsed += dt;

      const cur = stateRef.current;

      // Subtle per-chapter lighting & atmospheric mood harmony
      const mood = CHAPTER_MOOD_COLORS[cur.activeChapter] ?? CHAPTER_MOOD_COLORS.overview;
      targetFogColor.setHex(mood.fog);
      targetSunColor.setHex(mood.sun);
      targetRimColor.setHex(mood.rim);
      const moodLerp = 1 - Math.exp(-2.2 * dt);
      fog.color.lerp(targetFogColor, moodLerp);
      sunLight.color.lerp(targetSunColor, moodLerp);
      rimLight.color.lerp(targetRimColor, moodLerp);

      if (
        pendingReactionRef.current &&
        pendingReactionRef.current.seq !== lastReactionSeq
      ) {
        lastReactionSeq = pendingReactionRef.current.seq;
        transitionCharacterState(charMachine, pendingReactionRef.current.state, true);
        if (pendingReactionRef.current.state === 'waving') {
          audioManager.playSFX('character-wave');
        } else if (pendingReactionRef.current.state === 'farewell') {
          audioManager.playSFX('station-arrival');
        } else if (pendingReactionRef.current.state === 'celebrating') {
          audioManager.playSFX('character-celebrate');
        }
      }

      if (pendingInteractionSeqRef.current !== lastInteractionSeq) {
        lastInteractionSeq = pendingInteractionSeqRef.current;
        if (activeInteraction && cur.mode === 'exploring') {
          executeInteraction(activeInteraction);
        }
      }

      // --- CHARACTER MOVEMENT WITH SOLID COLLISION & SMOOTH DIAGONAL WALL SLIDING ---
      let speed = 0;
      const oldX = charPos.x;
      const oldZ = charPos.z;
      const footY = charPos.y + charMachine.airY;

      if (cur.mode === 'exploring') {
        const forwardInput =
          (keys.has('w') || keys.has('arrowup') ? 1 : 0) -
          (keys.has('s') || keys.has('arrowdown') ? 1 : 0);
        const rightInput =
          (keys.has('d') || keys.has('arrowright') ? 1 : 0) -
          (keys.has('a') || keys.has('arrowleft') ? 1 : 0);

        if (forwardInput !== 0 || rightInput !== 0) {
          travelTargetRef.current = null;
          chapterFocusTimerRef.current = 0;
          autoWalkBlockedTime = 0;

          camera.getWorldDirection(camForward);
          camForward.y = 0;
          if (camForward.lengthSq() < 0.0001) camForward.set(0, 0, -1);
          camForward.normalize();
          camRight.crossVectors(camForward, worldUp).normalize();

          moveDir.set(0, 0, 0);
          moveDir.addScaledVector(camForward, forwardInput);
          moveDir.addScaledVector(camRight, rightInput);
          if (moveDir.lengthSq() > 0.001) {
            moveDir.normalize();
            const isSprinting = keys.has('shift');
            const maxSpeed = isSprinting ? 8.8 : 5.4;
            const nx = charPos.x + moveDir.x * maxSpeed * dt;
            const nz = charPos.z + moveDir.z * maxSpeed * dt;

            const moveRes = collisionWorld.resolveCapsuleMove(
              oldX,
              oldZ,
              nx,
              nz,
              footY,
              CHAR_RADIUS,
              CHAR_HEIGHT,
              isWalkablePosition
            );
            charPos.x = moveRes.x;
            charPos.z = moveRes.z;
            charPos.y = groundHeightAt(moveRes.x, moveRes.z);

            if (moveRes.hitCount > 0) {
              lastCollisionInfo = {
                hitId: moveRes.hitId,
                hitCategory: moveRes.hitCategory,
                hitCount: moveRes.hitCount,
              };
            }

            const movedDx = charPos.x - oldX;
            const movedDz = charPos.z - oldZ;
            const movedDist = Math.hypot(movedDx, movedDz);
            // Smoothly face movement direction (or slide direction when gliding past an obstacle)
            const faceX = movedDist > 0.004 ? movedDx : moveDir.x;
            const faceZ = movedDist > 0.004 ? movedDz : moveDir.z;
            const targetYaw = Math.atan2(faceX, faceZ);
            charYaw += shortestAngleDelta(charYaw, targetYaw) * (1 - Math.exp(-12 * dt));
            speed = movedDist / dt;
          }
        } else if (travelTargetRef.current) {
          const target = travelTargetRef.current;
          const distToTarget = Math.hypot(target.x - charPos.x, target.z - charPos.z);

          if (distToTarget < 0.35) {
            travelTargetRef.current = null;
            autoWalkBlockedTime = 0;
            transitionCharacterState(charMachine, 'discovering', true);
            setCharacterExpressionOverride(charMachine, 'happy', 1.6);
            audioManager.playSFX('character-celebrate');
          } else {
            const steer = collisionWorld.computeAvoidanceDirection(
              charPos.x,
              charPos.z,
              target.x,
              target.z,
              footY,
              CHAR_RADIUS,
              CHAR_HEIGHT,
              isWalkablePosition
            );
            const desiredSpeed = distToTarget > 9 ? 8.4 : 6.4;
            const stepLen = Math.min(distToTarget, desiredSpeed * dt);
            const nx = charPos.x + steer.dirX * stepLen;
            const nz = charPos.z + steer.dirZ * stepLen;

            const moveRes = collisionWorld.resolveCapsuleMove(
              oldX,
              oldZ,
              nx,
              nz,
              footY,
              CHAR_RADIUS,
              CHAR_HEIGHT,
              isWalkablePosition
            );
            charPos.x = moveRes.x;
            charPos.z = moveRes.z;
            charPos.y = groundHeightAt(moveRes.x, moveRes.z);

            const movedDx = charPos.x - oldX;
            const movedDz = charPos.z - oldZ;
            const movedDist = Math.hypot(movedDx, movedDz);
            speed = movedDist / dt;

            if (movedDist > 0.003) {
              const targetYaw = Math.atan2(movedDx, movedDz);
              charYaw += shortestAngleDelta(charYaw, targetYaw) * (1 - Math.exp(-10 * dt));
              autoWalkBlockedTime = 0;
            } else {
              autoWalkBlockedTime += dt;
              if (autoWalkBlockedTime > 0.45) {
                travelTargetRef.current = null;
                autoWalkBlockedTime = 0;
              }
            }
          }
        }
      } else {
        charPos.set(0.4, meadowY, 22.0);
        charYaw = dampValue(charYaw, Math.PI + 0.16, 4, dt);
      }

      // Feed live explorer world position into reactive grass & wildflower wind shader!
      mats.characterPosUniform.value.copy(charPos);

      charVel.set((charPos.x - oldX) / dt, 0, (charPos.z - oldZ) / dt);
      const turnRate = shortestAngleDelta(prevCharYaw, charYaw) / dt;
      prevCharYaw = charYaw;

      // Evaluate single highest-priority contextual interaction in range
      const bestIx =
        cur.mode === 'exploring'
          ? findBestInteraction(charPos.x, charPos.z, worldInteractions)
          : null;
      activeInteraction = bestIx ? bestIx.interaction : null;

      const ixKey = activeInteraction ? activeInteraction.id : '';
      if (ixKey !== lastInteractionKey) {
        lastInteractionKey = ixKey;
        cur.onActiveInteractionChange?.(
          bestIx
            ? {
                id: bestIx.interaction.id,
                type: bestIx.interaction.type,
                label: bestIx.interaction.label,
                promptText: bestIx.interaction.promptText,
                distance: bestIx.distance,
              }
            : null
        );
      }

      const pose = stepCharacterMachine(
        charMachine,
        dt,
        speed,
        cur.reducedMotion,
        turnRate,
        Boolean(activeInteraction)
      );

      if (!wasGrounded && charMachine.grounded) {
        spawnDust(charPos.x, charPos.y, charPos.z, 6, 1.45);
        audioManager.playSFX('character-land', {
          surface: detectSurfaceAt(charPos.x, charPos.z),
        });
      }
      wasGrounded = charMachine.grounded;

      // Synchronize footsteps directly with walking/running/sprinting leg stride cadence
      if (charMachine.grounded && speed > 0.45) {
        const isSprinting = speed > 7.8;
        const isRunning = speed > 4.6;
        const strideFreq = isSprinting ? 13.6 : isRunning ? 11.2 : 7.5;
        stridePhase += dt * strideFreq;
        if (stridePhase >= Math.PI) {
          stridePhase %= Math.PI;
          spawnDust(charPos.x, charPos.y, charPos.z, isRunning ? 2 : 1, isSprinting ? 1.05 : 0.85);
          audioManager.playFootstep(detectSurfaceAt(charPos.x, charPos.z), isRunning);
        }
      } else {
        stridePhase = Math.PI * 0.65;
      }

      let nearestHitbox: InteractableHitbox | null = null;
      let nearestDist = 4.6;
      for (const hb of allHitboxes) {
        const d = Math.hypot(charPos.x - hb.worldTarget.x, charPos.z - hb.worldTarget.z);
        const isHovered = hoveredHitboxId === `${hb.kind}:${hb.id}`;
        if (hb.glowRing) {
          const mat = hb.glowRing.material as THREE.MeshBasicMaterial;
          const proximity = Math.max(0, 1 - d / 8.5);
          const pulse = 0.5 + 0.5 * Math.sin(elapsed * 3.4);
          mat.opacity = isHovered ? 0.88 : 0.24 + proximity * 0.45 + pulse * 0.08;
          const s = isHovered ? 1.07 : 1 + proximity * 0.04;
          hb.glowRing.scale.set(s, s, 1);
        }
        if (d < nearestDist) {
          nearestDist = d;
          nearestHitbox = hb;
        }
      }

      let headLookYaw = 0;
      if (activeInteraction && cur.mode === 'exploring') {
        const toIxYaw = Math.atan2(
          activeInteraction.x - charPos.x,
          activeInteraction.z - charPos.z
        );
        headLookYaw = THREE.MathUtils.clamp(shortestAngleDelta(charYaw, toIxYaw), -0.68, 0.68);
      } else if (nearestHitbox && cur.mode === 'exploring') {
        const toExhibitYaw = Math.atan2(
          nearestHitbox.worldTarget.x - charPos.x,
          nearestHitbox.worldTarget.z - charPos.z
        );
        headLookYaw = THREE.MathUtils.clamp(shortestAngleDelta(charYaw, toExhibitYaw), -0.68, 0.68);
      }

      const nearbyKey = nearestHitbox ? `${nearestHitbox.kind}:${nearestHitbox.id}` : '';
      if (nearbyKey !== lastNearbyKey) {
        lastNearbyKey = nearbyKey;
        cur.onNearbyItemChange?.(
          nearestHitbox
            ? {
                kind: nearestHitbox.kind as SelectedWorldItem['kind'],
                id: nearestHitbox.id,
                label: nearestHitbox.label,
              }
            : null
        );
      }

      explorer.root.position.copy(charPos);
      explorer.root.rotation.y = charYaw;
      explorer.applyPose(pose, headLookYaw, 0);

      if (walkMarkerLife > 0) {
        walkMarkerLife = Math.max(0, walkMarkerLife - dt * 1.45);
        const s = 0.75 + (1 - walkMarkerLife) * 0.85;
        walkMarker.scale.set(s, s, 1);
        walkMarkerMat.opacity = walkMarkerLife * 0.78;
      } else {
        walkMarkerMat.opacity = 0;
      }

      for (const p of dustPool) {
        if (p.life > 0) {
          p.life -= dt;
          if (p.life <= 0) {
            p.mesh.visible = false;
          } else {
            p.mesh.position.addScaledVector(p.vel, dt);
            p.vel.multiplyScalar(Math.exp(-2.8 * dt));
            const frac = p.life / p.maxLife;
            p.mesh.scale.setScalar(0.55 + (1 - frac) * 1.15);
            (p.mesh.material as THREE.MeshBasicMaterial).opacity = frac * 0.55;
          }
        }
      }

      if (!cur.reducedMotion) {
        worldEnv.update(elapsed, dt, charPos, charVel, collisionWorld);
        workshop.update(elapsed, dt);
        digitalCity.update(elapsed, dt);
        library.update(elapsed, dt);
        expIsland.update(elapsed, dt);
        storyHouse.update(elapsed, dt);
        station.update(elapsed, dt);
      }

      // --- CINEMATIC 3D CAMERA SOLVER (Preserved!) ---
      const smoothLambda = cur.reducedMotion ? 40 : 4.8;
      const parallaxX = cur.reducedMotion ? 0 : mouseNdcX * 0.65;
      const parallaxY = cur.reducedMotion ? 0 : mouseNdcY * 0.35;

      if (customCamPose) {
        desiredCamPos.set(customCamPose.pos[0], customCamPose.pos[1], customCamPose.pos[2]);
        desiredLookAt.set(customCamPose.look[0], customCamPose.look[1], customCamPose.look[2]);
      } else if (closeUpPreview) {
        // Diagnostic front-3/4 close-up framing for visual inspection of Character 2.0
        const frontX = Math.sin(charYaw);
        const frontZ = Math.cos(charYaw);
        const sideX = Math.cos(charYaw);
        const sideZ = -Math.sin(charYaw);
        desiredCamPos.set(
          charPos.x + frontX * 2.85 + sideX * 0.65,
          charPos.y + 1.88,
          charPos.z + frontZ * 2.85 + sideZ * 0.65
        );
        desiredLookAt.set(charPos.x, charPos.y + 1.54, charPos.z);
      } else if (cur.mode === 'intro') {
        desiredCamPos.set(
          -1.35 + parallaxX * 0.9,
          meadowY + 2.85 + parallaxY * 0.45 + Math.sin(elapsed * 0.6) * 0.08,
          29.4
        );
        desiredLookAt.set(-1.8 + parallaxX * 0.6, meadowY + 2.55, -14.0);
      } else if (cur.selectedItem) {
        const focus = getFocusPoseForItem(cur.selectedItem);
        if (focus) {
          desiredCamPos.set(focus.camPos.x + parallaxX, focus.camPos.y + parallaxY, focus.camPos.z);
          desiredLookAt.set(focus.lookAt.x, focus.lookAt.y, focus.lookAt.z);
        }
      } else if (chapterFocusTimerRef.current > 0 || !cur.cameraFollowCharacter) {
        if (chapterFocusTimerRef.current > 0) {
          chapterFocusTimerRef.current = Math.max(0, chapterFocusTimerRef.current - dt);
        }
        const ch = getChapterById(cur.activeChapter);
        desiredCamPos.set(
          ch.cameraPosition.x + parallaxX,
          ch.cameraPosition.y + parallaxY,
          ch.cameraPosition.z
        );
        desiredLookAt.set(ch.cameraLookAt.x, ch.cameraLookAt.y, ch.cameraLookAt.z);
      } else {
        const horiz = Math.cos(orbitPitch) * orbitDist;
        const vert = Math.sin(orbitPitch) * orbitDist;
        const lookAheadX = charVel.x * 0.32;
        const lookAheadZ = charVel.z * 0.32;

        desiredCamPos.set(
          charPos.x + Math.sin(orbitYaw) * horiz + lookAheadX * 0.45 + parallaxX * 0.7,
          charPos.y + 1.8 + vert + parallaxY * 0.3,
          charPos.z + Math.cos(orbitYaw) * horiz + lookAheadZ * 0.45
        );
        desiredLookAt.set(
          charPos.x + lookAheadX,
          charPos.y + 1.9,
          charPos.z + lookAheadZ
        );
      }

      const camGround = groundHeightAt(desiredCamPos.x, desiredCamPos.z);
      if (desiredCamPos.y < camGround + 1.55) {
        desiredCamPos.y = camGround + 1.55;
      }

      camPos.x = dampValue(camPos.x, desiredCamPos.x, smoothLambda, dt);
      camPos.y = dampValue(camPos.y, desiredCamPos.y, smoothLambda, dt);
      camPos.z = dampValue(camPos.z, desiredCamPos.z, smoothLambda, dt);

      camLookAt.x = dampValue(camLookAt.x, desiredLookAt.x, smoothLambda + 1.5, dt);
      camLookAt.y = dampValue(camLookAt.y, desiredLookAt.y, smoothLambda + 1.5, dt);
      camLookAt.z = dampValue(camLookAt.z, desiredLookAt.z, smoothLambda + 1.5, dt);

      camera.position.copy(camPos);
      camera.lookAt(camLookAt);

      if (cur.mode === 'exploring' && speed > 0.4) {
        for (const ch of CHAPTERS) {
          if (ch.id === 'overview') continue;
          if (Math.hypot(charPos.x - ch.worldAnchor.x, charPos.z - ch.worldAnchor.z) < 10.5) {
            cur.onReachChapter(ch.id);
            break;
          }
        }
      }

      renderer.render(scene, camera);

      if (!readyNotified) {
        readyNotified = true;
        cur.onSceneReady();
      }

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        rafId = requestAnimationFrame(tick);
      }
    };

    const onVisibilityChange = () => {
      if (document.hidden) {
        paused = true;
        cancelAnimationFrame(rafId);
        window.clearTimeout(timeoutId);
      } else if (!disposed) {
        paused = false;
        lastTime = performance.now();
        rafId = requestAnimationFrame(tick);
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    if (!paused) {
      rafId = requestAnimationFrame(tick);
    }

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      window.clearTimeout(timeoutId);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      resizeObserver.disconnect();
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      domEl.removeEventListener('pointerdown', onPointerDown);
      domEl.removeEventListener('wheel', onWheel);
      domEl.removeEventListener('webglcontextlost', onContextLost);
      domEl.removeEventListener('webglcontextrestored', onContextRestored);
      delete (window as unknown as Record<string, unknown>).__JOURNEY_CHAR__;

      scene.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const mesh = obj as THREE.Mesh;
          mesh.geometry?.dispose();
          const m = mesh.material;
          if (Array.isArray(m)) {
            m.forEach((mat) => mat.dispose());
          } else if (m) {
            m.dispose();
          }
        }
      });
      mats.dispose();
      envTarget.dispose();
      pmrem.dispose();
      renderer.dispose();
    };
  }, [onWebGLFailed]);

  return (
    <div className="fixed inset-0 w-full h-full overflow-hidden select-none">
      <div
        ref={mountRef}
        data-testid="world-3d-canvas"
        aria-label="Interactive 3D portfolio archipelago world"
        className="w-full h-full"
      />
      {hoverLabel && mode === 'exploring' && (
        <div
          className="fixed z-30 pointer-events-none px-3 py-1.5 rounded-lg bg-[#121A24]/94 text-[#FAF6EE] text-xs font-semibold border border-[#F2BE63]/35 shadow-xl -translate-x-1/2 -translate-y-[145%] tracking-tight"
          style={{ left: hoverPos.x, top: hoverPos.y }}
        >
          {hoverLabel}
        </div>
      )}
    </div>
  );
}
