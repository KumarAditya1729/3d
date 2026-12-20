import * as THREE from 'three';
import { ArchitecturalMaterials, ResourceRegistry } from '../materials';
import { buildLivingRoomArchitecture } from './LivingRoomArchitecture';
import { buildLivingRoomDecor } from './LivingRoomDecor';
import { buildLivingRoomDiningArea } from './LivingRoomDiningArea';
import { buildLivingRoomFurniture } from './LivingRoomFurniture';
import { buildLivingRoomLighting } from './LivingRoomLighting';
import { buildLivingRoomTVWall, createVeinedMarbleTex } from './LivingRoomTVWall';
import { buildLivingRoomWindows } from './LivingRoomWindows';

export interface LivingSuiteBuildResult {
  group: THREE.Group;
  chandelierGroup: THREE.Group;
  chandelierLight: THREE.PointLight;
  chandelierGlowMats: THREE.MeshStandardMaterial[];
  fanGroup: THREE.Group;
  tvScreenMat: THREE.MeshStandardMaterial;
  louvers: THREE.Mesh[];
  pocketDoor: THREE.Group;
}

export function buildLivingSuite(
  mats: ArchitecturalMaterials,
  reg: ResourceRegistry,
  warmStripMat: THREE.Material,
  downlightEmitterMat: THREE.Material
): LivingSuiteBuildResult {
  const group = new THREE.Group();
  const marbleTex = createVeinedMarbleTex(reg);

  const arch = buildLivingRoomArchitecture(group, mats, reg, warmStripMat);
  const louvers = buildLivingRoomWindows(group, reg, arch);
  const tvScreenMat = buildLivingRoomTVWall(group, mats, reg, arch, warmStripMat, marbleTex);
  buildLivingRoomFurniture(group, reg, arch, marbleTex);
  buildLivingRoomDecor(group, reg, arch, downlightEmitterMat);
  const pocketDoor = buildLivingRoomDiningArea(group, mats, reg, arch, warmStripMat, downlightEmitterMat);
  const lighting = buildLivingRoomLighting(group, reg, arch, downlightEmitterMat);

  return {
    group,
    chandelierGroup: lighting.chandelierGroup,
    chandelierLight: lighting.chandelierLight,
    chandelierGlowMats: lighting.chandelierGlowMats,
    fanGroup: lighting.fanGroup,
    tvScreenMat,
    louvers,
    pocketDoor,
  };
}
