import * as THREE from 'three';
import { CERTIFICATIONS, getCompletedCertificates, getLibraryPodiumAllocations } from '../../data/portfolioData';
import { groundHeightAt } from '../../utils/worldMath';
import {
  addContactShadow,
  createFramedWindow3D,
  createGlowRing,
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

export interface AnimatedLibrary {
  group: THREE.Group;
  hitboxes: InteractableHitbox[];
  colliders: WorldCollider[];
  update: (time: number, dt: number) => void;
}

/**
 * Chapter 03 — The Knowledge Library.
 * Auto-scaling & data-driven: dynamically places up to 6 terrace podiums from src/data/certificates.ts
 * while making the carved "Library" signboard clickable to browse the complete searchable
 * CertificateGallery (scales cleanly to 30+ credentials!).
 */
export function buildLibraryScene(mats: WorldMaterials): AnimatedLibrary {
  const group = new THREE.Group();
  group.name = 'Chapter03_Library';
  const hitboxes: InteractableHitbox[] = [];
  const colliders: WorldCollider[] = [];

  const cx = 18;
  const cz = -22;
  const baseY = groundHeightAt(cx, cz);

  const lowerStep = new THREE.Mesh(new THREE.CylinderGeometry(11.6, 12.2, 0.45, 36), mats.stoneWarm);
  lowerStep.position.set(cx, baseY - 0.14, cz);
  lowerStep.receiveShadow = true;
  group.add(lowerStep);

  const curb = new THREE.Mesh(new THREE.TorusGeometry(11.65, 0.18, 8, 40), mats.stoneSlate);
  curb.rotation.x = Math.PI / 2;
  curb.position.set(cx, baseY + 0.08, cz);
  group.add(curb);

  // Carved wooden "Library" signboard framing the terrace approach — clickable to open full Archive!
  const libSign = createWoodenSignboard3D(
    'Library',
    `${getCompletedCertificates().length} Certificates`,
    mats,
    'book',
    0.94
  );
  const signX = cx - 5.2;
  const signZ = cz + 7.4;
  libSign.position.set(signX, baseY + 0.08, signZ);
  libSign.rotation.y = -0.35;
  group.add(libSign);
  colliders.push(
    createOBBCollider('library-signboard', signX, signZ, 1.52, 0.36, -0.35, baseY, baseY + 3.2, 'sign')
  );

  const libSignRing = createGlowRing(2.15, 0xf7c968);
  libSignRing.position.set(signX, baseY + 0.12, signZ);
  group.add(libSignRing);

  hitboxes.push(
    createHitbox(
      3.8,
      3.4,
      2.4,
      new THREE.Vector3(signX, baseY, signZ),
      'certificates-gallery',
      'all-certificates',
      `Browse All Certificates (${getCompletedCertificates().length})`,
      libSignRing
    )
  );

  // Grand Rotunda Library Hall with colonnade bases, capitals & mullioned windows
  const hall = new THREE.Group();
  hall.position.set(cx, baseY + 0.08, cz - 2.6);
  addContactShadow(hall, mats.contactShadowMat, 6.25, 0.02);

  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(5.85, 6.1, 0.48, 20), mats.stoneSlate);
  plinth.position.y = 0.24;
  hall.add(plinth);

  const drum = new THREE.Mesh(new THREE.CylinderGeometry(5.2, 5.55, 5.1, 20), mats.plasterCream);
  drum.position.y = 2.8;
  drum.castShadow = true;
  drum.receiveShadow = true;
  hall.add(drum);

  for (let c = 0; c < 8; c++) {
    const a = (c / 8) * Math.PI * 2;
    const colX = Math.cos(a) * 5.45;
    const colZ = Math.sin(a) * 5.45;

    const colBase = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.46, 0.32, 10), mats.stoneSlate);
    colBase.position.set(colX, 0.62, colZ);
    hall.add(colBase);

    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.34, 4.5, 10), mats.stoneWarm);
    col.position.set(colX, 2.95, colZ);
    col.castShadow = true;
    hall.add(col);

    const colCap = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.34, 0.28, 10), mats.brass);
    colCap.position.set(colX, 5.2, colZ);
    hall.add(colCap);

    const wa = a + Math.PI / 8;
    const win = createFramedWindow3D(1.05, 2.6, mats);
    win.position.set(Math.cos(wa) * 5.32, 2.95, Math.sin(wa) * 5.32);
    win.rotation.y = -wa + Math.PI / 2;
    hall.add(win);
  }

  const cornice = new THREE.Mesh(new THREE.CylinderGeometry(5.9, 5.6, 0.55, 24), mats.stoneWarm);
  cornice.position.y = 5.55;
  hall.add(cornice);

  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(5.1, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.5),
    mats.cobaltCity
  );
  dome.position.y = 5.7;
  dome.castShadow = true;
  hall.add(dome);

  for (let r = 0; r < 6; r++) {
    const rib = new THREE.Mesh(new THREE.TorusGeometry(5.14, 0.09, 6, 24, Math.PI), mats.brass);
    rib.position.y = 5.7;
    rib.rotation.y = (r / 6) * Math.PI;
    hall.add(rib);
  }

  const finialBase = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.9, 1.0, 12), mats.brass);
  finialBase.position.y = 10.95;
  hall.add(finialBase);
  const finialOrb = new THREE.Mesh(new THREE.SphereGeometry(0.45, 12, 12), mats.amberGlow);
  finialOrb.position.y = 11.7;
  hall.add(finialOrb);

  const porch = new THREE.Mesh(new THREE.BoxGeometry(3.85, 3.65, 1.85), mats.plasterCream);
  porch.position.set(0, 2.0, 5.2);
  hall.add(porch);
  const porchPediment = new THREE.Mesh(new THREE.ConeGeometry(2.75, 1.05, 4), mats.terracotta);
  porchPediment.rotation.y = Math.PI / 4;
  porchPediment.scale.set(1.15, 1, 0.72);
  porchPediment.position.set(0, 4.35, 5.2);
  hall.add(porchPediment);
  const doorGlow = createFramedWindow3D(1.9, 2.45, mats);
  doorGlow.position.set(0, 1.65, 6.12);
  hall.add(doorGlow);

  // Two stone reading benches flanking the library entrance terrace
  [-6.8, 6.8].forEach((bx) => {
    const bench = new THREE.Group();
    bench.position.set(bx, 0, 4.8);
    bench.rotation.y = bx > 0 ? -0.5 : 0.5;
    const seat = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.18, 0.68), mats.stoneWarm);
    seat.position.y = 0.55;
    bench.add(seat);
    [-0.75, 0.75].forEach((lx) => {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.55, 0.55), mats.stoneSlate);
      leg.position.set(lx, 0.27, 0);
      bench.add(leg);
    });
    hall.add(bench);
    colliders.push(
      createOBBCollider(
        `library-bench-${bx > 0 ? 'r' : 'l'}`,
        cx + bx,
        cz - 2.6 + 4.8,
        1.08,
        0.38,
        bx > 0 ? -0.5 : 0.5,
        baseY,
        baseY + 0.72,
        'furniture'
      )
    );
  });

  colliders.push(
    createCylinderCollider('library-rotunda-hall', cx, cz - 2.6, 5.95, baseY, baseY + 11.0, 'building'),
    createOBBCollider('library-rotunda-porch', cx, cz - 2.6 + 5.2, 1.96, 0.96, 0, baseY, baseY + 4.5, 'building')
  );

  group.add(hall);

  // Floating Orbiting Open Books
  interface FloatingBook {
    pivot: THREE.Group;
    leftPage: THREE.Mesh;
    rightPage: THREE.Mesh;
    radius: number;
    baseY: number;
    speed: number;
    phase: number;
  }
  const books: FloatingBook[] = [];
  const bookCovers = [mats.terracotta, mats.tealDeep, mats.brass, mats.violetCyber, mats.emeraldEco];

  for (let b = 0; b < 7; b++) {
    const pivot = new THREE.Group();
    const coverMat = bookCovers[b % bookCovers.length];

    const spine = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.08, 0.72), coverMat);
    pivot.add(spine);

    const leftPage = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.06, 0.68), mats.plasterCream);
    leftPage.position.set(-0.3, 0.04, 0);
    pivot.add(leftPage);

    const rightPage = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.06, 0.68), mats.plasterCream);
    rightPage.position.set(0.3, 0.04, 0);
    pivot.add(rightPage);

    const radius = 6.9 + (b % 3) * 1.1;
    const by = baseY + 5.8 + (b % 3) * 1.25;
    group.add(pivot);

    books.push({
      pivot,
      leftPage,
      rightPage,
      radius,
      baseY: by,
      speed: 0.28 + (b % 3) * 0.08,
      phase: (b / 7) * Math.PI * 2,
    });
  }

  // Dynamically allocated Certification Podiums (up to 6 balanced terrace podiums)
  const certTomes: THREE.Object3D[] = [];
  const podiumAllocations = getLibraryPodiumAllocations(CERTIFICATIONS, 6);

  podiumAllocations.forEach(({ certificate: cert, worldPosition }) => {
    const { x, z } = worldPosition;
    const py = groundHeightAt(x, z) + 0.08;
    const podium = new THREE.Group();
    podium.position.set(x, py, z);
    addContactShadow(podium, mats.contactShadowMat, 1.38, 0.02);

    const glowRing = createGlowRing(1.55, cert.status === 'completed' ? 0xf7c968 : 0x5ee6f5);
    podium.add(glowRing);

    const column = new THREE.Mesh(
      new THREE.CylinderGeometry(0.65, 0.85, 1.35, 12),
      cert.status === 'completed' ? mats.stoneWarm : mats.cobaltCity
    );
    column.position.y = 0.68;
    column.castShadow = true;
    podium.add(column);

    const trim = new THREE.Mesh(
      new THREE.TorusGeometry(0.68, 0.07, 8, 18),
      cert.status === 'completed' ? mats.brass : mats.cyanGlow
    );
    trim.rotation.x = Math.PI / 2;
    trim.position.y = 1.36;
    podium.add(trim);

    const tome = new THREE.Mesh(
      new THREE.BoxGeometry(0.92, 0.2, 0.68),
      cert.status === 'completed' ? mats.amberGlow : mats.cyanGlow
    );
    tome.position.y = 1.82;
    tome.rotation.x = 0.22;
    podium.add(tome);
    certTomes.push(tome);

    group.add(podium);

    colliders.push(
      createCylinderCollider(`library-podium-${cert.id}`, x, z, 0.9, py, py + 2.4, 'exhibit')
    );

    hitboxes.push(
      createHitbox(
        2.5,
        2.8,
        2.5,
        new THREE.Vector3(x, py, z),
        'certification',
        cert.id,
        cert.title,
        glowRing
      )
    );
  });

  hitboxes.forEach((h) => group.add(h.mesh));

  const update = (time: number, dt: number) => {
    books.forEach((book) => {
      const a = time * book.speed + book.phase;
      book.pivot.position.set(
        cx + Math.cos(a) * book.radius,
        book.baseY + Math.sin(time * 1.8 + book.phase) * 0.45,
        cz - 2.6 + Math.sin(a) * book.radius
      );
      book.pivot.rotation.y = -a;
      const flap = 0.28 + Math.sin(time * 3.8 + book.phase) * 0.22;
      book.leftPage.rotation.z = -flap;
      book.rightPage.rotation.z = flap;
    });

    certTomes.forEach((tome, idx) => {
      tome.rotation.y += dt * 0.55;
      tome.position.y = 1.82 + Math.sin(time * 2.0 + idx) * 0.1;
    });
  };

  return { group, hitboxes, colliders, update };
}
