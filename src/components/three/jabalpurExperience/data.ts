export type ExhibitCategory = 'heritage' | 'modern';

export type JabalpurFilterCategory =
  | 'all'
  | 'heritage'
  | 'residential'
  | 'commercial'
  | 'interiors'
  | 'infrastructure'
  | 'sustainable'
  | 'masterplan';

export interface JabalpurExhibit {
  id: string;
  category: ExhibitCategory;
  tags: Exclude<JabalpurFilterCategory, 'all'>[];
  name: string;
  subtitle: string;
  location: string;
  coordsNote: string;
  statusLabel:
    | 'Heritage Landmark'
    | 'Verified HQ Locality'
    | 'Verified Studio Locality'
    | 'Illustrative Concept';
  style: string;
  summary: string;
  highlights: string[];
  imageUrl: string;
  /** Turntable-local coordinates [x, y, z] matching CentralJabalpurModel.ts */
  localTarget: [number, number, number];
  /** Orbit azimuth (rad) around island center from which to inspect outside glass */
  orbitTheta: number;
  /** Elevation angle (rad) — kept outside & above glass rim */
  orbitPhi: number;
  orbitRadius: number;
  /** Optional link to the existing 10-Story 3D interactive floor cutaway / interior walkthrough */
  hasFloorCutaway?: boolean;
  floorPlanNote: string;
}

export const JABALPUR_FILTER_TABS: Array<{ id: JabalpurFilterCategory; label: string }> = [
  { id: 'all', label: 'All Projects' },
  { id: 'heritage', label: 'Heritage' },
  { id: 'residential', label: 'Residential' },
  { id: 'commercial', label: 'Commercial' },
  { id: 'interiors', label: 'Interiors' },
  { id: 'infrastructure', label: 'Infrastructure' },
  { id: 'sustainable', label: 'Sustainable' },
  { id: 'masterplan', label: 'Master Planning' },
];

export const JABALPUR_EXHIBITS: JabalpurExhibit[] = [
  // HERITAGE — Geographically Separated Inset & Verified Landmarks
  {
    id: 'bhedaghat-inset',
    category: 'heritage',
    tags: ['heritage', 'sustainable'],
    name: 'Bhedaghat & Marble Rocks',
    subtitle: 'Compressed Geographic Inset (~20 km WSW of City Core)',
    location: 'Bhedaghat · Narmada River, MP',
    coordsNote: '23.1320° N, 79.8010° E · Shown inside distinct bronze inset bay',
    statusLabel: 'Heritage Landmark',
    style: 'Natural Marble Gorge & Dhuandhar Falls',
    summary:
      'Placed inside a bronze-bordered inset bay to reflect its true distance (~19–21 km west-southwest of Civil Lines). Features sculpted ivory marble cliffs, the Narmada channel, and the misty Dhuandhar cascade.',
    highlights: [
      'Distinct inset frame distinguishes ~20 km real-world separation',
      'Veined magnesium-limestone gorge walls & terraced ghats',
      'Material reference for pale stone palettes & passive cooling',
    ],
    imageUrl: '/images/jabalpur-marble-rocks.jpg',
    localTarget: [-1.25, 0.24, 0.92],
    orbitTheta: -0.92,
    orbitPhi: 1.02,
    orbitRadius: 4.15,
    floorPlanNote: 'Natural landmark — conceptual terrain section only (no building floor plan).',
  },
  {
    id: 'madan-mahal',
    category: 'heritage',
    tags: ['heritage', 'sustainable'],
    name: 'Madan Mahal Fort',
    subtitle: 'SW Hilltop Granite Ridge · Gond Dynasty Fort',
    location: 'Madan Mahal Hill, Jabalpur',
    coordsNote: '23.1505° N, 79.9165° E · ~4–5 km SW of Civil Lines',
    statusLabel: 'Heritage Landmark',
    style: 'Elevated Granite-Integrated Fortification',
    summary:
      'Situated southwest of Wright Town on balanced granite boulders. Massing captures the perimeter rampart walls, twin corner bastions, rectangular palace keep, and stepped hill approach.',
    highlights: [
      'Positioned SW relative to Wright Town & Civil Lines',
      'Clustered granite geology supporting load-bearing masonry',
      'Study in passive cross-ventilation and hilltop solar siting',
    ],
    imageUrl: '/images/jabalpur-madan-mahal.jpg',
    localTarget: [-0.88, 0.36, -0.58],
    orbitTheta: -2.05,
    orbitPhi: 1.05,
    orbitRadius: 4.2,
    floorPlanNote: 'Heritage monument — conceptual massing elevation only.',
  },
  {
    id: 'chausath-yogini',
    category: 'heritage',
    tags: ['heritage'],
    name: 'Chausath Yogini & Rani Durgavati Heritage',
    subtitle: 'Circular Hypaethral Colonnade · Bhedaghat Ridge',
    location: 'Bhedaghat Ridge & Gole Bazar Museum Context',
    coordsNote: 'Adjacent to Bhedaghat Narmada ridge · 10th-c. Kalachuri',
    statusLabel: 'Heritage Landmark',
    style: 'Circular Open-Air Stone Cloister',
    summary:
      'Hilltop circular stone colonnade overlooking the river valley inset with 24 instanced perimeter pillars surrounding an axial central shrine courtyard, paired on the left wall with Rani Durgavati Museum context.',
    highlights: [
      'Authentic circular colonnade geometry & stone ring entablature',
      'Stepped plinth anchoring the heritage terrace',
      'Grouped alongside the Bhedaghat inset rather than downtown core',
    ],
    imageUrl: '/images/resort-courtyard.jpg',
    localTarget: [-1.32, 0.24, 0.14],
    orbitTheta: -1.42,
    orbitPhi: 0.98,
    orbitRadius: 4.05,
    floorPlanNote: 'Circular heritage typology reference — no commercial floor plan.',
  },

  // MODERN & URBAN DISTRICTS — Honest Verified HQ vs Illustrative Concepts
  {
    id: 'napier-town-hq',
    category: 'modern',
    tags: ['commercial', 'interiors', 'masterplan'],
    name: 'Napier Town · Studio HQ',
    subtitle: 'Verified HQ Locality · 1222 Napier Town',
    location: 'Central Jabalpur, MP – 482001',
    coordsNote: 'Central urban grid north of Wright Town (conceptual block massing)',
    statusLabel: 'Verified HQ Locality',
    style: 'Contemporary Architectural Studio & Courtyard Complex',
    summary:
      'Represents Incredoo Architects Private Limited headquarters locality. Massing showcases a travertine-and-bronze studio complex with cantilevered terrace, timber louvers, courtyard pool, and landscaped pergola.',
    highlights: [
      'Verified HQ address: 1222, Napier Town, Jabalpur',
      'Tree-lined central avenue & shaded arrival plaza',
      'Massing is illustrative — interior demo available in 10-Story 3D',
    ],
    imageUrl: '/images/hero-tower.jpg',
    localTarget: [0.18, 0.28, -0.35],
    orbitTheta: 0.22,
    orbitPhi: 1.02,
    orbitRadius: 4.0,
    hasFloorCutaway: true,
    floorPlanNote: 'Explore our interactive 10-Story 3D Floor Cutaway for interior & office layouts.',
  },
  {
    id: 'wright-town-hub',
    category: 'modern',
    tags: ['commercial', 'interiors'],
    name: 'Wright Town & Gole Bazar',
    subtitle: 'Verified Consultation Studio Locality',
    location: 'Wright Town / Gole Bazar, Jabalpur',
    coordsNote: '23.1668° N, 79.9265° E · ~2–3 km west of Civil Lines',
    statusLabel: 'Verified Studio Locality',
    style: 'Mixed-Use Commercial Towers & Civic Rotunda',
    summary:
      'Core commercial & studio district west of Civil Lines. Features twin curtain-wall office/retail towers linked by a glazed sky-bridge on a colonnaded podium alongside a circular civic pavilion.',
    highlights: [
      'Verified client consultation point: Gole Bazar, Wright Town',
      'Ground-level retail podium with drop-off canopy & street parking',
      'Connected directly to arterial roundabout & boulevard',
    ],
    imageUrl: '/images/interior-living.jpg',
    localTarget: [-0.08, 0.26, 0.42],
    orbitTheta: -0.18,
    orbitPhi: 1.04,
    orbitRadius: 4.05,
    hasFloorCutaway: true,
    floorPlanNote: 'View Floor 3 Corporate Office & Boardroom inside the 10-Story 3D cutaway.',
  },
  {
    id: 'civil-lines-core',
    category: 'modern',
    tags: ['infrastructure', 'sustainable', 'masterplan'],
    name: 'Civil Lines',
    subtitle: 'Administrative Core & Leafy Bungalow Precinct',
    location: 'East / Central Jabalpur, MP',
    coordsNote: '23.1647° N, 79.9511° E · East of Wright Town',
    statusLabel: 'Illustrative Concept',
    style: 'Civic Institutional Pavilion & Garden Precinct',
    summary:
      'Positioned east of Wright Town mirroring real urban orientation. Models a classical colonnaded institutional building with terracotta hipped roof, landscaped forecourt, and Avenue Ashoka tree lines.',
    highlights: [
      'Honest conceptual representation of Civil Lines character',
      'Grand axial forecourt connecting to main arterial roundabout',
      'High canopy ratio modeling mature colonial avenue greenery',
    ],
    imageUrl: '/images/lobby-reception.jpg',
    localTarget: [1.18, 0.24, -0.32],
    orbitTheta: 1.25,
    orbitPhi: 1.04,
    orbitRadius: 4.1,
    floorPlanNote: 'Illustrative urban massing — not a commissioned Incredoo building.',
  },
  {
    id: 'vijay-nagar-towers',
    category: 'modern',
    tags: ['residential', 'masterplan', 'sustainable'],
    name: 'Residential High-Rise Sector',
    subtitle: 'Contemporary Multi-Storey Apartment Concept',
    location: 'Conceptual North / Growth Corridor',
    coordsNote: 'Illustrative mixed-density development zone (not a built site)',
    statusLabel: 'Illustrative Concept',
    style: 'Staggered Balcony Towers & Podium Clubhouse',
    summary:
      'Three distinct multi-storey apartment towers featuring projecting balcony slabs, bronze louver fins, podium pool courtyard, and rooftop sky pergolas showing contemporary residential masterplanning.',
    highlights: [
      'Clearly labeled conceptual development — zero fabricated credentials',
      'Varied tower heights, setbacks, balconies & mechanical roofs',
      'Paired with 10-Story interactive 3BHK flat walkthrough demo',
    ],
    imageUrl: '/images/apartment-terrace.jpg',
    localTarget: [0.58, 0.34, -1.16],
    orbitTheta: 2.65,
    orbitPhi: 1.02,
    orbitRadius: 4.25,
    hasFloorCutaway: true,
    floorPlanNote: 'Open Floor 5 Signature 3BHK Flat inside the interactive 10-Story 3D tower.',
  },
  {
    id: 'riverfront-villas',
    category: 'modern',
    tags: ['residential', 'interiors', 'sustainable'],
    name: 'Garden Courtyard Villas',
    subtitle: 'Low-Rise Luxury Residence Concept',
    location: 'Conceptual South-East Green Sector',
    coordsNote: 'Illustrative plotted residential enclave',
    statusLabel: 'Illustrative Concept',
    style: 'Modern Tropical Courtyard Villas',
    summary:
      'Cluster of 5 differentiated low-rise luxury residences with warm travertine volumes, cantilevered shading slabs, private lap pools, compound boundary walls, and shaded garden trees.',
    highlights: [
      'Each villa varies in footprint, roof canopy & courtyard layout',
      'Internal residential loop street with pedestrian footpaths',
      'Clearly marked illustrative concept study',
    ],
    imageUrl: '/images/flat-kitchen-dining.jpg',
    localTarget: [0.84, 0.16, 1.08],
    orbitTheta: 0.72,
    orbitPhi: 1.02,
    orbitRadius: 3.95,
    hasFloorCutaway: true,
    floorPlanNote: 'Preview residential interior finishes in Stage 04 Living Suite & 10-Story F5.',
  },
  {
    id: 'urban-arterial-bridge',
    category: 'modern',
    tags: ['infrastructure', 'masterplan'],
    name: 'Arterial Boulevard & Roundabouts',
    subtitle: 'Primary Road Network, Bridge & Street Furniture',
    location: 'Conceptual Urban Spine · East–West Axis',
    coordsNote: 'Simplified connected diagram linking modeled precincts',
    statusLabel: 'Illustrative Concept',
    style: 'Complete Scaled Urban Infrastructure',
    summary:
      'Dual-carriageway boulevards with landscaped central medians, crosswalks, 3 sculptural roundabouts, pedestrian footpaths, instanced LED streetlights, parking bays, and an arched river bridge.',
    highlights: [
      '41 instanced streetlamps + 24 scaled miniature vehicles',
      'Connected primary, secondary & residential street hierarchy',
      'Multi-arch bridge spanning the southern water channel',
    ],
    imageUrl: '/images/skydeck-pool.jpg',
    localTarget: [1.46, 0.16, 0.42],
    orbitTheta: 1.15,
    orbitPhi: 1.06,
    orbitRadius: 4.15,
    floorPlanNote: 'Infrastructure diagram — road widths scaled for miniature readability.',
  },
  {
    id: 'civic-park-plaza',
    category: 'modern',
    tags: ['sustainable', 'infrastructure', 'masterplan'],
    name: 'Central Civic Park & Plaza',
    subtitle: 'Botanical Grove, Reflecting Basin & Pavilion',
    location: 'Heart of Masterplan Table',
    coordsNote: 'Illustrative green spine between Napier Town & Civil Lines',
    statusLabel: 'Illustrative Concept',
    style: 'Public Landscape Architecture',
    summary:
      'Tree-lined central public park anchoring the city model with radial stone walkways, reflecting pool, shaded timber pergola pavilion, and varied broad-canopy banyan, ashoka, and gulmohar groves.',
    highlights: [
      '66 instanced trees across 3 botanical species (zero sphere lollipops)',
      'Per-instance canopy color, height & rotation variation',
      'Pedestrian-scaled plaza pergola & reflecting water basin',
    ],
    imageUrl: '/images/resort-courtyard.jpg',
    localTarget: [0.68, 0.14, 0.18],
    orbitTheta: 0.48,
    orbitPhi: 0.98,
    orbitRadius: 3.9,
    floorPlanNote: 'Open public landscape — no interior floor plan.',
  },
];

export const JABALPUR_DISTRICTS: Array<{
  id: string;
  label: string;
  focusTarget: [number, number, number];
  orbitTheta: number;
}> = [
  { id: 'full', label: 'Full City', focusTarget: [1.09, 1.1, -2.5], orbitTheta: 0 },
  { id: 'bhedaghat-inset', label: 'Marble Rocks', focusTarget: [-0.16, 1.15, -1.58], orbitTheta: -0.92 },
  { id: 'madan-mahal', label: 'Madan Mahal', focusTarget: [0.21, 1.32, -3.08], orbitTheta: -2.05 },
  { id: 'napier-town-hq', label: 'Napier Town', focusTarget: [1.27, 1.2, -2.85], orbitTheta: 0.22 },
];
