import test from 'node:test';
import assert from 'node:assert/strict';
import {
  TileCoordSet,
  TileGridMap,
  forEachTileMapInRange,
  forEachTileMapInRangeBreakable,
  formatPackedTileKey,
  packChunkKey,
  packTileKey,
  tileMapDelete,
  tileMapGet,
  tileMapHas,
  tileMapSet,
  tileSetAdd,
  tileSetDelete,
  tileSetHas,
  unpackTileKeyTx,
  unpackTileKeyTy,
} from './spatialMap';
import {
  DEFAULT_WORLD_GEN_CONFIG,
  DEFAULT_WORLD_SEED,
  clearWorldCaches,
  getBiomeAt,
  getStructureAtTileFromMap,
  getTileInfo,
} from './world';
import type { PlacedStructure } from './types';

test('packTileKey and unpackTileKey round-trip across signs and large coordinates', () => {
  const coords: Array<[number, number]> = [
    [0, 0],
    [1, -1],
    [-1, 1],
    [-17, -42],
    [15, 16],
    [-1024, 2048],
    [500000, -500000],
    [-33554431, 33554431],
  ];

  const seen = new Set<number>();
  for (const [tx, ty] of coords) {
    const packed = packTileKey(tx, ty);
    assert.ok(Number.isSafeInteger(packed));
    assert.equal(unpackTileKeyTx(packed), tx);
    assert.equal(unpackTileKeyTy(packed), ty);
    assert.equal(formatPackedTileKey(packed), `${tx},${ty}`);
    assert.equal(seen.has(packed), false);
    seen.add(packed);
  }
});

test('packChunkKey distinguishes adjacent chunk coordinates around negative boundaries', () => {
  const chunks: Array<[number, number]> = [
    [-2, -2],
    [-2, -1],
    [-1, -2],
    [-1, -1],
    [-1, 0],
    [0, -1],
    [0, 0],
    [1, 0],
    [0, 1],
  ];
  const packed = chunks.map(([cx, cy]) => packChunkKey(cx, cy));
  assert.equal(new Set(packed).size, chunks.length);
});

test('TileGridMap preserves Map semantics with numeric fast paths and fallback keys', () => {
  const map = new TileGridMap<string>([
    ['0,0', 'origin'],
    ['-3,12', 'neg-pos'],
    ['-0,5', 'neg-zero-fallback'],
    ['custom:key', 'custom-fallback'],
  ]);

  assert.equal(map.size, 4);
  assert.equal(map.get('0,0'), 'origin');
  assert.equal(map.getAt(0, 0), 'origin');
  assert.equal(map.hasAt(-3, 12), true);
  assert.equal(map.getAt(-3, 12), 'neg-pos');
  assert.equal(map.get('-0,5'), 'neg-zero-fallback');
  assert.equal(map.hasAt(0, 5), false);
  assert.equal(map.get('custom:key'), 'custom-fallback');

  map.setAt(15, 16, 'corner');
  assert.equal(map.get('15,16'), 'corner');
  assert.equal(map.size, 5);

  const keys = Array.from(map.keys());
  assert.equal(keys.length, 5);
  assert.ok(keys.includes('15,16'));
  assert.ok(keys.includes('-0,5'));
  assert.ok(keys.includes('custom:key'));

  const entries = Array.from(map.entries());
  assert.equal(entries.length, 5);
  assert.deepEqual(
    entries.find(([k]) => k === '-3,12'),
    ['-3,12', 'neg-pos'],
  );

  const visited: string[] = [];
  map.forEach((v, k) => {
    visited.push(`${k}=${v}`);
  });
  assert.equal(visited.length, 5);
  assert.ok(visited.includes('0,0=origin'));

  assert.equal(map.delete('-3,12'), true);
  assert.equal(map.deleteAt(15, 16), true);
  assert.equal(map.delete('custom:key'), true);
  assert.equal(map.has('-3,12'), false);
  assert.equal(map.size, 2);

  map.clear();
  assert.equal(map.size, 0);
  assert.equal(Array.from(map.values()).length, 0);
});

test('TileGridMap range queries visit entries across chunk boundaries and support early break', () => {
  const map = new TileGridMap<{ id: string }>();
  const sampleCoords: Array<[number, number]> = [
    [-17, -17],
    [-1, -1],
    [0, 0],
    [15, 15],
    [16, 16],
    [40, 40],
  ];
  for (const [tx, ty] of sampleCoords) {
    tileMapSet(map, tx, ty, { id: `${tx},${ty}` });
  }
  map.set('weird_key', { id: 'weird' });

  const inRange: string[] = [];
  forEachTileMapInRange(map, -2, -2, 16, 16, (val) => {
    inRange.push(val.id);
  });

  // Should include chunks covering [-2..16] and fallback, while excluding [-17,-17] and [40,40] chunks
  assert.ok(inRange.includes('-1,-1'));
  assert.ok(inRange.includes('0,0'));
  assert.ok(inRange.includes('15,15'));
  assert.ok(inRange.includes('16,16'));
  assert.ok(inRange.includes('weird'));
  assert.equal(inRange.includes('-17,-17'), false);
  assert.equal(inRange.includes('40,40'), false);

  let visits = 0;
  forEachTileMapInRangeBreakable(map, -20, -20, 50, 50, () => {
    visits += 1;
    if (visits === 2) return true;
  });
  assert.equal(visits, 2);

  assert.equal(tileMapHas(map, 15, 15), true);
  assert.equal(tileMapGet(map, 15, 15)?.id, '15,15');
  assert.equal(tileMapDelete(map, 15, 15), true);
  assert.equal(tileMapHas(map, 15, 15), false);
});

test('TileCoordSet preserves Set semantics with packed coordinate iteration and deletion', () => {
  const set = new TileCoordSet(['0,0', '-12,34', '-0,1', 'tag']);
  assert.equal(set.size, 4);
  assert.equal(tileSetHas(set, 0, 0), true);
  assert.equal(tileSetHas(set, -12, 34), true);
  assert.equal(set.has('-0,1'), true);
  assert.equal(set.hasAt(0, 1), false);

  tileSetAdd(set, 18, -9);
  assert.equal(set.has('18,-9'), true);
  assert.equal(set.size, 5);

  const packedList = Array.from(set.packedValues());
  assert.equal(packedList.length, 3);
  const toDelete = packedList.find(
    (p) => unpackTileKeyTx(p) === -12 && unpackTileKeyTy(p) === 34,
  );
  assert.ok(toDelete !== undefined);
  assert.equal(set.deletePacked(toDelete), true);
  assert.equal(set.has('-12,34'), false);

  assert.equal(tileSetDelete(set, 18, -9), true);
  assert.equal(set.has('18,-9'), false);
  assert.equal(set.size, 3);

  const strValues = Array.from(set.values());
  assert.deepEqual(strValues.sort(), ['-0,1', '0,0', 'tag']);

  set.clear();
  assert.equal(set.size, 0);
});

test('getStructureAtTileFromMap resolves 1x1 and multi-tile footprints and invalidates on deletion/update', () => {
  const structures = new TileGridMap<PlacedStructure>();
  assert.equal(structures.mutationVersion, 0);

  const house: PlacedStructure = {
    id: 'house-1',
    kind: 'workbench',
    tx: 10,
    ty: 20,
    x: 84,
    y: 164,
    hp: 100,
    maxHp: 100,
    hitFlash: 0,
    blocksMovement: true,
    lightRadius: 0,
    widthTiles: 3,
    heightTiles: 3,
  };
  tileMapSet(structures, house.tx, house.ty, house);
  assert.equal(structures.mutationVersion, 1);

  assert.equal(getStructureAtTileFromMap(structures, 10, 20), house);
  assert.equal(getStructureAtTileFromMap(structures, 12, 22), house);
  assert.equal(getStructureAtTileFromMap(structures, 13, 22), null);
  assert.equal(getStructureAtTileFromMap(structures, 9, 20), null);

  // Deleting an existing structure must invalidate the multi-tile footprint cache
  assert.equal(tileMapDelete(structures, house.tx, house.ty), true);
  assert.equal(structures.mutationVersion, 2);
  assert.equal(getStructureAtTileFromMap(structures, 12, 22), null);

  // Deleting a missing key must not bump mutationVersion
  assert.equal(tileMapDelete(structures, house.tx, house.ty), false);
  assert.equal(structures.mutationVersion, 2);

  // Replacing with a 2x2 structure must reflect the narrower footprint immediately
  const smallHouse: PlacedStructure = {
    ...house,
    id: 'house-2',
    widthTiles: 2,
    heightTiles: 2,
  };
  structures.set('10,20', smallHouse);
  assert.equal(structures.mutationVersion, 3);
  assert.equal(getStructureAtTileFromMap(structures, 11, 21), smallHouse);
  assert.equal(getStructureAtTileFromMap(structures, 12, 22), null);

  structures.clear();
  assert.equal(structures.mutationVersion, 4);
  assert.equal(getStructureAtTileFromMap(structures, 11, 21), null);
});

test('getTileInfo stays deterministic across TILE_CACHE_LIMIT eviction and clearWorldCaches', () => {
  clearWorldCaches();
  const sampleA = getTileInfo(5, -8, DEFAULT_WORLD_SEED, DEFAULT_WORLD_GEN_CONFIG);
  const sampleB = getTileInfo(-24, 19, DEFAULT_WORLD_SEED, DEFAULT_WORLD_GEN_CONFIG);

  // Exceed TILE_CACHE_LIMIT (24576) to trigger O(1) single-oldest eviction path
  for (let i = 0; i < 25000; i++) {
    const tx = (i % 200) - 100;
    const ty = Math.floor(i / 200) + 100;
    getTileInfo(tx, ty, DEFAULT_WORLD_SEED, DEFAULT_WORLD_GEN_CONFIG);
  }

  const afterEvictA = getTileInfo(5, -8, DEFAULT_WORLD_SEED, DEFAULT_WORLD_GEN_CONFIG);
  const afterEvictB = getTileInfo(-24, 19, DEFAULT_WORLD_SEED, DEFAULT_WORLD_GEN_CONFIG);
  assert.deepEqual(afterEvictA, sampleA);
  assert.deepEqual(afterEvictB, sampleB);

  clearWorldCaches();
  const afterClearA = getTileInfo(5, -8, DEFAULT_WORLD_SEED, DEFAULT_WORLD_GEN_CONFIG);
  assert.deepEqual(afterClearA, sampleA);
});

test('getBiomeAt stays deterministic across BIOME_CACHE_LIMIT eviction and clearWorldCaches', () => {
  clearWorldCaches();
  const sampleFarA = getBiomeAt(180, -140, DEFAULT_WORLD_SEED);
  const sampleFarB = getBiomeAt(-220, 210, DEFAULT_WORLD_SEED);

  for (let i = 0; i < 25000; i++) {
    const tx = (i % 200) + 100;
    const ty = Math.floor(i / 200) + 100;
    getBiomeAt(tx, ty, DEFAULT_WORLD_SEED);
  }

  assert.equal(getBiomeAt(180, -140, DEFAULT_WORLD_SEED), sampleFarA);
  assert.equal(getBiomeAt(-220, 210, DEFAULT_WORLD_SEED), sampleFarB);
  assert.equal(getBiomeAt(0, 0, DEFAULT_WORLD_SEED), 'dawn_meadow');

  clearWorldCaches();
  assert.equal(getBiomeAt(180, -140, DEFAULT_WORLD_SEED), sampleFarA);
});

test('far-from-spawn getTileInfo and getBiomeAt maintain O(1) throughput past 50k cache misses', () => {
  clearWorldCaches();
  const coldStart = performance.now();
  for (let i = 0; i < 12000; i++) {
    const tx = 500 + (i % 150);
    const ty = 500 + Math.floor(i / 150);
    getTileInfo(tx, ty, DEFAULT_WORLD_SEED, DEFAULT_WORLD_GEN_CONFIG);
    getBiomeAt(tx, ty, DEFAULT_WORLD_SEED);
  }
  const coldMs = performance.now() - coldStart;

  // Fill beyond 24576 cache limit and keep churning far away
  for (let i = 12000; i < 42000; i++) {
    const tx = 500 + (i % 150);
    const ty = 500 + Math.floor(i / 150);
    getTileInfo(tx, ty, DEFAULT_WORLD_SEED, DEFAULT_WORLD_GEN_CONFIG);
    getBiomeAt(tx, ty, DEFAULT_WORLD_SEED);
  }

  const hotChurnStart = performance.now();
  for (let i = 42000; i < 54000; i++) {
    const tx = 500 + (i % 150);
    const ty = 500 + Math.floor(i / 150);
    getTileInfo(tx, ty, DEFAULT_WORLD_SEED, DEFAULT_WORLD_GEN_CONFIG);
    getBiomeAt(tx, ty, DEFAULT_WORLD_SEED);
  }
  const hotChurnMs = performance.now() - hotChurnStart;

  // Without V8 Map tombstone O(N) scans, post-eviction batch should stay comparable to initial cold batch
  assert.ok(
    hotChurnMs <= Math.max(coldMs * 2.5, 250),
    `Expected post-eviction throughput without O(N) degradation (cold=${coldMs.toFixed(1)}ms, churn=${hotChurnMs.toFixed(1)}ms)`,
  );
});

