import { getRockBaseHp, getStoneMaxHp, getStructureFootprint, getTreeMaxHpForSpecies } from './items';
import { TileGridMap, packTileKey, tileMapGet } from './spatialMap';
import type {
  BiomeId,
  BiomePalette,
  GrassTuft,
  MicroPoiKind,
  MicroPoiSite,
  PlacedStructure,
  PlantKind,
  StoneEntity,
  StoneRockKind,
  StructureKind,
  TileInfo,
  TileTerrain,
  TreeEntity,
  TreeSizeTier,
  VillageSize,
  WorldGenConfig,
  WorldSite,
  WorldSiteKind,
} from './types';

export const WORLD_WIDTH = 480;
export const WORLD_HEIGHT = 270;
export const TILE_SIZE = 8;
export const CLEARING_RADIUS_TILES = 6;
export const DEFAULT_WORLD_SEED = 133742;
export const REGION_SIZE_TILES = 144;
export const MICRO_POI_CELL_TILES = 40;

export const DEFAULT_WORLD_GEN_CONFIG: WorldGenConfig = {
  enabledSiteKinds: ['camp', 'mine', 'village', 'temple', 'ruin', 'outpost', 'shrine'],
};

export function createRandomWorldSeed(): number {
  return Math.floor(Math.random() * 899999) + 100000;
}

export const BIOME_PALETTES: Record<BiomeId, BiomePalette> = {
  dawn_meadow: {
    id: 'dawn_meadow',
    label: 'Pradera del Amanecer',
    groundBase: '#64ad49',
    groundAlt: '#5ca342',
    groundTrimmed: '#78bf56',
    pathColor: '#cca873',
    pathEdge: '#a68251',
    waterBase: '#4396ba',
    waterHighlight: '#7ed0e8',
    bladeBase: '#2d7533',
    bladeMid: '#4ca641',
    bladeTip: '#93de61',
    ambientParticle: '#f7eea1',
  },
  mossy_ruins: {
    id: 'mossy_ruins',
    label: 'Bosque Musgoso',
    groundBase: '#326e58',
    groundAlt: '#2b614d',
    groundTrimmed: '#45876b',
    pathColor: '#828a85',
    pathEdge: '#58615c',
    waterBase: '#2a6c7a',
    waterHighlight: '#5ec2ba',
    bladeBase: '#18473b',
    bladeMid: '#2d785e',
    bladeTip: '#66c999',
    ambientParticle: '#9effe5',
  },
  twilight_garden: {
    id: 'twilight_garden',
    label: 'Valle Silvestre',
    groundBase: '#43706c',
    groundAlt: '#39635f',
    groundTrimmed: '#598c84',
    pathColor: '#a68b96',
    pathEdge: '#7a5e6b',
    waterBase: '#3b5b96',
    waterHighlight: '#7ca1e0',
    bladeBase: '#244a4d',
    bladeMid: '#447c7a',
    bladeTip: '#9bd9c8',
    ambientParticle: '#f5d9ff',
  },
  golden_terrace: {
    id: 'golden_terrace',
    label: 'Vega Dorada',
    groundBase: '#9ea140',
    groundAlt: '#919438',
    groundTrimmed: '#b8b84f',
    pathColor: '#d9a566',
    pathEdge: '#ad7942',
    waterBase: '#3d95a8',
    waterHighlight: '#7de0de',
    bladeBase: '#59661d',
    bladeMid: '#8e992d',
    bladeTip: '#ebd867',
    ambientParticle: '#ffe994',
  },
  autumn_maple: {
    id: 'autumn_maple',
    label: 'Bosque Otoñal',
    groundBase: '#7d8a38',
    groundAlt: '#717d31',
    groundTrimmed: '#949e42',
    pathColor: '#c48e5a',
    pathEdge: '#8f5d38',
    waterBase: '#3b8294',
    waterHighlight: '#78c6d4',
    bladeBase: '#52591f',
    bladeMid: '#877829',
    bladeTip: '#d98736',
    ambientParticle: '#f28c44',
  },
  frost_pine: {
    id: 'frost_pine',
    label: 'Tundra Boreal',
    groundBase: '#7a96a3',
    groundAlt: '#6e8996',
    groundTrimmed: '#94b2bf',
    pathColor: '#a3b2bf',
    pathEdge: '#6d7d8c',
    waterBase: '#2e6e8f',
    waterHighlight: '#8ee0f7',
    bladeBase: '#456673',
    bladeMid: '#6993a3',
    bladeTip: '#bfe6f2',
    ambientParticle: '#e3f7ff',
  },
  misty_fen: {
    id: 'misty_fen',
    label: 'Pantano Brumoso',
    groundBase: '#2e5c52',
    groundAlt: '#274f47',
    groundTrimmed: '#3d786a',
    pathColor: '#6d7a69',
    pathEdge: '#475245',
    waterBase: '#24595c',
    waterHighlight: '#56ad9c',
    bladeBase: '#173b36',
    bladeMid: '#2c6b5d',
    bladeTip: '#67bf96',
    ambientParticle: '#8cffc7',
  },
  red_canyon: {
    id: 'red_canyon',
    label: 'Cañón Terracota',
    groundBase: '#b86e46',
    groundAlt: '#ab633d',
    groundTrimmed: '#cf8357',
    pathColor: '#deb57e',
    pathEdge: '#a67b46',
    waterBase: '#3290a8',
    waterHighlight: '#7ce8eb',
    bladeBase: '#735224',
    bladeMid: '#a88234',
    bladeTip: '#e3bd54',
    ambientParticle: '#ffbe6b',
  },
};

export function tileKey(tx: number, ty: number): string {
  return `${tx},${ty}`;
}

export function seededHash2D(x: number, y: number, seed = DEFAULT_WORLD_SEED): number {
  let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(seed | 0, 1442695041)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h = h ^ (h >>> 16);
  return (h >>> 0) / 4294967296;
}

export function hash2D(x: number, y: number): number {
  return seededHash2D(x, y, DEFAULT_WORLD_SEED);
}

function fade(t: number): number {
  return t * t * t * (t * (t * 6 - 15) + 10);
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

export function valueNoise2D(x: number, y: number, seed = DEFAULT_WORLD_SEED): number {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const xf = x - xi;
  const yf = y - yi;

  const u = fade(xf);
  const v = fade(yf);

  const n00 = seededHash2D(xi, yi, seed);
  const n10 = seededHash2D(xi + 1, yi, seed);
  const n01 = seededHash2D(xi, yi + 1, seed);
  const n11 = seededHash2D(xi + 1, yi + 1, seed);

  return lerp(lerp(n00, n10, u), lerp(n01, n11, u), v);
}

export function fbm2D(
  x: number,
  y: number,
  seed = DEFAULT_WORLD_SEED,
  octaves = 3,
  lacunarity = 2.02,
  gain = 0.5,
): number {
  let value = 0;
  let amplitude = 1;
  let frequency = 1;
  let maxAmplitude = 0;

  for (let i = 0; i < octaves; i++) {
    value += valueNoise2D(x * frequency, y * frequency, seed + i * 997) * amplitude;
    maxAmplitude += amplitude;
    amplitude *= gain;
    frequency *= lacunarity;
  }

  return maxAmplitude > 0 ? value / maxAmplitude : 0.5;
}

export function isClearingTile(tx: number, ty: number): boolean {
  return Math.abs(tx) <= CLEARING_RADIUS_TILES && Math.abs(ty) <= CLEARING_RADIUS_TILES - 2;
}

export function getElevationAt(tx: number, ty: number, seed = DEFAULT_WORLD_SEED): number {
  const nx = tx * 0.5;
  const ny = ty * 0.5;
  const warpX = (fbm2D(nx * 0.024, ny * 0.024, seed + 11, 2) - 0.5) * 1.1;
  const warpY = (fbm2D(nx * 0.024, ny * 0.024, seed + 23, 2) - 0.5) * 1.1;
  const raw = fbm2D(nx * 0.028 + warpX, ny * 0.028 + warpY, seed + 37, 4);
  const dist = Math.hypot(nx, ny);
  // Keep starter camp on pleasant flat mid-elevation ground
  const blend = smoothstep(4, 15, dist);
  return lerp(0.52, raw, blend);
}

let lastClimateRotSeed = Number.NaN;
let lastClimateCos = 1;
let lastClimateSin = 0;

function ensureClimateRotation(seed: number): void {
  if (seed !== lastClimateRotSeed) {
    const rot = seededHash2D(17, 29, seed + 41) * Math.PI * 2;
    lastClimateCos = Math.cos(rot);
    lastClimateSin = Math.sin(rot);
    lastClimateRotSeed = seed;
  }
}

export function getMoistureAt(tx: number, ty: number, seed = DEFAULT_WORLD_SEED): number {
  const nx = tx * 0.5;
  const ny = ty * 0.5;
  ensureClimateRotation(seed);
  const rx = nx * lastClimateCos - ny * lastClimateSin;
  const ry = nx * lastClimateSin + ny * lastClimateCos;
  const warpX = (fbm2D(rx * 0.0032, ry * 0.0032, seed + 47, 2) - 0.5) * 0.55;
  const warpY = (fbm2D(rx * 0.0032, ry * 0.0032, seed + 59, 2) - 0.5) * 0.55;
  const noise = fbm2D(rx * 0.0035 + warpX, ry * 0.0035 + warpY, seed + 71, 3);
  // Broad continent-scale climate drift centered at 0.5 so every seed spans wet & dry poles organically
  const macroShift = Math.tanh(ry / 100) * 0.35;
  return Math.max(0, Math.min(1, 0.5 + macroShift + (noise - 0.5) * 0.38));
}

export function getTemperatureAt(tx: number, ty: number, seed = DEFAULT_WORLD_SEED): number {
  const nx = tx * 0.5;
  const ny = ty * 0.5;
  ensureClimateRotation(seed);
  const rx = nx * lastClimateCos - ny * lastClimateSin;
  const ry = nx * lastClimateSin + ny * lastClimateCos;
  const warpX = (fbm2D(rx * 0.0032, ry * 0.0032, seed + 83, 2) - 0.5) * 0.55;
  const warpY = (fbm2D(rx * 0.0032, ry * 0.0032, seed + 97, 2) - 0.5) * 0.55;
  const noise = fbm2D(rx * 0.0035 + warpX, ry * 0.0035 + warpY, seed + 113, 3);
  const macroShift = Math.tanh(rx / 100) * 0.35;
  return Math.max(0, Math.min(1, 0.5 + macroShift + (noise - 0.5) * 0.38));
}

const BIOME_CLIMATE_CENTERS: ReadonlyArray<{ id: BiomeId; temp: number; moist: number }> = [
  { id: 'dawn_meadow', temp: 0.50, moist: 0.50 },
  { id: 'frost_pine', temp: 0.21, moist: 0.50 },
  { id: 'mossy_ruins', temp: 0.32, moist: 0.73 },
  { id: 'misty_fen', temp: 0.57, moist: 0.78 },
  { id: 'autumn_maple', temp: 0.76, moist: 0.63 },
  { id: 'red_canyon', temp: 0.76, moist: 0.37 },
  { id: 'golden_terrace', temp: 0.57, moist: 0.22 },
  { id: 'twilight_garden', temp: 0.32, moist: 0.27 },
];

/**
 * Zero-tombstone two-generation rotating cache.
 * Avoids V8 OrderedHashMap front-delete linear tombstone scans on steady-state exploration.
 */
class TwoGenCache<K, V> {
  private curr = new Map<K, V>();
  private prev = new Map<K, V>();
  private readonly halfLimit: number;

  constructor(maxSize: number) {
    this.halfLimit = Math.max(16, Math.floor(maxSize / 2));
  }

  get(key: K): V | undefined {
    const v = this.curr.get(key);
    if (v !== undefined) return v;
    const pv = this.prev.get(key);
    if (pv !== undefined && this.curr.size < this.halfLimit) {
      this.curr.set(key, pv);
    }
    return pv;
  }

  set(key: K, value: V): void {
    if (!this.curr.has(key) && this.curr.size >= this.halfLimit) {
      this.prev.clear();
      const tmp = this.prev;
      this.prev = this.curr;
      this.curr = tmp;
    }
    this.curr.set(key, value);
  }

  clear(): void {
    this.curr.clear();
    this.prev.clear();
  }
}

const biomeCacheBuckets = new Map<number, TwoGenCache<number, BiomeId>>();
const BIOME_CACHE_LIMIT = 24576;
let lastBiomeSeed = Number.NaN;
let lastBiomeBucket: TwoGenCache<number, BiomeId> | null = null;

function getBiomeCacheBucket(seed: number): TwoGenCache<number, BiomeId> {
  if (seed === lastBiomeSeed && lastBiomeBucket) {
    return lastBiomeBucket;
  }
  let bucket = biomeCacheBuckets.get(seed);
  if (!bucket) {
    if (biomeCacheBuckets.size >= 8) {
      const oldest = biomeCacheBuckets.keys().next().value;
      if (oldest !== undefined) biomeCacheBuckets.delete(oldest);
    }
    bucket = new TwoGenCache<number, BiomeId>(BIOME_CACHE_LIMIT);
    biomeCacheBuckets.set(seed, bucket);
  }
  lastBiomeSeed = seed;
  lastBiomeBucket = bucket;
  return bucket;
}

export function getBiomeAt(tx: number, ty: number, seed = DEFAULT_WORLD_SEED): BiomeId {
  const nx = tx * 0.5;
  const ny = ty * 0.5;
  const distSq = nx * nx + ny * ny;
  if (distSq < 1444) return 'dawn_meadow';

  const canCache = tx >= -33554431 && tx <= 33554431 && ty >= -33554431 && ty <= 33554431;
  let bucket: TwoGenCache<number, BiomeId> | null = null;
  let key = 0;
  if (canCache) {
    bucket = getBiomeCacheBucket(seed);
    key = packTileKey(tx, ty);
    const cached = bucket.get(key);
    if (cached !== undefined) return cached;
  }

  const dist = Math.sqrt(distSq);
  const blend = smoothstep(38, 66, dist);
  const temp = lerp(0.50, getTemperatureAt(tx, ty, seed), blend);
  const moist = lerp(0.50, getMoistureAt(tx, ty, seed), blend);

  let bestBiome: BiomeId = 'dawn_meadow';
  let bestDistSq = Infinity;
  for (let i = 0; i < BIOME_CLIMATE_CENTERS.length; i++) {
    const c = BIOME_CLIMATE_CENTERS[i];
    const dt = temp - c.temp;
    const dm = moist - c.moist;
    const d2 = dt * dt + dm * dm;
    if (d2 < bestDistSq) {
      bestDistSq = d2;
      bestBiome = c.id;
    }
  }
  if (bucket) {
    bucket.set(key, bestBiome);
  }
  return bestBiome;
}

// ---------------------------------------------------------------------------
// Region Planning & Rare Discovery Landmarks
// Most regions (~54%) remain open wilderness dotted with Micro-POIs
// ---------------------------------------------------------------------------

const siteCacheBuckets = new Map<string, TwoGenCache<number, WorldSite | null>>();
const SITE_CACHE_LIMIT = 2048;
let lastSiteSeed = Number.NaN;
let lastSiteConfig: WorldGenConfig | null = null;
let lastSiteBucket: TwoGenCache<number, WorldSite | null> | null = null;

const DEFAULT_CONFIG_KEY = DEFAULT_WORLD_GEN_CONFIG.enabledSiteKinds.slice().sort().join(',');
const configKeyCache = new WeakMap<WorldGenConfig, string>();

function getConfigKey(config: WorldGenConfig): string {
  if (config === DEFAULT_WORLD_GEN_CONFIG) return DEFAULT_CONFIG_KEY;
  let key = configKeyCache.get(config);
  if (key === undefined) {
    key = config.enabledSiteKinds.slice().sort().join(',');
    configKeyCache.set(config, key);
  }
  return key;
}

function getSiteCacheBucket(seed: number, config: WorldGenConfig): TwoGenCache<number, WorldSite | null> {
  if (seed === lastSiteSeed && config === lastSiteConfig && lastSiteBucket) {
    return lastSiteBucket;
  }
  const worldKey = `${seed}:${getConfigKey(config)}`;
  let bucket = siteCacheBuckets.get(worldKey);
  if (!bucket) {
    if (siteCacheBuckets.size >= 12) {
      const oldest = siteCacheBuckets.keys().next().value;
      if (oldest !== undefined) siteCacheBuckets.delete(oldest);
    }
    bucket = new TwoGenCache<number, WorldSite | null>(SITE_CACHE_LIMIT);
    siteCacheBuckets.set(worldKey, bucket);
  }
  lastSiteSeed = seed;
  lastSiteConfig = config;
  lastSiteBucket = bucket;
  return bucket;
}

export function getRegionCoordsForTile(tx: number, ty: number): { rx: number; ry: number } {
  const half = Math.floor(REGION_SIZE_TILES / 2);
  return {
    rx: Math.floor((tx + half) / REGION_SIZE_TILES),
    ry: Math.floor((ty + half) / REGION_SIZE_TILES),
  };
}

function getRegionAnchor(rx: number, ry: number, seed: number): { tx: number; ty: number } {
  if (rx === 0 && ry === 0) return { tx: 0, ty: 0 };
  const jitterRange = Math.floor(REGION_SIZE_TILES * 0.18);
  const jx = Math.round((seededHash2D(rx, ry, seed + 401) - 0.5) * 2 * jitterRange);
  const jy = Math.round((seededHash2D(rx, ry, seed + 409) - 0.5) * 2 * jitterRange);
  return {
    tx: rx * REGION_SIZE_TILES + jx,
    ty: ry * REGION_SIZE_TILES + jy,
  };
}

function getStarterMineCoords(seed: number): [number, number] {
  const cardinalIdx = Math.abs(seed | 0) % 4;
  const mineDir: [number, number][] = [
    [1, 0],
    [0, 1],
    [-1, 0],
    [0, -1],
  ];
  return mineDir[cardinalIdx];
}

export function getStarterAltarCoords(seed: number): [number, number] {
  const cardinalIdx = (Math.abs(seed | 0) + 2) % 4;
  const dirs: [number, number][] = [
    [1, 0],
    [0, 1],
    [-1, 0],
    [0, -1],
  ];
  return dirs[cardinalIdx];
}

function chooseSiteKindForRegion(
  rx: number,
  ry: number,
  biome: BiomeId,
  elevation: number,
  seed: number,
): WorldSiteKind | null {
  if (rx === 0 && ry === 0) return 'camp';

  // Guarantee one cardinal neighbor of camp is a reachable starter mine
  const [mx, my] = getStarterMineCoords(seed);
  if (rx === mx && ry === my) {
    return 'mine';
  }

  // Guarantee the opposite cardinal neighbor of camp hosts a Flash Circle boss ruin
  const [ax, ay] = getStarterAltarCoords(seed);
  if (rx === ax && ry === ay) {
    return 'ruin';
  }

  // Keep ~62% of macro regions open wilderness so macro landmarks feel monumental
  const wildRoll = seededHash2D(rx * 31 + 3, ry * 43 - 11, seed + 881);
  if (wildRoll < 0.62) {
    return null;
  }

  const roll = seededHash2D(rx * 13 + 7, ry * 17 + 19, seed + 909);
  if (elevation > 0.60 && roll < 0.42) return 'mine';

  if (biome === 'mossy_ruins') {
    if (roll < 0.36) return 'ruin';
    if (roll < 0.64) return 'temple';
    if (roll < 0.84) return 'shrine';
    if (roll < 0.93) return 'outpost';
    return 'village';
  }

  if (biome === 'twilight_garden') {
    if (roll < 0.32) return 'shrine';
    if (roll < 0.62) return 'temple';
    if (roll < 0.82) return 'ruin';
    if (roll < 0.91) return 'outpost';
    return 'village';
  }

  if (biome === 'golden_terrace') {
    if (roll < 0.34) return 'outpost';
    if (roll < 0.58) return 'temple';
    if (roll < 0.78) return 'village';
    if (roll < 0.90) return 'ruin';
    return 'shrine';
  }

  if (biome === 'autumn_maple') {
    if (roll < 0.36) return 'outpost';
    if (roll < 0.60) return 'village';
    if (roll < 0.80) return 'ruin';
    if (roll < 0.92) return 'shrine';
    return 'temple';
  }

  if (biome === 'frost_pine') {
    if (roll < 0.32) return 'outpost';
    if (roll < 0.58) return 'shrine';
    if (roll < 0.80) return 'temple';
    if (roll < 0.92) return 'ruin';
    return 'village';
  }

  if (biome === 'misty_fen') {
    if (roll < 0.36) return 'ruin';
    if (roll < 0.66) return 'shrine';
    if (roll < 0.84) return 'temple';
    if (roll < 0.93) return 'outpost';
    return 'village';
  }

  if (biome === 'red_canyon') {
    if (roll < 0.34) return 'temple';
    if (roll < 0.62) return 'outpost';
    if (roll < 0.80) return 'ruin';
    if (roll < 0.92) return 'village';
    return 'shrine';
  }

  if (roll < 0.24) return 'ruin';
  if (roll < 0.48) return 'outpost';
  if (roll < 0.67) return 'temple';
  if (roll < 0.84) return 'shrine';
  return 'village';
}

function chooseVillageSize(rx: number, ry: number, seed: number): VillageSize {
  const sizeRoll = seededHash2D(rx * 29 - 11, ry * 37 + 5, seed + 953);
  if (sizeRoll < 0.28) return 'small';
  if (sizeRoll < 0.62) return 'medium';
  if (sizeRoll < 0.86) return 'large';
  return 'grand';
}

function chooseSiteVariant(kind: WorldSiteKind, rx: number, ry: number, biome: BiomeId, seed: number): WorldSite['variant'] {
  const vRoll = seededHash2D(rx * 53 + 19, ry * 67 - 23, seed + 977);
  if (kind === 'temple') {
    if ((biome === 'mossy_ruins' || biome === 'misty_fen') && vRoll < 0.5) return 'forest_sanctuary';
    if (biome === 'frost_pine' && vRoll < 0.6) return 'crystal_observatory';
    if (biome === 'red_canyon' && vRoll < 0.65) return 'sun_temple';
    if (vRoll < 0.36) return 'sun_temple';
    if (vRoll < 0.70) return 'forest_sanctuary';
    return 'crystal_observatory';
  }
  if (kind === 'ruin') {
    const [ax, ay] = getStarterAltarCoords(seed);
    if (rx === ax && ry === ay) return 'flash_circle';
    if (vRoll < 0.22) return 'flash_circle';
    if (vRoll < 0.50) return 'ruined_keep';
    if (vRoll < 0.78) return 'ruined_cloister';
    return 'stone_henge';
  }
  if (kind === 'outpost') {
    if (vRoll < 0.28) return 'windmill_farm';
    if (vRoll < 0.54) return 'watchtower';
    if (vRoll < 0.78) return 'ranger_cabin';
    return 'wayside_inn';
  }
  if (kind === 'shrine') {
    if (vRoll < 0.36) return 'traveler_shrine';
    if (vRoll < 0.70) return 'rune_circle';
    return 'sacred_spring';
  }
  return undefined;
}

function getSiteRadius(kind: WorldSiteKind, villageSize?: VillageSize, variant?: WorldSite['variant']): number {
  if (kind === 'village') {
    return villageSize === 'grand' ? 42 : villageSize === 'large' ? 38 : villageSize === 'medium' ? 28 : 16;
  }
  if (kind === 'temple') {
    return variant === 'crystal_observatory' ? 18 : 16;
  }
  if (kind === 'ruin') {
    return variant === 'flash_circle' ? 16 : variant === 'stone_henge' ? 12 : 14;
  }
  if (kind === 'outpost') {
    return variant === 'windmill_farm' ? 16 : variant === 'wayside_inn' ? 14 : 12;
  }
  if (kind === 'shrine') {
    return variant === 'traveler_shrine' ? 8 : 10;
  }
  if (kind === 'mine') return 10;
  return 8;
}

export function getRegionPlannedSite(
  rx: number,
  ry: number,
  seed = DEFAULT_WORLD_SEED,
  config: WorldGenConfig = DEFAULT_WORLD_GEN_CONFIG,
): WorldSite | null {
  const bucket = getSiteCacheBucket(seed, config);
  const rKey = packTileKey(rx, ry);
  const cached = bucket.get(rKey);
  if (cached !== undefined) {
    return cached;
  }

  const anchor = getRegionAnchor(rx, ry, seed);
  const centerTx = anchor.tx;
  const centerTy = anchor.ty;
  const biome = getBiomeAt(centerTx, centerTy, seed);
  const elev = getElevationAt(centerTx, centerTy, seed);
  const kind = chooseSiteKindForRegion(rx, ry, biome, elev, seed);

  if (!kind) {
    bucket.set(rKey, null);
    return null;
  }

  let villageSize: VillageSize | undefined;
  let variant: WorldSite['variant'];
  if (kind === 'village') {
    villageSize = chooseVillageSize(rx, ry, seed);
  } else {
    variant = chooseSiteVariant(kind, rx, ry, biome, seed);
  }

  const radiusTiles = getSiteRadius(kind, villageSize, variant);

  const site: WorldSite = {
    id: `site:${kind}:${rx},${ry}`,
    kind,
    regionX: rx,
    regionY: ry,
    centerTx,
    centerTy,
    radiusTiles,
    biome,
    seed: Math.floor(seededHash2D(rx + 31, ry - 17, seed + 419) * 1000000),
    active: config.enabledSiteKinds.includes(kind),
    villageSize,
    variant,
  };

  bucket.set(rKey, site);
  return site;
}

export function getWorldSitesInBounds(
  minTx: number,
  minTy: number,
  maxTx: number,
  maxTy: number,
  seed = DEFAULT_WORLD_SEED,
  config: WorldGenConfig = DEFAULT_WORLD_GEN_CONFIG,
  includeInactiveCandidates = false,
): WorldSite[] {
  const minR = getRegionCoordsForTile(minTx - 48, minTy - 48);
  const maxR = getRegionCoordsForTile(maxTx + 48, maxTy + 48);
  const out: WorldSite[] = [];
  for (let ry = minR.ry; ry <= maxR.ry; ry++) {
    for (let rx = minR.rx; rx <= maxR.rx; rx++) {
      const site = getRegionPlannedSite(rx, ry, seed, config);
      if (site && (includeInactiveCandidates || site.active)) {
        out.push(site);
      }
    }
  }
  return out;
}

export function getSiteReservationAt(
  tx: number,
  ty: number,
  seed = DEFAULT_WORLD_SEED,
  config: WorldGenConfig = DEFAULT_WORLD_GEN_CONFIG,
): WorldSite | null {
  const { rx, ry } = getRegionCoordsForTile(tx, ty);
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      const site = getRegionPlannedSite(rx + dx, ry + dy, seed, config);
      if (!site || !site.active) continue;
      if (
        Math.abs(tx - site.centerTx) <= site.radiusTiles &&
        Math.abs(ty - site.centerTy) <= site.radiusTiles
      ) {
        return site;
      }
    }
  }
  return null;
}

export function isMineCliffTile(
  tx: number,
  ty: number,
  seed = DEFAULT_WORLD_SEED,
  config: WorldGenConfig = DEFAULT_WORLD_GEN_CONFIG,
): boolean {
  const site = getSiteReservationAt(tx, ty, seed, config);
  if (!site || site.kind !== 'mine' || !site.active) return false;
  // Rocky cliff facade behind the cave mouth blocks walking over the back ridge
  return ty >= site.centerTy - 2 && ty <= site.centerTy - 1 && Math.abs(tx - site.centerTx) <= 2;
}

export function findNearestMineSite(
  wx: number,
  wy: number,
  maxDistPx: number,
  seed = DEFAULT_WORLD_SEED,
  config: WorldGenConfig = DEFAULT_WORLD_GEN_CONFIG,
): WorldSite | null {
  const tx = Math.floor(wx / TILE_SIZE);
  const ty = Math.floor(wy / TILE_SIZE);
  const sites = getWorldSitesInBounds(tx - 12, ty - 12, tx + 12, ty + 12, seed, config, false);
  let best: WorldSite | null = null;
  let bestDist = maxDistPx;
  for (const s of sites) {
    if (s.kind !== 'mine') continue;
    const portalX = s.centerTx * TILE_SIZE + TILE_SIZE / 2;
    const portalY = s.centerTy * TILE_SIZE + TILE_SIZE / 2 + 2;
    const d = Math.hypot(portalX - wx, portalY - wy);
    if (d <= bestDist) {
      bestDist = d;
      best = s;
    }
  }
  return best;
}

// ---------------------------------------------------------------------------
// Sparse Trail Network & Meandering Rivers / Lakes
// Trails only connect camp to starter mine + outward exploratory trailhead,
// and occasional trade routes between neighboring settlements/outposts.
// ---------------------------------------------------------------------------

interface SegmentSample {
  dist: number;
  axisDist: number;
  axis: 'ew' | 'ns';
}

function sampleWarpedSegment(
  tx: number,
  ty: number,
  ax: number,
  ay: number,
  bx: number,
  by: number,
  seed: number,
): SegmentSample {
  const ntx = tx * 0.5;
  const nty = ty * 0.5;
  const nax = ax * 0.5;
  const nay = ay * 0.5;
  const nbx = bx * 0.5;
  const nby = by * 0.5;
  const abx = nbx - nax;
  const aby = nby - nay;
  const axis: 'ew' | 'ns' = Math.abs(abx) >= Math.abs(aby) ? 'ew' : 'ns';
  const lenSq = abx * abx + aby * aby;
  if (lenSq < 1) {
    return { dist: Math.hypot(ntx - nax, nty - nay), axisDist: 999, axis };
  }

  // Quick bounding box rejection
  const minX = Math.min(nax, nbx) - 7;
  const maxX = Math.max(nax, nbx) + 7;
  const minY = Math.min(nay, nby) - 7;
  const maxY = Math.max(nay, nby) + 7;
  if (ntx < minX || ntx > maxX || nty < minY || nty > maxY) {
    return { dist: 999, axisDist: 999, axis };
  }

  const t = Math.max(0, Math.min(1, ((ntx - nax) * abx + (nty - nay) * aby) / lenSq));
  const cx = nax + abx * t;
  const cy = nay + aby * t;

  const len = Math.sqrt(lenSq);
  const perpX = -aby / len;
  const perpY = abx / len;

  // Gentle low-frequency curve along road segment so crossings stay perpendicular & sparse
  const wobble =
    (fbm2D(cx * 0.022, cy * 0.022, seed + 521, 2) - 0.5) * 5.2 * Math.sin(t * Math.PI);
  const wx = cx + perpX * wobble;
  const wy = cy + perpY * wobble;

  const dist = Math.hypot(ntx - wx, nty - wy);
  let axisDist = 999;
  if (t > 0.01 && t < 0.99) {
    axisDist = axis === 'ew' ? Math.abs(nty - wy) : Math.abs(ntx - wx);
  }
  return { dist, axisDist, axis };
}

function isRoadHub(site: WorldSite | null): boolean {
  if (!site || !site.active) return false;
  return site.kind === 'camp' || site.kind === 'village' || site.kind === 'outpost';
}

function getBestPathSample(
  tx: number,
  ty: number,
  seed: number,
  config: WorldGenConfig,
): SegmentSample {
  const { rx, ry } = getRegionCoordsForTile(tx, ty);
  let best: SegmentSample = { dist: 999, axisDist: 999, axis: 'ew' };

  const consider = (s: SegmentSample) => {
    if (s.dist < best.dist) best = s;
  };

  const cardinalIdx = Math.abs(seed | 0) % 4;
  const dirList: [number, number][] = [
    [1, 0],
    [0, 1],
    [-1, 0],
    [0, -1],
  ];
  const campMineDir = dirList[cardinalIdx];
  const campTrailDir = dirList[(cardinalIdx + 1) % 4];

  for (let oy = -1; oy <= 1; oy++) {
    for (let ox = -1; ox <= 1; ox++) {
      const crx = rx + ox;
      const cry = ry + oy;
      const here = getRegionPlannedSite(crx, cry, seed, config);
      if (!here || !here.active) continue;

      if (crx === 0 && cry === 0) {
        // Starter camp always links to its cardinal mine + 1 scenic frontier trailhead
        const mineAnchor = getRegionAnchor(campMineDir[0], campMineDir[1], seed);
        consider(sampleWarpedSegment(tx, ty, here.centerTx, here.centerTy, mineAnchor.tx, mineAnchor.ty, seed));

        const trailAnchor = getRegionAnchor(campTrailDir[0], campTrailDir[1], seed);
        consider(sampleWarpedSegment(tx, ty, here.centerTx, here.centerTy, trailAnchor.tx, trailAnchor.ty, seed));
      }

      const east = getRegionPlannedSite(crx + 1, cry, seed, config);
      if (east && east.active && (isRoadHub(here) || isRoadHub(east)) && seededHash2D(crx, cry, seed + 613) > 0.25) {
        consider(sampleWarpedSegment(tx, ty, here.centerTx, here.centerTy, east.centerTx, east.centerTy, seed));
      }

      const south = getRegionPlannedSite(crx, cry + 1, seed, config);
      if (south && south.active && (isRoadHub(here) || isRoadHub(south)) && seededHash2D(crx, cry, seed + 617) > 0.25) {
        consider(sampleWarpedSegment(tx, ty, here.centerTx, here.centerTy, south.centerTx, south.centerTy, seed));
      }
    }
  }

  return best;
}

export function isPathTile(
  tx: number,
  ty: number,
  seed = DEFAULT_WORLD_SEED,
  config: WorldGenConfig = DEFAULT_WORLD_GEN_CONFIG,
): boolean {
  if (isClearingTile(tx, ty)) return false;
  return getBestPathSample(tx, ty, seed, config).dist <= 0.78;
}

function isScenicRiverChannel(
  tx: number,
  ty: number,
  seed: number,
  config: WorldGenConfig,
): boolean {
  const nx = tx * 0.5;
  const ny = ty * 0.5;
  if (Math.hypot(nx, ny) <= 9.5) return false;

  const site = getSiteReservationAt(tx, ty, seed, config);
  if (site) return false;

  // 1. One sweeping starter-frontier river on the camp->mine or camp->trail side (~50-76 tiles away)
  //    so players always encounter a clean navigable river & bridge without flooding the map.
  const cardinalIdx = Math.abs(seed | 0) % 4;
  const dirList: [number, number][] = [
    [1, 0],
    [0, 1],
    [-1, 0],
    [0, -1],
  ];
  const [dx, dy] = dirList[cardinalIdx];
  const along = tx * dx + ty * dy;
  const perp = tx * -dy + ty * dx;
  if (along > 18 && along < 96 && Math.abs(perp) < 120) {
    const curveCenter =
      46 +
      Math.sin(perp * 0.045 + (seed % 17)) * 10 +
      (fbm2D(tx * 0.014, ty * 0.014, seed + 227, 2) - 0.5) * 14;
    if (Math.abs(along - curveCenter) < 2.2) {
      return true;
    }
  }

  const elev = getElevationAt(tx, ty, seed);
  if (elev > 0.70) return false;

  // 2. Rare, calm lakes only in deep watershed basins
  const lakeNoise = fbm2D(nx * 0.0048, ny * 0.0048, seed + 251, 2);
  if (elev < 0.145 || (lakeNoise < 0.215 && elev < 0.44)) {
    return true;
  }

  // 3. Long, sparse, widely-separated grand rivers outside starter valley
  if (Math.hypot(tx, ty) < 92) return false;
  const watershed = fbm2D(nx * 0.0018, ny * 0.0018, seed + 269, 2);
  if (watershed < 0.44) return false;

  const warpX = (fbm2D(nx * 0.0032, ny * 0.0032, seed + 211, 2) - 0.5) * 0.85;
  const warpY = (fbm2D(nx * 0.0032, ny * 0.0032, seed + 223, 2) - 0.5) * 0.85;
  const riverVal = fbm2D(nx * 0.0024 + warpX, ny * 0.0024 + warpY, seed + 239, 2);
  return Math.abs(riverVal - 0.5) < 0.0145;
}

export function isWaterBrook(
  tx: number,
  ty: number,
  seed = DEFAULT_WORLD_SEED,
  config: WorldGenConfig = DEFAULT_WORLD_GEN_CONFIG,
): boolean {
  return isScenicRiverChannel(tx, ty, seed, config);
}

function shouldBridgeWaterTile(
  tx: number,
  ty: number,
  sample: SegmentSample,
  seed: number,
  config: WorldGenConfig,
): boolean {
  if (sample.axisDist > 0.85) return false;

  const dx = sample.axis === 'ew' ? 1 : 0;
  const dy = sample.axis === 'ew' ? 0 : 1;

  // Verify the road reaches dry land on BOTH sides of the water span within 14 fine tiles (7 old tiles)
  let reachesNeg = false;
  for (let step = 1; step <= 14; step++) {
    const cx = tx - dx * step;
    const cy = ty - dy * step;
    if (!isWaterBrook(cx, cy, seed, config)) {
      reachesNeg = true;
      break;
    }
  }
  let reachesPos = false;
  for (let step = 1; step <= 14; step++) {
    const cx = tx + dx * step;
    const cy = ty + dy * step;
    if (!isWaterBrook(cx, cy, seed, config)) {
      reachesPos = true;
      break;
    }
  }
  if (!reachesNeg || !reachesPos) return false;

  // Avoid parallel riverbank boardwalk clutter if dry road already hugs adjacent bank
  const px = dy;
  const py = dx;
  const prevDry = !isWaterBrook(tx - dx, ty - dy, seed, config);
  const nextDry = !isWaterBrook(tx + dx, ty + dy, seed, config);
  if (!prevDry && !nextDry) return true;

  for (const side of [-2, -1, 1, 2]) {
    const sx = tx + px * side;
    const sy = ty + py * side;
    if (
      !isWaterBrook(sx, sy, seed, config) &&
      getBestPathSample(sx, sy, seed, config).dist <= 0.78 &&
      !isWaterBrook(sx - dx, sy - dy, seed, config) &&
      !isWaterBrook(sx + dx, sy + dy, seed, config)
    ) {
      // Dry path runs continuously along adjacent bank; only bridge if road is blocked along our axis
      if (isWaterBrook(tx - dx, ty - dy, seed, config) || isWaterBrook(tx + dx, ty + dy, seed, config)) {
        return false;
      }
    }
  }

  return true;
}

// ---------------------------------------------------------------------------
// Cached Tile Evaluation & Ecological Placement
// ---------------------------------------------------------------------------

const tileCacheBuckets = new Map<string, TwoGenCache<number, TileInfo>>();
const TILE_CACHE_LIMIT = 24576;
let lastTileSeed = Number.NaN;
let lastTileConfig: WorldGenConfig | null = null;
let lastTileBucket: TwoGenCache<number, TileInfo> | null = null;

function getTileCacheBucket(seed: number, config: WorldGenConfig): TwoGenCache<number, TileInfo> {
  if (seed === lastTileSeed && config === lastTileConfig && lastTileBucket) {
    return lastTileBucket;
  }
  const worldKey = `${seed}:${getConfigKey(config)}`;
  let bucket = tileCacheBuckets.get(worldKey);
  if (!bucket) {
    if (tileCacheBuckets.size >= 8) {
      const oldest = tileCacheBuckets.keys().next().value;
      if (oldest !== undefined) tileCacheBuckets.delete(oldest);
    }
    bucket = new TwoGenCache<number, TileInfo>(TILE_CACHE_LIMIT);
    tileCacheBuckets.set(worldKey, bucket);
  }
  lastTileSeed = seed;
  lastTileConfig = config;
  lastTileBucket = bucket;
  return bucket;
}

const microPoiCacheBuckets = new Map<string, TwoGenCache<number, MicroPoiSite | null>>();
const MICRO_POI_CACHE_LIMIT = 2048;
let lastMicroPoiSeed = Number.NaN;
let lastMicroPoiConfig: WorldGenConfig | null = null;
let lastMicroPoiBucket: TwoGenCache<number, MicroPoiSite | null> | null = null;

interface RawTreeCellCandidate {
  tx: number;
  ty: number;
  species: TreeEntity['species'];
  sizeTier: TreeSizeTier;
  hasBeehive: boolean;
  maxHp: number;
  priority: number;
}

const rawTreeCellCacheBuckets = new Map<string, TwoGenCache<number, RawTreeCellCandidate | null>>();
const resolvedTreeCellCacheBuckets = new Map<string, TwoGenCache<number, RawTreeCellCandidate | null>>();
const TREE_CELL_CACHE_LIMIT = 24576;
let lastRawTreeSeed = Number.NaN;
let lastRawTreeConfig: WorldGenConfig | null = null;
let lastRawTreeBucket: TwoGenCache<number, RawTreeCellCandidate | null> | null = null;
let lastResolvedTreeSeed = Number.NaN;
let lastResolvedTreeConfig: WorldGenConfig | null = null;
let lastResolvedTreeBucket: TwoGenCache<number, RawTreeCellCandidate | null> | null = null;

function getTreeCellCacheBucket(
  buckets: Map<string, TwoGenCache<number, RawTreeCellCandidate | null>>,
  seed: number,
  config: WorldGenConfig,
  isResolved: boolean,
): TwoGenCache<number, RawTreeCellCandidate | null> {
  if (isResolved) {
    if (seed === lastResolvedTreeSeed && config === lastResolvedTreeConfig && lastResolvedTreeBucket) {
      return lastResolvedTreeBucket;
    }
  } else if (seed === lastRawTreeSeed && config === lastRawTreeConfig && lastRawTreeBucket) {
    return lastRawTreeBucket;
  }
  const worldKey = `${seed}:${getConfigKey(config)}`;
  let bucket = buckets.get(worldKey);
  if (!bucket) {
    if (buckets.size >= 8) {
      const oldest = buckets.keys().next().value;
      if (oldest !== undefined) buckets.delete(oldest);
    }
    bucket = new TwoGenCache<number, RawTreeCellCandidate | null>(TREE_CELL_CACHE_LIMIT);
    buckets.set(worldKey, bucket);
  }
  if (isResolved) {
    lastResolvedTreeSeed = seed;
    lastResolvedTreeConfig = config;
    lastResolvedTreeBucket = bucket;
  } else {
    lastRawTreeSeed = seed;
    lastRawTreeConfig = config;
    lastRawTreeBucket = bucket;
  }
  return bucket;
}

function getMicroPoiCacheBucket(seed: number, config: WorldGenConfig): TwoGenCache<number, MicroPoiSite | null> {
  if (seed === lastMicroPoiSeed && config === lastMicroPoiConfig && lastMicroPoiBucket) {
    return lastMicroPoiBucket;
  }
  const worldKey = `${seed}:${getConfigKey(config)}`;
  let bucket = microPoiCacheBuckets.get(worldKey);
  if (!bucket) {
    if (microPoiCacheBuckets.size >= 12) {
      const oldest = microPoiCacheBuckets.keys().next().value;
      if (oldest !== undefined) microPoiCacheBuckets.delete(oldest);
    }
    bucket = new TwoGenCache<number, MicroPoiSite | null>(MICRO_POI_CACHE_LIMIT);
    microPoiCacheBuckets.set(worldKey, bucket);
  }
  lastMicroPoiSeed = seed;
  lastMicroPoiConfig = config;
  lastMicroPoiBucket = bucket;
  return bucket;
}

export function clearWorldCaches(): void {
  tileCacheBuckets.clear();
  siteCacheBuckets.clear();
  microPoiCacheBuckets.clear();
  biomeCacheBuckets.clear();
  rawTreeCellCacheBuckets.clear();
  resolvedTreeCellCacheBuckets.clear();
  lastTileSeed = Number.NaN;
  lastTileConfig = null;
  lastTileBucket = null;
  lastSiteSeed = Number.NaN;
  lastSiteConfig = null;
  lastSiteBucket = null;
  lastMicroPoiSeed = Number.NaN;
  lastMicroPoiConfig = null;
  lastMicroPoiBucket = null;
  lastBiomeSeed = Number.NaN;
  lastBiomeBucket = null;
  lastRawTreeSeed = Number.NaN;
  lastRawTreeConfig = null;
  lastRawTreeBucket = null;
  lastResolvedTreeSeed = Number.NaN;
  lastResolvedTreeConfig = null;
  lastResolvedTreeBucket = null;
}

export function getMicroPoiForCell(
  cx: number,
  cy: number,
  seed = DEFAULT_WORLD_SEED,
  config: WorldGenConfig = DEFAULT_WORLD_GEN_CONFIG,
): MicroPoiSite | null {
  const bucket = getMicroPoiCacheBucket(seed, config);
  const cKey = packTileKey(cx, cy);
  const cached = bucket.get(cKey);
  if (cached !== undefined) {
    return cached;
  }

  const jx = Math.round((seededHash2D(cx * 17 + 3, cy * 23 - 5, seed + 1103) - 0.5) * 18);
  const jy = Math.round((seededHash2D(cx * 29 - 7, cy * 13 + 11, seed + 1109) - 0.5) * 18);
  const centerTx = cx * MICRO_POI_CELL_TILES + Math.floor(MICRO_POI_CELL_TILES / 2) + jx;
  const centerTy = cy * MICRO_POI_CELL_TILES + Math.floor(MICRO_POI_CELL_TILES / 2) + jy;

  const storeNull = () => {
    bucket.set(cKey, null);
    return null;
  };

  if (Math.hypot(centerTx, centerTy) < 18) return storeNull();

  const roll = seededHash2D(cx * 41 + 9, cy * 53 - 13, seed + 1117);
  if (roll >= 0.42) return storeNull();

  // Never collide with macro sites (villages, temples, mines, etc.) or starter camp
  for (let dy = -5; dy <= 5; dy += 5) {
    for (let dx = -5; dx <= 5; dx += 5) {
      if (getSiteReservationAt(centerTx + dx, centerTy + dy, seed, config)) {
        return storeNull();
      }
    }
  }

  // Keep roads unobstructed so Micro-POIs sit beside trails rather than blocking them
  const pathDist = getBestPathSample(centerTx, centerTy, seed, config).dist;
  if (pathDist < 2.6) return storeNull();

  // Require dry center + walkable footprint; check adjacent water for lakeside piers
  let hasAdjacentWater = false;
  for (let dy = -3; dy <= 3; dy++) {
    for (let dx = -3; dx <= 3; dx++) {
      if (isWaterBrook(centerTx + dx, centerTy + dy, seed, config)) {
        return storeNull();
      }
    }
  }
  for (let dy = -6; dy <= 6; dy += 2) {
    for (let dx = -6; dx <= 6; dx += 2) {
      if (isWaterBrook(centerTx + dx, centerTy + dy, seed, config)) {
        hasAdjacentWater = true;
        break;
      }
    }
    if (hasAdjacentWater) break;
  }

  const biome = getBiomeAt(centerTx, centerTy, seed);
  const nearPath = pathDist <= 5.5;
  const kRoll = seededHash2D(cx * 67 + 19, cy * 79 + 3, seed + 1123);

  let kind: MicroPoiKind;
  if (hasAdjacentWater && kRoll < 0.55) {
    kind = 'lakeside_pier';
  } else if (nearPath && kRoll < 0.52) {
    kind = kRoll < 0.28 ? 'roadside_waystone' : 'traveler_camp';
  } else if (biome === 'mossy_ruins') {
    if (kRoll < 0.30) kind = 'abandoned_ruin';
    else if (kRoll < 0.60) kind = 'fairy_ring';
    else if (kRoll < 0.82) kind = 'roadside_waystone';
    else kind = 'traveler_camp';
  } else if (biome === 'twilight_garden') {
    if (kRoll < 0.36) kind = 'fairy_ring';
    else if (kRoll < 0.66) kind = 'roadside_waystone';
    else if (kRoll < 0.86) kind = 'abandoned_ruin';
    else kind = 'apiary_grove';
  } else if (biome === 'golden_terrace') {
    if (kRoll < 0.34) kind = 'quarry_outcrop';
    else if (kRoll < 0.62) kind = 'traveler_camp';
    else if (kRoll < 0.84) kind = 'roadside_waystone';
    else kind = 'apiary_grove';
  } else if (biome === 'autumn_maple') {
    if (kRoll < 0.34) kind = 'apiary_grove';
    else if (kRoll < 0.62) kind = 'traveler_camp';
    else if (kRoll < 0.84) kind = 'fairy_ring';
    else kind = 'roadside_waystone';
  } else if (biome === 'frost_pine') {
    if (kRoll < 0.36) kind = 'quarry_outcrop';
    else if (kRoll < 0.66) kind = 'roadside_waystone';
    else if (kRoll < 0.88) kind = 'traveler_camp';
    else kind = 'abandoned_ruin';
  } else if (biome === 'misty_fen') {
    if (kRoll < 0.34) kind = 'fairy_ring';
    else if (kRoll < 0.62) kind = 'abandoned_ruin';
    else if (kRoll < 0.84) kind = 'lakeside_pier';
    else kind = 'roadside_waystone';
  } else if (biome === 'red_canyon') {
    if (kRoll < 0.38) kind = 'quarry_outcrop';
    else if (kRoll < 0.66) kind = 'traveler_camp';
    else if (kRoll < 0.88) kind = 'roadside_waystone';
    else kind = 'abandoned_ruin';
  } else {
    if (kRoll < 0.26) kind = 'apiary_grove';
    else if (kRoll < 0.52) kind = 'traveler_camp';
    else if (kRoll < 0.74) kind = 'fairy_ring';
    else if (kRoll < 0.90) kind = 'quarry_outcrop';
    else kind = 'roadside_waystone';
  }

  const poi: MicroPoiSite = {
    id: `mpoi:${kind}:${cx},${cy}`,
    kind,
    cellX: cx,
    cellY: cy,
    centerTx,
    centerTy,
    radiusTiles: kind === 'quarry_outcrop' || kind === 'abandoned_ruin' ? 5 : 4,
    biome,
    seed: Math.floor(seededHash2D(cx + 71, cy - 31, seed + 1151) * 1000000),
  };

  bucket.set(cKey, poi);
  return poi;
}

export function getMicroPoiReservationAt(
  tx: number,
  ty: number,
  seed = DEFAULT_WORLD_SEED,
  config: WorldGenConfig = DEFAULT_WORLD_GEN_CONFIG,
): MicroPoiSite | null {
  const cx = Math.floor(tx / MICRO_POI_CELL_TILES);
  const cy = Math.floor(ty / MICRO_POI_CELL_TILES);
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      const poi = getMicroPoiForCell(cx + dx, cy + dy, seed, config);
      if (!poi) continue;
      if (Math.abs(tx - poi.centerTx) <= poi.radiusTiles && Math.abs(ty - poi.centerTy) <= poi.radiusTiles) {
        return poi;
      }
    }
  }
  return null;
}

export function getMicroPoisInBounds(
  minTx: number,
  minTy: number,
  maxTx: number,
  maxTy: number,
  seed = DEFAULT_WORLD_SEED,
  config: WorldGenConfig = DEFAULT_WORLD_GEN_CONFIG,
): MicroPoiSite[] {
  const minCx = Math.floor((minTx - 8) / MICRO_POI_CELL_TILES);
  const maxCx = Math.floor((maxTx + 8) / MICRO_POI_CELL_TILES);
  const minCy = Math.floor((minTy - 8) / MICRO_POI_CELL_TILES);
  const maxCy = Math.floor((maxTy + 8) / MICRO_POI_CELL_TILES);
  const out: MicroPoiSite[] = [];
  for (let cy = minCy; cy <= maxCy; cy++) {
    for (let cx = minCx; cx <= maxCx; cx++) {
      const poi = getMicroPoiForCell(cx, cy, seed, config);
      if (poi) out.push(poi);
    }
  }
  return out;
}

export function getTileInfo(
  tx: number,
  ty: number,
  seed = DEFAULT_WORLD_SEED,
  config: WorldGenConfig = DEFAULT_WORLD_GEN_CONFIG,
): TileInfo {
  const bucket = getTileCacheBucket(seed, config);
  const key = packTileKey(tx, ty);
  const cached = bucket.get(key);
  if (cached) return cached;

  const biome = getBiomeAt(tx, ty, seed);
  const elevation = getElevationAt(tx, ty, seed);
  const moisture = getMoistureAt(tx, ty, seed);
  const siteReservation = getSiteReservationAt(tx, ty, seed, config);
  const clearing = isClearingTile(tx, ty);
  const water = isWaterBrook(tx, ty, seed, config);
  const pathSample = getBestPathSample(tx, ty, seed, config);
  const landPath = !clearing && pathSample.dist <= 0.78;
  const isBridge = !clearing && water && shouldBridgeWaterTile(tx, ty, pathSample, seed, config);

  let terrain: TileTerrain = 'grass';
  let bridgeAxis: 'ew' | 'ns' | undefined;
  if (clearing) {
    terrain = 'clearing';
  } else if (isBridge) {
    terrain = 'bridge';
    bridgeAxis = pathSample.axis;
  } else if (water) {
    terrain = 'water';
  } else if (landPath) {
    terrain = 'path';
  } else if (siteReservation && siteReservation.kind !== 'camp') {
    terrain = 'grass';
  }

  const r = seededHash2D(tx + 17, ty + 31, seed);
  const info: TileInfo = {
    tx,
    ty,
    terrain,
    biome,
    elevation,
    moisture,
    hasPebble: terrain === 'grass' && r > (elevation > 0.62 ? 0.87 : 0.96),
    siteReservation,
    bridgeAxis,
  };

  bucket.set(key, info);
  return info;
}

const structureFootprintIndexCache = new WeakMap<
  TileGridMap<unknown>,
  { version: number; extraTiles: Map<number, unknown> }
>();

export function getStructureAtTileFromMap<
  T extends {
    tx: number;
    ty: number;
    kind: StructureKind;
    rotation?: number;
    widthTiles?: number;
    heightTiles?: number;
  },
>(structuresByTile: Map<string, T>, tx: number, ty: number): T | null {
  const direct = tileMapGet(structuresByTile, tx, ty);
  if (direct) return direct;

  if (structuresByTile instanceof TileGridMap) {
    const version = structuresByTile.mutationVersion;
    let cached = structureFootprintIndexCache.get(structuresByTile);
    if (!cached || cached.version !== version) {
      const extraTiles = cached ? cached.extraTiles : new Map<number, unknown>();
      extraTiles.clear();
      for (const st of structuresByTile.values()) {
        const fp = getStructureFootprint(st.kind, st.rotation ?? 0);
        const w = st.widthTiles ?? fp.w;
        const h = st.heightTiles ?? fp.h;
        if (w <= 1 && h <= 1) continue;
        for (let oy = 0; oy < h; oy++) {
          for (let ox = 0; ox < w; ox++) {
            if (ox === 0 && oy === 0) continue;
            extraTiles.set(packTileKey(st.tx + ox, st.ty + oy), st);
          }
        }
      }
      if (!cached) {
        cached = { version, extraTiles };
        structureFootprintIndexCache.set(structuresByTile, cached);
      } else {
        cached.version = version;
      }
    }
    if (cached.extraTiles.size === 0) return null;
    return (cached.extraTiles.get(packTileKey(tx, ty)) as T | undefined) ?? null;
  }

  for (let oy = 0; oy <= 6; oy++) {
    for (let ox = 0; ox <= 8; ox++) {
      if (ox === 0 && oy === 0) continue;
      const st = tileMapGet(structuresByTile, tx - ox, ty - oy);
      if (!st) continue;
      const fp = getStructureFootprint(st.kind, st.rotation ?? 0);
      const w = st.widthTiles ?? fp.w;
      const h = st.heightTiles ?? fp.h;
      if (tx >= st.tx && tx < st.tx + w && ty >= st.ty && ty < st.ty + h) {
        return st;
      }
    }
  }
  return null;
}

export function isPointBlocked(
  x: number,
  y: number,
  structuresByTile?: Map<string, PlacedStructure>,
  seed = DEFAULT_WORLD_SEED,
  config: WorldGenConfig = DEFAULT_WORLD_GEN_CONFIG,
): boolean {
  const tx = Math.floor(x / TILE_SIZE);
  const ty = Math.floor(y / TILE_SIZE);
  const info = getTileInfo(tx, ty, seed, config);
  if (info.terrain === 'water') return true;
  if (isMineCliffTile(tx, ty, seed, config)) return true;
  if (structuresByTile) {
    const struct = getStructureAtTileFromMap(structuresByTile, tx, ty);
    if (struct && struct.blocksMovement) return true;
  }
  return false;
}

export function isNearWaterTile(
  tx: number,
  ty: number,
  radius = 4,
  seed = DEFAULT_WORLD_SEED,
  config: WorldGenConfig = DEFAULT_WORLD_GEN_CONFIG,
): boolean {
  for (let dy = -radius; dy <= radius; dy++) {
    for (let dx = -radius; dx <= radius; dx++) {
      if (dx === 0 && dy === 0) continue;
      if (getTileInfo(tx + dx, ty + dy, seed, config).terrain === 'water') {
        return true;
      }
    }
  }
  return false;
}

export type SurfaceGroundPatchKind =
  | 'meadow'
  | 'gravel'
  | 'cobble'
  | 'flagstone'
  | 'slate_ledge'
  | 'sandstone_shelf'
  | 'mossy_paver'
  | 'frost_shale'
  | 'basalt_crust';

export function isProceduralStonePatch(kind: SurfaceGroundPatchKind): boolean {
  return kind !== 'meadow';
}

export function getSurfaceGroundPatchKind(
  tx: number,
  ty: number,
  seed = DEFAULT_WORLD_SEED,
  tileInfo?: TileInfo,
): SurfaceGroundPatchKind {
  const info = tileInfo ?? getTileInfo(tx, ty, seed, DEFAULT_WORLD_GEN_CONFIG);
  if (info.terrain !== 'grass' || isClearingTile(tx, ty) || info.siteReservation) {
    return 'meadow';
  }
  const patchField = fbm2D(tx * 0.032, ty * 0.032, seed + 511, 2);
  const edgeNoise = valueNoise2D(tx * 0.095, ty * 0.095, seed + 523);
  const subKind = seededHash2D(Math.floor(tx / 4) * 19 + 3, Math.floor(ty / 4) * 29 + 7, seed + 541);
  const score = patchField * 0.62 + info.elevation * 0.24 + edgeNoise * 0.14;

  switch (info.biome) {
    case 'mossy_ruins':
    case 'misty_fen':
      if (score > 0.625) return subKind < 0.56 ? 'mossy_paver' : 'slate_ledge';
      if (score > 0.585) return 'gravel';
      return 'meadow';
    case 'twilight_garden':
      if (score > 0.625) return subKind < 0.52 ? 'slate_ledge' : 'flagstone';
      if (score > 0.585) return 'gravel';
      return 'meadow';
    case 'golden_terrace':
    case 'autumn_maple':
      if (score > 0.618) return subKind < 0.60 ? 'sandstone_shelf' : 'flagstone';
      if (score > 0.578) return 'gravel';
      return 'meadow';
    case 'red_canyon':
      if (score > 0.598) return subKind < 0.66 ? 'sandstone_shelf' : 'basalt_crust';
      if (score > 0.558) return 'gravel';
      return 'meadow';
    case 'frost_pine':
      if (score > 0.608) return subKind < 0.62 ? 'frost_shale' : 'basalt_crust';
      if (score > 0.568) return 'gravel';
      return 'meadow';
    case 'dawn_meadow':
    default:
      if (score > 0.628) return subKind < 0.55 ? 'cobble' : 'flagstone';
      if (score > 0.586) return 'gravel';
      return 'meadow';
  }
}

function getRawTreeCellCandidate(
  gx: number,
  gy: number,
  seed: number,
  config: WorldGenConfig,
): RawTreeCellCandidate | null {
  const bucket = getTreeCellCacheBucket(rawTreeCellCacheBuckets, seed, config, false);
  const gKey = packTileKey(gx, gy);
  const cached = bucket.get(gKey);
  if (cached !== undefined) {
    return cached;
  }

  const storeNull = (): null => {
    bucket.set(gKey, null);
    return null;
  };

  const subRoll = Math.floor(seededHash2D(gx * 37 + 5, gy * 59 + 11, seed + 703) * 4) % 4;
  const tx = gx * 2 + (subRoll & 1);
  const ty = gy * 2 + ((subRoll >> 1) & 1);

  if (Math.abs(tx) <= CLEARING_RADIUS_TILES + 2 && Math.abs(ty) <= CLEARING_RADIUS_TILES) {
    return storeNull();
  }

  const dist = Math.hypot(gx, gy);
  const inStarterRing = dist >= 4.2 && dist <= 9.2;
  const campRingBoost = inStarterRing ? 0.22 : 0;
  const gwX = (fbm2D(gx * 0.018, gy * 0.018, seed + 691, 2) - 0.5) * 0.45;
  const gwY = (fbm2D(gx * 0.018, gy * 0.018, seed + 697, 2) - 0.5) * 0.45;
  const groveField = fbm2D(gx * 0.025 + gwX, gy * 0.025 + gwY, seed + 701, 3) + campRingBoost;
  const innerClearing = fbm2D(gx * 0.072, gy * 0.072, seed + 733, 2);

  // Fast reject non-grove cells before querying tile/biome when outside starter ring and open stray roll fails
  const h = seededHash2D(gx * 13 + 7, gy * 29 + 19, seed + 709);
  if (h < 0.84) {
    return storeNull();
  }

  const info = getTileInfo(tx, ty, seed, config);
  if (info.terrain !== 'grass') return storeNull();
  if (info.siteReservation) return storeNull();
  if (info.elevation > 0.72) return storeNull();
  if (getMicroPoiReservationAt(tx, ty, seed, config)) return storeNull();

  const biomeTreeBias =
    info.biome === 'mossy_ruins' || info.biome === 'autumn_maple'
      ? 0.04
      : info.biome === 'misty_fen'
        ? 0.02
        : info.biome === 'golden_terrace'
          ? -0.04
          : info.biome === 'red_canyon'
            ? -0.08
            : info.biome === 'frost_pine'
              ? -0.02
              : 0;
  const groveScore = groveField + biomeTreeBias;

  let threshold = 0.996; // Wide open vistas with rare solitary trees
  if (groveScore > 0.56 && innerClearing > 0.37) {
    threshold = 0.855; // Lighter forest grove with generous breathing room
  } else if (groveScore > 0.49 && innerClearing > 0.40) {
    threshold = 0.955; // Grove fringe
  } else if (inStarterRing && innerClearing > 0.25) {
    threshold = 0.84; // Welcoming starter timber around camp
  }

  if (h < threshold) return storeNull();

  const h2 = seededHash2D(gx + 91, gy - 43, seed + 719);
  const hSize = seededHash2D(gx * 47 + 3, gy * 53 + 17, seed + 743);
  let species: TreeEntity['species'];
  let sizeTier: TreeSizeTier;

  if (info.biome === 'mossy_ruins') {
    species = h2 < 0.44 ? 'pine' : h2 < 0.68 ? 'redwood' : h2 < 0.86 ? 'oak' : 'birch';
    if (dist < 9.5) {
      sizeTier = hSize < 0.14 ? 'tiny' : hSize < 0.34 ? 'small' : hSize < 0.72 ? 'normal' : 'large';
    } else if (species === 'redwood') {
      sizeTier = hSize < 0.08 ? 'small' : hSize < 0.34 ? 'normal' : hSize < 0.66 ? 'large' : 'giant';
    } else {
      sizeTier =
        hSize < 0.12 ? 'tiny' : hSize < 0.30 ? 'small' : hSize < 0.64 ? 'normal' : hSize < 0.87 ? 'large' : 'giant';
    }
  } else if (info.biome === 'golden_terrace') {
    species = h2 < 0.40 ? 'cypress' : h2 < 0.70 ? 'acacia' : h2 < 0.86 ? 'apple' : 'oak';
    if (dist < 9.5) {
      sizeTier = hSize < 0.22 ? 'tiny' : hSize < 0.48 ? 'small' : hSize < 0.82 ? 'normal' : 'large';
    } else {
      sizeTier =
        hSize < 0.18 ? 'tiny' : hSize < 0.40 ? 'small' : hSize < 0.72 ? 'normal' : hSize < 0.89 ? 'large' : 'giant';
    }
  } else if (info.biome === 'twilight_garden') {
    species = h2 < 0.44 ? 'blossom' : h2 < 0.72 ? 'willow' : h2 < 0.88 ? 'birch' : 'oak';
    if (dist < 9.5) {
      sizeTier = hSize < 0.18 ? 'tiny' : hSize < 0.42 ? 'small' : hSize < 0.78 ? 'normal' : 'large';
    } else {
      sizeTier =
        hSize < 0.16 ? 'tiny' : hSize < 0.38 ? 'small' : hSize < 0.68 ? 'normal' : hSize < 0.88 ? 'large' : 'giant';
    }
  } else if (info.biome === 'autumn_maple') {
    species = h2 < 0.50 ? 'maple' : h2 < 0.74 ? 'oak' : h2 < 0.90 ? 'birch' : 'apple';
    if (dist < 9.5) {
      sizeTier = hSize < 0.16 ? 'tiny' : hSize < 0.40 ? 'small' : hSize < 0.78 ? 'normal' : 'large';
    } else {
      sizeTier =
        hSize < 0.14 ? 'tiny' : hSize < 0.36 ? 'small' : hSize < 0.68 ? 'normal' : hSize < 0.88 ? 'large' : 'giant';
    }
  } else if (info.biome === 'frost_pine') {
    species = h2 < 0.56 ? 'frost_pine' : h2 < 0.78 ? 'pine' : h2 < 0.92 ? 'birch' : 'redwood';
    if (dist < 9.5) {
      sizeTier = hSize < 0.18 ? 'tiny' : hSize < 0.42 ? 'small' : hSize < 0.78 ? 'normal' : 'large';
    } else {
      sizeTier =
        hSize < 0.14 ? 'tiny' : hSize < 0.34 ? 'small' : hSize < 0.66 ? 'normal' : hSize < 0.88 ? 'large' : 'giant';
    }
  } else if (info.biome === 'misty_fen') {
    species = h2 < 0.48 ? 'willow' : h2 < 0.74 ? 'cypress' : h2 < 0.90 ? 'redwood' : 'oak';
    if (dist < 9.5) {
      sizeTier = hSize < 0.16 ? 'tiny' : hSize < 0.40 ? 'small' : hSize < 0.76 ? 'normal' : 'large';
    } else {
      sizeTier =
        hSize < 0.15 ? 'tiny' : hSize < 0.35 ? 'small' : hSize < 0.68 ? 'normal' : hSize < 0.88 ? 'large' : 'giant';
    }
  } else if (info.biome === 'red_canyon') {
    species = h2 < 0.52 ? 'palm' : h2 < 0.84 ? 'acacia' : 'cypress';
    if (dist < 9.5) {
      sizeTier = hSize < 0.24 ? 'tiny' : hSize < 0.52 ? 'small' : hSize < 0.84 ? 'normal' : 'large';
    } else {
      sizeTier =
        hSize < 0.20 ? 'tiny' : hSize < 0.44 ? 'small' : hSize < 0.76 ? 'normal' : hSize < 0.92 ? 'large' : 'giant';
    }
  } else {
    species = h2 < 0.36 ? 'apple' : h2 < 0.68 ? 'oak' : h2 < 0.88 ? 'birch' : 'willow';
    if (dist < 9.5) {
      sizeTier = hSize < 0.20 ? 'tiny' : hSize < 0.46 ? 'small' : hSize < 0.82 ? 'normal' : 'large';
    } else {
      sizeTier =
        hSize < 0.18 ? 'tiny' : hSize < 0.42 ? 'small' : hSize < 0.74 ? 'normal' : hSize < 0.90 ? 'large' : 'giant';
    }
  }

  const hasBeehive =
    sizeTier !== 'tiny' &&
    (species === 'oak' || species === 'apple' || species === 'maple') &&
    seededHash2D(gx * 31 + 11, gy * 19 + 5, seed + 727) > (sizeTier === 'giant' ? 0.64 : 0.79);

  const cand: RawTreeCellCandidate = {
    tx,
    ty,
    species,
    sizeTier,
    hasBeehive,
    maxHp: getTreeMaxHpForSpecies(species, sizeTier),
    priority: seededHash2D(gx * 79 + 13, gy * 97 - 29, seed + 751),
  };
  bucket.set(gKey, cand);
  return cand;
}

function getTreeMinSeparationTiles(a: TreeSizeTier, b: TreeSizeTier): number {
  if (a === 'giant' || b === 'giant') return 4.6;
  if (a === 'large' || b === 'large') return 4.1;
  return 3.6;
}

export function generateTreeForTile(
  tx: number,
  ty: number,
  seed = DEFAULT_WORLD_SEED,
  config: WorldGenConfig = DEFAULT_WORLD_GEN_CONFIG,
): TreeEntity | null {
  if (Math.abs(tx) <= CLEARING_RADIUS_TILES + 2 && Math.abs(ty) <= CLEARING_RADIUS_TILES) {
    return null;
  }
  const gx = Math.floor(tx / 2);
  const gy = Math.floor(ty / 2);
  const subRoll = Math.floor(seededHash2D(gx * 37 + 5, gy * 59 + 11, seed + 703) * 4) % 4;
  if ((tx & 1) !== (subRoll & 1) || (ty & 1) !== ((subRoll >> 1) & 1)) {
    return null;
  }

  const resolvedBucket = getTreeCellCacheBucket(resolvedTreeCellCacheBuckets, seed, config, true);
  const gKey = packTileKey(gx, gy);
  let winner: RawTreeCellCandidate | null | undefined = resolvedBucket.get(gKey);
  if (winner === undefined) {
    const cand = getRawTreeCellCandidate(gx, gy, seed, config);
    if (!cand) {
      winner = null;
    } else {
      let suppressed = false;
      for (let oy = -2; oy <= 2 && !suppressed; oy++) {
        for (let ox = -2; ox <= 2; ox++) {
          if (ox === 0 && oy === 0) continue;
          const other = getRawTreeCellCandidate(gx + ox, gy + oy, seed, config);
          if (!other) continue;
          const dx = cand.tx - other.tx;
          const dy = cand.ty - other.ty;
          const minSep = getTreeMinSeparationTiles(cand.sizeTier, other.sizeTier);
          if (dx * dx + dy * dy < minSep * minSep) {
            if (other.priority > cand.priority || (other.priority === cand.priority && (oy < 0 || (oy === 0 && ox < 0)))) {
              suppressed = true;
              break;
            }
          }
        }
      }
      winner = suppressed ? null : cand;
    }
    resolvedBucket.set(gKey, winner);
  }

  if (!winner) return null;

  return {
    id: `tree:${winner.tx},${winner.ty}`,
    tx: winner.tx,
    ty: winner.ty,
    x: winner.tx * TILE_SIZE + TILE_SIZE / 2,
    y: winner.ty * TILE_SIZE + TILE_SIZE / 2,
    species: winner.species,
    sizeTier: winner.sizeTier,
    hp: winner.maxHp,
    maxHp: winner.maxHp,
    chopped: false,
    regrowTimer: 0,
    shakeTimer: 0,
    hitFlash: 0,
    hasBeehive: winner.hasBeehive,
  };
}

export function generateStoneForTile(
  tx: number,
  ty: number,
  seed = DEFAULT_WORLD_SEED,
  config: WorldGenConfig = DEFAULT_WORLD_GEN_CONFIG,
): StoneEntity | null {
  if (Math.abs(tx) <= CLEARING_RADIUS_TILES + 2 && Math.abs(ty) <= CLEARING_RADIUS_TILES) {
    return null;
  }
  const gx = Math.floor(tx / 2);
  const gy = Math.floor(ty / 2);
  const subRoll = Math.floor(seededHash2D(gx * 41 + 9, gy * 67 + 13, seed + 803) * 4) % 4;
  if ((tx & 1) !== (subRoll & 1) || (ty & 1) !== ((subRoll >> 1) & 1)) {
    return null;
  }

  const info = getTileInfo(tx, ty, seed, config);
  if (info.terrain !== 'grass') return null;
  if (info.siteReservation) return null;
  if (getMicroPoiReservationAt(tx, ty, seed, config)) return null;
  if (generateTreeForTile(tx, ty, seed, config)) return null;

  const dist = Math.hypot(gx, gy);
  const campStoneBoost = dist >= 4.5 && dist <= 8.8 ? 0.14 : 0;
  const biomeRockBoost = info.biome === 'red_canyon' || info.biome === 'frost_pine' ? 0.06 : 0;
  const rockField = fbm2D(gx * 0.042, gy * 0.042, seed + 809, 3) + campStoneBoost + biomeRockBoost;
  const isOutcrop = info.elevation > 0.64 || rockField > 0.66;
  const threshold = isOutcrop ? (info.biome === 'red_canyon' ? 0.77 : 0.81) : 0.996;

  const h = seededHash2D(gx * 47 + 3, gy * 61 + 23, seed + 811);
  if (h < threshold) return null;

  const hOre = seededHash2D(gx * 19 - 7, gy * 53 + 11, seed + 823);
  const coalCutoff = isOutcrop ? 0.56 : 0.72;
  let oreKind: StoneEntity['oreKind'] = hOre > coalCutoff ? 'coal' : 'stone';
  if (isOutcrop && info.biome === 'red_canyon' && hOre > 0.84) {
    oreKind = 'copper';
  } else if (isOutcrop && info.biome === 'frost_pine' && hOre > 0.86) {
    oreKind = 'iron';
  } else if (isOutcrop && info.biome === 'autumn_maple' && hOre > 0.88) {
    oreKind = 'copper';
  } else if (oreKind === 'stone') {
    const nonMinRoll = seededHash2D(gx * 73 + 5, gy * 37 + 19, seed + 833);
    if ((info.biome === 'misty_fen' || isNearWaterTile(tx, ty, 3, seed, config)) && nonMinRoll > 0.72) {
      oreKind = 'clay';
    } else if (
      (info.biome === 'autumn_maple' || info.biome === 'frost_pine' || info.biome === 'mossy_ruins') &&
      nonMinRoll > 0.86
    ) {
      oreKind = 'amber';
    } else if (
      (info.biome === 'red_canyon' || info.biome === 'golden_terrace' || isOutcrop) &&
      nonMinRoll > 0.86
    ) {
      oreKind = 'fossil';
    }
  }

  const rVein = fbm2D(gx * 0.055, gy * 0.055, seed + 827, 2);
  const rRoll = seededHash2D(gx * 31 + 5, gy * 43 + 17, seed + 839);
  let rockKind: StoneRockKind | 'stone' = 'stone';
  if (dist < 14) {
    // Near camp uses tier-1 stone varieties so starter picks can harvest everything smoothly
    rockKind =
      rVein < 0.25
        ? 'limestone'
        : rVein < 0.48
          ? 'travertine'
          : rVein < 0.72
            ? 'granite'
            : rRoll > 0.65
              ? 'stone'
              : 'sandstone';
  } else if (info.biome === 'mossy_ruins' || info.biome === 'misty_fen') {
    rockKind = rVein < 0.28 ? 'slate' : rVein < 0.56 ? 'limestone' : rVein < 0.82 ? 'jadeite' : 'travertine';
  } else if (info.biome === 'twilight_garden') {
    rockKind = rVein < 0.34 ? 'marble' : rVein < 0.68 ? 'quartzite' : 'slate';
  } else if (info.biome === 'golden_terrace' || info.biome === 'autumn_maple') {
    rockKind = rVein < 0.34 ? 'sandstone' : rVein < 0.62 ? 'travertine' : rVein < 0.84 ? 'granite' : 'quartzite';
  } else if (info.biome === 'red_canyon') {
    rockKind = rVein < 0.42 ? 'sandstone' : rVein < 0.68 ? 'travertine' : rVein < 0.90 ? 'basalt' : 'obsidian';
  } else if (info.biome === 'frost_pine') {
    rockKind = rVein < 0.32 ? 'quartzite' : rVein < 0.60 ? 'slate' : rVein < 0.85 ? 'basalt' : 'marble';
  } else {
    rockKind =
      rVein < 0.26
        ? 'limestone'
        : rVein < 0.50
          ? 'granite'
          : rVein < 0.72
            ? 'travertine'
            : rVein < 0.88
              ? 'slate'
              : rRoll > 0.65
                ? 'stone'
                : 'marble';
  }

  const isMed = h > (isOutcrop ? 0.90 : 0.985);
  const stoneSize = isMed ? 'medium' : 'small';
  const baseOreHp = getStoneMaxHp(oreKind, stoneSize);
  const stoneHp =
    oreKind === 'stone'
      ? Math.max(baseOreHp, getRockBaseHp(rockKind) + (isMed ? 24 : 0))
      : baseOreHp;

  return {
    id: `stone:${tx},${ty}`,
    tx,
    ty,
    x: tx * TILE_SIZE + TILE_SIZE / 2,
    y: ty * TILE_SIZE + TILE_SIZE / 2,
    oreKind,
    rockKind,
    hp: stoneHp,
    maxHp: stoneHp,
    depleted: false,
    regrowTimer: 0,
    hitFlash: 0,
    size: stoneSize,
  };
}

export function generateTuftsForTile(
  tx: number,
  ty: number,
  seed = DEFAULT_WORLD_SEED,
  config: WorldGenConfig = DEFAULT_WORLD_GEN_CONFIG,
): GrassTuft[] {
  const info = getTileInfo(tx, ty, seed, config);
  if (info.terrain !== 'grass') return [];
  if (isClearingTile(tx, ty)) return [];
  if (info.siteReservation) return [];
  if (getMicroPoiReservationAt(tx, ty, seed, config)) return [];
  if (generateTreeForTile(tx, ty, seed, config) || generateStoneForTile(tx, ty, seed, config)) {
    return [];
  }

  // Clustered flora patches separated by clean open walkable meadow clearings
  const floraCluster = fbm2D(tx * 0.028, ty * 0.028, seed + 841, 3);
  const forestField = fbm2D(tx * 0.0125, ty * 0.0125, seed + 701, 3);
  const patchBias = fbm2D(tx * 0.044, ty * 0.044, seed + 849, 2);

  let emptyCutoff = 0.972; // Open meadow breathing space (~2.8% stray tufts)
  if (floraCluster >= 0.59) {
    emptyCutoff = info.biome === 'red_canyon' ? 0.82 : info.biome === 'frost_pine' ? 0.80 : 0.73;
  } else if (floraCluster >= 0.46) {
    emptyCutoff = info.biome === 'red_canyon' ? 0.93 : 0.89;
  }
  if (info.elevation > 0.66) {
    emptyCutoff = Math.max(emptyCutoff, 0.91);
  }
  const groundPatch = getSurfaceGroundPatchKind(tx, ty, seed, info);
  if (groundPatch !== 'meadow') {
    emptyCutoff = Math.max(emptyCutoff, groundPatch === 'gravel' ? 0.91 : 0.96);
  }

  const h = seededHash2D(tx * 19 + 1, ty * 37 + 5, seed + 853);
  if (h < emptyCutoff) return [];

  const s1 = seededHash2D(tx * 101 + 17, ty * 73 + 29, seed + 857);
  const s2 = seededHash2D(tx * 53 + 31, ty * 89 + 11, seed + 863);
  const wx = tx * TILE_SIZE + 2 + Math.floor(s1 * 5);
  const wy = ty * TILE_SIZE + 2 + Math.floor(s2 * 5);

  let kind: PlantKind = 'grass';
  const isShadyBiome =
    info.biome === 'mossy_ruins' ||
    info.biome === 'twilight_garden' ||
    info.biome === 'misty_fen';
  const isMeadowBiome =
    info.biome === 'dawn_meadow' ||
    info.biome === 'golden_terrace' ||
    info.biome === 'autumn_maple';

  // Biome-signature flora generation first for distinct visual identity
  if (info.biome === 'autumn_maple') {
    if (s2 < 0.14) {
      kind = s1 < 0.30 ? 'blue_mushroom' : 'mushroom';
    } else if (s2 < 0.24) {
      kind = 'berry_bush';
    } else if (s2 < 0.48) {
      kind = 'autumn_fern';
    } else if (s2 < 0.62) {
      kind = s1 < 0.45 ? 'dandelion' : s1 < 0.8 ? 'daisy' : 'sun_flower';
    } else if (s2 > 0.88) {
      kind = s1 < 0.45 ? 'fire_leaf' : 'bramble';
    } else if (s2 > 0.68) {
      kind = 'dense';
    }
  } else if (info.biome === 'frost_pine') {
    if (s2 < 0.16) {
      kind = s1 < 0.62 ? 'blue_mushroom' : 'moon_moss';
    } else if (s2 < 0.36) {
      kind = 'frost_bloom';
    } else if (s2 < 0.46) {
      kind = 'berry_bush';
    } else if (s2 < 0.56) {
      kind = s1 < 0.5 ? 'clover' : 'bramble';
    } else if (s2 > 0.72) {
      kind = 'dense';
    }
  } else if (info.biome === 'misty_fen') {
    if (s2 < 0.20) {
      kind = s1 < 0.48 ? 'glow_mushroom' : s1 < 0.82 ? 'blue_mushroom' : 'moon_moss';
    } else if (s2 < 0.46) {
      kind = 'bog_reed';
    } else if (s2 < 0.58) {
      kind = s1 < 0.5 ? 'mushroom' : 'bramble';
    } else if (s2 > 0.72) {
      kind = 'dense';
    }
  } else if (info.biome === 'red_canyon') {
    if (s2 < 0.26) {
      kind = 'cactus';
    } else if (s2 < 0.44) {
      kind = s1 < 0.58 ? 'fire_leaf' : 'sun_flower';
    } else if (s2 < 0.56) {
      kind = 'bramble';
    } else if (s2 < 0.68) {
      kind = s1 < 0.5 ? 'dandelion' : 'daisy';
    } else if (s2 > 0.82) {
      kind = 'dense';
    }
  } else if (patchBias > 0.65 && (isShadyBiome || forestField > 0.52)) {
    // Cluster plant species regionally while grounding every patch in lush ferns & meadow grass
    if (s2 < 0.17) {
      if (info.biome === 'twilight_garden') {
        kind = s1 < 0.45 ? 'glow_mushroom' : s1 < 0.78 ? 'moon_moss' : 'blue_mushroom';
      } else {
        kind = s1 < 0.35 ? 'blue_mushroom' : 'mushroom';
      }
    } else if (s2 < 0.28) {
      kind = 'berry_bush';
    } else if (s2 < 0.36) {
      kind = info.biome === 'golden_terrace' && s1 < 0.55 ? 'fire_leaf' : 'bramble';
    } else if (s2 < 0.68) {
      kind = 'dense';
    } else {
      kind = 'grass';
    }
  } else if (patchBias < 0.36 && (isMeadowBiome || info.biome === 'twilight_garden')) {
    if (info.biome === 'golden_terrace' && s1 > 0.80) {
      kind = s2 < 0.52 ? 'fire_leaf' : 'sun_flower';
    } else if (info.biome === 'dawn_meadow' && s1 > 0.84) {
      kind = 'sun_flower';
    } else if (info.biome === 'twilight_garden' && s1 > 0.80) {
      kind = 'moon_moss';
    } else {
      kind = s1 < 0.28 ? 'dandelion' : s1 < 0.56 ? 'daisy' : s1 < 0.78 ? 'clover' : 'grass';
    }
  } else if (s2 < (isShadyBiome ? 0.065 : 0.02)) {
    if (info.biome === 'twilight_garden') {
      kind = s1 < 0.45 ? 'glow_mushroom' : s1 < 0.75 ? 'moon_moss' : 'blue_mushroom';
    } else {
      kind = s1 < 0.36 ? 'blue_mushroom' : 'mushroom';
    }
  } else if (s2 < (forestField > 0.49 ? 0.14 : 0.06)) {
    kind = 'berry_bush';
  } else if (s2 < 0.28) {
    kind = 'clover';
  } else if (s2 < (isMeadowBiome ? 0.48 : 0.36)) {
    if (info.biome === 'golden_terrace' && s1 > 0.72) {
      kind = s1 > 0.86 ? 'fire_leaf' : 'sun_flower';
    } else if (info.biome === 'dawn_meadow' && s1 > 0.82) {
      kind = 'sun_flower';
    } else {
      kind = s1 < 0.5 ? 'dandelion' : 'daisy';
    }
  } else if (s2 > 0.90) {
    kind = info.biome === 'golden_terrace' ? 'fire_leaf' : 'bramble';
  } else if (s2 > 0.64) {
    kind = 'dense';
  }

  const hp = kind === 'bramble' || kind === 'dense' || kind === 'berry_bush' || kind === 'cactus' || kind === 'bog_reed' ? 18 : 10;
  return [
    {
      id: `${tx},${ty}:0`,
      tx,
      ty,
      x: wx,
      y: wy,
      kind,
      hp,
      maxHp: hp,
      isCut: false,
      regrowTimer: 0,
      bendX: 0,
      bendY: 0,
      bendVx: 0,
      bendVy: 0,
      phaseOffset: s1 * Math.PI * 2,
    },
  ];
}
