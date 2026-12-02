import { getStructureFootprint } from './items';
import {
  canFitSiteStruct as canFitStruct,
  clearSiteStruct as clearStruct,
  fillSiteFloorRect as fillFloorRect,
  makeSiteLootSlots,
  mapSiteBox as mapBox,
  setSiteFloor as setFloor,
  setSiteStruct as setStruct,
  setSiteStructIfEmpty as setStructIfEmpty,
  type SiteGridBuilder as BuildBuilder,
} from './siteBuilder';
import type {
  BiomeId,
  CropKind,
  FloorKind,
  InventorySlot,
  ItemId,
  StructureKind,
  VillageBuildingRole,
  VillageLayout,
  VillageRoofStyle,
  VillageSize,
  WorldSite,
} from './types';
import { seededHash2D, tileKey } from './world';

const VILLAGE_PREFIXES_BY_SIZE: Record<VillageSize, string[]> = {
  small: ['Caserío', 'Aldea', 'Rincón', 'Villorrio'],
  medium: ['Pueblo', 'Aldea', 'Valverde', 'Burgo'],
  large: ['Villa', 'Villa Mayor', 'Plaza', 'Comarca'],
  grand: ['Ciudadela', 'Villa Real', 'Gran Plaza', 'Bastión'],
};

const VILLAGE_ROOTS_BY_BIOME: Record<BiomeId, string[]> = {
  dawn_meadow: ['Roble Blanco', 'Alborada', 'Trigal', 'Prado Claro', 'Sauce'],
  mossy_ruins: ['Musgo', 'Piedraluz', 'Helecho', 'Bruma Verde', 'Fuente'],
  twilight_garden: ['Brezo', 'Valle Azul', 'Lirio', 'Serena', 'Estrella'],
  golden_terrace: ['Dorada', 'Espiga', 'Solana', 'Miel', 'Ámbar'],
  autumn_maple: ['Arce Rojo', 'Otoñal', 'Hojadorada', 'Cosecha', 'Ocaso'],
  frost_pine: ['Nievealta', 'Escarcha', 'Ventisquero', 'Pino Blanco', 'Boreal'],
  misty_fen: ['Brumales', 'Juncal', 'Turbera', 'Sauce Oscuro', 'Laguna'],
  red_canyon: ['Terracota', 'Cañón Rojo', 'Oasis', 'Solana Alta', 'Mirador'],
};

export function getVillageName(site: WorldSite): string {
  const size = site.villageSize ?? 'medium';
  const prefixes = VILLAGE_PREFIXES_BY_SIZE[size];
  const roots = VILLAGE_ROOTS_BY_BIOME[site.biome] ?? VILLAGE_ROOTS_BY_BIOME.dawn_meadow;
  const pIdx = Math.floor(seededHash2D(site.regionX, site.regionY, site.seed + 11) * prefixes.length) % prefixes.length;
  const rIdx = Math.floor(seededHash2D(site.regionY, site.regionX, site.seed + 29) * roots.length) % roots.length;
  return `${prefixes[pIdx]} ${roots[rIdx]}`;
}

export function getVillageSizeLabel(size: VillageSize): string {
  switch (size) {
    case 'grand':
      return 'Ciudadela';
    case 'large':
      return 'Aldea Grande';
    case 'medium':
      return 'Aldea Mediana';
    default:
      return 'Aldea Pequeña';
  }
}

function makeLootSlots(seed: number, pool: Array<[ItemId, number]>): Array<InventorySlot | null> {
  return makeSiteLootSlots(seed, pool, { stepX: 17, stepY: 13, seedOffset: 101, minRoll: 0.32 });
}

function pickRoofStyle(biome: BiomeId, role: VillageBuildingRole, seed: number): VillageRoofStyle {
  if (role === 'smithy' || role === 'tower') return 'slate';
  if (role === 'hall') return biome === 'frost_pine' ? 'slate' : 'terracotta';
  if (role === 'store' || role === 'tavern') return biome === 'red_canyon' ? 'terracotta' : 'timber';
  const r = seededHash2D(seed, role.length, seed + 409);
  if (biome === 'golden_terrace' || biome === 'red_canyon') return r < 0.68 ? 'terracotta' : 'thatch';
  if (biome === 'autumn_maple') return r < 0.55 ? 'timber' : 'terracotta';
  if (biome === 'frost_pine') return r < 0.65 ? 'slate' : 'timber';
  if (biome === 'misty_fen') return r < 0.6 ? 'mossy' : 'slate';
  if (biome === 'mossy_ruins' || biome === 'twilight_garden') return r < 0.6 ? 'slate' : 'timber';
  return r < 0.55 ? 'thatch' : 'terracotta';
}



type DoorSide = 'south' | 'north' | 'east' | 'west';

function addBuilding(
  b: BuildBuilder,
  id: string,
  tx1: number,
  ty1: number,
  tx2: number,
  ty2: number,
  doorSide: DoorSide,
  role: VillageBuildingRole,
  subSeed: number,
  opts?: { withStepLanterns?: boolean },
): void {
  const wallKind: StructureKind = role === 'smithy' || role === 'hall' || role === 'tower' ? 'stone_wall' : 'wood_wall';
  const floorKind: FloorKind = role === 'smithy' || role === 'store' || role === 'tower' ? 'stone_floor' : 'wood_floor';

  fillFloorRect(b, tx1, ty1, tx2, ty2, floorKind);

  const doorWidth = 2;
  const midX = Math.floor((tx1 + tx2 - 1) / 2);
  const midY = Math.floor((ty1 + ty2 - 1) / 2);
  let doorTx = midX;
  let doorTy = ty2;
  let stepTx = midX;
  let stepTy = ty2 + 1;
  if (doorSide === 'north') {
    doorTx = midX;
    doorTy = ty1;
    stepTx = midX;
    stepTy = ty1 - 1;
  } else if (doorSide === 'west') {
    doorTx = tx1;
    doorTy = midY;
    stepTx = tx1 - 1;
    stepTy = midY;
  } else if (doorSide === 'east') {
    doorTx = tx2;
    doorTy = midY;
    stepTx = tx2 + 1;
    stepTy = midY;
  }

  const isDoorTile = (tx: number, ty: number): boolean => {
    if (doorSide === 'north' || doorSide === 'south') {
      return ty === doorTy && (tx === doorTx || tx === doorTx + 1);
    }
    return tx === doorTx && (ty === doorTy || ty === doorTy + 1);
  };

  if (doorSide === 'north' || doorSide === 'south') {
    setFloor(b, stepTx, stepTy, 'stone_floor');
    setFloor(b, stepTx + 1, stepTy, 'stone_floor');
    clearStruct(b, stepTx, stepTy);
    clearStruct(b, stepTx + 1, stepTy);
  } else {
    setFloor(b, stepTx, stepTy, 'stone_floor');
    setFloor(b, stepTx, stepTy + 1, 'stone_floor');
    clearStruct(b, stepTx, stepTy);
    clearStruct(b, stepTx, stepTy + 1);
  }

  const wallKeys: string[] = [];
  for (let ty = ty1; ty <= ty2; ty++) {
    for (let tx = tx1; tx <= tx2; tx++) {
      const isEdge = tx === tx1 || tx === tx2 || ty === ty1 || ty === ty2;
      if (!isEdge) continue;
      if (isDoorTile(tx, ty)) {
        clearStruct(b, tx, ty);
        continue;
      }
      setStruct(b, tx, ty, wallKind);
      wallKeys.push(tileKey(tx, ty));
    }
  }

  const insideTiles = new Set<string>();
  if (doorSide === 'south' || doorSide === 'north') {
    const iy = doorSide === 'south' ? ty2 - 1 : ty1 + 1;
    clearStruct(b, doorTx, iy);
    clearStruct(b, doorTx + 1, iy);
    insideTiles.add(tileKey(doorTx, iy));
    insideTiles.add(tileKey(doorTx + 1, iy));
  } else {
    const ix = doorSide === 'east' ? tx2 - 1 : tx1 + 1;
    clearStruct(b, ix, doorTy);
    clearStruct(b, ix, doorTy + 1);
    insideTiles.add(tileKey(ix, doorTy));
    insideTiles.add(tileKey(ix, doorTy + 1));
  }

  const ix1 = tx1 + 1;
  const iy1 = ty1 + 1;
  const ix2 = tx2 - 1;
  const iy2 = ty2 - 1;

  const placeSafe = (
    tx: number,
    ty: number,
    kind: StructureKind,
    pOpts?: { rotation?: number; chestSlots?: Array<InventorySlot | null> },
  ): boolean => {
    const rot = pOpts?.rotation ?? 0;
    const fp = getStructureFootprint(kind, rot);
    if (tx < ix1 || tx + fp.w - 1 > ix2 || ty < iy1 || ty + fp.h - 1 > iy2) return false;
    for (let dy = 0; dy < fp.h; dy++) {
      for (let dx = 0; dx < fp.w; dx++) {
        const k = tileKey(tx + dx, ty + dy);
        if (insideTiles.has(k) || b.occupiedOwner.has(k) || b.farmMap.has(k)) return false;
      }
    }
    setStruct(b, tx, ty, kind, pOpts);
    return true;
  };

  const backY = (h = 1) => (doorSide === 'north' ? iy2 - h + 1 : iy1);
  const frontY = (h = 1) => (doorSide === 'north' ? iy1 : iy2 - h + 1);
  const midRowY = (h = 1) => {
    if (doorSide === 'north') return Math.max(iy1 + 1, iy2 - 2 - h);
    return Math.min(iy2 - h, iy1 + 3);
  };
  const backX = (w = 1) => (doorSide === 'west' ? ix2 - w + 1 : ix1);
  const frontX = (w = 1) => (doorSide === 'west' ? ix1 : ix2 - w + 1);
  const useBackRow = doorSide === 'north' || doorSide === 'south';

  if (role === 'cottage') {
    if (useBackRow) {
      placeSafe(ix1, backY(2), 'cozy_bed');
      placeSafe(ix2 - 1, backY(1), 'chest', {
        chestSlots: makeLootSlots(subSeed, [
          ['bread', 2],
          ['wheat_seeds', 4],
          ['berry', 4],
          ['torch', 2],
        ]),
      });
      placeSafe(ix1, midRowY(2), 'wood_table');
      placeSafe(ix1 + 2, midRowY(1), 'wood_chair', { rotation: 0 });
      placeSafe(ix2, frontY(1), 'flower_pot');
    } else {
      placeSafe(backX(1), iy1, 'cozy_bed');
      placeSafe(backX(2), iy2, 'chest', {
        chestSlots: makeLootSlots(subSeed, [
          ['bread', 2],
          ['wheat_seeds', 4],
          ['berry', 4],
          ['torch', 2],
        ]),
      });
      placeSafe(frontX(2), iy1, 'wood_table');
      placeSafe(frontX(1), iy2, 'wood_chair', { rotation: 0 });
    }
  } else if (role === 'smithy') {
    placeSafe(ix1, backY(2), 'furnace');
    placeSafe(ix2 - 1, backY(1), 'workbench');
    placeSafe(ix1, frontY(1), 'chest', {
      chestSlots: makeLootSlots(subSeed, [
        ['coal', 4],
        ['copper_ore', 3],
        ['stone', 6],
        ['iron_ore', 2],
      ]),
    });
    if (!placeSafe(ix2 - 1, midRowY(1), 'anvil')) {
      placeSafe(ix2, frontY(1), 'anvil');
    }
    if (!placeSafe(ix2 - 1, frontY(2), 'wood_table')) {
      placeSafe(ix2, midRowY(1), 'lantern');
    }
  } else if (role === 'bakery') {
    placeSafe(ix1, backY(2), 'campfire');
    placeSafe(ix2 - 1, backY(1), 'chest', {
      chestSlots: makeLootSlots(subSeed, [
        ['bread', 3],
        ['wheat', 5],
        ['carrot_soup', 1],
        ['apple', 3],
      ]),
    });
    placeSafe(ix1, midRowY(2), 'wood_table');
    placeSafe(ix1 + 2, midRowY(1), 'wood_chair', { rotation: 0 });
    placeSafe(ix2, frontY(2), 'cozy_bed') || placeSafe(ix2, frontY(1), 'lantern');
  } else if (role === 'tavern') {
    placeSafe(ix1, backY(2), 'campfire');
    placeSafe(ix2 - 1, backY(1), 'chest', {
      chestSlots: makeLootSlots(subSeed, [
        ['cooked_meat', 2],
        ['bread', 3],
        ['carrot_soup', 2],
        ['apple', 3],
      ]),
    });
    placeSafe(ix1, midRowY(2), 'wood_table');
    placeSafe(ix1 + 2, midRowY(1), 'wood_chair', { rotation: 0 });
    placeSafe(ix2 - 1, midRowY(2), 'wood_table');
  } else if (role === 'store') {
    placeSafe(ix1, backY(1), 'chest', {
      chestSlots: makeLootSlots(subSeed, [
        ['wood', 8],
        ['stone', 6],
        ['fiber', 5],
        ['torch', 3],
      ]),
    });
    placeSafe(ix2 - 1, backY(1), 'workbench');
    placeSafe(ix1, frontY(1), 'hay_bale');
    placeSafe(ix2 - 1, midRowY(1), 'chest', {
      chestSlots: makeLootSlots(subSeed + 37, [
        ['wheat_seeds', 5],
        ['carrot_seeds', 3],
        ['pumpkin_seeds', 2],
      ]),
    });
  } else if (role === 'hall') {
    placeSafe(ix1, backY(2), 'wood_table');
    placeSafe(ix1 + 2, backY(1), 'wood_chair', { rotation: 0 });
    placeSafe(ix2 - 1, backY(1), 'chest', {
      chestSlots: makeLootSlots(subSeed, [
        ['copper_ingot', 2],
        ['lantern', 2],
        ['bread', 3],
        ['stone', 6],
      ]),
    });
    placeSafe(ix2 - 3, backY(2), 'wood_table');
    placeSafe(ix1, frontY(1), 'flower_pot');
    placeSafe(ix2, frontY(1), 'flower_pot');
  } else if (role === 'tower') {
    placeSafe(ix1, backY(1), 'lantern');
    placeSafe(ix2 - 1, backY(1), 'chest', {
      chestSlots: makeLootSlots(subSeed, [
        ['torch', 3],
        ['stone', 5],
        ['bread', 2],
        ['wood_sword', 1],
      ]),
    });
    placeSafe(ix1, frontY(2), 'wood_table');
    placeSafe(ix2, frontY(1), 'wood_chair', { rotation: 0 });
  }

  if (opts?.withStepLanterns && (doorSide === 'south' || doorSide === 'north')) {
    if (doorTx + 2 <= tx2) setStructIfEmpty(b, doorTx + 2, stepTy, 'lantern');
  }

  const w = tx2 - tx1 + 1;
  const h = ty2 - ty1 + 1;
  const roofAxis: 'ew' | 'ns' = h > w ? 'ns' : 'ew';
  const hasChimney = role === 'smithy' || role === 'bakery' || role === 'hall' || role === 'tavern';
  b.roofs.push({
    id,
    siteId: b.siteId,
    tx1,
    ty1,
    tx2,
    ty2,
    style: pickRoofStyle(b.biome, role, subSeed),
    role,
    doorTx,
    doorTy,
    doorWidth,
    doorSide,
    roofAxis,
    hasChimney,
    chimneyTx: ix1,
    chimneyTy: iy1,
    wallKeys,
  });
}

function addFencedFarm(
  b: BuildBuilder,
  tx1: number,
  ty1: number,
  tx2: number,
  ty2: number,
  gateSide: DoorSide,
  subSeed: number,
): void {
  const midX = Math.floor((tx1 + tx2 - 1) / 2);
  const midY = Math.floor((ty1 + ty2 - 1) / 2);

  for (let ty = ty1; ty <= ty2; ty++) {
    for (let tx = tx1; tx <= tx2; tx++) {
      const isEdge = tx === tx1 || tx === tx2 || ty === ty1 || ty === ty2;
      if (isEdge) {
        const isGate =
          (gateSide === 'north' && ty === ty1 && (tx === midX || tx === midX + 1)) ||
          (gateSide === 'south' && ty === ty2 && (tx === midX || tx === midX + 1)) ||
          (gateSide === 'west' && tx === tx1 && (ty === midY || ty === midY + 1)) ||
          (gateSide === 'east' && tx === tx2 && (ty === midY || ty === midY + 1));
        if (isGate) {
          setStruct(b, tx, ty, 'fence_gate', { isOpen: true });
          setFloor(b, tx, ty, 'stone_floor');
        } else {
          setStruct(b, tx, ty, 'wood_fence');
        }
      } else {
        const isHaySpot =
          tx === tx1 + 1 && ty === ty2 - 1 && gateSide !== 'south' && gateSide !== 'west';
        if (isHaySpot && canFitStruct(b, tx, ty, 'hay_bale')) {
          setStruct(b, tx, ty, 'hay_bale');
        } else if (!b.occupiedOwner.has(tileKey(tx, ty))) {
          const rowCrop: CropKind =
            Math.floor((ty - ty1) / 2) % 3 === 0 ? 'wheat' : Math.floor((ty - ty1) / 2) % 3 === 1 ? 'carrot' : 'pumpkin';
          const stageRoll = seededHash2D(tx * 13, ty * 19, subSeed + 601);
          const stage = stageRoll > 0.65 ? 3 : stageRoll > 0.30 ? 2 : 1;
          b.farmMap.set(tileKey(tx, ty), { tx, ty, cropKind: rowCrop, stage });
        }
      }
    }
  }
}

function buildCrossAvenues(b: BuildBuilder, coarseRadius: number, coarsePlazaHalf: number): void {
  const [px1, py1, px2, py2] = mapBox(b, -coarsePlazaHalf, -coarsePlazaHalf, coarsePlazaHalf, coarsePlazaHalf);
  fillFloorRect(b, px1, py1, px2, py2, 'stone_floor');

  const fineRadius = coarseRadius * 2 + 1;
  const finePlaza = coarsePlazaHalf * 2 + 1;
  for (let d = finePlaza + 1; d <= fineRadius; d++) {
    for (let w = -2; w <= 3; w++) {
      setFloor(b, b.cx + w, b.cy - d, 'stone_floor');
      setFloor(b, b.cx + w, b.cy + d, 'stone_floor');
      setFloor(b, b.cx - d, b.cy + w, 'stone_floor');
      setFloor(b, b.cx + d, b.cy + w, 'stone_floor');
    }
  }
}

function addPavedRing(b: BuildBuilder, coarseRingRadius: number, coarseSpanRadius: number): void {
  const minR = coarseRingRadius * 2;
  const maxR = coarseRingRadius * 2 + 1;
  const minS = -coarseSpanRadius * 2;
  const maxS = coarseSpanRadius * 2 + 1;

  for (let d = minS; d <= maxS; d++) {
    for (const r of [minR, maxR]) {
      setFloor(b, b.cx + d, b.cy - r, 'stone_floor');
      setFloor(b, b.cx + d, b.cy + r, 'stone_floor');
      setFloor(b, b.cx - r, b.cy + d, 'stone_floor');
      setFloor(b, b.cx + r, b.cy + d, 'stone_floor');
    }
  }
}

function addPerimeterWallWithGateways(
  b: BuildBuilder,
  coarseWallRadius: number,
  wallKind: 'wood_fence' | 'stone_wall',
  cornerClearCoarse = 0,
): void {
  const { cx, cy } = b;
  const minW = -coarseWallRadius * 2;
  const maxW = coarseWallRadius * 2 + 1;
  const cornerThresh = coarseWallRadius * 2 - cornerClearCoarse * 2;

  for (let d = minW; d <= maxW; d++) {
    const inGateOpening = d >= -2 && d <= 3;
    const isGatePillar = d === -3 || d === 4;
    const isCornerArea = cornerClearCoarse > 0 && (d <= -cornerThresh || d >= cornerThresh + 1);
    const isOuterCorner = d === minW || d === maxW;

    if (inGateOpening) {
      // 6-tile clear cobblestone threshold
    } else if (isGatePillar) {
      setStruct(b, cx + d, cy + minW, 'stone_wall');
      setStruct(b, cx + d, cy + maxW, 'stone_wall');
      setStructIfEmpty(b, cx + d, cy + minW - 1, 'lantern');
      setStructIfEmpty(b, cx + d, cy + maxW + 1, 'lantern');
    } else if (!isCornerArea) {
      const k = isOuterCorner ? 'stone_wall' : wallKind;
      setStruct(b, cx + d, cy + minW, k);
      setStruct(b, cx + d, cy + maxW, k);
    }

    if (inGateOpening) {
      // 6-tile clear cobblestone threshold
    } else if (isGatePillar) {
      setStruct(b, cx + minW, cy + d, 'stone_wall');
      setStruct(b, cx + maxW, cy + d, 'stone_wall');
      setStructIfEmpty(b, cx + minW - 1, cy + d, 'lantern');
      setStructIfEmpty(b, cx + maxW + 1, cy + d, 'lantern');
    } else if (!isCornerArea && !isOuterCorner) {
      setStruct(b, cx + minW, cy + d, wallKind);
      setStruct(b, cx + maxW, cy + d, wallKind);
    }
  }
}

function addGatheringDeck(b: BuildBuilder, x1: number, y1: number, x2: number, y2: number): void {
  fillFloorRect(b, x1, y1, x2, y2, 'wood_floor');
  const mx = Math.floor((x1 + x2 - 1) / 2);
  const my = Math.floor((y1 + y2 - 1) / 2);
  setStructIfEmpty(b, mx, my, 'campfire');
  setStructIfEmpty(b, mx - 1, my, 'wood_chair', { rotation: 2 });
  setStructIfEmpty(b, mx + 2, my, 'wood_chair', { rotation: 0 });
  setStructIfEmpty(b, mx, y1, 'wood_bench');
}

const villageLayoutCache = new Map<string, VillageLayout>();
const VILLAGE_CACHE_LIMIT = 48;

export function generateVillageLayout(worldSeed: number, site: WorldSite): VillageLayout {
  const cKey = `${worldSeed}:${site.id}:${site.villageSize ?? 'medium'}`;
  const cached = villageLayoutCache.get(cKey);
  if (cached) return cached;

  const size: VillageSize = site.villageSize ?? 'medium';
  const cx = site.centerTx;
  const cy = site.centerTy;
  const seed = (site.seed ^ Math.imul(worldSeed | 0, 2654435761)) >>> 0;

  const b: BuildBuilder = {
    cx,
    cy,
    seed,
    biome: site.biome,
    siteId: site.id,
    floorMap: new Map(),
    structMap: new Map(),
    occupiedOwner: new Map(),
    farmMap: new Map(),
    roofs: [],
  };

  let parkedWheelbarrow: { tx: number; ty: number } | undefined;
  const variant = Math.floor(seededHash2D(site.regionX * 7, site.regionY * 11, seed + 17) * 4);

  if (size === 'small') {
    buildCrossAvenues(b, 8, 2);
    setStruct(b, cx, cy, 'village_well');
    setStructIfEmpty(b, cx - 3, cy + 4, 'signpost');
    setStructIfEmpty(b, cx + 4, cy - 3, 'lantern');
    setStructIfEmpty(b, cx - 3, cy - 3, 'lantern');
    setStructIfEmpty(b, cx + 3, cy + 4, 'wood_bench');

    if (variant === 0) {
      addBuilding(b, `${site.id}:cot1`, ...mapBox(b, -8, -8, -3, -4), 'south', 'cottage', seed + 101);
      addBuilding(b, `${site.id}:store`, ...mapBox(b, 3, -8, 8, -4), 'south', 'store', seed + 202);
      addFencedFarm(b, ...mapBox(b, -8, 3, -3, 8), 'east', seed + 303);
      addGatheringDeck(b, ...mapBox(b, 4, 4, 6, 6));
      setStructIfEmpty(b, cx + 14, cy + 8, 'hay_bale');
      setStructIfEmpty(b, cx + 6, cy + 6, 'flower_pot');
      parkedWheelbarrow = { tx: cx + 6, ty: cy + 14 };
    } else if (variant === 1) {
      addFencedFarm(b, ...mapBox(b, -8, -8, -3, -3), 'south', seed + 105);
      addBuilding(b, `${site.id}:cot1`, ...mapBox(b, 3, -8, 8, -4), 'south', 'cottage', seed + 205);
      addBuilding(b, `${site.id}:bak`, ...mapBox(b, -8, 4, -3, 8), 'north', 'bakery', seed + 305);
      addBuilding(b, `${site.id}:sm`, ...mapBox(b, 3, 4, 8, 8), 'north', 'smithy', seed + 405);
      setStructIfEmpty(b, cx + 15, cy + 6, 'hay_bale');
      parkedWheelbarrow = { tx: cx - 6, ty: cy + 6 };
    } else if (variant === 2) {
      addBuilding(b, `${site.id}:tav`, ...mapBox(b, -8, -8, -3, -4), 'south', 'tavern', seed + 109);
      addBuilding(b, `${site.id}:cot1`, ...mapBox(b, 3, -8, 8, -4), 'south', 'cottage', seed + 209);
      addBuilding(b, `${site.id}:cot2`, ...mapBox(b, -8, 4, -3, 8), 'north', 'cottage', seed + 309);
      addFencedFarm(b, ...mapBox(b, 3, 3, 8, 8), 'west', seed + 409);
      parkedWheelbarrow = { tx: cx + 14, ty: cy - 6 };
    } else {
      addBuilding(b, `${site.id}:sm`, ...mapBox(b, -8, -8, -3, -4), 'south', 'smithy', seed + 113);
      addBuilding(b, `${site.id}:bak`, ...mapBox(b, 3, -8, 8, -4), 'south', 'bakery', seed + 213);
      addFencedFarm(b, ...mapBox(b, -8, 3, -3, 8), 'north', seed + 313);
      addGatheringDeck(b, ...mapBox(b, 4, 4, 6, 6));
      setStructIfEmpty(b, cx + 14, cy + 12, 'hay_bale');
      setStructIfEmpty(b, cx + 14, cy + 10, 'hay_bale');
      parkedWheelbarrow = { tx: cx + 6, ty: cy + 14 };
    }
  } else if (size === 'medium') {
    buildCrossAvenues(b, 14, 2);
    addPerimeterWallWithGateways(b, 13, 'wood_fence', 0);
    addPavedRing(b, 12, 12);
    addPavedRing(b, 3, 12);

    setStruct(b, cx, cy, 'village_well');
    setStructIfEmpty(b, cx - 4, cy + 4, 'signpost');
    setStructIfEmpty(b, cx - 4, cy - 4, 'market_stall');
    setStructIfEmpty(b, cx + 3, cy - 4, 'market_stall');
    setStructIfEmpty(b, cx + 4, cy + 4, 'flower_pot');

    setStructIfEmpty(b, cx - 6, cy - 4, 'wood_bench');
    setStructIfEmpty(b, cx + 6, cy - 4, 'flower_pot');
    setStructIfEmpty(b, cx - 6, cy + 4, 'flower_pot');
    setStructIfEmpty(b, cx + 5, cy + 4, 'wood_bench');
    setStructIfEmpty(b, cx - 6, cy - 6, 'lantern');
    setStructIfEmpty(b, cx + 7, cy - 6, 'lantern');
    setStructIfEmpty(b, cx - 6, cy + 7, 'lantern');
    setStructIfEmpty(b, cx + 7, cy + 7, 'lantern');

    if (variant % 2 === 0) {
      fillFloorRect(b, cx - 14, cy - 22, cx - 13, cy - 7, 'stone_floor');
      addBuilding(b, `${site.id}:bak`, ...mapBox(b, -11, -11, -8, -7), 'south', 'bakery', seed + 111);
      addBuilding(b, `${site.id}:store`, ...mapBox(b, -6, -11, -3, -7), 'south', 'store', seed + 112);
      fillFloorRect(b, ...mapBox(b, -11, -5, -8, -4), 'wood_floor');
      setStructIfEmpty(b, cx - 21, cy - 10, 'wood_table');
      setStructIfEmpty(b, cx - 18, cy - 10, 'wood_bench');

      addBuilding(b, `${site.id}:sm`, ...mapBox(b, 4, -11, 9, -7), 'south', 'smithy', seed + 222);
      setStructIfEmpty(b, cx + 20, cy - 20, 'hay_bale');
      setStructIfEmpty(b, cx + 20, cy - 18, 'hay_bale');
      setStructIfEmpty(b, cx + 6, cy - 12, 'lantern');

      addFencedFarm(b, ...mapBox(b, -11, 4, -4, 10), 'north', seed + 333);

      fillFloorRect(b, cx + 14, cy + 8, cx + 15, cy + 23, 'stone_floor');
      addBuilding(b, `${site.id}:cot1`, ...mapBox(b, 3, 6, 6, 10), 'north', 'cottage', seed + 444);
      addBuilding(b, `${site.id}:cot2`, ...mapBox(b, 8, 6, 11, 10), 'north', 'cottage', seed + 445);
      setStructIfEmpty(b, cx + 8, cy + 8, 'flower_pot');
      setStructIfEmpty(b, cx + 20, cy + 8, 'flower_pot');
      parkedWheelbarrow = { tx: cx + 14, ty: cy + 6 };
    } else {
      addBuilding(b, `${site.id}:tav`, ...mapBox(b, -10, -11, -5, -7), 'south', 'tavern', seed + 115);
      addGatheringDeck(b, ...mapBox(b, -10, -6, -6, -4));

      fillFloorRect(b, cx + 14, cy - 22, cx + 15, cy - 7, 'stone_floor');
      addBuilding(b, `${site.id}:cot1`, ...mapBox(b, 3, -11, 6, -7), 'south', 'cottage', seed + 225);
      addBuilding(b, `${site.id}:bak`, ...mapBox(b, 8, -11, 11, -7), 'south', 'bakery', seed + 226);

      fillFloorRect(b, cx - 14, cy + 8, cx - 13, cy + 23, 'stone_floor');
      addBuilding(b, `${site.id}:sm`, ...mapBox(b, -11, 6, -8, 10), 'north', 'smithy', seed + 335);
      addBuilding(b, `${site.id}:cot2`, ...mapBox(b, -6, 6, -3, 10), 'north', 'cottage', seed + 336);

      addFencedFarm(b, ...mapBox(b, 4, 4, 11, 10), 'north', seed + 445);
      parkedWheelbarrow = { tx: cx + 5, ty: cy + 6 };
    }
  } else if (size === 'large') {
    buildCrossAvenues(b, 19, 3);
    addPerimeterWallWithGateways(b, 18, 'stone_wall', 4);
    addPavedRing(b, 14, 15);
    addPavedRing(b, 4, 14);

    // 4 Corner Stone Watchtowers
    addBuilding(b, `${site.id}:tw_nw`, ...mapBox(b, -18, -18, -14, -15), 'south', 'tower', seed + 601);
    addBuilding(b, `${site.id}:tw_ne`, ...mapBox(b, 14, -18, 18, -15), 'south', 'tower', seed + 602);
    addBuilding(b, `${site.id}:tw_sw`, ...mapBox(b, -18, 15, -14, 18), 'north', 'tower', seed + 603);
    addBuilding(b, `${site.id}:tw_se`, ...mapBox(b, 14, 15, 18, 18), 'north', 'tower', seed + 604);

    for (const s of [-20, -10, 10, 20]) {
      setStructIfEmpty(b, cx + s, cy - 34, 'lantern');
      setStructIfEmpty(b, cx + s, cy + 35, 'lantern');
      setStructIfEmpty(b, cx - 34, cy + s, 'lantern');
      setStructIfEmpty(b, cx + 35, cy + s, 'lantern');
    }

    setStruct(b, cx, cy, 'town_fountain');
    setStructIfEmpty(b, cx - 4, cy + 6, 'signpost');
    setStructIfEmpty(b, cx - 5, cy - 4, 'market_stall');
    setStructIfEmpty(b, cx + 3, cy - 4, 'market_stall');
    setStructIfEmpty(b, cx - 5, cy + 3, 'market_stall');
    setStructIfEmpty(b, cx + 3, cy + 3, 'market_stall');
    setStructIfEmpty(b, cx - 6, cy - 6, 'lantern');
    setStructIfEmpty(b, cx + 6, cy - 6, 'lantern');
    setStructIfEmpty(b, cx - 6, cy + 6, 'lantern');
    setStructIfEmpty(b, cx + 6, cy + 6, 'lantern');
    setStructIfEmpty(b, cx - 6, cy - 3, 'wood_bench');
    setStructIfEmpty(b, cx + 5, cy - 3, 'wood_bench');
    setStructIfEmpty(b, cx + 4, cy - 6, 'flower_pot');
    setStructIfEmpty(b, cx - 4, cy - 6, 'flower_pot');

    // NW Quarter
    fillFloorRect(b, cx - 26, cy - 16, cx - 7, cy - 15, 'stone_floor');
    fillFloorRect(b, cx - 14, cy - 14, cx - 13, cy - 7, 'stone_floor');
    addBuilding(b, `${site.id}:hall`, ...mapBox(b, -13, -13, -7, -9), 'south', 'hall', seed + 501);
    fillFloorRect(b, ...mapBox(b, -6, -12, -4, -9), 'stone_floor');
    setStructIfEmpty(b, cx - 10, cy - 22, 'wood_bench');
    setStructIfEmpty(b, cx - 10, cy - 18, 'flower_pot');
    addBuilding(b, `${site.id}:bakery`, ...mapBox(b, -13, -7, -8, -4), 'north', 'bakery', seed + 503);
    addGatheringDeck(b, ...mapBox(b, -6, -6, -4, -4));

    // NE Quarter
    fillFloorRect(b, cx + 8, cy - 16, cx + 27, cy - 15, 'stone_floor');
    fillFloorRect(b, cx + 18, cy - 26, cx + 19, cy - 7, 'stone_floor');
    addBuilding(b, `${site.id}:smithy`, ...mapBox(b, 4, -13, 8, -9), 'south', 'smithy', seed + 502);
    addBuilding(b, `${site.id}:store`, ...mapBox(b, 10, -13, 13, -9), 'south', 'store', seed + 504);
    addBuilding(b, `${site.id}:cot1`, ...mapBox(b, 4, -7, 8, -4), 'north', 'cottage', seed + 508);
    fillFloorRect(b, ...mapBox(b, 10, -7, 13, -5), 'stone_floor');
    setStructIfEmpty(b, cx + 22, cy - 12, 'hay_bale');
    setStructIfEmpty(b, cx + 25, cy - 12, 'hay_bale');
    setStructIfEmpty(b, cx + 26, cy - 14, 'lantern');
    parkedWheelbarrow = { tx: cx + 22, ty: cy - 8 };

    // SW Quarter
    fillFloorRect(b, cx - 26, cy + 18, cx - 7, cy + 19, 'stone_floor');
    fillFloorRect(b, cx - 16, cy + 20, cx - 15, cy + 27, 'stone_floor');
    addFencedFarm(b, ...mapBox(b, -13, 4, -4, 8), 'south', seed + 505);
    addBuilding(b, `${site.id}:cot2`, ...mapBox(b, -13, 10, -9, 13), 'north', 'cottage', seed + 507);
    fillFloorRect(b, ...mapBox(b, -7, 10, -4, 13), 'stone_floor');
    setStructIfEmpty(b, cx - 11, cy + 22, 'village_well');
    setStructIfEmpty(b, cx - 14, cy + 24, 'hay_bale');

    // SE Quarter
    fillFloorRect(b, cx + 8, cy + 18, cx + 27, cy + 19, 'stone_floor');
    fillFloorRect(b, cx + 18, cy + 8, cx + 19, cy + 27, 'stone_floor');
    addBuilding(b, `${site.id}:tavern`, ...mapBox(b, 4, 4, 8, 8), 'north', 'tavern', seed + 506);
    addBuilding(b, `${site.id}:cot3`, ...mapBox(b, 10, 4, 13, 8), 'north', 'cottage', seed + 509);
    addBuilding(b, `${site.id}:cot4`, ...mapBox(b, 4, 10, 8, 13), 'north', 'cottage', seed + 510);
    addGatheringDeck(b, ...mapBox(b, 10, 10, 12, 12));
    setStructIfEmpty(b, cx + 26, cy + 24, 'flower_pot');
  } else {
    buildCrossAvenues(b, 21, 3);
    addPerimeterWallWithGateways(b, 20, 'stone_wall', 4);
    addPavedRing(b, 16, 17);
    addPavedRing(b, 4, 16);

    addBuilding(b, `${site.id}:tw_nw`, ...mapBox(b, -20, -20, -16, -17), 'south', 'tower', seed + 701);
    addBuilding(b, `${site.id}:tw_ne`, ...mapBox(b, 16, -20, 20, -17), 'south', 'tower', seed + 702);
    addBuilding(b, `${site.id}:tw_sw`, ...mapBox(b, -20, 17, -16, 20), 'north', 'tower', seed + 703);
    addBuilding(b, `${site.id}:tw_se`, ...mapBox(b, 16, 17, 20, 20), 'north', 'tower', seed + 704);

    for (const s of [-24, -12, 12, 24]) {
      setStructIfEmpty(b, cx + s, cy - 38, 'lantern');
      setStructIfEmpty(b, cx + s, cy + 39, 'lantern');
      setStructIfEmpty(b, cx - 38, cy + s, 'lantern');
      setStructIfEmpty(b, cx + 39, cy + s, 'lantern');
    }

    setStruct(b, cx, cy, 'town_fountain');
    setStructIfEmpty(b, cx - 4, cy + 6, 'signpost');
    setStructIfEmpty(b, cx - 5, cy - 4, 'market_stall');
    setStructIfEmpty(b, cx + 3, cy - 4, 'market_stall');
    setStructIfEmpty(b, cx - 5, cy + 3, 'market_stall');
    setStructIfEmpty(b, cx + 3, cy + 3, 'market_stall');
    setStructIfEmpty(b, cx - 6, cy - 6, 'lantern');
    setStructIfEmpty(b, cx + 6, cy - 6, 'lantern');
    setStructIfEmpty(b, cx - 6, cy + 6, 'lantern');
    setStructIfEmpty(b, cx + 6, cy + 6, 'lantern');
    setStructIfEmpty(b, cx - 6, cy - 3, 'wood_bench');
    setStructIfEmpty(b, cx + 5, cy - 3, 'wood_bench');
    setStructIfEmpty(b, cx + 5, cy + 4, 'wood_bench');
    setStructIfEmpty(b, cx + 4, cy - 6, 'flower_pot');
    setStructIfEmpty(b, cx - 4, cy - 6, 'flower_pot');
    setStructIfEmpty(b, cx + 4, cy + 6, 'flower_pot');

    for (let d = 10; d <= 31; d++) {
      setFloor(b, cx - d, cy - 20, 'stone_floor');
      setFloor(b, cx - d, cy - 19, 'stone_floor');
      setFloor(b, cx - 20, cy - d, 'stone_floor');
      setFloor(b, cx - 19, cy - d, 'stone_floor');

      setFloor(b, cx + d, cy - 20, 'stone_floor');
      setFloor(b, cx + d, cy - 19, 'stone_floor');
      setFloor(b, cx + 20, cy - d, 'stone_floor');
      setFloor(b, cx + 21, cy - d, 'stone_floor');

      setFloor(b, cx - d, cy + 20, 'stone_floor');
      setFloor(b, cx - d, cy + 21, 'stone_floor');
      setFloor(b, cx - 20, cy + d, 'stone_floor');
      setFloor(b, cx - 19, cy + d, 'stone_floor');

      setFloor(b, cx + d, cy + 20, 'stone_floor');
      setFloor(b, cx + d, cy + 21, 'stone_floor');
      setFloor(b, cx + 20, cy + d, 'stone_floor');
      setFloor(b, cx + 21, cy + d, 'stone_floor');
    }

    // NW Quarter
    addBuilding(b, `${site.id}:hall`, ...mapBox(b, -13, -15, -7, -11), 'south', 'hall', seed + 801);
    setStructIfEmpty(b, cx - 30, cy - 28, 'flower_pot');
    setStructIfEmpty(b, cx - 30, cy - 24, 'wood_bench');
    setStructIfEmpty(b, cx - 10, cy - 28, 'flower_pot');
    setStructIfEmpty(b, cx - 10, cy - 24, 'wood_bench');
    addBuilding(b, `${site.id}:bakery`, ...mapBox(b, -15, -9, -11, -5), 'south', 'bakery', seed + 802);
    addBuilding(b, `${site.id}:tavern`, ...mapBox(b, -9, -9, -5, -5), 'south', 'tavern', seed + 803);

    // NE Quarter
    addBuilding(b, `${site.id}:smithy`, ...mapBox(b, 5, -15, 9, -11), 'south', 'smithy', seed + 804);
    addBuilding(b, `${site.id}:store`, ...mapBox(b, 11, -15, 15, -11), 'south', 'store', seed + 805);
    addBuilding(b, `${site.id}:cot1`, ...mapBox(b, 5, -9, 9, -5), 'south', 'cottage', seed + 806);
    addGatheringDeck(b, ...mapBox(b, 11, -9, 14, -6));
    setStructIfEmpty(b, cx + 30, cy - 12, 'hay_bale');
    parkedWheelbarrow = { tx: cx + 20, ty: cy - 14 };

    // SW Quarter
    addFencedFarm(b, ...mapBox(b, -15, 5, -11, 9), 'east', seed + 807);
    addFencedFarm(b, ...mapBox(b, -15, 11, -11, 15), 'east', seed + 808);
    addBuilding(b, `${site.id}:granary`, ...mapBox(b, -9, 5, -5, 9), 'north', 'store', seed + 809);
    addBuilding(b, `${site.id}:cot2`, ...mapBox(b, -9, 11, -5, 15), 'north', 'cottage', seed + 810);

    // SE Quarter
    addBuilding(b, `${site.id}:cot3`, ...mapBox(b, 5, 5, 9, 9), 'north', 'cottage', seed + 811);
    addBuilding(b, `${site.id}:cot4`, ...mapBox(b, 11, 5, 15, 9), 'north', 'cottage', seed + 812);
    addBuilding(b, `${site.id}:cot5`, ...mapBox(b, 5, 11, 9, 15), 'north', 'cottage', seed + 813);
    addBuilding(b, `${site.id}:cot6`, ...mapBox(b, 11, 11, 15, 15), 'north', 'cottage', seed + 814);
    setStructIfEmpty(b, cx + 20, cy + 20, 'village_well');
    setStructIfEmpty(b, cx + 20, cy + 8, 'lantern');
    setStructIfEmpty(b, cx + 20, cy + 32, 'lantern');
  }

  const layout: VillageLayout = {
    siteId: site.id,
    name: getVillageName(site),
    size,
    centerTx: cx,
    centerTy: cy,
    floors: Array.from(b.floorMap.values()),
    structures: Array.from(b.structMap.values()),
    farms: Array.from(b.farmMap.values()),
    roofs: b.roofs,
    parkedWheelbarrow,
  };
  if (villageLayoutCache.size >= VILLAGE_CACHE_LIMIT) {
    villageLayoutCache.clear();
  }
  villageLayoutCache.set(cKey, layout);
  return layout;
}
