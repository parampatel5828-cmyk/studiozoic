export interface CharacterProfile {
  readonly id: "director" | "disruptor";
  readonly code: string;
  readonly roleTitle: string;
  readonly name: string;
  readonly archetype: string;
  readonly mantra: string;
  readonly traits: ReadonlyArray<string>;
  readonly introHeadline: string;
  readonly paragraphs: ReadonlyArray<string>;
  readonly wittyFootnote: string;
  readonly artwork: string;
  readonly alt: string;
  readonly accentClass: string;
}

export const CHARACTER_PROFILES: Record<
  "director" | "disruptor",
  CharacterProfile
> = {
  director: {
    id: "director",
    code: "THE DIRECTOR / 001",
    roleTitle: "CHARACTER 01 — THE SKULL FIGURE",
    name: "THE DIRECTOR",
    archetype: "CONTROL // STRATEGY // PRECISION",
    mantra: "CREATIVE DIRECTION. PRECISION. EXECUTION.",
    traits: ["Deadpan", "Strategic", "Mysterious", "Obsessed with craft"],
    introHeadline: "Every frame has a reason. Even the eerie ones.",
    paragraphs: [
      "Every idea needs direction. Every frame needs intention. Every detail has a reason.",
      "The Director believes creativity without precision is just noise.",
    ],
    wittyFootnote:
      "Often found staring into the studio refrigerator at 2:14 AM looking for better contrast.",
    artwork: "/characters/scene-desk.jpg",
    alt: "The Director — tall hooded skull figure working at the studio laptop in midnight-blue light",
    accentClass: "border-[#3A2B4C] bg-[#141A31]/45",
  },
  disruptor: {
    id: "disruptor",
    code: "THE DISRUPTOR / 002",
    roleTitle: "CHARACTER 02 — THE BLACK CAT",
    name: "THE DISRUPTOR",
    archetype: "CHAOS // EXPERIMENTATION // IMAGINATION",
    mantra: "EXPERIMENTATION. CHAOS. IMAGINATION.",
    traits: ["Mischievous", "Curious", "Unpredictable", "Fearless"],
    introHeadline: "Knocked over your moodboard. Improved it.",
    paragraphs: [
      "Rules are interesting. Breaking them is more interesting.",
      "The Disruptor questions everything, experiments relentlessly, and finds possibilities where others see limitations.",
    ],
    wittyFootnote:
      "Has walked across every keyboard in the studio and accidentally invented three campaigns.",
    artwork: "/characters/scene-fridge.jpg",
    alt: "The Disruptor — small black cat with glowing eyes beside The Director gazing into luminous blue light",
    accentClass: "border-[#D99B52]/40 bg-[#3A2B4C]/30",
  },
};

export const CHARACTER_DIALOGUES = {
  heroTagline: "ONE MIND CONTROLS. ONE MIND DESTROYS.",
  heroSubline: "Two perspectives. One creative universe. No ordinary ideas.",
  sectionHeading: "MEET OUR LITTLE NIGHTMARES.",
  interactivePrompt: "WHO'S RUNNING THIS STUDIO?",
  finalStatement: "CONTROL THE VISION. UNLEASH THE CHAOS.",
  footerLine: "STAY WEIRD. CREATE FEARLESSLY.",
  processNotes: [
    "DIRECTOR NOTE: Strip away the obvious first.",
    "DIRECTOR NOTE: Concept locked. Cat still arguing.",
    "DIRECTOR NOTE: Running synthesis + shader passes.",
    "DIRECTOR NOTE: Calibrating grain, curve, and silence.",
    "DIRECTOR APPROVES. DISRUPTOR CELEBRATES.",
  ],
  labReactions: {
    liquid: "DISRUPTOR: Poke the mercury harder.",
    materials: "DIRECTOR: Inspecting chrome-to-obsidian tolerance.",
    procedural: "DISRUPTOR: Twist it until the geometry complains.",
    typography: "DISRUPTOR: Words behave better when bent.",
  },
} as const;

