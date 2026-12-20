import type { AnimationClip, Group, Vector3Tuple } from 'three';

export type HumanAnimation =
  | 'Idle'
  | 'Walking'
  | 'Talking'
  | 'Standing'
  | 'Presenting'
  | 'Sitting';

export type HumanLodTier = 'high' | 'medium' | 'low';

export interface HumanAsset {
  id: string;
  high: string;
  medium: string;
  low: string;
}

export interface HumanMaterialOptions {
  skinRoughness?: number;
  skinEnvMapIntensity?: number;
  clothingRoughness?: number;
  eyeRoughness?: number;
  hairAlphaTest?: number;
  maxAnisotropy?: number;
  enableSkinEnhancement?: boolean;
}

export interface HumanAssetValidation {
  id: string;
  availableTiers: Partial<Record<HumanLodTier, boolean>>;
  missingUrls: string[];
  ready: boolean;
}

export interface LoadedHumanTemplate {
  scene: Group;
  animations: AnimationClip[];
  url: string;
}

export interface DigitalHumanProps {
  id: string;
  asset: HumanAsset;
  /** Which Rocketbox studio role / avatarId slot this high-res scan replaces when valid */
  replacesRole?: string;
  position?: Vector3Tuple;
  rotation?: Vector3Tuple;
  scale?: number;
  animation?: HumanAnimation;
  qualityDistance?: number;
  castShadow?: boolean;
  receiveShadow?: boolean;
  enableBreathing?: boolean;
  enableBlinking?: boolean;
  sharedAnimations?: AnimationClip[];
  materialOptions?: HumanMaterialOptions;
  onLoaded?: (root: Group) => void;
}
