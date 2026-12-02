import { formatItemSummary } from './batch3Systems';
import {
  CRAFTING_RECIPES,
  FURNACE_SMELT_RECIPES,
  ITEM_DEFINITIONS,
  getFurnaceFuelDuration,
  isGateStructureKind,
  isWallStructureKind,
  isWoodLogItemId,
} from './items';
import type {
  CraftingRecipe,
  CraftingStationId,
  ItemId,
  NpcEntity,
  NpcHouseBounds,
  PlacedFloor,
  PlacedStructure,
  VillageRoof,
  WorldGenConfig,
} from './types';
import { TILE_SIZE, getStructureAtTileFromMap, getTileInfo, tileKey } from './world';

/**
 * Story canon: A blinding ancient light petrified 25 humans across the world.
 * The protagonist is the first to awaken; the Guide statue is the 1st of the 25.
 */
export const MAX_WORLD_PETRIFIED_NPCS = 25;

export const GUIDE_RANDOM_NAMES = [
  'Alden',
  'Bram',
  'Ciro',
  'Dorian',
  'Elian',
  'Fael',
  'Gideon',
  'Hugo',
  'Ivor',
  'Jairo',
  'Kael',
  'Lorian',
  'Mateo',
  'Nilo',
  'Orin',
  'Tadeo',
] as const;

export function pickGuideRandomName(worldSeed: number, slotIndex = 0): string {
  const s = Math.imul((worldSeed >>> 0) ^ ((slotIndex + 1) * 0x9e3779b1), 0x85ebca6b) >>> 0;
  const idx = s % GUIDE_RANDOM_NAMES.length;
  return GUIDE_RANDOM_NAMES[idx];
}

export function getGuideLoreQuotes(
  name: string,
  awakenedCount = 1,
  firstBossDefeated = false,
): string[] {
  const remaining = Math.max(0, MAX_WORLD_PETRIFIED_NPCS - awakenedCount);
  const base = [
    `Soy ${name}. Un destello antiguo convirtió en piedra a los 25 habitantes de estas tierras hace milenios... Tú fuiste el primero en despertar.`,
    `Aún quedan ${remaining} estatuas humanas dispersas por el mundo esperando recuperar su hogar o cumplir su prueba.`,
    'Usa una Cuerda para arrastrar estatuas de piedra o guiar animales sin dañarlos. ¡Construye paredes, puerta y piso para darles un hogar!',
    'Muéstrame cualquier objeto de tu inventario y te diré todo lo que puedes fabricar, fundir o cocinar con él.',
  ];
  if (firstBossDefeated) {
    base.push(
      '¡Increíble! El Centinela del Destello custodiaba el eco del gran cataclismo que nos petrificó a los 25. Con su Núcleo puedes forjar el Amuleto del Despertar.',
      'Ese coloso solo era el guardián del primer sello... Aún queda mucho por descubrir sobre quién desató el Destello original.',
    );
  }
  return base;
}

export interface HouseEvalContext {
  structuresByTile: Map<string, PlacedStructure>;
  floorsByTile: Map<string, PlacedFloor>;
  worldSeed: number;
  worldGenConfig: WorldGenConfig;
  villageRoofs?: Iterable<VillageRoof>;
}

export interface HouseEvaluation {
  valid: boolean;
  enclosed: boolean;
  tooSmall: boolean;
  missingDoor: boolean;
  missingFloor: boolean;
  interiorCount: number;
  floorCount: number;
  wallCount: number;
  doorCount: number;
  statusText: string;
  bounds: NpcHouseBounds | null;
}

const MAX_HOUSE_INTERIOR_TILES = 400;
const MIN_HOUSE_INTERIOR_TILES = 4;

function isRoofDoorwayTile(roof: VillageRoof, tx: number, ty: number): boolean {
  if (
    roof.doorTx === undefined ||
    roof.doorTy === undefined ||
    roof.doorWidth === undefined ||
    !roof.doorSide
  ) {
    return false;
  }
  if (roof.doorSide === 'north' || roof.doorSide === 'south') {
    return ty === roof.doorTy && tx >= roof.doorTx && tx < roof.doorTx + roof.doorWidth;
  }
  return tx === roof.doorTx && ty >= roof.doorTy && ty < roof.doorTy + roof.doorWidth;
}

function evaluateHouseFromSeedTile(
  ctx: HouseEvalContext,
  seedTile: { tx: number; ty: number },
  roofsList: VillageRoof[],
): HouseEvaluation {
  const matchingRoofs = roofsList.filter(
    (r) => seedTile.tx > r.tx1 && seedTile.tx < r.tx2 && seedTile.ty > r.ty1 && seedTile.ty < r.ty2,
  );
  const isMatchingRoofDoor = (tx: number, ty: number): boolean => {
    for (let i = 0; i < matchingRoofs.length; i++) {
      if (isRoofDoorwayTile(matchingRoofs[i], tx, ty)) return true;
    }
    return false;
  };

  const visited = new Set<string>();
  const interiorTiles: Array<{ tx: number; ty: number }> = [];
  const queue: Array<{ tx: number; ty: number }> = [seedTile];
  visited.add(tileKey(seedTile.tx, seedTile.ty));

  const wallKeys = new Set<string>();
  const doorTiles: Array<{ tx: number; ty: number }> = [];
  let enclosed = true;
  let hasWaterInside = false;

  const dirs = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ] as const;

  let head = 0;
  while (head < queue.length) {
    const cur = queue[head++];
    interiorTiles.push(cur);

    if (interiorTiles.length > MAX_HOUSE_INTERIOR_TILES) {
      enclosed = false;
      break;
    }

    const tInfo = getTileInfo(cur.tx, cur.ty, ctx.worldSeed, ctx.worldGenConfig);
    if (tInfo.terrain === 'water') {
      hasWaterInside = true;
    }

    for (const [dx, dy] of dirs) {
      const ntx = cur.tx + dx;
      const nty = cur.ty + dy;
      const nkey = tileKey(ntx, nty);
      if (visited.has(nkey)) continue;

      const st = getStructureAtTileFromMap(ctx.structuresByTile, ntx, nty);
      if (st) {
        if (isGateStructureKind(st.kind)) {
          doorTiles.push({ tx: st.tx, ty: st.ty });
          wallKeys.add(nkey);
          continue;
        }
        if (isWallStructureKind(st.kind)) {
          wallKeys.add(nkey);
          continue;
        }
      }
      if (isMatchingRoofDoor(ntx, nty)) {
        doorTiles.push({ tx: ntx, ty: nty });
        wallKeys.add(nkey);
        continue;
      }

      visited.add(nkey);
      queue.push({ tx: ntx, ty: nty });
    }
  }

  if (!enclosed || wallKeys.size < 4) {
    return {
      valid: false,
      enclosed: false,
      tooSmall: false,
      missingDoor: doorTiles.length === 0,
      missingFloor: false,
      interiorCount: interiorTiles.length,
      floorCount: 0,
      wallCount: wallKeys.size,
      doorCount: doorTiles.length,
      statusText: 'Falta cerrar la casa con paredes alrededor',
      bounds: null,
    };
  }

  const tooSmall = interiorTiles.length < MIN_HOUSE_INTERIOR_TILES;
  let floorCount = 0;
  let furnitureCoveredCount = 0;
  let minTx = Infinity;
  let maxTx = -Infinity;
  let minTy = Infinity;
  let maxTy = -Infinity;
  let sumX = 0;
  let sumY = 0;

  for (const t of interiorTiles) {
    if (ctx.floorsByTile.has(tileKey(t.tx, t.ty))) {
      floorCount++;
    } else {
      const st = getStructureAtTileFromMap(ctx.structuresByTile, t.tx, t.ty);
      if (st && st.blocksMovement) {
        furnitureCoveredCount++;
      }
    }
    if (t.tx < minTx) minTx = t.tx;
    if (t.tx > maxTx) maxTx = t.tx;
    if (t.ty < minTy) minTy = t.ty;
    if (t.ty > maxTy) maxTy = t.ty;
    sumX += (t.tx + 0.5) * TILE_SIZE;
    sumY += (t.ty + 0.5) * TILE_SIZE;
  }

  const effectiveFloorCount =
    floorCount >= Math.ceil(interiorTiles.length / 2)
      ? floorCount + furnitureCoveredCount
      : floorCount;

  const missingDoor = doorTiles.length === 0;
  const missingFloor = hasWaterInside || effectiveFloorCount < interiorTiles.length;
  const valid = enclosed && !tooSmall && !missingDoor && !missingFloor;

  let statusText = '¡Casa lista!';
  if (tooSmall) {
    statusText = 'Haz el interior más amplio (mín. 2×2 casillas)';
  } else if (missingDoor) {
    statusText = 'Falta una puerta (Puerta de Valla) en las paredes';
  } else if (missingFloor) {
    statusText = hasWaterInside
      ? 'No puede haber agua dentro de la casa'
      : 'Falta cubrir todo el piso interior con suelo';
  }

  const bounds: NpcHouseBounds | null = valid
    ? {
        minTx,
        maxTx,
        minTy,
        maxTy,
        doorTx: doorTiles[0]?.tx,
        doorTy: doorTiles[0]?.ty,
        centerX: sumX / interiorTiles.length,
        centerY: sumY / interiorTiles.length,
      }
    : null;

  return {
    valid,
    enclosed,
    tooSmall,
    missingDoor,
    missingFloor,
    interiorCount: interiorTiles.length,
    floorCount,
    wallCount: wallKeys.size,
    doorCount: doorTiles.length,
    statusText,
    bounds,
  };
}

export function evaluateHouseAtPosition(
  ctx: HouseEvalContext,
  worldX: number,
  worldY: number,
): HouseEvaluation {
  const baseTx = Math.floor(worldX / TILE_SIZE);
  const baseTy = Math.floor(worldY / TILE_SIZE);
  const roofsList = ctx.villageRoofs ? Array.from(ctx.villageRoofs) : [];

  const isBoundaryTile = (tx: number, ty: number): boolean => {
    const st = getStructureAtTileFromMap(ctx.structuresByTile, tx, ty);
    if (st && (isWallStructureKind(st.kind) || isGateStructureKind(st.kind))) {
      return true;
    }
    for (let i = 0; i < roofsList.length; i++) {
      if (isRoofDoorwayTile(roofsList[i], tx, ty)) return true;
    }
    return false;
  };

  if (!isBoundaryTile(baseTx, baseTy)) {
    return evaluateHouseFromSeedTile(ctx, { tx: baseTx, ty: baseTy }, roofsList);
  }

  // If the entity stands on a wall/door/threshold, evaluate all non-boundary cardinal neighbors
  // and prefer a valid enclosed room (so North/West gates don't fail by testing outside first).
  const neighbors: Array<{ tx: number; ty: number }> = [
    { tx: baseTx, ty: baseTy - 1 },
    { tx: baseTx, ty: baseTy + 1 },
    { tx: baseTx - 1, ty: baseTy },
    { tx: baseTx + 1, ty: baseTy },
  ];

  let bestFallback: HouseEvaluation | null = null;
  for (const c of neighbors) {
    if (isBoundaryTile(c.tx, c.ty)) continue;
    const res = evaluateHouseFromSeedTile(ctx, c, roofsList);
    if (res.valid) return res;
    if (!bestFallback || (res.enclosed && !bestFallback.enclosed)) {
      bestFallback = res;
    }
  }

  return (
    bestFallback ?? {
      valid: false,
      enclosed: false,
      tooSmall: false,
      missingDoor: true,
      missingFloor: true,
      interiorCount: 0,
      floorCount: 0,
      wallCount: 0,
      doorCount: 0,
      statusText: 'Coloca la estatua dentro de una habitación con piso, paredes y puerta',
      bounds: null,
    }
  );
}

export function stepNpcRoutine(
  npc: NpcEntity,
  dt: number,
  opts: {
    dayProgress: number;
    isBlocked: (x: number, y: number) => boolean;
    rand?: () => number;
  },
): void {
  if (npc.unpetrifyFlash > 0) {
    npc.unpetrifyFlash = Math.max(0, npc.unpetrifyFlash - dt);
  }
  if (npc.petrified) {
    npc.vx = 0;
    npc.vy = 0;
    npc.state = 'petrified';
    return;
  }

  const rand = opts.rand ?? Math.random;
  const bounds = npc.homeBounds;
  npc.stateTimer -= dt;

  // Lightweight zero-resource home routine: pause cleanly, then stroll to another spot in the house
  if (npc.state === 'idle' || npc.state === 'petrified') {
    npc.vx = 0;
    npc.vy = 0;
    if (npc.stateTimer <= 0) {
      let destX = npc.x + (rand() - 0.5) * 32;
      let destY = npc.y + (rand() - 0.5) * 32;
      if (bounds) {
        const p = ((opts.dayProgress % 1) + 1) % 1;
        const isNight = p >= 0.78 || p < 0.05;
        if (isNight) {
          destX = bounds.centerX + (rand() - 0.5) * 14;
          destY = bounds.centerY + (rand() - 0.5) * 14;
        } else {
          const spanX = Math.max(0, bounds.maxTx - bounds.minTx);
          const spanY = Math.max(0, bounds.maxTy - bounds.minTy);
          for (let attempt = 0; attempt < 6; attempt++) {
            const rtx = bounds.minTx + Math.floor(rand() * (spanX + 1));
            const rty = bounds.minTy + Math.floor(rand() * (spanY + 1));
            const candX = (rtx + 0.5) * TILE_SIZE;
            const candY = (rty + 0.5) * TILE_SIZE;
            destX = candX;
            destY = candY;
            if (Math.hypot(candX - npc.x, candY - npc.y) > 5 && !opts.isBlocked(candX, candY)) {
              break;
            }
          }
          if (Math.hypot(destX - npc.x, destY - npc.y) <= 5) {
            const altX = npc.x <= bounds.centerX ? bounds.centerX + 8 : bounds.centerX - 8;
            const altY = npc.y <= bounds.centerY ? bounds.centerY + 8 : bounds.centerY - 8;
            if (!opts.isBlocked(altX, altY)) {
              destX = altX;
              destY = altY;
            }
          }
        }
      }
      if (!opts.isBlocked(destX, destY) && Math.hypot(destX - npc.x, destY - npc.y) > 3) {
        npc.targetX = destX;
        npc.targetY = destY;
        npc.state = 'walk';
        npc.stateTimer = 1.6 + rand() * 2.2;
      } else {
        npc.state = 'idle';
        npc.stateTimer = 1.4 + rand() * 1.6;
        npc.facingAngle = (rand() - 0.5) * Math.PI * 2;
      }
    }
    return;
  }

  // 'walk' state
  const dx = npc.targetX - npc.x;
  const dy = npc.targetY - npc.y;
  const dist = Math.hypot(dx, dy);
  if (dist <= 3 || npc.stateTimer <= 0) {
    npc.vx = 0;
    npc.vy = 0;
    npc.state = 'idle';
    npc.stateTimer = 1.8 + rand() * 2.6;
    return;
  }

  const speed = 24;
  npc.vx = (dx / dist) * speed;
  npc.vy = (dy / dist) * speed;
  npc.facingAngle = Math.atan2(dy, dx);

  const prevX = npc.x;
  const prevY = npc.y;
  const nextX = npc.x + npc.vx * dt;
  const nextY = npc.y + npc.vy * dt;
  let moved = false;

  if (!opts.isBlocked(nextX, npc.y)) {
    npc.x = nextX;
    moved = true;
  } else {
    npc.vx = 0;
  }
  if (!opts.isBlocked(npc.x, nextY)) {
    npc.y = nextY;
    moved = true;
  } else {
    npc.vy = 0;
  }

  npc.walkDistance += Math.hypot(npc.x - prevX, npc.y - prevY);
  if (!moved) {
    npc.state = 'idle';
    npc.stateTimer = 1.4 + rand() * 1.5;
  }
}

export function getStationDisplayLabel(station: CraftingStationId): string {
  switch (station) {
    case 'hand':
      return 'A Mano';
    case 'workbench':
      return 'Mesa de Trabajo';
    case 'campfire':
      return 'Fogata';
    case 'furnace':
      return 'Horno';
    case 'anvil':
      return 'Yunque';
    case 'alchemy_table':
      return 'Mesa de Alquimia';
    case 'loom':
      return 'Telar';
    case 'arcane_table':
      return 'Mesa Arcana';
    default:
      return station;
  }
}

export interface GuideRecipeUsage {
  id: string;
  outputId: ItemId;
  outputCount: number;
  station: CraftingStationId;
  stationLabel: string;
  requiresWater?: boolean;
  ingredients: Array<{ itemId: ItemId; count: number }>;
}

export interface ItemLookupResult {
  itemId: ItemId;
  name: string;
  summary: string;
  usageTags: string[];
  usedInRecipes: GuideRecipeUsage[];
  smeltsInto: Array<{
    inputCount: number;
    outputId: ItemId;
    outputCount: number;
    durationSeconds: number;
  }>;
  campfireCookOutput: ItemId | null;
  fuelDurationSeconds: number;
  craftedByRecipes: GuideRecipeUsage[];
}

function toGuideRecipeUsage(r: CraftingRecipe): GuideRecipeUsage {
  return {
    id: r.id,
    outputId: r.outputId,
    outputCount: r.outputCount,
    station: r.station,
    stationLabel: getStationDisplayLabel(r.station),
    requiresWater: r.requiresWater,
    ingredients: r.ingredients.map((ing) => ({ itemId: ing.itemId, count: ing.count })),
  };
}

export function lookupItemUsesAndRecipes(itemId: ItemId): ItemLookupResult {
  const def = ITEM_DEFINITIONS[itemId];
  const isWoodLog = isWoodLogItemId(itemId);
  const usedInRecipes = CRAFTING_RECIPES.filter((r) =>
    r.ingredients.some((ing) => ing.itemId === itemId || (isWoodLog && ing.itemId === 'wood')),
  ).map(toGuideRecipeUsage);

  const craftedByRecipes = CRAFTING_RECIPES.filter((r) => r.outputId === itemId).map(toGuideRecipeUsage);

  const smeltsInto = FURNACE_SMELT_RECIPES.filter((s) => s.inputId === itemId).map((s) => ({
    inputCount: s.inputCount,
    outputId: s.outputId,
    outputCount: s.outputCount,
    durationSeconds: s.durationSeconds,
  }));

  const campfireCookOutput: ItemId | null =
    itemId === 'raw_meat' ? 'cooked_meat' : itemId === 'raw_fish' ? 'cooked_fish' : null;
  const fuelDurationSeconds = getFurnaceFuelDuration(itemId);

  const rawSummary = formatItemSummary(def);
  let summary = rawSummary;
  if (!rawSummary || rawSummary === def.shortName || rawSummary === def.name) {
    if (itemId === 'rope') {
      summary = 'Permite atar y jalar estatuas petrificadas o animales sin dañarlos.';
    } else if (def.floorKind) {
      summary = 'Suelo colocable para pavimentar caminos y completar casas de NPCs.';
    } else if (def.placeKind && isWallStructureKind(def.placeKind)) {
      summary = 'Pared colocable para cerrar habitaciones y proteger tu campamento.';
    } else if (def.placeKind && isGateStructureKind(def.placeKind)) {
      summary = 'Puerta abatible indispensable para validar la entrada de una casa.';
    } else if (def.placeKind) {
      summary = 'Estructura o decoración que puedes colocar en el mundo.';
    } else if (def.groundKind) {
      summary = 'Material de terreno para restaurar tierra o trazar senderos.';
    } else if (def.category === 'seed') {
      summary = 'Semilla cultivable en tierra arada con azada.';
    } else if (usedInRecipes.length > 0 || smeltsInto.length > 0) {
      const parts: string[] = [];
      if (usedInRecipes.length > 0) {
        parts.push(`participa en ${usedInRecipes.length} recetas`);
      }
      if (smeltsInto.length > 0) {
        parts.push('se puede fundir en horno');
      }
      if (fuelDurationSeconds > 0) {
        parts.push('sirve como combustible');
      }
      summary = `Recurso versátil: ${parts.join(', ')}.`;
    } else {
      summary = 'Objeto de colección o utilidad en tu aventura.';
    }
  }

  const usageTags: string[] = [];
  if (usedInRecipes.length > 0 || smeltsInto.length > 0 || campfireCookOutput) {
    usageTags.push('Material de fabricación');
  }
  if (fuelDurationSeconds > 0) {
    usageTags.push(`Combustible de horno (${fuelDurationSeconds.toFixed(1)}s)`);
  }
  if (itemId === 'rope') {
    usageTags.push('Ata y jala estatuas petrificadas o animales');
  }
  if (def.category === 'food') {
    usageTags.push('Comestible / Consumible');
  }
  if (def.category === 'placeable' || def.floorKind || def.placeKind || def.groundKind) {
    usageTags.push('Construible en el mundo');
  }
  if (def.category === 'seed') {
    usageTags.push('Semilla para tierra arada');
  }
  if (def.category === 'tool' || def.category === 'weapon') {
    usageTags.push(def.category === 'weapon' ? 'Arma de combate' : 'Herramienta de trabajo');
  }
  if (def.category === 'accessory' || def.category === 'clothing') {
    usageTags.push('Equipable en inventario');
  }
  if (usageTags.length === 0) {
    usageTags.push('Objeto coleccionable / recurso');
  }

  return {
    itemId,
    name: def.name,
    summary,
    usageTags,
    usedInRecipes,
    smeltsInto,
    campfireCookOutput,
    fuelDurationSeconds,
    craftedByRecipes,
  };
}
