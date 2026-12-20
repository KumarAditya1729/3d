import * as THREE from 'three';
import { clone as cloneSkinned } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { HumanAnimationController } from './HumanAnimationController';
import { disposeHumanObject, loadHumanTemplate } from './HumanAssetManager';
import { tuneHumanMaterials } from './HumanLighting';
import { HumanLODManager } from './HumanLODManager';
import type {
  DigitalHumanProps,
  HumanAnimation,
  HumanAssetValidation,
  HumanLodTier,
} from './types';

/**
 * Reusable vanilla Three.js Digital Human instance implementing the full engine contract:
 * SkeletonUtils cloning, lazy per-LOD streaming with hysteresis, AnimationMixer blending,
 * skeletal breathing, morph-target eye blinking, PBR material tuning, and GPU disposal.
 */
export class DigitalHuman {
  readonly id: string;
  readonly root: THREE.Group;
  private readonly props: DigitalHumanProps;
  private readonly validation: HumanAssetValidation;
  private readonly lodManager: HumanLODManager;

  private currentRoot: THREE.Group | null = null;
  private currentTier: HumanLodTier | null = null;
  private controller: HumanAnimationController | null = null;
  private loadingTier: HumanLodTier | null = null;
  private activeAnimation: HumanAnimation;
  private disposed = false;

  private readonly _worldPos = new THREE.Vector3();
  private readonly _camPos = new THREE.Vector3();

  constructor(props: DigitalHumanProps, validation: HumanAssetValidation) {
    this.id = props.id;
    this.props = props;
    this.validation = validation;
    this.activeAnimation = props.animation ?? 'Idle';
    this.lodManager = new HumanLODManager(props.qualityDistance ?? 12);

    this.root = new THREE.Group();
    this.root.name = `digital-human-${props.id}`;
    if (props.position) this.root.position.set(...props.position);
    if (props.rotation) this.root.rotation.set(...props.rotation);
    if (props.scale !== undefined) this.root.scale.setScalar(props.scale);
  }

  async mountInitial(): Promise<boolean> {
    const startTier: HumanLodTier = this.validation.availableTiers.high
      ? 'high'
      : this.validation.availableTiers.medium
      ? 'medium'
      : 'low';
    return this.swapToTier(startTier);
  }

  setAnimation(next: HumanAnimation, fadeSec = 0.42): void {
    this.activeAnimation = next;
    this.controller?.play(next, 0, fadeSec);
  }

  private async swapToTier(tier: HumanLodTier): Promise<boolean> {
    if (this.disposed || this.currentTier === tier || this.loadingTier === tier) return false;
    const url = this.props.asset[tier];
    if (!this.validation.availableTiers[tier]) return false;

    this.loadingTier = tier;
    try {
      const tpl = await loadHumanTemplate(url);
      if (this.disposed) return false;

      const cloned = cloneSkinned(tpl.scene) as THREE.Group;
      tuneHumanMaterials(
        cloned,
        this.props.castShadow ?? true,
        this.props.receiveShadow ?? true,
        this.props.materialOptions
      );
      cloned.traverse((obj) => {
        const sm = obj as THREE.SkinnedMesh;
        if (sm.isSkinnedMesh) sm.frustumCulled = false;
      });

      const mergedClips =
        tpl.animations.length > 0 ? tpl.animations : this.props.sharedAnimations ?? [];
      const resumeTime = this.controller?.getCurrentTime() ?? 0;

      const nextCtrl = new HumanAnimationController(cloned, mergedClips, {
        enableBreathing: this.props.enableBreathing ?? true,
        enableBlinking: this.props.enableBlinking ?? true,
      });
      nextCtrl.play(this.activeAnimation, resumeTime, 0);

      // Atomic swap — prevents frame gaps or popping
      const prevRoot = this.currentRoot;
      const prevCtrl = this.controller;
      this.root.add(cloned);
      this.currentRoot = cloned;
      this.controller = nextCtrl;
      this.currentTier = tier;

      if (prevCtrl) prevCtrl.dispose();
      if (prevRoot) {
        this.root.remove(prevRoot);
        disposeHumanObject(prevRoot);
      }

      this.props.onLoaded?.(cloned);
      return true;
    } catch (err) {
      console.warn(`[DigitalHuman:${this.id}] Failed to load "${tier}" LOD (${url}):`, err);
      return false;
    } finally {
      if (this.loadingTier === tier) this.loadingTier = null;
    }
  }

  update(dt: number, camera?: THREE.Camera): void {
    if (this.disposed || !this.root.visible) return;
    if (camera) {
      this.root.getWorldPosition(this._worldPos);
      camera.getWorldPosition(this._camPos);
      const distance = this._camPos.distanceTo(this._worldPos);
      const desired = this.lodManager.selectTier(distance, this.validation.availableTiers);
      if (desired !== this.currentTier && desired !== this.loadingTier) {
        void this.swapToTier(desired);
      }
    }
    this.controller?.update(dt);
  }

  dispose(): void {
    this.disposed = true;
    this.controller?.dispose();
    this.controller = null;
    if (this.currentRoot) {
      this.root.remove(this.currentRoot);
      disposeHumanObject(this.currentRoot);
      this.currentRoot = null;
    }
  }
}
