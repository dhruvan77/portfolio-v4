export type ColliderCategory =
  | 'tree'
  | 'rock'
  | 'building'
  | 'wall'
  | 'fence'
  | 'furniture'
  | 'exhibit'
  | 'pole'
  | 'sign'
  | 'prop';

export interface CylinderCollider {
  id: string;
  kind: 'cylinder';
  x: number;
  z: number;
  radius: number;
  minY: number;
  maxY: number;
  category: ColliderCategory;
}

export interface OrientedBoxCollider {
  id: string;
  kind: 'obb';
  x: number;
  z: number;
  halfW: number;
  halfD: number;
  rotY: number;
  cos: number;
  sin: number;
  minY: number;
  maxY: number;
  category: ColliderCategory;
}

export type WorldCollider = CylinderCollider | OrientedBoxCollider;

export interface CapsuleMoveResult {
  x: number;
  z: number;
  hitCount: number;
  hitCategory: ColliderCategory | null;
  hitId: string | null;
  slideNormalX: number;
  slideNormalZ: number;
  blocked: boolean;
}

export interface SphereBounceResult {
  x: number;
  z: number;
  vx: number;
  vz: number;
  bounced: boolean;
  hitCategory: ColliderCategory | null;
}

export function createCylinderCollider(
  id: string,
  x: number,
  z: number,
  radius: number,
  minY: number,
  maxY: number,
  category: ColliderCategory
): CylinderCollider {
  return {
    id,
    kind: 'cylinder',
    x,
    z,
    radius: Math.max(0.05, radius),
    minY,
    maxY,
    category,
  };
}

export function createOBBCollider(
  id: string,
  x: number,
  z: number,
  halfW: number,
  halfD: number,
  rotY: number,
  minY: number,
  maxY: number,
  category: ColliderCategory
): OrientedBoxCollider {
  return {
    id,
    kind: 'obb',
    x,
    z,
    halfW: Math.max(0.04, halfW),
    halfD: Math.max(0.04, halfD),
    rotY,
    cos: Math.cos(rotY),
    sin: Math.sin(rotY),
    minY,
    maxY,
    category,
  };
}

/**
 * Helper to transform a local point (lx, lz) inside a rotated Three.js Group
 * (positioned at originX, originZ with rotation.y = rotY) into world XZ.
 */
export function localToWorldXZ(
  originX: number,
  originZ: number,
  rotY: number,
  lx: number,
  lz: number
): { x: number; z: number } {
  const c = Math.cos(rotY);
  const s = Math.sin(rotY);
  return {
    x: originX + lx * c + lz * s,
    z: originZ - lx * s + lz * c,
  };
}

interface PushOut {
  hit: boolean;
  pushX: number;
  pushZ: number;
  nx: number;
  nz: number;
}

function testCircleAgainstCollider(
  px: number,
  pz: number,
  radius: number,
  c: WorldCollider,
  fallbackDirX: number,
  fallbackDirZ: number,
  out: PushOut
): boolean {
  if (c.kind === 'cylinder') {
    const dx = px - c.x;
    const dz = pz - c.z;
    const minDist = radius + c.radius;
    const distSq = dx * dx + dz * dz;
    if (distSq >= minDist * minDist) {
      out.hit = false;
      return false;
    }

    let nx: number;
    let nz: number;
    let pen: number;
    if (distSq > 1e-8) {
      const dist = Math.sqrt(distSq);
      nx = dx / dist;
      nz = dz / dist;
      pen = minDist - dist;
    } else {
      const fl = Math.hypot(fallbackDirX, fallbackDirZ);
      nx = fl > 1e-5 ? -fallbackDirX / fl : 0;
      nz = fl > 1e-5 ? -fallbackDirZ / fl : 1;
      pen = minDist;
    }
    const push = pen + 0.0012;
    out.hit = true;
    out.nx = nx;
    out.nz = nz;
    out.pushX = nx * push;
    out.pushZ = nz * push;
    return true;
  }

  // Oriented bounding box (Three.js rotation.y convention)
  const dx = px - c.x;
  const dz = pz - c.z;
  const lx = dx * c.cos - dz * c.sin;
  const lz = dx * c.sin + dz * c.cos;

  const clampedX = lx < -c.halfW ? -c.halfW : lx > c.halfW ? c.halfW : lx;
  const clampedZ = lz < -c.halfD ? -c.halfD : lz > c.halfD ? c.halfD : lz;
  const dlx = lx - clampedX;
  const dlz = lz - clampedZ;
  const distSq = dlx * dlx + dlz * dlz;

  if (distSq >= radius * radius) {
    out.hit = false;
    return false;
  }

  let lnx: number;
  let lnz: number;
  let pen: number;

  if (distSq > 1e-8) {
    const dist = Math.sqrt(distSq);
    lnx = dlx / dist;
    lnz = dlz / dist;
    pen = radius - dist;
  } else {
    // Center is strictly inside the box — push out along shallowest axis
    const penX = c.halfW - Math.abs(lx);
    const penZ = c.halfD - Math.abs(lz);
    if (penX < penZ) {
      lnx = lx >= 0 ? 1 : -1;
      lnz = 0;
      pen = penX + radius;
    } else {
      lnx = 0;
      lnz = lz >= 0 ? 1 : -1;
      pen = penZ + radius;
    }
  }

  // Convert local normal back to world XZ
  const wnx = lnx * c.cos + lnz * c.sin;
  const wnz = -lnx * c.sin + lnz * c.cos;
  const push = pen + 0.0012;

  out.hit = true;
  out.nx = wnx;
  out.nz = wnz;
  out.pushX = wnx * push;
  out.pushZ = wnz * push;
  return true;
}

/**
 * Lightweight, allocation-minimal spatial-hashed collision world for
 * stylized 3D exploration with capsule-vs-obstacle resolution and smooth wall sliding.
 */
export class CollisionWorld {
  private readonly cellSize: number;
  private readonly colliders: WorldCollider[] = [];
  private readonly grid = new Map<string, WorldCollider[]>();
  private readonly queryScratch: WorldCollider[] = [];
  private readonly seenScratch = new Set<string>();
  private readonly pushScratch: PushOut = {
    hit: false,
    pushX: 0,
    pushZ: 0,
    nx: 0,
    nz: 0,
  };

  constructor(cellSize = 8) {
    this.cellSize = cellSize;
  }

  add(collider: WorldCollider): void {
    this.colliders.push(collider);
    const extent =
      collider.kind === 'cylinder'
        ? collider.radius
        : Math.hypot(collider.halfW, collider.halfD);

    const minCX = Math.floor((collider.x - extent) / this.cellSize);
    const maxCX = Math.floor((collider.x + extent) / this.cellSize);
    const minCZ = Math.floor((collider.z - extent) / this.cellSize);
    const maxCZ = Math.floor((collider.z + extent) / this.cellSize);

    for (let cx = minCX; cx <= maxCX; cx++) {
      for (let cz = minCZ; cz <= maxCZ; cz++) {
        const key = `${cx},${cz}`;
        let bucket = this.grid.get(key);
        if (!bucket) {
          bucket = [];
          this.grid.set(key, bucket);
        }
        bucket.push(collider);
      }
    }
  }

  addMany(list: readonly WorldCollider[]): void {
    for (let i = 0; i < list.length; i++) {
      this.add(list[i]);
    }
  }

  getColliderCount(): number {
    return this.colliders.length;
  }

  getAllColliders(): readonly WorldCollider[] {
    return this.colliders;
  }

  private fillNearby(x: number, z: number, queryRadius: number): WorldCollider[] {
    this.queryScratch.length = 0;
    this.seenScratch.clear();

    const minCX = Math.floor((x - queryRadius) / this.cellSize);
    const maxCX = Math.floor((x + queryRadius) / this.cellSize);
    const minCZ = Math.floor((z - queryRadius) / this.cellSize);
    const maxCZ = Math.floor((z + queryRadius) / this.cellSize);

    for (let cx = minCX; cx <= maxCX; cx++) {
      for (let cz = minCZ; cz <= maxCZ; cz++) {
        const bucket = this.grid.get(`${cx},${cz}`);
        if (!bucket) continue;
        for (let i = 0; i < bucket.length; i++) {
          const c = bucket[i];
          if (!this.seenScratch.has(c.id)) {
            this.seenScratch.add(c.id);
            this.queryScratch.push(c);
          }
        }
      }
    }
    return this.queryScratch;
  }

  isPointClear(
    x: number,
    z: number,
    footY: number,
    charRadius: number,
    charHeight = 2.1,
    stepUpAllowance = 0.34
  ): boolean {
    const nearby = this.fillNearby(x, z, charRadius + 0.5);
    for (let i = 0; i < nearby.length; i++) {
      const c = nearby[i];
      if (footY >= c.maxY - stepUpAllowance || footY + charHeight <= c.minY) {
        continue;
      }
      if (testCircleAgainstCollider(x, z, charRadius, c, 0, 1, this.pushScratch)) {
        return false;
      }
    }
    return true;
  }

  /**
   * Resolves horizontal capsule movement from (fromX, fromZ) to (toX, toZ) against
   * all solid world colliders with substepping, multi-pass depenetration, smooth
   * diagonal wall sliding, and optional walkable-terrain enforcement.
   */
  resolveCapsuleMove(
    fromX: number,
    fromZ: number,
    toX: number,
    toZ: number,
    footY: number,
    charRadius: number,
    charHeight = 2.1,
    isWalkableFn?: (x: number, z: number) => boolean,
    stepUpAllowance = 0.34
  ): CapsuleMoveResult {
    const moveDx = toX - fromX;
    const moveDz = toZ - fromZ;
    const moveDist = Math.hypot(moveDx, moveDz);

    // Substep fast movement so the capsule can never tunnel through thin rails/fences
    const maxStep = Math.max(0.22, charRadius * 0.62);
    const substeps = Math.max(1, Math.min(6, Math.ceil(moveDist / maxStep)));

    let px = fromX;
    let pz = fromZ;
    let hitCount = 0;
    let hitCategory: ColliderCategory | null = null;
    let hitId: string | null = null;
    let slideNormalX = 0;
    let slideNormalZ = 0;

    const stepDx = moveDx / substeps;
    const stepDz = moveDz / substeps;

    for (let s = 0; s < substeps; s++) {
      px += stepDx;
      pz += stepDz;

      const nearby = this.fillNearby(px, pz, charRadius + 0.75);
      if (nearby.length > 0) {
        for (let iter = 0; iter < 4; iter++) {
          let iterHit = false;
          for (let i = 0; i < nearby.length; i++) {
            const c = nearby[i];
            if (footY >= c.maxY - stepUpAllowance || footY + charHeight <= c.minY) {
              continue;
            }
            if (testCircleAgainstCollider(px, pz, charRadius, c, moveDx, moveDz, this.pushScratch)) {
              px += this.pushScratch.pushX;
              pz += this.pushScratch.pushZ;
              hitCount++;
              hitCategory = c.category;
              hitId = c.id;
              slideNormalX += this.pushScratch.nx;
              slideNormalZ += this.pushScratch.nz;
              iterHit = true;
            }
          }
          if (!iterHit) break;
        }
      }

      // Enforce walkable surface boundary smoothly (with axis sliding along shoreline)
      if (isWalkableFn && !isWalkableFn(px, pz)) {
        const prevX = px - stepDx;
        const prevZ = pz - stepDz;
        if (isWalkableFn(px, prevZ) && this.isPointClear(px, prevZ, footY, charRadius, charHeight, stepUpAllowance)) {
          pz = prevZ;
        } else if (
          isWalkableFn(prevX, pz) &&
          this.isPointClear(prevX, pz, footY, charRadius, charHeight, stepUpAllowance)
        ) {
          px = prevX;
        } else {
          px = prevX;
          pz = prevZ;
          break;
        }
      }
    }

    const nLen = Math.hypot(slideNormalX, slideNormalZ);
    if (nLen > 1e-5) {
      slideNormalX /= nLen;
      slideNormalZ /= nLen;
    }

    const actualDist = Math.hypot(px - fromX, pz - fromZ);
    const blocked = moveDist > 0.005 && actualDist < moveDist * 0.25 && hitCount > 0;

    return {
      x: px,
      z: pz,
      hitCount,
      hitCategory,
      hitId,
      slideNormalX,
      slideNormalZ,
      blocked,
    };
  }

  /**
   * Computes an obstacle-aware steering unit vector for click-to-walk / auto-travel
   * so the explorer smoothly curves around trees, benches, and pedestals instead of
   * walking head-on into them.
   */
  computeAvoidanceDirection(
    x: number,
    z: number,
    targetX: number,
    targetZ: number,
    footY: number,
    charRadius: number,
    charHeight = 2.1,
    isWalkableFn?: (x: number, z: number) => boolean
  ): { dirX: number; dirZ: number; steered: boolean } {
    const dx = targetX - x;
    const dz = targetZ - z;
    const dist = Math.hypot(dx, dz);
    if (dist < 1e-4) {
      return { dirX: 0, dirZ: 0, steered: false };
    }

    const baseX = dx / dist;
    const baseZ = dz / dist;
    const probeDist = Math.min(1.45, Math.max(0.55, dist * 0.7));

    const isDirClear = (ux: number, uz: number): boolean => {
      const midX = x + ux * probeDist * 0.55;
      const midZ = z + uz * probeDist * 0.55;
      const endX = x + ux * probeDist;
      const endZ = z + uz * probeDist;
      if (isWalkableFn && (!isWalkableFn(midX, midZ) || !isWalkableFn(endX, endZ))) {
        return false;
      }
      return (
        this.isPointClear(midX, midZ, footY, charRadius * 0.96, charHeight) &&
        this.isPointClear(endX, endZ, footY, charRadius * 0.96, charHeight)
      );
    };

    if (isDirClear(baseX, baseZ)) {
      return { dirX: baseX, dirZ: baseZ, steered: false };
    }

    // Try symmetric steering offsets and pick the first clear lane
    const candidateAngles = [0.45, -0.45, 0.85, -0.85, 1.25, -1.25];
    for (let i = 0; i < candidateAngles.length; i++) {
      const a = candidateAngles[i];
      const ca = Math.cos(a);
      const sa = Math.sin(a);
      const ux = baseX * ca - baseZ * sa;
      const uz = baseX * sa + baseZ * ca;
      if (isDirClear(ux, uz)) {
        return { dirX: ux, dirZ: uz, steered: true };
      }
    }

    return { dirX: baseX, dirZ: baseZ, steered: false };
  }

  /**
   * Resolves a rolling sphere (e.g., kickable meadow ball) against solid colliders
   * with elastic bounce reflection.
   */
  resolveSphereBounce(
    x: number,
    z: number,
    vx: number,
    vz: number,
    radius: number,
    footY: number,
    restitution = 0.65
  ): SphereBounceResult {
    let px = x;
    let pz = z;
    let rvx = vx;
    let rvz = vz;
    let bounced = false;
    let hitCategory: ColliderCategory | null = null;

    const nearby = this.fillNearby(px, pz, radius + 0.5);
    for (let i = 0; i < nearby.length; i++) {
      const c = nearby[i];
      if (footY >= c.maxY || footY + radius * 2 <= c.minY) continue;
      if (testCircleAgainstCollider(px, pz, radius, c, rvx, rvz, this.pushScratch)) {
        px += this.pushScratch.pushX;
        pz += this.pushScratch.pushZ;
        const nx = this.pushScratch.nx;
        const nz = this.pushScratch.nz;
        const dot = rvx * nx + rvz * nz;
        if (dot < 0) {
          rvx -= (1 + restitution) * dot * nx;
          rvz -= (1 + restitution) * dot * nz;
        }
        bounced = true;
        hitCategory = c.category;
      }
    }

    return { x: px, z: pz, vx: rvx, vz: rvz, bounced, hitCategory };
  }
}
