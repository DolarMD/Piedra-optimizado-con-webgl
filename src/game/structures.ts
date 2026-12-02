import { getStoneMaxHp, getStructureFootprint, getTreeMaxHpForSpecies } from './items';
import {
  clearSiteStruct as clearStruct,
  fillSiteFloorRect as fillFloorRect,
  makeSiteLootSlots,
  mapSiteBox as mapBox,
  setSiteFloor as setFloor,
  setSiteStruct as setStruct,
  setSiteStructIfEmpty as setStructIfEmpty,
  type SiteGridBuilder as StructBuilder,
} from './siteBuilder';
import type {
  CropKind,
  FloorKind,
  GrassTuft,
  InventorySlot,
  ItemId,
  MicroPoiSite,
  SiteVariant,
  StoneEntity,
  StructureKind,
  TreeEntity,
  VillageLayout,
  VillageRoof,
  VillageRoofStyle,
  WorldSite,
} from './types';
import { generateVillageLayout, getVillageName, getVillageSizeLabel } from './village';
import { seededHash2D, TILE_SIZE, tileKey } from './world';

const TEMPLE_TITLES: Record<'sun_temple' | 'forest_sanctuary' | 'crystal_observatory', string[]> = {
  sun_temple: ['Templo Solar', 'Templo del Alba', 'Santuario Dorado'],
  forest_sanctuary: ['Santuario Silvestre', 'Templo del Musgo', 'Santuario Verde'],
  crystal_observatory: ['Observatorio Astral', 'Templo de Cristal', 'Círculo Estelar'],
};

const RUIN_TITLES: Record<'ruined_keep' | 'ruined_cloister' | 'stone_henge' | 'flash_circle', string[]> = {
  ruined_keep: ['Fuerte en Ruinas', 'Torreón Caído', 'Bastión Antiguo'],
  ruined_cloister: ['Claustro Antiguo', 'Abadía en Ruinas', 'Ruinas del Claustro'],
  stone_henge: ['Círculo Megalítico', 'Piedras Ancestrales', 'Menhires del Valle'],
  flash_circle: ['Círculo del Destello', 'Altar de los Antiguos', 'Anillo de la Petrificación'],
};

const OUTPOST_TITLES: Record<'windmill_farm' | 'watchtower' | 'ranger_cabin' | 'wayside_inn', string[]> = {
  windmill_farm: ['Molino del Prado', 'Granja del Molino', 'Molino de Viento'],
  watchtower: ['Atalaya del Camino', 'Torre Vigía', 'Atalaya Real'],
  ranger_cabin: ['Cabaña del Bosque', 'Refugio Silvestre', 'Cabaña de Caza'],
  wayside_inn: ['Posada del Viajero', 'Venta del Camino', 'Posada Serena'],
};

const SHRINE_TITLES: Record<'traveler_shrine' | 'rune_circle' | 'sacred_spring', string[]> = {
  traveler_shrine: ['Ermita del Viajero', 'Altar del Camino', 'Capilla Serena'],
  rune_circle: ['Círculo Rúnico', 'Monolito Sagrado', 'Altar de Runas'],
  sacred_spring: ['Manantial Sagrado', 'Fuente Antigua', 'Oasis del Valle'],
};

export function getWorldSiteName(site: WorldSite): string {
  if (site.kind === 'village') return getVillageName(site);
  if (site.kind === 'camp') return 'Campamento Base';
  if (site.kind === 'mine') return 'Entrada de Mina';

  const v = site.variant;
  const pick = (arr: string[]) =>
    arr[Math.floor(seededHash2D(site.regionX, site.regionY, site.seed + 31) * arr.length) % arr.length];

  if (site.kind === 'temple') {
    const key = v === 'forest_sanctuary' || v === 'crystal_observatory' ? v : 'sun_temple';
    return pick(TEMPLE_TITLES[key]);
  }
  if (site.kind === 'ruin') {
    const key =
      v === 'ruined_cloister' || v === 'stone_henge' || v === 'flash_circle' ? v : 'ruined_keep';
    return pick(RUIN_TITLES[key]);
  }
  if (site.kind === 'outpost') {
    const key =
      v === 'watchtower' || v === 'ranger_cabin' || v === 'wayside_inn' ? v : 'windmill_farm';
    return pick(OUTPOST_TITLES[key]);
  }
  if (site.kind === 'shrine') {
    const key = v === 'rune_circle' || v === 'sacred_spring' ? v : 'traveler_shrine';
    return pick(SHRINE_TITLES[key]);
  }
  return 'Lugar Antiguo';
}

export function getWorldSiteSubtitle(site: WorldSite): string {
  if (site.kind === 'village') return getVillageSizeLabel(site.villageSize ?? 'medium');
  if (site.kind === 'temple') return 'Templo Antiguo';
  if (site.kind === 'ruin') {
    return site.variant === 'flash_circle' ? 'Altar de Invocación' : 'Ruinas Antiguas';
  }
  if (site.kind === 'outpost') {
    if (site.variant === 'windmill_farm') return 'Molino y Granja';
    if (site.variant === 'watchtower') return 'Puesto Vigía';
    if (site.variant === 'ranger_cabin') return 'Refugio de Explorador';
    return 'Posada Rural';
  }
  if (site.kind === 'shrine') return 'Santuario Menor';
  return 'Campamento';
}

function makeRelicLoot(seed: number, pool: Array<[ItemId, number]>): Array<InventorySlot | null> {
  return makeSiteLootSlots(seed, pool, { stepX: 19, stepY: 11, seedOffset: 211, minRoll: 0.25 });
}

function addEnclosedStructure(
  b: StructBuilder,
  id: string,
  tx1: number,
  ty1: number,
  tx2: number,
  ty2: number,
  wallKind: StructureKind,
  floorKind: FloorKind,
  roofStyle: VillageRoofStyle,
  doorSide: 'south' | 'north' | 'east' | 'west',
  role: VillageRoof['role'],
  populate: (
    insideSafe: (
      tx: number,
      ty: number,
      kind: StructureKind,
      opts?: { rotation?: number; chestSlots?: Array<InventorySlot | null> },
    ) => void,
    bounds: { ix1: number; iy1: number; ix2: number; iy2: number },
  ) => void,
): void {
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
    setFloor(b, stepTx, stepTy, floorKind);
    setFloor(b, stepTx + 1, stepTy, floorKind);
    clearStruct(b, stepTx, stepTy);
    clearStruct(b, stepTx + 1, stepTy);
  } else {
    setFloor(b, stepTx, stepTy, floorKind);
    setFloor(b, stepTx, stepTy + 1, floorKind);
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

  populate(
    (tx, ty, kind, opts) => {
      const rot = opts?.rotation ?? 0;
      const fp = getStructureFootprint(kind, rot);
      if (tx < ix1 || tx + fp.w - 1 > ix2 || ty < iy1 || ty + fp.h - 1 > iy2) return;
      for (let dy = 0; dy < fp.h; dy++) {
        for (let dx = 0; dx < fp.w; dx++) {
          const k = tileKey(tx + dx, ty + dy);
          if (insideTiles.has(k) || b.occupiedOwner.has(k) || b.farmMap.has(k)) return;
        }
      }
      setStruct(b, tx, ty, kind, opts);
    },
    { ix1, iy1, ix2, iy2 },
  );

  const w = tx2 - tx1 + 1;
  const h = ty2 - ty1 + 1;
  b.roofs.push({
    id,
    siteId: b.siteId,
    tx1,
    ty1,
    tx2,
    ty2,
    style: roofStyle,
    role,
    doorTx,
    doorTy,
    doorWidth,
    doorSide,
    roofAxis: h > w ? 'ns' : 'ew',
    hasChimney: role === 'tavern' || role === 'cottage',
    chimneyTx: ix1,
    chimneyTy: iy1,
    wallKeys,
  });
}

function addFarmPatch(b: StructBuilder, tx1: number, ty1: number, tx2: number, ty2: number, seed: number): void {
  const midX = Math.floor((tx1 + tx2 - 1) / 2);
  for (let ty = ty1; ty <= ty2; ty++) {
    for (let tx = tx1; tx <= tx2; tx++) {
      const isEdge = tx === tx1 || tx === tx2 || ty === ty1 || ty === ty2;
      if (isEdge) {
        if (ty === ty1 && (tx === midX || tx === midX + 1)) {
          setStruct(b, tx, ty, 'fence_gate', { isOpen: true });
          setFloor(b, tx, ty, 'stone_floor');
        } else {
          setStruct(b, tx, ty, 'wood_fence');
        }
      } else {
        const cropKind: CropKind =
          Math.floor((tx - tx1) / 2) % 3 === 0 ? 'wheat' : Math.floor((tx - tx1) / 2) % 3 === 1 ? 'wheat' : 'pumpkin';
        const stageRoll = seededHash2D(tx * 17, ty * 23, seed + 55);
        b.farmMap.set(tileKey(tx, ty), { tx, ty, cropKind, stage: stageRoll > 0.45 ? 3 : 2 });
      }
    }
  }
}

function buildTempleSite(b: StructBuilder, variant: SiteVariant): void {
  const { cx, cy, seed } = b;

  if (variant === 'sun_temple') {
    fillFloorRect(b, ...mapBox(b, -6, -2, 6, 2), 'stone_floor');
    fillFloorRect(b, ...mapBox(b, -2, -6, 2, 6), 'stone_floor');
    fillFloorRect(b, ...mapBox(b, -4, -4, 4, 4), 'temple_floor');
    fillFloorRect(b, ...mapBox(b, -1, -6, 1, 6), 'temple_floor');
    fillFloorRect(b, ...mapBox(b, -6, -1, 6, 1), 'temple_floor');

    for (const px of [-4, 5]) {
      setStructIfEmpty(b, cx + px, cy - 12, 'stone_pillar');
      setStructIfEmpty(b, cx + px, cy + 13, 'stone_pillar');
    }
    for (const py of [-4, 5]) {
      setStructIfEmpty(b, cx - 12, cy + py, 'stone_pillar');
      setStructIfEmpty(b, cx + 13, cy + py, 'stone_pillar');
    }
    for (const [lx, ly] of [
      [-8, -8], [9, -8], [-8, 9], [9, 9],
    ]) {
      setStructIfEmpty(b, cx + lx, cy + ly, 'lantern');
    }
    for (const sx of [-8, 9]) {
      setStructIfEmpty(b, cx + sx, cy - 4, 'stone_pillar');
      setStructIfEmpty(b, cx + sx, cy + 5, 'stone_pillar');
    }

    setStruct(b, cx, cy, 'ancient_altar');
    setStructIfEmpty(b, cx - 5, cy - 2, 'stone_statue');
    setStructIfEmpty(b, cx + 4, cy - 2, 'stone_statue');
    setStructIfEmpty(b, cx - 5, cy - 8, 'chest', {
      chestSlots: makeRelicLoot(seed, [
        ['crystal', 2],
        ['copper_ingot', 3],
        ['bread', 2],
        ['torch', 4],
      ]),
    });
    setStructIfEmpty(b, cx + 4, cy - 8, 'chest', {
      chestSlots: makeRelicLoot(seed + 41, [
        ['iron_ingot', 2],
        ['pumpkin_seeds', 3],
        ['apple', 3],
      ]),
    });
    setStructIfEmpty(b, cx - 4, cy + 8, 'wood_bench');
    setStructIfEmpty(b, cx + 4, cy + 8, 'flower_pot');
    setStructIfEmpty(b, cx - 2, cy + 14, 'signpost');
  } else if (variant === 'forest_sanctuary') {
    fillFloorRect(b, ...mapBox(b, -6, -6, 6, 6), 'mossy_floor');
    fillFloorRect(b, ...mapBox(b, -3, -1, 3, 5), 'temple_floor');

    for (let d = -12; d <= 13; d++) {
      const farEnough = d < -4 || d > 5;
      const isPillarGap = d === -8 || d === 9;
      if (farEnough && !isPillarGap) {
        setStructIfEmpty(b, cx + d, cy + 13, 'mossy_wall');
        setStructIfEmpty(b, cx - 12, cy + d, 'mossy_wall');
        setStructIfEmpty(b, cx + 13, cy + d, 'mossy_wall');
      }
    }
    setStructIfEmpty(b, cx - 4, cy + 13, 'stone_pillar');
    setStructIfEmpty(b, cx + 5, cy + 13, 'stone_pillar');

    addEnclosedStructure(
      b,
      `${b.siteId}:sanctum`,
      ...mapBox(b, -3, -6, 3, -2),
      'stone_wall',
      'temple_floor',
      'temple',
      'south',
      'hall',
      (place, { ix1, iy1, ix2, iy2 }) => {
        place(cx, iy1, 'ancient_altar');
        place(ix1, iy1, 'stone_statue');
        place(ix2 - 1, iy1, 'chest', {
          chestSlots: makeRelicLoot(seed, [
            ['crystal', 2],
            ['carrot_soup', 2],
            ['iron_ingot', 2],
            ['carrot_seeds', 4],
          ]),
        });
        place(ix1, iy2, 'flower_pot');
        place(ix2, iy2, 'lantern');
      },
    );

    setStructIfEmpty(b, cx - 1, cy + 4, 'town_fountain');
    setStructIfEmpty(b, cx - 8, cy + 4, 'wood_bench', { rotation: 1 });
    setStructIfEmpty(b, cx + 8, cy + 4, 'wood_bench', { rotation: 1 });
    setStructIfEmpty(b, cx - 6, cy + 10, 'lantern');
    setStructIfEmpty(b, cx + 7, cy + 10, 'lantern');
    setStructIfEmpty(b, cx - 4, cy + 15, 'signpost');
  } else {
    fillFloorRect(b, ...mapBox(b, -7, -7, 7, 7), 'stone_floor');
    fillFloorRect(b, ...mapBox(b, -5, -5, 5, 5), 'temple_floor');
    for (const [ox, oy] of [
      [-7, -7], [-6, -7], [-7, -6],
      [7, -7], [6, -7], [7, -6],
      [-7, 7], [-6, 7], [-7, 6],
      [7, 7], [6, 7], [7, 6],
    ]) {
      for (let dy = 0; dy <= 1; dy++) {
        for (let dx = 0; dx <= 1; dx++) {
          b.floorMap.delete(tileKey(cx + ox * 2 + dx, cy + oy * 2 + dy));
        }
      }
    }

    for (const [px, py] of [
      [-10, -10], [11, -10], [-10, 11], [11, 11],
      [-14, -4], [-14, 5], [15, -4], [15, 5],
    ]) {
      setStructIfEmpty(b, cx + px, cy + py, 'stone_pillar');
    }

    setStruct(b, cx, cy, 'monolith');
    setStructIfEmpty(b, cx, cy - 6, 'ancient_altar');
    setStructIfEmpty(b, cx - 6, cy, 'stone_statue');
    setStructIfEmpty(b, cx + 6, cy, 'stone_statue');
    setStructIfEmpty(b, cx - 6, cy - 6, 'lantern');
    setStructIfEmpty(b, cx + 7, cy - 6, 'lantern');
    setStructIfEmpty(b, cx - 6, cy + 7, 'lantern');
    setStructIfEmpty(b, cx + 6, cy + 6, 'chest', {
      chestSlots: makeRelicLoot(seed, [
        ['crystal', 3],
        ['copper_ingot', 2],
        ['stone_pick', 1],
        ['bread', 2],
      ]),
    });
    setStructIfEmpty(b, cx - 4, cy + 12, 'wood_bench');
    setStructIfEmpty(b, cx + 4, cy + 12, 'signpost');
  }
}

function buildRuinSite(b: StructBuilder, variant: SiteVariant): void {
  const { cx, cy, seed } = b;

  if (variant === 'ruined_keep') {
    fillFloorRect(b, ...mapBox(b, -6, -6, 6, 6), 'mossy_floor');
    for (let d = -12; d <= 13; d++) {
      if (d > 1 && d < 12 && d !== 6 && d !== 7) setStructIfEmpty(b, cx + d, cy - 12, 'mossy_wall');
      if ((d <= -6 || d >= 7) && Math.abs(d) !== 10) setStructIfEmpty(b, cx + d, cy + 13, 'mossy_wall');
      if (d >= 2 && d <= 11 && d !== 6 && d !== 7) setStructIfEmpty(b, cx - 12, cy + d, 'mossy_wall');
      if ((d <= -4 || d >= 5) && Math.abs(d) !== 8) setStructIfEmpty(b, cx + 13, cy + d, 'mossy_wall');
    }
    setStructIfEmpty(b, cx + 13, cy - 12, 'stone_pillar');
    setStructIfEmpty(b, cx - 12, cy + 13, 'stone_pillar');
    setStructIfEmpty(b, cx + 13, cy + 13, 'stone_pillar');

    addEnclosedStructure(
      b,
      `${b.siteId}:keep`,
      ...mapBox(b, -6, -6, -1, -2),
      'mossy_wall',
      'stone_floor',
      'mossy',
      'south',
      'tower',
      (place, { ix1, iy1, ix2, iy2 }) => {
        place(ix1, iy1, 'chest', {
          chestSlots: makeRelicLoot(seed, [
            ['iron_ore', 3],
            ['coal', 5],
            ['stone_sword', 1],
            ['torch', 4],
          ]),
        });
        place(ix2, iy1, 'cozy_bed');
        place(ix1, iy2 - 1, 'wood_table');
        place(ix2, iy2, 'lantern');
      },
    );

    setStructIfEmpty(b, cx + 4, cy + 2, 'village_well');
    setStructIfEmpty(b, cx + 6, cy - 4, 'stone_statue');
    setStructIfEmpty(b, cx - 4, cy + 6, 'campfire');
    setStructIfEmpty(b, cx - 6, cy + 6, 'wood_bench', { rotation: 1 });
    setStructIfEmpty(b, cx + 8, cy + 8, 'hay_bale');
    setStructIfEmpty(b, cx - 2, cy + 13, 'signpost');
  } else if (variant === 'ruined_cloister') {
    fillFloorRect(b, ...mapBox(b, -5, -6, 5, 6), 'mossy_floor');
    fillFloorRect(b, ...mapBox(b, -2, -1, 2, 6), 'temple_floor');

    addEnclosedStructure(
      b,
      `${b.siteId}:chapel`,
      ...mapBox(b, -3, -6, 3, -2),
      'mossy_wall',
      'temple_floor',
      'mossy',
      'south',
      'hall',
      (place, { ix1, iy1, ix2, iy2 }) => {
        place(cx, iy1, 'ancient_altar');
        place(ix1, iy1, 'chest', {
          chestSlots: makeRelicLoot(seed, [
            ['crystal', 1],
            ['bread', 3],
            ['copper_ingot', 2],
            ['wheat_seeds', 5],
          ]),
        });
        place(ix2, iy1, 'lantern');
        place(ix1, iy2, 'wood_bench');
        place(ix2, iy2, 'flower_pot');
      },
    );

    for (const y of [0, 4, 8]) {
      setStructIfEmpty(b, cx - 8, cy + y, 'stone_pillar');
      setStructIfEmpty(b, cx + 9, cy + y, 'stone_pillar');
    }
    setStructIfEmpty(b, cx, cy + 6, 'stone_statue');
    setStructIfEmpty(b, cx - 4, cy + 10, 'lantern');
    setStructIfEmpty(b, cx + 4, cy + 12, 'signpost');
  } else if (variant === 'flash_circle') {
    for (let dy = -12; dy <= 12; dy++) {
      for (let dx = -12; dx <= 12; dx++) {
        const r = Math.hypot(dx, dy);
        if (r <= 4.3) {
          setFloor(b, cx + dx, cy + dy, 'temple_floor');
        } else if (r <= 9.6) {
          setFloor(b, cx + dx, cy + dy, (Math.abs(dx) + Math.abs(dy)) % 5 === 0 ? 'mossy_floor' : 'stone_floor');
        } else if (r <= 12.1 && Math.abs(dx) <= 2) {
          setFloor(b, cx + dx, cy + dy, 'stone_floor');
        }
      }
    }

    // Ring of 10 stone pillars providing tactical line-of-sight cover against Destello Petrificante
    const pillarRing: Array<[number, number]> = [
      [-6, -4],
      [-3, -6],
      [3, -6],
      [6, -4],
      [7, 0],
      [6, 4],
      [3, 6],
      [-3, 6],
      [-6, 4],
      [-7, 0],
    ];
    for (const [px, py] of pillarRing) {
      setStructIfEmpty(b, cx + px, cy + py, 'stone_pillar');
    }

    setStructIfEmpty(b, cx - 10, cy - 2, 'mossy_wall');
    setStructIfEmpty(b, cx - 10, cy + 2, 'mossy_wall');
    setStructIfEmpty(b, cx + 10, cy - 2, 'mossy_wall');
    setStructIfEmpty(b, cx + 10, cy + 2, 'mossy_wall');
    setStructIfEmpty(b, cx - 3, cy + 10, 'iron_brazier');
    setStructIfEmpty(b, cx + 3, cy + 10, 'iron_brazier');

    // Central 2x2 summoning pedestal (anchored at cx-1, cy-1 so world center is cx,cy)
    setStruct(b, cx - 1, cy - 1, 'monolith_pedestal');

    setStructIfEmpty(b, cx + 8, cy - 8, 'chest', {
      chestSlots: makeRelicLoot(seed, [
        ['iron_ore', 4],
        ['coal', 6],
        ['healing_potion', 1],
        ['torch', 4],
      ]),
    });
    setStructIfEmpty(b, cx - 4, cy + 11, 'signpost');
  } else {
    fillFloorRect(b, ...mapBox(b, -5, -5, 5, 5), 'mossy_floor');
    fillFloorRect(b, ...mapBox(b, -2, -2, 2, 2), 'temple_floor');

    for (const [px, py] of [
      [-8, -4], [-8, 5], [9, -4], [9, 5],
      [-4, -8], [5, -8], [-4, 9], [5, 9],
    ]) {
      setStructIfEmpty(b, cx + px, cy + py, 'stone_pillar');
    }
    setStructIfEmpty(b, cx - 10, cy, 'mossy_wall');
    setStructIfEmpty(b, cx + 11, cy, 'mossy_wall');
    setStruct(b, cx, cy, 'monolith');
    setStructIfEmpty(b, cx, cy + 4, 'ancient_altar');
    setStructIfEmpty(b, cx + 6, cy - 6, 'chest', {
      chestSlots: makeRelicLoot(seed, [
        ['crystal', 2],
        ['copper_ore', 4],
        ['pumpkin_seeds', 3],
        ['bread', 2],
      ]),
    });
    setStructIfEmpty(b, cx - 6, cy + 6, 'signpost');
  }
}

function buildOutpostSite(b: StructBuilder, variant: SiteVariant): VillageLayout['parkedWheelbarrow'] {
  const { cx, cy, seed } = b;

  if (variant === 'windmill_farm') {
    fillFloorRect(b, ...mapBox(b, -6, -6, 6, 0), 'stone_floor');
    setStructIfEmpty(b, cx + 6, cy - 8, 'windmill');
    setStructIfEmpty(b, cx + 10, cy - 8, 'hay_bale');
    setStructIfEmpty(b, cx + 10, cy - 6, 'hay_bale');
    setStructIfEmpty(b, cx + 2, cy - 4, 'wood_table');
    setStructIfEmpty(b, cx + 2, cy - 8, 'lantern');
    setStructIfEmpty(b, cx + 11, cy - 2, 'signpost');

    addEnclosedStructure(
      b,
      `${b.siteId}:millhouse`,
      ...mapBox(b, -6, -6, -1, -2),
      'wood_wall',
      'wood_floor',
      'thatch',
      'south',
      'bakery',
      (place, { ix1, iy1, ix2, iy2 }) => {
        place(ix1, iy1, 'cozy_bed');
        place(ix2 - 1, iy1, 'campfire');
        place(ix1, iy2 - 1, 'wood_table');
        place(ix2 - 1, iy2, 'chest', {
          chestSlots: makeRelicLoot(seed, [
            ['wheat', 8],
            ['bread', 3],
            ['wheat_seeds', 6],
            ['hoe', 1],
          ]),
        });
      },
    );

    addFarmPatch(b, ...mapBox(b, -6, 1, 5, 6), seed);
    return { tx: cx + 4, ty: cy - 2 };
  }

  if (variant === 'watchtower') {
    fillFloorRect(b, ...mapBox(b, -5, -5, 5, 5), 'stone_floor');
    addEnclosedStructure(
      b,
      `${b.siteId}:watchtower`,
      ...mapBox(b, -2, -4, 2, 0),
      'stone_wall',
      'stone_floor',
      'slate',
      'south',
      'tower',
      (place, { ix1, iy1, ix2, iy2 }) => {
        place(ix1, iy1, 'lantern');
        place(ix2 - 1, iy1, 'chest', {
          chestSlots: makeRelicLoot(seed, [
            ['stone_sword', 1],
            ['torch', 4],
            ['cooked_meat', 2],
            ['coal', 4],
          ]),
        });
        place(ix1, iy2 - 1, 'wood_table');
        place(ix2, iy2, 'wood_chair', { rotation: 0 });
      },
    );

    for (const [fx, fy] of [
      [-10, -10], [-9, -10], [-8, -10], [-10, -9], [-10, -8],
      [11, -10], [10, -10], [9, -10], [11, -9], [11, -8],
      [-10, 11], [-9, 11], [-8, 11], [-10, 10], [-10, 9],
      [11, 11], [10, 11], [9, 11], [11, 10], [11, 9],
    ]) {
      setStructIfEmpty(b, cx + fx, cy + fy, 'wood_fence');
    }
    setStructIfEmpty(b, cx - 6, cy + 4, 'campfire');
    setStructIfEmpty(b, cx - 8, cy + 4, 'wood_bench', { rotation: 1 });
    setStructIfEmpty(b, cx + 6, cy + 4, 'hay_bale');
    setStructIfEmpty(b, cx + 4, cy + 8, 'lantern');
    setStructIfEmpty(b, cx - 4, cy + 8, 'signpost');
    return undefined;
  }

  if (variant === 'ranger_cabin') {
    fillFloorRect(b, ...mapBox(b, -4, -4, 4, 4), 'wood_floor');
    addEnclosedStructure(
      b,
      `${b.siteId}:cabin`,
      ...mapBox(b, -3, -4, 2, 0),
      'wood_wall',
      'wood_floor',
      'timber',
      'south',
      'cottage',
      (place, { ix1, iy1, ix2, iy2 }) => {
        place(ix1, iy1, 'cozy_bed');
        place(ix2 - 1, iy1, 'workbench');
        place(ix1, iy2, 'chest', {
          chestSlots: makeRelicLoot(seed, [
            ['apple', 4],
            ['berry', 5],
            ['wood', 8],
            ['wood_axe', 1],
          ]),
        });
        place(ix2 - 1, iy2 - 1, 'wood_table');
      },
    );

    setStructIfEmpty(b, cx - 4, cy + 4, 'campfire');
    setStructIfEmpty(b, cx - 6, cy + 4, 'wood_bench', { rotation: 1 });
    setStructIfEmpty(b, cx + 2, cy + 4, 'flower_pot');
    setStructIfEmpty(b, cx + 7, cy - 4, 'hay_bale');
    setStructIfEmpty(b, cx + 8, cy - 2, 'lantern');
    setStructIfEmpty(b, cx + 2, cy + 8, 'signpost');

    const [gx1, gy1, gx2, gy2] = mapBox(b, 2, 2, 4, 3);
    for (let x = gx1; x <= gx2; x++) {
      for (let y = gy1; y <= gy2; y++) {
        b.farmMap.set(tileKey(x, y), { tx: x, ty: y, cropKind: 'carrot', stage: 3 });
      }
    }
    return undefined;
  }

  // Wayside Inn
  fillFloorRect(b, ...mapBox(b, -6, -5, 5, 5), 'stone_floor');
  addEnclosedStructure(
    b,
    `${b.siteId}:inn`,
    ...mapBox(b, -4, -5, 3, -1),
    'wood_wall',
    'wood_floor',
    'terracotta',
    'south',
    'tavern',
    (place, { ix1, iy1, ix2, iy2 }) => {
      place(ix1, iy1, 'campfire');
      place(ix2, iy1, 'cozy_bed');
      place(ix2 - 3, iy1, 'chest', {
        chestSlots: makeRelicLoot(seed, [
          ['cooked_meat', 3],
          ['bread', 4],
          ['carrot_soup', 2],
          ['apple', 4],
        ]),
      });
      place(ix1, iy2 - 1, 'wood_table');
      place(ix1 + 2, iy2, 'wood_chair', { rotation: 0 });
      place(ix2 - 1, iy2 - 1, 'wood_table');
    },
  );
  setStructIfEmpty(b, cx - 8, cy + 4, 'village_well');
  setStructIfEmpty(b, cx + 5, cy + 4, 'market_stall');
  setStructIfEmpty(b, cx - 4, cy + 8, 'wood_bench');
  setStructIfEmpty(b, cx + 2, cy + 8, 'flower_pot');
  setStructIfEmpty(b, cx - 10, cy + 2, 'lantern');
  setStructIfEmpty(b, cx + 9, cy + 2, 'lantern');
  setStructIfEmpty(b, cx + 6, cy + 8, 'signpost');
  return { tx: cx - 10, ty: cy + 8 };
}

function buildShrineSite(b: StructBuilder, variant: SiteVariant): void {
  const { cx, cy, seed } = b;

  if (variant === 'traveler_shrine') {
    fillFloorRect(b, ...mapBox(b, -2, -2, 2, 2), 'stone_floor');
    fillFloorRect(b, ...mapBox(b, -1, -1, 1, 1), 'temple_floor');
    setStructIfEmpty(b, cx - 4, cy - 4, 'stone_pillar');
    setStructIfEmpty(b, cx + 5, cy - 4, 'stone_pillar');
    setStructIfEmpty(b, cx - 4, cy + 5, 'lantern');
    setStructIfEmpty(b, cx + 5, cy + 5, 'lantern');
    setStruct(b, cx, cy, 'ancient_altar');
    setStructIfEmpty(b, cx + 4, cy, 'chest', {
      chestSlots: makeRelicLoot(seed, [
        ['bread', 2],
        ['berry', 4],
        ['torch', 3],
        ['wheat_seeds', 4],
      ]),
    });
    setStructIfEmpty(b, cx - 4, cy, 'wood_bench', { rotation: 1 });
    setStructIfEmpty(b, cx, cy + 6, 'signpost');
  } else if (variant === 'rune_circle') {
    fillFloorRect(b, ...mapBox(b, -3, -3, 3, 3), 'mossy_floor');
    fillFloorRect(b, ...mapBox(b, -1, -1, 1, 1), 'temple_floor');
    setStruct(b, cx, cy, 'monolith');
    setStructIfEmpty(b, cx - 6, cy - 6, 'stone_pillar');
    setStructIfEmpty(b, cx + 7, cy - 6, 'stone_pillar');
    setStructIfEmpty(b, cx - 6, cy + 7, 'stone_pillar');
    setStructIfEmpty(b, cx + 7, cy + 7, 'stone_pillar');
    setStructIfEmpty(b, cx - 5, cy, 'stone_statue');
    setStructIfEmpty(b, cx + 4, cy, 'stone_statue');
    setStructIfEmpty(b, cx, cy - 5, 'chest', {
      chestSlots: makeRelicLoot(seed, [
        ['crystal', 2],
        ['coal', 4],
        ['carrot_seeds', 3],
      ]),
    });
    setStructIfEmpty(b, cx - 2, cy + 6, 'signpost');
  } else {
    fillFloorRect(b, ...mapBox(b, -3, -3, 3, 3), 'mossy_floor');
    fillFloorRect(b, ...mapBox(b, -2, -2, 2, 2), 'temple_floor');
    setStruct(b, cx, cy, 'town_fountain');
    setStructIfEmpty(b, cx - 6, cy - 4, 'lantern');
    setStructIfEmpty(b, cx + 7, cy - 4, 'lantern');
    setStructIfEmpty(b, cx - 4, cy - 6, 'stone_statue');
    setStructIfEmpty(b, cx + 4, cy - 6, 'stone_statue');
    setStructIfEmpty(b, cx - 4, cy + 6, 'wood_bench');
    setStructIfEmpty(b, cx + 4, cy + 6, 'flower_pot');
    setStructIfEmpty(b, cx + 6, cy + 4, 'signpost');
  }
}

const siteLayoutCache = new Map<string, VillageLayout>();
const SITE_LAYOUT_CACHE_LIMIT = 64;

export function generateSiteLayout(worldSeed: number, site: WorldSite): VillageLayout {
  if (site.kind === 'village') {
    return generateVillageLayout(worldSeed, site);
  }

  const cKey = `${worldSeed}:${site.id}:${site.variant ?? ''}`;
  const cached = siteLayoutCache.get(cKey);
  if (cached) return cached;

  const cx = site.centerTx;
  const cy = site.centerTy;
  const seed = (site.seed ^ Math.imul(worldSeed | 0, 2654435761)) >>> 0;

  const b: StructBuilder = {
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

  if (site.kind === 'temple') {
    buildTempleSite(b, site.variant ?? 'sun_temple');
  } else if (site.kind === 'ruin') {
    buildRuinSite(b, site.variant ?? 'ruined_keep');
  } else if (site.kind === 'outpost') {
    parkedWheelbarrow = buildOutpostSite(b, site.variant ?? 'windmill_farm');
  } else if (site.kind === 'shrine') {
    buildShrineSite(b, site.variant ?? 'traveler_shrine');
  }

  const layout: VillageLayout = {
    siteId: site.id,
    name: getWorldSiteName(site),
    size: 'small',
    centerTx: cx,
    centerTy: cy,
    floors: Array.from(b.floorMap.values()),
    structures: Array.from(b.structMap.values()),
    farms: Array.from(b.farmMap.values()),
    roofs: b.roofs,
    parkedWheelbarrow,
  };

  if (siteLayoutCache.size >= SITE_LAYOUT_CACHE_LIMIT) {
    siteLayoutCache.clear();
  }
  siteLayoutCache.set(cKey, layout);
  return layout;
}

export interface MicroPoiLayout {
  id: string;
  title: string;
  floors: Array<{ tx: number; ty: number; kind: FloorKind }>;
  structures: Array<{
    tx: number;
    ty: number;
    kind: StructureKind;
    rotation?: number;
    isOpen?: boolean;
    chestSlots?: Array<InventorySlot | null>;
  }>;
  tufts: GrassTuft[];
  stones: StoneEntity[];
  trees: TreeEntity[];
}

export function getMicroPoiTitle(poi: MicroPoiSite): string {
  switch (poi.kind) {
    case 'fairy_ring':
      return 'Claro de Setas';
    case 'traveler_camp':
      return 'Campamento de Viajero';
    case 'quarry_outcrop':
      return 'Filón Rocoso';
    case 'apiary_grove':
      return 'Arboleda y Colmenar';
    case 'roadside_waystone':
      return 'Hito Antiguo';
    case 'abandoned_ruin':
      return 'Vestigio Cubierto';
    case 'lakeside_pier':
      return 'Rincón del Pescador';
  }
}

export function generateMicroPoiLayout(worldSeed: number, poi: MicroPoiSite): MicroPoiLayout {
  const seed = (poi.seed ^ Math.imul(worldSeed | 0, 2246822519)) >>> 0;
  const cx = poi.centerTx;
  const cy = poi.centerTy;

  const b: StructBuilder = {
    cx,
    cy,
    seed,
    biome: poi.biome,
    siteId: poi.id,
    floorMap: new Map(),
    structMap: new Map(),
    occupiedOwner: new Map(),
    farmMap: new Map(),
    roofs: [],
  };
  const tufts: GrassTuft[] = [];
  const stones: StoneEntity[] = [];
  const trees: TreeEntity[] = [];

  const pushTuft = (tx: number, ty: number, kind: GrassTuft['kind']) => {
    const hp = kind === 'berry_bush' || kind === 'bramble' ? 18 : 10;
    tufts.push({
      id: `${poi.id}:t:${tx},${ty}`,
      tx,
      ty,
      x: tx * TILE_SIZE + TILE_SIZE / 2,
      y: ty * TILE_SIZE + TILE_SIZE / 2,
      kind,
      hp,
      maxHp: hp,
      isCut: false,
      regrowTimer: 0,
      bendX: 0,
      bendY: 0,
      bendVx: 0,
      bendVy: 0,
      phaseOffset: seededHash2D(tx, ty, seed + 17) * Math.PI * 2,
    });
  };

  if (poi.kind === 'fairy_ring') {
    const isTwilight = poi.biome === 'twilight_garden' || poi.biome === 'misty_fen';
    const isFrost = poi.biome === 'frost_pine';
    const centerKind: StructureKind = isTwilight ? 'monolith' : 'lantern';
    if (isTwilight || isFrost) {
      fillFloorRect(b, cx - 1, cy - 1, cx + 1, cy + 1, isFrost ? 'stone_floor' : 'mossy_floor');
    }
    setStruct(b, cx, cy, centerKind);
    const ringOffsets: Array<[number, number]> = [
      [-3, -1],
      [-2, -3],
      [0, -3],
      [2, -3],
      [3, -1],
      [3, 1],
      [2, 3],
      [0, 3],
      [-2, 3],
      [-3, 1],
    ];
    for (let i = 0; i < ringOffsets.length; i++) {
      const [ox, oy] = ringOffsets[i];
      const ringPlant: GrassTuft['kind'] = isFrost
        ? i % 2 === 0
          ? 'blue_mushroom'
          : 'frost_bloom'
        : isTwilight && i % 3 === 0
          ? 'glow_mushroom'
          : poi.biome === 'autumn_maple' && i % 2 === 1
            ? 'autumn_fern'
            : i % 2 === 0
              ? 'mushroom'
              : 'daisy';
      pushTuft(cx + ox, cy + oy, ringPlant);
    }
  } else if (poi.kind === 'traveler_camp') {
    const campFloor: FloorKind =
      poi.biome === 'golden_terrace' || poi.biome === 'red_canyon' || poi.biome === 'frost_pine'
        ? 'stone_floor'
        : 'wood_floor';
    fillFloorRect(b, cx - 2, cy - 2, cx + 2, cy + 2, campFloor);
    setStruct(b, cx, cy, 'campfire');
    setStructIfEmpty(b, cx - 2, cy, 'wood_bench', { rotation: 1 });
    setStructIfEmpty(b, cx + 1, cy - 2, 'chest', {
      chestSlots: makeRelicLoot(seed, [
        ['bread', 2],
        ['berry', 4],
        ['torch', 3],
        ['wood', 5],
      ]),
    });
    setStructIfEmpty(b, cx + 2, cy + 1, 'lantern');
    pushTuft(cx - 3, cy + 2, poi.biome === 'red_canyon' ? 'cactus' : 'berry_bush');
    pushTuft(
      cx + 3,
      cy - 1,
      poi.biome === 'frost_pine'
        ? 'frost_bloom'
        : poi.biome === 'misty_fen'
          ? 'bog_reed'
          : poi.biome === 'autumn_maple'
            ? 'autumn_fern'
            : 'dandelion',
    );
  } else if (poi.kind === 'quarry_outcrop') {
    fillFloorRect(b, cx - 2, cy - 1, cx + 2, cy + 1, 'stone_floor');
    setStructIfEmpty(b, cx - 2, cy - 1, 'lantern');
    setStructIfEmpty(b, cx + 2, cy - 1, 'signpost');
    setStructIfEmpty(b, cx - 1, cy + 1, 'chest', {
      chestSlots: makeRelicLoot(seed, [
        ['stone', 8],
        ['coal', 4],
        [poi.biome === 'frost_pine' ? 'iron_ore' : 'copper_ore', 3],
        ['torch', 2],
      ]),
    });
    const veinOre: StoneEntity['oreKind'] = poi.biome === 'frost_pine' ? 'iron' : 'copper';
    const veinCoords: Array<[number, number, StoneEntity['oreKind']]> = [
      [-3, -2, 'stone'],
      [0, -3, veinOre],
      [3, -2, 'coal'],
      [-3, 2, 'coal'],
      [3, 2, 'stone'],
    ];
    for (const [ox, oy, ore] of veinCoords) {
      const sx = cx + ox;
      const sy = cy + oy;
      const size = ore === veinOre ? 'medium' : 'small';
      const hp = getStoneMaxHp(ore, size);
      stones.push({
        id: `${poi.id}:st:${sx},${sy}`,
        tx: sx,
        ty: sy,
        x: sx * TILE_SIZE + TILE_SIZE / 2,
        y: sy * TILE_SIZE + TILE_SIZE / 2,
        oreKind: ore,
        hp,
        maxHp: hp,
        depleted: false,
        regrowTimer: 0,
        hitFlash: 0,
        size,
      });
    }
  } else if (poi.kind === 'apiary_grove') {
    fillFloorRect(b, cx - 1, cy + 1, cx + 1, cy + 2, 'wood_floor');
    setStructIfEmpty(b, cx - 2, cy + 2, 'hay_bale');
    setStructIfEmpty(b, cx + 2, cy + 2, 'flower_pot');
    setStructIfEmpty(b, cx, cy + 2, 'wood_bench');
    const treeKind: TreeEntity['species'] =
      poi.biome === 'twilight_garden'
        ? 'blossom'
        : poi.biome === 'golden_terrace'
          ? 'cypress'
          : poi.biome === 'autumn_maple'
            ? 'maple'
            : poi.biome === 'frost_pine'
              ? 'frost_pine'
              : poi.biome === 'misty_fen'
                ? 'willow'
                : poi.biome === 'red_canyon'
                  ? 'palm'
                  : 'apple';
    for (const [ox, oy, hasHive] of [
      [-2, -2, true],
      [2, -2, false],
    ] as Array<[number, number, boolean]>) {
      const tx = cx + ox;
      const ty = cy + oy;
      const species = hasHive ? 'oak' : treeKind;
      const treeHp = getTreeMaxHpForSpecies(species);
      trees.push({
        id: `${poi.id}:tr:${tx},${ty}`,
        tx,
        ty,
        x: tx * TILE_SIZE + TILE_SIZE / 2,
        y: ty * TILE_SIZE + TILE_SIZE / 2,
        species,
        hp: treeHp,
        maxHp: treeHp,
        chopped: false,
        regrowTimer: 0,
        shakeTimer: 0,
        hitFlash: 0,
        hasBeehive: hasHive,
      });
    }
    pushTuft(cx - 3, cy, poi.biome === 'autumn_maple' ? 'autumn_fern' : 'dandelion');
    pushTuft(cx + 3, cy, poi.biome === 'frost_pine' ? 'frost_bloom' : 'daisy');
    pushTuft(cx, cy - 3, poi.biome === 'misty_fen' ? 'bog_reed' : 'clover');
  } else if (poi.kind === 'roadside_waystone') {
    const floorKind: FloorKind =
      poi.biome === 'mossy_ruins' || poi.biome === 'misty_fen' ? 'mossy_floor' : 'temple_floor';
    fillFloorRect(b, cx - 1, cy - 1, cx + 1, cy + 1, floorKind);
    setStruct(
      b,
      cx,
      cy,
      poi.biome === 'twilight_garden' || poi.biome === 'frost_pine' ? 'monolith' : 'stone_statue',
    );
    setStructIfEmpty(b, cx - 2, cy - 2, 'stone_pillar');
    setStructIfEmpty(b, cx + 2, cy - 2, 'stone_pillar');
    setStructIfEmpty(b, cx - 2, cy + 2, 'lantern');
    setStructIfEmpty(b, cx + 2, cy + 2, 'signpost');
    pushTuft(cx - 3, cy, poi.biome === 'red_canyon' ? 'cactus' : 'clover');
    pushTuft(cx + 3, cy, poi.biome === 'frost_pine' ? 'frost_bloom' : 'daisy');
  } else if (poi.kind === 'abandoned_ruin') {
    fillFloorRect(
      b,
      cx - 2,
      cy - 2,
      cx + 2,
      cy + 2,
      poi.biome === 'red_canyon' || poi.biome === 'frost_pine' ? 'stone_floor' : 'mossy_floor',
    );
    setStructIfEmpty(b, cx - 2, cy - 2, 'mossy_wall');
    setStructIfEmpty(b, cx - 1, cy - 2, 'mossy_wall');
    setStructIfEmpty(b, cx + 1, cy - 2, 'stone_pillar');
    setStructIfEmpty(b, cx - 2, cy - 1, 'mossy_wall');
    setStructIfEmpty(b, cx - 2, cy + 1, 'mossy_wall');
    setStructIfEmpty(b, cx + 2, cy + 2, 'stone_pillar');
    setStructIfEmpty(b, cx, cy, 'chest', {
      chestSlots: makeRelicLoot(seed, [
        ['copper_ingot', 2],
        ['iron_ore', 2],
        ['carrot_seeds', 3],
        ['bread', 2],
      ]),
    });
    setStructIfEmpty(b, cx + 2, cy - 1, 'lantern');
    pushTuft(cx - 3, cy - 2, poi.biome === 'frost_pine' ? 'blue_mushroom' : 'mushroom');
    pushTuft(cx + 3, cy + 1, poi.biome === 'misty_fen' ? 'bog_reed' : 'bramble');
  } else {
    // lakeside_pier
    fillFloorRect(b, cx - 2, cy - 1, cx + 2, cy + 2, 'wood_floor');
    setStructIfEmpty(b, cx - 2, cy - 1, 'lantern');
    setStructIfEmpty(b, cx + 2, cy - 1, 'wood_bench', { rotation: 1 });
    setStructIfEmpty(b, cx - 1, cy + 1, 'chest', {
      chestSlots: makeRelicLoot(seed, [
        ['raw_fish', 3],
        ['fiber', 5],
        ['wood', 4],
        ['bread', 1],
      ]),
    });
    pushTuft(cx - 3, cy + 2, poi.biome === 'misty_fen' ? 'bog_reed' : 'clover');
    pushTuft(cx + 3, cy + 2, poi.biome === 'red_canyon' ? 'cactus' : 'berry_bush');
  }

  return {
    id: poi.id,
    title: getMicroPoiTitle(poi),
    floors: Array.from(b.floorMap.values()),
    structures: Array.from(b.structMap.values()),
    tufts,
    stones,
    trees,
  };
}

