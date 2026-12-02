import {
  computeTotalGearBonuses,
  getMaterialFloorMeta,
  getMaterialStructureMeta,
  getStructureFootprint,
  getTreeSizeVisualScale,
  isFenceStructureKind,
  isGateStructureKind,
  isPillarStructureKind,
  isTorchStructureKind,
  isWallStructureKind,
  ITEM_DEFINITIONS,
  resolveEquipmentVisuals,
  STONE_ROCK_BY_ID,
  type MaterialPalette,
  type MaterialStructureMeta,
} from './items';
import { drawWorldDropSprite } from './dropSprites';
import { generateMineRockForTile, getMineStratumRockKind, getMineTileAt } from './mine';
import { getPrimordialStoneLore } from './primordialStones';
import type { GameSimulation } from './simulation';
import {
  BUILD_RANGE_PX,
  DROP_LIFETIME_SECONDS,
  getActionTargetPreview,
  getCarryItemStock,
  getInteractTargetPreview,
  getLightBuffBonus,
  getSwingPhaseRatios,
  isValidPlacementAtTile,
} from './simulation';
import {
  drawCharacterModel,
  resolvePlayerVisualParts,
  type ResolvedPlayerVisualParts,
} from './characterSprite';
export { resolvePlayerVisualParts, type ResolvedPlayerVisualParts };
import type { CharacterAppearance } from './profiles';
import type {
  AnimalEntity,
  BiomeId,
  BiomePalette,
  BoatEntity,
  FarmPlot,
  FloorKind,
  GrassTuft,
  ItemId,
  MicroCritter,
  MineSoftRock,
  MonsterEntity,
  NpcEntity,
  OreKind,
  PetEntity,
  PlacedStructure,
  StoneEntity,
  TileTerrain,
  TreeEntity,
  VillageRoof,
  WheelbarrowEntity,
  WorldSite,
} from './types';
import { PET_SPECS } from './pets';
import {
  BIOME_PALETTES,
  TILE_SIZE,
  WORLD_HEIGHT,
  WORLD_WIDTH,
  getBiomeAt,
  getStructureAtTileFromMap,
  getSurfaceGroundPatchKind,
  getTileInfo,
  getWorldSitesInBounds,
  hash2D,
  tileKey,
} from './world';
import {
  forEachTileMapInRange,
  packChunkKey,
  tileMapGet,
  tileMapHas,
  tileMapSet,
} from './spatialMap';

export const RENDER_SCALE = 2;
let activeRenderScale = RENDER_SCALE;

function snap(v: number): number {
  return Math.round(v * activeRenderScale) / activeRenderScale;
}

export function setRendererActiveScale(scale: number): void {
  activeRenderScale = Math.max(1, Math.round(scale));
}

export function snapRenderCoord(v: number, renderScale: number): number {
  return Math.round(v * renderScale) / renderScale;
}

export function computeRenderCamera(
  sim: GameSimulation,
  renderScale: number,
): { rawCamX: number; rawCamY: number; camX: number; camY: number } {
  let shakeX = 0;
  let shakeY = 0;
  if (sim.screenShakeTimer > 0 && sim.screenShakeDuration > 0) {
    const frac = sim.screenShakeTimer / sim.screenShakeDuration;
    const mag = sim.screenShakeIntensity * frac;
    shakeX = Math.sin(sim.time * 74) * mag;
    shakeY = Math.cos(sim.time * 91) * mag * 0.85;
  }
  const rawCamX = sim.cameraX + shakeX;
  const rawCamY = sim.cameraY + shakeY;
  return {
    rawCamX,
    rawCamY,
    camX: snapRenderCoord(rawCamX, renderScale),
    camY: snapRenderCoord(rawCamY, renderScale),
  };
}

interface SentinelBossSprites {
  torso: HTMLCanvasElement;
  torsoFlash: HTMLCanvasElement;
  head: HTMLCanvasElement;
  headFlash: HTMLCanvasElement;
  coreP1: HTMLCanvasElement;
  coreP2: HTMLCanvasElement;
  gauntlet: HTMLCanvasElement;
  gauntletFlash: HTMLCanvasElement;
}

let cachedSentinelSprites: SentinelBossSprites | null = null;

function createOffscreenSprite(
  w: number,
  h: number,
  draw: (ctx: CanvasRenderingContext2D) => void,
): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d');
  if (g) {
    g.imageSmoothingEnabled = false;
    draw(g);
  }
  return c;
}

function getSentinelBossSprites(): SentinelBossSprites | null {
  if (cachedSentinelSprites) return cachedSentinelSprites;
  if (typeof document === 'undefined') return null;

  const drawTorso = (g: CanvasRenderingContext2D, flash: boolean) => {
    g.fillStyle = '#181c24';
    g.fillRect(1, 1, 20, 20);
    g.fillRect(0, 3, 22, 14);
    g.fillStyle = flash ? '#ffffff' : '#4a5566';
    g.fillRect(2, 2, 18, 18);
    g.fillStyle = flash ? '#ffffff' : '#6c7b91';
    g.fillRect(3, 3, 16, 12);
    // Golden ancient shoulder trim & carved chest plate
    g.fillStyle = flash ? '#fff6c7' : '#d9a441';
    g.fillRect(2, 2, 5, 3);
    g.fillRect(15, 2, 5, 3);
    g.fillRect(6, 15, 10, 2);
    // Dark recessed core socket
    g.fillStyle = '#141c24';
    g.fillRect(6, 6, 10, 8);
  };

  const drawHead = (g: CanvasRenderingContext2D, flash: boolean) => {
    g.fillStyle = '#181c24';
    g.fillRect(2, 2, 12, 9);
    g.fillRect(0, 0, 4, 5);
    g.fillRect(12, 0, 4, 5);
    g.fillStyle = flash ? '#fff6c7' : '#d9a441';
    g.fillRect(1, 1, 2, 4);
    g.fillRect(13, 1, 2, 4);
    g.fillRect(5, 2, 6, 2);
    g.fillStyle = flash ? '#ffffff' : '#6c7b91';
    g.fillRect(3, 4, 10, 6);
    g.fillStyle = '#141c24';
    g.fillRect(4, 6, 8, 2);
    g.fillStyle = flash ? '#ffffff' : '#8bf5ff';
    g.fillRect(5, 6, 6, 2);
  };

  const drawCore = (g: CanvasRenderingContext2D, phase2: boolean) => {
    g.fillStyle = phase2 ? '#c46a18' : '#1f8fa8';
    g.fillRect(0, 1, 8, 6);
    g.fillRect(1, 0, 6, 8);
    g.fillStyle = phase2 ? '#ffd966' : '#7af5ff';
    g.fillRect(1, 1, 6, 6);
    g.fillStyle = '#ffffff';
    g.fillRect(2, 2, 3, 3);
  };

  const drawGauntlet = (g: CanvasRenderingContext2D, flash: boolean) => {
    g.fillStyle = '#181c24';
    g.fillRect(1, 0, 8, 12);
    g.fillStyle = flash ? '#ffffff' : '#536073';
    g.fillRect(2, 1, 6, 10);
    g.fillStyle = flash ? '#fff6c7' : '#d9a441';
    g.fillRect(2, 1, 6, 2);
    g.fillStyle = flash ? '#ffffff' : '#8bf5ff';
    g.fillRect(4, 5, 2, 3);
    g.fillStyle = flash ? '#ffffff' : '#8899ad';
    g.fillRect(2, 9, 2, 2);
    g.fillRect(6, 9, 2, 2);
  };

  cachedSentinelSprites = {
    torso: createOffscreenSprite(22, 22, (g) => drawTorso(g, false)),
    torsoFlash: createOffscreenSprite(22, 22, (g) => drawTorso(g, true)),
    head: createOffscreenSprite(16, 12, (g) => drawHead(g, false)),
    headFlash: createOffscreenSprite(16, 12, (g) => drawHead(g, true)),
    coreP1: createOffscreenSprite(8, 8, (g) => drawCore(g, false)),
    coreP2: createOffscreenSprite(8, 8, (g) => drawCore(g, true)),
    gauntlet: createOffscreenSprite(10, 12, (g) => drawGauntlet(g, false)),
    gauntletFlash: createOffscreenSprite(10, 12, (g) => drawGauntlet(g, true)),
  };
  return cachedSentinelSprites;
}

const DrawKind = {
  MinePortal: 0,
  FarmCrop: 1,
  Tuft: 2,
  TreeTrunk: 3,
  SoftRock: 4,
  Stone: 5,
  Structure: 6,
  Monster: 7,
  Animal: 8,
  Critter: 9,
  Wheelbarrow: 10,
  VillageFacade: 11,
  Player: 12,
  Npc: 13,
  Pet: 14,
  Boat: 15,
} as const;
type DrawKind = (typeof DrawKind)[keyof typeof DrawKind];

interface PooledDrawEntry {
  kind: DrawKind;
  sortY: number;
  arg1: unknown;
  arg2: unknown;
}

const drawPool: PooledDrawEntry[] = [];
const visibleTreesScratch: TreeEntity[] = [];
const visibleGlowMushroomsScratch: GrassTuft[] = [];
const visibleCrystalsScratch: StoneEntity[] = [];
const softCrystalScratch: StoneEntity[] = Array.from({ length: 14 }, () => ({
  id: '',
  tx: 0,
  ty: 0,
  x: 0,
  y: 0,
  oreKind: 'crystal',
  hp: 1,
  maxHp: 1,
  depleted: false,
  regrowTimer: 0,
  hitFlash: 0,
  size: 'small',
}));
const visibleLightsScratch: PlacedStructure[] = [];
const visibleRoofsScratch: VillageRoof[] = [];

function sortDrawPool(left: number, right: number): void {
  if (right - left <= 20) {
    for (let i = left + 1; i <= right; i++) {
      const cur = drawPool[i];
      const curY = cur.sortY;
      let j = i - 1;
      while (j >= left && drawPool[j].sortY > curY) {
        drawPool[j + 1] = drawPool[j];
        j--;
      }
      drawPool[j + 1] = cur;
    }
    return;
  }
  const mid = (left + right) >> 1;
  const pivot = drawPool[mid].sortY;
  let i = left;
  let j = right;
  while (i <= j) {
    while (drawPool[i].sortY < pivot) i++;
    while (drawPool[j].sortY > pivot) j--;
    if (i <= j) {
      const tmp = drawPool[i];
      drawPool[i] = drawPool[j];
      drawPool[j] = tmp;
      i++;
      j--;
    }
  }
  if (left < j) sortDrawPool(left, j);
  if (i < right) sortDrawPool(i, right);
}

let nightMaskCanvas: HTMLCanvasElement | null = null;
let nightMaskCtx: CanvasRenderingContext2D | null = null;

// 4x4 Bayer ordered dithering thresholds (0..15) for crisp pixel-art light bands
const BAYER_4X4 = [
  0, 8, 2, 10,
  12, 4, 14, 6,
  3, 11, 1, 9,
  15, 7, 13, 5,
];

const LIGHT_CUTOUT_CACHE_LIMIT = 48;
const LIGHT_GLOW_CACHE_LIMIT = 96;
const lightCutoutCache = new Map<number, HTMLCanvasElement>();
const lightGlowCache = new Map<string, HTMLCanvasElement>();

export function quantizeCutoutRadius(radius: number): number {
  return Math.max(12, Math.round(radius / 4) * 4);
}

export function quantizeGlowRadius(radius: number): number {
  return Math.max(12, Math.round(radius / 4) * 4);
}

export function getLightCutoutStamp(radius: number): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  const r = quantizeCutoutRadius(radius);
  const cached = lightCutoutCache.get(r);
  if (cached) return cached;

  const size = r * 2;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const cctx = canvas.getContext('2d');
  if (!cctx) return null;

  const img = cctx.createImageData(size, size);
  const data = img.data;
  const rSq = r * r;
  const invR = 1 / r;

  // 4 stepped pixel-art light bands with ordered Bayer dither transitions
  const BAND_CORE = 248;
  const BAND_INNER = 192;
  const BAND_MID = 112;
  const BAND_OUTER = 44;

  for (let py = 0; py < size; py++) {
    const dy = py + 0.5 - r;
    const dySq = dy * dy;
    const rowShift = (py & 3) * 4;
    for (let px = 0; px < size; px++) {
      const dx = px + 0.5 - r;
      const distSq = dx * dx + dySq;
      if (distSq > rSq) continue;

      const idx = (py * size + px) * 4;
      const uNormSq = distSq * invR * invR;
      if (uNormSq <= 0.1296) {
        data[idx + 3] = BAND_CORE;
        continue;
      }

      const u = Math.sqrt(distSq) * invR;
      const bayer = (BAYER_4X4[rowShift + (px & 3)] + 0.5) * 0.0625;
      let alpha = 0;
      if (u <= 0.48) {
        const t = (u - 0.36) / 0.12;
        alpha = t < bayer ? BAND_CORE : BAND_INNER;
      } else if (u <= 0.64) {
        alpha = BAND_INNER;
      } else if (u <= 0.76) {
        const t = (u - 0.64) / 0.12;
        alpha = t < bayer ? BAND_INNER : BAND_MID;
      } else if (u <= 0.86) {
        alpha = BAND_MID;
      } else if (u <= 0.95) {
        const t = (u - 0.86) / 0.09;
        alpha = t < bayer ? BAND_MID : BAND_OUTER;
      } else {
        const t = (u - 0.95) / 0.05;
        alpha = t < bayer ? BAND_OUTER : 0;
      }

      if (alpha > 0) {
        data[idx + 3] = alpha;
      }
    }
  }

  cctx.putImageData(img, 0, 0);
  if (lightCutoutCache.size >= LIGHT_CUTOUT_CACHE_LIMIT) {
    const firstKey = lightCutoutCache.keys().next().value;
    if (firstKey !== undefined) lightCutoutCache.delete(firstKey);
  }
  lightCutoutCache.set(r, canvas);
  return canvas;
}

export function getLightGlowStamp(radius: number, rgb: string): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  const r = quantizeGlowRadius(radius);
  const key = `${rgb}|${r}`;
  const cached = lightGlowCache.get(key);
  if (cached) return cached;

  const parts = rgb.split(',');
  const red = Math.max(0, Math.min(255, Number(parts[0]?.trim() ?? 255) || 255));
  const green = Math.max(0, Math.min(255, Number(parts[1]?.trim() ?? 192) || 192));
  const blue = Math.max(0, Math.min(255, Number(parts[2]?.trim() ?? 82) || 82));

  const size = r * 2;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const cctx = canvas.getContext('2d');
  if (!cctx) return null;

  const img = cctx.createImageData(size, size);
  const data = img.data;
  const rSq = r * r;
  const invR = 1 / r;

  const GLOW_CORE = 255;
  const GLOW_MID = 135;
  const GLOW_OUTER = 55;

  for (let py = 0; py < size; py++) {
    const dy = py + 0.5 - r;
    const dySq = dy * dy;
    const rowShift = (py & 3) * 4;
    for (let px = 0; px < size; px++) {
      const dx = px + 0.5 - r;
      const distSq = dx * dx + dySq;
      if (distSq > rSq) continue;

      const u = Math.sqrt(distSq) * invR;
      const bayer = (BAYER_4X4[rowShift + (px & 3)] + 0.5) * 0.0625;
      let alpha = 0;
      if (u <= 0.32) {
        alpha = GLOW_CORE;
      } else if (u <= 0.44) {
        const t = (u - 0.32) / 0.12;
        alpha = t < bayer ? GLOW_CORE : GLOW_MID;
      } else if (u <= 0.64) {
        alpha = GLOW_MID;
      } else if (u <= 0.78) {
        const t = (u - 0.64) / 0.14;
        alpha = t < bayer ? GLOW_MID : GLOW_OUTER;
      } else if (u <= 0.90) {
        alpha = GLOW_OUTER;
      } else {
        const t = (u - 0.90) / 0.10;
        alpha = t < bayer ? GLOW_OUTER : 0;
      }

      if (alpha > 0) {
        const idx = (py * size + px) * 4;
        data[idx] = red;
        data[idx + 1] = green;
        data[idx + 2] = blue;
        data[idx + 3] = alpha;
      }
    }
  }

  cctx.putImageData(img, 0, 0);
  if (lightGlowCache.size >= LIGHT_GLOW_CACHE_LIMIT) {
    const firstKey = lightGlowCache.keys().next().value;
    if (firstKey !== undefined) lightGlowCache.delete(firstKey);
  }
  lightGlowCache.set(key, canvas);
  return canvas;
}

function getNightMask(): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D } | null {
  if (typeof document === 'undefined') return null;
  if (!nightMaskCanvas) {
    nightMaskCanvas = document.createElement('canvas');
    nightMaskCanvas.width = WORLD_WIDTH;
    nightMaskCanvas.height = WORLD_HEIGHT;
    nightMaskCtx = nightMaskCanvas.getContext('2d');
    if (nightMaskCtx) {
      nightMaskCtx.imageSmoothingEnabled = false;
    }
  }
  if (!nightMaskCtx) return null;
  return { canvas: nightMaskCanvas, ctx: nightMaskCtx };
}

export function getSkyTintOverlay(dayProgress: number): { color: string; alpha: number; nightGlow: number } {
  const p = ((dayProgress % 1) + 1) % 1;
  if (p < 0.08) {
    const t = 1 - p / 0.08;
    return { color: '#ffbe73', alpha: t * 0.15, nightGlow: t * 0.28 };
  }
  if (p < 0.65) {
    return { color: '#ffffff', alpha: 0, nightGlow: 0 };
  }
  if (p < 0.78) {
    const t = (p - 0.65) / 0.13;
    return {
      color: t < 0.42 ? '#9e4c44' : '#080d1e',
      alpha: 0.14 + t * 0.79,
      nightGlow: 0.25 + t * 0.65,
    };
  }
  const nightCurve = Math.sin(((p - 0.78) / 0.22) * Math.PI);
  return {
    color: '#03050e',
    alpha: 0.93 + nightCurve * 0.05,
    nightGlow: 0.88 + nightCurve * 0.12,
  };
}

export const TERRAIN_CHUNK_TILES = 16;
export const TERRAIN_CHUNK_PX = TERRAIN_CHUNK_TILES * TILE_SIZE; // 128x128 px offscreen chunks for low-stutter streaming
export const TERRAIN_CHUNK_LIMIT = 96;
let terrainCacheMetaKey = '';
const terrainChunkCache = new Map<number, HTMLCanvasElement>();
export interface MineExposedRockEntry {
  tx: number;
  ty: number;
  key: string;
  openMask: number;
}
export interface MineChunkMeta {
  waterTiles: Array<{ tx: number; ty: number }>;
  exposedRocks: MineExposedRockEntry[];
}
export interface SurfaceWaterTileEntry {
  tx: number;
  ty: number;
  waterHighlight: string;
  isShoreEdge: boolean;
  reedWest: boolean;
  shoreHash: number;
}
export interface SurfaceChunkMeta {
  waterTiles: SurfaceWaterTileEntry[];
}
const mineChunkMetaCache = new Map<number, MineChunkMeta>();
const surfaceChunkMetaCache = new Map<number, SurfaceChunkMeta>();
let prevRenderCamX = 0;
let prevRenderCamY = 0;

export function getTerrainMetaKey(sim: GameSimulation): string {
  return `${sim.worldSeed}:${sim.activeZone}:${sim.activeMineId ?? ''}:${sim.mineFloor}:${sim.terrainCacheVersion}`;
}

export function syncTerrainChunkCaches(
  sim: GameSimulation,
  onMetaReset?: () => void,
  onChunkInvalidated?: (chunkKey: number) => void,
): void {
  const metaKey = getTerrainMetaKey(sim);
  if (metaKey !== terrainCacheMetaKey) {
    terrainChunkCache.clear();
    mineChunkMetaCache.clear();
    surfaceChunkMetaCache.clear();
    sim.dirtyTerrainTiles.length = 0;
    terrainCacheMetaKey = metaKey;
    onMetaReset?.();
  } else if (sim.dirtyTerrainTiles.length > 0) {
    while (sim.dirtyTerrainTiles.length > 0) {
      const dirty = sim.dirtyTerrainTiles.pop()!;
      const dcx = dirty.tx >> 4;
      const dcy = dirty.ty >> 4;
      const dKey = packChunkKey(dcx, dcy);
      terrainChunkCache.delete(dKey);
      mineChunkMetaCache.delete(dKey);
      onChunkInvalidated?.(dKey);
    }
  }
}

const DEFAULT_ROCK_PALETTE = { dark: '#58616b', mid: '#8b96a1', light: '#b4c0cc' };
const BIOME_ROCK_PALETTES: Partial<Record<BiomeId, { dark: string; mid: string; light: string }>> = {
  golden_terrace: { dark: '#785e46', mid: '#ad8c68', light: '#d4b892' },
  twilight_garden: { dark: '#4b4e69', mid: '#7b80a3', light: '#aab0d6' },
  mossy_ruins: { dark: '#47575a', mid: '#6e8285', light: '#9bb0b0' },
  autumn_maple: { dark: '#664a3e', mid: '#946f5c', light: '#bf9982' },
  frost_pine: { dark: '#495e70', mid: '#728ea3', light: '#b6d3e6' },
  misty_fen: { dark: '#364a47', mid: '#56736d', light: '#83a39b' },
  red_canyon: { dark: '#7a3d29', mid: '#b36240', light: '#db9366' },
};

const MINE_STRATUM_FLOOR_COLORS: Record<string, [string, string]> = {
  limestone: ['#29282b', '#242326'],
  travertine: ['#29282b', '#242326'],
  sandstone: ['#2e2421', '#291f1d'],
  granite: ['#27252d', '#222028'],
  jadeite: ['#1a2926', '#162421'],
  marble: ['#292d38', '#242833'],
  quartzite: ['#292d38', '#242833'],
  basalt: ['#1a1c26', '#161821'],
  obsidian: ['#1a1c26', '#161821'],
};
const DEFAULT_MINE_FLOOR_COLORS: [string, string] = ['#212633', '#1d212d'];

interface TreeTrunkSpec {
  stump: string;
  trunk: string;
  baseTw: number;
  baseTh: number;
  shadowHalfBase: number;
}
const DEFAULT_TREE_TRUNK_SPEC: TreeTrunkSpec = {
  stump: '#5e391f',
  trunk: '#664024',
  baseTw: 6,
  baseTh: 13,
  shadowHalfBase: 10,
};
const TREE_TRUNK_SPECS: Partial<Record<TreeEntity['species'], TreeTrunkSpec>> = {
  birch: { stump: '#b8b2a6', trunk: '#d4cfc3', baseTw: 6, baseTh: 13, shadowHalfBase: 10 },
  pine: { stump: '#452817', trunk: '#4d2b18', baseTw: 6, baseTh: 13, shadowHalfBase: 10 },
  frost_pine: { stump: '#452817', trunk: '#4d2b18', baseTw: 6, baseTh: 13, shadowHalfBase: 10 },
  redwood: { stump: '#59261b', trunk: '#6b2f21', baseTw: 8, baseTh: 16, shadowHalfBase: 10 },
  blossom: { stump: '#4a3047', trunk: '#52344f', baseTw: 6, baseTh: 13, shadowHalfBase: 10 },
  willow: { stump: '#4a4046', trunk: '#594d54', baseTw: 7, baseTh: 13, shadowHalfBase: 10 },
  palm: { stump: '#593b21', trunk: '#7d5432', baseTw: 5, baseTh: 16, shadowHalfBase: 9 },
  maple: { stump: '#52301b', trunk: '#5e3920', baseTw: 6, baseTh: 13, shadowHalfBase: 10 },
  acacia: { stump: '#5e391f', trunk: '#7a5330', baseTw: 6, baseTh: 14, shadowHalfBase: 13 },
  cypress: { stump: '#5e391f', trunk: '#6e4a28', baseTw: 5, baseTh: 13, shadowHalfBase: 7 },
};

const DEFAULT_WILLOW_CANOPY = { dark: '#265c53', mid: '#3d8a7a', light: '#73bfa6', tip: '#9ee3be' };
const WILLOW_CANOPY_BY_BIOME: Partial<Record<BiomeId, typeof DEFAULT_WILLOW_CANOPY>> = {
  twilight_garden: { dark: '#3a4b73', mid: '#5c78a8', light: '#99bfeb', tip: '#d4b8ff' },
  misty_fen: { dark: '#1c4a46', mid: '#2e7369', light: '#59ab96', tip: '#8be0bf' },
  autumn_maple: { dark: '#6e491c', mid: '#b57b2a', light: '#e3b04b', tip: '#ffe07d' },
};

const DEFAULT_BIRCH_CANOPY = { dark: '#49873d', mid: '#70b84b', light: '#a6de64' };
const BIRCH_CANOPY_BY_BIOME: Partial<Record<BiomeId, typeof DEFAULT_BIRCH_CANOPY>> = {
  twilight_garden: { dark: '#337069', mid: '#4f9e8e', light: '#82ccb8' },
  golden_terrace: { dark: '#5c7d32', mid: '#89a840', light: '#b8cf5b' },
  autumn_maple: { dark: '#945c1b', mid: '#d98f2b', light: '#f7c84d' },
  frost_pine: { dark: '#3e6d73', mid: '#6aa8ad', light: '#b3e3e6' },
};

const DEFAULT_BROADLEAF_CANOPY = { dark: '#2f6e33', mid: '#4a9942', light: '#78cc58' };
const BROADLEAF_CANOPY_BY_BIOME: Partial<Record<BiomeId, typeof DEFAULT_BROADLEAF_CANOPY>> = {
  twilight_garden: { dark: '#285e5e', mid: '#3e877e', light: '#65b3a3' },
  golden_terrace: { dark: '#4b6e2a', mid: '#73993a', light: '#a3bf52' },
  mossy_ruins: { dark: '#225937', mid: '#367d4c', light: '#58a869' },
  autumn_maple: { dark: '#8a481e', mid: '#c97128', light: '#eb9f42' },
  frost_pine: { dark: '#29595e', mid: '#478b8f', light: '#8bd1d4' },
  misty_fen: { dark: '#1f4f42', mid: '#347d64', light: '#5cab8b' },
};

export const ELDER_GOLEM_VARIANT_GLOW: Record<string, { glowRgb: string; coreColor: string }> = {
  moss: { glowRgb: '92, 235, 156', coreColor: 'rgba(82, 224, 138, 0.72)' },
  twilight: { glowRgb: '201, 107, 255', coreColor: 'rgba(209, 107, 255, 0.75)' },
  golden: { glowRgb: '255, 196, 72', coreColor: 'rgba(255, 204, 72, 0.75)' },
  autumn: { glowRgb: '255, 132, 56', coreColor: 'rgba(255, 132, 56, 0.75)' },
  frost: { glowRgb: '107, 232, 255', coreColor: 'rgba(107, 232, 255, 0.78)' },
  fen: { glowRgb: '87, 232, 168', coreColor: 'rgba(87, 232, 168, 0.75)' },
  canyon: { glowRgb: '255, 110, 66', coreColor: 'rgba(255, 110, 66, 0.78)' },
};
export const DEFAULT_ELDER_GOLEM_GLOW = { glowRgb: '255, 138, 64', coreColor: 'rgba(255, 168, 72, 0.65)' };

export const GEM_ORE_VISUALS: Record<
  'crystal' | 'ruby' | 'sapphire' | 'emerald' | 'amethyst',
  { dark: string; main: string; light: string; glowRgb: string }
> = {
  crystal: { dark: '#1b88a3', main: '#24b8d6', light: '#b8fbff', glowRgb: '85, 240, 255' },
  ruby: { dark: '#9e1c36', main: '#e63956', light: '#ffb8c4', glowRgb: '255, 92, 118' },
  sapphire: { dark: '#1d4c9c', main: '#3d82eb', light: '#bae0ff', glowRgb: '96, 178, 255' },
  emerald: { dark: '#1a7a42', main: '#38c96b', light: '#b8ffd0', glowRgb: '88, 238, 132' },
  amethyst: { dark: '#672899', main: '#a657e6', light: '#ebc7ff', glowRgb: '198, 126, 255' },
};

export function isGemOre(ore: OreKind): ore is keyof typeof GEM_ORE_VISUALS {
  return (
    ore === 'crystal' ||
    ore === 'ruby' ||
    ore === 'sapphire' ||
    ore === 'emerald' ||
    ore === 'amethyst'
  );
}

const METAL_ORE_VISUALS: Partial<Record<OreKind, { main: string; light: string }>> = {
  copper: { main: '#c4642d', light: '#ffa96b' },
  iron: { main: '#87a3c2', light: '#e0eeff' },
  silver: { main: '#b8cde0', light: '#ffffff' },
  gold: { main: '#d99e26', light: '#fff08a' },
};

function drawPalettedFloorTile(
  ctx: CanvasRenderingContext2D,
  pal: MaterialPalette,
  tx: number,
  ty: number,
  sx: number,
  sy: number,
  floorVariant: 'plank' | 'stone' | 'tile' = 'plank',
): void {
  if (floorVariant === 'stone') {
    ctx.fillStyle = pal.dark;
    ctx.fillRect(sx, sy, TILE_SIZE, TILE_SIZE);
    ctx.fillStyle = pal.mid;
    const alt = ((tx + ty) & 1) === 0;
    if (alt) {
      ctx.fillRect(sx, sy, 4, 3);
      ctx.fillRect(sx + 5, sy, 3, 3);
      ctx.fillRect(sx, sy + 4, 3, 3);
      ctx.fillRect(sx + 4, sy + 4, 4, 3);
    } else {
      ctx.fillRect(sx, sy, 3, 3);
      ctx.fillRect(sx + 4, sy, 4, 3);
      ctx.fillRect(sx, sy + 4, 4, 3);
      ctx.fillRect(sx + 5, sy + 4, 3, 3);
    }
    ctx.fillStyle = pal.light;
    ctx.fillRect(sx, sy, 2, 1);
    ctx.fillRect(sx + 4, sy + 4, 2, 1);
    if (((tx * 5 + ty * 3) & 3) === 0) {
      ctx.fillStyle = pal.accent;
      ctx.fillRect(sx + 5, sy + 1, 1, 1);
    }
    return;
  }

  if (floorVariant === 'tile') {
    ctx.fillStyle = pal.dark;
    ctx.fillRect(sx, sy, TILE_SIZE, TILE_SIZE);
    ctx.fillStyle = pal.mid;
    ctx.fillRect(sx + 1, sy + 1, TILE_SIZE - 2, TILE_SIZE - 2);
    ctx.fillStyle = pal.light;
    ctx.fillRect(sx + 1, sy + 1, TILE_SIZE - 3, 2);
    ctx.fillStyle = pal.bark;
    ctx.fillRect(sx + 3, sy + 3, 2, 2);
    ctx.fillStyle = pal.accent;
    if (((tx + ty) & 1) === 0) {
      ctx.fillRect(sx + 3, sy + 3, 2, 2);
    } else {
      ctx.fillRect(sx + 1, sy + 1, 1, 1);
      ctx.fillRect(sx + TILE_SIZE - 2, sy + TILE_SIZE - 2, 1, 1);
    }
    return;
  }

  ctx.fillStyle = pal.mid;
  ctx.fillRect(sx, sy, TILE_SIZE, TILE_SIZE);
  ctx.fillStyle = pal.light;
  ctx.fillRect(sx, sy, TILE_SIZE, 1);
  ctx.fillRect(sx, sy + 4, TILE_SIZE, 1);
  ctx.fillStyle = pal.dark;
  ctx.fillRect(sx, sy + 3, TILE_SIZE, 1);
  ctx.fillRect(sx, sy + 7, TILE_SIZE, 1);
  ctx.fillStyle = pal.bark;
  const seamA = ((tx + ty) & 1) === 0 ? 3 : 6;
  const seamB = ((tx + ty) & 1) === 0 ? 7 : 2;
  ctx.fillRect(sx + seamA, sy, 1, 4);
  ctx.fillRect(sx + seamB, sy + 4, 1, 4);
  if (((tx * 3 + ty) & 3) === 0) {
    ctx.fillStyle = pal.accent;
    ctx.fillRect(sx + 1, sy + 1, 1, 1);
  }
}

function drawPlacedFloorTile(
  ctx: CanvasRenderingContext2D,
  kind: FloorKind,
  tx: number,
  ty: number,
  sx: number,
  sy: number,
): void {
  const matFloor = getMaterialFloorMeta(kind);
  if (matFloor) {
    drawPalettedFloorTile(ctx, matFloor.palette, tx, ty, sx, sy, matFloor.floorVariant ?? 'plank');
    return;
  }
  if (kind === 'wood_floor') {
    ctx.fillStyle = '#a86e44';
    ctx.fillRect(sx, sy, TILE_SIZE, TILE_SIZE);
    ctx.fillStyle = '#8f5932';
    ctx.fillRect(sx, sy + 3, TILE_SIZE, 1);
    ctx.fillRect(sx, sy + 7, TILE_SIZE, 1);
    ctx.fillStyle = '#633c22';
    ctx.fillRect(sx + (((tx + ty) & 1) === 0 ? 3 : 7), sy, 1, 4);
    ctx.fillRect(sx + (((tx + ty) & 1) === 0 ? 7 : 3), sy + 4, 1, 4);
  } else if (kind === 'temple_floor') {
    ctx.fillStyle = '#8c7a52';
    ctx.fillRect(sx, sy, TILE_SIZE, TILE_SIZE);
    ctx.fillStyle = '#d6cba8';
    ctx.fillRect(sx + 1, sy + 1, TILE_SIZE - 2, TILE_SIZE - 2);
    ctx.fillStyle = '#ebe2c7';
    ctx.fillRect(sx + 2, sy + 2, TILE_SIZE - 4, TILE_SIZE - 4);
    ctx.fillStyle = '#cfa23a';
    ctx.fillRect(sx + 1, sy + 1, 1, 1);
    ctx.fillRect(sx + TILE_SIZE - 2, sy + 1, 1, 1);
    if (((tx + ty) & 1) === 0) {
      ctx.fillRect(sx + 3, sy + 3, 2, 2);
    } else {
      ctx.fillStyle = '#b8ad8d';
      ctx.fillRect(sx + 3, sy + 3, 2, 2);
    }
  } else if (kind === 'mossy_floor') {
    ctx.fillStyle = '#475049';
    ctx.fillRect(sx, sy, TILE_SIZE, TILE_SIZE);
    ctx.fillStyle = '#6f7a72';
    ctx.fillRect(sx, sy, 3, 3);
    ctx.fillRect(sx + 4, sy, 3, 3);
    ctx.fillRect(sx, sy + 4, 3, 3);
    ctx.fillRect(sx + 4, sy + 4, 3, 3);
    ctx.fillStyle = '#4ea34e';
    ctx.fillRect(sx + 1, sy + 2, 2, 2);
    ctx.fillRect(sx + 5, sy + 1, 2, 2);
    ctx.fillStyle = '#65bd5e';
    ctx.fillRect(sx + 2, sy + 5, 2, 1);
  } else if (kind === 'silver_floor') {
    ctx.fillStyle = '#6a7d91';
    ctx.fillRect(sx, sy, TILE_SIZE, TILE_SIZE);
    ctx.fillStyle = '#c4d6e8';
    ctx.fillRect(sx + 1, sy + 1, TILE_SIZE - 2, TILE_SIZE - 2);
    ctx.fillStyle = '#eef5fc';
    ctx.fillRect(sx + 1, sy + 1, TILE_SIZE - 3, 2);
    ctx.fillStyle = '#8fa4b8';
    ctx.fillRect(sx + 3, sy + 3, 2, 2);
    ctx.fillStyle = '#6a7d91';
    ctx.fillRect(sx + 1, sy + 1, 1, 1);
    ctx.fillRect(sx + TILE_SIZE - 2, sy + TILE_SIZE - 2, 1, 1);
  } else if (kind === 'gold_floor') {
    ctx.fillStyle = '#8a5d17';
    ctx.fillRect(sx, sy, TILE_SIZE, TILE_SIZE);
    ctx.fillStyle = '#f2c144';
    ctx.fillRect(sx + 1, sy + 1, TILE_SIZE - 2, TILE_SIZE - 2);
    ctx.fillStyle = '#ffe98f';
    ctx.fillRect(sx + 1, sy + 1, TILE_SIZE - 3, 2);
    ctx.fillStyle = '#c7881f';
    ctx.fillRect(sx + 3, sy + 3, 2, 2);
    ctx.fillStyle = '#d9384a';
    ctx.fillRect(sx + TILE_SIZE - 2, sy + 1, 1, 1);
    ctx.fillRect(sx + 1, sy + TILE_SIZE - 2, 1, 1);
  } else if (kind === 'brick_floor') {
    ctx.fillStyle = '#5c2b22';
    ctx.fillRect(sx, sy, TILE_SIZE, TILE_SIZE);
    ctx.fillStyle = '#b5563d';
    ctx.fillRect(sx, sy, 3, 3);
    ctx.fillRect(sx + 4, sy, 4, 3);
    ctx.fillRect(sx, sy + 4, 5, 3);
    ctx.fillRect(sx + 6, sy + 4, 2, 3);
    ctx.fillStyle = '#d47453';
    ctx.fillRect(sx, sy, 2, 1);
    ctx.fillRect(sx + 4, sy, 3, 1);
    ctx.fillRect(sx + 1, sy + 4, 3, 1);
  } else if (kind === 'cobble_floor') {
    ctx.fillStyle = '#474f57';
    ctx.fillRect(sx, sy, TILE_SIZE, TILE_SIZE);
    ctx.fillStyle = '#7c8791';
    ctx.fillRect(sx, sy, 4, 3);
    ctx.fillRect(sx + 5, sy + 1, 3, 3);
    ctx.fillRect(sx + 1, sy + 4, 3, 4);
    ctx.fillRect(sx + 5, sy + 5, 3, 3);
    ctx.fillStyle = '#a3aeb8';
    ctx.fillRect(sx + 1, sy, 2, 1);
    ctx.fillRect(sx + 5, sy + 1, 2, 1);
    ctx.fillRect(sx + 1, sy + 4, 2, 1);
  } else if (kind === 'terracotta_floor') {
    ctx.fillStyle = '#733422';
    ctx.fillRect(sx, sy, TILE_SIZE, TILE_SIZE);
    ctx.fillStyle = '#bf5a39';
    ctx.fillRect(sx + 1, sy + 1, TILE_SIZE - 2, TILE_SIZE - 2);
    ctx.fillStyle = '#de7b56';
    ctx.fillRect(sx + 1, sy + 1, TILE_SIZE - 3, 2);
    ctx.fillStyle = '#f0a378';
    ctx.fillRect(sx + 2, sy + 2, 1, 1);
  } else if (kind === 'mosaic_floor') {
    ctx.fillStyle = '#5a4e3f';
    ctx.fillRect(sx, sy, TILE_SIZE, TILE_SIZE);
    ctx.fillStyle = ((tx + ty) & 1) === 0 ? '#d4c49c' : '#6b7987';
    ctx.fillRect(sx + 1, sy + 1, 6, 6);
    ctx.fillStyle = ((tx + ty) & 1) === 0 ? '#a87d68' : '#e3d5b3';
    ctx.fillRect(sx + 2, sy + 2, 4, 4);
    ctx.fillStyle = '#f2e8cc';
    ctx.fillRect(sx + 3, sy + 3, 2, 2);
  } else if (kind === 'jade_mosaic_floor') {
    ctx.fillStyle = '#254236';
    ctx.fillRect(sx, sy, TILE_SIZE, TILE_SIZE);
    ctx.fillStyle = '#ebe5d5';
    ctx.fillRect(sx + 1, sy + 1, 6, 6);
    ctx.fillStyle = '#389966';
    ctx.fillRect(sx + 2, sy + 2, 4, 4);
    ctx.fillStyle = '#85e0ae';
    ctx.fillRect(sx + 3, sy + 2, 2, 2);
  } else if (kind === 'ceramic_tile_floor') {
    ctx.fillStyle = '#384c5c';
    ctx.fillRect(sx, sy, TILE_SIZE, TILE_SIZE);
    ctx.fillStyle = '#e6dfd1';
    ctx.fillRect(sx + 1, sy + 1, 6, 6);
    ctx.fillStyle = ((tx + ty) & 1) === 0 ? '#3a7da6' : '#e8a845';
    ctx.fillRect(sx + 1, sy + 1, 3, 3);
    ctx.fillRect(sx + 4, sy + 4, 3, 3);
    ctx.fillStyle = '#fff9eb';
    ctx.fillRect(sx + 2, sy + 2, 1, 1);
  } else if (kind === 'red_carpet') {
    ctx.fillStyle = '#631826';
    ctx.fillRect(sx, sy, TILE_SIZE, TILE_SIZE);
    ctx.fillStyle = '#b5283d';
    ctx.fillRect(sx + 1, sy + 1, TILE_SIZE - 2, TILE_SIZE - 2);
    ctx.fillStyle = '#d94359';
    ctx.fillRect(sx + 2, sy + 2, TILE_SIZE - 4, TILE_SIZE - 4);
    ctx.fillStyle = '#ffd54f';
    if (((tx + ty) & 1) === 0) {
      ctx.fillRect(sx + 1, sy + 1, 1, 1);
      ctx.fillRect(sx + TILE_SIZE - 2, sy + TILE_SIZE - 2, 1, 1);
    }
  } else if (kind === 'blue_carpet') {
    ctx.fillStyle = '#19335c';
    ctx.fillRect(sx, sy, TILE_SIZE, TILE_SIZE);
    ctx.fillStyle = '#2b5ca3';
    ctx.fillRect(sx + 1, sy + 1, TILE_SIZE - 2, TILE_SIZE - 2);
    ctx.fillStyle = '#4c8ae0';
    ctx.fillRect(sx + 2, sy + 2, TILE_SIZE - 4, TILE_SIZE - 4);
    ctx.fillStyle = '#ffd966';
    if (((tx + ty) & 1) === 0) {
      ctx.fillRect(sx + 1, sy + 1, 1, 1);
      ctx.fillRect(sx + TILE_SIZE - 2, sy + TILE_SIZE - 2, 1, 1);
    }
  } else {
    ctx.fillStyle = '#5c6670';
    ctx.fillRect(sx, sy, TILE_SIZE, TILE_SIZE);
    ctx.fillStyle = '#8b96a1';
    ctx.fillRect(sx, sy, 3, 3);
    ctx.fillRect(sx + 4, sy, 3, 3);
    ctx.fillRect(sx, sy + 4, 3, 3);
    ctx.fillRect(sx + 4, sy + 4, 3, 3);
    ctx.fillStyle = '#a6b1bd';
    ctx.fillRect(sx + 1, sy + 1, 2, 1);
    ctx.fillRect(sx + 5, sy + 5, 2, 1);
  }
}

function getDitheredVisualBiome(tx: number, ty: number, seed: number, baseBiome: BiomeId): BiomeId {
  // Subtle ±2 tile organic border jitter so biome transitions dither naturally
  const h1 = hash2D(tx * 13 + 7, ty * 19 - 3);
  const h2 = hash2D(tx * 29 - 11, ty * 17 + 5);
  const ox = Math.round((h1 - 0.5) * 4);
  const oy = Math.round((h2 - 0.5) * 4);
  if (ox === 0 && oy === 0) return baseBiome;
  return getBiomeAt(tx + ox, ty + oy, seed);
}

export function renderSurfaceChunk(
  ctx: CanvasRenderingContext2D,
  sim: GameSimulation,
  startTx: number,
  startTy: number,
  endTx: number,
  endTy: number,
  offsetX: number,
  offsetY: number,
): void {
  const isClearingPlaza = (cx: number, cy: number) => cx >= -4 && cx <= 2 && cy >= -3 && cy <= 2;

  for (let ty = startTy; ty <= endTy; ty++) {
    for (let tx = startTx; tx <= endTx; tx++) {
      const info = getTileInfo(tx, ty, sim.worldSeed, sim.worldGenConfig);
      const visualBiome =
        info.terrain === 'grass'
          ? getDitheredVisualBiome(tx, ty, sim.worldSeed, info.biome)
          : info.biome;
      const palette: BiomePalette = BIOME_PALETTES[visualBiome];
      const sx = snap(tx * TILE_SIZE - offsetX);
      const sy = snap(ty * TILE_SIZE - offsetY);
      const checker = (tx + ty) & 1;
      const ground = tileMapGet(sim.groundByTile, tx, ty);

      if (info.terrain === 'clearing') {
        if (isClearingPlaza(tx, ty)) {
          ctx.fillStyle = palette.pathColor;
          ctx.fillRect(sx, sy, TILE_SIZE, TILE_SIZE);
          ctx.fillStyle = palette.pathEdge;
          if (!isClearingPlaza(tx, ty - 1)) ctx.fillRect(sx, sy, TILE_SIZE, 1);
          if (!isClearingPlaza(tx, ty + 1)) ctx.fillRect(sx, sy + TILE_SIZE - 1, TILE_SIZE, 1);
          if (!isClearingPlaza(tx - 1, ty)) ctx.fillRect(sx, sy, 1, TILE_SIZE);
          if (!isClearingPlaza(tx + 1, ty)) ctx.fillRect(sx + TILE_SIZE - 1, sy, 1, TILE_SIZE);
          if (hash2D(tx + 7, ty + 13) > 0.7) {
            ctx.fillStyle = palette.pathEdge;
            ctx.fillRect(sx + 2, sy + 3, 1, 1);
            ctx.fillRect(sx + 5, sy + 6, 1, 1);
          }
        } else {
          ctx.fillStyle = checker ? '#75b555' : '#6dab4e';
          ctx.fillRect(sx, sy, TILE_SIZE, TILE_SIZE);
          if (hash2D(tx + 5, ty + 11) > 0.74) {
            ctx.fillStyle = '#8cc966';
            ctx.fillRect(sx + 2, sy + 3, 1, 1);
          }
        }
      } else if (info.terrain === 'path') {
        ctx.fillStyle = palette.pathColor;
        ctx.fillRect(sx, sy, TILE_SIZE, TILE_SIZE);
        const isRoadOrCamp = (t: TileTerrain) => t === 'path' || t === 'bridge' || t === 'clearing';
        const nConn = isRoadOrCamp(getTileInfo(tx, ty - 1, sim.worldSeed, sim.worldGenConfig).terrain);
        const sConn = isRoadOrCamp(getTileInfo(tx, ty + 1, sim.worldSeed, sim.worldGenConfig).terrain);
        const wConn = isRoadOrCamp(getTileInfo(tx - 1, ty, sim.worldSeed, sim.worldGenConfig).terrain);
        const eConn = isRoadOrCamp(getTileInfo(tx + 1, ty, sim.worldSeed, sim.worldGenConfig).terrain);
        ctx.fillStyle = palette.pathEdge;
        if (!nConn) ctx.fillRect(sx, sy, TILE_SIZE, 1);
        if (!sConn) ctx.fillRect(sx, sy + TILE_SIZE - 1, TILE_SIZE, 1);
        if (!wConn) ctx.fillRect(sx, sy, 1, TILE_SIZE);
        if (!eConn) ctx.fillRect(sx + TILE_SIZE - 1, sy, 1, TILE_SIZE);
        if (hash2D(tx + 9, ty + 3) > 0.68) {
          ctx.fillStyle = palette.pathEdge;
          ctx.fillRect(sx + 2, sy + 3, 1, 1);
          ctx.fillRect(sx + 5, sy + 5, 1, 1);
        }
      } else if (info.terrain === 'water') {
        ctx.fillStyle = palette.waterBase;
        ctx.fillRect(sx, sy, TILE_SIZE, TILE_SIZE);

        const nWater = getTileInfo(tx, ty - 1, sim.worldSeed, sim.worldGenConfig).terrain;
        const sWater = getTileInfo(tx, ty + 1, sim.worldSeed, sim.worldGenConfig).terrain;
        const wWater = getTileInfo(tx - 1, ty, sim.worldSeed, sim.worldGenConfig).terrain;
        const eWater = getTileInfo(tx + 1, ty, sim.worldSeed, sim.worldGenConfig).terrain;

        if (wWater !== 'water' && wWater !== 'bridge') {
          ctx.fillStyle = palette.pathEdge;
          ctx.fillRect(sx, sy, 1, TILE_SIZE);
        }
        if (eWater !== 'water' && eWater !== 'bridge') {
          ctx.fillStyle = palette.pathEdge;
          ctx.fillRect(sx + TILE_SIZE - 1, sy, 1, TILE_SIZE);
        }
        if (nWater !== 'water' && nWater !== 'bridge') {
          ctx.fillStyle = palette.pathEdge;
          ctx.fillRect(sx, sy, TILE_SIZE, 1);
          ctx.fillStyle = palette.waterHighlight;
          ctx.fillRect(sx + 1, sy + 1, TILE_SIZE - 2, 1);
        }
        if (sWater !== 'water' && sWater !== 'bridge') {
          ctx.fillStyle = palette.pathEdge;
          ctx.fillRect(sx, sy + TILE_SIZE - 1, TILE_SIZE, 1);
        }
      } else if (info.terrain === 'bridge') {
        ctx.fillStyle = palette.waterBase;
        ctx.fillRect(sx, sy, TILE_SIZE, TILE_SIZE);
        const nBridge = getTileInfo(tx, ty - 1, sim.worldSeed, sim.worldGenConfig).terrain === 'bridge';
        const sBridge = getTileInfo(tx, ty + 1, sim.worldSeed, sim.worldGenConfig).terrain === 'bridge';
        const wBridge = getTileInfo(tx - 1, ty, sim.worldSeed, sim.worldGenConfig).terrain === 'bridge';
        const eBridge = getTileInfo(tx + 1, ty, sim.worldSeed, sim.worldGenConfig).terrain === 'bridge';

        if (info.bridgeAxis === 'ns') {
          ctx.fillStyle = '#6e4526';
          ctx.fillRect(sx, sy, TILE_SIZE, TILE_SIZE);
          ctx.fillStyle = '#99643a';
          const plankX = sx + (wBridge ? 0 : 1);
          const plankW = TILE_SIZE - (wBridge ? 0 : 1) - (eBridge ? 0 : 1);
          for (let py = 0; py < TILE_SIZE; py += 3) {
            ctx.fillRect(plankX, sy + py, plankW, 2);
          }
          ctx.fillStyle = '#472a16';
          if (!wBridge) ctx.fillRect(sx, sy, 1, TILE_SIZE);
          if (!eBridge) ctx.fillRect(sx + TILE_SIZE - 1, sy, 1, TILE_SIZE);
          if (!nBridge) {
            ctx.fillStyle = '#361e0f';
            if (!wBridge) ctx.fillRect(sx, sy, 2, 2);
            if (!eBridge) ctx.fillRect(sx + TILE_SIZE - 2, sy, 2, 2);
          }
          if (!sBridge) {
            ctx.fillStyle = '#361e0f';
            if (!wBridge) ctx.fillRect(sx, sy + TILE_SIZE - 2, 2, 2);
            if (!eBridge) ctx.fillRect(sx + TILE_SIZE - 2, sy + TILE_SIZE - 2, 2, 2);
          }
        } else {
          ctx.fillStyle = '#6e4526';
          ctx.fillRect(sx, sy, TILE_SIZE, TILE_SIZE);
          ctx.fillStyle = '#99643a';
          const plankY = sy + (nBridge ? 0 : 1);
          const plankH = TILE_SIZE - (nBridge ? 0 : 1) - (sBridge ? 0 : 1);
          for (let px = 0; px < TILE_SIZE; px += 3) {
            ctx.fillRect(sx + px, plankY, 2, plankH);
          }
          ctx.fillStyle = '#472a16';
          if (!nBridge) ctx.fillRect(sx, sy, TILE_SIZE, 1);
          if (!sBridge) ctx.fillRect(sx, sy + TILE_SIZE - 1, TILE_SIZE, 1);
          if (!wBridge) {
            ctx.fillStyle = '#361e0f';
            if (!nBridge) ctx.fillRect(sx, sy, 2, 2);
            if (!sBridge) ctx.fillRect(sx, sy + TILE_SIZE - 2, 2, 2);
          }
          if (!eBridge) {
            ctx.fillStyle = '#361e0f';
            if (!nBridge) ctx.fillRect(sx + TILE_SIZE - 2, sy, 2, 2);
            if (!sBridge) ctx.fillRect(sx + TILE_SIZE - 2, sy + TILE_SIZE - 2, 2, 2);
          }
        }
      } else {
        const rawPatch = getSurfaceGroundPatchKind(tx, ty, sim.worldSeed, info);
        const groundPatch = ground?.kind === 'cleared_meadow' ? 'meadow' : rawPatch;
        const detailH = hash2D(tx * 17 + 3, ty * 23 + 9);

        if (groundPatch === 'meadow') {
          ctx.fillStyle = checker ? palette.groundBase : palette.groundAlt;
          ctx.fillRect(sx, sy, TILE_SIZE, TILE_SIZE);

          if (visualBiome === 'mossy_ruins') {
            if (detailH > 0.72) {
              ctx.fillStyle = detailH > 0.88 ? '#569460' : '#2d5c3f';
              ctx.fillRect(sx + 1, sy + 2, 2, 1);
              ctx.fillRect(sx + 4, sy + 6, 2, 1);
            }
          } else if (visualBiome === 'twilight_garden') {
            if (detailH > 0.75) {
              ctx.fillStyle = detailH > 0.90 ? '#a99ff2' : '#576194';
              ctx.fillRect(sx + 2, sy + 2, 1, 1);
              ctx.fillRect(sx + 5, sy + 5, 2, 1);
            }
          } else if (visualBiome === 'golden_terrace') {
            if (detailH > 0.70) {
              ctx.fillStyle = detailH > 0.87 ? '#f0c869' : '#c99342';
              ctx.fillRect(sx + 1, sy + 5, 2, 1);
              ctx.fillRect(sx + 5, sy + 2, 2, 1);
            }
          } else if (visualBiome === 'autumn_maple') {
            if (detailH > 0.68) {
              ctx.fillStyle = detailH > 0.88 ? '#e36934' : detailH > 0.78 ? '#f2a944' : '#9c4324';
              ctx.fillRect(sx + 1, sy + 2, 2, 1);
              ctx.fillRect(sx + 5, sy + 5, 2, 1);
            }
          } else if (visualBiome === 'frost_pine') {
            if (detailH > 0.66) {
              ctx.fillStyle = detailH > 0.84 ? '#e8f7ff' : '#a7cadb';
              ctx.fillRect(sx + 1, sy + 1, 3, 2);
              ctx.fillRect(sx + 4, sy + 5, 2, 1);
            }
          } else if (visualBiome === 'misty_fen') {
            if (detailH > 0.70) {
              ctx.fillStyle = detailH > 0.88 ? '#4b8f74' : '#1b3d3a';
              ctx.fillRect(sx + 1, sy + 3, 2, 2);
              ctx.fillRect(sx + 4, sy + 5, 2, 1);
            }
          } else if (visualBiome === 'red_canyon') {
            if (detailH > 0.68) {
              ctx.fillStyle = detailH > 0.86 ? '#e09d67' : '#944c2e';
              ctx.fillRect(sx + 1, sy + 2, 3, 1);
              ctx.fillRect(sx + 4, sy + 6, 3, 1);
            }
          } else if (detailH > 0.78) {
            ctx.fillStyle = '#8ccf63';
            ctx.fillRect(sx + 2, sy + 4, 1, 1);
            ctx.fillRect(sx + 5, sy + 2, 1, 1);
          }
        } else if (groundPatch === 'gravel') {
          const warm = visualBiome === 'red_canyon' || visualBiome === 'golden_terrace' || visualBiome === 'autumn_maple';
          const cold = visualBiome === 'frost_pine' || visualBiome === 'twilight_garden';
          ctx.fillStyle = checker
            ? (warm ? '#9c8369' : cold ? '#7a8896' : '#858782')
            : (warm ? '#8f775e' : cold ? '#6f7c8a' : '#7a7c77');
          ctx.fillRect(sx, sy, TILE_SIZE, TILE_SIZE);
          ctx.fillStyle = warm ? '#baa286' : cold ? '#a4b5c4' : '#a8aaa3';
          ctx.fillRect(sx + 1, sy + 2, 2, 1);
          ctx.fillRect(sx + 5, sy + 5, 2, 1);
          ctx.fillStyle = warm ? '#6b5643' : cold ? '#4f5a66' : '#575954';
          ctx.fillRect(sx + 4, sy + 1, 1, 1);
          ctx.fillRect(sx + 2, sy + 6, 1, 1);
          if (detailH > 0.72) {
            ctx.fillStyle = palette.groundAlt;
            ctx.fillRect(sx + 6, sy + 2, 2, 1);
          }
        } else if (groundPatch === 'cobble') {
          ctx.fillStyle = '#5c6169';
          ctx.fillRect(sx, sy, TILE_SIZE, TILE_SIZE);
          ctx.fillStyle = checker ? '#8c929c' : '#818791';
          ctx.fillRect(sx, sy, 3, 3);
          ctx.fillRect(sx + 4, sy + 1, 3, 3);
          ctx.fillRect(sx + 1, sy + 4, 3, 3);
          ctx.fillRect(sx + 5, sy + 5, 3, 3);
          ctx.fillStyle = '#aeb5bf';
          ctx.fillRect(sx + 1, sy, 2, 1);
          ctx.fillRect(sx + 5, sy + 1, 1, 1);
          ctx.fillRect(sx + 1, sy + 4, 2, 1);
        } else if (groundPatch === 'flagstone') {
          const warmFlag = visualBiome === 'golden_terrace' || visualBiome === 'autumn_maple';
          ctx.fillStyle = warmFlag ? '#7a6852' : '#58606b';
          ctx.fillRect(sx, sy, TILE_SIZE, TILE_SIZE);
          ctx.fillStyle = warmFlag ? (checker ? '#bfa788' : '#b39b7c') : (checker ? '#8d96a3' : '#828b96');
          ctx.fillRect(sx + (checker ? 0 : 1), sy, 7, 3);
          ctx.fillRect(sx + (checker ? 1 : 0), sy + 4, 7, 3);
          ctx.fillStyle = warmFlag ? '#dbcaa9' : '#b2bcc7';
          ctx.fillRect(sx + 1, sy, 4, 1);
          ctx.fillRect(sx + 2, sy + 4, 3, 1);
        } else if (groundPatch === 'slate_ledge') {
          ctx.fillStyle = '#38424f';
          ctx.fillRect(sx, sy, TILE_SIZE, TILE_SIZE);
          ctx.fillStyle = checker ? '#596778' : '#505d6e';
          ctx.fillRect(sx, sy, TILE_SIZE, 3);
          ctx.fillRect(sx, sy + 4, TILE_SIZE, 3);
          ctx.fillStyle = '#7e90a6';
          ctx.fillRect(sx + 1, sy, 5, 1);
          ctx.fillRect(sx + 3, sy + 4, 4, 1);
          ctx.fillStyle = '#2d3642';
          ctx.fillRect(sx + (checker ? 2 : 5), sy, 1, 3);
          ctx.fillRect(sx + (checker ? 6 : 2), sy + 4, 1, 3);
        } else if (groundPatch === 'sandstone_shelf') {
          const redCanyon = visualBiome === 'red_canyon';
          ctx.fillStyle = redCanyon ? '#7d4029' : '#8f6e46';
          ctx.fillRect(sx, sy, TILE_SIZE, TILE_SIZE);
          ctx.fillStyle = redCanyon ? (checker ? '#ba6944' : '#ab5c3a') : (checker ? '#cfa56e' : '#c29760');
          ctx.fillRect(sx, sy, TILE_SIZE, 3);
          ctx.fillRect(sx, sy + 4, TILE_SIZE, 3);
          ctx.fillStyle = redCanyon ? '#de8e62' : '#e8c48d';
          ctx.fillRect(sx + 1, sy, 6, 1);
          ctx.fillRect(sx + 2, sy + 4, 5, 1);
        } else if (groundPatch === 'mossy_paver') {
          ctx.fillStyle = '#3a4a3f';
          ctx.fillRect(sx, sy, TILE_SIZE, TILE_SIZE);
          ctx.fillStyle = checker ? '#67756b' : '#5e6b62';
          ctx.fillRect(sx, sy, 3, 3);
          ctx.fillRect(sx + 4, sy, 3, 3);
          ctx.fillRect(sx, sy + 4, 3, 3);
          ctx.fillRect(sx + 4, sy + 4, 3, 3);
          ctx.fillStyle = detailH > 0.5 ? '#4c9956' : '#3d7d47';
          ctx.fillRect(sx + 2, sy + 2, 2, 2);
          ctx.fillRect(sx + 5, sy + 5, 2, 1);
        } else if (groundPatch === 'frost_shale') {
          ctx.fillStyle = '#4a5f73';
          ctx.fillRect(sx, sy, TILE_SIZE, TILE_SIZE);
          ctx.fillStyle = checker ? '#758fa6' : '#698299';
          ctx.fillRect(sx, sy, 4, 3);
          ctx.fillRect(sx + 5, sy, 3, 4);
          ctx.fillRect(sx, sy + 4, 4, 4);
          ctx.fillStyle = '#d4f0ff';
          ctx.fillRect(sx + 1, sy, 3, 1);
          ctx.fillRect(sx + 5, sy + 4, 2, 1);
        } else {
          // basalt_crust
          ctx.fillStyle = '#292e36';
          ctx.fillRect(sx, sy, TILE_SIZE, TILE_SIZE);
          ctx.fillStyle = checker ? '#414752' : '#3a404a';
          ctx.fillRect(sx, sy, 3, 4);
          ctx.fillRect(sx + 4, sy, 4, 3);
          ctx.fillRect(sx + 1, sy + 5, 3, 3);
          ctx.fillRect(sx + 5, sy + 4, 3, 4);
          ctx.fillStyle = '#5c6473';
          ctx.fillRect(sx + 1, sy, 2, 1);
          ctx.fillRect(sx + 5, sy + 4, 2, 1);
        }

        if (info.elevation > 0.63) {
          ctx.fillStyle = 'rgba(130, 140, 148, 0.24)';
          ctx.fillRect(sx + 1, sy + 1, 2, 1);
          ctx.fillRect(sx + 5, sy + 5, 2, 1);
        }

        if (info.hasPebble) {
          ctx.fillStyle = groundPatch !== 'meadow' || info.elevation > 0.63 ? '#aeb8c2' : palette.groundTrimmed;
          ctx.fillRect(sx + 3, sy + 3, 1, 1);
          ctx.fillRect(sx + 5, sy + 6, 1, 1);
        }
      }

      // Gravel apron & minecart track rails in front of surface mine sites
      if (info.siteReservation?.kind === 'mine' && info.siteReservation.active) {
        const site = info.siteReservation;
        const dx = tx - site.centerTx;
        const dy = ty - site.centerTy;
        if (Math.abs(dx) <= 3 && dy >= 0 && dy <= 4) {
          ctx.fillStyle = checker ? '#676e78' : '#5e646e';
          ctx.fillRect(sx, sy, TILE_SIZE, TILE_SIZE);
          ctx.fillStyle = '#474c54';
          ctx.fillRect(sx + 2, sy + 3, 1, 1);
          ctx.fillRect(sx + 5, sy + 6, 1, 1);
          if (dx === 0 && dy >= 0 && dy <= 4) {
            ctx.fillStyle = '#5c381f';
            ctx.fillRect(sx, sy + 1, TILE_SIZE, 1);
            ctx.fillRect(sx, sy + 5, TILE_SIZE, 1);
            ctx.fillStyle = '#9aa8b8';
            ctx.fillRect(sx + 1, sy, 2, TILE_SIZE);
            ctx.fillRect(sx + 5, sy, 2, TILE_SIZE);
          }
        }
      }

      if (ground && ground.kind !== 'cleared_meadow') {
        const gHash = hash2D(tx * 19 + 5, ty * 31 + 7);
        if (ground.kind === 'loose_dirt') {
          ctx.fillStyle = checker ? '#69472b' : '#614127';
          ctx.fillRect(sx, sy, TILE_SIZE, TILE_SIZE);
          const nGround = tileMapHas(sim.groundByTile, tx, ty - 1);
          const sGround = tileMapHas(sim.groundByTile, tx, ty + 1);
          const wGround = tileMapHas(sim.groundByTile, tx - 1, ty);
          const eGround = tileMapHas(sim.groundByTile, tx + 1, ty);
          ctx.fillStyle = '#4e341e';
          if (!nGround) ctx.fillRect(sx, sy, TILE_SIZE, 1);
          if (!sGround) ctx.fillRect(sx, sy + TILE_SIZE - 1, TILE_SIZE, 1);
          if (!wGround) ctx.fillRect(sx, sy, 1, TILE_SIZE);
          if (!eGround) ctx.fillRect(sx + TILE_SIZE - 1, sy, 1, TILE_SIZE);
          ctx.fillStyle = '#7d5636';
          ctx.fillRect(sx + 1 + (tx & 1), sy + 2, 2, 1);
          ctx.fillRect(sx + 4, sy + 5, 2, 1);
          if (gHash > 0.45) {
            ctx.fillStyle = '#4a301b';
            ctx.fillRect(sx + 2, sy + 5, 1, 1);
            ctx.fillRect(sx + 5, sy + 2, 1, 1);
          }
          if (gHash > 0.78) {
            ctx.fillStyle = '#8c6543';
            ctx.fillRect(sx + 3, sy + 3, 1, 1);
          }
        } else {
          ctx.fillStyle = checker ? '#b88f5a' : '#ad8450';
          ctx.fillRect(sx, sy, TILE_SIZE, TILE_SIZE);
          const isPathLike = (nx: number, ny: number): boolean => {
            if (tileMapGet(sim.groundByTile, nx, ny)?.kind === 'dirt_path') return true;
            const nt = getTileInfo(nx, ny, sim.worldSeed, sim.worldGenConfig).terrain;
            return nt === 'path' || nt === 'bridge' || nt === 'clearing';
          };
          ctx.fillStyle = '#825e36';
          if (!isPathLike(tx, ty - 1)) ctx.fillRect(sx, sy, TILE_SIZE, 1);
          if (!isPathLike(tx, ty + 1)) ctx.fillRect(sx, sy + TILE_SIZE - 1, TILE_SIZE, 1);
          if (!isPathLike(tx - 1, ty)) ctx.fillRect(sx, sy, 1, TILE_SIZE);
          if (!isPathLike(tx + 1, ty)) ctx.fillRect(sx + TILE_SIZE - 1, sy, 1, TILE_SIZE);
          if (gHash > 0.35) {
            ctx.fillStyle = '#c9a26d';
            ctx.fillRect(sx + 2, sy + 2, 2, 1);
            ctx.fillRect(sx + 5, sy + 5, 1, 1);
          }
          if (gHash > 0.72) {
            ctx.fillStyle = '#8c673b';
            ctx.fillRect(sx + 4, sy + 3, 1, 1);
            ctx.fillRect(sx + 1, sy + 6, 1, 1);
          }
        }
      }

      const floor = tileMapGet(sim.floorsByTile, tx, ty);
      if (floor) {
        drawPlacedFloorTile(ctx, floor.kind, tx, ty, sx, sy);
      }

      const farm = tileMapGet(sim.farmPlotsByTile, tx, ty);
      if (farm) {
        ctx.fillStyle = '#59361d';
        ctx.fillRect(sx, sy, TILE_SIZE, TILE_SIZE);
        ctx.fillStyle = '#754928';
        ctx.fillRect(sx + 1, sy + 2, TILE_SIZE - 2, 2);
        ctx.fillRect(sx + 1, sy + 5, TILE_SIZE - 2, 2);
      }
    }
  }
}

export function renderMineChunk(
  ctx: CanvasRenderingContext2D,
  sim: GameSimulation,
  startTx: number,
  startTy: number,
  endTx: number,
  endTy: number,
  offsetX: number,
  offsetY: number,
): void {
  const layout = sim.activeMineLayout;
  if (!layout) return;

  for (let ty = startTy; ty <= endTy; ty++) {
    for (let tx = startTx; tx <= endTx; tx++) {
      const sx = snap(tx * TILE_SIZE - offsetX);
      const sy = snap(ty * TILE_SIZE - offsetY);
      const checker = (tx + ty) & 1;
      const tile = getMineTileAt(tx, ty, layout, sim.carvedSoftRocks);

      if (tile === 'cave_water') {
        ctx.fillStyle = checker ? '#143a56' : '#174262';
        ctx.fillRect(sx, sy, TILE_SIZE, TILE_SIZE);

        const nWater = getMineTileAt(tx, ty - 1, layout, sim.carvedSoftRocks) === 'cave_water';
        const sWater = getMineTileAt(tx, ty + 1, layout, sim.carvedSoftRocks) === 'cave_water';
        const wWater = getMineTileAt(tx - 1, ty, layout, sim.carvedSoftRocks) === 'cave_water';
        const eWater = getMineTileAt(tx + 1, ty, layout, sim.carvedSoftRocks) === 'cave_water';

        if (!wWater) {
          ctx.fillStyle = '#0e1624';
          ctx.fillRect(sx, sy, 1, TILE_SIZE);
        }
        if (!eWater) {
          ctx.fillStyle = '#0e1624';
          ctx.fillRect(sx + TILE_SIZE - 1, sy, 1, TILE_SIZE);
        }
        if (!nWater) {
          ctx.fillStyle = '#0e1624';
          ctx.fillRect(sx, sy, TILE_SIZE, 1);
          ctx.fillStyle = '#296c91';
          ctx.fillRect(sx + (wWater ? 0 : 1), sy + 1, TILE_SIZE - (wWater ? 0 : 1) - (eWater ? 0 : 1), 1);
        }
        if (!sWater) {
          ctx.fillStyle = '#0e1624';
          ctx.fillRect(sx, sy + TILE_SIZE - 1, TILE_SIZE, 1);
        }
        continue;
      }

      if (tile === 'soft_rock') {
        const isInterior =
          getMineTileAt(tx + 1, ty, layout, sim.carvedSoftRocks) === 'soft_rock' &&
          getMineTileAt(tx - 1, ty, layout, sim.carvedSoftRocks) === 'soft_rock' &&
          getMineTileAt(tx, ty + 1, layout, sim.carvedSoftRocks) === 'soft_rock' &&
          getMineTileAt(tx, ty - 1, layout, sim.carvedSoftRocks) === 'soft_rock';
        if (isInterior) {
          const rock = tileMapGet(sim.softRocksByTile, tx, ty) ?? generateMineRockForTile(tx, ty, layout.seed, sim.carvedSoftRocks);
          const toneShift = ((tx * 7 + ty * 13) & 3) === 0;
          const ore = rock?.oreKind ?? 'stone';
          const rockPal =
            rock?.rockKind && rock.rockKind !== 'stone'
              ? STONE_ROCK_BY_ID[rock.rockKind]?.palette
              : undefined;
          ctx.fillStyle = rockPal
            ? (toneShift ? rockPal.dark : rockPal.bark)
            : (toneShift ? '#4a556a' : '#535f75');
          ctx.fillRect(sx, sy, TILE_SIZE, TILE_SIZE);
          ctx.fillStyle = rockPal ? rockPal.mid : '#5e6b83';
          ctx.fillRect(sx + 1, sy + 1, 2, 1);
          ctx.fillRect(sx + 5, sy + 4, 2, 1);
          ctx.fillStyle = rockPal ? rockPal.border : '#333b4c';
          ctx.fillRect(sx + 3, sy + 2, 1, 2);
          ctx.fillRect(sx + 6, sy + 6, 1, 1);
          if (ore === 'coal') {
            ctx.fillStyle = '#151821';
            ctx.fillRect(sx + 2, sy + 1, 2, 2);
            ctx.fillRect(sx + 4, sy + 4, 2, 2);
          } else if (ore === 'clay') {
            ctx.fillStyle = '#b85432';
            ctx.fillRect(sx + 1, sy + 2, 3, 2);
            ctx.fillRect(sx + 4, sy + 5, 3, 2);
            ctx.fillStyle = '#e38d64';
            ctx.fillRect(sx + 2, sy + 2, 1, 1);
          } else if (ore === 'fossil') {
            ctx.fillStyle = '#dfd5bc';
            ctx.fillRect(sx + 2, sy + 2, 3, 2);
            ctx.fillRect(sx + 4, sy + 4, 2, 2);
            ctx.fillStyle = '#fff8e6';
            ctx.fillRect(sx + 2, sy + 2, 1, 1);
          } else if (ore === 'amber') {
            ctx.fillStyle = '#d98014';
            ctx.fillRect(sx + 2, sy + 2, 2, 2);
            ctx.fillRect(sx + 5, sy + 4, 2, 2);
            ctx.fillStyle = '#ffd966';
            ctx.fillRect(sx + 2, sy + 2, 1, 1);
          } else if (ore === 'geode') {
            ctx.fillStyle = '#5c3185';
            ctx.fillRect(sx + 2, sy + 2, 3, 3);
            ctx.fillStyle = '#cf9eff';
            ctx.fillRect(sx + 3, sy + 3, 2, 1);
          } else if (isGemOre(ore)) {
            const gv = GEM_ORE_VISUALS[ore];
            ctx.fillStyle = gv.main;
            ctx.fillRect(sx + 2, sy + 2, 2, 2);
            ctx.fillRect(sx + 5, sy + 4, 2, 2);
            ctx.fillStyle = gv.light;
            ctx.fillRect(sx + 2, sy + 2, 1, 1);
          } else {
            const mv = METAL_ORE_VISUALS[ore];
            if (mv) {
              ctx.fillStyle = mv.main;
              ctx.fillRect(sx + 2, sy + 2, 2, 2);
              ctx.fillRect(sx + 5, sy + 5, 2, 2);
              ctx.fillStyle = mv.light;
              ctx.fillRect(sx + 2, sy + 2, 1, 1);
            }
          }
          continue;
        }
      }

      const stratum = getMineStratumRockKind(tx, ty, layout.seed);
      const floorPair = MINE_STRATUM_FLOOR_COLORS[stratum] ?? DEFAULT_MINE_FLOOR_COLORS;
      ctx.fillStyle = floorPair[checker ? 0 : 1];
      ctx.fillRect(sx, sy, TILE_SIZE, TILE_SIZE);
      if (hash2D(tx * 13 + 7, ty * 23 + 3) > 0.65) {
        ctx.fillStyle =
          stratum !== 'stone'
            ? (STONE_ROCK_BY_ID[stratum]?.palette.border ?? '#2c3344')
            : '#2c3344';
        ctx.fillRect(sx + 2, sy + 3, 1, 1);
        ctx.fillRect(sx + 5, sy + 6, 1, 1);
      }

      const adjWater =
        getMineTileAt(tx, ty - 1, layout, sim.carvedSoftRocks) === 'cave_water' ||
        getMineTileAt(tx, ty + 1, layout, sim.carvedSoftRocks) === 'cave_water' ||
        getMineTileAt(tx - 1, ty, layout, sim.carvedSoftRocks) === 'cave_water' ||
        getMineTileAt(tx + 1, ty, layout, sim.carvedSoftRocks) === 'cave_water';
      if (adjWater) {
        ctx.fillStyle = '#3d342b';
        ctx.fillRect(sx + 1, sy + 5, 2, 1);
        ctx.fillRect(sx + 5, sy + 2, 2, 1);
      }

      const floor = tileMapGet(sim.floorsByTile, tx, ty);
      if (floor) {
        drawPlacedFloorTile(ctx, floor.kind, tx, ty, sx, sy);
      }
    }
  }
}

export function bakeTerrainChunkCanvas(
  sim: GameSimulation,
  cx: number,
  cy: number,
  mode: 'surface' | 'mine',
): HTMLCanvasElement {
  const chunkCanvas = document.createElement('canvas');
  chunkCanvas.width = TERRAIN_CHUNK_PX;
  chunkCanvas.height = TERRAIN_CHUNK_PX;
  const cctx = chunkCanvas.getContext('2d');
  if (cctx) {
    cctx.imageSmoothingEnabled = false;
    const startTx = cx * TERRAIN_CHUNK_TILES;
    const startTy = cy * TERRAIN_CHUNK_TILES;
    if (mode === 'surface') {
      renderSurfaceChunk(
        cctx,
        sim,
        startTx,
        startTy,
        startTx + TERRAIN_CHUNK_TILES - 1,
        startTy + TERRAIN_CHUNK_TILES - 1,
        startTx * TILE_SIZE,
        startTy * TILE_SIZE,
      );
    } else {
      renderMineChunk(
        cctx,
        sim,
        startTx,
        startTy,
        startTx + TERRAIN_CHUNK_TILES - 1,
        startTy + TERRAIN_CHUNK_TILES - 1,
        startTx * TILE_SIZE,
        startTy * TILE_SIZE,
      );
    }
  }
  if (terrainChunkCache.size >= TERRAIN_CHUNK_LIMIT) {
    const oldest = terrainChunkCache.keys().next().value;
    if (oldest !== undefined) terrainChunkCache.delete(oldest);
  }
  terrainChunkCache.set(packChunkKey(cx, cy), chunkCanvas);
  return chunkCanvas;
}

function blitTerrainChunks(
  ctx: CanvasRenderingContext2D,
  sim: GameSimulation,
  camX: number,
  camY: number,
  mode: 'surface' | 'mine',
): void {
  const minTx = Math.floor(camX / TILE_SIZE) - 1;
  const maxTx = Math.floor((camX + WORLD_WIDTH) / TILE_SIZE) + 1;
  const minTy = Math.floor(camY / TILE_SIZE) - 1;
  const maxTy = Math.floor((camY + WORLD_HEIGHT) / TILE_SIZE) + 1;

  if (typeof document === 'undefined') {
    if (mode === 'surface') {
      renderSurfaceChunk(ctx, sim, minTx, minTy, maxTx, maxTy, camX, camY);
    } else {
      renderMineChunk(ctx, sim, minTx, minTy, maxTx, maxTy, camX, camY);
    }
    return;
  }

  syncTerrainChunkCaches(sim);

  const minChunkX = minTx >> 4;
  const maxChunkX = maxTx >> 4;
  const minChunkY = minTy >> 4;
  const maxChunkY = maxTy >> 4;

  // Warm initial screen cleanly, then strictly cap offscreen chunk bakes to 1/frame while panning
  const maxBuildsThisFrame = terrainChunkCache.size === 0 ? 16 : 1;
  let builtThisFrame = 0;

  for (let cy = minChunkY; cy <= maxChunkY; cy++) {
    for (let cx = minChunkX; cx <= maxChunkX; cx++) {
      const cKey = packChunkKey(cx, cy);
      let chunkCanvas = terrainChunkCache.get(cKey);
      if (chunkCanvas) {
        terrainChunkCache.delete(cKey);
        terrainChunkCache.set(cKey, chunkCanvas);
      } else if (builtThisFrame < maxBuildsThisFrame) {
        chunkCanvas = bakeTerrainChunkCanvas(sim, cx, cy, mode);
        builtThisFrame++;
      }

      if (chunkCanvas) {
        const drawX = snap(cx * TERRAIN_CHUNK_PX - camX);
        const drawY = snap(cy * TERRAIN_CHUNK_PX - camY);
        ctx.drawImage(chunkCanvas, drawX, drawY);
      } else {
        // Render only the visible tile slice directly without blocking the frame with a full chunk bake
        const chunkStartTx = cx * TERRAIN_CHUNK_TILES;
        const chunkStartTy = cy * TERRAIN_CHUNK_TILES;
        const overlapMinTx = Math.max(minTx, chunkStartTx);
        const overlapMaxTx = Math.min(maxTx, chunkStartTx + TERRAIN_CHUNK_TILES - 1);
        const overlapMinTy = Math.max(minTy, chunkStartTy);
        const overlapMaxTy = Math.min(maxTy, chunkStartTy + TERRAIN_CHUNK_TILES - 1);
        if (overlapMinTx <= overlapMaxTx && overlapMinTy <= overlapMaxTy) {
          if (mode === 'surface') {
            renderSurfaceChunk(ctx, sim, overlapMinTx, overlapMinTy, overlapMaxTx, overlapMaxTy, camX, camY);
          } else {
            renderMineChunk(ctx, sim, overlapMinTx, overlapMinTy, overlapMaxTx, overlapMaxTy, camX, camY);
          }
        }
      }
    }
  }

  // Directional pre-warm: when moving and 0 visible chunks needed baking, quietly prepare 1 chunk ahead
  const camDx = camX - prevRenderCamX;
  const camDy = camY - prevRenderCamY;
  prevRenderCamX = camX;
  prevRenderCamY = camY;
  if (builtThisFrame === 0 && Math.hypot(camDx, camDy) > 0.25) {
    const stepCx = Math.abs(camDx) >= Math.abs(camDy) ? (camDx > 0 ? 1 : -1) : 0;
    const stepCy = Math.abs(camDy) > Math.abs(camDx) ? (camDy > 0 ? 1 : -1) : 0;
    const aheadCx = stepCx > 0 ? maxChunkX + 1 : stepCx < 0 ? minChunkX - 1 : Math.floor((minChunkX + maxChunkX) / 2);
    const aheadCy = stepCy > 0 ? maxChunkY + 1 : stepCy < 0 ? minChunkY - 1 : Math.floor((minChunkY + maxChunkY) / 2);
    if (!terrainChunkCache.has(packChunkKey(aheadCx, aheadCy))) {
      bakeTerrainChunkCanvas(sim, aheadCx, aheadCy, mode);
    }
  }
}

export function getSurfaceChunkMeta(sim: GameSimulation, cx: number, cy: number): SurfaceChunkMeta {
  const cKey = packChunkKey(cx, cy);
  const cached = surfaceChunkMetaCache.get(cKey);
  if (cached) {
    return cached;
  }

  const waterTiles: SurfaceWaterTileEntry[] = [];
  const startTx = cx * TERRAIN_CHUNK_TILES;
  const startTy = cy * TERRAIN_CHUNK_TILES;
  const endTx = startTx + TERRAIN_CHUNK_TILES - 1;
  const endTy = startTy + TERRAIN_CHUNK_TILES - 1;

  for (let ty = startTy; ty <= endTy; ty++) {
    for (let tx = startTx; tx <= endTx; tx++) {
      const info = getTileInfo(tx, ty, sim.worldSeed, sim.worldGenConfig);
      if (info.terrain !== 'water') continue;

      const nWater = getTileInfo(tx, ty - 1, sim.worldSeed, sim.worldGenConfig).terrain;
      const sWater = getTileInfo(tx, ty + 1, sim.worldSeed, sim.worldGenConfig).terrain;
      const wWater = getTileInfo(tx - 1, ty, sim.worldSeed, sim.worldGenConfig).terrain;
      const eWater = getTileInfo(tx + 1, ty, sim.worldSeed, sim.worldGenConfig).terrain;
      const isShoreEdge =
        (nWater !== 'water' && nWater !== 'bridge') ||
        (sWater !== 'water' && sWater !== 'bridge') ||
        (wWater !== 'water' && wWater !== 'bridge') ||
        (eWater !== 'water' && eWater !== 'bridge');

      waterTiles.push({
        tx,
        ty,
        waterHighlight: BIOME_PALETTES[info.biome].waterHighlight,
        isShoreEdge,
        reedWest: wWater !== 'water',
        shoreHash: hash2D(tx * 19 + 5, ty * 31 + 11),
      });
    }
  }

  if (surfaceChunkMetaCache.size >= TERRAIN_CHUNK_LIMIT * 2) {
    surfaceChunkMetaCache.clear();
  }
  const meta: SurfaceChunkMeta = { waterTiles };
  surfaceChunkMetaCache.set(cKey, meta);
  return meta;
}

function drawTerrainTiles(
  ctx: CanvasRenderingContext2D,
  sim: GameSimulation,
  camX: number,
  camY: number,
): void {
  blitTerrainChunks(ctx, sim, camX, camY, 'surface');

  // Dynamic per-frame trimmed grass highlight overlays (chunk-indexed over tuftsByTile only)
  const minTx = Math.floor(camX / TILE_SIZE) - 1;
  const maxTx = Math.floor((camX + WORLD_WIDTH) / TILE_SIZE) + 1;
  const minTy = Math.floor(camY / TILE_SIZE) - 1;
  const maxTy = Math.floor((camY + WORLD_HEIGHT) / TILE_SIZE) + 1;

  forEachTileMapInRange(sim.tuftsByTile, minTx, minTy, maxTx, maxTy, (tufts) => {
    if (tufts.length === 0) return;
    const first = tufts[0];
    const tx = first.tx;
    const ty = first.ty;
    if (tx < minTx || tx > maxTx || ty < minTy || ty > maxTy) return;
    for (let i = 0; i < tufts.length; i++) {
      if (!tufts[i].isCut) return;
    }
    if (
      tileMapHas(sim.floorsByTile, tx, ty) ||
      tileMapHas(sim.farmPlotsByTile, tx, ty) ||
      tileMapHas(sim.groundByTile, tx, ty)
    ) {
      return;
    }
    const info = getTileInfo(tx, ty, sim.worldSeed, sim.worldGenConfig);
    if (info.terrain !== 'grass') return;
    if (getSurfaceGroundPatchKind(tx, ty, sim.worldSeed, info) !== 'meadow') return;
    const sx = snap(tx * TILE_SIZE - camX);
    const sy = snap(ty * TILE_SIZE - camY);
    ctx.fillStyle = BIOME_PALETTES[info.biome].groundTrimmed;
    ctx.fillRect(sx, sy, TILE_SIZE, TILE_SIZE);
  });

  // Dynamic per-frame water shimmer/reeds/lilypads (chunk-indexed to skip all non-water tiles)
  const minChunkX = minTx >> 4;
  const maxChunkX = maxTx >> 4;
  const minChunkY = minTy >> 4;
  const maxChunkY = maxTy >> 4;
  for (let cy = minChunkY; cy <= maxChunkY; cy++) {
    for (let cx = minChunkX; cx <= maxChunkX; cx++) {
      const meta = getSurfaceChunkMeta(sim, cx, cy);
      const wtList = meta.waterTiles;
      for (let i = 0; i < wtList.length; i++) {
        const wt = wtList[i];
        const tx = wt.tx;
        const ty = wt.ty;
        if (tx < minTx || tx > maxTx || ty < minTy || ty > maxTy) continue;

        const sx = snap(tx * TILE_SIZE - camX);
        const sy = snap(ty * TILE_SIZE - camY);
        const wave = snap(Math.sin(sim.time * 2.4 + ty * 0.7 + tx * 0.3) + 1);
        ctx.fillStyle = wt.waterHighlight;
        ctx.fillRect(sx + 1 + wave, sy + 2, 3, 1);
        ctx.fillRect(sx + 4 - wave, sy + 6, 2, 1);

        if (wt.isShoreEdge && wt.shoreHash > 0.78) {
          const sway = Math.round(Math.sin(sim.time * 2.2 + tx) * 1);
          const rx = sx + (wt.reedWest ? 2 : 5);
          const ry = sy + 6;
          ctx.fillStyle = '#366e35';
          ctx.fillRect(rx, ry - 3, 1, 4);
          ctx.fillRect(rx + 2, ry - 2, 1, 3);
          ctx.fillStyle = '#5da64b';
          ctx.fillRect(rx + sway, ry - 5, 1, 2);
          ctx.fillRect(rx + 2 + sway, ry - 4, 1, 2);
          if (wt.shoreHash > 0.9) {
            ctx.fillStyle = '#693d24';
            ctx.fillRect(rx + sway, ry - 6, 2, 1);
          }
        } else if (!wt.isShoreEdge && wt.shoreHash > 0.91) {
          const bob = Math.round(Math.sin(sim.time * 1.6 + tx * 2 + ty) * 0.6);
          ctx.fillStyle = '#387d3c';
          ctx.fillRect(sx + 1, sy + 2 + bob, 5, 4);
          ctx.fillStyle = '#5bb352';
          ctx.fillRect(sx + 2, sy + 2 + bob, 3, 2);
          if (wt.shoreHash > 0.96) {
            ctx.fillStyle = '#ff9ec4';
            ctx.fillRect(sx + 3, sy + 2 + bob, 2, 1);
          }
        }
      }
    }
  }
}

export function getMineChunkMeta(sim: GameSimulation, cx: number, cy: number): MineChunkMeta {
  const cKey = packChunkKey(cx, cy);
  const cached = mineChunkMetaCache.get(cKey);
  if (cached) {
    return cached;
  }
  const layout = sim.activeMineLayout!;
  const waterTiles: Array<{ tx: number; ty: number }> = [];
  const exposedRocks: MineExposedRockEntry[] = [];
  const startTx = cx * TERRAIN_CHUNK_TILES;
  const startTy = cy * TERRAIN_CHUNK_TILES;
  const endTx = startTx + TERRAIN_CHUNK_TILES - 1;
  const endTy = startTy + TERRAIN_CHUNK_TILES - 1;

  for (let ty = startTy; ty <= endTy; ty++) {
    for (let tx = startTx; tx <= endTx; tx++) {
      const tile = getMineTileAt(tx, ty, layout, sim.carvedSoftRocks);
      if (tile === 'cave_water') {
        waterTiles.push({ tx, ty });
      } else if (tile === 'soft_rock') {
        const openN = getMineTileAt(tx, ty - 1, layout, sim.carvedSoftRocks) !== 'soft_rock' ? 1 : 0;
        const openS = getMineTileAt(tx, ty + 1, layout, sim.carvedSoftRocks) !== 'soft_rock' ? 2 : 0;
        const openW = getMineTileAt(tx - 1, ty, layout, sim.carvedSoftRocks) !== 'soft_rock' ? 4 : 0;
        const openE = getMineTileAt(tx + 1, ty, layout, sim.carvedSoftRocks) !== 'soft_rock' ? 8 : 0;
        const openMask = openN | openS | openW | openE;
        if (openMask !== 0) {
          exposedRocks.push({ tx, ty, key: tileKey(tx, ty), openMask });
        }
      }
    }
  }

  if (mineChunkMetaCache.size >= TERRAIN_CHUNK_LIMIT * 2) {
    mineChunkMetaCache.clear();
  }
  const meta: MineChunkMeta = { waterTiles, exposedRocks };
  mineChunkMetaCache.set(cKey, meta);
  return meta;
}

function drawMineTerrainTiles(
  ctx: CanvasRenderingContext2D,
  sim: GameSimulation,
  camX: number,
  camY: number,
): void {
  const layout = sim.activeMineLayout;
  if (!layout) return;

  blitTerrainChunks(ctx, sim, camX, camY, 'mine');

  // Dynamic per-frame subterranean water shimmer (chunk-indexed to skip non-water tiles)
  const minTx = Math.floor(camX / TILE_SIZE) - 1;
  const maxTx = Math.floor((camX + WORLD_WIDTH) / TILE_SIZE) + 1;
  const minTy = Math.floor(camY / TILE_SIZE) - 1;
  const maxTy = Math.floor((camY + WORLD_HEIGHT) / TILE_SIZE) + 1;
  const minChunkX = minTx >> 4;
  const maxChunkX = maxTx >> 4;
  const minChunkY = minTy >> 4;
  const maxChunkY = maxTy >> 4;
  for (let cy = minChunkY; cy <= maxChunkY; cy++) {
    for (let cx = minChunkX; cx <= maxChunkX; cx++) {
      const meta = getMineChunkMeta(sim, cx, cy);
      for (const wt of meta.waterTiles) {
        const tx = wt.tx;
        const ty = wt.ty;
        if (tx < minTx || tx > maxTx || ty < minTy || ty > maxTy) continue;
        const sx = snap(tx * TILE_SIZE - camX);
        const sy = snap(ty * TILE_SIZE - camY);
        const wave = snap(Math.sin(sim.time * 2.2 + ty * 0.75 + tx * 0.35) + 1);
        ctx.fillStyle = '#368ab5';
        ctx.fillRect(sx + 1 + wave, sy + 2, 3, 1);
        ctx.fillStyle = '#62c3df';
        ctx.fillRect(sx + 4 - wave, sy + 5, 2, 1);
      }
    }
  }

  // Dynamic Up & Down Ladders (2-tile visual shaft centered on ladder tile)
  const up = layout.upLadder;
  const upX = snap(up.tx * TILE_SIZE + TILE_SIZE / 2 - camX);
  const upY = snap(up.ty * TILE_SIZE + TILE_SIZE / 2 - camY);
  if (upX >= -20 && upX <= WORLD_WIDTH + 20 && upY >= -20 && upY <= WORLD_HEIGHT + 20) {
    const nearUp =
      Math.hypot(up.tx * TILE_SIZE + TILE_SIZE / 2 - sim.player.x, up.ty * TILE_SIZE + TILE_SIZE / 2 - sim.player.y) <=
      30;
    ctx.fillStyle = nearUp ? '#ffe585' : '#4a5366';
    ctx.fillRect(upX - 7, upY - 7, 14, 14);
    ctx.fillStyle = sim.mineFloor <= 1 ? '#ffd88a' : '#ffaa47';
    ctx.fillRect(upX - 6, upY - 6, 12, 12);
    ctx.fillStyle = '#5c361c';
    ctx.fillRect(upX - 4, upY - 7, 2, 14);
    ctx.fillRect(upX + 2, upY - 7, 2, 14);
    ctx.fillStyle = '#b87642';
    for (let ry = -5; ry <= 4; ry += 3) {
      ctx.fillRect(upX - 3, upY + ry, 6, 2);
    }
  }

  if (layout.downLadder) {
    const down = layout.downLadder;
    const dnX = snap(down.tx * TILE_SIZE + TILE_SIZE / 2 - camX);
    const dnY = snap(down.ty * TILE_SIZE + TILE_SIZE / 2 - camY);
    if (dnX >= -20 && dnX <= WORLD_WIDTH + 20 && dnY >= -20 && dnY <= WORLD_HEIGHT + 20) {
      const nearDown =
        Math.hypot(
          down.tx * TILE_SIZE + TILE_SIZE / 2 - sim.player.x,
          down.ty * TILE_SIZE + TILE_SIZE / 2 - sim.player.y,
        ) <= 30;
      ctx.fillStyle = nearDown ? '#7ee3ff' : '#4a5366';
      ctx.fillRect(dnX - 7, dnY - 7, 14, 14);
      ctx.fillStyle = '#090b12';
      ctx.fillRect(dnX - 6, dnY - 6, 12, 12);
      ctx.fillStyle = '#5c361c';
      ctx.fillRect(dnX - 4, dnY - 5, 2, 11);
      ctx.fillRect(dnX + 2, dnY - 5, 2, 11);
      ctx.fillStyle = '#965d32';
      for (let ry = -4; ry <= 4; ry += 3) {
        ctx.fillRect(dnX - 3, dnY + ry, 6, 1);
      }
    }
  }
}

export function drawMineSurfacePortal(
  ctx: CanvasRenderingContext2D,
  site: WorldSite,
  sim: GameSimulation,
  camX: number,
  camY: number,
): void {
  const cx = snap(site.centerTx * TILE_SIZE + TILE_SIZE / 2 - camX);
  const cy = snap(site.centerTy * TILE_SIZE + TILE_SIZE / 2 - camY);
  if (cx < -48 || cx > WORLD_WIDTH + 48 || cy < -48 || cy > WORLD_HEIGHT + 48) return;

  const nearPortal =
    Math.hypot(
      site.centerTx * TILE_SIZE + TILE_SIZE / 2 - sim.player.x,
      site.centerTy * TILE_SIZE + TILE_SIZE / 2 + 2 - sim.player.y,
    ) <= 38;

  // Rocky cliff mound behind & around the entrance
  ctx.fillStyle = 'rgba(15, 20, 18, 0.32)';
  ctx.fillRect(cx - 25, cy + 2, 50, 7);

  ctx.fillStyle = '#2d333d';
  ctx.fillRect(cx - 24, cy - 22, 48, 28);
  ctx.fillStyle = '#4f5866';
  ctx.fillRect(cx - 22, cy - 24, 44, 28);
  ctx.fillStyle = '#6c7787';
  ctx.fillRect(cx - 18, cy - 26, 36, 10);

  // Mossy turf top ridge
  ctx.fillStyle = '#3d753b';
  ctx.fillRect(cx - 19, cy - 28, 38, 5);
  ctx.fillStyle = '#67ab56';
  ctx.fillRect(cx - 14, cy - 29, 26, 3);

  // Dark cave archway
  ctx.fillStyle = '#090b12';
  ctx.fillRect(cx - 9, cy - 12, 18, 17);
  ctx.fillStyle = '#141824';
  ctx.fillRect(cx - 7, cy - 14, 14, 3);

  // Sturdy oak timber frame beams
  ctx.fillStyle = nearPortal ? '#ffe68a' : '#2b1b10';
  ctx.fillRect(cx - 12, cy - 16, 4, 21);
  ctx.fillRect(cx + 8, cy - 16, 4, 21);
  ctx.fillRect(cx - 13, cy - 17, 26, 4);

  ctx.fillStyle = '#85502c';
  ctx.fillRect(cx - 11, cy - 15, 2, 19);
  ctx.fillRect(cx + 9, cy - 15, 2, 19);
  ctx.fillRect(cx - 12, cy - 16, 24, 2);

  // Rails continuing slightly into mouth (aligned with cx - 3 and cx + 1)
  ctx.fillStyle = '#8f9cab';
  ctx.fillRect(cx - 3, cy - 2, 2, 7);
  ctx.fillRect(cx + 1, cy - 2, 2, 7);

  // Hanging lantern on right beam
  const pulse = Math.sin(sim.time * 8 + site.regionX) > 0 ? 1 : 0;
  ctx.fillStyle = '#2b1b10';
  ctx.fillRect(cx + 11, cy - 12, 4, 5);
  ctx.fillStyle = '#ffaa3b';
  ctx.fillRect(cx + 12, cy - 11, 2, 3);
  ctx.fillStyle = pulse ? '#fff8c4' : '#ffe073';
  ctx.fillRect(cx + 12, cy - 10, 2, 2);
}

export function drawSoftRock(
  ctx: CanvasRenderingContext2D,
  rock: MineSoftRock,
  sim: GameSimulation,
  camX: number,
  camY: number,
  openMask?: number,
): void {
  const sx = snap(rock.tx * TILE_SIZE - camX);
  const sy = snap(rock.ty * TILE_SIZE - camY);
  if (sx < -16 || sx > WORLD_WIDTH + 16 || sy < -16 || sy > WORLD_HEIGHT + 16) return;

  const layout = sim.activeMineLayout;
  const openN =
    openMask !== undefined
      ? (openMask & 1) !== 0
      : layout
        ? getMineTileAt(rock.tx, rock.ty - 1, layout, sim.carvedSoftRocks) !== 'soft_rock'
        : true;
  const openS =
    openMask !== undefined
      ? (openMask & 2) !== 0
      : layout
        ? getMineTileAt(rock.tx, rock.ty + 1, layout, sim.carvedSoftRocks) !== 'soft_rock'
        : true;
  const openW =
    openMask !== undefined
      ? (openMask & 4) !== 0
      : layout
        ? getMineTileAt(rock.tx - 1, rock.ty, layout, sim.carvedSoftRocks) !== 'soft_rock'
        : true;
  const openE =
    openMask !== undefined
      ? (openMask & 8) !== 0
      : layout
        ? getMineTileAt(rock.tx + 1, rock.ty, layout, sim.carvedSoftRocks) !== 'soft_rock'
        : true;

  const flash = rock.hitFlash > 0;
  const toneShift = ((rock.tx * 7 + rock.ty * 13) & 3) === 0;
  const ore = rock.oreKind ?? 'stone';
  const rockPal =
    rock.rockKind && rock.rockKind !== 'stone'
      ? STONE_ROCK_BY_ID[rock.rockKind]?.palette
      : undefined;

  const topY = openN ? sy - 2 : sy;
  const fullH = openN ? TILE_SIZE + 2 : TILE_SIZE;
  ctx.fillStyle = flash
    ? '#fff6cc'
    : rockPal
      ? (toneShift ? rockPal.dark : rockPal.bark)
      : (toneShift ? '#4a556a' : '#535f75');
  ctx.fillRect(sx, topY, TILE_SIZE, fullH);

  if (!flash) {
    if (openN) {
      ctx.fillStyle = rockPal ? rockPal.border : '#252b38';
      ctx.fillRect(sx, sy - 2, TILE_SIZE, 1);
      ctx.fillStyle = isGemOre(ore) ? '#6585a3' : rockPal ? rockPal.mid : '#73829c';
      ctx.fillRect(sx + (openW ? 1 : 0), sy - 1, TILE_SIZE - (openW ? 1 : 0) - (openE ? 1 : 0), 2);
    }
    if (openS) {
      // Raised cliff face skirt overlooking open cave floor
      ctx.fillStyle = rockPal ? rockPal.border : '#384152';
      ctx.fillRect(sx, sy + TILE_SIZE - 3, TILE_SIZE, 2);
      ctx.fillStyle = '#181c26';
      ctx.fillRect(sx, sy + TILE_SIZE - 1, TILE_SIZE, 1);
    }
    if (openW) {
      ctx.fillStyle = rockPal ? rockPal.border : '#252b38';
      ctx.fillRect(sx, topY, 1, fullH);
    }
    if (openE) {
      ctx.fillStyle = rockPal ? rockPal.border : '#252b38';
      ctx.fillRect(sx + TILE_SIZE - 1, topY, 1, fullH);
    }

    // Craggy rock seams
    ctx.fillStyle = rockPal ? rockPal.border : '#31394a';
    ctx.fillRect(sx + 2, sy + 2, 1, 2);
    ctx.fillRect(sx + 5, sy + 3, 1, 2);

    if (ore === 'coal') {
      ctx.fillStyle = '#151821';
      ctx.fillRect(sx + 2, sy + 1, 2, 2);
      ctx.fillRect(sx + 4, sy + 4, 3, 2);
      ctx.fillStyle = '#3b4457';
      ctx.fillRect(sx + 4, sy + 4, 1, 1);
    } else if (ore === 'clay') {
      ctx.fillStyle = '#b85432';
      ctx.fillRect(sx + 1, sy + 2, 3, 2);
      ctx.fillRect(sx + 4, sy + 4, 3, 2);
      ctx.fillStyle = '#e38d64';
      ctx.fillRect(sx + 2, sy + 2, 1, 1);
      ctx.fillRect(sx + 5, sy + 4, 1, 1);
    } else if (ore === 'fossil') {
      ctx.fillStyle = '#d4c7a5';
      ctx.fillRect(sx + 2, sy + 2, 4, 3);
      ctx.fillStyle = '#fff7e0';
      ctx.fillRect(sx + 2, sy + 2, 2, 1);
      ctx.fillRect(sx + 4, sy + 3, 1, 2);
    } else if (ore === 'amber') {
      ctx.fillStyle = '#d98014';
      ctx.fillRect(sx + 1, sy + 2, 3, 2);
      ctx.fillRect(sx + 5, sy + 4, 2, 2);
      ctx.fillStyle = '#ffdf70';
      ctx.fillRect(sx + 2, sy + 2, 1, 1);
      ctx.fillRect(sx + 5, sy + 4, 1, 1);
    } else if (ore === 'geode') {
      ctx.fillStyle = '#4f2c73';
      ctx.fillRect(sx + 2, sy + 2, 4, 4);
      ctx.fillStyle = '#c48aff';
      ctx.fillRect(sx + 3, sy + 3, 2, 2);
      ctx.fillStyle = '#f2d9ff';
      ctx.fillRect(sx + 3, sy + 3, 1, 1);
    } else if (isGemOre(ore)) {
      const gv = GEM_ORE_VISUALS[ore];
      ctx.fillStyle = gv.main;
      ctx.fillRect(sx + 2, sy + 1, 2, 3);
      ctx.fillRect(sx + 5, sy + 3, 2, 3);
      ctx.fillStyle = gv.light;
      ctx.fillRect(sx + 2, sy + 1, 1, 2);
      ctx.fillRect(sx + 5, sy + 3, 1, 1);
    } else {
      const mv = METAL_ORE_VISUALS[ore];
      if (mv) {
        ctx.fillStyle = mv.main;
        ctx.fillRect(sx + 1, sy + 2, 2, 2);
        ctx.fillRect(sx + 4, sy + 4, 3, 2);
        ctx.fillStyle = mv.light;
        ctx.fillRect(sx + 2, sy + 2, 1, 1);
        ctx.fillRect(sx + 5, sy + 4, 1, 1);
      } else {
        ctx.fillStyle = rockPal ? rockPal.light : '#6b778f';
        ctx.fillRect(sx + 1, sy + 5, 1, 1);
        ctx.fillRect(sx + 6, sy + 2, 1, 1);
      }
    }
  }

  if (rock.hp < rock.maxHp) {
    const ratio = Math.max(0, rock.hp / rock.maxHp);
    ctx.fillStyle = 'rgba(20, 14, 10, 0.88)';
    ctx.fillRect(sx, sy - 5, TILE_SIZE, 2);
    ctx.fillStyle = '#ffd15c';
    ctx.fillRect(sx + 1, sy - 4, Math.max(1, Math.round((TILE_SIZE - 2) * ratio)), 1);
  }
}

function drawGuideTileList(
  ctx: CanvasRenderingContext2D,
  sim: GameSimulation,
  tiles: Array<{ tx: number; ty: number; itemId: ItemId; rotation: number }>,
  camX: number,
  camY: number,
  isActiveDrag: boolean,
  isTouch = false,
): void {
  if (tiles.length === 0) return;
  const pulse = 0.72 + Math.sin(sim.time * 6) * 0.16;

  for (let i = 0; i < tiles.length; i++) {
    const g = tiles[i];
    const check = isValidPlacementAtTile(sim, g.itemId, g.tx, g.ty, g.rotation);
    const sx = snap(g.tx * TILE_SIZE - camX);
    const sy = snap(g.ty * TILE_SIZE - camY);
    const pw = check.w * TILE_SIZE;
    const ph = check.h * TILE_SIZE;
    const cx = (g.tx + check.w / 2) * TILE_SIZE;
    const cy = (g.ty + check.h / 2) * TILE_SIZE;
    const inRange = Math.hypot(cx - sim.player.x, cy - sim.player.y) <= BUILD_RANGE_PX;

    let fill = `rgba(124, 242, 255, ${(isActiveDrag ? 0.26 : 0.18) * pulse})`;
    let stroke = '#7cf2ff';
    if (!check.valid) {
      fill = 'rgba(255, 118, 118, 0.2)';
      stroke = '#ff8787';
    } else if (!inRange) {
      fill = `rgba(255, 214, 102, ${(isActiveDrag ? 0.2 : 0.14) * pulse})`;
      stroke = '#ffd86b';
    }

    ctx.fillStyle = fill;
    ctx.fillRect(sx, sy, pw, ph);
    ctx.fillStyle = stroke;
    // Crisp corner brackets on each guide tile
    ctx.fillRect(sx, sy, 3, 1);
    ctx.fillRect(sx, sy, 1, 3);
    ctx.fillRect(sx + pw - 3, sy, 3, 1);
    ctx.fillRect(sx + pw - 1, sy, 1, 3);
    ctx.fillRect(sx, sy + ph - 1, 3, 1);
    ctx.fillRect(sx, sy + ph - 3, 1, 3);
    ctx.fillRect(sx + pw - 3, sy + ph - 1, 3, 1);
    ctx.fillRect(sx + pw - 1, sy + ph - 3, 1, 3);
  }

  // Count + stock badge above the last guide tile (lifted clear of fingertip on touch drag)
  if (tiles.length > 1) {
    const last = tiles[tiles.length - 1];
    const lastDef = ITEM_DEFINITIONS[last.itemId];
    const stock = lastDef?.toolKind === 'hoe' ? tiles.length : getCarryItemStock(sim, last.itemId);
    const shortOnStock = stock < tiles.length;
    const lx = snap(last.tx * TILE_SIZE - camX + TILE_SIZE / 2);
    const tileTopY = snap(last.ty * TILE_SIZE - camY);
    const ly = isActiveDrag && isTouch ? tileTopY - 17 : tileTopY - 9;
    const label = shortOnStock ? `${tiles.length}/${stock}` : `${tiles.length}`;
    ctx.font = 'bold 6px monospace';
    const tw = Math.max(10, label.length * 4 + 4);
    if (isActiveDrag && isTouch) {
      ctx.fillStyle = shortOnStock ? 'rgba(255, 165, 128, 0.78)' : 'rgba(124, 242, 255, 0.78)';
      ctx.fillRect(lx, ly + 3, 1, tileTopY - (ly + 3));
    }
    ctx.fillStyle = 'rgba(34, 22, 14, 0.92)';
    ctx.fillRect(lx - tw / 2, ly - 5, tw, 8);
    ctx.strokeStyle = shortOnStock ? '#ff9d78' : isActiveDrag ? '#7cf2ff' : '#ffd86b';
    ctx.lineWidth = 1;
    ctx.strokeRect(lx - tw / 2 + 0.5, ly - 4.5, tw - 1, 7);
    ctx.fillStyle = shortOnStock ? '#ffd6c2' : '#fff6d6';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, lx, ly - 0.5);
  }
}

function drawPlacementPreview(
  ctx: CanvasRenderingContext2D,
  sim: GameSimulation,
  camX: number,
  camY: number,
  hoverTile?: { tx: number; ty: number } | null,
  touchSmart = false,
): void {
  const preview = getActionTargetPreview(sim, hoverTile, touchSmart);
  const selected = sim.player.hotbar[sim.player.activeHotbarIndex];
  const def = selected ? ITEM_DEFINITIONS[selected.itemId] : null;
  const isBuildHeld =
    def && (def.category === 'placeable' || def.category === 'seed' || def.toolKind === 'hoe');

  ctx.save();

  // Subtle build-range perimeter ring when Build Mode is ON or actively holding a buildable
  if (sim.buildMode || isBuildHeld) {
    const px = snap(sim.player.x - camX);
    const py = snap(sim.player.y - camY);
    ctx.save();
    ctx.strokeStyle =
      sim.buildMode && sim.buildEraseMode
        ? 'rgba(255, 178, 138, 0.36)'
        : sim.buildMode
          ? 'rgba(124, 242, 255, 0.34)'
          : 'rgba(255, 242, 190, 0.18)';
    ctx.lineWidth = 1;
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    ctx.arc(px, py, BUILD_RANGE_PX, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Draw persistent auto-build Guide Line & active Drag Guide Line
  if (sim.buildGuide.length > 0) {
    drawGuideTileList(ctx, sim, sim.buildGuide, camX, camY, false, touchSmart);
  }
  if (sim.buildDragPreview.length > 1) {
    drawGuideTileList(ctx, sim, sim.buildDragPreview, camX, camY, true, touchSmart);
  }

  if (!preview) {
    ctx.restore();
    return;
  }

  const sx = snap(preview.tx * TILE_SIZE - camX);
  const sy = snap(preview.ty * TILE_SIZE - camY);
  const pw = preview.w * TILE_SIZE;
  const ph = preview.h * TILE_SIZE;

  // Faint 5x5 alignment grid around target when constructing or farming
  if (preview.mode === 'place' || preview.mode === 'farm' || sim.buildMode) {
    ctx.fillStyle = sim.buildMode ? 'rgba(145, 235, 255, 0.14)' : 'rgba(255, 245, 200, 0.11)';
    for (let gx = -2; gx <= 3; gx++) {
      const lx = sx + gx * TILE_SIZE;
      ctx.fillRect(lx, sy - 2 * TILE_SIZE, 1, 5 * TILE_SIZE);
    }
    for (let gy = -2; gy <= 3; gy++) {
      const ly = sy + gy * TILE_SIZE;
      ctx.fillRect(sx - 2 * TILE_SIZE, ly, 5 * TILE_SIZE, 1);
    }
  }

  if (preview.mode === 'hammer_floor') {
    ctx.fillStyle = preview.valid ? 'rgba(92, 224, 255, 0.25)' : 'rgba(235, 90, 90, 0.16)';
    ctx.fillRect(sx, sy, pw, ph);
    ctx.strokeStyle = preview.valid ? '#8cf0ff' : '#ff8c8c';
  } else if (preview.mode === 'shovel_dig') {
    ctx.fillStyle = preview.valid ? 'rgba(242, 184, 109, 0.25)' : 'rgba(235, 90, 90, 0.18)';
    ctx.fillRect(sx, sy, pw, ph);
    ctx.strokeStyle = preview.valid ? '#f2b86d' : '#ff8c8c';
  } else if (preview.mode === 'pick_structure' || preview.mode === 'pick_rock') {
    ctx.fillStyle = preview.valid ? 'rgba(255, 200, 75, 0.24)' : 'rgba(235, 90, 90, 0.18)';
    ctx.fillRect(sx, sy, pw, ph);
    ctx.strokeStyle = preview.valid ? '#ffe073' : '#ff8c8c';
  } else if (preview.mode === 'axe_tree') {
    ctx.fillStyle = preview.valid ? 'rgba(255, 196, 92, 0.22)' : 'rgba(235, 90, 90, 0.18)';
    ctx.fillRect(sx, sy, pw, ph);
    ctx.strokeStyle = preview.valid ? '#ffcf70' : '#ff8c8c';
  } else {
    ctx.fillStyle = preview.valid ? 'rgba(130, 235, 110, 0.24)' : 'rgba(235, 90, 90, 0.26)';
    ctx.fillRect(sx, sy, pw, ph);
    ctx.strokeStyle = preview.valid ? '#b7ff9e' : '#ff8c8c';
  }

  // Translucent ghost sprite silhouette for structure placement or boat placement so orientation is crystal clear
  if (preview.mode === 'place' && sim.buildDragPreview.length <= 1) {
    if (selected?.itemId === 'wood_boat') {
      ctx.save();
      ctx.globalAlpha = preview.valid ? 0.62 : 0.36;
      const ghostBoat: BoatEntity = {
        id: '__ghost_boat__',
        x: (preview.tx + 0.5) * TILE_SIZE,
        y: (preview.ty + 0.5) * TILE_SIZE,
        facingAngle: sim.player.facingAngle,
        hitFlash: 0,
      };
      drawBoat(ctx, ghostBoat, sim, false, camX, camY);
      ctx.restore();
    } else if (def?.placeKind) {
      ctx.save();
      ctx.globalAlpha = preview.valid ? 0.58 : 0.34;
      const ghostStruct: PlacedStructure = {
        id: '__ghost__',
        tx: preview.tx,
        ty: preview.ty,
        x: (preview.tx + preview.w / 2) * TILE_SIZE,
        y: (preview.ty + preview.h / 2) * TILE_SIZE,
        kind: def.placeKind,
        hp: 10,
        maxHp: 10,
        blocksMovement: Boolean(def.blocksMovement),
        hitFlash: 0,
        rotation: preview.rotation ?? 0,
        widthTiles: preview.w,
        heightTiles: preview.h,
        lightRadius: 0,
      };
      drawPlacedStructure(ctx, ghostStruct, sim, camX, camY);

      // Clear fence-alignment ticks when placing a door/gate so auto-rotation & fence snap are unmistakable
      if (isGateStructureKind(def.placeKind) && preview.valid) {
        const rot = preview.rotation ?? 0;
        ctx.globalAlpha = 0.85;
        ctx.fillStyle = '#ffe680';
        if (rot % 2 === 0) {
          // Horizontal gate connects left <-> right fences
          const cy = sy + Math.floor(ph / 2) - 1;
          ctx.fillRect(sx - 3, cy, 3, 2);
          ctx.fillRect(sx + pw, cy, 3, 2);
        } else {
          // Vertical gate connects up <-> down fences
          const cx = sx + Math.floor(pw / 2) - 1;
          ctx.fillRect(cx, sy - 3, 2, 3);
          ctx.fillRect(cx, sy + ph, 2, 3);
        }
      }
      ctx.restore();
    }
  }

  if (preview.w > 1 || preview.h > 1) {
    ctx.fillStyle =
      preview.mode === 'pick_structure'
        ? 'rgba(255, 224, 115, 0.22)'
        : preview.valid
          ? 'rgba(183, 255, 158, 0.28)'
          : 'rgba(255, 140, 140, 0.28)';
    for (let gx = 1; gx < preview.w; gx++) {
      ctx.fillRect(sx + gx * TILE_SIZE, sy + 1, 1, ph - 2);
    }
    for (let gy = 1; gy < preview.h; gy++) {
      ctx.fillRect(sx + 1, sy + gy * TILE_SIZE, pw - 2, 1);
    }
  }

  ctx.lineWidth = 1;
  ctx.strokeRect(sx + 0.5, sy + 0.5, pw - 1, ph - 1);

  // Terraria-style Smart Cursor corner snap brackets when auto-aim is engaged
  if (sim.smartCursor && preview.valid) {
    const pulse = Math.round(Math.sin(sim.time * 7) * 0.5 + 0.5);
    ctx.fillStyle =
      preview.mode === 'hammer_floor'
        ? '#d4fbff'
        : preview.mode === 'shovel_dig'
          ? '#ffe2b3'
          : preview.mode === 'pick_structure' || preview.mode === 'pick_rock' || preview.mode === 'axe_tree'
            ? '#fff3ad'
            : '#f0ffba';
    const o = 1 + pulse;
    ctx.fillRect(sx - o, sy - o, 2, 1);
    ctx.fillRect(sx - o, sy - o, 1, 2);
    ctx.fillRect(sx + pw + o - 2, sy - o, 2, 1);
    ctx.fillRect(sx + pw + o - 1, sy - o, 1, 2);
    ctx.fillRect(sx - o, sy + ph + o - 1, 2, 1);
    ctx.fillRect(sx - o, sy + ph + o - 2, 1, 2);
    ctx.fillRect(sx + pw + o - 2, sy + ph + o - 1, 2, 1);
    ctx.fillRect(sx + pw + o - 1, sy + ph + o - 2, 1, 2);
  }

  if (preview.valid && (preview.mode === 'pick_rock' || preview.mode === 'axe_tree' || preview.mode === 'pick_structure')) {
    let ratio = 1;
    if (preview.mode === 'pick_rock') {
      const stone = tileMapGet(sim.stonesByTile, preview.tx, preview.ty);
      const soft = sim.activeZone === 'mine' ? tileMapGet(sim.softRocksByTile, preview.tx, preview.ty) : undefined;
      if (stone && !stone.depleted && stone.maxHp > 0) ratio = stone.hp / stone.maxHp;
      else if (soft && soft.maxHp > 0) ratio = soft.hp / soft.maxHp;
    } else if (preview.mode === 'axe_tree') {
      const tree = tileMapGet(sim.treesByTile, preview.tx, preview.ty);
      if (tree && !tree.chopped && tree.maxHp > 0) ratio = tree.hp / tree.maxHp;
    } else if (preview.mode === 'pick_structure') {
      const st = tileMapGet(sim.structuresByTile, preview.tx, preview.ty);
      if (st && st.maxHp > 0 && st.kind !== 'primordial_stone') ratio = st.hp / st.maxHp;
    }
    if (ratio < 0.999 && ratio > 0) {
      const barW = Math.max(6, pw);
      const fillW = Math.max(1, Math.round(barW * ratio));
      ctx.fillStyle = '#1b120c';
      ctx.fillRect(sx, sy + ph + 1, barW, 2);
      ctx.fillStyle = '#ffe073';
      ctx.fillRect(sx, sy + ph + 1, fillW, 1);
    }
  }
  ctx.restore();
}

export function drawFarmCrop(
  ctx: CanvasRenderingContext2D,
  plot: FarmPlot,
  time: number,
  camX: number,
  camY: number,
): void {
  if (!plot.cropKind) return;
  const sx = snap(plot.tx * TILE_SIZE + TILE_SIZE / 2 - camX);
  const sy = snap(plot.ty * TILE_SIZE + TILE_SIZE / 2 - camY);
  if (sx < -12 || sx > WORLD_WIDTH + 12 || sy < -12 || sy > WORLD_HEIGHT + 12) return;

  const sway = Math.round(Math.sin(time * 2.2 + plot.tx * 0.8) * (plot.stage >= 2 ? 1 : 0));

  if (plot.stage === 0) {
    ctx.fillStyle =
      plot.cropKind === 'pumpkin'
        ? '#ffe099'
        : plot.cropKind === 'strawberry'
          ? '#ffb3c4'
          : plot.cropKind === 'tomato'
            ? '#ff9d85'
            : plot.cropKind === 'corn'
              ? '#ffe46b'
              : '#d6b66b';
    ctx.fillRect(sx - 2, sy - 1, 1, 1);
    ctx.fillRect(sx + 1, sy + 1, 1, 1);
    ctx.fillRect(sx - 1, sy + 2, 1, 1);
    return;
  }

  if (plot.stage === 1) {
    ctx.fillStyle = '#4da644';
    ctx.fillRect(sx - 2, sy - 1, 1, 3);
    ctx.fillRect(sx + 1, sy - 1, 1, 2);
    ctx.fillStyle = '#8ce86b';
    ctx.fillRect(sx - 3, sy - 2, 2, 1);
    ctx.fillRect(sx + 1, sy - 2, 2, 1);
    return;
  }

  const isRipe = plot.stage >= 3;
  if (plot.cropKind === 'wheat') {
    const stalkColor = isRipe ? '#c99b38' : '#58a846';
    const headColor = isRipe ? '#ffd954' : '#90d964';
    for (const ox of [-2, 1]) {
      ctx.fillStyle = stalkColor;
      ctx.fillRect(sx + ox, sy - 3, 1, 5);
      ctx.fillStyle = headColor;
      ctx.fillRect(sx + ox + sway - 1, sy - 5, 2, 3);
    }
  } else if (plot.cropKind === 'carrot') {
    ctx.fillStyle = '#3b8c3b';
    ctx.fillRect(sx - 2 + sway, sy - 5, 2, 4);
    ctx.fillRect(sx + 1 + sway, sy - 4, 2, 3);
    ctx.fillStyle = '#74d156';
    ctx.fillRect(sx - 2 + sway, sy - 6, 1, 2);
    ctx.fillRect(sx + 1 + sway, sy - 5, 1, 2);
    if (isRipe) {
      ctx.fillStyle = '#ff7d29';
      ctx.fillRect(sx - 2, sy - 1, 2, 3);
      ctx.fillRect(sx + 1, sy - 1, 2, 3);
      ctx.fillStyle = '#ffb35c';
      ctx.fillRect(sx - 2, sy - 1, 1, 1);
    }
  } else if (plot.cropKind === 'corn') {
    ctx.fillStyle = '#3f8c36';
    ctx.fillRect(sx - 2 + sway, sy - 6, 2, 8);
    ctx.fillRect(sx + 1 + sway, sy - 5, 1, 7);
    ctx.fillStyle = '#6ec752';
    ctx.fillRect(sx - 4 + sway, sy - 4, 2, 1);
    ctx.fillRect(sx + 2 + sway, sy - 3, 2, 1);
    if (isRipe) {
      ctx.fillStyle = '#ffd942';
      ctx.fillRect(sx - 3 + sway, sy - 5, 2, 3);
      ctx.fillRect(sx + 1 + sway, sy - 4, 2, 3);
      ctx.fillStyle = '#fff399';
      ctx.fillRect(sx - 3 + sway, sy - 5, 1, 1);
    }
  } else if (plot.cropKind === 'tomato') {
    ctx.fillStyle = '#2d6e32';
    ctx.fillRect(sx - 3, sy - 4, 6, 5);
    ctx.fillStyle = '#4da644';
    ctx.fillRect(sx - 2 + sway, sy - 6, 5, 4);
    if (isRipe) {
      ctx.fillStyle = '#e8382e';
      ctx.fillRect(sx - 3, sy - 3, 2, 2);
      ctx.fillRect(sx + 1, sy - 4, 2, 2);
      ctx.fillRect(sx - 1, sy - 1, 2, 2);
      ctx.fillStyle = '#ff9d91';
      ctx.fillRect(sx + 1, sy - 4, 1, 1);
    }
  } else if (plot.cropKind === 'potato') {
    ctx.fillStyle = '#408c3a';
    ctx.fillRect(sx - 3 + sway, sy - 5, 6, 3);
    ctx.fillStyle = '#7cd156';
    ctx.fillRect(sx - 2 + sway, sy - 6, 4, 2);
    if (isRipe) {
      ctx.fillStyle = '#9e6b3b';
      ctx.fillRect(sx - 3, sy, 3, 2);
      ctx.fillRect(sx + 1, sy - 1, 3, 2);
      ctx.fillStyle = '#d4a66a';
      ctx.fillRect(sx - 2, sy, 2, 1);
      ctx.fillRect(sx + 1, sy - 1, 2, 1);
    }
  } else if (plot.cropKind === 'strawberry') {
    ctx.fillStyle = '#2c7036';
    ctx.fillRect(sx - 3, sy - 3, 6, 4);
    ctx.fillStyle = '#53b84d';
    ctx.fillRect(sx - 2 + sway, sy - 4, 5, 3);
    if (isRipe) {
      ctx.fillStyle = '#f2305b';
      ctx.fillRect(sx - 3, sy - 1, 2, 2);
      ctx.fillRect(sx + 1, sy - 2, 2, 2);
      ctx.fillStyle = '#ffb3c7';
      ctx.fillRect(sx - 3, sy - 1, 1, 1);
    } else {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(sx - 1, sy - 3, 1, 1);
    }
  } else if (plot.cropKind === 'sugarcane') {
    const caneColor = isRipe ? '#9de364' : '#58a846';
    const nodeColor = isRipe ? '#e3ffba' : '#3a7a32';
    for (const ox of [-2, 1]) {
      ctx.fillStyle = caneColor;
      ctx.fillRect(sx + ox + sway, sy - 6, 2, 8);
      ctx.fillStyle = nodeColor;
      ctx.fillRect(sx + ox + sway, sy - 4, 2, 1);
      ctx.fillRect(sx + ox + sway, sy - 1, 2, 1);
    }
  } else {
    ctx.fillStyle = '#3c7d36';
    ctx.fillRect(sx - 3, sy - 2, 6, 3);
    if (plot.stage === 2) {
      ctx.fillStyle = '#73ba4c';
      ctx.fillRect(sx - 2, sy - 4, 4, 4);
    } else {
      ctx.fillStyle = '#993d12';
      ctx.fillRect(sx - 3, sy - 4, 7, 6);
      ctx.fillStyle = '#eb7724';
      ctx.fillRect(sx - 2, sy - 3, 5, 4);
      ctx.fillStyle = '#ffa845';
      ctx.fillRect(sx - 1, sy - 3, 2, 3);
      ctx.fillStyle = '#477832';
      ctx.fillRect(sx, sy - 5, 1, 2);
    }
  }

  if (plot.stage >= 3 && Math.sin(time * 5 + plot.tx * 2 + plot.ty) > 0.65) {
    ctx.fillStyle = '#fff9bd';
    ctx.fillRect(sx + 2, sy - 7, 1, 1);
  }
}

export function isFenceConnectable(st: PlacedStructure | null | undefined): boolean {
  if (!st) return false;
  return (
    isFenceStructureKind(st.kind) ||
    isGateStructureKind(st.kind) ||
    isWallStructureKind(st.kind) ||
    isPillarStructureKind(st.kind)
  );
}

export function isWoodWallFamilyKind(kind: PlacedStructure['kind'] | undefined): boolean {
  if (!kind) return false;
  if (
    kind === 'wood_wall' ||
    kind === 'stone_wall' ||
    kind === 'silver_wall' ||
    kind === 'gold_wall' ||
    kind === 'mossy_wall' ||
    kind === 'brick_wall' ||
    kind === 'terracotta_wall'
  ) {
    return true;
  }
  const arch = getMaterialStructureMeta(kind)?.archetype;
  return arch === 'wall' || arch === 'brick_wall';
}

function drawPalettedMaterialStructure(
  ctx: CanvasRenderingContext2D,
  st: PlacedStructure,
  meta: MaterialStructureMeta,
  sim: GameSimulation,
  sx: number,
  sy: number,
  fpW: number,
  flash: boolean,
): void {
  const pal = meta.palette;
  const rot = (st.rotation ?? 0) % 4;
  const isStoneMat = meta.materialGroup === 'stone';

  if (meta.archetype === 'wall' || meta.archetype === 'brick_wall') {
    const isMatch = (tx: number, ty: number) =>
      isWoodWallFamilyKind(getStructureAtTileFromMap(sim.structuresByTile, tx, ty)?.kind);
    const connL = isMatch(st.tx - 1, st.ty);
    const connR = isMatch(st.tx + 1, st.ty);
    const connU = isMatch(st.tx, st.ty - 1);
    const connD = isMatch(st.tx, st.ty + 1);
    const connUL = isMatch(st.tx - 1, st.ty - 1);
    const connUR = isMatch(st.tx + 1, st.ty - 1);
    const ix = connL ? sx - 4 : sx - 3;
    const iw = TILE_SIZE - (connL ? 0 : 1) - (connR ? 0 : 1);

    if (!connD) {
      ctx.fillStyle = 'rgba(18, 26, 16, 0.26)';
      ctx.fillRect(sx - 4, sy + 3, TILE_SIZE, 2);
    }
    ctx.fillStyle = pal.border;
    if (!connU) ctx.fillRect(sx - 4, sy - 9, TILE_SIZE, 1);
    if (!connD) ctx.fillRect(sx - 4, sy + 3, TILE_SIZE, 1);
    if (!connL) ctx.fillRect(sx - 4, sy - 9, 1, 13);
    if (!connR) ctx.fillRect(sx + 3, sy - 9, 1, 13);

    if (connD) {
      ctx.fillStyle = flash ? '#fff6c7' : pal.mid;
      ctx.fillRect(ix, connU ? sy - 9 : sy - 8, iw, connU ? 13 : 12);
      ctx.fillStyle = pal.dark;
      if (meta.archetype === 'brick_wall') {
        ctx.fillRect(ix, sy - 5, iw, 1);
        ctx.fillRect(ix, sy - 1, iw, 1);
      } else {
        ctx.fillRect(sx - 1, connU ? sy - 9 : sy - 7, 1, 4);
        ctx.fillRect(sx + 1, sy - 2, 1, 5);
      }
    } else if (meta.archetype === 'brick_wall') {
      ctx.fillStyle = flash ? '#ffffff' : pal.dark;
      ctx.fillRect(ix, sy - 4, iw, 7);
      ctx.fillStyle = flash ? '#fff6c7' : pal.mid;
      ctx.fillRect(ix, connU ? sy - 9 : sy - 8, iw, connU ? 5 : 4);
      ctx.fillStyle = pal.light;
      ctx.fillRect(ix, connU ? sy - 9 : sy - 8, iw, 1);
      // Staggered running-bond brick seams
      ctx.fillStyle = pal.bark;
      ctx.fillRect(ix, sy - 3, iw, 1);
      ctx.fillRect(ix, sy, iw, 1);
      if ((st.tx & 1) === 0) {
        ctx.fillRect(sx - 1, sy - 3, 1, 3);
        ctx.fillRect(sx + 2, sy, 1, 3);
      } else {
        ctx.fillRect(sx + 1, sy - 3, 1, 3);
        ctx.fillRect(sx - 2, sy, 1, 3);
      }
    } else if (isStoneMat) {
      ctx.fillStyle = flash ? '#ffffff' : pal.dark;
      ctx.fillRect(ix, sy - 4, iw, 7);
      ctx.fillStyle = flash ? '#fff6c7' : pal.mid;
      ctx.fillRect(ix, connU ? sy - 9 : sy - 8, iw, connU ? 5 : 4);
      ctx.fillStyle = pal.light;
      ctx.fillRect(ix, connU ? sy - 9 : sy - 8, iw, 1);
      ctx.fillStyle = pal.bark;
      ctx.fillRect(ix, sy - 3, iw, 1);
      ctx.fillRect((st.tx & 1) === 0 ? sx : sx - 1, sy - 7, 1, 4);
      ctx.fillRect((st.tx & 1) === 0 ? sx - 2 : sx + 1, sy - 2, 1, 5);
    } else {
      ctx.fillStyle = flash ? '#ffffff' : pal.dark;
      ctx.fillRect(ix, sy - 4, iw, 7);
      ctx.fillStyle = flash ? '#fff6c7' : pal.mid;
      ctx.fillRect(ix, connU ? sy - 9 : sy - 8, iw, connU ? 5 : 4);
      ctx.fillStyle = pal.light;
      ctx.fillRect(ix, connU ? sy - 9 : sy - 8, iw, 1);
      ctx.fillStyle = pal.bark;
      ctx.fillRect(ix, sy - 3, iw, 1);
      ctx.fillRect(ix, sy + 1, iw, 1);
    }
    ctx.fillStyle = pal.border;
    if (connU && connL && !connUL) ctx.fillRect(sx - 4, sy - 9, 1, 1);
    if (connU && connR && !connUR) ctx.fillRect(sx + 3, sy - 9, 1, 1);
    return;
  }

  if (meta.archetype === 'fence') {
    const connL = isFenceConnectable(getStructureAtTileFromMap(sim.structuresByTile, st.tx - 1, st.ty));
    const connR = isFenceConnectable(getStructureAtTileFromMap(sim.structuresByTile, st.tx + 1, st.ty));
    const connU = isFenceConnectable(getStructureAtTileFromMap(sim.structuresByTile, st.tx, st.ty - 1));
    const connD = isFenceConnectable(getStructureAtTileFromMap(sim.structuresByTile, st.tx, st.ty + 1));

    ctx.fillStyle = pal.dark;
    if (connL) ctx.fillRect(sx - 4, sy - 3, 4, 2);
    if (connR) ctx.fillRect(sx, sy - 3, 4, 2);
    if (connL) ctx.fillRect(sx - 4, sy, 4, 2);
    if (connR) ctx.fillRect(sx, sy, 4, 2);
    if (connU) ctx.fillRect(sx - 1, sy - 4, 2, 4);
    if (connD) ctx.fillRect(sx - 1, sy, 2, 4);

    ctx.fillStyle = pal.border;
    ctx.fillRect(sx - 2, sy - 6, 4, 9);
    ctx.fillStyle = flash ? '#ffffff' : pal.mid;
    ctx.fillRect(sx - 1, sy - 5, 2, 7);
    ctx.fillStyle = pal.light;
    ctx.fillRect(sx - 1, sy - 5, 2, 2);
    return;
  }

  if (meta.archetype === 'gate') {
    const connL = isFenceConnectable(getStructureAtTileFromMap(sim.structuresByTile, st.tx - 1, st.ty));
    const connR = isFenceConnectable(getStructureAtTileFromMap(sim.structuresByTile, st.tx + 1, st.ty));
    const connU = isFenceConnectable(getStructureAtTileFromMap(sim.structuresByTile, st.tx, st.ty - 1));
    const connD = isFenceConnectable(getStructureAtTileFromMap(sim.structuresByTile, st.tx, st.ty + 1));
    const isVertical =
      (connU || connD) && !(connL || connR)
        ? true
        : (connL || connR) && !(connU || connD)
          ? false
          : rot % 2 === 1;

    if (isVertical) {
      ctx.fillStyle = pal.dark;
      if (connU) ctx.fillRect(sx - 1, sy - 5, 2, 2);
      if (connD) ctx.fillRect(sx - 1, sy + 3, 2, 2);

      ctx.fillStyle = pal.border;
      ctx.fillRect(sx - 2, sy - 5, 4, 3);
      ctx.fillRect(sx - 2, sy + 2, 4, 3);
      ctx.fillStyle = flash ? '#ffffff' : pal.bark;
      ctx.fillRect(sx - 1, sy - 4, 2, 2);
      ctx.fillRect(sx - 1, sy + 2, 2, 2);

      if (st.isOpen) {
        ctx.fillStyle = pal.mid;
        ctx.fillRect(sx - 4, sy - 3, 4, 2);
      } else {
        ctx.fillStyle = pal.dark;
        ctx.fillRect(sx - 1, sy - 2, 3, 4);
        ctx.fillStyle = pal.light;
        ctx.fillRect(sx - 1, sy - 2, 1, 4);
        ctx.fillRect(sx + 1, sy - 2, 1, 4);
        ctx.fillStyle = pal.accent;
        ctx.fillRect(sx, sy - 1, 1, 2);
      }
    } else {
      ctx.fillStyle = pal.border;
      ctx.fillRect(sx - 4, sy - 6, 2, 9);
      ctx.fillRect(sx + 2, sy - 6, 2, 9);
      ctx.fillStyle = flash ? '#ffffff' : pal.bark;
      ctx.fillRect(sx - 4, sy - 5, 1, 7);
      ctx.fillRect(sx + 3, sy - 5, 1, 7);

      if (st.isOpen) {
        ctx.fillStyle = pal.mid;
        ctx.fillRect(sx - 3, sy - 5, 2, 5);
      } else {
        ctx.fillStyle = pal.dark;
        ctx.fillRect(sx - 2, sy - 4, 4, 5);
        ctx.fillStyle = pal.light;
        ctx.fillRect(sx - 2, sy - 3, 4, 1);
        ctx.fillRect(sx - 2, sy - 1, 4, 1);
        ctx.fillStyle = pal.accent;
        ctx.fillRect(sx + 1, sy - 2, 1, 1);
      }
    }
    return;
  }

  if (meta.archetype === 'pillar') {
    ctx.fillStyle = 'rgba(18, 26, 16, 0.3)';
    ctx.fillRect(sx - 4, sy + 2, 8, 3);
    ctx.fillStyle = pal.border;
    ctx.fillRect(sx - 4, sy - 1, 8, 5);
    ctx.fillStyle = flash ? '#ffffff' : pal.dark;
    ctx.fillRect(sx - 3, sy, 6, 3);
    ctx.fillStyle = pal.border;
    ctx.fillRect(sx - 3, sy - 13, 6, 12);
    ctx.fillStyle = flash ? '#ffffff' : pal.mid;
    ctx.fillRect(sx - 2, sy - 12, 4, 11);
    ctx.fillStyle = pal.light;
    ctx.fillRect(sx - 2, sy - 12, 2, 10);
    ctx.fillStyle = pal.border;
    ctx.fillRect(sx - 4, sy - 16, 8, 4);
    ctx.fillStyle = flash ? '#ffffff' : pal.ring;
    ctx.fillRect(sx - 3, sy - 15, 6, 2);
    ctx.fillStyle = pal.accent;
    ctx.fillRect(sx - 3, sy - 13, 6, 1);
    return;
  }

  if (meta.archetype === 'chest') {
    if (fpW === 1) {
      ctx.fillStyle = 'rgba(18, 26, 16, 0.28)';
      ctx.fillRect(sx - 4, sy + 5, 8, 3);
      ctx.fillStyle = pal.border;
      ctx.fillRect(sx - 4, sy - 8, 8, 15);
      ctx.fillStyle = flash ? '#ffffff' : pal.dark;
      ctx.fillRect(sx - 3, sy - 7, 6, 13);
      ctx.fillStyle = flash ? '#fff6c7' : pal.mid;
      ctx.fillRect(sx - 3, sy - 7, 6, 5);
      ctx.fillStyle = pal.bark;
      ctx.fillRect(sx - 3, sy - 2, 6, 1);
      ctx.fillStyle = pal.accent;
      ctx.fillRect(rot === 3 ? sx - 2 : sx, sy - 3, 2, 3);
    } else {
      ctx.fillStyle = 'rgba(18, 26, 16, 0.28)';
      ctx.fillRect(sx - 7, sy + 2, 14, 3);
      ctx.fillStyle = pal.border;
      ctx.fillRect(sx - 7, sy - 6, 14, 10);
      ctx.fillStyle = flash ? '#ffffff' : pal.dark;
      ctx.fillRect(sx - 6, sy - 5, 12, 8);
      ctx.fillStyle = flash ? '#fff6c7' : pal.mid;
      ctx.fillRect(sx - 6, sy - 5, 12, 3);
      ctx.fillStyle = pal.bark;
      ctx.fillRect(sx - 6, sy - 2, 12, 1);
      ctx.fillStyle = pal.accent;
      ctx.fillRect(sx - 1, sy - 3, 2, 3);
    }
    return;
  }

  if (meta.archetype === 'barrel') {
    ctx.fillStyle = 'rgba(18, 26, 16, 0.28)';
    ctx.fillRect(sx - 4, sy + 2, 8, 3);
    ctx.fillStyle = pal.border;
    ctx.fillRect(sx - 4, sy - 7, 8, 10);
    ctx.fillStyle = flash ? '#ffffff' : pal.dark;
    ctx.fillRect(sx - 3, sy - 6, 6, 8);
    ctx.fillStyle = flash ? '#fff6c7' : pal.mid;
    ctx.fillRect(sx - 3, sy - 6, 6, 3);
    ctx.fillStyle = '#4f5761';
    ctx.fillRect(sx - 4, sy - 4, 8, 1);
    ctx.fillRect(sx - 4, sy, 8, 1);
    ctx.fillStyle = pal.light;
    ctx.fillRect(sx - 1, sy - 4, 2, 1);
    return;
  }

  if (meta.archetype === 'wardrobe') {
    if (fpW === 1) {
      ctx.fillStyle = 'rgba(18, 26, 16, 0.28)';
      ctx.fillRect(sx - 4, sy + 5, 8, 3);
      ctx.fillStyle = pal.border;
      ctx.fillRect(sx - 4, sy - 10, 8, 17);
      ctx.fillStyle = flash ? '#ffffff' : pal.mid;
      ctx.fillRect(sx - 3, sy - 9, 6, 15);
      ctx.fillStyle = pal.accent;
      ctx.fillRect(rot === 3 ? sx - 2 : sx + 1, sy - 2, 1, 2);
    } else {
      ctx.fillStyle = 'rgba(18, 26, 16, 0.28)';
      ctx.fillRect(sx - 8, sy + 2, 16, 3);
      ctx.fillStyle = pal.border;
      ctx.fillRect(sx - 7, sy - 10, 14, 14);
      ctx.fillStyle = flash ? '#ffffff' : pal.dark;
      ctx.fillRect(sx - 6, sy - 9, 12, 12);
      ctx.fillStyle = pal.bark;
      ctx.fillRect(sx, sy - 9, 1, 12);
      ctx.fillStyle = flash ? '#fff6c7' : pal.mid;
      ctx.fillRect(sx - 5, sy - 8, 4, 10);
      ctx.fillRect(sx + 2, sy - 8, 3, 10);
      ctx.fillStyle = pal.accent;
      ctx.fillRect(sx - 1, sy - 3, 1, 2);
      ctx.fillRect(sx + 1, sy - 3, 1, 2);
    }
    return;
  }

  if (meta.archetype === 'bookshelf') {
    if (fpW === 1) {
      ctx.fillStyle = 'rgba(18, 26, 16, 0.28)';
      ctx.fillRect(sx - 4, sy + 5, 8, 3);
      ctx.fillStyle = pal.border;
      ctx.fillRect(sx - 4, sy - 9, 8, 16);
      ctx.fillStyle = flash ? '#ffffff' : pal.mid;
      ctx.fillRect(sx - 3, sy - 8, 6, 14);
      ctx.fillStyle = '#c9424b';
      ctx.fillRect(sx - 2, sy - 6, 4, 3);
      ctx.fillStyle = '#387dc4';
      ctx.fillRect(sx - 2, sy - 1, 4, 3);
      ctx.fillStyle = '#e0b341';
      ctx.fillRect(sx - 2, sy + 3, 4, 2);
    } else {
      ctx.fillStyle = 'rgba(18, 26, 16, 0.28)';
      ctx.fillRect(sx - 8, sy + 2, 16, 3);
      ctx.fillStyle = pal.border;
      ctx.fillRect(sx - 7, sy - 9, 14, 13);
      ctx.fillStyle = flash ? '#ffffff' : pal.mid;
      ctx.fillRect(sx - 6, sy - 8, 12, 11);
      ctx.fillStyle = pal.dark;
      ctx.fillRect(sx - 6, sy - 3, 12, 1);
      ctx.fillStyle = '#c9424b';
      ctx.fillRect(sx - 5, sy - 7, 2, 4);
      ctx.fillStyle = '#387dc4';
      ctx.fillRect(sx - 2, sy - 7, 2, 4);
      ctx.fillStyle = '#5ab854';
      ctx.fillRect(sx + 1, sy - 7, 2, 4);
      ctx.fillStyle = '#e0b341';
      ctx.fillRect(sx + 4, sy - 7, 2, 4);
      ctx.fillStyle = '#8b57c7';
      ctx.fillRect(sx - 5, sy - 2, 3, 4);
      ctx.fillStyle = '#d97e38';
      ctx.fillRect(sx - 1, sy - 2, 3, 4);
      ctx.fillStyle = '#3da5a8';
      ctx.fillRect(sx + 3, sy - 2, 2, 4);
    }
    return;
  }

  if (meta.archetype === 'planter') {
    if (fpW === 1) {
      ctx.fillStyle = 'rgba(18, 26, 16, 0.24)';
      ctx.fillRect(sx - 4, sy + 5, 8, 2);
      ctx.fillStyle = pal.border;
      ctx.fillRect(sx - 4, sy - 6, 8, 13);
      ctx.fillStyle = flash ? '#ffffff' : pal.mid;
      ctx.fillRect(sx - 3, sy - 5, 6, 11);
      ctx.fillStyle = '#499e3d';
      ctx.fillRect(sx - 2, sy - 6, 4, 10);
      ctx.fillStyle = '#ff6987';
      ctx.fillRect(sx - 2, sy - 5, 2, 2);
      ctx.fillStyle = '#ffe359';
      ctx.fillRect(sx, sy + 1, 2, 2);
    } else {
      ctx.fillStyle = 'rgba(18, 26, 16, 0.24)';
      ctx.fillRect(sx - 7, sy + 2, 14, 2);
      ctx.fillStyle = pal.border;
      ctx.fillRect(sx - 7, sy - 3, 14, 6);
      ctx.fillStyle = flash ? '#ffffff' : pal.mid;
      ctx.fillRect(sx - 6, sy - 2, 12, 4);
      ctx.fillStyle = '#499e3d';
      ctx.fillRect(sx - 6, sy - 6, 12, 4);
      ctx.fillStyle = '#ff6987';
      ctx.fillRect(sx - 5, sy - 7, 2, 2);
      ctx.fillStyle = '#ffe359';
      ctx.fillRect(sx - 1, sy - 7, 2, 2);
      ctx.fillStyle = '#75b8ff';
      ctx.fillRect(sx + 3, sy - 7, 2, 2);
    }
    return;
  }

  if (meta.archetype === 'bed') {
    if (fpW === 2) {
      ctx.fillStyle = 'rgba(18, 26, 16, 0.28)';
      ctx.fillRect(sx - 7, sy + 2, 14, 3);
      ctx.fillStyle = pal.border;
      ctx.fillRect(sx - 7, sy - 4, 14, 8);
      ctx.fillStyle = flash ? '#ffffff' : pal.dark;
      ctx.fillRect(sx - 6, sy - 3, 12, 6);
      if (rot === 3) {
        ctx.fillStyle = '#f5eedc';
        ctx.fillRect(sx + 2, sy - 2, 4, 4);
        ctx.fillStyle = '#c9424b';
        ctx.fillRect(sx - 6, sy - 2, 7, 4);
        ctx.fillStyle = '#eb656e';
        ctx.fillRect(sx - 6, sy - 2, 7, 2);
      } else {
        ctx.fillStyle = '#f5eedc';
        ctx.fillRect(sx - 6, sy - 2, 4, 4);
        ctx.fillStyle = '#c9424b';
        ctx.fillRect(sx - 1, sy - 2, 7, 4);
        ctx.fillStyle = '#eb656e';
        ctx.fillRect(sx - 1, sy - 2, 7, 2);
      }
    } else {
      ctx.fillStyle = 'rgba(18, 26, 16, 0.28)';
      ctx.fillRect(sx - 4, sy + 5, 8, 3);
      ctx.fillStyle = pal.border;
      ctx.fillRect(sx - 4, sy - 8, 8, 15);
      ctx.fillStyle = flash ? '#ffffff' : pal.dark;
      ctx.fillRect(sx - 3, sy - 7, 6, 13);
      if (rot === 2) {
        ctx.fillStyle = '#f5eedc';
        ctx.fillRect(sx - 3, sy + 1, 6, 4);
        ctx.fillStyle = '#c9424b';
        ctx.fillRect(sx - 3, sy - 6, 6, 6);
        ctx.fillStyle = '#eb656e';
        ctx.fillRect(sx - 3, sy - 6, 6, 2);
      } else {
        ctx.fillStyle = '#f5eedc';
        ctx.fillRect(sx - 3, sy - 6, 6, 4);
        ctx.fillStyle = '#c9424b';
        ctx.fillRect(sx - 3, sy - 1, 6, 7);
        ctx.fillStyle = '#eb656e';
        ctx.fillRect(sx - 3, sy - 1, 6, 2);
      }
    }
    return;
  }

  if (meta.archetype === 'workbench') {
    if (fpW === 1) {
      ctx.fillStyle = 'rgba(18, 26, 16, 0.28)';
      ctx.fillRect(sx - 4, sy + 5, 8, 3);
      ctx.fillStyle = pal.border;
      ctx.fillRect(sx - 4, sy - 9, 8, 16);
      ctx.fillStyle = flash ? '#ffffff' : pal.dark;
      ctx.fillRect(sx - 3, sy - 2, 6, 8);
      ctx.fillStyle = flash ? '#fff6c7' : pal.light;
      ctx.fillRect(sx - 3, sy - 8, 6, 10);
      ctx.fillStyle = '#a8b8c7';
      ctx.fillRect(sx - 2, rot === 3 ? sy - 1 : sy - 6, 4, 2);
      ctx.fillStyle = pal.bark;
      ctx.fillRect(sx - 2, rot === 3 ? sy - 6 : sy - 1, 4, 2);
    } else {
      ctx.fillStyle = 'rgba(18, 26, 16, 0.28)';
      ctx.fillRect(sx - 8, sy + 2, 16, 3);
      ctx.fillStyle = pal.border;
      ctx.fillRect(sx - 7, sy - 6, 14, 10);
      ctx.fillStyle = flash ? '#ffffff' : pal.dark;
      ctx.fillRect(sx - 6, sy - 1, 12, 4);
      ctx.fillStyle = flash ? '#fff6c7' : pal.light;
      ctx.fillRect(sx - 6, sy - 5, 12, 4);
      ctx.fillStyle = '#a8b8c7';
      ctx.fillRect(rot === 2 ? sx + 1 : sx - 4, sy - 4, 3, 2);
      ctx.fillStyle = pal.bark;
      ctx.fillRect(rot === 2 ? sx - 5 : sx + 2, sy - 4, 3, 2);
    }
    return;
  }

  if (meta.archetype === 'table') {
    ctx.fillStyle = 'rgba(18, 26, 16, 0.28)';
    ctx.fillRect(sx - 7, sy + 2, 14, 4);
    ctx.fillStyle = pal.border;
    ctx.fillRect(sx - 7, sy - 7, 14, 11);
    ctx.fillStyle = flash ? '#ffffff' : pal.dark;
    ctx.fillRect(sx - 6, sy - 1, 3, 4);
    ctx.fillRect(sx + 3, sy - 1, 3, 4);
    ctx.fillStyle = flash ? '#fff6c7' : pal.mid;
    ctx.fillRect(sx - 6, sy - 6, 12, 6);
    ctx.fillStyle = pal.light;
    ctx.fillRect(sx - 5, sy - 5, 10, 3);
    if (isStoneMat) {
      ctx.fillStyle = pal.bark;
      ctx.fillRect(sx, sy - 6, 1, 5);
    }
    return;
  }

  if (meta.archetype === 'chair') {
    ctx.fillStyle = 'rgba(18, 26, 16, 0.22)';
    ctx.fillRect(sx - 3, sy + 1, 6, 2);
    ctx.fillStyle = pal.border;
    ctx.fillRect(sx - 3, sy - 3, 6, 6);
    ctx.fillStyle = flash ? '#ffffff' : pal.mid;
    ctx.fillRect(sx - 2, sy - 2, 4, 4);
    ctx.fillStyle = pal.dark;
    if (rot === 0) ctx.fillRect(sx - 3, sy - 4, 2, 6);
    else if (rot === 2) ctx.fillRect(sx + 1, sy - 4, 2, 6);
    else if (rot === 1) ctx.fillRect(sx - 3, sy - 5, 6, 2);
    else ctx.fillRect(sx - 3, sy + 1, 6, 2);
    return;
  }

  if (meta.archetype === 'bench') {
    ctx.fillStyle = 'rgba(18, 26, 16, 0.24)';
    if (fpW === 1) {
      ctx.fillRect(sx - 4, sy + 5, 8, 3);
      ctx.fillStyle = pal.border;
      ctx.fillRect(sx - 4, sy - 8, 8, 15);
      if (rot === 1) {
        ctx.fillStyle = flash ? '#ffffff' : pal.dark;
        ctx.fillRect(sx - 3, sy - 7, 2, 13);
        ctx.fillStyle = flash ? '#fff6c7' : pal.mid;
        ctx.fillRect(sx - 1, sy - 7, 4, 13);
      } else {
        ctx.fillStyle = flash ? '#fff6c7' : pal.mid;
        ctx.fillRect(sx - 3, sy - 7, 4, 13);
        ctx.fillStyle = flash ? '#ffffff' : pal.dark;
        ctx.fillRect(sx + 1, sy - 7, 2, 13);
      }
      if (isStoneMat) {
        ctx.fillStyle = pal.bark;
        ctx.fillRect(sx - 3, sy - 1, 6, 1);
      }
    } else {
      ctx.fillRect(sx - 7, sy + 2, 14, 3);
      ctx.fillStyle = pal.border;
      ctx.fillRect(sx - 7, sy - 5, 14, 9);
      if (rot === 0) {
        ctx.fillStyle = flash ? '#ffffff' : pal.dark;
        ctx.fillRect(sx - 6, sy - 4, 12, 3);
        ctx.fillStyle = flash ? '#fff6c7' : pal.mid;
        ctx.fillRect(sx - 6, sy - 1, 12, 4);
      } else {
        ctx.fillStyle = flash ? '#fff6c7' : pal.mid;
        ctx.fillRect(sx - 6, sy - 4, 12, 4);
        ctx.fillStyle = flash ? '#ffffff' : pal.dark;
        ctx.fillRect(sx - 6, sy, 12, 3);
      }
      ctx.fillStyle = pal.bark;
      ctx.fillRect(sx - 6, sy - 4, 2, 7);
      ctx.fillRect(sx + 4, sy - 4, 2, 7);
      if (isStoneMat) {
        ctx.fillRect(sx, sy - 4, 1, 7);
      }
    }
    return;
  }

  if (meta.archetype === 'statue') {
    const pulse = 0.72 + 0.28 * Math.sin(sim.time * 3.2 + st.tx);
    ctx.fillStyle = 'rgba(18, 26, 16, 0.34)';
    ctx.fillRect(sx - 7, sy + 3, 14, 4);
    ctx.fillStyle = pal.border;
    ctx.fillRect(sx - 7, sy - 2, 14, 7);
    ctx.fillStyle = flash ? '#ffffff' : pal.dark;
    ctx.fillRect(sx - 6, sy - 1, 12, 5);
    ctx.fillStyle = pal.mid;
    ctx.fillRect(sx - 5, sy - 2, 10, 2);
    // Sculpted guardian torso & head
    ctx.fillStyle = pal.border;
    ctx.fillRect(sx - 5, sy - 14, 10, 12);
    ctx.fillStyle = flash ? '#ffffff' : pal.mid;
    ctx.fillRect(sx - 4, sy - 13, 8, 10);
    ctx.fillStyle = pal.light;
    ctx.fillRect(sx - 3, sy - 13, 4, 5);
    ctx.fillStyle = pal.border;
    ctx.fillRect(sx - 4, sy - 20, 8, 7);
    ctx.fillStyle = flash ? '#fff6c7' : pal.light;
    ctx.fillRect(sx - 3, sy - 19, 6, 5);
    ctx.fillStyle = pal.accent;
    ctx.globalAlpha = pulse;
    ctx.fillRect(sx - 2, sy - 17, 1, 1);
    ctx.fillRect(sx + 1, sy - 17, 1, 1);
    ctx.fillRect(sx - 1, sy - 10, 2, 3);
    ctx.globalAlpha = 1;
    return;
  }

  if (meta.archetype === 'brazier') {
    const f = Math.round(Math.sin(sim.time * 13 + st.tx * 2.1));
    ctx.fillStyle = 'rgba(18, 26, 16, 0.30)';
    ctx.fillRect(sx - 4, sy + 2, 8, 3);
    ctx.fillStyle = pal.border;
    ctx.fillRect(sx - 4, sy - 5, 8, 8);
    ctx.fillStyle = flash ? '#ffffff' : pal.dark;
    ctx.fillRect(sx - 3, sy - 2, 6, 4);
    ctx.fillStyle = flash ? '#fff6c7' : pal.mid;
    ctx.fillRect(sx - 4, sy - 5, 8, 3);
    // Iron bowl & crackling embers
    ctx.fillStyle = '#31363d';
    ctx.fillRect(sx - 3, sy - 6, 6, 2);
    ctx.fillStyle = '#ff6a26';
    ctx.fillRect(sx - 2, sy - 10 + f, 4, 4 - Math.min(0, f));
    ctx.fillStyle = '#ffd15c';
    ctx.fillRect(sx - 1, sy - 9, 2, 3);
    ctx.fillStyle = '#fff9bd';
    ctx.fillRect(sx, sy - 9 + Math.min(0, f), 1, 2);
    return;
  }

  if (meta.archetype === 'lantern') {
    const f = Math.sin(sim.time * 10 + st.tx + st.ty) > 0 ? 1 : 0;
    ctx.fillStyle = 'rgba(18, 26, 16, 0.28)';
    ctx.fillRect(sx - 4, sy + 2, 8, 3);
    ctx.fillStyle = pal.border;
    ctx.fillRect(sx - 3, sy - 2, 6, 5);
    ctx.fillStyle = flash ? '#ffffff' : pal.dark;
    ctx.fillRect(sx - 2, sy - 1, 4, 3);
    // Pillar post
    ctx.fillStyle = pal.border;
    ctx.fillRect(sx - 2, sy - 7, 4, 6);
    ctx.fillStyle = flash ? '#ffffff' : pal.mid;
    ctx.fillRect(sx - 1, sy - 6, 2, 5);
    // Lantern chamber + flame
    ctx.fillStyle = pal.border;
    ctx.fillRect(sx - 3, sy - 13, 6, 6);
    ctx.fillStyle = '#ffae38';
    ctx.fillRect(sx - 2, sy - 12, 4, 4);
    ctx.fillStyle = f ? '#fff6bd' : '#ffe073';
    ctx.fillRect(sx - 1, sy - 11, 2, 2);
    // Carved stone roof cap
    ctx.fillStyle = pal.border;
    ctx.fillRect(sx - 4, sy - 15, 8, 3);
    ctx.fillStyle = flash ? '#fff6c7' : pal.light;
    ctx.fillRect(sx - 3, sy - 14, 6, 1);
    return;
  }

  // Signpost archetype
  ctx.fillStyle = 'rgba(18, 26, 16, 0.25)';
  ctx.fillRect(sx - 3, sy + 2, 6, 2);
  ctx.fillStyle = pal.border;
  ctx.fillRect(sx - 1, sy - 8, 2, 11);
  ctx.fillStyle = flash ? '#ffffff' : pal.bark;
  ctx.fillRect(sx - 1, sy - 7, 1, 9);
  ctx.fillStyle = pal.border;
  ctx.fillRect(sx - 5, sy - 11, 10, 6);
  ctx.fillStyle = flash ? '#ffffff' : pal.mid;
  ctx.fillRect(sx - 4, sy - 10, 8, 4);
  ctx.fillStyle = pal.dark;
  ctx.fillRect(sx - 3, sy - 9, 6, 1);
  ctx.fillRect(sx - 3, sy - 7, 4, 1);
}

export function drawPlacedStructure(
  ctx: CanvasRenderingContext2D,
  st: PlacedStructure,
  sim: GameSimulation,
  camX: number,
  camY: number,
): void {
  const sx = snap(st.x - camX);
  const sy = snap(st.y - camY);
  if (sx < -76 || sx > WORLD_WIDTH + 76 || sy < -64 || sy > WORLD_HEIGHT + 96) return;

  const flash = st.hitFlash > 0;
  const time = sim.time;
  const fp = getStructureFootprint(st.kind, st.rotation ?? 0);
  const fpW = st.widthTiles ?? fp.w;

  const matMeta = getMaterialStructureMeta(st.kind);
  if (matMeta) {
    drawPalettedMaterialStructure(ctx, st, matMeta, sim, sx, sy, fpW, flash);
    return;
  }

  if (st.kind === 'campfire') {
    ctx.fillStyle = 'rgba(18, 26, 16, 0.3)';
    ctx.fillRect(sx - 7, sy + 2, 14, 4);
    ctx.fillStyle = flash ? '#ffffff' : '#576069';
    ctx.fillRect(sx - 6, sy, 12, 5);
    ctx.fillStyle = flash ? '#fff6c7' : '#7c4c2b';
    ctx.fillRect(sx - 5, sy - 1, 10, 4);
    ctx.fillStyle = '#a86e44';
    ctx.fillRect(sx - 4, sy, 8, 2);

    const flicker = Math.sin(time * 16 + st.tx) > 0 ? 1 : 0;
    ctx.fillStyle = '#ff6f24';
    ctx.fillRect(sx - 3, sy - 7 - flicker, 6, 6 + flicker);
    ctx.fillStyle = '#ffd84d';
    ctx.fillRect(sx - 2, sy - 5 - flicker, 4, 4 + flicker);
    ctx.fillStyle = '#fff9d6';
    ctx.fillRect(sx - 1, sy - 3, 2, 2);
  } else if (isTorchStructureKind(st.kind)) {
    const flameMain = ITEM_DEFINITIONS[st.kind as ItemId]?.lightColor ?? '#ff7e29';
    const flameCore = st.kind === 'torch' ? '#ffe96b' : '#ffffff';
    ctx.fillStyle = 'rgba(18, 26, 16, 0.25)';
    ctx.fillRect(sx - 2, sy + 2, 4, 2);
    ctx.fillStyle = '#3b2212';
    ctx.fillRect(sx - 1, sy - 6, 2, 9);
    ctx.fillStyle = flash ? '#ffffff' : '#965d36';
    ctx.fillRect(sx - 1, sy - 5, 1, 7);
    if (st.kind !== 'torch') {
      ctx.fillStyle = flameMain;
      ctx.fillRect(sx - 1, sy - 6, 2, 1);
    }
    const flicker = Math.sin(time * 14 + st.ty * 3) > 0 ? 1 : 0;
    ctx.fillStyle = flameMain;
    ctx.fillRect(sx - 1, sy - 9 - flicker, 2, 3);
    ctx.fillStyle = flameCore;
    ctx.fillRect(sx - 1, sy - 8 - flicker, 1, 2);
  } else if (st.kind === 'lantern') {
    ctx.fillStyle = 'rgba(18, 26, 16, 0.28)';
    ctx.fillRect(sx - 3, sy + 2, 6, 2);
    ctx.fillStyle = '#2b1b10';
    ctx.fillRect(sx - 1, sy - 10, 2, 13);
    ctx.fillStyle = flash ? '#ffffff' : '#576069';
    ctx.fillRect(sx - 1, sy - 9, 1, 11);
    ctx.fillRect(sx - 2, sy - 11, 5, 1);
    ctx.fillStyle = '#2b1b10';
    ctx.fillRect(sx - 3, sy - 9, 6, 5);
    ctx.fillStyle = '#ffb845';
    ctx.fillRect(sx - 2, sy - 8, 4, 3);
    ctx.fillStyle = '#fff9c7';
    ctx.fillRect(sx - 1, sy - 7, 2, 2);
  } else if (st.kind === 'workbench') {
    const rot = (st.rotation ?? 0) % 4;
    if (fpW === 1) {
      // Rotated 1x2 (8x16) side orientation
      ctx.fillStyle = 'rgba(18, 26, 16, 0.28)';
      ctx.fillRect(sx - 4, sy + 5, 8, 3);
      ctx.fillStyle = '#2b1b10';
      ctx.fillRect(sx - 4, sy - 9, 8, 16);
      ctx.fillStyle = flash ? '#ffffff' : '#7c4c2b';
      ctx.fillRect(sx - 3, sy - 2, 6, 8);
      ctx.fillStyle = flash ? '#fff6c7' : '#d49a57';
      ctx.fillRect(sx - 3, sy - 8, 6, 10);
      ctx.fillStyle = '#a8b8c7';
      ctx.fillRect(sx - 2, rot === 3 ? sy - 1 : sy - 6, 4, 2);
      ctx.fillStyle = '#633c22';
      ctx.fillRect(sx - 2, rot === 3 ? sy - 6 : sy - 1, 4, 2);
    } else {
      ctx.fillStyle = 'rgba(18, 26, 16, 0.28)';
      ctx.fillRect(sx - 8, sy + 2, 16, 3);
      ctx.fillStyle = '#2b1b10';
      ctx.fillRect(sx - 7, sy - 6, 14, 10);
      ctx.fillStyle = flash ? '#ffffff' : '#7c4c2b';
      ctx.fillRect(sx - 6, sy - 1, 12, 4);
      ctx.fillStyle = flash ? '#fff6c7' : '#d49a57';
      ctx.fillRect(sx - 6, sy - 5, 12, 4);
      ctx.fillStyle = '#a8b8c7';
      ctx.fillRect(rot === 2 ? sx + 1 : sx - 4, sy - 4, 3, 2);
      ctx.fillStyle = '#633c22';
      ctx.fillRect(rot === 2 ? sx - 5 : sx + 2, sy - 4, 3, 2);
    }
  } else if (st.kind === 'chest') {
    const rot = (st.rotation ?? 0) % 4;
    if (fpW === 1) {
      // Rotated 1x2 (8x16) side orientation
      ctx.fillStyle = 'rgba(18, 26, 16, 0.28)';
      ctx.fillRect(sx - 4, sy + 5, 8, 3);
      ctx.fillStyle = '#2b1b10';
      ctx.fillRect(sx - 4, sy - 8, 8, 15);
      ctx.fillStyle = flash ? '#ffffff' : '#965c32';
      ctx.fillRect(sx - 3, sy - 7, 6, 13);
      ctx.fillStyle = flash ? '#fff6c7' : '#c4834b';
      ctx.fillRect(sx - 3, sy - 7, 6, 5);
      ctx.fillStyle = '#474f57';
      ctx.fillRect(sx - 3, sy - 2, 6, 1);
      ctx.fillStyle = '#ffd954';
      ctx.fillRect(rot === 3 ? sx - 2 : sx, sy - 3, 2, 3);
    } else {
      ctx.fillStyle = 'rgba(18, 26, 16, 0.28)';
      ctx.fillRect(sx - 7, sy + 2, 14, 3);
      ctx.fillStyle = '#2b1b10';
      ctx.fillRect(sx - 7, sy - 6, 14, 10);
      ctx.fillStyle = flash ? '#ffffff' : '#965c32';
      ctx.fillRect(sx - 6, sy - 5, 12, 8);
      ctx.fillStyle = flash ? '#fff6c7' : '#c4834b';
      ctx.fillRect(sx - 6, sy - 5, 12, 3);
      ctx.fillStyle = '#474f57';
      ctx.fillRect(sx - 6, sy - 2, 12, 1);
      ctx.fillStyle = '#ffd954';
      ctx.fillRect(sx - 1, sy - 3, 2, 3);
    }
  } else if (st.kind === 'wood_wall') {
    const isMatch = (tx: number, ty: number) =>
      isWoodWallFamilyKind(getStructureAtTileFromMap(sim.structuresByTile, tx, ty)?.kind);
    const connL = isMatch(st.tx - 1, st.ty);
    const connR = isMatch(st.tx + 1, st.ty);
    const connU = isMatch(st.tx, st.ty - 1);
    const connD = isMatch(st.tx, st.ty + 1);
    const connUL = isMatch(st.tx - 1, st.ty - 1);
    const connUR = isMatch(st.tx + 1, st.ty - 1);
    const ix = connL ? sx - 4 : sx - 3;
    const iw = TILE_SIZE - (connL ? 0 : 1) - (connR ? 0 : 1);

    if (!connD) {
      ctx.fillStyle = 'rgba(18, 26, 16, 0.26)';
      ctx.fillRect(sx - 4, sy + 3, TILE_SIZE, 2);
    }
    ctx.fillStyle = '#2b1b10';
    if (!connU) ctx.fillRect(sx - 4, sy - 9, TILE_SIZE, 1);
    if (!connD) ctx.fillRect(sx - 4, sy + 3, TILE_SIZE, 1);
    if (!connL) ctx.fillRect(sx - 4, sy - 9, 1, 13);
    if (!connR) ctx.fillRect(sx + 3, sy - 9, 1, 13);

    if (connD) {
      ctx.fillStyle = flash ? '#fff6c7' : '#ba7c47';
      ctx.fillRect(ix, connU ? sy - 9 : sy - 8, iw, connU ? 13 : 12);
      ctx.fillStyle = '#9c6538';
      ctx.fillRect(sx - 1, connU ? sy - 9 : sy - 7, 1, 4);
      ctx.fillRect(sx + 1, sy - 2, 1, 5);
    } else {
      ctx.fillStyle = flash ? '#ffffff' : '#8f5934';
      ctx.fillRect(ix, sy - 4, iw, 7);
      ctx.fillStyle = flash ? '#fff6c7' : '#ba7c47';
      ctx.fillRect(ix, connU ? sy - 9 : sy - 8, iw, connU ? 5 : 4);
      ctx.fillStyle = '#633c22';
      ctx.fillRect(ix, sy - 3, iw, 1);
      ctx.fillRect(ix, sy + 1, iw, 1);
    }
    ctx.fillStyle = '#2b1b10';
    if (connU && connL && !connUL) ctx.fillRect(sx - 4, sy - 9, 1, 1);
    if (connU && connR && !connUR) ctx.fillRect(sx + 3, sy - 9, 1, 1);
  } else if (st.kind === 'stone_wall' || st.kind === 'silver_wall' || st.kind === 'gold_wall' || st.kind === 'brick_wall' || st.kind === 'terracotta_wall') {
    const isMatch = (tx: number, ty: number) => {
      const k = getStructureAtTileFromMap(sim.structuresByTile, tx, ty)?.kind;
      return isWoodWallFamilyKind(k);
    };
    const connL = isMatch(st.tx - 1, st.ty);
    const connR = isMatch(st.tx + 1, st.ty);
    const connU = isMatch(st.tx, st.ty - 1);
    const connD = isMatch(st.tx, st.ty + 1);
    const connUL = isMatch(st.tx - 1, st.ty - 1);
    const connUR = isMatch(st.tx + 1, st.ty - 1);
    const ix = connL ? sx - 4 : sx - 3;
    const iw = TILE_SIZE - (connL ? 0 : 1) - (connR ? 0 : 1);

    const wallBorder =
      st.kind === 'gold_wall'
        ? '#52340a'
        : st.kind === 'silver_wall'
          ? '#364659'
          : st.kind === 'brick_wall'
            ? '#3d1c14'
            : st.kind === 'terracotta_wall'
              ? '#4a2115'
              : '#24292e';
    const wallTop =
      st.kind === 'gold_wall'
        ? '#ffe073'
        : st.kind === 'silver_wall'
          ? '#dce8f5'
          : st.kind === 'brick_wall'
            ? '#d97652'
            : st.kind === 'terracotta_wall'
              ? '#e68b5e'
              : '#a6b1bd';
    const wallFace =
      st.kind === 'gold_wall'
        ? '#d4961c'
        : st.kind === 'silver_wall'
          ? '#9bb0c7'
          : st.kind === 'brick_wall'
            ? '#b04e36'
            : st.kind === 'terracotta_wall'
              ? '#bf5c39'
              : '#7c8791';
    const wallLine =
      st.kind === 'gold_wall'
        ? '#8c5a0d'
        : st.kind === 'silver_wall'
          ? '#62768c'
          : st.kind === 'brick_wall'
            ? '#662b1f'
            : st.kind === 'terracotta_wall'
              ? '#78331e'
              : '#4e565e';

    if (!connD) {
      ctx.fillStyle = 'rgba(18, 26, 16, 0.28)';
      ctx.fillRect(sx - 4, sy + 3, TILE_SIZE, 2);
    }
    ctx.fillStyle = wallBorder;
    if (!connU) ctx.fillRect(sx - 4, sy - 9, TILE_SIZE, 1);
    if (!connD) ctx.fillRect(sx - 4, sy + 3, TILE_SIZE, 1);
    if (!connL) ctx.fillRect(sx - 4, sy - 9, 1, 13);
    if (!connR) ctx.fillRect(sx + 3, sy - 9, 1, 13);

    if (connD) {
      ctx.fillStyle = flash ? '#fff6c7' : wallTop;
      ctx.fillRect(ix, connU ? sy - 9 : sy - 8, iw, connU ? 13 : 12);
      ctx.fillStyle = wallFace;
      ctx.fillRect(ix, sy - 2, iw, 1);
      ctx.fillRect((st.tx & 1) === 0 ? sx : sx - 1, sy - 6, 1, 4);
    } else {
      ctx.fillStyle = flash ? '#ffffff' : wallFace;
      ctx.fillRect(ix, sy - 4, iw, 7);
      ctx.fillStyle = flash ? '#fff6c7' : wallTop;
      ctx.fillRect(ix, connU ? sy - 9 : sy - 8, iw, connU ? 5 : 4);
      ctx.fillStyle = wallLine;
      ctx.fillRect(ix, sy - 3, iw, 1);
      if ((st.tx & 1) === 0) ctx.fillRect(sx, sy - 8, 1, 5);
      else ctx.fillRect(sx - 1, sy - 2, 1, 5);
    }
    ctx.fillStyle = wallBorder;
    if (connU && connL && !connUL) ctx.fillRect(sx - 4, sy - 9, 1, 1);
    if (connU && connR && !connUR) ctx.fillRect(sx + 3, sy - 9, 1, 1);
  } else if (st.kind === 'wood_fence') {
    const connL = isFenceConnectable(getStructureAtTileFromMap(sim.structuresByTile, st.tx - 1, st.ty));
    const connR = isFenceConnectable(getStructureAtTileFromMap(sim.structuresByTile, st.tx + 1, st.ty));
    const connU = isFenceConnectable(getStructureAtTileFromMap(sim.structuresByTile, st.tx, st.ty - 1));
    const connD = isFenceConnectable(getStructureAtTileFromMap(sim.structuresByTile, st.tx, st.ty + 1));

    ctx.fillStyle = '#6e4122';
    if (connL) ctx.fillRect(sx - 4, sy - 3, 4, 2);
    if (connR) ctx.fillRect(sx, sy - 3, 4, 2);
    if (connL) ctx.fillRect(sx - 4, sy, 4, 2);
    if (connR) ctx.fillRect(sx, sy, 4, 2);
    if (connU) ctx.fillRect(sx - 1, sy - 4, 2, 4);
    if (connD) ctx.fillRect(sx - 1, sy, 2, 4);

    ctx.fillStyle = '#2b1b10';
    ctx.fillRect(sx - 2, sy - 6, 4, 9);
    ctx.fillStyle = flash ? '#ffffff' : '#a86e44';
    ctx.fillRect(sx - 1, sy - 5, 2, 7);
    ctx.fillStyle = '#d49a57';
    ctx.fillRect(sx - 1, sy - 5, 2, 2);
  } else if (st.kind === 'fence_gate') {
    const connL = isFenceConnectable(getStructureAtTileFromMap(sim.structuresByTile, st.tx - 1, st.ty));
    const connR = isFenceConnectable(getStructureAtTileFromMap(sim.structuresByTile, st.tx + 1, st.ty));
    const connU = isFenceConnectable(getStructureAtTileFromMap(sim.structuresByTile, st.tx, st.ty - 1));
    const connD = isFenceConnectable(getStructureAtTileFromMap(sim.structuresByTile, st.tx, st.ty + 1));
    const isVertical =
      (connU || connD) && !(connL || connR)
        ? true
        : (connL || connR) && !(connU || connD)
          ? false
          : (st.rotation ?? 0) % 2 === 1;

    if (isVertical) {
      // Connect rails to top/bottom neighbor fences cleanly
      ctx.fillStyle = '#6e4122';
      if (connU) ctx.fillRect(sx - 1, sy - 5, 2, 2);
      if (connD) ctx.fillRect(sx - 1, sy + 3, 2, 2);

      // Top & bottom gate posts
      ctx.fillStyle = '#2b1b10';
      ctx.fillRect(sx - 2, sy - 5, 4, 3);
      ctx.fillRect(sx - 2, sy + 2, 4, 3);
      ctx.fillStyle = flash ? '#ffffff' : '#8f5934';
      ctx.fillRect(sx - 1, sy - 4, 2, 2);
      ctx.fillRect(sx - 1, sy + 2, 2, 2);

      if (st.isOpen) {
        ctx.fillStyle = '#c4864b';
        ctx.fillRect(sx - 4, sy - 3, 4, 2);
      } else {
        ctx.fillStyle = '#5e371c';
        ctx.fillRect(sx - 1, sy - 2, 3, 4);
        ctx.fillStyle = '#d49a57';
        ctx.fillRect(sx - 1, sy - 2, 1, 4);
        ctx.fillRect(sx + 1, sy - 2, 1, 4);
      }
    } else {
      ctx.fillStyle = '#2b1b10';
      ctx.fillRect(sx - 4, sy - 6, 2, 9);
      ctx.fillRect(sx + 2, sy - 6, 2, 9);
      ctx.fillStyle = flash ? '#ffffff' : '#8f5934';
      ctx.fillRect(sx - 4, sy - 5, 1, 7);
      ctx.fillRect(sx + 3, sy - 5, 1, 7);

      if (st.isOpen) {
        ctx.fillStyle = '#c4864b';
        ctx.fillRect(sx - 3, sy - 5, 2, 5);
      } else {
        ctx.fillStyle = '#5e371c';
        ctx.fillRect(sx - 2, sy - 4, 4, 5);
        ctx.fillStyle = '#d49a57';
        ctx.fillRect(sx - 2, sy - 3, 4, 1);
        ctx.fillRect(sx - 2, sy - 1, 4, 1);
      }
    }
  } else if (st.kind === 'wood_table') {
    ctx.fillStyle = 'rgba(18, 26, 16, 0.28)';
    ctx.fillRect(sx - 7, sy + 2, 14, 4);
    ctx.fillStyle = '#2b1b10';
    ctx.fillRect(sx - 7, sy - 7, 14, 11);
    ctx.fillStyle = flash ? '#ffffff' : '#734526';
    ctx.fillRect(sx - 6, sy - 1, 3, 4);
    ctx.fillRect(sx + 3, sy - 1, 3, 4);
    ctx.fillStyle = flash ? '#fff6c7' : '#c98a4f';
    ctx.fillRect(sx - 6, sy - 6, 12, 6);
    ctx.fillStyle = '#e0ab70';
    ctx.fillRect(sx - 5, sy - 5, 10, 3);
  } else if (st.kind === 'wood_chair') {
    const rot = (st.rotation ?? 0) % 4;
    ctx.fillStyle = 'rgba(18, 26, 16, 0.22)';
    ctx.fillRect(sx - 3, sy + 1, 6, 2);
    ctx.fillStyle = '#2b1b10';
    ctx.fillRect(sx - 3, sy - 3, 6, 6);
    ctx.fillStyle = flash ? '#ffffff' : '#ba7c47';
    ctx.fillRect(sx - 2, sy - 2, 4, 4);
    ctx.fillStyle = '#7c4c2b';
    if (rot === 0) ctx.fillRect(sx - 3, sy - 4, 2, 6);
    else if (rot === 2) ctx.fillRect(sx + 1, sy - 4, 2, 6);
    else if (rot === 1) ctx.fillRect(sx - 3, sy - 5, 6, 2);
    else ctx.fillRect(sx - 3, sy + 1, 6, 2);
  } else if (st.kind === 'cozy_bed') {
    const rot = (st.rotation ?? 0) % 4;
    if (fpW === 2) {
      // Rotated 2x1 (16x8) horizontal bed (rot 1: pillow left, rot 3: pillow right)
      ctx.fillStyle = 'rgba(18, 26, 16, 0.28)';
      ctx.fillRect(sx - 7, sy + 2, 14, 3);
      ctx.fillStyle = '#2b1b10';
      ctx.fillRect(sx - 7, sy - 4, 14, 8);
      ctx.fillStyle = flash ? '#ffffff' : '#7c4c2b';
      ctx.fillRect(sx - 6, sy - 3, 12, 6);
      if (rot === 3) {
        ctx.fillStyle = '#f5eedc';
        ctx.fillRect(sx + 2, sy - 2, 4, 4);
        ctx.fillStyle = '#c9424b';
        ctx.fillRect(sx - 6, sy - 2, 7, 4);
        ctx.fillStyle = '#eb656e';
        ctx.fillRect(sx - 6, sy - 2, 7, 2);
      } else {
        ctx.fillStyle = '#f5eedc';
        ctx.fillRect(sx - 6, sy - 2, 4, 4);
        ctx.fillStyle = '#c9424b';
        ctx.fillRect(sx - 1, sy - 2, 7, 4);
        ctx.fillStyle = '#eb656e';
        ctx.fillRect(sx - 1, sy - 2, 7, 2);
      }
    } else {
      // Default 1x2 (8x16) vertical bed (rot 0: pillow top, rot 2: pillow bottom)
      ctx.fillStyle = 'rgba(18, 26, 16, 0.28)';
      ctx.fillRect(sx - 4, sy + 5, 8, 3);
      ctx.fillStyle = '#2b1b10';
      ctx.fillRect(sx - 4, sy - 8, 8, 15);
      ctx.fillStyle = flash ? '#ffffff' : '#7c4c2b';
      ctx.fillRect(sx - 3, sy - 7, 6, 13);
      if (rot === 2) {
        ctx.fillStyle = '#f5eedc';
        ctx.fillRect(sx - 3, sy + 1, 6, 4);
        ctx.fillStyle = '#c9424b';
        ctx.fillRect(sx - 3, sy - 6, 6, 6);
        ctx.fillStyle = '#eb656e';
        ctx.fillRect(sx - 3, sy - 6, 6, 2);
      } else {
        ctx.fillStyle = '#f5eedc';
        ctx.fillRect(sx - 3, sy - 6, 6, 4);
        ctx.fillStyle = '#c9424b';
        ctx.fillRect(sx - 3, sy - 1, 6, 7);
        ctx.fillStyle = '#eb656e';
        ctx.fillRect(sx - 3, sy - 1, 6, 2);
      }
    }
  } else if (st.kind === 'flower_pot') {
    ctx.fillStyle = 'rgba(18, 26, 16, 0.2)';
    ctx.fillRect(sx - 3, sy + 1, 6, 2);
    ctx.fillStyle = '#2b1b10';
    ctx.fillRect(sx - 3, sy - 2, 6, 5);
    ctx.fillStyle = flash ? '#ffffff' : '#b85c39';
    ctx.fillRect(sx - 2, sy - 1, 4, 3);
    ctx.fillStyle = '#4ca641';
    ctx.fillRect(sx - 2, sy - 4, 4, 3);
    ctx.fillStyle = (st.tx + st.ty) % 2 === 0 ? '#ff6987' : '#ffe359';
    ctx.fillRect(sx - 1, sy - 6, 2, 2);
  } else if (st.kind === 'hay_bale') {
    if (fpW === 1) {
      // Rotated 1x2 (8x16) vertical hay bale
      ctx.fillStyle = 'rgba(18, 26, 16, 0.28)';
      ctx.fillRect(sx - 4, sy + 5, 8, 3);
      ctx.fillStyle = '#5c4119';
      ctx.fillRect(sx - 4, sy - 8, 8, 15);
      ctx.fillStyle = flash ? '#ffffff' : '#e6b84c';
      ctx.fillRect(sx - 3, sy - 7, 6, 13);
      ctx.fillStyle = '#ffd96e';
      ctx.fillRect(sx - 3, sy - 7, 6, 4);
      ctx.fillStyle = '#8f5934';
      ctx.fillRect(sx - 3, sy - 3, 6, 1);
      ctx.fillRect(sx - 3, sy + 2, 6, 1);
    } else {
      ctx.fillStyle = 'rgba(18, 26, 16, 0.28)';
      ctx.fillRect(sx - 7, sy + 2, 14, 3);
      ctx.fillStyle = '#5c4119';
      ctx.fillRect(sx - 7, sy - 6, 14, 10);
      ctx.fillStyle = flash ? '#ffffff' : '#e6b84c';
      ctx.fillRect(sx - 6, sy - 5, 12, 8);
      ctx.fillStyle = '#ffd96e';
      ctx.fillRect(sx - 6, sy - 5, 12, 3);
      ctx.fillStyle = '#8f5934';
      ctx.fillRect(sx - 6, sy - 2, 12, 1);
    }
  } else if (st.kind === 'furnace') {
    const isLit = (st.furnace?.burnTime ?? 0) > 0;
    ctx.fillStyle = 'rgba(18, 26, 16, 0.34)';
    ctx.fillRect(sx - 8, sy + 2, 16, 4);
    ctx.fillStyle = '#22262b';
    ctx.fillRect(sx - 7, sy - 10, 14, 14);
    ctx.fillStyle = flash ? '#ffffff' : '#656e78';
    ctx.fillRect(sx - 6, sy - 9, 12, 12);
    ctx.fillStyle = '#8e99a6';
    ctx.fillRect(sx - 6, sy - 9, 12, 4);
    ctx.fillStyle = '#4c535c';
    ctx.fillRect(sx - 3, sy - 13, 6, 4);
    const flicker = Math.sin(time * 15 + st.tx) > 0 ? 1 : 0;
    ctx.fillStyle = '#24140c';
    ctx.fillRect(sx - 4, sy - 4, 8, 6);
    if (isLit) {
      ctx.fillStyle = '#ff6a21';
      ctx.fillRect(sx - 3, sy - 3, 6, 5);
      ctx.fillStyle = flicker ? '#ffe66d' : '#ffb838';
      ctx.fillRect(sx - 2, sy - 2, 4, 3);
    } else {
      ctx.fillStyle = '#5c2c18';
      ctx.fillRect(sx - 3, sy - 1, 6, 3);
      ctx.fillStyle = '#994722';
      ctx.fillRect(sx - 2, sy, 4, 2);
    }
  } else if (st.kind === 'village_well') {
    ctx.fillStyle = 'rgba(18, 26, 16, 0.34)';
    ctx.fillRect(sx - 8, sy + 2, 16, 5);
    ctx.fillStyle = '#24292e';
    ctx.fillRect(sx - 7, sy - 4, 14, 9);
    ctx.fillStyle = flash ? '#ffffff' : '#737e8a';
    ctx.fillRect(sx - 6, sy - 3, 12, 7);
    ctx.fillStyle = '#9aa6b3';
    ctx.fillRect(sx - 6, sy - 3, 12, 2);
    ctx.fillStyle = '#1f5b8f';
    ctx.fillRect(sx - 4, sy - 2, 8, 4);
    ctx.fillStyle = '#3ca1de';
    ctx.fillRect(sx - 3, sy - 1, 6, 2);
    if (Math.sin(time * 4 + st.tx) > 0) {
      ctx.fillStyle = '#a8ecff';
      ctx.fillRect(sx - 2, sy - 1, 2, 1);
    }
    ctx.fillStyle = '#5c351c';
    ctx.fillRect(sx - 6, sy - 12, 2, 10);
    ctx.fillRect(sx + 4, sy - 12, 2, 10);
    ctx.fillStyle = '#8f5934';
    ctx.fillRect(sx - 5, sy - 8, 10, 1);
    ctx.fillStyle = '#2b1b10';
    ctx.fillRect(sx - 8, sy - 15, 16, 5);
    ctx.fillStyle = flash ? '#ffffff' : '#b84b3e';
    ctx.fillRect(sx - 7, sy - 14, 14, 3);
    ctx.fillStyle = '#e07258';
    ctx.fillRect(sx - 5, sy - 16, 10, 2);
  } else if (st.kind === 'market_stall') {
    // 3x2 (24x16) full village stall
    ctx.fillStyle = 'rgba(18, 26, 16, 0.3)';
    ctx.fillRect(sx - 11, sy + 3, 22, 4);
    ctx.fillStyle = '#2b1b10';
    ctx.fillRect(sx - 10, sy - 4, 20, 9);
    ctx.fillStyle = flash ? '#ffffff' : '#7c4c2b';
    ctx.fillRect(sx - 9, sy, 18, 4);
    ctx.fillStyle = '#d49a57';
    ctx.fillRect(sx - 9, sy - 3, 18, 3);
    ctx.fillStyle = '#e84a4a';
    ctx.fillRect(sx - 8, sy - 3, 3, 2);
    ctx.fillStyle = '#ffd954';
    ctx.fillRect(sx - 3, sy - 3, 3, 2);
    ctx.fillStyle = '#73cc4e';
    ctx.fillRect(sx + 2, sy - 3, 3, 2);
    ctx.fillStyle = '#ff8533';
    ctx.fillRect(sx + 6, sy - 3, 3, 2);
    ctx.fillStyle = '#5c351c';
    ctx.fillRect(sx - 10, sy - 12, 2, 9);
    ctx.fillRect(sx + 8, sy - 12, 2, 9);
    ctx.fillStyle = '#2b1b10';
    ctx.fillRect(sx - 11, sy - 15, 22, 6);
    const altStripe = (st.tx + st.ty) % 2 === 0;
    const stripeA = altStripe ? '#c9424b' : '#2d74b3';
    ctx.fillStyle = flash ? '#ffffff' : stripeA;
    ctx.fillRect(sx - 10, sy - 14, 20, 4);
    ctx.fillStyle = '#f5eedc';
    ctx.fillRect(sx - 7, sy - 14, 3, 4);
    ctx.fillRect(sx - 1, sy - 14, 3, 4);
    ctx.fillRect(sx + 5, sy - 14, 3, 4);
  } else if (st.kind === 'wood_bench') {
    const rot = (st.rotation ?? 0) % 4;
    ctx.fillStyle = 'rgba(18, 26, 16, 0.24)';
    if (fpW === 1) {
      // Vertical 1x2 (8x16)
      ctx.fillRect(sx - 4, sy + 5, 8, 3);
      ctx.fillStyle = '#2b1b10';
      ctx.fillRect(sx - 4, sy - 8, 8, 15);
      if (rot === 1) {
        ctx.fillStyle = flash ? '#ffffff' : '#633c22';
        ctx.fillRect(sx - 3, sy - 7, 2, 13);
        ctx.fillStyle = flash ? '#fff6c7' : '#c98a4f';
        ctx.fillRect(sx - 1, sy - 7, 4, 13);
      } else {
        ctx.fillStyle = flash ? '#fff6c7' : '#c98a4f';
        ctx.fillRect(sx - 3, sy - 7, 4, 13);
        ctx.fillStyle = flash ? '#ffffff' : '#633c22';
        ctx.fillRect(sx + 1, sy - 7, 2, 13);
      }
    } else {
      // Horizontal 2x1 (16x8)
      ctx.fillRect(sx - 7, sy + 2, 14, 3);
      ctx.fillStyle = '#2b1b10';
      ctx.fillRect(sx - 7, sy - 5, 14, 9);
      if (rot === 0) {
        ctx.fillStyle = flash ? '#ffffff' : '#633c22';
        ctx.fillRect(sx - 6, sy - 4, 12, 3);
        ctx.fillStyle = flash ? '#fff6c7' : '#c98a4f';
        ctx.fillRect(sx - 6, sy - 1, 12, 4);
      } else {
        ctx.fillStyle = flash ? '#fff6c7' : '#c98a4f';
        ctx.fillRect(sx - 6, sy - 4, 12, 4);
        ctx.fillStyle = flash ? '#ffffff' : '#633c22';
        ctx.fillRect(sx - 6, sy, 12, 3);
      }
      ctx.fillStyle = '#8f5934';
      ctx.fillRect(sx - 6, sy - 4, 2, 7);
      ctx.fillRect(sx + 4, sy - 4, 2, 7);
    }
  } else if (st.kind === 'town_fountain') {
    // 3x2 (24x16) carved civic stone fountain
    ctx.fillStyle = 'rgba(18, 26, 16, 0.36)';
    ctx.fillRect(sx - 12, sy + 3, 24, 6);
    ctx.fillStyle = '#24292e';
    ctx.fillRect(sx - 11, sy - 6, 22, 12);
    ctx.fillStyle = flash ? '#ffffff' : '#6f7c8a';
    ctx.fillRect(sx - 10, sy - 5, 20, 10);
    ctx.fillStyle = '#9aa7b5';
    ctx.fillRect(sx - 10, sy - 5, 20, 2);
    ctx.fillStyle = '#1f649e';
    ctx.fillRect(sx - 8, sy - 3, 16, 6);
    ctx.fillStyle = '#42a9e8';
    ctx.fillRect(sx - 7, sy - 2, 14, 4);
    ctx.fillStyle = '#24292e';
    ctx.fillRect(sx - 3, sy - 14, 6, 11);
    ctx.fillStyle = flash ? '#ffffff' : '#8e9ba8';
    ctx.fillRect(sx - 2, sy - 13, 4, 9);
    ctx.fillStyle = '#c4d0db';
    ctx.fillRect(sx - 4, sy - 9, 8, 2);
    const spoutBob = Math.sin(time * 7 + st.tx) > 0 ? 1 : 0;
    ctx.fillStyle = '#9be8ff';
    ctx.fillRect(sx - 1, sy - 16 - spoutBob, 2, 3);
    ctx.fillStyle = '#d9f8ff';
    ctx.fillRect(sx - 5 + spoutBob, sy - 13, 2, 2);
    ctx.fillRect(sx + 3 - spoutBob, sy - 12, 2, 2);
    ctx.fillRect(sx - 6, sy - 2 + (spoutBob ^ 1), 2, 1);
    ctx.fillRect(sx + 4, sy - 1 + spoutBob, 2, 1);
  } else if (st.kind === 'signpost') {
    ctx.fillStyle = 'rgba(18, 26, 16, 0.25)';
    ctx.fillRect(sx - 3, sy + 2, 6, 2);
    ctx.fillStyle = '#2b1b10';
    ctx.fillRect(sx - 1, sy - 8, 2, 11);
    ctx.fillStyle = flash ? '#ffffff' : '#734526';
    ctx.fillRect(sx - 1, sy - 7, 1, 9);
    ctx.fillStyle = '#2b1b10';
    ctx.fillRect(sx - 5, sy - 11, 10, 6);
    ctx.fillStyle = flash ? '#ffffff' : '#d49a57';
    ctx.fillRect(sx - 4, sy - 10, 8, 4);
    ctx.fillStyle = '#5c351c';
    ctx.fillRect(sx - 3, sy - 9, 6, 1);
    ctx.fillRect(sx - 3, sy - 7, 4, 1);
  } else if (st.kind === 'stone_pillar') {
    ctx.fillStyle = 'rgba(18, 26, 16, 0.3)';
    ctx.fillRect(sx - 4, sy + 2, 8, 3);
    ctx.fillStyle = '#2b2820';
    ctx.fillRect(sx - 4, sy - 1, 8, 5);
    ctx.fillStyle = flash ? '#ffffff' : '#9c9278';
    ctx.fillRect(sx - 3, sy, 6, 3);
    ctx.fillStyle = '#2b2820';
    ctx.fillRect(sx - 3, sy - 13, 6, 12);
    ctx.fillStyle = flash ? '#ffffff' : '#b5ab8d';
    ctx.fillRect(sx - 2, sy - 12, 4, 11);
    ctx.fillStyle = '#e6dcc0';
    ctx.fillRect(sx - 2, sy - 12, 2, 10);
    ctx.fillStyle = '#2b2820';
    ctx.fillRect(sx - 4, sy - 16, 8, 4);
    ctx.fillStyle = flash ? '#ffffff' : '#e6dcc0';
    ctx.fillRect(sx - 3, sy - 15, 6, 2);
    ctx.fillStyle = '#cfa23a';
    ctx.fillRect(sx - 3, sy - 13, 6, 1);
  } else if (st.kind === 'mossy_wall') {
    const isMatch = (tx: number, ty: number) => {
      const k = getStructureAtTileFromMap(sim.structuresByTile, tx, ty)?.kind;
      return k === 'mossy_wall' || k === 'stone_wall' || k === 'silver_wall' || k === 'gold_wall';
    };
    const connL = isMatch(st.tx - 1, st.ty);
    const connR = isMatch(st.tx + 1, st.ty);
    const connU = isMatch(st.tx, st.ty - 1);
    const connD = isMatch(st.tx, st.ty + 1);
    const connUL = isMatch(st.tx - 1, st.ty - 1);
    const connUR = isMatch(st.tx + 1, st.ty - 1);
    const ix = connL ? sx - 4 : sx - 3;
    const iw = TILE_SIZE - (connL ? 0 : 1) - (connR ? 0 : 1);

    if (!connD) {
      ctx.fillStyle = 'rgba(18, 26, 16, 0.28)';
      ctx.fillRect(sx - 4, sy + 3, TILE_SIZE, 2);
    }
    ctx.fillStyle = '#242926';
    if (!connU) ctx.fillRect(sx - 4, sy - 9, TILE_SIZE, 1);
    if (!connD) ctx.fillRect(sx - 4, sy + 3, TILE_SIZE, 1);
    if (!connL) ctx.fillRect(sx - 4, sy - 9, 1, 13);
    if (!connR) ctx.fillRect(sx + 3, sy - 9, 1, 13);

    if (connD) {
      ctx.fillStyle = flash ? '#fff6c7' : '#8b968d';
      ctx.fillRect(ix, connU ? sy - 9 : sy - 8, iw, connU ? 13 : 12);
      ctx.fillStyle = '#657068';
      ctx.fillRect(ix, sy - 2, iw, 1);
      ctx.fillStyle = '#4da34d';
      if ((st.tx + st.ty) % 2 === 0) ctx.fillRect(sx - 2, sy - 5, 3, 3);
      else ctx.fillRect(sx - 1, sy - 1, 3, 3);
    } else {
      ctx.fillStyle = flash ? '#ffffff' : '#657068';
      ctx.fillRect(ix, sy - 4, iw, 7);
      ctx.fillStyle = flash ? '#fff6c7' : '#8b968d';
      ctx.fillRect(ix, connU ? sy - 9 : sy - 8, iw, connU ? 5 : 4);
      ctx.fillStyle = '#464d47';
      ctx.fillRect(ix, sy - 3, iw, 1);
      if ((st.tx & 1) === 0) ctx.fillRect(sx, sy - 8, 1, 5);
      ctx.fillStyle = '#4da34d';
      if ((st.tx + st.ty) % 2 === 0) {
        ctx.fillRect(sx - 3, sy - 8, 4, 3);
        ctx.fillRect(sx, sy - 1, 3, 3);
      } else {
        ctx.fillRect(sx - 1, sy - 5, 4, 4);
      }
      ctx.fillStyle = '#68bf62';
      ctx.fillRect(sx - 2, sy - 7, 2, 1);
    }
    ctx.fillStyle = '#242926';
    if (connU && connL && !connUL) ctx.fillRect(sx - 4, sy - 9, 1, 1);
    if (connU && connR && !connUR) ctx.fillRect(sx + 3, sy - 9, 1, 1);
  } else if (st.kind === 'stone_statue') {
    ctx.fillStyle = 'rgba(18, 26, 16, 0.32)';
    ctx.fillRect(sx - 7, sy + 3, 14, 4);
    ctx.fillStyle = '#24292e';
    ctx.fillRect(sx - 6, sy - 3, 12, 8);
    ctx.fillStyle = flash ? '#ffffff' : '#737e8a';
    ctx.fillRect(sx - 5, sy - 2, 10, 6);
    ctx.fillStyle = '#9aa6b3';
    ctx.fillRect(sx - 5, sy - 2, 10, 2);
    ctx.fillStyle = '#24292e';
    ctx.fillRect(sx - 5, sy - 13, 10, 11);
    ctx.fillStyle = flash ? '#ffffff' : '#b3bec9';
    ctx.fillRect(sx - 4, sy - 12, 8, 9);
    ctx.fillStyle = '#d7e2ed';
    ctx.fillRect(sx - 3, sy - 11, 3, 6);
    ctx.fillStyle = '#24292e';
    ctx.fillRect(sx - 4, sy - 18, 8, 6);
    ctx.fillStyle = flash ? '#ffffff' : '#c6d1dc';
    ctx.fillRect(sx - 3, sy - 17, 6, 4);
    ctx.fillStyle = '#5c6670';
    ctx.fillRect(sx - 2, sy - 15, 4, 1);
  } else if (st.kind === 'ancient_altar') {
    ctx.fillStyle = 'rgba(18, 26, 16, 0.34)';
    ctx.fillRect(sx - 8, sy + 2, 16, 5);
    ctx.fillStyle = '#33291b';
    ctx.fillRect(sx - 8, sy - 7, 16, 12);
    ctx.fillStyle = flash ? '#ffffff' : '#bfb598';
    ctx.fillRect(sx - 7, sy - 6, 14, 10);
    ctx.fillStyle = '#e6dcc0';
    ctx.fillRect(sx - 7, sy - 6, 14, 4);
    ctx.fillStyle = '#d49c2f';
    ctx.fillRect(sx - 7, sy - 2, 14, 2);
    ctx.fillRect(sx - 2, sy, 4, 3);
    const flicker = Math.sin(time * 12 + st.tx) > 0 ? 1 : 0;
    ctx.fillStyle = '#5c4119';
    ctx.fillRect(sx - 4, sy - 9, 8, 3);
    ctx.fillStyle = '#ff9f2e';
    ctx.fillRect(sx - 3, sy - 13 - flicker, 6, 5 + flicker);
    ctx.fillStyle = '#fff08a';
    ctx.fillRect(sx - 2, sy - 11 - flicker, 4, 3);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(sx - 1, sy - 10, 2, 1);
  } else if (st.kind === 'monolith') {
    ctx.fillStyle = 'rgba(18, 26, 16, 0.36)';
    ctx.fillRect(sx - 7, sy + 2, 14, 5);
    ctx.fillStyle = '#181e26';
    ctx.fillRect(sx - 5, sy - 20, 10, 25);
    ctx.fillRect(sx - 3, sy - 23, 6, 3);
    ctx.fillStyle = flash ? '#ffffff' : '#495666';
    ctx.fillRect(sx - 4, sy - 19, 8, 23);
    ctx.fillStyle = flash ? '#fff6c7' : '#67798f';
    ctx.fillRect(sx - 4, sy - 19, 4, 22);
    ctx.fillRect(sx - 2, sy - 22, 4, 3);
    const pulse = 0.55 + 0.45 * Math.sin(time * 3.5 + st.tx * 2 + st.ty);
    ctx.fillStyle = pulse > 0.72 ? '#b8fdff' : '#6ef2ff';
    ctx.fillRect(sx - 1, sy - 16, 2, 2);
    ctx.fillRect(sx - 2, sy - 11, 4, 2);
    ctx.fillRect(sx - 1, sy - 7, 2, 4);
    ctx.fillStyle = '#3ccbe0';
    ctx.fillRect(sx - 2, sy - 1, 4, 2);
  } else if (st.kind === 'windmill') {
    ctx.fillStyle = 'rgba(18, 26, 16, 0.38)';
    ctx.fillRect(sx - 9, sy + 2, 18, 6);
    ctx.fillStyle = '#24292e';
    ctx.fillRect(sx - 8, sy - 4, 16, 9);
    ctx.fillStyle = flash ? '#ffffff' : '#737e8a';
    ctx.fillRect(sx - 7, sy - 3, 14, 7);
    ctx.fillStyle = '#2b1b10';
    ctx.fillRect(sx - 7, sy - 20, 14, 17);
    ctx.fillStyle = flash ? '#ffffff' : '#d9cbb0';
    ctx.fillRect(sx - 6, sy - 19, 12, 16);
    ctx.fillStyle = '#754829';
    ctx.fillRect(sx - 6, sy - 11, 12, 2);
    ctx.fillRect(sx - 6, sy - 19, 2, 16);
    ctx.fillRect(sx + 4, sy - 19, 2, 16);
    ctx.fillStyle = '#3b2414';
    ctx.fillRect(sx - 2, sy - 3, 4, 6);
    const night = sim.dayProgress >= 0.65 || sim.dayProgress < 0.08;
    ctx.fillStyle = night ? '#ffcf54' : '#4a6b82';
    ctx.fillRect(sx - 2, sy - 16, 4, 4);
    ctx.fillStyle = '#24160c';
    ctx.fillRect(sx - 8, sy - 24, 16, 5);
    ctx.fillRect(sx - 5, sy - 27, 10, 3);
    ctx.fillStyle = flash ? '#ffffff' : '#bf4f39';
    ctx.fillRect(sx - 7, sy - 23, 14, 3);
    ctx.fillRect(sx - 4, sy - 26, 8, 3);
    ctx.fillStyle = '#e07258';
    ctx.fillRect(sx - 3, sy - 25, 6, 2);

    ctx.save();
    ctx.translate(sx, sy - 16);
    ctx.rotate(time * 1.4 + st.tx * 0.7);
    for (let arm = 0; arm < 4; arm++) {
      ctx.rotate(Math.PI / 2);
      ctx.fillStyle = '#5c361c';
      ctx.fillRect(-1, -17, 2, 17);
      ctx.fillStyle = '#f7eed7';
      ctx.fillRect(1, -16, 4, 11);
      ctx.fillStyle = '#d4c3a1';
      ctx.fillRect(1, -13, 4, 1);
      ctx.fillRect(1, -9, 4, 1);
      ctx.fillStyle = '#754829';
      ctx.fillRect(1, -16, 4, 1);
    }
    ctx.fillStyle = '#2b1b10';
    ctx.fillRect(-2, -2, 4, 4);
    ctx.fillStyle = '#d49a57';
    ctx.fillRect(-1, -1, 2, 2);
    ctx.restore();
  } else if (st.kind === 'hedge_wall') {
    const isMatch = (tx: number, ty: number) =>
      getStructureAtTileFromMap(sim.structuresByTile, tx, ty)?.kind === 'hedge_wall';
    const connL = isMatch(st.tx - 1, st.ty);
    const connR = isMatch(st.tx + 1, st.ty);
    const connU = isMatch(st.tx, st.ty - 1);
    const connD = isMatch(st.tx, st.ty + 1);
    const ix = connL ? sx - 4 : sx - 3;
    const iw = TILE_SIZE - (connL ? 0 : 1) - (connR ? 0 : 1);
    if (!connD) {
      ctx.fillStyle = 'rgba(18, 26, 16, 0.25)';
      ctx.fillRect(sx - 4, sy + 3, TILE_SIZE, 2);
    }
    ctx.fillStyle = '#193616';
    if (!connU) ctx.fillRect(sx - 4, sy - 8, TILE_SIZE, 1);
    if (!connD) ctx.fillRect(sx - 4, sy + 3, TILE_SIZE, 1);
    if (!connL) ctx.fillRect(sx - 4, sy - 8, 1, 12);
    if (!connR) ctx.fillRect(sx + 3, sy - 8, 1, 12);
    ctx.fillStyle = flash ? '#ffffff' : '#2e6e29';
    ctx.fillRect(ix, connU ? sy - 8 : sy - 7, iw, connU ? 11 : 10);
    ctx.fillStyle = flash ? '#fff6c7' : '#4fa840';
    ctx.fillRect(ix, connU ? sy - 8 : sy - 7, iw, 5);
    ctx.fillStyle = '#7cd160';
    ctx.fillRect(sx - 2, sy - 6, 3, 2);
    if ((st.tx + st.ty) % 3 === 0) {
      ctx.fillStyle = '#ff7da3';
      ctx.fillRect(sx + 1, sy - 5, 2, 1);
    }
  } else if (st.kind === 'iron_fence') {
    const connL = isFenceConnectable(getStructureAtTileFromMap(sim.structuresByTile, st.tx - 1, st.ty));
    const connR = isFenceConnectable(getStructureAtTileFromMap(sim.structuresByTile, st.tx + 1, st.ty));
    const connU = isFenceConnectable(getStructureAtTileFromMap(sim.structuresByTile, st.tx, st.ty - 1));
    const connD = isFenceConnectable(getStructureAtTileFromMap(sim.structuresByTile, st.tx, st.ty + 1));
    ctx.fillStyle = '#1b2026';
    if (connL) ctx.fillRect(sx - 4, sy - 4, 4, 2);
    if (connR) ctx.fillRect(sx, sy - 4, 4, 2);
    if (connL) ctx.fillRect(sx - 4, sy, 4, 2);
    if (connR) ctx.fillRect(sx, sy, 4, 2);
    if (connU) ctx.fillRect(sx - 1, sy - 5, 2, 5);
    if (connD) ctx.fillRect(sx - 1, sy, 2, 4);
    ctx.fillStyle = flash ? '#ffffff' : '#525e6e';
    if (connL) ctx.fillRect(sx - 4, sy - 3, 4, 1);
    if (connR) ctx.fillRect(sx, sy - 3, 4, 1);
    ctx.fillStyle = '#1b2026';
    ctx.fillRect(sx - 2, sy - 8, 4, 11);
    ctx.fillStyle = flash ? '#ffffff' : '#738296';
    ctx.fillRect(sx - 1, sy - 7, 2, 9);
    ctx.fillStyle = '#cbd6e3';
    ctx.fillRect(sx - 1, sy - 8, 2, 2);
  } else if (st.kind === 'copper_lantern') {
    ctx.fillStyle = 'rgba(18, 26, 16, 0.28)';
    ctx.fillRect(sx - 3, sy + 2, 6, 2);
    ctx.fillStyle = '#301b10';
    ctx.fillRect(sx - 1, sy - 10, 2, 13);
    ctx.fillStyle = flash ? '#ffffff' : '#b85c30';
    ctx.fillRect(sx - 1, sy - 9, 1, 11);
    ctx.fillRect(sx - 2, sy - 11, 5, 1);
    ctx.fillStyle = '#301b10';
    ctx.fillRect(sx - 3, sy - 9, 6, 5);
    ctx.fillStyle = '#ff9d3b';
    ctx.fillRect(sx - 2, sy - 8, 4, 3);
    ctx.fillStyle = '#fff5b8';
    ctx.fillRect(sx - 1, sy - 7, 2, 2);
  } else if (st.kind === 'iron_brazier') {
    ctx.fillStyle = 'rgba(18, 26, 16, 0.34)';
    ctx.fillRect(sx - 5, sy + 2, 10, 3);
    ctx.fillStyle = '#1b2026';
    ctx.fillRect(sx - 5, sy - 5, 10, 8);
    ctx.fillStyle = flash ? '#ffffff' : '#525e6e';
    ctx.fillRect(sx - 4, sy - 4, 8, 5);
    ctx.fillStyle = '#8290a1';
    ctx.fillRect(sx - 4, sy - 4, 8, 2);
    const flicker = Math.sin(time * 15 + st.tx) > 0 ? 1 : 0;
    ctx.fillStyle = '#ff6b21';
    ctx.fillRect(sx - 3, sy - 9 - flicker, 6, 5 + flicker);
    ctx.fillStyle = '#ffd84d';
    ctx.fillRect(sx - 2, sy - 7 - flicker, 4, 3 + flicker);
    ctx.fillStyle = '#fff9d6';
    ctx.fillRect(sx - 1, sy - 6, 2, 2);
  } else if (st.kind === 'crystal_lamp') {
    ctx.fillStyle = 'rgba(18, 26, 16, 0.3)';
    ctx.fillRect(sx - 4, sy + 2, 8, 3);
    ctx.fillStyle = '#1b222c';
    ctx.fillRect(sx - 3, sy - 3, 6, 6);
    ctx.fillStyle = flash ? '#ffffff' : '#65788c';
    ctx.fillRect(sx - 2, sy - 2, 4, 4);
    ctx.fillStyle = '#23768a';
    ctx.fillRect(sx - 3, sy - 10, 6, 7);
    ctx.fillStyle = flash ? '#ffffff' : '#6ef2ff';
    ctx.fillRect(sx - 2, sy - 9, 4, 5);
    ctx.fillStyle = '#d9fcff';
    ctx.fillRect(sx - 1, sy - 9, 2, 3);
  } else if (st.kind === 'wooden_barrel') {
    ctx.fillStyle = 'rgba(18, 26, 16, 0.28)';
    ctx.fillRect(sx - 4, sy + 2, 8, 3);
    ctx.fillStyle = '#2b1b10';
    ctx.fillRect(sx - 4, sy - 7, 8, 10);
    ctx.fillStyle = flash ? '#ffffff' : '#9c5c32';
    ctx.fillRect(sx - 3, sy - 6, 6, 8);
    ctx.fillStyle = flash ? '#fff6c7' : '#c4834b';
    ctx.fillRect(sx - 3, sy - 6, 6, 2);
    ctx.fillStyle = '#4f5761';
    ctx.fillRect(sx - 4, sy - 4, 8, 1);
    ctx.fillRect(sx - 4, sy, 8, 1);
    ctx.fillStyle = '#d47a44';
    ctx.fillRect(sx - 1, sy - 4, 2, 1);
  } else if (st.kind === 'bookshelf') {
    if (fpW === 1) {
      ctx.fillStyle = 'rgba(18, 26, 16, 0.28)';
      ctx.fillRect(sx - 4, sy + 5, 8, 3);
      ctx.fillStyle = '#2b1b10';
      ctx.fillRect(sx - 4, sy - 9, 8, 16);
      ctx.fillStyle = flash ? '#ffffff' : '#8f5934';
      ctx.fillRect(sx - 3, sy - 8, 6, 14);
      ctx.fillStyle = '#c9424b';
      ctx.fillRect(sx - 2, sy - 6, 4, 3);
      ctx.fillStyle = '#387dc4';
      ctx.fillRect(sx - 2, sy - 1, 4, 3);
      ctx.fillStyle = '#e0b341';
      ctx.fillRect(sx - 2, sy + 3, 4, 2);
    } else {
      ctx.fillStyle = 'rgba(18, 26, 16, 0.28)';
      ctx.fillRect(sx - 8, sy + 2, 16, 3);
      ctx.fillStyle = '#2b1b10';
      ctx.fillRect(sx - 7, sy - 9, 14, 13);
      ctx.fillStyle = flash ? '#ffffff' : '#8f5934';
      ctx.fillRect(sx - 6, sy - 8, 12, 11);
      ctx.fillStyle = '#5c361c';
      ctx.fillRect(sx - 6, sy - 3, 12, 1);
      ctx.fillStyle = '#c9424b';
      ctx.fillRect(sx - 5, sy - 7, 2, 4);
      ctx.fillStyle = '#387dc4';
      ctx.fillRect(sx - 2, sy - 7, 2, 4);
      ctx.fillStyle = '#5ab854';
      ctx.fillRect(sx + 1, sy - 7, 2, 4);
      ctx.fillStyle = '#e0b341';
      ctx.fillRect(sx + 4, sy - 7, 2, 4);
      ctx.fillStyle = '#8b57c7';
      ctx.fillRect(sx - 5, sy - 2, 3, 4);
      ctx.fillStyle = '#d97e38';
      ctx.fillRect(sx - 1, sy - 2, 3, 4);
      ctx.fillStyle = '#3da5a8';
      ctx.fillRect(sx + 3, sy - 2, 2, 4);
    }
  } else if (st.kind === 'alchemy_table') {
    if (fpW === 1) {
      ctx.fillStyle = 'rgba(18, 26, 16, 0.28)';
      ctx.fillRect(sx - 4, sy + 5, 8, 3);
      ctx.fillStyle = '#241826';
      ctx.fillRect(sx - 4, sy - 9, 8, 16);
      ctx.fillStyle = flash ? '#ffffff' : '#5e3c5c';
      ctx.fillRect(sx - 3, sy - 8, 6, 14);
      ctx.fillStyle = '#d470ff';
      ctx.fillRect(sx - 2, sy - 6, 3, 3);
      ctx.fillStyle = '#59f0ff';
      ctx.fillRect(sx - 1, sy, 3, 3);
    } else {
      ctx.fillStyle = 'rgba(18, 26, 16, 0.28)';
      ctx.fillRect(sx - 8, sy + 2, 16, 3);
      ctx.fillStyle = '#241826';
      ctx.fillRect(sx - 7, sy - 6, 14, 10);
      ctx.fillStyle = flash ? '#ffffff' : '#573659';
      ctx.fillRect(sx - 6, sy - 1, 12, 4);
      ctx.fillStyle = flash ? '#fff6c7' : '#85588a';
      ctx.fillRect(sx - 6, sy - 5, 12, 4);
      ctx.fillStyle = '#d470ff';
      ctx.fillRect(sx - 5, sy - 8, 3, 4);
      ctx.fillStyle = '#59f0ff';
      ctx.fillRect(sx + 2, sy - 8, 3, 4);
      ctx.fillStyle = '#ffd54f';
      ctx.fillRect(sx - 1, sy - 5, 2, 2);
    }
  } else if (st.kind === 'anvil') {
    ctx.fillStyle = 'rgba(18, 26, 16, 0.32)';
    ctx.fillRect(sx - 4, sy + 2, 8, 3);
    ctx.fillStyle = '#2b1b10';
    ctx.fillRect(sx - 4, sy - 3, 8, 6);
    ctx.fillStyle = flash ? '#ffffff' : '#8f5934';
    ctx.fillRect(sx - 3, sy - 2, 6, 4);
    ctx.fillStyle = '#242930';
    ctx.fillRect(sx - 3, sy - 6, 6, 4);
    ctx.fillRect(sx - 5, sy - 9, 10, 4);
    ctx.fillStyle = flash ? '#ffffff' : '#586675';
    ctx.fillRect(sx - 2, sy - 5, 4, 2);
    ctx.fillRect(sx - 4, sy - 8, 8, 2);
    ctx.fillStyle = flash ? '#fff6c7' : '#a7b8c9';
    ctx.fillRect(sx - 4, sy - 9, 8, 2);
    ctx.fillStyle = '#7b8b9c';
    ctx.fillRect(sx - 5, sy - 8, 1, 1);
  } else if (st.kind === 'loom') {
    if (fpW === 1) {
      ctx.fillStyle = 'rgba(18, 26, 16, 0.28)';
      ctx.fillRect(sx - 4, sy + 5, 8, 3);
      ctx.fillStyle = '#2b1b10';
      ctx.fillRect(sx - 4, sy - 10, 8, 17);
      ctx.fillStyle = flash ? '#ffffff' : '#9c5c32';
      ctx.fillRect(sx - 3, sy - 9, 6, 15);
      ctx.fillStyle = '#f2e4c9';
      ctx.fillRect(sx - 2, sy - 7, 1, 11);
      ctx.fillRect(sx + 1, sy - 7, 1, 11);
      ctx.fillStyle = '#d94854';
      ctx.fillRect(sx - 1, sy - 7, 2, 11);
      ctx.fillStyle = '#d49a57';
      ctx.fillRect(sx - 3, sy - 2, 6, 2);
    } else {
      ctx.fillStyle = 'rgba(18, 26, 16, 0.28)';
      ctx.fillRect(sx - 8, sy + 2, 16, 3);
      ctx.fillStyle = '#2b1b10';
      ctx.fillRect(sx - 7, sy - 9, 14, 13);
      ctx.fillStyle = flash ? '#ffffff' : '#8a532c';
      ctx.fillRect(sx - 6, sy - 8, 12, 11);
      ctx.fillStyle = '#f2e4c9';
      ctx.fillRect(sx - 4, sy - 7, 8, 8);
      ctx.fillStyle = '#d94854';
      ctx.fillRect(sx - 4, sy - 6, 2, 7);
      ctx.fillStyle = '#4d9de0';
      ctx.fillRect(sx, sy - 6, 2, 7);
      ctx.fillStyle = '#e0b341';
      ctx.fillRect(sx + 3, sy - 6, 1, 7);
      ctx.fillStyle = '#d49a57';
      ctx.fillRect(sx - 6, sy - 3, 12, 2);
    }
  } else if (st.kind === 'arcane_table') {
    const orbBob = Math.round(Math.sin(time * 3.5 + st.tx) * 1);
    if (fpW === 1) {
      ctx.fillStyle = 'rgba(18, 26, 16, 0.3)';
      ctx.fillRect(sx - 4, sy + 5, 8, 3);
      ctx.fillStyle = '#1b1636';
      ctx.fillRect(sx - 4, sy - 9, 8, 16);
      ctx.fillStyle = flash ? '#ffffff' : '#3a2f70';
      ctx.fillRect(sx - 3, sy - 8, 6, 14);
      ctx.fillStyle = '#ffd24d';
      ctx.fillRect(sx - 3, sy - 8, 6, 1);
      ctx.fillRect(sx - 3, sy + 5, 6, 1);
      ctx.fillStyle = '#4de8ff';
      ctx.fillRect(sx - 2, sy - 4 + orbBob, 4, 4);
      ctx.fillStyle = '#e3ffff';
      ctx.fillRect(sx - 1, sy - 3 + orbBob, 2, 2);
    } else {
      ctx.fillStyle = 'rgba(18, 26, 16, 0.3)';
      ctx.fillRect(sx - 8, sy + 2, 16, 3);
      ctx.fillStyle = '#1b1636';
      ctx.fillRect(sx - 7, sy - 6, 14, 10);
      ctx.fillStyle = flash ? '#ffffff' : '#2d2457';
      ctx.fillRect(sx - 6, sy - 1, 12, 4);
      ctx.fillStyle = flash ? '#fff6c7' : '#4d4185';
      ctx.fillRect(sx - 6, sy - 5, 12, 4);
      ctx.fillStyle = '#ffd24d';
      ctx.fillRect(sx - 6, sy - 5, 2, 1);
      ctx.fillRect(sx + 4, sy - 5, 2, 1);
      ctx.fillRect(sx - 2, sy - 2, 4, 1);
      ctx.fillStyle = '#259eb8';
      ctx.fillRect(sx - 2, sy - 10 + orbBob, 4, 4);
      ctx.fillStyle = '#66f2ff';
      ctx.fillRect(sx - 1, sy - 9 + orbBob, 3, 3);
      ctx.fillStyle = '#e3ffff';
      ctx.fillRect(sx - 1, sy - 9 + orbBob, 1, 1);
    }
  } else if (st.kind === 'camp_banner' || st.kind === 'crimson_flag' || st.kind === 'royal_banner') {
    const sway = Math.round(Math.sin(time * 4 + st.tx * 1.7 + st.ty) * 1);
    ctx.fillStyle = 'rgba(18, 26, 16, 0.25)';
    ctx.fillRect(sx - 3, sy + 2, 6, 2);
    ctx.fillStyle = '#2b1b10';
    ctx.fillRect(sx - 2, sy - 13, 2, 16);
    ctx.fillStyle = flash ? '#ffffff' : '#9e6234';
    ctx.fillRect(sx - 2, sy - 12, 1, 14);
    ctx.fillStyle = '#ffd24d';
    ctx.fillRect(sx - 2, sy - 14, 2, 2);
    if (st.kind === 'camp_banner') {
      ctx.fillStyle = '#1f3d26';
      ctx.fillRect(sx, sy - 12, 7 + sway, 6);
      ctx.fillStyle = flash ? '#ffffff' : '#3b8c4e';
      ctx.fillRect(sx, sy - 11, 6 + sway, 4);
      ctx.fillStyle = '#f5e6c4';
      ctx.fillRect(sx + 2, sy - 10, 2, 2);
    } else if (st.kind === 'crimson_flag') {
      ctx.fillStyle = '#5c141d';
      ctx.fillRect(sx, sy - 12, 7 + sway, 6);
      ctx.fillStyle = flash ? '#ffffff' : '#d93848';
      ctx.fillRect(sx, sy - 11, 6 + sway, 4);
      ctx.fillStyle = '#ffd24d';
      ctx.fillRect(sx + 1, sy - 10, 3, 2);
    } else {
      ctx.fillStyle = '#172c5e';
      ctx.fillRect(sx, sy - 12, 7 + sway, 7);
      ctx.fillStyle = flash ? '#ffffff' : '#2f5ec4';
      ctx.fillRect(sx, sy - 11, 6 + sway, 5);
      ctx.fillStyle = '#f2be38';
      ctx.fillRect(sx + 1, sy - 10, 4, 1);
      ctx.fillRect(sx + 2, sy - 9, 2, 2);
    }
  } else if (st.kind === 'flower_planter') {
    if (fpW === 1) {
      ctx.fillStyle = 'rgba(18, 26, 16, 0.24)';
      ctx.fillRect(sx - 4, sy + 5, 8, 2);
      ctx.fillStyle = '#2b1b10';
      ctx.fillRect(sx - 4, sy - 6, 8, 13);
      ctx.fillStyle = flash ? '#ffffff' : '#9c5c32';
      ctx.fillRect(sx - 3, sy - 5, 6, 11);
      ctx.fillStyle = '#499e3d';
      ctx.fillRect(sx - 2, sy - 6, 4, 10);
      ctx.fillStyle = '#ff6987';
      ctx.fillRect(sx - 2, sy - 5, 2, 2);
      ctx.fillStyle = '#ffe359';
      ctx.fillRect(sx, sy + 1, 2, 2);
    } else {
      ctx.fillStyle = 'rgba(18, 26, 16, 0.24)';
      ctx.fillRect(sx - 7, sy + 2, 14, 2);
      ctx.fillStyle = '#2b1b10';
      ctx.fillRect(sx - 7, sy - 3, 14, 6);
      ctx.fillStyle = flash ? '#ffffff' : '#9c5c32';
      ctx.fillRect(sx - 6, sy - 2, 12, 4);
      ctx.fillStyle = '#499e3d';
      ctx.fillRect(sx - 6, sy - 6, 12, 4);
      ctx.fillStyle = '#ff6987';
      ctx.fillRect(sx - 5, sy - 7, 2, 2);
      ctx.fillStyle = '#ffe359';
      ctx.fillRect(sx - 1, sy - 7, 2, 2);
      ctx.fillStyle = '#75b8ff';
      ctx.fillRect(sx + 3, sy - 7, 2, 2);
    }
  } else if (st.kind === 'scarecrow_decor') {
    ctx.fillStyle = 'rgba(18, 26, 16, 0.28)';
    ctx.fillRect(sx - 4, sy + 2, 8, 3);
    ctx.fillStyle = '#2b1b10';
    ctx.fillRect(sx - 1, sy - 11, 2, 14);
    ctx.fillRect(sx - 5, sy - 8, 10, 2);
    ctx.fillStyle = flash ? '#ffffff' : '#8f5934';
    ctx.fillRect(sx - 1, sy - 10, 1, 12);
    ctx.fillStyle = flash ? '#ffffff' : '#3a6ba3';
    ctx.fillRect(sx - 3, sy - 8, 6, 6);
    ctx.fillStyle = '#e6b84c';
    ctx.fillRect(sx - 5, sy - 8, 2, 2);
    ctx.fillRect(sx + 3, sy - 8, 2, 2);
    ctx.fillStyle = '#f2cc6b';
    ctx.fillRect(sx - 2, sy - 13, 4, 4);
    ctx.fillStyle = '#b57b3c';
    ctx.fillRect(sx - 4, sy - 14, 8, 2);
    ctx.fillStyle = '#d9a44e';
    ctx.fillRect(sx - 2, sy - 16, 4, 2);
  } else if (st.kind === 'training_dummy') {
    ctx.fillStyle = 'rgba(18, 26, 16, 0.28)';
    ctx.fillRect(sx - 4, sy + 2, 8, 3);
    ctx.fillStyle = '#2b1b10';
    ctx.fillRect(sx - 3, sy + 1, 6, 2);
    ctx.fillRect(sx - 1, sy - 12, 2, 14);
    ctx.fillStyle = flash ? '#ffffff' : '#8f5934';
    ctx.fillRect(sx - 1, sy - 11, 1, 12);
    ctx.fillStyle = flash ? '#ffffff' : '#d6b472';
    ctx.fillRect(sx - 3, sy - 9, 6, 7);
    ctx.fillRect(sx - 2, sy - 14, 4, 4);
    if (!flash) {
      ctx.fillStyle = '#b8483e';
      ctx.fillRect(sx - 1, sy - 7, 2, 3);
      ctx.fillRect(sx - 2, sy - 6, 4, 1);
    }
  } else if (st.kind === 'trophy_pedestal') {
    ctx.fillStyle = 'rgba(18, 26, 16, 0.3)';
    ctx.fillRect(sx - 4, sy + 2, 8, 3);
    ctx.fillStyle = '#24292e';
    ctx.fillRect(sx - 4, sy - 6, 8, 9);
    ctx.fillStyle = flash ? '#ffffff' : '#8c96a1';
    ctx.fillRect(sx - 3, sy - 5, 6, 7);
    ctx.fillStyle = '#b5c1cc';
    ctx.fillRect(sx - 3, sy - 5, 6, 2);
    ctx.fillStyle = '#a82a3b';
    ctx.fillRect(sx - 2, sy - 6, 4, 1);
    ctx.fillStyle = flash ? '#ffffff' : '#f2be38';
    ctx.fillRect(sx - 2, sy - 11, 4, 4);
    ctx.fillRect(sx - 1, sy - 7, 2, 1);
    ctx.fillStyle = '#fff08a';
    ctx.fillRect(sx - 2, sy - 11, 2, 2);
  } else if (st.kind === 'monolith_pedestal') {
    const slotted = Boolean(st.slotted);
    const pulse = 0.72 + 0.28 * Math.sin(time * 4.2 + st.tx);
    ctx.fillStyle = 'rgba(14, 18, 22, 0.36)';
    ctx.fillRect(sx - 9, sy + 5, 18, 4);
    // 2x2 carved stepped dais
    ctx.fillStyle = '#1c2329';
    ctx.fillRect(sx - 8, sy - 4, 16, 11);
    ctx.fillStyle = flash ? '#ffffff' : '#586470';
    ctx.fillRect(sx - 7, sy - 3, 14, 9);
    ctx.fillStyle = flash ? '#fff6c7' : '#8596a6';
    ctx.fillRect(sx - 6, sy - 4, 12, 6);
    // Golden concentric socket ring
    ctx.fillStyle = '#d4a342';
    ctx.fillRect(sx - 5, sy - 3, 10, 1);
    ctx.fillRect(sx - 5, sy + 1, 10, 1);
    ctx.fillRect(sx - 5, sy - 3, 1, 5);
    ctx.fillRect(sx + 4, sy - 3, 1, 5);
    if (slotted) {
      // Slotted Monolith obelisk glowing in the center
      ctx.fillStyle = '#18242e';
      ctx.fillRect(sx - 3, sy - 16, 6, 16);
      ctx.fillStyle = flash ? '#ffffff' : '#355066';
      ctx.fillRect(sx - 2, sy - 15, 4, 14);
      ctx.fillStyle = `rgba(122, 245, 255, ${pulse.toFixed(2)})`;
      ctx.fillRect(sx - 1, sy - 13, 2, 10);
      ctx.fillStyle = '#fff3b8';
      ctx.fillRect(sx - 1, sy - 17, 2, 2);
    } else {
      // Empty recessed socket awaiting Monolito del Destello
      ctx.fillStyle = '#1b2229';
      ctx.fillRect(sx - 3, sy - 2, 6, 3);
      ctx.fillStyle = `rgba(122, 245, 255, ${(pulse * 0.65).toFixed(2)})`;
      ctx.fillRect(sx - 1, sy - 1, 2, 1);
    }
  } else if (st.kind === 'sentinel_trophy') {
    const shimmer = 0.75 + 0.25 * Math.sin(time * 3.8 + st.tx);
    ctx.fillStyle = 'rgba(18, 26, 16, 0.3)';
    ctx.fillRect(sx - 4, sy + 2, 8, 3);
    // Dark carved base
    ctx.fillStyle = '#2b1b10';
    ctx.fillRect(sx - 4, sy - 3, 8, 6);
    ctx.fillStyle = flash ? '#ffffff' : '#633c22';
    ctx.fillRect(sx - 3, sy - 2, 6, 4);
    // Miniature Sentinel bust
    ctx.fillStyle = '#181c24';
    ctx.fillRect(sx - 3, sy - 10, 6, 7);
    ctx.fillStyle = flash ? '#ffffff' : '#6c7b91';
    ctx.fillRect(sx - 2, sy - 9, 4, 5);
    ctx.fillStyle = '#e0ad43';
    ctx.fillRect(sx - 3, sy - 11, 2, 2);
    ctx.fillRect(sx + 1, sy - 11, 2, 2);
    ctx.fillStyle = `rgba(122, 245, 255, ${shimmer.toFixed(2)})`;
    ctx.fillRect(sx - 1, sy - 8, 2, 2);
  } else if (st.kind === 'ceramic_vase') {
    const rot = (st.rotation ?? 0) % 4;
    ctx.fillStyle = 'rgba(18, 26, 16, 0.24)';
    ctx.fillRect(sx - 3, sy + 2, 6, 2);
    ctx.fillStyle = '#3d1d12';
    ctx.fillRect(sx - 3, sy - 6, 6, 9);
    ctx.fillStyle = flash ? '#ffffff' : '#b85a35';
    ctx.fillRect(sx - 2, sy - 5, 4, 7);
    ctx.fillStyle = '#e3875b';
    ctx.fillRect(sx - 2, sy - 4, 2, 3);
    ctx.fillStyle = '#ffd166';
    ctx.fillRect(sx - 2, sy - 6, 4, 1);
    ctx.fillRect(rot % 2 === 0 ? sx - 4 : sx + 3, sy - 4, 1, 2);
  } else if (st.kind === 'mine_urn') {
    const intact = Boolean(st.slotted);
    ctx.fillStyle = 'rgba(10, 14, 20, 0.34)';
    ctx.fillRect(sx - 4, sy + 2, 8, 2);
    ctx.fillStyle = '#291710';
    ctx.fillRect(sx - 3, sy - 6, 6, 9);
    ctx.fillStyle = flash ? '#ffffff' : intact ? '#995335' : '#6e493a';
    ctx.fillRect(sx - 2, sy - 5, 4, 7);
    if (intact) {
      ctx.fillStyle = '#e8b654';
      ctx.fillRect(sx - 3, sy - 7, 6, 2);
      ctx.fillRect(sx - 2, sy - 3, 4, 1);
      if (Math.sin(time * 4 + st.tx + st.ty) > 0.3) {
        ctx.fillStyle = '#fff3b8';
        ctx.fillRect(sx + 1, sy - 7, 1, 1);
      }
    } else {
      ctx.fillStyle = '#1b1d24';
      ctx.fillRect(sx - 1, sy - 5, 2, 2);
      ctx.fillRect(sx, sy - 2, 1, 2);
    }
  } else if (st.kind === 'miner_crate') {
    ctx.fillStyle = 'rgba(14, 16, 22, 0.32)';
    ctx.fillRect(sx - 4, sy + 2, 8, 3);
    ctx.fillStyle = '#24170e';
    ctx.fillRect(sx - 4, sy - 5, 8, 8);
    ctx.fillStyle = flash ? '#ffffff' : '#8c5a32';
    ctx.fillRect(sx - 3, sy - 4, 6, 6);
    ctx.fillStyle = '#b87d4b';
    ctx.fillRect(sx - 3, sy - 4, 6, 2);
    ctx.fillStyle = '#5c6670';
    ctx.fillRect(sx - 4, sy - 2, 8, 1);
    ctx.fillStyle = '#ffd15c';
    ctx.fillRect(sx - 1, sy - 2, 2, 2);
  } else if (st.kind === 'fossil_relic') {
    const flip = (st.rotation ?? 0) % 2 === 1;
    ctx.fillStyle = 'rgba(18, 22, 24, 0.30)';
    ctx.fillRect(sx - 4, sy + 2, 8, 2);
    ctx.fillStyle = '#2b2d33';
    ctx.fillRect(sx - 4, sy - 3, 8, 6);
    ctx.fillStyle = flash ? '#ffffff' : '#80878f';
    ctx.fillRect(sx - 3, sy - 2, 6, 4);
    // Mounted spiral ammonite / bone relic
    ctx.fillStyle = '#c9bda0';
    ctx.fillRect(sx - 3, sy - 8, 6, 6);
    ctx.fillStyle = flash ? '#fff6c7' : '#f2ead0';
    ctx.fillRect(sx - 2, sy - 7, 4, 4);
    ctx.fillStyle = '#736851';
    ctx.fillRect(flip ? sx - 1 : sx, sy - 6, 2, 2);
  } else if (st.kind === 'amber_lantern') {
    const glow = Math.sin(time * 7 + st.tx) > 0 ? 1 : 0;
    ctx.fillStyle = 'rgba(18, 22, 18, 0.28)';
    ctx.fillRect(sx - 3, sy + 2, 6, 2);
    ctx.fillStyle = '#242930';
    ctx.fillRect(sx - 2, sy - 10, 4, 12);
    ctx.fillStyle = flash ? '#ffffff' : '#4a5361';
    ctx.fillRect(sx - 1, sy - 9, 2, 10);
    ctx.fillStyle = '#d98014';
    ctx.fillRect(sx - 2, sy - 13, 4, 4);
    ctx.fillStyle = glow ? '#ffea80' : '#ffbf47';
    ctx.fillRect(sx - 1, sy - 12, 2, 2);
    ctx.fillStyle = '#242930';
    ctx.fillRect(sx - 3, sy - 14, 6, 1);
  } else if (st.kind === 'stone_well') {
    const ripple = Math.sin(time * 2.5 + st.tx) > 0 ? 1 : 0;
    ctx.fillStyle = 'rgba(18, 26, 16, 0.30)';
    ctx.fillRect(sx - 7, sy + 3, 14, 4);
    // Limestone circular wall
    ctx.fillStyle = '#333840';
    ctx.fillRect(sx - 7, sy - 4, 14, 8);
    ctx.fillStyle = flash ? '#ffffff' : '#9aa1ab';
    ctx.fillRect(sx - 6, sy - 3, 12, 6);
    ctx.fillStyle = '#c4ccd6';
    ctx.fillRect(sx - 5, sy - 3, 10, 2);
    // Water basin
    ctx.fillStyle = '#1c5f85';
    ctx.fillRect(sx - 4, sy - 2, 8, 3);
    ctx.fillStyle = '#6ec4eb';
    ctx.fillRect(sx - 3 + ripple, sy - 1, 3, 1);
    // Timber posts + pitched slate roof
    ctx.fillStyle = '#5c381f';
    ctx.fillRect(sx - 6, sy - 13, 2, 10);
    ctx.fillRect(sx + 4, sy - 13, 2, 10);
    ctx.fillStyle = '#2c3540';
    ctx.fillRect(sx - 7, sy - 16, 14, 4);
    ctx.fillStyle = '#58697d';
    ctx.fillRect(sx - 6, sy - 15, 12, 2);
  } else if (st.kind === 'carved_monolith') {
    const pulse = 0.65 + 0.35 * Math.sin(time * 3.4 + st.tx + st.ty);
    ctx.fillStyle = 'rgba(14, 20, 20, 0.32)';
    ctx.fillRect(sx - 4, sy + 2, 8, 3);
    ctx.fillStyle = '#1b1f29';
    ctx.fillRect(sx - 4, sy - 14, 8, 17);
    ctx.fillStyle = flash ? '#ffffff' : '#3a4254';
    ctx.fillRect(sx - 3, sy - 13, 6, 15);
    ctx.fillStyle = '#5c667d';
    ctx.fillRect(sx - 3, sy - 13, 2, 12);
    ctx.fillStyle = `rgba(122, 245, 216, ${pulse.toFixed(2)})`;
    ctx.fillRect(sx - 1, sy - 11, 2, 3);
    ctx.fillRect(sx - 1, sy - 6, 2, 4);
    ctx.fillRect(sx - 2, sy - 8, 4, 1);
  } else if (st.kind === 'primordial_stone') {
    drawPrimordialStone(ctx, st, sx, sy, time, flash);
  } else if (st.kind === 'geode_lamp') {
    const glow = 0.7 + 0.3 * Math.sin(time * 4.5 + st.tx);
    ctx.fillStyle = 'rgba(18, 16, 28, 0.30)';
    ctx.fillRect(sx - 4, sy + 2, 8, 2);
    ctx.fillStyle = '#2b2c36';
    ctx.fillRect(sx - 3, sy - 3, 6, 6);
    ctx.fillStyle = flash ? '#ffffff' : '#8b92a1';
    ctx.fillRect(sx - 2, sy - 2, 4, 4);
    // Split geode dome
    ctx.fillStyle = '#38224d';
    ctx.fillRect(sx - 4, sy - 10, 8, 7);
    ctx.fillStyle = `rgba(207, 158, 255, ${glow.toFixed(2)})`;
    ctx.fillRect(sx - 3, sy - 9, 6, 5);
    ctx.fillStyle = '#f5e3ff';
    ctx.fillRect(sx - 1, sy - 8, 2, 3);
  } else if (st.kind === 'stone_planter') {
    ctx.fillStyle = 'rgba(18, 26, 16, 0.24)';
    if (fpW === 1) {
      ctx.fillRect(sx - 4, sy + 5, 8, 2);
      ctx.fillStyle = '#33363d';
      ctx.fillRect(sx - 4, sy - 6, 8, 13);
      ctx.fillStyle = flash ? '#ffffff' : '#858087';
      ctx.fillRect(sx - 3, sy - 5, 6, 11);
      ctx.fillStyle = '#4f9947';
      ctx.fillRect(sx - 2, sy - 6, 4, 10);
      ctx.fillStyle = '#8cf2c2';
      ctx.fillRect(sx - 2, sy - 4, 2, 2);
      ctx.fillStyle = '#ff9ecb';
      ctx.fillRect(sx, sy + 1, 2, 2);
    } else {
      ctx.fillRect(sx - 7, sy + 2, 14, 2);
      ctx.fillStyle = '#33363d';
      ctx.fillRect(sx - 7, sy - 3, 14, 6);
      ctx.fillStyle = flash ? '#ffffff' : '#858087';
      ctx.fillRect(sx - 6, sy - 2, 12, 4);
      ctx.fillStyle = '#4f9947';
      ctx.fillRect(sx - 6, sy - 6, 12, 4);
      ctx.fillStyle = '#8cf2c2';
      ctx.fillRect(sx - 4, sy - 7, 2, 2);
      ctx.fillStyle = '#ffd15c';
      ctx.fillRect(sx, sy - 7, 2, 2);
      ctx.fillStyle = '#ff9ecb';
      ctx.fillRect(sx + 4, sy - 7, 2, 2);
    }
  }
}

function drawPrimordialStone(
  ctx: CanvasRenderingContext2D,
  st: PlacedStructure,
  sx: number,
  sy: number,
  time: number,
  flash: boolean,
): void {
  const stoneIdx = st.stoneIndex ?? 0;
  const lore = getPrimordialStoneLore(stoneIdx);
  const hpRatio = st.maxHp > 0 ? Math.max(0, Math.min(1, st.hp / st.maxHp)) : 1;
  const damaged = hpRatio < 0.999;
  const pulse = 0.68 + 0.32 * Math.sin(time * 2.4 + stoneIdx * 0.95);

  // Colossal ground shadow crater spanning beneath the 7x5 megalith footprint
  ctx.fillStyle = 'rgba(10, 13, 18, 0.44)';
  ctx.fillRect(sx - 34, sy + 5, 68, 12);
  ctx.fillRect(sx - 28, sy + 14, 56, 7);
  ctx.fillRect(sx - 18, sy + 19, 36, 4);
  ctx.fillStyle = 'rgba(8, 10, 14, 0.34)';
  ctx.fillRect(sx - 31, sy + 8, 62, 10);

  // Sculpted pixel-column monolith geometry matching isometric fractured cliff monolith
  const halfW = 32;
  const getStalactiteDrop = (dx: number): number => {
    const adx = Math.abs(dx);
    if (adx <= 2) return 4;
    if (dx === -27 || dx === -26) return 5;
    if (dx >= -23 && dx <= -20) return 3;
    if (dx === -16 || dx === -15) return 5;
    if (dx >= -11 && dx <= -7) return 4;
    if (dx === -4) return 2;
    if (dx >= 4 && dx <= 7) return 5;
    if (dx === 12 || dx === 13) return 4;
    if (dx >= 17 && dx <= 20) return 3;
    if (dx === 25 || dx === 26) return 4;
    if (adx >= 29) return -2;
    return (Math.abs(dx * 7 + stoneIdx * 3) % 3);
  };

  const isVerticalFissure = (dx: number): boolean =>
    dx === -24 || dx === -23 || dx === -13 || dx === -12 || dx === -3 || dx === 10 || dx === 11 || dx === 21;

  // Outer silhouette & rock body drawn in crisp pixel strips
  for (let dx = -halfW; dx <= halfW; dx++) {
    const adx = Math.abs(dx);
    const px = sx + dx;
    const topBackY = sy - 74 + Math.round(adx * (24 / halfW));
    const topFrontY = sy - 36 - Math.round(adx * (14 / halfW));
    const wallBotY = sy + 16 - Math.round(adx * (11 / halfW)) + getStalactiteDrop(dx);

    // Outer dark mineral border
    ctx.fillStyle = '#14171c';
    ctx.fillRect(px, topBackY - 1, 1, wallBotY - topBackY + 3);

    // Top plateau slab fill (sunlit upper stone plateau)
    const topH = Math.max(1, topFrontY - topBackY);
    if (flash) {
      ctx.fillStyle = '#edf3fa';
    } else if (adx >= halfW - 1) {
      ctx.fillStyle = '#2d3338';
    } else if (dx <= -4) {
      ctx.fillStyle = '#585f66';
    } else {
      ctx.fillStyle = '#4c5258';
    }
    ctx.fillRect(px, topBackY, 1, topH);

    // Crisp rim highlight along back edges of top plateau
    if (!flash && adx < halfW - 1) {
      ctx.fillStyle = dx < 0 ? '#747c84' : '#5f666e';
      ctx.fillRect(px, topBackY, 1, 1);
      // Front-top bevel lip separating plateau from sheer vertical cliffs
      ctx.fillStyle = dx < 0 ? '#687078' : '#3a4046';
      ctx.fillRect(px, topFrontY - 1, 1, 1);
    }

    // Sheer vertical cliff wall (split into lit front-left ribs & shadowed front-right face)
    const wallY = topFrontY;
    const wallH = Math.max(1, wallBotY - wallY);
    if (isVerticalFissure(dx)) {
      ctx.fillStyle = '#111418';
      ctx.fillRect(px, wallY - 1, 1, wallH + 1);
      // Notch fissure slightly into the plateau rim
      ctx.fillStyle = '#1d2228';
      ctx.fillRect(px, wallY - 4, 1, 3);
    } else if (dx <= 0) {
      // Front-left face: bright mineral gray with slight biome slate tint & pillar rib bevels
      const isRibLeftEdge = dx === -31 || dx === -22 || dx === -11 || dx === -2;
      const isRibRightShade = dx === -25 || dx === -14 || dx === -4;
      if (flash) {
        ctx.fillStyle = isRibLeftEdge ? '#ffffff' : '#dbe5f0';
      } else if (isRibLeftEdge) {
        ctx.fillStyle = '#737c84';
      } else if (isRibRightShade) {
        ctx.fillStyle = '#3c4248';
      } else {
        ctx.fillStyle = '#535b62';
      }
      ctx.fillRect(px, wallY, 1, wallH);

      // Subtle stone tint banding on mid cliff
      if (!flash && !isRibLeftEdge && !isRibRightShade) {
        ctx.fillStyle = lore.stoneTint;
        ctx.globalAlpha = 0.28;
        ctx.fillRect(px, wallY + 4, 1, Math.max(2, wallH - 10));
        ctx.globalAlpha = 1;
      }

      // Lower jagged fang underside shadow
      if (!flash && wallH > 8) {
        ctx.fillStyle = '#2b3036';
        ctx.fillRect(px, wallBotY - 4, 1, 4);
      }
    } else {
      // Front-right face: deep shadow slate & darker carved ribs
      const isRightRibHighlight = dx === 1 || dx === 12 || dx === 22;
      const isRightRibDeep = dx === 9 || dx === 20 || dx >= 30;
      if (flash) {
        ctx.fillStyle = '#bfd0e3';
      } else if (isRightRibHighlight) {
        ctx.fillStyle = '#3c434a';
      } else if (isRightRibDeep) {
        ctx.fillStyle = '#20252a';
      } else {
        ctx.fillStyle = '#2e343b';
      }
      ctx.fillRect(px, wallY, 1, wallH);

      if (!flash && wallH > 8) {
        ctx.fillStyle = '#1b1f24';
        ctx.fillRect(px, wallBotY - 5, 1, 5);
      }
    }
  }

  // Left & right crisp outer silhouette walls
  ctx.fillStyle = '#14171c';
  ctx.fillRect(sx - 33, sy - 50, 1, 55);
  ctx.fillRect(sx + 33, sy - 50, 1, 55);

  // Horizontal stepped fracture faults & deep shadow cavern pocket on cliff faces
  ctx.fillStyle = '#13161b';
  // Left face stepped faults
  ctx.fillRect(sx - 31, sy - 22, 6, 1);
  ctx.fillRect(sx - 21, sy - 12, 8, 1);
  ctx.fillRect(sx - 10, sy - 18, 7, 2);
  ctx.fillRect(sx - 8, sy - 16, 3, 2);
  ctx.fillRect(sx - 10, sy - 4, 6, 1);
  // Central prow cleft
  ctx.fillRect(sx, sy - 35, 1, 42);
  // Deep fractured cavern shadow across middle of front-right face (reference landmark)
  ctx.fillRect(sx + 2, sy - 20, 8, 1);
  ctx.fillRect(sx + 12, sy - 22, 10, 3);
  ctx.fillRect(sx + 14, sy - 24, 6, 6);
  ctx.fillRect(sx + 16, sy - 18, 3, 6);
  ctx.fillRect(sx + 22, sy - 20, 9, 2);
  ctx.fillRect(sx + 13, sy - 6, 7, 1);

  // --- Vast Ruined Top Plateau Cracks, Moss Overgrowth & Ruin Structures ---
  if (!flash) {
    // Deep plateau tectonic cross-fissures dividing the top surface into giant blocks
    ctx.fillStyle = '#1f2329';
    ctx.fillRect(sx - 23, sy - 56, 20, 1);
    ctx.fillRect(sx - 4, sy - 57, 1, 13);
    ctx.fillRect(sx - 3, sy - 55, 14, 1);
    ctx.fillRect(sx + 10, sy - 58, 13, 1);
    ctx.fillRect(sx + 2, sy - 69, 1, 13);
    ctx.fillRect(sx - 13, sy - 63, 1, 8);
    // Sunlit bevels next to plateau slab cracks
    ctx.fillStyle = '#6c747c';
    ctx.fillRect(sx - 22, sy - 55, 16, 1);
    ctx.fillRect(sx + 11, sy - 57, 11, 1);

    // Lush mossy green patches overgrown across the ruined stone top & draping over cliff lips
    const drawMossPatch = (mx: number, my: number, mw: number, mh: number, drapeLeft = false) => {
      ctx.fillStyle = '#385426';
      ctx.fillRect(mx - 1, my, mw + 2, mh + 1);
      ctx.fillStyle = '#4e7535';
      ctx.fillRect(mx, my, mw, mh);
      ctx.fillStyle = '#6a9646';
      ctx.fillRect(mx + 1, my, Math.max(2, mw - 3), Math.max(1, mh - 1));
      if (drapeLeft) {
        ctx.fillStyle = '#4e7535';
        ctx.fillRect(mx + 1, my + mh, 2, 2);
        ctx.fillRect(mx + mw - 3, my + mh, 2, 2);
      }
    };
    drawMossPatch(sx - 25, sy - 61, 10, 4, true);
    drawMossPatch(sx - 20, sy - 57, 6, 3);
    drawMossPatch(sx - 10, sy - 67, 8, 3);
    drawMossPatch(sx + 14, sy - 59, 9, 4, true);
    drawMossPatch(sx + 19, sy - 55, 6, 3);
    drawMossPatch(sx - 12, sy - 46, 11, 4, true);
    drawMossPatch(sx + 2, sy - 46, 7, 3, true);

    // Stepped ruined stone bridge / altar on back-right plateau (from reference artwork)
    ctx.fillStyle = '#20252b';
    ctx.fillRect(sx + 1, sy - 68, 17, 11);
    ctx.fillStyle = '#4a5056';
    ctx.fillRect(sx + 2, sy - 67, 15, 9);
    // Raised stone bridge curbs
    ctx.fillStyle = '#707880';
    ctx.fillRect(sx + 2, sy - 67, 15, 2);
    ctx.fillRect(sx + 2, sy - 60, 14, 2);
    // Stepped staircase treads descending toward center-left
    ctx.fillStyle = '#626a71';
    ctx.fillRect(sx + 3, sy - 65, 3, 5);
    ctx.fillStyle = '#34393f';
    ctx.fillRect(sx + 6, sy - 65, 1, 5);
    ctx.fillStyle = '#6b737a';
    ctx.fillRect(sx + 7, sy - 65, 4, 5);
    ctx.fillStyle = '#34393f';
    ctx.fillRect(sx + 11, sy - 65, 1, 5);
    ctx.fillStyle = '#5a6168';
    ctx.fillRect(sx + 12, sy - 65, 4, 5);

    // Front-center fallen altar stone block
    ctx.fillStyle = '#20252b';
    ctx.fillRect(sx - 8, sy - 50, 9, 6);
    ctx.fillStyle = '#676f77';
    ctx.fillRect(sx - 7, sy - 49, 7, 3);
    ctx.fillStyle = '#464c52';
    ctx.fillRect(sx - 7, sy - 46, 7, 2);

    // Broken stone pillars / mini-obelisks and weathered wall fragments on the rim
    // Back-top broken slab
    ctx.fillStyle = '#1e2228';
    ctx.fillRect(sx - 9, sy - 73, 10, 4);
    ctx.fillStyle = '#6a727a';
    ctx.fillRect(sx - 8, sy - 72, 8, 2);
    // Far-left jagged wall shard
    ctx.fillStyle = '#1e2228';
    ctx.fillRect(sx - 28, sy - 60, 5, 5);
    ctx.fillStyle = '#687078';
    ctx.fillRect(sx - 27, sy - 59, 3, 3);
    // Mid-plateau pillar stumps
    ctx.fillStyle = '#1e2228';
    ctx.fillRect(sx - 12, sy - 53, 3, 5);
    ctx.fillRect(sx + 1, sy - 55, 4, 6);
    ctx.fillRect(sx + 22, sy - 61, 5, 6);
    ctx.fillStyle = '#717981';
    ctx.fillRect(sx - 11, sy - 52, 2, 3);
    ctx.fillRect(sx + 2, sy - 54, 2, 4);
    ctx.fillRect(sx + 23, sy - 60, 3, 4);
  }

  // --- 3 Towering Carved Vertical Rune Columns (matching reference layout) ---
  // Carved dark rune grooves
  ctx.fillStyle = '#161b21';
  ctx.fillRect(sx - 29, sy - 38, 3, 26); // Rib 1 groove
  ctx.fillRect(sx - 19, sy - 32, 4, 28); // Rib 2 groove
  ctx.fillRect(sx + 5, sy - 24, 4, 27); // Front-right pillar groove

  // Soft glow halo behind the vertical runes
  ctx.globalAlpha = 0.22 * pulse;
  ctx.fillStyle = lore.glowHex;
  ctx.fillRect(sx - 30, sy - 38, 5, 26);
  ctx.fillRect(sx - 20, sy - 32, 6, 28);
  ctx.fillRect(sx + 4, sy - 24, 6, 27);

  // Crisp glowing carved glyph strokes
  ctx.globalAlpha = pulse;
  ctx.fillStyle = lore.runeHex;
  // Column 1 (leftmost cliff rib: 3 glyphs)
  ctx.fillRect(sx - 29, sy - 36, 1, 6);
  ctx.fillRect(sx - 28, sy - 35, 1, 2);
  ctx.fillRect(sx - 27, sy - 36, 1, 5);
  ctx.fillRect(sx - 28, sy - 28, 1, 6);
  ctx.fillRect(sx - 29, sy - 26, 3, 1);
  ctx.fillRect(sx - 29, sy - 19, 3, 1);
  ctx.fillRect(sx - 27, sy - 18, 1, 4);
  ctx.fillRect(sx - 29, sy - 15, 2, 1);

  // Column 2 (wide hero rib: 3 bold glyphs)
  ctx.fillRect(sx - 19, sy - 30, 4, 1);
  ctx.fillRect(sx - 19, sy - 30, 1, 6);
  ctx.fillRect(sx - 16, sy - 29, 1, 5);
  ctx.fillRect(sx - 18, sy - 26, 2, 1);
  ctx.fillRect(sx - 19, sy - 21, 3, 1);
  ctx.fillRect(sx - 17, sy - 21, 1, 7);
  ctx.fillRect(sx - 19, sy - 16, 2, 1);
  ctx.fillRect(sx - 19, sy - 11, 4, 1);
  ctx.fillRect(sx - 18, sy - 10, 1, 4);
  ctx.fillRect(sx - 16, sy - 8, 1, 3);

  // Column 3 (front-right shadowed corner pillar: 3 glowing glyphs)
  ctx.fillRect(sx + 5, sy - 22, 3, 1);
  ctx.fillRect(sx + 5, sy - 22, 1, 6);
  ctx.fillRect(sx + 8, sy - 21, 1, 3);
  ctx.fillRect(sx + 6, sy - 18, 2, 1);
  ctx.fillRect(sx + 5, sy - 13, 1, 5);
  ctx.fillRect(sx + 6, sy - 11, 2, 1);
  ctx.fillRect(sx + 8, sy - 13, 1, 5);
  ctx.fillRect(sx + 6, sy - 5, 3, 1);
  ctx.fillRect(sx + 7, sy - 4, 1, 4);
  ctx.fillRect(sx + 5, sy - 1, 2, 1);

  // Bright core highlights inside the glyphs
  ctx.fillStyle = lore.glowHex;
  ctx.fillRect(sx - 28, sy - 34, 1, 2);
  ctx.fillRect(sx - 18, sy - 28, 1, 2);
  ctx.fillRect(sx - 17, sy - 19, 1, 3);
  ctx.fillRect(sx + 6, sy - 20, 1, 2);
  ctx.fillRect(sx + 6, sy - 11, 2, 1);
  ctx.globalAlpha = 1;

  // --- Progressive Battle Damage Cracks & Hidden HP Bar (visible only once struck) ---
  if (damaged) {
    ctx.fillStyle = '#0e1116';
    if (hpRatio < 0.94) {
      ctx.fillRect(sx - 15, sy - 36, 1, 9);
      ctx.fillRect(sx - 14, sy - 27, 3, 1);
      ctx.fillRect(sx + 2, sy - 31, 1, 8);
    }
    if (hpRatio < 0.65) {
      ctx.fillRect(sx - 26, sy - 42, 1, 11);
      ctx.fillRect(sx - 7, sy - 29, 1, 14);
      ctx.fillRect(sx - 6, sy - 15, 4, 1);
      ctx.fillRect(sx + 10, sy - 36, 1, 12);
      ctx.fillRect(sx + 16, sy - 14, 1, 9);
    }
    if (hpRatio < 0.35) {
      ctx.fillStyle = lore.glowHex;
      ctx.fillRect(sx - 15, sy - 34, 1, 7);
      ctx.fillRect(sx - 7, sy - 27, 1, 11);
      ctx.fillRect(sx + 2, sy - 29, 1, 7);
      ctx.fillRect(sx + 11, sy - 34, 1, 8);
      ctx.fillRect(sx - 2, sy - 44, 3, 2);
    }

  }
}

function drawPrimordialStoneHpBar(
  ctx: CanvasRenderingContext2D,
  st: PlacedStructure,
  camX: number,
  camY: number,
): void {
  if (st.kind !== 'primordial_stone' || st.maxHp <= 0) return;
  const hpRatio = Math.max(0, Math.min(1, st.hp / st.maxHp));
  if (hpRatio >= 0.999) return;
  const sx = snap(st.x - camX);
  const sy = snap(st.y - camY);
  if (sx < -76 || sx > WORLD_WIDTH + 76 || sy < -64 || sy > WORLD_HEIGHT + 96) return;
  const lore = getPrimordialStoneLore(st.stoneIndex ?? 0);
  const barW = 48;
  const fillW = Math.max(1, Math.round(barW * hpRatio));
  const bx = sx - Math.floor(barW / 2);
  const by = sy - 79;
  ctx.fillStyle = '#0f1318';
  ctx.fillRect(bx - 2, by - 2, barW + 4, 7);
  ctx.fillStyle = '#737f8c';
  ctx.fillRect(bx - 1, by - 1, barW + 2, 5);
  ctx.fillStyle = '#1f262e';
  ctx.fillRect(bx, by, barW, 3);
  ctx.fillStyle = hpRatio > 0.35 ? lore.runeHex : '#ff7b54';
  ctx.fillRect(bx, by, fillW, 3);
}

export function getVillageWindowTiles(roof: VillageRoof): Array<{ tx: number; ty: number }> {
  if (!roof.doorSide || roof.doorTx === undefined || roof.doorTy === undefined) return [];
  const dw = roof.doorWidth ?? 1;
  const windows: Array<{ tx: number; ty: number }> = [];
  if (roof.doorSide === 'south') {
    const candidates = [roof.doorTx - 2, roof.doorTx + dw + 1];
    if (roof.tx2 - roof.tx1 >= 12) {
      candidates.push(roof.tx1 + 2, roof.tx2 - 2);
    }
    const added = new Set<number>();
    for (const tx of candidates) {
      if (tx <= roof.tx1 || tx >= roof.tx2) continue;
      if (tx >= roof.doorTx && tx < roof.doorTx + dw) continue;
      if (Array.from(added).some((ex) => Math.abs(ex - tx) <= 1)) continue;
      added.add(tx);
      windows.push({ tx, ty: roof.ty2 });
    }
  } else if (roof.doorSide === 'north') {
    const midX = Math.floor((roof.tx1 + roof.tx2) / 2);
    if (roof.tx2 - roof.tx1 >= 7) {
      windows.push({ tx: roof.tx1 + 2, ty: roof.ty2 });
      if (roof.tx2 - 2 > roof.tx1 + 3) windows.push({ tx: roof.tx2 - 2, ty: roof.ty2 });
    } else {
      windows.push({ tx: midX, ty: roof.ty2 });
    }
  }
  return windows;
}

export function drawVillageBuildingFacade(
  ctx: CanvasRenderingContext2D,
  roof: VillageRoof,
  sim: GameSimulation,
  nightGlow: number,
  camX: number,
  camY: number,
): void {
  if (roof.wallKeys.length > 0) {
    let intact = 0;
    for (const wk of roof.wallKeys) {
      if (sim.structuresByTile.has(wk)) intact++;
    }
    if (intact < Math.ceil(roof.wallKeys.length * 0.45)) return;
  }

  const sx1 = snap(roof.tx1 * TILE_SIZE - camX);
  const sy1 = snap(roof.ty1 * TILE_SIZE - camY);
  const sx2 = snap((roof.tx2 + 1) * TILE_SIZE - camX);
  const sy2 = snap((roof.ty2 + 1) * TILE_SIZE - camY);
  if (sx2 < -20 || sx1 > WORLD_WIDTH + 20 || sy2 < -24 || sy1 > WORLD_HEIGHT + 20) return;

  const litWindow = nightGlow > 0.22;

  for (const w of getVillageWindowTiles(roof)) {
    if (!tileMapHas(sim.structuresByTile, w.tx, w.ty)) continue;
    const wx = snap(w.tx * TILE_SIZE + TILE_SIZE / 2 - camX);
    const wy = snap(w.ty * TILE_SIZE + TILE_SIZE / 2 - camY);
    ctx.fillStyle = '#2b1b10';
    ctx.fillRect(wx - 4, wy - 4, 8, 6);
    ctx.fillStyle = litWindow ? '#ffcf54' : '#4a6b82';
    ctx.fillRect(wx - 3, wy - 3, 6, 4);
    ctx.fillStyle = litWindow ? '#fff6bd' : '#7ba3bd';
    ctx.fillRect(wx - 2, wy - 2, 2, 2);
    ctx.fillStyle = '#3b2414';
    ctx.fillRect(wx - 3, wy - 1, 6, 1);
    ctx.fillRect(wx, wy - 3, 1, 4);
  }

  if (roof.doorTx !== undefined && roof.doorTy !== undefined) {
    const dw = roof.doorWidth ?? 1;
    const halfW = Math.round((dw * TILE_SIZE) / 2);
    const dx = snap((roof.doorTx + dw / 2) * TILE_SIZE - camX);
    const dy = snap(roof.doorTy * TILE_SIZE + TILE_SIZE / 2 - camY);
    if (roof.doorSide === 'south' || roof.doorSide === 'north') {
      ctx.fillStyle = '#3b2414';
      ctx.fillRect(dx - halfW, dy - 7, 2, 11);
      ctx.fillRect(dx + halfW - 2, dy - 7, 2, 11);
      ctx.fillStyle = '#754829';
      ctx.fillRect(dx - halfW, dy - 8, dw * TILE_SIZE, 3);
      ctx.fillStyle = '#c9935b';
      ctx.fillRect(dx - halfW + 2, dy - 7, dw * TILE_SIZE - 4, 1);
    }

    if (roof.doorSide === 'south' && roof.role && roof.role !== 'cottage' && roof.role !== 'tower') {
      const signX = dx + halfW + 4;
      const signY = dy - 1;
      ctx.fillStyle = '#2b1b10';
      ctx.fillRect(signX - 3, signY - 3, 7, 5);
      ctx.fillStyle =
        roof.role === 'bakery'
          ? '#ffd15c'
          : roof.role === 'smithy'
            ? '#9aa8b8'
            : roof.role === 'tavern'
              ? '#ff9947'
              : roof.role === 'hall'
                ? '#d94848'
                : '#80c45e';
      ctx.fillRect(signX - 2, signY - 2, 5, 3);
      if (roof.role === 'hall') {
        ctx.fillStyle = '#ffe56b';
        ctx.fillRect(signX, signY - 2, 1, 3);
      }
    }
  }
}

export const ROOF_PALETTES: Record<
  VillageRoof['style'],
  { dark: string; mid: string; light: string; ridge: string }
> = {
  thatch: { dark: '#8c6626', mid: '#c99838', light: '#ebc45e', ridge: '#5e4116' },
  terracotta: { dark: '#823426', mid: '#bf4f39', light: '#e07258', ridge: '#521f17' },
  slate: { dark: '#35404d', mid: '#526378', light: '#768ca6', ridge: '#222933' },
  timber: { dark: '#4d301c', mid: '#7d4c2a', light: '#a66b40', ridge: '#2e1b0f' },
  mossy: { dark: '#395439', mid: '#56784f', light: '#769c68', ridge: '#263827' },
  temple: { dark: '#735a30', mid: '#bfa054', light: '#ebd07f', ridge: '#543f1c' },
};

export function drawVillageRoof(
  ctx: CanvasRenderingContext2D,
  roof: VillageRoof,
  sim: GameSimulation,
  camX: number,
  camY: number,
): void {
  // Hide roof cleanly if more than half of the building's perimeter walls were dismantled
  if (roof.wallKeys.length > 0) {
    let intact = 0;
    for (const wk of roof.wallKeys) {
      if (sim.structuresByTile.has(wk)) intact++;
    }
    if (intact < Math.ceil(roof.wallKeys.length * 0.45)) return;
  }

  const wx1 = roof.tx1 * TILE_SIZE;
  const wy1 = roof.ty1 * TILE_SIZE;
  const wx2 = (roof.tx2 + 1) * TILE_SIZE;
  const wy2 = (roof.ty2 + 1) * TILE_SIZE;

  const sx1 = snap(wx1 - camX);
  const sy1 = snap(wy1 - camY);
  const sx2 = snap(wx2 - camX);
  const sy2 = snap(wy2 - camY);
  if (sx2 < -18 || sx1 > WORLD_WIDTH + 18 || sy2 < -24 || sy1 > WORLD_HEIGHT + 18) return;

  const playerInside =
    sim.player.x >= wx1 + 3 &&
    sim.player.x <= wx2 - 3 &&
    sim.player.y >= wy1 + 3 &&
    sim.player.y <= wy2 - 3;

  const oldAlpha = ctx.globalAlpha;
  if (playerInside) {
    ctx.globalAlpha = 0.14;
  }

  const pal = ROOF_PALETTES[roof.style] ?? ROOF_PALETTES.thatch;
  const rx = sx1 - 3;
  const rw = sx2 - sx1 + 6;
  const ry = sy1 - 13;
  const rh = sy2 - sy1 + 2;

  // Soft eave drop shadow over front facade
  ctx.fillStyle = 'rgba(18, 22, 20, 0.24)';
  ctx.fillRect(rx + 2, ry + rh, rw - 4, 3);

  if (roof.role === 'tower') {
    // Stone bastion crenellations + pointed slate turret cap + pennant banner
    ctx.fillStyle = '#24292e';
    ctx.fillRect(rx + 1, ry + 3, rw - 2, rh - 3);
    ctx.fillStyle = '#65707d';
    ctx.fillRect(rx + 2, ry + 4, rw - 4, rh - 5);
    // Battlement merlons along top and bottom rim
    ctx.fillStyle = '#9aa6b5';
    for (let mx = rx + 2; mx < rx + rw - 4; mx += 10) {
      ctx.fillRect(mx, ry + 1, 6, 4);
      ctx.fillRect(mx, ry + rh - 4, 6, 3);
    }
    // Pyramidal center turret roof
    const tx = rx + 6;
    const tw = rw - 12;
    const ty = ry + 6;
    const th = rh - 12;
    ctx.fillStyle = '#222933';
    ctx.fillRect(tx, ty, tw, th);
    ctx.fillStyle = pal.mid;
    ctx.fillRect(tx + 2, ty + 2, tw - 4, th - 4);
    ctx.fillStyle = pal.light;
    ctx.fillRect(tx + 5, ty + 4, Math.max(4, tw - 10), Math.max(4, th - 8));
    // Guard tower flagpole & fluttering pennant
    const fx = snap(rx + rw / 2);
    const fy = ry + 6;
    const wave = Math.sin(sim.time * 5 + roof.tx1) > 0 ? 1 : 0;
    ctx.fillStyle = '#3b2414';
    ctx.fillRect(fx, fy - 12, 2, 13);
    ctx.fillStyle = '#d94141';
    ctx.fillRect(fx + 2, fy - 11 + wave, 7, 4);
    ctx.fillStyle = '#ffd15c';
    ctx.fillRect(fx + 2, fy - 10 + wave, 4, 2);
  } else if (roof.roofAxis === 'ns') {
    const ridgeX = rx + Math.floor(rw * 0.5);
    // Outer timber border
    ctx.fillStyle = '#24160c';
    ctx.fillRect(rx, ry, rw, rh);
    // Left sunlit slope & right shaded slope
    ctx.fillStyle = pal.mid;
    ctx.fillRect(rx + 1, ry + 1, Math.max(4, ridgeX - rx - 1), rh - 2);
    ctx.fillStyle = pal.light;
    ctx.fillRect(rx + 3, ry + 3, Math.max(3, Math.floor((ridgeX - rx) * 0.55)), rh - 6);
    ctx.fillStyle = pal.dark;
    ctx.fillRect(ridgeX, ry + 1, Math.max(4, rx + rw - ridgeX - 1), rh - 2);
    // Shingle accents
    ctx.fillStyle = pal.dark;
    for (let sx = rx + 5; sx < ridgeX - 2; sx += 6) {
      for (let sy = ry + 4 + ((sx % 12 === 0) ? 3 : 0); sy < ry + rh - 4; sy += 7) {
        ctx.fillRect(sx, sy, 1, 3);
      }
    }
    // Vertical ridge beam + top/bottom gable trim
    ctx.fillStyle = pal.ridge;
    ctx.fillRect(ridgeX - 1, ry + 1, 3, rh - 2);
    ctx.fillStyle = '#3b2414';
    ctx.fillRect(rx + 1, ry + 1, rw - 2, 2);
    ctx.fillRect(rx + 1, ry + rh - 3, rw - 2, 2);
  } else {
    const ridgeY = ry + Math.floor(rh * 0.46);
    // Outer timber border
    ctx.fillStyle = '#24160c';
    ctx.fillRect(rx, ry, rw, rh);

    // Back slope (slightly shaded)
    ctx.fillStyle = pal.dark;
    ctx.fillRect(rx + 1, ry + 1, rw - 2, Math.max(4, ridgeY - ry));

    // Front pitched slope + sunlit highlight band
    ctx.fillStyle = pal.mid;
    ctx.fillRect(rx + 1, ridgeY, rw - 2, Math.max(4, ry + rh - ridgeY - 1));
    ctx.fillStyle = pal.light;
    ctx.fillRect(rx + 2, ridgeY + 2, rw - 4, Math.max(3, Math.floor((ry + rh - ridgeY) * 0.55)));

    // Subtle pixel shingle rows
    ctx.fillStyle = pal.dark;
    for (let sy = ridgeY + 5; sy < ry + rh - 2; sy += 6) {
      for (let sx = rx + 4 + ((sy % 12 === 0) ? 3 : 0); sx < rx + rw - 4; sx += 7) {
        ctx.fillRect(sx, sy, 3, 1);
      }
    }

    // Center ridge cap beam
    ctx.fillStyle = pal.ridge;
    ctx.fillRect(rx + 1, ridgeY - 1, rw - 2, 3);

    // Gable trim on left/right ends
    ctx.fillStyle = '#3b2414';
    ctx.fillRect(rx + 1, ry + 1, 2, rh - 2);
    ctx.fillRect(rx + rw - 3, ry + 1, 2, rh - 2);

    // Town Hall bell cupola ornament
    if (roof.role === 'hall') {
      const cx = snap(rx + rw / 2);
      ctx.fillStyle = '#24160c';
      ctx.fillRect(cx - 7, ridgeY - 11, 14, 11);
      ctx.fillStyle = '#e3b85a';
      ctx.fillRect(cx - 6, ridgeY - 10, 12, 9);
      ctx.fillStyle = '#754829';
      ctx.fillRect(cx - 4, ridgeY - 6, 8, 5);
      ctx.fillStyle = '#ffd954';
      ctx.fillRect(cx - 2, ridgeY - 5, 4, 3);
      ctx.fillStyle = '#b84b3e';
      ctx.fillRect(cx - 8, ridgeY - 13, 16, 4);
      ctx.fillStyle = '#ffd954';
      ctx.fillRect(cx - 1, ridgeY - 16, 2, 3);
    }
  }

  // Optional brick chimney + live smoke puff when hearth inside is burning
  if (roof.hasChimney) {
    const chX = snap(roof.chimneyTx * TILE_SIZE + 1 - camX);
    const chY = snap(ry - 2);
    ctx.fillStyle = '#24160c';
    ctx.fillRect(chX - 1, chY - 5, 8, 8);
    ctx.fillStyle = '#6e4e44';
    ctx.fillRect(chX, chY - 4, 6, 6);
    ctx.fillStyle = '#997468';
    ctx.fillRect(chX, chY - 4, 6, 2);

    const hearth = getStructureAtTileFromMap(sim.structuresByTile, roof.chimneyTx, roof.chimneyTy);
    if (hearth && (hearth.kind === 'furnace' || hearth.kind === 'campfire')) {
      for (let i = 0; i < 2; i++) {
        const phase = (sim.time * 0.75 + i * 0.5 + roof.chimneyTx * 0.13) % 1;
        const puffX = snap(chX + 2 + Math.sin(phase * 5 + roof.chimneyTy) * 2.5);
        const puffY = snap(chY - 7 - phase * 11);
        ctx.fillStyle = `rgba(225, 228, 232, ${(0.55 * (1 - phase)).toFixed(2)})`;
        ctx.fillRect(puffX, puffY, 3, 3);
      }
    }
  }

  ctx.globalAlpha = oldAlpha;
}

export const TUFT_OX = 6;
export const TUFT_OY = 13;
export const TUFT_W = 14;
export const TUFT_H = 17;
export const CUT_TUFT_OX = 4;
export const CUT_TUFT_OY = 2;
export const CUT_TUFT_W = 8;
export const CUT_TUFT_H = 4;

export interface TuftSpriteBundle {
  staticOnly: boolean;
  base?: HTMLCanvasElement;
  crown?: HTMLCanvasElement;
  combined: HTMLCanvasElement;
  combinedOffsets?: (HTMLCanvasElement | undefined)[];
}

export const cutTuftSpriteCache = new Map<string, HTMLCanvasElement>();
export const tuftSpriteCache = new Map<string, TuftSpriteBundle>();
export const stoneSpriteCache = new Map<string, HTMLCanvasElement>();
export const treeTrunkSpriteCache = new Map<string, HTMLCanvasElement>();
export const treeCanopySpriteCache = new Map<string, HTMLCanvasElement>();
const PROP_SPRITE_CACHE_LIMIT = 256;
let starveVignetteCanvas: HTMLCanvasElement | null = null;
let warnVignetteCanvas: HTMLCanvasElement | null = null;

export function getHungerVignetteCanvas(starving: boolean): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  if (starving && starveVignetteCanvas) return starveVignetteCanvas;
  if (!starving && warnVignetteCanvas) return warnVignetteCanvas;

  const c = document.createElement('canvas');
  c.width = WORLD_WIDTH;
  c.height = WORLD_HEIGHT;
  const g = c.getContext('2d');
  if (g) {
    const cx = WORLD_WIDTH * 0.5;
    const cy = WORLD_HEIGHT * 0.5;
    const outerR = Math.hypot(cx, cy);
    const innerR = Math.min(cx, cy) * 0.56;
    const grad = g.createRadialGradient(cx, cy, innerR, cx, cy, outerR);
    grad.addColorStop(0, 'rgba(0, 0, 0, 0)');
    if (starving) {
      grad.addColorStop(0.62, 'rgba(145, 24, 18, 0.45)');
      grad.addColorStop(1, 'rgba(190, 28, 20, 1)');
    } else {
      grad.addColorStop(0.7, 'rgba(165, 82, 24, 0.35)');
      grad.addColorStop(1, 'rgba(195, 96, 26, 1)');
    }
    g.fillStyle = grad;
    g.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);
  }
  if (starving) {
    starveVignetteCanvas = c;
  } else {
    warnVignetteCanvas = c;
  }
  return c;
}

export function getBoundedSprite(
  cache: Map<string, HTMLCanvasElement>,
  key: string,
  w: number,
  h: number,
  draw: (ctx: CanvasRenderingContext2D) => void,
): HTMLCanvasElement {
  const existing = cache.get(key);
  if (existing) return existing;
  if (cache.size >= PROP_SPRITE_CACHE_LIMIT) {
    const oldest = cache.keys().next().value;
    if (oldest !== undefined) cache.delete(oldest);
  }
  const sprite = createOffscreenSprite(w, h, draw);
  cache.set(key, sprite);
  return sprite;
}

function isStaticTuftKind(kind: GrassTuft['kind']): boolean {
  return (
    kind === 'glow_mushroom' ||
    kind === 'blue_mushroom' ||
    kind === 'mushroom' ||
    kind === 'cactus'
  );
}

function isPaletteIndependentTuftKind(kind: GrassTuft['kind']): boolean {
  return (
    kind === 'cave_root' ||
    kind === 'sun_flower' ||
    kind === 'moon_moss' ||
    kind === 'fire_leaf' ||
    kind === 'berry_bush' ||
    kind === 'bramble' ||
    kind === 'autumn_fern' ||
    kind === 'frost_bloom' ||
    kind === 'bog_reed'
  );
}

export function getCutTuftSprite(palette: BiomePalette): HTMLCanvasElement {
  const cached = cutTuftSpriteCache.get(palette.id);
  if (cached) return cached;
  const sprite = createOffscreenSprite(CUT_TUFT_W, CUT_TUFT_H, (c) => {
    const ox = CUT_TUFT_OX;
    const oy = CUT_TUFT_OY;
    c.fillStyle = palette.bladeBase;
    c.fillRect(ox - 3, oy - 1, 2, 2);
    c.fillRect(ox + 1, oy, 2, 2);
  });
  cutTuftSpriteCache.set(palette.id, sprite);
  return sprite;
}

function paintTuftBasePixels(c: CanvasRenderingContext2D, kind: GrassTuft['kind'], palette: BiomePalette): void {
  const sx = TUFT_OX;
  const sy = TUFT_OY;
  c.fillStyle = 'rgba(20, 35, 18, 0.22)';
  c.fillRect(sx - 4, sy + 1, 8, 3);

  if (kind === 'glow_mushroom') {
    c.fillStyle = '#14262b';
    c.fillRect(sx - 3, sy - 3, 6, 4);
    c.fillStyle = '#a8e8e0';
    c.fillRect(sx - 1, sy - 3, 3, 4);
    c.fillStyle = '#1fa89a';
    c.fillRect(sx - 4, sy - 6, 8, 4);
    c.fillStyle = '#4de8cf';
    c.fillRect(sx - 3, sy - 7, 6, 3);
    c.fillStyle = '#b8fff3';
    c.fillRect(sx - 2, sy - 6, 2, 1);
    c.fillRect(sx + 1, sy - 5, 1, 1);
    c.fillStyle = '#92d9cf';
    c.fillRect(sx + 3, sy - 2, 2, 2);
    c.fillStyle = '#4de8cf';
    c.fillRect(sx + 2, sy - 4, 4, 2);
    return;
  }

  if (kind === 'cave_root') {
    c.fillStyle = '#2b2016';
    c.fillRect(sx - 4, sy - 2, 8, 4);
    c.fillStyle = '#63462c';
    c.fillRect(sx - 3, sy - 4, 2, 5);
    c.fillRect(sx + 1, sy - 5, 2, 6);
    c.fillRect(sx - 1, sy - 6, 2, 7);
    return;
  }

  if (kind === 'blue_mushroom') {
    c.fillStyle = '#182436';
    c.fillRect(sx - 3, sy - 3, 6, 4);
    c.fillStyle = '#d4ebff';
    c.fillRect(sx - 1, sy - 3, 3, 4);
    c.fillStyle = '#2d68c4';
    c.fillRect(sx - 4, sy - 6, 8, 4);
    c.fillStyle = '#5ca8ff';
    c.fillRect(sx - 3, sy - 7, 6, 3);
    c.fillStyle = '#d6f2ff';
    c.fillRect(sx - 2, sy - 6, 2, 1);
    c.fillRect(sx + 1, sy - 5, 1, 1);
    return;
  }

  if (kind === 'sun_flower') {
    c.fillStyle = '#387d32';
    c.fillRect(sx - 1, sy - 5, 2, 6);
    c.fillRect(sx - 3, sy - 3, 2, 1);
    c.fillRect(sx + 1, sy - 2, 2, 1);
    return;
  }

  if (kind === 'moon_moss') {
    c.fillStyle = '#224f4e';
    c.fillRect(sx - 4, sy - 2, 8, 4);
    return;
  }

  if (kind === 'fire_leaf') {
    c.fillStyle = '#6e201b';
    c.fillRect(sx - 3, sy - 3, 6, 4);
    return;
  }

  if (kind === 'mushroom') {
    c.fillStyle = '#3d281b';
    c.fillRect(sx - 3, sy - 3, 6, 4);
    c.fillStyle = '#e8dec5';
    c.fillRect(sx - 1, sy - 3, 3, 4);
    c.fillStyle = '#b84b36';
    c.fillRect(sx - 4, sy - 6, 8, 4);
    c.fillStyle = '#d96948';
    c.fillRect(sx - 3, sy - 7, 6, 3);
    c.fillStyle = '#fff5db';
    c.fillRect(sx - 2, sy - 6, 2, 1);
    c.fillRect(sx + 1, sy - 5, 1, 1);
    c.fillStyle = '#d6c7a5';
    c.fillRect(sx + 3, sy - 2, 2, 2);
    c.fillStyle = '#c45b3e';
    c.fillRect(sx + 2, sy - 4, 4, 2);
    return;
  }

  if (kind === 'berry_bush') {
    c.fillStyle = '#265c2b';
    c.fillRect(sx - 5, sy - 5, 10, 7);
    return;
  }

  if (kind === 'bramble') {
    c.fillStyle = '#384f29';
    c.fillRect(sx - 5, sy - 4, 10, 6);
    return;
  }

  if (kind === 'autumn_fern') {
    c.fillStyle = '#752b18';
    c.fillRect(sx - 4, sy - 3, 8, 5);
    return;
  }

  if (kind === 'frost_bloom') {
    c.fillStyle = '#2c5c69';
    c.fillRect(sx - 1, sy - 4, 2, 5);
    c.fillRect(sx - 3, sy - 2, 2, 1);
    c.fillRect(sx + 1, sy - 2, 2, 1);
    return;
  }

  if (kind === 'bog_reed') {
    c.fillStyle = '#1f4a36';
    c.fillRect(sx - 3, sy - 4, 7, 5);
    return;
  }

  if (kind === 'cactus') {
    c.fillStyle = '#204d26';
    c.fillRect(sx - 2, sy - 10, 4, 11);
    c.fillRect(sx - 5, sy - 7, 3, 4);
    c.fillRect(sx + 2, sy - 8, 3, 4);
    c.fillStyle = '#3b8c42';
    c.fillRect(sx - 1, sy - 9, 2, 9);
    c.fillRect(sx - 4, sy - 6, 2, 3);
    c.fillRect(sx + 2, sy - 7, 2, 3);
    c.fillStyle = '#d9e3b8';
    c.fillRect(sx - 2, sy - 6, 1, 1);
    c.fillRect(sx + 1, sy - 4, 1, 1);
    c.fillStyle = '#eb5278';
    c.fillRect(sx - 1, sy - 12, 3, 2);
    c.fillStyle = '#ffd666';
    c.fillRect(sx, sy - 12, 1, 1);
    return;
  }

  const tall = kind === 'dense' ? 2 : 0;
  c.fillStyle = palette.bladeBase;
  c.fillRect(sx - 4, sy - 3 - tall, 8, 5 + tall);
}

function paintTuftCrownPixels(c: CanvasRenderingContext2D, kind: GrassTuft['kind'], palette: BiomePalette): void {
  const sx = TUFT_OX;
  const sy = TUFT_OY;

  if (kind === 'cave_root') {
    c.fillStyle = '#3da87e';
    c.fillRect(sx - 3, sy - 6, 2, 2);
    c.fillRect(sx + 1, sy - 7, 2, 2);
    c.fillStyle = '#9cf7ce';
    c.fillRect(sx - 1, sy - 7, 2, 2);
    return;
  }

  if (kind === 'sun_flower') {
    c.fillStyle = '#f5a623';
    c.fillRect(sx - 3, sy - 9, 6, 5);
    c.fillStyle = '#ffe55c';
    c.fillRect(sx - 2, sy - 10, 4, 6);
    c.fillStyle = '#6b3b18';
    c.fillRect(sx - 1, sy - 8, 2, 2);
    return;
  }

  if (kind === 'moon_moss') {
    c.fillStyle = '#5bb8a8';
    c.fillRect(sx - 3, sy - 4, 6, 3);
    c.fillStyle = '#b8fff3';
    c.fillRect(sx - 2, sy - 5, 2, 2);
    c.fillRect(sx + 1, sy - 4, 1, 1);
    return;
  }

  if (kind === 'fire_leaf') {
    c.fillStyle = '#d9452b';
    c.fillRect(sx - 3, sy - 6, 6, 4);
    c.fillStyle = '#ff9d3b';
    c.fillRect(sx - 2, sy - 7, 4, 3);
    c.fillStyle = '#ffe878';
    c.fillRect(sx - 1, sy - 8, 2, 2);
    return;
  }

  if (kind === 'berry_bush') {
    c.fillStyle = '#3f8a3b';
    c.fillRect(sx - 4, sy - 7, 8, 6);
    c.fillStyle = '#6ec454';
    c.fillRect(sx - 3, sy - 8, 5, 3);
    c.fillStyle = '#eb465f';
    c.fillRect(sx - 3, sy - 5, 2, 2);
    c.fillRect(sx + 1, sy - 6, 2, 2);
    c.fillRect(sx - 1, sy - 3, 2, 2);
    return;
  }

  if (kind === 'bramble') {
    c.fillStyle = '#58783b';
    c.fillRect(sx - 4, sy - 7, 8, 6);
    c.fillStyle = '#b55b6c';
    c.fillRect(sx - 2, sy - 6, 2, 2);
    c.fillRect(sx + 2, sy - 4, 2, 2);
    return;
  }

  if (kind === 'autumn_fern') {
    c.fillStyle = '#c45425';
    c.fillRect(sx - 4, sy - 6, 8, 4);
    c.fillStyle = '#eb8d3b';
    c.fillRect(sx - 3, sy - 8, 3, 3);
    c.fillRect(sx + 1, sy - 7, 3, 3);
    c.fillStyle = '#ffd16b';
    c.fillRect(sx - 1, sy - 8, 2, 2);
    return;
  }

  if (kind === 'frost_bloom') {
    c.fillStyle = '#53b8db';
    c.fillRect(sx - 3, sy - 8, 6, 5);
    c.fillStyle = '#b5f2ff';
    c.fillRect(sx - 2, sy - 9, 4, 5);
    c.fillStyle = '#ffffff';
    c.fillRect(sx - 1, sy - 8, 2, 2);
    return;
  }

  if (kind === 'bog_reed') {
    c.fillStyle = '#478757';
    c.fillRect(sx - 2, sy - 9, 1, 8);
    c.fillRect(sx, sy - 11, 1, 10);
    c.fillRect(sx + 2, sy - 8, 1, 7);
    c.fillStyle = '#6e3c23';
    c.fillRect(sx - 2, sy - 10, 2, 3);
    c.fillRect(sx, sy - 12, 2, 3);
    return;
  }

  const tall = kind === 'dense' ? 2 : 0;
  const isGolden = palette.id === 'golden_terrace';
  const isTwilight = palette.id === 'twilight_garden';
  const isMossy = palette.id === 'mossy_ruins';
  const isAutumn = palette.id === 'autumn_maple';
  const isFrost = palette.id === 'frost_pine';
  const isFen = palette.id === 'misty_fen';
  const isCanyon = palette.id === 'red_canyon';

  c.fillStyle = isGolden && kind === 'dense' ? '#cf9e44' : palette.bladeMid;
  c.fillRect(sx - 3, sy - 5 - tall, 6, 5 + tall);
  c.fillStyle = isGolden && kind === 'dense' ? '#f2cc68' : palette.bladeTip;
  c.fillRect(sx - 2, sy - 6 - tall, 2, 3);
  c.fillRect(sx + 1, sy - 5 - tall, 2, 3);
  if ((isMossy || isFen || isAutumn) && kind === 'dense') {
    c.fillStyle = isAutumn ? '#d97536' : isFen ? '#4ea37d' : '#52a361';
    c.fillRect(sx - 4, sy - 5, 2, 2);
    c.fillRect(sx + 2, sy - 5, 2, 2);
  }
  if (isFrost && kind === 'dense') {
    c.fillStyle = '#e0f5ff';
    c.fillRect(sx - 2, sy - 7, 2, 1);
    c.fillRect(sx + 1, sy - 6, 2, 1);
  }

  if (kind === 'dandelion') {
    c.fillStyle = isTwilight ? '#f5e898' : isGolden || isAutumn ? '#ff9d3b' : isCanyon ? '#ff7a47' : isFrost ? '#b8f0ff' : '#ffe55c';
    c.fillRect(sx - 2, sy - 7, 4, 3);
    c.fillStyle = isTwilight || isFrost ? '#ffffff' : isGolden ? '#ffd66b' : '#fff9ba';
    c.fillRect(sx - 1, sy - 7, 2, 2);
  } else if (kind === 'daisy') {
    c.fillStyle = isTwilight ? '#dfd4ff' : isGolden || isAutumn ? '#fff0cf' : isFrost ? '#e3f9ff' : '#ffffff';
    c.fillRect(sx - 2, sy - 7, 4, 3);
    c.fillStyle = isTwilight ? '#7de6ff' : isGolden || isCanyon ? '#e66345' : isFen ? '#7be3b5' : '#ffcf4d';
    c.fillRect(sx - 1, sy - 6, 2, 1);
  } else if (kind === 'clover') {
    c.fillStyle = isTwilight ? '#7ac7ad' : isGolden ? '#b8d156' : isAutumn ? '#d98c45' : isFen ? '#5cc28e' : '#92f06c';
    c.fillRect(sx - 3, sy - 5, 6, 4);
    c.fillStyle = isTwilight ? '#d4b8ff' : isFrost ? '#bff2ff' : '#ffe978';
    c.fillRect(sx, sy - 6, 2, 2);
  }
}

export function getTuftSpriteBundle(kind: GrassTuft['kind'], palette: BiomePalette): TuftSpriteBundle {
  const staticOnly = isStaticTuftKind(kind);
  const key = staticOnly
    ? `static:${kind}`
    : isPaletteIndependentTuftKind(kind)
      ? kind
      : `${palette.id}:${kind}`;
  const cached = tuftSpriteCache.get(key);
  if (cached) return cached;

  if (staticOnly) {
    const combined = createOffscreenSprite(TUFT_W, TUFT_H, (c) => paintTuftBasePixels(c, kind, palette));
    const bundle: TuftSpriteBundle = { staticOnly: true, combined };
    tuftSpriteCache.set(key, bundle);
    return bundle;
  }

  const base = createOffscreenSprite(TUFT_W, TUFT_H, (c) => paintTuftBasePixels(c, kind, palette));
  const crown = createOffscreenSprite(TUFT_W, TUFT_H, (c) => paintTuftCrownPixels(c, kind, palette));
  const combined = createOffscreenSprite(TUFT_W, TUFT_H, (c) => {
    c.drawImage(base, 0, 0);
    c.drawImage(crown, 0, 0);
  });
  const bundle: TuftSpriteBundle = { staticOnly: false, base, crown, combined };
  tuftSpriteCache.set(key, bundle);
  return bundle;
}

export function getTuftCombinedOffset(bundle: TuftSpriteBundle, bxInt: number): HTMLCanvasElement {
  if (bxInt === 0 || bundle.staticOnly) return bundle.combined;
  const idx = bxInt + 2; // maps -2..2 -> 0..4
  if (!bundle.combinedOffsets) {
    bundle.combinedOffsets = [undefined, undefined, bundle.combined, undefined, undefined];
  }
  const existing = bundle.combinedOffsets[idx];
  if (existing) return existing;
  const sprite = createOffscreenSprite(TUFT_W, TUFT_H, (c) => {
    c.drawImage(bundle.base!, 0, 0);
    c.drawImage(bundle.crown!, bxInt, 0);
  });
  bundle.combinedOffsets[idx] = sprite;
  return sprite;
}

export function drawTuft(
  ctx: CanvasRenderingContext2D,
  tuft: GrassTuft,
  palette: BiomePalette,
  time: number,
  windAmp: number,
  camX: number,
  camY: number,
): void {
  const sx = snap(tuft.x - camX);
  const sy = snap(tuft.y - camY);
  if (sx < -16 || sx > WORLD_WIDTH + 16 || sy < -16 || sy > WORLD_HEIGHT + 16) return;
  if (typeof document === 'undefined') return;

  if (tuft.isCut) {
    ctx.drawImage(getCutTuftSprite(palette), sx - CUT_TUFT_OX, sy - CUT_TUFT_OY);
    return;
  }

  const bundle = getTuftSpriteBundle(tuft.kind, palette);
  if (bundle.staticOnly) {
    ctx.drawImage(bundle.combined, sx - TUFT_OX, sy - TUFT_OY);
    return;
  }

  const wind =
    Math.sin(time * (windAmp > 1.3 ? 3.8 : 2.1) + tuft.tx * 0.55 + tuft.ty * 0.25 + tuft.phaseOffset * 0.4) *
    0.95 *
    windAmp;
  const by = snap(tuft.bendY * 1.8);
  if (by === 0) {
    const bxInt = Math.max(-2, Math.min(2, Math.round(tuft.bendX * 3.6 + wind)));
    ctx.drawImage(getTuftCombinedOffset(bundle, bxInt), sx - TUFT_OX, sy - TUFT_OY);
    return;
  }

  const bx = snap(tuft.bendX * 3.6 + wind);
  ctx.drawImage(bundle.base!, sx - TUFT_OX, sy - TUFT_OY);
  ctx.drawImage(bundle.crown!, sx - TUFT_OX + bx, sy - TUFT_OY + by);
}

export const STONE_SPRITE_W = 24;
export const STONE_SPRITE_H = 24;
export const STONE_SPRITE_OX = 12;
export const STONE_SPRITE_OY = 16;

export function paintStonePixels(
  ctx: CanvasRenderingContext2D,
  sx: number,
  sy: number,
  stone: StoneEntity,
  palette: BiomePalette,
): void {
  const w = stone.size === 'medium' ? 14 : 11;
  const h = stone.size === 'medium' ? 10 : 8;
  const flash = stone.hitFlash > 0;

  ctx.fillStyle = 'rgba(20, 28, 18, 0.25)';
  ctx.fillRect(sx - w / 2 - 1, sy + 1, w + 2, 4);

  if (isGemOre(stone.oreKind)) {
    const gv = GEM_ORE_VISUALS[stone.oreKind];
    ctx.fillStyle = flash ? '#ffffff' : '#354052';
    ctx.fillRect(sx - 6, sy - 3, 12, 5);
    ctx.fillStyle = flash ? '#ffffff' : gv.dark;
    ctx.fillRect(sx - 5, sy - 9, 4, 9);
    ctx.fillRect(sx + 1, sy - 8, 4, 8);
    ctx.fillRect(sx - 2, sy - 12, 5, 11);
    ctx.fillStyle = flash ? '#ffffff' : gv.main;
    ctx.fillRect(sx - 4, sy - 8, 2, 6);
    ctx.fillRect(sx - 1, sy - 11, 3, 8);
    ctx.fillRect(sx + 2, sy - 7, 2, 5);
    ctx.fillStyle = gv.light;
    ctx.fillRect(sx - 1, sy - 10, 1, 4);
    return;
  }

  const customPal =
    stone.rockKind && stone.rockKind !== 'stone'
      ? STONE_ROCK_BY_ID[stone.rockKind]?.palette
      : undefined;
  const rockPal = customPal ?? BIOME_ROCK_PALETTES[palette.id] ?? DEFAULT_ROCK_PALETTE;
  const { dark: rockDark, mid: rockMid, light: rockLight } = rockPal;

  ctx.fillStyle = flash ? '#ffffff' : rockDark;
  ctx.fillRect(sx - w / 2 + 1, sy - h + 1, w - 2, h);
  ctx.fillRect(sx - w / 2, sy - h + 2, w, h - 2);
  ctx.fillStyle = flash ? '#fff6c7' : rockMid;
  ctx.fillRect(sx - w / 2 + 1, sy - h + 2, w - 3, h - 3);
  ctx.fillRect(sx - w / 2 + 2, sy - h + 1, w - 5, 1);
  ctx.fillStyle = rockLight;
  ctx.fillRect(sx - w / 2 + 2, sy - h + 2, Math.max(2, Math.floor(w / 3)), 1);
  ctx.fillRect(sx - w / 2 + 1, sy - h + 3, 2, 1);

  if (stone.oreKind === 'stone' && !flash) {
    if (customPal) {
      ctx.fillStyle = customPal.bark;
      ctx.fillRect(sx - w / 2 + 2, sy - h + 5, w - 5, 1);
      ctx.fillStyle = customPal.accent;
      ctx.fillRect(sx + 1, sy - h + 3, 2, 1);
    } else if (palette.id === 'mossy_ruins' || palette.id === 'misty_fen') {
      ctx.fillStyle = palette.id === 'misty_fen' ? '#2e6e58' : '#40824d';
      ctx.fillRect(sx - w / 2 + 2, sy - h + 2, w - 5, 2);
      ctx.fillStyle = palette.id === 'misty_fen' ? '#4fa887' : '#62b36a';
      ctx.fillRect(sx - w / 2 + 2, sy - h + 2, 3, 1);
    } else if (palette.id === 'frost_pine') {
      ctx.fillStyle = '#cfeaf7';
      ctx.fillRect(sx - w / 2 + 2, sy - h + 2, w - 4, 2);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(sx - w / 2 + 2, sy - h + 2, 4, 1);
    } else if (palette.id === 'red_canyon') {
      ctx.fillStyle = '#8f472c';
      ctx.fillRect(sx - w / 2 + 2, sy - h + 5, w - 4, 1);
    }
  }

  if (stone.oreKind === 'coal') {
    ctx.fillStyle = '#1e2229';
    ctx.fillRect(sx - 4, sy - h + 5, 3, 2);
    ctx.fillRect(sx, sy - h + 3, 2, 2);
    ctx.fillRect(sx + 1, sy - h + 5, 3, 2);
    ctx.fillStyle = '#474f5c';
    ctx.fillRect(sx - 3, sy - h + 5, 1, 1);
    ctx.fillRect(sx + 2, sy - h + 5, 1, 1);
  } else if (stone.oreKind === 'clay') {
    ctx.fillStyle = '#b85432';
    ctx.fillRect(sx - 4, sy - h + 4, 4, 2);
    ctx.fillRect(sx, sy - h + 5, 3, 2);
    ctx.fillStyle = '#e38d64';
    ctx.fillRect(sx - 3, sy - h + 4, 2, 1);
  } else if (stone.oreKind === 'fossil') {
    ctx.fillStyle = '#d4c7a5';
    ctx.fillRect(sx - 3, sy - h + 4, 5, 3);
    ctx.fillStyle = '#fff8e6';
    ctx.fillRect(sx - 2, sy - h + 4, 3, 1);
    ctx.fillRect(sx + 1, sy - h + 5, 1, 2);
  } else if (stone.oreKind === 'amber') {
    ctx.fillStyle = '#d98014';
    ctx.fillRect(sx - 3, sy - h + 4, 3, 2);
    ctx.fillRect(sx + 1, sy - h + 3, 2, 3);
    ctx.fillStyle = '#ffe073';
    ctx.fillRect(sx - 2, sy - h + 4, 1, 1);
    ctx.fillRect(sx + 2, sy - h + 3, 1, 1);
  } else if (stone.oreKind === 'geode') {
    ctx.fillStyle = '#45295c';
    ctx.fillRect(sx - 3, sy - h + 3, 6, 4);
    ctx.fillStyle = '#b975ff';
    ctx.fillRect(sx - 2, sy - h + 4, 4, 2);
    ctx.fillStyle = '#f2d9ff';
    ctx.fillRect(sx - 1, sy - h + 4, 2, 1);
  } else {
    const mv = METAL_ORE_VISUALS[stone.oreKind];
    if (mv) {
      ctx.fillStyle = mv.main;
      ctx.fillRect(sx - 4, sy - h + 4, 3, 2);
      ctx.fillRect(sx + 1, sy - h + 3, 2, 3);
      ctx.fillStyle = mv.light;
      ctx.fillRect(sx - 3, sy - h + 4, 1, 1);
      ctx.fillRect(sx + 2, sy - h + 3, 1, 1);
    }
  }
}

function drawStone(
  ctx: CanvasRenderingContext2D,
  stone: StoneEntity,
  palette: BiomePalette,
  camX: number,
  camY: number,
): void {
  if (stone.depleted) return;
  const sx = snap(stone.x - camX);
  const sy = snap(stone.y - camY);
  if (sx < -20 || sx > WORLD_WIDTH + 20 || sy < -20 || sy > WORLD_HEIGHT + 20) return;

  if (typeof document !== 'undefined') {
    const usesBiome = !isGemOre(stone.oreKind) && (!stone.rockKind || stone.rockKind === 'stone');
    const key = `${stone.size}|${stone.oreKind}|${stone.rockKind ?? 'stone'}|${usesBiome ? palette.id : ''}|${stone.hitFlash > 0 ? 1 : 0}`;
    const sprite = getBoundedSprite(stoneSpriteCache, key, STONE_SPRITE_W, STONE_SPRITE_H, (g) => {
      paintStonePixels(g, STONE_SPRITE_OX, STONE_SPRITE_OY, stone, palette);
    });
    ctx.drawImage(sprite, sx - STONE_SPRITE_OX, sy - STONE_SPRITE_OY);
  } else {
    paintStonePixels(ctx, sx, sy, stone, palette);
  }

  if (stone.hp < stone.maxHp) {
    const h = stone.size === 'medium' ? 10 : 8;
    const ratio = Math.max(0, stone.hp / stone.maxHp);
    ctx.fillStyle = 'rgba(24, 16, 10, 0.85)';
    ctx.fillRect(sx - 6, sy - h - 3, 12, 3);
    ctx.fillStyle = isGemOre(stone.oreKind) ? GEM_ORE_VISUALS[stone.oreKind].light : '#ffd15c';
    ctx.fillRect(sx - 5, sy - h - 2, Math.max(1, Math.round(10 * ratio)), 1);
  }
}

export const TREE_TRUNK_SPRITE_W = 36;
export const TREE_TRUNK_SPRITE_H = 44;
export const TREE_TRUNK_SPRITE_OX = 18;
export const TREE_TRUNK_SPRITE_OY = 34;

export function paintTreeTrunkPixels(
  ctx: CanvasRenderingContext2D,
  sx: number,
  sy: number,
  tree: TreeEntity,
): void {
  const s = getTreeSizeVisualScale(tree.sizeTier);
  const sc = (n: number) => Math.max(1, Math.round(n * s));
  const ofs = (n: number) => Math.round(n * s);
  const trunkSpec = TREE_TRUNK_SPECS[tree.species] ?? DEFAULT_TREE_TRUNK_SPEC;
  const stumpColor = trunkSpec.stump;

  if (tree.chopped) {
    const sw = Math.max(4, sc(6));
    const sh = Math.max(3, sc(5));
    const shShadowW = Math.max(6, sc(10));
    ctx.fillStyle = 'rgba(18, 28, 16, 0.22)';
    ctx.fillRect(sx - Math.floor(shShadowW / 2), sy + 1, shShadowW, Math.max(2, sc(3)));
    ctx.fillStyle = stumpColor;
    ctx.fillRect(sx - Math.floor(sw / 2), sy - sh + 2, sw, sh);
    ctx.fillStyle = '#d9b57e';
    ctx.fillRect(sx - Math.floor((sw - 2) / 2), sy - sh + 2, Math.max(2, sw - 2), Math.max(1, Math.round(2 * Math.min(1.5, s))));
    return;
  }

  const shadowHalfW = sc(trunkSpec.shadowHalfBase);
  ctx.fillStyle = 'rgba(18, 28, 16, 0.28)';
  ctx.fillRect(sx - shadowHalfW, sy - 1, shadowHalfW * 2, Math.max(4, sc(6)));

  const trunkColor = tree.hitFlash > 0 ? '#ffffff' : trunkSpec.trunk;
  const tw = Math.max(3, sc(trunkSpec.baseTw));
  const th = Math.max(6, sc(trunkSpec.baseTh));
  const txDraw = sx - Math.floor(tw / 2);

  if (tree.species === 'palm') {
    const leanDir = tree.tx % 2 === 0 ? 1 : -1;
    const segH = Math.max(2, Math.round(th / 4));
    ctx.fillStyle = trunkColor;
    ctx.fillRect(txDraw, sy - segH + 3, tw, segH);
    ctx.fillRect(txDraw + leanDir, sy - segH * 2 + 3, tw, segH);
    ctx.fillRect(txDraw + leanDir * 2, sy - segH * 3 + 3, tw - 1, segH);
    ctx.fillRect(txDraw + leanDir * 2, sy - th + 3, tw - 1, th - segH * 3 + 1);
    if (tree.hitFlash <= 0) {
      ctx.fillStyle = '#52351d';
      ctx.fillRect(txDraw, sy - segH + 2, tw, 1);
      ctx.fillRect(txDraw + leanDir, sy - segH * 2 + 2, tw, 1);
      ctx.fillRect(txDraw + leanDir * 2, sy - segH * 3 + 2, tw - 1, 1);
    }
  } else {
    ctx.fillStyle = trunkColor;
    ctx.fillRect(txDraw, sy - th + 3, tw, th);
  }

  if (tree.hitFlash <= 0) {
    if (s >= 1.3 && tree.species !== 'palm') {
      ctx.fillStyle = stumpColor;
      ctx.fillRect(txDraw - 2, sy - 1, 2, 4);
      ctx.fillRect(txDraw + tw, sy - 1, 2, 4);
      ctx.fillRect(txDraw, sy - th + 4, Math.max(1, Math.floor(tw / 3)), th - 2);
      if (tree.species === 'redwood') {
        ctx.fillStyle = '#8c422f';
        ctx.fillRect(txDraw + Math.floor(tw / 2), sy - th + 4, Math.max(1, Math.floor(tw / 3)), th - 3);
      }
    }
    if (tree.species === 'birch') {
      ctx.fillStyle = '#4a4742';
      ctx.fillRect(txDraw + 1, sy - Math.round(th * 0.6), Math.max(2, Math.floor(tw / 2)), 1);
      ctx.fillRect(txDraw + Math.floor(tw / 2), sy - Math.max(2, Math.round(th * 0.25)), Math.max(2, Math.floor(tw / 2)), 1);
    } else if (tree.species === 'acacia') {
      ctx.fillStyle = trunkColor;
      const forkY = sy - th + 4;
      const bw = Math.max(2, Math.floor(tw * 0.45));
      ctx.fillRect(sx - ofs(6), forkY - sc(2), ofs(6), bw);
      ctx.fillRect(sx, forkY - sc(3), ofs(7), bw);
      ctx.fillRect(sx - ofs(7), forkY - sc(5), bw, sc(4));
      ctx.fillRect(sx + ofs(6), forkY - sc(6), bw, sc(4));
    }
  }
}

function drawTreeTrunk(
  ctx: CanvasRenderingContext2D,
  tree: TreeEntity,
  camX: number,
  camY: number,
): void {
  const sx = snap(tree.x - camX);
  const sy = snap(tree.y - camY);
  if (sx < -56 || sx > WORLD_WIDTH + 56 || sy < -40 || sy > WORLD_HEIGHT + 84) return;

  const shake = !tree.chopped && tree.shakeTimer > 0 ? snap(Math.sin(tree.shakeTimer * 48) * 1.5) : 0;
  if (typeof document !== 'undefined') {
    const key = `${tree.species}|${tree.sizeTier}|${tree.chopped ? 1 : 0}|${tree.hitFlash > 0 ? 1 : 0}|${tree.species === 'palm' ? (tree.tx & 1) : 0}`;
    const sprite = getBoundedSprite(treeTrunkSpriteCache, key, TREE_TRUNK_SPRITE_W, TREE_TRUNK_SPRITE_H, (g) => {
      paintTreeTrunkPixels(g, TREE_TRUNK_SPRITE_OX, TREE_TRUNK_SPRITE_OY, tree);
    });
    ctx.drawImage(sprite, sx - TREE_TRUNK_SPRITE_OX + shake, sy - TREE_TRUNK_SPRITE_OY);
    return;
  }
  paintTreeTrunkPixels(ctx, sx + shake, sy, tree);
}

export const TREE_CANOPY_SPRITE_W = 64;
export const TREE_CANOPY_SPRITE_H = 72;
export const TREE_CANOPY_SPRITE_OX = 32;
export const TREE_CANOPY_SPRITE_OY = 44;

export function getTreeCanopyHpOffset(species: TreeEntity['species'], s: number): number {
  const sc = (n: number) => Math.max(1, Math.round(n * s));
  if (species === 'pine' || species === 'frost_pine') return sc(24);
  if (species === 'redwood') return sc(29);
  if (species === 'cypress') return sc(28);
  if (species === 'acacia') return sc(14);
  if (species === 'palm' || species === 'willow') return sc(16);
  return s >= 1.3 ? sc(18) : sc(15);
}

export function paintTreeCanopyPixels(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  tree: TreeEntity,
  biome: BiomeId,
  sway: number,
): void {
  const s = getTreeSizeVisualScale(tree.sizeTier);
  const sc = (n: number) => Math.max(1, Math.round(n * s));
  const ofs = (n: number) => Math.round(n * s);
  const flash = tree.hitFlash > 0;

  if (tree.species === 'pine' || tree.species === 'frost_pine') {
    const isFrostPine = tree.species === 'frost_pine';
    const dark = flash ? '#d8ffb5' : isFrostPine ? '#1a4247' : '#1b4735';
    const mid = flash ? '#ffffff' : isFrostPine ? '#2c686e' : '#2a6b4b';
    const light = isFrostPine ? '#549da1' : '#499466';
    ctx.fillStyle = dark;
    ctx.fillRect(cx - ofs(12), cy + ofs(1), sc(24), sc(10));
    ctx.fillRect(cx - ofs(9), cy - ofs(7), sc(18), sc(10));
    ctx.fillRect(cx - ofs(6), cy - ofs(15), sc(12), sc(10));
    ctx.fillRect(cx - ofs(3), cy - ofs(20), sc(6), sc(6));
    ctx.fillStyle = mid;
    ctx.fillRect(cx - ofs(10), cy + ofs(1), sc(20), sc(7));
    ctx.fillRect(cx - ofs(7), cy - ofs(7), sc(14), sc(7));
    ctx.fillRect(cx - ofs(4), cy - ofs(14), sc(8), sc(7));
    ctx.fillRect(cx - ofs(2), cy - ofs(19), sc(4), sc(5));
    if (!flash) {
      ctx.fillStyle = light;
      ctx.fillRect(cx - ofs(7), cy + ofs(2), sc(10), sc(3));
      ctx.fillRect(cx - ofs(5), cy - ofs(6), sc(8), sc(3));
      ctx.fillRect(cx - ofs(3), cy - ofs(13), sc(5), sc(3));
      ctx.fillRect(cx - ofs(1), cy - ofs(18), sc(2), sc(3));
      if (isFrostPine) {
        ctx.fillStyle = '#dff5ff';
        ctx.fillRect(cx - ofs(9), cy + ofs(1), sc(16), sc(2));
        ctx.fillRect(cx - ofs(6), cy - ofs(7), sc(12), sc(2));
        ctx.fillRect(cx - ofs(4), cy - ofs(14), sc(8), sc(2));
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(cx - ofs(2), cy - ofs(19), sc(4), sc(2));
      }
    }
  } else if (tree.species === 'palm') {
    const leanDir = tree.tx % 2 === 0 ? 1 : -1;
    const px = cx + leanDir * 2;
    const py = cy + ofs(2);
    const dark = flash ? '#e3ffb5' : '#265c29';
    const mid = flash ? '#ffffff' : '#43913b';
    const light = '#7dc454';
    if (!flash) {
      ctx.fillStyle = '#543218';
      ctx.fillRect(px - ofs(2), py + ofs(1), sc(3), sc(3));
      ctx.fillRect(px + ofs(1), py + ofs(2), sc(3), sc(3));
    }
    ctx.fillStyle = dark;
    ctx.fillRect(px - ofs(15), py - ofs(2), sc(14), sc(5));
    ctx.fillRect(px + ofs(1), py - ofs(2), sc(14), sc(5));
    ctx.fillRect(px - ofs(11), py - ofs(7), sc(11), sc(5));
    ctx.fillRect(px, py - ofs(7), sc(11), sc(5));
    ctx.fillRect(px - ofs(4), py - ofs(10), sc(8), sc(6));
    ctx.fillRect(px - ofs(16), py + ofs(2), sc(4), sc(4));
    ctx.fillRect(px + ofs(12), py + ofs(2), sc(4), sc(4));
    ctx.fillStyle = mid;
    ctx.fillRect(px - ofs(13), py - ofs(2), sc(12), sc(3));
    ctx.fillRect(px + ofs(1), py - ofs(2), sc(12), sc(3));
    ctx.fillRect(px - ofs(9), py - ofs(6), sc(9), sc(3));
    ctx.fillRect(px, py - ofs(6), sc(9), sc(3));
    if (!flash) {
      ctx.fillStyle = light;
      ctx.fillRect(px - ofs(7), py - ofs(6), sc(6), sc(2));
      ctx.fillRect(px + ofs(2), py - ofs(6), sc(6), sc(2));
      ctx.fillRect(px - ofs(2), py - ofs(9), sc(4), sc(2));
    }
  } else if (tree.species === 'maple') {
    const dark = flash ? '#ffe0c7' : '#782218';
    const mid = flash ? '#ffffff' : '#c44521';
    const light = '#f28730';
    ctx.fillStyle = dark;
    ctx.fillRect(cx - ofs(14), cy - ofs(8), sc(28), sc(18));
    ctx.fillRect(cx - ofs(11), cy - ofs(11), sc(22), sc(23));
    if (s >= 1.3) {
      ctx.fillRect(cx - ofs(8), cy - ofs(14), sc(16), sc(6));
      ctx.fillRect(cx - ofs(17), cy - ofs(5), sc(5), sc(12));
      ctx.fillRect(cx + ofs(12), cy - ofs(5), sc(5), sc(12));
    }
    ctx.fillStyle = mid;
    ctx.fillRect(cx - ofs(12), cy - ofs(9), sc(24), sc(15));
    if (s >= 1.3) {
      ctx.fillRect(cx - ofs(6), cy - ofs(13), sc(12), sc(5));
    }
    if (!flash) {
      ctx.fillStyle = light;
      ctx.fillRect(cx - ofs(9), cy - ofs(10), sc(15), sc(8));
      ctx.fillStyle = '#ffbe4d';
      ctx.fillRect(cx - ofs(6), cy - ofs(9), sc(6), sc(3));
      ctx.fillRect(cx + ofs(3), cy - ofs(5), sc(4), sc(3));
    }
  } else if (tree.species === 'redwood') {
    const dark = flash ? '#d8ffb5' : '#163b2d';
    const mid = flash ? '#ffffff' : '#245e45';
    const light = '#458f61';
    ctx.fillStyle = dark;
    ctx.fillRect(cx - ofs(15), cy + ofs(3), sc(30), sc(10));
    ctx.fillRect(cx - ofs(12), cy - ofs(5), sc(24), sc(10));
    ctx.fillRect(cx - ofs(9), cy - ofs(13), sc(18), sc(10));
    ctx.fillRect(cx - ofs(6), cy - ofs(20), sc(12), sc(9));
    ctx.fillRect(cx - ofs(3), cy - ofs(25), sc(6), sc(7));
    ctx.fillStyle = mid;
    ctx.fillRect(cx - ofs(13), cy + ofs(3), sc(26), sc(7));
    ctx.fillRect(cx - ofs(10), cy - ofs(5), sc(20), sc(7));
    ctx.fillRect(cx - ofs(7), cy - ofs(13), sc(14), sc(7));
    ctx.fillRect(cx - ofs(4), cy - ofs(19), sc(8), sc(6));
    ctx.fillRect(cx - ofs(2), cy - ofs(24), sc(4), sc(5));
    if (!flash) {
      ctx.fillStyle = light;
      ctx.fillRect(cx - ofs(9), cy + ofs(4), sc(14), sc(3));
      ctx.fillRect(cx - ofs(7), cy - ofs(4), sc(11), sc(3));
      ctx.fillRect(cx - ofs(5), cy - ofs(12), sc(8), sc(3));
      ctx.fillRect(cx - ofs(3), cy - ofs(18), sc(5), sc(3));
      ctx.fillStyle = '#7cd182';
      ctx.fillRect(cx - ofs(6), cy + ofs(5), sc(4), sc(2));
      ctx.fillRect(cx + ofs(3), cy - ofs(3), sc(3), sc(2));
    }
  } else if (tree.species === 'cypress') {
    const dark = flash ? '#f2ffb5' : '#335726';
    const mid = flash ? '#ffffff' : '#538036';
    const light = '#85ad4a';
    ctx.fillStyle = dark;
    ctx.fillRect(cx - ofs(7), cy - ofs(9), sc(14), sc(21));
    ctx.fillRect(cx - ofs(5), cy - ofs(18), sc(10), sc(12));
    ctx.fillRect(cx - ofs(3), cy - ofs(24), sc(6), sc(8));
    ctx.fillStyle = mid;
    ctx.fillRect(cx - ofs(5), cy - ofs(10), sc(10), sc(19));
    ctx.fillRect(cx - ofs(4), cy - ofs(17), sc(8), sc(10));
    ctx.fillRect(cx - ofs(2), cy - ofs(22), sc(4), sc(6));
    if (!flash) {
      ctx.fillStyle = light;
      ctx.fillRect(cx - ofs(3), cy - ofs(16), sc(4), sc(15));
      ctx.fillRect(cx - ofs(1), cy - ofs(21), sc(2), sc(6));
      ctx.fillStyle = '#c4d665';
      ctx.fillRect(cx - ofs(2), cy - ofs(14), sc(2), sc(4));
      ctx.fillRect(cx + ofs(1), cy - ofs(6), sc(2), sc(4));
    }
  } else if (tree.species === 'acacia') {
    const dark = flash ? '#f5ffb5' : '#4a5c1f';
    const mid = flash ? '#ffffff' : '#738c30';
    const light = '#b0c44b';
    ctx.fillStyle = dark;
    ctx.fillRect(cx - ofs(17), cy - ofs(6), sc(34), sc(9));
    ctx.fillRect(cx - ofs(13), cy - ofs(10), sc(26), sc(11));
    ctx.fillStyle = mid;
    ctx.fillRect(cx - ofs(15), cy - ofs(7), sc(30), sc(6));
    ctx.fillRect(cx - ofs(11), cy - ofs(10), sc(22), sc(7));
    if (!flash) {
      ctx.fillStyle = light;
      ctx.fillRect(cx - ofs(10), cy - ofs(10), sc(18), sc(4));
      ctx.fillRect(cx + ofs(3), cy - ofs(6), sc(8), sc(2));
    }
  } else if (tree.species === 'willow') {
    const wPal = WILLOW_CANOPY_BY_BIOME[biome] ?? DEFAULT_WILLOW_CANOPY;
    const dark = flash ? '#d8ffe8' : wPal.dark;
    const mid = flash ? '#ffffff' : wPal.mid;
    const light = wPal.light;
    const tipColor = wPal.tip;
    ctx.fillStyle = dark;
    ctx.fillRect(cx - ofs(15), cy - ofs(8), sc(30), sc(15));
    ctx.fillRect(cx - ofs(11), cy - ofs(12), sc(22), sc(18));
    ctx.fillStyle = mid;
    ctx.fillRect(cx - ofs(13), cy - ofs(9), sc(26), sc(12));
    if (!flash) {
      ctx.fillStyle = light;
      ctx.fillRect(cx - ofs(9), cy - ofs(11), sc(16), sc(6));
    }
    const strandW = Math.max(1, Math.round(2 * Math.min(1.5, s)));
    const strandOffsets = [-12, -7, -2, 3, 8, 12];
    for (let i = 0; i < strandOffsets.length; i++) {
      const len = sc(i % 2 === 0 ? 13 : 10);
      const sxStrand = cx + ofs(strandOffsets[i]) + (i % 2 === 0 ? sway : 0);
      ctx.fillStyle = i % 2 === 0 ? dark : mid;
      ctx.fillRect(sxStrand, cy + ofs(3), strandW, len);
      if (!flash) {
        ctx.fillStyle = tipColor;
        ctx.fillRect(sxStrand, cy + ofs(3) + len - Math.max(1, sc(2)), strandW, Math.max(1, sc(2)));
      }
    }
  } else if (tree.species === 'blossom') {
    const dark = flash ? '#ffe0fa' : '#73457d';
    const mid = flash ? '#ffffff' : '#b370b8';
    const light = '#ebace5';
    ctx.fillStyle = dark;
    ctx.fillRect(cx - ofs(14), cy - ofs(8), sc(28), sc(18));
    ctx.fillRect(cx - ofs(11), cy - ofs(11), sc(22), sc(23));
    if (s >= 1.3) {
      ctx.fillRect(cx - ofs(8), cy - ofs(14), sc(16), sc(6));
    }
    ctx.fillStyle = mid;
    ctx.fillRect(cx - ofs(12), cy - ofs(9), sc(24), sc(15));
    if (s >= 1.3) {
      ctx.fillRect(cx - ofs(7), cy - ofs(13), sc(14), sc(5));
    }
    if (!flash) {
      ctx.fillStyle = light;
      ctx.fillRect(cx - ofs(9), cy - ofs(10), sc(16), sc(8));
      ctx.fillStyle = '#ffdbf7';
      ctx.fillRect(cx - ofs(7), cy - ofs(5), sc(3), sc(2));
      ctx.fillRect(cx + ofs(3), cy - ofs(8), sc(3), sc(2));
      ctx.fillRect(cx + ofs(1), cy + ofs(1), sc(3), sc(2));
    }
  } else {
    const cPal =
      tree.species === 'birch'
        ? (BIRCH_CANOPY_BY_BIOME[biome] ?? DEFAULT_BIRCH_CANOPY)
        : (BROADLEAF_CANOPY_BY_BIOME[biome] ?? DEFAULT_BROADLEAF_CANOPY);
    const dark = flash ? '#d8ffb5' : cPal.dark;
    const mid = flash ? '#ffffff' : cPal.mid;
    const light = cPal.light;
    ctx.fillStyle = dark;
    ctx.fillRect(cx - ofs(14), cy - ofs(8), sc(28), sc(18));
    ctx.fillRect(cx - ofs(11), cy - ofs(11), sc(22), sc(23));
    if (s >= 1.3) {
      ctx.fillRect(cx - ofs(8), cy - ofs(14), sc(16), sc(6));
      ctx.fillRect(cx - ofs(17), cy - ofs(5), sc(5), sc(12));
      ctx.fillRect(cx + ofs(12), cy - ofs(5), sc(5), sc(12));
    }
    ctx.fillStyle = mid;
    ctx.fillRect(cx - ofs(12), cy - ofs(9), sc(24), sc(15));
    if (s >= 1.3) {
      ctx.fillRect(cx - ofs(6), cy - ofs(13), sc(12), sc(5));
    }
    if (!flash) {
      ctx.fillStyle = light;
      ctx.fillRect(cx - ofs(8), cy - ofs(10), sc(14), sc(8));
      if (tree.species === 'apple') {
        ctx.fillStyle = biome === 'golden_terrace' ? '#f27238' : '#e84a4a';
        const ap = Math.max(2, sc(3));
        ctx.fillRect(cx - ofs(7), cy - ofs(3), ap, ap);
        ctx.fillRect(cx + ofs(4), cy - ofs(5), ap, ap);
        if (s >= 1.3) {
          ctx.fillRect(cx - ofs(2), cy + ofs(3), ap, ap);
          ctx.fillRect(cx + ofs(8), cy + ofs(1), ap, ap);
        }
      }
    }
  }
}

function drawTreeCanopy(
  ctx: CanvasRenderingContext2D,
  tree: TreeEntity,
  sim: GameSimulation,
  camX: number,
  camY: number,
): void {
  if (tree.chopped) return;
  const sx = snap(tree.x - camX);
  const sy = snap(tree.y - camY);
  if (sx < -68 || sx > WORLD_WIDTH + 68 || sy < -48 || sy > WORLD_HEIGHT + 92) return;

  const s = getTreeSizeVisualScale(tree.sizeTier);
  const sc = (n: number) => Math.max(1, Math.round(n * s));
  const ofs = (n: number) => Math.round(n * s);

  const fadeR = Math.max(15, Math.round(22 * s));
  const canopyMidY = tree.y - Math.round(13 * s);
  const dxP = sim.player.x - tree.x;
  const dyP = sim.player.y - canopyMidY;
  const nearPlayer =
    Math.abs(dxP) < fadeR &&
    Math.abs(dyP) < fadeR &&
    dxP * dxP + dyP * dyP < fadeR * fadeR;
  const oldAlpha = ctx.globalAlpha;
  if (nearPlayer) {
    ctx.globalAlpha = 0.5;
  }

  const shake = tree.shakeTimer > 0 ? Math.sin(tree.shakeTimer * 48) * 2 : 0;
  const cx = snap(sx + shake);
  const cy = sy - Math.round((tree.species === 'redwood' ? 20 : 18) * s);
  const hpTopOffset = getTreeCanopyHpOffset(tree.species, s);

  const needsBiome =
    tree.species === 'willow' ||
    tree.species === 'birch' ||
    tree.species === 'oak' ||
    tree.species === 'apple';
  const biome = needsBiome ? getBiomeAt(tree.tx, tree.ty, sim.worldSeed) : 'dawn_meadow';
  const sway = tree.species === 'willow' ? Math.round(Math.sin(sim.time * 1.9 + tree.tx) * 1) : 0;

  if (typeof document !== 'undefined') {
    const key = `${tree.species}|${tree.sizeTier}|${needsBiome ? biome : ''}|${tree.hitFlash > 0 ? 1 : 0}|${tree.species === 'palm' ? (tree.tx & 1) : 0}|${sway}`;
    const sprite = getBoundedSprite(
      treeCanopySpriteCache,
      key,
      TREE_CANOPY_SPRITE_W,
      TREE_CANOPY_SPRITE_H,
      (g) => {
        paintTreeCanopyPixels(g, TREE_CANOPY_SPRITE_OX, TREE_CANOPY_SPRITE_OY, tree, biome, sway);
      },
    );
    ctx.drawImage(sprite, cx - TREE_CANOPY_SPRITE_OX, cy - TREE_CANOPY_SPRITE_OY);
  } else {
    paintTreeCanopyPixels(ctx, cx, cy, tree, biome, sway);
  }

  if (tree.hasBeehive) {
    const readyToday = sim.harvestedBeehiveDays.get(tree.id) !== sim.dayNumber;
    const hx = cx + ofs(7);
    const hy = cy + ofs(6);
    ctx.fillStyle = '#472b14';
    ctx.fillRect(hx - 1, hy - 2, 2, 2);
    ctx.fillStyle = '#5c3818';
    ctx.fillRect(hx - 3, hy, 6, 6);
    ctx.fillStyle = readyToday ? '#e8a825' : '#9c7838';
    ctx.fillRect(hx - 2, hy + 1, 4, 4);
    ctx.fillStyle = readyToday ? '#ffd959' : '#b89452';
    ctx.fillRect(hx - 2, hy + 2, 4, 1);
    ctx.fillStyle = '#3b2410';
    ctx.fillRect(hx - 1, hy + 4, 2, 1);
    if (readyToday) {
      const bee1X = snap(hx + Math.cos(sim.time * 5 + tree.tx) * 4);
      const bee1Y = snap(hy + 2 + Math.sin(sim.time * 7 + tree.ty) * 2);
      ctx.fillStyle = '#ffe866';
      ctx.fillRect(bee1X, bee1Y, 1, 1);
    }
  }

  if (tree.hp < tree.maxHp) {
    const ratio = Math.max(0, tree.hp / tree.maxHp);
    const barW = Math.max(12, Math.min(26, sc(16)));
    const barY = cy - hpTopOffset;
    ctx.globalAlpha = 1;
    ctx.fillStyle = 'rgba(24, 16, 10, 0.85)';
    ctx.fillRect(cx - Math.floor(barW / 2), barY, barW, 3);
    ctx.fillStyle = '#8ce86b';
    ctx.fillRect(cx - Math.floor(barW / 2) + 1, barY + 1, Math.max(1, Math.round((barW - 2) * ratio)), 1);
  }

  ctx.globalAlpha = oldAlpha;
}

export function drawWheelbarrow(
  ctx: CanvasRenderingContext2D,
  wb: WheelbarrowEntity,
  sim: GameSimulation,
  camX: number,
  camY: number,
): void {
  const sx = snap(wb.x - camX);
  const sy = snap(wb.y - camY);
  if (sx < -24 || sx > WORLD_WIDTH + 24 || sy < -24 || sy > WORLD_HEIGHT + 24) return;

  const isAttached = sim.attachedWheelbarrowId === wb.id;
  const nearUnattached = !isAttached && Math.hypot(wb.x - sim.player.x, wb.y - sim.player.y) <= 38;
  const hasCargo = wb.slots.some(Boolean);

  // Ground shadow
  ctx.fillStyle = 'rgba(18, 26, 16, 0.30)';
  ctx.fillRect(sx - 7, sy + 2, 14, 4);

  // Direction handles point toward facingAngle (toward player when attached)
  const hx = Math.cos(wb.facingAngle);
  const hy = Math.sin(wb.facingAngle);
  const perpX = -hy;
  const perpY = hx;

  // Front wheel on the opposite side of handles
  const wx = snap(sx - hx * 6);
  const wy = snap(sy - hy * 4);
  ctx.fillStyle = '#24160c';
  ctx.fillRect(wx - 2, wy - 2, 5, 5);
  ctx.fillStyle = '#754829';
  ctx.fillRect(wx - 1, wy - 1, 3, 3);
  ctx.fillStyle = '#c49058';
  ctx.fillRect(wx, wy, 1, 1);

  // Wooden handles extending toward player/puller
  ctx.fillStyle = '#5c351c';
  ctx.fillRect(snap(sx + hx * 5 + perpX * 2) - 1, snap(sy - 2 + hy * 4 + perpY * 2) - 1, 3, 2);
  ctx.fillRect(snap(sx + hx * 5 - perpX * 2) - 1, snap(sy - 2 + hy * 4 - perpY * 2) - 1, 3, 2);
  if (isAttached) {
    ctx.fillStyle = '#c4864b';
    ctx.fillRect(snap(sx + hx * 7 + perpX * 2), snap(sy - 2 + hy * 6 + perpY * 2), 2, 2);
    ctx.fillRect(snap(sx + hx * 7 - perpX * 2), snap(sy - 2 + hy * 6 - perpY * 2), 2, 2);
  }

  // Wooden cart bed
  ctx.fillStyle = nearUnattached ? '#ffe585' : '#2b1b10';
  ctx.fillRect(sx - 7, sy - 7, 14, 10);
  ctx.fillStyle = '#2b1b10';
  ctx.fillRect(sx - 6, sy - 6, 12, 8);
  ctx.fillStyle = wb.hitFlash > 0 ? '#ffffff' : '#965c32';
  ctx.fillRect(sx - 5, sy - 5, 10, 6);
  ctx.fillStyle = wb.hitFlash > 0 ? '#fff6c7' : '#c98a4f';
  ctx.fillRect(sx - 5, sy - 5, 10, 2);

  // Subtle cargo stack inside when items are stored
  if (hasCargo) {
    ctx.fillStyle = '#6e4526';
    ctx.fillRect(sx - 4, sy - 6, 8, 3);
    ctx.fillStyle = '#e3b568';
    ctx.fillRect(sx - 3, sy - 7, 3, 2);
    ctx.fillStyle = '#8fa3b3';
    ctx.fillRect(sx + 1, sy - 6, 3, 2);
  }
}

export function drawBoat(
  ctx: CanvasRenderingContext2D,
  boat: BoatEntity,
  sim: GameSimulation,
  isRiding: boolean,
  camX: number,
  camY: number,
  bodyOnly = false,
): void {
  const sx = snap(boat.x - camX);
  const sy = snap(boat.y - camY);
  if (sx < -24 || sx > WORLD_WIDTH + 24 || sy < -24 || sy > WORLD_HEIGHT + 24) return;

  const bob = bodyOnly
    ? 0
    : snap(Math.sin(sim.time * 2.6 + boat.x * 0.05) * (isRiding ? 0.45 : 0.65));
  const by = sy + bob;
  const nearParked =
    !isRiding &&
    boat.id !== '__ghost_boat__' &&
    sim.activeZone === 'surface' &&
    Math.hypot(boat.x - sim.player.x, boat.y - sim.player.y) <= 44;

  const cos = Math.cos(boat.facingAngle);
  const sin = Math.sin(boat.facingAngle);
  const horizontal = Math.abs(cos) >= Math.abs(sin);
  const speed = isRiding ? Math.hypot(sim.player.vx, sim.player.vy) : 0;
  const moving = isRiding && speed > 6;

  if (!bodyOnly) {
    // Water ripple ellipse beneath hull
    ctx.fillStyle = 'rgba(175, 234, 255, 0.34)';
    if (horizontal) {
      ctx.fillRect(sx - 9, by + 2, 18, 4);
    } else {
      ctx.fillRect(sx - 7, by + 3, 14, 4);
    }

    // Trailing wake ripples while rowing
    if (moving) {
      const wakePhase = (sim.time * 4.5) % 1;
      const wx = snap(sx - cos * (8 + wakePhase * 6));
      const wy = snap(by + 1 - sin * (7 + wakePhase * 5));
      ctx.fillStyle = `rgba(218, 248, 255, ${(0.58 * (1 - wakePhase)).toFixed(2)})`;
      ctx.fillRect(wx - 2, wy, 4, 2);
    }
  }

  const outline = nearParked ? '#ffe585' : '#24150c';
  const hullDark = boat.hitFlash > 0 ? '#ffffff' : '#6e4223';
  const hullMid = boat.hitFlash > 0 ? '#ffffff' : '#965c32';
  const hullTop = boat.hitFlash > 0 ? '#fff6c7' : '#c98a4f';
  const deckColor = boat.hitFlash > 0 ? '#ffe7ad' : '#5c351c';

  if (horizontal) {
    const dir = cos >= 0 ? 1 : -1;
    // Outer outline + pointed bow
    ctx.fillStyle = outline;
    ctx.fillRect(sx - 8, by - 4, 16, 8);
    ctx.fillRect(dir > 0 ? sx + 7 : sx - 9, by - 3, 2, 6);
    ctx.fillRect(dir > 0 ? sx + 9 : sx - 10, by - 1, 1, 2);

    ctx.fillStyle = '#24150c';
    ctx.fillRect(sx - 7, by - 3, 14, 6);

    // Inner lower hull & planks
    ctx.fillStyle = hullDark;
    ctx.fillRect(sx - 7, by - 2, 14, 5);
    ctx.fillStyle = hullMid;
    ctx.fillRect(sx - 6, by - 3, 12, 5);
    ctx.fillRect(dir > 0 ? sx + 6 : sx - 8, by - 2, 2, 4);

    // Gunwale trim & center seat bench
    ctx.fillStyle = hullTop;
    ctx.fillRect(sx - 6, by - 3, 12, 1);
    ctx.fillRect(sx - 6, by + 2, 12, 1);
    ctx.fillStyle = deckColor;
    ctx.fillRect(sx - 5, by - 1, 10, 2);
    ctx.fillStyle = hullTop;
    ctx.fillRect(sx - 1, by - 2, 2, 4);

    // Animated oars when rowing, rested paddle when parked
    const oarSweep = moving ? Math.round(Math.sin(sim.player.walkDistance * 0.25) * 2.5) : 0;
    ctx.fillStyle = '#472a15';
    if (isRiding) {
      ctx.fillRect(sx - 1 + oarSweep, by - 6, 2, 4);
      ctx.fillRect(sx - 1 + oarSweep, by + 3, 2, 4);
      ctx.fillStyle = '#c98a4f';
      ctx.fillRect(sx - 2 + oarSweep, by - 7, 3, 2);
      ctx.fillRect(sx - 2 + oarSweep, by + 6, 3, 2);
    } else {
      ctx.fillRect(sx - 3, by - 2, 6, 1);
      ctx.fillStyle = '#c98a4f';
      ctx.fillRect(sx + 2, by - 2, 2, 2);
    }
  } else {
    const dir = sin >= 0 ? 1 : -1;
    ctx.fillStyle = outline;
    ctx.fillRect(sx - 6, by - 7, 12, 14);
    ctx.fillRect(sx - 4, dir > 0 ? by + 6 : by - 9, 8, 3);
    ctx.fillRect(sx - 2, dir > 0 ? by + 8 : by - 10, 4, 2);

    ctx.fillStyle = '#24150c';
    ctx.fillRect(sx - 5, by - 6, 10, 12);

    ctx.fillStyle = hullDark;
    ctx.fillRect(sx - 4, by - 5, 8, 11);
    ctx.fillStyle = hullMid;
    ctx.fillRect(sx - 4, by - 6, 8, 10);
    ctx.fillRect(sx - 3, dir > 0 ? by + 4 : by - 8, 6, 4);

    ctx.fillStyle = hullTop;
    ctx.fillRect(sx - 5, by - 6, 1, 11);
    ctx.fillRect(sx + 4, by - 6, 1, 11);
    ctx.fillStyle = deckColor;
    ctx.fillRect(sx - 3, by - 4, 6, 8);
    ctx.fillStyle = hullTop;
    ctx.fillRect(sx - 3, by - 1, 6, 2);

    const oarSweep = moving ? Math.round(Math.sin(sim.player.walkDistance * 0.25) * 2.5) : 0;
    ctx.fillStyle = '#472a15';
    if (isRiding) {
      ctx.fillRect(sx - 8, by - 1 + oarSweep, 4, 2);
      ctx.fillRect(sx + 4, by - 1 + oarSweep, 4, 2);
      ctx.fillStyle = '#c98a4f';
      ctx.fillRect(sx - 9, by - 1 + oarSweep, 2, 3);
      ctx.fillRect(sx + 7, by - 1 + oarSweep, 2, 3);
    } else {
      ctx.fillRect(sx - 2, by - 3, 1, 6);
      ctx.fillStyle = '#c98a4f';
      ctx.fillRect(sx - 2, by + 2, 2, 2);
    }
  }
}

export function getMonsterShadowMetrics(kind: MonsterEntity['kind']): { halfW: number; h: number } {
  const halfW =
    kind === 'flash_sentinel'
      ? 15
      : kind === 'elder_golem'
        ? 13
        : kind === 'hay_behemoth' ||
            kind === 'meadow_wyrm' ||
            kind === 'moss_colossus' ||
            kind === 'ancient_hydra' ||
            kind === 'willow_colossus' ||
            kind === 'sylvan_leviathan'
          ? 11
          : kind === 'meadow_centipede' || kind === 'ruin_crawler' || kind === 'silk_serpent'
            ? 9
            : kind === 'stone_sentinel' ||
                kind === 'ice_golem' ||
                kind === 'golem' ||
                kind === 'bloom_treant' ||
                kind === 'fungal_warden' ||
                kind === 'mycelium_brute'
              ? 8
              : kind === 'moss_spider' ||
                  kind === 'thorn_beetle' ||
                  kind === 'ember_hound' ||
                  kind === 'canyon_scorpion' ||
                  kind === 'fen_stalker' ||
                  kind === 'bark_prowler' ||
                  kind === 'moon_lynx'
                ? 7
                : kind === 'meadow_hopper' ||
                    kind === 'burrow_mite' ||
                    kind === 'lichen_tick' ||
                    kind === 'fern_imp' ||
                    kind === 'twilight_moth' ||
                    kind === 'fae_sprite'
                  ? 5
                  : 6;
  const h =
    kind === 'flash_sentinel'
      ? 6
      : kind === 'elder_golem' ||
          kind === 'hay_behemoth' ||
          kind === 'meadow_wyrm' ||
          kind === 'moss_colossus' ||
          kind === 'ancient_hydra' ||
          kind === 'willow_colossus' ||
          kind === 'sylvan_leviathan'
        ? 5
        : 4;
  return { halfW, h };
}

export function getMonsterTopOffset(m: MonsterEntity): number {
  const isWindup = m.dyingTimer <= 0 && m.state === 'windup';
  return m.kind === 'flash_sentinel'
    ? 42
    : m.kind === 'elder_golem'
      ? isWindup && m.variant > 0
        ? 40
        : 33
      : m.kind === 'hay_behemoth' || m.kind === 'moss_colossus' || m.kind === 'willow_colossus'
        ? 34
        : m.kind === 'meadow_wyrm' || m.kind === 'ancient_hydra' || m.kind === 'sylvan_leviathan'
          ? 28
          : m.kind === 'sun_specter' ||
              m.kind === 'sand_wraith' ||
              m.kind === 'bloom_treant' ||
              m.kind === 'fungal_warden' ||
              m.kind === 'mycelium_brute'
            ? 26
            : m.kind === 'stone_sentinel' || m.kind === 'ice_golem'
              ? 23
              : m.kind === 'scarecrow' || m.kind === 'petal_mantis'
                ? 22
                : m.kind === 'twilight_wisp' ||
                    m.kind === 'frost_wisp' ||
                    m.kind === 'briar_sprite' ||
                    m.kind === 'relic_wisp' ||
                    m.kind === 'petal_weaver'
                  ? 20
                  : m.kind === 'golden_hornet'
                    ? 19
                    : m.kind === 'golem' ||
                        m.kind === 'spore_cap' ||
                        m.kind === 'hollow_pumpkin' ||
                        m.kind === 'ember_hound' ||
                        m.kind === 'canyon_scorpion' ||
                        m.kind === 'fen_stalker' ||
                        m.kind === 'meadow_centipede' ||
                        m.kind === 'bark_prowler' ||
                        m.kind === 'ruin_crawler' ||
                        m.kind === 'fern_imp' ||
                        m.kind === 'moon_lynx' ||
                        m.kind === 'silk_serpent' ||
                        m.kind === 'fae_sprite'
                      ? 17
                      : m.kind === 'meadow_hopper'
                        ? 13
                        : m.kind === 'burrow_mite' || m.kind === 'lichen_tick' || m.kind === 'twilight_moth'
                          ? 11
                          : 15;
}

export function getAnimalShadowWidth(kind: AnimalEntity['kind']): number {
  return kind === 'cow' || kind === 'polar_bear'
    ? 16
    : kind === 'deer' || kind === 'boar' || kind === 'gazelle' || kind === 'badger'
      ? 14
      : kind === 'sheep' || kind === 'fox' || kind === 'raccoon' || kind === 'turtle' || kind === 'armadillo'
        ? 12
        : 8;
}

export function drawSegmentedMonster(
  ctx: CanvasRenderingContext2D,
  m: MonsterEntity,
  time: number,
  camX: number,
  camY: number,
  bodyOnly = false,
): void {
  const sx = snap(m.x - camX);
  const sy = snap(m.y - camY);
  if (sx < -48 || sx > WORLD_WIDTH + 48 || sy < -48 || sy > WORLD_HEIGHT + 48) return;

  const dying = !bodyOnly && m.dyingTimer > 0;
  const isWindup = !dying && m.state === 'windup';
  const windupPulse = isWindup && Math.sin(m.animPhase * 9) > 0;
  const flash = m.hitFlash > 0;
  const dir = bodyOnly ? 1 : Math.cos(m.facingAngle) >= -0.05 ? 1 : -1;
  const speed = Math.hypot(m.vx, m.vy);
  const isMoving = speed > 4;
  const strideA = isMoving ? Math.sin(m.walkCycle) : 0;
  const strideB = isMoving ? Math.sin(m.walkCycle + Math.PI) : 0;
  const bodyBob = isMoving ? Math.abs(Math.sin(m.walkCycle)) * 1.0 : Math.sin(time * 2.4 + m.id) * 0.25;
  const hop = Math.round(m.hopZ);
  const crouch = isWindup ? 1 : 0;

  ctx.save();
  if (!bodyOnly) {
    if (dying) {
      ctx.globalAlpha = Math.min(1, Math.max(0.12, m.dyingTimer / 0.35));
    } else if ((m.dayDespawnTimer ?? 0) > 0 && (m.dayDespawnTimer ?? 0) < 1.2) {
      ctx.globalAlpha = Math.max(0.35, 0.48 + 0.52 * ((m.dayDespawnTimer ?? 0) / 1.2));
    }
  }

  // Telegraph rings & projectile/charge sight lines in screen space
  if (!bodyOnly && isWindup) {
    if (m.kind === 'flash_sentinel') {
      if (m.bossAttackMode === 'flash') {
        const curR = Math.max(18, m.bossFlashRadius ?? 28);
        const maxR = 132;
        ctx.strokeStyle = 'rgba(158, 247, 255, 0.42)';
        ctx.lineWidth = 1;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.arc(sx, sy - 6, maxR, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.strokeStyle = windupPulse ? 'rgba(255, 242, 168, 0.96)' : 'rgba(130, 245, 255, 0.88)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(sx, sy - 6, curR, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = 'rgba(130, 245, 255, 0.12)';
        ctx.fill();
      } else if (m.bossAttackMode === 'lunge') {
        const px = -Math.sin(m.attackAngle) * 11;
        const py = Math.cos(m.attackAngle) * 11;
        const tx = Math.cos(m.attackAngle) * 86;
        const ty = Math.sin(m.attackAngle) * 86;
        ctx.strokeStyle = windupPulse ? 'rgba(255, 118, 86, 0.94)' : 'rgba(255, 206, 84, 0.82)';
        ctx.lineWidth = 1;
        ctx.setLineDash([4, 3]);
        ctx.beginPath();
        ctx.moveTo(sx + px, sy + py);
        ctx.lineTo(sx + px + tx, sy + py + ty);
        ctx.moveTo(sx - px, sy - py);
        ctx.lineTo(sx - px + tx, sy - py + ty);
        ctx.stroke();
        ctx.setLineDash([]);
      } else {
        const angles =
          (m.bossPhase ?? 1) === 2
            ? [-0.38, -0.19, 0, 0.19, 0.38]
            : [-0.26, 0, 0.26];
        ctx.strokeStyle = (m.bossPhase ?? 1) === 2 ? 'rgba(255, 217, 102, 0.86)' : 'rgba(139, 245, 255, 0.84)';
        ctx.lineWidth = 1;
        ctx.setLineDash([3, 3]);
        for (const off of angles) {
          const ang = m.attackAngle + off;
          ctx.beginPath();
          ctx.moveTo(sx, sy - 10);
          ctx.lineTo(sx + Math.cos(ang) * 68, sy - 10 + Math.sin(ang) * 68);
          ctx.stroke();
        }
        ctx.setLineDash([]);
      }
    } else if (
      m.kind === 'spore_cap' ||
      m.kind === 'hollow_pumpkin' ||
      m.kind === 'bloom_treant' ||
      m.kind === 'fungal_warden' ||
      m.kind === 'mycelium_brute'
    ) {
      const sporeR = Math.round(
        14 +
          (1 - Math.min(1, m.stateTimer / 0.54)) *
            (m.kind === 'bloom_treant' || m.kind === 'fungal_warden' || m.kind === 'mycelium_brute' ? 20 : 16),
      );
      const isPumpkin = m.kind === 'hollow_pumpkin';
      const isTreant = m.kind === 'bloom_treant';
      const isFungal = m.kind === 'fungal_warden';
      const isMycelium = m.kind === 'mycelium_brute';
      ctx.strokeStyle = isPumpkin
        ? windupPulse
          ? 'rgba(255, 162, 66, 0.92)'
          : 'rgba(235, 118, 46, 0.75)'
        : isTreant
          ? windupPulse
            ? 'rgba(255, 178, 219, 0.92)'
            : 'rgba(255, 128, 192, 0.74)'
          : isFungal
            ? windupPulse
              ? 'rgba(115, 245, 255, 0.94)'
              : 'rgba(72, 218, 232, 0.76)'
            : isMycelium
              ? windupPulse
                ? 'rgba(232, 140, 255, 0.94)'
                : 'rgba(195, 102, 240, 0.76)'
              : windupPulse
                ? 'rgba(229, 102, 255, 0.92)'
                : 'rgba(196, 82, 240, 0.72)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.ellipse(sx, sy + 1, sporeR, Math.round(sporeR * 0.6), 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = isPumpkin
        ? 'rgba(245, 128, 48, 0.16)'
        : isTreant
          ? 'rgba(255, 145, 206, 0.16)'
          : isFungal
            ? 'rgba(82, 232, 248, 0.16)'
            : 'rgba(205, 84, 245, 0.16)';
      ctx.fill();
    } else if (m.kind === 'elder_golem') {
      if (m.variant > 0) {
        // Boulder throw trajectory line
        ctx.strokeStyle = windupPulse ? 'rgba(255, 198, 92, 0.9)' : 'rgba(182, 200, 224, 0.78)';
        ctx.lineWidth = 1;
        ctx.setLineDash([4, 3]);
        ctx.beginPath();
        ctx.moveTo(sx, sy - 14);
        ctx.lineTo(sx + Math.cos(m.attackAngle) * 76, sy - 14 + Math.sin(m.attackAngle) * 76);
        ctx.stroke();
        ctx.setLineDash([]);
      } else {
        // Wide violent charge corridor telegraph
        const px = -Math.sin(m.attackAngle) * 9;
        const py = Math.cos(m.attackAngle) * 9;
        const tx = Math.cos(m.attackAngle) * 74;
        const ty = Math.sin(m.attackAngle) * 74;
        ctx.strokeStyle = windupPulse ? 'rgba(255, 86, 68, 0.92)' : 'rgba(255, 168, 64, 0.78)';
        ctx.lineWidth = 1;
        ctx.setLineDash([4, 3]);
        ctx.beginPath();
        ctx.moveTo(sx + px, sy + py);
        ctx.lineTo(sx + px + tx, sy + py + ty);
        ctx.moveTo(sx - px, sy - py);
        ctx.lineTo(sx - px + tx, sy - py + ty);
        ctx.stroke();
        ctx.setLineDash([]);
      }
    } else if (
      m.kind === 'golden_hornet' ||
      m.kind === 'twilight_wisp' ||
      m.kind === 'frost_wisp' ||
      m.kind === 'briar_sprite' ||
      m.kind === 'meadow_hopper' ||
      m.kind === 'relic_wisp' ||
      m.kind === 'fern_imp' ||
      m.kind === 'petal_weaver' ||
      m.kind === 'fae_sprite' ||
      m.kind === 'sun_specter' ||
      m.kind === 'sand_wraith' ||
      m.kind === 'meadow_wyrm' ||
      m.kind === 'ancient_hydra' ||
      m.kind === 'sylvan_leviathan'
    ) {
      const lineLen =
        m.kind === 'golden_hornet' || m.kind === 'meadow_hopper' || m.kind === 'fern_imp' || m.kind === 'fae_sprite'
          ? 42
          : 52;
      const angles =
        m.kind === 'sun_specter' ||
        m.kind === 'sand_wraith' ||
        m.kind === 'meadow_wyrm' ||
        m.kind === 'ancient_hydra' ||
        m.kind === 'sylvan_leviathan'
          ? [m.attackAngle - 0.24, m.attackAngle, m.attackAngle + 0.24]
          : [m.attackAngle];
      ctx.strokeStyle =
        m.kind === 'twilight_wisp' || m.kind === 'petal_weaver' || m.kind === 'sylvan_leviathan'
          ? 'rgba(225, 168, 255, 0.76)'
          : m.kind === 'fae_sprite'
            ? 'rgba(255, 156, 230, 0.8)'
            : m.kind === 'frost_wisp'
              ? 'rgba(142, 234, 255, 0.8)'
              : m.kind === 'relic_wisp' || m.kind === 'ancient_hydra'
                ? 'rgba(102, 255, 184, 0.82)'
                : m.kind === 'briar_sprite' || m.kind === 'meadow_hopper' || m.kind === 'fern_imp'
                  ? 'rgba(142, 240, 110, 0.78)'
                  : m.kind === 'sand_wraith'
                    ? 'rgba(255, 130, 64, 0.82)'
                    : 'rgba(255, 198, 72, 0.78)';
      ctx.lineWidth = 1;
      ctx.setLineDash([3, 3]);
      for (const ang of angles) {
        ctx.beginPath();
        ctx.moveTo(sx, sy - 4);
        ctx.lineTo(sx + Math.cos(ang) * lineLen, sy - 4 + Math.sin(ang) * lineLen);
        ctx.stroke();
      }
      ctx.setLineDash([]);
    }

    const ringR =
      m.kind === 'flash_sentinel'
        ? 18
        : m.kind === 'elder_golem' ||
            m.kind === 'hay_behemoth' ||
            m.kind === 'moss_colossus' ||
            m.kind === 'willow_colossus'
          ? 15
          : m.kind === 'meadow_wyrm' || m.kind === 'ancient_hydra' || m.kind === 'sylvan_leviathan'
            ? 14
            : m.kind === 'golem' ||
                m.kind === 'stone_sentinel' ||
                m.kind === 'ice_golem' ||
                m.kind === 'bloom_treant' ||
                m.kind === 'fungal_warden' ||
                m.kind === 'mycelium_brute'
              ? 12
              : 8;
    ctx.strokeStyle = windupPulse ? 'rgba(255, 86, 68, 0.92)' : 'rgba(255, 194, 72, 0.78)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.ellipse(sx, sy + 2, ringR, Math.round(ringR * 0.55), 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = windupPulse ? 'rgba(255, 72, 64, 0.25)' : 'rgba(255, 178, 64, 0.16)';
    ctx.fill();
  }

  if (!bodyOnly) {
    // Ground shadow stays anchored on the floor regardless of hop/hover
    ctx.fillStyle = 'rgba(15, 18, 20, 0.34)';
    const { halfW: shadowHalf, h: shadowH } = getMonsterShadowMetrics(m.kind);
    ctx.fillRect(sx - shadowHalf, sy + 1, shadowHalf * 2, shadowH);
  }

  // Directional segmented rig (+X is forward)
  ctx.save();
  ctx.translate(sx, bodyOnly ? sy : snap(sy - hop - bodyBob + crouch));
  ctx.scale(dir, 1);

  if (m.kind === 'thorn_beetle') {
    const shielded = m.shieldTimer > 0;
    const tuck = shielded ? 2 : 0;
    const shellDark = flash ? '#ffffff' : shielded ? '#4e596e' : windupPulse ? '#963b36' : '#52293c';
    const shellMid = flash ? '#ffffff' : shielded ? '#73829e' : windupPulse ? '#c95b4b' : '#7a3f57';
    const shellHi = flash ? '#fff6cc' : shielded ? '#a6b5d1' : '#a85d78';

    if (shielded) {
      ctx.strokeStyle = 'rgba(218, 228, 245, 0.85)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.ellipse(0, -4, 9, 6, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Far 3 chitin legs
    ctx.fillStyle = '#241614';
    if (!shielded) {
      ctx.fillRect(-5 + Math.round(strideB * 1.4), -2, 2, 3);
      ctx.fillRect(-1 + Math.round(strideA * 1.4), -2, 2, 3);
      ctx.fillRect(3 + Math.round(strideB * 1.4), -2, 2, 3);
    }

    // Rear abdomen carapace segment
    ctx.fillStyle = '#1d121a';
    ctx.fillRect(-8, -8 + tuck, 6, 7 - tuck);
    ctx.fillStyle = shellDark;
    ctx.fillRect(-7, -7 + tuck, 5, 5 - tuck);

    // Main domed thorny carapace + dorsal spines
    ctx.fillStyle = '#1d121a';
    ctx.fillRect(-5, -10 + tuck, 10, 9 - tuck);
    ctx.fillStyle = shellMid;
    ctx.fillRect(-4, -9 + tuck, 8, 7 - tuck);
    ctx.fillStyle = shellHi;
    ctx.fillRect(-3, -8 + tuck, 6, 3);
    // Spines along shell ridge
    ctx.fillStyle = '#e6c575';
    ctx.fillRect(-4, -11 + tuck, 2, 2);
    ctx.fillRect(-1, -12 + tuck, 2, 2);
    ctx.fillRect(2, -11 + tuck, 2, 2);

    // Near 3 chitin legs
    ctx.fillStyle = '#38221d';
    const legY = shielded ? -1 : -3;
    ctx.fillRect(-4 + Math.round(strideA * 1.6), legY, 2, shielded ? 2 : 4);
    ctx.fillRect(0 + Math.round(strideB * 1.6), legY, 2, shielded ? 2 : 4);
    ctx.fillRect(4 + Math.round(strideA * 1.6), legY, 2, shielded ? 2 : 4);

    // Articulated head + curved golden front horn
    const hx = shielded ? 2 : 4;
    const hy = -5 + tuck;
    ctx.fillStyle = '#1d121a';
    ctx.fillRect(hx, hy - 2, 5, 5);
    ctx.fillStyle = shellDark;
    ctx.fillRect(hx + 1, hy - 1, 4, 4);
    ctx.fillStyle = '#e6c575';
    ctx.fillRect(hx + 4, hy, 3, 2);
    ctx.fillRect(hx + 6, hy - 2, 2, 2);
    ctx.fillStyle = windupPulse ? '#ffe570' : '#ff6b57';
    ctx.fillRect(hx + 3, hy, 1, 1);
  } else if (m.kind === 'scarecrow') {
    const sway = m.alerted ? Math.round(Math.sin(m.animPhase * 2.1) * 1.4) : 0;
    const coat = flash ? '#ffffff' : windupPulse ? '#d96b45' : '#855834';
    const coatDark = flash ? '#fff6cc' : '#57361f';

    // Far post/leg & swinging sleeve
    ctx.fillStyle = '#3b2414';
    if (m.alerted) {
      ctx.fillRect(-2 + Math.round(strideB * 1.8), -4, 2, 5);
      ctx.fillStyle = coatDark;
      ctx.fillRect(-5, -10 + sway, 4, 3);
    } else {
      ctx.fillRect(-1, -5, 2, 6);
      ctx.fillRect(-7, -10, 14, 2);
    }

    // Center wooden stake spine & fluttering coat hem
    ctx.fillStyle = '#241710';
    ctx.fillRect(-5, -12, 10, 9);
    ctx.fillStyle = coat;
    ctx.fillRect(-4, -11, 8, 7);
    ctx.fillStyle = '#4e7844';
    ctx.fillRect(-3, -9, 3, 4);
    // Straw wisps poking from sleeves & hem
    ctx.fillStyle = '#e3be68';
    ctx.fillRect(-5, -4, 2, 2);
    ctx.fillRect(3, -4, 2, 2);

    // Near hopping leg & reaching stick-arm
    ctx.fillStyle = '#4a2e1a';
    if (m.alerted) {
      ctx.fillRect(0 + Math.round(strideA * 1.8), -4, 2, 5);
      ctx.fillStyle = coat;
      ctx.fillRect(2, -10 - sway, 5, 3);
      ctx.fillStyle = '#e3be68';
      ctx.fillRect(6, -10 - sway, 2, 2);
    }

    // Articulated burlap head + crooked wide-brim straw hat
    const headBob = m.alerted ? Math.round(strideA * 0.8) : 0;
    ctx.fillStyle = '#241710';
    ctx.fillRect(-3, -17 + headBob, 7, 6);
    ctx.fillStyle = flash ? '#ffffff' : '#d6b472';
    ctx.fillRect(-2, -16 + headBob, 5, 4);
    // Hat brim & crooked crown
    ctx.fillStyle = '#5c3c22';
    ctx.fillRect(-6, -17 + headBob, 12, 2);
    ctx.fillStyle = '#cca047';
    ctx.fillRect(-4, -20 + headBob, 7, 3);
    ctx.fillStyle = '#a87d31';
    ctx.fillRect(1, -21 + headBob, 2, 2);
    // Eyes glow amber/crimson once alerted
    ctx.fillStyle = m.alerted ? (windupPulse ? '#ff4d4d' : '#ffcf4d') : '#2b1b10';
    ctx.fillRect(0, -15 + headBob, 1, 1);
    ctx.fillRect(2, -15 + headBob, 1, 1);
  } else if (m.kind === 'moss_spider') {
    const legA = Math.round(strideA * 1.8);
    const legB = Math.round(strideB * 1.8);
    const bodyCol = flash ? '#ffffff' : windupPulse ? '#b54560' : '#2e5c3e';
    const mossCol = flash ? '#fff6cc' : '#58a863';

    // 4 Far articulated spider legs (darker, behind body)
    ctx.fillStyle = '#122117';
    const farOffsets = [-6, -2, 2, 5];
    for (let i = 0; i < 4; i++) {
      const step = i % 2 === 0 ? legB : legA;
      const lx = farOffsets[i];
      ctx.fillRect(lx, -8, 2, 3);
      ctx.fillRect(lx + (i < 2 ? -2 : 1), -6 + step, 2, 4);
    }

    // Rear mossy bulbous abdomen segment
    ctx.fillStyle = '#142619';
    ctx.fillRect(-9, -10, 8, 7);
    ctx.fillStyle = bodyCol;
    ctx.fillRect(-8, -9, 6, 5);
    ctx.fillStyle = mossCol;
    ctx.fillRect(-7, -10, 5, 3);
    ctx.fillStyle = '#7ad477';
    ctx.fillRect(-6, -10, 3, 1);

    // Front cephalothorax + snapping fangs
    ctx.fillStyle = '#142619';
    ctx.fillRect(-1, -8, 7, 6);
    ctx.fillStyle = bodyCol;
    ctx.fillRect(0, -7, 5, 4);
    ctx.fillStyle = mossCol;
    ctx.fillRect(0, -7, 4, 2);
    // Fangs
    ctx.fillStyle = '#d9f2cc';
    ctx.fillRect(5, -4, 2, 2);
    ctx.fillRect(6, -3, 1, 2);

    // 4 Near articulated bent legs (femur up, tibia down)
    ctx.fillStyle = '#2c593b';
    for (let i = 0; i < 4; i++) {
      const step = i % 2 === 0 ? legA : legB;
      const lx = farOffsets[i];
      ctx.fillRect(lx, -5, 2, 2);
      ctx.fillRect(lx + (i < 2 ? -2 : 1), -3 + step, 2, 4);
    }

    // 4 glowing cluster eyes
    ctx.fillStyle = windupPulse ? '#ffea66' : '#ff4d6d';
    ctx.fillRect(3, -6, 1, 1);
    ctx.fillRect(5, -6, 1, 1);
    ctx.fillRect(4, -5, 1, 1);
  } else if (m.kind === 'stone_sentinel') {
    const stoneCol = flash ? '#ffffff' : windupPulse ? '#a85a4c' : '#3d4f49';
    const stoneHi = flash ? '#fff6cc' : '#5f786e';
    const mossCol = flash ? '#ffffff' : '#438554';
    const runeCol = windupPulse ? '#ff8447' : '#6bffb8';
    const armLift = isWindup ? -4 : Math.round(strideB * 1.4);

    // Far stone leg & far stone arm
    ctx.fillStyle = '#16211e';
    ctx.fillRect(-4 + Math.round(strideB * 1.6), -5, 3, 6);
    ctx.fillStyle = '#2b3834';
    ctx.fillRect(-3 + Math.round(strideB * 1.6), -4, 2, 4);
    ctx.fillRect(4, -12 + armLift, 4, 6);

    // Heavy monolithic torso + floating mossy pauldrons
    ctx.fillStyle = '#16211e';
    ctx.fillRect(-7, -15, 13, 11);
    ctx.fillStyle = stoneCol;
    ctx.fillRect(-6, -14, 11, 9);
    ctx.fillStyle = stoneHi;
    ctx.fillRect(-5, -14, 9, 3);
    // Glowing ancient chest rune core
    ctx.fillStyle = '#141f1c';
    ctx.fillRect(-1, -11, 4, 4);
    ctx.fillStyle = runeCol;
    ctx.fillRect(0, -10, 2, 2);

    // Crested stone head + visor
    ctx.fillStyle = '#16211e';
    ctx.fillRect(-4, -20, 9, 6);
    ctx.fillStyle = stoneCol;
    ctx.fillRect(-3, -19, 7, 4);
    ctx.fillStyle = mossCol;
    ctx.fillRect(-4, -20, 5, 2);
    ctx.fillStyle = '#141f1c';
    ctx.fillRect(0, -18, 4, 2);
    ctx.fillStyle = runeCol;
    ctx.fillRect(1, -18, 1, 1);
    ctx.fillRect(3, -18, 1, 1);

    // Near stone leg
    ctx.fillStyle = '#16211e';
    ctx.fillRect(0 + Math.round(strideA * 1.6), -5, 4, 6);
    ctx.fillStyle = stoneCol;
    ctx.fillRect(1 + Math.round(strideA * 1.6), -4, 2, 4);

    // Near floating mossy pauldron & heavy gauntlet (cocks high on windup!)
    const nearLift = isWindup ? -6 : Math.round(strideA * 1.6);
    const nearReach = isWindup ? 3 : 0;
    ctx.fillStyle = '#16211e';
    ctx.fillRect(-6, -16, 6, 5);
    ctx.fillStyle = mossCol;
    ctx.fillRect(-5, -15, 4, 3);
    ctx.fillStyle = '#16211e';
    ctx.fillRect(-5 + nearReach, -10 + nearLift, 5, 6);
    ctx.fillStyle = stoneHi;
    ctx.fillRect(-4 + nearReach, -9 + nearLift, 3, 4);
  } else if (m.kind === 'twilight_wisp') {
    const hover = 5 + Math.sin(m.animPhase * 1.8) * 2.5;
    const flap = Math.round(Math.sin(m.animPhase * 4.4) * 2);
    const tailWag = Math.round(Math.sin(m.animPhase * 2.8) * 1.6);
    ctx.translate(0, -Math.round(hover));

    // Soft arcane halo
    ctx.fillStyle = windupPulse ? 'rgba(255, 168, 255, 0.34)' : 'rgba(182, 128, 255, 0.22)';
    ctx.beginPath();
    ctx.arc(0, -5, isWindup ? 9 : 7, 0, Math.PI * 2);
    ctx.fill();

    // Far dusk-moth wing
    ctx.fillStyle = '#331d4d';
    ctx.fillRect(-6, -11 - flap, 6, 5);
    ctx.fillStyle = flash ? '#ffffff' : '#7b4cb8';
    ctx.fillRect(-5, -10 - flap, 4, 3);

    // Trailing luminescent tail ribbon segments
    ctx.fillStyle = flash ? '#ffffff' : '#945ce0';
    ctx.fillRect(-7, -5 + tailWag, 4, 3);
    ctx.fillStyle = '#d9b5ff';
    ctx.fillRect(-10, -4 - tailWag, 3, 2);

    // Glowing lantern thorax + head + feathered antennae
    ctx.fillStyle = '#331d4d';
    ctx.fillRect(-4, -8, 8, 7);
    ctx.fillStyle = flash ? '#ffffff' : windupPulse ? '#ff9be8' : '#b47aff';
    ctx.fillRect(-3, -7, 6, 5);
    ctx.fillStyle = '#f8e6ff';
    ctx.fillRect(-1, -6, 3, 3);
    // Head + antennae
    ctx.fillStyle = '#331d4d';
    ctx.fillRect(2, -9, 4, 4);
    ctx.fillStyle = '#e5b8ff';
    ctx.fillRect(3, -12, 1, 3);
    ctx.fillRect(5, -11, 1, 2);
    ctx.fillStyle = '#9effea';
    ctx.fillRect(4, -8, 1, 1);

    // Near dusk-moth wing + orbiting spark mote
    ctx.fillStyle = '#331d4d';
    ctx.fillRect(-4, -10 + flap, 6, 5);
    ctx.fillStyle = flash ? '#ffffff' : windupPulse ? '#ffb8f0' : '#c78cff';
    ctx.fillRect(-3, -9 + flap, 4, 3);
    ctx.fillStyle = '#9effea';
    ctx.fillRect(
      Math.round(Math.cos(m.animPhase * 2) * 7),
      -5 + Math.round(Math.sin(m.animPhase * 2) * 4),
      2,
      2,
    );
  } else if (m.kind === 'spore_cap') {
    const stretch = hop > 1 ? 1 : isWindup ? -1 : 0;
    const capTilt = Math.round(strideA * 0.8);

    // Far stubby root-foot
    ctx.fillStyle = '#2b1b29';
    ctx.fillRect(-3 + Math.round(strideB * 1.6), -2, 3, 3);

    // Pale mushroom stem torso
    ctx.fillStyle = '#2b1b29';
    ctx.fillRect(-4, -7 - stretch, 8, 6 + stretch);
    ctx.fillStyle = flash ? '#ffffff' : '#e6d6c3';
    ctx.fillRect(-3, -6 - stretch, 6, 5 + stretch);

    // Near root-foot
    ctx.fillStyle = '#4a3242';
    ctx.fillRect(0 + Math.round(strideA * 1.6), -2, 3, 3);

    // Articulated spotted violet mushroom cap
    const capY = -14 - stretch + capTilt;
    ctx.fillStyle = '#2b1533';
    ctx.fillRect(-7, capY, 14, 7);
    ctx.fillStyle = flash ? '#ffffff' : windupPulse ? '#ff69d4' : '#9b42b8';
    ctx.fillRect(-6, capY + 1, 12, 5);
    // Glowing gills rim
    ctx.fillStyle = '#d48cff';
    ctx.fillRect(-5, capY + 6, 10, 1);
    // Pale violet spots
    ctx.fillStyle = '#f6b8ff';
    ctx.fillRect(-4, capY + 2, 2, 2);
    ctx.fillRect(1, capY + 2, 3, 2);
    ctx.fillRect(-1, capY + 4, 2, 1);

    // Fierce eyes peering under cap
    ctx.fillStyle = windupPulse ? '#ffe570' : '#3d1536';
    ctx.fillRect(0, -5 - stretch, 1, 2);
    ctx.fillRect(2, -5 - stretch, 1, 2);
  } else if (m.kind === 'golden_hornet') {
    const hover = 5 + Math.sin(m.animPhase * 2.4) * 2;
    const flap = Math.round(Math.sin(m.animPhase * 5.2) * 2);
    const stingCurl = isWindup ? 2 : 0;
    ctx.translate(0, -Math.round(hover));

    // Far translucent buzzing wing
    ctx.fillStyle = 'rgba(215, 240, 255, 0.56)';
    ctx.fillRect(-4, -12 - flap, 6, 4);

    // Segmented tapered gold-and-black striped abdomen + sharp stinger
    ctx.fillStyle = '#24180c';
    ctx.fillRect(-8, -7 + stingCurl, 7, 5);
    ctx.fillStyle = flash ? '#ffffff' : windupPulse ? '#ff7d47' : '#f2bd3d';
    ctx.fillRect(-7, -6 + stingCurl, 5, 3);
    ctx.fillStyle = '#2b1c0e';
    ctx.fillRect(-6, -6 + stingCurl, 1, 3);
    ctx.fillRect(-4, -6 + stingCurl, 1, 3);
    // Pulsing stinger tip
    ctx.fillStyle = windupPulse ? '#ffea66' : '#ff4d4d';
    ctx.fillRect(-10, -5 + stingCurl, 2, 2);

    // Armored thorax + tucked wasp legs
    ctx.fillStyle = '#24180c';
    ctx.fillRect(-2, -8, 6, 6);
    ctx.fillStyle = flash ? '#ffffff' : '#d6972b';
    ctx.fillRect(-1, -7, 4, 4);
    ctx.fillStyle = '#24180c';
    ctx.fillRect(0, -2, 1, 2);
    ctx.fillRect(2, -2, 1, 2);

    // Wasp head + antennae + bright compound eyes
    ctx.fillStyle = '#24180c';
    ctx.fillRect(3, -7, 5, 5);
    ctx.fillStyle = flash ? '#ffffff' : '#f2bd3d';
    ctx.fillRect(4, -6, 3, 3);
    ctx.fillStyle = '#fff3b8';
    ctx.fillRect(6, -5, 2, 2);
    ctx.fillStyle = '#24180c';
    ctx.fillRect(5, -9, 1, 2);
    ctx.fillRect(7, -8, 1, 1);

    // Near buzzing wing with crisp rim
    ctx.fillStyle = 'rgba(72, 95, 118, 0.72)';
    ctx.fillRect(-3, -12 + flap, 8, 5);
    ctx.fillStyle = 'rgba(240, 252, 255, 0.85)';
    ctx.fillRect(-2, -11 + flap, 6, 3);
  } else if (m.kind === 'sun_specter') {
    const hover = 4 + Math.sin(m.animPhase * 1.5) * 2.2;
    const sway = Math.round(Math.sin(m.animPhase * 2.2) * 1.5);
    const castReach = isWindup ? 3 : 0;
    ctx.translate(0, -Math.round(hover));

    // Solar aura
    ctx.fillStyle = windupPulse ? 'rgba(255, 130, 56, 0.36)' : 'rgba(255, 198, 72, 0.20)';
    ctx.beginPath();
    ctx.arc(0, -8, 9, 0, Math.PI * 2);
    ctx.fill();

    // Far floating casting hand
    ctx.fillStyle = '#33150e';
    ctx.fillRect(5 + castReach, -11 + sway, 4, 3);
    ctx.fillStyle = '#ffe170';
    ctx.fillRect(6 + castReach, -10 + sway, 2, 2);

    // Flowing segmented robe tails
    ctx.fillStyle = '#33150e';
    ctx.fillRect(-6 + sway, -5, 10, 5);
    ctx.fillStyle = flash ? '#ffffff' : '#9c3e1b';
    ctx.fillRect(-5 + sway, -4, 8, 3);

    // Hooded solar robe torso + golden stole
    ctx.fillStyle = '#33150e';
    ctx.fillRect(-5, -14, 10, 10);
    ctx.fillStyle = flash ? '#ffffff' : windupPulse ? '#ff703d' : '#c95e28';
    ctx.fillRect(-4, -13, 8, 8);
    ctx.fillStyle = flash ? '#ffffff' : '#f7ba48';
    ctx.fillRect(-3, -13, 6, 4);

    // Sun-mask head + 3-point solar crown
    ctx.fillStyle = '#29120a';
    ctx.fillRect(-3, -17, 8, 6);
    ctx.fillStyle = '#ffe170';
    ctx.fillRect(-1, -16, 5, 4);
    ctx.fillStyle = windupPulse ? '#ffffff' : '#ff6b2b';
    ctx.fillRect(2, -15, 2, 2);
    ctx.fillStyle = '#ffe170';
    ctx.fillRect(-2, -20, 2, 3);
    ctx.fillRect(1, -21, 2, 4);
    ctx.fillRect(4, -20, 1, 3);

    // Near floating casting hand + ember orb separated cleanly from robe
    ctx.fillStyle = '#33150e';
    ctx.fillRect(4 + castReach, -7 - sway, 5, 3);
    ctx.fillStyle = '#ffe875';
    ctx.fillRect(5 + castReach, -6 - sway, 3, 2);
  } else if (m.kind === 'slime') {
    const bounce = isWindup ? 0 : Math.abs(Math.sin(m.animPhase)) * 2.2;
    ctx.translate(0, -Math.round(bounce));
    // Jelly skirt base
    ctx.fillStyle = '#1b3626';
    ctx.fillRect(-6 - crouch, -5 + crouch, 12 + crouch * 2, 6 - crouch);
    // Upper gelatinous dome
    ctx.fillRect(-5 - crouch, -10 + crouch, 10 + crouch * 2, 7 - crouch);
    ctx.fillStyle = flash ? '#ffffff' : windupPulse ? '#ff8e6e' : '#4ec46a';
    ctx.fillRect(-5 - crouch, -4 + crouch, 10 + crouch * 2, 4 - crouch);
    ctx.fillRect(-4 - crouch, -9 + crouch, 8 + crouch * 2, 6 - crouch);
    // Highlight & forward eyes
    ctx.fillStyle = flash ? '#ffffff' : '#8cf29a';
    ctx.fillRect(-3, -8 + crouch, 4, 3);
    ctx.fillStyle = '#1b1b1b';
    ctx.fillRect(0, -6 + crouch, 2, 2);
    ctx.fillRect(3, -6 + crouch, 2, 2);
  } else if (m.kind === 'bat') {
    const hover = 4 + Math.sin(m.animPhase * 1.4) * 2.2;
    const flap = Math.sin(m.animPhase * 2.6) > 0 ? 1 : -2;
    ctx.translate(0, -Math.round(hover));
    // Far wing
    ctx.fillStyle = flash ? '#ffffff' : windupPulse ? '#ff6978' : '#3a2b4d';
    ctx.fillRect(-6, -8 + flap, 5, 4);
    // Furry body + clawed feet
    ctx.fillStyle = '#1f162b';
    ctx.fillRect(-4, -7, 8, 7);
    ctx.fillStyle = flash ? '#ffffff' : windupPulse ? '#e65c78' : '#533f6b';
    ctx.fillRect(-3, -6, 6, 5);
    ctx.fillRect(-2, -1, 1, 2);
    ctx.fillRect(1, -1, 1, 2);
    // Eared head & forward eyes
    ctx.fillRect(0, -9, 2, 2);
    ctx.fillRect(3, -9, 2, 2);
    ctx.fillStyle = windupPulse ? '#ffe570' : '#ff4d6d';
    ctx.fillRect(2, -5, 1, 1);
    ctx.fillRect(4, -5, 1, 1);
    // Near wing
    ctx.fillStyle = flash ? '#ffffff' : '#594275';
    ctx.fillRect(-4, -7 - flap, 5, 4);
  } else if (m.kind === 'golem') {
    const rock = flash ? '#ffffff' : windupPulse ? '#c97b4b' : '#4a5568';
    const rockHi = flash ? '#fff6cc' : '#6c7b94';
    const armLift = isWindup ? -4 : Math.round(strideA * 1.4);
    // Far leg
    ctx.fillStyle = '#1b2029';
    ctx.fillRect(-4 + Math.round(strideB * 1.5), -4, 3, 5);
    // Main boulder torso
    ctx.fillRect(-7, -15, 14, 12);
    ctx.fillStyle = rock;
    ctx.fillRect(-6, -14, 12, 10);
    ctx.fillStyle = rockHi;
    ctx.fillRect(-5, -13, 10, 4);
    ctx.fillStyle = '#47804a';
    ctx.fillRect(-5, -14, 4, 2);
    // Glowing core & visor eyes
    ctx.fillStyle = windupPulse ? '#ff8e42' : '#5ce8ff';
    ctx.fillRect(0, -8, 3, 3);
    ctx.fillRect(1, -12, 2, 2);
    ctx.fillRect(4, -12, 2, 2);
    // Near leg & heavy stone fist
    ctx.fillStyle = '#1b2029';
    ctx.fillRect(1 + Math.round(strideA * 1.5), -4, 3, 5);
    ctx.fillRect(-3, -10 + armLift, 5, 6);
    ctx.fillStyle = rockHi;
    ctx.fillRect(-2, -9 + armLift, 3, 4);
  } else if (m.kind === 'elder_golem') {
    const isCharging = !isWindup && m.state === 'recover' && m.variant > 0 && speed > 90;
    const throwingWindup = isWindup && m.variant > 0;
    const chargeWindup = isWindup && m.variant <= 0;
    const leanX = chargeWindup ? 2 : isCharging ? 3 : 0;
    const hunchY = chargeWindup ? 2 : 0;
    const bv = m.biomeVariant ?? 'mine';

    const baseDark =
      bv === 'moss'
        ? '#28362c'
        : bv === 'twilight'
          ? '#262038'
          : bv === 'golden'
            ? '#473424'
            : bv === 'autumn'
              ? '#422a22'
              : bv === 'frost'
                ? '#273847'
                : bv === 'fen'
                  ? '#1d2e2b'
                  : bv === 'canyon'
                    ? '#4a281d'
                    : '#2e3642';
    const baseMid =
      bv === 'moss'
        ? '#425948'
        : bv === 'twilight'
          ? '#403661'
          : bv === 'golden'
            ? '#6e5036'
            : bv === 'autumn'
              ? '#694335'
              : bv === 'frost'
                ? '#3e576e'
                : bv === 'fen'
                  ? '#324d47'
                  : bv === 'canyon'
                    ? '#78412f'
                    : '#4d5869';
    const baseHi =
      bv === 'moss'
        ? '#628067'
        : bv === 'twilight'
          ? '#665896'
          : bv === 'golden'
            ? '#9c744c'
            : bv === 'autumn'
              ? '#96644c'
              : bv === 'frost'
                ? '#6688a6'
                : bv === 'fen'
                  ? '#50786d'
                  : bv === 'canyon'
                    ? '#a86245'
                    : '#738299';
    const baseCap =
      bv === 'moss'
        ? '#7ea381'
        : bv === 'twilight'
          ? '#8c7ec2'
          : bv === 'golden'
            ? '#cfa165'
            : bv === 'autumn'
              ? '#bf8b68'
              : bv === 'frost'
                ? '#b8dcf0'
                : bv === 'fen'
                  ? '#78a395'
                  : bv === 'canyon'
                    ? '#d48c66'
                    : '#96a5bd';
    const crystalMain =
      bv === 'moss'
        ? '#4eed91'
        : bv === 'twilight'
          ? '#c770ff'
          : bv === 'golden'
            ? '#ffd24d'
            : bv === 'autumn'
              ? '#ff8c38'
              : bv === 'frost'
                ? '#7be8ff'
                : bv === 'fen'
                  ? '#57e8a8'
                  : bv === 'canyon'
                    ? '#ff6e42'
                    : '#62e5ff';
    const crystalTip =
      bv === 'moss'
        ? '#c9ffe0'
        : bv === 'twilight'
          ? '#f5d6ff'
          : bv === 'golden'
            ? '#fff7c2'
            : bv === 'autumn'
              ? '#ffe094'
              : bv === 'frost'
                ? '#ebfbff'
                : bv === 'fen'
                  ? '#c7ffe4'
                  : bv === 'canyon'
                    ? '#ffd59e'
                    : '#d9fbff';
    const seamTone =
      bv === 'moss'
        ? '#4c9449'
        : bv === 'twilight'
          ? '#5e468a'
          : bv === 'golden'
            ? '#e6ad35'
            : bv === 'autumn'
              ? '#b34824'
              : bv === 'frost'
                ? '#78b8d6'
                : bv === 'fen'
                  ? '#2e6e58'
                  : bv === 'canyon'
                    ? '#c47a3b'
                    : '#477847';
    const coreIdle =
      bv === 'moss'
        ? '#52e08a'
        : bv === 'twilight'
          ? '#c96bff'
          : bv === 'golden'
            ? '#ffae33'
            : bv === 'autumn'
              ? '#ff7d38'
              : bv === 'frost'
                ? '#6be8ff'
                : bv === 'fen'
                  ? '#66f0b0'
                  : bv === 'canyon'
                    ? '#ff6633'
                    : '#e88b3a';

    const rockDark = flash ? '#ffffff' : windupPulse ? '#7d3a2f' : baseDark;
    const rockMid = flash ? '#ffffff' : windupPulse ? '#b5563b' : baseMid;
    const rockHi = flash ? '#fff6cc' : windupPulse ? '#d9855b' : baseHi;
    const rockCap = flash ? '#fff6cc' : baseCap;
    const ember = isWindup || isCharging ? (windupPulse ? '#fff08a' : '#ff5e3a') : coreIdle;

    const farLegStep = isCharging ? -3 : Math.round(strideB * 2.4);
    const nearLegStep = isCharging ? 3 : Math.round(strideA * 2.4);

    // 1. Far colossal granite leg + slab foot
    ctx.fillStyle = '#14171f';
    ctx.fillRect(-6 + farLegStep, -9, 6, 10);
    ctx.fillStyle = rockDark;
    ctx.fillRect(-5 + farLegStep, -8, 4, 8);
    ctx.fillRect(-6 + farLegStep, -2, 6, 3);

    // 2. Far shoulder boulder & massive swinging/raising forearm
    const farArmY = throwingWindup ? -28 : chargeWindup ? -14 : -17 + Math.round(strideA * 2.2);
    const farArmX = throwingWindup ? 4 : chargeWindup ? 7 : 5 + Math.round(strideA * 1.4);
    ctx.fillStyle = '#14171f';
    ctx.fillRect(farArmX, farArmY, 7, 11);
    ctx.fillStyle = rockDark;
    ctx.fillRect(farArmX + 1, farArmY + 1, 5, 9);

    // 3. Segmented heavy rock waist/pelvis
    ctx.fillStyle = '#14171f';
    ctx.fillRect(-9, -12 + hunchY, 17, 7);
    ctx.fillStyle = rockDark;
    ctx.fillRect(-8, -11 + hunchY, 15, 5);
    ctx.fillStyle = seamTone;
    ctx.fillRect(-7, -11 + hunchY, 4, 2);

    // 4. Colossal hunched stone torso + variant mineral/moss crest
    ctx.fillStyle = '#14171f';
    ctx.fillRect(-12 + leanX, -26 + hunchY, 22, 16);
    ctx.fillStyle = rockMid;
    ctx.fillRect(-11 + leanX, -25 + hunchY, 20, 14);
    ctx.fillStyle = rockHi;
    ctx.fillRect(-10 + leanX, -24 + hunchY, 17, 5);
    ctx.fillStyle = rockCap;
    ctx.fillRect(-8 + leanX, -25 + hunchY, 10, 2);
    // Biome seam + jagged crystal/moss dorsal crest
    ctx.fillStyle = seamTone;
    ctx.fillRect(-10 + leanX, -20 + hunchY, 5, 3);
    ctx.fillStyle = '#1b2029';
    ctx.fillRect(-9 + leanX, -30 + hunchY, 4, 5);
    ctx.fillStyle = crystalMain;
    ctx.fillRect(-8 + leanX, -29 + hunchY, 2, 4);
    ctx.fillStyle = crystalTip;
    ctx.fillRect(-8 + leanX, -29 + hunchY, 1, 2);

    // Glowing cracked chest fissure
    ctx.fillStyle = '#1c1210';
    ctx.fillRect(-1 + leanX, -20 + hunchY, 6, 7);
    ctx.fillStyle = ember;
    ctx.fillRect(0 + leanX, -19 + hunchY, 4, 5);
    ctx.fillStyle = '#fff3b0';
    ctx.fillRect(1 + leanX, -18 + hunchY, 2, 3);

    // 5. Near colossal granite leg + heavy slab foot
    ctx.fillStyle = '#14171f';
    ctx.fillRect(0 + nearLegStep, -9, 7, 10);
    ctx.fillStyle = rockMid;
    ctx.fillRect(1 + nearLegStep, -8, 5, 8);
    ctx.fillStyle = rockHi;
    ctx.fillRect(1 + nearLegStep, -2, 6, 2);

    // 6. Hunched blindfolded craggy head (cracked stone blindfold, no bright pupils -> "algo ciego")
    const headX = 1 + leanX;
    const headY = -30 + hunchY + Math.round(strideA * 0.6);
    ctx.fillStyle = '#14171f';
    ctx.fillRect(headX, headY, 10, 8);
    ctx.fillStyle = rockMid;
    ctx.fillRect(headX + 1, headY + 1, 8, 6);
    ctx.fillStyle = rockCap;
    ctx.fillRect(headX + 2, headY + 1, 6, 2);
    // Stone blindfold / pale mineral band with jagged blind scar across eyes
    ctx.fillStyle =
      bv === 'golden'
        ? '#e8d08e'
        : bv === 'twilight'
          ? '#c9bce0'
          : bv === 'frost'
            ? '#d4ebf7'
            : bv === 'autumn'
              ? '#e8c697'
              : bv === 'fen'
                ? '#9eb8a5'
                : bv === 'canyon'
                  ? '#e0be92'
                  : '#c2b6a1';
    ctx.fillRect(headX + 3, headY + 3, 6, 2);
    ctx.fillStyle = isWindup || isCharging ? '#ff5938' : '#3a2d28';
    ctx.fillRect(headX + 4, headY + 3, 4, 1);
    ctx.fillRect(headX + 5, headY + 4, 2, 1);

    // 7. Near boulder pauldron + massive articulated arm & fist (or raised boulder!)
    ctx.fillStyle = '#14171f';
    ctx.fillRect(-10 + leanX, -26 + hunchY, 9, 8);
    ctx.fillStyle = rockHi;
    ctx.fillRect(-9 + leanX, -25 + hunchY, 7, 6);
    ctx.fillStyle = rockCap;
    ctx.fillRect(-8 + leanX, -25 + hunchY, 5, 2);

    if (throwingWindup) {
      // Arm raised straight up hoisting a craggy boulder overhead!
      ctx.fillStyle = '#14171f';
      ctx.fillRect(-7, -33, 6, 10);
      ctx.fillStyle = rockMid;
      ctx.fillRect(-6, -32, 4, 8);
      // Giant thrown boulder held above head
      ctx.fillStyle = '#14171f';
      ctx.fillRect(-5, -39, 9, 8);
      ctx.fillStyle = '#738299';
      ctx.fillRect(-4, -38, 7, 6);
      ctx.fillStyle = '#b4c2d6';
      ctx.fillRect(-3, -37, 4, 3);
    } else if (chargeWindup || isCharging) {
      // Braced massive ramming gauntlet forward
      ctx.fillStyle = '#14171f';
      ctx.fillRect(-2 + leanX, -19 + hunchY, 12, 9);
      ctx.fillStyle = rockMid;
      ctx.fillRect(-1 + leanX, -18 + hunchY, 10, 7);
      ctx.fillStyle = rockCap;
      ctx.fillRect(4 + leanX, -17 + hunchY, 5, 5);
    } else {
      const armSwing = Math.round(strideB * 2.4);
      ctx.fillStyle = '#14171f';
      ctx.fillRect(-9 + armSwing, -19, 7, 13);
      ctx.fillStyle = rockMid;
      ctx.fillRect(-8 + armSwing, -18, 5, 11);
      ctx.fillStyle = rockHi;
      ctx.fillRect(-8 + armSwing, -11, 5, 4);
    }
  } else if (m.kind === 'ember_hound') {
    const legA = Math.round(strideA * 2.0);
    const legB = Math.round(strideB * 2.0);
    const tailWag = Math.round(Math.sin(m.animPhase * 2.4) * 1.6);
    const furDark = flash ? '#ffffff' : windupPulse ? '#8c281c' : '#3d1c17';
    const furMid = flash ? '#ffffff' : windupPulse ? '#d94d26' : '#692a1e';
    const emberCol = windupPulse ? '#fff280' : '#ff7b33';

    // Far legs
    ctx.fillStyle = '#24100d';
    ctx.fillRect(-5 + legB, -4, 2, 5);
    ctx.fillRect(3 + legA, -4, 2, 5);
    // Flaming tail
    ctx.fillStyle = '#cf3f1f';
    ctx.fillRect(-10, -8 + tailWag, 4, 3);
    ctx.fillStyle = emberCol;
    ctx.fillRect(-12, -9 + tailWag, 3, 2);
    // Sleek hound body + glowing ember spine mane
    ctx.fillStyle = '#21100d';
    ctx.fillRect(-7, -10, 12, 7);
    ctx.fillStyle = furMid;
    ctx.fillRect(-6, -9, 10, 5);
    ctx.fillStyle = emberCol;
    ctx.fillRect(-5, -10, 6, 2);
    ctx.fillRect(-2, -11, 4, 1);
    // Near legs
    ctx.fillStyle = furDark;
    ctx.fillRect(-4 + legA, -4, 2, 5);
    ctx.fillRect(4 + legB, -4, 2, 5);
    // Snarling wolf head + ears + glowing eyes
    ctx.fillStyle = '#21100d';
    ctx.fillRect(2, -12, 7, 6);
    ctx.fillStyle = furMid;
    ctx.fillRect(3, -11, 5, 4);
    ctx.fillRect(3, -14, 2, 2);
    ctx.fillStyle = '#ffe570';
    ctx.fillRect(6, -10, 2, 1);
    ctx.fillStyle = '#fff5b8';
    ctx.fillRect(7, -8, 2, 1);
  } else if (m.kind === 'hollow_pumpkin') {
    const stretch = hop > 1 ? 1 : isWindup ? -1 : 0;
    const tilt = Math.round(strideA * 0.8);
    // Vine legs
    ctx.fillStyle = '#2b3d1e';
    ctx.fillRect(-3 + Math.round(strideB * 1.6), -3, 2, 4);
    ctx.fillRect(1 + Math.round(strideA * 1.6), -3, 2, 4);
    // Vine body + swinging leafy tendrils
    ctx.fillStyle = '#3d5928';
    ctx.fillRect(-3, -6 - stretch, 6, 4 + stretch);
    ctx.fillRect(-6, -6 - stretch + tilt, 3, 2);
    ctx.fillRect(3, -6 - stretch - tilt, 3, 2);
    // Big ribbed glowing jack-o'-lantern head
    const py = -15 - stretch + tilt;
    ctx.fillStyle = '#331407';
    ctx.fillRect(-6, py, 12, 10);
    ctx.fillStyle = flash ? '#ffffff' : windupPulse ? '#ff8533' : '#d9631e';
    ctx.fillRect(-5, py + 1, 10, 8);
    ctx.fillStyle = flash ? '#fff6cc' : '#f29538';
    ctx.fillRect(-3, py + 2, 6, 6);
    // Leafy stem cap
    ctx.fillStyle = '#3d6326';
    ctx.fillRect(-1, py - 2, 2, 3);
    ctx.fillRect(1, py - 1, 2, 1);
    // Glowing carved eyes & jagged mouth
    ctx.fillStyle = windupPulse ? '#ffffff' : '#ffe86e';
    ctx.fillRect(-1, py + 3, 2, 2);
    ctx.fillRect(2, py + 3, 2, 2);
    ctx.fillRect(-1, py + 6, 5, 2);
  } else if (m.kind === 'frost_wisp') {
    const hover = 5 + Math.sin(m.animPhase * 1.9) * 2.4;
    const spin = m.animPhase * 2.1;
    ctx.translate(0, -Math.round(hover));
    // Glacial aura
    ctx.fillStyle = windupPulse ? 'rgba(180, 245, 255, 0.36)' : 'rgba(120, 224, 255, 0.22)';
    ctx.beginPath();
    ctx.arc(0, -6, isWindup ? 9 : 7, 0, Math.PI * 2);
    ctx.fill();
    // Crystalline trailing shards
    ctx.fillStyle = flash ? '#ffffff' : '#4fa8d6';
    ctx.fillRect(-8, -6 + Math.round(Math.sin(spin) * 1.5), 3, 3);
    // Central diamond ice crystal spirit
    ctx.fillStyle = '#1b415c';
    ctx.fillRect(-4, -10, 8, 8);
    ctx.fillStyle = flash ? '#ffffff' : windupPulse ? '#c7f7ff' : '#6ed6f5';
    ctx.fillRect(-3, -9, 6, 6);
    ctx.fillRect(-1, -12, 2, 12);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-1, -8, 2, 4);
    ctx.fillRect(2, -7, 1, 1);
    // Orbiting frost shard mote
    ctx.fillStyle = '#bff4ff';
    ctx.fillRect(Math.round(Math.cos(spin) * 7), -6 + Math.round(Math.sin(spin) * 4), 2, 2);
  } else if (m.kind === 'ice_golem') {
    const iceDark = flash ? '#ffffff' : windupPulse ? '#5b7ea8' : '#2f536e';
    const iceMid = flash ? '#ffffff' : windupPulse ? '#8fc4eb' : '#588db0';
    const iceHi = flash ? '#fff6cc' : '#a8e3fa';
    const armLift = isWindup ? -5 : Math.round(strideB * 1.5);
    // Far leg & arm
    ctx.fillStyle = '#142636';
    ctx.fillRect(-4 + Math.round(strideB * 1.6), -5, 3, 6);
    ctx.fillRect(4, -13 + armLift, 4, 7);
    // Broad glacial torso + jagged ice shoulders
    ctx.fillStyle = '#142636';
    ctx.fillRect(-7, -16, 14, 12);
    ctx.fillStyle = iceMid;
    ctx.fillRect(-6, -15, 12, 10);
    ctx.fillStyle = iceHi;
    ctx.fillRect(-5, -15, 9, 4);
    // Frost spikes & glowing ice core
    ctx.fillStyle = iceHi;
    ctx.fillRect(-5, -19, 3, 4);
    ctx.fillRect(2, -21, 3, 5);
    ctx.fillStyle = windupPulse ? '#ffffff' : '#94f2ff';
    ctx.fillRect(-1, -12, 3, 3);
    ctx.fillRect(1, -17, 2, 1);
    ctx.fillRect(4, -17, 2, 1);
    // Near leg & heavy gauntlet
    ctx.fillStyle = '#142636';
    ctx.fillRect(0 + Math.round(strideA * 1.6), -5, 4, 6);
    ctx.fillStyle = iceDark;
    ctx.fillRect(1 + Math.round(strideA * 1.6), -4, 2, 4);
    ctx.fillStyle = '#142636';
    ctx.fillRect(-6, -11 + (isWindup ? -6 : Math.round(strideA * 1.5)), 5, 6);
    ctx.fillStyle = iceHi;
    ctx.fillRect(-5, -10 + (isWindup ? -6 : Math.round(strideA * 1.5)), 3, 4);
  } else if (m.kind === 'bog_slime') {
    const bounce = isWindup ? 0 : Math.abs(Math.sin(m.animPhase)) * 2.0;
    ctx.translate(0, -Math.round(bounce));
    ctx.fillStyle = '#122921';
    ctx.fillRect(-6 - crouch, -5 + crouch, 12 + crouch * 2, 6 - crouch);
    ctx.fillRect(-5 - crouch, -10 + crouch, 10 + crouch * 2, 7 - crouch);
    ctx.fillStyle = flash ? '#ffffff' : windupPulse ? '#94d966' : '#2d7058';
    ctx.fillRect(-5 - crouch, -4 + crouch, 10 + crouch * 2, 4 - crouch);
    ctx.fillRect(-4 - crouch, -9 + crouch, 8 + crouch * 2, 6 - crouch);
    // Lilypad / swamp moss patch floating on dome
    ctx.fillStyle = '#6ec96b';
    ctx.fillRect(-3, -10 + crouch, 5, 2);
    // Glowing bog eyes
    ctx.fillStyle = windupPulse ? '#ffffff' : '#d6ff66';
    ctx.fillRect(0, -6 + crouch, 2, 2);
    ctx.fillRect(3, -6 + crouch, 2, 2);
  } else if (m.kind === 'fen_stalker') {
    const legA = Math.round(strideA * 1.9);
    const legB = Math.round(strideB * 1.9);
    const bodyCol = flash ? '#ffffff' : windupPulse ? '#57b88d' : '#1e423c';
    const finCol = flash ? '#fff6cc' : '#4fa887';
    // 4 crouching marsh limbs
    ctx.fillStyle = '#102421';
    ctx.fillRect(-5 + legB, -4, 2, 5);
    ctx.fillRect(3 + legA, -4, 2, 5);
    // Hunched amphibious marsh body + dorsal reed fins
    ctx.fillRect(-7, -10, 12, 7);
    ctx.fillStyle = bodyCol;
    ctx.fillRect(-6, -9, 10, 5);
    ctx.fillStyle = finCol;
    ctx.fillRect(-5, -12, 3, 3);
    ctx.fillRect(-1, -11, 3, 2);
    // Head + fangs + glowing pale-green eyes
    ctx.fillStyle = '#102421';
    ctx.fillRect(2, -9, 6, 5);
    ctx.fillStyle = bodyCol;
    ctx.fillRect(3, -8, 4, 3);
    ctx.fillStyle = '#a8ffe0';
    ctx.fillRect(5, -7, 1, 1);
    ctx.fillRect(6, -7, 1, 1);
    ctx.fillStyle = '#d9fff0';
    ctx.fillRect(7, -5, 2, 2);
    // Near limbs
    ctx.fillStyle = '#2e6359';
    ctx.fillRect(-4 + legA, -4, 2, 5);
    ctx.fillRect(2 + legB, -4, 2, 5);
  } else if (m.kind === 'canyon_scorpion') {
    const legA = Math.round(strideA * 1.8);
    const legB = Math.round(strideB * 1.8);
    const shell = flash ? '#ffffff' : windupPulse ? '#eb693b' : '#9c4328';
    const shellHi = flash ? '#fff6cc' : '#d47442';
    // Far legs
    ctx.fillStyle = '#3b1910';
    ctx.fillRect(-4 + legB, -3, 2, 4);
    ctx.fillRect(0 + legA, -3, 2, 4);
    ctx.fillRect(3 + legB, -3, 2, 4);
    // Segmented chitin body
    ctx.fillStyle = '#2b120b';
    ctx.fillRect(-6, -7, 11, 5);
    ctx.fillStyle = shell;
    ctx.fillRect(-5, -6, 9, 3);
    ctx.fillStyle = shellHi;
    ctx.fillRect(-3, -6, 5, 2);
    // Arching segmented scorpion tail & pulsing venom stinger
    const curl = isWindup ? 2 : 0;
    ctx.fillStyle = '#2b120b';
    ctx.fillRect(-7, -11, 3, 5);
    ctx.fillRect(-6 + curl, -14, 4, 3);
    ctx.fillStyle = shellHi;
    ctx.fillRect(-6, -10, 2, 4);
    ctx.fillStyle = windupPulse ? '#fff275' : '#ff9933';
    ctx.fillRect(-2 + curl, -14, 3, 2);
    // Pincers reaching forward
    ctx.fillStyle = shellHi;
    ctx.fillRect(4, -7, 4, 2);
    ctx.fillRect(6, -9, 3, 2);
    ctx.fillRect(6, -5, 3, 2);
    // Near legs + eyes
    ctx.fillStyle = '#5c2617';
    ctx.fillRect(-3 + legA, -3, 2, 4);
    ctx.fillRect(1 + legB, -3, 2, 4);
    ctx.fillStyle = '#ffe570';
    ctx.fillRect(4, -6, 1, 1);
  } else if (m.kind === 'sand_wraith') {
    const hover = 4 + Math.sin(m.animPhase * 1.6) * 2.2;
    const sway = Math.round(Math.sin(m.animPhase * 2.3) * 1.5);
    const castReach = isWindup ? 3 : 0;
    ctx.translate(0, -Math.round(hover));
    ctx.fillStyle = windupPulse ? 'rgba(255, 115, 52, 0.36)' : 'rgba(245, 152, 72, 0.20)';
    ctx.beginPath();
    ctx.arc(0, -8, 9, 0, Math.PI * 2);
    ctx.fill();
    // Flowing sandstorm shroud
    ctx.fillStyle = '#381b10';
    ctx.fillRect(-6 + sway, -5, 10, 5);
    ctx.fillStyle = flash ? '#ffffff' : '#9c5633';
    ctx.fillRect(-5 + sway, -4, 8, 3);
    // Wrapped sandstone torso & crimson sash
    ctx.fillStyle = '#381b10';
    ctx.fillRect(-5, -14, 10, 10);
    ctx.fillStyle = flash ? '#ffffff' : windupPulse ? '#e66335' : '#bd784b';
    ctx.fillRect(-4, -13, 8, 8);
    ctx.fillStyle = '#c43a2b';
    ctx.fillRect(-3, -10, 6, 3);
    // Hooded skull/linen mask + glowing ember eyes
    ctx.fillStyle = '#2e160d';
    ctx.fillRect(-3, -18, 8, 6);
    ctx.fillStyle = '#e0be92';
    ctx.fillRect(-2, -17, 6, 4);
    ctx.fillStyle = windupPulse ? '#ffffff' : '#ff6b2b';
    ctx.fillRect(1, -15, 2, 2);
    ctx.fillRect(4, -15, 1, 2);
    // Floating casting hand + ember orb
    ctx.fillStyle = '#381b10';
    ctx.fillRect(4 + castReach, -8 - sway, 5, 3);
    ctx.fillStyle = '#ff9d47';
    ctx.fillRect(5 + castReach, -7 - sway, 3, 2);
  } else if (m.kind === 'meadow_hopper') {
    // Small segmented emerald hopper with articulated folded spring legs & antennae
    const jumping = hop > 1;
    const body = flash ? '#ffffff' : windupPulse ? '#b8f263' : '#53b848';
    const shade = flash ? '#fff6cc' : '#358534';
    const gold = flash ? '#ffffff' : '#e6d865';

    // Articulated spring-jointed hind thigh + extended jump tibia
    ctx.fillStyle = '#1b3319';
    ctx.fillRect(-5, -8, 4, 5);
    ctx.fillStyle = shade;
    ctx.fillRect(-4, -7, 3, 4);
    ctx.fillStyle = '#8be35b';
    if (jumping) {
      ctx.fillRect(-7, -3, 3, 3);
    } else {
      ctx.fillRect(-6, -4 + Math.round(strideA), 2, 4);
    }

    // Segmented striped abdomen + thorax + front legs
    ctx.fillStyle = '#1b3319';
    ctx.fillRect(-6, -6, 9, 4);
    ctx.fillStyle = body;
    ctx.fillRect(-5, -5, 7, 3);
    if (!flash) {
      ctx.fillStyle = gold;
      ctx.fillRect(-4, -5, 1, 2);
      ctx.fillRect(-2, -5, 1, 2);
    }
    // Front legs
    ctx.fillStyle = shade;
    ctx.fillRect(1 + Math.round(strideB * 1.4), -3, 2, 3);
    ctx.fillRect(3 + Math.round(strideA * 1.4), -3, 1, 3);

    // Translucent winglet flutter
    const flutter = jumping ? -2 : Math.round(Math.sin(m.animPhase * 4) * 0.5);
    ctx.fillStyle = '#c4f79c';
    ctx.fillRect(-4, -8 + flutter, 6, 2);

    // Head + twitching antennae
    ctx.fillStyle = '#1b3319';
    ctx.fillRect(2, -9, 5, 5);
    ctx.fillStyle = body;
    ctx.fillRect(3, -8, 4, 4);
    ctx.fillStyle = windupPulse ? '#ff704d' : '#ffd84d';
    ctx.fillRect(5, -7, 1, 2);
    ctx.fillStyle = '#9be86b';
    ctx.fillRect(5, -11, 2, 2);
    ctx.fillRect(7, -12, 2, 1);
  } else if (m.kind === 'burrow_mite') {
    // Very small 3-plate armored pill-mite with rapid scuttling legs
    const plate = flash ? '#ffffff' : windupPulse ? '#e68c5c' : '#a87d4c';
    const rim = flash ? '#fff6cc' : '#6e4d29';

    // Rapid scuttling leg pairs
    ctx.fillStyle = '#291b10';
    ctx.fillRect(-4 + Math.round(strideA * 1.6), -2, 1, 3);
    ctx.fillRect(-1 + Math.round(strideB * 1.6), -2, 1, 3);
    ctx.fillRect(2 + Math.round(strideA * 1.6), -2, 1, 3);

    // 3 articulated shell plates oscillating slightly
    const r1 = Math.round(Math.sin(m.walkCycle) * 0.8);
    const r2 = Math.round(Math.sin(m.walkCycle + 1.2) * 0.8);
    ctx.fillStyle = '#24160d';
    ctx.fillRect(-5, -5 + r1, 4, 4);
    ctx.fillRect(-2, -6 + r2, 5, 5);
    ctx.fillRect(2, -5, 4, 4);
    ctx.fillStyle = rim;
    ctx.fillRect(-4, -4 + r1, 3, 2);
    ctx.fillStyle = plate;
    ctx.fillRect(-1, -5 + r2, 4, 3);
    ctx.fillRect(3, -4, 3, 2);
    // Amber mandibles & eyes
    ctx.fillStyle = '#ffd266';
    ctx.fillRect(5, -2, 2, 1);
    ctx.fillStyle = windupPulse ? '#ff4d4d' : '#ffaa3b';
    ctx.fillRect(4, -4, 1, 1);
  } else if (m.kind === 'briar_sprite') {
    // Medium nimble thorny caster with root legs & orbiting thorn orb
    const sway = Math.round(Math.sin(m.animPhase * 2) * 1.2);
    const leaf = flash ? '#ffffff' : windupPulse ? '#96f25c' : '#439638';
    const bark = flash ? '#fff6cc' : '#5e4028';
    const castReach = isWindup ? 2 : 0;

    // Twig legs
    ctx.fillStyle = bark;
    ctx.fillRect(-3 + Math.round(strideB * 1.8), -4, 2, 5);
    ctx.fillRect(2 + Math.round(strideA * 1.8), -4, 2, 5);

    // Thorny mossy torso
    ctx.fillStyle = '#1c2b17';
    ctx.fillRect(-4, -11, 9, 8);
    ctx.fillStyle = bark;
    ctx.fillRect(-3, -10, 7, 6);
    ctx.fillStyle = leaf;
    ctx.fillRect(-4, -11, 8, 3);

    // Leafy hood cap + glowing amber eyes
    ctx.fillStyle = '#1c2b17';
    ctx.fillRect(-4, -17, 9, 6);
    ctx.fillStyle = leaf;
    ctx.fillRect(-3, -16, 7, 5);
    ctx.fillStyle = '#ffe066';
    ctx.fillRect(0, -14, 2, 2);
    ctx.fillRect(3, -14, 1, 2);
    // Thorny crown sprout
    ctx.fillStyle = '#9be85a';
    ctx.fillRect(-1, -19, 3, 2);

    // Articulated thorn-casting branch arm
    ctx.fillStyle = bark;
    ctx.fillRect(4 + castReach, -9 - sway, 4, 2);
    ctx.fillStyle = '#b4ff78';
    ctx.fillRect(7 + castReach, -10 - sway, 3, 3);
  } else if (m.kind === 'petal_mantis') {
    // Medium ambush stalker with slender abdomen, blossom crest & twin scythe forelimbs
    const body = flash ? '#ffffff' : windupPulse ? '#9cf58e' : '#52b862';
    const petal = flash ? '#fff6cc' : '#ff99cf';
    const scytheSlash = isWindup ? -3 : m.state === 'recover' ? 4 : 0;

    // Slender mantis walking legs
    ctx.fillStyle = '#1b3620';
    ctx.fillRect(-5 + Math.round(strideB * 2), -5, 2, 6);
    ctx.fillRect(-1 + Math.round(strideA * 2), -5, 2, 6);
    ctx.fillRect(3 + Math.round(strideB * 2), -5, 2, 6);

    // Angled blossom-tipped abdomen
    ctx.fillStyle = '#1b3620';
    ctx.fillRect(-8, -11, 7, 6);
    ctx.fillStyle = body;
    ctx.fillRect(-7, -10, 6, 4);
    ctx.fillStyle = petal;
    ctx.fillRect(-8, -11, 3, 3);

    // Upright thorax + triangular head
    ctx.fillStyle = '#1b3620';
    ctx.fillRect(-1, -16, 5, 11);
    ctx.fillStyle = body;
    ctx.fillRect(0, -15, 3, 9);

    ctx.fillStyle = '#1b3620';
    ctx.fillRect(0, -20, 6, 5);
    ctx.fillStyle = body;
    ctx.fillRect(1, -19, 4, 4);
    ctx.fillStyle = petal;
    ctx.fillRect(0, -21, 3, 2); // petal crest
    ctx.fillStyle = windupPulse ? '#ff4d6d' : '#ffe066';
    ctx.fillRect(4, -18, 1, 2);

    // Twin articulated scythe forelimbs!
    ctx.fillStyle = '#2d6e39';
    ctx.fillRect(3, -13 + scytheSlash, 4, 2);
    ctx.fillStyle = '#dfffe3';
    ctx.fillRect(6, -12 + scytheSlash, 2, 5);
    ctx.fillRect(7, -8 + scytheSlash, 2, 2);
  } else if (m.kind === 'meadow_centipede') {
    // Large 5-segment undulating meadow crawler (zero-allocation scalar loop)
    const shell = flash ? '#ffffff' : windupPulse ? '#f29f4b' : '#5e963d';
    const band = flash ? '#fff6cc' : '#d9a441';
    for (let seg = 4; seg >= 0; seg--) {
      const waveY = Math.round(Math.sin(m.walkCycle - seg * 0.95) * 1.6);
      const sxSeg = -10 + seg * 4;
      const sySeg = -5 + waveY;
      // Alternating chitin legs
      const legStride = Math.round(Math.sin(m.walkCycle + seg * 1.4) * 1.6);
      ctx.fillStyle = '#3b2614';
      ctx.fillRect(sxSeg + 1 + legStride, sySeg + 3, 2, 3);
      // Armored body plate
      ctx.fillStyle = '#1f2b14';
      ctx.fillRect(sxSeg - 1, sySeg - 3, 6, 7);
      ctx.fillStyle = seg % 2 === 0 ? shell : '#4a7a2e';
      ctx.fillRect(sxSeg, sySeg - 2, 5, 5);
      if (!flash) {
        ctx.fillStyle = band;
        ctx.fillRect(sxSeg + 1, sySeg - 2, 3, 1);
      }
    }
    // Snapping amber pincers & glowing eyes on front segment (seg = 0 -> x = 6)
    const headWave = Math.round(Math.sin(m.walkCycle) * 1.6);
    ctx.fillStyle = '#f2c14e';
    ctx.fillRect(10, -4 + headWave, 3, 1);
    ctx.fillRect(10, -1 + headWave, 3, 1);
    ctx.fillStyle = windupPulse ? '#ff4d4d' : '#ffe866';
    ctx.fillRect(8, -5 + headWave, 2, 2);
  } else if (m.kind === 'bloom_treant') {
    // Large bark & blossom bruiser with swinging root-legs, branch arms & floral crown
    const bark = flash ? '#ffffff' : windupPulse ? '#8c563a' : '#5e3d28';
    const barkHi = flash ? '#fff6cc' : '#85593d';
    const canopy = flash ? '#ffffff' : '#4a9e46';
    const blossom = flash ? '#fff6cc' : '#ff99cf';
    const armLift = isWindup ? -5 : Math.round(strideA * 1.8);

    // Far root leg
    ctx.fillStyle = '#332014';
    ctx.fillRect(-5 + Math.round(strideB * 2), -6, 4, 7);

    // Gnarled wooden trunk + glowing sap knot
    ctx.fillStyle = '#24160d';
    ctx.fillRect(-7, -18, 13, 13);
    ctx.fillStyle = bark;
    ctx.fillRect(-6, -17, 11, 11);
    ctx.fillStyle = barkHi;
    ctx.fillRect(-4, -15, 3, 7);
    ctx.fillStyle = '#ffe066';
    ctx.fillRect(0, -12, 2, 3);
    ctx.fillRect(3, -12, 1, 3);

    // Near root leg
    ctx.fillStyle = bark;
    ctx.fillRect(1 + Math.round(strideA * 2), -6, 4, 7);

    // Leafy blossom crown canopy
    ctx.fillStyle = '#1c3b1a';
    ctx.fillRect(-9, -25, 18, 9);
    ctx.fillStyle = canopy;
    ctx.fillRect(-8, -24, 16, 7);
    ctx.fillStyle = '#75cf5b';
    ctx.fillRect(-6, -24, 12, 3);
    if (!flash) {
      ctx.fillStyle = blossom;
      ctx.fillRect(-6, -23, 3, 3);
      ctx.fillRect(0, -25, 3, 2);
      ctx.fillRect(4, -22, 3, 3);
    }

    // Swinging branch arm
    ctx.fillStyle = '#24160d';
    ctx.fillRect(3, -15 + armLift, 7, 4);
    ctx.fillStyle = barkHi;
    ctx.fillRect(4, -14 + armLift, 5, 3);
    ctx.fillStyle = canopy;
    ctx.fillRect(7, -16 + armLift, 3, 4);
  } else if (m.kind === 'hay_behemoth') {
    // Very Large harvest colossus: timber legs, massive straw chest, crossbeam & blazing pumpkin head
    const straw = flash ? '#ffffff' : windupPulse ? '#f2a84b' : '#d4a348';
    const strawDark = flash ? '#fff6cc' : '#966b28';
    const timber = flash ? '#fff6cc' : '#5e3c23';
    const armLift = isWindup ? -6 : Math.round(strideA * 2.2);

    // Far timber leg
    ctx.fillStyle = '#382314';
    ctx.fillRect(-6 + Math.round(strideB * 2.4), -8, 4, 9);

    // Massive bundled straw chest + rope belt
    ctx.fillStyle = '#26170d';
    ctx.fillRect(-10, -22, 19, 15);
    ctx.fillStyle = strawDark;
    ctx.fillRect(-9, -21, 17, 13);
    ctx.fillStyle = straw;
    ctx.fillRect(-8, -20, 15, 10);
    // Timber crossbeam & rope sash
    ctx.fillStyle = timber;
    ctx.fillRect(-11, -21, 21, 3);
    ctx.fillStyle = '#7a4b2a';
    ctx.fillRect(-9, -12, 17, 2);

    // Near timber leg
    ctx.fillStyle = timber;
    ctx.fillRect(2 + Math.round(strideA * 2.4), -8, 4, 9);

    // Towering pumpkin-lantern head & tattered straw hat
    ctx.fillStyle = '#26170d';
    ctx.fillRect(-5, -30, 11, 9);
    ctx.fillStyle = '#d96b27';
    ctx.fillRect(-4, -29, 9, 7);
    ctx.fillStyle = windupPulse ? '#ffffff' : '#ffe866';
    ctx.fillRect(-1, -27, 2, 2);
    ctx.fillRect(2, -27, 2, 2);
    ctx.fillRect(0, -24, 3, 1);
    // Hat brim
    ctx.fillStyle = strawDark;
    ctx.fillRect(-7, -31, 15, 2);
    ctx.fillStyle = straw;
    ctx.fillRect(-4, -34, 9, 3);

    // Heavy wooden club/pitchfork arm
    ctx.fillStyle = '#26170d';
    ctx.fillRect(6, -19 + armLift, 7, 5);
    ctx.fillStyle = straw;
    ctx.fillRect(7, -18 + armLift, 5, 4);
    ctx.fillStyle = '#9aa8b8';
    ctx.fillRect(11, -21 + armLift, 2, 7);
  } else if (m.kind === 'meadow_wyrm') {
    // Very Large 6-segment serpentine dawn drake with feathered crest & glowing eyes
    const scale = flash ? '#ffffff' : windupPulse ? '#f2c14e' : '#369e68';
    const belly = flash ? '#fff6cc' : '#e6cf65';
    const crest = flash ? '#ffffff' : '#78e08f';

    // Coiled undulating tail & body segments (back-to-front scalar loop)
    for (let seg = 5; seg >= 1; seg--) {
      const sxSeg = -14 + (5 - seg) * 4;
      const waveY = Math.round(Math.sin(m.animPhase * 1.8 - seg * 0.85) * 2.4);
      const segSize = seg === 5 ? 4 : seg >= 3 ? 6 : 8;
      const sySeg = -7 - Math.round((5 - seg) * 1.4) + waveY;
      ctx.fillStyle = '#152e22';
      ctx.fillRect(sxSeg - 1, sySeg - 1, segSize + 2, segSize + 2);
      ctx.fillStyle = scale;
      ctx.fillRect(sxSeg, sySeg, segSize, segSize);
      if (!flash) {
        ctx.fillStyle = belly;
        ctx.fillRect(sxSeg + 1, sySeg + segSize - 2, Math.max(2, segSize - 2), 2);
        ctx.fillStyle = crest;
        ctx.fillRect(sxSeg + 1, sySeg - 2, 2, 2);
      }
    }

    // Elevated neck & horned drake head
    const headBob = Math.round(Math.sin(m.animPhase * 1.8) * 1.8);
    const jawOpen = isWindup ? 2 : 0;
    ctx.fillStyle = '#152e22';
    ctx.fillRect(2, -23 + headBob, 11, 10 + jawOpen);
    ctx.fillStyle = scale;
    ctx.fillRect(3, -22 + headBob, 9, 7);
    ctx.fillStyle = belly;
    ctx.fillRect(4, -15 + headBob + jawOpen, 8, 2);
    // Feathered/gold horns & dawn crest
    ctx.fillStyle = '#ffe570';
    ctx.fillRect(2, -26 + headBob, 3, 3);
    ctx.fillRect(5, -25 + headBob, 2, 2);
    ctx.fillStyle = crest;
    ctx.fillRect(0, -21 + headBob, 3, 5);
    // Glowing dragon eye
    ctx.fillStyle = windupPulse ? '#ffffff' : '#ffe85c';
    ctx.fillRect(8, -20 + headBob, 2, 2);
  } else if (m.kind === 'lichen_tick') {
    // Very small 3-dome mossy lichen mite with rapid 6 legs & bioluminescent spore dots
    const dome = flash ? '#ffffff' : windupPulse ? '#7effbe' : '#3a8f6a';
    const mossRim = flash ? '#fff6cc' : '#245c44';
    // Rapid scuttling legs
    ctx.fillStyle = '#14291f';
    ctx.fillRect(-4 + Math.round(strideA * 1.6), -2, 1, 3);
    ctx.fillRect(-1 + Math.round(strideB * 1.6), -2, 1, 3);
    ctx.fillRect(2 + Math.round(strideA * 1.6), -2, 1, 3);
    // Segmented 3-part lichen shell
    const p1 = Math.round(Math.sin(m.walkCycle) * 0.8);
    const p2 = Math.round(Math.sin(m.walkCycle + 1.1) * 0.8);
    ctx.fillStyle = '#11241a';
    ctx.fillRect(-5, -5 + p1, 4, 4);
    ctx.fillRect(-2, -6 + p2, 5, 5);
    ctx.fillRect(2, -5, 4, 4);
    ctx.fillStyle = mossRim;
    ctx.fillRect(-4, -4 + p1, 3, 2);
    ctx.fillStyle = dome;
    ctx.fillRect(-1, -5 + p2, 4, 3);
    ctx.fillRect(3, -4, 3, 2);
    if (!flash) {
      ctx.fillStyle = '#9effd1';
      ctx.fillRect(-1, -5 + p2, 1, 1);
      ctx.fillRect(1, -4 + p2, 1, 1);
    }
    // Mandibles & eyes
    ctx.fillStyle = '#b3ffd9';
    ctx.fillRect(5, -2, 2, 1);
    ctx.fillStyle = windupPulse ? '#ff5c5c' : '#66ffaa';
    ctx.fillRect(4, -4, 1, 1);
  } else if (m.kind === 'fern_imp') {
    // Small leaping mossy forest goblin with curled fern horns & articulated legs
    const jumping = hop > 1;
    const skin = flash ? '#ffffff' : windupPulse ? '#9cf576' : '#4a9e44';
    const fern = flash ? '#fff6cc' : '#2f6e33';
    const armSlash = isWindup ? -3 : 0;

    // Springy goblin legs
    ctx.fillStyle = '#182b18';
    ctx.fillRect(-4 + Math.round(strideB * 1.5), -4, 2, jumping ? 3 : 4);
    ctx.fillRect(1 + Math.round(strideA * 1.5), -4, 2, jumping ? 3 : 4);
    ctx.fillStyle = fern;
    ctx.fillRect(-3 + Math.round(strideB * 1.5), -3, 1, 2);
    ctx.fillRect(2 + Math.round(strideA * 1.5), -3, 1, 2);

    // Leafy loin-skirt + crouched torso
    ctx.fillStyle = '#182b18';
    ctx.fillRect(-4, -10, 8, 7);
    ctx.fillStyle = skin;
    ctx.fillRect(-3, -9, 6, 5);
    ctx.fillStyle = fern;
    ctx.fillRect(-4, -6, 8, 2);

    // Big-eared imp head & curled fern-frond crest
    ctx.fillStyle = '#182b18';
    ctx.fillRect(-3, -15, 7, 5);
    ctx.fillStyle = skin;
    ctx.fillRect(-2, -14, 5, 4);
    ctx.fillStyle = '#7ee868';
    ctx.fillRect(-4, -16, 2, 2);
    ctx.fillRect(1, -17, 2, 2);
    // Glowing amber eyes & claw arm
    ctx.fillStyle = windupPulse ? '#ff594f' : '#ffe85c';
    ctx.fillRect(1, -13, 1, 1);
    ctx.fillRect(3, -13, 1, 1);
    ctx.fillStyle = skin;
    ctx.fillRect(3, -8 + armSlash, 4, 2);
    ctx.fillStyle = '#d4ffba';
    ctx.fillRect(6, -8 + armSlash, 2, 2);
  } else if (m.kind === 'relic_wisp') {
    // Medium hovering mossy ruin-tablet lantern with orbiting rune shards & emerald core
    const hover = 4 + Math.sin(m.animPhase * 1.8) * 2.2;
    const sway = Math.round(Math.sin(m.animPhase * 2.5) * 1.4);
    const orbitX = Math.round(Math.cos(m.animPhase * 2.6) * 6);
    const orbitY = Math.round(Math.sin(m.animPhase * 2.6) * 2);
    ctx.translate(0, -Math.round(hover));

    // Soft core aura
    ctx.fillStyle = windupPulse ? 'rgba(115, 255, 198, 0.36)' : 'rgba(72, 230, 165, 0.22)';
    ctx.beginPath();
    ctx.arc(0, -8, 9, 0, Math.PI * 2);
    ctx.fill();

    // Orbiting mossy stone shard (behind or around)
    ctx.fillStyle = '#1c2b24';
    ctx.fillRect(-orbitX - 2, -9 + orbitY, 4, 4);
    ctx.fillStyle = '#579678';
    ctx.fillRect(-orbitX - 1, -8 + orbitY, 2, 2);

    // Carved slate ruin casing + moss cap
    ctx.fillStyle = '#18241e';
    ctx.fillRect(-5, -14, 10, 12);
    ctx.fillStyle = flash ? '#ffffff' : '#5e6b65';
    ctx.fillRect(-4, -13, 8, 10);
    ctx.fillStyle = flash ? '#fff6cc' : '#3d8f56';
    ctx.fillRect(-5, -15, 9, 3);

    // Glowing emerald rune core + eyes
    ctx.fillStyle = windupPulse ? '#ffffff' : '#5effb8';
    ctx.fillRect(-2, -10, 5, 5);
    ctx.fillStyle = '#d4ffea';
    ctx.fillRect(0, -9, 2, 2);
    // Floating trailing moss wisps
    ctx.fillStyle = '#4abf88';
    ctx.fillRect(-2 + sway, -1, 4, 2);
  } else if (m.kind === 'bark_prowler') {
    // Medium sleek quadruped mossy bark-lynx with vine-tail & glowing jade eyes
    const bark = flash ? '#ffffff' : windupPulse ? '#9c6e44' : '#634329';
    const moss = flash ? '#fff6cc' : '#4b8f42';
    const tailWag = Math.round(Math.sin(m.animPhase * 3.2) * 2);
    const pounceLift = isWindup ? 2 : 0;

    // Articulated quadruped hind & front legs
    ctx.fillStyle = '#24170e';
    ctx.fillRect(-7 + Math.round(strideA * 2.2), -5, 2, 6);
    ctx.fillRect(-5 + Math.round(strideB * 2.2), -5, 2, 6);
    ctx.fillRect(3 + Math.round(strideB * 2.2), -5, 2, 6);
    ctx.fillRect(5 + Math.round(strideA * 2.2), -5, 2, 6);

    // Whipping thorny vine tail
    ctx.fillStyle = '#1f361a';
    ctx.fillRect(-11, -9 + tailWag, 4, 2);
    ctx.fillRect(-13, -11 + tailWag, 3, 2);

    // Sleek bark torso & mossy dorsal mane
    ctx.fillStyle = '#24170e';
    ctx.fillRect(-8, -11 + pounceLift, 14, 7);
    ctx.fillStyle = bark;
    ctx.fillRect(-7, -10 + pounceLift, 12, 5);
    ctx.fillStyle = moss;
    ctx.fillRect(-7, -11 + pounceLift, 11, 2);

    // Predator snout, pointed bark ears & glowing eyes
    ctx.fillStyle = '#24170e';
    ctx.fillRect(3, -14 + pounceLift, 7, 6);
    ctx.fillStyle = bark;
    ctx.fillRect(4, -13 + pounceLift, 5, 4);
    ctx.fillStyle = moss;
    ctx.fillRect(3, -16 + pounceLift, 2, 2);
    ctx.fillRect(6, -16 + pounceLift, 2, 2);
    ctx.fillStyle = windupPulse ? '#ff4d6d' : '#8aff9e';
    ctx.fillRect(7, -12 + pounceLift, 2, 1);
  } else if (m.kind === 'ruin_crawler') {
    // Large 6-segment undulating slate-and-moss centipede with glowing jade rune bands
    const stone = flash ? '#ffffff' : windupPulse ? '#7ab892' : '#586962';
    const moss = flash ? '#fff6cc' : '#3d8754';
    const rune = flash ? '#ffffff' : '#66ffb8';
    for (let seg = 5; seg >= 0; seg--) {
      const waveY = Math.round(Math.sin(m.walkCycle - seg * 0.9) * 1.8);
      const sxSeg = -12 + seg * 4;
      const sySeg = -5 + waveY;
      const legStride = Math.round(Math.sin(m.walkCycle + seg * 1.3) * 1.6);
      // Stony articulated legs
      ctx.fillStyle = '#1a241f';
      ctx.fillRect(sxSeg + 1 + legStride, sySeg + 3, 2, 3);
      // Armored slate segment
      ctx.fillStyle = '#18211d';
      ctx.fillRect(sxSeg - 1, sySeg - 3, 6, 7);
      ctx.fillStyle = seg % 2 === 0 ? stone : '#475750';
      ctx.fillRect(sxSeg, sySeg - 2, 5, 5);
      if (!flash) {
        ctx.fillStyle = seg % 2 === 0 ? moss : rune;
        ctx.fillRect(sxSeg + 1, sySeg - 2, 3, 1);
      }
    }
    // Snapping rune mandibles & glowing eyes on front segment (seg = 0 -> x = 8)
    const headWave = Math.round(Math.sin(m.walkCycle) * 1.8);
    ctx.fillStyle = '#8affc8';
    ctx.fillRect(12, -4 + headWave, 3, 1);
    ctx.fillRect(12, -1 + headWave, 3, 1);
    ctx.fillStyle = windupPulse ? '#ff5c5c' : '#66ffb8';
    ctx.fillRect(9, -5 + headWave, 2, 2);
  } else if (m.kind === 'fungal_warden') {
    // Large broad mossy stump hulk with luminous blue/teal shelf-mushroom crown & club arms
    const bark = flash ? '#ffffff' : windupPulse ? '#697864' : '#4a5743';
    const moss = flash ? '#fff6cc' : '#3b7d4c';
    const cap = flash ? '#ffffff' : '#3296a8';
    const capGlow = flash ? '#fff6cc' : '#7af5ff';
    const armLift = isWindup ? -5 : Math.round(strideA * 1.8);

    // Far stump leg
    ctx.fillStyle = '#21291e';
    ctx.fillRect(-5 + Math.round(strideB * 2), -6, 4, 7);

    // Broad mossy stump trunk
    ctx.fillStyle = '#171f15';
    ctx.fillRect(-8, -18, 15, 13);
    ctx.fillStyle = bark;
    ctx.fillRect(-7, -17, 13, 11);
    ctx.fillStyle = moss;
    ctx.fillRect(-7, -17, 13, 4);

    // Luminous glowing fungal eyes
    ctx.fillStyle = windupPulse ? '#ffffff' : '#7af5ff';
    ctx.fillRect(0, -13, 2, 2);
    ctx.fillRect(3, -13, 2, 2);

    // Near stump leg
    ctx.fillStyle = bark;
    ctx.fillRect(1 + Math.round(strideA * 2), -6, 4, 7);

    // Stacked shelf-mushroom cap dome
    ctx.fillStyle = '#15343d';
    ctx.fillRect(-10, -24, 19, 7);
    ctx.fillStyle = cap;
    ctx.fillRect(-9, -23, 17, 5);
    if (!flash) {
      ctx.fillStyle = capGlow;
      ctx.fillRect(-6, -22, 3, 2);
      ctx.fillRect(-1, -24, 4, 2);
      ctx.fillRect(4, -21, 3, 2);
    }

    // Swinging mushroom-crusted arm
    ctx.fillStyle = '#171f15';
    ctx.fillRect(4, -15 + armLift, 7, 5);
    ctx.fillStyle = bark;
    ctx.fillRect(5, -14 + armLift, 5, 3);
    ctx.fillStyle = cap;
    ctx.fillRect(7, -16 + armLift, 4, 3);
  } else if (m.kind === 'moss_colossus') {
    // Very large ancient ruin-arch titan with pillar legs, hanging vines & glowing emerald slit
    const stone = flash ? '#ffffff' : windupPulse ? '#8c9c92' : '#63736b';
    const stoneHi = flash ? '#fff6cc' : '#85968d';
    const moss = flash ? '#fff6cc' : '#3a854d';
    const armLift = isWindup ? -6 : Math.round(strideA * 2.2);

    // Far pillar leg
    ctx.fillStyle = '#28302c';
    ctx.fillRect(-6 + Math.round(strideB * 2.4), -9, 5, 10);

    // Massive ruined-monolith torso
    ctx.fillStyle = '#1a211e';
    ctx.fillRect(-10, -24, 20, 16);
    ctx.fillStyle = stone;
    ctx.fillRect(-9, -23, 18, 14);
    ctx.fillStyle = stoneHi;
    ctx.fillRect(-8, -22, 7, 10);
    // Draped mossy shoulders & hanging vines
    ctx.fillStyle = moss;
    ctx.fillRect(-11, -25, 22, 4);
    ctx.fillRect(-9, -21, 3, 7);
    ctx.fillRect(6, -21, 3, 6);

    // Near pillar leg
    ctx.fillStyle = stone;
    ctx.fillRect(2 + Math.round(strideA * 2.4), -9, 5, 10);

    // Towering carved arch head & glowing rune visor
    ctx.fillStyle = '#1a211e';
    ctx.fillRect(-6, -32, 12, 9);
    ctx.fillStyle = stoneHi;
    ctx.fillRect(-5, -31, 10, 7);
    ctx.fillStyle = moss;
    ctx.fillRect(-5, -32, 10, 2);
    ctx.fillStyle = windupPulse ? '#ffffff' : '#6effb0';
    ctx.fillRect(-1, -28, 5, 2);

    // Huge carved stone fist arm
    ctx.fillStyle = '#1a211e';
    ctx.fillRect(7, -20 + armLift, 7, 7);
    ctx.fillStyle = stone;
    ctx.fillRect(8, -19 + armLift, 5, 5);
    ctx.fillStyle = moss;
    ctx.fillRect(8, -20 + armLift, 5, 2);
  } else if (m.kind === 'ancient_hydra') {
    // Very large multi-segmented mossy ruin hydra with coiled tail + 3 swaying serpentine necks/heads
    const scale = flash ? '#ffffff' : windupPulse ? '#6be09a' : '#2d7d59';
    const belly = flash ? '#fff6cc' : '#8cd99e';
    const frill = flash ? '#ffffff' : '#5effb8';

    // Coiled tail segments (back-to-front scalar loop)
    for (let seg = 4; seg >= 1; seg--) {
      const sxSeg = -15 + (4 - seg) * 4;
      const waveY = Math.round(Math.sin(m.animPhase * 1.7 - seg * 0.8) * 2.0);
      const segSize = seg === 4 ? 4 : seg >= 2 ? 6 : 8;
      const sySeg = -6 - Math.round((4 - seg) * 1.0) + waveY;
      ctx.fillStyle = '#11291f';
      ctx.fillRect(sxSeg - 1, sySeg - 1, segSize + 2, segSize + 2);
      ctx.fillStyle = scale;
      ctx.fillRect(sxSeg, sySeg, segSize, segSize);
      if (!flash) {
        ctx.fillStyle = belly;
        ctx.fillRect(sxSeg + 1, sySeg + segSize - 2, Math.max(2, segSize - 2), 2);
      }
    }

    // Heavy plated hydra body + clawed foreleg
    ctx.fillStyle = '#11291f';
    ctx.fillRect(-4, -14, 11, 10);
    ctx.fillStyle = scale;
    ctx.fillRect(-3, -13, 9, 8);
    ctx.fillStyle = belly;
    ctx.fillRect(-2, -7, 7, 2);
    ctx.fillStyle = '#1f543c';
    ctx.fillRect(2 + Math.round(strideA * 1.8), -5, 3, 6);

    // 3 articulated swaying necks & dragon heads (zero-allocation scalar loop)
    const jawOpen = isWindup ? 2 : 0;
    for (let h = 0; h < 3; h++) {
      const neckSw = Math.round(Math.sin(m.animPhase * 2.1 + h * 1.9) * 1.8);
      const hx = 3 + h * 2 + neckSw;
      const hy = -20 - (h === 1 ? 5 : h === 2 ? 2 : 0);
      // Neck stalk
      ctx.fillStyle = '#11291f';
      ctx.fillRect(hx - 1, hy + 4, 4, -hy - 13);
      ctx.fillStyle = scale;
      ctx.fillRect(hx, hy + 4, 2, -hy - 13);
      // Head + frill + glowing eye
      ctx.fillStyle = '#11291f';
      ctx.fillRect(hx - 1, hy - 2, 7, 6 + jawOpen);
      ctx.fillStyle = scale;
      ctx.fillRect(hx, hy - 1, 5, 4);
      ctx.fillStyle = frill;
      ctx.fillRect(hx - 2, hy - 1, 2, 3);
      ctx.fillStyle = windupPulse ? '#ffffff' : '#ffe85c';
      ctx.fillRect(hx + 3, hy, 2, 1);
    }
  } else if (m.kind === 'twilight_moth') {
    // Very small fluttering lavender-and-teal twilight moth with rapid wingbeats & plumed antennae
    const hover = 4 + Math.sin(m.animPhase * 2.1) * 1.8;
    const flap = Math.round(Math.sin(m.animPhase * 4.2) * 2.2);
    const wing = flash ? '#ffffff' : windupPulse ? '#ff9ee6' : '#a86ee0';
    const wingHi = flash ? '#fff6cc' : '#8ff5e8';
    ctx.translate(0, -Math.round(hover));

    // Far translucent wing
    ctx.fillStyle = '#2d1b42';
    ctx.fillRect(-5, -10 - flap, 6, 5);
    ctx.fillStyle = wing;
    ctx.fillRect(-4, -9 - flap, 4, 3);
    // Fuzzy moth body + striped abdomen
    ctx.fillStyle = '#221433';
    ctx.fillRect(-5, -6, 9, 4);
    ctx.fillStyle = flash ? '#ffffff' : '#5f4685';
    ctx.fillRect(-4, -5, 7, 2);
    // Near iridescent wing with moon-spot
    ctx.fillStyle = '#2d1b42';
    ctx.fillRect(-4, -8 + flap, 7, 5);
    ctx.fillStyle = wing;
    ctx.fillRect(-3, -7 + flap, 5, 3);
    if (!flash) {
      ctx.fillStyle = wingHi;
      ctx.fillRect(-2, -7 + flap, 2, 2);
    }
    // Plumed antennae & glowing eyes
    ctx.fillStyle = '#e8c4ff';
    ctx.fillRect(3, -8, 2, 2);
    ctx.fillStyle = windupPulse ? '#ff5978' : '#ffe866';
    ctx.fillRect(2, -5, 1, 1);
  } else if (m.kind === 'fae_sprite') {
    // Small leaping blossom-winged twilight imp with needle lance & petal ears
    const jumping = hop > 1;
    const skin = flash ? '#ffffff' : windupPulse ? '#ffc2ef' : '#73b3a9';
    const petal = flash ? '#fff6cc' : '#d678d9';
    const wingFlutter = Math.round(Math.sin(m.animPhase * 3.8) * 1.4);
    const thrust = isWindup ? -3 : 2;

    // Articulated jumping sprite legs
    ctx.fillStyle = '#1f2e36';
    ctx.fillRect(-3 + Math.round(strideB * 1.5), -4, 2, jumping ? 3 : 4);
    ctx.fillRect(1 + Math.round(strideA * 1.5), -4, 2, jumping ? 3 : 4);

    // Gossamer blossom wings
    ctx.fillStyle = '#f2b8ff';
    ctx.fillRect(-6, -11 + wingFlutter, 4, 4);

    // Tunic torso & head
    ctx.fillStyle = '#1f2e36';
    ctx.fillRect(-4, -10, 8, 7);
    ctx.fillStyle = petal;
    ctx.fillRect(-3, -9, 6, 5);

    ctx.fillStyle = '#1f2e36';
    ctx.fillRect(-3, -15, 7, 5);
    ctx.fillStyle = skin;
    ctx.fillRect(-2, -14, 5, 4);
    // Petal crest & glowing eyes
    ctx.fillStyle = '#f59ee8';
    ctx.fillRect(-4, -16, 3, 2);
    ctx.fillStyle = windupPulse ? '#ff4d6d' : '#ffeb66';
    ctx.fillRect(1, -13, 1, 1);
    ctx.fillRect(3, -13, 1, 1);

    // Thorn-blossom needle lance
    ctx.fillStyle = '#e8ffff';
    ctx.fillRect(2 + thrust, -8, 6, 1);
  } else if (m.kind === 'petal_weaver') {
    // Medium floating twilight enchantress with layered blossom robes & orbiting amethyst shards
    const hover = 4 + Math.sin(m.animPhase * 1.7) * 2.2;
    const sway = Math.round(Math.sin(m.animPhase * 2.4) * 1.4);
    const orbX = Math.round(Math.cos(m.animPhase * 2.7) * 6);
    const orbY = Math.round(Math.sin(m.animPhase * 2.7) * 2);
    const robe = flash ? '#ffffff' : windupPulse ? '#ea9eff' : '#854fa8';
    ctx.translate(0, -Math.round(hover));

    // Twilight aura
    ctx.fillStyle = windupPulse ? 'rgba(235, 148, 255, 0.36)' : 'rgba(182, 118, 240, 0.22)';
    ctx.beginPath();
    ctx.arc(0, -9, 9, 0, Math.PI * 2);
    ctx.fill();

    // Orbiting amethyst shard
    ctx.fillStyle = '#29153b';
    ctx.fillRect(-orbX - 2, -9 + orbY, 4, 4);
    ctx.fillStyle = '#e69cff';
    ctx.fillRect(-orbX - 1, -8 + orbY, 2, 2);

    // Layered petal skirt & torso
    ctx.fillStyle = '#241436';
    ctx.fillRect(-5 + sway, -5, 10, 5);
    ctx.fillRect(-4, -13, 8, 9);
    ctx.fillStyle = robe;
    ctx.fillRect(-4 + sway, -4, 8, 3);
    ctx.fillRect(-3, -12, 6, 7);

    // Blossom veil hood + luminous violet-cyan eyes
    ctx.fillStyle = '#241436';
    ctx.fillRect(-4, -18, 8, 6);
    ctx.fillStyle = '#c47ae0';
    ctx.fillRect(-3, -17, 6, 4);
    ctx.fillStyle = '#f5b8ff';
    ctx.fillRect(-2, -19, 4, 2);
    ctx.fillStyle = windupPulse ? '#ffffff' : '#9efffa';
    ctx.fillRect(0, -15, 2, 2);
    ctx.fillRect(3, -15, 1, 2);
  } else if (m.kind === 'moon_lynx') {
    // Medium sleek quadruped starlight lynx with tufted ears, crescent crest & flowing tail
    const coat = flash ? '#ffffff' : windupPulse ? '#94a8e0' : '#4f5e8a';
    const mane = flash ? '#fff6cc' : '#8ae6dc';
    const tailWag = Math.round(Math.sin(m.animPhase * 3.1) * 2);
    const pounceLift = isWindup ? 2 : 0;

    // Articulated quadruped legs
    ctx.fillStyle = '#1b2036';
    ctx.fillRect(-7 + Math.round(strideA * 2.2), -5, 2, 6);
    ctx.fillRect(-5 + Math.round(strideB * 2.2), -5, 2, 6);
    ctx.fillRect(3 + Math.round(strideB * 2.2), -5, 2, 6);
    ctx.fillRect(5 + Math.round(strideA * 2.2), -5, 2, 6);

    // Starlight tail
    ctx.fillStyle = '#242945';
    ctx.fillRect(-11, -9 + tailWag, 4, 2);
    ctx.fillStyle = '#b8f5ff';
    ctx.fillRect(-13, -10 + tailWag, 3, 2);

    // Sleek lynx torso & luminous mane
    ctx.fillStyle = '#1b2036';
    ctx.fillRect(-8, -11 + pounceLift, 14, 7);
    ctx.fillStyle = coat;
    ctx.fillRect(-7, -10 + pounceLift, 12, 5);
    ctx.fillStyle = mane;
    ctx.fillRect(-6, -11 + pounceLift, 9, 2);

    // Head + tufted lynx ears + glowing cyan eyes
    ctx.fillStyle = '#1b2036';
    ctx.fillRect(3, -14 + pounceLift, 7, 6);
    ctx.fillStyle = coat;
    ctx.fillRect(4, -13 + pounceLift, 5, 4);
    ctx.fillStyle = '#c49cff';
    ctx.fillRect(3, -16 + pounceLift, 2, 2);
    ctx.fillRect(6, -16 + pounceLift, 2, 2);
    ctx.fillStyle = windupPulse ? '#ff4d6d' : '#7af5ff';
    ctx.fillRect(7, -12 + pounceLift, 2, 1);
  } else if (m.kind === 'silk_serpent') {
    // Large 6-segment undulating bioluminescent twilight crawler/serpent (scalar loop)
    const body = flash ? '#ffffff' : windupPulse ? '#8ce8d8' : '#3d827e';
    const stripe = flash ? '#fff6cc' : '#d68fff';
    for (let seg = 5; seg >= 0; seg--) {
      const waveY = Math.round(Math.sin(m.walkCycle - seg * 0.9) * 1.8);
      const sxSeg = -12 + seg * 4;
      const sySeg = -5 + waveY;
      const legStride = Math.round(Math.sin(m.walkCycle + seg * 1.3) * 1.6);
      // Tiny rhythmic silk feet
      ctx.fillStyle = '#193336';
      ctx.fillRect(sxSeg + 1 + legStride, sySeg + 3, 2, 3);
      // Segmented silk body
      ctx.fillStyle = '#182b33';
      ctx.fillRect(sxSeg - 1, sySeg - 3, 6, 7);
      ctx.fillStyle = seg % 2 === 0 ? body : '#52659c';
      ctx.fillRect(sxSeg, sySeg - 2, 5, 5);
      if (!flash) {
        ctx.fillStyle = stripe;
        ctx.fillRect(sxSeg + 1, sySeg - 2, 3, 1);
      }
    }
    // Plumed antennae & glowing eyes on front segment (seg = 0 -> x = 8)
    const headWave = Math.round(Math.sin(m.walkCycle) * 1.8);
    ctx.fillStyle = '#f5b8ff';
    ctx.fillRect(10, -7 + headWave, 2, 2);
    ctx.fillRect(12, -8 + headWave, 2, 1);
    ctx.fillStyle = windupPulse ? '#ff5c7a' : '#8ffff0';
    ctx.fillRect(9, -5 + headWave, 2, 2);
  } else if (m.kind === 'mycelium_brute') {
    // Large broad violet-amethyst mycelium hulk with giant spotted cap & glowing gill arms
    const stalk = flash ? '#ffffff' : windupPulse ? '#b594c9' : '#7e6396';
    const cap = flash ? '#ffffff' : '#9242b8';
    const spot = flash ? '#fff6cc' : '#8ef7ed';
    const armLift = isWindup ? -5 : Math.round(strideA * 1.8);

    // Far heavy stalk leg
    ctx.fillStyle = '#2d213b';
    ctx.fillRect(-5 + Math.round(strideB * 2), -6, 4, 7);

    // Broad mycelium trunk
    ctx.fillStyle = '#221530';
    ctx.fillRect(-8, -18, 15, 13);
    ctx.fillStyle = stalk;
    ctx.fillRect(-7, -17, 13, 11);
    // Glowing gill eyes
    ctx.fillStyle = windupPulse ? '#ffffff' : '#8ef7ed';
    ctx.fillRect(0, -13, 2, 2);
    ctx.fillRect(3, -13, 2, 2);

    // Near stalk leg
    ctx.fillStyle = stalk;
    ctx.fillRect(1 + Math.round(strideA * 2), -6, 4, 7);

    // Huge domed twilight toadstool cap
    ctx.fillStyle = '#26113b';
    ctx.fillRect(-10, -25, 20, 8);
    ctx.fillStyle = cap;
    ctx.fillRect(-9, -24, 18, 6);
    if (!flash) {
      ctx.fillStyle = spot;
      ctx.fillRect(-6, -23, 3, 2);
      ctx.fillRect(-1, -25, 4, 2);
      ctx.fillRect(5, -22, 3, 2);
    }

    // Swinging fungal club arm
    ctx.fillStyle = '#221530';
    ctx.fillRect(4, -15 + armLift, 7, 5);
    ctx.fillStyle = stalk;
    ctx.fillRect(5, -14 + armLift, 5, 3);
    ctx.fillStyle = cap;
    ctx.fillRect(7, -16 + armLift, 4, 3);
  } else if (m.kind === 'willow_colossus') {
    // Very large ancient weeping-willow & amethyst crystal titan with hanging fronds & root fists
    const bark = flash ? '#ffffff' : windupPulse ? '#708c89' : '#4a6163';
    const frond = flash ? '#fff6cc' : '#82cfc2';
    const crystal = flash ? '#ffffff' : '#d678ff';
    const armLift = isWindup ? -6 : Math.round(strideA * 2.2);

    // Far trunk leg
    ctx.fillStyle = '#202b2e';
    ctx.fillRect(-6 + Math.round(strideB * 2.4), -9, 5, 10);

    // Massive twisted willow torso + amethyst core
    ctx.fillStyle = '#172124';
    ctx.fillRect(-10, -24, 20, 16);
    ctx.fillStyle = bark;
    ctx.fillRect(-9, -23, 18, 14);
    ctx.fillStyle = crystal;
    ctx.fillRect(-2, -19, 4, 5);
    // Draped weeping-willow canopy & hanging vines
    ctx.fillStyle = frond;
    ctx.fillRect(-11, -26, 22, 4);
    ctx.fillRect(-9, -22, 2, 8);
    ctx.fillRect(7, -22, 2, 7);

    // Near trunk leg
    ctx.fillStyle = bark;
    ctx.fillRect(2 + Math.round(strideA * 2.4), -9, 5, 10);

    // Crowned willow visage & glowing lavender eyes
    ctx.fillStyle = '#172124';
    ctx.fillRect(-6, -32, 12, 8);
    ctx.fillStyle = bark;
    ctx.fillRect(-5, -31, 10, 6);
    ctx.fillStyle = frond;
    ctx.fillRect(-5, -33, 10, 3);
    ctx.fillStyle = windupPulse ? '#ffffff' : '#e89cff';
    ctx.fillRect(-1, -28, 2, 2);
    ctx.fillRect(2, -28, 2, 2);

    // Heavy wooden root-fist arm
    ctx.fillStyle = '#172124';
    ctx.fillRect(7, -20 + armLift, 7, 7);
    ctx.fillStyle = bark;
    ctx.fillRect(8, -19 + armLift, 5, 5);
    ctx.fillStyle = crystal;
    ctx.fillRect(9, -18 + armLift, 2, 2);
  } else if (m.kind === 'sylvan_leviathan') {
    // Very large majestic winged twilight leviathan with 5-segment starlight tail + iridescent wings
    const scale = flash ? '#ffffff' : windupPulse ? '#b58cff' : '#584e94';
    const belly = flash ? '#fff6cc' : '#8ef7ed';
    const wingCol = flash ? '#ffffff' : '#c77dff';
    const wingBeat = Math.round(Math.sin(m.animPhase * 2.6) * 3.0);

    // Coiled tail segments (back-to-front scalar loop)
    for (let seg = 4; seg >= 1; seg--) {
      const sxSeg = -16 + (4 - seg) * 4;
      const waveY = Math.round(Math.sin(m.animPhase * 1.8 - seg * 0.85) * 2.2);
      const segSize = seg === 4 ? 4 : seg >= 2 ? 6 : 8;
      const sySeg = -7 - Math.round((4 - seg) * 1.2) + waveY;
      ctx.fillStyle = '#1c1836';
      ctx.fillRect(sxSeg - 1, sySeg - 1, segSize + 2, segSize + 2);
      ctx.fillStyle = scale;
      ctx.fillRect(sxSeg, sySeg, segSize, segSize);
      if (!flash) {
        ctx.fillStyle = belly;
        ctx.fillRect(sxSeg + 1, sySeg + segSize - 2, Math.max(2, segSize - 2), 2);
      }
    }

    // Sweeping iridescent moth-dragon wing
    ctx.fillStyle = '#241842';
    ctx.fillRect(-9, -22 + wingBeat, 12, 9);
    ctx.fillStyle = wingCol;
    ctx.fillRect(-8, -21 + wingBeat, 10, 7);
    if (!flash) {
      ctx.fillStyle = belly;
      ctx.fillRect(-5, -19 + wingBeat, 4, 3);
    }

    // Elevated neck & horned leviathan head
    const headBob = Math.round(Math.sin(m.animPhase * 1.9) * 1.6);
    const jawOpen = isWindup ? 2 : 0;
    ctx.fillStyle = '#1c1836';
    ctx.fillRect(2, -23 + headBob, 11, 10 + jawOpen);
    ctx.fillStyle = scale;
    ctx.fillRect(3, -22 + headBob, 9, 7);
    ctx.fillStyle = belly;
    ctx.fillRect(4, -15 + headBob + jawOpen, 8, 2);
    // Starlight crest horns & glowing eye
    ctx.fillStyle = '#ffe58f';
    ctx.fillRect(2, -26 + headBob, 3, 3);
    ctx.fillRect(5, -25 + headBob, 2, 2);
    ctx.fillStyle = windupPulse ? '#ffffff' : '#9efffa';
    ctx.fillRect(8, -20 + headBob, 2, 2);
  } else if (m.kind === 'flash_sentinel') {
    const hover = Math.round(Math.sin(time * 3.1 + m.id) * 2);
    const armFloat = Math.round(Math.sin(time * 4.4 + m.id) * 2);
    const armReach = isWindup ? 4 : 0;
    const phase2 = (m.bossPhase ?? 1) === 2;
    const sprites = getSentinelBossSprites();
    if (sprites) {
      // Far floating gauntlet
      ctx.drawImage(flash ? sprites.gauntletFlash : sprites.gauntlet, -16 + armReach, -20 - armFloat + hover);
      // Monolithic torso
      ctx.drawImage(flash ? sprites.torsoFlash : sprites.torso, -11, -27 + hover);
      // Exposed Phase 1 / Phase 2 crystal core
      ctx.drawImage(phase2 ? sprites.coreP2 : sprites.coreP1, -4, -20 + hover);
      // Horned sentinel crown/head
      ctx.drawImage(flash ? sprites.headFlash : sprites.head, -8, -39 + Math.round(hover * 1.2));
      // Near floating gauntlet
      ctx.drawImage(flash ? sprites.gauntletFlash : sprites.gauntlet, 7 + armReach, -17 + armFloat + hover);
    } else {
      ctx.fillStyle = flash ? '#ffffff' : '#6c7b91';
      ctx.fillRect(-10, -26 + hover, 20, 20);
      ctx.fillStyle = phase2 ? '#ffd966' : '#7af5ff';
      ctx.fillRect(-4, -20 + hover, 8, 8);
    }
  } else {
    // stalker: directional shadow cloak & claw
    const hover = Math.sin(m.animPhase * 1.3) * 1.5;
    const sway = Math.round(Math.sin(m.animPhase * 2) * 1.2);
    ctx.translate(0, -Math.round(hover));
    // Trailing cloak hem
    ctx.fillStyle = '#1b1526';
    ctx.fillRect(-6 + sway, -5, 8, 5);
    ctx.fillRect(-5, -13, 10, 11);
    ctx.fillStyle = flash ? '#ffffff' : windupPulse ? '#c4455a' : '#3d2f5c';
    ctx.fillRect(-4, -12, 8, 9);
    // Hooded mask & glowing eyes
    ctx.fillStyle = '#1b1526';
    ctx.fillRect(0, -11, 5, 4);
    ctx.fillStyle = windupPulse ? '#ffe570' : '#ff5978';
    ctx.fillRect(1, -10, 2, 2);
    ctx.fillRect(4, -10, 1, 2);
    // Reaching shadow claw
    ctx.fillStyle = '#2b2042';
    ctx.fillRect(3, -6 - sway, 4, 2);
  }

  ctx.restore();

  if (bodyOnly) {
    ctx.restore();
    return;
  }

  const topOffset = getMonsterTopOffset(m);
  const isBoss = m.kind === 'flash_sentinel';
  const showHp = !dying && (isBoss || m.hp < m.maxHp);

  if (showHp) {
    const ratio = Math.max(0, m.hp / m.maxHp);
    const isLargeBar =
      isBoss ||
      m.kind === 'elder_golem' ||
      m.kind === 'hay_behemoth' ||
      m.kind === 'meadow_wyrm' ||
      m.kind === 'moss_colossus' ||
      m.kind === 'ancient_hydra' ||
      m.kind === 'willow_colossus' ||
      m.kind === 'sylvan_leviathan';
    const halfW = isBoss ? 14 : isLargeBar ? 11 : 7;
    const barW = isBoss ? 28 : isLargeBar ? 22 : 14;
    const fillW = isBoss ? 26 : isLargeBar ? 20 : 12;
    const barY = sy - hop - topOffset - 3;
    ctx.fillStyle = 'rgba(20, 14, 14, 0.85)';
    ctx.fillRect(sx - halfW, barY, barW, 3);
    ctx.fillStyle = isBoss
      ? (m.bossPhase ?? 1) === 2
        ? '#ffd15c'
        : '#66ebff'
      : '#ff6b78';
    ctx.fillRect(sx - halfW + 1, barY + 1, Math.max(1, Math.round(fillW * ratio)), 1);
  }

  if (isWindup) {
    const cueY = sy - hop - topOffset - (showHp ? 12 : 9);
    ctx.fillStyle = '#24160c';
    ctx.fillRect(sx - 2, cueY - 1, 4, 8);
    ctx.fillStyle = windupPulse ? '#ff5c4d' : '#ffd95e';
    ctx.fillRect(sx - 1, cueY, 2, 4);
    ctx.fillRect(sx - 1, cueY + 5, 2, 1);
  }

  if (!dying && (m.stunTimer ?? 0) > 0) {
    const stunY = sy - hop - topOffset - (showHp ? 9 : 6);
    for (let i = 0; i < 3; i++) {
      const ang = time * 6.5 + (i * Math.PI * 2) / 3;
      const starX = snap(sx + Math.cos(ang) * 6);
      const starY = snap(stunY + Math.sin(ang) * 2.2);
      ctx.fillStyle = '#24160c';
      ctx.fillRect(starX - 1, starY - 1, 3, 3);
      ctx.fillStyle = '#ffe55c';
      ctx.fillRect(starX, starY, 2, 2);
    }
  }

  if (!dying && ((m.poisonTimer ?? 0) > 0 || (m.burnTimer ?? 0) > 0 || (m.slowTimer ?? 0) > 0)) {
    const statusY = sy - hop - topOffset - (showHp ? 6 : 3);
    let ox = sx - 5;
    if ((m.burnTimer ?? 0) > 0) {
      ctx.fillStyle = '#ff6d2e';
      ctx.fillRect(ox, statusY, 2, 2);
      ox += 4;
    }
    if ((m.poisonTimer ?? 0) > 0) {
      ctx.fillStyle = '#5ee66b';
      ctx.fillRect(ox, statusY, 2, 2);
      ox += 4;
    }
    if ((m.slowTimer ?? 0) > 0) {
      ctx.fillStyle = '#6ec8ff';
      ctx.fillRect(ox, statusY, 2, 2);
    }
  }

  ctx.restore();
}

function drawWebPatch(
  ctx: CanvasRenderingContext2D,
  w: { x: number; y: number; life: number; radius: number },
  camX: number,
  camY: number,
): void {
  const sx = snap(w.x - camX);
  const sy = snap(w.y - camY);
  if (sx < -24 || sx > WORLD_WIDTH + 24 || sy < -24 || sy > WORLD_HEIGHT + 24) return;
  const alpha = Math.min(0.75, (w.life / 1.5) * 0.75);
  const r = w.radius;
  ctx.save();
  ctx.strokeStyle = `rgba(224, 245, 232, ${alpha.toFixed(3)})`;
  ctx.lineWidth = 1;
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 4;
    const dx = Math.round(Math.cos(a) * r);
    const dy = Math.round(Math.sin(a) * r * 0.68);
    ctx.beginPath();
    ctx.moveTo(sx - dx, sy - dy);
    ctx.lineTo(sx + dx, sy + dy);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.ellipse(sx, sy, Math.round(r * 0.55), Math.round(r * 0.36), 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(sx, sy, Math.round(r * 0.92), Math.round(r * 0.62), 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

export function drawSegmentedAnimal(
  ctx: CanvasRenderingContext2D,
  a: AnimalEntity,
  time: number,
  camX: number,
  camY: number,
  bodyOnly = false,
): void {
  const sx = snap(a.x - camX);
  const sy = snap(a.y - camY);
  if (sx < -28 || sx > WORLD_WIDTH + 28 || sy < -28 || sy > WORLD_HEIGHT + 28) return;

  const flash = a.hitFlash > 0;
  const dir = bodyOnly ? 1 : Math.cos(a.facingAngle) >= -0.05 ? 1 : -1;
  const speed = Math.hypot(a.vx, a.vy);
  const isMoving = speed > 4;
  const strideA = isMoving ? Math.sin(a.walkCycle) : 0;
  const strideB = isMoving ? Math.sin(a.walkCycle + Math.PI) : 0;
  const bodyBob = isMoving ? Math.abs(Math.sin(a.walkCycle)) * 1.1 : Math.sin(time * 2.4 + a.id) * 0.25;
  const hop = Math.round(a.hopZ);
  const graze = a.grazeAmount;
  const tailWag = Math.round(Math.sin(a.tailPhase) * 1.2);

  if (!bodyOnly) {
    // Ground shadow stays grounded even when hopping
    const shadowW = getAnimalShadowWidth(a.kind);
    ctx.fillStyle = 'rgba(16, 22, 16, 0.30)';
    ctx.fillRect(sx - Math.floor(shadowW / 2), sy + 1, shadowW, 3);
  }

  ctx.save();
  ctx.translate(sx, bodyOnly ? sy : snap(sy - hop - bodyBob));
  ctx.scale(dir, 1);

  if (a.kind === 'rabbit') {
    const coats = [
      { base: '#f0e6d2', dark: '#c9bba3', earIn: '#eb9aa8' },
      { base: '#c99362', dark: '#96663d', earIn: '#e68c9a' },
      { base: '#b8bec7', dark: '#838b96', earIn: '#e08e9e' },
      { base: '#8c6244', dark: '#5e3e29', earIn: '#d98494' },
    ];
    const pal = coats[a.variant % coats.length];
    const bodyCol = flash ? '#ffffff' : pal.base;
    const shadeCol = flash ? '#fff6cc' : pal.dark;

    // Fluffy cotton tail
    ctx.fillStyle = '#241812';
    ctx.fillRect(-7, -5 + tailWag, 3, 3);
    ctx.fillStyle = '#fffef7';
    ctx.fillRect(-6, -4 + tailWag, 2, 2);

    // Articulated hind thigh & foot
    ctx.fillStyle = '#241812';
    ctx.fillRect(-5, -6, 6, 6);
    ctx.fillStyle = shadeCol;
    ctx.fillRect(-4, -5, 4, 4);
    ctx.fillRect(-4 + Math.round(strideA * 1.6), -1, 4, 2);

    // Plump torso + chest
    ctx.fillStyle = '#241812';
    ctx.fillRect(-3, -7, 8, 7);
    ctx.fillStyle = bodyCol;
    ctx.fillRect(-2, -6, 6, 5);
    ctx.fillRect(2 + Math.round(strideB * 1.4), -1, 2, 2);

    // Bobbing/grazing head
    const hx = 3;
    const hy = Math.round(-8 + graze * 2.5);
    ctx.fillStyle = '#241812';
    ctx.fillRect(hx - 1, hy - 3, 6, 6);
    ctx.fillStyle = bodyCol;
    ctx.fillRect(hx, hy - 2, 5, 4);

    // Pair of long upright articulated ears
    const earTilt = Math.round(graze * 1 + (isMoving ? -strideA * 0.8 : 0));
    ctx.fillStyle = '#241812';
    ctx.fillRect(hx - 1 + earTilt, hy - 8, 3, 6);
    ctx.fillRect(hx + 2 + earTilt, hy - 7, 2, 5);
    ctx.fillStyle = bodyCol;
    ctx.fillRect(hx + earTilt, hy - 7, 2, 5);
    ctx.fillStyle = pal.earIn;
    ctx.fillRect(hx + 2 + earTilt, hy - 6, 1, 3);

    // Eye & twitching pink nose
    ctx.fillStyle = '#1a120d';
    ctx.fillRect(hx + 3, hy - 1, 1, 1);
    ctx.fillStyle = '#f2859a';
    ctx.fillRect(hx + 4, hy + 1, 1, 1);
  } else if (a.kind === 'chicken') {
    const coats = [
      { body: '#fffcf2', wing: '#e3d9c6' },
      { body: '#cf7d46', wing: '#9c5228' },
      { body: '#f0cc75', wing: '#cca049' },
      { body: '#525763', wing: '#373b45' },
    ];
    const pal = coats[a.variant % coats.length];
    const bodyCol = flash ? '#ffffff' : pal.body;
    const wingCol = flash ? '#fff4cc' : pal.wing;

    // Two slender orange legs alternating stride
    ctx.fillStyle = '#d98a2b';
    ctx.fillRect(-2 + Math.round(strideA * 1.5), -2, 1, 3);
    ctx.fillRect(1 + Math.round(strideB * 1.5), -2, 1, 3);
    ctx.fillRect(-2 + Math.round(strideA * 1.5), 0, 2, 1);
    ctx.fillRect(1 + Math.round(strideB * 1.5), 0, 2, 1);

    // Plump oval body + fanned tail
    ctx.fillStyle = '#261a12';
    ctx.fillRect(-6, -8, 10, 7);
    ctx.fillRect(-7, -10 + tailWag, 3, 4);
    ctx.fillStyle = bodyCol;
    ctx.fillRect(-5, -7, 8, 5);
    ctx.fillRect(-6, -9 + tailWag, 2, 3);

    // Layered wing segment
    ctx.fillStyle = wingCol;
    ctx.fillRect(-3, -6, 5, 3);

    // Pecking head & neck
    const hx = 2 + Math.round(graze * 2);
    const hy = -9 + Math.round(graze * 4.5);
    ctx.fillStyle = '#261a12';
    ctx.fillRect(hx - 1, hy - 3, 5, 5);
    ctx.fillStyle = bodyCol;
    ctx.fillRect(hx, hy - 2, 4, 4);

    // Red comb & wattle + yellow beak
    ctx.fillStyle = '#e03e4b';
    ctx.fillRect(hx, hy - 4, 3, 2);
    ctx.fillRect(hx + 2, hy + 2, 2, 2);
    ctx.fillStyle = '#f2ba35';
    ctx.fillRect(hx + 4, hy, 2, 2);
    ctx.fillStyle = '#1c130d';
    ctx.fillRect(hx + 2, hy - 1, 1, 1);
  } else if (a.kind === 'sheep') {
    const faceColors = ['#3b312a', '#d4bfa6', '#4a433e', '#bfa388'];
    const faceCol = flash ? '#ffffff' : faceColors[a.variant % faceColors.length];
    const woolCol = flash ? '#ffffff' : a.sheared ? '#e6d8be' : '#f7f3e6';
    const woolShade = flash ? '#fff6cc' : a.sheared ? '#c9b89c' : '#d9d1bd';

    // Back legs (darker)
    ctx.fillStyle = '#241b15';
    ctx.fillRect(-4 + Math.round(strideB * 1.8), -3, 2, 4);
    ctx.fillRect(3 + Math.round(strideA * 1.8), -3, 2, 4);
    // Front legs
    ctx.fillStyle = '#3d3129';
    ctx.fillRect(-3 + Math.round(strideA * 1.8), -3, 2, 4);
    ctx.fillRect(4 + Math.round(strideB * 1.8), -3, 2, 4);

    // Stubby wagging tail
    ctx.fillStyle = woolShade;
    ctx.fillRect(-8, -8 + tailWag, 3, 3);

    if (a.sheared) {
      // Trim sheared body
      ctx.fillStyle = '#261b14';
      ctx.fillRect(-6, -9, 12, 7);
      ctx.fillStyle = woolCol;
      ctx.fillRect(-5, -8, 10, 5);
      ctx.fillStyle = woolShade;
      ctx.fillRect(-4, -5, 8, 2);
    } else {
      // Fluffy multi-puff wool coat
      ctx.fillStyle = '#2b221b';
      ctx.fillRect(-7, -11, 14, 9);
      ctx.fillRect(-5, -13, 10, 11);
      ctx.fillStyle = woolShade;
      ctx.fillRect(-6, -10, 12, 7);
      ctx.fillStyle = woolCol;
      ctx.fillRect(-6, -11, 5, 5);
      ctx.fillRect(-2, -12, 6, 6);
      ctx.fillRect(2, -11, 5, 5);
    }

    // Articulated head & droopy ears (dips when grazing)
    const hx = 4;
    const hy = -9 + Math.round(graze * 3.5);
    ctx.fillStyle = '#241b15';
    ctx.fillRect(hx, hy - 3, 6, 6);
    ctx.fillStyle = faceCol;
    ctx.fillRect(hx + 1, hy - 2, 5, 4);
    // Ear
    ctx.fillStyle = faceCol;
    ctx.fillRect(hx - 1, hy - 1, 2, 2);
    // Wool topknot if not sheared
    if (!a.sheared) {
      ctx.fillStyle = woolCol;
      ctx.fillRect(hx + 1, hy - 4, 3, 2);
    }
    ctx.fillStyle = '#fffcf5';
    ctx.fillRect(hx + 4, hy - 1, 1, 1);
  } else if (a.kind === 'deer') {
    const isBuck = a.variant % 2 === 0;
    const spotted = a.variant === 1 || a.variant === 3;
    const coat = flash ? '#ffffff' : a.variant === 2 ? '#9c683e' : '#b87b48';
    const belly = flash ? '#fff6cc' : '#ebd9b9';

    // Far legs
    ctx.fillStyle = '#5c381f';
    ctx.fillRect(-5 + Math.round(strideB * 2.4), -5, 2, 6);
    ctx.fillRect(3 + Math.round(strideA * 2.4), -5, 2, 6);
    // Near legs
    ctx.fillStyle = '#804f2c';
    ctx.fillRect(-4 + Math.round(strideA * 2.4), -5, 2, 6);
    ctx.fillRect(4 + Math.round(strideB * 2.4), -5, 2, 6);

    // Alert white-tipped tail
    ctx.fillStyle = coat;
    ctx.fillRect(-8, -11 + tailWag, 3, 3);
    ctx.fillStyle = '#fffef7';
    ctx.fillRect(-8, -12 + tailWag, 2, 2);

    // Lean segmented torso + pale underside
    ctx.fillStyle = '#291a10';
    ctx.fillRect(-7, -12, 14, 8);
    ctx.fillStyle = coat;
    ctx.fillRect(-6, -11, 12, 6);
    ctx.fillStyle = belly;
    ctx.fillRect(-4, -7, 8, 2);
    if (spotted && !flash) {
      ctx.fillStyle = '#f2dfc2';
      ctx.fillRect(-4, -10, 2, 1);
      ctx.fillRect(0, -9, 2, 1);
      ctx.fillRect(2, -10, 1, 1);
    }

    // Long graceful neck + head
    const neckX = 4 + Math.round(graze * 2);
    const hy = -15 + Math.round(graze * 6.5);
    ctx.fillStyle = '#291a10';
    ctx.fillRect(3, hy + 1, 5, Math.max(3, -8 - hy));
    ctx.fillStyle = coat;
    ctx.fillRect(4, hy + 1, 3, Math.max(3, -8 - hy));
    ctx.fillStyle = belly;
    ctx.fillRect(6, hy + 2, 1, Math.max(2, -9 - hy));

    // Head + ears
    ctx.fillStyle = '#291a10';
    ctx.fillRect(neckX - 1, hy - 3, 7, 5);
    ctx.fillStyle = coat;
    ctx.fillRect(neckX, hy - 2, 6, 4);
    ctx.fillRect(neckX - 1, hy - 5, 2, 3);

    // Branching antlers on bucks!
    if (isBuck) {
      ctx.fillStyle = '#ebdfc7';
      ctx.fillRect(neckX + 1, hy - 7, 1, 4);
      ctx.fillRect(neckX + 2, hy - 8, 2, 2);
      ctx.fillRect(neckX, hy - 9, 2, 2);
      ctx.fillRect(neckX + 3, hy - 9, 2, 1);
    }
    ctx.fillStyle = '#1c130d';
    ctx.fillRect(neckX + 4, hy - 1, 1, 1);
    ctx.fillRect(neckX + 6, hy, 1, 1);
  } else if (a.kind === 'boar') {
    const isAngry = a.state === 'windup' || a.state === 'charge';
    const hide = flash ? '#ffffff' : isAngry ? '#6e362b' : '#573d30';
    const mane = flash ? '#fff6cc' : '#36231a';

    // Short stout legs
    ctx.fillStyle = '#261812';
    ctx.fillRect(-5 + Math.round(strideB * 2), -3, 2, 4);
    ctx.fillRect(3 + Math.round(strideA * 2), -3, 2, 4);
    ctx.fillStyle = '#472d22';
    ctx.fillRect(-4 + Math.round(strideA * 2), -3, 2, 4);
    ctx.fillRect(4 + Math.round(strideB * 2), -3, 2, 4);

    // Curly tail
    ctx.fillStyle = mane;
    ctx.fillRect(-9, -8 + tailWag, 3, 2);

    // Stocky bristled torso & shoulder hump
    ctx.fillStyle = '#1f130e';
    ctx.fillRect(-7, -11, 14, 9);
    ctx.fillStyle = hide;
    ctx.fillRect(-6, -10, 12, 7);
    ctx.fillStyle = mane;
    ctx.fillRect(-5, -11, 9, 3);

    // Heavy head lowered when grazing or charging
    const hy = -8 + Math.round((isAngry ? 1.5 : graze) * 2.5);
    ctx.fillStyle = '#1f130e';
    ctx.fillRect(3, hy - 3, 7, 7);
    ctx.fillStyle = hide;
    ctx.fillRect(4, hy - 2, 6, 5);
    // Ear
    ctx.fillStyle = mane;
    ctx.fillRect(4, hy - 4, 2, 2);
    // Snout & curved ivory tusks
    ctx.fillStyle = '#b57b6b';
    ctx.fillRect(9, hy, 2, 3);
    ctx.fillStyle = '#fff7e0';
    ctx.fillRect(8, hy + 1, 2, 2);
    ctx.fillRect(9, hy - 1, 1, 2);
    // Eye (amber-red glare when provoked!)
    ctx.fillStyle = isAngry ? '#ff4d4d' : '#1a120d';
    ctx.fillRect(7, hy - 1, 1, 1);

    if (a.state === 'windup') {
      ctx.fillStyle = '#ff6b57';
      ctx.fillRect(0, -17, 2, 4);
      ctx.fillRect(0, -12, 2, 1);
    }
  } else if (a.kind === 'fox') {
    const coat = flash ? '#ffffff' : a.variant === 2 ? '#e38036' : '#d66529';
    const cream = flash ? '#fff6cc' : '#faf2e1';

    // Bushy articulated tail with white tip
    ctx.fillStyle = '#29170f';
    ctx.fillRect(-10, -7 + tailWag, 6, 5);
    ctx.fillStyle = coat;
    ctx.fillRect(-9, -6 + tailWag, 5, 3);
    ctx.fillStyle = '#fffef7';
    ctx.fillRect(-10, -6 + tailWag, 2, 3);

    // Black-stocking legs
    ctx.fillStyle = '#291c18';
    ctx.fillRect(-4 + Math.round(strideB * 2.2), -3, 2, 4);
    ctx.fillRect(3 + Math.round(strideA * 2.2), -3, 2, 4);
    ctx.fillStyle = '#3b2923';
    ctx.fillRect(-3 + Math.round(strideA * 2.2), -3, 2, 4);
    ctx.fillRect(4 + Math.round(strideB * 2.2), -3, 2, 4);

    // Lithe torso + cream chest ruff
    ctx.fillStyle = '#29170f';
    ctx.fillRect(-5, -8, 10, 6);
    ctx.fillStyle = coat;
    ctx.fillRect(-4, -7, 8, 5);
    ctx.fillStyle = cream;
    ctx.fillRect(2, -6, 3, 4);

    // Pointed head & black-tipped ears
    const hy = -9 + Math.round(graze * 2.5);
    ctx.fillStyle = '#29170f';
    ctx.fillRect(2, hy - 3, 7, 5);
    ctx.fillStyle = coat;
    ctx.fillRect(3, hy - 2, 5, 4);
    ctx.fillStyle = cream;
    ctx.fillRect(5, hy + 1, 3, 1);
    ctx.fillStyle = coat;
    ctx.fillRect(3, hy - 5, 2, 3);
    ctx.fillStyle = '#241812';
    ctx.fillRect(3, hy - 5, 2, 1);
    ctx.fillRect(8, hy, 1, 1);
    ctx.fillRect(6, hy - 1, 1, 1);

    if (a.state === 'guide') {
      const pulse = Math.round(Math.sin(time * 7) * 1);
      ctx.fillStyle = '#ffd95e';
      ctx.fillRect(4, hy - 9 + pulse, 2, 2);
      ctx.fillStyle = '#fff9ba';
      ctx.fillRect(3, hy - 8 + pulse, 4, 1);
    }
  } else if (a.kind === 'frog') {
    // Articulated Frog (extends hind legs mid-leap!)
    const green = flash ? '#ffffff' : a.variant === 2 ? '#61a345' : '#459c4d';
    const light = flash ? '#fff6cc' : '#8be06e';
    const jumping = a.hopZ > 0.8;

    ctx.fillStyle = '#1b361d';
    ctx.fillRect(-4, -5, 8, 5);
    if (jumping) {
      ctx.fillStyle = green;
      ctx.fillRect(-6, -1, 3, 3);
    } else {
      ctx.fillStyle = '#337a3b';
      ctx.fillRect(-5, -3, 3, 3);
    }
    ctx.fillStyle = green;
    ctx.fillRect(-3, -4, 6, 4);
    ctx.fillStyle = light;
    ctx.fillRect(-2, -4, 4, 2);
    // Bulging eyes on top
    ctx.fillStyle = '#1b361d';
    ctx.fillRect(0, -7, 2, 3);
    ctx.fillRect(2, -7, 2, 3);
    ctx.fillStyle = '#ffe566';
    ctx.fillRect(1, -6, 1, 1);
    ctx.fillRect(3, -6, 1, 1);
  } else if (a.kind === 'cow') {
    const coats = [
      { base: '#f7f4eb', patch: '#2b2420', shade: '#dcd6c8' }, // Holstein spotted
      { base: '#9e6238', patch: '#6b3e1f', shade: '#7d4b28' }, // Jersey brown
      { base: '#e8d7bc', patch: '#b58450', shade: '#cbb696' }, // Caramel cream
      { base: '#332924', patch: '#f4efe4', shade: '#241c18' }, // Belted cow
    ];
    const pal = coats[a.variant % coats.length];
    const baseCol = flash ? '#ffffff' : pal.base;
    const patchCol = flash ? '#fff6cc' : pal.patch;

    // Swinging tufted tail
    ctx.fillStyle = '#241812';
    ctx.fillRect(-9, -11 + tailWag, 2, 5);
    ctx.fillStyle = patchCol;
    ctx.fillRect(-9, -7 + tailWag, 2, 2);

    // 4 sturdy legs with dark hooves
    ctx.fillStyle = '#30241e';
    ctx.fillRect(-6 + Math.round(strideB * 2), -4, 2, 5);
    ctx.fillRect(3 + Math.round(strideA * 2), -4, 2, 5);
    ctx.fillStyle = baseCol;
    ctx.fillRect(-5 + Math.round(strideA * 2), -4, 2, 4);
    ctx.fillRect(4 + Math.round(strideB * 2), -4, 2, 4);
    ctx.fillStyle = '#261b15';
    ctx.fillRect(-5 + Math.round(strideA * 2), 0, 2, 1);
    ctx.fillRect(4 + Math.round(strideB * 2), 0, 2, 1);

    // Pink udder detail
    ctx.fillStyle = '#eb9aa8';
    ctx.fillRect(-3, -4, 4, 2);

    // Broad cow torso + patches
    ctx.fillStyle = '#241812';
    ctx.fillRect(-8, -13, 16, 10);
    ctx.fillStyle = baseCol;
    ctx.fillRect(-7, -12, 14, 8);
    if (!flash) {
      ctx.fillStyle = patchCol;
      if (a.variant % 4 === 3) {
        ctx.fillRect(-2, -12, 5, 8);
      } else {
        ctx.fillRect(-6, -11, 4, 4);
        ctx.fillRect(0, -10, 4, 3);
        ctx.fillRect(-3, -7, 3, 2);
      }
    }

    // Grazing head, pale muzzle & curved cream horns
    const hy = -11 + Math.round(graze * 4);
    ctx.fillStyle = '#241812';
    ctx.fillRect(5, hy - 4, 7, 7);
    ctx.fillStyle = baseCol;
    ctx.fillRect(6, hy - 3, 5, 5);
    if (!flash && a.variant % 4 === 0) {
      ctx.fillStyle = patchCol;
      ctx.fillRect(6, hy - 3, 3, 2);
    }
    // Horns & floppy ear
    ctx.fillStyle = '#f2e4c4';
    ctx.fillRect(6, hy - 5, 2, 2);
    ctx.fillRect(9, hy - 5, 1, 2);
    ctx.fillStyle = patchCol;
    ctx.fillRect(4, hy - 2, 2, 2);
    // Broad pink muzzle & eye
    ctx.fillStyle = '#f0b6be';
    ctx.fillRect(9, hy, 3, 3);
    ctx.fillStyle = '#1c130d';
    ctx.fillRect(9, hy - 2, 1, 1);
    ctx.fillRect(11, hy + 1, 1, 1);
  } else if (a.kind === 'badger') {
    const isAngry = a.state === 'windup' || a.state === 'charge';
    const backCol = flash ? '#ffffff' : a.variant === 2 ? '#788573' : '#858a91';
    const darkCol = flash ? '#fff6cc' : '#232429';
    const stripeCol = flash ? '#ffffff' : '#f2efe6';

    // Short clawed paws
    ctx.fillStyle = '#1c1c21';
    ctx.fillRect(-5 + Math.round(strideB * 1.8), -2, 2, 3);
    ctx.fillRect(3 + Math.round(strideA * 1.8), -2, 2, 3);
    ctx.fillStyle = '#2b2d33';
    ctx.fillRect(-4 + Math.round(strideA * 1.8), -2, 2, 3);
    ctx.fillRect(4 + Math.round(strideB * 1.8), -2, 2, 3);

    // Stubby tail
    ctx.fillStyle = backCol;
    ctx.fillRect(-8, -5 + tailWag, 3, 2);

    // Low broad bristled body (dark belly, silver-grey back)
    ctx.fillStyle = '#18181c';
    ctx.fillRect(-7, -8, 13, 7);
    ctx.fillStyle = darkCol;
    ctx.fillRect(-6, -4, 11, 2);
    ctx.fillStyle = backCol;
    ctx.fillRect(-6, -7, 11, 4);

    // Iconic black-and-white striped badger head
    const hy = -6 + Math.round((isAngry ? 1.2 : graze) * 2);
    ctx.fillStyle = '#18181c';
    ctx.fillRect(4, hy - 3, 6, 5);
    ctx.fillStyle = stripeCol;
    ctx.fillRect(5, hy - 2, 5, 4);
    ctx.fillStyle = darkCol;
    ctx.fillRect(5, hy - 1, 4, 2); // dark eye stripe
    ctx.fillStyle = stripeCol;
    ctx.fillRect(5, hy - 2, 3, 1); // crisp white brow stripe
    ctx.fillRect(9, hy, 1, 1);
    ctx.fillStyle = isAngry ? '#ff4d4d' : '#f2d98a';
    ctx.fillRect(7, hy - 1, 1, 1);

    if (a.state === 'windup') {
      ctx.fillStyle = '#ff6b57';
      ctx.fillRect(1, -14, 2, 4);
      ctx.fillRect(1, -9, 2, 1);
    }
  } else if (a.kind === 'owl') {
    const coats = [
      { plum: '#8c694a', chest: '#e6d7bd', dark: '#543c28' }, // Barnwood brown
      { plum: '#9aa4b2', chest: '#eff2f7', dark: '#5a6473' }, // Snowy-grey owl
      { plum: '#735b7a', chest: '#dfd0eb', dark: '#46354d' }, // Twilight plum
      { plum: '#b8834d', chest: '#f5e6c8', dark: '#754e27' }, // Tawny russet
    ];
    const pal = coats[a.variant % coats.length];
    const plumCol = flash ? '#ffffff' : pal.plum;
    const chestCol = flash ? '#fff6cc' : pal.chest;
    const flying = a.hopZ > 0.8 || speed > 24;
    const wingFlap = flying ? Math.round(Math.sin(time * 24 + a.id) * 2) : 0;

    // Perched talons
    ctx.fillStyle = '#d99a32';
    ctx.fillRect(-2 + Math.round(strideA), -2, 1, 3);
    ctx.fillRect(1 + Math.round(strideB), -2, 1, 3);

    // Tail feathers
    ctx.fillStyle = pal.dark;
    ctx.fillRect(-5, -5 + tailWag, 3, 4);

    // Plump oval feathered body & speckled breast
    ctx.fillStyle = '#241913';
    ctx.fillRect(-4, -10, 8, 9);
    ctx.fillStyle = plumCol;
    ctx.fillRect(-3, -9, 6, 7);
    ctx.fillStyle = chestCol;
    ctx.fillRect(-1, -8, 4, 5);
    if (!flash) {
      ctx.fillStyle = pal.dark;
      ctx.fillRect(0, -6, 1, 1);
      ctx.fillRect(1, -4, 1, 1);
    }

    // Wings (spread & flapping when hopping/fleeing!)
    ctx.fillStyle = pal.dark;
    if (flying) {
      ctx.fillRect(-6, -10 + wingFlap, 4, 3);
      ctx.fillRect(3, -10 - wingFlap, 4, 3);
    } else {
      ctx.fillRect(-4, -8, 3, 5);
    }

    // Round owl head, ear tufts, big golden eyes & tiny hooked beak
    const hy = -11 + Math.round(graze * 1.5);
    ctx.fillStyle = '#241913';
    ctx.fillRect(-2, hy - 3, 7, 5);
    ctx.fillStyle = plumCol;
    ctx.fillRect(-1, hy - 2, 6, 4);
    // Feathered ear tufts
    ctx.fillStyle = pal.dark;
    ctx.fillRect(-1, hy - 4, 2, 2);
    ctx.fillRect(3, hy - 4, 2, 2);
    // Facial disc + golden eyes
    ctx.fillStyle = chestCol;
    ctx.fillRect(0, hy - 1, 5, 3);
    ctx.fillStyle = '#ffd54a';
    ctx.fillRect(0, hy - 1, 2, 2);
    ctx.fillRect(3, hy - 1, 2, 2);
    ctx.fillStyle = '#1a120d';
    ctx.fillRect(1, hy - 1, 1, 1);
    ctx.fillRect(4, hy - 1, 1, 1);
    ctx.fillStyle = '#f2a82e';
    ctx.fillRect(2, hy + 1, 2, 1);
  } else if (a.kind === 'gazelle') {
    const coat = flash ? '#ffffff' : a.variant === 2 ? '#e0a963' : '#d4964c';
    const belly = flash ? '#fff6cc' : '#faf0da';
    const stripe = flash ? '#fff6cc' : '#4a311e';

    // Slender long legs
    ctx.fillStyle = '#754d26';
    ctx.fillRect(-5 + Math.round(strideB * 2.6), -6, 1, 7);
    ctx.fillRect(3 + Math.round(strideA * 2.6), -6, 1, 7);
    ctx.fillStyle = coat;
    ctx.fillRect(-4 + Math.round(strideA * 2.6), -6, 2, 7);
    ctx.fillRect(4 + Math.round(strideB * 2.6), -6, 2, 7);

    // Flicking dark-tipped tail
    ctx.fillStyle = coat;
    ctx.fillRect(-8, -12 + tailWag, 2, 2);
    ctx.fillStyle = stripe;
    ctx.fillRect(-8, -10 + tailWag, 1, 2);

    // Sleek torso with racing dark flank stripe
    ctx.fillStyle = '#291a10';
    ctx.fillRect(-7, -13, 13, 7);
    ctx.fillStyle = coat;
    ctx.fillRect(-6, -12, 11, 5);
    ctx.fillStyle = belly;
    ctx.fillRect(-4, -8, 8, 2);
    ctx.fillStyle = stripe;
    ctx.fillRect(-5, -9, 9, 1);

    // Tall graceful neck & head with curved lyre horns
    const neckX = 4 + Math.round(graze * 2);
    const hy = -16 + Math.round(graze * 6.5);
    ctx.fillStyle = '#291a10';
    ctx.fillRect(3, hy + 1, 4, Math.max(3, -9 - hy));
    ctx.fillStyle = coat;
    ctx.fillRect(4, hy + 1, 2, Math.max(3, -9 - hy));

    ctx.fillStyle = '#291a10';
    ctx.fillRect(neckX - 1, hy - 3, 7, 5);
    ctx.fillStyle = coat;
    ctx.fillRect(neckX, hy - 2, 6, 4);
    ctx.fillStyle = belly;
    ctx.fillRect(neckX + 2, hy, 4, 1);
    // Swept-back ringed horns
    ctx.fillStyle = '#3d2a1d';
    ctx.fillRect(neckX, hy - 7, 1, 4);
    ctx.fillRect(neckX - 1, hy - 8, 2, 2);
    ctx.fillRect(neckX + 2, hy - 6, 1, 3);
    ctx.fillStyle = '#1c130d';
    ctx.fillRect(neckX + 4, hy - 1, 1, 1);
  } else if (a.kind === 'raccoon') {
    const fur = flash ? '#ffffff' : a.variant === 2 ? '#8f8378' : '#787d87';
    const dark = flash ? '#fff6cc' : '#282a30';
    const pale = flash ? '#ffffff' : '#edeae2';

    // Fluffy ringed tail!
    ctx.fillStyle = '#1d1e24';
    ctx.fillRect(-11, -7 + tailWag, 7, 4);
    ctx.fillStyle = fur;
    ctx.fillRect(-10, -6 + tailWag, 5, 2);
    if (!flash) {
      ctx.fillStyle = dark;
      ctx.fillRect(-9, -6 + tailWag, 1, 2);
      ctx.fillRect(-7, -6 + tailWag, 1, 2);
      ctx.fillRect(-11, -6 + tailWag, 1, 2);
    }

    // Nimble dark paws
    ctx.fillStyle = '#1d1e24';
    ctx.fillRect(-4 + Math.round(strideB * 2), -3, 2, 4);
    ctx.fillRect(3 + Math.round(strideA * 2), -3, 2, 4);
    ctx.fillStyle = '#33363d';
    ctx.fillRect(-3 + Math.round(strideA * 2), -3, 2, 4);
    ctx.fillRect(4 + Math.round(strideB * 2), -3, 2, 4);

    // Round raccoon torso
    ctx.fillStyle = '#1d1e24';
    ctx.fillRect(-5, -8, 10, 6);
    ctx.fillStyle = fur;
    ctx.fillRect(-4, -7, 8, 5);
    ctx.fillStyle = pale;
    ctx.fillRect(1, -6, 3, 3);

    // Bandit-masked head & rounded ears
    const hy = -9 + Math.round(graze * 2.5);
    ctx.fillStyle = '#1d1e24';
    ctx.fillRect(2, hy - 3, 7, 5);
    ctx.fillStyle = fur;
    ctx.fillRect(3, hy - 2, 5, 4);
    // White brow + muzzle, dark bandit mask
    ctx.fillStyle = pale;
    ctx.fillRect(3, hy - 2, 4, 1);
    ctx.fillRect(6, hy, 3, 2);
    ctx.fillStyle = dark;
    ctx.fillRect(4, hy - 1, 3, 2);
    ctx.fillStyle = pale;
    ctx.fillRect(2, hy - 4, 2, 2); // rounded ear rim
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(6, hy - 1, 1, 1);
    ctx.fillStyle = '#17171a';
    ctx.fillRect(8, hy + 1, 1, 1);
  } else if (a.kind === 'polar_bear') {
    const isAngry = a.state === 'windup' || a.state === 'charge';
    const fur = flash ? '#ffffff' : a.variant === 2 ? '#e9f2f7' : '#f4f7fa';
    const shade = flash ? '#fff6cc' : '#cbdce6';

    // Thick heavy paws
    ctx.fillStyle = '#7b8c99';
    ctx.fillRect(-7 + Math.round(strideB * 2), -4, 3, 5);
    ctx.fillRect(3 + Math.round(strideA * 2), -4, 3, 5);
    ctx.fillStyle = fur;
    ctx.fillRect(-6 + Math.round(strideA * 2), -4, 3, 5);
    ctx.fillRect(4 + Math.round(strideB * 2), -4, 3, 5);

    // Short stubby tail
    ctx.fillStyle = shade;
    ctx.fillRect(-10, -10 + tailWag, 2, 3);

    // Massive bear torso + shoulder hump
    ctx.fillStyle = '#25313d';
    ctx.fillRect(-9, -14, 17, 11);
    ctx.fillStyle = fur;
    ctx.fillRect(-8, -13, 15, 9);
    ctx.fillStyle = shade;
    ctx.fillRect(-7, -7, 13, 3);

    // Heavy bear head, round ears & black snout
    const hy = -12 + Math.round((isAngry ? 1.5 : graze) * 3);
    ctx.fillStyle = '#25313d';
    ctx.fillRect(4, hy - 4, 8, 7);
    ctx.fillStyle = fur;
    ctx.fillRect(5, hy - 3, 7, 5);
    ctx.fillStyle = shade;
    ctx.fillRect(4, hy - 5, 2, 2);
    ctx.fillRect(7, hy - 5, 2, 2);
    // Snout & black nose
    ctx.fillStyle = fur;
    ctx.fillRect(10, hy - 1, 2, 3);
    ctx.fillStyle = '#1b232b';
    ctx.fillRect(11, hy, 2, 2);
    ctx.fillStyle = isAngry ? '#ff4d4d' : '#1b232b';
    ctx.fillRect(9, hy - 2, 1, 1);

    if (a.state === 'windup') {
      ctx.fillStyle = '#ff6b57';
      ctx.fillRect(1, -20, 2, 4);
      ctx.fillRect(1, -15, 2, 1);
    }
  } else if (a.kind === 'turtle') {
    const shells = [
      { shell: '#4d7343', rim: '#789e54', skin: '#67995b' }, // Mossy pond turtle
      { shell: '#6b573b', rim: '#9e8253', skin: '#7ca366' }, // Amber ridgeback
      { shell: '#3d635d', rim: '#5ea194', skin: '#6eb099' }, // Fen jade turtle
      { shell: '#5e6642', rim: '#8c965f', skin: '#748f56' }, // Bog olive
    ];
    const pal = shells[a.variant % shells.length];
    const shellCol = flash ? '#ffffff' : pal.shell;
    const rimCol = flash ? '#fff6cc' : pal.rim;
    const skinCol = flash ? '#ffffff' : pal.skin;
    const tucked = a.state === 'flee';

    // Stubby legs & little tail
    ctx.fillStyle = '#20301e';
    ctx.fillRect(-5 + Math.round(strideB * 1.2), -2, 2, 3);
    ctx.fillRect(3 + Math.round(strideA * 1.2), -2, 2, 3);
    ctx.fillStyle = skinCol;
    ctx.fillRect(-4 + Math.round(strideA * 1.2), -2, 2, 3);
    ctx.fillRect(4 + Math.round(strideB * 1.2), -2, 2, 3);
    ctx.fillRect(-7, -3 + tailWag, 2, 1);

    // Extending / tucking turtle head
    const hx = tucked ? 3 : 5;
    const hy = -4 + Math.round(graze * 1.5);
    ctx.fillStyle = '#20301e';
    ctx.fillRect(hx - 1, hy - 2, 5, 4);
    ctx.fillStyle = skinCol;
    ctx.fillRect(hx, hy - 1, 4, 3);
    ctx.fillStyle = '#182417';
    ctx.fillRect(hx + 2, hy - 1, 1, 1);

    // Domed scute-patterned shell
    ctx.fillStyle = '#1f2b1c';
    ctx.fillRect(-6, -8, 11, 7);
    ctx.fillRect(-4, -9, 7, 7);
    ctx.fillStyle = shellCol;
    ctx.fillRect(-5, -7, 9, 5);
    ctx.fillRect(-3, -8, 5, 5);
    ctx.fillStyle = rimCol;
    ctx.fillRect(-5, -3, 9, 1);
    if (!flash) {
      ctx.fillRect(-2, -7, 2, 2);
      ctx.fillRect(1, -6, 2, 2);
    }
  } else {
    // Armadillo: segmented terracotta/ochre armor plates, long ears & pointed snout
    const armor = flash ? '#ffffff' : a.variant === 2 ? '#9c6c56' : '#b88363';
    const band = flash ? '#fff6cc' : '#734a38';
    const skin = flash ? '#ffffff' : '#d9ad8f';

    // Scaly tapered tail
    ctx.fillStyle = '#291a12';
    ctx.fillRect(-10, -4 + tailWag, 5, 2);
    ctx.fillStyle = band;
    ctx.fillRect(-9, -4 + tailWag, 4, 1);

    // Quick clawed feet
    ctx.fillStyle = '#291a12';
    ctx.fillRect(-4 + Math.round(strideB * 1.9), -2, 2, 3);
    ctx.fillRect(2 + Math.round(strideA * 1.9), -2, 2, 3);
    ctx.fillStyle = skin;
    ctx.fillRect(-3 + Math.round(strideA * 1.9), -2, 2, 3);
    ctx.fillRect(3 + Math.round(strideB * 1.9), -2, 2, 3);

    // Segmented armored carapace
    ctx.fillStyle = '#291a12';
    ctx.fillRect(-6, -8, 11, 7);
    ctx.fillRect(-4, -9, 7, 7);
    ctx.fillStyle = armor;
    ctx.fillRect(-5, -7, 9, 5);
    ctx.fillRect(-3, -8, 5, 5);
    if (!flash) {
      ctx.fillStyle = band;
      ctx.fillRect(-2, -8, 1, 5);
      ctx.fillRect(0, -8, 1, 5);
      ctx.fillRect(2, -7, 1, 4);
    }

    // Pointed snout & alert oval ears
    const hy = -5 + Math.round(graze * 2);
    ctx.fillStyle = '#291a12';
    ctx.fillRect(4, hy - 2, 6, 4);
    ctx.fillStyle = armor;
    ctx.fillRect(4, hy - 1, 3, 3);
    ctx.fillStyle = skin;
    ctx.fillRect(7, hy, 3, 2);
    ctx.fillRect(4, hy - 5, 2, 3);
    ctx.fillStyle = '#1c120d';
    ctx.fillRect(6, hy, 1, 1);
  }

  ctx.restore();

  if (bodyOnly) return;

  if (a.hp < a.maxHp) {
    const ratio = Math.max(0, a.hp / a.maxHp);
    const barY = a.kind === 'cow' || a.kind === 'polar_bear' || a.kind === 'deer' || a.kind === 'gazelle' ? sy - 19 - hop : sy - 16 - hop;
    ctx.fillStyle = 'rgba(20, 14, 14, 0.85)';
    ctx.fillRect(sx - 6, barY, 12, 3);
    ctx.fillStyle = '#ffd15c';
    ctx.fillRect(sx - 5, barY + 1, Math.max(1, Math.round(10 * ratio)), 1);
  }
  if (a.tameHearts && a.tameHearts > 0) {
    const total = PET_SPECS[a.kind].tameSteps;
    const pipY = sy - 20 - hop;
    const startX = sx - Math.floor((total * 5 - 1) / 2);
    for (let i = 0; i < total; i++) {
      ctx.fillStyle = i < a.tameHearts ? '#ff7ab3' : 'rgba(28, 18, 24, 0.72)';
      ctx.fillRect(startX + i * 5, pipY, 4, 3);
    }
  }
}

const petRenderScratch: AnimalEntity = {
  id: 0,
  kind: 'fox',
  x: 0,
  y: 0,
  vx: 0,
  vy: 0,
  facingAngle: 0,
  hp: 100,
  maxHp: 100,
  state: 'idle',
  stateTimer: 0,
  variant: 0,
  walkCycle: 0,
  hopZ: 0,
  hopVz: 0,
  grazeAmount: 0,
  tailPhase: 0,
  hitFlash: 0,
  invulnTimer: 0,
  sheared: false,
  shearedDay: 0,
  eggTimer: 0,
  provoked: false,
  active: true,
};

export function drawPetEntity(
  ctx: CanvasRenderingContext2D,
  pet: PetEntity,
  time: number,
  camX: number,
  camY: number,
): void {
  const sx = snap(pet.x - camX);
  const sy = snap(pet.y - camY);
  if (sx < -28 || sx > WORLD_WIDTH + 28 || sy < -28 || sy > WORLD_HEIGHT + 28) return;

  petRenderScratch.kind = pet.kind;
  petRenderScratch.x = pet.x;
  petRenderScratch.y = pet.y;
  petRenderScratch.vx = pet.vx;
  petRenderScratch.vy = pet.vy;
  petRenderScratch.facingAngle = pet.facingAngle;
  petRenderScratch.hp = pet.maxHp;
  petRenderScratch.maxHp = pet.maxHp;
  petRenderScratch.state = pet.knockedOutTimer > 0 ? 'flee' : 'idle';
  petRenderScratch.variant = pet.variant;
  petRenderScratch.walkCycle = pet.walkCycle;
  petRenderScratch.hopZ = pet.hopZ;
  petRenderScratch.hopVz = pet.hopVz;
  petRenderScratch.grazeAmount = 0;
  petRenderScratch.tailPhase = pet.tailPhase;
  petRenderScratch.hitFlash = pet.hitFlash;
  petRenderScratch.sheared = pet.sheared;

  drawSegmentedAnimal(ctx, petRenderScratch, time, camX, camY);

  const dir = Math.cos(pet.facingAngle) >= -0.05 ? 1 : -1;
  const speed = Math.hypot(pet.vx, pet.vy);
  const isMoving = speed > 4;
  const bodyBob = isMoving ? Math.abs(Math.sin(pet.walkCycle)) * 1.1 : Math.sin(time * 2.4) * 0.25;
  const hop = Math.round(pet.hopZ);

  ctx.save();
  ctx.translate(sx, snap(sy - hop - bodyBob));
  ctx.scale(dir, 1);

  // Colored companion collar/bandana
  const isTall = pet.kind === 'cow' || pet.kind === 'polar_bear' || pet.kind === 'deer' || pet.kind === 'gazelle';
  const collarX = isTall ? 4 : pet.kind === 'owl' ? -2 : 2;
  const collarY = isTall ? -8 : pet.kind === 'owl' ? -5 : -6;
  ctx.fillStyle = '#1f1612';
  ctx.fillRect(collarX - 1, collarY - 1, 5, 3);
  ctx.fillStyle = pet.collarColor;
  ctx.fillRect(collarX, collarY, 3, 2);

  // Leather saddlebags for pack/support bag pets
  if (pet.bagSlots.length > 0) {
    const bagX = isTall ? -5 : -4;
    const bagY = isTall ? -9 : -7;
    ctx.fillStyle = '#291a12';
    ctx.fillRect(bagX - 1, bagY - 1, 6, 5);
    ctx.fillStyle = '#9c6236';
    ctx.fillRect(bagX, bagY, 4, 3);
    ctx.fillStyle = '#e0b35e';
    ctx.fillRect(bagX + 1, bagY + 1, 2, 1);
  }

  // Owl lantern charm glow pip
  if (pet.kind === 'owl') {
    ctx.fillStyle = '#ffe585';
    ctx.fillRect(1, -5, 2, 2);
  }

  ctx.restore();

  if (pet.knockedOutTimer > 0) {
    const orbit = time * 4.5;
    const barY = (isTall ? sy - 19 : sy - 16) - hop;
    ctx.fillStyle = '#ffe570';
    ctx.fillRect(snap(sx + Math.cos(orbit) * 5) - 1, barY, 2, 2);
    ctx.fillRect(snap(sx + Math.cos(orbit + Math.PI) * 5) - 1, barY - 1, 2, 2);
  } else if (pet.hp < pet.maxHp) {
    const ratio = Math.max(0, pet.hp / pet.maxHp);
    const barY = (isTall ? sy - 19 : sy - 16) - hop;
    ctx.fillStyle = 'rgba(20, 14, 14, 0.85)';
    ctx.fillRect(sx - 6, barY, 12, 3);
    ctx.fillStyle = '#73e88c';
    ctx.fillRect(sx - 5, barY + 1, Math.max(1, Math.round(10 * ratio)), 1);
  }
}

export function drawMicroCritter(
  ctx: CanvasRenderingContext2D,
  c: MicroCritter,
  time: number,
  camX: number,
  camY: number,
): void {
  const sx = snap(c.x - camX);
  const sy = snap(c.y - c.z - camY);
  if (sx < -12 || sx > WORLD_WIDTH + 12 || sy < -12 || sy > WORLD_HEIGHT + 12) return;

  if (c.kind === 'fish') {
    const wiggle = Math.round(Math.sin(c.phase * 2) * 1);
    const dir = c.vx >= 0 ? 1 : -1;
    ctx.fillStyle = 'rgba(208, 245, 255, 0.35)';
    if (Math.sin(time * 2 + c.id) > 0.65) {
      ctx.fillRect(sx - 3, sy - 2, 6, 1);
      ctx.fillRect(sx - 3, sy + 2, 6, 1);
    }
    ctx.fillStyle = c.color;
    ctx.fillRect(sx - 2, sy - 1, 4, 2);
    ctx.fillRect(sx - dir * 3, sy - 1 + wiggle, 2, 2);
    return;
  }

  if (c.kind === 'firefly') {
    const pulse = 0.45 + 0.55 * Math.abs(Math.sin(c.phase));
    const oldAlpha = ctx.globalAlpha;
    ctx.globalAlpha = pulse * 0.45;
    ctx.fillStyle = '#e8ff78';
    ctx.fillRect(sx - 2, sy - 2, 5, 5);
    ctx.globalAlpha = Math.min(1, pulse + 0.25);
    ctx.fillStyle = '#fffcd4';
    ctx.fillRect(sx, sy, 2, 2);
    ctx.globalAlpha = oldAlpha;
    return;
  }

  if (c.kind === 'bee') {
    const wing = Math.sin(c.phase * 2.5) > 0 ? 1 : 0;
    ctx.fillStyle = '#241812';
    ctx.fillRect(sx - 1, sy, 3, 2);
    ctx.fillStyle = '#ffd43b';
    ctx.fillRect(sx, sy, 1, 2);
    ctx.fillStyle = '#f2fcff';
    ctx.fillRect(sx, sy - 1 - wing, 2, 1);
    return;
  }

  if (c.kind === 'cave_beetle') {
    const scurry = Math.sin(c.phase * 2.4) > 0 ? 1 : 0;
    ctx.fillStyle = '#18242b';
    ctx.fillRect(sx - 2, sy - 1, 4, 3);
    ctx.fillStyle = '#384e5c';
    ctx.fillRect(sx - 1, sy - 1, 2, 2);
    ctx.fillStyle = c.color;
    ctx.fillRect(sx, sy, 1, 1);
    ctx.fillStyle = '#18242b';
    ctx.fillRect(sx - 2, sy + scurry, 1, 1);
    ctx.fillRect(sx + 2, sy + (1 - scurry), 1, 1);
    return;
  }

  if (c.kind === 'butterfly') {
    const wingSpan = Math.sin(c.phase * 2.2) > 0 ? 2 : 1;
    ctx.fillStyle = '#2b1b10';
    ctx.fillRect(sx, sy - 1, 1, 2);
    ctx.fillStyle = c.color;
    ctx.fillRect(sx - wingSpan, sy - 1, wingSpan, 2);
    ctx.fillRect(sx + 1, sy - 1, wingSpan, 2);
    return;
  }

  // Bird (perched songbird vs flying flapper)
  ctx.fillStyle = 'rgba(16, 22, 16, 0.22)';
  ctx.fillRect(sx - 2, snap(c.y - camY) + 1, 4, 2);
  const dir = c.vx < -0.5 ? -1 : 1;
  if (c.state === 'perched') {
    const hop = Math.sin(c.phase * 1.1) > 0.85 ? 1 : 0;
    ctx.fillStyle = '#241812';
    ctx.fillRect(sx - 2, sy - 4 - hop, 5, 4);
    ctx.fillStyle = c.color;
    ctx.fillRect(sx - 1, sy - 3 - hop, 3, 2);
    ctx.fillStyle = '#ffd24d';
    ctx.fillRect(sx + dir * 2, sy - 3 - hop, 1, 1);
  } else {
    const flap = Math.sin(c.phase * 2.5) > 0 ? -2 : 1;
    ctx.fillStyle = c.color;
    ctx.fillRect(sx - 2, sy - 2, 4, 2);
    ctx.fillRect(sx - 3, sy - 2 + flap, 2, 2);
    ctx.fillRect(sx + 1, sy - 2 + flap, 2, 2);
  }
}

export const GUIDE_APPEARANCE: Partial<CharacterAppearance> = {
  hatColor: '#48704a',
  hatBandColor: '#d9b562',
  shirtColor: '#4e7d4f',
  skinColor: '#f0c497',
  eyeStyle: 'round',
  eyeColor: '#2d4732',
  hairStyle: 'short',
  hairColor: '#69442a',
  facialHair: 'stubble',
  faceDetail: 'none',
  bodyBuild: 'standard',
  baseOutfitStyle: 'tunic',
  pantsColor: '#473c32',
  bootColor: '#5c3820',
  starterHat: 'cap',
};

export function drawNpcEntity(
  ctx: CanvasRenderingContext2D,
  npc: NpcEntity,
  sim: GameSimulation,
  camX: number,
  camY: number,
): void {
  const sx = snap(npc.x - camX);
  const sy = snap(npc.y - camY);
  if (sx < -28 || sx > WORLD_WIDTH + 28 || sy < -32 || sy > WORLD_HEIGHT + 28) return;

  const dist = Math.hypot(npc.x - sim.player.x, npc.y - sim.player.y);
  const isNear = dist <= 46;
  const isTethered = sim.tetherTarget?.kind === 'npc' && sim.tetherTarget.npcId === npc.id;

  if (npc.petrified) {
    // Ground shadow + stone plinth
    ctx.fillStyle = 'rgba(18, 26, 16, 0.34)';
    ctx.fillRect(sx - 7, sy + 2, 14, 4);

    if (isNear || isTethered) {
      ctx.fillStyle = isTethered ? '#ffd466' : 'rgba(255, 232, 140, 0.72)';
      ctx.fillRect(sx - 7, sy - 3, 14, 7);
    }

    ctx.fillStyle = '#24292e';
    ctx.fillRect(sx - 6, sy - 2, 12, 6);
    ctx.fillStyle = '#6b7682';
    ctx.fillRect(sx - 5, sy - 1, 10, 4);
    ctx.fillStyle = '#9aa6b3';
    ctx.fillRect(sx - 5, sy - 1, 10, 1);

    // Carved humanoid statue frozen in stone + moss patches
    ctx.fillStyle = '#24292e';
    ctx.fillRect(sx - 5, sy - 12, 10, 11);
    ctx.fillStyle = '#8b97a6';
    ctx.fillRect(sx - 4, sy - 11, 8, 9);
    ctx.fillStyle = '#b4c0ce';
    ctx.fillRect(sx - 3, sy - 10, 4, 7);
    // Moss accents from millennia of sleep
    ctx.fillStyle = '#4e914a';
    ctx.fillRect(sx + 1, sy - 6, 3, 2);
    ctx.fillRect(sx - 4, sy - 1, 3, 1);

    // Head + hood outline
    ctx.fillStyle = '#24292e';
    ctx.fillRect(sx - 4, sy - 18, 8, 7);
    ctx.fillStyle = '#a4b0be';
    ctx.fillRect(sx - 3, sy - 17, 6, 5);
    ctx.fillStyle = '#cfdbe8';
    ctx.fillRect(sx - 2, sy - 17, 4, 2);
    // Stone eyes
    ctx.fillStyle = '#48525c';
    ctx.fillRect(sx - 2, sy - 14, 1, 1);
    ctx.fillRect(sx + 1, sy - 14, 1, 1);

    if (isNear && !isTethered) {
      ctx.font = 'bold 6px "Pixelify Sans", monospace';
      ctx.textAlign = 'center';
      const label = `${npc.name} (Piedra)`;
      ctx.fillStyle = '#1b1612';
      ctx.fillText(label, sx, sy - 21);
      ctx.fillStyle = '#dce6f2';
      ctx.fillText(label, sx, sy - 22);
    }
    return;
  }

  // Awakened Guide NPC
  if (npc.unpetrifyFlash > 0) {
    const pulse = Math.sin(sim.time * 14) * 0.5 + 0.5;
    ctx.strokeStyle = `rgba(255, 232, 118, ${0.4 + pulse * 0.45})`;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.ellipse(sx, sy + 1, 8, 4, 0, 0, Math.PI * 2);
    ctx.stroke();
  } else if (isNear) {
    ctx.strokeStyle = 'rgba(255, 235, 138, 0.75)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.ellipse(sx, sy + 1, 7.5, 3.5, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  drawCharacterModel(ctx, sx, sy, {
    appearance: GUIDE_APPEARANCE,
    facingAngle: npc.facingAngle,
    walkDistance: npc.walkDistance,
    squashX: 1,
    squashY: 1,
    flash: npc.unpetrifyFlash > 1.3,
    isDashing: false,
    backpackUnlocked: false,
    equipment: {
      head: 'none',
      chest: 'traveler_tunic',
      boots: 'field_boots',
      cape: 'leaf_cloak',
      scarf: 'none',
      goggles: false,
      belt: true,
      backpack: false,
    },
    snapFn: snap,
  });

  if (isNear) {
    ctx.font = 'bold 6px "Pixelify Sans", monospace';
    ctx.textAlign = 'center';
    const label = `${npc.name} · Guía`;
    ctx.fillStyle = '#1e140c';
    ctx.fillText(label, sx, sy - 21);
    ctx.fillStyle = '#fff0a8';
    ctx.fillText(label, sx, sy - 22);
  }
}

function drawTetherRope(
  ctx: CanvasRenderingContext2D,
  sim: GameSimulation,
  camX: number,
  camY: number,
): void {
  const t = sim.tetherTarget;
  if (!t || sim.activeZone !== 'surface') return;

  let tx = 0;
  let ty = 0;
  if (t.kind === 'npc') {
    const npc = sim.npcs.find((n) => n.id === t.npcId);
    if (!npc) return;
    tx = npc.x;
    ty = npc.y - 5;
  } else {
    const a = sim.animals.find((an) => an.active && an.id === t.animalId);
    if (!a) return;
    tx = a.x;
    ty = a.y - 3;
  }

  const p = sim.player;
  const x1 = snap(p.x + Math.cos(p.facingAngle) * 3 - camX);
  const y1 = snap(p.y - 5 + Math.sin(p.facingAngle) * 2 - camY);
  const x2 = snap(tx - camX);
  const y2 = snap(ty - camY);
  const mx = snap((x1 + x2) * 0.5);
  const sag = Math.max(2, 7 - Math.hypot(x2 - x1, y2 - y1) * 0.08);
  const my = snap((y1 + y2) * 0.5 + sag);

  // Dark rope border
  ctx.strokeStyle = '#3b2412';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.quadraticCurveTo(mx, my, x2, y2);
  ctx.stroke();

  // Hemp rope core
  ctx.strokeStyle = '#d9b06a';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.quadraticCurveTo(mx, my, x2, y2);
  ctx.stroke();

  // Knot pixels
  ctx.fillStyle = '#ffe59e';
  ctx.fillRect(x2 - 1, y2 - 1, 2, 2);
}

export function drawPlayer(
  ctx: CanvasRenderingContext2D,
  sim: GameSimulation,
  camX: number,
  camY: number,
): void {
  const p = sim.player;

  // Render translucent dash afterimage ghosts first
  for (const ghost of sim.dashAfterimages) {
    if (!ghost.active) continue;
    const gx = snap(ghost.x - camX);
    const gy = snap(ghost.y - camY);
    ctx.save();
    ctx.globalAlpha = Math.max(0.08, (ghost.life / Math.max(0.05, ghost.maxLife)) * 0.42);
    ctx.fillStyle = '#9be8ff';
    ctx.fillRect(gx - 4, gy - 11, 8, 10);
    ctx.fillStyle = '#d9f8ff';
    ctx.fillRect(gx - 5, gy - 15, 10, 4);
    ctx.restore();
  }

  if (p.dashTimer <= 0 && p.invulnTimer > 0 && Math.floor(p.invulnTimer * 16) % 2 === 0) {
    return;
  }

  const isStarving = p.hunger <= 0 && !sim.gameOver;
  const starveBeat = isStarving && sim.starveCueTimer > 1.15;
  const sx = snap(p.x - camX + (starveBeat ? Math.sin(sim.time * 38) * 0.65 : 0));
  const sy = snap(p.y - camY);

  if (p.slowTimer > 0) {
    ctx.strokeStyle = 'rgba(158, 247, 255, 0.82)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.ellipse(sx, sy + 1, 7, 3.5, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = 'rgba(170, 200, 224, 0.75)';
    ctx.fillRect(sx - 6, sy - 2, 2, 3);
    ctx.fillRect(sx + 4, sy - 3, 2, 3);
  }

  const ridingBoat =
    sim.activeZone === 'surface' && sim.ridingBoatId
      ? (sim.boats.find((b) => b.id === sim.ridingBoatId) ?? null)
      : null;

  if (isStarving) {
    const pulse = 0.45 + 0.4 * Math.sin(sim.time * 5.2);
    ctx.strokeStyle = `rgba(255, 72, 54, ${pulse.toFixed(2)})`;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.ellipse(sx, sy + 1, 8, 3.8, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  if (ridingBoat) {
    drawBoat(ctx, ridingBoat, sim, true, camX, camY);
  }

  const charSy = ridingBoat ? sy - 2 : sy;

  drawCharacterModel(ctx, sx, charSy, {
    appearance: sim.playerAppearance,
    facingAngle: p.facingAngle,
    walkDistance: p.walkDistance,
    squashX: p.squashX,
    squashY: p.squashY,
    flash: p.hitFlash > 0,
    isDashing: p.dashTimer > 0,
    seatedInBoat: Boolean(ridingBoat),
    backpackUnlocked: p.backpack.length > 0,
    equipment: resolveEquipmentVisuals(p.equipment, p.accessories, p.backpack.length > 0),
    snapFn: snap,
  });

  const activeSlot = p.hotbar[p.activeHotbarIndex];
  const heldItemId = p.swingPhase !== 'idle' ? p.swingItemId : (activeSlot?.itemId ?? null);
  const def = heldItemId ? ITEM_DEFINITIONS[heldItemId] : null;
  const toolKind = def?.toolKind;

  const ratios = getSwingPhaseRatios();
  const phaseDur =
    p.swingPhase !== 'idle'
      ? Math.max(0.02, p.swingPhaseDuration || ratios[p.swingPhase])
      : 0.1;
  let sweepOffset = 0;
  let thrustOffset = 0;
  let bowPull = 0;
  let reachVisual = def?.reach ?? 20;
  let showTrail = false;
  let sweepProgress = 0;
  const isSpear = def?.weaponStyle === 'spear';
  const isDagger = def?.weaponStyle === 'dagger';
  const isMace = def?.weaponStyle === 'mace';
  const isBow = toolKind === 'bow';
  const isStaff = toolKind === 'staff';

  if (p.swingPhase === 'windup') {
    const t = Math.min(1, p.swingTimer / phaseDur);
    if (isSpear) {
      thrustOffset = -4 * t;
      sweepOffset = 0;
    } else if (isBow) {
      bowPull = t;
      sweepOffset = 0;
    } else {
      sweepOffset = (isDagger ? -0.95 : -1.35) * t;
    }
  } else if (p.swingPhase === 'sweep') {
    sweepProgress = Math.min(1, p.swingTimer / phaseDur);
    if (isSpear) {
      thrustOffset = -4 + Math.sin(sweepProgress * Math.PI) * 14;
      sweepOffset = 0;
      showTrail = true;
    } else if (isBow) {
      bowPull = 1 - sweepProgress;
      sweepOffset = 0;
    } else {
      const arcSpan = isDagger ? 2.0 : 2.75;
      sweepOffset = (isDagger ? -0.95 : -1.35) + sweepProgress * arcSpan;
      showTrail = !isStaff;
    }
  } else if (p.swingPhase === 'follow') {
    const t = Math.min(1, p.swingTimer / phaseDur);
    if (isSpear) {
      thrustOffset = 3 * (1 - t);
      sweepOffset = 0;
    } else if (isBow) {
      sweepOffset = 0;
    } else {
      sweepOffset = (isDagger ? 1.05 : 1.4) + t * 0.25;
    }
  } else if (p.swingPhase === 'recover') {
    const t = Math.min(1, p.swingTimer / phaseDur);
    if (isSpear || isBow) {
      sweepOffset = 0;
    } else {
      sweepOffset = (isDagger ? 1.3 : 1.65) * (1 - t);
    }
  } else {
    sweepOffset = isBow || isSpear ? 0.15 : 0.85;
    reachVisual = 13;
  }

  const toolAngle = p.facingAngle + sweepOffset;
  const handX = sx + Math.cos(toolAngle) * (5 + thrustOffset);
  const handY = charSy - 6 + Math.sin(toolAngle) * (4 + thrustOffset);
  const visualLen = isDagger
    ? 11
    : isSpear
      ? Math.min(27, reachVisual * 0.65) + Math.max(0, thrustOffset * 0.45)
      : Math.min(19, reachVisual * 0.62);
  const tipX = sx + Math.cos(toolAngle) * (visualLen + thrustOffset);
  const tipY = charSy - 6 + Math.sin(toolAngle) * (visualLen + thrustOffset);

  if (showTrail) {
    ctx.save();
    ctx.strokeStyle =
      isMace
        ? 'rgba(255, 200, 145, 0.72)'
        : isDagger
          ? 'rgba(215, 245, 255, 0.72)'
          : toolKind === 'sword'
            ? 'rgba(255, 240, 175, 0.72)'
            : toolKind === 'pick'
              ? 'rgba(186, 224, 255, 0.68)'
              : toolKind === 'shovel'
                ? 'rgba(219, 173, 114, 0.68)'
                : 'rgba(235, 255, 210, 0.68)';
    ctx.lineWidth = isMace ? 3.5 : 3;
    if (isSpear) {
      ctx.beginPath();
      ctx.moveTo(handX, handY);
      ctx.lineTo(tipX + Math.cos(toolAngle) * 5, tipY + Math.sin(toolAngle) * 5);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.arc(sx, charSy - 4, Math.min(34, reachVisual * 0.72), p.facingAngle - 1.25, p.facingAngle - 1.25 + sweepProgress * 2.5);
      ctx.stroke();
    }
    ctx.restore();
  }

  if (toolKind) {
    const tier = def?.tier ?? 1;
    const metalColor =
      def?.metalColor ??
      (heldItemId?.startsWith('copper_')
        ? '#e3884b'
        : tier >= 4 || heldItemId?.startsWith('iron_')
          ? '#dde9f5'
          : tier >= 2
            ? '#cbd6e0'
            : '#c9935b');

    if (isBow) {
      const bowX = sx + Math.cos(p.facingAngle) * 7;
      const bowY = charSy - 6 + Math.sin(p.facingAngle) * 6;
      ctx.strokeStyle = metalColor;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(bowX - Math.cos(p.facingAngle) * 3, bowY - Math.sin(p.facingAngle) * 3, 7, p.facingAngle - 1.05, p.facingAngle + 1.05);
      ctx.stroke();

      const topLimbX = bowX - Math.cos(p.facingAngle) * 3 + Math.cos(p.facingAngle - 1.05) * 7;
      const topLimbY = bowY - Math.sin(p.facingAngle) * 3 + Math.sin(p.facingAngle - 1.05) * 7;
      const botLimbX = bowX - Math.cos(p.facingAngle) * 3 + Math.cos(p.facingAngle + 1.05) * 7;
      const botLimbY = bowY - Math.sin(p.facingAngle) * 3 + Math.sin(p.facingAngle + 1.05) * 7;
      const notchX = bowX - Math.cos(p.facingAngle) * (2 + bowPull * 4);
      const notchY = bowY - Math.sin(p.facingAngle) * (2 + bowPull * 4);
      ctx.strokeStyle = '#efe2c2';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(topLimbX, topLimbY);
      ctx.lineTo(notchX, notchY);
      ctx.lineTo(botLimbX, botLimbY);
      ctx.stroke();
      if (bowPull > 0.1) {
        ctx.strokeStyle = '#d9b57e';
        ctx.beginPath();
        ctx.moveTo(notchX, notchY);
        ctx.lineTo(notchX + Math.cos(p.facingAngle) * 8, notchY + Math.sin(p.facingAngle) * 8);
        ctx.stroke();
      }
      ctx.lineWidth = 2;
    } else {
      ctx.strokeStyle = '#754829';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(handX, handY);
      ctx.lineTo(tipX, tipY);
      ctx.stroke();

      if (toolKind === 'scythe') {
        const bladeAng = toolAngle - 1.2;
        ctx.strokeStyle = '#e4f2f7';
        ctx.beginPath();
        ctx.moveTo(tipX, tipY);
        ctx.lineTo(tipX + Math.cos(bladeAng) * 7, tipY + Math.sin(bladeAng) * 7);
        ctx.stroke();
      } else if (toolKind === 'hoe') {
        const bladeAng = toolAngle + 1.5;
        ctx.strokeStyle = '#cbd6e0';
        ctx.beginPath();
        ctx.moveTo(tipX, tipY);
        ctx.lineTo(tipX + Math.cos(bladeAng) * 5, tipY + Math.sin(bladeAng) * 5);
        ctx.stroke();
      } else if (toolKind === 'axe') {
        ctx.fillStyle = metalColor;
        ctx.fillRect(snap(tipX - 2), snap(tipY - 2), 5, 4);
      } else if (toolKind === 'pick') {
        const perp = toolAngle + Math.PI / 2;
        ctx.strokeStyle = metalColor;
        ctx.beginPath();
        ctx.moveTo(tipX - Math.cos(perp) * 4, tipY - Math.sin(perp) * 4);
        ctx.lineTo(tipX + Math.cos(perp) * 4, tipY + Math.sin(perp) * 4);
        ctx.stroke();
      } else if (toolKind === 'hammer') {
        const perp = toolAngle + Math.PI / 2;
        ctx.strokeStyle = '#24160c';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(tipX - Math.cos(perp) * 3.2, tipY - Math.sin(perp) * 3.2);
        ctx.lineTo(tipX + Math.cos(perp) * 3.2, tipY + Math.sin(perp) * 3.2);
        ctx.stroke();
        ctx.strokeStyle = metalColor;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(tipX - Math.cos(perp) * 2.5, tipY - Math.sin(perp) * 2.5);
        ctx.lineTo(tipX + Math.cos(perp) * 2.5, tipY + Math.sin(perp) * 2.5);
        ctx.stroke();
        ctx.lineWidth = 2;
      } else if (toolKind === 'shovel') {
        const sxTip = snap(tipX + Math.cos(toolAngle) * 2 - 2);
        const syTip = snap(tipY + Math.sin(toolAngle) * 2 - 2);
        ctx.fillStyle = '#24160c';
        ctx.fillRect(sxTip - 0.5, syTip - 0.5, 5, 5);
        ctx.fillStyle = metalColor;
        ctx.fillRect(sxTip, syTip, 4, 4);
        ctx.fillStyle = '#fff3d6';
        ctx.fillRect(sxTip, syTip, 2, 1);
      } else if (isStaff) {
        const gemCore =
          def?.staffElement === 'ruby'
            ? '#ff4f6b'
            : def?.staffElement === 'sapphire'
              ? '#52b5ff'
              : def?.staffElement === 'emerald'
                ? '#47e67c'
                : '#c978ff';
        const gemHi =
          def?.staffElement === 'ruby'
            ? '#ffd4dc'
            : def?.staffElement === 'sapphire'
              ? '#d4f2ff'
              : def?.staffElement === 'emerald'
                ? '#d4ffe3'
                : '#f2d9ff';
        ctx.fillStyle = '#24162b';
        ctx.fillRect(snap(tipX - 2.5), snap(tipY - 2.5), 5, 5);
        ctx.fillStyle = gemCore;
        ctx.fillRect(snap(tipX - 1.5), snap(tipY - 1.5), 3, 3);
        ctx.fillStyle = gemHi;
        ctx.fillRect(snap(tipX - 0.5), snap(tipY - 1.5), 1, 1);
      } else if (toolKind === 'sword') {
        if (isSpear) {
          ctx.strokeStyle = metalColor;
          ctx.beginPath();
          ctx.moveTo(tipX - Math.cos(toolAngle) * 3, tipY - Math.sin(toolAngle) * 3);
          ctx.lineTo(tipX + Math.cos(toolAngle) * 4, tipY + Math.sin(toolAngle) * 4);
          ctx.stroke();
        } else if (isMace) {
          ctx.fillStyle = '#24160c';
          ctx.fillRect(snap(tipX - 3), snap(tipY - 3), 6, 6);
          ctx.fillStyle = metalColor;
          ctx.fillRect(snap(tipX - 2), snap(tipY - 2), 4, 4);
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(snap(tipX - 1), snap(tipY - 1), 1, 1);
        } else if (isDagger) {
          ctx.strokeStyle = metalColor;
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(handX + Math.cos(toolAngle) * 2, handY + Math.sin(toolAngle) * 2);
          ctx.lineTo(tipX + Math.cos(toolAngle) * 3, tipY + Math.sin(toolAngle) * 3);
          ctx.stroke();
          ctx.lineWidth = 2;
        } else if (heldItemId === 'battle_axe') {
          const perp = toolAngle + Math.PI / 2;
          ctx.strokeStyle = metalColor;
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(tipX - Math.cos(perp) * 3.5, tipY - Math.sin(perp) * 3.5);
          ctx.lineTo(tipX + Math.cos(perp) * 3.5, tipY + Math.sin(perp) * 3.5);
          ctx.stroke();
          ctx.lineWidth = 2;
        } else if (heldItemId === 'sun_blade') {
          ctx.strokeStyle = '#ff9824';
          ctx.beginPath();
          ctx.moveTo(handX + Math.cos(toolAngle) * 2, handY + Math.sin(toolAngle) * 2);
          ctx.lineTo(tipX + Math.cos(toolAngle) * 5, tipY + Math.sin(toolAngle) * 5);
          ctx.stroke();
          ctx.strokeStyle = '#fff59e';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(handX + Math.cos(toolAngle) * 4, handY + Math.sin(toolAngle) * 4);
          ctx.lineTo(tipX + Math.cos(toolAngle) * 5, tipY + Math.sin(toolAngle) * 5);
          ctx.stroke();
          ctx.lineWidth = 2;
        } else {
          ctx.strokeStyle = metalColor;
          ctx.beginPath();
          ctx.moveTo(handX + Math.cos(toolAngle) * 3, handY + Math.sin(toolAngle) * 3);
          ctx.lineTo(tipX + Math.cos(toolAngle) * 4, tipY + Math.sin(toolAngle) * 4);
          ctx.stroke();
        }
      } else if (toolKind === 'rod') {
        const rodAng = sim.fishing?.active ? p.facingAngle : toolAngle;
        const rodTipX = sx + Math.cos(rodAng) * 16;
        const rodTipY = charSy - 8 + Math.sin(rodAng) * 13;
        ctx.strokeStyle = '#99643a';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(handX, handY);
        ctx.lineTo(rodTipX, rodTipY);
        ctx.stroke();
        ctx.strokeStyle = '#e6dec5';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(rodTipX, rodTipY);
        if (sim.fishing?.active) {
          ctx.lineTo(snap(sim.fishing.bobberX - camX), snap(sim.fishing.bobberY - camY));
        } else {
          ctx.lineTo(rodTipX + Math.cos(rodAng) * 2, rodTipY + 6);
        }
        ctx.stroke();
      }
    }
  } else if ((def?.placeKind && isTorchStructureKind(def.placeKind)) || heldItemId === 'lantern') {
    const flameMain = def?.lightColor ?? '#ff9138';
    ctx.fillStyle = '#8f5934';
    ctx.fillRect(snap(handX - 1), snap(handY - 4), 2, 5);
    ctx.fillStyle = flameMain;
    ctx.fillRect(snap(handX - 1), snap(handY - 6), 3, 3);
    ctx.fillStyle = heldItemId === 'torch' || heldItemId === 'lantern' ? '#ffe56b' : '#ffffff';
    ctx.fillRect(snap(handX), snap(handY - 5), 1, 2);
  }
}

function drawFishingBobber(
  ctx: CanvasRenderingContext2D,
  sim: GameSimulation,
  camX: number,
  camY: number,
): void {
  if (!sim.fishing?.active) return;
  const bx = snap(sim.fishing.bobberX - camX);
  const by = snap(sim.fishing.bobberY - camY);
  const biting = sim.fishing.biteWindow > 0;
  const bob = biting ? Math.round(Math.sin(sim.time * 22) * 2) : Math.round(Math.sin(sim.time * 4) * 0.8);

  const ripplePhase = (sim.time * (biting ? 3.2 : 1.1)) % 1;
  const rad = 2 + Math.round(ripplePhase * (biting ? 7 : 4));
  ctx.strokeStyle = biting ? 'rgba(255, 245, 165, 0.78)' : 'rgba(205, 245, 255, 0.45)';
  ctx.lineWidth = 1;
  ctx.strokeRect(bx - rad, by - Math.round(rad * 0.6), rad * 2, Math.max(2, Math.round(rad * 1.2)));

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(bx - 1, by - 3 + bob, 3, 2);
  ctx.fillStyle = '#e84a4a';
  ctx.fillRect(bx - 1, by - 1 + bob, 3, 2);

  if (biting) {
    ctx.fillStyle = '#24160c';
    ctx.fillRect(bx - 2, by - 14, 5, 8);
    ctx.fillStyle = '#ffe55c';
    ctx.fillRect(bx - 1, by - 13, 2, 4);
    ctx.fillRect(bx - 1, by - 8, 2, 1);
  }
}

function drawWeatherOverlay(ctx: CanvasRenderingContext2D, sim: GameSimulation): void {
  if (sim.activeZone !== 'surface') return;
  const pBiome = getBiomeAt(Math.floor(sim.player.x / TILE_SIZE), Math.floor(sim.player.y / TILE_SIZE), sim.worldSeed);
  if (sim.weather === 'breeze') {
    const leafColors =
      pBiome === 'autumn_maple'
        ? ['#e65b2c', '#f59c36', '#c43b24']
        : pBiome === 'frost_pine'
          ? ['#e8f8ff', '#b8e8ff', '#ffffff']
          : pBiome === 'red_canyon'
            ? ['#e8a668', '#d47c44', '#f2cf88']
            : ['#78c958', '#e3a84f', '#c96f4b'];
    for (let i = 0; i < 18; i++) {
      const seedX = (i * 97 + 13) % (WORLD_WIDTH + 40);
      const seedY = (i * 67 + 29) % WORLD_HEIGHT;
      const x = ((seedX + sim.time * (38 + (i % 3) * 10)) % (WORLD_WIDTH + 40)) - 20;
      const y = (seedY + sim.time * (14 + (i % 2) * 5) + Math.sin(sim.time * 3.2 + i) * 6) % WORLD_HEIGHT;
      ctx.fillStyle = leafColors[i % leafColors.length];
      ctx.fillRect(snap(x), snap(y), pBiome === 'frost_pine' ? 1 : 2, 1);
    }
    return;
  }
  if (sim.weather === 'rain') {
    if (pBiome === 'frost_pine') {
      // Gentle snowfall instead of rain in boreal tundra
      ctx.fillStyle = 'rgba(218, 240, 252, 0.10)';
      ctx.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);
      for (let i = 0; i < 52; i++) {
        const seedX = (i * 83 + 17) % (WORLD_WIDTH + 40);
        const seedY = (i * 59 + 31) % WORLD_HEIGHT;
        const x = (seedX + Math.sin(sim.time * 1.8 + i) * 12 + sim.time * 18) % WORLD_WIDTH;
        const y = (seedY + sim.time * (42 + (i % 3) * 14)) % WORLD_HEIGHT;
        ctx.fillStyle = i % 3 === 0 ? '#ffffff' : '#cceeff';
        ctx.fillRect(snap(x), snap(y), i % 4 === 0 ? 2 : 1, i % 4 === 0 ? 2 : 1);
      }
      return;
    }
    ctx.fillStyle = 'rgba(26, 48, 74, 0.14)';
    ctx.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);

    ctx.strokeStyle = 'rgba(186, 224, 255, 0.52)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let i = 0; i < 64; i++) {
      const seedX = ((i * 83 + 17) % (WORLD_WIDTH + 60)) - 20;
      const seedY = (i * 59 + 31) % WORLD_HEIGHT;
      const x = (seedX - ((sim.time * 135) % (WORLD_WIDTH + 60)) + WORLD_WIDTH + 60) % (WORLD_WIDTH + 60) - 20;
      const y = (seedY + sim.time * 265) % (WORLD_HEIGHT + 16) - 8;
      ctx.moveTo(snap(x), snap(y));
      ctx.lineTo(snap(x - 3), snap(y + 7));
    }
    ctx.stroke();

    // Subtle rain splash dots
    ctx.fillStyle = 'rgba(210, 240, 255, 0.45)';
    for (let i = 0; i < 16; i++) {
      const phase = (sim.time * 4 + i * 0.37) % 1;
      if (phase < 0.35) {
        const sx = (i * 97 + Math.floor(sim.time * 2) * 41) % WORLD_WIDTH;
        const sy = (i * 61 + Math.floor(sim.time * 2) * 29) % WORLD_HEIGHT;
        ctx.fillRect(sx, sy, 2, 1);
      }
    }
  } else if (sim.weather === 'mist') {
    for (let i = 0; i < 6; i++) {
      const bandX = snap(((i * 110 - sim.time * (9 + (i % 3) * 3)) % (WORLD_WIDTH + 160)) + WORLD_WIDTH + 160) % (WORLD_WIDTH + 160) - 100;
      const bandY = 18 + i * 42;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(220, 238, 235, 0.12)' : 'rgba(205, 228, 226, 0.09)';
      ctx.fillRect(bandX, bandY, 130, 20);
      ctx.fillRect(bandX + 18, bandY - 5, 90, 8);
    }
  }
}

function drawForegroundParallaxGrass(
  ctx: CanvasRenderingContext2D,
  sim: GameSimulation,
  camX: number,
  camY: number,
): void {
  const p = sim.player;
  const palette = BIOME_PALETTES[getBiomeAt(Math.floor(p.x / TILE_SIZE), Math.floor(p.y / TILE_SIZE), sim.worldSeed)];
  const span = 64;
  const pxOffset = camX * 1.16;
  const pyShift = Math.sin(camY * 0.025) * 2;
  const firstSlot = Math.floor((pxOffset - 32) / span);
  const windAmp = sim.weather === 'breeze' || sim.weather === 'rain' ? 1.85 : 1;

  for (let s = firstSlot; s <= firstSlot + Math.ceil(WORLD_WIDTH / span) + 2; s++) {
    const r = hash2D(s * 37, 91);
    if (r < 0.25) continue;
    const fx = snap(s * span - pxOffset);
    const fy = snap(WORLD_HEIGHT + pyShift);
    const sway = snap(Math.sin(sim.time * (windAmp > 1.3 ? 3.4 : 1.9) + s) * 1.8 * windAmp);

    ctx.fillStyle = palette.bladeBase;
    ctx.fillRect(fx - 4, fy - 11, 3, 12);
    ctx.fillRect(fx + 2, fy - 9, 3, 10);
    ctx.fillStyle = palette.bladeMid;
    ctx.fillRect(fx - 3 + sway, fy - 14, 2, 7);
    ctx.fillRect(fx + 3 + sway, fy - 12, 2, 6);
    ctx.fillStyle = palette.bladeTip;
    ctx.fillRect(fx - 3 + sway, fy - 15, 2, 3);
  }
}

function drawHomeCompass(ctx: CanvasRenderingContext2D, sim: GameSimulation): void {
  let targetX = 0;
  let targetY = 0;
  let threshold = 175;
  let arrowColor = '#ffb84d';

  if (sim.activeZone === 'mine' && sim.activeMineLayout) {
    targetX = sim.activeMineLayout.upLadder.tx * TILE_SIZE + TILE_SIZE / 2;
    targetY = sim.activeMineLayout.upLadder.ty * TILE_SIZE + TILE_SIZE / 2;
    threshold = 115;
    arrowColor = '#78d4ff';
  }

  const dist = Math.hypot(targetX - sim.player.x, targetY - sim.player.y);
  if (dist < threshold) return;

  const angle = Math.atan2(targetY - sim.player.y, targetX - sim.player.x);
  const cx = WORLD_WIDTH / 2 + Math.cos(angle) * (WORLD_WIDTH * 0.42);
  const cy = WORLD_HEIGHT / 2 + Math.sin(angle) * (WORLD_HEIGHT * 0.36);

  ctx.save();
  ctx.translate(snap(cx), snap(cy));
  ctx.fillStyle = '#24160c';
  ctx.fillRect(-7, -7, 14, 14);
  ctx.fillStyle = '#4a3220';
  ctx.fillRect(-6, -6, 12, 12);
  ctx.rotate(angle);
  ctx.fillStyle = arrowColor;
  ctx.fillRect(-3, -1, 5, 2);
  ctx.fillRect(1, -3, 3, 6);
  ctx.fillRect(3, -1, 2, 2);
  ctx.restore();
}

export interface RenderSimulationOptions {
  skipTerrain?: boolean;
  skipWorldEntities?: boolean;
  skipGroundAndFx?: boolean;
  skipLighting?: boolean;
}

export function renderSimulation(
  ctx: CanvasRenderingContext2D,
  sim: GameSimulation,
  showPrompts: boolean,
  hoverTile?: { tx: number; ty: number } | null,
  touchSmart = false,
  options?: RenderSimulationOptions,
): void {
  activeRenderScale = ctx.canvas ? Math.max(1, Math.round(ctx.canvas.width / WORLD_WIDTH)) : RENDER_SCALE;
  const { rawCamX, rawCamY, camX, camY } = computeRenderCamera(sim, activeRenderScale);
  const inMine = sim.activeZone === 'mine';
  const skipWorldEntities = Boolean(options?.skipWorldEntities);
  const skipGroundAndFx = Boolean(options?.skipGroundAndFx);
  const skipLighting = Boolean(options?.skipLighting);
  const visualDayProgress = sim.sleepTransitionTimer > 1.05 ? 0.85 : sim.dayProgress;
  const { color: skyTint, alpha: skyAlpha, nightGlow } = inMine
    ? { color: '#060812', alpha: 0.78, nightGlow: 1 }
    : getSkyTintOverlay(visualDayProgress);

  ctx.setTransform(activeRenderScale, 0, 0, activeRenderScale, 0, 0);
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);

  // 1. Terrain, Floors & Tilled Soil Layer
  if (!options?.skipTerrain) {
    if (inMine) {
      drawMineTerrainTiles(ctx, sim, camX, camY);
    } else {
      drawTerrainTiles(ctx, sim, camX, camY);
    }
  }

  // 2. Placement Grid Preview (only while playing)
  if (showPrompts) {
    drawPlacementPreview(ctx, sim, camX, camY, hoverTile, touchSmart);
  }

  // 2b. Swimming Fish underneath surface props/bridges
  if (!inMine && !skipGroundAndFx) {
    for (const c of sim.microCritters) {
      if (c.active && c.kind === 'fish') {
        drawMicroCritter(ctx, c, sim.time, camX, camY);
      }
    }
  }

  // 2c. Temporary Ground Spiderwebs (moss_spider traps)
  if (!inMine && !skipGroundAndFx) {
    for (const wp of sim.webPatches) {
      if (wp.active) {
        drawWebPatch(ctx, wp, camX, camY);
      }
    }
  }

  // 3. Y-Sorted Ground Entities, Crops & Structures (zero-allocation pooled draw queue)
  let drawCount = 0;
  const pushDraw = (kind: DrawKind, sortY: number, arg1: unknown, arg2: unknown) => {
    if (skipWorldEntities) return;
    if (drawCount < drawPool.length) {
      const entry = drawPool[drawCount++];
      entry.kind = kind;
      entry.sortY = sortY;
      entry.arg1 = arg1;
      entry.arg2 = arg2;
    } else {
      drawPool.push({ kind, sortY, arg1, arg2 });
      drawCount++;
    }
  };
  const windAmp = sim.weather === 'breeze' || sim.weather === 'rain' ? 1.85 : 1;

  const minTx = Math.floor(camX / TILE_SIZE) - 4;
  const maxTx = Math.floor((camX + WORLD_WIDTH) / TILE_SIZE) + 2;
  const minTy = Math.floor(camY / TILE_SIZE) - 3;
  const maxTy = Math.floor((camY + WORLD_HEIGHT) / TILE_SIZE) + 3;
  visibleTreesScratch.length = 0;
  visibleGlowMushroomsScratch.length = 0;
  visibleCrystalsScratch.length = 0;
  visibleRoofsScratch.length = 0;
  let softCrystalIdx = 0;
  const needTileScans = !skipWorldEntities || !skipLighting;
  const visibleMineSites: WorldSite[] =
    inMine || !needTileScans
      ? []
      : getWorldSitesInBounds(minTx, minTy, maxTx, maxTy, sim.worldSeed, sim.worldGenConfig, false).filter(
          (s) => s.kind === 'mine',
        );

  if (!skipWorldEntities) {
    for (const site of visibleMineSites) {
      pushDraw(DrawKind.MinePortal, site.centerTy * TILE_SIZE + 6, site, null);
    }
  }

  if (!inMine && needTileScans) {
    if (!skipWorldEntities) {
      forEachTileMapInRange(sim.farmPlotsByTile, minTx, minTy, maxTx, maxTy, (plot) => {
        if (plot.cropKind && plot.tx >= minTx && plot.tx <= maxTx && plot.ty >= minTy && plot.ty <= maxTy) {
          pushDraw(DrawKind.FarmCrop, plot.ty * TILE_SIZE + TILE_SIZE / 2, plot, null);
        }
      });
    }

    forEachTileMapInRange(sim.tuftsByTile, minTx, minTy, maxTx, maxTy, (tufts) => {
      const first = tufts[0];
      if (!first || first.tx < minTx || first.tx > maxTx || first.ty < minTy || first.ty > maxTy) return;
      const palette = skipWorldEntities ? BIOME_PALETTES.dawn_meadow : BIOME_PALETTES[getBiomeAt(first.tx, first.ty, sim.worldSeed)];
      for (const tuft of tufts) {
        if (!tuft.isCut && tuft.kind === 'glow_mushroom') {
          visibleGlowMushroomsScratch.push(tuft);
        }
        if (!skipWorldEntities) {
          pushDraw(DrawKind.Tuft, tuft.y, tuft, palette);
        }
      }
    });

    if (!skipWorldEntities) {
      const treeMinTx = minTx - 3;
      const treeMaxTx = maxTx + 4;
      const treeMinTy = minTy - 2;
      const treeMaxTy = maxTy + 7;
      forEachTileMapInRange(sim.treesByTile, treeMinTx, treeMinTy, treeMaxTx, treeMaxTy, (tree) => {
        if (
          !tree ||
          tree.tx < treeMinTx ||
          tree.tx > treeMaxTx ||
          tree.ty < treeMinTy ||
          tree.ty > treeMaxTy
        ) {
          return;
        }
        if (!tree.chopped) visibleTreesScratch.push(tree);
        pushDraw(DrawKind.TreeTrunk, tree.y, tree, null);
      });
    }

    forEachTileMapInRange(sim.stonesByTile, minTx, minTy, maxTx, maxTy, (stone) => {
      if (!stone || stone.depleted || stone.tx < minTx || stone.tx > maxTx || stone.ty < minTy || stone.ty > maxTy) return;
      if (isGemOre(stone.oreKind)) {
        visibleCrystalsScratch.push(stone);
      }
      if (!skipWorldEntities) {
        const palette = BIOME_PALETTES[getBiomeAt(stone.tx, stone.ty, sim.worldSeed)];
        pushDraw(DrawKind.Stone, stone.y, stone, palette);
      }
    });

    if (!skipWorldEntities) {
      const sMinTx = minTx - 8;
      const sMinTy = minTy - 8;
      const sMaxTx = maxTx + 8;
      const sMaxTy = maxTy + 14;
      forEachTileMapInRange(sim.structuresByTile, sMinTx, sMinTy, sMaxTx, sMaxTy, (st) => {
        if (st.tx >= sMinTx && st.tx <= sMaxTx && st.ty >= sMinTy && st.ty <= sMaxTy) {
          pushDraw(DrawKind.Structure, st.y, st, null);
        }
      });
    }
  } else if (needTileScans) {
    const minePalette = BIOME_PALETTES.dawn_meadow;
    forEachTileMapInRange(sim.tuftsByTile, minTx, minTy, maxTx, maxTy, (tufts) => {
      const first = tufts[0];
      if (!first || first.tx < minTx || first.tx > maxTx || first.ty < minTy || first.ty > maxTy) return;
      for (const tuft of tufts) {
        if (!tuft.isCut && tuft.kind === 'glow_mushroom') {
          visibleGlowMushroomsScratch.push(tuft);
        }
        if (!skipWorldEntities) {
          pushDraw(DrawKind.Tuft, tuft.y, tuft, minePalette);
        }
      }
    });

    forEachTileMapInRange(sim.stonesByTile, minTx, minTy, maxTx, maxTy, (stone) => {
      if (!stone || stone.depleted || stone.tx < minTx || stone.tx > maxTx || stone.ty < minTy || stone.ty > maxTy) return;
      if (isGemOre(stone.oreKind)) {
        visibleCrystalsScratch.push(stone);
      }
      if (!skipWorldEntities) {
        pushDraw(DrawKind.Stone, stone.y, stone, minePalette);
      }
    });

    if (!skipWorldEntities) {
      forEachTileMapInRange(sim.structuresByTile, minTx, minTy, maxTx, maxTy, (st) => {
        if (st.tx >= minTx && st.tx <= maxTx && st.ty >= minTy && st.ty <= maxTy) {
          pushDraw(DrawKind.Structure, st.y, st, null);
        }
      });
    }

    if (sim.activeMineLayout) {
      const layout = sim.activeMineLayout;
      const minChunkX = minTx >> 4;
      const maxChunkX = maxTx >> 4;
      const minChunkY = minTy >> 4;
      const maxChunkY = maxTy >> 4;
      for (let cy = minChunkY; cy <= maxChunkY; cy++) {
        for (let cx = minChunkX; cx <= maxChunkX; cx++) {
          const meta = getMineChunkMeta(sim, cx, cy);
          for (const entry of meta.exposedRocks) {
            if (entry.tx < minTx || entry.tx > maxTx || entry.ty < minTy || entry.ty > maxTy) continue;
            let softRock = tileMapGet(sim.softRocksByTile, entry.tx, entry.ty);
            if (!softRock) {
              const generated = generateMineRockForTile(entry.tx, entry.ty, layout.seed, sim.carvedSoftRocks);
              if (generated) {
                tileMapSet(sim.softRocksByTile, entry.tx, entry.ty, generated);
                softRock = generated;
              }
            }
            if (softRock) {
              if (isGemOre(softRock.oreKind ?? 'stone') && softCrystalIdx < softCrystalScratch.length) {
                const sc = softCrystalScratch[softCrystalIdx++];
                sc.id = `soft:${entry.key}`;
                sc.tx = softRock.tx;
                sc.ty = softRock.ty;
                sc.x = softRock.tx * TILE_SIZE + TILE_SIZE / 2;
                sc.y = softRock.ty * TILE_SIZE + TILE_SIZE / 2;
                sc.oreKind = softRock.oreKind ?? 'crystal';
                sc.hp = softRock.hp;
                sc.maxHp = softRock.maxHp;
                sc.hitFlash = softRock.hitFlash;
                visibleCrystalsScratch.push(sc);
              }
              if (!skipWorldEntities) {
                pushDraw(DrawKind.SoftRock, softRock.ty * TILE_SIZE + TILE_SIZE, softRock, entry.openMask);
              }
            }
          }
        }
      }
    }
  }

  if (!skipWorldEntities) {
    for (const m of sim.monsters) {
      if (!m.active) continue;
      pushDraw(DrawKind.Monster, m.y, m, null);
    }

    if (!inMine) {
      for (const a of sim.animals) {
        if (!a.active) continue;
        pushDraw(DrawKind.Animal, a.y, a, null);
      }
      for (const c of sim.microCritters) {
        if (c.active && c.kind === 'bird' && c.state === 'perched') {
          pushDraw(DrawKind.Critter, c.y, c, null);
        }
      }
    }

    for (const wb of sim.wheelbarrows) {
      pushDraw(DrawKind.Wheelbarrow, wb.y, wb, null);
    }

    if (!inMine) {
      for (const boat of sim.boats) {
        if (boat.id === sim.ridingBoatId) continue;
        pushDraw(DrawKind.Boat, boat.y, boat, null);
      }
    }

    for (const pet of sim.pets) {
      if (pet.mode === 'home' || pet.zone !== sim.activeZone) continue;
      pushDraw(DrawKind.Pet, pet.y, pet, null);
    }
  }

  if (!inMine && needTileScans) {
    if (!skipWorldEntities) {
      for (const npc of sim.npcs) {
        pushDraw(DrawKind.Npc, npc.y, npc, null);
      }
    }
    for (const roof of sim.villageRoofsById.values()) {
      const rLeft = roof.tx1 * TILE_SIZE - 24;
      const rRight = (roof.tx2 + 1) * TILE_SIZE + 24;
      const rTop = roof.ty1 * TILE_SIZE - 28;
      const rBottom = (roof.ty2 + 1) * TILE_SIZE + 24;
      if (rRight >= camX && rLeft <= camX + WORLD_WIDTH && rBottom >= camY && rTop <= camY + WORLD_HEIGHT) {
        visibleRoofsScratch.push(roof);
        if (!skipWorldEntities) {
          pushDraw(DrawKind.VillageFacade, roof.ty2 * TILE_SIZE + 10, roof, null);
        }
      }
    }
  }

  if (!skipWorldEntities) {
    pushDraw(DrawKind.Player, sim.player.y, null, null);

    if (drawCount > 1) {
      sortDrawPool(0, drawCount - 1);
    }
    for (let i = 0; i < drawCount; i++) {
      const entry = drawPool[i];
      switch (entry.kind) {
        case DrawKind.MinePortal:
          drawMineSurfacePortal(ctx, entry.arg1 as WorldSite, sim, camX, camY);
          break;
        case DrawKind.FarmCrop:
          drawFarmCrop(ctx, entry.arg1 as FarmPlot, sim.time, camX, camY);
          break;
        case DrawKind.Tuft:
          drawTuft(ctx, entry.arg1 as GrassTuft, entry.arg2 as BiomePalette, sim.time, windAmp, camX, camY);
          break;
        case DrawKind.TreeTrunk:
          drawTreeTrunk(ctx, entry.arg1 as TreeEntity, camX, camY);
          break;
        case DrawKind.SoftRock:
          drawSoftRock(ctx, entry.arg1 as MineSoftRock, sim, camX, camY, entry.arg2 as number | undefined);
          break;
        case DrawKind.Stone:
          drawStone(ctx, entry.arg1 as StoneEntity, entry.arg2 as BiomePalette, camX, camY);
          break;
        case DrawKind.Structure:
          drawPlacedStructure(ctx, entry.arg1 as PlacedStructure, sim, camX, camY);
          break;
        case DrawKind.Monster:
          drawSegmentedMonster(ctx, entry.arg1 as MonsterEntity, sim.time, camX, camY);
          break;
        case DrawKind.Animal:
          drawSegmentedAnimal(ctx, entry.arg1 as AnimalEntity, sim.time, camX, camY);
          break;
        case DrawKind.Critter:
          drawMicroCritter(ctx, entry.arg1 as MicroCritter, sim.time, camX, camY);
          break;
        case DrawKind.Wheelbarrow:
          drawWheelbarrow(ctx, entry.arg1 as WheelbarrowEntity, sim, camX, camY);
          break;
        case DrawKind.VillageFacade:
          drawVillageBuildingFacade(ctx, entry.arg1 as VillageRoof, sim, nightGlow, camX, camY);
          break;
        case DrawKind.Player:
          drawPlayer(ctx, sim, rawCamX, rawCamY);
          break;
        case DrawKind.Npc:
          drawNpcEntity(ctx, entry.arg1 as NpcEntity, sim, camX, camY);
          break;
        case DrawKind.Pet:
          drawPetEntity(ctx, entry.arg1 as PetEntity, sim.time, camX, camY);
          break;
        case DrawKind.Boat:
          drawBoat(ctx, entry.arg1 as BoatEntity, sim, false, camX, camY);
          break;
      }
    }
  }
  if (!skipGroundAndFx) {
    drawTetherRope(ctx, sim, camX, camY);
    drawFishingBobber(ctx, sim, camX, camY);

    if (sim.bossSummon && !inMine) {
      const bsx = snap(sim.bossSummon.x - camX);
      const bsy = snap(sim.bossSummon.y - camY);
      const prog = Math.max(
        0,
        Math.min(1, 1 - sim.bossSummon.timer / Math.max(0.1, sim.bossSummon.duration)),
      );
      const beamW = Math.max(4, Math.round(6 + Math.sin(sim.time * 18) * 2 + prog * 10));
      ctx.save();
      ctx.strokeStyle = 'rgba(139, 245, 255, 0.85)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.ellipse(bsx, bsy + 2, Math.round(14 + prog * 18), Math.round(8 + prog * 9), 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = `rgba(122, 245, 255, ${(0.18 + prog * 0.25).toFixed(2)})`;
      ctx.fillRect(bsx - Math.floor(beamW / 2), 0, beamW, bsy + 2);
      ctx.fillStyle = `rgba(255, 245, 184, ${(0.3 + prog * 0.45).toFixed(2)})`;
      ctx.fillRect(bsx - 2, 0, 4, bsy + 2);
      ctx.restore();
    }
  }

  // 4. World Drops
  if (!skipWorldEntities) {
    for (const drop of sim.drops) {
      if (!drop.active) continue;
      const ox = snap(drop.x - camX);
      const oy = snap(drop.y - drop.z - Math.sin(sim.time * 5 + drop.bobPhase) * 1.5 - camY);
      if (ox < -10 || ox > WORLD_WIDTH + 10 || oy < -10 || oy > WORLD_HEIGHT + 10) continue;

      const fadeRemain = DROP_LIFETIME_SECONDS - drop.age;
      if (fadeRemain < 3) {
        ctx.globalAlpha = Math.max(0.15, fadeRemain / 3);
      }

      ctx.fillStyle = 'rgba(20, 28, 16, 0.28)';
      ctx.fillRect(ox - 2.5, snap(drop.y - camY) + 1, drop.count > 1 ? 6 : 5, 2);

      drawWorldDropSprite(ctx, drop.itemId, ox, oy, drop.count);
    }
    ctx.globalAlpha = 1;
  }

  if (!skipGroundAndFx) {
    // 4a. Player Arrows & Gem Staff Projectiles
    for (const proj of sim.playerProjectiles) {
      if (!proj.active) continue;
      const px = snap(proj.x - camX);
      const py = snap(proj.y - camY);
      if (px < -16 || px > WORLD_WIDTH + 16 || py < -16 || py > WORLD_HEIGHT + 16) continue;
      if (proj.kind === 'magic_bolt') {
        ctx.fillStyle = `${proj.color}55`;
        ctx.beginPath();
        ctx.arc(px, py, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#1b1124';
        ctx.fillRect(px - 2, py - 2, 5, 5);
        ctx.fillStyle = proj.color;
        ctx.fillRect(px - 1, py - 1, 3, 3);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(px, py, 1, 1);
      } else {
        const ang = Math.atan2(proj.vy, proj.vx);
        const tx = px + Math.cos(ang) * 5;
        const ty = py + Math.sin(ang) * 5;
        const bx = px - Math.cos(ang) * 5;
        const by = py - Math.sin(ang) * 5;
        ctx.strokeStyle = '#754829';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(bx, by);
        ctx.lineTo(tx, ty);
        ctx.stroke();
        ctx.fillStyle = proj.color;
        ctx.fillRect(snap(tx - 1), snap(ty - 1), 2, 2);
        ctx.fillStyle = '#f4ebd4';
        ctx.fillRect(snap(bx - 1), snap(by - 1), 2, 2);
      }
    }

    // 4b. Enemy Projectiles
    for (const proj of sim.enemyProjectiles) {
      if (!proj.active) continue;
      const px = snap(proj.x - camX);
      const py = snap(proj.y - camY);
      if (px < -16 || px > WORLD_WIDTH + 16 || py < -16 || py > WORLD_HEIGHT + 16) continue;
      if (proj.kind === 'boulder') {
        const progress = Math.min(1, Math.max(0, 1 - proj.life / Math.max(0.01, proj.maxLife)));
        const arc = Math.round(Math.sin(progress * Math.PI) * 9);
        const ry = py - arc;
        // Ground shadow
        ctx.fillStyle = 'rgba(12, 16, 18, 0.36)';
        ctx.fillRect(px - 3, py + 2, 7, 3);
        // Chunky arcing stone boulder
        ctx.fillStyle = '#181c24';
        ctx.fillRect(px - 4, ry - 4, 8, 8);
        ctx.fillStyle = '#5c687a';
        ctx.fillRect(px - 3, ry - 3, 6, 6);
        ctx.fillStyle = '#8fa0b8';
        const spin = Math.floor(proj.life * 10) % 2;
        ctx.fillRect(px - 2 + spin, ry - 3, 4, 3);
        ctx.fillStyle = '#c6d4e6';
        ctx.fillRect(px - 2 + spin, ry - 2, 2, 2);
      } else if (proj.kind === 'flash_shard') {
        ctx.fillStyle = 'rgba(139, 245, 255, 0.44)';
        ctx.beginPath();
        ctx.arc(px, py, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#143a4d';
        ctx.fillRect(px - 2, py - 2, 5, 5);
        ctx.fillStyle = proj.color;
        ctx.fillRect(px - 1, py - 1, 3, 3);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(px, py, 1, 1);
      } else {
        ctx.fillStyle =
          proj.kind === 'sun_bolt'
            ? 'rgba(255, 178, 56, 0.34)'
            : proj.kind === 'ember_bolt'
              ? 'rgba(255, 118, 52, 0.38)'
              : proj.kind === 'frost_shard'
                ? 'rgba(142, 234, 255, 0.38)'
                : proj.kind === 'thorn_bolt'
                  ? 'rgba(142, 240, 110, 0.36)'
                  : proj.kind === 'moss_bolt'
                    ? 'rgba(94, 255, 184, 0.38)'
                    : proj.kind === 'twilight_bolt'
                      ? 'rgba(229, 152, 255, 0.4)'
                      : 'rgba(210, 148, 255, 0.34)';
        ctx.beginPath();
        ctx.arc(px, py, proj.kind === 'sun_bolt' || proj.kind === 'ember_bolt' ? 5 : 4.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle =
          proj.kind === 'frost_shard'
            ? '#1b4761'
            : proj.kind === 'thorn_bolt'
              ? '#1c3b17'
              : proj.kind === 'moss_bolt'
                ? '#143b2a'
                : proj.kind === 'twilight_bolt'
                  ? '#2d1445'
                  : '#241326';
        ctx.fillRect(px - 2, py - 2, 5, 5);
        ctx.fillStyle = proj.color;
        ctx.fillRect(px - 1, py - 1, 3, 3);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(px, py, 1, 1);
      }
    }

    // 5. Particles
    for (const pt of sim.particles) {
      if (!pt.active) continue;
      const px = snap(pt.x - camX);
      const py = snap(pt.y - pt.z - camY);
      if (px < -8 || px > WORLD_WIDTH + 8 || py < -8 || py > WORLD_HEIGHT + 8) continue;
      ctx.globalAlpha = Math.min(1, pt.life / Math.max(0.25, pt.maxLife * 0.4));
      ctx.fillStyle = pt.color;
      ctx.fillRect(px, py, pt.size, pt.size);
    }
    ctx.globalAlpha = 1;
  }

  // 6. Overhead Tree Canopies & Building Roofs
  if (!skipWorldEntities) {
    for (const tree of visibleTreesScratch) {
      drawTreeCanopy(ctx, tree, sim, camX, camY);
    }
  }
  if (!inMine) {
    if (!skipWorldEntities) {
      for (const roof of visibleRoofsScratch) {
        drawVillageRoof(ctx, roof, sim, camX, camY);
      }
      for (let i = 0; i < drawCount; i++) {
        const entry = drawPool[i];
        if (entry.kind === DrawKind.Structure) {
          const st = entry.arg1 as PlacedStructure;
          if (st.kind === 'primordial_stone') {
            drawPrimordialStoneHpBar(ctx, st, camX, camY);
          }
        }
      }
    }
    if (!skipGroundAndFx) {
      for (const c of sim.microCritters) {
        if (c.active && c.kind !== 'fish' && c.kind !== 'cave_beetle' && !(c.kind === 'bird' && c.state === 'perched')) {
          drawMicroCritter(ctx, c, sim.time, camX, camY);
        }
      }
    }
  } else if (!skipGroundAndFx) {
    for (const c of sim.microCritters) {
      if (c.active && c.kind === 'cave_beetle') {
        drawMicroCritter(ctx, c, sim.time, camX, camY);
      }
    }
  }

  // 7. Ambient Pollen, Fireflies, or Subterranean Motes
  if (!skipGroundAndFx) {
    const playerPalette =
      BIOME_PALETTES[getBiomeAt(Math.floor(sim.player.x / TILE_SIZE), Math.floor(sim.player.y / TILE_SIZE), sim.worldSeed)];
    for (const pol of sim.ambientPollen) {
      const px = snap(pol.x);
      const py = snap(pol.y);
      if (inMine) {
        const pulse = 0.25 + 0.45 * Math.abs(Math.sin(sim.time * 2.2 + pol.phase));
        ctx.globalAlpha = pulse;
        ctx.fillStyle = '#89d4ff';
        ctx.fillRect(px, py, 1, 1);
      } else if (nightGlow > 0.35) {
        const pulse = 0.4 + 0.6 * Math.abs(Math.sin(sim.time * 3.5 + pol.phase));
        ctx.globalAlpha = nightGlow * pulse;
        ctx.fillStyle = '#e8ff85';
        ctx.fillRect(px, py, 2, 2);
      } else {
        ctx.globalAlpha = 0.55;
        ctx.fillStyle = playerPalette.ambientParticle;
        ctx.fillRect(px, py, pol.size, pol.size);
      }
    }
    ctx.globalAlpha = 1;

    // 8. Foreground 1.16x Parallax Grass + Rain/Mist Weather Overlay (surface only)
    if (!inMine) {
      drawForegroundParallaxGrass(ctx, sim, camX, camY);
      drawWeatherOverlay(ctx, sim);
    }
  }

  // 9. Night & Subterranean Cavern Lighting Cutout Pools
  if (!skipLighting && skyAlpha > 0.01) {
    const mask = nightGlow > 0.2 ? getNightMask() : null;
    if (mask) {
      const { canvas: mc, ctx: mctx } = mask;
      mctx.globalCompositeOperation = 'source-over';
      mctx.clearRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);
      mctx.fillStyle = skyTint;
      mctx.globalAlpha = skyAlpha;
      mctx.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);
      mctx.globalAlpha = 1;

      const punchLight = (wx: number, wy: number, radius: number) => {
        const lx = snap(wx - camX);
        const ly = snap(wy - camY);
        if (lx < -radius || lx > WORLD_WIDTH + radius || ly < -radius || ly > WORLD_HEIGHT + radius) {
          return;
        }
        const stamp = getLightCutoutStamp(radius);
        if (!stamp) return;
        const half = stamp.width >> 1;
        mctx.drawImage(stamp, lx - half, ly - half);
      };

      visibleLightsScratch.length = 0;
      forEachTileMapInRange(sim.structuresByTile, minTx - 16, minTy - 16, maxTx + 16, maxTy + 16, (st) => {
        if (st.lightRadius <= 0) return;
        const margin = st.lightRadius + 24;
        if (
          st.x >= camX - margin &&
          st.x <= camX + WORLD_WIDTH + margin &&
          st.y >= camY - margin &&
          st.y <= camY + WORLD_HEIGHT + margin
        ) {
          visibleLightsScratch.push(st);
        }
      });

      mctx.globalCompositeOperation = 'destination-out';
      for (const st of visibleLightsScratch) {
        punchLight(st.x, st.y - 3, st.lightRadius + 8);
      }
      if (inMine && sim.activeMineLayout) {
        const up = sim.activeMineLayout.upLadder;
        punchLight(up.tx * TILE_SIZE + TILE_SIZE / 2, up.ty * TILE_SIZE + TILE_SIZE / 2, 62);
        if (sim.activeMineLayout.downLadder) {
          const down = sim.activeMineLayout.downLadder;
          punchLight(down.tx * TILE_SIZE + TILE_SIZE / 2, down.ty * TILE_SIZE + TILE_SIZE / 2, 28);
        }
        for (const stone of visibleCrystalsScratch) {
          punchLight(stone.x, stone.y - 4, 34);
        }
        for (const tuft of visibleGlowMushroomsScratch) {
          punchLight(tuft.x, tuft.y - 3, 24);
        }
      } else {
        for (const site of visibleMineSites) {
          punchLight(site.centerTx * TILE_SIZE + TILE_SIZE / 2 + 12, site.centerTy * TILE_SIZE + TILE_SIZE / 2 - 10, 42);
        }
        for (const tuft of visibleGlowMushroomsScratch) {
          punchLight(tuft.x, tuft.y - 3, 22);
        }
        for (const roof of visibleRoofsScratch) {
          for (const w of getVillageWindowTiles(roof)) {
            if (!tileMapHas(sim.structuresByTile, w.tx, w.ty)) continue;
            punchLight(w.tx * TILE_SIZE + TILE_SIZE / 2, w.ty * TILE_SIZE + TILE_SIZE / 2 - 2, 28);
          }
        }
        for (const m of sim.monsters) {
          if (!m.active) continue;
          if (m.kind === 'flash_sentinel') {
            punchLight(m.x, m.y - 16, 46);
          } else if (m.kind === 'twilight_wisp' || m.kind === 'frost_wisp') {
            punchLight(m.x, m.y - 8, 26);
          } else if (m.kind === 'sun_specter' || m.kind === 'sand_wraith') {
            punchLight(m.x, m.y - 10, 30);
          } else if (m.kind === 'hollow_pumpkin' || m.kind === 'ember_hound') {
            punchLight(m.x, m.y - 8, 22);
          }
        }
        if (sim.bossSummon) {
          punchLight(sim.bossSummon.x, sim.bossSummon.y - 10, 58);
        }
      }

      const accBonuses = computeTotalGearBonuses(sim.player.equipment, sim.player.accessories);
      const lightBuff = getLightBuffBonus(sim);
      const heldId = sim.player.hotbar[sim.player.activeHotbarIndex]?.itemId;
      const heldDef = heldId ? ITEM_DEFINITIONS[heldId] : undefined;
      const heldLight = Boolean((heldDef?.lightRadius ?? 0) > 0);
      const playerRadius =
        (inMine
          ? heldLight
            ? 80
            : 54
          : heldLight
            ? Math.max(24, Math.round(heldDef?.lightRadius ?? 48))
            : 15) +
        accBonuses.lightRadiusBonus +
        lightBuff;
      punchLight(sim.player.x, sim.player.y - 4, playerRadius);
      for (const pet of sim.pets) {
        if (pet.mode === 'home' || pet.zone !== sim.activeZone || pet.knockedOutTimer > 0) continue;
        const pLight = PET_SPECS[pet.kind].lightRadius;
        if (pLight > 0) {
          punchLight(pet.x, pet.y - 4, pLight + Math.sin(sim.time * 7) * 2);
        }
      }
      mctx.globalCompositeOperation = 'source-over';

      ctx.drawImage(mc, 0, 0, WORLD_WIDTH, WORLD_HEIGHT);

      const drawSoftGlow = (lx: number, ly: number, radius: number, rgb: string, peakAlpha: number) => {
        if (peakAlpha <= 0.01) return;
        if (lx < -radius || lx > WORLD_WIDTH + radius || ly < -radius || ly > WORLD_HEIGHT + radius) return;
        const stamp = getLightGlowStamp(radius, rgb);
        if (!stamp) return;
        const half = stamp.width >> 1;
        const prevAlpha = ctx.globalAlpha;
        ctx.globalAlpha = peakAlpha;
        ctx.drawImage(stamp, lx - half, ly - half);
        ctx.globalAlpha = prevAlpha;
      };

      if (heldLight && heldDef?.lightRgb) {
        const isBasicFlame = heldId === 'torch' || heldId === 'lantern';
        const heldGlowRadius = Math.min(36, Math.max(16, Math.round(playerRadius * 0.72)));
        drawSoftGlow(
          snap(sim.player.x - camX),
          snap(sim.player.y - 4 - camY),
          heldGlowRadius,
          heldDef.lightRgb,
          nightGlow * (isBasicFlame ? 0.18 : 0.24),
        );
      }

      if (accBonuses.lightRadiusBonus + lightBuff > 0) {
        drawSoftGlow(
          snap(sim.player.x - camX),
          snap(sim.player.y - 4 - camY),
          28 + (accBonuses.lightRadiusBonus + lightBuff) * 0.55,
          lightBuff > 0 ? '255, 232, 130' : '120, 245, 224',
          0.18,
        );
      }

      for (const pet of sim.pets) {
        if (pet.mode === 'home' || pet.zone !== sim.activeZone || pet.knockedOutTimer > 0) continue;
        const pLight = PET_SPECS[pet.kind].lightRadius;
        if (pLight > 0) {
          drawSoftGlow(
            snap(pet.x - camX),
            snap(pet.y - 4 - camY),
            Math.round(pLight * 0.74),
            '255, 214, 128',
            nightGlow * 0.24,
          );
        }
      }

      for (const st of visibleLightsScratch) {
        const glowRgb =
          st.kind === 'primordial_stone'
            ? '102, 247, 198'
            : (ITEM_DEFINITIONS[st.kind as ItemId]?.lightRgb ?? '255, 192, 82');
        drawSoftGlow(snap(st.x - camX), snap(st.y - 3 - camY), st.lightRadius * 0.72, glowRgb, nightGlow * 0.24);
      }

      if (inMine) {
        if (sim.activeMineLayout) {
          const up = sim.activeMineLayout.upLadder;
          drawSoftGlow(
            snap(up.tx * TILE_SIZE + TILE_SIZE / 2 - camX),
            snap(up.ty * TILE_SIZE + TILE_SIZE / 2 - camY),
            30,
            sim.mineFloor <= 1 ? '255, 226, 138' : '255, 178, 86',
            0.26,
          );
          if (sim.activeMineLayout.downLadder) {
            const down = sim.activeMineLayout.downLadder;
            drawSoftGlow(
              snap(down.tx * TILE_SIZE + TILE_SIZE / 2 - camX),
              snap(down.ty * TILE_SIZE + TILE_SIZE / 2 - camY),
              22,
              '110, 224, 255',
              0.2,
            );
          }
        }
        for (const stone of visibleCrystalsScratch) {
          const gemGlow = isGemOre(stone.oreKind) ? GEM_ORE_VISUALS[stone.oreKind].glowRgb : '85, 240, 255';
          drawSoftGlow(snap(stone.x - camX), snap(stone.y - 4 - camY), 24, gemGlow, 0.18);
        }
        for (const tuft of visibleGlowMushroomsScratch) {
          drawSoftGlow(snap(tuft.x - camX), snap(tuft.y - 3 - camY), 22, '75, 245, 220', 0.22);
        }
        for (const c of sim.microCritters) {
          if (c.active && c.kind === 'cave_beetle') {
            const bx = snap(c.x - camX);
            const by = snap(c.y - camY);
            if (bx >= -4 && bx <= WORLD_WIDTH + 4 && by >= -4 && by <= WORLD_HEIGHT + 4) {
              ctx.fillStyle = c.color;
              ctx.fillRect(bx, by, 1, 1);
            }
          }
        }
      } else {
        for (const site of visibleMineSites) {
          drawSoftGlow(
            snap(site.centerTx * TILE_SIZE + TILE_SIZE / 2 + 12 - camX),
            snap(site.centerTy * TILE_SIZE + TILE_SIZE / 2 - 10 - camY),
            28,
            '255, 190, 80',
            nightGlow * 0.18,
          );
        }
        for (const roof of visibleRoofsScratch) {
          for (const w of getVillageWindowTiles(roof)) {
            if (!tileMapHas(sim.structuresByTile, w.tx, w.ty)) continue;
            drawSoftGlow(
              snap(w.tx * TILE_SIZE + TILE_SIZE / 2 - camX),
              snap(w.ty * TILE_SIZE + TILE_SIZE / 2 - camY),
              22,
              '255, 204, 92',
              nightGlow * 0.2,
            );
          }
        }
        for (const m of sim.monsters) {
          if (!m.active) continue;
          if (m.kind === 'twilight_wisp') {
            drawSoftGlow(snap(m.x - camX), snap(m.y - 8 - camY), 22, '188, 128, 255', nightGlow * 0.28);
          } else if (m.kind === 'frost_wisp') {
            drawSoftGlow(snap(m.x - camX), snap(m.y - 8 - camY), 22, '120, 232, 255', nightGlow * 0.28);
          } else if (m.kind === 'sun_specter') {
            drawSoftGlow(snap(m.x - camX), snap(m.y - 10 - camY), 24, '255, 182, 74', nightGlow * 0.28);
          } else if (m.kind === 'sand_wraith') {
            drawSoftGlow(snap(m.x - camX), snap(m.y - 10 - camY), 24, '255, 130, 64', nightGlow * 0.28);
          } else if (m.kind === 'hollow_pumpkin' || m.kind === 'ember_hound') {
            drawSoftGlow(snap(m.x - camX), snap(m.y - 8 - camY), 20, '255, 136, 52', nightGlow * 0.24);
          } else if (m.kind === 'hay_behemoth') {
            drawSoftGlow(snap(m.x - camX), snap(m.y - 24 - camY), 22, '255, 198, 72', nightGlow * 0.24);
          } else if (m.kind === 'meadow_wyrm') {
            drawSoftGlow(snap(m.x - camX), snap(m.y - 16 - camY), 24, '164, 255, 130', nightGlow * 0.22);
          } else if (m.kind === 'relic_wisp') {
            drawSoftGlow(snap(m.x - camX), snap(m.y - 10 - camY), 22, '94, 255, 184', nightGlow * 0.28);
          } else if (m.kind === 'fungal_warden') {
            drawSoftGlow(snap(m.x - camX), snap(m.y - 16 - camY), 22, '102, 240, 255', nightGlow * 0.22);
          } else if (m.kind === 'moss_colossus' || m.kind === 'ancient_hydra') {
            drawSoftGlow(snap(m.x - camX), snap(m.y - 20 - camY), 24, '102, 255, 176', nightGlow * 0.24);
          } else if (m.kind === 'petal_weaver' || m.kind === 'mycelium_brute') {
            drawSoftGlow(snap(m.x - camX), snap(m.y - 14 - camY), 22, '226, 145, 255', nightGlow * 0.24);
          } else if (m.kind === 'willow_colossus' || m.kind === 'sylvan_leviathan') {
            drawSoftGlow(snap(m.x - camX), snap(m.y - 20 - camY), 24, '196, 148, 255', nightGlow * 0.25);
          } else if (m.kind === 'flash_sentinel') {
            drawSoftGlow(
              snap(m.x - camX),
              snap(m.y - 20 - camY),
              36,
              (m.bossPhase ?? 1) === 2 ? '255, 217, 102' : '122, 245, 255',
              0.28,
            );
          } else if (m.kind === 'elder_golem') {
            const eg = (m.biomeVariant ? ELDER_GOLEM_VARIANT_GLOW[m.biomeVariant] : undefined) ?? DEFAULT_ELDER_GOLEM_GLOW;
            drawSoftGlow(snap(m.x - camX), snap(m.y - 17 - camY), 22, eg.glowRgb, nightGlow * 0.22);
          }
        }
        if (sim.bossSummon) {
          drawSoftGlow(snap(sim.bossSummon.x - camX), snap(sim.bossSummon.y - 10 - camY), 44, '122, 245, 255', 0.32);
        }
      }

      if (nightGlow > 0.55) {
        for (const m of sim.monsters) {
          if (!m.active) continue;
          if (m.kind === 'scarecrow' && !m.alerted) continue;
          const dir = Math.cos(m.facingAngle) >= -0.05 ? 1 : -1;
          const hop = Math.round(m.hopZ);
          const mx = snap(m.x - camX);
          const my = snap(m.y - hop - camY);
          if (mx < -12 || mx > WORLD_WIDTH + 12 || my < -12 || my > WORLD_HEIGHT + 12) continue;
          if (m.kind === 'elder_golem') {
            // Blind colossus glows from its cracked chest core matching its biome variant
            const eg = (m.biomeVariant ? ELDER_GOLEM_VARIANT_GLOW[m.biomeVariant] : undefined) ?? DEFAULT_ELDER_GOLEM_GLOW;
            const coreColor = m.state === 'windup' ? 'rgba(255, 124, 64, 0.9)' : eg.coreColor;
            ctx.fillStyle = coreColor;
            ctx.fillRect(mx + dir - 1, my - 19, 3, 4);
            continue;
          }
          ctx.fillStyle =
            m.kind === 'golem' || m.kind === 'ice_golem' || m.kind === 'fungal_warden' || m.kind === 'moon_lynx'
              ? 'rgba(95, 235, 255, 0.8)'
              : m.kind === 'stone_sentinel' || m.kind === 'moss_colossus' || m.kind === 'relic_wisp'
                ? 'rgba(107, 255, 184, 0.85)'
                : m.kind === 'twilight_wisp' ||
                    m.kind === 'frost_wisp' ||
                    m.kind === 'petal_weaver' ||
                    m.kind === 'silk_serpent' ||
                    m.kind === 'sylvan_leviathan'
                  ? 'rgba(158, 255, 234, 0.9)'
                  : m.kind === 'sun_specter' ||
                      m.kind === 'scarecrow' ||
                      m.kind === 'hollow_pumpkin' ||
                      m.kind === 'ember_hound' ||
                      m.kind === 'sand_wraith' ||
                      m.kind === 'hay_behemoth' ||
                      m.kind === 'meadow_wyrm' ||
                      m.kind === 'ancient_hydra' ||
                      m.kind === 'twilight_moth' ||
                      m.kind === 'fae_sprite'
                    ? 'rgba(255, 204, 82, 0.88)'
                    : m.kind === 'fen_stalker' ||
                        m.kind === 'briar_sprite' ||
                        m.kind === 'bloom_treant' ||
                        m.kind === 'bark_prowler' ||
                        m.kind === 'ruin_crawler'
                      ? 'rgba(168, 255, 184, 0.85)'
                      : m.kind === 'mycelium_brute' || m.kind === 'willow_colossus'
                        ? 'rgba(229, 168, 255, 0.85)'
                        : m.kind === 'bat' || m.kind === 'stalker' || m.kind === 'moss_spider' || m.kind === 'canyon_scorpion'
                        ? 'rgba(255, 85, 115, 0.82)'
                        : m.kind === 'bog_slime'
                          ? 'rgba(214, 255, 102, 0.72)'
                          : 'rgba(155, 255, 165, 0.55)';
          const ey =
            m.kind === 'hay_behemoth' || m.kind === 'moss_colossus' || m.kind === 'willow_colossus'
              ? 26
              : m.kind === 'meadow_wyrm' || m.kind === 'ancient_hydra' || m.kind === 'sylvan_leviathan'
                ? 20
                : m.kind === 'stone_sentinel' || m.kind === 'ice_golem' || m.kind === 'petal_mantis'
                  ? 18
                  : m.kind === 'sun_specter' || m.kind === 'scarecrow' || m.kind === 'sand_wraith' || m.kind === 'petal_weaver'
                    ? 15
                    : m.kind === 'briar_sprite' || m.kind === 'relic_wisp'
                      ? 14
                      : m.kind === 'golem' ||
                          m.kind === 'hollow_pumpkin' ||
                          m.kind === 'bloom_treant' ||
                          m.kind === 'fungal_warden' ||
                          m.kind === 'bark_prowler' ||
                          m.kind === 'fern_imp' ||
                          m.kind === 'mycelium_brute' ||
                          m.kind === 'moon_lynx' ||
                          m.kind === 'fae_sprite'
                        ? 12
                        : m.kind === 'stalker' || m.kind === 'twilight_wisp' || m.kind === 'frost_wisp' || m.kind === 'ember_hound'
                          ? 10
                          : 6;
          ctx.fillRect(mx + dir * 2, my - ey, 1, 1);
          ctx.fillRect(mx + dir * 4, my - ey, 1, 1);
        }
      }
    } else {
      ctx.fillStyle = skyTint;
      ctx.globalAlpha = skyAlpha;
      ctx.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);
      ctx.globalAlpha = 1;
    }
  }

  // 9b. Low-hunger & Starvation screen-edge vignette (cached gradient mask)
  if (!sim.gameOver && sim.player.hunger <= 15) {
    const starving = sim.player.hunger <= 0;
    const vCanvas = getHungerVignetteCanvas(starving);
    const alpha = starving
      ? Math.min(0.62, 0.28 + 0.14 * Math.sin(sim.time * 4.8) + (sim.starveCueTimer > 1.15 ? 0.14 : 0))
      : (0.08 + 0.06 * Math.sin(sim.time * 2.6)) * ((15 - sim.player.hunger) / 15);
    if (vCanvas) {
      const prevAlpha = ctx.globalAlpha;
      ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
      ctx.drawImage(vCanvas, 0, 0);
      ctx.globalAlpha = prevAlpha;
    }
  }

  if (showPrompts) {
    const it = getInteractTargetPreview(sim);
    if (it) {
      const tw = (it.w ?? 1) * TILE_SIZE;
      const th = (it.h ?? 1) * TILE_SIZE;
      const pulse = Math.round(Math.sin(sim.time * 6) * 0.5 + 0.5);
      const halfW = Math.round(tw / 2) + 1 + pulse;
      const halfH = Math.round(th / 2) + 1 + pulse;
      const cx = snap(it.wx - camX);
      const cy = snap(it.wy - (it.kind === 'guide_npc' || it.kind === 'pet' ? 3 : 0) - camY);
      const left = cx - halfW;
      const right = cx + halfW;
      const top = cy - halfH;
      const bottom = cy + halfH;
      ctx.fillStyle = it.kind === 'pet' ? '#a6f4d0' : '#ffe680';
      ctx.fillRect(left, top, 3, 1);
      ctx.fillRect(left, top, 1, 3);
      ctx.fillRect(right - 2, top, 3, 1);
      ctx.fillRect(right, top, 1, 3);
      ctx.fillRect(left, bottom, 3, 1);
      ctx.fillRect(left, bottom - 2, 1, 3);
      ctx.fillRect(right - 2, bottom, 3, 1);
      ctx.fillRect(right, bottom - 2, 1, 3);
    }
  }

  // 10. Floating Pixel Callouts & Home/Exit Compass
  ctx.font = 'bold 7px "Pixelify Sans", monospace';
  ctx.textAlign = 'center';
  for (const c of sim.callouts) {
    if (!c.active) continue;
    const cx = snap(c.x - camX);
    const cy = snap(c.y - camY);
    ctx.globalAlpha = Math.min(1, c.life / 0.25);
    if (c.text.length > 14) {
      const tw = Math.ceil(ctx.measureText(c.text).width);
      const pw = tw + 10;
      const px = snap(cx - pw / 2);
      const py = cy - 8;
      ctx.fillStyle = '#24160c';
      ctx.fillRect(px - 1, py - 1, pw + 2, 12);
      ctx.fillStyle = '#3d281b';
      ctx.fillRect(px, py, pw, 10);
      ctx.fillStyle = '#755336';
      ctx.fillRect(px, py, pw, 1);
    } else {
      ctx.fillStyle = '#24160c';
      ctx.fillText(c.text, cx - 1, cy);
      ctx.fillText(c.text, cx + 1, cy);
      ctx.fillText(c.text, cx, cy - 1);
    }
    ctx.fillStyle = '#24160c';
    ctx.fillText(c.text, cx, cy + 1);
    ctx.fillStyle = c.color;
    ctx.fillText(c.text, cx, cy);
  }
  ctx.globalAlpha = 1;

  if (showPrompts) {
    drawHomeCompass(ctx, sim);
  }
}
