import * as THREE from 'three';
import { ResourceRegistry } from '../materials';
import { addL, LivingRoomArchMaterials } from './LivingRoomArchitecture';

export interface LivingRoomLightingResult {
  chandelierGroup: THREE.Group;
  chandelierLight: THREE.PointLight;
  chandelierGlowMats: THREE.MeshStandardMaterial[];
  fanGroup: THREE.Group;
}

/**
 * Dual-ring sculptural champagne-gold circular pendant (`Jhoomar`, matching IMAGE 02),
 * minimalist matte-walnut ceiling fan tucked near the dining threshold,
 * golden window daylight RectAreaLight, ceiling wash, TV wall graze, and recessed downlights.
 */
export function buildLivingRoomLighting(
  parent: THREE.Group,
  reg: ResourceRegistry,
  arch: LivingRoomArchMaterials,
  downlightEmitterMat: THREE.Material
): LivingRoomLightingResult {
  const ceilingY = 3.62;
  const centerZ = -46.1;

  // 1. Sculptural Dual-Ring Champagne-Gold Pendant Chandelier (`Jhoomar`)
  const chandelierGroup = new THREE.Group();
  chandelierGroup.position.set(0.0, ceilingY, centerZ);
  parent.add(chandelierGroup);

  const ringGlowMat = reg.trackMaterial(
    new THREE.MeshStandardMaterial({
      color: 0xfff0d4,
      emissive: 0xffc66f,
      emissiveIntensity: 1.25,
      roughness: 0.22,
    })
  );
  const trimGlowMat = reg.trackMaterial(
    new THREE.MeshStandardMaterial({
      color: 0xd9b36b,
      emissive: 0xffc66f,
      emissiveIntensity: 0.28,
      roughness: 0.26,
      metalness: 0.88,
    })
  );
  const chandelierGlowMats = [ringGlowMat, trimGlowMat];

  // Ceiling brass canopy + thin vertical suspension cables supporting outer (r=0.92) & inner (r=0.58) rings
  addL(chandelierGroup, reg, new THREE.CylinderGeometry(0.2, 0.24, 0.05, 24), arch.bronzeMat, 0, -0.025, 0);
  addL(chandelierGroup, reg, new THREE.TorusGeometry(0.92, 0.026, 12, 64), ringGlowMat, 0, -0.78, 0, Math.PI / 2, 0, 0);
  addL(chandelierGroup, reg, new THREE.TorusGeometry(0.93, 0.016, 10, 64), trimGlowMat, 0, -0.75, 0, Math.PI / 2, 0, 0);
  addL(chandelierGroup, reg, new THREE.TorusGeometry(0.58, 0.022, 12, 56), ringGlowMat, 0, -1.04, 0, Math.PI / 2, 0, 0);
  [0, (2 * Math.PI) / 3, (4 * Math.PI) / 3].forEach((a) => {
    addL(chandelierGroup, reg, new THREE.CylinderGeometry(0.005, 0.005, 0.78, 6), arch.bronzeMat, Math.cos(a) * 0.92, -0.39, Math.sin(a) * 0.92);
    addL(chandelierGroup, reg, new THREE.CylinderGeometry(0.004, 0.004, 1.04, 6), arch.bronzeMat, Math.cos(a + 0.5) * 0.58, -0.52, Math.sin(a + 0.5) * 0.58);
  });

  const chandelierLight = new THREE.PointLight(0xffe1b5, 14, 14, 2.0);
  chandelierLight.position.set(0, -0.95, 0);
  chandelierGroup.add(chandelierLight);

  // 2. Minimalist Walnut & Brushed-Bronze Ceiling Fan (`fanGroup`, controlled live by `mech.fanSpeed`)
  const fanGroup = new THREE.Group();
  fanGroup.position.set(0, 3.28, -51.8);
  parent.add(fanGroup);
  addL(fanGroup, reg, new THREE.CylinderGeometry(0.02, 0.02, 0.34, 10), arch.bronzeMat, 0, 0.17, 0);
  addL(fanGroup, reg, new THREE.CylinderGeometry(0.16, 0.18, 0.075, 20), arch.charcoalWallMat, 0, 0, 0);
  for (let b = 0; b < 4; b++) {
    const ang = (b * Math.PI) / 2;
    const bladePivot = new THREE.Group();
    bladePivot.rotation.y = ang;
    fanGroup.add(bladePivot);
    addL(bladePivot, reg, new THREE.BoxGeometry(0.76, 0.018, 0.14), arch.walnutMat, 0.46, 0, 0, 0.12, 0, 0);
  }

  // 3. Instanced Recessed Ceiling Downlights
  const dlCoords: Array<[number, number]> = [
    [-4.3, -40.8], [-4.3, -45.6], [-4.3, -50.2],
    [4.3, -40.8], [4.3, -45.6], [4.3, -50.2],
    [-1.8, -38.4], [1.8, -38.4], [-1.8, -52.8], [1.8, -52.8],
  ];
  const trimInst = new THREE.InstancedMesh(reg.trackGeometry(new THREE.CylinderGeometry(0.085, 0.072, 0.032, 16)), arch.bronzeMat, dlCoords.length);
  const bulbInst = new THREE.InstancedMesh(reg.trackGeometry(new THREE.CylinderGeometry(0.052, 0.052, 0.018, 12)), downlightEmitterMat, dlCoords.length);
  const dObj = new THREE.Object3D();
  dlCoords.forEach(([x, z], i) => {
    dObj.position.set(x, 3.4, z); dObj.updateMatrix(); trimInst.setMatrixAt(i, dObj.matrix);
    dObj.position.set(x, 3.384, z); dObj.updateMatrix(); bulbInst.setMatrixAt(i, dObj.matrix);
  });
  trimInst.instanceMatrix.needsUpdate = true;
  bulbInst.instanceMatrix.needsUpdate = true;
  parent.add(trimInst, bulbInst);

  // 4. Physically Balanced Warm Daylight + Architectural Interior Wash (ZERO neon / blue mist!)
  const windowDaylight = new THREE.RectAreaLight(0xffebd0, 4.4, 15.0, 3.2);
  windowDaylight.position.set(-5.55, 1.85, -45.5);
  windowDaylight.lookAt(3.5, 0.5, -46.2);
  parent.add(windowDaylight);

  const overheadWash = new THREE.RectAreaLight(0xfff5e6, 1.95, 6.2, 10.2);
  overheadWash.position.set(0, 3.55, -46.0);
  overheadWash.lookAt(0, 0, -46.0);
  parent.add(overheadWash);

  const tvWallGraze = new THREE.RectAreaLight(0xffe6c0, 1.5, 6.2, 2.2);
  tvWallGraze.position.set(2.8, 2.35, -46.3);
  tvWallGraze.lookAt(5.65, 1.75, -46.3);
  parent.add(tvWallGraze);

  return { chandelierGroup, chandelierLight, chandelierGlowMats, fanGroup };
}
