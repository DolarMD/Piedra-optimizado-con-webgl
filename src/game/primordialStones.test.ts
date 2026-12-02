import test from 'node:test';
import assert from 'node:assert/strict';
import { countItemInInventory } from './items';
import {
  PRIMORDIAL_STONE_COUNT,
  PRIMORDIAL_STONE_LORE,
  PRIMORDIAL_STONE_MAX_HP,
  getPrimordialStoneSites,
} from './primordialStones';
import {
  createSimulation,
  ensureVisibleTiles,
  getHudSnapshot,
  getInteractTargetPreview,
  getStructureAtSimTile,
  performInteract,
  serializeSurvivalData,
  stepSimulation,
} from './simulation';
import type { BiomeId, InputState } from './types';
import {
  CLEARING_RADIUS_TILES,
  DEFAULT_WORLD_GEN_CONFIG,
  TILE_SIZE,
  getTileInfo,
  tileKey,
} from './world';

const IDLE_INPUT: InputState = {
  moveX: 0,
  moveY: 0,
  actionHeld: false,
  actionJustPressed: false,
};

const ALL_BIOMES: BiomeId[] = [
  'dawn_meadow',
  'mossy_ruins',
  'twilight_garden',
  'golden_terrace',
  'autumn_maple',
  'frost_pine',
  'misty_fen',
  'red_canyon',
];

function placePlayerBelowSite(sim: ReturnType<typeof createSimulation>, tx: number, ty: number, w: number, h: number) {
  sim.player.x = (tx + w / 2) * TILE_SIZE;
  sim.player.y = (ty + h) * TILE_SIZE + 8;
  sim.player.vx = 0;
  sim.player.vy = 0;
  sim.player.facingAngle = -Math.PI / 2;
  ensureVisibleTiles(sim, true);
}

function swingPickUntilHit(sim: ReturnType<typeof createSimulation>, tx: number, ty: number) {
  sim.player.swingPhase = 'idle';
  sim.player.swingTimer = 0;
  stepSimulation(
    sim,
    1 / 60,
    {
      moveX: 0,
      moveY: 0,
      actionHeld: false,
      actionJustPressed: true,
      placeTile: { tx, ty },
      aimAngle: -Math.PI / 2,
    },
    false,
  );
  for (let i = 0; i < 32; i++) {
    stepSimulation(sim, 1 / 60, IDLE_INPUT, false);
  }
}

test('16 primordial stones place deterministically far from starter camp across all 8 biomes on dry land', () => {
  assert.equal(PRIMORDIAL_STONE_LORE.length, PRIMORDIAL_STONE_COUNT);

  for (const seed of [133742, 424242, 777123, 919191]) {
    const sites = getPrimordialStoneSites(seed, DEFAULT_WORLD_GEN_CONFIG);
    assert.equal(sites.length, PRIMORDIAL_STONE_COUNT, `Expected 16 sites for seed ${seed}`);

    const perBiome = new Map<BiomeId, number>();
    for (let i = 0; i < sites.length; i++) {
      const s = sites[i];
      assert.equal(s.index, i);
      assert.equal(s.w, 7);
      assert.equal(s.h, 5);
      perBiome.set(s.biome, (perBiome.get(s.biome) ?? 0) + 1);

      const cx = s.tx + s.w / 2;
      const cy = s.ty + s.h / 2;
      assert.ok(
        Math.hypot(cx, cy) >= 100,
        `Stone ${i} should be far from starter camp (dist=${Math.hypot(cx, cy).toFixed(1)}, seed=${seed})`,
      );
      assert.ok(
        Math.hypot(cx, cy) > CLEARING_RADIUS_TILES + 80,
        `Stone ${i} should not spawn near camp clearing`,
      );

      for (let dy = 0; dy < s.h; dy++) {
        for (let dx = 0; dx < s.w; dx++) {
          const info = getTileInfo(s.tx + dx, s.ty + dy, seed, DEFAULT_WORLD_GEN_CONFIG);
          assert.notEqual(info.terrain, 'water', `Stone ${i} footprint (${s.tx + dx},${s.ty + dy}) hit water`);
        }
      }

      for (let j = i + 1; j < sites.length; j++) {
        const o = sites[j];
        const sep = Math.hypot(s.tx - o.tx, s.ty - o.ty);
        assert.ok(sep >= 24, `Stones ${i} and ${j} too close (${sep})`);
      }
    }

    for (const biome of ALL_BIOMES) {
      assert.equal(perBiome.get(biome), 2, `Expected 2 stones in biome ${biome} for seed ${seed}`);
    }
  }
});

test('primordial stone materializes with 750 HP, supports full 7x5 footprint interaction, and opens lore tablet', () => {
  const sim = createSimulation(null, 133742);
  const site0 = getPrimordialStoneSites(133742, sim.worldGenConfig)[0];

  placePlayerBelowSite(sim, site0.tx, site0.ty, site0.w, site0.h);

  const anchor = sim.structuresByTile.get(tileKey(site0.tx, site0.ty));
  assert.ok(anchor, 'Primordial stone should materialize when player approaches');
  assert.equal(anchor.kind, 'primordial_stone');
  assert.equal(anchor.stoneIndex, 0);
  assert.equal(anchor.hp, PRIMORDIAL_STONE_MAX_HP);
  assert.equal(anchor.maxHp, PRIMORDIAL_STONE_MAX_HP);
  assert.equal(anchor.blocksMovement, true);

  for (let dy = 0; dy < site0.h; dy++) {
    for (let dx = 0; dx < site0.w; dx++) {
      const resolved = getStructureAtSimTile(sim, site0.tx + dx, site0.ty + dy);
      assert.equal(resolved?.id, anchor.id, `Footprint tile (${site0.tx + dx},${site0.ty + dy}) should resolve anchor`);
    }
  }

  const preview = getInteractTargetPreview(sim);
  assert.equal(preview?.kind, 'primordial_stone');

  const res = performInteract(sim);
  assert.equal(res, 'open_primordial_stone');
  assert.equal(sim.openPrimordialStoneIndex, 0);
  assert.ok(sim.readPrimordialStones.has(0));

  const hud = getHudSnapshot(sim);
  assert.equal(hud.openPrimordialStoneIndex, 0);
  assert.deepEqual(hud.readPrimordialStones, [0]);
  assert.equal(hud.brokenPrimordialStoneCount, 0);
});

test('pickaxe damages primordial stone, persists partial HP across save/load, and grants dormant underworld_staff only at 16/16', () => {
  const sim = createSimulation(null, 133742);
  const sites = getPrimordialStoneSites(133742, sim.worldGenConfig);
  const site0 = sites[0];
  const site1 = sites[1];

  // Give player crystal pickaxe and open hotbar slot
  sim.player.hotbar[0] = { itemId: 'crystal_pick', count: 1 };
  sim.player.hotbar[4] = null;
  sim.player.activeHotbarIndex = 0;

  // Hit stone 0 once and verify partial damage persists across save/load
  placePlayerBelowSite(sim, site0.tx, site0.ty, site0.w, site0.h);
  swingPickUntilHit(sim, site0.tx + 2, site0.ty + 2);

  const stone0AfterHit = sim.structuresByTile.get(tileKey(site0.tx, site0.ty));
  assert.ok(stone0AfterHit);
  assert.ok(stone0AfterHit.hp < PRIMORDIAL_STONE_MAX_HP, `Expected stone 0 HP < ${PRIMORDIAL_STONE_MAX_HP}`);
  const savedHpAfterHit = stone0AfterHit.hp;

  const savedData = serializeSurvivalData(sim);
  const reloaded = createSimulation(savedData, 133742);
  placePlayerBelowSite(reloaded, site0.tx, site0.ty, site0.w, site0.h);
  const restoredStone0 = reloaded.structuresByTile.get(tileKey(site0.tx, site0.ty));
  assert.equal(restoredStone0?.hp, savedHpAfterHit, 'Partial stone HP should persist across save/load');

  // Finish breaking stone 0 (1/16) -> should NOT award staff yet
  for (let i = 0; i < 40; i++) {
    if (!reloaded.structuresByTile.has(tileKey(site0.tx, site0.ty))) break;
    swingPickUntilHit(reloaded, site0.tx + 2, site0.ty + 2);
  }
  assert.equal(reloaded.structuresByTile.has(tileKey(site0.tx, site0.ty)), false);
  assert.ok(reloaded.brokenPrimordialStones.has(0));
  assert.equal(reloaded.brokenPrimordialStones.size, 1);
  assert.equal(
    countItemInInventory(reloaded.player.hotbar, reloaded.player.backpack, 'underworld_staff'),
    0,
  );
  assert.equal(reloaded.underworldStaffGranted, false);

  // Mark stones 2..15 broken so stone 1 becomes the 16th stone broken
  for (let idx = 2; idx < PRIMORDIAL_STONE_COUNT; idx++) {
    reloaded.brokenPrimordialStones.add(idx);
  }
  reloaded.player.hotbar = [{ itemId: 'crystal_pick', count: 1 }, null, null, null, null];
  reloaded.player.activeHotbarIndex = 0;

  placePlayerBelowSite(reloaded, site1.tx, site1.ty, site1.w, site1.h);
  assert.ok(reloaded.structuresByTile.has(tileKey(site1.tx, site1.ty)));
  for (let i = 0; i < 45; i++) {
    if (!reloaded.structuresByTile.has(tileKey(site1.tx, site1.ty))) break;
    swingPickUntilHit(reloaded, site1.tx + 2, site1.ty + 2);
  }

  assert.equal(reloaded.brokenPrimordialStones.size, PRIMORDIAL_STONE_COUNT);
  assert.equal(reloaded.underworldStaffGranted, true);
  assert.equal(
    countItemInInventory(reloaded.player.hotbar, reloaded.player.backpack, 'underworld_staff'),
    1,
    'Breaking all 16 stones must award Báculo del Inframundo',
  );

  // Reloading after 16/16 keeps stone 0 and 1 permanently gone and never duplicates the staff
  const savedAfter16 = serializeSurvivalData(reloaded);
  const after16 = createSimulation(savedAfter16, 133742);
  placePlayerBelowSite(after16, site1.tx, site1.ty, site1.w, site1.h);
  assert.equal(after16.structuresByTile.has(tileKey(site1.tx, site1.ty)), false);
  assert.equal(
    countItemInInventory(after16.player.hotbar, after16.player.backpack, 'underworld_staff'),
    1,
  );

  // Dormant constraint: using underworld_staff emits thematic callout with NO portal, zone change, boss summon, or mana drain
  after16.player.hotbar[1] = { itemId: 'underworld_staff', count: 1 };
  after16.player.activeHotbarIndex = 1;
  for (const c of after16.callouts) c.active = false;
  const manaBefore = after16.player.mana;
  const activeMonstersBefore = after16.monsters.filter((m) => m.active).length;

  stepSimulation(
    after16,
    1 / 60,
    { moveX: 0, moveY: 0, actionHeld: false, actionJustPressed: true },
    false,
  );

  assert.equal(after16.activeZone, 'surface');
  assert.equal(after16.bossSummon, null);
  assert.equal(after16.playerProjectiles.some((proj) => proj.active), false);
  assert.equal(after16.player.mana, manaBefore);
  assert.equal(after16.monsters.filter((m) => m.active).length, activeMonstersBefore);
  assert.ok(
    after16.callouts.some((c) => c.active && c.text.includes('Inframundo')),
    'Expected dormant Inframundo callout when activating underworld_staff',
  );
});
