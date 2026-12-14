import * as THREE from 'three';

export interface WindUniformRef {
  value: number;
}

export interface CharacterPosUniformRef {
  value: THREE.Vector3;
}

export interface WorldMaterials {
  plasterCream: THREE.MeshStandardMaterial;
  stoneWarm: THREE.MeshStandardMaterial;
  stoneSlate: THREE.MeshStandardMaterial;
  woodWarm: THREE.MeshStandardMaterial;
  woodDark: THREE.MeshStandardMaterial;
  terracotta: THREE.MeshStandardMaterial;
  tealDeep: THREE.MeshStandardMaterial;
  cobaltCity: THREE.MeshStandardMaterial;
  sageGreen: THREE.MeshStandardMaterial;
  emeraldEco: THREE.MeshStandardMaterial;
  violetCyber: THREE.MeshStandardMaterial;
  crimsonBanner: THREE.MeshStandardMaterial;
  brass: THREE.MeshStandardMaterial;
  copper: THREE.MeshStandardMaterial;
  steel: THREE.MeshStandardMaterial;
  glassWarm: THREE.MeshStandardMaterial;
  glassCyan: THREE.MeshStandardMaterial;
  windowGlow: THREE.MeshStandardMaterial;
  amberGlow: THREE.MeshStandardMaterial;
  cyanGlow: THREE.MeshStandardMaterial;
  emeraldGlow: THREE.MeshStandardMaterial;
  cloudMat: THREE.MeshStandardMaterial;
  contactShadowMat: THREE.MeshBasicMaterial;
  waterBumpTex: THREE.CanvasTexture;
  particleGlowTex: THREE.CanvasTexture;
  windTimeUniform: WindUniformRef;
  characterPosUniform: CharacterPosUniformRef;
  textures: THREE.Texture[];
  dispose: () => void;
}

export interface InteractableHitbox {
  mesh: THREE.Mesh;
  kind:
    | 'chapter'
    | 'project'
    | 'building'
    | 'certification'
    | 'experiment'
    | 'story'
    | 'contact'
    | 'projects-gallery'
    | 'certificates-gallery';
  id: string;
  label: string;
  worldTarget: THREE.Vector3;
  glowRing?: THREE.Mesh;
}

function seededRand(seedStart: number) {
  let seed = seedStart;
  return () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
}

function createMicroNoiseBumpTexture(size = 128, contrast = 30): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const img = ctx.createImageData(size, size);
  const rand = seededRand(1337);
  for (let i = 0; i < img.data.length; i += 4) {
    const v = 128 + Math.floor((rand() - 0.5) * contrast * 2);
    img.data[i] = v;
    img.data[i + 1] = v;
    img.data[i + 2] = v;
    img.data[i + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  return tex;
}

function createPlasterTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  const rand = seededRand(5151);

  ctx.fillStyle = '#EFE2CC';
  ctx.fillRect(0, 0, 256, 256);

  // Subtle hand-troweled warm plaster patches
  for (let i = 0; i < 65; i++) {
    const x = rand() * 256;
    const y = rand() * 256;
    const r = 14 + rand() * 34;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255, 248, 234, 0.14)' : 'rgba(176, 146, 108, 0.11)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  return tex;
}

function createWoodPlankTexture(baseHex: string, grainHex: string, seamHex: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  const rand = seededRand(7123);

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 256);

  const planks = 6;
  const plankH = 256 / planks;
  for (let p = 0; p < planks; p++) {
    const y0 = p * plankH;
    ctx.fillStyle = p % 2 === 0 ? 'rgba(255,226,184,0.09)' : 'rgba(32,14,4,0.1)';
    ctx.fillRect(0, y0, 256, plankH);

    // Organic curved wood grain lines
    ctx.strokeStyle = grainHex;
    ctx.lineWidth = 1.5;
    for (let g = 0; g < 11; g++) {
      const gy = y0 + 3 + rand() * (plankH - 6);
      ctx.beginPath();
      ctx.moveTo(0, gy);
      ctx.bezierCurveTo(85, gy + (rand() - 0.5) * 6, 170, gy + (rand() - 0.5) * 6, 256, gy);
      ctx.stroke();
    }

    // Subtle knot detail on alternating planks
    if (p % 2 === 1) {
      const kx = 40 + rand() * 176;
      const ky = y0 + plankH * 0.5;
      ctx.strokeStyle = seamHex;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.ellipse(kx, ky, 9, 4.5, 0.1, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Deep plank bevel seam + warm top highlight
    ctx.fillStyle = seamHex;
    ctx.fillRect(0, y0, 256, 2.8);
    ctx.fillStyle = 'rgba(255,235,205,0.12)';
    ctx.fillRect(0, y0 + 2.8, 256, 1.4);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  return tex;
}

function createCobbleTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  const rand = seededRand(9001);

  // Warm earthy mortar base
  ctx.fillStyle = '#7E705D';
  ctx.fillRect(0, 0, 256, 256);

  const tones = ['#D9C8AF', '#CDB99E', '#C3AE92', '#E2D4BE', '#BFA88B', '#CBB9A0'];
  const rows = 8;
  const rowH = 256 / rows;

  for (let r = 0; r < rows; r++) {
    let x = (r % 2) * -18;
    while (x < 256) {
      const w = 26 + rand() * 24;
      const h = rowH - 4;
      const tone = tones[Math.floor(rand() * tones.length)];
      ctx.fillStyle = tone;
      ctx.beginPath();
      ctx.roundRect(x + 2, r * rowH + 2, w - 4, h, 7);
      ctx.fill();

      // Sunlit top bevel highlight on cobble
      ctx.strokeStyle = 'rgba(255, 248, 236, 0.25)';
      ctx.lineWidth = 1.2;
      ctx.stroke();

      // Subtle shaded crevice edge
      ctx.strokeStyle = 'rgba(58, 46, 34, 0.34)';
      ctx.lineWidth = 1.6;
      ctx.stroke();

      // Occasional soft moss speck in joints
      if (rand() > 0.78) {
        ctx.fillStyle = 'rgba(92, 134, 66, 0.42)';
        ctx.beginPath();
        ctx.arc(x + 2, r * rowH + 2, 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
      x += w;
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 4);
  return tex;
}

function createRoofShingleTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  const rand = seededRand(4411);

  ctx.fillStyle = '#9E4229';
  ctx.fillRect(0, 0, 256, 256);

  const tiles = ['#C25638', '#B64C30', '#CE6242', '#A64228', '#BC5236', '#D56E4B'];
  const rows = 8;
  const cols = 8;
  const rw = 256 / cols;
  const rh = 256 / rows;

  for (let r = 0; r < rows; r++) {
    const offset = (r % 2) * (rw * 0.5);
    for (let c = -1; c <= cols; c++) {
      const tx = c * rw + offset;
      const ty = r * rh;
      ctx.fillStyle = tiles[Math.floor(rand() * tiles.length)];
      ctx.beginPath();
      ctx.roundRect(tx + 1.5, ty + 1, rw - 3, rh - 2, [2, 2, 10, 10]);
      ctx.fill();

      // Overlap drop shadow under each curved shingle
      ctx.strokeStyle = 'rgba(56, 18, 10, 0.4)';
      ctx.lineWidth = 1.8;
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  return tex;
}

function createWaterRippleBumpTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, size, size);

  // Soft stylized ocean wave ripples
  for (let y = 0; y < size; y += 14) {
    ctx.strokeStyle = 'rgba(235, 235, 235, 0.28)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    for (let x = 0; x <= size; x += 8) {
      const wy = y + Math.sin((x / size) * Math.PI * 4 + y * 0.12) * 5;
      if (x === 0) ctx.moveTo(x, wy);
      else ctx.lineTo(x, wy);
    }
    ctx.stroke();

    ctx.strokeStyle = 'rgba(40, 40, 40, 0.24)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (let x = 0; x <= size; x += 8) {
      const wy = y + 6 + Math.cos((x / size) * Math.PI * 4 + y * 0.14) * 4;
      if (x === 0) ctx.moveTo(x, wy);
      else ctx.lineTo(x, wy);
    }
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(22, 22);
  return tex;
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 6, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(16, 24, 34, 0.66)');
  grad.addColorStop(0.55, 'rgba(16, 24, 34, 0.28)');
  grad.addColorStop(1, 'rgba(16, 24, 34, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createParticleGlowTexture(): THREE.CanvasTexture {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 2, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(255, 248, 210, 1)');
  grad.addColorStop(0.35, 'rgba(255, 216, 128, 0.72)');
  grad.addColorStop(1, 'rgba(255, 190, 90, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Creates a smooth, organically sculpted stylized foliage cluster with baked bottom-to-top
 * ambient occlusion vertex colors (cool shaded underside -> warm sunlit crown) so trees
 * and bushes feel soft, plush, and animated-film-grade instead of harsh low-poly facets.
 */
export function createStylizedFoliageGeometry(radius = 1.05): THREE.BufferGeometry {
  const geo = new THREE.SphereGeometry(radius, 14, 11);
  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const cBottom = new THREE.Color(0.54, 0.64, 0.66);
  const cMid = new THREE.Color(0.95, 0.98, 0.94);
  const cTop = new THREE.Color(1.16, 1.12, 0.94);
  const tmp = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const vx = pos.getX(i);
    const vy = pos.getY(i);
    const vz = pos.getZ(i);

    // Gentle multi-harmonic puffiness for an artisanal painted-cloud silhouette
    const swell =
      1 +
      Math.sin(vx * 2.8 + vy * 2.1) * 0.11 +
      Math.cos(vz * 2.6 - vy * 1.8) * 0.08 +
      Math.sin((vx + vz) * 4.2) * 0.035;

    const nx = vx * swell;
    const ny = vy * swell * 0.86;
    const nz = vz * swell;
    pos.setXYZ(i, nx, ny, nz);

    const h = THREE.MathUtils.clamp((ny / radius + 0.95) * 0.52, 0, 1);
    if (h < 0.5) {
      tmp.copy(cBottom).lerp(cMid, h * 2);
    } else {
      tmp.copy(cMid).lerp(cTop, (h - 0.5) * 2);
    }
    colors[i * 3] = tmp.r;
    colors[i * 3 + 1] = tmp.g;
    colors[i * 3 + 2] = tmp.b;
  }

  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  return geo;
}

/**
 * Creates a smooth PBR MeshStandardMaterial extended via onBeforeCompile with
 * gentle world-space wind sway for instanced foliage canopies and grass tufts.
 */
export function createWindSwayMaterial(
  windTimeUniform: WindUniformRef,
  swayAmplitude = 0.09,
  roughness = 0.82,
  characterPosUniform?: CharacterPosUniformRef
): THREE.MeshStandardMaterial {
  const mat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    vertexColors: true,
    roughness,
    metalness: 0.02,
  });

  const hasCharReact = Boolean(characterPosUniform);

  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uWindTime = windTimeUniform;
    shader.uniforms.uWindAmp = { value: swayAmplitude };
    if (characterPosUniform) {
      shader.uniforms.uCharPos = characterPosUniform;
    }

    shader.vertexShader = shader.vertexShader.replace(
      '#include <common>',
      `#include <common>
      uniform float uWindTime;
      uniform float uWindAmp;
      ${hasCharReact ? 'uniform vec3 uCharPos;' : ''}`
    );

    const charReactGlsl = hasCharReact
      ? `
      vec2 toPlant = instOrigin.xz - uCharPos.xz;
      float charDist = length(toPlant);
      float pushWeight = smoothstep(1.65, 0.25, charDist) * swayMask;
      vec2 pushDir = charDist > 0.001 ? (toPlant / charDist) : vec2(1.0, 0.0);
      transformed.x += pushDir.x * pushWeight * 0.42;
      transformed.z += pushDir.y * pushWeight * 0.42;
      transformed.y -= pushWeight * 0.16;`
      : '';

    shader.vertexShader = shader.vertexShader.replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
      #ifdef USE_INSTANCING
        vec3 instOrigin = vec3(instanceMatrix[3][0], instanceMatrix[3][1], instanceMatrix[3][2]);
      #else
        vec3 instOrigin = vec3(0.0);
      #endif
      float swayMask = clamp(position.y * 0.55 + 0.45, 0.0, 1.0);
      float breeze = sin(uWindTime * 1.55 + instOrigin.x * 0.24 + instOrigin.z * 0.19);
      float gust = cos(uWindTime * 0.95 + instOrigin.z * 0.28 - instOrigin.x * 0.15);
      transformed.x += (breeze * 0.72 + gust * 0.28) * uWindAmp * swayMask;
      transformed.z += (gust * 0.65 - breeze * 0.35) * uWindAmp * 0.7 * swayMask;${charReactGlsl}`
    );
  };

  mat.customProgramCacheKey = () =>
    `wind-sway-${swayAmplitude.toFixed(3)}-${hasCharReact ? 'char' : 'plain'}`;
  return mat;
}

export function createWorldMaterials(maxAnisotropy: number): WorldMaterials {
  const windTimeUniform: WindUniformRef = { value: 0 };
  const characterPosUniform: CharacterPosUniformRef = { value: new THREE.Vector3(0.4, 0.7, 22) };

  const plasterBump = createMicroNoiseBumpTexture(128, 26);
  plasterBump.anisotropy = maxAnisotropy;

  const plasterTex = createPlasterTexture();
  plasterTex.anisotropy = maxAnisotropy;

  const woodWarmTex = createWoodPlankTexture('#9F6135', 'rgba(62,32,12,0.26)', 'rgba(42,20,8,0.52)');
  woodWarmTex.anisotropy = maxAnisotropy;

  const woodDarkTex = createWoodPlankTexture('#5C3720', 'rgba(28,14,6,0.3)', 'rgba(18,8,4,0.58)');
  woodDarkTex.anisotropy = maxAnisotropy;

  const cobbleTex = createCobbleTexture();
  cobbleTex.anisotropy = maxAnisotropy;

  const shingleTex = createRoofShingleTexture();
  shingleTex.anisotropy = maxAnisotropy;

  const waterBumpTex = createWaterRippleBumpTexture();
  waterBumpTex.anisotropy = maxAnisotropy;

  const contactTex = createContactShadowTexture();
  const particleGlowTex = createParticleGlowTexture();

  // Richer, grounded, non-washed-out animated-film materials
  const plasterCream = new THREE.MeshStandardMaterial({
    map: plasterTex,
    color: 0xffffff,
    roughness: 0.86,
    metalness: 0.02,
    bumpMap: plasterBump,
    bumpScale: 0.05,
  });

  const stoneWarm = new THREE.MeshStandardMaterial({
    map: cobbleTex,
    color: 0xffffff,
    roughness: 0.88,
    metalness: 0.04,
    bumpMap: plasterBump,
    bumpScale: 0.075,
  });

  const stoneSlate = new THREE.MeshStandardMaterial({
    color: 0x526172,
    roughness: 0.84,
    metalness: 0.08,
    bumpMap: plasterBump,
    bumpScale: 0.065,
  });

  const woodWarm = new THREE.MeshStandardMaterial({
    map: woodWarmTex,
    color: 0xffffff,
    roughness: 0.72,
    metalness: 0.04,
    bumpMap: plasterBump,
    bumpScale: 0.055,
  });

  const woodDark = new THREE.MeshStandardMaterial({
    map: woodDarkTex,
    color: 0xffffff,
    roughness: 0.78,
    metalness: 0.05,
    bumpMap: plasterBump,
    bumpScale: 0.05,
  });

  const terracotta = new THREE.MeshStandardMaterial({
    map: shingleTex,
    color: 0xffffff,
    roughness: 0.74,
    metalness: 0.03,
    bumpMap: plasterBump,
    bumpScale: 0.065,
  });

  const tealDeep = new THREE.MeshStandardMaterial({
    color: 0x206875,
    roughness: 0.44,
    metalness: 0.16,
  });

  const cobaltCity = new THREE.MeshStandardMaterial({
    color: 0x2d5f8d,
    roughness: 0.42,
    metalness: 0.2,
  });

  const sageGreen = new THREE.MeshStandardMaterial({
    color: 0x4f8a42,
    roughness: 0.8,
    metalness: 0.02,
  });

  const emeraldEco = new THREE.MeshStandardMaterial({
    color: 0x28856b,
    roughness: 0.46,
    metalness: 0.12,
  });

  const violetCyber = new THREE.MeshStandardMaterial({
    color: 0x5c4f87,
    roughness: 0.44,
    metalness: 0.24,
  });

  const crimsonBanner = new THREE.MeshStandardMaterial({
    color: 0xbe3430,
    roughness: 0.68,
    metalness: 0.04,
  });

  const brass = new THREE.MeshStandardMaterial({
    color: 0xdca845,
    roughness: 0.24,
    metalness: 0.86,
  });

  const copper = new THREE.MeshStandardMaterial({
    color: 0xc97446,
    roughness: 0.28,
    metalness: 0.76,
  });

  const steel = new THREE.MeshStandardMaterial({
    color: 0x9fb0c0,
    roughness: 0.3,
    metalness: 0.74,
  });

  const glassWarm = new THREE.MeshStandardMaterial({
    color: 0xffe8ba,
    roughness: 0.12,
    metalness: 0.12,
    transparent: true,
    opacity: 0.56,
  });

  const glassCyan = new THREE.MeshStandardMaterial({
    color: 0x8adff0,
    roughness: 0.12,
    metalness: 0.16,
    transparent: true,
    opacity: 0.52,
  });

  const windowGlow = new THREE.MeshStandardMaterial({
    color: 0xffe4a6,
    emissive: 0xffb242,
    emissiveIntensity: 0.92,
    roughness: 0.22,
    metalness: 0.05,
  });

  const amberGlow = new THREE.MeshStandardMaterial({
    color: 0xffd682,
    emissive: 0xf0962b,
    emissiveIntensity: 1.05,
    roughness: 0.2,
    metalness: 0.1,
  });

  const cyanGlow = new THREE.MeshStandardMaterial({
    color: 0x8ef0fa,
    emissive: 0x24b8cc,
    emissiveIntensity: 0.95,
    roughness: 0.18,
    metalness: 0.1,
  });

  const emeraldGlow = new THREE.MeshStandardMaterial({
    color: 0x85f2be,
    emissive: 0x24ba74,
    emissiveIntensity: 0.92,
    roughness: 0.2,
    metalness: 0.08,
  });

  const cloudMat = new THREE.MeshStandardMaterial({
    color: 0xfff5e8,
    roughness: 0.94,
    metalness: 0.0,
    transparent: true,
    opacity: 0.92,
  });

  const contactShadowMat = new THREE.MeshBasicMaterial({
    map: contactTex,
    transparent: true,
    depthWrite: false,
    opacity: 0.64,
  });

  const allMaterials = [
    plasterCream,
    stoneWarm,
    stoneSlate,
    woodWarm,
    woodDark,
    terracotta,
    tealDeep,
    cobaltCity,
    sageGreen,
    emeraldEco,
    violetCyber,
    crimsonBanner,
    brass,
    copper,
    steel,
    glassWarm,
    glassCyan,
    windowGlow,
    amberGlow,
    cyanGlow,
    emeraldGlow,
    cloudMat,
    contactShadowMat,
  ];
  const textures = [
    plasterBump,
    plasterTex,
    woodWarmTex,
    woodDarkTex,
    cobbleTex,
    shingleTex,
    waterBumpTex,
    contactTex,
    particleGlowTex,
  ];

  return {
    plasterCream,
    stoneWarm,
    stoneSlate,
    woodWarm,
    woodDark,
    terracotta,
    tealDeep,
    cobaltCity,
    sageGreen,
    emeraldEco,
    violetCyber,
    crimsonBanner,
    brass,
    copper,
    steel,
    glassWarm,
    glassCyan,
    windowGlow,
    amberGlow,
    cyanGlow,
    emeraldGlow,
    cloudMat,
    contactShadowMat,
    waterBumpTex,
    particleGlowTex,
    windTimeUniform,
    characterPosUniform,
    textures,
    dispose: () => {
      allMaterials.forEach((m) => m.dispose());
      textures.forEach((t) => t.dispose());
    },
  };
}

/**
 * Handcrafted window assembly with timber frame, cross mullions, protruding sill,
 * optional side shutters, and flowering planter box for rich architectural silhouettes.
 */
export function createFramedWindow3D(
  width: number,
  height: number,
  mats: WorldMaterials,
  options?: { shutters?: boolean; flowerBox?: boolean }
): THREE.Group {
  const wg = new THREE.Group();

  const frame = new THREE.Mesh(new THREE.BoxGeometry(width + 0.24, height + 0.24, 0.16), mats.woodDark);
  wg.add(frame);

  const pane = new THREE.Mesh(new THREE.BoxGeometry(width, height, 0.2), mats.windowGlow);
  wg.add(pane);

  // Cross-mullions
  const vBar = new THREE.Mesh(new THREE.BoxGeometry(0.07, height + 0.06, 0.23), mats.woodDark);
  wg.add(vBar);
  const hBar = new THREE.Mesh(new THREE.BoxGeometry(width + 0.06, 0.07, 0.23), mats.woodDark);
  wg.add(hBar);

  // Carved stone/timber sill ledge
  const sill = new THREE.Mesh(new THREE.BoxGeometry(width + 0.42, 0.14, 0.34), mats.stoneWarm);
  sill.position.set(0, -height * 0.5 - 0.14, 0.08);
  wg.add(sill);

  if (options?.shutters) {
    [-1, 1].forEach((side) => {
      const shutter = new THREE.Mesh(new THREE.BoxGeometry(width * 0.36, height + 0.1, 0.08), mats.tealDeep);
      shutter.position.set(side * (width * 0.72 + 0.08), 0, 0.06);
      shutter.rotation.y = side * -0.18;
      wg.add(shutter);
    });
  }

  if (options?.flowerBox) {
    const box = new THREE.Mesh(new THREE.BoxGeometry(width + 0.12, 0.28, 0.3), mats.woodWarm);
    box.position.set(0, -height * 0.5 - 0.24, 0.18);
    wg.add(box);
    [-0.28, 0, 0.28].forEach((fx, i) => {
      const leaf = new THREE.Mesh(new THREE.DodecahedronGeometry(0.14, 0), mats.sageGreen);
      leaf.position.set(fx * width, -height * 0.5 - 0.06, 0.22);
      wg.add(leaf);
      const bloom = new THREE.Mesh(
        new THREE.SphereGeometry(0.07, 6, 6),
        i === 1 ? mats.amberGlow : mats.crimsonBanner
      );
      bloom.position.set(fx * width, -height * 0.5 + 0.04, 0.26);
      wg.add(bloom);
    });
  }

  return wg;
}

/**
 * Handcrafted hanging iron-and-brass lantern for porches, signboards, and trails.
 */
export function createHangingLantern3D(mats: WorldMaterials, scale = 1): THREE.Group {
  const lg = new THREE.Group();
  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.18, 6), mats.woodDark);
  cap.position.y = 0.2;
  lg.add(cap);

  const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.11, 0.28, 6), mats.amberGlow);
  lg.add(glass);

  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 0.08, 6), mats.brass);
  base.position.y = -0.17;
  lg.add(base);

  lg.scale.setScalar(scale);
  return lg;
}

/**
 * Generates a crisp high-DPI carved wooden signboard texture for 3D landmarks
 * ("About", "Projects", "Skills", "Library", "Lab Island", "Contact").
 */
export function createCarvedSignTexture(
  title: string,
  subtitle?: string,
  icon: 'none' | 'envelope' | 'compass' | 'book' | 'spark' = 'none'
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  // Rich warm carved timber background gradient
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, '#96592F');
  grad.addColorStop(0.5, '#7F4823');
  grad.addColorStop(1, '#663719');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 256);

  // Subtle horizontal wood grain lines
  ctx.strokeStyle = 'rgba(38, 18, 6, 0.26)';
  ctx.lineWidth = 2;
  for (let y = 18; y < 256; y += 22) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(160, y + 4, 340, y - 4, 512, y + 2);
    ctx.stroke();
  }

  // Carved inner border bevel
  ctx.strokeStyle = 'rgba(255, 224, 172, 0.45)';
  ctx.lineWidth = 5;
  ctx.strokeRect(16, 16, 480, 224);

  ctx.strokeStyle = 'rgba(42, 18, 6, 0.5)';
  ctx.lineWidth = 3;
  ctx.strokeRect(22, 22, 468, 212);

  // Brass corner rivets
  const rivets = [
    [34, 34],
    [478, 34],
    [34, 222],
    [478, 222],
  ];
  for (const [rx, ry] of rivets) {
    ctx.fillStyle = '#E6B95C';
    ctx.beginPath();
    ctx.arc(rx, ry, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#5A3416';
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  let titleY = subtitle ? 118 : 138;
  if (icon === 'envelope') {
    ctx.save();
    ctx.translate(256, 68);
    ctx.fillStyle = '#F7C968';
    ctx.beginPath();
    ctx.roundRect(-36, -24, 72, 48, 8);
    ctx.fill();
    ctx.strokeStyle = '#6B3D1A';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(-34, -20);
    ctx.lineTo(0, 6);
    ctx.lineTo(34, -20);
    ctx.stroke();
    ctx.restore();
    titleY = 176;
  } else if (icon === 'book') {
    ctx.save();
    ctx.translate(256, 56);
    ctx.strokeStyle = '#F7D28B';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-32, 10);
    ctx.quadraticCurveTo(-16, -8, 0, 4);
    ctx.quadraticCurveTo(16, -8, 32, 10);
    ctx.stroke();
    ctx.restore();
    titleY = 132;
  }

  // Carved cream typography with warm shadow
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '800 72px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillStyle = 'rgba(34, 15, 5, 0.6)';
  ctx.fillText(title, 259, titleY + 5);
  ctx.fillStyle = '#FFF7EA';
  ctx.fillText(title, 256, titleY);

  if (subtitle) {
    ctx.font = '600 26px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillStyle = '#F7D28B';
    ctx.fillText(subtitle, 256, titleY + 60);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Builds a handcrafted 3D wooden signboard standing on stone-footed posts.
 */
export function createWoodenSignboard3D(
  title: string,
  subtitle: string | undefined,
  mats: WorldMaterials,
  icon: 'none' | 'envelope' | 'compass' | 'book' | 'spark' = 'none',
  scale = 1
): THREE.Group {
  const g = new THREE.Group();
  addContactShadow(g, mats.contactShadowMat, 1.55 * scale, 0.025);

  const signTex = createCarvedSignTexture(title, subtitle, icon);
  mats.textures.push(signTex);

  const faceMat = new THREE.MeshStandardMaterial({
    map: signTex,
    roughness: 0.62,
    metalness: 0.06,
  });

  // Chunky wooden legs with stone footings
  [-1.25, 1.25].forEach((px) => {
    const footing = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.32, 0.38, 7), mats.stoneSlate);
    footing.position.set(px, 0.19, 0);
    g.add(footing);

    const post = new THREE.Mesh(new THREE.BoxGeometry(0.24, 2.38, 0.24), mats.woodDark);
    post.position.set(px, 1.32, 0);
    post.castShadow = true;
    g.add(post);
  });

  // Beveled carved board
  const boardMaterials = [
    mats.woodDark,
    mats.woodDark,
    mats.woodDark,
    mats.woodDark,
    faceMat,
    faceMat,
  ];
  const board = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.58, 0.22), boardMaterials);
  board.position.y = 1.92;
  board.castShadow = true;
  g.add(board);

  // Decorative curved timber crest over top
  const crest = new THREE.Mesh(
    new THREE.CylinderGeometry(0.95, 1.15, 0.28, 12, 1, false, 0, Math.PI),
    mats.woodWarm
  );
  crest.rotation.z = Math.PI / 2;
  crest.rotation.y = Math.PI / 2;
  crest.position.set(0, 2.58, 0);
  crest.scale.set(1, 0.55, 1.2);
  g.add(crest);

  // Hanging warm brass lantern off right post
  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.1, 0.1), mats.woodDark);
  arm.position.set(1.54, 2.42, 0);
  g.add(arm);
  const lantern = createHangingLantern3D(mats, 0.92);
  lantern.position.set(1.76, 2.1, 0);
  g.add(lantern);

  g.scale.setScalar(scale);
  return g;
}

/**
 * Builds a handcrafted 3D wooden entrance archway with stone bases,
 * carved title plaque, hanging lantern, and colorful cloth pennant banner.
 */
export function createWoodenArchway3D(
  title: string,
  mats: WorldMaterials,
  bannerMat?: THREE.MeshStandardMaterial
): THREE.Group {
  const g = new THREE.Group();

  [-2.25, 2.25].forEach((px) => {
    const stoneBase = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.88, 0.98), mats.stoneSlate);
    stoneBase.position.set(px, 0.44, 0);
    stoneBase.castShadow = true;
    g.add(stoneBase);

    const stoneCap = new THREE.Mesh(new THREE.BoxGeometry(1.08, 0.16, 1.08), mats.stoneWarm);
    stoneCap.position.set(px, 0.92, 0);
    g.add(stoneCap);

    const post = new THREE.Mesh(new THREE.BoxGeometry(0.46, 3.45, 0.46), mats.woodDark);
    post.position.set(px, 2.45, 0);
    post.castShadow = true;
    g.add(post);

    const brace = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.05, 0.24), mats.woodWarm);
    brace.position.set(px - Math.sign(px) * 0.48, 3.6, 0);
    brace.rotation.z = Math.sign(px) * 0.72;
    g.add(brace);
  });

  const beam = new THREE.Mesh(new THREE.BoxGeometry(5.9, 0.48, 0.6), mats.woodDark);
  beam.position.set(0, 4.18, 0);
  beam.castShadow = true;
  g.add(beam);

  const eave = new THREE.Mesh(new THREE.BoxGeometry(6.3, 0.26, 1.12), mats.terracotta);
  eave.position.set(0, 4.62, 0);
  eave.castShadow = true;
  g.add(eave);

  const signTex = createCarvedSignTexture(title);
  mats.textures.push(signTex);
  const faceMat = new THREE.MeshStandardMaterial({
    map: signTex,
    roughness: 0.62,
    metalness: 0.05,
  });
  const plaque = new THREE.Mesh(
    new THREE.BoxGeometry(2.8, 1.15, 0.24),
    [mats.woodDark, mats.woodDark, mats.woodDark, mats.woodDark, faceMat, faceMat]
  );
  plaque.position.set(0, 4.12, 0.24);
  plaque.castShadow = true;
  g.add(plaque);

  const lantern = createHangingLantern3D(mats, 1.0);
  lantern.position.set(-1.62, 3.16, 0.24);
  g.add(lantern);

  const pennant = new THREE.Mesh(
    new THREE.BoxGeometry(0.68, 1.08, 0.08),
    bannerMat ?? mats.cobaltCity
  );
  pennant.position.set(2.25, 2.55, 0.34);
  g.add(pennant);

  return g;
}

/**
 * Creates a crisp glowing ground trigger ring for proximity feedback.
 */
export function createGlowRing(radius: number, colorHex = 0xf7c968): THREE.Mesh {
  const mat = new THREE.MeshBasicMaterial({
    color: colorHex,
    transparent: true,
    opacity: 0.36,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const ring = new THREE.Mesh(new THREE.RingGeometry(radius - 0.14, radius, 36), mat);
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.05;
  ring.renderOrder = 2;
  return ring;
}

export function createHitbox(
  width: number,
  height: number,
  depth: number,
  position: THREE.Vector3,
  kind: InteractableHitbox['kind'],
  id: string,
  label: string,
  glowRing?: THREE.Mesh
): InteractableHitbox {
  const mat = new THREE.MeshBasicMaterial({ visible: false });
  const geo = new THREE.BoxGeometry(width, height, depth);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.copy(position);
  mesh.position.y += height * 0.5;
  mesh.userData = { kind, id, label };
  return {
    mesh,
    kind,
    id,
    label,
    worldTarget: position.clone(),
    glowRing,
  };
}

export function addContactShadow(
  parent: THREE.Object3D,
  mat: THREE.MeshBasicMaterial,
  radius: number,
  yOffset = 0.025
): THREE.Mesh {
  const disc = new THREE.Mesh(new THREE.CircleGeometry(radius, 24), mat);
  disc.rotation.x = -Math.PI / 2;
  disc.position.y = yOffset;
  disc.renderOrder = 1;
  parent.add(disc);
  return disc;
}
