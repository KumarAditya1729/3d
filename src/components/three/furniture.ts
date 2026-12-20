import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { ArchitecturalMaterials, ResourceRegistry } from './materials';

export type FurnitureKey =
  | 'armchair'
  | 'loungeChair'
  | 'coffeeTable'
  | 'cabinet'
  | 'diningChair'
  | 'pottedPlant'
  | 'pictureFrame'
  | 'vase'
  | 'ceilingLamp';

const MODEL_PATHS: Record<FurnitureKey, string> = {
  armchair: '/models/furniture/modern_arm_chair_01/modern_arm_chair_01_1k.gltf',
  loungeChair: '/models/furniture/mid_century_lounge_chair/mid_century_lounge_chair_1k.gltf',
  coffeeTable: '/models/furniture/modern_coffee_table_01/modern_coffee_table_01_1k.gltf',
  cabinet: '/models/furniture/modern_wooden_cabinet/modern_wooden_cabinet_1k.gltf',
  diningChair: '/models/furniture/dining_chair_02/dining_chair_02_1k.gltf',
  pottedPlant: '/models/furniture/potted_plant_02/potted_plant_02_1k.gltf',
  pictureFrame: '/models/furniture/hanging_picture_frame_01/hanging_picture_frame_01_1k.gltf',
  vase: '/models/furniture/ceramic_vase_01/ceramic_vase_01_1k.gltf',
  ceilingLamp: '/models/furniture/modern_ceiling_lamp_01/modern_ceiling_lamp_01_1k.gltf',
};

export type FurnitureAssetLibrary = Partial<Record<FurnitureKey, THREE.Object3D>>;

export async function loadFurnitureAssets(maxAnisotropy = 8): Promise<FurnitureAssetLibrary> {
  const loader = new GLTFLoader();
  const entries = Object.entries(MODEL_PATHS) as Array<[FurnitureKey, string]>;
  const library: FurnitureAssetLibrary = {};
  const aniso = Math.max(1, Math.min(8, maxAnisotropy));

  await Promise.all(
    entries.map(async ([key, url]) => {
      try {
        const gltf = await loader.loadAsync(url);
        const scene = gltf.scene;
        scene.updateMatrixWorld(true);
        const box = new THREE.Box3().setFromObject(scene);
        // Shift base cleanly onto y = 0 unless it's a wall/ceiling fixture
        if (key !== 'pictureFrame' && key !== 'ceilingLamp') {
          scene.position.y -= box.min.y;
        }
        scene.traverse((obj) => {
          const mesh = obj as THREE.Mesh;
          if (mesh.isMesh) {
            mesh.castShadow = true;
            mesh.receiveShadow = true;
            const list = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
            list.forEach((m) => {
              if (m instanceof THREE.MeshStandardMaterial) {
                if (m.map) m.map.anisotropy = aniso;
                if (m.normalMap) m.normalMap.anisotropy = aniso;
                if (m.roughnessMap) m.roughnessMap.anisotropy = aniso;
                if (key === 'vase') {
                  // Refined warm stoneware satin ceramic glaze instead of blown-out flat white
                  m.color.setHex(0xc8beb2);
                  m.roughness = 0.36;
                  m.metalness = 0.04;
                  m.envMapIntensity = 0.65;
                } else {
                  m.envMapIntensity = 0.72;
                }
              }
            });
          }
        });
        library[key] = scene;
      } catch {
        // Ignore individual asset failure; scene retains architectural built-ins
      }
    })
  );

  return library;
}

export function placeAsset(
  lib: FurnitureAssetLibrary,
  key: FurnitureKey,
  parent: THREE.Object3D,
  x: number,
  y: number,
  z: number,
  rotY = 0,
  scale = 1
): THREE.Object3D | null {
  const template = lib[key];
  if (!template) return null;
  const clone = template.clone(true);
  clone.position.set(x, y, z);
  clone.rotation.y = rotY;
  clone.scale.setScalar(scale);
  parent.add(clone);
  return clone;
}

function addBox(
  parent: THREE.Object3D,
  reg: ResourceRegistry,
  w: number,
  h: number,
  d: number,
  mat: THREE.Material,
  x: number,
  y: number,
  z: number,
  castShadow = true,
  receiveShadow = true
): THREE.Mesh {
  const m = new THREE.Mesh(reg.trackGeometry(new THREE.BoxGeometry(w, h, d)), mat);
  m.position.set(x, y, z);
  m.castShadow = castShadow;
  m.receiveShadow = receiveShadow;
  parent.add(m);
  return m;
}

/**
 * Multi-cushion luxury L-shaped sectional sofa with tapered bronze legs, rounded bolster rolls & walnut plinth
 */
export function buildSectionalSofa(
  mats: ArchitecturalMaterials,
  reg: ResourceRegistry
): THREE.Group {
  const g = new THREE.Group();

  // Walnut floating plinth & tapered brushed-bronze legs meeting floor cleanly at y = 0
  addBox(g, reg, 3.6, 0.065, 0.96, mats.walnutWood, 0, 0.145, 0);
  addBox(g, reg, 0.98, 0.065, 1.45, mats.walnutWood, -1.31, 0.145, 1.18);
  const legGeo = reg.trackGeometry(new THREE.CylinderGeometry(0.018, 0.013, 0.12, 10));
  [
    [-1.72, -0.38], [1.72, -0.38], [-1.72, 1.82], [-0.9, 1.82], [1.72, 0.4], [-0.45, 0.4],
  ].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(legGeo, mats.brushedBronze);
    leg.position.set(lx, 0.06, lz);
    leg.castShadow = true;
    g.add(leg);
  });

  // Rounded front knee bolster roll across sofa seating
  const seatRollGeo = reg.trackGeometry(new THREE.CylinderGeometry(0.08, 0.08, 1.07, 14));
  // Seat cushions (3 main + chaise extension)
  [-1.12, 0, 1.12].forEach((sx) => {
    addBox(g, reg, 1.07, 0.2, 0.84, mats.softBeigeFabric, sx, 0.295, -0.02);
    const roll = new THREE.Mesh(seatRollGeo, mats.softBeigeFabric);
    roll.rotation.z = Math.PI / 2;
    roll.position.set(sx, 0.315, 0.4);
    roll.castShadow = true;
    roll.receiveShadow = true;
    g.add(roll);
    // Backrest & angled back cushion
    addBox(g, reg, 1.12, 0.56, 0.2, mats.softBeigeFabric, sx, 0.56, -0.38);
    const pillow = addBox(g, reg, 0.98, 0.38, 0.16, mats.softBeigeFabric, sx, 0.56, -0.2);
    pillow.rotation.x = -0.18;
  });

  // Chaise cushion & rounded front edge
  addBox(g, reg, 0.98, 0.2, 1.32, mats.softBeigeFabric, -1.31, 0.295, 1.16);
  const chaiseRoll = new THREE.Mesh(
    reg.trackGeometry(new THREE.CylinderGeometry(0.08, 0.08, 0.97, 14)),
    mats.softBeigeFabric
  );
  chaiseRoll.rotation.z = Math.PI / 2;
  chaiseRoll.position.set(-1.31, 0.315, 1.82);
  g.add(chaiseRoll);
  addBox(g, reg, 0.2, 0.5, 2.34, mats.softBeigeFabric, -1.78, 0.43, 0.68);
  addBox(g, reg, 0.2, 0.5, 0.96, mats.softBeigeFabric, 1.78, 0.43, 0);

  // Soft cylindrical bolster armrests
  const armBolsterGeo = reg.trackGeometry(new THREE.CylinderGeometry(0.085, 0.085, 0.56, 12));
  const abL = new THREE.Mesh(armBolsterGeo, mats.camelLeather);
  abL.rotation.x = Math.PI / 2;
  abL.position.set(-1.58, 0.46, 0.02);
  const abR = new THREE.Mesh(armBolsterGeo, mats.camelLeather);
  abR.rotation.x = Math.PI / 2;
  abR.position.set(1.58, 0.46, 0.02);
  g.add(abL, abR);

  // Accent warm camel leather throw pillows
  const p1 = addBox(g, reg, 0.42, 0.36, 0.14, mats.camelLeather, -1.32, 0.56, -0.12);
  p1.rotation.set(-0.22, 0.38, 0.08);
  const p2 = addBox(g, reg, 0.42, 0.36, 0.14, mats.camelLeather, 1.38, 0.56, -0.1);
  p2.rotation.set(-0.22, -0.4, -0.08);

  return g;
}

/**
 * Full residential modular kitchen (waterfall marble island + pendant lights + stools + curved faucet + built-in oven)
 */
export function buildModularKitchen(
  mats: ArchitecturalMaterials,
  reg: ResourceRegistry
): THREE.Group {
  const g = new THREE.Group();

  // Waterfall Marble Island with recessed bronze toe-kick
  addBox(g, reg, 3.06, 0.1, 0.96, mats.brushedBronze, 0, 0.05, 0.85);
  addBox(g, reg, 3.1, 0.82, 1.05, mats.walnutWood, 0, 0.5, 0.85);
  addBox(g, reg, 3.18, 0.07, 1.12, mats.darkMarble, 0, 0.93, 0.85);
  addBox(g, reg, 0.07, 0.93, 1.12, mats.darkMarble, -1.55, 0.465, 0.85);
  addBox(g, reg, 0.07, 0.93, 1.12, mats.darkMarble, 1.55, 0.465, 0.85);

  // Subtle recessed cabinet door vertical joints & brushed-bronze bar pulls on island
  [-0.78, 0, 0.78].forEach((jx) => {
    addBox(g, reg, 0.015, 0.76, 0.015, mats.darkSteel, jx, 0.5, 1.38, false, false);
    addBox(g, reg, 0.24, 0.018, 0.025, mats.brushedBronze, jx + 0.25, 0.82, 1.39, false, false);
  });

  // Sculpted brass linear pendants suspended above the island
  [-0.75, 0.75].forEach((px) => {
    addBox(g, reg, 0.012, 1.15, 0.012, mats.darkSteel, px, 2.86, 0.85, false, false);
    const shade = new THREE.Mesh(
      reg.trackGeometry(new THREE.CylinderGeometry(0.11, 0.14, 0.2, 16)),
      mats.brushedBronze
    );
    shade.position.set(px, 2.26, 0.85);
    const bulb = new THREE.Mesh(
      reg.trackGeometry(new THREE.CylinderGeometry(0.1, 0.1, 0.015, 14)),
      mats.warmGlow
    );
    bulb.position.set(px, 2.16, 0.85);
    g.add(shade, bulb);
  });

  // 3 Minimalist Brass & Leather Barstools at island
  [-0.95, 0, 0.95].forEach((bx) => {
    const legGeo = reg.trackGeometry(new THREE.CylinderGeometry(0.018, 0.018, 0.66, 10));
    [
      [-0.16, -0.16],
      [0.16, -0.16],
      [-0.16, 0.16],
      [0.16, 0.16],
    ].forEach(([lx, lz]) => {
      const leg = new THREE.Mesh(legGeo, mats.darkSteel);
      leg.position.set(bx + lx, 0.33, 1.6 + lz);
      leg.castShadow = true;
      g.add(leg);
    });
    // Footrest bronze crossbar
    addBox(g, reg, 0.34, 0.016, 0.016, mats.brushedBronze, bx, 0.22, 1.44, false, false);
    addBox(g, reg, 0.4, 0.07, 0.38, mats.camelLeather, bx, 0.68, 1.6);
    addBox(g, reg, 0.4, 0.2, 0.06, mats.camelLeather, bx, 0.81, 1.77);
  });

  // Undermount Brushed Stainless Sink & Curved TubeGeometry Gooseneck Faucet
  addBox(g, reg, 0.68, 0.03, 0.44, mats.stainlessSteel, 0.72, 0.972, 0.82);
  addBox(g, reg, 0.6, 0.016, 0.36, mats.darkSteel, 0.72, 0.986, 0.82, false, false);
  const faucetCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.72, 0.97, 0.62),
    new THREE.Vector3(0.72, 1.24, 0.62),
    new THREE.Vector3(0.72, 1.32, 0.72),
    new THREE.Vector3(0.72, 1.22, 0.82),
  ]);
  const faucet = new THREE.Mesh(
    reg.trackGeometry(new THREE.TubeGeometry(faucetCurve, 18, 0.013, 10, false)),
    mats.chrome
  );
  faucet.castShadow = true;
  g.add(faucet);

  // Rear Kitchen Wall Cabinetry + Built-in French-Door Fridge + Oven + Cooktop + Range Hood
  addBox(g, reg, 3.4, 0.92, 0.68, mats.walnutWood, 0, 0.46, -1.05);
  addBox(g, reg, 3.44, 0.055, 0.74, mats.darkMarble, 0, 0.945, -1.05);
  // Veined Marble Backsplash (set clearly forward from rear wall to prevent z-fighting)
  addBox(g, reg, 3.4, 1.32, 0.06, mats.travertine, 0, 1.63, -1.36);
  // Upper walnut cabinetry + concealed under-cabinet warm LED strip
  addBox(g, reg, 3.4, 0.85, 0.42, mats.walnutWood, 0, 2.58, -1.16);
  addBox(g, reg, 3.3, 0.02, 0.035, mats.warmGlow, 0, 2.13, -1.0, false, false);
  // Built-in black tempered glass + stainless oven fascia beneath cooktop
  addBox(g, reg, 0.64, 0.56, 0.04, mats.darkSteel, 0, 0.54, -0.7, false, false);
  addBox(g, reg, 0.56, 0.03, 0.03, mats.stainlessSteel, 0, 0.75, -0.66, false, false);
  // Realistic Satin Brushed Stainless French-Door Refrigerator Alcove (-2.2, -1.04)
  // Outer matte charcoal trim housing
  addBox(g, reg, 1.02, 2.96, 0.72, mats.darkSteel, -2.2, 1.48, -1.08);
  // Twin vertical satin stainless fridge doors (upper fresh-food compartment)
  addBox(g, reg, 0.455, 1.72, 0.08, mats.stainlessSteel, -2.44, 1.98, -0.69);
  addBox(g, reg, 0.455, 1.72, 0.08, mats.stainlessSteel, -1.96, 1.98, -0.69);
  // Bottom pull-out freezer drawer fascia
  addBox(g, reg, 0.935, 0.88, 0.08, mats.stainlessSteel, -2.2, 0.62, -0.69);
  // Left-door water/ice dispenser alcove & slate display bezel
  addBox(g, reg, 0.22, 0.36, 0.03, mats.darkSteel, -2.44, 1.98, -0.64, false, false);
  // Sculpted brushed-steel cylinder pulls (upper twin + lower horizontal freezer handle)
  addBox(g, reg, 0.024, 0.88, 0.032, mats.chrome, -2.26, 1.96, -0.62, false, false);
  addBox(g, reg, 0.024, 0.88, 0.032, mats.chrome, -2.14, 1.96, -0.62, false, false);
  addBox(g, reg, 0.62, 0.024, 0.032, mats.chrome, -2.2, 0.94, -0.62, false, false);

  // Induction Cooktop & Chimney Range Hood
  addBox(g, reg, 0.85, 0.024, 0.52, mats.darkSteel, 0, 0.985, -1.03);
  addBox(g, reg, 0.92, 0.12, 0.56, mats.stainlessSteel, 0, 1.99, -1.06);
  addBox(g, reg, 0.34, 0.88, 0.34, mats.stainlessSteel, 0, 2.49, -1.15);

  return g;
}

/**
 * Luxury master bed with upholstered frame, tapered legs, bolster rolls, duvet fold, 4 pillows & nightstands
 */
export function buildMasterBed(
  mats: ArchitecturalMaterials,
  reg: ResourceRegistry
): THREE.Group {
  const g = new THREE.Group();

  // Backlit fluted headboard wall with warm brass top cap
  addBox(g, reg, 3.3, 1.5, 0.1, mats.walnutWood, 0, 0.75, -1.38);
  addBox(g, reg, 3.34, 0.04, 0.12, mats.brushedBronze, 0, 1.51, -1.38, false, false);
  addBox(g, reg, 3.2, 0.035, 0.03, mats.warmGlow, 0, 1.53, -1.33, false, false);

  // Upholstered bed platform + tapered walnut feet
  addBox(g, reg, 2.25, 0.24, 2.35, mats.charcoalFabric, 0, 0.2, -0.15);
  [
    [-1.02, -1.2], [1.02, -1.2], [-1.02, 0.9], [1.02, 0.9],
  ].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(
      reg.trackGeometry(new THREE.CylinderGeometry(0.03, 0.02, 0.09, 10)),
      mats.walnutWood
    );
    leg.position.set(lx, 0.045, lz);
    g.add(leg);
  });
  addBox(g, reg, 2.05, 0.24, 2.15, mats.softBeigeFabric, 0, 0.44, -0.15);
  // Folded duvet & camel throw blanket
  addBox(g, reg, 2.12, 0.1, 1.42, mats.softBeigeFabric, 0, 0.56, 0.22);
  addBox(g, reg, 2.14, 0.06, 0.52, mats.camelLeather, 0, 0.59, 0.62);

  // 4 layered pillows + rounded bolster roll
  [-0.5, 0.5].forEach((px) => {
    const backP = addBox(g, reg, 0.76, 0.36, 0.16, mats.softBeigeFabric, px, 0.68, -1.05);
    backP.rotation.x = -0.26;
    const frontP = addBox(g, reg, 0.58, 0.28, 0.14, mats.camelLeather, px, 0.63, -0.88);
    frontP.rotation.x = -0.45;
  });
  const bolster = new THREE.Mesh(
    reg.trackGeometry(new THREE.CylinderGeometry(0.065, 0.065, 1.4, 14)),
    mats.camelLeather
  );
  bolster.rotation.z = Math.PI / 2;
  bolster.position.set(0, 0.61, -0.68);
  bolster.castShadow = true;
  g.add(bolster);

  // Floating nightstands + linen-shaded ceramic bedside lamps
  [-1.42, 1.42].forEach((nx) => {
    addBox(g, reg, 0.54, 0.24, 0.44, mats.walnutWood, nx, 0.38, -1.08);
    addBox(g, reg, 0.18, 0.015, 0.02, mats.brushedBronze, nx, 0.4, -0.85, false, false);
    const base = new THREE.Mesh(
      reg.trackGeometry(new THREE.CylinderGeometry(0.065, 0.09, 0.2, 16)),
      mats.travertine
    );
    base.position.set(nx, 0.6, -1.08);
    const shade = new THREE.Mesh(
      reg.trackGeometry(new THREE.CylinderGeometry(0.115, 0.15, 0.22, 18)),
      mats.linenCurtain
    );
    shade.position.set(nx, 0.79, -1.08);
    g.add(base, shade);
  });

  return g;
}

/**
 * Architectural workstation desk with dual monitors, keyboard, mouse, & task lamp
 */
export function buildOfficeDesk(
  mats: ArchitecturalMaterials,
  reg: ResourceRegistry
): THREE.Group {
  const g = new THREE.Group();

  // Desktop slab + steel A-frame legs
  addBox(g, reg, 1.9, 0.05, 0.85, mats.walnutWood, 0, 0.74, 0);
  [
    [-0.86, -0.35],
    [0.86, -0.35],
    [-0.86, 0.35],
    [0.86, 0.35],
  ].forEach(([lx, lz]) => {
    addBox(g, reg, 0.045, 0.72, 0.045, mats.darkSteel, lx, 0.36, lz);
  });

  // Dual Widescreen Monitors with glowing architectural screens
  [-0.36, 0.36].forEach((mx, idx) => {
    addBox(g, reg, 0.05, 0.16, 0.05, mats.darkSteel, mx, 0.84, -0.22);
    const screen = addBox(g, reg, 0.64, 0.36, 0.025, mats.darkSteel, mx, 1.04, -0.2);
    screen.rotation.y = idx === 0 ? 0.14 : -0.14;
    const display = addBox(
      g,
      reg,
      0.6,
      0.32,
      0.01,
      mats.createDisplayMaterial(
        idx === 0 ? '/images/hero-tower.jpg' : '/images/interior-living.jpg',
        0.45
      ),
      mx,
      1.04,
      -0.185
    );
    display.rotation.y = idx === 0 ? 0.14 : -0.14;
  });

  // Keyboard + Desk Pad + Warm Architect Task Lamp
  addBox(g, reg, 0.7, 0.01, 0.28, mats.charcoalFabric, 0, 0.77, 0.14);
  addBox(g, reg, 0.38, 0.018, 0.13, mats.darkSteel, -0.04, 0.78, 0.13);
  addBox(g, reg, 0.08, 0.018, 0.12, mats.darkSteel, 0.25, 0.78, 0.14);

  // Task lamp
  const lampPost = new THREE.Mesh(
    reg.trackGeometry(new THREE.CylinderGeometry(0.015, 0.015, 0.42, 8)),
    mats.brushedBronze
  );
  lampPost.position.set(0.75, 0.96, -0.2);
  addBox(g, reg, 0.24, 0.03, 0.06, mats.warmGlow, 0.66, 1.16, -0.18);
  g.add(lampPost);

  return g;
}

/**
 * Architectural illuminated multi-tier scale model on stone display plinth (L2 VR Studio)
 */
export function buildScaleTowerModel(
  mats: ArchitecturalMaterials,
  reg: ResourceRegistry
): THREE.Group {
  const g = new THREE.Group();
  // Pedestal table
  addBox(g, reg, 3.6, 0.88, 2.2, mats.darkSteel, 0, 0.44, 0);
  addBox(g, reg, 3.75, 0.08, 2.35, mats.travertine, 0, 0.92, 0);
  // Site base
  addBox(g, reg, 2.8, 0.08, 1.75, mats.concreteStudioFloor, 0, 1.0, 0);

  // Multi-tier realistic marble & smoked-glass architectural tower maquette
  for (let i = 0; i < 6; i++) {
    const w = i < 2 ? 1.4 : 0.95;
    const d = i < 2 ? 1.1 : 0.78;
    const y = 1.14 + i * 0.24;
    addBox(g, reg, w, 0.04, d, mats.travertine, 0, y, 0);
    addBox(g, reg, w * 0.88, 0.19, d * 0.88, mats.facadeA, 0, y + 0.115, 0);
  }
  return g;
}

/**
 * Organic multi-branch architectural tree with varied botanical foliage tiers (replaces faceted blobs)
 */
export function buildArchitecturalTree(
  _mats: ArchitecturalMaterials,
  reg: ResourceRegistry,
  height = 4.2,
  variantSeed = 0
): THREE.Group {
  const g = new THREE.Group();
  const barkMat = reg.trackMaterial(
    new THREE.MeshStandardMaterial({
      color: 0x3f3026,
      roughness: 0.94,
      metalness: 0.01,
    })
  );
  const leafPalette = [0x355437, 0x436341, 0x2c4731].map((hex) =>
    reg.trackMaterial(
      new THREE.MeshStandardMaterial({
        color: hex,
        roughness: 0.84,
        metalness: 0.02,
      })
    )
  );

  // Main gently tapered trunk + 3 diverging upper limbs
  const trunk = new THREE.Mesh(
    reg.trackGeometry(new THREE.CylinderGeometry(0.09, 0.175, height * 0.5, 12)),
    barkMat
  );
  trunk.position.y = height * 0.25;
  trunk.castShadow = true;
  trunk.receiveShadow = true;
  g.add(trunk);

  const limbAngles = [0.2 + variantSeed, 2.25 + variantSeed, 4.35 + variantSeed];
  limbAngles.forEach((ang, i) => {
    const len = height * (0.28 + (i % 2) * 0.06);
    const limb = new THREE.Mesh(
      reg.trackGeometry(new THREE.CylinderGeometry(0.032, 0.068, len, 8)),
      barkMat
    );
    limb.position.set(Math.cos(ang) * 0.28, height * 0.48 + len * 0.28, Math.sin(ang) * 0.28);
    limb.rotation.z = -Math.cos(ang) * 0.48;
    limb.rotation.x = Math.sin(ang) * 0.48;
    limb.castShadow = true;
    g.add(limb);
  });

  // Layered smooth organic canopy clusters (subdivision 2, non-uniform ellipsoid squash + 3 botanical greens)
  const puffs: Array<[number, number, number, number, number]> = [
    [0, height * 0.72, 0, 1.05, 0],
    [-0.68, height * 0.62, 0.42, 0.78, 1],
    [0.72, height * 0.63, -0.34, 0.84, 2],
    [0.24, height * 0.84, 0.34, 0.72, 1],
    [-0.36, height * 0.76, -0.52, 0.68, 2],
    [0.52, height * 0.71, 0.58, 0.64, 0],
    [-0.18, height * 0.58, -0.68, 0.58, 1],
  ];
  puffs.forEach(([px, py, pz, r, mIdx]) => {
    const leaf = new THREE.Mesh(
      reg.trackGeometry(new THREE.SphereGeometry(r, 12, 10)),
      leafPalette[(mIdx + Math.round(variantSeed)) % leafPalette.length]
    );
    const rot = variantSeed * 0.6;
    leaf.position.set(
      px * Math.cos(rot) - pz * Math.sin(rot),
      py,
      px * Math.sin(rot) + pz * Math.cos(rot)
    );
    leaf.scale.set(1.08, 0.64, 0.96);
    leaf.castShadow = true;
    leaf.receiveShadow = true;
    g.add(leaf);
  });

  return g;
}

/**
 * Tailored upright architectural reception guest chair (saddle-espresso leather + sculpted walnut shell + brushed bronze trim).
 * Engineered to match Rocketbox sit_chair_idle pelvis (y=0.59-0.61), spine (z=-0.05..-0.09), and knee drop (z=+0.37).
 */
export function buildReceptionGuestChair(
  mats: ArchitecturalMaterials,
  reg: ResourceRegistry,
  leatherOverride?: THREE.Material
): THREE.Group {
  const g = new THREE.Group();
  const leather = leatherOverride ?? mats.camelLeather;

  // Tailored saddle-leather seat cushion (top y = 0.47m, front edge z = +0.32m)
  addBox(g, reg, 0.56, 0.088, 0.48, leather, 0, 0.426, 0.08);
  // Subtle rounded front knee bolster roll
  const frontRoll = new THREE.Mesh(
    reg.trackGeometry(new THREE.CylinderGeometry(0.044, 0.044, 0.56, 18)),
    leather
  );
  frontRoll.rotation.z = Math.PI / 2;
  frontRoll.position.set(0, 0.426, 0.315);
  frontRoll.castShadow = true;
  frontRoll.receiveShadow = true;
  g.add(frontRoll);

  // Thin brushed-bronze cushion piping / reveal band along underside edge
  addBox(g, reg, 0.568, 0.014, 0.488, mats.brushedBronze, 0, 0.382, 0.08);

  // Sculpted walnut structural seat apron
  addBox(g, reg, 0.58, 0.05, 0.48, mats.walnutWood, 0, 0.352, 0.075);

  // 4 Tapered brushed-bronze legs with dark glide ferrules meeting floor cleanly at y = 0.0
  const legGeo = reg.trackGeometry(new THREE.CylinderGeometry(0.015, 0.021, 0.355, 12));
  const ferruleGeo = reg.trackGeometry(new THREE.CylinderGeometry(0.022, 0.023, 0.024, 12));
  [
    [-0.24, 0.24, -0.06],
    [0.24, 0.24, -0.06],
    [-0.24, -0.12, 0.08],
    [0.24, -0.12, 0.08],
  ].forEach(([lx, lz, rx]) => {
    const leg = new THREE.Mesh(legGeo, mats.brushedBronze);
    leg.position.set(lx, 0.184, lz);
    leg.rotation.x = rx;
    leg.castShadow = true;
    leg.receiveShadow = true;
    g.add(leg);

    const foot = new THREE.Mesh(ferruleGeo, mats.darkSteel);
    foot.position.set(lx, 0.012, lz + rx * -0.18);
    g.add(foot);
  });
  // Side bronze cross-stretchers & subtle H-bar for architectural stability
  [-0.24, 0.24].forEach((sx) => {
    addBox(g, reg, 0.014, 0.014, 0.36, mats.brushedBronze, sx, 0.155, 0.06);
  });
  addBox(g, reg, 0.48, 0.014, 0.014, mats.brushedBronze, 0, 0.155, 0.06);

  // Contoured upright backrest hugging human spine (front face at z = -0.14m, y = 0.48..0.96m)
  const backGroup = new THREE.Group();
  backGroup.position.set(0, 0.47, -0.18);
  backGroup.rotation.x = -0.09;
  g.add(backGroup);

  addBox(backGroup, reg, 0.54, 0.48, 0.072, leather, 0, 0.248, 0.0);
  // Sculpted walnut outer back shell + rounded top crest rail
  addBox(backGroup, reg, 0.57, 0.5, 0.03, mats.walnutWood, 0, 0.252, -0.05);
  const crestRail = new THREE.Mesh(
    reg.trackGeometry(new THREE.CylinderGeometry(0.028, 0.028, 0.57, 16)),
    mats.walnutWood
  );
  crestRail.rotation.z = Math.PI / 2;
  crestRail.position.set(0, 0.502, -0.032);
  crestRail.castShadow = true;
  crestRail.receiveShadow = true;
  backGroup.add(crestRail);

  // Subtle lumbar bolster hugging Bip01 Spine (z = -0.05..-0.09 + torso thickness)
  addBox(backGroup, reg, 0.48, 0.125, 0.034, leather, 0, 0.132, 0.038);

  // Tapered walnut, bronze & leather armrests (y = 0.65m)
  [-0.29, 0.29].forEach((ax) => {
    addBox(g, reg, 0.028, 0.28, 0.028, mats.walnutWood, ax, 0.505, 0.18);
    addBox(g, reg, 0.028, 0.28, 0.028, mats.walnutWood, ax, 0.505, -0.13);
    addBox(g, reg, 0.05, 0.03, 0.39, mats.walnutWood, ax, 0.655, 0.025);
    addBox(g, reg, 0.044, 0.015, 0.24, leather, ax, 0.677, 0.04);
  });

  return g;
}
