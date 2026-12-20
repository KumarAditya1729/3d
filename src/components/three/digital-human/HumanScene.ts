import type * as THREE from 'three';
import { DigitalHuman } from './DigitalHuman';
import {
  HUMAN_ASSETS,
  loadSharedHumanAnimations,
  validateHumanAssetAvailability,
} from './HumanAssetManager';
import type { DigitalHumanProps } from './types';

export interface HumanSceneMountResult {
  instances: DigitalHuman[];
  /** Rocketbox avatar IDs or role names replaced by validated photogrammetry GLBs */
  replacedRoles: Set<string>;
  missingAssets: string[];
  dispose: () => void;
}

/**
 * Default Reception / Studio hero slots wired to the exact coordinates in galleryBuilder.ts.
 * Replaced ONLY when valid licensed binary GLB scans exist inside public/models/digital-humans/.
 */
export const STUDIO_HERO_DIGITAL_HUMANS: DigitalHumanProps[] = [
  {
    id: 'reception-designer-01',
    asset: HUMAN_ASSETS.designerFemale,
    replacesRole: 'Business_Female_01',
    position: [-1.1, 0.0, 14.84],
    rotation: [0, 0.08, 0],
    scale: 1,
    animation: 'Talking',
    qualityDistance: 12,
  },
  {
    id: 'reception-client-male-01',
    asset: HUMAN_ASSETS.architectMale,
    replacesRole: 'Male_Adult_02',
    position: [-2.42, 0.0, 17.08],
    rotation: [0, 2.08, 0],
    scale: 1,
    animation: 'Sitting',
    qualityDistance: 12,
  },
];

/**
 * Validates and mounts licensed photogrammetry Digital Humans into an existing Three.js parent group.
 * Never adds a duplicate <Environment>, never renders placeholder boxes, and never double-spawns over Rocketbox.
 */
export async function mountValidatedDigitalHumans(
  parent: THREE.Object3D,
  specs: DigitalHumanProps[] = STUDIO_HERO_DIGITAL_HUMANS,
  isDisposed?: () => boolean
): Promise<HumanSceneMountResult> {
  const uniqueAssets = Array.from(new Map(specs.map((s) => [s.asset.id, s.asset])).values());
  const [validations, sharedClips] = await Promise.all([
    Promise.all(uniqueAssets.map((a) => validateHumanAssetAvailability(a))),
    loadSharedHumanAnimations(),
  ]);

  const valMap = new Map(validations.map((v) => [v.id, v]));
  const missingAssets = Array.from(
    new Set(validations.flatMap((v) => v.missingUrls))
  );

  if (missingAssets.length > 0) {
    console.info(
      '[DigitalHumanEngine] Validated high-detail GLB scans not yet installed (existing Rocketbox kept active):\n' +
        missingAssets.map((u) => `  - ${u}`).join('\n')
    );
  }

  const instances: DigitalHuman[] = [];
  const replacedRoles = new Set<string>();

  for (const spec of specs) {
    if (isDisposed?.()) break;
    const validation = valMap.get(spec.asset.id);
    if (!validation?.ready) continue;

    const human = new DigitalHuman({ ...spec, sharedAnimations: sharedClips }, validation);
    const ok = await human.mountInitial();
    if (!ok || isDisposed?.()) {
      human.dispose();
      continue;
    }

    parent.add(human.root);
    instances.push(human);
    if (spec.replacesRole) replacedRoles.add(spec.replacesRole);
  }

  return {
    instances,
    replacedRoles,
    missingAssets,
    dispose() {
      instances.forEach((h) => {
        parent.remove(h.root);
        h.dispose();
      });
    },
  };
}
