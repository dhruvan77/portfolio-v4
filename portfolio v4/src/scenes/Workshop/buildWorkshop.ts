import * as THREE from 'three';
import { PROJECTS, getWorkshopExhibitAllocations } from '../../data/portfolioData';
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
  localToWorldXZ,
  type WorldCollider,
} from '../../physics/collisionSystem';

export interface AnimatedWorkshop {
  group: THREE.Group;
  hitboxes: InteractableHitbox[];
  colliders: WorldCollider[];
  update: (time: number, dt: number) => void;
}

function createProjectsScreenTexture(projectCount: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 320;
  const ctx = canvas.getContext('2d')!;

  // Rich glowing cobalt-sapphire screen (matching reference board's Projects facade)
  const grad = ctx.createLinearGradient(0, 0, 512, 320);
  grad.addColorStop(0, '#164EA8');
  grad.addColorStop(0.5, '#2772D8');
  grad.addColorStop(1, '#15448E');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 320);

  // Subtle blueprint grid overlay
  ctx.strokeStyle = 'rgba(170, 224, 255, 0.12)';
  ctx.lineWidth = 1.5;
  for (let gx = 32; gx < 512; gx += 32) {
    ctx.beginPath();
    ctx.moveTo(gx, 0);
    ctx.lineTo(gx, 320);
    ctx.stroke();
  }
  for (let gy = 32; gy < 320; gy += 32) {
    ctx.beginPath();
    ctx.moveTo(0, gy);
    ctx.lineTo(512, gy);
    ctx.stroke();
  }

  ctx.strokeStyle = 'rgba(190, 232, 255, 0.34)';
  ctx.lineWidth = 4;
  ctx.strokeRect(18, 18, 476, 284);

  // Stylized glowing folder icon
  ctx.save();
  ctx.translate(256, 110);
  ctx.strokeStyle = '#EAF6FF';
  ctx.fillStyle = 'rgba(234, 246, 255, 0.16)';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(-58, -32);
  ctx.lineTo(-16, -32);
  ctx.lineTo(-2, -16);
  ctx.lineTo(58, -16);
  ctx.lineTo(58, 38);
  ctx.lineTo(-58, 38);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '800 68px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText('Projects', 256, 218);

  ctx.font = '600 20px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillStyle = '#C6E5FF';
  const label =
    projectCount === 1
      ? '1 PROJECT · CLICK TO BROWSE'
      : `${projectCount} PROJECTS · CLICK TO BROWSE`;
  ctx.fillText(label, 256, 268);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Chapter 01 — The Invention Workshop.
 * Data-driven & auto-scaling: dynamically reads featured projects from src/data/projects.ts,
 * renders up to 5 featured 3D pedestals without crowding the courtyard, and turns the
 * glowing "Projects" pavilion screen into an interactive trigger for the full ProjectGallery.
 */
export function buildWorkshopScene(mats: WorldMaterials): AnimatedWorkshop {
  const group = new THREE.Group();
  group.name = 'Chapter01_Workshop';
  const hitboxes: InteractableHitbox[] = [];
  const colliders: WorldCollider[] = [];

  const cx = -24;
  const cz = 8;
  const baseY = groundHeightAt(cx, cz);

  // Circular cobblestone workshop courtyard pad + stone curb border
  const courtyard = new THREE.Mesh(
    new THREE.CylinderGeometry(11.6, 12.2, 0.36, 36),
    mats.stoneWarm
  );
  courtyard.position.set(cx, baseY - 0.12, cz);
  courtyard.receiveShadow = true;
  group.add(courtyard);

  const curb = new THREE.Mesh(new THREE.TorusGeometry(11.65, 0.18, 8, 40), mats.stoneSlate);
  curb.rotation.x = Math.PI / 2;
  curb.position.set(cx, baseY + 0.06, cz);
  group.add(curb);

  const innerRing = new THREE.Mesh(new THREE.RingGeometry(8.8, 9.25, 36), mats.brass);
  innerRing.rotation.x = -Math.PI / 2;
  innerRing.position.set(cx, baseY + 0.08, cz);
  group.add(innerRing);

  // Main Inventor's Pavilion Backdrop (pulled cleanly behind the project pedestals!)
  const pavilion = new THREE.Group();
  const pavX = cx - 1.8;
  const pavZ = cz - 10.6;
  const pavRot = 0.18;
  pavilion.position.set(pavX, baseY + 0.06, pavZ);
  pavilion.rotation.y = pavRot;

  // Solid colliders for pavilion main hall, porch railings, crate & columns
  colliders.push(
    createOBBCollider('workshop-pavilion-hall', pavX, pavZ, 5.38, 2.82, pavRot, baseY, baseY + 6.5, 'building')
  );
  [-4.4, 4.4].forEach((rx, idx) => {
    const pos = localToWorldXZ(pavX, pavZ, pavRot, rx, 4.15);
    colliders.push(
      createOBBCollider(`workshop-porch-rail-${idx}`, pos.x, pos.z, 1.24, 0.16, pavRot, baseY, baseY + 1.6, 'fence')
    );
  });
  const crateW = localToWorldXZ(pavX, pavZ, pavRot, -4.65, 3.2);
  colliders.push(
    createOBBCollider('workshop-porch-crate', crateW.x, crateW.z, 0.5, 0.5, pavRot + 0.25, baseY, baseY + 1.45, 'prop')
  );
  [-5.45, 5.45].forEach((bx, idx) => {
    const pos = localToWorldXZ(pavX, pavZ, pavRot, bx, 3.85);
    colliders.push(
      createCylinderCollider(`workshop-porch-col-${idx}`, pos.x, pos.z, 0.28, baseY, baseY + 5.2, 'pole')
    );
  });

  // Raised timber porch deck, railing posts & wooden steps
  const deck = new THREE.Mesh(new THREE.BoxGeometry(11.8, 0.56, 7.4), mats.woodWarm);
  deck.position.set(0, 0.28, 0.6);
  deck.castShadow = true;
  deck.receiveShadow = true;
  pavilion.add(deck);

  // Stone foundation skirt beneath deck
  const deckStone = new THREE.Mesh(new THREE.BoxGeometry(12.1, 0.32, 7.7), mats.stoneSlate);
  deckStone.position.set(0, 0.06, 0.6);
  pavilion.add(deckStone);

  for (let st = 0; st < 2; st++) {
    const step = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.24, 0.68), mats.woodDark);
    step.position.set(0, 0.12 + st * 0.2, 4.6 - st * 0.48);
    pavilion.add(step);
  }

  // Porch side railings & workshop barrel/crate props
  [-4.4, 4.4].forEach((rx) => {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.12, 0.14), mats.woodDark);
    rail.position.set(rx, 1.35, 4.15);
    pavilion.add(rail);
  });

  const crate = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.84, 0.92), mats.woodWarm);
  crate.position.set(-4.65, 0.96, 3.2);
  crate.rotation.y = 0.25;
  crate.castShadow = true;
  pavilion.add(crate);

  const hallBase = new THREE.Mesh(new THREE.BoxGeometry(10.6, 4.6, 5.4), mats.woodWarm);
  hallBase.position.y = 2.8;
  hallBase.castShadow = true;
  hallBase.receiveShadow = true;
  pavilion.add(hallBase);

  // Heavy dark timber corner columns + knee braces
  [
    [-5.25, -2.65],
    [5.25, -2.65],
    [-5.25, 2.65],
    [5.25, 2.65],
    [-5.45, 3.85],
    [5.45, 3.85],
  ].forEach(([bx, bz]) => {
    const beam = new THREE.Mesh(new THREE.BoxGeometry(0.42, 4.9, 0.42), mats.woodDark);
    beam.position.set(bx, 2.85, bz);
    beam.castShadow = true;
    pavilion.add(beam);
  });

  // Front overhanging timber eave lintel & side framed windows
  const frontEave = new THREE.Mesh(new THREE.BoxGeometry(11.6, 0.32, 0.42), mats.woodDark);
  frontEave.position.set(0, 5.08, 3.85);
  pavilion.add(frontEave);

  [-5.32, 5.32].forEach((sx) => {
    const sideWin = createFramedWindow3D(1.3, 1.35, mats, { flowerBox: true });
    sideWin.position.set(sx, 2.9, 0);
    sideWin.rotation.y = sx > 0 ? Math.PI / 2 : -Math.PI / 2;
    pavilion.add(sideWin);
  });

  // Glowing holographic "Projects" display screen dynamically reflecting total project count
  const projScreenTex = createProjectsScreenTexture(PROJECTS.length);
  mats.textures.push(projScreenTex);
  const screenMat = new THREE.MeshStandardMaterial({
    map: projScreenTex,
    emissive: 0x3282f0,
    emissiveMap: projScreenTex,
    emissiveIntensity: 0.52,
    roughness: 0.22,
    metalness: 0.1,
  });
  const screenFrame = new THREE.Mesh(new THREE.BoxGeometry(6.15, 3.6, 0.36), mats.woodDark);
  screenFrame.position.set(0, 2.85, 2.72);
  pavilion.add(screenFrame);

  const screenFace = new THREE.Mesh(new THREE.PlaneGeometry(5.55, 3.15), screenMat);
  screenFace.position.set(0, 2.85, 2.92);
  pavilion.add(screenFace);

  // Handcrafted hanging wrought-iron porch lanterns flanking the Projects screen
  [-3.85, 3.85].forEach((lx) => {
    const lantern = createHangingLantern3D(mats, 1.05);
    lantern.position.set(lx, 3.42, 3.62);
    pavilion.add(lantern);
  });

  // Pitched terracotta shingle workshop roof + glowing attic dormer with mullions
  const roof = new THREE.Mesh(new THREE.ConeGeometry(8.3, 3.45, 4), mats.terracotta);
  roof.rotation.y = Math.PI / 4;
  roof.scale.set(1.26, 1, 0.84);
  roof.position.y = 6.75;
  roof.castShadow = true;
  pavilion.add(roof);

  const atticDormer = new THREE.Mesh(new THREE.BoxGeometry(2.15, 1.5, 1.65), mats.woodWarm);
  atticDormer.position.set(0, 6.45, 2.55);
  pavilion.add(atticDormer);
  const atticCap = new THREE.Mesh(new THREE.ConeGeometry(1.78, 0.96, 4), mats.woodDark);
  atticCap.rotation.y = Math.PI / 4;
  atticCap.position.set(0, 7.64, 2.55);
  pavilion.add(atticCap);
  const atticWin = createFramedWindow3D(1.15, 0.85, mats);
  atticWin.position.set(0, 6.42, 3.35);
  pavilion.add(atticWin);

  // Rooftop satellite dish
  const satGroup = new THREE.Group();
  satGroup.position.set(-4.2, 6.35, 1.5);
  const satMast = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 1.4, 8), mats.steel);
  satGroup.add(satMast);
  const satDish = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 0.25, 0.45, 16), mats.steel);
  satDish.position.set(0, 0.9, 0);
  satDish.rotation.z = 0.55;
  satDish.rotation.x = 0.25;
  satGroup.add(satDish);
  const satFeed = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), mats.amberGlow);
  satFeed.position.set(-0.28, 1.32, 0.16);
  satGroup.add(satFeed);
  pavilion.add(satGroup);

  // Spinning rooftop brass windmill gear
  const windmillMast = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 3.5, 10), mats.woodDark);
  windmillMast.position.set(4.8, 6.4, 1.2);
  pavilion.add(windmillMast);

  const windmillRotor = new THREE.Group();
  windmillRotor.position.set(4.8, 7.85, 1.45);
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.35, 14), mats.brass);
  hub.rotation.x = Math.PI / 2;
  windmillRotor.add(hub);
  for (let i = 0; i < 6; i++) {
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.28, 2.25, 0.08), mats.copper);
    const angle = (i / 6) * Math.PI * 2;
    blade.position.set(Math.cos(angle) * 1.15, Math.sin(angle) * 1.15, 0);
    blade.rotation.z = angle + Math.PI / 2;
    windmillRotor.add(blade);
  }
  pavilion.add(windmillRotor);

  group.add(pavilion);

  // Clickable hitbox on the glowing "Projects" screen to open the full expandable ProjectGallery!
  const screenWorldPos = new THREE.Vector3(cx - 1.4, baseY, cz - 7.6);
  hitboxes.push(
    createHitbox(
      6.4,
      4.8,
      2.8,
      screenWorldPos,
      'projects-gallery',
      'all-projects',
      `Browse All Projects (${PROJECTS.length})`
    )
  );

  // --- DYNAMICALLY ALLOCATED PROJECT EXHIBITS (Up to 5 featured pedestals in 3D!) ---
  const spinningGears: THREE.Object3D[] = [];
  const floatingCrystalBars: THREE.Object3D[] = [];
  const roomAgents: THREE.Object3D[] = [];
  const genericOrbs: THREE.Object3D[] = [];
  let ecoTurbine: THREE.Object3D | null = null;
  let kestrelHead: THREE.Object3D | null = null;
  const kestrelWings: THREE.Object3D[] = [];

  const createPedestal = (x: number, z: number) => {
    const pGroup = new THREE.Group();
    const py = groundHeightAt(x, z);
    pGroup.position.set(x, py + 0.04, z);
    addContactShadow(pGroup, mats.contactShadowMat, 2.18, 0.02);

    const glowRing = createGlowRing(2.28, 0xf7c968);
    pGroup.add(glowRing);

    const plinth = new THREE.Mesh(new THREE.CylinderGeometry(1.92, 2.06, 0.16, 18), mats.stoneSlate);
    plinth.position.y = 0.08;
    pGroup.add(plinth);

    const base = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 1.92, 0.42, 18), mats.woodDark);
    base.position.y = 0.32;
    base.castShadow = true;
    base.receiveShadow = true;
    pGroup.add(base);

    const rim = new THREE.Mesh(new THREE.TorusGeometry(1.72, 0.075, 8, 26), mats.brass);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.54;
    pGroup.add(rim);

    const top = new THREE.Mesh(new THREE.CylinderGeometry(1.62, 1.68, 0.14, 18), mats.plasterCream);
    top.position.y = 0.56;
    top.receiveShadow = true;
    pGroup.add(top);

    group.add(pGroup);
    return { pGroup, glowRing };
  };

  const workshopAllocations = getWorkshopExhibitAllocations(PROJECTS, 5);

  workshopAllocations.forEach(({ project, worldPosition }) => {
    const { x, z } = worldPosition;
    const { pGroup: ped, glowRing } = createPedestal(x, z);
    const style = project.exhibitStyle ?? project.id;

    if (style === 'finwise' || project.id === 'finwise-ai') {
      const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.9, 1.15, 1.25), mats.tealDeep);
      chassis.position.y = 1.22;
      chassis.castShadow = true;
      ped.add(chassis);

      const brassTop = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.25, 1.08), mats.brass);
      brassTop.position.y = 1.9;
      ped.add(brassTop);

      const gear = new THREE.Group();
      gear.position.set(-0.98, 1.3, 0);
      const gearRing = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.09, 8, 16), mats.brass);
      gearRing.rotation.y = Math.PI / 2;
      gear.add(gearRing);
      for (let t = 0; t < 8; t++) {
        const tooth = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.16, 0.14), mats.brass);
        const a = (t / 8) * Math.PI * 2;
        tooth.position.set(0, Math.cos(a) * 0.5, Math.sin(a) * 0.5);
        gear.add(tooth);
      }
      ped.add(gear);
      spinningGears.push(gear);

      [-0.45, 0.45].forEach((dx) => {
        const dial = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.12, 16), mats.amberGlow);
        dial.rotation.x = Math.PI / 2;
        dial.position.set(dx, 1.26, 0.64);
        ped.add(dial);
      });

      [0.55, 0.85, 1.25, 0.95, 1.45].forEach((h, idx) => {
        const bar = new THREE.Mesh(
          new THREE.OctahedronGeometry(0.19, 0),
          idx % 2 === 0 ? mats.cyanGlow : mats.amberGlow
        );
        bar.scale.set(0.85, h * 2.1, 0.85);
        bar.position.set(-0.68 + idx * 0.34, 2.22 + h * 0.45, 0);
        ped.add(bar);
        floatingCrystalBars.push(bar);
      });
    } else if (style === 'room-in-the-box' || project.id === 'room-in-the-box') {
      const walls = new THREE.Mesh(
        new THREE.CylinderGeometry(1.42, 1.48, 0.95, 8, 1, true, 0.4, Math.PI * 1.45),
        mats.woodWarm
      );
      walls.position.y = 1.1;
      walls.castShadow = true;
      ped.add(walls);

      const tableStem = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.32, 0.55, 12), mats.woodDark);
      tableStem.position.y = 0.9;
      ped.add(tableStem);

      const tableTop = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.72, 0.14, 10), mats.cyanGlow);
      tableTop.position.y = 1.22;
      ped.add(tableTop);

      const agentColors = [mats.terracotta, mats.tealDeep, mats.brass, mats.violetCyber];
      for (let i = 0; i < 4; i++) {
        const angle = (i / 4) * Math.PI * 2 + 0.4;
        const fig = new THREE.Group();
        fig.position.set(Math.cos(angle) * 1.02, 0.66, Math.sin(angle) * 1.02);

        const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.14, 0.28, 6, 10), agentColors[i]);
        body.position.y = 0.35;
        body.castShadow = true;
        fig.add(body);

        const head = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 12), mats.plasterCream);
        head.position.y = 0.72;
        fig.add(head);

        const orb = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 10), mats.amberGlow);
        orb.position.y = 1.08;
        fig.add(orb);

        ped.add(fig);
        roomAgents.push(fig);
      }
    } else if (style === 'storefront' || project.id === 'little-things-studio') {
      const shopBody = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.85, 1.45), mats.plasterCream);
      shopBody.position.y = 1.56;
      shopBody.castShadow = true;
      ped.add(shopBody);

      const roofTrim = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.24, 1.68), mats.terracotta);
      roofTrim.position.y = 2.56;
      ped.add(roofTrim);

      for (let s = 0; s < 5; s++) {
        const stripe = new THREE.Mesh(
          new THREE.BoxGeometry(0.4, 0.12, 0.74),
          s % 2 === 0 ? mats.terracotta : mats.plasterCream
        );
        stripe.position.set(-0.8 + s * 0.4, 2.06, 0.98);
        stripe.rotation.x = 0.32;
        ped.add(stripe);
      }

      const win = createFramedWindow3D(0.95, 0.78, mats);
      win.position.set(0.36, 1.32, 0.72);
      ped.add(win);

      const door = new THREE.Mesh(new THREE.BoxGeometry(0.55, 1.1, 0.12), mats.woodWarm);
      door.position.set(-0.62, 1.2, 0.72);
      ped.add(door);

      const gift1 = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.34, 0.38), mats.terracotta);
      gift1.position.set(0.85, 0.8, 1.05);
      ped.add(gift1);
      const gift2 = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.28, 0.3), mats.tealDeep);
      gift2.position.set(0.45, 0.77, 1.12);
      ped.add(gift2);
    } else if (style === 'green-ai' || project.id === 'green-ai') {
      const domeBase = new THREE.Mesh(new THREE.CylinderGeometry(1.25, 1.38, 0.65, 14), mats.emeraldEco);
      domeBase.position.y = 0.96;
      domeBase.castShadow = true;
      ped.add(domeBase);

      [
        { x: -0.62, z: 0.32, h: 0.72, r: 0.18 },
        { x: 0.0, z: 0.18, h: 1.18, r: 0.24 },
        { x: 0.62, z: -0.15, h: 1.62, r: 0.28 },
      ].forEach((tier) => {
        const core = new THREE.Mesh(
          new THREE.CylinderGeometry(tier.r, tier.r * 1.1, tier.h, 6),
          mats.emeraldGlow
        );
        core.position.set(tier.x, 1.28 + tier.h * 0.5, tier.z);
        ped.add(core);
      });

      const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 2.35, 10), mats.brass);
      mast.position.set(-0.55, 2.08, -0.45);
      ped.add(mast);

      const turbine = new THREE.Group();
      turbine.position.set(-0.55, 3.22, -0.32);
      const tHub = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 10), mats.brass);
      turbine.add(tHub);
      for (let b = 0; b < 3; b++) {
        const blade = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.88, 0.04), mats.plasterCream);
        const a = (b / 3) * Math.PI * 2;
        blade.position.set(Math.cos(a) * 0.44, Math.sin(a) * 0.44, 0);
        blade.rotation.z = a + Math.PI / 2;
        turbine.add(blade);
      }
      ped.add(turbine);
      ecoTurbine = turbine;

      for (let f = 0; f < 5; f++) {
        const a = (f / 5) * Math.PI * 2;
        const bush = new THREE.Mesh(new THREE.DodecahedronGeometry(0.32, 0), mats.sageGreen);
        bush.position.set(Math.cos(a) * 1.25, 0.82, Math.sin(a) * 1.25);
        ped.add(bush);
      }
    } else if (style === 'kestrel' || project.id === 'kestrel-ai') {
      const desk = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.22, 1.25), mats.woodWarm);
      desk.position.y = 1.03;
      desk.castShadow = true;
      ped.add(desk);

      const botBody = new THREE.Mesh(new THREE.SphereGeometry(0.58, 18, 16), mats.cobaltCity);
      botBody.scale.set(1.0, 1.08, 0.95);
      botBody.position.y = 1.7;
      botBody.castShadow = true;
      ped.add(botBody);

      const belly = new THREE.Mesh(new THREE.SphereGeometry(0.46, 14, 12), mats.plasterCream);
      belly.position.set(0, 1.64, 0.26);
      ped.add(belly);

      const collar = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.08, 10, 20), mats.copper);
      collar.rotation.x = Math.PI / 2;
      collar.position.y = 2.06;
      ped.add(collar);

      const head = new THREE.Group();
      head.position.set(0, 2.33, 0);
      const skull = new THREE.Mesh(new THREE.SphereGeometry(0.44, 16, 14), mats.plasterCream);
      skull.castShadow = true;
      head.add(skull);

      [-0.17, 0.17].forEach((ex) => {
        const eyeRim = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.028, 8, 16), mats.brass);
        eyeRim.position.set(ex, 0.02, 0.39);
        head.add(eyeRim);
        const eyeGlow = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 10), mats.amberGlow);
        eyeGlow.position.set(ex, 0.02, 0.38);
        head.add(eyeGlow);
      });

      const beak = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.22, 8), mats.brass);
      beak.rotation.x = Math.PI / 2;
      beak.position.set(0, -0.06, 0.48);
      head.add(beak);
      ped.add(head);
      kestrelHead = head;

      [-1, 1].forEach((side) => {
        const wing = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.65, 0.42), mats.copper);
        wing.position.set(side * 0.62, 1.8, -0.08);
        wing.rotation.z = side * -0.28;
        ped.add(wing);
        kestrelWings.push(wing);
      });
    } else {
      // Automatic polished 3D invention sculpture for any newly added featured project!
      const coreGroup = new THREE.Group();
      coreGroup.position.y = 1.65;
      const ringA = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.07, 8, 22), mats.brass);
      const ringB = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.06, 8, 20), mats.copper);
      ringB.rotation.x = Math.PI / 2;
      const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.38, 0), mats.cyanGlow);
      coreGroup.add(ringA, ringB, gem);
      ped.add(coreGroup);
      genericOrbs.push(coreGroup);
    }

    const pedY = groundHeightAt(x, z);
    colliders.push(
      createCylinderCollider(`workshop-pedestal-${project.id}`, x, z, 1.92, pedY, pedY + 3.2, 'exhibit')
    );

    hitboxes.push(
      createHitbox(
        3.6,
        3.8,
        3.6,
        new THREE.Vector3(x, pedY, z),
        'project',
        project.id,
        project.title,
        glowRing
      )
    );
  });

  hitboxes.forEach((h) => group.add(h.mesh));

  const update = (time: number, dt: number) => {
    windmillRotor.rotation.z -= dt * 0.78;
    satGroup.rotation.y = Math.sin(time * 0.6) * 0.45;
    spinningGears.forEach((g) => {
      g.rotation.x += dt * 1.1;
    });
    floatingCrystalBars.forEach((bar, i) => {
      bar.position.y += Math.sin(time * 2.2 + i * 0.9) * dt * 0.14;
    });
    roomAgents.forEach((fig, i) => {
      fig.position.y = 0.66 + Math.max(0, Math.sin(time * 2.6 + i * 1.5)) * 0.12;
    });
    genericOrbs.forEach((orb, i) => {
      orb.rotation.y += dt * 0.85;
      orb.position.y = 1.65 + Math.sin(time * 2.0 + i) * 0.12;
    });
    if (ecoTurbine) {
      ecoTurbine.rotation.z -= dt * 1.8;
    }
    if (kestrelHead) {
      kestrelHead.rotation.y = Math.sin(time * 1.3) * 0.28;
      kestrelHead.rotation.z = Math.sin(time * 0.9) * 0.08;
    }
    kestrelWings.forEach((w, idx) => {
      const side = idx === 0 ? -1 : 1;
      w.rotation.z = side * (-0.28 + Math.sin(time * 2.8) * 0.12);
    });
  };

  return { group, hitboxes, colliders, update };
}
