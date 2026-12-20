import * as THREE from 'three';
import { ResourceRegistry } from '../materials';
import { addL, LivingRoomArchMaterials } from './LivingRoomArchitecture';

/** Indoor sculptural Monstera/Fiddle-Leaf planter, floral vase, domed brass lamp, books & ceramics. */
export function buildLivingRoomDecor(
  parent: THREE.Group,
  reg: ResourceRegistry,
  arch: LivingRoomArchMaterials,
  downlightEmitterMat: THREE.Material
): void {
  const ceramicWhite = reg.trackMaterial(new THREE.MeshStandardMaterial({ color: 0xf0e9df, roughness: 0.42, metalness: 0.04 }));
  const ceramicSpeckled = reg.trackMaterial(new THREE.MeshStandardMaterial({ color: 0xc2b9ac, roughness: 0.72 }));
  const leafDark = reg.trackMaterial(new THREE.MeshStandardMaterial({ color: 0x2f5f2e, roughness: 0.68, side: THREE.DoubleSide }));
  const leafLight = reg.trackMaterial(new THREE.MeshStandardMaterial({ color: 0x4b803a, roughness: 0.64, side: THREE.DoubleSide }));
  const glassVase = reg.trackMaterial(new THREE.MeshPhysicalMaterial({ color: 0xeef6f8, transparent: true, opacity: 0.45, roughness: 0.06, ior: 1.5 }));
  const flowerWhite = reg.trackMaterial(new THREE.MeshStandardMaterial({ color: 0xf9f5ee, roughness: 0.78 }));
  const trayDark = reg.trackMaterial(new THREE.MeshStandardMaterial({ color: 0x22201e, roughness: 0.45, metalness: 0.2 }));

  // 1. Lush foreground Monstera/architectural plant at front-left window corner
  const addPlanter = (px: number, pz: number, sc = 1) => {
    const pg = new THREE.Group();
    pg.position.set(px, 0, pz);
    pg.scale.setScalar(sc);
    parent.add(pg);
    addL(pg, reg, new THREE.CylinderGeometry(0.28, 0.21, 0.54, 20), ceramicSpeckled, 0, 0.27, 0, 0, 0, 0, true);
    const lGeo = reg.trackGeometry(new THREE.SphereGeometry(0.22, 8, 6));
    for (let i = 0; i < 11; i++) {
      const a = (i / 11) * Math.PI * 2;
      const leaf = new THREE.Mesh(lGeo, i % 2 === 0 ? leafDark : leafLight);
      leaf.position.set(Math.cos(a) * 0.22, 0.74 + (i % 3) * 0.2, Math.sin(a) * 0.22);
      leaf.scale.set(0.68, 0.14, 1.52);
      leaf.rotation.set(0.42, -a + Math.PI / 2, (i % 2 === 0 ? 1 : -1) * 0.22);
      pg.add(leaf);
    }
  };
  addPlanter(-4.85, -42.4, 1.08);
  addPlanter(-4.35, -53.2, 0.85);

  // 2. Domed brushed-brass mushroom lamp on foreground round side table (-2.28, 0.58, -43.48)
  addL(parent, reg, new THREE.CylinderGeometry(0.085, 0.095, 0.025, 18), arch.bronzeMat, -2.28, 0.592, -43.48);
  addL(parent, reg, new THREE.CylinderGeometry(0.015, 0.018, 0.3, 12), arch.bronzeMat, -2.28, 0.75, -43.48);
  addL(parent, reg, new THREE.SphereGeometry(0.155, 22, 12, 0, Math.PI * 2, 0, Math.PI * 0.55), arch.bronzeMat, -2.28, 0.91, -43.48);
  addL(parent, reg, new THREE.CylinderGeometry(0.12, 0.12, 0.012, 18), downlightEmitterMat, -2.28, 0.895, -43.48);

  // 3. Coffee table styling: white lily floral cluster in glass vase + dark trays + monographs
  addL(parent, reg, new THREE.CylinderGeometry(0.12, 0.1, 0.28, 18), glassVase, 0.12, 0.58, -46.3);
  [
    [0, 0.79, 0, 0.075], [-0.09, 0.76, 0.06, 0.062], [0.09, 0.77, 0.05, 0.064],
    [-0.07, 0.78, -0.07, 0.06], [0.08, 0.78, -0.06, 0.06], [0.01, 0.85, -0.02, 0.058],
  ].forEach(([fx, fy, fz, fr]) => {
    addL(parent, reg, new THREE.SphereGeometry(fr, 10, 8), flowerWhite, 0.12 + fx, fy, -46.3 + fz);
  });
  addL(parent, reg, new THREE.CylinderGeometry(0.24, 0.25, 0.024, 24), trayDark, -0.22, 0.452, -45.95);
  addL(parent, reg, new THREE.BoxGeometry(0.32, 0.032, 0.24), ceramicWhite, 0.42, 0.456, -46.55, 0, 0.18, 0);
  addL(parent, reg, new THREE.BoxGeometry(0.26, 0.026, 0.2), trayDark, 0.42, 0.486, -46.55, 0, 0.1, 0);

  // 4. TV console styling: sculpted white ceramic vase + small warm table lamp on console ends
  addL(parent, reg, new THREE.CylinderGeometry(0.085, 0.135, 0.36, 20), ceramicWhite, 5.36, 0.86, -44.2);
  addL(parent, reg, new THREE.CylinderGeometry(0.06, 0.08, 0.24, 16), ceramicSpeckled, 5.36, 0.8, -48.35);
  addL(parent, reg, new THREE.CylinderGeometry(0.13, 0.17, 0.2, 16), downlightEmitterMat, 5.36, 1.0, -48.35);
}
