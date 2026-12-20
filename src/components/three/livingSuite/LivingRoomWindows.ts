import * as THREE from 'three';
import { ResourceRegistry } from '../materials';
import { addL, LivingRoomArchMaterials } from './LivingRoomArchitecture';

function createGardenSkyTex(reg: ResourceRegistry): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 512;
  const ctx = c.getContext('2d');
  if (ctx) {
    const g = ctx.createLinearGradient(0, 0, 0, 512);
    g.addColorStop(0.0, '#96b9d9');
    g.addColorStop(0.45, '#d5e4ee');
    g.addColorStop(0.75, '#f6e1be');
    g.addColorStop(1.0, '#c2c8a8');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 1024, 512);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return reg.trackTexture(tex);
}

/**
 * Full-height black-steel mullioned windows, transparent glazing, sheer linen curtains,
 * motorized exterior bronze shading louvers (`louvers`), and a sunlit Indian garden exterior.
 */
export function buildLivingRoomWindows(
  parent: THREE.Group,
  reg: ResourceRegistry,
  arch: LivingRoomArchMaterials
): THREE.Mesh[] {
  const steelMat = reg.trackMaterial(
    new THREE.MeshStandardMaterial({ color: 0x1a1a1c, roughness: 0.36, metalness: 0.84 })
  );
  const glassMat = reg.trackMaterial(
    new THREE.MeshPhysicalMaterial({
      color: 0xf4f9ff,
      transparent: true,
      opacity: 0.08,
      roughness: 0.03,
      metalness: 0.05,
      ior: 1.5,
      depthWrite: false,
    })
  );
  const sheerMat = reg.trackMaterial(
    new THREE.MeshStandardMaterial({
      color: 0xf2ebe0,
      transparent: true,
      opacity: 0.42,
      roughness: 0.92,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );

  // Full-height floor-to-ceiling black steel curtain wall along x = -5.85 (z = -35.6..-54.2)
  addL(parent, reg, new THREE.BoxGeometry(0.22, 0.12, 19.2), steelMat, -5.88, 0.06, -45.0);
  addL(parent, reg, new THREE.BoxGeometry(0.22, 0.18, 19.2), steelMat, -5.88, 3.56, -45.0);
  addL(parent, reg, new THREE.PlaneGeometry(18.8, 3.45), glassMat, -5.88, 1.82, -45.0, 0, Math.PI / 2, 0);
  for (let i = 0; i <= 10; i++) {
    const mz = -36.0 - i * 1.8;
    addL(parent, reg, new THREE.BoxGeometry(0.11, 3.5, 0.075), steelMat, -5.88, 1.82, mz, 0, 0, 0, true);
  }
  addL(parent, reg, new THREE.BoxGeometry(0.08, 0.055, 18.8), steelMat, -5.88, 2.58, -45.0);

  // Draped sheer ivory linen curtains framing foreground & rear ends of the window bay
  [
    [-5.62, -37.2, 1.8],
    [-5.62, -53.3, 1.6],
  ].forEach(([cx, cz, width]) => {
    for (let f = 0; f < 5; f++) {
      addL(
        parent,
        reg,
        new THREE.CylinderGeometry(0.09, 0.11, 3.42, 10, 1, true, 0, Math.PI),
        sheerMat,
        cx + (f % 2 === 0 ? 0.025 : -0.025),
        1.72,
        cz - width * 0.4 + f * (width * 0.2),
        0,
        Math.PI / 2,
        0
      );
    }
  });

  // Motorized Exterior Vertical Bronze Shading Louvers along x = -6.08 (controlled live by `mech.wallMode`!)
  const louvers: THREE.Mesh[] = [];
  const louverGeo = reg.trackGeometry(new THREE.BoxGeometry(0.032, 3.38, 0.28));
  for (let i = 0; i < 12; i++) {
    const lz = -38.4 - i * 1.25;
    const lv = new THREE.Mesh(louverGeo, arch.bronzeMat);
    lv.position.set(-6.08, 1.82, lz);
    lv.castShadow = true;
    lv.receiveShadow = true;
    parent.add(lv);
    louvers.push(lv);
  }

  // Sunlit Indian Garden Terrace, Lawn, Varied 3D Trees & Neighboring White Villa outside x = -6.2 .. -18
  const patioMat = reg.trackMaterial(new THREE.MeshStandardMaterial({ color: 0xbcb3a4, roughness: 0.88 }));
  const grassMat = reg.trackMaterial(new THREE.MeshStandardMaterial({ color: 0x52753b, roughness: 0.94 }));
  const barkMat = reg.trackMaterial(new THREE.MeshStandardMaterial({ color: 0x523f30, roughness: 0.92 }));
  const foliageMat = reg.trackMaterial(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.82 }));
  const skyTex = createGardenSkyTex(reg);

  addL(parent, reg, new THREE.BoxGeometry(2.6, 0.14, 24.0), patioMat, -7.2, -0.07, -45.5);
  addL(parent, reg, new THREE.BoxGeometry(12.0, 0.18, 28.0), grassMat, -14.2, -0.1, -45.5);
  addL(parent, reg, new THREE.PlaneGeometry(34.0, 14.0), reg.trackMaterial(new THREE.MeshBasicMaterial({ map: skyTex, fog: false })), -19.8, 5.2, -45.5, 0, Math.PI / 2, 0);

  // Subtle modern white neighbouring villa visible across the lush trees
  addL(parent, reg, new THREE.BoxGeometry(4.2, 6.2, 8.2), arch.plasterMat, -16.8, 3.1, -47.0);
  addL(parent, reg, new THREE.BoxGeometry(4.6, 0.25, 8.6), arch.charcoalWallMat, -16.8, 6.32, -47.0);

  // 16 Instanced lush garden trees & shrubs bathed in morning sunlight
  const eTrunk = new THREE.InstancedMesh(reg.trackGeometry(new THREE.CylinderGeometry(0.1, 0.16, 1, 8)), barkMat, 16);
  const eCrown = new THREE.InstancedMesh(reg.trackGeometry(new THREE.DodecahedronGeometry(1, 1)), foliageMat, 16);
  const dummy = new THREE.Object3D();
  const cObj = new THREE.Color();
  for (let i = 0; i < 16; i++) {
    const tx = -9.4 - (i % 3) * 1.9;
    const tz = -37.2 - i * 1.1;
    const th = i % 4 === 0 ? 2.1 : 3.8 + (i % 3) * 1.05;
    dummy.position.set(tx, th * 0.24, tz); dummy.rotation.set(0, 0, 0); dummy.scale.set(1, th * 0.48, 1); dummy.updateMatrix();
    eTrunk.setMatrixAt(i, dummy.matrix);
    const cr = th < 2.5 ? 0.68 : 1.32 + (i % 3) * 0.28;
    dummy.position.set(tx, th * 0.52 + cr * 0.35, tz); dummy.rotation.set(0, i * 0.8, 0); dummy.scale.set(cr, cr * 0.8, cr); dummy.updateMatrix();
    eCrown.setMatrixAt(i, dummy.matrix);
    cObj.setHex([0x4c7c37, 0x62923f, 0x436f32, 0x72a148][i % 4]);
    eCrown.setColorAt(i, cObj);
  }
  eTrunk.instanceMatrix.needsUpdate = true;
  eCrown.instanceMatrix.needsUpdate = true;
  if (eCrown.instanceColor) eCrown.instanceColor.needsUpdate = true;
  parent.add(eTrunk, eCrown);

  return louvers;
}
