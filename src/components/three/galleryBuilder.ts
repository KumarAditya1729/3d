import * as THREE from 'three';
import { ArchitecturalMaterials, ResourceRegistry } from './materials';
import {
  FurnitureAssetLibrary,
  buildReceptionGuestChair,
} from './furniture';
import { HumanGender, HumanPose, RocketboxAvatarId, RocketboxClipName } from './humans';
import { buildJabalpurExperience, JabalpurFilterCategory } from './jabalpurExperience';
import { buildScaleModelLounge } from './scaleModelLounge';
import { buildLivingSuite } from './livingSuite';
import { buildSkyPavilion } from './skyPavilion';
import { isLowBandwidth } from '../../utils/network';

export interface GalleryHumanAnchor {
  gender: HumanGender;
  pose: HumanPose;
  x: number;
  y: number;
  z: number;
  rotY: number;
  avatarId?: RocketboxAvatarId;
  clip?: RocketboxClipName;
  lod?: 'high' | 'mid';
  smile?: number;
  conversing?: boolean;
  talkOffset?: number;
  outfitTint?: number;
  path?: Array<[number, number]>;
  speed?: number;
}

export interface GalleryVideoEntry {
  url: string;
  video: HTMLVideoElement;
  texture: THREE.VideoTexture;
  ready: boolean;
  started: boolean;
}

export interface GalleryMechanismState {
  chandelierLevel: 'bright' | 'dim' | 'off';
  fanSpeed: 0 | 1 | 2;
  tvChannel: number;
  wallMode: 'auto' | 'open' | 'closed';
}

export interface BuiltArchitecturalGallery {
  root: THREE.Group;
  starfieldPoints: THREE.Points;
  slidingFrames: Array<{
    group: THREE.Group;
    trolley: THREE.Group;
    baseZ: number;
    phase: number;
    screenMat: THREE.MeshStandardMaterial;
    videoIndex: number;
  }>;
  maquetteTurntable: THREE.Group;
  chandelierGroup: THREE.Group;
  chandelierLight: THREE.PointLight;
  chandelierGlowMats: THREE.MeshStandardMaterial[];
  fanGroup: THREE.Group;
  tvScreenMat: THREE.MeshStandardMaterial;
  louvers: THREE.Mesh[];
  pocketDoor: THREE.Group;
  starCoreGroup: THREE.Group;
  starHaloSprite: THREE.Sprite;
  galaxyGroup: THREE.Group;
  videos: GalleryVideoEntry[];
  humanAnchors: GalleryHumanAnchor[];
  jabalpurPickables: THREE.Object3D[];
  setJabalpurHighlight: (selectedId: string | null, category: JabalpurFilterCategory) => void;
  getJabalpurWorldFocus: (exhibitId: string, out: THREE.Vector3) => boolean;
  attachGltfProps: (lib: FurnitureAssetLibrary) => void;
  setVideosActive: (active: boolean) => void;
  update: (
    timeSec: number,
    dt: number,
    progress: number,
    mech: GalleryMechanismState,
    reduced: boolean,
    pauseMaquetteSpin?: boolean,
    pauseJabalpurSpin?: boolean
  ) => void;
  evaluateCamera: (
    progress: number,
    lookYawOffset: number,
    lookPitchOffset: number,
    outPos: THREE.Vector3,
    outLook: THREE.Vector3,
    lateralOffset?: number
  ) => { fov: number; bloomBoost: number; warpIntensity: number };
  disposeVideos: () => void;
}

/**
 * Collision-aware camera clamping inside the 5-zone studio floor plan.
 * Keeps camera inside wall faces and outside the Reception desk, chairs, Scale Model drum, and Living Suite sofa.
 */
export function clampGalleryPosition(pos: THREE.Vector3): THREE.Vector3 {
  const z = pos.z;
  let x = pos.x;

  // Room lateral wall clearances (0.65m shoulder buffer from inner wall faces)
  if (z >= 11.4) {
    // Zone 1: Reception (inner walls x = -6.32 .. +7.42)
    x = THREE.MathUtils.clamp(x, -5.55, 6.65);
    // Avoid entering Reception Desk (-3.51..+1.11, 15.07..16.13)
    if (z > 14.55 && z < 16.55 && x > -3.95 && x < 1.55) {
      x = pos.x < -1.2 ? -3.95 : 1.55;
    }
    // Avoid colliding with seated client chairs
    [
      [-2.42, 17.08],
      [0.22, 17.08],
    ].forEach(([cx, cz]) => {
      const dx = x - cx;
      const dz = z - cz;
      const d = Math.hypot(dx, dz);
      const minR = 0.85;
      if (d < minR && d > 0.001) {
        x = cx + (dx / d) * minR;
      }
    });
  } else if (z > -12.65) {
    // Zone 2: Jabalpur Architectural Experience Gallery (clears credenzas, benches, rear mural wall & Central Island!)
    x = THREE.MathUtils.clamp(x, -2.85, 5.05);
    const dx = x - 1.09;
    const dz = z + 2.5;
    const dist = Math.hypot(dx, dz);
    const minIslandR = 3.22;
    if (dist < minIslandR && dist > 0.001) {
      x = 1.09 + (dx / dist) * minIslandR;
      pos.z = -2.5 + (dz / dist) * minIslandR;
    }
    // Keep clear of solid Reception brand wall at z = 12.6 except open archway (x = 4.12..5.96)
    if (pos.z < 13.05 && pos.z > 11.4 && (x < 4.12 || x > 5.96)) {
      pos.z = z >= 12.4 ? 13.05 : 11.4;
    }
    // Keep clear of the rear-left sunlit client lounge seating area (-1.35, -8.85)
    if (pos.z < -7.2 && pos.z > -10.4 && x < 0.65) {
      if (Math.abs(pos.z - -7.2) < Math.abs(0.65 - x)) pos.z = -7.2;
      else x = 0.65;
    }
    // Keep clear of freestanding front-right interactive kiosk at (2.31, -0.02)
    {
      const kx = x - 2.31;
      const kz = pos.z - (-0.02);
      const kd = Math.hypot(kx, kz);
      if (kd < 0.85 && kd > 0.001) {
        x = 2.31 + (kx / kd) * 0.85;
        pos.z = -0.02 + (kz / kd) * 0.85;
      }
    }
    // Solid rear feature mural wall at z = -12.45 (portal doorway open on x = 4.02..5.88)
    if (pos.z < -11.95 && pos.z > -12.75 && (x < 4.02 || x > 5.88)) {
      pos.z = z >= -12.45 ? -11.95 : -12.75;
    }
  } else if (z > -34.5) {
    // Zone 3: Scale Model Hall (inner walls x = -9.4 .. +9.4)
    x = THREE.MathUtils.clamp(x, -8.5, 8.5);
    // Push outside circular Scale Model table drum (r = 2.68m + 0.78m clearance)
    const dx = x;
    const dz = z + 24.0;
    const dist = Math.hypot(dx, dz);
    const minDrumR = 3.46;
    if (dist < minDrumR && dist > 0.001) {
      x = (dx / dist) * minDrumR;
      pos.z = -24.0 + (dz / dist) * minDrumR;
    }
    // Keep clear of the west sunlit presentation lounge sofa/table (-6.0, -24.0)
    if (pos.z > -26.4 && pos.z < -21.6 && x < -4.25) {
      x = -4.25;
    }
    // Solid Stage 03 rear wall at z = -34.8 except central brushed-bronze portal (x = -3.35..3.35)
    if (pos.z < -34.2 && (x < -3.35 || x > 3.35)) {
      pos.z = -34.2;
    }
  } else if (z > -54.8) {
    // Zone 4: Living Suite (left glass x = -5.85, right TV console x = +5.1)
    x = THREE.MathUtils.clamp(x, -5.25, 4.55);
    // Avoid clipping into L-shaped sectional sofa & marble coffee table
    if (z > -49.5 && z < -43.9 && x > -3.4 && x < -1.7) {
      x = -1.7;
    }
    if (z > -47.4 && z < -45.2 && x > -0.95 && x < 1.2) {
      x = 1.2;
    }
  } else {
    // Zone 5: Sky Pavilion open twilight terrace (z = -61.4..-77.6, keep outside Reflecting Pool r=4.45)
    x = THREE.MathUtils.clamp(x, -4.65, 4.65);
    const dx = x;
    const dz = z + 72.0;
    const d = Math.hypot(dx, dz);
    const minPoolR = 4.45;
    if (d < minPoolR && d > 0.001) {
      x = (dx / d) * minPoolR;
      pos.z = -72.0 + (dz / d) * minPoolR;
    }
  }

  pos.x = x;
  pos.y = THREE.MathUtils.clamp(pos.y, 1.35, 2.35);
  pos.z = THREE.MathUtils.clamp(pos.z, -77.6, 23.4);
  return pos;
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
  opts?: { castShadow?: boolean; receiveShadow?: boolean }
): THREE.Mesh {
  reg.trackGeometry(geo);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(x, y, z);
  mesh.rotation.set(rx, ry, rz);
  mesh.castShadow = opts?.castShadow ?? false;
  mesh.receiveShadow = opts?.receiveShadow ?? true;
  parent.add(mesh);
  return mesh;
}

function addContactShadow(
  parent: THREE.Object3D,
  reg: ResourceRegistry,
  shadowTex: THREE.Texture,
  x: number,
  z: number,
  radiusX: number,
  radiusZ: number,
  opacity = 0.56,
  y = 0.004
): THREE.Mesh {
  const mat = reg.trackMaterial(
    new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      opacity,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    })
  );
  const geo = reg.trackGeometry(new THREE.PlaneGeometry(radiusX * 2, radiusZ * 2));
  const m = new THREE.Mesh(geo, mat);
  m.rotation.x = -Math.PI / 2;
  m.position.set(x, y, z);
  m.renderOrder = 1;
  parent.add(m);
  return m;
}

function addInstancedDownlights(
  parent: THREE.Object3D,
  reg: ResourceRegistry,
  trimMat: THREE.Material,
  emitterMat: THREE.Material,
  positions: Array<[number, number, number]>
) {
  if (positions.length === 0) return;
  const trimGeo = reg.trackGeometry(new THREE.CylinderGeometry(0.115, 0.095, 0.04, 18));
  const bulbGeo = reg.trackGeometry(new THREE.CylinderGeometry(0.068, 0.068, 0.02, 16));
  const trims = new THREE.InstancedMesh(trimGeo, trimMat, positions.length);
  const bulbs = new THREE.InstancedMesh(bulbGeo, emitterMat, positions.length);
  const dummy = new THREE.Object3D();
  positions.forEach(([x, y, z], i) => {
    dummy.position.set(x, y, z);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.setScalar(1);
    dummy.updateMatrix();
    trims.setMatrixAt(i, dummy.matrix);
    dummy.position.set(x, y - 0.015, z);
    dummy.updateMatrix();
    bulbs.setMatrixAt(i, dummy.matrix);
  });
  trims.instanceMatrix.needsUpdate = true;
  bulbs.instanceMatrix.needsUpdate = true;
  parent.add(trims, bulbs);
}

function createVeinedMarbleTexture(
  reg: ResourceRegistry,
  baseHex: string,
  veinRgba: string,
  accentVeinRgba: string,
  seed: number,
  size = 1024
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, size, size);

    let rng = seed * 7919 + 104729;
    const rand = () => {
      rng = (rng * 16807) % 2147483647;
      return (rng - 1) / 2147483646;
    };

    // Soft mineral clouding patches
    for (let i = 0; i < 28; i++) {
      const cx = rand() * size;
      const cy = rand() * size;
      const r = size * (0.1 + rand() * 0.22);
      const g = ctx.createRadialGradient(cx, cy, 4, cx, cy, r);
      g.addColorStop(0, accentVeinRgba);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Sweeping organic geological diagonal veins + hairline branches
    const veinCount = 14;
    for (let v = 0; v < veinCount; v++) {
      ctx.strokeStyle = v % 3 === 0 ? accentVeinRgba : veinRgba;
      ctx.lineWidth = v % 3 === 0 ? 3.2 : 1.1 + rand() * 1.6;
      ctx.beginPath();
      let x = -size * 0.1 + rand() * size * 1.1;
      let y = rand() * size * 0.25;
      ctx.moveTo(x, y);
      const steps = 18;
      for (let s = 1; s <= steps; s++) {
        x += (rand() - 0.34) * (size * 0.11);
        y += (size / steps) * (0.78 + rand() * 0.42);
        ctx.lineTo(x, y);
      }
      ctx.stroke();

      // Secondary branching hairline vein
      if (v % 2 === 0) {
        ctx.lineWidth = 0.7;
        ctx.beginPath();
        let bx = rand() * size;
        let by = rand() * size;
        ctx.moveTo(bx, by);
        for (let b = 0; b < 8; b++) {
          bx += (rand() - 0.25) * 65;
          by += (rand() - 0.35) * 72;
          ctx.lineTo(bx, by);
        }
        ctx.stroke();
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

function createServicePanelTexture(reg: ResourceRegistry): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 1536;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const bg = ctx.createLinearGradient(0, 0, 0, 1536);
    bg.addColorStop(0, '#171310');
    bg.addColorStop(0.5, '#110e0c');
    bg.addColorStop(1, '#16120f');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 1024, 1536);

    ctx.strokeStyle = 'rgba(232, 190, 118, 0.44)';
    ctx.lineWidth = 5;
    ctx.strokeRect(32, 32, 960, 1472);

    const items = [
      { title: 'Architecture', icon: 'building' },
      { title: 'Interiors', icon: 'sofa' },
      { title: 'Master Planning', icon: 'grid' },
      { title: 'Design Tech (AR/VR)', icon: 'cube' },
    ];
    items.forEach((it, idx) => {
      const cy = 256 + idx * 340;
      ctx.strokeStyle = '#e8c474';
      ctx.lineWidth = 5;
      const ix = 140;
      ctx.strokeRect(ix - 50, cy - 50, 100, 100);
      if (it.icon === 'building') {
        ctx.strokeRect(ix - 26, cy - 26, 26, 56);
        ctx.strokeRect(ix + 4, cy - 12, 22, 42);
      } else if (it.icon === 'sofa') {
        ctx.strokeRect(ix - 30, cy - 4, 60, 26);
        ctx.strokeRect(ix - 30, cy - 24, 60, 20);
      } else if (it.icon === 'grid') {
        ctx.beginPath();
        ctx.moveTo(ix, cy - 34); ctx.lineTo(ix, cy + 34);
        ctx.moveTo(ix - 34, cy); ctx.lineTo(ix + 34, cy);
        ctx.stroke();
      } else {
        ctx.strokeRect(ix - 24, cy - 24, 48, 48);
        ctx.beginPath(); ctx.arc(ix, cy, 10, 0, Math.PI * 2); ctx.stroke();
      }

      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#fbf6ee';
      ctx.font = '600 58px "Manrope", sans-serif';
      ctx.fillText(it.title, 240, cy);

      if (idx < items.length - 1) {
        ctx.strokeStyle = 'rgba(232, 190, 118, 0.26)';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(88, cy + 168);
        ctx.lineTo(936, cy + 168);
        ctx.stroke();
      }
    });
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return reg.trackTexture(tex);
}

function createTransparentWordmarkTexture(
  reg: ResourceRegistry,
  title: string,
  subtitle: string,
  color: string,
  subColor: string,
  glowBlur = 0
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 2048;
  canvas.height = 600;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    if (glowBlur > 0) {
      ctx.shadowColor = 'rgba(235, 188, 102, 0.55)';
      ctx.shadowBlur = glowBlur;
    } else {
      ctx.shadowBlur = 0;
    }
    ctx.fillStyle = color;
    ctx.font = '600 242px "Outfit", "Manrope", "Helvetica Neue", sans-serif';
    ctx.fillText(title, 1024, 240);
    ctx.shadowBlur = 0;
    ctx.fillStyle = subColor;
    ctx.font = '600 54px "JetBrains Mono", "Manrope", sans-serif';
    ctx.fillText(subtitle, 1024, 446);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.generateMipmaps = false;
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  return reg.trackTexture(tex);
}

function createSideMilestonesTexture(reg: ResourceRegistry): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 768;
  canvas.height = 1536;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, 768, 1536);
    // Honest real Incredoo stats from src/data/incredoo.ts
    const stats = [
      ['12', 'Portfolio Works'],
      ['10', 'Cities · India & UAE'],
      ['Est. 2016', 'Jabalpur Studio'],
      ['360°', 'AR / VR Suite'],
    ];
    ctx.textAlign = 'left';
    stats.forEach(([num, lbl], i) => {
      const y = 230 + i * 340;
      ctx.fillStyle = 'rgba(10, 9, 8, 0.72)';
      ctx.font = '600 132px "Outfit", "Georgia", serif';
      ctx.fillText(num, 80, y + 4);
      ctx.fillStyle = '#fcf8f0';
      ctx.fillText(num, 76, y);
      ctx.fillStyle = 'rgba(10, 9, 8, 0.72)';
      ctx.font = '500 56px "Manrope", sans-serif';
      ctx.fillText(lbl, 82, y + 100);
      ctx.fillStyle = '#f3e4cb';
      ctx.fillText(lbl, 80, y + 96);
      if (i < stats.length - 1) {
        ctx.strokeStyle = 'rgba(232, 196, 124, 0.42)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(76, y + 168);
        ctx.lineTo(590, y + 168);
        ctx.stroke();
      }
    });
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return reg.trackTexture(tex);
}

function createCredentialPlaqueTexture(reg: ResourceRegistry): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 1280;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#110f0d';
    ctx.fillRect(0, 0, 1024, 1280);
    ctx.strokeStyle = '#e5c174';
    ctx.lineWidth = 18;
    ctx.strokeRect(42, 42, 940, 1196);
    ctx.strokeStyle = 'rgba(229,193,116,0.45)';
    ctx.lineWidth = 4;
    ctx.strokeRect(82, 82, 860, 1116);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#e5c174';
    ctx.font = '600 58px "JetBrains Mono", monospace';
    ctx.fillText('STUDIO CHARTER', 512, 288);
    ctx.fillStyle = '#fcf8f0';
    ctx.font = 'italic 600 156px "Georgia", serif';
    ctx.fillText('Est. 2016', 512, 560);
    ctx.fillStyle = '#e8c474';
    ctx.font = '600 72px "Outfit", sans-serif';
    ctx.fillText('INCREDOO', 512, 760);
    ctx.fillStyle = '#efe5d4';
    ctx.font = '500 48px "Manrope", sans-serif';
    ctx.fillText('Jabalpur · India', 512, 880);
    ctx.fillText('Architecture & Interiors', 512, 964);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return reg.trackTexture(tex);
}

function addMiniVitrine(
  parent: THREE.Object3D,
  reg: ResourceRegistry,
  x: number,
  y: number,
  z: number,
  rotY: number,
  seed: number,
  glassMat: THREE.Material,
  baseMat: THREE.Material,
  towerMat: THREE.Material,
  glowMat: THREE.Material
) {
  const vg = new THREE.Group();
  vg.position.set(x, y, z);
  vg.rotation.y = rotY;
  parent.add(vg);

  // Dark obsidian base plinth + subtle recessed warm rim glow
  addBox(vg, reg, new THREE.BoxGeometry(0.92, 0.06, 0.42), baseMat, 0, 0.03, 0);
  addBox(vg, reg, new THREE.BoxGeometry(0.84, 0.015, 0.34), glowMat, 0, 0.065, 0);

  // Glowing white/gold miniature skyscraper cluster inside low-iron glass case
  const towers = [
    [-0.24, -0.02, 0.14, 0.12, 0.21 + (seed % 2) * 0.04],
    [-0.08, 0.03, 0.16, 0.14, 0.28 + ((seed + 1) % 3) * 0.03],
    [0.1, -0.03, 0.13, 0.13, 0.19 + (seed % 3) * 0.04],
    [0.24, 0.02, 0.14, 0.12, 0.14 + ((seed + 2) % 2) * 0.05],
  ];
  towers.forEach(([tx, tz, tw, td, th]) => {
    addBox(vg, reg, new THREE.BoxGeometry(tw, th, td), towerMat, tx, 0.07 + th * 0.5, tz);
    addBox(vg, reg, new THREE.BoxGeometry(tw + 0.01, 0.012, td + 0.01), glowMat, tx, 0.07 + th + 0.006, tz);
  });

  // Low-iron clear glass display hood
  addBox(vg, reg, new THREE.BoxGeometry(0.9, 0.42, 0.4), glassMat, 0, 0.27, 0, 0, 0, 0, {
    castShadow: false,
    receiveShadow: false,
  });
}

function addRibbedCeramicPlanter(
  parent: THREE.Object3D,
  reg: ResourceRegistry,
  x: number,
  z: number,
  potMat: THREE.Material,
  soilMat: THREE.Material
) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  parent.add(g);

  // Tapered ceramic planter drum
  addBox(g, reg, new THREE.CylinderGeometry(0.32, 0.24, 0.56, 22), potMat, 0, 0.28, 0);
  addBox(g, reg, new THREE.CylinderGeometry(0.29, 0.29, 0.03, 18), soilMat, 0, 0.555, 0);

  // Lush broad-leaf indoor architectural palm/monstera fronds
  const frondMatA = reg.trackMaterial(new THREE.MeshStandardMaterial({ color: 0x355e31, roughness: 0.74, side: THREE.DoubleSide }));
  const frondMatB = reg.trackMaterial(new THREE.MeshStandardMaterial({ color: 0x4b7739, roughness: 0.7, side: THREE.DoubleSide }));
  const leafGeo = reg.trackGeometry(new THREE.SphereGeometry(0.22, 8, 6));
  for (let i = 0; i < 11; i++) {
    const a = (i / 11) * Math.PI * 2 + 0.15;
    const h = 0.78 + (i % 3) * 0.2;
    const rad = 0.18 + (i % 2) * 0.16;
    const leaf = new THREE.Mesh(leafGeo, i % 2 === 0 ? frondMatA : frondMatB);
    leaf.position.set(Math.cos(a) * rad, h, Math.sin(a) * rad);
    leaf.scale.set(0.65, 0.18, 1.45);
    leaf.rotation.set(0.45, -a + Math.PI / 2, (i % 2 === 0 ? 1 : -1) * 0.22);
    g.add(leaf);
  }
}

function createStarSpriteTexture(reg: ResourceRegistry): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(size / 2, size / 2, 1, size / 2, size / 2, size / 2);
    grad.addColorStop(0.0, 'rgba(255, 255, 255, 1)');
    grad.addColorStop(0.22, 'rgba(255, 236, 200, 0.85)');
    grad.addColorStop(0.55, 'rgba(230, 184, 92, 0.28)');
    grad.addColorStop(1.0, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return reg.trackTexture(tex);
}

export function buildArchitecturalGallery(
  mats: ArchitecturalMaterials,
  reg: ResourceRegistry,
  lib: FurnitureAssetLibrary
): BuiltArchitecturalGallery {
  const root = new THREE.Group();

  // High-altitude twilight canopy stars (strictly y >= 24m outside building rooms so interiors stay spotless)
  const starSprite = createStarSpriteTexture(reg);
  const ambientStarCount = 420;
  const ambientPos = new Float32Array(ambientStarCount * 3);
  for (let i = 0; i < ambientStarCount; i++) {
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(1 - Math.random() * 0.72);
    const r = 110 + Math.random() * 60;
    ambientPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    ambientPos[i * 3 + 1] = 24 + Math.abs(r * Math.cos(phi)) * 0.75;
    ambientPos[i * 3 + 2] = -72 + r * Math.sin(phi) * Math.sin(theta);
  }
  const ambientGeo = reg.trackGeometry(new THREE.BufferGeometry());
  ambientGeo.setAttribute('position', new THREE.BufferAttribute(ambientPos, 3));
  const ambientMat = reg.trackMaterial(
    new THREE.PointsMaterial({
      size: 0.42,
      map: starSprite,
      transparent: true,
      opacity: 0.36,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      color: 0xffe8c8,
    })
  );
  const starfieldPoints = new THREE.Points(ambientGeo, ambientMat);

  // Dedicated gallery architectural materials (honed basalt-stone floor with micro-imperfection roughness + neutral limestone travertine)
  const galleryFloorRough = reg.trackTexture(mats.imperfectionRoughMap.clone());
  galleryFloorRough.repeat.set(4.5, 4.5);
  galleryFloorRough.needsUpdate = true;

  const galleryFloorMat = reg.trackMaterial(mats.darkMarble.clone());
  galleryFloorMat.color.setHex(0x2f3237);
  galleryFloorMat.roughness = 0.56;
  galleryFloorMat.roughnessMap = galleryFloorRough;
  galleryFloorMat.metalness = 0.08;
  galleryFloorMat.envMapIntensity = 0.52;

  const galleryWallMat = reg.trackMaterial(mats.darkMarble.clone());
  galleryWallMat.color.setHex(0x1f1f24);
  galleryWallMat.roughness = 0.84;
  galleryWallMat.roughnessMap = mats.imperfectionRoughMap;
  galleryWallMat.metalness = 0.04;
  galleryWallMat.envMapIntensity = 0.28;

  const galleryTravertine = reg.trackMaterial(mats.travertine.clone());
  galleryTravertine.color.setHex(0xe2d8cc);
  galleryTravertine.roughness = 0.64;
  galleryTravertine.metalness = 0.02;
  galleryTravertine.envMapIntensity = 0.44;

  const recChairLeatherMat = reg.trackMaterial(mats.camelLeather.clone());
  recChairLeatherMat.color.setHex(0x63402e);
  recChairLeatherMat.roughness = 0.45;
  recChairLeatherMat.metalness = 0.05;
  recChairLeatherMat.envMapIntensity = 0.72;

  const galleryWarmStrip = reg.trackMaterial(
    new THREE.MeshStandardMaterial({
      color: 0xffebd0,
      emissive: 0xffc88a,
      emissiveIntensity: 0.62,
      roughness: 0.34,
    })
  );

  const downlightEmitterMat = reg.trackMaterial(
    new THREE.MeshStandardMaterial({
      color: 0xfff8ee,
      emissive: 0xfff1dc,
      emissiveIntensity: 0.92,
      roughness: 0.22,
    })
  );

  const galleryCeilingMat = reg.trackMaterial(
    new THREE.MeshStandardMaterial({
      color: 0x222328,
      roughness: 0.92,
      metalness: 0.02,
      envMapIntensity: 0.14,
    })
  );

  const galleryCofferMat = reg.trackMaterial(
    new THREE.MeshStandardMaterial({
      color: 0x2a2b31,
      roughness: 0.9,
      metalness: 0.02,
      envMapIntensity: 0.18,
    })
  );

  // Load Jaipur / Indian heritage sandstone ashlar & backlit Jaali lattice textures
  const jaipurLoader = new THREE.TextureLoader();
  const sandstoneTex = jaipurLoader.load('/textures/jaipur/sandstone-wall.jpg');
  sandstoneTex.colorSpace = THREE.SRGBColorSpace;
  sandstoneTex.wrapS = THREE.RepeatWrapping;
  sandstoneTex.wrapT = THREE.ClampToEdgeWrapping;
  sandstoneTex.repeat.set(3, 1);
  sandstoneTex.anisotropy = 4;
  reg.trackTexture(sandstoneTex);

  // Clone UV repeat cleanly for the 1.75m return corner wall (prevents horizontal squashing!)
  const sandstoneReturnTex = sandstoneTex.clone();
  sandstoneReturnTex.repeat.set(0.28, 1);
  sandstoneReturnTex.needsUpdate = true;
  reg.trackTexture(sandstoneReturnTex);

  const jaipurReturnMat = reg.trackMaterial(
    new THREE.MeshStandardMaterial({
      map: sandstoneReturnTex,
      color: 0xe8d9ce,
      roughness: 0.86,
      metalness: 0.04,
      envMapIntensity: 0.24,
    })
  );

  const jaaliTex = jaipurLoader.load('/textures/jaipur/jaali.jpg');
  jaaliTex.colorSpace = THREE.SRGBColorSpace;
  jaaliTex.wrapS = THREE.RepeatWrapping;
  jaaliTex.wrapT = THREE.RepeatWrapping;
  jaaliTex.repeat.set(1, 2.4);
  jaaliTex.anisotropy = 4;
  reg.trackTexture(jaaliTex);

  const jaipurJaaliMat = reg.trackMaterial(
    new THREE.MeshStandardMaterial({
      map: jaaliTex,
      emissive: 0xffb366,
      emissiveMap: jaaliTex,
      emissiveIntensity: 0.42,
      roughness: 0.72,
      metalness: 0.08,
      envMapIntensity: 0.2,
    })
  );

  // =========================================================================
  // ZONE 1: RECEPTION WALL & CONCIERGE PAVILION (z = +11 to +26)
  // =========================================================================
  const receptionGroup = new THREE.Group();
  root.add(receptionGroup);

  // Luxury Nero Marquina Black Marble (Main Brand Wall + Reflective Reception Stone Floor) & Ivory Calacatta Marble (Desk)
  const neroWallTex = createVeinedMarbleTexture(
    reg,
    '#0d0d10',
    'rgba(226, 214, 194, 0.28)',
    'rgba(210, 178, 126, 0.14)',
    19
  );
  const neroWallMat = reg.trackMaterial(
    new THREE.MeshStandardMaterial({
      map: neroWallTex,
      roughness: 0.44,
      roughnessMap: mats.imperfectionRoughMap,
      metalness: 0.05,
      envMapIntensity: 0.34,
    })
  );

  const recFloorTex = createVeinedMarbleTexture(
    reg,
    '#202226',
    'rgba(215, 206, 192, 0.18)',
    'rgba(182, 160, 128, 0.09)',
    41
  );
  recFloorTex.repeat.set(3.5, 3.0);
  const recFloorMat = reg.trackMaterial(
    new THREE.MeshStandardMaterial({
      map: recFloorTex,
      roughness: 0.28,
      roughnessMap: mats.imperfectionRoughMap,
      metalness: 0.14,
      envMapIntensity: 0.85,
    })
  );

  const calacattaTex = createVeinedMarbleTexture(
    reg,
    '#efeae2',
    'rgba(148, 138, 126, 0.26)',
    'rgba(168, 146, 118, 0.14)',
    73
  );
  const calacattaMat = reg.trackMaterial(
    new THREE.MeshStandardMaterial({
      map: calacattaTex,
      roughness: 0.26,
      roughnessMap: mats.imperfectionRoughMap,
      metalness: 0.04,
      envMapIntensity: 0.56,
    })
  );

  const recGoldMat = reg.trackMaterial(
    new THREE.MeshStandardMaterial({
      color: 0xe6c170,
      roughness: 0.24,
      metalness: 0.92,
      envMapIntensity: 1.5,
    })
  );
  const recBronzePanelMat = reg.trackMaterial(
    new THREE.MeshStandardMaterial({
      color: 0xa67c46,
      roughness: 0.34,
      metalness: 0.86,
      bumpMap: mats.brushedMetalBump,
      bumpScale: 0.009,
      roughnessMap: mats.brushedMetalBump,
      envMapIntensity: 1.38,
    })
  );
  const recGlassVitrineMat = reg.trackMaterial(
    new THREE.MeshPhysicalMaterial({
      color: 0xf4f9ff,
      transparent: true,
      opacity: 0.14,
      roughness: 0.04,
      metalness: 0.1,
      ior: 1.5,
      depthWrite: false,
      envMapIntensity: 1.35,
    })
  );
  const recMiniTowerMat = reg.trackMaterial(
    new THREE.MeshStandardMaterial({
      color: 0xf4eee4,
      emissive: 0xffdfab,
      emissiveIntensity: 0.36,
      roughness: 0.38,
    })
  );
  const recPotMat = reg.trackMaterial(
    new THREE.MeshStandardMaterial({ color: 0xc2b9ae, roughness: 0.62, metalness: 0.03, envMapIntensity: 0.4 })
  );
  const recSoilMat = reg.trackMaterial(
    new THREE.MeshStandardMaterial({ color: 0x241d17, roughness: 0.96 })
  );

  // Structural Floor (dark veined reflective marble) & Recessed Tray Ceiling
  addBox(receptionGroup, reg, new THREE.BoxGeometry(18, 0.25, 16), recFloorMat, 0.8, -0.125, 18.5);
  addBox(receptionGroup, reg, new THREE.BoxGeometry(18, 0.25, 16), galleryCeilingMat, 0.8, 4.65, 18.5);
  addBox(receptionGroup, reg, new THREE.BoxGeometry(11.4, 0.14, 7.6), galleryCofferMat, -1.2, 4.49, 17.6);
  // Crisp continuous front linear ceiling cove washing the brand wall & desk
  addBox(receptionGroup, reg, new THREE.BoxGeometry(11.2, 0.035, 0.08), galleryWarmStrip, -1.2, 4.42, 13.78);
  addBox(receptionGroup, reg, new THREE.BoxGeometry(11.2, 0.03, 0.08), mats.brushedBronze, -1.2, 4.42, 21.42);
  addBox(receptionGroup, reg, new THREE.BoxGeometry(0.08, 0.03, 7.72), mats.brushedBronze, -6.42, 4.42, 17.6);
  addBox(receptionGroup, reg, new THREE.BoxGeometry(0.08, 0.03, 7.72), mats.brushedBronze, 4.42, 4.42, 17.6);

  // Instanced symmetrical architectural recessed ceiling downlights
  addInstancedDownlights(receptionGroup, reg, mats.brushedBronze, downlightEmitterMat, [
    [-5.1, 4.42, 14.8],
    [-2.5, 4.42, 14.8],
    [0.1, 4.42, 14.8],
    [2.7, 4.42, 14.8],
    [-5.1, 4.42, 18.8],
    [-2.5, 4.42, 18.8],
    [0.1, 4.42, 18.8],
    [2.7, 4.42, 18.8],
  ]);

  // 1) SYMMETRICAL MAIN BRAND WALL — Nero Marquina Black Marble centered at x = -1.2 (w = 5.2m)
  addBox(receptionGroup, reg, new THREE.BoxGeometry(10.6, 4.6, 0.45), galleryWallMat, -1.2, 2.3, 12.36);
  addBox(receptionGroup, reg, new THREE.BoxGeometry(5.2, 4.48, 0.14), neroWallMat, -1.2, 2.24, 12.6);
  // Subtle warm recessed vertical LED backlighting flanking BOTH sides of the black marble monolith
  addBox(receptionGroup, reg, new THREE.BoxGeometry(0.05, 4.45, 0.06), galleryWarmStrip, -3.82, 2.24, 12.59);
  addBox(receptionGroup, reg, new THREE.BoxGeometry(0.05, 4.45, 0.06), galleryWarmStrip, 1.42, 2.24, 12.59);
  addBox(receptionGroup, reg, new THREE.BoxGeometry(5.32, 0.05, 0.06), galleryWarmStrip, -1.2, 4.47, 12.59);

  // Dimensional 3D Five-Ring Incredoo Emblem (interlocked brushed-gold rings above wordmark!)
  const ringGeo = reg.trackGeometry(new THREE.TorusGeometry(0.165, 0.021, 14, 36));
  [-0.5, -0.25, 0, 0.25, 0.5].forEach((ox) => {
    const ring = new THREE.Mesh(ringGeo, recGoldMat);
    ring.position.set(-1.2 + ox, 3.06, 12.74);
    receptionGroup.add(ring);
  });

  // Crisp Razor-Sharp Dimensional INCREDOO Wordmark (subtle halo strictly behind, crystal-sharp ivory/gold face!)
  const wmGlowTex = createTransparentWordmarkTexture(
    reg,
    'INCREDOO',
    'ARCHITECTURAL EXPERIENCE STUDIO',
    'rgba(235, 192, 108, 0.26)',
    'rgba(232, 188, 108, 0.14)',
    14
  );
  const wmFrontTex = createTransparentWordmarkTexture(
    reg,
    'INCREDOO',
    'ARCHITECTURAL EXPERIENCE STUDIO',
    '#fcf8f0',
    '#ebc472',
    0
  );
  const wmHaloMat = reg.trackMaterial(
    new THREE.MeshBasicMaterial({ map: wmGlowTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })
  );
  const wmFrontMat = reg.trackMaterial(
    new THREE.MeshBasicMaterial({ map: wmFrontTex, transparent: true, depthWrite: false })
  );
  addBox(receptionGroup, reg, new THREE.PlaneGeometry(4.38, 1.285), wmHaloMat, -1.2, 2.24, 12.69, 0, 0, 0, {
    castShadow: false,
    receiveShadow: false,
  });
  addBox(receptionGroup, reg, new THREE.PlaneGeometry(4.36, 1.28), wmFrontMat, -1.2, 2.24, 12.75, 0, 0, 0, {
    castShadow: false,
    receiveShadow: false,
  });

  // Symmetrical Fluted Walnut Timber Wing Walls (x = -6.30..-3.84 left, x = +1.44..+3.90 right — InstancedMesh!)
  const recBattenGeo = reg.trackGeometry(new THREE.BoxGeometry(0.085, 4.46, 0.16));
  const battensX: number[] = [];
  for (let i = 0; i < 16; i++) battensX.push(-6.22 + i * 0.155);
  for (let i = 0; i < 16; i++) battensX.push(1.52 + i * 0.155);
  const battensInst = new THREE.InstancedMesh(recBattenGeo, mats.walnutWood, battensX.length);
  const bDummy = new THREE.Object3D();
  battensX.forEach((bx, idx) => {
    bDummy.position.set(bx, 2.24, 12.63);
    bDummy.updateMatrix();
    battensInst.setMatrixAt(idx, bDummy.matrix);
  });
  battensInst.instanceMatrix.needsUpdate = true;
  receptionGroup.add(battensInst);
  // Subtle warm top cove strip washing straight down both walnut wings
  addBox(receptionGroup, reg, new THREE.BoxGeometry(2.46, 0.04, 0.08), galleryWarmStrip, -5.07, 4.44, 12.71);
  addBox(receptionGroup, reg, new THREE.BoxGeometry(2.46, 0.04, 0.08), galleryWarmStrip, 2.67, 4.44, 12.71);

  // 2) LEFT ACHIEVEMENT & MODEL DISPLAY ALCOVES (inset cleanly at x = -5.07, z = 12.68)
  // Upper Trophy & Honest Studio Charter Alcove (y = 2.34..3.32)
  addBox(receptionGroup, reg, new THREE.BoxGeometry(1.76, 1.06, 0.24), galleryWallMat, -5.07, 2.83, 12.64);
  addBox(receptionGroup, reg, new THREE.BoxGeometry(1.8, 0.04, 0.26), mats.brushedBronze, -5.07, 3.36, 12.68);
  addBox(receptionGroup, reg, new THREE.BoxGeometry(1.8, 0.04, 0.26), mats.brushedBronze, -5.07, 2.3, 12.68);
  addBox(receptionGroup, reg, new THREE.BoxGeometry(1.66, 0.025, 0.06), galleryWarmStrip, -5.07, 3.32, 12.74);
  // Left sculpted 3D Gold Architectural Trophy
  addBox(receptionGroup, reg, new THREE.CylinderGeometry(0.065, 0.09, 0.09, 14), galleryWallMat, -5.58, 2.365, 12.76);
  addBox(receptionGroup, reg, new THREE.CylinderGeometry(0.02, 0.036, 0.2, 10), recGoldMat, -5.58, 2.51, 12.76);
  addBox(receptionGroup, reg, new THREE.TorusGeometry(0.11, 0.018, 10, 22), recGoldMat, -5.58, 2.7, 12.76);
  addBox(receptionGroup, reg, new THREE.OctahedronGeometry(0.05, 0), recGoldMat, -5.58, 2.7, 12.76);
  // Center Framed Honest Studio Charter Plaque (Est. 2016 · Jabalpur HQ — ZERO fake awards!)
  const charterTex = createCredentialPlaqueTexture(reg);
  const charterMat = reg.trackMaterial(
    new THREE.MeshStandardMaterial({ map: charterTex, emissive: 0xffe4bc, emissiveMap: charterTex, emissiveIntensity: 0.16, roughness: 0.42 })
  );
  addBox(receptionGroup, reg, new THREE.BoxGeometry(0.46, 0.58, 0.04), recGoldMat, -5.07, 2.62, 12.76, -0.08, 0, 0);
  addBox(receptionGroup, reg, new THREE.PlaneGeometry(0.42, 0.54), charterMat, -5.07, 2.62, 12.785, -0.08, 0, 0);
  // Right Brushed-Gold Geometric Architectural Prism Award
  addBox(receptionGroup, reg, new THREE.BoxGeometry(0.18, 0.1, 0.14), galleryWallMat, -4.56, 2.37, 12.76);
  addBox(receptionGroup, reg, new THREE.ConeGeometry(0.095, 0.42, 4), recGoldMat, -4.56, 2.63, 12.76, 0, Math.PI / 4, 0);

  // Lower Illuminated Architectural Model Vitrine Niche (y = 1.24..2.06)
  addBox(receptionGroup, reg, new THREE.BoxGeometry(1.76, 0.86, 0.24), galleryWallMat, -5.07, 1.65, 12.64);
  addBox(receptionGroup, reg, new THREE.BoxGeometry(1.8, 0.04, 0.26), mats.brushedBronze, -5.07, 2.08, 12.68);
  addBox(receptionGroup, reg, new THREE.BoxGeometry(1.8, 0.04, 0.26), mats.brushedBronze, -5.07, 1.22, 12.68);
  addBox(receptionGroup, reg, new THREE.BoxGeometry(1.66, 0.025, 0.06), galleryWarmStrip, -5.07, 2.04, 12.74);
  addMiniVitrine(receptionGroup, reg, -5.07, 1.24, 12.82, 0, 2, recGlassVitrineMat, galleryWallMat, recMiniTowerMat, galleryWarmStrip);

  // 3) RIGHT SERVICE DISPLAY SHOWCASE (inset symmetrically at x = +2.67, z = 12.68)
  const svcTex = createServicePanelTexture(reg);
  const svcMat = reg.trackMaterial(
    new THREE.MeshStandardMaterial({
      map: svcTex,
      emissive: 0xffe6bc,
      emissiveMap: svcTex,
      emissiveIntensity: 0.18,
      roughness: 0.38,
      metalness: 0.08,
      envMapIntensity: 0.35,
    })
  );
  addBox(receptionGroup, reg, new THREE.BoxGeometry(1.62, 2.26, 0.12), mats.brushedBronze, 2.67, 2.28, 12.68);
  addBox(receptionGroup, reg, new THREE.PlaneGeometry(1.52, 2.16), svcMat, 2.67, 2.28, 12.765);
  addBox(receptionGroup, reg, new THREE.BoxGeometry(1.64, 0.032, 0.06), galleryWarmStrip, 2.67, 3.42, 12.74);
  addBox(receptionGroup, reg, new THREE.BoxGeometry(1.64, 0.032, 0.06), galleryWarmStrip, 2.67, 1.14, 12.74);

  // Left & Right enclosing wing walls + South Entrance Foyer Wall (360° full enclosure!)
  addBox(receptionGroup, reg, new THREE.BoxGeometry(0.35, 4.6, 16), galleryTravertine, -6.5, 2.3, 18.5);
  addBox(receptionGroup, reg, new THREE.BoxGeometry(0.35, 4.6, 16), galleryWallMat, 7.6, 2.3, 18.5);
  // East wall architectural travertine wainscot + walnut feature panel & illuminated project frame
  addBox(receptionGroup, reg, new THREE.BoxGeometry(0.08, 4.5, 6.2), galleryTravertine, 7.42, 2.25, 22.8);
  addBox(receptionGroup, reg, new THREE.BoxGeometry(0.09, 4.48, 5.2), mats.walnutWood, 7.4, 2.24, 17.0);
  addBox(receptionGroup, reg, new THREE.BoxGeometry(0.06, 1.88, 2.75), recGoldMat, 7.35, 2.25, 17.0);
  addBox(
    receptionGroup,
    reg,
    new THREE.PlaneGeometry(2.6, 1.72),
    mats.createDisplayMaterial('/images/hero-tower.jpg', 0.34),
    7.31,
    2.25,
    17.0,
    0,
    -Math.PI / 2,
    0
  );
  addBox(receptionGroup, reg, new THREE.BoxGeometry(0.05, 0.03, 2.68), galleryWarmStrip, 7.32, 3.22, 17.0);
  // Symmetrical brushed-bronze archway casing leading East from Reception into Jaipur/Jabalpur Corridor
  addBox(receptionGroup, reg, new THREE.BoxGeometry(0.14, 3.9, 0.56), mats.brushedBronze, 4.02, 1.95, 12.6);
  addBox(receptionGroup, reg, new THREE.BoxGeometry(0.14, 3.9, 0.56), mats.brushedBronze, 6.1, 1.95, 12.6);
  addBox(receptionGroup, reg, new THREE.BoxGeometry(2.22, 0.14, 0.56), mats.brushedBronze, 5.06, 3.9, 12.6);
  // Closed South Entrance Foyer Wall behind visitor (z = 26.2) with double smoked-glass bronze entrance portal
  addBox(receptionGroup, reg, new THREE.BoxGeometry(4.6, 4.6, 0.38), galleryTravertine, -4.1, 2.3, 26.2);
  addBox(receptionGroup, reg, new THREE.BoxGeometry(5.6, 4.6, 0.38), galleryTravertine, 4.7, 2.3, 26.2);
  addBox(receptionGroup, reg, new THREE.BoxGeometry(4.2, 1.35, 0.38), mats.walnutWood, -0.2, 3.92, 26.2);
  addBox(receptionGroup, reg, new THREE.BoxGeometry(3.8, 3.2, 0.06), recGlassVitrineMat, -0.2, 1.6, 26.15);
  addBox(receptionGroup, reg, new THREE.BoxGeometry(0.14, 3.28, 0.42), mats.brushedBronze, -2.14, 1.64, 26.16);
  addBox(receptionGroup, reg, new THREE.BoxGeometry(0.14, 3.28, 0.42), mats.brushedBronze, 1.74, 1.64, 26.16);
  addBox(receptionGroup, reg, new THREE.BoxGeometry(0.06, 3.18, 0.1), mats.brushedBronze, -0.2, 1.6, 26.15);
  addBox(receptionGroup, reg, new THREE.BoxGeometry(4.02, 0.12, 0.42), mats.brushedBronze, -0.2, 3.24, 26.16);
  addBox(receptionGroup, reg, new THREE.BoxGeometry(3.8, 0.035, 0.08), galleryWarmStrip, -0.2, 3.16, 26.02);
  // Continuous perimeter brushed-bronze baseboards around all 4 walls
  addBox(receptionGroup, reg, new THREE.BoxGeometry(0.05, 0.095, 16), mats.brushedBronze, -6.3, 0.048, 18.5);
  addBox(receptionGroup, reg, new THREE.BoxGeometry(10.6, 0.095, 0.05), mats.brushedBronze, -1.2, 0.048, 12.65);
  addBox(receptionGroup, reg, new THREE.BoxGeometry(0.05, 0.095, 16), mats.brushedBronze, 7.36, 0.048, 18.5);
  addBox(receptionGroup, reg, new THREE.BoxGeometry(13.8, 0.095, 0.05), mats.brushedBronze, 0.55, 0.048, 25.98);

  const sideMilestonesTex = createSideMilestonesTexture(reg);
  const sideMilestonesMat = reg.trackMaterial(
    new THREE.MeshBasicMaterial({ map: sideMilestonesTex, transparent: true, depthWrite: false })
  );
  addBox(receptionGroup, reg, new THREE.PlaneGeometry(1.6, 3.2), sideMilestonesMat, -6.3, 2.38, 16.0, 0, Math.PI / 2, 0, {
    castShadow: false,
    receiveShadow: false,
  });

  // 4) LUXURY RECEPTION DESK — Veined Ivory Calacatta Marble Surround + Brushed Warm-Bronze Front Panel!
  addBox(receptionGroup, reg, new THREE.BoxGeometry(4.74, 0.88, 0.88), recBronzePanelMat, -1.2, 0.52, 15.6);
  // Thick Calacatta marble countertop + mitered waterfall side ends
  addBox(receptionGroup, reg, new THREE.BoxGeometry(4.92, 0.09, 1.08), calacattaMat, -1.2, 1.05, 15.6);
  addBox(receptionGroup, reg, new THREE.BoxGeometry(0.11, 1.09, 1.08), calacattaMat, -3.61, 0.545, 15.6);
  addBox(receptionGroup, reg, new THREE.BoxGeometry(0.11, 1.09, 1.08), calacattaMat, 1.21, 0.545, 15.6);
  // Recessed bronze shadow reveal + upper-lip downward warm LED wash + bottom floor-grazing LED toe-kick!
  addBox(receptionGroup, reg, new THREE.BoxGeometry(4.72, 0.036, 0.94), galleryWarmStrip, -1.2, 0.96, 15.64);
  addBox(receptionGroup, reg, new THREE.BoxGeometry(4.68, 0.085, 0.84), galleryWallMat, -1.2, 0.042, 15.56);
  addBox(receptionGroup, reg, new THREE.BoxGeometry(4.66, 0.032, 0.04), galleryWarmStrip, -1.2, 0.06, 16.02);

  // Desk Styling: Domed Brass Table Lamp + Monograph + Silver Laptop + Miniature Building Model + White Floral Vase
  // Left domed brushed-brass architectural table lamp
  addBox(receptionGroup, reg, new THREE.CylinderGeometry(0.085, 0.095, 0.025, 18), recGoldMat, -2.92, 1.11, 15.56);
  addBox(receptionGroup, reg, new THREE.CylinderGeometry(0.012, 0.014, 0.34, 12), recGoldMat, -2.92, 1.28, 15.56);
  addBox(receptionGroup, reg, new THREE.SphereGeometry(0.16, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.55), recGoldMat, -2.92, 1.44, 15.56);
  addBox(receptionGroup, reg, new THREE.CylinderGeometry(0.13, 0.13, 0.012, 18), downlightEmitterMat, -2.92, 1.43, 15.56);
  // Architectural monograph book stack
  addBox(receptionGroup, reg, new THREE.BoxGeometry(0.42, 0.035, 0.3), mats.darkSteel, -2.02, 1.11, 15.6);
  addBox(receptionGroup, reg, new THREE.BoxGeometry(0.36, 0.025, 0.25), mats.softBeigeFabric, -2.0, 1.14, 15.6);
  // Sleek silver-anodized minimalist laptop positioned within natural arm's reach of concierge
  addBox(receptionGroup, reg, new THREE.BoxGeometry(0.36, 0.018, 0.24), mats.chrome, -1.1, 1.105, 15.36);
  addBox(receptionGroup, reg, new THREE.BoxGeometry(0.36, 0.23, 0.014), mats.chrome, -1.1, 1.215, 15.47, -0.22, 0, 0);
  // Right desktop miniature white architectural maquette on slim tray
  addBox(receptionGroup, reg, new THREE.BoxGeometry(0.56, 0.024, 0.32), calacattaMat, -0.02, 1.108, 15.56);
  [[-0.18, 0.11], [-0.04, 0.18], [0.09, 0.14], [0.19, 0.09]].forEach(([mx, mh]) => {
    addBox(receptionGroup, reg, new THREE.BoxGeometry(0.08, mh, 0.09), recMiniTowerMat, -0.02 + mx, 1.12 + mh * 0.5, 15.56);
  });
  // Sculpted ceramic vase with white floral cluster (shifted cleanly clear of guest chair sightline!)
  addBox(receptionGroup, reg, new THREE.CylinderGeometry(0.075, 0.105, 0.24, 18), recPotMat, 0.92, 1.215, 15.56);
  const flowerMat = reg.trackMaterial(new THREE.MeshStandardMaterial({ color: 0xf4f0e8, roughness: 0.78 }));
  const bloomOffsets: Array<[number, number, number, number]> = [
    [0, 1.4, 0, 0.075], [-0.08, 1.37, 0.05, 0.06], [0.08, 1.37, 0.04, 0.062],
    [-0.05, 1.38, -0.07, 0.058], [0.06, 1.39, -0.06, 0.06], [0, 1.45, -0.02, 0.055],
  ];
  bloomOffsets.forEach(([fx, fy, fz, fr]) => {
    addBox(receptionGroup, reg, new THREE.SphereGeometry(fr, 10, 8), flowerMat, 0.92 + fx, fy, 15.56 + fz);
  });

  // Symmetrical Ribbed Ceramic Floor Planters framing BOTH walnut wings
  addRibbedCeramicPlanter(receptionGroup, reg, -5.52, 13.9, recPotMat, recSoilMat);
  addRibbedCeramicPlanter(receptionGroup, reg, 3.12, 13.9, recPotMat, recSoilMat);

  // Physically balanced luxury Reception Lighting Pipeline (warm-gold accent + crisp neutral key — zero neon wash!)
  const recSkylightRect = new THREE.RectAreaLight(0xf3f6fb, 2.7, 8.6, 5.4);
  recSkylightRect.position.set(-1.2, 4.38, 17.6);
  recSkylightRect.lookAt(-1.2, 0.0, 17.4);
  receptionGroup.add(recSkylightRect);

  const recWallWashRect = new THREE.RectAreaLight(0xffe9cc, 2.6, 9.8, 0.9);
  recWallWashRect.position.set(-1.2, 4.18, 13.85);
  recWallWashRect.lookAt(-1.2, 1.9, 12.6);
  receptionGroup.add(recWallWashRect);

  const recDeskGlowRect = new THREE.RectAreaLight(0xffcf8a, 1.45, 4.6, 0.45);
  recDeskGlowRect.position.set(-1.2, 0.88, 16.22);
  recDeskGlowRect.lookAt(-1.2, 0.25, 16.05);
  receptionGroup.add(recDeskGlowRect);

  const recSideBounceRect = new THREE.RectAreaLight(0xecf2fa, 1.2, 6.2, 2.8);
  recSideBounceRect.position.set(1.8, 2.35, 17.4);
  recSideBounceRect.lookAt(-6.4, 1.8, 16.2);
  receptionGroup.add(recSideBounceRect);

  // Individual warm accent spots on trophy niche, right service panel, concierge & talking clients
  const trophySpot = new THREE.SpotLight(0xffe3b5, 12, 8, Math.PI / 5.5, 0.86, 1.8);
  trophySpot.position.set(-5.07, 4.2, 14.3);
  trophySpot.target.position.set(-5.07, 2.3, 12.7);
  receptionGroup.add(trophySpot, trophySpot.target);

  const serviceSpot = new THREE.SpotLight(0xffe3b5, 11, 8, Math.PI / 5.5, 0.86, 1.8);
  serviceSpot.position.set(2.67, 4.2, 14.3);
  serviceSpot.target.position.set(2.67, 2.25, 12.7);
  receptionGroup.add(serviceSpot, serviceSpot.target);

  // Off-axis 3/4 Rembrandt key light on concierge + balanced warm fill on seated clients (avoids flat NPC flash!)
  const recConciergeSpot = new THREE.SpotLight(0xfff2e0, 14.5, 12, Math.PI / 5.0, 0.92, 1.7);
  recConciergeSpot.position.set(-2.45, 3.72, 16.85);
  recConciergeSpot.target.position.set(-1.1, 1.38, 14.84);
  receptionGroup.add(recConciergeSpot, recConciergeSpot.target);

  const recClientsFill = new THREE.PointLight(0xf4eee6, 4.2, 13, 2.0);
  recClientsFill.position.set(-1.2, 3.25, 19.1);
  receptionGroup.add(recClientsFill);

  const leftRim = new THREE.SpotLight(0xffe8c7, 9.5, 9, Math.PI / 5.2, 0.86, 1.8);
  leftRim.position.set(-3.3, 2.95, 15.6);
  leftRim.target.position.set(-2.42, 1.05, 17.08);
  receptionGroup.add(leftRim, leftRim.target);

  const rightRim = new THREE.SpotLight(0xffe8c7, 9.5, 9, Math.PI / 5.2, 0.86, 1.8);
  rightRim.position.set(1.1, 2.95, 15.6);
  rightRim.target.position.set(0.22, 1.05, 17.08);
  receptionGroup.add(rightRim, rightRim.target);

  // Tailored upright saddle-espresso leather reception guest chairs (engineered for flush Rocketbox sit_chair_idle fit)
  const guestChairL = buildReceptionGuestChair(mats, reg, recChairLeatherMat);
  guestChairL.position.set(-2.42, 0.0, 17.08);
  guestChairL.rotation.y = 2.08;
  receptionGroup.add(guestChairL);

  const guestChairR = buildReceptionGuestChair(mats, reg, recChairLeatherMat);
  guestChairR.position.set(0.22, 0.0, 17.08);
  guestChairR.rotation.y = -2.08;
  receptionGroup.add(guestChairR);

  // Soft Grounded Ambient Occlusion / Contact Shadow Decals beneath every Reception object & human
  addContactShadow(receptionGroup, reg, mats.contactShadowTexture, -1.2, 15.6, 2.95, 0.94, 0.65);
  addContactShadow(receptionGroup, reg, mats.contactShadowTexture, -1.1, 14.84, 0.52, 0.44, 0.48);
  addContactShadow(receptionGroup, reg, mats.contactShadowTexture, -2.42, 17.08, 0.68, 0.66, 0.58);
  addContactShadow(receptionGroup, reg, mats.contactShadowTexture, 0.22, 17.08, 0.68, 0.66, 0.58);
  addContactShadow(receptionGroup, reg, mats.contactShadowTexture, -5.52, 13.9, 0.64, 0.64, 0.56);
  addContactShadow(receptionGroup, reg, mats.contactShadowTexture, 3.12, 13.9, 0.64, 0.64, 0.56);

  const gltfPropsGroup = new THREE.Group();
  root.add(gltfPropsGroup);

  // =========================================================================
  // ZONE 2: JABALPUR ARCHITECTURAL EXPERIENCE GALLERY (Modular Heritage + Modern + Central City Island)
  // =========================================================================
  const videoSpecs = [
    { url: '/videos/living-wood.mp4', poster: '/images/interior-living.jpg' },
    { url: '/videos/modern-houses.mp4', poster: '/images/hero-tower.jpg' },
    { url: '/videos/luxury-suite.mp4', poster: '/images/flat-kitchen-dining.jpg' },
    { url: '/videos/architect-model.mp4', poster: '/images/vr-studio-people.jpg' },
  ];

  const lowNet = isLowBandwidth();
  const videos: GalleryVideoEntry[] = videoSpecs.map((spec) => {
    const video = document.createElement('video');
    video.src = spec.url;
    video.muted = true;
    video.defaultMuted = true;
    video.loop = true;
    video.playsInline = true;
    video.crossOrigin = 'anonymous';
    // Never download ~20 MB of MP4s on frame 0 — stream lazily only when entering Stage 02 or Stage 04!
    video.preload = 'none';
    video.setAttribute('playsinline', '');
    video.setAttribute('muted', '');

    const texture = new THREE.VideoTexture(video);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.minFilter = THREE.LinearFilter;
    texture.magFilter = THREE.LinearFilter;
    texture.generateMipmaps = false;
    reg.trackTexture(texture);

    const entry: GalleryVideoEntry = { url: spec.url, video, texture, ready: false, started: false };
    video.addEventListener('canplay', () => {
      entry.ready = true;
    });
    return entry;
  });

  const ensureVideoStarted = (entry: GalleryVideoEntry | undefined) => {
    if (!entry || lowNet || !videosEnabled) return;
    if (!entry.started) {
      entry.started = true;
      entry.video.preload = 'auto';
      entry.video.load();
    }
    if (entry.video.paused) {
      void entry.video.play().catch(() => {});
    }
  };

  const jabalpurExp = buildJabalpurExperience(
    mats,
    reg,
    jaipurJaaliMat,
    jaipurReturnMat,
    galleryWarmStrip,
    mats.brushedBronze,
    downlightEmitterMat
  );
  root.add(jabalpurExp.root);

  // Soft Grounded Ambient Occlusion decals beneath central Jabalpur city island, freestanding kiosk, lounge & visitors
  addContactShadow(jabalpurExp.root, reg, mats.contactShadowTexture, 1.09, -2.5, 3.05, 3.05, 0.72);
  addContactShadow(jabalpurExp.root, reg, mats.contactShadowTexture, 2.31, -0.02, 0.48, 0.36, 0.52);
  addContactShadow(jabalpurExp.root, reg, mats.contactShadowTexture, -1.35, -8.85, 2.2, 1.8, 0.36);
  addContactShadow(jabalpurExp.root, reg, mats.contactShadowTexture, -1.86, -1.85, 0.48, 0.44, 0.46);
  addContactShadow(jabalpurExp.root, reg, mats.contactShadowTexture, -1.52, -0.85, 0.48, 0.44, 0.46);
  addContactShadow(jabalpurExp.root, reg, mats.contactShadowTexture, 2.68, -5.25, 0.48, 0.44, 0.46);
  addContactShadow(jabalpurExp.root, reg, mats.contactShadowTexture, 3.80, -6.1, 0.46, 0.42, 0.45);
  addContactShadow(jabalpurExp.root, reg, mats.contactShadowTexture, -3.35, 2.8, 0.56, 0.56, 0.52);
  addContactShadow(jabalpurExp.root, reg, mats.contactShadowTexture, -3.35, -6.2, 0.56, 0.56, 0.52);
  addContactShadow(jabalpurExp.root, reg, mats.contactShadowTexture, 5.55, 7.2, 0.56, 0.56, 0.52);
  addContactShadow(jabalpurExp.root, reg, mats.contactShadowTexture, 5.55, -7.8, 0.56, 0.56, 0.52);

  // Upgrade Right Wall "Modern Jabalpur" arched bays to live MP4 video loops once decoded
  const rightVidOrder = [1, 0, 2];
  jabalpurExp.rightVideoScreenMats.forEach((screenMat, idx) => {
    const vEntry = videos[rightVidOrder[idx] % videos.length];
    vEntry.video.addEventListener('canplay', () => {
      screenMat.map = vEntry.texture;
      screenMat.emissiveMap = vEntry.texture;
      screenMat.needsUpdate = true;
    });
  });

  const slidingFrames: BuiltArchitecturalGallery['slidingFrames'] = [];

  // =========================================================================
  // ZONE 3: WARM-MINIMALIST ARCHITECTURAL PRESENTATION LOUNGE & 10-STOREY PHYSICAL SCALE MODEL
  // =========================================================================
  const loungeBuild = buildScaleModelLounge(mats, reg, galleryWarmStrip, downlightEmitterMat);
  const { maquetteTurntable, miniCars } = loungeBuild;
  root.add(loungeBuild.group);

  // Soft Grounded Ambient Occlusion decals beneath the circular 10-storey model table, lounge & visitors
  addContactShadow(loungeBuild.group, reg, mats.contactShadowTexture, 0, -24, 3.25, 3.25, 0.68);
  addContactShadow(loungeBuild.group, reg, mats.contactShadowTexture, -6.0, -24.0, 2.2, 2.6, 0.36);
  addContactShadow(loungeBuild.group, reg, mats.contactShadowTexture, -2.98, -23.15, 0.52, 0.48, 0.52);
  addContactShadow(loungeBuild.group, reg, mats.contactShadowTexture, 2.92, -23.28, 0.5, 0.46, 0.5);
  addContactShadow(loungeBuild.group, reg, mats.contactShadowTexture, 2.68, -22.45, 0.48, 0.44, 0.48);
  addContactShadow(loungeBuild.group, reg, mats.contactShadowTexture, -8.35, -16.8, 0.58, 0.58, 0.48);
  addContactShadow(loungeBuild.group, reg, mats.contactShadowTexture, -8.35, -31.2, 0.58, 0.58, 0.48);
  addContactShadow(loungeBuild.group, reg, mats.contactShadowTexture, 8.3, -15.6, 0.58, 0.58, 0.48);
  addContactShadow(loungeBuild.group, reg, mats.contactShadowTexture, 8.3, -32.2, 0.58, 0.58, 0.48);

  // =========================================================================
  // ZONE 4: RECONSTRUCTED LUXURY LIVING SUITE, TV MARBLE WALL & DINING AREA
  // =========================================================================
  const suiteBuild = buildLivingSuite(mats, reg, galleryWarmStrip, downlightEmitterMat);
  const {
    chandelierGroup,
    chandelierLight,
    chandelierGlowMats,
    fanGroup,
    tvScreenMat,
    louvers,
    pocketDoor,
  } = suiteBuild;
  root.add(suiteBuild.group);

  // Soft Grounded Ambient Occlusion decals beneath every Living Suite furniture piece & planter
  addContactShadow(suiteBuild.group, reg, mats.contactShadowTexture, -2.55, -46.7, 1.35, 3.1, 0.42, 0.024);
  addContactShadow(suiteBuild.group, reg, mats.contactShadowTexture, -0.35, -48.62, 2.2, 1.15, 0.42, 0.024);
  addContactShadow(suiteBuild.group, reg, mats.contactShadowTexture, -1.35, -43.35, 0.72, 0.72, 0.5, 0.024);
  addContactShadow(suiteBuild.group, reg, mats.contactShadowTexture, 0.12, -46.3, 1.15, 1.15, 0.52, 0.024);
  addContactShadow(suiteBuild.group, reg, mats.contactShadowTexture, -2.28, -43.48, 0.42, 0.42, 0.46, 0.024);
  addContactShadow(suiteBuild.group, reg, mats.contactShadowTexture, -4.85, -42.4, 0.58, 0.58, 0.48, 0.024);
  addContactShadow(suiteBuild.group, reg, mats.contactShadowTexture, 0.65, -58.0, 1.8, 1.35, 0.42, 0.024);

  const attachGltfProps = (_furnitureLib: FurnitureAssetLibrary) => {
    gltfPropsGroup.clear();
    // Stages 01–04 now use dedicated cohesive custom 3D furniture & decor (zero colliding loose GLB props)
  };
  attachGltfProps(lib);

  // =========================================================================
  // ZONE 5: TWILIGHT SKY PAVILION, REFLECTING POOL & ARCHITECTURAL MONOLITH (z = -61.4 to -88)
  // =========================================================================
  const pavilionBuild = buildSkyPavilion(mats, reg, galleryWarmStrip, downlightEmitterMat);
  const {
    starCoreGroup,
    starHaloSprite,
    galaxyGroup,
    spiralPoints,
    waterRippleMat,
    updateBifrost,
  } = pavilionBuild;
  root.add(pavilionBuild.group);

  // Centered Straight-Axis Architectural Walkthrough Splines — zero crooked angles, doorway-aligned!
  const camCurve = new THREE.CatmullRomCurve3(
    [
      // Stage 01 Reception (z = 22.8 -> 11.2 via East Archway x = 5.04)
      new THREE.Vector3(-1.2, 1.66, 22.8),   // index 0: 01 Establishing Reception
      new THREE.Vector3(-1.2, 1.66, 19.6),   // index 1: Straight calm forward push
      new THREE.Vector3(2.4, 1.66, 18.0),    // index 2: Clears seated right client chair smoothly
      new THREE.Vector3(5.04, 1.66, 14.5),   // index 3: Aligned with Reception->Jabalpur doorway
      new THREE.Vector3(5.04, 1.66, 11.2),   // index 4: Clear inside Jabalpur entrance
      // Stage 02 Jabalpur Studio (center 1.09, -2.5 -> East Promenade -> Rear Doorway x = 4.95)
      new THREE.Vector3(1.09, 1.70, 7.6),    // index 5: 02 Establishing Jabalpur Gallery
      new THREE.Vector3(4.35, 1.66, 2.2),    // index 6: Clean East promenade past glass island
      new THREE.Vector3(4.55, 1.66, -3.5),   // index 7: Past model east rim toward wall gallery
      new THREE.Vector3(4.95, 1.66, -10.0),  // index 8: Approach rear portal
      new THREE.Vector3(4.95, 1.66, -14.2),  // index 9: Clear through rear doorway into Scale Lounge
      // Stage 03 Scale Model Lounge (center 0, -24.0 -> East aisle -> Center portal z = -34.8)
      new THREE.Vector3(0.0, 1.76, -16.8),   // index 10: 03 Establishing 10-Story Scale Model
      new THREE.Vector3(3.85, 1.68, -20.5),  // index 11: Wide clear sweep past drum
      new THREE.Vector3(4.25, 1.68, -24.2),  // index 12: Beside east side of drum
      new THREE.Vector3(3.65, 1.66, -28.6),  // index 13: Clear return toward center portal
      new THREE.Vector3(0.0, 1.65, -32.8),   // index 14: Straight alignment with Stage 04 portal
      new THREE.Vector3(0.0, 1.64, -36.5),   // index 15: Smooth entry into Living Suite
      // Stage 04 Living Suite (centered -39.2 -> East open promenade x=+2.55 -> Dining left walkway -2.35)
      new THREE.Vector3(0.0, 1.66, -39.2),   // index 16: 04 Establishing Living Suite
      new THREE.Vector3(2.55, 1.65, -43.0),  // index 17: Unobstructed East aisle between table & TV
      new THREE.Vector3(2.55, 1.65, -49.5),  // index 18: Clean glide beside walnut console & sofa
      new THREE.Vector3(0.0, 1.64, -52.6),   // index 19: Sweep gracefully toward dining opening
      new THREE.Vector3(-2.35, 1.64, -55.2), // index 20: Through dining archway (-3.15..+3.15)
      new THREE.Vector3(-2.35, 1.66, -60.2), // index 21: Exit left of dining table onto Terrace
      // Stage 05 Sky Pavilion -> Reflecting Pool & Armillary Bifrost Iris
      new THREE.Vector3(0.0, 1.72, -63.0),   // index 22: 05 Establishing Sky Pavilion
      new THREE.Vector3(0.0, 1.74, -67.3),   // index 23: Parapet center facing Bifrost Portal
    ],
    false,
    'centripetal'
  );

  // Calibrated down-corridor optical target curve — every establishing frame aims dead straight ahead
  const lookCurve = new THREE.CatmullRomCurve3(
    [
      new THREE.Vector3(-1.2, 1.64, 12.6),   // 0
      new THREE.Vector3(-1.2, 1.64, 12.6),   // 1
      new THREE.Vector3(3.8, 1.64, 11.5),    // 2
      new THREE.Vector3(5.04, 1.64, 6.5),    // 3
      new THREE.Vector3(2.8, 1.60, 1.5),     // 4
      new THREE.Vector3(1.09, 1.44, -2.5),   // 5: Symmetrical view of Central Jabalpur Model & walls
      new THREE.Vector3(2.8, 1.46, -4.5),    // 6
      new THREE.Vector3(3.2, 1.50, -9.5),    // 7
      new THREE.Vector3(4.95, 1.60, -17.0),  // 8
      new THREE.Vector3(2.6, 1.58, -21.0),   // 9
      new THREE.Vector3(0.0, 1.36, -24.0),   // 10: Symmetrical view of 10-Story Maquette Drum
      new THREE.Vector3(1.4, 1.42, -25.2),   // 11
      new THREE.Vector3(1.4, 1.46, -28.0),   // 12
      new THREE.Vector3(1.2, 1.54, -33.5),   // 13
      new THREE.Vector3(0.0, 1.56, -41.0),   // 14
      new THREE.Vector3(0.0, 1.52, -45.5),   // 15
      new THREE.Vector3(0.0, 1.48, -48.5),   // 16: Full-width Living Suite composition
      new THREE.Vector3(-0.2, 1.46, -48.5),  // 17: Looks cleanly across Coffee Table & L-Sofa
      new THREE.Vector3(0.0, 1.50, -54.0),   // 18
      new THREE.Vector3(-1.2, 1.56, -58.0),  // 19
      new THREE.Vector3(-1.8, 1.60, -61.5),  // 20
      new THREE.Vector3(-1.0, 1.68, -66.5),  // 21
      new THREE.Vector3(0.0, 2.02, -74.5),   // 22: Symmetrical Pool & Armillary Iris vista
      new THREE.Vector3(0.0, 2.18, -78.5),   // 23: Centered on Bifrost Iris Arch
    ],
    false,
    'centripetal'
  );

  const humanAnchors: GalleryHumanAnchor[] = [
    // Stage 1: Reception Concierge (HIGH 2048px) welcoming arriving guests behind desk
    {
      gender: 'woman',
      avatarId: 'Business_Female_01',
      lod: 'high',
      pose: 'stand',
      clip: 'talk',
      smile: 0.22,
      x: -1.1,
      y: 0.0,
      z: 14.84,
      rotY: 0.08,
    },
    // Two distinct HIGH-res seated clients conversing naturally on tailored chairs
    {
      gender: 'man',
      avatarId: 'Male_Adult_02',
      lod: 'high',
      pose: 'sit',
      clip: 'sit_chair_idle',
      smile: 0.18,
      conversing: true,
      talkOffset: 0,
      x: -2.42,
      y: 0.0,
      z: 17.08,
      rotY: 2.08,
    },
    {
      gender: 'woman',
      avatarId: 'Female_Adult_02',
      lod: 'high',
      pose: 'sit',
      clip: 'sit_chair_idle',
      smile: 0.2,
      conversing: true,
      talkOffset: Math.PI,
      x: 0.22,
      y: 0.0,
      z: 17.08,
      rotY: -2.08,
    },
    // Stage 2: Jabalpur Architectural Experience Gallery (ZERO cloned repeats!)
    // Conversing pair beside sunlit window & left edge of Jabalpur Masterplan (matching studio layout!)
    {
      gender: 'man',
      avatarId: 'Business_Male_01',
      lod: 'high',
      pose: 'stand',
      clip: 'talk',
      conversing: true,
      talkOffset: 0.1,
      smile: 0.16,
      x: -1.86,
      y: 0.0,
      z: -1.85,
      rotY: 1.55,
    },
    // Partner listening near sunlit rim
    {
      gender: 'woman',
      avatarId: 'Business_Female_02',
      lod: 'high',
      pose: 'stand',
      clip: 'listen',
      conversing: true,
      talkOffset: Math.PI,
      smile: 0.2,
      x: -1.52,
      y: 0.0,
      z: -0.85,
      rotY: 2.38,
    },
    // Architect inspecting rear-right edge of Jabalpur city model
    {
      gender: 'man',
      avatarId: 'Male_Adult_03',
      lod: 'high',
      pose: 'stand',
      clip: 'idle_look_around',
      smile: 0.16,
      x: 2.68,
      y: 0.0,
      z: -5.25,
      rotY: -2.52,
    },
    // Visitor admiring right fluted walnut project gallery wall
    {
      gender: 'man',
      avatarId: 'Business_Male_06',
      lod: 'high',
      pose: 'stand',
      clip: 'idle_look_around',
      smile: 0.16,
      x: 3.80,
      y: 0.0,
      z: -6.1,
      rotY: 1.28,
    },
    // Strolling visitor gracefully pacing along the open sunlit west gallery promenade
    {
      gender: 'woman',
      avatarId: 'Business_Female_04',
      lod: 'high',
      pose: 'walk',
      clip: 'stroll',
      smile: 0.18,
      x: -2.85,
      y: 0.0,
      z: -4.2,
      rotY: 0,
      path: [
        [-2.85, 1.4],
        [-2.85, -5.6],
        [-2.45, -5.6],
        [-2.45, 1.4],
      ],
      speed: 0.78,
    },
    // Stage 3: Presenting Architect (HIGH) explaining cyan Scale Model to DISTINCT Client Couple
    {
      gender: 'man',
      avatarId: 'Business_Male_02',
      lod: 'high',
      pose: 'stand',
      clip: 'talk',
      smile: 0.2,
      x: -2.98,
      y: 0.0,
      z: -23.15,
      rotY: 1.52,
    },
    {
      gender: 'man',
      avatarId: 'Business_Male_03',
      lod: 'high',
      pose: 'stand',
      clip: 'listen',
      smile: 0.16,
      x: 2.92,
      y: 0.0,
      z: -23.28,
      rotY: -1.78,
    },
    {
      gender: 'woman',
      avatarId: 'Business_Female_03',
      lod: 'high',
      pose: 'stand',
      clip: 'idle_look_around',
      smile: 0.22,
      x: 2.68,
      y: 0.0,
      z: -22.45,
      rotY: -2.04,
    },
  ];

  let videosEnabled = true;
  const setVideosActive = (active: boolean) => {
    if (videosEnabled === active) return;
    videosEnabled = active;
    if (!active) {
      videos.forEach((v) => {
        if (v.started) v.video.pause();
      });
    }
  };

  let lastTvChannel = 0;

  return {
    root,
    starfieldPoints,
    slidingFrames,
    maquetteTurntable,
    chandelierGroup,
    chandelierLight,
    chandelierGlowMats,
    fanGroup,
    tvScreenMat,
    louvers,
    pocketDoor,
    starCoreGroup,
    starHaloSprite,
    galaxyGroup,
    videos,
    humanAnchors,
    jabalpurPickables: jabalpurExp.pickables,
    setJabalpurHighlight: jabalpurExp.setHighlight,
    getJabalpurWorldFocus: jabalpurExp.getWorldFocus,
    attachGltfProps,
    setVideosActive,
    update(timeSec, dt, progress, mech, reduced, pauseMaquetteSpin = false, pauseJabalpurSpin = false) {
      // 1) Lazily start & upload VideoTextures ONLY when inside Stage 02 Jabalpur or Stage 04 TV (zero bytes on slow networks!)
      const inStage02Videos = progress >= 0.11 && progress <= 0.34;
      const inStage04Tv = progress >= 0.51 && progress <= 0.81;
      if (!lowNet && videosEnabled && (inStage02Videos || inStage04Tv)) {
        if (inStage04Tv) {
          const tvVid = videos[mech.tvChannel % videos.length];
          ensureVideoStarted(tvVid);
          if (tvVid?.ready && !tvVid.video.paused) tvVid.texture.needsUpdate = true;
        } else {
          [1, 0, 2].forEach((vi) => {
            const v = videos[vi];
            ensureVideoStarted(v);
            if (v?.ready && !v.video.paused) v.texture.needsUpdate = true;
          });
        }
      } else {
        for (let i = 0; i < videos.length; i++) {
          if (videos[i].started && !videos[i].video.paused) videos[i].video.pause();
        }
      }

      // Switch TV Video Channel live if requested
      if (mech.tvChannel !== lastTvChannel) {
        lastTvChannel = mech.tvChannel;
        const chosen = videos[mech.tvChannel % videos.length];
        if (chosen && chosen.ready) {
          tvScreenMat.map = chosen.texture;
          tvScreenMat.emissiveMap = chosen.texture;
          tvScreenMat.needsUpdate = true;
        }
      }

      // 2) Stage 2: Gentle slow showcase rotation on Central Jabalpur Model turntable (pauses when inspecting!)
      if (!reduced) {
        if (!pauseJabalpurSpin) {
          jabalpurExp.turntable.rotation.y += dt * 0.025;
        }

        // 3) Stage 3: Gentle slow turntable rotation (pauses cleanly when user locks 360° manual orbit!) + moving township cars
        if (!pauseMaquetteSpin) {
          maquetteTurntable.rotation.y += dt * 0.06;
        }
        miniCars.forEach((mc) => {
          const ang = timeSec * mc.speed + mc.offset;
          mc.mesh.position.x = Math.cos(ang) * mc.radius;
          mc.mesh.position.z = Math.sin(ang) * mc.radius;
          mc.mesh.rotation.y = -ang + Math.PI / 2;
        });
      }

      // 4) Stage 4 Mechanisms:
      // Jhoomar Light Level
      const jIntensity = mech.chandelierLevel === 'bright' ? 14 : mech.chandelierLevel === 'dim' ? 5 : 0;
      chandelierLight.intensity += (jIntensity - chandelierLight.intensity) * Math.min(1, dt * 8);
      const emScale = mech.chandelierLevel === 'bright' ? 1.25 : mech.chandelierLevel === 'dim' ? 0.55 : 0.06;
      chandelierGlowMats[0].emissiveIntensity = emScale;
      chandelierGlowMats[1].emissiveIntensity = emScale * 0.22;
      if (!reduced) {
        chandelierGroup.rotation.y = Math.sin(timeSec * 0.35) * 0.04;
      }

      // Ceiling Fan (Pankha)
      const radPerSec = mech.fanSpeed === 2 ? 7.8 : mech.fanSpeed === 1 ? 3.1 : 0;
      if (!reduced && radPerSec > 0) {
        fanGroup.rotation.y -= dt * radPerSec;
      }

      // Motorized Acoustic Wall Louvers & Sliding Pocket Screen
      const louverTarget =
        mech.wallMode === 'open'
          ? 0.05
          : mech.wallMode === 'closed'
          ? 1.18
          : 0.62 + Math.sin(timeSec * 0.85) * 0.52;
      louvers.forEach((lv, i) => {
        const waveOffset = mech.wallMode === 'auto' ? Math.sin(timeSec * 0.85 + i * 0.28) * 0.52 + 0.62 : louverTarget;
        lv.rotation.y += (waveOffset - lv.rotation.y) * Math.min(1, dt * 5);
      });
      const pocketTargetX = mech.wallMode === 'closed' ? 0.0 : mech.wallMode === 'open' ? 2.05 : 1.0 + Math.sin(timeSec * 0.4) * 0.95;
      pocketDoor.position.x += (pocketTargetX - pocketDoor.position.x) * Math.min(1, dt * 3.5);

      // 5) Stage 5: Kinetic Gold Armillary Sculpture, Subtle Water Ripple & Full 3D Bifrost Portal Flight
      if (!reduced) {
        starCoreGroup.rotation.y = timeSec * 0.28;
        starCoreGroup.rotation.x = Math.sin(timeSec * 0.4) * 0.08;
        const warpT = THREE.MathUtils.clamp((progress - 0.90) / 0.10, 0, 1);
        const pulse = 1 + Math.sin(timeSec * 1.8) * 0.05 + warpT * 0.55;
        starHaloSprite.scale.set(4.6 * pulse, 4.6 * pulse, 1);
        if (waterRippleMat.normalMap) {
          waterRippleMat.normalMap.offset.x = (timeSec * 0.012) % 1;
          waterRippleMat.normalMap.offset.y = (timeSec * 0.008) % 1;
        }
        spiralPoints.rotation.y += dt * 0.012;
      }
      updateBifrost(progress, timeSec, dt, reduced);
    },
    evaluateCamera(progress, _lookYawOffset, _lookPitchOffset, outPos, outLook, lateralOffset = 0) {
      const clamped = THREE.MathUtils.clamp(progress, 0, 1);
      if (clamped <= 0.905) {
        const u = THREE.MathUtils.clamp(clamped / 0.905, 0, 1);
        camCurve.getPoint(u, outPos);
        lookCurve.getPoint(u, outLook);
      } else {
        // Bifrost Bridge Portal Hyper-Flight: surges straight along -Z through open Armillary Iris & swirling tunnel
        const basePos = new THREE.Vector3();
        const baseLook = new THREE.Vector3();
        camCurve.getPoint(1, basePos);
        lookCurve.getPoint(1, baseLook);
        const bRaw = THREE.MathUtils.clamp((clamped - 0.905) / 0.095, 0, 1);
        const bAccel = bRaw * bRaw * (0.28 + 0.72 * bRaw);
        outPos.set(
          THREE.MathUtils.lerp(basePos.x, 0.0, Math.min(1, bRaw * 3.0)),
          THREE.MathUtils.lerp(basePos.y, 1.84, THREE.MathUtils.smoothstep(bRaw, 0.0, 0.35)),
          THREE.MathUtils.lerp(basePos.z, -128.0, bAccel)
        );
        const tunnelLook = new THREE.Vector3(0.0, 1.84, outPos.z - 22.0);
        outLook.copy(baseLook).lerp(tunnelLook, THREE.MathUtils.smoothstep(bRaw, 0.0, 0.28));
      }

      // Collision-aware lateral exploration offset perpendicular to current walking path
      const warpIntensity = THREE.MathUtils.clamp((clamped - 0.91) / 0.09, 0, 1);
      if (Math.abs(lateralOffset) > 0.001 && warpIntensity < 0.12) {
        const fwd = new THREE.Vector3().subVectors(outLook, outPos).setY(0);
        if (fwd.lengthSq() > 1e-4) {
          fwd.normalize();
          const right = new THREE.Vector3(-fwd.z, 0, fwd.x);
          outPos.addScaledVector(right, lateralOffset);
          outLook.addScaledVector(right, lateralOffset * 0.45);
        }
        clampGalleryPosition(outPos);
      }

      // Horizon-calibrated 76° wide architectural lens widens smoothly during Bifrost Hyper-Vortex Travel
      const fov = 76 + warpIntensity * warpIntensity * 22;
      const bloomBoost = warpIntensity * 0.52;
      return { fov, bloomBoost, warpIntensity };
    },
    disposeVideos() {
      videos.forEach((v) => {
        v.video.pause();
        v.video.removeAttribute('src');
        v.video.load();
      });
    },
  };
}
