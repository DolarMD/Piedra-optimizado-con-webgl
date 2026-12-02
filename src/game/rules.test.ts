import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ACCESSORY_SIZE,
  CRAFTING_RECIPES,
  EQUIPMENT_SIZE,
  EQUIPMENT_SLOT_ORDER,
  ITEM_DEFINITIONS,
  MAX_ITEM_STACK,
  ORE_DROP_SPECS,
  STONE_RAW_ITEM_IDS,
  STONE_ROCK_BY_ID,
  STONE_ROCK_SPECS,
  WOOD_ARROW_ITEM_IDS,
  WOOD_LOG_ITEM_IDS,
  WOOD_SPECIES_SPECS,
  addItemToInventory,
  computeAccessoryBonuses,
  computeTotalGearBonuses,
  countItemInInventory,
  countRecipeIngredientInInventory,
  createEmptyBackpack,
  createStarterHotbar,
  filterCraftingRecipes,
  floorKindToItemId,
  getAxeTierWoodBonus,
  getFurnaceFuelDuration,
  getFurnaceSmeltSpec,
  getMaterialFloorMeta,
  getMaterialStructureMaxHp,
  getMaterialStructureMeta,
  getOreRequiredTier,
  getPickTierOreBonus,
  getRockRequiredTier,
  getStoneMaxHp,
  getStructureFootprint,
  getTreeAppleDropCount,
  getTreeMaxHpForSpecies,
  getTreeWoodDropCount,
  getWoodItemForTreeSpecies,
  isBarrelStructureKind,
  isBedStructureKind,
  isContainerStructureKind,
  isFloorKind,
  isGateStructureKind,
  isPlanterStructureKind,
  isRecipeUnlocked,
  isStructureRotatable,
  isTorchStructureKind,
  isWallStructureKind,
  isWaterWellKind,
  isWoodLogItemId,
  isWorkbenchStructureKind,
  normalizeSearchText,
  resolveEquipmentVisuals,
} from './items';
import {
  ALL_CROP_KINDS,
  CROP_HARVEST_SPECS,
  consumeOneAvailableArrow,
  countTotalArrows,
  getConsumableBuffs,
  getHerbItemForTuftKind,
  getWeaponSwingDuration,
  isConsumableUsableOrNeeded,
  rollFishingCatch,
  rollGeodeLoot,
  rollGrassSeedDrop,
  rollMineCuriosityLoot,
  rollTreasureCrateLoot,
} from './batch3Systems';
import { DROP_SPRITE_SIZE, getDropSpritePattern } from './dropSprites';
import { resolvePlayerVisualParts } from './renderer';
import {
  DEFAULT_PROFILE_WORLD_SEED as DEFAULT_WORLD_SEED,
  MAX_CHARACTER_SLOTS,
  addCharacterProfile,
  addWorldProfile,
  clampWidgetLayout,
  createDefaultProfilesState,
  createDefaultSettings,
  createDefaultStarterGear,
  deleteCharacterProfile,
  getWorldSaveStorageKey,
  normalizeCharacterAppearance,
  normalizeCharacterStarterGear,
  parseGameSettings,
  parseProfilesState,
  randomizeCharacterAppearance,
  resetControlLayouts,
  resolveStarterGearVisuals,
  serializeGameSettings,
  serializeProfilesState,
  updateCharacterProfile,
} from './profiles';
import {
  MAX_MINE_FLOOR,
  generateMineCuriosityForTile,
  generateMineLayout,
  generateMineMushroomForTile,
  generateMineRockForTile,
  generateMineStoneForTile,
  getMineStratumRockKind,
  getMineTileAt,
} from './mine';
import {
  BUILD_RANGE_PX,
  DROP_LIFETIME_SECONDS,
  activateMineFloor,
  advanceFarmCropsForNewDay,
  applyCharacterProfileToSimulation,
  applyPlayerSlow,
  changeMineFloor,
  clearBuildGuide,
  collectFurnaceOutput,
  commitBuildGuide,
  computeGuideLineTiles,
  createSimulation,
  digTileWithShovel,
  discoverItem,
  dropChestSlotToWorld,
  dropFurnaceSlotToWorld,
  dropInventorySlotToWorld,
  dropPetBagSlotToWorld,
  ensureVisibleTiles,
  enterMineSite,
  equipAccessoryFromSlot,
  equipBackpackFromSlot,
  equipGearFromSlot,
  applyIncomingPlayerDamage,
  canTapInteractPoint,
  exitMineToSurface,
  feedPetFromInventory,
  FULL_DAY_SECONDS,
  getActionTargetPreview,
  getDayPhaseLabel,
  getHudSnapshot,
  getInteractTargetPreview,
  getLightBuffBonus,
  getPlacementTarget,
  getSpeedMultiplier,
  getStructureAtSimTile,
  interactAtPoint,
  interactAtTile,
  interactWithWheelbarrowAtPoint,
  isNearStation,
  isSimPointBlocked,
  isTileDiggableWithShovel,
  performInteract,
  plantSeedOnTile,
  quickMoveChestSlot,
  quickMovePetBagSlot,
  quickMoveToFurnace,
  releasePet,
  renamePet,
  resetSurvivalWorld,
  resolveShovelTarget,
  rotatePlacedStructure,
  rotatePlacementOrNearby,
  selectHotbarSlot,
  serializeSurvivalData,
  setPetMode,
  shearSheepPet,
  spawnFlashSentinel,
  stepSimulation,
  swapChestSlot,
  swapFurnaceSlot,
  swapPetBagSlot,
  swapSlots,
  tillTileWithHoe,
  toggleBuildMode,
  toggleRopeTetherNearby,
  toggleSmartCursor,
  toggleWheelbarrowAttachment,
  trashChestSlot,
  trashFurnaceSlot,
  trashInventorySlot,
  trashPetBagSlot,
  tryConsumeFoodFromSlot,
  tryCraftById,
  tryTameNearbyAnimal,
  unequipAccessorySlot,
  unequipBackpack,
  unequipGearSlot,
} from './simulation';
import {
  PET_SPECS,
  canFoodTameAnimal,
  computeActivePetBonuses,
  getMaxActivePets,
  getTameHeartGain,
} from './pets';
import {
  MAX_WORLD_PETRIFIED_NPCS,
  evaluateHouseAtPosition,
  getGuideLoreQuotes,
  lookupItemUsesAndRecipes,
  pickGuideRandomName,
  stepNpcRoutine,
} from './guideAndTether';
import {
  ENEMY_PROJECTILE_POOL_SIZE,
  MAX_CONCURRENT_WINDUPS,
  MONSTER_POOL_SIZE,
  MONSTER_SPECS,
  computeMonsterDifficultyScale,
  getSurfaceBiomeMonsterPool,
  isHostileSpawnAllowedAt,
  pickMonsterSpawnPlan,
} from './monsters';
import {
  TECH_ERAS,
  TECH_NODES,
  evaluateTechTree,
  getRecipeInfoForItem,
  getTechTreeSummary,
} from './techTree';
import type { ItemId, MonsterKind } from './types';
import {
  generateMicroPoiLayout,
  generateSiteLayout,
  getMicroPoiTitle,
  getWorldSiteName,
} from './structures';
import {
  generateVillageLayout,
  getVillageName,
} from './village';
import {
  ANIMAL_SPECS,
  applyAnimalHit,
  initAnimalEntity,
  pickAnimalKindForSpawn,
  pickNextWeather,
  rollAnimalDrops,
  stepAnimalAI,
  stepMicroCritter,
} from './wildlife';
import type { AnimalKind, BiomeId, InputState, MicroPoiKind, SiteVariant, VillageSize, WorldSite } from './types';
import {
  BIOME_PALETTES,
  CLEARING_RADIUS_TILES,
  REGION_SIZE_TILES,
  TILE_SIZE,
  findNearestMineSite,
  generateStoneForTile,
  generateTreeForTile,
  generateTuftsForTile,
  getBiomeAt,
  getMicroPoisInBounds,
  getRegionPlannedSite,
  getSiteReservationAt,
  getStarterAltarCoords,
  getStructureAtTileFromMap,
  getSurfaceGroundPatchKind,
  getTileInfo,
  getWorldSitesInBounds,
  isMineCliffTile,
  isPathTile,
  isPointBlocked,
  tileKey,
} from './world';
import {
  computeActionButtonAimAngle,
  computeFloatingAnchorOffset,
  computeVirtualJoystickVector,
} from './touchControls';

function emptyInput(overrides: Partial<InputState> = {}): InputState {
  return {
    moveX: 0,
    moveY: 0,
    actionHeld: false,
    actionJustPressed: false,
    ...overrides,
  };
}

test('starter clearing is safe, has a starter campfire, and starter hotbar has 5 slots', () => {
  const sim = createSimulation();
  for (let tx = -CLEARING_RADIUS_TILES; tx <= CLEARING_RADIUS_TILES; tx++) {
    for (let ty = -(CLEARING_RADIUS_TILES - 2); ty <= CLEARING_RADIUS_TILES - 2; ty++) {
      assert.equal(getTileInfo(tx, ty).terrain, 'clearing');
    }
  }
  assert.equal(TILE_SIZE, 8);
  assert.ok(sim.structuresByTile.has(tileKey(-3, -2)));
  assert.equal(sim.structuresByTile.get(tileKey(-3, -2))?.kind, 'campfire');
  assert.equal(sim.player.hotbar.length, 5);
  assert.equal(sim.player.hotbar[0]?.itemId, 'wood_axe');
});

test('chopping a tree drops wood, auto-pickups into inventory, and crafting workbench works', () => {
  const sim = createSimulation(null, 133742);
  sim.player.hotbar[4] = null;
  sim.player.x = 56;
  sim.player.y = 8;
  sim.player.facingAngle = 0;

  const tx = Math.floor((sim.player.x + 14) / TILE_SIZE);
  const ty = Math.floor(sim.player.y / TILE_SIZE);
  sim.treesByTile.set(tileKey(tx, ty), {
    id: `tree:${tx},${ty}`,
    tx,
    ty,
    x: sim.player.x + 14,
    y: sim.player.y,
    species: 'oak',
    hp: 10,
    maxHp: 36,
    chopped: false,
    regrowTimer: 0,
    shakeTimer: 0,
    hitFlash: 0,
  });

  selectHotbarSlot(sim, 0); // wood_axe
  stepSimulation(sim, 0.016, emptyInput({ actionJustPressed: true }));
  for (let i = 0; i < 45; i++) {
    stepSimulation(sim, 0.016, emptyInput({ moveX: 0.4 }));
  }

  assert.equal(sim.treesChopped, 1);
  assert.ok(countItemInInventory(sim.player.hotbar, sim.player.backpack, 'oak_wood') >= 3);

  // Ensure exact wood count (6) so workbench replaces oak_wood in the 5-slot hotbar cleanly
  const currentWood = countItemInInventory(sim.player.hotbar, sim.player.backpack, 'oak_wood');
  if (currentWood < 6) {
    addItemToInventory(sim.player.hotbar, sim.player.backpack, 'oak_wood', 6 - currentWood);
  }
  assert.equal(tryCraftById(sim, 'workbench'), true);
  assert.ok(countItemInInventory(sim.player.hotbar, sim.player.backpack, 'workbench') >= 1);
});

test('click placement targets clicked tile inside range, rejects far tiles, and interact cooks meat', () => {
  const sim = createSimulation();
  sim.player.x = 0;
  sim.player.y = 12;
  sim.player.facingAngle = 0;
  sim.player.hotbar[4] = { itemId: 'torch', count: 1 };
  selectHotbarSlot(sim, 4); // torch

  const nearTarget = getPlacementTarget(sim, { tx: 2, ty: 0 });
  assert.equal(nearTarget.inRange, true);
  assert.equal(nearTarget.valid, true);

  const farTarget = getPlacementTarget(sim, { tx: 10, ty: 10 });
  assert.equal(farTarget.inRange, false);
  assert.equal(farTarget.valid, false);

  const ev = stepSimulation(sim, 0.016, emptyInput({ actionJustPressed: true, placeTile: { tx: 2, ty: 0 } }));
  assert.equal(ev.placedStructure, true);
  assert.equal(sim.structuresByTile.get(tileKey(2, 0))?.kind, 'torch');

  sim.player.hunger = 60;
  sim.player.hp = 85;
  assert.equal(tryConsumeFoodFromSlot(sim, 'hotbar', 3), true);
  assert.ok(sim.player.hunger > 60);
  assert.ok(sim.player.hp > 85);

  addItemToInventory(sim.player.hotbar, sim.player.backpack, 'raw_meat', 1);
  assert.equal(performInteract(sim), 'cooked');
  assert.equal(countItemInInventory(sim.player.hotbar, sim.player.backpack, 'cooked_meat'), 1);
});

test('night cycle spawns monsters, sword damages/kills them, and survival save roundtrips', () => {
  assert.equal(getDayPhaseLabel(0.04), 'Amanecer');
  assert.equal(getDayPhaseLabel(0.35), 'Día');
  assert.equal(getDayPhaseLabel(0.70), 'Atardecer');
  assert.equal(getDayPhaseLabel(0.88), 'Noche');

  const sim = createSimulation();
  sim.player.hotbar = createStarterHotbar();
  sim.player.backpack = createEmptyBackpack();
  addItemToInventory(sim.player.hotbar, sim.player.backpack, 'wood_sword', 1);
  const swordIdx = sim.player.hotbar.findIndex((s) => s?.itemId === 'wood_sword');
  sim.player.hotbar[0] = { itemId: 'wood_sword', count: 1 };
  if (swordIdx === -1) {
    addItemToInventory(sim.player.hotbar, sim.player.backpack, 'wood_sword', 1);
  }
  selectHotbarSlot(sim, 0);

  sim.dayProgress = 0.85;
  sim.monsters[0].active = true;
  sim.monsters[0].kind = 'slime';
  sim.monsters[0].x = sim.player.x + 16;
  sim.monsters[0].y = sim.player.y;
  sim.monsters[0].hp = 15;
  sim.monsters[0].maxHp = 28;
  sim.player.facingAngle = 0;

  let killed = false;
  stepSimulation(sim, 0.016, emptyInput({ actionJustPressed: true }));
  for (let i = 0; i < 30; i++) {
    const ev = stepSimulation(sim, 0.016, emptyInput());
    if (ev.monsterKilled) killed = true;
  }
  assert.equal(killed, true);
  assert.equal(sim.monstersDefeated, 1);

  const raw = serializeSurvivalData(sim);
  const loaded = createSimulation(raw);
  const hud = getHudSnapshot(loaded);
  assert.equal(hud.monstersDefeated, 1);
  assert.equal(hud.hotbar.length, 5);
});

test('hoe tills soil, seeds grow across days via bed rest, harvest yields wheat & bread cooks at campfire', () => {
  const sim = createSimulation();
  sim.player.x = 0;
  sim.player.y = 12;

  // Give hoe, wheat_seeds, and cozy_bed
  sim.player.hotbar[0] = { itemId: 'hoe', count: 1 };
  sim.player.hotbar[1] = { itemId: 'wheat_seeds', count: 2 };
  sim.player.hotbar[2] = { itemId: 'cozy_bed', count: 1 };

  // Till tile (2, 1)
  selectHotbarSlot(sim, 0);
  stepSimulation(sim, 0.016, emptyInput({ actionJustPressed: true, placeTile: { tx: 2, ty: 1 } }));
  const farmKey = tileKey(2, 1);
  assert.ok(sim.farmPlotsByTile.has(farmKey));

  // Finish hoe swing before planting
  for (let i = 0; i < 35; i++) stepSimulation(sim, 0.02, emptyInput());

  // Plant wheat seeds on tilled plot (2, 1)
  selectHotbarSlot(sim, 1);
  stepSimulation(sim, 0.016, emptyInput({ actionJustPressed: true, placeTile: { tx: 2, ty: 1 } }));
  assert.equal(sim.farmPlotsByTile.get(farmKey)?.cropKind, 'wheat');
  assert.equal(sim.farmPlotsByTile.get(farmKey)?.stage, 0);

  // Place cozy_bed at (1, 0): blocked during daytime, works at night to pass night into morning
  selectHotbarSlot(sim, 2);
  stepSimulation(sim, 0.016, emptyInput({ actionJustPressed: true, placeTile: { tx: 1, ty: 0 } }));
  assert.equal(sim.structuresByTile.get(tileKey(1, 0))?.kind, 'cozy_bed');

  sim.dayProgress = 0.3;
  assert.equal(performInteract(sim), 'sleep_blocked');
  assert.equal(sim.dayNumber, 1);

  for (let s = 1; s <= 3; s++) {
    sim.dayProgress = 0.85;
    assert.equal(performInteract(sim), 'slept');
    assert.equal(getDayPhaseLabel(sim.dayProgress), 'Amanecer');
    assert.equal(sim.farmPlotsByTile.get(farmKey)?.stage, s);
    sim.sleepTransitionTimer = 0;
  }
  assert.equal(sim.dayNumber, 4);

  // Move near farm plot and harvest mature wheat
  sim.player.x = 2 * TILE_SIZE + TILE_SIZE / 2;
  sim.player.y = 1 * TILE_SIZE + 14;
  assert.equal(performInteract(sim), 'harvested');
  assert.ok(countItemInInventory(sim.player.hotbar, sim.player.backpack, 'wheat') >= 2);
  assert.equal(sim.farmPlotsByTile.get(farmKey)?.cropKind, null);

  // Move back near starter campfire (-3, -2) and bake bread
  sim.player.x = -16;
  sim.player.y = 4;
  assert.equal(tryCraftById(sim, 'bread'), true);
  assert.equal(countItemInInventory(sim.player.hotbar, sim.player.backpack, 'bread'), 1);
});

test('customizable village: furniture stacks on floors, fence gates toggle passage, and chests persist items', () => {
  const sim = createSimulation();
  sim.player.x = 0;
  sim.player.y = 12;

  sim.player.hotbar[0] = { itemId: 'wood_floor', count: 2 };
  sim.player.hotbar[1] = { itemId: 'wood_table', count: 1 };
  sim.player.hotbar[2] = { itemId: 'fence_gate', count: 1 };
  sim.player.hotbar[3] = { itemId: 'chest', count: 1 };
  sim.player.hotbar[4] = { itemId: 'stone', count: 5 };

  // Lay floor at (2, 0), then place table ON TOP of that floor tile!
  selectHotbarSlot(sim, 0);
  stepSimulation(sim, 0.016, emptyInput({ actionJustPressed: true, placeTile: { tx: 2, ty: 0 } }));
  assert.equal(sim.floorsByTile.get(tileKey(2, 0))?.kind, 'wood_floor');

  selectHotbarSlot(sim, 1);
  stepSimulation(sim, 0.016, emptyInput({ actionJustPressed: true, placeTile: { tx: 2, ty: 0 } }));
  assert.equal(sim.floorsByTile.get(tileKey(2, 0))?.kind, 'wood_floor');
  assert.equal(sim.structuresByTile.get(tileKey(2, 0))?.kind, 'wood_table');

  // Place fence_gate at (1, 1) and test toggling open/closed movement blocking
  selectHotbarSlot(sim, 2);
  stepSimulation(sim, 0.016, emptyInput({ actionJustPressed: true, placeTile: { tx: 1, ty: 1 } }));
  const gateX = 1 * TILE_SIZE + TILE_SIZE / 2;
  const gateY = 1 * TILE_SIZE + TILE_SIZE / 2;
  assert.equal(isPointBlocked(gateX, gateY, sim.structuresByTile), true);
  assert.equal(performInteract(sim), 'toggled_gate');
  assert.equal(isPointBlocked(gateX, gateY, sim.structuresByTile), false);

  // Place 2x1 chest at (-2, 1) -> covers (-2,1)..(-1,1), open it, move stone into chest, and verify save roundtrip
  selectHotbarSlot(sim, 3);
  stepSimulation(sim, 0.016, emptyInput({ actionJustPressed: true, placeTile: { tx: -2, ty: 1 } }));
  const chestKey = tileKey(-2, 1);
  assert.equal(sim.structuresByTile.get(chestKey)?.kind, 'chest');

  // Move close to chest so chest is nearest interactable
  sim.player.x = -8;
  sim.player.y = 14;
  assert.equal(performInteract(sim), 'open_chest');
  assert.equal(sim.openChestKey, chestKey);

  swapChestSlot(sim, chestKey, 'hotbar', 4, 'chest', 0);
  assert.equal(sim.player.hotbar[4], null);
  assert.equal(sim.structuresByTile.get(chestKey)?.chestSlots?.[0]?.itemId, 'stone');
  assert.equal(sim.structuresByTile.get(chestKey)?.chestSlots?.[0]?.count, 5);

  const saved = serializeSurvivalData(sim);
  const reloaded = createSimulation(saved);
  assert.equal(reloaded.floorsByTile.get(tileKey(2, 0))?.kind, 'wood_floor');
  assert.equal(reloaded.structuresByTile.get(tileKey(2, 0))?.kind, 'wood_table');
  assert.equal(reloaded.structuresByTile.get(tileKey(1, 1))?.isOpen, true);
  assert.equal(reloaded.structuresByTile.get(chestKey)?.chestSlots?.[0]?.itemId, 'stone');
  assert.equal(reloaded.structuresByTile.get(chestKey)?.chestSlots?.[0]?.count, 5);
});

test('interactAtTile targets exact tapped tile (gate, chair, chest) even when another interactable is closer', () => {
  const sim = createSimulation();
  sim.player.x = 4;
  sim.player.y = 4; // tile (0, 0)

  // Place 2x1 chest next to player at (2, 0) [covers (2..3, 0)] and fence_gate further at (4, 0)
  sim.player.hotbar[0] = { itemId: 'chest', count: 1 };
  sim.player.hotbar[1] = { itemId: 'fence_gate', count: 1 };
  sim.player.hotbar[2] = { itemId: 'wood_chair', count: 1 };

  selectHotbarSlot(sim, 0);
  stepSimulation(sim, 0.016, emptyInput({ actionJustPressed: true, placeTile: { tx: 2, ty: 0 } }));
  selectHotbarSlot(sim, 1);
  stepSimulation(sim, 0.016, emptyInput({ actionJustPressed: true, placeTile: { tx: 4, ty: 0 } }));
  selectHotbarSlot(sim, 2);
  stepSimulation(sim, 0.016, emptyInput({ actionJustPressed: true, placeTile: { tx: 0, ty: 2 } }));

  // Even though chest at (2, 0) is closer, tapping directly on gate (4, 0) toggles the gate without opening chest
  assert.equal(interactAtTile(sim, 4, 0), 'toggled_gate');
  assert.equal(sim.openChestKey, null);
  assert.equal(sim.structuresByTile.get(tileKey(4, 0))?.isOpen, true);

  // Tapping chair at (0, 2) rotates it
  const prevRot = sim.structuresByTile.get(tileKey(0, 2))?.rotation ?? 0;
  assert.equal(interactAtTile(sim, 0, 2), 'rotated');
  assert.equal(sim.structuresByTile.get(tileKey(0, 2))?.rotation, (prevRot + 1) % 4);

  // Tapping out-of-range tile returns 'none'
  assert.equal(interactAtTile(sim, 10, 10), 'none');
});

test('carry limit without backpack restricts to 5 hotbar slots, and wheelbarrow adds 10 towed slots + crafting access', () => {
  const sim = createSimulation(null, 133742);
  assert.equal(sim.player.backpack.length, 0);
  assert.equal(getHudSnapshot(sim).backpackUnlocked, false);

  // Fill 5th hotbar slot so hotbar is full (4 starter + 1 stone)
  sim.player.hotbar[4] = { itemId: 'stone', count: 3 };

  // Without attached wheelbarrow, trying to add wood fails (0 added)
  const addedWithoutCart = addItemToInventory(sim.player.hotbar, sim.player.backpack, 'wood', 6);
  assert.equal(addedWithoutCart, 0);

  // Starter wheelbarrow exists at (26, 14) near player (0, 12)
  assert.equal(sim.wheelbarrows.length, 1);
  assert.equal(interactWithWheelbarrowAtPoint(sim, 26, 14), 'attached_wheelbarrow');
  assert.equal(sim.attachedWheelbarrowId, 'wb_1');
  assert.equal(getHudSnapshot(sim).hasAttachedWheelbarrow, true);

  // Move right and verify wheelbarrow follows behind player
  const startWbX = sim.wheelbarrows[0].x;
  for (let i = 0; i < 45; i++) {
    stepSimulation(sim, 0.03, emptyInput({ moveX: 1 }));
  }
  assert.ok(sim.wheelbarrows[0].x > startWbX + 20);

  // Now picking up / crafting uses attached wheelbarrow's 10 slots
  const wbSlots = sim.wheelbarrows[0].slots;
  const addedWithCart = addItemToInventory(sim.player.hotbar, sim.player.backpack, 'wood', 6, wbSlots);
  assert.equal(addedWithCart, 6);
  assert.ok(wbSlots.some((s) => s?.itemId === 'wood' && s.count === 6));

  // Craft workbench using wood stored in the wheelbarrow!
  assert.equal(tryCraftById(sim, 'workbench'), true);
  assert.ok(wbSlots.some((s) => s?.itemId === 'workbench'));

  // Move workbench from wheelbarrow to hotbar slot 4 and place? Swap works cleanly
  const wbBenchIdx = wbSlots.findIndex((s) => s?.itemId === 'workbench');
  swapSlots(sim, 'wheelbarrow', wbBenchIdx, 'hotbar', 4);
  assert.equal(sim.player.hotbar[4]?.itemId, 'workbench');

  // Detach wheelbarrow
  assert.equal(toggleWheelbarrowAttachment(sim), 'detached_wheelbarrow');
  assert.equal(sim.attachedWheelbarrowId, null);

  // Place a newly crafted wheelbarrow from hotbar
  sim.player.hotbar[4] = { itemId: 'wheelbarrow', count: 1 };
  selectHotbarSlot(sim, 4);
  const placeTx = Math.floor(sim.player.x / TILE_SIZE) + 1;
  const placeTy = Math.floor(sim.player.y / TILE_SIZE);
  stepSimulation(sim, 0.016, emptyInput({ actionJustPressed: true, placeTile: { tx: placeTx, ty: placeTy } }));
  assert.equal(sim.wheelbarrows.length, 2);
  assert.equal(sim.player.hotbar[4], null);

  // Save/load preserves wheelbarrows
  const loaded = createSimulation(serializeSurvivalData(sim));
  assert.equal(loaded.wheelbarrows.length, 2);
});

test('trash slot deletes items, dropping to world respects pickup delay, and loose drops despawn silently', () => {
  const sim = createSimulation();
  sim.player.hotbar[4] = { itemId: 'stone', count: 5 };
  sim.player.hotbar[3] = { itemId: 'berry', count: 3 };

  // Trash slot 4 permanently
  assert.equal(trashInventorySlot(sim, 'hotbar', 4), true);
  assert.equal(sim.player.hotbar[4], null);
  assert.equal(trashInventorySlot(sim, 'hotbar', 4), false);

  // Drop slot 3 to the world
  assert.equal(dropInventorySlotToWorld(sim, 'hotbar', 3), true);
  assert.equal(sim.player.hotbar[3], null);
  const dropped = sim.drops.find((d) => d.active && d.itemId === 'berry');
  assert.ok(dropped);
  assert.equal(dropped.count, 3);
  assert.ok(dropped.pickupDelay >= 1.5);

  // Stepping for 0.5s does NOT immediately re-absorb the dropped item
  for (let i = 0; i < 15; i++) {
    stepSimulation(sim, 0.03, emptyInput());
  }
  assert.equal(dropped.active, true);
  assert.equal(sim.player.hotbar[3], null);

  // Stepping past DROP_LIFETIME_SECONDS causes loose drop to disappear silently
  // Move player away so it doesn't magnetize after pickupDelay
  sim.player.x += 120;
  for (let i = 0; i < Math.ceil((DROP_LIFETIME_SECONDS + 1) / 0.05); i++) {
    stepSimulation(sim, 0.05, emptyInput());
  }
  assert.equal(dropped.active, false);
});

test('procedural world is seed-deterministic, persists seed across saves, and varies across seeds', () => {
  const simA = createSimulation(null, 246810);
  const simB = createSimulation(null, 246810);
  const simC = createSimulation(null, 975311);

  assert.equal(simA.worldSeed, 246810);
  assert.equal(getTileInfo(25, -18, simA.worldSeed).biome, getTileInfo(25, -18, simB.worldSeed).biome);
  assert.equal(getTileInfo(25, -18, simA.worldSeed).elevation, getTileInfo(25, -18, simB.worldSeed).elevation);

  // Different seeds yield different terrain/elevation samples
  let diffCount = 0;
  for (let tx = -30; tx <= 30; tx += 5) {
    for (let ty = -30; ty <= 30; ty += 5) {
      if (
        Math.abs(getTileInfo(tx, ty, simA.worldSeed).elevation - getTileInfo(tx, ty, simC.worldSeed).elevation) > 0.02
      ) {
        diffCount++;
      }
    }
  }
  assert.ok(diffCount > 10);

  // Save/load preserves exact worldSeed
  const loaded = createSimulation(serializeSurvivalData(simA));
  assert.equal(loaded.worldSeed, 246810);

  // Resetting world generates a new worldSeed (or honors explicit override)
  resetSurvivalWorld(simA);
  assert.notEqual(simA.worldSeed, 246810);
});

test('multi-seed safety: starter clearing stays dry/walkable and nearby trees, stones, biomes, water & trails exist', () => {
  const seeds = [100001, 424242, 777888, 918273];
  for (const seed of seeds) {
    for (let tx = -CLEARING_RADIUS_TILES; tx <= CLEARING_RADIUS_TILES; tx++) {
      for (let ty = -(CLEARING_RADIUS_TILES - 2); ty <= CLEARING_RADIUS_TILES - 2; ty++) {
        const info = getTileInfo(tx, ty, seed);
        assert.equal(info.terrain, 'clearing');
        assert.equal(info.biome, 'dawn_meadow');
        assert.equal(generateTreeForTile(tx, ty, seed), null);
        assert.equal(generateStoneForTile(tx, ty, seed), null);
      }
    }
    assert.equal(isPointBlocked(0, 12, undefined, seed), false);
    assert.equal(isPointBlocked(26, 14, undefined, seed), false);

    // Ensure nearby timber & stone exist within 18 tiles of camp
    let treesNear = 0;
    let stonesNear = 0;
    for (let tx = -18; tx <= 18; tx++) {
      for (let ty = -18; ty <= 18; ty++) {
        if (generateTreeForTile(tx, ty, seed)) treesNear++;
        if (generateStoneForTile(tx, ty, seed)) stonesNear++;
      }
    }
    assert.ok(treesNear >= 8, `Expected >=8 trees near camp for seed ${seed}, got ${treesNear}`);
    assert.ok(stonesNear >= 3, `Expected >=3 stones near camp for seed ${seed}, got ${stonesNear}`);
  }

  // Verify broad exploration exposes large macro biomes, water, paths, and consistent bridges
  const biomes = new Set<string>();
  for (let tx = -240; tx <= 240; tx += 12) {
    for (let ty = -240; ty <= 240; ty += 12) {
      biomes.add(getBiomeAt(tx, ty, 424242));
    }
  }
  assert.ok(biomes.size >= 3, `Expected >=3 biomes across macro world, got ${Array.from(biomes).join(',')}`);
  assert.equal(getBiomeAt(0, 0, 424242), 'dawn_meadow');

  // Walking 100 tiles along X should stay in large biomes (very few biome switches)
  let biomeTransitions = 0;
  let prevBiome = getBiomeAt(0, 0, 424242);
  for (let tx = 1; tx <= 120; tx++) {
    const b = getBiomeAt(tx, 0, 424242);
    if (b !== prevBiome) {
      biomeTransitions++;
      prevBiome = b;
    }
  }
  assert.ok(biomeTransitions <= 2, `Expected <=2 biome transitions over 120 tiles, got ${biomeTransitions}`);

  let waterCount = 0;
  let pathCount = 0;
  let bridgeCount = 0;
  for (let tx = -90; tx <= 90; tx++) {
    for (let ty = -90; ty <= 90; ty++) {
      const info = getTileInfo(tx, ty, 424242);
      if (info.terrain === 'water') waterCount++;
      if (info.terrain === 'path') pathCount++;
      if (info.terrain === 'bridge') {
        bridgeCount++;
        assert.ok(info.bridgeAxis === 'ew' || info.bridgeAxis === 'ns');
        const right = getTileInfo(tx + 1, ty, 424242);
        const down = getTileInfo(tx, ty + 1, 424242);
        if (right.terrain === 'bridge') assert.equal(right.bridgeAxis, info.bridgeAxis);
        if (down.terrain === 'bridge') assert.equal(down.bridgeAxis, info.bridgeAxis);
      }
    }
  }
  assert.ok(waterCount > 40);
  assert.ok(pathCount > 80);
  assert.ok(bridgeCount >= 1);
});

test('region POI planner deterministically reserves flat, obstacle-free footprints for future villages, temples, and mines', () => {
  const seed = 555777;
  const allSites = getWorldSitesInBounds(-240, -240, 240, 240, seed, { enabledSiteKinds: ['camp'] }, true);
  const kinds = new Set(allSites.map((s) => s.kind));
  assert.ok(kinds.has('camp'));
  assert.ok(allSites.length >= 9);

  const nonCamp = allSites.find((s) => s.kind !== 'camp');
  assert.ok(nonCamp);
  assert.equal(nonCamp.active, false);

  // Enabling that site kind activates reservation and clears water/trees/stones in its footprint
  const activeConfig = { enabledSiteKinds: ['camp', nonCamp.kind] as Array<typeof nonCamp.kind> };
  const reserved = getSiteReservationAt(nonCamp.centerTx, nonCamp.centerTy, seed, activeConfig);
  assert.ok(reserved);
  assert.equal(reserved.kind, nonCamp.kind);
  assert.equal(reserved.active, true);

  const centerInfo = getTileInfo(nonCamp.centerTx, nonCamp.centerTy, seed, activeConfig);
  assert.notEqual(centerInfo.terrain, 'water');
  assert.equal(generateTreeForTile(nonCamp.centerTx, nonCamp.centerTy, seed, activeConfig), null);
  assert.equal(generateStoneForTile(nonCamp.centerTx, nonCamp.centerTy, seed, activeConfig), null);
});

test('surface mine guarantee: cardinal neighbor of camp is an active mine with walkable portal and cliff ridge', () => {
  const seeds = [100001, 424242, 777888, 918273];
  for (const seed of seeds) {
    const sites = getWorldSitesInBounds(-120, -120, 120, 120, seed);
    const cardinalMines = sites.filter(
      (s) =>
        s.kind === 'mine' &&
        s.active &&
        Math.abs(s.regionX) + Math.abs(s.regionY) === 1,
    );
    assert.ok(cardinalMines.length >= 1, `Expected cardinal mine for seed ${seed}`);

    const mine = cardinalMines[0];
    // Cliff facade directly behind cave mouth blocks movement; portal mouth tile itself is reachable
    assert.equal(isMineCliffTile(mine.centerTx, mine.centerTy - 1, seed), true);
    assert.equal(isMineCliffTile(mine.centerTx, mine.centerTy + 1, seed), false);
    assert.equal(
      isPointBlocked(
        mine.centerTx * TILE_SIZE + TILE_SIZE / 2,
        (mine.centerTy + 2) * TILE_SIZE + TILE_SIZE / 2,
        undefined,
        seed,
      ),
      false,
    );

    const found = findNearestMineSite(
      mine.centerTx * TILE_SIZE + TILE_SIZE / 2,
      (mine.centerTy + 2) * TILE_SIZE + TILE_SIZE / 2,
      44,
      seed,
    );
    assert.equal(found?.id, mine.id);
  }
});

test('mine zone transition preserves surface camp, brings attached wheelbarrow, and traverses floors cleanly', () => {
  const sim = createSimulation(null, 424242);

  // Place a workbench on surface near camp and plant a wheat seed
  sim.player.hotbar[4] = { itemId: 'workbench', count: 1 };
  selectHotbarSlot(sim, 4);
  stepSimulation(sim, 0.016, emptyInput({ actionJustPressed: true, placeTile: { tx: 2, ty: 0 } }));
  assert.equal(sim.structuresByTile.get(tileKey(2, 0))?.kind, 'workbench');

  // Attach starter wheelbarrow and add an extra unattached wheelbarrow on surface
  assert.equal(interactWithWheelbarrowAtPoint(sim, 26, 14), 'attached_wheelbarrow');
  const attachedId = sim.attachedWheelbarrowId;
  assert.ok(attachedId);
  sim.wheelbarrows.push({
    id: 'wb_surface_parked',
    x: -30,
    y: 20,
    facingAngle: 0,
    slots: new Array(10).fill(null),
    hitFlash: 0,
  });

  // Walk to cardinal mine entrance and enter via performInteract
  const mineSite = getWorldSitesInBounds(-120, -120, 120, 120, sim.worldSeed).find(
    (s) => s.kind === 'mine' && s.active && Math.abs(s.regionX) + Math.abs(s.regionY) === 1,
  );
  assert.ok(mineSite);
  sim.player.x = mineSite.centerTx * TILE_SIZE + TILE_SIZE / 2;
  sim.player.y = (mineSite.centerTy + 2) * TILE_SIZE + TILE_SIZE / 2;
  assert.equal(performInteract(sim), 'entered_mine');

  assert.equal(sim.activeZone, 'mine');
  assert.equal(sim.mineFloor, 1);
  assert.equal(sim.activeMineId, mineSite.id);
  assert.equal(getHudSnapshot(sim).activeZone, 'mine');
  assert.equal(getHudSnapshot(sim).mineFloor, 1);

  // Only the attached wheelbarrow followed into the mine; parked one stayed on surface
  assert.equal(sim.wheelbarrows.length, 1);
  assert.equal(sim.wheelbarrows[0].id, attachedId);
  assert.equal(sim.structuresByTile.has(tileKey(2, 0)), false);

  // Infinite single-level mine has no downLadder and changeMineFloor(2) returns false
  const layout1 = sim.activeMineLayout!;
  assert.equal(layout1.downLadder, null);
  assert.equal(changeMineFloor(sim, 2), false);

  // Moving deep underground streams infinite procedural rock walls and natural cave routes
  sim.player.x = 92 * TILE_SIZE + TILE_SIZE / 2;
  sim.player.y = 64 * TILE_SIZE + TILE_SIZE / 2;
  ensureVisibleTiles(sim, true);
  assert.ok(sim.softRocksByTile.has(tileKey(92, 64)) || getMineTileAt(92, 64, layout1, sim.carvedSoftRocks) === 'cave_floor');
  let rockCount = 0;
  let caveCount = 0;
  for (let ty = 48; ty < 80; ty++) {
    for (let tx = 76; tx < 108; tx++) {
      const k = getMineTileAt(tx, ty, layout1, sim.carvedSoftRocks);
      if (k === 'soft_rock') rockCount++;
      else if (k === 'cave_floor') caveCount++;
    }
  }
  assert.ok(rockCount > caveCount && rockCount >= 550, `Expected rock-packed mine with caves, got rock=${rockCount}, cave=${caveCount}`);

  // Ascend back to surface via upLadder interact
  sim.player.x = layout1.upLadder.tx * TILE_SIZE + TILE_SIZE / 2;
  sim.player.y = layout1.upLadder.ty * TILE_SIZE + TILE_SIZE / 2;
  assert.equal(performInteract(sim), 'exited_mine');
  assert.equal(sim.activeZone, 'surface');
  assert.equal(sim.structuresByTile.get(tileKey(2, 0))?.kind, 'workbench');
  assert.equal(sim.wheelbarrows.length, 2);
  assert.equal(sim.attachedWheelbarrowId, attachedId);
  assert.equal(MAX_MINE_FLOOR, 1);
});

test('mine soft_rock carving opens walkable path and pickaxe tiers gate iron and crystal ores', () => {
  const sim = createSimulation(null, 424242);
  const mineSite = getWorldSitesInBounds(-120, -120, 120, 120, sim.worldSeed).find(
    (s) => s.kind === 'mine' && s.active,
  )!;
  assert.equal(enterMineSite(sim, mineSite), true);

  // Carve a soft_rock wall bordering the open starter cavern with wood_pick
  const softEntry = Array.from(sim.softRocksByTile.entries()).find(
    ([, sr]) =>
      Math.hypot(sr.tx, sr.ty) >= 3 &&
      Math.hypot(sr.tx, sr.ty) <= 7 &&
      getMineTileAt(sr.tx - 1, sr.ty, sim.activeMineLayout!, sim.carvedSoftRocks) === 'cave_floor',
  );
  assert.ok(softEntry);
  const [softKey, soft] = softEntry;
  assert.equal(
    isSimPointBlocked(sim, soft.tx * TILE_SIZE + TILE_SIZE / 2, soft.ty * TILE_SIZE + TILE_SIZE / 2),
    true,
  );

  soft.oreKind = 'stone';
  soft.hp = 10;
  sim.player.x = (soft.tx - 1) * TILE_SIZE + TILE_SIZE / 2;
  sim.player.y = soft.ty * TILE_SIZE + TILE_SIZE / 2;
  sim.player.facingAngle = 0;
  sim.player.hotbar[0] = { itemId: 'wood_pick', count: 1 };
  selectHotbarSlot(sim, 0);

  stepSimulation(sim, 0.016, emptyInput({ actionJustPressed: true }));
  for (let i = 0; i < 20; i++) stepSimulation(sim, 0.02, emptyInput());
  assert.equal(sim.softRocksByTile.has(softKey), false);
  assert.equal(sim.carvedSoftRocks.has(softKey), true);
  assert.equal(getMineTileAt(soft.tx, soft.ty, sim.activeMineLayout!, sim.carvedSoftRocks), 'cave_floor');
  assert.equal(
    isSimPointBlocked(sim, soft.tx * TILE_SIZE + TILE_SIZE / 2, soft.ty * TILE_SIZE + TILE_SIZE / 2),
    false,
  );

  // Clear pending swing cooldown and free hotbar slots (5-slot carry cap) before testing ore tier gating
  for (let i = 0; i < 30; i++) stepSimulation(sim, 0.02, emptyInput());
  sim.player.hotbar[1] = null;
  sim.player.hotbar[2] = null;
  sim.player.hotbar[3] = null;
  sim.player.hotbar[4] = null;

  // Place deterministic iron & crystal veins inside open starter tiles to verify tier gating
  const ironKey = tileKey(1, 0);
  sim.stonesByTile.set(ironKey, {
    id: 'test_iron_vein',
    tx: 1,
    ty: 0,
    x: 1 * TILE_SIZE + TILE_SIZE / 2,
    y: TILE_SIZE / 2,
    oreKind: 'iron',
    hp: 10,
    maxHp: 56,
    depleted: false,
    regrowTimer: 0,
    hitFlash: 0,
    size: 'small',
  });
  sim.player.x = TILE_SIZE / 2;
  sim.player.y = TILE_SIZE / 2;
  sim.player.facingAngle = 0;

  // stone_pick (tier 2) cannot damage iron (requires copper_pick tier 3+)
  sim.player.hotbar[0] = { itemId: 'stone_pick', count: 1 };
  selectHotbarSlot(sim, 0);
  stepSimulation(sim, 0.016, emptyInput({ actionJustPressed: true }));
  for (let i = 0; i < 35; i++) stepSimulation(sim, 0.02, emptyInput());
  assert.equal(sim.stonesByTile.get(ironKey)?.depleted, false);

  // copper_pick (tier 3) breaks iron and drops iron_ore
  sim.player.hotbar[0] = { itemId: 'copper_pick', count: 1 };
  stepSimulation(sim, 0.016, emptyInput({ actionJustPressed: true }));
  for (let i = 0; i < 45; i++) stepSimulation(sim, 0.02, emptyInput());
  assert.equal(sim.stonesByTile.get(ironKey)?.depleted, true);
  assert.ok(countItemInInventory(sim.player.hotbar, sim.player.backpack, 'iron_ore') >= 1);

  // Crystal requires gold_pick (tier 6); silver_pick (tier 5) is rejected
  const crystalKey = tileKey(1, 1);
  sim.stonesByTile.set(crystalKey, {
    id: 'test_crystal_vein',
    tx: 1,
    ty: 1,
    x: 1 * TILE_SIZE + TILE_SIZE / 2,
    y: 1 * TILE_SIZE + TILE_SIZE / 2,
    oreKind: 'crystal',
    hp: 10,
    maxHp: 90,
    depleted: false,
    regrowTimer: 0,
    hitFlash: 0,
    size: 'small',
  });
  sim.player.x = TILE_SIZE / 2;
  sim.player.y = 1 * TILE_SIZE + TILE_SIZE / 2;
  sim.player.facingAngle = 0;
  sim.player.hotbar[0] = { itemId: 'silver_pick', count: 1 };
  stepSimulation(sim, 0.016, emptyInput({ actionJustPressed: true }));
  for (let i = 0; i < 40; i++) stepSimulation(sim, 0.02, emptyInput());
  assert.equal(sim.stonesByTile.get(crystalKey)?.depleted, false);

  sim.player.hotbar[0] = { itemId: 'gold_pick', count: 1 };
  stepSimulation(sim, 0.016, emptyInput({ actionJustPressed: true }));
  for (let i = 0; i < 45; i++) stepSimulation(sim, 0.02, emptyInput());
  assert.equal(sim.stonesByTile.get(crystalKey)?.depleted, true);
  assert.ok(countItemInInventory(sim.player.hotbar, sim.player.backpack, 'crystal') >= 1);
});

test('furnace smelting, underground monster spawning/drops, and underground save roundtrip work seamlessly', () => {
  const sim = createSimulation(null, 424242);
  sim.player.hotbar[0] = { itemId: 'copper_pick', count: 1 };
  sim.player.hotbar[1] = { itemId: 'workbench', count: 1 };
  sim.player.hotbar[2] = { itemId: 'stone', count: 12 };
  sim.player.hotbar[3] = { itemId: 'coal', count: 6 };
  sim.player.hotbar[4] = { itemId: 'copper_ore', count: 4 };

  // Place 2x1 workbench at (2, 0) and craft + place 2x2 furnace at (0, 2)
  selectHotbarSlot(sim, 1);
  stepSimulation(sim, 0.016, emptyInput({ actionJustPressed: true, placeTile: { tx: 2, ty: 0 } }));
  assert.equal(tryCraftById(sim, 'furnace'), true);
  const fIdx = sim.player.hotbar.findIndex((s) => s?.itemId === 'furnace');
  assert.ok(fIdx >= 0);
  selectHotbarSlot(sim, fIdx);
  stepSimulation(sim, 0.016, emptyInput({ actionJustPressed: true, placeTile: { tx: 0, ty: 2 } }));
  assert.equal(sim.structuresByTile.get(tileKey(0, 2))?.kind, 'furnace');
  assert.equal(getHudSnapshot(sim).nearFurnace, true);
  assert.equal(performInteract(sim), 'open_furnace');

  // Smelt copper_ingot near furnace and craft copper_pick (giving wood needed)
  assert.equal(tryCraftById(sim, 'copper_ingot'), true);
  assert.equal(countItemInInventory(sim.player.hotbar, sim.player.backpack, 'copper_ingot'), 1);

  // Enter mine, attach wheelbarrow, place torch on floor 1, carve soft rock, and save while underground
  assert.equal(interactWithWheelbarrowAtPoint(sim, 26, 14), 'attached_wheelbarrow');
  const wbId = sim.attachedWheelbarrowId!;
  const mineSite = getWorldSitesInBounds(-120, -120, 120, 120, sim.worldSeed).find(
    (s) => s.kind === 'mine' && s.active,
  )!;
  activateMineFloor(sim, mineSite.id, 1);

  sim.player.hotbar[4] = { itemId: 'torch', count: 2 };
  selectHotbarSlot(sim, 4);
  stepSimulation(sim, 0.016, emptyInput({ actionJustPressed: true, placeTile: { tx: 1, ty: 0 } }));
  assert.equal(sim.structuresByTile.get(tileKey(1, 0))?.kind, 'torch');

  // Step underground for a few seconds to verify subterranean monster spawning never crashes and works
  for (let i = 0; i < 200; i++) {
    stepSimulation(sim, 0.04, emptyInput());
  }
  const activeMonsters = sim.monsters.filter((m) => m.active);
  for (const m of activeMonsters) {
    assert.ok(m.kind === 'bat' || m.kind === 'golem');
  }

  // Save while underground and reload into exact mine state + surface camp intact
  const savedRaw = serializeSurvivalData(sim);
  const reloaded = createSimulation(savedRaw);
  assert.equal(reloaded.activeZone, 'mine');
  assert.equal(reloaded.mineFloor, 1);
  assert.equal(reloaded.activeMineId, mineSite.id);
  assert.equal(reloaded.structuresByTile.get(tileKey(1, 0))?.kind, 'torch');
  assert.equal(reloaded.attachedWheelbarrowId, wbId);
  assert.equal(reloaded.wheelbarrows.some((w) => w.id === wbId), true);

  assert.equal(exitMineToSurface(reloaded), true);
  assert.equal(reloaded.activeZone, 'surface');
  assert.equal(reloaded.structuresByTile.get(tileKey(0, 2))?.kind, 'furnace');
});

test('world favors open wilderness exploration while keeping villages rare and producing all 4 well-structured village sizes', () => {
  const seeds = [100001, 424242, 777888, 918273];
  const seenSizes = new Set<VillageSize>();

  // Verify majority of regions are open wilderness (~62% null) and villages are genuinely rare
  let totalRegions = 0;
  let nonNullSites = 0;
  let villageCount = 0;
  for (let rx = -6; rx <= 6; rx++) {
    for (let ry = -6; ry <= 6; ry++) {
      if (rx === 0 && ry === 0) continue;
      if (Math.abs(rx) + Math.abs(ry) === 1) continue;
      totalRegions++;
      const planned = getRegionPlannedSite(rx, ry, 424242);
      if (planned) {
        nonNullSites++;
        if (planned.kind === 'village') villageCount++;
      }
    }
  }
  const siteRatio = nonNullSites / totalRegions;
  const villageRatio = villageCount / totalRegions;
  assert.ok(siteRatio < 0.5, `Expected majority wilderness (<50% sites), got ${(siteRatio * 100).toFixed(1)}%`);
  assert.ok(villageRatio > 0 && villageRatio <= 0.14, `Expected rare villages (<=14%), got ${(villageRatio * 100).toFixed(1)}%`);

  for (const seed of seeds) {
    const sites = getWorldSitesInBounds(-1000, -1000, 1000, 1000, seed);
    for (const v of sites) {
      if (v.kind === 'village' && v.active && v.villageSize) {
        seenSizes.add(v.villageSize);
      }
    }
  }
  assert.deepEqual(Array.from(seenSizes).sort(), ['grand', 'large', 'medium', 'small']);

  // Verify small, medium, large, and grand village structures have roomy non-overlapping buildings, open doorways, and clean streets
  const sizes: VillageSize[] = ['small', 'medium', 'large', 'grand'];
  const minRoofsBySize: Record<VillageSize, number> = {
    small: 2,
    medium: 4,
    large: 10,
    grand: 14,
  };
  const radiusBySize: Record<VillageSize, number> = {
    small: 16,
    medium: 28,
    large: 38,
    grand: 42,
  };

  for (let i = 0; i < sizes.length; i++) {
    const sz = sizes[i];
    const mockSite: WorldSite = {
      id: `site:village:test_${sz}`,
      kind: 'village',
      regionX: i + 1,
      regionY: i + 2,
      centerTx: 120 * (i + 1),
      centerTy: 120 * (i + 1),
      radiusTiles: radiusBySize[sz],
      biome: 'dawn_meadow',
      seed: 12345 + i * 97,
      active: true,
      villageSize: sz,
    };

    const layout = generateVillageLayout(424242, mockSite);
    assert.equal(layout.size, sz);
    assert.ok(layout.roofs.length >= minRoofsBySize[sz], `Expected >= ${minRoofsBySize[sz]} roofs for ${sz}, got ${layout.roofs.length}`);
    assert.ok(layout.farms.length >= 4);

    // No duplicate structure or floor coordinates
    const structKeys = new Set(layout.structures.map((s) => tileKey(s.tx, s.ty)));
    assert.equal(structKeys.size, layout.structures.length);
    const floorKeys = new Set(layout.floors.map((f) => tileKey(f.tx, f.ty)));
    assert.equal(floorKeys.size, layout.floors.length);

    // Central well or town_fountain & signpost exist
    const centerpiece = layout.structures.find(
      (s) => s.tx === mockSite.centerTx && s.ty === mockSite.centerTy && (s.kind === 'village_well' || s.kind === 'town_fountain'),
    );
    assert.ok(centerpiece, `Expected central well/fountain in ${sz} village`);
    if (sz === 'large' || sz === 'grand') {
      assert.equal(centerpiece.kind, 'town_fountain');
      assert.equal(layout.roofs.filter((r) => r.role === 'tower').length, 4, `Expected 4 watchtowers in ${sz}`);
    }
    assert.ok(layout.structures.some((s) => s.kind === 'signpost'));

    const structByKey = new Map(layout.structures.map((s) => [tileKey(s.tx, s.ty), s]));

    // Ensure zero overlapping building footprints
    for (let a = 0; a < layout.roofs.length; a++) {
      for (let b = a + 1; b < layout.roofs.length; b++) {
        const ra = layout.roofs[a];
        const rb = layout.roofs[b];
        const overlapX = ra.tx1 <= rb.tx2 && ra.tx2 >= rb.tx1;
        const overlapY = ra.ty1 <= rb.ty2 && ra.ty2 >= rb.ty1;
        assert.equal(overlapX && overlapY, false, `Roofs ${ra.id} and ${rb.id} overlap in ${sz}`);
      }
    }

    // Every building must be spacious (>= 8x8 on 8px grid), have an open 2-tile doorway + clear doorstep, and >= 2 interior items
    for (const roof of layout.roofs) {
      const w = roof.tx2 - roof.tx1 + 1;
      const h = roof.ty2 - roof.ty1 + 1;
      assert.ok(w >= 8 && h >= 8, `Building ${roof.id} too small: ${w}x${h}`);
      assert.ok(roof.doorTx !== undefined && roof.doorTy !== undefined && roof.doorSide !== undefined);

      const expectedDoorWidth = roof.doorWidth ?? 2;
      let doorwayCount = 0;
      for (let ty = roof.ty1; ty <= roof.ty2; ty++) {
        for (let tx = roof.tx1; tx <= roof.tx2; tx++) {
          const isEdge = tx === roof.tx1 || tx === roof.tx2 || ty === roof.ty1 || ty === roof.ty2;
          if (!isEdge) continue;
          if (!structByKey.has(tileKey(tx, ty))) {
            doorwayCount++;
          }
        }
      }
      assert.equal(doorwayCount, expectedDoorWidth, `Building ${roof.id} should have ${expectedDoorWidth}-tile doorway`);

      // All tiles outside the doorway must not be blocked by any solid structure (including multi-tile footprints)
      for (let di = 0; di < expectedDoorWidth; di++) {
        const dtx = roof.doorSide === 'north' || roof.doorSide === 'south' ? roof.doorTx! + di : roof.doorTx!;
        const dty = roof.doorSide === 'east' || roof.doorSide === 'west' ? roof.doorTy! + di : roof.doorTy!;
        const stepTx = roof.doorSide === 'west' ? dtx - 1 : roof.doorSide === 'east' ? dtx + 1 : dtx;
        const stepTy = roof.doorSide === 'north' ? dty - 1 : roof.doorSide === 'south' ? dty + 1 : dty;
        const stepStruct = getStructureAtTileFromMap(structByKey, stepTx, stepTy);
        assert.ok(!stepStruct, `Doorstep (${stepTx},${stepTy}) of ${roof.id} blocked by ${stepStruct?.kind}`);
      }

      let interiorStructs = 0;
      for (let ty = roof.ty1 + 1; ty <= roof.ty2 - 1; ty++) {
        for (let tx = roof.tx1 + 1; tx <= roof.tx2 - 1; tx++) {
          if (structByKey.has(tileKey(tx, ty))) interiorStructs++;
        }
      }
      assert.ok(interiorStructs >= 2, `Building ${roof.id} should be furnished inside`);
    }
  }
});

test('village materialization, fountain/well/bench/signpost interactions, chest looting, and save persistence work seamlessly', () => {
  const sim = createSimulation(null, 424242);
  const villageSite = getWorldSitesInBounds(-1000, -1000, 1000, 1000, sim.worldSeed).find(
    (s) => s.kind === 'village' && s.active,
  )!;
  assert.ok(villageSite);

  // Move player to village plaza (clear of central 2x2 well / 3x2 fountain) to trigger materialization & arrival announcement
  sim.player.x = villageSite.centerTx * TILE_SIZE + TILE_SIZE / 2;
  sim.player.y = (villageSite.centerTy + 2) * TILE_SIZE + TILE_SIZE / 2;
  stepSimulation(sim, 0.016, emptyInput());

  assert.equal(sim.realizedVillageIds.has(villageSite.id), true);
  assert.equal(sim.lastAnnouncedSiteId, villageSite.id);
  assert.ok(sim.villageRoofsById.size >= 2);
  assert.equal(getHudSnapshot(sim).biomeLabel, getVillageName(villageSite));

  // Drink from central village_well or town_fountain restores hunger & hp
  sim.player.hunger = 60;
  sim.player.hp = 80;
  assert.equal(performInteract(sim), 'drank_well');
  assert.ok(sim.player.hunger > 60);
  assert.ok(sim.player.hp > 80);

  // Rotate wood_bench if present in this village
  const bench = Array.from(sim.structuresByTile.values()).find((s) => s.kind === 'wood_bench');
  if (bench) {
    const prevRot = bench.rotation ?? 0;
    sim.player.x = bench.x;
    sim.player.y = bench.y + 12;
    assert.equal(interactAtTile(sim, bench.tx, bench.ty), 'rotated');
    assert.equal(bench.rotation, (prevRot + 1) % 4);
  }

  // Read village signpost directly
  const sign = Array.from(sim.structuresByTile.values()).find((s) => s.kind === 'signpost')!;
  assert.ok(sign);
  sim.player.x = sign.x;
  sim.player.y = sign.y + 12;
  assert.equal(interactAtTile(sim, sign.tx, sign.ty), 'read_sign');

  // Empty a cottage chest, save, and reload -> loot must stay gone without re-spawning
  const villageChest = Array.from(sim.structuresByTile.values()).find(
    (s) => s.kind === 'chest' && s.chestSlots?.some(Boolean),
  )!;
  assert.ok(villageChest);
  const chestKey = tileKey(villageChest.tx, villageChest.ty);
  for (let i = 0; i < villageChest.chestSlots!.length; i++) {
    villageChest.chestSlots![i] = null;
  }

  const savedRaw = serializeSurvivalData(sim);
  const reloaded = createSimulation(savedRaw);
  assert.equal(reloaded.realizedVillageIds.has(villageSite.id), true);
  assert.ok(reloaded.structuresByTile.get(chestKey)?.chestSlots?.every((s) => s === null));

  // Moving reloaded player near village restores roofs for renderer without re-stamping loot
  reloaded.player.x = villageSite.centerTx * TILE_SIZE + TILE_SIZE / 2;
  reloaded.player.y = (villageSite.centerTy + 2) * TILE_SIZE + TILE_SIZE / 2;
  stepSimulation(reloaded, 0.016, emptyInput());
  assert.ok(reloaded.villageRoofsById.size >= 2);
  assert.ok(reloaded.structuresByTile.get(chestKey)?.chestSlots?.every((s) => s === null));
});

test('all 13 temple, ruin, outpost, and shrine variants generate structured layouts, and altar/monolith/windmill interactions persist', () => {
  const specs: Array<{ kind: WorldSite['kind']; variant: SiteVariant; expectEnclosedRoof: boolean }> = [
    { kind: 'temple', variant: 'sun_temple', expectEnclosedRoof: false },
    { kind: 'temple', variant: 'forest_sanctuary', expectEnclosedRoof: true },
    { kind: 'temple', variant: 'crystal_observatory', expectEnclosedRoof: false },
    { kind: 'ruin', variant: 'ruined_keep', expectEnclosedRoof: true },
    { kind: 'ruin', variant: 'ruined_cloister', expectEnclosedRoof: true },
    { kind: 'ruin', variant: 'stone_henge', expectEnclosedRoof: false },
    { kind: 'ruin', variant: 'flash_circle', expectEnclosedRoof: false },
    { kind: 'outpost', variant: 'windmill_farm', expectEnclosedRoof: true },
    { kind: 'outpost', variant: 'watchtower', expectEnclosedRoof: true },
    { kind: 'outpost', variant: 'ranger_cabin', expectEnclosedRoof: true },
    { kind: 'outpost', variant: 'wayside_inn', expectEnclosedRoof: true },
    { kind: 'shrine', variant: 'traveler_shrine', expectEnclosedRoof: false },
    { kind: 'shrine', variant: 'rune_circle', expectEnclosedRoof: false },
    { kind: 'shrine', variant: 'sacred_spring', expectEnclosedRoof: false },
  ];

  for (let i = 0; i < specs.length; i++) {
    const spec = specs[i];
    const site: WorldSite = {
      id: `site:${spec.kind}:${spec.variant}:test`,
      kind: spec.kind,
      regionX: i + 3,
      regionY: -(i + 2),
      centerTx: REGION_SIZE_TILES * (i + 3),
      centerTy: -REGION_SIZE_TILES * (i + 2),
      radiusTiles: spec.kind === 'temple' ? 24 : spec.kind === 'shrine' ? 10 : 18,
      biome: 'mossy_ruins',
      seed: 9000 + i * 131,
      active: true,
      variant: spec.variant,
    };

    const layout = generateSiteLayout(424242, site);
    assert.ok(layout.structures.length >= 6, `Expected structures in ${spec.variant}`);
    assert.ok(layout.floors.length >= 9, `Expected floors in ${spec.variant}`);

    // Unique coordinates
    const structKeys = new Set(layout.structures.map((s) => tileKey(s.tx, s.ty)));
    assert.equal(structKeys.size, layout.structures.length);
    const floorKeys = new Set(layout.floors.map((f) => tileKey(f.tx, f.ty)));
    assert.equal(floorKeys.size, layout.floors.length);

    if (spec.expectEnclosedRoof) {
      assert.ok(layout.roofs.length >= 1, `Expected roof in ${spec.variant}`);
      const structByKey = new Map(layout.structures.map((s) => [tileKey(s.tx, s.ty), s]));
      for (const roof of layout.roofs) {
        const expectedDoorWidth = roof.doorWidth ?? 2;
        let doorwayCount = 0;
        for (let ty = roof.ty1; ty <= roof.ty2; ty++) {
          for (let tx = roof.tx1; tx <= roof.tx2; tx++) {
            const isEdge = tx === roof.tx1 || tx === roof.tx2 || ty === roof.ty1 || ty === roof.ty2;
            if (!isEdge) continue;
            if (!structByKey.has(tileKey(tx, ty))) doorwayCount++;
          }
        }
        assert.equal(doorwayCount, expectedDoorWidth, `Expected ${expectedDoorWidth}-tile open doorway in ${spec.variant}`);
        for (let di = 0; di < expectedDoorWidth; di++) {
          const dtx = roof.doorSide === 'north' || roof.doorSide === 'south' ? roof.doorTx! + di : roof.doorTx!;
          const dty = roof.doorSide === 'east' || roof.doorSide === 'west' ? roof.doorTy! + di : roof.doorTy!;
          const stepTx = roof.doorSide === 'west' ? dtx - 1 : roof.doorSide === 'east' ? dtx + 1 : dtx;
          const stepTy = roof.doorSide === 'north' ? dty - 1 : roof.doorSide === 'south' ? dty + 1 : dty;
          assert.equal(
            getStructureAtTileFromMap(structByKey, stepTx, stepTy),
            null,
            `Doorstep (${stepTx},${stepTy}) blocked in ${spec.variant}`,
          );
        }
      }
    }
  }

  // Test live world materialization of a Temple + Windmill Farm + interactions + save roundtrip
  const sim = createSimulation(null, 424242);
  const allSites = getWorldSitesInBounds(-1200, -1200, 1200, 1200, sim.worldSeed);
  const templeSite = allSites.find((s) => s.kind === 'temple' && s.active)!;
  const windmillSite = allSites.find((s) => s.kind === 'outpost' && s.variant === 'windmill_farm' && s.active)!;
  assert.ok(templeSite, 'Expected an active temple in world bounds');
  assert.ok(windmillSite, 'Expected an active windmill_farm outpost in world bounds');

  // Visit Temple -> triggers materialization, arrival announcement, HUD label, and blessing on altar/monolith
  sim.player.x = templeSite.centerTx * TILE_SIZE + TILE_SIZE / 2;
  sim.player.y = (templeSite.centerTy + 4) * TILE_SIZE + TILE_SIZE / 2;
  stepSimulation(sim, 0.016, emptyInput());
  assert.equal(sim.realizedVillageIds.has(templeSite.id), true);
  assert.equal(sim.lastAnnouncedSiteId, templeSite.id);
  assert.equal(getHudSnapshot(sim).biomeLabel, getWorldSiteName(templeSite));
  assert.ok(
    Array.from(sim.floorsByTile.values()).some((f) => f.kind === 'temple_floor' || f.kind === 'mossy_floor'),
  );

  const shrineFeature = Array.from(sim.structuresByTile.values()).find(
    (s) => s.kind === 'ancient_altar' || s.kind === 'monolith',
  )!;
  assert.ok(shrineFeature);
  sim.player.hp = 70;
  sim.player.hunger = 65;
  sim.player.x = shrineFeature.x;
  sim.player.y = shrineFeature.y + 12;
  assert.equal(interactAtTile(sim, shrineFeature.tx, shrineFeature.ty), 'blessed');
  assert.ok(sim.player.hp > 70);
  assert.ok(sim.player.hunger > 65);

  // Visit Windmill Farm -> test milling 2 wheat into 2 bread
  sim.player.x = windmillSite.centerTx * TILE_SIZE + TILE_SIZE / 2;
  sim.player.y = (windmillSite.centerTy + 4) * TILE_SIZE + TILE_SIZE / 2;
  stepSimulation(sim, 0.016, emptyInput());
  const windmill = Array.from(sim.structuresByTile.values()).find((s) => s.kind === 'windmill')!;
  assert.ok(windmill);
  sim.player.hotbar[3] = null;
  sim.player.hotbar[4] = { itemId: 'wheat', count: 4 };
  sim.player.x = windmill.x;
  sim.player.y = windmill.y + 12;
  assert.equal(interactAtTile(sim, windmill.tx, windmill.ty), 'milled');
  assert.equal(countItemInInventory(sim.player.hotbar, sim.player.backpack, 'wheat'), 2);
  assert.equal(countItemInInventory(sim.player.hotbar, sim.player.backpack, 'bread'), 2);

  // Save & reload preserves temple_floor/mossy_floor and windmill
  const saved = serializeSurvivalData(sim);
  const reloaded = createSimulation(saved);
  assert.ok(reloaded.structuresByTile.get(tileKey(windmill.tx, windmill.ty))?.kind === 'windmill');
  assert.ok(
    Array.from(reloaded.floorsByTile.values()).some((f) => f.kind === 'temple_floor' || f.kind === 'mossy_floor'),
  );
});

test('profiles initialize with 1 starter character & 1 default world, support multiple profiles, and sanitize saves', () => {
  const initial = createDefaultProfilesState();
  assert.equal(initial.characters.length, 1);
  assert.equal(initial.characters[0].id, 'char-1');
  assert.equal(initial.selectedCharacterId, 'char-1');

  assert.equal(initial.worlds.length, 1);
  assert.equal(initial.worlds[0].id, 'world-default');
  assert.equal(initial.worlds[0].seed, DEFAULT_WORLD_SEED);
  assert.equal(initial.selectedWorldId, 'world-default');
  assert.equal(getWorldSaveStorageKey(initial.selectedWorldId), 'pradera_serena_world_world-default');

  // Supports adding extra characters and worlds while updating selection
  const withChar = addCharacterProfile(initial, 'Cazador Nocturno', { shirtColor: '#2d7a4f' });
  assert.equal(withChar.characters.length, 2);
  assert.equal(withChar.characters[1].name, 'Cazador Nocturno');
  assert.equal(withChar.selectedCharacterId, withChar.characters[1].id);

  const withWorld = addWorldProfile(withChar, 'Valle Dorado', 889900);
  assert.equal(withWorld.worlds.length, 2);
  assert.equal(withWorld.worlds[1].name, 'Valle Dorado');
  assert.equal(withWorld.worlds[1].seed, 889900);
  assert.equal(withWorld.selectedWorldId, withWorld.worlds[1].id);

  const roundtripped = parseProfilesState(serializeProfilesState(withWorld));
  assert.equal(roundtripped.characters.length, 2);
  assert.equal(roundtripped.worlds.length, 2);
  assert.equal(roundtripped.selectedCharacterId, withChar.selectedCharacterId);
  assert.equal(roundtripped.selectedWorldId, withWorld.selectedWorldId);

  // Corrupted or empty payloads safely restore starter 1+1 defaults
  const malformed = parseProfilesState('{not-valid-json');
  assert.equal(malformed.characters.length, 1);
  assert.equal(malformed.worlds.length, 1);
});

test('settings and HUD control layouts clamp bounds, persist cleanly, and reset cleanly', () => {
  const defaults = createDefaultSettings();
  assert.equal(defaults.soundEnabled, true);
  assert.equal(defaults.showTouchControls, true);
  assert.deepEqual(defaults.controls.joystick, { x: 40, y: -48, scale: 1.45, opacity: 1 });
  assert.deepEqual(defaults.controls.hotbar, { x: 20, y: 0, scale: 1, opacity: 1 });
  assert.deepEqual(defaults.controls.interactBtn, { x: -70, y: -9, scale: 0.85, opacity: 1 });
  assert.deepEqual(defaults.controls.dashBtn, { x: -30, y: -9, scale: 0.85, opacity: 1 });
  assert.deepEqual(defaults.controls.actionBtn, { x: -84, y: -38, scale: 1.25, opacity: 1 });

  const clamped = clampWidgetLayout({ x: 999, y: -999, scale: 5, opacity: 0.05 });
  assert.deepEqual(clamped, { x: 360, y: -300, scale: 1.6, opacity: 0.35 });

  const modified = {
    ...defaults,
    soundEnabled: false,
    soundVolume: 0.4,
    showTouchControls: false,
    controls: {
      ...defaults.controls,
      hotbar: clampWidgetLayout({ x: 48, y: -64, scale: 1.35, opacity: 0.75 }),
      actionBtn: clampWidgetLayout({ x: -120, y: -40, scale: 0.8, opacity: 0.9 }),
    },
  };

  const parsed = parseGameSettings(serializeGameSettings(modified));
  assert.equal(parsed.soundEnabled, false);
  assert.equal(parsed.soundVolume, 0.4);
  assert.equal(parsed.showTouchControls, false);
  assert.deepEqual(parsed.controls.hotbar, { x: 48, y: -64, scale: 1.35, opacity: 0.75 });
  assert.deepEqual(parsed.controls.actionBtn, { x: -120, y: -40, scale: 0.8, opacity: 0.9 });

  const legacyZero = parseGameSettings(
    JSON.stringify({
      soundEnabled: true,
      soundVolume: 0.85,
      showTouchControls: true,
      controls: {
        joystick: { x: 0, y: 0, scale: 1, opacity: 1 },
        hotbar: { x: 0, y: 0, scale: 1, opacity: 1 },
        interactBtn: { x: 0, y: 0, scale: 1, opacity: 1 },
        dashBtn: { x: 0, y: 0, scale: 1, opacity: 1 },
        actionBtn: { x: 0, y: 0, scale: 1, opacity: 1 },
      },
    }),
  );
  assert.deepEqual(legacyZero.controls, defaults.controls);

  const reset = resetControlLayouts(parsed);
  assert.equal(reset.soundEnabled, false);
  assert.equal(reset.soundVolume, 0.4);
  assert.deepEqual(reset.controls, defaults.controls);
});

test('Phase 1 fauna: settlement/time spawn bias, sheep shearing & regrowth, chicken eggs, boar charge telegraph', () => {
  const sim = createSimulation();
  sim.player.hotbar[4] = null;
  sim.animals.forEach((a) => {
    a.active = false;
  });

  // Settlement bias favors domestic/gentle animals; night bias favors foxes/rabbits
  const settlementKinds = new Set<string>();
  for (let i = 0; i < 40; i++) {
    settlementKinds.add(
      pickAnimalKindForSpawn('mossy_ruins', false, () => (i * 0.6180339) % 1, {
        nearSettlement: true,
        dayProgress: 0.4,
      }),
    );
  }
  assert.ok(settlementKinds.has('chicken') || settlementKinds.has('sheep'));

  // Place fluffy sheep near player -> performInteract shears 2 wool, regrows on new day
  const sheep = initAnimalEntity(sim.animals[0], 901, 'sheep', sim.player.x + 12, sim.player.y, 0);
  assert.equal(performInteract(sim), 'sheared_sheep');
  assert.equal(sheep.sheared, true);
  assert.equal(countItemInInventory(sim.player.hotbar, sim.player.backpack, 'wool'), 2);

  sim.dayNumber += 1;
  advanceFarmCropsForNewDay(sim);
  assert.equal(sheep.sheared, false);

  // Chicken lays egg during daytime when timer hits zero
  const chicken = initAnimalEntity(sim.animals[1], 902, 'chicken', sim.player.x + 80, sim.player.y, 0);
  chicken.eggTimer = 0.01;
  const eggStep = stepAnimalAI(chicken, 0.05, {
    playerX: sim.player.x,
    playerY: sim.player.y,
    heldItemId: null,
    dayProgress: 0.4,
    isBlocked: () => false,
  });
  assert.equal(eggStep.laidEgg, true);

  // Boar crowded within < 25px initiates territorial windup charge even unprovoked
  const boar = initAnimalEntity(sim.animals[2], 903, 'boar', sim.player.x + 16, sim.player.y, 0);
  stepAnimalAI(boar, 0.05, {
    playerX: sim.player.x,
    playerY: sim.player.y,
    heldItemId: null,
    dayProgress: 0.4,
    isBlocked: () => false,
  });
  assert.equal(boar.state, 'windup');
});

test('Phase 1 fox guiding: feeding berries sends fox toward nearby chest or berry bush', () => {
  const sim = createSimulation();
  sim.animals.forEach((a) => {
    a.active = false;
  });
  sim.player.hotbar[4] = { itemId: 'berry', count: 2 };

  // Place a chest 90px east so the fox locks onto it deterministically
  const chestTx = Math.floor((sim.player.x + 90) / TILE_SIZE);
  const chestTy = Math.floor(sim.player.y / TILE_SIZE);
  sim.player.hotbar[3] = { itemId: 'chest', count: 1 };
  selectHotbarSlot(sim, 3);
  sim.player.x = (chestTx - 1) * TILE_SIZE;
  stepSimulation(sim, 0.016, emptyInput({ actionJustPressed: true, placeTile: { tx: chestTx, ty: chestTy } }));

  sim.player.x = 0;
  sim.player.y = 12;
  const fox = initAnimalEntity(sim.animals[0], 910, 'fox', sim.player.x + 14, sim.player.y, Math.PI);
  assert.equal(performInteract(sim), 'fed_fox');
  assert.equal(fox.state, 'guide');
  assert.equal(countItemInInventory(sim.player.hotbar, sim.player.backpack, 'berry'), 1);

  const startX = fox.x;
  stepSimulation(sim, 0.05, emptyInput());
  assert.ok(fox.x > startX);
});

test('Phase 1 beehive gentle harvest, traveler backpack 15 slots, and campfire nature recipes', () => {
  const sim = createSimulation();
  sim.player.hotbar[4] = null;
  assert.equal(sim.player.backpack.length, 0);
  assert.equal(getHudSnapshot(sim).backpackUnlocked, false);

  // Place an oak tree with ready beehive right next to player and harvest gently via performInteract
  const tx = 1;
  const ty = 1;
  const key = tileKey(tx, ty);
  sim.treesByTile.set(key, {
    id: `tree:${tx},${ty}`,
    tx,
    ty,
    x: tx * TILE_SIZE + TILE_SIZE / 2,
    y: ty * TILE_SIZE + TILE_SIZE / 2,
    species: 'oak',
    hp: 36,
    maxHp: 36,
    chopped: false,
    regrowTimer: 0,
    shakeTimer: 0,
    hitFlash: 0,
    hasBeehive: true,
  });
  sim.player.x = tx * TILE_SIZE + TILE_SIZE / 2;
  sim.player.y = ty * TILE_SIZE + 14;

  assert.equal(performInteract(sim), 'harvested_honey');
  assert.equal(countItemInInventory(sim.player.hotbar, sim.player.backpack, 'honey'), 1);
  assert.equal(sim.treesByTile.get(key)!.hp, 36); // Tree undamaged

  // Craft traveler_backpack (5 leather + 6 fiber + 3 cloth + 2 copper_ingot) -> unlocks 15 personal slots
  sim.player.hotbar = [
    { itemId: 'leather', count: 5 },
    { itemId: 'fiber', count: 6 },
    { itemId: 'cloth', count: 3 },
    { itemId: 'copper_ingot', count: 2 },
    null,
  ];
  assert.equal(tryCraftById(sim, 'traveler_backpack'), true);
  assert.equal(sim.player.backpack.length, 15);
  assert.equal(getHudSnapshot(sim).backpackUnlocked, true);

  // Campfire recipes: fried_egg, honey_bread, mushroom_stew (near starter campfire at -3,-2)
  sim.player.x = -16;
  sim.player.y = 4;
  sim.player.hotbar = [
    { itemId: 'egg', count: 1 },
    { itemId: 'bread', count: 1 },
    { itemId: 'honey', count: 1 },
    { itemId: 'mushroom', count: 2 },
    { itemId: 'carrot', count: 1 },
  ];
  assert.equal(tryCraftById(sim, 'fried_egg'), true);
  assert.equal(tryCraftById(sim, 'honey_bread'), true);
  assert.equal(tryCraftById(sim, 'mushroom_stew'), true);
  assert.equal(countItemInInventory(sim.player.hotbar, sim.player.backpack, 'fried_egg'), 1);
  assert.equal(countItemInInventory(sim.player.hotbar, sim.player.backpack, 'honey_bread'), 1);
  assert.equal(countItemInInventory(sim.player.hotbar, sim.player.backpack, 'mushroom_stew'), 1);
});

test('Phase 1 fishing rod crafting, water casting, bite reeling, and campfire fish cooking', () => {
  const sim = createSimulation(null, 424242);
  // Find any nearby water tile around the world
  let waterTile: { tx: number; ty: number } | null = null;
  outer: for (let ty = -90; ty <= 90; ty++) {
    for (let tx = -90; tx <= 90; tx++) {
      const info = getTileInfo(tx, ty, sim.worldSeed, sim.worldGenConfig);
      if (
        info.terrain === 'water' &&
        getTileInfo(tx - 1, ty, sim.worldSeed, sim.worldGenConfig).terrain === 'grass'
      ) {
        waterTile = { tx, ty };
        break outer;
      }
    }
  }
  assert.ok(waterTile);

  // Craft fishing_rod (4 wood + 5 fiber)
  sim.player.hotbar = [
    { itemId: 'wood', count: 4 },
    { itemId: 'fiber', count: 5 },
    null,
    null,
    null,
  ];
  assert.equal(tryCraftById(sim, 'fishing_rod'), true);
  assert.equal(countItemInInventory(sim.player.hotbar, sim.player.backpack, 'fishing_rod'), 1);
  const rodIdx = sim.player.hotbar.findIndex((s) => s?.itemId === 'fishing_rod');
  selectHotbarSlot(sim, rodIdx);

  // Stand on the grass bank facing east toward waterTile
  sim.player.x = (waterTile!.tx - 1) * TILE_SIZE + TILE_SIZE / 2;
  sim.player.y = waterTile!.ty * TILE_SIZE + TILE_SIZE / 2;
  sim.player.facingAngle = 0;

  stepSimulation(sim, 0.016, emptyInput({ actionJustPressed: true, placeTile: waterTile }));
  assert.ok(sim.fishing?.active);

  // Advance until bite triggers
  sim.fishing!.timer = 0.02;
  const biteEvents = stepSimulation(sim, 0.05, emptyInput());
  assert.equal(biteEvents.fishBite, true);
  assert.ok(sim.fishing!.biteWindow > 0);

  // Reel in during bite window -> catches a valid surface item
  const catchEvents = stepSimulation(sim, 0.016, emptyInput({ actionJustPressed: true }));
  assert.equal(catchEvents.fishCaught, true);
  assert.equal(sim.fishing, null);
  const validSurfaceCatches: ItemId[] = ['raw_fish', 'river_trout', 'golden_carp', 'treasure_crate', 'old_boot'];
  const totalCaught = validSurfaceCatches.reduce(
    (sum, id) => sum + countItemInInventory(sim.player.hotbar, sim.player.backpack, id),
    0,
  );
  assert.ok(totalCaught >= 1, 'Expected at least 1 caught item in inventory');

  // Ensure raw_fish is present, then quick-cook at camp campfire (-3, -2)
  sim.player.hotbar[1] = { itemId: 'raw_fish', count: 1 };
  sim.player.x = -16;
  sim.player.y = 4;
  assert.equal(performInteract(sim), 'cooked');
  assert.equal(countItemInInventory(sim.player.hotbar, sim.player.backpack, 'cooked_fish'), 1);
});

test('Phase 1 cave ecosystem: glow_mushroom spawns in mines and cave_beetle scuttles safely inside caverns', () => {
  const sim = createSimulation();
  sim.player.hotbar[4] = null;
  const mineSite = getWorldSitesInBounds(-120, -120, 120, 120, sim.worldSeed, sim.worldGenConfig).find(
    (s) => s.kind === 'mine' && s.active,
  )!;
  assert.ok(mineSite);
  assert.equal(enterMineSite(sim, mineSite), true);
  assert.equal(sim.activeZone, 'mine');

  // Verify luminous mushrooms are generated on mine layout and loaded into tuftsByTile
  const mushrooms: Array<{ tx: number; ty: number; x: number; y: number }> = [];
  for (const list of sim.tuftsByTile.values()) {
    for (const t of list) {
      if (t.kind === 'glow_mushroom' && !t.isCut) mushrooms.push(t);
    }
  }
  assert.ok(mushrooms.length > 0);

  const m = mushrooms[0];
  sim.player.x = m.x;
  sim.player.y = m.y;
  assert.equal(performInteract(sim), 'harvested');
  assert.equal(countItemInInventory(sim.player.hotbar, sim.player.backpack, 'glow_mushroom'), 1);

  // Step a cave_beetle inside mine -> stays on walkable cave_floor tiles
  const beetle = sim.microCritters[0];
  beetle.active = true;
  beetle.id = 999;
  beetle.kind = 'cave_beetle';
  beetle.x = sim.player.x;
  beetle.y = sim.player.y;
  beetle.vx = 18;
  beetle.vy = 0;
  beetle.life = 10;
  stepMicroCritter(
    beetle,
    0.05,
    sim.player.x,
    sim.player.y,
    sim.dayProgress,
    () => false,
    () => 0.5,
    (wx, wy) => !isSimPointBlocked(sim, wx, wy),
  );
  assert.equal(beetle.active, true);
  assert.equal(isSimPointBlocked(sim, beetle.x, beetle.y), false);
});

test('Phase 1 dynamic weather: dawn increases morning mist frequency and rain waters crops cleanly', () => {
  // Dawn phase (0.05) should pick mist markedly more often than midday (0.45)
  let dawnMistCount = 0;
  let noonMistCount = 0;
  for (let i = 0; i < 60; i++) {
    const r = (i * 0.6180339887) % 1;
    if (pickNextWeather('clear', 'dawn_meadow', () => r, 0.05).weather === 'mist') dawnMistCount += 1;
    if (pickNextWeather('clear', 'dawn_meadow', () => r, 0.45).weather === 'mist') noonMistCount += 1;
  }
  assert.ok(dawnMistCount > noonMistCount);

  // Rain automatically waters planted crops over time
  const sim = createSimulation();
  sim.weather = 'rain';
  sim.weatherTimer = 40;
  const tx = 2;
  const ty = 2;
  assert.equal(tillTileWithHoe(sim, tx, ty), true);
  assert.equal(plantSeedOnTile(sim, tx, ty, 'wheat'), true);
  const plot = sim.farmPlotsByTile.get(tileKey(tx, ty))!;
  assert.equal(plot.stage, 0);
  plot.rainBonusProgress = 17.98;
  stepSimulation(sim, 0.05, emptyInput());
  assert.equal(plot.stage, 1);
});

test('8x8 grid proportions: structure footprints honor scale/rotation, prevent overlap, keep torches non-blocking, and support non-anchor tile lookups', () => {
  assert.deepEqual(getStructureFootprint('wood_wall'), { w: 1, h: 1 });
  assert.deepEqual(getStructureFootprint('torch'), { w: 1, h: 1 });
  assert.deepEqual(getStructureFootprint('chest'), { w: 2, h: 1 });
  assert.deepEqual(getStructureFootprint('workbench', 0), { w: 2, h: 1 });
  assert.deepEqual(getStructureFootprint('workbench', 1), { w: 1, h: 2 });
  assert.deepEqual(getStructureFootprint('cozy_bed', 0), { w: 1, h: 2 });
  assert.deepEqual(getStructureFootprint('cozy_bed', 1), { w: 2, h: 1 });
  assert.deepEqual(getStructureFootprint('wood_table'), { w: 2, h: 2 });
  assert.deepEqual(getStructureFootprint('market_stall'), { w: 3, h: 2 });
  assert.deepEqual(getStructureFootprint('town_fountain'), { w: 3, h: 2 });

  const sim = createSimulation();
  sim.player.x = 0;
  sim.player.y = 12;
  sim.player.hotbar[0] = { itemId: 'wood_table', count: 2 };
  sim.player.hotbar[1] = { itemId: 'torch', count: 2 };
  sim.player.hotbar[2] = { itemId: 'wood_wall', count: 2 };

  // Place 2x2 wood_table at (2, 0) -> covers (2,0), (3,0), (2,1), (3,1)
  selectHotbarSlot(sim, 0);
  stepSimulation(sim, 0.016, emptyInput({ actionJustPressed: true, placeTile: { tx: 2, ty: 0 } }));
  assert.equal(sim.structuresByTile.get(tileKey(2, 0))?.kind, 'wood_table');
  assert.equal(getStructureAtSimTile(sim, 3, 1)?.kind, 'wood_table');

  // Trying to place a 1x1 wood_wall onto non-anchor covered tile (3, 1) must be rejected
  selectHotbarSlot(sim, 2);
  assert.equal(getPlacementTarget(sim, { tx: 3, ty: 1 }).valid, false);
  // Also trying to place 2x2 wood_table at (1, 0) overlaps (2, 0) -> must be rejected
  selectHotbarSlot(sim, 0);
  assert.equal(getPlacementTarget(sim, { tx: 1, ty: 0 }).valid, false);

  // Place slender 1x1 torch right next to table at (1, 0) -> valid and non-blocking
  selectHotbarSlot(sim, 1);
  assert.equal(getPlacementTarget(sim, { tx: 1, ty: 0 }).valid, true);
  stepSimulation(sim, 0.016, emptyInput({ actionJustPressed: true, placeTile: { tx: 1, ty: 0 } }));
  assert.equal(sim.structuresByTile.get(tileKey(1, 0))?.kind, 'torch');
  assert.equal(isPointBlocked(1 * TILE_SIZE + TILE_SIZE / 2, TILE_SIZE / 2, sim.structuresByTile), false);
  // Table sub-tiles are solid/blocking
  assert.equal(isPointBlocked(3 * TILE_SIZE + TILE_SIZE / 2, 1 * TILE_SIZE + TILE_SIZE / 2, sim.structuresByTile), true);
});

test('Phase 2 juice & dash: hit-stop pauses sim briefly while shake decays, and dash grants burst + i-frames + cooldown', () => {
  const sim = createSimulation(null, 424242);
  sim.player.x = 0;
  sim.player.y = 12;
  sim.player.facingAngle = 0;

  // Dash fires once, emits audio event, activates invuln & afterimages, and blocks immediate re-dash on cooldown
  const dashStartX = sim.player.x;
  const dashEv = stepSimulation(sim, 0.02, emptyInput({ moveX: 1, dashJustPressed: true }));
  assert.equal(dashEv.dashed, true);
  assert.ok(sim.player.dashTimer > 0);
  assert.ok(sim.player.dashCooldown > 0.7);
  assert.ok(sim.player.invulnTimer >= 0.2);
  assert.ok(sim.player.x > dashStartX + 3);
  assert.ok(sim.dashAfterimages.some((g) => g.active));

  const blockedDashEv = stepSimulation(sim, 0.02, emptyInput({ moveX: 1, dashJustPressed: true }));
  assert.equal(blockedDashEv.dashed, false);

  // Wait for dash cooldown to expire
  for (let i = 0; i < 48; i++) stepSimulation(sim, 0.02, emptyInput());
  assert.equal(sim.player.dashCooldown, 0);

  // Hitting/felling a tree triggers hit-stop and screen shake, and hit-stop decays on next frame
  const tx = Math.floor((sim.player.x + 14) / TILE_SIZE);
  const ty = Math.floor(sim.player.y / TILE_SIZE);
  sim.treesByTile.set(tileKey(tx, ty), {
    id: `tree:${tx},${ty}`,
    tx,
    ty,
    x: sim.player.x + 14,
    y: sim.player.y,
    species: 'oak',
    hp: 8,
    maxHp: 36,
    chopped: false,
    regrowTimer: 0,
    shakeTimer: 0,
    hitFlash: 0,
  });
  selectHotbarSlot(sim, 0); // wood_axe
  stepSimulation(sim, 0.016, emptyInput({ actionJustPressed: true }));
  let felled = false;
  for (let i = 0; i < 20; i++) {
    const ev = stepSimulation(sim, 0.016, emptyInput());
    if (ev.treeFelled) {
      felled = true;
      break;
    }
  }
  assert.equal(felled, true);
  assert.ok(sim.hitStopTimer > 0);
  assert.ok(sim.screenShakeTimer > 0);

  const shakeBefore = sim.screenShakeTimer;
  stepSimulation(sim, 0.02, emptyInput({ moveX: 1 }));
  assert.ok(sim.screenShakeTimer < shakeBefore);
});

test('Phase 2 combat & food buffs: enemy windup, knockback, and food might/speed/regen buffs persist & apply', () => {
  const sim = createSimulation(null, 424242);
  sim.player.x = 0;
  sim.player.y = 12;
  sim.player.hp = 60;
  sim.player.hunger = 60;
  sim.player.hotbar = [
    { itemId: 'wood_sword', count: 1 },
    { itemId: 'cooked_meat', count: 1 }, // might (+35% dmg)
    { itemId: 'honey_bread', count: 1 }, // speed (+25% speed)
    { itemId: 'mushroom_stew', count: 1 }, // regen (+2.4 HP/s)
    null,
  ];

  // Baseline walk distance without speed buff
  const baseStartX = sim.player.x;
  stepSimulation(sim, 0.05, emptyInput({ moveX: 1 }));
  const baseDeltaX = sim.player.x - baseStartX;

  // Eat food buffs
  assert.equal(tryConsumeFoodFromSlot(sim, 'hotbar', 1), true);
  assert.equal(tryConsumeFoodFromSlot(sim, 'hotbar', 2), true);
  assert.equal(tryConsumeFoodFromSlot(sim, 'hotbar', 3), true);
  assert.equal(sim.player.activeBuffs.length, 3);

  sim.player.hp = 50;
  const buffedStartX = sim.player.x;
  const hpBeforeRegen = sim.player.hp;
  stepSimulation(sim, 0.05, emptyInput({ moveX: 1 }));
  const buffedDeltaX = sim.player.x - buffedStartX;
  assert.ok(buffedDeltaX > baseDeltaX * 1.15);
  assert.ok(sim.player.hp > hpBeforeRegen);

  // Enemy close in front enters windup telegraph, and sword hit knocks it back with combo count
  const m = sim.monsters[0];
  m.active = true;
  m.kind = 'slime';
  m.state = 'chase';
  m.x = sim.player.x + 12;
  m.y = sim.player.y;
  m.hp = 40;
  m.maxHp = 40;
  sim.player.facingAngle = 0;
  selectHotbarSlot(sim, 0);

  stepSimulation(sim, 0.02, emptyInput({ actionJustPressed: true }));
  let sawHit = false;
  for (let i = 0; i < 16; i++) {
    const ev = stepSimulation(sim, 0.02, emptyInput());
    if (ev.monsterHit) {
      sawHit = true;
      assert.ok(ev.hitComboCount >= 1);
    }
  }
  assert.equal(sawHit, true);
  assert.ok(m.x > sim.player.x + 12); // knockback pushed monster away

  // Save & load preserves active buffs
  const loaded = createSimulation(serializeSurvivalData(sim));
  assert.equal(loaded.player.activeBuffs.length, 3);
});

test('Phase 2 progressive recipes, Camp Journal (<=3 goals), and procedural layered character parts', () => {
  const sim = createSimulation(null, 424242);

  // Advanced copper/iron recipes start locked until key ores/ingots are discovered
  const workbenchRecipe = CRAFTING_RECIPES.find((r) => r.id === 'workbench')!;
  const copperPickRecipe = CRAFTING_RECIPES.find((r) => r.id === 'copper_pick')!;
  const ironSwordRecipe = CRAFTING_RECIPES.find((r) => r.id === 'iron_sword')!;
  assert.equal(isRecipeUnlocked(workbenchRecipe, sim.discoveredItems), true);
  assert.equal(isRecipeUnlocked(copperPickRecipe, sim.discoveredItems), false);
  assert.equal(isRecipeUnlocked(ironSwordRecipe, sim.discoveredItems), false);

  // Discovering copper_ore unlocks copper_ingot & copper_pick and sets recipe unlock toast
  sim.player.hotbar[4] = { itemId: 'copper_ore', count: 1 };
  stepSimulation(sim, 0.02, emptyInput());
  assert.equal(sim.unlockedRecipeIds.has('copper_ingot'), true);
  assert.equal(sim.unlockedRecipeIds.has('copper_pick'), true);
  assert.ok(getHudSnapshot(sim).recentRecipeUnlock !== null);

  // Camp journal caps at max 3 parallel objectives and updates dynamically
  const hud = getHudSnapshot(sim);
  assert.ok(hud.objectives.length >= 1 && hud.objectives.length <= 3);

  // Save/load preserves unlocked recipes
  const reloaded = createSimulation(serializeSurvivalData(sim));
  assert.equal(reloaded.unlockedRecipeIds.has('copper_pick'), true);

  // Procedural layered character resolves appearance + armor + backpack variants cleanly
  const starterParts = resolvePlayerVisualParts(sim.playerAppearance, false);
  assert.equal(starterParts.equipment.backpack, false);
  assert.equal(starterParts.shirtColor, sim.playerAppearance.shirtColor);

  const armoredParts = resolvePlayerVisualParts(sim.playerAppearance, true, {
    head: 'iron_helm',
    chest: 'iron_plate',
    boots: 'iron_greaves',
  });
  assert.equal(armoredParts.equipment.backpack, true);
  assert.notEqual(armoredParts.shirtColor, sim.playerAppearance.shirtColor);
  assert.notEqual(armoredParts.hatColor, sim.playerAppearance.hatColor);
});

test('single-block pickaxe precision preserves neighboring walls and floors, while hammer lifts one floor tile cleanly', () => {
  const sim = createSimulation(null, 424242);
  sim.player.x = TILE_SIZE * 0.5;
  sim.player.y = TILE_SIZE * 0.5;
  sim.player.facingAngle = 0;

  // Craft wood_hammer by hand (3 wood + 2 stone)
  sim.player.hotbar = [
    { itemId: 'wood_pick', count: 1 },
    { itemId: 'wood', count: 3 },
    { itemId: 'stone', count: 2 },
    { itemId: 'wood_wall', count: 3 },
    { itemId: 'wood_floor', count: 3 },
  ];
  assert.equal(tryCraftById(sim, 'wood_hammer'), true);
  assert.equal(countItemInInventory(sim.player.hotbar, sim.player.backpack, 'wood_hammer'), 1);
  const hammerIdx = sim.player.hotbar.findIndex((s) => s?.itemId === 'wood_hammer');
  assert.ok(hammerIdx >= 0);

  // Place 3 adjacent floor tiles at (2,0), (2,1), (2,2) and 2 adjacent walls at (2,0) & (2,1)
  selectHotbarSlot(sim, 4); // wood_floor
  stepSimulation(sim, 0.016, emptyInput({ actionJustPressed: true, placeTile: { tx: 2, ty: 0 } }));
  stepSimulation(sim, 0.016, emptyInput({ actionJustPressed: true, placeTile: { tx: 2, ty: 1 } }));
  stepSimulation(sim, 0.016, emptyInput({ actionJustPressed: true, placeTile: { tx: 2, ty: 2 } }));
  assert.equal(sim.floorsByTile.get(tileKey(2, 0))?.kind, 'wood_floor');
  assert.equal(sim.floorsByTile.get(tileKey(2, 1))?.kind, 'wood_floor');
  assert.equal(sim.floorsByTile.get(tileKey(2, 2))?.kind, 'wood_floor');

  selectHotbarSlot(sim, 3); // wood_wall
  stepSimulation(sim, 0.016, emptyInput({ actionJustPressed: true, placeTile: { tx: 2, ty: 0 } }));
  stepSimulation(sim, 0.016, emptyInput({ actionJustPressed: true, placeTile: { tx: 2, ty: 1 } }));
  const wall0 = sim.structuresByTile.get(tileKey(2, 0))!;
  const wall1 = sim.structuresByTile.get(tileKey(2, 1))!;
  assert.ok(wall0 && wall1);
  const wall1InitialHp = wall1.hp;

  // Target ONLY wall0 at (2,0) with wood_pick -> breaks wall0 after enough swings, leaves wall1 untouched at full HP, and NEVER breaks wood_floor
  wall0.hp = 12;
  selectHotbarSlot(sim, 0); // wood_pick
  stepSimulation(sim, 0.016, emptyInput({ actionJustPressed: true, placeTile: { tx: 2, ty: 0 } }));
  for (let i = 0; i < 20; i++) stepSimulation(sim, 0.02, emptyInput());
  assert.equal(sim.structuresByTile.has(tileKey(2, 0)), false);
  assert.equal(sim.structuresByTile.get(tileKey(2, 1))?.hp, wall1InitialHp);
  assert.equal(sim.floorsByTile.get(tileKey(2, 0))?.kind, 'wood_floor');

  // Swing pickaxe directly at exposed floor tile (2,0) -> floor MUST remain intact (hammer-only removal)
  for (let i = 0; i < 25; i++) stepSimulation(sim, 0.02, emptyInput());
  stepSimulation(sim, 0.016, emptyInput({ actionJustPressed: true, placeTile: { tx: 2, ty: 0 } }));
  for (let i = 0; i < 20; i++) stepSimulation(sim, 0.02, emptyInput());
  assert.equal(sim.floorsByTile.get(tileKey(2, 0))?.kind, 'wood_floor');

  // Switch to wood_hammer -> removes ONLY targeted floor (2,0) cleanly, leaves (2,2) floor and (2,1) wall intact
  for (let i = 0; i < 25; i++) stepSimulation(sim, 0.02, emptyInput());
  selectHotbarSlot(sim, hammerIdx);
  stepSimulation(sim, 0.016, emptyInput({ actionJustPressed: true, placeTile: { tx: 2, ty: 0 } }));
  for (let i = 0; i < 20; i++) stepSimulation(sim, 0.02, emptyInput());
  assert.equal(sim.floorsByTile.has(tileKey(2, 0)), false);
  assert.equal(sim.floorsByTile.get(tileKey(2, 2))?.kind, 'wood_floor');
  assert.equal(sim.structuresByTile.get(tileKey(2, 1))?.hp, wall1InitialHp);

  // Hammering tile with wall (2,1) leaves the wall undamaged (does not break walls)
  for (let i = 0; i < 25; i++) stepSimulation(sim, 0.02, emptyInput());
  stepSimulation(sim, 0.016, emptyInput({ actionJustPressed: true, placeTile: { tx: 2, ty: 1 } }));
  for (let i = 0; i < 20; i++) stepSimulation(sim, 0.02, emptyInput());
  assert.equal(sim.structuresByTile.get(tileKey(2, 1))?.hp, wall1InitialHp);
});

test('Terraria-style Smart Cursor auto-bridges wall/floor gaps and respects manual toggle + out-of-range checks', () => {
  const sim = createSimulation(null, 424242);
  sim.player.x = TILE_SIZE * 0.5;
  sim.player.y = TILE_SIZE * 0.5;
  sim.player.facingAngle = 0; // facing east (2,0)
  assert.equal(sim.smartCursor, true);
  assert.equal(getHudSnapshot(sim).smartCursor, true);

  sim.player.hotbar = [
    { itemId: 'wood_wall', count: 6 },
    { itemId: 'wood_floor', count: 6 },
    { itemId: 'wood_hammer', count: 1 },
    { itemId: 'wood_pick', count: 1 },
    null,
  ];

  // Build two walls leaving a 1-tile gap at (2, -1): walls at (1, -1) and (3, -1)
  selectHotbarSlot(sim, 0);
  stepSimulation(sim, 0.016, emptyInput({ actionJustPressed: true, placeTile: { tx: 1, ty: -1 } }));
  stepSimulation(sim, 0.016, emptyInput({ actionJustPressed: true, placeTile: { tx: 3, ty: -1 } }));
  assert.equal(sim.structuresByTile.get(tileKey(1, -1))?.kind, 'wood_wall');
  assert.equal(sim.structuresByTile.get(tileKey(3, -1))?.kind, 'wood_wall');

  // With Smart Cursor ON and overrideTile = null (joystick/Space action), wall placement snaps to bridge the gap at (2, -1)
  const wallPreview = getActionTargetPreview(sim, null);
  assert.ok(wallPreview && wallPreview.mode === 'place' && wallPreview.valid);
  assert.equal(wallPreview.tx, 2);
  assert.equal(wallPreview.ty, -1);
  assert.equal(wallPreview.smartSnapped, true);

  // Place without overrideTile -> fills the gap automatically
  stepSimulation(sim, 0.016, emptyInput({ actionJustPressed: true }));
  assert.equal(sim.structuresByTile.get(tileKey(2, -1))?.kind, 'wood_wall');

  // Floor Smart Cursor: place floors at (2, 1) and (2, 2), verify hammer auto-aims at nearby floor when overrideTile = null
  selectHotbarSlot(sim, 1);
  stepSimulation(sim, 0.016, emptyInput({ actionJustPressed: true, placeTile: { tx: 2, ty: 1 } }));
  stepSimulation(sim, 0.016, emptyInput({ actionJustPressed: true, placeTile: { tx: 2, ty: 2 } }));
  selectHotbarSlot(sim, 2); // wood_hammer
  const hammerPreview = getActionTargetPreview(sim, null);
  assert.ok(hammerPreview && hammerPreview.mode === 'hammer_floor' && hammerPreview.valid);
  assert.equal(hammerPreview.tx, 2);

  // Toggle Smart Cursor OFF -> manual placement ignores smart gap bridging & persists in save roundtrip
  assert.equal(toggleSmartCursor(sim), false);
  assert.equal(getHudSnapshot(sim).smartCursor, false);
  selectHotbarSlot(sim, 0);
  const manualTarget = getPlacementTarget(sim, null);
  // Facing east from (0,0) with reach -> snaps to tile along facing angle rather than (2,-1) wall line
  assert.notEqual(manualTarget.tx === 2 && manualTarget.ty === -1, true);

  // Explicit out-of-range click must remain invalid regardless of Smart Cursor
  toggleSmartCursor(sim); // ON
  const outOfRange = getPlacementTarget(sim, { tx: 25, ty: 25 });
  assert.equal(outOfRange.inRange, false);
  assert.equal(outOfRange.valid, false);

  const reloaded = createSimulation(serializeSurvivalData(sim));
  assert.equal(reloaded.smartCursor, true);
  toggleSmartCursor(reloaded);
  const reloadedManual = createSimulation(serializeSurvivalData(reloaded));
  assert.equal(reloadedManual.smartCursor, false);
});

test('world overhaul: water is scarce & navigable, biomes span wide scales with native tree species, and vegetation clusters organically', () => {
  const seeds = [424242, 777888];
  for (const seed of seeds) {
    let totalSampled = 0;
    let waterSampled = 0;
    let grassSampled = 0;
    let bareGrassSampled = 0;
    for (let tx = -180; tx <= 180; tx += 3) {
      for (let ty = -180; ty <= 180; ty += 3) {
        totalSampled++;
        const info = getTileInfo(tx, ty, seed);
        if (info.terrain === 'water') waterSampled++;
        if (info.terrain === 'grass') {
          grassSampled++;
          const tufts = generateTuftsForTile(tx, ty, seed);
          if (tufts.length === 0) bareGrassSampled++;
        }
      }
    }
    const waterShare = waterSampled / totalSampled;
    assert.ok(waterShare > 0.004 && waterShare < 0.11, `Expected restrained water 0.4%-11% for seed ${seed}, got ${(waterShare * 100).toFixed(2)}%`);
    const openMeadowShare = bareGrassSampled / Math.max(1, grassSampled);
    assert.ok(openMeadowShare >= 0.45, `Expected open breathable meadows (>=45% bare grass tiles), got ${(openMeadowShare * 100).toFixed(1)}%`);
  }

  // Wide macro biomes & biome-distinct native tree species across [-480..480]
  const seenBiomes = new Set<string>();
  const speciesByBiome = new Map<string, Set<string>>();
  for (let tx = -480; tx <= 480; tx += 4) {
    for (let ty = -480; ty <= 480; ty += 4) {
      const b = getBiomeAt(tx, ty, 424242);
      seenBiomes.add(b);
      const tree = generateTreeForTile(tx, ty, 424242);
      if (tree) {
        if (!speciesByBiome.has(b)) speciesByBiome.set(b, new Set());
        speciesByBiome.get(b)!.add(tree.species);
      }
    }
  }
  assert.equal(seenBiomes.size, 8, `Expected all 8 macro biomes in [-480..480], got ${Array.from(seenBiomes).join(',')}`);
  assert.ok(speciesByBiome.get('mossy_ruins')?.has('pine'), 'Expected pine trees in mossy_ruins');
  assert.ok(speciesByBiome.get('twilight_garden')?.has('blossom'), 'Expected blossom trees in twilight_garden');
  assert.ok(speciesByBiome.get('golden_terrace')?.has('cypress'), 'Expected cypress trees in golden_terrace');
  assert.ok(speciesByBiome.get('autumn_maple')?.has('maple'), 'Expected maple trees in autumn_maple');
  assert.ok(speciesByBiome.get('frost_pine')?.has('frost_pine'), 'Expected frost_pine trees in frost_pine');
  assert.ok(speciesByBiome.get('misty_fen')?.has('willow'), 'Expected willow trees in misty_fen');
  assert.ok(speciesByBiome.get('red_canyon')?.has('palm'), 'Expected palm trees in red_canyon');
});

test('micro-POIs generate deterministically across all 7 archetypes, keep roads clear, and materialize cleanly in simulation', () => {
  const pois = getMicroPoisInBounds(-420, -420, 420, 420, 424242);
  assert.ok(pois.length >= 12, `Expected >=12 Micro-POIs in [-420..420], got ${pois.length}`);
  const seenKinds = new Set<MicroPoiKind>();
  for (const poi of pois) {
    seenKinds.add(poi.kind);
    // Must not overlap macro sites or sit directly on road centerlines
    assert.equal(getSiteReservationAt(poi.centerTx, poi.centerTy, 424242), null);
    assert.equal(isPathTile(poi.centerTx, poi.centerTy, 424242), false);
    const layout = generateMicroPoiLayout(424242, poi);
    assert.ok(layout.structures.length > 0 || layout.tufts.length > 0);
    assert.ok(getMicroPoiTitle(poi).length > 3);
  }
  assert.ok(seenKinds.size >= 5, `Expected varied Micro-POI kinds, got ${Array.from(seenKinds).join(',')}`);

  // Verify every MicroPoiKind builds a complete non-empty layout
  const allKinds: MicroPoiKind[] = [
    'fairy_ring',
    'traveler_camp',
    'quarry_outcrop',
    'apiary_grove',
    'roadside_waystone',
    'abandoned_ruin',
    'lakeside_pier',
  ];
  for (let i = 0; i < allKinds.length; i++) {
    const kind = allKinds[i];
    const layout = generateMicroPoiLayout(424242, {
      id: `mpoi:test:${kind}`,
      kind,
      cellX: i + 1,
      cellY: i + 1,
      centerTx: 120 + i * 20,
      centerTy: 120 + i * 20,
      radiusTiles: 4,
      biome: kind === 'fairy_ring' ? 'twilight_garden' : kind === 'abandoned_ruin' ? 'mossy_ruins' : 'dawn_meadow',
      seed: 9001 + i * 37,
    });
    assert.ok(layout.structures.length + layout.tufts.length + layout.stones.length + layout.trees.length >= 4);
  }

  // Materialize a traveler_camp / chest-bearing Micro-POI in simulation and check persistence + HUD label
  const targetPoi = pois.find((p) => {
    const l = generateMicroPoiLayout(424242, p);
    return l.structures.some((s) => s.kind === 'chest');
  });
  assert.ok(targetPoi, 'Expected at least one chest-bearing Micro-POI');

  const sim = createSimulation(null, 424242);
  sim.player.x = targetPoi!.centerTx * TILE_SIZE + TILE_SIZE / 2;
  sim.player.y = targetPoi!.centerTy * TILE_SIZE + TILE_SIZE / 2;
  ensureVisibleTiles(sim, true);
  assert.equal(sim.realizedVillageIds.has(targetPoi!.id), true);

  const expectedLayout = generateMicroPoiLayout(424242, targetPoi!);
  const chestDef = expectedLayout.structures.find((s) => s.kind === 'chest')!;
  const spawnedChest = sim.structuresByTile.get(tileKey(chestDef.tx, chestDef.ty));
  assert.ok(spawnedChest && spawnedChest.kind === 'chest' && spawnedChest.chestSlots);

  const hud = getHudSnapshot(sim);
  assert.equal(hud.biomeLabel, getMicroPoiTitle(targetPoi!));

  // Take item from chest, save & reload -> chest stays empty of taken item (does not re-spawn)
  spawnedChest!.chestSlots![0] = null;
  const reloaded = createSimulation(serializeSurvivalData(sim));
  reloaded.player.x = sim.player.x;
  reloaded.player.y = sim.player.y;
  ensureVisibleTiles(reloaded, true);
  const reloadedChest = reloaded.structuresByTile.get(tileKey(chestDef.tx, chestDef.ty));
  assert.equal(reloadedChest?.chestSlots?.[0] ?? null, null);
});

test('single-target axe precision, non-axe protection, copper_axe craft, and tier hit/yield progression', () => {
  const sim = createSimulation(null, 424242);
  sim.player.x = 12;
  sim.player.y = 12;
  sim.player.facingAngle = 0;

  // Place two adjacent oak trees right in front of the player: (2, 1) and (3, 1)
  const t1Key = tileKey(2, 1);
  const t2Key = tileKey(3, 1);
  const oakHp = getTreeMaxHpForSpecies('oak');
  sim.treesByTile.set(t1Key, {
    id: 'test_oak_1',
    tx: 2,
    ty: 1,
    x: 2 * TILE_SIZE + TILE_SIZE / 2,
    y: 1 * TILE_SIZE + TILE_SIZE / 2,
    species: 'oak',
    hp: oakHp,
    maxHp: oakHp,
    chopped: false,
    regrowTimer: 0,
    shakeTimer: 0,
    hitFlash: 0,
  });
  sim.treesByTile.set(t2Key, {
    id: 'test_oak_2',
    tx: 3,
    ty: 1,
    x: 3 * TILE_SIZE + TILE_SIZE / 2,
    y: 1 * TILE_SIZE + TILE_SIZE / 2,
    species: 'oak',
    hp: oakHp,
    maxHp: oakHp,
    chopped: false,
    regrowTimer: 0,
    shakeTimer: 0,
    hitFlash: 0,
  });

  // 1. Action preview highlights the targeted tree with axe_tree mode
  selectHotbarSlot(sim, 0); // wood_axe
  const preview = getActionTargetPreview(sim, { tx: 2, ty: 1 });
  assert.ok(preview && preview.mode === 'axe_tree' && preview.valid && preview.tx === 2 && preview.ty === 1);

  // 2. Non-axe (wood_sword) directly targeting a tree does NOT damage it
  sim.player.hotbar[4] = { itemId: 'wood_sword', count: 1 };
  selectHotbarSlot(sim, 4);
  stepSimulation(sim, 0.016, emptyInput({ actionJustPressed: true, placeTile: { tx: 2, ty: 1 } }));
  for (let i = 0; i < 30; i++) stepSimulation(sim, 0.02, emptyInput());
  assert.equal(sim.treesByTile.get(t1Key)?.hp, oakHp);
  assert.equal(sim.treesByTile.get(t2Key)?.hp, oakHp);

  // 3. Single-target axe swing hits ONLY the targeted tree, leaving the adjacent tree untouched
  selectHotbarSlot(sim, 0); // wood_axe (16 * 1.4 = 22 dmg -> 5 hits for 102 HP oak)
  stepSimulation(sim, 0.016, emptyInput({ actionJustPressed: true, placeTile: { tx: 2, ty: 1 } }));
  for (let i = 0; i < 30; i++) stepSimulation(sim, 0.02, emptyInput());
  assert.equal(sim.treesByTile.get(t1Key)!.hp < oakHp, true);
  assert.equal(sim.treesByTile.get(t2Key)!.hp, oakHp);

  // Verify hit counts decrease strictly across wood -> stone -> copper -> iron axes on hardwood oak/pine
  const countSwingsToFell = (axeId: 'wood_axe' | 'stone_axe' | 'copper_axe' | 'iron_axe', species: 'oak' | 'pine') => {
    const s = createSimulation(null, 424242);
    s.player.x = 12;
    s.player.y = 12;
    s.player.facingAngle = 0;
    s.player.hotbar = [{ itemId: axeId, count: 1 }, null, null, null, null];
    selectHotbarSlot(s, 0);
    const k = tileKey(2, 1);
    const maxHp = getTreeMaxHpForSpecies(species);
    s.treesByTile.set(k, {
      id: `bench_${axeId}_${species}`,
      tx: 2,
      ty: 1,
      x: 2 * TILE_SIZE + TILE_SIZE / 2,
      y: 1 * TILE_SIZE + TILE_SIZE / 2,
      species,
      hp: maxHp,
      maxHp,
      chopped: false,
      regrowTimer: 0,
      shakeTimer: 0,
      hitFlash: 0,
    });
    let swings = 0;
    while (!s.treesByTile.get(k)!.chopped && swings < 12) {
      swings++;
      stepSimulation(s, 0.016, emptyInput({ actionJustPressed: true, placeTile: { tx: 2, ty: 1 } }));
      for (let i = 0; i < 35; i++) {
        stepSimulation(s, 0.02, emptyInput({ moveX: 0 }));
      }
    }
    return {
      swings,
      woodCollected: countRecipeIngredientInInventory(s.player.hotbar, s.player.backpack, 'wood'),
    };
  };

  const woodRes = countSwingsToFell('wood_axe', 'pine');
  const stoneRes = countSwingsToFell('stone_axe', 'pine');
  const copperRes = countSwingsToFell('copper_axe', 'pine');
  const ironRes = countSwingsToFell('iron_axe', 'pine');
  assert.ok(woodRes.swings > stoneRes.swings);
  assert.ok(stoneRes.swings > copperRes.swings);
  assert.ok(copperRes.swings > ironRes.swings);

  // Tier 3 (copper_axe) & Tier 4 (iron_axe) yield bonus wood
  assert.equal(getAxeTierWoodBonus(1), 0);
  assert.equal(getAxeTierWoodBonus(3), 1);
  assert.equal(getAxeTierWoodBonus(4), 2);
  assert.equal(getPickTierOreBonus(3, 1), 1);
  assert.equal(getPickTierOreBonus(4, 2), 2);
  assert.ok(copperRes.woodCollected >= 4);
  assert.ok(ironRes.woodCollected >= 5);

  // Verify stone HP scaling and copper_axe recipe unlock + workbench crafting
  assert.ok(getStoneMaxHp('copper', 'small') > getStoneMaxHp('stone', 'small'));
  assert.ok(getStoneMaxHp('crystal', 'medium') > getStoneMaxHp('iron', 'medium'));

  const copperAxeRecipe = CRAFTING_RECIPES.find((r) => r.id === 'copper_axe')!;
  assert.ok(copperAxeRecipe);
  assert.equal(copperAxeRecipe.station, 'anvil');
  assert.equal(isRecipeUnlocked(copperAxeRecipe, sim.discoveredItems), false);
  sim.player.hotbar = [
    { itemId: 'workbench', count: 1 },
    { itemId: 'anvil', count: 1 },
    { itemId: 'wood', count: 3 },
    { itemId: 'copper_ingot', count: 5 },
    { itemId: 'leather', count: 1 },
  ];
  selectHotbarSlot(sim, 0);
  stepSimulation(sim, 0.016, emptyInput({ actionJustPressed: true, placeTile: { tx: 2, ty: 0 } }));
  assert.equal(sim.unlockedRecipeIds.has('copper_axe'), true);
  // Workbench alone must not craft anvil recipes
  assert.equal(tryCraftById(sim, 'copper_axe'), false);
  selectHotbarSlot(sim, 1);
  stepSimulation(sim, 0.016, emptyInput({ actionJustPressed: true, placeTile: { tx: 0, ty: 2 } }));
  assert.equal(sim.structuresByTile.get(tileKey(0, 2))?.kind, 'anvil');
  assert.equal(tryCraftById(sim, 'copper_axe'), true);
  assert.equal(countItemInInventory(sim.player.hotbar, sim.player.backpack, 'copper_axe'), 1);
});

test('smart placement, asymmetric rotation, gate auto-coupling, floor swap, and blueprint guide lines work cleanly', () => {
  const sim = createSimulation(null, 424242);
  sim.player.x = 12; // tile (1, 1)
  sim.player.y = 12;
  sim.structuresByTile.clear();
  sim.floorsByTile.clear();

  // 1. Expanded build range & rotability classification
  assert.equal(BUILD_RANGE_PX, 88);
  assert.equal(isStructureRotatable('cozy_bed'), true);
  assert.equal(isStructureRotatable('chest'), true);
  assert.equal(isStructureRotatable('hay_bale'), true);
  assert.equal(isStructureRotatable('fence_gate'), true);
  assert.equal(isStructureRotatable('workbench'), true);
  assert.equal(isStructureRotatable('loom'), true);
  assert.equal(isStructureRotatable('arcane_table'), true);
  assert.equal(isStructureRotatable('wood_bench'), true);
  assert.equal(isStructureRotatable('wood_chair'), true);
  assert.equal(isStructureRotatable('anvil'), false);
  assert.equal(isStructureRotatable('furnace'), false);
  assert.equal(isStructureRotatable('campfire'), false);
  assert.equal(isStructureRotatable('wood_wall'), false);
  assert.equal(isStructureRotatable('wood_table'), false);

  // 2. Footprint rotation for chest/hay_bale/cozy_bed/workbench + held item rotation guard
  assert.deepEqual(getStructureFootprint('chest', 0), { w: 2, h: 1 });
  assert.deepEqual(getStructureFootprint('chest', 1), { w: 1, h: 2 });
  assert.deepEqual(getStructureFootprint('hay_bale', 1), { w: 1, h: 2 });
  assert.deepEqual(getStructureFootprint('cozy_bed', 0), { w: 1, h: 2 });
  assert.deepEqual(getStructureFootprint('cozy_bed', 1), { w: 2, h: 1 });

  sim.player.hotbar = [
    { itemId: 'furnace', count: 1 },
    { itemId: 'chest', count: 2 },
    { itemId: 'wood_floor', count: 4 },
    { itemId: 'stone_floor', count: 4 },
    { itemId: 'wood_wall', count: 20 },
  ];
  selectHotbarSlot(sim, 0);
  // Front-facing crucial piece should not rotate
  assert.equal(rotatePlacementOrNearby(sim), false);
  assert.equal(sim.placementRotation, 0);

  // Asymmetric piece rotates cleanly and places with updated footprint
  selectHotbarSlot(sim, 1);
  assert.equal(rotatePlacementOrNearby(sim), true);
  assert.equal(sim.placementRotation, 1);
  stepSimulation(sim, 0.016, emptyInput({ actionJustPressed: true, placeTile: { tx: 3, ty: 1 } }));
  const placedChest = getStructureAtSimTile(sim, 3, 1);
  assert.ok(placedChest);
  assert.equal(placedChest.kind, 'chest');
  assert.equal(placedChest.rotation, 1);
  assert.equal(placedChest.widthTiles, 1);
  assert.equal(placedChest.heightTiles, 2);
  assert.equal(getStructureAtSimTile(sim, 3, 2)?.id, placedChest.id);

  // Rotating an already placed chest updates footprint back to 2x1
  assert.equal(rotatePlacedStructure(sim, placedChest), true);
  assert.equal(placedChest.rotation, 2);
  assert.equal(placedChest.widthTiles, 2);
  assert.equal(placedChest.heightTiles, 1);
  assert.equal(getStructureAtSimTile(sim, 4, 1)?.id, placedChest.id);
  assert.equal(getStructureAtSimTile(sim, 3, 2), null);

  // 3. Touch smart snap gently moves an obstructed finger tap to an adjacent open tile
  const blockedSnap = getPlacementTarget(sim, { tx: 3, ty: 1 }, undefined, true);
  assert.equal(blockedSnap.valid, true);
  assert.equal(blockedSnap.smartSnapped, true);
  assert.notDeepEqual({ tx: blockedSnap.tx, ty: blockedSnap.ty }, { tx: 3, ty: 1 });

  // Strict desktop click at occupied tile remains invalid without smartSnap
  const strictClick = getPlacementTarget(sim, { tx: 3, ty: 1 }, undefined, false);
  assert.equal(strictClick.valid, false);
  assert.equal(strictClick.smartSnapped, false);

  // 4. Vertical gate auto-coupling between vertical walls
  sim.placementRotation = 0;
  sim.player.hotbar = [
    { itemId: 'wood_wall', count: 20 },
    { itemId: 'fence_gate', count: 4 },
    { itemId: 'wood_floor', count: 4 },
    { itemId: 'stone_floor', count: 4 },
    null,
  ];
  selectHotbarSlot(sim, 0);
  stepSimulation(sim, 0.016, emptyInput({ actionJustPressed: true, placeTile: { tx: -1, ty: 0 } }));
  stepSimulation(sim, 0.016, emptyInput({ actionJustPressed: true, placeTile: { tx: -1, ty: 2 } }));
  selectHotbarSlot(sim, 1);
  const gatePreview = getActionTargetPreview(sim, { tx: -1, ty: 1 });
  assert.ok(gatePreview);
  assert.equal(gatePreview.rotation, 1);
  stepSimulation(sim, 0.016, emptyInput({ actionJustPressed: true, placeTile: { tx: -1, ty: 1 } }));
  const placedGate = getStructureAtSimTile(sim, -1, 1);
  assert.ok(placedGate);
  assert.equal(placedGate.kind, 'fence_gate');
  assert.equal(placedGate.rotation, 1);

  // 5. Direct floor replacement swaps floor & refunds 1 of the previous floor
  selectHotbarSlot(sim, 2); // wood_floor x4
  stepSimulation(sim, 0.016, emptyInput({ actionJustPressed: true, placeTile: { tx: 2, ty: 0 } }));
  assert.equal(sim.floorsByTile.get(tileKey(2, 0))?.kind, 'wood_floor');
  assert.equal(countItemInInventory(sim.player.hotbar, sim.player.backpack, 'wood_floor'), 3);

  selectHotbarSlot(sim, 3); // stone_floor x4
  stepSimulation(sim, 0.016, emptyInput({ actionJustPressed: true, placeTile: { tx: 2, ty: 0 } }));
  assert.equal(sim.floorsByTile.get(tileKey(2, 0))?.kind, 'stone_floor');
  assert.equal(countItemInInventory(sim.player.hotbar, sim.player.backpack, 'stone_floor'), 3);
  assert.equal(countItemInInventory(sim.player.hotbar, sim.player.backpack, 'wood_floor'), 4);

  // Same floor type on top should not replace or consume
  stepSimulation(sim, 0.016, emptyInput({ actionJustPressed: true, placeTile: { tx: 2, ty: 0 } }));
  assert.equal(countItemInInventory(sim.player.hotbar, sim.player.backpack, 'stone_floor'), 3);

  // 6. Build Mode & Blueprint Guide Lines (straight line, L-corner, floor rect, auto-build + queued out-of-range)
  assert.equal(toggleBuildMode(sim), true);
  const wallCornerGuide = computeGuideLineTiles(sim, 'wood_wall', { tx: 5, ty: 0 }, { tx: 7, ty: 2 }, 0);
  // Horizontal arm (5,0),(6,0),(7,0) + vertical arm (7,1),(7,2) = 5 tiles forming 90° corner
  assert.equal(wallCornerGuide.length, 5);
  assert.deepEqual(
    wallCornerGuide.map((g) => `${g.tx},${g.ty}`),
    ['5,0', '6,0', '7,0', '7,1', '7,2'],
  );

  const floorRect = computeGuideLineTiles(sim, 'stone_floor', { tx: -3, ty: -3 }, { tx: -2, ty: -2 }, 0);
  assert.equal(floorRect.length, 4);

  // Queue an out-of-range wall line at tx = 14 (108px away from player at x=12, beyond BUILD_RANGE_PX=88)
  const farGuide = computeGuideLineTiles(sim, 'wood_wall', { tx: 14, ty: 1 }, { tx: 14, ty: 3 }, 0);
  assert.equal(commitBuildGuide(sim, farGuide), 3);
  assert.equal(sim.buildGuide.length, 3);
  for (let i = 0; i < 15; i++) stepSimulation(sim, 0.05, emptyInput());
  // Out of range -> still queued, nothing placed yet
  assert.equal(sim.buildGuide.length, 3);
  assert.equal(getStructureAtSimTile(sim, 14, 1), null);

  // Walk player closer so tx=14 enters BUILD_RANGE_PX (x=84 -> dist = |116-84| = 32 <= 88)
  sim.player.x = 84;
  sim.player.y = 16;
  for (let i = 0; i < 12; i++) stepSimulation(sim, 0.05, emptyInput());
  assert.equal(sim.buildGuide.length, 0);
  assert.equal(getStructureAtSimTile(sim, 14, 1)?.kind, 'wood_wall');
  assert.equal(getStructureAtSimTile(sim, 14, 2)?.kind, 'wood_wall');
  assert.equal(getStructureAtSimTile(sim, 14, 3)?.kind, 'wood_wall');

  // Snapshot & serialization preserve buildMode, placementRotation, and rotated structures
  sim.placementRotation = 3;
  const hud = getHudSnapshot(sim);
  assert.equal(hud.buildMode, true);
  assert.equal(hud.placementRotation, 3);
  const saved = serializeSurvivalData(sim);
  const restored = createSimulation(saved, 424242);
  assert.equal(restored.buildMode, true);
  assert.equal(restored.placementRotation, 3);
  assert.equal(getStructureAtSimTile(restored, -1, 1)?.rotation, 1);

  clearBuildGuide(restored);
  assert.equal(restored.buildGuide.length, 0);
});

test('every ItemId has a valid 14x14 world drop pixel sprite pattern', () => {
  const itemIds = Object.keys(ITEM_DEFINITIONS) as ItemId[];
  assert.ok(itemIds.length >= 85);

  for (const id of itemIds) {
    const pattern = getDropSpritePattern(id);
    assert.ok(pattern, `Missing drop sprite for ${id}`);
    assert.equal(pattern.rows.length, DROP_SPRITE_SIZE, `${id} rows length must be ${DROP_SPRITE_SIZE}`);
    let nonEmptyPixels = 0;
    for (let y = 0; y < pattern.rows.length; y++) {
      const row = pattern.rows[y];
      assert.equal(row.length, DROP_SPRITE_SIZE, `${id} row ${y} width must be ${DROP_SPRITE_SIZE}`);
      for (let x = 0; x < row.length; x++) {
        const ch = row[x];
        if (ch === '.') continue;
        nonEmptyPixels++;
        const color = pattern.palette[ch];
        assert.ok(typeof color === 'string' && /^#[0-9a-fA-F]{6}$/.test(color), `${id} missing hex color for '${ch}'`);
      }
    }
    assert.ok(nonEmptyPixels >= 12, `${id} drop sprite should have recognizable pixel silhouette`);
  }
});

test('6 accessory slots: craft, equip, prevent non-accessories/duplicates, apply abilities, and persist', () => {
  const sim = createSimulation();
  assert.equal(ACCESSORY_SIZE, 6);
  assert.equal(sim.player.accessories.length, 6);
  assert.equal(sim.player.maxHp, 100);

  // 1. Craft wind_anklet (starter unlocked) and equip it
  sim.player.hotbar = [
    { itemId: 'wood_sword', count: 1 },
    { itemId: 'fiber', count: 16 },
    { itemId: 'wood', count: 4 },
    null,
    null,
  ];
  assert.equal(tryCraftById(sim, 'wind_anklet'), true);
  const ankletHotbarIdx = sim.player.hotbar.findIndex((s) => s?.itemId === 'wind_anklet');
  assert.ok(ankletHotbarIdx >= 0);

  // Reject equipping a non-accessory (wood_sword) into accessory slot 0
  swapSlots(sim, 'hotbar', 0, 'accessories', 0);
  assert.equal(sim.player.accessories[0]?.itemId ?? null, null);
  assert.equal(sim.player.hotbar[0]?.itemId, 'wood_sword');

  // Equip wind_anklet via helper
  assert.equal(equipAccessoryFromSlot(sim, 'hotbar', ankletHotbarIdx), true);
  assert.equal(sim.player.accessories[0]?.itemId, 'wind_anklet');
  assert.equal(sim.player.hotbar[ankletHotbarIdx], null);

  // Prevent equipping duplicate wind_anklet into slot 1
  sim.player.hotbar[4] = { itemId: 'wind_anklet', count: 1 };
  assert.equal(equipAccessoryFromSlot(sim, 'hotbar', 4), false);
  swapSlots(sim, 'hotbar', 4, 'accessories', 1);
  assert.equal(sim.player.accessories[1]?.itemId ?? null, null);
  sim.player.hotbar[4] = null;

  // 2. Equip all 6 accessory slots with distinct ability accessories
  sim.player.accessories[1] = { itemId: 'copper_bracer', count: 1 };
  sim.player.accessories[2] = { itemId: 'iron_buckler', count: 1 };
  sim.player.accessories[3] = { itemId: 'magnet_stone', count: 1 };
  sim.player.accessories[4] = { itemId: 'vitality_pendant', count: 1 };
  sim.player.accessories[5] = { itemId: 'crystal_heart', count: 1 };

  const bonuses = computeAccessoryBonuses(sim.player.accessories);
  assert.equal(bonuses.bonusMaxHp, 50); // +20 iron_buckler +30 crystal_heart
  assert.ok(bonuses.moveSpeedMult > 1.25);
  assert.ok(bonuses.mightMult > 1.35);
  assert.ok(bonuses.pickupRadiusMult >= 2.1);

  // Trigger syncPlayerMaxHp via unequip+re-equip or stepSimulation
  stepSimulation(sim, 0.05, emptyInput());
  assert.equal(sim.player.maxHp, 150);

  // 3. Test gameplay abilities: speed + passive regen + magnet pickup + damage reduction
  const baseSim = createSimulation();
  baseSim.player.x = 0;
  baseSim.player.y = 0;
  sim.player.x = 0;
  sim.player.y = 0;
  for (let i = 0; i < 15; i++) {
    stepSimulation(baseSim, 0.05, emptyInput({ moveX: 1 }));
    stepSimulation(sim, 0.05, emptyInput({ moveX: 1 }));
  }
  assert.ok(sim.player.x > baseSim.player.x + 2, 'Equipped wind_anklet + crystal_heart should increase move speed');

  // Passive regen from vitality_pendant
  sim.player.hp = 60;
  sim.player.hunger = 80;
  for (let i = 0; i < 20; i++) {
    stepSimulation(sim, 0.05, emptyInput());
  }
  assert.ok(sim.player.hp > 60, 'Vitality pendant should regenerate HP passively');

  // Magnet pickup range: drop stone 55px away (within 34 * 2.1 = 71.4px, outside base 34px)
  sim.player.x = 0;
  sim.player.y = 0;
  sim.player.hotbar[1] = { itemId: 'stone', count: 1 };
  assert.equal(dropInventorySlotToWorld(sim, 'hotbar', 1), true);
  const dropped = sim.drops.find((d) => d.active && d.itemId === 'stone');
  assert.ok(dropped);
  dropped.x = 55;
  dropped.y = 0;
  dropped.z = 0;
  dropped.vx = 0;
  dropped.vy = 0;
  dropped.pickupDelay = 0;
  for (let i = 0; i < 25; i++) {
    stepSimulation(sim, 0.05, emptyInput());
  }
  assert.ok(countItemInInventory(sim.player.hotbar, sim.player.backpack, 'stone') >= 1, 'Magnet stone should pull distant drops');

  // 4. Test unequip + serialization roundtrip + backwards-compatible load
  assert.equal(unequipAccessorySlot(sim, 0), true);
  assert.equal(sim.player.accessories[0], null);
  assert.ok(countItemInInventory(sim.player.hotbar, sim.player.backpack, 'wind_anklet') >= 1);

  const savedRaw = serializeSurvivalData(sim);
  const reloaded = createSimulation(savedRaw);
  assert.equal(reloaded.player.accessories.length, 6);
  assert.equal(reloaded.player.accessories[1]?.itemId, 'copper_bracer');
  assert.equal(reloaded.player.accessories[5]?.itemId, 'crystal_heart');
  assert.equal(reloaded.player.maxHp, 150);

  // Backwards compat when save JSON lacks accessories field
  const parsed = JSON.parse(savedRaw) as Record<string, unknown>;
  delete parsed.accessories;
  const legacyLoaded = createSimulation(JSON.stringify(parsed));
  assert.equal(legacyLoaded.player.accessories.length, 6);
  assert.equal(legacyLoaded.player.accessories.every((s) => s === null), true);
});

test('interactive timed furnace smelts ore with coal over time, persists state, and drops contents when mined', () => {
  const sim = createSimulation(null, 424242);
  sim.player.hotbar[0] = { itemId: 'copper_pick', count: 1 };
  sim.player.hotbar[1] = { itemId: 'furnace', count: 1 };
  sim.player.hotbar[2] = { itemId: 'coal', count: 2 };
  sim.player.hotbar[3] = { itemId: 'copper_ore', count: 4 };
  sim.player.hotbar[4] = { itemId: 'berry', count: 4 };

  // Place furnace at (0, 2)
  selectHotbarSlot(sim, 1);
  stepSimulation(sim, 0.016, emptyInput({ actionJustPressed: true, placeTile: { tx: 0, ty: 2 } }));
  const furnaceKey = tileKey(0, 2);
  const st = sim.structuresByTile.get(furnaceKey);
  assert.equal(st?.kind, 'furnace');

  // Interacting opens furnace UI state
  assert.equal(performInteract(sim), 'open_furnace');
  assert.equal(sim.openFurnaceKey, furnaceKey);

  // Reject non-fuel in fuel, non-ore in input, and placing into output
  assert.equal(swapFurnaceSlot(sim, furnaceKey, 'hotbar', 4, 'fuel', 0), false);
  assert.equal(swapFurnaceSlot(sim, furnaceKey, 'hotbar', 4, 'input', 0), false);
  assert.equal(swapFurnaceSlot(sim, furnaceKey, 'hotbar', 3, 'output', 0), false);

  // Load coal and copper_ore into furnace
  assert.equal(quickMoveToFurnace(sim, furnaceKey, 'hotbar', 2), true);
  assert.equal(quickMoveToFurnace(sim, furnaceKey, 'hotbar', 3), true);
  assert.equal(sim.player.hotbar[2], null);
  assert.equal(sim.player.hotbar[3], null);
  assert.equal(st?.furnace?.fuel?.itemId, 'coal');
  assert.equal(st?.furnace?.input?.itemId, 'copper_ore');

  // Step 1 second -> fuel starts burning, progress starts advancing, ingot not finished yet
  for (let i = 0; i < 20; i++) {
    stepSimulation(sim, 0.05, emptyInput());
  }
  assert.ok((st?.furnace?.burnTime ?? 0) > 0);
  assert.ok((st?.furnace?.smeltProgress ?? 0) > 0.5);
  assert.equal(st?.furnace?.output ?? null, null);
  assert.equal(st?.lightRadius, 64);

  // Save mid-smelt and reload to verify furnace timer/slot persistence
  const midSave = serializeSurvivalData(sim);
  const reloaded = createSimulation(midSave);
  const reloadedSt = reloaded.structuresByTile.get(furnaceKey);
  assert.ok((reloadedSt?.furnace?.burnTime ?? 0) > 0);
  assert.ok((reloadedSt?.furnace?.smeltProgress ?? 0) > 0.5);
  assert.equal(reloadedSt?.furnace?.input?.count, 4);

  // Finish smelting first ingot (3.8s total) on original sim
  for (let i = 0; i < 70; i++) {
    stepSimulation(sim, 0.05, emptyInput());
  }
  assert.equal(st?.furnace?.output?.itemId, 'copper_ingot');
  assert.ok((st?.furnace?.output?.count ?? 0) >= 1);
  assert.equal(collectFurnaceOutput(sim, furnaceKey), true);
  assert.ok(countItemInInventory(sim.player.hotbar, sim.player.backpack, 'copper_ingot') >= 1);

  // Dismantling furnace with pickaxe drops remaining fuel/input onto ground
  selectHotbarSlot(sim, 0);
  sim.player.facingAngle = Math.PI / 2;
  for (let s = 0; s < 4; s++) {
    stepSimulation(sim, 0.016, emptyInput({ actionJustPressed: true, placeTile: { tx: 0, ty: 2 } }));
    for (let i = 0; i < 20; i++) {
      stepSimulation(sim, 0.03, emptyInput());
    }
  }
  assert.equal(sim.structuresByTile.has(furnaceKey), false);
  assert.equal(sim.openFurnaceKey, null);
  const furnaceCount =
    sim.drops.filter((d) => d.active && d.itemId === 'furnace').reduce((a, d) => a + d.count, 0) +
    countItemInInventory(sim.player.hotbar, sim.player.backpack, 'furnace');
  const coalCount =
    sim.drops.filter((d) => d.active && d.itemId === 'coal').reduce((a, d) => a + d.count, 0) +
    countItemInInventory(sim.player.hotbar, sim.player.backpack, 'coal');
  const oreCount =
    sim.drops.filter((d) => d.active && d.itemId === 'copper_ore').reduce((a, d) => a + d.count, 0) +
    countItemInInventory(sim.player.hotbar, sim.player.backpack, 'copper_ore');
  assert.equal(furnaceCount, 1);
  assert.equal(coalCount, 1);
  assert.equal(oreCount, 2);
});

test('interacting with placed workbench opens dedicated workbench modal state and allows workbench crafting', () => {
  const sim = createSimulation(null, 424242);
  sim.player.hotbar[1] = { itemId: 'workbench', count: 1 };
  sim.player.hotbar[2] = { itemId: 'wood', count: 4 };
  sim.player.hotbar[3] = { itemId: 'stone', count: 6 };
  sim.player.hotbar[4] = { itemId: 'fiber', count: 2 };

  selectHotbarSlot(sim, 1);
  stepSimulation(sim, 0.016, emptyInput({ actionJustPressed: true, placeTile: { tx: 2, ty: 0 } }));
  const wbKey = tileKey(2, 0);
  assert.equal(sim.structuresByTile.get(wbKey)?.kind, 'workbench');

  assert.equal(performInteract(sim), 'open_workbench');
  assert.equal(sim.openWorkbenchKey, wbKey);
  assert.equal(getHudSnapshot(sim).openWorkbenchKey, wbKey);
  assert.equal(tryCraftById(sim, 'stone_sword'), true);
  assert.ok(countItemInInventory(sim.player.hotbar, sim.player.backpack, 'stone_sword') >= 1);
});

test('character creator supports full physical traits, slot CRUD, randomization, and legacy normalization', () => {
  const initial = createDefaultProfilesState();

  // Adding a fully customized character selects it and preserves all traits through serialization
  const custom = addCharacterProfile(
    initial,
    'Lyra Musgo',
    {
      skinColor: '#b97d50',
      eyeStyle: 'round',
      eyeColor: '#348a4f',
      hairStyle: 'ponytail',
      hairColor: '#bd4d2a',
      facialHair: 'none',
      faceDetail: 'freckles',
      bodyBuild: 'compact',
      baseOutfitStyle: 'overalls',
      shirtColor: '#3e7d47',
      pantsColor: '#5e432c',
      bootColor: '#784828',
      starterHat: 'none',
    },
    'Exploradora de Pradera',
  );
  assert.equal(custom.characters.length, 2);
  const lyra = custom.characters[1];
  assert.equal(custom.selectedCharacterId, lyra.id);
  assert.equal(lyra.title, 'Exploradora de Pradera');
  assert.equal(lyra.appearance.hairStyle, 'ponytail');
  assert.equal(lyra.appearance.faceDetail, 'freckles');
  assert.equal(lyra.appearance.starterHat, 'none');

  // Editing updates existing character cleanly
  const edited = updateCharacterProfile(custom, lyra.id, {
    name: 'Lyra Brisa',
    appearance: { hairStyle: 'curly', facialHair: 'stubble', bodyBuild: 'athletic' },
  });
  const lyraEdited = edited.characters.find((c) => c.id === lyra.id)!;
  assert.equal(lyraEdited.name, 'Lyra Brisa');
  assert.equal(lyraEdited.appearance.hairStyle, 'curly');
  assert.equal(lyraEdited.appearance.bodyBuild, 'athletic');
  assert.equal(lyraEdited.appearance.eyeStyle, 'round');

  // Round-trip save preserves new traits
  const reparsed = parseProfilesState(serializeProfilesState(edited));
  const lyraReparsed = reparsed.characters.find((c) => c.id === lyra.id)!;
  assert.equal(lyraReparsed.appearance.hairStyle, 'curly');
  assert.equal(lyraReparsed.appearance.baseOutfitStyle, 'overalls');
  assert.equal(lyraReparsed.appearance.starterHat, 'none');

  // Deleting selected character updates selection safely, and last remaining character cannot be deleted
  const afterDelete = deleteCharacterProfile(reparsed, lyra.id);
  assert.equal(afterDelete.characters.length, 1);
  assert.equal(afterDelete.selectedCharacterId, afterDelete.characters[0].id);
  const cannotDeleteLast = deleteCharacterProfile(afterDelete, afterDelete.characters[0].id);
  assert.equal(cannotDeleteLast.characters.length, 1);

  // Max slots cap enforced
  let capped = initial;
  for (let i = 0; i < MAX_CHARACTER_SLOTS + 3; i++) {
    capped = addCharacterProfile(capped, `Hero ${i}`, randomizeCharacterAppearance());
  }
  assert.equal(capped.characters.length, MAX_CHARACTER_SLOTS);

  // Legacy partial appearance normalizes cleanly with valid defaults
  const legacyNorm = normalizeCharacterAppearance({
    shirtColor: '#cc9135',
    hatColor: 'not-a-hex' as unknown as string,
  });
  assert.equal(legacyNorm.shirtColor, '#cc9135');
  assert.equal(legacyNorm.hatColor, '#ebd078');
  assert.equal(legacyNorm.hairStyle, 'short');

  // Visual parts reflect starterHat=none and custom colors
  const resolved = resolvePlayerVisualParts(lyraReparsed.appearance, false);
  assert.equal(resolved.starterHat, 'none');
  assert.equal(resolved.hairStyle, 'curly');
  assert.equal(resolved.bodyBuild, 'athletic');
});

test('clothing and equipment slots support crafting, 4-slot equip/unequip, slot validation, visuals, bonuses, and saves', () => {
  const sim = createSimulation(null, DEFAULT_WORLD_SEED);
  sim.player.backpack = createEmptyBackpack(15);
  assert.equal(sim.player.equipment.length, EQUIPMENT_SIZE);
  assert.deepEqual(EQUIPMENT_SLOT_ORDER, ['head', 'chest', 'boots', 'cape']);

  // Place loom, workbench, and anvil next to player so clothing/equipment craft at their specialized stations
  sim.player.hotbar[3] = { itemId: 'loom', count: 1 };
  selectHotbarSlot(sim, 3);
  stepSimulation(sim, 0.016, emptyInput({ actionJustPressed: true, placeTile: { tx: 0, ty: 2 } }));
  assert.equal(sim.structuresByTile.get(tileKey(0, 2))?.kind, 'loom');

  sim.player.hotbar[4] = { itemId: 'workbench', count: 1 };
  selectHotbarSlot(sim, 4);
  stepSimulation(sim, 0.016, emptyInput({ actionJustPressed: true, placeTile: { tx: 2, ty: 0 } }));
  assert.equal(sim.structuresByTile.get(tileKey(2, 0))?.kind, 'workbench');

  sim.player.hotbar[4] = { itemId: 'anvil', count: 1 };
  selectHotbarSlot(sim, 4);
  stepSimulation(sim, 0.016, emptyInput({ actionJustPressed: true, placeTile: { tx: 2, ty: 2 } }));
  assert.equal(sim.structuresByTile.get(tileKey(2, 2))?.kind, 'anvil');

  // Craft cloth from fiber and straw_hat / red_scarf at loom
  addItemToInventory(sim.player.hotbar, sim.player.backpack, 'fiber', 12);
  addItemToInventory(sim.player.hotbar, sim.player.backpack, 'berry', 4);
  assert.equal(tryCraftById(sim, 'cloth_from_fiber'), true);
  assert.equal(tryCraftById(sim, 'straw_hat'), true);
  assert.equal(tryCraftById(sim, 'red_scarf'), true);

  addItemToInventory(sim.player.hotbar, sim.player.backpack, 'cloth', 16);
  addItemToInventory(sim.player.hotbar, sim.player.backpack, 'fiber', 12);
  addItemToInventory(sim.player.hotbar, sim.player.backpack, 'leather', 10);
  addItemToInventory(sim.player.hotbar, sim.player.backpack, 'copper_ingot', 10);
  addItemToInventory(sim.player.hotbar, sim.player.backpack, 'torch', 2);
  addItemToInventory(sim.player.hotbar, sim.player.backpack, 'coal', 2);
  addItemToInventory(sim.player.hotbar, sim.player.backpack, 'crystal', 2);
  addItemToInventory(sim.player.hotbar, sim.player.backpack, 'glass_vial', 1);
  assert.equal(tryCraftById(sim, 'traveler_tunic'), true);
  assert.equal(tryCraftById(sim, 'cloth_pants'), true);
  assert.equal(tryCraftById(sim, 'explorer_cape'), true);
  assert.equal(tryCraftById(sim, 'miner_helmet'), true);
  assert.equal(tryCraftById(sim, 'adventurer_goggles'), true);
  const findItem = (id: keyof typeof ITEM_DEFINITIONS): { area: 'hotbar' | 'backpack'; index: number } => {
    const h = sim.player.hotbar.findIndex((s) => s?.itemId === id);
    if (h >= 0) return { area: 'hotbar', index: h };
    const b = sim.player.backpack.findIndex((s) => s?.itemId === id);
    assert.ok(b >= 0, `Expected ${id} in carry`);
    return { area: 'backpack', index: b };
  };

  // Equip straw_hat -> slot 0 (head)
  const hatLoc = findItem('straw_hat');
  assert.equal(equipGearFromSlot(sim, hatLoc.area, hatLoc.index, 1), false); // wrong slot rejected
  assert.equal(equipGearFromSlot(sim, hatLoc.area, hatLoc.index, 0), true);
  assert.equal(sim.player.equipment[0]?.itemId, 'straw_hat');

  // Equip miner_helmet into slot 0 swaps straw_hat back to carry and activates light + defense
  const minerLoc = findItem('miner_helmet');
  assert.equal(equipGearFromSlot(sim, minerLoc.area, minerLoc.index, 0), true);
  assert.equal(sim.player.equipment[0]?.itemId, 'miner_helmet');
  assert.ok(countItemInInventory(sim.player.hotbar, sim.player.backpack, 'straw_hat') >= 1);

  // Equip chest, boots, cape
  const chestLoc = findItem('traveler_tunic');
  assert.equal(equipGearFromSlot(sim, chestLoc.area, chestLoc.index), true);
  assert.equal(sim.player.equipment[1]?.itemId, 'traveler_tunic');

  const bootsLoc = findItem('cloth_pants');
  assert.equal(equipGearFromSlot(sim, bootsLoc.area, bootsLoc.index), true);
  assert.equal(sim.player.equipment[2]?.itemId, 'cloth_pants');

  const capeLoc = findItem('explorer_cape');
  assert.equal(equipGearFromSlot(sim, capeLoc.area, capeLoc.index), true);
  assert.equal(sim.player.equipment[3]?.itemId, 'explorer_cape');

  // Equip scarf & goggles into accessory slots
  const scarfLoc = findItem('red_scarf');
  assert.equal(equipAccessoryFromSlot(sim, scarfLoc.area, scarfLoc.index, 2), true);
  assert.equal(sim.player.accessories[2]?.itemId, 'red_scarf');
  const gogglesLoc = findItem('adventurer_goggles');
  assert.equal(equipAccessoryFromSlot(sim, gogglesLoc.area, gogglesLoc.index, 4), true);
  assert.equal(sim.player.accessories[4]?.itemId, 'adventurer_goggles');

  // Bonuses stack cleanly from equipment + accessories (miner_helmet + traveler_tunic + cloth_pants + explorer_cape + red_scarf + adventurer_goggles)
  const bonuses = computeTotalGearBonuses(sim.player.equipment, sim.player.accessories);
  assert.ok(bonuses.lightRadiusBonus >= 48);
  assert.ok(bonuses.damageReduction >= 0.12);
  assert.ok(bonuses.moveSpeedMult > 1.25);
  assert.ok(bonuses.mightMult >= 1.12);

  // Equipping a vitality outfit (wool_sweater: +14 maxHp) updates sim.player.maxHp
  addItemToInventory(sim.player.hotbar, sim.player.backpack, 'wool', 6);
  assert.equal(tryCraftById(sim, 'wool_sweater'), true);
  const sweaterLoc = findItem('wool_sweater');
  assert.equal(equipGearFromSlot(sim, sweaterLoc.area, sweaterLoc.index, 1), true);
  assert.ok(sim.player.maxHp >= 114);
  assert.equal(equipGearFromSlot(sim, findItem('traveler_tunic').area, findItem('traveler_tunic').index, 1), true);
  assert.equal(sim.player.maxHp, 100);

  // Visuals resolve all equipped clothing + cape + scarf + goggles
  const eqVis = resolveEquipmentVisuals(sim.player.equipment, sim.player.accessories, true);
  assert.equal(eqVis.head, 'miner_helmet');
  assert.equal(eqVis.chest, 'traveler_tunic');
  assert.equal(eqVis.boots, 'cloth_pants');
  assert.equal(eqVis.cape, 'explorer_cape');
  assert.equal(eqVis.scarf, 'red_scarf');
  assert.equal(eqVis.goggles, true);
  const parts = resolvePlayerVisualParts(sim.playerAppearance, true, eqVis);
  assert.equal(parts.equipment.cape, 'explorer_cape');
  assert.equal(parts.equipment.scarf, 'red_scarf');
  assert.equal(parts.equipment.goggles, true);

  // HUD snapshot includes equipment
  assert.equal(getHudSnapshot(sim).equipment[3]?.itemId, 'explorer_cape');

  // Save & load preserves equipment + bonuses
  const rawSave = serializeSurvivalData(sim);
  const reloaded = createSimulation(rawSave, DEFAULT_WORLD_SEED);
  assert.equal(reloaded.player.equipment[0]?.itemId, 'miner_helmet');
  assert.equal(reloaded.player.equipment[3]?.itemId, 'explorer_cape');
  assert.equal(reloaded.player.accessories[2]?.itemId, 'red_scarf');

  // Legacy saves without equipment migrate cleanly to 4 empty slots
  const parsedLegacy = JSON.parse(rawSave);
  delete parsedLegacy.equipment;
  const legacySim = createSimulation(JSON.stringify(parsedLegacy), DEFAULT_WORLD_SEED);
  assert.equal(legacySim.player.equipment.length, EQUIPMENT_SIZE);
  assert.ok(legacySim.player.equipment.every((s) => s === null));

  // Unequip cape cleanly returns it to inventory
  assert.equal(unequipGearSlot(reloaded, 3), true);
  assert.equal(reloaded.player.equipment[3], null);
  assert.ok(countItemInInventory(reloaded.player.hotbar, reloaded.player.backpack, 'explorer_cape') >= 1);
});

test('character starter gear persists in profiles and auto-equips into active simulation inventory slots', () => {
  // 1. Sanitization rejects wrong-slot items, unknown IDs, and duplicate accessories
  const sanitized = normalizeCharacterStarterGear({
    head: 'traveler_tunic', // chest item in head slot -> rejected
    chest: 'wool_sweater',
    boots: 'field_boots',
    cape: 'royal_cape',
    accessories: ['red_scarf', 'red_scarf', 'adventurer_goggles', 'wood_axe' as ItemId],
  });
  assert.equal(sanitized.head, null);
  assert.equal(sanitized.chest, 'wool_sweater');
  assert.equal(sanitized.boots, 'field_boots');
  assert.equal(sanitized.cape, 'royal_cape');
  assert.deepEqual(sanitized.accessories, ['red_scarf', 'adventurer_goggles']);

  // 2. Profile add/update/serialize preserves starterGear and resolves visuals
  const baseState = createDefaultProfilesState();
  const withCustom = addCharacterProfile(
    baseState,
    'Sora',
    normalizeCharacterAppearance(),
    'Exploradora de Pradera',
    {
      head: 'miner_helmet',
      chest: 'wool_sweater',
      boots: 'field_boots',
      cape: 'royal_cape',
      accessories: ['red_scarf', 'adventurer_goggles'],
    },
  );
  const sora = withCustom.characters.find((c) => c.name === 'Sora')!;
  const reparsed = parseProfilesState(serializeProfilesState(withCustom));
  const soraLoaded = reparsed.characters.find((c) => c.id === sora.id)!;
  assert.equal(soraLoaded.starterGear.head, 'miner_helmet');
  assert.equal(soraLoaded.starterGear.chest, 'wool_sweater');
  assert.equal(soraLoaded.starterGear.boots, 'field_boots');
  assert.equal(soraLoaded.starterGear.cape, 'royal_cape');
  assert.deepEqual(soraLoaded.starterGear.accessories, ['red_scarf', 'adventurer_goggles']);

  const previewVisuals = resolveStarterGearVisuals(soraLoaded.starterGear, false);
  assert.equal(previewVisuals.head, 'miner_helmet');
  assert.equal(previewVisuals.cape, 'royal_cape');
  assert.equal(previewVisuals.scarf, 'red_scarf');
  assert.equal(previewVisuals.goggles, true);

  // 3. Entering a fresh world applies starterGear into equipment[0..3], accessories, bonuses, and HUD snapshot
  const sim = createSimulation(null, DEFAULT_WORLD_SEED);
  const applied = applyCharacterProfileToSimulation(sim, soraLoaded);
  assert.equal(applied, true);
  assert.equal(sim.recentRecipeUnlock, null);
  assert.equal(sim.player.equipment[0]?.itemId, 'miner_helmet');
  assert.equal(sim.player.equipment[1]?.itemId, 'wool_sweater');
  assert.equal(sim.player.equipment[2]?.itemId, 'field_boots');
  assert.equal(sim.player.equipment[3]?.itemId, 'royal_cape');
  assert.equal(sim.player.accessories[0]?.itemId, 'red_scarf');
  assert.equal(sim.player.accessories[1]?.itemId, 'adventurer_goggles');
  assert.ok(sim.player.maxHp >= 114);
  assert.ok(computeTotalGearBonuses(sim.player.equipment, sim.player.accessories).lightRadiusBonus >= 48);

  const hud = getHudSnapshot(sim);
  assert.equal(hud.equipment[0]?.itemId, 'miner_helmet');
  assert.equal(hud.equipment[1]?.itemId, 'wool_sweater');
  assert.equal(hud.equipment[2]?.itemId, 'field_boots');
  assert.equal(hud.equipment[3]?.itemId, 'royal_cape');
  assert.equal(hud.accessories[0]?.itemId, 'red_scarf');
  assert.equal(hud.accessories[1]?.itemId, 'adventurer_goggles');

  // 4. In-game unequip is preserved across save/reload as long as profile & starterGear are unchanged
  sim.player.hotbar[4] = null;
  assert.equal(unequipGearSlot(sim, 3), true);
  assert.equal(sim.player.equipment[3], null);

  const reloaded = createSimulation(serializeSurvivalData(sim), DEFAULT_WORLD_SEED);
  assert.equal(applyCharacterProfileToSimulation(reloaded, soraLoaded), false);
  assert.equal(reloaded.player.equipment[3], null);
  assert.equal(reloaded.player.equipment[0]?.itemId, 'miner_helmet');
  assert.ok(countItemInInventory(reloaded.player.hotbar, reloaded.player.backpack, 'royal_cape') >= 1);

  // 5. Editing the character's starterGear reapplies updated clothing to the world
  const editedState = updateCharacterProfile(reparsed, soraLoaded.id, {
    starterGear: {
      head: 'wizard_hat',
      chest: 'traveler_tunic',
      boots: 'iron_greaves',
      cape: 'explorer_cape',
      accessories: ['blue_scarf'],
    },
  });
  const soraUpdated = editedState.characters.find((c) => c.id === soraLoaded.id)!;
  assert.equal(applyCharacterProfileToSimulation(reloaded, soraUpdated), true);
  const hudUpdated = getHudSnapshot(reloaded);
  assert.equal(hudUpdated.equipment[0]?.itemId, 'wizard_hat');
  assert.equal(hudUpdated.equipment[1]?.itemId, 'traveler_tunic');
  assert.equal(hudUpdated.equipment[2]?.itemId, 'iron_greaves');
  assert.equal(hudUpdated.equipment[3]?.itemId, 'explorer_cape');
  assert.equal(hudUpdated.accessories[0]?.itemId, 'blue_scarf');
  assert.equal(hudUpdated.accessories[1], null);

  // 6. Legacy saves without appliedCharacterId keep existing worn equipment when profile starterGear is empty
  const legacyRaw = JSON.parse(serializeSurvivalData(reloaded));
  delete legacyRaw.appliedCharacterId;
  delete legacyRaw.appliedStarterGearSig;
  const legacySim = createSimulation(JSON.stringify(legacyRaw), DEFAULT_WORLD_SEED);
  const emptyGearChar = {
    ...soraUpdated,
    id: 'char-legacy',
    starterGear: createDefaultStarterGear(),
  };
  assert.equal(applyCharacterProfileToSimulation(legacySim, emptyGearChar), false);
  assert.equal(legacySim.player.equipment[0]?.itemId, 'wizard_hat');
  assert.equal(legacySim.player.equipment[1]?.itemId, 'traveler_tunic');
});

test('biome monster catalog covers all 8 surface biomes, enforces safe-zone & day-1 guards, and preserves mine pools', () => {
  const expectedByBiome: Record<BiomeId, MonsterKind[]> = {
    dawn_meadow: ['thorn_beetle', 'scarecrow'],
    mossy_ruins: ['moss_spider', 'stone_sentinel'],
    twilight_garden: ['twilight_wisp', 'spore_cap'],
    golden_terrace: ['golden_hornet', 'sun_specter'],
    autumn_maple: ['ember_hound', 'hollow_pumpkin'],
    frost_pine: ['frost_wisp', 'ice_golem'],
    misty_fen: ['bog_slime', 'fen_stalker'],
    red_canyon: ['canyon_scorpion', 'sand_wraith'],
  };

  for (const [biome, required] of Object.entries(expectedByBiome) as Array<[BiomeId, MonsterKind[]]>) {
    const pool = getSurfaceBiomeMonsterPool(biome);
    for (const kind of required) {
      assert.ok(pool.includes(kind), `Expected ${kind} in ${biome} pool`);
      const spec = MONSTER_SPECS[kind];
      assert.ok(spec.drops.length >= 2, `Expected drops for ${kind}`);
      for (const drop of spec.drops) {
        assert.ok(ITEM_DEFINITIONS[drop.itemId], `Unknown drop itemId ${drop.itemId} on ${kind}`);
      }
    }
  }

  // Day 1 grace period & starter camp clearing block hostile spawns
  assert.equal(
    isHostileSpawnAllowedAt({
      zone: 'surface',
      mineFloor: 0,
      biome: 'dawn_meadow',
      dayPhase: 'Noche',
      dayNumber: 1,
      worldTimeSec: 5,
      distanceFromCampPx: 260,
      nearVillage: false,
      nearLight: false,
    }),
    false,
  );
  assert.equal(
    isHostileSpawnAllowedAt({
      zone: 'surface',
      mineFloor: 0,
      biome: 'dawn_meadow',
      dayPhase: 'Noche',
      dayNumber: 2,
      worldTimeSec: 60,
      distanceFromCampPx: 90,
      nearVillage: false,
      nearLight: false,
    }),
    false,
  );
  assert.equal(
    isHostileSpawnAllowedAt({
      zone: 'surface',
      mineFloor: 0,
      biome: 'golden_terrace',
      dayPhase: 'Día',
      dayNumber: 2,
      worldTimeSec: 80,
      distanceFromCampPx: 340,
      nearVillage: true,
      nearLight: false,
    }),
    false,
  );
  assert.equal(
    isHostileSpawnAllowedAt({
      zone: 'surface',
      mineFloor: 0,
      biome: 'golden_terrace',
      dayPhase: 'Día',
      dayNumber: 2,
      worldTimeSec: 80,
      distanceFromCampPx: 340,
      nearVillage: false,
      nearLight: true,
    }),
    false,
  );

  // Dawn meadow stays peaceful during daytime near camp, while Tier 2-4 biomes spawn daytime guardians far from camp
  assert.equal(
    isHostileSpawnAllowedAt({
      zone: 'surface',
      mineFloor: 0,
      biome: 'dawn_meadow',
      dayPhase: 'Día',
      dayNumber: 2,
      worldTimeSec: 80,
      distanceFromCampPx: 340,
      nearVillage: false,
      nearLight: false,
    }),
    false,
  );
  assert.equal(
    isHostileSpawnAllowedAt({
      zone: 'surface',
      mineFloor: 0,
      biome: 'mossy_ruins',
      dayPhase: 'Día',
      dayNumber: 2,
      worldTimeSec: 80,
      distanceFromCampPx: 340,
      nearVillage: false,
      nearLight: false,
    }),
    true,
  );

  // Difficulty scaling climbs across biome tiers & days, while maxActive remains tightly capped (<= 7)
  const meadowScale = computeMonsterDifficultyScale({ dayNumber: 1, biome: 'dawn_meadow', zone: 'surface', mineFloor: 0, distanceFromCampPx: 180 });
  const terraceScale = computeMonsterDifficultyScale({ dayNumber: 4, biome: 'golden_terrace', zone: 'surface', mineFloor: 0, distanceFromCampPx: 800 });
  assert.ok(terraceScale.hpScale > meadowScale.hpScale);
  assert.ok(terraceScale.damageScale > meadowScale.damageScale);

  const highNightPlan = pickMonsterSpawnPlan(
    {
      zone: 'surface',
      mineFloor: 0,
      biome: 'golden_terrace',
      dayPhase: 'Noche',
      dayNumber: 5,
      worldTimeSec: 400,
      distanceFromCampPx: 650,
      nearVillage: false,
      nearLight: false,
    },
    () => 0.45,
  );
  assert.equal(highNightPlan.shouldSpawn, true);
  assert.ok(highNightPlan.maxActive <= 7);

  // Mine spawning strictly produces 'bat' or 'golem'
  for (let r = 0.05; r < 1; r += 0.15) {
    const minePlan = pickMonsterSpawnPlan(
      {
        zone: 'mine',
        mineFloor: 3,
        biome: 'dawn_meadow',
        dayPhase: 'Día',
        dayNumber: 1,
        worldTimeSec: 10,
        distanceFromCampPx: 0,
        nearVillage: false,
        nearLight: false,
      },
      () => r,
    );
    assert.ok(minePlan.kind === 'bat' || minePlan.kind === 'golem');
  }
});

test('monster combat mechanics: pool & windup token caps, armored beetle shell, ranged projectiles, slow + dash cleanse, and armor mitigation', () => {
  const sim = createSimulation(null, DEFAULT_WORLD_SEED);
  assert.equal(sim.monsters.length, MONSTER_POOL_SIZE);
  assert.equal(sim.enemyProjectiles.length, ENEMY_PROJECTILE_POOL_SIZE);

  // Clear structures around camp for deterministic AI checks
  sim.structuresByTile.clear();

  // 1. Armor progression visibly changes survivability against heavy biome threats
  const unarmoredHpStart = sim.player.hp;
  const rawSentinelDmg = MONSTER_SPECS.stone_sentinel.baseDamage; // 27
  const rawDealt = applyIncomingPlayerDamage(sim, rawSentinelDmg);
  assert.ok(rawDealt >= 25, `Expected high unarmored damage, got ${rawDealt}`);
  sim.player.hp = unarmoredHpStart;

  sim.player.equipment[0] = { itemId: 'iron_helm', count: 1 };
  sim.player.equipment[1] = { itemId: 'iron_plate', count: 1 };
  sim.player.equipment[2] = { itemId: 'iron_greaves', count: 1 };
  const armoredDealt = applyIncomingPlayerDamage(sim, rawSentinelDmg);
  assert.ok(armoredDealt <= 12 && armoredDealt < rawDealt * 0.5, `Expected Iron armor to halve Sentinel damage (${rawDealt} -> ${armoredDealt})`);
  sim.player.equipment = [null, null, null, null];
  sim.player.hp = 100;

  // 2. Concurrent windup attack token cap limits simultaneous telegraphs when surrounded
  for (let i = 0; i < 6; i++) {
    const m = sim.monsters[i];
    m.active = true;
    m.id = sim.nextMonsterId++;
    m.kind = 'slime';
    m.x = sim.player.x + Math.cos(i) * 18;
    m.y = sim.player.y + Math.sin(i) * 18;
    m.vx = 0;
    m.vy = 0;
    m.maxHp = 30;
    m.hp = 30;
    m.damageScale = 1;
    m.state = 'chase';
    m.stateTimer = 0;
    m.shieldTimer = 0;
    m.dyingTimer = 0;
    m.alerted = true;
  }
  sim.player.invulnTimer = 5;
  stepSimulation(sim, 0.016, emptyInput());
  const windupCount = sim.monsters.filter((m) => m.active && m.state === 'windup').length;
  assert.ok(windupCount <= MAX_CONCURRENT_WINDUPS, `Expected <= ${MAX_CONCURRENT_WINDUPS} windups, got ${windupCount}`);

  // Reset monsters cleanly
  for (const m of sim.monsters) m.active = false;

  // 3. Thorn Beetle raises armored shell after first hit, reducing second hit damage and showing 'Blindado'
  const beetle = sim.monsters[0];
  beetle.active = true;
  beetle.id = sim.nextMonsterId++;
  beetle.kind = 'thorn_beetle';
  beetle.x = sim.player.x + 14;
  beetle.y = sim.player.y;
  beetle.vx = 0;
  beetle.vy = 0;
  beetle.maxHp = 60;
  beetle.hp = 60;
  beetle.damageScale = 1;
  beetle.state = 'chase';
  beetle.shieldTimer = 0;
  beetle.dyingTimer = 0;
  beetle.invulnTimer = 0;
  beetle.alerted = true;

  sim.player.hotbar[0] = { itemId: 'wood_sword', count: 1 };
  selectHotbarSlot(sim, 0);
  sim.player.facingAngle = 0;
  stepSimulation(sim, 0.016, emptyInput({ actionJustPressed: true }));
  for (let i = 0; i < 8; i++) stepSimulation(sim, 0.03, emptyInput());
  const hpAfterFirstHit = beetle.hp;
  const firstHitDmg = 60 - hpAfterFirstHit;
  assert.ok(firstHitDmg >= 8);
  assert.ok(beetle.shieldTimer > 0, 'Expected thorn_beetle to curl into armored shell after hit');

  // Reposition right in front of player and swing again while shielded
  beetle.x = sim.player.x + 14;
  beetle.y = sim.player.y;
  beetle.invulnTimer = 0;
  sim.player.swingTimer = 0;
  sim.player.swingPhase = 'idle';
  stepSimulation(sim, 0.016, emptyInput({ actionJustPressed: true }));
  for (let i = 0; i < 8; i++) stepSimulation(sim, 0.03, emptyInput());
  const secondHitDmg = hpAfterFirstHit - beetle.hp;
  assert.ok(secondHitDmg > 0 && secondHitDmg < firstHitDmg, `Expected shielded hit (${secondHitDmg}) < unshielded hit (${firstHitDmg})`);
  assert.ok(sim.callouts.some((c) => c.active && c.text.includes('Blindado')));

  // 4. Sun Specter fires 3 sun_bolt projectiles from the fixed pool on windup finish
  for (const m of sim.monsters) m.active = false;
  for (const ep of sim.enemyProjectiles) ep.active = false;
  const specter = sim.monsters[0];
  specter.active = true;
  specter.id = sim.nextMonsterId++;
  specter.kind = 'sun_specter';
  specter.x = sim.player.x + 86;
  specter.y = sim.player.y;
  specter.vx = 0;
  specter.vy = 0;
  specter.maxHp = 116;
  specter.hp = 116;
  specter.damageScale = 1;
  specter.state = 'windup';
  specter.stateTimer = 0.01;
  specter.attackAngle = Math.PI;
  specter.dyingTimer = 0;
  specter.alerted = true;
  stepSimulation(sim, 0.02, emptyInput());
  const activeBolts = sim.enemyProjectiles.filter((ep) => ep.active && ep.kind === 'sun_bolt');
  assert.equal(activeBolts.length, 3);

  // 5. Spore Cap burst & Moss Spider contact slow the player, and Dash clears slowTimer
  for (const m of sim.monsters) m.active = false;
  for (const ep of sim.enemyProjectiles) ep.active = false;
  const spore = sim.monsters[0];
  spore.active = true;
  spore.id = sim.nextMonsterId++;
  spore.kind = 'spore_cap';
  spore.x = sim.player.x + 20;
  spore.y = sim.player.y;
  spore.vx = 0;
  spore.vy = 0;
  spore.maxHp = 68;
  spore.hp = 68;
  spore.damageScale = 1;
  spore.state = 'windup';
  spore.stateTimer = 0.01;
  spore.attackAngle = Math.PI;
  spore.dyingTimer = 0;
  spore.alerted = true;
  sim.player.invulnTimer = 0;
  sim.player.dashTimer = 0;
  sim.player.slowTimer = 0;
  const hpBeforeSpore = sim.player.hp;
  stepSimulation(sim, 0.02, emptyInput());
  assert.ok(sim.player.hp < hpBeforeSpore, 'Expected spore burst damage');
  assert.ok(sim.player.slowTimer > 1, 'Expected spore burst to apply slowTimer');
  assert.ok(getSpeedMultiplier(sim) < 0.8, 'Expected slowTimer to reduce move speed');

  // Advance past hit-stop before dashing; Dash cleanses slowTimer immediately
  stepSimulation(sim, 0.05, emptyInput());
  sim.player.dashCooldown = 0;
  stepSimulation(sim, 0.016, emptyInput({ dashJustPressed: true }));
  assert.equal(sim.player.slowTimer, 0);
});

test('segmented monster gait, hop physics, moss spider web patches, and golden hornet retreat', () => {
  const sim = createSimulation(null, DEFAULT_WORLD_SEED);
  sim.structuresByTile.clear();
  sim.player.invulnTimer = 10;
  sim.player.dashTimer = 0;
  sim.player.slowTimer = 0;

  // 1. Dormant scarecrow stays stationary (walkCycle === 0, hopZ === 0) until player gets close, then alerts and hops
  const scarecrow = sim.monsters[0];
  scarecrow.active = true;
  scarecrow.id = sim.nextMonsterId++;
  scarecrow.kind = 'scarecrow';
  scarecrow.x = sim.player.x + 140;
  scarecrow.y = sim.player.y;
  scarecrow.vx = 0;
  scarecrow.vy = 0;
  scarecrow.maxHp = 56;
  scarecrow.hp = 56;
  scarecrow.damageScale = 1;
  scarecrow.state = 'wander';
  scarecrow.stateTimer = 2;
  scarecrow.alerted = false;
  scarecrow.dyingTimer = 0;
  scarecrow.walkCycle = 0;
  scarecrow.hopZ = 0;
  scarecrow.hopVz = 0;
  scarecrow.facingAngle = 0;

  stepSimulation(sim, 0.05, emptyInput());
  assert.equal(scarecrow.alerted, false);
  assert.equal(scarecrow.walkCycle, 0);
  assert.equal(scarecrow.hopZ, 0);

  // Move scarecrow within alert radius (< 108px) -> wakes up, faces player (~PI), hops, and advances walkCycle
  scarecrow.x = sim.player.x + 80;
  for (let i = 0; i < 6; i++) stepSimulation(sim, 0.03, emptyInput());
  assert.equal(scarecrow.alerted, true);
  assert.ok(scarecrow.walkCycle > 0, 'Expected alerted scarecrow walkCycle to advance');
  assert.ok(scarecrow.hopZ > 0, 'Expected alerted scarecrow to hop in air');
  assert.ok(Math.abs(Math.cos(scarecrow.facingAngle) + 1) < 0.25, 'Expected scarecrow to face left toward player');

  // 2. Moss Spider drops a temporary ground webPatch on lunge, slowing player until expired
  for (const m of sim.monsters) m.active = false;
  for (const w of sim.webPatches) w.active = false;
  const spider = sim.monsters[0];
  spider.active = true;
  spider.id = sim.nextMonsterId++;
  spider.kind = 'moss_spider';
  spider.x = sim.player.x + 22;
  spider.y = sim.player.y;
  spider.vx = 0;
  spider.vy = 0;
  spider.maxHp = 52;
  spider.hp = 52;
  spider.damageScale = 1;
  spider.state = 'windup';
  spider.stateTimer = 0.01;
  spider.attackAngle = Math.PI;
  spider.dyingTimer = 0;
  spider.alerted = true;

  stepSimulation(sim, 0.02, emptyInput());
  const web = sim.webPatches.find((w) => w.active);
  assert.ok(web, 'Expected moss_spider lunge to leave a temporary ground webPatch');

  // Player steps onto the webPatch -> receives slowTimer
  web!.x = sim.player.x;
  web!.y = sim.player.y;
  sim.player.slowTimer = 0;
  stepSimulation(sim, 0.02, emptyInput());
  assert.ok(sim.player.slowTimer > 0, 'Expected stepping on active webPatch to slow player');

  // Expiring webPatch deactivates cleanly
  web!.life = 0.01;
  stepSimulation(sim, 0.02, emptyInput());
  assert.equal(web!.active, false);

  // 3. Golden Hornet retreats away from player during late recover phase
  for (const m of sim.monsters) m.active = false;
  const hornet = sim.monsters[0];
  hornet.active = true;
  hornet.id = sim.nextMonsterId++;
  hornet.kind = 'golden_hornet';
  hornet.x = sim.player.x + 24;
  hornet.y = sim.player.y;
  hornet.vx = 0;
  hornet.vy = 0;
  hornet.maxHp = 62;
  hornet.hp = 62;
  hornet.damageScale = 1;
  hornet.state = 'recover';
  hornet.stateTimer = MONSTER_SPECS.golden_hornet.recoverSec * 0.4;
  hornet.dyingTimer = 0;
  hornet.alerted = true;
  hornet.variant = 1;

  for (let i = 0; i < 4; i++) stepSimulation(sim, 0.03, emptyInput());
  assert.ok(hornet.vx > 0, `Expected golden_hornet to retreat (+x away from player), got vx=${hornet.vx}`);
  assert.ok(Math.cos(hornet.facingAngle) > 0, 'Expected retreating hornet to face away');
});

test('elder_golem: rare wild variants, uncommon mine guardians, torch fear rules, blind aggro, boulder throw, and wall-crash embestida', () => {
  // 1. Rare across outer biomes (including twilight_garden variant), absent from dawn_meadow
  assert.ok(getSurfaceBiomeMonsterPool('mossy_ruins').includes('elder_golem'));
  assert.ok(getSurfaceBiomeMonsterPool('twilight_garden').includes('elder_golem'));
  assert.ok(getSurfaceBiomeMonsterPool('golden_terrace').includes('elder_golem'));
  assert.equal(getSurfaceBiomeMonsterPool('dawn_meadow').includes('elder_golem'), false);

  // 2. Uncommon near surface mines (spawns beside some outer mines, NOT 100% of every mine)
  const sim = createSimulation(null, DEFAULT_WORLD_SEED);
  const allMines = getWorldSitesInBounds(-1600, -1600, 1600, 1600, sim.worldSeed, sim.worldGenConfig, false).filter(
    (s) => s.kind === 'mine' && s.active,
  );
  assert.ok(allMines.length >= 6, `Expected multiple surface mines across world scan, got ${allMines.length}`);

  let guardedMines = 0;
  let guardedSite: WorldSite | null = null;
  for (const mineSite of allMines) {
    for (const m of sim.monsters) m.active = false;
    sim.player.x = mineSite.centerTx * TILE_SIZE + TILE_SIZE / 2;
    sim.player.y = (mineSite.centerTy + 4) * TILE_SIZE + TILE_SIZE / 2;
    sim.player.invulnTimer = 20;
    ensureVisibleTiles(sim, true);
    const mineX = mineSite.centerTx * TILE_SIZE + TILE_SIZE / 2;
    const mineY = mineSite.centerTy * TILE_SIZE + TILE_SIZE / 2;
    const found = sim.monsters.find(
      (m) => m.active && m.kind === 'elder_golem' && Math.hypot(m.x - mineX, m.y - mineY) <= 148,
    );
    if (found) {
      guardedMines++;
      if (!guardedSite) guardedSite = mineSite;
      assert.equal(isSimPointBlocked(sim, found.x, found.y), false, 'Guardian must spawn on an unblocked tile');
      assert.equal(found.biomeVariant, 'mine');
    }
  }
  assert.ok(
    guardedMines >= 1 && guardedMines < allMines.length,
    `Expected uncommon mine guardians (1 <= ${guardedMines} < ${allMines.length})`,
  );

  // 3. Defeating a mine guardian records killed_guard:<siteId> so it does not respawn beside that mine
  assert.ok(guardedSite);
  for (const m of sim.monsters) m.active = false;
  sim.player.x = guardedSite.centerTx * TILE_SIZE + TILE_SIZE / 2;
  sim.player.y = (guardedSite.centerTy + 4) * TILE_SIZE + TILE_SIZE / 2;
  ensureVisibleTiles(sim, true);
  const guardian = sim.monsters.find((m) => m.active && m.kind === 'elder_golem')!;
  assert.ok(guardian);
  sim.player.hotbar[0] = { itemId: 'iron_sword', count: 1 };
  selectHotbarSlot(sim, 0);
  guardian.hp = 1;
  guardian.invulnTimer = 0;
  sim.player.x = guardian.x - 16;
  sim.player.y = guardian.y;
  sim.player.facingAngle = 0;
  sim.player.swingTimer = 0;
  sim.player.swingPhase = 'idle';
  stepSimulation(sim, 0.016, emptyInput({ actionJustPressed: true }));
  for (let i = 0; i < 8; i++) stepSimulation(sim, 0.03, emptyInput());
  assert.ok(
    sim.realizedVillageIds.has(`killed_guard:${guardedSite.id}`),
    'Expected defeated mine guardian to persist killed_guard key',
  );
  for (const m of sim.monsters) m.active = false;
  ensureVisibleTiles(sim, true);
  assert.equal(
    sim.monsters.filter((m) => m.active && m.kind === 'elder_golem').length,
    0,
    'Defeated mine guardian should not respawn beside the same mine',
  );

  // 3b. Most monsters ignore placed torches (slime/thorn_beetle still chase), while stalker & bat shy away
  const lightSim = createSimulation(null, DEFAULT_WORLD_SEED);
  lightSim.structuresByTile.clear();
  lightSim.player.invulnTimer = 20;
  for (const m of lightSim.monsters) m.active = false;
  lightSim.structuresByTile.set(tileKey(0, 0), {
    id: 'torch_test',
    tx: 0,
    ty: 0,
    x: lightSim.player.x,
    y: lightSim.player.y,
    kind: 'torch',
    hp: 30,
    maxHp: 30,
    hitFlash: 0,
    blocksMovement: false,
    lightRadius: 72,
  });
  const slimeMob = lightSim.monsters[0];
  slimeMob.active = true;
  slimeMob.id = lightSim.nextMonsterId++;
  slimeMob.kind = 'slime';
  slimeMob.x = lightSim.player.x + 28;
  slimeMob.y = lightSim.player.y;
  slimeMob.vx = 0;
  slimeMob.vy = 0;
  slimeMob.maxHp = 30;
  slimeMob.hp = 30;
  slimeMob.damageScale = 1;
  slimeMob.state = 'chase';
  slimeMob.dyingTimer = 0;
  slimeMob.alerted = true;

  const stalkerMob = lightSim.monsters[1];
  stalkerMob.active = true;
  stalkerMob.id = lightSim.nextMonsterId++;
  stalkerMob.kind = 'stalker';
  stalkerMob.x = lightSim.player.x + 28;
  stalkerMob.y = lightSim.player.y;
  stalkerMob.vx = 0;
  stalkerMob.vy = 0;
  stalkerMob.maxHp = 46;
  stalkerMob.hp = 46;
  stalkerMob.damageScale = 1;
  stalkerMob.state = 'chase';
  stalkerMob.dyingTimer = 0;
  stalkerMob.alerted = true;

  for (let i = 0; i < 6; i++) stepSimulation(lightSim, 0.03, emptyInput());
  assert.ok(slimeMob.vx < 0, `Expected slime to ignore torchlight and chase player (-x), got vx=${slimeMob.vx}`);
  assert.ok(stalkerMob.vx > 0 && String(stalkerMob.state) === 'wander', `Expected stalker to flee torchlight (+x), got vx=${stalkerMob.vx}`);

  // 4. Short-sighted aggro ("?" when player slips outside 96px) + boulder throw + blind wall-crash charge
  const testSim = createSimulation(null, DEFAULT_WORLD_SEED);
  testSim.structuresByTile.clear();
  testSim.player.invulnTimer = 20;
  testSim.player.dashTimer = 0;
  for (const m of testSim.monsters) m.active = false;
  for (const ep of testSim.enemyProjectiles) ep.active = false;

  const colossus = testSim.monsters[0];
  colossus.active = true;
  colossus.id = testSim.nextMonsterId++;
  colossus.kind = 'elder_golem';
  colossus.x = testSim.player.x + 120; // Outside 96px blind sight
  colossus.y = testSim.player.y;
  colossus.vx = 0;
  colossus.vy = 0;
  colossus.maxHp = MONSTER_SPECS.elder_golem.baseHp;
  colossus.hp = colossus.maxHp;
  colossus.damageScale = 1;
  colossus.state = 'chase';
  colossus.stateTimer = 0.5;
  colossus.dyingTimer = 0;
  colossus.variant = 1;
  colossus.alerted = true;

  stepSimulation(testSim, 0.02, emptyInput());
  assert.equal(colossus.state, 'wander', 'Expected elder_golem to lose target beyond 96px');
  assert.ok(testSim.callouts.some((c) => c.active && c.text === '?'));

  // Boulder throw on windup end when variant > 0
  colossus.x = testSim.player.x + 68;
  colossus.y = testSim.player.y;
  colossus.state = 'windup';
  colossus.stateTimer = 0.01;
  colossus.attackAngle = Math.PI;
  colossus.variant = 1;
  stepSimulation(testSim, 0.02, emptyInput());
  const boulder = testSim.enemyProjectiles.find((ep) => ep.active && ep.kind === 'boulder');
  assert.ok(boulder, 'Expected elder_golem throw windup to spawn an arcing boulder projectile');
  assert.equal(colossus.variant, -1, 'Expected elder_golem to alternate to charge next');

  // Violent straight-line blind charge when variant <= 0, crashing into a blocking obstacle with '¡Crash!'
  const wallTx = Math.floor((colossus.x + 24) / TILE_SIZE);
  const wallTy = Math.floor(colossus.y / TILE_SIZE);
  testSim.structuresByTile.set(tileKey(wallTx, wallTy), {
    id: `wall_${wallTx}_${wallTy}`,
    tx: wallTx,
    ty: wallTy,
    x: wallTx * TILE_SIZE + TILE_SIZE / 2,
    y: wallTy * TILE_SIZE + TILE_SIZE / 2,
    kind: 'stone_wall',
    hp: 99,
    maxHp: 99,
    hitFlash: 0,
    blocksMovement: true,
    lightRadius: 0,
  });
  colossus.x = wallTx * TILE_SIZE - 4;
  colossus.y = wallTy * TILE_SIZE + TILE_SIZE / 2;
  colossus.state = 'windup';
  colossus.stateTimer = 0.01;
  colossus.attackAngle = 0; // Charge right straight into the blocking stone_wall
  colossus.variant = -1;
  stepSimulation(testSim, 0.02, emptyInput());
  for (let i = 0; i < 6; i++) stepSimulation(testSim, 0.02, emptyInput());
  assert.ok(
    testSim.callouts.some((c) => c.active && c.text === '¡Crash!'),
    'Expected blind charge into blocking wall to trigger ¡Crash! callout',
  );
});

test('tech tree validates eras, prerequisites, organic progression, and mine surface snapshot tracking', () => {
  assert.equal(TECH_ERAS.length, 6, 'Expected 6 technology eras in progression book');
  const eraById = new Map(TECH_ERAS.map((e) => [e.id, e]));
  const nodeById = new Map(TECH_NODES.map((n) => [n.id, n]));
  assert.equal(nodeById.size, TECH_NODES.length, 'Tech node ids must be unique');

  for (const node of TECH_NODES) {
    const era = eraById.get(node.eraId);
    assert.ok(era, `Node ${node.id} must reference a valid era`);
    assert.equal(node.col, era.col, `Node ${node.id} col must match era col`);
    assert.ok(ITEM_DEFINITIONS[node.iconId], `Node ${node.id} iconId ${node.iconId} must exist`);
    for (const itemId of node.featuredItems) {
      assert.ok(ITEM_DEFINITIONS[itemId], `Node ${node.id} featured item ${itemId} must exist`);
    }
    const nodeIdx = TECH_NODES.indexOf(node);
    for (const prereqId of node.prereqs) {
      const parent = nodeById.get(prereqId);
      assert.ok(parent, `Node ${node.id} prereq ${prereqId} must exist`);
      assert.ok(
        parent.col <= node.col && TECH_NODES.indexOf(parent) < nodeIdx,
        `Node ${node.id} prereq ${prereqId} must precede it cleanly`,
      );
    }
  }

  // Fresh simulation evaluation: wood_tools is available, downstream nodes locked, upcoming flagged
  const sim = createSimulation(null, 424242);
  const hudStart = getHudSnapshot(sim);
  const evalStart = evaluateTechTree({
    discoveredItems: hudStart.discoveredItems,
    placedStructures: hudStart.placedStructureKinds,
    unlockedRecipeIds: hudStart.unlockedRecipeIds,
    backpackUnlocked: hudStart.backpackUnlocked,
    hasFarmPlot: hudStart.hasFarmPlot,
    treesChopped: hudStart.treesChopped,
    monstersDefeated: hudStart.monstersDefeated,
    itemsCrafted: hudStart.itemsCrafted,
  });
  const byIdStart = new Map(evalStart.map((e) => [e.definition.id, e]));
  assert.equal(byIdStart.get('wood_tools')?.status, 'available');
  assert.equal(byIdStart.get('stone_tools')?.status, 'locked');
  assert.equal(byIdStart.get('copper_smelting')?.status, 'locked');
  assert.equal(byIdStart.get('future_alchemy')?.status, 'locked');
  assert.equal(byIdStart.get('future_engineering')?.status, 'upcoming');

  const startSummary = getTechTreeSummary(evalStart);
  assert.equal(startSummary.totalActive, TECH_NODES.filter((n) => !n.upcoming).length);
  assert.equal(startSummary.completed, 0);

  // Progress through Era I -> Era II -> Era III (including surface workbench & farm plot)
  sim.discoveredItems.add('wood');
  sim.treesChopped = 2;
  sim.discoveredItems.add('workbench');
  sim.structuresByTile.set('10,10', {
    id: 'wb_test',
    tx: 10,
    ty: 10,
    x: 10 * TILE_SIZE + TILE_SIZE / 2,
    y: 10 * TILE_SIZE + TILE_SIZE / 2,
    kind: 'workbench',
    hp: 30,
    maxHp: 30,
    hitFlash: 0,
    blocksMovement: true,
    lightRadius: 0,
  });
  sim.discoveredItems.add('stone');
  sim.discoveredItems.add('stone_pick');
  sim.discoveredItems.add('coal');
  sim.discoveredItems.add('furnace');
  sim.farmPlotsByTile.set('12,12', {
    tx: 12,
    ty: 12,
    cropKind: 'wheat',
    stage: 0,
    plantedDay: 1,
    lastGrownDay: 1,
  });

  // Entering the mine must preserve surface placedStructureKinds & hasFarmPlot in HUD snapshot
  const mineSite = getWorldSitesInBounds(-120, -120, 120, 120, sim.worldSeed).find(
    (s) => s.kind === 'mine' && s.active,
  )!;
  assert.ok(mineSite, 'Expected an active mine site near spawn');
  assert.equal(enterMineSite(sim, mineSite), true);
  assert.equal(sim.activeZone, 'mine');
  const hudInMine = getHudSnapshot(sim);
  assert.ok(hudInMine.placedStructureKinds.includes('workbench'));
  assert.equal(hudInMine.hasFarmPlot, true);

  const evalProgressed = evaluateTechTree({
    discoveredItems: hudInMine.discoveredItems,
    placedStructures: hudInMine.placedStructureKinds,
    unlockedRecipeIds: hudInMine.unlockedRecipeIds,
    backpackUnlocked: hudInMine.backpackUnlocked,
    hasFarmPlot: hudInMine.hasFarmPlot,
    treesChopped: hudInMine.treesChopped,
    monstersDefeated: hudInMine.monstersDefeated,
    itemsCrafted: hudInMine.itemsCrafted,
  });
  const byIdProg = new Map(evalProgressed.map((e) => [e.definition.id, e]));
  assert.equal(byIdProg.get('wood_tools')?.status, 'completed');
  assert.equal(byIdProg.get('workbench_craft')?.status, 'completed');
  assert.equal(byIdProg.get('stone_tools')?.status, 'completed');
  assert.equal(byIdProg.get('coal_furnace')?.status, 'completed');
  assert.equal(byIdProg.get('copper_smelting')?.status, 'available');

  // Recipe info inspector lookup across all specialized workstations
  const pickInfo = getRecipeInfoForItem('copper_pick');
  assert.ok(pickInfo, 'Expected recipe info for copper_pick');
  assert.equal(pickInfo.stationLabel, 'Yunque');
  assert.ok(pickInfo.ingredientsSummary.includes('Cobre'));
  const potionInfo = getRecipeInfoForItem('healing_potion');
  assert.equal(potionInfo?.stationLabel, 'Mesa de Alquimia');
  const bannerInfo = getRecipeInfoForItem('camp_banner');
  assert.equal(bannerInfo?.stationLabel, 'Telar');
  const ringInfo = getRecipeInfoForItem('ruby_ring');
  assert.equal(ringInfo?.stationLabel, 'Mesa Arcana');
  const ingotInfo = getRecipeInfoForItem('copper_ingot');
  assert.ok(ingotInfo, 'Expected recipe info for copper_ingot');
  assert.equal(ingotInfo.stationLabel, 'Horno');
  assert.equal(getRecipeInfoForItem('crystal')?.stationLabel, 'Mesa de Trabajo');
  assert.equal(getRecipeInfoForItem('gold_ore'), null);
});

test('catalog integrity & Batch 1 mineral/gem items, sprites, smelting, mining, armor visuals, torches, and search filtering work end-to-end', () => {
  const itemIds = Object.keys(ITEM_DEFINITIONS) as ItemId[];
  assert.ok(itemIds.length >= 165, `Expected at least 165 total items, got ${itemIds.length}`);

  // 1. Every ItemId has a valid 14x14 sprite pattern with all non-'.' glyphs defined in its palette
  for (const id of itemIds) {
    const def = ITEM_DEFINITIONS[id];
    assert.ok(def && def.id === id, `Invalid item definition for ${id}`);
    const sprite = getDropSpritePattern(id);
    assert.equal(sprite.rows.length, DROP_SPRITE_SIZE, `Sprite height mismatch for ${id}`);
    for (let r = 0; r < sprite.rows.length; r++) {
      const row = sprite.rows[r];
      assert.equal(row.length, DROP_SPRITE_SIZE, `Sprite row ${r} width mismatch for ${id}`);
      for (const ch of row) {
        if (ch !== '.') {
          assert.ok(sprite.palette[ch], `Missing palette color '${ch}' in sprite for ${id}`);
        }
      }
    }
  }

  // 2. Every recipe id is unique, outputs exist, ingredients exist, and unlockItems exist
  const recipeIds = new Set<string>();
  for (const recipe of CRAFTING_RECIPES) {
    assert.equal(recipeIds.has(recipe.id), false, `Duplicate recipe id: ${recipe.id}`);
    recipeIds.add(recipe.id);
    assert.ok(ITEM_DEFINITIONS[recipe.outputId], `Missing output item ${recipe.outputId} for ${recipe.id}`);
    for (const ing of recipe.ingredients) {
      assert.ok(ITEM_DEFINITIONS[ing.itemId], `Missing ingredient ${ing.itemId} for ${recipe.id}`);
      assert.ok(ing.count > 0);
    }
    for (const unlockId of recipe.unlockItems ?? []) {
      assert.ok(ITEM_DEFINITIONS[unlockId], `Missing unlock item ${unlockId} for ${recipe.id}`);
    }
  }

  // 3. Batch 1 smelting & steel furnace chain
  assert.equal(getFurnaceSmeltSpec('silver_ore')?.outputId, 'silver_ingot');
  assert.equal(getFurnaceSmeltSpec('gold_ore')?.outputId, 'gold_ingot');
  assert.equal(getFurnaceSmeltSpec('iron_ingot')?.outputId, 'steel_ingot');

  // 4. Deep mine spawning generates silver, gold, ruby, sapphire, emerald, amethyst
  const mineLayout = generateMineLayout(424242, 'mine_batch1', 1);
  const foundOres = new Set<string>();
  for (let ty = -85; ty <= 85; ty++) {
    for (let tx = -85; tx <= 85; tx++) {
      const rock = generateMineRockForTile(tx, ty, mineLayout.seed);
      if (rock?.oreKind) foundOres.add(rock.oreKind);
      const stone = generateMineStoneForTile(tx, ty, mineLayout.seed);
      if (stone) foundOres.add(stone.oreKind);
    }
  }
  for (const ore of ['copper', 'iron', 'silver', 'gold', 'crystal', 'ruby', 'sapphire', 'emerald', 'amethyst'] as const) {
    assert.ok(foundOres.has(ore), `Expected oreKind '${ore}' to generate in mine`);
    assert.ok(ORE_DROP_SPECS[ore].dropItemId, `Expected drop spec for '${ore}'`);
  }

  // 5. Tier 5 gold ore rejection with iron_pick (T4) vs silver_pick (T5) mining gold
  const sim = createSimulation(null, 424242);
  const mineSite = getWorldSitesInBounds(-120, -120, 120, 120, sim.worldSeed).find(
    (s) => s.kind === 'mine' && s.active,
  )!;
  activateMineFloor(sim, mineSite.id, 1);
  sim.player.hotbar[1] = null;
  sim.player.hotbar[2] = null;
  sim.player.hotbar[3] = null;
  sim.player.hotbar[4] = null;
  const goldKey = tileKey(1, 0);
  sim.stonesByTile.set(goldKey, {
    id: 'test_gold_vein',
    tx: 1,
    ty: 0,
    x: 1 * TILE_SIZE + TILE_SIZE / 2,
    y: TILE_SIZE / 2,
    oreKind: 'gold',
    hp: 10,
    maxHp: getStoneMaxHp('gold', 'small'),
    depleted: false,
    regrowTimer: 0,
    hitFlash: 0,
    size: 'small',
  });
  sim.player.x = TILE_SIZE / 2;
  sim.player.y = TILE_SIZE / 2;
  sim.player.facingAngle = 0;

  assert.equal(getOreRequiredTier('gold'), 5);
  sim.player.hotbar[0] = { itemId: 'iron_pick', count: 1 };
  selectHotbarSlot(sim, 0);
  stepSimulation(sim, 0.016, emptyInput({ actionJustPressed: true }));
  for (let i = 0; i < 35; i++) stepSimulation(sim, 0.02, emptyInput());
  assert.equal(sim.stonesByTile.get(goldKey)?.depleted, false, 'Tier 4 iron_pick must not break tier 5 gold');

  sim.player.hotbar[0] = { itemId: 'silver_pick', count: 1 };
  stepSimulation(sim, 0.016, emptyInput({ actionJustPressed: true }));
  for (let i = 0; i < 45; i++) stepSimulation(sim, 0.02, emptyInput());
  assert.equal(sim.stonesByTile.get(goldKey)?.depleted, true);
  assert.ok(countItemInInventory(sim.player.hotbar, sim.player.backpack, 'gold_ore') >= 1);

  // 6. Silver / Gold / Steel armor defense bonuses + data-driven player visual colors + gem rings
  const eq = [
    { itemId: 'steel_helm' as ItemId, count: 1 },
    { itemId: 'gold_plate' as ItemId, count: 1 },
    { itemId: 'silver_greaves' as ItemId, count: 1 },
    null,
  ];
  const acc = [
    { itemId: 'ruby_ring' as ItemId, count: 1 },
    { itemId: 'emerald_ring' as ItemId, count: 1 },
    { itemId: 'sapphire_ring' as ItemId, count: 1 },
    { itemId: 'amethyst_ring' as ItemId, count: 1 },
    null,
    null,
  ];
  const bonuses = computeTotalGearBonuses(eq, acc);
  assert.ok(bonuses.damageReduction >= 0.7, `Expected armor damageReduction cap (0.7), got ${bonuses.damageReduction}`);
  assert.ok(bonuses.bonusMaxHp >= 100, `Expected combined armor+rings bonusMaxHp, got ${bonuses.bonusMaxHp}`);
  assert.ok(bonuses.mightMult >= 1.2, 'Expected ruby_ring mightMult bonus');
  assert.ok(bonuses.passiveRegen >= 1.0, 'Expected emerald_ring passiveRegen bonus');
  assert.ok(bonuses.moveSpeedMult >= 1.2, 'Expected sapphire_ring + silver_greaves speed bonus');
  assert.ok(bonuses.lightRadiusBonus >= 20 && bonuses.pickupRadiusMult >= 1.3, 'Expected amethyst_ring aura + magnet bonus');

  const vis = resolveEquipmentVisuals(eq, acc, false);
  const parts = resolvePlayerVisualParts({}, false, vis);
  assert.equal(parts.hatColor, ITEM_DEFINITIONS.steel_helm.armorColors!.main);
  assert.equal(parts.shirtColor, ITEM_DEFINITIONS.gold_plate.armorColors!.main);
  assert.equal(parts.bootColor, ITEM_DEFINITIONS.silver_greaves.armorColors!.main);

  // 7. Colored torch & metallic wall/floor placement + floor/torch helper checks
  assert.equal(isTorchStructureKind('ruby_torch'), true);
  assert.equal(isTorchStructureKind('crystal_torch'), true);
  assert.equal(isFloorKind('silver_floor'), true);
  assert.equal(isFloorKind('gold_floor'), true);

  sim.player.hotbar[2] = { itemId: 'ruby_torch', count: 2 };
  sim.player.hotbar[3] = { itemId: 'gold_floor', count: 2 };
  sim.player.hotbar[4] = { itemId: 'silver_wall', count: 2 };
  selectHotbarSlot(sim, 2);
  stepSimulation(sim, 0.016, emptyInput({ actionJustPressed: true, placeTile: { tx: 1, ty: 1 } }));
  const placedRubyTorch = sim.structuresByTile.get(tileKey(1, 1));
  assert.equal(placedRubyTorch?.kind, 'ruby_torch');
  assert.ok((placedRubyTorch?.lightRadius ?? 0) >= 48);

  selectHotbarSlot(sim, 3);
  stepSimulation(sim, 0.016, emptyInput({ actionJustPressed: true, placeTile: { tx: 2, ty: 1 } }));
  assert.equal(sim.floorsByTile.get(tileKey(2, 1))?.kind, 'gold_floor');

  selectHotbarSlot(sim, 4);
  stepSimulation(sim, 0.016, emptyInput({ actionJustPressed: true, placeTile: { tx: 2, ty: 0 } }));
  assert.equal(sim.structuresByTile.get(tileKey(2, 0))?.kind, 'silver_wall');

  // 8. Accent-insensitive recipe search filtering (by output name, material name, and category)
  assert.equal(normalizeSearchText('Antorcha de Rubí'), 'antorcha de rubi');
  const rubyHits = filterCraftingRecipes(CRAFTING_RECIPES, ITEM_DEFINITIONS, {
    tab: 'all',
    query: 'rubi',
  });
  assert.ok(rubyHits.some((r) => r.outputId === 'ruby_torch'));
  assert.ok(rubyHits.some((r) => r.outputId === 'ruby_ring'));

  const steelIngredientHits = filterCraftingRecipes(CRAFTING_RECIPES, ITEM_DEFINITIONS, {
    tab: 'mine',
    query: 'lingote de acero',
  });
  assert.ok(steelIngredientHits.some((r) => r.outputId === 'steel_pick'));
  assert.equal(steelIngredientHits.some((r) => r.outputId === 'steel_helm'), false, 'mine tab excludes clothing');
});

test('Batch 2 alchemy, tavern foods, decor, wooden_barrel storage, alchemy_table, training_dummy, buffs, and weapons work end-to-end', () => {
  // 1. Catalog reaches 650+ items (with 10 stone varieties, masonry bundles, mine curiosities) and all have valid 14x14 sprites
  const itemIds = Object.keys(ITEM_DEFINITIONS) as ItemId[];
  assert.ok(itemIds.length >= 650, `Expected at least 650 total items, got ${itemIds.length}`);
  for (const id of itemIds) {
    const sprite = getDropSpritePattern(id);
    assert.equal(sprite.rows.length, DROP_SPRITE_SIZE, `Sprite height mismatch for ${id}`);
    for (let r = 0; r < sprite.rows.length; r++) {
      const row = sprite.rows[r];
      assert.equal(row.length, DROP_SPRITE_SIZE, `Sprite row ${r} width mismatch for ${id}`);
      for (const ch of row) {
        if (ch !== '.') {
          assert.ok(sprite.palette[ch], `Missing palette color '${ch}' in sprite for ${id}`);
        }
      }
    }
  }

  // 2. Furnace smelting for glass_vial from stone
  const vialSpec = getFurnaceSmeltSpec('stone');
  assert.ok(vialSpec, 'Expected stone -> glass_vial furnace smelt recipe');
  assert.equal(vialSpec.outputId, 'glass_vial');
  assert.equal(vialSpec.outputCount, 2);

  // 3. Defense & Light buffs from Batch 2 potions/foods
  const sim = createSimulation(null, 424242);
  sim.player.hotbar[0] = { itemId: 'ironskin_potion', count: 1 };
  sim.player.hotbar[1] = { itemId: 'night_owl_potion', count: 1 };
  assert.equal(tryConsumeFoodFromSlot(sim, 'hotbar', 0), true);
  assert.equal(tryConsumeFoodFromSlot(sim, 'hotbar', 1), true);
  assert.ok(getLightBuffBonus(sim) >= 32, 'Night owl potion should grant light radius buff');

  // Defense buff reduces incoming player damage
  const simNoDef = createSimulation(null, 424242);
  sim.player.hp = 100;
  simNoDef.player.hp = 100;
  const dmgWithBuff = applyIncomingPlayerDamage(sim, 40);
  const dmgWithoutBuff = applyIncomingPlayerDamage(simNoDef, 40);
  assert.ok(dmgWithBuff < dmgWithoutBuff, `Expected defense buff to reduce damage (${dmgWithBuff} < ${dmgWithoutBuff})`);

  // 4. wooden_barrel functional 15-slot container & save persistence
  assert.equal(isContainerStructureKind('wooden_barrel'), true);
  sim.player.x = 0;
  sim.player.y = 0;
  sim.player.hotbar[0] = { itemId: 'wooden_barrel', count: 1 };
  sim.player.hotbar[1] = { itemId: 'apple_pie', count: 3 };
  selectHotbarSlot(sim, 0);
  stepSimulation(sim, 0.016, emptyInput({ actionJustPressed: true, placeTile: { tx: 2, ty: 0 } }));
  const barrelKey = tileKey(2, 0);
  const barrel = sim.structuresByTile.get(barrelKey);
  assert.equal(barrel?.kind, 'wooden_barrel');
  assert.equal(barrel?.chestSlots?.length, 15);
  assert.equal(interactAtTile(sim, 2, 0), 'open_chest');
  assert.equal(sim.openChestKey, barrelKey);
  swapChestSlot(sim, barrelKey, 'hotbar', 1, 'chest', 0);
  assert.equal(barrel?.chestSlots?.[0]?.itemId, 'apple_pie');
  assert.equal(barrel?.chestSlots?.[0]?.count, 3);

  // 5. alchemy_table has its own station identity, opens alchemy modal, and rotates cleanly (2x1 <-> 1x2)
  sim.player.hotbar[0] = { itemId: 'alchemy_table', count: 1 };
  selectHotbarSlot(sim, 0);
  stepSimulation(sim, 0.016, emptyInput({ actionJustPressed: true, placeTile: { tx: 0, ty: 2 } }));
  const alchKey = tileKey(0, 2);
  const alch = sim.structuresByTile.get(alchKey);
  assert.equal(alch?.kind, 'alchemy_table');
  assert.equal(isNearStation(sim, 'alchemy_table'), true);
  assert.equal(isNearStation(sim, 'workbench'), false);
  assert.equal(interactAtTile(sim, 0, 2), 'open_alchemy');
  const alchHud = getHudSnapshot(sim);
  assert.equal(alchHud.openWorkbenchKey, alchKey);
  assert.equal(alchHud.openStationKind, 'alchemy_table');
  assert.equal(alchHud.nearAlchemyTable, true);
  assert.equal(rotatePlacedStructure(sim, alch!), true);
  assert.equal(getStructureFootprint('alchemy_table', alch!.rotation ?? 0).w, 1);

  // 6. training_dummy takes melee sparring hits & pops damage without breaking, pickaxe dismantles
  sim.player.hotbar[0] = { itemId: 'training_dummy', count: 1 };
  sim.player.hotbar[1] = { itemId: 'sun_blade', count: 1 };
  sim.player.hotbar[2] = { itemId: 'iron_pick', count: 1 };
  selectHotbarSlot(sim, 0);
  stepSimulation(sim, 0.016, emptyInput({ actionJustPressed: true, placeTile: { tx: -2, ty: 0 } }));
  const dummyKey = tileKey(-2, 0);
  const dummy = sim.structuresByTile.get(dummyKey);
  assert.equal(dummy?.kind, 'training_dummy');
  const initialDummyHp = dummy!.hp;

  selectHotbarSlot(sim, 1);
  sim.player.facingAngle = Math.PI;
  stepSimulation(sim, 0.016, emptyInput({ actionJustPressed: true }));
  for (let i = 0; i < 20; i++) stepSimulation(sim, 0.02, emptyInput());
  assert.equal(sim.structuresByTile.has(dummyKey), true, 'Sword swing must not break training_dummy');
  assert.equal(dummy!.hp, initialDummyHp);
  assert.ok(sim.hitComboCount >= 1, 'Sparring with training_dummy increments hit combo');
  assert.ok(sim.callouts.some((c) => c.active && c.text.startsWith('-')), 'Sparring pops damage callout');

  selectHotbarSlot(sim, 2);
  for (let s = 0; s < 4; s++) {
    stepSimulation(sim, 0.016, emptyInput({ actionJustPressed: true, placeTile: { tx: -2, ty: 0 } }));
    for (let i = 0; i < 20; i++) stepSimulation(sim, 0.03, emptyInput());
  }
  assert.equal(sim.structuresByTile.has(dummyKey), false, 'Pickaxe should dismantle training_dummy');

  // 7. Batch 2 floors, walls/fences, gear visuals (royal_crown, alchemist_coat, shadow_cloak), and save roundtrip
  sim.player.hotbar[3] = { itemId: 'red_carpet', count: 2 };
  sim.player.hotbar[4] = { itemId: 'brick_wall', count: 2 };
  selectHotbarSlot(sim, 3);
  stepSimulation(sim, 0.016, emptyInput({ actionJustPressed: true, placeTile: { tx: 1, ty: 1 } }));
  assert.equal(sim.floorsByTile.get(tileKey(1, 1))?.kind, 'red_carpet');

  selectHotbarSlot(sim, 4);
  stepSimulation(sim, 0.016, emptyInput({ actionJustPressed: true, placeTile: { tx: 3, ty: 1 } }));
  assert.equal(sim.structuresByTile.get(tileKey(3, 1))?.kind, 'brick_wall');

  const eq2 = [
    { itemId: 'royal_crown' as ItemId, count: 1 },
    { itemId: 'alchemist_coat' as ItemId, count: 1 },
    null,
    { itemId: 'shadow_cloak' as ItemId, count: 1 },
  ];
  const acc2 = [
    { itemId: 'lucky_clover' as ItemId, count: 1 },
    { itemId: 'lantern_belt' as ItemId, count: 1 },
    { itemId: 'iron_shield' as ItemId, count: 1 },
    null,
    null,
    null,
  ];
  const gear2 = computeTotalGearBonuses(eq2, acc2);
  assert.ok(gear2.lightRadiusBonus >= 30, 'lantern_belt should grant light aura bonus');
  assert.ok(gear2.damageReduction >= 0.55, 'alchemist_coat + royal_crown + iron_shield should stack defense');
  const vis2 = resolveEquipmentVisuals(eq2, acc2, false);
  const parts2 = resolvePlayerVisualParts({}, false, vis2);
  assert.equal(parts2.hatColor, ITEM_DEFINITIONS.royal_crown.armorColors!.main);
  assert.equal(parts2.shirtColor, ITEM_DEFINITIONS.alchemist_coat.armorColors!.main);
  assert.equal(parts2.equipment.cape, 'shadow_cloak');

  // Search filtering finds Batch 2 recipes cleanly (accent-insensitive)
  const potionHits = filterCraftingRecipes(CRAFTING_RECIPES, ITEM_DEFINITIONS, {
    tab: 'all',
    query: 'pocion',
  });
  assert.ok(potionHits.some((r) => r.outputId === 'healing_potion'));
  assert.ok(potionHits.some((r) => r.outputId === 'night_owl_potion'));

  // Barrel contents persist across save/load
  const saved = serializeSurvivalData(sim);
  const reloaded = createSimulation(saved, 424242);
  const reloadedBarrel = reloaded.structuresByTile.get(barrelKey);
  assert.equal(reloadedBarrel?.kind, 'wooden_barrel');
  assert.equal(reloadedBarrel?.chestSlots?.[0]?.itemId, 'apple_pie');
  assert.equal(reloadedBarrel?.chestSlots?.[0]?.count, 3);
});

test('specialized workstations (anvil, alchemy_table, loom, arcane_table) isolate recipes, open dedicated modals, rotate, and craft banners cleanly', () => {
  // 1. Campfire contains strictly food/cooking recipes (0 potions), while all potions live on alchemy_table
  const campfirePotions = CRAFTING_RECIPES.filter(
    (r) => r.station === 'campfire' && r.outputId.endsWith('_potion'),
  );
  assert.equal(campfirePotions.length, 0, 'Campfire must not contain potion recipes');
  const alchemyPotions = CRAFTING_RECIPES.filter((r) => r.station === 'alchemy_table');
  assert.equal(alchemyPotions.length, 14, 'Expected all 14 potion/tonic recipes assigned to alchemy_table');

  // 2. Verify workstation specialization across anvil, loom, arcane_table
  const expectedStations: Array<[string, string]> = [
    ['iron_sword', 'anvil'],
    ['copper_helm', 'anvil'],
    ['iron_fence', 'anvil'],
    ['cloth_from_fiber', 'loom'],
    ['traveler_tunic', 'loom'],
    ['cozy_bed', 'loom'],
    ['camp_banner', 'loom'],
    ['crimson_flag', 'loom'],
    ['royal_banner', 'loom'],
    ['ruby_ring', 'arcane_table'],
    ['sun_blade', 'arcane_table'],
    ['amethyst_staff', 'arcane_table'],
    ['crystal_lamp', 'arcane_table'],
    ['ancient_altar', 'arcane_table'],
  ];
  for (const [recipeId, station] of expectedStations) {
    const recipe = CRAFTING_RECIPES.find((r) => r.id === recipeId);
    assert.ok(recipe, `Missing recipe ${recipeId}`);
    assert.equal(recipe.station, station, `Recipe ${recipeId} should require ${station}`);
  }

  // 3. Starter simulation near starter campfire (-3, -2) CANNOT craft healing_potion without alchemy_table
  const sim = createSimulation(null, 424242);
  sim.player.backpack = createEmptyBackpack(15);
  sim.player.x = -3 * TILE_SIZE + TILE_SIZE / 2;
  sim.player.y = -2 * TILE_SIZE + TILE_SIZE / 2;
  sim.player.hotbar = [{ itemId: 'workbench', count: 1 }, null, null, null, null];
  addItemToInventory(sim.player.hotbar, sim.player.backpack, 'glass_vial', 6);
  addItemToInventory(sim.player.hotbar, sim.player.backpack, 'glow_mushroom', 4);
  addItemToInventory(sim.player.hotbar, sim.player.backpack, 'copper_ingot', 12);
  addItemToInventory(sim.player.hotbar, sim.player.backpack, 'berry', 10);
  addItemToInventory(sim.player.hotbar, sim.player.backpack, 'honey', 6);
  addItemToInventory(sim.player.hotbar, sim.player.backpack, 'iron_ingot', 12);
  addItemToInventory(sim.player.hotbar, sim.player.backpack, 'silver_ingot', 6);
  addItemToInventory(sim.player.hotbar, sim.player.backpack, 'amethyst', 4);
  addItemToInventory(sim.player.hotbar, sim.player.backpack, 'wood', 28);
  addItemToInventory(sim.player.hotbar, sim.player.backpack, 'fiber', 16);
  addItemToInventory(sim.player.hotbar, sim.player.backpack, 'ruby', 6);
  addItemToInventory(sim.player.hotbar, sim.player.backpack, 'gold_ingot', 8);
  addItemToInventory(sim.player.hotbar, sim.player.backpack, 'stone', 30);
  addItemToInventory(sim.player.hotbar, sim.player.backpack, 'coal', 12);
  addItemToInventory(sim.player.hotbar, sim.player.backpack, 'leather', 6);
  addItemToInventory(sim.player.hotbar, sim.player.backpack, 'crystal', 10);

  assert.equal(isNearStation(sim, 'campfire'), true);
  assert.equal(tryCraftById(sim, 'healing_potion'), false, 'Campfire alone cannot brew potions');
  assert.equal(tryCraftById(sim, 'iron_sword'), false, 'Cannot forge iron_sword without anvil');
  assert.equal(tryCraftById(sim, 'camp_banner'), false, 'Cannot weave camp_banner without loom');
  assert.equal(tryCraftById(sim, 'ruby_ring'), false, 'Cannot imbue ruby_ring without arcane_table');

  // 4. Craft anvil, loom, alchemy_table, arcane_table only after placing a workbench
  assert.equal(tryCraftById(sim, 'anvil'), false, 'Cannot craft anvil without workbench');
  selectHotbarSlot(sim, 0);
  stepSimulation(sim, 0.016, emptyInput({ actionJustPressed: true, placeTile: { tx: -2, ty: 0 } }));
  assert.equal(sim.structuresByTile.get(tileKey(-2, 0))?.kind, 'workbench');
  assert.equal(tryCraftById(sim, 'anvil'), true);
  assert.equal(tryCraftById(sim, 'loom'), true);
  assert.equal(tryCraftById(sim, 'alchemy_table'), true);
  assert.equal(tryCraftById(sim, 'arcane_table'), true);

  // Place anvil, alchemy_table, loom, arcane_table around player & verify interactAtTile, HUD flags, crafting, rotation, and banners
  sim.structuresByTile.clear();
  sim.player.x = TILE_SIZE * 0.5;
  sim.player.y = TILE_SIZE * 0.5;
  sim.player.hotbar = [
    { itemId: 'anvil', count: 1 },
    { itemId: 'alchemy_table', count: 1 },
    { itemId: 'loom', count: 1 },
    { itemId: 'arcane_table', count: 1 },
    null,
  ];
  selectHotbarSlot(sim, 0);
  stepSimulation(sim, 0.016, emptyInput({ actionJustPressed: true, placeTile: { tx: 2, ty: 0 } }));
  selectHotbarSlot(sim, 1);
  stepSimulation(sim, 0.016, emptyInput({ actionJustPressed: true, placeTile: { tx: 0, ty: 2 } }));
  selectHotbarSlot(sim, 2);
  stepSimulation(sim, 0.016, emptyInput({ actionJustPressed: true, placeTile: { tx: -2, ty: 0 } }));
  selectHotbarSlot(sim, 3);
  stepSimulation(sim, 0.016, emptyInput({ actionJustPressed: true, placeTile: { tx: 0, ty: -2 } }));

  const hudAll = getHudSnapshot(sim);
  assert.equal(hudAll.nearAnvil, true);
  assert.equal(hudAll.nearAlchemyTable, true);
  assert.equal(hudAll.nearLoom, true);
  assert.equal(hudAll.nearArcaneTable, true);

  // Each station opens its dedicated modal kind
  assert.equal(interactAtTile(sim, 2, 0), 'open_anvil');
  assert.equal(getHudSnapshot(sim).openStationKind, 'anvil');
  assert.equal(interactAtTile(sim, 0, 2), 'open_alchemy');
  assert.equal(getHudSnapshot(sim).openStationKind, 'alchemy_table');
  assert.equal(interactAtTile(sim, -2, 0), 'open_loom');
  assert.equal(getHudSnapshot(sim).openStationKind, 'loom');
  assert.equal(interactAtTile(sim, 0, -2), 'open_arcane');
  assert.equal(getHudSnapshot(sim).openStationKind, 'arcane_table');

  // Rotating 2x1 loom and arcane_table switches footprint to 1x2
  const loomStruct = sim.structuresByTile.get(tileKey(-2, 0))!;
  const arcaneStruct = sim.structuresByTile.get(tileKey(0, -2))!;
  assert.equal(rotatePlacedStructure(sim, loomStruct), true);
  assert.equal(getStructureFootprint('loom', loomStruct.rotation ?? 0).w, 1);
  assert.equal(rotatePlacedStructure(sim, arcaneStruct), true);
  assert.equal(getStructureFootprint('arcane_table', arcaneStruct.rotation ?? 0).w, 1);

  // Replenish inventory cleanly with enough free slots and verify crafting succeeds at each specialized station
  sim.player.hotbar = [null, null, null, null, null];
  sim.player.backpack = createEmptyBackpack(15);
  addItemToInventory(sim.player.hotbar, sim.player.backpack, 'water_flask', 2);
  addItemToInventory(sim.player.hotbar, sim.player.backpack, 'sun_flower', 2);
  addItemToInventory(sim.player.hotbar, sim.player.backpack, 'berry', 4);
  addItemToInventory(sim.player.hotbar, sim.player.backpack, 'iron_ingot', 8);
  addItemToInventory(sim.player.hotbar, sim.player.backpack, 'wood', 6);
  addItemToInventory(sim.player.hotbar, sim.player.backpack, 'leather', 3);
  addItemToInventory(sim.player.hotbar, sim.player.backpack, 'coal', 6);
  addItemToInventory(sim.player.hotbar, sim.player.backpack, 'cloth', 4);
  addItemToInventory(sim.player.hotbar, sim.player.backpack, 'fiber', 4);
  addItemToInventory(sim.player.hotbar, sim.player.backpack, 'gold_ingot', 5);
  addItemToInventory(sim.player.hotbar, sim.player.backpack, 'ruby', 4);
  addItemToInventory(sim.player.hotbar, sim.player.backpack, 'crystal', 3);
  assert.equal(tryCraftById(sim, 'healing_potion'), true);
  assert.equal(tryCraftById(sim, 'iron_sword'), true);
  assert.equal(tryCraftById(sim, 'camp_banner'), true);
  assert.equal(tryCraftById(sim, 'ruby_ring'), true);

  assert.equal(countItemInInventory(sim.player.hotbar, sim.player.backpack, 'camp_banner') >= 1, true);
  sim.player.hotbar[0] = { itemId: 'camp_banner', count: 1 };
  selectHotbarSlot(sim, 0);
  stepSimulation(sim, 0.016, emptyInput({ actionJustPressed: true, placeTile: { tx: 1, ty: 1 } }));
  const placedBanner = sim.structuresByTile.get(tileKey(1, 1));
  assert.equal(placedBanner?.kind, 'camp_banner');
  assert.equal(placedBanner?.blocksMovement, false);
});

test('batch3Systems pure rules cover fishing biomes/weather/time, treasure crates, grass seed pools, arrows, and weapon swing speed', () => {
  // Mine fishing rolls abyssal fish and loot
  const abyssal = rollFishingCatch({
    zone: 'mine',
    biome: 'dawn_meadow',
    dayPhase: 'Noche',
    weather: 'clear',
    rand: () => 0.2,
  });
  assert.equal(abyssal.itemId, 'abyssal_mine_fish');

  const mineCrate = rollFishingCatch({
    zone: 'mine',
    biome: 'dawn_meadow',
    dayPhase: 'Noche',
    weather: 'clear',
    rand: () => 0.78,
  });
  assert.equal(mineCrate.itemId, 'treasure_crate');

  // Rain weather unlocks rain_lightning_fish, golden terrace/dawn unlocks golden_carp, normal river gives river_trout
  const lightning = rollFishingCatch({
    zone: 'surface',
    biome: 'dawn_meadow',
    dayPhase: 'Día',
    weather: 'rain',
    rand: () => 0.3,
  });
  assert.equal(lightning.itemId, 'rain_lightning_fish');

  const carp = rollFishingCatch({
    zone: 'surface',
    biome: 'golden_terrace',
    dayPhase: 'Día',
    weather: 'clear',
    rand: () => 0.3,
  });
  assert.equal(carp.itemId, 'golden_carp');

  const trout = rollFishingCatch({
    zone: 'surface',
    biome: 'mossy_ruins',
    dayPhase: 'Día',
    weather: 'clear',
    rand: () => 0.5,
  });
  assert.equal(trout.itemId, 'river_trout');

  // Treasure crate loot returns >=2 items
  const crateLoot = rollTreasureCrateLoot(() => 0.4);
  assert.ok(crateLoot.length >= 2);
  assert.ok(crateLoot.some((r) => ITEM_DEFINITIONS[r.itemId]?.category === 'resource' || Boolean(r.itemId)));

  // Grass seed drops cover all 8 crops across rolls
  const rolledSeeds = new Set<string>();
  for (let i = 0; i < 100; i++) {
    const s = rollGrassSeedDrop('dawn_meadow', () => (i / 100) * 0.33);
    if (s) rolledSeeds.add(s);
  }
  for (const crop of ALL_CROP_KINDS) {
    assert.equal(rolledSeeds.has(CROP_HARVEST_SPECS[crop].seedId), true, `Missing seed drop for ${crop}`);
  }

  // Arrow ammo counting and consumption across hotbar + backpack + wheelbarrow
  const hb = new Array(5).fill(null);
  const bp = new Array(15).fill(null);
  const wb = [{ itemId: 'fire_arrow' as const, count: 2 }];
  assert.equal(countTotalArrows(hb, bp, wb), 2);
  assert.equal(consumeOneAvailableArrow(hb, bp, wb), 'fire_arrow');
  assert.equal(countTotalArrows(hb, bp, wb), 1);

  // Dagger swings faster than sword, mace swings slower, fury speeds up
  const daggerDur = getWeaponSwingDuration(0.32, 1, ITEM_DEFINITIONS.iron_dagger, false);
  const maceDur = getWeaponSwingDuration(0.32, 1, ITEM_DEFINITIONS.iron_warhammer, false);
  const furyDaggerDur = getWeaponSwingDuration(0.32, 1, ITEM_DEFINITIONS.iron_dagger, true);
  assert.ok(daggerDur < 0.22);
  assert.ok(maceDur > 0.36);
  assert.ok(furyDaggerDur < daggerDur);

  // Multi-buff dishes + mana potions
  assert.equal(getConsumableBuffs(ITEM_DEFINITIONS.abyssal_storm_feast).length, 2);
  const fullPlayer = {
    hp: 100,
    maxHp: 100,
    hunger: 100,
    maxHunger: 100,
    mana: 100,
    maxMana: 100,
    activeBuffs: [],
  };
  assert.equal(isConsumableUsableOrNeeded(fullPlayer, ITEM_DEFINITIONS.mana_potion), false);
  assert.equal(
    isConsumableUsableOrNeeded({ ...fullPlayer, mana: 40 }, ITEM_DEFINITIONS.mana_potion),
    true,
  );
  assert.equal(getHerbItemForTuftKind('fire_leaf'), 'fire_leaf');
  assert.equal(getHerbItemForTuftKind('sun_flower'), 'sun_flower');
});

test('batch3 alchemy requires water for water_flask, brews biome potions, and applies mana, mining, magnet, and venom buffs', () => {
  const sim = createSimulation(null, 424242);
  sim.player.hotbar = [
    { itemId: 'glass_vial', count: 4 },
    { itemId: 'village_well', count: 1 },
    { itemId: 'alchemy_table', count: 1 },
    { itemId: 'coal', count: 4 },
    { itemId: 'blue_mushroom', count: 4 },
  ];
  // Far from water in camp clearing: cannot fill water_flask
  assert.equal(getHudSnapshot(sim).nearWater, false);
  assert.equal(tryCraftById(sim, 'water_flask'), false);

  // Place village_well and alchemy_table nearby
  selectHotbarSlot(sim, 1);
  stepSimulation(sim, 0.016, emptyInput({ actionJustPressed: true, placeTile: { tx: 2, ty: 0 } }));
  selectHotbarSlot(sim, 2);
  stepSimulation(sim, 0.016, emptyInput({ actionJustPressed: true, placeTile: { tx: -2, ty: 0 } }));
  assert.equal(getHudSnapshot(sim).nearWater, true);
  assert.equal(getHudSnapshot(sim).nearAlchemyTable, true);

  // Craft 2 water_flasks then brew mana_potion and mining_potion
  assert.equal(tryCraftById(sim, 'water_flask'), true);
  assert.equal(tryCraftById(sim, 'water_flask'), true);
  assert.ok(countItemInInventory(sim.player.hotbar, sim.player.backpack, 'water_flask') >= 2);
  assert.equal(tryCraftById(sim, 'mana_potion'), true);
  assert.equal(tryCraftById(sim, 'mining_potion'), true);

  // Consume mana_potion when mana is low
  sim.player.mana = 25;
  const manaIdx = sim.player.hotbar.findIndex((s) => s?.itemId === 'mana_potion');
  assert.ok(manaIdx >= 0);
  assert.equal(tryConsumeFoodFromSlot(sim, 'hotbar', manaIdx), true);
  assert.ok(sim.player.mana >= 85);

  // Consume mining_potion -> mining buff active
  const minePotIdx = sim.player.hotbar.findIndex((s) => s?.itemId === 'mining_potion');
  assert.ok(minePotIdx >= 0);
  assert.equal(tryConsumeFoodFromSlot(sim, 'hotbar', minePotIdx), true);
  assert.equal(sim.player.activeBuffs.some((b) => b.kind === 'mining'), true);
});

test('batch3 weapons: spear reach, dagger speed, mace stun, bow + fire arrow, and gem staffs with mana & status effects', () => {
  const sim = createSimulation(null, 424242);
  sim.player.x = 0;
  sim.player.y = 0;
  sim.player.facingAngle = 0;

  const target = sim.monsters[0];
  target.active = true;
  target.kind = 'slime';
  target.x = 46;
  target.y = 0;
  target.vx = 0;
  target.vy = 0;
  target.hp = 300;
  target.maxHp = 300;
  target.dyingTimer = 0;
  target.hitFlash = 0;
  target.stunTimer = 0;
  target.burnTimer = 0;
  target.slowTimer = 0;
  target.poisonTimer = 0;

  // Copper dagger (reach 24) misses at 46px; iron_spear (reach 52) hits!
  sim.player.hotbar = [
    { itemId: 'copper_dagger', count: 1 },
    { itemId: 'iron_spear', count: 1 },
    { itemId: 'iron_warhammer', count: 1 },
    { itemId: 'wood_bow', count: 1 },
    { itemId: 'fire_arrow', count: 3 },
  ];
  selectHotbarSlot(sim, 0);
  stepSimulation(sim, 0.016, emptyInput({ actionJustPressed: true }));
  for (let i = 0; i < 20; i++) stepSimulation(sim, 0.02, emptyInput());
  assert.equal(target.hp, 300, 'Dagger should miss distant monster at 46px');

  target.x = 44;
  target.y = 0;
  sim.player.x = 0;
  sim.player.y = 0;
  sim.player.facingAngle = 0;
  selectHotbarSlot(sim, 1);
  stepSimulation(sim, 0.016, emptyInput({ actionJustPressed: true }));
  for (let i = 0; i < 25; i++) stepSimulation(sim, 0.02, emptyInput());
  assert.ok(target.hp < 300, 'Iron spear should strike at 44px reach');

  // Iron warhammer stuns monster at melee range
  target.x = 20;
  target.y = 0;
  target.vx = 0;
  target.vy = 0;
  selectHotbarSlot(sim, 2);
  stepSimulation(sim, 0.016, emptyInput({ actionJustPressed: true }));
  for (let i = 0; i < 30; i++) stepSimulation(sim, 0.02, emptyInput());
  assert.ok((target.stunTimer ?? 0) > 0, 'Warhammer should stun hit monster');

  // Wood bow consumes 1 fire_arrow, fires arrow projectile, burns monster
  target.stunTimer = 0;
  target.x = 68;
  target.y = 0;
  target.vx = 0;
  target.vy = 0;
  const hpBeforeBow = target.hp;
  selectHotbarSlot(sim, 3);
  stepSimulation(sim, 0.016, emptyInput({ actionJustPressed: true }));
  for (let i = 0; i < 30; i++) stepSimulation(sim, 0.02, emptyInput());
  assert.equal(sim.player.hotbar[4]?.count, 2, 'Bow should consume 1 arrow');
  assert.ok(target.hp < hpBeforeBow, 'Fired arrow should hit monster at 68px');
  assert.ok((target.burnTimer ?? 0) > 0, 'Fire arrow should ignite monster');

  // Sapphire staff spends mana and chills/slows monster
  sim.player.hotbar[4] = { itemId: 'sapphire_staff', count: 1 };
  sim.player.mana = 100;
  target.x = 70;
  target.y = 0;
  target.vx = 0;
  target.vy = 0;
  const hpBeforeStaff = target.hp;
  selectHotbarSlot(sim, 4);
  stepSimulation(sim, 0.016, emptyInput({ actionJustPressed: true }));
  for (let i = 0; i < 12; i++) stepSimulation(sim, 0.02, emptyInput());
  assert.ok(sim.player.mana < 100, 'Staff should consume mana on cast');
  for (let i = 0; i < 25; i++) stepSimulation(sim, 0.02, emptyInput());
  assert.ok(target.hp < hpBeforeStaff, 'Magic bolt should hit monster');
  assert.ok((target.slowTimer ?? 0) > 0, 'Sapphire staff should slow hit monster');
});

test('batch3 crops, multi-buff dishes, mine/surface fishing, and treasure crate opening persist cleanly', () => {
  const sim = createSimulation(null, 424242);
  sim.player.hotbar[0] = { itemId: 'hoe', count: 1 };

  const newCrops = ['corn', 'tomato', 'potato', 'strawberry', 'sugarcane'] as const;
  for (let idx = 0; idx < newCrops.length; idx++) {
    const crop = newCrops[idx];
    const tx = idx + 1;
    const ty = 1;
    assert.equal(tillTileWithHoe(sim, tx, ty), true);
    assert.equal(plantSeedOnTile(sim, tx, ty, crop), true);
  }
  sim.dayNumber += 1;
  advanceFarmCropsForNewDay(sim);
  sim.dayNumber += 1;
  advanceFarmCropsForNewDay(sim);
  sim.dayNumber += 1;
  advanceFarmCropsForNewDay(sim);

  // Save/load preserves all 5 new crops at ripe stage
  const reloaded = createSimulation(serializeSurvivalData(sim));
  for (let idx = 0; idx < newCrops.length; idx++) {
    const plot = reloaded.farmPlotsByTile.get(tileKey(idx + 1, 1));
    assert.equal(plot?.cropKind, newCrops[idx]);
    assert.equal(plot?.stage, 3);
  }

  // Multi-buff dish grants both buffs & mana
  reloaded.player.mana = 20;
  reloaded.player.hunger = 20;
  reloaded.player.hp = 40;
  reloaded.player.hotbar[1] = { itemId: 'abyssal_storm_feast', count: 1 };
  assert.equal(tryConsumeFoodFromSlot(reloaded, 'hotbar', 1), true);
  assert.ok(reloaded.player.activeBuffs.some((b) => b.kind === 'fury'));
  assert.ok(reloaded.player.activeBuffs.some((b) => b.kind === 'regen'));
  assert.ok(reloaded.player.mana >= 70);

  // Opening treasure_crate yields multiple loot items
  reloaded.unlockedRecipeIds.clear();
  reloaded.player.hotbar = [{ itemId: 'treasure_crate', count: 1 }, null, null, null, null];
  assert.equal(tryConsumeFoodFromSlot(reloaded, 'hotbar', 0), true);
  const nonNullAfterCrate = reloaded.player.hotbar.filter(Boolean).length + reloaded.drops.filter((d) => d.active).length;
  assert.ok(nonNullAfterCrate >= 2);
});

test('shovel tiers, dirt/dirt_path crafting, digging terrain & empty plots, regrowth blocking, and grass restoration', () => {
  const sim = createSimulation(null, 424242);
  sim.player.x = 0;
  sim.player.y = 12;
  sim.player.facingAngle = 0;

  // All 4 shovel recipes exist + dirt_path (2 dirt -> 2 dirt_path)
  for (const id of ['wood_shovel', 'stone_shovel', 'copper_shovel', 'iron_shovel'] as const) {
    assert.equal(ITEM_DEFINITIONS[id].toolKind, 'shovel');
    assert.ok(CRAFTING_RECIPES.some((r) => r.outputId === id));
  }
  const pathRecipe = CRAFTING_RECIPES.find((r) => r.outputId === 'dirt_path');
  assert.ok(pathRecipe && pathRecipe.station === 'hand' && pathRecipe.outputCount === 2);

  // Craft wood_shovel (3 wood + 2 fiber)
  sim.player.hotbar = [
    { itemId: 'wood', count: 3 },
    { itemId: 'fiber', count: 2 },
    null,
    null,
    null,
  ];
  assert.equal(tryCraftById(sim, 'wood_shovel'), true);
  const shovelIdx = sim.player.hotbar.findIndex((s) => s?.itemId === 'wood_shovel');
  assert.ok(shovelIdx >= 0);
  selectHotbarSlot(sim, shovelIdx);

  // Digging tile (2, 1) with an uncut tuft cuts it, converts ground to loose_dirt, drops dirt, and blocks regrowth
  const tx = 2;
  const ty = 1;
  const key = tileKey(tx, ty);
  sim.tuftsByTile.set(key, [
    {
      id: `t:${key}:0`,
      tx,
      ty,
      x: tx * TILE_SIZE + 4,
      y: ty * TILE_SIZE + 4,
      kind: 'grass',
      hp: 8,
      maxHp: 8,
      isCut: false,
      regrowTimer: 0,
      bendX: 0,
      bendY: 0,
      bendVx: 0,
      bendVy: 0,
      phaseOffset: 0,
    },
  ]);
  const preview = getActionTargetPreview(sim, { tx, ty });
  assert.ok(preview && preview.mode === 'shovel_dig' && preview.valid);

  stepSimulation(sim, 0.016, emptyInput({ actionJustPressed: true, placeTile: { tx, ty } }));
  for (let i = 0; i < 30; i++) stepSimulation(sim, 0.02, emptyInput());
  assert.equal(sim.player.swingPhase, 'idle');
  assert.equal(sim.groundByTile.get(key)?.kind, 'loose_dirt');
  assert.equal(sim.tuftsByTile.get(key)?.[0].isCut, true);
  const dirtTotal =
    countItemInInventory(sim.player.hotbar, sim.player.backpack, 'dirt') +
    sim.drops.filter((d) => d.active && d.itemId === 'dirt').reduce((s, d) => s + d.count, 0);
  assert.ok(dirtTotal >= 1, 'Digging tile should drop dirt');

  // Cannot re-dig an already loose_dirt tile
  assert.equal(isTileDiggableWithShovel(sim, tx, ty), false);
  assert.equal(resolveShovelTarget(sim, { tx, ty }, 36), null);

  // Regrowth does NOT restore tufts on loose_dirt
  const tuft = sim.tuftsByTile.get(key)![0];
  tuft.regrowTimer = 0.01;
  stepSimulation(sim, 0.1, emptyInput());
  assert.equal(tuft.isCut, true, 'Tuft must not regrow on loose_dirt');

  // Placing wood_floor over loose_dirt and dismantling with hammer keeps loose_dirt intact
  sim.player.hotbar[1] = { itemId: 'wood_floor', count: 1 };
  sim.player.hotbar[2] = { itemId: 'wood_hammer', count: 1 };
  selectHotbarSlot(sim, 1);
  stepSimulation(sim, 0.016, emptyInput({ actionJustPressed: true, placeTile: { tx, ty } }));
  assert.equal(sim.floorsByTile.get(key)?.kind, 'wood_floor');
  assert.equal(sim.groundByTile.get(key)?.kind, 'loose_dirt');

  selectHotbarSlot(sim, 2);
  stepSimulation(sim, 0.016, emptyInput({ actionJustPressed: true, placeTile: { tx, ty } }));
  for (let i = 0; i < 30; i++) stepSimulation(sim, 0.02, emptyInput());
  assert.equal(sim.player.swingPhase, 'idle');
  assert.equal(sim.floorsByTile.has(key), false);
  assert.equal(sim.groundByTile.get(key)?.kind, 'loose_dirt');

  // Placing dirt (restore_grass) clears groundByTile and speeds up tuft regrowth
  sim.player.hotbar[3] = { itemId: 'dirt', count: 2 };
  selectHotbarSlot(sim, 3);
  stepSimulation(sim, 0.016, emptyInput({ actionJustPressed: true, placeTile: { tx, ty } }));
  assert.equal(sim.groundByTile.has(key), false);
  assert.ok(tuft.regrowTimer <= 18);

  // Craft dirt_path from 2 dirt and place a line in buildMode
  sim.player.hotbar = [
    { itemId: 'dirt', count: 4 },
    { itemId: 'wood_shovel', count: 1 },
    { itemId: 'hoe', count: 1 },
    null,
    null,
  ];
  assert.equal(tryCraftById(sim, 'dirt_path'), true);
  assert.equal(countItemInInventory(sim.player.hotbar, sim.player.backpack, 'dirt_path'), 2);
  const pathIdx = sim.player.hotbar.findIndex((s) => s?.itemId === 'dirt_path');
  selectHotbarSlot(sim, pathIdx);

  const guide = computeGuideLineTiles(sim, 'dirt_path', { tx: 2, ty: 1 }, { tx: 3, ty: 1 });
  assert.equal(guide.length, 2);
  assert.equal(guide.every((g) => g.itemId === 'dirt_path'), true);
  commitBuildGuide(sim, guide);
  for (let i = 0; i < 12; i++) stepSimulation(sim, 0.03, emptyInput());
  assert.equal(sim.groundByTile.get(tileKey(2, 1))?.kind, 'dirt_path');
  assert.equal(sim.groundByTile.get(tileKey(3, 1))?.kind, 'dirt_path');

  // Hoe can till over dirt_path (replacing groundByTile with farmPlot), and shovel can dig an empty farmPlot back into loose_dirt (but NOT a planted crop)
  assert.equal(tillTileWithHoe(sim, 2, 1), true);
  assert.equal(sim.groundByTile.has(tileKey(2, 1)), false);
  assert.ok(sim.farmPlotsByTile.has(tileKey(2, 1)));
  assert.equal(digTileWithShovel(sim, 2, 1), true);
  assert.equal(sim.farmPlotsByTile.has(tileKey(2, 1)), false);
  assert.equal(sim.groundByTile.get(tileKey(2, 1))?.kind, 'loose_dirt');

  // Planted farm plot cannot be dug with shovel
  assert.equal(tillTileWithHoe(sim, 2, 2), true);
  assert.equal(plantSeedOnTile(sim, 2, 2, 'wheat'), true);
  assert.equal(isTileDiggableWithShovel(sim, 2, 2), false);

  // Water & bridge tiles cannot be dug
  for (let wy = -60; wy <= 60; wy++) {
    for (let wx = -60; wx <= 60; wx++) {
      const tInfo = getTileInfo(wx, wy, sim.worldSeed, sim.worldGenConfig);
      if (tInfo.terrain === 'water' || tInfo.terrain === 'bridge') {
        assert.equal(isTileDiggableWithShovel(sim, wx, wy), false);
        wx = 999;
        wy = 999;
      }
    }
  }

  // Save/load and mine enter/exit preserve groundByTile
  const mineSite = getWorldSitesInBounds(-120, -120, 120, 120, sim.worldSeed, sim.worldGenConfig).find(
    (s) => s.kind === 'mine' && s.active,
  )!;
  assert.ok(mineSite);
  assert.equal(enterMineSite(sim, mineSite), true);
  assert.equal(sim.groundByTile.size, 0);
  assert.equal(exitMineToSurface(sim), true);
  assert.equal(sim.groundByTile.get(tileKey(2, 1))?.kind, 'loose_dirt');
  assert.equal(sim.groundByTile.get(tileKey(3, 1))?.kind, 'dirt_path');

  const reloaded = createSimulation(serializeSurvivalData(sim));
  assert.equal(reloaded.groundByTile.get(tileKey(2, 1))?.kind, 'loose_dirt');
  assert.equal(reloaded.groundByTile.get(tileKey(3, 1))?.kind, 'dirt_path');
});

test('optimization invariants: zero-bloat surface streaming, distant unmodified tile eviction, and cached HUD snapshot updates', () => {
  const sim = createSimulation(null, 424242);

  // Verify ensureVisibleTiles does not store empty tuft arrays or null entries
  ensureVisibleTiles(sim, true);
  for (const tufts of sim.tuftsByTile.values()) {
    assert.ok(tufts.length > 0, 'tuftsByTile should not retain empty arrays');
  }
  for (const tree of sim.treesByTile.values()) {
    assert.ok(tree !== null, 'treesByTile should not store null entries');
  }
  for (const stone of sim.stonesByTile.values()) {
    assert.ok(stone !== null, 'stonesByTile should not store null entries');
  }

  // Mark one distant tile as loose_dirt, seed >9000 distant unmodified keys, and move far away to trigger eviction
  const preservedKey = tileKey(12, 12);
  sim.groundByTile.set(preservedKey, { tx: 12, ty: 12, kind: 'loose_dirt' });
  sim.generatedSurfaceTiles.add(preservedKey);
  for (let i = 0; i < 9500; i++) {
    const fx = 200 + (i % 100);
    const fy = 200 + Math.floor(i / 100);
    sim.generatedSurfaceTiles.add(tileKey(fx, fy));
  }
  sim.player.x = 0;
  sim.player.y = 0;
  const sizeBeforeEviction = sim.generatedSurfaceTiles.size;
  ensureVisibleTiles(sim, true);
  assert.ok(sim.generatedSurfaceTiles.has(preservedKey), 'Modified ground tile must survive eviction');
  assert.ok(
    sim.generatedSurfaceTiles.size <= sizeBeforeEviction - 2000,
    `Distant unmodified tiles should be evicted (before=${sizeBeforeEviction}, after=${sim.generatedSurfaceTiles.size})`,
  );

  // getHudSnapshot cache refreshes when discoveredItems or inventory change
  const snap1 = getHudSnapshot(sim);
  const initialUnlockedCount = snap1.unlockedRecipeIds.length;
  discoverItem(sim, 'iron_ingot');
  discoverItem(sim, 'wood');
  discoverItem(sim, 'fiber');
  sim.player.hotbar[0] = { itemId: 'dirt', count: 5 };
  const snap2 = getHudSnapshot(sim);
  assert.ok(snap2.discoveredItems.includes('iron_ingot'));
  assert.ok(snap2.unlockedRecipeIds.length >= initialUnlockedCount);
  assert.equal(snap2.hotbar[0]?.itemId, 'dirt');
});

test('mobile joystick deadzone, look-only ring, progressive curve, floating anchor, and action-button aim', () => {
  // Deadzone (< 10% of maxR) -> zero movement & zero aim override
  const dead = computeVirtualJoystickVector(2, 1, 30, 0.1, 0.22);
  assert.equal(dead.moveX, 0);
  assert.equal(dead.moveY, 0);
  assert.equal(dead.lookOnly, false);
  assert.equal(dead.aimAngle, undefined);

  // Look-only ring (10%..22% of maxR) -> rotates aimAngle without moving player
  const look = computeVirtualJoystickVector(5, 0, 30, 0.1, 0.22);
  assert.equal(look.moveX, 0);
  assert.equal(look.moveY, 0);
  assert.equal(look.lookOnly, true);
  assert.ok(typeof look.aimAngle === 'number' && Math.abs(look.aimAngle) < 0.01);

  // Mid walk zone -> smooth progressive curve < linear 0.5, full rim -> 1.0
  const mid = computeVirtualJoystickVector(18, 0, 30, 0.1, 0.22);
  assert.equal(mid.lookOnly, false);
  assert.ok(mid.moveX > 0.3 && mid.moveX < 0.65);

  const full = computeVirtualJoystickVector(0, 60, 30, 0.1, 0.22);
  assert.ok(Math.abs(full.moveY - 1) < 0.001);
  assert.ok(Math.abs(full.knobY - 30) < 0.001);

  // Floating anchor clamps cleanly to maxAnchorShift
  const anchor = computeFloatingAnchorOffset(40, 30, 20);
  assert.ok(Math.abs(Math.hypot(anchor.anchorX, anchor.anchorY) - 20) < 0.01);

  // Action button aim ignores jitter < 10px, tracks 360° native and rotated landscape
  assert.equal(computeActionButtonAimAngle(4, 3, false, 10), undefined);
  const nativeRight = computeActionButtonAimAngle(16, 0, false, 10);
  assert.ok(nativeRight !== undefined && Math.abs(nativeRight) < 0.01);
  const landscapeUp = computeActionButtonAimAngle(20, 0, true, 10);
  assert.ok(landscapeUp !== undefined && Math.abs(landscapeUp + Math.PI / 2) < 0.01);
});

test('hold-to-mine fluidity: aimAngle look-only, no tool lunge, fast follow-chaining, vein priority, and corner sliding', () => {
  const sim = createSimulation(null, 424242);
  sim.player.x = 0;
  sim.player.y = 12;
  sim.player.facingAngle = 0;

  // 1. look-only aimAngle turns player without walking
  const startX = sim.player.x;
  const startY = sim.player.y;
  stepSimulation(sim, 0.02, emptyInput({ aimAngle: Math.PI / 2 }));
  assert.ok(Math.abs(sim.player.facingAngle - Math.PI / 2) < 0.01);
  assert.equal(sim.player.x, startX);
  assert.equal(sim.player.y, startY);

  // 2. Hold-to-mine with pickaxe does NOT lunge forward and chains swiftly without waiting full recover
  sim.player.facingAngle = 0;
  sim.player.hotbar[1] = { itemId: 'wood_pick', count: 1 };
  selectHotbarSlot(sim, 1);
  stepSimulation(sim, 0.016, emptyInput({ actionJustPressed: true, actionHeld: true }));
  let maxVxDuringPick = 0;
  let swingsStarted = 1;
  for (let i = 0; i < 25; i++) {
    const ev = stepSimulation(sim, 0.02, emptyInput({ actionHeld: true }));
    maxVxDuringPick = Math.max(maxVxDuringPick, Math.abs(sim.player.vx));
    if (ev.startedSwing) swingsStarted += 1;
  }
  assert.ok(maxVxDuringPick < 1, `Pickaxe should not lunge forward (vx=${maxVxDuringPick})`);
  assert.ok(swingsStarted >= 2, `Hold-to-mine should smoothly chain swings within 0.5s (got ${swingsStarted})`);

  // 3. Smart pickaxe prioritizes ore vein over plain stone at similar range
  sim.player.swingPhase = 'idle';
  sim.player.facingAngle = 0;
  sim.stonesByTile.clear();
  sim.stonesByTile.set(tileKey(2, 1), {
    id: 'st_plain',
    tx: 2,
    ty: 1,
    x: 20,
    y: 12,
    size: 'small',
    oreKind: 'stone',
    hp: 30,
    maxHp: 30,
    depleted: false,
    regrowTimer: 0,
    hitFlash: 0,
  });
  sim.stonesByTile.set(tileKey(2, 2), {
    id: 'st_copper',
    tx: 2,
    ty: 2,
    x: 20,
    y: 17,
    size: 'small',
    oreKind: 'copper',
    hp: 30,
    maxHp: 30,
    depleted: false,
    regrowTimer: 0,
    hitFlash: 0,
  });
  const veinPreview = getActionTargetPreview(sim, null);
  assert.ok(veinPreview && veinPreview.mode === 'pick_rock');
  assert.equal(veinPreview.tx, 2);
  assert.equal(veinPreview.ty, 2, 'Auto-aim should prefer nearby ore vein over plain stone');

  // 4. Corner sliding glides past grazing wall corner into open 1-tile corridor
  sim.stonesByTile.clear();
  // Place a solid wood_wall at (2, 1) and leave (2, 2) open; player approaches slightly overlapping bottom of (2, 1)
  sim.structuresByTile.set(tileKey(2, 1), {
    id: 'w_corner',
    tx: 2,
    ty: 1,
    x: 20,
    y: 12,
    kind: 'wood_wall',
    hp: 40,
    maxHp: 40,
    blocksMovement: true,
    lightRadius: 0,
    hitFlash: 0,
  });
  sim.player.x = 12;
  sim.player.y = 14.5; // slightly above open corridor tile (2, 2) [16..24]
  for (let i = 0; i < 18; i++) {
    stepSimulation(sim, 0.02, emptyInput({ moveX: 1 }));
  }
  assert.ok(sim.player.x > 16, `Player should corner-slide around wall into corridor (x=${sim.player.x})`);
});

test('deepened progression: 6-tier pickaxe staircase, depth-zoned mine ores, and multi-material recipe gating', () => {
  // 1. Strict 6-step ore tier progression prevents skipping pickaxes
  assert.equal(getOreRequiredTier('stone'), 1);
  assert.equal(getOreRequiredTier('coal'), 1);
  assert.equal(getOreRequiredTier('copper'), 2);
  assert.equal(getOreRequiredTier('iron'), 3);
  assert.equal(getOreRequiredTier('silver'), 4);
  assert.equal(getOreRequiredTier('amethyst'), 4);
  assert.equal(getOreRequiredTier('gold'), 5);
  assert.equal(getOreRequiredTier('sapphire'), 5);
  assert.equal(getOreRequiredTier('emerald'), 5);
  assert.equal(getOreRequiredTier('crystal'), 6);
  assert.equal(getOreRequiredTier('ruby'), 6);

  // 2. Depth zoning keeps rare late-game ores out of the entry cavern and deep veins populated
  const mineLayout = generateMineLayout(424242, 'mine_depth_test', 1);
  const nearEntryOres = new Set<string>();
  const midOres = new Set<string>();
  const deepOres = new Set<string>();
  for (let ty = -80; ty <= 80; ty++) {
    for (let tx = -80; tx <= 80; tx++) {
      const dist = Math.hypot(tx, ty);
      const rock = generateMineRockForTile(tx, ty, mineLayout.seed);
      const stone = generateMineStoneForTile(tx, ty, mineLayout.seed);
      const kinds = [rock?.oreKind, stone?.oreKind].filter(Boolean) as string[];
      for (const k of kinds) {
        if (dist < 18) nearEntryOres.add(k);
        else if (dist < 38) midOres.add(k);
        else if (dist >= 60) deepOres.add(k);
      }
    }
  }
  assert.equal(nearEntryOres.has('iron'), false, 'Entry chamber (<18) must not spawn iron');
  assert.equal(nearEntryOres.has('silver'), false, 'Entry chamber (<18) must not spawn silver');
  assert.equal(nearEntryOres.has('gold'), false, 'Entry chamber (<18) must not spawn gold');
  assert.equal(nearEntryOres.has('crystal'), false, 'Entry chamber (<18) must not spawn crystal');
  assert.equal(midOres.has('silver'), false, 'Mid-outer zone (18..38) must focus on iron/copper/coal before silver');
  assert.equal(deepOres.has('gold'), true, 'Deep mine (>=60) must generate gold');
  assert.equal(deepOres.has('crystal'), true, 'Deep mine (>=60) must generate crystal');

  // 3. Cross-tier alloying & multi-material crafting gates prevent rushing steel/crystal gear
  const sim = createSimulation(null, 424242);
  sim.player.backpack = createEmptyBackpack(15);
  sim.player.x = TILE_SIZE * 0.5;
  sim.player.y = TILE_SIZE * 0.5;
  sim.player.hotbar = [{ itemId: 'anvil', count: 1 }, null, null, null, null];
  selectHotbarSlot(sim, 0);
  stepSimulation(sim, 0.016, emptyInput({ actionJustPressed: true, placeTile: { tx: 2, ty: 0 } }));

  // Give plenty of steel, coal, wood — WITHOUT gold_ingot — steel_pick must still be blocked
  addItemToInventory(sim.player.hotbar, sim.player.backpack, 'steel_ingot', 12);
  addItemToInventory(sim.player.hotbar, sim.player.backpack, 'coal', 8);
  addItemToInventory(sim.player.hotbar, sim.player.backpack, 'wood', 6);
  assert.equal(tryCraftById(sim, 'steel_pick'), false, 'steel_pick requires gold_ingot alloy step');

  addItemToInventory(sim.player.hotbar, sim.player.backpack, 'gold_ingot', 2);
  assert.equal(tryCraftById(sim, 'steel_pick'), true, 'steel_pick succeeds once all 4 materials are gathered');

  // silver_sword requires amethyst + iron_ingot + silver_ingot + wood
  addItemToInventory(sim.player.hotbar, sim.player.backpack, 'silver_ingot', 8);
  addItemToInventory(sim.player.hotbar, sim.player.backpack, 'iron_ingot', 3);
  assert.equal(tryCraftById(sim, 'silver_sword'), false, 'silver_sword must require amethyst gem');
  addItemToInventory(sim.player.hotbar, sim.player.backpack, 'amethyst', 1);
  assert.equal(tryCraftById(sim, 'silver_sword'), true);
});

test('infinite mine cave_water blocks movement, evicted soft_rock hydrates on demand, and >4000 carved tiles + player pos persist on save', () => {
  const sim = createSimulation(null, 424242);
  const mineSite = getWorldSitesInBounds(-120, -120, 120, 120, sim.worldSeed).find(
    (s) => s.kind === 'mine' && s.active,
  )!;
  assert.equal(enterMineSite(sim, mineSite), true);
  const layout = sim.activeMineLayout!;

  // 1. Locate a deterministic cave_water tile and verify it blocks movement
  let waterCoord: { tx: number; ty: number } | null = null;
  for (let ty = -60; ty <= 60 && !waterCoord; ty++) {
    for (let tx = -60; tx <= 60 && !waterCoord; tx++) {
      if (getMineTileAt(tx, ty, layout, sim.carvedSoftRocks) === 'cave_water') {
        waterCoord = { tx, ty };
      }
    }
  }
  assert.ok(waterCoord, 'Infinite mine should generate cave_water pools');
  assert.equal(
    isSimPointBlocked(sim, waterCoord.tx * TILE_SIZE + TILE_SIZE / 2, waterCoord.ty * TILE_SIZE + TILE_SIZE / 2),
    true,
  );

  // 2. Simulate evicted soft_rock (present in generator, absent from softRocksByTile) -> targeting & mining still hydrate & break it
  let targetRock: { tx: number; ty: number } | null = null;
  for (let ty = -10; ty <= 10 && !targetRock; ty++) {
    for (let tx = -10; tx <= 10 && !targetRock; tx++) {
      if (
        getMineTileAt(tx, ty, layout, sim.carvedSoftRocks) === 'soft_rock' &&
        getMineTileAt(tx - 1, ty, layout, sim.carvedSoftRocks) === 'cave_floor'
      ) {
        targetRock = { tx, ty };
      }
    }
  }
  assert.ok(targetRock);
  const rockKey = tileKey(targetRock.tx, targetRock.ty);
  sim.softRocksByTile.delete(rockKey);
  assert.equal(sim.softRocksByTile.has(rockKey), false);

  sim.player.x = (targetRock.tx - 1) * TILE_SIZE + TILE_SIZE / 2;
  sim.player.y = targetRock.ty * TILE_SIZE + TILE_SIZE / 2;
  sim.player.facingAngle = 0;
  sim.player.hotbar[0] = { itemId: 'gold_pick', count: 1 };
  selectHotbarSlot(sim, 0);

  const preview = getActionTargetPreview(sim, { tx: targetRock.tx, ty: targetRock.ty });
  assert.equal(preview?.mode, 'pick_rock');
  assert.equal(sim.softRocksByTile.has(rockKey), true);
  sim.softRocksByTile.get(rockKey)!.oreKind = 'stone';
  sim.softRocksByTile.get(rockKey)!.hp = 8;

  // Also test mining directly when softRocksByTile entry is deleted right before swing
  sim.softRocksByTile.delete(rockKey);
  stepSimulation(sim, 0.016, emptyInput({ actionJustPressed: true, placeTile: { tx: targetRock.tx, ty: targetRock.ty } }));
  for (let i = 0; i < 20; i++) stepSimulation(sim, 0.02, emptyInput());
  assert.equal(sim.carvedSoftRocks.has(rockKey), true);
  assert.equal(getMineTileAt(targetRock.tx, targetRock.ty, layout, sim.carvedSoftRocks), 'cave_floor');
  assert.equal(
    isSimPointBlocked(sim, targetRock.tx * TILE_SIZE + TILE_SIZE / 2, targetRock.ty * TILE_SIZE + TILE_SIZE / 2),
    false,
  );

  // 3. Verify >4000 carvedSoftRocks and deep mine player position survive save/reload without truncation
  for (let i = 0; i < 4250; i++) {
    sim.carvedSoftRocks.add(tileKey(200 + (i % 100), 200 + Math.floor(i / 100)));
  }
  const savedMineX = targetRock.tx * TILE_SIZE + TILE_SIZE / 2;
  const savedMineY = targetRock.ty * TILE_SIZE + TILE_SIZE / 2;
  sim.player.x = savedMineX;
  sim.player.y = savedMineY;

  const reloaded = createSimulation(serializeSurvivalData(sim));
  assert.equal(reloaded.activeZone, 'mine');
  assert.ok(reloaded.carvedSoftRocks.size >= 4251);
  assert.equal(reloaded.carvedSoftRocks.has(tileKey(249, 242)), true);
  assert.equal(reloaded.player.x, savedMineX);
  assert.equal(reloaded.player.y, savedMineY);
});

test('bow deals damage across full sprite height, while kiting with WASD, on training_dummy, and on animals', () => {
  const sim = createSimulation(null, 424242);
  sim.structuresByTile.clear();
  for (const m of sim.monsters) m.active = false;
  for (const a of sim.animals) a.active = false;
  sim.player.invulnTimer = 20;
  sim.player.x = 0;
  sim.player.y = 0;
  sim.player.hotbar = [
    { itemId: 'wood_bow', count: 1 },
    { itemId: 'wood_arrow', count: 20 },
  ];
  selectHotbarSlot(sim, 0);

  // 1. Aim at elder_golem upper chest/head (m.y - 22) while walking left (kiting away)
  const golem = sim.monsters[0];
  golem.active = true;
  golem.kind = 'elder_golem';
  golem.x = 76;
  golem.y = 0;
  golem.vx = 0;
  golem.vy = 0;
  golem.hp = 400;
  golem.maxHp = 400;
  golem.dyingTimer = 0;
  golem.invulnTimer = 0;

  const aimAtUpperTorso = Math.atan2(golem.y - 22 - (sim.player.y - 4), golem.x - sim.player.x);
  stepSimulation(sim, 0.016, emptyInput({ moveX: -1, actionJustPressed: true, aimAngle: aimAtUpperTorso }));
  // Continue walking left during windup without passing aimAngle (simulates fast click while kiting)
  for (let i = 0; i < 32; i++) {
    stepSimulation(sim, 0.02, emptyInput({ moveX: -1 }));
  }
  assert.ok(golem.hp < 400, `Expected arrow aimed at elder_golem upper torso while kiting to hit, hp=${golem.hp}`);

  // 2. Shooting a placed training_dummy (blocksMovement=true) pops hit combo & callout
  for (const m of sim.monsters) m.active = false;
  sim.player.x = 0;
  sim.player.y = 0;
  sim.player.swingPhase = 'idle';
  sim.player.swingTimer = 0;
  sim.hitComboCount = 0;
  sim.structuresByTile.set(tileKey(3, 0), {
    id: 'bow_dummy',
    tx: 3,
    ty: 0,
    x: 3 * TILE_SIZE + TILE_SIZE / 2,
    y: 0 * TILE_SIZE + TILE_SIZE / 2,
    kind: 'training_dummy',
    hp: 60,
    maxHp: 60,
    hitFlash: 0,
    blocksMovement: true,
    lightRadius: 0,
  });
  const dummySt = sim.structuresByTile.get(tileKey(3, 0))!;
  const aimDummy = Math.atan2(dummySt.y - 6 - (sim.player.y - 4), dummySt.x - sim.player.x);
  stepSimulation(sim, 0.016, emptyInput({ actionJustPressed: true, aimAngle: aimDummy }));
  for (let i = 0; i < 30; i++) stepSimulation(sim, 0.02, emptyInput());
  assert.ok(sim.hitComboCount >= 1, 'Bow arrow should hit blocking training_dummy');

  // 3. Bow arrow hits and kills an animal and spawns drops
  sim.structuresByTile.clear();
  sim.player.x = 0;
  sim.player.y = 0;
  sim.player.swingPhase = 'idle';
  sim.player.swingTimer = 0;
  const rabbit = sim.animals[0];
  rabbit.active = true;
  rabbit.kind = 'rabbit';
  rabbit.x = 64;
  rabbit.y = 0;
  rabbit.vx = 0;
  rabbit.vy = 0;
  rabbit.hp = 14;
  rabbit.maxHp = 14;
  rabbit.invulnTimer = 0;
  const aimRabbit = Math.atan2(rabbit.y - 4 - (sim.player.y - 4), rabbit.x - sim.player.x);
  stepSimulation(sim, 0.016, emptyInput({ actionJustPressed: true, aimAngle: aimRabbit }));
  for (let i = 0; i < 30; i++) stepSimulation(sim, 0.02, emptyInput());
  assert.equal(rabbit.active, false, 'Bow arrow should hit and kill rabbit');
});

test('mine guardian elder_golem wandering far from its mine does not trigger a duplicate spawn', () => {
  const sim = createSimulation(null, DEFAULT_WORLD_SEED);
  const allMines = getWorldSitesInBounds(-1600, -1600, 1600, 1600, sim.worldSeed, sim.worldGenConfig, false).filter(
    (s) => s.kind === 'mine' && s.active,
  );
  let guardedSite: (typeof allMines)[number] | null = null;
  for (const mineSite of allMines) {
    for (const m of sim.monsters) m.active = false;
    sim.player.x = mineSite.centerTx * TILE_SIZE + TILE_SIZE / 2;
    sim.player.y = (mineSite.centerTy + 4) * TILE_SIZE + TILE_SIZE / 2;
    ensureVisibleTiles(sim, true);
    if (sim.monsters.some((m) => m.active && m.kind === 'elder_golem')) {
      guardedSite = mineSite;
      break;
    }
  }
  assert.ok(guardedSite, 'Expected at least one guarded mine site');

  const guardian = sim.monsters.find((m) => m.active && m.kind === 'elder_golem')!;
  assert.equal(guardian.homeSiteId, guardedSite.id);

  // Move the guardian far (> 320px) away from its mine and re-stream tiles at the mine
  const mineX = guardedSite.centerTx * TILE_SIZE + TILE_SIZE / 2;
  const mineY = guardedSite.centerTy * TILE_SIZE + TILE_SIZE / 2;
  guardian.x = mineX + 330;
  guardian.y = mineY + 40;
  sim.player.x = mineX;
  sim.player.y = mineY + 4 * TILE_SIZE;
  sim.player.invulnTimer = 20;
  stepSimulation(sim, 0.02, emptyInput());
  ensureVisibleTiles(sim, true);

  const activeGolems = sim.monsters.filter((m) => m.active && m.kind === 'elder_golem');
  assert.equal(
    activeGolems.length,
    1,
    `Expected exactly 1 elder_golem even after wandering >320px from mine, found ${activeGolems.length}`,
  );

  // Defeating that wandered guardian >300px away still marks killed_guard:<siteId>
  sim.player.x = guardian.x - 16;
  sim.player.y = guardian.y;
  sim.player.facingAngle = 0;
  sim.player.hotbar[0] = { itemId: 'iron_sword', count: 1 };
  selectHotbarSlot(sim, 0);
  guardian.hp = 1;
  guardian.invulnTimer = 0;
  sim.player.swingPhase = 'idle';
  sim.player.swingTimer = 0;
  stepSimulation(sim, 0.016, emptyInput({ actionJustPressed: true }));
  for (let i = 0; i < 8; i++) stepSimulation(sim, 0.03, emptyInput());
  assert.ok(
    sim.realizedVillageIds.has(`killed_guard:${guardedSite.id}`),
    'Expected defeating wandered guardian far from mine to persist killed_guard key',
  );
});

test('7-minute day cycle, night-only cozy_bed sleep, and gradual sunlight death for nocturnal monsters', () => {
  assert.equal(FULL_DAY_SECONDS, 420);

  const sim = createSimulation(null, DEFAULT_WORLD_SEED);
  sim.player.x = 0;
  sim.player.y = 12;
  sim.player.hotbar[0] = { itemId: 'cozy_bed', count: 1 };
  selectHotbarSlot(sim, 0);
  stepSimulation(sim, 0.016, emptyInput({ actionJustPressed: true, placeTile: { tx: 1, ty: 0 } }));
  assert.equal(sim.structuresByTile.get(tileKey(1, 0))?.kind, 'cozy_bed');

  for (const blockedPhase of [0.03, 0.35, 0.72]) {
    sim.dayProgress = blockedPhase;
    const prevDay = sim.dayNumber;
    assert.equal(performInteract(sim), 'sleep_blocked');
    assert.equal(sim.dayNumber, prevDay);
  }

  sim.dayProgress = 0.85;
  assert.equal(performInteract(sim), 'slept');
  assert.equal(sim.dayNumber, 2);
  assert.equal(getDayPhaseLabel(sim.dayProgress), 'Amanecer');

  // Nocturnal slime at dawn burns gradually rather than vanishing instantaneously
  sim.dayProgress = 0.01;
  sim.player.x = 220;
  sim.player.y = 0;
  sim.player.invulnTimer = 20;
  const nocturnal = sim.monsters[0];
  nocturnal.active = true;
  nocturnal.kind = 'slime';
  nocturnal.x = 250;
  nocturnal.y = 0;
  nocturnal.vx = 0;
  nocturnal.vy = 0;
  nocturnal.hp = 30;
  nocturnal.maxHp = 30;
  nocturnal.dyingTimer = 0;
  nocturnal.dayDespawnTimer = 0;

  stepSimulation(sim, 0.05, emptyInput());
  assert.equal(nocturnal.active, true);
  assert.ok((nocturnal.dayDespawnTimer ?? 0) > 2.0, 'Expected multi-second daylight burn countdown');

  // Step 1.5s: still active and burning down
  for (let i = 0; i < 30; i++) stepSimulation(sim, 0.05, emptyInput());
  assert.equal(nocturnal.active, true);
  assert.ok((nocturnal.dayDespawnTimer ?? 0) > 0.5);

  // Step another 4.0s: finishes gradual burn & fade-out
  for (let i = 0; i < 80; i++) stepSimulation(sim, 0.05, emptyInput());
  assert.equal(nocturnal.active, false);
});

test('Story lore canon, single Guide petrified statue spawn, craftable rope tethering, house unpetrification, routine, and recipe lookup', () => {
  assert.equal(MAX_WORLD_PETRIFIED_NPCS, 25);

  const sim = createSimulation(null, 424242);
  // 1. Only 1 NPC statue spawns right now (the Guide) with deterministic random name & petrified state
  assert.equal(sim.npcs.length, 1);
  const guide = sim.npcs[0];
  assert.equal(guide.role, 'guide');
  assert.equal(guide.petrified, true);
  assert.equal(guide.name, pickGuideRandomName(424242, 0));
  assert.notEqual(pickGuideRandomName(424242, 0), pickGuideRandomName(999111, 0));

  // 2. Craft Rope by hand from 3 fiber
  sim.player.hotbar = [
    { itemId: 'fiber', count: 5 },
    { itemId: 'wood_wall', count: 30 },
    { itemId: 'fence_gate', count: 2 },
    { itemId: 'wood_floor', count: 20 },
    null,
  ];
  assert.equal(tryCraftById(sim, 'rope'), true);
  const ropeSlotIdx = sim.player.hotbar.findIndex((s) => s?.itemId === 'rope');
  assert.ok(ropeSlotIdx >= 0);
  selectHotbarSlot(sim, ropeSlotIdx);

  // 3. Tether & pull an animal with the rope
  const sheep = sim.animals[0];
  sheep.active = true;
  sheep.kind = 'sheep';
  sheep.x = sim.player.x + 14;
  sheep.y = sim.player.y;
  assert.equal(performInteract(sim), 'attached_tether');
  assert.equal(sim.tetherTarget?.kind, 'animal');
  const sheepStartX = sheep.x;
  sim.player.x += 22;
  for (let i = 0; i < 12; i++) stepSimulation(sim, 0.05, emptyInput({ moveX: 1 }));
  assert.ok(sheep.x > sheepStartX + 10, 'Expected rope tether to pull animal along with player');

  // Switching hotbar away from rope detaches cleanly
  selectHotbarSlot(sim, 0);
  stepSimulation(sim, 0.05, emptyInput());
  assert.equal(sim.tetherTarget, null);

  // 4. Tether & drag the petrified Guide statue to an open building spot (tiles 10..14, 10..14)
  selectHotbarSlot(sim, ropeSlotIdx);
  sim.player.x = guide.x + 10;
  sim.player.y = guide.y;
  assert.equal(toggleRopeTetherNearby(sim), 'attached');
  assert.equal((sim.tetherTarget as { kind: string } | null)?.kind, 'npc');
  assert.equal(getHudSnapshot(sim).tetherActive, true);

  // Move player to center of (12, 12) and step so statue follows smoothly
  const houseCenterX = 12 * TILE_SIZE + TILE_SIZE / 2;
  const houseCenterY = 12 * TILE_SIZE + TILE_SIZE / 2;
  sim.structuresByTile.clear();
  sim.treesByTile.clear();
  sim.stonesByTile.clear();
  guide.x = houseCenterX - 30;
  guide.y = houseCenterY;
  sim.player.x = houseCenterX;
  sim.player.y = houseCenterY;
  for (let i = 0; i < 16; i++) stepSimulation(sim, 0.05, emptyInput());
  assert.ok(Math.hypot(guide.x - houseCenterX, guide.y - houseCenterY) < 24);
  guide.x = houseCenterX;
  guide.y = houseCenterY;

  // Unequip rope so statue rests inside the building area
  selectHotbarSlot(sim, 1);
  stepSimulation(sim, 0.05, emptyInput());
  assert.equal(sim.tetherTarget, null);

  // 5. House validation rules: walls only (missing door & floor) -> invalid
  for (let tx = 10; tx <= 14; tx++) {
    for (let ty = 10; ty <= 14; ty++) {
      if (tx === 10 || tx === 14 || ty === 10 || ty === 14) {
        sim.structuresByTile.set(tileKey(tx, ty), {
          id: `hw:${tx},${ty}`,
          tx,
          ty,
          x: tx * TILE_SIZE + TILE_SIZE / 2,
          y: ty * TILE_SIZE + TILE_SIZE / 2,
          kind: 'wood_wall',
          hp: 40,
          maxHp: 40,
          blocksMovement: true,
          lightRadius: 0,
          hitFlash: 0,
        });
      }
    }
  }
  const noDoorEval = evaluateHouseAtPosition(
    {
      structuresByTile: sim.structuresByTile,
      floorsByTile: sim.floorsByTile,
      worldSeed: sim.worldSeed,
      worldGenConfig: sim.worldGenConfig,
    },
    guide.x,
    guide.y,
  );
  assert.equal(noDoorEval.valid, false);
  assert.equal(noDoorEval.missingDoor, true);
  assert.equal(guide.petrified, true);

  // Add fence_gate door (works whether closed OR open!) -> still missing floor
  sim.structuresByTile.set(tileKey(12, 14), {
    id: 'gate:12,14',
    tx: 12,
    ty: 14,
    x: 12 * TILE_SIZE + TILE_SIZE / 2,
    y: 14 * TILE_SIZE + TILE_SIZE / 2,
    kind: 'fence_gate',
    hp: 30,
    maxHp: 30,
    blocksMovement: false,
    lightRadius: 0,
    isOpen: true,
    hitFlash: 0,
  });
  const noFloorEval = evaluateHouseAtPosition(
    {
      structuresByTile: sim.structuresByTile,
      floorsByTile: sim.floorsByTile,
      worldSeed: sim.worldSeed,
      worldGenConfig: sim.worldGenConfig,
    },
    guide.x,
    guide.y,
  );
  assert.equal(noFloorEval.valid, false);
  assert.equal(noFloorEval.missingDoor, false);
  assert.equal(noFloorEval.missingFloor, true);

  // Cover 3x3 interior (11..13, 11..13) with wood_floor -> valid house triggers unpetrification!
  for (let tx = 11; tx <= 13; tx++) {
    for (let ty = 11; ty <= 13; ty++) {
      sim.floorsByTile.set(tileKey(tx, ty), { tx, ty, kind: 'wood_floor', hitFlash: 0 });
    }
  }
  let wokeUp = false;
  for (let i = 0; i < 8; i++) {
    const ev = stepSimulation(sim, 0.05, emptyInput());
    if (ev.unpetrifiedNpc) wokeUp = true;
  }
  assert.equal(wokeUp, true);
  assert.equal(guide.petrified, false);
  assert.ok(guide.homeBounds !== null);

  // 6. Lightweight routine walks inside/around house without touching player inventory
  const woodBefore = countItemInInventory(sim.player.hotbar, sim.player.backpack, 'wood_wall');
  guide.state = 'idle';
  guide.stateTimer = 0.05;
  for (let i = 0; i < 15; i++) {
    stepNpcRoutine(guide, 0.08, {
      dayProgress: 0.35,
      isBlocked: (x, y) => isSimPointBlocked(sim, x, y),
    });
  }
  assert.equal(countItemInInventory(sim.player.hotbar, sim.player.backpack, 'wood_wall'), woodBefore);
  assert.ok(guide.walkDistance > 0, 'Expected living Guide NPC to patrol inside his home');

  // 7. Interacting with living Guide opens Guide dialog modal cleanly
  sim.player.x = guide.x + 8;
  sim.player.y = guide.y;
  assert.equal(performInteract(sim), 'open_guide');
  assert.equal(sim.openGuideNpcId, guide.id);
  assert.equal(getHudSnapshot(sim).openGuideNpc?.name, guide.name);

  // 8. Persistence across save/reload AND mine entry/exit
  const saved = serializeSurvivalData(sim);
  const reloaded = createSimulation(saved);
  assert.equal(reloaded.npcs.length, 1);
  assert.equal(reloaded.npcs[0].name, guide.name);
  assert.equal(reloaded.npcs[0].petrified, false);
  assert.ok(reloaded.npcs[0].homeBounds !== null);

  activateMineFloor(reloaded, 'mine:test', 1);
  assert.equal(reloaded.npcs.length, 0);
  assert.equal(exitMineToSurface(reloaded), true);
  assert.equal(reloaded.npcs.length, 1);
  assert.equal(reloaded.npcs[0].name, guide.name);
  assert.equal(reloaded.npcs[0].petrified, false);

  // 9. Terraria-style Item lookup returns stone crafting recipes and descriptive summary accurately
  const stoneInfo = lookupItemUsesAndRecipes('stone');
  assert.equal(stoneInfo.itemId, 'stone');
  assert.ok(stoneInfo.summary.length > 10 && stoneInfo.summary !== 'Piedra');
  assert.ok(stoneInfo.usedInRecipes.some((r) => r.outputId === 'stone_wall'));
  assert.ok(stoneInfo.usedInRecipes.some((r) => r.outputId === 'stone_floor'));
  assert.ok(stoneInfo.usedInRecipes.some((r) => r.outputId === 'furnace'));
  assert.ok(stoneInfo.usedInRecipes.some((r) => r.outputId === 'stone_pick'));
  assert.ok(stoneInfo.smeltsInto.some((s) => s.outputId === 'glass_vial'));

  // 10. Toggling a fence_gate with F while pulling an animal with rope keeps the tether active
  const sheep2 = sim.animals[0];
  sheep2.active = true;
  sheep2.kind = 'sheep';
  sheep2.x = 12 * TILE_SIZE + TILE_SIZE / 2;
  sheep2.y = 14 * TILE_SIZE + TILE_SIZE / 2 - 10;
  sim.player.hotbar[0] = { itemId: 'rope', count: 1 };
  selectHotbarSlot(sim, 0);
  sim.player.x = sheep2.x;
  sim.player.y = sheep2.y + 4;
  assert.equal(toggleRopeTetherNearby(sim), 'attached');
  assert.equal(performInteract(sim), 'toggled_gate');
  assert.ok(sim.tetherTarget !== null, 'Gate interaction should not detach active rope tether');
});

test('Biome tree diversity replaces existing tree entities with tiny-to-giant tiers and new species without adding extra entities', () => {
  const seenSpeciesByBiome = new Map<string, Set<string>>();
  const seenSizes = new Set<string>();
  const spawnedGroveCells = new Set<string>();
  let totalTrees = 0;

  for (let tx = -480; tx <= 480; tx += 2) {
    for (let ty = -480; ty <= 480; ty += 2) {
      for (let ox = 0; ox < 2; ox++) {
        for (let oy = 0; oy < 2; oy++) {
          const cx = tx + ox;
          const cy = ty + oy;
          const tree = generateTreeForTile(cx, cy, 424242);
          if (!tree) continue;
          totalTrees++;
          const groveKey = `${Math.floor(cx / 2)},${Math.floor(cy / 2)}`;
          // Strict 1-entity-per-2x2-grove-cell invariant: never generates extra tree entities
          assert.equal(spawnedGroveCells.has(groveKey), false, `Duplicate tree in grove cell ${groveKey}`);
          spawnedGroveCells.add(groveKey);
          const biome = getBiomeAt(cx, cy, 424242);
          if (!seenSpeciesByBiome.has(biome)) seenSpeciesByBiome.set(biome, new Set());
          seenSpeciesByBiome.get(biome)!.add(tree.species);
          if (tree.sizeTier) seenSizes.add(tree.sizeTier);
        }
      }
    }
  }

  assert.ok(totalTrees > 100, `Expected substantial forest coverage, got ${totalTrees}`);
  assert.ok(seenSpeciesByBiome.get('mossy_ruins')?.has('redwood'), 'Expected redwood trees in mossy_ruins');
  assert.ok(seenSpeciesByBiome.get('twilight_garden')?.has('willow'), 'Expected willow trees in twilight_garden');
  assert.ok(seenSpeciesByBiome.get('golden_terrace')?.has('acacia'), 'Expected acacia trees in golden_terrace');
  assert.ok(seenSpeciesByBiome.get('autumn_maple')?.has('maple'), 'Expected maple trees in autumn_maple');
  assert.ok(seenSpeciesByBiome.get('frost_pine')?.has('frost_pine'), 'Expected frost_pine trees in frost_pine');
  assert.ok(seenSpeciesByBiome.get('misty_fen')?.has('willow'), 'Expected willow trees in misty_fen');
  assert.ok(seenSpeciesByBiome.get('red_canyon')?.has('palm'), 'Expected palm trees in red_canyon');
  for (const tier of ['tiny', 'small', 'normal', 'large', 'giant']) {
    assert.ok(seenSizes.has(tier), `Expected sizeTier "${tier}" to generate across world`);
  }

  // Verify HP & wood drops scale cleanly from tiny to giant
  assert.ok(getTreeMaxHpForSpecies('oak', 'tiny') < getTreeMaxHpForSpecies('oak', 'normal'));
  assert.ok(getTreeMaxHpForSpecies('oak', 'normal') < getTreeMaxHpForSpecies('oak', 'giant'));
  assert.equal(getTreeWoodDropCount('tiny'), 2);
  assert.equal(getTreeWoodDropCount('normal'), 3);
  assert.equal(getTreeWoodDropCount('giant'), 8);
  assert.equal(getTreeAppleDropCount('tiny'), 1);
  assert.equal(getTreeAppleDropCount('giant'), 4);

  // Verify felling a giant tree in simulation drops 8+ wood
  const sim = createSimulation(null, 424242);
  sim.player.x = 12;
  sim.player.y = 12;
  sim.player.facingAngle = 0;
  sim.player.hotbar = [{ itemId: 'iron_axe', count: 1 }, null, null, null, null];
  selectHotbarSlot(sim, 0);
  const k = tileKey(2, 1);
  const giantHp = getTreeMaxHpForSpecies('redwood', 'giant');
  sim.treesByTile.set(k, {
    id: 'test_giant_redwood',
    tx: 2,
    ty: 1,
    x: 2 * TILE_SIZE + TILE_SIZE / 2,
    y: 1 * TILE_SIZE + TILE_SIZE / 2,
    species: 'redwood',
    sizeTier: 'giant',
    hp: giantHp,
    maxHp: giantHp,
    chopped: false,
    regrowTimer: 0,
    shakeTimer: 0,
    hitFlash: 0,
  });
  let swings = 0;
  while (!sim.treesByTile.get(k)!.chopped && swings < 20) {
    swings++;
    stepSimulation(sim, 0.016, emptyInput({ actionJustPressed: true, placeTile: { tx: 2, ty: 1 } }));
    for (let i = 0; i < 35; i++) {
      stepSimulation(sim, 0.02, emptyInput({ moveX: 0 }));
    }
  }
  assert.equal(sim.treesByTile.get(k)!.chopped, true);
  assert.equal(countItemInInventory(sim.player.hotbar, sim.player.backpack, 'redwood_wood'), 8 + getAxeTierWoodBonus(4));
});

test('4 new biomes (autumn_maple, frost_pine, misty_fen, red_canyon) integrate worldgen, flora, ores, wildlife, fishing, villages, and monsters', () => {
  const newBiomes: BiomeId[] = ['autumn_maple', 'frost_pine', 'misty_fen', 'red_canyon'];

  // 1. Palettes & labels
  for (const b of newBiomes) {
    const pal = BIOME_PALETTES[b];
    assert.equal(pal.id, b);
    assert.ok(pal.label.length >= 5);
    assert.ok(getSurfaceBiomeMonsterPool(b).includes('elder_golem'), `Expected elder_golem in ${b}`);
  }

  // 2. Multi-seed 8-biome coverage inside [-480..480]
  for (const seed of [100001, 424242, 777888, 918273]) {
    const found = new Set<BiomeId>();
    for (let ty = -480; ty <= 480; ty += 12) {
      for (let tx = -480; tx <= 480; tx += 12) {
        found.add(getBiomeAt(tx, ty, seed));
      }
    }
    assert.equal(found.size, 8, `Expected all 8 biomes for seed ${seed}, got ${Array.from(found).join(',')}`);
  }

  // 3. New flora kinds & herb drops
  assert.equal(getHerbItemForTuftKind('frost_bloom'), 'moon_moss');
  assert.equal(getHerbItemForTuftKind('bog_reed'), 'sugarcane');
  assert.equal(getHerbItemForTuftKind('cactus'), 'berry');
  const seenTuftKinds = new Set<string>();
  const seenOresByBiome = new Map<BiomeId, Set<string>>();
  for (let ty = -420; ty <= 420; ty += 3) {
    for (let tx = -420; tx <= 420; tx += 3) {
      const b = getBiomeAt(tx, ty, 424242);
      if (!newBiomes.includes(b)) continue;
      for (const tuft of generateTuftsForTile(tx, ty, 424242)) {
        seenTuftKinds.add(tuft.kind);
      }
      const stone = generateStoneForTile(tx, ty, 424242);
      if (stone) {
        if (!seenOresByBiome.has(b)) seenOresByBiome.set(b, new Set());
        seenOresByBiome.get(b)!.add(stone.oreKind);
      }
    }
  }
  assert.ok(seenTuftKinds.has('autumn_fern'), 'Expected autumn_fern flora');
  assert.ok(seenTuftKinds.has('frost_bloom'), 'Expected frost_bloom flora');
  assert.ok(seenTuftKinds.has('bog_reed'), 'Expected bog_reed flora');
  assert.ok(seenTuftKinds.has('cactus'), 'Expected cactus flora');
  assert.ok(seenOresByBiome.get('frost_pine')?.has('iron'), 'Expected iron surface outcrops in frost_pine');
  assert.ok(seenOresByBiome.get('red_canyon')?.has('copper'), 'Expected copper surface outcrops in red_canyon');

  // 4. Fishing, grass seeds, wildlife, weather, and villages across new biomes
  assert.equal(
    rollFishingCatch({ zone: 'surface', biome: 'misty_fen', dayPhase: 'Atardecer', weather: 'mist', rand: () => 0.25 }).itemId,
    'rain_lightning_fish',
  );
  assert.equal(
    rollFishingCatch({ zone: 'surface', biome: 'frost_pine', dayPhase: 'Día', weather: 'clear', rand: () => 0.25 }).itemId,
    'abyssal_mine_fish',
  );
  assert.equal(
    rollFishingCatch({ zone: 'surface', biome: 'red_canyon', dayPhase: 'Día', weather: 'clear', rand: () => 0.25 }).itemId,
    'golden_carp',
  );
  for (const b of newBiomes) {
    assert.ok(rollGrassSeedDrop(b, () => 0.05) !== null, `Expected seed drop pool for ${b}`);
    const testSite: WorldSite = {
      id: `test_${b}`,
      kind: 'village',
      biome: b,
      regionX: 4,
      regionY: 4,
      centerTx: 120,
      centerTy: 120,
      radiusTiles: 11,
      seed: 424242,
      villageSize: 'small',
      active: true,
    };
    const vLayout = generateVillageLayout(424242, testSite);
    assert.ok(vLayout.roofs.length >= 1);
    assert.ok(getVillageName(testSite).length > 3);
  }
  let fenFrogs = 0;
  let fenMistRain = 0;
  let canyonClear = 0;
  for (let i = 0; i < 40; i++) {
    const r = (i + 0.5) / 40;
    if (pickAnimalKindForSpawn('misty_fen', false, () => r) === 'frog') fenFrogs++;
    const fw = pickNextWeather('clear', 'misty_fen', () => r).weather;
    if (fw === 'mist' || fw === 'rain') fenMistRain++;
    const cw = pickNextWeather('breeze', 'red_canyon', () => r).weather;
    if (cw === 'clear') canyonClear++;
  }
  assert.ok(fenFrogs >= 10, `Expected frequent frogs in misty_fen, got ${fenFrogs}`);
  assert.ok(fenMistRain >= 22, `Expected heavy mist/rain in misty_fen, got ${fenMistRain}`);
  assert.ok(canyonClear >= 18, `Expected mostly clear weather in red_canyon, got ${canyonClear}`);

  // 5. Monster projectile & slow behavior: frost_wisp fires frost_shard & slows, sand_wraith fires 3-bolt ember_bolt
  const combatSim = createSimulation(null, 424242);
  combatSim.dayProgress = 0.85; // Nighttime so nocturnal monsters are in native state
  combatSim.player.x = -24;
  combatSim.player.y = 0;
  combatSim.player.hp = 100;
  combatSim.player.maxHp = 100;
  const wisp = combatSim.monsters[0];
  wisp.active = true;
  wisp.id = 9001;
  wisp.kind = 'frost_wisp';
  wisp.x = 36;
  wisp.y = 0;
  wisp.hp = 40;
  wisp.maxHp = 40;
  wisp.damageScale = 1;
  wisp.state = 'windup';
  wisp.stateTimer = 0.02;
  wisp.attackAngle = Math.PI;
  wisp.invulnTimer = 0;
  wisp.hitFlash = 0;
  wisp.dyingTimer = 0;
  wisp.stunTimer = 0;
  wisp.poisonTimer = 0;
  wisp.burnTimer = 0;
  wisp.slowTimer = 0;
  wisp.dayDespawnTimer = 0;
  stepSimulation(combatSim, 0.05, emptyInput());
  const firedShard = combatSim.enemyProjectiles.find((pr) => pr.active && pr.kind === 'frost_shard');
  assert.ok(firedShard, 'Expected frost_wisp to fire frost_shard projectile');
  // Place projectile directly on player to confirm frost_shard applies slowTimer
  firedShard!.x = combatSim.player.x;
  firedShard!.y = combatSim.player.y;
  combatSim.player.invulnTimer = 0;
  combatSim.player.dashTimer = 0;
  stepSimulation(combatSim, 0.02, emptyInput());
  assert.ok(combatSim.player.slowTimer > 0.5, 'Expected frost_shard hit to chill/slow player');

  wisp.active = false;
  combatSim.hitStopTimer = 0;
  const wraith = combatSim.monsters[1];
  wraith.active = true;
  wraith.id = 9002;
  wraith.kind = 'sand_wraith';
  wraith.x = 42;
  wraith.y = 0;
  wraith.hp = 60;
  wraith.maxHp = 60;
  wraith.damageScale = 1;
  wraith.state = 'windup';
  wraith.stateTimer = 0.02;
  wraith.attackAngle = Math.PI;
  wraith.invulnTimer = 0;
  wraith.hitFlash = 0;
  wraith.dyingTimer = 0;
  wraith.stunTimer = 0;
  wraith.poisonTimer = 0;
  wraith.burnTimer = 0;
  wraith.slowTimer = 0;
  wraith.dayDespawnTimer = 0;
  stepSimulation(combatSim, 0.05, emptyInput());
  const emberBolts = combatSim.enemyProjectiles.filter((pr) => pr.active && pr.kind === 'ember_bolt');
  assert.equal(emberBolts.length, 3, 'Expected sand_wraith to fire 3-bolt ember_bolt spread');
});

test('8 new biome animals (cow, badger, owl, gazelle, raccoon, polar_bear, turtle, armadillo) spawn, lure, retaliate, and drop loot cleanly', () => {
  const expectedByBiome: Record<BiomeId, AnimalKind> = {
    dawn_meadow: 'cow',
    mossy_ruins: 'badger',
    twilight_garden: 'owl',
    golden_terrace: 'gazelle',
    autumn_maple: 'raccoon',
    frost_pine: 'polar_bear',
    misty_fen: 'turtle',
    red_canyon: 'armadillo',
  };

  // 1. Validate specs, Spanish labels, drops, and signature biome spawn presence
  for (const [biome, signatureKind] of Object.entries(expectedByBiome) as Array<[BiomeId, AnimalKind]>) {
    const spec = ANIMAL_SPECS[signatureKind];
    assert.ok(spec && spec.label.length > 0 && spec.maxHp >= 10, `Invalid spec for ${signatureKind}`);

    const sim = createSimulation();
    const entity = initAnimalEntity(sim.animals[0], 950, signatureKind, 0, 0, 0, () => 0.4);
    const drops = rollAnimalDrops(entity, () => 0.2);
    assert.ok(drops.length >= 1, `Expected ${signatureKind} to yield drops`);
    for (const d of drops) {
      assert.ok(ITEM_DEFINITIONS[d.itemId], `Unknown drop itemId ${d.itemId} for ${signatureKind}`);
    }

    const spawnedKinds = new Set<AnimalKind>();
    for (let i = 0; i < 60; i++) {
      const r = (i * 0.6180339) % 1;
      spawnedKinds.add(pickAnimalKindForSpawn(biome, false, () => r, { dayProgress: 0.45 }));
    }
    assert.ok(
      spawnedKinds.has(signatureKind),
      `Expected ${biome} spawn table to produce ${signatureKind}, got [${Array.from(spawnedKinds).join(', ')}]`,
    );
  }

  // 2. Settlement spawn table includes cows
  const settlementKinds = new Set<AnimalKind>();
  for (let i = 0; i < 60; i++) {
    settlementKinds.add(
      pickAnimalKindForSpawn('dawn_meadow', false, () => (i * 0.6180339) % 1, {
        nearSettlement: true,
        dayProgress: 0.4,
      }),
    );
  }
  assert.ok(settlementKinds.has('cow'), 'Expected nearSettlement spawns to include cow');

  // 3. Lures attract animals without triggering skittish flee
  const sim = createSimulation();
  const lurePairs: Array<{ kind: AnimalKind; lure: ItemId }> = [
    { kind: 'cow', lure: 'wheat' },
    { kind: 'badger', lure: 'mushroom' },
    { kind: 'owl', lure: 'glow_mushroom' },
    { kind: 'gazelle', lure: 'sun_flower' },
    { kind: 'raccoon', lure: 'apple' },
    { kind: 'polar_bear', lure: 'river_trout' },
    { kind: 'turtle', lure: 'sugarcane' },
    { kind: 'armadillo', lure: 'berry' },
  ];
  for (const { kind, lure } of lurePairs) {
    const ani = initAnimalEntity(sim.animals[0], 960, kind, 40, 0, Math.PI, () => 0.5);
    stepAnimalAI(ani, 0.05, {
      playerX: 0,
      playerY: 0,
      heldItemId: lure,
      dayProgress: 0.45,
      isBlocked: () => false,
    });
    assert.equal(ani.state, 'follow_lure', `Expected ${kind} to follow lure ${lure}`);
  }

  // 4. Retaliating animals (polar_bear & badger) wind up & charge for scaled damage
  const bear = initAnimalEntity(sim.animals[1], 970, 'polar_bear', 18, 0, Math.PI, () => 0.5);
  stepAnimalAI(bear, 0.05, {
    playerX: 0,
    playerY: 0,
    heldItemId: null,
    dayProgress: 0.4,
    isBlocked: () => false,
  });
  assert.equal(bear.state, 'windup', 'Expected crowded polar_bear to initiate windup');
  bear.stateTimer = 0.01;
  stepAnimalAI(bear, 0.05, {
    playerX: 0,
    playerY: 0,
    heldItemId: null,
    dayProgress: 0.4,
    isBlocked: () => false,
  });
  assert.equal(bear.state, 'charge');
  const bearCharge = stepAnimalAI(bear, 0.05, {
    playerX: bear.x + 2,
    playerY: bear.y,
    heldItemId: null,
    dayProgress: 0.4,
    isBlocked: () => false,
  });
  assert.equal(bearCharge.boarChargeHit, true);
  assert.equal(bearCharge.boarDamage, 14);

  const badger = initAnimalEntity(sim.animals[2], 971, 'badger', 35, 0, 0, () => 0.5);
  const hitRes = applyAnimalHit(badger, 5, 0, 0, 40);
  assert.equal(hitRes.killed, false);
  assert.equal(badger.state, 'windup', 'Expected hit badger to retaliate');
  badger.stateTimer = 0.01;
  stepAnimalAI(badger, 0.05, {
    playerX: 0,
    playerY: 0,
    heldItemId: null,
    dayProgress: 0.4,
    isBlocked: () => false,
  });
  const badgerCharge = stepAnimalAI(badger, 0.05, {
    playerX: badger.x + 2,
    playerY: badger.y,
    heldItemId: null,
    dayProgress: 0.4,
    isBlocked: () => false,
  });
  assert.equal(badgerCharge.boarChargeHit, true);
  assert.equal(badgerCharge.boarDamage, 7);

  // 5. Owl & startled gazelle trigger hop/bound physics when fleeing
  const owl = initAnimalEntity(sim.animals[3], 972, 'owl', 16, 0, 0, () => 0.5);
  stepAnimalAI(owl, 0.05, {
    playerX: 0,
    playerY: 0,
    heldItemId: null,
    dayProgress: 0.4,
    isBlocked: () => false,
  });
  stepAnimalAI(owl, 0.1, {
    playerX: 0,
    playerY: 0,
    heldItemId: null,
    dayProgress: 0.4,
    isBlocked: () => false,
  });
  assert.ok(owl.hopZ > 0 || owl.hopVz > 0, 'Expected fleeing owl to flap/hop off ground');

  const gazelle = initAnimalEntity(sim.animals[4], 973, 'gazelle', 20, 0, 0, () => 0.5);
  stepAnimalAI(gazelle, 0.05, {
    playerX: 0,
    playerY: 0,
    heldItemId: null,
    dayProgress: 0.4,
    isBlocked: () => false,
  });
  stepAnimalAI(gazelle, 0.12, {
    playerX: 0,
    playerY: 0,
    heldItemId: null,
    dayProgress: 0.4,
    isBlocked: () => false,
  });
  assert.ok(gazelle.hopZ > 0 || gazelle.hopVz > 0, 'Expected fleeing gazelle to bound');
});

test('8 new dawn_meadow monsters cover very-small to very-large tiers, valid drops, day-1 spawn caps, and unique behaviors', () => {
  const newMeadowKinds: MonsterKind[] = [
    'burrow_mite',
    'meadow_hopper',
    'briar_sprite',
    'petal_mantis',
    'meadow_centipede',
    'bloom_treant',
    'hay_behemoth',
    'meadow_wyrm',
  ];

  const pool = getSurfaceBiomeMonsterPool('dawn_meadow');
  assert.equal(pool.includes('elder_golem'), false, 'Expected elder_golem to remain absent from dawn_meadow');

  for (const kind of newMeadowKinds) {
    assert.ok(pool.includes(kind), `Expected ${kind} in dawn_meadow monster pool`);
    const spec = MONSTER_SPECS[kind];
    assert.ok(spec, `Expected spec for ${kind}`);
    assert.ok(spec.label.length > 0);
    assert.ok(spec.drops.length >= 3, `Expected rich drop table on ${kind}`);
    for (const drop of spec.drops) {
      assert.ok(ITEM_DEFINITIONS[drop.itemId], `Unknown drop itemId ${drop.itemId} on ${kind}`);
    }
  }

  // Size/power variety from very small (burrow_mite) up to colossi (hay_behemoth, meadow_wyrm)
  assert.ok(MONSTER_SPECS.burrow_mite.hitRadius < MONSTER_SPECS.petal_mantis.hitRadius);
  assert.ok(MONSTER_SPECS.petal_mantis.hitRadius < MONSTER_SPECS.bloom_treant.hitRadius);
  assert.ok(MONSTER_SPECS.bloom_treant.hitRadius <= MONSTER_SPECS.meadow_wyrm.hitRadius);
  assert.ok(MONSTER_SPECS.hay_behemoth.hitRadius >= 16);
  assert.ok(MONSTER_SPECS.hay_behemoth.baseHp > MONSTER_SPECS.bloom_treant.baseHp);
  assert.ok(MONSTER_SPECS.meadow_wyrm.baseHp > MONSTER_SPECS.meadow_centipede.baseHp);

  // Day-1 near-camp spawns exclude large/colossal threats in dawn_meadow
  for (let r = 0.02; r < 1; r += 0.08) {
    const day1NearPlan = pickMonsterSpawnPlan(
      {
        zone: 'surface',
        mineFloor: 0,
        biome: 'dawn_meadow',
        dayPhase: 'Noche',
        dayNumber: 1,
        worldTimeSec: 360,
        distanceFromCampPx: 180,
        nearVillage: false,
        nearLight: false,
      },
      () => r,
    );
    assert.equal(day1NearPlan.shouldSpawn, true);
    assert.ok(
      day1NearPlan.kind === 'slime' ||
        day1NearPlan.kind === 'thorn_beetle' ||
        day1NearPlan.kind === 'meadow_hopper' ||
        day1NearPlan.kind === 'burrow_mite',
      `Unexpected day-1 near-camp monster: ${day1NearPlan.kind}`,
    );
  }

  // Day 2+ far dawn_meadow allows full variety across day and night
  const farDayPlan = pickMonsterSpawnPlan(
    {
      zone: 'surface',
      mineFloor: 0,
      biome: 'dawn_meadow',
      dayPhase: 'Día',
      dayNumber: 2,
      worldTimeSec: 120,
      distanceFromCampPx: 600,
      nearVillage: false,
      nearLight: false,
    },
    () => 0.98,
  );
  assert.equal(farDayPlan.shouldSpawn, true);
  assert.equal(farDayPlan.kind, 'meadow_wyrm');

  const sim = createSimulation(null, DEFAULT_WORLD_SEED);
  sim.structuresByTile.clear();
  sim.player.invulnTimer = 0;
  sim.player.dashTimer = 0;
  sim.player.slowTimer = 0;
  sim.player.hp = 100;

  // 1. Briar Sprite fires a thorn_bolt and slows player on hit
  for (const m of sim.monsters) m.active = false;
  for (const ep of sim.enemyProjectiles) ep.active = false;
  const sprite = sim.monsters[0];
  sprite.active = true;
  sprite.id = sim.nextMonsterId++;
  sprite.kind = 'briar_sprite';
  sprite.x = sim.player.x + 76;
  sprite.y = sim.player.y;
  sprite.vx = 0;
  sprite.vy = 0;
  sprite.maxHp = MONSTER_SPECS.briar_sprite.baseHp;
  sprite.hp = sprite.maxHp;
  sprite.damageScale = 1;
  sprite.state = 'windup';
  sprite.stateTimer = 0.02;
  sprite.attackAngle = Math.PI;
  sprite.dyingTimer = 0;
  sprite.invulnTimer = 0;
  sprite.shieldTimer = 0;
  sprite.hopZ = 0;
  sprite.hopVz = 0;
  sprite.alerted = true;

  stepSimulation(sim, 0.05, emptyInput());
  const thornBolts = sim.enemyProjectiles.filter((p) => p.active && p.kind === 'thorn_bolt');
  assert.equal(thornBolts.length, 1, 'Expected briar_sprite to fire 1 thorn_bolt');
  thornBolts[0].x = sim.player.x;
  thornBolts[0].y = sim.player.y;
  sim.hitStopTimer = 0;
  stepSimulation(sim, 0.02, emptyInput());
  assert.ok(sim.player.slowTimer > 0.5, 'Expected thorn_bolt hit to slow the player');

  // 2. Meadow Wyrm fires 3 sun_bolt projectiles in a fan
  for (const m of sim.monsters) m.active = false;
  for (const ep of sim.enemyProjectiles) ep.active = false;
  sim.hitStopTimer = 0;
  sim.player.invulnTimer = 5;
  const wyrm = sim.monsters[0];
  wyrm.active = true;
  wyrm.id = sim.nextMonsterId++;
  wyrm.kind = 'meadow_wyrm';
  wyrm.x = sim.player.x + 88;
  wyrm.y = sim.player.y;
  wyrm.vx = 0;
  wyrm.vy = 0;
  wyrm.maxHp = MONSTER_SPECS.meadow_wyrm.baseHp;
  wyrm.hp = wyrm.maxHp;
  wyrm.damageScale = 1;
  wyrm.state = 'windup';
  wyrm.stateTimer = 0.02;
  wyrm.attackAngle = Math.PI;
  wyrm.dyingTimer = 0;
  wyrm.invulnTimer = 0;
  wyrm.shieldTimer = 0;
  wyrm.hopZ = 0;
  wyrm.hopVz = 0;
  wyrm.alerted = true;

  stepSimulation(sim, 0.05, emptyInput());
  const sunBolts = sim.enemyProjectiles.filter((p) => p.active && p.kind === 'sun_bolt');
  assert.equal(sunBolts.length, 3, 'Expected meadow_wyrm to fire 3 sun_bolt projectiles');

  // 3. Bloom Treant spore pollen burst damages and slows nearby player
  for (const m of sim.monsters) m.active = false;
  for (const ep of sim.enemyProjectiles) ep.active = false;
  sim.hitStopTimer = 0;
  sim.player.invulnTimer = 0;
  sim.player.slowTimer = 0;
  sim.player.hp = 100;
  const treant = sim.monsters[0];
  treant.active = true;
  treant.id = sim.nextMonsterId++;
  treant.kind = 'bloom_treant';
  treant.x = sim.player.x + 24;
  treant.y = sim.player.y;
  treant.vx = 0;
  treant.vy = 0;
  treant.maxHp = MONSTER_SPECS.bloom_treant.baseHp;
  treant.hp = treant.maxHp;
  treant.damageScale = 1;
  treant.state = 'windup';
  treant.stateTimer = 0.02;
  treant.attackAngle = Math.PI;
  treant.dyingTimer = 0;
  treant.invulnTimer = 0;
  treant.shieldTimer = 0;
  treant.hopZ = 0;
  treant.hopVz = 0;
  treant.alerted = true;

  stepSimulation(sim, 0.05, emptyInput());
  assert.ok(sim.player.hp < 100, 'Expected bloom_treant pollen burst to damage nearby player');
  assert.ok(sim.player.slowTimer >= 1.2, 'Expected bloom_treant pollen burst to slow nearby player');

  // 4. Meadow Hopper launches into the air on lunge
  for (const m of sim.monsters) m.active = false;
  sim.hitStopTimer = 0;
  sim.player.invulnTimer = 5;
  const hopper = sim.monsters[0];
  hopper.active = true;
  hopper.id = sim.nextMonsterId++;
  hopper.kind = 'meadow_hopper';
  hopper.x = sim.player.x + 42;
  hopper.y = sim.player.y;
  hopper.vx = 0;
  hopper.vy = 0;
  hopper.maxHp = MONSTER_SPECS.meadow_hopper.baseHp;
  hopper.hp = hopper.maxHp;
  hopper.damageScale = 1;
  hopper.state = 'windup';
  hopper.stateTimer = 0.02;
  hopper.attackAngle = Math.PI;
  hopper.dyingTimer = 0;
  hopper.invulnTimer = 0;
  hopper.shieldTimer = 0;
  hopper.hopZ = 0;
  hopper.hopVz = 0;
  hopper.alerted = true;

  stepSimulation(sim, 0.05, emptyInput());
  assert.ok(hopper.hopZ > 0 || hopper.hopVz > 0, 'Expected meadow_hopper to hop when lunging');
});

test('8 new mossy_ruins monsters cover very-small to very-large tiers, valid drops, pool integrity, and unique behaviors', () => {
  const newMossyKinds: MonsterKind[] = [
    'lichen_tick',
    'fern_imp',
    'relic_wisp',
    'bark_prowler',
    'ruin_crawler',
    'fungal_warden',
    'moss_colossus',
    'ancient_hydra',
  ];

  const pool = getSurfaceBiomeMonsterPool('mossy_ruins');
  assert.ok(pool.includes('moss_spider'), 'Expected moss_spider to remain in mossy_ruins');
  assert.ok(pool.includes('stone_sentinel'), 'Expected stone_sentinel to remain in mossy_ruins');
  assert.ok(pool.includes('elder_golem'), 'Expected elder_golem to remain in mossy_ruins');

  for (const kind of newMossyKinds) {
    assert.ok(pool.includes(kind), `Expected ${kind} in mossy_ruins monster pool`);
    const spec = MONSTER_SPECS[kind];
    assert.ok(spec, `Expected spec for ${kind}`);
    assert.ok(spec.label.length > 0);
    assert.ok(spec.drops.length >= 3, `Expected rich drop table on ${kind}`);
    for (const drop of spec.drops) {
      assert.ok(ITEM_DEFINITIONS[drop.itemId], `Unknown drop itemId ${drop.itemId} on ${kind}`);
    }
  }

  // Size/power variety from very small (lichen_tick) up to colossi (moss_colossus, ancient_hydra)
  assert.ok(MONSTER_SPECS.lichen_tick.hitRadius < MONSTER_SPECS.bark_prowler.hitRadius);
  assert.ok(MONSTER_SPECS.bark_prowler.hitRadius < MONSTER_SPECS.fungal_warden.hitRadius);
  assert.ok(MONSTER_SPECS.fungal_warden.hitRadius <= MONSTER_SPECS.ancient_hydra.hitRadius);
  assert.ok(MONSTER_SPECS.moss_colossus.hitRadius >= 16);
  assert.ok(MONSTER_SPECS.moss_colossus.baseHp > MONSTER_SPECS.fungal_warden.baseHp);
  assert.ok(MONSTER_SPECS.ancient_hydra.baseHp > MONSTER_SPECS.ruin_crawler.baseHp);

  // Daytime mossy_ruins spawns allow new daytime guardians like fern_imp and ancient_hydra
  const dayImpPlan = pickMonsterSpawnPlan(
    {
      zone: 'surface',
      mineFloor: 0,
      biome: 'mossy_ruins',
      dayPhase: 'Día',
      dayNumber: 2,
      worldTimeSec: 120,
      distanceFromCampPx: 420,
      nearVillage: false,
      nearLight: false,
    },
    () => 0.65,
  );
  assert.equal(dayImpPlan.shouldSpawn, true);
  assert.equal(dayImpPlan.kind, 'fern_imp');

  const dayHydraPlan = pickMonsterSpawnPlan(
    {
      zone: 'surface',
      mineFloor: 0,
      biome: 'mossy_ruins',
      dayPhase: 'Día',
      dayNumber: 2,
      worldTimeSec: 120,
      distanceFromCampPx: 500,
      nearVillage: false,
      nearLight: false,
    },
    () => 0.94,
  );
  assert.equal(dayHydraPlan.shouldSpawn, true);
  assert.equal(dayHydraPlan.kind, 'ancient_hydra');

  const sim = createSimulation(null, DEFAULT_WORLD_SEED);
  sim.structuresByTile.clear();
  sim.player.invulnTimer = 0;
  sim.player.dashTimer = 0;
  sim.player.slowTimer = 0;
  sim.player.hp = 100;

  // 1. Relic Wisp fires moss_bolt and slows player on hit
  for (const m of sim.monsters) m.active = false;
  for (const ep of sim.enemyProjectiles) ep.active = false;
  const wisp = sim.monsters[0];
  wisp.active = true;
  wisp.id = sim.nextMonsterId++;
  wisp.kind = 'relic_wisp';
  wisp.x = sim.player.x + 78;
  wisp.y = sim.player.y;
  wisp.vx = 0;
  wisp.vy = 0;
  wisp.maxHp = MONSTER_SPECS.relic_wisp.baseHp;
  wisp.hp = wisp.maxHp;
  wisp.damageScale = 1;
  wisp.state = 'windup';
  wisp.stateTimer = 0.02;
  wisp.attackAngle = Math.PI;
  wisp.dyingTimer = 0;
  wisp.invulnTimer = 0;
  wisp.shieldTimer = 0;
  wisp.hopZ = 0;
  wisp.hopVz = 0;
  wisp.alerted = true;

  stepSimulation(sim, 0.05, emptyInput());
  const wispBolts = sim.enemyProjectiles.filter((p) => p.active && p.kind === 'moss_bolt');
  assert.equal(wispBolts.length, 1, 'Expected relic_wisp to fire 1 moss_bolt');
  wispBolts[0].x = sim.player.x;
  wispBolts[0].y = sim.player.y;
  sim.hitStopTimer = 0;
  stepSimulation(sim, 0.02, emptyInput());
  assert.ok(sim.player.slowTimer > 0.5, 'Expected moss_bolt hit to slow the player');

  // 2. Ancient Hydra fires 3 moss_bolt projectiles in a fan
  for (const m of sim.monsters) m.active = false;
  for (const ep of sim.enemyProjectiles) ep.active = false;
  sim.hitStopTimer = 0;
  sim.player.invulnTimer = 5;
  const hydra = sim.monsters[0];
  hydra.active = true;
  hydra.id = sim.nextMonsterId++;
  hydra.kind = 'ancient_hydra';
  hydra.x = sim.player.x + 90;
  hydra.y = sim.player.y;
  hydra.vx = 0;
  hydra.vy = 0;
  hydra.maxHp = MONSTER_SPECS.ancient_hydra.baseHp;
  hydra.hp = hydra.maxHp;
  hydra.damageScale = 1;
  hydra.state = 'windup';
  hydra.stateTimer = 0.02;
  hydra.attackAngle = Math.PI;
  hydra.dyingTimer = 0;
  hydra.invulnTimer = 0;
  hydra.shieldTimer = 0;
  hydra.hopZ = 0;
  hydra.hopVz = 0;
  hydra.alerted = true;

  stepSimulation(sim, 0.05, emptyInput());
  const hydraBolts = sim.enemyProjectiles.filter((p) => p.active && p.kind === 'moss_bolt');
  assert.equal(hydraBolts.length, 3, 'Expected ancient_hydra to fire 3 moss_bolt projectiles');

  // 3. Fungal Warden spore burst damages and slows nearby player
  for (const m of sim.monsters) m.active = false;
  for (const ep of sim.enemyProjectiles) ep.active = false;
  sim.hitStopTimer = 0;
  sim.player.invulnTimer = 0;
  sim.player.slowTimer = 0;
  sim.player.hp = 100;
  const warden = sim.monsters[0];
  warden.active = true;
  warden.id = sim.nextMonsterId++;
  warden.kind = 'fungal_warden';
  warden.x = sim.player.x + 24;
  warden.y = sim.player.y;
  warden.vx = 0;
  warden.vy = 0;
  warden.maxHp = MONSTER_SPECS.fungal_warden.baseHp;
  warden.hp = warden.maxHp;
  warden.damageScale = 1;
  warden.state = 'windup';
  warden.stateTimer = 0.02;
  warden.attackAngle = Math.PI;
  warden.dyingTimer = 0;
  warden.invulnTimer = 0;
  warden.shieldTimer = 0;
  warden.hopZ = 0;
  warden.hopVz = 0;
  warden.alerted = true;

  stepSimulation(sim, 0.05, emptyInput());
  assert.ok(sim.player.hp < 100, 'Expected fungal_warden spore burst to damage nearby player');
  assert.ok(sim.player.slowTimer >= 1.2, 'Expected fungal_warden spore burst to slow nearby player');

  // 4. Fern Imp leaps into the air on lunge
  for (const m of sim.monsters) m.active = false;
  sim.hitStopTimer = 0;
  sim.player.invulnTimer = 5;
  const imp = sim.monsters[0];
  imp.active = true;
  imp.id = sim.nextMonsterId++;
  imp.kind = 'fern_imp';
  imp.x = sim.player.x + 40;
  imp.y = sim.player.y;
  imp.vx = 0;
  imp.vy = 0;
  imp.maxHp = MONSTER_SPECS.fern_imp.baseHp;
  imp.hp = imp.maxHp;
  imp.damageScale = 1;
  imp.state = 'windup';
  imp.stateTimer = 0.02;
  imp.attackAngle = Math.PI;
  imp.dyingTimer = 0;
  imp.invulnTimer = 0;
  imp.shieldTimer = 0;
  imp.hopZ = 0;
  imp.hopVz = 0;
  imp.alerted = true;

  stepSimulation(sim, 0.05, emptyInput());
  assert.ok(imp.hopZ > 0 || imp.hopVz > 0, 'Expected fern_imp to hop when lunging');
});

test('8 new twilight_garden monsters cover very-small to very-large tiers, valid drops, pool integrity, and unique behaviors', () => {
  const newTwilightKinds: MonsterKind[] = [
    'twilight_moth',
    'fae_sprite',
    'petal_weaver',
    'moon_lynx',
    'silk_serpent',
    'mycelium_brute',
    'willow_colossus',
    'sylvan_leviathan',
  ];

  const pool = getSurfaceBiomeMonsterPool('twilight_garden');
  assert.ok(pool.includes('twilight_wisp'), 'Expected twilight_wisp to remain in twilight_garden');
  assert.ok(pool.includes('spore_cap'), 'Expected spore_cap to remain in twilight_garden');
  assert.ok(pool.includes('elder_golem'), 'Expected elder_golem to remain in twilight_garden');

  for (const kind of newTwilightKinds) {
    assert.ok(pool.includes(kind), `Expected ${kind} in twilight_garden monster pool`);
    const spec = MONSTER_SPECS[kind];
    assert.ok(spec, `Expected spec for ${kind}`);
    assert.ok(spec.label.length > 0);
    assert.ok(spec.drops.length >= 3, `Expected rich drop table on ${kind}`);
    for (const drop of spec.drops) {
      assert.ok(ITEM_DEFINITIONS[drop.itemId], `Unknown drop itemId ${drop.itemId} on ${kind}`);
    }
  }

  // Size/power variety from very small (twilight_moth) up to colossi (willow_colossus, sylvan_leviathan)
  assert.ok(MONSTER_SPECS.twilight_moth.hitRadius < MONSTER_SPECS.moon_lynx.hitRadius);
  assert.ok(MONSTER_SPECS.moon_lynx.hitRadius < MONSTER_SPECS.mycelium_brute.hitRadius);
  assert.ok(MONSTER_SPECS.mycelium_brute.hitRadius <= MONSTER_SPECS.sylvan_leviathan.hitRadius);
  assert.ok(MONSTER_SPECS.willow_colossus.hitRadius >= 16);
  assert.ok(MONSTER_SPECS.willow_colossus.baseHp > MONSTER_SPECS.mycelium_brute.baseHp);
  assert.ok(MONSTER_SPECS.sylvan_leviathan.baseHp > MONSTER_SPECS.silk_serpent.baseHp);

  // Daytime twilight_garden spawns allow new daytime guardians like fae_sprite and sylvan_leviathan
  const dayFaePlan = pickMonsterSpawnPlan(
    {
      zone: 'surface',
      mineFloor: 0,
      biome: 'twilight_garden',
      dayPhase: 'Día',
      dayNumber: 2,
      worldTimeSec: 120,
      distanceFromCampPx: 460,
      nearVillage: false,
      nearLight: false,
    },
    () => 0.65,
  );
  assert.equal(dayFaePlan.shouldSpawn, true);
  assert.equal(dayFaePlan.kind, 'fae_sprite');

  const dayLeviathanPlan = pickMonsterSpawnPlan(
    {
      zone: 'surface',
      mineFloor: 0,
      biome: 'twilight_garden',
      dayPhase: 'Día',
      dayNumber: 2,
      worldTimeSec: 120,
      distanceFromCampPx: 520,
      nearVillage: false,
      nearLight: false,
    },
    () => 0.94,
  );
  assert.equal(dayLeviathanPlan.shouldSpawn, true);
  assert.equal(dayLeviathanPlan.kind, 'sylvan_leviathan');

  const sim = createSimulation(null, DEFAULT_WORLD_SEED);
  sim.structuresByTile.clear();
  sim.player.invulnTimer = 0;
  sim.player.dashTimer = 0;
  sim.player.slowTimer = 0;
  sim.player.hp = 100;

  // 1. Petal Weaver fires twilight_bolt and slows player on hit
  for (const m of sim.monsters) m.active = false;
  for (const ep of sim.enemyProjectiles) ep.active = false;
  const weaver = sim.monsters[0];
  weaver.active = true;
  weaver.id = sim.nextMonsterId++;
  weaver.kind = 'petal_weaver';
  weaver.x = sim.player.x + 80;
  weaver.y = sim.player.y;
  weaver.vx = 0;
  weaver.vy = 0;
  weaver.maxHp = MONSTER_SPECS.petal_weaver.baseHp;
  weaver.hp = weaver.maxHp;
  weaver.damageScale = 1;
  weaver.state = 'windup';
  weaver.stateTimer = 0.02;
  weaver.attackAngle = Math.PI;
  weaver.dyingTimer = 0;
  weaver.invulnTimer = 0;
  weaver.shieldTimer = 0;
  weaver.hopZ = 0;
  weaver.hopVz = 0;
  weaver.alerted = true;

  stepSimulation(sim, 0.05, emptyInput());
  const weaverBolts = sim.enemyProjectiles.filter((p) => p.active && p.kind === 'twilight_bolt');
  assert.equal(weaverBolts.length, 1, 'Expected petal_weaver to fire 1 twilight_bolt');
  weaverBolts[0].x = sim.player.x;
  weaverBolts[0].y = sim.player.y;
  sim.hitStopTimer = 0;
  stepSimulation(sim, 0.02, emptyInput());
  assert.ok(sim.player.slowTimer > 0.5, 'Expected twilight_bolt hit to slow the player');

  // 2. Sylvan Leviathan fires 3 twilight_bolt projectiles in a fan
  for (const m of sim.monsters) m.active = false;
  for (const ep of sim.enemyProjectiles) ep.active = false;
  sim.hitStopTimer = 0;
  sim.player.invulnTimer = 5;
  const leviathan = sim.monsters[0];
  leviathan.active = true;
  leviathan.id = sim.nextMonsterId++;
  leviathan.kind = 'sylvan_leviathan';
  leviathan.x = sim.player.x + 92;
  leviathan.y = sim.player.y;
  leviathan.vx = 0;
  leviathan.vy = 0;
  leviathan.maxHp = MONSTER_SPECS.sylvan_leviathan.baseHp;
  leviathan.hp = leviathan.maxHp;
  leviathan.damageScale = 1;
  leviathan.state = 'windup';
  leviathan.stateTimer = 0.02;
  leviathan.attackAngle = Math.PI;
  leviathan.dyingTimer = 0;
  leviathan.invulnTimer = 0;
  leviathan.shieldTimer = 0;
  leviathan.hopZ = 0;
  leviathan.hopVz = 0;
  leviathan.alerted = true;

  stepSimulation(sim, 0.05, emptyInput());
  const leviathanBolts = sim.enemyProjectiles.filter((p) => p.active && p.kind === 'twilight_bolt');
  assert.equal(leviathanBolts.length, 3, 'Expected sylvan_leviathan to fire 3 twilight_bolt projectiles');

  // 3. Mycelium Brute spore burst damages and slows nearby player
  for (const m of sim.monsters) m.active = false;
  for (const ep of sim.enemyProjectiles) ep.active = false;
  sim.hitStopTimer = 0;
  sim.player.invulnTimer = 0;
  sim.player.slowTimer = 0;
  sim.player.hp = 100;
  const brute = sim.monsters[0];
  brute.active = true;
  brute.id = sim.nextMonsterId++;
  brute.kind = 'mycelium_brute';
  brute.x = sim.player.x + 24;
  brute.y = sim.player.y;
  brute.vx = 0;
  brute.vy = 0;
  brute.maxHp = MONSTER_SPECS.mycelium_brute.baseHp;
  brute.hp = brute.maxHp;
  brute.damageScale = 1;
  brute.state = 'windup';
  brute.stateTimer = 0.02;
  brute.attackAngle = Math.PI;
  brute.dyingTimer = 0;
  brute.invulnTimer = 0;
  brute.shieldTimer = 0;
  brute.hopZ = 0;
  brute.hopVz = 0;
  brute.alerted = true;

  stepSimulation(sim, 0.05, emptyInput());
  assert.ok(sim.player.hp < 100, 'Expected mycelium_brute spore burst to damage nearby player');
  assert.ok(sim.player.slowTimer >= 1.2, 'Expected mycelium_brute spore burst to slow nearby player');

  // 4. Fae Sprite leaps into the air on lunge
  for (const m of sim.monsters) m.active = false;
  sim.hitStopTimer = 0;
  sim.player.invulnTimer = 5;
  const fae = sim.monsters[0];
  fae.active = true;
  fae.id = sim.nextMonsterId++;
  fae.kind = 'fae_sprite';
  fae.x = sim.player.x + 40;
  fae.y = sim.player.y;
  fae.vx = 0;
  fae.vy = 0;
  fae.maxHp = MONSTER_SPECS.fae_sprite.baseHp;
  fae.hp = fae.maxHp;
  fae.damageScale = 1;
  fae.state = 'windup';
  fae.stateTimer = 0.02;
  fae.attackAngle = Math.PI;
  fae.dyingTimer = 0;
  fae.invulnTimer = 0;
  fae.shieldTimer = 0;
  fae.hopZ = 0;
  fae.hopVz = 0;
  fae.alerted = true;

  stepSimulation(sim, 0.05, emptyInput());
  assert.ok(fae.hopZ > 0 || fae.hopVz > 0, 'Expected fae_sprite to hop when lunging');
});

test('Guide statue unpetrifies inside pre-built village houses, on North/West gate thresholds, in large houses, and with indoor furniture', () => {
  const sim = createSimulation(null, 424242);
  const guide = sim.npcs[0];
  sim.structuresByTile.clear();
  sim.floorsByTile.clear();
  sim.treesByTile.clear();
  sim.stonesByTile.clear();
  sim.villageRoofsById.clear();

  // 1. Pre-built village house (open 2-tile doorway + VillageRoof + walls + floor)
  const tx1 = 20;
  const ty1 = 20;
  const tx2 = 25;
  const ty2 = 25;
  for (let ty = ty1; ty <= ty2; ty++) {
    for (let tx = tx1; tx <= tx2; tx++) {
      sim.floorsByTile.set(tileKey(tx, ty), { tx, ty, kind: 'wood_floor', hitFlash: 0 });
      const isEdge = tx === tx1 || tx === tx2 || ty === ty1 || ty === ty2;
      const isDoor = ty === ty2 && (tx === 22 || tx === 23);
      if (isEdge && !isDoor) {
        sim.structuresByTile.set(tileKey(tx, ty), {
          id: `vw:${tx},${ty}`,
          tx,
          ty,
          x: tx * TILE_SIZE + TILE_SIZE / 2,
          y: ty * TILE_SIZE + TILE_SIZE / 2,
          kind: 'wood_wall',
          hp: 40,
          maxHp: 40,
          blocksMovement: true,
          lightRadius: 0,
          hitFlash: 0,
        });
      }
    }
  }
  sim.villageRoofsById.set('test:cottage', {
    id: 'test:cottage',
    siteId: 'test',
    tx1,
    ty1,
    tx2,
    ty2,
    style: 'thatch',
    role: 'cottage',
    doorTx: 22,
    doorTy: ty2,
    doorWidth: 2,
    doorSide: 'south',
    roofAxis: 'ew',
    hasChimney: false,
    chimneyTx: 21,
    chimneyTy: 21,
    wallKeys: [],
  });

  // Standing outside the village house must stay petrified
  guide.x = 22 * TILE_SIZE + TILE_SIZE / 2;
  guide.y = (ty2 + 1) * TILE_SIZE + TILE_SIZE / 2;
  for (let i = 0; i < 6; i++) stepSimulation(sim, 0.06, emptyInput());
  assert.equal(guide.petrified, true, 'Guide outside village house must stay petrified');

  // Inside the village house -> unpetrifies even with open 2-tile doorway
  guide.x = 22 * TILE_SIZE + TILE_SIZE / 2;
  guide.y = 22 * TILE_SIZE + TILE_SIZE / 2;
  let wokeInVillage = false;
  for (let i = 0; i < 6; i++) {
    const ev = stepSimulation(sim, 0.06, emptyInput());
    if (ev.unpetrifiedNpc) wokeInVillage = true;
  }
  assert.equal(wokeInVillage, true, 'Expected Guide to unpetrify inside pre-built village house');
  assert.equal(guide.petrified, false);

  // 2. North/West gate threshold evaluation + furniture floor coverage + >120 interior tiles
  const sim2 = createSimulation(null, 555666);
  const g2 = sim2.npcs[0];
  sim2.structuresByTile.clear();
  sim2.floorsByTile.clear();
  sim2.treesByTile.clear();
  sim2.stonesByTile.clear();
  sim2.villageRoofsById.clear();

  // Build 12x12 interior (144 tiles > old 120 cap) at 10..23 x 10..23 with North gate at (16, 10)
  for (let ty = 10; ty <= 23; ty++) {
    for (let tx = 10; tx <= 23; tx++) {
      const isEdge = tx === 10 || tx === 23 || ty === 10 || ty === 23;
      if (isEdge) {
        const isGate = ty === 10 && tx === 16;
        sim2.structuresByTile.set(tileKey(tx, ty), {
          id: `bw:${tx},${ty}`,
          tx,
          ty,
          x: tx * TILE_SIZE + TILE_SIZE / 2,
          y: ty * TILE_SIZE + TILE_SIZE / 2,
          kind: isGate ? 'fence_gate' : 'stone_wall',
          hp: 40,
          maxHp: 40,
          blocksMovement: !isGate,
          isOpen: isGate,
          lightRadius: 0,
          hitFlash: 0,
        });
      } else if (!(tx === 11 && ty === 11) && !(tx === 12 && ty === 11)) {
        sim2.floorsByTile.set(tileKey(tx, ty), { tx, ty, kind: 'stone_floor', hitFlash: 0 });
      }
    }
  }
  // Place a 2x1 cozy_bed over the two unfloored tiles (11..12, 11)
  sim2.structuresByTile.set(tileKey(11, 11), {
    id: 'bed:11,11',
    tx: 11,
    ty: 11,
    x: 12 * TILE_SIZE,
    y: 11 * TILE_SIZE + TILE_SIZE / 2,
    kind: 'cozy_bed',
    rotation: 0,
    widthTiles: 2,
    heightTiles: 1,
    hp: 30,
    maxHp: 30,
    blocksMovement: true,
    lightRadius: 0,
    hitFlash: 0,
  });

  // Standing directly on the North fence_gate threshold (16, 10) should still validate interior
  const gateEval = evaluateHouseAtPosition(
    {
      structuresByTile: sim2.structuresByTile,
      floorsByTile: sim2.floorsByTile,
      worldSeed: sim2.worldSeed,
      worldGenConfig: sim2.worldGenConfig,
    },
    16 * TILE_SIZE + TILE_SIZE / 2,
    10 * TILE_SIZE + TILE_SIZE / 2,
  );
  assert.equal(gateEval.valid, true, 'Expected North gate threshold + 144-tile house + bed coverage to validate');
  assert.equal(gateEval.interiorCount, 144);

  g2.x = 16 * TILE_SIZE + TILE_SIZE / 2;
  g2.y = 10 * TILE_SIZE + TILE_SIZE / 2;
  for (let i = 0; i < 6; i++) stepSimulation(sim2, 0.06, emptyInput());
  assert.equal(g2.petrified, false, 'Expected Guide at North gate threshold to unpetrify');
});

test('flash_circle ruin generates opposite starter mine with 10 pillars, indestructible monolith_pedestal, and reusable boss summoning', () => {
  const sim = createSimulation(null, 133742);
  const [ax, ay] = getStarterAltarCoords(sim.worldSeed);
  const planned = getRegionPlannedSite(ax, ay, sim.worldSeed, sim.worldGenConfig);
  assert.ok(planned && planned.active);
  assert.equal(planned.kind, 'ruin');
  assert.equal(planned.variant, 'flash_circle');

  const layout = generateSiteLayout(sim.worldSeed, planned);
  const pillars = layout.structures.filter((s) => s.kind === 'stone_pillar');
  const pedestals = layout.structures.filter((s) => s.kind === 'monolith_pedestal');
  assert.equal(pillars.length, 10);
  assert.equal(pedestals.length, 1);

  // Move player to altar plaza to materialize it
  sim.player.x = planned.centerTx * TILE_SIZE;
  sim.player.y = (planned.centerTy + 3) * TILE_SIZE;
  stepSimulation(sim, 0.016, emptyInput());
  assert.equal(getHudSnapshot(sim).biomeLabel, getWorldSiteName(planned));

  const pedestal = Array.from(sim.structuresByTile.values()).find((s) => s.kind === 'monolith_pedestal')!;
  assert.ok(pedestal);
  assert.equal(Boolean(pedestal.slotted), false);

  // Indestructible to pickaxe
  sim.player.x = pedestal.x;
  sim.player.y = pedestal.y + 18;
  sim.player.facingAngle = -Math.PI / 2;
  sim.player.hotbar[0] = { itemId: 'iron_pick', count: 1 };
  selectHotbarSlot(sim, 0);
  stepSimulation(sim, 0.016, emptyInput({ actionJustPressed: true, placeTile: { tx: pedestal.tx, ty: pedestal.ty } }));
  for (let i = 0; i < 12; i++) stepSimulation(sim, 0.04, emptyInput());
  assert.ok(sim.structuresByTile.has(tileKey(pedestal.tx, pedestal.ty)));
  assert.equal(pedestal.hp, pedestal.maxHp);

  // Attempting to activate without flash_monolith fails cleanly
  assert.equal(interactAtTile(sim, pedestal.tx, pedestal.ty), 'pedestal_needs_monolith');

  // Craft flash_monolith at workbench (Era IV Iron tier)
  sim.structuresByTile.set(tileKey(pedestal.tx + 3, pedestal.ty), {
    id: 'wb_test',
    tx: pedestal.tx + 3,
    ty: pedestal.ty,
    x: (pedestal.tx + 4) * TILE_SIZE,
    y: pedestal.ty * TILE_SIZE + TILE_SIZE / 2,
    kind: 'workbench',
    hp: 40,
    maxHp: 40,
    blocksMovement: true,
    lightRadius: 0,
    hitFlash: 0,
  });
  sim.player.hotbar = [null, null, null, null, null];
  addItemToInventory(sim.player.hotbar, sim.player.backpack, 'iron_ingot', 4);
  addItemToInventory(sim.player.hotbar, sim.player.backpack, 'stone', 15);
  addItemToInventory(sim.player.hotbar, sim.player.backpack, 'coal', 6);
  sim.player.x = (pedestal.tx + 3) * TILE_SIZE;
  sim.player.y = (pedestal.ty + 1) * TILE_SIZE;
  assert.equal(tryCraftById(sim, 'flash_monolith'), true);
  assert.equal(countItemInInventory(sim.player.hotbar, sim.player.backpack, 'flash_monolith'), 1);

  // Interact with pedestal -> consumes flash_monolith, sets slotted=true, starts summon ritual
  sim.player.x = pedestal.x;
  sim.player.y = pedestal.y + 18;
  assert.equal(performInteract(sim), 'boss_summon_started');
  assert.equal(countItemInInventory(sim.player.hotbar, sim.player.backpack, 'flash_monolith'), 0);
  assert.equal(pedestal.slotted, true);
  assert.equal(getHudSnapshot(sim).bossSummonActive, true);

  // Complete 2.4s summoning ritual -> spawns flash_sentinel
  let awakenedEvent = false;
  for (let i = 0; i < 55; i++) {
    const ev = stepSimulation(sim, 0.05, emptyInput());
    if (ev.bossAwakened) awakenedEvent = true;
  }
  assert.equal(awakenedEvent, true);
  const hudDuringBoss = getHudSnapshot(sim);
  assert.equal(hudDuringBoss.bossSummonActive, false);
  assert.ok(hudDuringBoss.activeBoss);
  assert.equal(hudDuringBoss.activeBoss?.kind, 'flash_sentinel');
  assert.equal(hudDuringBoss.activeBoss?.phase, 1);

  // Cannot re-summon while boss is already active
  assert.equal(interactAtTile(sim, pedestal.tx, pedestal.ty), 'boss_already_active');

  // Defeat boss -> drops flash_core & sentinel_trophy, sets firstBossDefeated, unlocks tech + lore, allows free re-summon
  const boss = sim.monsters.find((m) => m.active && m.kind === 'flash_sentinel')!;
  boss.hp = 1;
  sim.player.hotbar[0] = { itemId: 'iron_sword', count: 1 };
  selectHotbarSlot(sim, 0);
  sim.player.x = boss.x - 18;
  sim.player.y = boss.y;
  sim.player.facingAngle = 0;
  let defeatedEvent = false;
  for (let i = 0; i < 12; i++) {
    const ev = stepSimulation(sim, 0.04, emptyInput({ actionJustPressed: i === 0 }));
    if (ev.bossDefeated) defeatedEvent = true;
  }
  assert.equal(defeatedEvent, true);
  assert.equal(sim.firstBossDefeated, true);

  const droppedCore =
    sim.drops.some((d) => d.active && d.itemId === 'flash_core') ||
    countItemInInventory(sim.player.hotbar, sim.player.backpack, 'flash_core') > 0;
  const droppedTrophy =
    sim.drops.some((d) => d.active && d.itemId === 'sentinel_trophy') ||
    countItemInInventory(sim.player.hotbar, sim.player.backpack, 'sentinel_trophy') > 0;
  assert.equal(droppedCore, true);
  assert.equal(droppedTrophy, true);

  // Tech node + Guide post-boss lore reflect victory
  const tree = evaluateTechTree({
    discoveredItems: Array.from(sim.discoveredItems),
    placedStructures: [],
    unlockedRecipeIds: Array.from(sim.unlockedRecipeIds),
    backpackUnlocked: false,
    hasFarmPlot: false,
    treesChopped: 0,
    monstersDefeated: sim.monstersDefeated,
    itemsCrafted: sim.itemsCrafted,
    firstBossDefeated: sim.firstBossDefeated,
  });
  const sentinelNode = tree.find((n) => n.definition.id === 'sentinel_awakening');
  assert.equal(sentinelNode?.status, 'completed');
  const lorePostBoss = getGuideLoreQuotes('Alden', 1, true);
  assert.ok(lorePostBoss.some((q) => q.includes('Centinela del Destello')));

  // Save & load preserves pedestal.slotted and firstBossDefeated, and slotted pedestal re-summons for free
  const saved = serializeSurvivalData(sim);
  const reloaded = createSimulation(saved);
  assert.equal(reloaded.firstBossDefeated, true);
  const reloadedPedestal = reloaded.structuresByTile.get(tileKey(pedestal.tx, pedestal.ty));
  assert.equal(reloadedPedestal?.slotted, true);
  reloaded.player.x = reloadedPedestal!.x;
  reloaded.player.y = reloadedPedestal!.y + 18;
  assert.equal(interactAtTile(reloaded, reloadedPedestal!.tx, reloadedPedestal!.ty), 'boss_summon_started');
});

test('flash_sentinel Destello Petrificante checks LoS cover behind stone_pillar, enters Phase II, and awakening_charm reduces slow duration', () => {
  const sim = createSimulation(null, 778899);
  sim.dayProgress = 0.25; // Midday — boss must never despawn in daylight
  sim.player.x = 0;
  sim.player.y = 48;
  const boss = spawnFlashSentinel(sim, 0, 0);
  boss.bossAttackMode = 'flash';
  boss.state = 'windup';
  boss.stateTimer = 0.03;

  // 1. Place a stone_pillar directly between boss (0,0) and player (0,48) -> LoS blocked -> 0 damage & 0 slow!
  sim.structuresByTile.set(tileKey(0, 3), {
    id: 'pillar_cover',
    tx: 0,
    ty: 3,
    x: 4,
    y: 28,
    kind: 'stone_pillar',
    hp: 72,
    maxHp: 72,
    blocksMovement: true,
    lightRadius: 0,
    hitFlash: 0,
  });
  const hpBeforeCover = sim.player.hp;
  stepSimulation(sim, 0.05, emptyInput());
  assert.equal(sim.player.hp, hpBeforeCover, 'Expected stone_pillar to block Destello Petrificante');
  assert.equal(sim.player.slowTimer, 0, 'Expected no petrification slow behind cover');

  // 2. Remove cover and drop boss below 50% HP -> transitions to Phase II, open-LoS flash damages and petrifies player
  sim.structuresByTile.delete(tileKey(0, 3));
  boss.hp = Math.floor(boss.maxHp * 0.45);
  boss.bossAttackMode = 'flash';
  boss.state = 'windup';
  boss.stateTimer = 0.03;
  sim.player.invulnTimer = 0;
  sim.player.x = 0;
  sim.player.y = 60;
  stepSimulation(sim, 0.05, emptyInput());
  assert.equal(boss.bossPhase, 2, 'Expected Phase II transition below 50% HP');
  assert.ok(sim.player.hp < hpBeforeCover, 'Expected open-LoS Destello Petrificante to deal damage');
  assert.ok(sim.player.slowTimer > 1.5, 'Expected open-LoS Destello Petrificante to apply slow');

  // 3. Equipping awakening_charm reduces slow duration by 80%
  sim.player.slowTimer = 0;
  sim.player.accessories[0] = { itemId: 'awakening_charm', count: 1 };
  applyPlayerSlow(sim, 2.4);
  assert.ok(sim.player.slowTimer > 0.3 && sim.player.slowTimer <= 0.55, `Expected ~0.48s slow, got ${sim.player.slowTimer}`);
});

test('starvation triggers periodic starvePulse cues and resets cleanly when fed', () => {
  const sim = createSimulation(null, 424242);
  sim.player.hunger = 0;
  sim.player.hp = 60;
  const ev1 = stepSimulation(sim, 0.05, emptyInput());
  assert.equal(ev1.starvePulse, true);
  assert.ok(sim.starveCueTimer > 1.3);
  assert.ok(sim.player.hp < 60);
  assert.ok(sim.screenShakeTimer > 0);

  // Subsequent frame before timer expires does not spam starvePulse
  const ev2 = stepSimulation(sim, 0.05, emptyInput());
  assert.equal(ev2.starvePulse, false);

  // Eating resets starveCueTimer to 0
  sim.player.hunger = 40;
  stepSimulation(sim, 0.05, emptyInput());
  assert.equal(sim.starveCueTimer, 0);
});

test('chest quickMove, trashChestSlot, and dropChestSlotToWorld move, delete, and drop items accurately', () => {
  const sim = createSimulation(null, 515151);
  const chestKey = tileKey(1, 0);
  const chestSlots = Array.from({ length: 12 }, () => null as { itemId: ItemId; count: number } | null);
  sim.structuresByTile.set(chestKey, {
    id: 'chest_test',
    tx: 1,
    ty: 0,
    x: 24,
    y: 8,
    kind: 'chest',
    hp: 30,
    maxHp: 30,
    blocksMovement: true,
    lightRadius: 0,
    hitFlash: 0,
    chestSlots,
  });

  // Put wood into hotbar slot 6 and quick-move into chest
  sim.player.hotbar[6] = { itemId: 'wood', count: 10 };
  assert.equal(quickMoveChestSlot(sim, chestKey, 'hotbar', 6), true);
  assert.equal(sim.player.hotbar[6], null);
  assert.deepEqual(chestSlots[0], { itemId: 'wood', count: 10 });

  // Second stack merges cleanly in chest
  sim.player.hotbar[6] = { itemId: 'wood', count: 5 };
  assert.equal(quickMoveChestSlot(sim, chestKey, 'hotbar', 6), true);
  assert.deepEqual(chestSlots[0], { itemId: 'wood', count: 15 });

  // Quick-move back from chest -> player inventory
  assert.equal(quickMoveChestSlot(sim, chestKey, 'chest', 0), true);
  assert.equal(chestSlots[0], null);
  assert.equal(countItemInInventory(sim.player.hotbar, sim.player.backpack, 'wood') >= 15, true);

  // Drop chest item to world spawns a world drop and clears slot
  chestSlots[2] = { itemId: 'stone', count: 4 };
  const dropsBefore = sim.drops.filter((d) => d.active).length;
  assert.equal(dropChestSlotToWorld(sim, chestKey, 'chest', 2), true);
  assert.equal(chestSlots[2], null);
  const activeDrops = sim.drops.filter((d) => d.active);
  assert.equal(activeDrops.length, dropsBefore + 1);
  const dropped = activeDrops[activeDrops.length - 1];
  assert.equal(dropped.itemId, 'stone');
  assert.equal(dropped.count, 4);

  // Trash chest item deletes it without spawning a world drop
  chestSlots[3] = { itemId: 'coal', count: 7 };
  assert.equal(trashChestSlot(sim, chestKey, 'chest', 3), true);
  assert.equal(chestSlots[3], null);
  assert.equal(sim.drops.filter((d) => d.active).length, dropsBefore + 1);

  // Empty slots return false safely
  assert.equal(trashChestSlot(sim, chestKey, 'chest', 3), false);
  assert.equal(dropChestSlotToWorld(sim, chestKey, 'chest', 3), false);
});

test('trashFurnaceSlot and dropFurnaceSlotToWorld handle fuel, input smelt reset, and output slots', () => {
  const sim = createSimulation(null, 616161);
  const furnaceKey = tileKey(2, 0);
  sim.structuresByTile.set(furnaceKey, {
    id: 'furnace_test',
    tx: 2,
    ty: 0,
    x: 40,
    y: 8,
    kind: 'furnace',
    hp: 40,
    maxHp: 40,
    blocksMovement: true,
    lightRadius: 0,
    hitFlash: 0,
    furnace: {
      fuel: { itemId: 'coal', count: 3 },
      input: { itemId: 'copper_ore', count: 4 },
      output: { itemId: 'copper_ingot', count: 2 },
      burnTime: 10,
      burnDuration: 20,
      smeltProgress: 0.75,
      smeltDuration: 4,
      activeInputId: 'copper_ore',
    },
  });

  // Dropping furnace input clears input and resets smeltProgress + activeInputId
  assert.equal(dropFurnaceSlotToWorld(sim, furnaceKey, 'input', 0), true);
  const f = sim.structuresByTile.get(furnaceKey)!.furnace!;
  assert.equal(f.input, null);
  assert.equal(f.smeltProgress, 0);
  assert.equal(f.activeInputId, null);
  assert.equal(sim.drops.some((d) => d.active && d.itemId === 'copper_ore' && d.count === 4), true);

  // Trashing fuel & output clears those slots without spawning drops
  const activeCountAfterInputDrop = sim.drops.filter((d) => d.active).length;
  assert.equal(trashFurnaceSlot(sim, furnaceKey, 'fuel', 0), true);
  assert.equal(f.fuel, null);
  assert.equal(trashFurnaceSlot(sim, furnaceKey, 'output', 0), true);
  assert.equal(f.output, null);
  assert.equal(sim.drops.filter((d) => d.active).length, activeCountAfterInputDrop);

  // Also test trashing input resets active progress
  f.input = { itemId: 'iron_ore', count: 2 };
  f.smeltProgress = 0.4;
  f.activeInputId = 'iron_ore';
  assert.equal(trashFurnaceSlot(sim, furnaceKey, 'input', 0), true);
  assert.equal(f.input, null);
  assert.equal(f.smeltProgress, 0);
  assert.equal(f.activeInputId, null);
});

test('discoverItem fast-paths repeated calls and respects direct discoveredItems mutations', () => {
  const sim = createSimulation(null, 717171);
  // First discovery of iron_ore unlocks recipes requiring iron_ore
  const firstUnlocks = discoverItem(sim, 'iron_ore', undefined, true);
  assert.equal(sim.discoveredItems.has('iron_ore'), true);
  assert.ok(firstUnlocks.length > 0);

  // Repeated discovery of already-discovered item returns [] immediately
  const repeatUnlocks = discoverItem(sim, 'iron_ore', undefined, true);
  assert.deepEqual(repeatUnlocks, []);

  // Direct test-style Set mutation still lets discoverItem evaluate unlocked recipes when called explicitly
  sim.discoveredItems.add('copper_ingot');
  const afterManualSet = discoverItem(sim, 'copper_ingot', undefined, true);
  assert.ok(afterManualSet.length > 0);
  assert.deepEqual(discoverItem(sim, 'copper_ingot', undefined, true), []);
});

test('Mascotas catalog: all 15 animal species have valid specs, pet_treat & beast_charm have recipes and drop sprites', () => {
  const allKinds = Object.keys(ANIMAL_SPECS) as AnimalKind[];
  assert.equal(allKinds.length, 15);
  for (const kind of allKinds) {
    const spec = PET_SPECS[kind];
    assert.ok(spec, `Missing PET_SPECS for ${kind}`);
    assert.ok(spec.maxHp > 0);
    assert.ok(spec.tameSteps >= 1 && spec.tameSteps <= 3);
    assert.ok(spec.tameFoods.includes('pet_treat'), `Expected pet_treat for ${kind}`);
    assert.equal(canFoodTameAnimal(kind, 'pet_treat'), true);
    assert.equal(canFoodTameAnimal(kind, spec.tameFoods[0]), true);
  }
  assert.equal(getTameHeartGain('pet_treat'), 2);
  assert.equal(getTameHeartGain('wheat'), 1);

  assert.ok(ITEM_DEFINITIONS.pet_treat);
  assert.ok(ITEM_DEFINITIONS.beast_charm);
  assert.equal(ITEM_DEFINITIONS.beast_charm.accessoryEffect?.extraPetSlots, 1);
  assert.ok(getDropSpritePattern('pet_treat'));
  assert.ok(getDropSpritePattern('beast_charm'));

  const treatRecipe = CRAFTING_RECIPES.find((r) => r.id === 'pet_treat');
  const charmRecipe = CRAFTING_RECIPES.find((r) => r.id === 'beast_charm');
  assert.ok(treatRecipe && treatRecipe.station === 'hand' && treatRecipe.outputCount === 2);
  assert.ok(charmRecipe && charmRecipe.station === 'arcane_table');
});

test('Mascotas taming, pack cap (1 -> 2 with beast_charm), mode switching, renaming, and save roundtrip', () => {
  const sim = createSimulation(null, 818181);
  sim.animals.forEach((a) => {
    a.active = false;
  });
  sim.player.x = 0;
  sim.player.y = 12;

  // Craft pet_treat from 2 berry + 1 fiber -> yields 2
  sim.player.hotbar = [
    { itemId: 'berry', count: 2 },
    { itemId: 'fiber', count: 1 },
    { itemId: 'wheat', count: 3 },
    { itemId: 'beast_charm', count: 1 },
    null,
  ];
  assert.equal(tryCraftById(sim, 'pet_treat'), true);
  const treatSlotIdx = sim.player.hotbar.findIndex((s) => s?.itemId === 'pet_treat');
  assert.ok(treatSlotIdx >= 0);
  assert.equal(countItemInInventory(sim.player.hotbar, sim.player.backpack, 'pet_treat'), 2);

  // Tame sheep (requires 2 hearts) in ONE pet_treat via performInteract
  const sheep = initAnimalEntity(sim.animals[0], 3001, 'sheep', sim.player.x + 18, sim.player.y, 0);
  selectHotbarSlot(sim, treatSlotIdx);
  assert.equal(performInteract(sim), 'tamed_pet');
  assert.equal(sheep.active, false);
  assert.equal(sim.pets.length, 1);
  assert.equal(sim.pets[0].kind, 'sheep');
  assert.equal(sim.pets[0].mode, 'active');
  assert.equal(sim.pets[0].bagSlots.length, 9);

  // Tame cow (requires 2 hearts) using 2 wheat (+1 per step); second pet starts in 'home' when maxActive=1
  const cow = initAnimalEntity(sim.animals[1], 3002, 'cow', sim.player.x + 20, sim.player.y, 0);
  selectHotbarSlot(sim, 2); // wheat
  assert.equal(tryTameNearbyAnimal(sim), 'tame_step');
  assert.equal(cow.tameHearts, 1);
  assert.equal(tryTameNearbyAnimal(sim), 'tamed_pet');
  assert.equal(sim.pets.length, 2);
  const cowPet = sim.pets[1];
  assert.equal(cowPet.kind, 'cow');
  assert.equal(cowPet.mode, 'home');
  assert.equal(cowPet.bagSlots.length, 12);

  // Activating cowPet while cap=1 moves sheepPet to 'home'
  assert.equal(setPetMode(sim, cowPet.id, 'active'), true);
  assert.equal(sim.pets[0].mode, 'home');
  assert.equal(cowPet.mode, 'active');

  // Equip beast_charm -> maxActivePets becomes 2 -> both sheep and cow can follow simultaneously
  assert.equal(equipAccessoryFromSlot(sim, 'hotbar', 3), true);
  assert.equal(getMaxActivePets(sim.player.accessories, sim.player.equipment), 2);
  assert.equal(getHudSnapshot(sim).maxActivePets, 2);
  assert.equal(setPetMode(sim, sim.pets[0].id, 'active'), true);
  assert.equal(sim.pets.filter((p) => p.mode === 'active').length, 2);

  // Rename + put item in cow alforjas + verify save/load roundtrip
  assert.equal(renamePet(sim, cowPet.id, 'Manchitas'), true);
  cowPet.bagSlots[0] = { itemId: 'iron_ingot', count: 6 };

  const reloaded = createSimulation(serializeSurvivalData(sim));
  assert.equal(reloaded.pets.length, 2);
  const reloadedCow = reloaded.pets.find((p) => p.name === 'Manchitas');
  assert.ok(reloadedCow);
  assert.equal(reloadedCow!.mode, 'active');
  assert.deepEqual(reloadedCow!.bagSlots[0], { itemId: 'iron_ingot', count: 6 });
});

test('Mascotas pack alforjas, sheep shearing, release drop safety, and zone transfers (surface <-> mine)', () => {
  const sim = createSimulation(null, 828282);
  sim.animals.forEach((a) => {
    a.active = false;
  });
  sim.player.x = 0;
  sim.player.y = 12;
  sim.player.hotbar = [
    { itemId: 'pet_treat', count: 3 },
    { itemId: 'stone', count: 10 },
    null,
    null,
    null,
  ];

  // Tame sheep & put it in stay mode, then tame cow (active) with beast_charm? Keep 1 cap test: sheep active first
  initAnimalEntity(sim.animals[0], 3101, 'sheep', sim.player.x + 14, sim.player.y, 0);
  selectHotbarSlot(sim, 0);
  assert.equal(tryTameNearbyAnimal(sim), 'tamed_pet');
  const sheepPet = sim.pets[0];

  // Press F near active pet opens PetModal ('open_pet') when not holding tame food
  selectHotbarSlot(sim, 2);
  assert.equal(performInteract(sim), 'open_pet');
  assert.equal(sim.openPetId, sheepPet.id);
  sim.openPetId = null;

  // Bag slot operations: quickMove hotbar -> pet, swap within pet, drop to world, trash, and quickMove back
  assert.equal(quickMovePetBagSlot(sim, sheepPet.id, 'hotbar', 1), true);
  assert.equal(sim.player.hotbar[1], null);
  assert.deepEqual(sheepPet.bagSlots[0], { itemId: 'stone', count: 10 });

  assert.equal(swapPetBagSlot(sim, sheepPet.id, 'pet', 0, 'pet', 3), true);
  assert.equal(sheepPet.bagSlots[0], null);
  assert.deepEqual(sheepPet.bagSlots[3], { itemId: 'stone', count: 10 });

  sheepPet.bagSlots[1] = { itemId: 'coal', count: 5 };
  assert.equal(trashPetBagSlot(sim, sheepPet.id, 'pet', 1), true);
  assert.equal(sheepPet.bagSlots[1], null);

  sheepPet.bagSlots[2] = { itemId: 'copper_ore', count: 3 };
  assert.equal(dropPetBagSlotToWorld(sim, sheepPet.id, 'pet', 2), true);
  assert.equal(sheepPet.bagSlots[2], null);
  assert.equal(sim.drops.some((d) => d.active && d.itemId === 'copper_ore' && d.count === 3), true);

  assert.equal(quickMovePetBagSlot(sim, sheepPet.id, 'pet', 3), true);
  assert.equal(sheepPet.bagSlots[3], null);
  assert.equal(countItemInInventory(sim.player.hotbar, sim.player.backpack, 'stone'), 10);

  // Shear sheep pet + daily wool regrowth
  assert.equal(shearSheepPet(sim, sheepPet.id), true);
  assert.equal(sheepPet.sheared, true);
  assert.equal(shearSheepPet(sim, sheepPet.id), false);
  assert.equal(countItemInInventory(sim.player.hotbar, sim.player.backpack, 'wool'), 2);
  sim.dayNumber += 1;
  advanceFarmCropsForNewDay(sim);
  assert.equal(sheepPet.sheared, false);

  // Equip beast_charm and tame a fox; put sheep on 'stay' on surface and bring fox active into mine
  sim.player.accessories[0] = { itemId: 'beast_charm', count: 1 };
  assert.equal(setPetMode(sim, sheepPet.id, 'stay'), true);
  initAnimalEntity(sim.animals[1], 3102, 'fox', sim.player.x + 14, sim.player.y, 0);
  selectHotbarSlot(sim, 0);
  assert.equal(tryTameNearbyAnimal(sim), 'tamed_pet');
  const foxPet = sim.pets[1];
  assert.equal(foxPet.mode, 'active');

  const mineSite = getWorldSitesInBounds(-120, -120, 120, 120, sim.worldSeed, sim.worldGenConfig).find(
    (s) => s.kind === 'mine' && s.active,
  )!;
  assert.ok(mineSite);
  assert.equal(enterMineSite(sim, mineSite), true);
  assert.equal(foxPet.zone, 'mine');
  assert.equal(sheepPet.zone, 'surface'); // staying on surface

  assert.equal(exitMineToSurface(sim), true);
  assert.equal(foxPet.zone, 'surface');

  // Releasing a pet with items in alforjas drops them safely to the world
  sheepPet.bagSlots[0] = { itemId: 'gold_ingot', count: 4 };
  assert.equal(releasePet(sim, sheepPet.id), true);
  assert.equal(sim.pets.some((p) => p.id === sheepPet.id), false);
  assert.equal(sim.drops.some((d) => d.active && d.itemId === 'gold_ingot' && d.count === 4), true);
});

test('Mascotas combat (stun/poison/KO recovery), utility (owl light, raccoon auto-pickup), and support buffs (chicken egg, gazelle speed, frog regen)', () => {
  const sim = createSimulation(null, 838383);
  sim.animals.forEach((a) => {
    a.active = false;
  });
  sim.monsters.forEach((m) => {
    m.active = false;
  });
  sim.player.x = 0;
  sim.player.y = 12;
  sim.player.accessories[0] = { itemId: 'beast_charm', count: 1 };
  sim.player.hotbar = [{ itemId: 'pet_treat', count: 10 }, { itemId: 'pet_treat', count: 10 }, null, null, null];
  selectHotbarSlot(sim, 0);

  // 1. Boar stuns nearby slime & Badger applies poison (boar tameSteps = 3 -> 2 pet_treat)
  initAnimalEntity(sim.animals[0], 3201, 'boar', sim.player.x + 12, sim.player.y, 0);
  assert.equal(tryTameNearbyAnimal(sim), 'tame_step');
  assert.equal(tryTameNearbyAnimal(sim), 'tamed_pet');
  initAnimalEntity(sim.animals[1], 3202, 'badger', sim.player.x + 14, sim.player.y, 0);
  assert.equal(tryTameNearbyAnimal(sim), 'tamed_pet');
  const boarPet = sim.pets[0];
  const badgerPet = sim.pets[1];

  const slime = sim.monsters[0];
  slime.active = true;
  slime.kind = 'slime';
  slime.state = 'chase';
  slime.x = boarPet.x + 8;
  slime.y = boarPet.y;
  slime.hp = 60;
  slime.maxHp = 60;
  slime.stunTimer = 0;
  slime.poisonTimer = 0;

  sim.player.invulnTimer = 5;
  for (let i = 0; i < 30; i++) {
    stepSimulation(sim, 0.05, emptyInput());
  }
  assert.ok(slime.hp < 60, 'Combat pets should damage nearby monster');
  assert.ok(slime.stunTimer > 0, 'Boar attack should stun monster');
  assert.ok(slime.poisonTimer > 0, 'Badger attack should poison monster');
  slime.active = false;
  sim.hitStopTimer = 0;

  // KO safety: feeding a knocked-out pet revives it without permadeath
  boarPet.hp = 0;
  boarPet.knockedOutTimer = 15;
  assert.equal(feedPetFromInventory(sim, boarPet.id), true);
  assert.equal(boarPet.knockedOutTimer, 0);
  assert.ok(boarPet.hp > 0);

  // Automatic KO recovery timer revives pet after countdown
  boarPet.hp = 0;
  boarPet.knockedOutTimer = 0.03;
  stepSimulation(sim, 0.05, emptyInput());
  assert.equal(boarPet.knockedOutTimer, 0);
  assert.ok(boarPet.hp > 0);

  // 2. Owl lightRadius bonus & Raccoon drop pickup + Chicken egg laying + Support buffs
  boarPet.mode = 'home';
  badgerPet.mode = 'home';
  initAnimalEntity(sim.animals[2], 3203, 'owl', sim.player.x + 10, sim.player.y, 0);
  assert.equal(tryTameNearbyAnimal(sim), 'tamed_pet');
  initAnimalEntity(sim.animals[3], 3204, 'raccoon', sim.player.x + 12, sim.player.y, 0);
  assert.equal(tryTameNearbyAnimal(sim), 'tamed_pet');
  const owlPet = sim.pets[2];
  const raccoonPet = sim.pets[3];
  assert.equal(PET_SPECS.owl.lightRadius, 54);
  assert.ok(computeActivePetBonuses(sim.pets, sim.activeZone).lightRadius >= 54);

  // Raccoon fetches world drop placed 70px away into its bag (or player carry)
  sim.drops.forEach((d) => {
    d.active = false;
  });
  const drop = sim.drops[0];
  drop.active = true;
  drop.itemId = 'emerald';
  drop.count = 1;
  drop.x = raccoonPet.x + 10;
  drop.y = raccoonPet.y;
  drop.pickupDelay = 0;
  // Fill player hotbar so raccoon puts it inside its 4-slot bag
  sim.player.hotbar = [
    { itemId: 'wood', count: 1 },
    { itemId: 'wood', count: 1 },
    { itemId: 'wood', count: 1 },
    { itemId: 'wood', count: 1 },
    { itemId: 'wood', count: 1 },
  ];
  for (let i = 0; i < 20; i++) {
    stepSimulation(sim, 0.05, emptyInput());
  }
  assert.equal(
    raccoonPet.bagSlots.some((s) => s?.itemId === 'emerald') ||
      countItemInInventory(sim.player.hotbar, sim.player.backpack, 'emerald') > 0,
    true,
  );

  // Support bonuses computation: gazelle speed, rabbit magnet, frog regen, chicken egg timer
  owlPet.mode = 'home';
  raccoonPet.mode = 'home';
  sim.player.hotbar[0] = { itemId: 'pet_treat', count: 4 };
  selectHotbarSlot(sim, 0);
  initAnimalEntity(sim.animals[4], 3205, 'gazelle', sim.player.x + 10, sim.player.y, 0);
  assert.equal(tryTameNearbyAnimal(sim), 'tamed_pet');
  initAnimalEntity(sim.animals[5], 3206, 'frog', sim.player.x + 10, sim.player.y, 0);
  assert.equal(tryTameNearbyAnimal(sim), 'tamed_pet');
  const gazellePet = sim.pets[4];
  const frogPet = sim.pets[5];

  const supBonus = computeActivePetBonuses(sim.pets, sim.activeZone);
  assert.ok(supBonus.moveSpeedMult >= 1.09);
  assert.ok(supBonus.passiveRegen >= 0.7);
  assert.ok(getSpeedMultiplier(sim) > 1.05);

  sim.monsters.forEach((m) => {
    m.active = false;
  });
  sim.gameOver = false;
  sim.hitStopTimer = 0;
  sim.player.hunger = 50;
  sim.player.hp = 60;
  stepSimulation(sim, 0.05, emptyInput());
  assert.ok(sim.player.hp > 60, `Active frog pet should regenerate player HP (got ${sim.player.hp})`);

  gazellePet.mode = 'home';
  frogPet.mode = 'home';
  initAnimalEntity(sim.animals[6], 3207, 'chicken', sim.player.x + 10, sim.player.y, 0);
  assert.equal(tryTameNearbyAnimal(sim), 'tamed_pet');
  const chickenPet = sim.pets[6];
  chickenPet.eggTimer = 0.02;
  sim.dayProgress = 0.4;
  stepSimulation(sim, 0.05, emptyInput());
  assert.equal(
    chickenPet.bagSlots.some((s) => s?.itemId === 'egg'),
    true,
    'Active daytime chicken pet should lay egg into its bag',
  );
});

test('Smart Selection prioritizes Guide, Mine, Doors, and Stations over active Pet and supports direct canvas tap & fence_gate auto-snap', () => {
  const sim = createSimulation(null, 424242);
  sim.animals.forEach((a) => {
    a.active = false;
  });
  sim.monsters.forEach((m) => {
    m.active = false;
  });
  sim.drops.forEach((d) => {
    d.active = false;
  });

  // Tame an active pet standing only 12px beside the player
  sim.player.x = 0;
  sim.player.y = 12;
  sim.player.hotbar = [
    { itemId: 'pet_treat', count: 2 },
    { itemId: 'wood_fence', count: 10 },
    { itemId: 'fence_gate', count: 4 },
    { itemId: 'wood_pick', count: 1 },
    null,
  ];
  selectHotbarSlot(sim, 0);
  initAnimalEntity(sim.animals[0], 9101, 'fox', sim.player.x + 12, sim.player.y, 0);
  assert.equal(tryTameNearbyAnimal(sim), 'tamed_pet');
  const activePet = sim.pets[0];
  assert.equal(activePet.mode, 'active');

  // Keep empty slot selected so tame food isn't active
  selectHotbarSlot(sim, 4);

  // 1. No nearby world targets -> HUD preview and performInteract resolve to the active pet
  activePet.x = sim.player.x + 12;
  activePet.y = sim.player.y;
  const petOnlyPreview = getInteractTargetPreview(sim);
  assert.ok(petOnlyPreview);
  assert.equal(petOnlyPreview.kind, 'pet');
  assert.equal(petOnlyPreview.label, activePet.name);
  assert.equal(getHudSnapshot(sim).interactTarget?.kind, 'pet');

  // 2. Guide NPC nearby -> Guide strictly beats the closer active pet on F / btn-interact
  const guide = sim.npcs[0];
  assert.ok(guide, 'Expected world Guide NPC');
  guide.petrified = false;
  guide.x = sim.player.x + 28;
  guide.y = sim.player.y;
  const guidePreview = getInteractTargetPreview(sim);
  assert.ok(guidePreview);
  assert.equal(guidePreview.kind, 'guide_npc');
  assert.equal(guidePreview.label, guide.name);
  assert.equal(performInteract(sim), 'open_guide');
  assert.equal(sim.openGuideNpcId, guide.id);
  sim.openGuideNpcId = null;

  // 3. Even while standing next to Guide/Mine, direct touch on the Pet opens PetModal!
  assert.equal(interactAtPoint(sim, activePet.x, activePet.y - 2, true), 'open_pet');
  assert.equal(sim.openPetId, activePet.id);
  sim.openPetId = null;

  // 4. Touching directly on the Guide NPC works even while holding a fence_gate or wood_pick!
  selectHotbarSlot(sim, 2); // fence_gate
  assert.equal(canTapInteractPoint(sim, guide.x + 10, guide.y - 4, true, 'fence_gate'), true);
  assert.equal(interactAtPoint(sim, guide.x + 10, guide.y - 4, true), 'open_guide');
  sim.openGuideNpcId = null;
  selectHotbarSlot(sim, 3); // wood_pick
  assert.equal(canTapInteractPoint(sim, guide.x, guide.y, true, 'wood_pick'), true);
  assert.equal(interactAtPoint(sim, guide.x, guide.y, true), 'open_guide');
  sim.openGuideNpcId = null;

  // Move Guide away for mine & door tests
  guide.x = 600;
  guide.y = 600;

  // 5. Fence gate placement: touchSmart snaps an off-target tap onto a 1-tile fence doorway gap and auto-rotates
  selectHotbarSlot(sim, 1); // wood_fence
  stepSimulation(sim, 0.016, emptyInput({ actionJustPressed: true, placeTile: { tx: 2, ty: 0 } }));
  stepSimulation(sim, 0.016, emptyInput({ actionJustPressed: true, placeTile: { tx: 2, ty: 2 } }));
  selectHotbarSlot(sim, 2); // fence_gate
  const gateSnap = getPlacementTarget(sim, { tx: 2, ty: 0 }, undefined, true);
  assert.equal(gateSnap.valid, true);
  assert.equal(gateSnap.smartSnapped, true);
  assert.equal(gateSnap.tx, 2);
  assert.equal(gateSnap.ty, 1);
  const gatePreview = getActionTargetPreview(sim, { tx: 2, ty: 0 }, true);
  assert.ok(gatePreview);
  assert.equal(gatePreview.tx, 2);
  assert.equal(gatePreview.ty, 1);
  assert.equal(gatePreview.rotation, 1);
  stepSimulation(sim, 0.016, emptyInput({ actionJustPressed: true, placeTile: { tx: 2, ty: 1 } }));
  const placedGate = getStructureAtSimTile(sim, 2, 1);
  assert.ok(placedGate && placedGate.kind === 'fence_gate');

  // 6. Active pet at 12px does NOT block opening/closing fence_gate via F or via direct touch (even holding fence_gate!)
  sim.player.x = 1 * TILE_SIZE + 8;
  sim.player.y = 1 * TILE_SIZE + 8;
  activePet.x = sim.player.x + 10;
  activePet.y = sim.player.y;
  const doorInteractPreview = getInteractTargetPreview(sim);
  assert.ok(doorInteractPreview);
  assert.equal(doorInteractPreview.kind, 'fence_gate');
  assert.equal(doorInteractPreview.label, 'Abrir puerta');
  assert.equal(performInteract(sim), 'toggled_gate');
  assert.equal(placedGate.isOpen, true);
  assert.equal(getInteractTargetPreview(sim)?.label, 'Cerrar puerta');
  // Tapping directly on the gate while holding fence_gate toggles it instead of placing!
  assert.equal(
    canTapInteractPoint(sim, placedGate.x + 8, placedGate.y, true, 'fence_gate'),
    true,
  );
  assert.equal(interactAtPoint(sim, placedGate.x + 8, placedGate.y, true), 'toggled_gate');
  assert.equal(placedGate.isOpen, false);

  // 7. Mine entrance & Mine ladders beat closer active pet on F / btn-interact and on direct tap
  const mineSite = getWorldSitesInBounds(-120, -120, 120, 120, sim.worldSeed, sim.worldGenConfig).find(
    (s) => s.kind === 'mine' && s.active,
  );
  assert.ok(mineSite, 'Expected mine site near camp');
  const mineMx = mineSite.centerTx * TILE_SIZE + TILE_SIZE / 2;
  const mineMy = mineSite.centerTy * TILE_SIZE + TILE_SIZE / 2;
  sim.player.x = mineMx;
  sim.player.y = mineMy + 24;
  activePet.x = sim.player.x + 8;
  activePet.y = sim.player.y;
  const minePreview = getInteractTargetPreview(sim);
  assert.ok(minePreview);
  assert.equal(minePreview.kind, 'mine_enter');
  assert.equal(minePreview.label, 'Entrar mina');
  assert.equal(performInteract(sim), 'entered_mine');
  assert.equal(sim.activeZone, 'mine');

  // Inside mine: pet follows into mine; standing near ladder still prioritizes ladder over closer active pet
  const petInMine = sim.pets[0];
  petInMine.x = sim.player.x + 10;
  petInMine.y = sim.player.y;
  const ladderPreview = getInteractTargetPreview(sim);
  assert.ok(ladderPreview);
  assert.equal(ladderPreview.kind, 'mine_ladder');
  assert.equal(ladderPreview.label, 'Salir mina');
  assert.equal(performInteract(sim), 'exited_mine');
  assert.equal(sim.activeZone, 'surface');
});

test('traveler_backpack equips, safely unequips with carried items, refuses overflow, and persists', () => {
  const sim = createSimulation(undefined, DEFAULT_WORLD_SEED);
  sim.player.hotbar = [
    { itemId: 'leather', count: 5 },
    { itemId: 'fiber', count: 6 },
    { itemId: 'cloth', count: 3 },
    { itemId: 'copper_ingot', count: 2 },
    null,
  ];

  assert.equal(tryCraftById(sim, 'traveler_backpack'), true);
  assert.equal(sim.player.backpack.length, 15);
  assert.equal(getHudSnapshot(sim).backpackUnlocked, true);

  // Put items inside the backpack and verify unequip transfers them safely alongside the backpack item
  sim.player.backpack[0] = { itemId: 'wood', count: 5 };
  sim.player.backpack[1] = { itemId: 'stone', count: 4 };
  assert.equal(unequipBackpack(sim), true);
  assert.equal(sim.player.backpack.length, 0);
  assert.equal(getHudSnapshot(sim).backpackUnlocked, false);
  assert.equal(countItemInInventory(sim.player.hotbar, sim.player.backpack, 'wood'), 5);
  assert.equal(countItemInInventory(sim.player.hotbar, sim.player.backpack, 'stone'), 4);
  const bpSlotIndex = sim.player.hotbar.findIndex((s) => s?.itemId === 'traveler_backpack');
  assert.notEqual(bpSlotIndex, -1);

  // Save & reload while unequipped keeps traveler_backpack in hotbar and backpack locked
  const reloadedUnequipped = createSimulation(serializeSurvivalData(sim), DEFAULT_WORLD_SEED);
  assert.equal(getHudSnapshot(reloadedUnequipped).backpackUnlocked, false);
  assert.equal(
    countItemInInventory(reloadedUnequipped.player.hotbar, reloadedUnequipped.player.backpack, 'traveler_backpack'),
    1,
  );

  // Re-equipping from hotbar unlocks all 15 slots and consumes the item
  assert.equal(equipBackpackFromSlot(reloadedUnequipped, 'hotbar', bpSlotIndex), true);
  assert.equal(reloadedUnequipped.player.backpack.length, 15);
  assert.equal(getHudSnapshot(reloadedUnequipped).backpackUnlocked, true);
  assert.equal(
    countItemInInventory(reloadedUnequipped.player.hotbar, reloadedUnequipped.player.backpack, 'traveler_backpack'),
    0,
  );

  // Refuse to unequip if hotbar (and no nearby wheelbarrow) has no room for carried items + traveler_backpack
  reloadedUnequipped.wheelbarrows = [];
  reloadedUnequipped.player.hotbar = [
    { itemId: 'wood', count: 1 },
    { itemId: 'stone', count: 1 },
    { itemId: 'coal', count: 1 },
    { itemId: 'iron_ore', count: 1 },
    { itemId: 'torch', count: 1 },
  ];
  reloadedUnequipped.player.backpack[0] = { itemId: 'bread', count: 3 };
  assert.equal(unequipBackpack(reloadedUnequipped), false);
  assert.equal(reloadedUnequipped.player.backpack.length, 15);
  assert.equal(reloadedUnequipped.player.backpack[0]?.itemId, 'bread');
  assert.equal(reloadedUnequipped.player.backpack[0]?.count, 3);
});

test('stackable items accumulate up to 999 per slot while gear/tools stay at maxStack 1', () => {
  assert.equal(MAX_ITEM_STACK, 999);
  for (const def of Object.values(ITEM_DEFINITIONS)) {
    assert.ok(
      def.maxStack === 1 || def.maxStack === 999,
      `Expected ${def.id} maxStack to be 1 or 999, got ${def.maxStack}`,
    );
  }
  const hotbar = [null, null, null, null, null];
  const backpack = createEmptyBackpack(5);
  const added = addItemToInventory(hotbar, backpack, 'wood', 1005);
  assert.equal(added, 1005);
  assert.deepEqual(hotbar[0], { itemId: 'wood', count: 999 });
  assert.deepEqual(hotbar[1], { itemId: 'wood', count: 6 });

  const torchAdded = addItemToInventory(hotbar, backpack, 'torch', 250);
  assert.equal(torchAdded, 250);
  assert.deepEqual(hotbar[2], { itemId: 'torch', count: 250 });

  const potionAdded = addItemToInventory(hotbar, backpack, 'healing_potion', 120);
  assert.equal(potionAdded, 120);
  assert.deepEqual(hotbar[3], { itemId: 'healing_potion', count: 120 });

  assert.equal(ITEM_DEFINITIONS.wood_axe.maxStack, 1);
  assert.equal(ITEM_DEFINITIONS.iron_plate.maxStack, 1);
});

test('starter and legacy saves include a ready-to-summon monolith_pedestal in inventory without duplicating on reload', () => {
  const fresh = createSimulation(null, 424242);
  assert.equal(countItemInInventory(fresh.player.hotbar, fresh.player.backpack, 'monolith_pedestal'), 1);

  // Place pedestal from hotbar slot 4 near player -> immediately slotted and summons boss on interact
  fresh.player.x = 0;
  fresh.player.y = 12;
  selectHotbarSlot(fresh, 4);
  const placeTx = 2;
  const placeTy = 0;
  stepSimulation(fresh, 0.016, emptyInput({ actionJustPressed: true, placeTile: { tx: placeTx, ty: placeTy } }));
  const placed = getStructureAtSimTile(fresh, placeTx, placeTy);
  assert.ok(placed && placed.kind === 'monolith_pedestal');
  assert.equal(placed.slotted, true);
  assert.equal(countItemInInventory(fresh.player.hotbar, fresh.player.backpack, 'monolith_pedestal'), 0);

  fresh.player.x = placed.x;
  fresh.player.y = placed.y + 20;
  assert.equal(interactAtTile(fresh, placed.tx, placed.ty), 'boss_summon_started');

  // Reloading a post-grant save does NOT re-add another pedestal
  const savedAfterPlace = serializeSurvivalData(fresh);
  const reloadedFresh = createSimulation(savedAfterPlace);
  assert.equal(countItemInInventory(reloadedFresh.player.hotbar, reloadedFresh.player.backpack, 'monolith_pedestal'), 0);

  // Loading an older save without starterPedestalGranted grants 1 pedestal once
  const legacyParsed = JSON.parse(savedAfterPlace);
  delete legacyParsed.starterPedestalGranted;
  const migrated = createSimulation(JSON.stringify(legacyParsed));
  assert.equal(countItemInInventory(migrated.player.hotbar, migrated.player.backpack, 'monolith_pedestal'), 1);
  const reloadedMigrated = createSimulation(serializeSurvivalData(migrated));
  assert.equal(
    countItemInInventory(reloadedMigrated.player.hotbar, reloadedMigrated.player.backpack, 'monolith_pedestal'),
    1,
  );
});

test('Batch 1 wood bundles: 12 tree wood species, universal crafting/fuel, reusable containment structures, NPC housing, and persistence', () => {
  assert.equal(WOOD_SPECIES_SPECS.length, 12);
  assert.equal(WOOD_LOG_ITEM_IDS.length, 13);

  // 1. Chopping each of the 12 tree species drops its matching <species>_wood and burns in furnace
  for (const spec of WOOD_SPECIES_SPECS) {
    assert.equal(getWoodItemForTreeSpecies(spec.species), spec.woodItemId);
    assert.equal(isWoodLogItemId(spec.woodItemId), true);
    assert.equal(getFurnaceFuelDuration(spec.woodItemId), 3.5);

    const metaWall = getMaterialStructureMeta(`${spec.prefix}_wall`);
    const metaGate = getMaterialStructureMeta(`${spec.prefix}_gate`);
    const metaFloor = getMaterialFloorMeta(`${spec.prefix}_floor`);
    assert.ok(metaWall && isWallStructureKind(metaWall.kind));
    assert.ok(metaGate && isGateStructureKind(metaGate.kind));
    assert.ok(metaFloor && isFloorKind(metaFloor.kind));
    assert.equal(floorKindToItemId(metaFloor.kind), metaFloor.itemId);
    assert.ok((getMaterialStructureMaxHp(metaWall.kind) ?? 0) >= 42);

    const treeSim = createSimulation(null, 50505);
    treeSim.player.hotbar[4] = null;
    treeSim.player.x = 56;
    treeSim.player.y = 8;
    treeSim.player.facingAngle = 0;
    const tx = Math.floor((treeSim.player.x + 14) / TILE_SIZE);
    const ty = Math.floor(treeSim.player.y / TILE_SIZE);
    treeSim.treesByTile.set(tileKey(tx, ty), {
      id: `tree:${tx},${ty}`,
      tx,
      ty,
      x: treeSim.player.x + 14,
      y: treeSim.player.y,
      species: spec.species,
      hp: 8,
      maxHp: 36,
      chopped: false,
      regrowTimer: 0,
      shakeTimer: 0,
      hitFlash: 0,
    });
    selectHotbarSlot(treeSim, 0);
    stepSimulation(treeSim, 0.016, emptyInput({ actionJustPressed: true }));
    for (let i = 0; i < 40; i++) {
      stepSimulation(treeSim, 0.016, emptyInput({ moveX: 0.4 }));
    }
    assert.ok(
      countItemInInventory(treeSim.player.hotbar, treeSim.player.backpack, spec.woodItemId) >= 3,
      `Expected ${spec.woodItemId} dropped and collected from ${spec.species} tree`,
    );
  }

  // 2. Mixed wood species combine cleanly for generic 'wood' recipes and unlock derived species recipes
  const sim = createSimulation(null, 717171);
  sim.player.hotbar = [
    { itemId: 'birch_wood', count: 4 },
    { itemId: 'willow_wood', count: 10 },
    { itemId: 'redwood_wood', count: 30 },
    { itemId: 'palm_wood', count: 30 },
    null,
  ];
  sim.player.backpack = [{ itemId: 'fiber', count: 4 }, null, null, null, null, null, null, null];
  discoverItem(sim, 'birch_wood');
  discoverItem(sim, 'redwood_wood');
  discoverItem(sim, 'palm_wood');

  assert.equal(countRecipeIngredientInInventory(sim.player.hotbar, sim.player.backpack, 'wood'), 74);
  const birchWallRecipe = CRAFTING_RECIPES.find((r) => r.id === 'birch_wall');
  const workbenchRecipe = CRAFTING_RECIPES.find((r) => r.id === 'workbench');
  assert.ok(birchWallRecipe && workbenchRecipe);
  assert.equal(isRecipeUnlocked(birchWallRecipe, sim.discoveredItems), true);
  assert.equal(isRecipeUnlocked(workbenchRecipe, sim.discoveredItems), true);
  assert.ok(
    lookupItemUsesAndRecipes('birch_wood').usedInRecipes.some((r) => r.outputId === 'workbench'),
    'Guide lookup for birch_wood should include generic wood recipes',
  );

  // Crafting workbench consumes across mixed wood logs (6 total)
  assert.equal(tryCraftById(sim, 'workbench'), true);
  assert.equal(countItemInInventory(sim.player.hotbar, sim.player.backpack, 'workbench'), 1);
  assert.equal(countRecipeIngredientInInventory(sim.player.hotbar, sim.player.backpack, 'wood'), 68);

  // Craft species-specific derived structures & containment pieces
  assert.equal(tryCraftById(sim, 'redwood_wall'), true);
  assert.equal(tryCraftById(sim, 'redwood_floor'), true);
  assert.equal(tryCraftById(sim, 'redwood_gate'), true);
  assert.equal(tryCraftById(sim, 'redwood_pillar'), true);
  assert.equal(tryCraftById(sim, 'palm_chest'), true);
  assert.equal(tryCraftById(sim, 'palm_chair'), true);
  assert.equal(tryCraftById(sim, 'palm_bench'), true);
  assert.equal(tryCraftById(sim, 'palm_signpost'), true);

  // 3. Footprint, rotation, container, gate toggle & auto-snap, bench rotate, signpost interact
  assert.equal(isContainerStructureKind('palm_chest'), true);
  assert.equal(isStructureRotatable('palm_chest'), true);
  assert.equal(isStructureRotatable('palm_chair'), true);
  assert.equal(isStructureRotatable('palm_bench'), true);
  assert.equal(isStructureRotatable('redwood_gate'), true);
  assert.deepEqual(getStructureFootprint('palm_chest', 0), { w: 2, h: 1 });
  assert.deepEqual(getStructureFootprint('palm_chest', 1), { w: 1, h: 2 });

  // Place redwood_wall flanking tiles + redwood_gate between them -> auto-snaps horizontal & toggles open/close
  sim.structuresByTile.clear();
  sim.floorsByTile.clear();
  sim.treesByTile.clear();
  sim.stonesByTile.clear();
  sim.farmPlotsByTile.clear();
  sim.player.x = 12 * TILE_SIZE + 4;
  sim.player.y = 14 * TILE_SIZE + 4;
  sim.player.hotbar = [
    { itemId: 'redwood_wall', count: 4 },
    { itemId: 'redwood_gate', count: 2 },
    { itemId: 'palm_chest', count: 1 },
    { itemId: 'palm_bench', count: 1 },
    { itemId: 'palm_signpost', count: 1 },
  ];

  // Auto-snap vertical gate when walls are above and below
  selectHotbarSlot(sim, 0);
  stepSimulation(sim, 0.016, emptyInput({ actionJustPressed: true, placeTile: { tx: 14, ty: 12 } }));
  stepSimulation(sim, 0.016, emptyInput({ actionJustPressed: true, placeTile: { tx: 14, ty: 14 } }));
  selectHotbarSlot(sim, 1);
  stepSimulation(sim, 0.016, emptyInput({ actionJustPressed: true, placeTile: { tx: 14, ty: 13 } }));
  const gate = getStructureAtSimTile(sim, 14, 13);
  assert.ok(gate && gate.kind === 'redwood_gate');
  assert.equal(gate.rotation, 1);
  assert.equal(gate.blocksMovement, true);
  assert.equal(interactAtTile(sim, 14, 13), 'toggled_gate');
  assert.equal(gate.isOpen, true);
  assert.equal(gate.blocksMovement, false);

  // Chest interaction & inventory persistence
  selectHotbarSlot(sim, 2);
  stepSimulation(sim, 0.016, emptyInput({ actionJustPressed: true, placeTile: { tx: 11, ty: 13 } }));
  const pChest = getStructureAtSimTile(sim, 11, 13);
  assert.ok(pChest && pChest.kind === 'palm_chest');
  pChest.chestSlots![0] = { itemId: 'oak_wood', count: 12 };
  assert.equal(interactAtTile(sim, 11, 13), 'open_chest');

  // Bench rotate & signpost read
  selectHotbarSlot(sim, 3);
  stepSimulation(sim, 0.016, emptyInput({ actionJustPressed: true, placeTile: { tx: 10, ty: 15 } }));
  assert.equal(interactAtTile(sim, 10, 15), 'rotated');
  selectHotbarSlot(sim, 4);
  stepSimulation(sim, 0.016, emptyInput({ actionJustPressed: true, placeTile: { tx: 12, ty: 15 } }));
  assert.equal(interactAtTile(sim, 12, 15), 'read_sign');

  // 4. NPC house validation works using redwood_wall + redwood_gate + redwood_floor
  const houseSim = createSimulation(null, 818181);
  houseSim.structuresByTile.clear();
  houseSim.floorsByTile.clear();
  for (let tx = 20; tx <= 24; tx++) {
    for (let ty = 20; ty <= 24; ty++) {
      const isEdge = tx === 20 || tx === 24 || ty === 20 || ty === 24;
      if (isEdge) {
        const isDoor = tx === 22 && ty === 24;
        houseSim.structuresByTile.set(tileKey(tx, ty), {
          id: `h:${tx},${ty}`,
          tx,
          ty,
          x: tx * TILE_SIZE + 4,
          y: ty * TILE_SIZE + 4,
          kind: isDoor ? 'redwood_gate' : 'redwood_wall',
          hp: 46,
          maxHp: 46,
          blocksMovement: true,
          hitFlash: 0,
          widthTiles: 1,
          heightTiles: 1,
          rotation: 0,
          lightRadius: 0,
          isOpen: false,
        });
      } else {
        houseSim.floorsByTile.set(tileKey(tx, ty), {
          tx,
          ty,
          kind: 'redwood_floor',
          hitFlash: 0,
        });
      }
    }
  }
  const evalHouse = evaluateHouseAtPosition(
    {
      structuresByTile: houseSim.structuresByTile,
      floorsByTile: houseSim.floorsByTile,
      worldSeed: houseSim.worldSeed,
      worldGenConfig: houseSim.worldGenConfig,
    },
    22 * TILE_SIZE + 4,
    22 * TILE_SIZE + 4,
  );
  assert.equal(evalHouse.valid, true);
  assert.equal(evalHouse.doorCount, 1);

  // 5. Save/load preserves species-derived wood structures & chest items
  const saved = serializeSurvivalData(sim);
  const reloaded = createSimulation(saved);
  assert.equal(reloaded.structuresByTile.get(tileKey(14, 13))?.kind, 'redwood_gate');
  assert.equal(reloaded.structuresByTile.get(tileKey(14, 13))?.isOpen, true);
  assert.deepEqual(reloaded.structuresByTile.get(tileKey(11, 13))?.chestSlots?.[0], {
    itemId: 'oak_wood',
    count: 12,
  });

  // 6. All 12 wood species generate all 24 wood-derived items (log + buildings + furniture/stations + tools/weapons/arrows) and valid 14x14 sprites
  assert.equal(WOOD_ARROW_ITEM_IDS.length, 12);
  const WOOD_DERIVED_SUFFIXES = [
    'wood',
    'wall',
    'floor',
    'fence',
    'gate',
    'pillar',
    'chest',
    'barrel',
    'wardrobe',
    'bookshelf',
    'planter',
    'bed',
    'workbench',
    'table',
    'chair',
    'bench',
    'signpost',
    'axe',
    'pick',
    'sword',
    'hammer',
    'shovel',
    'bow',
    'arrow',
  ] as const;

  for (const spec of WOOD_SPECIES_SPECS) {
    for (const suffix of WOOD_DERIVED_SUFFIXES) {
      const id = `${spec.prefix}_${suffix}` as ItemId;
      const def = ITEM_DEFINITIONS[id];
      assert.ok(def, `Missing ITEM_DEFINITIONS entry for ${id}`);
      const sprite = getDropSpritePattern(id);
      assert.ok(sprite, `Missing DROP_SPRITES entry for ${id}`);
      assert.equal(sprite.rows.length, DROP_SPRITE_SIZE, `Invalid sprite height for ${id}`);
      for (const row of sprite.rows) {
        assert.equal(row.length, DROP_SPRITE_SIZE, `Invalid sprite width for ${id}`);
        for (const ch of row) {
          if (ch !== '.') {
            assert.ok(sprite.palette[ch], `Missing palette color "${ch}" for ${id}`);
          }
        }
      }
    }
  }

  for (const rawId of Object.keys(ITEM_DEFINITIONS)) {
    const id = rawId as ItemId;
    const sprite = getDropSpritePattern(id);
    assert.ok(sprite, `Missing DROP_SPRITES entry for ITEM_DEFINITIONS key ${id}`);
    assert.equal(sprite.rows.length, DROP_SPRITE_SIZE, `Invalid sprite row count for ${id}`);
  }

  // 7. Species workbench, bed (night sleep + 1x2/2x1 rotation), barrel container, wardrobe/bookshelf/planter rotation, tools & bow/arrow combat
  const extSim = createSimulation(null, 919191);
  extSim.structuresByTile.clear();
  extSim.floorsByTile.clear();
  extSim.treesByTile.clear();
  extSim.stonesByTile.clear();
  extSim.farmPlotsByTile.clear();
  extSim.player.x = 12 * TILE_SIZE + 4;
  extSim.player.y = 14 * TILE_SIZE + 4;
  extSim.player.hotbar = [
    { itemId: 'frost_pine_wood', count: 80 },
    { itemId: 'fiber', count: 40 },
    { itemId: 'copper_ingot', count: 5 },
    { itemId: 'cloth', count: 5 },
    null,
  ];
  extSim.player.backpack = [
    { itemId: 'leather', count: 5 },
    { itemId: 'berry', count: 4 },
    { itemId: 'stone', count: 4 },
    null,
    null,
    null,
    null,
    null,
    null,
    null,
    null,
    null,
  ];
  discoverItem(extSim, 'frost_pine_wood');
  discoverItem(extSim, 'copper_ingot');
  discoverItem(extSim, 'cloth');
  discoverItem(extSim, 'leather');
  discoverItem(extSim, 'berry');

  // Craft frost_pine_workbench by hand and place it -> satisfies workbench station + opens workbench modal
  assert.equal(tryCraftById(extSim, 'frost_pine_workbench'), true);
  const wbSlotIdx = extSim.player.hotbar.findIndex((s) => s?.itemId === 'frost_pine_workbench');
  assert.ok(wbSlotIdx >= 0);
  selectHotbarSlot(extSim, wbSlotIdx);
  stepSimulation(extSim, 0.016, emptyInput({ actionJustPressed: true, placeTile: { tx: 10, ty: 14 } }));
  const frostWb = getStructureAtSimTile(extSim, 10, 14);
  assert.ok(frostWb && frostWb.kind === 'frost_pine_workbench');
  assert.equal(isWorkbenchStructureKind(frostWb.kind), true);
  assert.equal(isNearStation(extSim, 'workbench'), true);
  assert.equal(interactAtTile(extSim, 10, 14), 'open_workbench');
  assert.equal(getHudSnapshot(extSim).openStationKind, 'workbench');

  // Craft workbench-required derivatives using the placed frost_pine_workbench
  assert.equal(tryCraftById(extSim, 'frost_pine_barrel'), true);
  assert.equal(tryCraftById(extSim, 'frost_pine_wardrobe'), true);
  assert.equal(tryCraftById(extSim, 'frost_pine_bookshelf'), true);
  assert.equal(tryCraftById(extSim, 'frost_pine_planter'), true);
  assert.equal(tryCraftById(extSim, 'frost_pine_bow'), true);
  assert.equal(tryCraftById(extSim, 'frost_pine_arrow'), true);
  assert.equal(tryCraftById(extSim, 'frost_pine_axe'), true);
  assert.equal(countItemInInventory(extSim.player.hotbar, extSim.player.backpack, 'frost_pine_arrow'), 8);
  assert.equal(countTotalArrows(extSim.player.hotbar, extSim.player.backpack), 8);

  // Place loom near player to craft frost_pine_bed, verify rotation 1x2 -> 2x1 and night-only sleep
  extSim.structuresByTile.set(tileKey(12, 12), {
    id: 'test_loom',
    tx: 12,
    ty: 12,
    x: 13 * TILE_SIZE,
    y: 12.5 * TILE_SIZE,
    kind: 'loom',
    hp: 30,
    maxHp: 30,
    blocksMovement: true,
    hitFlash: 0,
    widthTiles: 2,
    heightTiles: 1,
    rotation: 0,
    lightRadius: 0,
  });
  assert.equal(tryCraftById(extSim, 'frost_pine_bed'), true);
  assert.equal(isBedStructureKind('frost_pine_bed'), true);
  assert.deepEqual(getStructureFootprint('frost_pine_bed', 0), { w: 1, h: 2 });
  assert.deepEqual(getStructureFootprint('frost_pine_bed', 1), { w: 2, h: 1 });
  assert.equal(isBarrelStructureKind('frost_pine_barrel'), true);
  assert.equal(isContainerStructureKind('frost_pine_barrel'), true);
  assert.equal(isStructureRotatable('frost_pine_wardrobe'), true);
  assert.equal(isStructureRotatable('frost_pine_bookshelf'), true);
  assert.equal(isStructureRotatable('frost_pine_planter'), true);

  extSim.player.backpack = [];
  extSim.player.hotbar = [
    { itemId: 'frost_pine_bed', count: 1 },
    { itemId: 'frost_pine_barrel', count: 1 },
    { itemId: 'frost_pine_bow', count: 1 },
    { itemId: 'frost_pine_arrow', count: 4 },
    { itemId: 'frost_pine_axe', count: 1 },
  ];
  selectHotbarSlot(extSim, 0);
  stepSimulation(extSim, 0.016, emptyInput({ actionJustPressed: true, placeTile: { tx: 14, ty: 14 } }));
  const frostBed = getStructureAtSimTile(extSim, 14, 14);
  assert.ok(frostBed && frostBed.kind === 'frost_pine_bed');
  extSim.dayProgress = 0.3;
  assert.equal(interactAtTile(extSim, 14, 14), 'sleep_blocked');
  extSim.dayProgress = 0.82;
  const dayBeforeSleep = extSim.dayNumber;
  assert.equal(interactAtTile(extSim, 14, 14), 'slept');
  assert.equal(extSim.dayNumber, dayBeforeSleep + 1);
  assert.ok(extSim.sleepTransitionTimer > 0);
  extSim.sleepTransitionTimer = 0;

  // Barrel container interaction
  selectHotbarSlot(extSim, 1);
  stepSimulation(extSim, 0.016, emptyInput({ actionJustPressed: true, placeTile: { tx: 11, ty: 15 } }));
  const frostBarrel = getStructureAtSimTile(extSim, 11, 15);
  assert.ok(frostBarrel && frostBarrel.kind === 'frost_pine_barrel');
  assert.equal(interactAtTile(extSim, 11, 15), 'open_chest');
  extSim.openChestKey = null;

  // Bow fires species arrow and consumes 1 arrow
  extSim.player.facingAngle = Math.PI / 2;
  selectHotbarSlot(extSim, 2);
  stepSimulation(extSim, 0.016, emptyInput({ actionJustPressed: true }));
  for (let i = 0; i < 20; i++) {
    stepSimulation(extSim, 0.016, emptyInput({ moveX: 0 }));
  }
  assert.equal(countItemInInventory(extSim.player.hotbar, extSim.player.backpack, 'frost_pine_arrow'), 3);
  assert.ok(extSim.playerProjectiles.some((proj) => proj.active && proj.kind === 'arrow'));

  // Species axe fells matching tree and collects wood
  extSim.treesByTile.set(tileKey(13, 14), {
    id: 'test_frost_tree',
    tx: 13,
    ty: 14,
    x: 13 * TILE_SIZE + 4,
    y: 14 * TILE_SIZE + 4,
    species: 'frost_pine',
    hp: 10,
    maxHp: 60,
    chopped: false,
    regrowTimer: 0,
    shakeTimer: 0,
    hitFlash: 0,
  });
  extSim.player.facingAngle = 0;
  selectHotbarSlot(extSim, 4);
  stepSimulation(extSim, 0.016, emptyInput({ actionJustPressed: true, placeTile: { tx: 13, ty: 14 } }));
  for (let i = 0; i < 40; i++) {
    stepSimulation(extSim, 0.016, emptyInput({ moveX: 0.4 }));
  }
  assert.ok(
    countItemInInventory(extSim.player.hotbar, extSim.player.backpack, 'frost_pine_wood') >= 3,
    'Expected frost_pine_axe to fell frost_pine tree and collect frost_pine_wood',
  );
});

test('stone rock varieties, masonry bundles, surface stone ground patches, non-mineral mine content, geodes, and curiosities work end-to-end', () => {
  // 1. All 10 stone rock specs + masonry pieces (including travertine, quartzite, bench, table, lantern)
  assert.equal(STONE_ROCK_SPECS.length, 10);
  for (const spec of STONE_ROCK_SPECS) {
    assert.ok(STONE_ROCK_BY_ID[spec.rockKind]);
    assert.ok(STONE_RAW_ITEM_IDS.includes(spec.rockKind));
    for (const suffix of ['bricks', 'wall', 'brick_wall', 'floor', 'pillar', 'statue', 'brazier', 'bench', 'table', 'lantern'] as const) {
      const id = `${spec.prefix}_${suffix}` as ItemId;
      assert.ok(ITEM_DEFINITIONS[id], `Missing stone bundle item ${id}`);
      const sprite = getDropSpritePattern(id);
      assert.equal(sprite.rows.length, DROP_SPRITE_SIZE);
    }
  }

  // 2. Surface ground patch variety: starter clearing stays 'meadow', outer biomes generate varied stone ground
  assert.equal(getSurfaceGroundPatchKind(0, 0, DEFAULT_WORLD_SEED), 'meadow');
  const seenPatches = new Set<string>();
  for (let ty = -90; ty <= 90; ty += 3) {
    for (let tx = -90; tx <= 90; tx += 3) {
      const patch = getSurfaceGroundPatchKind(tx, ty, DEFAULT_WORLD_SEED);
      if (patch !== 'meadow') seenPatches.add(patch);
    }
  }
  assert.ok(seenPatches.size >= 3, `Expected multiple surface stone ground patch types, got ${seenPatches.size}`);

  // 3. Surface boulders carry rockKind, generic 'stone' recipes accept specialized rocks, and higher-tier rocks enforce pickaxe tier
  const sim = createSimulation(null, 424242);
  sim.player.backpack = createEmptyBackpack(15);
  sim.player.hotbar = [
    { itemId: 'wood_pick', count: 1 },
    { itemId: 'granite', count: 4 },
    { itemId: 'wood', count: 5 },
    null,
    null,
  ];
  assert.ok(countRecipeIngredientInInventory(sim.player.hotbar, sim.player.backpack, 'stone') >= 4);
  assert.equal(tryCraftById(sim, 'campfire'), true, 'Generic stone recipe should accept granite');

  // Verify Obsidian boulder requires tier 3+ pickaxe
  sim.structuresByTile.delete(tileKey(0, 0));
  sim.structuresByTile.delete(tileKey(1, 0));
  sim.tuftsByTile.delete(tileKey(0, 0));
  sim.tuftsByTile.delete(tileKey(1, 0));
  sim.player.x = TILE_SIZE / 2;
  sim.player.y = TILE_SIZE / 2;
  sim.player.facingAngle = 0;
  const obsKey = tileKey(1, 0);
  sim.stonesByTile.set(obsKey, {
    id: 'test_obsidian_rock',
    tx: 1,
    ty: 0,
    x: 1 * TILE_SIZE + TILE_SIZE / 2,
    y: TILE_SIZE / 2,
    oreKind: 'stone',
    rockKind: 'obsidian',
    hp: 10,
    maxHp: 90,
    depleted: false,
    regrowTimer: 0,
    hitFlash: 0,
    size: 'small',
  });
  assert.equal(getRockRequiredTier('obsidian'), 3);
  selectHotbarSlot(sim, 0);
  stepSimulation(sim, 0.016, emptyInput({ actionJustPressed: true, placeTile: { tx: 1, ty: 0 } }));
  for (let i = 0; i < 35; i++) stepSimulation(sim, 0.02, emptyInput());
  assert.equal(sim.stonesByTile.get(obsKey)?.depleted, false, 'Tier 1 wood_pick must not break tier 3 obsidian rock');

  sim.player.hotbar[0] = { itemId: 'silver_pick', count: 1 };
  stepSimulation(sim, 0.016, emptyInput({ actionJustPressed: true, placeTile: { tx: 1, ty: 0 } }));
  for (let i = 0; i < 45; i++) stepSimulation(sim, 0.02, emptyInput());
  assert.equal(sim.stonesByTile.get(obsKey)?.depleted, true);
  assert.ok(countItemInInventory(sim.player.hotbar, sim.player.backpack, 'obsidian') >= 1);

  // 4. Mine geological strata, non-mineral veins (clay, fossil, amber, geode), cave_root, and curiosities
  const mineLayout = generateMineLayout(424242, 'mine_expansion_test', 1);
  const foundStrata = new Set<string>();
  const foundNonMinerals = new Set<string>();
  const foundHerbs = new Set<string>();
  const foundCuriosities = new Set<string>();
  for (let ty = -80; ty <= 80; ty++) {
    for (let tx = -80; tx <= 80; tx++) {
      foundStrata.add(getMineStratumRockKind(tx, ty, mineLayout.seed));
      const rock = generateMineRockForTile(tx, ty, mineLayout.seed);
      if (rock && (rock.oreKind === 'clay' || rock.oreKind === 'fossil' || rock.oreKind === 'amber' || rock.oreKind === 'geode')) {
        foundNonMinerals.add(rock.oreKind);
      }
      const tuft = generateMineMushroomForTile(tx, ty, mineLayout.seed);
      if (tuft) foundHerbs.add(tuft.kind);
      const cur = generateMineCuriosityForTile(tx, ty, mineLayout.seed);
      if (cur) foundCuriosities.add(cur.kind);
    }
  }
  assert.ok(foundStrata.has('limestone') && foundStrata.has('basalt') && foundStrata.has('obsidian'));
  for (const kind of ['clay', 'fossil', 'amber', 'geode']) {
    assert.ok(foundNonMinerals.has(kind), `Expected non-mineral vein '${kind}' in mine`);
  }
  assert.ok(foundHerbs.has('glow_mushroom') && foundHerbs.has('cave_root'), 'Expected cave_root herbs in mine');
  assert.ok(
    foundCuriosities.has('mine_urn') && foundCuriosities.has('miner_crate') && foundCuriosities.has('fossil_relic'),
    'Expected mine curiosities (mine_urn, miner_crate, fossil_relic) in mine',
  );

  // 5. Geode loot, stone_well hydration, planter flags, and mine_urn looting/dismantle persistence
  const geodeRewards = rollGeodeLoot(() => 0.1);
  assert.ok(geodeRewards.some((r) => ITEM_DEFINITIONS[r.itemId]?.category === 'resource'));
  const urnRewards = rollMineCuriosityLoot('mine_urn', () => 0.2);
  assert.equal(urnRewards.length, 2);
  assert.equal(isWaterWellKind('stone_well'), true);
  assert.equal(isPlanterStructureKind('stone_planter'), true);

  // stone_well drinking & near-water check
  sim.player.hotbar[2] = { itemId: 'stone_well', count: 1 };
  sim.player.hunger = 50;
  selectHotbarSlot(sim, 2);
  stepSimulation(sim, 0.016, emptyInput({ actionJustPressed: true, placeTile: { tx: 2, ty: 2 } }));
  assert.equal(getStructureAtSimTile(sim, 2, 2)?.kind, 'stone_well');
  assert.equal(interactAtTile(sim, 2, 2), 'drank_well');
  assert.ok(sim.player.hunger > 50);

  // Mine urn interact + dismantle + save persistence
  const mineSite = getWorldSitesInBounds(-120, -120, 120, 120, sim.worldSeed).find(
    (s) => s.kind === 'mine' && s.active,
  )!;
  activateMineFloor(sim, mineSite.id, 1);
  sim.player.x = TILE_SIZE / 2;
  sim.player.y = TILE_SIZE / 2;
  sim.player.hotbar[3] = { itemId: 'mine_urn', count: 1 };
  selectHotbarSlot(sim, 3);
  stepSimulation(sim, 0.016, emptyInput({ actionJustPressed: true, placeTile: { tx: 1, ty: 1 } }));
  const placedUrn = getStructureAtSimTile(sim, 1, 1);
  assert.equal(placedUrn?.kind, 'mine_urn');
  placedUrn!.slotted = true;
  assert.equal(interactAtTile(sim, 1, 1), 'picked');
  assert.equal(placedUrn!.slotted, false);
  const savedMine = serializeSurvivalData(sim);
  const reloadedMine = createSimulation(savedMine, 424242);
  const mineStructures = Array.from(
    reloadedMine.mineFloors.get(`${mineSite.id}:1`)?.structuresByTile.values() ?? [],
  );
  assert.ok(mineStructures.some((s) => s.kind === 'mine_urn' && s.slotted === false));
});

test('Generated trees never overlap and maintain deterministic minimum spacing across biomes and sizes', () => {
  const minSepForPair = (aTier: string | undefined, bTier: string | undefined): number => {
    if (aTier === 'giant' || bTier === 'giant') return 4.6;
    if (aTier === 'large' || bTier === 'large') return 4.1;
    return 3.6;
  };

  for (const seed of [100001, 424242, 777888, 918273]) {
    const trees: Array<{ tx: number; ty: number; sizeTier?: string }> = [];
    for (let tx = -120; tx <= 120; tx++) {
      for (let ty = -120; ty <= 120; ty++) {
        const t = generateTreeForTile(tx, ty, seed);
        if (t) trees.push({ tx: t.tx, ty: t.ty, sizeTier: t.sizeTier });
      }
    }
    assert.ok(trees.length > 80, `Expected substantial tree count for seed ${seed}, got ${trees.length}`);

    // Spatial bucketing by 6-tile cells makes neighbor checking O(n)
    const buckets = new Map<string, typeof trees>();
    for (const t of trees) {
      const bx = Math.floor(t.tx / 6);
      const by = Math.floor(t.ty / 6);
      const key = `${bx},${by}`;
      let list = buckets.get(key);
      if (!list) {
        list = [];
        buckets.set(key, list);
      }
      list.push(t);
    }

    for (const t of trees) {
      const bx = Math.floor(t.tx / 6);
      const by = Math.floor(t.ty / 6);
      for (let ox = -1; ox <= 1; ox++) {
        for (let oy = -1; oy <= 1; oy++) {
          const list = buckets.get(`${bx + ox},${by + oy}`);
          if (!list) continue;
          for (const other of list) {
            if (other === t) continue;
            const dist = Math.hypot(t.tx - other.tx, t.ty - other.ty);
            const minSep = minSepForPair(t.sizeTier, other.sizeTier);
            assert.ok(
              dist + 1e-6 >= minSep,
              `Seed ${seed}: overlapping trees at (${t.tx},${t.ty}) [${t.sizeTier}] and (${other.tx},${other.ty}) [${other.sizeTier}], dist=${dist.toFixed(2)} < ${minSep}`,
            );
          }
        }
      }
    }
  }
});







