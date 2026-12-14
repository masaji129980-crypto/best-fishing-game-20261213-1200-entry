// Golden Bay — Hook & Tide: every number that tunes the game lives here.
// Spots, species, gear and the day clock are data, so the world and the
// renderer can both read them without hiding magic numbers in the code.

export const VIEW = { width: 1280, height: 720 };
export const WATER_Y = 300; // the waterline: sky above, water below
export const DAY_SECONDS = 180; // one fishing day, in real seconds
export const MAX_CATCHES_PER_DAY = 12;

// The pier the angler stands on, in canvas coordinates.
export const PIER = { x: 150, y: WATER_Y - 6, deck: 150 };

// --- Fishing spots: where you cast changes what bites. ---
export const SPOTS = [
  {
    id: 'pier', name: 'Sunny Pier', key: '1',
    blurb: 'Calm shallows. Easy bites, small fish.',
    depth: 120, difficulty: 0.7, rarity: 0.0, castBonus: 0,
  },
  {
    id: 'reeds', name: 'Reed Bank', key: '2',
    blurb: 'Weedy middle water. Bigger fish, warier bites.',
    depth: 220, difficulty: 1.0, rarity: 0.25, castBonus: 60,
  },
  {
    id: 'deep', name: 'Deep Channel', key: '3',
    blurb: 'Dark, deep water. The monsters live here.',
    depth: 330, difficulty: 1.45, rarity: 0.6, castBonus: 130,
  },
];

// --- Fish species: weight in kg, value in coins, fight in stamina. ---
export const SPECIES = [
  {
    id: 'minnow', name: 'Sunny Minnow', color: '#e8c85a', belly: '#fff3c4',
    minKg: 0.05, maxKg: 0.2, valuePerKg: 20, fight: 0.5, length: 34,
    depth: [20, 130], spots: ['pier', 'reeds', 'deep'], times: ['dawn', 'morning', 'noon', 'dusk'],
    blurb: 'Tiny, quick, everywhere.',
  },
  {
    id: 'bluegill', name: 'Bluegill', color: '#4d8fd1', belly: '#cfe6ff',
    minKg: 0.2, maxKg: 0.7, valuePerKg: 30, fight: 0.8, length: 52,
    depth: [40, 180], spots: ['pier', 'reeds'], times: ['morning', 'noon', 'dusk'],
    blurb: 'A blue flash in the shallows.',
  },
  {
    id: 'perch', name: 'Golden Perch', color: '#d99a2b', belly: '#ffe9a8',
    minKg: 0.4, maxKg: 1.4, valuePerKg: 40, fight: 1.1, length: 66,
    depth: [80, 240], spots: ['reeds', 'deep'], times: ['morning', 'noon'],
    blurb: 'Striped and stubborn.',
  },
  {
    id: 'trout', name: 'Silver Trout', color: '#9fb4c7', belly: '#eef4f8',
    minKg: 0.8, maxKg: 2.6, valuePerKg: 55, fight: 1.5, length: 84,
    depth: [120, 300], spots: ['reeds', 'deep'], times: ['dawn', 'morning', 'dusk'],
    blurb: 'Fast, silver, and worth the chase.',
  },
  {
    id: 'catfish', name: 'Mud Catfish', color: '#5d6b52', belly: '#c9cfb8',
    minKg: 1.5, maxKg: 5.0, valuePerKg: 50, fight: 2.0, length: 110,
    depth: [180, 360], spots: ['deep'], times: ['noon', 'dusk'],
    blurb: 'A bottom-dwelling bruiser.',
  },
  {
    id: 'koi', name: 'Golden Koi', color: '#f2a007', belly: '#fff0c0',
    minKg: 2.0, maxKg: 6.5, valuePerKg: 90, fight: 2.6, length: 120,
    depth: [150, 320], spots: ['deep', 'reeds'], times: ['dusk'],
    blurb: 'The legend of Golden Bay. Only at dusk.',
  },
];

// --- The shop: gear that changes how the cast and the fight feel. ---
export const GEAR = [
  {
    id: 'rod', name: 'Bamboo Rod', key: '4',
    levels: ['Bamboo Rod', 'Fibreglass Rod', 'Carbon Pro Rod'],
    costs: [40, 120], blurb: 'Longer casts, deeper water.',
    castBonus: [0, 90, 190],
  },
  {
    id: 'line', name: 'Strong Line', key: '5',
    levels: ['Cotton Line', 'Braided Line', 'Titanium Line'],
    costs: [35, 100], blurb: 'A wider safe zone while reeling.',
    safeBonus: [0, 0.12, 0.24],
  },
  {
    id: 'bait', name: 'Lucky Bait', key: '6',
    levels: ['Plain Bait', 'Glow Grubs', 'Golden Lure'],
    costs: [30, 90], blurb: 'Rarer fish come to investigate.',
    rarityBonus: [0, 0.25, 0.55],
  },
];

// Times of day across one day: each changes the sky and the bite.
export const TIMES = [
  { id: 'dawn', from: 0.0, label: 'Dawn', skyTop: '#2e4a7a', skyMid: '#e8a06a', skyBot: '#f7d9a0', sun: '#ffd98a', bite: 1.15 },
  { id: 'morning', from: 0.25, label: 'Morning', skyTop: '#3f7fc4', skyMid: '#8ec6ee', skyBot: '#d8efff', sun: '#fff3b0', bite: 1.0 },
  { id: 'noon', from: 0.55, label: 'Midday', skyTop: '#2f6fb8', skyMid: '#6fb3e8', skyBot: '#cfeeff', sun: '#ffffff', bite: 0.85 },
  { id: 'dusk', from: 0.8, label: 'Dusk', skyTop: '#3a2d63', skyMid: '#c65f7a', skyBot: '#f2a56b', sun: '#ff9d5c', bite: 1.3 },
];

// Fight tuning: tension 0..1, the green zone is safe, red snaps the line.
export const FIGHT = {
  reelGain: 0.55,      // tension gained per second while holding reel
  relaxRate: 0.5,      // tension lost per second while not reeling
  surgeGain: 0.45,     // extra tension during a fish surge
  safeLow: 0.18, safeHigh: 0.62, // the green zone (widened by Strong Line)
  slackEscape: 2.2,    // seconds of near-zero tension before the fish slips off
  snapAt: 1.0,         // tension that snaps the line
  pullSpeed: 46,       // how fast the fish is reeled in, px/s at full pull
};

export const BITE = {
  nibbleMin: 1.2, nibbleMax: 3.2, // seconds of nibbling before a real bite
  strikeWindow: 1.6,             // seconds to strike after the bite shows
  hookChance: 0.92,              // striking in the window hooks the fish
};

export function timeOfDay(elapsedSeconds) {
  const f = Math.min(1, elapsedSeconds / DAY_SECONDS);
  let current = TIMES[0];
  for (const t of TIMES) if (f >= t.from) current = t;
  return current;
}

export function spotById(id) {
  return SPOTS.find((s) => s.id === id) ?? SPOTS[0];
}

export function speciesById(id) {
  return SPECIES.find((s) => s.id === id) ?? SPECIES[0];
}
