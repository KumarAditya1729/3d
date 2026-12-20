import * as THREE from 'three';
import {
  Avatar,
  AvatarAnimator,
  ClipSet,
  avatarLod,
  clipSkeletonFor,
  loadAvatar,
  loadClipSet,
} from 'rocketbox-threejs';
import { ResourceRegistry } from './materials';

export type HumanGender = 'man' | 'woman';
export type HumanPose = 'walk' | 'stand' | 'sit' | 'vr';

export type RocketboxAvatarId =
  | 'Business_Female_01'
  | 'Business_Female_02'
  | 'Business_Female_03'
  | 'Business_Female_04'
  | 'Female_Adult_02'
  | 'Female_Adult_03'
  | 'Business_Male_01'
  | 'Business_Male_02'
  | 'Business_Male_03'
  | 'Business_Male_04'
  | 'Business_Male_06'
  | 'Male_Adult_02'
  | 'Male_Adult_03';

export type RocketboxClipName =
  | 'idle'
  | 'idle_breathe'
  | 'idle_look_around'
  | 'walk'
  | 'stroll'
  | 'sit_chair_idle'
  | 'sit_table_idle'
  | 'talk'
  | 'listen'
  | 'wave'
  | 'phone_talk'
  | 'phone_text'
  | 'work_table';

const FEMALE_IDS: RocketboxAvatarId[] = [
  'Business_Female_01',
  'Business_Female_02',
  'Business_Female_03',
  'Business_Female_04',
  'Female_Adult_02',
  'Female_Adult_03',
];

const MALE_IDS: RocketboxAvatarId[] = [
  'Business_Male_01',
  'Business_Male_02',
  'Business_Male_03',
  'Business_Male_04',
  'Business_Male_06',
  'Male_Adult_02',
  'Male_Adult_03',
];

const ALL_AVATAR_IDS: RocketboxAvatarId[] = [...FEMALE_IDS, ...MALE_IDS];

const HERO_HIGH_IDS: RocketboxAvatarId[] = [...ALL_AVATAR_IDS];

const DISTANT_LOW_IDS: RocketboxAvatarId[] = [
  'Business_Female_01',
  'Business_Female_04',
  'Business_Male_01',
  'Business_Male_02',
  'Business_Male_06',
  'Male_Adult_02',
  'Female_Adult_02',
];

const HUMANS_BASE_URL = '/models/humans';

export interface HumanInstance {
  root: THREE.Group;
  avatarId: RocketboxAvatarId;
  pose: HumanPose;
  gender: HumanGender;
  phaseOffset: number;
  path?: Array<[number, number]>;
  speed?: number;
  progress?: number;
  yBase: number;
  attachHighUpgrade: (highTemplate: Avatar) => void;
  attachLowLod: (lowTemplate: Avatar) => void;
  update: (timeSec: number, dt: number, reduced: boolean, camera?: THREE.Camera) => void;
  dispose: () => void;
}

export interface HumanPlacement {
  floorIndex: number; // -1 for ground plaza, 0..9 for floorGroups[idx]
  gender: HumanGender;
  pose: HumanPose;
  x: number;
  y?: number;
  z: number;
  rotY?: number;
  avatarId?: RocketboxAvatarId;
  clip?: RocketboxClipName;
  lod?: 'high' | 'mid';
  smile?: number;
  conversing?: boolean;
  talkOffset?: number;
  outfitTint?: number;
  path?: Array<[number, number]>;
  speed?: number; // metres per second (or legacy normalized speed < 0.25 auto-converted)
}

export interface HumanTemplateSet {
  avatars: Partial<Record<RocketboxAvatarId, Avatar>>;
  highAvatars: Partial<Record<RocketboxAvatarId, Avatar>>;
  lowAvatars: Partial<Record<RocketboxAvatarId, Avatar>>;
  clips: {
    female: ClipSet | null;
    male: ClipSet | null;
  };
  dispose: () => void;
}

function enhanceAvatarMaterials(avatar: Avatar, maxAnisotropy = 8) {
  const seen = new Set<THREE.Material>();
  const aniso = Math.max(1, Math.min(8, maxAnisotropy));
  avatar.scene.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh) return;
    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    mats.forEach((m) => {
      if (seen.has(m)) return;
      seen.add(m);
      if (!(m instanceof THREE.MeshStandardMaterial)) return;

      // Sharpen scanned face, hair, eye & fabric textures under grazing interior lights
      if (m.map) m.map.anisotropy = aniso;
      if (m.normalMap) m.normalMap.anisotropy = aniso;
      if (m.roughnessMap) m.roughnessMap.anisotropy = aniso;

      const lower = (m.name || '').toLowerCase();
      if (lower.includes('glasses')) {
        // Coated optical eyeglasses (keep realistic lens specular reflections instead of hair alphaTest!)
        m.transparent = true;
        m.depthWrite = false;
        m.roughness = 0.08;
        m.metalness = 0.28;
        m.envMapIntensity = 1.75;
        m.opacity = 0.62;
      } else if (lower.includes('opacity') || m.transparent) {
        // Feathered hair cards & eyelashes: soft alpha cutoff, natural matte sheen (no bright plastic halo)
        m.alphaTest = 0.16;
        m.side = THREE.DoubleSide;
        m.roughness = 0.58;
        m.metalness = 0.05;
        m.envMapIntensity = 0.72;
      } else if (lower.includes('head')) {
        // Preserve baked Rocketbox skin roughnessMap; trim fake emissive & IBL glare so facial contours read naturally
        m.roughness = m.roughnessMap ? 1.0 : 0.64;
        m.metalness = 0.02;
        m.envMapIntensity = 0.56;
        m.emissive = new THREE.Color(0x1a0e0a);
        m.emissiveIntensity = 0.012;
        if (m.normalScale) m.normalScale.set(1.18, 1.18);
      } else {
        // Preserve baked clothing roughnessMap with lower IBL bounce so wool/cotton suiting reads tactile, not waxy
        m.roughness = m.roughnessMap ? 1.0 : 0.84;
        m.envMapIntensity = 0.5;
        if (m.normalScale) m.normalScale.set(1.18, 1.18);
      }
      m.needsUpdate = true;
    });
  });
}

function attachVrHeadset(avatar: Avatar, registry: ResourceRegistry) {
  const headBone = avatar.getBone('Bip01 Head');
  if (!headBone) return;

  avatar.scene.updateMatrixWorld(true);

  const lEye = avatar.getBone('Bip01 LEye');
  const rEye = avatar.getBone('Bip01 REye');
  const eyeMidWorld = new THREE.Vector3();

  if (lEye && rEye) {
    const lPos = new THREE.Vector3();
    const rPos = new THREE.Vector3();
    lEye.getWorldPosition(lPos);
    rEye.getWorldPosition(rPos);
    eyeMidWorld.addVectors(lPos, rPos).multiplyScalar(0.5);
  } else {
    headBone.getWorldPosition(eyeMidWorld);
    eyeMidWorld.y += 0.095;
    eyeMidWorld.z += 0.085;
  }

  // Convert eye position and avatar-forward orientation into headBone's local frame
  const localEyePos = headBone.worldToLocal(eyeMidWorld.clone());
  const headWorldQ = headBone.getWorldQuaternion(new THREE.Quaternion());
  const rootWorldQ = avatar.scene.getWorldQuaternion(new THREE.Quaternion());
  const alignQuat = headWorldQ.invert().multiply(rootWorldQ);

  const visorGroup = new THREE.Group();
  visorGroup.position.copy(localEyePos);
  visorGroup.quaternion.copy(alignQuat);

  const bodyMat = registry.trackMaterial(
    new THREE.MeshStandardMaterial({
      color: 0x161920,
      roughness: 0.28,
      metalness: 0.55,
    })
  );
  const accentMat = registry.trackMaterial(
    new THREE.MeshStandardMaterial({
      color: 0xe6b85c,
      emissive: 0xc99a49,
      emissiveIntensity: 0.72,
      roughness: 0.24,
    })
  );

  // Curved-feel front housing sitting just forward of eyes (+Z in avatar space)
  const shell = new THREE.Mesh(
    registry.trackGeometry(new THREE.BoxGeometry(0.18, 0.088, 0.088)),
    bodyMat
  );
  shell.position.set(0, 0.0, 0.036);
  shell.castShadow = true;

  const strip = new THREE.Mesh(
    registry.trackGeometry(new THREE.BoxGeometry(0.145, 0.012, 0.008)),
    accentMat
  );
  strip.position.set(0, 0.004, 0.082);

  // Side arms wrapping smoothly back around temples
  [-0.092, 0.092].forEach((sx) => {
    const arm = new THREE.Mesh(
      registry.trackGeometry(new THREE.BoxGeometry(0.014, 0.022, 0.165)),
      bodyMat
    );
    arm.position.set(sx, 0.006, -0.04);
    visorGroup.add(arm);
  });

  const rearBand = new THREE.Mesh(
    registry.trackGeometry(new THREE.BoxGeometry(0.19, 0.028, 0.024)),
    bodyMat
  );
  rearBand.position.set(0, 0.002, -0.125);

  visorGroup.add(shell, strip, rearBand);
  headBone.add(visorGroup);
}

/**
 * Loads all 7 Microsoft Rocketbox photorealistic avatars (3 women, 4 men)
 * plus both shared 25-clip motion-capture sets (female & male).
 * Each asset loads independently so one failure never hides other humans.
 */
/**
 * Loads all 13 distinct Microsoft Rocketbox scanned avatars (`.mid.glb` 1024px baseline for fast startup)
 * plus both shared 25-clip motion-capture sets (female & male).
 * Hero `.high.glb` (2048px) and distant `.low.glb` (512px) LODs are lazy-loaded afterward via helpers below.
 */
export async function loadHumanTemplates(maxAnisotropy = 8): Promise<HumanTemplateSet> {
  const avatars: Partial<Record<RocketboxAvatarId, Avatar>> = {};

  const avatarPromises = ALL_AVATAR_IDS.map(async (id) => {
    try {
      const av = await loadAvatar(
        { id, lod: 'mid', baseUrl: HUMANS_BASE_URL },
        {
          castShadow: true,
          receiveShadow: true,
          hair: { alphaTest: 0.14, renderOrder: 2 },
        }
      );
      enhanceAvatarMaterials(av, maxAnisotropy);
      avatars[id] = av;
    } catch (err) {
      console.warn(`[humans] Could not load Rocketbox avatar "${id}":`, err);
    }
  });

  const [femaleClips, maleClips] = await Promise.all([
    loadClipSet(`${HUMANS_BASE_URL}/rocketbox-anims-female.glb`).catch((err) => {
      console.warn('[humans] Could not load female mocap clip set:', err);
      return null;
    }),
    loadClipSet(`${HUMANS_BASE_URL}/rocketbox-anims-male.glb`).catch((err) => {
      console.warn('[humans] Could not load male mocap clip set:', err);
      return null;
    }),
    ...avatarPromises,
  ]);

  if (Object.keys(avatars).length === 0) {
    throw new Error('No Rocketbox avatars could be loaded from /models/humans.');
  }

  const highAvatars: Partial<Record<RocketboxAvatarId, Avatar>> = {};
  const lowAvatars: Partial<Record<RocketboxAvatarId, Avatar>> = {};

  return {
    avatars,
    highAvatars,
    lowAvatars,
    clips: {
      female: femaleClips,
      male: maleClips,
    },
    dispose() {
      ALL_AVATAR_IDS.forEach((id) => {
        avatars[id]?.dispose();
        delete avatars[id];
      });
      HERO_HIGH_IDS.forEach((id) => {
        highAvatars[id]?.dispose();
        delete highAvatars[id];
      });
      DISTANT_LOW_IDS.forEach((id) => {
        lowAvatars[id]?.dispose();
        delete lowAvatars[id];
      });
    },
  };
}

const RECEPTION_PRIORITY_IDS: RocketboxAvatarId[] = [
  'Business_Female_01',
  'Male_Adult_02',
  'Female_Adult_02',
];

/** Lazy-loads 2048px `.high.glb` textures in 2 waves (Reception hero trio first, remaining cast second). */
export async function loadHeroHighAvatars(
  templates: HumanTemplateSet,
  maxAnisotropy = 8,
  isDisposed?: () => boolean,
  onAvatarReady?: (id: RocketboxAvatarId, avatar: Avatar) => void
): Promise<void> {
  const fetchOne = async (id: RocketboxAvatarId) => {
    if (isDisposed?.() || templates.highAvatars[id]) return;
    try {
      const av = await loadAvatar(
        { id, lod: 'high', baseUrl: HUMANS_BASE_URL },
        {
          castShadow: true,
          receiveShadow: true,
          hair: { alphaTest: 0.14, renderOrder: 2 },
        }
      );
      if (isDisposed?.()) {
        av.dispose();
        return;
      }
      enhanceAvatarMaterials(av, maxAnisotropy);
      templates.highAvatars[id] = av;
      onAvatarReady?.(id, av);
    } catch (err) {
      console.warn(`[humans] Optional high-LOD upgrade skipped for "${id}":`, err);
    }
  };

  // Wave 1: prioritize Reception concierge & seated clients so the landing camera upgrades immediately
  await Promise.all(RECEPTION_PRIORITY_IDS.map(fetchOne));
  if (isDisposed?.()) return;

  // Wave 2: remaining gallery & tower avatars in parallel
  const remaining = HERO_HIGH_IDS.filter((id) => !RECEPTION_PRIORITY_IDS.includes(id));
  await Promise.all(remaining.map(fetchOne));
}

/** Lazy-loads 512px simplified `.low.glb` copies for smooth distance-based LOD swapping (`avatarLod`). */
export async function loadLowLodAvatars(
  templates: HumanTemplateSet,
  maxAnisotropy = 8,
  isDisposed?: () => boolean
): Promise<void> {
  await Promise.all(
    DISTANT_LOW_IDS.map(async (id) => {
      if (isDisposed?.() || templates.lowAvatars[id]) return;
      try {
        const av = await loadAvatar(
          { id, lod: 'low', baseUrl: HUMANS_BASE_URL },
          {
            castShadow: true,
            receiveShadow: true,
            hair: { alphaTest: 0.16, renderOrder: 2 },
          }
        );
        if (isDisposed?.()) {
          av.dispose();
          return;
        }
        enhanceAvatarMaterials(av, Math.min(4, maxAnisotropy));
        templates.lowAvatars[id] = av;
      } catch (err) {
        console.warn(`[humans] Optional low-LOD copy skipped for "${id}":`, err);
      }
    })
  );
}

function pickAvatarId(
  templates: HumanTemplateSet,
  spec: HumanPlacement,
  seed: number
): RocketboxAvatarId | null {
  if (spec.avatarId && templates.avatars[spec.avatarId]) {
    return spec.avatarId;
  }
  const pool = (spec.gender === 'woman' ? FEMALE_IDS : MALE_IDS).filter(
    (id) => !!templates.avatars[id]
  );
  if (pool.length > 0) {
    return pool[Math.abs(Math.floor(seed)) % pool.length];
  }
  const anyLoaded = ALL_AVATAR_IDS.find((id) => !!templates.avatars[id]);
  return anyLoaded ?? null;
}

function chooseDefaultClip(pose: HumanPose, phaseOffset: number): RocketboxClipName {
  if (pose === 'walk') return Math.abs(Math.sin(phaseOffset)) > 0.5 ? 'stroll' : 'walk';
  if (pose === 'sit') return 'sit_chair_idle';
  if (pose === 'vr') return 'idle_look_around';
  const standChoices: RocketboxClipName[] = ['idle_look_around', 'idle', 'talk', 'listen', 'idle_breathe'];
  return standChoices[Math.abs(Math.floor(phaseOffset * 1.7)) % standChoices.length];
}

function computePathGeometry(path: Array<[number, number]>) {
  const segLengths: number[] = [];
  let total = 0;
  for (let i = 0; i < path.length; i++) {
    const p0 = path[i];
    const p1 = path[(i + 1) % path.length];
    const d = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]);
    segLengths.push(Math.max(0.01, d));
    total += Math.max(0.01, d);
  }
  return { segLengths, total: Math.max(0.01, total) };
}

export function spawnHumanInstance(
  templates: HumanTemplateSet,
  spec: HumanPlacement,
  registry: ResourceRegistry,
  phaseOffset: number
): HumanInstance {
  const avatarId = pickAvatarId(templates, spec, phaseOffset);
  if (!avatarId || !templates.avatars[avatarId]) {
    throw new Error(`No Rocketbox avatar available for ${spec.gender}`);
  }

  let avatar = templates.avatars[avatarId]!.clone();
  const root = new THREE.Group();
  root.add(avatar.scene);

  let lowAvatar: Avatar | null = null;
  let lowAnimator: AvatarAnimator | null = null;
  let highApplied = false;

  const prepAvatar = (av: Avatar) => {
    av.skinnedMeshes.forEach((sm) => {
      sm.castShadow = true;
      sm.receiveShadow = true;
    });
    if (spec.pose === 'vr') {
      attachVrHeadset(av, registry);
    }
  };
  prepAvatar(avatar);

  const yBase = spec.y ?? 0;
  root.position.set(spec.x, yBase, spec.z);
  if (spec.rotY !== undefined) {
    root.rotation.y = spec.rotY;
  }

  // Pick matching mocap skeleton (Rocketbox helper auto-detects female/male rest rig)
  const detectedSkel = clipSkeletonFor(avatar);
  const clipSet =
    detectedSkel === 'male'
      ? templates.clips.male ?? templates.clips.female
      : detectedSkel === 'female'
      ? templates.clips.female ?? templates.clips.male
      : spec.gender === 'man'
      ? templates.clips.male ?? templates.clips.female
      : templates.clips.female ?? templates.clips.male;

  const isWalk = spec.pose === 'walk' && !!spec.path && spec.path.length >= 2;
  let animator = new AvatarAnimator(avatar, {
    inPlace: true,
    fade: 0.42,
    rootPositionOnly: true,
    bounds: true,
  });

  const desiredClipName: RocketboxClipName = spec.clip ?? chooseDefaultClip(spec.pose, phaseOffset);
  const clipFallbackOrder: RocketboxClipName[] = isWalk
    ? [desiredClipName, 'walk', 'stroll', 'idle']
    : spec.pose === 'sit'
    ? [desiredClipName, 'sit_chair_idle', 'sit_table_idle', 'idle']
    : [desiredClipName, 'idle_look_around', 'idle', 'idle_breathe'];

  // Secondary idle alternate clip so standing people blend naturally instead of looping one stiff clip forever
  const altClipPool: RocketboxClipName[] =
    isWalk || spec.pose === 'sit' || spec.pose === 'vr'
      ? []
      : desiredClipName === 'talk'
      ? ['listen', 'talk']
      : desiredClipName === 'listen'
      ? ['idle_look_around', 'listen']
      : ['idle_breathe', 'idle_look_around', 'idle'];

  let activeClipName: RocketboxClipName = desiredClipName;
  const resolveFittedClip = (av: Avatar, order: RocketboxClipName[]) => {
    if (!clipSet) return { clip: undefined, speed: 1.05, name: desiredClipName };
    for (const candidate of order) {
      const fitted = clipSet.clipFor(candidate, av);
      if (fitted) {
        const info = clipSet.info(candidate);
        return {
          clip: fitted,
          speed: info?.speed && info.speed > 0.1 ? info.speed : 1.05,
          name: candidate,
        };
      }
    }
    return { clip: undefined, speed: 1.05, name: desiredClipName };
  };

  let { clip: activeClip, speed: activeClipSpeed } = resolveFittedClip(avatar, clipFallbackOrder);

  // Convert legacy normalized speed (<0.25) to realistic walking speed in m/s
  const pathGeom = isWalk && spec.path ? computePathGeometry(spec.path) : null;
  const walkSpeedMps =
    spec.speed !== undefined
      ? spec.speed < 0.25 && pathGeom
        ? Math.max(0.75, Math.min(1.25, spec.speed * pathGeom.total * 0.45))
        : spec.speed
      : 0.92;

  const baseTimeScale = isWalk
    ? Math.max(0.7, Math.min(1.3, walkSpeedMps / activeClipSpeed))
    : 0.92 + Math.abs(Math.sin(phaseOffset * 1.43)) * 0.16;

  const startAnimatorOn = (anim: AvatarAnimator, clip: THREE.AnimationClip | undefined, startOffsetSec = 0) => {
    if (!clip) return;
    const action = anim.play(clip, {
      fade: 0,
      loop: true,
      inPlace: true,
      timeScale: baseTimeScale,
    });
    if (clip.duration > 0.2) {
      action.time = ((startOffsetSec) % clip.duration + clip.duration) % clip.duration;
    }
    anim.update(0);
  };

  startAnimatorOn(animator, activeClip, phaseOffset * 1.37);

  // Subtle natural micro-smile for approachable architectural warmth
  const baseSmile = spec.smile ?? (spec.pose === 'sit' ? 0.16 : spec.pose === 'stand' ? 0.18 : 0.1);
  const applySmile = (av: Avatar) => {
    if (baseSmile > 0) {
      av.setMorph('AK_44_MouthSmileLeft', baseSmile);
      av.setMorph('AK_45_MouthSmileRight', baseSmile);
      av.setMorph('AK_07_CheekSquintLeft', baseSmile * 0.28);
      av.setMorph('AK_08_CheekSquintRight', baseSmile * 0.28);
    }
  };
  applySmile(avatar);

  // Natural blinking schedule + staggered idle blend timer (7..13s per person)
  const blinkPeriod = 3.2 + Math.abs(Math.sin(phaseOffset * 2.13)) * 2.6;
  let blinkTimer = (Math.abs(phaseOffset) * 1.13) % blinkPeriod;
  let clipBlendTimer = 5.5 + (Math.abs(Math.cos(phaseOffset * 1.7)) * 7.5);
  let altIdx = 0;

  let headBone = avatar.getBone('Bip01 Head');
  let spineBone = avatar.getBone('Bip01 Spine1');
  let rForearmBone = spec.conversing ? avatar.getBone('Bip01 R Forearm') : undefined;
  let lForearmBone = spec.conversing ? avatar.getBone('Bip01 L Forearm') : undefined;
  const _nodQ = new THREE.Quaternion();
  const _nodAxis = new THREE.Vector3(0, 0, 1);
  const _turnAxis = new THREE.Vector3(1, 0, 0);
  const _turnQ = new THREE.Quaternion();
  const _gestQ = new THREE.Quaternion();
  const _gestAxis = new THREE.Vector3(0, 1, 0);
  const _camPos = new THREE.Vector3();

  let distanceTraveled = pathGeom ? ((phaseOffset * 2.3) % pathGeom.total + pathGeom.total) % pathGeom.total : 0;

  // Position immediately on first frame for walkers
  if (isWalk && spec.path && pathGeom) {
    let rem = distanceTraveled;
    for (let i = 0; i < pathGeom.segLengths.length; i++) {
      if (rem <= pathGeom.segLengths[i]) {
        const frac = rem / pathGeom.segLengths[i];
        const p0 = spec.path[i];
        const p1 = spec.path[(i + 1) % spec.path.length];
        root.position.set(p0[0] + (p1[0] - p0[0]) * frac, yBase, p0[1] + (p1[1] - p0[1]) * frac);
        root.rotation.y = Math.atan2(p1[0] - p0[0], p1[1] - p0[1]);
        break;
      }
      rem -= pathGeom.segLengths[i];
    }
  }

  return {
    root,
    avatarId,
    pose: spec.pose,
    gender: spec.gender,
    phaseOffset,
    path: spec.path,
    speed: walkSpeedMps,
    progress: pathGeom ? distanceTraveled / pathGeom.total : 0,
    yBase,
    attachHighUpgrade(highTemplate: Avatar) {
      if (highApplied) return;
      highApplied = true;
      const prevVisible = avatar.scene.visible;
      const prevAvatar = avatar;
      const prevAnimator = animator;

      const upgraded = highTemplate.clone();
      prepAvatar(upgraded);
      applySmile(upgraded);
      upgraded.scene.visible = prevVisible;
      root.add(upgraded.scene);

      const newAnim = new AvatarAnimator(upgraded, {
        inPlace: true,
        fade: 0.42,
        rootPositionOnly: true,
        bounds: true,
      });
      const resolved = resolveFittedClip(upgraded, [activeClipName, ...clipFallbackOrder]);
      startAnimatorOn(newAnim, resolved.clip, performance.now() * 0.001 + phaseOffset);

      root.remove(prevAvatar.scene);
      prevAnimator.dispose();
      prevAvatar.dispose();

      avatar = upgraded;
      animator = newAnim;
      activeClip = resolved.clip;
      headBone = avatar.getBone('Bip01 Head');
      spineBone = avatar.getBone('Bip01 Spine1');
      rForearmBone = spec.conversing ? avatar.getBone('Bip01 R Forearm') : undefined;
      lForearmBone = spec.conversing ? avatar.getBone('Bip01 L Forearm') : undefined;
    },
    attachLowLod(lowTemplate: Avatar) {
      if (lowAvatar) return;
      const low = lowTemplate.clone();
      low.skinnedMeshes.forEach((sm) => {
        sm.castShadow = true;
        sm.receiveShadow = true;
      });
      low.scene.visible = false;
      root.add(low.scene);
      const lAnim = new AvatarAnimator(low, {
        inPlace: true,
        fade: 0.35,
        rootPositionOnly: true,
        bounds: true,
      });
      const resolved = resolveFittedClip(low, [activeClipName, ...clipFallbackOrder]);
      startAnimatorOn(lAnim, resolved.clip, phaseOffset * 1.37);
      lowAvatar = low;
      lowAnimator = lAnim;
    },
    update(timeSec: number, dt: number, reduced: boolean, camera?: THREE.Camera) {
      if (!root.visible) return;
      if (isWalk && spec.path && pathGeom) {
        if (!reduced) {
          distanceTraveled = (distanceTraveled + walkSpeedMps * dt) % pathGeom.total;
        }
        let rem = distanceTraveled;
        for (let i = 0; i < pathGeom.segLengths.length; i++) {
          const segLen = pathGeom.segLengths[i];
          if (rem <= segLen || i === pathGeom.segLengths.length - 1) {
            const frac = Math.min(1, Math.max(0, rem / segLen));
            const p0 = spec.path[i];
            const p1 = spec.path[(i + 1) % spec.path.length];
            const dx = p1[0] - p0[0];
            const dz = p1[1] - p0[1];
            root.position.set(p0[0] + dx * frac, yBase, p0[1] + dz * frac);
            // Smoothly steer yaw toward walking direction along +Z avatar forward
            const targetYaw = Math.atan2(dx, dz);
            let diff = targetYaw - root.rotation.y;
            while (diff > Math.PI) diff -= Math.PI * 2;
            while (diff < -Math.PI) diff += Math.PI * 2;
            root.rotation.y += diff * Math.min(1, dt * 6.5);
            break;
          }
          rem -= segLen;
        }
      }

      if (reduced) return;

      // Distance-based LOD selection using rocketbox-threejs avatarLod:
      // Studio tour characters NEVER drop to 512px .low.glb (only distant outdoor/upper-floor building views > 36m!)
      let showingLow = false;
      if (camera && lowAvatar && lowAnimator && spec.lod !== 'high') {
        const level = avatarLod(camera, root, { mid: avatar, low: lowAvatar }, { low: 36, hysteresis: 0.14 });
        showingLow = level === 'low';
        camera.getWorldPosition(_camPos);
        if (_camPos.distanceTo(root.position) > 58 && !isWalk) {
          lowAnimator.update(dt * 0.5);
          return;
        }
      }

      if (showingLow && lowAnimator) {
        lowAnimator.update(dt);
        return;
      }

      // Smooth cross-fade between secondary idle mocap clips so no character repeats one stiff loop
      if (altClipPool.length >= 2 && clipSet) {
        clipBlendTimer -= dt;
        if (clipBlendTimer <= 0) {
          clipBlendTimer = 6.5 + Math.abs(Math.sin(timeSec + phaseOffset)) * 7.5;
          altIdx = (altIdx + 1) % altClipPool.length;
          const nextName = altClipPool[altIdx];
          const nextClip = clipSet.clipFor(nextName, avatar);
          if (nextClip && nextName !== activeClipName) {
            activeClipName = nextName;
            activeClip = nextClip;
            animator.play(nextClip, { fade: 0.48, loop: true, inPlace: true, timeScale: baseTimeScale });
          }
        }
      }

      animator.update(dt);

      // Natural involuntary eye blink (165ms triangle wave)
      blinkTimer += dt;
      let blinkWeight = 0;
      if (blinkTimer >= blinkPeriod) {
        const into = blinkTimer - blinkPeriod;
        if (into < 0.075) {
          blinkWeight = into / 0.075;
        } else if (into < 0.165) {
          blinkWeight = Math.max(0, 1 - (into - 0.075) / 0.09);
        } else {
          blinkTimer = 0;
        }
      }
      avatar.setMorph('AK_09_EyeBlinkLeft', blinkWeight);
      avatar.setMorph('AK_10_EyeBlinkRight', blinkWeight);

      // Subtle organic breathing, natural weight shift & head glance on ALL non-conversing characters
      if (!spec.conversing) {
        if (spineBone && !isWalk) {
          const breath = Math.sin(timeSec * 1.45 + phaseOffset) * 0.015;
          const weightShift = spec.pose === 'stand' ? Math.sin(timeSec * 0.36 + phaseOffset * 1.7) * 0.022 : 0;
          _nodQ.setFromAxisAngle(_nodAxis, breath);
          _gestQ.setFromAxisAngle(_gestAxis, weightShift);
          spineBone.quaternion.multiply(_nodQ).multiply(_gestQ);
        }
        if (headBone && !isWalk) {
          const glanceYaw = Math.sin(timeSec * 0.55 + phaseOffset * 1.9) * 0.095;
          const glancePitch = Math.sin(timeSec * 0.85 + phaseOffset) * 0.028;
          _turnQ.setFromAxisAngle(_turnAxis, glanceYaw);
          _nodQ.setFromAxisAngle(_nodAxis, glancePitch);
          headBone.quaternion.multiply(_turnQ).multiply(_nodQ);
        }
      }

      // Seated & standing conversational turn-taking (lip sync + Duchenne smile + brow lift + subtle spine/arm gestures)
      if (spec.conversing) {
        const talkPhase = timeSec * 0.58 + (spec.talkOffset ?? 0);
        const isSpeaking = Math.sin(talkPhase) > 0;
        const speechEnv = isSpeaking ? Math.sin(timeSec * 9.5 + phaseOffset) * 0.5 + 0.5 : 0;
        const jaw = isSpeaking ? (0.04 + speechEnv * 0.095) * (0.65 + 0.35 * Math.sin(timeSec * 3.7)) : 0;
        avatar.setMorph('AK_25_JawOpen', jaw);
        avatar.setMorph('AA_VI_10_aa', isSpeaking ? speechEnv * 0.11 : 0);
        avatar.setMorph('AA_VI_01_PP', isSpeaking ? (1 - speechEnv) * 0.09 : 0);

        const smileAmt = isSpeaking ? 0.22 : 0.17;
        avatar.setMorph('AK_44_MouthSmileLeft', smileAmt);
        avatar.setMorph('AK_45_MouthSmileRight', smileAmt);
        avatar.setMorph('AK_19_EyeSquintLeft', smileAmt * 0.42);
        avatar.setMorph('AK_20_EyeSquintRight', smileAmt * 0.42);
        avatar.setMorph('AK_03_BrowInnerUp', isSpeaking ? 0.09 + 0.06 * Math.sin(timeSec * 2.8 + phaseOffset) : 0.03);

        // Conjugate eye gaze: both eyes ALWAYS track left/right symmetrically (eliminates crossed/walleyed NPC eyes)
        const gazeShift = Math.sin(timeSec * 0.72 + phaseOffset) * 0.095;
        const lookRight = Math.max(0, gazeShift);
        const lookLeft = Math.max(0, -gazeShift);
        avatar.setMorph('AK_13_EyeLookInLeft', lookRight);
        avatar.setMorph('AK_16_EyeLookOutRight', lookRight);
        avatar.setMorph('AK_14_EyeLookInRight', lookLeft);
        avatar.setMorph('AK_15_EyeLookOutLeft', lookLeft);

        if (spineBone) {
          const lean = isSpeaking ? 0.055 + Math.sin(timeSec * 1.4) * 0.018 : 0.02 + Math.sin(timeSec * 1.1) * 0.012;
          _nodQ.setFromAxisAngle(_nodAxis, lean);
          spineBone.quaternion.multiply(_nodQ);
        }

        if (headBone) {
          const nodAngle = isSpeaking
            ? Math.sin(timeSec * 3.2 + phaseOffset) * 0.06
            : Math.sin(timeSec * 2.1 + phaseOffset) * 0.045;
          const turnAngle = Math.sin(timeSec * 0.9 + (spec.talkOffset ?? 0)) * 0.075;
          _nodQ.setFromAxisAngle(_nodAxis, nodAngle);
          _turnQ.setFromAxisAngle(_turnAxis, turnAngle);
          headBone.quaternion.multiply(_nodQ).multiply(_turnQ);
        }

        if (rForearmBone && isSpeaking) {
          const gesture = (Math.sin(timeSec * 2.4 + phaseOffset) * 0.5 + 0.5) * 0.16;
          _gestQ.setFromAxisAngle(_gestAxis, gesture);
          rForearmBone.quaternion.multiply(_gestQ);
        }
        if (lForearmBone && isSpeaking) {
          const gestureL = (Math.cos(timeSec * 1.9 + phaseOffset) * 0.5 + 0.5) * 0.09;
          _gestQ.setFromAxisAngle(_gestAxis, -gestureL);
          lForearmBone.quaternion.multiply(_gestQ);
        }
      }
    },
    dispose() {
      animator.dispose();
      avatar.dispose();
      lowAnimator?.dispose();
      lowAvatar?.dispose();
    },
  };
}
