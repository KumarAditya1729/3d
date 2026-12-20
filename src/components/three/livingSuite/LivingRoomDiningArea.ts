import * as THREE from 'three';
import { ArchitecturalMaterials, ResourceRegistry } from '../materials';
import { addL, LivingRoomArchMaterials } from './LivingRoomArchitecture';

/**
 * Connected Dining Area visible through the wide walnut-trimmed rear portal (z = -55.0 .. -61.2).
 * Keeps the left passage (x = -2.65) cleanly open for smooth Stage 04 -> Stage 05 Galaxy walkthrough!
 */
export function buildLivingRoomDiningArea(
  parent: THREE.Group,
  mats: ArchitecturalMaterials,
  reg: ResourceRegistry,
  arch: LivingRoomArchMaterials,
  warmStripMat: THREE.Material,
  downlightEmitterMat: THREE.Material
): THREE.Group {
  // Walnut-trimmed portal surround on rear charcoal wall (z = -54.8, open x = -3.15..+3.15, h = 2.95)
  addL(parent, reg, new THREE.BoxGeometry(0.18, 3.05, 0.44), arch.walnutMat, -3.18, 1.525, -54.8);
  addL(parent, reg, new THREE.BoxGeometry(0.18, 3.05, 0.44), arch.walnutMat, 3.18, 1.525, -54.8);
  addL(parent, reg, new THREE.BoxGeometry(6.54, 0.18, 0.44), arch.walnutMat, 0, 2.98, -54.8);

  // Sliding glass/walnut pocket divider on top bronze track (controlled live by `mech.wallMode`!)
  const pocketDoor = new THREE.Group();
  pocketDoor.position.set(1.8, 0, -54.6);
  parent.add(pocketDoor);
  const doorGlass = reg.trackMaterial(
    new THREE.MeshPhysicalMaterial({ color: 0xe6eff4, transparent: true, opacity: 0.14, roughness: 0.08, ior: 1.5, depthWrite: false })
  );
  addL(pocketDoor, reg, new THREE.BoxGeometry(2.15, 2.86, 0.036), doorGlass, 0, 1.44, 0);
  addL(pocketDoor, reg, new THREE.BoxGeometry(2.18, 0.06, 0.06), arch.bronzeMat, 0, 2.86, 0);
  addL(pocketDoor, reg, new THREE.BoxGeometry(0.06, 2.86, 0.06), arch.walnutMat, -1.06, 1.44, 0);
  addL(pocketDoor, reg, new THREE.BoxGeometry(0.06, 2.86, 0.06), arch.walnutMat, 1.06, 1.44, 0);

  // Dining room ceiling, right wall & rear plaster gallery wall (left stays open exit to Stage 05!)
  addL(parent, reg, new THREE.BoxGeometry(12.2, 0.25, 6.8), arch.plasterMat, 0, 3.65, -58.2);
  addL(parent, reg, new THREE.BoxGeometry(0.32, 3.6, 6.8), arch.plasterMat, 5.95, 1.8, -58.2);
  addL(parent, reg, new THREE.BoxGeometry(6.8, 3.6, 0.32), arch.plasterMat, 2.6, 1.8, -61.4);

  // Twin framed monochrome artwork plates + warm crockery niche behind dining table
  [-0.1, 1.5].forEach((ax, i) => {
    addL(parent, reg, new THREE.BoxGeometry(1.18, 1.52, 0.05), arch.bronzeMat, ax, 1.9, -61.2);
    addL(
      parent,
      reg,
      new THREE.PlaneGeometry(1.06, 1.4),
      mats.createDisplayMaterial(i === 0 ? '/images/jabalpur-madan-mahal.jpg' : '/images/resort-courtyard.jpg', 0.4),
      ax,
      1.9,
      -61.16
    );
  });
  addL(parent, reg, new THREE.BoxGeometry(1.4, 2.8, 0.24), arch.walnutMat, 4.4, 1.4, -61.12);
  [0.8, 1.55, 2.3].forEach((sy) => {
    addL(parent, reg, new THREE.BoxGeometry(1.3, 0.035, 0.28), arch.bronzeMat, 4.4, sy, -61.06);
    addL(parent, reg, new THREE.BoxGeometry(1.2, 0.02, 0.03), warmStripMat, 4.4, sy - 0.024, -60.96);
  });

  // Long Walnut Dining Table centered at (0.65, 0, -58.0) — leaves left x = -2.65 walkway wide open!
  const tx = 0.65, tz = -58.0;
  addL(parent, reg, new THREE.BoxGeometry(2.4, 0.06, 1.08), arch.walnutMat, tx, 0.76, tz, 0, 0, 0, true);
  addL(parent, reg, new THREE.BoxGeometry(0.18, 0.74, 0.68), arch.charcoalWallMat, tx - 0.72, 0.37, tz);
  addL(parent, reg, new THREE.BoxGeometry(0.18, 0.74, 0.68), arch.charcoalWallMat, tx + 0.72, 0.37, tz);

  // 6 Tailored Beige/Taupe Dining Chairs (3 north + 3 south)
  const chairMat = reg.trackMaterial(new THREE.MeshStandardMaterial({ color: 0xbcb2a4, roughness: 0.88 }));
  [-0.78, 0, 0.78].forEach((dx) => {
    [-0.78, 0.78].forEach((dz) => {
      const ch = new THREE.Group();
      ch.position.set(tx + dx, 0, tz + dz);
      ch.rotation.y = dz > 0 ? Math.PI : 0;
      parent.add(ch);
      addL(ch, reg, new THREE.BoxGeometry(0.46, 0.065, 0.44), chairMat, 0, 0.46, 0);
      addL(ch, reg, new THREE.BoxGeometry(0.44, 0.38, 0.06), chairMat, 0, 0.68, -0.2);
      [[-0.19, -0.18], [0.19, -0.18], [-0.19, 0.18], [0.19, 0.18]].forEach(([lx, lz]) => {
        addL(ch, reg, new THREE.CylinderGeometry(0.016, 0.012, 0.44, 8), arch.walnutMat, lx, 0.22, lz);
      });
    });
  });

  // Warm Modern Sculptural Dome Pendant suspended over dining table
  addL(parent, reg, new THREE.CylinderGeometry(0.01, 0.01, 1.35, 8), arch.bronzeMat, tx, 2.95, tz);
  addL(parent, reg, new THREE.SphereGeometry(0.32, 24, 12, 0, Math.PI * 2, 0, Math.PI * 0.5), arch.bronzeMat, tx, 2.26, tz);
  addL(parent, reg, new THREE.CylinderGeometry(0.24, 0.24, 0.016, 20), downlightEmitterMat, tx, 2.18, tz);
  const diningLight = new THREE.PointLight(0xffdfb0, 10, 9, 2.0);
  diningLight.position.set(tx, 2.05, tz);
  parent.add(diningLight);

  return pocketDoor;
}
