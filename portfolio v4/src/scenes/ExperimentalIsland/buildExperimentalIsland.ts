import * as THREE from 'three';
import { EXPERIMENTS, getExperimentPodAllocations } from '../../data/portfolioData';
import { groundHeightAt } from '../../utils/worldMath';
import {
  addContactShadow,
  createGlowRing,
  createHangingLantern3D,
  createHitbox,
  createWoodenSignboard3D,
  type InteractableHitbox,
  type WorldMaterials,
} from '../materials';

import {
  createCylinderCollider,
  createOBBCollider,
  type WorldCollider,
} from '../../physics/collisionSystem';

export interface AnimatedExperimentalIsland {
  group: THREE.Group;
  hitboxes: InteractableHitbox[];
  colliders: WorldCollider[];
  update: (time: number, dt: number) => void;
}

/**
 * Chapter 04 — The Experimental Island.
 * Connected by a lantern-lit arched timber suspension footbridge with catenary ropes,
 * carved wooden "Lab Island" trail sign, levitating crystal-ringed sky lab, and
 * dynamically allocated interactive prototype pods.
 */
export function buildExperimentalIslandScene(mats: WorldMaterials): AnimatedExperimentalIsland {
  const group = new THREE.Group();
  group.name = 'Chapter04_ExperimentalIsland';
  const hitboxes: InteractableHitbox[] = [];
  const colliders: WorldCollider[] = [];

  // --- ARCHED TIMBER SUSPENSION FOOTBRIDGE WITH HANGING LANTERNS ---
  const bridge = new THREE.Group();
  const plankCount = 16;
  const ropeLeftPoints: THREE.Vector3[] = [];
  const ropeRightPoints: THREE.Vector3[] = [];

  for (let i = 0; i < plankCount; i++) {
    const t = i / (plankCount - 1);
    const px = 13.0 + t * 12.5;
    const py = 0.65 + Math.sin(t * Math.PI) * 1.05;
    const plank = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.16, 2.55), mats.woodWarm);
    plank.position.set(px, py, 4.2);
    plank.castShadow = true;
    plank.receiveShadow = true;
    bridge.add(plank);

    const sag = Math.sin(t * Math.PI) * 0.22;
    ropeLeftPoints.push(new THREE.Vector3(px, py + 1.02 - sag * 0.2, 4.2 - 1.18));
    ropeRightPoints.push(new THREE.Vector3(px, py + 1.02 - sag * 0.2, 4.2 + 1.18));

    if (i % 3 === 0 || i === plankCount - 1) {
      [-1.18, 1.18].forEach((rz) => {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 1.28, 8), mats.woodDark);
        post.position.set(px, py + 0.64, 4.2 + rz);
        bridge.add(post);

        // Warm bridge lanterns at entry, apex, and island landing posts
        if (i === 0 || i === 6 || i === plankCount - 1) {
          const bLantern = createHangingLantern3D(mats, 0.72);
          bLantern.position.set(px, py + 1.38, 4.2 + rz);
          bridge.add(bLantern);
        }
      });
    }
  }

  [ropeLeftPoints, ropeRightPoints].forEach((pts) => {
    const curve = new THREE.CatmullRomCurve3(pts);
    const ropeGeo = new THREE.TubeGeometry(curve, 24, 0.045, 6, false);
    const rope = new THREE.Mesh(ropeGeo, mats.brass);
    bridge.add(rope);
  });

  group.add(bridge);

  // Suspension bridge side guardrails (keeps central 2.2-unit corridor cleanly walkable!)
  colliders.push(
    createOBBCollider('bridge-rail-north', 19.25, 4.2 - 1.24, 6.28, 0.14, 0, 0.4, 3.2, 'fence'),
    createOBBCollider('bridge-rail-south', 19.25, 4.2 + 1.24, 6.28, 0.14, 0, 0.4, 3.2, 'fence')
  );

  const cx = 32;
  const cz = 3;
  const baseY = groundHeightAt(cx, cz);

  // Carved wooden "Lab Island" signboard greeting visitors off the bridge
  const labSign = createWoodenSignboard3D('Lab Island', 'Experiments', mats, 'spark', 0.88);
  const labSignY = groundHeightAt(26.4, 7.2);
  labSign.position.set(26.4, labSignY + 0.05, 7.2);
  labSign.rotation.y = -0.68;
  group.add(labSign);
  colliders.push(
    createOBBCollider('lab-island-sign', 26.4, 7.2, 1.44, 0.34, -0.68, labSignY, labSignY + 3.0, 'sign')
  );

  // Central stone lab deck with brass compass ring inlay
  const deck = new THREE.Mesh(new THREE.CylinderGeometry(6.8, 7.6, 0.5, 12), mats.stoneSlate);
  deck.position.set(cx, baseY - 0.12, cz);
  deck.receiveShadow = true;
  group.add(deck);

  const deckRing = new THREE.Mesh(new THREE.RingGeometry(5.6, 5.95, 28), mats.brass);
  deckRing.rotation.x = -Math.PI / 2;
  deckRing.position.set(cx, baseY + 0.15, cz);
  group.add(deckRing);

  // --- CENTRAL LEVITATING PROTOTYPE LAB & OBSERVATORY ---
  const floatingIsland = new THREE.Group();
  floatingIsland.position.set(cx, baseY + 5.4, cz);

  const rockUnderside = new THREE.Mesh(new THREE.ConeGeometry(3.4, 3.6, 8), mats.stoneSlate);
  rockUnderside.rotation.x = Math.PI;
  rockUnderside.position.y = -1.75;
  rockUnderside.castShadow = true;
  floatingIsland.add(rockUnderside);

  const rockCap = new THREE.Mesh(new THREE.CylinderGeometry(3.55, 3.3, 0.75, 10), mats.sageGreen);
  rockCap.position.y = 0.35;
  floatingIsland.add(rockCap);

  for (let c = 0; c < 3; c++) {
    const a = (c / 3) * Math.PI * 2;
    const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.45, 0), mats.emeraldGlow);
    crystal.scale.set(0.7, 1.9, 0.7);
    crystal.position.set(Math.cos(a) * 1.15, -3.2, Math.sin(a) * 1.15);
    floatingIsland.add(crystal);
  }

  const labCylinder = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.55, 2.0, 16), mats.glassCyan);
  labCylinder.position.set(-0.4, 1.7, -0.3);
  floatingIsland.add(labCylinder);

  const labCap = new THREE.Mesh(new THREE.CylinderGeometry(1.62, 1.55, 0.32, 16), mats.brass);
  labCap.position.set(-0.4, 2.8, -0.3);
  floatingIsland.add(labCap);

  const energyCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.72, 0), mats.cyanGlow);
  energyCore.position.set(-0.4, 1.7, -0.3);
  floatingIsland.add(energyCore);

  const labOrbitRing = new THREE.Mesh(new THREE.TorusGeometry(2.15, 0.065, 8, 28), mats.brass);
  labOrbitRing.position.set(-0.4, 1.7, -0.3);
  labOrbitRing.rotation.x = 1.15;
  floatingIsland.add(labOrbitRing);

  const scopeGroup = new THREE.Group();
  scopeGroup.position.set(1.6, 1.35, 0.8);
  const tripod = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.55, 1.1, 6), mats.woodDark);
  scopeGroup.add(tripod);
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.38, 2.2, 14), mats.brass);
  barrel.rotation.z = -0.82;
  barrel.position.set(0.45, 0.78, 0);
  scopeGroup.add(barrel);
  floatingIsland.add(scopeGroup);

  group.add(floatingIsland);

  // --- DYNAMICALLY ALLOCATED RESEARCH & PROTOTYPE STATIONS ---
  const floatingPods: THREE.Group[] = [];
  const podAllocations = getExperimentPodAllocations(EXPERIMENTS, 6);

  podAllocations.forEach(({ experiment: exp, worldPosition }, idx) => {
    const { x, z } = worldPosition;
    const gy = groundHeightAt(x, z);
    const station = new THREE.Group();
    station.position.set(x, gy + 0.05, z);
    addContactShadow(station, mats.contactShadowMat, 1.45, 0.02);

    const glowRing = createGlowRing(1.72, 0x5ae6b0);
    station.add(glowRing);

    const anchorPad = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.35, 0.35, 8), mats.stoneSlate);
    anchorPad.position.y = 0.18;
    station.add(anchorPad);

    const pod = new THREE.Group();
    pod.position.y = 1.65;
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.82, 0.08, 8, 20),
      idx % 2 === 0 ? mats.brass : mats.copper
    );
    ring.rotation.x = Math.PI / 2;
    pod.add(ring);

    const artifact = new THREE.Mesh(
      idx % 2 === 0 ? new THREE.IcosahedronGeometry(0.48, 0) : new THREE.OctahedronGeometry(0.52, 0),
      idx % 4 === 0
        ? mats.emeraldGlow
        : idx % 4 === 1
        ? mats.cyanGlow
        : idx % 4 === 2
        ? mats.amberGlow
        : mats.violetCyber
    );
    pod.add(artifact);
    station.add(pod);
    floatingPods.push(pod);

    group.add(station);

    colliders.push(
      createCylinderCollider(`lab-pod-${exp.id}`, x, z, 1.28, gy, gy + 2.8, 'exhibit')
    );

    hitboxes.push(
      createHitbox(
        3.0,
        3.2,
        3.0,
        new THREE.Vector3(x, gy, z),
        'experiment',
        exp.id,
        exp.title,
        glowRing
      )
    );
  });

  hitboxes.forEach((h) => group.add(h.mesh));

  const update = (time: number, dt: number) => {
    floatingIsland.position.y = baseY + 5.4 + Math.sin(time * 0.95) * 0.42;
    floatingIsland.rotation.y = Math.sin(time * 0.25) * 0.16;
    energyCore.rotation.y += dt * 1.4;
    energyCore.rotation.x += dt * 0.6;
    labOrbitRing.rotation.z -= dt * 0.85;

    floatingPods.forEach((pod, idx) => {
      pod.position.y = 1.65 + Math.sin(time * 1.9 + idx * 1.3) * 0.22;
      pod.rotation.y += dt * (0.7 + idx * 0.15);
    });
  };

  return { group, hitboxes, colliders, update };
}
