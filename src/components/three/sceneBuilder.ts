import * as THREE from 'three';
import { ArchitecturalMaterials, ResourceRegistry } from './materials';
import {
  FurnitureAssetLibrary,
  buildArchitecturalTree,
  buildMasterBed,
  buildModularKitchen,
  buildOfficeDesk,
  buildScaleTowerModel,
  buildSectionalSofa,
  placeAsset,
} from './furniture';
import { HumanPlacement } from './humans';

export const FLOOR_HEIGHT = 4.0;
export const TOTAL_FLOORS = 10;

export interface TrafficPulse {
  mesh: THREE.Mesh;
  z: number;
  dir: 1 | -1;
  speed: number;
  offset: number;
}

export interface UrbanContextResult {
  groundGroup: THREE.Group;
  trafficPulses: TrafficPulse[];
  elevators: THREE.Group[];
}

export interface BuiltFloorsResult {
  floorGroups: THREE.Group[];
  floorCeilings: THREE.Group[];
  floorHighlights: THREE.Mesh[];
  villaGroup: THREE.Group;
  villaRoofGroup: THREE.Group;
  villaHighlight: THREE.Mesh;
  commercialFloorGroups: THREE.Group[];
  commercialCeilings: THREE.Group[];
  commercialHighlights: THREE.Mesh[];
}

function addMesh(
  parent: THREE.Object3D,
  reg: ResourceRegistry,
  geo: THREE.BufferGeometry,
  mat: THREE.Material,
  x: number,
  y: number,
  z: number,
  castShadow = true,
  receiveShadow = true
): THREE.Mesh {
  const m = new THREE.Mesh(reg.trackGeometry(geo), mat);
  m.position.set(x, y, z);
  m.castShadow = castShadow;
  m.receiveShadow = receiveShadow;
  parent.add(m);
  return m;
}

/**
 * Builds a vast 240m x 240m waterfront architectural metropolis:
 * reflective river canal, illuminated arch bridge, boulevard light-trails,
 * landscaped plaza, reflecting pools, and 32+ varied skyline skyscrapers.
 */
export function buildUrbanContextAndPlaza(
  mats: ArchitecturalMaterials,
  reg: ResourceRegistry,
  humanPlacements: HumanPlacement[]
): UrbanContextResult {
  const ground = new THREE.Group();
  const trafficPulses: TrafficPulse[] = [];

  // Vast city ground base (top at y = -0.10)
  addMesh(ground, reg, new THREE.BoxGeometry(240, 0.5, 240), mats.roadAsphalt, 0, -0.35, 0, false, true);

  // Main textured concrete-tile campus podium island (top cleanly at y = 0.00)
  addMesh(ground, reg, new THREE.BoxGeometry(58, 0.48, 44), mats.plazaTile, 0, -0.24, 3.5, false, true);

  // Grand Waterfront River / Canal cutting across z = 39 (dark granite bed + fast PBR reflective water — 0 extra Reflector passes!)
  addMesh(ground, reg, new THREE.BoxGeometry(240, 0.06, 26), mats.graniteCladding, 0, -0.14, 39, false, true);
  addMesh(ground, reg, new THREE.BoxGeometry(240, 0.04, 26), mats.water, 0, -0.075, 39, false, true);
  // Architectural stone quay coping & subtle brushed bronze coping along canal
  [26.0, 52.0].forEach((qz) => {
    addMesh(ground, reg, new THREE.BoxGeometry(240, 0.52, 1.25), mats.graniteCladding, 0, 0.04, qz, false, true);
    addMesh(ground, reg, new THREE.BoxGeometry(240, 0.06, 1.32), mats.brushedBronze, 0, 0.34, qz, false, false);
  });

  // Sculpted natural grass / lawn park berms flanking arrival court (bottom 0.00, top +0.055)
  const grassMat = reg.trackMaterial(
    new THREE.MeshStandardMaterial({
      color: 0x31452d,
      roughness: 0.94,
      roughnessMap: mats.imperfectionRoughMap,
      metalness: 0.01,
    })
  );
  [
    [-19.5, 10.5, 16, 15],
    [19.5, 10.5, 16, 15],
    [-21, -8, 14, 18],
    [21, -8, 14, 18],
  ].forEach(([gx, gz, gw, gd]) => {
    addMesh(ground, reg, new THREE.BoxGeometry(gw, 0.055, gd), grassMat, gx, 0.028, gz, false, true);
  });

  // 4 Architectural Teak & Dark Steel Waterfront Promenade Benches
  const benchCoords: Array<[number, number, number]> = [
    [-5.2, 27.6, 0],
    [5.2, 27.6, 0],
    [-4.6, 12.2, Math.PI / 2],
    [4.6, 12.2, -Math.PI / 2],
  ];
  benchCoords.forEach(([bx, bz, ry]) => {
    const b = new THREE.Group();
    b.position.set(bx, 0.04, bz);
    b.rotation.y = ry;
    addMesh(b, reg, new THREE.BoxGeometry(2.1, 0.06, 0.56), mats.teakDeck, 0, 0.44, 0, true, true);
    addMesh(b, reg, new THREE.BoxGeometry(2.1, 0.32, 0.055), mats.teakDeck, 0, 0.68, -0.25, true, true);
    [-0.86, 0.86].forEach((lx) => {
      addMesh(b, reg, new THREE.BoxGeometry(0.06, 0.44, 0.52), mats.darkSteel, lx, 0.22, 0, true, true);
    });
    ground.add(b);
  });

  // Sculpted Architectural Pedestrian Arch Bridge across the canal (x = 0, z = 39) — solid stone & bronze ribs
  addMesh(ground, reg, new THREE.BoxGeometry(6.8, 0.32, 28), mats.teakDeck, 0, 0.65, 39, true, true);
  [-3.2, 3.2].forEach((bx) => {
    addMesh(ground, reg, new THREE.BoxGeometry(0.18, 1.15, 28), mats.curtainGlass, bx, 1.25, 39, false, false);
    addMesh(ground, reg, new THREE.BoxGeometry(0.22, 0.08, 28), mats.brushedBronze, bx, 1.84, 39);
    const arch = new THREE.Mesh(
      reg.trackGeometry(new THREE.TorusGeometry(13.8, 0.22, 10, 32, Math.PI)),
      mats.brushedBronze
    );
    arch.position.set(bx, 0.5, 39);
    arch.rotation.y = Math.PI / 2;
    arch.castShadow = true;
    ground.add(arch);
  });

  // Waterfront Boulevard Avenue (clean non-overlapping separation: road top = +0.03, lane lines = +0.038..+0.044)
  const roadStripeMat = reg.trackMaterial(
    new THREE.MeshStandardMaterial({ color: 0x8f8a80, roughness: 0.88, metalness: 0.02 })
  );
  addMesh(ground, reg, new THREE.BoxGeometry(220, 0.03, 7.2), mats.roadAsphalt, 0, 0.015, 22.5, false, true);
  const dashGeo = reg.trackGeometry(new THREE.BoxGeometry(3.2, 0.012, 0.16));
  const dashCount = 34;
  const dashInst = new THREE.InstancedMesh(dashGeo, roadStripeMat, dashCount);
  const dDummy = new THREE.Object3D();
  for (let i = 0; i < dashCount; i++) {
    dDummy.position.set(-99 + i * 6.0, 0.038, 22.5);
    dDummy.updateMatrix();
    dashInst.setMatrixAt(i, dDummy.matrix);
  }
  dashInst.instanceMatrix.needsUpdate = true;
  ground.add(dashInst);

  // Cleanly parked understated executive sedans along boulevard layby (zero cartoon moving toy lights!)
  const carColors = [0x26282d, 0x3b3834, 0x1d232b, 0x56524d];
  const carBodyMats = carColors.map((hex) =>
    reg.trackMaterial(
      new THREE.MeshStandardMaterial({
        color: hex,
        roughness: 0.32,
        metalness: 0.65,
        envMapIntensity: 0.9,
      })
    )
  );
  const bodyGeo = reg.trackGeometry(new THREE.BoxGeometry(4.15, 0.56, 1.72));
  const cabinGeo = reg.trackGeometry(new THREE.BoxGeometry(2.15, 0.44, 1.48));
  const wheelGeo = reg.trackGeometry(new THREE.CylinderGeometry(0.32, 0.32, 0.22, 14));
  [
    [-11.5, 20.6, 0.04],
    [-6.8, 20.6, 0.0],
    [7.4, 24.4, Math.PI],
    [12.8, 24.4, Math.PI],
  ].forEach(([cx, cz, rotY], i) => {
    const car = new THREE.Mesh(bodyGeo, carBodyMats[i % carBodyMats.length]);
    car.castShadow = true;
    car.receiveShadow = true;
    const cabin = new THREE.Mesh(cabinGeo, mats.curtainGlass);
    cabin.position.set(-0.15, 0.46, 0);
    car.add(cabin);
    [
      [-1.25, -0.82],
      [1.25, -0.82],
      [-1.25, 0.82],
      [1.25, 0.82],
    ].forEach(([wx, wz]) => {
      const wheel = new THREE.Mesh(wheelGeo, mats.darkSteel);
      wheel.rotation.x = Math.PI / 2;
      wheel.position.set(wx, -0.22, wz);
      car.add(wheel);
    });
    car.position.set(cx, 0.56, cz);
    car.rotation.y = rotY;
    ground.add(car);
  });

  // Travertine grand arrival walkway connecting boulevard & tower entrance (bottom +0.025, zero overlap with road!)
  addMesh(ground, reg, new THREE.BoxGeometry(6.2, 0.05, 16.5), mats.travertine, 0, 0.05, 11.8, false, true);

  // Subtle architectural stone curb & low bronze garden bollards
  [-3.25, 3.25].forEach((bx) => {
    addMesh(ground, reg, new THREE.BoxGeometry(0.18, 0.06, 16.4), mats.brushedBronze, bx, 0.055, 11.8);
    for (let bz = 7.2; bz <= 18.0; bz += 3.6) {
      addMesh(ground, reg, new THREE.CylinderGeometry(0.065, 0.075, 0.68, 10), mats.darkSteel, bx, 0.36, bz);
    }
  });

  // Twin Reflective Water Basins flanking arrival court (single clean water plane — 0 extra Reflector passes!)
  [
    { x: -8.6, z: 11.4, w: 8.2, d: 5.2 },
    { x: 8.6, z: 11.4, w: 8.2, d: 5.2 },
  ].forEach((p) => {
    addMesh(ground, reg, new THREE.BoxGeometry(p.w + 0.5, 0.24, p.d + 0.5), mats.graniteCladding, p.x, 0.12, p.z);
    addMesh(ground, reg, new THREE.BoxGeometry(p.w, 0.04, p.d), mats.roadAsphalt, p.x, 0.19, p.z, false, true);
    addMesh(ground, reg, new THREE.BoxGeometry(p.w - 0.04, 0.03, p.d - 0.04), mats.water, p.x, 0.255, p.z, false, true);
  });

  // Landscaped perimeter planters & architectural trees
  const treeCoords: Array<[number, number, number]> = [
    [-14.5, 5.5, 5.0],
    [-14.5, 15.0, 4.5],
    [14.5, 5.5, 4.8],
    [14.5, 15.0, 4.4],
    [-7.2, 17.6, 4.0],
    [7.2, 17.6, 4.2],
    [-16.0, -5.0, 5.2],
    [16.0, -5.0, 5.2],
    [-18.0, 26.8, 4.4],
    [18.0, 26.8, 4.4],
  ];
  treeCoords.forEach(([tx, tz, h], idx) => {
    addMesh(ground, reg, new THREE.BoxGeometry(2.2, 0.42, 2.2), mats.graniteCladding, tx, 0.21, tz);
    const tree = buildArchitecturalTree(mats, reg, h, idx * 0.85);
    tree.position.set(tx, 0.35, tz);
    ground.add(tree);
  });

  // Instanced botanical low shrubs framing lawns & arrival plaza edges (1 draw call for 32 shrubs!)
  const shrubPositions: Array<[number, number, number]> = [
    [-12.5, 6.2, 0.55], [-13.8, 7.8, 0.48], [-15.2, 10.4, 0.62], [-14.0, 12.8, 0.52],
    [-12.8, 15.6, 0.46], [-11.8, 17.5, 0.55], [-8.8, 17.4, 0.5], [-5.8, 17.2, 0.44],
    [12.5, 6.2, 0.55], [13.8, 7.8, 0.48], [15.2, 10.4, 0.62], [14.0, 12.8, 0.52],
    [12.8, 15.6, 0.46], [11.8, 17.5, 0.55], [8.8, 17.4, 0.5], [5.8, 17.2, 0.44],
    [-16.2, 1.2, 0.62], [-17.5, -2.5, 0.58], [-15.5, -8.5, 0.6], [-18.2, -12.0, 0.54],
    [16.2, 1.2, 0.62], [17.5, -2.5, 0.58], [15.5, -8.5, 0.6], [18.2, -12.0, 0.54],
    [-11.5, 26.8, 0.52], [-14.8, 26.8, 0.58], [11.5, 26.8, 0.52], [14.8, 26.8, 0.58],
    [-19.5, 26.8, 0.6], [-22.2, 26.8, 0.52], [19.5, 26.8, 0.6], [22.2, 26.8, 0.52],
  ];
  const shrubMat = reg.trackMaterial(new THREE.MeshStandardMaterial({ color: 0x3a5a3a, roughness: 0.88 }));
  const shrubInst = new THREE.InstancedMesh(
    reg.trackGeometry(new THREE.SphereGeometry(1, 10, 8)),
    shrubMat,
    shrubPositions.length
  );
  shrubPositions.forEach(([sx, sz, sr], i) => {
    dDummy.position.set(sx, 0.08 + sr * 0.4, sz);
    dDummy.scale.set(sr * 1.2, sr * 0.58, sr * 1.05);
    dDummy.rotation.set(0, i * 0.7, 0);
    dDummy.updateMatrix();
    shrubInst.setMatrixAt(i, dDummy.matrix);
  });
  shrubInst.instanceMatrix.needsUpdate = true;
  ground.add(shrubInst);

  // Architectural Street Lamps along boulevard
  for (let lx = -60; lx <= 60; lx += 20) {
    if (Math.abs(lx) < 8) continue;
    addMesh(ground, reg, new THREE.CylinderGeometry(0.08, 0.11, 5.2, 8), mats.darkSteel, lx, 2.6, 18.2, false, false);
    addMesh(ground, reg, new THREE.BoxGeometry(0.7, 0.1, 0.25), mats.warmGlow, lx, 5.2, 18.8, false, false);
  }

  // 32+ Vast Architectural Skyline Towers (Inner Waterfront Ring + Deep Horizon Metropolis)
  const skylineTowers: Array<{
    x: number;
    z: number;
    w: number;
    d: number;
    h: number;
    mat: THREE.Material;
    cyanCrown?: boolean;
  }> = [
    // Wider waterfront setbacks keeping camera corridors open around Hero 10-Story Tower
    { x: -39, z: -22, w: 14, d: 12, h: 46, mat: mats.facadeA, cyanCrown: true },
    { x: 39, z: -20, w: 15, d: 13, h: 52, mat: mats.facadeB },
    { x: -42, z: 12, w: 12, d: 11, h: 30, mat: mats.facadeB },
    { x: 42, z: 12, w: 12, d: 11, h: 34, mat: mats.facadeA, cyanCrown: true },
    { x: -3, z: -38, w: 18, d: 12, h: 56, mat: mats.facadeB },
    { x: -44, z: -5, w: 12, d: 14, h: 38, mat: mats.facadeA },
    { x: 44, z: -4, w: 12, d: 14, h: 40, mat: mats.facadeB },
    { x: 24, z: -40, w: 14, d: 11, h: 44, mat: mats.facadeA, cyanCrown: true },
    { x: -26, z: -40, w: 13, d: 12, h: 36, mat: mats.facadeB },

    // Waterfront across the canal (z > 55)
    { x: -42, z: 66, w: 16, d: 13, h: 50, mat: mats.facadeA },
    { x: -20, z: 68, w: 14, d: 12, h: 38, mat: mats.facadeB, cyanCrown: true },
    { x: 22, z: 68, w: 15, d: 13, h: 48, mat: mats.facadeA },
    { x: 44, z: 66, w: 16, d: 14, h: 62, mat: mats.facadeB },
    { x: 0, z: 76, w: 18, d: 14, h: 42, mat: mats.facadeA, cyanCrown: true },

    // Far outer metropolis ring (horizon depth!)
    { x: -64, z: -42, w: 18, d: 16, h: 68, mat: mats.facadeB },
    { x: -66, z: 4, w: 16, d: 16, h: 48, mat: mats.facadeA },
    { x: -62, z: 42, w: 16, d: 14, h: 56, mat: mats.facadeB, cyanCrown: true },
    { x: 64, z: -40, w: 18, d: 15, h: 64, mat: mats.facadeA },
    { x: 66, z: 6, w: 16, d: 15, h: 52, mat: mats.facadeB },
    { x: 64, z: 44, w: 16, d: 14, h: 44, mat: mats.facadeA },
    { x: -44, z: -64, w: 18, d: 15, h: 56, mat: mats.facadeA },
    { x: -16, z: -68, w: 16, d: 14, h: 72, mat: mats.facadeB, cyanCrown: true },
    { x: 16, z: -66, w: 18, d: 14, h: 60, mat: mats.facadeA },
    { x: 44, z: -64, w: 16, d: 15, h: 50, mat: mats.facadeB },
    { x: -72, z: 78, w: 18, d: 16, h: 58, mat: mats.facadeA },
    { x: 72, z: 78, w: 18, d: 16, h: 66, mat: mats.facadeB },
  ];

  skylineTowers.forEach((t, ti) => {
    // Ground-floor recessed commercial limestone colonnade podium
    addMesh(ground, reg, new THREE.BoxGeometry(t.w + 2.2, 4.4, t.d + 2.2), mats.graniteCladding, t.x, 2.2, t.z, false, true);
    addMesh(ground, reg, new THREE.BoxGeometry(t.w + 2.35, 0.16, t.d + 2.35), mats.travertine, t.x, 4.5, t.z, false, false);
    // Lower mid-rise precast shaft
    const lowerH = Math.round((t.h - 4.6) * 0.62);
    addMesh(ground, reg, new THREE.BoxGeometry(t.w, lowerH, t.d), t.mat, t.x, 4.6 + lowerH / 2, t.z, false, false);
    addMesh(ground, reg, new THREE.BoxGeometry(t.w + 0.35, 0.22, t.d + 0.35), mats.concreteStudioFloor, t.x, 4.6 + lowerH + 0.12, t.z, false, false);
    // Setback upper residential/office shaft + architectural cornice ledge
    const upperH = Math.max(6, t.h - 4.6 - lowerH);
    const setbackScale = ti % 2 === 0 ? 0.84 : 0.88;
    addMesh(
      ground,
      reg,
      new THREE.BoxGeometry(t.w * setbackScale, upperH, t.d * setbackScale),
      t.mat,
      t.x,
      4.85 + lowerH + upperH / 2,
      t.z,
      false,
      false
    );
    // Realistic matte slate mechanical penthouse louver box + stone parapet (ZERO neon glow bars!)
    addMesh(ground, reg, new THREE.BoxGeometry(t.w * setbackScale + 0.25, 0.36, t.d * setbackScale + 0.25), mats.travertine, t.x, 4.85 + t.h + 0.18, t.z, false, false);
    addMesh(ground, reg, new THREE.BoxGeometry(t.w * 0.56, 2.4, t.d * 0.56), mats.darkSteel, t.x, 4.85 + t.h + 1.56, t.z, false, false);
  });

  // Walking pedestrians on the arrival plaza & waterfront bridge (distinct Rocketbox avatars)
  humanPlacements.push(
    {
      floorIndex: -1,
      gender: 'woman',
      avatarId: 'Business_Female_04',
      pose: 'walk',
      clip: 'stroll',
      x: -4.2,
      y: 0.05,
      z: 14.0,
      path: [
        [-4.2, 14.2],
        [4.2, 14.2],
        [4.2, 8.2],
        [-4.2, 8.2],
      ],
      speed: 0.95,
    },
    {
      floorIndex: -1,
      gender: 'man',
      avatarId: 'Business_Male_06',
      pose: 'walk',
      clip: 'walk',
      x: 1.5,
      y: 0.05,
      z: 17.5,
      path: [
        [1.5, 17.5],
        [1.5, 6.4],
        [-1.5, 6.4],
        [-1.5, 17.5],
      ],
      speed: 1.05,
    }
  );

  // Twin Illuminated Glass Elevator Cabs gliding inside central shaft
  const elevators: THREE.Group[] = [];
  [-0.78, 0.78].forEach((ex) => {
    const cab = new THREE.Group();
    addMesh(cab, reg, new THREE.BoxGeometry(1.15, 2.35, 1.3), mats.curtainGlass, 0, 1.2, 0, false, false);
    addMesh(cab, reg, new THREE.BoxGeometry(1.2, 0.12, 1.35), mats.brushedBronze, 0, 0.06, 0, false, false);
    addMesh(cab, reg, new THREE.BoxGeometry(1.12, 0.08, 1.26), mats.warmGlow, 0, 2.32, 0, false, false);
    cab.position.set(ex, 0.2, -3.55);
    ground.add(cab);
    elevators.push(cab);
  });

  return { groundGroup: ground, trafficPulses, elevators };
}

function buildFloorShell(
  grp: THREE.Group,
  ceilingGrp: THREE.Group,
  idx: number,
  mats: ArchitecturalMaterials,
  reg: ResourceRegistry
): THREE.Mesh {
  const isPodium = idx <= 1;
  const slabW = isPodium ? 18.8 : 16.4;
  const slabD = isPodium ? 13.8 : 12.6;
  const slabZ = isPodium ? 1.1 : 0.9;

  const floorSurfaceMat =
    idx === 0 || idx === 1
      ? mats.marbleFloor
      : idx === 2 || idx === 4 || idx === 5 || idx === 6 || idx === 8
      ? mats.parquetFloor
      : idx === 3 || idx === 7
      ? mats.concreteStudioFloor
      : mats.teakDeck;

  // Main Structural Slab + Travertine Facade Fascia + Recessed Warm Soffit Reveal + Bronze Drip Trim
  addMesh(grp, reg, new THREE.BoxGeometry(slabW, 0.34, slabD), mats.travertine, 0, -0.19, slabZ);
  addMesh(grp, reg, new THREE.BoxGeometry(slabW + 0.1, 0.075, slabD + 0.1), mats.brushedBronze, 0, -0.04, slabZ, false, false);
  // Subtle recessed architectural soffit hairline glow beneath overhang
  addMesh(grp, reg, new THREE.BoxGeometry(slabW - 0.55, 0.024, slabD - 0.55), mats.warmGlow, 0, -0.37, slabZ, false, false);
  // Finished floor finish top plate
  addMesh(grp, reg, new THREE.BoxGeometry(slabW - 0.3, 0.04, slabD - 0.3), floorSurfaceMat, 0, 0.0, slabZ, false, true);

  // Corner architectural granite pilasters adding mass & shadow depth
  const sideEdge = isPodium ? 9.12 : 7.92;
  [
    [-sideEdge, slabZ - slabD * 0.48],
    [sideEdge, slabZ - slabD * 0.48],
    [-sideEdge, slabZ + slabD * 0.48],
    [sideEdge, slabZ + slabD * 0.48],
  ].forEach(([px, pz]) => {
    addMesh(grp, reg, new THREE.BoxGeometry(0.56, 3.88, 0.56), mats.graniteCladding, px, 1.84, pz);
    addMesh(grp, reg, new THREE.BoxGeometry(0.58, 0.06, 0.58), mats.brushedBronze, px, 0.04, pz, false, false);
  });

  // Sculptural vertical bronze facade shading fins on east/west corners
  if (idx > 0 && idx < TOTAL_FLOORS - 1) {
    [-sideEdge + 0.48, sideEdge - 0.48].forEach((fx) => {
      [-2.2, 0.2, 2.6].forEach((fz) => {
        addMesh(grp, reg, new THREE.BoxGeometry(0.06, 3.64, 0.32), mats.brushedBronze, fx, 1.82, fz);
      });
    });
  }

  // Active Floor Glowing Selection Perimeter Halo (hidden unless floor is highlighted!)
  const highlight = new THREE.Mesh(
    reg.trackGeometry(new THREE.BoxGeometry(slabW + 0.32, 0.14, slabD + 0.32)),
    mats.floorHighlightRing
  );
  highlight.position.set(0, -0.06, slabZ);
  highlight.visible = false;
  grp.add(highlight);

  // Perimeter Columns
  const colX = isPodium ? 8.6 : 7.5;
  const cols: Array<[number, number]> = [
    [-colX, -5.0],
    [0, -5.0],
    [colX, -5.0],
    [-colX, 4.5],
    [colX, 4.5],
  ];
  cols.forEach(([cx, cz]) => {
    addMesh(grp, reg, new THREE.BoxGeometry(0.46, 3.72, 0.46), mats.graniteCladding, cx, 1.86, cz);
    addMesh(grp, reg, new THREE.BoxGeometry(0.48, 0.08, 0.48), mats.brushedBronze, cx, 3.68, cz);
  });

  // Central Elevator & Staircase Core
  addMesh(grp, reg, new THREE.BoxGeometry(3.2, 3.68, 2.1), mats.travertine, 0, 1.84, -3.95);
  addMesh(grp, reg, new THREE.BoxGeometry(1.5, 2.35, 0.08), mats.brushedBronze, 0, 1.18, -2.88);
  addMesh(grp, reg, new THREE.BoxGeometry(0.03, 2.32, 0.1), mats.darkSteel, 0, 1.18, -2.86);
  addMesh(grp, reg, new THREE.BoxGeometry(3.26, 0.08, 2.16), mats.warmGlow, 0, 3.62, -3.95, false, false);

  if (idx < TOTAL_FLOORS - 1) {
    const sideX = isPodium ? 8.6 : 7.5;
    const backW = isPodium ? 17.4 : 15.2;

    // Back architectural wall
    addMesh(grp, reg, new THREE.BoxGeometry(backW, 3.68, 0.24), mats.plasterWall, 0, 1.84, -5.12);
    addMesh(grp, reg, new THREE.BoxGeometry(backW - 0.2, 0.12, 0.28), mats.walnutWood, 0, 0.06, -5.08);

    // Side curtain glass + bronze mullions
    addMesh(grp, reg, new THREE.BoxGeometry(0.06, 3.62, 9.6), mats.curtainGlass, -sideX, 1.81, -0.25, false, false);
    addMesh(grp, reg, new THREE.BoxGeometry(0.06, 3.62, 9.6), mats.curtainGlass, sideX, 1.81, -0.25, false, false);
    for (let mz = -3.4; mz <= 3.4; mz += 1.7) {
      addMesh(grp, reg, new THREE.BoxGeometry(0.09, 3.65, 0.09), mats.brushedBronze, -sideX, 1.82, mz);
      addMesh(grp, reg, new THREE.BoxGeometry(0.09, 3.65, 0.09), mats.brushedBronze, sideX, 1.82, mz);
    }

    // Front recessed curtain wall with 2.8m center open balcony doorway
    const wingW = sideX - 1.4;
    const wingCenter = 1.4 + wingW / 2;
    addMesh(grp, reg, new THREE.BoxGeometry(wingW, 3.62, 0.06), mats.curtainGlass, -wingCenter, 1.81, 4.5, false, false);
    addMesh(grp, reg, new THREE.BoxGeometry(wingW, 3.62, 0.06), mats.curtainGlass, wingCenter, 1.81, 4.5, false, false);
    [-sideX + 1.5, -4.5, -3.0, -1.4, 1.4, 3.0, 4.5, sideX - 1.5].forEach((mx) => {
      addMesh(grp, reg, new THREE.BoxGeometry(0.09, 3.65, 0.09), mats.brushedBronze, mx, 1.82, 4.5);
    });
    addMesh(grp, reg, new THREE.BoxGeometry(2.85, 0.08, 0.12), mats.brushedBronze, 0, 2.68, 4.5);

    // Removable Ceiling Group (hides cleanly in Cutaway / Exploded modes so top-down interior is 100% open!)
    addMesh(ceilingGrp, reg, new THREE.BoxGeometry(backW, 0.08, 9.7), mats.ceilingPlaster, 0, 3.65, -0.25, false, true);
    [-4.8, 0, 4.8].forEach((lx) => {
      [-1.4, 2.0].forEach((lz) => {
        addMesh(ceilingGrp, reg, new THREE.CylinderGeometry(0.12, 0.12, 0.03, 12), mats.warmGlow, lx, 3.59, lz, false, false);
      });
    });

    // Balcony Glass Balustrade + Vertical Brushed-Bronze Spider Stanchions + Bronze Cap Rail + Planters
    const railZ = isPodium ? 7.7 : 6.95;
    addMesh(grp, reg, new THREE.BoxGeometry(slabW - 0.2, 1.08, 0.06), mats.curtainGlass, 0, 0.54, railZ, false, false);
    addMesh(grp, reg, new THREE.BoxGeometry(slabW - 0.1, 0.07, 0.12), mats.brushedBronze, 0, 1.1, railZ);
    const postCount = Math.max(4, Math.floor((slabW - 0.4) / 2.6));
    for (let pi = 0; pi <= postCount; pi++) {
      const px = -((slabW - 0.4) * 0.5) + (pi / postCount) * (slabW - 0.4);
      addMesh(grp, reg, new THREE.BoxGeometry(0.055, 1.08, 0.055), mats.brushedBronze, px, 0.54, railZ - 0.015, false, false);
    }
    const soilMat = reg.trackMaterial(new THREE.MeshStandardMaterial({ color: 0x261e17, roughness: 0.96 }));
    const foliageAlt = reg.trackMaterial(new THREE.MeshStandardMaterial({ color: 0x456b3f, roughness: 0.8 }));
    const foliageShade = reg.trackMaterial(new THREE.MeshStandardMaterial({ color: 0x2a482b, roughness: 0.84 }));
    const shrubGeo = reg.trackGeometry(new THREE.DodecahedronGeometry(0.24, 1));
    [-sideX + 1.1, sideX - 1.1].forEach((px) => {
      addMesh(grp, reg, new THREE.BoxGeometry(2.2, 0.42, 0.72), mats.graniteCladding, px, 0.21, railZ - 0.5);
      addMesh(grp, reg, new THREE.BoxGeometry(2.04, 0.06, 0.56), soilMat, px, 0.41, railZ - 0.5);
      [-0.72, -0.36, 0, 0.36, 0.72].forEach((ox, bi) => {
        const s = addMesh(
          grp,
          reg,
          shrubGeo,
          bi % 3 === 0 ? foliageAlt : bi % 3 === 1 ? mats.greenery : foliageShade,
          px + ox,
          0.52 + (bi % 2) * 0.06,
          railZ - 0.5 + ((bi % 2) - 0.5) * 0.08
        );
        s.scale.set(1.05, 0.78 + (bi % 3) * 0.14, 0.95);
        s.rotation.set(0.2 * bi, 0.8 * bi, 0);
      });
    });
  }

  return highlight;
}

/**
 * Helper: populates a complete furnished Luxury Residential Flat layout (Living, Kitchen/Dining, Master Bedroom)
 */
function populateLuxuryFlat(
  grp: THREE.Group,
  mats: ArchitecturalMaterials,
  reg: ResourceRegistry,
  lib: FurnitureAssetLibrary,
  floorIdx: number,
  humanPlacements: HumanPlacement[],
  includeResidents: boolean,
  variantFlip = false
) {
  const s = variantFlip ? -1 : 1;

  // Sheer & linen balcony drapes
  [-7.0, -2.0, 2.2, 7.0].forEach((dx) => {
    addMesh(grp, reg, new THREE.BoxGeometry(0.65, 3.55, 0.16), mats.linenCurtain, dx, 1.78, 4.32);
  });

  // Living Lounge (raised rug at y=0.036 clear above floor slab top +0.02 -> zero z-fighting!)
  addMesh(grp, reg, new THREE.BoxGeometry(4.6, 0.016, 4.2), mats.livingRug, -4.8 * s, 0.036, 0.35);
  addMesh(grp, reg, new THREE.BoxGeometry(0.1, 3.55, 4.4), mats.walnutWood, -7.36 * s, 1.78, 0.3);
  addMesh(grp, reg, new THREE.BoxGeometry(0.06, 1.25, 2.2), mats.darkSteel, -7.24 * s, 1.68, 0.3);
  addMesh(
    grp,
    reg,
    new THREE.BoxGeometry(0.04, 1.15, 2.08),
    mats.createDisplayMaterial('/images/interior-living.jpg', 0.6),
    -7.18 * s,
    1.68,
    0.3
  );
  placeAsset(lib, 'cabinet', grp, -6.9 * s, 0.024, 0.3, (Math.PI / 2) * s, 1.0);

  const sofa = buildSectionalSofa(mats, reg);
  sofa.position.set(-3.4 * s, 0.045, 0.25);
  sofa.rotation.y = (-Math.PI / 2) * s;
  grp.add(sofa);

  placeAsset(lib, 'coffeeTable', grp, -5.05 * s, 0.045, 0.25, 0, 1.0);
  placeAsset(lib, 'vase', grp, -5.05 * s, 0.435, 0.25, 0, 1.0);
  placeAsset(lib, 'loungeChair', grp, -5.1 * s, 0.045, 2.25, 2.55 * s, 0.95);
  placeAsset(lib, 'pottedPlant', grp, -6.65 * s, 0.024, 3.55, 0.4, 1.35);

  // Center: Modular Kitchen + Marble-Top Walnut Dining Table & Real Chairs
  const kitchen = buildModularKitchen(mats, reg);
  kitchen.position.set(0.15 * s, 0.024, -1.25);
  grp.add(kitchen);

  addMesh(grp, reg, new THREE.BoxGeometry(1.96, 0.055, 1.08), mats.darkMarble, 0.0, 0.77, 2.15);
  addMesh(grp, reg, new THREE.BoxGeometry(1.88, 0.045, 1.0), mats.walnutWood, 0.0, 0.72, 2.15);
  [-0.55, 0.55].forEach((px) => {
    addMesh(grp, reg, new THREE.BoxGeometry(0.16, 0.68, 0.52), mats.walnutWood, px, 0.36, 2.15);
  });
  placeAsset(lib, 'diningChair', grp, -0.45, 0.024, 1.45, 0, 1.0);
  placeAsset(lib, 'diningChair', grp, 0.45, 0.024, 1.45, 0, 1.0);
  placeAsset(lib, 'diningChair', grp, -0.45, 0.024, 2.85, Math.PI, 1.0);
  placeAsset(lib, 'diningChair', grp, 0.45, 0.024, 2.85, Math.PI, 1.0);
  placeAsset(lib, 'ceilingLamp', grp, 0.0, 2.46, 2.15, 0, 1.0);

  // Master Bedroom Suite (Opposite Wing)
  addMesh(grp, reg, new THREE.BoxGeometry(0.16, 3.6, 5.8), mats.walnutWood, 2.45 * s, 1.8, -2.0);
  addMesh(grp, reg, new THREE.BoxGeometry(3.8, 0.016, 3.4), mats.livingRug, 4.9 * s, 0.036, -2.7);

  const bed = buildMasterBed(mats, reg);
  bed.position.set(4.9 * s, 0.045, -3.5);
  grp.add(bed);

  addMesh(grp, reg, new THREE.BoxGeometry(0.65, 3.3, 3.4), mats.walnutWood, 7.08 * s, 1.65, -2.2);
  [-3.3, -2.2, -1.1].forEach((wz) => {
    addMesh(grp, reg, new THREE.BoxGeometry(0.02, 1.4, 0.03), mats.brushedBronze, 6.73 * s, 1.5, wz);
  });

  // En-Suite Luxury Bath & Vanity Zone (Right-Front corner: sculpted soaking tub, rain shower, WC, chrome mirror vanity)
  const ceramicWhite = reg.trackMaterial(
    new THREE.MeshStandardMaterial({ color: 0xebe8e3, roughness: 0.22, metalness: 0.04, envMapIntensity: 0.75 })
  );
  const mirrorMat = reg.trackMaterial(
    new THREE.MeshStandardMaterial({ color: 0xcdd6de, roughness: 0.08, metalness: 0.92, envMapIntensity: 1.4 })
  );
  addMesh(grp, reg, new THREE.BoxGeometry(0.06, 3.2, 2.6), mats.partitionGlass, 4.1 * s, 1.6, 1.4, false, false);
  // Rain shower head & riser bar inside glass shower stall
  addMesh(grp, reg, new THREE.CylinderGeometry(0.015, 0.015, 2.1, 8), mats.chrome, 4.55 * s, 1.1, 0.65, false, false);
  addMesh(grp, reg, new THREE.CylinderGeometry(0.14, 0.14, 0.025, 16), mats.chrome, 4.75 * s, 2.18, 0.65, false, false);
  // Vanity counter, vessel basin, deck mixer & beveled silvered mirror
  addMesh(grp, reg, new THREE.BoxGeometry(1.45, 0.86, 0.62), mats.darkMarble, 6.35 * s, 0.43, 0.75);
  addMesh(grp, reg, new THREE.BoxGeometry(0.62, 0.13, 0.42), ceramicWhite, 6.35 * s, 0.925, 0.75);
  addMesh(grp, reg, new THREE.CylinderGeometry(0.016, 0.016, 0.22, 8), mats.chrome, 6.35 * s, 1.0, 0.52, false, false);
  addMesh(grp, reg, new THREE.BoxGeometry(0.05, 1.12, 0.78), mirrorMat, 7.36 * s, 1.65, 0.75, false, false);
  addMesh(grp, reg, new THREE.BoxGeometry(0.03, 1.18, 0.84), mats.brushedBronze, 7.38 * s, 1.65, 0.75, false, false);
  // Sculpted freestanding soaking tub + chrome deck-mount filler spout
  addMesh(grp, reg, new THREE.BoxGeometry(1.68, 0.54, 0.88), ceramicWhite, 5.75 * s, 0.27, 2.45);
  addMesh(grp, reg, new THREE.BoxGeometry(1.44, 0.08, 0.64), mats.water, 5.75 * s, 0.52, 2.45, false, true);
  addMesh(grp, reg, new THREE.CylinderGeometry(0.02, 0.022, 0.88, 10), mats.chrome, 6.72 * s, 0.44, 2.45, false, false);
  // Minimalist wall-hung ceramic WC
  addMesh(grp, reg, new THREE.BoxGeometry(0.38, 0.34, 0.52), ceramicWhite, 6.9 * s, 0.36, 1.65);
  addMesh(grp, reg, new THREE.BoxGeometry(0.38, 0.04, 0.48), mats.softBeigeFabric, 6.9 * s, 0.55, 1.65, false, false);

  placeAsset(lib, 'armchair', grp, 3.4 * s, 0.02, 2.65, 2.5 * s, 0.9);
  placeAsset(lib, 'pottedPlant', grp, 6.7 * s, 0.02, 3.65, 0, 1.25);
  placeAsset(lib, 'pictureFrame', grp, 4.9 * s, 2.25, -4.95, 0, 1.25);

  if (includeResidents) {
    humanPlacements.push(
      { floorIndex: floorIdx, gender: 'woman', avatarId: 'Female_Adult_02', pose: 'sit', clip: 'sit_chair_idle', x: -3.55 * s, y: 0.04, z: 0.2, rotY: (-Math.PI / 2) * s },
      { floorIndex: floorIdx, gender: 'man', avatarId: 'Male_Adult_02', pose: 'stand', clip: 'idle_look_around', x: 0.15 * s, y: 0.02, z: 0.75, rotY: Math.PI },
      { floorIndex: floorIdx, gender: 'woman', avatarId: 'Business_Female_04', pose: 'stand', clip: 'phone_talk', x: -3.2 * s, y: 0.02, z: 5.5, rotY: 0.2 }
    );
  }
}

export function buildAllFloors(
  mats: ArchitecturalMaterials,
  reg: ResourceRegistry,
  lib: FurnitureAssetLibrary,
  humanPlacements: HumanPlacement[]
): BuiltFloorsResult {
  const floorGroups: THREE.Group[] = [];
  const floorCeilings: THREE.Group[] = [];
  const floorHighlights: THREE.Mesh[] = [];

  for (let idx = 0; idx < TOTAL_FLOORS; idx++) {
    const grp = new THREE.Group();
    grp.position.y = idx * FLOOR_HEIGHT;

    const ceilingGrp = new THREE.Group();
    grp.add(ceilingGrp);

    const highlight = buildFloorShell(grp, ceilingGrp, idx, mats, reg);
    floorCeilings.push(ceilingGrp);
    floorHighlights.push(highlight);

    if (idx === 0) {
      // F1: ARRIVAL LOBBY + cantilevered canopy soffit downlights & steel fascia
      addMesh(grp, reg, new THREE.BoxGeometry(8.6, 0.24, 4.6), mats.brushedBronze, 0, 3.45, 6.4);
      addMesh(grp, reg, new THREE.BoxGeometry(8.0, 0.05, 4.1), mats.walnutWood, 0, 3.31, 6.4);
      [-2.8, 0, 2.8].forEach((cx) => {
        addMesh(grp, reg, new THREE.CylinderGeometry(0.09, 0.09, 0.04, 12), mats.warmGlow, cx, 3.28, 7.4, false, false);
        addMesh(grp, reg, new THREE.CylinderGeometry(0.09, 0.09, 0.04, 12), mats.warmGlow, cx, 3.28, 5.4, false, false);
      });
      addMesh(grp, reg, new THREE.BoxGeometry(4.4, 3.55, 0.14), mats.walnutWood, -4.4, 1.78, -2.2);
      addMesh(grp, reg, new THREE.BoxGeometry(1.8, 0.18, 0.04), mats.warmGlow, -4.4, 2.3, -2.11, false, false);

      addMesh(grp, reg, new THREE.BoxGeometry(3.8, 1.06, 0.92), mats.travertine, -4.2, 0.53, 0.25);
      addMesh(grp, reg, new THREE.BoxGeometry(3.88, 0.06, 1.0), mats.darkMarble, -4.2, 1.09, 0.25);
      addMesh(grp, reg, new THREE.BoxGeometry(3.84, 0.05, 0.96), mats.warmGlow, -4.2, 0.2, 0.25, false, false);

      addMesh(grp, reg, new THREE.BoxGeometry(5.2, 0.016, 4.0), mats.livingRug, 4.4, 0.036, 0.2);
      placeAsset(lib, 'loungeChair', grp, 3.4, 0.05, -0.7, 0.4, 1.05);
      placeAsset(lib, 'loungeChair', grp, 5.5, 0.05, 0.1, -1.25, 1.05);
      placeAsset(lib, 'coffeeTable', grp, 4.2, 0.05, 0.7, 0.2, 1.05);
      placeAsset(lib, 'vase', grp, 4.2, 0.45, 0.7, 0, 1.0);
      placeAsset(lib, 'pottedPlant', grp, 7.2, 0.02, -3.9, 0.6, 1.45);
      placeAsset(lib, 'pictureFrame', grp, 4.5, 1.85, -4.96, 0, 1.3);

      humanPlacements.push(
        { floorIndex: 0, gender: 'woman', avatarId: 'Business_Female_01', pose: 'stand', clip: 'talk', x: -4.2, y: 0.02, z: -0.7, rotY: 0.12 },
        { floorIndex: 0, gender: 'man', avatarId: 'Business_Male_01', pose: 'stand', clip: 'listen', x: -3.5, y: 0.02, z: 1.55, rotY: Math.PI - 0.35 },
        { floorIndex: 0, gender: 'woman', avatarId: 'Female_Adult_02', pose: 'sit', clip: 'sit_chair_idle', x: 3.4, y: 0.02, z: -0.58, rotY: 0.4 }
      );
    } else if (idx === 1) {
      // F2: PODIUM GALLERY & WATERFRONT CAFE LOUNGE
      addMesh(grp, reg, new THREE.BoxGeometry(3.4, 0.96, 1.0), mats.darkMarble, -4.6, 0.48, -0.8);
      addMesh(grp, reg, new THREE.BoxGeometry(0.6, 0.42, 0.42), mats.chrome, -5.2, 1.18, -0.8);
      addMesh(grp, reg, new THREE.BoxGeometry(5.6, 0.016, 4.4), mats.livingRug, 4.2, 0.036, 0.4);
      placeAsset(lib, 'armchair', grp, 3.0, 0.04, -0.6, 0.9, 1.0);
      placeAsset(lib, 'armchair', grp, 5.4, 0.04, -0.4, -1.1, 1.0);
      placeAsset(lib, 'coffeeTable', grp, 4.2, 0.04, 0.5, 0, 1.0);
      placeAsset(lib, 'pottedPlant', grp, 7.2, 0.02, -4.0, 0, 1.35);
      // Gallery presentation panels
      addMesh(grp, reg, new THREE.BoxGeometry(3.6, 1.8, 0.08), mats.createDisplayMaterial('/images/township-aerial.jpg', 0.45), -4.8, 1.8, -4.88);
      addMesh(grp, reg, new THREE.BoxGeometry(3.6, 1.8, 0.08), mats.createDisplayMaterial('/images/resort-courtyard.jpg', 0.45), 4.8, 1.8, -4.88);
    } else if (idx === 2) {
      // F3: CORPORATE ARCHITECTURE OFFICE & GLASS BOARDROOM
      for (let sx = -7.0; sx <= 7.0; sx += 0.55) {
        addMesh(ceilingGrp, reg, new THREE.BoxGeometry(0.1, 0.16, 9.2), mats.walnutWood, sx, 3.55, -0.25);
      }

      // Bronze-Framed Glass Partition
      addMesh(grp, reg, new THREE.BoxGeometry(0.06, 3.6, 6.3), mats.partitionGlass, -1.2, 1.8, -1.75, false, false);
      [-4.8, -2.7, -0.6, 1.4].forEach((pz) => {
        addMesh(grp, reg, new THREE.BoxGeometry(0.09, 3.64, 0.09), mats.brushedBronze, -1.2, 1.82, pz);
      });
      addMesh(grp, reg, new THREE.BoxGeometry(0.09, 0.09, 9.4), mats.brushedBronze, -1.2, 3.58, -0.25);

      // Left Boardroom
      addMesh(grp, reg, new THREE.BoxGeometry(4.8, 0.016, 5.4), mats.officeRug, -4.3, 0.036, -0.4);
      addMesh(grp, reg, new THREE.BoxGeometry(1.75, 0.07, 4.1), mats.walnutWood, -4.3, 0.76, -0.4);
      addMesh(grp, reg, new THREE.BoxGeometry(0.28, 0.72, 0.45), mats.darkSteel, -4.3, 0.36, -1.65);
      addMesh(grp, reg, new THREE.BoxGeometry(0.28, 0.72, 0.45), mats.darkSteel, -4.3, 0.36, 0.85);
      addMesh(grp, reg, new THREE.BoxGeometry(0.08, 0.06, 3.2), mats.warmGlow, -4.3, 2.55, -0.4, false, false);
      addMesh(grp, reg, new THREE.BoxGeometry(0.06, 1.45, 2.5), mats.darkSteel, -7.36, 1.85, -0.4);
      addMesh(grp, reg, new THREE.BoxGeometry(0.04, 1.32, 2.35), mats.createDisplayMaterial('/images/hero-tower.jpg', 0.65), -7.31, 1.85, -0.4);
      [-1.5, -0.4, 0.7].forEach((cz) => {
        placeAsset(lib, 'diningChair', grp, -5.35, 0.04, cz, Math.PI / 2, 1.05);
        placeAsset(lib, 'diningChair', grp, -3.25, 0.04, cz, -Math.PI / 2, 1.05);
      });
      placeAsset(lib, 'pottedPlant', grp, -6.65, 0.02, -4.25, 0.4, 1.35);

      // Right Studio Workstations & Pantry Bar
      const desk1 = buildOfficeDesk(mats, reg);
      desk1.position.set(4.5, 0.02, -2.0);
      desk1.rotation.y = Math.PI;
      grp.add(desk1);
      placeAsset(lib, 'diningChair', grp, 4.5, 0.02, -1.2, Math.PI, 1.05);

      const desk2 = buildOfficeDesk(mats, reg);
      desk2.position.set(4.5, 0.02, 0.5);
      desk2.rotation.y = Math.PI;
      grp.add(desk2);
      placeAsset(lib, 'diningChair', grp, 4.5, 0.02, 1.3, Math.PI, 1.05);

      addMesh(grp, reg, new THREE.BoxGeometry(2.6, 0.94, 0.95), mats.darkMarble, 4.6, 0.47, 2.85);
      addMesh(grp, reg, new THREE.BoxGeometry(0.45, 0.38, 0.35), mats.darkSteel, 5.2, 1.13, 2.85);
      placeAsset(lib, 'cabinet', grp, 4.6, 0.02, -4.55, 0, 0.95);
      placeAsset(lib, 'pictureFrame', grp, 4.6, 1.85, -4.96, 0, 1.3);

      humanPlacements.push(
        { floorIndex: 2, gender: 'man', avatarId: 'Business_Male_01', pose: 'sit', clip: 'sit_table_idle', x: -5.3, y: 0.02, z: -0.4, rotY: Math.PI / 2 },
        { floorIndex: 2, gender: 'woman', avatarId: 'Business_Female_01', pose: 'sit', clip: 'sit_table_idle', x: -3.3, y: 0.02, z: 0.7, rotY: -Math.PI / 2 },
        { floorIndex: 2, gender: 'man', avatarId: 'Business_Male_02', pose: 'stand', clip: 'talk', x: -4.3, y: 0.02, z: 2.35, rotY: Math.PI },
        { floorIndex: 2, gender: 'woman', avatarId: 'Business_Female_04', pose: 'sit', clip: 'work_table', x: 4.5, y: 0.02, z: -1.25, rotY: Math.PI }
      );
    } else if (idx === 3) {
      // F4: ARCHITECTURE & VR DESIGN STUDIO
      const scaleModel = buildScaleTowerModel(mats, reg);
      scaleModel.position.set(-2.8, 0.02, 0.2);
      grp.add(scaleModel);

      addMesh(grp, reg, new THREE.BoxGeometry(0.16, 2.75, 5.4), mats.darkSteel, 6.85, 1.72, -0.3);
      addMesh(grp, reg, new THREE.BoxGeometry(0.06, 2.52, 5.15), mats.createDisplayMaterial('/images/township-aerial.jpg', 0.72), 6.74, 1.72, -0.3);

      placeAsset(lib, 'armchair', grp, 3.2, 0.02, -1.8, 1.35, 1.0);
      placeAsset(lib, 'armchair', grp, 3.2, 0.02, 1.2, 1.75, 1.0);
      placeAsset(lib, 'coffeeTable', grp, 4.3, 0.02, -0.3, 0, 1.0);
      placeAsset(lib, 'pottedPlant', grp, -6.5, 0.02, -4.1, 0, 1.45);

      humanPlacements.push(
        { floorIndex: 3, gender: 'woman', avatarId: 'Business_Female_04', pose: 'stand', clip: 'talk', x: -5.1, y: 0.02, z: 0.2, rotY: Math.PI / 2 },
        { floorIndex: 3, gender: 'man', avatarId: 'Business_Male_02', pose: 'vr', clip: 'idle_look_around', x: 1.6, y: 0.02, z: 0.1, rotY: Math.PI / 2 }
      );
    } else if (idx === 4) {
      // F5: SIGNATURE 3BHK LUXURY FLAT (HERO CUTAWAY FLOOR!)
      populateLuxuryFlat(grp, mats, reg, lib, 4, humanPlacements, true, false);
    } else if (idx === 5) {
      // F6: EXECUTIVE SKY RESIDENCE (MIRRORED FLAT)
      populateLuxuryFlat(grp, mats, reg, lib, 5, humanPlacements, false, true);
    } else if (idx === 6) {
      // F7: DUPLEX LOFT & HOME STUDY
      populateLuxuryFlat(grp, mats, reg, lib, 6, humanPlacements, false, false);
      const study = buildOfficeDesk(mats, reg);
      study.position.set(4.5, 0.02, 2.2);
      study.rotation.y = Math.PI;
      grp.add(study);
    } else if (idx === 7) {
      // F8: RESIDENTS' SKY CLUB & LOUNGE
      addMesh(grp, reg, new THREE.BoxGeometry(4.2, 1.04, 1.05), mats.darkMarble, 0, 0.52, -0.2);
      addMesh(grp, reg, new THREE.BoxGeometry(4.26, 0.06, 1.1), mats.warmGlow, 0, 0.2, -0.2, false, false);
      addMesh(grp, reg, new THREE.BoxGeometry(4.6, 0.016, 4.0), mats.officeRug, -4.6, 0.036, 0.4);
      addMesh(grp, reg, new THREE.BoxGeometry(4.6, 0.016, 4.0), mats.livingRug, 4.6, 0.036, 0.4);
      placeAsset(lib, 'loungeChair', grp, -5.2, 0.04, -0.6, 0.8, 1.0);
      placeAsset(lib, 'loungeChair', grp, -3.6, 0.04, 1.4, -2.4, 1.0);
      placeAsset(lib, 'coffeeTable', grp, -4.5, 0.04, 0.4, 0, 1.0);
      placeAsset(lib, 'armchair', grp, 3.6, 0.04, -0.6, 0.8, 1.0);
      placeAsset(lib, 'armchair', grp, 5.6, 0.04, 1.2, -2.2, 1.0);
      placeAsset(lib, 'coffeeTable', grp, 4.6, 0.04, 0.4, 0, 1.0);
      placeAsset(lib, 'pottedPlant', grp, -6.7, 0.02, -4.0, 0, 1.35);

      humanPlacements.push(
        { floorIndex: 7, gender: 'man', avatarId: 'Business_Male_06', pose: 'stand', clip: 'talk', x: 0.2, y: 0.02, z: 1.2, rotY: Math.PI },
        { floorIndex: 7, gender: 'woman', avatarId: 'Female_Adult_02', pose: 'sit', clip: 'sit_chair_idle', x: -5.15, y: 0.02, z: -0.52, rotY: 0.8 }
      );
    } else if (idx === 8) {
      // F9: PENTHOUSE MASTER RESIDENCE
      populateLuxuryFlat(grp, mats, reg, lib, 8, humanPlacements, false, true);
    } else if (idx === 9) {
      // F10: ROOFTOP SKY DECK, INFINITY POOL & GLOWING TOWER CROWN
      [
        [-6.6, -3.6],
        [-6.6, 3.6],
        [-0.4, -3.6],
        [-0.4, 3.6],
      ].forEach(([px, pz]) => {
        addMesh(grp, reg, new THREE.BoxGeometry(0.28, 3.4, 0.28), mats.brushedBronze, px, 1.7, pz);
      });
      addMesh(grp, reg, new THREE.BoxGeometry(6.5, 0.18, 0.24), mats.brushedBronze, -3.5, 3.4, -3.6);
      addMesh(grp, reg, new THREE.BoxGeometry(6.5, 0.18, 0.24), mats.brushedBronze, -3.5, 3.4, 3.6);
      for (let lx = -6.3; lx <= -0.5; lx += 0.65) {
        addMesh(grp, reg, new THREE.BoxGeometry(0.11, 0.18, 7.6), mats.walnutWood, lx, 3.42, 0);
      }

      // Sculpted Architectural Tower Crown Frame (+4.4m above deck) with restrained architectural trim lighting
      addMesh(grp, reg, new THREE.BoxGeometry(16.6, 0.26, 12.8), mats.brushedBronze, 0, 4.4, 0.9, false, false);
      addMesh(grp, reg, new THREE.BoxGeometry(16.65, 0.06, 12.85), mats.warmGlow, 0, 4.55, 0.9, false, false);

      addMesh(grp, reg, new THREE.BoxGeometry(4.4, 0.016, 3.8), mats.officeRug, -3.5, 0.036, 0.0);
      placeAsset(lib, 'armchair', grp, -5.0, 0.04, -0.6, 1.1, 1.05);
      placeAsset(lib, 'armchair', grp, -2.0, 0.04, -0.4, -1.2, 1.05);
      placeAsset(lib, 'coffeeTable', grp, -3.5, 0.04, 0.2, 0, 1.05);
      placeAsset(lib, 'pottedPlant', grp, -6.5, 0.02, 4.6, 0, 1.4);

      addMesh(grp, reg, new THREE.BoxGeometry(6.2, 0.28, 4.6), mats.graniteCladding, 3.8, 0.14, 0.0);
      addMesh(grp, reg, new THREE.BoxGeometry(5.6, 0.24, 4.0), mats.water, 3.8, 0.18, 0.0, false, true);
      addMesh(grp, reg, new THREE.BoxGeometry(5.7, 0.04, 4.1), mats.warmGlow, 3.8, 0.12, 0.0, false, false);

      [2.6, 4.8].forEach((lx) => {
        addMesh(grp, reg, new THREE.BoxGeometry(0.85, 0.26, 2.05), mats.walnutWood, lx, 0.15, 3.8);
        addMesh(grp, reg, new THREE.BoxGeometry(0.78, 0.1, 1.95), mats.softBeigeFabric, lx, 0.32, 3.8);
      });

      addMesh(grp, reg, new THREE.BoxGeometry(16.2, 1.15, 0.06), mats.curtainGlass, 0, 0.58, 6.95, false, false);
      addMesh(grp, reg, new THREE.BoxGeometry(16.3, 0.07, 0.12), mats.brushedBronze, 0, 1.16, 6.95);

      humanPlacements.push(
        {
          floorIndex: 9,
          gender: 'woman',
          avatarId: 'Female_Adult_02',
          pose: 'walk',
          clip: 'stroll',
          x: -5.4,
          y: 0.02,
          z: 5.5,
          path: [
            [-5.4, 5.5],
            [5.6, 5.5],
            [5.6, 3.9],
            [-5.4, 3.9],
          ],
          speed: 0.9,
        },
        { floorIndex: 9, gender: 'man', avatarId: 'Business_Male_02', pose: 'stand', clip: 'idle_look_around', x: -3.4, y: 0.02, z: -1.6, rotY: 0.25 },
        { floorIndex: 9, gender: 'woman', avatarId: 'Business_Female_01', pose: 'sit', clip: 'sit_chair_idle', x: -4.95, y: 0.02, z: -0.55, rotY: 1.1 }
      );
    }

    floorGroups.push(grp);
  }

  // Building B2: Real Contemporary Courtyard Villa at (26, 0, 2) with liftable upper roof & lap pool
  const villaGroup = new THREE.Group();
  villaGroup.position.set(26, 0, 2);
  addMesh(villaGroup, reg, new THREE.BoxGeometry(16.2, 0.42, 13.8), mats.graniteCladding, 0, 0.21, 0);
  addMesh(villaGroup, reg, new THREE.BoxGeometry(15.8, 0.05, 13.4), mats.travertine, 0, 0.43, 0, false, true);
  // Villa lap pool & teak sun deck
  addMesh(villaGroup, reg, new THREE.BoxGeometry(5.6, 0.32, 3.8), mats.graniteCladding, 3.8, 0.56, 3.4);
  addMesh(villaGroup, reg, new THREE.BoxGeometry(5.1, 0.14, 3.3), mats.water, 3.8, 0.68, 3.4, false, true);
  addMesh(villaGroup, reg, new THREE.BoxGeometry(5.4, 0.06, 3.6), mats.teakDeck, -3.4, 0.47, 3.6);
  // Ground floor walls & panoramic living glazing
  addMesh(villaGroup, reg, new THREE.BoxGeometry(14.8, 3.7, 0.28), mats.plasterWall, 0, 2.3, -5.2);
  addMesh(villaGroup, reg, new THREE.BoxGeometry(0.28, 3.7, 7.6), mats.walnutWood, -7.25, 2.3, -1.5);
  addMesh(villaGroup, reg, new THREE.BoxGeometry(0.28, 3.7, 7.6), mats.travertine, 7.25, 2.3, -1.5);
  addMesh(villaGroup, reg, new THREE.BoxGeometry(14.2, 3.55, 0.07), mats.curtainGlass, 0, 2.25, 2.1, false, false);
  [-5.2, -1.8, 1.8, 5.2].forEach((vx) => {
    addMesh(villaGroup, reg, new THREE.BoxGeometry(0.11, 3.65, 0.11), mats.brushedBronze, vx, 2.25, 2.1);
  });
  // Villa furnished interior suite (GLTF assets + bespoke sofa & island)
  const vSofa = buildSectionalSofa(mats, reg);
  vSofa.position.set(-3.2, 0.46, -1.2);
  villaGroup.add(vSofa);
  placeAsset(lib, 'coffeeTable', villaGroup, -3.2, 0.46, 0.4, 0, 1.0);
  placeAsset(lib, 'armchair', villaGroup, -5.1, 0.46, 0.1, 0.9, 1.0);
  placeAsset(lib, 'cabinet', villaGroup, -3.2, 0.46, -4.6, 0, 1.05);
  placeAsset(lib, 'pottedPlant', villaGroup, 5.8, 0.46, -4.2, 0, 1.45);
  const vKitchen = buildModularKitchen(mats, reg);
  vKitchen.position.set(3.2, 0.46, -2.4);
  villaGroup.add(vKitchen);
  const vBed = buildMasterBed(mats, reg);
  vBed.position.set(3.8, 0.46, -0.2);
  villaGroup.add(vBed);

  const villaHighlight = addMesh(villaGroup, reg, new THREE.BoxGeometry(16.5, 0.14, 14.1), mats.floorHighlightRing, 0, 0.42, 0, false, false);
  villaHighlight.visible = false;

  // Liftable Villa Cantilevered Roof + Timber Pergola Canopy (animates upward in Cutaway / Exploded!)
  const villaRoofGroup = new THREE.Group();
  villaGroup.add(villaRoofGroup);
  addMesh(villaRoofGroup, reg, new THREE.BoxGeometry(16.0, 0.36, 9.6), mats.travertine, 0, 4.32, -1.0);
  addMesh(villaRoofGroup, reg, new THREE.BoxGeometry(16.08, 0.08, 9.68), mats.brushedBronze, 0, 4.18, -1.0, false, false);
  for (let rx = -6.2; rx <= -0.6; rx += 0.72) {
    addMesh(villaRoofGroup, reg, new THREE.BoxGeometry(0.12, 0.22, 4.2), mats.walnutWood, rx, 4.26, 4.0);
  }
  [-4.4, 0, 4.4].forEach((lx) => {
    addMesh(villaRoofGroup, reg, new THREE.CylinderGeometry(0.14, 0.14, 0.04, 12), mats.warmGlow, lx, 4.1, -1.2, false, false);
  });

  // Building B3: Real 4-Story Commercial Atrium HQ at (-26, 0, 2) with separable floor slabs
  const commercialFloorGroups: THREE.Group[] = [];
  const commercialCeilings: THREE.Group[] = [];
  const commercialHighlights: THREE.Mesh[] = [];
  for (let ci = 0; ci < 4; ci++) {
    const cGrp = new THREE.Group();
    cGrp.position.set(-26, ci * FLOOR_HEIGHT, 2);
    const cCeil = new THREE.Group();
    cGrp.add(cCeil);
    const cw = 15.2 - ci * 0.65;
    const cd = 12.2 - ci * 0.45;
    addMesh(cGrp, reg, new THREE.BoxGeometry(cw, 0.34, cd), mats.graniteCladding, 0, -0.17, 0);
    addMesh(cGrp, reg, new THREE.BoxGeometry(cw + 0.08, 0.07, cd + 0.08), mats.brushedBronze, 0, -0.02, 0, false, false);
    addMesh(cGrp, reg, new THREE.BoxGeometry(cw - 0.3, 0.04, cd - 0.3), ci === 0 ? mats.marbleFloor : mats.parquetFloor, 0, 0.01, 0, false, true);
    const cRing = addMesh(cGrp, reg, new THREE.BoxGeometry(cw + 0.26, 0.12, cd + 0.26), mats.floorHighlightRing, 0, -0.04, 0, false, false);
    cRing.visible = false;
    commercialHighlights.push(cRing);

    if (ci < 3) {
      addMesh(cGrp, reg, new THREE.BoxGeometry(cw - 0.2, 3.62, 0.22), mats.plasterWall, 0, 1.82, -cd * 0.46);
      addMesh(cGrp, reg, new THREE.BoxGeometry(cw - 0.2, 3.55, 0.06), mats.curtainGlass, 0, 1.8, cd * 0.46, false, false);
      addMesh(cGrp, reg, new THREE.BoxGeometry(0.06, 3.55, cd - 0.4), mats.curtainGlass, -cw * 0.48, 1.8, 0, false, false);
      addMesh(cGrp, reg, new THREE.BoxGeometry(0.06, 3.55, cd - 0.4), mats.curtainGlass, cw * 0.48, 1.8, 0, false, false);
      addMesh(cCeil, reg, new THREE.BoxGeometry(cw - 0.1, 0.1, cd - 0.1), mats.ceilingPlaster, 0, 3.66, 0, false, true);
    }

    if (ci === 0) {
      addMesh(cGrp, reg, new THREE.BoxGeometry(4.2, 1.05, 0.9), mats.travertine, -2.5, 0.52, 0.2);
      placeAsset(lib, 'loungeChair', cGrp, 3.2, 0.02, 0.4, -1.2, 1.0);
      placeAsset(lib, 'pottedPlant', cGrp, 5.2, 0.02, -3.4, 0, 1.35);
    } else if (ci === 1 || ci === 2) {
      const cDeskA = buildOfficeDesk(mats, reg);
      cDeskA.position.set(-2.6, 0.02, -0.8);
      cGrp.add(cDeskA);
      const cDeskB = buildOfficeDesk(mats, reg);
      cDeskB.position.set(2.6, 0.02, -0.8);
      cGrp.add(cDeskB);
      addMesh(cGrp, reg, new THREE.BoxGeometry(3.4, 0.06, 1.25), mats.walnutWood, 0, 0.76, 1.8);
      placeAsset(lib, 'diningChair', cGrp, -0.9, 0.02, 2.5, Math.PI, 1.0);
      placeAsset(lib, 'diningChair', cGrp, 0.9, 0.02, 2.5, Math.PI, 1.0);
      placeAsset(lib, 'ceilingLamp', cGrp, 0, 2.48, 1.8, 0, 1.0);
    } else {
      addMesh(cGrp, reg, new THREE.BoxGeometry(cw - 0.4, 1.1, 0.06), mats.curtainGlass, 0, 0.55, cd * 0.46, false, false);
      addMesh(cGrp, reg, new THREE.BoxGeometry(cw - 0.3, 0.07, 0.12), mats.brushedBronze, 0, 1.12, cd * 0.46);
      placeAsset(lib, 'armchair', cGrp, -2.2, 0.02, 0.4, 0.7, 1.0);
      placeAsset(lib, 'armchair', cGrp, 2.2, 0.02, 0.4, -0.7, 1.0);
      placeAsset(lib, 'coffeeTable', cGrp, 0, 0.02, 0.6, 0, 1.0);
    }

    commercialFloorGroups.push(cGrp);
    commercialCeilings.push(cCeil);
  }

  return {
    floorGroups,
    floorCeilings,
    floorHighlights,
    villaGroup,
    villaRoofGroup,
    villaHighlight,
    commercialFloorGroups,
    commercialCeilings,
    commercialHighlights,
  };
}

export function clampInsidePosition(
  floor: number,
  x: number,
  z: number,
  building: 'tower' | 'villa' | 'commercial' = 'tower'
): [number, number] {
  if (building === 'villa') {
    return [THREE.MathUtils.clamp(x, 20.0, 32.0), THREE.MathUtils.clamp(z, -2.5, 7.6)];
  }
  if (building === 'commercial') {
    return [THREE.MathUtils.clamp(x, -32.2, -19.8), THREE.MathUtils.clamp(z, -3.2, 7.2)];
  }
  const maxX = floor <= 1 ? 8.1 : 7.1;
  const maxZ = floor === 0 ? 16.5 : 6.35;
  let cx = THREE.MathUtils.clamp(x, -maxX, maxX);
  let cz = THREE.MathUtils.clamp(z, -4.65, maxZ);

  if (cx > -1.85 && cx < 1.85 && cz < -2.65) {
    const dFront = Math.abs(cz - -2.65);
    const dLeft = Math.abs(cx - -1.85);
    const dRight = Math.abs(1.85 - cx);
    if (dFront <= dLeft && dFront <= dRight) {
      cz = -2.65;
    } else if (dLeft < dRight) {
      cx = -1.85;
    } else {
      cx = 1.85;
    }
  }

  if (floor < TOTAL_FLOORS - 1 && Math.abs(cz - 4.5) < 0.3 && Math.abs(cx) > 1.15) {
    cz = cz < 4.5 ? 4.18 : 4.82;
  }

  return [cx, cz];
}
