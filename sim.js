(function (root) {
'use strict';

function makeRng(seed) {
  let a = (seed >>> 0) || 1, b = 0x9e3779b9, c = 0x243f6a88, d = 0xb7e15162;
  for (let i = 0; i < 12; i++) {
    const t = (a + b) | 0; a = b ^ (b >>> 9); b = (c + (c << 3)) | 0;
    c = (c << 21) | (c >>> 11); c = (c + t) | 0; d = t;
  }
  const r = {
    next() { const t = (a + b) | 0; a = b ^ (b >>> 9); b = (c + (c << 3)) | 0;
      c = (c << 21) | (c >>> 11); c = (c + t) | 0; return ((t >>> 0) / 4294967296); },
    range(lo, hi) { return lo + r.next() * (hi - lo); },
    int(n) { return (r.next() * n) | 0; },
    chance(p) { return r.next() < p; },
    pick(arr) { return arr[(r.next() * arr.length) | 0]; },
    fork(label) { let h = 2166136261; const s = String(label);
      for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
      return makeRng((h ^ seed) >>> 0); }
  };
  return r;
}

const WATER = 0, MARSH = 1, MEADOW = 2, FOREST = 3, ROCK = 4;
const W_STILL = 0, W_GLIDE = 1, W_RIFFLE = 2, W_RAPID = 3, W_LADDER = 4;
const WATER_KIND_NAMES = ['still water', 'a glide', 'a riffle', 'rapids', 'a fish ladder'];
const TERRAIN_NAMES = ['water', 'reeds', 'meadow', 'forest', 'rock'];
const TERRAIN_SPEED = [0.40, 0.70, 1, 0.88, 0.80];
const TERRAIN_COVER = [0, 1, 0, 1, 1];
const TERRAIN_GROW  = [1.05, 0.75, 1, 0.45, 0.22];

const SPECIES = [
  { key: 'grasshopper', name: 'Grasshopper', color: '#9ccc4a',
    maxE: 16, idle: 0.0065, move: 0.0040, walk: 1.4, run: 3.2, vision: 4.0,
    lifeY: 0.62, matureY: 0.13, gestY: 0.05, breedGapY: 0.18, breed: [1, 2],
    litter: [5, 9], breedCost: 0.34, childE: 0.30,
    bodyE: 10, catchBase: 0, strike: 0, notice: 0, pursuit: 0, digest: 0, fleeRange: 3.4,
    eats: { grass: true }, prey: [], preyW: [], avoid: [], defends: 0,
    dimorph: 0.75, terr: 0, defendYoung: 0, segregate: false,
    fovDeg: 300, hearing: 1.4, smell: 0.15, stealth: 0.0,
    alarm: 0,
    groupMax: 0,
    home: [MEADOW, MARSH], swims: false, flies: false, winterSleep: false, eggWinter: true,
    social: 'none', group: 0, thirst: 0, cap: 430, start: 280, radius: 0.22 },

  { key: 'perch', name: 'Yellow Perch', color: '#d8a93c',
    fecund: true,
    water: [W_STILL, W_GLIDE],
    maxE: 26, idle: 0.0070, move: 0.0045, walk: 1.8, run: 4.2, vision: 5.0,
    lifeY: 9, matureY: 2.2, gestY: 0.08, breedGapY: 0.55, breed: [0],
    litter: [3, 6], breedCost: 0.38, childE: 0.28,
    bodyE: 40, catchBase: 0, strike: 0, notice: 0, pursuit: 0, digest: 0, fleeRange: 4.2,
    eats: { grass: true }, prey: [], preyW: [], avoid: [], defends: 0,
    dimorph: 0.90, terr: 0, defendYoung: 0, segregate: false,
    fovDeg: 320, hearing: 1.2, smell: 0.35, stealth: 0.0,
    alarm: 7,
    groupMax: 30,
    home: [WATER], swims: true, flies: false, winterSleep: false, aquatic: true, coldBlooded: true,
    social: 'school', group: 14, thirst: 0, cap: 100, start: 55, radius: 0.20, drawScale: 0.74 },

  { key: 'rabbit', name: 'Hare', color: '#d8c0a2',
    field: true, meal: 18,
    range: 9,
    snowLeg: 0.20, snowFoot: 0.035,
    browser: true,
    maxE: 90, idle: 0.0190, move: 0.0130, walk: 2.2, run: 6.2, vision: 7.5,
    lifeY: 2, matureY: 0.72, gestY: 0.096, breedGapY: 0.02, breed: [0, 1],
    costK: 0.45,
    litter: [3, 6], breedCost: 0.26, childE: 0.26,
    bodyE: 95, catchBase: 0, strike: 0, notice: 0, pursuit: 0, digest: 0, fleeRange: 7.0,
    eats: { grass: true, berries: true }, prey: [], preyW: [], avoid: [], defends: 0,
    dimorph: 0.95, terr: 0, defendYoung: 0.1, segregate: false,
    fovDeg: 320, hearing: 1.8, smell: 0.70, stealth: 0.25,
    alarm: 6,
    freezes: true,
    winterHardy: true,
    winterBrowser: true,
    refuge: true,
    stots: true,
    groupMax: 0,
    home: [MEADOW, FOREST], swims: true, flies: false, winterSleep: false, whiteInWinter: true,
    social: 'none', group: 0, thirst: 0.00011, cap: 430, start: 14, radius: 0.30 },

  { key: 'deer', name: 'Deer', color: '#c08a52', costK: 0.3,
    range: 20,
    snowLeg: 0.50, snowFoot: 1.0,
    browser: true,
    winterSlow: true,
    maxE: 300, idle: 0.0430, move: 0.0185, walk: 2.5, run: 7.6, vision: 10.0,
    lifeY: 7, matureY: 1.5, gestY: 0.55, breedGapY: 0.9, breed: [2, 3],
    litter: [1, 2], breedCost: 0.34, childE: 0.30,
    bodyE: 620, catchBase: 0, strike: 0, notice: 0, pursuit: 0, digest: 0, fleeRange: 9.0,
    eats: { grass: true, berries: true }, prey: [], preyW: [], avoid: [7], defends: 0.12,
    dimorph: 1.35, terr: 0, defendYoung: 0.3, segregate: true,
    fovDeg: 300, hearing: 1.5, smell: 0.85, stealth: 0.0,
    alarm: 16,
    hides: true,
    stots: true,
    groupMax: 6,
    yards: true,
    migrate: { share: 0.75, dmin: 22, dmax: 80 },
    strongSwimmer: true, home: [FOREST, MEADOW], swims: true, flies: false, winterSleep: false,
    social: 'herd', group: 5, thirst: 0.00017, cap: 400, start: 185, radius: 0.46 },

  { key: 'moose', name: 'Moose', color: '#6f5338', costK: 0.3,
    range: 26,
    migrate: { share: 0.3, dmin: 8, dmax: 35, late: true },
    snowLeg: 0.95, snowFoot: 0.9,
    browser: true,
    winterSlow: true,
    maxE: 620, idle: 0.0620, move: 0.0240, walk: 2.2, run: 6.6, vision: 9.0,
    callRange: 120,
    lifeY: 12, matureY: 2, gestY: 0.67, breedGapY: 0.9, breed: [2],
    litter: [1, 2], breedCost: 0.30, childE: 0.34,
    bodyE: 1900, catchBase: 0, strike: 0, notice: 0, pursuit: 0, digest: 0, fleeRange: 7.0,
    eats: { grass: true, berries: true }, prey: [], preyW: [], avoid: [7], defends: 0.88,
    dimorph: 1.40, terr: 0, defendYoung: 0.95, segregate: true,
    fovDeg: 300, hearing: 1.5, smell: 0.85, stealth: 0.0,
    alarm: 10,
    hides: true,
    stots: true,
    groupMax: 0,
    strongSwimmer: true, lakeSwimmer: true, standsAtBay: true, home: [MARSH, FOREST], swims: true, flies: false, winterSleep: false,
    social: 'none', group: 0, thirst: 0.00030, cap: 46, start: 20, radius: 0.70 },

  { key: 'fox', name: 'Fox', color: '#e07b3c', costK: 0.6, caches2: 0.6,
    snowLeg: 0.28, snowFoot: 0.3,
    maxE: 330, idle: 0.0112, move: 0.0098, walk: 2.4, run: 7.4, vision: 14.0,
    lifeY: 4, matureY: 1.0, gestY: 0.145, breedGapY: 0.9, breed: [3],
    litter: [4, 5], breedCost: 0.36, childE: 0.28,
    bodyE: 76, catchBase: 0.44, strike: 0.95, notice: 5.0, pursuit: 11.0, digest: 420, fleeRange: 6.0,
    eats: { berries: true, carrion: true }, prey: [0, 2], preyW: [0.92, 1],
    smallPrey: { kind: 0, rate: 0.2, when: 0.92 },
    fieldHunt: { a: 0.005, h: 0.8, when: 0.55 },
    avoid: [6, 7], defends: 0,
    dimorph: 1.10, terr: 26, defendYoung: 0.45, segregate: false,
    fovDeg: 200, hearing: 1.7, smell: 0.95, stealth: 0.60,
    alarm: 0, winterHardy: true,
    groupMax: 4,
    home: [FOREST], swims: true, flies: false, winterSleep: false,
    social: 'pair', group: 2, thirst: 0.00026, cap: 16, start: 7, radius: 0.34 },

  { key: 'wolf', name: 'Wolf', color: '#8d93a0', costK: 0.55, caches2: 0.25,
    snowLeg: 0.48, snowFoot: 0.62,
    maxE: 760, idle: 0.0150, move: 0.0130, walk: 3.0, run: 8.8, vision: 20.0,
    lifeY: 10, matureY: 1.8, gestY: 0.17, breedGapY: 0.9, breed: [3],
    litter: [4, 7], breedCost: 0.34, childE: 0.28,
    bodyE: 150, catchBase: 0.26, strike: 1.15, notice: 7.5, pursuit: 16.0, digest: 900, fleeRange: 0,
    eats: { carrion: true }, prey: [3, 4, 2, 11], preyW: [1, 0.3, 0.15, 0.09],
    avoid: [7], defends: 0,
    dimorph: 1.15, terr: 50, defendYoung: 0.55, segregate: false,
    fovDeg: 200, hearing: 1.6, smell: 1.00, stealth: 0.50,
    alarm: 0,
    groupMax: 8,
    strongSwimmer: true, home: [FOREST], swims: true, flies: false, winterSleep: false,
    social: 'pack', group: 6, packMax: 9, alphaOnly: true,
    thirst: 0.00026, cap: 5, start: 2.5, radius: 0.44 },

  { key: 'bear', name: 'Bear', color: '#6b4a34', covers: true,
    snowLeg: 0.6, snowFoot: 0.5,
    maxE: 1250, idle: 0.0205, move: 0.0165, walk: 2.6, run: 7.2, vision: 15.0,
    lifeY: 18, matureY: 4, gestY: 0.60, breedGapY: 1.9, breed: [0],
    litter: [1, 3], breedCost: 0.06, childE: 0.32,
    implant: { birthMonth: 0.8, checkMonth: 10.5, minFat: 0.62 },
    breedsAtCap: true, dispersesAt: 1.45,
    mateFat: 0.35,
    tough: 0.55,
    bodyE: 520, catchBase: 0.30, strike: 1.3, notice: 6.0, pursuit: 9.0, digest: 1100, fleeRange: 0,
    eats: { grass: true, berries: true, carrion: true }, prey: [1, 2, 3, 4, 13, 14],
    preyW: [0.6, 0.05, 0.03, 0.01, 0.5, 1.45],
    avoid: [], defends: 0,
    dimorph: 1.50, terr: 38, defendYoung: 0.95, segregate: false,
    fovDeg: 210, hearing: 1.3, smell: 1.00, stealth: 0.35,
    alarm: 0,
    hyperphagia: true, calfSeeker: true, rears: true, bluffs: true,
    groupMax: 0,
    strongSwimmer: true, home: [FOREST, MARSH], swims: true, flies: false, winterSleep: true,
    social: 'none', group: 0, thirst: 0.00022, cap: 9, start: 7, radius: 0.62 },

  { key: 'eagle', name: 'Bald Eagle', color: '#eae6da',
    maxE: 360, idle: 0.0110, move: 0.0105, walk: 4.8, run: 9.2, vision: 22.0,
    lifeY: 20, matureY: 4.5, gestY: 0.118, breedGapY: 0.9, breed: [3, 0],
    litter: [1, 3], breedCost: 0.34, childE: 0.30,
    nests: { incubD: 35, fledgeD: 78, nearWater: 5, likesConifer: true, size: 1 },
    bodyE: 80, catchBase: 0.40, strike: 1.4, notice: 7.0, pursuit: 18.0, digest: 2000, fleeRange: 0,
    eats: { carrion: true }, prey: [1, 2, 12, 13, 14], preyW: [1, 0.06, 0.8, 0.7, 0.2], pirate: true,
    avoid: [7], noWary: true, defends: 0, carries: true,
    dimorph: 0.78, terr: 42, defendYoung: 0.5, segregate: false,
    fovDeg: 180, hearing: 0.8, smell: 0.05, stealth: 0.25,
    alarm: 0,
    groupMax: 2,
    home: [FOREST, MARSH, ROCK], swims: false, flies: true, winterSleep: false,
    social: 'pair', group: 2, thirst: 0.00018, cap: 3, start: 3, radius: 0.36 },

  { key: 'raven', name: 'Raven', color: '#4a4a55', caches2: 0.8,
    maxE: 185, idle: 0.0125, move: 0.0080, walk: 4.0, run: 7.6, vision: 20.0,
    lifeY: 13, matureY: 3, gestY: 0.06, breedGapY: 0.9, breed: [3],
    litter: [3, 6], breedCost: 0.34, childE: 0.28,
    nests: { incubD: 21, fledgeD: 40, nearWater: 0, cliffs: true, size: 0.55 },
    bodyE: 42, catchBase: 0.24, strike: 0.9, notice: 4.0, pursuit: 5.0, digest: 320, fleeRange: 0,
    eats: { carrion: true, berries: true }, prey: [0], preyW: [1], followsWolves: true,
    smallPrey: { kind: 0, rate: 0.03, when: 0.8, side: true },
    avoid: [7], noWary: true, defends: 0,
    dimorph: 1.05, terr: 30, defendYoung: 0.3, segregate: false,
    fovDeg: 190, hearing: 1.0, smell: 0.15, stealth: 0.10,
    alarm: 12, winterHardy: true,
    groupMax: 4,
    home: [ROCK, FOREST, MEADOW], swims: false, flies: true, winterSleep: false,
    social: 'pair', group: 2, thirst: 0.00020, cap: 22, start: 8, radius: 0.28 }
,

  { key: 'lynx', name: 'Lynx', color: '#bcab8e', costK: 0.55, covers: true,
    snowLeg: 0.36, snowFoot: 0.2,
    maxE: 480, idle: 0.0108, move: 0.0090, walk: 2.5, run: 7.8, vision: 16.0,
    lifeY: 14, matureY: 0.95, gestY: 0.18, breedGapY: 0.9, breed: [3],
    litter: [2, 5], breedCost: 0.34, childE: 0.28,
    bodyE: 104, catchBase: 0.52, strike: 1.05, notice: 4.2, pursuit: 14.0, digest: 520, fleeRange: 0,
    eats: { carrion: true }, prey: [2], preyW: [1],
    smallPrey: { kind: 1, rate: 0.04, when: 0.7, scarce: 2 },
    fieldHunt: { a: 0.022, h: 0.45, when: 0.85 },
    keen: { 2: 3 },
    carrionLast: true,
    standsToLone: true, climbs: true, shortChase: true,
    preyBreeder: 2,
    mateFat: 0.35, callRange: 320,
    avoid: [6, 7], defends: 0,
    dimorph: 1.12, terr: 24, defendYoung: 0.55, segregate: false,
    fovDeg: 200, hearing: 1.8, smell: 0.70, stealth: 0.82,
    alarm: 0, winterHardy: true, snowPaws: true, hatesWater: true,
    groupMax: 0,
    home: [FOREST, MARSH], swims: true, flies: false, winterSleep: false,
    social: 'none', group: 0, thirst: 0.00024, cap: 15, start: 3, radius: 0.40 },

  { key: 'beaver', name: 'Beaver', color: '#6d4b31',
    snowLeg: 0.14, snowFoot: 0.6,
    maxE: 620, idle: 0.0150, move: 0.0128, walk: 1.7, run: 3.6, vision: 7.0,
    lifeY: 11, matureY: 1.75, gestY: 0.32, breedGapY: 0.9, breed: [3],
    litter: [3, 5], breedCost: 0.30, childE: 0.30,
    bodyE: 240, catchBase: 0, strike: 0.5, notice: 0, pursuit: 0, digest: 0, fleeRange: 7.5,
    eats: { grass: true, berries: true }, prey: [], preyW: [],
    avoid: [], defends: 0.30,
    dimorph: 1.02, terr: 40, defendYoung: 0.5, segregate: false,
    fovDeg: 240, hearing: 1.4, smell: 0.55, stealth: 0.30,
    alarm: 6, winterHardy: true, caches: true, waterSafe: true, fells: true,
    groupMax: 6,
    home: [WATER, MARSH], swims: true, flies: false, winterSleep: false,
    social: 'pair', group: 5, thirst: 0, cap: 22, start: 14, radius: 0.38 },

  { key: 'smelt', name: 'Rainbow Smelt', color: '#b9ccd8',
    fecund: true,
    water: [W_STILL, W_GLIDE, W_RIFFLE],
    maxE: 14, idle: 0.0052, move: 0.0034, walk: 2.0, run: 4.6, vision: 4.4,
    lifeY: 6, matureY: 1.2, gestY: 0.07, breedGapY: 0.5, breed: [0],
    litter: [6, 10], breedCost: 0.36, childE: 0.26,
    bodyE: 16, catchBase: 0, strike: 0, notice: 0, pursuit: 0, digest: 0, fleeRange: 4.0,
    eats: { grass: true }, prey: [], preyW: [], avoid: [], defends: 0,
    dimorph: 0.95, terr: 0, defendYoung: 0, segregate: false,
    fovDeg: 330, hearing: 1.1, smell: 0.30, stealth: 0.0,
    alarm: 5, runsUpstream: true,
    groupMax: 40,
    home: [WATER], swims: true, flies: false, winterSleep: false, aquatic: true, coldBlooded: true,
    social: 'school', group: 26, thirst: 0, cap: 150, start: 80, radius: 0.15, drawScale: 0.6 },

  { key: 'trout', name: 'Brook Trout', color: '#7a6a4a',
    water: [W_RIFFLE, W_RAPID, W_GLIDE, W_LADDER],
    maxE: 34, idle: 0.0082, move: 0.0054, walk: 2.2, run: 5.4, vision: 6.0,
    lifeY: 5, matureY: 2, gestY: 0.10, breedGapY: 0.6, breed: [2],
    litter: [2, 5], breedCost: 0.36, childE: 0.28,
    bodyE: 52, catchBase: 0.30, strike: 0.6, notice: 3.0, pursuit: 4.0, digest: 260, fleeRange: 4.6,
    eats: { grass: true }, prey: [12], preyW: [0.5], avoid: [], defends: 0,
    dimorph: 1.05, terr: 0, defendYoung: 0, segregate: false,
    fovDeg: 320, hearing: 1.2, smell: 0.40, stealth: 0.35,
    alarm: 4, leaps: true,
    groupMax: 0,
    home: [WATER], swims: true, flies: false, winterSleep: false, aquatic: true, coldBlooded: true,
    social: 'none', group: 0, thirst: 0, cap: 58, start: 30, radius: 0.22, drawScale: 0.8 },

  { key: 'salmon', name: 'Landlocked Salmon', color: '#9aa7b4',
    water: [W_STILL, W_GLIDE, W_RIFFLE, W_RAPID, W_LADDER],
    maxE: 58, idle: 0.0086, move: 0.0062, walk: 2.6, run: 6.4, vision: 7.0,
    lifeY: 8, matureY: 2.6, gestY: 0.12, breedGapY: 0.9, breed: [2],
    litter: [3, 7], breedCost: 0.38, childE: 0.30,
    bodyE: 120, catchBase: 0.34, strike: 0.7, notice: 3.4, pursuit: 5.5, digest: 320, fleeRange: 5.2,
    eats: { grass: true }, prey: [12], preyW: [1], avoid: [15], defends: 0,
    dimorph: 1.12, terr: 0, defendYoung: 0, segregate: false,
    fovDeg: 320, hearing: 1.2, smell: 0.45, stealth: 0.20,
    alarm: 5, runsUpstream: true, leaps: true, spawnRun: 2,
    groupMax: 10,
    home: [WATER], swims: true, flies: false, winterSleep: false, aquatic: true, coldBlooded: true,
    social: 'school', group: 6, thirst: 0, cap: 40, start: 26, radius: 0.28, drawScale: 0.95 },

  { key: 'pike', name: 'Northern Pike', color: '#55693c',
    water: [W_STILL, W_GLIDE],
    maxE: 96, idle: 0.0045, move: 0.0082, walk: 1.5, run: 7.8, vision: 8.5,
    lifeY: 13, matureY: 2.0, gestY: 0.12, breedGapY: 0.7, breed: [0],
    litter: [3, 6], breedCost: 0.34, childE: 0.30,
    preyBreeder: 1,
    bodyE: 190, catchBase: 0.34, strike: 1.15, notice: 4.6, pursuit: 3.2, digest: 1700, fleeRange: 0,
    eats: { carrion: true }, prey: [1, 12, 13, 14], preyW: [1, 0.9, 0.55, 0.3],
    avoid: [], defends: 0,
    dimorph: 0.88, terr: 20, defendYoung: 0, segregate: false,
    fovDeg: 190, hearing: 1.3, smell: 0.55, stealth: 0.92,
    alarm: 0, ambush: true, winterHardy: true,
    groupMax: 0,
    home: [WATER, MARSH], swims: true, flies: false, winterSleep: false, aquatic: true, coldBlooded: true,
    social: 'none', group: 0, thirst: 0, cap: 11, start: 7, radius: 0.34, drawScale: 1.05 }
];
const NSP = SPECIES.length;
const KEY = {}; SPECIES.forEach(function (s, i) { KEY[s.key] = i; });

const MEAT = 2.2;
const WU_PER_KG = 4.26;

const PACE_WALK = 0.74, PACE_RUN = 0.86;
const PREDATOR_MASK = new Int32Array(NSP);
for (let p = 0; p < NSP; p++) for (const v of SPECIES[p].prey) PREDATOR_MASK[v] |= (1 << p);
const DANGER_MASK = new Int32Array(NSP);
for (let v = 0; v < NSP; v++) {
  DANGER_MASK[v] = PREDATOR_MASK[v];
  for (const p of (SPECIES[v].avoid || [])) DANGER_MASK[v] |= (1 << p);
}
const CARRION_RANK = SPECIES.map(function (s) { return s.key === 'bear' ? 260 : s.bodyE; });

const REST = 0, WANDER = 1, GRAZE = 2, HUNT = 3, FLEE = 4, DRINK = 5, SCAVENGE = 6,
      COURT = 7, FOLLOW = 8, WARY = 9, CARRY = 10, DEFEND = 11, EVICT = 12, GROOM = 13,
      FELL = 14, DAM = 15;
const STATE_LABEL = ['Resting', 'Roaming', 'Feeding', 'Hunting', 'Fleeing', 'Drinking',
                     'At a carcass', 'Courting', 'Following the group', 'Keeping its distance',
                     'Carrying a catch', 'Standing over its young',
                     'Driving off an intruder', 'Grooming', 'Cutting a tree', 'Working on the dam'];

const SEASON_NAMES = ['Spring', 'Summer', 'Autumn', 'Winter'];
const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June',
                     'July', 'August', 'September', 'October', 'November', 'December'];
const SEASON_GROW  = [1.35, 1.00, 0.62, 0.16];

const DEFAULTS = {
  seed: 1, width: 420, height: 270,
  ticksPerDay: 1200, daysPerSeason: 91.25,
  grassRate: 0.000185, grassSeed: 0.000028, grassEnergy: 22, berryEnergy: 9,
  berryEvery: 7200, bushPer: 0.009,
  maxAnimals: 9000, carrionDecay: 0.00060, carrionMax: 420,
  density: 0.26, knobs: null,
  startScale: null, snowFactor: 1, disease: true,
  warmC: 0, plantGrowth: 1, immigration: true, wetness: 1, rotRate: 1, harvest: null, caching: true
};

function createSim(opts) {
  const cfg = Object.assign({}, DEFAULTS, opts || {});
  const W = cfg.width, H = cfg.height, NT = W * H;
  const rng = makeRng(cfg.seed), rngW = rng.fork('world'), rngL = rng.fork('life');
  const areaScale = NT / 15000;

  const YEAR = cfg.ticksPerDay * cfg.daysPerSeason * 4;
  const DS = 120 / (cfg.daysPerSeason * 4);
  const JUV = {
    rabbit: { hideD: 21, weanD: 28 },
    deer: { hideD: 21, weanD: 70 },
    moose: { hideD: 5, weanD: 150 },
    wolf: { denD: 150, weanD: 56, huntD: 150 },
    fox: { denD: 35, weanD: 63, huntD: 90 },
    lynx: { denD: 35, weanD: 150, huntD: 210 },
    bear: { denD: 100, weanD: 420, huntD: 540 },
    beaver: { denD: 30, weanD: 42 }
  };
  const sp = SPECIES.map(function (s) {
    const k = (cfg.knobs && cfg.knobs[s.key]) || {};
    const o = Object.assign({}, s);
    o.lifespan = s.lifeY * YEAR;
    o.mature = s.matureY * YEAR;
    o.gestation = s.gestY * YEAR;
    o.breedGap = (s.breedGapY || 0.9) * YEAR;
    o.breedMask = 0; for (const b of (s.breed || [0, 1, 2, 3])) o.breedMask |= (1 << b);
    o.walk = s.walk * PACE_WALK;
    o.run = s.run * PACE_RUN;
    o.idle = s.idle * (k.idle || 1);
    if (k.life) o.lifespan *= k.life;
    if (k.litter && s.litter) o.litter = [Math.max(1, Math.round(s.litter[0] * k.litter)), Math.max(1, Math.round(s.litter[1] * k.litter))];
    if (k.speed) { o.walk *= k.speed; o.run *= k.speed; }
    if (cfg.caching === false) { o.caches2 = 0; o.covers = 0; }
    o.vision = s.vision * (k.vision || 1);
    o.catchBase = s.catchBase * (k.catch || 1);
    o.digest = s.digest * (k.digest || 1);
    o.bodyE = s.bodyE * (k.body || 1);
    o.cap = Math.max(5, Math.round(s.cap * (k.cap || 1) * cfg.density * areaScale));
    o.start = Math.max(4, Math.round(s.start * (k.start || k.cap || 1) * cfg.density * areaScale));
    o.panic = s.fleeRange * 0.95;
    o.fov = (s.fovDeg || 360) * Math.PI / 180;
    o.cosHalfFov = Math.cos(o.fov * 0.5);
    o.scentRange = s.vision * (2.0 + 4.0 * (s.smell || 0));
    o.scavenger = s.key === 'bear' || s.key === 'raven' || s.key === 'fox';
    o.wary = (DANGER_MASK[SPECIES.indexOf(s)] && !s.noWary) ? Math.max(s.fleeRange * 2.3, 11) : 0;
    o.homeMask = 0; for (const t of s.home) o.homeMask |= (1 << t);
    o.wkindMask = 0;
    if (s.water) { for (const k of s.water) o.wkindMask |= (1 << k); } else o.wkindMask = 31;
    o.carn = !!(s.prey.length || (s.eats && s.eats.carrion));
    const hunter = !!s.prey.length;
    o.stamDrain = (hunter ? 0.0070 : 0.0215) * PACE_RUN;
    o.stamRec = hunter ? 0.0085 : 0.0035;
    o.herb = !!(s.eats && (s.eats.grass || s.eats.berries));
    o.costK = (k.costK || 1) * (s.costK || 1);
    const GUT = { wolf: [4.2, 24, 'd'], lynx: [2.2, 16, 'd'], fox: [1.4, 14, 'd'], bear: [2, 22, 'd'], deer: [0.12, 20],
                  moose: [0.12, 24], rabbit: [0.10, 6], beaver: [1.5, 12, 'd'], raven: [1.2, 12, 'd'], eagle: [2, 30, 'd'] }[s.key]
                || (s.aquatic ? [1.5, 30, 'd'] : [0.12, 10]);
    o.gutCap = GUT[2] === 'd' ? o.idle * o.costK * cfg.ticksPerDay * GUT[0] : s.maxE * GUT[0];
    o.gutEmpty = o.gutCap / (GUT[1] * cfg.ticksPerDay / 24);
    const MKG = { deer: 40, moose: 250, rabbit: 1.1, beaver: 12, fox: 3.5, wolf: 25, bear: 50, lynx: 6, eagle: 2.5,
                  raven: 0.7, grasshopper: 0.001, perch: 0.15, smelt: 0.03, trout: 0.5, salmon: 1.5, pike: 2.5 };
    const KGDAY = { wolf: 3.25, bear: 3, fox: 0.5, lynx: 0.7, eagle: 0.5, raven: 0.2 };
    o.meatWU = (MKG[s.key] || s.bodyE / 15) * WU_PER_KG;
    o.meatF = KGDAY[s.key] ? (o.idle * (o.costK || 1) * cfg.ticksPerDay * 1.4 / KGDAY[s.key]) / WU_PER_KG : 1;
    return o;
  });
  const PLANT = Math.max(0.05, cfg.plantGrowth || 1), WARM = cfg.warmC || 0;
  const WDIG = cfg.wDig || 0.5, WPASS = cfg.wPass || 0.65;
  function leanW() {
    if (seasonIndex() === 3) return 1;
    const m = monthNow();
    return m >= 2.5 && m < 4.4 ? Math.min(1, (4.4 - m) / 1.4) : 0;
  }
  const grassRate = cfg.grassRate * ((cfg.knobs && cfg.knobs.grassRate) || 1) * PLANT;

  const terrain = new Uint8Array(NT), grass = new Float32Array(NT);
  const browse = new Float32Array(NT);
  let browseReady = false;
  const noiseGrid = (function () {
    const size = 128, g = new Float32Array(size * size);
    for (let i = 0; i < g.length; i++) g[i] = rngW.next();
    return function (x, y, scale) {
      const fx = x * scale, fy = y * scale;
      const x0 = Math.floor(fx), y0 = Math.floor(fy), tx = fx - x0, ty = fy - y0;
      const sx = tx * tx * (3 - 2 * tx), sy = ty * ty * (3 - 2 * ty);
      const at = function (i, j) { return g[(((j % size) + size) % size) * size + (((i % size) + size) % size)]; };
      const a = at(x0, y0), b = at(x0 + 1, y0), c = at(x0, y0 + 1), d = at(x0 + 1, y0 + 1);
      const top = a + (b - a) * sx, bot = c + (d - c) * sx;
      return top + (bot - top) * sy;
    };
  })();

  const elev = new Float32Array(NT);
  const flow = new Float32Array(NT);
  const ford = new Uint8Array(NT);

  (function generate() {
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x;
      const wx = x + noiseGrid(x + 11, y + 71, 0.038) * 15 - 7.5 + noiseGrid(x + 5, y + 3, 0.11) * 4 - 2;
      const wy = y + noiseGrid(x + 91, y + 17, 0.038) * 15 - 7.5 + noiseGrid(x + 7, y + 9, 0.11) * 4 - 2;
      let e = noiseGrid(wx + 420, wy + 260, 0.013) * 0.52 +
              noiseGrid(wx + 420, wy + 260, 0.031) * 0.28 +
              noiseGrid(wx + 420, wy + 260, 0.074) * 0.14 +
              noiseGrid(wx + 420, wy + 260, 0.150) * 0.06;
      const ny = y / H;
      elev[i] = e * 0.88 + ny * 0.16;
    }
    const basins = [];
    for (let k = 0; k < 5; k++) {
      const bx = rngW.range(W * 0.14, W * 0.86), by = rngW.range(H * 0.14, H * 0.86);
      const br = rngW.range(13, 23), depth = rngW.range(0.045, 0.075);
      basins.push(bx, by, br, depth);
      const r2 = br * br;
      const x0 = Math.max(0, (bx - br) | 0), x1 = Math.min(W - 1, (bx + br) | 0);
      const y0 = Math.max(0, (by - br) | 0), y1 = Math.min(H - 1, (by + br) | 0);
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        const dx = x - bx, dy = y - by, d2 = dx * dx + dy * dy;
        if (d2 > r2) continue;
        elev[y * W + x] -= depth * (1 - d2 / r2) * (1 - d2 / r2);
      }
    }

    const filled = new Float64Array(NT);
    const down = new Int32Array(NT).fill(-1);
    const order = new Int32Array(NT);
    let orderN = 0;
    (function priorityFlood() {
      filled.set(elev);
      const n = NT;
      const hv = new Float64Array(n + 1), hi = new Int32Array(n + 1);
      let hn = 0;
      const seen = new Uint8Array(n);
      function push(v, idx) {
        let k = ++hn; hv[k] = v; hi[k] = idx;
        while (k > 1) {
          const par = k >> 1;
          if (hv[par] <= hv[k]) break;
          const tv = hv[par], ti = hi[par];
          hv[par] = hv[k]; hi[par] = hi[k]; hv[k] = tv; hi[k] = ti; k = par;
        }
      }
      function pop() {
        const topV = hv[1], topI = hi[1];
        hv[1] = hv[hn]; hi[1] = hi[hn]; hn--;
        let k = 1;
        for (;;) {
          const l = k << 1, r = l + 1;
          let m = k;
          if (l <= hn && hv[l] < hv[m]) m = l;
          if (r <= hn && hv[r] < hv[m]) m = r;
          if (m === k) break;
          const tv = hv[m], ti = hi[m];
          hv[m] = hv[k]; hi[m] = hi[k]; hv[k] = tv; hi[k] = ti; k = m;
        }
        return [topV, topI];
      }
      for (let x = 0; x < W; x++) {
        push(filled[x], x); seen[x] = 1;
        const b = (H - 1) * W + x; push(filled[b], b); seen[b] = 1;
      }
      for (let y = 1; y < H - 1; y++) {
        const a = y * W; push(filled[a], a); seen[a] = 1;
        const b = y * W + W - 1; push(filled[b], b); seen[b] = 1;
      }
      const DX8b = [1, 1, 0, -1, -1, -1, 0, 1], DY8b = [0, 1, 1, 1, 0, -1, -1, -1];
      while (hn > 0) {
        const got = pop(), v = got[0], i = got[1];
        order[orderN++] = i;
        const x = i % W, y = (i / W) | 0;
        for (let d = 0; d < 8; d++) {
          const nx2 = x + DX8b[d], ny2 = y + DY8b[d];
          if (nx2 < 0 || ny2 < 0 || nx2 >= W || ny2 >= H) continue;
          const j = ny2 * W + nx2;
          if (seen[j]) continue;
          seen[j] = 1;
          down[j] = i;
          if (filled[j] <= v) filled[j] = v + 1e-6;
          push(filled[j], j);
        }
      }
    })();

    for (let i = 0; i < NT; i++) flow[i] = 1;
    for (let k = orderN - 1; k >= 0; k--) {
      const i = order[k], j = down[i];
      if (j >= 0) flow[j] += flow[i];
    }

    const RIVER = NT * 0.0022;
    for (let i = 0; i < NT; i++) terrain[i] = MEADOW;
    const wet = function (x, y) {
      if (x < 1 || y < 1 || x >= W - 1 || y >= H - 1) return;
      terrain[y * W + x] = WATER;
    };
    for (let i = 0; i < NT; i++) {
      if (flow[i] < RIVER) continue;
      const x = i % W, y = (i / W) | 0;
      const wide = Math.min(2.6, 0.35 + Math.sqrt(flow[i] / RIVER) * 0.42);
      const r = Math.ceil(wide);
      for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
        if (dx * dx + dy * dy > wide * wide) continue;
        wet(x + dx, y + dy);
      }
      const j = down[i];
      if (j >= 0 && flow[j] >= RIVER) {
        const jx = j % W, jy = (j / W) | 0;
        if (jx !== x && jy !== y) { wet(jx, y); }
      }
    }
    (function scatterPonds() {
      for (let k = 0; k < 11; k++) {
        const px2 = rngW.range(W * 0.08, W * 0.92), py2 = rngW.range(H * 0.08, H * 0.92);
        const pr = rngW.range(2.6, 6.2);
        if (terrain[tileAt(px2, py2)] === WATER) continue;
        const r = Math.ceil(pr) + 1;
        for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
          const wob = 1 + noiseGrid(px2 + dx * 3, py2 + dy * 3, 0.25) * 0.5 - 0.25;
          if (dx * dx + dy * dy > pr * pr * wob) continue;
          wet((px2 + dx) | 0, (py2 + dy) | 0);
        }
      }
    })();

    (function fillBasins() {
      const qx = new Int32Array(NT), qy = new Int32Array(NT);
      for (let b = 0; b < basins.length; b += 4) {
        const bx = basins[b] | 0, by = basins[b + 1] | 0, br = basins[b + 2], depth = basins[b + 3];
        let lowI = -1, lowV = 1e9;
        const x0 = Math.max(1, (bx - br) | 0), x1 = Math.min(W - 2, (bx + br) | 0);
        const y0 = Math.max(1, (by - br) | 0), y1 = Math.min(H - 2, (by + br) | 0);
        for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
          const v = elev[y * W + x];
          if (v < lowV) { lowV = v; lowI = y * W + x; }
        }
        if (lowI < 0) continue;
        const level = lowV + depth * 0.46;
        let head = 0, tail = 0;
        qx[tail] = lowI % W; qy[tail] = (lowI / W) | 0; tail++;
        const seen = new Set([lowI]);
        let laid = 0;
        while (head < tail && laid < 9000) {
          const cx = qx[head], cy = qy[head]; head++;
          terrain[cy * W + cx] = WATER; laid++;
          const DX = [1, -1, 0, 0], DY = [0, 0, 1, -1];
          for (let d = 0; d < 4; d++) {
            const nx2 = cx + DX[d], ny2 = cy + DY[d];
            if (nx2 < 1 || ny2 < 1 || nx2 >= W - 1 || ny2 >= H - 1) continue;
            const j = ny2 * W + nx2;
            if (seen.has(j) || elev[j] > level) continue;
            seen.add(j); qx[tail] = nx2; qy[tail] = ny2; tail++;
          }
        }
      }
    })();

    const wetness = new Float32Array(NT);
    (function smoothFlow() {
      const a = new Float32Array(NT);
      for (let i = 0; i < NT; i++) a[i] = Math.log(1 + flow[i]);
      for (let pass = 0; pass < 6; pass++) {
        for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
          const i = y * W + x;
          wetness[i] = (a[i] * 2 + a[i - 1] + a[i + 1] + a[i - W] + a[i + W] +
                        a[i - W - 1] + a[i - W + 1] + a[i + W - 1] + a[i + W + 1]) / 10;
        }
        a.set(wetness);
      }
    })();

    const eMin = (function () { let m = 1e9; for (let i = 0; i < NT; i++) if (elev[i] < m) m = elev[i]; return m; })();
    const eMax = (function () { let m = -1e9; for (let i = 0; i < NT; i++) if (elev[i] > m) m = elev[i]; return m; })();
    const span = Math.max(1e-6, eMax - eMin);
    for (let i = 0; i < NT; i++) {
      if (terrain[i] === WATER) continue;
      const h = (elev[i] - eMin) / span;
      const wet = wetness[i] / Math.log(1 + NT * 0.0016);
      const x = i % W, y = (i / W) | 0;
      const tree = noiseGrid(x + 830, y + 610, 0.032) * 0.72 + noiseGrid(x + 830, y + 610, 0.085) * 0.28;
      if (h > 0.70 + tree * 0.16) terrain[i] = ROCK;
      else if (wet > 0.74 && h < 0.46) terrain[i] = MARSH;
      else if (tree > 0.46 - (1 - h) * 0.12 && h < 0.80) terrain[i] = FOREST;
      else terrain[i] = MEADOW;
    }

    const tmp = new Uint8Array(NT);
    for (let pass = 0; pass < 2; pass++) {
      tmp.set(terrain);
      for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
        const i = y * W + x;
        if (tmp[i] === WATER) continue;
        const count = [0, 0, 0, 0, 0];
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
          if (!dx && !dy) continue;
          count[tmp[i + dy * W + dx]]++;
        }
        let bt = tmp[i], bn = count[tmp[i]] + 2;
        for (let t = 1; t < 5; t++) if (count[t] > bn) { bn = count[t]; bt = t; }
        terrain[i] = bt;
      }
    }
    for (let band = 0; band < 2; band++) {
      const snap = new Uint8Array(NT); snap.set(terrain);
      for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
        const i = y * W + x;
        if (snap[i] === WATER || snap[i] === ROCK || snap[i] === MARSH) continue;
        const wet = snap[i - 1] === WATER || snap[i + 1] === WATER ||
                    snap[i - W] === WATER || snap[i + W] === WATER;
        const damp = snap[i - 1] === MARSH || snap[i + 1] === MARSH ||
                     snap[i - W] === MARSH || snap[i + W] === MARSH;
        if (wet || (band === 1 && damp && rngW.next() < 0.55)) terrain[i] = MARSH;
      }
    }

    (function cutFords() {
      const isW = function (x, y) {
        return x >= 0 && y >= 0 && x < W && y < H && terrain[y * W + x] === WATER;
      };
      const spanAt = function (x, y, horiz) {
        let n = 1;
        for (let k = 1; k < 14; k++) { if (!isW(horiz ? x + k : x, horiz ? y : y + k)) break; n++; }
        for (let k = 1; k < 14; k++) { if (!isW(horiz ? x - k : x, horiz ? y : y - k)) break; n++; }
        return n;
      };
      const taken = [];
      for (let y = 3; y < H - 3; y += 3) for (let x = 3; x < W - 3; x += 3) {
        if (terrain[y * W + x] !== WATER) continue;
        if (rngW.next() > 0.34) continue;
        let near = false;
        for (let k = 0; k < taken.length; k += 2) {
          const dx = taken[k] - x, dy = taken[k + 1] - y;
          if (dx * dx + dy * dy < 529) { near = true; break; }
        }
        if (near) continue;
        const horiz = spanAt(x, y, true) <= spanAt(x, y, false);
        const wsp = horiz ? spanAt(x, y, true) : spanAt(x, y, false);
        if (wsp > 6) continue;
        taken.push(x, y);
        for (const dir of [1, -1]) {
          for (let k = (dir > 0 ? 0 : 1); k < 9; k++) {
            const cx = horiz ? x + dir * k : x, cy = horiz ? y : y + dir * k;
            if (cx < 1 || cy < 1 || cx >= W - 1 || cy >= H - 1) break;
            if (terrain[cy * W + cx] !== WATER) break;
            ford[cy * W + cx] = 1;
            const px = horiz ? cx : cx + 1, py = horiz ? cy + 1 : cy;
            if (px < W - 1 && py < H - 1 && terrain[py * W + px] === WATER) ford[py * W + px] = 1;
          }
        }
      }
    })();

    for (let x = 0; x < W; x++) {
      if (terrain[x] === WATER) terrain[x] = MARSH;
      if (terrain[(H - 1) * W + x] === WATER) terrain[(H - 1) * W + x] = MARSH;
    }
    for (let y = 0; y < H; y++) {
      if (terrain[y * W] === WATER) terrain[y * W] = MARSH;
      if (terrain[y * W + W - 1] === WATER) terrain[y * W + W - 1] = MARSH;
    }
    for (let i = 0; i < NT; i++)
      grass[i] = TERRAIN_GROW[terrain[i]] > 0 ? rngW.range(0.45, 0.95) : 0;
  })();

  const wkind = new Uint8Array(NT);
  const wdrop = new Float32Array(NT);
  const wdirX = new Float32Array(NT), wdirY = new Float32Array(NT);
  function classifyWater() {
    wkind.fill(0); wdrop.fill(0); wdirX.fill(0); wdirY.fill(0);
    const RIVER_F = NT * 0.0022;
    const drops = [];
    for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
      const i = y * W + x;
      if (terrain[i] !== WATER) continue;
      let lowest = elev[i];
      for (const j of [i - 1, i + 1, i - W, i + W])
        if (terrain[j] === WATER && elev[j] < lowest) lowest = elev[j];
      const d = elev[i] - lowest;
      wdrop[i] = d;
      let fx = 0, fy = 0;
      for (const dd of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) {
        const j = (y + dd[1]) * W + (x + dd[0]);
        if (terrain[j] !== WATER) continue;
        const fall = elev[i] - elev[j];
        if (fall > 0) { fx += dd[0] * fall; fy += dd[1] * fall; }
      }
      const fl = Math.sqrt(fx * fx + fy * fy);
      if (fl > 1e-9) { wdirX[i] = fx / fl; wdirY[i] = fy / fl; }
      if (flow[i] >= RIVER_F) drops.push(d);
    }
    if (!drops.length) return;
    drops.sort(function (a, b) { return a - b; });
    const q = function (f) { return drops[Math.min(drops.length - 1, Math.floor(drops.length * f))]; };
    const qRiffle = q(0.58), qRapid = q(0.84), qLadder = q(0.95);
    for (let i = 0; i < NT; i++) {
      if (terrain[i] !== WATER) continue;
      if (flow[i] < RIVER_F) { wkind[i] = W_STILL; continue; }
      const d = wdrop[i];
      wkind[i] = d >= qLadder ? W_LADDER : d >= qRapid ? W_RAPID
               : d >= qRiffle ? W_RIFFLE : W_GLIDE;
    }
    const snap = new Uint8Array(NT); snap.set(wkind);
    for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
      const i = y * W + x;
      if (terrain[i] !== WATER || snap[i] === W_STILL) continue;
      let sum = 0, n = 0;
      for (const j of [i - 1, i + 1, i - W, i + W, i - W - 1, i - W + 1, i + W - 1, i + W + 1])
        if (terrain[j] === WATER && snap[j] !== W_STILL) { sum += snap[j]; n++; }
      if (n >= 2) wkind[i] = Math.round((snap[i] * 1.6 + sum / n * 1.4) / 3);
    }
    for (let pass = 0; pass < 3; pass++) {
      snap.set(wkind);
      for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
        const i = y * W + x;
        if (terrain[i] !== WATER || snap[i] === W_STILL) continue;
        let still = 0;
        for (const j of [i - 1, i + 1, i - W, i + W, i - W - 1, i - W + 1, i + W - 1, i + W + 1])
          if (terrain[j] === WATER && snap[j] === W_STILL) still++;
        if (still >= 5) wkind[i] = W_STILL;
      }
    }
    for (let i = 0; i < NT; i++) if (ford[i] === 1 && wkind[i] > W_RIFFLE) wkind[i] = W_RIFFLE;
    findFastWater();
  }

  const fastDist = new Float32Array(NT), fastFromX = new Int32Array(NT), fastFromY = new Int32Array(NT);
  function findFastWater() {
    fastDist.fill(1e9);
    const qx = new Int32Array(NT), qy = new Int32Array(NT);
    let head = 0, tail = 0;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x;
      if (terrain[i] !== WATER || wkind[i] < W_RIFFLE) continue;
      fastDist[i] = 0; fastFromX[i] = x; fastFromY[i] = y; qx[tail] = x; qy[tail] = y; tail++;
    }
    while (head < tail) {
      const x = qx[head], y = qy[head]; head++;
      const i = y * W + x, d = fastDist[i];
      for (let k = 0; k < 4; k++) {
        const nx = x + [1, -1, 0, 0][k], ny = y + [0, 0, 1, -1][k];
        if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
        const j = ny * W + nx;
        if (terrain[j] !== WATER || fastDist[j] <= d + 1) continue;
        fastDist[j] = d + 1; fastFromX[j] = fastFromX[i]; fastFromY[j] = fastFromY[i];
        qx[tail] = nx; qy[tail] = ny; tail++;
      }
    }
  }
  classifyWater();

  const waterDist = new Float32Array(NT).fill(1e9);
  const waterFromX = new Int32Array(NT), waterFromY = new Int32Array(NT);
  function floodWater() {
    waterDist.fill(1e9);
    const qx = new Int32Array(NT), qy = new Int32Array(NT);
    let head = 0, tail = 0;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x;
      if (terrain[i] === WATER) { waterDist[i] = 0; waterFromX[i] = x; waterFromY[i] = y; qx[tail] = x; qy[tail] = y; tail++; }
    }
    while (head < tail) {
      const x = qx[head], y = qy[head]; head++;
      const i = y * W + x, d = waterDist[i];
      for (let k = 0; k < 4; k++) {
        const nx = x + [1, -1, 0, 0][k], ny = y + [0, 0, 1, -1][k];
        if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
        const j = ny * W + nx;
        if (waterDist[j] <= d + 1) continue;
        waterDist[j] = d + 1; waterFromX[j] = waterFromX[i]; waterFromY[j] = waterFromY[i];
        qx[tail] = nx; qy[tail] = ny; tail++;
      }
    }
  }
  floodWater();

  const shoreDist = new Float32Array(NT).fill(1e9);
  const landFromX = new Int32Array(NT), landFromY = new Int32Array(NT);
  function floodLand() {
    shoreDist.fill(1e9);
    const qx = new Int32Array(NT), qy = new Int32Array(NT);
    let head = 0, tail = 0;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x;
      if (terrain[i] !== WATER) { shoreDist[i] = 0; landFromX[i] = x; landFromY[i] = y; qx[tail] = x; qy[tail] = y; tail++; }
    }
    while (head < tail) {
      const x = qx[head], y = qy[head]; head++;
      const i = y * W + x, d = shoreDist[i];
      for (let k = 0; k < 4; k++) {
        const nx = x + [1, -1, 0, 0][k], ny = y + [0, 0, 1, -1][k];
        if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
        const j = ny * W + nx;
        if (shoreDist[j] <= d + 1) continue;
        shoreDist[j] = d + 1; landFromX[j] = landFromX[i]; landFromY[j] = landFromY[i];
        qx[tail] = nx; qy[tail] = ny; tail++;
      }
    }
  }
  floodLand();

  const deep = new Uint8Array(NT);
  function findDeep() {
    deep.fill(0);
    for (let t = 0; t < NT; t++) {
      if (terrain[t] !== WATER || ford[t]) continue;
      const k = wkind[t], sd = shoreDist[t];
      if (k === W_STILL && sd >= 4) deep[t] = 2;
      else if (k === W_STILL && sd >= 3) deep[t] = 1;
      else if ((k === W_STILL || k === W_GLIDE) && sd >= 2 && flow[t] > 0) {
        let slow = 0;
        for (const d of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const tj = t + d[1] * W + d[0];
          if (tj >= 0 && tj < NT && terrain[tj] === WATER && (wkind[tj] === W_STILL || wkind[tj] === W_GLIDE)) slow++;
        }
        if (slow >= 3) deep[t] = 1;
      }
    }
  }
  findDeep();

  const lakeId = new Int16Array(NT).fill(-1);
  const lakeSize = [];
  let lakeCount = 0, waterTiles = 0;
  (function findLakes() {
    const qx = new Int32Array(NT), qy = new Int32Array(NT);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i0 = y * W + x;
      if (terrain[i0] !== WATER || lakeId[i0] >= 0) continue;
      const id = lakeCount++;
      let head = 0, tail = 0;
      lakeId[i0] = id; qx[tail] = x; qy[tail] = y; tail++;
      let n = 0;
      while (head < tail) {
        const px = qx[head], py = qy[head]; head++; n++;
        for (let k = 0; k < 4; k++) {
          const nx = px + [1, -1, 0, 0][k], ny = py + [0, 0, 1, -1][k];
          if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
          const j = ny * W + nx;
          if (terrain[j] !== WATER || lakeId[j] >= 0) continue;
          lakeId[j] = id; qx[tail] = nx; qy[tail] = ny; tail++;
        }
      }
      lakeSize.push(n); waterTiles += n;
    }
  })();

  const TRMAX = 1500;
  const trX = new Float32Array(TRMAX), trY = new Float32Array(TRMAX);
  const trCut = new Float32Array(TRMAX);
  const trFall = new Float32Array(TRMAX);
  const trDown = new Uint8Array(TRMAX);
  const trKind = new Uint8Array(TRMAX);
  const trBadUntil = new Float64Array(TRMAX);
  let trN = 0;
  (function plantTrees() {
    let tries = 0;
    while (trN < TRMAX && tries < TRMAX * 40) {
      tries++;
      const x = rngW.int(W), y = rngW.int(H), i = y * W + x;
      if (terrain[i] !== FOREST) continue;
      if (waterDist[i] > 9 || waterDist[i] < 1) continue;
      trX[trN] = x + rngW.range(0.25, 0.75);
      trY[trN] = y + rngW.range(0.25, 0.75);
      trKind[trN] = rngW.next() < 0.45 ? 1 : 0;
      trN++;
    }
  })();
  const DSMAX = 220;
  const dsX = new Float32Array(DSMAX), dsY = new Float32Array(DSMAX), dsKind = new Uint8Array(DSMAX), dsVar = new Uint8Array(DSMAX);
  let dsN = 0;
  (function placeDens() {
    const r = rng.fork('dens');
    const want = Math.max(12, Math.round(NT / 2600));
    const slopeAt = function (x, y) {
      const i = y * W + x;
      return Math.abs(elev[i + 1] - elev[i - 1]) + Math.abs(elev[i + W] - elev[i - W]);
    };
    let tries = 0;
    while (dsN < Math.min(DSMAX, want) && tries < want * 400) {
      tries++;
      const x = 4 + r.int(W - 8), y = 4 + r.int(H - 8), i = y * W + x;
      const t = terrain[i];
      if (t === WATER || t === MARSH || waterDist[i] < 3) continue;
      const sl = slopeAt(x, y);
      let rockN = 0, forN = 0, openN = 0;
      for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
        const tt = terrain[(y + dy) * W + x + dx];
        if (tt === ROCK) rockN++; else if (tt === FOREST) forN++; else if (tt === MEADOW) openN++;
      }
      let kind = -1;
      if (t !== ROCK && rockN >= 4 && rockN <= 18 && sl > 0.012) kind = 0;
      else if ((t === MEADOW || t === FOREST) && sl > 0.022 && waterDist[i] >= 3 && waterDist[i] <= 14 && forN >= 4) kind = 1;
      else if (t === FOREST && forN >= 20) kind = r.next() < 0.7 ? 2 : 3;
      if (kind < 0) continue;
      let close = false;
      for (let k = 0; k < dsN; k++) if ((dsX[k] - x) ** 2 + (dsY[k] - y) ** 2 < 324) { close = true; break; }
      if (close) continue;
      dsX[dsN] = x + 0.5; dsY[dsN] = y + 0.5; dsKind[dsN] = kind; dsVar[dsN] = r.int(256); dsN++;
    }
  })();
  function nearestDen(x, y, kinds, R, skipTaken) {
    let best = -1, bd = R * R;
    for (let k = 0; k < dsN; k++) {
      if (!(kinds & (1 << dsKind[k]))) continue;
      const d2 = (dsX[k] - x) ** 2 + (dsY[k] - y) ** 2;
      if (d2 >= bd) continue;
      if (skipTaken && denTaken(k)) continue;
      bd = d2; best = k;
    }
    return best;
  }
  function denTaken(k) {
    for (let i = 0; i <= hiIndex; i++) if (aAlive[i] && aDenX[i] === dsX[k] && aDenY[i] === dsY[k]) return true;
    for (let p = 0; p < PACKS; p++) if (packDenX[p] === dsX[k] && packDenY[p] === dsY[k]) return true;
    return false;
  }
  const TRCELL = 16, TRW = Math.ceil(W / TRCELL), TRH = Math.ceil(H / TRCELL);
  const treeCell = new Array(TRW * TRH);
  for (let b = 0; b < trN; b++) {
    const cx = Math.min(TRW - 1, (trX[b] / TRCELL) | 0), cy = Math.min(TRH - 1, (trY[b] / TRCELL) | 0);
    const c = cy * TRW + cx;
    if (!treeCell[c]) treeCell[c] = [];
    treeCell[c].push(b);
  }
  const trGrow = new Float32Array(TRMAX).fill(1);
  function regrowTrees() {
    for (let k = 0; k < 3; k++) {
      const b = rngL.int(trN);
      if (trDown[b] && rngL.next() < 0.02 * DS) { trDown[b] = 0; trCut[b] = 0; trGrow[b] = 0.04; }
    }
    if (seasonIndex() !== 3) for (let b = 0; b < trN; b++) if (trGrow[b] < 1 && !trDown[b])
      trGrow[b] = Math.min(1, trGrow[b] + (600 / YEAR) / (trKind[b] ? 15 : 7) * (4 / 3));
  }

  function nearestTree(x, y, r) {
    const cx0 = Math.max(0, ((x - r) / TRCELL) | 0), cx1 = Math.min(TRW - 1, ((x + r) / TRCELL) | 0);
    const cy0 = Math.max(0, ((y - r) / TRCELL) | 0), cy1 = Math.min(TRH - 1, ((y + r) / TRCELL) | 0);
    let best = -1, bd = r * r;
    for (let cy = cy0; cy <= cy1; cy++) for (let cx = cx0; cx <= cx1; cx++) {
      const list = treeCell[cy * TRW + cx];
      if (!list) continue;
      for (let q = 0; q < list.length; q++) {
        const b = list[q];
        if (trDown[b] || trFall[b] > 0 || trBadUntil[b] > tick || trGrow[b] < 0.5) continue;
        const dx = trX[b] - x, dy = trY[b] - y, d2 = dx * dx + dy * dy;
        if (d2 < bd) { bd = d2; best = b; }
      }
    }
    return best;
  }

  const DAMMAX = 20;
  const damX = new Float32Array(DAMMAX), damY = new Float32Array(DAMMAX);
  const damProg = new Float32Array(DAMMAX), damDone = new Uint8Array(DAMMAX);
  const damPack = new Int32Array(DAMMAX).fill(-1);
  const damAx = new Float32Array(DAMMAX), damAy = new Float32Array(DAMMAX), damHalf = new Float32Array(DAMMAX);
  const damTiles = new Array(DAMMAX), damIdle = new Float32Array(DAMMAX);
  const damRot = new Float32Array(DAMMAX), damBreached = new Uint8Array(DAMMAX);
  const BREACH_AT = 0.35;
  let damN = 0, terrainVersion = 0;

  function channelSpan(x, y, horiz) {
    let n = 1;
    for (let k = 1; k < 12; k++) {
      const tx = horiz ? x + k : x, ty = horiz ? y : y + k;
      if (tx < 1 || ty < 1 || tx >= W - 1 || ty >= H - 1) break;
      if (terrain[ty * W + tx] !== WATER) break;
      n++;
    }
    for (let k = 1; k < 12; k++) {
      const tx = horiz ? x - k : x, ty = horiz ? y : y - k;
      if (tx < 1 || ty < 1 || tx >= W - 1 || ty >= H - 1) break;
      if (terrain[ty * W + tx] !== WATER) break;
      n++;
    }
    return n;
  }

  function measureAcross(x, y, ax, ay) {
    let a = 0, b = 0;
    for (let k = 1; k <= 9; k++) { const t = tileAt(x + ax * k, y + ay * k); if (terrain[t] !== WATER) break; a = k; }
    for (let k = 1; k <= 9; k++) { const t = tileAt(x - ax * k, y - ay * k); if (terrain[t] !== WATER) break; b = k; }
    const landA = terrain[tileAt(x + ax * (a + 1), y + ay * (a + 1))] !== WATER;
    const landB = terrain[tileAt(x - ax * (b + 1), y - ay * (b + 1))] !== WATER;
    return { a: a, b: b, width: a + b + 1, banks: landA && landB };
  }
  function findDamSite(i) {
    const RIVER_F = NT * 0.0022;
    let best = -1, bestW = 99, bx = 0, by = 0, bax = 0, bay = 0, bhalf = 0;
    for (let k = 0; k < 40; k++) {
      const a = rngL.range(0, 6.2831853), d = rngL.range(2, 18);
      const x0 = aX[i] + Math.cos(a) * d, y0 = aY[i] + Math.sin(a) * d;
      if (x0 < 4 || y0 < 4 || x0 >= W - 4 || y0 >= H - 4) continue;
      const t0 = tileAt(x0, y0);
      if (terrain[t0] !== WATER || ford[t0]) continue;
      if (flow[t0] < RIVER_F) continue;
      if (wkind[t0] !== W_GLIDE && wkind[t0] !== W_RIFFLE) continue;
      let fx = wdirX[t0], fy = wdirY[t0];
      if (!fx && !fy) continue;
      const ax = -fy, ay = fx;
      const m = measureAcross(x0, y0, ax, ay);
      if (!m.banks || m.width < 2 || m.width > 6) continue;
      const off = (m.a - m.b) / 2;
      const cx = x0 + ax * off, cy = y0 + ay * off;
      let clash = false;
      for (let q = 0; q < damN; q++) {
        const dx = damX[q] - cx, dy = damY[q] - cy;
        if (dx * dx + dy * dy < 1600) { clash = true; break; }
      }
      if (clash) continue;
      if (m.width < bestW) {
        bestW = m.width; best = tileAt(cx, cy); bx = cx; by = cy; bax = ax; bay = ay;
        bhalf = m.width / 2 + 0.6;
      }
    }
    if (best < 0) return -1;
    lastSite.x = bx; lastSite.y = by; lastSite.ax = bax; lastSite.ay = bay; lastSite.half = bhalf;
    return best;
  }
  const lastSite = { x: 0, y: 0, ax: 1, ay: 0, half: 1 };

  function onDamBank(x, y) {
    for (let d = 0; d < damN; d++) {
      const rx = x + 0.5 - damX[d], ry = y + 0.5 - damY[d];
      const along = rx * damAx[d] + ry * damAy[d];
      const off = rx * damAy[d] - ry * damAx[d];
      if (Math.abs(along) <= damHalf[d] + 1.6 && Math.abs(off) <= 1.1) return true;
    }
    return false;
  }

  function health(i) {
    const spec = sp[aSp[i]];
    const food = Math.max(0, Math.min(1, (aE[i] / spec.maxE) * 2));
    const water = spec.thirst ? Math.max(0, Math.min(1, (1 - aThirst[i] / 1.4) * 2)) : 1;
    const worm = (aWorm[i] > 0.3 && aSp[i] === SPK.moose) ? Math.max(0, 1 - (aWorm[i] - 0.3) / 0.72) : 1;
    const blood = Math.max(0, Math.min(1, (aBlood[i] - 0.38) / 0.55));
    const sepsis = 1 - Math.min(1, aInfect[i]);
    return Math.min(food, water, Math.max(0, 1 - aHurt[i]), worm, blood, sepsis);
  }

  function countNear(x, y, r, s) {
    const n = neighbours(x, y, r, scratch2);
    let c = 0;
    for (let k = 0; k < n; k++) {
      const j = scratch2[k];
      if (!aAlive[j] || aSp[j] !== s || isYoung(j)) continue;
      const dx = aX[j] - x, dy = aY[j] - y;
      if (dx * dx + dy * dy < r * r) c++;
    }
    return c;
  }

  const regSp = [], regSex = [], regMum = [], regDad = [], regBorn = [], regDied = [], regCause = [];
  const regKids = [], regG = [], regKidsOf = new Map(), regGeno = [], regSize = [];
  function recordBirth(i, mumId, dadId) {
    const id = aId[i];
    regSp[id] = aSp[i]; regSex[id] = aSex[i]; regMum[id] = mumId; regDad[id] = dadId;
    regBorn[id] = tick - Math.round(aAge[i] || 0); regDied[id] = -1; regCause[id] = '';
    regKids[id] = 0;
    const gv = new Float32Array(6); for (let g = 0; g < NG; g++) gv[g] = GENES[g][i]; regG[id] = gv;
    for (const p of [mumId, dadId]) if (p > 0) {
      let a = regKidsOf.get(p); if (!a) { a = []; regKidsOf.set(p, a); } a.push(id);
    }
  }
  function selection(s2) {
    const since = tick - cfg.ticksPerDay * cfg.daysPerSeason * 8;
    const sum = new Float64Array(6), wsum = new Float64Array(6);
    let n = 0, kids = 0;
    for (let id = regSp.length - 1; id > 0; id--) {
      if (regSp[id] !== s2 || regDied[id] === undefined || regDied[id] < since) continue;
      const gv = regG[id], k = regKids[id] || 0;
      for (let g = 0; g < NG; g++) { sum[g] += gv[g]; wsum[g] += gv[g] * k; }
      n++; kids += k;
    }
    if (n < 12 || kids < 6) return null;
    const out = [];
    for (let g = 0; g < NG; g++) out.push(wsum[g] / kids - sum[g] / n);
    return { diff: out, n: n, kids: kids };
  }
  function lineage(id) {
    if (regSp[id] === undefined) return null;
    return { id: id, sp: regSp[id], sex: regSex[id], mum: regMum[id], dad: regDad[id], born: regBorn[id],
             died: regDied[id], cause: regCause[id], kids: regKids[id], genes: regG[id], geno: regGeno[id] || 0, F: regF[id] || 0, cond: regCond[id] || 0,
             children: regKidsOf.get(id) || [] };
  }

  function groundTone(t) {
    const snow = seasonIndex() === 3;
    const tr = terrain[t];
    if (tr === WATER) return 0.85;
    if (tr === FOREST) return snow ? 1.12 : 0.76;
    if (tr === MARSH) return snow ? 1.25 : 0.86;
    if (tr === MEADOW) return snow ? 1.36 : 1.0;
    return snow ? 1.32 : 1.1;
  }
  function camo(j) {
    if (aGeno[j] && genoHas(j, G_LEUC)) return snowAt(aX[j], aY[j]) > 0.1 ? 0.75 : 1.35;
    const match = Math.max(0, 1 - Math.abs(gCoat[j] - groundTone(tileAt(aX[j], aY[j]))) / 0.32);
    return 1 - 0.32 * match;
  }

  const DIS_EVERY = 60;
  const DCELL = 12, DW = Math.ceil(W / DCELL), DH = Math.ceil(H / DCELL);
  const tickField = new Float32Array(DW * DH), wormField = new Float32Array(DW * DH);
  const lakeTula = new Float32Array(NT > 0 ? 4096 : 1);
  const SPK = {};
  for (let k = 0; k < NSP; k++) SPK[sp[k].key] = k;
  const sickCount = new Int32Array(4);
  const disDeaths = new Int32Array(4);
  function dcell(x, y) { return Math.min(DH - 1, (y / DCELL) | 0) * DW + Math.min(DW - 1, (x / DCELL) | 0); }
  function seedDisease() {
    for (let k = 0; k <= hiIndex; k++) {
      if (!aAlive[k]) continue;
      const s2 = aSp[k];
      if (s2 === SPK.moose) { tickField[dcell(aX[k], aY[k])] += 0.25; aTicks[k] = rngL.range(0.1, 0.5); }
      if (s2 === SPK.deer) aTicks[k] = rngL.range(0, 0.12);
      if (s2 === SPK.deer && rngL.next() < 0.55) aWorm[k] = 0.01;
    }
    let foxes = 0;
    for (let k = 0; k <= hiIndex && foxes < 2; k++)
      if (aAlive[k] && aSp[k] === SPK.fox && !isYoung(k)) { aMange[k] = 0.15; foxes++; }
  }
  function inPackOf(i, n) {
    let c = 0;
    const m = neighbours(aX[i], aY[i], 8, scratch2);
    for (let k = 0; k < m; k++) {
      const j = scratch2[k];
      if (j !== i && aAlive[j] && aSp[j] === aSp[i] && aPack[j] >= 0 && aPack[j] === aPack[i] && aMange[j] < 0.2) c++;
      if (c >= n) break;
    }
    return c;
  }
  function diseaseStep(season) {
    const dpd = cfg.ticksPerDay / DIS_EVERY;
    sickCount.fill(0);
    for (let c = 0; c < tickField.length; c++) {
      tickField[c] *= Math.pow(season === 3 ? 0.998 : 0.99985, DS);
      wormField[c] *= Math.pow(season === 3 ? 0.993 : 0.997, DS);
    }
    for (let k = 0; k < lakeTula.length; k++) lakeTula[k] *= 0.97;
    for (let i = 0; i <= hiIndex; i++) {
      if (!aAlive[i]) continue;
      const s2 = aSp[i], spec = sp[s2];
      const cell = dcell(aX[i], aY[i]);
      const ti = tileAt(aX[i], aY[i]);

      if (s2 === SPK.wolf || s2 === SPK.fox) {
        if (aMange[i] > 0) {
          sickCount[0]++;
          const m = neighbours(aX[i], aY[i], 1.6, scratch2);
          for (let k = 0; k < m; k++) {
            const j = scratch2[k];
            if (j === i || !aAlive[j] || aMange[j] > 0) continue;
            if (aSp[j] !== SPK.wolf && aSp[j] !== SPK.fox) continue;
            const close = (aState[i] === REST || aState[i] === SCAVENGE) ? 0.05 : 0.012;
            if (rngL.next() < close * (0.5 + aMange[i])) aMange[j] = 0.05;
          }
          const fed = aE[i] / spec.maxE;
          const d = (season === 3 ? 0.016 : 0.007) - (fed > (season === 3 ? 0.6 : 0.48) ? 0.009 : 0) - (fed > 0.75 ? 0.004 : 0);
          aMange[i] = Math.min(1, aMange[i] + d / dpd);
          if (aMange[i] <= 0) aMange[i] = 0;
        }
      }
      if (s2 === SPK.moose || s2 === SPK.deer) {
        const deerF = s2 === SPK.deer ? 0.25 : 1;
        if (season === 2) {
          const yr = Math.floor(tick / YEAR), h = Math.sin(yr * 91.7 + 3.1) * 43758.5453;
          const yrF = 0.6 + 0.9 * (h - Math.floor(h));
          const f = tickField[cell];
          aTicks[i] = Math.min(1, aTicks[i] + 0.00045 * yrF * deerF * (f / (f + 0.08)) * (1 - aTicks[i]));
        }
        if (aTicks[i] > 0.02) {
          sickCount[1]++;
          if (season === 0) {
            const drop = Math.min(aTicks[i], 0.0015);
            tickField[cell] = Math.min(3, tickField[cell] + drop * 0.6);
            aTicks[i] -= drop;
          }
        }
      }
      if (s2 === SPK.deer) {
        if (aWorm[i] > 0) { if (season !== 3) wormField[cell] = Math.min(3, wormField[cell] + 0.004); }
        else if (aMark[i] === 2 && season !== 3 && rngL.next() < wormField[cell] * 0.01) aWorm[i] = 0.01;
      } else if (s2 === SPK.moose) {
        if (aWorm[i] > 0) {
          sickCount[2]++;
          const heavy = aWormDose[i] >= 0.45;
          if (aWorm[i] < 0.3) aWorm[i] += 0.034 / dpd;
          else if (heavy) aWorm[i] = Math.min(1, aWorm[i] + (0.022 + 0.02 * aWormDose[i]) / dpd);
          else {
            const peak = 0.36 + aWormDose[i] * 0.6;
            if (aWormDose[i] > 0) {
              aWorm[i] = Math.min(peak, aWorm[i] + 0.02 / dpd);
              if (aWorm[i] >= peak - 1e-4 && rngL.next() < 0.06 / dpd) aWormDose[i] = -aWormDose[i];
            } else {
              aWorm[i] -= 0.012 / dpd;
              if (aWorm[i] <= 0.3) { aWorm[i] = 0; aWormDose[i] = 0; aImmune[i] |= 16; }
            }
          }
          if (aWorm[i] >= 1) { disDeaths[2]++; kill(i, 'brainworm'); continue; }
          if (aMark[i] === 2 && season !== 3 && aWormDose[i] > 0 && rngL.next() < wormField[cell] * 0.004)
            aWormDose[i] = Math.min(1, aWormDose[i] + 0.15);
        } else if (aMark[i] === 2 && season !== 3 && rngL.next() < wormField[cell] * ((aImmune[i] & 16) ? 0.00004 : 0.00012)) {
          aWorm[i] = 0.01;
          const r = rngL.next();
          aWormDose[i] = (aImmune[i] & 16) ? 0.1 + r * 0.3 : 0.1 + r * r * r * 0.9 + (isYoung(i) ? 0.15 : 0);
        }
      }
      if (s2 === SPK.rabbit || s2 === SPK.beaver) {
        if (aTula[i] > 0) {
          sickCount[3]++;
          aTula[i] += 1 / dpd;
          const m = neighbours(aX[i], aY[i], 1.5, scratch2);
          for (let k = 0; k < m; k++) {
            const j = scratch2[k];
            if (j === i || !aAlive[j] || aTula[j] > 0 || (aImmune[j] & 8)) continue;
            if (aSp[j] !== SPK.rabbit && aSp[j] !== SPK.beaver) continue;
            if (rngL.next() < (aSp[j] === SPK.beaver ? 0.0006 : 0.0004)) aTula[j] = 0.01;
          }
          if (terrain[ti] === WATER || (shoreDist[ti] <= 1 && lakeId[waterFromY[ti] * W + waterFromX[ti]] >= 0)) {
            const L = lakeId[terrain[ti] === WATER ? ti : waterFromY[ti] * W + waterFromX[ti]];
            if (L >= 0 && L < lakeTula.length) lakeTula[L] = Math.min(1, lakeTula[L] + 0.02);
          }
          if (aTula[i] > 4 + (aId[i] % 6)) {
            if (rngL.next() < 0.7) { disDeaths[3]++; kill(i, 'tularemia'); continue; }
            aTula[i] = 0; aImmune[i] |= 8;
          }
        } else if (!(aImmune[i] & 8)) {
          let ch = 0;
          if (s2 === SPK.rabbit) {
            const m = neighbours(aX[i], aY[i], 3, scratch2);
            let near = 0;
            for (let k = 0; k < m; k++) { const j = scratch2[k]; if (j !== i && aAlive[j] && aSp[j] === SPK.rabbit) near++; }
            if (near >= 9) ch = (near - 8) * 0.000006;
          }
          if (aState[i] === DRINK || terrain[ti] === WATER) {
            const L = lakeId[terrain[ti] === WATER ? ti : waterFromY[ti] * W + waterFromX[ti]];
            if (L >= 0 && L < lakeTula.length) ch += lakeTula[L] * (s2 === SPK.beaver ? 0.001 : 0.0005);
          }
          if (ch > 0 && rngL.next() < ch) {
            aTula[i] = 0.01;
            if (sickCount[3] === 0) pushEvent('Tularemia has broken out among the ' + (s2 === SPK.rabbit ? 'hares' : 'beavers') + '.', aX[i], aY[i], 'death');
          }
        }
      }
    }
  }
  const DIS_CAUSE = ['mange', 'winter ticks', 'brainworm', 'tularemia'];
  function sickCost(i, season) {
    if (aGeno[i] && genoCopies(i, G_BLACK) === 1) return sickCost0(i, season) * 0.8 + 0.2;
    return sickCost0(i, season);
  }
  function sickCost0(i, season) {
    let m = 1;
    if (aMange[i] > 0) {
      let c = aMange[i] * (season === 3 ? 0.9 : 0.25);
      if (aPack[i] >= 0 && inPackOf(i, 5) >= 5) c *= 0.25;
      m += c;
    }
    if (aTicks[i] > 0 && (season === 3 || season === 0)) {
      m += aTicks[i] * (isYoung(i) ? 1.4 : 0.6);
    }
    if (aWorm[i] > 0.3 && aSp[i] === SPK.moose) m += (aWorm[i] - 0.3) * 0.6;
    if (aTula[i] > 2) m += 0.2;
    return m;
  }
  function sickSlow(i) {
    let f = 1;
    if (aMange[i] > 0.4) f *= 1 - 0.18 * aMange[i];
    if (aSp[i] === SPK.moose && aWorm[i] > 0.3) f *= 1 - Math.min(0.6, (aWorm[i] - 0.3) * 0.9);
    if (aTula[i] > 2) f *= 0.45;
    if (aTicks[i] > 0.6) f *= 0.85;
    return f;
  }

  function shyNeed(i, spec) {
    return spec.strongSwimmer ? 10 : spec.hatesWater ? 42 : 26;
  }

  function floodBehind(dx0, dy0, forDam) {
    const base = elev[dy0 * W + dx0], rise = 0.012;
    const t0 = dy0 * W + dx0;
    let fx = wdirX[t0], fy = wdirY[t0];
    if (!fx && !fy) { fx = 0; fy = 1; }
    const took = [];
    const qx = new Int32Array(4000), qy = new Int32Array(4000);
    let head = 0, tail = 0, laid = 0;
    const sx0 = Math.round(dx0 - fx * 1.5), sy0 = Math.round(dy0 - fy * 1.5);
    qx[tail] = sx0; qy[tail] = sy0; tail++;
    const seen = new Set([sy0 * W + sx0]);
    while (head < tail && laid < 420) {
      const cx = qx[head], cy = qy[head]; head++;
      const ci = cy * W + cx;
      if (terrain[ci] !== WATER) { terrain[ci] = WATER; grass[ci] = 0; browse[ci] = 0; took.push(ci); laid++; }
      for (const d of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = cx + d[0], ny = cy + d[1];
        if (nx < 2 || ny < 2 || nx >= W - 2 || ny >= H - 2) continue;
        const j = ny * W + nx;
        if (seen.has(j)) continue;
        if (elev[j] > base + rise) continue;
        const ddx = nx - dx0, ddy = ny - dy0;
        if (ddx * fx + ddy * fy > -0.9) continue;
        if (ddx * ddx + ddy * ddy > 900) continue;
        if (terrain[j] !== WATER && onDamBank(nx, ny)) continue;
        seen.add(j); if (tail < 3999) { qx[tail] = nx; qy[tail] = ny; tail++; }
      }
    }
    if (forDam !== undefined) damTiles[forDam] = Int32Array.from(took);
    if (laid) { classifyWater(); floodWater(); floodLand(); findDeep(); terrainVersion++; }
    return laid;
  }

  function drainPond(d) {
    const tiles = damTiles[d];
    if (tiles) for (let k = 0; k < tiles.length; k++) if (terrain[tiles[k]] === WATER) terrain[tiles[k]] = MARSH;
    damTiles[d] = null; damBreached[d] = 1;
    if (tiles && tiles.length) { classifyWater(); floodWater(); floodLand(); findDeep(); terrainVersion++; }
  }
  function breachDam(d) {
    const tiles = damTiles[d];
    if (tiles) for (let k = 0; k < tiles.length; k++) if (terrain[tiles[k]] === WATER) terrain[tiles[k]] = MARSH;
    const last = damN - 1;
    if (d !== last) {
      damX[d] = damX[last]; damY[d] = damY[last]; damProg[d] = damProg[last];
      damDone[d] = damDone[last]; damPack[d] = damPack[last];
      damTiles[d] = damTiles[last]; damIdle[d] = damIdle[last];
      damAx[d] = damAx[last]; damAy[d] = damAy[last]; damHalf[d] = damHalf[last];
      damRot[d] = damRot[last]; damBreached[d] = damBreached[last];
    }
    for (let i = 0; i <= hiIndex; i++) {
      if (!aAlive[i] || aDam[i] < 0) continue;
      if (aDam[i] === d) { aDam[i] = -1; if (aState[i] === DAM) aState[i] = WANDER; }
      else if (aDam[i] === last) aDam[i] = d;
    }
    damTiles[last] = null; damIdle[last] = 0; damPack[last] = -1; damDone[last] = 0; damProg[last] = 0;
    damRot[last] = 0; damBreached[last] = 0;
    damN--;
    if (tiles && tiles.length) { classifyWater(); floodWater(); floodLand(); findDeep(); terrainVersion++; }
  }

  function tendDams() {
    for (let d = damN - 1; d >= 0; d--) {
      if (!damDone[d]) continue;
      let kept = false;
      for (let i = 0; i <= hiIndex && !kept; i++) {
        if (!aAlive[i] || aSp[i] !== KEY.beaver || aPack[i] !== damPack[d]) continue;
        const dx = aX[i] - damX[d], dy = aY[i] - damY[d];
        if (dx * dx + dy * dy < 324) kept = true;
      }
      if (kept) {
        let standing = 0;
        for (let b = 0; b < trN; b++) {
          if (trDown[b]) continue;
          const dx = trX[b] - damX[d], dy = trY[b] - damY[d];
          if (dx * dx + dy * dy < 144 && ++standing >= 3) break;
        }
        if (standing < 3) kept = false;
      }
      if (kept && !damBreached[d]) { damIdle[d] = 0; damRot[d] = Math.max(0, damRot[d] - 0.03); }
      else {
        damIdle[d] += 1;
        damRot[d] = Math.min(1, damRot[d] + 1 / 115);
        if (damRot[d] >= BREACH_AT && !damBreached[d]) drainPond(d);
        if (damRot[d] >= 1) breachDam(d);
      }
    }
  }

  const bushX = [], bushY = [], bushN = [];
  (function () {
    const want = Math.round(NT * cfg.bushPer);
    let tries = 0;
    while (bushX.length < want && tries < want * 60) {
      tries++;
      const x = rngW.int(W), y = rngW.int(H), t = terrain[y * W + x];
      if (t !== FOREST && t !== MEADOW) continue;
      if (t === MEADOW && rngW.next() > 0.28) continue;
      bushX.push(x + rngW.range(0.2, 0.8));
      bushY.push(y + rngW.range(0.2, 0.8));
      bushN.push(rngW.int(5));
    }
  })();

  const BCELL = 16, BW = Math.ceil(W / BCELL), BH = Math.ceil(H / BCELL);
  const bushCell = new Array(BW * BH);
  (function bucketBushes() {
    for (let b = 0; b < bushX.length; b++) {
      const cx = Math.min(BW - 1, (bushX[b] / BCELL) | 0), cy = Math.min(BH - 1, (bushY[b] / BCELL) | 0);
      const c = cy * BW + cx;
      if (!bushCell[c]) bushCell[c] = [];
      bushCell[c].push(b);
    }
  })();

  const MAX = cfg.maxAnimals;
  const aSp = new Int8Array(MAX).fill(-1);
  const aX = new Float32Array(MAX), aY = new Float32Array(MAX);
  const aPX = new Float32Array(MAX), aPY = new Float32Array(MAX);
  const aHead = new Float32Array(MAX), aSpeed = new Float32Array(MAX);
  const aE = new Float32Array(MAX), aAge = new Float32Array(MAX);
  const aState = new Uint8Array(MAX), aTarget = new Int16Array(MAX).fill(-1);
  const aTX = new Float32Array(MAX).fill(-1), aTY = new Float32Array(MAX);
  const aCool = new Float32Array(MAX), aDigest = new Float32Array(MAX);
  const aStam = new Float32Array(MAX), aFlip = new Uint8Array(MAX);
  const aPhase = new Float32Array(MAX), aMemX = new Float32Array(MAX), aMemY = new Float32Array(MAX);
  const aAlive = new Uint8Array(MAX), aDying = new Float32Array(MAX), aMark = new Uint8Array(MAX), aPounce = new Uint8Array(MAX);
  const aThirst = new Float32Array(MAX), aPack = new Int16Array(MAX).fill(-1);
  const aMother = new Int16Array(MAX).fill(-1), aPreg = new Float32Array(MAX), aPregN = new Int8Array(MAX);
  const aCarc = new Int16Array(MAX).fill(-1), aHuntT = new Float32Array(MAX);
  const aBreedCool = new Float32Array(MAX);
  const aShooed = new Int16Array(MAX).fill(-1), aShooT = new Float32Array(MAX);
  const aPose = new Uint8Array(MAX);
  const aLoad = new Int8Array(MAX).fill(-1), aLoadE = new Float32Array(MAX);
  const aHold = new Float32Array(MAX);
  const aWatX = new Float32Array(MAX).fill(-1), aWatY = new Float32Array(MAX);
  const aWall = new Int8Array(MAX), aWallT = new Uint16Array(MAX);
  const aHitT = new Float32Array(MAX);
  const aStrikeT = new Float32Array(MAX);
  const aShove = new Float32Array(MAX), aLocked = new Uint8Array(MAX);
  const aSurf = new Float32Array(MAX);
  const aSeek = new Float32Array(MAX).fill(-99);
  const aJam = new Uint16Array(MAX), aWetT = new Uint16Array(MAX);
  const aTree = new Int16Array(MAX).fill(-1);
  const aDam = new Int16Array(MAX).fill(-1);
  const aNoFood = new Uint8Array(MAX);
  const aStillT = new Uint16Array(MAX);
  const aStillX = new Float32Array(MAX), aStillY = new Float32Array(MAX);
  const aSex = new Uint8Array(MAX);
  const aStress = new Float32Array(MAX);
  const aRank = new Float32Array(MAX);
  const gSpeed = new Float32Array(MAX), gSense = new Float32Array(MAX);
  const gStam = new Float32Array(MAX), gSize = new Float32Array(MAX), gBold = new Float32Array(MAX);
  const aSire = new Int16Array(MAX).fill(-1);
  const aId = new Int32Array(MAX);
  const aMomId = new Int32Array(MAX).fill(-1), aDadId = new Int32Array(MAX).fill(-1);
  let nextId = 1;
  const gCoat = new Float32Array(MAX);
  const GENES = [gSpeed, gSense, gStam, gSize, gBold, gCoat];
  const NG = GENES.length;
  const GENE_NAMES = ['speed', 'senses', 'stamina', 'size', 'boldness', 'coat'];
  const aSireG = new Float32Array(MAX * 6), aSireId = new Int32Array(MAX);
  function rollGene() { return Math.max(0.72, Math.min(1.34, 1 + (rngL.next() + rngL.next() + rngL.next() - 1.5) * 0.14)); }
  function inherit(from, other, g) {
    const base = other >= 0 ? (from + other) * 0.5 : from;
    let drift = (rngL.next() + rngL.next() - 1) * (g === 5 ? 0.07 : 0.045);
    if (rngL.next() < 0.03) drift += (rngL.next() - 0.5) * 0.24;
    return Math.max(0.6, Math.min(1.45, base + drift));
  }
  const aRole = new Uint8Array(MAX);
  const aHurt = new Float32Array(MAX);
  const aHurtKind = new Uint8Array(MAX);
  const INJ = 7, I_LEG = 0, I_HAUNCH = 1, I_NECK = 2, I_BODY = 3, I_SPINE = 4, I_JAW = 5, I_EYE = 6;
  const aInj = new Float32Array(MAX * INJ);
  const aInjSide = new Uint8Array(MAX);
  const aOpen = new Uint8Array(MAX);
  const aBleed = new Float32Array(MAX);
  const aBlood = new Float32Array(MAX).fill(1);
  const aInfect = new Float32Array(MAX);
  const aGeno = new Uint16Array(MAX), aSireGeno = new Uint16Array(MAX);
  const HW = 5, HS = 10;
  const aHap = new Uint32Array(MAX * HS), aSireHap = new Uint32Array(MAX * HS), aSireKnown = new Uint8Array(MAX);
  const aCond = new Float32Array(MAX * 5), aLiab = new Float32Array(MAX * 5), aEnvL = new Float32Array(MAX);
  const aGLoad = new Float32Array(MAX), aF = new Float32Array(MAX), aHomN = new Float32Array(MAX), aPregLow = new Float32Array(MAX).fill(1);
  const aLeap = new Float32Array(MAX);
  const aShy = new Float32Array(MAX);
  const aBest = new Float32Array(MAX).fill(1e9);
  const aWork = new Float32Array(MAX);
  const aDesX = new Float32Array(MAX), aDesY = new Float32Array(MAX), aFlipT = new Uint16Array(MAX), aVX = new Float32Array(MAX), aVM = new Float32Array(MAX);
  const aLastDo = new Int8Array(MAX).fill(-1), aDoT = new Float64Array(MAX);
  const aWait = new Int16Array(MAX).fill(-1);
  const milkTick = new Float64Array(MAX).fill(-1), milkLeft = new Float32Array(MAX);
  const provDay = new Int32Array(MAX).fill(-1), provLeft = new Float32Array(MAX), provStats = new Float64Array(3);
  const aMeat = new Float32Array(MAX);
  const aCacheK = new Int16Array(MAX).fill(-1);
  const aGut = new Float32Array(MAX);
  const aMigBest = new Float32Array(MAX), aMigT = new Float32Array(MAX), aMigWas = new Int8Array(MAX).fill(-1);
  const COMMIT = 300;
  const aWaryT = new Uint16Array(MAX);
  const aFleeSide = new Int8Array(MAX);
  const aUpk = new Float32Array(MAX), aMoveK = new Float32Array(MAX), aSink = new Float32Array(MAX);
  const COS8 = [], SIN8 = [];
  for (let k = 0; k < 8; k++) { COS8.push(Math.cos(k / 8 * 6.2831853)); SIN8.push(Math.sin(k / 8 * 6.2831853)); }
  const aIntent = new Uint8Array(MAX), aMateT = new Int32Array(MAX).fill(-1);
  const aStage = new Uint8Array(MAX), aFightT = new Float32Array(MAX);
  const aLostTo = new Int32Array(MAX).fill(-1), aLostT = new Float32Array(MAX);
  const aMange = new Float32Array(MAX), aTicks = new Float32Array(MAX);
  const aWorm = new Float32Array(MAX), aTula = new Float32Array(MAX), aImmune = new Uint8Array(MAX);
  const aWormDose = new Float32Array(MAX);
  const aNest = new Int16Array(MAX).fill(-1), aEggT = new Float32Array(MAX), aDisperse = new Uint8Array(MAX);
  const aCrop = new Float32Array(MAX);
  const aImplanted = new Uint8Array(MAX);
  const aBayT = new Float32Array(MAX), aQuitId = new Int32Array(MAX).fill(-1), aQuitT = new Float32Array(MAX);
  const aGaveAt = new Int32Array(MAX).fill(-1e9), aGaveWhy = new Uint8Array(MAX);
  const aDefend = new Int16Array(MAX).fill(-1), aDefT = new Float32Array(MAX);
  const aHomeX = new Float32Array(MAX).fill(-1), aHomeY = new Float32Array(MAX);
  const aDenX = new Float32Array(MAX).fill(-1), aDenY = new Float32Array(MAX), aDenEnd = new Int32Array(MAX);
  const aMig = new Uint8Array(MAX), aMigPh = new Uint8Array(MAX);
  const aYardX = new Float32Array(MAX).fill(-1), aYardY = new Float32Array(MAX), aSumX = new Float32Array(MAX), aSumY = new Float32Array(MAX);
  function sizeOf(i) {
    const spec = sp[aSp[i]];
    const d = spec.dimorph || 1;
    return (aSex[i] ? d : 1) * (0.5 + 0.5 * ageFrac(i)) * (0.72 + 0.28 * gSize[i]);
  }
  function massOf(i) { const spec = sp[aSp[i]]; return spec.bodyE * (aSex[i] ? (spec.dimorph || 1) : 1) * gSize[i]; }
  function meatOf(i) {
    const spec = sp[aSp[i]];
    const grown = aAge[i] >= spec.mature ? 1 : 0.1 + 0.9 * Math.min(1, aAge[i] / spec.mature);
    return spec.meatWU * grown * (aSex[i] ? (spec.dimorph || 1) : 1) * gSize[i];
  }
  function oldMeat(spec, victim) { return spec.aquatic && victim.aquatic; }
  const aKills = new Uint16Array(MAX), aTries = new Uint16Array(MAX);
  const aMeals = new Uint16Array(MAX), aKids = new Uint16Array(MAX);
  const aDist = new Float32Array(MAX);
  const free = []; for (let i = MAX - 1; i >= 0; i--) free.push(i);
  let liveCount = 0, hiIndex = 0;
  const pop = new Int32Array(NSP);
  const costSum = new Float64Array(NSP), costN = new Float64Array(NSP);
  const packCount = new Int32Array(NSP);
  const PACKS = 96;
  const ALPHA = new Int16Array(PACKS * 2).fill(-1), PACKN = new Int16Array(PACKS), PACKA = new Int16Array(PACKS);
  const packKill = new Int32Array(PACKS).fill(-1);
  const beaverWaryT = new Float64Array(PACKS);
  const OMEGA = new Int16Array(PACKS).fill(-1);
  const bestM = new Int16Array(PACKS).fill(-1), bestF = new Int16Array(PACKS).fill(-1);
  const worst = new Int16Array(PACKS).fill(-1);
  const hasPups = new Uint8Array(PACKS);
  const packOpen = new Uint8Array(PACKS);
  const packDenX = new Float32Array(PACKS).fill(-1), packDenY = new Float32Array(PACKS);
  const packDenMoved = new Float64Array(PACKS);
  const packTripX = new Float32Array(PACKS).fill(-1), packTripY = new Float32Array(PACKS), packBackAt = new Float64Array(PACKS);
  const packHomeAt = new Float64Array(PACKS), packAwayEnd = new Float64Array(PACKS);
  const aTrip = new Uint8Array(MAX), aAway = new Int32Array(MAX), aTripT = new Int32Array(MAX);
  const aForay = new Uint8Array(MAX), aExitX = new Float32Array(MAX), aExitY = new Float32Array(MAX), aForayLen = new Float32Array(MAX);
  const PACKWORDS = ['Ridge', 'Birch', 'Long Water', 'Stone', 'Alder', 'North Fen', 'Cold Creek',
                     'Black Pine', 'Willow', 'High Rock', 'Elder', 'Rush', 'Hollow', 'Spruce'];
  function packName(p) { return PACKWORDS[p % PACKWORDS.length] + ' pack'; }
  function standing(i) {
    const spec = sp[aSp[i]];
    const prime = 1 - Math.abs(bodyAge(i) - 0.45) * 0.9;
    return massOf(i) * (0.55 + 0.45 * prime) *
           (0.5 + 0.5 * (aE[i] / spec.maxE)) * (1 - aHurt[i] * 0.7);
  }

  function rebuildPacks() {
    ALPHA.fill(-1); PACKN.fill(0); PACKA.fill(0); OMEGA.fill(-1);
    for (let p = 0; p < PACKS; p++) { bestM[p] = -1; bestF[p] = -1; worst[p] = -1; }
    for (let i = 0; i <= hiIndex; i++) {
      if (!aAlive[i]) continue;
      const spec = sp[aSp[i]];
      if (!spec.alphaOnly) { aRole[i] = 0; continue; }
      const p = aPack[i];
      if (p < 0 || p >= PACKS) { aRole[i] = 0; aRank[i] = standing(i); continue; }
      PACKN[p]++;
      if (!isYoung(i)) PACKA[p]++;
      if (isYoung(i) && aAge[i] < realDays(JUV.wolf.denD)) { aRole[i] = 3; continue; }
      const r = standing(i);
      aRank[i] = r;
      if (!isYoung(i)) {
        if (aSex[i]) { if (bestM[p] < 0 || r > aRank[bestM[p]]) bestM[p] = i; }
        else { if (bestF[p] < 0 || r > aRank[bestF[p]]) bestF[p] = i; }
      }
      if ((worst[p] < 0 || r < aRank[worst[p]]) && !(aSex[i] === 0 && hasDependants(i))) worst[p] = i;
    }
    const keep = function (w, p, sex, best) {
      return w >= 0 && aAlive[w] && aSp[w] === SPK.wolf && aPack[w] === p && !isYoung(w) && aSex[w] === sex &&
             (best < 0 || aRank[w] >= aRank[best] * 0.6 || aPreg[w] > 0 || (sex === 0 && hasDependants(w)));
    };
    const bestUnrelated = function (p, sex, other) {
      let b = -1;
      for (let i = 0; i <= hiIndex; i++) {
        if (!aAlive[i] || aPack[i] !== p || aSex[i] !== sex || isYoung(i) || !sp[aSp[i]].alphaOnly) continue;
        if (other >= 0 && related(i, other)) continue;
        if (b < 0 || aRank[i] > aRank[b]) b = i;
      }
      return b;
    };
    for (let p = 0; p < PACKS; p++) {
      const wasA = ALPHA[p * 2], wasB = ALPHA[p * 2 + 1];
      packOpen[p] = 0;
      if (PACKN[p] > 0) {
        const m0 = keep(wasA, p, 1, bestM[p]) ? wasA : -1, f0 = keep(wasB, p, 0, bestF[p]) ? wasB : -1;
        let m = -1, f = -1, t;
        if (m0 >= 0 && f0 >= 0 && !related(m0, f0)) { m = m0; f = f0; }
        else if (f0 >= 0 && (t = bestUnrelated(p, 1, f0)) >= 0) { m = t; f = f0; }
        else if (m0 >= 0 && (t = bestUnrelated(p, 0, m0)) >= 0) { m = m0; f = t; }
        else if (m0 < 0 && f0 < 0 && bestM[p] >= 0 && (t = bestUnrelated(p, 0, bestM[p])) >= 0) { m = bestM[p]; f = t; }
        else if (m0 < 0 && f0 < 0 && bestF[p] >= 0 && (t = bestUnrelated(p, 1, bestF[p])) >= 0) { m = t; f = bestF[p]; }
        else { m = m0 >= 0 ? m0 : bestM[p]; f = f0 >= 0 ? f0 : bestF[p]; }
        bestM[p] = m; bestF[p] = f;
        packOpen[p] = (m < 0 || f < 0 || related(m, f)) ? 1 : 0;
      }
      ALPHA[p * 2] = bestM[p]; ALPHA[p * 2 + 1] = bestF[p];
      OMEGA[p] = (PACKN[p] >= 4 && worst[p] >= 0 && worst[p] !== bestM[p] && worst[p] !== bestF[p])
                 ? worst[p] : -1;
      if (wasA >= 0 && bestM[p] >= 0 && wasA !== bestM[p] && aAlive[wasA] && !isYoung(wasA)) {
        pushEvent('A new male now breeds in the ' + packName(p) + '.', aX[bestM[p]], aY[bestM[p]], 'info');
        aStress[wasA] = Math.min(1, aStress[wasA] + 0.5);
      }
      if (wasB >= 0 && bestF[p] >= 0 && wasB !== bestF[p] && aAlive[wasB] && !isYoung(wasB)) {
        aStress[wasB] = Math.min(1, aStress[wasB] + 0.5);
      }
    }
    for (let i = 0; i <= hiIndex; i++) {
      if (!aAlive[i] || !sp[aSp[i]].alphaOnly) continue;
      const p = aPack[i];
      if (p < 0 || p >= PACKS) continue;
      if (isYoung(i)) { if (aAge[i] >= realDays(JUV.wolf.denD)) aRole[i] = 1; continue; }
      aRole[i] = (ALPHA[p * 2] === i || ALPHA[p * 2 + 1] === i) ? 0 : (OMEGA[p] === i ? 2 : 1);
      if (aRole[i] === 2) aStress[i] = Math.min(1, aStress[i] + 0.02);
    }
  }
  function joinPack(i, member) {
    const p = aPack[member];
    if (p < 0 || p >= PACKS) return;
    aPack[i] = p; aRole[i] = 1;
    aHomeX[i] = aHomeX[member]; aHomeY[i] = aHomeY[member];
    packOpen[p] = 0;
    pushEvent('A lone ' + (aSex[i] ? 'male' : 'female') + ' wolf has joined the ' + packName(p) + '.', aX[i], aY[i], 'info');
  }
  function beaverPairs() {
    const s = SPK.beaver; if (s === undefined) return;
    const spec = sp[s], m = monthNow();
    if (m < 3.5 || m > 10.5) return;
    if (m < 7) for (let i = 0; i <= hiIndex; i++) {
      if (!aAlive[i] || aSp[i] !== s || isYoung(i) || aPack[i] < 0 || aAge[i] > YEAR * 3.5 || rngL.next() > 0.02) continue;
      let home = false;
      for (let j = 0; j <= hiIndex && !home; j++)
        if (j !== i && aAlive[j] && aSp[j] === s && aPack[j] === aPack[i] && (aId[j] === aMomId[i] || aId[j] === aDadId[i])) home = true;
      if (!home) continue;
      aPack[i] = -1; aHomeX[i] = -1; aTX[i] = -1;
      if ((aId[i] & 3) === 0) pushEvent('A two year old beaver has left home to find its own pond.', aX[i], aY[i], 'info');
    }
    const lone = [];
    for (let i = 0; i <= hiIndex; i++) {
      if (!aAlive[i] || aSp[i] !== s || isYoung(i)) continue;
      let mate = false;
      if (aPack[i] >= 0) for (let j = 0; j <= hiIndex && !mate; j++)
        if (j !== i && aAlive[j] && aSp[j] === s && aPack[j] === aPack[i] && aSex[j] !== aSex[i] && !isYoung(j) && !related(i, j)) mate = true;
      if (!mate) lone.push(i);
    }
    for (let q = 0; q < lone.length; q++) {
      const i = lone[q];
      if (i < 0 || rngL.next() > 0.05) continue;
      let best = -1, bd = 200 * 200;
      for (const j of lone) {
        if (j < 0 || j === i || aSex[j] === aSex[i] || related(i, j) || (aPack[j] >= 0 && aPack[j] === aPack[i])) continue;
        const dx = aX[j] - aX[i], dy = aY[j] - aY[i], d2 = dx * dx + dy * dy;
        if (d2 < bd) { bd = d2; best = j; }
      }
      if (best < 0) continue;
      const settled = function (k) { return aPack[k] >= 0 && aAge[k] >= spec.mature + YEAR; };
      let host = settled(i) ? i : settled(best) ? best : -1;
      if (host >= 0) {
        const g = host === i ? best : i;
        aPack[g] = aPack[host]; aHomeX[g] = aHomeX[host]; aHomeY[g] = aHomeY[host];
      } else {
        const fam = (packCount[s] = (packCount[s] + 1) % PACKS);
        let mx = (aX[i] + aX[best]) * 0.5, my = (aY[i] + aY[best]) * 0.5;
        const tw = tileAt(mx, my);
        if (terrain[tw] === WATER) { mx = landFromX[tw] + 0.5; my = landFromY[tw] + 0.5; }
        else { const t2 = tileAt(waterFromX[tw] + 0.5, waterFromY[tw] + 0.5); mx = landFromX[t2] + 0.5; my = landFromY[t2] + 0.5; }
        aPack[i] = fam; aPack[best] = fam;
        aHomeX[i] = mx; aHomeY[i] = my; aHomeX[best] = mx; aHomeY[best] = my;
      }
      lone[lone.indexOf(best)] = -1; lone[q] = -1;
      if ((aId[i] & 3) === 0) pushEvent('Two beavers have paired up and will share a pond.', aX[i], aY[i], 'birth');
    }
  }
  function wolfVacancies() {
    const s = SPK.wolf; if (s === undefined) return;
    const spec = sp[s], R = 60, R2 = R * R;
    const maxPacks = Math.max(1, Math.round(spec.cap / 4.5));
    let packsNow = 0, adults = 0, anyOpen = false;
    for (let p = 0; p < PACKS; p++) if (PACKA[p] > 0) { packsNow++; adults += PACKA[p]; if (packOpen[p]) anyOpen = true; }
    const packN = new Int16Array(PACKS);
    let grown = 0;
    for (let i = 0; i <= hiIndex; i++)
      if (aAlive[i] && aSp[i] === s && aAge[i] >= YEAR * 0.5) { grown++; if (aPack[i] >= 0 && aPack[i] < PACKS) packN[aPack[i]]++; }
    for (let i = 0; i <= hiIndex; i++) {
      if (!aAlive[i] || aSp[i] !== s || aPack[i] < 0 || isAlpha(i) || aPreg[i] > 0 || aDisperse[i]) continue;
      if (aAge[i] < YEAR * 0.85 || aAge[i] > YEAR * 3.2) continue;
      const p = aPack[i];
      const n = p < PACKS ? packN[p] : 0;
      if (p < PACKS && (n < 5 || packOpen[p]) && grown < spec.cap) continue;
      const perCall = (n > spec.group || grown > spec.cap ? 1.4 : 0.5) / (YEAR / 300);
      if (rngL.next() >= perCall) continue;
      aPack[i] = -1; aHomeX[i] = -1; aTX[i] = -1; aRole[i] = 0;
      if (packsNow >= maxPacks && !anyOpen) aDisperse[i] = 1;
      if ((aId[i] & 3) === 0) pushEvent('A young wolf has left the ' + packName(p) + (aDisperse[i] ? ' and the valley.' : ' to find a mate.'), aX[i], aY[i], 'info');
    }
    for (let i = 0; i <= hiIndex; i++) {
      if (!aAlive[i] || aSp[i] !== s || aPack[i] >= 0 || isYoung(i) || aDisperse[i]) continue;
      let best = -1, bd = R2;
      for (let j = 0; j <= hiIndex; j++) {
        if (j === i || !aAlive[j] || aSp[j] !== s || isYoung(j) || aSex[j] === aSex[i] || related(i, j)) continue;
        const p = aPack[j];
        if (p >= 0 && !(p < PACKS && packOpen[p] && isAlpha(j))) continue;
        const dx = aX[j] - aX[i], dy = aY[j] - aY[i], d2 = dx * dx + dy * dy;
        if (d2 < bd) { bd = d2; best = j; }
      }
      if (best < 0 || (aPack[best] < 0 && packsNow >= maxPacks)) {
        if (packsNow >= maxPacks && !anyOpen && rngL.next() < 0.6 / (YEAR / 300)) aDisperse[i] = 1;
        continue;
      }
      if (bd < 36) {
        if (aPack[best] >= 0) joinPack(i, best);
        else if (packsNow < maxPacks) {
          packsNow++;
          const np = (packCount[s] = (packCount[s] + 1) % PACKS);
          aPack[i] = np; aPack[best] = np; packOpen[np] = 0;
          const mx = (aX[i] + aX[best]) * 0.5, my = (aY[i] + aY[best]) * 0.5;
          aHomeX[i] = mx; aHomeY[i] = my; aHomeX[best] = mx; aHomeY[best] = my;
          pushEvent('Two lone wolves paired up and started a pack.', aX[i], aY[i], 'birth');
        }
      } else if (aE[i] > spec.maxE * 0.45 && (aState[i] === WANDER || aState[i] === REST) && aIntent[i] !== 7) {
        aState[i] = WANDER; aTX[i] = aX[best]; aTY[i] = aY[best]; aHold[i] = 200; aIntent[i] = 2; aMateT[i] = best;
      }
    }
  }
  function isAlpha(i) {
    const p = aPack[i];
    if (p < 0 || p >= PACKS) return true;
    return ALPHA[p * 2] === i || ALPHA[p * 2 + 1] === i;
  }
  function expelOmega(p) {
    const o = OMEGA[p];
    if (o < 0 || !aAlive[o]) return;
    aPack[o] = -1; aHomeX[o] = -1; aRole[o] = 0;
    aStress[o] = Math.min(1, aStress[o] + 0.6);
    OMEGA[p] = -1;
    pushEvent('A wolf has been driven out of the ' + packName(p) + '.', aX[o], aY[o], 'info');
  }
  const packQuarry = new Int16Array(PACKS).fill(-1);
  const packHold = new Float32Array(PACKS);
  const pregCount = new Int32Array(NSP);
  const eggBank = new Int32Array(NSP);

  const BMAX = 160;
  const bX = new Float32Array(BMAX), bY = new Float32Array(BMAX);
  const bAmt = new Float32Array(BMAX), bAge = new Float32Array(BMAX);
  const bSize = new Float32Array(BMAX);
  let bHead = 0;
  function spill(x, y, amount, mass) {
    if ((mass || 60) < 26) return;
    bX[bHead] = x; bY[bHead] = y; bAmt[bHead] = amount; bAge[bHead] = 0;
    const mScale = Math.min(2.9, Math.pow(Math.max(8, mass || 60) / 60, 1 / 3));
    bSize[bHead] = mScale * Math.pow(Math.max(0, amount), 1.6) * 1.5;
    bHead = (bHead + 1) % BMAX;
  }

  const CMAX = cfg.carrionMax;
  const cX = new Float32Array(CMAX), cY = new Float32Array(CMAX);
  const cSp = new Int8Array(CMAX).fill(-1), cE = new Float32Array(CMAX);
  const cE0 = new Float32Array(CMAX), cAge = new Float32Array(CMAX);
  const cAlive = new Uint8Array(CMAX);
  const cSize = new Float32Array(CMAX).fill(1);
  const cKiller = new Int32Array(CMAX);
  let carcassCount = 0, killerNow = 0;
  const cDead = new Int32Array(CMAX), cCause = new Array(CMAX).fill(''), cBorn = new Float64Array(CMAX);
  let deadNow = 0, causeNow = '';

  let killerIdx = -1;
  function addCarcass(s, x, y, amount, size) {
    let slot = -1, worst = 1e9;
    for (let c = 0; c < CMAX; c++) { if (!cAlive[c]) { slot = c; break; } if (cE[c] < worst) { worst = cE[c]; slot = c; } }
    if (slot < 0) return;
    if (!sp[s].aquatic) {
      const t0 = tileAt(x, y);
      if (terrain[t0] === WATER && landFromX[t0] >= 0) {
        const lx = landFromX[t0] + 0.5, ly = landFromY[t0] + 0.5;
        if ((lx - x) * (lx - x) + (ly - y) * (ly - y) < 16) { x = lx; y = ly; }
      }
    }
    if (!cAlive[slot]) carcassCount++;
    meatFlow[NSP + 1] += amount;
    cAlive[slot] = 1; cSp[slot] = s; cX[slot] = x; cY[slot] = y;
    cE[slot] = amount; cE0[slot] = amount; cAge[slot] = 0; cKiller[slot] = killerNow; cSize[slot] = size || 1;
    cCover[slot] = 0; cDragged[slot] = 0;
    cDead[slot] = deadNow; cCause[slot] = causeNow; cBorn[slot] = tick;
    if (killerIdx >= 0 && aAlive[killerIdx]) {
      aKill[killerIdx] = slot;
      const pk = sp[aSp[killerIdx]].packMax ? aPack[killerIdx] : -1;
      if (pk >= 0 && pk < PACKS) {
        const old = packKill[pk];
        if (!(old >= 0 && old !== slot && cAlive[old] && cKiller[old] !== 0 && cE[old] > amount)) packKill[pk] = slot;
      }
    }
    return slot;
  }

  const NCAUSE = 6;
  const goneBy = new Float64Array(NSP), bornBy = new Float64Array(NSP), cameBy = new Float64Array(NSP), diedBy = new Float64Array(NSP * NCAUSE);
  let spawnWhy = 0;
  function causeCat(c) {
    return c === 'eaten' ? 0 : c === 'starved' || c === 'thirst' ? 1 : c === 'old' ? 3 :
           (c === 'mange' || c === 'winter ticks' || c === 'brainworm' || c === 'tularemia' || c === 'heart failure') ? 2 :
           (c === 'bled to death' || c === 'infected wound' || c === 'injuries' || c === 'locked antlers') ? 4 : 5;
  }
  function spawn(s, x, y, energy, age, pack, mother) {
    if (!free.length) return -1;
    if (spawnWhy === 0) bornBy[s]++; else if (spawnWhy === 1) cameBy[s]++;
    const i = free.pop();
    if (i > hiIndex) hiIndex = i;
    aSp[i] = s; aX[i] = x; aY[i] = y; aPX[i] = x; aPY[i] = y; aHead[i] = rngL.range(0, 6.2831853);
    aE[i] = energy; aAge[i] = age || 0; aState[i] = WANDER; aTarget[i] = -1;
    aTX[i] = -1; aCool[i] = 0; aBreedCool[i] = 0; aShooed[i] = -1; aShooT[i] = 0; aDigest[i] = 0; aStam[i] = 1; aSpeed[i] = 0; aFlip[i] = 0; aVX[i] = 0; aVM[i] = 0; aWait[i] = -1; aMeat[i] = 0; aCacheK[i] = -1; aGut[i] = sp[s].gutCap * rngL.range(0.2, 0.7); aMigT[i] = 0; aMigWas[i] = -1; aLastDo[i] = -1; aDoT[i] = 0; aDesX[i] = 0; aDesY[i] = 0; aFlipT[i] = 0; aWaryT[i] = 0; aFleeSide[i] = 0; aIntent[i] = 0; aMateT[i] = -1; aUpk[i] = 0; aSink[i] = 0; aStage[i] = 0; aFightT[i] = 0; aLostTo[i] = -1; aLostT[i] = 0;
    aMange[i] = 0; aTicks[i] = 0; aWorm[i] = 0; aTula[i] = 0; aImmune[i] = 0; aWormDose[i] = 0;
    aBayT[i] = 0; aQuitId[i] = -1; aQuitT[i] = 0; aGaveAt[i] = -1e9; aNest[i] = -1; aEggT[i] = 0; aDisperse[i] = 0; aTrip[i] = 0; aAway[i] = 0; aTripT[i] = 0; aForay[i] = 0; aCrop[i] = 0; aImplanted[i] = 0; aShove[i] = 0; aLocked[i] = 0; aSurf[i] = 0; aPassT[i] = 0; aTreed[i] = 0; aClimb[i] = -1; aKill[i] = -1; aLastFp[i] = -1; aFollowFp[i] = -1; aVisC.fill(-1, i * NVIS, i * NVIS + NVIS); aVisK[i] = 0; aAgeRate[i] = Math.exp(gauss() * 0.08); aWear[i] = (age || 0) * aAgeRate[i]; aDenX[i] = -1; aMig[i] = 0; aMigPh[i] = 0; aYardX[i] = -1;
    aPhase[i] = rngL.range(0, 10); aMemX[i] = x; aMemY[i] = y;
    aAlive[i] = 1; aDying[i] = 0; aMark[i] = 0; aThirst[i] = rngL.range(0, 0.3);
    aPack[i] = pack === undefined ? -1 : pack;
    aMother[i] = mother === undefined ? -1 : mother;
    aMomId[i] = (mother !== undefined && mother >= 0) ? aId[mother] : -1;
    aDadId[i] = (mother !== undefined && mother >= 0 && aSireId[mother] > 0) ? aSireId[mother] : -1;
    aPreg[i] = 0; aPregN[i] = 0; aCarc[i] = -1; aHuntT[i] = 0; aPose[i] = 0;
    aKills[i] = 0; aTries[i] = 0; aMeals[i] = 0; aKids[i] = 0; aDist[i] = 0;
    aLoad[i] = -1; aLoadE[i] = 0; aHold[i] = 0;
    aWall[i] = 0; aWallT[i] = 0; aHitT[i] = 0; aSeek[i] = -99; aJam[i] = 0; aNoFood[i] = 0; aTree[i] = -1; aDam[i] = -1; aStillT[i] = 0; aStillX[i] = x; aStillY[i] = y;
    if (mother !== undefined && mother >= 0 && aWatX[mother] >= 0) {
      aWatX[i] = aWatX[mother]; aWatY[i] = aWatY[mother];
    } else { aWatX[i] = -1; }
    if (tick === 0 && (sp[s].key === 'moose' || sp[s].key === 'deer')) { sexAlt[s] = (sexAlt[s] + 1) % 5; aSex[i] = (sexAlt[s] === 1 || sexAlt[s] === 3) ? 1 : 0; }
    else aSex[i] = tick === 0 ? (sexAlt[s] ^= 1) : (rngL.next() < 0.5 ? 1 : 0);
    aStress[i] = 0; aDefend[i] = -1; aDefT[i] = 0; aHurt[i] = 0; aHurtKind[i] = 0;
    for (let q = 0; q < INJ; q++) aInj[i * INJ + q] = 0;
    aInjSide[i] = 0; aOpen[i] = 0; aBleed[i] = 0; aBlood[i] = 1; aInfect[i] = 0; aGeno[i] = 0; aSireGeno[i] = 0;
    aRank[i] = 0; aRole[i] = 0; aSire[i] = -1;
    for (let g = 0; g < GENES.length; g++) GENES[g][i] = rollGene();
    aId[i] = nextId++;
    aSireId[i] = 0;
    recordBirth(i, 0, 0);
    if (sp[s].terr > 0 || sp[s].range > 0) { aHomeX[i] = x; aHomeY[i] = y; } else { aHomeX[i] = -1; }
    aGeno[i] = randomGeno(s); expressGeno(i); regGeno[aId[i]] = aGeno[i];
    randomHap(i); expressTraits(i); aF[i] = 0; regF[aId[i]] = 0; aSireKnown[i] = 0; aSireChr[i] = null; aPregLow[i] = 1;
    if (age > 0 || mother === undefined || mother < 0) founderChr(i); else aChr[i] = null;
    if (sp[s].migrate && (age > 0 || mother === undefined || mother < 0)) setupMigrant(i, sp[s]);
    for (let c = 0; c < NCOND; c++) aCond[i * NCOND + c] = 0;
    if (age > 0 || mother === undefined || mother < 0) { expressCond(i, 0); regCond[aId[i]] = condMask(i); }
    pop[s]++; liveCount++;
    return i;
  }

  function seekWater(i, spec) {
    const n = neighbours(aX[i], aY[i], spec.vision, scratch2);
    let bx = -1, bd = 1e9;
    for (let k = 0; k < n; k++) {
      const j = scratch2[k];
      if (j === i || !aAlive[j] || aSp[j] !== aSp[i] || aWatX[j] < 0) continue;
      const dx = aX[j] - aX[i], dy = aY[j] - aY[i], d2 = dx * dx + dy * dy;
      if (d2 < bd) { bd = d2; bx = j; }
    }
    if (bx >= 0) {
      if (bd < 9) { aWatX[i] = aWatX[bx]; aWatY[i] = aWatY[bx]; return; }
      aTX[i] = aX[bx]; aTY[i] = aY[bx];
      return;
    }
    const look = spec.vision * 1.2;
    for (let k = 0; k < 10; k++) {
      const a = (k / 10) * 6.2831853 + aHead[i];
      const tx = aX[i] + Math.cos(a) * look, ty = aY[i] + Math.sin(a) * look;
      if (tx < 1 || ty < 1 || tx > W - 1 || ty > H - 1) continue;
      const t = terrain[tileAt(tx, ty)];
      if (t === MARSH || t === WATER) { aTX[i] = tx; aTY[i] = ty; return; }
    }
    if (aSeek[i] < -90) aSeek[i] = rngL.range(0, 6.2831853);
    aSeek[i] += rngL.range(-0.35, 0.35);
    let tx = aX[i] + Math.cos(aSeek[i]) * 30, ty = aY[i] + Math.sin(aSeek[i]) * 30;
    if (tx < 10 || tx > W - 10 || ty < 10 || ty > H - 10) {
      aSeek[i] = Math.atan2(H * 0.5 - aY[i], W * 0.5 - aX[i]) + rngL.range(-0.7, 0.7);
      tx = aX[i] + Math.cos(aSeek[i]) * 30; ty = aY[i] + Math.sin(aSeek[i]) * 30;
    }
    aTX[i] = Math.max(6, Math.min(W - 6, tx));
    aTY[i] = Math.max(6, Math.min(H - 6, ty));
  }

  function noteWater(i, spec) {
    if (spec.thirst <= 0) return;
    const ti = tileAt(aX[i], aY[i]);
    const d = waterDist[ti];
    if (d > 60) return;
    const reach = spec.vision * 0.85 + spec.scentRange * 0.30 * (aThirst[i] > 1.0 ? 3.4 : 1);
    if (d > reach) return;
    const wx = waterFromX[ti] + 0.5, wy = waterFromY[ti] + 0.5;
    if (aWatX[i] >= 0) {
      const ox = aWatX[i] - aX[i], oy = aWatY[i] - aY[i];
      const nx = wx - aX[i], ny = wy - aY[i];
      if (ox * ox + oy * oy <= nx * nx + ny * ny) return;
    }
    aWatX[i] = Math.max(3, Math.min(W - 4, wx)); aWatY[i] = Math.max(3, Math.min(H - 4, wy));
  }

  const hitStats = new Float64Array(600);
  function strikeAt(i, j, force) {
    if (!aAlive[j] || force <= 0) return;
    aStrikeT[i] = 1;
    const hitter = sp[aSp[i]], victim = sp[aSp[j]];
    if (victim.prey.length && !hitter.prey.length && rngL.next() < (aStam[j] > 0.1 ? 0.7 : 0.4)) return;
    const ratio = massOf(i) / Math.max(1, massOf(j));
    const power = force * Math.min(2.4, ratio) * (0.55 + 0.45 * (aE[i] / hitter.maxE));
    aE[j] -= victim.idle * victim.costK * cfg.ticksPerDay * 0.05 * Math.min(1.2, power);
    if (victim.prey.length && !hitter.prey.length && aE[j] < victim.maxE * 0.03) aE[j] = victim.maxE * 0.03;
    if (victim.prey.length && power > 0.25) {
      aQuitId[j] = aId[i]; aQuitT[j] = Math.round(cfg.ticksPerDay * 0.5);
      for (let q = 0; q <= hiIndex; q++) if (aAlive[q] && aMother[q] === i && isYoung(q)) { aQuitId[j] = aId[q]; break; }
      if (aState[j] === HUNT) { aState[j] = WANDER; aTarget[j] = -1; aHold[j] = 120; }
    }
    aStress[j] = Math.min(1, aStress[j] + 0.4);
    aHitT[j] = Math.max(aHitT[j], Math.min(1, 0.45 + power * 0.55));
    markFear(aX[j], aY[j], 0.5);
    if (power > 0.12) {
      const u = rngL.next();
      const sevNow = Math.min(1, power) * (0.15 + 0.85 * u * u * u * u);
      hitStats[aSp[i] * 16 + aSp[j]] += 1; if (sevNow >= 0.55) hitStats[256 + aSp[i] * 16 + aSp[j]] += 1;
      hitStats[512 + aState[i]] += aSp[j] === SPK.wolf ? 1 : 0;
      const part = injureByPlan(j, hitPlanFor(i), sevNow, i);
      if (lastMech !== BLUNT) spill(aX[j], aY[j], Math.min(1, power * 0.9) * (lastMech === PUNCTURE ? 0.5 : 1), massOf(j));
      if (part === I_LEG && aInj[j * INJ + I_LEG] >= 0.55) woundAnimal(j, 2, Math.min(1, 0.55 + power * 0.3));
      else woundAnimal(j, 1, Math.min(0.8, 0.06 + sevNow * 0.75));
    }
    if (aE[j] <= 0) { killerNow = aId[i]; deadNow = aId[j]; causeNow = 'killed'; addCarcass(aSp[j], aX[j], aY[j], meatOf(j) * (1 + BONES), sizeOf(j)); killerNow = 0; deadNow = 0; causeNow = ''; kill(j, 'eaten'); return; }
    if (aState[i] === DEFEND && aState[j] === HUNT && aAlive[j]) {
      const hungerJ = aE[j] / sp[aSp[j]].maxE;
      const pQuit = Math.min(0.9, 0.42 * (1.65 - gBold[j]) * (0.6 + hungerJ * 0.8) *
                    Math.min(1.5, Math.sqrt(massOf(i) / Math.max(1, massOf(j)))));
      if (rngL.next() < pQuit) {
        quitHunt(j, aTarget[j] >= 0 ? aTarget[j] : i);
        pushEvent(cap1(an(hitter.name.toLowerCase())) + ' has driven off ' + an(victim.name.toLowerCase()) + '.', aX[i], aY[i], 'info');
      }
    }
  }
  function woundAnimal(j, kind, sev) {
    sev = Math.min(0.85, sev);
    if (sev <= aHurt[j] && kind <= aHurtKind[j]) return;
    aHurt[j] = Math.max(aHurt[j], sev);
    aHurtKind[j] = Math.max(aHurtKind[j], kind);
  }
  function cap1(t) { return t.charAt(0).toUpperCase() + t.slice(1); }

  const HIT_PLAN = {
    pack:  [[I_HAUNCH, 0.34], [I_LEG, 0.14], [I_BODY, 0.22], [I_NECK, 0.26], [I_SPINE, 0.04]],
    throat:[[I_NECK, 0.62], [I_BODY, 0.2], [I_LEG, 0.08], [I_SPINE, 0.1]],
    bear:  [[I_BODY, 0.34], [I_SPINE, 0.2], [I_NECK, 0.24], [I_LEG, 0.14], [I_JAW, 0.08]],
    talon: [[I_BODY, 0.5], [I_NECK, 0.2], [I_EYE, 0.15], [I_JAW, 0.15]],
    hoof:  [[I_JAW, 0.3], [I_BODY, 0.36], [I_LEG, 0.16], [I_SPINE, 0.08], [I_EYE, 0.04], [I_NECK, 0.06]],
    antler:[[I_NECK, 0.24], [I_BODY, 0.32], [I_EYE, 0.09], [I_LEG, 0.15], [I_JAW, 0.1], [I_SPINE, 0.04], [I_HAUNCH, 0.06]]
  };
  function hitPlanFor(i) {
    const k = sp[aSp[i]].key;
    if (aState[i] === EVICT || aState[i] === DEFEND) return (k === 'deer' || k === 'moose') ? (aState[i] === EVICT ? HIT_PLAN.antler : HIT_PLAN.hoof) :
      k === 'bear' ? HIT_PLAN.bear : HIT_PLAN.throat;
    if (k === 'wolf') return HIT_PLAN.pack;
    if (k === 'bear') return HIT_PLAN.bear;
    if (k === 'eagle' || k === 'raven') return HIT_PLAN.talon;
    if (k === 'deer' || k === 'moose') return HIT_PLAN.hoof;
    return HIT_PLAN.throat;
  }
  const INJ_WORDS = ['leg', 'hindquarters', 'neck', 'ribs', 'back', 'jaw', 'eye'];
  const BLUNT = 0, PUNCTURE = 1, TEAR = 2;
  function injure(j, part, sev, fromI, mech) {
    if (mech === undefined) mech = TEAR;
    if (!aAlive[j] || sev <= 0.02) return part;
    const spec = sp[aSp[j]];
    if (spec.aquatic || spec.key === 'grasshopper') { aHurt[j] = Math.min(1, aHurt[j] + sev * 0.5); return part; }
    if (part === I_SPINE && aCond[j * NCOND + C_SPINE] > 0) sev = Math.min(1, sev * (1 + 0.8 * aCond[j * NCOND + C_SPINE]));
    if (spec.tough) sev *= spec.tough;
    const o = j * INJ + part, was = aInj[o];
    aInj[o] = Math.min(1, Math.max(aInj[o], sev) + Math.min(aInj[o], sev) * 0.35);
    if (part === I_LEG || part === I_HAUNCH) aInjSide[j] = (rngL.next() < 0.5 ? 1 : 0) | (part === I_HAUNCH || rngL.next() < 0.6 ? 2 : 0);
    if (mech !== BLUNT && sev > 0.08) aOpen[j] |= 1 << part;
    if (mech !== BLUNT && (part === I_NECK || part === I_HAUNCH || part === I_BODY)) {
      let b = sev * 0.42 * (mech === PUNCTURE ? 0.6 : 1);
      if (part === I_NECK && sev > 0.45 && rngL.next() < 0.35 + sev * 0.3) b = 0.75 + sev * 0.25;
      if (part === I_HAUNCH && sev > 0.7 && rngL.next() < 0.25) b = 0.7;
      aBleed[j] = Math.min(1, Math.max(aBleed[j], b) + 0.1 * Math.min(aBleed[j], b));
      if (rngL.next() < sev * 0.25) aInfect[j] = Math.max(aInfect[j], 0.02);
    }
    const nm = cap1(an(spec.name.toLowerCase()));
    if (spec.bodyE < 300) return part;
    if (part === I_SPINE && aInj[o] >= 0.6 && was < 0.6) pushEvent(nm + '\u2019s back is broken. Its hind legs are paralysed.', aX[j], aY[j], 'kill');
    else if (part === I_LEG && aInj[o] >= 0.55 && was < 0.55) pushEvent(nm + ' has a broken leg.', aX[j], aY[j], 'kill');
    else if (part === I_JAW && aInj[o] >= 0.55 && was < 0.55) pushEvent(nm + '\u2019s jaw is broken.', aX[j], aY[j], 'kill');
    else if (aBleed[j] >= 0.7 && part === I_NECK) pushEvent(nm + ' is bleeding from an artery in its neck.', aX[j], aY[j], 'kill');
    return part;
  }
  function injureByPlan(j, plan, sev, fromI) {
    let r = rngL.next(), part = plan[0][0];
    for (let k = 0; k < plan.length; k++) { r -= plan[k][1]; if (r <= 0) { part = plan[k][0]; break; } }
    const mech = plan === HIT_PLAN.hoof ? BLUNT : plan === HIT_PLAN.antler ? PUNCTURE
               : plan === HIT_PLAN.bear ? (rngL.next() < 0.45 ? BLUNT : TEAR) : TEAR;
    lastMech = mech;
    return injure(j, part, sev, fromI, mech);
  }
  let lastMech = TEAR;
  function inj(i, part) { return aInj[i * INJ + part]; }
  function paralysed(i) { return aInj[i * INJ + I_SPINE] >= 0.6; }
  function injSlow(i) {
    const sp0 = aCond[i * NCOND + C_SPINE];
    if (sp0 > 0.4) return injSlow0(i) * (1 - 0.35 * (sp0 - 0.4) / 0.6);
    return injSlow0(i);
  }
  function injSlow0(i) {
    const b = i * INJ;
    if (!(aInj[b] + aInj[b + 1] + aInj[b + 2] + aInj[b + 3] + aInj[b + 4] + aInj[b + 5]) && aBlood[i] > 0.97) return 1;
    let f = (1 - 0.66 * aInj[b + I_LEG]) * (1 - 0.5 * aInj[b + I_HAUNCH]) * (1 - 0.14 * aInj[b + I_NECK]) * (1 - 0.22 * aInj[b + I_BODY]);
    f *= aInj[b + I_SPINE] >= 0.6 ? 0.1 : 1 - 0.45 * aInj[b + I_SPINE];
    f *= 0.35 + 0.65 * Math.min(1, aBlood[i] / 0.9);
    return f;
  }
  function eatF(i) {
    const b = i * INJ;
    return Math.max(0.15, (1 - 0.75 * aInj[b + I_JAW]) * (1 - 0.35 * aInj[b + I_NECK])) * (1 - 0.55 * aCond[i * NCOND + C_PALATE]);
  }
  function injuryTick(i, spec) {
    const b = i * INJ, resting = aState[i] === REST;
    if (aBleed[i] > 0) {
      const art = aBleed[i] > 0.6;
      aBlood[i] -= art ? aBleed[i] * aBleed[i] * 0.016 : aBleed[i] * 0.0012;
      aBleed[i] *= art ? (resting ? 0.985 : 0.992) : (resting ? 0.96 : 0.975);
      if (art && rngL.next() < 0.004) aBleed[i] = 0.5;
      if (aBleed[i] < 0.01) aBleed[i] = 0;
      if (rngL.next() < aBleed[i] * (art ? 0.6 : 0.12)) spill(aX[i], aY[i], Math.min(0.9, 0.1 + aBleed[i]), massOf(i));
    }
    if (aBlood[i] < 1) aBlood[i] = Math.min(1, aBlood[i] + 0.000018);
    if (aBlood[i] < 0.38) { kill(i, 'bled to death'); return false; }
    if (aInfect[i] > 0) {
      const open = aInj[b + I_NECK] + aInj[b + I_HAUNCH] + aInj[b + I_BODY];
      const fit = aE[i] / spec.maxE;
      aInfect[i] += open > 0.25 ? 0.00005 * (1.3 - fit) * (1 + 0.4 * loadExcess(i)) - (fit > 0.55 ? 0.000028 : 0) : -0.0001;
      if (aInfect[i] <= 0) aInfect[i] = 0;
      aE[i] -= spec.maxE * 0.00004 * aInfect[i];
      if (aInfect[i] >= 1) { kill(i, 'infected wound'); return false; }
    }
    for (let q = 0; q < INJ; q++) {
      const v = aInj[b + q]; if (v <= 0) continue;
      let h;
      if (q === I_LEG) h = v >= 0.55 ? 0.0000042 : 0.000045;
      else if (q === I_SPINE) h = v >= 0.6 ? 0 : 0.00003;
      else if (q === I_EYE) h = v >= 0.5 ? 0 : 0.00004;
      else if (q === I_JAW) h = v >= 0.55 ? 0.0000035 : 0.00004;
      else h = 0.000032;
      if (resting) h *= 1.6;
      const floor = (q === I_LEG && aCond[i * NCOND + C_LIMB] > 0) ? 0.15 + 0.4 * aCond[i * NCOND + C_LIMB] : 0;
      aInj[b + q] = Math.max(floor, v - h);
    }
    let worst = 0;
    for (let q = 0; q < INJ; q++) if (q !== I_EYE) worst = Math.max(worst, aInj[b + q] * (q === I_SPINE && aInj[b + q] >= 0.6 ? 1 : 0.8));
    if (worst > aHurt[i]) aHurt[i] = worst;
    if (aInj[b + I_LEG] >= 0.55 || paralysed(i)) aHurtKind[i] = 2; else if (worst > 0.05 && !aHurtKind[i]) aHurtKind[i] = 1;
    return true;
  }

  const G_BLIND = 0, G_LIMB = 1, G_LEUC = 2, G_BLACK = 3, G_HEART = 4, G_SPINE = 5, G_PALATE = 6;
  const NLOCI = 7;
  const GENE_INFO = [
    { name: 'congenital blindness', freq: 0, dom: false, poly: true },
    { name: 'malformed leg', freq: 0, dom: false, poly: true },
    { name: 'leucism (pale coat)', freq: 0.06, dom: false },
    { name: 'black coat', freq: 0.18, dom: true, only: 'wolf' },
    { name: 'weak heart', freq: 0, dom: false, poly: true },
    { name: 'malformed vertebrae', freq: 0, dom: false, poly: true },
    { name: 'cleft palate', freq: 0, dom: false, poly: true }
  ];
  function genoCopiesOf(v, g) { return ((v >> (2 * g)) & 1) + ((v >> (2 * g + 1)) & 1); }
  function genoCopies(i, g) { return ((aGeno[i] >> (2 * g)) & 1) + ((aGeno[i] >> (2 * g + 1)) & 1); }
  function genoHas(i, g) { const c = genoCopies(i, g); return GENE_INFO[g].dom ? c >= 1 : c === 2; }
  function randomGeno(s) {
    let v = 0;
    for (let g = 0; g < NLOCI; g++) {
      const G = GENE_INFO[g];
      if (G.only && sp[s].key !== G.only) continue;
      if (rngL.next() < G.freq) v |= 1 << (2 * g);
      if (rngL.next() < G.freq) v |= 1 << (2 * g + 1);
    }
    return v;
  }
  function inheritGeno(mum, sire, s) {
    let v = 0;
    for (let g = 0; g < NLOCI; g++) {
      if ((GENE_INFO[g].only && sp[s].key !== GENE_INFO[g].only) || GENE_INFO[g].poly) continue;
      const a = (mum >> (2 * g + (rngL.next() < 0.5 ? 1 : 0))) & 1;
      const b = sire >= 0 ? (sire >> (2 * g + (rngL.next() < 0.5 ? 1 : 0))) & 1 : (rngL.next() < GENE_INFO[g].freq ? 1 : 0);
      v |= (a | (rngL.next() < 0.0008 ? 1 : 0)) << (2 * g);
      v |= (b | (rngL.next() < 0.0008 ? 1 : 0)) << (2 * g + 1);
    }
    return v;
  }
  function expressGeno(i) { }

  const NCOND = 5, CLOC = 6, C_BLIND = 0, C_LIMB = 1, C_HEART = 2, C_SPINE = 3, C_PALATE = 4;
  const VIG0 = 30, NVIG = 16, NEU0 = 46, NNEU = 18, TLOC0 = 64, LPT = 12, NLOC = TLOC0 + 6 * LPT;
  const COND_INFO = [
    { name: 'blindness', prev: 0.008 }, { name: 'malformed leg', prev: 0.01 },
    { name: 'heart defect', prev: 0.008 }, { name: 'malformed vertebrae', prev: 0.012 },
    { name: 'cleft palate', prev: 0.005 }];
  const C_EFF = [3, 2.4, 2, 1.6, 1.2, 1], C_DOM = 0.05, C_P = 0.08, C_NOISE = 0.8, C_ENV = 1.6;
  const V_P = 0.05, V_K = 3.2, MU = 0.0005, MU_BACK = 0.00005;
  const V_L0 = NVIG * V_P * V_P;
  const C_T = new Float32Array(NCOND);
  {
    let q = 12345;
    const r = () => (q = (q * 16807) % 2147483647) / 2147483647;
    const gs = () => { let u = 0; while (!u) u = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(6.2831853 * r()); };
    const N = 30000, v = new Float32Array(N);
    for (let k = 0; k < N; k++) {
      let g = 0;
      for (let l = 0; l < CLOC; l++) { const c = (r() < C_P) + (r() < C_P); g += C_EFF[l] * (c === 2 ? 1 : c === 1 ? C_DOM : 0); }
      v[k] = g + gs() * C_NOISE;
    }
    v.sort();
    for (let c = 0; c < NCOND; c++) C_T[c] = v[Math.floor(N * (1 - COND_INFO[c].prev))];
  }
  function gauss() { let u = 0; while (!u) u = rngL.next(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(6.2831853 * rngL.next()); }
  function hapBit(i, h, l) { return (aHap[i * HS + h * HW + (l >> 5)] >>> (l & 31)) & 1; }
  function locusCopies(i, l) { return hapBit(i, 0, l) + hapBit(i, 1, l); }
  function freqOf(l) { return l < VIG0 ? C_P : l < NEU0 ? V_P : 0.5; }
  function randomHap(i) {
    const b = i * HS; aHap.fill(0, b, b + HS);
    for (let l = 0; l < NLOC; l++) {
      const p = freqOf(l), w = l >> 5, m = 1 << (l & 31);
      if (rngL.next() < p) aHap[b + w] |= m;
      if (rngL.next() < p) aHap[b + HW + w] |= m;
    }
  }
  const NCHR = 4, CHR_LEN = 1.2;
  const LOC_CHR = new Uint8Array(NLOC), LOC_POS = new Float32Array(NLOC);
  {
    let q = 777;
    const r = () => (q = (q * 16807) % 2147483647) / 2147483647;
    for (let l = 0; l < NLOC; l++) { LOC_CHR[l] = (l * 5 + (l >> 3)) % NCHR; LOC_POS[l] = 0.03 + r() * 0.94; }
  }
  const aChr = new Array(MAX).fill(null), aSireChr = new Array(MAX).fill(null);
  let founderNext = 1;
  const founderAnimal = [];
  function founderChr(i) {
    const S = [];
    for (let h = 0; h < 2; h++) { const lab = founderNext++; founderAnimal[lab] = aId[i]; for (let c = 0; c < NCHR; c++) S.push(Float32Array.of(0, lab)); }
    aChr[i] = { s: S, g: [null, null, null, null, null, null, null, null] };
  }
  function poisson(m) { const L = Math.exp(-m); let k = 0, p = 1; do { k++; p *= rngL.next(); } while (p > L); return k - 1; }
  function meiosis(P, c) {
    const n = poisson(CHR_LEN), xs = [];
    for (let k = 0; k < n; k++) xs.push(rngL.next());
    xs.sort(function (a, b) { return a - b; });
    const s0 = rngL.next() < 0.5 ? 0 : 1;
    const out = [];
    let strand = s0, a = 0;
    for (let q = 0; q <= xs.length; q++) {
      const b = q < xs.length ? xs[q] : 1;
      const src = P.s[strand * NCHR + c];
      for (let k = 0; k < src.length; k += 2) {
        const st = src[k], en = k + 2 < src.length ? src[k + 2] : 1;
        const lo = Math.max(st, a), hi = Math.min(en, b);
        if (hi <= lo) continue;
        if (out.length && out[out.length - 1] === src[k + 1]) continue;
        out.push(lo, src[k + 1]);
      }
      a = b; strand ^= 1;
    }
    if (out.length > 80) {
      const keep = [];
      for (let k = 0; k < out.length; k += 2) {
        const en = k + 2 < out.length ? out[k + 2] : 1;
        if (en - out[k] < 0.004 && keep.length) continue;
        if (keep.length && keep[keep.length - 1] === out[k + 1]) continue;
        keep.push(out[k], out[k + 1]);
      }
      out.length = 0; out.push.apply(out, keep);
    }
    return { seg: Float32Array.from(out), gp: Float32Array.from([s0].concat(xs)) };
  }
  function strandAt(gp, x) { let s0 = gp[0]; for (let k = 1; k < gp.length; k++) if (gp[k] <= x) s0 ^= 1; return s0; }
  function mutate(a, l) {
    if (l < NEU0) { if (!a && rngL.next() < MU) a = 1; else if (a && rngL.next() < MU_BACK) a = 0; }
    else if (rngL.next() < (l >= TLOC0 ? MU_T : MU_BACK)) a ^= 1;
    return a;
  }
  const T_H2 = [0.3, 0.3, 0.3, 0.45, 0.25, 0.55], T_SD = [0.07, 0.07, 0.07, 0.07, 0.07, 0.09];
  const MU_T = 0.0004;
  const T_EFF = [];
  const T_VE = new Float32Array(6);
  {
    let q = 4242;
    const r = () => (q = (q * 16807) % 2147483647) / 2147483647;
    for (let g = 0; g < 6; g++) {
      const raw = [];
      for (let k = 0; k < LPT; k++) raw.push(-Math.log(1 - r() * 0.999) * (r() < 0.5 ? 1 : 1));
      T_EFF.push(raw.map(function (a, k) { return [TLOC0 + g * LPT + k, a]; }));
    }
    for (let k = 0; k < 3; k++) T_EFF[0].push([TLOC0 + 3 * LPT + k, -0.6 * T_EFF[3][k][1]]);
    for (let g = 0; g < 6; g++) {
      let v = 0; for (const e of T_EFF[g]) v += 0.5 * e[1] * e[1];
      const VA = T_H2[g] * T_SD[g] * T_SD[g], k = Math.sqrt(VA / v);
      if (g === 0) { for (const e of T_EFF[g]) if (e[0] < TLOC0 + LPT) e[1] *= k; }
      else for (const e of T_EFF[g]) e[1] *= k;
      T_VE[g] = (1 - T_H2[g]) * T_SD[g] * T_SD[g];
    }
    for (let k = 0; k < 3; k++) T_EFF[0][LPT + k][1] = -0.6 * T_EFF[3][k][1];
    { let v = 0; for (const e of T_EFF[0]) v += 0.5 * e[1] * e[1]; const k = Math.sqrt(T_H2[0] * T_SD[0] * T_SD[0] / v);
      for (let j = 0; j < LPT; j++) T_EFF[0][j][1] *= k; }
  }
  const aBV = new Float32Array(MAX * 6);
  function expressTraits(i) {
    for (let g = 0; g < 6; g++) {
      let G = 0;
      for (const e of T_EFF[g]) G += e[1] * (hapBit(i, 0, e[0]) + hapBit(i, 1, e[0]) - 1);
      aBV[i * 6 + g] = G;
      GENES[g][i] = Math.max(0.6, Math.min(1.45, 1 + G + gauss() * Math.sqrt(T_VE[g])));
    }
    const gv = regG[aId[i]];
    if (gv) for (let g = 0; g < 6; g++) gv[g] = GENES[g][i];
  }
  function heritability(s2, years) {
    const out = [];
    const from = tick - (years || 4) * YEAR;
    for (let g = 0; g < 6; g++) out.push({ n: 0, sx: 0, sy: 0, sxx: 0, sxy: 0 });
    for (let id = Math.max(1, nextId - 400000); id < nextId; id++) {
      if (regSp[id] !== s2 || !(regBorn[id] >= from)) continue;
      const m = regMum[id], d = regDad[id];
      if (!(m > 0 && d > 0) || !regG[m] || !regG[d] || !regG[id]) continue;
      for (let g = 0; g < 6; g++) {
        const x = (regG[m][g] + regG[d][g]) / 2, y = regG[id][g], o = out[g];
        o.n++; o.sx += x; o.sy += y; o.sxx += x * x; o.sxy += x * y;
      }
    }
    return out.map(function (o) {
      if (o.n < 20) return { n: o.n, h2: null };
      const vx = o.sxx / o.n - (o.sx / o.n) ** 2, cxy = o.sxy / o.n - (o.sx / o.n) * (o.sy / o.n);
      return { n: o.n, h2: vx > 0 ? cxy / vx : null };
    });
  }
  function inheritHap(child, mum) {
    const b = child * HS; aHap.fill(0, b, b + HS);
    const sireKnown = aSireKnown[mum] && aSireChr[mum];
    if (!aChr[mum]) founderChr(mum);
    const S = new Array(2 * NCHR), G = new Array(2 * NCHR);
    let outLab = 0;
    if (!sireKnown) { outLab = founderNext++; founderAnimal[outLab] = 0; }
    for (let c = 0; c < NCHR; c++) {
      const m = meiosis(aChr[mum], c);
      S[c] = m.seg; G[c] = m.gp;
      let p = null;
      if (sireKnown) { p = meiosis(aSireChr[mum], c); S[NCHR + c] = p.seg; G[NCHR + c] = p.gp; }
      else { S[NCHR + c] = Float32Array.of(0, outLab); G[NCHR + c] = null; }
      for (let l = 0; l < NLOC; l++) {
        if (LOC_CHR[l] !== c) continue;
        const w = l >> 5, bit = 1 << (l & 31), x = LOC_POS[l];
        const sm = strandAt(m.gp, x);
        if (mutate((aHap[mum * HS + sm * HW + w] >>> (l & 31)) & 1, l)) aHap[b + w] |= bit;
        const fromSire = sireKnown ? mutate((aSireHap[mum * HS + strandAt(p.gp, x) * HW + w] >>> (l & 31)) & 1, l)
                                   : (rngL.next() < freqOf(l) ? 1 : 0);
        if (fromSire) aHap[b + HW + w] |= bit;
      }
    }
    aChr[child] = { s: S, g: G };
  }
  function expressCond(i, stress) {
    const ci = i * NCOND;
    aEnvL[i] = stress;
    for (let c = 0; c < NCOND; c++) {
      let g = 0;
      for (let l = 0; l < CLOC; l++) { const n = locusCopies(i, c * CLOC + l); g += C_EFF[l] * (n === 2 ? 1 : n === 1 ? C_DOM : 0); }
      const L = g + C_ENV * stress + gauss() * C_NOISE;
      aLiab[ci + c] = g;
      aCond[ci + c] = L > C_T[c] ? Math.min(1, 0.25 + (L - C_T[c]) / 2.4) : 0;
    }
    if (sp[aSp[i]].aquatic) aCond[ci + C_LIMB] = 0;
    let load = 0;
    for (let l = VIG0; l < VIG0 + NVIG; l++) if (locusCopies(i, l) === 2) load++;
    aGLoad[i] = load;
    let hom = 0;
    for (let l = NEU0; l < NEU0 + NNEU; l++) { const n = locusCopies(i, l); if (n !== 1) hom++; }
    aHomN[i] = hom / NNEU;
    if (aCond[ci + C_LIMB] > 0) { aInj[i * INJ + I_LEG] = Math.max(aInj[i * INJ + I_LEG], 0.15 + 0.4 * aCond[ci + C_LIMB]); aInjSide[i] = 2 | (aId[i] & 1); }
  }
  function cond(i, c) { return aCond[i * NCOND + c]; }
  function condMask(i) { let m = 0; for (let c = 0; c < NCOND; c++) if (aCond[i * NCOND + c] > 0) m |= 1 << c; return m; }
  function loadExcess(i) { return aGLoad[i]; }
  const regF = [], regCond = [];
  function kinship(a, b, memo, depth) {
    if (!a || !b || depth > 14) return 0;
    if (a === b) return 0.5 * (1 + (regF[a] || 0));
    const y = a > b ? a : b, o = a > b ? b : a;
    const key = o * 4194304 + y;
    let v = memo.get(key);
    if (v !== undefined) return v;
    v = 0.5 * (kinship(o, regMum[y] || 0, memo, depth + 1) + kinship(o, regDad[y] || 0, memo, depth + 1));
    memo.set(key, v);
    return v;
  }
  function geneStats(s2) {
    const juvAge = Math.min(YEAR, sp[s2].mature || YEAR);
    const cls = [{ n: 0, surv: 0, cond: 0, F: 0 }, { n: 0, surv: 0, cond: 0, F: 0 }];
    const byCause = []; for (let c = 0; c < 6; c++) byCause.push({ n: 0, g: new Float64Array(6), v: new Float64Array(6) });
    for (let id = 1; id < nextId; id++) {
      if (regSp[id] !== s2) continue;
      const born = regBorn[id];
      if (regMum[id] && born <= tick - juvAge) {
        const F = regF[id] || 0, k = F >= 0.0625 ? 1 : 0, C = cls[k];
        C.n++; C.F += F;
        const d = regDied[id];
        if (d < 0 || d - born >= juvAge) C.surv++;
        if (regCond[id]) C.cond++;
      }
      const d = regDied[id];
      if (d >= 0 && regG[id] && d - born >= juvAge * 0.5) {
        const cc = byCause[causeCat(regCause[id])];
        cc.n++; for (let g = 0; g < 6; g++) { cc.g[g] += regG[id][g]; cc.v[g] += regG[id][g] * regG[id][g]; }
      }
    }
    const alive = { n: 0, g: new Float64Array(6), v: new Float64Array(6) };
    for (let i = 0; i <= hiIndex; i++) if (aAlive[i] && aSp[i] === s2 && !isYoung(i)) { alive.n++; for (let g = 0; g < 6; g++) { alive.g[g] += GENES[g][i]; alive.v[g] += GENES[g][i] * GENES[g][i]; } }
    const fin = function (c) { if (c.n < 2) return; for (let g = 0; g < 6; g++) { const m = c.g[g] / c.n; c.v[g] = Math.max(0, (c.v[g] - c.n * m * m) / (c.n - 1)); c.g[g] = m; } };
    byCause.forEach(fin); fin(alive);
    cls.forEach(function (c) { if (c.n) c.F /= c.n; });
    return { juvDays: juvAge / cfg.ticksPerDay, outbred: cls[0], inbred: cls[1], byCause: byCause, alive: alive };
  }
  function inbreedingOf(mumId, dadId) { return mumId && dadId ? kinship(mumId, dadId, new Map(), 0) : 0; }
  function geneticsTick() {
    const checks = realDays(60) / 300;
    for (let i = 0; i <= hiIndex; i++) {
      if (!aAlive[i]) continue;
      const ex = loadExcess(i);
      if (ex > 0 && aAge[i] < realDays(60)) {
        const die = 1 - Math.exp(-V_K * ex);
        if (rngL.next() < 1 - Math.pow(1 - die, 1 / checks)) { kill(i, 'failed to thrive'); continue; }
      }
      const h = aCond[i * NCOND + C_HEART];
      if (h > 0.6 && (aState[i] === FLEE || aState[i] === HUNT) && rngL.next() < (h - 0.6) * 0.02) kill(i, 'heart failure');
    }
  }

  const iceT = new Uint8Array(NT);
  const iceStage = new Uint8Array(NT);
  let iceOn = false, iceVer = 0, iceAny = 0;
  let iceFreeze = null, iceThaw = null, iceList = null;
  function setupIce() {
    iceFreeze = new Float32Array(NT); iceThaw = new Float32Array(NT); const L = [];
    for (let t = 0; t < NT; t++) {
      if (terrain[t] !== WATER) continue;
      let fastRun = false;
      if (wkind[t] > W_RIFFLE) {
        let fast = 0;
        for (const j of [t - 1, t + 1, t - W, t + W, t - W - 1, t - W + 1, t + W - 1, t + W + 1])
          if (j >= 0 && j < NT && terrain[j] === WATER && wkind[j] > W_RIFFLE) fast++;
        fastRun = fast >= 2;
      }
      if (fastRun) continue;
      L.push(t);
      const d = Math.min(1, Math.max(0, (shoreDist[t] - 1) / 6));
      const x = t % W, y = (t / W) | 0;
      const h = 0.5 + 0.25 * Math.sin(x * 0.083 + y * 0.031) + 0.25 * Math.sin(x * 0.027 - y * 0.071 + 2.1);
      const river = wkind[t] !== W_STILL ? 1 : 0;
      iceFreeze[t] = 10.85 + 0.75 * d + 0.2 * river + 0.15 * h + 0.2 * WARM;
      iceThaw[t] = 15.1 + 0.75 * d - 0.3 * river + 0.25 * h - 0.2 * WARM;
    }
    iceList = Int32Array.from(L);
  }
  function updateIce() {
    if (!iceList) setupIce();
    const m = monthNow(), mm = m < 6 ? m + 12 : m;
    let changed = 0, n = 0;
    for (let k = 0; k < iceList.length; k++) {
      const t = iceList[k];
      const on = mm >= iceFreeze[t] && mm < iceThaw[t];
      const st = !on ? 0 : mm < iceFreeze[t] + 0.15 ? 1 : mm > iceThaw[t] - 0.3 ? 3 : 2;
      if (iceT[t] !== (on ? 1 : 0) || iceStage[t] !== st) { iceT[t] = on ? 1 : 0; iceStage[t] = st; changed++; }
      if (on) n++;
    }
    if (changed) iceVer++;
    const was = iceAny;
    iceAny = n; iceOn = n > 0;
    if (!was && n) pushEvent('Ice is starting to form along the shores.', -1, -1, 'season');
    if (was && n > iceList.length * 0.6 && was <= iceList.length * 0.6) pushEvent('The lakes have frozen over.', -1, -1, 'season');
    if (was && n < iceList.length * 0.6 && was >= iceList.length * 0.6) pushEvent('The ice is breaking up and there\'s open water along the shores.', -1, -1, 'season');
    if (was && !n) pushEvent('The lakes are open again.', -1, -1, 'season');
  }
  function browses(spec) { return !!spec.browser || (!!spec.winterBrowser && seasonIndex() === 3); }
  function wetT(t) { return terrain[t] === WATER && !iceT[t]; }
  function wetFor(t, spec) { return terrain[t] === WATER && (!iceT[t] || spec.aquatic || spec.waterSafe); }
  function lakeWater(t) { return wetT(t) && !ford[t] && ((wkind[t] === W_STILL && shoreDist[t] >= 2) || shoreDist[t] >= 5); }
  function canStep(i, s, spec, x, y) {
    if (!passable(s, x, y)) return false;
    if (spec.aquatic || spec.flies || spec.waterSafe || spec.lakeSwimmer) return true;
    if ((aIntent[i] === 20 || aIntent[i] === 21) && aMigT[i] > cfg.ticksPerDay * 0.3) return true;
    const t = tileAt(x, y);
    if (!lakeWater(t)) return true;
    const here = tileAt(aX[i], aY[i]);
    if (wetT(here)) return true;
    if (terrain[here] === WATER && iceT[here]) return true;
    const st = aState[i];
    if (st === FLEE) return true;
    if (isYoung(i) && spec.swims && aMother[i] >= 0 && aAlive[aMother[i]]) {
      const m = aMother[i];
      if (st === FOLLOW || st === WANDER || st === FLEE) {
        const mdx = aX[m] - aX[i], mdy = aY[m] - aY[i];
        if (mdx * mdx + mdy * mdy > 4 && (wetT(tileAt(aX[m], aY[m])) || aJam[i] > 60)) return true;
      }
    }
    if (st === HUNT && spec.hyperphagia && aTarget[i] >= 0 && wetT(tileAt(aX[aTarget[i]], aY[aTarget[i]]))) return true;
    if (st === HUNT && spec.strongSwimmer && aE[i] < spec.maxE * 0.6 && aTarget[i] >= 0) {
      const j = aTarget[i];
      const dj = Math.abs(aX[j] - aX[i]) + Math.abs(aY[j] - aY[i]);
      if (dj < 9 && sp[aSp[j]].defends < 0.5 && !sp[aSp[j]].waterSafe) return true;
    }
    return false;
  }
  function quitHunt(i, j) {
    const fromId = (aMother[j] >= 0 && aAlive[aMother[j]] && aDefend[aMother[j]] === i) ? aId[aMother[j]] : aId[j];
    aQuitId[i] = fromId; aQuitT[i] = cfg.ticksPerDay * 1.5;
    if (sp[aSp[i]].social === 'pack') releaseQuarry(i);
    aHuntT[i] = 0; aTarget[i] = -1; aState[i] = WANDER; aCool[i] = 120; aHold[i] = 200;
    const ax = aX[i] - aX[j], ay = aY[i] - aY[j], al = Math.sqrt(ax * ax + ay * ay) || 1;
    aTX[i] = Math.max(6, Math.min(W - 6, aX[i] + ax / al * 22));
    aTY[i] = Math.max(6, Math.min(H - 6, aY[i] + ay / al * 22));
  }
  const NESTMAX = 48;
  const nestX = new Float32Array(NESTMAX), nestY = new Float32Array(NESTMAX), nestSp = new Int8Array(NESTMAX).fill(-1);
  const nestTree = new Int32Array(NESTMAX).fill(-1), nestOwner = new Int32Array(NESTMAX).fill(-1), nestMate = new Int32Array(NESTMAX).fill(-1);
  const nestYears = new Uint8Array(NESTMAX), nestLast = new Int16Array(NESTMAX).fill(-99);
  const nestEggs = new Uint8Array(NESTMAX), nestChicks = new Uint8Array(NESTMAX), nestHungry = new Uint8Array(NESTMAX);
  const nestCliff = new Uint8Array(NESTMAX);
  let nestN = 0;
  function realDays(d) { return d * YEAR / 365; }
  function nestBound(i) { const N = sp[aSp[i]].nests; return aEggT[i] > 0 || aAge[i] < realDays(N.incubD + N.fledgeD); }
  function nestDown(t) {
    for (let n = 0; n < nestN; n++) {
      if (nestSp[n] < 0 || nestCliff[n] || nestTree[n] !== t) continue;
      for (let i = 0; i <= hiIndex; i++) {
        if (!aAlive[i] || aNest[i] !== n) continue;
        if (isYoung(i)) kill(i, 'nest fell'); else aNest[i] = -1;
      }
      const who = sp[nestSp[n]].name.toLowerCase();
      nestSp[n] = -1; nestEggs[n] = 0; nestChicks[n] = 0;
      pushEvent('A tree with ' + an(who) + ' nest in it has come down.', nestX[n], nestY[n], 'death');
    }
  }
  function nestOk(n) { return n >= 0 && n < nestN && nestSp[n] >= 0 && (nestCliff[n] || (nestTree[n] >= 0 && !trDown[nestTree[n]] && trFall[nestTree[n]] <= 0)); }
  function nestFor(i, spec) {
    const s = aSp[i], N = spec.nests, yr = yearIndex();
    if (nestOk(aNest[i]) && nestSp[aNest[i]] === s && nestOwner[aNest[i]] === aId[i]) return aNest[i];
    let best = -1, bd = 30 * 30;
    for (let n = 0; n < nestN; n++) {
      if (nestSp[n] !== s || !nestOk(n) || nestLast[n] === yr) continue;
      const dx = nestX[n] - aX[i], dy = nestY[n] - aY[i], d2 = dx * dx + dy * dy;
      if (d2 < bd) { bd = d2; best = n; }
    }
    if (best >= 0) { nestOwner[best] = aId[i]; return best; }
    let bx = -1, by = -1, bt = -1, cliff = 0, bs = -1;
    for (let k = 0; k < 36; k++) {
      const a2 = rngL.next() * 6.2831853, r2 = rngL.next() * 22;
      const x = aX[i] + Math.cos(a2) * r2, y = aY[i] + Math.sin(a2) * r2;
      if (x < 3 || y < 3 || x > W - 3 || y > H - 3) continue;
      if (N.cliffs && terrain[tileAt(x, y)] === ROCK) {
        const sc = 1.2 + rngL.next() * 0.3;
        if (sc > bs) { bs = sc; bx = (x | 0) + 0.5; by = (y | 0) + 0.5; bt = -1; cliff = 1; }
        continue;
      }
      const t = nearestTree(x, y, 6);
      if (t < 0 || trDown[t] || trFall[t] > 0 || trCut[t] > 0.3) continue;
      let taken = false;
      for (let n = 0; n < nestN; n++) if (nestTree[n] === t && nestSp[n] >= 0) { taken = true; break; }
      if (taken) continue;
      const wd = waterDist[tileAt(trX[t], trY[t])];
      if (N.nearWater && wd > N.nearWater) continue;
      const sc = (trKind[t] && N.likesConifer ? 1 : 0.6) + (N.nearWater ? (N.nearWater - wd) * 0.08 : 0) + rngL.next() * 0.3;
      if (sc > bs) { bs = sc; bt = t; bx = trX[t]; by = trY[t]; cliff = 0; }
    }
    if (bx < 0) return -1;
    let n = -1;
    if (nestN < NESTMAX) n = nestN++;
    else for (let q = 0; q < nestN; q++) if (!nestOk(q) || yr - nestLast[q] > 3) { n = q; break; }
    if (n < 0) return -1;
    nestX[n] = bx; nestY[n] = by; nestSp[n] = s; nestTree[n] = bt; nestCliff[n] = cliff;
    nestOwner[n] = aId[i]; nestMate[n] = -1; nestYears[n] = 0; nestLast[n] = -99;
    return n;
  }
  function tallyNests() {
    nestEggs.fill(0); nestChicks.fill(0); nestHungry.fill(0);
    for (let i = 0; i <= hiIndex; i++) {
      if (!aAlive[i] || aNest[i] < 0 || !sp[aSp[i]].nests || !isYoung(i)) continue;
      const n = aNest[i];
      if (aEggT[i] > 0) nestEggs[n]++;
      else { nestChicks[n]++; if (aE[i] < sp[aSp[i]].maxE * 0.7) nestHungry[n]++; }
    }
    const yr = yearIndex();
    for (let n = 0; n < nestN; n++) {
      if (nestSp[n] < 0) continue;
      const gone = !nestOk(n) || (nestLast[n] >= 0 && yr - nestLast[n] > 4);
      if (gone && !nestEggs[n] && !nestChicks[n]) nestSp[n] = -1;
    }
  }
  function nestling(i) {
    const spec = sp[aSp[i]], n = aNest[i];
    aPX[i] = aX[i]; aPY[i] = aY[i];
    if (!nestOk(n)) { kill(i, 'nest lost'); return; }
    aAge[i] += 1; aState[i] = REST; aPose[i] = 1; aSpeed[i] = 0;
    const perDay = realDays(1);
    if (rngL.next() < (aEggT[i] > 0 ? 0.0025 : (spec.key === 'eagle' ? 0.0022 : 0.009)) / perDay) {
      kill(i, aEggT[i] > 0 ? 'egg failed' : 'taken from the nest'); return;
    }
    if (aEggT[i] > 0) {
      if (--aEggT[i] <= 0) {
        aEggT[i] = 0;
        if (!nestChicks[n]) { nestChicks[n] = 1; pushEvent(cap1(an(spec.name.toLowerCase())) + '\u2019s eggs are hatching in its nest.', nestX[n], nestY[n], 'birth'); }
      }
      return;
    }
    aE[i] -= spec.maxE * 0.000021 * (season0() === 3 ? 1.2 : 1);
    if (aE[i] <= 0) { kill(i, 'starved'); return; }
    if (aAge[i] >= realDays(spec.nests.incubD + spec.nests.fledgeD)) {
      aNest[i] = -1; aState[i] = WANDER; aTX[i] = -1;
      if (pop[aSp[i]] > spec.cap) aDisperse[i] = 1;
      if ((aId[i] & 3) === 0) pushEvent('A young ' + spec.name.toLowerCase() + ' has flown from the nest.', aX[i], aY[i], 'birth');
    }
  }
  function season0() { return seasonIndex(); }
  function aSireIdOf(c) { const L = regDad ? regDad[aId[c]] : 0; return L || 0; }
  function cropRoom(i, spec) {
    const n = aNest[i];
    if (!spec.nests || n < 0 || isYoung(i)) return 0;
    const feedsHen = nestEggs[n] > 0 && spec.key !== 'eagle' && aSex[i] === 1;
    return (nestChicks[n] > 0 || feedsHen) ? spec.maxE * 0.45 - aCrop[i] : 0;
  }
  function mouser(spec) { return !!(spec.smallPrey && spec.smallPrey.scarce === undefined && !spec.smallPrey.side); }
  function gutRoom(i, spec) { return Math.max(0, spec.gutCap - aGut[i]); }
  const meatFlow = new Float64Array(NSP + 2);
  function eatInto(i, spec, wu) {
    meatFlow[aSp[i]] += wu;
    let amount = wu * (spec.meatF || 1);
    const r0 = cropRoom(i, spec);
    if (r0 > 0 && aE[i] > spec.maxE * 0.38) {
      const share = 0.6 * Math.min(1, (aE[i] / spec.maxE - 0.38) / 0.22);
      const toCrop = Math.min(r0, Math.max(amount * share, amount - gutRoom(i, spec)));
      aCrop[i] += toCrop; amount -= toCrop;
    }
    aGut[i] = Math.min(spec.gutCap * 1.05, aGut[i] + amount);
    const room = spec.maxE - aE[i];
    if (amount <= room) { aE[i] += amount; return; }
    aE[i] = spec.maxE;
    const r = cropRoom(i, spec);
    if (r > 0) aCrop[i] += Math.min(r, amount - room);
  }
  function carryRoom(i, spec) { return aE[i] > spec.maxE * 0.38 ? cropRoom(i, spec) : 0; }
  function tendNest(i, spec, e, threat) {
    const n = aNest[i];
    if (!nestOk(n) || isYoung(i) || threat >= 0) return false;
    const mine = nestOwner[n] === aId[i] || nestMate[n] === aId[i];
    if (!mine) return false;
    if (e < 0.3) return false;
    const dx = nestX[n] - aX[i], dy = nestY[n] - aY[i], d2 = dx * dx + dy * dy;
    const shared = spec.key === 'eagle';
    let mateHere = false;
    if (shared) {
      const other = aSex[i] === 0 ? nestMate[n] : nestOwner[n];
      for (let k = 0; k <= hiIndex && other > 0; k++) if (aAlive[k] && aId[k] === other && aNest[k] === n) { mateHere = true; break; }
    }
    if (nestEggs[n] > 0 && (aSex[i] === 0 || shared) && e > (shared ? 0.45 : 0.32)) {
      const shift = (tick / 400 | 0) % 3;
      const sitter = !shared || !mateHere ? aSex[i] === 0 : (aSex[i] === 0 ? shift !== 2 : shift === 2);
      if (sitter) {
        if (d2 > 1.2) { aState[i] = WANDER; aTX[i] = nestX[n]; aTY[i] = nestY[n]; aHold[i] = 60; aIntent[i] = 9; return true; }
        aState[i] = REST; aTX[i] = -1; aHold[i] = 100; aIntent[i] = 9; aX[i] = nestX[n]; aY[i] = nestY[n]; return true;
      }
    }
    if (nestEggs[n] > 0 && !shared && aSex[i] === 1 && aCrop[i] > spec.maxE * 0.1) {
      if (d2 > 2.2) { aState[i] = WANDER; aTX[i] = nestX[n]; aTY[i] = nestY[n]; aHold[i] = 120; aIntent[i] = 10; return true; }
      const hen = nestOwner[n] === aId[i] ? nestMate[n] : nestOwner[n];
      for (let k = 0; k <= hiIndex && hen > 0; k++) {
        if (!aAlive[k] || aId[k] !== hen || aNest[k] !== n) continue;
        const dk = (aX[k] - nestX[n]) ** 2 + (aY[k] - nestY[n]) ** 2;
        const give = dk < 2.2 ? Math.min(aCrop[i], Math.max(0, spec.maxE * 0.9 - aE[k])) : 0;
        if (give > 0) { aCrop[i] -= give; aE[k] += give; aState[i] = REST; aHold[i] = 60; aIntent[i] = 10; aMark[i] = 3; aX[i] = nestX[n]; aY[i] = nestY[n]; return true; }
        break;
      }
    }
    if (nestChicks[n] > 0) {
      if (d2 < 2.2 && (e > 0.33 || aCrop[i] > 0)) {
        let gave = 0;
        const ch = [];
        for (let k = 0; k <= hiIndex; k++) if (aAlive[k] && aNest[k] === n && aEggT[k] <= 0 && isYoung(k)) ch.push(k);
        ch.sort(function (a, b) { return aE[a] - aE[b]; });
        let budget = aCrop[i] + Math.max(0, aE[i] - spec.maxE * 0.5);
        for (let r = 0; r < 3 && budget > 0.5; r++) {
          for (let q = 0; q < ch.length && budget > 0.5; q++) {
            const k = ch[q], need = sp[aSp[k]].maxE * 0.9 - aE[k];
            if (need <= 0) continue;
            const give = Math.min(need, budget / Math.max(1, ch.length - q), spec.maxE * 0.08);
            const fromCrop = Math.min(give, aCrop[i]);
            aCrop[i] -= fromCrop; aE[i] -= give - fromCrop; aE[k] += give; gave += give; budget -= give;
          }
        }
        if (gave > 0) { aState[i] = REST; aHold[i] = 60; aIntent[i] = 10; aMark[i] = 3; aX[i] = nestX[n]; aY[i] = nestY[n]; return true; }
      }
      if ((nestHungry[n] > 0 && (aCrop[i] > spec.maxE * 0.06 || e > 0.75) || aCrop[i] > spec.maxE * 0.3) && d2 > 2.2) {
        aState[i] = WANDER; aTX[i] = nestX[n]; aTY[i] = nestY[n]; aHold[i] = 120; aIntent[i] = 10; return true;
      }
    }
    return false;
  }
  function bearYear() {
    const m = monthNow();
    for (let i = 0; i <= hiIndex; i++) {
      if (!aAlive[i]) continue;
      const spec = sp[aSp[i]];
      if (spec.implant && aPreg[i] > 0 && !aImplanted[i] && m >= spec.implant.checkMonth && m < spec.implant.checkMonth + 1) {
        aImplanted[i] = 1;
        if (aE[i] < spec.maxE * spec.implant.minFat) {
          aPreg[i] = 0; aBreedCool[i] = YEAR * 0.3;
          if (spec.bodyE >= 300) pushEvent(cap1(an(spec.name.toLowerCase())) + ' is too skinny going into winter, so she won\'t have cubs this year.', aX[i], aY[i], 'info');
        }
      }
      if (spec.implant && aAge[i] < 2 * YEAR) {
        const first = aAge[i] < YEAR;
        const mum = aMother[i] >= 0 && aAlive[aMother[i]] && aSp[aMother[i]] === aSp[i] ? aMother[i] : -1;
        let adults = 0; for (let k = 0; k <= hiIndex; k++) if (aAlive[k] && aSp[k] === aSp[i] && !isYoung(k)) adults++;
        const crowd = adults / Math.max(1, spec.cap);
        let surv = first ? 0.86 : 0.94;
        if (crowd > 1) surv -= (first ? 0.45 : 0.3) * Math.min(1, crowd - 1);
        const lean = first && (mum < 0 || aE[mum] < sp[aSp[mum]].maxE * (denned(mum) ? 0.12 : 0.25));
        if (lean) surv *= 0.85;
        const checks = YEAR / 300;
        if (rngL.next() < 1 - Math.pow(Math.max(0.05, surv), 1 / checks)) {
          let boar = -1;
          const n = neighbours(aX[i], aY[i], 10, scratch3);
          for (let k = 0; k < n; k++) { const j = scratch3[k]; if (aAlive[j] && aSp[j] === aSp[i] && aSex[j] === 1 && !isYoung(j)) { boar = j; break; } }
          if (lean) kill(i, 'starved');
          else if (boar >= 0 && first) { kill(i, 'eaten'); if (spec.bodyE >= 300) pushEvent('A boar has killed a cub.', aX[i], aY[i], 'death'); }
          else kill(i, first ? 'failed to thrive' : 'injuries');
          continue;
        }
      }
      if (spec.dispersesAt && !aDisperse[i] && aAge[i] > spec.dispersesAt * YEAR && aAge[i] < spec.mature &&
          pop[aSp[i]] > spec.cap && rngL.next() < (aSex[i] ? 0.03 : 0.002)) aDisperse[i] = 1;
    }
  }
  let yardSites = null;
  function getYards() {
    if (yardSites) return yardSites;
    const c = [];
    for (let y = 6; y < H - 6; y += 4) for (let x = 6; x < W - 6; x += 4) {
      let f = 0, n = 0;
      for (let dy = -6; dy <= 6; dy++) for (let dx = -6; dx <= 6; dx++) {
        if (dx * dx + dy * dy > 36) continue;
        n++; if (terrain[(y + dy) * W + x + dx] === FOREST) f++;
      }
      if (f / n >= 0.7) c.push({ x: x + 0.5, y: y + 0.5, s: f / n });
    }
    c.sort(function (a, b) { return b.s - a.s; });
    yardSites = [];
    for (const q of c) {
      if (yardSites.some(function (o) { return (o.x - q.x) * (o.x - q.x) + (o.y - q.y) * (o.y - q.y) < 14 * 14; })) continue;
      yardSites.push(q);
    }
    return yardSites;
  }
  function pickYard(i, M) {
    const ys = getYards();
    let tot = 0; const w = [];
    for (const q of ys) {
      const d = Math.hypot(q.x - aSumX[i], q.y - aSumY[i]);
      const ok = d >= M.dmin && d <= M.dmax ? Math.pow(q.s, 4) / (1 + d / 40) : 0;
      w.push(ok); tot += ok;
    }
    if (tot <= 0) return -1;
    let r = rngL.next() * tot;
    for (let k = 0; k < ys.length; k++) { r -= w[k]; if (r <= 0) return k; }
    return ys.length - 1;
  }
  function setupMigrant(i, spec) {
    const M = spec.migrate;
    aSumX[i] = aHomeX[i] >= 0 ? aHomeX[i] : aX[i]; aSumY[i] = aHomeX[i] >= 0 ? aHomeY[i] : aY[i];
    aMig[i] = rngL.next() < M.share ? 1 : 0;
    aYardX[i] = -1;
    if (aMig[i]) {
      const k = pickYard(i, M);
      if (k < 0) aMig[i] = 0; else { aYardX[i] = yardSites[k].x + rngL.range(-2, 2); aYardY[i] = yardSites[k].y + rngL.range(-2, 2); }
    }
    const m = monthNow();
    aMigPh[i] = aMig[i] && (m >= 11.5 || m < 3) && !M.late ? 1 : 0;
  }
  function migrationDay() {
    const m = monthNow(), snow = snowNowBase;
    const perSim = function (p) { return 1 - Math.pow(1 - p, 365 / (YEAR / cfg.ticksPerDay)); };
    for (let i = 0; i <= hiIndex; i++) {
      if (!aAlive[i] || !aMig[i]) continue;
      const M = sp[aSp[i]].migrate; if (!M) continue;
      const mum = aMother[i];
      if (isYoung(i) && mum >= 0 && aAlive[mum] && aMig[mum]) { aMigPh[i] = aMigPh[mum]; continue; }
      const ph = aMigPh[i];
      if (ph === 0 && (m >= 10.3 || m < 3)) {
        const p = M.late ? (snow >= 0.6 ? 0.08 : 0) : (snow >= 0.15 ? 0.16 : (m >= 11.6 || m < 3) ? 0.25 : 0);
        if (p > 0 && rngL.next() < perSim(p)) aMigPh[i] = 1;
      } else if (ph === 2 && m >= 2.4 && m < 9) {
        const p = M.late ? (snow < 0.4 ? 0.1 : 0.01) : (m >= 4.5 ? 0.6 : snow > 0.3 ? 0.012 : snow > 0.1 ? 0.06 : 0.3);
        if (rngL.next() < perSim(p)) aMigPh[i] = 3;
      } else if (ph === 1 && m >= 3.5 && m < 9) aMigPh[i] = 3;
    }
  }
  function migTarget(i) {
    if (!aMig[i] || (aMigPh[i] !== 1 && aMigPh[i] !== 3)) return false;
    const tx = aMigPh[i] === 1 ? aYardX[i] : aSumX[i], ty = aMigPh[i] === 1 ? aYardY[i] : aSumY[i];
    const dx = tx - aX[i], dy = ty - aY[i];
    const dd = Math.sqrt(dx * dx + dy * dy);
    if (aMigPh[i] !== aMigWas[i]) { aMigWas[i] = aMigPh[i]; aMigBest[i] = dd; aMigT[i] = 0; }
    else if (dd < aMigBest[i] - 1) { aMigBest[i] = dd; aMigT[i] = 0; }
    else aMigT[i] += 4;
    if (aMigT[i] > cfg.ticksPerDay) {
      aMigPh[i] = aMigPh[i] === 1 ? 2 : 0; aMigWas[i] = aMigPh[i];
      aHomeX[i] = aX[i]; aHomeY[i] = aY[i];
      return false;
    }
    if (dx * dx + dy * dy < 16) {
      aMigPh[i] = aMigPh[i] === 1 ? 2 : 0;
      aHomeX[i] = tx; aHomeY[i] = ty;
      return false;
    }
    return true;
  }
  function inDen(i) {
    const J = JUV[sp[aSp[i]].key], m = aMother[i];
    return !!(J && J.denD && !sp[aSp[i]].packMax && aAge[i] < realDays(J.denD) && m >= 0 && aAlive[m] && aDenX[m] >= 0);
  }
  function hungryKit(m) {
    const n = neighbours(aDenX[m], aDenY[m], 3, scratch3);
    for (let k = 0; k < n; k++) { const j = scratch3[k]; if (aAlive[j] && aMother[j] === m && aE[j] < sp[aSp[j]].maxE * 0.65) return true; }
    return false;
  }
  function hasHungryPup(p) {
    const n = neighbours(packDenX[p], packDenY[p], 6, scratch3);
    const day = Math.floor(tick / cfg.ticksPerDay);
    for (let k = 0; k < n; k++) {
      const j = scratch3[k];
      if (aAlive[j] && aPack[j] === p && aRole[j] === 3 && aE[j] < sp[aSp[j]].maxE * 0.6 &&
          (provDay[j] !== day || provLeft[j] > sp[aSp[j]].maxE * 0.004)) return true;
    }
    return false;
  }
  function dryDen(p) {
    const t = tileAt(packDenX[p], packDenY[p]);
    if (terrain[t] === WATER) { packDenX[p] = landFromX[t] + 0.5; packDenY[p] = landFromY[t] + 0.5; }
  }
  const lastCause = new Array(4096);
  const causeTally = {};
  function kill(i, cause) {
    if (!aAlive[i]) return;
    const s = aSp[i];
    aAlive[i] = 0; aDying[i] = 30; pop[s]--; liveCount--;
    if (cause === 'left the valley') goneBy[s]++; else diedBy[s * NCAUSE + causeCat(cause)]++;
    if (aPreg[i] > 0) { pregCount[s] = Math.max(0, pregCount[s] - 1); aPreg[i] = 0; }
    deaths++;
    if (regSp[aId[i]] !== undefined) { regDied[aId[i]] = tick; regCause[aId[i]] = cause; }
    lastCause[aId[i] & 4095] = cause;
    { const ck = sp[s].key + (aAge[i] < sp[s].mature ? ' young ' : ' adult ') + cause; causeTally[ck] = (causeTally[ck] || 0) + 1; }
    const young = aAge[i] < sp[s].mature ? 0.45 + 0.55 * (aAge[i] / sp[s].mature) : 1;
    if (cause !== 'eaten' && sp[s].bodyE >= 18) { deadNow = aId[i]; causeNow = cause; addCarcass(s, aX[i], aY[i], meatOf(i) * (1 + BONES), sizeOf(i)); deadNow = 0; causeNow = ''; }
    if (cause === 'starved') starved[s]++; else if (cause === 'old') oldAge[s]++;
  }
  function reap(i) { aSp[i] = -1; free.push(i); }

  const CELL = 5, GW = Math.ceil(W / CELL), GH = Math.ceil(H / CELL);
  const cellStart = new Int32Array(GW * GH + 1), cellItems = new Int32Array(MAX);
  const nurseBuf = new Int32Array(MAX);
  const cursor = new Int32Array(GW * GH), scratch = new Int32Array(MAX), scratch2 = new Int32Array(MAX), scratch3 = new Int32Array(MAX);
  function edgeExit(s, x, y) {
    const d = [x, W - 1 - x, y, H - 1 - y];
    let e = 0; for (let k = 1; k < 4; k++) if (d[k] < d[e]) e = k;
    for (let off = 0; off < 80; off++) for (const sg of [1, -1]) {
      const t = off * sg;
      const ex = e === 0 ? 1.5 : e === 1 ? W - 2.5 : Math.max(2, Math.min(W - 3, x + t));
      const ey = e === 2 ? 1.5 : e === 3 ? H - 2.5 : Math.max(2, Math.min(H - 3, y + t));
      if (passable(s, ex, ey) && !wetT(tileAt(ex, ey))) return [ex, ey];
    }
    return null;
  }
  function packTrips() {
    const s = SPK.wolf; if (s === undefined || cfg.wolfRange === false) return;
    const spec = sp[s], day = cfg.ticksPerDay, m = monthNow();
    for (let p = 0; p < PACKS; p++) {
      if (packTripX[p] >= 0) {
        let out = 0;
        for (let i = 0; i <= hiIndex; i++) if (aAlive[i] && aPack[i] === p && aSp[i] === s && (aAway[i] > 0 || aTrip[i])) { out = 1; break; }
        if (!out) { packTripX[p] = -1; packHomeAt[p] = tick; }
        continue;
      }
      if (packDenX[p] >= 0) {
        for (let i = 0; i <= hiIndex; i++) {
          if (!aAlive[i] || aPack[i] !== p || aSp[i] !== s || aAway[i] > 0 || aTrip[i] || aDisperse[i] || isYoung(i)) continue;
          if (aRole[i] === 3 || hasDependants(i) && aSex[i] === 0) continue;
          if (aPreg[i] > 0 || aGut[i] > spec.gutCap * 0.3 || packMeat(i, spec) >= 0) continue;
          if (rngL.next() > 300 / (day * 1.5)) continue;
          const ex = edgeExit(s, aX[i], aY[i]); if (!ex) continue;
          aForay[i] = 1; aTrip[i] = 1; aTripT[i] = 0; aExitX[i] = ex[0]; aExitY[i] = ex[1]; aForayLen[i] = rngL.range(1, 2.2) * day;
        }
        continue;
      }
      if (tick - packHomeAt[p] < day * 1.5) continue;
      let n = 0, cx = 0, cy = 0, block = false, mating = false, lead = -1;
      for (let i = 0; i <= hiIndex && !block; i++) {
        if (!aAlive[i] || aPack[i] !== p || aSp[i] !== s || aAway[i] > 0 || aDisperse[i]) continue;
        if (aRole[i] === 3 && aAge[i] < realDays(JUV.wolf.huntD)) block = true;
        if (aPreg[i] > 0 && aPreg[i] < realDays(30)) block = true;
        if (!isYoung(i) && aSex[i] === 0 && aPreg[i] <= 0 && isAlpha(i) && m >= 1.3 && m < 2.7) block = true;
        if (!isYoung(i) && aSex[i] === 0 && aPreg[i] <= 0 && m >= 1.3 && m < 2.7) mating = true;
        if (!isYoung(i) && packMeat(i, spec) >= 0) block = true;
        n++; cx += aX[i]; cy += aY[i]; if (lead < 0 || isAlpha(i)) lead = i;
      }
      if (block || n === 0) continue;
      if (rngL.next() > 300 / (day * (mating ? 5 : 1.6))) continue;
      const ex = edgeExit(s, cx / n, cy / n); if (!ex) continue;
      packTripX[p] = ex[0]; packTripY[p] = ex[1]; packAwayEnd[p] = 0; packBackAt[p] = (mating ? rngL.range(2, 4) : rngL.range(4, 8)) * day;
      for (let i = 0; i <= hiIndex; i++)
        if (aAlive[i] && aPack[i] === p && aSp[i] === s && !aAway[i] && !aDisperse[i]) { aTrip[i] = 1; aTripT[i] = 0; }
    }
  }
  function goAway(i, p) {
    if (aForay[i]) {
      aTrip[i] = 0; aAway[i] = Math.round(aForayLen[i]);
      aX[i] = aExitX[i]; aY[i] = aExitY[i]; aState[i] = REST; aTarget[i] = -1; aTX[i] = -1; aSpeed[i] = 0; aCarc[i] = -1;
      return;
    }
    if (packAwayEnd[p] < tick) {
      packAwayEnd[p] = tick + packBackAt[p];
      pushEvent('The ' + packName(p) + ' has gone over the ridge to the far side of its range.', aX[i], aY[i], 'info');
    }
    aTrip[i] = 0; aAway[i] = Math.max(cfg.ticksPerDay * 0.5, packAwayEnd[p] - tick);
    aX[i] = packTripX[p]; aY[i] = packTripY[p]; aState[i] = REST; aTarget[i] = -1; aTX[i] = -1; aSpeed[i] = 0; aCarc[i] = -1;
  }
  function awayTick(i) {
    const spec = sp[aSp[i]];
    aAge[i] += 1; aWear[i] += aAgeRate[i];
    if (aBreedCool[i] > 0) aBreedCool[i]--;
    if (aCool[i] > 0) aCool[i]--;
    if (aPreg[i] > 0 && aPreg[i] > 2) aPreg[i]--;
    aE[i] += (spec.maxE * 0.8 - aE[i]) * 0.0006;
    aThirst[i] = 0;
    if (--aAway[i] <= 0 || (aPreg[i] > 0 && aPreg[i] < realDays(3))) {
      aAway[i] = 0; aState[i] = WANDER; aTX[i] = -1; aGut[i] = Math.max(aGut[i], spec.gutCap * 0.35);
      const p = aPack[i];
      if (aForay[i]) { aForay[i] = 0; aGut[i] = Math.max(aGut[i], spec.gutCap * 0.85); aE[i] = Math.max(aE[i], spec.maxE * 0.62); return; }
      if (p >= 0 && p < PACKS && packTripX[p] >= 0) {
        let left = 0;
        for (let j = 0; j <= hiIndex; j++) if (j !== i && aAlive[j] && aPack[j] === p && aAway[j] > 0) { left = 1; break; }
        if (!left) pushEvent('The ' + packName(p) + ' is back in the valley.', aX[i], aY[i], 'info');
      }
    }
  }
  function rebuildGrid() {
    cellStart.fill(0);
    for (let i = 0; i <= hiIndex; i++) if (aAlive[i] && !aAway[i]) {
      const cx = Math.min(GW - 1, (aX[i] / CELL) | 0), cy = Math.min(GH - 1, (aY[i] / CELL) | 0);
      cellStart[cy * GW + cx + 1]++;
    }
    for (let c = 0; c < GW * GH; c++) cellStart[c + 1] += cellStart[c];
    cursor.fill(0);
    for (let i = 0; i <= hiIndex; i++) if (aAlive[i] && !aAway[i]) {
      const cx = Math.min(GW - 1, (aX[i] / CELL) | 0), cy = Math.min(GH - 1, (aY[i] / CELL) | 0);
      const c = cy * GW + cx;
      cellItems[cellStart[c] + cursor[c]++] = i;
    }
  }
  function neighbours(x, y, r, out) {
    let n = 0;
    const x0 = Math.max(0, ((x - r) / CELL) | 0), x1 = Math.min(GW - 1, ((x + r) / CELL) | 0);
    const y0 = Math.max(0, ((y - r) / CELL) | 0), y1 = Math.min(GH - 1, ((y + r) / CELL) | 0);
    for (let cy = y0; cy <= y1; cy++) for (let cx = x0; cx <= x1; cx++) {
      const c = cy * GW + cx;
      for (let k = cellStart[c]; k < cellStart[c + 1]; k++) out[n++] = cellItems[k];
    }
    return n;
  }

  const SCELL = 12, SW = Math.ceil(W / SCELL), SH = Math.ceil(H / SCELL), SPLANE = SW * SH;
  const small = new Float32Array(2 * SPLANE), smallHab = new Float32Array(2 * SPLANE);
  {
    for (let cy = 0; cy < SH; cy++) for (let cx = 0; cx < SW; cx++) {
      let open = 0, wood = 0, n = 0;
      for (let y = cy * SCELL; y < Math.min(H, (cy + 1) * SCELL); y++) for (let x = cx * SCELL; x < Math.min(W, (cx + 1) * SCELL); x++) {
        const t = terrain[y * W + x]; n++;
        if (t === MEADOW || t === MARSH) open++; else if (t === FOREST) wood++;
      }
      const c = cy * SW + cx;
      smallHab[c] = n ? Math.min(1, (open + wood * 0.35) / n * 1.3) : 0;
      smallHab[SPLANE + c] = n ? Math.min(1, wood / n * 1.2) : 0;
      small[c] = smallHab[c] * 0.7; small[SPLANE + c] = smallHab[SPLANE + c] * 0.7;
    }
  }
  function smallCell(x, y) { return Math.min(SH - 1, (y / SCELL) | 0) * SW + Math.min(SW - 1, (x / SCELL) | 0); }
  function smallPreyDay() {
    const sz = seasonIndex();
    for (let c = 0; c < SPLANE; c++) {
      const h0 = smallHab[c], v = small[c];
      if (h0 > 0) small[c] = sz === 3 ? v * Math.pow(0.992, DS) : Math.min(h0, v + (0.12 * v * (1 - v / h0) + 0.002) * DS);
      const h1 = smallHab[SPLANE + c], u = small[SPLANE + c];
      if (h1 > 0) small[SPLANE + c] = Math.min(h1, u + (0.03 * u * (1 - u / h1) + 0.001) * DS);
    }
  }
  const HARE = KEY.rabbit, HA_CELL = SCELL * SCELL * 0.0625;
  const hareN = new Float32Array(SPLANE), hareHab = new Float32Array(SPLANE), hareTmp = new Float32Array(SPLANE);
  let hareP = 0.2, hareS = 0.3, harePredToday = 0, hareFieldTotal = 0, hareAh = 0, aMealLeft = 0;
  {
    const HW = [0, 0.55, 0.12, 1, 0.05];
    for (let cy = 0; cy < SH; cy++) for (let cx = 0; cx < SW; cx++) {
      let w = 0, n = 0;
      for (let y = cy * SCELL; y < Math.min(H, (cy + 1) * SCELL); y++) for (let x = cx * SCELL; x < Math.min(W, (cx + 1) * SCELL); x++) { w += HW[terrain[y * W + x]] || 0; n++; }
      const c = cy * SW + cx;
      hareHab[c] = n ? w / n : 0; hareAh += hareHab[c] * HA_CELL;
    }
    const sc = (cfg.startScale && cfg.startScale.rabbit !== undefined) ? cfg.startScale.rabbit : 1;
    for (let c = 0; c < SPLANE; c++) { hareN[c] = 0.4 * hareHab[c] * HA_CELL * sc; hareFieldTotal += hareN[c]; }
    sp[HARE].cap = Math.round(hareAh * 2.2);
  }
  function hareTotal() { return hareFieldTotal + pop[HARE]; }
  function hareDensity() { return hareTotal() / Math.max(1, hareAh); }
  function preyPlenty(s2) {
    if (sp[s2].field) return hareDensity() / 0.8;
    return Math.max(0, (pop[s2] / Math.max(1, sp[s2].cap)) * 2.4);
  }
  function popOf(s2) { return sp[s2].field ? Math.round(hareTotal()) : pop[s2]; }
  function hareDay() {
    const dpy = cfg.daysPerSeason * 4, m = monthNow();
    const k = (cfg.knobs && cfg.knobs.rabbit) || {};
    const removed = cfg.startScale && cfg.startScale.rabbit === 0;
    const Rmax = 2.8 * (k.litter || 1), m0 = 0.35 / (k.life || 1);
    const breeding = m >= 4 && m < 8;
    let predG = 0, tot = 0;
    for (let c = 0; c < SPLANE; c++) {
      const hb = hareHab[c]; let N = hareN[c];
      if (hb <= 0.01 || N <= 0) { hareN[c] = 0; continue; }
      const Dh = N / (HA_CELL * hb), De = Math.max(0, Dh - 0.05);
      const food = Math.max(0.08, 1 - (Dh / 3.2) * (Dh / 3.2));
      const born = breeding ? N * Rmax * (1 - 0.8 * hareS) * food / (dpy / 3) : 0;
      const nat = N * m0 / dpy * (food < 0.5 ? 1 + (0.5 - food) * 6 : 1);
      const gen = 2.6 * hareP * De / (De + 0.25) / dpy * N;
      predG += gen; hareLedger[0] += born; hareLedger[1] += food < 0.5 ? nat : 0; hareLedger[2] += food < 0.5 ? 0 : nat; hareLedger[3] += gen;
      hareN[c] = Math.max(0, N + born - nat - gen);
    }
    hareTmp.set(hareN);
    for (let cy = 0; cy < SH; cy++) for (let cx = 0; cx < SW; cx++) {
      const c = cy * SW + cx, out = hareTmp[c] * 0.02; if (out <= 0) continue;
      let wsum = 0;
      if (cx > 0) wsum += hareHab[c - 1]; if (cx < SW - 1) wsum += hareHab[c + 1];
      if (cy > 0) wsum += hareHab[c - SW]; if (cy < SH - 1) wsum += hareHab[c + SW];
      if (wsum <= 0) continue;
      hareN[c] -= out;
      if (cx > 0) hareN[c - 1] += out * hareHab[c - 1] / wsum; if (cx < SW - 1) hareN[c + 1] += out * hareHab[c + 1] / wsum;
      if (cy > 0) hareN[c - SW] += out * hareHab[c - SW] / wsum; if (cy < SH - 1) hareN[c + SW] += out * hareHab[c + SW] / wsum;
    }
    if (!removed) for (let q = 0; q < 2; q++) { const c = rngL.int(SPLANE); if (hareHab[c] > 0.4) hareN[c] += 0.15; }
    for (let c = 0; c < SPLANE; c++) tot += hareN[c];
    hareFieldTotal = tot;
    const all = tot + pop[HARE], Dv = all / Math.max(1, hareAh);
    const mpred = (predG + harePredToday) * dpy / Math.max(1, all);
    hareP += (Dv / (Dv + 1.2) - hareP) / (3 * dpy);
    const tg = Math.min(1, mpred / 2.2);
    hareS += (tg - hareS) / ((tg > hareS ? 0.5 : 5) * dpy);
    hareKillsYear = hareKillsYear * (1 - 1 / dpy) + harePredToday + predG;
    hareBook();
    harePredToday = 0;
  }
  let hareKillsYear = 0;
  const hareLedger = new Float64Array(4);
  function hareBook() {
    const b = Math.floor(hareLedger[0]); bornBy[HARE] += b; hareLedger[0] -= b;
    const a = Math.floor(hareLedger[1]); diedBy[HARE * NCAUSE + causeCat('starved')] += a; hareLedger[1] -= a;
    const o = Math.floor(hareLedger[2]); diedBy[HARE * NCAUSE + causeCat('old')] += o; hareLedger[2] -= o;
    const g = Math.floor(hareLedger[3]); diedBy[HARE * NCAUSE + causeCat('eaten')] += g; hareLedger[3] -= g;
  }
  function hareSample() {
    if (cfg.startScale && cfg.startScale.rabbit === 0) return;
    const target = Math.max(12, Math.min(110, Math.round(hareTotal() / 55)));
    const spec = sp[HARE];
    for (let n = 0; n < 3 && pop[HARE] < target && hareFieldTotal >= 1; n++) {
      let r = rngL.next() * hareFieldTotal, c = 0;
      for (; c < SPLANE - 1; c++) { r -= hareN[c]; if (r <= 0) break; }
      let x = -1, y = -1;
      for (let k = 0; k < 20; k++) {
        const tx = ((c % SW) + rngL.next()) * SCELL, ty = (((c / SW) | 0) + rngL.next()) * SCELL;
        if (tx < 1 || ty < 1 || tx >= W - 1 || ty >= H - 1) continue;
        if (passable(HARE, tx, ty)) { x = tx; y = ty; break; }
      }
      if (x < 0) break;
      spawnWhy = 2;
      const age = spec.mature * rngL.range(0.8, 2.5);
      if (spawn(HARE, x, y, spec.maxE * rngL.range(0.6, 0.9), age) >= 0) { hareN[c] = Math.max(0, hareN[c] - 1); hareFieldTotal = Math.max(0, hareFieldTotal - 1); }
      spawnWhy = 0;
    }
    if (pop[HARE] > target + 6) {
      for (let i = 0; i <= hiIndex; i++) {
        if (!aAlive[i] || aSp[i] !== HARE || aState[i] === FLEE || aHurt[i] > 0.05 || isYoung(i) || regMum[aId[i]] > 0 || hareKeep.has(aId[i])) continue;
        let hunted = false;
        for (let q = 0; q <= hiIndex && !hunted; q++) if (aAlive[q] && aTarget[q] === i && aState[q] === HUNT) hunted = true;
        if (hunted) continue;
        const c = smallCell(aX[i], aY[i]);
        aAlive[i] = 0; aDying[i] = 1; pop[HARE]--; liveCount--;
        hareN[c] += 1; hareFieldTotal += 1;
        break;
      }
    }
  }
  const hareKeep = new Set();
  function promoteHare(x, y, keep) {
    const c = smallCell(x, y);
    if (hareN[c] < 0.5 || !passable(HARE, x, y)) return -1;
    const spec = sp[HARE];
    spawnWhy = 2;
    const i = spawn(HARE, x, y, spec.maxE * rngL.range(0.6, 0.9), spec.mature * rngL.range(0.8, 2.5));
    spawnWhy = 0;
    if (i >= 0) { hareN[c] = Math.max(0, hareN[c] - 1); hareFieldTotal = Math.max(0, hareFieldTotal - 1); if (keep !== false) hareKeep.add(aId[i]); }
    return i;
  }
  function huntCell(x, y) {
    const cx = Math.min(SW - 1, (x / SCELL) | 0), cy = Math.min(SH - 1, (y / SCELL) | 0);
    let bc = cy * SW + cx, bv = hareN[bc];
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const gx = cx + dx, gy = cy + dy; if (gx < 0 || gy < 0 || gx >= SW || gy >= SH) continue;
      const c = gy * SW + gx;
      if (hareHab[c] > 0.01 && hareN[c] > bv) { bv = hareN[c]; bc = c; }
    }
    return bc;
  }
  function fieldHareKill(i, spec, mode) {
    const c = huntCell(aX[i], aY[i]), hb = hareHab[c];
    if (hb <= 0.01 || hareN[c] < 1) return false;
    const De = Math.max(0, hareN[c] / (HA_CELL * hb) - 0.05), F = spec.fieldHunt;
    const deepF = 1 - Math.min(0.5, snowAt(aX[i], aY[i]) * (spec.key === 'lynx' ? 0.15 : 0.7));
    if (rngL.next() >= F.a * De / (F.h + De) * deepF * (mode === undefined ? 1 : mode)) return false;
    hareN[c] -= 1; hareFieldTotal -= 1; harePredToday++;
    const hs = sp[HARE], gainWU = hs.meatWU * rngL.range(0.8, 1.1), gain = gainWU * spec.meatF;
    const ate = Math.min(gain, gutRoom(i, spec) + spec.gutCap * 0.1);
    aE[i] = Math.min(spec.maxE, aE[i] + ate); aGut[i] += ate;
    aDigest[i] = spec.digest * Math.max(0.12, Math.min(1.3, ate / (spec.maxE * 0.4)));
    killMatrix[aSp[i] * NSP + HARE] += 1; killTotal[aSp[i] * NSP + HARE]++;
    aKills[i]++; aMeals[i]++; aMemX[i] = aX[i]; aMemY[i] = aY[i];
    spill(aX[i], aY[i], 0.6, hs.bodyE);
    killerNow = aId[i]; deadNow = 0; causeNow = 'killed'; killerIdx = i;
    addCarcass(HARE, aX[i] + rngL.range(-0.3, 0.3), aY[i] + rngL.range(-0.3, 0.3), Math.max(0.15, gainWU - ate / spec.meatF + gainWU * BONES), 0.9);
    killerNow = 0; causeNow = ''; killerIdx = -1;
    diedBy[HARE * NCAUSE + causeCat('eaten')]++;
    pushEvent(an(spec.name.toLowerCase()) .replace(/^./, function (q) { return q.toUpperCase(); }) + ' caught a hare in the thicket.', aX[i], aY[i], 'kill');
    return true;
  }
  const scent = new Float32Array(NSP * SPLANE);
  const carrionScent = new Float32Array(SPLANE);
  const bloodScent = new Float32Array(SPLANE);
  function rebuildScent() {
    const keep = (snowNowBase > 0 ? 0.80 : 0.72) * (wxKind === 2 ? 1 - 0.25 * wxInt : 1);
    for (let k = 0; k < scent.length; k++) scent[k] *= keep;
    for (let k = 0; k < SPLANE; k++) bloodScent[k] *= 0.80;
    carrionScent.fill(0);
    for (let c = 0; c < CMAX; c++) {
      if (!cAlive[c]) continue;
      const cx = Math.min(SW - 1, (cX[c] / SCELL) | 0), cy = Math.min(SH - 1, (cY[c] / SCELL) | 0);
      carrionScent[cy * SW + cx] += cE[c];
    }
    for (let i = 0; i <= hiIndex; i++) if (aAlive[i]) {
      const cx = Math.min(SW - 1, (aX[i] / SCELL) | 0), cy = Math.min(SH - 1, (aY[i] / SCELL) | 0);
      const moving = aSpeed[i] > sp[aSp[i]].walk * 0.3 ? 1 : 0.4;
      scent[aSp[i] * SPLANE + cy * SW + cx] += (0.4 + 0.6 * ageFrac(i)) * moving;
      if (aHurt[i] > 0.05) {
        const bleed = aHurt[i] * (aHurtKind[i] === 2 ? 2.2 : 1) * massOf(i) * 0.004;
        bloodScent[cy * SW + cx] += bleed;
      }
    }
  }
  const KR = 10;
  function trackKin(i, spec) {
    const s = aSp[i], plane = s * SPLANE;
    const cx = Math.min(SW - 1, (aX[i] / SCELL) | 0), cy = Math.min(SH - 1, (aY[i] / SCELL) | 0);
    const x0 = Math.max(0, cx - KR), x1 = Math.min(SW - 1, cx + KR);
    const y0 = Math.max(0, cy - KR), y1 = Math.min(SH - 1, cy + KR);
    let bestV = 0, bx = -1, by = -1;
    for (let gy = y0; gy <= y1; gy++) for (let gx = x0; gx <= x1; gx++) {
      if (gx === cx && gy === cy) continue;
      const v = scent[plane + gy * SW + gx];
      if (v <= 0) continue;
      const dx = gx - cx, dy = gy - cy;
      const w = v / (1 + Math.sqrt(dx * dx + dy * dy) * 0.45);
      if (w > bestV) { bestV = w; bx = gx; by = gy; }
    }
    if (bx < 0) return false;
    if (scentLand(aSp[i], bx, by, aX[i], aY[i])) { aTX[i] = scentPt.x; aTY[i] = scentPt.y; }
    else { aTX[i] = (bx + 0.5) * SCELL; aTY[i] = (by + 0.5) * SCELL; }
    return true;
  }

  const BREED_MONTHS = { fox: [0.8, 2.0], wolf: [1.4, 2.6], lynx: [2.0, 3.2], raven: [2.0, 3.0], beaver: [0.6, 2.2],
                         eagle: [2.3, 3.6], bear: [4.8, 6.3], moose: [8.5, 9.9], deer: [9.5, 11.6] };
  function inBreedingSeason(i, spec, season) {
    if (isYoung(i) || aBreedCool[i] > 0 || aPreg[i] > 0) return false;
    if (BREED_MONTHS[spec.key]) {
      const m = monthNow(), w = BREED_MONTHS[spec.key];
      if (m < w[0] || m >= w[1]) return false;
    } else if (!(spec.breedMask & (1 << season))) return false;
    if (spec.alphaOnly && !isAlpha(i)) return false;
    if (aSex[i] === 0 && RUT_UNG[spec.key]) {
      const fill = pop[aSp[i]] / spec.cap, fat = aE[i] / spec.maxE;
      let take = 0.93 - 0.9 * Math.max(0, fill - 0.75) - 1.2 * Math.max(0, 0.55 - fat);
      if (aAge[i] < spec.mature + YEAR) take -= 0.25;
      const yr = Math.floor(tick / YEAR);
      const h = Math.sin(aId[i] * 12.9898 + yr * 78.233) * 43758.5453;
      if (h - Math.floor(h) > Math.max(0.2, take)) return false;
    }
    return true;
  }
  const RUT_UNG = { deer: 1, moose: 1 };
  const MONO = { eagle: 1, raven: 1, beaver: 1, fox: 1 };

  function breedRoom(s, spec) {
    if (spec.field) return 0;
    if (spec.packMax) {
      let grown = 0;
      for (let i = 0; i <= hiIndex; i++) if (aAlive[i] && aSp[i] === s && aAge[i] >= YEAR * 0.5) grown++;
      return Math.max(0.4, Math.pow(Math.max(0, 1 - grown / (spec.cap * 1.6)), 0.7));
    }
    if (RUT_UNG[spec.key]) return 1;
    const coming = spec.key === 'beaver' ? 0 : pregCount[s] * (spec.litter[0] + spec.litter[1]) * 0.25;
    let fill = (pop[s] + coming) / spec.cap;
    if (spec.key === 'beaver') {
      let grown = 0;
      for (let i = 0; i <= hiIndex; i++) if (aAlive[i] && aSp[i] === s && !isYoung(i)) grown++;
      fill = grown / (spec.cap * 0.75);
    }
    let room = spec.aquatic ? Math.pow(Math.max(0, 1 - fill), 2.5) : Math.max(0, Math.min(1, (1.35 - fill) / 0.65));
    if (spec.preyBreeder !== undefined) {
      const q = sp[spec.preyBreeder];
      const plenty = Math.min(1.2, preyPlenty(spec.preyBreeder));
      room *= 0.14 + 0.86 * plenty;
    }
    return room;
  }

  const forage = new Float32Array(SPLANE);
  function rebuildForage() {
    forage.fill(0);
    const count = new Float32Array(SPLANE);
    for (let ty = 0; ty < H; ty += 2) for (let tx = 0; tx < W; tx += 2) {
      const ti = ty * W + tx;
      if (terrain[ti] === WATER) continue;
      const c = ((ty / SCELL) | 0) * SW + ((tx / SCELL) | 0);
      forage[c] += grass[ti]; count[c]++;
    }
    for (let c = 0; c < SPLANE; c++) if (count[c] > 0) forage[c] /= count[c];
  }
  const FR = 6;
  function cellInLake(gx, gy, lake) {
    if (lake < 0) return false;
    const x0 = gx * SCELL, y0 = gy * SCELL;
    for (let y = y0; y < y0 + SCELL && y < H; y += 3)
      for (let x = x0; x < x0 + SCELL && x < W; x += 3)
        if (lakeId[y * W + x] === lake) return true;
    return false;
  }

  function trackForage(i, spec) {
    const cx = Math.min(SW - 1, (aX[i] / SCELL) | 0), cy = Math.min(SH - 1, (aY[i] / SCELL) | 0);
    const here = forage[cy * SW + cx];
    const x0 = Math.max(0, cx - FR), x1 = Math.min(SW - 1, cx + FR);
    const y0 = Math.max(0, cy - FR), y1 = Math.min(SH - 1, cy + FR);
    let bestV = here * 1.35 + 0.05, bx = -1, by = -1;
    const myLake = spec.aquatic ? lakeId[tileAt(aX[i], aY[i])] : -1;
    for (let gy = y0; gy <= y1; gy++) for (let gx = x0; gx <= x1; gx++) {
      const v = forage[gy * SW + gx];
      if (v <= 0) continue;
      if (spec.aquatic && !cellInLake(gx, gy, myLake)) continue;
      const dx = gx - cx, dy = gy - cy;
      const w = v / (1 + Math.sqrt(dx * dx + dy * dy) * 0.22) / (1 + fearMap[gy * SW + gx] * 0.7);
      if (w > bestV) { bestV = w; bx = gx; by = gy; }
    }
    if (bx < 0) return false;
    if (scentLand(aSp[i], bx, by, aX[i], aY[i])) { aTX[i] = scentPt.x; aTY[i] = scentPt.y; }
    else { aTX[i] = (bx + 0.5) * SCELL; aTY[i] = (by + 0.5) * SCELL; }
    return true;
  }

  function trackCarrion(i, spec) {
    const R = spec.flies ? 11 : 7;
    const cx = Math.min(SW - 1, (aX[i] / SCELL) | 0), cy = Math.min(SH - 1, (aY[i] / SCELL) | 0);
    const x0 = Math.max(0, cx - R), x1 = Math.min(SW - 1, cx + R);
    const y0 = Math.max(0, cy - R), y1 = Math.min(SH - 1, cy + R);
    let bestV = 0, bx = -1, by = -1;
    for (let gy = y0; gy <= y1; gy++) for (let gx = x0; gx <= x1; gx++) {
      const v = carrionScent[gy * SW + gx];
      if (v <= 0) continue;
      const dx = gx - cx, dy = gy - cy;
      const w = v / (1 + Math.sqrt(dx * dx + dy * dy) * 0.5);
      if (w > bestV) { bestV = w; bx = gx; by = gy; }
    }
    if (bx < 0 || (bx === cx && by === cy)) return false;
    if (scentLand(aSp[i], bx, by, aX[i], aY[i])) { aTX[i] = scentPt.x; aTY[i] = scentPt.y; }
    else { aTX[i] = (bx + 0.5) * SCELL; aTY[i] = (by + 0.5) * SCELL; }
    return true;
  }

  const fearMap = new Float32Array(SPLANE);
  function markFear(x, y, amount) {
    const cx = Math.min(SW - 1, (x / SCELL) | 0), cy = Math.min(SH - 1, (y / SCELL) | 0);
    fearMap[cy * SW + cx] = Math.min(4, fearMap[cy * SW + cx] + amount);
  }
  function fearAt(x, y) {
    const cx = Math.min(SW - 1, (x / SCELL) | 0), cy = Math.min(SH - 1, (y / SCELL) | 0);
    return fearMap[cy * SW + cx];
  }

  const TC = 3, TW = Math.ceil(W / TC), TH = Math.ceil(H / TC), TPL = TW * TH;
  const trailT = new Int32Array(NSP * TPL).fill(-1e9);
  function layTrail(i) {
    const cx = Math.min(TW - 1, (aX[i] / TC) | 0), cy = Math.min(TH - 1, (aY[i] / TC) | 0);
    trailT[aSp[i] * TPL + cy * TW + cx] = tick;
  }
  const FPN = 90000, FC = 4, FW = Math.ceil(W / FC), FH = Math.ceil(H / FC), FK = 10;
  const fpX = new Float32Array(FPN), fpY = new Float32Array(FPN), fpT = new Int32Array(FPN).fill(-1e9);
  const fpSp = new Int8Array(FPN).fill(-1), fpId = new Int32Array(FPN), fpNext = new Int32Array(FPN).fill(-1), fpH = new Float32Array(FPN);
  const fpCell = new Int32Array(FW * FH * FK).fill(-1), fpCellK = new Uint8Array(FW * FH);
  let fpHead = 0;
  const aLastFp = new Int32Array(MAX).fill(-1), aFollowFp = new Int32Array(MAX).fill(-1);
  function layPrint(i) {
    const k = fpHead; fpHead = (fpHead + 1) % FPN;
    fpX[k] = aX[i]; fpY[k] = aY[i]; fpT[k] = trackClock | 0; fpSp[k] = aSp[i]; fpId[k] = aId[i]; fpNext[k] = -1; fpH[k] = aHead[i];
    const p = aLastFp[i];
    if (p >= 0 && fpId[p] === aId[i]) fpNext[p] = k;
    aLastFp[i] = k;
    const c = Math.min(FH - 1, (aY[i] / FC) | 0) * FW + Math.min(FW - 1, (aX[i] / FC) | 0);
    fpCell[c * FK + fpCellK[c]] = k; fpCellK[c] = (fpCellK[c] + 1) % FK;
  }
  function printLife(snowy, spec) {
    return snowy ? cfg.ticksPerDay * 2.5 : cfg.ticksPerDay * (0.15 + 0.5 * (spec.smell || 0.3));
  }
  function findTrack(i, spec) {
    const snowy = snowNowBase > 0.02;
    const life = printLife(snowy, spec);
    const R = snowy ? 3 : (spec.smell || 0.3) > 0.8 ? 2 : 1;
    const cx = Math.min(FW - 1, (aX[i] / FC) | 0), cy = Math.min(FH - 1, (aY[i] / FC) | 0);
    let best = -1, bs = 0;
    for (let gy = Math.max(0, cy - R); gy <= Math.min(FH - 1, cy + R); gy++)
      for (let gx = Math.max(0, cx - R); gx <= Math.min(FW - 1, cx + R); gx++) {
        const b = (gy * FW + gx) * FK;
        for (let q = 0; q < FK; q++) {
          const k = fpCell[b + q];
          if (k < 0 || fpSp[k] < 0) continue;
          const age = (trackClock | 0) - fpT[k];
          if (age > life || age < 0) continue;
          const pi = spec.prey.indexOf(fpSp[k]);
          if (pi < 0 || spec.preyW[pi] < 0.15) continue;
          if (sp[fpSp[k]].aquatic) continue;
          const sc = spec.preyW[pi] * (1 - age / life) / (1 + Math.hypot(fpX[k] - aX[i], fpY[k] - aY[i]) * 0.15);
          if (sc > bs) { bs = sc; best = k; }
        }
      }
    return best;
  }
  function followTracks(i, spec) {
    const snowy = snowNowBase > 0.02;
    const life = printLife(snowy, spec);
    let k = aFollowFp[i];
    if (k >= 0 && (fpT[k] < 0 || (trackClock | 0) - fpT[k] > life || fpSp[k] < 0)) k = -1;
    if (k < 0) { k = findTrack(i, spec); if (k < 0) return false; }
    for (let n = 0; n < 6; n++) {
      const d2 = (fpX[k] - aX[i]) * (fpX[k] - aX[i]) + (fpY[k] - aY[i]) * (fpY[k] - aY[i]);
      if (d2 > 2.2) break;
      const nx = fpNext[k];
      if (nx < 0 || fpId[nx] !== fpId[k]) { aFollowFp[i] = -1; return false; }
      k = nx;
    }
    aFollowFp[i] = k;
    aTX[i] = fpX[k]; aTY[i] = fpY[k];
    return true;
  }
  function trailLife(spec) {
    const night = lightLevel() < 0.4;
    return cfg.ticksPerDay * (0.35 + 1.6 * (spec.smell || 0.3)) * (night ? 1.3 : 1);
  }
  function followTrail(i, spec) {
    const life = trailLife(spec);
    const cx = Math.min(TW - 1, (aX[i] / TC) | 0), cy = Math.min(TH - 1, (aY[i] / TC) | 0);
    let bestAge = 1e9, bx = -1, by = -1, hereAge = 1e9;
    for (let p = 0; p < spec.prey.length; p++) {
      const ps = spec.prey[p];
      if ((spec.preyW ? spec.preyW[p] : 1) < 0.2) continue;
      if (sp[ps].aquatic && !spec.aquatic) continue;
      const base = ps * TPL;
      const h = tick - trailT[base + cy * TW + cx];
      if (h < hereAge) hereAge = h;
      for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
        if (!dx && !dy) continue;
        const gx = cx + dx, gy = cy + dy;
        if (gx < 0 || gy < 0 || gx >= TW || gy >= TH) continue;
        const age = tick - trailT[base + gy * TW + gx];
        if (age < bestAge) { bestAge = age; bx = gx; by = gy; }
      }
    }
    if (bx < 0 || bestAge > life || bestAge >= hereAge + 2) return false;
    const tx = (bx + 0.5) * TC, ty = (by + 0.5) * TC;
    if (!passable(aSp[i], tx, ty) || (!spec.aquatic && wetT(tileAt(tx, ty)) && !spec.strongSwimmer)) return false;
    aTX[i] = tx; aTY[i] = ty;
    return true;
  }

  const SR = 7;
  const aScC = new Int32Array(MAX).fill(-1), aCastN = new Uint8Array(MAX);
  const aPassT = new Uint8Array(MAX);
  const aTreed = new Int16Array(MAX), aClimb = new Int32Array(MAX).fill(-1);
  const aKill = new Int32Array(MAX).fill(-1);
  const NVIS = 10;
  const aVisC = new Int32Array(MAX * NVIS).fill(-1), aVisT = new Int32Array(MAX * NVIS), aVisK = new Uint8Array(MAX);
  function noteVisit(i) {
    const c = Math.min(SH - 1, (aY[i] / SCELL) | 0) * SW + Math.min(SW - 1, (aX[i] / SCELL) | 0);
    const b = i * NVIS, last = b + ((aVisK[i] + NVIS - 1) % NVIS);
    if (aVisC[last] === c) { aVisT[last] = tick; return; }
    for (let k = 0; k < NVIS; k++) if (aVisC[b + k] === c) { aVisT[b + k] = tick; return; }
    aVisC[b + aVisK[i]] = c; aVisT[b + aVisK[i]] = tick; aVisK[i] = (aVisK[i] + 1) % NVIS;
  }
  function searchedLately(i, c) {
    const b = i * NVIS;
    for (let k = 0; k < NVIS; k++) if (aVisC[b + k] === c) return Math.max(0, 1 - (tick - aVisT[b + k]) / (cfg.ticksPerDay * 2));
    return 0;
  }
  function searchReach(spec, e) {
    const hunger = Math.max(0, Math.min(1, (0.75 - e) / 0.6));
    const base = spec.key === 'wolf' ? 60 : spec.key === 'lynx' ? 35 : spec.key === 'fox' ? 32 : spec.key === 'bear' ? 45 :
                 spec.key === 'rabbit' ? 12 : spec.key === 'moose' ? 30 : spec.key === 'deer' ? 26 : 20;
    return base * (1 + hunger * 1.4);
  }
  function searchFar(i, spec) {
    const e = aE[i] / spec.maxE, reach = searchReach(spec, e);
    const hx = Math.cos(aHead[i]), hy = Math.sin(aHead[i]);
    let bx = -1, by = -1, best = -1;
    const a0 = rngL.range(0, 6.2831853);
    for (let k = 0; k < 14; k++) {
      const a = a0 + k * 0.4488;
      const dist = reach * (k & 1 ? 0.6 : 1);
      const ux = Math.cos(a), uy = Math.sin(a);
      const tx = aX[i] + ux * dist, ty = aY[i] + uy * dist;
      if (tx < 4 || ty < 4 || tx > W - 4 || ty > H - 4) continue;
      if (!passable(aSp[i], tx, ty) || terrain[tileAt(tx, ty)] === WATER) continue;
      const cx = (tx / SCELL) | 0, cy = (ty / SCELL) | 0, c = cy * SW + cx;
      let v = 0;
      if (spec.prey.length) {
        for (let q = 0; q < spec.prey.length; q++) {
          const plane = spec.prey[q] * SPLANE, w = spec.preyW[q];
          for (let gy = Math.max(0, cy - 1); gy <= Math.min(SH - 1, cy + 1); gy++)
            for (let gx = Math.max(0, cx - 1); gx <= Math.min(SW - 1, cx + 1); gx++) v += scent[plane + gy * SW + gx] * w;
        }
      } else v = forage[c] * (1 + 0.6 * (browses(spec) ? browse[tileAt(tx, ty)] : 0)) / (1 + fearMap[c] * 0.7);
      const fresh = 1 - 0.85 * searchedLately(i, c);
      const line = 1 + 0.35 * (ux * hx + uy * hy);
      const sc = (v + 0.04) * fresh * line * (0.75 + 0.5 * rngL.next());
      if (sc > best) { best = sc; bx = tx; by = ty; }
    }
    if (bx < 0) return false;
    aTX[i] = bx; aTY[i] = by;
    return true;
  }
  const aWear = new Float32Array(MAX), aAgeRate = new Float32Array(MAX).fill(1), aSireRate = new Float32Array(MAX).fill(1);
  const GOMP_A = 0.001208, GOMP_B = 9;
  function bodyAge(i) { return aWear[i] / sp[aSp[i]].lifespan; }
  const PROV_B = !(cfg.knobs && cfg.knobs.provB === 0);
  const PRED_COST = (cfg.knobs && cfg.knobs.predCost) || 1;
  function landed(i) {
    const st = aState[i];
    return st === REST || st === SCAVENGE || st === DRINK || st === GRAZE || st === COURT ||
           (st === CARRY && aPose[i] === 1);
  }
  const scentPt = { x: 0, y: 0 };
  function scentLand(s, gx, gy, fromX, fromY) {
    const mx = (gx + 0.5) * SCELL, my = (gy + 0.5) * SCELL;
    if (passable(s, mx, my) && (sp[s].aquatic || terrain[tileAt(mx, my)] !== WATER)) {
      scentPt.x = mx; scentPt.y = my; return true;
    }
    let best = 1e9, ok = false;
    for (let r = 2; r <= 6; r += 2) {
      for (let k = 0; k < 12; k++) {
        const a2 = k / 12 * 6.2831853;
        const x = mx + Math.cos(a2) * r, y = my + Math.sin(a2) * r;
        if (!passable(s, x, y)) continue;
        if (!sp[s].aquatic && terrain[tileAt(x, y)] === WATER) continue;
        const d = (x - fromX) * (x - fromX) + (y - fromY) * (y - fromY);
        if (d < best) { best = d; scentPt.x = x; scentPt.y = y; ok = true; }
      }
      if (ok) return true;
    }
    return false;
  }
  function trackScent(i, spec) {
    if (cfg.knobs && cfg.knobs.noScent) return false;
    const cx = Math.min(SW - 1, (aX[i] / SCELL) | 0), cy = Math.min(SH - 1, (aY[i] / SCELL) | 0);
    const R = Math.max(2, Math.round(SR * (0.35 + 0.65 * (spec.smell || 0.5))));
    const x0 = Math.max(0, cx - R), x1 = Math.min(SW - 1, cx + R);
    const y0 = Math.max(0, cy - R), y1 = Math.min(SH - 1, cy + R);
    const here = cy * SW + cx;
    if (aScC[i] >= 0 && Math.abs((aScC[i] % SW) - cx) <= 0 && ((aScC[i] / SW) | 0) === cy) aScC[i] = -(here + 2);
    const spent = aScC[i] < -1 ? -(aScC[i] + 2) : -1;
    const wx = Math.cos(windAng), wy = Math.sin(windAng);
    let bestV = 0, bx = -1, by = -1;
    for (let gy = y0; gy <= y1; gy++) for (let gx = x0; gx <= x1; gx++) {
      let v = 0;
      for (let p = 0; p < spec.prey.length; p++) {
        v += scent[spec.prey[p] * SPLANE + gy * SW + gx] * (spec.preyW ? spec.preyW[p] : 1);
      }
      v += bloodScent[gy * SW + gx] * 6.5 * (spec.smell || 0.3);
      if (v <= 0) continue;
      const dx = gx - cx, dy = gy - cy, dd = Math.sqrt(dx * dx + dy * dy);
      if (dd > 0) {
        const up = Math.max(-1, Math.min(1, -(dx * wx + dy * wy) / dd));
        if (dd > R * (0.25 + 0.75 * Math.max(0, up)) + 0.5) continue;
        v *= 1 + 0.4 * up;
      }
      v /= 1 + dd * (spec.keen ? 0.22 : 0.55);
      if (gy * SW + gx === spent) v *= 0.15;
      if (v > bestV) { bestV = v; bx = gx; by = gy; }
    }
    if (bx < 0) return false;
    if (bx === cx && by === cy) {
      if (aCastN[i] >= 4) return false;
      aCastN[i]++;
      for (let k = 0; k < 6; k++) {
        const x = aX[i] + rngL.range(-6, 6), y = aY[i] + rngL.range(-6, 6);
        if (x < 1 || y < 1 || x > W - 1 || y > H - 1 || !passable(aSp[i], x, y) || terrain[tileAt(x, y)] === WATER) continue;
        aTX[i] = x; aTY[i] = y; aScC[i] = here; return true;
      }
      return false;
    }
    if (!scentLand(aSp[i], bx, by, aX[i], aY[i])) return false;
    aTX[i] = scentPt.x; aTY[i] = scentPt.y;
    aScC[i] = by * SW + bx; aCastN[i] = 0;
    return true;
  }

  function hatchEggs() {
    for (let s = 0; s < NSP; s++) {
      if (!eggBank[s]) continue;
      const spec = sp[s];
      const want = Math.min(eggBank[s], Math.max(0, spec.cap - pop[s]));
      eggBank[s] = 0;
      let made = 0;
      for (let k = 0; k < want * 12 && made < want; k++) {
        const x = rngL.range(1, W - 1), y = rngL.range(1, H - 1);
        if (!passable(s, x, y)) continue;
        const t = terrain[tileAt(x, y)];
        if (spec.homeMask && !(spec.homeMask & (1 << t))) continue;
        if (spawn(s, x, y, spec.maxE * spec.childE, 0) >= 0) made++;
      }
      if (made > 8) pushEvent('The year\u2019s ' + plural(spec) + ' have hatched.', -1, -1, 'birth');
    }
  }

  const lakePike = new Int32Array(Math.max(1, lakeCount)), lakeFood = new Int32Array(Math.max(1, lakeCount));
  function countLakes(P) {
    lakePike.fill(0); lakeFood.fill(0);
    const prey = sp[P].prey;
    for (let j = 0; j <= hiIndex; j++) {
      if (!aAlive[j]) continue;
      const L = lakeId[tileAt(aX[j], aY[j])];
      if (L < 0) continue;
      if (aSp[j] === P) lakePike[L]++;
      else if (prey.indexOf(aSp[j]) >= 0) lakeFood[L]++;
    }
  }
  const FOOD_PER_PIKE = 12;
  function pikeCannibals(P) {
    countLakes(P);
    for (let L = 0; L < lakeCount; L++) {
      const over = lakePike[L] - lakeFood[L] / FOOD_PER_PIKE;
      if (over <= 0.5 || rngL.next() > 0.03 * over) continue;
      let small = -1, big = -1;
      for (let j = 0; j <= hiIndex; j++) {
        if (!aAlive[j] || aSp[j] !== P || lakeId[tileAt(aX[j], aY[j])] !== L) continue;
        if (small < 0 || sizeOf(j) < sizeOf(small)) small = j;
        if (big < 0 || sizeOf(j) > sizeOf(big)) big = j;
      }
      if (small < 0 || big < 0 || small === big || sizeOf(small) > sizeOf(big) * 0.8) continue;
      aE[big] = Math.min(sp[P].maxE, aE[big] + sp[P].maxE * 0.25);
      killerNow = aId[big]; kill(small, 'eaten'); killerNow = 0;
    }
  }
  const fryN = new Float64Array(Math.max(1, lakeCount)), fryOk = new Float64Array(Math.max(1, lakeCount));
  function fryRoomByLake(s, spec) {
    fryN.fill(0);
    for (let j = 0; j <= hiIndex; j++) {
      if (!aAlive[j] || aSp[j] !== s) continue;
      const L = lakeId[tileAt(aX[j], aY[j])];
      if (L >= 0) fryN[L]++;
    }
    const need = 3 * waterTiles / Math.max(1, spec.cap);
    let tot = 0;
    for (let L = 0; L < lakeCount; L++) if (lakeSize[L] >= need || fryN[L] > 0) tot += lakeSize[L];
    let top = 0;
    for (let L = 0; L < lakeCount; L++) {
      const K = spec.cap * lakeSize[L] / Math.max(1, tot);
      fryOk[L] = Math.max(0.03, Math.min(1, 1 - fryN[L] / Math.max(1, K)));
      if (fryN[L] > 0 && fryOk[L] > top) top = fryOk[L];
    }
    if (top > 0) for (let L = 0; L < lakeCount; L++) fryOk[L] = Math.min(1, fryOk[L] / top);
    return fryOk;
  }
  function recruitFry(season) {
    { const P = sp.findIndex(function (q) { return q.ambush && q.aquatic; }); if (P >= 0 && pop[P] > 1) pikeCannibals(P); }
    if (season === 3) return;
    for (let s = 0; s < NSP; s++) {
      const spec = sp[s];
      if (!spec.aquatic || pop[s] < 2) continue;
      if (spec.ambush && season !== 0) continue;
      const room = 1 - pop[s] / spec.cap;
      if (room <= 0.05) continue;
      let want = (spec.fecund ? Math.max(2.5, pop[s] * 0.12) : Math.max(0.6, pop[s] * 0.07)) * room * DS;
      if (spec.ambush) want *= 1.6 * Math.min(1, preyPlenty(spec.preyBreeder));
      let n = Math.floor(want); if (rngL.next() < want - n) n++;
      if (spec.ambush) countLakes(s);
      const lakeOk = spec.ambush ? null : fryRoomByLake(s, spec);
      for (let k = 0; k < n; k++) {
        let mum = -1;
        for (let tries = 0; tries < 80 && mum < 0; tries++) {
          const j = rngL.int(hiIndex + 1);
          if (!aAlive[j] || aSp[j] !== s || isYoung(j) || aE[j] <= spec.maxE * 0.6) continue;
          if (lakeOk) { const L = lakeId[tileAt(aX[j], aY[j])]; if (L >= 0 && rngL.next() > lakeOk[L]) continue; }
          if (spec.ambush) { const L = lakeId[tileAt(aX[j], aY[j])]; if (L < 0 || lakePike[L] + 1 > lakeFood[L] / FOOD_PER_PIKE) continue; lakePike[L]++; }
          mum = j;
        }
        if (mum < 0) break;
        const x = aX[mum] + rngL.range(-1.5, 1.5), y = aY[mum] + rngL.range(-1.5, 1.5);
        if (!passable(s, x, y)) continue;
        spawn(s, x, y, spec.maxE * 0.5, spec.mature * rngL.range(0.35, 0.6));
      }
    }
  }

  function hasDependants(m) {
    for (let k = 0; k <= hiIndex; k++) if (aAlive[k] && aMother[k] === m && isYoung(k)) return true;
    return false;
  }
  function preyLowNomads() {
    for (let s = 0; s < NSP; s++) {
      const spec = sp[s];
      if (spec.preyBreeder === undefined || preyPlenty(spec.preyBreeder) >= 0.19) continue;
      for (let i = 0; i <= hiIndex; i++) {
        if (!aAlive[i] || aSp[i] !== s || isYoung(i) || aDisperse[i] || aPreg[i] > 0) continue;
        if (aE[i] > spec.maxE * 0.55 || hasDependants(i)) continue;
        if (rngL.next() < 0.02 * DS) aDisperse[i] = 1;
      }
    }
  }
  const sexAlt = new Uint8Array(32);
  function immigrate() {
    if (cfg.immigration === false) return;
    for (let s = 0; s < NSP; s++) {
      const spec = sp[s];
      if (spec.field) continue;
      const mainPrey = spec.preyBreeder !== undefined ? spec.preyBreeder : (spec.prey.length && !spec.flies ? spec.prey[0] : -1);
      let boom = mainPrey >= 0 && pop[mainPrey] > sp[mainPrey].cap * 0.45 && pop[s] < spec.cap * 0.45;
      let needSex = -1;
      if (spec.packMax && mainPrey >= 0 && pop[mainPrey] > sp[mainPrey].cap * 0.18) {
        let open = -1;
        for (let p = 0; p < PACKS; p++) if (packOpen[p] && PACKA[p] > 0) { open = p; break; }
        if (open >= 0) {
          const m = ALPHA[open * 2], f = ALPHA[open * 2 + 1];
          needSex = m < 0 ? 1 : f < 0 ? 0 : (aRank[m] >= aRank[f] ? 0 : 1);
        }
        let loners = 0;
        for (let i = 0; i <= hiIndex; i++)
          if (aAlive[i] && aSp[i] === s && aPack[i] < 0 && !isYoung(i) && !aDisperse[i] && (needSex < 0 || aSex[i] === needSex)) loners++;
        if (open >= 0 && loners === 0) boom = true;
        else if (pop[s] < spec.cap * 0.5 && loners === 0) boom = true;
      }
      if (!spec.packMax && !spec.flies && !spec.aquatic && pop[s] > 0 && pop[s] < spec.cap * 0.5) {
        const ad = [];
        let nm = 0, nf = 0;
        for (let i = 0; i <= hiIndex; i++) if (aAlive[i] && aSp[i] === s && !isYoung(i) && !aDisperse[i]) { ad.push(i); if (aSex[i]) nm++; else nf++; }
        let canPair = false;
        for (let a = 0; a < ad.length && !canPair; a++) for (let b = a + 1; b < ad.length; b++)
          if (aSex[ad[a]] !== aSex[ad[b]] && !related(ad[a], ad[b])) { canPair = true; break; }
        if (!canPair) { boom = true; needSex = nm > nf ? 0 : nf > nm ? 1 : -1; }
      }
      const eagleBack = s === SPK.eagle && monthNow() >= 1.8 && monthNow() < 3.4 && pop[s] < spec.start;
      if (pop[s] >= spec.cap * 0.2 && !boom && !eagleBack) continue;
      if (scaleOf(spec) === 0) continue;
      if (spec.preyBreeder !== undefined && preyPlenty(spec.preyBreeder) < 0.24) continue;
      const gone = pop[s] === 0 && !(spec.eggWinter && eggBank[s] > 0);
      if (rngL.next() > (gone ? 0.17 : eagleBack ? 0.12 : boom ? (spec.packMax ? 0.012 : 0.03) : 0.04) * DS) continue;
      const want = gone ? 2 : 1;
      let made = 0;
      if (spec.ambush && spec.aquatic) {
        countLakes(s);
        for (let k = 0; k < 400 && made < want; k++) {
          const x = rngL.range(1, W - 1), y = rngL.range(1, H - 1);
          if (!passable(s, x, y) || !(spec.wkindMask & (1 << wkind[tileAt(x, y)]))) continue;
          const lk = lakeId[tileAt(x, y)];
          if (lk < 0 || lakePike[lk] + 1.5 > lakeFood[lk] / FOOD_PER_PIKE) continue;
          spawnWhy = 1;
          const i = spawn(s, x, y, spec.maxE * rngL.range(0.75, 0.95), rngL.range(spec.mature * 1.05, spec.lifespan * 0.5));
          spawnWhy = 0;
          if (i >= 0) { made++; lakePike[lk]++; if (needSex >= 0) aSex[i] = needSex; }
        }
        continue;
      }
      for (let k = 0; k < 60 && made < want; k++) {
        const edge = rngL.int(4);
        const x = edge === 0 ? rngL.range(1, 7) : edge === 1 ? rngL.range(W - 7, W - 1)
                                                : rngL.range(1, W - 1);
        const y = edge === 2 ? rngL.range(1, 7) : edge === 3 ? rngL.range(H - 7, H - 1)
                                                : rngL.range(1, H - 1);
        if (!passable(s, x, y)) continue;
        const t = terrain[tileAt(x, y)];
        if (!spec.flies && spec.homeMask && !(spec.homeMask & (1 << t))) continue;
        spawnWhy = 1;
        const i = spawn(s, x, y, spec.maxE * rngL.range(0.75, 0.95),
                        rngL.range(spec.mature * 1.05, spec.lifespan * 0.5));
        spawnWhy = 0;
        if (i >= 0) {
          made++;
          if (needSex >= 0) aSex[i] = needSex;
          if (eagleBack) {
            let m = 0, f = 0;
            for (let k = 0; k <= hiIndex; k++) if (k !== i && aAlive[k] && aSp[k] === s && !isYoung(k)) { if (aSex[k]) m++; else f++; }
            aSex[i] = m > f ? 0 : f > m ? 1 : aSex[i];
          }
          if ((s === SPK.wolf || s === SPK.fox) && rngL.next() < 0.12) aMange[i] = 0.08;
          if (s === SPK.deer && rngL.next() < 0.5) aWorm[i] = 0.01;
        }
      }
      if (made && gone) {
        const nm = plural(spec);
        pushEvent(nm.charAt(0).toUpperCase() + nm.slice(1) + ' have come back over the ridge.',
                  -1, -1, 'season');
      }
    }
  }

  const rngX = rng.fork('weather');
  const WXP = [[0.34, 0.30, 0.28, 0.08], [0.50, 0.24, 0.22, 0.04], [0.30, 0.32, 0.30, 0.08], [0.38, 0.32, 0.28, 0.02]];
  let wxKind = 0, wxInt = 0, wxNext = 0, trackClock = 0;
  const WX_NAMES = ['Clear', 'Overcast', 'Rain', 'Snowing', 'Fog'];
  function weatherStep() {
    if (tick < wxNext) return;
    const P0 = WXP[seasonIndex()], wet = Math.max(0, cfg.wetness === undefined ? 1 : cfg.wetness);
    const pw = Math.min(0.9, P0[2] * wet), P = [P0[0] * (1 - pw) / (1 - P0[2]), P0[1] * (1 - pw) / (1 - P0[2]), pw, P0[3] * (1 - pw) / (1 - P0[2])];
    let r = rngX.next(), k = 0;
    while (k < 3 && r >= P[k]) { r -= P[k]; k++; }
    if (k === 0) { wxKind = 0; wxInt = 0; }
    else if (k === 1) { wxKind = 1; wxInt = rngX.range(0.3, 1); }
    else if (k === 3) {
      const ph = dayPhase();
      if (ph > 0.8 || ph < 0.08) { wxKind = 4; wxInt = rngX.range(0.35, 0.9); }
      else { wxKind = 1; wxInt = rngX.range(0.3, 0.8); }
    }
    else {
      const t = airTemp() + rngX.range(-3, 3);
      wxKind = t < -0.5 ? 3 : 2;
      wxInt = Math.pow(rngX.next(), 1.6) * 0.85 + 0.15;
    }
    let days = rngX.range(0.2, 1.6);
    if (wxKind === 4) { const ph = dayPhase(), off = rngX.range(0.13, 0.22); days = (ph > 0.5 ? 1 - ph + off : off - ph); }
    wxNext = tick + Math.round(days * cfg.ticksPerDay);
  }
  function precip() { return (wxKind === 2 || wxKind === 3) ? wxInt : 0; }

  let windAng = rngW.range(0, 6.2831853), windDrift = 0;
  function stepWind() {
    windDrift += (rngL.next() - 0.5) * 0.0000075;
    if (windDrift > 0.00006) windDrift = 0.00006;
    if (windDrift < -0.00006) windDrift = -0.00006;
    windAng += windDrift;
    if (windAng > 6.2831853) windAng -= 6.2831853;
    if (windAng < 0) windAng += 6.2831853;
  }

  let tick = 0, lastSeason = 0;
  const dayPhase = function () { return (tick % cfg.ticksPerDay) / cfg.ticksPerDay; };
  const lightLevel = function () {
    const p = dayPhase();
    return 0.20 + 0.80 * Math.max(0, Math.sin(Math.PI * Math.min(1, Math.max(0, (p - 0.05) / 0.62))));
  };
  const SEASON_LEN = cfg.ticksPerDay * cfg.daysPerSeason;
  const SEASON_OFF = 3;
  const seasonIndex = function () { return (Math.floor(tick / SEASON_LEN) + SEASON_OFF) % 4; };
  const seasonPhase = function () { return (tick % SEASON_LEN) / SEASON_LEN; };

  function monthNow() {
    const yf = ((tick / SEASON_LEN + SEASON_OFF) % 4) / 4;
    return ((yf - 0.75 + 1) % 1) * 12;
  }
  const DEN_IN = 10.75, DEN_OUT = 3.35;
  function denSeason() { const m = monthNow(); return m >= DEN_IN || m < DEN_OUT; }
  function denned(i) {
    if (!sp[aSp[i]].winterSleep || aDenX[i] < 0 || aState[i] !== REST || !denSeason()) return false;
    const dx = aDenX[i] - aX[i], dy = aDenY[i] - aY[i];
    return dx * dx + dy * dy < 1.5;
  }
  function pickBearDen(i) {
    const k0 = nearestDen(aX[i], aY[i], 0b0111, 40, true);
    if (k0 >= 0) {
      aDenX[i] = dsX[k0]; aDenY[i] = dsY[k0];
      const left0 = ((DEN_OUT - monthNow()) + 12) % 12;
      aDenEnd[i] = tick + Math.round(left0 / 12 * YEAR);
      return;
    }
    let bx = -1, by = -1, best = -1;
    for (let k = 0; k < 40; k++) {
      const a = rngL.range(0, 6.2831853), r = rngL.range(2, 22);
      const x = aX[i] + Math.cos(a) * r, y = aY[i] + Math.sin(a) * r;
      if (x < 3 || y < 3 || x > W - 3 || y > H - 3) continue;
      const t = tileAt(x, y), tr = terrain[t];
      if (tr !== FOREST && tr !== ROCK) continue;
      if (waterDist[t] < 3) continue;
      let sc = (tr === FOREST ? 1 : 0.7) + rngL.next() * 0.6 - r * 0.012;
      for (const d of [[2, 0], [-2, 0], [0, 2], [0, -2]]) if (terrain[tileAt(x + d[0], y + d[1])] === ROCK) sc += 0.35;
      if (nearestTree(x, y, 2.5) >= 0) sc += 0.4;
      if (sc > best) { best = sc; bx = (x | 0) + 0.5; by = (y | 0) + 0.5; }
    }
    if (bx < 0) { bx = aX[i]; by = aY[i]; }
    aDenX[i] = bx; aDenY[i] = by;
    const left = ((DEN_OUT - monthNow()) + 12) % 12;
    aDenEnd[i] = tick + Math.round(left / 12 * YEAR);
  }
  function winterYear() {
    const yrs = (tick / SEASON_LEN + SEASON_OFF) / 4;
    return Math.floor(yrs + 5 / 12);
  }
  function winterSeverity() {
    const h = (((cfg.seed | 0) * 2654435761) ^ (winterYear() * 40503 + 977)) >>> 0;
    return (0.55 + (h % 1000) / 1000 * 0.9) * (cfg.snowFactor !== undefined ? cfg.snowFactor : 1);
  }
  function snowBase() {
    const m = monthNow();
    let d = 0;
    if (m >= 10.6) d = (m - 10.6) / 1.4 * 0.3;
    else if (m < 2.2) d = 0.3 + m / 2.2 * 0.35;
    else if (m < 3.4) d = 0.65 * (1 - (m - 2.2) / 1.2);
    return d * winterSeverity() * Math.max(0, Math.min(2, 1 - 0.1 * WARM));
  }
  let snowNowBase = 0;
  function snowAt(x, y) {
    if (snowNowBase <= 0) return 0;
    const t = terrain[tileAt(x, y)];
    const f = t === MEADOW ? 1 : t === MARSH ? 0.85 : t === FOREST ? 0.5 : t === ROCK ? 0.35 : 0.4;
    return snowNowBase * f;
  }
  function sinkOf(i) {
    const spec = sp[aSp[i]];
    if (!spec.snowLeg || snowNowBase <= 0 || spec.flies || spec.aquatic) return 0;
    const tS = tileAt(aX[i], aY[i]);
    if (wetT(tS)) return 0;
    let foot = spec.snowFoot;
    if (iceT[tS]) foot *= 0.45;
    if (aPack[i] >= 0 && spec.social === 'pack') foot *= 0.65;
    return Math.min(1.2, snowAt(aX[i], aY[i]) * foot / spec.snowLeg);
  }
  function growthNow(season) {
    const p = seasonPhase();
    const blend = p < 0.25 ? 0.5 - p * 2 : p > 0.75 ? (p - 0.75) * 2 : 0;
    const other = p < 0.25 ? (season + 3) % 4 : (season + 1) % 4;
    return SEASON_GROW[season] * (1 - blend) + SEASON_GROW[other] * blend;
  }
  const yearIndex = function () { return Math.floor(tick / (cfg.ticksPerDay * cfg.daysPerSeason * 4)); };
  const dayIndex = function () { return Math.floor(tick / cfg.ticksPerDay); };

  const events = []; let evSeq = 0;
  function pushEvent(text, x, y, kind) {
    events.push({ tick: tick, text: text, x: x, y: y, kind: kind || 'info', seq: ++evSeq });
    if (events.length > 80) events.shift();
  }
  const starved = new Int32Array(NSP), oldAge = new Int32Array(NSP);
  const killMatrix = new Float32Array(NSP * NSP), killTotal = new Int32Array(NSP * NSP);
  let births = 0, deaths = 0;
  const extinct = new Uint8Array(NSP);
  const history = [];

  function tileAt(x, y) {
    const tx = Math.min(W - 1, Math.max(0, x | 0)), ty = Math.min(H - 1, Math.max(0, y | 0));
    return ty * W + tx;
  }
  function inCover(i) { return TERRAIN_COVER[terrain[tileAt(aX[i], aY[i])]] === 1; }
  function waterLine(s, x0, y0, x1, y1) {
    const d = Math.hypot(x1 - x0, y1 - y0), n = Math.ceil(d / 0.5);
    for (let k = 1; k <= n; k++) if (!passable(s, x0 + (x1 - x0) * k / n, y0 + (y1 - y0) * k / n)) return false;
    return true;
  }
  function passable(s, x, y) {
    if (x < 0.6 || y < 0.6 || x > W - 0.6 || y > H - 0.6) return false;
    const t = terrain[tileAt(x, y)];
    if (sp[s].aquatic) {
      if (t !== WATER) return false;
      const m = 0.34, q = 0.24;
      return terrain[tileAt(x - m, y)] === WATER && terrain[tileAt(x + m, y)] === WATER &&
             terrain[tileAt(x, y - m)] === WATER && terrain[tileAt(x, y + m)] === WATER &&
             terrain[tileAt(x - q, y - q)] === WATER && terrain[tileAt(x + q, y - q)] === WATER &&
             terrain[tileAt(x - q, y + q)] === WATER && terrain[tileAt(x + q, y + q)] === WATER;
    }
    if (t === WATER) return sp[s].swims || sp[s].flies || ford[tileAt(x, y)] === 1 || iceT[tileAt(x, y)] === 1;
    return true;
  }
  function ageFrac(i) { const m = sp[aSp[i]].mature; return m <= 0 ? 1 : Math.min(1, aAge[i] / m); }
  function isYoung(i) { return aAge[i] < sp[aSp[i]].mature; }

  function scaleOf(spec) {
    return cfg.startScale && cfg.startScale[spec.key] !== undefined ? cfg.startScale[spec.key] : 1;
  }
  function startWant(spec) { return Math.round(spec.start * scaleOf(spec)); }
  (function () {
    for (let s = 0; s < NSP; s++) {
      const spec = sp[s];
      if (spec.eggWinter && (seasonIndex() === 3 || seasonIndex() === 2)) {
        eggBank[s] = startWant(spec);
        continue;
      }
      let placed = 0, tries = 0, pk = 0, inPack = 0;
      let seedX = 0, seedY = 0, haveSeed = false;
      const want0 = startWant(spec);
      if (spec.ambush && spec.aquatic) countLakes(s);
      while (placed < want0 && tries < Math.max(1, want0) * 400) {
        tries++;
        let x, y;
        if (spec.group > 0 && haveSeed && inPack < spec.group) {
          x = seedX + rngL.range(-3.5, 3.5); y = seedY + rngL.range(-3.5, 3.5);
        } else { x = rngL.range(1, W - 1); y = rngL.range(1, H - 1); haveSeed = false; }
        if (x < 1 || y < 1 || x > W - 1 || y > H - 1) continue;
        if (!passable(s, x, y)) continue;
        const t = terrain[tileAt(x, y)];
        if (t === WATER && !spec.aquatic && !spec.flies && !spec.waterSafe) continue;
        if (spec.aquatic && !(spec.wkindMask & (1 << wkind[tileAt(x, y)]))) continue;
        if (spec.aquatic) {
          const lk = lakeId[tileAt(x, y)];
          if (lk < 0) continue;
          const need = spec.ambush ? Math.min(400, 3 * waterTiles / Math.max(1, spec.cap)) : 3 * waterTiles / Math.max(1, spec.cap);
          if (lakeSize[lk] < need) continue;
          if (spec.ambush) { if (lakePike[lk] + 1 > lakeFood[lk] / FOOD_PER_PIKE) continue; lakePike[lk]++; }
        }
        if (!spec.flies && !(spec.homeMask & (1 << t)) && rngL.next() > 0.2) continue;
        if (spec.group > 0 && !haveSeed) { seedX = x; seedY = y; haveSeed = true; inPack = 0; pk++; }
        spawnWhy = 2;
        spawn(s, x, y, spec.maxE * rngL.range(0.6, 0.95), rngL.range(spec.mature * 0.5, spec.lifespan * 0.82),
              spec.group > 0 ? pk : -1);
        spawnWhy = 0;
        placed++;
        if (spec.group > 0) { inPack++; if (inPack >= spec.group) haveSeed = false; }
      }
      packCount[s] = pk;
    }
  })();

  (function () {
    const START = { deer: [10.6, 0.85], moose: [9.1, 0.8], bear: [-1, 0.5] };
    for (let i = 0; i <= hiIndex; i++) {
      if (!aAlive[i] || aSex[i] !== 0 || isYoung(i) || aPreg[i] > 0) continue;
      const spec = sp[aSp[i]], st = START[spec.key];
      if (!st || scaleOf(spec) === 0 || rngL.next() > st[1]) continue;
      if (spec.implant) { aPreg[i] = spec.implant.birthMonth / 12 * YEAR * rngL.range(0.85, 1.15); aImplanted[i] = 1; }
      else aPreg[i] = Math.max(YEAR * 0.05, spec.gestation - (12 - st[0]) / 12 * YEAR + rngL.range(-0.03, 0.03) * YEAR);
      aPregN[i] = Math.max(1, Math.round(rngL.range(spec.litter[0], spec.litter[1] + 0.99)));
      pregCount[aSp[i]]++;
    }
  })();
  rebuildForage();
  if (cfg.disease !== false) seedDisease();

  let seenThreat = -1, seenDanger = -1;
  let headDown = false;
  let obsHx = 1, obsHy = 0, obsWx = 1, obsWy = 0, obsVis2 = 0, obsHear = 0, obsHear2 = 0,
      obsScent = 0, obsScent2 = 0, obsCosFov = -1, obsWinter = false;
  function senseSetup(i, spec) {
    obsHx = Math.cos(aHead[i]); obsHy = Math.sin(aHead[i]);
    headDown = (aState[i] === GRAZE || aState[i] === DRINK) && aPose[i] === 1;
    obsWx = Math.cos(windAng); obsWy = Math.sin(windAng);
    const vis = spec.vision * gSense[i] * (headDown ? 0.4 : 1) * (1 - 0.5 * aInj[i * INJ + I_EYE]) * (1 - 0.9 * aCond[i * NCOND + C_BLIND]);
    obsVis2 = vis * vis;
    obsHear = spec.vision * (spec.hearing || 1) * (1 + 0.3 * aCond[i * NCOND + C_BLIND]); obsHear2 = obsHear * obsHear;
    obsScent = spec.scentRange; obsScent2 = obsScent * obsScent;
    obsCosFov = headDown ? 0.78 : spec.cosHalfFov;
    const reared = spec.rears && aPose[i] === 5;
    if (reared) { obsVis2 *= 2.1; obsScent *= 1.5; obsScent2 = obsScent * obsScent; }
    obsWinter = seasonIndex() === 3;
  }

  function senseStrength(i, spec, j) {
    const dx = aX[j] - aX[i], dy = aY[j] - aY[i];
    const d2 = dx * dx + dy * dy;
    if (d2 < 0.25) return 1;
    const d = Math.sqrt(d2);
    const other = sp[aSp[j]];
    let best = 0;

    if (d2 < obsVis2) {
      if ((dx * obsHx + dy * obsHy) / d >= obsCosFov) {
        let v = 1 - d / spec.vision;
        const hidden = inCover(j) && !other.flies;
        if (hidden) v *= 0.35;
        v *= 1 - (other.stealth || 0) * (hidden ? 0.9 : 0.45);
        if (aState[j] === REST || (aState[j] === WARY && other.freezes)) v *= 0.6;
        if (other.hides && aAge[j] < other.mature * 0.22) v *= 0.12;
        if (aMother[j] >= 0 && aDenX[aMother[j]] >= 0 && inDen(j) && Math.abs(aX[j] - aDenX[aMother[j]]) < 1.2 && Math.abs(aY[j] - aDenY[aMother[j]]) < 1.2) v = 0;
        if (other.whiteInWinter && obsWinter) v *= 0.3;
        if (v > best) best = v;
      }
    }

    if (d2 < obsHear2) {
      const noise = aSpeed[j] / Math.max(0.5, other.run);
      let v = (1 - d / obsHear) * (0.12 + 1.3 * noise);
      if (TERRAIN_COVER[terrain[tileAt(aX[j], aY[j])]]) v *= 0.7;
      if (isHiding(j, other)) v *= 0.3;
      if (v > best) best = v;
    }

    if (spec.smell > 0.02 && d2 < obsScent2) {
      const align = (dx * obsWx + dy * obsWy) / d;
      if (align > 0) {
        let v = (1 - d / obsScent) * align * spec.smell *
                  (0.45 + 0.55 * Math.min(1, massOf(j) / 300));
        if (isHiding(j, other)) v *= 0.15;
        if (v > best) best = v;
      }
    }
    return best;
  }

  function lookAround(i, spec) {
    seenThreat = -1; seenDanger = -1;
    const pmask = PREDATOR_MASK[aSp[i]], dmask = DANGER_MASK[aSp[i]];
    if (!dmask && !pmask) return;
    const flee = spec.fleeRange, wary = spec.wary * (2 - gBold[i]);
    const r = Math.min(22, Math.max(flee * 1.5, Math.max(wary, spec.scentRange * 0.5)));
    if (r <= 0) return;
    senseSetup(i, spec);
    const n = neighbours(aX[i], aY[i], r, scratch);
    let bestScore = 1e9, bestD = 1e9;
    for (let k = 0; k < n; k++) {
      const j = scratch[k];
      if (!aAlive[j] || j === i) continue;
      const js = aSp[j], bit = 1 << js;
      if (!(dmask & bit)) continue;
      const dx = aX[j] - aX[i], dy = aY[j] - aY[i], d2 = dx * dx + dy * dy;
      const other = sp[js];
      const sense = senseStrength(i, spec, j);
      if (sense <= 0.06) continue;
      if (spec.flies && d2 < 14 && sense > 0.18 && d2 + 50 < bestScore) {
        bestScore = d2 + 50; seenThreat = j;
      }
      if (aDigest[j] > 0) continue;
      if ((pmask & bit) && flee > 0 && d2 < flee * flee * 2.2) {
        const d = Math.sqrt(d2);
        if (aState[j] === HUNT && aTarget[j] === i) {
          const loud = aSpeed[j] > other.walk * 1.2 && d < flee * 1.2;
          const sitTight = spec.freezes && d > flee * 0.45 && !(aSpeed[j] > other.walk * 1.6 && d < flee);
          if (sitTight) { if (d2 < bestD) { bestD = d2; seenDanger = j; } }
          else if ((sense > 0.12 || loud) && d < bestScore) { bestScore = d; seenThreat = j; }
        } else {
          const toX = aX[i] - aX[j], toY = aY[i] - aY[j];
          const closing = (toX * Math.cos(aHead[j]) + toY * Math.sin(aHead[j])) > 0;
          const fid = spec.panic * (closing ? 1.45 : 1) * (spec.freezes ? 0.45 : 1);
          if (d < fid && sense > 0.2 && d + 100 < bestScore) { bestScore = d + 100; seenThreat = j; }
        }
      }
      if (spec.climbs && (js === SPK.wolf || js === SPK.bear) && d2 < 17 && sense > 0.08 && d2 + 100 < bestScore) {
        bestScore = d2 + 100; seenThreat = j;
      }
      if (wary > 0 && aState[j] !== REST && sense > 0.07 && d2 < bestD) { bestD = d2; seenDanger = j; }
    }
  }

  function nearestDanger(i, spec) {
    const mask = DANGER_MASK[aSp[i]];
    if (!mask || spec.wary <= 0) return -1;
    const r = spec.wary, n = neighbours(aX[i], aY[i], r, scratch);
    let best = -1, bestD = 1e9;
    for (let k = 0; k < n; k++) {
      const j = scratch[k];
      if (!aAlive[j] || j === i || !(mask & (1 << aSp[j]))) continue;
      if (aDigest[j] > 0 || aState[j] === REST) continue;
      const seen = Math.min(r, sp[aSp[j]].notice * 1.7 + 2);
      if (inCover(j) && !sp[aSp[j]].flies) continue;
      const dx = aX[j] - aX[i], dy = aY[j] - aY[i], d2 = dx * dx + dy * dy;
      if (d2 > seen * seen || d2 >= bestD) continue;
      bestD = d2; best = j;
    }
    return best;
  }

  function outrankedAt(i, x, y, c) {
    const spec = sp[aSp[i]];
    const reach = spec.flies ? 2.2 : 4.0;
    const n = neighbours(x, y, 4.0, scratch);
    let kin = 0;
    for (let k = 0; k < n; k++) {
      const j = scratch[k];
      if (j !== i && aAlive[j] && aSp[j] === aSp[i]) kin++;
    }
    const mine = CARRION_RANK[aSp[i]] * (1 + 0.5 * Math.min(4, kin));
    for (let k = 0; k < n; k++) {
      const j = scratch[k];
      if (!aAlive[j] || j === i || !sp[aSp[j]].carn) continue;
      if (sp[aSp[i]].flies) return false;
      if (aSp[j] === aSp[i]) {
        if (isYoung(i) && (aMother[i] === j || (aPack[i] >= 0 && aPack[i] === aPack[j]))) continue;
        if (aPack[i] >= 0 && aPack[i] === aPack[j] && c !== undefined && c >= 0 && cE[c] > 25) continue;
        const mine = standing(i) * (aRole[i] === 0 ? 1.35 : aRole[i] === 2 ? 0.6 : 1);
        const theirs = standing(j) * (aRole[j] === 0 ? 1.35 : aRole[j] === 2 ? 0.6 : 1);
        if (theirs > mine * 1.2) {
          const ddx = aX[j] - x, ddy = aY[j] - y;
          if (ddx * ddx + ddy * ddy < 9) return true;
        }
        continue;
      }
      if (CARRION_RANK[aSp[j]] > mine * 1.45) {
        const dx = aX[j] - x, dy = aY[j] - y;
        if (dx * dx + dy * dy < reach * reach) return true;
      }
    }
    return false;
  }

  function bestPrey(i, spec, light) {
    if (!spec.prey.length) return -1;
    let r = spec.vision * (spec.flies ? 1 : (0.55 + 0.45 * light));
    if (spec.pursuit > 0) r = Math.min(r, spec.ambush ? spec.vision * 0.85 : spec.pursuit);
    senseSetup(i, spec);
    const n = neighbours(aX[i], aY[i], r, scratch);
    let best = -1, bestScore = 0;
    for (let k = 0; k < n; k++) {
      const j = scratch[k];
      if (!aAlive[j] || j === i) continue;
      const ps = aSp[j], idx = spec.prey.indexOf(ps);
      if (idx < 0) continue;
      if (sp[ps].winterSleep && (denned(j) || (isYoung(j) && aMother[j] >= 0 && aAlive[aMother[j]] && denned(aMother[j])))) continue;
      const dx = aX[j] - aX[i], dy = aY[j] - aY[i], d = Math.sqrt(dx * dx + dy * dy);
      if (d > r) continue;
      if (!spec.aquatic && sp[ps].aquatic) {
        const tf = tileAt(aX[j], aY[j]);
        if (iceT[tf]) continue;
        if (spec.flies) { if (aSurf[j] <= 0 && (deep[tf] || shoreDist[tf] > 1)) continue; }
        else if (deep[tf] || shoreDist[tf] > 2) continue;
      }
      let visible = senseStrength(i, spec, j) * camo(j) * (spec.keen && spec.keen[ps] ? spec.keen[ps] : 1);
      const nAll = ps === HARE ? pop[ps] + hareFieldTotal : pop[ps];
      if (sp[ps].refuge) visible *= 0.3 + 0.7 * Math.min(1, nAll / (sp[ps].cap * 0.1));
      if (visible < 0.08) continue;
      if (aNest[j] >= 0 && isYoung(j) && sp[ps].nests) continue;
      if (aQuitT[i] > 0 && (aId[j] === aQuitId[i] || (aMother[j] >= 0 && aId[aMother[j]] === aQuitId[i]))) continue;
      let calfBonus = 1;
      if (spec.calfSeeker && (ps === SPK.moose || ps === SPK.deer)) {
        if (aAge[j] < YEAR * 0.11) calfBonus = ps === SPK.moose ? 40 : 18;
        else if (!isYoung(j) && (aSex[i] !== 1 || health(j) > 0.5 || isYoung(i))) continue;
      }
      if (spec.social === 'pack') {
        const force = (aPack[i] >= 0 && aPack[i] < PACKS) ? Math.max(1, PACKN[aPack[i]]) : 1;
        if (force < Math.round(massOf(j) / (massOf(i) * 2.6))) continue;
      }
      const ageF = bodyAge(j);
      const frail = (isYoung(j) ? 2.1 : 1) * (1 + aHurt[j] * 2.6) *
                    (ageF > 0.7 ? 1 + (ageF - 0.7) * 2.2 : 1) *
                    (aE[j] < sp[ps].maxE * 0.35 ? 1.35 : 1);
      const youngBonus = frail;
      const catchable = Math.max(0.1, Math.min(1.2, spec.run / (sp[ps].run * (isYoung(j) ? 0.6 : 1))));
      const want = spec.preyW[idx] === undefined ? 1 : spec.preyW[idx];
      if (sp[ps].standsToLone && spec.social === 'pack' && countNear(aX[i], aY[i], 9, aSp[i]) < 3) continue;
      const abund = nAll / Math.max(1, sp[ps].cap);
      const switchF = sp[ps].waterSafe ? Math.min(1, abund * abund) : Math.min(1, 0.15 + abund / 0.35);
      const score = (sp[ps].bodyE / (d + 1.5)) * visible * catchable * catchable * want * youngBonus * switchF * calfBonus;
      if (score > bestScore) { bestScore = score; best = j; }
    }
    return best;
  }

  const KMAX = 900;
  const kX = new Float32Array(KMAX), kY = new Float32Array(KMAX), kE = new Float32Array(KMAX);
  const kOwn = new Int32Array(KMAX), kSp = new Int8Array(KMAX).fill(-1), kT = new Float64Array(KMAX);
  let kNext = 0, cacheMade = 0, cacheTaken = 0, cacheStolen = 0;
  function makeCache(i, x, y, e) {
    let k = -1;
    for (let q = 0; q < KMAX; q++) { const t = (kNext + q) % KMAX; if (kE[t] <= 0) { k = t; break; } }
    if (k < 0) k = kNext;
    kNext = (k + 1) % KMAX;
    kX[k] = x; kY[k] = y; kE[k] = e; kOwn[k] = aId[i]; kSp[k] = aSp[i]; kT[k] = tick;
    cacheMade++;
    return k;
  }
  function cacheSpot(i, spec) {
    const R0 = spec.flies ? 8 : 4, R1 = spec.flies ? 30 : spec.packMax ? 22 : 16;
    for (let tries = 0; tries < 12; tries++) {
      const a = rngL.range(0, 6.2831853), r = rngL.range(R0, R1);
      const x = aX[i] + Math.cos(a) * r, y = aY[i] + Math.sin(a) * r;
      if (x < 2 || y < 2 || x > W - 2 || y > H - 2) continue;
      const t = tileAt(x, y);
      if (terrain[t] === WATER) continue;
      aTX[i] = x; aTY[i] = y; return true;
    }
    return false;
  }
  function bestCache(i, spec) {
    let best = -1, bs = 0;
    const smellR = 2.5 + (spec.smell || 0.5) * 3;
    for (let k = 0; k < KMAX; k++) {
      if (kE[k] <= 0.5) continue;
      const dx = kX[k] - aX[i], dy = kY[k] - aY[i], d = Math.sqrt(dx * dx + dy * dy);
      const mine = kOwn[k] === aId[i];
      if (mine ? d > 70 : d > smellR) continue;
      if (!mine && kSp[k] === aSp[i] && !spec.flies && rngL.next() < 0.8) continue;
      const sc = kE[k] / (d + 3) * (mine ? 1 : 0.6);
      if (sc > bs) { bs = sc; best = k; }
    }
    return best;
  }
  function cacheTick() {
    const tC = airTemp(), warm = Math.max(0, tC) / 15;
    for (let k = 0; k < KMAX; k++) {
      if (kE[k] <= 0) continue;
      kE[k] -= kE[k] * 0.012 * warm;
      if (kE[k] < 0.5 || tick - kT[k] > YEAR * 0.35) kE[k] = 0;
    }
  }
  const cCover = new Float32Array(CMAX), cDragged = new Uint8Array(CMAX);
  function inCoverAt(x, y) {
    const t = terrain[tileAt(x, y)];
    return t === FOREST || nearestTree(x, y, 2.2) >= 0;
  }
  function coverPoint(i, c) {
    for (let r = 2; r <= 14; r += 2) for (let k = 0; k < 10; k++) {
      const a = rngL.range(0, 6.2831853), x = cX[c] + Math.cos(a) * r, y = cY[c] + Math.sin(a) * r;
      if (x < 2 || y < 2 || x > W - 2 || y > H - 2 || terrain[tileAt(x, y)] === WATER) continue;
      if (inCoverAt(x, y)) { aTX[i] = x; aTY[i] = y; return true; }
    }
    return false;
  }
  function bestCarcass(i, spec) {
    if (!spec.eats.carrion) return -1;
    const r = spec.vision * (spec.flies ? 5 : 1);
    let best = -1, bestScore = 0;
    const worth = Math.min(spec.maxE * (spec.scavenger ? 0.03 : 0.12), spec.scavenger ? 12 : 30);
    for (let c = 0; c < CMAX; c++) {
      if (!cAlive[c] || (cE[c] - boneOf(c, spec)) * (spec.meatF || 1) < worth) continue;
      if (aShooed[i] === c && aShooT[i] > 0) continue;
      if (spec.aquatic && terrain[tileAt(cX[c], cY[c])] !== WATER) continue;
      const dx = cX[c] - aX[i], dy = cY[c] - aY[i], d = Math.sqrt(dx * dx + dy * dy);
      if (d > r) continue;
      if (spec.flies && cCover[c] > 0.5 && d > 3) continue;
      const score = cE[c] / (d + 2);
      if (score > bestScore) { bestScore = score; best = c; }
    }
    return best;
  }

  const EMPTY = [];
  const RING = 32, RINGX = new Float32Array(RING), RINGY = new Float32Array(RING);
  for (let k = 0; k < RING; k++) {
    const a = k / RING * 6.2831853;
    RINGX[k] = Math.cos(a); RINGY[k] = Math.sin(a);
  }
  const plantTarget = { x: 0, y: 0 };
  function bestPlant(i, spec, out) {
    const s = aSp[i], r = Math.min(4, spec.vision);
    let bx = -1, by = -1, bestV = 0;
    if (spec.eats.grass) {
      const here = tileAt(aX[i], aY[i]);
      const ssn = seasonIndex();
      const wet = function (t) { return terrain[t] === WATER && !spec.aquatic && !(spec.lakeSwimmer && ssn !== 3 && shoreDist[t] <= 2); };
      if (grass[here] > 0.22 && !wet(here)) { bestV = grass[here] / 1.5; bx = (aX[i] | 0) + 0.5; by = (aY[i] | 0) + 0.5; }
      if (grass[here] > 0.45 && !wet(here)) { out.x = bx; out.y = by; return true; }
      for (let k = 0; k < 7; k++) {
        const ri = rngL.int(RING), dist = Math.sqrt(rngL.next()) * r;
        const x = aX[i] + RINGX[ri] * dist, y = aY[i] + RINGY[ri] * dist;
        if (!passable(s, x, y)) continue;
        const tg = tileAt(x, y);
        if (wet(tg)) continue;
        const g = grass[tg];
        if (g < 0.22) continue;
        const v = g / (dist * 1.9 + 1.5);
        if (v > bestV) { bestV = v; bx = (x | 0) + 0.5; by = (y | 0) + 0.5; }
      }
    }
    if (spec.eats.berries) {
      const cx0 = Math.max(0, ((aX[i] - r) / BCELL) | 0), cx1 = Math.min(BW - 1, ((aX[i] + r) / BCELL) | 0);
      const cy0 = Math.max(0, ((aY[i] - r) / BCELL) | 0), cy1 = Math.min(BH - 1, ((aY[i] + r) / BCELL) | 0);
      for (let cy = cy0; cy <= cy1; cy++) for (let cx = cx0; cx <= cx1; cx++) {
      const list = bushCell[cy * BW + cx];
      if (!list) continue;
      for (let q = 0; q < list.length; q++) {
        const b = list[q];
        if (bushN[b] <= 0) continue;
        const dx = bushX[b] - aX[i], dy = bushY[b] - aY[i];
        const d = Math.sqrt(dx * dx + dy * dy);
        if (d > r) continue;
        const v = (cfg.berryEnergy * 1.1) / (d * 1.9 + 1.5) / cfg.grassEnergy * 6;
        if (v > bestV) { bestV = v; bx = bushX[b]; by = bushY[b]; }
      }
      }
    }
    if (bx < 0) return false;
    out.x = bx; out.y = by; return true;
  }

  function keepsCompanyWith(i, j, spec, season) {
    if (aSp[j] !== aSp[i]) return false;
    if (spec.social === 'pack') return aPack[j] === aPack[i];
    if (spec.segregate) {
      const rut = (spec.breedMask & (1 << season)) !== 0;
      if (rut) return aSex[i] !== aSex[j] || aSex[i] === 0;
      if (aSex[i] !== aSex[j]) {
        return (isYoung(j) && aMother[j] === i) || (isYoung(i) && aMother[i] === j);
      }
    }
    return true;
  }

  const grp = { x: 0, y: 0, n: 0, near: 0, hx: 0, hy: 0, sx: 0, sy: 0, lead: -1 };
  let grpFor = -1, grpTick = -1, grpOk = false;
  const GRPN = 9, grpMem = new Float32Array(MAX * GRPN), grpAt = new Int32Array(MAX).fill(-99);
  function groupSense(i, spec, season) {
    if (grpFor === i && grpTick === tick) return grpOk;
    grpFor = i; grpTick = tick;
    const o = i * GRPN;
    if (tick - grpAt[i] < 3 && tick >= grpAt[i]) {
      grp.x = grpMem[o]; grp.y = grpMem[o + 1]; grp.n = grpMem[o + 2]; grp.near = grpMem[o + 3];
      grp.hx = grpMem[o + 4]; grp.hy = grpMem[o + 5]; grp.sx = grpMem[o + 6]; grp.sy = grpMem[o + 7];
      grp.lead = grpMem[o + 8];
      grpOk = grp.n > 0 || grp.lead >= 0 ? grpOkMem[i] === 1 : grpOkMem[i] === 1;
      return grpOk;
    }
    grpOk = groupSenseRaw(i, spec, season);
    grpMem[o] = grp.x; grpMem[o + 1] = grp.y; grpMem[o + 2] = grp.n; grpMem[o + 3] = grp.near;
    grpMem[o + 4] = grp.hx; grpMem[o + 5] = grp.hy; grpMem[o + 6] = grp.sx; grpMem[o + 7] = grp.sy;
    grpMem[o + 8] = grp.lead; grpOkMem[i] = grpOk ? 1 : 0; grpAt[i] = tick;
    return grpOk;
  }
  const grpOkMem = new Uint8Array(MAX);
  function groupSenseRaw(i, spec, season) {
    grp.x = 0; grp.y = 0; grp.n = 0; grp.near = 0;
    grp.hx = 0; grp.hy = 0; grp.sx = 0; grp.sy = 0; grp.lead = -1;
    const r = spec.group > 0 ? (spec.social === 'pack' ? 24 : 13) : 0;
    if (!r) return false;
    const rut = spec.segregate && (spec.breedMask & (1 << season)) !== 0;
    if (rut && spec.segregate && aSex[i] === 1 && !isYoung(i)) return false;
    const n = neighbours(aX[i], aY[i], r, scratch);
    let bestRank = -1;
    for (let k = 0; k < n; k++) {
      const j = scratch[k];
      if (!aAlive[j] || j === i) continue;
      if (!keepsCompanyWith(i, j, spec, season)) continue;
      const dx = aX[j] - aX[i], dy = aY[j] - aY[i], d2 = dx * dx + dy * dy;
      if (d2 > r * r) continue;
      grp.x += aX[j]; grp.y += aY[j]; grp.n++;
      grp.hx += Math.cos(aHead[j]); grp.hy += Math.sin(aHead[j]);
      if (d2 < 6.5) {
        const d = Math.sqrt(d2) || 0.001;
        grp.sx -= dx / d / d; grp.sy -= dy / d / d;
        if (d2 < 2.2) grp.near++;
      }
      const rank = aAge[j] * (aSex[j] ? 1.05 : 1.1) * massOf(j);
      if (rank > bestRank) { bestRank = rank; grp.lead = j; }
    }
    if (!grp.n) return false;
    grp.x /= grp.n; grp.y /= grp.n;
    return true;
  }

  function groupCeiling(spec, season) {
    const base = spec.groupMax || spec.group || 0;
    if (!base) return 0;
    if (season === 3 && spec.yards) return base * 4;
    return base;
  }
  function groupCentre(i, spec) { return groupSense(i, spec, seasonIndex()); }

  function pickPerch(i, spec) {
    if (spec.nests && aNest[i] >= 0 && nestChicks[aNest[i]] > 0 && nestOk(aNest[i]) && aE[i] > spec.maxE * 0.3) { aTX[i] = nestX[aNest[i]]; aTY[i] = nestY[aNest[i]]; return; }
    let bx = -1, by = -1, bd = 1e9;
    for (let k = 0; k < 50; k++) {
      const ang = rngL.next() * 6.2831853, dist = 1 + rngL.next() * 26;
      const x = aX[i] + Math.cos(ang) * dist, y = aY[i] + Math.sin(ang) * dist;
      if (x < 1 || y < 1 || x > W - 1 || y > H - 1) continue;
      const t = terrain[tileAt(x, y)];
      if (t === WATER) continue;
      if (spec.homeMask && !(spec.homeMask & (1 << t))) continue;
      if (spec.pirate && waterDist[tileAt(x, y)] > 3) continue;
      if (dist < bd) { bd = dist; bx = x; by = y; }
    }
    aTX[i] = bx; aTY[i] = by;
  }

  function headHome(i, spec) {
    aIntent[i] = 6;
    aTX[i] = -1;
    if (spec.flies || !spec.homeMask) return;
    const here = terrain[tileAt(aX[i], aY[i])];
    if (spec.homeMask & (1 << here)) return;
    let bx = -1, by = -1, bd = 1e9;
    for (let k = 0; k < 12; k++) {
      const ang = rngL.next() * 6.2831853, dist = 2 + rngL.next() * 11;
      const x = aX[i] + Math.cos(ang) * dist, y = aY[i] + Math.sin(ang) * dist;
      if (!passable(aSp[i], x, y)) continue;
      if (!(spec.homeMask & (1 << terrain[tileAt(x, y)]))) continue;
      if (dist < bd) { bd = dist; bx = x; by = y; }
    }
    if (bx >= 0) { aTX[i] = bx; aTY[i] = by; }
  }

  function isAwake(spec, light) {
    if (spec.key === 'fox' || spec.key === 'wolf') return light < 0.62;
    if (spec.key === 'rabbit' || spec.key === 'deer' || spec.key === 'moose')
      return light > 0.22 && light < 0.88;
    return light > 0.38;
  }

  const DO_WANDER = 0, DO_FLEE = 1, DO_WARY = 2, DO_DRINK = 3, DO_FEED = 4, DO_REST = 5,
        DO_MATE = 6, DO_FOLLOW = 7, DO_DEFEND = 8, DO_EVICT = 9, DO_PATROL = 10;

  function think(i, light, season) {
    const s = aSp[i], spec = sp[s];
    const wasState = aState[i], wasTarget = aTarget[i], wasCarc = aCarc[i];
    if (!spec.aquatic && !spec.flies && (spec.prey.length || spec.herb)) noteVisit(i);
    aTarget[i] = -1; aCarc[i] = -1;
    const e = aE[i] / spec.maxE;
    const starving = e < 0.28;

    if (aLoad[i] >= 0) { aState[i] = CARRY; return; }
    if (aTreed[i] > 0) {
      aTreed[i] -= 4;
      let watch = false;
      const nW = neighbours(aX[i], aY[i], 5, scratch2);
      for (let k = 0; k < nW; k++) {
        const j = scratch2[k];
        if (!aAlive[j] || (aSp[j] !== SPK.wolf && aSp[j] !== SPK.bear) || aState[j] === REST || denned(j)) continue;
        watch = true; break;
      }
      if (watch && !(aThirst[i] > 1 || aE[i] < spec.maxE * 0.2)) aTreed[i] = Math.max(aTreed[i], 90);
      aState[i] = REST; aTX[i] = -1; aSpeed[i] = 0;
      return;
    }
    if (aClimb[i] >= 0) {
      const b = aClimb[i];
      if (trDown[b] || (trX[b] - aX[i]) ** 2 + (trY[b] - aY[i]) ** 2 > 150) aClimb[i] = -1;
      else { aState[i] = FLEE; aTarget[i] = wasTarget; return; }
    }

    if (aHold[i] > 0 && aStress[i] < 0.06 && aThirst[i] < 0.8 &&
        (wasState === REST || wasState === GROOM || wasState === GRAZE ||
         wasState === DRINK || wasState === FOLLOW) &&
        (((i + tick) & 1) !== 0)) {
      aState[i] = wasState; aTarget[i] = wasTarget; aCarc[i] = wasCarc;
      return;
    }

    lookAround(i, spec);
    let threat = seenThreat, danger = seenDanger;

    const load = (threat >= 0 ? 0.055 : 0) + (danger >= 0 ? 0.02 : 0) + (starving ? 0.012 : 0);
    aStress[i] = Math.max(0, Math.min(1, aStress[i] + (load > 0 ? load : -0.0045)));
    const stress = aStress[i];

    if (aJam[i] > 60) {
      if (aTree[i] >= 0) trBadUntil[aTree[i]] = tick + cfg.ticksPerDay * 3;
      aJam[i] = 0; aWallT[i] = 0; aHold[i] = 0; aTX[i] = -1; aTarget[i] = -1; aTree[i] = -1; aDam[i] = -1;
    }

    if (threat < 0 && wasState === EVICT && wasTarget >= 0 && aAlive[wasTarget] && aThirst[i] < 1.0) {
      aState[i] = EVICT; aTarget[i] = wasTarget; return;
    }
    if (threat < 0 && danger < 0 && aHold[i] > 0 && (wasState === DRINK || aThirst[i] < 0.7) &&
        !(spec.ambush && wasState === REST && aDigest[i] <= 0)) {
      aState[i] = wasState; aTarget[i] = wasTarget; aCarc[i] = wasCarc;
      return;
    }
    prevMate = (wasState === WANDER && aIntent[i] === 2) ? aMateT[i] : -1;
    aIntent[i] = 0; aMateT[i] = -1;

    const overWater = wetFor(tileAt(aX[i], aY[i]), spec);
    const cannotSettle = overWater && !spec.aquatic;
    const eating = wasState === GRAZE || wasState === SCAVENGE || wasState === HUNT;

    const gorging = spec.hyperphagia && (season === 1 || season === 2);

    let pick = DO_WANDER, best = 0.3;
    const held = aLastDo[i], heldFor = tick - aDoT[i];
    const stick = heldFor < COMMIT ? 0.6 : 0.25;
    function want(score, drive) { if (drive === held) score += stick; if (score > best) { best = score; pick = drive; } }

    if (isHiding(i, spec) && threat >= 0) { aState[i] = REST; aTX[i] = -1; aHold[i] = 180; return; }
    if (spec.waterSafe && overWater && threat >= 0 && !sp[aSp[threat]].aquatic) {
      if (danger < 0) danger = threat;
      threat = -1;
    }
    if (spec.aquatic) {
      if (aSurf[i] > 0) aSurf[i] -= 4;
      else {
        const tS = tileAt(aX[i], aY[i]);
        if (!iceT[tS]) {
          let p = 0.0018;
          if (light > 0.12 && light < 0.6) p *= 3.5;
          if (spec.key === 'smelt' && light < 0.4) p *= 1.8;
          if ((spec.key === 'trout' || spec.key === 'salmon') && season === 1) p *= 2.6;
          if (spec.key === 'pike') p *= 0.35;
          if (aE[i] < spec.maxE * 0.3 || aHurt[i] > 0.3) p *= 6;
          if (rngL.next() < p) aSurf[i] = 80 + rngL.next() * 260;
        }
      }
      if (threat >= 0 && !sp[aSp[threat]].aquatic) aSurf[i] = 0;
    }
    if (spec.aquatic && threat >= 0) {
      const j = threat;
      const dxT = aX[j] - aX[i], dyT = aY[j] - aY[i];
      const dT = Math.sqrt(dxT * dxT + dyT * dyT);
      const rushing = aPose[j] === 2 || aSpeed[j] > sp[aSp[j]].walk * 1.3;
      const coming = aState[j] === HUNT && rushing && (aTarget[j] === i || dT < spec.fleeRange * 0.8);
      if (!coming && dT > spec.fleeRange * 0.45) threat = -1;
    }
    if (spec.aquatic && danger >= 0 && sp[aSp[danger]].aquatic) {
      const j = danger;
      const rushing = aPose[j] === 2 || aSpeed[j] > sp[aSp[j]].walk * 1.3;
      const dxD = aX[j] - aX[i], dyD = aY[j] - aY[i];
      if (!(aState[j] === HUNT && rushing) && dxD * dxD + dyD * dyD > spec.fleeRange * spec.fleeRange * 0.2)
        danger = -1;
    }
    if (!spec.aquatic && threat >= 0 && aState[threat] !== HUNT && spec.fleeRange > 0) {
      const dxT = aX[threat] - aX[i], dyT = aY[threat] - aY[i];
      if (dxT * dxT + dyT * dyT > spec.fleeRange * spec.fleeRange) {
        if (danger < 0) danger = threat;
        threat = -1;
      }
    }
    if (spec.standsToLone) {
      const w = threat >= 0 ? threat : danger;
      if (w >= 0 && sp[aSp[w]].social === 'pack' && countNear(aX[i], aY[i], 10, aSp[w]) <= 1) {
        const dxW = aX[w] - aX[i], dyW = aY[w] - aY[i], dW = Math.sqrt(dxW * dxW + dyW * dyW);
        if (aState[w] === HUNT && aTarget[w] === i && dW < 4) { aDefend[i] = w; aDefT[i] = 150; }
        threat = -1;
        if (dW > 6) danger = danger === w ? -1 : danger;
      }
    }
    if (aSp[i] === SPK.moose && aWorm[i] >= 0.85 && !cannotSettle) { aState[i] = REST; aTX[i] = -1; aHold[i] = 120; return; }
    if (aTula[i] > 2 || (aSp[i] === SPK.moose && aWorm[i] > 0.7)) want(1.8, DO_REST);
    if (spec.standsAtBay && !isYoung(i)) {
      const foe = threat >= 0 ? threat : danger;
      if (foe >= 0 && aBayT[i] === 0 && sp[aSp[foe]].prey.indexOf(s) >= 0) {
        const dxF = aX[foe] - aX[i], dyF = aY[foe] - aY[i], dF = Math.sqrt(dxF * dxF + dyF * dyF);
        const coming = aState[foe] === HUNT && (aTarget[foe] === i || (aMother[aTarget[foe]] === i));
        let calf = false;
        if (aSex[i] === 0 && dF < 8) {
          const nC = neighbours(aX[i], aY[i], 8, scratch2);
          for (let k = 0; k < nC; k++) { const c2 = scratch2[k]; if (aAlive[c2] && aMother[c2] === i && isYoung(c2)) { calf = true; break; } }
        }
        if ((coming && dF < 9) || (calf && dF < 6)) {
          const fit = health(i) > 0.55 && aWorm[i] < 0.5 && bodyAge(i) < 0.75;
          const nerve = Math.max(0, Math.min(1, (gBold[i] - 0.6) / 0.85));
          const p = fit ? (calf ? 0.7 + 0.25 * nerve : 0.22 + 0.5 * nerve) : 0.08;
          if (rngL.next() < p) { aBayT[i] = 700; aDefend[i] = foe; aDefT[i] = 700; }
          else aBayT[i] = -500;
        }
      }
      if (aBayT[i] > 0 && aDefend[i] >= 0 && aAlive[aDefend[i]]) {
        if (threat === aDefend[i]) threat = -1;
        if (danger === aDefend[i]) danger = -1;
      }
    }
    if (aLocked[i]) {
      let other = -1;
      const nL = neighbours(aX[i], aY[i], 3, scratch2);
      for (let k = 0; k < nL; k++) { const j2 = scratch2[k]; if (j2 !== i && aAlive[j2] && aLocked[j2] && aSp[j2] === s) { other = j2; break; } }
      if (other < 0) aLocked[i] = 0;
      else { if (wasState !== EVICT) { aState[i] = DEFEND; aTarget[i] = other; aDefend[i] = other; aDefT[i] = 400; } else { aState[i] = EVICT; aTarget[i] = other; } return; }
    }
    if (spec.nests && aNest[i] >= 0 && tendNest(i, spec, e, threat)) return;
    if (spec.key === 'eagle' && season === 3 && e < 0.42 && !aDisperse[i] && !isYoung(i) &&
        !(aNest[i] >= 0 && nestEggs[aNest[i]] > 0)) {
      aDisperse[i] = 1;
      pushEvent('A hungry bald eagle flew south to find open water.', aX[i], aY[i], 'info');
    }
    if (aDisperse[i] && threat < 0 && (season !== 3 || spec.flies)) {
      const ex = aX[i] < W / 2 ? 1 : W - 2, ey = aY[i];
      if (Math.abs(aX[i] - ex) < 3) { kill(i, 'left the valley'); return; }
      aState[i] = WANDER; aTX[i] = ex; aTY[i] = ey; aHold[i] = 200; aIntent[i] = 11; return;
    }
    if (aTrip[i]) {
      const p = aPack[i];
      aTripT[i] += 4;
      if (p < 0 || p >= PACKS || (!aForay[i] && packTripX[p] < 0) || aTripT[i] > cfg.ticksPerDay * 2 || aPreg[i] > 0 && aPreg[i] < realDays(25)) { aTrip[i] = 0; aForay[i] = 0; }
      else if (threat < 0) {
        const ex = aForay[i] ? aExitX[i] : packTripX[p], ey = aForay[i] ? aExitY[i] : packTripY[p];
        const dx = ex - aX[i], dy = ey - aY[i];
        if (dx * dx + dy * dy < 6.25) { goAway(i, p); return; }
        aState[i] = WANDER; aTX[i] = ex; aTY[i] = ey; aHold[i] = 40; aIntent[i] = aForay[i] ? 13 : 12; aTarget[i] = -1; return;
      }
    }
    if (threat >= 0) want(100, DO_FLEE);
    if (aStam[i] < 0.08 && threat < 0) want(4.5, DO_REST);
    if (aMeat[i] > 0) {
      if (threat >= 0) { eatInto(i, spec, aMeat[i]); aMeat[i] = 0; aIntent[i] = 0; }
      else {
        const d2 = (aTX[i] - aX[i]) ** 2 + (aTY[i] - aY[i]) ** 2;
        if (aTX[i] >= 0 && d2 > 1.0) { aState[i] = WANDER; aIntent[i] = 26; return; }
        makeCache(i, aX[i], aY[i], aMeat[i]); aMeat[i] = 0;
        aState[i] = REST; aPose[i] = 1; aIntent[i] = 30; aHold[i] = 50; aMark[i] = 0; return;
      }
    }
    if (aCacheK[i] >= 0 && threat < 0) {
      const k = aCacheK[i];
      if (kE[k] <= 0.5) aCacheK[i] = -1;
      else {
        const d2 = (kX[k] - aX[i]) ** 2 + (kY[k] - aY[i]) ** 2;
        if (d2 > 0.8) { aState[i] = WANDER; aTX[i] = kX[k]; aTY[i] = kY[k]; aIntent[i] = 27; return; }
        const take = Math.min(kE[k], (spec.maxE - aE[i] + 1) / (spec.meatF || 1));
        eatInto(i, spec, take); kE[k] -= take;
        if (kOwn[k] === aId[i]) cacheTaken++; else cacheStolen++;
        aCacheK[i] = -1; aState[i] = REST; aPose[i] = 1; aIntent[i] = 31; aHold[i] = 40; aMark[i] = 2; return;
      }
    }
    if ((aIntent[i] === 28 || aIntent[i] === 29) && aCarc[i] >= 0 && cAlive[aCarc[i]] && threat < 0) {
      aState[i] = SCAVENGE; return;
    }
    if (aWait[i] >= 0 && threat < 0) {
      const c = aWait[i];
      if (!cAlive[c] || cE[c] <= 0.5 || aShooT[i] <= 0) aWait[i] = -1;
      else if (!outrankedAt(i, cX[c], cY[c], c)) {
        aWait[i] = -1; aShooT[i] = 0; aShooed[i] = -1;
        aState[i] = SCAVENGE; aCarc[i] = c; aHold[i] = 200; return;
      } else {
        const d2 = (aTX[i] - aX[i]) ** 2 + (aTY[i] - aY[i]) ** 2;
        if (aTX[i] >= 0 && d2 > 1.2) { aState[i] = WANDER; aIntent[i] = 25; return; }
        aState[i] = REST; aIntent[i] = 25; aHold[i] = 60; return;
      }
    }
    if (aDefend[i] >= 0 && aAlive[aDefend[i]] && aDefT[i] > 0) want(40, DO_DEFEND);
    if (spec.ambush && threat < 0 && e < 0.93 && aDigest[i] <= 0 && aCool[i] <= 0 && ((tick + i) & 7) === 0) {
      const p = bestPrey(i, spec, light);
      const d2p = p >= 0 ? (aX[p] - aX[i]) ** 2 + (aY[p] - aY[i]) ** 2 : 1e9;
      if (p >= 0 && (d2p < (spec.strike + 2.2) ** 2 || (e < 0.85 && d2p < (spec.vision * 0.65) ** 2))) {
        aState[i] = HUNT; aTarget[i] = p; aHuntT[i] = 0; return;
      }
    }
    if (spec.ambush && spec.aquatic && threat < 0 && e < 0.75 && aDigest[i] <= 0 && ((tick + i) & 127) === 0) {
      const L = lakeId[tileAt(aX[i], aY[i])];
      const near = [];
      if (L >= 0) for (let j = 0; j <= hiIndex; j++) {
        if (!aAlive[j] || spec.prey.indexOf(aSp[j]) < 0 || lakeId[tileAt(aX[j], aY[j])] !== L) continue;
        near.push([(aX[j] - aX[i]) ** 2 + (aY[j] - aY[i]) ** 2, j]);
      }
      near.sort(function (a, b) { return a[0] - b[0]; });
      const far = (spec.vision * 0.6) ** 2;
      if (near.length && near[0][0] > far) {
        let go = false, tx = 0, ty = 0;
        for (let q = 0; q < Math.min(8, near.length) && !go; q++) {
          const j = near[q][1];
          if (near[q][0] > 1600) break;
          if (waterLine(s, aX[i], aY[i], aX[j], aY[j])) { go = true; tx = aX[j]; ty = aY[j]; }
        }
        for (let q = 0; q < 10 && !go; q++) {
          const a = rngL.next() * Math.PI * 2, r = rngL.range(4, 9);
          const x = aX[i] + Math.cos(a) * r, y = aY[i] + Math.sin(a) * r;
          if (lakeId[tileAt(x, y)] === L && waterLine(s, aX[i], aY[i], x, y)) { go = true; tx = x; ty = y; }
        }
        if (go) { aState[i] = WANDER; aTX[i] = tx; aTY[i] = ty; aHold[i] = 160; aIntent[i] = 0; return; }
      }
    }
    if (spec.aquatic && threat < 0 && e > 0.3) {
      const cold = 1 - waterWarmth();
      want((spec.ambush ? 1.6 : 0.8) + cold * 1.0 - (1 - e) * 2.0, DO_REST);
    }
    { const pr = precip();
      if (pr > 0.5 && threat < 0 && !spec.aquatic && e > 0.45 && (!spec.prey.length || e > 0.75 || spec.flies))
        want(1.0 + pr * 1.4, DO_REST); }
    if (spec.winterSleep && denSeason() && !isYoung(i)) {
      if (aDenX[i] < 0) pickBearDen(i);
      const dx = aDenX[i] - aX[i], dy = aDenY[i] - aY[i];
      if (dx * dx + dy * dy > 1.0 && threat < 0) {
        aState[i] = WANDER; aTX[i] = aDenX[i]; aTY[i] = aDenY[i]; aHold[i] = 60; aIntent[i] = 24; return;
      }
      if (!cannotSettle) want(30, DO_REST);
    } else if (spec.winterSleep && isYoung(i) && denSeason() && aMother[i] >= 0 && aAlive[aMother[i]] && denned(aMother[i])) {
      const m = aMother[i], dx = aDenX[m] - aX[i], dy = aDenY[m] - aY[i];
      if (dx * dx + dy * dy > 1.0 && threat < 0) { aState[i] = WANDER; aTX[i] = aDenX[m]; aTY[i] = aDenY[m]; aHold[i] = 60; return; }
      aState[i] = REST; aTX[i] = -1; aHold[i] = 220; return;
    }

    let watched = 0;
    if (danger >= 0 && spec.group > 0 && groupSense(i, spec, season) && grp.n > 0) {
      const n2 = neighbours(aX[i], aY[i], 10, scratch2);
      for (let k = 0; k < n2; k++) {
        const j2 = scratch2[k];
        if (aAlive[j2] && j2 !== i && aSp[j2] === s && aState[j2] === WARY) { watched++; if (watched > 2) break; }
      }
    }
    const dRange = spec.prey.length ? Math.min(spec.wary, 10) : spec.freezes ? spec.wary * 0.55 : spec.wary;
    const dCome = danger >= 0 && (aState[danger] === HUNT && aTarget[danger] === i);
    if (danger >= 0 && spec.wary > 0 && (dCome || (aX[danger] - aX[i]) ** 2 + (aY[danger] - aY[i]) ** 2 < dRange * dRange)) {
      const ddx = aX[danger] - aX[i], ddy = aY[danger] - aY[i];
      const near = Math.max(0, 1 - Math.sqrt(ddx * ddx + ddy * ddy) / dRange);
      const intent = aState[danger] === HUNT || aState[danger] === FLEE;
      const habit = (intent || near > 0.55) ? 0 : Math.min(1, aWaryT[i] / 420);
      const lean = e < 0.45 ? (0.45 - e) / 0.45 : 0;
      want((0.8 + near * 8.2 + stress * 1.4 - watched * 0.8 * (1 - near) -
           (gorging ? 2.2 : 0) * (1 - near) - (starving ? 1.6 : 0) * (1 - near)) * (1 - 0.8 * habit) *
           (1 - 0.7 * lean * (1 - near)), DO_WARY);
    }
    if (spec.thirst > 0 && aThirst[i] > 0.34) want(0.5 + (aThirst[i] - 0.34) * 5.4, DO_DRINK);
    const Jc = JUV[spec.key];
    const chasing = wasState === HUNT && wasTarget >= 0 && aAlive[wasTarget] &&
                    spec.prey.indexOf(aSp[wasTarget]) >= 0 &&
                    !(isYoung(i) && Jc && Jc.huntD && aAge[i] < realDays(Jc.huntD));
    const gutE = spec.herb && !spec.prey.length ? Math.max(0, 1 - aGut[i] / spec.gutCap) : 0;
    const gutF = mouser(spec) ? Math.max(0, 1 - aGut[i] / spec.gutCap) : 0;
    want(gutF * gutF * 1.3 + (1 - e) * 3.5 + (eating ? 0.7 : 0) + (s === SPK.rabbit ? 0.6 : 0) - stress * 0.5 + (chasing ? 12 : 0) +
         (gorging ? 1.6 + e * 1.2 : 0) + gutE * gutE * 1.4, DO_FEED);
    if (chasing) {
      aState[i] = HUNT; aTarget[i] = wasTarget;
      return;
    }
    const pD = (spec.packMax && aPack[i] >= 0 && aPack[i] < PACKS && packDenX[aPack[i]] >= 0) ? aPack[i] : -1;
    const homeToPups = pD >= 0 && aRole[i] !== 3 && !isYoung(i) && (e > 0.6 || aGut[i] > spec.gutCap * 0.3) && hasHungryPup(pD);
    const meatLeft = spec.packMax && e < 0.92 && packMeat(i, spec) >= 0;
    if (spec.social === 'pack' && !homeToPups && !meatLeft && aDigest[i] <= 0 && (!isYoung(i) || aAge[i] > realDays(JUV.wolf.huntD)) && threat < 0 && aThirst[i] < 1.0) {
      const q2 = packQuarryFor(i, spec);
      if (q2 >= 0 && !(aQuitT[i] > 0 && aId[q2] === aQuitId[i])) { aState[i] = HUNT; aTarget[i] = q2; return; }
    }
    if (aDigest[i] > 0 && !cannotSettle) want(2.4, DO_REST);
    const hunted = danger >= 0 && aState[danger] === HUNT;
    if (!isAwake(spec, light) && !cannotSettle && !hunted)
      want(1.9 - (1 - e) * 2.4 - aThirst[i] * 0.8, DO_REST);

    const ready = inBreedingSeason(i, spec, season);
    const mf0 = spec.mateFat || (spec.prey.length && !spec.aquatic ? 0.45 : 0.62);
    if (ready && !spec.field && e > (aSex[i] ? Math.min(0.4, mf0) : mf0)) want(1.15 + breedRoom(s, spec) * 0.9 - stress * 1.1, DO_MATE);

    let rival = -1;
    if (spec.segregate && aSex[i] === 1 && !isYoung(i) && (spec.breedMask & (1 << season))) {
      const n3 = neighbours(aX[i], aY[i], 9, scratch2);
      for (let k = 0; k < n3; k++) {
        const j3 = scratch2[k];
        if (!aAlive[j3] || j3 === i || aSp[j3] !== s || aSex[j3] !== 1 || isYoung(j3)) continue;
        if ((aLostTo[i] === aId[j3] || aLostTo[j3] === aId[i]) && (aLostT[i] > 0 || aLostT[j3] > 0)) continue;
        const dx3 = aX[j3] - aX[i], dy3 = aY[j3] - aY[i];
        if (dx3 * dx3 + dy3 * dy3 < 81) { rival = j3; break; }
      }
    }
    if (rival >= 0) want(2.0 - stress * 0.4, DO_EVICT);

    let evict = spec.terr ? territoryIntruder(i, spec, season) : -1;
    if (evict >= 0 && ((aLostTo[i] === aId[evict] && aLostT[i] > 0) || (aLostTo[evict] === aId[i] && aLostT[evict] > 0)))
      evict = -1;
    if (evict >= 0) want(1.7 - stress * 0.3, DO_EVICT);

    let followX = 0, followY = 0, wantFollow = false, migGo = false;
    if (spec.migrate && migTarget(i) && !(isYoung(i) && aMother[i] >= 0 && aAlive[aMother[i]])) {
      followX = aMigPh[i] === 1 ? aYardX[i] : aSumX[i]; followY = aMigPh[i] === 1 ? aYardY[i] : aSumY[i];
      wantFollow = true; migGo = true;
      want(0.9 + 2.5 * e, DO_FOLLOW);
    }
    {
      const J0 = JUV[spec.key];
      if (aPreg[i] > 0 && aPreg[i] < realDays(14) && J0 && J0.denD && !spec.winterSleep && !spec.waterSafe && threat < 0) {
        let dx0 = -1, dy0 = -1;
        if (spec.packMax) {
          const p = aPack[i];
          if (p >= 0 && p < PACKS) {
            if (packDenX[p] < 0) {
              const k0 = nearestDen(aX[i], aY[i], 0b0011, 30, false);
              if (k0 >= 0) { packDenX[p] = dsX[k0]; packDenY[p] = dsY[k0]; }
            }
            dx0 = packDenX[p]; dy0 = packDenY[p];
          }
        } else {
          if (aDenX[i] < 0) {
            const k0 = nearestDen(aX[i], aY[i], 0b0111, 40, true);
            if (k0 >= 0) { aDenX[i] = dsX[k0]; aDenY[i] = dsY[k0]; aDenEnd[i] = tick + aPreg[i] + realDays(J0.denD) + 120; }
          }
          dx0 = aDenX[i]; dy0 = aDenY[i];
        }
        if (dx0 >= 0) {
          const d2 = (dx0 - aX[i]) ** 2 + (dy0 - aY[i]) ** 2;
          if (d2 > 4) { followX = dx0; followY = dy0; wantFollow = true; want(3.2, DO_FOLLOW); }
        }
      }
    }
    const mum = aMother[i];
    const onOwn = s === SPK.rabbit && aAge[i] > realDays(JUV.rabbit.weanD);
    if (isYoung(i) && !onOwn && mum >= 0 && aAlive[mum] && aSp[mum] === s) {
      if (inDen(i)) {
        const dx = aDenX[mum] - aX[i], dy = aDenY[mum] - aY[i];
        if (dx * dx + dy * dy > 1.2) { followX = aDenX[mum]; followY = aDenY[mum]; wantFollow = true; want(6, DO_FOLLOW); }
        else want(5.5, DO_REST);
      } else {
        const dx = aX[mum] - aX[i], dy = aY[mum] - aY[i], d2 = dx * dx + dy * dy;
        const mSpec = sp[aSp[mum]];
        const moving = aSpeed[mum] > mSpec.walk * 0.35;
        const Jm = JUV[spec.key], suckling = Jm && Jm.weanD && spec.prey.length && !spec.winterSleep && !spec.packMax && aAge[i] < realDays(Math.max(Jm.weanD, Jm.huntD || 0));
        const pull = suckling ? 4.6 : 2.9 * (0.35 + 0.65 * Math.min(1, e / 0.7)) - (eating ? 1.2 : 0);
        if (d2 > 6 && (moving || d2 > 30)) { followX = aX[mum]; followY = aY[mum]; wantFollow = true; want(d2 > 400 ? Math.max(2.9, pull) : pull, DO_FOLLOW); }
        else if (d2 > 6) { followX = aX[mum]; followY = aY[mum]; wantFollow = true; want(suckling ? 3.0 : 0.9, DO_FOLLOW); }
        if (!moving && d2 <= 30 && aState[mum] === REST && !cannotSettle) want(1.7 - (1 - e) * 2.6, DO_REST);
      }
    }
    if (aDenX[i] >= 0) {
      if (tick > aDenEnd[i]) aDenX[i] = -1;
      else if (e > (spec.fieldHunt && spec.key === 'lynx' ? 0.42 : 0.3)) {
        const dx = aDenX[i] - aX[i], dy = aDenY[i] - aY[i], d2 = dx * dx + dy * dy;
        if (d2 > 4 && (d2 > 144 || hungryKit(i))) { followX = aDenX[i]; followY = aDenY[i]; wantFollow = true; want(2.7, DO_FOLLOW); }
      }
    }
    if (!wantFollow && spec.group > 0 && groupSense(i, spec, season)) {
      const dx = grp.x - aX[i], dy = grp.y - aY[i];
      const far = spec.social === 'pack' ? 9 : 16;
      const ceiling = groupCeiling(spec, season);
      if (ceiling > 0 && grp.n >= ceiling) {
      } else if (dx * dx + dy * dy > far) {
        if (grp.lead >= 0 && grp.lead !== i && aAlive[grp.lead]) {
          followX = aX[grp.lead]; followY = aY[grp.lead];
        } else { followX = grp.x; followY = grp.y; }
        wantFollow = true; want(1.0, DO_FOLLOW);
      }
    }
    if (spec.key === 'fox' && aSex[i] === 1 && !isYoung(i) && aPack[i] >= 0) {
      let vx = -1;
      for (let k = 0; k <= hiIndex; k++)
        if (aAlive[k] && aSp[k] === s && aSex[k] === 0 && aPack[k] === aPack[i] && aDenX[k] >= 0 && tick <= aDenEnd[k]) { vx = k; break; }
      if (vx >= 0) {
        const ddx = aDenX[vx] - aX[i], ddy = aDenY[vx] - aY[i], dd2 = ddx * ddx + ddy * ddy;
        const day = Math.floor(tick / cfg.ticksPerDay);
        if (provDay[i] !== day) { provDay[i] = day; provLeft[i] = spec.idle * spec.costK * cfg.ticksPerDay * 1.6; }
        const spare = () => Math.min(provLeft[i], Math.max(aE[i] - spec.maxE * 0.55, aGut[i] * 0.8));
        if (dd2 < 6.5 && spare() > 0) {
          const nK = neighbours(aDenX[vx], aDenY[vx], 3, scratch2);
          let gave = 0;
          for (let k = 0; k < nK; k++) {
            const j = scratch2[k];
            if (!aAlive[j] || aMother[j] !== vx || !isYoung(j) || aAge[j] < realDays(21)) continue;
            const g = Math.min(spec.maxE * 0.75 - aE[j], spare());
            if (g <= 0) continue;
            aE[j] += g; gave += g; provLeft[i] -= g; aE[i] -= g * 0.7; aGut[i] = Math.max(0, aGut[i] - g * 0.7);
          }
          if (aE[vx] < spec.maxE * 0.55 && (aDenX[vx] - aX[vx]) ** 2 + (aDenY[vx] - aY[vx]) ** 2 < 9) {
            const g = Math.min(spec.maxE * 0.55 - aE[vx], spare());
            if (g > 0) { aE[vx] += g; aE[i] -= g; gave += g; provLeft[i] -= g; aGut[i] = Math.max(0, aGut[i] - g); }
          }
          if (gave > 0) { aMark[i] = 3; aHold[i] = 30; causeTally._dog = (causeTally._dog || 0) + gave; }
        } else if (dd2 >= 6.5 && spare() > spec.maxE * 0.012 && (hungryKit(vx) || aE[vx] < spec.maxE * 0.5)) {
          followX = aDenX[vx]; followY = aDenY[vx]; wantFollow = true; want(2.9, DO_FOLLOW);
        }
      }
    }
    const p0 = aPack[i];
    const den = (spec.packMax && p0 >= 0 && p0 < PACKS && packDenX[p0] >= 0) ? p0 : -1;
    if (den >= 0 && aRole[i] === 3) {
      const ddx = packDenX[den] - aX[i], ddy = packDenY[den] - aY[i];
      if (ddx * ddx + ddy * ddy > 9) {
        followX = packDenX[den]; followY = packDenY[den]; wantFollow = true; want(4.5, DO_FOLLOW);
      } else if (!cannotSettle) {
        want(4.2, DO_REST);
      }
    }
    if (den >= 0 && aRole[i] !== 3 && (!isYoung(i) || aAge[i] >= YEAR * 0.85)) {
      const ddx = packDenX[den] - aX[i], ddy = packDenY[den] - aY[i], dd2 = ddx * ddx + ddy * ddy;
      const carrying = aGut[i] > spec.gutCap * 0.15;
      if (dd2 < 6.5 && (aE[i] > spec.maxE * 0.45 || carrying)) {
        const nP = neighbours(packDenX[den], packDenY[den], 5, scratch2);
        let gave = 0;
        const day = Math.floor(tick / cfg.ticksPerDay);
        const PB = PROV_B;
        if (provDay[i] !== day) { provDay[i] = day; provLeft[i] = spec.idle * spec.costK * cfg.ticksPerDay * (PB ? 1.4 : 1.3); }
        for (let k = 0; k < nP; k++) {
          const j = scratch2[k];
          if (!aAlive[j] || j === i || aPack[j] !== p0 || aSex[j] !== 0 || isYoung(j) || !hasDependants(j)) continue;
          const need = sp[aSp[j]].maxE * (PB ? 0.6 : 0.7) - aE[j];
          const give = Math.min(need, Math.max(aE[i] - spec.maxE * (PB ? 0.6 : 0.45), aGut[i] * 0.8), provLeft[i]);
          if (give > 0) { aE[j] += give; aE[i] -= give; gave += give; provLeft[i] -= give; aGut[i] = Math.max(0, aGut[i] - give); provStats[1] += give; }
        }
        for (let k = 0; k < nP; k++) {
          const j = scratch2[k];
          if (!aAlive[j] || aPack[j] !== p0 || aRole[j] !== 3) continue;
          if (provDay[j] !== day) { provDay[j] = day; provLeft[j] = spec.idle * spec.costK * cfg.ticksPerDay * 1.2; }
          const need = Math.min(sp[aSp[j]].maxE * 0.85 - aE[j], provLeft[j]);
          if (need <= 0) continue;
          const give = Math.min(need, Math.max(aE[i] - spec.maxE * (PB ? 0.6 : 0.42), aGut[i] * 0.8), provLeft[i]);
          if (give <= 0) break;
          aE[j] += give; aE[i] -= give; gave += give; provLeft[i] -= give; provLeft[j] -= give; provStats[0] += give;
          aGut[i] = Math.max(0, aGut[i] - give);
        }
        if (gave > 0) { aMark[i] = 3; aHold[i] = 30; }
      } else if (aE[i] > spec.maxE * 0.45 || carrying) {
        const day = Math.floor(tick / cfg.ticksPerDay);
        if (provDay[i] !== day) { provDay[i] = day; provLeft[i] = spec.idle * spec.costK * cfg.ticksPerDay * 1.3; }
        const nP = neighbours(aX[i], aY[i], 2.5, scratch2);
        for (let k = 0; k < nP; k++) {
          const j = scratch2[k];
          if (!aAlive[j] || aPack[j] !== p0 || aRole[j] !== 3 || aE[j] > sp[aSp[j]].maxE * 0.6) continue;
          if (provDay[j] !== day) { provDay[j] = day; provLeft[j] = spec.idle * spec.costK * cfg.ticksPerDay * 1.2; }
          const give = Math.min(sp[aSp[j]].maxE * 0.85 - aE[j], provLeft[j], provLeft[i], Math.max(aE[i] - spec.maxE * 0.42, aGut[i] * 0.8));
          if (give <= 0) continue;
          aE[j] += give; aE[i] -= give; provLeft[i] -= give; provLeft[j] -= give; provStats[0] += give;
          aGut[i] = Math.max(0, aGut[i] - give); aMark[i] = 3;
        }
      }
      if (!(dd2 < 6.5) && (e > 0.6 || aGut[i] > spec.gutCap * 0.3) && dd2 > 12 && hasHungryPup(den)) {
        followX = packDenX[den]; followY = packDenY[den]; wantFollow = true;
        want(aGut[i] > spec.gutCap * 0.3 ? 3.6 : 2.6, DO_FOLLOW);
      }
    }
    if (rangeOf(spec) && !wantFollow && outsideRange(i, spec) && e > 0.4) want(spec.terr ? 0.95 : 1.1, DO_PATROL);

    if (pick !== held) { aLastDo[i] = pick; aDoT[i] = tick; }
    switch (pick) {
      case DO_FLEE: {
        aState[i] = FLEE; aTarget[i] = threat;
        raiseAlarm(i, spec, threat);
        if (spec.climbs && threat >= 0 && (aSp[threat] === SPK.wolf || aSp[threat] === SPK.bear) && aClimb[i] < 0) {
          const tdx = aX[threat] - aX[i], tdy = aY[threat] - aY[i];
          const close = tdx * tdx + tdy * tdy < 20;
          const coming = (aState[threat] === HUNT && aTarget[threat] === i) || (close && aSpeed[threat] > sp[aSp[threat]].walk * 1.3);
          if (coming) aClimb[i] = nearestTree(aX[i], aY[i], 7);
        }
        return;
      }
      case DO_DEFEND: {
        aState[i] = DEFEND; aTarget[i] = aDefend[i]; aHold[i] = 60; return;
      }
      case DO_WARY: {
        if (spec.prey.length && aWaryT[i] > 300 && !(aState[danger] === HUNT && aTarget[danger] === i)) {
          const dx = aX[i] - aX[danger], dy = aY[i] - aY[danger], d = Math.hypot(dx, dy) || 1;
          const tx = Math.max(1, Math.min(W - 2, aX[i] + dx / d * 24)), ty = Math.max(1, Math.min(H - 2, aY[i] + dy / d * 24));
          if (passable(s, tx, ty)) { aState[i] = WANDER; aTX[i] = tx; aTY[i] = ty; aHold[i] = 200; return; }
        }
        aState[i] = WARY; aTarget[i] = danger; aTX[i] = -1; aHold[i] = 130; return;
      }
      case DO_DRINK: {
        if (aWatX[i] < 0) {
          aState[i] = WANDER; aHold[i] = 70; aMark[i] = 12;
          seekWater(i, spec);
          return;
        }
        aState[i] = DRINK; aHold[i] = 150; aBest[i] = 1e9; aWork[i] = 0;
        aTX[i] = aWatX[i]; aTY[i] = aWatY[i];
        return;
      }
      case DO_REST: {
        if (cannotSettle && !inDen(i)) { aState[i] = WANDER; headHome(i, spec); return; }
        aState[i] = REST; aTX[i] = -1; aHold[i] = 220; return;
      }
      case DO_MATE: {
        if (driveMate(i, spec, wasState)) return;
        break;
      }
      case DO_EVICT: {
        aState[i] = EVICT; aTarget[i] = rival >= 0 ? rival : evict; aHold[i] = 90; aWork[i] = 0;
        aStage[i] = 0; aFightT[i] = 0; aShove[i] = 0; return;
      }
      case DO_FOLLOW: {
        aState[i] = FOLLOW; aTX[i] = followX; aTY[i] = followY; aHold[i] = 45;
        if (migGo && followX === (aMigPh[i] === 1 ? aYardX[i] : aSumX[i])) aIntent[i] = aMigPh[i] === 1 ? 20 : 21;
        return;
      }
      case DO_PATROL: {
        const back = den >= 0 ? den : -1;
        aState[i] = WANDER;
        aTX[i] = back >= 0 ? packDenX[back] : aHomeX[i];
        aTY[i] = back >= 0 ? packDenY[back] : aHomeY[i];
        aHold[i] = 180;
        if (spec.social === 'pack' && rngL.next() < 0.004) markBoundary(i, spec);
        return;
      }
      case DO_FEED: break;
      default: break;
    }

    if (wasState === COURT && wasTarget >= 0 && aAlive[wasTarget] && aSp[wasTarget] === s &&
        aState[wasTarget] === COURT && aPreg[i] <= 0) {
      aState[i] = COURT; aTarget[i] = wasTarget; return;
    }

    if (wasState === GRAZE && !eating) {
      if (++aNoFood[i] >= 6) {
        aNoFood[i] = 0;
        aState[i] = WANDER; aHold[i] = 240; aTarget[i] = -1;
        const away = rngL.range(0, 6.2831853);
        aTX[i] = Math.max(6, Math.min(W - 6, aX[i] + Math.cos(away) * 44));
        aTY[i] = Math.max(6, Math.min(H - 6, aY[i] + Math.sin(away) * 44));
        return;
      }
    }

    if (spec.fells && season !== 3 && aE[i] > spec.maxE * 0.45) {
      let mine = -1;
      for (let q = 0; q < damN; q++) if (damPack[q] === aPack[i] && !damDone[q]) { mine = q; break; }
      if (mine < 0 && aPack[i] >= 0) {
        let has = false;
        for (let q = 0; q < damN; q++) if (damPack[q] === aPack[i]) { has = true; break; }
        if (!has && damN < DAMMAX && rngL.next() < 0.03) {
          const site = findDamSite(i);
          if (site >= 0) {
            damX[damN] = lastSite.x; damY[damN] = lastSite.y;
            damAx[damN] = lastSite.ax; damAy[damN] = lastSite.ay; damHalf[damN] = lastSite.half;
            damProg[damN] = 0; damDone[damN] = 0; damPack[damN] = aPack[i];
            mine = damN; damN++;
          }
        }
      }
      if (mine >= 0) { aState[i] = DAM; aDam[i] = mine; aHold[i] = 160; aBest[i] = 1e9; aWork[i] = 0; return; }
      if (nearestTree(aX[i], aY[i], 18) < 0) {
        let bx = -1, by = -1, bestScore = -1;
        for (let k = 0; k < 14; k++) {
          const a2 = rngL.range(0, 6.2831853), rad = rngL.range(22, 70);
          const tx = aX[i] + Math.cos(a2) * rad, ty = aY[i] + Math.sin(a2) * rad;
          if (tx < 4 || ty < 4 || tx > W - 4 || ty > H - 4) continue;
          const ti8 = tileAt(tx, ty);
          if (waterDist[ti8] > 3) continue;
          if (nearestTree(tx, ty, 16) < 0) continue;
          const sc = rngL.next();
          if (sc > bestScore) { bestScore = sc; bx = tx; by = ty; }
        }
        if (bx >= 0) {
          aState[i] = WANDER; aTX[i] = bx; aTY[i] = by; aHold[i] = 420; aTree[i] = -1;
          return;
        }
      }
    }

    if (driveFeed(i, spec, season, light, eating, wasState)) return;

    if (spec.packMax && !isYoung(i)) {
      const p = aPack[i];
      if (p >= 0 && p < PACKS) {
        const crowded = PACKA[p] > spec.packMax;
        const hungry = aE[i] < spec.maxE * 0.3;
        if (aRole[i] === 1 && crowded && rngL.next() < 0.018) {
          aPack[i] = -1; aTX[i] = -1; aHomeX[i] = -1; aRole[i] = 0;
          pushEvent('A young wolf has left the ' + packName(p) + ' to find ground of its own.',
                    aX[i], aY[i], 'info');
        } else if (aRole[i] === 0 && (crowded || hungry) && rngL.next() < 0.012) {
          expelOmega(p);
        }
      }
    }
    if (rearUp(i, spec)) return;
    if (playBehaviour(i, spec)) return;
    if (idleBehaviour(i, spec)) return;
    aState[i] = WANDER; headHome(i, spec);
  }

  let prevMate = -1;
  function packFree(i, j) {
    if (!sp[aSp[i]].packMax) return true;
    const a = aPack[i], b = aPack[j];
    return (a < 0 || a === b || (a < PACKS && packOpen[a])) && (b < 0 || a === b || (b < PACKS && packOpen[b]));
  }
  function packMeat(i, spec) {
    const a = aKill[i], b = spec.packMax && aPack[i] >= 0 && aPack[i] < PACKS ? packKill[aPack[i]] : -1;
    for (let q = 0; q < 2; q++) {
      const k = q ? b : a;
      if (!(k >= 0 && cAlive[k] && cKiller[k] !== 0 && cE[k] - boneOf(k, spec) > Math.max(30, spec.maxE * 0.06))) continue;
      const dx = cX[k] - aX[i], dy = cY[k] - aY[i];
      if (dx * dx + dy * dy > 460 * 460 || (aShooed[i] === k && aShooT[i] > 0)) continue;
      return k;
    }
    return -1;
  }
  function mateOk(i, j, spec) {
    return j >= 0 && aAlive[j] && j !== i && aSp[j] === aSp[i] && aSex[j] !== aSex[i] && !isYoung(j) &&
           aBreedCool[j] <= 0 && aPreg[j] <= 0 && (!spec.alphaOnly || isAlpha(j)) && !related(i, j) &&
           packFree(i, j) && !(aState[j] === COURT && aTarget[j] !== i);
  }
  function startCourt(i, m) {
    const already = aState[m] === COURT && aTarget[m] === i;
    aState[i] = COURT; aTarget[i] = m; aState[m] = COURT; aTarget[m] = i;
    if (!already) { aHuntT[i] = 0; aHuntT[m] = 0; }
  }
  function driveMate(i, spec, wasState) {
    if (mateOk(i, prevMate, spec)) {
      const m = prevMate;
      const dx = aX[m] - aX[i], dy = aY[m] - aY[i];
      if (dx * dx + dy * dy < 169 && aE[m] >= Math.min(0.5, spec.mateFat || 0.5) * spec.maxE) {
        startCourt(i, m);
        return true;
      }
      aState[i] = WANDER; aTX[i] = aX[m]; aTY[i] = aY[m]; aHold[i] = 30; aIntent[i] = 2; aMateT[i] = m;
      return true;
    }
    if (rngL.next() >= ((spec.nests || spec.breedsAtCap) ? Math.max(0.6, breedRoom(aSp[i], spec)) : breedRoom(aSp[i], spec))) return false;
    const mate = findMate(i, spec);
    if (mate >= 0) {
      startCourt(i, mate);
      return true;
    }
    const m = callMate(i, spec);
    if (m >= 0) {
      aState[i] = WANDER; aTX[i] = aX[m]; aTY[i] = aY[m]; aHold[i] = 30;
      aIntent[i] = 2; aMateT[i] = m;
      if (aPreg[m] <= 0 && aBreedCool[m] <= 0 && aHold[m] <= 0 + 40 &&
          (aState[m] === WANDER || aState[m] === GRAZE || aState[m] === REST) && aStress[m] < 0.5) {
        aState[m] = WANDER; aTX[m] = aX[i]; aTY[m] = aY[i]; aHold[m] = 30;
        aIntent[m] = 2; aMateT[m] = i;
      }
      return true;
    }
    if (spec.group === 0 || spec.social === 'pair') {
      if (trackKin(i, spec)) { aState[i] = WANDER; aHold[i] = 220; aIntent[i] = 3; return true; }
    }
    return false;
  }

  function callRange(spec) {
    return spec.callRange || Math.min(60, Math.max(18, spec.vision * 3));
  }
  function related(i, j) {
    if (aMomId[j] === aId[i] || aMomId[i] === aId[j] || (aMomId[i] >= 0 && aMomId[i] === aMomId[j])) return true;
    return !!sp[aSp[i]].packMax &&
      (aDadId[j] === aId[i] || aDadId[i] === aId[j] || (aDadId[i] >= 0 && aDadId[i] === aDadId[j]));
  }
  function callMate(i, spec) {
    const R = callRange(spec);
    const n = neighbours(aX[i], aY[i], R, scratch);
    let best = -1, bd = R * R;
    for (let k = 0; k < n; k++) {
      const j = scratch[k];
      if (!aAlive[j] || j === i || aSp[j] !== aSp[i] || aSex[j] === aSex[i]) continue;
      if (isYoung(j) || aBreedCool[j] > 0 || aPreg[j] > 0) continue;
      if (spec.alphaOnly && !isAlpha(j)) continue;
      if (aE[j] < 0.5 * spec.maxE || related(i, j) || !packFree(i, j)) continue;
      if (spec.caches && (aPack[i] < 0 || aPack[j] !== aPack[i])) continue;
      const dx = aX[j] - aX[i], dy = aY[j] - aY[i], d2 = dx * dx + dy * dy;
      if (d2 < bd) { bd = d2; best = j; }
    }
    return best;
  }

  function driveFeed(i, spec, season, light, eating, wasState) {
    const s = aSp[i];
    const fat = (spec.hyperphagia && (seasonIndex() === 1 || seasonIndex() === 2)) ? 1.3 : 1;
    if (spec.calfSeeker && aSex[i] === 1 && !isYoung(i) && seasonIndex() <= 1) {
      const nC = neighbours(aX[i], aY[i], 3, scratch2);
      for (let k = 0; k < nC; k++) {
        const c = scratch2[k];
        if (!aAlive[c] || aSp[c] !== aSp[i] || !isYoung(c) || aSireIdOf(c) === aId[i]) continue;
        const mum = aMother[c], guarded = mum >= 0 && aAlive[mum] && Math.hypot(aX[mum] - aX[c], aY[mum] - aY[c]) < 4;
        if (rngL.next() < (guarded ? 0.0015 : 0.006)) {
          killerNow = aId[i]; killTotal[aSp[i] * NSP + aSp[c]]++;
          deadNow = aId[c]; causeNow = 'killed';
          addCarcass(aSp[c], aX[c], aY[c], meatOf(c) * (1 + BONES), sizeOf(c));
          killerNow = 0; deadNow = 0; causeNow = '';
          pushEvent('A male bear has killed a cub that was not his.', aX[c], aY[c], 'kill');
          kill(c, 'eaten');
          break;
        }
      }
    }
    if (spec.calfSeeker && !isYoung(i) && seasonIndex() === 0 && aE[i] < spec.maxE * 0.97 && aDigest[i] <= 0) {
      const p = bestPrey(i, spec, light);
      if (p >= 0 && aAge[p] < YEAR * 0.11 && (aSp[p] === SPK.deer || aSp[p] === SPK.moose)) { aState[i] = HUNT; aTarget[i] = p; alertMother(p, i); return true; }
    }
    if (aE[i] >= Math.min(1, (eating ? 0.97 : 0.75) * fat) * spec.maxE && !(cropRoom(i, spec) > spec.maxE * 0.05) &&
        !(spec.herb && !spec.prey.length && aGut[i] < spec.gutCap * (eating ? 0.95 : 0.4)) &&
        !(mouser(spec) && aGut[i] < spec.gutCap * 0.3)) return false;
    if (spec.prey.length && !spec.flies && aE[i] < spec.maxE * 0.85) {
      let k = aKill[i];
      if (!(k >= 0 && cAlive[k] && cKiller[k] !== 0 && cE[k] - boneOf(k, spec) > Math.min(spec.maxE * 0.04, 20)) &&
          spec.packMax && aPack[i] >= 0 && aPack[i] < PACKS) k = packKill[aPack[i]];
      if (k >= 0 && cAlive[k] && cE[k] - boneOf(k, spec) > Math.min(spec.maxE * 0.04, 20)) {
        const d2 = (cX[k] - aX[i]) * (cX[k] - aX[i]) + (cY[k] - aY[i]) * (cY[k] - aY[i]);
        if (d2 < (spec.packMax ? 460 * 460 : 160 * 160) && !(aShooed[i] === k && aShooT[i] > 0)) { aState[i] = SCAVENGE; aCarc[i] = k; aHold[i] = 200; return true; }
      }
    }
    const Jh = JUV[spec.key];
    const tooYoung = Jh && Jh.huntD && aAge[i] < realDays(Jh.huntD);
    if (isYoung(i) && spec.packMax && aPack[i] >= 0) {
      let best = -1, bd = 45 * 45;
      for (let k = 0; k <= hiIndex; k++) {
        if (!aAlive[k] || aPack[k] !== aPack[i] || k === i || aState[k] !== SCAVENGE) continue;
        const c = aCarc[k];
        if (c < 0 || !cAlive[c] || cE[c] <= boneOf(c, spec) + 5) continue;
        const d2 = (cX[c] - aX[i]) * (cX[c] - aX[i]) + (cY[c] - aY[i]) * (cY[c] - aY[i]);
        if (d2 < bd) { bd = d2; best = c; }
      }
      if (best >= 0) { aState[i] = SCAVENGE; aCarc[i] = best; aHold[i] = 160; return true; }
    }
    if (spec.caches2 && aE[i] < spec.maxE * 0.72 && !tooYoung) {
      const k = bestCache(i, spec);
      if (k >= 0) { aCacheK[i] = k; aState[i] = WANDER; aTX[i] = kX[k]; aTY[i] = kY[k]; aIntent[i] = 27; aHold[i] = 120; return true; }
    }
    const pickyLast = spec.carrionLast && aE[i] > spec.maxE * 0.35;
    if (!pickyLast) {
      const c = bestCarcass(i, spec);
      if (c >= 0) { aState[i] = SCAVENGE; aCarc[i] = c; aHold[i] = 110; return true; }
    }
    const digesting = spec.prey.length && aGut[i] > spec.gutCap * 0.35 && !spec.aquatic;
    const q = tooYoung || digesting ? -1 : packQuarryFor(i, spec);
    if (q >= 0 && aDigest[i] <= 0) { aState[i] = HUNT; aTarget[i] = q; alertMother(q, i); return true; }
    if (spec.pirate) {
      const nV = neighbours(aX[i], aY[i], spec.vision, scratch2);
      let vj = -1, vd = 1e9;
      for (let k = 0; k < nV; k++) {
        const j = scratch2[k];
        if (j === i || !aAlive[j] || aLoad[j] < 0 || aState[j] !== CARRY || !sp[aSp[j]].flies) continue;
        const dx = aX[j] - aX[i], dy = aY[j] - aY[i], d2 = dx * dx + dy * dy;
        if (d2 < vd) { vd = d2; vj = j; }
      }
      if (vj >= 0) {
        if (vd < 2.2) {
          if (rngL.next() < (sp[aSp[vj]].key === 'eagle' ? 0.45 : 0.7)) {
            aLoad[i] = aLoad[vj]; aLoadE[i] = aLoadE[vj]; aLoad[vj] = -1; aLoadE[vj] = 0;
            aState[vj] = WANDER; aTX[vj] = -1; aHold[vj] = 60;
            aState[i] = CARRY; pickPerch(i, spec);
            pushEvent(cap1(an(spec.name.toLowerCase())) + ' has robbed ' + an(sp[aSp[vj]].name.toLowerCase()) + ' of its catch in mid-air.', aX[i], aY[i], 'kill');
            return true;
          }
          aQuitId[i] = aId[vj]; aQuitT[i] = 600;
        } else if (!(aQuitT[i] > 0 && aQuitId[i] === aId[vj])) {
          aState[i] = WANDER; aTX[i] = aX[vj]; aTY[i] = aY[vj]; aHold[i] = 8; aIntent[i] = 12; aTarget[i] = vj; return true;
        }
      }
    }
    if (spec.followsWolves && aE[i] < spec.maxE * 0.8) {
      const nW = neighbours(aX[i], aY[i], 45, scratch2);
      let bw = -1, bd = 1e9;
      for (let k = 0; k < nW; k++) {
        const j = scratch2[k];
        if (!aAlive[j] || aSp[j] !== SPK.wolf || (aState[j] !== HUNT && aState[j] !== SCAVENGE)) continue;
        const dx = aX[j] - aX[i], dy = aY[j] - aY[i], d2 = dx * dx + dy * dy;
        if (d2 < bd && d2 > 16) { bd = d2; bw = j; }
      }
      if (bw >= 0) { aState[i] = WANDER; aTX[i] = aX[bw]; aTY[i] = aY[bw]; aHold[i] = 120; aIntent[i] = 8; return true; }
    }
    const mouseOnly = mouser(spec) && aE[i] >= spec.maxE * 0.55;
    if (spec.prey.length && aDigest[i] <= 0 && !tooYoung && !mouseOnly && !(aGut[i] > spec.gutCap * 0.35 && !spec.aquatic)) {
      const p = bestPrey(i, spec, light);
      if (p >= 0) {
        aState[i] = HUNT; aTarget[i] = p; sharePackTarget(i, spec, p); alertMother(p, i);
        return true;
      }
    }
    if (spec.fieldHunt && !tooYoung && aDigest[i] <= 0 && hareFieldTotal >= 1 &&
        (aE[i] < spec.maxE * spec.fieldHunt.when || (spec.key === 'lynx' && aGut[i] < spec.gutCap * 0.3))) {
      if (wasState === GRAZE && aIntent[i] === 32 && aTX[i] >= 0 && hareN[smallCell(aTX[i], aTY[i])] >= 1) {
        aState[i] = GRAZE; aHold[i] = Math.max(aHold[i], 60); return true;
      }
      const cx = Math.min(SW - 1, (aX[i] / SCELL) | 0), cy = Math.min(SH - 1, (aY[i] / SCELL) | 0);
      let bc = cy * SW + cx, bv = hareN[bc] * 1.3;
      for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
        const x = cx + dx, y = cy + dy; if (x < 0 || y < 0 || x >= SW || y >= SH) continue;
        const v = hareN[y * SW + x] / (1 + 0.25 * Math.hypot(dx, dy));
        if (v > bv) { bv = v; bc = y * SW + x; }
      }
      if (hareN[bc] < 2 && spec.key === 'lynx') {
        bv = 0;
        for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) {
          const x = cx + dx, y = cy + dy; if (x < 0 || y < 0 || x >= SW || y >= SH) continue;
          if (hareN[y * SW + x] < 1.5) continue;
          const v = hareN[y * SW + x] / (1 + 0.2 * Math.hypot(dx, dy));
          if (v > bv) { bv = v; bc = y * SW + x; }
        }
      }
      if (hareN[bc] >= (spec.key === 'lynx' ? 1.5 : 2)) {
        aState[i] = GRAZE; aIntent[i] = 32; aHold[i] = 160;
        aTX[i] = ((bc % SW) + 0.5) * SCELL + rngL.range(-4, 4); aTY[i] = (((bc / SW) | 0) + 0.5) * SCELL + rngL.range(-4, 4);
        if (!passable(aSp[i], aTX[i], aTY[i])) { aTX[i] = aX[i] + rngL.range(-2, 2); aTY[i] = aY[i] + rngL.range(-2, 2); if (!passable(aSp[i], aTX[i], aTY[i])) { aTX[i] = aX[i]; aTY[i] = aY[i]; } }
        return true;
      }
    }
    if (spec.smallPrey && !tooYoung && aDigest[i] <= 0 && (spec.smallPrey.side ? cropRoom(i, spec) > spec.maxE * 0.05 && !(bestCarcass(i, spec) >= 0)
          : (aE[i] < spec.maxE * spec.smallPrey.when || (mouser(spec) && aGut[i] < spec.gutCap * 0.3))) &&
        !(spec.smallPrey.scarce !== undefined && preyPlenty(spec.smallPrey.scarce) > 0.6)) {
      const M = spec.smallPrey, cx = Math.min(SW - 1, (aX[i] / SCELL) | 0), cy = Math.min(SH - 1, (aY[i] / SCELL) | 0);
      let bc = cy * SW + cx, bv = small[M.kind * SPLANE + bc] * 1.3;
      for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
        const x = cx + dx, y = cy + dy; if (x < 0 || y < 0 || x >= SW || y >= SH) continue;
        const v = small[M.kind * SPLANE + y * SW + x] / (1 + 0.25 * Math.hypot(dx, dy));
        if (v > bv) { bv = v; bc = y * SW + x; }
      }
      if (small[M.kind * SPLANE + bc] > 0.12) {
        aState[i] = GRAZE; aIntent[i] = 22; aHold[i] = 140;
        aTX[i] = ((bc % SW) + 0.5) * SCELL + rngL.range(-3, 3); aTY[i] = (((bc / SW) | 0) + 0.5) * SCELL + rngL.range(-3, 3);
        if (!passable(aSp[i], aTX[i], aTY[i])) { aTX[i] = aX[i] + rngL.range(-2, 2); aTY[i] = aY[i] + rngL.range(-2, 2); if (!passable(aSp[i], aTX[i], aTY[i])) { aTX[i] = aX[i]; aTY[i] = aY[i]; } }
        return true;
      }
    }
    if (pickyLast) {
      const c = bestCarcass(i, spec);
      if (c >= 0 && (cKiller[c] === aId[i] || aE[i] < spec.maxE * 0.5)) {
        aState[i] = SCAVENGE; aCarc[i] = c; aHold[i] = 110; return true;
      }
    }
    if (spec.caches && season === 3) {
      aState[i] = GRAZE; aTX[i] = aX[i]; aTY[i] = aY[i]; aHold[i] = 120; return true;
    }
    if (spec.fells && season !== 3) {
      const tr = nearestTree(aX[i], aY[i], season === 2 ? 9 : 5);
      const wary = aPack[i] >= 0 && aPack[i] < PACKS && tick < beaverWaryT[aPack[i]];
      if (tr >= 0 && !(wary && waterDist[tileAt(trX[tr], trY[tr])] > 2)) { aState[i] = FELL; aTree[i] = tr; aHold[i] = 200; return true; }
    }
    if (spec.herb && bestPlant(i, spec, plantTarget)) {
      aState[i] = GRAZE; aTX[i] = plantTarget.x; aTY[i] = plantTarget.y; aHold[i] = 95; return true;
    }
    if (browses(spec)) {
      let bx = -1, by = -1, bv = 0.12;
      for (let r = 0; r <= 8; r += 2) {
        for (let k = 0; k < (r ? 12 : 1); k++) {
          const a2 = k / 12 * 6.2831853 + r;
          const x = aX[i] + Math.cos(a2) * r, y = aY[i] + Math.sin(a2) * r;
          if (x < 1 || y < 1 || x > W - 1 || y > H - 1) continue;
          const tb = tileAt(x, y);
          if (terrain[tb] === WATER) continue;
          const v = browse[tb] * (1 - Math.min(0.8, snowAt(x, y) * 1.4));
          if (v > bv) { bv = v; bx = x; by = y; }
        }
        if (bx >= 0) break;
      }
      if (bx >= 0) { aState[i] = GRAZE; aTX[i] = bx; aTY[i] = by; aHold[i] = 95; return true; }
    }
    if (spec.herb) {
      if (aTX[i] >= 0 && wasState === WANDER &&
          (aTX[i] - aX[i]) * (aTX[i] - aX[i]) + (aTY[i] - aY[i]) * (aTY[i] - aY[i]) > 9) {
        aState[i] = WANDER; return true;
      }
      if (aIntent[i] === 23 && aTX[i] >= 0 && wasState === WANDER &&
          (aTX[i] - aX[i]) * (aTX[i] - aX[i]) + (aTY[i] - aY[i]) * (aTY[i] - aY[i]) > 9) { aState[i] = WANDER; return true; }
      if (trackForage(i, spec)) { aState[i] = WANDER; aHold[i] = 200; aIntent[i] = 4; return true; }
      if (aE[i] < spec.maxE * 0.7 && searchFar(i, spec)) { aState[i] = WANDER; aIntent[i] = 23; aHold[i] = 400; return true; }
      aState[i] = GRAZE; aTX[i] = aMemX[i]; aTY[i] = aMemY[i];
      if (Math.abs(aMemX[i] - aX[i]) + Math.abs(aMemY[i] - aY[i]) < 1.5) { aState[i] = WANDER; headHome(i, spec); }
      return true;
    }
    if (spec.prey.length && aDigest[i] <= 0 && !tooYoung && (cfg.knobs && cfg.knobs.oldTrail ? followTrail(i, spec) : followTracks(i, spec))) {
      aState[i] = WANDER; aHold[i] = 24; aIntent[i] = 7; return true;
    }
    aFollowFp[i] = -1;
    const huntingMind = !spec.prey.length || aE[i] >= spec.maxE * 0.6 || aIntent[i] === 1 || aIntent[i] === 5 || aIntent[i] === 23;
    if (aTX[i] >= 0 && wasState === WANDER && aIntent[i] !== 7 && huntingMind &&
        (aTX[i] - aX[i]) * (aTX[i] - aX[i]) + (aTY[i] - aY[i]) * (aTY[i] - aY[i]) > 9) {
      aState[i] = WANDER; return true;
    }
    if (spec.eats.carrion && !(spec.carrionLast && aE[i] > spec.maxE * 0.35) && trackCarrion(i, spec)) { aState[i] = WANDER; return true; }
    if (trackScent(i, spec)) { aState[i] = WANDER; aHold[i] = 220; aIntent[i] = 1; return true; }
    if (spec.prey.length && !tooYoung && aE[i] < spec.maxE * 0.72 &&
        (aIntent[i] !== 23 || (aTX[i] - aX[i]) * (aTX[i] - aX[i]) + (aTY[i] - aY[i]) * (aTY[i] - aY[i]) < 16) && searchFar(i, spec)) {
      aState[i] = WANDER; aIntent[i] = 23; aHold[i] = 520; return true;
    }
    const mdx = aMemX[i] - aX[i], mdy = aMemY[i] - aY[i];
    if (mdx * mdx + mdy * mdy > 16) { aState[i] = WANDER; aTX[i] = aMemX[i]; aTY[i] = aMemY[i]; }
    else { aState[i] = WANDER; headHome(i, spec); }
    return true;
  }

  function rangeFar(i, spec) {
    const e = aE[i] / spec.maxE;
    const reach = 50 + (0.55 - e) * 160;
    let bx = -1, by = -1, best = -1;
    const a0 = rngL.range(0, 6.2831853);
    for (let k = 0; k < 10; k++) {
      const a = a0 + k * 0.6283;
      const tx = aX[i] + Math.cos(a) * reach, ty = aY[i] + Math.sin(a) * reach;
      if (tx < 4 || ty < 4 || tx > W - 4 || ty > H - 4) continue;
      if (!passable(aSp[i], tx, ty) || terrain[tileAt(tx, ty)] === WATER) continue;
      const cx = (tx / SCELL) | 0, cy = (ty / SCELL) | 0;
      let v = 0;
      for (let q = 0; q < spec.prey.length; q++) {
        const plane = spec.prey[q] * SPLANE, w = spec.preyW[q];
        for (let gy = Math.max(0, cy - 2); gy <= Math.min(SH - 1, cy + 2); gy++)
          for (let gx = Math.max(0, cx - 2); gx <= Math.min(SW - 1, cx + 2); gx++) v += scent[plane + gy * SW + gx] * w;
      }
      v = v * (0.7 + 0.6 * rngL.next()) + rngL.next() * 0.05;
      if (v > best) { best = v; bx = tx; by = ty; }
    }
    if (bx < 0) return false;
    aTX[i] = bx; aTY[i] = by;
    return true;
  }

  function isHiding(i, spec) {
    const J = JUV[spec.key];
    return spec.hides && aAge[i] < (J && J.hideD ? realDays(J.hideD) : spec.mature * 0.22) && aMother[i] >= 0 && aAlive[aMother[i]];
  }

  function rangeOf(spec) { return spec.terr || spec.range || 0; }
  function outsideRange(i, spec) {
    const R = rangeOf(spec);
    if (!R || aHomeX[i] < 0) return false;
    const dx = aX[i] - aHomeX[i], dy = aY[i] - aHomeY[i];
    return dx * dx + dy * dy > R * R;
  }
  function territoryIntruder(i, spec, season) {
    if (!spec.terr || isYoung(i)) return -1;
    const n = neighbours(aX[i], aY[i], 14, scratch2);
    for (let k = 0; k < n; k++) {
      const j = scratch2[k];
      if (!aAlive[j] || j === i || aSp[j] !== aSp[i] || isYoung(j)) continue;
      if (aPack[i] >= 0 && aPack[j] === aPack[i]) continue;
      if (aMother[j] === i || aMother[i] === j) continue;
      if (aSex[j] !== aSex[i]) continue;
      if (aHomeX[i] >= 0) {
        const hx = aX[j] - aHomeX[i], hy = aY[j] - aHomeY[i];
        if (hx * hx + hy * hy > spec.terr * spec.terr * 0.36) continue;
      }
      const dx = aX[j] - aX[i], dy = aY[j] - aY[i];
      if (dx * dx + dy * dy < 196) return j;
    }
    return -1;
  }
  function markBoundary(i, spec) {
    aHomeX[i] = aHomeX[i] < 0 ? aX[i] : aHomeX[i] * 0.997 + aX[i] * 0.003;
    aHomeY[i] = aHomeY[i] < 0 ? aY[i] : aHomeY[i] * 0.997 + aY[i] * 0.003;
  }

  function raiseAlarm(i, spec, threat) {
    if (!spec.alarm) return;
    aMark[i] = 6;
    const n = neighbours(aX[i], aY[i], spec.alarm, scratch2);
    for (let k = 0; k < n; k++) {
      const j = scratch2[k];
      if (!aAlive[j] || j === i || aSp[j] !== aSp[i]) continue;
      if (aState[j] === FLEE || aState[j] === DEFEND) continue;
      const dx = aX[j] - aX[i], dy = aY[j] - aY[i];
      if (dx * dx + dy * dy > spec.alarm * spec.alarm) continue;
      aStress[j] = Math.min(1, aStress[j] + 0.3);
      const tx = threat >= 0 ? aX[threat] - aX[j] : 0, ty = threat >= 0 ? aY[threat] - aY[j] : 0;
      const far = threat < 0 || (tx * tx + ty * ty) > Math.pow(sp[aSp[j]].fleeRange * 1.7, 2);
      if (far) { aState[j] = WARY; aTarget[j] = threat; aHold[j] = 60; }
      else { aState[j] = FLEE; aTarget[j] = threat; aHold[j] = 40; }
    }
  }

  function alertMother(prey, hunter) {
    const m = aMother[prey];
    if (m < 0 || !aAlive[m] || !aAlive[prey]) return;
    const spec = sp[aSp[m]];
    if (!spec.defendYoung || aSex[m] !== 0) return;
    const dx = aX[m] - aX[prey], dy = aY[m] - aY[prey];
    if (dx * dx + dy * dy > 169) return;
    if (rngL.next() < Math.min(0.99, spec.defendYoung * (0.6 + 0.4 * gBold[m]))) { aDefend[m] = hunter; aDefT[m] = 400; aBayT[m] = 400; }
  }

  function playBehaviour(i, spec) {
    if (!isYoung(i) || aE[i] < spec.maxE * 0.55 || aStress[i] > 0.15) return false;
    if (rngL.next() > 0.03) return false;
    const n = neighbours(aX[i], aY[i], 7, scratch2);
    for (let k = 0; k < n; k++) {
      const j = scratch2[k];
      if (!aAlive[j] || j === i || aSp[j] !== aSp[i] || !isYoung(j)) continue;
      aState[i] = FOLLOW; aTX[i] = aX[j]; aTY[i] = aY[j]; aHold[i] = 40 + rngL.int(50);
      aMark[i] = 8;
      return true;
    }
    return false;
  }

  function rearUp(i, spec) {
    if (!spec.rears || isYoung(i)) return false;
    if (rngL.next() > 0.02) return false;
    aState[i] = GROOM;
    aPose[i] = 5; aMark[i] = 11;
    aHold[i] = 45 + rngL.int(40);
    return true;
  }

  function idleBehaviour(i, spec) {
    if (aStress[i] > 0.2 || isYoung(i)) return false;
    if (rngL.next() > 0.012) return false;
    aState[i] = GROOM; aTX[i] = -1; aHold[i] = 70 + rngL.int(90);
    return true;
  }

  function findMate(i, spec) {
    const n = neighbours(aX[i], aY[i], 13, scratch);
    for (let k = 0; k < n; k++) {
      const j = scratch[k];
      if (!aAlive[j] || j === i || aSp[j] !== aSp[i]) continue;
      if (isYoung(j) || aBreedCool[j] > 0 || aPreg[j] > 0) continue;
      if (aSex[j] === aSex[i]) continue;
      if (spec.alphaOnly && !isAlpha(j)) continue;
      if (aE[j] < 0.5 * spec.maxE || related(i, j) || !packFree(i, j)) continue;
      if (spec.caches && (aPack[i] < 0 || aPack[j] !== aPack[i])) continue;
      const dx = aX[j] - aX[i], dy = aY[j] - aY[i];
      if (dx * dx + dy * dy < 169) return j;
    }
    return -1;
  }

  function chaseLeadFor(i, quarry) {
    const p = aPack[i];
    if (p < 0 || p >= PACKS) return i;
    let best = -1, bestScore = -1e9;
    const n = neighbours(aX[quarry], aY[quarry], 26, scratch2);
    for (let k = 0; k < n; k++) {
      const j = scratch2[k];
      if (!aAlive[j] || aSp[j] !== aSp[i] || aPack[j] !== p) continue;
      if (aState[j] !== HUNT || aTarget[j] !== quarry) continue;
      const dx = aX[j] - aX[quarry], dy = aY[j] - aY[quarry];
      const d = Math.sqrt(dx * dx + dy * dy);
      const score = aStam[j] * 14 - d;
      if (score > bestScore) { bestScore = score; best = j; }
    }
    return best < 0 ? i : best;
  }
  function releaseQuarry(i) {
    const p = aPack[i];
    if (p >= 0 && p < PACKS) { packHold[p] = Math.min(packHold[p], 60); }
  }

  function sharePackTarget(i, spec, target) {
    if (spec.social !== 'pack') return;
    const p = aPack[i];
    if (p >= 0 && p < PACKS) { packQuarry[p] = target; packHold[p] = 900; }
    const big = massOf(target) > massOf(i) * 1.4;
    const reach = big ? 52 : 18;
    if (big) {
      aMark[i] = 9;
      pushEvent('A wolf is howling the ' + packName(aPack[i] >= 0 ? aPack[i] : 0) + ' onto a kill.',
                aX[i], aY[i], 'info');
    }
    const n = neighbours(aX[i], aY[i], reach, scratch2);
    for (let k = 0; k < n; k++) {
      const j = scratch2[k];
      if (!aAlive[j] || j === i || aSp[j] !== aSp[i] || aPack[j] !== aPack[i]) continue;
      if (aDigest[j] > 0 || aState[j] === FLEE) continue;
      if (aRole[j] === 3 || (isYoung(j) && JUV[spec.key] && aAge[j] < realDays(JUV[spec.key].huntD))) continue;
      aState[j] = HUNT; aTarget[j] = target; aHuntT[j] = 0; aHold[j] = 0;
      if (big) aMark[j] = 9;
    }
  }

  function packQuarryFor(i, spec) {
    if (spec.social !== 'pack') return -1;
    const p = aPack[i];
    if (p < 0 || p >= PACKS || packHold[p] <= 0) return -1;
    const q = packQuarry[p];
    if (q < 0 || !aAlive[q] || spec.prey.indexOf(aSp[q]) < 0) { packQuarry[p] = -1; return -1; }
    const dx = aX[q] - aX[i], dy = aY[q] - aY[i];
    return (dx * dx + dy * dy < spec.vision * spec.vision * 9) ? q : -1;
  }

  const TRAVEL_MS = { wolf: 2.2, fox: 1.4, lynx: 1.1, bear: 1.0, deer: 1.0, moose: 1.1, rabbit: 0.7, beaver: 0.5, raven: 11, eagle: 13 };
  const TRAVEL_CAP = 1.6, TRAVEL_CAP_FLY = 2.5;
  const aTravel = new Uint8Array(MAX);
  let travTX = -1, travTY = -1;
  function travelTiles(i, spec) {
    aTravel[i] = 0;
    const ms = TRAVEL_MS[spec.key]; if (!ms) return 0;
    const st = aState[i];
    let d2 = 0;
    if (st === WANDER && aTX[i] < 0 && ((spec.carn && !spec.herb) || spec.flies) && aSpeed[i] >= spec.walk * 0.5) {
      aTravel[i] = 1;
      return Math.min(ms * (86400 / cfg.ticksPerDay) / 25 * (spec.flies ? 0.35 : spec.key === 'lynx' ? 0.5 : 0.8),
                      spec.walk / 20 * (spec.flies ? TRAVEL_CAP_FLY : TRAVEL_CAP * 0.75)) * (1 - 0.5 * Math.min(1, aSink[i]));
    }
    travTX = aTX[i]; travTY = aTY[i];
    if (st === SCAVENGE && aCarc[i] >= 0 && cAlive[aCarc[i]]) { travTX = cX[aCarc[i]]; travTY = cY[aCarc[i]]; }
    if (st === WANDER || st === FOLLOW || st === SCAVENGE || (st === DRINK && aTX[i] >= 0) || st === CARRY) {
      if (travTX < 0) return 0;
      const gx = travTX - aX[i], gy = travTY - aY[i]; d2 = gx * gx + gy * gy;
    } else return 0;
    if (d2 < 36) return 0;
    if (aSpeed[i] < spec.walk * 0.5) return 0;
    if (isYoung(i) && ageFrac(i) < 0.15) return 0;
    const t = Math.min(ms * (86400 / cfg.ticksPerDay) / 25, spec.walk / 20 * (spec.flies ? TRAVEL_CAP_FLY : TRAVEL_CAP)) *
              Math.min(1.3, aSpeed[i] / spec.walk) * (1 - 0.5 * Math.min(1, aSink[i]));
    aTravel[i] = 1;
    return Math.min(t, Math.sqrt(d2) - 4);
  }
  function act(i, light, season) {
    const s = aSp[i], spec = sp[s];
    aPX[i] = aX[i]; aPY[i] = aY[i];
    let targetSpeed = 0, dirX = 0, dirY = 0, sprint = false;
    aPose[i] = 0;
    if (!spec.aquatic && !spec.flies && !spec.waterSafe && aTX[i] >= 0) {
      const st0 = aState[i];
      if (st0 !== FLEE && st0 !== HUNT && st0 !== DRINK && st0 !== FOLLOW && st0 !== DEFEND) {
        aTX[i] = Math.max(3, Math.min(W - 3, aTX[i])); aTY[i] = Math.max(3, Math.min(H - 3, aTY[i]));
        const tt0 = tileAt(aTX[i], aTY[i]);
        if ((wetT(tt0) || (terrain[tt0] === WATER && iceT[tt0])) && !ford[tt0] && !spec.lakeSwimmer) { aTX[i] = landFromX[tt0] + 0.5; aTY[i] = landFromY[tt0] + 0.5; }
      }
    }
    if (aHomeX[i] >= 0 && !spec.waterSafe && !spec.aquatic) {
      const th0 = tileAt(aHomeX[i], aHomeY[i]);
      if (terrain[th0] === WATER) { aHomeX[i] = landFromX[th0] + 0.5; aHomeY[i] = landFromY[th0] + 0.5; }
    }

    if (spec.fieldHunt && ((tick + i) & 7) === 0 && aDigest[i] <= 0 && !isYoung(i) &&
        (aState[i] === WANDER || aState[i] === GROOM || (aState[i] === GRAZE && aIntent[i] !== 32)) &&
        aE[i] < spec.maxE * spec.fieldHunt.when && aGut[i] < spec.gutCap * 0.35) {
      const p = bestPrey(i, spec, lightLevel());
      if (p >= 0 && aSp[p] === HARE && (aX[p] - aX[i]) ** 2 + (aY[p] - aY[i]) ** 2 < 64) {
        aState[i] = HUNT; aTarget[i] = p; aIntent[i] = 0; aHold[i] = 0; aHuntT[i] = 0; alertMother(p, i);
      }
    }
    switch (aState[i]) {
      case REST: targetSpeed = 0; break;

      case FLEE: {
        const j = aTarget[i];
        if (aClimb[i] >= 0) {
          const b = aClimb[i];
          dirX = trX[b] - aX[i]; dirY = trY[b] - aY[i];
          const dB = Math.sqrt(dirX * dirX + dirY * dirY);
          targetSpeed = spec.run; sprint = true;
          if (dB < 0.8 || trDown[b]) {
            if (!trDown[b]) { aX[i] = trX[b]; aY[i] = trY[b] + 0.15; aTreed[i] = 300; aState[i] = REST; aSpeed[i] = 0; aStam[i] = Math.max(aStam[i], 0.3); }
            aClimb[i] = -1;
            break;
          }
          if (j >= 0 && aAlive[j] && aSp[j] === SPK.wolf && (aX[j] - aX[i]) ** 2 + (aY[j] - aY[i]) ** 2 < 1.6 &&
              countNear(aX[i], aY[i], 6, SPK.wolf) >= 3 && rngL.next() < 0.004) {
            killerNow = aId[j]; deadNow = aId[i]; causeNow = 'killed';
            addCarcass(aSp[i], aX[i], aY[i], meatOf(i) * (1 + BONES), sizeOf(i));
            killerNow = 0; deadNow = 0; causeNow = '';
            kill(i, 'eaten');
            break;
          }
          break;
        }
        if (j >= 0 && aAlive[j]) {
          dirX = aX[i] - aX[j]; dirY = aY[i] - aY[j];
          const dTh = Math.sqrt(dirX * dirX + dirY * dirY) || 0.001;
          if (dTh < spec.fleeRange * 0.55 && spec.group > 0) {
            const off = ((i * 2654435761) % 1000) / 1000 * 1.5 - 0.75;
            const c = Math.cos(off), sn = Math.sin(off);
            const nx2 = dirX * c - dirY * sn, ny2 = dirX * sn + dirY * c;
            dirX = nx2; dirY = ny2;
          }
          const afterMe = aState[j] === HUNT && aTarget[j] === i;
          const safe = afterMe ? Math.min(Math.max(16, spec.fleeRange * 2.6), spec.vision * 1.6)
                               : spec.fleeRange * 1.5;
          if (dTh < safe && !(aStam[i] < 0.06 && !afterMe)) { if (aHold[i] < 16) aHold[i] = 16; }
          else if (!afterMe && spec.wary > 0 && aE[i] > spec.maxE * 0.45) {
            aState[i] = WARY; aTarget[i] = j; aHold[i] = 110; aTX[i] = -1;
            break;
          }
          if (spec.waterSafe) {
            const tw = tileAt(aX[i], aY[i]);
            dirX = (waterFromX[tw] + 0.5) - aX[i]; dirY = (waterFromY[tw] + 0.5) - aY[i];
          }
          if (spec.aquatic && !sp[aSp[j]].aquatic) {
            let bx = 0, by = 0, bsd = shoreDist[tileAt(aX[i], aY[i])];
            for (let k = 0; k < 12; k++) {
              const a2 = k / 12 * 6.2831853;
              for (const r of [1.5, 3]) {
                const tx = aX[i] + Math.cos(a2) * r, ty = aY[i] + Math.sin(a2) * r;
                if (tx < 1 || ty < 1 || tx > W - 1 || ty > H - 1) continue;
                const tt = tileAt(tx, ty);
                if (!wetFor(tt, spec)) continue;
                const v = shoreDist[tt] + (deep[tt] ? 3 : 0);
                if (v > bsd) { bsd = v; bx = Math.cos(a2); by = Math.sin(a2); }
              }
            }
            if (bx || by) { dirX = bx * dTh; dirY = by * dTh; }
            if (deep[tileAt(aX[i], aY[i])]) { targetSpeed = spec.walk * 0.4; }
          }
          else if (!spec.flies && !spec.aquatic && !spec.strongSwimmer) {
            const base = Math.atan2(dirY, dirX);
            const dryAt = function (a) {
              for (let r = 1.5; r <= 7.5; r += 1.5) {
                const tx = aX[i] + Math.cos(a) * r, ty = aY[i] + Math.sin(a) * r;
                if (!passable(s, tx, ty)) return false;
                const tt = terrain[tileAt(tx, ty)];
                if (tt === WATER && !ford[tileAt(tx, ty)] && !iceT[tileAt(tx, ty)]) return false;
              }
              return true;
            };
            if (!dryAt(base)) {
              const pref = aFleeSide[i] || (((i * 2654435761) >>> 0) & 1 ? 1 : -1);
              let found = 0;
              for (let k = 1; k <= 6 && !found; k++) {
                for (const sg of [pref, -pref]) {
                  const a = base + sg * k * 0.3;
                  if (dryAt(a)) { found = sg; dirX = Math.cos(a) * dTh; dirY = Math.sin(a) * dTh; break; }
                }
              }
              if (found) aFleeSide[i] = found;
            } else if (aFleeSide[i] && rngL.next() < 0.01) aFleeSide[i] = 0;
          }
          if (!spec.waterSafe && !spec.flies && !spec.aquatic) {
            const ax = aX[i] + dirX / dTh * 6, ay = aY[i] + dirY / dTh * 6;
            const aheadT = terrain[tileAt(ax, ay)];
            const waterIsRefuge = wetFor(tileAt(ax, ay), spec) && (spec.strongSwimmer || spec.waterSafe);
            if (!waterIsRefuge && TERRAIN_COVER[aheadT] === 0) {
              const awayAng = Math.atan2(dirY, dirX);
              for (let k = 0; k < 4; k++) {
                const a2 = awayAng + (k % 2 ? 1 : -1) * (0.5 + k * 0.35);
                const cx2 = aX[i] + Math.cos(a2) * 7, cy2 = aY[i] + Math.sin(a2) * 7;
                if (!passable(s, cx2, cy2)) continue;
                if (!spec.strongSwimmer && (terrain[tileAt(cx2, cy2)] === WATER ||
                    terrain[tileAt((aX[i] + cx2) / 2, (aY[i] + cy2) / 2)] === WATER)) continue;
                if (TERRAIN_COVER[terrain[tileAt(cx2, cy2)]] === 1) {
                  dirX = cx2 - aX[i]; dirY = cy2 - aY[i]; break;
                }
              }
            }
          }
          sprint = aStam[i] > 0.05;
          targetSpeed = sprint ? spec.run : spec.walk * 1.4;
          aMark[i] = 1; aPose[i] = 2;
          if (spec.stots && aStam[i] > 0.6 && aHurt[i] < 0.05 && aE[i] > spec.maxE * 0.5) {
            aMark[i] = 10;
            if (aState[j] === HUNT && aTarget[j] === i && rngL.next() < 0.02) {
              aState[j] = WANDER; aTarget[j] = -1; aCool[j] = 80; aHuntT[j] = 0;
            }
          }
        } else aState[i] = WANDER;
        break;
      }

      case WARY: {
        const j = aTarget[i];
        if (j >= 0 && aAlive[j]) {
          dirX = aX[i] - aX[j]; dirY = aY[i] - aY[j];
          const d = Math.sqrt(dirX * dirX + dirY * dirY);
          const appX = aX[i] - aX[j], appY = aY[i] - aY[j];
          const coming = (appX * Math.cos(aHead[j]) + appY * Math.sin(aHead[j])) > 0;
          const hungryW = aE[i] < spec.maxE * 0.45;
          if (spec.freezes) {
            targetSpeed = 0; dirX = aX[j] - aX[i]; dirY = aY[j] - aY[i];
            aPose[i] = 1; aMark[i] = 5;
            break;
          }
          if (d > spec.wary * 0.85 && !coming && !hungryW) {
            targetSpeed = 0; dirX = aX[j] - aX[i]; dirY = aY[j] - aY[i];
          } else if (d > spec.wary * 0.85 && !coming) {
            aState[i] = WANDER; aHold[i] = 0; break;
          } else targetSpeed = d < spec.wary * 0.6 ? spec.walk * 1.25 : spec.walk * 0.7;
          aPose[i] = 5; aMark[i] = 5;
        } else aState[i] = WANDER;
        break;
      }

      case CARRY: {
        dirX = aTX[i] - aX[i]; dirY = aTY[i] - aY[i];
        const d = aTX[i] < 0 ? 0 : Math.sqrt(dirX * dirX + dirY * dirY);
        if (d < 0.9) {
          targetSpeed = 0; aPose[i] = 1; aMark[i] = 2;
          const bite = Math.min(aLoadE[i], spec.maxE * 0.03 + 0.2);
          aLoadE[i] -= bite;
          let fedChick = false;
          if (spec.nests && aNest[i] >= 0 && nestChicks[aNest[i]] > 0) {
            const n = aNest[i];
            if (Math.abs(nestX[n] - aX[i]) < 1.2 && Math.abs(nestY[n] - aY[i]) < 1.2) {
              let hc = -1, he = 1e9;
              for (let k = 0; k <= hiIndex; k++)
                if (aAlive[k] && aNest[k] === n && isYoung(k) && aEggT[k] <= 0 && aE[k] < he) { he = aE[k]; hc = k; }
              const selfE = aE[i] / spec.maxE;
              if (hc >= 0 && aE[hc] < sp[aSp[hc]].maxE * 0.9 && (selfE > 0.45 || (selfE > 0.22 && rngL.next() < 0.5))) { aE[hc] += bite; fedChick = true; aIntent[i] = 10; }
            }
          }
          if (!fedChick) { aE[i] = Math.min(spec.maxE, aE[i] + bite); aGut[i] = Math.min(spec.gutCap * 1.1, aGut[i] + bite); }
          if (aLoadE[i] <= 0.15) {
            addCarcass(aLoad[i], aX[i], aY[i], sp[aLoad[i]].meatWU * 0.12 + 0.1, 0.6);
            const ls = sp[aLoad[i]], meal = ls.meatWU * (spec.key === 'eagle' && ls.aquatic ? (EAGLE_FISH[ls.key] || 1) : 1) * spec.meatF;
            aLoad[i] = -1; aMeals[i]++;
            aDigest[i] = aIntent[i] === 10 ? spec.digest * 0.08 : spec.digest * Math.max(0.1, Math.min(1, meal / (spec.maxE * 0.4)));
            aState[i] = WANDER; aTX[i] = -1;
          }
        } else targetSpeed = spec.walk * (aIntent[i] === 13 ? 0.16 : 0.74);
        break;
      }

      case DEFEND: {
        const j = aTarget[i];
        if (j >= 0 && aAlive[j]) {
          dirX = aX[j] - aX[i]; dirY = aY[j] - aY[i];
          const d = Math.sqrt(dirX * dirX + dirY * dirY);
          targetSpeed = d > 2 ? spec.run * 0.8 : 0;
          aPose[i] = d > 2 ? 2 : 5;
          aMark[i] = 7;
          if (d < 1.6 + spec.radius && aCool[i] <= 0) {
            strikeAt(i, j, spec.defendYoung);
            aCool[i] = 40;
          }
          if (d > 10 || (aState[j] !== HUNT && d > 5)) { aDefend[i] = -1; aDefT[i] = 0; aState[i] = WARY; aTarget[i] = j; aHold[i] = 90; }
        } else { aDefend[i] = -1; aState[i] = WANDER; }
        break;
      }

      case EVICT: {
        const j = aTarget[i];
        if (!(j >= 0 && aAlive[j])) { aState[i] = WANDER; aStage[i] = 0; break; }
        dirX = aX[j] - aX[i]; dirY = aY[j] - aY[i];
        const d = Math.sqrt(dirX * dirX + dirY * dirY) || 0.001;
        aMark[i] = 7;
        const rivalInWater = wetT(tileAt(aX[j], aY[j]));
        if (aLocked[i]) { aWork[i] = 0; aDefT[j] = 400; aDefend[j] = i; }
        if (d > 18 || (rivalInWater && aStage[i] === 0) || ++aWork[i] > 900) {
          aWork[i] = 0; aTarget[i] = -1; aStage[i] = 0;
          aState[i] = WANDER; aTX[i] = aHomeX[i] >= 0 ? aHomeX[i] : aX[i]; aTY[i] = aHomeX[i] >= 0 ? aHomeY[i] : aY[i];
          aHold[i] = 120;
          break;
        }
        const strength = function (k, home) {
          return massOf(k) * (0.75 + 0.25 * gBold[k]) * (0.55 + 0.45 * aE[k] / sp[aSp[k]].maxE) *
                 (1 - 0.5 * aHurt[k]) * (home ? 1.12 : 1);
        };
        const settle = function (winner, loser) {
          const lx = aX[loser] - aX[winner], ly = aY[loser] - aY[winner];
          const ll = Math.sqrt(lx * lx + ly * ly) || 1;
          const tx = Math.max(6, Math.min(W - 6, aX[loser] + lx / ll * 34));
          const ty = Math.max(6, Math.min(H - 6, aY[loser] + ly / ll * 34));
          aState[loser] = WANDER; aTarget[loser] = -1; aTX[loser] = tx; aTY[loser] = ty; aHold[loser] = 360;
          aStage[loser] = 0; aDefend[loser] = -1; aDefT[loser] = 0;
          if (aHomeX[loser] >= 0) { aHomeX[loser] = tx; aHomeY[loser] = ty; }
          aStress[loser] = Math.min(1, aStress[loser] + 0.3);
          aLostTo[loser] = aId[winner]; aLostT[loser] = cfg.ticksPerDay * 4;
          aState[winner] = WANDER; aTarget[winner] = -1; aStage[winner] = 0; aHold[winner] = 90;
          aDefend[winner] = -1; aDefT[winner] = 0;
          aTX[winner] = aHomeX[winner] >= 0 ? aHomeX[winner] : aX[winner];
          aTY[winner] = aHomeX[winner] >= 0 ? aHomeY[winner] : aY[winner];
          aRank[winner] = Math.min(1, aRank[winner] + 0.05);
          aLostTo[winner] = aId[loser]; aLostT[winner] = cfg.ticksPerDay;
        };
        if (aStage[i] === 0) {
          targetSpeed = spec.run * 0.55; aPose[i] = 2;
          if (d < 3.4) {
            aStage[i] = 1; aFightT[i] = 0;
            aState[j] = WARY; aTarget[j] = i; aHold[j] = 200; aTX[j] = -1;
          }
        } else if (aStage[i] === 1) {
          const px = -dirY / d, py = dirX / d;
          const keep = d > 2.6 ? 0.6 : d < 1.6 ? -0.6 : 0;
          dirX = px + (dirX / d) * keep; dirY = py + (dirY / d) * keep;
          targetSpeed = spec.walk * 0.45; aPose[i] = 0;
          if (aState[j] === WARY && aTarget[j] === i) { aHold[j] = Math.max(aHold[j], 60); }
          else if (aState[j] !== EVICT && aState[j] !== DEFEND) { aState[j] = WARY; aTarget[j] = i; aHold[j] = 120; }
          if (++aFightT[i] > 70) {
            const hs = strength(i, true) * rngL.range(0.85, 1.15);
            const rs = strength(j, false) * rngL.range(0.85, 1.15);
            if (hs > rs * 1.18) { settle(i, j); break; }
            if (rs > hs * 1.18) { settle(j, i); break; }
            aStage[i] = 2; aFightT[i] = 0;
            aState[j] = DEFEND; aDefend[j] = i; aDefT[j] = 400; aTarget[j] = i; aHold[j] = 400;
          }
        } else {
          targetSpeed = d > 1.2 ? spec.run * 0.45 : 0; aPose[i] = 5;
          if (aState[j] !== DEFEND) { aState[j] = DEFEND; aDefend[j] = i; aDefT[j] = 400; aTarget[j] = i; aHold[j] = 400; }
          if (d <= 1.25 + spec.radius) {
            const hs0 = strength(i, true), rs0 = strength(j, false);
            const push = Math.max(-0.5, Math.min(0.5, (hs0 - rs0) / (hs0 + rs0) * 3)) * 0.035 + Math.sin(tick * 0.31 + i) * 0.01;
            const ux = dirX / d, uy = dirY / d;
            const nx1 = aX[i] + ux * push, ny1 = aY[i] + uy * push, nx2 = aX[j] + ux * push, ny2 = aY[j] + uy * push;
            if (canStep(i, s, spec, nx1, ny1) && canStep(j, aSp[j], sp[aSp[j]], nx2, ny2)) { aX[i] = nx1; aY[i] = ny1; aX[j] = nx2; aY[j] = ny2; }
            aShove[i] += push;
            aStam[i] = Math.max(0, aStam[i] - 0.004); aStam[j] = Math.max(0, aStam[j] - 0.004);
            aE[i] -= spec.maxE * 0.00025; aE[j] -= sp[aSp[j]].maxE * 0.00025;
            if (spec.segregate && !aLocked[i] && rngL.next() < 0.00004) {
              aLocked[i] = 1; aLocked[j] = 1;
              pushEvent('Two ' + plural(spec) + ' locked antlers and can\'t get apart.', aX[i], aY[i], 'kill');
            }
          }
          if (aLocked[i]) {
            aFightT[i] = 0; aHold[i] = 400; aHold[j] = 400;
            if (rngL.next() < 0.00035) { aLocked[i] = 0; aLocked[j] = 0; settle(i, j); break; }
            break;
          }
          if (d < 1.4 + spec.radius && aCool[i] <= 0 && (aStam[j] < 0.25 || rngL.next() < 0.35)) {
            strikeAt(i, j, spec.bluffs ? 0.12 : 0.22);
            aCool[i] = 26 + rngL.int(14);
          }
          if (aShove[i] > 3 || aStam[j] <= 0.02) { settle(i, j); break; }
          if (aShove[i] < -3 || aStam[i] <= 0.02) { settle(j, i); break; }
          if (++aFightT[i] > 90 + rngL.int(90)) {
            const hs = strength(i, true) * rngL.range(0.8, 1.2);
            const rs = strength(j, false) * rngL.range(0.8, 1.2);
            if (hs >= rs) settle(i, j); else settle(j, i);
          }
        }
        break;
      }

      case GROOM: { targetSpeed = 0; aPose[i] = 6; break; }

      case HUNT: {
        const j = aTarget[i];
        if (aJam[i] > 34) {
          releaseQuarry(i);
          aTarget[i] = -1; aJam[i] = 0; aWallT[i] = 0;
          aState[i] = WANDER; aHold[i] = 150; aTX[i] = -1;
          break;
        }
        if (j >= 0 && aAlive[j]) {
          const toX = aX[j] - aX[i], toY = aY[j] - aY[i];
          const d = Math.sqrt(toX * toX + toY * toY) || 0.001;
          if (spec.flies && sp[aSp[j]].aquatic) {
            const tf = tileAt(aX[j], aY[j]);
            const gone = aSurf[j] <= 0 && (deep[tf] || shoreDist[tf] > 1) && d > 3.5;
            if (gone || ++aHuntT[i] > 420) {
              aHuntT[i] = 0; aState[i] = WANDER; aTarget[i] = -1; aCool[i] = 120; aHold[i] = 100; aPassT[i] = 0;
              break;
            }
            sprint = false; aPose[i] = 0;
            if (aPassT[i] > 0) {
              aPassT[i]--;
              dirX = Math.cos(aHead[i]); dirY = Math.sin(aHead[i]); targetSpeed = spec.run * 0.8;
            } else {
              dirX = toX; dirY = toY; targetSpeed = spec.run * (d > 6 ? 0.85 : 0.7);
              if (d < spec.strike + sp[aSp[j]].radius && aCool[i] <= 0) {
                attack(i, j);
                if (aAlive[j] && aState[i] === HUNT) { aPassT[i] = 35; aCool[i] = 50; }
              }
            }
            break;
          }
          if (aBayT[j] > 0 && aState[j] === DEFEND && aHurt[j] < 0.5 && health(j) > 0.35) {
            const ux = toX / d, uy = toY / d, side = (i & 1) ? 1 : -1;
            const keep = d > 3.4 ? 0.9 : d < 2.4 ? -1.1 : 0;
            dirX = -uy * side + ux * keep; dirY = ux * side + uy * keep;
            targetSpeed = spec.walk * 1.1; aPose[i] = 0; aMark[i] = 7;
            if (++aHuntT[i] > 160 && rngL.next() < 0.006 * (1.6 - gBold[i])) {
              if (aTarget[j] === i) pushEvent(cap1(an(sp[aSp[j]].name.toLowerCase())) + ' stood its ground and the ' +
                plural(spec) + ' gave it up.', aX[j], aY[j], 'info');
              quitHunt(i, j);
            }
            break;
          }

          const myTT = spec.run / 20, preyTT = Math.max(0, aSpeed[j]) / 20;
          const closing = Math.max(0.015, myTT - preyTT);
          const lead = Math.min(d * 0.85, preyTT * (d / closing));
          dirX = aX[j] + Math.cos(aHead[j]) * lead - aX[i];
          dirY = aY[j] + Math.sin(aHead[j]) * lead - aY[i];

          const quarryRunning = aState[j] === FLEE || aPose[j] === 2 ||
                                aSpeed[j] > sp[aSp[j]].walk * 1.25;
          const stalking = !quarryRunning && aState[j] !== WARY && d > spec.strike * 4;

          if (stalking && spec.smell > 0.4) {
            const ux = toX / d, uy = toY / d;
            const blow = ux * Math.cos(windAng) + uy * Math.sin(windAng);
            if (blow > -0.15) {
              const side = (ux * Math.sin(windAng) - uy * Math.cos(windAng)) >= 0 ? 1 : -1;
              const w = Math.min(1, (blow + 0.15) / 1.15) * Math.min(1, d / 10);
              dirX = ux + (-uy * side) * w * 1.25;
              dirY = uy + (ux * side) * w * 1.25;
            }
          }

          let role = 0;
          if (spec.social === 'pack') {
            const lead = chaseLeadFor(i, j);
            if (lead !== i) role = 1;
            if (aStam[i] < 0.14) role = 2;
            if (role === 1 && d > 5) {
              const lookahead = Math.min(9, d * 0.8), off = Math.min(3.5, (d - 5) * 0.5);
              const px = aX[j] + Math.cos(aHead[j]) * lookahead;
              const py = aY[j] + Math.sin(aHead[j]) * lookahead;
              const side = (i & 1) ? 1 : -1;
              dirX = px - Math.sin(aHead[j]) * side * off - aX[i];
              dirY = py + Math.cos(aHead[j]) * side * off - aY[i];
            }
          } else if (aStam[i] < 0.1) role = 2;

          sprint = role !== 2 && d < spec.vision * 0.9 && aStam[i] > 0.05;
          targetSpeed = sprint ? spec.run : (role === 2 ? spec.walk * 1.1 : spec.walk * 1.35);
          if (spec.ambush) {
            const lungeAt = spec.strike + 1.9;
            if (d > lungeAt && !quarryRunning && aHuntT[i] > 100 && d > lungeAt * 1.5) {
              aHuntT[i] = 0; aState[i] = REST; aTarget[i] = -1; aCool[i] = 40; aHold[i] = 90;
              break;
            }
            if (d > lungeAt && !quarryRunning) {
              sprint = false; targetSpeed = spec.walk * (d > lungeAt * 2 ? 0.75 : 0.5);
              dirX = toX; dirY = toY;
              aPose[i] = 0;
            } else if (d > spec.pursuit * 1.5) {
              aHuntT[i] = 0; aState[i] = WANDER; aCool[i] = 90; aHold[i] = 120;
              break;
            } else { sprint = true; targetSpeed = spec.run; aPose[i] = 2; }
          }
          const reach = spec.strike + sp[aSp[j]].radius;
          if (aSpeed[j] < spec.run * 0.45 && d < reach * 2.4) {
            targetSpeed = Math.min(targetSpeed, spec.walk * 1.4 + d * 0.5);
            aPose[i] = 2;
          }
          if (sprint) aPose[i] = 2;

          if (d < spec.strike + sp[aSp[j]].radius && aCool[i] <= 0) {
            const huge = massOf(j) > massOf(i) * 2.6;
            if (huge && spec.social === 'pack' && chaseLeadFor(i, j) !== i) {
              strikeAt(i, j, 0.22); aCool[i] = 30; aMark[i] = 7;
            } else attack(i, j);
          }

          const giveUp = spec.social === 'pack' ? 900 : 520;
          const blown = (aStam[i] < 0.03 && d > spec.strike * 3) || (aStam[i] < 0.17 && d > 6);
          const lostIt = spec.shortChase && aHuntT[i] > 150 && d > spec.notice * 2;
          if (++aHuntT[i] > giveUp || (blown && aHuntT[i] > 120) || lostIt) {
            aGaveAt[i] = tick; aGaveWhy[i] = blown ? 1 : 2;
            aHuntT[i] = 0; aState[i] = WANDER; aCool[i] = 70;
            if (spec.social === 'pack') releaseQuarry(i);
          }
        } else {
          if (aHuntT[i] > 5) { aGaveAt[i] = tick; aGaveWhy[i] = 3; }
          aState[i] = WANDER; aHuntT[i] = 0;
        }
        break;
      }

      case SCAVENGE: {
        const c = aCarc[i];
        if (aIntent[i] === 28 && c >= 0 && cAlive[c]) {
          dirX = aTX[i] - aX[i]; dirY = aTY[i] - aY[i];
          const dd = Math.sqrt(dirX * dirX + dirY * dirY);
          targetSpeed = spec.walk * Math.max(0.15, Math.min(0.45, spec.maxE * 1.2 / Math.max(1, cE0[c])));
          aPose[i] = 1;
          if (dd > 0.01) { cX[c] = aX[i] - dirX / dd * 0.6; cY[c] = aY[i] - dirY / dd * 0.6; }
          if (dd < 0.9 || ++aWork[i] > 1400) { cDragged[c] = 1; aIntent[i] = 29; aWork[i] = 0; }
          break;
        }
        if (aIntent[i] === 29 && c >= 0 && cAlive[c]) {
          targetSpeed = 0; aPose[i] = 1;
          cCover[c] = Math.min(1, cCover[c] + 0.004);
          if (cCover[c] >= 1) {
            aIntent[i] = 0; aState[i] = REST; aHold[i] = 300; aKill[i] = c;
            if (spec.bodyE >= 300 || cE0[c] > 200) pushEvent(cap1(an(spec.name.toLowerCase())) + ' covered up its kill and lay down next to it.', cX[c], cY[c], 'kill');
          }
          break;
        }
        if (c >= 0 && cAlive[c] && cE[c] > 0.5) {
          dirX = cX[c] - aX[i]; dirY = cY[c] - aY[i];
          const d = Math.sqrt(dirX * dirX + dirY * dirY);
          const dodger = spec.key === 'raven' && cE[c] > 15;
          if (d < 5 && !dodger && outrankedAt(i, cX[c], cY[c], c)) {
            aState[i] = WANDER; aTX[i] = -1; aCool[i] = Math.max(aCool[i], 90);
            aShooed[i] = c; aShooT[i] = 420;
            if (cKiller[c] === aId[i] && cE[c] > cE0[c] * 0.4) pushEvent(cap1(an(spec.name.toLowerCase())) + ' has been driven off its own kill.', cX[c], cY[c], 'kill');
            if (spec.flies) {
              const tb = nearestTree(cX[c], cY[c], 12);
              if (tb >= 0) { aTX[i] = trX[tb]; aTY[i] = trY[tb] - 0.2; }
              else { const a2 = Math.atan2(aY[i] - cY[c], aX[i] - cX[c]); aTX[i] = cX[c] + Math.cos(a2) * 7; aTY[i] = cY[c] + Math.sin(a2) * 7; }
            } else {
              const a2 = Math.atan2(aY[i] - cY[c], aX[i] - cX[c]);
              aTX[i] = Math.max(2, Math.min(W - 2, cX[c] + Math.cos(a2) * 7.5));
              aTY[i] = Math.max(2, Math.min(H - 2, cY[c] + Math.sin(a2) * 7.5));
            }
            aIntent[i] = 25; aHold[i] = 420; aWait[i] = c; aShooT[i] = Math.round(cfg.ticksPerDay * 1.5);
            dirX = -dirX; dirY = -dirY; targetSpeed = spec.walk;
            break;
          }
          if (spec.aquatic && terrain[tileAt(cX[c], cY[c])] !== WATER) {
            aState[i] = WANDER; aCarc[i] = -1; aHold[i] = 60; break;
          }
          const cs = cSp[c] >= 0 ? (sp[cSp[c]].radius || 0.4) : 0.4;
          let reach = 0.6 + cs + (spec.radius || 0.4) * 0.6;
          if (aSpeed[i] < spec.walk * 0.2) reach += 0.6;
          if (!spec.swims && !spec.strongSwimmer && wetT(tileAt(cX[c], cY[c])) &&
              !wetT(tileAt(aX[i], aY[i]))) reach += 1.2;
          if (d < reach) {
            targetSpeed = 0; aPose[i] = 1;
            aMemX[i] = cX[c]; aMemY[i] = cY[c];
            const mF = oldMeat(spec, sp[cSp[c]] || spec) ? 1 : spec.meatF;
            const bite = Math.min((cE[c] - boneOf(c, spec)) * mF, spec.maxE * 0.004 + 0.05, gutRoom(i, spec) + carryRoom(i, spec) + 0.005);
            if (bite <= 0.05) {
              if (gutRoom(i, spec) + carryRoom(i, spec) < 0.1 && cE[c] - boneOf(c, spec) > 1) { aState[i] = REST; aHold[i] = 300; aKill[i] = c; aCarc[i] = -1; break; }
              aState[i] = WANDER; aCarc[i] = -1; aHold[i] = 60; aShooed[i] = c; aShooT[i] = 600; break;
            }
            cE[c] -= bite / mF;
            eatInto(i, spec, bite / mF * (mF === 1 ? 1 / (spec.meatF || 1) : 1));
            aMark[i] = 2;
            if (cE[c] <= 0.05) { cAlive[c] = 0; carcassCount--; }
            else if (aE[i] >= spec.maxE * 0.95 && (cE[c] - boneOf(c, spec)) * mF > spec.maxE * 0.08) {
              if (spec.covers && cKiller[c] === aId[i] && cCover[c] < 1) {
                if (!cDragged[c] && cE0[c] * mF <= spec.maxE * 3 && !inCoverAt(cX[c], cY[c]) && coverPoint(i, c)) { aIntent[i] = 28; aWork[i] = 0; }
                else { cDragged[c] = 1; aIntent[i] = 29; }
              } else if (spec.caches2 && rngL.next() < spec.caches2) {
                const piece = Math.min(cE[c] - boneOf(c, spec), (spec.flies ? 0.5 : spec.packMax ? 4 : 1.5) * WU_PER_KG);
                if (piece > 0.3 && cacheSpot(i, spec)) {
                  cE[c] -= piece; aMeat[i] = piece; aState[i] = WANDER; aIntent[i] = 26; aCarc[i] = -1;
                  aShooed[i] = c; aShooT[i] = 0;
                  break;
                }
              }
            }
          } else targetSpeed = spec.walk;
        } else aState[i] = WANDER;
        break;
      }

      case DRINK: {
        dirX = aTX[i] - aX[i]; dirY = aTY[i] - aY[i];
        const d = Math.sqrt(dirX * dirX + dirY * dirY);
        if (d >= 1.6) {
          if (d < aBest[i] - 0.3) { aBest[i] = d; aWork[i] = 0; }
          else if (++aWork[i] > 160) {
            const tw = tileAt(aX[i], aY[i]);
            if (waterDist[tw] < 1e8) {
              aTX[i] = waterFromX[tw] + 0.5; aTY[i] = waterFromY[tw] + 0.5;
              aWatX[i] = aTX[i]; aWatY[i] = aTY[i];
            }
            aWork[i] = 0; aBest[i] = 1e9; aJam[i] = 0;
          }
        }
        if (d < 1.6 || waterDist[tileAt(aX[i], aY[i])] <= 1) {
          aWork[i] = 0; aBest[i] = 1e9;
          targetSpeed = 0; aPose[i] = 1; aMark[i] = 4;
          aWallT[i] = 0;
          aThirst[i] = Math.max(0, aThirst[i] - 0.015);
          if (aThirst[i] <= 0.02) { aState[i] = WANDER; aHold[i] = 0; }
        } else targetSpeed = spec.walk;
        break;
      }

      case DAM: {
        const dm = aDam[i];
        if (dm < 0 || damDone[dm]) { aState[i] = WANDER; aDam[i] = -1; break; }
        dirX = damX[dm] - aX[i]; dirY = damY[dm] - aY[i];
        const dD = Math.sqrt(dirX * dirX + dirY * dirY);
        if (dD >= 1.6) {
          if (dD < aBest[i] - 0.3) { aBest[i] = dD; aWork[i] = 0; }
          else if (++aWork[i] > 420) { aState[i] = WANDER; aDam[i] = -1; aWork[i] = 0; aBest[i] = 1e9; aHold[i] = 200; break; }
        } else { aWork[i] = 0; aBest[i] = 1e9; }
        if (dD < 1.6) {
          targetSpeed = 0; aPose[i] = 1; aMark[i] = 13;
          damProg[dm] += 0.00034;
          if (damProg[dm] >= 1) {
            damProg[dm] = 1; damDone[dm] = 1;
            const laid = floodBehind(damX[dm] | 0, damY[dm] | 0, dm);
            if (laid) pushEvent('A beaver dam flooded the woods behind it.',
                                damX[dm], damY[dm], 'season');
            aState[i] = WANDER; aDam[i] = -1; aHold[i] = 120;
          }
        } else targetSpeed = spec.walk;
        break;
      }

      case FELL: {
        const tr = aTree[i];
        if (tr < 0 || trDown[tr] || trFall[tr] > 0) { aState[i] = WANDER; aTree[i] = -1; aTX[i] = -1; break; }
        dirX = trX[tr] - aX[i]; dirY = trY[tr] - aY[i];
        const dT = Math.sqrt(dirX * dirX + dirY * dirY);
        if (dT >= 1.1) {
          if (dT < aBest[i] - 0.3) { aBest[i] = dT; aWork[i] = 0; }
          else if (++aWork[i] > 420) {
            trBadUntil[tr] = tick + cfg.ticksPerDay * 3;
            aState[i] = WANDER; aTree[i] = -1; aTX[i] = -1; aWork[i] = 0; aBest[i] = 1e9; aHold[i] = 200; break;
          }
        } else { aWork[i] = 0; aBest[i] = 1e9; }
        if (dT < 1.1) {
          targetSpeed = 0; aPose[i] = 1; aMark[i] = 13;
          trCut[tr] += 0.0016 * (0.6 + 0.4 * gSize[i]);
          const gn = Math.min(spec.maxE * 0.0024, gutRoom(i, spec) + 0.002);
          aE[i] = Math.min(spec.maxE, aE[i] + gn); aGut[i] += gn;
          if (trCut[tr] >= 1) {
            trCut[tr] = 1; trFall[tr] = 110;
            nestDown(tr);
            aMeals[i]++; aTree[i] = -1;
            pushEvent('A beaver has brought down a tree.', trX[tr], trY[tr], 'birth');
            aState[i] = WANDER; aHold[i] = 90;
          }
        } else targetSpeed = spec.walk;
        break;
      }

      case GRAZE: {
        if (aIntent[i] === 32 && spec.fieldHunt) {
          dirX = aTX[i] - aX[i]; dirY = aTY[i] - aY[i];
          const d = Math.sqrt(dirX * dirX + dirY * dirY);
          if (d < 0.6 && rngL.next() < 0.01) { aTX[i] = aX[i] + rngL.range(-3, 3); aTY[i] = aY[i] + rngL.range(-3, 3); if (!passable(s, aTX[i], aTY[i])) { aTX[i] = aX[i]; aTY[i] = aY[i]; } }
          targetSpeed = d > 3 ? spec.walk : d > 0.6 ? spec.walk * 0.3 : 0;
          aPose[i] = 1;
          if (((tick + i) & 7) === 0 && aDigest[i] <= 0) {
            const p = bestPrey(i, spec, lightLevel());
            if (p >= 0) { aState[i] = HUNT; aTarget[i] = p; aIntent[i] = 0; aHold[i] = 0; aHuntT[i] = 0; alertMother(p, i); break; }
          }
          if (aPounce[i] > 0) aPounce[i]--;
          else if (targetSpeed <= spec.walk * 1.05 && fieldHareKill(i, spec, targetSpeed < spec.walk * 0.5 ? 1 : 0.5)) { aPounce[i] = 14; aHold[i] = 0; }
          if (hareN[huntCell(aX[i], aY[i])] < 1) aHold[i] = 0;
          break;
        }
        if (aIntent[i] === 22 && spec.smallPrey) {
          const M = spec.smallPrey, c = M.kind * SPLANE + smallCell(aX[i], aY[i]);
          dirX = aTX[i] - aX[i]; dirY = aTY[i] - aY[i];
          const d = Math.sqrt(dirX * dirX + dirY * dirY);
          targetSpeed = d > 3 ? spec.walk : d > 0.4 ? spec.walk * 0.35 : 0;
          aPose[i] = 1;
          if (aPounce[i] > 0) aPounce[i]--;
          else if (targetSpeed === 0 && rngL.next() < 0.021) {
            aPounce[i] = 14;
            const snowF = 1 - Math.min(0.25, snowAt(aX[i], aY[i]) * 0.45);
            const meal = M.rate * 33 * small[c] * snowF * 5.5;
            if (spec.caches2 && aE[i] > spec.maxE * 0.82 && aMeat[i] <= 0 && seasonIndex() !== 3 && cacheSpot(i, spec)) {
              aMeat[i] = meal / (spec.meatF || 1); aIntent[i] = 26; aState[i] = WANDER;
              small[c] = Math.max(0, small[c] - meal / (M.kind ? 45 : 90));
              break;
            }
            let mine = meal; const r0 = cropRoom(i, spec);
            if (r0 > 0 && aE[i] > spec.maxE * 0.3) { const t = Math.min(r0, meal * 0.6); aCrop[i] += t; mine -= t; }
            aE[i] = Math.min(spec.maxE, aE[i] + mine); aGut[i] += mine;
            small[c] = Math.max(0, small[c] - meal / (M.kind ? 45 : 90));
            if (meal > 0) { aMemX[i] = aX[i]; aMemY[i] = aY[i]; }
          }
          if (small[c] < 0.06) aHold[i] = 0;
          break;
        }
        if (spec.caches && season === 3) {
          if (cacheFeed(i, spec, season)) { targetSpeed = 0; aPose[i] = 1; break; }
          const ti3 = tileAt(aX[i], aY[i]);
          dirX = (waterFromX[ti3] + 0.5) - aX[i]; dirY = (waterFromY[ti3] + 0.5) - aY[i];
          targetSpeed = spec.walk;
          break;
        }
        dirX = aTX[i] - aX[i]; dirY = aTY[i] - aY[i];
        const d = Math.sqrt(dirX * dirX + dirY * dirY);
        if (d < 0.7) { targetSpeed = 0; aPose[i] = 1; feed(i, spec); }
        else targetSpeed = spec.walk * Math.min(1, 0.3 + d / 2.5);
        break;
      }

      case COURT: {
        const j = aTarget[i];
        if (aE[i] < spec.maxE * 0.3) { aState[i] = WANDER; aHuntT[i] = 0; break; }
        if (j >= 0 && aAlive[j] && aSp[j] === s) {
          dirX = aX[j] - aX[i]; dirY = aY[j] - aY[i];
          const d = Math.sqrt(dirX * dirX + dirY * dirY);
          if (d < 1.1) {
            targetSpeed = 0; aMark[i] = 3;
            aHuntT[i]++;
            if (aHuntT[i] > 45 && aBreedCool[i] <= 0 && aPreg[i] <= 0 && aPreg[j] <= 0 &&
                aSex[i] !== aSex[j]) {
              const dam = aSex[i] ? j : i;
              aPreg[dam] = spec.gestation;
              if (spec.implant) {
                const dm = ((spec.implant.birthMonth - monthNow()) % 12 + 12) % 12;
                aPreg[dam] = Math.max(YEAR * 0.3, dm / 12 * YEAR) + rngL.range(-0.02, 0.02) * YEAR; aImplanted[dam] = 0;
              }
              let full = rngL.range(spec.litter[0], spec.litter[1] + 0.99);
              if (RUT_UNG[spec.key]) {
                const fl = pop[s] / spec.cap, fat = aE[dam] / spec.maxE;
                const q = Math.max(0, Math.min(1, 1.3 - fl)) * Math.max(0, Math.min(1, (fat - 0.45) / 0.4));
                full = 1 + (rngL.next() < (spec.key === 'deer' ? 0.7 : 0.3) * q ? 1 : 0);
              }
              if (spec.preyBreeder !== undefined) {
                const q = sp[spec.preyBreeder];
                const plenty = Math.min(1.3, preyPlenty(spec.preyBreeder));
                full *= 0.22 + 0.78 * plenty;
              }
              if (spec.packMax && SPK.deer !== undefined && SPK.moose !== undefined) {
                let grownW = 0;
                for (let w = 0; w <= hiIndex; w++) if (aAlive[w] && aSp[w] === s && aAge[w] >= YEAR * 0.5) grownW++;
                const ung = pop[SPK.deer] + 6 * pop[SPK.moose], ungFull = sp[SPK.deer].cap + 6 * sp[SPK.moose].cap;
                const q = (ung / Math.max(1, grownW)) / (ungFull / spec.cap);
                full *= Math.max(0.3, Math.min(1, 0.3 + 0.7 * q));
              }
              aPregN[dam] = Math.max(1, Math.round(full * (1 - 0.55 * aStress[dam])));
              pregCount[s]++;
              aSire[dam] = (dam === i) ? j : i;
              { const sr = aSire[dam]; aSireId[dam] = aId[sr];
                for (let g = 0; g < NG; g++) aSireG[dam * 6 + g] = GENES[g][sr]; aSireGeno[dam] = aGeno[sr];
                for (let w = 0; w < HS; w++) aSireHap[dam * HS + w] = aHap[sr * HS + w]; aSireKnown[dam] = 1; aSireRate[dam] = aAgeRate[sr];
                if (!aChr[sr]) founderChr(sr); aSireChr[dam] = aChr[sr]; }
              aBreedCool[dam] = spec.breedGap;
              const sire0 = dam === i ? j : i;
              aBreedCool[sire0] = Math.max(aBreedCool[sire0], MONO[spec.key] ? spec.breedGap : cfg.ticksPerDay * 1.5);
              if (spec.terr > 0 && !spec.packMax && (aPack[i] < 0 || aPack[j] < 0 || (MONO[spec.key] && aPack[i] !== aPack[j]))) {
                const fam = (packCount[s] = (packCount[s] + 1) % PACKS);
                aPack[i] = fam; aPack[j] = fam;
                const mx = (aX[i] + aX[j]) * 0.5, my = (aY[i] + aY[j]) * 0.5;
                aHomeX[i] = mx; aHomeY[i] = my; aHomeX[j] = mx; aHomeY[j] = my;
              }
              if (spec.packMax && aPack[i] < 0 && aPack[j] < 0) {
                const np = (packCount[s] = (packCount[s] + 1) % PACKS);
                aPack[i] = np; aPack[j] = np;
              } else if (spec.packMax && (aPack[i] < 0 || aPack[j] < 0)) {
                joinPack(aPack[i] < 0 ? i : j, aPack[i] < 0 ? j : i);
              }
              aHuntT[i] = 0; aHuntT[j] = 0;
              aState[i] = WANDER; aState[j] = WANDER;
              pushEvent('A pair of ' + plural(spec) + ' have paired off.', aX[i], aY[i], 'birth');
            }
          } else targetSpeed = spec.walk * 1.1;
        } else aState[i] = WANDER;
        break;
      }

      case FOLLOW: {
        if (!spec.aquatic && !spec.waterSafe && aTX[i] >= 0) {
          const tf = tileAt(aTX[i], aTY[i]);
          const m = aMother[i];
          const mumIn = m >= 0 && aAlive[m] && wetT(tileAt(aX[m], aY[m]));
          if (lakeWater(tf) && !mumIn) { aTX[i] = landFromX[tf] + 0.5; aTY[i] = landFromY[tf] + 0.5; }
        }
        dirX = aTX[i] - aX[i]; dirY = aTY[i] - aY[i];
        const d = Math.sqrt(dirX * dirX + dirY * dirY);
        if (d < 1.6) { aState[i] = WANDER; aTX[i] = -1; targetSpeed = spec.walk * 0.5; }
        else targetSpeed = spec.walk * (d > 9 ? 1.5 : 1.0);
        break;
      }

      default: {
        if (aTX[i] >= 0) {
          dirX = aTX[i] - aX[i]; dirY = aTY[i] - aY[i];
          if (dirX * dirX + dirY * dirY < 1.6) {
            aTX[i] = -1;
            if (aIntent[i] === 9 || aIntent[i] === 10) aHold[i] = 0;
          }
          targetSpeed = spec.walk * (aIntent[i] === 23 ? 1.0 : 0.85);
        } else {
          aPhase[i] += 0.012;
          const wob = Math.sin(aPhase[i] * 1.7) * 0.6 + Math.sin(aPhase[i] * 0.6) * 0.5;
          const rove = (spec.carn && !spec.herb) || spec.flies || aE[i] < spec.maxE * 0.4;
          aHead[i] += wob * (rove ? 0.008 : 0.03);
          dirX = Math.cos(aHead[i]); dirY = Math.sin(aHead[i]);
          targetSpeed = spec.walk * (rove ? 1 : 0.78);
          if (spec.group > 0 && groupSense(i, spec, season)) {
            const ceiling = groupCeiling(spec, season);
            const over = ceiling > 0 && grp.n >= ceiling;
            const pull = over ? -0.09 : 0.05;
            dirX += grp.sx * (over ? 2.6 : 1.6) + grp.hx / grp.n * 0.7 + (grp.x - aX[i]) * pull;
            dirY += grp.sy * (over ? 2.6 : 1.6) + grp.hy / grp.n * 0.7 + (grp.y - aY[i]) * pull;
          } else if (spec.group === 0) {
            const n2 = neighbours(aX[i], aY[i], 4.5, scratch2);
            for (let k = 0; k < n2; k++) {
              const j = scratch2[k];
              if (!aAlive[j] || j === i || massOf(j) < spec.bodyE * 0.3) continue;
              const ddx = aX[j] - aX[i], ddy = aY[j] - aY[i], dd = ddx * ddx + ddy * ddy;
              if (dd > 20 || dd < 0.0001) continue;
              dirX -= ddx / dd * 2.2; dirY -= ddy / dd * 2.2;
            }
          }
        }
      }
    }

    const EDGE = 7;
    if (aX[i] < EDGE) dirX += (EDGE - aX[i]) * 0.25;
    else if (aX[i] > W - EDGE) dirX -= (aX[i] - (W - EDGE)) * 0.25;
    if (aY[i] < EDGE) dirY += (EDGE - aY[i]) * 0.25;
    else if (aY[i] > H - EDGE) dirY -= (aY[i] - (H - EDGE)) * 0.25;

    if (spec.aquatic) {
      let openX = 0, openY = 0, shut = 0;
      for (let k = 0; k < 8; k++) {
        const cx = COS8[k], cy = SIN8[k];
        if (terrain[tileAt(aX[i] + cx * 1.7, aY[i] + cy * 1.7)] === WATER) { openX += cx; openY += cy; }
        else shut++;
      }
      if (shut) { dirX += openX * 1.3; dirY += openY * 1.3; }
    }

    const chasing = aState[i] === HUNT || aState[i] === FLEE;

    if (spec.aquatic && spec.spawnRun === season && aAge[i] > spec.mature) {
      const ti7 = tileAt(aX[i], aY[i]);
      let ux = 0, uy = 0;
      if (wkind[ti7] < W_RIFFLE && fastDist[ti7] < 1e8) {
        const vx = (fastFromX[ti7] + 0.5) - aX[i], vy = (fastFromY[ti7] + 0.5) - aY[i];
        const L = Math.sqrt(vx * vx + vy * vy);
        if (L > 0.001) { ux = vx / L; uy = vy / L; }
      } else {
        let bestE = elev[ti7];
        for (let k = 0; k < 8; k++) {
          const a2 = (k / 8) * 6.2831853;
          const tx = aX[i] + Math.cos(a2) * 1.6, ty = aY[i] + Math.sin(a2) * 1.6;
          const t7 = tileAt(tx, ty);
          if (terrain[t7] !== WATER) continue;
          if (elev[t7] > bestE) { bestE = elev[t7]; ux = Math.cos(a2); uy = Math.sin(a2); }
        }
      }
      if (ux || uy) {
        dirX += ux * 9.0; dirY += uy * 9.0;
        targetSpeed = Math.max(targetSpeed, spec.walk * 1.9);
        if (spec.leaps && wkind[ti7] === W_LADDER && aLeap[i] <= 0 && rngL.next() < 0.05)
          aLeap[i] = 30;
      }
    }

    if (spec.aquatic && spec.spawnRun !== season &&
        !(spec.wkindMask & (1 << wkind[tileAt(aX[i], aY[i])]))) {
      let bx = 0, by = 0, found = false;
      const ti6 = tileAt(aX[i], aY[i]);
      if ((spec.wkindMask & ((1 << W_RIFFLE) | (1 << W_RAPID) | (1 << W_LADDER))) &&
          fastDist[ti6] < 1e8) {
        const vx = (fastFromX[ti6] + 0.5) - aX[i], vy = (fastFromY[ti6] + 0.5) - aY[i];
        const L = Math.sqrt(vx * vx + vy * vy);
        if (L > 0.001) { bx = vx / L; by = vy / L; found = true; }
      } else {
        for (let r = 2; r <= 6 && !found; r += 2) {
          for (let k = 0; k < 8; k++) {
            const a2 = (k / 8) * 6.2831853;
            const tx = aX[i] + Math.cos(a2) * r, ty = aY[i] + Math.sin(a2) * r;
            const t6 = tileAt(tx, ty);
            if (terrain[t6] !== WATER) continue;
            if (!(spec.wkindMask & (1 << wkind[t6]))) continue;
            bx = Math.cos(a2); by = Math.sin(a2); found = true; break;
          }
        }
      }
      if (found) { dirX += bx * 4.5; dirY += by * 4.5; }
    }

    if (!spec.aquatic && !spec.flies) {
      const mE = 4;
      if (aX[i] < mE || aX[i] > W - mE || aY[i] < mE || aY[i] > H - mE) {
        if (aX[i] < mE) dirX += (mE - aX[i]) * 2; else if (aX[i] > W - mE) dirX -= (aX[i] - (W - mE)) * 2;
        if (aY[i] < mE) dirY += (mE - aY[i]) * 2; else if (aY[i] > H - mE) dirY -= (aY[i] - (H - mE)) * 2;
        if (aState[i] !== REST && targetSpeed < spec.walk * 0.5) targetSpeed = spec.walk * 0.5;
      }
      const here2 = terrain[tileAt(aX[i], aY[i])];
      if (here2 === WATER && wetFor(tileAt(aX[i], aY[i]), spec)) {
        const crossing = (aShy[i] >= shyNeed(i, spec) && (spec.lakeSwimmer || !lakeWater(tileAt(aX[i], aY[i])))) ||
                         (aState[i] === FLEE && (spec.strongSwimmer || spec.swims));
        if (!crossing && spec.hatesWater) { dirX *= 0.15; dirY *= 0.15; }
        const ti4 = tileAt(aX[i], aY[i]);
        if (crossing) {
          dirX += Math.cos(aHead[i]) * 6.0; dirY += Math.sin(aHead[i]) * 6.0;
          targetSpeed = Math.max(targetSpeed, spec.walk * 1.2);
        } else {
          const wadingMoose = spec.lakeSwimmer && aState[i] === GRAZE && shoreDist[ti4] <= 2 && season !== 3;
          if (aState[i] !== DRINK && aState[i] !== DEFEND && !wadingMoose) targetSpeed = Math.max(targetSpeed, spec.walk * 0.9);
          let outX = (landFromX[ti4] + 0.5) - aX[i], outY = (landFromY[ti4] + 0.5) - aY[i];
          const L3 = Math.sqrt(outX * outX + outY * outY);
          if (L3 > 0.0001) {
            const deep = shoreDist[ti4] > 2 ? Math.min(4, shoreDist[ti4] / 2) : 1;
            if (shoreDist[ti4] > 3) { dirX *= 0.2; dirY *= 0.2; }
            dirX += outX / L3 * 7.5 * deep; dirY += outY / L3 * 7.5 * deep;
          }
        }
      } else if (aState[i] !== FLEE && aState[i] !== DRINK) {
        const ahead = tileAt(aX[i] + Math.cos(aHead[i]) * 1.6, aY[i] + Math.sin(aHead[i]) * 1.6);
        if (wetT(ahead) && !ford[ahead]) {
          const shy = spec.hatesWater ? 4.6 : spec.strongSwimmer ? 1.0 : 3.4;
          const goalD = aTX[i] >= 0 ? Math.abs(aTX[i] - aX[i]) + Math.abs(aTY[i] - aY[i]) : 0;
          const bound = goalD > 5 || aState[i] === HUNT || aState[i] === FOLLOW || aState[i] === EVICT;
          aShy[i] = Math.min(400, aShy[i] + (bound ? 3 : 1));
          if (aShy[i] < shyNeed(i, spec)) {
            const ti2 = tileAt(aX[i], aY[i]);
            let awayX = aX[i] - (waterFromX[ti2] + 0.5), awayY = aY[i] - (waterFromY[ti2] + 0.5);
            const L2 = Math.sqrt(awayX * awayX + awayY * awayY) || 1;
            dirX += awayX / L2 * (chasing ? 1.1 : shy); dirY += awayY / L2 * (chasing ? 1.1 : shy);
          }
        } else if (aShy[i] > 0) aShy[i] -= 1;
      }
    }

    if (aWallT[i] > 0 && (aState[i] === FLEE || aState[i] === EVICT) && (spec.swims || spec.strongSwimmer))
      aWallT[i] = 0;
    if (aWallT[i] > 0) {
      const ti = tileAt(aX[i], aY[i]);
      let tgx, tgy;
      if (!spec.aquatic && waterDist[ti] <= 4) {
        let nx2 = aX[i] - (waterFromX[ti] + 0.5), ny2 = aY[i] - (waterFromY[ti] + 0.5);
        const L = Math.sqrt(nx2 * nx2 + ny2 * ny2) || 1;
        nx2 /= L; ny2 /= L;
        tgx = -ny2 * aWall[i] + nx2 * 0.25;
        tgy = nx2 * aWall[i] + ny2 * 0.25;
      } else { tgx = Math.cos(aHead[i]); tgy = Math.sin(aHead[i]); }
      const wpush = chasing ? 0.9 : 2.6;
      dirX += tgx * wpush; dirY += tgy * wpush;
      aWallT[i]--;
    }

    if (aWorm[i] > 0.35 && aSp[i] === SPK.moose && (dirX || dirY) && aState[i] !== FLEE) {
      const a9 = Math.atan2(dirY, dirX) + (aWorm[i] - 0.3) * 1.6 * ((aId[i] & 1) ? 1 : -1);
      const L9 = Math.sqrt(dirX * dirX + dirY * dirY);
      dirX = Math.cos(a9) * L9; dirY = Math.sin(a9) * L9;
    }
    if (dirX || dirY) {
      const L9 = Math.sqrt(dirX * dirX + dirY * dirY);
      const ux9 = dirX / L9, uy9 = dirY / L9;
      const st9 = aState[i];
      const urgent = st9 === FLEE || st9 === HUNT || st9 === DEFEND || chasing ||
                     (aWallT[i] > 0 && aJam[i] > 8);
      const k9 = (urgent || spec.aquatic) ? 1 : 0.3;
      aDesX[i] += (ux9 - aDesX[i]) * k9; aDesY[i] += (uy9 - aDesY[i]) * k9;
      if (aDesX[i] * aDesX[i] + aDesY[i] * aDesY[i] > 0.0004) { dirX = aDesX[i]; dirY = aDesY[i]; }
      else { dirX = ux9; dirY = uy9; }
    }
    if (dirX || dirY) {
      const want = Math.atan2(dirY, dirX);
      let diff = want - aHead[i];
      while (diff > Math.PI) diff -= 6.2831853;
      while (diff < -Math.PI) diff += 6.2831853;
      const cap = (spec.flies && !landed(i)) ? 0.07 + (1 - Math.min(1, aSpeed[i] / Math.max(0.6, spec.run))) * 0.16
                                             : 0.24 + (1 - Math.min(1, aSpeed[i] / Math.max(0.6, spec.run))) * 0.52;
      aHead[i] += Math.max(-cap, Math.min(cap, diff));
    }

    { const ob = bodyAge(i), af = ageFrac(i);
      const tire = (ob > 0.6 ? 1 + (ob - 0.6) * 1.6 : 1) * (af < 1 ? 1 + (1 - af) * 0.6 : 1);
      if (sprint) aStam[i] = Math.max(0, aStam[i] - spec.stamDrain * tire / gStam[i]);
      else aStam[i] = Math.min(1, aStam[i] + spec.stamRec * gStam[i] / tire * (aThirst[i] > 0.7 ? 0.5 : 1)); }

    const terr = terrain[tileAt(aX[i], aY[i])];
    let mult = (spec.flies || spec.aquatic) ? 1 : TERRAIN_SPEED[terr];
    if (!spec.flies && !spec.aquatic && (dirX || dirY)) {
      const L0 = Math.sqrt(dirX * dirX + dirY * dirY);
      const up = elev[tileAt(aX[i] + dirX / L0, aY[i] + dirY / L0)] - elev[tileAt(aX[i], aY[i])];
      mult *= 1 - Math.max(-0.08, Math.min(0.3, up * 14));
    }
    if (spec.aquatic) {
      const k = waterWarmth();
      const st8 = aState[i];
      const burst = st8 === FLEE || st8 === HUNT;
      const pikeLunge = spec.ambush && st8 === HUNT;
      mult *= burst ? (pikeLunge ? 0.82 + 0.18 * k : 0.55 + 0.45 * k) : 0.3 + 0.7 * k;
    }
    if (season === 3 && !spec.flies && !spec.aquatic && !spec.snowPaws) {
      mult *= 1 - Math.min(0.3, 0.12 + massOf(i) / 3200);
    }
    let growth = (0.55 + 0.45 * ageFrac(i)) * gSpeed[i];
    const old = bodyAge(i);
    if (old > 0.7) growth *= 1 - Math.min(0.3, (old - 0.7) * 0.9);
    if (aHurt[i] > 0) growth *= 1 - aHurt[i] * (aHurtKind[i] === 2 ? 0.25 : 0.12);
    growth *= injSlow(i);
    growth *= (1 - 0.15 * aCond[i * NCOND + C_HEART]) * (1 - 0.1 * aCond[i * NCOND + C_SPINE]) * Math.max(0.7, 1 - 0.06 * loadExcess(i));
    growth *= sickSlow(i);
    const sink = snowNowBase > 0 ? sinkOf(i) : 0;
    aSink[i] = sink;
    if (sink > 0.15) growth *= 1 - 0.7 * Math.min(1, (sink - 0.15) / 0.85);
    const want = targetSpeed * growth;
    const heavy = 1 / (1 + massOf(i) / 900);
    const rise = spec.run * (0.085 + 0.115 * heavy);
    const fall = spec.run * 0.22;
    const dv = want - aSpeed[i];
    aSpeed[i] += dv > 0 ? Math.min(dv, rise) : Math.max(dv, -fall);
    const v = aSpeed[i] * mult / 20;
    if (v > 0.0001) {
      if (!passable(s, aX[i], aY[i])) {
        let got = false;
        for (let ring = 1; ring <= 4 && !got; ring++) {
          for (let k = 0; k < 12; k++) {
            const a2 = (k / 12) * 6.2831853;
            const tx = aX[i] + Math.cos(a2) * ring, ty = aY[i] + Math.sin(a2) * ring;
            if (passable(s, tx, ty)) { aX[i] = tx; aY[i] = ty; aJam[i] = 0; got = true; break; }
          }
        }
        if (!got && !spec.aquatic) {
          const ti5 = tileAt(aX[i], aY[i]);
          const bx = landFromX[ti5] + 0.5, by = landFromY[ti5] + 0.5;
          const dx5 = bx - aX[i], dy5 = by - aY[i];
          const L5 = Math.sqrt(dx5 * dx5 + dy5 * dy5);
          if (L5 > 0.0001) {
            const st = Math.min(L5, 0.9);
            const tx = aX[i] + dx5 / L5 * st, ty = aY[i] + dy5 / L5 * st;
            aX[i] = tx; aY[i] = ty; aJam[i] = 0; aHead[i] = Math.atan2(dy5, dx5);
          }
        }
      }
      travTX = -1; const tv = travelTiles(i, spec);
      const vAll = tv > v ? tv : v;
      const nSub = vAll > 0.6 ? Math.min(60, Math.ceil(vAll / 0.45)) : 1;
      for (let sub = 0; sub < nSub; sub++) {
        const v = vAll / nSub;
        if (sub > 0) {
          if (travTX >= 0) {
            const gx = travTX - aX[i], gy = travTY - aY[i];
            if (gx * gx + gy * gy < 1) break;
            if (aWallT[i] === 0) aHead[i] = Math.atan2(gy, gx);
          }
        }
        if (!spec.aquatic && !spec.flies && !spec.waterSafe && !spec.lakeSwimmer && v > 0 &&
            aState[i] !== FLEE && aState[i] !== DRINK &&
            !(aState[i] === HUNT && aTarget[i] >= 0 && aAlive[aTarget[i]] && wetT(tileAt(aX[aTarget[i]], aY[aTarget[i]])))) {
          const here = wetT(tileAt(aX[i], aY[i]));
          const iceShy = spec.herb && !spec.prey.length && !aTravel[i] && aState[i] !== FOLLOW;
          const dryAt = (h, d) => {
            const x = aX[i] + Math.cos(h) * d, y = aY[i] + Math.sin(h) * d;
            if (x < 0 || y < 0 || x >= W || y >= H) return false;
            const tq = tileAt(x, y);
            return !wetT(tq) && !(iceShy && terrain[tq] === WATER && iceT[tq]);
          };
          if (!here && !dryAt(aHead[i], Math.max(v, 0.6))) {
            for (let a = 1; a <= 6; a++) {
              const da = a * 0.2;
              if (dryAt(aHead[i] + da, 0.8)) { aHead[i] += da; break; }
              if (dryAt(aHead[i] - da, 0.8)) { aHead[i] -= da; break; }
            }
          } else if (here) {
            for (let a = 0; a <= (aTX[i] >= 0 ? 3 : 8); a++) {
              const da = a * 0.2;
              if (dryAt(aHead[i] + da, 1.2)) { aHead[i] += da; break; }
              if (a && dryAt(aHead[i] - da, 1.2)) { aHead[i] -= da; break; }
            }
          }
        }
        let nx = aX[i] + Math.cos(aHead[i]) * v, ny = aY[i] + Math.sin(aHead[i]) * v;
        if (!canStep(i, s, spec, nx, ny)) {
          if (aWallT[i] === 0) {
            let dir = rngL.next() < 0.5 ? 1 : -1, bestDot = -1e9;
            let gx = dirX, gy = dirY;
            if (!gx && !gy) {
              const hasT = aTX[i] >= 0;
              gx = (hasT ? aTX[i] : aX[i] + Math.cos(aHead[i]) * 10) - aX[i];
              gy = (hasT ? aTY[i] : aY[i] + Math.sin(aHead[i]) * 10) - aY[i];
            }
            for (let c = 0; c < 2; c++) {
              const cand = c ? -1 : 1;
              for (let a = 1; a <= 8; a++) {
                const alt = aHead[i] + cand * a * 0.39;
                if (!canStep(i, s, spec, aX[i] + Math.cos(alt) * v * 2.5, aY[i] + Math.sin(alt) * v * 2.5)) continue;
                const dot = Math.cos(alt) * gx + Math.sin(alt) * gy;
                if (dot > bestDot) { bestDot = dot; dir = cand; }
                break;
              }
            }
            aWall[i] = dir; aWallT[i] = 140;
          } else aWallT[i] = 140;
          let found = false;
          for (let a = 1; a <= 9; a++) {
            const alt = aHead[i] + aWall[i] * a * 0.36;
            const tx = aX[i] + Math.cos(alt) * v, ty = aY[i] + Math.sin(alt) * v;
            if (canStep(i, s, spec, tx, ty)) { aHead[i] = alt; nx = tx; ny = ty; found = true; break; }
          }
          if (!found) {
            aHead[i] += aWall[i] * 1.1; aWall[i] = -aWall[i]; aWallT[i] = 140;
            nx = aX[i]; ny = aY[i];
          }
          aJam[i] = Math.min(600, aJam[i] + 4);
        } else if (aJam[i] > 0) {
          aJam[i] -= aJam[i] > 2 ? 2 : aJam[i];
        }
        aDist[i] += Math.abs(nx - aX[i]) + Math.abs(ny - aY[i]);
        aVX[i] = aVX[i] * 0.94 + (nx - aX[i]) * 0.06;
        aVM[i] = aVM[i] * 0.94 + (Math.abs(nx - aX[i]) + Math.abs(ny - aY[i])) * 0.06;
        aX[i] = nx; aY[i] = ny;
      }
      if (aFlipT[i] < 60000) aFlipT[i]++;
      const keepFace = (aShove[i] !== 0 && aState[i] === EVICT) || aLocked[i] || aBayT[i] > 0;
      const thr = Math.max(1e-5, aVM[i] * 0.12);
      if (!keepFace && aFlipT[i] > 6) {
        if (!aFlip[i] && aVX[i] < -thr) { aFlip[i] = 1; aFlipT[i] = 0; }
        else if (aFlip[i] && aVX[i] > thr) { aFlip[i] = 0; aFlipT[i] = 0; }
      }
      if (aPose[i] === 0 && aSpeed[i] > spec.walk * 1.35) aPose[i] = 2;
    }

    noteWater(i, spec);
    if (!spec.aquatic && !spec.waterSafe && !spec.flies) {
      const tw = tileAt(aX[i], aY[i]);
      if (wetT(tw)) {
        if (++aWetT[i] > 150 && aState[i] !== FLEE && !(spec.key === 'moose' && aState[i] === GRAZE)) {
          aState[i] = WANDER; aTX[i] = landFromX[tw] + 0.5; aTY[i] = landFromY[tw] + 0.5; aHold[i] = 90; aIntent[i] = 0; aWetT[i] = 0;
        }
      } else aWetT[i] = 0;
    }

    const hungry3 = aE[i] < spec.maxE * 0.4 && !spec.aquatic;
    const atPile = spec.caches && seasonIndex() === 3 && aState[i] === GRAZE;
    if (atPile) aStillT[i] = 0;
    else if (aState[i] === WANDER || aState[i] === GRAZE || aState[i] === FOLLOW ||
        aState[i] === WARY || aState[i] === SCAVENGE || (hungry3 && aState[i] === HUNT)) {
      if (++aStillT[i] >= (hungry3 ? 400 : 260)) {
        const dx3 = aX[i] - aStillX[i], dy3 = aY[i] - aStillY[i];
        if (dx3 * dx3 + dy3 * dy3 < (hungry3 ? 100 : 9)) {
          aState[i] = WANDER; aHold[i] = 300; aTarget[i] = -1; aNoFood[i] = 0;
          aIntent[i] = hungry3 ? 5 : 0;
          const away = rngL.range(0, 6.2831853);
          aTX[i] = Math.max(6, Math.min(W - 6, aX[i] + Math.cos(away) * 48));
          aTY[i] = Math.max(6, Math.min(H - 6, aY[i] + Math.sin(away) * 48));
          if (hungry3 && spec.range && !spec.terr) { aHomeX[i] = aTX[i]; aHomeY[i] = aTY[i]; }
        }
        aStillT[i] = 0; aStillX[i] = aX[i]; aStillY[i] = aY[i];
      }
    } else { aStillT[i] = 0; aStillX[i] = aX[i]; aStillY[i] = aY[i]; }

    if (aHurt[i] > 0.06 && aSpeed[i] > spec.walk * 0.4) {
      const rate = aHurt[i] * (aHurtKind[i] === 2 ? 0.10 : 0.045);
      if (rngL.next() < rate) spill(aX[i], aY[i], Math.min(0.62, 0.06 + aHurt[i] * 0.62), massOf(i));
    }

    const frac = targetSpeed / spec.run;
    const gz = gSize[i];
    if (aUpk[i] === 0) {
      const g75 = Math.pow(gz, 0.75);
      aUpk[i] = g75 * (0.82 + 0.18 * gSpeed[i]) * (0.96 + 0.04 * gSense[i]) * (0.97 + 0.03 * gStam[i]);
      aMoveK[i] = gSpeed[i] * gSpeed[i] * g75;
    }
    if (aCrop[i] > 0 && aE[i] < spec.maxE * 0.3) { const sw = Math.min(aCrop[i], spec.maxE * 0.002); aCrop[i] -= sw; aE[i] += sw; }
    let cost = spec.idle * aUpk[i] + spec.move * frac * frac * 4 * aMoveK[i];
    if (aState[i] === REST || (aState[i] === WARY && spec.freezes && targetSpeed === 0)) cost = spec.idle * (spec.winterSleep && denSeason() ? 0.10 : 0.5);
    if (spec.coldBlooded) cost *= 0.16 + (COLDWATER[spec.key] ? 0.5 : 0.84) * waterWarmth();
    else if (season === 3) cost *= (spec.winterSlow ? 0.82 : spec.winterHardy ? 0.96 : 1.15) * (1 - 0.22 * (gz - 1));
    cost *= sickCost(i, season);
    if (aPreg[i] > 0 && !spec.coldBlooded && !spec.field && !spec.winterSleep) cost *= 1.08;
    { const sk = aSink[i]; if (sk > 0.1 && frac > 0.05) cost += spec.move * frac * frac * 4 * Math.min(1.2, sk) * 2.2; }
    cost *= 0.40 + 0.60 * ageFrac(i);
    if (spec.key === 'wolf' || spec.key === 'lynx' || spec.key === 'fox') cost *= PRED_COST;
    cost *= spec.costK;
    aE[i] -= cost;
    if (ageFrac(i) >= 1) { costSum[aSp[i]] += cost; costN[aSp[i]]++; }
    if (!injuryTick(i, spec)) return;
    if (aCond[i * NCOND + C_HEART] > 0) aE[i] -= cost * 0.08 * aCond[i * NCOND + C_HEART];
    if (aHurt[i] > 0) {
      const heal = aHurtKind[i] === 2 ? 0.0000015 : 0.000022;
      aHurt[i] = Math.max(0, aHurt[i] - heal);
      aE[i] -= cost * aHurt[i] * 0.5;
      if (aHurt[i] <= 0.02) { aHurt[i] = 0; aHurtKind[i] = 0; }
    }

    const Jn = JUV[spec.key];
    const fedTill = Jn ? realDays(Jn.huntD && spec.prey.length && !spec.packMax && !spec.winterSleep ? Math.max(Jn.weanD, Jn.huntD) : Jn.weanD) : sp[aSp[i]].mature * 0.45;
    if (aAge[i] < fedTill) {
      const mum = aMother[i];
      if (mum >= 0 && aAlive[mum] && aE[i] < spec.maxE * 0.75) {
        const mspec = sp[aSp[mum]];
        if (aE[mum] > mspec.maxE * (mspec.winterSleep ? 0.12 : 0.3)) {
          const dx = aX[mum] - aX[i], dy = aY[mum] - aY[i];
          if (dx * dx + dy * dy < 9) {
            if (milkTick[mum] !== tick) {
              let nY = 0;
              const nn = neighbours(aX[mum], aY[mum], 3, nurseBuf);
              for (let k = 0; k < nn; k++) { const c = nurseBuf[k]; if (aAlive[c] && aMother[c] === mum && isYoung(c)) nY++; }
              const rate = mspec.idle * mspec.costK * (denned(mum) ? 0.12 * (0.4 + 0.3 * Math.max(1, nY)) : 0.8 + 0.45 * Math.max(1, nY));
              const since = milkTick[mum] < 0 ? 1 : Math.min(cfg.ticksPerDay, tick - milkTick[mum]);
              milkTick[mum] = tick; milkLeft[mum] = Math.min(rate * cfg.ticksPerDay, milkLeft[mum] + rate * since);
            }
            const milk = Math.min(spec.maxE * 0.004, aE[mum] - mspec.maxE * (mspec.winterSleep ? 0.1 : 0.3), milkLeft[mum]);
            if (milk > 0) { milkLeft[mum] -= milk; if (spec.key === 'fox') provStats[2] += milk; }
            if (milk > 0) { aE[mum] -= milk * (mspec.winterSleep ? 1.25 : 0.7); aE[i] = Math.min(spec.maxE, aE[i] + milk * (1 - 0.9 * aCond[i * NCOND + C_PALATE])); }
          }
        }
      }
    }
    aAge[i] += 1;
    {
      const eF = aE[i] / spec.maxE;
      const stress = (eF < 0.25 ? 0.6 : eF < 0.45 ? 0.2 : 0) + (aHurt[i] > 0.3 ? 0.35 : 0) +
                     (aMange[i] > 0.3 ? 0.4 : 0) + (aWorm[i] > 0.5 ? 0.2 : 0) + (aPreg[i] > 0 ? 0.15 : 0);
      aWear[i] += aAgeRate[i] * (1 + stress);
    }
    if (aGut[i] > 0) { const ln = spec.browser ? leanW() : 0; aGut[i] = Math.max(0, aGut[i] - spec.gutEmpty * (1 - ln * (1 - (spec.winterSlow ? (spec.key === 'moose' ? 0.56 : 0.66) * (cfg.wApp || 1) : WPASS)))); }
    if (spec.thirst > 0) {
      if (spec.winterSleep && denSeason() && aState[i] === REST)
        aThirst[i] = Math.max(0, aThirst[i] - spec.thirst * 0.5);
      else {
        const heat = Math.max(0, airTemp() - 18) / 10, run = aSpeed[i] > spec.walk * 1.4 ? 1.2 : 0;
        aThirst[i] = Math.min(1.4, aThirst[i] + spec.thirst * (1 + heat * 0.6 + run) * (snowNowBase > 0.1 && !spec.flies ? 0.3 : 1));
      }
    }
    if (aCool[i] > 0) aCool[i]--;
    if (aBreedCool[i] > 0) aBreedCool[i]--;
    if (aShooT[i] > 0) aShooT[i]--;
    if (aDigest[i] > 0) { aDigest[i]--; aMark[i] = 2; }

    if (aPreg[i] > 0) { const ef = aE[i] / spec.maxE; if (ef < aPregLow[i]) aPregLow[i] = ef; }
    if (aPreg[i] > 0 && --aPreg[i] <= 0) giveBirth(i, spec);

    if (aE[i] <= 0 || aThirst[i] >= 1.4) {
      const dc = aTula[i] > 1 ? 3 : aMange[i] > 0.45 ? 0 : aTicks[i] > 0.5 ? 1 : aWorm[i] > 0.4 ? 2 : -1;
      const crippled = aLocked[i] ? 'locked antlers' : (paralysed(i) || aInj[i * INJ + I_JAW] >= 0.55 || aInj[i * INJ + I_LEG] >= 0.55) ? 'injuries' : '';
      if (crippled) kill(i, crippled);
      else if (dc >= 0) { disDeaths[dc]++; kill(i, DIS_CAUSE[dc]); } else kill(i, 'starved');
      return;
    }
    {
      const x = aWear[i] / spec.lifespan;
      if (x > 0.45) {
        const dx = aAgeRate[i] / spec.lifespan;
        if (rngL.next() < GOMP_A * Math.exp(GOMP_B * x) * dx) { kill(i, 'old'); return; }
      }
      if (x > 1.6) { kill(i, 'old'); return; }
    }
  }

  function an(word) { return ('aeiou'.indexOf(word.charAt(0)) >= 0 ? 'an ' : 'a ') + word; }
  function plural(spec) {
    return ({ fox: 'foxes', wolf: 'wolves', deer: 'deer', moose: 'moose', fish: 'fish' })[spec.key]
      || spec.name.toLowerCase() + 's';
  }

  function giveBirth(i, spec) {
    const s = aSp[i], n = spec.nests ? Math.min(aPregN[i], spec.litter[1]) : aPregN[i];
    let made = 0;
    const BIRTH_PAY = { deer: 0.12, moose: 0.12, fox: 0.12, wolf: 0.12, lynx: 0.12, beaver: 0.12, eagle: 0.14, raven: 0.14 };
    const pay = spec.maxE * (BIRTH_PAY[spec.key] !== undefined ? Math.min(spec.breedCost, BIRTH_PAY[spec.key]) : spec.breedCost) / Math.max(1, n);
    const nest = spec.nests ? nestFor(i, spec) : -1;
    if (nest >= 0) {
      aNest[i] = nest; aX[i] = nestX[nest]; aY[i] = nestY[nest];
      if (nestLast[nest] !== yearIndex()) { nestYears[nest] = Math.min(12, nestYears[nest] + 1); nestLast[nest] = yearIndex(); }
      if (aSireId[i] > 0) {
        for (let j = 0; j <= hiIndex; j++) if (aAlive[j] && aId[j] === aSireId[i]) { aNest[j] = nest; nestMate[nest] = aId[j]; break; }
      }
    }
    if (spec.packMax && aPack[i] >= 0 && aPack[i] < PACKS) {
      const p = aPack[i];
      if (packDenX[p] < 0 || (packDenX[p] - aX[i]) ** 2 + (packDenY[p] - aY[i]) ** 2 > 16) {
        packDenX[p] = aX[i]; packDenY[p] = aY[i]; dryDen(p);
      }
    }
    let room = n;
    if (spec.ambush && spec.aquatic) {
      countLakes(s);
      const lk = lakeId[tileAt(aX[i], aY[i])];
      room = lk < 0 ? 0 : Math.floor(lakeFood[lk] / FOOD_PER_PIKE - lakePike[lk]);
    }
    for (let k = 0; k < n; k++) {
      if (k >= room) { if (aE[i] > pay + spec.maxE * 0.18) aE[i] -= pay; continue; }
      if (aE[i] < pay + spec.maxE * 0.18) break;
      if (!spec.eggWinter && pop[s] >= spec.cap * ((spec.nests || spec.breedsAtCap) ? 2 : spec.packMax ? 2.5 : 1.15)) break;
      const cx = nest >= 0 ? nestX[nest] + rngL.range(-0.15, 0.15) : aX[i] + rngL.range(-0.8, 0.8);
      const cy = nest >= 0 ? nestY[nest] + rngL.range(-0.1, 0.1) : aY[i] + rngL.range(-0.8, 0.8);
      if (nest < 0 && !passable(s, cx, cy)) continue;
      if (spec.eggWinter) { eggBank[s]++; aE[i] -= pay; made++; continue; }
      const child = spawn(s, cx, cy, spec.maxE * spec.childE, 0, aPack[i], i);
      if (child >= 0) {
        const known = aSireId[i] > 0;
        if (!known) aSireKnown[i] = 0;
        inheritHap(child, i);
        expressTraits(child);
        { const lm = Math.log(aAgeRate[i]), ld = known ? Math.log(aSireRate[i]) : 0;
          aAgeRate[child] = Math.exp(0.45 * (lm + ld) + gauss() * 0.075 + 0.25 * aF[child]); aWear[child] = 0; }
        recordBirth(child, aId[i], known ? aSireId[i] : 0);
        aGeno[child] = inheritGeno(aGeno[i], known ? aSireGeno[i] : -1, s);
        aInj[child * INJ + I_LEG] = 0; expressGeno(child); regGeno[aId[child]] = aGeno[child];
        const stress = Math.max(0, Math.min(1, (0.45 - aPregLow[i]) / 0.3));
        aF[child] = inbreedingOf(aId[i], known ? aSireId[i] : 0); regF[aId[child]] = aF[child];
        expressCond(child, stress); regCond[aId[child]] = condMask(child);
        if (spec.migrate) {
          aSumX[child] = aSumX[i] || aX[i]; aSumY[child] = aSumY[i] || aY[i];
          aMig[child] = rngL.next() < 0.95 ? aMig[i] : 1 - aMig[i];
          if (aMig[child] && aMig[i]) { aYardX[child] = aYardX[i]; aYardY[child] = aYardY[i]; }
          else if (aMig[child]) { const k = pickYard(child, spec.migrate); if (k < 0) aMig[child] = 0; else { aYardX[child] = yardSites[k].x; aYardY[child] = yardSites[k].y; } }
          aMigPh[child] = aMig[child] ? aMigPh[i] : 0;
        }
        if (nest >= 0) { aNest[child] = nest; aEggT[child] = realDays(spec.nests.incubD) * rngL.range(0.95, 1.05); }
      }
      if (child < 0) break;
      aE[i] -= pay; made++; births++; aKids[i]++; if (regKids[aId[i]] !== undefined) regKids[aId[i]]++;
      if (aSireId[i] > 0 && regKids[aSireId[i]] !== undefined) regKids[aSireId[i]]++;
    }
    aPregN[i] = 0; aPregLow[i] = 1;
    pregCount[s] = Math.max(0, pregCount[s] - 1);
    if (made && spec.packMax) {
      const p = aPack[i];
      if (p >= 0 && p < PACKS) {
        if (packDenX[p] < 0 || (packDenX[p] - aX[i]) ** 2 + (packDenY[p] - aY[i]) ** 2 > 16) {
          packDenX[p] = aX[i]; packDenY[p] = aY[i];
          const k0 = nearestDen(aX[i], aY[i], 0b0011, 8, false);
          if (k0 >= 0) { packDenX[p] = dsX[k0]; packDenY[p] = dsY[k0]; }
        }
        dryDen(p);
        pushEvent('The ' + packName(p) + ' has pups at a new den.', aX[i], aY[i], 'birth');
      }
    }
    const Jd = JUV[spec.key];
    if (made && Jd && Jd.denD && !spec.packMax && !spec.winterSleep) {
      let dx0 = aX[i], dy0 = aY[i];
      if (spec.waterSafe) {
        const t0 = tileAt(dx0, dy0);
        if (terrain[t0] !== WATER && waterDist[t0] <= 4) {
          for (let r = 1; r <= 4; r++) { let hit = false;
            for (let k = 0; k < 12 && !hit; k++) { const a = k * 0.5236, x = dx0 + Math.cos(a) * r, y = dy0 + Math.sin(a) * r;
              if (x >= 0 && y >= 0 && x < W && y < H && terrain[tileAt(x, y)] === WATER) { dx0 = x; dy0 = y; hit = true; } }
            if (hit) break; }
        }
      } else if (aDenX[i] >= 0) {
        dx0 = aDenX[i]; dy0 = aDenY[i];
      } else {
        const k0 = nearestDen(dx0, dy0, 0b0111, 10, true);
        if (k0 >= 0) { dx0 = dsX[k0]; dy0 = dsY[k0]; }
        else if (terrain[tileAt(dx0, dy0)] === WATER) { const t0 = tileAt(dx0, dy0); dx0 = landFromX[t0] + 0.5; dy0 = landFromY[t0] + 0.5; }
      }
      aDenX[i] = dx0; aDenY[i] = dy0; aDenEnd[i] = tick + realDays(Jd.denD) + 120;
      if (spec.winterSleep && denSeason()) aDenEnd[i] = Math.max(aDenEnd[i], tick + (((DEN_OUT - monthNow()) + 12) % 12) / 12 * YEAR + realDays(10));
      for (let k = 0; k <= hiIndex; k++) if (aAlive[k] && aMother[k] === i && aAge[k] === 0) { aX[k] = dx0 + rngL.range(-0.3, 0.3); aY[k] = dy0 + rngL.range(-0.3, 0.3); aPX[k] = aX[k]; aPY[k] = aY[k]; }
    }
    if (made && spec.eggWinter) { aMark[i] = 3; return; }
    if (made) {
      aMark[i] = 3;
      pushEvent(made + ' ' + (made === 1 ? spec.name.toLowerCase() : plural(spec)) +
                (made === 1 ? ' was born.' : ' were born.'), aX[i], aY[i], 'birth');
    }
  }

  function cacheFeed(i, spec, season) {
    if (!spec.caches || season !== 3) return false;
    if (waterDist[tileAt(aX[i], aY[i])] > 3) return false;
    const gn = Math.min(spec.maxE * 0.0042, gutRoom(i, spec) + 0.002);
    aE[i] = Math.min(spec.maxE, aE[i] + gn); aGut[i] += gn;
    aMark[i] = 2;
    return true;
  }

  function feed(i, spec) {
    let ate = false;
    if (spec.eats.berries) {
      const bc = Math.min(BH - 1, (aY[i] / BCELL) | 0) * BW + Math.min(BW - 1, (aX[i] / BCELL) | 0);
      const list = bushCell[bc] || EMPTY;
      for (let q = 0; q < list.length; q++) {
        const b = list[q];
        if (bushN[b] <= 0) continue;
        const dx = bushX[b] - aX[i], dy = bushY[b] - aY[i];
        if (dx * dx + dy * dy < 0.8) {
          const take = Math.min(bushN[b], Math.max(1, Math.round(spec.maxE / 150)));
          bushN[b] -= take; aE[i] = Math.min(spec.maxE, aE[i] + cfg.berryEnergy * take); aGut[i] += cfg.berryEnergy * take;
          aMemX[i] = aX[i]; aMemY[i] = aY[i]; aMark[i] = 2; ate = true; aMeals[i]++; break;
        }
      }
    }
    if (!ate && spec.eats.grass) {
      const sz = seasonIndex();
      const edible = function (t) {
        if (terrain[t] !== WATER || spec.aquatic) return true;
        return spec.lakeSwimmer && sz !== 3 && shoreDist[t] <= 2;
      };
      let ti = tileAt(aX[i], aY[i]);
      if (grass[ti] <= 0.25 || !edible(ti)) {
        let bestG = edible(ti) ? grass[ti] : 0;
        for (const d of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]]) {
          const tj = tileAt(aX[i] + d[0] * 0.9, aY[i] + d[1] * 0.9);
          if (edible(tj) && grass[tj] > bestG) { bestG = grass[tj]; ti = tj; }
        }
      }
      if (grass[ti] > 0.06 && edible(ti)) {
        const rate = spec.maxE * 0.0065 + 0.1;
        const wq = spec.winterSlow ? 1 - leanW() * (1 - WDIG) : 1;
        const reach = sz === 3 && spec.winterSlow ? Math.max(0.15, 1 - snowAt(aX[i], aY[i]) / 0.55) : 1;
        const take = Math.min(grass[ti] * cfg.grassEnergy, rate * reach, gutRoom(i, spec));
        if (take > 0.0005) {
        grass[ti] -= take / cfg.grassEnergy;
        aE[i] = Math.min(spec.maxE, aE[i] + take * wq); aGut[i] += take;
        aMemX[i] = aX[i]; aMemY[i] = aY[i]; aMark[i] = 2; ate = true;
        if ((aMeals[i] & 63) === 0 || grass[ti] <= 0.06) aMeals[i]++;
        }
      }
    }
    if (browses(spec)) {
      const gotGrass = ate;
      let tb = tileAt(aX[i], aY[i]);
      if (browse[tb] < 0.1) {
        for (const d of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]]) {
          const tj = tileAt(aX[i] + d[0] * 0.9, aY[i] + d[1] * 0.9);
          if (browse[tj] > browse[tb]) tb = tj;
        }
      }
      if (browse[tb] > 0.05 && (!gotGrass || seasonIndex() === 3) && gutRoom(i, spec) > 0.0005) {
        const rate = (spec.maxE * 0.0065 + 0.1) * 0.75;
        const take = Math.min(browse[tb] * cfg.grassEnergy * 0.9, rate, gutRoom(i, spec));
        browse[tb] -= take / (cfg.grassEnergy * 2.4);
        const dig = 1 - leanW() * (1 - WDIG);
        aE[i] = Math.min(spec.maxE, aE[i] + take * dig); aGut[i] += take;
        aMemX[i] = aX[i]; aMemY[i] = aY[i]; aMark[i] = 2; ate = true;
      }
    }
    if (ate) { aNoFood[i] = 0; if (aHold[i] < 70) aHold[i] = 70; }
    if (!ate) {
      aHold[i] = 0;
      if (++aNoFood[i] >= 3) {
        aNoFood[i] = 0;
        aState[i] = WANDER; aHold[i] = 180;
        const away = rngL.range(0, 6.2831853);
        aTX[i] = Math.max(6, Math.min(W - 6, aX[i] + Math.cos(away) * 36));
        aTY[i] = Math.max(6, Math.min(H - 6, aY[i] + Math.sin(away) * 36));
        return false;
      }
      if (bestPlant(i, spec, plantTarget) &&
          (plantTarget.x - aX[i]) * (plantTarget.x - aX[i]) +
          (plantTarget.y - aY[i]) * (plantTarget.y - aY[i]) > 0.6) {
        aTX[i] = plantTarget.x; aTY[i] = plantTarget.y; aHold[i] = 70;
      } else if (trackForage(i, spec)) {
        aState[i] = WANDER;
      } else {
        aState[i] = WANDER; aTX[i] = -1; aHold[i] = 140;
      }
    }
  }

  const FISH_W = 20, fishDebt = new Float64Array(NSP);
  const COLDWATER = { trout: 1, salmon: 1 };
  const EAGLE_FISH = { perch: 5, smelt: 8, trout: 3, salmon: 1.5 };
  function attack(i, j) {
    aStrikeT[i] = 1;
    const spec = sp[aSp[i]], victim = sp[aSp[j]];
    const yearling = victim.defends >= 0.8 && isYoung(j) && aAge[j] > YEAR * 0.9;
    const youngPrey = isYoung(j) && !yearling && !(victim.waterSafe && aAge[j] > YEAR * 0.5);
    let p = spec.catchBase * gBold[i] * (spec.run * gSpeed[i] / (victim.run * gSpeed[j] * (youngPrey ? 0.62 : 1)));
    if (inCover(j) && !spec.flies) p *= 0.6;
    if (victim.defends >= 0.8 && !youngPrey && bodyAge(j) < 0.65 && aE[j] > victim.maxE * 0.6 && aHurt[j] < 0.3) p *= yearling ? 0.5 : 0.3;
    if (victim.waterSafe && !spec.aquatic && terrain[tileAt(aX[j], aY[j])] === WATER) { aCool[i] = 30; return; }
    else if (victim.waterSafe && !spec.aquatic && waterDist[tileAt(aX[j], aY[j])] <= 2) p *= 0.07;
    else if (victim.waterSafe && !spec.aquatic) p *= 0.14;
    if (aStam[i] < 0.1) p *= 0.6;
    if (spec.social === 'pack' && !victim.waterSafe) {
      let mates = 0;
      const n = neighbours(aX[j], aY[j], 4, scratch);
      for (let k = 0; k < n; k++) {
        const m = scratch[k];
        if (m !== i && aAlive[m] && aSp[m] === aSp[i] && aState[m] === HUNT && aTarget[m] === j) mates++;
      }
      p *= 1 + 0.42 * Math.min(4, mates);
    }
    p *= Math.max(0.3, Math.min(1, (massOf(i) * 1.6) / massOf(j)));
    if (victim.defends > 0) {
      const prime = Math.min(1, aAge[j] / victim.mature);
      const old = Math.max(0, (bodyAge(j) - 0.75) * 4);
      p *= 1 - victim.defends * prime * (1 - Math.min(1, old)) * (0.45 + 0.55 * (aE[j] / victim.maxE));
    }
    if (!spec.aquatic && victim.aquatic && deep[tileAt(aX[j], aY[j])] && aSurf[j] <= 0) { aCool[i] = 30; return; }
    if (victim.standsToLone && spec.social === 'pack') {
      if (countNear(aX[j], aY[j], 6, aSp[i]) < 3) { p *= 0.12; if (rngL.next() < 0.5) strikeAt(j, i, 0.35); }
      if (terrain[tileAt(aX[j], aY[j])] === FOREST && aState[j] === FLEE) p *= 0.35;
    }
    p *= 1 + aHurt[j] * 1.3;
    const abundJ = pop[aSp[j]] / Math.max(1, victim.cap);
    p *= 0.45 + 0.55 * Math.min(1, abundJ / 0.25);
    p = Math.max(0.03, Math.min(0.92, p));
    aTries[i]++;
    if (rngL.next() < p && !spec.carries && !victim.aquatic && massOf(j) > massOf(i) * 0.4 &&
        aHurt[j] + 0.001 < 1) {
      let mates2 = 0;
      if (spec.social === 'pack') {
        const n = neighbours(aX[j], aY[j], 3, scratch);
        for (let k = 0; k < n; k++) {
          const m = scratch[k];
          if (m !== i && aAlive[m] && aSp[m] === aSp[i] && aState[m] === HUNT && aTarget[m] === j) mates2++;
        }
      }
      const bite = (0.42 + rngL.next() * 0.38) * Math.min(1.6, (massOf(i) * 2.2) / massOf(j) + 0.35) *
                   (1 + 0.18 * Math.min(4, mates2));
      aHurt[j] = Math.min(1, aHurt[j] + bite);
      aHurtKind[j] = Math.max(aHurtKind[j], 1);
      injureByPlan(j, hitPlanFor(i), Math.min(1, bite * 0.9), i);
      aHitT[j] = 1;
      spill(aX[j], aY[j], 0.45 + bite * 0.5, massOf(j));
      aStress[j] = 1;
      aTries[i]--;
      if (aHurt[j] < 0.999) { aCool[i] = 10; return; }
    }
    if (aHurt[j] >= 0.999 || rngL.next() < p) {
      const om = oldMeat(spec, victim);
      const gainWU = om ? 0 : meatOf(j) * (spec.key === 'eagle' && victim.aquatic ? (EAGLE_FISH[victim.key] || 1) : 1);
      const gain = om ? massOf(j) * MEAT : gainWU * spec.meatF;
      if (victim.field) harePredToday++;
      aMemX[i] = aX[j]; aMemY[i] = aY[j];
      if (spec.carries) {
        aLoad[i] = aSp[j]; aLoadE[i] = gain;
        aState[i] = CARRY; pickPerch(i, spec);
        const KG = { smelt: 0.05, perch: 0.25, trout: 0.9, salmon: 2.2, pike: 3 };
        const kg = (KG[victim.key] || 0.5) * massOf(j) / victim.bodyE;
        if (victim.aquatic && kg > 2.1 && terrain[tileAt(aX[i], aY[i])] === WATER) {
          const tw = tileAt(aX[i], aY[i]);
          aTX[i] = landFromX[tw] + 0.5; aTY[i] = landFromY[tw] + 0.5; aIntent[i] = 13;
          pushEvent(cap1(an(spec.name.toLowerCase())) + ' has caught ' + an(victim.name.toLowerCase()) + ' too heavy to lift, so it\'s flapping it to shore across the water.', aX[i], aY[i], 'kill');
        } else aIntent[i] = 0;
      } else if (!om) {
        const ate = Math.min(gain, gutRoom(i, spec) + spec.gutCap * 0.1);
        aE[i] = Math.min(spec.maxE, aE[i] + ate); aGut[i] += ate;
        aDigest[i] = spec.digest * Math.max(0.12, Math.min(1.3, ate / (spec.maxE * 0.4)));
        aMealLeft = gainWU - ate / spec.meatF;
      } else {
        aE[i] = Math.min(spec.maxE, aE[i] + gain);
        aGut[i] = Math.min(spec.gutCap * 1.1, aGut[i] + gain);
        aDigest[i] = spec.digest * Math.max(0.12, Math.min(1.3, gain / (spec.maxE * 0.4)));
      }
      killMatrix[aSp[i] * NSP + aSp[j]] += 1;
      markFear(aX[j], aY[j], 1.2);
      spill(aX[j], aY[j], 1, massOf(j));
      aKills[i]++; aMeals[i]++; aHuntT[i] = 0;
      killTotal[aSp[i] * NSP + aSp[j]]++;
      if (victim.waterSafe && aPack[j] >= 0 && aPack[j] < PACKS) beaverWaryT[aPack[j]] = tick + realDays(35);
      const prey = (isYoung(j) ? 'young ' : '') + victim.name.toLowerCase();
      const line = an(spec.name.toLowerCase()) + ' killed ' + an(prey) + '.';
      pushEvent(line.charAt(0).toUpperCase() + line.slice(1), aX[j], aY[j], 'kill');
      killerNow = aId[i]; deadNow = aId[j]; causeNow = 'killed'; killerIdx = i;
      if (!spec.carries && !om) addCarcass(aSp[j], aX[j], aY[j], Math.max(0.2, aMealLeft + gainWU * BONES * 1.2), sizeOf(j));
      aMealLeft = 0;
      killerNow = 0; deadNow = 0; causeNow = ''; killerIdx = -1;
      if (victim.aquatic) {
        fishDebt[aSp[j]] += 1 / FISH_W;
        if (fishDebt[aSp[j]] >= 1) { fishDebt[aSp[j]] -= 1; kill(j, 'eaten'); }
        else { aStress[j] = 1; aHurt[j] = 0; aState[j] = FLEE; aHold[j] = 30; diedBy[aSp[j] * NCAUSE] += 0; }
      } else kill(j, 'eaten');
      aCool[i] = 24;
    } else {
      if (rngL.next() < 0.3) {
        spill(aX[j], aY[j], 0.35, massOf(j));
        woundAnimal(j, 1, 0.2 + rngL.next() * 0.3);
        aStress[j] = Math.min(1, aStress[j] + 0.45);
      }
      if (victim.defends > 0.3 && !isYoung(j) && rngL.next() < victim.defends * 0.3) {
        strikeAt(j, i, victim.defends * 0.9);
      }
      aE[i] -= spec.idle * spec.costK * cfg.ticksPerDay * 0.05;
      aCool[i] = 45;
      aStam[j] = Math.max(aStam[j], 0.4);
    }
  }

  let growSlice = 0;
  function browseCap(t) { return t === FOREST ? 1 : t === MARSH ? 0.55 : t === MEADOW ? 0.18 : 0; }
  function growPlants(season) {
    if (!browseReady) { for (let k = 0; k < NT; k++) browse[k] = browseCap(terrain[k]); browseReady = true; }
    const sgrow = growthNow(season) * 4;
    const lo = Math.floor(NT * growSlice / 4), hi = Math.floor(NT * (growSlice + 1) / 4);
    growSlice = (growSlice + 1) & 3;
    for (let ti = lo; ti < hi; ti++) {
      if (season !== 3) { const bc = browseCap(terrain[ti]); if (browse[ti] < bc) browse[ti] = Math.min(bc, browse[ti] + 0.0011 * DS * PLANT); }
      const m = TERRAIN_GROW[terrain[ti]];
      if (m <= 0) continue;
      const g = grass[ti];
      if (g > 0.998) continue;
      const sg = terrain[ti] === WATER ? Math.max(sgrow, 0.35 * 4) : sgrow;
      grass[ti] = Math.min(1, g + (grassRate * sg * m * g * (1 - g) + cfg.grassSeed * sg) * 8);
    }
    if (season !== 3 && tick % Math.round(cfg.berryEvery / (season === 0 ? 1.5 : 1)) < 8) {
      for (let b = 0; b < bushX.length; b++) if (bushN[b] < 6 && rngL.next() < Math.min(1, 0.3 * PLANT)) bushN[b]++;
    }
  }
  const BONES = 0.08;
  function boneOf(c, spec) { return (spec.aquatic && sp[cSp[c]] && sp[cSp[c]].aquatic) ? 0 : cE0[c] * BONES; }
  function waterWarmth() {
    const wT = Math.max(2, 2.5 + WARM + 17 * Math.cos(6.2831853 * (((tick % YEAR) / YEAR) - 0.58)));
    return Math.min(1, (wT - 2) / 16);
  }
  function airTemp() { return 2.5 + WARM + 17 * Math.cos(6.2831853 * ((tick % YEAR) / YEAR - 0.5)); }
  const ROT = Math.max(0.05, cfg.rotRate || 1);
  function decayCarrion(season) {
    const T = airTemp();
    const warm = 0.0098 + Math.max(0, T) * 0.0163;
    for (let c = 0; c < CMAX; c++) {
      if (!cAlive[c]) continue;
      cAge[c]++;
      const big = Math.max(0.4, Math.min(2.2, Math.pow(cE0[c] / 180, 0.3)));
      const bones = cE[c] <= cE0[c] * BONES;
      const rot = cE0[c] * 0.00017 * 8 / big * (bones ? 0.12 * Math.max(warm, 0.35) : warm) * (1 - 0.38 * cCover[c]) * ROT;
      cE[c] -= rot; meatFlow[NSP] += rot;
      if (cE[c] <= 0.05) { cAlive[c] = 0; carcassCount--; }
    }
  }

  const geneMeans = new Float32Array(NSP * 6);
  function measureGenes() {
    geneMeans.fill(0);
    const n = new Int32Array(NSP);
    for (let i = 0; i <= hiIndex; i++) {
      if (!aAlive[i] || isYoung(i)) continue;
      const sp2 = aSp[i]; n[sp2]++;
      for (let g = 0; g < NG; g++) geneMeans[sp2 * 6 + g] += GENES[g][i];
    }
    for (let sp2 = 0; sp2 < NSP; sp2++)
      for (let g = 0; g < NG; g++) geneMeans[sp2 * 6 + g] = n[sp2] ? geneMeans[sp2 * 6 + g] / n[sp2] : 1;
  }
  let geneStart = null, geneStartT = 0;
  function sample() {
    measureGenes();
    if (!geneStart) { geneStart = Array.from(geneMeans); geneStartT = tick; }
    history.push({ t: tick, pops: (function () { const a = Array.from(pop); a[HARE] = Math.round(hareTotal()); return a; })(), genes: Array.from(geneMeans) });
    if (history.length > 1400) history.shift();
  }
  function harvestDay() {
    const m = monthNow(); if (m < 8.5 || m >= 12) return;
    const open = 3.5 * cfg.ticksPerDay * dpyD() / 12 / cfg.ticksPerDay;
    for (let s2 = 0; s2 < NSP; s2++) {
      const f = cfg.harvest[sp[s2].key]; if (!f) continue;
      const pDay = -Math.log(1 - Math.min(0.95, f)) / open;
      if (sp[s2].field) { let took = 0; for (let c = 0; c < SPLANE; c++) { const t = hareN[c] * pDay; hareN[c] -= t; took += t; } hareFieldTotal -= took; harvested[s2] += Math.round(took); }
      for (let i = 0; i <= hiIndex; i++) if (aAlive[i] && aSp[i] === s2 && !isYoung(i) && rngL.next() < pDay) { harvested[s2]++; kill(i, 'harvested'); }
    }
  }
  function dpyD() { return cfg.daysPerSeason * 4; }
  const harvested = new Int32Array(NSP);
  const daily = [];
  function sampleDay() {
    measureGenes();
    const spread = new Float32Array(NSP * 6 * 2).fill(0);
    for (let k = 0; k < NSP * 6; k++) { spread[k * 2] = 9; spread[k * 2 + 1] = 0; }
    for (let i = 0; i <= hiIndex; i++) {
      if (!aAlive[i]) continue;
      const b = aSp[i] * 6;
      for (let g = 0; g < NG; g++) {
        const v = GENES[g][i], o = (b + g) * 2;
        if (v < spread[o]) spread[o] = v;
        if (v > spread[o + 1]) spread[o + 1] = v;
      }
    }
    const gh = new Float32Array(NSP * 8), gn = new Int32Array(NSP);
    for (let i = 0; i <= hiIndex; i++) {
      if (!aAlive[i]) continue;
      const o = aSp[i] * 8; gn[aSp[i]]++;
      gh[o] += aF[i]; gh[o + 1] += 1 - aHomN[i]; gh[o + 2] += aGLoad[i];
      for (let c = 0; c < NCOND; c++) if (aCond[i * NCOND + c] > 0) gh[o + 3 + c]++;
    }
    for (let s2 = 0; s2 < NSP; s2++) if (gn[s2]) for (let k = 0; k < 8; k++) gh[s2 * 8 + k] /= gn[s2];
    const ex = dayExtras();
    const popsAll = Array.from(pop); popsAll[HARE] = Math.round(hareTotal());
    daily.push({ t: tick, day: Math.floor(tick / cfg.ticksPerDay), pops: popsAll, genes: Array.from(geneMeans), gh: Array.from(gh),
                 spread: Array.from(spread), sick: Array.from(sickCount), disDeaths: Array.from(disDeaths),
                 snow: snowNowBase, births: births, deaths: deaths,
                 born: Array.from(bornBy), came: Array.from(cameBy), gone: Array.from(goneBy), died: Array.from(diedBy), kills: Array.from(killTotal),
                 fat: ex.fat, age: ex.age, hurt: ex.hurt, thirst: ex.thirst, env: ex.env, harv: Array.from(harvested) });
    if (daily.length > 3650) { const keep = []; for (let k = 0; k < daily.length; k += 2) keep.push(daily[k]); daily.length = 0; Array.prototype.push.apply(daily, keep); }
  }
  function dayExtras() {
    const fat = new Float32Array(NSP), age = new Float32Array(NSP), hurt = new Float32Array(NSP), th = new Float32Array(NSP), n = new Int32Array(NSP);
    for (let i = 0; i <= hiIndex; i++) {
      if (!aAlive[i] || isYoung(i)) continue;
      const s2 = aSp[i]; n[s2]++;
      fat[s2] += aE[i] / sp[s2].maxE; age[s2] += aAge[i] / YEAR; th[s2] += aThirst[i];
      let h = aHurt[i] > 0.05 ? 1 : 0;
      if (!h) for (let q = 0; q < INJ; q++) if (aInj[i * INJ + q] > 0.05) { h = 1; break; }
      hurt[s2] += h;
    }
    for (let s2 = 0; s2 < NSP; s2++) { const c = n[s2] || 1; fat[s2] = n[s2] ? +(fat[s2] / c).toFixed(4) : NaN; age[s2] = n[s2] ? +(age[s2] / c).toFixed(3) : NaN; hurt[s2] = n[s2] ? +(hurt[s2] / c).toFixed(4) : NaN; th[s2] = n[s2] ? +(th[s2] / c).toFixed(4) : NaN; }
    let gS = 0, gN = 0, bS = 0, bN = 0;
    for (let t = 0; t < NT; t += 7) {
      if (terrain[t] === WATER) continue;
      gS += grass[t]; gN++;
      const bc = browseCap(terrain[t]); if (bc > 0) { bS += browse[t] / bc; bN++; }
    }
    let kN = 0; for (let k = 0; k < KMAX; k++) if (kE[k] > 0) kN++;
    const env = [+airTemp().toFixed(2), iceList.length ? +(iceAny / iceList.length).toFixed(3) : 0, +(gS / Math.max(1, gN)).toFixed(4),
                 +(bS / Math.max(1, bN)).toFixed(4), carcassCount, kN, +snowNowBase.toFixed(3), wxKind];
    return { fat: Array.from(fat), age: Array.from(age), hurt: Array.from(hurt), thirst: Array.from(th), env: env };
  }
  function groundToneAt(x, y) { return groundTone(tileAt(x, y)); }

  function step() {
    const light = lightLevel(), season = seasonIndex();
    if (season !== lastSeason) {
      if (season === 0) hatchEggs();
      pushEvent(SEASON_NAMES[season] + ' arrives.', -1, -1, 'season');
      lastSeason = season;
    }
    if (tick % 8 === 0) { growPlants(season); decayCarrion(season); }
    if (tick % 90 === 0) rebuildScent();
    if (tick % 240 === 0) for (let c = 0; c < SPLANE; c++) if (fearMap[c] > 0) fearMap[c] *= 0.93;
    if (tick % 140 === 0) rebuildForage();
    for (let b = 0; b < trN; b++) if (trFall[b] > 0 && --trFall[b] <= 0) trDown[b] = 1;
    if (tick % 600 === 0) regrowTrees();
    if (tick % 600 === 0) { immigrate(); preyLowNomads(); cacheTick(); }
    if (tick % 100 === 0) updateIce();
    if (tick % 50 === 0) weatherStep();
    trackClock += 1 + (wxKind === 2 ? 5 * wxInt : wxKind === 3 ? 3 * wxInt : 0);
    if (tick % 300 === 75) wolfVacancies();
    if (tick % 300 === 150) beaverPairs();
    if (tick % cfg.ticksPerDay === 0) recruitFry(seasonIndex());
    if (tick % cfg.ticksPerDay === 2) hareDay();
    if (tick % 100 === 3) hareSample();
    if (tick % cfg.ticksPerDay === 1 && cfg.harvest) harvestDay();
    if (tick % DIS_EVERY === 0) { if (cfg.disease !== false) diseaseStep(seasonIndex()); snowNowBase = snowBase(); }
    if (tick % 60 === 0) tallyNests();
    if (tick % 300 === 0) bearYear();
    if (tick % 300 === 150) geneticsTick();
    if (tick % cfg.ticksPerDay === 900) { migrationDay(); smallPreyDay(); }
    if (tick % 300 === 0) {
      rebuildPacks();
      packTrips();
      for (let p = 0; p < PACKS; p++) if (packDenX[p] >= 0) hasPups[p] = 0;
      for (let i = 0; i <= hiIndex; i++)
        if (aAlive[i] && sp[aSp[i]].packMax && (aRole[i] === 3 || aPreg[i] > 0) && aPack[i] >= 0 && aPack[i] < PACKS) hasPups[aPack[i]] = 1;
      for (let p = 0; p < PACKS; p++) if (packDenX[p] >= 0 && !hasPups[p]) packDenX[p] = -1;
      for (let p = 0; p < PACKS; p++) {
        if (packDenX[p] < 0 || !hasPups[p]) continue;
        const k = packKill[p];
        if (!(k >= 0 && cAlive[k] && cE[k] > 150)) continue;
        const dx = cX[k] - packDenX[p], dy = cY[k] - packDenY[p];
        if (dx * dx + dy * dy < 25 * 25 || dx * dx + dy * dy > 70 * 70 || tick - packDenMoved[p] < cfg.ticksPerDay * 6) continue;
        let youngest = 1e12;
        for (let i = 0; i <= hiIndex; i++) if (aAlive[i] && aPack[i] === p && aRole[i] === 3) youngest = Math.min(youngest, aAge[i]);
        if (youngest < realDays(JUV.wolf.weanD)) continue;
        packDenX[p] = Math.max(2, Math.min(W - 2, cX[k] + rngL.range(-4, 4)));
        packDenY[p] = Math.max(2, Math.min(H - 2, cY[k] + rngL.range(-4, 4)));
        packDenMoved[p] = tick;
        dryDen(p);
      }
      for (let p = 0; p < PACKS; p++) if (packDenX[p] >= 0) dryDen(p);
    }
    stepWind();
    if (tick % cfg.ticksPerDay === 0) tendDams();
    if (tick % 16 === 0) for (let b = 0; b < BMAX; b++) if (bAmt[b] > 0) {
      bAge[b] += 16;
      if (bAge[b] > 2600) bAmt[b] = 0;
    }
    rebuildGrid();
    const offset = tick % 4;
    for (let i = 0; i <= hiIndex; i++) {
      if (!aAlive[i]) { if (aDying[i] > 0 && --aDying[i] <= 0) reap(i); continue; }
      if (aAway[i] > 0) { awayTick(i); continue; }
      aMark[i] = 0;
      if (((tick + i) & 7) === 0) layTrail(i);
      if (((tick + i) & 15) === 0 && !sp[aSp[i]].aquatic && !sp[aSp[i]].flies && sp[aSp[i]].key !== 'grasshopper') {
        const p = aLastFp[i];
        if (p < 0 || fpId[p] !== aId[i] || (fpX[p] - aX[i]) ** 2 + (fpY[p] - aY[i]) ** 2 > 3.5) layPrint(i);
      }
      if (aLostT[i] > 0) aLostT[i]--;
      if (aState[i] === WARY) { if (aWaryT[i] < 60000) aWaryT[i]++; }
      else if (aWaryT[i] > 0) aWaryT[i] = aWaryT[i] > 3 ? aWaryT[i] - 3 : 0;
      if (aHold[i] > 0) aHold[i]--;
      if (aHitT[i] > 0) aHitT[i] = Math.max(0, aHitT[i] - 0.034);
      if (aStrikeT[i] > 0) aStrikeT[i] = Math.max(0, aStrikeT[i] - 0.05);
      if (aLeap[i] > 0) aLeap[i]--;
      if (aDefT[i] > 0 && --aDefT[i] <= 0) aDefend[i] = -1;
      if (aBayT[i] > 0) aBayT[i]--; else if (aBayT[i] < 0) aBayT[i]++;
      if (aQuitT[i] > 0) aQuitT[i]--;
      if (aNest[i] >= 0 && isYoung(i) && sp[aSp[i]].nests && nestBound(i)) { nestling(i); continue; }
      if ((i + offset) % 4 === 0 || aTravel[i]) think(i, light, season);
      act(i, light, season);
    }
    for (let s = 0; s < NSP; s++) {
      if (pop[s] === 0 && !extinct[s]) {
        extinct[s] = 1;
        if (sp[s].eggWinter && eggBank[s] > 0) {
          pushEvent('The last ' + plural(sp[s]) + ' of the year have died. The eggs are in the ground.',
                    -1, -1, 'season');
        } else {
          pushEvent('The last ' + sp[s].name.toLowerCase() + ' in the valley is gone.', -1, -1, 'extinct');
        }
      } else if (pop[s] > 0 && extinct[s]) extinct[s] = 0;
    }
    for (let p = 0; p < PACKS; p++) if (packHold[p] > 0) packHold[p]--;
    for (let k = 0; k < killMatrix.length; k++) killMatrix[k] *= 0.9988;
    if (tick % 22 === 0) sample();
    if (tick % cfg.ticksPerDay === 0) sampleDay();
    tick++;
  }

  return {
    cfg: cfg, W: W, H: H, species: sp, MAX: MAX, CMAX: CMAX,
    waterDistAt: function (x, y) { return waterDist[tileAt(x, y)]; },
    aHitT: aHitT, aWatX: aWatX, aWatY: aWatY,
    aJam: aJam,
    ford: ford,
    aTree: aTree, trN: trN, trX: trX, trY: trY, trCut: trCut, trFall: trFall, trDown: trDown, trKind: trKind,
    get damN() { return damN; }, damX: damX, damY: damY, damProg: damProg, damDone: damDone,
    damAx: damAx, damAy: damAy, damHalf: damHalf, damRot: damRot, damBreached: damBreached,
    get terrainVersion() { return terrainVersion; },
    bloodAt: function (x, y) {
      const cx = Math.min(SW - 1, (x / SCELL) | 0), cy = Math.min(SH - 1, (y / SCELL) | 0);
      return bloodScent[cy * SW + cx];
    },
    passableAt: function (sp2, x, y) { return passable(sp2, x, y); },
    terrain: terrain, grass: grass, browse: browse, bushX: bushX, bushY: bushY, bushN: bushN,
    aKills: aKills, aTries: aTries, aMeals: aMeals, aKids: aKids, aDist: aDist,
    aSp: aSp, aX: aX, aY: aY, aPX: aPX, aPY: aPY, aE: aE, aAge: aAge, aState: aState, aFlip: aFlip, aPose: aPose,
    aIntent: aIntent, aMateT: aMateT, aStage: aStage, aSpeed: aSpeed, aAlive: aAlive, aDying: aDying, aMark: aMark, aTarget: aTarget, aLeap: aLeap,
    aSex: aSex, sizeOf: sizeOf, massOf: massOf,
    fearAt: fearAt,
    aStress: aStress, aRank: aRank, aRole: aRole, aHurt: aHurt,
    gSpeed: gSpeed, gSense: gSense, gStam: gStam, gSize: gSize, gBold: gBold,
    GENE_NAMES: GENE_NAMES, GENES: GENES, NG: NG, gCoat: gCoat, lineage: lineage, selection: selection, aSire: aSire, aId: aId, aPack: aPack, geneMeans: geneMeans, measureGenes: measureGenes,
    packName: packName, packSize: function (p) { return (p >= 0 && p < PACKS) ? PACKN[p] : 0; },
    packDenX: packDenX, packDenY: packDenY, aHurtKind: aHurtKind,
    bX: bX, bY: bY, bAmt: bAmt, bAge: bAge, bSize: bSize, BMAX: BMAX,
    waterDist: waterDist, lakeId: lakeId, aKills: aKills, aIntent: aIntent, aDenEnd: aDenEnd, shoreDist: shoreDist, deep: deep, wkind: wkind, wdrop: wdrop, wdirX: wdirX, wdirY: wdirY, WATER_KIND_NAMES: WATER_KIND_NAMES,
    aDefend: aDefend, aHomeX: aHomeX, aHomeY: aHomeY,
    aCarc: aCarc, aDigest: aDigest, aTX: aTX, aTY: aTY, aLoad: aLoad, aLoadE: aLoadE,
    health: health, aStam: aStam, aThirst: aThirst, aHold: aHold, aCool: aCool, aCrop: aCrop, aBreedCool: aBreedCool,
    aMange: aMange, aTicks: aTicks, aWorm: aWorm, aTula: aTula, aImmune: aImmune, aWormDose: aWormDose, aBayT: aBayT, aQuitT: aQuitT, NCAUSE: NCAUSE, aNest: aNest, aEggT: aEggT, aDisperse: aDisperse,
    aStrikeT: aStrikeT, aSurf: aSurf, aInj: aInj, INJ: INJ, aInjSide: aInjSide, aBleed: aBleed, aBlood: aBlood, aInfect: aInfect, aGeno: aGeno,
    aDenX: aDenX, aDenY: aDenY, inDen: inDen,
    aCond: aCond, aLiab: aLiab, aEnvL: aEnvL, aGLoad: aGLoad, aF: aF, aHomN: aHomN, COND_INFO: COND_INFO, NCOND: NCOND,
    C_T: C_T, condMask: condMask, loadExcess: loadExcess, V_L0: V_L0, locusCopies: locusCopies, CLOC: CLOC, C_EFF: C_EFF, hapBit: hapBit, C_ENV: C_ENV, scent: scent, fpX: fpX, fpY: fpY, fpT: fpT, fpSp: fpSp, fpH: fpH, FPN: FPN, aFollowFp: aFollowFp, airTemp: airTemp, aKill: aKill, get nextId() { return nextId; }, aWear: aWear, aAgeRate: aAgeRate, bodyAge: bodyAge, aTreed: aTreed, aClimb: aClimb, nearestTree: nearestTree, hitStats: hitStats, aPassT: aPassT, aChr: aChr, NCHR: NCHR, aBV: aBV, heritability: heritability, T_EFF: T_EFF, TLOC0: TLOC0, LPT: LPT, LOC_CHR: LOC_CHR, LOC_POS: LOC_POS, founderAnimal: founderAnimal,
    VIG0: VIG0, NVIG: NVIG, NEU0: NEU0, NNEU: NNEU, geneStats: geneStats,
    aPounce: aPounce, small: small, smallHab: smallHab, SW: SW, SH: SH, SCELL: SCELL,
    aMig: aMig, aMigPh: aMigPh, aYardX: aYardX, aYardY: aYardY, aSumX: aSumX, aSumY: aSumY, getYards: getYards,
    GENE_INFO: GENE_INFO, genoCopies: genoCopies, genoCopiesOf: genoCopiesOf, genoHas: genoHas, paralysed: paralysed,
    nestX: nestX, nestY: nestY, nestSp: nestSp, nestTree: nestTree, nestYears: nestYears, nestEggs: nestEggs, nestChicks: nestChicks, nestCliff: nestCliff, NESTMAX: NESTMAX, get nestN() { return nestN; },
    daily: daily, groundToneAt: groundToneAt, sickCount: sickCount, disDeaths: disDeaths, snowAt: snowAt, sinkOf: sinkOf,
    winterSeverity: winterSeverity, get snowNow() { return snowNowBase; }, aMother: aMother, aPreg: aPreg, aPack: aPack, aHead: aHead,
    cX: cX, cY: cY, cSp: cSp, cE: cE, cE0: cE0, cAlive: cAlive, cSize: cSize, cDead: cDead, cCause: cCause, cBorn: cBorn, cKiller: cKiller, cAge: cAge,
    pop: pop, aAway: aAway, aTrip: aTrip, causeTally: causeTally, promoteHare: promoteHare, meatFlow: meatFlow, provStats: provStats, packDenX: packDenX, packDenY: packDenY, packKill: packKill, aTarget: aTarget, lastCause: lastCause, popOf: popOf, hareTotal: hareTotal, hareDensity: hareDensity, hareN: hareN, hareHab: hareHab, SCELL: SCELL, SW: SW, SH: SH,
    get hareStress() { return hareS; }, get harePred() { return hareP; }, events: events, history: history, killMatrix: killMatrix, killTotal: killTotal,
    starved: starved, oldAge: oldAge,
    step: step,
    get tick() { return tick; },
    get geneStart() { return geneStart; }, get geneStartT() { return geneStartT; },
    get liveCount() { return liveCount; },
    get hiIndex() { return hiIndex; },
    get carcasses() { return carcassCount; },
    get eventSeq() { return evSeq; },
    get births() { return births; },
    light: lightLevel, dayPhase: dayPhase, season: seasonIndex, isAlpha: isAlpha, aGut: aGut, aMeat: aMeat, kX: kX, kY: kY, kE: kE, kOwn: kOwn, kSp: kSp, KMAX: KMAX, cCover: cCover, get cacheStats() { return [cacheMade, cacheTaken, cacheStolen]; }, aOpen: aOpen, trGrow: trGrow, elev: elev, aWait: aWait, costSum: costSum, costN: costN, get wxKind() { return wxKind; }, get windAng() { return windAng; }, get wxInt() { return wxInt; }, WX_NAMES: WX_NAMES, get trackClock() { return trackClock; }, dsX: dsX, dsY: dsY, dsKind: dsKind, dsVar: dsVar, get dsN() { return dsN; }, aVX: aVX, aVM: aVM, aShove: aShove, aLocked: aLocked, aFlipT: aFlipT, denned: denned, denSeason: denSeason, monthNow: monthNow, iceT: iceT, iceStage: iceStage, get iceOn() { return iceOn; }, get iceVer() { return iceVer; }, related: related, packOpen: packOpen, aMomId: aMomId, aDadId: aDadId,
    get wind() { return windAng; }, seasonPhase: seasonPhase,
    seasonName: function () { return SEASON_NAMES[seasonIndex()]; },
    date: function () {
      const DPY = cfg.daysPerSeason * 4;
      const dayOfYear = (tick % (SEASON_LEN * 4)) / cfg.ticksPerDay;
      const real = dayOfYear * 365 / DPY;
      const LEN = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
      let d = Math.floor(real), m = 0;
      while (m < 11 && d >= LEN[m]) { d -= LEN[m]; m++; }
      return { month: m, day: d + 1, name: MONTH_NAMES[m] };
    },
    year: yearIndex, day: dayIndex,
    ageFrac: ageFrac, isYoung: isYoung, plural: plural,
    landed: landed,
    stateLabel: function (i) {
      const spec = sp[aSp[i]];
      if (aAway[i] > 0) return aForay[i] ? 'Hunting over the ridge, on the far side of its range' : 'Over the ridge with the pack, on the far side of its range';
      if ((aState[i] === WANDER || aState[i] === REST) && tick - aGaveAt[i] < 120) {
        const w = aGaveWhy[i];
        return w === 1 ? 'Gave up the chase, out of breath' : w === 2 ? 'Gave up because the chase went on too long' : 'Lost what it was chasing';
      }
      if (aState[i] === WANDER) {
        const k = aIntent[i];
        if (k === 1) return 'On a scent';
        if (k === 2) return 'Going to a mate';
        if (k === 3) return 'Looking for a mate';
        if (k === 4) return 'Moving to better grazing';
        if (k === 5) return 'Leaving to look for food';
        if (k === 6) return 'Heading home';
        if (k === 7) return 'Following a trail';
        if (k === 12) return 'Heading over the ridge with the pack';
        if (k === 13) return 'Off to hunt the far side of the range';
      }
      if (aState[i] === GRAZE && aIntent[i] === 32) return 'Hunting hares in the thickets';
      if (aState[i] === GRAZE && aIntent[i] === 22) return sp[aSp[i]].key === 'fox' ? 'Mousing' : 'Hunting squirrels and grouse';
      if (aState[i] === FOLLOW && (aIntent[i] === 20 || aIntent[i] === 21)) {
        return aIntent[i] === 20 ? 'Migrating to its winter yard' : 'Migrating to its summer range';
      }
      return STATE_LABEL[aState[i]];
    },
    terrainName: function (x, y) { return TERRAIN_NAMES[terrain[tileAt(x, y)]]; },
    companions: function (i) {
      const s = aSp[i], r = sp[s].social === 'pack' ? 10 : 14;
      const n = neighbours(aX[i], aY[i], r, scratch2);
      let c = 0;
      for (let k = 0; k < n; k++) {
        const j = scratch2[k];
        if (j !== i && aAlive[j] && aSp[j] === s) c++;
      }
      return c;
    },
    lifeStage: function (i) {
      const spec = sp[aSp[i]];
      if (aAge[i] < Math.min(spec.mature * 0.4, YEAR * 0.12)) return 'newborn';
      if (aAge[i] < spec.mature) return 'young';
      return bodyAge(i) > 0.78 ? 'old' : 'adult';
    },
    pushEvent: pushEvent
  };
}

const api = {
  createSim: createSim, makeRng: makeRng, SPECIES: SPECIES, DEFAULTS: DEFAULTS, KEY: KEY,
  WATER: WATER, MARSH: MARSH, MEADOW: MEADOW, FOREST: FOREST, ROCK: ROCK,
  TERRAIN_NAMES: TERRAIN_NAMES, TERRAIN_COVER: TERRAIN_COVER, TERRAIN_SPEED: TERRAIN_SPEED,
  TERRAIN_GROW: TERRAIN_GROW, SEASON_NAMES: SEASON_NAMES, MONTH_NAMES: MONTH_NAMES, SEASON_GROW: SEASON_GROW,
  STATE_LABEL: STATE_LABEL, PREDATOR_MASK: PREDATOR_MASK, NSP: NSP,
  REST: REST, WANDER: WANDER, GRAZE: GRAZE, HUNT: HUNT, FLEE: FLEE, DRINK: DRINK,
  SCAVENGE: SCAVENGE, COURT: COURT, FOLLOW: FOLLOW, WARY: WARY, CARRY: CARRY,
  DEFEND: DEFEND, EVICT: EVICT, GROOM: GROOM, FELL: FELL, DAM: DAM,
};
if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.ECO = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
