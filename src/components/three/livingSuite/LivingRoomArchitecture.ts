import * as THREE from 'three';
import { ArchitecturalMaterials, ResourceRegistry } from '../materials';

export function addL(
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

/** High-resolution warm herringbone / chevron engineered oak parquet texture. */
function createHerringboneOakTex(reg: ResourceRegistry): THREE.CanvasTexture {
  const S = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = S;
  canvas.height = S;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#8b684a';
    ctx.fillRect(0, 0, S, S);
    let rng = 5519;
    const rand = () => {
      rng = (rng * 16807) % 2147483647;
      return (rng - 1) / 2147483646;
    };
    const colW = 64;
    const rowH = 26;
    for (let cx = -1; cx < S / colW + 2; cx++) {
      const dir = cx % 2 === 0 ? 1 : -1;
      for (let ry = -4; ry < S / rowH + 6; ry++) {
        ctx.save();
        ctx.translate(cx * colW, ry * rowH);
        ctx.transform(1, dir * 0.42, 0, 1, 0, 0);
        const shade = Math.round((rand() - 0.5) * 26);
        ctx.fillStyle = `rgb(${144 + shade}, ${108 + Math.round(shade * 0.8)}, ${76 + Math.round(shade * 0.6)})`;
        ctx.fillRect(1, 1, colW - 2, rowH - 2);
        ctx.fillStyle = `rgba(60, 38, 22, ${0.08 + rand() * 0.08})`;
        ctx.fillRect(2, rowH * 0.4, colW - 4, 2);
        ctx.strokeStyle = 'rgba(48, 30, 18, 0.35)';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(0, 0, colW, rowH);
        ctx.restore();
      }
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3.6, 5.8);
  tex.anisotropy = 8;
  return reg.trackTexture(tex);
}

export interface LivingRoomArchMaterials {
  oakFloorMat: THREE.MeshStandardMaterial;
  plasterMat: THREE.MeshStandardMaterial;
  charcoalWallMat: THREE.MeshStandardMaterial;
  walnutMat: THREE.MeshStandardMaterial;
  bronzeMat: THREE.MeshStandardMaterial;
}

export function buildLivingRoomArchitecture(
  parent: THREE.Group,
  mats: ArchitecturalMaterials,
  reg: ResourceRegistry,
  warmStripMat: THREE.Material
): LivingRoomArchMaterials {
  const oakTex = createHerringboneOakTex(reg);
  const oakFloorMat = reg.trackMaterial(
    new THREE.MeshStandardMaterial({
      map: oakTex,
      roughness: 0.42, // Natural oiled oak sheen — NO mirror gloss!
      metalness: 0.04,
      roughnessMap: mats.imperfectionRoughMap,
      envMapIntensity: 0.56,
    })
  );
  const plasterMat = reg.trackMaterial(
    new THREE.MeshStandardMaterial({ color: 0xe8e0d4, roughness: 0.88, metalness: 0.0, envMapIntensity: 0.32 })
  );
  const charcoalWallMat = reg.trackMaterial(
    new THREE.MeshStandardMaterial({ color: 0x262628, roughness: 0.8, metalness: 0.05, envMapIntensity: 0.3 })
  );
  const walnutMat = mats.walnutWood.clone();
  reg.trackMaterial(walnutMat);
  const bronzeMat = reg.trackMaterial(
    new THREE.MeshStandardMaterial({ color: 0xc9a362, roughness: 0.3, metalness: 0.86, envMapIntensity: 1.15 })
  );

  // Continuous herringbone oak floor across Living Room (z = -34.8..-54.8) & Dining (z = -54.8..-61.0)
  const roomZ = -44.8;
  const ceilingH = 3.65;
  addL(parent, reg, new THREE.BoxGeometry(12.2, 0.25, 26.8), oakFloorMat, 0, -0.125, -48.0);

  // Continuous finished warm plaster ceiling + recessed tray coffer & concealed warm perimeter LED cove
  addL(parent, reg, new THREE.BoxGeometry(12.4, 0.28, 20.4), plasterMat, 0, ceilingH + 0.14, roomZ);
  // Dropped outer ceiling soffits forming crisp recessed tray (x = -3.4..+3.4, z = -39.4..-51.6)
  addL(parent, reg, new THREE.BoxGeometry(2.6, 0.24, 20.2), plasterMat, -4.7, ceilingH - 0.12, roomZ);
  addL(parent, reg, new THREE.BoxGeometry(2.6, 0.24, 20.2), plasterMat, 4.7, ceilingH - 0.12, roomZ);
  addL(parent, reg, new THREE.BoxGeometry(6.8, 0.24, 4.8), plasterMat, 0, ceilingH - 0.12, -37.2);
  addL(parent, reg, new THREE.BoxGeometry(6.8, 0.24, 3.2), plasterMat, 0, ceilingH - 0.12, -53.2);
  // Warm concealed perimeter LED cove lighting glowing inside tray lip
  addL(parent, reg, new THREE.BoxGeometry(6.78, 0.036, 0.08), warmStripMat, 0, ceilingH - 0.21, -39.62);
  addL(parent, reg, new THREE.BoxGeometry(6.78, 0.036, 0.08), warmStripMat, 0, ceilingH - 0.21, -51.58);
  addL(parent, reg, new THREE.BoxGeometry(0.08, 0.036, 12.0), warmStripMat, -3.38, ceilingH - 0.21, -45.6);
  addL(parent, reg, new THREE.BoxGeometry(0.08, 0.036, 12.0), warmStripMat, 3.38, ceilingH - 0.21, -45.6);
  // Slim recessed black linear ceiling track on left window side
  addL(parent, reg, new THREE.BoxGeometry(0.055, 0.024, 14.0), charcoalWallMat, -4.45, ceilingH - 0.245, -45.6);

  // Rear deep matte charcoal feature wall at z = -54.8 framing wide dining opening (x = -3.15..+3.15, h = 2.95)
  addL(parent, reg, new THREE.BoxGeometry(3.05, ceilingH + 0.2, 0.34), charcoalWallMat, -4.68, ceilingH / 2, -54.8);
  addL(parent, reg, new THREE.BoxGeometry(3.05, ceilingH + 0.2, 0.34), charcoalWallMat, 4.68, ceilingH / 2, -54.8);
  addL(parent, reg, new THREE.BoxGeometry(6.4, ceilingH - 2.95, 0.34), charcoalWallMat, 0, 2.95 + (ceilingH - 2.95) / 2, -54.8);

  // Right structural wall backing (x = +5.9) & crisp skirting/baseboards
  addL(parent, reg, new THREE.BoxGeometry(0.32, ceilingH + 0.2, 20.4), plasterMat, 5.95, ceilingH / 2, roomZ);
  addL(parent, reg, new THREE.BoxGeometry(0.04, 0.1, 20.2), walnutMat, 5.76, 0.05, roomZ);
  addL(parent, reg, new THREE.BoxGeometry(3.05, 0.1, 0.04), walnutMat, -4.68, 0.05, -54.61);
  addL(parent, reg, new THREE.BoxGeometry(3.05, 0.1, 0.04), walnutMat, 4.68, 0.05, -54.61);

  // Front return wall closing cleanly against Stage 03 doorway (x = -3.76..3.76, h = 4.0)
  addL(parent, reg, new THREE.BoxGeometry(2.5, ceilingH + 0.2, 0.32), plasterMat, -4.95, ceilingH / 2, -35.0);
  addL(parent, reg, new THREE.BoxGeometry(2.5, ceilingH + 0.2, 0.32), plasterMat, 4.95, ceilingH / 2, -35.0);

  return { oakFloorMat, plasterMat, charcoalWallMat, walnutMat, bronzeMat };
}
