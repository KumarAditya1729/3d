import * as THREE from 'three';

export interface ResourceRegistry {
  textures: Set<THREE.Texture>;
  materials: Set<THREE.Material>;
  geometries: Set<THREE.BufferGeometry>;
  trackTexture: <T extends THREE.Texture>(t: T) => T;
  trackMaterial: <T extends THREE.Material>(m: T) => T;
  trackGeometry: <T extends THREE.BufferGeometry>(g: T) => T;
  disposeAll: () => void;
}

export function createResourceRegistry(): ResourceRegistry {
  const textures = new Set<THREE.Texture>();
  const materials = new Set<THREE.Material>();
  const geometries = new Set<THREE.BufferGeometry>();

  return {
    textures,
    materials,
    geometries,
    trackTexture<T extends THREE.Texture>(t: T): T {
      textures.add(t);
      return t;
    },
    trackMaterial<T extends THREE.Material>(m: T): T {
      materials.add(m);
      return m;
    },
    trackGeometry<T extends THREE.BufferGeometry>(g: T): T {
      geometries.add(g);
      return g;
    },
    disposeAll() {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      textures.forEach((t) => t.dispose());
      geometries.clear();
      materials.clear();
      textures.clear();
    },
  };
}

function loadTex(
  loader: THREE.TextureLoader,
  registry: ResourceRegistry,
  url: string,
  repeatX: number,
  repeatY: number,
  isColor: boolean,
  onReady?: () => void
): THREE.Texture {
  const tex = loader.load(url, () => {
    tex.needsUpdate = true;
    onReady?.();
  });
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 4;
  if (isColor) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  return registry.trackTexture(tex);
}

function makePBRMat(
  loader: THREE.TextureLoader,
  registry: ResourceRegistry,
  folder: string,
  repeatX: number,
  repeatY: number,
  opts: {
    color?: number;
    roughness?: number;
    metalness?: number;
    normalScale?: number;
    envMapIntensity?: number;
  } = {}
): THREE.MeshStandardMaterial {
  const mat = new THREE.MeshStandardMaterial({
    color: opts.color ?? 0xffffff,
    roughness: opts.roughness ?? 0.72,
    metalness: opts.metalness ?? 0.04,
    envMapIntensity: opts.envMapIntensity ?? 1.0,
  });

  const diff = loadTex(loader, registry, `/textures/${folder}/diff.jpg`, repeatX, repeatY, true, () => {
    mat.needsUpdate = true;
  });
  const nor = loadTex(loader, registry, `/textures/${folder}/nor.jpg`, repeatX, repeatY, false, () => {
    mat.needsUpdate = true;
  });
  const rough = loadTex(loader, registry, `/textures/${folder}/rough.jpg`, repeatX, repeatY, false, () => {
    mat.needsUpdate = true;
  });

  mat.map = diff;
  mat.normalMap = nor;
  mat.normalScale = new THREE.Vector2(opts.normalScale ?? 0.85, opts.normalScale ?? 0.85);
  mat.roughnessMap = rough;

  return registry.trackMaterial(mat);
}

function createContactShadowTexture(registry: ResourceRegistry): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const cx = size / 2;
    const grad = ctx.createRadialGradient(cx, cx, size * 0.06, cx, cx, size * 0.5);
    grad.addColorStop(0.0, 'rgba(2, 3, 6, 0.85)');
    grad.addColorStop(0.32, 'rgba(2, 3, 6, 0.52)');
    grad.addColorStop(0.65, 'rgba(2, 3, 6, 0.16)');
    grad.addColorStop(1.0, 'rgba(2, 3, 6, 0.0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return registry.trackTexture(tex);
}

/**
 * Multi-scale micro-imperfection roughness map (subtle honed stone wear, micro-dust, patina variation)
 * so large architectural floors & walls catch realistic satin light pools instead of uniform flat shading.
 */
function createImperfectionRoughMap(registry: ResourceRegistry): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#9c9c9c';
    ctx.fillRect(0, 0, size, size);

    // Subtle tonal patches (honed stone sealer variance)
    let seed = 4219;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    for (let i = 0; i < 64; i++) {
      const x = rand() * size;
      const y = rand() * size;
      const r = 28 + rand() * 88;
      const tone = 115 + Math.round(rand() * 75);
      const g = ctx.createRadialGradient(x, y, 2, x, y, r);
      g.addColorStop(0, `rgba(${tone},${tone},${tone},0.22)`);
      g.addColorStop(1, `rgba(${tone},${tone},${tone},0)`);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Fine honed mineral veining / micro-scuffs
    ctx.lineWidth = 1;
    for (let i = 0; i < 160; i++) {
      const x = rand() * size;
      const y = rand() * size;
      const len = 18 + rand() * 64;
      const ang = rand() * Math.PI * 2;
      const v = rand() > 0.5 ? 200 : 95;
      ctx.strokeStyle = `rgba(${v},${v},${v},0.09)`;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  tex.anisotropy = 4;
  return registry.trackTexture(tex);
}

/**
 * Anisotropic brushed-metal micro-grain texture used as bump & subtle roughness variation
 * on architectural bronze, brass, chrome, and anodized steel trims.
 */
function createBrushedMetalTexture(registry: ResourceRegistry): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, size, size);
    let seed = 8831;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    for (let y = 0; y < size; y++) {
      const v = 104 + Math.round(rand() * 48);
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect(0, y, size, 1);
      if (rand() > 0.65) {
        const x = rand() * size;
        const w = 24 + rand() * 90;
        const s = 136 + Math.round(rand() * 40);
        ctx.fillStyle = `rgba(${s},${s},${s},0.35)`;
        ctx.fillRect(x, y, w, 1);
      }
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  tex.anisotropy = 4;
  return registry.trackTexture(tex);
}

function createWovenRugTexture(
  registry: ResourceRegistry,
  baseHex: string,
  threadHex: string,
  borderHex: string
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, 256, 256);

    for (let y = 0; y < 256; y += 4) {
      ctx.fillStyle = y % 8 === 0 ? threadHex : 'rgba(255,255,255,0.05)';
      ctx.fillRect(0, y, 256, 2);
    }
    for (let x = 0; x < 256; x += 6) {
      ctx.fillStyle = 'rgba(0,0,0,0.07)';
      ctx.fillRect(x, 0, 2, 256);
    }
    ctx.strokeStyle = borderHex;
    ctx.lineWidth = 10;
    ctx.strokeRect(10, 10, 236, 236);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return registry.trackTexture(tex);
}

function createWaterNormalTexture(registry: ResourceRegistry): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const img = ctx.createImageData(size, size);
    const data = img.data;
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const u = (x / size) * Math.PI * 2;
        const v = (y / size) * Math.PI * 2;
        const dx =
          Math.cos(u * 4 + v * 2) * 0.35 +
          Math.cos(u * 7 - v * 5) * 0.25 +
          Math.sin(u * 11 + v * 9) * 0.15;
        const dy =
          Math.sin(v * 5 + u * 3) * 0.35 +
          Math.sin(v * 8 - u * 4) * 0.25 +
          Math.cos(v * 10 + u * 6) * 0.15;
        const idx = (y * size + x) * 4;
        data[idx] = Math.round((dx * 0.5 + 0.5) * 255);
        data[idx + 1] = Math.round((dy * 0.5 + 0.5) * 255);
        data[idx + 2] = 240;
        data[idx + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 2);
  return registry.trackTexture(tex);
}

function createTowerFacadeTextures(
  registry: ResourceRegistry,
  seed: number
): { map: THREE.CanvasTexture; emissiveMap: THREE.CanvasTexture } {
  const w = 1024;
  const h = 1024;
  const diffCanvas = document.createElement('canvas');
  diffCanvas.width = w;
  diffCanvas.height = h;
  const emCanvas = document.createElement('canvas');
  emCanvas.width = w;
  emCanvas.height = h;

  const dCtx = diffCanvas.getContext('2d');
  const eCtx = emCanvas.getContext('2d');

  if (dCtx && eCtx) {
    // Realistic precast limestone & brushed dark aluminum architectural envelope (NO game-style neon blocks!)
    const precastPalette = ['#2f2d2b', '#3a3632', '#262729'];
    dCtx.fillStyle = precastPalette[seed % precastPalette.length];
    dCtx.fillRect(0, 0, w, h);
    eCtx.fillStyle = '#000000';
    eCtx.fillRect(0, 0, w, h);

    // Subtle real-world aggregate concrete speckled grain
    let rng = seed * 9301 + 49297;
    const rand = () => {
      rng = (rng * 16807) % 2147483647;
      return (rng - 1) / 2147483646;
    };
    for (let i = 0; i < 4200; i++) {
      dCtx.fillStyle = i % 2 === 0 ? 'rgba(255,250,242,0.025)' : 'rgba(10,10,12,0.035)';
      dCtx.fillRect(rand() * w, rand() * h, 2, 2);
    }

    const cols = 10;
    const rows = 14;
    const cellW = w / cols;
    const cellH = h / rows;

    for (let r = 0; r < rows; r++) {
      // Honed travertine / concrete architectural floor spandrel course + shadow reveal
      dCtx.fillStyle = '#47433e';
      dCtx.fillRect(0, r * cellH, w, 16);
      dCtx.fillStyle = '#18181a';
      dCtx.fillRect(0, r * cellH + 16, w, 3);

      for (let c = 0; c < cols; c++) {
        const x = c * cellW + 7;
        const y = r * cellH + 22;
        const winW = cellW - 14;
        const winH = cellH - 28;

        // Recessed real-world double-glazed low-E architectural glass with muted dusk interior depth
        const litRoll = rand();
        const g = dCtx.createLinearGradient(x, y, x, y + winH);
        if (litRoll > 0.78) {
          g.addColorStop(0, '#2a343d');
          g.addColorStop(0.45, '#595046');
          g.addColorStop(1, '#262320');
          eCtx.fillStyle = 'rgba(224, 198, 158, 0.16)';
          eCtx.fillRect(x + 4, y + 6, winW - 8, winH - 12);
        } else {
          g.addColorStop(0, '#313d49');
          g.addColorStop(0.55, '#1e262f');
          g.addColorStop(1, '#12161c');
        }
        dCtx.fillStyle = g;
        dCtx.fillRect(x, y, winW, winH);

        // Dark anodized vertical window mullion + interior sill shadow
        dCtx.fillStyle = '#16181c';
        dCtx.fillRect(x + winW * 0.5 - 2, y, 4, winH);
        dCtx.fillStyle = 'rgba(255,255,255,0.08)';
        dCtx.fillRect(x, y, winW, 2);
      }
    }
  }

  const map = new THREE.CanvasTexture(diffCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;

  const emissiveMap = new THREE.CanvasTexture(emCanvas);
  emissiveMap.colorSpace = THREE.SRGBColorSpace;
  emissiveMap.wrapS = THREE.RepeatWrapping;
  emissiveMap.wrapT = THREE.RepeatWrapping;

  return {
    map: registry.trackTexture(map),
    emissiveMap: registry.trackTexture(emissiveMap),
  };
}

/** Authentic cathedral walnut wood grain + subtle open-pore sheen for tables, cabinetry & slats. */
function createNaturalWalnutTexture(registry: ResourceRegistry): THREE.CanvasTexture {
  const S = 1024;
  const c = document.createElement('canvas');
  c.width = S;
  c.height = S;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#5c3c28';
    ctx.fillRect(0, 0, S, S);
    let rng = 5419;
    const rand = () => {
      rng = (rng * 16807) % 2147483647;
      return (rng - 1) / 2147483646;
    };
    const plankCount = 6;
    const pw = S / plankCount;
    for (let p = 0; p < plankCount; p++) {
      const px = p * pw;
      const baseR = 84 + Math.round((rand() - 0.5) * 16);
      const baseG = 53 + Math.round((rand() - 0.5) * 12);
      const baseB = 34 + Math.round((rand() - 0.5) * 10);
      ctx.fillStyle = `rgb(${baseR},${baseG},${baseB})`;
      ctx.fillRect(px, 0, pw, S);
      // Long fine wood vessels & organic cathedral figure
      for (let i = 0; i < 42; i++) {
        const gx = px + rand() * pw;
        ctx.strokeStyle = i % 3 === 0 ? 'rgba(34,20,12,0.22)' : 'rgba(132,88,58,0.16)';
        ctx.lineWidth = 1 + rand() * 2.4;
        ctx.beginPath();
        ctx.moveTo(gx, 0);
        ctx.bezierCurveTo(
          gx + (rand() - 0.5) * 16,
          S * 0.33,
          gx + (rand() - 0.5) * 16,
          S * 0.66,
          gx + (rand() - 0.5) * 8,
          S
        );
        ctx.stroke();
      }
      // Clean micro-bevel plank seam
      ctx.fillStyle = 'rgba(22,13,8,0.42)';
      ctx.fillRect(px, 0, 2, S);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  tex.anisotropy = 8;
  return registry.trackTexture(tex);
}

/** Fine upholstery textile / leather weave bump texture for sofas, dining chairs & stools. */
function createFabricWeaveBump(registry: ResourceRegistry): THREE.CanvasTexture {
  const S = 256;
  const c = document.createElement('canvas');
  c.width = S;
  c.height = S;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, S, S);
    for (let y = 0; y < S; y += 3) {
      ctx.fillStyle = y % 6 === 0 ? 'rgba(255,255,255,0.18)' : 'rgba(0,0,0,0.18)';
      ctx.fillRect(0, y, S, 1.5);
    }
    for (let x = 0; x < S; x += 3) {
      ctx.fillStyle = x % 6 === 0 ? 'rgba(255,255,255,0.14)' : 'rgba(0,0,0,0.14)';
      ctx.fillRect(x, 0, 1.5, S);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 6);
  return registry.trackTexture(tex);
}

export interface ArchitecturalMaterials {
  plazaTile: THREE.MeshStandardMaterial;
  graniteCladding: THREE.MeshStandardMaterial;
  marbleFloor: THREE.MeshStandardMaterial;
  parquetFloor: THREE.MeshStandardMaterial;
  concreteStudioFloor: THREE.MeshStandardMaterial;
  teakDeck: THREE.MeshStandardMaterial;
  walnutWood: THREE.MeshStandardMaterial;
  travertine: THREE.MeshStandardMaterial;
  plasterWall: THREE.MeshStandardMaterial;
  ceilingPlaster: THREE.MeshStandardMaterial;
  brushedBronze: THREE.MeshStandardMaterial;
  chrome: THREE.MeshStandardMaterial;
  stainlessSteel: THREE.MeshStandardMaterial;
  darkSteel: THREE.MeshStandardMaterial;
  curtainGlass: THREE.MeshPhysicalMaterial;
  partitionGlass: THREE.MeshPhysicalMaterial;
  warmGlow: THREE.MeshStandardMaterial;
  softBeigeFabric: THREE.MeshStandardMaterial;
  charcoalFabric: THREE.MeshStandardMaterial;
  camelLeather: THREE.MeshStandardMaterial;
  darkMarble: THREE.MeshStandardMaterial;
  linenCurtain: THREE.MeshStandardMaterial;
  livingRug: THREE.MeshStandardMaterial;
  officeRug: THREE.MeshStandardMaterial;
  greenery: THREE.MeshStandardMaterial;
  water: THREE.MeshStandardMaterial;
  waterNormal: THREE.CanvasTexture;
  facadeA: THREE.MeshStandardMaterial;
  facadeB: THREE.MeshStandardMaterial;
  floorHighlightRing: THREE.MeshStandardMaterial;
  roadAsphalt: THREE.MeshStandardMaterial;
  cyanGlow: THREE.MeshStandardMaterial;
  contactShadowTexture: THREE.CanvasTexture;
  imperfectionRoughMap: THREE.CanvasTexture;
  brushedMetalBump: THREE.CanvasTexture;
  applyAnisotropy: (maxAniso: number) => void;
  createDisplayMaterial: (imageUrl: string, emissiveStrength?: number) => THREE.MeshStandardMaterial;
}

export function createArchitecturalMaterials(registry: ResourceRegistry): ArchitecturalMaterials {
  const loader = new THREE.TextureLoader();

  const plazaTile = makePBRMat(loader, registry, 'concrete_tiles_02', 14, 14, {
    color: 0xc2b6aa,
    roughness: 0.82,
    metalness: 0.03,
    normalScale: 0.9,
  });

  const graniteCladding = makePBRMat(loader, registry, 'granite_tile', 4, 2, {
    color: 0xafa397,
    roughness: 0.6,
    metalness: 0.06,
    normalScale: 0.78,
  });

  const marbleFloor = makePBRMat(loader, registry, 'marble_01', 3.5, 2.8, {
    color: 0xf4ede7,
    roughness: 0.22,
    metalness: 0.03,
    normalScale: 0.42,
    envMapIntensity: 1.28,
  });

  const parquetFloor = makePBRMat(loader, registry, 'herringbone_parquet', 5, 4, {
    color: 0xdcb997,
    roughness: 0.44,
    metalness: 0.02,
    normalScale: 0.85,
    envMapIntensity: 1.0,
  });

  const concreteStudioFloor = makePBRMat(loader, registry, 'concrete_tiles_02', 5, 4, {
    color: 0x9b918c,
    roughness: 0.64,
    metalness: 0.06,
    normalScale: 0.7,
  });

  const teakDeck = makePBRMat(loader, registry, 'brown_planks_07', 5, 4, {
    color: 0xcfa582,
    roughness: 0.66,
    metalness: 0.03,
    normalScale: 0.95,
  });

  const contactShadowTexture = createContactShadowTexture(registry);
  const imperfectionRoughMap = createImperfectionRoughMap(registry);
  const brushedMetalBump = createBrushedMetalTexture(registry);
  const fabricWeaveBump = createFabricWeaveBump(registry);
  const walnutDiffTex = createNaturalWalnutTexture(registry);

  const walnutNor = loadTex(loader, registry, '/textures/grey_oak_veneer_01/nor.jpg', 2, 2, false);
  const walnutWood = registry.trackMaterial(
    new THREE.MeshStandardMaterial({
      map: walnutDiffTex,
      normalMap: walnutNor,
      normalScale: new THREE.Vector2(0.55, 0.55),
      roughnessMap: imperfectionRoughMap,
      roughness: 0.46,
      metalness: 0.03,
      envMapIntensity: 0.82,
    })
  );

  const travertine = makePBRMat(loader, registry, 'marble_01', 2.2, 1.6, {
    color: 0xdfd3c6,
    roughness: 0.62,
    metalness: 0.02,
    normalScale: 0.68,
    envMapIntensity: 0.72,
  });

  const darkMarbleDiff = loadTex(loader, registry, '/textures/marble_01/diff.jpg', 1.4, 1.2, true);
  const darkMarbleNor = loadTex(loader, registry, '/textures/marble_01/nor.jpg', 1.4, 1.2, false);
  const darkMarble = registry.trackMaterial(
    new THREE.MeshPhysicalMaterial({
      map: darkMarbleDiff,
      normalMap: darkMarbleNor,
      normalScale: new THREE.Vector2(0.45, 0.45),
      color: 0x453e3b,
      roughness: 0.24,
      metalness: 0.04,
      clearcoat: 0.42,
      clearcoatRoughness: 0.24,
      envMapIntensity: 1.15,
    })
  );

  const plasterWall = registry.trackMaterial(
    new THREE.MeshStandardMaterial({
      color: 0xc8beb3,
      roughness: 0.88,
      metalness: 0.02,
      roughnessMap: imperfectionRoughMap,
    })
  );

  const ceilingPlaster = registry.trackMaterial(
    new THREE.MeshStandardMaterial({
      color: 0xdfd8d0,
      roughness: 0.92,
      metalness: 0.01,
    })
  );

  const brushedBronze = registry.trackMaterial(
    new THREE.MeshStandardMaterial({
      color: 0x8b6747,
      roughness: 0.34,
      metalness: 0.84,
      bumpMap: brushedMetalBump,
      bumpScale: 0.008,
      roughnessMap: brushedMetalBump,
      envMapIntensity: 1.28,
    })
  );

  const chrome = registry.trackMaterial(
    new THREE.MeshStandardMaterial({
      color: 0xd6d9de,
      roughness: 0.19,
      metalness: 0.92,
      bumpMap: brushedMetalBump,
      bumpScale: 0.004,
      envMapIntensity: 1.38,
    })
  );

  // Realistic satin brushed stainless steel for appliances (refrigerator, oven fascia, sink hardware)
  const stainlessSteel = registry.trackMaterial(
    new THREE.MeshStandardMaterial({
      color: 0xb7bdc4,
      roughness: 0.34,
      metalness: 0.86,
      bumpMap: brushedMetalBump,
      bumpScale: 0.007,
      roughnessMap: brushedMetalBump,
      envMapIntensity: 1.05,
    })
  );

  const darkSteel = registry.trackMaterial(
    new THREE.MeshStandardMaterial({
      color: 0x222226,
      roughness: 0.44,
      metalness: 0.7,
      bumpMap: brushedMetalBump,
      bumpScale: 0.005,
      envMapIntensity: 0.85,
    })
  );

  const curtainGlass = registry.trackMaterial(
    new THREE.MeshPhysicalMaterial({
      color: 0xe2ecf4,
      transparent: true,
      opacity: 0.14,
      roughness: 0.05,
      metalness: 0.1,
      reflectivity: 0.9,
      ior: 1.5,
      envMapIntensity: 1.45,
      depthWrite: false,
    })
  );

  const partitionGlass = registry.trackMaterial(
    new THREE.MeshPhysicalMaterial({
      color: 0xedf4fa,
      transparent: true,
      opacity: 0.2,
      roughness: 0.05,
      metalness: 0.08,
      envMapIntensity: 1.4,
      depthWrite: false,
    })
  );

  const warmGlow = registry.trackMaterial(
    new THREE.MeshStandardMaterial({
      color: 0xffd28a,
      emissive: 0xff9d3b,
      emissiveIntensity: 1.55,
      roughness: 0.25,
    })
  );

  const softBeigeFabric = registry.trackMaterial(
    new THREE.MeshStandardMaterial({
      color: 0xd8cfc2,
      roughness: 0.94,
      metalness: 0.01,
      bumpMap: fabricWeaveBump,
      bumpScale: 0.008,
    })
  );

  const charcoalFabric = registry.trackMaterial(
    new THREE.MeshStandardMaterial({
      color: 0x3b3838,
      roughness: 0.9,
      metalness: 0.02,
      bumpMap: fabricWeaveBump,
      bumpScale: 0.008,
    })
  );

  const camelLeather = registry.trackMaterial(
    new THREE.MeshStandardMaterial({
      color: 0x794b32,
      roughness: 0.54,
      metalness: 0.04,
      bumpMap: imperfectionRoughMap,
      bumpScale: 0.008,
      roughnessMap: imperfectionRoughMap,
      envMapIntensity: 0.65,
    })
  );

  const linenCurtain = registry.trackMaterial(
    new THREE.MeshStandardMaterial({
      color: 0xd7ccc0,
      roughness: 0.95,
      metalness: 0.0,
      transparent: true,
      opacity: 0.88,
    })
  );

  const livingRug = registry.trackMaterial(
    new THREE.MeshStandardMaterial({
      map: createWovenRugTexture(registry, '#c9baaa', '#a99786', '#8d7b6a'),
      roughness: 0.95,
      metalness: 0.0,
    })
  );

  const officeRug = registry.trackMaterial(
    new THREE.MeshStandardMaterial({
      map: createWovenRugTexture(registry, '#3b3736', '#4a4442', '#5b4c42'),
      roughness: 0.94,
      metalness: 0.02,
    })
  );

  const greenery = registry.trackMaterial(
    new THREE.MeshStandardMaterial({
      color: 0x355c39,
      roughness: 0.78,
      metalness: 0.02,
    })
  );

  const waterNormal = createWaterNormalTexture(registry);
  // Real-time environment-mapped dark architectural water (replaces costly extra-pass Reflectors -> zero FPS lag!)
  const water = registry.trackMaterial(
    new THREE.MeshPhysicalMaterial({
      color: 0x101d24,
      roughness: 0.08,
      metalness: 0.82,
      clearcoat: 0.9,
      clearcoatRoughness: 0.08,
      normalMap: waterNormal,
      normalScale: new THREE.Vector2(0.32, 0.32),
      envMapIntensity: 1.65,
    })
  );

  const texA = createTowerFacadeTextures(registry, 17);
  const texB = createTowerFacadeTextures(registry, 53);

  const facadeA = registry.trackMaterial(
    new THREE.MeshStandardMaterial({
      map: texA.map,
      emissive: 0xffffff,
      emissiveMap: texA.emissiveMap,
      emissiveIntensity: 0.14,
      roughness: 0.42,
      metalness: 0.28,
      envMapIntensity: 0.9,
    })
  );

  const facadeB = registry.trackMaterial(
    new THREE.MeshStandardMaterial({
      map: texB.map,
      emissive: 0xffffff,
      emissiveMap: texB.emissiveMap,
      emissiveIntensity: 0.12,
      roughness: 0.44,
      metalness: 0.24,
      envMapIntensity: 0.9,
    })
  );

  const floorHighlightRing = registry.trackMaterial(
    new THREE.MeshStandardMaterial({
      color: 0xe6b85c,
      emissive: 0xc99a49,
      emissiveIntensity: 1.05,
      roughness: 0.25,
      transparent: true,
      opacity: 0.76,
    })
  );

  const roadAsphalt = registry.trackMaterial(
    new THREE.MeshStandardMaterial({
      color: 0x1d1f23,
      roughness: 0.84,
      roughnessMap: imperfectionRoughMap,
      metalness: 0.04,
      envMapIntensity: 0.35,
    })
  );

  const cyanGlow = registry.trackMaterial(
    new THREE.MeshStandardMaterial({
      color: 0xdfe6ed,
      emissive: 0x9bb2c7,
      emissiveIntensity: 0.65,
      roughness: 0.32,
    })
  );

  const createDisplayMaterial = (imageUrl: string, emissiveStrength = 0.55) => {
    const tex = loadTex(loader, registry, imageUrl, 1, 1, true);
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    return registry.trackMaterial(
      new THREE.MeshStandardMaterial({
        map: tex,
        emissive: 0xffffff,
        emissiveMap: tex,
        emissiveIntensity: emissiveStrength,
        roughness: 0.18,
        metalness: 0.1,
      })
    );
  };

  const applyAnisotropy = (maxAniso: number) => {
    const clamped = Math.max(1, Math.min(8, maxAniso));
    registry.textures.forEach((tex) => {
      tex.anisotropy = clamped;
      tex.needsUpdate = true;
    });
  };

  return {
    plazaTile,
    graniteCladding,
    marbleFloor,
    parquetFloor,
    concreteStudioFloor,
    teakDeck,
    walnutWood,
    travertine,
    plasterWall,
    ceilingPlaster,
    brushedBronze,
    chrome,
    stainlessSteel,
    darkSteel,
    curtainGlass,
    partitionGlass,
    warmGlow,
    softBeigeFabric,
    charcoalFabric,
    camelLeather,
    darkMarble,
    linenCurtain,
    livingRug,
    officeRug,
    greenery,
    water,
    waterNormal,
    facadeA,
    facadeB,
    floorHighlightRing,
    roadAsphalt,
    cyanGlow,
    contactShadowTexture,
    imperfectionRoughMap,
    brushedMetalBump,
    applyAnisotropy,
    createDisplayMaterial,
  };
}
