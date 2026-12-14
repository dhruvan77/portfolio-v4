import * as THREE from 'three';
import {
  CITY_BUILDINGS,
  SKILL_CATEGORIES,
  getNoticeboardSkillTiles,
} from '../../data/portfolioData';
import { groundHeightAt } from '../../utils/worldMath';
import {
  addContactShadow,
  createFramedWindow3D,
  createGlowRing,
  createHangingLantern3D,
  createHitbox,
  type InteractableHitbox,
  type WorldMaterials,
} from '../materials';

import {
  createCylinderCollider,
  createOBBCollider,
  type WorldCollider,
} from '../../physics/collisionSystem';

export interface AnimatedDigitalCity {
  group: THREE.Group;
  hitboxes: InteractableHitbox[];
  colliders: WorldCollider[];
  update: (time: number, dt: number) => void;
}

function createSkillsNoticeboardTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 384;
  const ctx = canvas.getContext('2d')!;

  // Warm cork/parchment noticeboard face
  ctx.fillStyle = '#E5D1B2';
  ctx.fillRect(0, 0, 512, 384);

  // Subtle cork texture speckles
  ctx.fillStyle = 'rgba(122, 86, 48, 0.08)';
  for (let i = 0; i < 90; i++) {
    ctx.fillRect((i * 73) % 512, 84 + ((i * 41) % 296), 4, 4);
  }

  // Carved wood header banner
  ctx.fillStyle = '#734220';
  ctx.fillRect(0, 0, 512, 82);
  ctx.fillStyle = '#FFF7EA';
  ctx.font = '800 50px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('Skills', 256, 44);

  // Dynamically pulled from src/data/skills.ts!
  const tiles = getNoticeboardSkillTiles(SKILL_CATEGORIES, 6);

  tiles.forEach((tile, idx) => {
    const col = idx % 3;
    const row = Math.floor(idx / 3);
    const tx = 28 + col * 158;
    const ty = 104 + row * 130;

    // Pinned wood/card tile shadow
    ctx.fillStyle = 'rgba(42, 24, 10, 0.24)';
    ctx.beginPath();
    ctx.roundRect(tx + 4, ty + 6, 140, 110, 14);
    ctx.fill();

    ctx.fillStyle = tile.bg;
    ctx.beginPath();
    ctx.roundRect(tx, ty, 140, 110, 14);
    ctx.fill();

    // Brass thumbtack pin at top center
    ctx.fillStyle = '#E8BE5A';
    ctx.beginPath();
    ctx.arc(tx + 70, ty + 11, 5.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = tile.fg;
    ctx.font = '800 38px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(tile.code, tx + 70, ty + 49);

    ctx.font = '600 17px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    ctx.fillText(tile.label, tx + 70, ty + 86);
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Chapter 02 — The Digital City.
 * Features a data-driven wooden "Skills" noticeboard (auto-populated from src/data/skills.ts),
 * elevated monorail tram, upgraded architectural districts with cornices & mullions, and streetlamps.
 */
export function buildDigitalCityScene(mats: WorldMaterials): AnimatedDigitalCity {
  const group = new THREE.Group();
  group.name = 'Chapter02_DigitalCity';
  const hitboxes: InteractableHitbox[] = [];
  const colliders: WorldCollider[] = [];

  const cx = -18;
  const cz = -22;
  const baseY = groundHeightAt(cx, cz);

  // Terraced cobblestone city plaza + slate curb
  const plaza = new THREE.Mesh(
    new THREE.CylinderGeometry(11.6, 12.4, 0.5, 32),
    mats.stoneWarm
  );
  plaza.position.set(cx, baseY - 0.16, cz);
  plaza.receiveShadow = true;
  group.add(plaza);

  const plazaCurb = new THREE.Mesh(new THREE.TorusGeometry(11.65, 0.2, 8, 40), mats.stoneSlate);
  plazaCurb.rotation.x = Math.PI / 2;
  plazaCurb.position.set(cx, baseY + 0.08, cz);
  group.add(plazaCurb);

  // --- HANDCRAFTED WOODEN "SKILLS" NOTICEBOARD AT PLAZA ENTRANCE ---
  const boardGroup = new THREE.Group();
  boardGroup.position.set(cx + 0.5, baseY + 0.08, cz + 6.4);
  boardGroup.rotation.y = 0.16;
  colliders.push(
    createOBBCollider('city-skills-board', cx + 0.5, cz + 6.4, 2.08, 0.34, 0.16, baseY, baseY + 4.1, 'sign')
  );
  addContactShadow(boardGroup, mats.contactShadowMat, 2.25, 0.02);

  [-1.95, 1.95].forEach((px) => {
    const stoneFoot = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.45, 0.54), mats.stoneSlate);
    stoneFoot.position.set(px, 0.22, 0);
    boardGroup.add(stoneFoot);

    const post = new THREE.Mesh(new THREE.BoxGeometry(0.32, 4.0, 0.32), mats.woodDark);
    post.position.set(px, 2.0, 0);
    post.castShadow = true;
    boardGroup.add(post);
  });

  const boardTex = createSkillsNoticeboardTexture();
  mats.textures.push(boardTex);
  const boardFaceMat = new THREE.MeshStandardMaterial({
    map: boardTex,
    roughness: 0.58,
    metalness: 0.04,
  });
  const noticeFrame = new THREE.Mesh(
    new THREE.BoxGeometry(3.85, 2.85, 0.24),
    [mats.woodDark, mats.woodDark, mats.woodDark, mats.woodDark, boardFaceMat, mats.woodWarm]
  );
  noticeFrame.position.set(0, 2.15, 0);
  noticeFrame.castShadow = true;
  boardGroup.add(noticeFrame);

  // Shingled wooden canopy roof raised cleanly above the Skills header + hanging lantern
  const boardRoof = new THREE.Mesh(new THREE.BoxGeometry(4.65, 0.26, 0.98), mats.terracotta);
  boardRoof.position.set(0, 3.98, -0.05);
  boardRoof.rotation.x = -0.18;
  boardRoof.castShadow = true;
  boardGroup.add(boardRoof);

  const boardLantern = createHangingLantern3D(mats, 0.9);
  boardLantern.position.set(2.26, 3.35, 0.15);
  boardGroup.add(boardLantern);

  group.add(boardGroup);

  // Elevated circular monorail track + animated gliding tram
  const railRadius = 9.4;
  const railTrack = new THREE.Mesh(new THREE.TorusGeometry(railRadius, 0.18, 8, 44), mats.steel);
  railTrack.rotation.x = Math.PI / 2;
  railTrack.position.set(cx, baseY + 2.45, cz);
  group.add(railTrack);

  for (let p = 0; p < 8; p++) {
    const a = (p / 8) * Math.PI * 2 + 0.25;
    const px = cx + Math.cos(a) * railRadius;
    const pz = cz + Math.sin(a) * railRadius;
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 2.45, 8), mats.stoneSlate);
    pillar.position.set(px, baseY + 1.22, pz);
    pillar.castShadow = true;
    group.add(pillar);
    colliders.push(
      createCylinderCollider(`city-monorail-pillar-${p}`, px, pz, 0.28, baseY, baseY + 2.6, 'pole')
    );
  }

  const tramPivot = new THREE.Group();
  tramPivot.position.set(cx, baseY + 2.8, cz);
  const tramBody = new THREE.Mesh(new THREE.CapsuleGeometry(0.36, 1.35, 6, 12), mats.terracotta);
  tramBody.rotation.x = Math.PI / 2;
  tramBody.position.set(railRadius, 0, 0);
  tramBody.castShadow = true;
  tramPivot.add(tramBody);
  const tramWindow = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.24, 1.15), mats.windowGlow);
  tramWindow.position.set(railRadius, 0.08, 0);
  tramPivot.add(tramWindow);
  group.add(tramPivot);

  const neuralRings: THREE.Object3D[] = [];
  let codeRing: THREE.Object3D | null = null;
  let cyberShield: THREE.Object3D | null = null;
  let studioDish: THREE.Object3D | null = null;

  CITY_BUILDINGS.forEach((b) => {
    const { x, z } = b.worldPosition;
    const y = groundHeightAt(x, z) + 0.08;
    const bGroup = new THREE.Group();
    bGroup.position.set(x, y, z);
    addContactShadow(bGroup, mats.contactShadowMat, 3.25, 0.02);

    const glowRing = createGlowRing(3.35, 0x72d8e8);
    bGroup.add(glowRing);

    if (b.id === 'programming-tower') {
      const plinth = new THREE.Mesh(new THREE.BoxGeometry(3.85, 1.2, 3.85), mats.stoneSlate);
      plinth.position.y = 0.6;
      plinth.castShadow = true;
      bGroup.add(plinth);

      const corniceLow = new THREE.Mesh(new THREE.BoxGeometry(4.05, 0.2, 4.05), mats.stoneWarm);
      corniceLow.position.y = 1.24;
      bGroup.add(corniceLow);

      const tower = new THREE.Mesh(new THREE.BoxGeometry(2.65, 6.2, 2.65), mats.cobaltCity);
      tower.position.y = 4.25;
      tower.castShadow = true;
      bGroup.add(tower);

      const corniceTop = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.28, 3.0), mats.plasterCream);
      corniceTop.position.y = 7.38;
      bGroup.add(corniceTop);

      const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.8, 1.8, 4), mats.plasterCream);
      crown.rotation.y = Math.PI / 4;
      crown.position.y = 8.25;
      bGroup.add(crown);

      const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.18, 2.0, 8), mats.brass);
      spire.position.y = 9.8;
      bGroup.add(spire);

      for (let row = 0; row < 4; row++) {
        const win = new THREE.Mesh(new THREE.BoxGeometry(2.76, 0.36, 1.65), mats.windowGlow);
        win.position.y = 2.25 + row * 1.25;
        bGroup.add(win);
      }

      const ring = new THREE.Mesh(new THREE.TorusGeometry(2.2, 0.11, 8, 24), mats.brass);
      ring.rotation.x = Math.PI / 2 - 0.25;
      ring.position.y = 6.2;
      bGroup.add(ring);
      codeRing = ring;
    } else if (b.id === 'ai-research-centre') {
      const drum = new THREE.Mesh(new THREE.CylinderGeometry(2.72, 2.98, 2.55, 18), mats.plasterCream);
      drum.position.y = 1.28;
      drum.castShadow = true;
      bGroup.add(drum);

      const collar = new THREE.Mesh(new THREE.CylinderGeometry(2.92, 2.82, 0.28, 18), mats.stoneWarm);
      collar.position.y = 2.58;
      bGroup.add(collar);

      const dome = new THREE.Mesh(
        new THREE.SphereGeometry(2.55, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.55),
        mats.tealDeep
      );
      dome.position.y = 2.55;
      dome.castShadow = true;
      bGroup.add(dome);

      const coreBeacon = new THREE.Mesh(new THREE.OctahedronGeometry(0.7, 0), mats.amberGlow);
      coreBeacon.position.y = 5.85;
      bGroup.add(coreBeacon);

      for (let r = 0; r < 2; r++) {
        const orbit = new THREE.Mesh(new THREE.TorusGeometry(1.65 + r * 0.45, 0.08, 8, 28), mats.brass);
        orbit.position.y = 5.85;
        orbit.rotation.set(r === 0 ? 0.55 : -0.55, r * 0.8, 0);
        bGroup.add(orbit);
        neuralRings.push(orbit);
      }

      const portal = createFramedWindow3D(1.15, 1.45, mats);
      portal.position.set(0, 1.05, 2.8);
      bGroup.add(portal);
    } else if (b.id === 'software-dev-studio') {
      const lower = new THREE.Mesh(new THREE.BoxGeometry(4.4, 2.2, 3.4), mats.plasterCream);
      lower.position.y = 1.1;
      lower.castShadow = true;
      bGroup.add(lower);

      const upper = new THREE.Mesh(new THREE.BoxGeometry(3.2, 2.0, 2.6), mats.emeraldEco);
      upper.position.set(-0.4, 3.2, -0.2);
      upper.castShadow = true;
      bGroup.add(upper);

      const roofAccent = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.28, 3.0), mats.terracotta);
      roofAccent.position.set(-0.4, 4.32, -0.2);
      bGroup.add(roofAccent);

      const glassFacade = createFramedWindow3D(3.2, 1.2, mats);
      glassFacade.position.set(0, 1.2, 1.72);
      bGroup.add(glassFacade);

      const upperWin = createFramedWindow3D(1.6, 0.9, mats);
      upperWin.position.set(-0.4, 3.2, 1.12);
      bGroup.add(upperWin);

      const dishGroup = new THREE.Group();
      dishGroup.position.set(1.25, 2.6, 0.4);
      const dish = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.15, 0.35, 14), mats.brass);
      dish.rotation.x = 0.55;
      dishGroup.add(dish);
      bGroup.add(dishGroup);
      studioDish = dishGroup;
    } else if (b.id === 'cybersecurity-centre') {
      const bastion = new THREE.Mesh(new THREE.CylinderGeometry(2.35, 2.62, 4.1, 8), mats.violetCyber);
      bastion.position.y = 2.05;
      bastion.castShadow = true;
      bGroup.add(bastion);

      const parapet = new THREE.Mesh(new THREE.CylinderGeometry(2.68, 2.48, 0.55, 8), mats.stoneSlate);
      parapet.position.y = 4.35;
      bGroup.add(parapet);

      const shield = new THREE.Mesh(new THREE.OctahedronGeometry(0.85, 0), mats.cyanGlow);
      shield.scale.set(0.95, 1.3, 0.45);
      shield.position.y = 5.75;
      bGroup.add(shield);
      cyberShield = shield;

      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
        const w = createFramedWindow3D(0.65, 1.15, mats);
        w.position.set(Math.cos(a) * 2.38, 2.2, Math.sin(a) * 2.38);
        w.rotation.y = -a + Math.PI / 2;
        bGroup.add(w);
      }
    }

    group.add(bGroup);

    if (b.id === 'programming-tower') {
      colliders.push(createOBBCollider(`city-bldg-${b.id}`, x, z, 1.98, 1.98, 0, y, y + 9.5, 'building'));
    } else if (b.id === 'ai-research-centre') {
      colliders.push(createCylinderCollider(`city-bldg-${b.id}`, x, z, 2.95, y, y + 6.5, 'building'));
    } else if (b.id === 'software-dev-studio') {
      colliders.push(createOBBCollider(`city-bldg-${b.id}`, x, z, 2.25, 1.75, 0, y, y + 4.5, 'building'));
    } else if (b.id === 'cybersecurity-centre') {
      colliders.push(createCylinderCollider(`city-bldg-${b.id}`, x, z, 2.65, y, y + 5.0, 'building'));
    }

    hitboxes.push(
      createHitbox(
        4.8,
        6.5,
        4.8,
        new THREE.Vector3(x, y, z),
        'building',
        b.id,
        b.title,
        glowRing
      )
    );
  });

  // Warm town streetlamps around plaza perimeter with hanging lantern heads
  for (let l = 0; l < 6; l++) {
    const a = (l / 6) * Math.PI * 2;
    const lx = cx + Math.cos(a) * 10.8;
    const lz = cz + Math.sin(a) * 10.8;
    const ly = groundHeightAt(lx, lz);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 2.35, 8), mats.stoneSlate);
    pole.position.set(lx, ly + 1.18, lz);
    group.add(pole);
    const lamp = createHangingLantern3D(mats, 0.92);
    lamp.position.set(lx, ly + 2.42, lz);
    group.add(lamp);
    colliders.push(createCylinderCollider(`city-lamp-${l}`, lx, lz, 0.2, ly, ly + 2.6, 'pole'));
  }

  hitboxes.forEach((h) => group.add(h.mesh));

  const update = (time: number, dt: number) => {
    tramPivot.rotation.y += dt * 0.42;
    if (codeRing) codeRing.rotation.z += dt * 0.7;
    neuralRings.forEach((ring, idx) => {
      ring.rotation.y += dt * (idx === 0 ? 0.9 : -0.75);
      ring.rotation.x += dt * 0.3;
    });
    if (studioDish) studioDish.rotation.y = Math.sin(time * 0.8) * 0.65;
    if (cyberShield) {
      cyberShield.rotation.y += dt * 0.85;
      cyberShield.position.y = 5.75 + Math.sin(time * 2.1) * 0.2;
    }
  };

  return { group, hitboxes, colliders, update };
}
