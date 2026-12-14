import * as THREE from 'three';
import type { CharacterPose } from '../../animations/characterStateMachine';
import { addContactShadow, type WorldMaterials } from '../../scenes/materials';

export interface ExplorerRig {
  root: THREE.Group;
  bodyPivot: THREE.Group;
  torso: THREE.Group;
  headPivot: THREE.Group;
  leftEye: THREE.Group;
  rightEye: THREE.Group;
  leftArmPivot: THREE.Group;
  rightArmPivot: THREE.Group;
  leftForearmPivot: THREE.Group;
  rightForearmPivot: THREE.Group;
  leftLegPivot: THREE.Group;
  rightLegPivot: THREE.Group;
  leftKneePivot: THREE.Group;
  rightKneePivot: THREE.Group;
  packPivot: THREE.Group;
  scarfSegments: THREE.Group[];
  compassCharm: THREE.Mesh;
  contactShadow: THREE.Mesh;
  applyPose: (pose: CharacterPose, lookAtYawOffset?: number, lookAtPitchOffset?: number) => void;
}

/**
 * Generates a subtle tactile cotton-fleece weave texture for the crimson hoodie
 * so it reads as cozy stitched fabric rather than uniform flat plastic.
 */
function createHoodieFabricTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#C92C2F';
  ctx.fillRect(0, 0, 128, 128);

  // Fine knit ribs & subtle warm heather flecks
  for (let y = 0; y < 128; y += 3) {
    ctx.fillStyle = y % 6 === 0 ? 'rgba(255, 196, 186, 0.08)' : 'rgba(72, 10, 14, 0.09)';
    ctx.fillRect(0, y, 128, 1.5);
  }
  for (let x = 0; x < 128; x += 4) {
    ctx.fillStyle = x % 8 === 0 ? 'rgba(255, 220, 210, 0.05)' : 'rgba(64, 8, 12, 0.05)';
    ctx.fillRect(x, 0, 1.5, 128);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  return tex;
}

/**
 * Generates a diagonal denim twill texture for the explorer's cuffed indigo shorts.
 */
function createDenimTwillTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#384D69';
  ctx.fillRect(0, 0, 128, 128);

  ctx.strokeStyle = 'rgba(130, 166, 206, 0.13)';
  ctx.lineWidth = 1.4;
  for (let i = -128; i < 256; i += 6) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + 128, 128);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(20, 30, 44, 0.14)';
  for (let i = -128; i < 256; i += 6) {
    ctx.beginPath();
    ctx.moveTo(i + 3, 0);
    ctx.lineTo(i + 131, 128);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  return tex;
}

/**
 * Creates a sculpted, curved tapered hair-clump geometry using a custom CatmullRom
 * loft profile so every hair lock has organic tapered tips and layered flow
 * instead of primitive spheres.
 */
function createTaperedHairLockGeometry(
  length = 0.28,
  baseRadius = 0.075,
  bend = 0.08,
  twist = 0.0
): THREE.BufferGeometry {
  const rings = 9;
  const radial = 8;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let r = 0; r <= rings; r++) {
    const t = r / rings;
    // Asymmetric swell near root-mid, graceful sharp animated-film taper to tip
    const profile =
      t < 0.25
        ? 0.65 + (t / 0.25) * 0.35
        : Math.pow(Math.max(0.03, 1 - (t - 0.25) / 0.75), 1.35);
    const rx = baseRadius * profile * 1.18;
    const rz = baseRadius * profile * 0.76;

    const cy = -t * length;
    const cz = Math.sin(t * Math.PI) * bend;
    const cx = Math.sin(t * Math.PI * 0.85) * twist;

    for (let s = 0; s <= radial; s++) {
      const a = (s / radial) * Math.PI * 2;
      const vx = cx + Math.cos(a) * rx;
      const vz = cz + Math.sin(a) * rz;
      positions.push(vx, cy, vz);
      uvs.push(s / radial, t);
    }
  }

  const stride = radial + 1;
  for (let r = 0; r < rings; r++) {
    for (let s = 0; s < radial; s++) {
      const a = r * stride + s;
      const b = a + 1;
      const c = a + stride;
      const d = c + 1;
      indices.push(a, c, b, b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Character 2.0 — Stylized animated-film 3D explorer protagonist.
 * Preserves the recognizable character identity (youthful tousled espresso hair,
 * crimson adventure hoodie, indigo cuffed shorts, red-and-white sneakers,
 * leather backpack with blueprint & compass, golden-ochre scarf) while elevating
 * facial proportions, 7 smooth facial expressions, sculpted multi-tone hair locks,
 * tactile fabric details, subtle chest emblem & wrist smartband, and refined limb craft.
 */
export function createExplorerCharacter(mats: WorldMaterials): ExplorerRig {
  const root = new THREE.Group();
  root.name = 'ExplorerCharacter';

  // Soft radial contact shadow directly on ground
  const contactShadow = addContactShadow(root, mats.contactShadowMat, 0.76, 0.024);

  const hoodieTex = createHoodieFabricTexture();
  const denimTex = createDenimTwillTexture();
  mats.textures.push(hoodieTex, denimTex);

  // Character-specific stylized PBR materials
  const skinMat = new THREE.MeshStandardMaterial({
    color: 0xf7caa7,
    roughness: 0.54,
    metalness: 0.02,
  });
  const skinShadowMat = new THREE.MeshStandardMaterial({
    color: 0xe3a884,
    roughness: 0.62,
    metalness: 0.01,
  });
  const noseTipMat = new THREE.MeshStandardMaterial({
    color: 0xf2b595,
    roughness: 0.52,
    metalness: 0.02,
  });
  const blushMat = new THREE.MeshStandardMaterial({
    color: 0xe9836f,
    roughness: 0.74,
    metalness: 0.0,
    transparent: true,
    opacity: 0.55,
  });

  // Layered multi-tone hair palette (rich warm espresso + sunlit chestnut highlights + deep shadow nape)
  const hairBaseMat = new THREE.MeshStandardMaterial({
    color: 0x352218,
    roughness: 0.56,
    metalness: 0.07,
  });
  const hairHighlightMat = new THREE.MeshStandardMaterial({
    color: 0x523624,
    roughness: 0.46,
    metalness: 0.1,
  });
  const hairDeepMat = new THREE.MeshStandardMaterial({
    color: 0x241710,
    roughness: 0.68,
    metalness: 0.04,
  });

  const hoodieMat = new THREE.MeshStandardMaterial({
    map: hoodieTex,
    color: 0xffffff,
    roughness: 0.76,
    metalness: 0.03,
  });
  const hoodieDarkMat = new THREE.MeshStandardMaterial({
    color: 0x971d21,
    roughness: 0.82,
    metalness: 0.03,
  });
  const hoodieInnerMat = new THREE.MeshStandardMaterial({
    color: 0x621417,
    roughness: 0.88,
    metalness: 0.02,
  });
  const denimMat = new THREE.MeshStandardMaterial({
    map: denimTex,
    color: 0xffffff,
    roughness: 0.84,
    metalness: 0.03,
  });
  const denimCuffMat = new THREE.MeshStandardMaterial({
    color: 0x5c7491,
    roughness: 0.8,
    metalness: 0.02,
  });
  const sockMat = new THREE.MeshStandardMaterial({
    color: 0xf8f4ec,
    roughness: 0.76,
    metalness: 0.0,
  });
  const sneakerRedMat = new THREE.MeshStandardMaterial({
    color: 0xc92c2e,
    roughness: 0.48,
    metalness: 0.06,
  });
  const sneakerWhiteMat = new THREE.MeshStandardMaterial({
    color: 0xfbf8f1,
    roughness: 0.52,
    metalness: 0.02,
  });
  const soleTreadMat = new THREE.MeshStandardMaterial({
    color: 0x3b3532,
    roughness: 0.9,
    metalness: 0.02,
  });
  const leatherPackMat = new THREE.MeshStandardMaterial({
    color: 0x7d4c2a,
    roughness: 0.62,
    metalness: 0.08,
  });
  const leatherStrapMat = new THREE.MeshStandardMaterial({
    color: 0x4f2d16,
    roughness: 0.68,
    metalness: 0.08,
  });
  const scarfMat = new THREE.MeshStandardMaterial({
    color: 0xe79e3c,
    roughness: 0.76,
    metalness: 0.02,
  });
  const wristbandMat = new THREE.MeshStandardMaterial({
    color: 0x26313d,
    roughness: 0.42,
    metalness: 0.22,
  });
  const scleraMat = new THREE.MeshStandardMaterial({
    color: 0xfffdf9,
    roughness: 0.14,
    metalness: 0.02,
  });
  const limbalMat = new THREE.MeshStandardMaterial({
    color: 0x3a1f10,
    roughness: 0.14,
    metalness: 0.08,
  });
  const irisMat = new THREE.MeshStandardMaterial({
    color: 0x764121,
    roughness: 0.12,
    metalness: 0.1,
  });
  const pupilMat = new THREE.MeshStandardMaterial({
    color: 0x140f0e,
    roughness: 0.08,
    metalness: 0.16,
  });
  const lashMat = new THREE.MeshStandardMaterial({
    color: 0x221510,
    roughness: 0.55,
    metalness: 0.04,
  });
  const mouthInnerMat = new THREE.MeshStandardMaterial({
    color: 0x8f3636,
    roughness: 0.55,
    metalness: 0.02,
  });
  const catchlightMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const blueprintMat = new THREE.MeshStandardMaterial({
    color: 0x90d7e6,
    roughness: 0.6,
    metalness: 0.05,
  });

  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  // --- ARTICULATED LEGS WITH KNEES & CRAFTED RED-AND-WHITE SNEAKERS ---
  const createLeg = (side: -1 | 1) => {
    const hipPivot = new THREE.Group();
    hipPivot.position.set(side * 0.148, 0.65, 0);

    // Rolled denim thigh / shorts leg with subtle side stitch detail
    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.112, 0.102, 0.29, 14), denimMat);
    thigh.position.y = -0.145;
    thigh.castShadow = true;
    hipPivot.add(thigh);

    const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.103, 0.026, 8, 16), denimCuffMat);
    cuff.rotation.x = Math.PI / 2;
    cuff.position.y = -0.285;
    hipPivot.add(cuff);

    // Knee pivot -> lower leg + sock + stylized chunky sneaker
    const kneePivot = new THREE.Group();
    kneePivot.position.set(0, -0.295, 0);
    hipPivot.add(kneePivot);

    const shin = new THREE.Mesh(new THREE.CylinderGeometry(0.069, 0.064, 0.21, 12), skinMat);
    shin.position.y = -0.105;
    shin.castShadow = true;
    kneePivot.add(shin);

    const sock = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.07, 0.095, 12), sockMat);
    sock.position.y = -0.22;
    kneePivot.add(sock);

    const sockStripe = new THREE.Mesh(new THREE.TorusGeometry(0.074, 0.008, 6, 14), sneakerRedMat);
    sockStripe.rotation.x = Math.PI / 2;
    sockStripe.position.y = -0.19;
    kneePivot.add(sockStripe);

    // Stylized sneaker (dark tread + cream midsole + red upper + side stripes + toe cap + lace bars)
    const shoeGroup = new THREE.Group();
    shoeGroup.position.set(0, -0.295, 0.052);

    const outsole = new THREE.Mesh(new THREE.BoxGeometry(0.184, 0.024, 0.318), soleTreadMat);
    outsole.position.set(0, -0.048, 0.01);
    shoeGroup.add(outsole);

    const midsole = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.055, 0.312), sneakerWhiteMat);
    midsole.position.set(0, -0.015, 0.01);
    midsole.castShadow = true;
    shoeGroup.add(midsole);

    const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.086, 0.135, 8, 14), sneakerRedMat);
    upper.rotation.x = Math.PI / 2;
    upper.position.set(0, 0.04, 0.0);
    upper.castShadow = true;
    shoeGroup.add(upper);

    // Ankle collar & heel pull tab
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.076, 0.022, 8, 14), sneakerWhiteMat);
    collar.rotation.x = Math.PI / 2;
    collar.position.set(0, 0.09, -0.055);
    shoeGroup.add(collar);

    const heelTab = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.05, 0.016), sneakerWhiteMat);
    heelTab.position.set(0, 0.11, -0.135);
    heelTab.rotation.x = -0.25;
    shoeGroup.add(heelTab);

    // Sculpted white rubber toe bumper
    const toeCap = new THREE.Mesh(new THREE.SphereGeometry(0.084, 12, 10), sneakerWhiteMat);
    toeCap.scale.set(1.02, 0.7, 0.88);
    toeCap.position.set(0, 0.026, 0.116);
    shoeGroup.add(toeCap);

    // Crisp white sneaker side stripes
    [-1, 1].forEach((sx) => {
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.032, 0.11), sneakerWhiteMat);
      stripe.position.set(sx * 0.084, 0.038, 0.01);
      stripe.rotation.x = -0.18;
      shoeGroup.add(stripe);
    });

    // Three clean white laces across tongue
    for (let l = 0; l < 3; l++) {
      const lace = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.095, 6), sneakerWhiteMat);
      lace.rotation.z = Math.PI / 2;
      lace.position.set(0, 0.096 - l * 0.016, 0.022 + l * 0.03);
      shoeGroup.add(lace);
    }

    kneePivot.add(shoeGroup);
    bodyPivot.add(hipPivot);

    return { hipPivot, kneePivot };
  };

  const leftLeg = createLeg(-1);
  const rightLeg = createLeg(1);

  // --- TORSO (CRAFTED CRIMSON ADVENTURE HOODIE + LAYERED HOOD + DEV EMBLEM) ---
  const torso = new THREE.Group();
  torso.position.set(0, 0.65, 0);
  bodyPivot.add(torso);

  // Denim pelvis transition
  const pelvis = new THREE.Mesh(new THREE.CylinderGeometry(0.23, 0.222, 0.16, 16), denimMat);
  pelvis.position.y = 0.04;
  torso.add(pelvis);

  // Tapered sculpted hoodie body (slightly sleeker athletic adventure proportions)
  const hoodieBody = new THREE.Mesh(new THREE.CylinderGeometry(0.242, 0.305, 0.61, 20), hoodieMat);
  hoodieBody.position.y = 0.36;
  hoodieBody.castShadow = true;
  torso.add(hoodieBody);

  // Subtle shoulder yoke dome for organic rounded trapezius contour
  const shoulderCap = new THREE.Mesh(new THREE.SphereGeometry(0.25, 16, 12), hoodieMat);
  shoulderCap.scale.set(1.16, 0.44, 0.92);
  shoulderCap.position.set(0, 0.62, 0);
  shoulderCap.castShadow = true;
  torso.add(shoulderCap);

  // Ribbed hem at bottom of hoodie + subtle waist seam ring
  const hoodieHem = new THREE.Mesh(new THREE.TorusGeometry(0.288, 0.042, 10, 22), hoodieDarkMat);
  hoodieHem.rotation.x = Math.PI / 2;
  hoodieHem.position.y = 0.095;
  torso.add(hoodieHem);

  // Front kangaroo pocket with curved edge & stitched top welt
  const pocket = new THREE.Mesh(new THREE.BoxGeometry(0.31, 0.165, 0.072), hoodieDarkMat);
  pocket.position.set(0, 0.235, 0.268);
  torso.add(pocket);

  const pocketWelt = new THREE.Mesh(new THREE.BoxGeometry(0.318, 0.022, 0.078), hoodieInnerMat);
  pocketWelt.position.set(0, 0.312, 0.268);
  torso.add(pocketWelt);

  // Subtle brass explorer code emblem pin on left chest
  const emblemBase = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.044, 0.016, 14), mats.brass);
  emblemBase.rotation.x = Math.PI / 2;
  emblemBase.position.set(0.115, 0.48, 0.252);
  torso.add(emblemBase);

  const emblemCenter = new THREE.Mesh(new THREE.CylinderGeometry(0.031, 0.031, 0.02, 12), mats.tealDeep);
  emblemCenter.rotation.x = Math.PI / 2;
  emblemCenter.position.set(0.115, 0.48, 0.254);
  torso.add(emblemCenter);

  // Layered hoodie collar & draped back hood with dark inner lining
  const hoodCollar = new THREE.Mesh(new THREE.TorusGeometry(0.228, 0.072, 12, 22), hoodieMat);
  hoodCollar.rotation.x = Math.PI / 2;
  hoodCollar.position.y = 0.655;
  hoodCollar.castShadow = true;
  torso.add(hoodCollar);

  const hoodFold = new THREE.Mesh(new THREE.SphereGeometry(0.235, 16, 12), hoodieDarkMat);
  hoodFold.scale.set(1.16, 0.62, 0.96);
  hoodFold.position.set(0, 0.635, -0.17);
  hoodFold.castShadow = true;
  torso.add(hoodFold);

  const hoodInner = new THREE.Mesh(new THREE.SphereGeometry(0.165, 12, 10), hoodieInnerMat);
  hoodInner.scale.set(1.08, 0.5, 0.8);
  hoodInner.position.set(0, 0.655, -0.12);
  torso.add(hoodInner);

  // Cream drawstrings with gleaming brass aglet tips
  [-0.07, 0.07].forEach((dx) => {
    const string = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.21, 8), sneakerWhiteMat);
    string.position.set(dx, 0.51, 0.262);
    string.rotation.z = dx * 0.42;
    torso.add(string);

    const aglet = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.013, 0.032, 8), mats.brass);
    aglet.position.set(dx * 0.96, 0.405, 0.265);
    torso.add(aglet);
  });

  // --- 4-SEGMENT ARTICULATED TRAILING EXPLORER SCARF ---
  const scarfRing = new THREE.Mesh(new THREE.TorusGeometry(0.208, 0.052, 10, 20), scarfMat);
  scarfRing.rotation.x = Math.PI / 2;
  scarfRing.position.y = 0.705;
  torso.add(scarfRing);

  const scarfSegments: THREE.Group[] = [];
  let scarfParent: THREE.Object3D = torso;
  for (let s = 0; s < 4; s++) {
    const segPivot = new THREE.Group();
    if (s === 0) {
      // Drapes cleanly off the right shoulder outside the backpack silhouette (zero backpack clipping)
      segPivot.position.set(0.245, 0.68, -0.09);
      segPivot.rotation.z = 0.14;
    } else {
      segPivot.position.set(0, -0.095, -0.025);
    }
    const segWidth = 0.105 - s * 0.01;
    const segMesh = new THREE.Mesh(
      new THREE.BoxGeometry(segWidth, 0.125, 0.032),
      s % 2 === 0 ? scarfMat : mats.terracotta
    );
    segMesh.position.set(0, -0.052, -0.012);
    segMesh.castShadow = true;
    segPivot.add(segMesh);

    // Subtle fringed tassel tips on final segment
    if (s === 3) {
      [-0.024, 0, 0.024].forEach((fx) => {
        const fringe = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.004, 0.045, 6), scarfMat);
        fringe.position.set(fx, -0.128, -0.014);
        segPivot.add(fringe);
      });
    }

    scarfParent.add(segPivot);
    scarfSegments.push(segPivot);
    scarfParent = segPivot;
  }

  // --- SECONDARY-MOTION LEATHER ADVENTURER BACKPACK ---
  const packPivot = new THREE.Group();
  packPivot.position.set(0, 0.43, -0.31);
  torso.add(packPivot);

  const packCore = new THREE.Mesh(new THREE.BoxGeometry(0.41, 0.44, 0.23), leatherPackMat);
  packCore.castShadow = true;
  packPivot.add(packCore);

  const packTop = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.115, 0.41, 12), leatherPackMat);
  packTop.rotation.z = Math.PI / 2;
  packTop.position.set(0, 0.205, 0);
  packPivot.add(packTop);

  // Front pack zippered pocket
  const packFrontPocket = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.16, 0.06), leatherStrapMat);
  packFrontPocket.position.set(0, -0.11, -0.135);
  packPivot.add(packFrontPocket);

  // Darker leather flap + dual brass buckles
  const packFlap = new THREE.Mesh(new THREE.BoxGeometry(0.43, 0.155, 0.255), leatherStrapMat);
  packFlap.position.set(0, 0.155, -0.01);
  packPivot.add(packFlap);

  [-0.12, 0.12].forEach((bx) => {
    const strap = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.32, 0.028), leatherStrapMat);
    strap.position.set(bx, 0.02, -0.128);
    packPivot.add(strap);

    const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.055, 0.038), mats.brass);
    buckle.position.set(bx, -0.02, -0.138);
    packPivot.add(buckle);

    // Shoulder harness straps wrapping cleanly over shoulders
    const shoulderStrap = new THREE.Mesh(new THREE.TorusGeometry(0.235, 0.024, 6, 16, Math.PI), leatherStrapMat);
    shoulderStrap.rotation.y = Math.PI / 2;
    shoulderStrap.position.set(bx * 1.42, 0.475, 0.02);
    torso.add(shoulderStrap);
  });

  // Rolled cyan blueprint map tied with leather bands + canteen pouch + glowing compass charm
  const mapRoll = new THREE.Mesh(new THREE.CylinderGeometry(0.054, 0.054, 0.39, 14), blueprintMat);
  mapRoll.rotation.z = Math.PI / 2;
  mapRoll.position.set(0, 0.295, -0.01);
  packPivot.add(mapRoll);

  [-0.11, 0.11].forEach((tx) => {
    const tie = new THREE.Mesh(new THREE.TorusGeometry(0.056, 0.011, 6, 12), leatherStrapMat);
    tie.rotation.y = Math.PI / 2;
    tie.position.set(tx, 0.295, -0.01);
    packPivot.add(tie);
  });

  const sidePouch = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.062, 0.19, 10), leatherStrapMat);
  sidePouch.position.set(0.245, -0.08, 0);
  packPivot.add(sidePouch);

  const compassCharm = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.072, 0.038, 16), mats.brass);
  compassCharm.rotation.x = Math.PI / 2;
  compassCharm.position.set(-0.18, -0.22, -0.14);
  packPivot.add(compassCharm);

  const compassFace = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, 0.042, 14), mats.cyanGlow);
  compassFace.rotation.x = Math.PI / 2;
  compassCharm.add(compassFace);

  // --- ARTICULATED ARMS WITH ELBOWS, WRISTBAND & SCULPTED HANDS ---
  const createArm = (side: -1 | 1) => {
    const shoulderPivot = new THREE.Group();
    shoulderPivot.position.set(side * 0.328, 0.575, 0.01);

    // Subtle dark crimson raglan shoulder accent ring
    const raglanAccent = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.014, 6, 14), hoodieDarkMat);
    raglanAccent.rotation.y = Math.PI / 2;
    raglanAccent.position.set(-side * 0.025, 0.01, 0);
    shoulderPivot.add(raglanAccent);

    const upperSleeve = new THREE.Mesh(new THREE.CapsuleGeometry(0.084, 0.16, 8, 12), hoodieMat);
    upperSleeve.position.y = -0.11;
    upperSleeve.castShadow = true;
    shoulderPivot.add(upperSleeve);

    const forearmPivot = new THREE.Group();
    forearmPivot.position.set(0, -0.228, 0);
    shoulderPivot.add(forearmPivot);

    const lowerSleeve = new THREE.Mesh(new THREE.CapsuleGeometry(0.074, 0.135, 8, 12), hoodieMat);
    lowerSleeve.position.y = -0.09;
    lowerSleeve.castShadow = true;
    forearmPivot.add(lowerSleeve);

    const wristCuff = new THREE.Mesh(new THREE.CylinderGeometry(0.078, 0.072, 0.055, 12), hoodieDarkMat);
    wristCuff.position.y = -0.188;
    forearmPivot.add(wristCuff);

    // Explorer smart-band on left wrist
    if (side === -1) {
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.032, 12), wristbandMat);
      band.position.y = -0.222;
      forearmPivot.add(band);

      const watchDial = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.026, 0.018), mats.cyanGlow);
      watchDial.position.set(-0.048, -0.222, 0.035);
      watchDial.rotation.y = -0.6;
      forearmPivot.add(watchDial);
    }

    // Sculpted palm + grouped fingers contour + articulated thumb
    const handGroup = new THREE.Group();
    handGroup.position.set(0, -0.258, 0.01);

    const palm = new THREE.Mesh(new THREE.SphereGeometry(0.076, 12, 12), skinMat);
    palm.scale.set(0.95, 1.05, 0.85);
    palm.castShadow = true;
    handGroup.add(palm);

    const fingers = new THREE.Mesh(new THREE.CapsuleGeometry(0.052, 0.042, 6, 10), skinMat);
    fingers.scale.set(1.12, 0.9, 0.72);
    fingers.position.set(0, -0.048, 0.016);
    fingers.rotation.x = 0.18;
    handGroup.add(fingers);

    const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.024, 0.035, 6, 8), skinMat);
    thumb.position.set(-side * 0.058, -0.01, 0.042);
    thumb.rotation.z = side * 0.55;
    thumb.rotation.x = 0.25;
    handGroup.add(thumb);

    forearmPivot.add(handGroup);
    torso.add(shoulderPivot);
    return { shoulderPivot, forearmPivot };
  };

  const leftArm = createArm(-1);
  const rightArm = createArm(1);

  // --- EXPRESSIVE SCULPTED HEAD, 7-EXPRESSION FACE RIG & MULTI-LAYER SCULPTED HAIR ---
  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.765, 0);
  torso.add(headPivot);

  // Neck
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.118, 0.13, 12), skinMat);
  neck.position.y = 0.045;
  headPivot.add(neck);

  // Smooth unified sculpted warm cartoon head (zero chin intersection seam!)
  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.362, 32, 24), skinMat);
  cranium.scale.set(1.04, 1.01, 0.99);
  cranium.position.y = 0.315;
  cranium.castShadow = true;
  headPivot.add(cranium);

  // Sculpted ears with warm inner ear contour
  [-1, 1].forEach((side) => {
    const earGroup = new THREE.Group();
    earGroup.position.set(side * 0.352, 0.295, -0.015);
    earGroup.rotation.y = side * 0.18;

    const outerEar = new THREE.Mesh(new THREE.SphereGeometry(0.076, 12, 12), skinMat);
    outerEar.scale.set(0.52, 1.06, 0.82);
    earGroup.add(outerEar);

    const innerEar = new THREE.Mesh(new THREE.SphereGeometry(0.044, 10, 10), skinShadowMat);
    innerEar.scale.set(0.36, 0.82, 0.65);
    innerEar.position.set(side * 0.016, 0.0, 0.022);
    earGroup.add(innerEar);

    headPivot.add(earGroup);
  });

  // Expressive multi-layer eyes with animated upper & lower eyelids
  interface EyeParts {
    group: THREE.Group;
    upperLid: THREE.Mesh;
    lowerLid: THREE.Mesh;
  }

  const createEye = (side: -1 | 1): EyeParts => {
    const eyeGroup = new THREE.Group();
    // Seated cleanly into the orbital plane so eyes look big & warm in front AND flush in side profile
    eyeGroup.position.set(side * 0.128, 0.302, 0.296);
    eyeGroup.rotation.y = side * 0.17;

    // Soft warm eye-socket bevel ring
    const socket = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.011, 8, 20), skinShadowMat);
    socket.scale.set(1.04, 1.12, 0.48);
    socket.position.z = -0.008;
    eyeGroup.add(socket);

    const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.077, 16, 14), scleraMat);
    sclera.scale.set(1.04, 1.12, 0.5);
    eyeGroup.add(sclera);

    // Rich layered limbal ring + warm amber-brown iris + glossy pupil
    const limbal = new THREE.Mesh(new THREE.SphereGeometry(0.058, 14, 14), limbalMat);
    limbal.scale.set(1.02, 1.08, 0.42);
    limbal.position.set(-side * 0.006, -0.002, 0.022);
    eyeGroup.add(limbal);

    const iris = new THREE.Mesh(new THREE.SphereGeometry(0.051, 14, 14), irisMat);
    iris.scale.set(1.02, 1.08, 0.42);
    iris.position.set(-side * 0.006, -0.002, 0.026);
    eyeGroup.add(iris);

    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.032, 12, 12), pupilMat);
    pupil.scale.set(1.0, 1.06, 0.4);
    pupil.position.set(-side * 0.006, -0.002, 0.034);
    eyeGroup.add(pupil);

    // Primary + secondary glossy specular catchlights
    const catchBig = new THREE.Mesh(new THREE.SphereGeometry(0.017, 8, 8), catchlightMat);
    catchBig.position.set(0.018, 0.024, 0.044);
    eyeGroup.add(catchBig);

    const catchSmall = new THREE.Mesh(new THREE.SphereGeometry(0.0085, 6, 6), catchlightMat);
    catchSmall.position.set(-0.017, -0.018, 0.043);
    eyeGroup.add(catchSmall);

    // Curved upper lash rim & articulated upper eyelid cap
    const upperLid = new THREE.Mesh(
      new THREE.SphereGeometry(0.082, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.44),
      skinMat
    );
    upperLid.scale.set(1.05, 1.13, 0.56);
    upperLid.rotation.x = -0.86; // open resting position showing bright eyes
    eyeGroup.add(upperLid);

    const upperLash = new THREE.Mesh(
      new THREE.TorusGeometry(0.08, 0.0085, 6, 16, Math.PI * 0.85),
      lashMat
    );
    upperLash.rotation.z = Math.PI * 0.08;
    upperLash.position.set(0, 0.008, 0.022);
    upperLid.add(upperLash);

    // Subtle lower eyelid for genuine happy smile squint
    const lowerLid = new THREE.Mesh(
      new THREE.SphereGeometry(0.081, 12, 8, 0, Math.PI * 2, Math.PI * 0.58, Math.PI * 0.42),
      skinMat
    );
    lowerLid.scale.set(1.05, 1.12, 0.54);
    lowerLid.rotation.x = 0.44;
    eyeGroup.add(lowerLid);

    headPivot.add(eyeGroup);
    return { group: eyeGroup, upperLid, lowerLid };
  };

  const leftEyeParts = createEye(-1);
  const rightEyeParts = createEye(1);

  // Soft warm cheeks
  const cheekMeshes: THREE.Mesh[] = [];
  [-0.218, 0.218].forEach((cx) => {
    const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.056, 12, 10), blushMat);
    cheek.scale.set(1.26, 0.64, 0.28);
    cheek.position.set(cx, 0.216, 0.278);
    headPivot.add(cheek);
    cheekMeshes.push(cheek);
  });

  // Sculpted stylized nose (subtle bridge + soft warm button tip)
  const noseBridge = new THREE.Mesh(new THREE.CapsuleGeometry(0.019, 0.032, 6, 8), skinMat);
  noseBridge.position.set(0, 0.268, 0.34);
  noseBridge.rotation.x = -0.22;
  headPivot.add(noseBridge);

  const noseTip = new THREE.Mesh(new THREE.SphereGeometry(0.032, 12, 10), noseTipMat);
  noseTip.scale.set(1.08, 0.82, 0.82);
  noseTip.position.set(0, 0.244, 0.354);
  headPivot.add(noseTip);

  // Articulated expressive eyebrows clearly framed below the swept forehead fringe
  const createBrow = (side: -1 | 1) => {
    const browPivot = new THREE.Group();
    browPivot.position.set(side * 0.128, 0.422, 0.312);
    browPivot.rotation.y = side * 0.16;
    const browMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.017, 0.088, 6, 10), hairBaseMat);
    browMesh.rotation.z = Math.PI / 2;
    browMesh.scale.set(1.0, 1.0, 0.62);
    browPivot.add(browMesh);
    headPivot.add(browPivot);
    return browPivot;
  };
  const leftBrowPivot = createBrow(-1);
  const rightBrowPivot = createBrow(1);

  // Expressive mouth rig seated flush against lower cheek curve (zero profile protrusion)
  const mouthPivot = new THREE.Group();
  mouthPivot.position.set(0, 0.188, 0.308);
  headPivot.add(mouthPivot);

  const smileArc = new THREE.Mesh(
    new THREE.TorusGeometry(0.062, 0.011, 8, 16, Math.PI * 0.74),
    hairBaseMat
  );
  smileArc.rotation.z = Math.PI * 1.13;
  smileArc.position.set(0, 0.02, 0.004);
  mouthPivot.add(smileArc);

  const openMouth = new THREE.Mesh(new THREE.SphereGeometry(0.038, 12, 10), mouthInnerMat);
  openMouth.scale.set(1.02, 0.01, 0.24);
  openMouth.position.set(0, -0.008, -0.004);
  openMouth.visible = false;
  mouthPivot.add(openMouth);

  // --- LAYERED SCULPTED STYLIZED HAIR (ANIMATED-FILM TOUSLED VOLUME ABOVE BROW LINE) ---
  // Clean sculpted scalp crown sitting high enough so forehead & expressive brows are 100% visible!
  const hairCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.382, 26, 20, 0, Math.PI * 2, 0, Math.PI * 0.45),
    hairBaseMat
  );
  hairCap.scale.set(1.05, 1.06, 1.06);
  hairCap.position.set(0, 0.365, -0.048);
  hairCap.rotation.x = -0.26;
  hairCap.castShadow = true;
  headPivot.add(hairCap);

  // Sculpted back hair shell hugging the rear cranium and nape cleanly
  const backHairShell = new THREE.Mesh(new THREE.SphereGeometry(0.362, 22, 18), hairDeepMat);
  backHairShell.scale.set(1.06, 0.96, 0.88);
  backHairShell.position.set(0, 0.355, -0.125);
  backHairShell.castShadow = true;
  headPivot.add(backHairShell);

  // Voluminous tousled wave puffs forming the organic Pixar-style crown silhouette
  const crownWaveSpecs: Array<{
    pos: [number, number, number];
    scale: [number, number, number];
    rot: [number, number, number];
    mat: THREE.Material;
  }> = [
    { pos: [-0.08, 0.69, 0.1], scale: [0.19, 0.14, 0.22], rot: [0.22, -0.24, 0.28], mat: hairHighlightMat },
    { pos: [0.11, 0.67, 0.08], scale: [0.21, 0.145, 0.21], rot: [0.18, 0.28, -0.32], mat: hairBaseMat },
    { pos: [0.02, 0.72, -0.06], scale: [0.22, 0.15, 0.23], rot: [-0.25, 0.1, 0.12], mat: hairHighlightMat },
    { pos: [-0.22, 0.62, -0.02], scale: [0.18, 0.14, 0.2], rot: [0.1, -0.45, 0.38], mat: hairBaseMat },
    { pos: [0.24, 0.6, -0.02], scale: [0.18, 0.14, 0.2], rot: [0.1, 0.45, -0.38], mat: hairHighlightMat },
    { pos: [-0.14, 0.61, -0.22], scale: [0.19, 0.16, 0.19], rot: [-0.35, -0.3, 0.2], mat: hairBaseMat },
    { pos: [0.15, 0.6, -0.22], scale: [0.19, 0.16, 0.19], rot: [-0.35, 0.3, -0.2], mat: hairDeepMat },
  ];
  crownWaveSpecs.forEach((cw) => {
    const puff = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 12), cw.mat);
    puff.position.set(cw.pos[0], cw.pos[1], cw.pos[2]);
    puff.scale.set(cw.scale[0], cw.scale[1], cw.scale[2]);
    puff.rotation.set(cw.rot[0], cw.rot[1], cw.rot[2]);
    puff.castShadow = true;
    headPivot.add(puff);
  });

  // Shared sculpted tapered lock geometries (grow downward along -Y, curving gently forward +Z)
  const fringeGeo = createTaperedHairLockGeometry(0.24, 0.095, 0.062, 0.045);
  const crestGeo = createTaperedHairLockGeometry(0.32, 0.115, 0.088, 0.038);
  const sideGeo = createTaperedHairLockGeometry(0.25, 0.075, 0.045, 0.018);
  const napeGeo = createTaperedHairLockGeometry(0.27, 0.09, 0.052, 0.015);

  interface HairLockSpec {
    geo: THREE.BufferGeometry;
    mat: THREE.Material;
    pos: [number, number, number];
    rot: [number, number, number];
    scale: [number, number, number];
  }

  const hairLocks: HairLockSpec[] = [
    // Asymmetrical side-swept front bangs framing the upper forehead above the eyebrows!
    { geo: fringeGeo, mat: hairHighlightMat, pos: [-0.12, 0.665, 0.245], rot: [-0.42, -0.18, 0.58], scale: [1.18, 0.92, 0.88] },
    { geo: fringeGeo, mat: hairBaseMat, pos: [0.04, 0.675, 0.255], rot: [-0.44, 0.12, -0.62], scale: [1.12, 0.88, 0.88] },
    { geo: fringeGeo, mat: hairHighlightMat, pos: [0.18, 0.635, 0.21], rot: [-0.36, 0.42, -0.52], scale: [1.02, 0.86, 0.86] },
    { geo: fringeGeo, mat: hairBaseMat, pos: [-0.25, 0.605, 0.175], rot: [-0.3, -0.48, 0.46], scale: [0.98, 0.88, 0.86] },

    // Windswept expressive crown curls arching naturally across the top (never vertical horns!)
    { geo: crestGeo, mat: hairHighlightMat, pos: [-0.08, 0.725, 0.12], rot: [-1.42, -0.25, 0.42], scale: [1.14, 0.96, 0.9] },
    { geo: crestGeo, mat: hairBaseMat, pos: [0.09, 0.73, 0.06], rot: [-1.48, 0.22, -0.36], scale: [1.16, 0.98, 0.92] },
    { geo: crestGeo, mat: hairHighlightMat, pos: [-0.18, 0.695, -0.02], rot: [-1.35, -0.55, 0.34], scale: [1.02, 0.92, 0.88] },
    { geo: crestGeo, mat: hairBaseMat, pos: [0.19, 0.685, -0.04], rot: [-1.35, 0.55, -0.34], scale: [1.02, 0.92, 0.88] },

    // Sculpted sideburns & temple sweeps hugging smoothly by the ears
    { geo: sideGeo, mat: hairBaseMat, pos: [-0.345, 0.52, 0.075], rot: [-0.1, -1.35, 0.14], scale: [0.98, 1.0, 0.88] },
    { geo: sideGeo, mat: hairBaseMat, pos: [0.345, 0.52, 0.075], rot: [-0.1, 1.35, -0.14], scale: [0.98, 1.0, 0.88] },
    { geo: sideGeo, mat: hairHighlightMat, pos: [-0.352, 0.56, -0.04], rot: [0.12, -1.55, 0.08], scale: [1.06, 1.05, 0.9] },
    { geo: sideGeo, mat: hairHighlightMat, pos: [0.352, 0.56, -0.04], rot: [0.12, 1.55, -0.08], scale: [1.06, 1.05, 0.9] },

    // Layered tapered nape locks (rich back-of-head silhouette during exploration!)
    { geo: napeGeo, mat: hairBaseMat, pos: [0, 0.58, -0.345], rot: [-0.36, Math.PI, 0.04], scale: [1.22, 1.1, 0.95] },
    { geo: napeGeo, mat: hairHighlightMat, pos: [-0.15, 0.56, -0.315], rot: [-0.34, Math.PI - 0.36, -0.14], scale: [1.12, 1.04, 0.92] },
    { geo: napeGeo, mat: hairHighlightMat, pos: [0.15, 0.56, -0.315], rot: [-0.34, Math.PI + 0.36, 0.14], scale: [1.12, 1.04, 0.92] },
    { geo: napeGeo, mat: hairDeepMat, pos: [-0.26, 0.5, -0.225], rot: [-0.26, Math.PI - 0.78, -0.16], scale: [0.98, 0.96, 0.88] },
    { geo: napeGeo, mat: hairDeepMat, pos: [0.26, 0.5, -0.225], rot: [-0.26, Math.PI + 0.78, 0.16], scale: [0.98, 0.96, 0.88] },
    { geo: napeGeo, mat: hairDeepMat, pos: [-0.08, 0.38, -0.335], rot: [-0.2, Math.PI - 0.16, -0.08], scale: [0.94, 0.82, 0.82] },
    { geo: napeGeo, mat: hairDeepMat, pos: [0.08, 0.38, -0.335], rot: [-0.2, Math.PI + 0.16, 0.08], scale: [0.94, 0.82, 0.82] },
  ];

  hairLocks.forEach((lk) => {
    const m = new THREE.Mesh(lk.geo, lk.mat);
    m.position.set(lk.pos[0], lk.pos[1], lk.pos[2]);
    m.rotation.set(lk.rot[0], lk.rot[1], lk.rot[2]);
    m.scale.set(lk.scale[0], lk.scale[1], lk.scale[2]);
    m.castShadow = true;
    headPivot.add(m);
  });

  // Heroic miniature scale across the sunlit 3D archipelago
  root.scale.setScalar(1.42);

  const applyPose = (
    pose: CharacterPose,
    lookAtYawOffset = 0,
    lookAtPitchOffset = 0
  ) => {
    // Ground height + jump arc + squash-and-stretch spring
    bodyPivot.position.y = pose.bodyBobY + pose.airY;
    bodyPivot.rotation.x = pose.bodyTiltX;
    bodyPivot.rotation.z = pose.bodyTiltZ;
    bodyPivot.scale.set(pose.squashScaleX, pose.squashScaleY, pose.squashScaleX);

    // Contact shadow softens & shrinks as character jumps into the air
    const shadowScale = Math.max(0.45, 1 - pose.airY * 0.22);
    contactShadow.scale.setScalar(shadowScale);

    torso.scale.set(pose.breathScale, 1, pose.breathScale);

    // Head animation + curious look-at toward nearby interactive landmarks
    headPivot.rotation.y = THREE.MathUtils.clamp(pose.headYaw + lookAtYawOffset, -0.75, 0.75);
    headPivot.rotation.x = THREE.MathUtils.clamp(pose.headPitch + lookAtPitchOffset, -0.38, 0.35);
    headPivot.rotation.z = pose.headRoll;

    // Animated blinking & expression eyelids
    const blinkClosed = THREE.MathUtils.clamp(1 - pose.eyeScaleY / Math.max(0.7, pose.eyeWide), 0, 1);
    const wideBoost = THREE.MathUtils.clamp((pose.eyeWide - 1.0) * 1.4, -0.18, 0.26);
    const upperAngle = -0.82 - wideBoost + blinkClosed * 1.06;
    leftEyeParts.upperLid.rotation.x = upperAngle;
    rightEyeParts.upperLid.rotation.x = upperAngle;

    // Gentle lower eyelid squint when smiling warmly
    const happySquint = Math.max(0, pose.mouthSmile - 0.55) * 0.42;
    leftEyeParts.lowerLid.rotation.x = 0.46 - happySquint;
    rightEyeParts.lowerLid.rotation.x = 0.46 - happySquint;

    // Subtle eye scale response for wide-eyed surprise
    const eyeY = THREE.MathUtils.clamp(pose.eyeWide, 0.88, 1.14);
    leftEyeParts.group.scale.set(1, eyeY, 1);
    rightEyeParts.group.scale.set(1, eyeY, 1);

    // Articulated eyebrows (height, tilt, and natural asymmetry for curious/thinking)
    leftBrowPivot.position.y = 0.422 + pose.browHeight + pose.browAsym;
    rightBrowPivot.position.y = 0.422 + pose.browHeight - pose.browAsym;
    leftBrowPivot.rotation.z = -pose.browTilt;
    rightBrowPivot.rotation.z = pose.browTilt;

    // Expressive mouth rig (smile width/curvature + flush open-mouth cavity)
    mouthPivot.position.x = pose.mouthOffsetX;
    const smileW = 0.78 + pose.mouthSmile * 0.42;
    const smileH = 0.48 + pose.mouthSmile * 0.72;
    smileArc.scale.set(smileW, smileH, 1);
    smileArc.position.y = 0.02 + (1 - smileH) * 0.016;

    if (pose.mouthOpen > 0.08) {
      openMouth.visible = true;
      openMouth.scale.set(0.62 + pose.mouthOpen * 0.45, pose.mouthOpen * 0.78, 0.22);
      openMouth.position.y = -0.008 - pose.mouthOpen * 0.005;
    } else {
      openMouth.visible = false;
    }

    // Cheek warmth expression response
    blushMat.opacity = THREE.MathUtils.clamp(0.45 * pose.cheekWarmth, 0.32, 0.68);
    for (let i = 0; i < cheekMeshes.length; i++) {
      const cScale = 0.92 + pose.cheekWarmth * 0.12;
      cheekMeshes[i].scale.set(1.28 * cScale, 0.65 * cScale, 0.32);
    }

    // Articulated arms & elbows (with safe lateral clearance so arms never clip torso)
    leftArm.shoulderPivot.rotation.x = pose.leftArmX;
    leftArm.shoulderPivot.rotation.z = pose.leftArmZ;
    leftArm.forearmPivot.rotation.x = pose.leftForearmX;

    rightArm.shoulderPivot.rotation.x = pose.rightArmX;
    rightArm.shoulderPivot.rotation.z = pose.rightArmZ;
    rightArm.forearmPivot.rotation.x = pose.rightForearmX;

    // Articulated legs & knees
    leftLeg.hipPivot.rotation.x = pose.leftLegX;
    leftLeg.kneePivot.rotation.x = pose.leftKneeX;
    rightLeg.hipPivot.rotation.x = pose.rightLegX;
    rightLeg.kneePivot.rotation.x = pose.rightKneeX;

    // Secondary backpack bounce & compass swing
    packPivot.position.y = 0.43 + pose.packBounceY;
    packPivot.rotation.x = pose.packPitch;
    compassCharm.rotation.z = Math.sin(pose.scarfWave * 2.2) * 0.32;

    // 4-segment trailing scarf physics draping naturally behind right shoulder (clear of backpack)
    for (let i = 0; i < scarfSegments.length; i++) {
      const ang = pose.scarfAngles[i] ?? pose.scarfWave * 0.4;
      scarfSegments[i].rotation.x = (i === 0 ? 0.18 : 0.08) + Math.min(0.68, Math.max(-0.1, ang * 0.55));
      scarfSegments[i].rotation.z = (i === 0 ? 0.14 : 0.02) + Math.sin(ang * 2.0 + i * 0.7) * 0.09;
    }
  };

  return {
    root,
    bodyPivot,
    torso,
    headPivot,
    leftEye: leftEyeParts.group,
    rightEye: rightEyeParts.group,
    leftArmPivot: leftArm.shoulderPivot,
    rightArmPivot: rightArm.shoulderPivot,
    leftForearmPivot: leftArm.forearmPivot,
    rightForearmPivot: rightArm.forearmPivot,
    leftLegPivot: leftLeg.hipPivot,
    rightLegPivot: rightLeg.hipPivot,
    leftKneePivot: leftLeg.kneePivot,
    rightKneePivot: rightLeg.kneePivot,
    packPivot,
    scarfSegments,
    compassCharm,
    contactShadow,
    applyPose,
  };
}
