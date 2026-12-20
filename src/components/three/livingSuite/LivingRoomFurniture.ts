import * as THREE from 'three';
import { ResourceRegistry } from '../materials';
import { addL, LivingRoomArchMaterials } from './LivingRoomArchitecture';

function createRugTexture(reg: ResourceRegistry): THREE.CanvasTexture {
  const S = 512;
  const c = document.createElement('canvas');
  c.width = S; c.height = S;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#cfc6b8';
    ctx.fillRect(0, 0, S, S);
    let rng = 2243;
    const rand = () => { rng = (rng * 16807) % 2147483647; return (rng - 1) / 2147483646; };
    for (let i = 0; i < 180; i++) {
      ctx.fillStyle = i % 3 === 0 ? `rgba(128,118,106,${0.12 + rand() * 0.22})` : `rgba(244,238,228,${0.15 + rand() * 0.2})`;
      ctx.fillRect(rand() * S, rand() * S, 24 + rand() * 88, 14 + rand() * 64);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return reg.trackTexture(tex);
}

/**
 * Exact furniture layout matching the Living Suite reference photo:
 * L-shaped beige sectional sofa, walnut/espresso leather accent chair,
 * marble & walnut rectangular coffee table, brass round side table, and woven rug.
 */
export function buildLivingRoomFurniture(
  parent: THREE.Group,
  reg: ResourceRegistry,
  arch: LivingRoomArchMaterials,
  marbleTex: THREE.CanvasTexture
): void {
  const rugTex = createRugTexture(reg);
  const rugMat = reg.trackMaterial(new THREE.MeshStandardMaterial({ map: rugTex, roughness: 0.96, metalness: 0 }));
  const oatmealMat = reg.trackMaterial(new THREE.MeshStandardMaterial({ color: 0xd9cfc0, roughness: 0.88, metalness: 0 }));
  const cushionRustMat = reg.trackMaterial(new THREE.MeshStandardMaterial({ color: 0x9b5a3a, roughness: 0.9 }));
  const cushionGreyMat = reg.trackMaterial(new THREE.MeshStandardMaterial({ color: 0x736c65, roughness: 0.9 }));
  const leatherDarkMat = reg.trackMaterial(new THREE.MeshStandardMaterial({ color: 0x2a2420, roughness: 0.44, metalness: 0.06 }));
  const marbleTopMat = reg.trackMaterial(new THREE.MeshStandardMaterial({ map: marbleTex, roughness: 0.26, metalness: 0.06, envMapIntensity: 0.82 }));

  // 1. Large woven abstract textured area rug cleanly above oak floor (zero coplanar flicker!)
  addL(parent, reg, new THREE.BoxGeometry(5.6, 0.016, 5.4), rugMat, -0.35, 0.018, -46.3);

  // 2. L-Shaped Oatmeal/Beige Sectional Sofa (window wing + rear wing facing TV wall!)
  const sofa = new THREE.Group();
  parent.add(sofa);
  // Main wing along left window side (x = -2.55, z = -44.2..-49.2) facing +X toward TV
  addL(sofa, reg, new THREE.BoxGeometry(1.18, 0.16, 4.9), arch.walnutMat, -2.55, 0.1, -46.7);
  [0, 1, 2, 3].forEach((i) => {
    addL(sofa, reg, new THREE.BoxGeometry(1.06, 0.22, 1.18), oatmealMat, -2.48, 0.29, -44.85 - i * 1.22, 0, 0, 0, true);
    addL(sofa, reg, new THREE.BoxGeometry(0.24, 0.42, 1.14), oatmealMat, -2.92, 0.62, -44.85 - i * 1.22, 0, 0, -0.1, true);
  });
  addL(sofa, reg, new THREE.BoxGeometry(1.16, 0.56, 0.2), oatmealMat, -2.55, 0.42, -44.16, 0, 0, 0, true);
  addL(sofa, reg, new THREE.BoxGeometry(0.22, 0.72, 4.94), oatmealMat, -3.08, 0.48, -46.7, 0, 0, 0, true);

  // Rear L-return wing facing -Z/+X toward coffee table (x = -2.55..+1.35, z = -48.6)
  addL(sofa, reg, new THREE.BoxGeometry(3.2, 0.16, 1.16), arch.walnutMat, -0.35, 0.1, -48.62);
  [0, 1, 2].forEach((i) => {
    addL(sofa, reg, new THREE.BoxGeometry(1.02, 0.22, 1.04), oatmealMat, -1.35 + i * 1.05, 0.29, -48.55, 0, 0, 0, true);
    addL(sofa, reg, new THREE.BoxGeometry(0.98, 0.42, 0.24), oatmealMat, -1.35 + i * 1.05, 0.62, -48.98, 0.1, 0, 0, true);
  });
  addL(sofa, reg, new THREE.BoxGeometry(3.25, 0.72, 0.22), oatmealMat, -0.35, 0.48, -49.14, 0, 0, 0, true);

  // Styled throw pillows (terracotta-rust, charcoal-grey & oatmeal accents)
  addL(sofa, reg, new THREE.BoxGeometry(0.14, 0.4, 0.4), cushionRustMat, -2.62, 0.58, -45.65, 0.08, 0.25, -0.2);
  addL(sofa, reg, new THREE.BoxGeometry(0.14, 0.38, 0.38), cushionGreyMat, -2.62, 0.56, -47.95, 0, -0.22, -0.18);
  addL(sofa, reg, new THREE.BoxGeometry(0.4, 0.38, 0.14), cushionGreyMat, 0.42, 0.56, -48.68, 0.22, -0.25, 0);

  // 3. Designer Walnut & Espresso-Black Leather Accent Lounge Chair (foreground left-center)
  const chair = new THREE.Group();
  chair.position.set(-1.35, 0, -43.35);
  chair.rotation.y = 2.48; // Angled gracefully toward coffee table & TV wall!
  parent.add(chair);
  addL(chair, reg, new THREE.BoxGeometry(0.76, 0.13, 0.74), leatherDarkMat, 0, 0.37, 0.02, -0.06, 0, 0, true);
  addL(chair, reg, new THREE.BoxGeometry(0.74, 0.52, 0.13), leatherDarkMat, 0, 0.65, -0.32, -0.28, 0, 0, true);
  addL(chair, reg, new THREE.BoxGeometry(0.38, 0.34, 0.11), oatmealMat, 0.02, 0.56, -0.16, -0.28, 0.18, 0);
  // Sculpted angled walnut arm & leg frame
  [-0.41, 0.41].forEach((ax) => {
    addL(chair, reg, new THREE.BoxGeometry(0.055, 0.055, 0.76), arch.walnutMat, ax, 0.58, -0.02, -0.06, 0, 0, true);
    addL(chair, reg, new THREE.BoxGeometry(0.05, 0.58, 0.06), arch.walnutMat, ax, 0.29, 0.3, -0.1, 0, 0, true);
    addL(chair, reg, new THREE.BoxGeometry(0.05, 0.56, 0.06), arch.walnutMat, ax, 0.28, -0.3, 0.22, 0, 0, true);
  });

  // 4. Central Rectangular Natural Marble Coffee Table on Recessed Walnut Drawer Base
  addL(parent, reg, new THREE.BoxGeometry(1.54, 0.06, 1.54), marbleTopMat, 0.12, 0.41, -46.3, 0, 0, 0, true);
  addL(parent, reg, new THREE.BoxGeometry(1.42, 0.32, 1.42), arch.walnutMat, 0.12, 0.22, -46.3, 0, 0, 0, true);
  addL(parent, reg, new THREE.BoxGeometry(1.36, 0.06, 1.36), arch.charcoalWallMat, 0.12, 0.03, -46.3);
  addL(parent, reg, new THREE.BoxGeometry(1.44, 0.014, 0.014), arch.bronzeMat, 0.12, 0.22, -45.58);

  // 5. Round Walnut & Brushed-Bronze Side Table beside foreground sofa arm & lounge chair (matching IMAGE 02!)
  addL(parent, reg, new THREE.CylinderGeometry(0.3, 0.3, 0.04, 28), arch.walnutMat, -2.28, 0.56, -43.48, 0, 0, 0, true);
  addL(parent, reg, new THREE.CylinderGeometry(0.03, 0.036, 0.54, 14), arch.bronzeMat, -2.28, 0.27, -43.48);
  addL(parent, reg, new THREE.CylinderGeometry(0.17, 0.19, 0.025, 24), arch.bronzeMat, -2.28, 0.0125, -43.48);
}
