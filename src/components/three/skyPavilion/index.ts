import * as THREE from 'three';
import { ArchitecturalMaterials, ResourceRegistry } from '../materials';

export interface SkyPavilionBuild {
  group: THREE.Group;
  starCoreGroup: THREE.Group;
  starHaloSprite: THREE.Sprite;
  galaxyGroup: THREE.Group;
  spiralPoints: THREE.Points;
  waterRippleMat: THREE.MeshStandardMaterial;
  updateBifrost: (progress: number, timeSec: number, dt: number, reduced: boolean) => void;
}

function addP(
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

/** High-altitude twilight horizon cyclorama backdrop blocking the external HDRI from showing blurry edges. */
function createTwilightCycloramaTexture(reg: ResourceRegistry): THREE.CanvasTexture {
  const w = 2048;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0.0, '#070b14');
    grad.addColorStop(0.38, '#101826');
    grad.addColorStop(0.68, '#1f2633');
    grad.addColorStop(0.84, '#4b3629');
    grad.addColorStop(1.0, '#161312');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Subtle warm golden sunset horizon haze behind distant silhouette towers
    const sunGlow = ctx.createRadialGradient(w * 0.5, h * 0.78, 12, w * 0.5, h * 0.78, w * 0.44);
    sunGlow.addColorStop(0.0, 'rgba(235, 174, 96, 0.34)');
    sunGlow.addColorStop(0.5, 'rgba(182, 122, 64, 0.14)');
    sunGlow.addColorStop(1.0, 'rgba(20, 24, 34, 0)');
    ctx.fillStyle = sunGlow;
    ctx.fillRect(0, 0, w, h);

    // Crisp architectural skyline silhouettes + restrained warm lit windows
    let rng = 2917;
    const rand = () => {
      rng = (rng * 16807) % 2147483647;
      return (rng - 1) / 2147483646;
    };
    let bx = 0;
    while (bx < w) {
      const bw = 28 + Math.floor(rand() * 52);
      const bh = 62 + Math.floor(rand() * 145);
      const top = h * 0.84 - bh;
      ctx.fillStyle = rand() > 0.45 ? '#0c1018' : '#111620';
      ctx.fillRect(bx, top, bw - 3, bh + h * 0.16);
      // Warm champagne penthouse band
      if (rand() > 0.45) {
        ctx.fillStyle = 'rgba(230, 184, 92, 0.32)';
        ctx.fillRect(bx + 3, top + 6, bw - 9, 2);
      }
      // Subtle lit facade bays
      for (let wy = top + 16; wy < h * 0.82; wy += 12) {
        for (let wx = bx + 5; wx < bx + bw - 9; wx += 9) {
          if (rand() > 0.68) {
            ctx.fillStyle = rand() > 0.5 ? 'rgba(255, 224, 172, 0.36)' : 'rgba(196, 214, 232, 0.22)';
            ctx.fillRect(wx, wy, 4, 6);
          }
        }
      }
      bx += bw;
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return reg.trackTexture(tex);
}

/** Razor-sharp 2048px transparent architectural monolith signature texture. */
function createMonolithBrandTexture(reg: ResourceRegistry): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 2048;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    ctx.shadowBlur = 0;
    ctx.fillStyle = '#fcf9f2';
    ctx.font = '600 144px "Outfit", "Manrope", "Helvetica Neue", sans-serif';
    ctx.fillText('I N C R E D O O', 1024, 224);

    ctx.fillStyle = '#edd086';
    ctx.font = '600 38px "JetBrains Mono", "Manrope", sans-serif';
    ctx.fillText('ARCHITECTURE  ·  INTERIORS  ·  360° VR', 1024, 348);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.generateMipmaps = false;
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  return reg.trackTexture(tex);
}

function createStarHaloTexture(reg: ResourceRegistry): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const g = ctx.createRadialGradient(size / 2, size / 2, 2, size / 2, size / 2, size / 2);
    g.addColorStop(0.0, 'rgba(255, 245, 224, 0.85)');
    g.addColorStop(0.28, 'rgba(230, 184, 92, 0.34)');
    g.addColorStop(0.62, 'rgba(184, 134, 62, 0.10)');
    g.addColorStop(1.0, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return reg.trackTexture(tex);
}

/**
 * Zone 05 — SKY PAVILION & ARCHITECTURAL REFLECTING ROTUNDA (z = -61.4 .. -88.0)
 * Replaces abstract particle snow + exposed HDRI rooftop with a luxury twilight sky terrace,
 * dark basalt mirror reflecting pool, kinetic brushed-gold armillary sculpture, pergola colonnades,
 * twilight city skyline cyclorama, and a clean architectural brand portal to the 10-Story Tower.
 */
export function buildSkyPavilion(
  mats: ArchitecturalMaterials,
  reg: ResourceRegistry,
  warmStripMat: THREE.Material,
  downlightEmitterMat: THREE.Material
): SkyPavilionBuild {
  const group = new THREE.Group();
  const galaxyGroup = group;

  const stoneDeckMat = reg.trackMaterial(mats.darkMarble.clone());
  stoneDeckMat.color.setHex(0x272628);
  stoneDeckMat.roughness = 0.42;
  stoneDeckMat.roughnessMap = mats.imperfectionRoughMap;
  stoneDeckMat.metalness = 0.08;
  stoneDeckMat.envMapIntensity = 0.65;

  const bronzeMat = reg.trackMaterial(
    new THREE.MeshStandardMaterial({
      color: 0xc99d56,
      roughness: 0.28,
      metalness: 0.88,
      bumpMap: mats.brushedMetalBump,
      bumpScale: 0.006,
      envMapIntensity: 1.35,
    })
  );

  const goldLeafMat = reg.trackMaterial(
    new THREE.MeshStandardMaterial({
      color: 0xe8c374,
      emissive: 0xc9923d,
      emissiveIntensity: 0.28,
      roughness: 0.22,
      metalness: 0.92,
      envMapIntensity: 1.5,
    })
  );

  const travertineBenchMat = reg.trackMaterial(mats.travertine.clone());
  travertineBenchMat.color.setHex(0xd8cec0);
  travertineBenchMat.roughness = 0.66;

  const walnutBeamMat = reg.trackMaterial(mats.walnutWood.clone());
  walnutBeamMat.color.setHex(0x5e3e29);
  walnutBeamMat.roughness = 0.54;

  const basinStoneMat = reg.trackMaterial(
    new THREE.MeshStandardMaterial({ color: 0x0b0c10, roughness: 0.36, metalness: 0.12 })
  );

  const waterRippleMat = reg.trackMaterial(
    new THREE.MeshStandardMaterial({
      color: 0x101822,
      roughness: 0.09,
      metalness: 0.72,
      normalMap: mats.waterNormal,
      normalScale: new THREE.Vector2(0.18, 0.18),
      envMapIntensity: 1.65,
      transparent: true,
      opacity: 0.86,
    })
  );

  const glassRailMat = reg.trackMaterial(
    new THREE.MeshPhysicalMaterial({
      color: 0xe8eff5,
      transparent: true,
      opacity: 0.16,
      roughness: 0.06,
      metalness: 0.08,
      ior: 1.5,
      depthWrite: false,
      envMapIntensity: 1.4,
    })
  );

  // 1) TWILIGHT SKYLINE CYCLORAMA DOME ENCLOSURE (strictly z <= -61.4 so Stage 04 Living Garden stays 100% sunlit!)
  const cycloTex = createTwilightCycloramaTexture(reg);
  const cycloMat = reg.trackMaterial(
    new THREE.MeshBasicMaterial({
      map: cycloTex,
      side: THREE.BackSide,
      fog: false,
    })
  );
  const cyclo = new THREE.Mesh(
    reg.trackGeometry(new THREE.CylinderGeometry(15.8, 15.8, 22, 48, 1, true, Math.PI * 0.40, Math.PI * 1.20)),
    cycloMat
  );
  cyclo.position.set(0, 6.2, -75.0);
  group.add(cyclo);

  // Side & front wing twilight backdrop walls sealing z = -70.2..-61.4 seamlessly around the Pavilion perimeter
  const cycloWingMat = reg.trackMaterial(new THREE.MeshBasicMaterial({ color: 0x161d29, side: THREE.DoubleSide, fog: false }));
  const wingL = addP(group, reg, new THREE.PlaneGeometry(9.4, 22), cycloWingMat, -14.9, 6.2, -65.8, 0, Math.PI / 2, 0);
  const wingR = addP(group, reg, new THREE.PlaneGeometry(9.4, 22), cycloWingMat, 14.9, 6.2, -65.8, 0, -Math.PI / 2, 0);
  const wingFL = addP(group, reg, new THREE.PlaneGeometry(9.0, 22), cycloWingMat, -10.5, 6.2, -61.4, 0, 0, 0);
  const wingFR = addP(group, reg, new THREE.PlaneGeometry(9.0, 22), cycloWingMat, 10.5, 6.2, -61.4, 0, 0, 0);

  // Seamless dark zenith canopy overhead strictly inside the Pavilion footprint
  const zenithMat = reg.trackMaterial(new THREE.MeshBasicMaterial({ color: 0x070b14, side: THREE.DoubleSide, fog: false }));
  const zenithMesh = addP(group, reg, new THREE.CircleGeometry(16.2, 48), zenithMat, 0, 17.0, -75.0, Math.PI / 2, 0, 0);

  // 2) PAVILION STONE DECK FLOOR, INLAYS & DINING THRESHOLD SILL
  addP(group, reg, new THREE.BoxGeometry(22.0, 0.28, 26.0), stoneDeckMat, 0, -0.14, -74.4);
  // Crisp brushed-bronze transition strip uniting Living Dining Oak with Exterior Terrace Stone
  addP(group, reg, new THREE.BoxGeometry(5.5, 0.03, 0.24), bronzeMat, -3.45, 0.015, -61.42);
  // Side glass slider frame tucked neatly beside the opening
  addP(group, reg, new THREE.BoxGeometry(0.12, 3.45, 0.14), bronzeMat, -6.0, 1.72, -61.45);
  addP(group, reg, new THREE.BoxGeometry(1.4, 3.35, 0.04), glassRailMat, -5.25, 1.68, -61.45);
  // Extend plaster/bronze outer cheek wall on far left (-8.8) from Dining edge so corner looks finished
  addP(group, reg, new THREE.BoxGeometry(0.32, 3.7, 6.8), mats.charcoalFabric, -6.1, 1.85, -58.0);
  // Extend warm travertine return pier connecting Dining rear wall cleanly into right colonnade
  addP(group, reg, new THREE.BoxGeometry(2.6, 3.9, 0.36), travertineBenchMat, 6.7, 1.95, -61.4);

  // Radial bronze floor expansion lines converging on the reflecting pool
  [-4.6, 0, 4.6].forEach((bx) => {
    addP(group, reg, new THREE.BoxGeometry(0.045, 0.012, 23.0), bronzeMat, bx, 0.008, -73.0);
  });
  [-63.8, -67.8, -76.2].forEach((bz) => {
    addP(group, reg, new THREE.BoxGeometry(15.6, 0.012, 0.045), bronzeMat, 0, 0.008, bz);
  });

  // 3) CENTRAL BASALT REFLECTING WATER POOL (centered x = 0, z = -72.0, outer radius = 3.75m)
  addP(group, reg, new THREE.CylinderGeometry(3.85, 3.96, 0.22, 48), travertineBenchMat, 0, 0.11, -72.0);
  addP(group, reg, new THREE.CylinderGeometry(3.72, 3.72, 0.24, 48), basinStoneMat, 0, 0.11, -72.0);
  addP(group, reg, new THREE.CylinderGeometry(3.64, 3.64, 0.04, 48), waterRippleMat, 0, 0.225, -72.0);
  // Recessed underwater champagne perimeter glow ring
  addP(group, reg, new THREE.TorusGeometry(3.68, 0.022, 10, 64), warmStripMat, 0, 0.23, -72.0, Math.PI / 2, 0, 0);
  addP(group, reg, new THREE.TorusGeometry(3.88, 0.035, 10, 64), bronzeMat, 0, 0.22, -72.0, Math.PI / 2, 0, 0);

  // Sculpted island pedestal in water center supporting the Kinetic Armillary Sculpture
  addP(group, reg, new THREE.CylinderGeometry(0.72, 0.92, 0.36, 32), basinStoneMat, 0, 0.24, -72.0);
  addP(group, reg, new THREE.CylinderGeometry(0.75, 0.75, 0.04, 32), bronzeMat, 0, 0.43, -72.0);

  // 4) KINETIC BRUSHED-GOLD ARCHITECTURAL ASTROLABE / STAR SCULPTURE
  const starCoreGroup = new THREE.Group();
  starCoreGroup.position.set(0, 1.92, -72.0);
  group.add(starCoreGroup);

  const crystalCoreMat = reg.trackMaterial(
    new THREE.MeshStandardMaterial({
      color: 0xfff3de,
      emissive: 0xe6b85c,
      emissiveIntensity: 0.78,
      roughness: 0.14,
      metalness: 0.85,
      envMapIntensity: 1.4,
    })
  );

  // Sculpted precision brass/gold armillary gyroscope rings + retracting crystal core (opens like an Iris Gate!)
  const coreOctA = addP(starCoreGroup, reg, new THREE.OctahedronGeometry(0.36, 0), crystalCoreMat, 0, 0, 0);
  const coreOctB = addP(starCoreGroup, reg, new THREE.OctahedronGeometry(0.36, 0), goldLeafMat, 0, 0, 0, Math.PI / 4, Math.PI / 4, 0);
  addP(starCoreGroup, reg, new THREE.TorusGeometry(0.78, 0.026, 16, 72), bronzeMat, 0, 0, 0, 0.42, 0.25, 0);
  addP(starCoreGroup, reg, new THREE.TorusGeometry(1.04, 0.022, 16, 72), goldLeafMat, 0, 0, 0, -0.58, 0.92, 0);
  addP(starCoreGroup, reg, new THREE.TorusGeometry(1.26, 0.018, 16, 72), bronzeMat, 0, 0, 0, 1.12, -0.35, 0);
  // Vertical brushed-bronze needle axis rising gracefully from water pedestal
  const needleMesh = addP(group, reg, new THREE.CylinderGeometry(0.016, 0.032, 1.05, 14), bronzeMat, 0, 0.92, -72.0);

  const starHaloMat = reg.trackMaterial(
    new THREE.SpriteMaterial({
      map: createStarHaloTexture(reg),
      color: 0xf5d69a,
      transparent: true,
      opacity: 0.42,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  const starHaloSprite = new THREE.Sprite(starHaloMat);
  starHaloSprite.scale.set(4.6, 4.6, 1);
  starCoreGroup.add(starHaloSprite);

  // 5) PERGOLA COLONNADES, TIMBER LOUVERS & FRAMELESS GLASS SKY PARAPET
  const colPositions: Array<[number, number]> = [
    [-6.2, -62.5], [-6.2, -67.5], [-6.2, -72.5], [-6.2, -77.5],
    [6.2, -62.5], [6.2, -67.5], [6.2, -72.5], [6.2, -77.5],
  ];
  colPositions.forEach(([cx, cz]) => {
    addP(group, reg, new THREE.BoxGeometry(0.28, 4.35, 0.28), bronzeMat, cx, 2.175, cz, 0, 0, 0, true);
    addP(group, reg, new THREE.BoxGeometry(0.42, 0.14, 0.42), travertineBenchMat, cx, 0.07, cz);
    addP(group, reg, new THREE.CylinderGeometry(0.055, 0.055, 0.03, 12), downlightEmitterMat, cx, 0.015, cz + 0.35);
  });
  // Main longitudinal perimeter pergola beams
  addP(group, reg, new THREE.BoxGeometry(0.32, 0.24, 17.4), bronzeMat, -6.2, 4.36, -70.0);
  addP(group, reg, new THREE.BoxGeometry(0.32, 0.24, 17.4), bronzeMat, 6.2, 4.36, -70.0);
  // Transverse walnut timber pergola fins framing the evening sky zenith (z = -62..-68, leaving sky open over pool!)
  for (let pz = -62.2; pz >= -68.2; pz -= 0.72) {
    addP(group, reg, new THREE.BoxGeometry(12.2, 0.18, 0.09), walnutBeamMat, 0, 4.36, pz);
  }
  addP(group, reg, new THREE.BoxGeometry(12.6, 0.04, 0.08), warmStripMat, 0, 4.24, -68.35);

  // Frameless laminated glass sky-deck parapet along east, west, and rear sides
  addP(group, reg, new THREE.BoxGeometry(0.05, 1.06, 17.5), glassRailMat, -7.8, 0.53, -71.5);
  addP(group, reg, new THREE.BoxGeometry(0.08, 0.06, 17.5), bronzeMat, -7.8, 1.08, -71.5);
  addP(group, reg, new THREE.BoxGeometry(0.05, 1.06, 17.5), glassRailMat, 7.8, 0.53, -71.5);
  addP(group, reg, new THREE.BoxGeometry(0.08, 0.06, 17.5), bronzeMat, 7.8, 1.08, -71.5);

  // Sculpted stone banquette lounges & natural layered olive/cypress shrubs flanking the walkways
  const foliageMatA = reg.trackMaterial(new THREE.MeshStandardMaterial({ color: 0x355830, roughness: 0.78 }));
  const foliageMatB = reg.trackMaterial(new THREE.MeshStandardMaterial({ color: 0x486e3c, roughness: 0.74 }));
  const foliageMatC = reg.trackMaterial(new THREE.MeshStandardMaterial({ color: 0x2b4728, roughness: 0.82 }));
  const leafClusterGeo = reg.trackGeometry(new THREE.DodecahedronGeometry(0.32, 1));
  const planterCoords: Array<[number, number]> = [
    [-5.6, -65.0], [5.6, -65.0], [-5.6, -75.0], [5.6, -75.0],
  ];
  planterCoords.forEach(([px, pz], idx) => {
    addP(group, reg, new THREE.CylinderGeometry(0.46, 0.36, 0.62, 20), travertineBenchMat, px, 0.31, pz);
    addP(group, reg, new THREE.CylinderGeometry(0.045, 0.068, 0.92, 10), walnutBeamMat, px, 0.96, pz);
    const branchOffsets: Array<[number, number, number, number, number]> = [
      [0.0, 1.88, 0.0, 1.25, 0],
      [-0.28, 1.56, 0.16, 0.98, 1],
      [0.26, 1.62, -0.14, 1.05, 2],
      [0.14, 1.44, 0.28, 0.92, 1],
      [-0.18, 1.48, -0.26, 0.95, 2],
      [0.1, 2.22, 0.06, 0.88, 1],
      [-0.14, 2.08, -0.12, 0.82, 0],
      [0.24, 1.94, 0.18, 0.76, 2],
    ];
    branchOffsets.forEach(([ox, oy, oz, sc, mi], bi) => {
      const m = new THREE.Mesh(
        leafClusterGeo,
        (mi + idx) % 3 === 0 ? foliageMatA : (mi + idx) % 3 === 1 ? foliageMatB : foliageMatC
      );
      m.position.set(px + ox, oy, pz + oz);
      m.rotation.set(bi * 0.6, bi * 1.1, bi * 0.3);
      m.scale.set(sc * 1.05, sc * 0.86, sc);
      group.add(m);
    });
  });

  // Flanking twilight travertine gallery benches with teak seat cushions
  [-5.25, 5.25].forEach((bx) => {
    addP(group, reg, new THREE.BoxGeometry(0.76, 0.38, 2.8), travertineBenchMat, bx, 0.19, -70.0);
    addP(group, reg, new THREE.BoxGeometry(0.68, 0.09, 2.68), mats.softBeigeFabric, bx, 0.425, -70.0);
    addP(group, reg, new THREE.BoxGeometry(0.72, 0.024, 2.7), warmStripMat, bx, 0.04, -70.0);
  });

  // 6) MONUMENTAL SIGNATURE BRAND MONOLITH & ARCHITECTURAL EXIT PORTAL (z = -78.8)
  // Flanking fluted charcoal slate & travertine portal piers leaving a 5.4m ceremonial center vista
  addP(group, reg, new THREE.BoxGeometry(2.8, 4.4, 0.56), travertineBenchMat, -4.4, 2.2, -78.8);
  addP(group, reg, new THREE.BoxGeometry(2.8, 4.4, 0.56), travertineBenchMat, 4.4, 2.2, -78.8);
  // Crisp overhead champagne-bronze lintel & warm cove wash framing "INCREDOO"
  addP(group, reg, new THREE.BoxGeometry(11.8, 1.08, 0.64), basinStoneMat, 0, 4.02, -78.8);
  addP(group, reg, new THREE.BoxGeometry(11.9, 0.1, 0.68), bronzeMat, 0, 4.56, -78.8);
  addP(group, reg, new THREE.BoxGeometry(11.9, 0.1, 0.68), bronzeMat, 0, 3.48, -78.8);
  addP(group, reg, new THREE.BoxGeometry(5.6, 0.035, 0.08), warmStripMat, 0, 3.42, -78.48);

  // Dimensional 5-ring brushed-gold Incredoo mark centered cleanly at top of stone header
  const logoRingGeo = reg.trackGeometry(new THREE.TorusGeometry(0.115, 0.016, 14, 32));
  [-0.36, -0.18, 0, 0.18, 0.36].forEach((ox) => {
    const r = new THREE.Mesh(logoRingGeo, goldLeafMat);
    r.position.set(ox, 4.38, -78.41);
    group.add(r);
  });

  // Clean razor-sharp 2048px transparent "INCREDOO" + "ARCHITECTURE · INTERIORS · 360° VR" inside stone header
  const brandTex = createMonolithBrandTexture(reg);
  const brandMat = reg.trackMaterial(
    new THREE.MeshBasicMaterial({ map: brandTex, transparent: true, depthWrite: false })
  );
  addP(group, reg, new THREE.PlaneGeometry(5.1, 0.96), brandMat, 0, 3.92, -78.41);

  // Flanking bronze portal jambs framing center steps down toward the horizon ("Enter -> Tower")
  addP(group, reg, new THREE.BoxGeometry(0.14, 3.55, 0.68), bronzeMat, -2.85, 1.775, -78.8);
  addP(group, reg, new THREE.BoxGeometry(0.14, 3.55, 0.68), bronzeMat, 2.85, 1.775, -78.8);
  // Subtle illuminated floating terrace steps through portal (z = -78.2 .. -81.8)
  [-78.0, -79.2, -80.4, -81.6].forEach((sz, si) => {
    addP(group, reg, new THREE.BoxGeometry(5.5, 0.1, 1.1), stoneDeckMat, 0, -0.02 - si * 0.08, sz);
    addP(group, reg, new THREE.BoxGeometry(5.45, 0.022, 0.04), warmStripMat, 0, 0.02 - si * 0.08, sz + 0.52);
  });

  // 7) HIGH-ALTITUDE TWILIGHT ZENITH STARS (STRICTLY y = 10.5 .. 26m so zero snow inside rooms!)
  const starCanvas = document.createElement('canvas');
  starCanvas.width = 64;
  starCanvas.height = 64;
  const sCtx = starCanvas.getContext('2d');
  if (sCtx) {
    const g = sCtx.createRadialGradient(32, 32, 1, 32, 32, 32);
    g.addColorStop(0.0, 'rgba(255, 250, 240, 1)');
    g.addColorStop(0.35, 'rgba(230, 198, 138, 0.65)');
    g.addColorStop(1.0, 'rgba(0, 0, 0, 0)');
    sCtx.fillStyle = g;
    sCtx.fillRect(0, 0, 64, 64);
  }
  const starTex = reg.trackTexture(new THREE.CanvasTexture(starCanvas));
  starTex.colorSpace = THREE.SRGBColorSpace;

  const starCount = 320;
  const sPos = new Float32Array(starCount * 3);
  const sCol = new Float32Array(starCount * 3);
  const cWarm = new THREE.Color('#fff5e4');
  const cChampagne = new THREE.Color('#e6c88a');
  const cCool = new THREE.Color('#bfd2e6');
  const cTmp = new THREE.Color();
  for (let i = 0; i < starCount; i++) {
    const a = (i * 2.39996) % (Math.PI * 2);
    const rad = 2.6 + ((i * 19) % 10);
    sPos[i * 3] = Math.cos(a) * rad;
    sPos[i * 3 + 1] = 10.6 + ((i * 7) % 5);
    sPos[i * 3 + 2] = -74.5 + Math.sin(a) * rad;
    cTmp.copy(i % 5 === 0 ? cCool : i % 2 === 0 ? cChampagne : cWarm);
    sCol[i * 3] = cTmp.r;
    sCol[i * 3 + 1] = cTmp.g;
    sCol[i * 3 + 2] = cTmp.b;
  }
  const starsGeo = reg.trackGeometry(new THREE.BufferGeometry());
  starsGeo.setAttribute('position', new THREE.BufferAttribute(sPos, 3));
  starsGeo.setAttribute('color', new THREE.BufferAttribute(sCol, 3));
  const spiralPoints = new THREE.Points(
    starsGeo,
    reg.trackMaterial(
      new THREE.PointsMaterial({
        size: 0.24,
        map: starTex,
        vertexColors: true,
        transparent: true,
        opacity: 0.78,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      })
    )
  );
  group.add(spiralPoints);

  // Warm Architectural Lighting Rig for Sky Pavilion
  const poolUplight = new THREE.PointLight(0xffcf88, 18, 18, 1.5);
  poolUplight.position.set(0, 1.1, -72.0);
  group.add(poolUplight);

  const portalWash = new THREE.SpotLight(0xffe4b8, 22, 16, Math.PI / 4, 0.75, 1.4);
  portalWash.position.set(0, 4.15, -75.0);
  portalWash.target.position.set(0, 3.6, -78.6);
  group.add(portalWash, portalWash.target);

  const deckKey = new THREE.RectAreaLight(0xffdfc0, 1.85, 9.6, 5.2);
  deckKey.position.set(0, 4.15, -67.5);
  deckKey.lookAt(0, 0.4, -71.5);
  group.add(deckKey);

  // =========================================================================
  // 8) 3D BIFROST BRIDGE PORTAL SYSTEM (Rune Sigil + Sky Pillar + Spectral Vortex Tunnel)
  // =========================================================================
  const bifrostGroup = new THREE.Group();
  bifrostGroup.visible = false;
  group.add(bifrostGroup);

  const bifrostUniforms = {
    uTime: { value: 0 },
    uIgnite: { value: 0 },
    uTravel: { value: 0 },
  };

  // 8A) Etched Rotating Bifrost Rune Compass across Reflecting Pool water surface
  const runeMat = reg.trackMaterial(
    new THREE.ShaderMaterial({
      uniforms: bifrostUniforms,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uTime;
        uniform float uIgnite;
        uniform float uTravel;
        varying vec2 vUv;

        vec3 spectral(float t) {
          vec3 a = vec3(0.55, 0.52, 0.50);
          vec3 b = vec3(0.45, 0.42, 0.45);
          vec3 c = vec3(1.0, 1.0, 1.0);
          vec3 d = vec3(0.05, 0.25, 0.62);
          return a + b * cos(6.28318 * (c * t + d));
        }

        void main() {
          vec2 p = (vUv - 0.5) * 2.0;
          float r = length(p);
          if (r > 1.0) discard;
          float ang = atan(p.y, p.x);

          float rotSlow = ang + uTime * 0.45;
          float rotFast = ang - uTime * 0.85;

          // Concentric sacred Bifrost rings & spoke sigils
          float ring1 = smoothstep(0.022, 0.0, abs(r - 0.92));
          float ring2 = smoothstep(0.018, 0.0, abs(r - 0.72));
          float ring3 = smoothstep(0.018, 0.0, abs(r - 0.48));
          float spokes = smoothstep(0.955, 0.992, cos(rotSlow * 12.0)) * step(0.24, r) * step(r, 0.92);
          float ticks = smoothstep(0.92, 0.985, cos(rotFast * 36.0)) * smoothstep(0.045, 0.0, abs(r - 0.82));
          float hexStar = smoothstep(0.016, 0.0, abs(cos(rotSlow * 3.0) * r - 0.28));
          float coreGlow = exp(-r * r * 5.2);

          float pattern = ring1 * 1.1 + ring2 * 0.9 + ring3 * 0.95 + spokes * 0.85 + ticks * 0.9 + hexStar * 0.65 + coreGlow * 0.9;
          vec3 prism = mix(vec3(1.0, 0.84, 0.46), spectral(ang / 6.28318 + uTime * 0.22 + r * 0.4), 0.48);
          float edgeMask = smoothstep(1.0, 0.85, r);
          float alpha = clamp(pattern * edgeMask * uIgnite * (1.0 - uTravel * 0.45), 0.0, 1.0);
          gl_FragColor = vec4(prism * (0.9 + uIgnite * 0.75), alpha);
        }
      `,
    })
  );
  const runeMesh = new THREE.Mesh(reg.trackGeometry(new THREE.CircleGeometry(3.64, 64)), runeMat);
  runeMesh.rotation.x = -Math.PI / 2;
  runeMesh.position.set(0, 0.26, -72.0);
  bifrostGroup.add(runeMesh);

  // 8B) Vertical Sky-to-Pool Bifrost Pillar Beam descending onto Armillary Sculpture
  const beamMat = reg.trackMaterial(
    new THREE.ShaderMaterial({
      uniforms: bifrostUniforms,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uTime;
        uniform float uIgnite;
        uniform float uTravel;
        varying vec2 vUv;

        vec3 spectral(float t) {
          return vec3(0.55) + vec3(0.45) * cos(6.28318 * (t + vec3(0.0, 0.33, 0.67)));
        }

        void main() {
          float bands = 0.55 + 0.45 * sin(vUv.x * 44.0 + uTime * 3.2 + sin(vUv.y * 8.0 - uTime * 4.5));
          float streak = pow(max(0.0, sin(vUv.x * 18.0 - uTime * 2.4 + vUv.y * 6.0)), 3.0);
          vec3 col = mix(vec3(1.0, 0.88, 0.58), spectral(vUv.x * 2.0 + vUv.y * 0.35 - uTime * 0.45), 0.58);
          float vertMask = smoothstep(0.0, 0.12, vUv.y) * smoothstep(1.0, 0.72, vUv.y);
          float strength = (bands * 0.48 + streak * 0.72) * uIgnite * vertMask * (1.0 - uTravel * 0.55);
          gl_FragColor = vec4(col * (1.05 + uIgnite * 0.5), clamp(strength, 0.0, 0.92));
        }
      `,
    })
  );
  const beamOuter = new THREE.Mesh(
    reg.trackGeometry(new THREE.CylinderGeometry(1.18, 1.48, 22, 48, 1, true)),
    beamMat
  );
  beamOuter.position.set(0, 11.2, -72.0);
  const beamCore = new THREE.Mesh(
    reg.trackGeometry(new THREE.CylinderGeometry(0.32, 0.45, 22, 24, 1, true)),
    reg.trackMaterial(
      new THREE.MeshBasicMaterial({
        color: 0xfff2cc,
        transparent: true,
        opacity: 0.0,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      })
    )
  );
  beamCore.position.set(0, 11.2, -72.0);
  bifrostGroup.add(beamOuter, beamCore);

  // 8C) Horizontal Swirling Rainbow-Gold Bifrost Vortex Tunnel extending straight along -Z through Archway
  const createTunnelMat = (speedScale: number, goldBias: number) =>
    reg.trackMaterial(
      new THREE.ShaderMaterial({
        uniforms: bifrostUniforms,
        transparent: true,
        depthWrite: false,
        side: THREE.BackSide,
        blending: THREE.AdditiveBlending,
        vertexShader: /* glsl */ `
          varying vec2 vUv;
          void main() {
            vUv = uv;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: /* glsl */ `
          uniform float uTime;
          uniform float uIgnite;
          uniform float uTravel;
          varying vec2 vUv;

          vec3 bifrostSpectrum(float t) {
            vec3 gold = vec3(1.0, 0.84, 0.42);
            vec3 c1 = vec3(0.55) + vec3(0.45) * cos(6.28318 * (t + vec3(0.02, 0.30, 0.65)));
            return mix(c1, gold, ${goldBias.toFixed(2)});
          }

          void main() {
            float flow = uTime * ${speedScale.toFixed(2)} + uTravel * 4.5;
            float spiralA = sin(vUv.x * 38.0 + vUv.y * 24.0 + flow);
            float spiralB = cos(vUv.x * 22.0 - vUv.y * 34.0 + flow * 1.25);
            float streaks = pow(max(0.0, 0.5 + 0.5 * (spiralA * 0.6 + spiralB * 0.4)), 2.2);
            float pulseRing = pow(max(0.0, sin(vUv.y * 46.0 + flow * 1.6)), 5.0) * 0.55;

            // Soft open mouth at Pavilion Archway (vUv.y = 1.0) & warm bright destination horizon (vUv.y = 0.0)
            float mouthFade = smoothstep(0.995, 0.85, vUv.y);
            float tailGlow = smoothstep(0.0, 0.22, vUv.y);
            float ramp = smoothstep(0.0, 0.25, uIgnite * 0.4 + uTravel);

            vec3 spectralCol = bifrostSpectrum(vUv.x * 3.0 + vUv.y * 2.2 - uTime * 0.32);
            vec3 coreEndTint = mix(vec3(1.0, 0.94, 0.78), spectralCol, tailGlow);
            float alpha = (streaks * 0.82 + pulseRing + 0.14) * mouthFade * ramp;

            gl_FragColor = vec4(coreEndTint * (0.85 + uTravel * 0.9), clamp(alpha, 0.0, 0.96));
          }
        `,
      })
    );

  const tunnelInner = new THREE.Mesh(
    reg.trackGeometry(new THREE.CylinderGeometry(2.15, 3.35, 86, 64, 32, true)),
    createTunnelMat(3.4, 0.34)
  );
  tunnelInner.rotation.x = Math.PI / 2;
  tunnelInner.position.set(0, 1.84, -114.5);

  const tunnelOuter = new THREE.Mesh(
    reg.trackGeometry(new THREE.CylinderGeometry(2.68, 4.15, 86, 48, 24, true)),
    createTunnelMat(2.2, 0.52)
  );
  tunnelOuter.rotation.x = Math.PI / 2;
  tunnelOuter.position.set(0, 1.84, -114.5);

  // Far bright cosmic portal core ahead at end of tunnel
  const portalEndCore = new THREE.Mesh(
    reg.trackGeometry(new THREE.CircleGeometry(3.8, 32)),
    reg.trackMaterial(
      new THREE.MeshBasicMaterial({
        map: createStarHaloTexture(reg),
        color: 0xffe8b5,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      })
    )
  );
  portalEndCore.position.set(0, 1.84, -152.0);
  bifrostGroup.add(tunnelInner, tunnelOuter, portalEndCore);

  // 8D) 480 High-Velocity Prismatic Bifrost Warp Streaks along the Vortex Axis
  const shardCount = 480;
  const shPos = new Float32Array(shardCount * 3);
  const shCol = new Float32Array(shardCount * 3);
  const bPalette = ['#ffd77a', '#ff964f', '#ff70a6', '#a87dff', '#68dfff', '#6ff5bd', '#fff3d6'];
  for (let i = 0; i < shardCount; i++) {
    const a = (i * 2.39996) % (Math.PI * 2);
    const rr = 0.85 + ((i * 13) % 100) * 0.022;
    shPos[i * 3] = Math.cos(a) * rr;
    shPos[i * 3 + 1] = 1.84 + Math.sin(a) * rr;
    shPos[i * 3 + 2] = -73.0 - (i / shardCount) * 80.0;
    cTmp.set(bPalette[i % bPalette.length]);
    shCol[i * 3] = cTmp.r;
    shCol[i * 3 + 1] = cTmp.g;
    shCol[i * 3 + 2] = cTmp.b;
  }
  const shGeo = reg.trackGeometry(new THREE.BufferGeometry());
  shGeo.setAttribute('position', new THREE.BufferAttribute(shPos, 3));
  shGeo.setAttribute('color', new THREE.BufferAttribute(shCol, 3));
  const shardsMat = reg.trackMaterial(
    new THREE.PointsMaterial({
      size: 0.34,
      map: starTex,
      vertexColors: true,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  const bifrostShards = new THREE.Points(shGeo, shardsMat);
  bifrostGroup.add(bifrostShards);

  const updateBifrost = (progress: number, timeSec: number, dt: number, reduced: boolean) => {
    const ignite = THREE.MathUtils.clamp((progress - 0.892) / 0.042, 0, 1);
    const travel = THREE.MathUtils.clamp((progress - 0.928) / 0.072, 0, 1);

    bifrostUniforms.uTime.value = timeSec;
    bifrostUniforms.uIgnite.value = ignite;
    bifrostUniforms.uTravel.value = travel;

    const active = ignite > 0.005 || travel > 0.005;
    bifrostGroup.visible = active;

    if (active) {
      (beamCore.material as THREE.MeshBasicMaterial).opacity = ignite * 0.42 * (1 - travel * 0.5);
      (portalEndCore.material as THREE.MeshBasicMaterial).opacity = Math.min(1, travel * 1.15);
      shardsMat.opacity = Math.min(0.95, travel * 1.35);
      shardsMat.size = 0.28 + travel * 0.48;
      poolUplight.intensity = 18 + ignite * 32;
      crystalCoreMat.emissiveIntensity = 0.78 + ignite * 2.6;

      // Expand Gold Armillary Rings into an open Bifrost Iris Gate & retract core/needle cleanly before flight
      const irisExpand = THREE.MathUtils.smoothstep(progress, 0.896, 0.942);
      starCoreGroup.scale.setScalar(1 + irisExpand * 1.45);
      const coreFade = Math.max(0, 1 - THREE.MathUtils.smoothstep(progress, 0.912, 0.936));
      coreOctA.scale.setScalar(Math.max(0.01, coreFade));
      coreOctB.scale.setScalar(Math.max(0.01, coreFade));
      coreOctA.visible = coreFade > 0.02;
      coreOctB.visible = coreFade > 0.02;
      needleMesh.scale.y = Math.max(0.02, coreFade);
      needleMesh.position.y = 0.4 + 0.52 * coreFade;
      needleMesh.visible = coreFade > 0.03;

      if (!reduced) {
        starCoreGroup.rotation.y += dt * (ignite * 2.6 + travel * 4.5);
        starCoreGroup.rotation.z = Math.sin(timeSec * 2.4) * ignite * 0.22;
        bifrostShards.rotation.z += dt * (0.65 + travel * 2.4);
      }
    } else {
      poolUplight.intensity = 18;
      crystalCoreMat.emissiveIntensity = 0.78;
      starCoreGroup.scale.setScalar(1);
      starCoreGroup.rotation.z = 0;
      coreOctA.scale.setScalar(1);
      coreOctB.scale.setScalar(1);
      coreOctA.visible = true;
      coreOctB.visible = true;
      needleMesh.scale.y = 1;
      needleMesh.position.y = 0.92;
      needleMesh.visible = true;
    }

    // Dissolve distant rear cyclorama smoothly as camera enters the Bifrost Vortex (prevents passing through z=-90.8 wall)
    const wallFade = THREE.MathUtils.smoothstep(progress, 0.924, 0.954);
    const wallOpacity = Math.max(0, 1 - wallFade);
    const isTransparent = wallFade > 0.01;
    [cycloMat, cycloWingMat, zenithMat].forEach((m) => {
      if (m.transparent !== isTransparent) {
        m.transparent = isTransparent;
        m.needsUpdate = true;
      }
      m.opacity = wallOpacity;
    });
    const showEnclosure = wallFade < 0.99;
    cyclo.visible = showEnclosure;
    wingL.visible = showEnclosure;
    wingR.visible = showEnclosure;
    wingFL.visible = showEnclosure;
    wingFR.visible = showEnclosure;
    zenithMesh.visible = showEnclosure;
  };

  return {
    group,
    starCoreGroup,
    starHaloSprite,
    galaxyGroup,
    spiralPoints,
    waterRippleMat,
    updateBifrost,
  };
}
