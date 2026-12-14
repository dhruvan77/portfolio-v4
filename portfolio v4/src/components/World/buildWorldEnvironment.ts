import * as THREE from 'three';
import { CHAPTERS } from '../../data/portfolioData';
import { groundHeightAt, isWalkablePosition } from '../../utils/worldMath';
import {
  addContactShadow,
  createHangingLantern3D,
  createStylizedFoliageGeometry,
  createWindSwayMaterial,
  type WorldMaterials,
} from '../../scenes/materials';
import { createHyperRealisticWater } from '../../scenes/waterShader';

import {
  createCylinderCollider,
  createOBBCollider,
  type CollisionWorld,
  type WorldCollider,
} from '../../physics/collisionSystem';

export interface InteractiveBallProp {
  mesh: THREE.Mesh;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  radius: number;
}

export interface AnimatedWorldEnvironment {
  group: THREE.Group;
  terrainMesh: THREE.Mesh;
  interactiveBalls: InteractiveBallProp[];
  colliders: WorldCollider[];
  update: (
    time: number,
    dt: number,
    characterPos?: THREE.Vector3,
    characterVel?: THREE.Vector3,
    collisionWorld?: CollisionWorld
  ) => void;
}

/**
 * Creates a natural 3-blade crossed arched grass tuft BufferGeometry with baked
 * bottom-to-top AO shading (deep emerald roots -> warm sunlit blade tips).
 */
function createGrassTuftGeometry(): THREE.BufferGeometry {
  const positions: number[] = [];
  const colors: number[] = [];
  const normals: number[] = [];

  const cRoot = new THREE.Color(0.45, 0.62, 0.42);
  const cTip = new THREE.Color(1.08, 1.14, 0.88);

  const bladeAngles = [0, 1.05, 2.1, 3.3, 4.4, 5.4];
  bladeAngles.forEach((ang, i) => {
    const cos = Math.cos(ang);
    const sin = Math.sin(ang);
    const h = 0.42 + (i % 3) * 0.14;
    const w = 0.085;
    const bend = 0.16 + (i % 2) * 0.08;
    const ox = cos * 0.06;
    const oz = sin * 0.06;

    // Left base, right base, arched tip (front & back double-sided via 2 tris or side)
    const lx = ox - sin * w;
    const lz = oz + cos * w;
    const rx = ox + sin * w;
    const rz = oz - cos * w;
    const tx = ox + cos * bend;
    const tz = oz + sin * bend;

    positions.push(lx, 0, lz, rx, 0, rz, tx, h, tz);
    colors.push(cRoot.r, cRoot.g, cRoot.b, cRoot.r, cRoot.g, cRoot.b, cTip.r, cTip.g, cTip.b);
    normals.push(0, 0.9, 0.4, 0, 0.9, 0.4, 0, 1, 0);

    // Back face so grass is always rich from any camera orbit
    positions.push(rx, 0, rz, lx, 0, lz, tx, h, tz);
    colors.push(cRoot.r, cRoot.g, cRoot.b, cRoot.r, cRoot.g, cRoot.b, cTip.r, cTip.g, cTip.b);
    normals.push(0, 0.9, -0.4, 0, 0.9, -0.4, 0, 1, 0);
  });

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  return geo;
}

/**
 * Builds the living golden-hour 3D animated archipelago:
 * - Rich animated-film sky dome with golden sun halo, distant misty mountain/archipelago horizon ring & floating sky islands
 * - Sculpted rolling terrain with deep emerald hills, sunlit crests, coastal sand & mossy cliffs
 * - Animated shimmering ocean with moving ripple bump map & shoreline foam rings
 * - Multi-part stylized 3D trees with smooth baked-AO foliage lobes + real-time wind sway shader
 * - Lush roadside bushes, arched swaying meadow grass tufts & wildflowers
 * - Handcrafted hilltop rail fences, trailside wooden lanterns, signpost, compass hearth & kickable meadow balls
 * - Drifting volumetric clouds, floating sunlit pollen particles & soaring seabirds
 */
export function buildWorldEnvironment(mats: WorldMaterials): AnimatedWorldEnvironment {
  const group = new THREE.Group();
  group.name = 'WorldEnvironment';

  // --- GOLDEN-HOUR ANIMATED-FILM SKY DOME (Richer Cobalt Zenith -> Apricot-Gold Horizon) ---
  const skyCanvas = document.createElement('canvas');
  skyCanvas.width = 64;
  skyCanvas.height = 512;
  const sCtx = skyCanvas.getContext('2d')!;
  const grad = sCtx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0.0, '#275CB3');
  grad.addColorStop(0.22, '#4E91D6');
  grad.addColorStop(0.42, '#92C1E8');
  grad.addColorStop(0.56, '#F2CCA6');
  grad.addColorStop(0.7, '#F2A972');
  grad.addColorStop(1.0, '#DFA483');
  sCtx.fillStyle = grad;
  sCtx.fillRect(0, 0, 64, 512);
  const skyTex = new THREE.CanvasTexture(skyCanvas);
  skyTex.colorSpace = THREE.SRGBColorSpace;
  mats.textures.push(skyTex);

  const skyDome = new THREE.Mesh(
    new THREE.SphereGeometry(240, 28, 18),
    new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, fog: false })
  );
  group.add(skyDome);

  // Glowing golden sun halo in northern-eastern golden-hour sky
  const sunSprite = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: mats.particleGlowTex,
      color: 0xffdf9e,
      transparent: true,
      opacity: 0.78,
      depthWrite: false,
      fog: false,
    })
  );
  sunSprite.position.set(60, 48, -108);
  sunSprite.scale.set(48, 48, 1);
  group.add(sunSprite);

  // --- DISTANT HORIZON MOUNTAIN & ISLET SILHOUETTE RING (Atmospheric Cinematic Depth!) ---
  const distantMountainMat = new THREE.MeshStandardMaterial({
    color: 0x6f8eb0,
    roughness: 0.96,
    metalness: 0.0,
  });
  const distantPeakMat = new THREE.MeshStandardMaterial({
    color: 0x8ca6c2,
    roughness: 0.94,
    metalness: 0.0,
  });
  const horizonRing = new THREE.Group();
  const mountainCount = 16;
  for (let m = 0; m < mountainCount; m++) {
    const a = (m / mountainCount) * Math.PI * 2 + 0.18;
    const dist = 128 + (m % 3) * 14;
    const mx = Math.cos(a) * dist;
    const mz = Math.sin(a) * dist - 8;
    const peakH = 11 + ((m * 19) % 14);
    const peakR = 16 + ((m * 13) % 12);

    const ridge = new THREE.Mesh(
      new THREE.ConeGeometry(peakR, peakH, 7),
      m % 2 === 0 ? distantMountainMat : distantPeakMat
    );
    ridge.position.set(mx, peakH * 0.42 - 1.5, mz);
    ridge.scale.set(1.35, 1, 0.85);
    ridge.rotation.y = a + m * 0.4;
    horizonRing.add(ridge);

    // Secondary shoulder crag for organic non-triangular mountain silhouette
    const shoulder = new THREE.Mesh(
      new THREE.DodecahedronGeometry(peakR * 0.52, 0),
      distantMountainMat
    );
    shoulder.position.set(
      mx + Math.cos(a + 0.12) * peakR * 0.65,
      peakH * 0.22 - 1.5,
      mz + Math.sin(a + 0.12) * peakR * 0.65
    );
    shoulder.scale.set(1.3, 0.55, 1.0);
    horizonRing.add(shoulder);
  }
  group.add(horizonRing);

  // --- SCULPTED ARCHIPELAGO TERRAIN WITH DEEP, RICH ANIMATED-FILM COLOR GRADING ---
  const terrainGeo = new THREE.PlaneGeometry(132, 132, 96, 96);
  terrainGeo.rotateX(-Math.PI / 2);

  const posAttr = terrainGeo.attributes.position;
  const colors = new Float32Array(posAttr.count * 3);
  const cSand = new THREE.Color(0xdcb882);
  const cGrassLow = new THREE.Color(0x3a6f31);
  const cGrassMid = new THREE.Color(0x528d3b);
  const cGrassSunlit = new THREE.Color(0x7ca644);
  const cCliff = new THREE.Color(0x69645c);
  const cSeabed = new THREE.Color(0x1b526e);
  const tmpColor = new THREE.Color();

  for (let i = 0; i < posAttr.count; i++) {
    const vx = posAttr.getX(i);
    const vz = posAttr.getZ(i);
    const vy = groundHeightAt(vx, vz);
    posAttr.setY(i, vy);

    if (vy < -0.45) {
      tmpColor.copy(cSeabed);
    } else if (vy < 0.22) {
      const t = (vy + 0.45) / 0.67;
      tmpColor.copy(cSeabed).lerp(cSand, t);
    } else if (vy < 0.52) {
      const t = (vy - 0.22) / 0.3;
      tmpColor.copy(cSand).lerp(cGrassLow, t);
    } else {
      const hillTint = Math.min(1, Math.max(0, (vy - 0.52) / 1.15));
      const patch = Math.sin(vx * 0.22) * Math.cos(vz * 0.22) * 0.5 + 0.5;
      const micro = Math.sin(vx * 0.55 - vz * 0.45) * 0.5 + 0.5;
      tmpColor.copy(cGrassLow).lerp(cGrassMid, patch * 0.72 + hillTint * 0.28);
      tmpColor.lerp(cGrassSunlit, hillTint * 0.45 + micro * 0.08);
      if (Math.hypot(vx - 32, vz - 3) < 11.5 && vy > 0.7) {
        tmpColor.lerp(cCliff, 0.28);
      }
    }

    colors[i * 3] = tmpColor.r;
    colors[i * 3 + 1] = tmpColor.g;
    colors[i * 3 + 2] = tmpColor.b;
  }

  terrainGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  terrainGeo.computeVertexNormals();

  const terrainMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.91,
    metalness: 0.02,
  });

  const terrainMesh = new THREE.Mesh(terrainGeo, terrainMat);
  terrainMesh.receiveShadow = true;
  terrainMesh.name = 'ArchipelagoTerrain';
  group.add(terrainMesh);

  // --- HYPER-REALISTIC GERSTNER WAVE OCEAN WITH DEPTH ABSORPTION, CAUSTICS & FRESNEL ---
  const hyperWater = createHyperRealisticWater(mats);
  group.add(hyperWater.mesh);

  // --- DISTANT FLOATING SKY ISLANDS (Organic Multi-Crag Silhouettes Framing the Horizon!) ---
  const skyIslands: Array<{ group: THREE.Group; baseY: number; phase: number; rotor?: THREE.Object3D }> = [];
  const skyIslandSpecs = [
    { x: -38, y: 21, z: -74, s: 1.45, hasWindmill: true },
    { x: 42, y: 26, z: -84, s: 1.75, hasWindmill: false },
    { x: -64, y: 18, z: -32, s: 1.2, hasWindmill: false },
    { x: 68, y: 19, z: -38, s: 1.35, hasWindmill: true },
    { x: -2, y: 31, z: -102, s: 2.15, hasWindmill: false },
  ];

  const skyTreeGeo = createStylizedFoliageGeometry(0.95);
  const skyTreeMat = new THREE.MeshStandardMaterial({
    color: 0x569644,
    vertexColors: true,
    roughness: 0.82,
  });
  skyIslandSpecs.forEach((spec, idx) => {
    const ig = new THREE.Group();
    ig.position.set(spec.x, spec.y, spec.z);

    const mainCrag = new THREE.Mesh(new THREE.DodecahedronGeometry(3.4, 0), mats.stoneSlate);
    mainCrag.scale.set(1.15, 1.25, 1.05);
    mainCrag.position.y = -2.2;
    ig.add(mainCrag);

    const spireTip = new THREE.Mesh(new THREE.DodecahedronGeometry(1.8, 0), mats.stoneSlate);
    spireTip.scale.set(0.85, 1.6, 0.85);
    spireTip.position.set(0.3, -4.4, -0.2);
    ig.add(spireTip);

    [-2.2, 2.1].forEach((ox, ci) => {
      const sideCrag = new THREE.Mesh(new THREE.DodecahedronGeometry(1.75, 0), mats.stoneWarm);
      sideCrag.scale.set(1.0, 0.9, 0.95);
      sideCrag.position.set(ox, -1.2 - ci * 0.4, ci === 0 ? 0.9 : -0.8);
      ig.add(sideCrag);
    });

    const cap = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 3.7, 0.95, 12), mats.sageGreen);
    cap.position.y = 0.25;
    ig.add(cap);
    const mound = new THREE.Mesh(
      new THREE.SphereGeometry(2.6, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.45),
      mats.sageGreen
    );
    mound.scale.set(1.2, 0.45, 1.1);
    mound.position.set(-0.4, 0.65, 0.2);
    ig.add(mound);

    for (let t = 0; t < 3; t++) {
      const a = (t / 3) * Math.PI * 2 + idx;
      const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.24, 1.2, 7), mats.woodDark);
      tr.position.set(Math.cos(a) * 2.1, 1.4, Math.sin(a) * 2.1);
      ig.add(tr);
      const lf = new THREE.Mesh(skyTreeGeo, skyTreeMat);
      lf.position.set(Math.cos(a) * 2.1, 2.35, Math.sin(a) * 2.1);
      ig.add(lf);
    }

    let rotor: THREE.Object3D | undefined;
    if (spec.hasWindmill) {
      const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 1.0, 3.2, 10), mats.plasterCream);
      tower.position.set(0, 2.4, 0);
      ig.add(tower);
      const roof = new THREE.Mesh(new THREE.ConeGeometry(0.98, 1.25, 10), mats.terracotta);
      roof.position.set(0, 4.5, 0);
      ig.add(roof);

      const rot = new THREE.Group();
      rot.position.set(0, 3.4, 0.9);
      for (let b = 0; b < 4; b++) {
        const blade = new THREE.Mesh(new THREE.BoxGeometry(0.28, 2.4, 0.08), mats.woodWarm);
        const a = (b / 4) * Math.PI * 2;
        blade.position.set(Math.cos(a) * 1.15, Math.sin(a) * 1.15, 0);
        blade.rotation.z = a + Math.PI / 2;
        rot.add(blade);
      }
      ig.add(rot);
      rotor = rot;
    } else {
      const keep = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 1.0, 2.8, 10), mats.plasterCream);
      keep.position.set(0, 2.2, 0);
      ig.add(keep);
      const spire = new THREE.Mesh(new THREE.ConeGeometry(1.18, 2.1, 10), mats.terracotta);
      spire.position.set(0, 4.5, 0);
      ig.add(spire);
      const turretWin = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.65, 0.3), mats.windowGlow);
      turretWin.position.set(0, 2.4, 0.86);
      ig.add(turretWin);
    }

    ig.scale.setScalar(spec.s);
    group.add(ig);
    skyIslands.push({ group: ig, baseY: spec.y, phase: idx * 1.35, rotor });
  });

  // --- STEPPING-STONE COBBLESTONE TRAILS + TRAIL LANTERN POSTS ---
  const trailPairs: Array<[number, number, number, number]> = [
    [0, 22, -20, 10], // Meadow -> Workshop
    [-20, 6, -18, -16], // Workshop -> Digital City
    [-12, -22, 12, -22], // Digital City -> Library
    [16, -15, 13, 4], // Library -> Bridge to Experimental Island
    [0, 22, 16, 22], // Meadow -> Story House
    [16, 17, 13, 6], // Story House -> Bridge
    [0, -24, 0, -34], // North Spine -> Connection Station
    [0, 22, 0, -18], // Central Spine
  ];

  const stoneMatrices: THREE.Matrix4[] = [];
  const dummy = new THREE.Object3D();

  trailPairs.forEach(([x1, z1, x2, z2]) => {
    const dist = Math.hypot(x2 - x1, z2 - z1);
    const steps = Math.max(6, Math.floor(dist / 1.85));
    for (let s = 0; s <= steps; s++) {
      const t = s / steps;
      const sx = x1 + (x2 - x1) * t + Math.sin(t * Math.PI * 2) * 0.42;
      const sz = z1 + (z2 - z1) * t + Math.cos(t * Math.PI * 2) * 0.32;
      const sy = groundHeightAt(sx, sz);
      if (sy < 0.2) continue;
      dummy.position.set(sx, sy + 0.04, sz);
      dummy.rotation.set(0, s * 0.9, 0);
      const sc = 0.88 + ((s * 37) % 10) * 0.032;
      dummy.scale.set(sc, 0.22, sc * 0.84);
      dummy.updateMatrix();
      stoneMatrices.push(dummy.matrix.clone());
    }
  });

  const stoneInst = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.76, 0.86, 0.38, 8),
    mats.stoneWarm,
    stoneMatrices.length
  );
  stoneInst.receiveShadow = true;
  stoneMatrices.forEach((m, i) => stoneInst.setMatrixAt(i, m));
  stoneInst.computeBoundingSphere();
  group.add(stoneInst);

  const colliders: WorldCollider[] = [];

  // Warm handcrafted wooden trailside lantern posts along major crossroads
  const trailLanternSpots: Array<[number, number, number]> = [
    [-11.2, 14.8, 0.6],
    [-16.4, -5.2, 0.2],
    [0.0, -19.8, 0.0],
    [13.4, -7.2, -0.5],
    [9.4, 20.6, -0.35],
    [2.6, -28.4, 0.2],
  ];
  trailLanternSpots.forEach(([lx, lz, rot], idx) => {
    const ly = groundHeightAt(lx, lz);
    if (ly < 0.25) return;
    const lg = new THREE.Group();
    lg.position.set(lx, ly, lz);
    lg.rotation.y = rot;
    addContactShadow(lg, mats.contactShadowMat, 0.55, 0.02);

    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 0.3, 7), mats.stoneSlate);
    base.position.y = 0.15;
    lg.add(base);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 2.55, 7), mats.woodDark);
    pole.position.y = 1.38;
    pole.castShadow = true;
    lg.add(pole);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.09, 0.09), mats.woodDark);
    arm.position.set(0.28, 2.55, 0);
    lg.add(arm);
    const lantern = createHangingLantern3D(mats, 0.9);
    lantern.position.set(0.54, 2.26, 0);
    lg.add(lantern);
    group.add(lg);
    colliders.push(createCylinderCollider(`trail-lantern-${idx}`, lx, lz, 0.22, ly, ly + 2.8, 'pole'));
  });

  // --- EXPLORER'S MEADOW HERO HILLTOP PROPS (Wooden Fence + Signpost + Hearth + Crates) ---
  const meadowY = groundHeightAt(0, 22);
  const meadowProps = new THREE.Group();
  meadowProps.position.set(0, meadowY, 22);

  const addFenceSection = (x1: number, z1: number, x2: number, z2: number) => {
    const fg = new THREE.Group();
    const len = Math.hypot(x2 - x1, z2 - z1);
    const ang = Math.atan2(x2 - x1, z2 - z1);
    const mx = (x1 + x2) * 0.5;
    const mz = (z1 + z2) * 0.5;
    fg.position.set(mx, 0, mz);
    fg.rotation.y = ang;

    [-len * 0.5, len * 0.5].forEach((pz) => {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.35, 0.24), mats.woodDark);
      post.position.set(0, 0.65, pz);
      post.rotation.z = (pz > 0 ? 1 : -1) * 0.04;
      post.castShadow = true;
      fg.add(post);
      // Chamfered post cap
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.18, 0.12, 4), mats.woodWarm);
      cap.rotation.y = Math.PI / 4;
      cap.position.set(0, 1.36, pz);
      fg.add(cap);
    });
    [0.45, 0.95].forEach((ry) => {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.16, len + 0.25), mats.woodWarm);
      rail.position.set(0, ry, 0);
      rail.castShadow = true;
      fg.add(rail);
    });
    meadowProps.add(fg);
    colliders.push(
      createOBBCollider(
        `meadow-fence-${colliders.length}`,
        mx,
        22 + mz,
        0.2,
        len * 0.5 + 0.14,
        ang,
        meadowY,
        meadowY + 1.35,
        'fence'
      )
    );
  };

  addFenceSection(3.6, 2.2, 6.2, 0.4);
  addFenceSection(6.2, 0.4, 8.2, -2.0);
  addFenceSection(-4.8, 2.0, -7.2, -0.2);

  // Wooden Explorer's Signpost (shifted cleanly left-forward so opening CTA buttons stay unobstructed)
  const signpost = new THREE.Group();
  signpost.position.set(-5.2, 0, -4.6);
  addContactShadow(signpost, mats.contactShadowMat, 0.95, 0.02);
  const spBase = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.34, 0.34, 7), mats.stoneSlate);
  spBase.position.y = 0.17;
  signpost.add(spBase);
  const spPole = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.15, 3.05, 8), mats.woodDark);
  spPole.position.y = 1.52;
  spPole.castShadow = true;
  signpost.add(spPole);
  [
    { y: 2.5, rot: -0.58 },
    { y: 2.05, rot: 0.48 },
    { y: 1.6, rot: -0.08 },
  ].forEach((arrow) => {
    const board = new THREE.Mesh(new THREE.BoxGeometry(1.58, 0.34, 0.12), mats.woodWarm);
    board.position.y = arrow.y;
    board.rotation.y = arrow.rot;
    board.castShadow = true;
    signpost.add(board);
  });
  const lanternTop = createHangingLantern3D(mats, 0.95);
  lanternTop.position.y = 3.22;
  signpost.add(lanternTop);
  meadowProps.add(signpost);

  // Cozy Stone Compass Hearth beside the explorer
  const hearth = new THREE.Group();
  hearth.position.set(3.2, 0, -2.2);
  const hearthRing = new THREE.Mesh(new THREE.TorusGeometry(0.82, 0.24, 8, 16), mats.stoneSlate);
  hearthRing.rotation.x = Math.PI / 2;
  hearthRing.position.y = 0.18;
  hearth.add(hearthRing);
  const hearthGlow = new THREE.Mesh(new THREE.OctahedronGeometry(0.35, 0), mats.amberGlow);
  hearthGlow.position.y = 0.48;
  hearth.add(hearthGlow);
  meadowProps.add(hearth);

  // Small storybook wooden barrel & adventure crate beside right fence
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.34, 0.78, 10), mats.woodWarm);
  barrel.position.set(5.4, 0.39, 1.35);
  barrel.castShadow = true;
  meadowProps.add(barrel);
  const hoop = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.035, 6, 14), mats.steel);
  hoop.rotation.x = Math.PI / 2;
  hoop.position.set(5.4, 0.56, 1.35);
  meadowProps.add(hoop);

  // Solid colliders for meadow signpost, jumpable stone compass hearth, and wooden barrel
  colliders.push(
    createCylinderCollider('meadow-signpost', -5.2, 22 - 4.6, 0.36, meadowY, meadowY + 3.1, 'sign'),
    createCylinderCollider('meadow-compass-hearth', 3.2, 22 - 2.2, 0.94, meadowY, meadowY + 0.55, 'prop'),
    createCylinderCollider('meadow-barrel', 5.4, 22 + 1.35, 0.42, meadowY, meadowY + 0.85, 'prop')
  );

  group.add(meadowProps);

  // --- PLAYFUL KICKABLE MEADOW BALLS ---
  const interactiveBalls: InteractiveBallProp[] = [];
  const ballSpecs = [
    { x: -2.2, z: 19.6, color: 0xde4436, radius: 0.46 },
    { x: 2.4, z: 18.8, color: 0xeeb042, radius: 0.42 },
    { x: -13.5, z: 12.2, color: 0x2f8dae, radius: 0.44 },
    { x: 11.5, z: 20.5, color: 0x489c5b, radius: 0.42 },
  ];
  ballSpecs.forEach((bs) => {
    const mat = new THREE.MeshStandardMaterial({
      color: bs.color,
      roughness: 0.36,
      metalness: 0.1,
    });
    const mesh = new THREE.Mesh(new THREE.IcosahedronGeometry(bs.radius, 2), mat);
    const by = groundHeightAt(bs.x, bs.z) + bs.radius;
    mesh.position.set(bs.x, by, bs.z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
    interactiveBalls.push({
      mesh,
      pos: new THREE.Vector3(bs.x, by, bs.z),
      vel: new THREE.Vector3(0, 0, 0),
      radius: bs.radius,
    });
  });

  // --- SCULPTED MULTI-PART STYLIZED 3D TREES WITH SMOOTH BAKED-AO FOLIAGE + WIND SWAY ---
  const treeCoords: Array<{ x: number; z: number; scale: number; tint: number; leanX: number; leanZ: number }> = [];
  let seed = 4201;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let attempt = 0; attempt < 340 && treeCoords.length < 76; attempt++) {
    const angle = rand() * Math.PI * 2;
    const radius = 8.5 + rand() * 35;
    const tx = Math.cos(angle) * radius;
    const tz = Math.sin(angle) * radius - 4;
    const ty = groundHeightAt(tx, tz);
    if (ty < 0.35) continue;

    let blocked = false;
    for (const ch of CHAPTERS) {
      const clearR = ch.id === 'overview' ? 7.6 : 11.4;
      if (Math.hypot(tx - ch.worldAnchor.x, tz - ch.worldAnchor.z) < clearR) {
        blocked = true;
        break;
      }
      if (ch.id !== 'overview') {
        const midX = (ch.cameraPosition.x + ch.cameraLookAt.x) * 0.5;
        const midZ = (ch.cameraPosition.z + ch.cameraLookAt.z) * 0.5;
        if (
          Math.hypot(tx - midX, tz - midZ) < 7.2 ||
          Math.hypot(tx - ch.cameraPosition.x, tz - ch.cameraPosition.z) < 6.0
        ) {
          blocked = true;
          break;
        }
      }
    }
    if (Math.abs(tx) < 7.2 && tz > 12 && tz < 36) blocked = true;
    if (tx > 11 && tx < 27 && Math.abs(tz - 4.2) < 4.6) blocked = true;

    if (!blocked) {
      treeCoords.push({
        x: tx,
        z: tz,
        scale: 0.86 + rand() * 0.64,
        tint: rand(),
        leanX: (rand() - 0.5) * 0.14,
        leanZ: (rand() - 0.5) * 0.14,
      });
    }
  }

  const trunkInst = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.18, 0.44, 2.25, 8),
    mats.woodDark,
    treeCoords.length
  );
  trunkInst.castShadow = true;

  const branchInst = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.08, 0.16, 1.38, 6),
    mats.woodDark,
    treeCoords.length * 2
  );

  // Smooth sculpted foliage lobes with bottom-to-top AO + gentle real-time wind sway shader!
  const canopyGeo = createStylizedFoliageGeometry(1.06);
  const canopyMat = createWindSwayMaterial(mats.windTimeUniform, 0.11, 0.8);
  const canopyInst = new THREE.InstancedMesh(canopyGeo, canopyMat, treeCoords.length * 5);
  canopyInst.castShadow = true;
  canopyInst.receiveShadow = true;

  const treePalette = [
    new THREE.Color(0x3f7f3c),
    new THREE.Color(0x529542),
    new THREE.Color(0x6da146),
    new THREE.Color(0x2f6c43),
    new THREE.Color(0xc58237), // Warm golden-autumn storybook tree accent
  ];

  // 5 layered organic lobes per tree for plush animated-film canopy silhouettes
  const lobeOffsets: Array<[number, number, number, number]> = [
    [0.0, 2.48, 0.0, 1.24],
    [0.84, 2.12, 0.46, 0.94],
    [-0.8, 2.24, -0.42, 0.96],
    [0.22, 3.36, -0.12, 0.9],
    [-0.24, 2.75, 0.68, 0.82],
  ];

  treeCoords.forEach((t, i) => {
    const ty = groundHeightAt(t.x, t.z);
    const yaw = t.tint * Math.PI * 2;
    const cosY = Math.cos(yaw);
    const sinY = Math.sin(yaw);

    dummy.position.set(t.x, ty + 1.05 * t.scale, t.z);
    dummy.rotation.set(t.leanX, yaw, t.leanZ);
    dummy.scale.setScalar(t.scale);
    dummy.updateMatrix();
    trunkInst.setMatrixAt(i, dummy.matrix);

    for (let b = 0; b < 2; b++) {
      const side = b === 0 ? 1 : -1;
      dummy.position.set(
        t.x + cosY * side * 0.42 * t.scale,
        ty + 1.85 * t.scale,
        t.z + sinY * side * 0.42 * t.scale
      );
      dummy.rotation.set(0.15 * side, yaw, side * -0.62);
      dummy.scale.setScalar(t.scale);
      dummy.updateMatrix();
      branchInst.setMatrixAt(i * 2 + b, dummy.matrix);
    }

    const baseCol = treePalette[Math.floor(t.tint * treePalette.length) % treePalette.length];
    lobeOffsets.forEach(([ox, oy, oz, os], li) => {
      const rx = ox * cosY - oz * sinY;
      const rz = ox * sinY + oz * cosY;
      dummy.position.set(t.x + rx * t.scale, ty + oy * t.scale, t.z + rz * t.scale);
      dummy.rotation.set(li * 0.35, yaw + li * 1.1, t.leanZ);
      dummy.scale.setScalar(t.scale * os);
      dummy.updateMatrix();
      const idx = i * 5 + li;
      canopyInst.setMatrixAt(idx, dummy.matrix);
      const lobeCol = baseCol.clone().offsetHSL(
        li === 3 ? 0.015 : 0,
        0.04,
        li === 3 ? 0.08 : li === 0 ? 0.02 : -0.04
      );
      canopyInst.setColorAt(idx, lobeCol);
    });

    // Solid cylinder collider around every 3D tree trunk!
    colliders.push(
      createCylinderCollider(`tree-${i}`, t.x, t.z, 0.44 * t.scale, ty, ty + 3.2 * t.scale, 'tree')
    );
  });

  trunkInst.computeBoundingSphere();
  branchInst.computeBoundingSphere();
  canopyInst.computeBoundingSphere();
  if (canopyInst.instanceColor) canopyInst.instanceColor.needsUpdate = true;
  group.add(trunkInst, branchInst, canopyInst);

  // --- LUSH STYLIZED ROADSIDE BUSH CLUSTERS ---
  const bushCoords: Array<{ x: number; y: number; z: number; s: number; tint: number }> = [];
  for (let b = 0; b < 140 && bushCoords.length < 48; b++) {
    const a = rand() * Math.PI * 2;
    const r = 6.2 + rand() * 32;
    const bx = Math.cos(a) * r;
    const bz = Math.sin(a) * r - 3;
    const by = groundHeightAt(bx, bz);
    if (by < 0.4) continue;
    let nearCenter = false;
    for (const ch of CHAPTERS) {
      if (Math.hypot(bx - ch.worldAnchor.x, bz - ch.worldAnchor.z) < 8.4) {
        nearCenter = true;
        break;
      }
    }
    if (nearCenter) continue;
    bushCoords.push({ x: bx, y: by, z: bz, s: 0.48 + rand() * 0.38, tint: rand() });
  }
  const bushInst = new THREE.InstancedMesh(canopyGeo, canopyMat, bushCoords.length);
  bushInst.receiveShadow = true;
  bushCoords.forEach((b, idx) => {
    dummy.position.set(b.x, b.y + 0.34 * b.s, b.z);
    dummy.rotation.set(0, b.tint * Math.PI * 2, 0);
    dummy.scale.set(b.s * 1.25, b.s * 0.78, b.s * 1.12);
    dummy.updateMatrix();
    bushInst.setMatrixAt(idx, dummy.matrix);
    bushInst.setColorAt(idx, treePalette[idx % 4].clone().offsetHSL(0, 0.05, -0.04));
    // Only larger dense bushes have a compact core collider; small shrubs/grass remain cleanly walkable
    if (b.s >= 0.68) {
      colliders.push(
        createCylinderCollider(`bush-${idx}`, b.x, b.z, 0.38 * b.s, b.y, b.y + 0.72 * b.s, 'prop')
      );
    }
  });
  bushInst.computeBoundingSphere();
  if (bushInst.instanceColor) bushInst.instanceColor.needsUpdate = true;
  group.add(bushInst);

  // --- ARCHED SWAYING MEADOW GRASS TUFTS & WILDFLOWERS (reactive to character proximity!) ---
  const grassPositions: Array<{ x: number; y: number; z: number; s: number; rot: number; flower: boolean }> = [];
  for (let g = 0; g < 460 && grassPositions.length < 260; g++) {
    const a = rand() * Math.PI * 2;
    const r = 3.5 + rand() * 35;
    const gx = Math.cos(a) * r;
    const gz = Math.sin(a) * r - 2;
    const gy = groundHeightAt(gx, gz);
    if (gy < 0.42) continue;
    if (Math.hypot(gx + 24, gz - 8) < 10.2) continue;
    if (Math.hypot(gx + 18, gz + 22) < 10.5) continue;
    if (Math.hypot(gx - 18, gz + 22) < 10.5) continue;
    grassPositions.push({
      x: gx,
      y: gy,
      z: gz,
      s: 0.72 + rand() * 0.72,
      rot: rand() * Math.PI * 2,
      flower: rand() > 0.68,
    });
  }

  const grassGeo = createGrassTuftGeometry();
  const grassMat = createWindSwayMaterial(mats.windTimeUniform, 0.14, 0.84, mats.characterPosUniform);
  const grassInst = new THREE.InstancedMesh(grassGeo, grassMat, grassPositions.length);

  const flowerCoords = grassPositions.filter((gp) => gp.flower);
  const flowerGeo = new THREE.DodecahedronGeometry(0.13, 0);
  const fPosCount = flowerGeo.attributes.position.count;
  const fWhiteColors = new Float32Array(fPosCount * 3).fill(1);
  flowerGeo.setAttribute('color', new THREE.BufferAttribute(fWhiteColors, 3));
  const flowerMat = createWindSwayMaterial(mats.windTimeUniform, 0.14, 0.64, mats.characterPosUniform);
  const flowerInst = new THREE.InstancedMesh(flowerGeo, flowerMat, flowerCoords.length);
  const flowerPalette = [
    new THREE.Color(0xffde68),
    new THREE.Color(0xff8fa8),
    new THREE.Color(0xfffaf0),
    new THREE.Color(0x96d0ff),
  ];

  grassPositions.forEach((gp, idx) => {
    dummy.position.set(gp.x, gp.y + 0.01, gp.z);
    dummy.rotation.set(0, gp.rot, 0);
    dummy.scale.set(gp.s, gp.s, gp.s);
    dummy.updateMatrix();
    grassInst.setMatrixAt(idx, dummy.matrix);
    grassInst.setColorAt(idx, new THREE.Color(idx % 2 === 0 ? 0x529740 : 0x70ad49));
  });
  flowerCoords.forEach((fp, idx) => {
    dummy.position.set(fp.x, fp.y + 0.44 * fp.s, fp.z);
    dummy.rotation.set(0, fp.rot, 0);
    dummy.scale.setScalar(fp.s * 0.9);
    dummy.updateMatrix();
    flowerInst.setMatrixAt(idx, dummy.matrix);
    flowerInst.setColorAt(idx, flowerPalette[idx % flowerPalette.length]);
  });
  grassInst.computeBoundingSphere();
  flowerInst.computeBoundingSphere();
  if (grassInst.instanceColor) grassInst.instanceColor.needsUpdate = true;
  if (flowerInst.instanceColor) flowerInst.instanceColor.needsUpdate = true;
  group.add(grassInst, flowerInst);

  // --- STYLIZED FACETED COASTAL ROCKS (kept strictly off all chapter patios!) ---
  const rockPlacements: Array<{
    x: number;
    y: number;
    z: number;
    rx: number;
    ry: number;
    rz: number;
    sx: number;
    sy: number;
    sz: number;
  }> = [];
  for (let r = 0; r < 34; r++) {
    const a = (r / 34) * Math.PI * 2 + 0.15;
    const rad = 34.4 + (r % 3) * 2.2;
    const rx = Math.cos(a) * rad;
    const rz = Math.sin(a) * rad - 4;

    let nearChapter = false;
    for (const ch of CHAPTERS) {
      if (Math.hypot(rx - ch.worldAnchor.x, rz - ch.worldAnchor.z) < 12.2) {
        nearChapter = true;
        break;
      }
    }
    if (nearChapter) continue;

    const ry = groundHeightAt(rx, rz);
    rockPlacements.push({
      x: rx,
      y: Math.max(-0.2, ry),
      z: rz,
      rx: r * 0.5,
      ry: r * 1.1,
      rz: r * 0.3,
      sx: 1.15 + (r % 3) * 0.45,
      sy: 0.65 + (r % 2) * 0.45,
      sz: 1.0 + (r % 4) * 0.25,
    });
  }

  const rockInst = new THREE.InstancedMesh(
    new THREE.DodecahedronGeometry(1.18, 0),
    mats.stoneSlate,
    rockPlacements.length
  );
  rockInst.castShadow = true;
  rockInst.receiveShadow = true;
  rockPlacements.forEach((rp, idx) => {
    dummy.position.set(rp.x, rp.y, rp.z);
    dummy.rotation.set(rp.rx, rp.ry, rp.rz);
    dummy.scale.set(rp.sx, rp.sy, rp.sz);
    dummy.updateMatrix();
    rockInst.setMatrixAt(idx, dummy.matrix);
    colliders.push(
      createCylinderCollider(
        `coastal-rock-${idx}`,
        rp.x,
        rp.z,
        Math.max(rp.sx, rp.sz) * 0.92,
        rp.y - 0.5,
        rp.y + rp.sy * 1.15,
        'rock'
      )
    );
  });
  rockInst.computeBoundingSphere();
  group.add(rockInst);

  // --- SLOW-DRIFTING VOLUMETRIC-STYLE CLOUDS ---
  const clouds: Array<{ group: THREE.Group; speed: number }> = [];
  for (let c = 0; c < 14; c++) {
    const cg = new THREE.Group();
    const puffs = [
      { x: 0, y: 0, z: 0, r: 2.8 },
      { x: 2.3, y: -0.3, z: 0.4, r: 2.1 },
      { x: -2.4, y: -0.4, z: -0.3, r: 2.0 },
      { x: 0.9, y: 0.85, z: -0.6, r: 1.9 },
    ];
    puffs.forEach((p) => {
      const m = new THREE.Mesh(new THREE.SphereGeometry(p.r, 12, 10), mats.cloudMat);
      m.position.set(p.x, p.y, p.z);
      m.scale.set(1.28, 0.66, 1.0);
      cg.add(m);
    });
    const bx = -84 + c * 14;
    const by = 25 + (c % 4) * 4.5;
    const bz = -72 + ((c * 31) % 108);
    cg.position.set(bx, by, bz);
    group.add(cg);
    clouds.push({ group: cg, speed: 0.58 + (c % 3) * 0.25 });
  }

  // --- FLOATING GOLDEN FIREFLIES / SUNLIT POLLEN PARTICLES ---
  const fireflyCount = 60;
  const fireflyGeo = new THREE.BufferGeometry();
  const ffPositions = new Float32Array(fireflyCount * 3);
  const ffBases: Array<{ x: number; y: number; z: number; phase: number }> = [];
  for (let f = 0; f < fireflyCount; f++) {
    const a = rand() * Math.PI * 2;
    const r = 4 + rand() * 34;
    const fx = Math.cos(a) * r;
    const fz = Math.sin(a) * r - 4;
    const fy = Math.max(0.8, groundHeightAt(fx, fz)) + 1.0 + rand() * 4.5;
    ffPositions[f * 3] = fx;
    ffPositions[f * 3 + 1] = fy;
    ffPositions[f * 3 + 2] = fz;
    ffBases.push({ x: fx, y: fy, z: fz, phase: rand() * Math.PI * 2 });
  }
  fireflyGeo.setAttribute('position', new THREE.BufferAttribute(ffPositions, 3));
  const fireflyMat = new THREE.PointsMaterial({
    map: mats.particleGlowTex,
    color: 0xffe094,
    size: 0.72,
    transparent: true,
    opacity: 0.82,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const fireflies = new THREE.Points(fireflyGeo, fireflyMat);
  group.add(fireflies);

  // --- GLIDING FLOCK OF WHITE SEABIRDS ---
  interface Bird {
    pivot: THREE.Group;
    leftWing: THREE.Mesh;
    rightWing: THREE.Mesh;
    radius: number;
    height: number;
    speed: number;
    phase: number;
  }
  const birds: Bird[] = [];
  const birdMat = new THREE.MeshStandardMaterial({ color: 0xfffaf0, roughness: 0.6 });
  for (let b = 0; b < 8; b++) {
    const pivot = new THREE.Group();
    const leftWing = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.06, 0.24), birdMat);
    leftWing.position.x = -0.34;
    const rightWing = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.06, 0.24), birdMat);
    rightWing.position.x = 0.34;
    pivot.add(leftWing, rightWing);
    group.add(pivot);
    birds.push({
      pivot,
      leftWing,
      rightWing,
      radius: 16 + b * 4.4,
      height: 14.5 + (b % 3) * 3.0,
      speed: 0.24 + (b % 3) * 0.05,
      phase: (b / 8) * Math.PI * 2,
    });
  }

  let signpostBobble = 0;

  const update = (
    time: number,
    dt: number,
    characterPos?: THREE.Vector3,
    characterVel?: THREE.Vector3,
    collisionWorld?: CollisionWorld
  ) => {
    // Advance shared wind shader clock for trees, bushes & meadow grass!
    mats.windTimeUniform.value = time;

    // Advance hyper-realistic ocean Gerstner waves, ripples, caustics & shoreline foam
    hyperWater.update(time, characterPos);

    // Subtle meadow hearth flicker
    hearthGlow.rotation.y += dt * 1.3;
    hearthGlow.scale.setScalar(0.94 + Math.sin(time * 5.2) * 0.09);

    // Playful signpost bobble when explorer brushes close
    if (characterPos) {
      const spWorldX = -5.2;
      const spWorldZ = 22 - 4.6;
      const d = Math.hypot(characterPos.x - spWorldX, characterPos.z - spWorldZ);
      if (d < 2.2) {
        signpostBobble = Math.min(1, signpostBobble + dt * 5.0);
      }
    }
    if (signpostBobble > 0.001) {
      signpostBobble = Math.max(0, signpostBobble - dt * 1.4);
      signpost.rotation.z = Math.sin(time * 14) * 0.12 * signpostBobble;
    } else {
      signpost.rotation.z = Math.sin(time * 1.4) * 0.015;
    }

    // Playful kickable meadow balls physics + solid obstacle bounce!
    for (const ball of interactiveBalls) {
      if (characterPos) {
        const dx = ball.pos.x - characterPos.x;
        const dz = ball.pos.z - characterPos.z;
        const dist = Math.hypot(dx, dz);
        const minDist = ball.radius + 0.72;
        if (dist < minDist && dist > 0.001) {
          const nx = dx / dist;
          const nz = dz / dist;
          const push = characterVel ? Math.max(5.5, characterVel.length() * 1.55) : 6.2;
          ball.vel.x = nx * push;
          ball.vel.z = nz * push;
          ball.vel.y = Math.max(ball.vel.y, 2.4);
        }
      }

      let nextX = ball.pos.x + ball.vel.x * dt;
      let nextZ = ball.pos.z + ball.vel.z * dt;
      if (collisionWorld) {
        const bounced = collisionWorld.resolveSphereBounce(
          nextX,
          nextZ,
          ball.vel.x,
          ball.vel.z,
          ball.radius,
          ball.pos.y - ball.radius
        );
        nextX = bounced.x;
        nextZ = bounced.z;
        ball.vel.x = bounced.vx;
        ball.vel.z = bounced.vz;
      }
      if (isWalkablePosition(nextX, nextZ)) {
        ball.pos.x = nextX;
        ball.pos.z = nextZ;
      } else {
        ball.vel.x *= -0.65;
        ball.vel.z *= -0.65;
      }
      ball.vel.y -= 14.0 * dt;
      ball.pos.y += ball.vel.y * dt;
      const gy = groundHeightAt(ball.pos.x, ball.pos.z) + ball.radius;
      if (ball.pos.y <= gy) {
        ball.pos.y = gy;
        if (Math.abs(ball.vel.y) > 0.8) {
          ball.vel.y = -ball.vel.y * 0.42;
        } else {
          ball.vel.y = 0;
        }
      }

      const damping = Math.exp(-2.1 * dt);
      ball.vel.x *= damping;
      ball.vel.z *= damping;

      ball.mesh.position.copy(ball.pos);
      ball.mesh.rotation.x += (ball.vel.z / ball.radius) * dt;
      ball.mesh.rotation.z -= (ball.vel.x / ball.radius) * dt;
    }

    // Distant floating sky islands gentle hover & windmill rotation
    for (const isl of skyIslands) {
      isl.group.position.y = isl.baseY + Math.sin(time * 0.65 + isl.phase) * 0.75;
      if (isl.rotor) {
        isl.rotor.rotation.z -= dt * 0.65;
      }
    }

    // Drifting clouds
    clouds.forEach((cl) => {
      cl.group.position.x += cl.speed * dt;
      if (cl.group.position.x > 104) {
        cl.group.position.x = -104;
      }
    });

    // Floating sunlit pollen / firefly particles
    const fAttr = fireflyGeo.attributes.position as THREE.BufferAttribute;
    for (let f = 0; f < fireflyCount; f++) {
      const b = ffBases[f];
      fAttr.setXYZ(
        f,
        b.x + Math.sin(time * 0.6 + b.phase) * 0.9,
        b.y + Math.sin(time * 1.1 + b.phase * 1.7) * 0.55,
        b.z + Math.cos(time * 0.5 + b.phase) * 0.9
      );
    }
    fAttr.needsUpdate = true;

    // Soaring birds
    birds.forEach((bird) => {
      const a = time * bird.speed + bird.phase;
      bird.pivot.position.set(
        Math.cos(a) * bird.radius,
        bird.height + Math.sin(time * 1.5 + bird.phase) * 0.95,
        -6 + Math.sin(a) * bird.radius
      );
      bird.pivot.rotation.y = -a;
      const flap = Math.sin(time * 7.8 + bird.phase) * 0.48;
      bird.leftWing.rotation.z = flap;
      bird.rightWing.rotation.z = -flap;
    });
  };

  return { group, terrainMesh, interactiveBalls, colliders, update };
}
