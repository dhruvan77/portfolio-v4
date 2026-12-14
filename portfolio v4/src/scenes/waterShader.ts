import * as THREE from 'three';
import { groundHeightAt } from '../utils/worldMath';
import type { WorldMaterials } from './materials';

export interface HyperRealisticWater {
  mesh: THREE.Mesh;
  material: THREE.ShaderMaterial;
  update: (time: number, characterPos?: THREE.Vector3) => void;
}

const WATER_LEVEL = -0.14;
const DEPTH_MAP_HALF_EXTENT = 72; // covers [-72, +72] world units (all islands + inlets + pier)

/**
 * Generates a seamless tileable tangent-space water normal map (256x256)
 * from layered periodic multi-directional ocean swells and capillary ripples.
 */
function createSeamlessWaterNormalMap(size = 256): THREE.DataTexture {
  const heights = new Float32Array(size * size);

  // Periodic wave components (integer frequencies guarantee exact seamless tiling)
  const waves = [
    { fx: 2, fz: 1, amp: 0.32, ph: 0.4 },
    { fx: -1, fz: 3, amp: 0.24, ph: 1.7 },
    { fx: 3, fz: -2, amp: 0.18, ph: 2.9 },
    { fx: -4, fz: -3, amp: 0.12, ph: 0.9 },
    { fx: 5, fz: 4, amp: 0.085, ph: 4.1 },
    { fx: -6, fz: 5, amp: 0.06, ph: 2.2 },
    { fx: 8, fz: -7, amp: 0.042, ph: 5.3 },
    { fx: -11, fz: 9, amp: 0.028, ph: 1.1 },
    { fx: 13, fz: 11, amp: 0.02, ph: 3.7 },
  ];

  const twoPi = Math.PI * 2;
  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      let h = 0;
      for (let i = 0; i < waves.length; i++) {
        const w = waves[i];
        const angle = (u * w.fx + v * w.fz) * twoPi + w.ph;
        // Slight Trochoidal sharpening of crests for realistic liquid curvature
        const s = Math.sin(angle);
        h += (s + 0.22 * Math.sin(angle * 2.0)) * w.amp;
      }
      heights[y * size + x] = h;
    }
  }

  const data = new Uint8Array(size * size * 4);
  const strength = 2.85;

  for (let y = 0; y < size; y++) {
    const ym = (y - 1 + size) % size;
    const yp = (y + 1) % size;
    for (let x = 0; x < size; x++) {
      const xm = (x - 1 + size) % size;
      const xp = (x + 1) % size;

      const hL = heights[y * size + xm];
      const hR = heights[y * size + xp];
      const hD = heights[ym * size + x];
      const hU = heights[yp * size + x];

      const dx = (hR - hL) * strength;
      const dy = (hU - hD) * strength;
      const invLen = 1 / Math.hypot(dx, dy, 1.0);

      const nx = -dx * invLen;
      const ny = -dy * invLen;
      const nz = 1.0 * invLen;

      const idx = (y * size + x) * 4;
      data[idx] = Math.round((nx * 0.5 + 0.5) * 255);
      data[idx + 1] = Math.round((ny * 0.5 + 0.5) * 255);
      data[idx + 2] = Math.round((nz * 0.5 + 0.5) * 255);
      // Pack normalized wave height into alpha for foam/caustic modulation
      data[idx + 3] = Math.round(THREE.MathUtils.clamp(heights[y * size + x] * 0.45 + 0.5, 0, 1) * 255);
    }
  }

  const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Bakes exact island seabed bathymetry from groundHeightAt(x, z) into a smooth
 * DataTexture so the water shader computes accurate depth absorption, shallow
 * sand visibility, caustics, and organic shoreline wave-wash foam everywhere.
 */
function createArchipelagoDepthMap(size = 256): THREE.DataTexture {
  const data = new Uint8Array(size * size * 4);
  const maxDepth = 2.4;

  for (let y = 0; y < size; y++) {
    const vz = ((y + 0.5) / size * 2 - 1) * DEPTH_MAP_HALF_EXTENT;
    for (let x = 0; x < size; x++) {
      const vx = ((x + 0.5) / size * 2 - 1) * DEPTH_MAP_HALF_EXTENT;

      // Ignore elevated bridges/piers when computing seabed depth so water flows under them!
      let bedH = groundHeightAt(vx, vz);
      const isBridgeCorridor = vx >= 12.8 && vx <= 25.8 && Math.abs(vz - 4.2) < 2.8;
      const isPierDeck = vx >= 3.2 && vx <= 10.9 && vz >= -41.2 && vz <= -37.8;
      if (isBridgeCorridor) {
        // Sample just south of the suspension bridge to get the true sea inlet floor beneath it
        bedH = groundHeightAt(vx, 7.6);
      } else if (isPierDeck) {
        // Sample just north/south of the wooden pier to get true coastal slope under pier pilings
        bedH = groundHeightAt(vx, -36.5);
      }

      const waterDepth = WATER_LEVEL - bedH;
      const depthNorm = THREE.MathUtils.clamp(waterDepth / maxDepth, 0, 1);
      // Pack signed shore proximity (0.5 = exact shoreline, >0.5 = water, <0.5 = dry land)
      const shoreSigned = THREE.MathUtils.clamp(waterDepth * 0.35 + 0.5, 0, 1);

      const idx = (y * size + x) * 4;
      data[idx] = Math.round(depthNorm * 255);
      data[idx + 1] = Math.round(shoreSigned * 255);
      data[idx + 2] = 0;
      data[idx + 3] = 255;
    }
  }

  const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}

const WATER_VERTEX_SHADER = /* glsl */ `
  #include <common>
  #include <fog_pars_vertex>

  uniform float uTime;
  uniform sampler2D uDepthMap;
  uniform float uDepthExtent;

  varying vec3 vWorldPos;
  varying vec3 vWaveNormal;
  varying float vWaveCrest;
  varying float vWaterDepth;
  varying vec2 vDepthUv;

  // Gerstner wave helper: returns xyz displacement and accumulates tangent/binormal
  vec3 gerstnerWave(
    vec2 pos,
    vec2 dir,
    float steepness,
    float wavelength,
    float speed,
    float time,
    inout vec3 tangent,
    inout vec3 binormal
  ) {
    float k = 6.2831853 / wavelength;
    float c = sqrt(9.8 / k) * speed;
    vec2 d = normalize(dir);
    float f = k * (dot(d, pos) - c * time);
    float a = steepness / k;

    float cosF = cos(f);
    float sinF = sin(f);

    tangent += vec3(
      -d.x * d.x * (steepness * sinF),
      d.x * (steepness * cosF),
      -d.x * d.y * (steepness * sinF)
    );
    binormal += vec3(
      -d.x * d.y * (steepness * sinF),
      d.y * (steepness * cosF),
      -d.y * d.y * (steepness * sinF)
    );

    return vec3(d.x * (a * cosF), a * sinF, d.y * (a * cosF));
  }

  void main() {
    vec4 worldBase = modelMatrix * vec4(position, 1.0);
    vec2 xz = worldBase.xz;

    // Sample bathymetry so waves gently damp in very shallow water along beaches
    vec2 depthUv = xz / (uDepthExtent * 2.0) + 0.5;
    vDepthUv = depthUv;
    float inBounds = step(0.005, depthUv.x) * step(depthUv.x, 0.995) * step(0.005, depthUv.y) * step(depthUv.y, 0.995);
    vec4 depthSample = texture2D(uDepthMap, clamp(depthUv, 0.002, 0.998));
    float waterDepth = mix(1.0, depthSample.r, inBounds);
    vWaterDepth = waterDepth;

    // Damp large swells near shore and far horizon (prevent sub-pixel aliasing far away)
    float distFromCenter = length(xz);
    float farFade = 1.0 - smoothstep(115.0, 210.0, distFromCenter);
    float shoreAmp = mix(0.22, 1.0, smoothstep(0.02, 0.45, waterDepth)) * farFade;

    vec3 tangent = vec3(1.0, 0.0, 0.0);
    vec3 binormal = vec3(0.0, 0.0, 1.0);
    vec3 disp = vec3(0.0);

    disp += gerstnerWave(xz, vec2(0.86, 0.51), 0.11 * shoreAmp, 22.0, 0.72, uTime, tangent, binormal);
    disp += gerstnerWave(xz, vec2(-0.42, 0.91), 0.09 * shoreAmp, 14.5, 0.85, uTime, tangent, binormal);
    disp += gerstnerWave(xz, vec2(0.32, -0.95), 0.075 * shoreAmp, 9.4, 0.95, uTime, tangent, binormal);
    disp += gerstnerWave(xz, vec2(-0.92, -0.39), 0.055 * shoreAmp, 6.2, 1.12, uTime, tangent, binormal);
    disp += gerstnerWave(xz, vec2(0.65, -0.76), 0.04 * shoreAmp, 3.8, 1.25, uTime, tangent, binormal);

    vec4 displacedWorld = worldBase + vec4(disp, 0.0);
    vWorldPos = displacedWorld.xyz;
    vWaveNormal = normalize(cross(binormal, tangent));
    vWaveCrest = clamp(disp.y * 2.4 + 0.35, 0.0, 1.0);

    vec4 mvPosition = viewMatrix * displacedWorld;
    gl_Position = projectionMatrix * mvPosition;
    #include <fog_vertex>
  }
`;

const WATER_FRAGMENT_SHADER = /* glsl */ `
  #include <common>
  #include <fog_pars_fragment>

  uniform float uTime;
  uniform sampler2D uNormalMap;
  uniform sampler2D uDepthMap;
  uniform float uDepthExtent;
  uniform vec3 uSunDir;
  uniform vec3 uSunColor;
  uniform vec3 uSkyZenith;
  uniform vec3 uSkyMid;
  uniform vec3 uSkyHorizon;
  uniform vec3 uShallowColor;
  uniform vec3 uMidColor;
  uniform vec3 uDeepColor;
  uniform vec3 uSandColor;
  uniform vec3 uCharPos;

  varying vec3 vWorldPos;
  varying vec3 vWaveNormal;
  varying float vWaveCrest;
  varying float vWaterDepth;
  varying vec2 vDepthUv;

  // Fast 2D hash & smooth value noise for lacy shoreline seafoam & caustics
  float hash21(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }

  float valueNoise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    float a = hash21(i);
    float b = hash21(i + vec2(1.0, 0.0));
    float c = hash21(i + vec2(0.0, 1.0));
    float d = hash21(i + vec2(1.0, 1.0));
    return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
  }

  // Dual-layer interference caustic pattern for sunlit shallow seabed
  float causticPattern(vec2 uv, float t) {
    vec2 p1 = uv * 0.42 + vec2(t * 0.09, -t * 0.06);
    vec2 p2 = uv * 0.56 + vec2(-t * 0.07, t * 0.11);
    float n1 = valueNoise(p1 * 3.2 + vec2(sin(p1.y * 2.5 + t), cos(p1.x * 2.5 - t)) * 0.35);
    float n2 = valueNoise(p2 * 3.6 + vec2(cos(p2.y * 2.8 - t * 1.1), sin(p2.x * 2.8 + t * 0.9)) * 0.35);
    float ridge1 = 1.0 - abs(n1 * 2.0 - 1.0);
    float ridge2 = 1.0 - abs(n2 * 2.0 - 1.0);
    return pow(clamp(ridge1 * ridge2, 0.0, 1.0), 2.6);
  }

  // Analytical golden-hour sky reflection matching our animated-film sky dome
  vec3 sampleSkyReflection(vec3 reflDir, vec3 sunDir) {
    float elev = clamp(reflDir.y, 0.0, 1.0);
    vec3 sky = mix(uSkyHorizon, uSkyMid, smoothstep(0.0, 0.28, elev));
    sky = mix(sky, uSkyZenith, smoothstep(0.22, 0.85, elev));

    // Subtle sunlit cloud reflection streaks in mid-sky
    float cloudUv = atan(reflDir.z, reflDir.x) * 2.5;
    float cloudBand = valueNoise(vec2(cloudUv, elev * 7.5 + uTime * 0.015));
    float cloudMask = smoothstep(0.56, 0.82, cloudBand) * smoothstep(0.04, 0.25, elev) * (1.0 - smoothstep(0.45, 0.82, elev));
    sky = mix(sky, vec3(1.0, 0.94, 0.86), cloudMask * 0.28);

    // Warm golden atmospheric glow around the sun disk
    float sunAmt = max(dot(reflDir, sunDir), 0.0);
    sky += uSunColor * pow(sunAmt, 7.0) * 0.48;
    sky += vec3(1.0, 0.96, 0.86) * pow(sunAmt, 96.0) * 1.35;
    return sky;
  }

  void main() {
    vec2 wp = vWorldPos.xz;
    vec3 viewVec = cameraPosition - vWorldPos;
    float viewDist = length(viewVec);
    vec3 V = viewVec / max(viewDist, 0.0001);

    // Exact per-pixel bathymetry depth from baked DataTexture
    vec2 dUv = wp / (uDepthExtent * 2.0) + 0.5;
    float inBounds = step(0.005, dUv.x) * step(dUv.x, 0.995) * step(0.005, dUv.y) * step(dUv.y, 0.995);
    vec4 depthTex = texture2D(uDepthMap, clamp(dUv, 0.002, 0.998));
    float depthNorm = mix(1.0, depthTex.r, inBounds);
    float depthMeters = depthNorm * 2.4;

    // Multi-scale counter-scrolling wave normal maps (zero repeating tile look!)
    float detailFade = 1.0 - smoothstep(55.0, 185.0, viewDist);
    vec2 uv1 = wp * 0.048 + vec2(uTime * 0.022, uTime * 0.014);
    vec2 uv2 = wp * 0.092 + vec2(-uTime * 0.019, uTime * 0.026);
    vec2 uv3 = wp * 0.215 + vec2(uTime * 0.031, -uTime * 0.028);

    vec4 s1 = texture2D(uNormalMap, uv1);
    vec4 s2 = texture2D(uNormalMap, uv2);
    vec4 s3 = texture2D(uNormalMap, uv3);

    vec3 n1 = s1.xyz * 2.0 - 1.0;
    vec3 n2 = s2.xyz * 2.0 - 1.0;
    vec3 n3 = s3.xyz * 2.0 - 1.0;

    // Combine normal octaves in world-space (tangent maps to X/Z, normal.z maps to Y)
    vec3 microN = normalize(vec3(
      (n1.x * 0.52 + n2.x * 0.36 + n3.x * 0.28 * detailFade),
      1.0,
      (n1.y * 0.52 + n2.y * 0.36 + n3.y * 0.28 * detailFade)
    ));

    // Blend analytical Gerstner wave normal with multi-scale liquid ripple normal
    vec3 N = normalize(vec3(
      vWaveNormal.x + microN.x * (0.58 + 0.18 * detailFade),
      vWaveNormal.y,
      vWaveNormal.z + microN.z * (0.58 + 0.18 * detailFade)
    ));

    // Subtle expanding ripple rings if explorer approaches the shoreline
    float charDist = length(wp - uCharPos.xz);
    float charShore = smoothstep(1.2, 0.0, abs(uCharPos.y)) * smoothstep(4.2, 0.4, charDist);
    if (charShore > 0.001) {
      float ring = sin(charDist * 7.5 - uTime * 5.2) * charShore * 0.16;
      vec2 radDir = normalize(wp - uCharPos.xz + vec2(0.0001));
      N = normalize(N + vec3(radDir.x * ring, 0.0, radDir.y * ring));
    }

    vec3 L = normalize(uSunDir);
    float NdotV = max(dot(N, V), 0.001);
    float NdotL = max(dot(N, L), 0.0);

    // --- 1. BEER-LAMBERT DEPTH ABSORPTION & REFRACTED SEABED + CAUSTICS ---
    vec3 absorption = exp(-depthMeters * vec3(1.18, 0.44, 0.24));
    vec3 waterBody = mix(uDeepColor, uMidColor, smoothstep(1.75, 0.45, depthMeters));
    waterBody = mix(waterBody, uShallowColor, smoothstep(0.72, 0.08, depthMeters));

    // Refracted warm sunlit coastal seabed visible through crystal-clear shallows
    vec2 refractedWp = wp + N.xz * (0.28 * min(depthMeters, 0.8));
    float caustics = causticPattern(refractedWp, uTime) * smoothstep(1.35, 0.08, depthMeters) * (0.55 + 0.45 * NdotL);
    vec3 seabedLit = uSandColor * (0.72 + 0.36 * NdotL) + uSunColor * caustics * 0.78;
    vec3 refractedColor = mix(waterBody, seabedLit, absorption * 0.86);

    // Subtle diffuse wave shading
    refractedColor *= (0.76 + 0.32 * NdotL);

    // --- 2. BACKLIT SUBSURFACE SCATTERING THROUGH WAVE CRESTS ---
    vec3 H_sss = normalize(L + N * 0.45);
    float sssBack = pow(clamp(dot(V, -H_sss), 0.0, 1.0), 3.2);
    float sssRim = pow(1.0 - NdotV, 2.2) * vWaveCrest;
    vec3 sssColor = vec3(0.09, 0.68, 0.64) * (sssBack * 0.62 + sssRim * 0.28) * (0.55 + 0.45 * smoothstep(0.1, 0.8, depthNorm));
    refractedColor += sssColor;

    // --- 3. PHYSICALLY BASED SCHLICK FRESNEL SKY & SUN REFLECTION ---
    float F0 = 0.022;
    float fresnel = F0 + (1.0 - F0) * pow(1.0 - NdotV, 4.8);
    fresnel = clamp(fresnel * 0.84 + 0.04, 0.04, 0.86);

    vec3 R = reflect(-V, N);
    R.y = max(R.y, 0.02);
    vec3 reflectedSky = sampleSkyReflection(R, L);

    vec3 color = mix(refractedColor, reflectedSky, fresnel);

    // --- 4. DUAL-LOBE GOLDEN SUN SPECULAR & SPARKLING DIAMOND GLINTS ---
    vec3 H = normalize(L + V);
    float NdotH = max(dot(N, H), 0.0);
    float broadSpec = pow(NdotH, 64.0) * 0.42;
    float sharpGlint = pow(NdotH, 480.0) * 4.2 * (0.62 + 0.38 * s3.a);
    color += uSunColor * (broadSpec + sharpGlint) * (0.55 + 0.45 * fresnel);

    // --- 5. ORGANIC SHORELINE WAVE-WASH & CELLULAR SEAFOAM + CREST WHITECAPS ---
    float foamNoise1 = valueNoise(wp * 1.15 + vec2(uTime * 0.18, -uTime * 0.14));
    float foamNoise2 = valueNoise(wp * 2.75 + vec2(-uTime * 0.24, uTime * 0.22));
    float lacyFoam = foamNoise1 * 0.6 + foamNoise2 * 0.4;

    // Rolling animated shore surf bands hugging exact island coastlines
    float shoreBand = smoothstep(0.62, 0.02, depthMeters);
    float surfWave = sin(depthMeters * 13.5 - uTime * 2.55 + foamNoise1 * 3.6) * 0.5 + 0.5;
    float shoreFoam = smoothstep(0.46, 0.78, surfWave * shoreBand + shoreBand * 0.42 - (1.0 - lacyFoam) * 0.38);

    // Fine contact foam right where water meets sand/rocks
    float contactFoam = smoothstep(0.16, 0.01, depthMeters) * smoothstep(0.28, 0.65, lacyFoam + 0.22);

    // Delicate open-ocean whitecap flecks on steepest wave crests
    float crestFoam = smoothstep(0.76, 0.96, vWaveCrest * (0.55 + 0.45 * s1.a) + (lacyFoam - 0.5) * 0.22) * smoothstep(0.35, 0.9, depthNorm) * 0.45;

    float totalFoam = clamp(max(max(shoreFoam * 0.85, contactFoam * 0.92), crestFoam), 0.0, 0.95);
    vec3 foamCol = mix(vec3(0.86, 0.94, 0.98), vec3(1.0, 0.98, 0.94), 0.45 + 0.55 * NdotL);
    color = mix(color, foamCol, totalFoam);

    // Smooth shoreline edge feathering so water laps softly onto wet sand with zero harsh seam
    float alpha = smoothstep(0.0, 0.085, depthMeters + 0.02);
    alpha = max(alpha, totalFoam * 0.85);
    alpha = clamp(mix(0.84, 0.98, smoothstep(0.06, 0.65, depthMeters)) * alpha, 0.0, 0.985);

    gl_FragColor = vec4(color, alpha);

    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    #include <fog_fragment>
  }
`;

/**
 * Builds the hyper-realistic animated archipelago ocean with Gerstner waves,
 * multi-scale normal ripples, Beer-Lambert depth absorption, shallow underwater
 * caustics, Schlick Fresnel golden-hour reflections, subsurface scattering,
 * diamond sun glints, and organic coastline surf foam.
 */
export function createHyperRealisticWater(mats: WorldMaterials): HyperRealisticWater {
  const normalMap = createSeamlessWaterNormalMap(256);
  const depthMap = createArchipelagoDepthMap(256);
  mats.textures.push(normalMap, depthMap);

  const geo = new THREE.PlaneGeometry(440, 440, 124, 124);
  geo.rotateX(-Math.PI / 2);

  // Match the golden sun sprite position (60, 48, -108) in buildWorldEnvironment.ts
  const sunDir = new THREE.Vector3(60, 48, -108).normalize();

  const material = new THREE.ShaderMaterial({
    uniforms: THREE.UniformsUtils.merge([
      THREE.UniformsLib.fog,
      {
        uTime: { value: 0 },
        uNormalMap: { value: normalMap },
        uDepthMap: { value: depthMap },
        uDepthExtent: { value: DEPTH_MAP_HALF_EXTENT },
        uSunDir: { value: sunDir },
        uSunColor: { value: new THREE.Color(0xffe1a8) },
        uSkyZenith: { value: new THREE.Color(0x275cb3) },
        uSkyMid: { value: new THREE.Color(0x63a1de) },
        uSkyHorizon: { value: new THREE.Color(0xf2c598) },
        uShallowColor: { value: new THREE.Color(0x1ec8bf) },
        uMidColor: { value: new THREE.Color(0x0a5d8a) },
        uDeepColor: { value: new THREE.Color(0x052447) },
        uSandColor: { value: new THREE.Color(0xdcc08c) },
        uCharPos: { value: new THREE.Vector3(0, 10, 0) },
      },
    ]),
    vertexShader: WATER_VERTEX_SHADER,
    fragmentShader: WATER_FRAGMENT_SHADER,
    transparent: true,
    depthWrite: true,
    fog: true,
  });

  const mesh = new THREE.Mesh(geo, material);
  mesh.name = 'HyperRealisticOcean';
  mesh.position.y = WATER_LEVEL;
  mesh.renderOrder = 1;

  const update = (time: number, characterPos?: THREE.Vector3) => {
    material.uniforms.uTime.value = time;
    if (characterPos) {
      material.uniforms.uCharPos.value.copy(characterPos);
    }
  };

  return { mesh, material, update };
}
