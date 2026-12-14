import * as THREE from 'three';
import { groundHeightAt } from '../../utils/worldMath';
import {
  addContactShadow,
  createFramedWindow3D,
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

export interface AnimatedConnectionStation {
  group: THREE.Group;
  hitboxes: InteractableHitbox[];
  colliders: WorldCollider[];
  update: (time: number, dt: number) => void;
}

/**
 * Chapter 06 — The Connection Station.
 * Features a carved wooden coastal "Contact" signboard with golden envelope icon,
 * rustic hilltop rail fence, striped lighthouse with gallery railing & rotating golden beam,
 * lantern-lit wooden sky-dock pier with mooring bollards, and moored explorer airship.
 */
export function buildConnectionStationScene(mats: WorldMaterials): AnimatedConnectionStation {
  const group = new THREE.Group();
  group.name = 'Chapter06_ConnectionStation';
  const hitboxes: InteractableHitbox[] = [];
  const colliders: WorldCollider[] = [];

  const cx = 0;
  const cz = -38;
  const baseY = groundHeightAt(cx, cz);

  // Stone harbour promontory terrace + perimeter stone curb
  const promontory = new THREE.Mesh(
    new THREE.CylinderGeometry(8.4, 9.6, 0.55, 28),
    mats.stoneWarm
  );
  promontory.position.set(cx, baseY - 0.15, cz);
  promontory.receiveShadow = true;
  group.add(promontory);

  const curb = new THREE.Mesh(new THREE.TorusGeometry(8.45, 0.18, 8, 34), mats.stoneSlate);
  curb.rotation.x = Math.PI / 2;
  curb.position.set(cx, baseY + 0.12, cz);
  group.add(curb);

  // Carved wooden "Contact" signboard with golden envelope
  const contactSign = createWoodenSignboard3D('Contact', undefined, mats, 'envelope', 1.05);
  contactSign.position.set(cx + 3.2, baseY + 0.1, cz + 5.4);
  contactSign.rotation.y = -0.35;
  group.add(contactSign);
  colliders.push(
    createOBBCollider('contact-signboard', cx + 3.2, cz + 5.4, 1.66, 0.36, -0.35, baseY, baseY + 3.2, 'sign')
  );

  const contactRing = createGlowRing(2.4, 0xf7c968);
  contactRing.position.set(cx + 3.2, baseY + 0.14, cz + 5.4);
  group.add(contactRing);

  // Rustic wooden hilltop fence flanking the Contact signboard
  for (let f = 0; f < 3; f++) {
    const fx = cx - 4.8 + f * 1.65;
    const fz = cz + 6.4;
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.22, 1.25, 0.22), mats.woodDark);
    post.position.set(fx, baseY + 0.65, fz);
    group.add(post);
  }
  [0.45, 0.9].forEach((ry) => {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.14, 0.12), mats.woodWarm);
    rail.position.set(cx - 3.15, baseY + ry, cz + 6.4);
    group.add(rail);
  });
  colliders.push(
    createOBBCollider('contact-fence', cx - 3.15, cz + 6.4, 1.88, 0.22, 0, baseY, baseY + 1.35, 'fence')
  );

  // --- COASTAL LIGHTHOUSE WITH GALLERY RAILING & FINIAL ---
  const lighthouse = new THREE.Group();
  lighthouse.position.set(cx - 2.6, baseY + 0.1, cz - 1.6);
  addContactShadow(lighthouse, mats.contactShadowMat, 3.25, 0.02);
  colliders.push(
    createCylinderCollider('contact-lighthouse', cx - 2.6, cz - 1.6, 2.22, baseY, baseY + 11.4, 'building'),
    createOBBCollider('contact-kiosk', cx - 2.6 + 2.5, cz - 1.6 + 0.8, 1.38, 1.18, 0, baseY, baseY + 3.2, 'building')
  );

  const bands = [
    { y: 1.2, rTop: 1.85, rBot: 2.15, h: 2.4, mat: mats.plasterCream },
    { y: 3.4, rTop: 1.62, rBot: 1.85, h: 2.0, mat: mats.terracotta },
    { y: 5.4, rTop: 1.42, rBot: 1.62, h: 2.0, mat: mats.plasterCream },
    { y: 7.2, rTop: 1.25, rBot: 1.42, h: 1.6, mat: mats.terracotta },
  ];
  bands.forEach((b) => {
    const seg = new THREE.Mesh(new THREE.CylinderGeometry(b.rTop, b.rBot, b.h, 18), b.mat);
    seg.position.y = b.y;
    seg.castShadow = true;
    seg.receiveShadow = true;
    lighthouse.add(seg);
  });

  const gallery = new THREE.Mesh(new THREE.CylinderGeometry(1.82, 1.58, 0.42, 18), mats.stoneSlate);
  gallery.position.y = 8.2;
  lighthouse.add(gallery);

  // Brass gallery railing ring + vertical balusters
  const galleryRail = new THREE.Mesh(new THREE.TorusGeometry(1.74, 0.055, 6, 24), mats.brass);
  galleryRail.rotation.x = Math.PI / 2;
  galleryRail.position.y = 8.82;
  lighthouse.add(galleryRail);
  for (let p = 0; p < 10; p++) {
    const a = (p / 10) * Math.PI * 2;
    const bal = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.45, 6), mats.brass);
    bal.position.set(Math.cos(a) * 1.74, 8.6, Math.sin(a) * 1.74);
    lighthouse.add(bal);
  }

  const lanternGlass = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 1.5, 16), mats.amberGlow);
  lanternGlass.position.y = 9.15;
  lighthouse.add(lanternGlass);

  const lanternRoof = new THREE.Mesh(new THREE.ConeGeometry(1.48, 1.38, 16), mats.tealDeep);
  lanternRoof.position.y = 10.55;
  lanternRoof.castShadow = true;
  lighthouse.add(lanternRoof);

  const finial = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 10), mats.brass);
  finial.position.y = 11.35;
  lighthouse.add(finial);

  const beamRig = new THREE.Group();
  beamRig.position.y = 9.15;
  const beamMat = new THREE.MeshBasicMaterial({
    color: 0xffe49e,
    transparent: true,
    opacity: 0.22,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  [-1, 1].forEach((dir) => {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(2.1, 12, 14, 1, true), beamMat);
    cone.rotation.z = dir * (Math.PI / 2);
    cone.position.x = dir * 6.4;
    beamRig.add(cone);
  });
  lighthouse.add(beamRig);

  // Harbour keeper's kiosk with mullioned window
  const kiosk = new THREE.Mesh(new THREE.BoxGeometry(2.65, 2.25, 2.25), mats.plasterCream);
  kiosk.position.set(2.5, 1.12, 0.8);
  kiosk.castShadow = true;
  lighthouse.add(kiosk);
  const kioskRoof = new THREE.Mesh(new THREE.ConeGeometry(2.25, 1.28, 4), mats.terracotta);
  kioskRoof.rotation.y = Math.PI / 4;
  kioskRoof.position.set(2.5, 2.85, 0.8);
  lighthouse.add(kioskRoof);
  const kioskWin = createFramedWindow3D(1.15, 0.9, mats);
  kioskWin.position.set(2.5, 1.28, 1.94);
  lighthouse.add(kioskWin);

  group.add(lighthouse);

  // --- WOODEN AIRSHIP SKY-DOCK PIER WITH BOLLARDS & DOCK LANTERN ---
  const pier = new THREE.Group();
  pier.position.set(cx + 4.4, baseY + 0.2, cz - 1.5);

  const deck = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.28, 3.0), mats.woodWarm);
  deck.position.set(2.8, 0.2, 0);
  deck.castShadow = true;
  deck.receiveShadow = true;
  pier.add(deck);

  [0.2, 2.8, 5.4].forEach((px) => {
    [-1.25, 1.25].forEach((pz) => {
      const piling = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 3.2, 8), mats.woodDark);
      piling.position.set(px, -1.0, pz);
      pier.add(piling);
    });
  });

  // Mooring bollards & end dock lantern post
  [1.4, 4.8].forEach((bx, idx) => {
    const bollard = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.17, 0.45, 8), mats.stoneSlate);
    bollard.position.set(bx, 0.52, -1.15);
    pier.add(bollard);
    colliders.push(
      createCylinderCollider(
        `pier-bollard-${idx}`,
        cx + 4.4 + bx,
        cz - 1.5 - 1.15,
        0.2,
        baseY + 0.3,
        baseY + 1.0,
        'prop'
      )
    );
  });
  const dockPost = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 2.1, 8), mats.woodDark);
  dockPost.position.set(5.85, 1.32, 1.2);
  pier.add(dockPost);
  colliders.push(
    createCylinderCollider('pier-dock-post', cx + 4.4 + 5.85, cz - 1.5 + 1.2, 0.16, baseY + 0.3, baseY + 2.8, 'pole')
  );
  const dockLantern = createHangingLantern3D(mats, 0.88);
  dockLantern.position.set(5.85, 2.45, 1.2);
  pier.add(dockLantern);

  group.add(pier);

  // --- MOORED EXPLORER AIRSHIP ---
  const airship = new THREE.Group();
  airship.position.set(cx + 9.2, baseY + 4.8, cz - 5.2);
  airship.rotation.y = -0.55;

  const envelope = new THREE.Mesh(new THREE.SphereGeometry(2.3, 24, 16), mats.plasterCream);
  envelope.scale.set(1.95, 0.92, 0.92);
  envelope.castShadow = true;
  airship.add(envelope);

  const band = new THREE.Mesh(new THREE.TorusGeometry(2.14, 0.14, 10, 28), mats.tealDeep);
  band.rotation.y = Math.PI / 2;
  airship.add(band);

  const brassNose = new THREE.Mesh(new THREE.ConeGeometry(0.55, 0.82, 12), mats.brass);
  brassNose.rotation.z = -Math.PI / 2;
  brassNose.position.x = 4.6;
  airship.add(brassNose);

  [
    { y: 1.3, z: 0, rx: 0 },
    { y: -1.3, z: 0, rx: 0 },
    { y: 0, z: 1.3, rx: Math.PI / 2 },
    { y: 0, z: -1.3, rx: Math.PI / 2 },
  ].forEach((f) => {
    const fin = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.1, 0.1), mats.terracotta);
    fin.position.set(-3.4, f.y, f.z);
    fin.rotation.x = f.rx;
    airship.add(fin);
  });

  const gondola = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.95, 1.15), mats.woodWarm);
  gondola.position.set(0.2, -2.85, 0);
  gondola.castShadow = true;
  airship.add(gondola);

  const gondolaWin = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.42, 1.22), mats.windowGlow);
  gondolaWin.position.set(0.2, -2.78, 0);
  airship.add(gondolaWin);

  [-0.8, 0.8].forEach((rx) => {
    const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.2, 6), mats.brass);
    cable.position.set(rx + 0.2, -2.05, 0);
    airship.add(cable);
  });

  const propeller = new THREE.Group();
  propeller.position.set(-1.18, -2.85, 0);
  const propBladeA = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.15, 0.16), mats.brass);
  const propBladeB = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.16, 1.15), mats.brass);
  propeller.add(propBladeA, propBladeB);
  airship.add(propeller);

  group.add(airship);

  hitboxes.push(
    createHitbox(
      4.5,
      4.2,
      3.5,
      new THREE.Vector3(cx + 3.2, baseY, cz + 5.4),
      'contact',
      'connection-hub',
      'Contact Dhruvan S S',
      contactRing
    )
  );
  hitboxes.push(
    createHitbox(
      7.5,
      10.0,
      7.5,
      new THREE.Vector3(cx - 1.2, baseY, cz - 1.2),
      'contact',
      'connection-hub',
      'The Connection Station'
    )
  );
  hitboxes.push(
    createHitbox(
      7.5,
      6.5,
      5.5,
      new THREE.Vector3(cx + 8.5, baseY + 1.2, cz - 4.8),
      'contact',
      'connection-airship',
      'Explorer Airship Dock'
    )
  );

  hitboxes.forEach((h) => group.add(h.mesh));

  const update = (time: number, dt: number) => {
    beamRig.rotation.y += dt * 0.55;
    airship.position.y = baseY + 4.8 + Math.sin(time * 1.15) * 0.45;
    airship.rotation.z = Math.sin(time * 0.8) * 0.04;
    propeller.rotation.x += dt * 6.5;
  };

  return { group, hitboxes, colliders, update };
}
