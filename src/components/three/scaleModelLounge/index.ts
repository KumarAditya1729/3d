import * as THREE from 'three';
import { ArchitecturalMaterials, ResourceRegistry } from '../materials';

export interface ScaleModelLoungeResult {
  group: THREE.Group;
  maquetteTurntable: THREE.Group;
  miniCars: Array<{ mesh: THREE.Mesh; radius: number; speed: number; offset: number; dir: 1 | -1 }>;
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

/** Honed warm travertine stone tile texture for the presentation studio floor. */
function createTravertineFloorTex(reg: ResourceRegistry): THREE.CanvasTexture {
  const S = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = S;
  canvas.height = S;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#c5b8a5';
    ctx.fillRect(0, 0, S, S);
    let rng = 7331;
    const rand = () => {
      rng = (rng * 16807) % 2147483647;
      return (rng - 1) / 2147483646;
    };
    const cols = 4, rows = 4, cw = S / cols, ch = S / rows;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const b = 188 + Math.round((rand() - 0.5) * 16);
        ctx.fillStyle = `rgb(${b + 6}, ${b - 4}, ${b - 18})`;
        ctx.fillRect(c * cw + 2, r * ch + 2, cw - 4, ch - 4);
        for (let s = 0; s < 14; s++) {
          ctx.fillStyle = rand() > 0.5 ? `rgba(255,248,236,${0.05 + rand() * 0.06})` : `rgba(110,94,74,${0.05 + rand() * 0.06})`;
          ctx.fillRect(c * cw + 6, r * ch + 8 + rand() * (ch - 16), cw - 12, 2 + rand() * 5);
        }
      }
    }
    ctx.strokeStyle = 'rgba(78, 68, 56, 0.36)';
    ctx.lineWidth = 3;
    for (let i = 0; i <= cols; i++) { ctx.beginPath(); ctx.moveTo(i * cw, 0); ctx.lineTo(i * cw, S); ctx.stroke(); }
    for (let j = 0; j <= rows; j++) { ctx.beginPath(); ctx.moveTo(0, j * ch); ctx.lineTo(S, j * ch); ctx.stroke(); }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4.5, 5.2);
  tex.anisotropy = 8;
  return reg.trackTexture(tex);
}

/** Realistic baked architectural facade texture for the physical 10-storey scale model & site buildings. */
function createScaleFacadeTex(
  reg: ResourceRegistry,
  baseHex: string,
  bandHex: string,
  glassDark: string,
  glassLit: string,
  cols: number,
  rows: number
): THREE.CanvasTexture {
  const w = 512, h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w; canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, w, h);
    const cw = w / cols, rh = h / rows;
    for (let r = 0; r < rows; r++) {
      ctx.fillStyle = bandHex;
      ctx.fillRect(0, r * rh, w, Math.max(4, rh * 0.16));
      for (let c = 0; c < cols; c++) {
        const lit = (r * 19 + c * 13) % 7 === 0;
        const wx = c * cw + cw * 0.13;
        const wy = r * rh + rh * 0.23;
        const ww = cw * 0.74;
        const wh = rh * 0.64;
        ctx.fillStyle = 'rgba(0,0,0,0.28)';
        ctx.fillRect(wx - 1.5, wy - 1.5, ww + 3, wh + 3);
        const grad = ctx.createLinearGradient(wx, wy, wx, wy + wh);
        grad.addColorStop(0, lit ? glassLit : glassDark);
        grad.addColorStop(1, lit ? '#cfa05c' : '#24313d');
        ctx.fillStyle = grad;
        ctx.fillRect(wx, wy, ww, wh);
        ctx.fillStyle = 'rgba(32,26,20,0.55)';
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

/** Realistic physical architectural site base board (stone plaza, ring road, crosswalks, lawns, water). */
function createSiteBaseTexture(reg: ResourceRegistry): THREE.CanvasTexture {
  const S = 1024, cx = S / 2, cy = S / 2;
  const pxPerM = S / (2 * 2.68);
  const canvas = document.createElement('canvas');
  canvas.width = S; canvas.height = S;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    // Warm architectural balsa-limestone site board
    ctx.fillStyle = '#c8beae';
    ctx.fillRect(0, 0, S, S);
    for (let i = 0; i < 4500; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,252,245,0.035)' : 'rgba(90,78,64,0.04)';
      ctx.fillRect((i * 191) % S, (i * 89) % S, 3, 2);
    }
    // Green landscaped park lawns
    ctx.fillStyle = '#5c7849';
    ctx.beginPath(); ctx.arc(cx, cy, 2.38 * pxPerM, 0, Math.PI * 2); ctx.fill();
    // Central paved podium stone plaza
    ctx.fillStyle = '#d8cfc0';
    ctx.beginPath(); ctx.arc(cx, cy, 1.48 * pxPerM, 0, Math.PI * 2); ctx.fill();
    // Asphalt ring road (inner & outer connecting carriageways)
    const drawRing = (rM: number, widthM: number) => {
      ctx.strokeStyle = '#9b9183';
      ctx.lineWidth = (widthM + 0.08) * pxPerM;
      ctx.beginPath(); ctx.arc(cx, cy, rM * pxPerM, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = '#47494e';
      ctx.lineWidth = widthM * pxPerM;
      ctx.stroke();
      ctx.strokeStyle = 'rgba(242, 232, 206, 0.65)';
      ctx.lineWidth = 2.5;
      ctx.setLineDash([16, 16]);
      ctx.stroke();
      ctx.setLineDash([]);
    };
    drawRing(1.03, 0.14);
    drawRing(2.15, 0.16);
    // Radial pedestrian promenade spokes
    ctx.strokeStyle = '#c9bfaf';
    ctx.lineWidth = 0.14 * pxPerM;
    [0, Math.PI / 2, Math.PI, (3 * Math.PI) / 2].forEach((a) => {
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * 0.72 * pxPerM, cy + Math.sin(a) * 0.72 * pxPerM);
      ctx.lineTo(cx + Math.cos(a) * 2.5 * pxPerM, cy + Math.sin(a) * 2.5 * pxPerM);
      ctx.stroke();
    });
    // Painted parking stalls along south-west outer bay
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 2;
    for (let k = 0; k < 6; k++) {
      ctx.strokeRect(cx - 210 + k * 28, cy + 285, 22, 42);
    }
    // Delicate north indicator
    ctx.fillStyle = '#5c4b37';
    ctx.font = '700 24px "JetBrains Mono", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('N ↑', cx, 46);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return reg.trackTexture(tex);
}

/** Honed matte dark-walnut pedestal collar branding texture. */
function createModelPlaqueTex(reg: ResourceRegistry): THREE.CanvasTexture {
  const w = 2048, h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w; canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#261c15';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(226, 188, 114, 0.62)';
    ctx.lineWidth = 5;
    ctx.strokeRect(32, 32, w - 64, h - 64);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ecc878';
    ctx.font = '600 46px "JetBrains Mono", monospace';
    ctx.fillText('PHYSICAL  SCALE  MODEL  ·  1 : 100', w / 2, 172);
    ctx.fillStyle = '#fcf8f0';
    ctx.font = 'italic 600 108px "Georgia", serif';
    ctx.fillText('10-Storey Residential Tower', w / 2, 320);
    ctx.fillStyle = '#ead8b8';
    ctx.font = '500 40px "Manrope", sans-serif';
    ctx.fillText('Click "10-Story ↓" to open full-scale interactive floor cutaways', w / 2, 424);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.generateMipmaps = false;
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  return reg.trackTexture(tex);
}

/** Golden-hour sunlit sky gradient visible outside the left glazing. */
function createExteriorSkyTex(reg: ResourceRegistry): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024; canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const g = ctx.createLinearGradient(0, 0, 0, 512);
    g.addColorStop(0.0, '#9dbad4');
    g.addColorStop(0.45, '#dce5ea');
    g.addColorStop(0.76, '#f6dfb9');
    g.addColorStop(1.0, '#cfd2c1');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 1024, 512);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return reg.trackTexture(tex);
}

function addIndoorPlanter(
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
  const potMat = reg.trackMaterial(new THREE.MeshStandardMaterial({ color: 0xc2b7a6, roughness: 0.72 }));
  const leafA = reg.trackMaterial(new THREE.MeshStandardMaterial({ color: 0x3b6832, roughness: 0.7, side: THREE.DoubleSide }));
  const leafB = reg.trackMaterial(new THREE.MeshStandardMaterial({ color: 0x55843d, roughness: 0.66, side: THREE.DoubleSide }));
  addM(g, reg, new THREE.CylinderGeometry(0.3, 0.22, 0.56, 18), potMat, 0, 0.28, 0, 0, 0, 0, true);
  const geo = reg.trackGeometry(new THREE.SphereGeometry(0.21, 8, 6));
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    const leaf = new THREE.Mesh(geo, i % 2 === 0 ? leafA : leafB);
    leaf.position.set(Math.cos(a) * 0.22, 0.74 + (i % 3) * 0.16, Math.sin(a) * 0.22);
    leaf.scale.set(0.64, 0.14, 1.46);
    leaf.rotation.set(0.42, -a + Math.PI / 2, (i % 2 === 0 ? 1 : -1) * 0.2);
    g.add(leaf);
  }
}

export function buildScaleModelLounge(
  mats: ArchitecturalMaterials,
  reg: ResourceRegistry,
  warmStripMat: THREE.Material,
  downlightEmitterMat: THREE.Material
): ScaleModelLoungeResult {
  const group = new THREE.Group();
  const centerZ = -24.0;
  const ceilingH = 5.2;

  // Material Palette: Warm Minimalist Plaster + Walnut + Travertine + Brushed Champagne Gold
  const floorTex = createTravertineFloorTex(reg);
  const floorMat = reg.trackMaterial(
    new THREE.MeshStandardMaterial({
      map: floorTex,
      roughness: 0.44, // Believable honed stone — NO mirror glare!
      metalness: 0.05,
      roughnessMap: mats.imperfectionRoughMap,
      envMapIntensity: 0.58,
    })
  );
  const plasterMat = reg.trackMaterial(
    new THREE.MeshStandardMaterial({ color: 0xebe4d9, roughness: 0.88, metalness: 0.0, envMapIntensity: 0.35 })
  );
  const walnutMat = mats.walnutWood.clone();
  reg.trackMaterial(walnutMat);
  const darkBronzeMat = reg.trackMaterial(
    new THREE.MeshStandardMaterial({ color: 0x352b22, roughness: 0.38, metalness: 0.78, envMapIntensity: 0.9 })
  );
  const champagneMat = reg.trackMaterial(
    new THREE.MeshStandardMaterial({ color: 0xd9b36b, roughness: 0.28, metalness: 0.88, envMapIntensity: 1.2 })
  );
  const steelFrameMat = reg.trackMaterial(
    new THREE.MeshStandardMaterial({ color: 0x1e1d1c, roughness: 0.38, metalness: 0.82 })
  );
  const windowGlassMat = reg.trackMaterial(
    new THREE.MeshPhysicalMaterial({
      color: 0xf4f9ff, transparent: true, opacity: 0.08, roughness: 0.04, metalness: 0.05, ior: 1.5, depthWrite: false,
    })
  );
  const pedestalGlassMat = reg.trackMaterial(
    new THREE.MeshPhysicalMaterial({
      color: 0xf6fbff, transparent: true, opacity: 0.09, roughness: 0.025, metalness: 0.05, clearcoat: 1.0, ior: 1.5, depthWrite: false, side: THREE.DoubleSide,
    })
  );
  const haloGlowMat = reg.trackMaterial(
    new THREE.MeshStandardMaterial({ color: 0xfff0d4, emissive: 0xffc97d, emissiveIntensity: 1.05, roughness: 0.22 })
  );

  // =========================================================================
  // 1) COMPLETE, PROPORTIONED ENCLOSED PRESENTATION ROOM (19.2 × 22 × 5.2m)
  // =========================================================================
  addM(group, reg, new THREE.BoxGeometry(19.6, 0.3, 22.4), floorMat, 0, -0.15, centerZ);
  // Subtle recessed dark-walnut floor border framing the central scale model presentation zone
  [
    [0, -19.2, 9.6, 0.12],
    [0, -28.8, 9.6, 0.12],
    [-4.8, -24.0, 0.12, 9.6],
    [4.8, -24.0, 0.12, 9.6],
  ].forEach(([bx, bz, bw, bd]) => addM(group, reg, new THREE.BoxGeometry(bw, 0.008, bd), champagneMat, bx, 0.004, bz));

  // Fully finished warm plaster ceiling + recessed walnut coffer tray + warm LED cove perimeter
  addM(group, reg, new THREE.BoxGeometry(19.6, 0.3, 22.4), plasterMat, 0, ceilingH + 0.15, centerZ);
  addM(group, reg, new THREE.BoxGeometry(9.2, 0.12, 11.4), walnutMat, 0, ceilingH - 0.06, centerZ);
  addM(group, reg, new THREE.BoxGeometry(9.4, 0.05, 0.1), warmStripMat, 0, ceilingH - 0.12, centerZ - 5.7);
  addM(group, reg, new THREE.BoxGeometry(9.4, 0.05, 0.1), warmStripMat, 0, ceilingH - 0.12, centerZ + 5.7);
  addM(group, reg, new THREE.BoxGeometry(0.1, 0.05, 11.4), warmStripMat, -4.7, ceilingH - 0.12, centerZ);
  addM(group, reg, new THREE.BoxGeometry(0.1, 0.05, 11.4), warmStripMat, 4.7, ceilingH - 0.12, centerZ);
  // Twin recessed linear ceiling light channels flanking outer soffits
  addM(group, reg, new THREE.BoxGeometry(0.08, 0.03, 20.0), warmStripMat, -6.8, ceilingH - 0.015, centerZ);
  addM(group, reg, new THREE.BoxGeometry(0.08, 0.03, 20.0), warmStripMat, 6.8, ceilingH - 0.015, centerZ);

  // Sculptural Contemporary Multi-Ring Champagne Chandelier anchored straight to ceiling canopy!
  addM(group, reg, new THREE.CylinderGeometry(0.32, 0.36, 0.08, 24), champagneMat, 0, ceilingH - 0.14, centerZ);
  addM(group, reg, new THREE.TorusGeometry(1.75, 0.032, 12, 64), haloGlowMat, 0, 4.22, centerZ, Math.PI / 2, 0, 0);
  addM(group, reg, new THREE.TorusGeometry(1.12, 0.024, 12, 56), champagneMat, 0, 4.46, centerZ, Math.PI / 2, 0, 0);
  [0, Math.PI / 2, Math.PI, (3 * Math.PI) / 2].forEach((a) => {
    addM(group, reg, new THREE.CylinderGeometry(0.007, 0.007, 0.88, 6), steelFrameMat, Math.cos(a) * 1.75, 4.66, centerZ + Math.sin(a) * 1.75);
    addM(group, reg, new THREE.CylinderGeometry(0.006, 0.006, 0.64, 6), steelFrameMat, Math.cos(a + 0.78) * 1.12, 4.78, centerZ + Math.sin(a + 0.78) * 1.12);
  });

  // 16 Instanced Recessed Ceiling Downlights
  const dlCoords: Array<[number, number]> = [
    [-7.6, -15.5], [-7.6, -21.0], [-7.6, -26.5], [-7.6, -32.0],
    [7.6, -15.5], [7.6, -21.0], [7.6, -26.5], [7.6, -32.0],
    [-2.8, -16.2], [2.8, -16.2], [-2.8, -31.8], [2.8, -31.8],
    [-4.2, -21.2], [-4.2, -26.8], [4.2, -21.2], [4.2, -26.8],
  ];
  const dlTrim = new THREE.InstancedMesh(reg.trackGeometry(new THREE.CylinderGeometry(0.1, 0.085, 0.04, 16)), champagneMat, dlCoords.length);
  const dlBulb = new THREE.InstancedMesh(reg.trackGeometry(new THREE.CylinderGeometry(0.06, 0.06, 0.02, 12)), downlightEmitterMat, dlCoords.length);
  const dObj = new THREE.Object3D();
  dlCoords.forEach(([x, z], i) => {
    dObj.position.set(x, ceilingH - 0.02, z); dObj.updateMatrix(); dlTrim.setMatrixAt(i, dObj.matrix);
    dObj.position.set(x, ceilingH - 0.036, z); dObj.updateMatrix(); dlBulb.setMatrixAt(i, dObj.matrix);
  });
  dlTrim.instanceMatrix.needsUpdate = true; dlBulb.instanceMatrix.needsUpdate = true;
  group.add(dlTrim, dlBulb);

  // RIGHT WALL (x = +9.4): Warm Plaster + Vertical Walnut Slat Feature Wall + 3 Large Framed Project Plates + Console
  addM(group, reg, new THREE.BoxGeometry(0.4, ceilingH + 0.2, 22.4), plasterMat, 9.6, ceilingH / 2, centerZ);
  addM(group, reg, new THREE.BoxGeometry(0.05, 0.12, 22.0), champagneMat, 9.38, 0.06, centerZ);
  const slatInst = new THREE.InstancedMesh(reg.trackGeometry(new THREE.BoxGeometry(0.06, ceilingH - 0.2, 0.09)), walnutMat, 72);
  for (let i = 0; i < 72; i++) {
    dObj.position.set(9.35, ceilingH / 2, -33.2 + i * 0.26); dObj.updateMatrix(); slatInst.setMatrixAt(i, dObj.matrix);
  }
  slatInst.instanceMatrix.needsUpdate = true;
  group.add(slatInst);

  [
    { z: -18.2, img: '/images/hero-tower.jpg' },
    { z: -24.0, img: '/images/interior-living.jpg' },
    { z: -29.8, img: '/images/flat-kitchen-dining.jpg' },
  ].forEach((art) => {
    addM(group, reg, new THREE.BoxGeometry(0.08, 2.38, 3.68), champagneMat, 9.26, 2.65, art.z);
    addM(group, reg, new THREE.PlaneGeometry(3.48, 2.18), mats.createDisplayMaterial(art.img, 0.56), 9.2, 2.65, art.z, 0, -Math.PI / 2, 0);
  });
  // East presentation travertine credenza console beneath center framed render
  addM(group, reg, new THREE.BoxGeometry(0.62, 0.72, 4.2), walnutMat, 9.0, 0.36, -24.0, 0, 0, 0, true);
  addM(group, reg, new THREE.BoxGeometry(0.68, 0.05, 4.28), mats.travertine, 8.98, 0.745, -24.0);
  addM(group, reg, new THREE.BoxGeometry(0.32, 0.03, 0.44), mats.softBeigeFabric, 8.95, 0.79, -23.1, 0, 0.12, 0);
  addM(group, reg, new THREE.CylinderGeometry(0.08, 0.11, 0.32, 16), champagneMat, 8.95, 0.93, -24.9);

  // REAR WALL (z = -34.8): Finished Plaster/Walnut Wings framing the Brushed-Bronze Portal to Stage 04 Living Suite
  addM(group, reg, new THREE.BoxGeometry(5.8, ceilingH + 0.2, 0.45), plasterMat, -6.7, ceilingH / 2, -34.8);
  addM(group, reg, new THREE.BoxGeometry(5.8, ceilingH + 0.2, 0.45), plasterMat, 6.7, ceilingH / 2, -34.8);
  addM(group, reg, new THREE.BoxGeometry(7.6, ceilingH - 4.0, 0.45), plasterMat, 0, 4.6, -34.8);
  // Mitered brushed-bronze doorway frame (NO electric cyan lintel!)
  addM(group, reg, new THREE.BoxGeometry(0.18, 4.1, 0.54), champagneMat, -3.76, 2.05, -34.8);
  addM(group, reg, new THREE.BoxGeometry(0.18, 4.1, 0.54), champagneMat, 3.76, 2.05, -34.8);
  addM(group, reg, new THREE.BoxGeometry(7.7, 0.16, 0.54), champagneMat, 0, 4.08, -34.8);
  addM(group, reg, new THREE.BoxGeometry(7.5, 0.04, 0.56), warmStripMat, 0, 3.98, -34.8);
  // Twin illuminated walnut display niches on rear wall wings
  [-6.6, 6.6].forEach((nx) => {
    addM(group, reg, new THREE.BoxGeometry(2.6, 3.0, 0.14), walnutMat, nx, 2.35, -34.54);
    addM(group, reg, new THREE.BoxGeometry(2.68, 0.06, 0.2), champagneMat, nx, 3.88, -34.52);
    addM(group, reg, new THREE.BoxGeometry(2.68, 0.06, 0.2), champagneMat, nx, 0.82, -34.52);
    addM(group, reg, new THREE.BoxGeometry(2.4, 0.04, 0.12), warmStripMat, nx, 3.82, -34.48);
    addM(
      group,
      reg,
      new THREE.PlaneGeometry(2.2, 2.55),
      mats.createDisplayMaterial(nx < 0 ? '/images/jabalpur-madan-mahal.jpg' : '/images/apartment-terrace.jpg', 0.45),
      nx,
      2.35,
      -34.44
    );
  });

  // FRONT RETURN WALL (z = -12.75) closing cleanly around Stage 02 Rear Portal (x = 3.78..6.12)
  addM(group, reg, new THREE.BoxGeometry(13.3, ceilingH + 0.2, 0.35), plasterMat, -2.9, ceilingH / 2, -12.78);
  addM(group, reg, new THREE.BoxGeometry(3.4, ceilingH + 0.2, 0.35), plasterMat, 7.9, ceilingH / 2, -12.78);
  addM(group, reg, new THREE.BoxGeometry(2.5, ceilingH - 3.66, 0.35), plasterMat, 4.95, 4.46, -12.78);

  // LEFT WALL (x = -9.4): Grand Floor-to-Ceiling Mullioned Glass + Real Jabalpur-Inspired Daylight Urban Exterior
  addM(group, reg, new THREE.BoxGeometry(0.32, 0.16, 22.4), steelFrameMat, -9.5, 0.08, centerZ);
  addM(group, reg, new THREE.BoxGeometry(0.32, 0.24, 22.4), steelFrameMat, -9.5, ceilingH - 0.12, centerZ);
  addM(group, reg, new THREE.PlaneGeometry(22.0, ceilingH - 0.3), windowGlassMat, -9.5, ceilingH / 2, centerZ, 0, Math.PI / 2, 0);
  for (let z = -33.2; z <= -13.6; z += 1.95) {
    addM(group, reg, new THREE.BoxGeometry(0.16, ceilingH - 0.1, 0.1), steelFrameMat, -9.5, ceilingH / 2, z, 0, 0, 0, true);
  }
  addM(group, reg, new THREE.BoxGeometry(0.12, 0.06, 22.0), steelFrameMat, -9.5, 3.65, centerZ);

  // Daylight Exterior Urban Locality (grass lawn, stone promenade, varied trees, neighboring Indian apartment blocks!)
  const extGrass = reg.trackMaterial(new THREE.MeshStandardMaterial({ color: 0x56783d, roughness: 0.94 }));
  const extPath = reg.trackMaterial(new THREE.MeshStandardMaterial({ color: 0xc2b8a8, roughness: 0.88 }));
  const extSkyTex = createExteriorSkyTex(reg);
  addM(group, reg, new THREE.BoxGeometry(18.0, 0.2, 32.0), extGrass, -18.5, -0.1, centerZ);
  addM(group, reg, new THREE.BoxGeometry(2.2, 0.08, 30.0), extPath, -11.4, -0.02, centerZ);
  addM(group, reg, new THREE.PlaneGeometry(42.0, 18.0), reg.trackMaterial(new THREE.MeshBasicMaterial({ map: extSkyTex, fog: false })), -26.5, 6.2, centerZ, 0, Math.PI / 2, 0);

  const neighborFacade = createScaleFacadeTex(reg, '#dfd3c1', '#c1b098', '#3c4956', '#ffdfb0', 5, 6);
  const neighborMat = reg.trackMaterial(new THREE.MeshStandardMaterial({ map: neighborFacade, roughness: 0.68 }));
  [
    [-21.5, -18.0, 4.4, 9.2, 6.4],
    [-22.2, -26.0, 4.8, 12.0, 7.2],
    [-20.8, -32.5, 4.2, 7.6, 5.2],
  ].forEach(([bx, bz, bw, bh, bd]) => {
    addM(group, reg, new THREE.BoxGeometry(bw, bh, bd), neighborMat, bx, bh / 2, bz);
    addM(group, reg, new THREE.BoxGeometry(bw + 0.25, 0.35, bd + 0.25), plasterMat, bx, bh + 0.18, bz);
  });

  // 14 Varied Exterior Trees framing the Jabalpur urban daylight view
  const barkMat = reg.trackMaterial(new THREE.MeshStandardMaterial({ color: 0x523f30, roughness: 0.92 }));
  const foliageMat = reg.trackMaterial(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.82 }));
  const eTrunk = new THREE.InstancedMesh(reg.trackGeometry(new THREE.CylinderGeometry(0.12, 0.2, 1, 8)), barkMat, 14);
  const eCrown = new THREE.InstancedMesh(reg.trackGeometry(new THREE.DodecahedronGeometry(1, 1)), foliageMat, 14);
  const cObj = new THREE.Color();
  for (let i = 0; i < 14; i++) {
    const tx = -13.4 - (i % 3) * 1.9;
    const tz = -33.2 + i * 1.5;
    const th = 4.2 + (i % 4) * 0.9;
    dObj.position.set(tx, th * 0.26, tz); dObj.rotation.set(0, 0, 0); dObj.scale.set(1, th * 0.52, 1); dObj.updateMatrix();
    eTrunk.setMatrixAt(i, dObj.matrix);
    const cr = 1.35 + (i % 3) * 0.3;
    dObj.position.set(tx, th * 0.54 + cr * 0.35, tz); dObj.rotation.set(0, i * 0.8, 0); dObj.scale.set(cr, cr * 0.8, cr); dObj.updateMatrix();
    eCrown.setMatrixAt(i, dObj.matrix);
    cObj.setHex([0x4c7b38, 0x5e8e3f, 0x456e33, 0x6f9e46][i % 4]);
    eCrown.setColorAt(i, cObj);
  }
  eTrunk.instanceMatrix.needsUpdate = true;
  eCrown.instanceMatrix.needsUpdate = true;
  if (eCrown.instanceColor) eCrown.instanceColor.needsUpdate = true;
  group.add(eTrunk, eCrown);

  // =========================================================================
  // 2) REAL CLIENT PRESENTATION LOUNGE (WEST SUNLIT AREA x = -6.0, z = -24.0)
  // =========================================================================
  const lounge = new THREE.Group();
  lounge.position.set(-6.0, 0, -24.0);
  group.add(lounge);

  const rugMat = reg.trackMaterial(new THREE.MeshStandardMaterial({ color: 0xa4998b, roughness: 0.96, metalness: 0 }));
  const sofaLinen = reg.trackMaterial(new THREE.MeshStandardMaterial({ color: 0xdcd3c6, roughness: 0.88, metalness: 0 }));
  const pillowMat = reg.trackMaterial(new THREE.MeshStandardMaterial({ color: 0x6b6054, roughness: 0.9 }));
  const chairLeather = reg.trackMaterial(new THREE.MeshStandardMaterial({ color: 0x6c4830, roughness: 0.52, metalness: 0.04 }));

  addM(lounge, reg, new THREE.BoxGeometry(3.2, 0.016, 4.6), rugMat, 0, 0.018, 0);
  // 3-seater oatmeal linen sofa backed near window facing +X toward the 10-storey scale model
  addM(lounge, reg, new THREE.BoxGeometry(0.92, 0.36, 2.55), sofaLinen, -0.95, 0.25, 0, 0, 0, 0, true);
  addM(lounge, reg, new THREE.BoxGeometry(0.18, 0.48, 2.55), sofaLinen, -1.32, 0.62, 0, 0, 0, 0, true);
  addM(lounge, reg, new THREE.BoxGeometry(0.92, 0.34, 0.16), sofaLinen, -0.95, 0.54, -1.2);
  addM(lounge, reg, new THREE.BoxGeometry(0.92, 0.34, 0.16), sofaLinen, -0.95, 0.54, 1.2);
  addM(lounge, reg, new THREE.BoxGeometry(0.12, 0.36, 0.4), pillowMat, -1.1, 0.56, -0.88, 0, 0.22, -0.18);
  addM(lounge, reg, new THREE.BoxGeometry(0.12, 0.36, 0.4), pillowMat, -1.1, 0.56, 0.88, 0, -0.22, -0.18);
  // 2 complementary saddle-leather & walnut designer lounge chairs flanking the table
  [-1.48, 1.48].forEach((cz, idx) => {
    const ch = new THREE.Group();
    ch.position.set(0.28, 0, cz);
    ch.rotation.y = idx === 0 ? -0.35 : Math.PI + 0.35;
    lounge.add(ch);
    addM(ch, reg, new THREE.BoxGeometry(0.76, 0.14, 0.72), chairLeather, 0, 0.38, 0, 0, 0, 0, true);
    addM(ch, reg, new THREE.BoxGeometry(0.76, 0.42, 0.1), chairLeather, 0, 0.62, -0.32, -0.15, 0, 0, true);
    addM(ch, reg, new THREE.BoxGeometry(0.06, 0.34, 0.64), walnutMat, -0.39, 0.18, 0);
    addM(ch, reg, new THREE.BoxGeometry(0.06, 0.34, 0.64), walnutMat, 0.39, 0.18, 0);
  });
  // Large travertine & dark-bronze architectural coffee table
  addM(lounge, reg, new THREE.BoxGeometry(0.88, 0.055, 1.48), mats.travertine, 0.28, 0.41, 0, 0, 0, 0, true);
  addM(lounge, reg, new THREE.BoxGeometry(0.82, 0.38, 1.32), darkBronzeMat, 0.28, 0.19, 0, 0, 0, 0, true);
  addM(lounge, reg, new THREE.BoxGeometry(0.32, 0.03, 0.42), mats.softBeigeFabric, 0.28, 0.455, -0.25, 0, 0.15, 0);
  // Side walnut table & brass architectural lamp
  addM(lounge, reg, new THREE.CylinderGeometry(0.28, 0.28, 0.04, 24), walnutMat, -0.95, 0.56, 1.65);
  addM(lounge, reg, new THREE.CylinderGeometry(0.08, 0.12, 0.54, 16), champagneMat, -0.95, 0.27, 1.65);
  addM(lounge, reg, new THREE.SphereGeometry(0.14, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), champagneMat, -0.95, 0.86, 1.65);
  addM(lounge, reg, new THREE.CylinderGeometry(0.012, 0.014, 0.28, 10), champagneMat, -0.95, 0.72, 1.65);

  // Indoor architectural plants framing window & rear corners
  addIndoorPlanter(group, reg, -8.35, -16.8, 1.05);
  addIndoorPlanter(group, reg, -8.35, -31.2, 1.1);
  addIndoorPlanter(group, reg, 8.3, -15.6, 1.05);
  addIndoorPlanter(group, reg, 8.3, -32.2, 1.0);

  // =========================================================================
  // 3) PHYSICAL 10-STOREY ARCHITECTURAL SCALE MODEL ISLAND (0, 0, -24.0)
  // =========================================================================
  const tableR = 2.68;
  const tableH = 0.88;
  addM(group, reg, new THREE.CylinderGeometry(tableR + 0.12, tableR + 0.16, 0.075, 72), darkBronzeMat, 0, 0.0375, centerZ);
  addM(group, reg, new THREE.TorusGeometry(tableR + 0.08, 0.012, 8, 72), warmStripMat, 0, 0.078, centerZ, Math.PI / 2, 0, 0);
  addM(group, reg, new THREE.CylinderGeometry(tableR, tableR + 0.04, tableH - 0.08, 72), walnutMat, 0, 0.08 + (tableH - 0.08) / 2, centerZ, 0, 0, 0, true);
  addM(group, reg, new THREE.CylinderGeometry(tableR + 0.035, tableR + 0.04, 0.04, 72), darkBronzeMat, 0, tableH + 0.02, centerZ);
  addM(group, reg, new THREE.TorusGeometry(tableR + 0.038, 0.012, 10, 72), champagneMat, 0, tableH + 0.04, centerZ, Math.PI / 2, 0, 0);

  // Minimal front brass-trimmed scale model plaque facing +Z
  const plaqueTex = createModelPlaqueTex(reg);
  addM(group, reg, new THREE.BoxGeometry(1.18, 0.34, 0.04), champagneMat, 0, 0.5, centerZ + tableR + 0.02);
  addM(group, reg, new THREE.PlaneGeometry(1.12, 0.28), reg.trackMaterial(new THREE.MeshStandardMaterial({ map: plaqueTex, emissive: 0xffe4b8, emissiveMap: plaqueTex, emissiveIntensity: 0.28, roughness: 0.45 })), 0, 0.5, centerZ + tableR + 0.045);

  // Low frameless crystal-clear protective glass rim (NO heavy brown bars or cyan neon!)
  addM(group, reg, new THREE.CylinderGeometry(tableR - 0.05, tableR - 0.05, 0.58, 72, 1, true), pedestalGlassMat, 0, tableH + 0.04 + 0.29, centerZ);
  addM(group, reg, new THREE.TorusGeometry(tableR - 0.05, 0.006, 8, 72), champagneMat, 0, tableH + 0.62, centerZ, Math.PI / 2, 0, 0);

  const maquetteTurntable = new THREE.Group();
  maquetteTurntable.position.set(0, tableH + 0.04, centerZ);
  group.add(maquetteTurntable);

  const siteTex = createSiteBaseTexture(reg);
  addM(maquetteTurntable, reg, new THREE.CircleGeometry(tableR - 0.08, 72), reg.trackMaterial(new THREE.MeshStandardMaterial({ map: siteTex, roughness: 0.78, metalness: 0.04 })), 0, 0.003, 0, -Math.PI / 2, 0, 0);

  // Physical PBR Facade Materials for the 10-Storey Hero Tower & Neighboring Context
  const heroFacadeTex = createScaleFacadeTex(reg, '#eae0d2', '#c8b498', '#334250', '#ffdca0', 6, 8);
  const heroFacadeMat = reg.trackMaterial(new THREE.MeshStandardMaterial({ map: heroFacadeTex, roughness: 0.52, metalness: 0.14, emissive: 0xffe0b0, emissiveMap: heroFacadeTex, emissiveIntensity: 0.14 }));
  const contextTex = createScaleFacadeTex(reg, '#d8cebf', '#b8ab98', '#3c4955', '#ffd89a', 5, 5);
  const contextMat = reg.trackMaterial(new THREE.MeshStandardMaterial({ map: contextTex, roughness: 0.66, metalness: 0.06, emissive: 0xffe0b2, emissiveMap: contextTex, emissiveIntensity: 0.08 }));
  const slabIvoryMat = reg.trackMaterial(new THREE.MeshStandardMaterial({ color: 0xefe7da, roughness: 0.62 }));
  const poolMat = reg.trackMaterial(new THREE.MeshStandardMaterial({ color: 0x3589ad, roughness: 0.08, metalness: 0.35, envMapIntensity: 1.4 }));
  const glassRailMat = reg.trackMaterial(new THREE.MeshStandardMaterial({ color: 0xaecfe3, transparent: true, opacity: 0.45, roughness: 0.12, metalness: 0.4 }));
  const lawnPatchMat = reg.trackMaterial(new THREE.MeshStandardMaterial({ color: 0x4b6c3e, roughness: 0.9 }));

  // HERO 10-STOREY BUILDING (Podium + 7 Articulated Balcony Levels + Sky Deck Pergola & Pool!)
  const hero = new THREE.Group();
  maquetteTurntable.add(hero);
  // Floors 1-2 Podium Lobby & Drop-Off Canopy
  addM(hero, reg, new THREE.BoxGeometry(0.96, 0.22, 0.78), darkBronzeMat, 0, 0.11, 0, 0, 0, 0, true);
  addM(hero, reg, new THREE.BoxGeometry(0.92, 0.18, 0.74), heroFacadeMat, 0, 0.13, 0);
  addM(hero, reg, new THREE.BoxGeometry(0.46, 0.025, 0.22), champagneMat, 0, 0.17, 0.44);
  // Floors 3-9 Shaft + Projecting Slab Balconies + Glass Balustrades
  addM(hero, reg, new THREE.BoxGeometry(0.76, 1.08, 0.58), heroFacadeMat, 0, 0.22 + 0.54, 0, 0, 0, 0, true);
  for (let fl = 1; fl <= 8; fl++) {
    const fy = 0.22 + fl * 0.135;
    const ext = fl % 2 === 0 ? 0.055 : 0.028;
    addM(hero, reg, new THREE.BoxGeometry(0.76 + ext * 2, 0.018, 0.58 + ext * 2), slabIvoryMat, 0, fy, 0);
    if (fl < 8) {
      addM(hero, reg, new THREE.BoxGeometry(0.76 + ext * 2.02, 0.026, 0.008), glassRailMat, 0, fy + 0.022, 0.29 + ext);
      addM(hero, reg, new THREE.BoxGeometry(0.76 + ext * 2.02, 0.026, 0.008), glassRailMat, 0, fy + 0.022, -0.29 - ext);
    }
  }
  // Vertical Champagne-Gold Architectural Fin Louvers
  [-0.28, 0.28].forEach((fx) => addM(hero, reg, new THREE.BoxGeometry(0.022, 1.08, 0.62), champagneMat, fx, 0.76, 0));
  // Floor 10 Rooftop Sky Deck: Timber Pergola, Infinity Plunge Pool, Turf & Elevator Core
  addM(hero, reg, new THREE.BoxGeometry(0.84, 0.032, 0.66), slabIvoryMat, 0, 1.316, 0);
  addM(hero, reg, new THREE.BoxGeometry(0.28, 0.14, 0.26), darkBronzeMat, -0.18, 1.4, -0.1);
  addM(hero, reg, new THREE.BoxGeometry(0.32, 0.018, 0.26), walnutMat, -0.16, 1.49, 0.14);
  addM(hero, reg, new THREE.BoxGeometry(0.28, 0.014, 0.24), poolMat, 0.22, 1.34, 0.1);
  addM(hero, reg, new THREE.BoxGeometry(0.26, 0.014, 0.2), lawnPatchMat, 0.22, 1.34, -0.16);

  // 4 Realistic Mid-Rise Surrounding Neighbor Buildings on the site board
  [
    { x: -1.48, z: -0.58, w: 0.44, h: 0.72, d: 0.36, ry: 0.25 },
    { x: 1.52, z: -0.52, w: 0.42, h: 0.58, d: 0.38, ry: -0.18 },
    { x: -1.42, z: 0.72, w: 0.46, h: 0.52, d: 0.34, ry: -0.28 },
    { x: 1.46, z: 0.68, w: 0.44, h: 0.66, d: 0.36, ry: 0.22 },
  ].forEach((nb) => {
    const ng = new THREE.Group();
    ng.position.set(nb.x, 0, nb.z);
    ng.rotation.y = nb.ry;
    maquetteTurntable.add(ng);
    addM(ng, reg, new THREE.BoxGeometry(nb.w + 0.06, 0.06, nb.d + 0.06), darkBronzeMat, 0, 0.03, 0);
    addM(ng, reg, new THREE.BoxGeometry(nb.w, nb.h, nb.d), contextMat, 0, 0.06 + nb.h / 2, 0, 0, 0, 0, true);
    addM(ng, reg, new THREE.BoxGeometry(nb.w + 0.03, 0.025, nb.d + 0.03), slabIvoryMat, 0, 0.06 + nb.h + 0.012, 0);
    addM(ng, reg, new THREE.BoxGeometry(nb.w * 0.48, 0.055, nb.d * 0.46), darkBronzeMat, 0, 0.06 + nb.h + 0.048, 0);
  });

  // Sculpted Reflecting Court Pool + Timber Footbridge in South Sector
  addM(maquetteTurntable, reg, new THREE.BoxGeometry(0.92, 0.016, 0.42), slabIvoryMat, 0, 0.008, 1.56);
  addM(maquetteTurntable, reg, new THREE.BoxGeometry(0.8, 0.012, 0.3), poolMat, 0, 0.024, 1.56);
  addM(maquetteTurntable, reg, new THREE.BoxGeometry(0.16, 0.022, 0.36), walnutMat, 0, 0.032, 1.56);

  // 36 Instanced Multi-Puff Natural Botanical Trees (zero primitive green spheres!)
  const treeMat = reg.trackMaterial(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.86 }));
  const trunkInst = new THREE.InstancedMesh(reg.trackGeometry(new THREE.CylinderGeometry(0.007, 0.01, 0.065, 6)), walnutMat, 36);
  const puffA = new THREE.InstancedMesh(reg.trackGeometry(new THREE.DodecahedronGeometry(1, 0)), treeMat, 36);
  const puffB = new THREE.InstancedMesh(reg.trackGeometry(new THREE.DodecahedronGeometry(1, 0)), treeMat, 36);
  const treePalette = [0x3d6338, 0x48703f, 0x355832, 0x527a44, 0xb87349];
  for (let i = 0; i < 36; i++) {
    const a = (i / 36) * Math.PI * 2 + 0.14;
    const rad = i % 3 === 0 ? 1.32 : i % 3 === 1 ? 1.88 : 2.38;
    const tx = Math.cos(a) * rad, tz = Math.sin(a) * rad;
    const r = 0.055 + (i % 4) * 0.008;
    dObj.position.set(tx, 0.032, tz); dObj.rotation.set(0, 0, 0); dObj.scale.setScalar(1); dObj.updateMatrix();
    trunkInst.setMatrixAt(i, dObj.matrix);
    cObj.setHex(treePalette[i % 9 === 0 ? 4 : i % 4]);
    dObj.position.set(tx, 0.072 + r * 0.42, tz); dObj.rotation.set(0.1, i * 0.7, 0); dObj.scale.set(r * 1.1, r * 0.72, r); dObj.updateMatrix();
    puffA.setMatrixAt(i, dObj.matrix); puffA.setColorAt(i, cObj);
    dObj.position.set(tx + r * 0.36, 0.068 + r * 0.5, tz - r * 0.22); dObj.scale.set(r * 0.7, r * 0.58, r * 0.7); dObj.updateMatrix();
    puffB.setMatrixAt(i, dObj.matrix); puffB.setColorAt(i, cObj.clone().offsetHSL(0.01, 0, 0.05));
  }
  [trunkInst, puffA, puffB].forEach((im) => {
    im.instanceMatrix.needsUpdate = true;
    if (im.instanceColor) im.instanceColor.needsUpdate = true;
    maquetteTurntable.add(im);
  });

  // 16 Instanced Warm Pinpoint Bollard Streetlamps
  const bPost = new THREE.InstancedMesh(reg.trackGeometry(new THREE.CylinderGeometry(0.006, 0.008, 0.085, 6)), darkBronzeMat, 16);
  const bBulb = new THREE.InstancedMesh(reg.trackGeometry(new THREE.SphereGeometry(0.014, 6, 6)), haloGlowMat, 16);
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const rad = i % 2 === 0 ? 0.94 : 2.26;
    dObj.position.set(Math.cos(a) * rad, 0.042, Math.sin(a) * rad); dObj.rotation.set(0, 0, 0); dObj.scale.setScalar(1); dObj.updateMatrix();
    bPost.setMatrixAt(i, dObj.matrix);
    dObj.position.set(Math.cos(a) * rad, 0.088, Math.sin(a) * rad); dObj.updateMatrix();
    bBulb.setMatrixAt(i, dObj.matrix);
  }
  bPost.instanceMatrix.needsUpdate = true; bBulb.instanceMatrix.needsUpdate = true;
  maquetteTurntable.add(bPost, bBulb);

  // 10 Subtle Metallic/Pearl Miniature Scale Cars cruising smoothly on the ring roads
  const carColors = [0xd8d2c8, 0x3b424c, 0x8d6c52, 0x26292e, 0xacb5be];
  const miniCars: Array<{ mesh: THREE.Mesh; radius: number; speed: number; offset: number; dir: 1 | -1 }> = [];
  for (let i = 0; i < 10; i++) {
    const dir: 1 | -1 = i % 2 === 0 ? 1 : -1;
    const radius = i % 2 === 0 ? 1.03 : 2.15;
    const car = new THREE.Mesh(
      reg.trackGeometry(new THREE.BoxGeometry(0.062, 0.022, 0.032)),
      reg.trackMaterial(new THREE.MeshStandardMaterial({ color: carColors[i % carColors.length], roughness: 0.34, metalness: 0.48 }))
    );
    car.position.y = 0.022;
    maquetteTurntable.add(car);
    miniCars.push({ mesh: car, radius, speed: (0.24 + (i % 3) * 0.07) * dir, offset: i * 0.64, dir });
  }

  // =========================================================================
  // 4) PHYSICALLY BALANCED WARM DAYLIGHT + ACCENT PRESENTATION LIGHTING
  // =========================================================================
  const windowDaylight = new THREE.RectAreaLight(0xffe9c7, 4.2, 16.5, 4.4);
  windowDaylight.position.set(-9.1, 2.55, centerZ);
  windowDaylight.lookAt(2.5, 0.8, centerZ);
  group.add(windowDaylight);

  const overheadWash = new THREE.RectAreaLight(0xfff5e6, 2.25, 8.2, 10.2);
  overheadWash.position.set(0, ceilingH - 0.14, centerZ);
  overheadWash.lookAt(0, 0, centerZ);
  group.add(overheadWash);

  const eastWallWash = new THREE.RectAreaLight(0xffe8c6, 1.65, 14.0, 2.6);
  eastWallWash.position.set(5.4, 2.6, centerZ);
  eastWallWash.lookAt(9.2, 2.4, centerZ);
  group.add(eastWallWash);

  const modelKey = new THREE.PointLight(0xffe6bf, 11.5, 12, 2.0);
  modelKey.position.set(0, 3.25, centerZ + 0.6);
  group.add(modelKey);

  const archSpot = new THREE.SpotLight(0xfff0da, 14, 12, Math.PI / 5, 0.9, 1.8);
  archSpot.position.set(-2.2, 4.2, -19.2);
  archSpot.target.position.set(-2.98, 1.4, -23.15);
  group.add(archSpot, archSpot.target);

  const coupleSpot = new THREE.SpotLight(0xffe8cc, 13, 12, Math.PI / 5, 0.9, 1.8);
  coupleSpot.position.set(2.0, 4.2, -19.2);
  coupleSpot.target.position.set(2.8, 1.4, -22.9);
  group.add(coupleSpot, coupleSpot.target);

  return { group, maquetteTurntable, miniCars };
}
