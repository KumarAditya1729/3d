export interface CreativeStage {
  index: number;
  code: string;
  name: string;
  subtitle: string;
  studioFocus: string;
  summary: string;
  deliverables: string[];
  linkedService: string;
  metricLabel: string;
  metricValue: number;
  metricSuffix: string;
}

export interface StudioService {
  id: string;
  number: string;
  title: string;
  tagline: string;
  duration: string;
  durationNote?: string;
  fee: string;
  location: string;
  summary: string;
  highlights: string[];
  sourceUrl: string;
}

export interface StudioProject {
  id: number;
  name: string;
  category: string;
  filterGroup: 'Apartments' | 'Townships & Smart Cities' | 'Resorts';
  location: string;
  year: number;
  type: string;
  client: string;
  scale?: string;
  renderUrl: string;
  imageUrl: string;
  sourceUrl: string;
  featured?: boolean;
}

export interface XRCategory {
  id: string;
  name: string;
  headline: string;
  description: string;
  fov: number;
  imageUrl: string;
  layers: string[];
  useCase: string;
}

export interface InteriorStudy {
  id: string;
  room: string;
  renderCode: string;
  lightingMode: string;
  imageUrl: string;
  materials: string[];
  summary: string;
}

export interface BlogArticle {
  id: string;
  title: string;
  author: string;
  published: string;
  updated?: string;
  readTime: string;
  url: string;
  excerpt: string;
  keyPoints: string[];
}

export const COMPANY = {
  brand: 'INCREDOO',
  legalName: 'Incredoo Architects Private Limited',
  heroEyebrow: '360° Single Point of Contact · Built Environment Studio',
  tagline: 'Yes, We Work Incredibly — Creative Design & Spatial Innovation',
  description:
    'Based in Jabalpur, Madhya Pradesh and serving clients across India, Incredoo Architects combines residential and commercial architecture, bespoke interiors, turnkey site supervision, and immersive 360° AR/VR visualization.',
  addressMain: '1222, Napier Town, Jabalpur, Madhya Pradesh, India – 482001',
  addressConsultation: 'Gole Bazar, Wright Town, Jabalpur, Madhya Pradesh, India',
  email: 'ar.incredoo@gmail.com',
  phone1: '+91 9806843702',
  phone2: '+91 8871160676',
  copyright: '© 2016–2026 Incredoo Architects Private Limited',
  website: 'https://www.incredooarchitect.com/',
  testimonial: {
    quote:
      'Their team is exceptionally good for the designs they deliver, the quality and professionalism that they show is commendable.',
    author: 'Jatin M.',
    role: 'Client',
  },
} as const;

export interface ExperienceChapter {
  id: string;
  code: string;
  eyebrow: string;
  headlineSerif: string;
  headlineSans: string;
  description: string;
  imageUrl: string;
  floorMaterial: string;
  lightingSpec: string;
  targetFloorLevel: number;
  ctaLabel: string;
}

export interface RoomHotspot {
  id: string;
  xPct: number;
  yPct: number;
  title: string;
  material: string;
  detail: string;
}

export interface SpatialRoom {
  id: string;
  unitId: 'flat' | 'office' | 'campus';
  name: string;
  code: string;
  floorLevel: number;
  floorLabel: string;
  areaSpec: string;
  floorFinish: string;
  imageUrl: string;
  summary: string;
  hotspots: RoomHotspot[];
}

export interface FootprintNode {
  id: string;
  city: string;
  region: string;
  x: number;
  y: number;
  projectIds: number[];
  highlightMetric: string;
}

export const NAV_ITEMS = [
  { id: 'experience', label: 'Studio' },
  { id: 'building-3d', label: 'Tower' },
  { id: 'reels', label: 'Reels' },
  { id: 'projects', label: 'Work' },
  { id: 'footprint', label: 'Cities' },
  { id: 'contact', label: 'Contact' },
] as const;

export interface GalleryStageMeta {
  index: number;
  code: string;
  title: string;
  subtitle: string;
  targetProgress: number;
}

export const GALLERY_STAGES: GalleryStageMeta[] = [
  { index: 0, code: '01', title: 'Reception', subtitle: '', targetProgress: 0.0 },
  { index: 1, code: '02', title: 'Jabalpur Wall', subtitle: '', targetProgress: 0.197 },
  { index: 2, code: '03', title: 'Scale Model', subtitle: '', targetProgress: 0.394 },
  { index: 3, code: '04', title: 'Living Suite', subtitle: '', targetProgress: 0.629 },
  { index: 4, code: '05', title: 'Sky Pavilion', subtitle: '', targetProgress: 0.866 },
];

export interface VideoReelItem {
  id: string;
  code: string;
  title: string;
  category: 'Living' | 'Residences' | 'Towers' | 'Model';
  videoUrl: string;
  credit: string;
}

export const VIDEO_REELS: VideoReelItem[] = [
  {
    id: 'reel-living-wood',
    code: 'REEL 01',
    title: 'Timber Living Lounge',
    category: 'Living',
    videoUrl: '/videos/living-wood.mp4',
    credit: 'Interior Timber & Daylight Study',
  },
  {
    id: 'reel-modern-houses',
    code: 'REEL 02',
    title: 'Modern Villa Elevations',
    category: 'Residences',
    videoUrl: '/videos/modern-houses.mp4',
    credit: 'Residential Facade Massing Study',
  },
  {
    id: 'reel-luxury-suite',
    code: 'REEL 03',
    title: 'Boutique Master Suite',
    category: 'Living',
    videoUrl: '/videos/luxury-suite.mp4',
    credit: 'Warm 2700K Hospitality Suite Study',
  },
  {
    id: 'reel-minimalist-sofa',
    code: 'REEL 04',
    title: 'Minimalist Lounge Bay',
    category: 'Living',
    videoUrl: '/videos/minimalist-sofa.mp4',
    credit: 'Spatial Proportion & Seating Study',
  },
  {
    id: 'reel-architect-model',
    code: 'REEL 05',
    title: 'Physical Scale Maquette',
    category: 'Model',
    videoUrl: '/videos/architect-model.mp4',
    credit: 'Architectural Massing Maquette Study',
  },
  {
    id: 'reel-skyscrapers',
    code: 'REEL 06',
    title: 'High-Rise Glass Skyline',
    category: 'Towers',
    videoUrl: '/videos/skyscrapers.mp4',
    credit: 'Curtain-Wall Envelope Motion Study',
  },
];

export const EXPERIENCE_CHAPTERS: ExperienceChapter[] = [
  {
    id: 'exp-reception',
    code: '01',
    eyebrow: 'RECEPTION & BRIEFING · GOLE BAZAR / ONLINE',
    headlineSerif: 'Every great space',
    headlineSans: 'begins at reception.',
    description:
      'Step into Incredoo’s architectural arrival hall—where site constraints, municipal bylaws, and budget goals turn into one clear 360-degree roadmap.',
    imageUrl: '/images/lobby-reception.jpg',
    floorMaterial: 'Honed Travertine Marble',
    lightingSpec: '2700K Cove + Daylight Glass',
    targetFloorLevel: 0,
    ctaLabel: 'Walk Arrival Lobby in 3D',
  },
  {
    id: 'exp-office',
    code: '02',
    eyebrow: 'CORPORATE STUDIO & GLASS BOARDROOM',
    headlineSerif: 'Precision inside',
    headlineSans: 'every working grid.',
    description:
      'Inside our glass-partitioned design office and conference suite, structural engineers, interior designers, and clients align every drawing before tendering.',
    imageUrl: '/images/interior-kitchen-office.jpg',
    floorMaterial: 'Herringbone Oak & Acoustic Carpet',
    lightingSpec: '3800K Linear Studio Luminaires',
    targetFloorLevel: 2,
    ctaLabel: 'Open F3 Corporate Office in 3D',
  },
  {
    id: 'exp-vr',
    code: '03',
    eyebrow: 'PHYGITAL SCALE MODEL & VR DESIGN SUITE',
    headlineSerif: 'Touch the vision,',
    headlineSans: 'step inside 1:1 scale.',
    description:
      'Inspect illuminated multi-tier tower models on the studio plinth, then put on a VR headset to test sightlines, furniture clearances, and sun paths before construction.',
    imageUrl: '/images/vr-studio-people.jpg',
    floorMaterial: 'Honed Architectural Concrete',
    lightingSpec: 'Gallery Track + Projection Glow',
    targetFloorLevel: 3,
    ctaLabel: 'Open F4 VR Studio in 3D',
  },
  {
    id: 'exp-flat-living',
    code: '04',
    eyebrow: 'RESIDENTIAL FLAT · LIVING & DINING LOUNGE',
    headlineSerif: 'Double-height warmth',
    headlineSans: 'crafted around daily flow.',
    description:
      'Experience furnished residential living suites with fluted walnut paneling, woven area rugs, and panoramic skyline glazing verified at human eye height.',
    imageUrl: '/images/interior-living.jpg',
    floorMaterial: 'Wide-Plank Travertine & Oak',
    lightingSpec: '2700K Warm Grazing Cove',
    targetFloorLevel: 4,
    ctaLabel: 'Lift Floors & Open F5 Flat in 3D',
  },
  {
    id: 'exp-flat-kitchen',
    code: '05',
    eyebrow: 'RESIDENTIAL FLAT · KITCHEN & MASTER SUITE',
    headlineSerif: 'Every surface tested',
    headlineSans: 'before fabrication begins.',
    description:
      'Move effortlessly from a veined dark marble waterfall kitchen island and oak dining bay into calm sky-lit bedrooms and private wraparound terraces.',
    imageUrl: '/images/flat-kitchen-dining.jpg',
    floorMaterial: 'Herringbone Oak Parquet',
    lightingSpec: '2400K–3200K Dimmable Scenes',
    targetFloorLevel: 4,
    ctaLabel: 'Open F5 Kitchen & Suite in 3D',
  },
  {
    id: 'exp-skydeck',
    code: '06',
    eyebrow: 'ROOFTOP SKY PAVILION & RESORT HORIZONS',
    headlineSerif: 'Architecture built',
    headlineSans: 'from Jabalpur to Dubai.',
    description:
      'From 108-acre smart townships to twilight rooftop infinity decks and waterfront resorts, Incredoo acts as your single point of accountability.',
    imageUrl: '/images/rooftop-skydeck.jpg',
    floorMaterial: 'Weathered Teak Wood Deck',
    lightingSpec: 'Twilight Pergola & Pool Glow',
    targetFloorLevel: 9,
    ctaLabel: 'Open F10 Sky Deck in 3D',
  },
];

export const SPATIAL_ROOMS: SpatialRoom[] = [
  // UNIT A: LUXURY RESIDENTIAL FLAT (L3)
  {
    id: 'flat-living',
    unitId: 'flat',
    name: 'Living Lounge',
    code: 'F5 · R01',
    floorLevel: 4,
    floorLabel: 'Floor 05 · +16m Signature 3BHK Flat',
    areaSpec: '680 sq ft Open Volume',
    floorFinish: 'Honed Travertine & Woven Boucle Rug',
    imageUrl: '/images/interior-living.jpg',
    summary:
      'Double-height residential lounge pairing vertical fluted walnut wall panels with a curved boucle sectional sofa, sculpted stone coffee table, and floor-to-ceiling twilight glazing.',
    hotspots: [
      {
        id: 'hs-walnut',
        xPct: 24,
        yPct: 38,
        title: 'Fluted Walnut Feature Wall',
        material: 'Natural Smoked Walnut · Acoustic Backing',
        detail: 'Concealed linear 2700K wall-washer grazing accentuates vertical timber depth.',
      },
      {
        id: 'hs-sofa',
        xPct: 48,
        yPct: 72,
        title: 'Curved Modular Sofa & Travertine Table',
        material: 'Boucle Upholstery · Honed Travertine',
        detail: 'Tested at 1:1 scale for conversational sightlines and circulation clearances.',
      },
      {
        id: 'hs-curtainwall',
        xPct: 78,
        yPct: 44,
        title: 'Anodized Curtain-Wall Glazing',
        material: 'Double-Glazed Low-E Glass · Bronze Mullions',
        detail: 'Solar heat-gain control tuned for pan-India residential towers and penthouses.',
      },
    ],
  },
  {
    id: 'flat-kitchen',
    unitId: 'flat',
    name: 'Modular Kitchen & Dining',
    code: 'F5 · R02',
    floorLevel: 4,
    floorLabel: 'Floor 05 · +16m Signature 3BHK Flat',
    areaSpec: '420 sq ft Open Kitchen & 6-Seat Dining',
    floorFinish: 'Herringbone Oak Parquet',
    imageUrl: '/images/flat-kitchen-dining.jpg',
    summary:
      'Bespoke modular kitchen anchored by a monolithic dark veined marble waterfall island, fluted walnut tall cabinetry, under-shelf warm LEDs, and an adjacent oak dining zone.',
    hotspots: [
      {
        id: 'hs-island',
        xPct: 28,
        yPct: 68,
        title: 'Waterfall Marble Kitchen Island',
        material: 'Nero Marquina Honed Stone · Brass Trim',
        detail: 'Integrated undermount sink, breakfast barstools, and scratch-resistant matte finish.',
      },
      {
        id: 'hs-parquet',
        xPct: 58,
        yPct: 86,
        title: 'Herringbone Oak Flooring',
        material: 'Engineered White Oak · Matte UV Oil',
        detail: 'Continuous warm grain connecting the culinary island seamlessly to the dining bay.',
      },
      {
        id: 'hs-pendant',
        xPct: 74,
        yPct: 28,
        title: 'Linear Brass Dining Luminaire',
        material: 'Brushed Brass · 3000K Warm Diffuser',
        detail: 'Positioned cleanly above the 6-seater oak dining table to preserve skyline views.',
      },
    ],
  },
  {
    id: 'flat-bedroom',
    unitId: 'flat',
    name: 'Master Suite & Balcony',
    code: 'F5 · R03',
    floorLevel: 4,
    floorLabel: 'Floor 05 · +16m Signature 3BHK Flat',
    areaSpec: '390 sq ft Suite + Private Sky Terrace',
    floorFinish: 'Wide-Plank Smoked Oak & Textured Rug',
    imageUrl: '/images/interior-bedroom.jpg',
    summary:
      'Restorative primary bedroom with limewashed acoustic walls, backlit upholstered headboard, integrated floating nightstands, and sliding glass terrace doors overlooking the city.',
    hotspots: [
      {
        id: 'hs-headboard',
        xPct: 34,
        yPct: 54,
        title: 'Backlit Upholstered Headboard',
        material: 'Natural Linen · 2400K Perimeter LED',
        detail: 'Indirect evening glow eliminates harsh overhead glare before sleep.',
      },
      {
        id: 'hs-limewash',
        xPct: 38,
        yPct: 26,
        title: 'Mineral Limewash Wall Finish',
        material: 'Breathable Textured Mineral Plaster',
        detail: 'Adds tactile hand-troweled depth that catches warm bedside table lamps.',
      },
      {
        id: 'hs-balcony',
        xPct: 80,
        yPct: 55,
        title: 'Skyline Sliding Terrace',
        material: 'Flush Threshold Track · Laminated Glass Rail',
        detail: 'Uninterrupted indoor-outdoor airflow and panoramic twilight views.',
      },
    ],
  },
  // UNIT B: CORPORATE OFFICE & DESIGN STUDIO (L1 / L2)
  {
    id: 'office-boardroom',
    unitId: 'office',
    name: 'Glass Boardroom & Pantry',
    code: 'F3 · R01',
    floorLevel: 2,
    floorLabel: 'Floor 03 · +8m Corporate Office',
    areaSpec: '1,450 sq ft Executive Floorplate',
    floorFinish: 'Honed Concrete & Acoustic Loop Carpet',
    imageUrl: '/images/interior-kitchen-office.jpg',
    summary:
      'Contemporary architectural workplace uniting bronze-framed acoustic glass conference rooms, collaborative workstations, timber-slatted ceilings, and a dark marble coffee bar.',
    hotspots: [
      {
        id: 'hs-glass-wall',
        xPct: 44,
        yPct: 44,
        title: 'Acoustic Bronze Glass Partition',
        material: 'Anodized Bronze Frame · Acoustic Glass',
        detail: 'Maintains visual transparency across the studio while isolating boardroom sound.',
      },
      {
        id: 'hs-baffles',
        xPct: 82,
        yPct: 16,
        title: 'Slatted Timber Ceiling Baffles',
        material: 'Solid Oak Slats · Linear Cove Lighting',
        detail: 'Absorbs reverberation over the marble pantry and informal briefing counter.',
      },
      {
        id: 'hs-marble-bar',
        xPct: 75,
        yPct: 72,
        title: 'Executive Coffee & Pantry Island',
        material: 'Dark Veined Marble · Leather Barstools',
        detail: 'Dual-purpose hospitality counter for client welcomes and quick team reviews.',
      },
    ],
  },
  {
    id: 'office-vr',
    unitId: 'office',
    name: 'VR & Scale Model Studio',
    code: 'F4 · R02',
    floorLevel: 3,
    floorLabel: 'Floor 04 · +12m Design Suite',
    areaSpec: '1,100 sq ft Client Review Hall',
    floorFinish: 'Matte Architectural Concrete',
    imageUrl: '/images/vr-studio-people.jpg',
    summary:
      'Incredoo Architects’ dedicated VR Design Suite where clients inspect illuminated architectural scale models alongside full-wall 360° real-scale VR walkthroughs.',
    hotspots: [
      {
        id: 'hs-model',
        xPct: 33,
        yPct: 55,
        title: 'Illuminated Tower Scale Model',
        material: 'Precision Acrylic & Brass Massing',
        detail: 'Shows podium setbacks, sky terraces, and facade rhythm at 1:100 scale.',
      },
      {
        id: 'hs-vr-headset',
        xPct: 68,
        yPct: 35,
        title: '1:1 Scale VR Headset Review',
        material: 'Headset & Mobile 360° Sync',
        detail: 'Clients verify room dimensions, ceiling height, and finishes before site work.',
      },
      {
        id: 'hs-proj',
        xPct: 90,
        yPct: 48,
        title: 'Live Stakeholder Projection Wall',
        material: 'High-Contrast Architectural Display',
        detail: 'Allows families and developer teams to view what the VR wearer sees in real time.',
      },
    ],
  },
  // UNIT C: BUILDING EXTERIOR, LOBBY & ROOFTOP (L0 / L4)
  {
    id: 'campus-lobby',
    unitId: 'campus',
    name: 'Arrival Plaza & Grand Lobby',
    code: 'TOWER · L0',
    floorLevel: 0,
    floorLabel: 'Level 00 · +0m Ground Arrival',
    areaSpec: 'Double-Height Travertine Atrium',
    floorFinish: 'Honed Travertine Marble Tiles',
    imageUrl: '/images/lobby-reception.jpg',
    summary:
      'Double-height stone and walnut arrival experience connecting landscaped reflecting pools and pedestrian courts to the main elevator and reception desk.',
    hotspots: [
      {
        id: 'hs-desk',
        xPct: 33,
        yPct: 64,
        title: 'Monolithic Travertine Desk',
        material: 'Bookmatched Travertine · Fluted Walnut Wall',
        detail: 'Anchored by warm recessed ceiling coves and double-height glazing.',
      },
      {
        id: 'hs-lounge',
        xPct: 74,
        yPct: 72,
        title: 'Visitor Lounge & Rug Court',
        material: 'Saddle Leather · Woven Wool Rug',
        detail: 'Intimate client greeting zone overlooking the landscaped reflecting pools.',
      },
    ],
  },
  {
    id: 'campus-exterior',
    unitId: 'campus',
    name: 'Tower Facade & Terraces',
    code: 'TOWER · EXT',
    floorLevel: 0,
    floorLabel: 'Exterior · Podium & Sky Terraces',
    areaSpec: 'Multi-Tier Mixed-Use Envelope',
    floorFinish: 'Paved Stone Plaza & Reflecting Water',
    imageUrl: '/images/hero-tower.jpg',
    summary:
      'Sculpted stone floor slabs, cantilevered bronze canopies, planted sky pockets, and full-height glazing framing warm interior life at twilight.',
    hotspots: [
      {
        id: 'hs-podium',
        xPct: 50,
        yPct: 62,
        title: 'Double-Height Glazed Podium',
        material: 'Travertine Piers · Low-Iron Glass',
        detail: 'Creates a porous, glowing street edge welcoming residents and office visitors.',
      },
      {
        id: 'hs-pool',
        xPct: 47,
        yPct: 84,
        title: 'Arrival Reflecting Water Court',
        material: 'Dark Basalt Basin · Linear Perimeter Glow',
        detail: 'Mirrors the illuminated facade and softens urban arrival acoustics.',
      },
    ],
  },
  {
    id: 'campus-rooftop',
    unitId: 'campus',
    name: 'Rooftop Sky Deck & Pool',
    code: 'F10 · SKY',
    floorLevel: 9,
    floorLabel: 'Floor 10 · +36m Sky Pavilion',
    areaSpec: 'Panoramic Pergola & Infinity Pool',
    floorFinish: 'Weathered Teak Wood Deck',
    imageUrl: '/images/rooftop-skydeck.jpg',
    summary:
      'Elevated rooftop sanctuary beneath slatted bronze-and-timber louvers with an infinity plunge pool and unobstructed city skyline views.',
    hotspots: [
      {
        id: 'hs-pergola',
        xPct: 26,
        yPct: 34,
        title: 'Louvered Timber & Bronze Pergola',
        material: 'Anodized Aluminum · Integrated LEDs',
        detail: 'Balances daytime solar shade with warm ambient hospitality lighting at dusk.',
      },
      {
        id: 'hs-infinity',
        xPct: 72,
        yPct: 68,
        title: 'Infinity Plunge Pool & Glass Parapet',
        material: 'Basalt Pool Basin · Frameless Glass Guard',
        detail: 'Aligns water horizon directly with evening skyline vistas.',
      },
    ],
  },
];

export const FOOTPRINT_NODES: FootprintNode[] = [
  {
    id: 'jabalpur',
    city: 'Jabalpur (HQ)',
    region: 'Madhya Pradesh · Studio & VR Suite',
    x: 56,
    y: 52,
    projectIds: [],
    highlightMetric: 'Napier Town & Gole Bazar HQ',
  },
  {
    id: 'dubai',
    city: 'Dubai, UAE',
    region: 'International Highrise',
    x: 11,
    y: 44,
    projectIds: [1],
    highlightMetric: 'Opalz Danube Properties · 2022',
  },
  {
    id: 'dehradun',
    city: 'Dehradun',
    region: 'Uttarakhand',
    x: 53,
    y: 23,
    projectIds: [7],
    highlightMetric: '27 Cross Road Township · 2021',
  },
  {
    id: 'moradabad',
    city: 'Moradabad',
    region: 'Uttar Pradesh',
    x: 55,
    y: 29,
    projectIds: [11],
    highlightMetric: 'Shradha Metropolis · 108-Acre Smart City',
  },
  {
    id: 'gurgaon',
    city: 'Gurgaon / Delhi NCR',
    region: 'Haryana / New Delhi',
    x: 49,
    y: 30,
    projectIds: [9],
    highlightMetric: "DLF's Residential Building · 2022",
  },
  {
    id: 'neemrana',
    city: 'Neemrana & Alwar',
    region: 'Rajasthan',
    x: 45,
    y: 34,
    projectIds: [3, 8],
    highlightMetric: 'Maharaja Mansion & The Mount Lake Resort',
  },
  {
    id: 'mumbai',
    city: 'Mumbai',
    region: 'Maharashtra',
    x: 37,
    y: 63,
    projectIds: [6],
    highlightMetric: 'Ashapura Apartment · 2022',
  },
  {
    id: 'hyderabad',
    city: 'Hyderabad',
    region: 'Telangana',
    x: 53,
    y: 68,
    projectIds: [2, 5, 10],
    highlightMetric: 'Urban Habitat (2.73 Ac), Tranquil East & Otherside Resort',
  },
  {
    id: 'andhra',
    city: 'Andhra Pradesh',
    region: 'Southern India',
    x: 58,
    y: 74,
    projectIds: [4],
    highlightMetric: 'HRT Nirvana · 2022',
  },
  {
    id: 'cuttack',
    city: 'Cuttack',
    region: 'Odisha',
    x: 74,
    y: 58,
    projectIds: [12],
    highlightMetric: 'Metro King Court · 2022',
  },
];

export const CREATIVE_STAGES: CreativeStage[] = [
  {
    index: 1,
    code: '01',
    name: 'Preparation',
    subtitle: 'research, inspiration',
    studioFocus: 'Site Brief, Bylaws & Feasibility',
    summary:
      'Every commission opens with a structured site study, regulatory assessment, preliminary budget framing, and spatial inspiration aligned to local climate and urban context.',
    deliverables: ['Site requirement audit', 'Local bylaw compliance check', 'Preliminary budget envelope'],
    linkedService: 'Initial Architectural Consultation',
    metricLabel: 'Consultation Slot',
    metricValue: 45,
    metricSuffix: 'm',
  },
  {
    index: 2,
    code: '02',
    name: 'Incubation',
    subtitle: 'letting ideas simmer',
    studioFocus: '2D Spatial Planning & Massing',
    summary:
      'Floor plates, structural grids, circulation cores, and natural light corridors are iterated until proportions settle into effortless architectural clarity.',
    deliverables: ['Custom 2D floor plans', 'Structural massing studies', 'Orientation & daylight fit'],
    linkedService: 'Architecture Design & Drawings',
    metricLabel: 'Drawings Brief',
    metricValue: 30,
    metricSuffix: 'm',
  },
  {
    index: 3,
    code: '03',
    name: 'Illumination',
    subtitle: 'the aha moment',
    studioFocus: '3D Renders, AR & 360° VR Reveal',
    summary:
      'Clients step directly inside their unbuilt home, tower, or resort at real human scale through Incredoo’s VR Design Suite and cinematic walkthroughs.',
    deliverables: ['360° VR interactive tour', '3D facade & lighting renders', 'AR property preview'],
    linkedService: '360 VR Architectural Tours',
    metricLabel: 'Virtual Reality',
    metricValue: 360,
    metricSuffix: '°',
  },
  {
    index: 4,
    code: '04',
    name: 'Evaluation',
    subtitle: 'reflect & choose',
    studioFocus: 'Material Palettes & Cost Control',
    summary:
      'Walkthrough insights catch layout friction early—allowing stakeholders to compare textures, smart lighting temperatures, and material economics before breaking ground.',
    deliverables: ['Material & finish mood boards', 'Lighting temperature simulation', 'Cost-optimization review'],
    linkedService: 'Interior Design Services',
    metricLabel: 'Interior Session',
    metricValue: 60,
    metricSuffix: 'm',
  },
  {
    index: 5,
    code: '05',
    name: 'Elaboration',
    subtitle: 'refine & execute',
    studioFocus: 'Working Drawings & Site Supervision',
    summary:
      'Precision construction drawings transfer cleanly to site through turnkey management, contractor coordination, material quality checks, and milestone supervision.',
    deliverables: ['Good-for-construction sets', 'Contractor & timeline tracking', 'Turnkey site quality checks'],
    linkedService: 'Construction Management & Supervision',
    metricLabel: 'Site Turnkey Desk',
    metricValue: 60,
    metricSuffix: 'm',
  },
];

export const STUDIO_SERVICES: StudioService[] = [
  {
    id: 'initial-consultation',
    number: '01',
    title: 'Initial Architectural Consultation',
    tagline: 'Expert design, spatial planning & budget guidance.',
    duration: '45–60 min',
    durationNote: '45 min summary slot (up to 1 hr full project review)',
    fee: 'As Per Discussion',
    location: 'Gole Bazar, Jabalpur / Online',
    summary:
      'A focused first consultation to unpack your project vision, inspect site constraints, explore layout and structural possibilities, and establish preliminary budget & building bylaw direction for villas, homes, and sustainable commercial buildings.',
    highlights: ['Site requirement evaluation', 'Preliminary budget estimates', 'Local building regulation review'],
    sourceUrl: 'https://www.incredooarchitect.com/service-page/initial-architectural-consultation',
  },
  {
    id: 'architecture-drawings',
    number: '02',
    title: 'Architecture Design & Drawings',
    tagline: 'State-of-the-art designs for residential & commercial projects.',
    duration: '30 min',
    fee: 'As Per Discussion',
    location: 'Gole Bazar, Jabalpur / Online',
    summary:
      'Comprehensive architectural design deliverables spanning custom 2D layouts, spatial planning, and sculpted 3D facade elevations tailored to site geometry and municipal approvals.',
    highlights: ['Custom 2D floor-plan concepts', '3D elevation & massing design', 'Local building-regulation compliance'],
    sourceUrl: 'https://www.incredooarchitect.com/service-page/architecture-design-drawings',
  },
  {
    id: 'interior-design',
    number: '03',
    title: 'Interior Design Services',
    tagline: 'Personalized and collaborative design for home or corporate spaces.',
    duration: '1 hour',
    fee: 'As Per Discussion',
    location: 'Gole Bazar, Jabalpur / Online',
    summary:
      'Bespoke interior environments balancing warmth, luxury, and daily utility across living rooms, modular kitchens, bedrooms, and corporate headquarters.',
    highlights: ['Mood boards & material selection', 'Smart lighting concepts', 'Ergonomic furniture layouts'],
    sourceUrl: 'https://www.incredooarchitect.com/service-page/interior-design-services',
  },
  {
    id: 'construction-supervision',
    number: '04',
    title: 'Construction Management & Supervision',
    tagline: 'Turnkey site supervision and end-to-end execution for peace of mind.',
    duration: '1 hour',
    fee: 'As Per Discussion',
    location: 'Gole Bazar, Jabalpur / On-Site',
    summary:
      'Bridge drawings to built reality with disciplined contractor coordination, regular material-quality inspections, schedule tracking, and transparent cost optimization.',
    highlights: ['Material-quality verification', 'Contractor workflow coordination', 'Spec adherence & cost optimization'],
    sourceUrl: 'https://www.incredooarchitect.com/service-page/construction-management-supervision',
  },
  {
    id: 'vr-tours',
    number: '05',
    title: '360 VR Architectural Tours',
    tagline: 'Step inside your future space with fully immersive 3D walkthroughs.',
    duration: '1 hour',
    fee: 'As Per Discussion',
    location: 'Gole Bazar, Jabalpur / VR Suite',
    summary:
      'Interactive 360-degree virtual tours allowing homeowners, developers, and investors to experience true interior scale, surface textures, lighting moods, and exterior views pre-construction.',
    highlights: ['Real-scale headset & mobile tours', 'Interactive material & lighting checks', 'Investor & sales presentation ready'],
    sourceUrl: 'https://www.incredooarchitect.com/service-page/360-vr-architectural-tours',
  },
  {
    id: 'architectural-animations',
    number: '06',
    title: 'Architectural Animations & Films',
    tagline: 'High-quality cinematic walkthroughs and 3D architectural rendering.',
    duration: '1 hour',
    fee: 'As Per Discussion',
    location: 'Gole Bazar, Jabalpur / Remote',
    summary:
      'Broadcast-grade 3D animation reels and architectural flythroughs capturing natural daylight transitions, landscaping, interior flow, and skyline context for launches and pitch decks.',
    highlights: ['Photoreal natural daylight simulation', 'Landscaping & facade flythroughs', 'Developer marketing & pitch films'],
    sourceUrl: 'https://www.incredooarchitect.com/service-page/architectural-animations-films',
  },
];

export const STUDIO_PROJECTS: StudioProject[] = [
  {
    id: 1,
    name: 'Opalz Danube Properties',
    category: 'Apartment Project',
    filterGroup: 'Apartments',
    location: 'Dubai, UAE',
    year: 2022,
    type: 'Apartment Building',
    client: 'Danube Properties',
    renderUrl: '/images/hero-tower.jpg',
    imageUrl:
      'https://static.wixstatic.com/media/8f1eb5_21c47ef09013422387655391ae240e71~mv2.jpg/v1/fill/w_980%2Ch_551%2Cal_c%2Cq_85%2Cusm_0.66_1.00_0.01%2Cenc_auto/8f1eb5_21c47ef09013422387655391ae240e71~mv2.jpg',
    sourceUrl: 'https://www.incredooarchitect.com/projects/-opalz-danube-properties',
    featured: true,
  },
  {
    id: 2,
    name: 'Urban Habitat',
    category: 'Apartment Project',
    filterGroup: 'Apartments',
    location: 'Hyderabad, Telangana, India',
    year: 2022,
    type: 'Apartment Building',
    client: 'Vijeta Group',
    scale: '2.73 Acres',
    renderUrl: '/images/apartment-terrace.jpg',
    imageUrl:
      'https://static.wixstatic.com/media/8f1eb5_bf0230f4b242416895770702754f369c~mv2.jpg/v1/fill/w_980%2Ch_551%2Cal_c%2Cq_85%2Cusm_0.66_1.00_0.01%2Cenc_auto/8f1eb5_bf0230f4b242416895770702754f369c~mv2.jpg',
    sourceUrl: 'https://www.incredooarchitect.com/projects/urban-habitat',
    featured: true,
  },
  {
    id: 3,
    name: 'Maharaja Mansion',
    category: 'Apartment Project',
    filterGroup: 'Apartments',
    location: 'Neemrana, Rajasthan, India',
    year: 2021,
    type: 'Apartment Building',
    client: 'Gennext Infra',
    renderUrl: '/images/interior-living.jpg',
    imageUrl:
      'https://static.wixstatic.com/media/8f1eb5_42253c399639480fbc76aa9ae9e20075~mv2.jpg/v1/fill/w_980%2Ch_551%2Cal_c%2Cq_85%2Cusm_0.66_1.00_0.01%2Cenc_auto/8f1eb5_42253c399639480fbc76aa9ae9e20075~mv2.jpg',
    sourceUrl: 'https://www.incredooarchitect.com/projects/maharaja-mansion',
  },
  {
    id: 4,
    name: 'HRT Nirvana',
    category: 'Apartment Project',
    filterGroup: 'Apartments',
    location: 'Andhra Pradesh, India',
    year: 2022,
    type: 'Apartment Building',
    client: 'Private Commission',
    renderUrl: '/images/hero-tower.jpg',
    imageUrl:
      'https://static.wixstatic.com/media/8f1eb5_f1d5a0f132aa41dc8e75caaf367ea561~mv2.jpg/v1/fill/w_980%2Ch_551%2Cal_c%2Cq_85%2Cusm_0.66_1.00_0.01%2Cenc_auto/8f1eb5_f1d5a0f132aa41dc8e75caaf367ea561~mv2.jpg',
    sourceUrl: 'https://www.incredooarchitect.com/projects/hrt--nirvana',
    featured: true,
  },
  {
    id: 5,
    name: 'Tranquil East Apartment',
    category: 'Apartment Project',
    filterGroup: 'Apartments',
    location: 'Hyderabad, Telangana, India',
    year: 2021,
    type: 'Apartment Building',
    client: 'Vijeta Group',
    renderUrl: '/images/apartment-terrace.jpg',
    imageUrl:
      'https://static.wixstatic.com/media/8f1eb5_491f3df50c9b41e4a63f6f5f646650d5~mv2.jpg/v1/fill/w_980%2Ch_551%2Cal_c%2Cq_85%2Cusm_0.66_1.00_0.01%2Cenc_auto/8f1eb5_491f3df50c9b41e4a63f6f5f646650d5~mv2.jpg',
    sourceUrl: 'https://www.incredooarchitect.com/projects/tranquil-east-apartment',
    featured: true,
  },
  {
    id: 6,
    name: 'Ashapura Apartment',
    category: 'Apartment Project',
    filterGroup: 'Apartments',
    location: 'Mumbai, Maharashtra, India',
    year: 2022,
    type: 'Apartment Building',
    client: 'Ashapura Developers',
    renderUrl: '/images/interior-bedroom.jpg',
    imageUrl:
      'https://static.wixstatic.com/media/8f1eb5_c4a560b116414158aa381e92f174e870~mv2.jpg/v1/fill/w_980%2Ch_945%2Cal_c%2Cq_85%2Cusm_0.66_1.00_0.01%2Cenc_auto/8f1eb5_c4a560b116414158aa381e92f174e870~mv2.jpg',
    sourceUrl: 'https://www.incredooarchitect.com/projects/ashapura-apartment',
  },
  {
    id: 7,
    name: '27 Cross Road',
    category: 'Township Project',
    filterGroup: 'Townships & Smart Cities',
    location: 'Dehradun, Uttarakhand, India',
    year: 2021,
    type: 'Township',
    client: 'Mahalaxmi Group',
    renderUrl: '/images/township-aerial.jpg',
    imageUrl:
      'https://static.wixstatic.com/media/8f1eb5_4ac4ec237ad24320a6c442b2fa9838fe~mv2.jpg/v1/fill/w_980%2Ch_551%2Cal_c%2Cq_85%2Cusm_0.66_1.00_0.01%2Cenc_auto/8f1eb5_4ac4ec237ad24320a6c442b2fa9838fe~mv2.jpg',
    sourceUrl: 'https://www.incredooarchitect.com/projects/27-cross-road',
    featured: true,
  },
  {
    id: 8,
    name: 'The Mount Lake Resort',
    category: 'Nature Farm Resort',
    filterGroup: 'Resorts',
    location: 'Alwar, Rajasthan, India',
    year: 2020,
    type: 'Resort',
    client: 'Pacific Farmlands',
    renderUrl: '/images/resort-courtyard.jpg',
    imageUrl:
      'https://static.wixstatic.com/media/8f1eb5_4d3ac96ee786454f987eaa6c20a6f785~mv2.jpg/v1/fill/w_980%2Ch_551%2Cal_c%2Cq_85%2Cusm_0.66_1.00_0.01%2Cenc_auto/8f1eb5_4d3ac96ee786454f987eaa6c20a6f785~mv2.jpg',
    sourceUrl: 'https://www.incredooarchitect.com/projects/the-mount-lake-resort',
  },
  {
    id: 9,
    name: "DLF's Residential Building",
    category: 'Apartment Project',
    filterGroup: 'Apartments',
    location: 'Gurgaon, New Delhi, India',
    year: 2022,
    type: 'Apartment Building',
    client: 'DLF',
    renderUrl: '/images/interior-kitchen-office.jpg',
    imageUrl:
      'https://static.wixstatic.com/media/8f1eb5_2ba833f1499f45aaa83ee2992ea2697c~mv2.jpg/v1/fill/w_980%2Ch_551%2Cal_c%2Cq_85%2Cusm_0.66_1.00_0.01%2Cenc_auto/8f1eb5_2ba833f1499f45aaa83ee2992ea2697c~mv2.jpg',
    sourceUrl: "https://www.incredooarchitect.com/projects/dlf's-residential-building",
  },
  {
    id: 10,
    name: 'Otherside Resort',
    category: 'Resort Project',
    filterGroup: 'Resorts',
    location: 'Hyderabad, Telangana, India',
    year: 2021,
    type: 'Resort',
    client: 'Vijeta Group',
    renderUrl: '/images/resort-courtyard.jpg',
    imageUrl:
      'https://static.wixstatic.com/media/8f1eb5_95324b6cd66a46c8b578faed4521bf5f~mv2.jpg/v1/fill/w_980%2Ch_551%2Cal_c%2Cq_85%2Cusm_0.66_1.00_0.01%2Cenc_auto/8f1eb5_95324b6cd66a46c8b578faed4521bf5f~mv2.jpg',
    sourceUrl: 'https://www.incredooarchitect.com/projects/otherside-resort',
    featured: true,
  },
  {
    id: 11,
    name: 'Shradha Metropolis',
    category: 'Smart Township Project',
    filterGroup: 'Townships & Smart Cities',
    location: 'Moradabad, Uttar Pradesh, India',
    year: 2020,
    type: '108-Acre Smart City',
    client: 'Kalaskar Group',
    scale: '108 Acres',
    renderUrl: '/images/township-aerial.jpg',
    imageUrl:
      'https://static.wixstatic.com/media/84770f_59d21b1cc8db4db7b40a75aa8a80b0c2~mv2.jpg/v1/fill/w_980%2Ch_1470%2Cal_c%2Cq_85%2Cusm_0.66_1.00_0.01%2Cenc_auto/84770f_59d21b1cc8db4db7b40a75aa8a80b0c2~mv2.jpg',
    sourceUrl: 'https://www.incredooarchitect.com/projects/shradha-metropolis',
  },
  {
    id: 12,
    name: 'Metro King Court',
    category: 'Residential Colony',
    filterGroup: 'Townships & Smart Cities',
    location: 'Cuttack, Odisha, India',
    year: 2022,
    type: 'Residential Colony',
    client: 'Metro Group',
    renderUrl: '/images/apartment-terrace.jpg',
    imageUrl:
      'https://static.wixstatic.com/media/8f1eb5_ed139fc32fea40be964f54b65731353f~mv2.jpg/v1/fill/w_980%2Ch_551%2Cal_c%2Cq_85%2Cusm_0.66_1.00_0.01%2Cenc_auto/8f1eb5_ed139fc32fea40be964f54b65731353f~mv2.jpg',
    sourceUrl: 'https://www.incredooarchitect.com/projects/metro-king-court',
  },
];

export const XR_CATEGORIES: XRCategory[] = [
  {
    id: 'highrises',
    name: 'Highrises',
    headline: 'Tower massing, sky-deck sightlines & solar exposure in 1:1 VR.',
    description:
      'Inspect balcony depth, facade shading fins, podium circulation, and skyline views from every apartment floor prior to structural tendering.',
    fov: 92,
    imageUrl: '/images/hero-tower.jpg',
    layers: ['Podium Landscape', 'Typical Floor Stack', 'Crown & Night Illumination'],
    useCase: 'Pre-launch developer sales galleries & structural design review',
  },
  {
    id: 'interiors',
    name: 'Interiors',
    headline: 'Switch stone slabs, veneer grains & warm ambient lighting live.',
    description:
      'Step inside living suites, modular kitchens, and boardrooms using headsets or mobile devices to verify custom furniture clearances and finish contrast.',
    fov: 78,
    imageUrl: '/images/interior-living.jpg',
    layers: ['Custom Millwork', '2700K/4000K Smart Luminaires', 'Acoustic & Material Map'],
    useCase: 'Homeowner & corporate stakeholder sign-off without costly rework',
  },
  {
    id: 'townships',
    name: 'Townships',
    headline: 'Navigate 100+ acre masterplans from aerial masterview to street scale.',
    description:
      'Move effortlessly from macro road hierarchies, parks, and clubhouses down to individual residential plots and street-edge perspectives.',
    fov: 104,
    imageUrl: '/images/township-aerial.jpg',
    layers: ['Masterplan Spine', 'Landscape & Lake Buffer', 'Clubhouse Thresholds'],
    useCase: 'Smart-city planning & multi-phase township investor briefings',
  },
  {
    id: 'commercial',
    name: 'Commercial',
    headline: 'Validate lobby volume, daylight penetration & signage visibility.',
    description:
      'Test retail frontage sightlines, atrium glazing, and workplace circulation under realistic morning, noon, and dusk lighting rigs.',
    fov: 86,
    imageUrl: '/images/interior-kitchen-office.jpg',
    layers: ['Atrium & Core', 'Curtain-Wall Glare Study', 'Wayfinding Sightlines'],
    useCase: 'Corporate HQ approvals & commercial leasing previews',
  },
  {
    id: 'hospitality',
    name: 'Hospitality',
    headline: 'Experience lakeside cottages, arrival courts & twilight resort ambiance.',
    description:
      'Walk guests through arrival pavilions, pool decks, and nature villas before site clearing begins, validating privacy corridors and landscape framing.',
    fov: 96,
    imageUrl: '/images/resort-courtyard.jpg',
    layers: ['Arrival Pavilion', 'Waterfront Deck', 'Dusk Landscape Mood'],
    useCase: 'Resort concept sign-off & boutique hospitality marketing',
  },
];

export const INTERIOR_STUDIES: InteriorStudy[] = [
  {
    id: 'living-suite',
    room: 'Living Suites & Lounges',
    renderCode: 'VIEW 01 — RENDER 05',
    lightingMode: 'Warm Dusk 2700K · Indirect Cove + Accent Spots',
    imageUrl: '/images/interior-living.jpg',
    materials: ['Fluted Walnut', 'Brushed Bronze Trim', 'Honed Travertine'],
    summary:
      'Double-height spatial proportions paired with layered warm ambient grazing and bespoke seating layouts tested at human eye level.',
  },
  {
    id: 'modular-kitchen',
    room: 'Modular Kitchens & Corporate Studios',
    renderCode: 'VIEW 03 — RENDER 02',
    lightingMode: 'Task Neutral 3800K · Linear Pendant & Timber Baffles',
    imageUrl: '/images/interior-kitchen-office.jpg',
    materials: ['Veined Stone Island', 'Smoked Glass Partitions', 'Acoustic Timber'],
    summary:
      'Ergonomic kitchen islands and glass-walled executive workspaces calibrated for daylight balance, hospitality, and daily focus.',
  },
  {
    id: 'primary-bedrooms',
    room: 'Private Bedrooms & Terraces',
    renderCode: 'VIEW 06 — R12',
    lightingMode: 'Gallery Amber 2400K · Soft Perimeter Glow',
    imageUrl: '/images/interior-bedroom.jpg',
    materials: ['Textured Limewash', 'Natural Linen Drapery', 'Smoked Oak'],
    summary:
      'Restorative acoustic warmth, integrated headboard lighting scenes, and terrace skyline framing verified before fabrication.',
  },
  {
    id: 'hospitality-decks',
    room: 'Resort Courtyards & Sky Decks',
    renderCode: 'VIEW 08 — RENDER 01',
    lightingMode: 'Twilight Reflection · Water Edge & Timber Walkways',
    imageUrl: '/images/resort-courtyard.jpg',
    materials: ['Weathered Teak Deck', 'Basalt Coping', 'Low-Iron Glazing'],
    summary:
      'Indoor-outdoor resort lounges and infinity courtyard thresholds crafted for evening sociability and tranquil waterfront views.',
  },
];

export const BLOG_ARTICLES: BlogArticle[] = [
  {
    id: 'vr-interior-design',
    title: 'The Impact of Virtual Reality on Interior Design',
    author: 'Incredoo Architects',
    published: 'Oct 2',
    updated: 'Updated Oct 13',
    readTime: '4 min read',
    url: 'https://www.incredooarchitect.com/post/using-vr-technology-in-interior-design-to-transform-spaces',
    excerpt:
      'How Incredoo Architects’ VR Design Suite brings full-scale rooms to headsets and mobile devices before a single material is ordered.',
    keyPoints: [
      'VR lets clients step inside an interactive digital twin of a room or full building before execution begins.',
      'Visual clarity at 1:1 scale exposes true furniture proportions, finish contrast, and lighting warmth.',
      'Early spatial testing detects design friction before costly site rework.',
      'Interactive exploration through Incredoo Architects’ VR Design Suite accelerates stakeholder alignment across VR headsets and mobile devices.',
      'Practical workflow impact spans space planning, material selection, lighting scenes, and custom furniture fit.',
    ],
  },
  {
    id: 'online-residential-architects',
    title: 'Top Online Residential Architects in India',
    author: 'Incredoo Architects',
    published: 'Sep 3',
    readTime: '4 min read',
    url: 'https://www.incredooarchitect.com/post/top-online-residential-architects-in-india',
    excerpt:
      'Connecting homeowners across India with architectural precision, 3D modeling, and AR/VR walkthroughs remotely.',
    keyPoints: [
      'Online architectural consultations connect clients across India with studio leadership regardless of city.',
      'Direct digital reviews reduce travel friction and overhead while keeping design rigor intact.',
      'AR/VR and 3D BIM visualization allow remote families and developers to walk through spaces before breaking ground.',
      'Structured review milestones deliver faster communication, approvals, and drawing revisions.',
    ],
  },
  {
    id: 'booking-360-vr-presentation',
    title: 'Booking a 360 VR Project Presentation: Step Into the Future of Design',
    author: 'Incredoo Architects',
    published: 'Sep 3',
    readTime: '3 min read',
    url: 'https://www.incredooarchitect.com/post/booking-a-360-vr-project-presentation-step-into-the-future-of-design',
    excerpt:
      'Why interactive 360° project presentations turn complex floor plans into confident spatial decisions.',
    keyPoints: [
      '360° presentations unlock immersive interior and exterior walkthroughs for homes and offices ahead of construction.',
      'True-scale depth cues replace flat elevation guesswork with intuitive spatial comprehension.',
      'Early walkthrough reviews support confident sign-offs across investors, families, and execution teams.',
      'Clear pre-construction visualization cuts down late-stage design changes and schedule delays.',
    ],
  },
];

export const STUDIO_FAQS = [
  {
    q: 'How does Incredoo act as a 360-degree Single Point of Contact?',
    a: 'We unite early site consultation, 2D floor plans and 3D elevations, interior design, 360° AR/VR walkthroughs, and turnkey construction supervision under one accountable architectural practice.',
  },
  {
    q: 'Do you work outside Jabalpur and Madhya Pradesh?',
    a: 'Yes. While our studios are in Napier Town and Gole Bazar (Wright Town), Jabalpur, our portfolio spans Hyderabad, Mumbai, Gurgaon / New Delhi, Dehradun, Neemrana, Alwar, Moradabad, Cuttack, Andhra Pradesh, and Dubai, UAE—supported by online consultations and remote VR reviews.',
  },
  {
    q: 'How are consultation fees and project pricing structured?',
    a: 'Every consultation and architectural scope is quoted transparently “As Per Discussion” after reviewing plot size, project typology, deliverables, and supervision depth.',
  },
  {
    q: 'Can we walk through our interiors or building in VR before construction starts?',
    a: 'Yes. Through Incredoo Architects’ VR Design Suite and 360 VR Architectural Tours, clients inspect real-scale rooms, material combinations, and lighting moods on VR headsets or mobile devices prior to site execution.',
  },
];
