import * as THREE from 'three';
import type { HumanAnimation } from './types';

const ANIMATION_ALIASES: Record<HumanAnimation, string[]> = {
  Idle: ['Idle', 'idle', 'Breathing', 'Standing_Idle', 'idle_breathe'],
  Walking: ['Walking', 'Walk', 'walking', 'stroll'],
  Talking: ['Talking', 'Talk', 'Conversation', 'talk'],
  Standing: ['Standing', 'Idle', 'idle', 'idle_look_around'],
  Presenting: ['Presenting', 'Pointing', 'Talking', 'talk'],
  Sitting: ['Sitting', 'Sit', 'Seated', 'sit_chair_idle', 'sit_table_idle'],
};

interface MorphTargetBinding {
  mesh: THREE.SkinnedMesh | THREE.Mesh;
  leftIdx: number;
  rightIdx: number;
}

function findBlinkMorphs(root: THREE.Group): MorphTargetBinding[] {
  const out: MorphTargetBinding[] = [];
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh || !mesh.morphTargetDictionary || !mesh.morphTargetInfluences) return;
    const dict = mesh.morphTargetDictionary;
    const keys = Object.keys(dict);
    const leftKey = keys.find((k) => {
      const l = k.toLowerCase();
      return l === 'eyeblinkleft' || l === 'ak_09_eyeblinkleft' || (l.includes('blink') && l.includes('left'));
    });
    const rightKey = keys.find((k) => {
      const l = k.toLowerCase();
      return l === 'eyeblinkright' || l === 'ak_10_eyeblinkright' || (l.includes('blink') && l.includes('right'));
    });
    if (leftKey && rightKey) {
      out.push({ mesh, leftIdx: dict[leftKey], rightIdx: dict[rightKey] });
    }
  });
  return out;
}

function findSpineBone(root: THREE.Group): THREE.Bone | null {
  let found: THREE.Bone | null = null;
  root.traverse((obj) => {
    if (found) return;
    if ((obj as THREE.Bone).isBone) {
      const n = obj.name.toLowerCase();
      if (/spine2|spine1|chest|bip01 spine1/.test(n)) {
        found = obj as THREE.Bone;
      }
    }
  });
  return found;
}

/**
 * Manages skeletal animation blending, skeletal chest/spine breathing,
 * and morph-target-only blinking (never distorts or scales the head mesh).
 */
export class HumanAnimationController {
  private readonly mixer: THREE.AnimationMixer;
  private readonly clips: THREE.AnimationClip[];
  private readonly blinkBindings: MorphTargetBinding[];
  private readonly spineBone: THREE.Bone | null;
  private activeAction: THREE.AnimationAction | null = null;
  private activeName: string | null = null;

  private readonly enableBreathing: boolean;
  private readonly enableBlinking: boolean;
  private readonly blinkPeriod: number;
  private blinkTimer = 0;
  private elapsed = 0;

  private readonly _breathQ = new THREE.Quaternion();
  private readonly _breathAxis = new THREE.Vector3(1, 0, 0);

  constructor(
    root: THREE.Group,
    clips: THREE.AnimationClip[],
    options: { enableBreathing?: boolean; enableBlinking?: boolean; phaseOffset?: number } = {}
  ) {
    this.mixer = new THREE.AnimationMixer(root);
    this.clips = clips;
    this.enableBreathing = options.enableBreathing ?? true;
    this.enableBlinking = options.enableBlinking ?? true;
    this.blinkBindings = findBlinkMorphs(root);
    this.spineBone = findSpineBone(root);

    const phase = options.phaseOffset ?? 0;
    this.blinkPeriod = 3.2 + Math.abs(Math.sin(phase * 2.13)) * 2.4;
    this.blinkTimer = Math.abs(phase * 1.17) % this.blinkPeriod;
    this.elapsed = phase;
  }

  getAvailableNames(): string[] {
    return this.clips.map((c) => c.name);
  }

  getCurrentTime(): number {
    return this.activeAction?.time ?? 0;
  }

  play(requested: HumanAnimation, startTimeSec = 0, fadeSec = 0.42): boolean {
    const candidates = ANIMATION_ALIASES[requested] ?? [requested];
    const clip = this.clips.find((c) =>
      candidates.some((alias) => c.name.toLowerCase() === alias.toLowerCase())
    );
    if (!clip) {
      if (this.clips.length > 0) {
        console.warn(
          `[DigitalHuman] Animation "${requested}" unavailable. Available clips:`,
          this.clips.map((c) => c.name)
        );
      }
      return false;
    }

    const next = this.mixer.clipAction(clip);
    next.reset();
    next.setEffectiveTimeScale(1);
    next.setEffectiveWeight(1);
    next.setLoop(THREE.LoopRepeat, Infinity);
    if (clip.duration > 0.1 && startTimeSec > 0) {
      next.time = startTimeSec % clip.duration;
    }
    if (this.activeAction && this.activeAction !== next) {
      this.activeAction.fadeOut(fadeSec);
      next.fadeIn(fadeSec);
    }
    next.play();
    this.activeAction = next;
    this.activeName = clip.name;
    return true;
  }

  getActiveClipName(): string | null {
    return this.activeName;
  }

  update(dt: number): void {
    const step = Math.min(dt, 0.05);
    this.elapsed += step;
    this.mixer.update(step);

    // Skeletal chest/spine breathing (preferred over whole-body bobbing)
    if (this.enableBreathing && this.spineBone) {
      const breath = Math.sin(this.elapsed * 1.55) * 0.012;
      this._breathQ.setFromAxisAngle(this._breathAxis, breath);
      this.spineBone.quaternion.multiply(this._breathQ);
    }

    // Real facial morph-target blinking only (no fake head scaling)
    if (this.enableBlinking && this.blinkBindings.length > 0) {
      this.blinkTimer += step;
      let w = 0;
      if (this.blinkTimer >= this.blinkPeriod) {
        const into = this.blinkTimer - this.blinkPeriod;
        if (into < 0.075) w = into / 0.075;
        else if (into < 0.165) w = Math.max(0, 1 - (into - 0.075) / 0.09);
        else this.blinkTimer = 0;
      }
      for (let i = 0; i < this.blinkBindings.length; i++) {
        const b = this.blinkBindings[i];
        if (b.mesh.morphTargetInfluences) {
          b.mesh.morphTargetInfluences[b.leftIdx] = w;
          b.mesh.morphTargetInfluences[b.rightIdx] = w;
        }
      }
    }
  }

  dispose(): void {
    this.mixer.stopAllAction();
    this.mixer.uncacheRoot(this.mixer.getRoot());
  }
}
