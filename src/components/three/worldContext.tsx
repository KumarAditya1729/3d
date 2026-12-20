import React, { createContext, useContext } from 'react';
import { TOTAL_FLOORS } from './sceneBuilder';
import type { JabalpurFilterCategory } from './jabalpurExperience';

export type CameraMode = 'exterior' | 'exploded' | 'cutaway' | 'inside';
export type LightingMode = 'morning' | 'afternoon' | 'evening' | 'night';
export type ChandelierLevel = 'bright' | 'dim' | 'off';
export type WallLouverMode = 'auto' | 'open' | 'closed';
export type MaquetteViewMode = 'walk' | 'orbit' | 'auto';
export type GalleryNavMode = 'guided' | 'explore';
export type BuildingKey = 'tower' | 'villa' | 'commercial';
export type XRMode = 'none' | 'vr' | 'ar';

export interface FloorRoomPin {
  label: string;
  pos: [number, number, number];
  hotspotIdx: number;
}

export interface FloorSpec {
  level: number;
  code: string;
  name: string;
  subtitle: string;
  elevationM: number;
  areaSqFt: string;
  ceilingM: string;
  typologyBadge: string;
  summary: string;
  hotspots: Array<{
    label: string;
    pos: [number, number];
    yaw: number;
    pitch: number;
  }>;
  roomPins?: FloorRoomPin[];
}

export interface BuildingCampusMeta {
  id: BuildingKey;
  code: string;
  shortLabel: string;
  name: string;
  center: [number, number, number];
  exteriorRadius: number;
  explodedRadius: number;
  cutawayRadius: number;
  defaultFocusY: number;
  levels: FloorSpec[];
}

export const BUILDING_FLOORS: FloorSpec[] = [
  {
    level: 0,
    code: 'F1',
    name: 'Arrival Plaza & Grand Lobby',
    subtitle: 'Marble reception, lounge & canal promenade',
    elevationM: 0,
    areaSqFt: '2,650 sq ft',
    ceilingM: '4.0m Double-Tray',
    typologyBadge: 'Podium Lobby',
    summary:
      'Travertine reception hall, reflecting canal entrance and canopy foyer.',
    hotspots: [
      { label: 'Bridge', pos: [0, 20.0], yaw: Math.PI, pitch: -0.02 },
      { label: 'Reception', pos: [0.2, 3.2], yaw: -2.25, pitch: -0.04 },
      { label: 'Lounge', pos: [0.8, 3.0], yaw: 2.3, pitch: -0.05 },
    ],
  },
  {
    level: 1,
    code: 'F2',
    name: 'Podium Gallery & Café',
    subtitle: 'Art wall, espresso counter & terrace lounge',
    elevationM: 4,
    areaSqFt: '2,480 sq ft',
    ceilingM: '3.6m Clear',
    typologyBadge: 'Hospitality',
    summary:
      'Elevated podium gallery overlooking the waterfront canal.',
    hotspots: [
      { label: 'Lounge', pos: [0.2, 3.0], yaw: 2.2, pitch: -0.05 },
      { label: 'Café', pos: [-1.0, 2.8], yaw: -2.2, pitch: -0.05 },
    ],
  },
  {
    level: 2,
    code: 'F3',
    name: 'Corporate Office & Boardroom',
    subtitle: 'Executive conference room, desks & pantry bar',
    elevationM: 8,
    areaSqFt: '2,040 sq ft',
    ceilingM: '3.6m Acoustic',
    typologyBadge: 'Commercial',
    summary:
      'Herringbone oak studio with glass boardroom and CAD desks.',
    hotspots: [
      { label: 'Boardroom', pos: [-1.8, 2.7], yaw: -2.42, pitch: -0.05 },
      { label: 'Studio', pos: [1.6, 2.5], yaw: 2.25, pitch: -0.05 },
      { label: 'Pantry', pos: [1.5, 3.6], yaw: 1.75, pitch: -0.04 },
    ],
    roomPins: [
      { label: 'Boardroom', pos: [-4.3, 1.5, -0.4], hotspotIdx: 0 },
      { label: 'Workstations', pos: [4.5, 1.4, -0.7], hotspotIdx: 1 },
      { label: 'Pantry', pos: [4.6, 1.3, 2.8], hotspotIdx: 2 },
    ],
  },
  {
    level: 3,
    code: 'F4',
    name: 'Architecture & VR Studio',
    subtitle: 'Scale tower model & VR projection wall',
    elevationM: 12,
    areaSqFt: '2,040 sq ft',
    ceilingM: '3.6m Studio',
    typologyBadge: 'VR Review Suite',
    summary:
      'VR presentation studio with illuminated scale model.',
    hotspots: [
      { label: 'Model Table', pos: [0.8, 2.8], yaw: -2.25, pitch: -0.06 },
      { label: 'VR Wall', pos: [1.0, 1.5], yaw: 1.8, pitch: -0.02 },
    ],
    roomPins: [
      { label: 'Scale Model', pos: [-2.8, 1.8, 0.2], hotspotIdx: 0 },
      { label: 'VR Screen', pos: [6.4, 2.0, -0.3], hotspotIdx: 1 },
    ],
  },
  {
    level: 4,
    code: 'F5',
    name: 'Signature 3BHK Flat',
    subtitle: 'Living, kitchen, dining, bedroom & luxury bath',
    elevationM: 16,
    areaSqFt: '1,980 sq ft',
    ceilingM: '3.6m Residence',
    typologyBadge: 'Hero 3BHK',
    summary:
      'Open-plan 3BHK luxury flat with L-sofa, marble island, master suite, and soaking bath.',
    hotspots: [
      { label: 'Living', pos: [-2.0, 2.8], yaw: -2.05, pitch: -0.05 },
      { label: 'Kitchen', pos: [-2.2, 2.6], yaw: 2.15, pitch: -0.05 },
      { label: 'Bedroom', pos: [3.1, 2.4], yaw: 2.72, pitch: -0.06 },
      { label: 'Balcony', pos: [-2.5, 5.6], yaw: 0.15, pitch: -0.04 },
    ],
    roomPins: [
      { label: 'Living', pos: [-4.6, 1.4, 0.3], hotspotIdx: 0 },
      { label: 'Kitchen', pos: [0.1, 1.4, 0.2], hotspotIdx: 1 },
      { label: 'Bedroom', pos: [4.9, 1.4, -3.1], hotspotIdx: 2 },
      { label: 'Bath', pos: [5.8, 1.3, 1.7], hotspotIdx: 2 },
    ],
  },
  {
    level: 5,
    code: 'F6',
    name: 'Executive Sky Residence',
    subtitle: 'Corner apartment floorplate & open kitchen',
    elevationM: 20,
    areaSqFt: '1,980 sq ft',
    ceilingM: '3.6m Residence',
    typologyBadge: 'Corner 3BHK',
    summary:
      'Upper corner residence with panoramic city-horizon glazing and private terrace.',
    hotspots: [
      { label: 'Living', pos: [2.0, 2.8], yaw: 2.05, pitch: -0.05 },
      { label: 'Bedroom', pos: [-3.1, 2.4], yaw: -2.72, pitch: -0.06 },
    ],
  },
  {
    level: 6,
    code: 'F7',
    name: 'Duplex Loft & Study',
    subtitle: 'Executive home office, lounge & dining',
    elevationM: 24,
    areaSqFt: '2,020 sq ft',
    ceilingM: '3.6m Loft',
    typologyBadge: 'Residence + Study',
    summary:
      'High-altitude duplex floor integrating a private study alongside residential living.',
    hotspots: [
      { label: 'Study', pos: [1.8, 3.0], yaw: 1.95, pitch: -0.05 },
      { label: 'Living', pos: [-2.0, 2.8], yaw: -2.05, pitch: -0.05 },
    ],
  },
  {
    level: 7,
    code: 'F8',
    name: "Residents' Sky Club",
    subtitle: 'Private marble club bar & evening lounges',
    elevationM: 28,
    areaSqFt: '2,040 sq ft',
    ceilingM: '3.6m Club',
    typologyBadge: 'Residents Club',
    summary:
      'Elevated hospitality club with marble bar and panoramic lounges.',
    hotspots: [
      { label: 'Club Bar', pos: [0.0, 3.4], yaw: Math.PI, pitch: -0.05 },
      { label: 'West Lounge', pos: [-1.4, 2.8], yaw: -2.3, pitch: -0.05 },
    ],
  },
  {
    level: 8,
    code: 'F9',
    name: 'Penthouse Residence',
    subtitle: 'Grand open-plan penthouse & bedroom suite',
    elevationM: 32,
    areaSqFt: '2,120 sq ft',
    ceilingM: '3.8m Penthouse',
    typologyBadge: 'Penthouse',
    summary:
      'Expansive upper-level penthouse overlooking the waterfront plaza.',
    hotspots: [
      { label: 'Salon', pos: [2.0, 2.8], yaw: 2.05, pitch: -0.05 },
      { label: 'Master Suite', pos: [-3.1, 2.4], yaw: -2.72, pitch: -0.06 },
    ],
  },
  {
    level: 9,
    code: 'F10',
    name: 'Rooftop Sky Deck',
    subtitle: 'Teak deck, pergola & infinity pool',
    elevationM: 36,
    areaSqFt: '2,220 sq ft',
    ceilingM: 'Open Sky Crown',
    typologyBadge: 'Sky Amenity',
    summary:
      'Rooftop teak deck beneath a timber pergola, infinity plunge pool, and champagne crown.',
    hotspots: [
      { label: 'Pergola', pos: [0.8, 3.4], yaw: -2.25, pitch: -0.03 },
      { label: 'Pool', pos: [-0.8, 3.6], yaw: 2.2, pitch: -0.08 },
      { label: 'Overlook', pos: [0.0, 5.6], yaw: 0.0, pitch: -0.04 },
    ],
    roomPins: [
      { label: 'Pergola', pos: [-3.5, 1.6, 0.0], hotspotIdx: 0 },
      { label: 'Pool', pos: [3.8, 1.0, 0.0], hotspotIdx: 1 },
    ],
  },
];

export const VILLA_FLOORS: FloorSpec[] = [
  {
    level: 0,
    code: 'G1',
    name: 'Courtyard Villa · Living & Pool',
    subtitle: 'Cantilevered stone slab, living pavilion & reflection pool',
    elevationM: 0,
    areaSqFt: '3,100 sq ft',
    ceilingM: '4.2m Pavilion',
    typologyBadge: 'Luxury Villa',
    summary: 'Open the roof slab to inspect the travertine courtyard pool and glass living wing.',
    hotspots: [
      { label: 'Living Wing', pos: [24.2, 4.2], yaw: -2.4, pitch: -0.04 },
      { label: 'Pool Deck', pos: [29.4, 5.8], yaw: 2.25, pitch: -0.08 },
    ],
  },
  {
    level: 1,
    code: 'L2',
    name: 'Villa Upper Suite & Roof',
    subtitle: 'Private terrace suite under louvered pergola canopy',
    elevationM: 4,
    areaSqFt: '1,450 sq ft',
    ceilingM: '3.6m Timber Pergola',
    typologyBadge: 'Upper Suite',
    summary: 'Cantilevered timber upper volume hovering over the courtyard water feature.',
    hotspots: [
      { label: 'Upper Lounge', pos: [25.0, 1.8], yaw: -1.8, pitch: -0.04 },
    ],
  },
];

export const COMMERCIAL_FLOORS: FloorSpec[] = [
  {
    level: 0,
    code: 'L1',
    name: 'Atrium Lobby',
    subtitle: 'Triple-height stone portal & client gallery',
    elevationM: 0,
    areaSqFt: '3,400 sq ft',
    ceilingM: '4.2m Atrium',
    typologyBadge: 'Commercial Lobby',
    summary: 'Stepped commercial arrival lobby with limestone piers and full-height glazing.',
    hotspots: [
      { label: 'Atrium', pos: [-26.0, 5.2], yaw: Math.PI, pitch: -0.03 },
    ],
  },
  {
    level: 1,
    code: 'L2',
    name: 'Design Workstations',
    subtitle: 'Open-plan studio bay & collaborative tables',
    elevationM: 4,
    areaSqFt: '2,950 sq ft',
    ceilingM: '3.6m Open',
    typologyBadge: 'Studio Floor',
    summary: 'Lift L3–L4 to inspect the dual-desk studio layout and conference seating.',
    hotspots: [
      { label: 'Studio Bay', pos: [-25.5, 4.4], yaw: 2.5, pitch: -0.05 },
    ],
  },
  {
    level: 2,
    code: 'L3',
    name: 'Executive Boardroom',
    subtitle: 'Glass conference suite & display wall',
    elevationM: 8,
    areaSqFt: '2,750 sq ft',
    ceilingM: '3.6m Executive',
    typologyBadge: 'Executive Suite',
    summary: 'Cantilevered bronze glass floor housing boardroom and material library.',
    hotspots: [
      { label: 'Boardroom', pos: [-26.2, 4.2], yaw: -2.5, pitch: -0.05 },
    ],
  },
  {
    level: 3,
    code: 'L4',
    name: 'Sky Terrace & Mechanical Crown',
    subtitle: 'Landscaped terrace roof & bronze screen crown',
    elevationM: 12,
    areaSqFt: '2,200 sq ft',
    ceilingM: 'Open Sky',
    typologyBadge: 'Roof Terrace',
    summary: 'Elevated commercial rooftop terrace with sculptural bronze screen.',
    hotspots: [
      { label: 'Terrace', pos: [-26.0, 4.6], yaw: Math.PI, pitch: -0.04 },
    ],
  },
];

export const CAMPUS_BUILDINGS: Record<BuildingKey, BuildingCampusMeta> = {
  tower: {
    id: 'tower',
    code: 'B1',
    shortLabel: '10-Story Tower',
    name: '10-Story Flagship Tower',
    center: [0, 0, 0.9],
    exteriorRadius: 58,
    explodedRadius: 68,
    cutawayRadius: 23.5,
    defaultFocusY: 17.5,
    levels: BUILDING_FLOORS,
  },
  villa: {
    id: 'villa',
    code: 'B2',
    shortLabel: 'Courtyard Villa',
    name: 'Luxury Courtyard Villa',
    center: [26, 0, 2.0],
    exteriorRadius: 24,
    explodedRadius: 26,
    cutawayRadius: 16,
    defaultFocusY: 3.4,
    levels: VILLA_FLOORS,
  },
  commercial: {
    id: 'commercial',
    code: 'B3',
    shortLabel: 'Studio HQ',
    name: 'Commercial Atrium HQ',
    center: [-26, 0, 2.0],
    exteriorRadius: 30,
    explodedRadius: 34,
    cutawayRadius: 20,
    defaultFocusY: 6.8,
    levels: COMMERCIAL_FLOORS,
  },
};

export interface WorldController {
  selectedBuilding: BuildingKey;
  selectedFloor: number;
  cameraMode: CameraMode;
  lighting: LightingMode;
  activeHotspotIdx: number;
  autoTour: boolean;
  assetsReady: boolean;
  webglFailed: boolean;
  galleryProgress: number;
  chandelierLevel: ChandelierLevel;
  fanSpeed: 0 | 1 | 2;
  tvChannel: number;
  wallMode: WallLouverMode;
  maquetteView: MaquetteViewMode;
  jabalpurFocusId: string | null;
  jabalpurCategory: JabalpurFilterCategory;
  jabalpurCinematic: boolean;
  navMode: GalleryNavMode;
  moveSpeed: number;
  xrMode: XRMode;
  xrStatus: string | null;
  setGalleryProgress: (p: number) => void;
  setNavMode: (mode: GalleryNavMode) => void;
  setMoveSpeed: (speed: number) => void;
  resetGalleryView: () => void;
  recenterGalleryCamera: () => void;
  setJabalpurFocus: (id: string | null) => void;
  setJabalpurCategory: (cat: JabalpurFilterCategory) => void;
  setJabalpurCinematic: (active: boolean) => void;
  setMaquetteView: (mode: MaquetteViewMode) => void;
  setMaquetteAngle: (theta: number, phi: number, radius?: number) => void;
  zoomMaquetteBy: (delta: number) => void;
  cycleChandelier: () => void;
  cycleFanSpeed: () => void;
  nextTvChannel: () => void;
  cycleWallMode: () => void;
  selectBuilding: (building: BuildingKey) => void;
  enterFloor: (level: number, mode?: CameraMode, hotspotIndex?: number) => void;
  setLighting: (mode: LightingMode) => void;
  setAutoTour: React.Dispatch<React.SetStateAction<boolean>>;
  walkStep: (forwardDelta: number, rightDelta: number) => void;
  zoomBy: (delta: number) => void;
  enterVR: () => Promise<void>;
  enterAR: () => Promise<void>;
  exitXR: () => void;
  registerViewportEl: (el: HTMLElement | null) => void;
  registerPinEl: (index: number, el: HTMLElement | null) => void;
  onPointerDown: (e: React.PointerEvent<HTMLElement>) => void;
  onPointerMove: (e: React.PointerEvent<HTMLElement>) => void;
  onPointerUp: (e: React.PointerEvent<HTMLElement>) => void;
  onPointerCancel: (e: React.PointerEvent<HTMLElement>) => void;
  onDoubleClick: (e: React.MouseEvent<HTMLElement>) => void;
  onGalleryWheel: (e: React.WheelEvent<HTMLElement>) => void;
  onWheel: (e: React.WheelEvent<HTMLElement>) => void;
}

export const WorldContext = createContext<WorldController | null>(null);

export function useWorldController(): WorldController {
  const ctx = useContext(WorldContext);
  if (!ctx) {
    throw new Error('useWorldController must be used inside Global3DProvider');
  }
  return ctx;
}

export { TOTAL_FLOORS };
