import type { Vec3Tuple } from '../data/portfolioData';

export type QualityTier = 'high' | 'balanced' | 'fallback';

/**
 * Deterministic sculpted terrain height function for the connected archipelago.
 * Keeps landmark pads flat and smooth so buildings, pedestals, and the explorer
 * sit flush with zero floating or clipping.
 */
export function groundHeightAt(x: number, z: number): number {
  // Check distance to Experimental Island (east island across the inlet)
  const expDist = Math.hypot(x - 32, z - 3);
  const mainDist = Math.hypot(x * 0.92, (z + 4) * 0.85);
  const northStationDist = Math.hypot(x, z + 38);

  // Bridge corridor connecting main island to Experimental Island (x: 15..25, z: 1..6)
  if (x >= 13 && x <= 25.5 && Math.abs(z - 4.2) < 2.6) {
    const t = (x - 13) / 12.5;
    const arch = Math.sin(t * Math.PI) * 1.05;
    return 0.65 + arch;
  }

  // Connection Station wooden sky-dock pier deck (x: 3.8..10.6, z: -41.0..-38.0)
  if (x >= 3.4 && x <= 10.65 && z >= -40.95 && z <= -38.05) {
    const deckTop = 1.34; // Connection Station baseY (0.8) + 0.54
    if (x < 4.35) {
      const rampT = (x - 3.4) / 0.95;
      return Number((0.8 + (deckTop - 0.8) * rampT).toFixed(4));
    }
    return deckTop;
  }

  // Flat landmark plateaus (smoothly blended)
  const plateaus: Array<{ cx: number; cz: number; r: number; h: number }> = [
    { cx: 0, cz: 22, r: 9.5, h: 0.7 }, // Explorer's Meadow
    { cx: -24, cz: 8, r: 12.5, h: 0.55 }, // Invention Workshop
    { cx: -18, cz: -22, r: 12.5, h: 0.9 }, // Digital City terrace
    { cx: 18, cz: -22, r: 12.0, h: 1.05 }, // Knowledge Library terrace
    { cx: 32, cz: 3, r: 10.5, h: 1.1 }, // Experimental Island
    { cx: 20, cz: 22, r: 9.5, h: 1.15 }, // Story House hill
    { cx: 0, cz: -38, r: 9.0, h: 0.8 }, // Connection Station peninsula
  ];

  // Base rolling landmass silhouette
  const mainMask = smoothMask(mainDist, 32, 46);
  const expMask = smoothMask(expDist, 10.5, 16.5);
  const stationMask = smoothMask(northStationDist, 8.5, 14.5);
  const landMask = Math.max(mainMask, expMask, stationMask);

  if (landMask <= 0.001) {
    return -1.8; // Ocean floor
  }

  const gentleHills =
    Math.sin(x * 0.09) * Math.cos(z * 0.09) * 0.55 +
    Math.sin((x + z) * 0.05) * 0.35;

  let h = -1.8 + landMask * (2.45 + gentleHills * 0.55);

  // Blend smoothly into flat landmark plateaus so architecture sits flush
  for (const p of plateaus) {
    const d = Math.hypot(x - p.cx, z - p.cz);
    if (d < p.r + 5) {
      const w = smoothMask(d, p.r * 0.68, p.r + 4.5);
      h = h * (1 - w) + p.h * w;
    }
  }

  return Number(h.toFixed(4));
}

export function isWalkablePosition(x: number, z: number): boolean {
  return groundHeightAt(x, z) > 0.05;
}

export function dampValue(current: number, target: number, lambda: number, dt: number): number {
  return current + (target - current) * (1 - Math.exp(-lambda * Math.max(0, dt)));
}

export function shortestAngleDelta(current: number, target: number): number {
  let diff = ((target - current + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return diff;
}

export function stepCharacterTowardTarget(
  pos: Vec3Tuple,
  yaw: number,
  target: Vec3Tuple,
  dt: number,
  walkSpeed = 6.2
): { pos: Vec3Tuple; yaw: number; speed: number; arrived: boolean } {
  const dx = target.x - pos.x;
  const dz = target.z - pos.z;
  const dist = Math.hypot(dx, dz);

  if (dist < 0.25) {
    return {
      pos: { x: target.x, y: groundHeightAt(target.x, target.z), z: target.z },
      yaw,
      speed: 0,
      arrived: true,
    };
  }

  const desiredSpeed = dist > 9 ? walkSpeed * 1.35 : walkSpeed;
  const step = Math.min(dist, desiredSpeed * Math.min(dt, 0.1));
  const nx = pos.x + (dx / dist) * step;
  const nz = pos.z + (dz / dist) * step;
  const targetYaw = Math.atan2(dx, dz);
  const nextYaw = yaw + shortestAngleDelta(yaw, targetYaw) * (1 - Math.exp(-10 * Math.min(dt, 0.1)));

  return {
    pos: { x: nx, y: groundHeightAt(nx, nz), z: nz },
    yaw: nextYaw,
    speed: step / Math.max(dt, 0.001),
    arrived: dist - step < 0.25,
  };
}

export function selectDefaultQualityTier(viewportWidth: number, hasWebGL: boolean): QualityTier {
  if (!hasWebGL) return 'fallback';
  if (viewportWidth < 640) return 'balanced';
  return 'high';
}

function smoothMask(dist: number, inner: number, outer: number): number {
  if (dist <= inner) return 1;
  if (dist >= outer) return 0;
  const t = (dist - inner) / (outer - inner);
  return 1 - t * t * (3 - 2 * t);
}
