import * as THREE from 'three';
import { ArchitecturalMaterials, ResourceRegistry } from '../materials';
import { buildCentralJabalpurModel } from './CentralJabalpurModel';
import { buildJabalpurGalleryEnvironment } from './GalleryEnvironment';

export { JABALPUR_EXHIBITS, JABALPUR_DISTRICTS, JABALPUR_FILTER_TABS } from './data';
export type { JabalpurExhibit, ExhibitCategory, JabalpurFilterCategory } from './data';

import { JabalpurFilterCategory } from './data';

export interface JabalpurExperienceResult {
  root: THREE.Group;
  turntable: THREE.Group;
  rightVideoScreenMats: THREE.MeshStandardMaterial[];
  modelCenter: { x: number; z: number; radius: number };
  pickables: THREE.Object3D[];
  setHighlight: (selectedId: string | null, category: JabalpurFilterCategory) => void;
  getWorldFocus: (exhibitId: string, out: THREE.Vector3) => boolean;
}

export function buildJabalpurExperience(
  mats: ArchitecturalMaterials,
  reg: ResourceRegistry,
  jaaliMat: THREE.Material,
  returnWallMat: THREE.Material,
  warmStripMat: THREE.Material,
  downlightTrimMat: THREE.Material,
  downlightEmitterMat: THREE.Material
): JabalpurExperienceResult {
  const root = new THREE.Group();
  const centerX = 1.09;
  const modelZ = -2.5;

  const env = buildJabalpurGalleryEnvironment(
    mats,
    reg,
    jaaliMat,
    returnWallMat,
    warmStripMat,
    downlightTrimMat,
    downlightEmitterMat,
    centerX,
    modelZ
  );
  root.add(env.group);

  const model = buildCentralJabalpurModel(mats, reg, centerX, modelZ);
  root.add(model.group);

  return {
    root,
    turntable: model.turntable,
    rightVideoScreenMats: env.rightVideoScreenMats,
    modelCenter: { x: centerX, z: modelZ, radius: 2.45 },
    pickables: model.pickables,
    setHighlight: (selectedId: string | null, category: JabalpurFilterCategory) => {
      model.setHighlight(selectedId, category);
      env.setWallFilter(category);
    },
    getWorldFocus: model.getWorldFocus,
  };
}
