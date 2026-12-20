import * as THREE from 'three';
import { ArchitecturalMaterials, ResourceRegistry } from '../materials';
import { addL, LivingRoomArchMaterials } from './LivingRoomArchitecture';

/** Veined grey-white Calacatta/Statuario marble slab texture for the TV feature wall & coffee table. */
export function createVeinedMarbleTex(reg: ResourceRegistry): THREE.CanvasTexture {
  const S = 1024;
  const c = document.createElement('canvas');
  c.width = S;
  c.height = S;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#ddd7cf';
    ctx.fillRect(0, 0, S, S);
    let rng = 8821;
    const rand = () => {
      rng = (rng * 16807) % 2147483647;
      return (rng - 1) / 2147483646;
    };
    for (let v = 0; v < 22; v++) {
      ctx.beginPath();
      ctx.strokeStyle =
        v % 4 === 0
          ? `rgba(74, 72, 70, ${0.22 + rand() * 0.25})`
          : `rgba(128, 120, 110, ${0.14 + rand() * 0.16})`;
      ctx.lineWidth = v % 4 === 0 ? 4 + rand() * 5 : 2 + rand() * 4;
      let px = rand() * S;
      let py = 0;
      ctx.moveTo(px, py);
      for (let s = 0; s < 10; s++) {
        px += (rand() - 0.35) * 140;
        py += S / 9;
        ctx.lineTo(px, py);
      }
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return reg.trackTexture(tex);
}

/**
 * Right TV Feature Wall: veined marble slab flanked by fluted dark-walnut slats,
 * floating 4-drawer walnut console with warm indirect LED underglow, soundbar,
 * 85" OLED TV (defaulting to Bhedaghat Marble Rocks), and backlit corner bookcase.
 */
export function buildLivingRoomTVWall(
  parent: THREE.Group,
  mats: ArchitecturalMaterials,
  reg: ResourceRegistry,
  arch: LivingRoomArchMaterials,
  warmStripMat: THREE.Material,
  marbleTex: THREE.CanvasTexture
): THREE.MeshStandardMaterial {
  const marbleMat = reg.trackMaterial(
    new THREE.MeshStandardMaterial({
      map: marbleTex,
      roughness: 0.24,
      metalness: 0.06,
      envMapIntensity: 0.88,
    })
  );

  // Center dramatic veined marble panel (x = 5.66, z = -43.8..-48.8)
  addL(parent, reg, new THREE.BoxGeometry(0.14, 3.45, 5.0), marbleMat, 5.68, 1.78, -46.3);

  // Fluted vertical dark-walnut slat bands flanking BOTH sides of the marble panel
  const slatGeo = reg.trackGeometry(new THREE.BoxGeometry(0.08, 3.42, 0.095));
  const slatCount = 30;
  const slatInst = new THREE.InstancedMesh(slatGeo, arch.walnutMat, slatCount);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < 15; i++) {
    dummy.position.set(5.68, 1.76, -42.0 - i * 0.12); dummy.updateMatrix(); slatInst.setMatrixAt(i, dummy.matrix);
    dummy.position.set(5.68, 1.76, -48.95 - i * 0.12); dummy.updateMatrix(); slatInst.setMatrixAt(15 + i, dummy.matrix);
  }
  slatInst.instanceMatrix.needsUpdate = true;
  parent.add(slatInst);

  // Floating dark-walnut TV console with 4 crisp cabinet divisions + indirect warm LED underglow
  addL(parent, reg, new THREE.BoxGeometry(0.56, 0.42, 6.2), arch.walnutMat, 5.4, 0.46, -46.3, 0, 0, 0, true);
  addL(parent, reg, new THREE.BoxGeometry(0.57, 0.024, 6.22), arch.bronzeMat, 5.4, 0.675, -46.3);
  [-1.55, 0, 1.55].forEach((dz) => {
    addL(parent, reg, new THREE.BoxGeometry(0.015, 0.39, 0.018), arch.charcoalWallMat, 5.115, 0.46, -46.3 + dz);
  });
  addL(parent, reg, new THREE.BoxGeometry(0.04, 0.03, 5.9), warmStripMat, 5.16, 0.24, -46.3);

  // Matte black soundbar resting cleanly on top of console
  addL(parent, reg, new THREE.BoxGeometry(0.14, 0.075, 1.85), arch.charcoalWallMat, 5.34, 0.725, -46.3);

  // Frameless 85" OLED TV mounted cleanly on veined marble panel (defaults to Bhedaghat Marble Rocks!)
  const tvScreenMat = mats.createDisplayMaterial('/images/jabalpur-marble-rocks.jpg', 0.88);
  addL(parent, reg, new THREE.BoxGeometry(0.07, 1.72, 2.98), arch.charcoalWallMat, 5.56, 1.82, -46.3, 0, 0, 0, true);
  addL(parent, reg, new THREE.PlaneGeometry(2.88, 1.62), tvScreenMat, 5.515, 1.82, -46.3, 0, -Math.PI / 2, 0);

  // Backlit built-in walnut shelving bookcase flanking front-right edge (z = -40.2..-41.8)
  const bookMatA = reg.trackMaterial(new THREE.MeshStandardMaterial({ color: 0xe6ded2, roughness: 0.78 }));
  const bookMatB = reg.trackMaterial(new THREE.MeshStandardMaterial({ color: 0x4b4640, roughness: 0.78 }));
  addL(parent, reg, new THREE.BoxGeometry(0.42, 3.42, 1.56), arch.walnutMat, 5.62, 1.76, -40.95);
  addL(parent, reg, new THREE.BoxGeometry(0.44, 3.42, 0.06), arch.bronzeMat, 5.61, 1.76, -40.15);
  addL(parent, reg, new THREE.BoxGeometry(0.44, 3.42, 0.06), arch.bronzeMat, 5.61, 1.76, -41.75);
  [0.72, 1.44, 2.16, 2.88].forEach((sy, idx) => {
    addL(parent, reg, new THREE.BoxGeometry(0.46, 0.04, 1.5), arch.walnutMat, 5.44, sy, -40.95);
    addL(parent, reg, new THREE.BoxGeometry(0.03, 0.024, 1.42), warmStripMat, 5.26, sy - 0.026, -40.95);
    // Styled architectural monographs & ceramic vessel
    for (let b = 0; b < 4; b++) {
      addL(parent, reg, new THREE.BoxGeometry(0.22, 0.24 + (b % 2) * 0.05, 0.06), b % 2 === 0 ? bookMatA : bookMatB, 5.42, sy + 0.145, -41.32 + b * 0.085);
    }
    if (idx % 2 === 0) {
      addL(parent, reg, new THREE.CylinderGeometry(0.07, 0.09, 0.28, 16), bookMatA, 5.42, sy + 0.16, -40.55);
    } else {
      addL(parent, reg, new THREE.SphereGeometry(0.09, 14, 10), arch.bronzeMat, 5.42, sy + 0.11, -40.55);
    }
  });

  return tvScreenMat;
}
