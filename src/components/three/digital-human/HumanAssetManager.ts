import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type {
  HumanAsset,
  HumanAssetValidation,
  HumanLodTier,
  LoadedHumanTemplate,
} from './types';

export const SHARED_ANIMATIONS_URL = '/models/digital-humans/animations/human-animations.glb';

export const HUMAN_ASSETS: Record<string, HumanAsset> = {
  architectMale: {
    id: 'architectMale',
    high: '/models/digital-humans/architect-male/high.glb',
    medium: '/models/digital-humans/architect-male/medium.glb',
    low: '/models/digital-humans/architect-male/low.glb',
  },
  designerFemale: {
    id: 'designerFemale',
    high: '/models/digital-humans/designer-female/high.glb',
    medium: '/models/digital-humans/designer-female/medium.glb',
    low: '/models/digital-humans/designer-female/low.glb',
  },
};

const loader = new GLTFLoader();
const templateCache = new Map<string, Promise<LoadedHumanTemplate>>();
const clipCache = new Map<string, Promise<THREE.AnimationClip[]>>();
const validationCache = new Map<string, Promise<HumanAssetValidation>>();

/**
 * Verifies a URL serves an actual binary glTF 2.0 `.glb` file (magic bytes "glTF").
 * Prevents Vite's SPA HTML fallback (200 OK text/html) from masquerading as a model.
 */
async function probeBinaryGlb(url: string): Promise<boolean> {
  try {
    const res = await fetch(url, {
      method: 'GET',
      headers: { Range: 'bytes=0-3' },
      cache: 'no-store',
    });
    if (!res.ok) return false;
    const ct = (res.headers.get('content-type') || '').toLowerCase();
    if (ct.includes('text/html')) return false;
    const buf = await res.arrayBuffer();
    if (buf.byteLength < 4) return false;
    const magic = new Uint8Array(buf, 0, 4);
    // ASCII "glTF" = 0x67 0x6C 0x54 0x46
    return magic[0] === 0x67 && magic[1] === 0x6c && magic[2] === 0x54 && magic[3] === 0x46;
  } catch {
    return false;
  }
}

export function getHumanAsset(id: string): HumanAsset {
  const asset = HUMAN_ASSETS[id];
  if (!asset) {
    throw new Error(`[HumanAssetManager] Unknown human asset: ${id}`);
  }
  return asset;
}

/** Checks which LOD tiers actually exist on disk as valid binary GLBs. */
export function validateHumanAssetAvailability(asset: HumanAsset): Promise<HumanAssetValidation> {
  const existing = validationCache.get(asset.id);
  if (existing) return existing;

  const task = (async (): Promise<HumanAssetValidation> => {
    const tiers: HumanLodTier[] = ['high', 'medium', 'low'];
    const checks = await Promise.all(tiers.map(async (tier) => [tier, await probeBinaryGlb(asset[tier])] as const));
    const availableTiers: Partial<Record<HumanLodTier, boolean>> = {};
    const missingUrls: string[] = [];
    checks.forEach(([tier, ok]) => {
      availableTiers[tier] = ok;
      if (!ok) missingUrls.push(asset[tier]);
    });
    const ready = Boolean(availableTiers.high || availableTiers.medium || availableTiers.low);
    return { id: asset.id, availableTiers, missingUrls, ready };
  })();

  validationCache.set(asset.id, task);
  return task;
}

/** Loads and caches a single GLB LOD template so cloning never re-downloads meshes/textures. */
export function loadHumanTemplate(url: string): Promise<LoadedHumanTemplate> {
  const cached = templateCache.get(url);
  if (cached) return cached;

  const promise = loader.loadAsync(url).then((gltf) => ({
    scene: gltf.scene,
    animations: gltf.animations ?? [],
    url,
  }));
  promise.catch(() => {
    templateCache.delete(url);
  });
  templateCache.set(url, promise);
  return promise;
}

/** Lazily loads the optional shared skeletal animation GLB if present as a valid binary GLB. */
export function loadSharedHumanAnimations(url = SHARED_ANIMATIONS_URL): Promise<THREE.AnimationClip[]> {
  const cached = clipCache.get(url);
  if (cached) return cached;

  const task = (async () => {
    const exists = await probeBinaryGlb(url);
    if (!exists) return [];
    const gltf = await loader.loadAsync(url);
    return gltf.animations ?? [];
  })().catch(() => {
    clipCache.delete(url);
    return [];
  });

  clipCache.set(url, task);
  return task;
}

/** Preloads validated primary (`high`) assets without blindly downloading all 3 tiers up front. */
export async function preloadHumanAssets(): Promise<HumanAssetValidation[]> {
  const validations = await Promise.all(
    Object.values(HUMAN_ASSETS).map((asset) => validateHumanAssetAvailability(asset))
  );
  await Promise.all(
    validations
      .filter((v) => v.ready)
      .map((v) => {
        const asset = HUMAN_ASSETS[v.id];
        const url = v.availableTiers.high ? asset.high : v.availableTiers.medium ? asset.medium : asset.low;
        return loadHumanTemplate(url).catch(() => null);
      })
  );
  return validations;
}

export function disposeHumanObject(root: THREE.Object3D): void {
  const seenGeo = new Set<THREE.BufferGeometry>();
  const seenMat = new Set<THREE.Material>();
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh) return;
    if (mesh.geometry && !seenGeo.has(mesh.geometry)) {
      seenGeo.add(mesh.geometry);
    }
    const list = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    list.forEach((m) => {
      if (m && !seenMat.has(m)) {
        seenMat.add(m);
        m.dispose();
      }
    });
  });
}

export function clearHumanAssetCache(): void {
  templateCache.clear();
  clipCache.clear();
  validationCache.clear();
}
