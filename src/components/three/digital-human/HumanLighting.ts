import * as THREE from 'three';
import type { HumanMaterialOptions } from './types';

const DEFAULT_OPTIONS: Required<HumanMaterialOptions> = {
  skinRoughness: 0.48,
  skinEnvMapIntensity: 0.68,
  clothingRoughness: 0.68,
  eyeRoughness: 0.12,
  hairAlphaTest: 0.16,
  maxAnisotropy: 8,
  enableSkinEnhancement: true,
};

/**
 * Tunes physically based material properties on scanned human GLB meshes
 * while preserving original baked albedo, normal, and roughness maps.
 * Avoids artificial orange self-emissive glow and plastic specular sheen.
 */
export function tuneHumanMaterials(
  root: THREE.Group,
  castShadow = true,
  receiveShadow = true,
  options?: HumanMaterialOptions
): void {
  const opts = { ...DEFAULT_OPTIONS, ...options };
  const aniso = Math.max(1, Math.min(8, opts.maxAnisotropy));
  const seen = new Set<THREE.Material>();

  root.traverse((object) => {
    const mesh = object as THREE.Mesh;
    if (!mesh.isMesh) return;

    mesh.castShadow = castShadow;
    mesh.receiveShadow = receiveShadow;

    const list = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    list.forEach((raw) => {
      if (seen.has(raw)) return;
      seen.add(raw);
      if (!(raw instanceof THREE.MeshStandardMaterial)) return;

      if (raw.map) raw.map.anisotropy = aniso;
      if (raw.normalMap) raw.normalMap.anisotropy = aniso;
      if (raw.roughnessMap) raw.roughnessMap.anisotropy = aniso;

      const name = (raw.name || '').toLowerCase();

      if (/glasses|lens|spectacle/.test(name)) {
        raw.transparent = true;
        raw.depthWrite = false;
        raw.roughness = 0.08;
        raw.metalness = 0.25;
        raw.envMapIntensity = 1.65;
        raw.opacity = Math.min(raw.opacity || 0.62, 0.62);
      } else if (/eye|cornea|iris|sclera/.test(name)) {
        raw.roughness = opts.eyeRoughness;
        raw.metalness = 0;
        raw.envMapIntensity = 1.35;
      } else if (/hair|lash|brow|opacity/.test(name) || (raw.transparent && !/glass/.test(name))) {
        raw.alphaTest = opts.hairAlphaTest;
        raw.side = THREE.DoubleSide;
        raw.roughness = Math.max(raw.roughness, 0.56);
        raw.metalness = 0.04;
        raw.envMapIntensity = 0.72;
      } else if (opts.enableSkinEnhancement && /skin|face|body|arm|hand|head|neck/.test(name)) {
        raw.roughness = raw.roughnessMap ? 1.0 : Math.max(raw.roughness, opts.skinRoughness);
        raw.metalness = 0;
        raw.envMapIntensity = opts.skinEnvMapIntensity;
        if (raw.normalScale) raw.normalScale.set(1.12, 1.12);
      } else if (/cloth|fabric|shirt|suit|pants|blazer|trouser|dress|shoe/.test(name)) {
        raw.roughness = raw.roughnessMap ? 1.0 : Math.max(raw.roughness, opts.clothingRoughness);
        raw.metalness = 0;
        raw.envMapIntensity = 0.52;
      }

      raw.needsUpdate = true;
    });
  });
}
