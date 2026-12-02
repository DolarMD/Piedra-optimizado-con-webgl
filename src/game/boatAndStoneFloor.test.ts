import test from 'node:test';
import assert from 'node:assert/strict';
import { ITEM_DEFINITIONS } from './items';
import {
  createSimulation,
  enterMineSite,
  exitMineToSurface,
  getActionTargetPreview,
  getHudSnapshot,
  isValidPlacementAtTile,
  performInteract,
  serializeSurvivalData,
  stepSimulation,
  tryCraftById,
} from './simulation';
import {
  TILE_SIZE,
  getSurfaceGroundPatchKind,
  getTileInfo,
  getWorldSitesInBounds,
  isProceduralStonePatch,
  tileKey,
} from './world';
import type { InputState } from './types';

const IDLE_INPUT: InputState = {
  moveX: 0,
  moveY: 0,
  actionHeld: false,
  actionJustPressed: false,
};

function findSurfaceStonePatchTile(sim: ReturnType<typeof createSimulation>): {
  tx: number;
  ty: number;
  patch: ReturnType<typeof getSurfaceGroundPatchKind>;
} {
  for (let radius = 1; radius <= 90; radius++) {
    for (let ty = -radius; ty <= radius; ty++) {
      for (let tx = -radius; tx <= radius; tx++) {
        if (Math.abs(tx) !== radius && Math.abs(ty) !== radius) continue;
        const info = getTileInfo(tx, ty, sim.worldSeed, sim.worldGenConfig);
        if (info.terrain !== 'grass') continue;
        const patch = getSurfaceGroundPatchKind(tx, ty, sim.worldSeed, info);
        if (!isProceduralStonePatch(patch)) continue;
        const key = tileKey(tx, ty);
        const tree = sim.treesByTile.get(key);
        if (tree && !tree.chopped) continue;
        const stone = sim.stonesByTile.get(key);
        if (stone && !stone.depleted) continue;
        if (sim.structuresByTile.has(key) || sim.floorsByTile.has(key)) continue;
        return { tx, ty, patch };
      }
    }
  }
  throw new Error('No procedural stone patch tile found near spawn');
}

function findWaterWithAdjacentLand(sim: ReturnType<typeof createSimulation>): {
  waterTx: number;
  waterTy: number;
  landTx: number;
  landTy: number;
  openWaterDx: number;
  openWaterDy: number;
} {
  const dirs = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ];
  for (let radius = 2; radius <= 110; radius++) {
    for (let ty = -radius; ty <= radius; ty++) {
      for (let tx = -radius; tx <= radius; tx++) {
        if (Math.abs(tx) !== radius && Math.abs(ty) !== radius) continue;
        const info = getTileInfo(tx, ty, sim.worldSeed, sim.worldGenConfig);
        if (info.terrain !== 'water') continue;
        const key = tileKey(tx, ty);
        if (sim.structuresByTile.has(key)) continue;
        let land: { tx: number; ty: number } | null = null;
        let openWaterDir: [number, number] | null = null;
        for (const [dx, dy] of dirs) {
          const nInfo = getTileInfo(tx + dx, ty + dy, sim.worldSeed, sim.worldGenConfig);
          const nKey = tileKey(tx + dx, ty + dy);
          if (
            !land &&
            (nInfo.terrain === 'grass' || nInfo.terrain === 'path' || nInfo.terrain === 'clearing') &&
            !sim.structuresByTile.has(nKey) &&
            !(sim.stonesByTile.get(nKey) && !sim.stonesByTile.get(nKey)!.depleted) &&
            !(sim.treesByTile.get(nKey) && !sim.treesByTile.get(nKey)!.chopped)
          ) {
            land = { tx: tx + dx, ty: ty + dy };
          }
          if (!openWaterDir && nInfo.terrain === 'water') {
            const next2 = getTileInfo(tx + dx * 2, ty + dy * 2, sim.worldSeed, sim.worldGenConfig);
            if (next2.terrain === 'water') {
              openWaterDir = [dx, dy];
            }
          }
        }
        if (land && openWaterDir) {
          return {
            waterTx: tx,
            waterTy: ty,
            landTx: land.tx,
            landTy: land.ty,
            openWaterDx: openWaterDir[0],
            openWaterDy: openWaterDir[1],
          };
        }
      }
    }
  }
  throw new Error('No accessible shore water tile with adjacent open water found');
}

function advanceSimSeconds(sim: ReturnType<typeof createSimulation>, seconds: number, input: InputState): void {
  const steps = Math.ceil(seconds / 0.05);
  const dt = seconds / steps;
  for (let i = 0; i < steps; i++) {
    stepSimulation(sim, dt, i === 0 ? input : { ...input, actionJustPressed: false, dashJustPressed: false });
  }
}

test('pickaxe breaks procedural stone floor into cleared meadow, blocks shovel until cleared, and persists across save/mine', () => {
  const sim = createSimulation(null, 4242);
  const target = findSurfaceStonePatchTile(sim);
  const cx = target.tx * TILE_SIZE + TILE_SIZE / 2;
  const cy = target.ty * TILE_SIZE + TILE_SIZE / 2;

  sim.player.x = cx - TILE_SIZE * 1.5;
  sim.player.y = cy;
  sim.player.facingAngle = 0;

  // Shovel cannot dig unbroken procedural stone floor
  sim.player.hotbar[0] = { itemId: 'wood_shovel', count: 1 };
  sim.player.activeHotbarIndex = 0;
  const shovelPreview = getActionTargetPreview(sim, { tx: target.tx, ty: target.ty });
  assert.ok(!shovelPreview || shovelPreview.mode !== 'shovel_dig' || !shovelPreview.valid);

  // Pickaxe previews procedural stone floor as pick_rock and breaks it on swing
  sim.player.hotbar[0] = { itemId: 'stone_pick', count: 1 };
  const pickPreview = getActionTargetPreview(sim, { tx: target.tx, ty: target.ty });
  assert.ok(pickPreview);
  assert.equal(pickPreview.mode, 'pick_rock');
  assert.equal(pickPreview.valid, true);
  assert.equal(pickPreview.tx, target.tx);
  assert.equal(pickPreview.ty, target.ty);

  stepSimulation(sim, 0.016, {
    moveX: 0,
    moveY: 0,
    actionHeld: true,
    actionJustPressed: true,
    placeTile: { tx: target.tx, ty: target.ty },
  });
  advanceSimSeconds(sim, 0.25, IDLE_INPUT);

  const clearedGround = sim.groundByTile.get(tileKey(target.tx, target.ty));
  assert.equal(clearedGround?.kind, 'cleared_meadow');

  const expectedDrop =
    target.patch === 'sandstone_shelf'
      ? 'sandstone'
      : target.patch === 'slate_ledge'
        ? 'slate'
        : target.patch === 'basalt_crust'
          ? 'basalt'
          : 'stone';
  const spawnedStoneDrop = sim.drops.some((d) => d.active && d.itemId === expectedDrop);
  assert.equal(spawnedStoneDrop, true, `expected ${expectedDrop} drop from ${target.patch}`);

  // Once cleared to meadow, shovel can dig loose dirt and hoe can till
  sim.player.hotbar[0] = { itemId: 'wood_shovel', count: 1 };
  const shovelAfterClear = getActionTargetPreview(sim, { tx: target.tx, ty: target.ty });
  assert.ok(shovelAfterClear);
  assert.equal(shovelAfterClear.mode, 'shovel_dig');
  assert.equal(shovelAfterClear.valid, true);

  assert.equal(isValidPlacementAtTile(sim, 'hoe', target.tx, target.ty, 0).valid, true);

  // Persistence across serialization
  const saved = serializeSurvivalData(sim);
  const reloaded = createSimulation(saved);
  assert.equal(reloaded.groundByTile.get(tileKey(target.tx, target.ty))?.kind, 'cleared_meadow');

  // Persistence across mine entry and exit
  const mineSite =
    getWorldSitesInBounds(-120, -120, 120, 120, reloaded.worldSeed, reloaded.worldGenConfig, false).find(
      (s) => s.kind === 'mine',
    ) ?? null;
  if (mineSite) {
    enterMineSite(reloaded, mineSite);
    assert.equal(reloaded.activeZone, 'mine');
    exitMineToSurface(reloaded);
    assert.equal(reloaded.activeZone, 'surface');
    assert.equal(reloaded.groundByTile.get(tileKey(target.tx, target.ty))?.kind, 'cleared_meadow');
  }
});

test('wooden boat crafts, places only on water, boards, navigates water, disembarks, persists, and dismantles', () => {
  const sim = createSimulation(null, 5151);
  assert.equal(ITEM_DEFINITIONS.wood_boat.category, 'placeable');

  // Craft wood_boat from hand recipe (8 wood + 4 fiber)
  sim.player.hotbar[0] = { itemId: 'wood', count: 8 };
  sim.player.hotbar[1] = { itemId: 'fiber', count: 4 };
  assert.equal(tryCraftById(sim, 'wood_boat'), true);
  assert.equal(sim.player.hotbar[0]?.itemId, 'wood_boat');

  const spot = findWaterWithAdjacentLand(sim);
  sim.player.x = spot.landTx * TILE_SIZE + TILE_SIZE / 2;
  sim.player.y = spot.landTy * TILE_SIZE + TILE_SIZE / 2;
  sim.player.activeHotbarIndex = 0;

  // Reject boat placement on land, accept on water
  assert.equal(isValidPlacementAtTile(sim, 'wood_boat', spot.landTx, spot.landTy, 0).valid, false);
  assert.equal(isValidPlacementAtTile(sim, 'wood_boat', spot.waterTx, spot.waterTy, 0).valid, true);

  stepSimulation(sim, 0.016, {
    moveX: 0,
    moveY: 0,
    actionHeld: false,
    actionJustPressed: true,
    placeTile: { tx: spot.waterTx, ty: spot.waterTy },
  });
  assert.equal(sim.boats.length, 1);
  assert.equal(sim.player.hotbar[0], null);

  // Near parked boat shows boat interact target and boarding sets ridingBoatId
  stepSimulation(sim, 0.016, IDLE_INPUT);
  const nearHud = getHudSnapshot(sim);
  assert.equal(nearHud.interactTarget?.kind, 'boat');
  assert.equal(nearHud.interactTarget?.label, 'Subir al bote');
  assert.equal(nearHud.ridingBoat, false);

  const boardRes = performInteract(sim);
  assert.equal(boardRes, 'boarded_boat');
  assert.equal(sim.ridingBoatId, sim.boats[0].id);
  const ridingHud = getHudSnapshot(sim);
  assert.equal(ridingHud.ridingBoat, true);

  // Navigate out into open water
  const startX = sim.player.x;
  const startY = sim.player.y;
  advanceSimSeconds(sim, 0.35, {
    moveX: spot.openWaterDx,
    moveY: spot.openWaterDy,
    actionHeld: false,
    actionJustPressed: false,
  });
  assert.ok(
    Math.hypot(sim.player.x - startX, sim.player.y - startY) > TILE_SIZE,
    'boat should travel freely across open water',
  );
  assert.equal(sim.boats[0].x, sim.player.x);
  assert.equal(sim.boats[0].y, sim.player.y);

  // Save/load preserves boat & ridingBoatId
  const saved = serializeSurvivalData(sim);
  const reloaded = createSimulation(saved);
  assert.equal(reloaded.boats.length, 1);
  assert.equal(reloaded.ridingBoatId, reloaded.boats[0].id);

  // Row back to shore and disembark
  advanceSimSeconds(reloaded, 0.45, {
    moveX: -spot.openWaterDx,
    moveY: -spot.openWaterDy,
    actionHeld: false,
    actionJustPressed: false,
  });
  // Place boat adjacent to shore tile for deterministic disembark check
  reloaded.boats[0].x = spot.waterTx * TILE_SIZE + TILE_SIZE / 2;
  reloaded.boats[0].y = spot.waterTy * TILE_SIZE + TILE_SIZE / 2;
  reloaded.player.x = reloaded.boats[0].x;
  reloaded.player.y = reloaded.boats[0].y;
  stepSimulation(reloaded, 0.016, IDLE_INPUT);

  const shoreHud = getHudSnapshot(reloaded);
  assert.equal(shoreHud.interactTarget?.label, 'Bajar a tierra');
  assert.equal(performInteract(reloaded), 'disembarked_boat');
  assert.equal(reloaded.ridingBoatId, null);
  assert.equal(reloaded.boats.length, 1);

  // Pickaxe dismantles empty parked boat into wood_boat drop
  reloaded.player.hotbar[0] = { itemId: 'stone_pick', count: 1 };
  reloaded.player.activeHotbarIndex = 0;
  reloaded.player.facingAngle = Math.atan2(
    reloaded.boats[0].y - reloaded.player.y,
    reloaded.boats[0].x - reloaded.player.x,
  );
  stepSimulation(reloaded, 0.016, {
    moveX: 0,
    moveY: 0,
    actionHeld: true,
    actionJustPressed: true,
  });
  advanceSimSeconds(reloaded, 0.25, IDLE_INPUT);

  assert.equal(reloaded.boats.length, 0);
  assert.equal(reloaded.drops.some((d) => d.active && d.itemId === 'wood_boat'), true);
});
