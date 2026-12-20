import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { RGBELoader } from 'three/examples/jsm/loaders/RGBELoader.js';
import { RectAreaLightUniformsLib } from 'three/examples/jsm/lights/RectAreaLightUniformsLib.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { StereoEffect } from 'three/examples/jsm/effects/StereoEffect.js';
import { gsap } from '../motion/gsap';
import { useReducedMotion } from '../motion/reducedMotion';
import { playTransitionSound } from '../motion/sound';
import { isLowBandwidth } from '../utils/network';
import { createArchitecturalMaterials, createResourceRegistry } from './three/materials';
import { loadFurnitureAssets } from './three/furniture';
import {
  HumanInstance,
  HumanPlacement,
  HumanTemplateSet,
  loadHeroHighAvatars,
  loadHumanTemplates,
  loadLowLodAvatars,
  spawnHumanInstance,
} from './three/humans';
import {
  FLOOR_HEIGHT,
  buildAllFloors,
  buildUrbanContextAndPlaza,
  clampInsidePosition,
} from './three/sceneBuilder';
import {
  buildArchitecturalGallery,
  BuiltArchitecturalGallery,
  clampGalleryPosition,
  GalleryMechanismState,
} from './three/galleryBuilder';
import {
  HumanSceneMountResult,
  STUDIO_HERO_DIGITAL_HUMANS,
  mountValidatedDigitalHumans,
} from './three/digital-human';
import { JABALPUR_EXHIBITS, JabalpurFilterCategory } from './three/jabalpurExperience';
import {
  BUILDING_FLOORS,
  BuildingKey,
  CAMPUS_BUILDINGS,
  CameraMode,
  ChandelierLevel,
  GalleryNavMode,
  LightingMode,
  MaquetteViewMode,
  WallLouverMode,
  WorldContext,
  WorldController,
  XRMode,
} from './three/worldContext';

interface Global3DProviderProps {
  activeSectionId: string;
  explorerInteractive: boolean;
  children: React.ReactNode;
}

export const Global3DProvider: React.FC<Global3DProviderProps> = ({
  activeSectionId,
  explorerInteractive,
  children,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const reduced = useReducedMotion();

  const [selectedBuilding, setSelectedBuilding] = useState<BuildingKey>('tower');
  const [selectedFloor, setSelectedFloor] = useState<number>(4); // F5 default
  const [cameraMode, setCameraMode] = useState<CameraMode>('exterior');
  const [lighting, setLighting] = useState<LightingMode>('evening');
  const [activeHotspotIdx, setActiveHotspotIdx] = useState<number>(0);
  const [autoTour, setAutoTour] = useState<boolean>(false);
  const [assetsReady, setAssetsReady] = useState<boolean>(false);
  const [webglFailed, setWebglFailed] = useState<boolean>(false);
  const [xrMode, setXrMode] = useState<XRMode>('none');
  const [xrStatus, setXrStatus] = useState<string | null>(null);

  const [galleryProgress, setGalleryProgressState] = useState<number>(0);
  const [chandelierLevel, setChandelierLevel] = useState<ChandelierLevel>('bright');
  const [fanSpeed, setFanSpeed] = useState<0 | 1 | 2>(1);
  const [tvChannel, setTvChannel] = useState<number>(0);
  const [wallMode, setWallMode] = useState<WallLouverMode>('auto');
  const [maquetteView, setMaquetteViewState] = useState<MaquetteViewMode>('walk');
  const [jabalpurFocusId, setJabalpurFocusState] = useState<string | null>(null);
  const [jabalpurCategory, setJabalpurCategoryState] = useState<JabalpurFilterCategory>('all');
  const [jabalpurCinematic, setJabalpurCinematicState] = useState<boolean>(false);
  const [navMode, setNavModeState] = useState<GalleryNavMode>('guided');
  const [moveSpeed, setMoveSpeedState] = useState<number>(1);

  const buildingRef = useRef<BuildingKey>(selectedBuilding);
  const xrModeRef = useRef<XRMode>(xrMode);
  const arVideoRef = useRef<HTMLVideoElement>(null);
  const arStreamRef = useRef<MediaStream | null>(null);
  const sectionRef = useRef(activeSectionId);
  const interactiveRef = useRef(explorerInteractive);
  const lightingRef = useRef(lighting);
  const maquetteViewRef = useRef<MaquetteViewMode>('walk');
  const jabalpurFocusRef = useRef<string | null>(null);
  const jabalpurCategoryRef = useRef<JabalpurFilterCategory>('all');
  const jabalpurCinematicRef = useRef<boolean>(false);
  const jabalpurCinematicTimeRef = useRef<number>(0);
  const navModeRef = useRef<GalleryNavMode>('guided');
  const moveSpeedRef = useRef<number>(1);
  buildingRef.current = selectedBuilding;
  xrModeRef.current = xrMode;
  sectionRef.current = activeSectionId;
  interactiveRef.current = explorerInteractive;
  lightingRef.current = lighting;
  maquetteViewRef.current = maquetteView;
  jabalpurFocusRef.current = jabalpurFocusId;
  jabalpurCategoryRef.current = jabalpurCategory;
  jabalpurCinematicRef.current = jabalpurCinematic;
  navModeRef.current = navMode;
  moveSpeedRef.current = moveSpeed;

  // Live zero-roll pose cache & Explore-mode inertial state (updated in rAF, zero React re-renders!)
  const liveGalleryPoseRef = useRef({
    pos: new THREE.Vector3(-1.2, 1.65, 22.6),
    yaw: 0,
    pitch: 0,
  });
  const exploreRef = useRef({
    targetPos: new THREE.Vector3(-1.2, 1.65, 22.6),
    targetYaw: 0,
    targetPitch: 0,
    vel: new THREE.Vector3(),
  });
  const activePointersRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const pinchDistRef = useRef<number | null>(null);
  const dragButtonRef = useRef<number>(0);
  const floorPlaneRef = useRef(new THREE.Plane(new THREE.Vector3(0, 1, 0), 0));
  const floorHitRef = useRef(new THREE.Vector3());

  // 6-shot zero-roll cinematic walkthrough curves for Section 02 Jabalpur Exhibition Gallery
  const jabalpurCineCurves = useMemo(() => {
    const pos = new THREE.CatmullRomCurve3(
      [
        new THREE.Vector3(1.09, 1.68, 8.8),   // 1. Wide establishing shot
        new THREE.Vector3(1.09, 1.98, 2.2),   // 2. Approach central architectural showcase
        new THREE.Vector3(2.65, 3.25, 0.35),  // 3. Reveal detailed scale model above glass rim
        new THREE.Vector3(1.65, 1.72, 1.65),  // 4. Left exhibition wall (Heritage Jabalpur)
        new THREE.Vector3(0.55, 1.72, 1.65),  // 5. Right exhibition wall (Modern & Contemporary)
        new THREE.Vector3(1.09, 1.65, 8.2),   // 6. Finish with wide gallery composition
      ],
      false,
      'centripetal'
    );
    const look = new THREE.CatmullRomCurve3(
      [
        new THREE.Vector3(1.09, 1.55, -2.5),
        new THREE.Vector3(1.09, 1.25, -2.5),
        new THREE.Vector3(1.09, 1.15, -2.5),
        new THREE.Vector3(-3.95, 2.35, 0.4),
        new THREE.Vector3(6.13, 2.35, 0.4),
        new THREE.Vector3(1.09, 1.58, -2.5),
      ],
      false,
      'centripetal'
    );
    return { pos, look };
  }, []);

  const jabalpurOrbitRef = useRef({
    theta: 0.0,
    phi: 1.02,
    radius: 4.15,
    targetTheta: 0.0,
    targetPhi: 1.02,
    targetRadius: 4.15,
  });
  const pointerDownPosRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const jabalpurFocusVec = useRef(new THREE.Vector3(1.09, 1.15, -2.5));
  const jabalpurRaycaster = useRef(new THREE.Raycaster());
  const jabalpurPointerNdc = useRef(new THREE.Vector2());

  const maquetteOrbitRef = useRef({
    theta: 0.0,
    phi: 1.18,
    radius: 7.4,
    targetTheta: 0.0,
    targetPhi: 1.18,
    targetRadius: 7.4,
  });

  const targetGalleryProgressRef = useRef(0);
  const smoothGalleryProgressRef = useRef(0);
  const galleryLookRef = useRef({
    yaw: 0,
    pitch: 0,
    targetYaw: 0,
    targetPitch: 0,
    latOffset: 0,
    targetLatOffset: 0,
  });
  const mechRef = useRef<GalleryMechanismState>({
    chandelierLevel: 'bright',
    fanSpeed: 1,
    tvChannel: 0,
    wallMode: 'auto',
  });
  mechRef.current = { chandelierLevel, fanSpeed, tvChannel, wallMode };

  const warpFlashRef = useRef<HTMLDivElement>(null);

  const viewportElRef = useRef<HTMLElement | null>(null);
  const pinElsRef = useRef<Map<number, HTMLElement>>(new Map());

  const cameraStateRef = useRef({
    mode: 'exterior' as CameraMode,
    floor: 4,
    orbitTheta: 0.52,
    orbitPhi: 1.12,
    orbitRadius: 58,
    targetOrbitTheta: 0.52,
    targetOrbitPhi: 1.12,
    targetOrbitRadius: 58,
    insideX: -2.0,
    insideY: 4 * FLOOR_HEIGHT + 1.68,
    insideZ: 2.8,
    insideYaw: -2.05,
    insidePitch: -0.05,
    targetInsideX: -2.0,
    targetInsideY: 4 * FLOOR_HEIGHT + 1.68,
    targetInsideZ: 2.8,
    targetInsideYaw: -2.05,
    targetInsidePitch: -0.05,
    camPos: new THREE.Vector3(-1.2, 1.66, 22.8),
    lookAt: new THREE.Vector3(-1.2, 1.64, 12.6),
    currentShiftX: 0,
    currentShiftY: 0,
  });

  const keysPressedRef = useRef<Set<string>>(new Set());
  const draggingRef = useRef<{ active: boolean; x: number; y: number }>({
    active: false,
    x: 0,
    y: 0,
  });

  const sceneHandlesRef = useRef<{
    scene: THREE.Scene;
    renderer: THREE.WebGLRenderer;
    stereo: StereoEffect;
    floorGroups: THREE.Group[];
    floorCeilings: THREE.Group[];
    floorHighlights: THREE.Mesh[];
    villaGroup: THREE.Group;
    villaRoofGroup: THREE.Group;
    villaHighlight: THREE.Mesh;
    commercialFloorGroups: THREE.Group[];
    commercialCeilings: THREE.Group[];
    commercialHighlights: THREE.Mesh[];
    interiorLight: THREE.PointLight;
    sunLight: THREE.DirectionalLight;
    hemiLight: THREE.HemisphereLight;
    ambientLight: THREE.AmbientLight;
    bloomPass: UnrealBloomPass;
    hdrTex: THREE.DataTexture | null;
    hdrReady: boolean;
    gallery?: BuiltArchitecturalGallery;
    camera?: THREE.PerspectiveCamera;
  } | null>(null);

  const syncFloorSeparation = useCallback(
    (floorIdx: number, mode: CameraMode, building: BuildingKey = buildingRef.current) => {
      const handles = sceneHandlesRef.current;
      if (!handles) return;

      const meta = CAMPUS_BUILDINGS[building];
      const lightTargetY =
        mode === 'exploded' ? floorIdx * (FLOOR_HEIGHT + 2.6) + 3.2 : floorIdx * FLOOR_HEIGHT + 3.2;
      if (reduced) {
        handles.interiorLight.position.set(meta.center[0], lightTargetY, meta.center[2]);
      } else {
        gsap.to(handles.interiorLight.position, {
          x: meta.center[0],
          y: lightTargetY,
          z: meta.center[2],
          duration: 0.7,
          ease: 'glide',
        });
      }

      // 1) Main 10-Story Tower floors
      handles.floorGroups.forEach((grp, idx) => {
        const baseY = idx * FLOOR_HEIGHT;
        let targetY = baseY;
        if (building === 'tower') {
          if (mode === 'exploded') {
            targetY = idx * (FLOOR_HEIGHT + 2.6);
          } else if (mode === 'cutaway' || mode === 'inside') {
            const liftOffset = idx > floorIdx ? 24 + (idx - floorIdx) * 2.5 : 0;
            targetY = baseY + liftOffset;
          }
        }
        const ceiling = handles.floorCeilings[idx];
        if (ceiling) {
          if (building !== 'tower') ceiling.visible = true;
          else if (mode === 'exploded') ceiling.visible = false;
          else if (mode === 'cutaway') ceiling.visible = idx !== floorIdx;
          else ceiling.visible = true;
        }
        const highlight = handles.floorHighlights[idx];
        if (highlight) {
          highlight.visible =
            building === 'tower' && (mode === 'cutaway' || mode === 'exploded') && idx === floorIdx;
        }
        if (reduced) {
          grp.position.y = targetY;
          grp.visible = !(building === 'tower' && mode === 'inside' && idx > floorIdx);
        } else {
          grp.visible = true;
          gsap.to(grp.position, { y: targetY, duration: 0.85, ease: 'glide' });
        }
      });

      // 2) Building B2: Courtyard Villa roof lifts open cleanly in Cutaway / Exploded / Inside
      const liftVilla =
        building === 'villa' && (mode === 'cutaway' || mode === 'exploded' || mode === 'inside');
      handles.villaHighlight.visible = building === 'villa' && (mode === 'cutaway' || mode === 'exploded');
      if (reduced) {
        handles.villaRoofGroup.position.y = liftVilla ? 10.5 : 0;
      } else {
        gsap.to(handles.villaRoofGroup.position, { y: liftVilla ? 10.5 : 0, duration: 0.85, ease: 'glide' });
      }

      // 3) Building B3: Commercial Atrium HQ floor plates
      handles.commercialFloorGroups.forEach((cGrp, ci) => {
        const baseY = ci * FLOOR_HEIGHT;
        let targetY = baseY;
        if (building === 'commercial') {
          if (mode === 'exploded') {
            targetY = ci * (FLOOR_HEIGHT + 2.4);
          } else if (mode === 'cutaway' || mode === 'inside') {
            targetY = baseY + (ci > floorIdx ? 16 + (ci - floorIdx) * 2.2 : 0);
          }
        }
        const cCeil = handles.commercialCeilings[ci];
        if (cCeil) {
          cCeil.visible =
            building !== 'commercial' ? true : mode === 'exploded' ? false : mode === 'cutaway' ? ci !== floorIdx : true;
        }
        const cRing = handles.commercialHighlights[ci];
        if (cRing) {
          cRing.visible =
            building === 'commercial' && (mode === 'cutaway' || mode === 'exploded') && ci === floorIdx;
        }
        if (reduced) {
          cGrp.position.y = targetY;
        } else {
          gsap.to(cGrp.position, { y: targetY, duration: 0.85, ease: 'glide' });
        }
      });
    },
    [reduced]
  );

  const setGalleryProgress = useCallback((p: number) => {
    const clamped = Math.max(0, Math.min(1, p));
    // Reset user look offsets cleanly when switching between studio locations so tilt never carries over!
    if (Math.abs(clamped - targetGalleryProgressRef.current) > 0.08 && !draggingRef.current.active) {
      galleryLookRef.current.targetYaw = 0;
      galleryLookRef.current.targetPitch = 0;
      galleryLookRef.current.targetLatOffset = 0;
    }
    targetGalleryProgressRef.current = clamped;
    setGalleryProgressState(clamped);
  }, []);

  const cycleChandelier = useCallback(() => {
    setChandelierLevel((prev) => (prev === 'bright' ? 'dim' : prev === 'dim' ? 'off' : 'bright'));
  }, []);

  const cycleFanSpeed = useCallback(() => {
    setFanSpeed((prev) => (prev === 1 ? 2 : prev === 2 ? 0 : 1));
  }, []);

  const nextTvChannel = useCallback(() => {
    setTvChannel((prev) => (prev + 1) % 4);
  }, []);

  const cycleWallMode = useCallback(() => {
    setWallMode((prev) => (prev === 'auto' ? 'open' : prev === 'open' ? 'closed' : 'auto'));
  }, []);

  const setMaquetteView = useCallback((mode: MaquetteViewMode) => {
    maquetteViewRef.current = mode;
    setMaquetteViewState(mode);
    if (mode !== 'walk') {
      const o = maquetteOrbitRef.current;
      if (mode === 'orbit' && Math.abs(o.targetTheta) < 0.001 && Math.abs(o.targetPhi - 1.18) < 0.001) {
        o.targetRadius = 7.4;
      }
    }
  }, []);

  const setMaquetteAngle = useCallback((theta: number, phi: number, radius?: number) => {
    maquetteViewRef.current = 'orbit';
    setMaquetteViewState('orbit');
    const o = maquetteOrbitRef.current;
    o.targetTheta = theta;
    o.targetPhi = THREE.MathUtils.clamp(phi, 0.18, 1.38);
    if (radius !== undefined) {
      o.targetRadius = THREE.MathUtils.clamp(radius, 3.6, 8.6);
    }
  }, []);

  const setNavMode = useCallback((mode: GalleryNavMode) => {
    if (mode === 'explore') {
      // Preserve exact live camera position & orientation — ZERO jump or reset!
      const live = liveGalleryPoseRef.current;
      exploreRef.current.targetPos.copy(live.pos);
      exploreRef.current.targetYaw = live.yaw;
      exploreRef.current.targetPitch = live.pitch;
      exploreRef.current.vel.set(0, 0, 0);
      jabalpurCinematicRef.current = false;
      setJabalpurCinematicState(false);
    } else {
      galleryLookRef.current.targetYaw = 0;
      galleryLookRef.current.targetPitch = 0;
      galleryLookRef.current.targetLatOffset = 0;
    }
    navModeRef.current = mode;
    setNavModeState(mode);
  }, []);

  const setMoveSpeed = useCallback((speed: number) => {
    const clamped = THREE.MathUtils.clamp(speed, 0.5, 1.8);
    moveSpeedRef.current = clamped;
    setMoveSpeedState(clamped);
  }, []);

  const recenterGalleryCamera = useCallback(() => {
    if (navModeRef.current === 'explore') {
      exploreRef.current.targetPitch = 0;
      exploreRef.current.targetPos.y = 1.65;
    } else {
      galleryLookRef.current.targetYaw = 0;
      galleryLookRef.current.targetPitch = 0;
    }
  }, []);

  const resetGalleryView = useCallback(() => {
    jabalpurFocusRef.current = null;
    setJabalpurFocusState(null);
    jabalpurCinematicRef.current = false;
    setJabalpurCinematicState(false);
    maquetteViewRef.current = 'walk';
    setMaquetteViewState('walk');
    navModeRef.current = 'guided';
    setNavModeState('guided');
    galleryLookRef.current.targetYaw = 0;
    galleryLookRef.current.targetPitch = 0;
    galleryLookRef.current.targetLatOffset = 0;
    sceneHandlesRef.current?.gallery?.setJabalpurHighlight(null, jabalpurCategoryRef.current);
  }, []);

  const setJabalpurCinematic = useCallback((active: boolean) => {
    jabalpurCinematicRef.current = active;
    setJabalpurCinematicState(active);
    if (active) {
      jabalpurCinematicTimeRef.current = 0;
      jabalpurFocusRef.current = null;
      setJabalpurFocusState(null);
      sceneHandlesRef.current?.gallery?.setJabalpurHighlight(null, jabalpurCategoryRef.current);
    }
  }, []);

  const setJabalpurFocus = useCallback((id: string | null) => {
    if (id && jabalpurCinematicRef.current) {
      jabalpurCinematicRef.current = false;
      setJabalpurCinematicState(false);
    }
    jabalpurFocusRef.current = id;
    setJabalpurFocusState(id);
    if (id) {
      const ex = JABALPUR_EXHIBITS.find((e) => e.id === id);
      if (ex) {
        jabalpurOrbitRef.current.targetTheta = ex.orbitTheta;
        jabalpurOrbitRef.current.targetPhi = ex.orbitPhi;
        jabalpurOrbitRef.current.targetRadius = ex.orbitRadius;
      }
    }
    sceneHandlesRef.current?.gallery?.setJabalpurHighlight(id, jabalpurCategoryRef.current);
  }, []);

  const setJabalpurCategory = useCallback((cat: JabalpurFilterCategory) => {
    jabalpurCategoryRef.current = cat;
    setJabalpurCategoryState(cat);
    sceneHandlesRef.current?.gallery?.setJabalpurHighlight(jabalpurFocusRef.current, cat);
  }, []);

  const zoomMaquetteBy = useCallback((delta: number) => {
    const o = maquetteOrbitRef.current;
    o.targetRadius = THREE.MathUtils.clamp(o.targetRadius + delta, 3.6, 8.6);
  }, []);

  // Physically plausible Morning / Afternoon / Evening / Night lighting presets (restrained bloom, zero neon wash)
  useEffect(() => {
    const handles = sceneHandlesRef.current;
    if (!handles) return;

    if (lighting === 'morning') {
      handles.scene.fog = new THREE.FogExp2(0x1f2833, 0.0034);
      handles.sunLight.color.setHex(0xfff1dc);
      handles.sunLight.intensity = 2.65;
      handles.sunLight.position.set(36, 32, 28);
      handles.hemiLight.color.setHex(0xd6e6f8);
      handles.hemiLight.groundColor.setHex(0x52463c);
      handles.hemiLight.intensity = 1.25;
      handles.ambientLight.intensity = 0.48;
      handles.scene.backgroundIntensity = 0.88;
      handles.scene.environmentIntensity = 0.92;
      handles.bloomPass.strength = 0.14;
      if (!handles.hdrReady) handles.scene.background = new THREE.Color(0x1d2632);
    } else if (lighting === 'afternoon') {
      handles.scene.fog = new THREE.FogExp2(0x222933, 0.003);
      handles.sunLight.color.setHex(0xfffaf2);
      handles.sunLight.intensity = 3.05;
      handles.sunLight.position.set(16, 56, 22);
      handles.hemiLight.color.setHex(0xdde8f5);
      handles.hemiLight.groundColor.setHex(0x574c42);
      handles.hemiLight.intensity = 1.35;
      handles.ambientLight.intensity = 0.52;
      handles.scene.backgroundIntensity = 0.96;
      handles.scene.environmentIntensity = 1.02;
      handles.bloomPass.strength = 0.12;
      if (!handles.hdrReady) handles.scene.background = new THREE.Color(0x232d3b);
    } else if (lighting === 'evening') {
      handles.scene.fog = new THREE.FogExp2(0x12151e, 0.0044);
      handles.sunLight.color.setHex(0xffd2a4);
      handles.sunLight.intensity = 2.15;
      handles.sunLight.position.set(34, 24, 26);
      handles.hemiLight.color.setHex(0x9fb2cc);
      handles.hemiLight.groundColor.setHex(0x241d19);
      handles.hemiLight.intensity = 0.98;
      handles.ambientLight.intensity = 0.42;
      handles.scene.backgroundIntensity = 0.52;
      handles.scene.environmentIntensity = 0.72;
      handles.bloomPass.strength = 0.22;
      if (!handles.hdrReady) handles.scene.background = new THREE.Color(0x0c1018);
    } else {
      handles.scene.fog = new THREE.FogExp2(0x04060b, 0.0052);
      handles.sunLight.color.setHex(0x9ec6f5);
      handles.sunLight.intensity = 1.15;
      handles.sunLight.position.set(-24, 44, 22);
      handles.hemiLight.color.setHex(0x4a5e82);
      handles.hemiLight.groundColor.setHex(0x0d0d12);
      handles.hemiLight.intensity = 0.68;
      handles.ambientLight.intensity = 0.32;
      handles.scene.backgroundIntensity = 0.22;
      handles.scene.environmentIntensity = 0.48;
      handles.bloomPass.strength = 0.28;
      if (!handles.hdrReady) handles.scene.background = new THREE.Color(0x03050a);
    }
  }, [lighting]);

  const enterFloor = useCallback(
    (
      level: number,
      mode: CameraMode = 'cutaway',
      hotspotIndex = 0,
      buildingOverride?: BuildingKey
    ) => {
      const targetBuilding = buildingOverride ?? buildingRef.current;
      const meta = CAMPUS_BUILDINGS[targetBuilding];
      const clampedLevel = Math.max(0, Math.min(meta.levels.length - 1, level));
      const spec = meta.levels[clampedLevel] ?? meta.levels[0];
      const hs = spec.hotspots[hotspotIndex] ?? spec.hotspots[0];

      if (buildingOverride) {
        buildingRef.current = buildingOverride;
        setSelectedBuilding(buildingOverride);
      }
      setSelectedFloor(clampedLevel);
      setCameraMode(mode);
      setActiveHotspotIdx(hotspotIndex);

      const st = cameraStateRef.current;
      const modeChanged = st.mode !== mode || st.floor !== clampedLevel;
      st.mode = mode;
      st.floor = clampedLevel;

      if (mode === 'exterior') {
        st.targetOrbitRadius = meta.exteriorRadius;
        st.targetOrbitPhi = 1.12;
        if (targetBuilding === 'commercial') st.targetOrbitTheta = -0.52;
        else if (targetBuilding === 'villa') st.targetOrbitTheta = 0.54;
      } else if (mode === 'exploded') {
        st.targetOrbitRadius = meta.explodedRadius;
        st.targetOrbitPhi = 1.05;
      } else if (mode === 'cutaway') {
        st.targetOrbitRadius = meta.cutawayRadius;
        st.targetOrbitPhi = 0.9;
        if (targetBuilding === 'commercial') st.targetOrbitTheta = -0.46;
        else st.targetOrbitTheta = 0.45;
      } else {
        st.targetInsideX = hs.pos[0];
        st.targetInsideY = spec.elevationM + 1.68;
        st.targetInsideZ = hs.pos[1];
        st.targetInsideYaw = hs.yaw;
        st.targetInsidePitch = hs.pitch;

        if (modeChanged) {
          st.insideX = hs.pos[0];
          st.insideY = spec.elevationM + 1.68;
          st.insideZ = hs.pos[1];
          st.camPos.set(hs.pos[0], spec.elevationM + 1.68, hs.pos[1]);
        }
      }

      syncFloorSeparation(clampedLevel, mode, targetBuilding);
    },
    [syncFloorSeparation]
  );

  const selectBuilding = useCallback(
    (building: BuildingKey) => {
      setAutoTour(false);
      const defaultFloor = building === 'tower' ? 4 : 0;
      const keepMode: CameraMode = cameraStateRef.current.mode === 'inside' ? 'cutaway' : cameraStateRef.current.mode;
      enterFloor(defaultFloor, keepMode, 0, building);
    },
    [enterFloor]
  );

  const xrSessionRef = useRef<XRSession | null>(null);

  const exitXR = useCallback(() => {
    if (xrSessionRef.current) {
      const s = xrSessionRef.current;
      xrSessionRef.current = null;
      void s.end().catch(() => {});
    }
    if (arStreamRef.current) {
      arStreamRef.current.getTracks().forEach((tr) => tr.stop());
      arStreamRef.current = null;
    }
    if (arVideoRef.current) {
      arVideoRef.current.srcObject = null;
    }
    const handles = sceneHandlesRef.current;
    if (handles) {
      handles.renderer.setAnimationLoop(null);
      handles.renderer.xr.enabled = false;
      handles.renderer.setClearColor(0x070a12, 1);
      handles.renderer.setViewport(0, 0, window.innerWidth, Math.max(window.innerHeight, 1));
      handles.renderer.setScissorTest(false);
      if (handles.hdrTex) {
        handles.scene.background = handles.hdrTex;
      } else {
        handles.scene.background = new THREE.Color(0x0c1018);
      }
      handles.scene.fog = new THREE.FogExp2(0x12151e, 0.0044);
    }
    xrModeRef.current = 'none';
    setXrMode('none');
    setXrStatus(null);
  }, []);

  const enterVR = useCallback(async () => {
    if (xrModeRef.current === 'vr') {
      exitXR();
      return;
    }
    if (xrModeRef.current === 'ar') exitXR();

    setAutoTour(false);
    const meta = CAMPUS_BUILDINGS[buildingRef.current];
    const tgtLevel = Math.min(cameraStateRef.current.floor, meta.levels.length - 1);
    enterFloor(tgtLevel, 'inside', 0);

    const handles = sceneHandlesRef.current;
    if (handles && typeof navigator !== 'undefined' && navigator.xr?.isSessionSupported) {
      try {
        const supported = await navigator.xr.isSessionSupported('immersive-vr');
        if (supported) {
          const session = await navigator.xr.requestSession('immersive-vr', {
            optionalFeatures: ['local-floor', 'bounded-floor'],
          });
          xrSessionRef.current = session;
          handles.renderer.xr.enabled = true;
          await handles.renderer.xr.setSession(session);
          if (handles.camera) {
            handles.renderer.setAnimationLoop(() => {
              handles.renderer.render(handles.scene, handles.camera!);
            });
          }
          session.addEventListener('end', () => {
            exitXR();
          });
          xrModeRef.current = 'vr';
          setXrMode('vr');
          setXrStatus('WebXR Headset');
          return;
        }
      } catch {
        // Fall cleanly to live Stereoscopic Dual-Lens VR
      }
    }

    xrModeRef.current = 'vr';
    setXrMode('vr');
    setXrStatus('Dual-Lens Stereo VR (1.68m Walk)');
  }, [enterFloor, exitXR]);

  const enterAR = useCallback(async () => {
    if (xrModeRef.current === 'ar') {
      exitXR();
      return;
    }
    if (xrModeRef.current === 'vr') exitXR();

    setAutoTour(false);
    const meta = CAMPUS_BUILDINGS[buildingRef.current];
    const tgtLevel = Math.min(cameraStateRef.current.floor, meta.levels.length - 1);
    if (cameraStateRef.current.mode === 'inside') {
      enterFloor(tgtLevel, 'cutaway', 0);
    }

    const handles = sceneHandlesRef.current;
    if (handles && typeof navigator !== 'undefined' && navigator.xr?.isSessionSupported) {
      try {
        const supported = await navigator.xr.isSessionSupported('immersive-ar');
        if (supported) {
          const session = await navigator.xr.requestSession('immersive-ar', {
            optionalFeatures: ['local-floor', 'hit-test'],
          });
          xrSessionRef.current = session;
          handles.renderer.xr.enabled = true;
          await handles.renderer.xr.setSession(session);
          if (handles.camera) {
            handles.renderer.setAnimationLoop(() => {
              handles.renderer.render(handles.scene, handles.camera!);
            });
          }
          session.addEventListener('end', () => {
            exitXR();
          });
          xrModeRef.current = 'ar';
          setXrMode('ar');
          setXrStatus('WebXR Spatial AR');
          return;
        }
      } catch {
        // Fallback smoothly to Live Camera Tabletop AR
      }
    }

    xrModeRef.current = 'ar';
    setXrMode('ar');
    if (typeof navigator !== 'undefined' && navigator.mediaDevices?.getUserMedia) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: 'environment' } },
          audio: false,
        });
        arStreamRef.current = stream;
        if (arVideoRef.current) {
          arVideoRef.current.srcObject = stream;
          void arVideoRef.current.play().catch(() => {});
        }
        setXrStatus('Live Camera AR · Drag to Orbit · Click Floors to Open');
        return;
      } catch {
        // Camera unavailable / permission denied -> clean dark tabletop preview
      }
    }
    setXrStatus('AR Tabletop Studio · Drag to Rotate & Slice Floors');
  }, [enterFloor, exitXR]);

  // Auto-restack campus intact & exit active XR when leaving #building-3d
  useEffect(() => {
    const isInteractiveStage = activeSectionId === 'building-3d' && explorerInteractive;
    if (!isInteractiveStage) {
      if (xrModeRef.current !== 'none') {
        exitXR();
      }
      if (cameraStateRef.current.mode === 'inside') {
        setCameraMode('cutaway');
        cameraStateRef.current.mode = 'cutaway';
      }
      syncFloorSeparation(cameraStateRef.current.floor, 'exterior', buildingRef.current);
    } else {
      syncFloorSeparation(cameraStateRef.current.floor, cameraStateRef.current.mode, buildingRef.current);
    }
  }, [activeSectionId, explorerInteractive, exitXR, syncFloorSeparation]);

  // Auto Cinematic Tour
  useEffect(() => {
    if (!autoTour) return;
    const sequence: Array<{ floor: number; mode: CameraMode; theta: number }> = [
      { floor: 4, mode: 'exterior', theta: 0.65 },
      { floor: 4, mode: 'exploded', theta: 0.88 },
      { floor: 4, mode: 'cutaway', theta: 0.52 },
      { floor: 2, mode: 'cutaway', theta: -0.62 },
      { floor: 9, mode: 'cutaway', theta: 0.45 },
    ];
    let step = 0;
    const runStep = () => {
      const s = sequence[step];
      const maxLvl = Math.max(0, CAMPUS_BUILDINGS[buildingRef.current].levels.length - 1);
      enterFloor(Math.min(s.floor, maxLvl), s.mode, 0);
      cameraStateRef.current.targetOrbitTheta = s.theta;
      playTransitionSound();
      step = (step + 1) % sequence.length;
    };
    runStep();
    const timer = window.setInterval(runStep, 4600);
    return () => window.clearInterval(timer);
  }, [autoTour, enterFloor]);

  const walkStep = useCallback((forwardDelta: number, rightDelta: number) => {
    const st = cameraStateRef.current;
    if (st.mode !== 'inside') return;
    const fx = Math.sin(st.targetInsideYaw);
    const fz = Math.cos(st.targetInsideYaw);
    const rx = -Math.cos(st.targetInsideYaw);
    const rz = Math.sin(st.targetInsideYaw);

    const nextX = st.targetInsideX + fx * forwardDelta + rx * rightDelta;
    const nextZ = st.targetInsideZ + fz * forwardDelta + rz * rightDelta;
    const [clampedX, clampedZ] = clampInsidePosition(
      st.floor,
      nextX,
      nextZ,
      buildingRef.current
    );
    st.targetInsideX = clampedX;
    st.targetInsideZ = clampedZ;
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        document.activeElement &&
        ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement.tagName)
      ) {
        return;
      }
      const inGallery = sectionRef.current === 'experience' || sectionRef.current === '';
      if (!inGallery && cameraStateRef.current.mode !== 'inside') return;
      const key = e.key.toLowerCase();
      if (key === 'escape') {
        if (jabalpurFocusRef.current !== null) {
          jabalpurFocusRef.current = null;
          setJabalpurFocusState(null);
          sceneHandlesRef.current?.gallery?.setJabalpurHighlight(null, jabalpurCategoryRef.current);
        }
        if (jabalpurCinematicRef.current) {
          jabalpurCinematicRef.current = false;
          setJabalpurCinematicState(false);
        }
        if (maquetteViewRef.current !== 'walk') {
          maquetteViewRef.current = 'walk';
          setMaquetteViewState('walk');
        }
        return;
      }
      if (['w', 'a', 's', 'd', 'q', 'e', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(key)) {
        if (inGallery && (key === 'arrowup' || key === 'arrowdown' || key === 'arrowleft' || key === 'arrowright')) {
          e.preventDefault();
        }
        keysPressedRef.current.add(key);
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keysPressedRef.current.delete(e.key.toLowerCase());
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, []);

  // Build Single Persistent Full-Screen 3D Metropolis
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
      });
      renderer.setClearColor(0x070a12, 1);
    } catch {
      setWebglFailed(true);
      return;
    }

    const w0 = window.innerWidth;
    const h0 = Math.max(window.innerHeight, 1);
    const maxDpr = Math.min(window.devicePixelRatio || 1, 1.5);
    let currentDpr = maxDpr;
    renderer.setPixelRatio(currentDpr);
    renderer.setSize(w0, h0, false);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    RectAreaLightUniformsLib.init();
    const maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x070a12, 0.0048);
    scene.background = new THREE.Color(0x070a12);
    scene.backgroundBlurriness = 0.03;
    scene.backgroundIntensity = 0.42;

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    let envRT = pmremGenerator.fromScene(roomEnv, 0.04);
    scene.environment = envRT.texture;
    scene.environmentIntensity = 0.68;
    roomEnv.dispose();

    // Permanent Zero-Roll Hierarchical Architectural Camera Rig:
    // CameraRoot (position only) -> YawController (Y only) -> PitchController (X only) -> Camera (projection only, roll = 0)
    const cameraRoot = new THREE.Group();
    const yawController = new THREE.Group();
    const pitchController = new THREE.Group();
    const camera = new THREE.PerspectiveCamera(46, w0 / h0, 0.35, 210);
    cameraRoot.rotation.set(0, 0, 0);
    yawController.rotation.order = 'YXZ';
    pitchController.rotation.order = 'YXZ';
    camera.rotation.order = 'YXZ';
    camera.position.set(0, 0, 0);
    camera.rotation.set(0, 0, 0);
    camera.up.set(0, 1, 0);
    cameraRoot.add(yawController);
    yawController.add(pitchController);
    pitchController.add(camera);
    scene.add(cameraRoot);

    const PITCH_LIMIT_RAD = THREE.MathUtils.degToRad(38); // Comfortable ±38° 3D ceiling-to-floor vertical view
    const rigState = { yaw: 0, pitch: 0 };
    let galleryNeedsSnap = true;

    const lerpAngle = (current: number, target: number, alpha: number) => {
      let diff = (target - current) % (Math.PI * 2);
      if (diff > Math.PI) diff -= Math.PI * 2;
      if (diff < -Math.PI) diff += Math.PI * 2;
      return current + diff * alpha;
    };

    const extractYawPitch = (from: THREE.Vector3, to: THREE.Vector3) => {
      const dx = to.x - from.x;
      const dy = to.y - from.y;
      const dz = to.z - from.z;
      const horiz = Math.hypot(dx, dz);
      // Local camera looks down -Z -> yaw = atan2(-dx, -dz)
      const yaw = horiz > 1e-4 ? Math.atan2(-dx, -dz) : rigState.yaw;
      const pitch = Math.atan2(dy, Math.max(1e-4, horiz));
      return { yaw, pitch };
    };

    const applyRig = (
      pos: THREE.Vector3,
      yaw: number,
      pitch: number,
      minPitch: number,
      maxPitch: number
    ) => {
      cameraRoot.position.copy(pos);
      cameraRoot.rotation.set(0, 0, 0);
      yawController.rotation.set(0, yaw, 0);
      pitchController.rotation.set(THREE.MathUtils.clamp(pitch, minPitch, maxPitch), 0, 0);
      camera.position.set(0, 0, 0);
      camera.rotation.set(0, 0, 0);
      camera.up.set(0, 1, 0);
    };

    const stereo = new StereoEffect(renderer);
    stereo.setEyeSeparation(0.064);

    const composer = new EffectComposer(renderer);
    composer.setPixelRatio(currentDpr);
    const renderPass = new RenderPass(scene, camera);
    const bloomPass = new UnrealBloomPass(new THREE.Vector2(w0, h0), 0.36, 0.52, 0.94);
    const outputPass = new OutputPass();
    composer.addPass(renderPass);
    composer.addPass(bloomPass);
    composer.addPass(outputPass);

    const registry = createResourceRegistry();

    const ambientLight = new THREE.AmbientLight(0xffe8d6, 0.55);
    scene.add(ambientLight);

    const hemiLight = new THREE.HemisphereLight(0x8899bb, 0x161214, 1.05);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight(0xffb878, 2.1);
    sunLight.position.set(28, 42, 24);
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.set(1024, 1024);
    sunLight.shadow.bias = -0.0002;
    sunLight.shadow.normalBias = 0.035;
    sunLight.shadow.radius = 2;
    sunLight.shadow.camera.near = 2;
    sunLight.shadow.camera.far = 110;
    sunLight.shadow.camera.left = -34;
    sunLight.shadow.camera.right = 34;
    sunLight.shadow.camera.top = 46;
    sunLight.shadow.camera.bottom = -22;
    scene.add(sunLight);

    const interiorLight = new THREE.PointLight(0xffbe7b, 8.0, 24, 1.35);
    interiorLight.position.set(0, 4 * FLOOR_HEIGHT + 3.2, 0.5);
    scene.add(interiorLight);

    const mats = createArchitecturalMaterials(registry);
    mats.applyAnisotropy(maxAniso);
    const humanPlacements: HumanPlacement[] = [];
    let activeHumans: HumanInstance[] = [];
    let galleryHumans: HumanInstance[] = [];
    let digitalHumanMount: HumanSceneMountResult | null = null;
    let loadedHumanTemplates: HumanTemplateSet | null = null;
    let elevators: THREE.Group[] = [];
    let disposed = false;

    // Build 5-Stage Architectural Gallery + Spiral Galaxy ONCE
    const gallery = buildArchitecturalGallery(mats, registry, {});
    mats.applyAnisotropy(maxAniso);
    scene.add(gallery.root);
    scene.add(gallery.starfieldPoints);

    // Build ground urban campus ONCE (static real-world context, zero Reflector frame-drop!)
    const urban = buildUrbanContextAndPlaza(mats, registry, humanPlacements);
    const groundGroup = urban.groundGroup;
    elevators = urban.elevators;
    scene.add(groundGroup);

    const plazaPedestrianSpecs = humanPlacements.filter((h) => h.floorIndex === -1);

    let built = buildAllFloors(mats, registry, {}, humanPlacements);
    built.floorGroups.forEach((g) => scene.add(g));
    scene.add(built.villaGroup);
    built.commercialFloorGroups.forEach((g) => scene.add(g));

    sceneHandlesRef.current = {
      scene,
      renderer,
      stereo,
      floorGroups: built.floorGroups,
      floorCeilings: built.floorCeilings,
      floorHighlights: built.floorHighlights,
      villaGroup: built.villaGroup,
      villaRoofGroup: built.villaRoofGroup,
      villaHighlight: built.villaHighlight,
      commercialFloorGroups: built.commercialFloorGroups,
      commercialCeilings: built.commercialCeilings,
      commercialHighlights: built.commercialHighlights,
      interiorLight,
      sunLight,
      hemiLight,
      ambientLight,
      bloomPass,
      hdrTex: null,
      hdrReady: false,
      gallery,
      camera,
    };
    syncFloorSeparation(selectedFloor, cameraMode, selectedBuilding);

    const lowNet = isLowBandwidth();
    if (!lowNet) {
      const rgbe = new RGBELoader();
      rgbe.load(
        '/textures/sky_twilight.hdr',
        (hdrTex) => {
          if (disposed) {
            hdrTex.dispose();
            return;
          }
          hdrTex.mapping = THREE.EquirectangularReflectionMapping;
          const newEnvRT = pmremGenerator.fromEquirectangular(hdrTex);
          envRT.dispose();
          envRT = newEnvRT;
          scene.background = hdrTex;
          scene.environment = newEnvRT.texture;
          registry.trackTexture(hdrTex);
          if (sceneHandlesRef.current) {
            sceneHandlesRef.current.hdrTex = hdrTex;
            sceneHandlesRef.current.hdrReady = true;
          }
        },
        undefined,
        () => {
          // Fallback color remains active cleanly
        }
      );
    }

    const mountSceneAssets = async () => {
      // Load lean avatars first so Reception opens ASAP without blocking on 13 MB furniture GLTFs
      const humanTemplates = await loadHumanTemplates(maxAniso, lowNet).catch(() => null);
      if (disposed) {
        humanTemplates?.dispose();
        return;
      }

      // On normal connections, probe optional custom photogrammetry GLBs; skip needless 404 checks on slow links
      let replacedRoles = new Set<string>();
      if (!lowNet) {
        digitalHumanMount = await mountValidatedDigitalHumans(
          gallery.root,
          STUDIO_HERO_DIGITAL_HUMANS,
          () => disposed
        );
        if (disposed) {
          digitalHumanMount.dispose();
          digitalHumanMount = null;
          humanTemplates?.dispose();
          return;
        }
        replacedRoles = digitalHumanMount.replacedRoles;
      }

      if (humanTemplates) {
        loadedHumanTemplates = humanTemplates;
        activeHumans = [];
        humanPlacements.forEach((spec, idx) => {
          try {
            const instance = spawnHumanInstance(humanTemplates, spec, registry, idx * 1.15);
            const parent =
              spec.floorIndex === -1
                ? groundGroup
                : built.floorGroups[spec.floorIndex] ?? groundGroup;
            parent.add(instance.root);
            activeHumans.push(instance);
          } catch (err) {
            console.warn('[Global3DWorld] Failed to spawn floor human:', err);
          }
        });

        galleryHumans = [];
        gallery.humanAnchors.forEach((spec, idx) => {
          if (spec.avatarId && replacedRoles.has(spec.avatarId)) return;
          try {
            const instance = spawnHumanInstance(
              humanTemplates,
              { floorIndex: 0, ...spec },
              registry,
              idx * 1.4
            );
            gallery.root.add(instance.root);
            galleryHumans.push(instance);
          } catch (err) {
            console.warn('[Global3DWorld] Failed to spawn gallery human:', err);
          }
        });
      }

      if (sceneHandlesRef.current) {
        sceneHandlesRef.current.floorGroups = built.floorGroups;
        sceneHandlesRef.current.floorCeilings = built.floorCeilings;
        sceneHandlesRef.current.floorHighlights = built.floorHighlights;
        sceneHandlesRef.current.villaGroup = built.villaGroup;
        sceneHandlesRef.current.villaRoofGroup = built.villaRoofGroup;
        sceneHandlesRef.current.villaHighlight = built.villaHighlight;
        sceneHandlesRef.current.commercialFloorGroups = built.commercialFloorGroups;
        sceneHandlesRef.current.commercialCeilings = built.commercialCeilings;
        sceneHandlesRef.current.commercialHighlights = built.commercialHighlights;
      }
      const isInteractive = sectionRef.current === 'building-3d' && interactiveRef.current;
      syncFloorSeparation(
        cameraStateRef.current.floor,
        isInteractive ? cameraStateRef.current.mode : 'exterior',
        buildingRef.current
      );
      setAssetsReady(true);

      // Background progressive upgrades ONLY on normal/fast connections (saves ~52 MB on 2G/3G/Save-Data!)
      if (!lowNet && !disposed) {
        void loadFurnitureAssets(maxAniso).then((lib) => {
          if (disposed || Object.keys(lib).length === 0) return;
          gallery.attachGltfProps(lib);
          built.floorGroups.forEach((g) => scene.remove(g));
          scene.remove(built.villaGroup);
          built.commercialFloorGroups.forEach((g) => scene.remove(g));
          const nextPlacements: HumanPlacement[] = [...plazaPedestrianSpecs];
          built = buildAllFloors(mats, registry, lib, nextPlacements);
          built.floorGroups.forEach((g) => scene.add(g));
          scene.add(built.villaGroup);
          built.commercialFloorGroups.forEach((g) => scene.add(g));
          if (sceneHandlesRef.current) {
            sceneHandlesRef.current.floorGroups = built.floorGroups;
            sceneHandlesRef.current.floorCeilings = built.floorCeilings;
            sceneHandlesRef.current.floorHighlights = built.floorHighlights;
            sceneHandlesRef.current.villaGroup = built.villaGroup;
            sceneHandlesRef.current.villaRoofGroup = built.villaRoofGroup;
            sceneHandlesRef.current.villaHighlight = built.villaHighlight;
            sceneHandlesRef.current.commercialFloorGroups = built.commercialFloorGroups;
            sceneHandlesRef.current.commercialCeilings = built.commercialCeilings;
            sceneHandlesRef.current.commercialHighlights = built.commercialHighlights;
          }
          const interactiveNow = sectionRef.current === 'building-3d' && interactiveRef.current;
          syncFloorSeparation(
            cameraStateRef.current.floor,
            interactiveNow ? cameraStateRef.current.mode : 'exterior',
            buildingRef.current
          );
          if (humanTemplates) {
            activeHumans.forEach((h) => h.dispose());
            activeHumans = [];
            nextPlacements.forEach((spec, idx) => {
              try {
                const instance = spawnHumanInstance(humanTemplates, spec, registry, idx * 1.15);
                const parent =
                  spec.floorIndex === -1
                    ? groundGroup
                    : built.floorGroups[spec.floorIndex] ?? groundGroup;
                parent.add(instance.root);
                activeHumans.push(instance);
              } catch (err) {
                console.warn('[Global3DWorld] Failed to spawn floor human:', err);
              }
            });
          }
        });

        if (humanTemplates) {
          void loadHeroHighAvatars(humanTemplates, maxAniso, () => disposed, (readyId, highTpl) => {
            if (disposed || replacedRoles.has(readyId)) return;
            galleryHumans.forEach((inst) => {
              if (inst.avatarId === readyId) {
                inst.attachHighUpgrade(highTpl);
              }
            });
          });

          void (async () => {
            await loadLowLodAvatars(humanTemplates, maxAniso, () => disposed);
            if (disposed) return;
            [...activeHumans, ...galleryHumans].forEach((inst) => {
              const lowTpl = humanTemplates.lowAvatars[inst.avatarId];
              if (lowTpl) inst.attachLowLod(lowTpl);
            });
          })();
        }
      }
    };

    void mountSceneAssets();

    const onResize = () => {
      const w = window.innerWidth;
      const h = Math.max(window.innerHeight, 1);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(currentDpr);
      renderer.setSize(w, h, false);
      composer.setPixelRatio(currentDpr);
      composer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    const targetCamPos = new THREE.Vector3();
    const targetLookAt = new THREE.Vector3();
    const projVec = new THREE.Vector3();
    // Adaptive DPR controller targeting 60 FPS desktop with graceful step-down on weaker GPUs
    let emaFrameMs = 16.7;
    let perfCooldownSec = 2.0;

    const onTick = (timeSec: number, deltaMs: number) => {
      if (document.hidden || disposed) return;
      const rawDtMs = Math.min(80, Math.max(4, deltaMs || 16.67));
      const dt = Math.min(0.05, rawDtMs / 1000);
      emaFrameMs = emaFrameMs * 0.94 + rawDtMs * 0.06;
      perfCooldownSec -= dt;
      if (perfCooldownSec <= 0) {
        if (emaFrameMs > 28 && currentDpr > 1.0) {
          currentDpr = Math.max(1.0, +(currentDpr - 0.25).toFixed(2));
          renderer.setPixelRatio(currentDpr);
          composer.setPixelRatio(currentDpr);
          composer.setSize(window.innerWidth, Math.max(window.innerHeight, 1));
          perfCooldownSec = 2.5;
        } else if (emaFrameMs < 14.5 && currentDpr < maxDpr) {
          currentDpr = Math.min(maxDpr, +(currentDpr + 0.25).toFixed(2));
          renderer.setPixelRatio(currentDpr);
          composer.setPixelRatio(currentDpr);
          composer.setSize(window.innerWidth, Math.max(window.innerHeight, 1));
          perfCooldownSec = 4.0;
        } else {
          perfCooldownSec = 1.5;
        }
      }
      const st = cameraStateRef.current;

      if (st.mode === 'inside' && !reduced) {
        const moveSpeed = 4.6 * dt;
        const keys = keysPressedRef.current;
        let fwd = 0;
        let strafe = 0;
        if (keys.has('w') || keys.has('arrowup')) fwd += moveSpeed;
        if (keys.has('s') || keys.has('arrowdown')) fwd -= moveSpeed;
        if (keys.has('d') || keys.has('arrowright')) strafe += moveSpeed;
        if (keys.has('a') || keys.has('arrowleft')) strafe -= moveSpeed;
        if (fwd !== 0 || strafe !== 0) {
          walkStep(fwd, strafe);
        }
      }

      const sec = sectionRef.current;
      const inGalleryMode = sec === 'experience' || sec === '';
      const isInteractiveStage = sec === 'building-3d' && interactiveRef.current;

      // Completely suspend heavy 3D GPU rendering when scrolled to Reels / Work / Cities / Contact / Photoreal Stills!
      if (!inGalleryMode && !isInteractiveStage) {
        if (canvas.style.visibility !== 'hidden') {
          canvas.style.visibility = 'hidden';
        }
        gallery.setVideosActive(false);
        return;
      }
      if (canvas.style.visibility !== 'visible') {
        canvas.style.visibility = 'visible';
      }

      // Keyboard navigation in 3D Studio Tour: Guided (spline + strafe) OR Explore (true free-roam physics + Q/E height!)
      if (inGalleryMode && maquetteViewRef.current === 'walk' && jabalpurFocusRef.current === null) {
        const keys = keysPressedRef.current;
        const speedMul = moveSpeedRef.current;
        const rotSpeed = 1.45 * dt;
        if (navModeRef.current === 'explore') {
          const ex = exploreRef.current;
          if (keys.has('arrowleft')) ex.targetYaw += rotSpeed;
          if (keys.has('arrowright')) ex.targetYaw -= rotSpeed;
          let fwdIn = 0;
          let strIn = 0;
          let vertIn = 0;
          if (keys.has('w') || keys.has('arrowup')) fwdIn += 1;
          if (keys.has('s') || keys.has('arrowdown')) fwdIn -= 1;
          if (keys.has('d')) strIn += 1;
          if (keys.has('a')) strIn -= 1;
          if (keys.has('e')) vertIn += 1;
          if (keys.has('q')) vertIn -= 1;
          const fx = -Math.sin(ex.targetYaw);
          const fz = -Math.cos(ex.targetYaw);
          const rx = Math.cos(ex.targetYaw);
          const rz = -Math.sin(ex.targetYaw);
          const walkAcc = 4.2 * speedMul;
          const desiredVx = (fx * fwdIn + rx * strIn) * walkAcc;
          const desiredVz = (fz * fwdIn + rz * strIn) * walkAcc;
          const accelDamp = reduced ? 1 : 1 - Math.exp(-8.5 * dt);
          ex.vel.x += (desiredVx - ex.vel.x) * accelDamp;
          ex.vel.z += (desiredVz - ex.vel.z) * accelDamp;
          if (Math.abs(ex.vel.x) > 0.002 || Math.abs(ex.vel.z) > 0.002) {
            ex.targetPos.x += ex.vel.x * dt;
            ex.targetPos.z += ex.vel.z * dt;
          }
          if (vertIn !== 0) {
            ex.targetPos.y = THREE.MathUtils.clamp(ex.targetPos.y + vertIn * 1.15 * dt, 1.35, 2.35);
          }
          clampGalleryPosition(ex.targetPos);
        } else {
          const strafeSpeed = 3.2 * speedMul * dt;
          let walkDir = 0;
          if (keys.has('q') || keys.has('arrowleft')) galleryLookRef.current.targetYaw += rotSpeed;
          if (keys.has('e') || keys.has('arrowright')) galleryLookRef.current.targetYaw -= rotSpeed;
          if (keys.has('d')) galleryLookRef.current.targetLatOffset = THREE.MathUtils.clamp(galleryLookRef.current.targetLatOffset + strafeSpeed, -4.1, 4.1);
          if (keys.has('a')) galleryLookRef.current.targetLatOffset = THREE.MathUtils.clamp(galleryLookRef.current.targetLatOffset - strafeSpeed, -4.1, 4.1);
          if (keys.has('w') || keys.has('arrowup')) walkDir += 1;
          if (keys.has('s') || keys.has('arrowdown')) walkDir -= 1;
          if (walkDir !== 0) {
            const track = document.getElementById('experience');
            if (track) {
              const scrollable = Math.max(1, track.offsetHeight - window.innerHeight);
              const nextP = THREE.MathUtils.clamp(targetGalleryProgressRef.current + walkDir * 0.095 * speedMul * dt, 0, 1);
              targetGalleryProgressRef.current = nextP;
              window.scrollTo({ top: track.offsetTop + nextP * scrollable, behavior: 'auto' });
            }
          }
        }
      }
      const damp = reduced ? 1 : 1 - Math.exp(-4.8 * dt);
      const galleryDamp = reduced ? 1 : 1 - Math.exp(-5.4 * dt);

      const vw = window.innerWidth;
      const vh = Math.max(window.innerHeight, 1);

      if (inGalleryMode) {
        gallery.root.visible = true;
        gallery.setVideosActive(true);
        groundGroup.visible = false;
        for (let i = 0; i < built.floorGroups.length; i++) {
          built.floorGroups[i].visible = false;
        }
        built.villaGroup.visible = false;
        for (let i = 0; i < built.commercialFloorGroups.length; i++) {
          built.commercialFloorGroups[i].visible = false;
        }
        camera.clearViewOffset();
        st.currentShiftX = 0;
        st.currentShiftY = 0;
        if (canvas.style.clipPath && canvas.style.clipPath !== 'none') {
          canvas.style.clipPath = 'none';
        }
        renderer.setClearColor(0x070a12, 1);
        renderer.setViewport(0, 0, vw, vh);
        renderer.setScissorTest(false);

        // Indoor architectural gallery lighting: disable harsh exterior sun, lift balanced neutral-warm skylight bounce & subtle IBL
        sunLight.intensity = 0;
        hemiLight.color.setHex(0xe2e8f2);
        hemiLight.groundColor.setHex(0x524940);
        hemiLight.intensity = 0.42;
        ambientLight.color.setHex(0xf4f2ef);
        ambientLight.intensity = 0.22;
        scene.environmentIntensity = 0.42;
        renderer.toneMappingExposure = 1.04;

        if (scene.fog && 'density' in scene.fog) {
          (scene.fog as THREE.FogExp2).density = 0.0018;
        }

        smoothGalleryProgressRef.current +=
          (targetGalleryProgressRef.current - smoothGalleryProgressRef.current) * galleryDamp;
        galleryLookRef.current.yaw +=
          (galleryLookRef.current.targetYaw - galleryLookRef.current.yaw) * galleryDamp;
        galleryLookRef.current.pitch +=
          (galleryLookRef.current.targetPitch - galleryLookRef.current.pitch) * galleryDamp;
        galleryLookRef.current.latOffset +=
          (galleryLookRef.current.targetLatOffset - galleryLookRef.current.latOffset) * galleryDamp;

        const warpInfo = gallery.evaluateCamera(
          smoothGalleryProgressRef.current,
          galleryLookRef.current.yaw,
          galleryLookRef.current.pitch,
          targetCamPos,
          targetLookAt,
          galleryLookRef.current.latOffset
        );

        const inMaquetteStage =
          smoothGalleryProgressRef.current >= 0.31 && smoothGalleryProgressRef.current <= 0.52;
        const inJabalpurStage =
          smoothGalleryProgressRef.current >= 0.13 && smoothGalleryProgressRef.current <= 0.31;
        const activeMaqView = maquetteViewRef.current;
        if (!inMaquetteStage && activeMaqView !== 'walk') {
          maquetteViewRef.current = 'walk';
          setMaquetteViewState('walk');
        }
        if (!inJabalpurStage && jabalpurFocusRef.current !== null) {
          jabalpurFocusRef.current = null;
          setJabalpurFocusState(null);
          gallery.setJabalpurHighlight(null, jabalpurCategoryRef.current);
        }

        if (!inJabalpurStage && jabalpurCinematicRef.current) {
          jabalpurCinematicRef.current = false;
          setJabalpurCinematicState(false);
        }

        const isOrbitingMaquette = inMaquetteStage && activeMaqView !== 'walk';
        const isFocusingJabalpur = inJabalpurStage && jabalpurFocusRef.current !== null;
        const isCinematicJabalpur = inJabalpurStage && jabalpurCinematicRef.current && !isFocusingJabalpur;

        if (isOrbitingMaquette) {
          const orb = maquetteOrbitRef.current;
          if (activeMaqView === 'auto' && !draggingRef.current.active && !reduced) {
            orb.targetTheta += dt * 0.34;
          }
          orb.theta += (orb.targetTheta - orb.theta) * galleryDamp;
          orb.phi += (orb.targetPhi - orb.phi) * galleryDamp;
          orb.radius += (orb.targetRadius - orb.radius) * galleryDamp;

          const cx = Math.sin(orb.phi) * Math.sin(orb.theta) * orb.radius;
          const cy = 1.32 + Math.cos(orb.phi) * orb.radius;
          const cz = -24.0 + Math.sin(orb.phi) * Math.cos(orb.theta) * orb.radius;
          targetCamPos.set(
            THREE.MathUtils.clamp(cx, -8.4, 8.4),
            THREE.MathUtils.clamp(cy, 1.25, 4.55),
            THREE.MathUtils.clamp(cz, -33.2, -14.8)
          );
          targetLookAt.set(0, 1.32, -24.0);
        } else if (isCinematicJabalpur) {
          // 6-shot zero-roll cinematic gallery walkthrough (~24s), stops gracefully at final wide frame
          jabalpurCinematicTimeRef.current = Math.min(24.0, jabalpurCinematicTimeRef.current + (reduced ? 0 : dt));
          const rawU = jabalpurCinematicTimeRef.current / 24.0;
          const easedU = rawU * rawU * (3 - 2 * rawU);
          jabalpurCineCurves.pos.getPoint(easedU, targetCamPos);
          jabalpurCineCurves.look.getPoint(easedU, targetLookAt);
          if (rawU >= 1.0) {
            jabalpurCinematicRef.current = false;
            setJabalpurCinematicState(false);
          }
        } else if (isFocusingJabalpur && jabalpurFocusRef.current) {
          // Smooth zero-roll architectural inspection orbiting cleanly outside glass vitrine (r >= 2.85m!)
          const jOrb = jabalpurOrbitRef.current;
          jOrb.theta += (jOrb.targetTheta - jOrb.theta) * galleryDamp;
          jOrb.phi += (jOrb.targetPhi - jOrb.phi) * galleryDamp;
          jOrb.radius += (jOrb.targetRadius - jOrb.radius) * galleryDamp;

          const found = gallery.getJabalpurWorldFocus(jabalpurFocusRef.current, jabalpurFocusVec.current);
          if (!found) jabalpurFocusVec.current.set(1.09, 1.15, -2.5);

          const cx = 1.09 + Math.sin(jOrb.phi) * Math.sin(jOrb.theta) * jOrb.radius;
          const cy = 1.12 + Math.cos(jOrb.phi) * jOrb.radius;
          const cz = -2.5 + Math.sin(jOrb.phi) * Math.cos(jOrb.theta) * jOrb.radius;
          targetCamPos.set(
            THREE.MathUtils.clamp(cx, -2.75, 4.95),
            THREE.MathUtils.clamp(cy, 1.85, 3.65),
            THREE.MathUtils.clamp(cz, -8.5, 4.8)
          );
          targetLookAt.copy(jabalpurFocusVec.current);
        }

        // True zero-roll interpolation: blend camPos & lookAt FIRST, then extract synchronized Yaw & Pitch
        const isExploring = navModeRef.current === 'explore' && !isOrbitingMaquette && !isFocusingJabalpur && !isCinematicJabalpur;
        const isOrbitActive = isOrbitingMaquette || isFocusingJabalpur || isCinematicJabalpur;
        const minPitch = isOrbitActive ? -1.42 : -PITCH_LIMIT_RAD;
        const maxPitch = isOrbitActive ? 0.42 : PITCH_LIMIT_RAD;

        const alpha = galleryNeedsSnap || timeSec === 0 ? 1 : galleryDamp;
        galleryNeedsSnap = false;
        if (isExploring) {
          targetCamPos.copy(exploreRef.current.targetPos);
        }
        st.camPos.lerp(targetCamPos, alpha);
        if (!isExploring) st.lookAt.lerp(targetLookAt, alpha);
        const baseAngles = extractYawPitch(st.camPos, st.lookAt);
        const desiredYaw = isExploring
          ? exploreRef.current.targetYaw
          : isOrbitActive
          ? baseAngles.yaw
          : baseAngles.yaw + galleryLookRef.current.yaw;
        const desiredPitch = THREE.MathUtils.clamp(
          isExploring
            ? exploreRef.current.targetPitch
            : isOrbitActive
            ? baseAngles.pitch
            : baseAngles.pitch + galleryLookRef.current.pitch,
          minPitch,
          maxPitch
        );

        rigState.yaw = alpha === 1 || !isExploring ? desiredYaw : lerpAngle(rigState.yaw, desiredYaw, alpha);
        rigState.pitch = alpha === 1 || !isExploring ? desiredPitch : rigState.pitch + (desiredPitch - rigState.pitch) * alpha;
        applyRig(st.camPos, rigState.yaw, rigState.pitch, minPitch, maxPitch);

        // Record live pose so Guided <-> Explore transitions preserve EXACT camera framing
        liveGalleryPoseRef.current.pos.copy(st.camPos);
        liveGalleryPoseRef.current.yaw = rigState.yaw;
        liveGalleryPoseRef.current.pitch = rigState.pitch;

        // Convert requested HORIZONTAL FOV (68° calibrated architectural view — zero distortion!) to vertical FOV for current aspect
        const aspect = Math.max(0.45, vw / vh);
        const hRad = THREE.MathUtils.degToRad(warpInfo.fov);
        const targetVFov = THREE.MathUtils.clamp(
          THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(hRad * 0.5) / aspect)),
          40,
          68
        );
        if (Math.abs(camera.fov - targetVFov) > 0.05) {
          camera.fov += (targetVFov - camera.fov) * galleryDamp;
          camera.updateProjectionMatrix();
        }
        bloomPass.threshold = 1.05;
        bloomPass.radius = 0.34;
        bloomPass.strength = 0.14 + warpInfo.bloomBoost;

        if (warpFlashRef.current) {
          const arrivalGlow = THREE.MathUtils.smoothstep(warpInfo.warpIntensity, 0.72, 1.0);
          warpFlashRef.current.style.opacity = String(arrivalGlow * 0.78);
        }

        gallery.update(
          timeSec,
          dt,
          smoothGalleryProgressRef.current,
          mechRef.current,
          reduced,
          inMaquetteStage && activeMaqView === 'orbit',
          isFocusingJabalpur || jabalpurCategoryRef.current !== 'all'
        );
        for (let i = 0; i < galleryHumans.length; i++) {
          galleryHumans[i].update(timeSec, dt, reduced, camera);
        }
        if (digitalHumanMount && !reduced) {
          for (let i = 0; i < digitalHumanMount.instances.length; i++) {
            digitalHumanMount.instances[i].update(dt, camera);
          }
        }

        if (!reduced) {
          gallery.starfieldPoints.rotation.y += dt * 0.012;
        }

        composer.render();
        return;
      }

      // Real Multi-Building Waterfront Campus Mode
      const activeBuilding = buildingRef.current;
      const buildingMeta = CAMPUS_BUILDINGS[activeBuilding];
      const activeXr = xrModeRef.current;
      const isLiveAr = activeXr === 'ar' && isInteractiveStage;

      galleryNeedsSnap = true;
      gallery.root.visible = false;
      gallery.setVideosActive(false);
      groundGroup.visible = !isLiveAr;
      for (let i = 0; i < built.floorGroups.length; i++) {
        built.floorGroups[i].visible = !isLiveAr || activeBuilding === 'tower';
      }
      built.villaGroup.visible = !isLiveAr || activeBuilding === 'villa';
      for (let i = 0; i < built.commercialFloorGroups.length; i++) {
        built.commercialFloorGroups[i].visible = !isLiveAr || activeBuilding === 'commercial';
      }

      if (warpFlashRef.current) {
        warpFlashRef.current.style.opacity = '0';
      }
      const targetOutdoorFov = st.mode === 'inside' && isInteractiveStage ? 56 : 48;
      if (Math.abs(camera.fov - targetOutdoorFov) > 0.05) {
        camera.fov += (targetOutdoorFov - camera.fov) * damp;
        camera.updateProjectionMatrix();
      }
      // Restore exterior lighting presets (transparent backdrop & zero fog in Live Camera AR mode)
      const lm = lightingRef.current;
      const targetSun = lm === 'afternoon' ? 3.05 : lm === 'morning' ? 2.65 : lm === 'night' ? 1.15 : 2.15;
      const targetHemi = lm === 'afternoon' ? 1.35 : lm === 'morning' ? 1.25 : lm === 'night' ? 0.68 : 0.98;
      const targetAmb = lm === 'afternoon' ? 0.52 : lm === 'morning' ? 0.48 : lm === 'night' ? 0.32 : 0.42;
      const targetEnv = lm === 'afternoon' ? 1.02 : lm === 'morning' ? 0.92 : lm === 'night' ? 0.48 : 0.72;
      const targetExp = lm === 'afternoon' ? 1.0 : lm === 'morning' ? 1.02 : lm === 'night' ? 0.98 : 1.04;
      sunLight.color.setHex(lm === 'afternoon' ? 0xfffaf2 : lm === 'morning' ? 0xfff1dc : lm === 'night' ? 0x9ec6f5 : 0xffd2a4);
      hemiLight.color.setHex(lm === 'afternoon' ? 0xdde8f5 : lm === 'morning' ? 0xd6e6f8 : lm === 'night' ? 0x4a5e82 : 0x9fb2cc);
      hemiLight.groundColor.setHex(lm === 'afternoon' ? 0x574c42 : lm === 'morning' ? 0x52463c : lm === 'night' ? 0x0d0d12 : 0x241d19);
      ambientLight.color.setHex(0xf6f3ef);
      sunLight.intensity += (targetSun - sunLight.intensity) * damp;
      hemiLight.intensity += (targetHemi - hemiLight.intensity) * damp;
      ambientLight.intensity += (targetAmb - ambientLight.intensity) * damp;
      scene.environmentIntensity += (targetEnv - scene.environmentIntensity) * damp;
      renderer.toneMappingExposure += (targetExp - renderer.toneMappingExposure) * damp;

      if (isLiveAr) {
        scene.background = null;
        scene.fog = null;
        renderer.setClearColor(0x000000, 0);
      } else {
        renderer.setClearColor(0x070a12, 1);
        if (!scene.background) {
          scene.background = sceneHandlesRef.current?.hdrTex ?? new THREE.Color(0x0c1018);
        }
        if (!scene.fog) {
          scene.fog = new THREE.FogExp2(0x12151e, 0.0044);
        }
        if ('density' in scene.fog) {
          (scene.fog as THREE.FogExp2).density = lm === 'afternoon' ? 0.003 : lm === 'morning' ? 0.0034 : lm === 'night' ? 0.0052 : 0.0044;
        }
      }

      const targetBloom = lm === 'afternoon' ? 0.12 : lm === 'morning' ? 0.14 : lm === 'night' ? 0.28 : 0.22;
      bloomPass.threshold = 1.04;
      bloomPass.radius = 0.38;
      if (Math.abs(bloomPass.strength - targetBloom) > 0.005) {
        bloomPass.strength += (targetBloom - bloomPass.strength) * damp;
      }

      // Frame & mask the 3D scene strictly inside the interactive viewport card on #building-3d
      let desiredShiftX = 0;
      let desiredShiftY = 0;
      if (isInteractiveStage && viewportElRef.current) {
        const rect = viewportElRef.current.getBoundingClientRect();
        if (rect.width > 24 && rect.height > 24 && rect.bottom > 0 && rect.top < vh) {
          const vpCenterX = rect.left + rect.width * 0.5;
          const vpCenterY = rect.top + rect.height * 0.5;
          desiredShiftX = vw * 0.5 - vpCenterX;
          desiredShiftY = vh * 0.5 - vpCenterY;
          const cTop = Math.max(0, Math.round(rect.top));
          const cRight = Math.max(0, Math.round(vw - rect.right));
          const cBottom = Math.max(0, Math.round(vh - rect.bottom));
          const cLeft = Math.max(0, Math.round(rect.left));
          const clip = `inset(${cTop}px ${cRight}px ${cBottom}px ${cLeft}px round 18px)`;
          canvas.style.clipPath = clip;
          if (arVideoRef.current) arVideoRef.current.style.clipPath = isLiveAr ? clip : 'none';
        } else {
          canvas.style.clipPath = 'inset(100% 0 0 0)';
          if (arVideoRef.current) arVideoRef.current.style.clipPath = 'inset(100% 0 0 0)';
        }
      } else {
        if (canvas.style.clipPath && canvas.style.clipPath !== 'none') {
          canvas.style.clipPath = 'none';
        }
        if (arVideoRef.current && arVideoRef.current.style.clipPath && arVideoRef.current.style.clipPath !== 'none') {
          arVideoRef.current.style.clipPath = 'none';
        }
      }
      st.currentShiftX += (desiredShiftX - st.currentShiftX) * damp;
      st.currentShiftY += (desiredShiftY - st.currentShiftY) * damp;
      if (activeXr === 'none' && (Math.abs(st.currentShiftX) > 0.5 || Math.abs(st.currentShiftY) > 0.5)) {
        camera.setViewOffset(vw, vh, st.currentShiftX, st.currentShiftY, vw, vh);
      } else {
        camera.clearViewOffset();
      }

      if (st.mode === 'inside' && isInteractiveStage) {
        st.insideX += (st.targetInsideX - st.insideX) * damp;
        st.insideY += (st.targetInsideY - st.insideY) * damp;
        st.insideZ += (st.targetInsideZ - st.insideZ) * damp;
        st.insideYaw += (st.targetInsideYaw - st.insideYaw) * damp;
        st.insidePitch += (st.targetInsidePitch - st.insidePitch) * damp;

        // Strictly level eye-height walk inside active building (zero shake, zero roll, ±25° pitch clamp)
        targetCamPos.set(st.insideX, st.insideY, st.insideZ);
        targetLookAt.set(
          st.insideX + Math.sin(st.insideYaw) * Math.cos(st.insidePitch) * 6,
          st.insideY + Math.sin(st.insidePitch) * 6,
          st.insideZ + Math.cos(st.insideYaw) * Math.cos(st.insidePitch) * 6
        );
      } else {
        if (!draggingRef.current.active && !reduced) {
          if (st.mode === 'exterior' || st.mode === 'exploded' || !isInteractiveStage) {
            st.targetOrbitTheta += (isInteractiveStage ? 0.042 : 0.026) * dt;
          }
        }

        let desiredRadius = st.targetOrbitRadius;
        let desiredPhi = st.targetOrbitPhi;
        const focusX = isInteractiveStage ? buildingMeta.center[0] : 0;
        const focusZ = isInteractiveStage ? buildingMeta.center[2] : 0.9;
        let focusY =
          st.mode === 'cutaway'
            ? st.floor * FLOOR_HEIGHT + (activeBuilding === 'villa' ? 2.4 : 1.5)
            : st.mode === 'exploded'
            ? (buildingMeta.levels.length - 1) * (FLOOR_HEIGHT + 2.4) * 0.45
            : buildingMeta.defaultFocusY;

        if (!isInteractiveStage) {
          if (sec === 'building-3d') {
            desiredRadius = 48;
            desiredPhi = 1.14;
            focusY = 15.5;
          } else if (sec === 'reels' || sec === 'projects') {
            desiredRadius = 54;
            desiredPhi = 1.14;
            focusY = 16.5;
          } else {
            desiredRadius = 60;
            desiredPhi = 1.1;
            focusY = 17.5;
          }
        }

        st.orbitTheta += (st.targetOrbitTheta - st.orbitTheta) * damp;
        st.orbitPhi += (desiredPhi - st.orbitPhi) * damp;
        st.orbitRadius += (desiredRadius - st.orbitRadius) * damp;

        targetCamPos.set(
          focusX + st.orbitRadius * Math.sin(st.orbitPhi) * Math.sin(st.orbitTheta),
          Math.max(2.2, focusY + st.orbitRadius * Math.cos(st.orbitPhi)),
          focusZ + st.orbitRadius * Math.sin(st.orbitPhi) * Math.cos(st.orbitTheta)
        );
        targetLookAt.set(focusX, focusY, focusZ);
      }

      st.camPos.lerp(targetCamPos, damp);
      st.lookAt.lerp(targetLookAt, damp);
      const extAngles = extractYawPitch(st.camPos, st.lookAt);
      const extMinPitch = st.mode === 'inside' && isInteractiveStage ? -PITCH_LIMIT_RAD : -1.45;
      const extMaxPitch = st.mode === 'inside' && isInteractiveStage ? PITCH_LIMIT_RAD : 0.45;
      rigState.yaw = lerpAngle(rigState.yaw, extAngles.yaw, damp);
      rigState.pitch += (extAngles.pitch - rigState.pitch) * damp;
      applyRig(st.camPos, rigState.yaw, rigState.pitch, extMinPitch, extMaxPitch);

      if (!reduced) {
        mats.waterNormal.offset.x = (timeSec * 0.014) % 1;
        mats.waterNormal.offset.y = (timeSec * 0.009) % 1;
        for (let i = 0; i < elevators.length; i++) {
          const wave = Math.sin(timeSec * 0.24 + i * Math.PI) * 0.5 + 0.5;
          elevators[i].position.y = 0.2 + wave * 34.0;
        }
      }

      for (let i = 0; i < activeHumans.length; i++) {
        activeHumans[i].update(timeSec, dt, reduced, camera);
      }

      if (activeXr === 'vr' && isInteractiveStage && !xrSessionRef.current) {
        cameraRoot.updateMatrixWorld(true);
        stereo.render(scene, camera);
      } else if (isLiveAr) {
        renderer.setViewport(0, 0, vw, vh);
        renderer.setScissorTest(false);
        renderer.render(scene, camera);
      } else if (!xrSessionRef.current) {
        renderer.setViewport(0, 0, vw, vh);
        renderer.setScissorTest(false);
        composer.render();
      }

      // Project 3D Room Pins smoothly into viewport DOM at 60fps with zero React re-renders
      if (isInteractiveStage && st.mode === 'cutaway' && activeBuilding === 'tower' && viewportElRef.current && activeXr === 'none') {
        const spec = BUILDING_FLOORS[st.floor];
        const pins = spec?.roomPins;
        const rect = viewportElRef.current.getBoundingClientRect();
        const floorY = built.floorGroups[st.floor]?.position.y ?? st.floor * FLOOR_HEIGHT;

        if (pins && rect.width > 0) {
          pins.forEach((pin, idx) => {
            const el = pinElsRef.current.get(idx);
            if (!el) return;
            projVec.set(pin.pos[0], floorY + pin.pos[1], pin.pos[2]).project(camera);
            const sx = (projVec.x * 0.5 + 0.5) * vw - rect.left;
            const sy = (-projVec.y * 0.5 + 0.5) * vh - rect.top;
            const inBounds =
              projVec.z < 1 && sx > 24 && sx < rect.width - 24 && sy > 36 && sy < rect.height - 36;
            el.style.opacity = inBounds ? '1' : '0';
            el.style.pointerEvents = inBounds ? 'auto' : 'none';
            el.style.transform = `translate3d(${Math.round(sx)}px, ${Math.round(sy)}px, 0) translate(-50%, -50%)`;
          });
        }
      }
    };

    gsap.ticker.add(onTick);
    onTick(0, 16.67);

    return () => {
      disposed = true;
      if (xrSessionRef.current) {
        void xrSessionRef.current.end().catch(() => {});
        xrSessionRef.current = null;
      }
      if (arStreamRef.current) {
        arStreamRef.current.getTracks().forEach((tr) => tr.stop());
        arStreamRef.current = null;
      }
      gsap.ticker.remove(onTick);
      window.removeEventListener('resize', onResize);
      gallery.disposeVideos();

      // Dispose Digital Human Engine & Rocketbox animators, cloned skeletons, and shared avatar templates cleanly
      digitalHumanMount?.dispose();
      digitalHumanMount = null;
      activeHumans.forEach((h) => h.dispose());
      galleryHumans.forEach((h) => h.dispose());
      activeHumans = [];
      galleryHumans = [];
      loadedHumanTemplates?.dispose();
      loadedHumanTemplates = null;

      scene.traverse((obj) => {
        const maybeDisposable = obj as unknown as { dispose?: () => void };
        if (obj.type === 'Reflector' && maybeDisposable.dispose) {
          maybeDisposable.dispose();
        }
        if ((obj as THREE.InstancedMesh).isInstancedMesh) {
          (obj as THREE.InstancedMesh).dispose();
        }
        const mesh = obj as THREE.Mesh;
        if (mesh.isMesh) {
          mesh.geometry?.dispose();
          if (Array.isArray(mesh.material)) {
            mesh.material.forEach((m) => m.dispose());
          } else {
            mesh.material?.dispose();
          }
        }
      });

      registry.disposeAll();
      composer.dispose();
      envRT.dispose();
      pmremGenerator.dispose();
      renderer.dispose();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reduced]);

  const registerViewportEl = useCallback((el: HTMLElement | null) => {
    viewportElRef.current = el;
  }, []);

  const registerPinEl = useCallback((index: number, el: HTMLElement | null) => {
    if (el) pinElsRef.current.set(index, el);
    else pinElsRef.current.delete(index);
  }, []);

  const onPointerDown = useCallback((e: React.PointerEvent<HTMLElement>) => {
    setAutoTour(false);
    activePointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (activePointersRef.current.size === 2) {
      const pts = Array.from(activePointersRef.current.values());
      pinchDistRef.current = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
    } else {
      dragButtonRef.current = e.button;
      draggingRef.current = { active: true, x: e.clientX, y: e.clientY };
      pointerDownPosRef.current = { x: e.clientX, y: e.clientY };
    }
    e.currentTarget.setPointerCapture(e.pointerId);
  }, []);

  const onPointerMove = useCallback((e: React.PointerEvent<HTMLElement>) => {
    if (activePointersRef.current.has(e.pointerId)) {
      activePointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    }
    // Two-finger pinch gesture on mobile (smooth forward/back walk OR radial orbit zoom)
    if (activePointersRef.current.size === 2) {
      const pts = Array.from(activePointersRef.current.values());
      const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      if (pinchDistRef.current !== null) {
        const delta = dist - pinchDistRef.current;
        if (sectionRef.current === 'experience' || sectionRef.current === '') {
          if (maquetteViewRef.current !== 'walk') {
            maquetteOrbitRef.current.targetRadius = THREE.MathUtils.clamp(
              maquetteOrbitRef.current.targetRadius - delta * 0.015,
              3.6,
              8.6
            );
          } else if (jabalpurFocusRef.current !== null) {
            jabalpurOrbitRef.current.targetRadius = THREE.MathUtils.clamp(
              jabalpurOrbitRef.current.targetRadius - delta * 0.01,
              3.2,
              5.4
            );
          } else if (navModeRef.current === 'explore') {
            const ex = exploreRef.current;
            ex.targetPos.x += -Math.sin(ex.targetYaw) * delta * 0.018 * moveSpeedRef.current;
            ex.targetPos.z += -Math.cos(ex.targetYaw) * delta * 0.018 * moveSpeedRef.current;
            clampGalleryPosition(ex.targetPos);
          }
        }
      }
      pinchDistRef.current = dist;
      return;
    }

    if (!draggingRef.current.active) return;
    const dx = e.clientX - draggingRef.current.x;
    const dy = e.clientY - draggingRef.current.y;
    draggingRef.current = { active: true, x: e.clientX, y: e.clientY };

    if (sectionRef.current === 'experience' || sectionRef.current === '') {
      if (jabalpurCinematicRef.current) {
        jabalpurCinematicRef.current = false;
        setJabalpurCinematicState(false);
      }
      if (maquetteViewRef.current !== 'walk') {
        const orb = maquetteOrbitRef.current;
        orb.targetTheta -= dx * 0.008;
        orb.targetPhi = THREE.MathUtils.clamp(orb.targetPhi - dy * 0.006, 0.18, 1.38);
        return;
      }
      if (jabalpurFocusRef.current !== null) {
        const jOrb = jabalpurOrbitRef.current;
        jOrb.targetTheta -= dx * 0.007;
        jOrb.targetPhi = THREE.MathUtils.clamp(jOrb.targetPhi - dy * 0.005, 0.65, 1.25);
        return;
      }
      if (navModeRef.current === 'explore') {
        const ex = exploreRef.current;
        if (dragButtonRef.current === 2) {
          // Right-click drag: smooth lateral + forward/back strafe pan
          const rx = Math.cos(ex.targetYaw);
          const rz = -Math.sin(ex.targetYaw);
          const fx = -Math.sin(ex.targetYaw);
          const fz = -Math.cos(ex.targetYaw);
          const pan = 0.014 * moveSpeedRef.current;
          ex.targetPos.x += (-rx * dx + fx * dy) * pan;
          ex.targetPos.z += (-rz * dx + fz * dy) * pan;
          clampGalleryPosition(ex.targetPos);
        } else {
          ex.targetYaw -= dx * 0.0046;
          ex.targetPitch = THREE.MathUtils.clamp(ex.targetPitch - dy * 0.0034, -0.663, 0.663);
        }
        return;
      }
      // Guided Mode: full 360° free-look rotation; pitch clamped [-38°, +38°], roll locked 0°!
      galleryLookRef.current.targetYaw -= dx * 0.0046;
      galleryLookRef.current.targetPitch = THREE.MathUtils.clamp(
        galleryLookRef.current.targetPitch - dy * 0.0034,
        -0.663,
        0.663
      );
      return;
    }

    const st = cameraStateRef.current;
    if (st.mode === 'inside') {
      st.targetInsideYaw -= dx * 0.0055;
      st.targetInsidePitch = THREE.MathUtils.clamp(
        st.targetInsidePitch - dy * 0.0045,
        -0.663,
        0.663
      );
    } else {
      st.targetOrbitTheta -= dx * 0.007;
      st.targetOrbitPhi = THREE.MathUtils.clamp(st.targetOrbitPhi - dy * 0.005, 0.25, 1.48);
    }
  }, []);

  const onPointerUp = useCallback((e: React.PointerEvent<HTMLElement>) => {
    activePointersRef.current.delete(e.pointerId);
    if (activePointersRef.current.size < 2) pinchDistRef.current = null;
    draggingRef.current.active = false;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    // Click raycasting on Jabalpur Masterplan miniature buildings inside Stage 02
    const moved = Math.hypot(
      e.clientX - pointerDownPosRef.current.x,
      e.clientY - pointerDownPosRef.current.y
    );
    const inStage02 =
      (sectionRef.current === 'experience' || sectionRef.current === '') &&
      smoothGalleryProgressRef.current >= 0.13 &&
      smoothGalleryProgressRef.current <= 0.31;
    if (moved < 6 && inStage02 && e.button === 0) {
      const handles = sceneHandlesRef.current;
      if (handles?.gallery && handles.camera) {
        const rect = e.currentTarget.getBoundingClientRect();
        jabalpurPointerNdc.current.set(
          ((e.clientX - rect.left) / rect.width) * 2 - 1,
          -((e.clientY - rect.top) / rect.height) * 2 + 1
        );
        jabalpurRaycaster.current.setFromCamera(jabalpurPointerNdc.current, handles.camera);
        const hits = jabalpurRaycaster.current.intersectObjects(handles.gallery.jabalpurPickables, false);
        if (hits.length > 0) {
          const hitId = hits[0].object.userData?.jabalpurExhibitId as string | undefined;
          if (hitId) {
            setJabalpurFocus(hitId);
          }
        }
      }
    }
  }, [setJabalpurFocus]);

  const onPointerCancel = useCallback((e: React.PointerEvent<HTMLElement>) => {
    activePointersRef.current.delete(e.pointerId);
    pinchDistRef.current = null;
    draggingRef.current.active = false;
  }, []);

  const onDoubleClick = useCallback((e: React.MouseEvent<HTMLElement>) => {
    if ((e.target as HTMLElement).closest('button, a')) return;
    if (sectionRef.current !== 'experience' && sectionRef.current !== '') return;
    const handles = sceneHandlesRef.current;
    if (!handles?.camera) return;
    const rect = e.currentTarget.getBoundingClientRect();
    jabalpurPointerNdc.current.set(
      ((e.clientX - rect.left) / rect.width) * 2 - 1,
      -((e.clientY - rect.top) / rect.height) * 2 + 1
    );
    jabalpurRaycaster.current.setFromCamera(jabalpurPointerNdc.current, handles.camera);
    // Double-click on a Jabalpur building focuses it directly
    if (handles.gallery && smoothGalleryProgressRef.current >= 0.13 && smoothGalleryProgressRef.current <= 0.31) {
      const hits = jabalpurRaycaster.current.intersectObjects(handles.gallery.jabalpurPickables, false);
      if (hits.length > 0 && hits[0].object.userData?.jabalpurExhibitId) {
        setJabalpurFocus(hits[0].object.userData.jabalpurExhibitId as string);
        return;
      }
    }
    // Otherwise transition seamlessly into Explore Mode and glide toward the clicked floor point (clamped safely!)
    const hit = jabalpurRaycaster.current.ray.intersectPlane(floorPlaneRef.current, floorHitRef.current);
    if (hit) {
      const live = liveGalleryPoseRef.current;
      if (navModeRef.current !== 'explore') {
        exploreRef.current.targetPos.copy(live.pos);
        exploreRef.current.targetYaw = live.yaw;
        exploreRef.current.targetPitch = live.pitch;
        navModeRef.current = 'explore';
        setNavModeState('explore');
      }
      const dx = THREE.MathUtils.clamp(hit.x - live.pos.x, -6, 6);
      const dz = THREE.MathUtils.clamp(hit.z - live.pos.z, -6, 6);
      exploreRef.current.targetPos.set(live.pos.x + dx * 0.72, live.pos.y, live.pos.z + dz * 0.72);
      clampGalleryPosition(exploreRef.current.targetPos);
    }
  }, [setJabalpurFocus]);

  const onGalleryWheel = useCallback((e: React.WheelEvent<HTMLElement>) => {
    if (maquetteViewRef.current !== 'walk') {
      maquetteOrbitRef.current.targetRadius = THREE.MathUtils.clamp(
        maquetteOrbitRef.current.targetRadius + e.deltaY * 0.004,
        3.6,
        8.6
      );
      return;
    }
    if (jabalpurFocusRef.current !== null) {
      jabalpurOrbitRef.current.targetRadius = THREE.MathUtils.clamp(
        jabalpurOrbitRef.current.targetRadius + e.deltaY * 0.003,
        3.2,
        5.4
      );
      return;
    }
    if (navModeRef.current === 'explore') {
      const ex = exploreRef.current;
      const step = -e.deltaY * 0.008 * moveSpeedRef.current;
      ex.targetPos.x += -Math.sin(ex.targetYaw) * step;
      ex.targetPos.z += -Math.cos(ex.targetYaw) * step;
      clampGalleryPosition(ex.targetPos);
    }
  }, []);

  const onWheel = useCallback((e: React.WheelEvent<HTMLElement>) => {
    const st = cameraStateRef.current;
    if (st.mode === 'inside') return;
    st.targetOrbitRadius = THREE.MathUtils.clamp(st.targetOrbitRadius + e.deltaY * 0.025, 12, 95);
  }, []);

  const zoomBy = useCallback((delta: number) => {
    setAutoTour(false);
    const st = cameraStateRef.current;
    st.targetOrbitRadius = THREE.MathUtils.clamp(st.targetOrbitRadius + delta, 12, 95);
  }, []);

  const controller = useMemo<WorldController>(
    () => ({
      selectedBuilding,
      selectedFloor,
      cameraMode,
      lighting,
      activeHotspotIdx,
      autoTour,
      assetsReady,
      webglFailed,
      galleryProgress,
      chandelierLevel,
      fanSpeed,
      tvChannel,
      wallMode,
      maquetteView,
      jabalpurFocusId,
      jabalpurCategory,
      jabalpurCinematic,
      navMode,
      moveSpeed,
      xrMode,
      xrStatus,
      setGalleryProgress,
      setNavMode,
      setMoveSpeed,
      resetGalleryView,
      recenterGalleryCamera,
      setJabalpurFocus,
      setJabalpurCategory,
      setJabalpurCinematic,
      setMaquetteView,
      setMaquetteAngle,
      zoomMaquetteBy,
      cycleChandelier,
      cycleFanSpeed,
      nextTvChannel,
      cycleWallMode,
      selectBuilding,
      enterFloor,
      setLighting,
      setAutoTour,
      walkStep,
      zoomBy,
      enterVR,
      enterAR,
      exitXR,
      registerViewportEl,
      registerPinEl,
      onPointerDown,
      onPointerMove,
      onPointerUp,
      onPointerCancel,
      onDoubleClick,
      onGalleryWheel,
      onWheel,
    }),
    [
      selectedBuilding,
      selectedFloor,
      cameraMode,
      lighting,
      activeHotspotIdx,
      autoTour,
      assetsReady,
      webglFailed,
      galleryProgress,
      chandelierLevel,
      fanSpeed,
      tvChannel,
      wallMode,
      maquetteView,
      jabalpurFocusId,
      jabalpurCategory,
      jabalpurCinematic,
      navMode,
      moveSpeed,
      xrMode,
      xrStatus,
      setGalleryProgress,
      setNavMode,
      setMoveSpeed,
      resetGalleryView,
      recenterGalleryCamera,
      setJabalpurFocus,
      setJabalpurCategory,
      setJabalpurCinematic,
      setMaquetteView,
      setMaquetteAngle,
      zoomMaquetteBy,
      cycleChandelier,
      cycleFanSpeed,
      nextTvChannel,
      cycleWallMode,
      selectBuilding,
      enterFloor,
      walkStep,
      zoomBy,
      enterVR,
      enterAR,
      exitXR,
      registerViewportEl,
      registerPinEl,
      onPointerDown,
      onPointerMove,
      onPointerUp,
      onPointerCancel,
      onDoubleClick,
      onGalleryWheel,
      onWheel,
    ]
  );

  const showReadabilityScrim =
    activeSectionId !== 'experience' &&
    activeSectionId !== '' &&
    !(activeSectionId === 'building-3d' && explorerInteractive);

  return (
    <WorldContext.Provider value={controller}>
      {typeof document !== 'undefined'
        ? createPortal(
            <div
              aria-hidden="true"
              className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[#060607]"
            >
              {/* Live AR Camera Pass-Through Feed behind transparent WebGL Canvas */}
              <video
                ref={arVideoRef}
                muted
                playsInline
                autoPlay
                className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-300 ${
                  xrMode === 'ar' && activeSectionId === 'building-3d' ? 'opacity-100' : 'opacity-0'
                }`}
              />
              {webglFailed ? (
                <img
                  src="/images/hero-tower.jpg"
                  alt=""
                  className="h-full w-full object-cover opacity-55"
                />
              ) : (
                <canvas ref={canvasRef} className="relative z-10 block h-full w-full" />
              )}

              <div
                className="pointer-events-none absolute inset-0 z-20 transition-opacity duration-500"
                style={{
                  opacity:
                    xrMode === 'ar' && activeSectionId === 'building-3d'
                      ? 0
                      : showReadabilityScrim
                      ? 0.78
                      : activeSectionId === 'building-3d'
                      ? 0
                      : 0.12,
                  background:
                    'radial-gradient(circle at 50% 45%, rgba(10, 9, 8, 0.45), rgba(5, 5, 6, 0.94))',
                }}
              />

              <div
                ref={warpFlashRef}
                className="pointer-events-none absolute inset-0 z-30"
                style={{
                  opacity: 0,
                  background:
                    'radial-gradient(circle at 50% 50%, rgba(255,249,232,0.98) 0%, rgba(230,184,92,0.72) 28%, rgba(168,125,255,0.42) 55%, rgba(5,5,6,0) 82%)',
                }}
              />
            </div>,
            document.body
          )
        : null}

      {children}
    </WorldContext.Provider>
  );
};
