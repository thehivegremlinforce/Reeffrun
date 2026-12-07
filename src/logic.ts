// Game rules, points and badges. Persistence is a tiny store interface.
// The MVP uses localStorage. A later server store can implement ReefStore.

export type Tier = "common" | "uncommon" | "rare" | "epic" | "legendary";
export type Mode = "play" | "practice" | "daily" | "cert" | "site";

export type Broad = { id: string; name: string; tip: string; more: string; crop: string };
export type Taxon = {
  id: string;
  name: string;
  broad: string;
  more: string;
  count: number;
  share: number;
  tier: Tier;
};
export type Site = {
  id: string;
  name: string;
  named: boolean;
  distanceKm: number | null;
  lat: number;
  lng: number;
  region: string;
  date: string;
  hardCoral: number;
  algae: number;
  softCoral: number;
  playable: boolean;
  conditionSource: string;
};
export type Point = {
  id: string;
  siteId: string;
  image: string;
  x: number;
  y: number;
  gold: boolean;
  taxonId: string | null;
  sourceCode: string | null;
  demoClass: string | null;
};
export type Manifest = {
  provenance: Record<string, string | number>;
  broads: Broad[];
  taxa: Taxon[];
  sites: Site[];
  points: Point[];
};

export type Vote = {
  pointId: string;
  choice: string;
  gold: boolean;
  correct: boolean | null;
  siteId: string;
  region: string;
  at: number;
  mode: Mode;
  ms: number;
};

export type Booking = {
  id: string;
  mentorId: string;
  slot: string;
  opensAt: number;
  messages: { from: "you" | "mentor"; text: string }[];
};

export type Save = {
  id: string;
  nickname: string;
  avatar: string;
  bio: string;
  helpTopics: string;
  favourite: string[];
  createdAt: number;
  earned: number;
  spent: number;
  combo: number;
  bestCombo: number;
  dayStreak: number;
  freeze: number;
  lastPlayDay: string;
  goldCorrect: number;
  goldTotal: number;
  byClass: Record<string, { ok: number; n: number }>;
  confusion: Record<string, number>;
  caught: Record<string, { at: number; pointId: string; tier: Tier }>;
  votes: Vote[];
  ledger: { at: number; amount: number; reason: string; siteId?: string }[];
  certified: boolean;
  certScore: number | null;
  redemptions: { item: string; at: number }[];
  pledge: number;
  owned: string[];
  frame: string;
  mapTheme: string;
  bookings: Booking[];
  blocks: string[];
  reports: { mentorId: string; at: number; note: string }[];
  explored: string[];
  helped: string[];
  consensusHits: number;
  chatsOpened: string[];
  seenBadges: string[];
  expertPaid: string[];
  roundsDone: number;
  tutorialLeft: number;
  settings: { reduced: boolean; large: boolean; contrast: boolean; sound: boolean; haptics: boolean };
  dailyDate: string;
  dailyDone: boolean;
  weekKey: string;
  weekCorrect: number;
  weekSite: Record<string, number>;
  personalClaimed: boolean;
  groupClaimed: boolean;
  sessionLabels: number;
  sessions: { day: string; labels: number; correct: number; gold: number }[];
  /** Labels on this phone, counted per programme reef the player chose. */
  byPlace: Record<string, number>;
  lastSeen: number;
  stock: { thongs: number; float: number; hat: number };
  /** Dive photos the player added on this device. Not sent to a server. */
  dives: DivePhoto[];
};

export type DivePhoto = {
  id: string;
  image: string;
  location: string;
  placeId: string;
  at: number;
};

export function diveCode(id: string) {
  const tail = (id || "reef").replace(/[^a-z0-9]/gi, "").slice(0, 4).toUpperCase();
  return `REEF-${tail || "REEF"}`;
}

export type QOption = { id: string; name: string; crop: string; broad: string };
export type Question = {
  point: Point;
  options: QOption[];
  correctId: string | null;
  fine: boolean;
  /** True when this card repeats a real expert point because that growth form is scarce. */
  demo?: boolean;
};

export type Line = { label: string; value: string };
export type Capture = {
  taxonId: string;
  name: string;
  tier: Tier;
  more: string;
  share: number;
  count: number;
  site: string;
  date: string;
  region: string;
  image: string;
  x: number;
  y: number;
  first: boolean;
};
export type BadgeInfo = {
  id: string;
  name: string;
  group: string;
  tierLabel: string;
  reef: string;
  shape: Shape;
  unique?: boolean;
};
export type Shape = "circle" | "triangle" | "hex" | "diamond" | "star";

export type AnswerOut = {
  save: Save;
  points: number;
  lines: Line[];
  correct: boolean | null;
  gold: boolean;
  tip: string;
  /** Short celebration or teaching line about the coral just classified. */
  fact: string;
  more: string;
  actualName: string;
  capture: Capture | null;
  consensus: boolean;
  firstMatch: boolean;
  streakNote: string;
  combo: number;
  newBadges: BadgeInfo[];
};

const KEY = "cor-reef-v1";

export const RANKS = [
  { at: 0, name: "Polyp" },
  { at: 200, name: "Coral Recruit" },
  { at: 500, name: "Patch Scout" },
  { at: 1000, name: "Reef Ranger" },
  { at: 2000, name: "Lagoon Warden" },
  { at: 4000, name: "Crest Captain" },
  { at: 8000, name: "Reef Guardian" },
];

export const RARITY_BONUS: Record<Tier, number> = {
  common: 0,
  uncommon: 10,
  rare: 25,
  epic: 50,
  legendary: 100,
};

export const TIER_RANK: Record<Tier, number> = {
  common: 0,
  uncommon: 1,
  rare: 2,
  epic: 3,
  legendary: 4,
};

const TIER_SHAPE: Record<string, { shape: Shape; reef: string }> = {
  Bronze: { shape: "circle", reef: "Polyp" },
  Silver: { shape: "triangle", reef: "Branch" },
  Gold: { shape: "hex", reef: "Colony" },
  Platinum: { shape: "diamond", reef: "Reef" },
};

export const SHORT: Record<string, string> = {
  "ACR-TCD": "Table Acropora",
  "ACR-BRA": "Branching Acropora",
  "ACR-PE": "Plate Acropora",
  "ACR-HIP": "Hispidose Acropora",
  "ACR-OTH": "Other Acropora",
  "FAV-MUS": "Massive coral",
  POCI: "Pocilloporidae",
  "POR-BRA": "Branching Porites",
  "POR-ENC": "Encrusting Porites",
  "POR-MASS": "Massive Porites",
  "OTH-HC": "Other hard coral",
  "ALC-SF": "Alcyoniidae",
  GORG: "Sea fans",
  "OTH-SF": "Other soft coral",
  DSUB: "Algal matrix",
  Turf: "Turf algae",
  Turfsa: "Turf and sand",
  MALG: "Macroalgae",
  MAENR: "Red macroalgae",
  CCA: "Crustose algae",
  Sand: "Sand",
  "OTH-SINV": "Sessile animals",
  "MOB-INV": "Mobile animals",
  WATER: "Water",
  Other: "Other",
};

/** Player answers are these four growth forms. Expert codes map only when the label says the shape. */
export const FORMS: { id: string; name: string; tip: string }[] = [
  { id: "branching", name: "Branching", tip: "Branches like a tree or antler." },
  { id: "plating", name: "Plating", tip: "Flat plates, tables or tiered sheets." },
  { id: "mounding", name: "Boulder", tip: "A dome or boulder. Also called mounding or massive coral." },
  { id: "other-coral", name: "Other coral", tip: "Coral, but not a clear branch, plate or boulder." },
];

/** One round of labels. The bar is game progress. Survey photos were swum near 10 m. */
export const DIVE_GOAL_M = 30;

export const DIVE_MARKS: { metres: number; label: string }[] = [
  { metres: 0, label: "Surface" },
  { metres: 10, label: "Survey depth" },
  { metres: 20, label: "Light fades" },
  { metres: 30, label: "Drop-off" },
];

export function diveMetres(done: number, total: number) {
  if (total <= 0) return 0;
  return Math.round((Math.min(Math.max(done, 0), total) / total) * DIVE_GOAL_M);
}

export function diveZone(metres: number) {
  if (metres >= DIVE_GOAL_M) return "Drop-off";
  if (metres >= 20) return "Light fades";
  if (metres >= 10) return "Survey depth";
  if (metres > 0) return "Sunlit water";
  return "Surface";
}

/** Facts follow the Great Reef Census categories. No invented survey figures. */
export const FORM_FACTS: Record<string, string[]> = {
  branching: [
    "Branching coral grows like a tree or antler and is one of the fastest reef builders. The branches give fish a place to hide.",
    "Branching corals are a favourite meal for crown-of-thorns starfish, so reefs rich in them need extra care.",
  ],
  plating: [
    "Table corals can grow extraordinarily fast and often exceed 1 m in diameter. The flat top shades the reef underneath, like a roof.",
    "Plating corals lie flat like a dinner plate, or a stingray. Look for a thin shelf that sticks out from the reef.",
  ],
  mounding: [
    "Boulder coral grows about 1 cm a year, slow and steady like an old-growth tree. Look for a smooth dome sitting on the reef.",
    "Boulder corals can range from about 50 cm to several metres across. They resist starfish and bleaching better than the fast growers.",
  ],
  "other-coral": [
    "Other coral is any live coral that is not a clear branch, plate or boulder. If it is alive and none of those shapes fit, this is the one.",
    "Soft corals can look flowy or fuzzy. Other hard corals can look bushy or bumpy.",
  ],
};

export function identifyFact(pointId: string, formId: string | null, _tier: Tier | null, _correct: boolean | null) {
  const facts = (formId && FORM_FACTS[formId]) || ["Match the outline to a branch, a plate, a boulder, or other live coral."];
  return facts[hash(pointId) % facts.length];
}

export const FORM_OF: Record<string, string> = {
  "ACR-BRA": "branching",
  "ACR-HIP": "branching",
  "POR-BRA": "branching",
  "ACR-PE": "plating",
  "ACR-TCD": "plating",
  "FAV-MUS": "mounding",
  "POR-MASS": "mounding",
  "ACR-OTH": "other-coral",
  "OTH-HC": "other-coral",
  POCI: "other-coral",
  "POR-ENC": "other-coral",
};

export function formOf(taxonId: string | null | undefined) {
  if (!taxonId) return null;
  return FORM_OF[taxonId] || null;
}

export function formById(id: string | null | undefined) {
  return FORMS.find((f) => f.id === id) || null;
}

export const REGION_LABEL: Record<string, string> = {
  "far-northern": "Far Northern",
  northern: "Northern",
  central: "Central",
  southern: "Southern",
};

export const MENTORS = [
  { id: "nori", name: "Nori", rank: "Reef Ranger", strong: "matrix", strongName: "Algal matrix", bio: "Demo mentor. Not a real person.", topics: "Telling turf from sand", avatar: "N" },
  { id: "kelp", name: "Kelp", rank: "Crest Captain", strong: "macro", strongName: "Macroalgae", bio: "Demo mentor. Not a real person.", topics: "Macroalgae and pink crusts", avatar: "K" },
  { id: "pip", name: "Pip", rank: "Patch Scout", strong: "soft", strongName: "Soft coral", bio: "Demo mentor. Not a real person.", topics: "Soft corals", avatar: "P" },
  { id: "silt", name: "Silt", rank: "Lagoon Warden", strong: "sand", strongName: "Sand", bio: "Demo mentor. Not a real person.", topics: "Sand and bare patches", avatar: "S" },
  { id: "tabby", name: "Tabby", rank: "Reef Guardian", strong: "hard", strongName: "Hard coral", bio: "Demo mentor. Not a real person.", topics: "Hard coral growth forms", avatar: "T" },
];

export const DEMOS = [
  { name: "Kelp (demo)", earned: 1260, week: 80, acc: 0.93, rare: "Legendary", gold: 70 },
  { name: "Nori (demo)", earned: 840, week: 120, acc: 0.88, rare: "Epic", gold: 40 },
  { name: "Pip (demo)", earned: 360, week: 40, acc: 0.71, rare: "Uncommon", gold: 18 },
  { name: "Silt (demo)", earned: 210, week: 20, acc: 0.64, rare: "Rare", gold: 12 },
];

export const DEMO_PLEDGE = 400;
export const GROUP_GOAL = 4;
export const PERSONAL_GOAL = 8;
export const SITE_TARGET = 6;

export function melbourneDay(d = new Date()) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Australia/Melbourne" }).format(d);
}

export function weekKey(day = melbourneDay()) {
  const [y, m, d] = day.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  const start = new Date(Date.UTC(y, 0, 1));
  const week = Math.ceil(((dt.getTime() - start.getTime()) / 86400000 + start.getUTCDay() + 1) / 7);
  return `${y}-W${week}`;
}

function addDays(iso: string, n: number) {
  const [y, m, d] = iso.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  dt.setUTCDate(dt.getUTCDate() + n);
  return dt.toISOString().slice(0, 10);
}

/** Streak still running today, from labels saved on this device. */
export function reefRun(s: Save, today = melbourneDay()) {
  const alive = !!s.lastPlayDay && (
    s.lastPlayDay === today
    || s.lastPlayDay === addDays(today, -1)
    || (s.lastPlayDay === addDays(today, -2) && s.freeze > 0)
  );
  const days = alive ? s.dayStreak : 0;
  const start = alive && s.lastPlayDay ? addDays(s.lastPlayDay, -(Math.max(days, 1) - 1)) : "";
  const week = Array.from({ length: 7 }, (_, i) => {
    const day = addDays(today, i - 6);
    const label = new Intl.DateTimeFormat("en-AU", { weekday: "narrow", timeZone: "UTC" }).format(new Date(`${day}T00:00:00Z`));
    const lit = !!start && day >= start && day <= (s.lastPlayDay || "");
    return { day, label, lit, today: day === today };
  });
  return { days, playedToday: s.lastPlayDay === today, week };
}

export function emptySave(): Save {
  return {
    id: Math.random().toString(36).slice(2, 10),
    nickname: "Reef guest",
    avatar: "R",
    bio: "",
    helpTopics: "",
    favourite: [],
    createdAt: Date.now(),
    earned: 0,
    spent: 0,
    combo: 0,
    bestCombo: 0,
    dayStreak: 0,
    freeze: 1,
    lastPlayDay: "",
    goldCorrect: 0,
    goldTotal: 0,
    byClass: {},
    confusion: {},
    caught: {},
    votes: [],
    ledger: [],
    certified: false,
    certScore: null,
    redemptions: [],
    pledge: 0,
    owned: [],
    frame: "",
    mapTheme: "night",
    bookings: [],
    blocks: [],
    reports: [],
    explored: [],
    helped: [],
    consensusHits: 0,
    chatsOpened: [],
    seenBadges: [],
    expertPaid: [],
    roundsDone: 0,
    tutorialLeft: 3,
    settings: { reduced: false, large: false, contrast: false, sound: false, haptics: true },
    dailyDate: "",
    dailyDone: false,
    weekKey: weekKey(),
    weekCorrect: 0,
    weekSite: {},
    personalClaimed: false,
    groupClaimed: false,
    sessionLabels: 0,
    sessions: [],
    byPlace: {},
    lastSeen: Date.now(),
    stock: { thongs: 40, float: 25, hat: 30 },
    dives: [],
  };
}

export interface ReefStore {
  load(): Save;
  save(s: Save): void;
}

export const browserStore: ReefStore = {
  load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) return emptySave();
      const parsed = JSON.parse(raw) as Partial<Save>;
      const base = emptySave();
      return {
        ...base,
        ...parsed,
        settings: { ...base.settings, ...(parsed.settings || {}) },
        stock: { ...base.stock, ...(parsed.stock || {}) },
        byClass: parsed.byClass || {},
        confusion: parsed.confusion || {},
        caught: parsed.caught || {},
        weekSite: parsed.weekSite || {},
        dives: parsed.dives || [],
        byPlace: parsed.byPlace || {},
      };
    } catch {
      return emptySave();
    }
  },
  save(s) {
    localStorage.setItem(KEY, JSON.stringify(s));
  },
};

export function balance(s: Save) {
  return s.earned - s.spent;
}

export function rankOf(earned: number) {
  let current = RANKS[0];
  let next: (typeof RANKS)[number] | null = RANKS[1];
  for (let i = 0; i < RANKS.length; i++) {
    if (earned >= RANKS[i].at) {
      current = RANKS[i];
      next = RANKS[i + 1] || null;
    }
  }
  return { name: current.name, next: next?.name || null, nextAt: next?.at ?? current.at, prev: current.at };
}

export function mastery(ok: number, n: number): "Novice" | "Spotter" | "Expert" {
  if (n < 4) return "Novice";
  const a = ok / n;
  if (a >= 0.85 && n >= 6) return "Expert";
  if (a >= 0.7) return "Spotter";
  return "Novice";
}

export function trust(s: Save) {
  const acc = (s.goldCorrect + 4) / (s.goldTotal + 8);
  const w = s.certified ? acc * 1.5 : acc;
  return Math.round(w * 100) / 100;
}

export function siteLabel(site: Site) {
  if (site.named && site.distanceKm != null) return `Near ${site.name} (${site.distanceKm} km)`;
  return site.name;
}

export function reefTitle(site: Site) {
  if (site.named) return site.name;
  const region = REGION_LABEL[site.region] || "Reef";
  return `${region} survey`;
}

/** Programme reefs from the Citizens of the Reef world map. Areas are that map, not Seaview cover. */
export type Place = { id: string; name: string; kicker: string; area: string; theme: string };

export const PLACES: Place[] = [
  { id: "hawaii", name: "Hawaii Reef", kicker: "Hawaii · Pilot site", area: "14,000 km²", theme: "hawaii" },
  { id: "palmyra", name: "Palmyra Atoll", kicker: "Pacific · Pilot site", area: "22 km²", theme: "palmyra" },
  { id: "palau", name: "Palau", kicker: "Micronesia", area: "458 km²", theme: "palau" },
  { id: "seychelles", name: "Seychelles Reef", kicker: "Indian Ocean", area: "1,690 km²", theme: "seychelles" },
  { id: "red-sea", name: "Red Sea Reefs", kicker: "Red Sea · Pilot site", area: "17,400 km²", theme: "red-sea" },
  { id: "caribbean", name: "Caribbean Reefs", kicker: "Caribbean", area: "50,000 km²", theme: "caribbean" },
  { id: "triangle", name: "Coral Triangle", kicker: "Indo-Pacific", area: "6,000,000 km²", theme: "triangle" },
  { id: "gbr", name: "Great Barrier Reef", kicker: "Australia", area: "344,400 km²", theme: "aus" },
];

export function placeById(id: string) {
  return PLACES.find((p) => p.id === id) || PLACES[PLACES.length - 1];
}

/** On-phone dive goal. Not a survey of the reef. */
export const EXPLORE_GOAL = 10;

export function placeExplore(s: Save, id: string) {
  const labels = s.byPlace?.[id] || 0;
  return { labels, percent: Math.min(100, Math.round((labels / EXPLORE_GOAL) * 100)) };
}

/** Plain geography. Areas stay on the place record. No condition figures. */
export const PLACE_NOTES: Record<string, string> = {
  hawaii: "Reefs around the Hawaiian islands. This is a pilot site on the programme map.",
  palmyra: "A small atoll in the Pacific. This is a pilot site on the programme map.",
  palau: "Rock islands in Micronesia, on the programme map.",
  seychelles: "Islands in the Indian Ocean, on the programme map.",
  "red-sea": "Reefs between Africa and the Arabian Peninsula. This is a pilot site.",
  caribbean: "Reefs across the Caribbean Sea, on the programme map.",
  triangle: "The reef region linking Indonesia, Malaysia, Papua New Guinea, the Philippines, Solomon Islands and Timor-Leste. It is the largest area on this map.",
  gbr: "The reef system off Queensland. Survey photos in Play are from the Seaview Survey on this reef.",
};

/** Layout pins for the dive picker. Positions are for the phone map, not survey GPS. */
export const REEF_PINS: { id: string; x: number; y: number }[] = [
  { id: "caribbean", x: 20, y: 30 },
  { id: "hawaii", x: 16, y: 62 },
  { id: "palmyra", x: 36, y: 84 },
  { id: "red-sea", x: 56, y: 28 },
  { id: "seychelles", x: 52, y: 62 },
  { id: "triangle", x: 74, y: 48 },
  { id: "palau", x: 88, y: 26 },
  { id: "gbr", x: 78, y: 84 },
];

function inBox(lat: number, lng: number, south: number, north: number, west: number, east: number) {
  return lat >= south && lat <= north && lng >= west && lng <= east;
}

/** Prototype labels walk the programme reefs as the player moves through a round. */
export function roundPlace(index: number): Place {
  const n = PLACES.length;
  const i = ((index % n) + n) % n;
  return PLACES[i];
}

export function placeFor(site: Site): Place {
  const { lat, lng } = site;
  if (inBox(lat, lng, 18.5, 22.5, -160.5, -154.5)) return placeById("hawaii");
  if (inBox(lat, lng, 5.8, 6.0, -162.2, -161.9)) return placeById("palmyra");
  if (inBox(lat, lng, 2.5, 8.5, 131, 135)) return placeById("palau");
  if (inBox(lat, lng, -10.5, -3.5, 45, 57)) return placeById("seychelles");
  if (inBox(lat, lng, 12, 30, 32, 44)) return placeById("red-sea");
  if (inBox(lat, lng, 8, 28, -90, -59)) return placeById("caribbean");
  if (inBox(lat, lng, -28, -9, 142, 155)) return placeById("gbr");
  if (inBox(lat, lng, -15, 20, 95, 150)) return placeById("triangle");
  return placeById("gbr");
}

export function featuredSite(m: Manifest) {
  const play = m.sites.filter((s) => s.playable);
  return play.reduce((a, b) => (a.hardCoral <= b.hardCoral ? a : b));
}

export function labelsAt(s: Save, siteId: string) {
  return s.votes.filter((v) => v.siteId === siteId && v.choice !== "unsure" && v.mode !== "practice" && v.mode !== "cert").length;
}

export function siteMultiplier(s: Save, site: Site) {
  const n = labelsAt(s, site.id);
  let mult = n < 3 ? 2 : n < SITE_TARGET ? 1.5 : 1;
  const regions = ["far-northern", "northern", "central", "southern"];
  const counts: Record<string, number> = {};
  for (const r of regions) counts[r] = 0;
  for (const v of s.votes) {
    if (v.choice === "unsure" || v.mode === "practice") continue;
    counts[v.region] = (counts[v.region] || 0) + 1;
  }
  const total = Object.values(counts).reduce((a, b) => a + b, 0);
  if (total >= 8) {
    const share = (counts[site.region] || 0) / total;
    if (share < 0.25 * 0.75) mult = Math.max(mult, 1.5);
    if (share > 0.25 * 1.5) mult = Math.min(mult, 1);
  }
  return mult;
}

function rollWeek(s: Save): Save {
  const key = weekKey();
  if (s.weekKey === key) return s;
  return { ...s, weekKey: key, weekCorrect: 0, weekSite: {}, personalClaimed: false, groupClaimed: false };
}

function hash(str: string) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619);
  return h >>> 0;
}

function mulberry32(a: number) {
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffle<T>(arr: T[], rng: () => number) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function taxonMap(m: Manifest) {
  return Object.fromEntries(m.taxa.map((t) => [t.id, t]));
}
function broadMap(m: Manifest) {
  return Object.fromEntries(m.broads.map((b) => [b.id, b]));
}

function broadOf(p: Point, taxa: Record<string, Taxon>) {
  if (!p.taxonId) return p.demoClass || "other";
  return taxa[p.taxonId]?.broad || "other";
}

export function locationWords(x: number, y: number) {
  const h = x < 0.34 ? "on the left" : x > 0.66 ? "on the right" : "near the middle horizontally";
  const v = y < 0.34 ? "in the upper third" : y > 0.66 ? "in the lower third" : "around the middle vertically";
  return `${h}, ${v}.`;
}

function topMissed(s: Save) {
  let best = "";
  let n = 0;
  for (const [key, count] of Object.entries(s.confusion)) {
    const actual = key.split(">")[1];
    if (count > n && actual) {
      n = count;
      best = actual;
    }
  }
  return n >= 2 ? best : "";
}

function optionBroad(m: Manifest, id: string): QOption {
  const b = broadMap(m)[id];
  return { id, name: b?.name || id, crop: b?.crop || "", broad: id };
}

function formOptions(rng: () => number): QOption[] {
  return shuffle(
    FORMS.map((f) => ({ id: f.id, name: f.name, crop: "", broad: f.id })),
    rng,
  );
}

function toQuestion(p: Point, rng: () => number, demo = false): Question {
  return { point: p, options: formOptions(rng), correctId: formOf(p.taxonId), fine: false, demo };
}

export function buildRound(m: Manifest, s0: Save, opts: { mode: Mode; siteId?: string }): Question[] {
  const s = rollWeek(s0);
  const count = opts.mode === "cert" ? 8 : 10;
  const rng = opts.mode === "daily" ? mulberry32(hash(melbourneDay() + (opts.siteId || ""))) : Math.random;
  let pool = m.points.filter((p) => (!opts.siteId || p.siteId === opts.siteId) && p.gold && !!formOf(p.taxonId));
  const gold = pool;
  const siteRegion = Object.fromEntries(m.sites.map((site) => [site.id, site.region]));
  const missed = topMissed(s);
  const used = new Set<string>();
  const picked: Point[] = [];
  const regions = ["far-northern", "northern", "central", "southern"].filter((r) =>
    gold.some((p) => siteRegion[p.siteId] === r),
  );
  const regionWeight = (r: string) => {
    const n = s.votes.filter((v) => v.region === r && v.mode !== "practice").length;
    return 1 / (1 + n);
  };
  while (picked.length < count && used.size < gold.length) {
    let region = regions[0];
    if (!opts.siteId && regions.length) {
      const weights = regions.map(regionWeight);
      const sum = weights.reduce((a, b) => a + b, 0);
      let roll = rng() * sum;
      region = regions[0];
      for (let i = 0; i < regions.length; i++) {
        roll -= weights[i];
        if (roll <= 0) {
          region = regions[i];
          break;
        }
      }
    }
    let candidates = gold.filter((p) => !used.has(p.id) && (opts.siteId || siteRegion[p.siteId] === region));
    if (!candidates.length) candidates = gold.filter((p) => !used.has(p.id));
    if (!candidates.length) break;
    if (missed && rng() < 0.55) {
      const biased = candidates.filter((p) => formOf(p.taxonId) === missed);
      if (biased.length) candidates = biased;
    }
    // Prefer under-labelled sites.
    candidates = candidates.slice().sort((a, b) => labelsAt(s, a.siteId) - labelsAt(s, b.siteId));
    const top = candidates.slice(0, Math.max(3, Math.ceil(candidates.length / 3)));
    const choice = top[Math.floor(rng() * top.length)];
    used.add(choice.id);
    picked.push(choice);
  }
  const questions = shuffle(picked, rng).map((p) => toQuestion(p, rng));
  // If a growth form is missing from the round, repeat a real expert point and mark it Demo.
  for (const form of FORMS) {
    if (questions.some((q) => q.correctId === form.id)) continue;
    const sample = m.points.find((p) => formOf(p.taxonId) === form.id);
    if (!sample) continue;
    questions.push(toQuestion(sample, rng, true));
  }
  while (questions.length > count) {
    const idx = questions.findIndex(
      (q) => !q.demo && questions.filter((x) => x.correctId === q.correctId).length > 1,
    );
    if (idx < 0) break;
    questions.splice(idx, 1);
  }
  return questions.slice(0, count);
}

export type Scene = { image: string; questions: Question[] };

function spreadZones(pool: Point[], count: number) {
  const sorted = pool.slice().sort((a, b) => a.x - b.x || a.y - b.y);
  const picked: Point[] = [];
  for (const p of sorted) {
    if (picked.every((k) => Math.hypot(k.x - p.x, k.y - p.y) > 0.16)) picked.push(p);
    if (picked.length >= count) break;
  }
  for (const p of sorted) {
    if (picked.length >= count) break;
    if (!picked.some((k) => k.id === p.id)) picked.push(p);
  }
  return picked.slice(0, count);
}

/** Irregular outline around a survey point, in a 0 to 100 photo space. */
export function zonePath(x: number, y: number, seed: string) {
  const rng = mulberry32(hash(seed));
  const n = 11;
  const pts: string[] = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const wobble = 0.58 + rng() * 0.72;
    const rx = 12 + rng() * 6;
    const ry = 10 + rng() * 6;
    const px = Math.min(97, Math.max(3, x * 100 + Math.cos(a) * rx * wobble));
    const py = Math.min(97, Math.max(3, y * 100 + Math.sin(a) * ry * wobble));
    pts.push(`${px.toFixed(1)},${py.toFixed(1)}`);
  }
  return pts.join(" ");
}

export function buildScenes(m: Manifest, s0: Save, opts: { mode: Mode; siteId?: string }): Scene[] {
  const round = buildRound(m, s0, opts);
  const rng = Math.random;
  const collect = (min: number) => {
    const seen = new Set<string>();
    const scenes: Scene[] = [];
    for (const q of round) {
      if (seen.has(q.point.image)) continue;
      seen.add(q.point.image);
      const pool = m.points.filter((p) => p.image === q.point.image && p.gold && !!formOf(p.taxonId));
      const picked = spreadZones(pool, 3);
      if (picked.length < min) continue;
      scenes.push({
        image: q.point.image,
        questions: picked.map((p) => toQuestion(p, rng, Boolean(q.demo && p.id === q.point.id))),
      });
      if (scenes.length >= 4) break;
    }
    return scenes;
  };
  const scenes = collect(2);
  return scenes.length ? scenes : collect(1);
}

function addPoints(s: Save, amount: number, reason: string, siteId?: string): Save {
  if (!amount) return s;
  return {
    ...s,
    earned: s.earned + Math.max(0, amount),
    spent: amount < 0 ? s.spent + -amount : s.spent,
    ledger: [...s.ledger, { at: Date.now(), amount, reason, siteId }],
  };
}

function badgeCatalog(s: Save, m: Manifest): BadgeInfo[] {
  const out: BadgeInfo[] = [];
  const tiers = ["Bronze", "Silver", "Gold", "Platinum"] as const;
  const tracks: { id: string; name: string; value: number; marks: number[]; labels?: string[] }[] = [
    { id: "labels", name: "Correct labels", value: s.goldCorrect, marks: [10, 50, 250, 1000] },
    { id: "combo", name: "Combo streak", value: s.bestCombo, marks: [3, 7, 12, 20] },
    { id: "days", name: "Day streak", value: s.dayStreak, marks: [2, 3, 7, 14] },
    {
      id: "rare",
      name: "Rare catches",
      value: Object.values(s.caught).filter((c) => c.tier !== "common").length,
      marks: [1, 3, 6, 12],
    },
    {
      id: "rarity",
      name: "Rarity reached",
      value: Object.values(s.caught).reduce((n, c) => Math.max(n, TIER_RANK[c.tier]), 0),
      marks: [1, 2, 3, 4],
      labels: ["Uncommon", "Rare", "Epic", "Legendary"],
    },
    { id: "reefs", name: "Reefs explored", value: s.explored.length, marks: [1, 3, 6, 10] },
    { id: "help", name: "Sites that needed help", value: s.helped.length, marks: [1, 2, 4, 8] },
    { id: "consensus", name: "Consensus hits", value: s.consensusHits, marks: [1, 3, 8, 20] },
    { id: "chats", name: "Mentor chats", value: s.chatsOpened.length, marks: [1, 2, 4, 8] },
  ];
  for (const b of FORMS) {
    tracks.push({
      id: "class-" + b.id,
      name: b.name,
      value: s.byClass[b.id]?.ok || 0,
      marks: [4, 10, 20, 40],
    });
  }
  for (const track of tracks) {
    track.marks.forEach((mark, i) => {
      if (track.value >= mark) {
        const label = track.labels ? track.labels[i] : tiers[i];
        const meta = track.labels
          ? { shape: (["circle", "triangle", "hex", "diamond"] as Shape[])[i], reef: label }
          : TIER_SHAPE[label];
        out.push({
          id: `${track.id}-${i}`,
          name: track.name,
          group: track.id,
          tierLabel: label,
          reef: meta.reef,
          shape: meta.shape,
        });
      }
    });
  }
  if (s.goldCorrect >= 1) {
    out.push({ id: "first-match", name: "First Match", group: "first-match", tierLabel: "First Match", reef: "First Match", shape: "star", unique: true });
  }
  if (s.certified) {
    out.push({ id: "certified", name: "Certified Reef Labeller", group: "certified", tierLabel: "Certified", reef: "Certified", shape: "hex", unique: true });
  }
  return out;
}

export function earnedBadgeIds(s: Save, m: Manifest) {
  return badgeCatalog(s, m).map((b) => b.id);
}

export type TrackView = {
  id: string;
  name: string;
  value: number;
  next: number | null;
  tierLabel: string | null;
  shape: Shape;
  reef: string;
  locked: boolean;
};

export function tracks(s: Save, m: Manifest): TrackView[] {
  const tiers = ["Bronze", "Silver", "Gold", "Platinum"];
  const shapes: Shape[] = ["circle", "triangle", "hex", "diamond"];
  const defs: { id: string; name: string; value: number; marks: number[]; labels?: string[] }[] = [
    { id: "labels", name: "Correct labels", value: s.goldCorrect, marks: [10, 50, 250, 1000] },
    { id: "combo", name: "Combo streak", value: s.bestCombo, marks: [3, 7, 12, 20] },
    { id: "days", name: "Day streak", value: s.dayStreak, marks: [2, 3, 7, 14] },
    { id: "rare", name: "Rare catches", value: Object.values(s.caught).filter((c) => c.tier !== "common").length, marks: [1, 3, 6, 12] },
    {
      id: "rarity",
      name: "Rarity reached",
      value: Object.values(s.caught).reduce((n, c) => Math.max(n, TIER_RANK[c.tier]), 0),
      marks: [1, 2, 3, 4],
      labels: ["Uncommon", "Rare", "Epic", "Legendary"],
    },
    { id: "reefs", name: "Reefs explored", value: s.explored.length, marks: [1, 3, 6, 10] },
    { id: "help", name: "Sites that needed help", value: s.helped.length, marks: [1, 2, 4, 8] },
    { id: "consensus", name: "Consensus hits", value: s.consensusHits, marks: [1, 3, 8, 20] },
    { id: "chats", name: "Mentor chats", value: s.chatsOpened.length, marks: [1, 2, 4, 8] },
    ...FORMS.map((b) => ({ id: "class-" + b.id, name: b.name, value: s.byClass[b.id]?.ok || 0, marks: [4, 10, 20, 40] })),
  ];
  return defs.map((d) => {
    let idx = -1;
    d.marks.forEach((mark, i) => {
      if (d.value >= mark) idx = i;
    });
    const next = d.marks[idx + 1] ?? null;
    const label = idx < 0 ? null : d.labels ? d.labels[idx] : tiers[idx];
    const shape = idx < 0 ? "circle" : shapes[Math.min(idx, 3)];
    const reef = label ? (d.labels ? label : TIER_SHAPE[label].reef) : "Locked";
    return { id: d.id, name: d.name, value: d.value, next, tierLabel: label, shape, reef, locked: idx < 0 };
  });
}

function freshBadges(before: Save, after: Save, m: Manifest) {
  const have = new Set(before.seenBadges);
  return badgeCatalog(after, m).filter((b) => !have.has(b.id));
}

export function applyAnswer(s0: Save, m: Manifest, q: Question, choice: string, ms: number, mode: Mode): AnswerOut {
  let s = rollWeek(s0);
  const site = m.sites.find((x) => x.id === q.point.siteId)!;
  const taxa = taxonMap(m);
  const broads = broadMap(m);
  const taxon = q.point.taxonId ? taxa[q.point.taxonId] : null;
  const gold = q.point.gold;
  const unsure = choice === "unsure";
  const correct = gold && !unsure ? choice === q.correctId : null;
  const scored = mode === "play" || mode === "daily" || mode === "site";
  const lines: Line[] = [];
  let points = 0;
  let consensus = false;
  let capture: Capture | null = null;
  let combo = s.combo;
  let streakNote = "";

  if (scored && gold && correct) {
    combo += 1;
    const steps = [1, 1.1, 1.2, 1.3, 1.4, 1.5];
    const streakM = steps[Math.min(combo - 1, 5)];
    const siteM = siteMultiplier(s, site);
    const fast = ms < 700;
    const recent = s.votes.filter((v) => v.gold && v.mode !== "practice").slice(-20);
    const low = recent.length >= 8 && recent.filter((v) => v.correct).length / recent.length < 0.5;
    let throttle = 1;
    if (fast) throttle *= 0.5;
    if (low) throttle *= 0.5;
    const sub = Math.round(10 * 2 * streakM * siteM * throttle);
    const willCapture = !!taxon;
    const bonus = willCapture ? RARITY_BONUS[taxon!.tier] : 0;
    points = sub + Math.round(bonus * throttle);
    lines.push({ label: "Base", value: "+10" });
    lines.push({ label: "Correct gold", value: "x2" });
    lines.push({ label: "Combo", value: `x${streakM.toFixed(1)}` });
    if (siteM !== 1) lines.push({ label: "Site need", value: `x${siteM}` });
    if (bonus) lines.push({ label: `${taxon!.tier} catch`, value: `+${bonus}` });
    if (fast) lines.push({ label: "Very fast answer", value: "x0.5" });
    if (low) lines.push({ label: "Accuracy under half", value: "x0.5" });
  } else if (scored && !gold && !unsure) {
    const siteM = siteMultiplier(s, site);
    const fast = ms < 700;
    const recent = s.votes.filter((v) => v.gold && v.mode !== "practice").slice(-20);
    const low = recent.length >= 8 && recent.filter((v) => v.correct).length / recent.length < 0.5;
    let throttle = fast ? 0.5 : 1;
    if (low) throttle *= 0.5;
    points = Math.round(10 * siteM * throttle);
    lines.push({ label: "Base", value: "+10" });
    if (siteM !== 1) lines.push({ label: "Site need", value: `x${siteM}` });
    if (fast) lines.push({ label: "Very fast answer", value: "x0.5" });
    if (choice === q.point.demoClass) {
      points += 15;
      consensus = true;
      lines.push({ label: "Demo consensus", value: "+15" });
    }
  } else if (gold && !correct && !unsure) {
    combo = 0;
    lines.push({ label: "Miss", value: "0" });
  } else if (unsure) {
    lines.push({ label: "Not sure", value: "0" });
  }

  const firstMatch = !!(scored && gold && correct && s.goldCorrect === 0);
  const day = scored && gold && correct ? touchDay(s) : { save: s, note: "" };
  s = day.save;
  streakNote = day.note;

  const formId = formOf(taxon?.id);
  const form = formById(formId);
  if (scored && gold && correct && form && taxon && (taxon.tier !== "common" || !s.caught[form.id])) {
    const first = !s.caught[form.id];
    capture = {
      taxonId: form.id,
      name: form.name,
      tier: taxon.tier,
      more: `Expert label: ${taxon.name}. ${taxon.more}`,
      share: taxon.share,
      count: taxon.count,
      site: siteLabel(site),
      date: site.date,
      region: REGION_LABEL[site.region] || site.region,
      image: q.point.image,
      x: q.point.x,
      y: q.point.y,
      first,
    };
  }

  const byClass = { ...s.byClass };
  if ((scored || mode === "cert") && gold && !unsure && form) {
    const cur = byClass[form.id] || { ok: 0, n: 0 };
    byClass[form.id] = { ok: cur.ok + (correct ? 1 : 0), n: cur.n + 1 };
  }

  const confusion = { ...s.confusion };
  if ((scored || mode === "cert") && gold && !unsure && correct === false && q.correctId) {
    const key = `${choice}>${q.correctId}`;
    confusion[key] = (confusion[key] || 0) + 1;
  }

  const caught = { ...s.caught };
  if (capture && form && taxon) {
    const prev = caught[form.id];
    if (!prev || TIER_RANK[taxon.tier] >= TIER_RANK[prev.tier]) {
      caught[form.id] = { at: Date.now(), pointId: q.point.id, tier: taxon.tier };
    }
  }

  const explored = s.explored.includes(site.id) ? s.explored : [...s.explored, site.id];
  const mult = siteMultiplier(s, site);
  const helped = mult >= 1.5 && !s.helped.includes(site.id) && scored && !unsure ? [...s.helped, site.id] : s.helped;
  const weekSite = { ...s.weekSite };
  if (scored && !unsure) weekSite[site.id] = (weekSite[site.id] || 0) + 1;

  let next: Save = {
    ...s,
    combo,
    bestCombo: Math.max(s.bestCombo, combo),
    goldCorrect: s.goldCorrect + ((scored || mode === "cert") && gold && correct ? 1 : 0),
    goldTotal: s.goldTotal + ((scored || mode === "cert") && gold && !unsure ? 1 : 0),
    byClass,
    confusion,
    caught,
    explored,
    helped,
    weekSite,
    weekCorrect: s.weekCorrect + (scored && gold && correct ? 1 : 0),
    consensusHits: s.consensusHits + (consensus ? 1 : 0),
    sessionLabels: s.sessionLabels + (mode === "practice" ? 0 : 1),
    votes: [
      ...s.votes,
      {
        pointId: q.point.id,
        choice,
        gold,
        correct,
        siteId: site.id,
        region: site.region,
        at: Date.now(),
        mode,
        ms,
      },
    ],
  };
  if (scored && points) next = addPoints(next, points, "label", site.id);

  if (form && byClass[form.id]) {
    const level = mastery(byClass[form.id].ok, byClass[form.id].n);
    if (level === "Expert" && !next.expertPaid.includes(form.id)) {
      next = addPoints({ ...next, expertPaid: [...next.expertPaid, form.id] }, 40, "mastery");
      lines.push({ label: "Expert bonus", value: "+40" });
      points += 40;
    }
  }

  const beforeSeen = s0;
  const newBadges = freshBadges(beforeSeen, next, m);
  const actual = formById(q.correctId)?.name || "No expert label";
  const tipForm = formById(q.correctId) || form;
  lines.push({ label: "Total", value: `${points >= 0 ? "+" : ""}${points}` });

  return {
    save: next,
    points,
    lines,
    correct,
    gold,
    tip: tipForm?.tip || "Look at the shape inside the ring.",
    fact: identifyFact(q.point.id, q.correctId, taxon?.tier ?? null, correct),
    more: taxon ? `Expert label: ${taxon.name}. ${taxon.more}` : "",
    actualName: actual,
    capture: scored ? capture : null,
    consensus,
    firstMatch,
    streakNote,
    combo,
    newBadges,
  };
}

function touchDay(s: Save) {
  const today = melbourneDay();
  if (s.lastPlayDay === today) return { save: s, note: "" };
  let streak = 1;
  let freeze = s.freeze;
  let note = "";
  if (s.lastPlayDay) {
    if (s.lastPlayDay === addDays(today, -1)) streak = s.dayStreak + 1;
    else if (s.lastPlayDay === addDays(today, -2) && freeze > 0) {
      freeze -= 1;
      streak = s.dayStreak + 1;
      note = "A freeze kept your day streak.";
    } else {
      streak = 1;
      note = "Day streak starts at 1.";
    }
  }
  if (streak > 0 && streak % 7 === 0 && freeze < 2) {
    freeze += 1;
    note = "You earned a streak freeze.";
  }
  return { save: { ...s, dayStreak: streak, freeze, lastPlayDay: today }, note };
}

export function finishRound(
  s0: Save,
  mode: Mode,
  m: Manifest,
  stats: { correct: number; gold: number; labels: number },
) {
  let s = rollWeek(s0);
  const notes: string[] = [];
  const before = s.seenBadges.slice();
  if (mode === "daily") {
    const today = melbourneDay();
    if (s.dailyDate !== today) s = { ...s, dailyDate: today, dailyDone: false };
    if (!s.dailyDone && stats.gold >= 4 && stats.correct / stats.gold >= 0.8) {
      s = addPoints(s, 40, "daily");
      notes.push("Daily bonus +40");
    }
    s = { ...s, dailyDone: true, dailyDate: today };
  }
  if (mode === "cert" && stats.gold) {
    const acc = stats.correct / stats.gold;
    s = { ...s, certScore: acc };
    if (acc >= 0.8 && !s.certified) {
      s = { ...s, certified: true };
      s = addPoints(s, 150, "cert");
      notes.push("Certified Reef Labeller. +150");
    } else if (acc < 0.8) notes.push("Not quite 80% yet. You can try again.");
  }
  if (mode === "play" || mode === "daily" || mode === "site") {
    if (!s.personalClaimed && s.weekCorrect >= PERSONAL_GOAL) {
      s = addPoints(s, 80, "weekly-personal");
      s = { ...s, personalClaimed: true };
      notes.push("Personal goal +80");
    }
    const feat = featuredSite(m);
    if (!s.groupClaimed && (s.weekSite[feat.id] || 0) >= GROUP_GOAL) {
      s = addPoints(s, 60, "weekly-group");
      s = { ...s, groupClaimed: true };
      notes.push(`Group goal at ${feat.name} +60`);
    }
  }
  const day = melbourneDay();
  s = {
    ...s,
    roundsDone: s.roundsDone + (mode === "practice" ? 0 : 1),
    sessions: [...s.sessions, { day, labels: stats.labels, correct: stats.correct, gold: stats.gold }],
  };
  const newBadges = badgeCatalog(s, m).filter((b) => !before.includes(b.id) && !s0.seenBadges.includes(b.id));
  return { save: s, notes, newBadges };
}

export function markBadgesSeen(s: Save, ids: string[]) {
  return { ...s, seenBadges: [...new Set([...s.seenBadges, ...ids])] };
}

export function topConfusion(s: Save, m: Manifest) {
  let best: { chosen: string; actual: string; n: number } | null = null;
  const taxa = taxonMap(m);
  const broads = broadMap(m);
  const name = (id: string) => formById(id)?.name || taxa[id]?.name || broads[id]?.name || SHORT[id] || id;
  const crop = (id: string) => broads[id]?.crop || (taxa[id] ? broads[taxa[id].broad]?.crop : "") || "";
  for (const [key, n] of Object.entries(s.confusion)) {
    const [chosen, actual] = key.split(">");
    if (!actual || chosen === actual) continue;
    if (!best || n > best.n) best = { chosen: name(chosen), actual: name(actual), n };
    if (best && n === best.n) best = { chosen: name(chosen), actual: name(actual), n };
  }
  if (!best || best.n < 2) return null;
  const [chosenId, actualId] = Object.entries(s.confusion).sort((a, b) => b[1] - a[1])[0][0].split(">");
  return { ...best, chosenCrop: crop(chosenId), actualCrop: crop(actualId) };
}

export function weakestBroad(s: Save, _m: Manifest) {
  let weak = FORMS[0];
  let score = 1;
  for (const b of FORMS) {
    const st = s.byClass[b.id];
    if (!st || st.n < 2) continue;
    const acc = st.ok / st.n;
    if (acc < score) {
      score = acc;
      weak = b;
    }
  }
  return weak;
}

export function rarestCatch(s: Save, _m: Manifest) {
  let best: { name: string; tier: Tier } | null = null;
  for (const [id, c] of Object.entries(s.caught)) {
    const name = formById(id)?.name || id;
    if (!best || TIER_RANK[c.tier] > TIER_RANK[best.tier]) best = { name, tier: c.tier };
  }
  return best;
}

export function coverage(s: Save, m: Manifest) {
  const regions = ["far-northern", "northern", "central", "southern"];
  const raw: Record<string, number> = {};
  for (const r of regions) raw[r] = 0;
  for (const v of s.votes) {
    if (v.choice === "unsure" || v.mode === "practice") continue;
    raw[v.region] = (raw[v.region] || 0) + 1;
  }
  const counts = Object.values(raw).filter((n) => n > 0);
  const median = counts.length ? counts.slice().sort((a, b) => a - b)[Math.floor(counts.length / 2)] : 0;
  const weighted: Record<string, number> = {};
  const perSite: Record<string, number> = {};
  for (const site of m.sites) perSite[site.id] = labelsAt(s, site.id);
  for (const r of regions) {
    let sum = 0;
    for (const site of m.sites.filter((x) => x.region === r && x.playable)) {
      const n = perSite[site.id] || 0;
      const w = n === 0 || median === 0 ? n : n * Math.min(1, median / n);
      sum += w;
    }
    weighted[r] = Math.round(sum * 10) / 10;
  }
  return { raw, weighted, median, perSite };
}

export function exportPack(s: Save, m: Manifest) {
  const cov = coverage(s, m);
  const taxa = taxonMap(m);
  const sites = Object.fromEntries(m.sites.map((site) => [site.id, site]));
  const groups = new Map<string, { point: Point; votes: Vote[] }>();
  for (const p of m.points.filter((x) => !x.gold)) groups.set(p.id, { point: p, votes: [] });
  for (const v of s.votes) {
    if (groups.has(v.pointId)) groups.get(v.pointId)!.votes.push(v);
  }
  const consensus = [...groups.values()].map(({ point, votes }) => {
    const tally = new Map<string, number>();
    let unsure = 0;
    for (const v of votes) {
      if (v.choice === "unsure") unsure += 1;
      else tally.set(v.choice, (tally.get(v.choice) || 0) + 1);
    }
    // Demo votes: two simulated votes for demoClass, labelled in the export.
    if (point.demoClass) tally.set(point.demoClass, (tally.get(point.demoClass) || 0) + 2);
    let top = "";
    let topN = 0;
    let sum = 0;
    for (const [k, n] of tally) {
      sum += n;
      if (n > topN) {
        top = k;
        topN = n;
      }
    }
    const confidence = sum ? Math.round((topN / sum) * 100) / 100 : 0;
    return {
      pointId: point.id,
      image: point.image,
      x: point.x,
      y: point.y,
      siteId: point.siteId,
      site: sites[point.siteId] ? siteLabel(sites[point.siteId]) : point.siteId,
      region: sites[point.siteId]?.region,
      label: top,
      labelName: taxa[top]?.name || broadMap(m)[top]?.name || top,
      confidence,
      playerVotes: votes.length,
      demoVotes: 2,
      notSure: unsure,
      status: confidence >= 0.6 && topN >= 3 ? "consensus" : "open",
    };
  });
  return {
    generatedAt: new Date().toISOString(),
    demoNotice: "Demo votes are simulated. Player votes on this device are real answers. This MVP does not merge players on a server.",
    provenance: m.provenance,
    bias: {
      note: "Sites with more labels than the median are down-weighted to min(1, median/count) in weighted region totals. The southern band has one manually annotated survey in this starter set.",
      labelsPerRegion: cov.raw,
      weightedLabelsPerRegion: cov.weighted,
      labelsPerSite: cov.perSite,
    },
    consensus,
  };
}

export function mentorReply(text: string, m: Manifest, weakId: string) {
  const b = broadMap(m);
  const hit = m.broads.find((x) => text.toLowerCase().includes(x.name.toLowerCase().split(" ")[0]));
  const chosen = hit || b[weakId] || m.broads[0];
  return `${chosen.name}: ${chosen.tip} ${chosen.more}`;
}

export function slotList(now = Date.now()) {
  const slots = [];
  const start = now - (now % (15 * 60 * 1000));
  for (let i = 0; i < 4; i++) {
    const t = start + i * 15 * 60 * 1000;
    const label = new Intl.DateTimeFormat("en-AU", {
      timeZone: "Australia/Melbourne",
      hour: "numeric",
      minute: "2-digit",
    }).format(new Date(t));
    slots.push({ opensAt: t, label: i === 0 ? `${label} (open now)` : label });
  }
  return slots;
}
