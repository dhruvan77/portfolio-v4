import * as THREE from 'three';
import { STORY_ROOMS } from '../../data/portfolioData';
import { groundHeightAt } from '../../utils/worldMath';
import {
  addContactShadow,
  createFramedWindow3D,
  createGlowRing,
  createHangingLantern3D,
  createHitbox,
  createWoodenArchway3D,
  type InteractableHitbox,
  type WorldMaterials,
} from '../materials';

import {
  createCylinderCollider,
  createOBBCollider,
  localToWorldXZ,
  type WorldCollider,
} from '../../physics/collisionSystem';

export interface AnimatedStoryHouse {
  group: THREE.Group;
  hitboxes: InteractableHitbox[];
  colliders: WorldCollider[];
  triggerDoorOpen: () => void;
  update: (time: number, dt: number) => void;
}

/**
 * Chapter 05 — The Story House.
 * Warm hillside storybook cottage framed by a carved wooden "About" garden archway,
 * pitched terracotta shingle roof, shuttered mullioned windows with flower boxes,
 * sleeping ginger cat on porch steps, chimney smoke puffs & story lantern posts.
 */
export function buildStoryHouseScene(mats: WorldMaterials): AnimatedStoryHouse {
  const group = new THREE.Group();
  group.name = 'Chapter05_StoryHouse';
  const hitboxes: InteractableHitbox[] = [];
  const colliders: WorldCollider[] = [];

  const cx = 20;
  const cz = 22;
  const baseY = groundHeightAt(cx, cz);

  // Cozy circular cobblestone garden terrace + low stone border curb
  const patio = new THREE.Mesh(new THREE.CylinderGeometry(8.8, 9.5, 0.36, 32), mats.stoneWarm);
  patio.position.set(cx, baseY - 0.1, cz);
  patio.receiveShadow = true;
  group.add(patio);

  const patioCurb = new THREE.Mesh(new THREE.TorusGeometry(8.85, 0.16, 8, 36), mats.stoneSlate);
  patioCurb.rotation.x = Math.PI / 2;
  patioCurb.position.set(cx, baseY + 0.08, cz);
  group.add(patioCurb);

  // Carved wooden "About" garden archway (two side stone pillars solid, center arch cleanly walkable!)
  const aboutArch = createWoodenArchway3D('About', mats, mats.cobaltCity);
  const archX = cx - 5.2;
  const archZ = cz + 2.4;
  const archY = groundHeightAt(archX, archZ);
  const archRot = -1.08;
  aboutArch.position.set(archX, archY + 0.04, archZ);
  aboutArch.rotation.y = archRot;
  group.add(aboutArch);

  [-2.25, 2.25].forEach((px, idx) => {
    const pillarW = localToWorldXZ(archX, archZ, archRot, px, 0);
    colliders.push(
      createCylinderCollider(`story-arch-pillar-${idx}`, pillarW.x, pillarW.z, 0.54, archY, archY + 4.4, 'wall')
    );
  });

  // Main Hillside Cottage
  const cottage = new THREE.Group();
  const cotX = cx + 0.8;
  const cotZ = cz - 0.6;
  const cotRot = -0.42;
  cottage.position.set(cotX, baseY + 0.06, cotZ);
  cottage.rotation.y = cotRot;
  addContactShadow(cottage, mats.contactShadowMat, 5.45, 0.02);

  colliders.push(
    createOBBCollider('story-cottage-walls', cotX, cotZ, 3.45, 2.75, cotRot, baseY, baseY + 5.8, 'building')
  );
  [-1.18, 1.18].forEach((px, idx) => {
    const pilW = localToWorldXZ(cotX, cotZ, cotRot, px, 3.85);
    colliders.push(
      createCylinderCollider(`story-porch-pillar-${idx}`, pilW.x, pilW.z, 0.18, baseY, baseY + 3.2, 'pole')
    );
  });
  [-3.95, 3.95].forEach((gx, idx) => {
    const bedW = localToWorldXZ(cotX, cotZ, cotRot, gx, 1.4);
    colliders.push(
      createOBBCollider(`story-planter-${idx}`, bedW.x, bedW.z, 0.82, 1.24, cotRot, baseY, baseY + 0.85, 'furniture')
    );
  });

  const foundation = new THREE.Mesh(new THREE.BoxGeometry(6.85, 0.78, 5.45), mats.stoneSlate);
  foundation.position.y = 0.39;
  foundation.castShadow = true;
  foundation.receiveShadow = true;
  cottage.add(foundation);

  const walls = new THREE.Mesh(new THREE.BoxGeometry(6.4, 3.6, 5.0), mats.plasterCream);
  walls.position.y = 2.55;
  walls.castShadow = true;
  walls.receiveShadow = true;
  cottage.add(walls);

  // Half-timbered corner posts & horizontal timber belt beam
  [
    [-3.15, -2.45],
    [3.15, -2.45],
    [-3.15, 2.45],
    [3.15, 2.45],
  ].forEach(([tx, tz]) => {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.32, 3.7, 0.32), mats.woodDark);
    post.position.set(tx, 2.55, tz);
    cottage.add(post);
  });

  const beltBeam = new THREE.Mesh(new THREE.BoxGeometry(6.62, 0.22, 5.22), mats.woodDark);
  beltBeam.position.y = 4.25;
  cottage.add(beltBeam);

  const roof = new THREE.Mesh(new THREE.ConeGeometry(5.35, 3.15, 4), mats.terracotta);
  roof.rotation.y = Math.PI / 4;
  roof.scale.set(1.18, 1, 0.94);
  roof.position.y = 5.88;
  roof.castShadow = true;
  cottage.add(roof);

  const dormer = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.38, 1.55), mats.plasterCream);
  dormer.position.set(0, 5.25, 2.25);
  cottage.add(dormer);
  const dormerCap = new THREE.Mesh(new THREE.ConeGeometry(1.42, 0.92, 4), mats.terracotta);
  dormerCap.rotation.y = Math.PI / 4;
  dormerCap.position.set(0, 6.34, 2.25);
  cottage.add(dormerCap);
  const dormerWin = createFramedWindow3D(0.95, 0.8, mats);
  dormerWin.position.set(0, 5.2, 3.02);
  cottage.add(dormerWin);

  // Stone chimney with cap + rising smoke puffs
  const chimney = new THREE.Mesh(new THREE.BoxGeometry(1.05, 3.2, 1.05), mats.stoneSlate);
  chimney.position.set(2.15, 6.1, -0.95);
  chimney.castShadow = true;
  cottage.add(chimney);
  const chimneyCap = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.2, 1.25), mats.stoneWarm);
  chimneyCap.position.set(2.15, 7.72, -0.95);
  cottage.add(chimneyCap);

  const smokePuffs: THREE.Mesh[] = [];
  for (let s = 0; s < 5; s++) {
    const puff = new THREE.Mesh(new THREE.SphereGeometry(0.34, 10, 10), mats.cloudMat);
    puff.position.set(2.15, 7.9 + s * 0.7, -0.95);
    cottage.add(puff);
    smokePuffs.push(puff);
  }

  // Warm wooden front porch, steps, arched door & hanging porch lantern
  const porchFloor = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.34, 1.95), mats.woodWarm);
  porchFloor.position.set(0, 0.56, 3.35);
  cottage.add(porchFloor);

  const porchStep = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.22, 0.58), mats.woodDark);
  porchStep.position.set(0, 0.25, 4.42);
  cottage.add(porchStep);

  const porchAwning = new THREE.Mesh(new THREE.BoxGeometry(2.9, 0.24, 1.8), mats.terracotta);
  porchAwning.position.set(0, 3.08, 3.22);
  porchAwning.rotation.x = 0.18;
  cottage.add(porchAwning);

  [-1.18, 1.18].forEach((px) => {
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 2.4, 8), mats.woodDark);
    pillar.position.set(px, 1.85, 3.85);
    cottage.add(pillar);
  });

  // Hinged front door with warm interior glow frame
  const doorGlowBacking = new THREE.Mesh(new THREE.PlaneGeometry(1.22, 2.08), mats.windowGlow);
  doorGlowBacking.position.set(0, 1.85, 2.52);
  cottage.add(doorGlowBacking);

  const frontDoorPivot = new THREE.Group();
  frontDoorPivot.position.set(-0.675, 1.85, 2.54);
  const frontDoor = new THREE.Mesh(new THREE.BoxGeometry(1.35, 2.2, 0.22), mats.woodWarm);
  frontDoor.position.set(0.675, 0, 0);
  frontDoorPivot.add(frontDoor);
  const doorKnob = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), mats.brass);
  doorKnob.position.set(1.125, -0.1, 0.14);
  frontDoorPivot.add(doorKnob);
  cottage.add(frontDoorPivot);

  const porchLantern = createHangingLantern3D(mats, 0.92);
  porchLantern.position.set(1.18, 2.64, 3.92);
  cottage.add(porchLantern);

  // Charming curled-up sleeping ginger cat on the warm porch steps!
  const catGroup = new THREE.Group();
  catGroup.position.set(0.82, 0.78, 3.72);
  const gingerMat = new THREE.MeshStandardMaterial({ color: 0xe28a3d, roughness: 0.75 });
  const catBody = new THREE.Mesh(new THREE.SphereGeometry(0.26, 12, 10), gingerMat);
  catBody.scale.set(1.25, 0.72, 1.0);
  catGroup.add(catBody);
  const catHead = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 10), gingerMat);
  catHead.position.set(-0.24, 0.08, 0.08);
  catGroup.add(catHead);
  [-0.08, 0.08].forEach((ex) => {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.11, 5), gingerMat);
    ear.position.set(-0.24 + ex, 0.24, 0.08);
    catGroup.add(ear);
  });
  const catTail = new THREE.Mesh(
    new THREE.TorusGeometry(0.22, 0.045, 6, 14, Math.PI * 1.15),
    gingerMat
  );
  catTail.rotation.x = Math.PI / 2;
  catTail.position.set(0.06, -0.02, 0.05);
  catGroup.add(catTail);
  cottage.add(catGroup);

  // Handcrafted front windows with shutters, cross mullions & flower boxes!
  [-2.05, 2.05].forEach((wx) => {
    const win = createFramedWindow3D(1.02, 1.12, mats, { shutters: true, flowerBox: true });
    win.position.set(wx, 2.38, 2.54);
    cottage.add(win);
  });

  // Side windows with flower boxes
  [-3.22, 3.22].forEach((sx) => {
    const sideWin = createFramedWindow3D(1.15, 1.15, mats, { flowerBox: true });
    sideWin.position.set(sx, 2.4, 0);
    sideWin.rotation.y = sx > 0 ? Math.PI / 2 : -Math.PI / 2;
    cottage.add(sideWin);
  });

  // Raised garden planter beds
  [-3.95, 3.95].forEach((gx) => {
    const bed = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.45, 2.4), mats.woodWarm);
    bed.position.set(gx, 0.24, 1.4);
    cottage.add(bed);
    for (let f = 0; f < 3; f++) {
      const shrub = new THREE.Mesh(new THREE.DodecahedronGeometry(0.36, 0), mats.sageGreen);
      shrub.position.set(gx, 0.65, 0.6 + f * 0.78);
      cottage.add(shrub);
    }
  });

  group.add(cottage);

  // Interactive Story Display Lantern Posts
  const storyBeacons: THREE.Object3D[] = [];
  STORY_ROOMS.forEach((room, idx) => {
    const angle = 0.75 + idx * 0.62;
    const px = cx - Math.cos(angle) * 6.4;
    const pz = cz + Math.sin(angle) * 5.6;
    const py = groundHeightAt(px, pz) + 0.05;

    const postGroup = new THREE.Group();
    postGroup.position.set(px, py, pz);

    const glowRing = createGlowRing(1.32, 0xf7b96b);
    postGroup.add(glowRing);

    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 1.45, 10), mats.woodDark);
    post.position.y = 0.72;
    post.castShadow = true;
    postGroup.add(post);

    const plaque = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.52, 0.16), mats.brass);
    plaque.position.y = 1.52;
    plaque.rotation.y = -angle;
    postGroup.add(plaque);

    const orb = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 10), mats.amberGlow);
    orb.position.y = 2.02;
    postGroup.add(orb);
    storyBeacons.push(orb);

    group.add(postGroup);

    colliders.push(
      createCylinderCollider(`story-lantern-post-${room.id}`, px, pz, 0.3, py, py + 2.2, 'pole')
    );

    hitboxes.push(
      createHitbox(
        2.2,
        2.6,
        2.2,
        new THREE.Vector3(px, py, pz),
        'story',
        room.id,
        room.title,
        glowRing
      )
    );
  });

  hitboxes.push(
    createHitbox(
      7.2,
      6.4,
      6.4,
      new THREE.Vector3(cx, baseY, cz),
      'story',
      STORY_ROOMS[0].id,
      'The Story House'
    )
  );

  hitboxes.forEach((h) => group.add(h.mesh));

  let doorOpenTimer = 0;
  let doorAngle = 0;
  const triggerDoorOpen = () => {
    doorOpenTimer = 2.6;
  };

  const update = (time: number, dt: number) => {
    smokePuffs.forEach((puff, i) => {
      const cycle = (time * 0.45 + i * 0.2) % 1;
      puff.position.y = 7.8 + cycle * 3.8;
      puff.position.x = 2.15 + Math.sin(cycle * Math.PI * 2 + i) * 0.35 + cycle * 0.65;
      const s = 0.45 + cycle * 1.25;
      puff.scale.setScalar(s);
    });

    catBody.scale.y = 0.72 + Math.sin(time * 2.2) * 0.04;

    if (doorOpenTimer > 0) {
      doorOpenTimer = Math.max(0, doorOpenTimer - dt);
    }
    const targetDoor = doorOpenTimer > 0 ? -1.05 : 0;
    doorAngle += (targetDoor - doorAngle) * (1 - Math.exp(-5.5 * dt));
    frontDoorPivot.rotation.y = doorAngle;

    storyBeacons.forEach((orb, idx) => {
      orb.position.y = 2.02 + Math.sin(time * 2.1 + idx) * 0.08;
    });
  };

  return { group, hitboxes, colliders, triggerDoorOpen, update };
}
