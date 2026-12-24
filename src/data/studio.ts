export interface ServiceItem {
  readonly id: string;
  readonly index: string;
  readonly title: string;
  readonly universe: string;
  readonly description: string;
  readonly visualDirection: string;
  readonly capabilities: ReadonlyArray<string>;
  readonly telemetry: string;
  readonly mode: "ugc" | "film" | "campaign" | "dtc";
}

export interface WorkItem {
  readonly slug: string;
  readonly index: string;
  readonly code: string;
  readonly title: string;
  readonly subtitle: string;
  readonly statusLabel: "SPECULATIVE CONCEPT";
  readonly discipline: string;
  readonly year: string;
  readonly primaryImage: string;
  readonly secondaryImage: string;
  readonly aspectClass: string;
  readonly layout: "full-panel" | "asymmetric-left" | "asymmetric-right" | "editorial-wide";
  readonly concept: string;
  readonly creativeDirection: string;
  readonly visualExploration: string;
  readonly finalVisuals: string;
  readonly productionApproach: string;
  readonly deliverables: ReadonlyArray<string>;
}

export interface ProcessStep {
  readonly index: string;
  readonly title: string;
  readonly description: string;
  readonly detail: string;
}

export interface LabExperiment {
  readonly id: "liquid" | "materials" | "procedural" | "typography";
  readonly index: string;
  readonly title: string;
  readonly subtitle: string;
  readonly description: string;
  readonly controlsHint: string;
}

export const MANIFESTO_COPY = {
  eyebrow: "01 / THE CREATIVE MANIFESTO",
  lines: ["THE ORDINARY", "IS ALREADY", "OVERCROWDED."] as const,
  paragraphs: [
    "We believe the next generation of advertising won't be limited by traditional production.",
    "We combine artificial intelligence, unconventional thinking, and intentional art direction to create visual experiences that challenge expectations.",
  ],
  closingLine: "Not more content. More imagination.",
} as const;

export const WORK_PROJECTS: ReadonlyArray<WorkItem> = [
  {
    slug: "object-001",
    index: "01",
    code: "OBJECT / 001",
    title: "OBJECT / 001",
    subtitle: "A surreal luxury perfume advertising campaign.",
    statusLabel: "SPECULATIVE CONCEPT",
    discipline: "Cinematic Product Film & Key Visuals",
    year: "2026",
    primaryImage: "/media/work-monolith.jpg",
    secondaryImage: "/media/work-object-detail.jpg",
    aspectClass: "aspect-[16/9]",
    layout: "full-panel",
    concept:
      "A speculative scent campaign rejecting floral clichés in favor of architectural weight. Obsidian glass emerges from still liquid mercury—framing fragrance as sculptural permanence.",
    creativeDirection:
      "Strictly monochromatic chiaroscuro lighting across obsidian, carbon, and cold silver highlights. Camera movement stays glacially slow, allowing surface tension and specular edges to carry the emotional gravity.",
    visualExploration:
      "We tested intersecting dark glass planes against ripple interference simulations—balancing razor-sharp silhouette readability with physical 35mm grain texture.",
    finalVisuals:
      "30-second hero launch film treatment, wide anamorphic campaign stills, and macro fluid-plane key visuals engineered for outdoor & digital monolith placements.",
    productionApproach:
      "AI-assisted fluid and refraction studies fused with procedural 3D form locking, custom tonal LUT calibration, and frame-by-frame specular refinement.",
    deliverables: [
      "30s Hero Film Treatment",
      "Anamorphic Campaign Stills",
      "Macro Surface Studies",
      "Sonic & Pacing Direction",
    ],
  },
  {
    slug: "form-002",
    index: "02",
    code: "FORM / 002",
    title: "FORM / 002",
    subtitle: "A futuristic wearable technology product film.",
    statusLabel: "SPECULATIVE CONCEPT",
    discipline: "Experimental Film & Material Direction",
    year: "2026",
    primaryImage: "/media/work-kinetic.jpg",
    secondaryImage: "/media/work-form-detail.jpg",
    aspectClass: "aspect-[3/4]",
    layout: "asymmetric-left",
    concept:
      "An unbranded speculative hardware & technical outerwear film exploring how articulated carbon weave and liquid-chrome plates respond to human motion inside a brutalist void.",
    creativeDirection:
      "Sharp studio strobe contrast, monumental concrete geometry, and tactile contrast between matte carbon fiber and liquid chrome armor seams.",
    visualExploration:
      "Prototyped impossible folding joint physics and smoked visor reflections before physical fabrication—treating wearable hardware like living industrial sculpture.",
    finalVisuals:
      "Vertical kinetic lookbook frames, high-contrast macro seam studies, and strobe-lit reveal sequences built for modern cultural launches.",
    productionApproach:
      "Iterative generative silhouette synthesis steered by architectural camera grammar, material pass separation, and rigorous optical grading.",
    deliverables: [
      "Product Film Reveal",
      "Articulated Material Studies",
      "Vertical Kinetic Cutdowns",
      "Editorial Lookbook Plates",
    ],
  },
  {
    slug: "alter-003",
    index: "03",
    code: "ALTER / 003",
    title: "ALTER / 003",
    subtitle: "An experimental skincare campaign with liquid textures and surreal environments.",
    statusLabel: "SPECULATIVE CONCEPT",
    discipline: "AI UGC & Macro Editorial System",
    year: "2026",
    primaryImage: "/media/work-nocturne.jpg",
    secondaryImage: "/media/work-alter-detail.jpg",
    aspectClass: "aspect-[3/4]",
    layout: "asymmetric-right",
    concept:
      "A skincare speculative campaign replacing sterile pastel bathrooms with elemental darkness—Pairing smoked glass droppers, suspended silver droplets, and raw human profile shadow.",
    creativeDirection:
      "Intimate 35mm macro flash paired with cast human silhouettes on wet fractured slate, merging luxury cinema with natural creator-grade immediacy.",
    visualExploration:
      "Explored viscous serum ribbons and translucent suspended spheres hovering over mineral surfaces to make formulation texture visceral without words.",
    finalVisuals:
      "Dual-layer editorial portrait & macro system spanning vertical creator narratives and monolithic hero stills.",
    productionApproach:
      "Hybrid AI-directed macro fluid generation combined with natural cadence creator storytelling and cohesive monochrome film emulation.",
    deliverables: [
      "Experimental Hero Visuals",
      "AI UGC Storyboard Matrix",
      "Macro Viscosity Studies",
      "9:16 & 4:5 Campaign System",
    ],
  },
  {
    slug: "after-004",
    index: "04",
    code: "AFTER / 004",
    title: "AFTER / 004",
    subtitle: "A cinematic lifestyle product campaign.",
    statusLabel: "SPECULATIVE CONCEPT",
    discipline: "Brand World & Product Architecture",
    year: "2026",
    primaryImage: "/media/work-vessel.jpg",
    secondaryImage: "/media/work-after-detail.jpg",
    aspectClass: "aspect-[16/9]",
    layout: "editorial-wide",
    concept:
      "A speculative lifestyle hardware campaign centering an anodized titanium acoustic vessel suspended in architectural silence—reframing everyday objects as spatial artifacts.",
    creativeDirection:
      "Brutalist concrete corridors, sharp diagonal silver shafts of light, and low-lying volcanic mist creating instant spatial stillness.",
    visualExploration:
      "Studied scale juxtaposition between monumental brutalist interior halls and precision machined micro-perforations under directional sunlight.",
    finalVisuals:
      "Horizontal cinema frames, architectural environment plates, and spatial launch identity ready for flagship digital releases.",
    productionApproach:
      "Procedural 3D spatial staging unified with AI environmental lighting passes, optical lens flare restraint, and silver-to-obsidian tonal mapping.",
    deliverables: [
      "Lifestyle Campaign World",
      "Spatial Product Keyframes",
      "Brutalist Architecture Plates",
      "Launch Narrative System",
    ],
  },
];

export const SERVICES: ReadonlyArray<ServiceItem> = [
  {
    id: "ai-ugc",
    index: "SERVICE 01",
    title: "AI UGC",
    universe: "HUMAN CADENCE // NATURAL ENVIRONMENTS",
    description:
      "Authentic-feeling creator-style advertising for brands that want to communicate naturally and creatively.",
    visualDirection:
      "Cinematic portrait compositions, natural environments, human-centered storytelling.",
    capabilities: [
      "Naturalistic pacing, breath & micro-expression direction",
      "Creator-style narratives without production bottlenecks",
      "Multi-hook variations engineered for modern platforms",
    ],
    telemetry: "24FPS // PORTRAIT APERTURE // 9:16 + 4:5",
    mode: "ugc",
  },
  {
    id: "cinematic-product-films",
    index: "SERVICE 02",
    title: "CINEMATIC PRODUCT FILMS",
    universe: "LIQUID CHROME // MACRO GRAVITY",
    description:
      "Surreal, premium product advertising built through AI-assisted production and intentional art direction.",
    visualDirection:
      "Chrome materials, floating objects, dramatic shadows, macro details.",
    capabilities: [
      "Impossible materials: liquid metal, smoked glass & basalt",
      "Anamorphic lens grammar and calibrated chiaroscuro light",
      "Hero launch films without physical soundstage limits",
    ],
    telemetry: "ANAMORPHIC 2.39:1 // SPECULAR CHROME // 4K",
    mode: "film",
  },
  {
    id: "creative-campaigns",
    index: "SERVICE 03",
    title: "CREATIVE CAMPAIGNS",
    universe: "EXPERIMENTAL SIGNAL // VISUAL DISTORTION",
    description:
      "Experimental concepts and visual storytelling designed to help brands stand apart.",
    visualDirection:
      "Abstract art direction, unexpected compositions, visual distortion.",
    capabilities: [
      "Concept worlds & cultural manifesto development",
      "Avant-garde typographic & architectural image systems",
      "Cohesive multi-format art direction built to linger",
    ],
    telemetry: "ART DIRECTION // KEY VISUALS // MANIFESTO",
    mode: "campaign",
  },
  {
    id: "dtc-creative-production",
    index: "SERVICE 04",
    title: "DTC CREATIVE PRODUCTION",
    universe: "CONTEMPORARY EDITORIAL // SCALABLE SYSTEMS",
    description:
      "Scalable advertising creative for ambitious direct-to-consumer brands.",
    visualDirection:
      "Editorial product photography, contemporary campaign compositions.",
    capabilities: [
      "Modular creative engines across paid social & flagships",
      "Rapid concept-to-delivery loops with zero taste decay",
      "Synchronized 16:9, 4:5, and 9:16 visual architecture",
    ],
    telemetry: "MODULAR OUTPUT // MULTI-RATIO // DTC SCALE",
    mode: "dtc",
  },
];

export const LAB_EXPERIMENTS: ReadonlyArray<LabExperiment> = [
  {
    id: "liquid",
    index: "EXP // 01",
    title: "LIQUID DISTORTION",
    subtitle: "Cursor-Controlled Mercury FBM Shader",
    description:
      "Real-time GLSL domain-warped fractional Brownian motion reacting to pointer proximity—synthesizing specular mercury ripples and caustic ridges in pure monochrome.",
    controlsHint: "Move cursor across the chamber and tune turbulence & contrast.",
  },
  {
    id: "materials",
    index: "EXP // 02",
    title: "MATERIAL PLAYGROUND",
    subtitle: "Interactive Metallic & Smoked Glass Study",
    description:
      "Switch live physically-based shaders across Liquid Chrome, Smoked Obsidian Glass, Brushed Titanium, and Wireframe Topology under calibrated studio lightformers.",
    controlsHint: "Select surface shader & manipulate light azimuth.",
  },
  {
    id: "procedural",
    index: "EXP // 03",
    title: "PROCEDURAL OBJECT",
    subtitle: "Twisted Architectural Torus-Core Morph",
    description:
      "Procedural vertex-displaced geometry combining architectural twist harmonics with organic noise deformation. Drag pointer to shift camera parallax.",
    controlsHint: "Adjust harmonic twist & morph amplitude in real time.",
  },
  {
    id: "typography",
    index: "EXP // 04",
    title: "EXPERIMENTAL TYPE",
    subtitle: "Kinetic Slit-Distortion Typography Field",
    description:
      "Typographic space treated as physical elastic matter—slit bands warp, track, and shift contrast dynamically along pointer coordinates.",
    controlsHint: "Sweep pointer horizontally and vertically across type planes.",
  },
];

export const PROCESS_STEPS: ReadonlyArray<ProcessStep> = [
  {
    index: "01",
    title: "DISCOVER",
    description:
      "Understand the brand, audience, product, and creative objective.",
    detail:
      "We dissect product truth, cultural tension, and commercial goals before visual direction begins.",
  },
  {
    index: "02",
    title: "CONCEPTUALIZE",
    description:
      "Develop original concepts, storyboards, and visual direction.",
    detail:
      "Architectural framing, lighting grammar, narrative hooks, and speculative reference frames.",
  },
  {
    index: "03",
    title: "PRODUCE",
    description:
      "Combine AI-assisted production, 3D techniques, and creative execution.",
    detail:
      "Custom generative workflows fused with procedural 3D, shaders, and intentional art direction.",
  },
  {
    index: "04",
    title: "REFINE",
    description:
      "Polish every frame, composition, movement, and detail.",
    detail:
      "Relentless curation of grain, pacing, material reflections, and typographic rhythm.",
  },
  {
    index: "05",
    title: "DELIVER",
    description:
      "Prepare finished creative assets for the intended platforms.",
    detail:
      "Production-ready masters across 16:9 cinema, 4:5 editorial, and 9:16 social ecosystems.",
  },
];

export const IDENTITY_COPY = {
  eyebrow: "06 / STUDIO IDENTITY",
  headline: "NOT ANOTHER PRODUCTION HOUSE.",
  statements: [
    "We are an independent creative studio exploring what happens when human imagination meets emerging technology.",
    "We don't believe technology replaces creative direction.",
    "We believe it expands what creative direction can achieve.",
  ],
} as const;

export const BUDGET_OPTIONS = [
  "Prefer to discuss",
  "$10k – $25k",
  "$25k – $50k",
  "$50k – $100k",
  "$100k+",
] as const;

export const SERVICE_OPTIONS = [
  "AI UGC",
  "Cinematic Product Films",
  "Creative Campaigns",
  "DTC Creative Production",
  "Experimental / Lab Commission",
] as const;
