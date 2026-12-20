import * as THREE from 'three';
import { ArchitecturalMaterials, ResourceRegistry } from '../materials';
import { JabalpurFilterCategory } from './data';

export interface JabalpurGalleryEnvResult {
  group: THREE.Group;
  rightVideoScreenMats: THREE.MeshStandardMaterial[];
  setWallFilter: (category: JabalpurFilterCategory) => void;
}

function addBox(
  parent: THREE.Object3D,
  reg: ResourceRegistry,
  geo: THREE.BufferGeometry,
  mat: THREE.Material,
  x: number,
  y: number,
  z: number,
  rx = 0,
  ry = 0,
  rz = 0,
  cast = false
): THREE.Mesh {
  reg.trackGeometry(geo);
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.rotation.set(rx, ry, rz);
  m.castShadow = cast;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}

/** Honed warm-grey porcelain / travertine large-format gallery floor tile texture with realistic veining. */
function createWarmGreyFloorTex(reg: ResourceRegistry): THREE.CanvasTexture {
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#9c9790';
    ctx.fillRect(0, 0, size, size);

    let rng = 4219;
    const rand = () => {
      rng = (rng * 16807) % 2147483647;
      return (rng - 1) / 2147483646;
    };

    const cols = 4;
    const rows = 4;
    const cw = size / cols;
    const ch = size / rows;

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const x0 = c * cw;
        const y0 = r * ch;
        const base = 152 + Math.round((rand() - 0.5) * 18);
        ctx.fillStyle = `rgb(${base + 3}, ${base}, ${base - 4})`;
        ctx.fillRect(x0 + 2, y0 + 2, cw - 4, ch - 4);

        // Subtle stone clouding & fine pale veins
        for (let s = 0; s < 16; s++) {
          const sy = y0 + 8 + rand() * (ch - 16);
          const alpha = 0.04 + rand() * 0.07;
          ctx.fillStyle = rand() > 0.45 ? `rgba(245,240,232,${alpha})` : `rgba(88,82,76,${alpha})`;
          ctx.fillRect(x0 + 4, sy, cw - 8, 2 + rand() * 6);
        }
      }
    }

    // Crisp recessed tile joints
    ctx.strokeStyle = 'rgba(62, 58, 54, 0.42)';
    ctx.lineWidth = 3;
    for (let i = 0; i <= cols; i++) {
      ctx.beginPath(); ctx.moveTo(i * cw, 0); ctx.lineTo(i * cw, size); ctx.stroke();
    }
    for (let j = 0; j <= rows; j++) {
      ctx.beginPath(); ctx.moveTo(0, j * ch); ctx.lineTo(size, j * ch); ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3.2, 6.2);
  tex.anisotropy = 8;
  return reg.trackTexture(tex);
}

/** Honed charcoal slate stone texture for rear INCREDOO feature monolith. */
function createCharcoalSlateTex(reg: ResourceRegistry): THREE.CanvasTexture {
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#2c2a28';
    ctx.fillRect(0, 0, size, size);
    for (let i = 0; i < 6000; i++) {
      const x = (i * 197) % size;
      const y = (i * 97) % size;
      ctx.fillStyle = i % 3 === 0 ? 'rgba(255,248,236,0.025)' : 'rgba(10,10,10,0.04)';
      ctx.fillRect(x, y, 2 + (i % 5), 2);
    }
    // Delicate natural slate veining
    ctx.strokeStyle = 'rgba(218, 204, 186, 0.08)';
    ctx.lineWidth = 2;
    for (let v = 0; v < 8; v++) {
      ctx.beginPath();
      ctx.moveTo(0, v * 130 + 40);
      ctx.bezierCurveTo(340, v * 130 - 15, 680, v * 130 + 95, size, v * 130 + 30);
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 8;
  return reg.trackTexture(tex);
}

/** Glowing minimal INCREDOO interlocking-rings brand header rendered above the rear panoramic display. */
function createBrandHeaderTex(reg: ResourceRegistry): THREE.CanvasTexture {
  const w = 2048;
  const h = 640;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, w, h);
    // 5 interlocking architectural oval rings emblem
    ctx.strokeStyle = '#f5dfb3';
    ctx.lineWidth = 12;
    for (let i = 0; i < 5; i++) {
      ctx.beginPath();
      ctx.ellipse(w / 2 - 88 + i * 44, 148, 32, 52, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fff9ef';
    ctx.font = '600 188px "Outfit", "Manrope", "Helvetica Neue", sans-serif';
    ctx.fillText('INCREDOO', w / 2, 396);

    ctx.fillStyle = '#ecd093';
    ctx.font = '600 44px "JetBrains Mono", "Manrope", sans-serif';
    ctx.fillText('ARCHITECTURAL  EXPERIENCE  STUDIO', w / 2, 496);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.generateMipmaps = false;
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  return reg.trackTexture(tex);
}

/** Warm golden-hour sky gradient plane visible outside the left floor-to-ceiling curtain wall. */
function createSunlitParkSkyTex(reg: ResourceRegistry): THREE.CanvasTexture {
  const w = 1024;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0.0, '#9dbad4');
    grad.addColorStop(0.38, '#d9e3e8');
    grad.addColorStop(0.68, '#f6dfb9');
    grad.addColorStop(0.88, '#ecc693');
    grad.addColorStop(1.0, '#a8b38f');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Soft glowing late-afternoon sun bloom peeking through trees
    const sun = ctx.createRadialGradient(w * 0.42, h * 0.62, 10, w * 0.42, h * 0.62, 260);
    sun.addColorStop(0, 'rgba(255,248,225,0.95)');
    sun.addColorStop(0.35, 'rgba(255,226,168,0.45)');
    sun.addColorStop(1, 'rgba(255,220,160,0)');
    ctx.fillStyle = sun;
    ctx.fillRect(0, 0, w, h);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return reg.trackTexture(tex);
}

function createExhibitPlaqueTexture(
  reg: ResourceRegistry,
  title: string,
  sub: string
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#191714';
    ctx.fillRect(0, 0, 1024, 256);
    ctx.strokeStyle = 'rgba(224, 186, 112, 0.56)';
    ctx.lineWidth = 5;
    ctx.strokeRect(8, 8, 1008, 240);
    ctx.fillStyle = '#fcf8f0';
    ctx.font = '600 52px "Manrope", "Helvetica Neue", sans-serif';
    ctx.fillText(title, 48, 108);
    ctx.fillStyle = '#ecc878';
    ctx.font = '600 34px "JetBrains Mono", monospace';
    ctx.fillText(sub, 48, 184);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.generateMipmaps = false;
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  return reg.trackTexture(tex);
}

/** Floor-to-ceiling backlit architectural walnut & champagne-gold display shelving niche. */
function addBuiltInDisplayNiche(
  parent: THREE.Object3D,
  reg: ResourceRegistry,
  x: number,
  z: number,
  width: number,
  mats: ArchitecturalMaterials,
  goldMat: THREE.Material,
  warmLedMat: THREE.Material
) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  parent.add(g);

  const backMat = reg.trackMaterial(new THREE.MeshStandardMaterial({ color: 0x3b2c20, roughness: 0.72 }));
  const frameMat = reg.trackMaterial(new THREE.MeshStandardMaterial({ color: 0xf4ece0, roughness: 0.55 }));
  // Recessed walnut niche back + brass vertical side fins
  addBox(g, reg, new THREE.BoxGeometry(width, 3.3, 0.24), backMat, 0, 1.95, 0);
  addBox(g, reg, new THREE.BoxGeometry(0.05, 3.35, 0.3), goldMat, -width * 0.5, 1.95, 0.04);
  addBox(g, reg, new THREE.BoxGeometry(0.05, 3.35, 0.3), goldMat, width * 0.5, 1.95, 0.04);

  // Upper slatted walnut soffit matching reference photo
  for (let s = 0; s < 9; s++) {
    addBox(g, reg, new THREE.BoxGeometry(0.055, 0.9, 0.08), mats.walnutWood, -width * 0.42 + s * (width * 0.105), 4.08, 0.12);
  }

  // 4 illuminated horizontal shelves with framed sketches, vases & sculptural bronze objects
  [0.72, 1.48, 2.24, 3.0].forEach((sy, idx) => {
    addBox(g, reg, new THREE.BoxGeometry(width - 0.06, 0.04, 0.28), mats.walnutWood, 0, sy, 0.04);
    addBox(g, reg, new THREE.BoxGeometry(width - 0.12, 0.022, 0.03), warmLedMat, 0, sy - 0.028, 0.13);
    // Framed artwork & minimalist vessels (alternating per shelf for curated realism)
    const picX = idx % 2 === 0 ? -width * 0.22 : width * 0.2;
    const objX = idx % 2 === 0 ? width * 0.22 : -width * 0.2;
    addBox(g, reg, new THREE.BoxGeometry(width * 0.32, 0.44, 0.03), goldMat, picX, sy + 0.26, 0.02);
    addBox(
      g,
      reg,
      new THREE.PlaneGeometry(width * 0.27, 0.39),
      mats.createDisplayMaterial(
        idx % 2 === 0 ? '/images/jabalpur-madan-mahal.jpg' : '/images/interior-living.jpg',
        0.38
      ),
      picX,
      sy + 0.26,
      0.038
    );
    if (idx % 2 === 0) {
      addBox(g, reg, new THREE.CylinderGeometry(0.055, 0.075, 0.26, 14), frameMat, objX, sy + 0.15, 0.06);
    } else {
      addBox(g, reg, new THREE.BoxGeometry(0.22, 0.08, 0.16), frameMat, objX, sy + 0.06, 0.06);
      addBox(g, reg, new THREE.SphereGeometry(0.085, 14, 10), goldMat, objX, sy + 0.185, 0.06);
    }
  });
}

/** Sunlit lush museum planter in honed stone pot. */
function addStudioPlanter(
  parent: THREE.Object3D,
  reg: ResourceRegistry,
  x: number,
  z: number,
  scale = 1
) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.scale.setScalar(scale);
  parent.add(g);
  const potMat = reg.trackMaterial(new THREE.MeshStandardMaterial({ color: 0xbcb6ac, roughness: 0.72 }));
  const leafA = reg.trackMaterial(new THREE.MeshStandardMaterial({ color: 0x3b6b33, roughness: 0.68, side: THREE.DoubleSide }));
  const leafB = reg.trackMaterial(new THREE.MeshStandardMaterial({ color: 0x57893f, roughness: 0.64, side: THREE.DoubleSide }));
  addBox(g, reg, new THREE.CylinderGeometry(0.29, 0.21, 0.56, 20), potMat, 0, 0.28, 0, 0, 0, 0, true);
  const leafGeo = reg.trackGeometry(new THREE.SphereGeometry(0.21, 8, 6));
  for (let i = 0; i < 11; i++) {
    const a = (i / 11) * Math.PI * 2;
    const leaf = new THREE.Mesh(leafGeo, i % 2 === 0 ? leafA : leafB);
    leaf.position.set(Math.cos(a) * 0.22, 0.74 + (i % 3) * 0.18, Math.sin(a) * 0.22);
    leaf.scale.set(0.65, 0.14, 1.48);
    leaf.rotation.set(0.42, -a + Math.PI / 2, (i % 2 === 0 ? 1 : -1) * 0.22);
    g.add(leaf);
  }
}

/** Tailored luxury client lounge vignette (woven rug + twin oatmeal linen sofas + round travertine coffee table). */
function addStudioClientLounge(
  parent: THREE.Object3D,
  reg: ResourceRegistry,
  cx: number,
  cz: number,
  mats: ArchitecturalMaterials,
  goldMat: THREE.Material
) {
  const g = new THREE.Group();
  g.position.set(cx, 0, cz);
  g.rotation.y = 0.28; // Faces gently inward toward the sunlit floor & masterplan
  parent.add(g);

  const rugMat = reg.trackMaterial(new THREE.MeshStandardMaterial({ color: 0x9c9286, roughness: 0.96, metalness: 0 }));
  const linenMat = reg.trackMaterial(new THREE.MeshStandardMaterial({ color: 0xd9d0c3, roughness: 0.88, metalness: 0 }));
  const pillowMat = reg.trackMaterial(new THREE.MeshStandardMaterial({ color: 0x70675c, roughness: 0.9, metalness: 0 }));

  addBox(g, reg, new THREE.BoxGeometry(3.5, 0.016, 2.75), rugMat, 0, 0.018, 0);

  // Rear oatmeal sofa facing +Z
  addBox(g, reg, new THREE.BoxGeometry(2.15, 0.34, 0.84), linenMat, -0.35, 0.23, -0.78, 0, 0, 0, true);
  addBox(g, reg, new THREE.BoxGeometry(2.15, 0.44, 0.16), linenMat, -0.35, 0.56, -1.12, 0, 0, 0, true);
  addBox(g, reg, new THREE.BoxGeometry(0.14, 0.34, 0.84), linenMat, -1.36, 0.5, -0.78);
  addBox(g, reg, new THREE.BoxGeometry(0.14, 0.34, 0.84), linenMat, 0.66, 0.5, -0.78);
  addBox(g, reg, new THREE.BoxGeometry(0.38, 0.34, 0.1), pillowMat, -1.05, 0.54, -0.94, -0.2, 0.25, 0);
  addBox(g, reg, new THREE.BoxGeometry(0.38, 0.34, 0.1), pillowMat, 0.35, 0.54, -0.94, -0.2, -0.25, 0);

  // Side accent armchair / loveseat angled toward coffee table
  const sideChair = new THREE.Group();
  sideChair.position.set(1.06, 0, 0.16);
  sideChair.rotation.y = -Math.PI / 2;
  g.add(sideChair);
  addBox(sideChair, reg, new THREE.BoxGeometry(1.18, 0.34, 0.82), linenMat, 0, 0.23, 0, 0, 0, 0, true);
  addBox(sideChair, reg, new THREE.BoxGeometry(1.18, 0.44, 0.16), linenMat, 0, 0.56, -0.33);
  addBox(sideChair, reg, new THREE.BoxGeometry(0.14, 0.32, 0.82), linenMat, -0.52, 0.5, 0);
  addBox(sideChair, reg, new THREE.BoxGeometry(0.14, 0.32, 0.82), linenMat, 0.52, 0.5, 0);

  // Round travertine & brushed-bronze architectural coffee table
  addBox(g, reg, new THREE.CylinderGeometry(0.56, 0.56, 0.045, 32), mats.travertine, -0.05, 0.39, 0.18, 0, 0, 0, true);
  addBox(g, reg, new THREE.CylinderGeometry(0.57, 0.57, 0.015, 32), goldMat, -0.05, 0.365, 0.18);
  addBox(g, reg, new THREE.CylinderGeometry(0.28, 0.32, 0.36, 20), mats.darkSteel, -0.05, 0.18, 0.18);
  addBox(g, reg, new THREE.BoxGeometry(0.26, 0.025, 0.34), mats.softBeigeFabric, -0.18, 0.425, 0.14, 0, 0.28, 0);
}

export function buildJabalpurGalleryEnvironment(
  mats: ArchitecturalMaterials,
  reg: ResourceRegistry,
  _jaaliMat: THREE.Material,
  returnWallMat: THREE.Material,
  warmStripMat: THREE.Material,
  downlightTrimMat: THREE.Material,
  downlightEmitterMat: THREE.Material,
  centerX: number,
  modelZ: number
): JabalpurGalleryEnvResult {
  const group = new THREE.Group();

  // Architectural Material Palette matching the sunlit INCREDOO Experience Studio reference
  const floorTex = createWarmGreyFloorTex(reg);
  const floorMat = reg.trackMaterial(
    new THREE.MeshStandardMaterial({
      map: floorTex,
      roughness: 0.32, // Polished honed porcelain-stone catching window daylight & gold LED ring!
      metalness: 0.08,
      normalScale: new THREE.Vector2(0.45, 0.45),
      roughnessMap: mats.imperfectionRoughMap,
      envMapIntensity: 0.85,
    })
  );

  const slateTex = createCharcoalSlateTex(reg);
  const slateWallMat = reg.trackMaterial(
    new THREE.MeshStandardMaterial({
      map: slateTex,
      roughness: 0.72,
      metalness: 0.06,
      envMapIntensity: 0.45,
    })
  );

  const plasterCeilingMat = reg.trackMaterial(
    new THREE.MeshStandardMaterial({
      color: 0xe6dfd4, // Warm bright architectural plaster ceiling (NOT black box!)
      roughness: 0.88,
      metalness: 0.0,
      envMapIntensity: 0.4,
    })
  );

  const blackSteelMat = reg.trackMaterial(
    new THREE.MeshStandardMaterial({
      color: 0x1a1a1c,
      roughness: 0.38,
      metalness: 0.82,
      envMapIntensity: 0.9,
    })
  );

  const champagneGoldMat = reg.trackMaterial(
    new THREE.MeshStandardMaterial({
      color: 0xd9b36b,
      roughness: 0.28,
      metalness: 0.88,
      bumpMap: mats.brushedMetalBump,
      bumpScale: 0.006,
      envMapIntensity: 1.25,
    })
  );

  const haloGlowMat = reg.trackMaterial(
    new THREE.MeshStandardMaterial({
      color: 0xfff0d4,
      emissive: 0xffc876,
      emissiveIntensity: 1.15,
      roughness: 0.2,
    })
  );

  const windowGlassMat = reg.trackMaterial(
    new THREE.MeshPhysicalMaterial({
      color: 0xf4f9ff,
      transparent: true,
      opacity: 0.08,
      roughness: 0.04,
      metalness: 0.05,
      ior: 1.5,
      depthWrite: false,
      envMapIntensity: 1.2,
    })
  );

  // -------------------------------------------------------------------------
  // 1) HONED WARM-GREY FLOOR & BRIGHT PLASTER / WALNUT COFFERED CEILING
  // -------------------------------------------------------------------------
  addBox(group, reg, new THREE.BoxGeometry(15.0, 0.25, 24.4), floorMat, 1.2, -0.125, -1.1);
  // Outer bright warm-white architectural ceiling deck
  addBox(group, reg, new THREE.BoxGeometry(11.4, 0.26, 24.4), plasterCeilingMat, 1.09, 4.78, -1.1);

  // Recessed warm walnut-plank ceiling coffer tray centered above the Jabalpur masterplan!
  const walnutPlankTex = mats.walnutWood.clone();
  reg.trackMaterial(walnutPlankTex);
  addBox(group, reg, new THREE.BoxGeometry(6.8, 0.14, 15.6), plasterCeilingMat, 1.09, 4.54, -1.8);
  addBox(group, reg, new THREE.BoxGeometry(5.6, 0.08, 13.8), walnutPlankTex, 1.09, 4.49, -1.8);
  // Recessed glowing warm LED perimeter cove ring framing the walnut tray
  addBox(group, reg, new THREE.BoxGeometry(5.85, 0.04, 0.12), warmStripMat, 1.09, 4.45, 5.15);
  addBox(group, reg, new THREE.BoxGeometry(5.85, 0.04, 0.12), warmStripMat, 1.09, 4.45, -8.75);
  addBox(group, reg, new THREE.BoxGeometry(0.12, 0.04, 13.9), warmStripMat, -1.78, 4.45, -1.8);
  addBox(group, reg, new THREE.BoxGeometry(0.12, 0.04, 13.9), warmStripMat, 3.96, 4.45, -1.8);

  // Sleek linear recessed ceiling light tracks flanking the outer white ceiling soffits
  addBox(group, reg, new THREE.BoxGeometry(0.08, 0.03, 21.0), warmStripMat, -2.95, 4.64, -1.2);
  addBox(group, reg, new THREE.BoxGeometry(0.08, 0.03, 21.0), warmStripMat, 5.12, 4.64, -1.2);

  // Slim Champagne-Gold Circular Halo Ring Chandelier suspended straight from the walnut coffer
  addBox(group, reg, new THREE.CylinderGeometry(0.28, 0.32, 0.06, 24), champagneGoldMat, centerX, 4.44, modelZ);
  addBox(group, reg, new THREE.TorusGeometry(1.72, 0.036, 14, 72), haloGlowMat, centerX, 3.96, modelZ, Math.PI / 2, 0, 0);
  [0, Math.PI / 2, Math.PI, (3 * Math.PI) / 2].forEach((a) => {
    addBox(group, reg, new THREE.CylinderGeometry(0.008, 0.008, 0.5, 6), blackSteelMat, centerX + Math.cos(a) * 1.72, 4.21, modelZ + Math.sin(a) * 1.72);
  });

  // 14 Instanced Recessed Architectural Ceiling Downlights
  const dlCoords: Array<[number, number, number]> = [
    [-3.45, 4.64, 6.2], [-3.45, 4.64, 1.8], [-3.45, 4.64, -2.6], [-3.45, 4.64, -7.2],
    [5.65, 4.64, 6.2], [5.65, 4.64, 1.8], [5.65, 4.64, -2.6], [5.65, 4.64, -7.2],
    [-0.9, 4.45, 2.2], [-0.9, 4.45, -2.4], [-0.9, 4.45, -6.2],
    [3.08, 4.45, 2.2], [3.08, 4.45, -2.4], [3.08, 4.45, -6.2],
  ];
  const trimGeo = reg.trackGeometry(new THREE.CylinderGeometry(0.1, 0.085, 0.04, 16));
  const bulbGeo = reg.trackGeometry(new THREE.CylinderGeometry(0.062, 0.062, 0.02, 14));
  const trims = new THREE.InstancedMesh(trimGeo, downlightTrimMat, dlCoords.length);
  const bulbs = new THREE.InstancedMesh(bulbGeo, downlightEmitterMat, dlCoords.length);
  const dObj = new THREE.Object3D();
  dlCoords.forEach(([x, y, z], i) => {
    dObj.position.set(x, y, z); dObj.updateMatrix(); trims.setMatrixAt(i, dObj.matrix);
    dObj.position.set(x, y - 0.015, z); dObj.updateMatrix(); bulbs.setMatrixAt(i, dObj.matrix);
  });
  trims.instanceMatrix.needsUpdate = true;
  bulbs.instanceMatrix.needsUpdate = true;
  group.add(trims, bulbs);

  // -------------------------------------------------------------------------
  // 2) LEFT FLOOR-TO-CEILING CURTAIN-WALL GLASS FACADE + REAL 3D SUNLIT PARKLAND!
  // -------------------------------------------------------------------------
  addBox(group, reg, new THREE.BoxGeometry(0.32, 0.14, 24.4), blackSteelMat, -4.08, 0.07, -1.1);
  addBox(group, reg, new THREE.BoxGeometry(0.32, 0.24, 24.4), blackSteelMat, -4.08, 4.56, -1.1);
  addBox(group, reg, new THREE.PlaneGeometry(23.6, 4.4), windowGlassMat, -4.08, 2.34, -1.1, 0, Math.PI / 2, 0);

  // Vertical black-steel mullions & horizontal transoms framing golden park views
  for (let z = -11.4; z <= 9.8; z += 1.75) {
    addBox(group, reg, new THREE.BoxGeometry(0.14, 4.44, 0.09), blackSteelMat, -4.08, 2.34, z, 0, 0, 0, true);
  }
  addBox(group, reg, new THREE.BoxGeometry(0.1, 0.06, 23.6), blackSteelMat, -4.08, 3.32, -1.1);
  // Subtle warm bronze solid framing pier joining rear monolith wall cleanly
  addBox(group, reg, new THREE.BoxGeometry(0.45, 4.75, 1.45), mats.walnutWood, -4.02, 2.375, -11.8);

  // Sunlit Exterior Parkland Lawn, Stone Walkway, 3D Trees & Golden-Hour Sky Wall outside x = -4.2 .. -18
  const lawnMat = reg.trackMaterial(new THREE.MeshStandardMaterial({ color: 0x56773d, roughness: 0.94, metalness: 0 }));
  const pathMat = reg.trackMaterial(new THREE.MeshStandardMaterial({ color: 0xbcb3a4, roughness: 0.88 }));
  const barkMat = reg.trackMaterial(new THREE.MeshStandardMaterial({ color: 0x523f30, roughness: 0.92 }));
  const parkFoliageMat = reg.trackMaterial(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.82 }));
  addBox(group, reg, new THREE.BoxGeometry(16.0, 0.16, 28.0), lawnMat, -12.2, -0.1, -1.0);
  addBox(group, reg, new THREE.BoxGeometry(1.4, 0.08, 26.0), pathMat, -6.2, -0.02, -1.0);

  // Golden-hour sunlit sky panorama backdrop far outside the park trees
  const skyTex = createSunlitParkSkyTex(reg);
  addBox(
    group,
    reg,
    new THREE.PlaneGeometry(36.0, 14.0),
    reg.trackMaterial(new THREE.MeshBasicMaterial({ map: skyTex, fog: false })),
    -17.2,
    5.2,
    -1.0,
    0,
    Math.PI / 2,
    0
  );

  // 16 Real 3D Parkland Trees lining the sunlit lawn outside the glass windows (instanced trunks + canopies)
  const extTreeCoords: Array<[number, number, number, number]> = [
    [-7.6, 8.2, 5.2, 0x4b7c37], [-9.4, 5.4, 6.0, 0x61913e], [-8.0, 2.6, 5.4, 0x467234], [-10.8, 0.2, 6.6, 0x6c9c43],
    [-8.2, -2.2, 5.8, 0x4e8039], [-11.4, -4.8, 6.2, 0x5d8d3d], [-8.5, -7.4, 5.5, 0x477435], [-10.2, -10.2, 6.0, 0x689742],
    [-13.4, 6.8, 6.8, 0x52823a], [-13.8, 2.8, 7.2, 0x73a149], [-14.2, -1.6, 6.4, 0x4c7b38], [-13.6, -6.2, 6.9, 0x608f3e],
    [-6.9, -5.2, 2.2, 0x4a7836], [-6.8, 0.8, 2.0, 0x58863c], [-6.9, 6.2, 2.3, 0x477535], [-11.8, -8.5, 5.6, 0x77a44a],
  ];
  const extTrunkGeo = reg.trackGeometry(new THREE.CylinderGeometry(0.11, 0.19, 1, 8));
  const extCrownGeo = reg.trackGeometry(new THREE.DodecahedronGeometry(1, 1));
  const extTrunks = new THREE.InstancedMesh(extTrunkGeo, barkMat, extTreeCoords.length);
  const extCrowns = new THREE.InstancedMesh(extCrownGeo, parkFoliageMat, extTreeCoords.length);
  const tDummy = new THREE.Object3D();
  const cObj = new THREE.Color();
  extTreeCoords.forEach(([tx, tz, th, hex], i) => {
    const trunkH = Math.max(1.1, th * 0.48);
    tDummy.position.set(tx, trunkH * 0.5, tz); tDummy.rotation.set(0, 0, 0); tDummy.scale.set(1, trunkH, 1); tDummy.updateMatrix();
    extTrunks.setMatrixAt(i, tDummy.matrix);
    const cr = th > 3 ? 1.55 + (i % 3) * 0.3 : 0.72;
    tDummy.position.set(tx, trunkH + cr * 0.42, tz); tDummy.rotation.set(0, i * 0.8, 0); tDummy.scale.set(cr, cr * 0.82, cr); tDummy.updateMatrix();
    extCrowns.setMatrixAt(i, tDummy.matrix);
    cObj.setHex(hex);
    extCrowns.setColorAt(i, cObj);
  });
  extTrunks.instanceMatrix.needsUpdate = true;
  extCrowns.instanceMatrix.needsUpdate = true;
  if (extCrowns.instanceColor) extCrowns.instanceColor.needsUpdate = true;
  group.add(extTrunks, extCrowns);

  // -------------------------------------------------------------------------
  // 3) REAR CHARCOAL SLATE MONOLITH WALL + GLOWING INCREDOO HEADER + BHEDAGHAT SCREEN + NICHES
  // -------------------------------------------------------------------------
  addBox(group, reg, new THREE.BoxGeometry(8.05, 4.8, 0.42), slateWallMat, -0.25, 2.4, -12.45);
  addBox(group, reg, new THREE.BoxGeometry(2.8, 1.15, 0.42), slateWallMat, 4.95, 4.22, -12.45);
  // Mitered champagne-gold Rear Portal Archway into Stage 3 (x = 3.78..6.12, h = 3.66m)
  addBox(group, reg, new THREE.BoxGeometry(0.16, 3.72, 0.48), champagneGoldMat, 3.78, 1.86, -12.45);
  addBox(group, reg, new THREE.BoxGeometry(0.16, 3.72, 0.48), champagneGoldMat, 6.12, 1.86, -12.45);
  addBox(group, reg, new THREE.BoxGeometry(2.5, 0.16, 0.48), champagneGoldMat, 4.95, 3.66, -12.45);
  addBox(group, reg, new THREE.BoxGeometry(2.34, 0.04, 0.5), warmStripMat, 4.95, 3.58, -12.45);

  // Reception -> Jabalpur return corner wall & entry portal frame
  addBox(group, reg, new THREE.BoxGeometry(1.75, 4.85, 0.45), returnWallMat, 7.02, 2.4, 11.0);
  addBox(group, reg, new THREE.BoxGeometry(0.14, 4.65, 0.16), champagneGoldMat, 6.18, 2.35, 10.95);
  addBox(group, reg, new THREE.BoxGeometry(0.12, 4.65, 0.22), champagneGoldMat, 3.92, 2.35, 12.18);
  addBox(group, reg, new THREE.BoxGeometry(2.44, 0.12, 0.24), champagneGoldMat, 5.05, 4.52, 11.55);

  // Continuous refined bronze baseboards along rear & right walls
  addBox(group, reg, new THREE.BoxGeometry(0.05, 0.1, 24.0), champagneGoldMat, 6.19, 0.05, -1.1);
  addBox(group, reg, new THREE.BoxGeometry(7.9, 0.1, 0.05), champagneGoldMat, -0.25, 0.05, -12.22);

  // Centered Glowing INCREDOO Logo + Panoramic Bhedaghat Marble Rocks LED Feature Screen
  const logoTex = createBrandHeaderTex(reg);
  addBox(
    group,
    reg,
    new THREE.PlaneGeometry(3.2, 1.0),
    reg.trackMaterial(new THREE.MeshBasicMaterial({ map: logoTex, transparent: true, depthWrite: false })),
    -0.25,
    3.62,
    -12.18
  );
  addBox(group, reg, new THREE.BoxGeometry(4.36, 1.98, 0.08), blackSteelMat, -0.25, 2.08, -12.2);
  addBox(
    group,
    reg,
    new THREE.PlaneGeometry(4.2, 1.84),
    mats.createDisplayMaterial('/images/jabalpur-marble-rocks.jpg', 0.88),
    -0.25,
    2.08,
    -12.15
  );

  // Symmetrical Built-In Backlit Walnut & Brass Shelving Niches flanking the rear screen!
  addBuiltInDisplayNiche(group, reg, -3.16, -12.12, 1.24, mats, champagneGoldMat, warmStripMat);
  addBuiltInDisplayNiche(group, reg, 2.66, -12.12, 1.24, mats, champagneGoldMat, warmStripMat);

  // -------------------------------------------------------------------------
  // 4) RIGHT VERTICAL WALNUT FLUTED SLAT GALLERY WALL + BACKLIT FRAMED PROJECT PLATES
  // -------------------------------------------------------------------------
  addBox(group, reg, new THREE.BoxGeometry(0.36, 4.8, 24.4), mats.walnutWood, 6.4, 2.4, -1.1);
  // Crisp vertical fluted walnut battens instanced along the entire 21m right wall
  const slatCount = 86;
  const slatInst = new THREE.InstancedMesh(
    reg.trackGeometry(new THREE.BoxGeometry(0.06, 4.65, 0.08)),
    mats.walnutWood,
    slatCount
  );
  const sObj = new THREE.Object3D();
  for (let i = 0; i < slatCount; i++) {
    sObj.position.set(6.18, 2.32, -11.4 + i * 0.24);
    sObj.updateMatrix();
    slatInst.setMatrixAt(i, sObj.matrix);
  }
  slatInst.instanceMatrix.needsUpdate = true;
  group.add(slatInst);

  // 3 Curated Columns of Paired Backlit Champagne-Gold Framed Project Plates (upper + lower!)
  const bayZs = [4.6, 0.0, -4.6];
  const rightMeta: Array<{
    img: string;
    upperImg: string;
    title: string;
    sub: string;
    tags: Exclude<JabalpurFilterCategory, 'all'>[];
  }> = [
    { img: '/images/hero-tower.jpg', upperImg: '/images/jabalpur-marble-rocks.jpg', title: 'Napier Town · Studio HQ', sub: 'Verified HQ · Commercial & Office', tags: ['commercial', 'interiors', 'masterplan', 'heritage'] },
    { img: '/images/interior-living.jpg', upperImg: '/images/jabalpur-madan-mahal.jpg', title: 'Wright Town · Residences', sub: 'Verified Studio · Interiors & Villas', tags: ['residential', 'interiors', 'sustainable', 'heritage'] },
    { img: '/images/apartment-terrace.jpg', upperImg: '/images/resort-courtyard.jpg', title: 'Master Planning Concept', sub: 'Illustrative Urban Growth Corridor', tags: ['residential', 'infrastructure', 'masterplan', 'sustainable'] },
  ];

  const wallBayRecords: Array<{
    tags: Exclude<JabalpurFilterCategory, 'all'>[];
    screenMat: THREE.MeshStandardMaterial;
    baseEmissive: number;
  }> = [];
  const rightVideoScreenMats: THREE.MeshStandardMaterial[] = [];

  bayZs.forEach((bz, i) => {
    const mR = rightMeta[i];
    // Lower large backlit feature frame (wired to MP4 video loops once decoded)
    const lowerMat = mats.createDisplayMaterial(mR.img, 0.78);
    rightVideoScreenMats.push(lowerMat);
    wallBayRecords.push({ tags: mR.tags, screenMat: lowerMat, baseEmissive: 0.78 });
    addBox(group, reg, new THREE.BoxGeometry(0.08, 1.48, 2.38), champagneGoldMat, 6.13, 1.48, bz);
    addBox(group, reg, new THREE.BoxGeometry(0.05, 1.4, 2.3), warmStripMat, 6.15, 1.48, bz);
    addBox(group, reg, new THREE.PlaneGeometry(2.26, 1.36), lowerMat, 6.08, 1.48, bz, 0, -Math.PI / 2, 0);

    // Upper matching champagne-gold backlit heritage/architecture plate (two-tier gallery rhythm like photo!)
    const upperMat = mats.createDisplayMaterial(mR.upperImg, 0.72);
    wallBayRecords.push({ tags: mR.tags, screenMat: upperMat, baseEmissive: 0.72 });
    addBox(group, reg, new THREE.BoxGeometry(0.08, 1.36, 2.38), champagneGoldMat, 6.13, 3.12, bz);
    addBox(group, reg, new THREE.BoxGeometry(0.05, 1.28, 2.3), warmStripMat, 6.15, 3.12, bz);
    addBox(group, reg, new THREE.PlaneGeometry(2.26, 1.24), upperMat, 6.08, 3.12, bz, 0, -Math.PI / 2, 0);

    // Sleek minimal plaque beneath lower frame
    const pTex = createExhibitPlaqueTexture(reg, mR.title, mR.sub);
    addBox(
      group,
      reg,
      new THREE.PlaneGeometry(1.76, 0.42),
      reg.trackMaterial(new THREE.MeshStandardMaterial({ map: pTex, emissive: 0xffe8c2, emissiveMap: pTex, emissiveIntensity: 0.25, roughness: 0.6 })),
      6.1,
      0.48,
      bz,
      0,
      -Math.PI / 2,
      0
    );
  });

  const setWallFilter = (category: JabalpurFilterCategory) => {
    wallBayRecords.forEach((rec) => {
      const active = category === 'all' || rec.tags.includes(category);
      rec.screenMat.emissiveIntensity = active ? rec.baseEmissive : 0.16;
      rec.screenMat.color.setHex(active ? 0xffffff : 0x6b645c);
    });
  };

  // -------------------------------------------------------------------------
  // 5) CLIENT LOUNGE SEATING (REAR-LEFT IN SUNLIT CORNER — CLEAR OF EAST PORTAL!) & PLANTERS
  // -------------------------------------------------------------------------
  addStudioClientLounge(group, reg, -1.35, -8.85, mats, champagneGoldMat);

  addStudioPlanter(group, reg, -3.35, 2.8, 1.0);
  addStudioPlanter(group, reg, -3.35, -6.2, 1.05);
  addStudioPlanter(group, reg, 5.55, 7.2, 1.05);
  addStudioPlanter(group, reg, 5.55, -7.8, 0.95);

  // -------------------------------------------------------------------------
  // 6) DAYLIGHT-FLOODED GOLDEN-HOUR LIGHTING (SUN STREAMING THROUGH LEFT CURTAIN WALL!)
  // -------------------------------------------------------------------------
  const windowSunRect = new THREE.RectAreaLight(0xffe7c2, 4.4, 18.0, 4.2);
  windowSunRect.position.set(-3.75, 2.35, -0.8);
  windowSunRect.lookAt(3.5, 0.6, -1.2);
  group.add(windowSunRect);

  const skyBounceRect = new THREE.RectAreaLight(0xfff6ea, 2.4, 6.2, 15.0);
  skyBounceRect.position.set(centerX, 4.35, -1.5);
  skyBounceRect.lookAt(centerX, 0.0, -1.5);
  group.add(skyBounceRect);

  const rightWallGraze = new THREE.RectAreaLight(0xffe6c2, 1.85, 16.5, 2.6);
  rightWallGraze.position.set(2.8, 2.6, -0.5);
  rightWallGraze.lookAt(6.1, 2.2, -0.5);
  group.add(rightWallGraze);

  return { group, rightVideoScreenMats, setWallFilter };
}
