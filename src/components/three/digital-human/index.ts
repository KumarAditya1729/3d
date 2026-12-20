export { DigitalHuman } from './DigitalHuman';
export { HumanAnimationController } from './HumanAnimationController';
export { HumanLODManager } from './HumanLODManager';
export { tuneHumanMaterials } from './HumanLighting';
export {
  STUDIO_HERO_DIGITAL_HUMANS,
  mountValidatedDigitalHumans,
} from './HumanScene';
export type { HumanSceneMountResult } from './HumanScene';
export {
  HUMAN_ASSETS,
  SHARED_ANIMATIONS_URL,
  clearHumanAssetCache,
  disposeHumanObject,
  getHumanAsset,
  loadHumanTemplate,
  loadSharedHumanAnimations,
  preloadHumanAssets,
  validateHumanAssetAvailability,
} from './HumanAssetManager';

export type {
  DigitalHumanProps,
  HumanAnimation,
  HumanAsset,
  HumanAssetValidation,
  HumanLodTier,
  HumanMaterialOptions,
  LoadedHumanTemplate,
} from './types';
