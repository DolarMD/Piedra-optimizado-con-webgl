import { CHEST_SIZE, getStructureFootprint } from './items';
import type {
  BiomeId,
  CropKind,
  FloorKind,
  InventorySlot,
  ItemId,
  StructureKind,
  VillageRoof,
} from './types';
import { seededHash2D, tileKey } from './world';

export interface SiteGridBuilder {
  cx: number;
  cy: number;
  seed: number;
  biome: BiomeId;
  siteId: string;
  floorMap: Map<string, { tx: number; ty: number; kind: FloorKind }>;
  structMap: Map<
    string,
    {
      tx: number;
      ty: number;
      kind: StructureKind;
      rotation?: number;
      isOpen?: boolean;
      chestSlots?: Array<InventorySlot | null>;
    }
  >;
  occupiedOwner: Map<string, string>;
  farmMap: Map<string, { tx: number; ty: number; cropKind: CropKind; stage: number }>;
  roofs: VillageRoof[];
}

export interface SiteLootRollOpts {
  stepX: number;
  stepY: number;
  seedOffset: number;
  minRoll: number;
}

export function makeSiteLootSlots(
  seed: number,
  pool: Array<[ItemId, number]>,
  opts: SiteLootRollOpts,
): Array<InventorySlot | null> {
  const slots: Array<InventorySlot | null> = Array.from({ length: CHEST_SIZE }, () => null);
  let cursor = 0;
  for (let i = 0; i < pool.length && cursor < slots.length; i++) {
    const [itemId, maxCount] = pool[i];
    const roll = seededHash2D(
      i * opts.stepX + (opts.stepX === 17 ? 3 : 5),
      cursor * opts.stepY + (opts.stepY === 13 ? 7 : 3),
      seed + opts.seedOffset,
    );
    if (i === 0 || roll > opts.minRoll) {
      const qty = Math.max(1, Math.min(maxCount, Math.ceil(roll * maxCount)));
      slots[cursor++] = { itemId, count: qty };
    }
  }
  return slots;
}

export function setSiteFloor(b: SiteGridBuilder, tx: number, ty: number, kind: FloorKind): void {
  b.floorMap.set(tileKey(tx, ty), { tx, ty, kind });
}

export function fillSiteFloorRect(
  b: SiteGridBuilder,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  kind: FloorKind,
): void {
  for (let ty = y1; ty <= y2; ty++) {
    for (let tx = x1; tx <= x2; tx++) {
      setSiteFloor(b, tx, ty, kind);
    }
  }
}

export function mapSiteBox(
  b: SiteGridBuilder,
  ox1: number,
  oy1: number,
  ox2: number,
  oy2: number,
): [number, number, number, number] {
  return [b.cx + ox1 * 2, b.cy + oy1 * 2, b.cx + ox2 * 2 + 1, b.cy + oy2 * 2 + 1];
}

export function clearSiteStruct(b: SiteGridBuilder, tx: number, ty: number): void {
  const k = tileKey(tx, ty);
  const ownerKey = b.occupiedOwner.get(k);
  if (!ownerKey) {
    b.structMap.delete(k);
    return;
  }
  const existing = b.structMap.get(ownerKey);
  if (existing) {
    const fp = getStructureFootprint(existing.kind, existing.rotation ?? 0);
    for (let dy = 0; dy < fp.h; dy++) {
      for (let dx = 0; dx < fp.w; dx++) {
        b.occupiedOwner.delete(tileKey(existing.tx + dx, existing.ty + dy));
      }
    }
    b.structMap.delete(ownerKey);
  }
  b.occupiedOwner.delete(k);
}

export function canFitSiteStruct(
  b: SiteGridBuilder,
  tx: number,
  ty: number,
  kind: StructureKind,
  rotation = 0,
): boolean {
  const fp = getStructureFootprint(kind, rotation);
  for (let dy = 0; dy < fp.h; dy++) {
    for (let dx = 0; dx < fp.w; dx++) {
      const k = tileKey(tx + dx, ty + dy);
      if (b.occupiedOwner.has(k) || b.farmMap.has(k)) return false;
    }
  }
  return true;
}

export function setSiteStruct(
  b: SiteGridBuilder,
  tx: number,
  ty: number,
  kind: StructureKind,
  opts?: { rotation?: number; isOpen?: boolean; chestSlots?: Array<InventorySlot | null> },
): void {
  const rot = opts?.rotation ?? 0;
  const fp = getStructureFootprint(kind, rot);
  for (let dy = 0; dy < fp.h; dy++) {
    for (let dx = 0; dx < fp.w; dx++) {
      clearSiteStruct(b, tx + dx, ty + dy);
    }
  }
  const anchorKey = tileKey(tx, ty);
  b.structMap.set(anchorKey, {
    tx,
    ty,
    kind,
    rotation: opts?.rotation,
    isOpen: opts?.isOpen,
    chestSlots: opts?.chestSlots,
  });
  for (let dy = 0; dy < fp.h; dy++) {
    for (let dx = 0; dx < fp.w; dx++) {
      b.occupiedOwner.set(tileKey(tx + dx, ty + dy), anchorKey);
    }
  }
}

export function setSiteStructIfEmpty(
  b: SiteGridBuilder,
  tx: number,
  ty: number,
  kind: StructureKind,
  opts?: { rotation?: number; isOpen?: boolean; chestSlots?: Array<InventorySlot | null> },
): boolean {
  if (!canFitSiteStruct(b, tx, ty, kind, opts?.rotation ?? 0)) return false;
  setSiteStruct(b, tx, ty, kind, opts);
  return true;
}
