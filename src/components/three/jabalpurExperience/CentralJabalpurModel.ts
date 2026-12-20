import * as THREE from 'three';
import { ArchitecturalMaterials, ResourceRegistry } from '../materials';
import { JabalpurFilterCategory } from './data';

export interface CentralJabalpurModelResult {
  group: THREE.Group;
  turntable: THREE.Group;
  pickables: THREE.Object3D[];
  setHighlight: (selectedId: string | null, category: JabalpurFilterCategory) => void;
  getWorldFocus: (exhibitId: string, out: THREE.Vector3) => boolean;
}

interface SelectableEntry {
  id: string;
  tags: Exclude<JabalpurFilterCategory, 'all'>[];
  group: THREE.Group;
  focusAnchor: THREE.Object3D;
  materials: THREE.MeshStandardMaterial[];
  baseEmissive: number[];
  baseEmissiveHex: number[];
  ringRadius: number;
}

function addM(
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
  cast = true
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

/** High-resolution matte-black honed basalt stone pedestal texture with minimal champagne-gold branding. */
function createMatteBlackPedestalTexture(reg: ResourceRegistry): THREE.CanvasTexture {
  const w = 2048;
  const h = 384;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    // Honed matte black stone base
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0.0, '#1f1e1d');
    grad.addColorStop(0.5, '#151414');
    grad.addColorStop(1.0, '#0f0e0e');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Subtle mineral micro-speckle for authentic honed basalt texture
    for (let i = 0; i < 6500; i++) {
      const px = (i * 193) % w;
      const py = (i * 73) % h;
      const a = 0.015 + ((i * 37) % 10) * 0.0025;
      ctx.fillStyle = i % 3 === 0 ? `rgba(210,198,178,${a})` : `rgba(255,255,255,${a * 0.7})`;
      ctx.fillRect(px, py, (i % 2) + 1, 1);
    }

    // Subtle vertical masonry seam lines
    ctx.strokeStyle = 'rgba(255,255,255,0.035)';
    ctx.lineWidth = 2;
    for (let x = 0; x < w; x += 256) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }

    // Refined champagne-gold horizontal reveals
    ctx.fillStyle = '#d4af68';
    ctx.fillRect(0, 12, w, 3);
    ctx.fillRect(0, h - 16, w, 4);

    // Etched minimal gold skyline silhouette along sides/back
    ctx.strokeStyle = 'rgba(216, 178, 102, 0.28)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let x = 0; x <= w; x += 32) {
      const wave = Math.sin(x * 0.018) * 0.5 + 0.5;
      const bh = wave > 0.75 ? 74 : wave > 0.45 ? 46 : 24;
      ctx.moveTo(x, h - 34);
      ctx.lineTo(x, h - 34 - bh);
      ctx.lineTo(x + 24, h - 34 - bh);
      ctx.lineTo(x + 24, h - 34);
    }
    ctx.stroke();

    // Minimal glowing front brand typography matching reference showcase
    [w * 0.5, 0].forEach((cx) => {
      ctx.fillStyle = '#181715';
      ctx.fillRect(cx - 320, 48, 640, 212);

      ctx.textAlign = 'center';
      ctx.fillStyle = '#f8f0df';
      ctx.font = '600 72px "Manrope", "Helvetica Neue", sans-serif';
      ctx.fillText('INCREDOO', cx, 148);

      ctx.fillStyle = '#e5c17c';
      ctx.font = '500 24px "JetBrains Mono", "Manrope", sans-serif';
      ctx.fillText('JABALPUR MASTERPLAN', cx, 204);
    });
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.anisotropy = 8;
  return reg.trackTexture(tex);
}

/** Procedural high-resolution architectural facade textures (windows, mullions, spandrels, subtle warm interiors). */
function createFacadeTexture(
  reg: ResourceRegistry,
  baseHex: string,
  bandHex: string,
  windowLitHex: string,
  windowDarkHex: string,
  cols: number,
  rows: number
): THREE.CanvasTexture {
  const w = 512;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, w, h);

    // Subtle stone plaster noise
    for (let i = 0; i < 2400; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.025)' : 'rgba(0,0,0,0.03)';
      ctx.fillRect((i * 107) % w, (i * 53) % h, 2, 2);
    }

    const cw = w / cols;
    const rh = h / rows;
    for (let r = 0; r < rows; r++) {
      // Horizontal floor slab / stringcourse band
      ctx.fillStyle = bandHex;
      ctx.fillRect(0, r * rh, w, Math.max(4, rh * 0.16));

      for (let c = 0; c < cols; c++) {
        const seed = (r * 31 + c * 17) % 11;
        const lit = seed === 0 || seed === 3 || seed === 7;
        const wx = c * cw + cw * 0.14;
        const wy = r * rh + rh * 0.24;
        const ww = cw * 0.72;
        const wh = rh * 0.62;

        // Recessed window reveal shadow
        ctx.fillStyle = 'rgba(0,0,0,0.32)';
        ctx.fillRect(wx - 2, wy - 2, ww + 4, wh + 4);

        // Glass pane with realistic vertical sky/warm bounce gradient
        const g = ctx.createLinearGradient(wx, wy, wx, wy + wh);
        if (lit) {
          g.addColorStop(0, windowLitHex);
          g.addColorStop(1, '#c99352');
        } else {
          g.addColorStop(0, windowDarkHex);
          g.addColorStop(1, '#1b222a');
        }
        ctx.fillStyle = g;
        ctx.fillRect(wx, wy, ww, wh);

        // Fine dark bronze vertical mullion
        ctx.fillStyle = 'rgba(30,24,18,0.65)';
        ctx.fillRect(wx + ww * 0.5 - 1, wy, 2, wh);
      }
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 8;
  return reg.trackTexture(tex);
}

/** High-resolution 2048x2048 urban masterplan base map with connected road hierarchy, crosswalks, parking & geography. */
function createMasterplanTerrainTexture(reg: ResourceRegistry): THREE.CanvasTexture {
  const S = 2048;
  const cx = S / 2;
  const cy = S / 2;
  const pxPerM = S / (2 * 2.38);
  const tx = (x: number) => cx + x * pxPerM;
  const ty = (z: number) => cy + z * pxPerM;

  const canvas = document.createElement('canvas');
  canvas.width = S;
  canvas.height = S;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    // Rich honed stone-taupe urban substrate (architectural model base board, NOT black!)
    ctx.fillStyle = '#3d3730';
    ctx.fillRect(0, 0, S, S);

    // Subtle matte stone grain
    for (let i = 0; i < 9000; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,250,240,0.018)' : 'rgba(0,0,0,0.02)';
      ctx.fillRect((i * 227) % S, (i * 139) % S, 3, 2);
    }

    // Lush manicured parkland parcels
    const drawPark = (x: number, z: number, rx: number, rz: number, rot = 0, color = '#2f4b32') => {
      ctx.save();
      ctx.translate(tx(x), ty(z));
      ctx.rotate(rot);
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.ellipse(0, 0, rx * pxPerM, rz * pxPerM, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    };
    drawPark(0.76, 0.24, 0.44, 0.34, 0.1, '#315236'); // Central Civic Park
    drawPark(1.18, -0.38, 0.56, 0.44, -0.15, '#2b452f'); // Civil Lines Bungalow Greens
    drawPark(0.84, 1.08, 0.68, 0.46, -0.05, '#2d4930'); // Garden Courtyard Villas Precinct
    drawPark(-0.88, -0.58, 0.62, 0.48, 0.25, '#30442d'); // Madan Mahal Forested Hill
    drawPark(0.58, -1.18, 0.72, 0.42, 0.08, '#2b422d'); // Residential High-Rise Parkland

    // Elevation contour rings for Madan Mahal granite ridge
    ctx.strokeStyle = 'rgba(222, 198, 160, 0.16)';
    ctx.lineWidth = 3;
    for (let i = 1; i <= 6; i++) {
      ctx.beginPath();
      ctx.ellipse(tx(-0.88), ty(-0.58), i * 0.1 * pxPerM, i * 0.075 * pxPerM, 0.25, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Distinct recessed Geographic Inset substrate for Bhedaghat (~20 km WSW)
    ctx.save();
    ctx.beginPath();
    ctx.arc(tx(-1.26), ty(0.56), 0.78 * pxPerM, 0, Math.PI * 2);
    ctx.fillStyle = '#2c2b27';
    ctx.fill();
    ctx.strokeStyle = '#d4af68';
    ctx.lineWidth = 10;
    ctx.stroke();
    ctx.restore();

    // Inset Narmada gorge water channel inside Bhedaghat inset
    ctx.save();
    ctx.beginPath();
    ctx.arc(tx(-1.26), ty(0.56), 0.76 * pxPerM, 0, Math.PI * 2);
    ctx.clip();
    ctx.strokeStyle = '#184b6a';
    ctx.lineWidth = 0.42 * pxPerM;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(tx(-2.1), ty(0.95));
    ctx.bezierCurveTo(tx(-1.55), ty(0.72), tx(-1.05), ty(1.06), tx(-0.52), ty(0.72));
    ctx.stroke();
    ctx.strokeStyle = '#337ba1';
    ctx.lineWidth = 0.24 * pxPerM;
    ctx.stroke();
    ctx.restore();

    // Southern urban water canal under the multi-arch bridge
    ctx.strokeStyle = '#7c6e5b';
    ctx.lineWidth = 0.34 * pxPerM;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(tx(0.95), ty(0.52));
    ctx.bezierCurveTo(tx(1.38), ty(0.32), tx(1.72), ty(0.56), tx(2.35), ty(0.46));
    ctx.stroke();
    ctx.strokeStyle = '#1f5a7f';
    ctx.lineWidth = 0.24 * pxPerM;
    ctx.stroke();

    // Helper for drawing crisp paved sidewalks + asphalt roadway + lane markings
    const drawRoad = (
      pts: Array<[number, number]>,
      widthM: number,
      hasMedian = false,
      dashed = true
    ) => {
      // Raised sandstone footpath border
      ctx.strokeStyle = '#8b8071';
      ctx.lineWidth = (widthM + 0.055) * pxPerM;
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      ctx.beginPath();
      pts.forEach(([x, z], i) => (i === 0 ? ctx.moveTo(tx(x), ty(z)) : ctx.lineTo(tx(x), ty(z))));
      ctx.stroke();

      // Asphalt carriageway
      ctx.strokeStyle = '#404246';
      ctx.lineWidth = widthM * pxPerM;
      ctx.stroke();

      // Crisp lane markings
      if (hasMedian) {
        ctx.strokeStyle = '#335337';
        ctx.lineWidth = 0.016 * pxPerM;
        ctx.stroke();
      }
      if (dashed) {
        ctx.strokeStyle = 'rgba(242, 224, 184, 0.72)';
        ctx.lineWidth = 3.5;
        ctx.setLineDash([18, 18]);
        ctx.stroke();
        ctx.setLineDash([]);
      }
    };

    // 1. Primary East-West Arterial Boulevard
    drawRoad(
      [
        [-0.42, 0.0],
        [0.48, -0.02],
        [1.44, 0.02],
        [2.28, -0.06],
      ],
      0.16,
      true,
      true
    );
    // 2. North-South Civic Spine (through Napier Town & Wright Town)
    drawRoad(
      [
        [0.48, -1.78],
        [0.48, -0.02],
        [0.42, 0.72],
        [0.14, 1.56],
      ],
      0.135,
      false,
      true
    );
    // 3. West Collector linking Madan Mahal Approach -> Wright Town
    drawRoad(
      [
        [-0.42, -1.35],
        [-0.42, 0.0],
        [-0.42, 1.25],
      ],
      0.11,
      false,
      true
    );
    // 4. East Civil Lines & Multi-Arch Bridge Arterial
    drawRoad(
      [
        [1.44, -1.32],
        [1.44, 0.02],
        [1.46, 0.42],
        [1.48, 1.48],
      ],
      0.125,
      false,
      true
    );
    // 5. Residential Loop Serving South-East Garden Villas
    drawRoad(
      [
        [0.42, 0.78],
        [1.18, 0.80],
        [1.36, 1.28],
        [0.26, 1.32],
      ],
      0.085,
      false,
      false
    );
    // 6. North High-Rise Ring Collector
    drawRoad(
      [
        [-0.42, -0.82],
        [0.48, -0.84],
        [1.44, -0.80],
      ],
      0.095,
      false,
      false
    );

    // Parking bay markings at Wright Town Commercial Plaza
    ctx.strokeStyle = 'rgba(240,235,220,0.45)';
    ctx.lineWidth = 2.5;
    for (let k = 0; k < 7; k++) {
      const px = tx(-0.32 + k * 0.055);
      const py = ty(0.14);
      ctx.strokeRect(px, py, 0.042 * pxPerM, 0.068 * pxPerM);
    }

    // Zebra Crosswalks at Roundabout Approaches
    const drawCrosswalk = (x: number, z: number, horiz: boolean) => {
      ctx.fillStyle = 'rgba(245, 240, 228, 0.78)';
      for (let i = -3; i <= 3; i++) {
        if (horiz) ctx.fillRect(tx(x) - 10, ty(z) + i * 8 - 2, 20, 4);
        else ctx.fillRect(tx(x) + i * 8 - 2, ty(z) - 10, 4, 20);
      }
    };
    drawCrosswalk(0.24, -0.02, true);
    drawCrosswalk(0.72, -0.01, true);
    drawCrosswalk(0.48, -0.26, false);
    drawCrosswalk(0.46, 0.24, false);
    drawCrosswalk(1.44, -0.20, false);

    // Roundabout Paved Aprons
    [
      [-0.42, 0.0, 0.16],
      [0.48, -0.02, 0.18],
      [1.44, 0.02, 0.15],
    ].forEach(([rx, rz, r]) => {
      ctx.beginPath();
      ctx.arc(tx(rx), ty(rz), r * pxPerM, 0, Math.PI * 2);
      ctx.fillStyle = '#404246';
      ctx.fill();
      ctx.lineWidth = 6;
      ctx.strokeStyle = '#998e7c';
      ctx.stroke();
    });

    // Subtle North Compass Arrow & Inset Label etched right onto model board
    ctx.save();
    ctx.translate(tx(1.88), ty(-1.12));
    ctx.strokeStyle = 'rgba(220, 184, 108, 0.75)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, 52, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#e5be70';
    ctx.beginPath();
    ctx.moveTo(0, -40);
    ctx.lineTo(12, 10);
    ctx.lineTo(0, 2);
    ctx.lineTo(-12, 10);
    ctx.closePath();
    ctx.fill();
    ctx.font = '700 22px "JetBrains Mono", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('N', 0, -60);
    ctx.restore();

    ctx.save();
    ctx.fillStyle = 'rgba(232, 198, 132, 0.85)';
    ctx.font = '600 22px "JetBrains Mono", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('BHEDAGHAT INSET · ~20 KM WSW', tx(-1.26), ty(1.42));
    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return reg.trackTexture(tex);
}

/** Articulated multi-storey architectural tower with podium, facade texture, projecting balconies & roof pergola. */
function buildArticulatedTower(
  parent: THREE.Group,
  reg: ResourceRegistry,
  x: number,
  z: number,
  w: number,
  h: number,
  d: number,
  floors: number,
  rotY: number,
  facadeMat: THREE.MeshStandardMaterial,
  slabMat: THREE.MeshStandardMaterial,
  bronzeMat: THREE.MeshStandardMaterial,
  glassRailMat: THREE.MeshStandardMaterial,
  podiumMat: THREE.MeshStandardMaterial,
  withBalconies = true
) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = rotY;
  parent.add(g);

  // Podium base & entry canopy
  const podiumH = Math.min(0.065, h * 0.22);
  addM(g, reg, new THREE.BoxGeometry(w * 1.16, podiumH, d * 1.16), podiumMat, 0, podiumH * 0.5, 0);
  addM(g, reg, new THREE.BoxGeometry(w * 0.52, 0.012, 0.075), bronzeMat, 0, podiumH * 0.72, d * 0.62);

  // Main textured architectural shaft
  const shaftH = h - podiumH;
  addM(g, reg, new THREE.BoxGeometry(w, shaftH, d), facadeMat, 0, podiumH + shaftH * 0.5, 0);

  // Projecting horizontal floor balcony slabs + glass rails every level
  if (withBalconies) {
    const step = shaftH / floors;
    for (let f = 1; f <= floors; f++) {
      const fy = podiumH + f * step;
      const offset = f % 2 === 0 ? 0.018 : 0.008;
      addM(g, reg, new THREE.BoxGeometry(w + offset * 2, 0.01, d + offset * 2), slabMat, 0, fy, 0);
      if (f < floors) {
        addM(g, reg, new THREE.BoxGeometry(w + offset * 2.02, 0.014, 0.006), glassRailMat, 0, fy + 0.012, d * 0.5 + offset, 0, 0, 0, false);
        addM(g, reg, new THREE.BoxGeometry(w + offset * 2.02, 0.014, 0.006), glassRailMat, 0, fy + 0.012, -d * 0.5 - offset, 0, 0, 0, false);
      }
    }
  }

  // Vertical champagne-bronze architectural fin louvers
  [-w * 0.36, w * 0.36].forEach((fx) => {
    addM(g, reg, new THREE.BoxGeometry(0.012, shaftH, d + 0.018), bronzeMat, fx, podiumH + shaftH * 0.5, 0);
  });

  // Roof parapet, penthouse core & timber/bronze pergola crown
  addM(g, reg, new THREE.BoxGeometry(w * 1.04, 0.016, d * 1.04), slabMat, 0, h + 0.008, 0);
  addM(g, reg, new THREE.BoxGeometry(w * 0.54, 0.044, d * 0.48), podiumMat, -w * 0.1, h + 0.036, -d * 0.08);
  addM(g, reg, new THREE.BoxGeometry(w * 0.56, 0.008, d * 0.5), bronzeMat, -w * 0.1, h + 0.06, -d * 0.08);
  // Subtle roof garden turf patch
  addM(g, reg, new THREE.BoxGeometry(w * 0.34, 0.008, d * 0.34), reg.trackMaterial(new THREE.MeshStandardMaterial({ color: 0x3b633c, roughness: 0.9 })), w * 0.22, h + 0.018, d * 0.18, 0, 0, 0, false);
}

/** Articulated modern luxury courtyard villa with compound wall, pool, glass facade & cantilevered roof slab. */
function buildCourtyardVilla(
  parent: THREE.Group,
  reg: ResourceRegistry,
  x: number,
  z: number,
  scale: number,
  rotY: number,
  stoneMat: THREE.MeshStandardMaterial,
  woodMat: THREE.MeshStandardMaterial,
  glassMat: THREE.MeshStandardMaterial,
  bronzeMat: THREE.MeshStandardMaterial,
  poolMat: THREE.MeshStandardMaterial
) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = rotY;
  g.scale.setScalar(scale);
  parent.add(g);

  // Landscaped plot plinth + low compound wall
  addM(g, reg, new THREE.BoxGeometry(0.28, 0.012, 0.24), stoneMat, 0, 0.006, 0);
  addM(g, reg, new THREE.BoxGeometry(0.28, 0.022, 0.008), stoneMat, 0, 0.017, 0.116);
  addM(g, reg, new THREE.BoxGeometry(0.008, 0.022, 0.24), stoneMat, -0.136, 0.017, 0);

  // Ground floor L-shaped living mass + glass glazing + timber louver screen
  addM(g, reg, new THREE.BoxGeometry(0.16, 0.056, 0.1), stoneMat, -0.04, 0.04, -0.04);
  addM(g, reg, new THREE.BoxGeometry(0.08, 0.052, 0.08), glassMat, 0.06, 0.038, -0.03);
  addM(g, reg, new THREE.BoxGeometry(0.19, 0.012, 0.13), woodMat, -0.02, 0.072, -0.04);

  // Upper cantilevered bedroom suite + terrace rail
  addM(g, reg, new THREE.BoxGeometry(0.12, 0.048, 0.09), stoneMat, -0.05, 0.102, -0.05);
  addM(g, reg, new THREE.BoxGeometry(0.06, 0.044, 0.075), glassMat, 0.03, 0.1, -0.05);
  addM(g, reg, new THREE.BoxGeometry(0.18, 0.011, 0.125), bronzeMat, -0.02, 0.13, -0.045);

  // Private turquoise lap pool in front courtyard
  addM(g, reg, new THREE.BoxGeometry(0.1, 0.008, 0.046), poolMat, 0.045, 0.013, 0.065, 0, 0, 0, false);
}

export function buildCentralJabalpurModel(
  mats: ArchitecturalMaterials,
  reg: ResourceRegistry,
  centerX: number,
  centerZ: number
): CentralJabalpurModelResult {
  const group = new THREE.Group();
  group.position.set(centerX, 0, centerZ);

  const drumR = 2.45;
  const drumH = 0.88;

  // Pedestal & Enclosure Materials
  const pedestalTex = createMatteBlackPedestalTexture(reg);
  const pedestalSideMat = reg.trackMaterial(
    new THREE.MeshStandardMaterial({
      map: pedestalTex,
      roughness: 0.62, // Honed matte black stone (no greasy plastic gloss!)
      metalness: 0.18,
      envMapIntensity: 0.65,
    })
  );
  const matteStoneCapMat = reg.trackMaterial(
    new THREE.MeshStandardMaterial({
      color: 0x1a1918,
      roughness: 0.58,
      metalness: 0.16,
      envMapIntensity: 0.6,
    })
  );
  const goldTrimMat = reg.trackMaterial(
    new THREE.MeshStandardMaterial({
      color: 0xd6b16a,
      roughness: 0.28,
      metalness: 0.9,
      envMapIntensity: 1.25,
    })
  );
  const warmLedMat = reg.trackMaterial(
    new THREE.MeshStandardMaterial({
      color: 0xffecd2,
      emissive: 0xffc67d,
      emissiveIntensity: 0.85,
      roughness: 0.22,
    })
  );
  const crystalGlassMat = reg.trackMaterial(
    new THREE.MeshPhysicalMaterial({
      color: 0xf4f9ff,
      transparent: true,
      opacity: 0.08, // Ultra-clear low-iron museum glass — never obscures the miniature city!
      roughness: 0.025,
      metalness: 0.06,
      clearcoat: 1.0,
      clearcoatRoughness: 0.03,
      ior: 1.5,
      side: THREE.DoubleSide,
      depthWrite: false,
      envMapIntensity: 1.35,
    })
  );

  // Facade PBR Textures (4 distinct architectural palettes — zero plain white boxes!)
  const residentialTex = createFacadeTexture(reg, '#dfd3c1', '#c7b8a2', '#ffe0ab', '#3a4652', 6, 8);
  const commercialTex = createFacadeTexture(reg, '#4f5a64', '#9c8669', '#ffd796', '#21303f', 8, 10);
  const travertineStudioTex = createFacadeTexture(reg, '#e3d8c7', '#b99f7c', '#ffe2b0', '#313a43', 5, 4);
  const institutionalTex = createFacadeTexture(reg, '#d8c3ab', '#b39579', '#ffe0ad', '#383029', 7, 3);

  const makeMat = (opts: THREE.MeshStandardMaterialParameters) =>
    reg.trackMaterial(new THREE.MeshStandardMaterial(opts));

  const resFacadeMat = makeMat({ map: residentialTex, roughness: 0.66, metalness: 0.06, emissive: 0xffe4bc, emissiveMap: residentialTex, emissiveIntensity: 0.1 });
  const comFacadeMat = makeMat({ map: commercialTex, roughness: 0.28, metalness: 0.56, emissive: 0xffd190, emissiveMap: commercialTex, emissiveIntensity: 0.18, envMapIntensity: 1.25 });
  const studioFacadeMat = makeMat({ map: travertineStudioTex, roughness: 0.52, metalness: 0.12, emissive: 0xffe2b5, emissiveMap: travertineStudioTex, emissiveIntensity: 0.14 });
  const instFacadeMat = makeMat({ map: institutionalTex, roughness: 0.72, metalness: 0.04, emissive: 0xffdfb0, emissiveMap: institutionalTex, emissiveIntensity: 0.08 });

  const travertineSlabMat = makeMat({ color: 0xe6dccd, roughness: 0.62, metalness: 0.04 });
  const warmPodiumMat = makeMat({ color: 0x877664, roughness: 0.74, metalness: 0.06 });
  const terracottaRoofMat = makeMat({ color: 0xa45d43, roughness: 0.82, metalness: 0.02 });
  const glassRailMat = makeMat({ color: 0xaed2e8, transparent: true, opacity: 0.45, roughness: 0.12, metalness: 0.4 });
  const villaGlassMat = makeMat({ color: 0x627c91, roughness: 0.14, metalness: 0.65, emissive: 0xffd08c, emissiveIntensity: 0.24 });
  const waterPoolMat = makeMat({ color: 0x2f87ad, roughness: 0.08, metalness: 0.35, envMapIntensity: 1.5 });
  const narmadaMat = makeMat({ color: 0x1d5b7f, roughness: 0.09, metalness: 0.38, envMapIntensity: 1.55 });
  const marbleCliffMat = makeMat({ color: 0xf0e9df, roughness: 0.56, metalness: 0.03 });
  const marbleVeinedMat = makeMat({ color: 0xd9cfc0, roughness: 0.68, metalness: 0.02 });
  const foamMat = makeMat({ color: 0xf5faff, emissive: 0xd0e7f7, emissiveIntensity: 0.26, transparent: true, opacity: 0.82, roughness: 0.42 });
  const fortStoneMat = makeMat({ color: 0xc29e7d, roughness: 0.84, metalness: 0.02 });
  const boulderMat = makeMat({ color: 0x6b6156, roughness: 0.92, metalness: 0.02 });
  const bronzeMat = makeMat({ color: 0xc9a562, roughness: 0.3, metalness: 0.86, envMapIntensity: 1.15 });
  const woodMat = mats.walnutWood.clone();
  reg.trackMaterial(woodMat);

  // =========================================================================
  // 1) PREMIUM MATTE BLACK STONE PEDESTAL + INTEGRATED LED COVE
  // =========================================================================
  // Recessed plinth foot + warm floating indirect LED floor glow
  addM(group, reg, new THREE.CylinderGeometry(drumR + 0.14, drumR + 0.18, 0.075, 72), matteStoneCapMat, 0, 0.0375, 0);
  addM(group, reg, new THREE.TorusGeometry(drumR + 0.11, 0.014, 10, 72), warmLedMat, 0, 0.078, 0, Math.PI / 2, 0, 0, false);

  const drum = addM(
    group,
    reg,
    new THREE.CylinderGeometry(drumR, drumR + 0.035, drumH - 0.08, 72, 1, true),
    pedestalSideMat,
    0,
    0.08 + (drumH - 0.08) / 2,
    0
  );
  drum.rotation.y = Math.PI; // Minimal "INCREDOO · Jabalpur" plate faces +Z visitor

  // Top honed matte-black collar + brushed champagne-gold bevel rim + recessed vitrine LED cove
  addM(group, reg, new THREE.CylinderGeometry(drumR + 0.035, drumR + 0.04, 0.045, 72), matteStoneCapMat, 0, drumH + 0.022, 0);
  addM(group, reg, new THREE.TorusGeometry(drumR + 0.038, 0.012, 10, 72), goldTrimMat, 0, drumH + 0.045, 0, Math.PI / 2, 0, 0);
  addM(group, reg, new THREE.TorusGeometry(drumR - 0.08, 0.012, 8, 72), warmLedMat, 0, drumH + 0.048, 0, Math.PI / 2, 0, 0, false);

  // Freestanding matte-black & brushed-gold angled interactive touch kiosk right front-right of pedestal
  const kioskTex = (() => {
    const c = document.createElement('canvas');
    c.width = 1024; c.height = 1280;
    const ctx = c.getContext('2d');
    if (ctx) {
      ctx.fillStyle = '#161514'; ctx.fillRect(0, 0, 1024, 1280);
      ctx.fillStyle = '#22201d'; ctx.fillRect(56, 56, 912, 420);
      ctx.fillStyle = '#e5be70'; ctx.font = '600 44px "JetBrains Mono", monospace';
      ctx.fillText('JABALPUR MASTERPLAN', 96, 184);
      ctx.fillStyle = '#fbf6ee'; ctx.font = '500 36px "Manrope", sans-serif';
      ctx.fillText('Bhedaghat Inset · ~20 km WSW', 96, 264);
      ctx.fillText('Tap any building to inspect', 96, 336);
      ['Heritage', 'Residential', 'Commercial', 'Infrastructure'].forEach((label, idx) => {
        const y = 560 + idx * 156;
        ctx.fillStyle = '#24211e'; ctx.fillRect(68, y, 888, 116);
        ctx.strokeStyle = 'rgba(217,179,107,0.62)'; ctx.lineWidth = 4; ctx.strokeRect(68, y, 888, 116);
        ctx.fillStyle = '#f8f0e2'; ctx.font = '600 52px "Manrope", sans-serif';
        ctx.fillText(`•  ${label}`, 128, y + 76);
      });
    }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    t.generateMipmaps = false;
    t.minFilter = THREE.LinearFilter;
    t.magFilter = THREE.LinearFilter;
    return reg.trackTexture(t);
  })();
  const kiosk = new THREE.Group();
  kiosk.position.set(1.22, 0, 2.48);
  kiosk.rotation.y = -0.34;
  group.add(kiosk);
  addM(kiosk, reg, new THREE.BoxGeometry(0.58, 0.96, 0.24), matteStoneCapMat, 0, 0.48, 0);
  addM(kiosk, reg, new THREE.BoxGeometry(0.6, 0.04, 0.26), goldTrimMat, 0, 0.02, 0);
  addM(kiosk, reg, new THREE.BoxGeometry(0.025, 0.96, 0.25), goldTrimMat, 0.295, 0.48, 0);
  // Slanted upper touchscreen housing
  addM(kiosk, reg, new THREE.BoxGeometry(0.58, 0.06, 0.48), matteStoneCapMat, 0, 1.02, 0.04, 0.62, 0, 0);
  addM(kiosk, reg, new THREE.BoxGeometry(0.59, 0.015, 0.49), goldTrimMat, 0, 1.01, 0.04, 0.62, 0, 0);
  addM(
    kiosk,
    reg,
    new THREE.PlaneGeometry(0.5, 0.4),
    reg.trackMaterial(new THREE.MeshStandardMaterial({ map: kioskTex, emissive: 0xffe4b5, emissiveMap: kioskTex, emissiveIntensity: 0.55, roughness: 0.28 })),
    0,
    1.055,
    0.06,
    -Math.PI / 2 + 0.62,
    0,
    0,
    false
  );

  // =========================================================================
  // 2) FRAMELESS LOW-IRON CRYSTAL GLASS RIM (SLEEK EXHIBITION HEIGHT — NO BULKY BARS!)
  // =========================================================================
  const glassR = drumR - 0.06;
  const glassH = 0.54;
  addM(group, reg, new THREE.CylinderGeometry(glassR, glassR, glassH, 72, 1, true), crystalGlassMat, 0, drumH + 0.048 + glassH / 2, 0, 0, 0, 0, false);
  addM(group, reg, new THREE.TorusGeometry(glassR, 0.006, 8, 72), goldTrimMat, 0, drumH + 0.048 + glassH, 0, Math.PI / 2, 0, 0, false);

  // =========================================================================
  // 3) TURNTABLE & 2048px MASTERPLAN TERRAIN / ROAD NETWORK
  // =========================================================================
  const turntable = new THREE.Group();
  turntable.position.set(0, drumH + 0.048, 0);
  group.add(turntable);

  const mapTex = createMasterplanTerrainTexture(reg);
  const mapMat = makeMat({ map: mapTex, roughness: 0.78, metalness: 0.05 });
  addM(turntable, reg, new THREE.CircleGeometry(drumR - 0.09, 72), mapMat, 0, 0.002, 0, -Math.PI / 2, 0, 0, false);

  // Subtle Selection Highlight Ring (moves smoothly under the active clicked district/building!)
  const selectRingMat = makeMat({
    color: 0xffd78c,
    emissive: 0xffbe5c,
    emissiveIntensity: 1.4,
    roughness: 0.25,
    transparent: true,
    opacity: 0.9,
  });
  const selectRing = addM(turntable, reg, new THREE.TorusGeometry(0.36, 0.014, 10, 48), selectRingMat, 0, 0.022, 0, Math.PI / 2, 0, 0, false);
  selectRing.visible = false;

  // Registry of clickable, highlightable zones
  const selectables: SelectableEntry[] = [];
  const pickables: THREE.Object3D[] = [];

  const createZone = (
    id: string,
    tags: Exclude<JabalpurFilterCategory, 'all'>[],
    focusLocal: [number, number, number],
    ringRadius: number
  ): THREE.Group => {
    const zg = new THREE.Group();
    const anchor = new THREE.Object3D();
    anchor.position.set(focusLocal[0], focusLocal[1], focusLocal[2]);
    zg.add(anchor);
    zg.userData.jabalpurExhibitId = id;
    zg.userData.jabalpurTags = tags;
    turntable.add(zg);
    // Track registered later after children are added
    zg.userData._pendingEntry = { id, tags, group: zg, focusAnchor: anchor, ringRadius };
    return zg;
  };

  // =========================================================================
  // 4) BHEDAGHAT INSET (~20 KM WSW) — MARBLE ROCKS, DHUANDHAR & CHAUSATH YOGINI
  // =========================================================================
  // Physical brushed-bronze divider collar visually separating Bhedaghat inset from Jabalpur urban core
  addM(turntable, reg, new THREE.TorusGeometry(0.78, 0.016, 10, 64), goldTrimMat, -1.26, 0.014, 0.56, Math.PI / 2, 0, 0);

  const bhedaghatZone = createZone('bhedaghat-inset', ['heritage', 'sustainable'], [-1.25, 0.22, 0.92], 0.54);
  // Sculpted river channel + viewing ghat steps + miniature wooden boat
  const insetRiverPts = [
    new THREE.Vector3(-1.82, 0.01, 0.9),
    new THREE.Vector3(-1.42, 0.01, 0.78),
    new THREE.Vector3(-1.05, 0.01, 0.98),
    new THREE.Vector3(-0.7, 0.01, 0.78),
  ];
  const insetCurve = new THREE.CatmullRomCurve3(insetRiverPts);
  for (let i = 0; i < 16; i++) {
    const p = insetCurve.getPoint(i / 15);
    addM(bhedaghatZone, reg, new THREE.BoxGeometry(0.18, 0.018, 0.24), narmadaMat, p.x, 0.01, p.z, 0, -0.3 + i * 0.08, 0, false);
  }
  // Multi-layered veined ivory Marble Rocks canyon strata
  [
    [-1.48, 1.08, 0.16, 0.26, 0.14, 0.4, true],
    [-1.24, 1.12, 0.18, 0.34, 0.16, 1.1, false],
    [-0.98, 1.1, 0.17, 0.28, 0.14, 0.2, true],
    [-1.36, 0.66, 0.17, 0.32, 0.14, 0.9, false],
    [-1.1, 0.62, 0.18, 0.26, 0.15, 0.3, true],
    [-0.86, 0.66, 0.14, 0.22, 0.12, 1.2, false],
  ].forEach(([cx, cz, sx, sy, sz, rot, alt]) => {
    const m = addM(bhedaghatZone, reg, new THREE.DodecahedronGeometry(1, 0), alt ? marbleCliffMat : marbleVeinedMat, cx as number, (sy as number) * 0.42, cz as number, 0.06, rot as number, 0.03);
    m.scale.set(sx as number, (sy as number) * 0.75, sz as number);
    addM(bhedaghatZone, reg, new THREE.BoxGeometry((sx as number) * 0.85, (sy as number) * 0.56, (sz as number) * 0.82), marbleCliffMat, cx as number, (sy as number) * 0.5, cz as number, 0, (rot as number) * 0.4, 0);
  });
  // Dhuandhar cascade + translucent mist plumes + miniature rowing boat
  addM(bhedaghatZone, reg, new THREE.BoxGeometry(0.14, 0.14, 0.16), foamMat, -1.62, 0.075, 0.86, 0, 0.22, -0.35, false);
  addM(bhedaghatZone, reg, new THREE.CylinderGeometry(0.12, 0.18, 0.04, 16), foamMat, -1.48, 0.025, 0.86, 0, 0, 0, false);
  addM(bhedaghatZone, reg, new THREE.BoxGeometry(0.085, 0.018, 0.026), woodMat, -1.04, 0.026, 0.94, 0, 0.35, 0);

  // Chausath Yogini Circular Colonnade (grouped inside Bhedaghat ridge inset edge)
  const yoginiZone = createZone('chausath-yogini', ['heritage'], [-1.32, 0.24, 0.14], 0.34);
  const yX = -1.32, yZ = 0.14;
  addM(yoginiZone, reg, new THREE.CylinderGeometry(0.28, 0.33, 0.08, 32), boulderMat, yX, 0.04, yZ);
  addM(yoginiZone, reg, new THREE.CylinderGeometry(0.24, 0.27, 0.024, 32), fortStoneMat, yX, 0.092, yZ);
  const yogCols = new THREE.InstancedMesh(reg.trackGeometry(new THREE.CylinderGeometry(0.009, 0.011, 0.085, 8)), fortStoneMat, 24);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    dummy.position.set(yX + Math.cos(a) * 0.2, 0.145, yZ + Math.sin(a) * 0.2);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.setScalar(1);
    dummy.updateMatrix();
    yogCols.setMatrixAt(i, dummy.matrix);
  }
  yogCols.instanceMatrix.needsUpdate = true;
  yoginiZone.add(yogCols);
  addM(yoginiZone, reg, new THREE.TorusGeometry(0.2, 0.017, 8, 36), fortStoneMat, yX, 0.19, yZ, Math.PI / 2, 0, 0);
  addM(yoginiZone, reg, new THREE.CylinderGeometry(0.048, 0.058, 0.1, 10), travertineSlabMat, yX, 0.15, yZ);
  addM(yoginiZone, reg, new THREE.ConeGeometry(0.052, 0.072, 10), fortStoneMat, yX, 0.235, yZ);

  // =========================================================================
  // 5) MADAN MAHAL FORT (SW GRANITE RIDGE — TRUE RELATIVE POSITION)
  // =========================================================================
  const fortZone = createZone('madan-mahal', ['heritage', 'sustainable'], [-0.88, 0.34, -0.58], 0.42);
  const fx = -0.88, fz = -0.58;
  [
    [0, 0.12, 0, 0.48, 0.24, 0.4, 0.1],
    [-0.22, 0.16, 0.12, 0.26, 0.2, 0.22, 0.7],
    [0.2, 0.15, -0.1, 0.24, 0.18, 0.22, 1.3],
    [-0.08, 0.2, -0.14, 0.2, 0.16, 0.18, 2.0],
  ].forEach(([bx, by, bz, sx, sy, sz, rot]) => {
    const rock = addM(fortZone, reg, new THREE.DodecahedronGeometry(1, 0), boulderMat, fx + bx, by, fz + bz, 0, rot, 0);
    rock.scale.set(sx, sy, sz);
  });
  // Perimeter Gond rampart, arched keep, twin domed bastions & stair
  addM(fortZone, reg, new THREE.BoxGeometry(0.46, 0.095, 0.3), fortStoneMat, fx, 0.29, fz);
  addM(fortZone, reg, new THREE.BoxGeometry(0.4, 0.12, 0.24), instFacadeMat, fx, 0.37, fz);
  addM(fortZone, reg, new THREE.BoxGeometry(0.16, 0.2, 0.15), fortStoneMat, fx - 0.1, 0.44, fz - 0.03);
  addM(fortZone, reg, new THREE.SphereGeometry(0.056, 12, 10), fortStoneMat, fx - 0.1, 0.555, fz - 0.03);
  [[-0.2, 0.13], [0.2, -0.13]].forEach(([wx, wz]) => {
    addM(fortZone, reg, new THREE.CylinderGeometry(0.048, 0.055, 0.18, 12), fortStoneMat, fx + wx, 0.39, fz + wz);
    addM(fortZone, reg, new THREE.SphereGeometry(0.042, 10, 8), travertineSlabMat, fx + wx, 0.49, fz + wz);
  });

  // =========================================================================
  // 6) NAPIER TOWN · STUDIO HQ (VERIFIED HQ LOCALITY — FLAGSHIP COMPLEX)
  // =========================================================================
  const napierZone = createZone('napier-town-hq', ['commercial', 'interiors', 'masterplan'], [0.18, 0.26, -0.35], 0.34);
  buildArticulatedTower(napierZone, reg, 0.04, -0.38, 0.22, 0.34, 0.2, 6, 0.08, studioFacadeMat, travertineSlabMat, bronzeMat, glassRailMat, warmPodiumMat);
  // Adjacent cantilevered architectural studio pavilion + rooftop pergola + reflection pool
  addM(napierZone, reg, new THREE.BoxGeometry(0.24, 0.11, 0.18), studioFacadeMat, 0.28, 0.055, -0.36);
  addM(napierZone, reg, new THREE.BoxGeometry(0.28, 0.015, 0.22), travertineSlabMat, 0.28, 0.118, -0.36);
  addM(napierZone, reg, new THREE.BoxGeometry(0.18, 0.055, 0.12), villaGlassMat, 0.28, 0.155, -0.36);
  addM(napierZone, reg, new THREE.BoxGeometry(0.22, 0.01, 0.16), bronzeMat, 0.28, 0.188, -0.36);
  addM(napierZone, reg, new THREE.BoxGeometry(0.16, 0.008, 0.055), waterPoolMat, 0.28, 0.012, -0.22, 0, 0, 0, false);

  // =========================================================================
  // 7) WRIGHT TOWN & GOLE BAZAR (VERIFIED STUDIO LOCALITY — COMMERCIAL HUB)
  // =========================================================================
  const wrightZone = createZone('wright-town-hub', ['commercial', 'interiors'], [-0.08, 0.26, 0.42], 0.38);
  buildArticulatedTower(wrightZone, reg, -0.18, 0.4, 0.18, 0.42, 0.16, 8, -0.05, comFacadeMat, travertineSlabMat, bronzeMat, glassRailMat, warmPodiumMat);
  buildArticulatedTower(wrightZone, reg, 0.12, 0.44, 0.16, 0.31, 0.16, 6, 0.06, comFacadeMat, travertineSlabMat, bronzeMat, glassRailMat, warmPodiumMat);
  // Connecting glazed sky-bridge linking the twin commercial towers
  addM(wrightZone, reg, new THREE.BoxGeometry(0.18, 0.036, 0.055), villaGlassMat, -0.03, 0.22, 0.42);
  addM(wrightZone, reg, new THREE.BoxGeometry(0.19, 0.008, 0.064), bronzeMat, -0.03, 0.242, 0.42);
  // Gole Bazar museum-inspired rotunda pavilion
  addM(wrightZone, reg, new THREE.CylinderGeometry(0.12, 0.135, 0.095, 24), instFacadeMat, 0.26, 0.048, 0.54);
  addM(wrightZone, reg, new THREE.SphereGeometry(0.1, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.5), travertineSlabMat, 0.26, 0.095, 0.54);

  // =========================================================================
  // 8) CIVIL LINES (EAST — INSTITUTIONAL PAVILION & GARDEN BUNGALOWS)
  // =========================================================================
  const civilZone = createZone('civil-lines-core', ['infrastructure', 'sustainable', 'masterplan'], [1.18, 0.22, -0.38], 0.46);
  // Classical institutional building with portico colonnade & hipped terracotta roof
  addM(civilZone, reg, new THREE.BoxGeometry(0.46, 0.12, 0.22), instFacadeMat, 1.06, 0.06, -0.44);
  addM(civilZone, reg, new THREE.BoxGeometry(0.16, 0.14, 0.12), travertineSlabMat, 1.06, 0.07, -0.31);
  addM(civilZone, reg, new THREE.ConeGeometry(0.28, 0.075, 4), terracottaRoofMat, 1.06, 0.155, -0.44, 0, Math.PI / 4, 0);
  addM(civilZone, reg, new THREE.BoxGeometry(0.24, 0.014, 0.16), travertineSlabMat, 1.06, 0.008, -0.22, 0, 0, 0, false);
  // 3 Leafy pitched-roof Civil Lines bungalows
  [[1.58, -0.34], [1.66, -0.66], [1.18, -0.72]].forEach(([bx, bz], i) => {
    addM(civilZone, reg, new THREE.BoxGeometry(0.15, 0.075, 0.12), instFacadeMat, bx, 0.038, bz, 0, i * 0.15, 0);
    addM(civilZone, reg, new THREE.ConeGeometry(0.115, 0.05, 4), terracottaRoofMat, bx, 0.1, bz, 0, Math.PI / 4 + i * 0.15, 0);
  });

  // =========================================================================
  // 9) RESIDENTIAL HIGH-RISE SECTOR (NORTH — STAGGERED BALCONY TOWERS)
  // =========================================================================
  const highRiseZone = createZone('vijay-nagar-towers', ['residential', 'masterplan', 'sustainable'], [0.58, 0.32, -1.16], 0.56);
  buildArticulatedTower(highRiseZone, reg, 0.2, -1.16, 0.2, 0.44, 0.18, 9, 0.12, resFacadeMat, travertineSlabMat, bronzeMat, glassRailMat, warmPodiumMat);
  buildArticulatedTower(highRiseZone, reg, 0.62, -1.24, 0.22, 0.56, 0.2, 11, -0.04, resFacadeMat, travertineSlabMat, bronzeMat, glassRailMat, warmPodiumMat);
  buildArticulatedTower(highRiseZone, reg, 0.98, -1.04, 0.19, 0.38, 0.17, 8, 0.18, resFacadeMat, travertineSlabMat, bronzeMat, glassRailMat, warmPodiumMat);
  // Podium clubhouse swimming pool uniting the residential towers
  addM(highRiseZone, reg, new THREE.BoxGeometry(0.28, 0.025, 0.14), travertineSlabMat, 0.72, 0.0125, -0.96);
  addM(highRiseZone, reg, new THREE.BoxGeometry(0.2, 0.008, 0.09), waterPoolMat, 0.72, 0.028, -0.96, 0, 0, 0, false);

  // =========================================================================
  // 10) GARDEN COURTYARD VILLAS (SOUTH-EAST — 5 DISTINCT MODERN VILLAS)
  // =========================================================================
  const villasZone = createZone('riverfront-villas', ['residential', 'interiors', 'sustainable'], [0.84, 0.16, 1.08], 0.54);
  [
    [0.36, 1.02, 0.95, 0.05],
    [0.68, 1.04, 1.04, -0.04],
    [1.02, 1.0, 0.92, 0.08],
    [0.54, 1.44, 1.0, Math.PI - 0.1],
    [0.94, 1.42, 0.96, Math.PI + 0.06],
  ].forEach(([vx, vz, sc, ry]) => {
    buildCourtyardVilla(villasZone, reg, vx, vz, sc, ry, travertineSlabMat, woodMat, villaGlassMat, bronzeMat, waterPoolMat);
  });

  // =========================================================================
  // 11) CENTRAL CIVIC PARK & PLAZA (LANDSCAPE ARCHITECTURE)
  // =========================================================================
  const parkZone = createZone('civic-park-plaza', ['sustainable', 'infrastructure', 'masterplan'], [0.76, 0.12, 0.24], 0.34);
  addM(parkZone, reg, new THREE.CylinderGeometry(0.18, 0.2, 0.018, 32), travertineSlabMat, 0.76, 0.009, 0.24, 0, 0, 0, false);
  addM(parkZone, reg, new THREE.CylinderGeometry(0.11, 0.11, 0.012, 24), waterPoolMat, 0.76, 0.02, 0.24, 0, 0, 0, false);
  // Park timber pergola pavilion
  addM(parkZone, reg, new THREE.BoxGeometry(0.16, 0.008, 0.1), bronzeMat, 0.94, 0.082, 0.22);
  [[-0.06, -0.035], [0.06, -0.035], [-0.06, 0.035], [0.06, 0.035]].forEach(([lx, lz]) => {
    addM(parkZone, reg, new THREE.CylinderGeometry(0.006, 0.006, 0.08, 8), woodMat, 0.94 + lx, 0.04, 0.22 + lz);
  });

  // =========================================================================
  // 12) INFRASTRUCTURE: 3 SCULPTURAL ROUNDABOUTS + MULTI-ARCH NARMADA BRIDGE
  // =========================================================================
  const infraZone = createZone('urban-arterial-bridge', ['infrastructure', 'masterplan'], [1.46, 0.16, 0.42], 0.38);
  // 3 Roundabout Center Islands with bronze ring curbs & mini water/foliage feature
  [
    [-0.42, 0.0, 0.065],
    [0.48, -0.02, 0.075],
    [1.44, 0.02, 0.062],
  ].forEach(([rx, rz, r]) => {
    addM(infraZone, reg, new THREE.CylinderGeometry(r, r + 0.012, 0.024, 24), travertineSlabMat, rx, 0.012, rz);
    addM(infraZone, reg, new THREE.TorusGeometry(r, 0.005, 6, 24), goldTrimMat, rx, 0.024, rz, Math.PI / 2, 0, 0, false);
    addM(infraZone, reg, new THREE.CylinderGeometry(r * 0.55, r * 0.55, 0.012, 16), waterPoolMat, rx, 0.026, rz, 0, 0, 0, false);
  });
  // Urban water channel & Multi-Arch Bridge spanning south-east canal
  addM(infraZone, reg, new THREE.BoxGeometry(0.18, 0.016, 0.48), travertineSlabMat, 1.46, 0.078, 0.42);
  [-0.082, 0.082].forEach((rx) => {
    addM(infraZone, reg, new THREE.BoxGeometry(0.012, 0.03, 0.48), bronzeMat, 1.46 + rx, 0.095, 0.42);
    // Suspension/arch steel ribs rising gently over deck
    addM(infraZone, reg, new THREE.TorusGeometry(0.16, 0.009, 8, 24, Math.PI), goldTrimMat, 1.46 + rx, 0.085, 0.42, 0, Math.PI / 2, 0);
  });
  [-0.18, 0, 0.18].forEach((pz) => {
    addM(infraZone, reg, new THREE.CylinderGeometry(0.025, 0.032, 0.076, 8), fortStoneMat, 1.46, 0.038, 0.42 + pz);
  });

  // 44 Instanced Curved-Arm LED Streetlights lining primary avenues & roundabouts
  const lampPts: Array<[number, number]> = [];
  for (let x = -0.3; x <= 2.05; x += 0.24) {
    lampPts.push([x, -0.105], [x, 0.105]);
  }
  for (let z = -1.6; z <= 1.35; z += 0.34) {
    if (Math.abs(z) > 0.15) {
      lampPts.push([0.39, z], [0.57, z]);
    }
  }
  for (let z = -1.1; z <= 1.25; z += 0.38) {
    if (Math.abs(z) > 0.16 && Math.abs(z - 0.42) > 0.16) lampPts.push([1.35, z]);
  }
  const poleInst = new THREE.InstancedMesh(reg.trackGeometry(new THREE.CylinderGeometry(0.0035, 0.005, 0.095, 6)), matteStoneCapMat, lampPts.length);
  const bulbInst = new THREE.InstancedMesh(reg.trackGeometry(new THREE.SphereGeometry(0.009, 6, 6)), warmLedMat, lampPts.length);
  lampPts.forEach(([lx, lz], i) => {
    dummy.position.set(lx, 0.048, lz); dummy.rotation.set(0, 0, 0); dummy.scale.setScalar(1); dummy.updateMatrix();
    poleInst.setMatrixAt(i, dummy.matrix);
    dummy.position.set(lx, 0.098, lz); dummy.updateMatrix();
    bulbInst.setMatrixAt(i, dummy.matrix);
  });
  poleInst.instanceMatrix.needsUpdate = true;
  bulbInst.instanceMatrix.needsUpdate = true;
  infraZone.add(poleInst, bulbInst);

  // 24 Instanced Miniature Architectural Scale Cars along roads & parking bays
  const carColors = [0xd8d3cb, 0x3b424c, 0x8e6b4f, 0x26292e, 0xaab4be, 0x6b2f2c];
  const carBodyInst = new THREE.InstancedMesh(reg.trackGeometry(new THREE.BoxGeometry(0.032, 0.016, 0.064)), makeMat({ color: 0xffffff, roughness: 0.34, metalness: 0.52 }), 24);
  const carCabInst = new THREE.InstancedMesh(reg.trackGeometry(new THREE.BoxGeometry(0.026, 0.012, 0.034)), villaGlassMat, 24);
  const carTransforms: Array<[number, number, number]> = [
    [-0.1, -0.04, Math.PI / 2], [0.22, -0.04, Math.PI / 2], [0.82, -0.05, Math.PI / 2], [1.12, -0.04, Math.PI / 2],
    [1.76, -0.04, Math.PI / 2], [0.04, 0.04, Math.PI / 2], [0.95, 0.04, Math.PI / 2], [1.68, 0.05, Math.PI / 2],
    [0.45, -0.54, 0], [0.45, -1.04, 0], [0.51, -0.78, 0], [0.45, 0.52, 0],
    [1.43, -0.56, 0], [1.46, 0.42, 0], [1.49, 0.96, 0], [-0.42, -0.45, 0],
    // Parked cars in Wright Town bays
    [-0.3, 0.17, 0], [-0.24, 0.17, 0], [-0.19, 0.17, 0], [-0.13, 0.17, 0],
    [-0.08, 0.17, 0], [-0.02, 0.17, 0], [0.78, 0.79, Math.PI / 2], [1.08, 0.81, Math.PI / 2],
  ];
  const colorObj = new THREE.Color();
  carTransforms.forEach(([cx, cz, ry], i) => {
    dummy.position.set(cx, 0.011, cz); dummy.rotation.set(0, ry, 0); dummy.scale.setScalar(1); dummy.updateMatrix();
    carBodyInst.setMatrixAt(i, dummy.matrix);
    colorObj.setHex(carColors[i % carColors.length]);
    carBodyInst.setColorAt(i, colorObj);
    dummy.position.set(cx, 0.023, cz); dummy.updateMatrix();
    carCabInst.setMatrixAt(i, dummy.matrix);
  });
  carBodyInst.instanceMatrix.needsUpdate = true;
  if (carBodyInst.instanceColor) carBodyInst.instanceColor.needsUpdate = true;
  carCabInst.instanceMatrix.needsUpdate = true;
  infraZone.add(carBodyInst, carCabInst);

  // =========================================================================
  // 13) 3 DISTINCT INSTANCED BOTANICAL TREE SPECIES (ZERO PRIMITIVE SPHERES!)
  // =========================================================================
  const treeMat = makeMat({ color: 0xffffff, roughness: 0.86, metalness: 0.02 });
  const trunkGeo = reg.trackGeometry(new THREE.CylinderGeometry(0.005, 0.008, 0.052, 6));

  // Species A: Broad multi-puff Banyan/Neem canopy
  const banyanCoords: Array<[number, number, number, number]> = [
    [0.64, 0.12, 0.046, 0x3b6036], [0.88, 0.14, 0.05, 0x456b3b], [0.64, 0.36, 0.044, 0x325632], [0.86, 0.38, 0.048, 0x4a7040],
    [1.16, -0.18, 0.046, 0x3c6238], [1.34, -0.58, 0.048, 0x466d3e], [0.92, -0.68, 0.045, 0x375933], [1.74, -0.18, 0.05, 0x3f663a],
    [-0.64, -0.94, 0.052, 0x345530], [-0.94, -1.04, 0.054, 0x3f663a], [-1.22, -0.78, 0.05, 0x2f4f2c], [-1.32, -0.34, 0.048, 0x456a3b],
    [-0.68, -0.22, 0.044, 0x385b34], [-0.24, -0.62, 0.045, 0x42683a], [-0.02, -0.96, 0.046, 0x3a5f35], [0.36, -0.68, 0.044, 0x486e3e],
    [0.14, -1.48, 0.048, 0x395d34], [0.88, -1.36, 0.046, 0x41673a], [1.24, -1.16, 0.048, 0x345630], [1.62, -0.92, 0.046, 0x436a3c],
    [0.24, 1.18, 0.044, 0x3d6338], [0.74, 1.24, 0.046, 0x476f3f], [1.18, 1.18, 0.048, 0x355832], [0.36, 1.62, 0.046, 0x406539],
    [0.78, 1.62, 0.048, 0x385c34], [1.24, 1.56, 0.044, 0x4b7241], [-1.56, 0.42, 0.044, 0x3a5e35], [-1.62, 1.24, 0.046, 0x31522e],
    [-0.78, 1.28, 0.048, 0x446a3b], [1.86, 0.68, 0.046, 0x3d6338],
  ];
  const banyanTrunks = new THREE.InstancedMesh(trunkGeo, woodMat, banyanCoords.length);
  const banyanPuff1 = new THREE.InstancedMesh(reg.trackGeometry(new THREE.DodecahedronGeometry(1, 0)), treeMat, banyanCoords.length);
  const banyanPuff2 = new THREE.InstancedMesh(reg.trackGeometry(new THREE.DodecahedronGeometry(1, 0)), treeMat, banyanCoords.length);
  banyanCoords.forEach(([tx, tz, r, hex], i) => {
    colorObj.setHex(hex);
    dummy.position.set(tx, 0.026, tz); dummy.rotation.set(0, 0, 0); dummy.scale.setScalar(1); dummy.updateMatrix();
    banyanTrunks.setMatrixAt(i, dummy.matrix);

    dummy.position.set(tx, 0.056 + r * 0.48, tz); dummy.rotation.set(0.12, i * 0.7, 0); dummy.scale.set(r * 1.12, r * 0.72, r * 1.0); dummy.updateMatrix();
    banyanPuff1.setMatrixAt(i, dummy.matrix); banyanPuff1.setColorAt(i, colorObj);

    dummy.position.set(tx + r * 0.4, 0.048 + r * 0.56, tz - r * 0.25); dummy.rotation.set(0, i * 1.1, 0.14); dummy.scale.set(r * 0.74, r * 0.62, r * 0.74); dummy.updateMatrix();
    banyanPuff2.setMatrixAt(i, dummy.matrix); banyanPuff2.setColorAt(i, colorObj.clone().offsetHSL(0.015, 0.02, 0.04));
  });
  [banyanTrunks, banyanPuff1, banyanPuff2].forEach((im) => {
    im.instanceMatrix.needsUpdate = true;
    if (im.instanceColor) im.instanceColor.needsUpdate = true;
    turntable.add(im);
  });

  // Species B: Slender Avenue Ashoka / Cypress lining Civil Lines & main boulevards
  const ashokaCoords: Array<[number, number, number]> = [
    [0.8, -0.14, 0.088], [0.98, -0.14, 0.084], [1.16, -0.14, 0.088], [1.34, -0.14, 0.08],
    [1.62, -0.12, 0.085], [1.82, -0.12, 0.082], [-0.28, -0.14, 0.082], [-0.08, -0.14, 0.084],
    [0.14, -0.14, 0.086], [0.34, -0.14, 0.082], [0.34, 0.18, 0.084], [0.34, 0.46, 0.08],
    [0.62, -0.34, 0.085], [0.62, -0.62, 0.088], [1.3, -0.94, 0.084], [1.3, -0.64, 0.086],
    [0.24, 0.68, 0.082], [1.08, 0.68, 0.085], [1.26, 0.68, 0.08], [-0.56, 0.18, 0.082],
    [-0.56, 0.46, 0.084], [-0.56, -0.26, 0.08], [1.72, -0.48, 0.088], [1.82, -0.78, 0.084],
  ];
  const ashokaInst = new THREE.InstancedMesh(reg.trackGeometry(new THREE.ConeGeometry(0.024, 1, 7)), treeMat, ashokaCoords.length);
  const ashokaTrunks = new THREE.InstancedMesh(trunkGeo, woodMat, ashokaCoords.length);
  ashokaCoords.forEach(([tx, tz, h], i) => {
    dummy.position.set(tx, 0.02, tz); dummy.rotation.set(0, 0, 0); dummy.scale.set(0.8, 0.75, 0.8); dummy.updateMatrix();
    ashokaTrunks.setMatrixAt(i, dummy.matrix);
    dummy.position.set(tx, 0.032 + h * 0.5, tz); dummy.rotation.set(0, i * 0.9, 0); dummy.scale.set(1 + (i % 3) * 0.1, h, 1 + (i % 3) * 0.1); dummy.updateMatrix();
    ashokaInst.setMatrixAt(i, dummy.matrix);
    colorObj.setHex(i % 2 === 0 ? 0x2f5333 : 0x3b603b);
    ashokaInst.setColorAt(i, colorObj);
  });
  ashokaInst.instanceMatrix.needsUpdate = true;
  if (ashokaInst.instanceColor) ashokaInst.instanceColor.needsUpdate = true;
  ashokaTrunks.instanceMatrix.needsUpdate = true;
  turntable.add(ashokaTrunks, ashokaInst);

  // Species C: Ornamental Spreading Courtyard Gulmohar (subtle coral/amber/moss accents!)
  const accentTrees: Array<[number, number, number, number]> = [
    [0.18, -0.2, 0.042, 0xc26546], [0.76, 0.08, 0.04, 0xb87642], [1.04, -0.26, 0.038, 0xc86e4d],
    [0.44, 0.96, 0.038, 0xbd7349], [0.84, 1.32, 0.04, 0xc46b4b], [-0.26, 0.34, 0.038, 0xb97c46],
    [0.52, -0.96, 0.04, 0xba6f46], [-0.96, -0.34, 0.042, 0xb86646], [1.42, 1.06, 0.038, 0xc07448],
    [-1.44, 0.88, 0.036, 0x5c7d42], [1.92, 0.18, 0.04, 0xb87544], [-0.08, 0.82, 0.038, 0xc16c4a],
  ];
  const gulInst = new THREE.InstancedMesh(reg.trackGeometry(new THREE.DodecahedronGeometry(1, 0)), treeMat, accentTrees.length);
  const gulTrunks = new THREE.InstancedMesh(trunkGeo, woodMat, accentTrees.length);
  accentTrees.forEach(([tx, tz, r, hex], i) => {
    dummy.position.set(tx, 0.026, tz); dummy.rotation.set(0, 0, 0); dummy.scale.set(0.9, 1, 0.9); dummy.updateMatrix();
    gulTrunks.setMatrixAt(i, dummy.matrix);
    dummy.position.set(tx, 0.056 + r * 0.25, tz); dummy.rotation.set(0, i * 0.8, 0); dummy.scale.set(r * 1.35, r * 0.44, r * 1.25); dummy.updateMatrix();
    gulInst.setMatrixAt(i, dummy.matrix);
    colorObj.setHex(hex);
    gulInst.setColorAt(i, colorObj);
  });
  gulInst.instanceMatrix.needsUpdate = true;
  if (gulInst.instanceColor) gulInst.instanceColor.needsUpdate = true;
  gulTrunks.instanceMatrix.needsUpdate = true;
  turntable.add(gulTrunks, gulInst);

  // =========================================================================
  // 14) REGISTER PICKABLES & CLONED HIGHLIGHTABLE MATERIALS PER ZONE
  // =========================================================================
  turntable.children.forEach((child) => {
    const pending = child.userData._pendingEntry as
      | { id: string; tags: Exclude<JabalpurFilterCategory, 'all'>[]; group: THREE.Group; focusAnchor: THREE.Object3D; ringRadius: number }
      | undefined;
    if (!pending) return;

    // Clone materials per zone so category/selection highlighting NEVER mutates shared materials globally
    const matMap = new Map<THREE.Material, THREE.MeshStandardMaterial>();
    const matsList: THREE.MeshStandardMaterial[] = [];
    const baseEmissive: number[] = [];
    const baseEmissiveHex: number[] = [];

    pending.group.traverse((obj) => {
      const m = obj as THREE.Mesh;
      if (!m.isMesh) return;
      m.userData.jabalpurExhibitId = pending.id;
      pickables.push(m);
      if (m.material instanceof THREE.MeshStandardMaterial) {
        let cloned = matMap.get(m.material);
        if (!cloned) {
          cloned = m.material.clone();
          reg.trackMaterial(cloned);
          matMap.set(m.material, cloned);
          matsList.push(cloned);
          const hex = cloned.emissive.getHex();
          baseEmissiveHex.push(hex);
          baseEmissive.push(hex === 0 ? 0 : cloned.emissiveIntensity);
        }
        m.material = cloned;
      }
    });

    selectables.push({
      id: pending.id,
      tags: pending.tags,
      group: pending.group,
      focusAnchor: pending.focusAnchor,
      materials: matsList,
      baseEmissive,
      baseEmissiveHex,
      ringRadius: pending.ringRadius,
    });
  });

  const setHighlight = (selectedId: string | null, category: JabalpurFilterCategory) => {
    let ringShown = false;
    selectables.forEach((entry) => {
      const isSelected = selectedId === entry.id;
      const matchesCat = category === 'all' || entry.tags.includes(category);
      const lift = isSelected ? 0.22 : category !== 'all' && matchesCat ? 0.14 : 0;
      const dim = selectedId
        ? isSelected
          ? 1.0
          : 0.45
        : category === 'all'
        ? 1.0
        : matchesCat
        ? 1.0
        : 0.4;

      entry.materials.forEach((mat, idx) => {
        const origHex = entry.baseEmissiveHex[idx];
        const origInt = entry.baseEmissive[idx];
        if (lift > 0) {
          mat.emissive.setHex(origHex === 0 ? 0xffcb7a : origHex);
          mat.emissiveIntensity = origInt * dim + lift;
        } else {
          mat.emissive.setHex(origHex);
          mat.emissiveIntensity = origHex === 0 ? 0 : origInt * dim;
        }
      });

      if (isSelected) {
        selectRing.visible = true;
        selectRing.position.set(entry.focusAnchor.position.x, 0.022, entry.focusAnchor.position.z);
        selectRing.scale.setScalar(entry.ringRadius / 0.36);
        ringShown = true;
      }
    });
    if (!ringShown) selectRing.visible = false;
  };

  const getWorldFocus = (exhibitId: string, out: THREE.Vector3): boolean => {
    const entry = selectables.find((e) => e.id === exhibitId);
    if (!entry) return false;
    entry.focusAnchor.getWorldPosition(out);
    return true;
  };

  // Balanced exhibition overhead key lighting illuminating city model cleanly through clear low-iron glass
  const modelKey = new THREE.PointLight(0xffe4bc, 11.5, 10, 2.0);
  modelKey.position.set(0, 2.6, 0.2);
  group.add(modelKey);

  return { group, turntable, pickables, setHighlight, getWorldFocus };
}
