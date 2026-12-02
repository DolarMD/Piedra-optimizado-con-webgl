import type {
  GrassTuft,
  MineCuriositySpawn,
  MineLayout,
  MineSoftRock,
  MineTileKind,
  OreKind,
  PlacedStructure,
  StoneEntity,
  StoneRockKind,
} from './types';
import { getRockBaseHp, getStoneMaxHp } from './items';
import { getStructureAtTileFromMap, TILE_SIZE, seededHash2D, tileKey } from './world';

export const MAX_MINE_FLOOR = 1;

const mineLayoutCache = new Map<string, MineLayout>();
const MINE_CACHE_LIMIT = 64;
const MINE_TILE_KINDS: readonly MineTileKind[] = ['cave_floor', 'soft_rock', 'cave_water'];
const mineTileChunkCache = new Map<number, Map<number, Uint8Array>>();
const MINE_TILE_SEED_LIMIT = 8;
const MINE_TILE_CHUNK_LIMIT = 512;

function hashString(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function getMineFloorSeed(worldSeed: number, mineId: string, floor: number): number {
  return (Math.imul(worldSeed | 0, 747796405) ^ hashString(`${mineId}:f${floor}`)) >>> 0;
}

function smoothMineNoise(x: number, y: number, seed: number): number {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const xf = x - xi;
  const yf = y - yi;
  const u = xf * xf * (3 - 2 * xf);
  const v = yf * yf * (3 - 2 * yf);
  const n00 = seededHash2D(xi, yi, seed);
  const n10 = seededHash2D(xi + 1, yi, seed);
  const n01 = seededHash2D(xi, yi + 1, seed);
  const n11 = seededHash2D(xi + 1, yi + 1, seed);
  const nx0 = n00 + (n10 - n00) * u;
  const nx1 = n01 + (n11 - n01) * u;
  return nx0 + (nx1 - nx0) * v;
}

export function getMineStratumRockKind(tx: number, ty: number, seed: number): StoneRockKind | 'stone' {
  const d = Math.hypot(tx, ty);
  const stratum = smoothMineNoise(tx / 13, ty / 13, seed + 613);
  const detail = smoothMineNoise(tx / 5.5, ty / 5.5, seed + 641);
  if (d < 22) {
    // Shallow zone uses tier-1 rock strata so starter picks can carve freely
    if (stratum < 0.22) return 'limestone';
    if (stratum < 0.42) return 'travertine';
    if (stratum < 0.62) return 'slate';
    if (stratum < 0.82) return 'granite';
    return detail > 0.72 ? 'stone' : 'sandstone';
  }
  if (d < 48) {
    // Mid zone blends sturdy tier-1 and tier-2 decorative strata
    if (stratum < 0.16) return 'granite';
    if (stratum < 0.30) return 'travertine';
    if (stratum < 0.44) return 'sandstone';
    if (stratum < 0.64) return 'marble';
    if (stratum < 0.84) return 'quartzite';
    return 'jadeite';
  }
  // Deep zone introduces basalt and obsidian seams
  if (stratum < 0.16) return 'slate';
  if (stratum < 0.32) return 'marble';
  if (stratum < 0.48) return 'quartzite';
  if (stratum < 0.66) return 'jadeite';
  if (stratum < 0.85) return 'basalt';
  return 'obsidian';
}

function isNearCaveWater(tx: number, ty: number, seed: number): boolean {
  for (let dy = -2; dy <= 2; dy++) {
    for (let dx = -2; dx <= 2; dx++) {
      if (dx === 0 && dy === 0) continue;
      if (evaluateInfiniteMineTile(tx + dx, ty + dy, seed) === 'cave_water') {
        return true;
      }
    }
  }
  return false;
}

/**
 * Infinite procedural underground terrain evaluator.
 * Most of the cavern (~74%) is solid mineable rock (`soft_rock`),
 * laced with sparse winding cave routes & small natural cavern pockets (`cave_floor`)
 * that players break into by digging through the stone.
 */
function evaluateInfiniteMineTileRaw(tx: number, ty: number, seed: number): MineTileKind {
  const d = Math.hypot(tx, ty);
  // Small starter chamber around the exit ladder at (0, -2) and spawn at (0, 1)
  if (d <= 4.1) return 'cave_floor';
  // Brief starter drift opening south-east so the player sees both packed rock and a natural pocket nearby
  if (tx >= -1 && tx <= 1 && ty >= 3 && ty <= 5) return 'cave_floor';

  const warpX = (smoothMineNoise(tx / 11, ty / 11, seed + 101) - 0.5) * 2.2;
  const warpY = (smoothMineNoise(tx / 11, ty / 11, seed + 211) - 0.5) * 2.2;

  // Winding cave tunnel routes (ridge near 0.5 -> narrow 1-2 tile passages)
  const routeFieldA = smoothMineNoise(tx / 8.5 + warpX, ty / 8.5 + warpY, seed + 17);
  const ridgeA = Math.abs(routeFieldA - 0.5) * 2;
  const routeFieldB = smoothMineNoise(tx / 14 - warpY * 0.7, ty / 14 + warpX * 0.7, seed + 53);
  const ridgeB = Math.abs(routeFieldB - 0.5) * 2;

  // Occasional small natural cave pockets (with subterranean water pools in deep centers)
  const chamber = smoothMineNoise(tx / 9.5, ty / 9.5, seed + 97);
  const breakGate = smoothMineNoise(tx / 18, ty / 18, seed + 149);

  if (d > 7.5 && chamber > 0.785) {
    return 'cave_water';
  }
  if ((ridgeA < 0.052 && breakGate > 0.36) || (ridgeB < 0.036 && breakGate > 0.48) || chamber > 0.735) {
    return 'cave_floor';
  }
  return 'soft_rock';
}

export function evaluateInfiniteMineTile(tx: number, ty: number, seed: number): MineTileKind {
  const cx = tx >> 4;
  const cy = ty >> 4;
  if (cx < -32768 || cx >= 32768 || cy < -32768 || cy >= 32768) {
    return evaluateInfiniteMineTileRaw(tx, ty, seed);
  }
  let seedMap = mineTileChunkCache.get(seed);
  if (!seedMap) {
    if (mineTileChunkCache.size >= MINE_TILE_SEED_LIMIT) {
      const oldestSeed = mineTileChunkCache.keys().next().value;
      if (oldestSeed !== undefined) mineTileChunkCache.delete(oldestSeed);
    }
    seedMap = new Map<number, Uint8Array>();
    mineTileChunkCache.set(seed, seedMap);
  }
  const cKey = (cx + 32768) * 65536 + (cy + 32768);
  let chunk = seedMap.get(cKey);
  if (!chunk) {
    if (seedMap.size >= MINE_TILE_CHUNK_LIMIT) {
      const oldestChunk = seedMap.keys().next().value;
      if (oldestChunk !== undefined) seedMap.delete(oldestChunk);
    }
    chunk = new Uint8Array(256);
    const startTx = cx << 4;
    const startTy = cy << 4;
    let idx = 0;
    for (let ly = 0; ly < 16; ly++) {
      const wty = startTy + ly;
      for (let lx = 0; lx < 16; lx++) {
        const k = evaluateInfiniteMineTileRaw(startTx + lx, wty, seed);
        chunk[idx++] = k === 'soft_rock' ? 1 : k === 'cave_water' ? 2 : 0;
      }
    }
    seedMap.set(cKey, chunk);
  }
  return MINE_TILE_KINDS[chunk[((ty & 15) << 4) | (tx & 15)]];
}

export function generateMineRockForTile(
  tx: number,
  ty: number,
  seed: number,
  carvedSoftRocks?: Set<string>,
): MineSoftRock | null {
  const key = tileKey(tx, ty);
  if (carvedSoftRocks?.has(key)) return null;
  if (evaluateInfiniteMineTile(tx, ty, seed) !== 'soft_rock') return null;

  const dist = Math.hypot(tx, ty);
  const rockKind = getMineStratumRockKind(tx, ty, seed);
  const baseHp = 24 + Math.min(44, Math.floor(dist / 12) * 4);
  const rockHpFloor = Math.round(getRockBaseHp(rockKind) * 0.48);
  const hp = Math.max(baseHp, rockHpFloor);

  // Clustered mineral veins inside solid diggable rock
  const veinNoise = smoothMineNoise(tx / 3.2, ty / 3.2, seed + 409);
  const localRoll = seededHash2D(tx * 29 + 7, ty * 43 + 11, seed + 433);
  let oreKind: OreKind = 'stone';
  if (veinNoise > 0.58 && localRoll > 0.42) {
    const oreRoll = seededHash2D(tx * 61 - 5, ty * 37 + 19, seed + 467);
    if (dist < 18) {
      oreKind = oreRoll > 0.46 ? 'copper' : 'coal';
    } else if (dist < 38) {
      if (oreRoll > 0.54) oreKind = 'iron';
      else if (oreRoll > 0.22) oreKind = 'copper';
      else oreKind = 'coal';
    } else if (dist < 60) {
      if (oreRoll > 0.90) oreKind = 'amethyst';
      else if (oreRoll > 0.68) oreKind = 'silver';
      else if (oreRoll > 0.34) oreKind = 'iron';
      else if (oreRoll > 0.14) oreKind = 'copper';
      else oreKind = 'coal';
    } else {
      if (oreRoll > 0.955) oreKind = 'ruby';
      else if (oreRoll > 0.915) oreKind = 'sapphire';
      else if (oreRoll > 0.875) oreKind = 'emerald';
      else if (oreRoll > 0.835) oreKind = 'amethyst';
      else if (oreRoll > 0.72) oreKind = 'gold';
      else if (oreRoll > 0.60) oreKind = 'crystal';
      else if (oreRoll > 0.44) oreKind = 'silver';
      else if (oreRoll > 0.24) oreKind = 'iron';
      else if (oreRoll > 0.12) oreKind = 'copper';
      else oreKind = 'coal';
    }
  } else {
    // Non-mineral geological pockets: clay seams near water, fossils in limestone/slate, amber & geodes deeper
    const nearWater = dist > 6.5 && isNearCaveWater(tx, ty, seed);
    const pocketNoise = smoothMineNoise(tx / 4.4, ty / 4.4, seed + 521);
    const pocketRoll = seededHash2D(tx * 47 + 13, ty * 31 + 29, seed + 547);
    if (nearWater && pocketRoll > 0.46) {
      oreKind = 'clay';
    } else if (pocketNoise > 0.55 && pocketRoll > 0.52) {
      const kindRoll = seededHash2D(tx * 19 + 3, ty * 53 + 7, seed + 577);
      if (kindRoll < 0.28) oreKind = 'clay';
      else if (kindRoll < 0.56) oreKind = 'fossil';
      else if (kindRoll < 0.82) oreKind = 'amber';
      else oreKind = dist > 14 ? 'geode' : 'fossil';
    }
  }

  return {
    tx,
    ty,
    hp,
    maxHp: hp,
    hitFlash: 0,
    oreKind,
    rockKind,
  };
}

export function generateMineStoneForTile(
  tx: number,
  ty: number,
  seed: number,
  depletedKeys?: Set<string>,
): StoneEntity | null {
  const key = tileKey(tx, ty);
  if (depletedKeys?.has(key)) return null;
  if (Math.hypot(tx, ty) <= 4.8) return null;
  if (evaluateInfiniteMineTile(tx, ty, seed) !== 'cave_floor') return null;

  const wallAdj =
    (evaluateInfiniteMineTile(tx + 1, ty, seed) === 'soft_rock' ? 1 : 0) +
    (evaluateInfiniteMineTile(tx - 1, ty, seed) === 'soft_rock' ? 1 : 0) +
    (evaluateInfiniteMineTile(tx, ty + 1, seed) === 'soft_rock' ? 1 : 0) +
    (evaluateInfiniteMineTile(tx, ty - 1, seed) === 'soft_rock' ? 1 : 0);

  const roll = seededHash2D(tx * 43 + 11, ty * 59 + 13, seed + 809);
  const cutoff = wallAdj >= 1 ? 0.90 : 0.965;
  if (roll < cutoff) return null;

  const dist = Math.hypot(tx, ty);
  const rockKind = getMineStratumRockKind(tx, ty, seed);
  const oreRoll = seededHash2D(tx * 23 - 5, ty * 67 + 19, seed + 823);
  let oreKind: OreKind = 'stone';
  if (dist < 18) {
    if (oreRoll > 0.78) oreKind = 'coal';
    else if (oreRoll > 0.40) oreKind = 'copper';
  } else if (dist < 38) {
    if (oreRoll > 0.54) oreKind = 'iron';
    else if (oreRoll > 0.26) oreKind = 'copper';
    else if (oreRoll > 0.12) oreKind = 'coal';
  } else if (dist < 60) {
    if (oreRoll > 0.90) oreKind = 'amethyst';
    else if (oreRoll > 0.70) oreKind = 'silver';
    else if (oreRoll > 0.36) oreKind = 'iron';
    else if (oreRoll > 0.18) oreKind = 'copper';
    else if (oreRoll > 0.08) oreKind = 'coal';
  } else {
    if (oreRoll > 0.955) oreKind = 'ruby';
    else if (oreRoll > 0.915) oreKind = 'sapphire';
    else if (oreRoll > 0.875) oreKind = 'emerald';
    else if (oreRoll > 0.835) oreKind = 'amethyst';
    else if (oreRoll > 0.72) oreKind = 'gold';
    else if (oreRoll > 0.60) oreKind = 'crystal';
    else if (oreRoll > 0.44) oreKind = 'silver';
    else if (oreRoll > 0.24) oreKind = 'iron';
    else if (oreRoll > 0.12) oreKind = 'coal';
    else if (oreRoll > 0.05) oreKind = 'copper';
  }

  if (oreKind === 'stone') {
    const nearWater = isNearCaveWater(tx, ty, seed);
    const nonMinRoll = seededHash2D(tx * 31 + 17, ty * 47 - 9, seed + 859);
    if (nearWater && nonMinRoll > 0.35) {
      oreKind = 'clay';
    } else if (nonMinRoll > 0.55) {
      const k = seededHash2D(tx * 17 - 11, ty * 29 + 5, seed + 877);
      if (k < 0.28) oreKind = 'clay';
      else if (k < 0.56) oreKind = 'fossil';
      else if (k < 0.80) oreKind = 'amber';
      else oreKind = 'geode';
    }
  }

  const size: 'small' | 'medium' = roll > 0.965 ? 'medium' : 'small';
  const baseOreHp = getStoneMaxHp(oreKind, size);
  const rockBasedHp =
    oreKind === 'stone'
      ? getRockBaseHp(rockKind) + (size === 'medium' ? 24 : 0)
      : Math.max(baseOreHp, Math.round(getRockBaseHp(rockKind) * 0.7));
  const hp = Math.max(baseOreHp, rockBasedHp);
  return {
    id: `mstone:${tx},${ty}`,
    tx,
    ty,
    x: tx * TILE_SIZE + TILE_SIZE / 2,
    y: ty * TILE_SIZE + TILE_SIZE / 2,
    oreKind,
    rockKind,
    hp,
    maxHp: hp,
    depleted: false,
    regrowTimer: 0,
    hitFlash: 0,
    size,
  };
}

export function generateMineMushroomForTile(
  tx: number,
  ty: number,
  seed: number,
): GrassTuft | null {
  if (Math.hypot(tx, ty) <= 4.8) return null;
  if (evaluateInfiniteMineTile(tx, ty, seed) !== 'cave_floor') return null;

  const wallAdj =
    (evaluateInfiniteMineTile(tx + 1, ty, seed) === 'soft_rock' ? 1 : 0) +
    (evaluateInfiniteMineTile(tx - 1, ty, seed) === 'soft_rock' ? 1 : 0) +
    (evaluateInfiniteMineTile(tx, ty + 1, seed) === 'soft_rock' ? 1 : 0) +
    (evaluateInfiniteMineTile(tx, ty - 1, seed) === 'soft_rock' ? 1 : 0);
  if (wallAdj === 0) return null;

  const mRoll = seededHash2D(tx * 71 + 9, ty * 41 + 17, seed + 911);
  if (mRoll < 0.89) return null;

  const ox = seededHash2D(tx * 13, ty * 29, seed + 929);
  const oy = seededHash2D(tx * 37, ty * 19, seed + 937);
  const floraRoll = seededHash2D(tx * 53 + 3, ty * 61 + 7, seed + 941);
  const kind =
    floraRoll < 0.28
      ? 'cave_root'
      : floraRoll < 0.60
        ? 'blue_mushroom'
        : 'glow_mushroom';
  return {
    id: `msh:${tx},${ty}`,
    tx,
    ty,
    x: tx * TILE_SIZE + 2 + Math.floor(ox * 4),
    y: ty * TILE_SIZE + 2 + Math.floor(oy * 4),
    kind,
    hp: 10,
    maxHp: 10,
    isCut: false,
    regrowTimer: 0,
    bendX: 0,
    bendY: 0,
    bendVx: 0,
    bendVy: 0,
    phaseOffset: ox * Math.PI * 2,
  };
}

export function generateMineCuriosityForTile(
  tx: number,
  ty: number,
  seed: number,
): MineCuriositySpawn | null {
  if (Math.hypot(tx, ty) <= 6.5) return null;
  if (evaluateInfiniteMineTile(tx, ty, seed) !== 'cave_floor') return null;

  const wallAdj =
    (evaluateInfiniteMineTile(tx + 1, ty, seed) === 'soft_rock' ? 1 : 0) +
    (evaluateInfiniteMineTile(tx - 1, ty, seed) === 'soft_rock' ? 1 : 0) +
    (evaluateInfiniteMineTile(tx, ty + 1, seed) === 'soft_rock' ? 1 : 0) +
    (evaluateInfiniteMineTile(tx, ty - 1, seed) === 'soft_rock' ? 1 : 0);
  if (wallAdj === 0) return null;

  // Keep curiosity alcoves clean from boulders and mushrooms on the same tile
  if (generateMineStoneForTile(tx, ty, seed) || generateMineMushroomForTile(tx, ty, seed)) {
    return null;
  }

  const cRoll = seededHash2D(tx * 83 + 23, ty * 97 + 31, seed + 967);
  if (cRoll < 0.985) return null;

  const typeRoll = seededHash2D(tx * 37 + 11, ty * 73 - 13, seed + 991);
  const kind: MineCuriositySpawn['kind'] =
    typeRoll < 0.48 ? 'mine_urn' : typeRoll < 0.80 ? 'miner_crate' : 'fossil_relic';
  return { kind, tx, ty };
}

export function generateMineLayout(worldSeed: number, mineId: string, floor = 1): MineLayout {
  const normalizedFloor = 1;
  const cacheKey = `${worldSeed}:${mineId}:${normalizedFloor}`;
  const cached = mineLayoutCache.get(cacheKey);
  if (cached) return cached;

  const seed = getMineFloorSeed(worldSeed, mineId, normalizedFloor);
  const halfW = 999999;
  const halfH = 999999;
  const tiles = new Map<string, MineTileKind>();
  const upLadder = { tx: 0, ty: -2 };
  const downLadder: { tx: number; ty: number } | null = null;

  const initialSoftRocks = new Map<string, MineSoftRock>();
  const initialStones = new Map<string, StoneEntity>();
  const initialMushrooms = new Map<string, GrassTuft>();
  const initialCuriosities = new Map<string, MineCuriositySpawn>();

  // Seed initial ±24 tile pocket around the mine entrance
  for (let ty = -24; ty <= 24; ty++) {
    for (let tx = -24; tx <= 24; tx++) {
      const key = tileKey(tx, ty);
      const kind = evaluateInfiniteMineTile(tx, ty, seed);
      tiles.set(key, kind);
      if (kind === 'soft_rock') {
        const rock = generateMineRockForTile(tx, ty, seed);
        if (rock) initialSoftRocks.set(key, rock);
      } else if (kind === 'cave_floor') {
        const st = generateMineStoneForTile(tx, ty, seed);
        if (st) initialStones.set(key, st);
        else {
          const mush = generateMineMushroomForTile(tx, ty, seed);
          if (mush) initialMushrooms.set(key, mush);
          else {
            const curiosity = generateMineCuriosityForTile(tx, ty, seed);
            if (curiosity) initialCuriosities.set(key, curiosity);
          }
        }
      }
    }
  }

  const layout: MineLayout = {
    mineId,
    floor: floor >= 1 ? 1 : 1,
    seed,
    halfW,
    halfH,
    upLadder,
    downLadder,
    tiles,
    initialSoftRocks,
    initialStones,
    initialMushrooms,
    initialCuriosities,
    starterLightTiles: [{ tx: upLadder.tx, ty: upLadder.ty }],
  };

  if (mineLayoutCache.size >= MINE_CACHE_LIMIT) {
    mineLayoutCache.clear();
  }
  mineLayoutCache.set(cacheKey, layout);
  return layout;
}

export function getMineTileAt(
  tx: number,
  ty: number,
  layout: MineLayout,
  carvedSoftRocks?: Set<string>,
): MineTileKind {
  const base = evaluateInfiniteMineTile(tx, ty, layout.seed);
  if (base !== 'soft_rock' || !carvedSoftRocks || carvedSoftRocks.size === 0) {
    return base;
  }
  return carvedSoftRocks.has(tileKey(tx, ty)) ? 'cave_floor' : 'soft_rock';
}

export function isMinePointBlocked(
  x: number,
  y: number,
  layout: MineLayout,
  carvedSoftRocks: Set<string>,
  structuresByTile?: Map<string, PlacedStructure>,
): boolean {
  const tx = Math.floor(x / TILE_SIZE);
  const ty = Math.floor(y / TILE_SIZE);
  const kind = getMineTileAt(tx, ty, layout, carvedSoftRocks);
  if (kind !== 'cave_floor') return true;
  if (structuresByTile) {
    const struct = getStructureAtTileFromMap(structuresByTile, tx, ty);
    if (struct && struct.blocksMovement) return true;
  }
  return false;
}
