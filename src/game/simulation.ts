import {
  ACCESSORY_SIZE,
  BACKPACK_SIZE,
  CHEST_SIZE,
  CRAFTING_RECIPES,
  EQUIPMENT_SIZE,
  EQUIPMENT_SLOT_ORDER,
  HOTBAR_SIZE,
  ITEM_DEFINITIONS,
  MAX_BACKPACK_SIZE,
  ORE_DROP_SPECS,
  SAVE_STORAGE_KEY,
  STONE_RAW_ITEM_IDS,
  addItemToInventory,
  canCraftRecipe,
  computeTotalGearBonuses,
  consumeItemFromInventory,
  countItemInInventory,
  countRecipeIngredientInInventory,
  craftRecipe,
  createEmptyAccessorySlots,
  createEmptyBackpack,
  createEmptyChestSlots,
  createEmptyEquipmentSlots,
  createEmptyFurnaceState,
  createEmptyWheelbarrowSlots,
  createStarterHotbar,
  floorKindToItemId,
  getAxeTierWoodBonus,
  getFurnaceFuelDuration,
  getFurnaceSmeltSpec,
  getMaterialStructureMaxHp,
  getOreRequiredTier,
  getPickTierOreBonus,
  getRequiredPickLabel,
  getRockRequiredTier,
  getStructureFootprint,
  getTreeAppleDropCount,
  getTreeFiberDropCount,
  getTreeWoodDropCount,
  getWoodItemForTreeSpecies,
  isBarrelStructureKind,
  isBedStructureKind,
  isContainerStructureKind,
  isFenceStructureKind,
  isFloorKind,
  isGateStructureKind,
  isPillarStructureKind,
  isPlanterStructureKind,
  isRecipeUnlocked,
  isStructureRotatable,
  isWallStructureKind,
  isWaterWellKind,
  isWoodBenchKind,
  isWoodChairKind,
  isWoodSignpostKind,
  isWorkbenchStructureKind,
  WHEELBARROW_SIZE,
} from './items';
import {
  TileCoordSet,
  TileGridMap,
  forEachTileMapInRange,
  forEachTileMapInRangeBreakable,
  tileMapDelete,
  tileMapGet,
  tileMapHas,
  tileMapSet,
  tileSetAdd,
  tileSetHas,
  unpackTileKeyTx,
  unpackTileKeyTy,
} from './spatialMap';
import {
  MAX_MINE_FLOOR,
  generateMineCuriosityForTile,
  generateMineLayout,
  generateMineMushroomForTile,
  generateMineRockForTile,
  generateMineStoneForTile,
  getMineTileAt,
  isMinePointBlocked,
} from './mine';
import {
  type CharacterAppearance,
  type CharacterProfile,
  createDefaultCharacter,
  getStarterGearSignature,
  isStarterGearEmpty,
  normalizeCharacterStarterGear,
  starterGearToSlots,
} from './profiles';
import type {
  ActionTargetPreview,
  ActiveBuff,
  ActiveZone,
  AnimalEntity,
  AnimalKind,
  BoatEntity,
  CampObjective,
  CarryArea,
  ClippingsParticle,
  CraftingRecipe,
  CraftingStationId,
  CropKind,
  DayPhaseLabel,
  EnemyProjectile,
  EnemyProjectileKind,
  FarmPlot,
  FishingState,
  FloatingCallout,
  FloorKind,
  FoodBuffSpec,
  FurnaceState,
  GrassTuft,
  GuideTile,
  HudSnapshot,
  InputState,
  InteractTargetKind,
  InteractTargetPreview,
  InventorySlot,
  ItemId,
  MicroCritter,
  MineCuriositySpawn,
  MineLayout,
  MineSoftRock,
  ModalCraftStationKind,
  MonsterEntity,
  MonsterKind,
  NpcEntity,
  NpcHouseBounds,
  NpcRole,
  PetEntity,
  PetMode,
  PlacedFloor,
  PlacedGround,
  PlacedStructure,
  PlayerProjectile,
  PlayerProjectileKind,
  PlayerState,
  SavedGroundRecord,
  SimulationAudioEvents,
  SlotArea,
  StoneEntity,
  StructureKind,
  SwingPhase,
  TetherTarget,
  TreeEntity,
  VillageRoof,
  WeatherKind,
  WheelbarrowEntity,
  WebPatch,
  WorldDrop,
  WorldGenConfig,
  WorldSite,
} from './types';
import {
  PET_COLLAR_PALETTE,
  PET_SPECS,
  buildHudPetSummaries,
  canFoodTameAnimal,
  computeActivePetBonuses,
  countActivePets,
  createPetFromAnimal,
  findBestPetTargetDrop,
  findBestPetTargetMonster,
  getMaxActivePets,
  getTameHeartGain,
} from './pets';
import {
  evaluateHouseAtPosition,
  pickGuideRandomName,
  stepNpcRoutine,
} from './guideAndTether';
import {
  PRIMORDIAL_STONE_COUNT,
  PRIMORDIAL_STONE_MAX_HP,
  getPrimordialStoneLore,
  getPrimordialStoneSites,
} from './primordialStones';
import {
  ALL_CROP_KINDS,
  ALL_FOOD_BUFF_KINDS,
  CROP_HARVEST_SPECS,
  consumeOneAvailableArrow,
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
import {
  generateMicroPoiLayout,
  generateSiteLayout,
  getMicroPoiTitle,
  getWorldSiteName,
  getWorldSiteSubtitle,
} from './structures';
import {
  ANIMAL_SPECS,
  applyAnimalHit,
  feedFoxForGuide,
  initAnimalEntity,
  isWeatherValid,
  pickAnimalKindForSpawn,
  pickNextWeather,
  regrowAnimalsForNewDay,
  rollAnimalDrops,
  shearSheep,
  stepAnimalAI,
  stepMicroCritter,
} from './wildlife';
import {
  BIOME_PALETTES,
  DEFAULT_WORLD_GEN_CONFIG,
  DEFAULT_WORLD_SEED,
  TILE_SIZE,
  WORLD_HEIGHT,
  WORLD_WIDTH,
  createRandomWorldSeed,
  findNearestMineSite,
  generateStoneForTile,
  generateTreeForTile,
  generateTuftsForTile,
  getBiomeAt,
  getMicroPoiReservationAt,
  getMicroPoisInBounds,
  getSiteReservationAt,
  getStructureAtTileFromMap,
  getSurfaceGroundPatchKind,
  getTileInfo,
  getWorldSitesInBounds,
  isMineCliffTile,
  isNearWaterTile,
  isPointBlocked,
  isProceduralStonePatch,
  seededHash2D,
  type SurfaceGroundPatchKind,
  tileKey,
} from './world';

import {
  ENEMY_PROJECTILE_POOL_SIZE,
  MAX_CONCURRENT_WINDUPS,
  MONSTER_POOL_SIZE,
  MONSTER_SPECS,
  computeMonsterDifficultyScale,
  pickMonsterSpawnPlan,
} from './monsters';

export { SAVE_STORAGE_KEY };

const PARTICLE_POOL_SIZE = 240;
const DROP_POOL_SIZE = 96;
const CALLOUT_POOL_SIZE = 32;
const ANIMAL_POOL_SIZE = 14;
const CRITTER_POOL_SIZE = 28;
const WEB_PATCH_POOL_SIZE = 16;
const PLAYER_PROJECTILE_POOL_SIZE = 24;
export const FULL_DAY_SECONDS = 420;
const SLEEP_TRANSITION_DURATION = 1.4;
const SWING_TOTAL_SECONDS = 0.42;
export const BUILD_RANGE_PX = 88;
export const DROP_LIFETIME_SECONDS = 45;

export interface SurfaceZoneSnapshot {
  tuftsByTile: Map<string, GrassTuft[]>;
  treesByTile: Map<string, TreeEntity | null>;
  stonesByTile: Map<string, StoneEntity | null>;
  floorsByTile: Map<string, PlacedFloor>;
  groundByTile: Map<string, PlacedGround>;
  generatedSurfaceTiles: Set<string>;
  farmPlotsByTile: Map<string, FarmPlot>;
  structuresByTile: Map<string, PlacedStructure>;
  villageRoofsById: Map<string, VillageRoof>;
  wheelbarrows: WheelbarrowEntity[];
  boats: BoatEntity[];
  npcs: NpcEntity[];
}

export interface MineFloorRuntime {
  mineId: string;
  floor: number;
  layout: MineLayout;
  carvedSoftRocks: Set<string>;
  softRocksByTile: Map<string, MineSoftRock>;
  depletedStoneKeys: Set<string>;
  tuftsByTile: Map<string, GrassTuft[]>;
  stonesByTile: Map<string, StoneEntity | null>;
  floorsByTile: Map<string, PlacedFloor>;
  structuresByTile: Map<string, PlacedStructure>;
  wheelbarrows: WheelbarrowEntity[];
}

export interface DashAfterimage {
  active: boolean;
  x: number;
  y: number;
  facingAngle: number;
  life: number;
  maxLife: number;
}

export interface GameSimulation {
  worldSeed: number;
  worldGenConfig: WorldGenConfig;
  activeZone: ActiveZone;
  activeMineId: string | null;
  mineFloor: number;
  surfaceReturnPos: { x: number; y: number };
  activeMineLayout: MineLayout | null;
  carvedSoftRocks: Set<string>;
  softRocksByTile: Map<string, MineSoftRock>;
  depletedMineStoneKeys: Set<string>;
  surfaceSnapshot: SurfaceZoneSnapshot | null;
  mineFloors: Map<string, MineFloorRuntime>;
  realizedVillageIds: Set<string>;
  villageRoofsById: Map<string, VillageRoof>;
  lastAnnouncedSiteId: string | null;
  time: number;
  dayProgress: number; // 0..1 continuous cycle
  dayNumber: number;
  cameraX: number;
  cameraY: number;
  player: PlayerState;
  playerAppearance: CharacterAppearance;
  appliedCharacterId: string | null;
  appliedStarterGearSig: string;
  inventoryOpen: boolean;
  openChestKey: string | null;
  openFurnaceKey: string | null;
  openWorkbenchKey: string | null;
  openGuideNpcId: number | null;
  openPetId: string | null;
  openPrimordialStoneIndex: number | null;
  gameOver: boolean;
  monstersDefeated: number;
  itemsCrafted: number;
  treesChopped: number;
  tuftsByTile: Map<string, GrassTuft[]>;
  treesByTile: Map<string, TreeEntity | null>;
  stonesByTile: Map<string, StoneEntity | null>;
  floorsByTile: Map<string, PlacedFloor>;
  groundByTile: Map<string, PlacedGround>;
  generatedSurfaceTiles: Set<string>;
  farmPlotsByTile: Map<string, FarmPlot>;
  structuresByTile: Map<string, PlacedStructure>;
  wheelbarrows: WheelbarrowEntity[];
  attachedWheelbarrowId: string | null;
  nextWheelbarrowId: number;
  boats: BoatEntity[];
  ridingBoatId: string | null;
  nextBoatId: number;
  boatWakeTimer: number;
  npcs: NpcEntity[];
  tetherTarget: TetherTarget | null;
  npcHouseCheckTimer: number;
  monsters: MonsterEntity[];
  enemyProjectiles: EnemyProjectile[];
  playerProjectiles: PlayerProjectile[];
  webPatches: WebPatch[];
  nextMonsterId: number;
  monsterSpawnTimer: number;
  animals: AnimalEntity[];
  nextAnimalId: number;
  animalSpawnTimer: number;
  pets: PetEntity[];
  nextPetId: number;
  microCritters: MicroCritter[];
  nextCritterId: number;
  critterSpawnTimer: number;
  weather: WeatherKind;
  weatherTimer: number;
  harvestedBeehiveDays: Map<string, number>;
  fishing: FishingState | null;
  drops: WorldDrop[];
  dropCursor: number;
  particles: ClippingsParticle[];
  particleCursor: number;
  callouts: FloatingCallout[];
  calloutCursor: number;
  ambientPollen: Array<{ x: number; y: number; speedX: number; speedY: number; phase: number; size: number }>;
  stepSoundAccum: number;
  hungerDrainAccum: number;
  starveCueTimer: number;
  emberAccum: number;
  terrainCacheVersion: number;
  dirtyTerrainTiles: Array<{ tx: number; ty: number }>;
  flashingSoftRocks?: Set<MineSoftRock>;
  lastStreamTx: number;
  lastStreamTy: number;
  lastStreamZone: ActiveZone;
  hitStopTimer: number;
  sleepTransitionTimer: number;
  sleepWakeCallout: string | null;
  screenShakeTimer: number;
  screenShakeDuration: number;
  screenShakeIntensity: number;
  dashAfterimages: DashAfterimage[];
  dashAfterimageCursor: number;
  dashTrailAccum: number;
  discoveredItems: Set<ItemId>;
  unlockedRecipeIds: Set<string>;
  recentRecipeUnlock: { recipeId: string; title: string; timer: number } | null;
  pendingRecipeUnlockSound: boolean;
  pickupComboCount: number;
  pickupComboTimer: number;
  hitComboCount: number;
  hitComboTimer: number;
  smartCursor: boolean;
  buildMode: boolean;
  buildEraseMode: boolean;
  placementRotation: number;
  buildGuide: GuideTile[];
  buildGuideStrokeSizes: number[];
  buildDragPreview: GuideTile[];
  buildQueueTimer: number;
  buildHoldTimer: number;
  lastHoldBuiltKey: string | null;
  bossSummon: {
    x: number;
    y: number;
    timer: number;
    duration: number;
    pedestalTx: number;
    pedestalTy: number;
  } | null;
  firstBossDefeated: boolean;
  starterPedestalGranted: boolean;
  pendingBossSummonSound: boolean;
  brokenPrimordialStones: Set<number>;
  primordialStoneDamage: Map<number, number>;
  readPrimordialStones: Set<number>;
  underworldStaffGranted: boolean;
  _hudCache?: {
    recipeCount: number;
    itemCount: number;
    brokenCount: number;
    readCount: number;
    unlockedRecipeIds: string[];
    discoveredItems: ItemId[];
    brokenPrimordialStones: number[];
    readPrimordialStones: number[];
  };
  _hudStructCache?: {
    zone: ActiveZone;
    structSize: number;
    surfStructSize: number;
    farmSize: number;
    surfFarmSize: number;
    hasFarmPlot: boolean;
    placedKindSet: Set<StructureKind>;
    placedStructureKinds: StructureKind[];
  };
  _startersSynced?: boolean;
  _discoveredViaFn?: Set<ItemId>;
}

export function getSwingPhaseRatios(totalDuration = SWING_TOTAL_SECONDS): Record<Exclude<SwingPhase, 'idle'>, number> {
  return {
    windup: totalDuration * 0.22,
    sweep: totalDuration * 0.34,
    follow: totalDuration * 0.24,
    recover: totalDuration * 0.20,
  };
}

export function getDayPhaseLabel(dayProgress: number): DayPhaseLabel {
  const p = ((dayProgress % 1) + 1) % 1;
  if (p < 0.08) return 'Amanecer';
  if (p < 0.65) return 'Día';
  if (p < 0.78) return 'Atardecer';
  return 'Noche';
}

function createStructureEntity(
  tx: number,
  ty: number,
  kind: StructureKind,
  opts?: {
    rotation?: number;
    isOpen?: boolean;
    chestSlots?: Array<InventorySlot | null>;
    furnace?: FurnaceState;
    slotted?: boolean;
    stoneIndex?: number;
    hp?: number;
  },
): PlacedStructure {
  const def = (ITEM_DEFINITIONS as Record<string, (typeof ITEM_DEFINITIONS)['wood'] | undefined>)[kind];
  const rot = opts?.rotation ?? 0;
  const fp = getStructureFootprint(kind, rot);
  const matHp = getMaterialStructureMaxHp(kind);
  const maxHp =
    matHp !== undefined
      ? matHp
      : kind === 'primordial_stone'
        ? PRIMORDIAL_STONE_MAX_HP
        : kind === 'monolith_pedestal'
          ? 999
          : kind === 'gold_wall'
            ? 92
            : kind === 'monolith'
              ? 90
              : kind === 'windmill'
                ? 85
                : kind === 'silver_wall'
                  ? 82
                  : kind === 'ancient_altar'
                    ? 80
                    : kind === 'town_fountain'
                      ? 75
                      : kind === 'carved_monolith'
                        ? 86
                        : kind === 'brick_wall'
                          ? 76
                          : kind === 'terracotta_wall'
                            ? 74
                            : kind === 'stone_wall' || kind === 'stone_pillar'
                              ? 72
                              : kind === 'mossy_wall' || kind === 'stone_well'
                                ? 68
                                : kind === 'stone_statue'
                                  ? 65
                                  : kind === 'village_well'
                                    ? 60
                                    : kind === 'fossil_relic'
                                      ? 58
                                      : kind === 'iron_fence'
                                        ? 55
                                        : kind === 'sentinel_trophy' || kind === 'geode_lamp'
                                          ? 48
                                          : kind === 'wood_wall'
                                            ? 42
                                            : kind === 'market_stall' ||
                                                kind === 'hedge_wall' ||
                                                kind === 'amber_lantern' ||
                                                kind === 'miner_crate'
                                              ? 36
                                              : kind === 'stone_planter'
                                                ? 32
                                                : kind === 'mine_urn'
                                                  ? 26
                                                  : kind === 'signpost' ||
                                                      kind === 'wood_bench' ||
                                                      kind === 'flower_planter' ||
                                                      kind === 'ceramic_vase'
                                                    ? 24
                                                    : 28;
  const isGate = isGateStructureKind(kind);
  const isOpen = isGate ? Boolean(opts?.isOpen) : undefined;
  const slotted = kind === 'monolith_pedestal' || kind === 'mine_urn' ? Boolean(opts?.slotted) : undefined;
  const hp = typeof opts?.hp === 'number' ? Math.max(1, Math.min(maxHp, opts.hp)) : maxHp;
  return {
    id: `str:${tx},${ty}`,
    tx,
    ty,
    x: (tx + fp.w / 2) * TILE_SIZE,
    y: (ty + fp.h / 2) * TILE_SIZE,
    kind,
    widthTiles: fp.w,
    heightTiles: fp.h,
    hp,
    maxHp,
    hitFlash: 0,
    blocksMovement: isGate ? !isOpen : kind === 'primordial_stone' ? true : Boolean(def?.blocksMovement),
    lightRadius:
      kind === 'primordial_stone'
        ? 72
        : kind === 'furnace'
          ? (opts?.furnace?.burnTime ?? 0) > 0
            ? 64
            : 26
          : kind === 'monolith_pedestal'
            ? slotted
              ? 54
              : 24
            : def?.lightRadius ?? 0,
    rotation: rot,
    isOpen,
    slotted,
    stoneIndex: kind === 'primordial_stone' ? (opts?.stoneIndex ?? 0) : undefined,
    chestSlots: isContainerStructureKind(kind) ? (opts?.chestSlots ?? createEmptyChestSlots()) : undefined,
    furnace: kind === 'furnace' ? (opts?.furnace ?? createEmptyFurnaceState()) : undefined,
  };
}

function applyMineCuriositySpawn(
  structuresByTile: Map<string, PlacedStructure>,
  curiosity: MineCuriositySpawn,
): void {
  const key = tileKey(curiosity.tx, curiosity.ty);
  if (structuresByTile.has(key) || getStructureAtTileFromMap(structuresByTile, curiosity.tx, curiosity.ty)) {
    return;
  }
  if (curiosity.kind === 'mine_urn') {
    structuresByTile.set(key, createStructureEntity(curiosity.tx, curiosity.ty, 'mine_urn', { slotted: true }));
  } else if (curiosity.kind === 'miner_crate') {
    const chestSlots = createEmptyChestSlots();
    const loot = rollMineCuriosityLoot('miner_crate');
    for (let i = 0; i < loot.length && i < chestSlots.length; i++) {
      chestSlots[i] = { itemId: loot[i].itemId, count: loot[i].count };
    }
    structuresByTile.set(key, createStructureEntity(curiosity.tx, curiosity.ty, 'miner_crate', { chestSlots }));
  } else {
    structuresByTile.set(key, createStructureEntity(curiosity.tx, curiosity.ty, 'fossil_relic'));
  }
}

export function getStructureAtSimTile(sim: GameSimulation, tx: number, ty: number): PlacedStructure | null {
  return getStructureAtTileFromMap(sim.structuresByTile, tx, ty);
}

interface SavedStructureRecord {
  tx: number;
  ty: number;
  kind: StructureKind;
  rotation?: number;
  isOpen?: boolean;
  slotted?: boolean;
  stoneIndex?: number;
  hp?: number;
  chestSlots?: Array<InventorySlot | null>;
  furnace?: FurnaceState;
}

interface SavedFloorRecord {
  tx: number;
  ty: number;
  kind: FloorKind;
}

interface SavedFarmRecord {
  tx: number;
  ty: number;
  cropKind: CropKind | null;
  stage: number;
  plantedDay: number;
  lastGrownDay: number;
}

interface SavedWheelbarrowRecord {
  id: string;
  x: number;
  y: number;
  facingAngle: number;
  slots: Array<InventorySlot | null>;
}

interface SavedNpcRecord {
  id: number;
  role: NpcRole;
  name: string;
  petrified: boolean;
  x: number;
  y: number;
  homeBounds: NpcHouseBounds | null;
  appearanceSeed: number;
}

interface SavedMineFloorRecord {
  mineId: string;
  floor: number;
  carvedKeys: string[];
  depletedKeys: string[];
  structures: SavedStructureRecord[];
  floors: SavedFloorRecord[];
  wheelbarrows: SavedWheelbarrowRecord[];
}

interface SavedPetRecord {
  id: string;
  kind: AnimalKind;
  name: string;
  x: number;
  y: number;
  hp: number;
  mode: PetMode;
  zone: ActiveZone;
  homeX: number;
  homeY: number;
  variant: number;
  bagSlots: Array<InventorySlot | null>;
  sheared: boolean;
  shearedDay: number;
  collarColor: string;
}

interface SavedBoatRecord {
  id: string;
  x: number;
  y: number;
  facingAngle: number;
}

interface SavedSurvivalData {
  tileSize?: number;
  worldSeed?: number;
  activeZone?: ActiveZone;
  activeMineId?: string | null;
  mineFloor?: number;
  minePlayerPos?: { x: number; y: number };
  surfaceReturnPos?: { x: number; y: number };
  dayProgress: number;
  dayNumber: number;
  hp: number;
  mana?: number;
  hunger: number;
  hotbar: Array<InventorySlot | null>;
  backpack: Array<InventorySlot | null>;
  accessories?: Array<InventorySlot | null>;
  equipment?: Array<InventorySlot | null>;
  structures: SavedStructureRecord[];
  floors: SavedFloorRecord[];
  ground?: SavedGroundRecord[];
  farms: SavedFarmRecord[];
  wheelbarrows?: SavedWheelbarrowRecord[];
  attachedWheelbarrowId?: string | null;
  boats?: SavedBoatRecord[];
  ridingBoatId?: string | null;
  npcs?: SavedNpcRecord[];
  pets?: SavedPetRecord[];
  mineFloors?: SavedMineFloorRecord[];
  realizedVillageIds?: string[];
  weather?: WeatherKind;
  weatherTimer?: number;
  monstersDefeated: number;
  itemsCrafted: number;
  treesChopped: number;
  discoveredItems?: ItemId[];
  unlockedRecipeIds?: ItemId[] | string[];
  activeBuffs?: ActiveBuff[];
  smartCursor?: boolean;
  buildMode?: boolean;
  placementRotation?: number;
  appliedCharacterId?: string | null;
  appliedStarterGearSig?: string;
  firstBossDefeated?: boolean;
  starterPedestalGranted?: boolean;
  brokenPrimordialStones?: number[];
  primordialStoneDamage?: Array<{ index: number; damage: number }>;
  readPrimordialStones?: number[];
  underworldStaffGranted?: boolean;
}

function sanitizeSlot(raw: unknown): InventorySlot | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as { itemId?: unknown; count?: unknown };
  if (typeof obj.itemId !== 'string' || !(obj.itemId in ITEM_DEFINITIONS)) return null;
  const count = typeof obj.count === 'number' && Number.isFinite(obj.count) ? Math.floor(obj.count) : 1;
  if (count <= 0) return null;
  const id = obj.itemId as ItemId;
  return { itemId: id, count: Math.min(ITEM_DEFINITIONS[id].maxStack, count) };
}

function sanitizeFurnaceState(raw: unknown): FurnaceState {
  const base = createEmptyFurnaceState();
  if (!raw || typeof raw !== 'object') return base;
  const obj = raw as Partial<FurnaceState>;
  const fuel = sanitizeSlot(obj.fuel);
  const input = sanitizeSlot(obj.input);
  const output = sanitizeSlot(obj.output);
  return {
    fuel: fuel && getFurnaceFuelDuration(fuel.itemId) > 0 ? fuel : null,
    input: input && getFurnaceSmeltSpec(input.itemId) ? input : null,
    output,
    burnTime: typeof obj.burnTime === 'number' && Number.isFinite(obj.burnTime) ? Math.max(0, obj.burnTime) : 0,
    burnDuration:
      typeof obj.burnDuration === 'number' && Number.isFinite(obj.burnDuration) ? Math.max(0, obj.burnDuration) : 0,
    smeltProgress:
      typeof obj.smeltProgress === 'number' && Number.isFinite(obj.smeltProgress) ? Math.max(0, obj.smeltProgress) : 0,
    smeltDuration:
      typeof obj.smeltDuration === 'number' && Number.isFinite(obj.smeltDuration) && obj.smeltDuration > 0
        ? obj.smeltDuration
        : 3.5,
    activeInputId:
      typeof obj.activeInputId === 'string' && obj.activeInputId in ITEM_DEFINITIONS
        ? (obj.activeInputId as ItemId)
        : input?.itemId ?? null,
  };
}

function serializeStructuresMap(map: Map<string, PlacedStructure>): SavedStructureRecord[] {
  const out: SavedStructureRecord[] = [];
  for (const s of map.values()) {
    if (s.kind === 'primordial_stone') continue;
    out.push({
      tx: s.tx,
      ty: s.ty,
      kind: s.kind,
      rotation: s.rotation,
      isOpen: s.isOpen,
      slotted: s.slotted,
      chestSlots: s.chestSlots,
      furnace: s.furnace,
    });
  }
  return out.slice(0, 4000);
}

function serializeFloorsMap(map: Map<string, PlacedFloor>): SavedFloorRecord[] {
  const out: SavedFloorRecord[] = [];
  for (const f of map.values()) {
    out.push({ tx: f.tx, ty: f.ty, kind: f.kind });
  }
  return out.slice(0, 6000);
}

function serializeGroundMap(map: Map<string, PlacedGround>): SavedGroundRecord[] {
  const out: SavedGroundRecord[] = [];
  for (const g of map.values()) {
    out.push({ tx: g.tx, ty: g.ty, kind: g.kind });
  }
  return out.slice(0, 6000);
}

function serializeWheelbarrowsList(list: WheelbarrowEntity[]): SavedWheelbarrowRecord[] {
  return list.slice(0, 40).map((w) => ({
    id: w.id,
    x: w.x,
    y: w.y,
    facingAngle: w.facingAngle,
    slots: w.slots,
  }));
}

export function serializeSurvivalData(sim: GameSimulation): string {
  // Always persist surface structures/floors/ground/farms/wheelbarrows from surfaceSnapshot if underground
  const surfStructs = sim.activeZone === 'mine' && sim.surfaceSnapshot ? sim.surfaceSnapshot.structuresByTile : sim.structuresByTile;
  const surfFloors = sim.activeZone === 'mine' && sim.surfaceSnapshot ? sim.surfaceSnapshot.floorsByTile : sim.floorsByTile;
  const surfGround = sim.activeZone === 'mine' && sim.surfaceSnapshot ? sim.surfaceSnapshot.groundByTile : sim.groundByTile;
  const surfFarms = sim.activeZone === 'mine' && sim.surfaceSnapshot ? sim.surfaceSnapshot.farmPlotsByTile : sim.farmPlotsByTile;
  const surfWbs = sim.activeZone === 'mine' && sim.surfaceSnapshot ? sim.surfaceSnapshot.wheelbarrows : sim.wheelbarrows;
  const surfBoats = sim.activeZone === 'mine' && sim.surfaceSnapshot ? sim.surfaceSnapshot.boats : sim.boats;
  const surfNpcs = sim.activeZone === 'mine' && sim.surfaceSnapshot ? sim.surfaceSnapshot.npcs : sim.npcs;

  const farms: SavedFarmRecord[] = [];
  for (const fp of surfFarms.values()) {
    farms.push({
      tx: fp.tx,
      ty: fp.ty,
      cropKind: fp.cropKind,
      stage: fp.stage,
      plantedDay: fp.plantedDay,
      lastGrownDay: fp.lastGrownDay,
    });
  }

  // Ensure active mine floor edits are synced into sim.mineFloors snapshot before serializing
  const mineFloorsOut: SavedMineFloorRecord[] = [];
  if (sim.activeZone === 'mine' && sim.activeMineId && sim.activeMineLayout) {
    const key = `${sim.activeMineId}:${sim.mineFloor}`;
    sim.mineFloors.set(key, {
      mineId: sim.activeMineId,
      floor: sim.mineFloor,
      layout: sim.activeMineLayout,
      carvedSoftRocks: sim.carvedSoftRocks,
      softRocksByTile: sim.softRocksByTile,
      depletedStoneKeys: sim.depletedMineStoneKeys,
      stonesByTile: sim.stonesByTile,
      floorsByTile: sim.floorsByTile,
      structuresByTile: sim.structuresByTile,
      tuftsByTile: sim.tuftsByTile,
      wheelbarrows: sim.wheelbarrows,
    });
  }

  for (const mf of sim.mineFloors.values()) {
    mineFloorsOut.push({
      mineId: mf.mineId,
      floor: mf.floor,
      carvedKeys: Array.from(mf.carvedSoftRocks),
      depletedKeys: Array.from(mf.depletedStoneKeys),
      structures: serializeStructuresMap(mf.structuresByTile),
      floors: serializeFloorsMap(mf.floorsByTile),
      wheelbarrows: serializeWheelbarrowsList(mf.wheelbarrows),
    });
  }

  const data: SavedSurvivalData = {
    tileSize: TILE_SIZE,
    worldSeed: sim.worldSeed,
    activeZone: sim.activeZone,
    activeMineId: sim.activeMineId,
    mineFloor: sim.mineFloor,
    minePlayerPos:
      sim.activeZone === 'mine' ? { x: sim.player.x, y: sim.player.y } : undefined,
    surfaceReturnPos: sim.surfaceReturnPos,
    dayProgress: sim.dayProgress,
    dayNumber: sim.dayNumber,
    hp: sim.player.hp,
    mana: sim.player.mana,
    hunger: sim.player.hunger,
    hotbar: sim.player.hotbar,
    backpack: sim.player.backpack,
    accessories: sim.player.accessories,
    equipment: sim.player.equipment,
    structures: serializeStructuresMap(surfStructs),
    floors: serializeFloorsMap(surfFloors),
    ground: serializeGroundMap(surfGround),
    farms: farms.slice(0, 1500),
    wheelbarrows: serializeWheelbarrowsList(surfWbs),
    attachedWheelbarrowId: sim.attachedWheelbarrowId,
    boats: surfBoats.slice(0, 24).map((b) => ({
      id: b.id,
      x: b.x,
      y: b.y,
      facingAngle: b.facingAngle,
    })),
    ridingBoatId: sim.activeZone === 'surface' ? sim.ridingBoatId : null,
    npcs: surfNpcs.slice(0, 25).map((n) => ({
      id: n.id,
      role: n.role,
      name: n.name,
      petrified: n.petrified,
      x: n.x,
      y: n.y,
      homeBounds: n.homeBounds ? { ...n.homeBounds } : null,
      appearanceSeed: n.appearanceSeed,
    })),
    pets: sim.pets.slice(0, 32).map((pet) => ({
      id: pet.id,
      kind: pet.kind,
      name: pet.name,
      x: pet.x,
      y: pet.y,
      hp: Math.max(1, Math.round(pet.hp)),
      mode: pet.mode,
      zone: pet.zone,
      homeX: pet.homeX,
      homeY: pet.homeY,
      variant: pet.variant,
      bagSlots: pet.bagSlots.map((s) => (s ? { ...s } : null)),
      sheared: pet.sheared,
      shearedDay: pet.shearedDay,
      collarColor: pet.collarColor,
    })),
    mineFloors: mineFloorsOut.slice(0, 20),
    realizedVillageIds: Array.from(sim.realizedVillageIds).slice(0, 200),
    weather: sim.weather,
    weatherTimer: sim.weatherTimer,
    monstersDefeated: sim.monstersDefeated,
    itemsCrafted: sim.itemsCrafted,
    treesChopped: sim.treesChopped,
    discoveredItems: Array.from(sim.discoveredItems),
    unlockedRecipeIds: Array.from(sim.unlockedRecipeIds),
    activeBuffs: sim.player.activeBuffs.map((b) => ({ ...b })),
    smartCursor: sim.smartCursor,
    buildMode: sim.buildMode,
    placementRotation: sim.placementRotation,
    appliedCharacterId: sim.appliedCharacterId,
    appliedStarterGearSig: sim.appliedStarterGearSig,
    firstBossDefeated: sim.firstBossDefeated,
    starterPedestalGranted: sim.starterPedestalGranted,
    brokenPrimordialStones: Array.from(sim.brokenPrimordialStones),
    primordialStoneDamage: Array.from(sim.primordialStoneDamage.entries()).map(([index, damage]) => ({
      index,
      damage,
    })),
    readPrimordialStones: Array.from(sim.readPrimordialStones),
    underworldStaffGranted: sim.underworldStaffGranted,
  };
  return JSON.stringify(data);
}

function parseSavedData(raw: string | null): SavedSurvivalData | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<SavedSurvivalData>;
    if (!parsed || typeof parsed !== 'object') return null;
    if (!Array.isArray(parsed.hotbar) || !Array.isArray(parsed.backpack)) return null;

    const hotbar = Array.from({ length: HOTBAR_SIZE }, (_, i) => sanitizeSlot(parsed.hotbar![i]));
    const bpLen = parsed.backpack.length >= MAX_BACKPACK_SIZE ? MAX_BACKPACK_SIZE : BACKPACK_SIZE;
    const backpack = Array.from({ length: bpLen }, (_, i) => sanitizeSlot(parsed.backpack![i]));
    const seenAccIds = new Set<ItemId>();
    const accessories = Array.from({ length: ACCESSORY_SIZE }, (_, i) => {
      const s = Array.isArray(parsed.accessories) ? sanitizeSlot(parsed.accessories[i]) : null;
      if (!s || ITEM_DEFINITIONS[s.itemId].category !== 'accessory' || seenAccIds.has(s.itemId)) {
        return null;
      }
      seenAccIds.add(s.itemId);
      return { itemId: s.itemId, count: 1 };
    });
    const equipment = Array.from({ length: EQUIPMENT_SIZE }, (_, i) => {
      const s = Array.isArray(parsed.equipment) ? sanitizeSlot(parsed.equipment[i]) : null;
      const expectedSlot = EQUIPMENT_SLOT_ORDER[i];
      const def = s ? ITEM_DEFINITIONS[s.itemId] : null;
      if (!s || !def || def.category !== 'clothing' || def.equipSlot !== expectedSlot) {
        return null;
      }
      return { itemId: s.itemId, count: 1 };
    });

    const structures: SavedStructureRecord[] = [];
    const floors: SavedFloorRecord[] = [];
    if (Array.isArray(parsed.structures)) {
      for (const st of parsed.structures) {
        if (
          st &&
          typeof st.tx === 'number' &&
          typeof st.ty === 'number' &&
          typeof st.kind === 'string' &&
          (st.kind in ITEM_DEFINITIONS || st.kind === 'primordial_stone')
        ) {
          // Backwards compatibility: migrate old floor entries in structures to floors layer
          if (st.kind === 'primordial_stone') {
            continue;
          } else if (isFloorKind(st.kind)) {
            floors.push({ tx: st.tx, ty: st.ty, kind: st.kind });
          } else {
            const chestSlots =
              isContainerStructureKind(st.kind as StructureKind) && Array.isArray(st.chestSlots)
                ? Array.from({ length: CHEST_SIZE }, (_, i) => sanitizeSlot(st.chestSlots![i]))
                : undefined;
            const furnace = st.kind === 'furnace' ? sanitizeFurnaceState(st.furnace) : undefined;
            structures.push({
              tx: st.tx,
              ty: st.ty,
              kind: st.kind as StructureKind,
              rotation: typeof st.rotation === 'number' ? st.rotation : 0,
              isOpen: typeof st.isOpen === 'boolean' ? st.isOpen : false,
              slotted: st.kind === 'monolith_pedestal' || st.kind === 'mine_urn' ? Boolean(st.slotted) : undefined,
              chestSlots,
              furnace,
            });
          }
        }
      }
    }

    if (Array.isArray(parsed.floors)) {
      for (const fl of parsed.floors) {
        if (
          fl &&
          typeof fl.tx === 'number' &&
          typeof fl.ty === 'number' &&
          isFloorKind(fl.kind)
        ) {
          floors.push({ tx: fl.tx, ty: fl.ty, kind: fl.kind });
        }
      }
    }

    const ground: SavedGroundRecord[] = [];
    if (Array.isArray(parsed.ground)) {
      for (const gr of parsed.ground) {
        if (
          gr &&
          typeof gr.tx === 'number' &&
          typeof gr.ty === 'number' &&
          (gr.kind === 'loose_dirt' || gr.kind === 'dirt_path' || gr.kind === 'cleared_meadow')
        ) {
          ground.push({ tx: gr.tx, ty: gr.ty, kind: gr.kind });
        }
      }
    }

    const farms: SavedFarmRecord[] = [];
    if (Array.isArray(parsed.farms)) {
      for (const fp of parsed.farms) {
        if (fp && typeof fp.tx === 'number' && typeof fp.ty === 'number') {
          const validCrop = ALL_CROP_KINDS.includes(fp.cropKind as CropKind)
            ? (fp.cropKind as CropKind)
            : null;
          farms.push({
            tx: fp.tx,
            ty: fp.ty,
            cropKind: validCrop,
            stage: typeof fp.stage === 'number' ? Math.max(0, Math.min(3, fp.stage)) : 0,
            plantedDay: typeof fp.plantedDay === 'number' ? fp.plantedDay : 1,
            lastGrownDay: typeof fp.lastGrownDay === 'number' ? fp.lastGrownDay : 1,
          });
        }
      }
    }

    let wheelbarrows: SavedWheelbarrowRecord[] | undefined;
    if (Array.isArray(parsed.wheelbarrows)) {
      wheelbarrows = [];
      for (let i = 0; i < parsed.wheelbarrows.length; i++) {
        const w = parsed.wheelbarrows[i];
        if (w && typeof w.x === 'number' && typeof w.y === 'number') {
          const slots = Array.isArray(w.slots)
            ? Array.from({ length: WHEELBARROW_SIZE }, (_, idx) => sanitizeSlot(w.slots[idx]))
            : createEmptyWheelbarrowSlots();
          wheelbarrows.push({
            id: typeof w.id === 'string' ? w.id : `wb_${i + 1}`,
            x: w.x,
            y: w.y,
            facingAngle: typeof w.facingAngle === 'number' ? w.facingAngle : Math.PI,
            slots,
          });
        }
      }
    }

    let boats: SavedBoatRecord[] | undefined;
    if (Array.isArray(parsed.boats)) {
      boats = [];
      for (let i = 0; i < parsed.boats.length && boats.length < 24; i++) {
        const b = parsed.boats[i];
        if (b && typeof b.x === 'number' && Number.isFinite(b.x) && typeof b.y === 'number' && Number.isFinite(b.y)) {
          boats.push({
            id: typeof b.id === 'string' && b.id.length > 0 ? b.id : `boat_${i + 1}`,
            x: b.x,
            y: b.y,
            facingAngle: typeof b.facingAngle === 'number' && Number.isFinite(b.facingAngle) ? b.facingAngle : 0,
          });
        }
      }
    }

    let npcs: SavedNpcRecord[] | undefined;
    if (Array.isArray(parsed.npcs)) {
      npcs = [];
      for (const rawNpc of parsed.npcs) {
        if (
          rawNpc &&
          typeof rawNpc.id === 'number' &&
          typeof rawNpc.name === 'string' &&
          rawNpc.name.trim().length > 0 &&
          typeof rawNpc.x === 'number' &&
          Number.isFinite(rawNpc.x) &&
          typeof rawNpc.y === 'number' &&
          Number.isFinite(rawNpc.y)
        ) {
          const hb = rawNpc.homeBounds;
          const validBounds: NpcHouseBounds | null =
            hb &&
            typeof hb.minTx === 'number' &&
            typeof hb.maxTx === 'number' &&
            typeof hb.minTy === 'number' &&
            typeof hb.maxTy === 'number' &&
            typeof hb.centerX === 'number' &&
            typeof hb.centerY === 'number'
              ? {
                  minTx: hb.minTx,
                  maxTx: hb.maxTx,
                  minTy: hb.minTy,
                  maxTy: hb.maxTy,
                  doorTx: typeof hb.doorTx === 'number' ? hb.doorTx : undefined,
                  doorTy: typeof hb.doorTy === 'number' ? hb.doorTy : undefined,
                  centerX: hb.centerX,
                  centerY: hb.centerY,
                }
              : null;
          npcs.push({
            id: Math.max(1, Math.floor(rawNpc.id)),
            role: 'guide',
            name: rawNpc.name.trim().slice(0, 24),
            petrified: Boolean(rawNpc.petrified),
            x: rawNpc.x,
            y: rawNpc.y,
            homeBounds: validBounds,
            appearanceSeed: typeof rawNpc.appearanceSeed === 'number' ? rawNpc.appearanceSeed : 1,
          });
        }
      }
    }

    const mineFloors: SavedMineFloorRecord[] = [];
    if (Array.isArray(parsed.mineFloors)) {
      for (const mf of parsed.mineFloors) {
        if (mf && typeof mf.mineId === 'string' && typeof mf.floor === 'number') {
          const mfStructs: SavedStructureRecord[] = [];
          if (Array.isArray(mf.structures)) {
            for (const st of mf.structures) {
              if (
                st &&
                typeof st.tx === 'number' &&
                typeof st.ty === 'number' &&
                typeof st.kind === 'string' &&
                st.kind in ITEM_DEFINITIONS
              ) {
                const chestSlots =
                  isContainerStructureKind(st.kind as StructureKind) && Array.isArray(st.chestSlots)
                    ? Array.from({ length: CHEST_SIZE }, (_, i) => sanitizeSlot(st.chestSlots![i]))
                    : undefined;
                const furnace = st.kind === 'furnace' ? sanitizeFurnaceState(st.furnace) : undefined;
                mfStructs.push({
                  tx: st.tx,
                  ty: st.ty,
                  kind: st.kind as StructureKind,
                  rotation: typeof st.rotation === 'number' ? st.rotation : 0,
                  isOpen: typeof st.isOpen === 'boolean' ? st.isOpen : false,
                  slotted: st.kind === 'monolith_pedestal' || st.kind === 'mine_urn' ? Boolean(st.slotted) : undefined,
                  chestSlots,
                  furnace,
                });
              }
            }
          }
          const mfFloors: SavedFloorRecord[] = [];
          if (Array.isArray(mf.floors)) {
            for (const fl of mf.floors) {
              if (
                fl &&
                typeof fl.tx === 'number' &&
                typeof fl.ty === 'number' &&
                isFloorKind(fl.kind)
              ) {
                mfFloors.push({ tx: fl.tx, ty: fl.ty, kind: fl.kind });
              }
            }
          }
          const mfWbs: SavedWheelbarrowRecord[] = [];
          if (Array.isArray(mf.wheelbarrows)) {
            for (let i = 0; i < mf.wheelbarrows.length; i++) {
              const w = mf.wheelbarrows[i];
              if (w && typeof w.x === 'number' && typeof w.y === 'number') {
                mfWbs.push({
                  id: typeof w.id === 'string' ? w.id : `wb_m_${i + 1}`,
                  x: w.x,
                  y: w.y,
                  facingAngle: typeof w.facingAngle === 'number' ? w.facingAngle : Math.PI,
                  slots: Array.isArray(w.slots)
                    ? Array.from({ length: WHEELBARROW_SIZE }, (_, idx) => sanitizeSlot(w.slots[idx]))
                    : createEmptyWheelbarrowSlots(),
                });
              }
            }
          }
          mineFloors.push({
            mineId: mf.mineId,
            floor: Math.max(1, Math.min(MAX_MINE_FLOOR, Math.floor(mf.floor))),
            carvedKeys: Array.isArray(mf.carvedKeys) ? mf.carvedKeys.filter((k) => typeof k === 'string') : [],
            depletedKeys: Array.isArray(mf.depletedKeys) ? mf.depletedKeys.filter((k) => typeof k === 'string') : [],
            structures: mfStructs,
            floors: mfFloors,
            wheelbarrows: mfWbs,
          });
        }
      }
    }

    let pets: SavedPetRecord[] | undefined;
    if (Array.isArray(parsed.pets)) {
      pets = [];
      for (let i = 0; i < parsed.pets.length && pets.length < 32; i++) {
        const rawPet = parsed.pets[i];
        if (!rawPet || typeof rawPet.kind !== 'string' || !(rawPet.kind in PET_SPECS)) continue;
        const kind = rawPet.kind as AnimalKind;
        const spec = PET_SPECS[kind];
        const px = typeof rawPet.x === 'number' && Number.isFinite(rawPet.x) ? rawPet.x : 0;
        const py = typeof rawPet.y === 'number' && Number.isFinite(rawPet.y) ? rawPet.y : 12;
        const mode: PetMode =
          rawPet.mode === 'active' || rawPet.mode === 'stay' || rawPet.mode === 'home'
            ? rawPet.mode
            : 'home';
        const zone: ActiveZone = rawPet.zone === 'mine' ? 'mine' : 'surface';
        const bagSlots = Array.from({ length: spec.bagCapacity }, (_, idx) =>
          Array.isArray(rawPet.bagSlots) ? sanitizeSlot(rawPet.bagSlots[idx]) : null,
        );
        pets.push({
          id: typeof rawPet.id === 'string' && rawPet.id.length > 0 ? rawPet.id : `pet_${i + 1}`,
          kind,
          name:
            typeof rawPet.name === 'string' && rawPet.name.trim().length > 0
              ? rawPet.name.trim().slice(0, 22)
              : ANIMAL_SPECS[kind].label,
          x: px,
          y: py,
          hp:
            typeof rawPet.hp === 'number' && Number.isFinite(rawPet.hp)
              ? Math.max(1, Math.min(spec.maxHp, rawPet.hp))
              : spec.maxHp,
          mode,
          zone,
          homeX: typeof rawPet.homeX === 'number' && Number.isFinite(rawPet.homeX) ? rawPet.homeX : px,
          homeY: typeof rawPet.homeY === 'number' && Number.isFinite(rawPet.homeY) ? rawPet.homeY : py,
          variant: typeof rawPet.variant === 'number' && Number.isFinite(rawPet.variant) ? rawPet.variant : 0,
          bagSlots,
          sheared: Boolean(rawPet.sheared),
          shearedDay: typeof rawPet.shearedDay === 'number' && Number.isFinite(rawPet.shearedDay) ? rawPet.shearedDay : 0,
          collarColor:
            typeof rawPet.collarColor === 'string' && rawPet.collarColor.startsWith('#')
              ? rawPet.collarColor
              : PET_COLLAR_PALETTE[i % PET_COLLAR_PALETTE.length] ?? spec.defaultCollar,
        });
      }
    }

    return {
      tileSize: typeof parsed.tileSize === 'number' && Number.isFinite(parsed.tileSize) ? parsed.tileSize : undefined,
      worldSeed:
        typeof parsed.worldSeed === 'number' && Number.isFinite(parsed.worldSeed)
          ? Math.floor(parsed.worldSeed)
          : DEFAULT_WORLD_SEED,
      activeZone: parsed.activeZone === 'mine' ? 'mine' : 'surface',
      activeMineId: typeof parsed.activeMineId === 'string' ? parsed.activeMineId : null,
      mineFloor:
        typeof parsed.mineFloor === 'number'
          ? Math.max(0, Math.min(MAX_MINE_FLOOR, Math.floor(parsed.mineFloor)))
          : 0,
      minePlayerPos:
        parsed.minePlayerPos &&
        typeof parsed.minePlayerPos.x === 'number' &&
        Number.isFinite(parsed.minePlayerPos.x) &&
        typeof parsed.minePlayerPos.y === 'number' &&
        Number.isFinite(parsed.minePlayerPos.y)
          ? { x: parsed.minePlayerPos.x, y: parsed.minePlayerPos.y }
          : undefined,
      surfaceReturnPos:
        parsed.surfaceReturnPos &&
        typeof parsed.surfaceReturnPos.x === 'number' &&
        typeof parsed.surfaceReturnPos.y === 'number'
          ? { x: parsed.surfaceReturnPos.x, y: parsed.surfaceReturnPos.y }
          : { x: 0, y: 12 },
      dayProgress: typeof parsed.dayProgress === 'number' ? parsed.dayProgress : 0.2,
      dayNumber: typeof parsed.dayNumber === 'number' ? Math.max(1, parsed.dayNumber) : 1,
      hp: typeof parsed.hp === 'number' && parsed.hp > 0 ? Math.min(200, parsed.hp) : 100,
      mana:
        typeof parsed.mana === 'number' && Number.isFinite(parsed.mana)
          ? Math.max(0, Math.min(200, parsed.mana))
          : 100,
      hunger: typeof parsed.hunger === 'number' ? Math.max(15, Math.min(100, parsed.hunger)) : 100,
      hotbar,
      backpack,
      accessories,
      equipment,
      structures,
      floors,
      ground,
      farms,
      wheelbarrows,
      attachedWheelbarrowId:
        typeof parsed.attachedWheelbarrowId === 'string' ? parsed.attachedWheelbarrowId : null,
      boats,
      ridingBoatId: typeof parsed.ridingBoatId === 'string' ? parsed.ridingBoatId : null,
      npcs,
      pets,
      mineFloors,
      realizedVillageIds: Array.isArray(parsed.realizedVillageIds)
        ? parsed.realizedVillageIds.filter((id): id is string => typeof id === 'string')
        : [],
      weather: isWeatherValid(parsed.weather) ? parsed.weather : 'clear',
      weatherTimer: typeof parsed.weatherTimer === 'number' && parsed.weatherTimer > 0 ? parsed.weatherTimer : 65,
      monstersDefeated: typeof parsed.monstersDefeated === 'number' ? parsed.monstersDefeated : 0,
      itemsCrafted: typeof parsed.itemsCrafted === 'number' ? parsed.itemsCrafted : 0,
      treesChopped: typeof parsed.treesChopped === 'number' ? parsed.treesChopped : 0,
      discoveredItems: Array.isArray(parsed.discoveredItems)
        ? parsed.discoveredItems.filter((id): id is ItemId => typeof id === 'string' && id in ITEM_DEFINITIONS)
        : undefined,
      unlockedRecipeIds: Array.isArray(parsed.unlockedRecipeIds)
        ? parsed.unlockedRecipeIds.filter((id): id is string => typeof id === 'string')
        : undefined,
      activeBuffs: Array.isArray(parsed.activeBuffs)
        ? parsed.activeBuffs
            .filter(
              (b): b is ActiveBuff =>
                Boolean(b) &&
                ALL_FOOD_BUFF_KINDS.includes(b.kind) &&
                typeof b.remaining === 'number' &&
                b.remaining > 0 &&
                typeof b.duration === 'number' &&
                typeof b.power === 'number' &&
                typeof b.label === 'string',
            )
            .slice(0, 9)
        : undefined,
      smartCursor: typeof parsed.smartCursor === 'boolean' ? parsed.smartCursor : true,
      buildMode: typeof parsed.buildMode === 'boolean' ? parsed.buildMode : false,
      placementRotation:
        typeof parsed.placementRotation === 'number' && Number.isFinite(parsed.placementRotation)
          ? ((Math.floor(parsed.placementRotation) % 4) + 4) % 4
          : 0,
      appliedCharacterId: typeof parsed.appliedCharacterId === 'string' ? parsed.appliedCharacterId : null,
      appliedStarterGearSig:
        typeof parsed.appliedStarterGearSig === 'string' ? parsed.appliedStarterGearSig : undefined,
      firstBossDefeated: Boolean(parsed.firstBossDefeated),
      starterPedestalGranted: Boolean(parsed.starterPedestalGranted),
      brokenPrimordialStones: Array.isArray(parsed.brokenPrimordialStones)
        ? parsed.brokenPrimordialStones.filter(
            (n): n is number =>
              typeof n === 'number' && Number.isInteger(n) && n >= 0 && n < PRIMORDIAL_STONE_COUNT,
          )
        : [],
      primordialStoneDamage: Array.isArray(parsed.primordialStoneDamage)
        ? parsed.primordialStoneDamage.filter(
            (d): d is { index: number; damage: number } =>
              Boolean(d) &&
              typeof d.index === 'number' &&
              Number.isInteger(d.index) &&
              d.index >= 0 &&
              d.index < PRIMORDIAL_STONE_COUNT &&
              typeof d.damage === 'number' &&
              Number.isFinite(d.damage) &&
              d.damage > 0,
          )
        : [],
      readPrimordialStones: Array.isArray(parsed.readPrimordialStones)
        ? parsed.readPrimordialStones.filter(
            (n): n is number =>
              typeof n === 'number' && Number.isInteger(n) && n >= 0 && n < PRIMORDIAL_STONE_COUNT,
          )
        : [],
      underworldStaffGranted: Boolean(parsed.underworldStaffGranted),
    };
  } catch {
    return null;
  }
}

function createStarterWheelbarrow(): WheelbarrowEntity {
  const slots = createEmptyWheelbarrowSlots();
  slots[0] = { itemId: 'torch', count: 2 };
  return {
    id: 'wb_1',
    x: 26,
    y: 14,
    facingAngle: Math.PI,
    slots,
    hitFlash: 0,
  };
}

function findGuideStatueSpawnPos(
  worldSeed: number,
  structuresByTile: Map<string, PlacedStructure>,
  worldGenConfig: WorldGenConfig,
): { x: number; y: number } {
  // Place the 1st petrified statue (the Guide) within natural early exploration distance (~11..18 tiles from camp)
  const baseAngle = ((worldSeed >>> 0) % 360) * (Math.PI / 180);
  for (let radiusTiles = 11; radiusTiles <= 22; radiusTiles += 2) {
    for (let step = 0; step < 16; step++) {
      const ang = baseAngle + (step * Math.PI) / 8;
      const tx = Math.round(Math.cos(ang) * radiusTiles);
      const ty = Math.round(Math.sin(ang) * radiusTiles);
      if (Math.hypot(tx, ty) < 8) continue;
      const wx = tx * TILE_SIZE + TILE_SIZE / 2;
      const wy = ty * TILE_SIZE + TILE_SIZE / 2;
      const tile = getTileInfo(tx, ty, worldSeed, worldGenConfig);
      if (tile.terrain === 'water' || tile.siteReservation) continue;
      if (
        !isPointBlocked(wx, wy, structuresByTile, worldSeed, worldGenConfig) &&
        !isPointBlocked(wx + 8, wy, structuresByTile, worldSeed, worldGenConfig) &&
        !isPointBlocked(wx - 8, wy, structuresByTile, worldSeed, worldGenConfig) &&
        !isPointBlocked(wx, wy + 8, structuresByTile, worldSeed, worldGenConfig)
      ) {
        return { x: wx, y: wy };
      }
    }
  }
  return { x: 11 * TILE_SIZE + TILE_SIZE / 2, y: 4 * TILE_SIZE + TILE_SIZE / 2 };
}

function createInitialGuideNpc(
  worldSeed: number,
  structuresByTile: Map<string, PlacedStructure>,
  worldGenConfig: WorldGenConfig,
): NpcEntity {
  const pos = findGuideStatueSpawnPos(worldSeed, structuresByTile, worldGenConfig);
  return {
    id: 1,
    role: 'guide',
    name: pickGuideRandomName(worldSeed, 0),
    petrified: true,
    x: pos.x,
    y: pos.y,
    vx: 0,
    vy: 0,
    facingAngle: Math.PI / 2,
    walkDistance: 0,
    state: 'petrified',
    stateTimer: 0,
    targetX: pos.x,
    targetY: pos.y,
    homeBounds: null,
    appearanceSeed: (worldSeed ^ 0x47554944) >>> 0,
    unpetrifyFlash: 0,
  };
}

export function createSimulation(savedRaw: string | null = null, worldSeedOverride?: number): GameSimulation {
  const saved = parseSavedData(savedRaw);
  const worldSeed = worldSeedOverride ?? saved?.worldSeed ?? createRandomWorldSeed();
  const startX = 0;
  const startY = 12;

  const structuresByTile = new TileGridMap<PlacedStructure>();
  const floorsByTile = new TileGridMap<PlacedFloor>();
  const groundByTile = new TileGridMap<PlacedGround>();
  const farmPlotsByTile = new TileGridMap<FarmPlot>();

  const savedScale = saved && (!saved.tileSize || saved.tileSize >= 16) ? 2 : 1;

  if (saved) {
    for (const s of saved.structures) {
      const tx = s.tx * savedScale;
      const ty = s.ty * savedScale;
      structuresByTile.set(
        tileKey(tx, ty),
        createStructureEntity(tx, ty, s.kind, {
          rotation: s.rotation,
          isOpen: s.isOpen,
          slotted: s.slotted,
          chestSlots: s.chestSlots,
          furnace: s.furnace,
        }),
      );
    }
    for (const fl of saved.floors) {
      if (savedScale === 2) {
        for (let dy = 0; dy < 2; dy++) {
          for (let dx = 0; dx < 2; dx++) {
            const fx = fl.tx * 2 + dx;
            const fy = fl.ty * 2 + dy;
            floorsByTile.set(tileKey(fx, fy), { tx: fx, ty: fy, kind: fl.kind, hitFlash: 0 });
          }
        }
      } else {
        floorsByTile.set(tileKey(fl.tx, fl.ty), { tx: fl.tx, ty: fl.ty, kind: fl.kind, hitFlash: 0 });
      }
    }
    if (saved.ground) {
      for (const gr of saved.ground) {
        if (savedScale === 2) {
          for (let dy = 0; dy < 2; dy++) {
            for (let dx = 0; dx < 2; dx++) {
              const gx = gr.tx * 2 + dx;
              const gy = gr.ty * 2 + dy;
              groundByTile.set(tileKey(gx, gy), { tx: gx, ty: gy, kind: gr.kind });
            }
          }
        } else {
          groundByTile.set(tileKey(gr.tx, gr.ty), { tx: gr.tx, ty: gr.ty, kind: gr.kind });
        }
      }
    }
    for (const fp of saved.farms) {
      const fx = fp.tx * savedScale;
      const fy = fp.ty * savedScale;
      farmPlotsByTile.set(tileKey(fx, fy), {
        tx: fx,
        ty: fy,
        cropKind: fp.cropKind,
        stage: fp.stage,
        plantedDay: fp.plantedDay,
        lastGrownDay: fp.lastGrownDay,
      });
    }
    if (saved.structures.length === 0 && saved.floors.length === 0 && saved.farms.length === 0) {
      structuresByTile.set(tileKey(-3, -2), createStructureEntity(-3, -2, 'campfire'));
    }
  } else {
    structuresByTile.set(tileKey(-3, -2), createStructureEntity(-3, -2, 'campfire'));
  }

  const particles: ClippingsParticle[] = Array.from({ length: PARTICLE_POOL_SIZE }, () => ({
    active: false,
    x: 0,
    y: 0,
    z: 0,
    vx: 0,
    vy: 0,
    vz: 0,
    life: 0,
    maxLife: 1,
    color: '#6ec454',
    size: 2,
    kind: 'blade',
    grounded: false,
  }));

  const wheelbarrows: WheelbarrowEntity[] = saved?.wheelbarrows
    ? saved.wheelbarrows.map((w) => ({
        id: w.id,
        x: w.x,
        y: w.y,
        facingAngle: w.facingAngle,
        slots: w.slots,
        hitFlash: 0,
      }))
    : [createStarterWheelbarrow()];

  const boats: BoatEntity[] = saved?.boats
    ? saved.boats.map((b) => ({
        id: b.id,
        x: b.x,
        y: b.y,
        facingAngle: b.facingAngle,
        hitFlash: 0,
      }))
    : [];
  let maxBoatNum = 0;
  for (const b of boats) {
    const m = /^boat_(\d+)$/.exec(b.id);
    if (m) maxBoatNum = Math.max(maxBoatNum, Number(m[1]));
  }

  const drops: WorldDrop[] = Array.from({ length: DROP_POOL_SIZE }, () => ({
    active: false,
    x: 0,
    y: 0,
    z: 0,
    vx: 0,
    vy: 0,
    vz: 0,
    itemId: 'wood',
    count: 1,
    age: 0,
    pickupDelay: 0,
    bobPhase: 0,
  }));

  const callouts: FloatingCallout[] = Array.from({ length: CALLOUT_POOL_SIZE }, () => ({
    active: false,
    x: 0,
    y: 0,
    vy: 0,
    text: '',
    color: '#fff6b3',
    life: 0,
    maxLife: 1,
  }));

  const monsters: MonsterEntity[] = Array.from({ length: MONSTER_POOL_SIZE }, (_, i) => ({
    active: false,
    id: i + 1,
    kind: 'slime',
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    facingAngle: 0,
    hp: 30,
    maxHp: 30,
    damageScale: 1,
    state: 'wander',
    stateTimer: 0,
    hitFlash: 0,
    invulnTimer: 0,
    shieldTimer: 0,
    dyingTimer: 0,
    stunTimer: 0,
    poisonTimer: 0,
    poisonTickTimer: 0,
    burnTimer: 0,
    burnTickTimer: 0,
    slowTimer: 0,
    dayDespawnTimer: 0,
    alerted: true,
    attackAngle: 0,
    variant: i % 2 === 0 ? 1 : -1,
    wanderAngle: 0,
    animPhase: i * 0.9,
    walkCycle: i * 0.7,
    hopZ: 0,
    hopVz: 0,
  }));

  const enemyProjectiles: EnemyProjectile[] = Array.from(
    { length: ENEMY_PROJECTILE_POOL_SIZE },
    () => ({
      active: false,
      kind: 'wisp_orb',
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      damage: 16,
      life: 0,
      maxLife: 1.5,
      color: '#d99bff',
    }),
  );

  const playerProjectiles: PlayerProjectile[] = Array.from(
    { length: PLAYER_PROJECTILE_POOL_SIZE },
    () => ({
      active: false,
      kind: 'arrow',
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      angle: 0,
      damage: 20,
      life: 0,
      maxLife: 0.95,
      color: '#d9b573',
      pierceLeft: 0,
      knockback: 75,
      hitIds: [],
    }),
  );

  const webPatches: WebPatch[] = Array.from({ length: WEB_PATCH_POOL_SIZE }, () => ({
    active: false,
    x: 0,
    y: 0,
    life: 0,
    maxLife: 6.5,
    radius: 10,
  }));

  const animals: AnimalEntity[] = Array.from({ length: ANIMAL_POOL_SIZE }, (_, i) => ({
    active: false,
    id: i + 1,
    kind: 'rabbit',
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    facingAngle: 0,
    hp: 14,
    maxHp: 14,
    state: 'idle',
    stateTimer: 0,
    hitFlash: 0,
    invulnTimer: 0,
    walkCycle: 0,
    hopZ: 0,
    hopVz: 0,
    grazeAmount: 0,
    tailPhase: 0,
    variant: 0,
    sheared: false,
    shearedDay: 0,
    eggTimer: 24,
    provoked: false,
  }));

  const microCritters: MicroCritter[] = Array.from({ length: CRITTER_POOL_SIZE }, (_, i) => ({
    active: false,
    id: i + 1,
    kind: 'butterfly',
    x: 0,
    y: 0,
    z: 4,
    vx: 0,
    vy: 0,
    vz: 0,
    state: 'fly',
    phase: i * 0.7,
    color: '#ffe869',
    life: 0,
  }));

  const ambientPollen = Array.from({ length: 34 }, (_, idx) => ({
    x: (idx * 41) % WORLD_WIDTH,
    y: (idx * 53) % WORLD_HEIGHT,
    speedX: 3 + (idx % 4) * 1.1,
    speedY: -1.4 + (idx % 3) * 1.4,
    phase: idx * 0.7,
    size: idx % 4 === 0 ? 2 : 1,
  }));

  const mineFloors = new Map<string, MineFloorRuntime>();
  if (saved?.mineFloors) {
    for (const mf of saved.mineFloors) {
      const layout = generateMineLayout(worldSeed, mf.mineId, mf.floor);
      const carvedSoftRocks = new TileCoordSet(mf.carvedKeys);
      const softRocksByTile = new TileGridMap<MineSoftRock>();
      for (const [k, sr] of layout.initialSoftRocks) {
        if (!carvedSoftRocks.has(k)) softRocksByTile.set(k, { ...sr });
      }
      const depletedStoneKeys = new TileCoordSet(mf.depletedKeys);
      const mStones = new TileGridMap<StoneEntity | null>();
      for (const [k, st] of layout.initialStones) {
        mStones.set(k, { ...st, depleted: depletedStoneKeys.has(k) });
      }
      const mStructs = new TileGridMap<PlacedStructure>();
      for (const s of mf.structures) {
        const tx = s.tx * savedScale;
        const ty = s.ty * savedScale;
        mStructs.setAt(
          tx,
          ty,
          createStructureEntity(tx, ty, s.kind, {
            rotation: s.rotation,
            isOpen: s.isOpen,
            slotted: s.slotted,
            chestSlots: s.chestSlots,
            furnace: s.furnace,
          }),
        );
      }
      const mFloors = new TileGridMap<PlacedFloor>();
      for (const fl of mf.floors) {
        const fx = fl.tx * savedScale;
        const fy = fl.ty * savedScale;
        mFloors.setAt(fx, fy, { tx: fx, ty: fy, kind: fl.kind, hitFlash: 0 });
      }
      const mWbs: WheelbarrowEntity[] = mf.wheelbarrows.map((w) => ({
        id: w.id,
        x: w.x,
        y: w.y,
        facingAngle: w.facingAngle,
        slots: w.slots,
        hitFlash: 0,
      }));
      const mTufts = new TileGridMap<GrassTuft[]>();
      for (const [k, m] of layout.initialMushrooms) {
        mTufts.set(k, [{ ...m }]);
      }
      mineFloors.set(`${mf.mineId}:${mf.floor}`, {
        mineId: mf.mineId,
        floor: mf.floor,
        layout,
        carvedSoftRocks,
        softRocksByTile,
        depletedStoneKeys,
        tuftsByTile: mTufts,
        stonesByTile: mStones,
        floorsByTile: mFloors,
        structuresByTile: mStructs,
        wheelbarrows: mWbs,
      });
    }
  }

  const npcs: NpcEntity[] =
    saved?.npcs && saved.npcs.length > 0
      ? saved.npcs.map((n) => ({
          id: n.id,
          role: n.role,
          name: n.name,
          petrified: n.petrified,
          x: n.x,
          y: n.y,
          vx: 0,
          vy: 0,
          facingAngle: Math.PI / 2,
          walkDistance: 0,
          state: n.petrified ? 'petrified' : 'idle',
          stateTimer: n.petrified ? 0 : 1.1,
          targetX: n.x,
          targetY: n.y,
          homeBounds: n.homeBounds ? { ...n.homeBounds } : null,
          appearanceSeed: n.appearanceSeed,
          unpetrifyFlash: 0,
        }))
      : [createInitialGuideNpc(worldSeed, structuresByTile, DEFAULT_WORLD_GEN_CONFIG)];

  const pets: PetEntity[] = (saved?.pets ?? []).map((rp, idx) => {
    const spec = PET_SPECS[rp.kind];
    return {
      id: rp.id,
      kind: rp.kind,
      name: rp.name,
      x: rp.x,
      y: rp.y,
      vx: 0,
      vy: 0,
      facingAngle: 0,
      hp: rp.hp,
      maxHp: spec.maxHp,
      mode: rp.mode,
      zone: rp.zone,
      homeX: rp.homeX,
      homeY: rp.homeY,
      variant: rp.variant,
      walkCycle: 0,
      hopZ: 0,
      hopVz: 0,
      tailPhase: idx * 1.1,
      hitFlash: 0,
      invulnTimer: 0,
      attackCooldown: 0,
      knockedOutTimer: 0,
      lungeTimer: 0,
      lungeTargetId: null,
      bagSlots: rp.bagSlots.map((s) => (s ? { ...s } : null)),
      sheared: rp.sheared,
      shearedDay: rp.shearedDay,
      eggTimer: rp.kind === 'chicken' ? 28 : 0,
      collarColor: rp.collarColor,
    };
  });
  let maxPetNum = 0;
  for (const pet of pets) {
    const m = /^pet_(\d+)$/.exec(pet.id);
    if (m) maxPetNum = Math.max(maxPetNum, Number(m[1]));
  }

  const sim: GameSimulation = {
    worldSeed,
    worldGenConfig: {
      enabledSiteKinds: [...DEFAULT_WORLD_GEN_CONFIG.enabledSiteKinds],
    },
    activeZone: 'surface',
    activeMineId: null,
    mineFloor: 0,
    surfaceReturnPos: saved?.surfaceReturnPos ?? { x: startX, y: startY },
    activeMineLayout: null,
    carvedSoftRocks: new Set<string>(),
    softRocksByTile: new Map<string, MineSoftRock>(),
    depletedMineStoneKeys: new Set<string>(),
    surfaceSnapshot: null,
    mineFloors,
    realizedVillageIds: new Set<string>(saved?.realizedVillageIds ?? []),
    villageRoofsById: new Map<string, VillageRoof>(),
    lastAnnouncedSiteId: null,
    time: 0,
    dayProgress: saved ? saved.dayProgress : 0.2,
    dayNumber: saved ? saved.dayNumber : 1,
    cameraX: startX - WORLD_WIDTH / 2,
    cameraY: startY - 28 - WORLD_HEIGHT / 2,
    player: {
      x: startX,
      y: startY,
      vx: 0,
      vy: 0,
      facingAngle: 0,
      walkDistance: 0,
      squashX: 1,
      squashY: 1,
      hp: saved ? saved.hp : 100,
      maxHp: 100,
      mana: saved?.mana ?? 100,
      maxMana: 100,
      hunger: saved ? saved.hunger : 100,
      maxHunger: 100,
      invulnTimer: 0,
      activeHotbarIndex: 0,
      hotbar: saved ? saved.hotbar : createStarterHotbar(),
      backpack: saved ? saved.backpack : createEmptyBackpack(),
      accessories: saved?.accessories ? saved.accessories : createEmptyAccessorySlots(),
      equipment: saved?.equipment ? saved.equipment : createEmptyEquipmentSlots(),
      swingPhase: 'idle',
      swingTimer: 0,
      swingPhaseDuration: 0,
      swingQueued: false,
      swingHitIds: new Set<string>(),
      swingSerial: 0,
      swingItemId: null,
      dashTimer: 0,
      dashCooldown: 0,
      dashDuration: 0.15,
      dashDirX: 1,
      dashDirY: 0,
      activeBuffs: saved?.activeBuffs ? saved.activeBuffs.map((b) => ({ ...b })) : [],
      hitFlash: 0,
      slowTimer: 0,
    },
    playerAppearance: { ...createDefaultCharacter().appearance },
    appliedCharacterId: saved?.appliedCharacterId ?? null,
    appliedStarterGearSig: saved?.appliedStarterGearSig ?? '',
    inventoryOpen: false,
    openChestKey: null,
    openFurnaceKey: null,
    openWorkbenchKey: null,
    openGuideNpcId: null,
    openPetId: null,
    openPrimordialStoneIndex: null,
    gameOver: false,
    monstersDefeated: saved ? saved.monstersDefeated : 0,
    itemsCrafted: saved ? saved.itemsCrafted : 0,
    treesChopped: saved ? saved.treesChopped : 0,
    tuftsByTile: new TileGridMap<GrassTuft[]>(),
    treesByTile: new TileGridMap<TreeEntity | null>(),
    stonesByTile: new TileGridMap<StoneEntity | null>(),
    floorsByTile,
    groundByTile,
    generatedSurfaceTiles: new TileCoordSet(),
    farmPlotsByTile,
    structuresByTile,
    wheelbarrows,
    attachedWheelbarrowId: saved?.attachedWheelbarrowId ?? null,
    nextWheelbarrowId: wheelbarrows.length + 2,
    boats,
    ridingBoatId: null,
    nextBoatId: Math.max(boats.length + 1, maxBoatNum + 1),
    boatWakeTimer: 0,
    npcs,
    tetherTarget: null,
    npcHouseCheckTimer: 0.25,
    monsters,
    enemyProjectiles,
    playerProjectiles,
    webPatches,
    nextMonsterId: 100,
    monsterSpawnTimer: 2,
    animals,
    nextAnimalId: 100,
    animalSpawnTimer: 1.5,
    pets,
    nextPetId: maxPetNum + 1,
    microCritters,
    nextCritterId: 100,
    critterSpawnTimer: 0.5,
    weather: saved?.weather ?? 'clear',
    weatherTimer: saved?.weatherTimer ?? 65,
    harvestedBeehiveDays: new Map<string, number>(),
    fishing: null,
    drops,
    dropCursor: 0,
    particles,
    particleCursor: 0,
    callouts,
    calloutCursor: 0,
    ambientPollen,
    stepSoundAccum: 0,
    hungerDrainAccum: 0,
    emberAccum: 0,
    terrainCacheVersion: 1,
    dirtyTerrainTiles: [],
    flashingSoftRocks: new Set<MineSoftRock>(),
    lastStreamTx: 999999,
    lastStreamTy: 999999,
    lastStreamZone: 'surface',
    hitStopTimer: 0,
    sleepTransitionTimer: 0,
    sleepWakeCallout: null,
    screenShakeTimer: 0,
    screenShakeDuration: 0.14,
    screenShakeIntensity: 0,
    dashAfterimages: Array.from({ length: 8 }, () => ({
      active: false,
      x: 0,
      y: 0,
      facingAngle: 0,
      life: 0,
      maxLife: 0.18,
    })),
    dashAfterimageCursor: 0,
    dashTrailAccum: 0,
    discoveredItems: new Set<ItemId>(saved?.discoveredItems ?? ['wood', 'fiber', 'berry']),
    unlockedRecipeIds: new Set<string>(saved?.unlockedRecipeIds ?? []),
    recentRecipeUnlock: null,
    pendingRecipeUnlockSound: false,
    pickupComboCount: 0,
    pickupComboTimer: 0,
    hitComboCount: 0,
    hitComboTimer: 0,
    smartCursor: saved?.smartCursor ?? true,
    buildMode: saved?.buildMode ?? false,
    buildEraseMode: false,
    placementRotation: saved?.placementRotation ?? 0,
    buildGuide: [],
    buildGuideStrokeSizes: [],
    buildDragPreview: [],
    buildQueueTimer: 0,
    buildHoldTimer: 0,
    lastHoldBuiltKey: null,
    bossSummon: null,
    firstBossDefeated: Boolean(saved?.firstBossDefeated),
    starterPedestalGranted: true,
    pendingBossSummonSound: false,
    brokenPrimordialStones: new Set<number>(saved?.brokenPrimordialStones ?? []),
    primordialStoneDamage: new Map<number, number>(
      (saved?.primordialStoneDamage ?? []).map((d) => [d.index, d.damage]),
    ),
    readPrimordialStones: new Set<number>(saved?.readPrimordialStones ?? []),
    underworldStaffGranted: Boolean(saved?.underworldStaffGranted),
    starveCueTimer: 0,
  };

  if (saved && !saved.starterPedestalGranted) {
    const hasPedestalInCarry =
      sim.player.hotbar.some((s) => s?.itemId === 'monolith_pedestal') ||
      sim.player.backpack.some((s) => s?.itemId === 'monolith_pedestal') ||
      sim.wheelbarrows.some((wb) => wb.slots.some((s) => s?.itemId === 'monolith_pedestal'));
    if (!hasPedestalInCarry) {
      const attachedSlots = getAttachedWheelbarrow(sim)?.slots ?? [];
      const added = addItemToInventory(
        sim.player.hotbar,
        sim.player.backpack,
        'monolith_pedestal',
        1,
        attachedSlots,
      );
      if (added === 0) {
        let putInWb = false;
        for (const wb of sim.wheelbarrows) {
          const emptyIdx = wb.slots.findIndex((s) => s === null);
          if (emptyIdx !== -1) {
            wb.slots[emptyIdx] = { itemId: 'monolith_pedestal', count: 1 };
            putInWb = true;
            break;
          }
        }
        if (!putInWb) {
          spawnWorldDrop(sim, sim.player.x, sim.player.y, 'monolith_pedestal', 1, 0);
        }
      }
    }
  }

  syncPlayerMaxHp(sim);
  syncDiscoveredFromCarry(sim, undefined, true);

  if (saved?.activeZone === 'mine' && saved.activeMineId && saved.mineFloor && saved.mineFloor >= 1) {
    activateMineFloor(sim, saved.activeMineId, saved.mineFloor);
    if (saved.minePlayerPos && !isSimPointBlocked(sim, saved.minePlayerPos.x, saved.minePlayerPos.y)) {
      sim.player.x = saved.minePlayerPos.x;
      sim.player.y = saved.minePlayerPos.y;
      sim.cameraX = sim.player.x - WORLD_WIDTH / 2;
      sim.cameraY = sim.player.y - WORLD_HEIGHT / 2;
      placeTowedWheelbarrowNearPlayer(sim, getAttachedWheelbarrow(sim));
      syncActivePetsZoneAndPos(sim);
      ensureVisibleTiles(sim, true);
    }
    if (sim.attachedWheelbarrowId && !sim.wheelbarrows.some((w) => w.id === sim.attachedWheelbarrowId)) {
      sim.attachedWheelbarrowId = null;
    }
  } else {
    if (sim.attachedWheelbarrowId && !sim.wheelbarrows.some((w) => w.id === sim.attachedWheelbarrowId)) {
      sim.attachedWheelbarrowId = null;
    }
    if (saved?.ridingBoatId) {
      const savedBoat = sim.boats.find((b) => b.id === saved.ridingBoatId);
      if (savedBoat && !isSimBoatPointBlocked(sim, savedBoat.x, savedBoat.y)) {
        sim.ridingBoatId = savedBoat.id;
        sim.player.x = savedBoat.x;
        sim.player.y = savedBoat.y;
        sim.cameraX = savedBoat.x - WORLD_WIDTH / 2;
        sim.cameraY = savedBoat.y - 28 - WORLD_HEIGHT / 2;
      }
    }
    ensureVisibleTiles(sim);
    seedInitialWildlifeAroundPlayer(sim);
  }

  return sim;
}

export function resetSurvivalWorld(sim: GameSimulation, worldSeedOverride?: number): void {
  sim.worldSeed = worldSeedOverride ?? createRandomWorldSeed();
  sim.activeZone = 'surface';
  sim.activeMineId = null;
  sim.mineFloor = 0;
  sim.surfaceReturnPos = { x: 0, y: 12 };
  sim.activeMineLayout = null;
  sim.carvedSoftRocks = new TileCoordSet();
  sim.softRocksByTile = new TileGridMap<MineSoftRock>();
  sim.flashingSoftRocks?.clear();
  sim.depletedMineStoneKeys = new TileCoordSet();
  sim.surfaceSnapshot = null;
  sim.mineFloors.clear();
  sim.realizedVillageIds.clear();
  sim.villageRoofsById.clear();
  sim.time = 0;
  sim.dayProgress = 0.2;
  sim.dayNumber = 1;
  sim.weather = 'clear';
  sim.weatherTimer = 65;
  sim.harvestedBeehiveDays.clear();
  sim.fishing = null;
  sim.inventoryOpen = false;
  sim.openChestKey = null;
  sim.openFurnaceKey = null;
  sim.openWorkbenchKey = null;
  sim.openGuideNpcId = null;
  sim.openPetId = null;
  sim.openPrimordialStoneIndex = null;
  sim.gameOver = false;
  sim.monstersDefeated = 0;
  sim.itemsCrafted = 0;
  sim.treesChopped = 0;
  sim.tuftsByTile.clear();
  sim.treesByTile.clear();
  sim.stonesByTile.clear();
  sim.floorsByTile.clear();
  sim.groundByTile.clear();
  sim.generatedSurfaceTiles.clear();
  sim.farmPlotsByTile.clear();
  sim.structuresByTile.clear();
  sim._hudCache = undefined;
  sim.structuresByTile.set(tileKey(-3, -2), createStructureEntity(-3, -2, 'campfire'));
  sim.wheelbarrows = [createStarterWheelbarrow()];
  sim.attachedWheelbarrowId = null;
  sim.nextWheelbarrowId = 3;
  sim.boats = [];
  sim.ridingBoatId = null;
  sim.nextBoatId = 1;
  sim.boatWakeTimer = 0;
  sim.tetherTarget = null;
  sim.npcHouseCheckTimer = 0.25;
  sim.npcs = [createInitialGuideNpc(sim.worldSeed, sim.structuresByTile, sim.worldGenConfig)];
  sim.pets = [];
  sim.nextPetId = 1;

  for (const m of sim.monsters) {
    m.active = false;
    m.dyingTimer = 0;
    m.shieldTimer = 0;
    m.stunTimer = 0;
    m.poisonTimer = 0;
    m.poisonTickTimer = 0;
    m.burnTimer = 0;
    m.burnTickTimer = 0;
    m.slowTimer = 0;
    m.dayDespawnTimer = 0;
    m.hopZ = 0;
    m.hopVz = 0;
    m.homeSiteId = undefined;
  }
  for (const ep of sim.enemyProjectiles) ep.active = false;
  for (const pp of sim.playerProjectiles) pp.active = false;
  for (const wp of sim.webPatches) wp.active = false;
  for (const a of sim.animals) a.active = false;
  for (const c of sim.microCritters) c.active = false;
  for (const d of sim.drops) d.active = false;
  for (const p of sim.particles) p.active = false;
  for (const c of sim.callouts) c.active = false;
  for (const g of sim.dashAfterimages) g.active = false;

  sim.player.x = 0;
  sim.player.y = 12;
  sim.player.vx = 0;
  sim.player.vy = 0;
  sim.player.facingAngle = 0;
  sim.player.maxHp = 100;
  sim.player.hp = 100;
  sim.player.maxMana = 100;
  sim.player.mana = 100;
  sim.player.hunger = 100;
  sim.player.invulnTimer = 0;
  sim.player.activeHotbarIndex = 0;
  sim.player.hotbar = createStarterHotbar();
  sim.player.backpack = createEmptyBackpack();
  sim.player.accessories = createEmptyAccessorySlots();
  sim.player.equipment = createEmptyEquipmentSlots();
  sim.player.swingPhase = 'idle';
  sim.player.swingTimer = 0;
  sim.player.swingQueued = false;
  sim.player.swingHitIds.clear();
  sim.player.dashTimer = 0;
  sim.player.dashCooldown = 0;
  sim.player.activeBuffs = [];
  sim.player.hitFlash = 0;
  sim.player.slowTimer = 0;

  sim.hitStopTimer = 0;
  sim.screenShakeTimer = 0;
  sim.screenShakeIntensity = 0;
  sim.discoveredItems = new Set<ItemId>(['wood', 'fiber', 'berry']);
  sim.unlockedRecipeIds = new Set<string>();
  sim._hudStructCache = undefined;
  sim._startersSynced = false;
  sim._discoveredViaFn = undefined;
  sim.recentRecipeUnlock = null;
  sim.pendingRecipeUnlockSound = false;
  sim.pickupComboCount = 0;
  sim.pickupComboTimer = 0;
  sim.hitComboCount = 0;
  sim.hitComboTimer = 0;
  sim.smartCursor = true;
  sim.buildMode = false;
  sim.buildEraseMode = false;
  sim.placementRotation = 0;
  sim.appliedCharacterId = null;
  sim.appliedStarterGearSig = '';
  sim.buildGuide = [];
  sim.buildGuideStrokeSizes = [];
  sim.buildDragPreview = [];
  sim.buildQueueTimer = 0;
  sim.buildHoldTimer = 0;
  sim.lastHoldBuiltKey = null;
  sim.bossSummon = null;
  sim.firstBossDefeated = false;
  sim.starterPedestalGranted = true;
  sim.pendingBossSummonSound = false;
  sim.brokenPrimordialStones.clear();
  sim.primordialStoneDamage.clear();
  sim.readPrimordialStones.clear();
  sim.underworldStaffGranted = false;
  sim.starveCueTimer = 0;
  sim.dirtyTerrainTiles = [];
  syncDiscoveredFromCarry(sim, undefined, true);

  sim.cameraX = sim.player.x - WORLD_WIDTH / 2;
  sim.cameraY = sim.player.y - 28 - WORLD_HEIGHT / 2;
  sim.terrainCacheVersion += 1;
  sim.lastStreamTx = 999999;
  sim.lastStreamTy = 999999;
  ensureVisibleTiles(sim, true);
  seedInitialWildlifeAroundPlayer(sim);
}

export function applyCharacterProfileToSimulation(
  sim: GameSimulation,
  profile: CharacterProfile,
  options?: { forceStarterGear?: boolean },
): boolean {
  sim.playerAppearance = { ...profile.appearance };
  const normGear = normalizeCharacterStarterGear(profile.starterGear);
  const nextSig = getStarterGearSignature(normGear);

  const shouldApplyGear = (() => {
    if (options?.forceStarterGear) return true;
    if (sim.appliedCharacterId === null) {
      // On legacy saves without appliedCharacterId, only overwrite equipment if character actually chose starter gear
      return !isStarterGearEmpty(normGear);
    }
    return sim.appliedCharacterId !== profile.id || sim.appliedStarterGearSig !== nextSig;
  })();

  sim.appliedCharacterId = profile.id;
  sim.appliedStarterGearSig = nextSig;

  if (!shouldApplyGear) {
    return false;
  }

  const { equipment, accessories } = starterGearToSlots(normGear);
  sim.player.equipment = equipment;
  sim.player.accessories = accessories;
  syncPlayerMaxHp(sim);
  syncDiscoveredFromCarry(sim, undefined, true);
  return true;
}

export function respawnPlayerAtCamp(sim: GameSimulation): void {
  if (sim.activeZone === 'mine') {
    exitMineToSurface(sim);
  }
  sim.gameOver = false;
  sim.inventoryOpen = false;
  sim.openChestKey = null;
  sim.openFurnaceKey = null;
  sim.openWorkbenchKey = null;
  sim.openGuideNpcId = null;
  sim.openPetId = null;
  sim.openPrimordialStoneIndex = null;
  sim.tetherTarget = null;
  sim.ridingBoatId = null;
  sim.player.x = 0;
  sim.player.y = 12;
  sim.player.vx = 0;
  sim.player.vy = 0;
  sim.player.hp = sim.player.maxHp;
  sim.player.mana = sim.player.maxMana;
  sim.player.hunger = Math.max(70, sim.player.hunger);
  sim.player.invulnTimer = 1.5;
  sim.player.swingPhase = 'idle';
  sim.player.dashTimer = 0;
  sim.player.dashCooldown = 0;
  sim.player.hitFlash = 0;
  sim.player.slowTimer = 0;
  for (const ep of sim.enemyProjectiles) ep.active = false;
  for (const pp of sim.playerProjectiles) pp.active = false;
  for (const wp of sim.webPatches) wp.active = false;
  const attached = getAttachedWheelbarrow(sim);
  if (attached) {
    attached.x = 16;
    attached.y = 14;
  }
  for (const pet of sim.pets) {
    if (pet.mode === 'active') {
      pet.knockedOutTimer = 0;
      pet.hp = Math.max(pet.hp, Math.round(pet.maxHp * 0.65));
    }
  }
  syncActivePetsZoneAndPos(sim);
  for (const m of sim.monsters) {
    if (m.active && Math.hypot(m.x, m.y) < 120) {
      m.active = false;
    }
  }
  sim.cameraX = sim.player.x - WORLD_WIDTH / 2;
  sim.cameraY = sim.player.y - WORLD_HEIGHT / 2;
  ensureVisibleTiles(sim, true);
  spawnParticleBurst(sim, sim.player.x, sim.player.y, 14, '#ffe985', 'spark');
}

export function selectHotbarSlot(sim: GameSimulation, index: number): void {
  if (index >= 0 && index < HOTBAR_SIZE) {
    sim.player.activeHotbarIndex = index;
  }
}

export function getAttachedWheelbarrow(sim: GameSimulation): WheelbarrowEntity | null {
  if (!sim.attachedWheelbarrowId) return null;
  return sim.wheelbarrows.find((w) => w.id === sim.attachedWheelbarrowId) ?? null;
}

export function getAccessibleWheelbarrow(sim: GameSimulation): WheelbarrowEntity | null {
  const attached = getAttachedWheelbarrow(sim);
  if (attached) return attached;
  let best: WheelbarrowEntity | null = null;
  let bestDist = 52;
  for (const wb of sim.wheelbarrows) {
    const d = Math.hypot(wb.x - sim.player.x, wb.y - sim.player.y);
    if (d <= bestDist) {
      bestDist = d;
      best = wb;
    }
  }
  return best;
}

function canFitItemInCarryOrCart(sim: GameSimulation, itemId: ItemId): boolean {
  const maxStack = ITEM_DEFINITIONS[itemId].maxStack;
  for (const s of sim.player.hotbar) {
    if (!s) return true;
    if (s.itemId === itemId && s.count < maxStack) return true;
  }
  for (const s of sim.player.backpack) {
    if (!s) return true;
    if (s.itemId === itemId && s.count < maxStack) return true;
  }
  const wb = getAttachedWheelbarrow(sim);
  if (wb) {
    for (const s of wb.slots) {
      if (!s) return true;
      if (s.itemId === itemId && s.count < maxStack) return true;
    }
  }
  return false;
}

export function syncPlayerMaxHp(sim: GameSimulation): void {
  const prevMax = sim.player.maxHp;
  const bonuses = computeTotalGearBonuses(sim.player.equipment, sim.player.accessories);
  const nextMax = 100 + bonuses.bonusMaxHp;
  sim.player.maxHp = nextMax;
  if (nextMax > prevMax) {
    sim.player.hp = Math.min(nextMax, sim.player.hp + (nextMax - prevMax));
  } else if (sim.player.hp > nextMax) {
    sim.player.hp = nextMax;
  }
}

function getSlotArrayByArea(
  sim: GameSimulation,
  area: SlotArea,
): Array<InventorySlot | null> | null {
  if (area === 'hotbar') return sim.player.hotbar;
  if (area === 'backpack') return sim.player.backpack;
  if (area === 'accessories') return sim.player.accessories;
  if (area === 'equipment') return sim.player.equipment;
  return getAccessibleWheelbarrow(sim)?.slots ?? null;
}

export function swapSlots(
  sim: GameSimulation,
  fromArea: SlotArea,
  fromIndex: number,
  toArea: SlotArea,
  toIndex: number,
): boolean {
  const fromArr = getSlotArrayByArea(sim, fromArea);
  const toArr = getSlotArrayByArea(sim, toArea);
  if (!fromArr || !toArr) return false;
  if (fromIndex < 0 || fromIndex >= fromArr.length || toIndex < 0 || toIndex >= toArr.length) return false;
  if (fromArea === toArea && fromIndex === toIndex) return true;

  const src = fromArr[fromIndex];
  const dst = toArr[toIndex];

  if (toArea === 'accessories' && src) {
    if (ITEM_DEFINITIONS[src.itemId].category !== 'accessory') {
      spawnCallout(sim, sim.player.x, sim.player.y - 16, 'Solo accesorios', '#ffd285');
      return false;
    }
    const alreadyEquipped = sim.player.accessories.some(
      (s, idx) => idx !== toIndex && !(fromArea === 'accessories' && idx === fromIndex) && s?.itemId === src.itemId,
    );
    if (alreadyEquipped) {
      spawnCallout(sim, sim.player.x, sim.player.y - 16, 'Ya equipado', '#ffd285');
      return false;
    }
  }
  if (fromArea === 'accessories' && dst) {
    if (ITEM_DEFINITIONS[dst.itemId].category !== 'accessory') {
      spawnCallout(sim, sim.player.x, sim.player.y - 16, 'Solo accesorios', '#ffd285');
      return false;
    }
    const alreadyEquipped = sim.player.accessories.some(
      (s, idx) => idx !== fromIndex && !(toArea === 'accessories' && idx === toIndex) && s?.itemId === dst.itemId,
    );
    if (alreadyEquipped) {
      spawnCallout(sim, sim.player.x, sim.player.y - 16, 'Ya equipado', '#ffd285');
      return false;
    }
  }

  if (toArea === 'equipment' && src) {
    const def = ITEM_DEFINITIONS[src.itemId];
    const targetKind = EQUIPMENT_SLOT_ORDER[toIndex];
    if (def.category !== 'clothing' || def.equipSlot !== targetKind) {
      spawnCallout(sim, sim.player.x, sim.player.y - 16, 'Prenda incompatible', '#ffd285');
      return false;
    }
  }
  if (fromArea === 'equipment' && dst) {
    const def = ITEM_DEFINITIONS[dst.itemId];
    const sourceKind = EQUIPMENT_SLOT_ORDER[fromIndex];
    if (def.category !== 'clothing' || def.equipSlot !== sourceKind) {
      spawnCallout(sim, sim.player.x, sim.player.y - 16, 'Prenda incompatible', '#ffd285');
      return false;
    }
  }

  if (src && dst && src.itemId === dst.itemId) {
    const maxStack = ITEM_DEFINITIONS[src.itemId].maxStack;
    if (dst.count < maxStack) {
      const move = Math.min(src.count, maxStack - dst.count);
      dst.count += move;
      src.count -= move;
      if (src.count <= 0) fromArr[fromIndex] = null;
      syncPlayerMaxHp(sim);
      return true;
    }
  }

  fromArr[fromIndex] = dst;
  toArr[toIndex] = src;
  syncPlayerMaxHp(sim);
  return true;
}

export function equipAccessoryFromSlot(
  sim: GameSimulation,
  fromArea: CarryArea,
  fromIndex: number,
  targetAccessoryIndex?: number,
): boolean {
  const fromArr = getSlotArrayByArea(sim, fromArea);
  if (!fromArr || fromIndex < 0 || fromIndex >= fromArr.length) return false;
  const src = fromArr[fromIndex];
  if (!src || ITEM_DEFINITIONS[src.itemId].category !== 'accessory') return false;

  const dupIdx = sim.player.accessories.findIndex((s) => s?.itemId === src.itemId);
  if (dupIdx >= 0 && dupIdx !== targetAccessoryIndex) {
    spawnCallout(sim, sim.player.x, sim.player.y - 16, 'Ya equipado', '#ffd285');
    return false;
  }

  const freeIdx = sim.player.accessories.findIndex((s) => s === null);
  const targetIdx =
    typeof targetAccessoryIndex === 'number' &&
    targetAccessoryIndex >= 0 &&
    targetAccessoryIndex < sim.player.accessories.length
      ? targetAccessoryIndex
      : freeIdx >= 0
        ? freeIdx
        : 0;
  return swapSlots(sim, fromArea, fromIndex, 'accessories', targetIdx);
}

export function unequipAccessorySlot(sim: GameSimulation, accessoryIndex: number): boolean {
  if (accessoryIndex < 0 || accessoryIndex >= sim.player.accessories.length) return false;
  const slot = sim.player.accessories[accessoryIndex];
  if (!slot) return false;
  const wbSlots = getAccessibleWheelbarrow(sim)?.slots ?? [];
  const added = addItemToInventory(sim.player.hotbar, sim.player.backpack, slot.itemId, 1, wbSlots);
  if (added <= 0) {
    spawnCallout(sim, sim.player.x, sim.player.y - 16, 'Inventario lleno', '#ffb3a3');
    return false;
  }
  sim.player.accessories[accessoryIndex] = null;
  syncPlayerMaxHp(sim);
  return true;
}

export function equipGearFromSlot(
  sim: GameSimulation,
  fromArea: CarryArea,
  fromIndex: number,
  targetEquipIndex?: number,
): boolean {
  const fromArr = getSlotArrayByArea(sim, fromArea);
  if (!fromArr || fromIndex < 0 || fromIndex >= fromArr.length) return false;
  const src = fromArr[fromIndex];
  if (!src) return false;
  const def = ITEM_DEFINITIONS[src.itemId];
  if (def.category !== 'clothing' || !def.equipSlot) return false;
  const slotIdx = EQUIPMENT_SLOT_ORDER.indexOf(def.equipSlot);
  if (slotIdx < 0) return false;
  if (typeof targetEquipIndex === 'number' && targetEquipIndex !== slotIdx) return false;
  return swapSlots(sim, fromArea, fromIndex, 'equipment', slotIdx);
}

export function unequipGearSlot(sim: GameSimulation, equipIndex: number): boolean {
  if (equipIndex < 0 || equipIndex >= sim.player.equipment.length) return false;
  const slot = sim.player.equipment[equipIndex];
  if (!slot) return false;
  const wbSlots = getAccessibleWheelbarrow(sim)?.slots ?? [];
  const added = addItemToInventory(sim.player.hotbar, sim.player.backpack, slot.itemId, 1, wbSlots);
  if (added <= 0) {
    spawnCallout(sim, sim.player.x, sim.player.y - 16, 'Inventario lleno', '#ffb3a3');
    return false;
  }
  sim.player.equipment[equipIndex] = null;
  syncPlayerMaxHp(sim);
  return true;
}

export function equipBackpackFromSlot(
  sim: GameSimulation,
  fromArea: 'hotbar' | 'backpack' | 'wheelbarrow',
  fromIndex: number,
): boolean {
  if (sim.player.backpack.length > 0) {
    spawnCallout(sim, sim.player.x, sim.player.y - 16, 'Ya tienes mochila', '#ffd285');
    return false;
  }
  const fromArr = getSlotArrayByArea(sim, fromArea);
  if (!fromArr || fromIndex < 0 || fromIndex >= fromArr.length) return false;
  const src = fromArr[fromIndex];
  if (!src || src.itemId !== 'traveler_backpack') return false;
  if (src.count > 1) {
    src.count -= 1;
  } else {
    fromArr[fromIndex] = null;
  }
  sim.player.backpack = createEmptyBackpack(MAX_BACKPACK_SIZE);
  discoverItem(sim, 'traveler_backpack');
  spawnParticleBurst(sim, sim.player.x, sim.player.y, 10, '#ffe570', 'spark');
  spawnCallout(sim, sim.player.x, sim.player.y - 16, 'Mochila equipada', '#ffe899');
  return true;
}

export function unequipBackpack(sim: GameSimulation): boolean {
  if (sim.player.backpack.length === 0) return false;
  const wbSlots = getAccessibleWheelbarrow(sim)?.slots ?? [];
  const carried = sim.player.backpack.filter((s): s is InventorySlot => s !== null && s.count > 0);

  // Dry-run check to guarantee all stored items + the backpack item itself fit safely
  const dryHotbar = sim.player.hotbar.map((s) => (s ? { ...s } : null));
  const dryWb = wbSlots.map((s) => (s ? { ...s } : null));
  for (const item of carried) {
    const moved = addItemToInventory(dryHotbar, [], item.itemId, item.count, dryWb);
    if (moved < item.count) {
      spawnCallout(sim, sim.player.x, sim.player.y - 16, 'Vacía la mochila primero', '#ffb3a3');
      return false;
    }
  }
  const bpAddedDry = addItemToInventory(dryHotbar, [], 'traveler_backpack', 1, dryWb);
  if (bpAddedDry <= 0) {
    spawnCallout(
      sim,
      sim.player.x,
      sim.player.y - 16,
      carried.length > 0 ? 'Vacía la mochila primero' : 'Barra rápida llena',
      '#ffb3a3',
    );
    return false;
  }

  for (const item of carried) {
    addItemToInventory(sim.player.hotbar, [], item.itemId, item.count, wbSlots);
  }
  addItemToInventory(sim.player.hotbar, [], 'traveler_backpack', 1, wbSlots);
  sim.player.backpack = createEmptyBackpack(0);
  discoverItem(sim, 'traveler_backpack');
  spawnCallout(sim, sim.player.x, sim.player.y - 16, 'Mochila quitada', '#f5e7c4');
  return true;
}

export function trashInventorySlot(
  sim: GameSimulation,
  area: SlotArea,
  index: number,
): boolean {
  const arr = getSlotArrayByArea(sim, area);
  if (!arr || index < 0 || index >= arr.length || !arr[index]) return false;
  arr[index] = null;
  if (area === 'accessories' || area === 'equipment') syncPlayerMaxHp(sim);
  return true;
}

export function dropInventorySlotToWorld(
  sim: GameSimulation,
  area: SlotArea,
  index: number,
): boolean {
  const arr = getSlotArrayByArea(sim, area);
  if (!arr || index < 0 || index >= arr.length) return false;
  const slot = arr[index];
  if (!slot) return false;
  arr[index] = null;
  if (area === 'accessories' || area === 'equipment') syncPlayerMaxHp(sim);

  const p = sim.player;
  const dx = Math.cos(p.facingAngle) * 16;
  const dy = Math.sin(p.facingAngle) * 16;
  spawnWorldDrop(sim, p.x + dx, p.y + dy, slot.itemId, slot.count, 1.6, p.facingAngle);
  return true;
}

export function findNearestWheelbarrow(sim: GameSimulation, maxDist = 42): WheelbarrowEntity | null {
  let best: WheelbarrowEntity | null = null;
  let bestDist = maxDist;
  for (const wb of sim.wheelbarrows) {
    const d = Math.hypot(wb.x - sim.player.x, wb.y - sim.player.y);
    if (d <= bestDist) {
      bestDist = d;
      best = wb;
    }
  }
  return best;
}

export function toggleWheelbarrowAttachment(
  sim: GameSimulation,
): 'attached_wheelbarrow' | 'detached_wheelbarrow' | 'none' {
  if (sim.attachedWheelbarrowId) {
    sim.attachedWheelbarrowId = null;
    return 'detached_wheelbarrow';
  }
  const near = findNearestWheelbarrow(sim, 42);
  if (!near) return 'none';
  sim.attachedWheelbarrowId = near.id;
  spawnParticleBurst(sim, near.x, near.y, 4, '#d9b573', 'dust');
  return 'attached_wheelbarrow';
}

export function interactWithWheelbarrowAtPoint(
  sim: GameSimulation,
  wx: number,
  wy: number,
): InteractResult {
  const p = sim.player;
  for (const wb of sim.wheelbarrows) {
    if (Math.hypot(wb.x - wx, wb.y - wy) <= 16 && Math.hypot(wb.x - p.x, wb.y - p.y) <= 46) {
      if (sim.attachedWheelbarrowId === wb.id) {
        sim.attachedWheelbarrowId = null;
        return 'detached_wheelbarrow';
      }
      sim.attachedWheelbarrowId = wb.id;
      spawnParticleBurst(sim, wb.x, wb.y, 4, '#d9b573', 'dust');
      return 'attached_wheelbarrow';
    }
  }
  return 'none';
}

export function swapChestSlot(
  sim: GameSimulation,
  chestKey: string,
  fromArea: 'chest' | 'hotbar' | 'backpack' | 'wheelbarrow',
  fromIndex: number,
  toArea: 'chest' | 'hotbar' | 'backpack' | 'wheelbarrow',
  toIndex: number,
): void {
  const st = sim.structuresByTile.get(chestKey);
  if (!st || !isContainerStructureKind(st.kind) || !st.chestSlots) return;
  const wb = getAccessibleWheelbarrow(sim);

  const getArr = (area: 'chest' | 'hotbar' | 'backpack' | 'wheelbarrow') =>
    area === 'chest'
      ? st.chestSlots!
      : area === 'hotbar'
        ? sim.player.hotbar
        : area === 'backpack'
          ? sim.player.backpack
          : wb?.slots ?? null;

  const fromArr = getArr(fromArea);
  const toArr = getArr(toArea);
  if (!fromArr || !toArr) return;
  if (fromIndex < 0 || fromIndex >= fromArr.length || toIndex < 0 || toIndex >= toArr.length) return;

  const src = fromArr[fromIndex];
  const dst = toArr[toIndex];
  if (src && dst && src.itemId === dst.itemId && !(fromArea === toArea && fromIndex === toIndex)) {
    const maxStack = ITEM_DEFINITIONS[src.itemId].maxStack;
    if (dst.count < maxStack) {
      const move = Math.min(src.count, maxStack - dst.count);
      dst.count += move;
      src.count -= move;
      if (src.count <= 0) fromArr[fromIndex] = null;
      syncDiscoveredFromCarry(sim);
      return;
    }
  }

  fromArr[fromIndex] = dst;
  toArr[toIndex] = src;
  syncDiscoveredFromCarry(sim);
}

export function quickMoveChestSlot(
  sim: GameSimulation,
  chestKey: string,
  fromArea: 'chest' | 'hotbar' | 'backpack' | 'wheelbarrow',
  fromIndex: number,
): boolean {
  const st = sim.structuresByTile.get(chestKey);
  if (!st || !isContainerStructureKind(st.kind) || !st.chestSlots) return false;
  const wb = getAccessibleWheelbarrow(sim);
  const fromArr =
    fromArea === 'chest'
      ? st.chestSlots
      : fromArea === 'hotbar'
        ? sim.player.hotbar
        : fromArea === 'backpack'
          ? sim.player.backpack
          : wb?.slots ?? null;
  if (!fromArr || fromIndex < 0 || fromIndex >= fromArr.length) return false;
  const src = fromArr[fromIndex];
  if (!src) return false;

  if (fromArea === 'chest') {
    const added = addItemToInventory(
      sim.player.hotbar,
      sim.player.backpack,
      src.itemId,
      src.count,
      wb?.slots ?? [],
    );
    if (added <= 0) {
      spawnCallout(sim, sim.player.x, sim.player.y - 16, 'Inventario lleno', '#ffb3a3');
      return false;
    }
    src.count -= added;
    if (src.count <= 0) st.chestSlots[fromIndex] = null;
    syncDiscoveredFromCarry(sim);
    return true;
  }

  // Move from player carry/wheelbarrow -> chest
  const maxStack = ITEM_DEFINITIONS[src.itemId].maxStack;
  let moved = 0;
  for (let i = 0; i < st.chestSlots.length && src.count > 0; i++) {
    const slot = st.chestSlots[i];
    if (slot && slot.itemId === src.itemId && slot.count < maxStack) {
      const add = Math.min(src.count, maxStack - slot.count);
      slot.count += add;
      src.count -= add;
      moved += add;
    }
  }
  for (let i = 0; i < st.chestSlots.length && src.count > 0; i++) {
    if (!st.chestSlots[i]) {
      const add = Math.min(src.count, maxStack);
      st.chestSlots[i] = { itemId: src.itemId, count: add };
      src.count -= add;
      moved += add;
    }
  }
  if (moved <= 0) {
    spawnCallout(sim, sim.player.x, sim.player.y - 16, 'Cofre lleno', '#ffb3a3');
    return false;
  }
  if (src.count <= 0) fromArr[fromIndex] = null;
  return true;
}

export function trashChestSlot(
  sim: GameSimulation,
  chestKey: string,
  area: 'chest' | 'hotbar' | 'backpack' | 'wheelbarrow',
  index: number,
): boolean {
  if (area !== 'chest') {
    return trashInventorySlot(sim, area, index);
  }
  const st = sim.structuresByTile.get(chestKey);
  if (!st || !isContainerStructureKind(st.kind) || !st.chestSlots) return false;
  if (index < 0 || index >= st.chestSlots.length || !st.chestSlots[index]) return false;
  st.chestSlots[index] = null;
  return true;
}

export function dropChestSlotToWorld(
  sim: GameSimulation,
  chestKey: string,
  area: 'chest' | 'hotbar' | 'backpack' | 'wheelbarrow',
  index: number,
): boolean {
  if (area !== 'chest') {
    return dropInventorySlotToWorld(sim, area, index);
  }
  const st = sim.structuresByTile.get(chestKey);
  if (!st || !isContainerStructureKind(st.kind) || !st.chestSlots) return false;
  if (index < 0 || index >= st.chestSlots.length) return false;
  const slot = st.chestSlots[index];
  if (!slot) return false;
  st.chestSlots[index] = null;
  const p = sim.player;
  const dx = Math.cos(p.facingAngle) * 16;
  const dy = Math.sin(p.facingAngle) * 16;
  spawnWorldDrop(sim, p.x + dx, p.y + dy, slot.itemId, slot.count, 1.6, p.facingAngle);
  return true;
}

const PET_SPAWN_OFFSETS = [
  { x: -18, y: 10 },
  { x: 18, y: 10 },
  { x: -18, y: -12 },
  { x: 18, y: -12 },
  { x: 0, y: 18 },
  { x: 0, y: -18 },
];

function placePetNearPlayer(sim: GameSimulation, pet: PetEntity, slotIdx = 0): void {
  const p = sim.player;
  for (let attempt = 0; attempt < PET_SPAWN_OFFSETS.length; attempt++) {
    const off = PET_SPAWN_OFFSETS[(slotIdx + attempt) % PET_SPAWN_OFFSETS.length];
    const cx = p.x + off.x;
    const cy = p.y + off.y;
    if (!isSimPointBlocked(sim, cx, cy)) {
      pet.x = cx;
      pet.y = cy;
      pet.vx = 0;
      pet.vy = 0;
      return;
    }
  }
  pet.x = p.x;
  pet.y = p.y;
  pet.vx = 0;
  pet.vy = 0;
}

function syncActivePetsZoneAndPos(sim: GameSimulation): void {
  let idx = 0;
  for (const pet of sim.pets) {
    if (pet.mode === 'active') {
      pet.zone = sim.activeZone;
      placePetNearPlayer(sim, pet, idx++);
    }
  }
}

export function setPetMode(sim: GameSimulation, petId: string, mode: PetMode): boolean {
  const pet = sim.pets.find((pt) => pt.id === petId);
  if (!pet) return false;
  if (pet.mode === mode) {
    if (mode === 'stay') {
      pet.zone = sim.activeZone;
      pet.homeX = pet.x;
      pet.homeY = pet.y;
    }
    return true;
  }

  if (mode === 'active') {
    const maxActive = getMaxActivePets(sim.player.accessories, sim.player.equipment);
    while (countActivePets(sim.pets) >= maxActive) {
      const oldest = sim.pets.find((other) => other.id !== pet.id && other.mode === 'active');
      if (!oldest) break;
      oldest.mode = 'home';
      spawnCallout(sim, sim.player.x, sim.player.y - 16, `${oldest.name} pasó al Refugio`, '#d8e8ff');
    }
    const wasHome = pet.mode === 'home';
    const prevZone = pet.zone;
    pet.mode = 'active';
    pet.zone = sim.activeZone;
    if (wasHome || prevZone !== sim.activeZone || Math.hypot(pet.x - sim.player.x, pet.y - sim.player.y) > 220) {
      placePetNearPlayer(sim, pet, Math.max(0, countActivePets(sim.pets) - 1));
      spawnParticleBurst(sim, pet.x, pet.y - 4, 8, '#ffe985', 'spark');
    }
    return true;
  }

  if (mode === 'stay') {
    const wasHome = pet.mode === 'home' || pet.zone !== sim.activeZone;
    pet.mode = 'stay';
    pet.zone = sim.activeZone;
    if (wasHome) {
      placePetNearPlayer(sim, pet, 0);
    }
    pet.homeX = pet.x;
    pet.homeY = pet.y;
    pet.vx = 0;
    pet.vy = 0;
    spawnCallout(sim, pet.x, pet.y - 12, `${pet.name} espera aquí`, '#e4f0ff');
    return true;
  }

  pet.mode = 'home';
  pet.vx = 0;
  pet.vy = 0;
  return true;
}

export function renamePet(sim: GameSimulation, petId: string, rawName: string): boolean {
  const pet = sim.pets.find((pt) => pt.id === petId);
  if (!pet) return false;
  const cleaned = rawName.trim().slice(0, 22);
  if (!cleaned) return false;
  pet.name = cleaned;
  return true;
}

export function feedPetFromInventory(sim: GameSimulation, petId: string): boolean {
  const pet = sim.pets.find((pt) => pt.id === petId);
  if (!pet) return false;
  if (pet.hp >= pet.maxHp && pet.knockedOutTimer <= 0) return false;
  const p = sim.player;
  const wbSlots = getAttachedWheelbarrow(sim)?.slots ?? [];
  const spec = PET_SPECS[pet.kind];

  const candidateIds: ItemId[] = ['pet_treat', ...spec.tameFoods];
  const tryFindInArea = (slots: Array<InventorySlot | null>): ItemId | null => {
    for (const cid of candidateIds) {
      for (const s of slots) {
        if (s && s.itemId === cid && s.count > 0) return s.itemId;
      }
    }
    for (const s of slots) {
      if (s && s.count > 0 && ITEM_DEFINITIONS[s.itemId]?.category === 'food') {
        return s.itemId;
      }
    }
    return null;
  };

  const chosenId = tryFindInArea(p.hotbar) ?? tryFindInArea(p.backpack) ?? tryFindInArea(wbSlots);
  if (!chosenId) {
    spawnCallout(sim, sim.player.x, sim.player.y - 16, 'Necesitas comida o galleta', '#ffb3a3');
    return false;
  }
  if (!consumeItemFromInventory(p.hotbar, p.backpack, chosenId, 1, wbSlots)) {
    return false;
  }

  const wasKo = pet.knockedOutTimer > 0;
  const healAmt = chosenId === 'pet_treat' ? Math.max(24, Math.round(pet.maxHp * 0.55)) : Math.max(18, Math.round(pet.maxHp * 0.4));
  pet.knockedOutTimer = 0;
  pet.hp = Math.min(pet.maxHp, (wasKo ? Math.round(pet.maxHp * 0.35) : pet.hp) + healAmt);
  if (pet.mode !== 'home' && pet.zone === sim.activeZone) {
    spawnParticleBurst(sim, pet.x, pet.y - 4, 8, '#ff99bb', 'spark');
    spawnCallout(sim, pet.x, pet.y - 14, wasKo ? `¡${pet.name} recuperado!` : `+${healAmt} ♥`, '#ffb8d2');
  }
  return true;
}

export function shearSheepPet(sim: GameSimulation, petId: string): boolean {
  const pet = sim.pets.find((pt) => pt.id === petId);
  if (!pet || pet.kind !== 'sheep' || pet.sheared) return false;
  pet.sheared = true;
  pet.shearedDay = sim.dayNumber;
  const woolCount = 2;
  discoverItem(sim, 'wool');
  const p = sim.player;
  const wbSlots = getAttachedWheelbarrow(sim)?.slots ?? [];
  const added = addItemToInventory(p.hotbar, p.backpack, 'wool', woolCount, wbSlots);
  const rem = woolCount - added;
  if (rem > 0) {
    const px = pet.mode !== 'home' && pet.zone === sim.activeZone ? pet.x : p.x;
    const py = pet.mode !== 'home' && pet.zone === sim.activeZone ? pet.y : p.y;
    spawnWorldDrop(sim, px, py, 'wool', rem, 0.35);
  }
  if (pet.mode !== 'home' && pet.zone === sim.activeZone) {
    spawnParticleBurst(sim, pet.x, pet.y - 4, 8, '#fffef5', 'petal');
    spawnCallout(sim, pet.x, pet.y - 14, `+${woolCount} Lana`, '#fffef5');
  } else {
    spawnCallout(sim, p.x, p.y - 16, `+${woolCount} Lana`, '#fffef5');
  }
  return true;
}

export function releasePet(sim: GameSimulation, petId: string): boolean {
  const idx = sim.pets.findIndex((pt) => pt.id === petId);
  if (idx < 0) return false;
  const pet = sim.pets[idx];
  const dropX = pet.mode !== 'home' && pet.zone === sim.activeZone ? pet.x : sim.player.x;
  const dropY = pet.mode !== 'home' && pet.zone === sim.activeZone ? pet.y : sim.player.y;
  for (let i = 0; i < pet.bagSlots.length; i++) {
    const slot = pet.bagSlots[i];
    if (slot) {
      spawnWorldDrop(sim, dropX + (i % 3 - 1) * 5, dropY + Math.floor(i / 3) * 4, slot.itemId, slot.count, 0.45);
      pet.bagSlots[i] = null;
    }
  }
  sim.pets.splice(idx, 1);
  if (sim.openPetId === petId) {
    sim.openPetId = null;
  }
  spawnParticleBurst(sim, dropX, dropY - 4, 10, '#ffe8b8', 'petal');
  spawnCallout(sim, dropX, dropY - 14, `${pet.name} volvió a la pradera`, '#ffe8b8');
  return true;
}

export type PetBagArea = 'pet' | CarryArea;

export function swapPetBagSlot(
  sim: GameSimulation,
  petId: string,
  fromArea: PetBagArea,
  fromIndex: number,
  toArea: PetBagArea,
  toIndex: number,
): boolean {
  const pet = sim.pets.find((pt) => pt.id === petId);
  if (!pet || pet.bagSlots.length <= 0) return false;
  const wb = getAccessibleWheelbarrow(sim);
  const getArr = (area: PetBagArea) =>
    area === 'pet'
      ? pet.bagSlots
      : area === 'hotbar'
        ? sim.player.hotbar
        : area === 'backpack'
          ? sim.player.backpack
          : wb?.slots ?? null;

  const fromArr = getArr(fromArea);
  const toArr = getArr(toArea);
  if (!fromArr || !toArr) return false;
  if (fromIndex < 0 || fromIndex >= fromArr.length || toIndex < 0 || toIndex >= toArr.length) return false;

  const src = fromArr[fromIndex];
  const dst = toArr[toIndex];
  if (src && dst && src.itemId === dst.itemId && !(fromArea === toArea && fromIndex === toIndex)) {
    const maxStack = ITEM_DEFINITIONS[src.itemId].maxStack;
    if (dst.count < maxStack) {
      const move = Math.min(src.count, maxStack - dst.count);
      dst.count += move;
      src.count -= move;
      if (src.count <= 0) fromArr[fromIndex] = null;
      syncDiscoveredFromCarry(sim);
      return true;
    }
  }

  fromArr[fromIndex] = dst;
  toArr[toIndex] = src;
  syncDiscoveredFromCarry(sim);
  return true;
}

export function quickMovePetBagSlot(
  sim: GameSimulation,
  petId: string,
  fromArea: PetBagArea,
  fromIndex: number,
): boolean {
  const pet = sim.pets.find((pt) => pt.id === petId);
  if (!pet || pet.bagSlots.length <= 0) return false;
  const wb = getAccessibleWheelbarrow(sim);
  const fromArr =
    fromArea === 'pet'
      ? pet.bagSlots
      : fromArea === 'hotbar'
        ? sim.player.hotbar
        : fromArea === 'backpack'
          ? sim.player.backpack
          : wb?.slots ?? null;
  if (!fromArr || fromIndex < 0 || fromIndex >= fromArr.length) return false;
  const src = fromArr[fromIndex];
  if (!src) return false;

  if (fromArea === 'pet') {
    const added = addItemToInventory(
      sim.player.hotbar,
      sim.player.backpack,
      src.itemId,
      src.count,
      wb?.slots ?? [],
    );
    if (added <= 0) {
      spawnCallout(sim, sim.player.x, sim.player.y - 16, 'Inventario lleno', '#ffb3a3');
      return false;
    }
    src.count -= added;
    if (src.count <= 0) pet.bagSlots[fromIndex] = null;
    syncDiscoveredFromCarry(sim);
    return true;
  }

  const maxStack = ITEM_DEFINITIONS[src.itemId].maxStack;
  let moved = 0;
  for (let i = 0; i < pet.bagSlots.length && src.count > 0; i++) {
    const slot = pet.bagSlots[i];
    if (slot && slot.itemId === src.itemId && slot.count < maxStack) {
      const add = Math.min(src.count, maxStack - slot.count);
      slot.count += add;
      src.count -= add;
      moved += add;
    }
  }
  for (let i = 0; i < pet.bagSlots.length && src.count > 0; i++) {
    if (!pet.bagSlots[i]) {
      const add = Math.min(src.count, maxStack);
      pet.bagSlots[i] = { itemId: src.itemId, count: add };
      src.count -= add;
      moved += add;
    }
  }
  if (moved <= 0) {
    spawnCallout(sim, sim.player.x, sim.player.y - 16, 'Alforjas llenas', '#ffb3a3');
    return false;
  }
  if (src.count <= 0) fromArr[fromIndex] = null;
  return true;
}

export function trashPetBagSlot(
  sim: GameSimulation,
  petId: string,
  area: PetBagArea,
  index: number,
): boolean {
  if (area !== 'pet') {
    return trashInventorySlot(sim, area, index);
  }
  const pet = sim.pets.find((pt) => pt.id === petId);
  if (!pet || index < 0 || index >= pet.bagSlots.length || !pet.bagSlots[index]) return false;
  pet.bagSlots[index] = null;
  return true;
}

export function dropPetBagSlotToWorld(
  sim: GameSimulation,
  petId: string,
  area: PetBagArea,
  index: number,
): boolean {
  if (area !== 'pet') {
    return dropInventorySlotToWorld(sim, area, index);
  }
  const pet = sim.pets.find((pt) => pt.id === petId);
  if (!pet || index < 0 || index >= pet.bagSlots.length) return false;
  const slot = pet.bagSlots[index];
  if (!slot) return false;
  pet.bagSlots[index] = null;
  const p = sim.player;
  const dx = Math.cos(p.facingAngle) * 16;
  const dy = Math.sin(p.facingAngle) * 16;
  spawnWorldDrop(sim, p.x + dx, p.y + dy, slot.itemId, slot.count, 1.6, p.facingAngle);
  return true;
}

export type FurnaceModalArea = 'fuel' | 'input' | 'output' | CarryArea;

function getFurnaceStruct(sim: GameSimulation, furnaceKey: string): PlacedStructure | null {
  const st = sim.structuresByTile.get(furnaceKey);
  if (!st || st.kind !== 'furnace') return null;
  if (!st.furnace) st.furnace = createEmptyFurnaceState();
  return st;
}

export function swapFurnaceSlot(
  sim: GameSimulation,
  furnaceKey: string,
  fromArea: FurnaceModalArea,
  fromIndex: number,
  toArea: FurnaceModalArea,
  toIndex: number,
): boolean {
  const st = getFurnaceStruct(sim, furnaceKey);
  if (!st || !st.furnace) return false;
  const f = st.furnace;
  const wb = getAccessibleWheelbarrow(sim);

  const getSlot = (area: FurnaceModalArea, idx: number): InventorySlot | null => {
    if (area === 'fuel') return f.fuel;
    if (area === 'input') return f.input;
    if (area === 'output') return f.output;
    if (area === 'hotbar') return sim.player.hotbar[idx] ?? null;
    if (area === 'backpack') return sim.player.backpack[idx] ?? null;
    return wb?.slots[idx] ?? null;
  };

  const setSlot = (area: FurnaceModalArea, idx: number, val: InventorySlot | null): boolean => {
    if (area === 'fuel') {
      f.fuel = val;
      return true;
    }
    if (area === 'input') {
      f.input = val;
      return true;
    }
    if (area === 'output') {
      f.output = val;
      return true;
    }
    const arr =
      area === 'hotbar'
        ? sim.player.hotbar
        : area === 'backpack'
          ? sim.player.backpack
          : wb?.slots ?? null;
    if (!arr || idx < 0 || idx >= arr.length) return false;
    arr[idx] = val;
    return true;
  };

  if (fromArea === toArea && fromIndex === toIndex) return true;
  if (
    (fromArea === 'hotbar' && (fromIndex < 0 || fromIndex >= sim.player.hotbar.length)) ||
    (fromArea === 'backpack' && (fromIndex < 0 || fromIndex >= sim.player.backpack.length)) ||
    (fromArea === 'wheelbarrow' && (!wb || fromIndex < 0 || fromIndex >= wb.slots.length)) ||
    (toArea === 'hotbar' && (toIndex < 0 || toIndex >= sim.player.hotbar.length)) ||
    (toArea === 'backpack' && (toIndex < 0 || toIndex >= sim.player.backpack.length)) ||
    (toArea === 'wheelbarrow' && (!wb || toIndex < 0 || toIndex >= wb.slots.length))
  ) {
    return false;
  }

  const src = getSlot(fromArea, fromIndex);
  const dst = getSlot(toArea, toIndex);
  if (!src && !dst) return false;

  const isValidInFurnaceSlot = (area: FurnaceModalArea, slot: InventorySlot | null): boolean => {
    if (!slot) return true;
    if (area === 'fuel') return getFurnaceFuelDuration(slot.itemId) > 0;
    if (area === 'input') return getFurnaceSmeltSpec(slot.itemId) !== null;
    if (area === 'output') return false;
    return true;
  };

  // Output is extract-only: cannot place items directly into output slot
  if (toArea === 'output' && src) return false;
  if (!isValidInFurnaceSlot(toArea, src)) return false;
  if (!isValidInFurnaceSlot(fromArea, dst)) return false;

  // Stack merge when moving matching item types
  if (src && dst && src.itemId === dst.itemId) {
    const maxStack = ITEM_DEFINITIONS[src.itemId].maxStack;
    if (dst.count < maxStack) {
      const move = Math.min(src.count, maxStack - dst.count);
      dst.count += move;
      src.count -= move;
      if (src.count <= 0) setSlot(fromArea, fromIndex, null);
      if (f.input?.itemId !== f.activeInputId) {
        f.smeltProgress = 0;
        f.activeInputId = f.input?.itemId ?? null;
      }
      syncDiscoveredFromCarry(sim);
      return true;
    }
  }

  setSlot(fromArea, fromIndex, dst);
  setSlot(toArea, toIndex, src);
  if (f.input?.itemId !== f.activeInputId) {
    f.smeltProgress = 0;
    f.activeInputId = f.input?.itemId ?? null;
  }
  syncDiscoveredFromCarry(sim);
  return true;
}

export function quickMoveToFurnace(
  sim: GameSimulation,
  furnaceKey: string,
  fromArea: 'hotbar' | 'backpack' | 'wheelbarrow',
  fromIndex: number,
): boolean {
  const st = getFurnaceStruct(sim, furnaceKey);
  if (!st || !st.furnace) return false;
  const wb = getAccessibleWheelbarrow(sim);
  const arr =
    fromArea === 'hotbar'
      ? sim.player.hotbar
      : fromArea === 'backpack'
        ? sim.player.backpack
        : wb?.slots ?? null;
  if (!arr || fromIndex < 0 || fromIndex >= arr.length) return false;
  const src = arr[fromIndex];
  if (!src) return false;

  if (getFurnaceSmeltSpec(src.itemId)) {
    return swapFurnaceSlot(sim, furnaceKey, fromArea, fromIndex, 'input', 0);
  }
  if (getFurnaceFuelDuration(src.itemId) > 0) {
    return swapFurnaceSlot(sim, furnaceKey, fromArea, fromIndex, 'fuel', 0);
  }
  return false;
}

export function collectFurnaceOutput(sim: GameSimulation, furnaceKey: string): boolean {
  const st = getFurnaceStruct(sim, furnaceKey);
  if (!st || !st.furnace || !st.furnace.output) return false;
  const out = st.furnace.output;
  const wbSlots = getAccessibleWheelbarrow(sim)?.slots ?? [];
  const added = addItemToInventory(sim.player.hotbar, sim.player.backpack, out.itemId, out.count, wbSlots);
  if (added <= 0) {
    spawnCallout(sim, sim.player.x, sim.player.y - 16, 'Inventario lleno', '#ffb3a3');
    return false;
  }
  discoverItem(sim, out.itemId);
  out.count -= added;
  if (out.count <= 0) {
    st.furnace.output = null;
  }
  return true;
}

export function trashFurnaceSlot(
  sim: GameSimulation,
  furnaceKey: string,
  area: FurnaceModalArea,
  index: number,
): boolean {
  if (area === 'hotbar' || area === 'backpack' || area === 'wheelbarrow') {
    return trashInventorySlot(sim, area, index);
  }
  const st = getFurnaceStruct(sim, furnaceKey);
  if (!st || !st.furnace) return false;
  const f = st.furnace;
  if (area === 'fuel') {
    if (!f.fuel) return false;
    f.fuel = null;
    return true;
  }
  if (area === 'input') {
    if (!f.input) return false;
    f.input = null;
    f.smeltProgress = 0;
    f.activeInputId = null;
    return true;
  }
  if (area === 'output') {
    if (!f.output) return false;
    f.output = null;
    return true;
  }
  return false;
}

export function dropFurnaceSlotToWorld(
  sim: GameSimulation,
  furnaceKey: string,
  area: FurnaceModalArea,
  index: number,
): boolean {
  if (area === 'hotbar' || area === 'backpack' || area === 'wheelbarrow') {
    return dropInventorySlotToWorld(sim, area, index);
  }
  const st = getFurnaceStruct(sim, furnaceKey);
  if (!st || !st.furnace) return false;
  const f = st.furnace;
  let slot: InventorySlot | null = null;
  if (area === 'fuel') {
    slot = f.fuel;
    if (!slot) return false;
    f.fuel = null;
  } else if (area === 'input') {
    slot = f.input;
    if (!slot) return false;
    f.input = null;
    f.smeltProgress = 0;
    f.activeInputId = null;
  } else if (area === 'output') {
    slot = f.output;
    if (!slot) return false;
    f.output = null;
  }
  if (!slot) return false;
  const p = sim.player;
  const dx = Math.cos(p.facingAngle) * 16;
  const dy = Math.sin(p.facingAngle) * 16;
  spawnWorldDrop(sim, p.x + dx, p.y + dy, slot.itemId, slot.count, 1.6, p.facingAngle);
  return true;
}

export function stepFurnaces(sim: GameSimulation, dt: number): boolean {
  if (dt <= 0) return false;
  let completedAny = false;

  const tickMap = (map: Map<string, PlacedStructure>, isActiveZone: boolean) => {
    for (const st of map.values()) {
      if (st.kind !== 'furnace') continue;
      if (!st.furnace) st.furnace = createEmptyFurnaceState();
      const f = st.furnace;
      const spec = f.input ? getFurnaceSmeltSpec(f.input.itemId) : null;
      const canFitOut = Boolean(
        spec &&
          (!f.output ||
            (f.output.itemId === spec.outputId &&
              f.output.count + spec.outputCount <= ITEM_DEFINITIONS[spec.outputId].maxStack)),
      );
      const canSmelt = Boolean(spec && f.input && f.input.count >= spec.inputCount && canFitOut);

      if (!canSmelt || !spec) {
        f.smeltProgress = 0;
        f.activeInputId = f.input?.itemId ?? null;
        if (f.burnTime > 0) {
          f.burnTime = Math.max(0, f.burnTime - dt);
          if (f.burnTime <= 0) f.burnDuration = 0;
        }
        st.lightRadius = f.burnTime > 0 ? 64 : 26;
        continue;
      }

      f.smeltDuration = spec.durationSeconds;
      if (f.activeInputId !== spec.inputId) {
        f.smeltProgress = 0;
        f.activeInputId = spec.inputId;
      }

      let rem = dt;
      while (rem > 0 && f.input && f.input.count >= spec.inputCount) {
        const outFitsNow =
          !f.output ||
          (f.output.itemId === spec.outputId &&
            f.output.count + spec.outputCount <= ITEM_DEFINITIONS[spec.outputId].maxStack);
        if (!outFitsNow) {
          f.smeltProgress = 0;
          break;
        }

        if (f.burnTime <= 0) {
          const fuelDur = f.fuel ? getFurnaceFuelDuration(f.fuel.itemId) : 0;
          if (fuelDur > 0 && f.fuel) {
            f.fuel.count -= 1;
            if (f.fuel.count <= 0) f.fuel = null;
            f.burnTime = fuelDur;
            f.burnDuration = fuelDur;
          } else {
            f.burnTime = 0;
            f.burnDuration = 0;
            f.smeltProgress = Math.max(0, f.smeltProgress - rem * 0.5);
            break;
          }
        }

        const step = Math.min(rem, f.burnTime);
        rem -= step;
        f.burnTime -= step;
        if (f.burnTime <= 0) {
          f.burnTime = 0;
          f.burnDuration = 0;
        }
        f.smeltProgress += step;

        while (f.smeltProgress >= spec.durationSeconds && f.input && f.input.count >= spec.inputCount) {
          const outFits =
            !f.output ||
            (f.output.itemId === spec.outputId &&
              f.output.count + spec.outputCount <= ITEM_DEFINITIONS[spec.outputId].maxStack);
          if (!outFits) {
            f.smeltProgress = 0;
            break;
          }
          f.smeltProgress -= spec.durationSeconds;
          f.input.count -= spec.inputCount;
          if (f.input.count <= 0) {
            f.input = null;
            f.activeInputId = null;
            f.smeltProgress = 0;
          }
          if (!f.output) {
            f.output = { itemId: spec.outputId, count: spec.outputCount };
          } else {
            f.output.count += spec.outputCount;
          }
          sim.itemsCrafted += 1;
          discoverItem(sim, spec.outputId);
          completedAny = true;
          if (isActiveZone && Math.hypot(st.x - sim.player.x, st.y - sim.player.y) <= 150) {
            spawnParticleBurst(sim, st.x, st.y - 6, 6, '#ffb84d', 'ember');
            spawnCallout(sim, st.x, st.y - 16, `+${spec.outputCount} ${ITEM_DEFINITIONS[spec.outputId].shortName}`, '#ffd88a');
          }
        }
      }

      st.lightRadius = f.burnTime > 0 ? 64 : 26;
    }
  };

  tickMap(sim.structuresByTile, true);
  if (sim.activeZone === 'mine' && sim.surfaceSnapshot) {
    tickMap(sim.surfaceSnapshot.structuresByTile, false);
  }
  for (const [k, mf] of sim.mineFloors) {
    const activeKey = sim.activeZone === 'mine' && sim.activeMineId ? `${sim.activeMineId}:${sim.mineFloor}` : null;
    if (k !== activeKey) {
      tickMap(mf.structuresByTile, false);
    }
  }
  return completedAny;
}

function forEachStructureNear(
  sim: GameSimulation,
  x: number,
  y: number,
  radiusPx: number,
  visitor: (st: PlacedStructure) => boolean | void,
): void {
  if (sim.structuresByTile.size <= 64) {
    for (const st of sim.structuresByTile.values()) {
      if (visitor(st) === true) return;
    }
    return;
  }
  const ctx = Math.floor(x / TILE_SIZE);
  const cty = Math.floor(y / TILE_SIZE);
  const rTiles = Math.ceil(radiusPx / TILE_SIZE) + 1;
  const minTx = ctx - rTiles - 7;
  const maxTx = ctx + rTiles + 2;
  const minTy = cty - rTiles - 6;
  const maxTy = cty + rTiles + 2;
  forEachTileMapInRangeBreakable(sim.structuresByTile, minTx, minTy, maxTx, maxTy, (st) => {
    if (st.tx < minTx || st.tx > maxTx || st.ty < minTy || st.ty > maxTy) return;
    return visitor(st);
  });
}

export function isNearStation(
  sim: GameSimulation,
  kind: Exclude<CraftingStationId, 'hand'>,
): boolean {
  let found = false;
  forEachStructureNear(sim, sim.player.x, sim.player.y, 56, (st) => {
    const match = kind === 'workbench' ? isWorkbenchStructureKind(st.kind) : st.kind === kind;
    if (match && Math.hypot(st.x - sim.player.x, st.y - sim.player.y) <= 56) {
      found = true;
      return true;
    }
  });
  return found;
}

function scanNearbyStations(sim: GameSimulation) {
  let workbench = false;
  let campfire = false;
  let furnace = false;
  let anvil = false;
  let alchemy_table = false;
  let loom = false;
  let arcane_table = false;
  const px = sim.player.x;
  const py = sim.player.y;
  forEachStructureNear(sim, px, py, 56, (st) => {
    const dx = st.x - px;
    const dy = st.y - py;
    if (dx * dx + dy * dy > 56 * 56) return;
    if (!workbench && isWorkbenchStructureKind(st.kind)) workbench = true;
    else if (st.kind === 'campfire') campfire = true;
    else if (st.kind === 'furnace') furnace = true;
    else if (st.kind === 'anvil') anvil = true;
    else if (st.kind === 'alchemy_table') alchemy_table = true;
    else if (st.kind === 'loom') loom = true;
    else if (st.kind === 'arcane_table') arcane_table = true;
  });
  return { workbench, campfire, furnace, anvil, alchemy_table, loom, arcane_table };
}

export function isSimPointBlocked(sim: GameSimulation, x: number, y: number): boolean {
  if (sim.activeZone === 'mine' && sim.activeMineLayout) {
    return isMinePointBlocked(x, y, sim.activeMineLayout, sim.carvedSoftRocks, sim.structuresByTile);
  }
  return isPointBlocked(x, y, sim.structuresByTile, sim.worldSeed, sim.worldGenConfig);
}

export function isSimBoatPointBlocked(sim: GameSimulation, x: number, y: number): boolean {
  if (sim.activeZone !== 'surface') return true;
  const checkSingle = (px: number, py: number): boolean => {
    const tx = Math.floor(px / TILE_SIZE);
    const ty = Math.floor(py / TILE_SIZE);
    const info = getTileInfo(tx, ty, sim.worldSeed, sim.worldGenConfig);
    if (info.terrain !== 'water') return true;
    if (isMineCliffTile(tx, ty, sim.worldSeed, sim.worldGenConfig)) return true;
    const struct = getStructureAtTileFromMap(sim.structuresByTile, tx, ty);
    if (struct && struct.blocksMovement) return true;
    return false;
  };
  return (
    checkSingle(x, y) ||
    checkSingle(x - 3, y - 2) ||
    checkSingle(x + 3, y - 2) ||
    checkSingle(x - 3, y + 2) ||
    checkSingle(x + 3, y + 2)
  );
}

export function findBoatDisembarkPoint(
  sim: GameSimulation,
  boat: { x: number; y: number; facingAngle: number },
): { x: number; y: number } | null {
  if (sim.activeZone !== 'surface') return null;
  const btx = Math.floor(boat.x / TILE_SIZE);
  const bty = Math.floor(boat.y / TILE_SIZE);
  let best: { x: number; y: number; score: number } | null = null;
  for (let ty = bty - 3; ty <= bty + 3; ty++) {
    for (let tx = btx - 3; tx <= btx + 3; tx++) {
      const info = getTileInfo(tx, ty, sim.worldSeed, sim.worldGenConfig);
      if (info.terrain === 'water') continue;
      const cx = (tx + 0.5) * TILE_SIZE;
      const cy = (ty + 0.5) * TILE_SIZE;
      const dist = Math.hypot(cx - boat.x, cy - boat.y);
      if (dist > 44) continue;
      if (isSimPointBlocked(sim, cx, cy)) continue;
      const ang = Math.abs(angleDiff(Math.atan2(cy - boat.y, cx - boat.x), boat.facingAngle));
      const score = dist + ang * 2;
      if (!best || score < best.score) {
        best = { x: cx, y: cy, score };
      }
    }
  }
  return best ? { x: best.x, y: best.y } : null;
}

function isSimProjectileBlocked(sim: GameSimulation, x: number, y: number): boolean {
  const tx = Math.floor(x / TILE_SIZE);
  const ty = Math.floor(y / TILE_SIZE);
  if (sim.activeZone === 'mine' && sim.activeMineLayout) {
    const kind = getMineTileAt(tx, ty, sim.activeMineLayout, sim.carvedSoftRocks);
    if (kind !== 'cave_floor' && kind !== 'cave_water') return true;
  } else if (isMineCliffTile(tx, ty, sim.worldSeed, sim.worldGenConfig)) {
    return true;
  }
  const struct = getStructureAtTileFromMap(sim.structuresByTile, tx, ty);
  return Boolean(struct && struct.blocksMovement);
}

function getMonsterHitCapsule(kind: MonsterKind): { bodyTop: number; hitRadius: number } {
  switch (kind) {
    case 'flash_sentinel':
      return { bodyTop: 38, hitRadius: 18 };
    case 'elder_golem':
      return { bodyTop: 32, hitRadius: 16 };
    case 'hay_behemoth':
    case 'moss_colossus':
    case 'willow_colossus':
      return { bodyTop: 30, hitRadius: 15 };
    case 'meadow_wyrm':
    case 'ancient_hydra':
    case 'sylvan_leviathan':
      return { bodyTop: 26, hitRadius: 14 };
    case 'bloom_treant':
    case 'fungal_warden':
    case 'mycelium_brute':
      return { bodyTop: 24, hitRadius: 13 };
    case 'sun_specter':
    case 'stone_sentinel':
    case 'scarecrow':
    case 'ice_golem':
      return { bodyTop: 22, hitRadius: 12 };
    case 'petal_mantis':
    case 'relic_wisp':
    case 'petal_weaver':
      return { bodyTop: 18, hitRadius: 11 };
    case 'golem':
    case 'spore_cap':
    case 'twilight_wisp':
    case 'golden_hornet':
    case 'frost_wisp':
    case 'hollow_pumpkin':
    case 'sand_wraith':
    case 'fen_stalker':
    case 'canyon_scorpion':
    case 'briar_sprite':
    case 'bark_prowler':
    case 'moon_lynx':
      return { bodyTop: 16, hitRadius: 11 };
    case 'meadow_centipede':
    case 'ruin_crawler':
    case 'silk_serpent':
      return { bodyTop: 15, hitRadius: 13 };
    case 'fern_imp':
    case 'fae_sprite':
      return { bodyTop: 14, hitRadius: 10 };
    case 'meadow_hopper':
      return { bodyTop: 12, hitRadius: 10 };
    case 'burrow_mite':
    case 'lichen_tick':
    case 'twilight_moth':
      return { bodyTop: 10, hitRadius: 9 };
    default:
      return { bodyTop: 13, hitRadius: 11 };
  }
}

function segmentToVerticalCapsuleDistSq(
  ax: number,
  ay: number,
  bx: number,
  by: number,
  tx: number,
  yMin: number,
  yMax: number,
): number {
  const dx = bx - ax;
  const dy = by - ay;
  const evalAt = (t: number): number => {
    const px = ax + t * dx;
    const py = ay + t * dy;
    const cy = py < yMin ? yMin : py > yMax ? yMax : py;
    const ex = px - tx;
    const ey = py - cy;
    return ex * ex + ey * ey;
  };
  let best = Math.min(evalAt(0), evalAt(1));
  if (dy !== 0) {
    const tMin = Math.max(0, Math.min(1, (yMin - ay) / dy));
    const tMax = Math.max(0, Math.min(1, (yMax - ay) / dy));
    best = Math.min(best, evalAt(tMin), evalAt(tMax));
  }
  if (dx !== 0) {
    const tAlignX = Math.max(0, Math.min(1, (tx - ax) / dx));
    best = Math.min(best, evalAt(tAlignX));
  }
  const lenSq = dx * dx + dy * dy;
  if (lenSq > 0) {
    const tTop = Math.max(0, Math.min(1, ((tx - ax) * dx + (yMin - ay) * dy) / lenSq));
    const tBot = Math.max(0, Math.min(1, ((tx - ax) * dx + (yMax - ay) * dy) / lenSq));
    best = Math.min(best, evalAt(tTop), evalAt(tBot));
  }
  return best;
}

function getFloorKey(mineId: string, floor: number): string {
  return `${mineId}:${floor}`;
}

function clearTransientZoneEntities(sim: GameSimulation): void {
  for (const m of sim.monsters) {
    m.active = false;
    m.dyingTimer = 0;
    m.shieldTimer = 0;
    m.stunTimer = 0;
    m.poisonTimer = 0;
    m.poisonTickTimer = 0;
    m.burnTimer = 0;
    m.burnTickTimer = 0;
    m.slowTimer = 0;
    m.dayDespawnTimer = 0;
    m.hopZ = 0;
    m.hopVz = 0;
    m.homeSiteId = undefined;
  }
  sim.flashingSoftRocks?.clear();
  for (const ep of sim.enemyProjectiles) ep.active = false;
  for (const pp of sim.playerProjectiles) pp.active = false;
  for (const wp of sim.webPatches) wp.active = false;
  for (const a of sim.animals) a.active = false;
  for (const c of sim.microCritters) c.active = false;
  for (const d of sim.drops) d.active = false;
  for (const p of sim.particles) p.active = false;
  for (const c of sim.callouts) c.active = false;
  sim.openChestKey = null;
  sim.openFurnaceKey = null;
  sim.openWorkbenchKey = null;
  sim.openGuideNpcId = null;
  sim.openPetId = null;
  sim.openPrimordialStoneIndex = null;
  sim.tetherTarget = null;
  sim.fishing = null;
  sim.bossSummon = null;
}

function placeTowedWheelbarrowNearPlayer(sim: GameSimulation, wb: WheelbarrowEntity | null): void {
  if (!wb) return;
  const p = sim.player;
  const candidates = [
    { x: p.x + 14, y: p.y + 4 },
    { x: p.x - 14, y: p.y + 4 },
    { x: p.x, y: p.y + 14 },
    { x: p.x + 10, y: p.y },
    { x: p.x, y: p.y },
  ];
  for (const c of candidates) {
    if (!isSimPointBlocked(sim, c.x, c.y)) {
      wb.x = c.x;
      wb.y = c.y;
      wb.facingAngle = Math.atan2(p.y - wb.y, p.x - wb.x);
      return;
    }
  }
  wb.x = p.x;
  wb.y = p.y;
}

function saveActiveZoneState(sim: GameSimulation, excludeWheelbarrowId: string | null): void {
  const savedWbs = excludeWheelbarrowId
    ? sim.wheelbarrows.filter((w) => w.id !== excludeWheelbarrowId)
    : [...sim.wheelbarrows];

  if (sim.activeZone === 'surface') {
    sim.surfaceSnapshot = {
      tuftsByTile: sim.tuftsByTile,
      treesByTile: sim.treesByTile,
      stonesByTile: sim.stonesByTile,
      floorsByTile: sim.floorsByTile,
      groundByTile: sim.groundByTile,
      generatedSurfaceTiles: sim.generatedSurfaceTiles,
      farmPlotsByTile: sim.farmPlotsByTile,
      structuresByTile: sim.structuresByTile,
      villageRoofsById: sim.villageRoofsById,
      wheelbarrows: savedWbs,
      boats: sim.boats,
      npcs: sim.npcs,
    };
  } else if (sim.activeMineId && sim.activeMineLayout) {
    sim.mineFloors.set(getFloorKey(sim.activeMineId, sim.mineFloor), {
      mineId: sim.activeMineId,
      floor: sim.mineFloor,
      layout: sim.activeMineLayout,
      carvedSoftRocks: sim.carvedSoftRocks,
      softRocksByTile: sim.softRocksByTile,
      depletedStoneKeys: sim.depletedMineStoneKeys,
      tuftsByTile: sim.tuftsByTile,
      stonesByTile: sim.stonesByTile,
      floorsByTile: sim.floorsByTile,
      structuresByTile: sim.structuresByTile,
      wheelbarrows: savedWbs,
    });
  }
}

export function activateMineFloor(
  sim: GameSimulation,
  mineId: string,
  floor: number,
): void {
  const clampedFloor = Math.max(1, Math.min(MAX_MINE_FLOOR, Math.floor(floor)));
  const attachedWb = getAttachedWheelbarrow(sim);

  // Only snapshot if we are already initialized (avoids overwriting surface on initial saved load)
  if (sim.activeZone === 'mine' || sim.surfaceSnapshot === null) {
    saveActiveZoneState(sim, attachedWb?.id ?? null);
  }

  const key = getFloorKey(mineId, clampedFloor);
  let runtime = sim.mineFloors.get(key);
  if (!runtime) {
    const layout = generateMineLayout(sim.worldSeed, mineId, clampedFloor);
    const softRocksByTile = new TileGridMap<MineSoftRock>();
    for (const [k, sr] of layout.initialSoftRocks) {
      softRocksByTile.set(k, { ...sr });
    }
    const stonesByTile = new TileGridMap<StoneEntity | null>();
    for (const [k, st] of layout.initialStones) {
      stonesByTile.set(k, { ...st });
    }
    const tuftsByTile = new TileGridMap<GrassTuft[]>();
    for (const [k, m] of layout.initialMushrooms) {
      tuftsByTile.set(k, [{ ...m }]);
    }
    const structuresByTile = new TileGridMap<PlacedStructure>();
    for (const curiosity of layout.initialCuriosities.values()) {
      applyMineCuriositySpawn(structuresByTile, curiosity);
    }
    runtime = {
      mineId,
      floor: clampedFloor,
      layout,
      carvedSoftRocks: new TileCoordSet(),
      softRocksByTile,
      depletedStoneKeys: new TileCoordSet(),
      tuftsByTile,
      stonesByTile,
      floorsByTile: new TileGridMap<PlacedFloor>(),
      structuresByTile,
      wheelbarrows: [],
    };
    sim.mineFloors.set(key, runtime);
  }

  sim.activeZone = 'mine';
  sim.activeMineId = mineId;
  sim.mineFloor = clampedFloor;
  sim.activeMineLayout = runtime.layout;
  sim.carvedSoftRocks = runtime.carvedSoftRocks;
  sim.softRocksByTile = runtime.softRocksByTile;
  sim.depletedMineStoneKeys = runtime.depletedStoneKeys;
  sim.tuftsByTile = runtime.tuftsByTile;
  sim.treesByTile = new TileGridMap<TreeEntity | null>();
  sim.stonesByTile = runtime.stonesByTile;
  sim.floorsByTile = runtime.floorsByTile;
  sim.groundByTile = new TileGridMap<PlacedGround>();
  sim.generatedSurfaceTiles = new TileCoordSet();
  sim.farmPlotsByTile = new TileGridMap<FarmPlot>();
  sim.structuresByTile = runtime.structuresByTile;
  sim.villageRoofsById = new Map<string, VillageRoof>();

  const baseWbs = attachedWb
    ? runtime.wheelbarrows.filter((w) => w.id !== attachedWb.id)
    : [...runtime.wheelbarrows];
  if (attachedWb) {
    baseWbs.push(attachedWb);
  }
  sim.wheelbarrows = baseWbs;
  sim.boats = [];
  sim.ridingBoatId = null;
  sim.npcs = [];

  clearTransientZoneEntities(sim);

  const spawnTile = { tx: runtime.layout.upLadder.tx, ty: runtime.layout.upLadder.ty + 3 };

  sim.player.x = spawnTile.tx * TILE_SIZE + TILE_SIZE / 2;
  sim.player.y = spawnTile.ty * TILE_SIZE + TILE_SIZE / 2;
  sim.player.vx = 0;
  sim.player.vy = 0;
  sim.player.facingAngle = Math.PI / 2;
  sim.player.invulnTimer = 0.8;
  sim.player.swingPhase = 'idle';
  sim.monsterSpawnTimer = 3.2;

  const currentAttached = getAttachedWheelbarrow(sim);
  placeTowedWheelbarrowNearPlayer(sim, currentAttached);
  syncActivePetsZoneAndPos(sim);

  sim.cameraX = sim.player.x - WORLD_WIDTH / 2;
  sim.cameraY = sim.player.y - WORLD_HEIGHT / 2;
  sim.terrainCacheVersion += 1;
  sim.lastStreamTx = 999999;
  sim.lastStreamTy = 999999;
  ensureVisibleTiles(sim, true);
}

export function enterMineSite(sim: GameSimulation, site: WorldSite): boolean {
  if (site.kind !== 'mine') return false;
  sim.surfaceReturnPos = {
    x: site.centerTx * TILE_SIZE + TILE_SIZE / 2,
    y: (site.centerTy + 2) * TILE_SIZE + TILE_SIZE / 2,
  };
  activateMineFloor(sim, site.id, 1);
  spawnParticleBurst(sim, sim.player.x, sim.player.y, 8, '#a8b7cc', 'dust');
  spawnCallout(sim, sim.player.x, sim.player.y - 16, 'Mina Subterránea', '#b8e0ff');
  return true;
}

export function changeMineFloor(sim: GameSimulation, targetFloor: number): boolean {
  if (sim.activeZone !== 'mine' || !sim.activeMineId) return false;
  if (targetFloor < 1) {
    return exitMineToSurface(sim);
  }
  if (targetFloor > MAX_MINE_FLOOR) return false;
  activateMineFloor(sim, sim.activeMineId, targetFloor);
  spawnParticleBurst(sim, sim.player.x, sim.player.y, 8, '#b8e0ff', 'dust');
  spawnCallout(sim, sim.player.x, sim.player.y - 16, `Mina · Nv. ${sim.mineFloor}`, '#b8e0ff');
  return true;
}

export function exitMineToSurface(sim: GameSimulation): boolean {
  if (sim.activeZone !== 'mine') return false;
  const attachedWb = getAttachedWheelbarrow(sim);
  saveActiveZoneState(sim, attachedWb?.id ?? null);

  const snap = sim.surfaceSnapshot;
  sim.activeZone = 'surface';
  sim.activeMineId = null;
  sim.mineFloor = 0;
  sim.activeMineLayout = null;
  sim.carvedSoftRocks = new TileCoordSet();
  sim.softRocksByTile = new TileGridMap<MineSoftRock>();
  sim.depletedMineStoneKeys = new TileCoordSet();

  if (snap) {
    sim.tuftsByTile = snap.tuftsByTile;
    sim.treesByTile = snap.treesByTile;
    sim.stonesByTile = snap.stonesByTile;
    sim.floorsByTile = snap.floorsByTile;
    sim.groundByTile = snap.groundByTile;
    sim.generatedSurfaceTiles = snap.generatedSurfaceTiles;
    sim.farmPlotsByTile = snap.farmPlotsByTile;
    sim.structuresByTile = snap.structuresByTile;
    sim.villageRoofsById = snap.villageRoofsById;
    const baseWbs = attachedWb
      ? snap.wheelbarrows.filter((w) => w.id !== attachedWb.id)
      : [...snap.wheelbarrows];
    if (attachedWb) baseWbs.push(attachedWb);
    sim.wheelbarrows = baseWbs;
    sim.boats = snap.boats ? [...snap.boats] : [];
    sim.npcs = snap.npcs ? [...snap.npcs] : [createInitialGuideNpc(sim.worldSeed, sim.structuresByTile, sim.worldGenConfig)];
  } else {
    sim.tuftsByTile = new TileGridMap<GrassTuft[]>();
    sim.treesByTile = new TileGridMap<TreeEntity | null>();
    sim.stonesByTile = new TileGridMap<StoneEntity | null>();
    sim.floorsByTile = new TileGridMap<PlacedFloor>();
    sim.groundByTile = new TileGridMap<PlacedGround>();
    sim.generatedSurfaceTiles = new TileCoordSet();
    sim.farmPlotsByTile = new TileGridMap<FarmPlot>();
    sim.structuresByTile = new TileGridMap<PlacedStructure>();
    sim.villageRoofsById = new Map<string, VillageRoof>();
    sim.wheelbarrows = attachedWb ? [attachedWb] : [];
    sim.boats = [];
    sim.npcs = [createInitialGuideNpc(sim.worldSeed, sim.structuresByTile, sim.worldGenConfig)];
  }
  sim.ridingBoatId = null;
  sim.surfaceSnapshot = null;

  clearTransientZoneEntities(sim);

  sim.player.x = sim.surfaceReturnPos.x;
  sim.player.y = sim.surfaceReturnPos.y;
  sim.player.vx = 0;
  sim.player.vy = 0;
  sim.player.invulnTimer = 0.8;
  sim.player.swingPhase = 'idle';

  placeTowedWheelbarrowNearPlayer(sim, attachedWb);
  syncActivePetsZoneAndPos(sim);
  sim.terrainCacheVersion += 1;
  sim.lastStreamTx = 999999;
  sim.lastStreamTy = 999999;
  ensureVisibleTiles(sim, true);

  sim.cameraX = sim.player.x - WORLD_WIDTH / 2;
  sim.cameraY = sim.player.y - WORLD_HEIGHT / 2;
  spawnParticleBurst(sim, sim.player.x, sim.player.y, 8, '#fff2b8', 'spark');
  spawnCallout(sim, sim.player.x, sim.player.y - 16, 'Superficie', '#e4ffd6');
  return true;
}

export function findNearestStructure(
  sim: GameSimulation,
  kinds: StructureKind[] | ((kind: StructureKind) => boolean),
  maxDist = 42,
): PlacedStructure | null {
  let best: PlacedStructure | null = null;
  let bestDist = maxDist;
  const matches = typeof kinds === 'function' ? kinds : (k: StructureKind) => kinds.includes(k);
  forEachStructureNear(sim, sim.player.x, sim.player.y, maxDist, (st) => {
    if (!matches(st.kind)) return;
    const d = Math.hypot(st.x - sim.player.x, st.y - sim.player.y);
    if (d <= bestDist) {
      bestDist = d;
      best = st;
    }
  });
  return best;
}

export function advanceFarmCropsForNewDay(sim: GameSimulation): number {
  let grownCount = 0;
  const farmMap = sim.activeZone === 'mine' && sim.surfaceSnapshot ? sim.surfaceSnapshot.farmPlotsByTile : sim.farmPlotsByTile;
  for (const plot of farmMap.values()) {
    if (plot.cropKind && plot.stage < 3 && sim.dayNumber > plot.lastGrownDay) {
      const daysElapsed = sim.dayNumber - plot.lastGrownDay;
      plot.stage = Math.min(3, plot.stage + daysElapsed);
      plot.lastGrownDay = sim.dayNumber;
      grownCount += 1;
    }
  }
  regrowAnimalsForNewDay(sim.animals, sim.dayNumber);
  for (const pet of sim.pets) {
    if (pet.kind === 'sheep' && pet.sheared && sim.dayNumber > pet.shearedDay) {
      pet.sheared = false;
    }
    if (pet.mode === 'home') {
      pet.hp = pet.maxHp;
      pet.knockedOutTimer = 0;
    }
  }
  return grownCount;
}

function cutTuftsOnTileForGroundChange(sim: GameSimulation, tx: number, ty: number): void {
  const key = tileKey(tx, ty);
  const tufts = sim.tuftsByTile.get(key);
  if (!tufts) return;
  for (const tuft of tufts) {
    if (!tuft.isCut) {
      tuft.isCut = true;
      tuft.regrowTimer = 999;
      const herb = getHerbItemForTuftKind(tuft.kind);
      if (herb) {
        spawnWorldDrop(sim, tuft.x, tuft.y, herb, tuft.kind === 'berry_bush' ? 2 : 1);
      } else {
        spawnWorldDrop(sim, tuft.x, tuft.y, Math.random() < 0.35 ? 'wheat_seeds' : 'fiber', 1);
      }
    }
  }
}

export function tillTileWithHoe(sim: GameSimulation, tx: number, ty: number): boolean {
  if (sim.activeZone === 'mine') return false;
  const key = tileKey(tx, ty);
  const info = getTileInfo(tx, ty, sim.worldSeed, sim.worldGenConfig);
  if (info.terrain === 'water' || info.terrain === 'bridge') return false;
  if (getStructureAtSimTile(sim, tx, ty) || sim.floorsByTile.has(key) || sim.farmPlotsByTile.has(key)) {
    return false;
  }
  const tree = sim.treesByTile.get(key);
  const stone = sim.stonesByTile.get(key);
  if ((tree && !tree.chopped) || (stone && !stone.depleted)) return false;

  // Clear uncut tufts cleanly into fiber when tilling
  const tufts = sim.tuftsByTile.get(key);
  if (tufts) {
    for (const tuft of tufts) {
      if (!tuft.isCut) {
        tuft.isCut = true;
        tuft.regrowTimer = 999;
        spawnWorldDrop(sim, tuft.x, tuft.y, Math.random() < 0.35 ? 'wheat_seeds' : 'fiber', 1);
      }
    }
  }

  sim.groundByTile.delete(key);
  sim.farmPlotsByTile.set(key, {
    tx,
    ty,
    cropKind: null,
    stage: 0,
    plantedDay: sim.dayNumber,
    lastGrownDay: sim.dayNumber,
  });
  markTerrainTileWithNeighborsDirty(sim, tx, ty);
  spawnParticleBurst(sim, tx * TILE_SIZE + TILE_SIZE / 2, ty * TILE_SIZE + TILE_SIZE / 2, 6, '#7a5230', 'dust');
  return true;
}

export function isTileDiggableWithShovel(sim: GameSimulation, tx: number, ty: number): boolean {
  if (sim.activeZone !== 'surface') return false;
  const info = getTileInfo(tx, ty, sim.worldSeed, sim.worldGenConfig);
  if (info.terrain === 'water' || info.terrain === 'bridge') return false;
  const key = tileKey(tx, ty);
  if (getStructureAtSimTile(sim, tx, ty) || sim.floorsByTile.has(key)) return false;
  const tree = sim.treesByTile.get(key);
  const stone = sim.stonesByTile.get(key);
  if ((tree && !tree.chopped) || (stone && !stone.depleted)) return false;

  const plot = sim.farmPlotsByTile.get(key);
  if (plot) {
    return plot.cropKind === null;
  }
  const existingGround = sim.groundByTile.get(key);
  if (!existingGround && isProceduralStonePatch(getSurfaceGroundPatchKind(tx, ty, sim.worldSeed, info))) {
    return false;
  }
  return existingGround?.kind !== 'loose_dirt';
}

export function digTileWithShovel(sim: GameSimulation, tx: number, ty: number): boolean {
  if (!isTileDiggableWithShovel(sim, tx, ty)) return false;
  const key = tileKey(tx, ty);
  cutTuftsOnTileForGroundChange(sim, tx, ty);
  sim.farmPlotsByTile.delete(key);
  sim.groundByTile.set(key, { tx, ty, kind: 'loose_dirt' });
  markTerrainTileWithNeighborsDirty(sim, tx, ty);

  const cx = tx * TILE_SIZE + TILE_SIZE / 2;
  const cy = ty * TILE_SIZE + TILE_SIZE / 2;
  spawnWorldDrop(sim, cx, cy, 'dirt', 1, 0.25);
  spawnParticleBurst(sim, cx, cy, 7, '#7d5638', 'dust');
  return true;
}

export function plantSeedOnTile(
  sim: GameSimulation,
  tx: number,
  ty: number,
  cropKind: CropKind,
): boolean {
  const key = tileKey(tx, ty);
  const plot = sim.farmPlotsByTile.get(key);
  if (!plot || plot.cropKind !== null || getStructureAtSimTile(sim, tx, ty)) {
    return false;
  }
  plot.cropKind = cropKind;
  plot.stage = 0;
  plot.plantedDay = sim.dayNumber;
  plot.lastGrownDay = sim.dayNumber;
  spawnParticleBurst(sim, tx * TILE_SIZE + TILE_SIZE / 2, ty * TILE_SIZE + TILE_SIZE / 2, 5, '#9be86b', 'spark');
  return true;
}

export function harvestCropPlot(sim: GameSimulation, plot: FarmPlot): boolean {
  if (!plot.cropKind || plot.stage < 3) return false;
  const cx = plot.tx * TILE_SIZE + TILE_SIZE / 2;
  const cy = plot.ty * TILE_SIZE + TILE_SIZE / 2;
  const crop = plot.cropKind;
  const wbSlots = getAttachedWheelbarrow(sim)?.slots ?? [];

  const giveOrDrop = (itemId: ItemId, count: number): number => {
    discoverItem(sim, itemId);
    const added = addItemToInventory(sim.player.hotbar, sim.player.backpack, itemId, count, wbSlots);
    const rem = count - added;
    if (rem > 0) {
      spawnWorldDrop(sim, cx, cy, itemId, rem, 0.35);
    }
    return added;
  };

  const spec = CROP_HARVEST_SPECS[crop];
  const harvested = giveOrDrop(spec.produceId, spec.produceCount);
  const seeds = giveOrDrop(spec.seedId, spec.seedCount);
  if (harvested > 0 || seeds > 0) {
    spawnCallout(sim, cx, cy - 12, `+${harvested} ${spec.label} · +${seeds} Sem.`, spec.color);
  }

  plot.cropKind = null;
  plot.stage = 0;
  spawnParticleBurst(sim, cx, cy, 8, spec.color, 'petal');
  return true;
}

export function isNearWater(sim: GameSimulation): boolean {
  const ptx = Math.floor(sim.player.x / TILE_SIZE);
  const pty = Math.floor(sim.player.y / TILE_SIZE);
  if (sim.activeZone === 'surface') {
    if (sim.weather === 'rain') return true;
    if (isNearWaterTile(ptx, pty, 2, sim.worldSeed, sim.worldGenConfig)) return true;
  } else if (sim.activeZone === 'mine' && sim.activeMineLayout) {
    for (let tx = ptx - 2; tx <= ptx + 2; tx++) {
      for (let ty = pty - 2; ty <= pty + 2; ty++) {
        if (getMineTileAt(tx, ty, sim.activeMineLayout, sim.carvedSoftRocks) === 'cave_water') {
          return true;
        }
      }
    }
  }
  let nearWell = false;
  forEachStructureNear(sim, sim.player.x, sim.player.y, 56, (st) => {
    if (isWaterWellKind(st.kind) && Math.hypot(st.x - sim.player.x, st.y - sim.player.y) <= 56) {
      nearWell = true;
      return true;
    }
  });
  return nearWell;
}

export function tryCraftById(sim: GameSimulation, recipeId: string): boolean {
  syncDiscoveredFromCarry(sim, undefined, true);
  const recipe = CRAFTING_RECIPES.find((r) => r.id === recipeId);
  if (!recipe || !sim.unlockedRecipeIds.has(recipe.id)) return false;
  const wb = getAccessibleWheelbarrow(sim);
  const extraSlots = wb?.slots ?? [];

  const openWbSt = sim.openWorkbenchKey ? sim.structuresByTile.get(sim.openWorkbenchKey) : null;
  const nearWorkbench = isNearStation(sim, 'workbench') || isWorkbenchStructureKind(openWbSt?.kind);
  const nearCampfire = isNearStation(sim, 'campfire');
  const nearFurnace =
    isNearStation(sim, 'furnace') ||
    Boolean(sim.openFurnaceKey && sim.structuresByTile.get(sim.openFurnaceKey)?.kind === 'furnace');
  const nearbyStations: Record<CraftingStationId | 'water', boolean> = {
    hand: true,
    workbench: nearWorkbench,
    campfire: nearCampfire,
    furnace: nearFurnace,
    anvil: isNearStation(sim, 'anvil') || openWbSt?.kind === 'anvil',
    alchemy_table: isNearStation(sim, 'alchemy_table') || openWbSt?.kind === 'alchemy_table',
    loom: isNearStation(sim, 'loom') || openWbSt?.kind === 'loom',
    arcane_table: isNearStation(sim, 'arcane_table') || openWbSt?.kind === 'arcane_table',
    water: isNearWater(sim),
  };

  if (recipe.id === 'traveler_backpack') {
    if (sim.player.backpack.length > 0) return false;
    if (
      !canCraftRecipe(
        recipe,
        sim.player.hotbar,
        sim.player.backpack,
        nearWorkbench,
        nearCampfire,
        extraSlots,
        nearFurnace,
        nearbyStations,
      )
    ) {
      return false;
    }
    for (const ing of recipe.ingredients) {
      consumeItemFromInventory(sim.player.hotbar, sim.player.backpack, ing.itemId, ing.count, extraSlots);
    }
    sim.player.backpack = createEmptyBackpack(MAX_BACKPACK_SIZE);
    sim.itemsCrafted += 1;
    discoverItem(sim, recipe.outputId);
    spawnParticleBurst(sim, sim.player.x, sim.player.y, 12, '#ffe570', 'spark');
    spawnCallout(sim, sim.player.x, sim.player.y - 16, 'Mochila +15 esp.', '#ffe899');
    return true;
  }

  const ok = craftRecipe(
    recipe,
    sim.player.hotbar,
    sim.player.backpack,
    nearWorkbench,
    nearCampfire,
    extraSlots,
    nearFurnace,
    nearbyStations,
  );
  if (ok) {
    sim.itemsCrafted += 1;
    discoverItem(sim, recipe.outputId);
    spawnParticleBurst(sim, sim.player.x, sim.player.y, 10, '#ffe570', 'spark');
  }
  return ok;
}

export function applyFoodBuff(sim: GameSimulation, spec: FoodBuffSpec): void {
  const existing = sim.player.activeBuffs.find((b) => b.kind === spec.kind);
  if (existing) {
    existing.remaining = spec.duration;
    existing.duration = spec.duration;
    existing.power = Math.max(existing.power, spec.power);
    existing.label = spec.label;
  } else {
    sim.player.activeBuffs.push({
      kind: spec.kind,
      remaining: spec.duration,
      duration: spec.duration,
      label: spec.label,
      power: spec.power,
    });
  }
}

export function openTreasureCrateFromSlot(
  sim: GameSimulation,
  area: SlotArea,
  index: number,
  events?: SimulationAudioEvents,
): boolean {
  if (area === 'accessories' || area === 'equipment') return false;
  const wb = getAccessibleWheelbarrow(sim);
  const arr = area === 'hotbar' ? sim.player.hotbar : area === 'backpack' ? sim.player.backpack : wb?.slots ?? null;
  if (!arr) return false;
  const slot = arr[index];
  if (!slot) return false;
  const def = ITEM_DEFINITIONS[slot.itemId];
  if (!def.usableLoot) return false;

  const isGeode = slot.itemId === 'geode';
  slot.count -= 1;
  if (slot.count <= 0) arr[index] = null;

  const rewards = isGeode ? rollGeodeLoot() : rollTreasureCrateLoot();
  const wbSlots = wb?.slots ?? [];
  const labelParts: string[] = [];
  for (const reward of rewards) {
    discoverItem(sim, reward.itemId, events);
    const added = addItemToInventory(sim.player.hotbar, sim.player.backpack, reward.itemId, reward.count, wbSlots);
    const rem = reward.count - added;
    if (rem > 0) {
      spawnWorldDrop(sim, sim.player.x, sim.player.y, reward.itemId, rem, 0.3);
    }
    labelParts.push(`+${reward.count} ${ITEM_DEFINITIONS[reward.itemId].shortName}`);
  }
  if (events) events.crateOpened = true;
  spawnParticleBurst(sim, sim.player.x, sim.player.y - 4, 14, isGeode ? '#cf9eff' : '#ffe169', 'spark');
  spawnCallout(sim, sim.player.x, sim.player.y - 16, labelParts.slice(0, 2).join(' · '), isGeode ? '#e6c7ff' : '#ffe885');
  return true;
}

export function tryConsumeFoodFromSlot(
  sim: GameSimulation,
  area: SlotArea,
  index: number,
  events?: SimulationAudioEvents,
): boolean {
  if (area === 'accessories' || area === 'equipment') return false;
  const wb = getAccessibleWheelbarrow(sim);
  const arr = area === 'hotbar' ? sim.player.hotbar : area === 'backpack' ? sim.player.backpack : wb?.slots ?? null;
  if (!arr) return false;
  const slot = arr[index];
  if (!slot) return false;
  const def = ITEM_DEFINITIONS[slot.itemId];
  if (def.usableLoot) {
    return openTreasureCrateFromSlot(sim, area, index, events);
  }
  if (def.category !== 'food') return false;
  const buffs = getConsumableBuffs(def);
  if (!isConsumableUsableOrNeeded(sim.player, def)) {
    spawnCallout(sim, sim.player.x, sim.player.y - 16, 'Lleno', '#e8dec1');
    return false;
  }

  const hGain = def.foodHunger ?? 0;
  const hpGain = def.foodHeal ?? 0;
  const manaGain = def.foodMana ?? 0;
  sim.player.hunger = Math.min(sim.player.maxHunger, sim.player.hunger + hGain);
  sim.player.hp = Math.min(sim.player.maxHp, sim.player.hp + hpGain);
  sim.player.mana = Math.min(sim.player.maxMana, sim.player.mana + manaGain);
  for (const buffSpec of buffs) {
    applyFoodBuff(sim, buffSpec);
    if (events) events.buffApplied = true;
  }
  slot.count -= 1;
  if (slot.count <= 0) arr[index] = null;

  const hasBuff = buffs.length > 0;
  spawnParticleBurst(
    sim,
    sim.player.x,
    sim.player.y - 4,
    hasBuff ? 9 : 6,
    manaGain > 0 ? '#7ad7ff' : hasBuff ? '#ffd866' : '#9be86b',
    'spark',
  );
  const msgParts: string[] = [];
  if (hGain > 0) msgParts.push(`+${hGain} Hambre`);
  if (hpGain > 0) msgParts.push(`+${hpGain}♥`);
  if (manaGain > 0) msgParts.push(`+${manaGain} Maná`);
  for (const b of buffs) msgParts.push(b.label);
  spawnCallout(
    sim,
    sim.player.x,
    sim.player.y - 16,
    msgParts.join(' · ') || def.shortName,
    manaGain > 0 ? '#9ef0ff' : hasBuff ? '#ffe985' : '#b8ff8a',
  );
  return true;
}

function isWallOrFenceKind(kind: StructureKind | undefined): boolean {
  return (
    isWallStructureKind(kind) ||
    isFenceStructureKind(kind) ||
    isGateStructureKind(kind) ||
    isPillarStructureKind(kind)
  );
}

function getEffectivePlacementRotation(
  sim: GameSimulation,
  itemId: ItemId,
  explicitRotation?: number,
): number {
  const def = ITEM_DEFINITIONS[itemId];
  if (explicitRotation !== undefined) {
    return ((Math.floor(explicitRotation) % 4) + 4) % 4;
  }
  if (def?.placeKind && isStructureRotatable(def.placeKind)) {
    return ((Math.floor(sim.placementRotation) % 4) + 4) % 4;
  }
  return 0;
}

export function isValidPlacementAtTile(
  sim: GameSimulation,
  itemId: ItemId,
  tx: number,
  ty: number,
  rotation?: number,
): { valid: boolean; w: number; h: number } {
  const def = ITEM_DEFINITIONS[itemId];
  if (!def) return { valid: false, w: 1, h: 1 };
  const key = tileKey(tx, ty);
  const rot = getEffectivePlacementRotation(sim, itemId, rotation);
  const fp = def.placeKind ? getStructureFootprint(def.placeKind, rot) : { w: 1, h: 1 };

  const playerTx = Math.floor(sim.player.x / TILE_SIZE);
  const playerTy = Math.floor(sim.player.y / TILE_SIZE);

  const isTileWalkable = (cx: number, cy: number): boolean => {
    const ck = tileKey(cx, cy);
    if (sim.activeZone === 'mine' && sim.activeMineLayout) {
      const mTile = getMineTileAt(cx, cy, sim.activeMineLayout, sim.carvedSoftRocks);
      return mTile === 'cave_floor' && !sim.softRocksByTile.has(ck);
    }
    return getTileInfo(cx, cy, sim.worldSeed, sim.worldGenConfig).terrain !== 'water';
  };

  const isTileOnMineLadder = (cx: number, cy: number): boolean => {
    if (sim.activeZone !== 'mine' || !sim.activeMineLayout) return false;
    const up = sim.activeMineLayout.upLadder;
    const down = sim.activeMineLayout.downLadder;
    if (Math.abs(cx - up.tx) <= 1 && Math.abs(cy - up.ty) <= 1) return true;
    return Boolean(down && Math.abs(cx - down.tx) <= 1 && Math.abs(cy - down.ty) <= 1);
  };

  const hasTreeOrStoneAt = (cx: number, cy: number): boolean => {
    const ck = tileKey(cx, cy);
    const tree = sim.treesByTile.get(ck);
    const stone = sim.stonesByTile.get(ck);
    return Boolean((tree && !tree.chopped) || (stone && !stone.depleted));
  };

  let valid = false;
  if (def.toolKind === 'hoe') {
    valid =
      sim.activeZone === 'surface' &&
      isTileWalkable(tx, ty) &&
      !getStructureAtSimTile(sim, tx, ty) &&
      !sim.floorsByTile.has(key) &&
      !sim.farmPlotsByTile.has(key) &&
      !hasTreeOrStoneAt(tx, ty);
  } else if (def.category === 'seed') {
    const plot = sim.farmPlotsByTile.get(key);
    valid =
      sim.activeZone === 'surface' &&
      Boolean(plot && plot.cropKind === null && !getStructureAtSimTile(sim, tx, ty));
  } else if (def.groundKind) {
    if (sim.activeZone !== 'surface') {
      valid = false;
    } else {
      const tInfo = getTileInfo(tx, ty, sim.worldSeed, sim.worldGenConfig);
      const baseOk =
        tInfo.terrain !== 'water' &&
        tInfo.terrain !== 'bridge' &&
        !getStructureAtSimTile(sim, tx, ty) &&
        !sim.floorsByTile.has(key) &&
        !sim.farmPlotsByTile.has(key) &&
        !hasTreeOrStoneAt(tx, ty);
      if (!baseOk) {
        valid = false;
      } else if (def.groundKind === 'restore_grass') {
        const g = sim.groundByTile.get(key);
        valid = Boolean(g && g.kind !== 'cleared_meadow');
      } else {
        valid = sim.groundByTile.get(key)?.kind !== def.groundKind;
      }
    }
  } else if (def.floorKind) {
    const existingFloor = sim.floorsByTile.get(key);
    valid =
      isTileWalkable(tx, ty) &&
      !isTileOnMineLadder(tx, ty) &&
      (!existingFloor || existingFloor.kind !== def.floorKind) &&
      !sim.farmPlotsByTile.has(key) &&
      !hasTreeOrStoneAt(tx, ty);
  } else if (itemId === 'wood_boat') {
    const tInfo = sim.activeZone === 'surface' ? getTileInfo(tx, ty, sim.worldSeed, sim.worldGenConfig) : null;
    const tileCenterX = tx * TILE_SIZE + TILE_SIZE / 2;
    const tileCenterY = ty * TILE_SIZE + TILE_SIZE / 2;
    const boatOccupied = sim.boats.some(
      (b) => Math.hypot(b.x - tileCenterX, b.y - tileCenterY) < 12,
    );
    valid =
      sim.activeZone === 'surface' &&
      Boolean(tInfo && tInfo.terrain === 'water') &&
      !isMineCliffTile(tx, ty, sim.worldSeed, sim.worldGenConfig) &&
      !getStructureAtSimTile(sim, tx, ty) &&
      !sim.floorsByTile.has(key) &&
      !boatOccupied;
  } else if (itemId === 'wheelbarrow') {
    const tileCenterX = tx * TILE_SIZE + TILE_SIZE / 2;
    const tileCenterY = ty * TILE_SIZE + TILE_SIZE / 2;
    const wbOccupied = sim.wheelbarrows.some(
      (wb) => Math.hypot(wb.x - tileCenterX, wb.y - tileCenterY) < 12,
    );
    valid =
      isTileWalkable(tx, ty) &&
      !isTileOnMineLadder(tx, ty) &&
      !getStructureAtSimTile(sim, tx, ty) &&
      !sim.farmPlotsByTile.has(key) &&
      !hasTreeOrStoneAt(tx, ty) &&
      !wbOccupied;
  } else if (def.category === 'placeable') {
    const blocks = Boolean(def.blocksMovement);
    valid = true;
    for (let dy = 0; dy < fp.h && valid; dy++) {
      for (let dx = 0; dx < fp.w; dx++) {
        const cx = tx + dx;
        const cy = ty + dy;
        const ck = tileKey(cx, cy);
        if (
          !isTileWalkable(cx, cy) ||
          isTileOnMineLadder(cx, cy) ||
          Boolean(getStructureAtSimTile(sim, cx, cy)) ||
          sim.farmPlotsByTile.has(ck) ||
          hasTreeOrStoneAt(cx, cy) ||
          (blocks && cx === playerTx && cy === playerTy)
        ) {
          valid = false;
          break;
        }
      }
    }
  }

  return { valid, w: fp.w, h: fp.h };
}

function findSmartPlacementTile(
  sim: GameSimulation,
  itemId: ItemId,
  rot: number,
  focusTile?: { tx: number; ty: number } | null,
): { tx: number; ty: number; w: number; h: number } | null {
  const def = ITEM_DEFINITIONS[itemId];
  if (!def) return null;
  const fp = def.placeKind ? getStructureFootprint(def.placeKind, rot) : { w: 1, h: 1 };
  const p = sim.player;

  const aimAngle = focusTile
    ? Math.atan2((focusTile.ty + 0.5) * TILE_SIZE - p.y, (focusTile.tx + 0.5) * TILE_SIZE - p.x)
    : p.facingAngle;
  const idealDist = def.floorKind || def.groundKind ? 14 : 18;
  const focusX = focusTile ? (focusTile.tx + 0.5) * TILE_SIZE : p.x + Math.cos(aimAngle) * idealDist;
  const focusY = focusTile ? (focusTile.ty + 0.5) * TILE_SIZE : p.y + Math.sin(aimAngle) * idealDist;

  const ptx = Math.floor(p.x / TILE_SIZE);
  const pty = Math.floor(p.y / TILE_SIZE);
  const searchRadius = focusTile ? 3 : Math.min(5, Math.ceil(BUILD_RANGE_PX / TILE_SIZE));
  const originTx = focusTile ? focusTile.tx : ptx;
  const originTy = focusTile ? focusTile.ty : pty;

  let best: { tx: number; ty: number; score: number } | null = null;
  const isWallBuild = isWallOrFenceKind(def.placeKind);
  const isFenceGate = isGateStructureKind(def.placeKind);
  const focusMaxDist = focusTile ? (isFenceGate ? 28 : 22) : Infinity;

  for (let tx = originTx - searchRadius; tx <= originTx + searchRadius; tx++) {
    for (let ty = originTy - searchRadius; ty <= originTy + searchRadius; ty++) {
      const cx = (tx + fp.w / 2) * TILE_SIZE;
      const cy = (ty + fp.h / 2) * TILE_SIZE;
      const distPlayer = Math.hypot(cx - p.x, cy - p.y);
      if (distPlayer > BUILD_RANGE_PX) continue;
      if (focusTile && Math.hypot(cx - focusX, cy - focusY) > focusMaxDist) continue;

      const check = isValidPlacementAtTile(sim, itemId, tx, ty, rot);
      if (!check.valid) continue;

      const angleToTile = Math.atan2(cy - p.y, cx - p.x);
      const angDelta = distPlayer < 6 ? 0 : Math.abs(angleDiff(angleToTile, aimAngle));
      if (!focusTile && distPlayer > 10 && angDelta > 1.48) continue;

      let score = Math.hypot(cx - focusX, cy - focusY) * 0.6 + angDelta * 12;

      if (isWallBuild) {
        const n = isWallOrFenceKind(getStructureAtSimTile(sim, tx, ty - 1)?.kind);
        const s = isWallOrFenceKind(getStructureAtSimTile(sim, tx, ty + 1)?.kind);
        const e = isWallOrFenceKind(getStructureAtSimTile(sim, tx + 1, ty)?.kind);
        const w = isWallOrFenceKind(getStructureAtSimTile(sim, tx - 1, ty)?.kind);
        const neighborCount = (n ? 1 : 0) + (s ? 1 : 0) + (e ? 1 : 0) + (w ? 1 : 0);
        // Strongest bonus for closing a 1-tile doorway/wall gap (even stronger for fence_gate)
        if ((n && s) || (e && w)) score -= isFenceGate ? 68 : 42;
        else if (neighborCount > 0) score -= Math.min(2, neighborCount) * (isFenceGate ? 24 : 16);

        // Trace around placed floors cleanly
        const adjFloor =
          sim.floorsByTile.has(tileKey(tx, ty - 1)) ||
          sim.floorsByTile.has(tileKey(tx, ty + 1)) ||
          sim.floorsByTile.has(tileKey(tx + 1, ty)) ||
          sim.floorsByTile.has(tileKey(tx - 1, ty));
        if (adjFloor && !sim.floorsByTile.has(tileKey(tx, ty))) score -= 12;
      } else if (def.floorKind) {
        const fn = sim.floorsByTile.has(tileKey(tx, ty - 1));
        const fs = sim.floorsByTile.has(tileKey(tx, ty + 1));
        const fe = sim.floorsByTile.has(tileKey(tx + 1, ty));
        const fw = sim.floorsByTile.has(tileKey(tx - 1, ty));
        const fCount = (fn ? 1 : 0) + (fs ? 1 : 0) + (fe ? 1 : 0) + (fw ? 1 : 0);
        if (fCount >= 3) score -= 38;
        else if (fCount === 2) score -= 22;
        else if (fCount === 1) score -= 12;

        const adjWall =
          isWallOrFenceKind(getStructureAtSimTile(sim, tx, ty - 1)?.kind) ||
          isWallOrFenceKind(getStructureAtSimTile(sim, tx, ty + 1)?.kind) ||
          isWallOrFenceKind(getStructureAtSimTile(sim, tx + 1, ty)?.kind) ||
          isWallOrFenceKind(getStructureAtSimTile(sim, tx - 1, ty)?.kind);
        if (adjWall) score -= 9;
        if (getStructureAtSimTile(sim, tx, ty)?.blocksMovement) score += 18;
      } else if (def.toolKind === 'hoe' || def.category === 'seed') {
        const adjPlot =
          sim.farmPlotsByTile.has(tileKey(tx, ty - 1)) ||
          sim.farmPlotsByTile.has(tileKey(tx, ty + 1)) ||
          sim.farmPlotsByTile.has(tileKey(tx + 1, ty)) ||
          sim.farmPlotsByTile.has(tileKey(tx - 1, ty));
        if (adjPlot) score -= 14;
      }

      if (!best || score < best.score) {
        best = { tx, ty, score };
      }
    }
  }

  return best ? { tx: best.tx, ty: best.ty, w: fp.w, h: fp.h } : null;
}

export function getPlacementTarget(
  sim: GameSimulation,
  overrideTile?: { tx: number; ty: number } | null,
  rotation?: number,
  touchSmart = false,
): { tx: number; ty: number; valid: boolean; inRange: boolean; w: number; h: number; smartSnapped?: boolean } {
  const px = sim.player.x + Math.cos(sim.player.facingAngle) * 20;
  const py = sim.player.y + Math.sin(sim.player.facingAngle) * 20;
  const baseTx = overrideTile ? overrideTile.tx : Math.floor(px / TILE_SIZE);
  const baseTy = overrideTile ? overrideTile.ty : Math.floor(py / TILE_SIZE);

  const selected = sim.player.hotbar[sim.player.activeHotbarIndex];
  const def = selected ? ITEM_DEFINITIONS[selected.itemId] : null;
  const rot = selected ? getEffectivePlacementRotation(sim, selected.itemId, rotation) : 0;
  const fp = def?.placeKind ? getStructureFootprint(def.placeKind, rot) : { w: 1, h: 1 };

  const baseCenterX = (baseTx + fp.w / 2) * TILE_SIZE;
  const baseCenterY = (baseTy + fp.h / 2) * TILE_SIZE;
  const baseDist = Math.hypot(baseCenterX - sim.player.x, baseCenterY - sim.player.y);
  const baseInRange = overrideTile ? baseDist <= BUILD_RANGE_PX : true;

  if (!selected || !def) {
    return { tx: baseTx, ty: baseTy, valid: false, inRange: baseInRange, w: 1, h: 1, smartSnapped: false };
  }

  // Respect out-of-range manual clicks strictly without snapping them back
  if (overrideTile && !baseInRange) {
    return { tx: baseTx, ty: baseTy, valid: false, inRange: false, w: fp.w, h: fp.h, smartSnapped: false };
  }

  const direct = isValidPlacementAtTile(sim, selected.itemId, baseTx, baseTy, rot);

  // Explicit tile coordinate: validate exact tile first; if touchSmart + smartCursor, gently snap around clumsy taps
  if (overrideTile) {
    if (direct.valid) {
      return {
        tx: baseTx,
        ty: baseTy,
        valid: baseInRange,
        inRange: baseInRange,
        w: direct.w,
        h: direct.h,
        smartSnapped: false,
      };
    }
    if (touchSmart && sim.smartCursor) {
      const smartTouch = findSmartPlacementTile(sim, selected.itemId, rot, overrideTile);
      if (smartTouch) {
        return {
          tx: smartTouch.tx,
          ty: smartTouch.ty,
          valid: true,
          inRange: true,
          w: smartTouch.w,
          h: smartTouch.h,
          smartSnapped: true,
        };
      }
    }
    return {
      tx: baseTx,
      ty: baseTy,
      valid: false,
      inRange: baseInRange,
      w: direct.w,
      h: direct.h,
      smartSnapped: false,
    };
  }

  if (!sim.smartCursor) {
    return {
      tx: baseTx,
      ty: baseTy,
      valid: baseInRange && direct.valid,
      inRange: baseInRange,
      w: direct.w,
      h: direct.h,
      smartSnapped: false,
    };
  }

  // Smart Cursor search: runs for mobile/joystick/Space actions (overrideTile=null) when Smart Cursor is ON
  const smart = findSmartPlacementTile(sim, selected.itemId, rot, null);
  if (smart) {
    return {
      tx: smart.tx,
      ty: smart.ty,
      valid: true,
      inRange: true,
      w: smart.w,
      h: smart.h,
      smartSnapped: true,
    };
  }

  return {
    tx: baseTx,
    ty: baseTy,
    valid: baseInRange && direct.valid,
    inRange: baseInRange,
    w: direct.w,
    h: direct.h,
    smartSnapped: false,
  };
}

export function resolvePickStructureTarget(
  sim: GameSimulation,
  overrideTile?: { tx: number; ty: number } | null,
  maxReach = 30,
): PlacedStructure | null {
  const p = sim.player;
  const maxDist = maxReach + 5;

  const closestPoint = (st: PlacedStructure): { nx: number; ny: number; dist: number } => {
    const stFp = getStructureFootprint(st.kind, st.rotation ?? 0);
    const stW = st.widthTiles ?? stFp.w;
    const stH = st.heightTiles ?? stFp.h;
    const nx = Math.max(st.tx * TILE_SIZE, Math.min(p.x, (st.tx + stW) * TILE_SIZE));
    const ny = Math.max(st.ty * TILE_SIZE, Math.min(p.y, (st.ty + stH) * TILE_SIZE));
    return { nx, ny, dist: Math.hypot(nx - p.x, ny - p.y) };
  };

  if (overrideTile) {
    const direct = getStructureAtSimTile(sim, overrideTile.tx, overrideTile.ty);
    if (direct && closestPoint(direct).dist <= maxDist + 6) return direct;
    // Also check if player clicked the towering upper facade of a nearby primordial stone
    let tallHit: PlacedStructure | null = null;
    forEachStructureNear(sim, p.x, p.y, maxDist + 24, (st) => {
      if (st.kind !== 'primordial_stone') return;
      const stFp = getStructureFootprint(st.kind, st.rotation ?? 0);
      const stW = st.widthTiles ?? stFp.w;
      const stH = st.heightTiles ?? stFp.h;
      const wx = overrideTile.tx * TILE_SIZE + TILE_SIZE * 0.5;
      const wy = overrideTile.ty * TILE_SIZE + TILE_SIZE * 0.5;
      if (
        wx >= st.tx * TILE_SIZE - 8 &&
        wx <= (st.tx + stW) * TILE_SIZE + 8 &&
        wy >= st.ty * TILE_SIZE - 64 &&
        wy <= (st.ty + stH) * TILE_SIZE + 8 &&
        closestPoint(st).dist <= maxDist + 6
      ) {
        tallHit = st;
        return true;
      }
    });
    return tallHit;
  }

  const focusX = p.x + Math.cos(p.facingAngle) * 16;
  const focusY = p.y + Math.sin(p.facingAngle) * 16;

  if (!sim.smartCursor) {
    const ftx = Math.floor(focusX / TILE_SIZE);
    const fty = Math.floor(focusY / TILE_SIZE);
    const front = getStructureAtSimTile(sim, ftx, fty);
    return front && closestPoint(front).dist <= maxDist + 6 ? front : null;
  }

  let best: { st: PlacedStructure; score: number } | null = null;
  forEachStructureNear(sim, p.x, p.y, maxDist + 8, (st) => {
    const { nx, ny, dist } = closestPoint(st);
    if (dist > maxDist) return;
    const refAngle = dist > 0.5 ? Math.atan2(ny - p.y, nx - p.x) : Math.atan2(st.y - p.y, st.x - p.x);
    const ang = Math.abs(angleDiff(refAngle, p.facingAngle));
    if (dist > 14 && ang > 1.38) return;
    const weightedAng = dist <= 12 ? 0 : ang;
    const score = Math.hypot(nx - focusX, ny - focusY) + weightedAng * 10;
    if (!best || score < best.score) {
      best = { st, score };
    }
  });
  return best ? (best as { st: PlacedStructure; score: number }).st : null;
}

export function resolveHammerFloorTarget(
  sim: GameSimulation,
  overrideTile?: { tx: number; ty: number } | null,
  maxReach = 30,
): PlacedFloor | null {
  const p = sim.player;
  const maxDist = maxReach + 6;

  if (overrideTile) {
    const direct = sim.floorsByTile.get(tileKey(overrideTile.tx, overrideTile.ty));
    if (!direct) return null;
    const fx = direct.tx * TILE_SIZE + TILE_SIZE / 2;
    const fy = direct.ty * TILE_SIZE + TILE_SIZE / 2;
    return Math.hypot(fx - p.x, fy - p.y) <= maxDist + 6 ? direct : null;
  }

  const focusX = p.x + Math.cos(p.facingAngle) * 14;
  const focusY = p.y + Math.sin(p.facingAngle) * 14;

  if (!sim.smartCursor) {
    const ftx = Math.floor(focusX / TILE_SIZE);
    const fty = Math.floor(focusY / TILE_SIZE);
    const front = sim.floorsByTile.get(tileKey(ftx, fty));
    if (!front) return null;
    const fx = front.tx * TILE_SIZE + TILE_SIZE / 2;
    const fy = front.ty * TILE_SIZE + TILE_SIZE / 2;
    return Math.hypot(fx - p.x, fy - p.y) <= maxDist + 6 ? front : null;
  }

  let best: { fl: PlacedFloor; score: number } | null = null;
  const evalFloor = (fl: PlacedFloor) => {
    const fx = fl.tx * TILE_SIZE + TILE_SIZE / 2;
    const fy = fl.ty * TILE_SIZE + TILE_SIZE / 2;
    const dist = Math.hypot(fx - p.x, fy - p.y);
    if (dist > maxDist) return;
    const ang = Math.abs(angleDiff(Math.atan2(fy - p.y, fx - p.x), p.facingAngle));
    if (dist > 13 && ang > 1.45) return;
    const blocking = getStructureAtSimTile(sim, fl.tx, fl.ty)?.blocksMovement;
    const weightedAng = dist <= 10 ? 0 : ang;
    const score = Math.hypot(fx - focusX, fy - focusY) + weightedAng * 8 + (blocking ? 14 : 0);
    if (!best || score < best.score) {
      best = { fl, score };
    }
  };

  if (sim.floorsByTile.size <= 64) {
    for (const fl of sim.floorsByTile.values()) {
      evalFloor(fl);
    }
  } else {
    const ptx = Math.floor(p.x / TILE_SIZE);
    const pty = Math.floor(p.y / TILE_SIZE);
    const rTiles = Math.ceil((maxDist + 8) / TILE_SIZE);
    for (let tx = ptx - rTiles; tx <= ptx + rTiles; tx++) {
      for (let ty = pty - rTiles; ty <= pty + rTiles; ty++) {
        const fl = sim.floorsByTile.get(tileKey(tx, ty));
        if (fl) evalFloor(fl);
      }
    }
  }
  return best ? (best as { fl: PlacedFloor; score: number }).fl : null;
}

export function resolveShovelTarget(
  sim: GameSimulation,
  overrideTile?: { tx: number; ty: number } | null,
  maxReach = 28,
): { tx: number; ty: number } | null {
  if (sim.activeZone !== 'surface') return null;
  const p = sim.player;
  const maxDist = maxReach + 6;

  if (overrideTile) {
    if (!isTileDiggableWithShovel(sim, overrideTile.tx, overrideTile.ty)) return null;
    const dx = (overrideTile.tx + 0.5) * TILE_SIZE - p.x;
    const dy = (overrideTile.ty + 0.5) * TILE_SIZE - p.y;
    return Math.hypot(dx, dy) <= maxDist + 6 ? { tx: overrideTile.tx, ty: overrideTile.ty } : null;
  }

  const focusX = p.x + Math.cos(p.facingAngle) * 16;
  const focusY = p.y + Math.sin(p.facingAngle) * 16;
  const ftx = Math.floor(focusX / TILE_SIZE);
  const fty = Math.floor(focusY / TILE_SIZE);
  if (isTileDiggableWithShovel(sim, ftx, fty)) {
    const dx = (ftx + 0.5) * TILE_SIZE - p.x;
    const dy = (fty + 0.5) * TILE_SIZE - p.y;
    if (Math.hypot(dx, dy) <= maxDist + 6) {
      return { tx: ftx, ty: fty };
    }
  }

  if (!sim.smartCursor) return null;

  const ptx = Math.floor(p.x / TILE_SIZE);
  const pty = Math.floor(p.y / TILE_SIZE);
  const rTiles = Math.ceil((maxDist + 4) / TILE_SIZE);
  let best: { tx: number; ty: number; score: number } | null = null;
  for (let tx = ptx - rTiles; tx <= ptx + rTiles; tx++) {
    for (let ty = pty - rTiles; ty <= pty + rTiles; ty++) {
      if (!isTileDiggableWithShovel(sim, tx, ty)) continue;
      const cx = (tx + 0.5) * TILE_SIZE;
      const cy = (ty + 0.5) * TILE_SIZE;
      const dist = Math.hypot(cx - p.x, cy - p.y);
      if (dist > maxDist) continue;
      const ang = Math.abs(angleDiff(Math.atan2(cy - p.y, cx - p.x), p.facingAngle));
      if (dist > 10 && ang > 1.35) continue;
      const weightedAng = dist <= 10 ? 0 : ang;
      const score = Math.hypot(cx - focusX, cy - focusY) + weightedAng * 10;
      if (!best || score < best.score) {
        best = { tx, ty, score };
      }
    }
  }
  return best ? { tx: best.tx, ty: best.ty } : null;
}

export function resolveAxeTreeTarget(
  sim: GameSimulation,
  overrideTile?: { tx: number; ty: number } | null,
  maxReach = 28,
): TreeEntity | null {
  if (sim.activeZone !== 'surface') return null;
  const p = sim.player;
  const maxDist = maxReach + 6;

  if (overrideTile) {
    const direct = sim.treesByTile.get(tileKey(overrideTile.tx, overrideTile.ty));
    if (!direct || direct.chopped) return null;
    return Math.hypot(direct.x - p.x, direct.y - p.y) <= maxDist + 6 ? direct : null;
  }

  const focusX = p.x + Math.cos(p.facingAngle) * 16;
  const focusY = p.y + Math.sin(p.facingAngle) * 16;
  const ftx = Math.floor(focusX / TILE_SIZE);
  const fty = Math.floor(focusY / TILE_SIZE);
  const front = sim.treesByTile.get(tileKey(ftx, fty));
  if (front && !front.chopped && Math.hypot(front.x - p.x, front.y - p.y) <= maxDist + 6) {
    return front;
  }

  const ptx = Math.floor(p.x / TILE_SIZE);
  const pty = Math.floor(p.y / TILE_SIZE);
  const rTiles = Math.ceil((maxDist + 6) / TILE_SIZE);
  let best: { tree: TreeEntity; score: number } | null = null;

  for (let tx = ptx - rTiles; tx <= ptx + rTiles; tx++) {
    for (let ty = pty - rTiles; ty <= pty + rTiles; ty++) {
      const tree = sim.treesByTile.get(tileKey(tx, ty));
      if (!tree || tree.chopped) continue;
      const dist = Math.hypot(tree.x - p.x, tree.y - p.y);
      if (dist > maxDist) continue;
      const ang = Math.abs(angleDiff(Math.atan2(tree.y - p.y, tree.x - p.x), p.facingAngle));
      if (!sim.smartCursor) {
        if (dist > 13 && ang > 0.72) continue;
      } else {
        if (dist > 14 && ang > 1.42) continue;
      }
      const weightedAng = dist <= 12 ? 0 : ang;
      const score = Math.hypot(tree.x - focusX, tree.y - focusY) + weightedAng * 10;
      if (!best || score < best.score) {
        best = { tree, score };
      }
    }
  }
  return best?.tree ?? null;
}

export function findBestOwnedToolByKind(
  sim: GameSimulation,
  toolKind: 'pick' | 'hammer' | 'shovel',
): ItemId | null {
  const lists = [sim.player.hotbar, sim.player.backpack, getAttachedWheelbarrow(sim)?.slots ?? []];
  let bestId: ItemId | null = null;
  let bestScore = -1;
  for (const list of lists) {
    for (const slot of list) {
      if (!slot || slot.count <= 0) continue;
      const def = ITEM_DEFINITIONS[slot.itemId];
      if (!def || def.toolKind !== toolKind) continue;
      const score = (def.tier ?? 1) * 100 + (def.damage ?? 0);
      if (score > bestScore) {
        bestScore = score;
        bestId = slot.itemId;
      }
    }
  }
  return bestId;
}

export function getCarryItemStock(sim: GameSimulation, itemId: ItemId): number {
  const wbSlots = getAttachedWheelbarrow(sim)?.slots ?? [];
  return countItemInInventory(sim.player.hotbar, sim.player.backpack, itemId, wbSlots);
}

function getBreakableProceduralStonePatch(
  sim: GameSimulation,
  tx: number,
  ty: number,
): SurfaceGroundPatchKind | null {
  if (sim.activeZone !== 'surface') return null;
  const info = getTileInfo(tx, ty, sim.worldSeed, sim.worldGenConfig);
  if (info.terrain !== 'grass') return null;
  const key = tileKey(tx, ty);
  if (
    getStructureAtSimTile(sim, tx, ty) ||
    sim.floorsByTile.has(key) ||
    sim.farmPlotsByTile.has(key) ||
    sim.groundByTile.has(key)
  ) {
    return null;
  }
  const tree = sim.treesByTile.get(key);
  const stone = sim.stonesByTile.get(key);
  if ((tree && !tree.chopped) || (stone && !stone.depleted)) return null;
  const patch = getSurfaceGroundPatchKind(tx, ty, sim.worldSeed, info);
  return isProceduralStonePatch(patch) ? patch : null;
}

export function resolvePickStoneFloorTarget(
  sim: GameSimulation,
  overrideTile?: { tx: number; ty: number } | null,
  maxReach = 28,
): { tx: number; ty: number; patch: SurfaceGroundPatchKind } | null {
  if (sim.activeZone !== 'surface') return null;
  const p = sim.player;
  const maxDist = maxReach + 6;

  if (overrideTile) {
    const patch = getBreakableProceduralStonePatch(sim, overrideTile.tx, overrideTile.ty);
    if (!patch) return null;
    const dx = (overrideTile.tx + 0.5) * TILE_SIZE - p.x;
    const dy = (overrideTile.ty + 0.5) * TILE_SIZE - p.y;
    return Math.hypot(dx, dy) <= maxDist + 6 ? { tx: overrideTile.tx, ty: overrideTile.ty, patch } : null;
  }

  const focusX = p.x + Math.cos(p.facingAngle) * 16;
  const focusY = p.y + Math.sin(p.facingAngle) * 16;
  const ftx = Math.floor(focusX / TILE_SIZE);
  const fty = Math.floor(focusY / TILE_SIZE);
  const frontPatch = getBreakableProceduralStonePatch(sim, ftx, fty);
  if (frontPatch) {
    const dx = (ftx + 0.5) * TILE_SIZE - p.x;
    const dy = (fty + 0.5) * TILE_SIZE - p.y;
    if (Math.hypot(dx, dy) <= maxDist + 6) {
      return { tx: ftx, ty: fty, patch: frontPatch };
    }
  }

  if (!sim.smartCursor) return null;

  const ptx = Math.floor(p.x / TILE_SIZE);
  const pty = Math.floor(p.y / TILE_SIZE);
  const rTiles = Math.ceil((maxDist + 4) / TILE_SIZE);
  let best: { tx: number; ty: number; patch: SurfaceGroundPatchKind; score: number } | null = null;
  for (let tx = ptx - rTiles; tx <= ptx + rTiles; tx++) {
    for (let ty = pty - rTiles; ty <= pty + rTiles; ty++) {
      const patch = getBreakableProceduralStonePatch(sim, tx, ty);
      if (!patch) continue;
      const cx = (tx + 0.5) * TILE_SIZE;
      const cy = (ty + 0.5) * TILE_SIZE;
      const dist = Math.hypot(cx - p.x, cy - p.y);
      if (dist > maxDist) continue;
      const ang = Math.abs(angleDiff(Math.atan2(cy - p.y, cx - p.x), p.facingAngle));
      if (dist > 10 && ang > 1.35) continue;
      const weightedAng = dist <= 10 ? 0 : ang;
      const score = Math.hypot(cx - focusX, cy - focusY) + weightedAng * 10;
      if (!best || score < best.score) {
        best = { tx, ty, patch, score };
      }
    }
  }
  return best ? { tx: best.tx, ty: best.ty, patch: best.patch } : null;
}

function getProceduralStoneDropItemId(patch: SurfaceGroundPatchKind): ItemId {
  switch (patch) {
    case 'sandstone_shelf':
      return 'sandstone';
    case 'slate_ledge':
      return 'slate';
    case 'basalt_crust':
      return 'basalt';
    default:
      return 'stone';
  }
}

export function breakProceduralStoneTile(
  sim: GameSimulation,
  tx: number,
  ty: number,
  toolTier = 1,
  events?: SimulationAudioEvents,
): boolean {
  const patch = getBreakableProceduralStonePatch(sim, tx, ty);
  if (!patch) return false;
  const key = tileKey(tx, ty);
  cutTuftsOnTileForGroundChange(sim, tx, ty);
  sim.groundByTile.set(key, { tx, ty, kind: 'cleared_meadow' });
  markTerrainTileWithNeighborsDirty(sim, tx, ty);

  const cx = tx * TILE_SIZE + TILE_SIZE / 2;
  const cy = ty * TILE_SIZE + TILE_SIZE / 2;
  const dropItemId = getProceduralStoneDropItemId(patch);
  const dropCount =
    toolTier >= 2 || patch === 'flagstone' || patch === 'slate_ledge' || patch === 'basalt_crust' ? 2 : 1;
  spawnWorldDrop(sim, cx, cy, dropItemId, dropCount, 0.25);
  spawnParticleBurst(sim, cx, cy, 8, '#9aa3b2', 'dust');
  triggerHitStop(sim, 0.026);
  triggerScreenShake(sim, 0.9, 0.08);
  if (events) events.stoneMined = true;
  return true;
}

interface BuildEraseResolution {
  mode: 'pick_structure' | 'hammer_floor' | 'pick_rock' | 'shovel_dig';
  tx: number;
  ty: number;
  w: number;
  h: number;
  toolKind: 'pick' | 'hammer' | 'shovel';
  toolItemId: ItemId | null;
  missingLabel: string;
}

function resolveBuildEraseAction(
  sim: GameSimulation,
  overrideTile?: { tx: number; ty: number } | null,
): BuildEraseResolution | null {
  const reach = 34;
  const st = resolvePickStructureTarget(sim, overrideTile, reach);
  if (st) {
    const fp = getStructureFootprint(st.kind, st.rotation ?? 0);
    return {
      mode: 'pick_structure',
      tx: st.tx,
      ty: st.ty,
      w: st.widthTiles ?? fp.w,
      h: st.heightTiles ?? fp.h,
      toolKind: 'pick',
      toolItemId: findBestOwnedToolByKind(sim, 'pick'),
      missingLabel: 'Falta pico',
    };
  }
  const fl = resolveHammerFloorTarget(sim, overrideTile, reach);
  if (fl) {
    return {
      mode: 'hammer_floor',
      tx: fl.tx,
      ty: fl.ty,
      w: 1,
      h: 1,
      toolKind: 'hammer',
      toolItemId: findBestOwnedToolByKind(sim, 'hammer'),
      missingLabel: 'Falta martillo',
    };
  }
  const stoneFloor = resolvePickStoneFloorTarget(sim, overrideTile, reach);
  if (stoneFloor) {
    return {
      mode: 'pick_rock',
      tx: stoneFloor.tx,
      ty: stoneFloor.ty,
      w: 1,
      h: 1,
      toolKind: 'pick',
      toolItemId: findBestOwnedToolByKind(sim, 'pick'),
      missingLabel: 'Falta pico',
    };
  }
  const dig = resolveShovelTarget(sim, overrideTile, reach);
  if (dig) {
    return {
      mode: 'shovel_dig',
      tx: dig.tx,
      ty: dig.ty,
      w: 1,
      h: 1,
      toolKind: 'shovel',
      toolItemId: findBestOwnedToolByKind(sim, 'shovel'),
      missingLabel: 'Falta pala',
    };
  }
  return null;
}

export function getActionTargetPreview(
  sim: GameSimulation,
  overrideTile?: { tx: number; ty: number } | null,
  touchSmart = false,
): ActionTargetPreview | null {
  if (sim.buildMode && sim.buildEraseMode) {
    const eraseTarget = resolveBuildEraseAction(sim, overrideTile);
    if (eraseTarget) {
      const snapped =
        !overrideTile || eraseTarget.tx !== overrideTile.tx || eraseTarget.ty !== overrideTile.ty;
      return {
        tx: eraseTarget.tx,
        ty: eraseTarget.ty,
        w: eraseTarget.w,
        h: eraseTarget.h,
        valid: Boolean(eraseTarget.toolItemId),
        inRange: true,
        mode: eraseTarget.mode,
        smartSnapped: sim.smartCursor && snapped,
      };
    }
    const fx = sim.player.x + Math.cos(sim.player.facingAngle) * 16;
    const fy = sim.player.y + Math.sin(sim.player.facingAngle) * 16;
    const tx = overrideTile ? overrideTile.tx : Math.floor(fx / TILE_SIZE);
    const ty = overrideTile ? overrideTile.ty : Math.floor(fy / TILE_SIZE);
    const dist = Math.hypot((tx + 0.5) * TILE_SIZE - sim.player.x, (ty + 0.5) * TILE_SIZE - sim.player.y);
    return {
      tx,
      ty,
      w: 1,
      h: 1,
      valid: false,
      inRange: dist <= 44,
      mode: 'hammer_floor',
      smartSnapped: false,
    };
  }

  const selected = sim.player.hotbar[sim.player.activeHotbarIndex];
  if (!selected) return null;
  const def = ITEM_DEFINITIONS[selected.itemId];
  if (!def) return null;

  if (def.category === 'placeable' || def.category === 'seed' || def.toolKind === 'hoe') {
    const rot = getEffectivePlacementRotation(sim, selected.itemId);
    const target = getPlacementTarget(sim, overrideTile, rot, touchSmart);
    const resolvedRot =
      isGateStructureKind(def.placeKind)
        ? resolveAutoGateRotation(sim, target.tx, target.ty, rot)
        : rot;
    return {
      tx: target.tx,
      ty: target.ty,
      w: target.w,
      h: target.h,
      valid: target.valid,
      inRange: target.inRange,
      mode: def.category === 'placeable' ? 'place' : 'farm',
      smartSnapped: Boolean(target.smartSnapped),
      rotation: resolvedRot,
    };
  }

  if (def.toolKind === 'hammer') {
    const reach = def.reach ?? 30;
    const fl = resolveHammerFloorTarget(sim, overrideTile, reach);
    if (fl) {
      const snapped = !overrideTile || fl.tx !== overrideTile.tx || fl.ty !== overrideTile.ty;
      return {
        tx: fl.tx,
        ty: fl.ty,
        w: 1,
        h: 1,
        valid: true,
        inRange: true,
        mode: 'hammer_floor',
        smartSnapped: sim.smartCursor && snapped,
      };
    }
    const fx = sim.player.x + Math.cos(sim.player.facingAngle) * 16;
    const fy = sim.player.y + Math.sin(sim.player.facingAngle) * 16;
    const tx = overrideTile ? overrideTile.tx : Math.floor(fx / TILE_SIZE);
    const ty = overrideTile ? overrideTile.ty : Math.floor(fy / TILE_SIZE);
    const dist = Math.hypot((tx + 0.5) * TILE_SIZE - sim.player.x, (ty + 0.5) * TILE_SIZE - sim.player.y);
    return {
      tx,
      ty,
      w: 1,
      h: 1,
      valid: false,
      inRange: dist <= reach + 12,
      mode: 'hammer_floor',
      smartSnapped: false,
    };
  }

  if (def.toolKind === 'pick') {
    const reach = def.reach ?? 28;
    const st = resolvePickStructureTarget(sim, overrideTile, reach);
    if (st) {
      const fp = getStructureFootprint(st.kind, st.rotation ?? 0);
      const snapped = !overrideTile || st.tx !== overrideTile.tx || st.ty !== overrideTile.ty;
      return {
        tx: st.tx,
        ty: st.ty,
        w: st.widthTiles ?? fp.w,
        h: st.heightTiles ?? fp.h,
        valid: true,
        inRange: true,
        mode: 'pick_structure',
        smartSnapped: sim.smartCursor && snapped,
      };
    }
    const getSoftRockAt = (tx: number, ty: number, k: string) => {
      if (sim.activeZone !== 'mine' || !sim.activeMineLayout) return undefined;
      let soft = sim.softRocksByTile.get(k);
      if (!soft && getMineTileAt(tx, ty, sim.activeMineLayout, sim.carvedSoftRocks) === 'soft_rock') {
        const generated = generateMineRockForTile(tx, ty, sim.activeMineLayout.seed, sim.carvedSoftRocks);
        if (generated) {
          sim.softRocksByTile.set(k, generated);
          soft = generated;
        }
      }
      return soft;
    };

    if (overrideTile) {
      const dist = Math.hypot(
        (overrideTile.tx + 0.5) * TILE_SIZE - sim.player.x,
        (overrideTile.ty + 0.5) * TILE_SIZE - sim.player.y,
      );
      const k = tileKey(overrideTile.tx, overrideTile.ty);
      const stone = sim.stonesByTile.get(k);
      const soft = getSoftRockAt(overrideTile.tx, overrideTile.ty, k);
      if (((stone && !stone.depleted) || soft) && dist <= reach + 10) {
        return {
          tx: overrideTile.tx,
          ty: overrideTile.ty,
          w: 1,
          h: 1,
          valid: true,
          inRange: true,
          mode: 'pick_rock',
          smartSnapped: false,
        };
      }
    } else if (sim.smartCursor) {
      const p = sim.player;
      const ptx = Math.floor(p.x / TILE_SIZE);
      const pty = Math.floor(p.y / TILE_SIZE);
      const rTiles = Math.ceil((reach + 8) / TILE_SIZE);
      let bestRock: { tx: number; ty: number; score: number } | null = null;
      for (let tx = ptx - rTiles; tx <= ptx + rTiles; tx++) {
        for (let ty = pty - rTiles; ty <= pty + rTiles; ty++) {
          const k = tileKey(tx, ty);
          const stone = sim.stonesByTile.get(k);
          const soft = getSoftRockAt(tx, ty, k);
          if (!(stone && !stone.depleted) && !soft) continue;
          const rx = (tx + 0.5) * TILE_SIZE;
          const ry = (ty + 0.5) * TILE_SIZE;
          const dist = Math.hypot(rx - p.x, ry - p.y);
          if (dist > reach + 4) continue;
          const ang = Math.abs(angleDiff(Math.atan2(ry - p.y, rx - p.x), p.facingAngle));
          const maxAng = dist <= 12 ? 1.55 : 1.25;
          if (dist > 4 && ang > maxAng) continue;
          const sameTilePenalty = tx === ptx && ty === pty ? 40 : 0;
          const oreKind = stone && !stone.depleted ? stone.oreKind : (soft?.oreKind ?? 'stone');
          const veinBonus = oreKind !== 'stone' ? -10 : 0;
          const tunnelAssistBonus = dist <= 15 && ang <= 0.65 ? -11 : 0;
          const score = dist + ang * 16 + sameTilePenalty + veinBonus + tunnelAssistBonus;
          if (!bestRock || score < bestRock.score) {
            bestRock = { tx, ty, score };
          }
        }
      }
      if (bestRock) {
        return {
          tx: bestRock.tx,
          ty: bestRock.ty,
          w: 1,
          h: 1,
          valid: true,
          inRange: true,
          mode: 'pick_rock',
          smartSnapped: true,
        };
      }
    }
    const stoneFloor = resolvePickStoneFloorTarget(sim, overrideTile, reach);
    if (stoneFloor) {
      const snapped =
        !overrideTile || stoneFloor.tx !== overrideTile.tx || stoneFloor.ty !== overrideTile.ty;
      return {
        tx: stoneFloor.tx,
        ty: stoneFloor.ty,
        w: 1,
        h: 1,
        valid: true,
        inRange: true,
        mode: 'pick_rock',
        smartSnapped: sim.smartCursor && snapped,
      };
    }
  }

  if (def.toolKind === 'axe') {
    const reach = def.reach ?? 28;
    const tree = resolveAxeTreeTarget(sim, overrideTile, reach);
    if (tree) {
      const snapped = !overrideTile || tree.tx !== overrideTile.tx || tree.ty !== overrideTile.ty;
      return {
        tx: tree.tx,
        ty: tree.ty,
        w: 1,
        h: 1,
        valid: true,
        inRange: true,
        mode: 'axe_tree',
        smartSnapped: sim.smartCursor && snapped,
      };
    }
    if (overrideTile && sim.activeZone === 'surface') {
      const overTree = sim.treesByTile.get(tileKey(overrideTile.tx, overrideTile.ty));
      if (overTree && !overTree.chopped) {
        return {
          tx: overTree.tx,
          ty: overTree.ty,
          w: 1,
          h: 1,
          valid: false,
          inRange: false,
          mode: 'axe_tree',
          smartSnapped: false,
        };
      }
    }
  }

  if (def.toolKind === 'shovel') {
    const reach = def.reach ?? 28;
    const target = resolveShovelTarget(sim, overrideTile, reach);
    if (target) {
      const snapped = !overrideTile || target.tx !== overrideTile.tx || target.ty !== overrideTile.ty;
      return {
        tx: target.tx,
        ty: target.ty,
        w: 1,
        h: 1,
        valid: true,
        inRange: true,
        mode: 'shovel_dig',
        smartSnapped: sim.smartCursor && snapped,
      };
    }
    const fx = sim.player.x + Math.cos(sim.player.facingAngle) * 16;
    const fy = sim.player.y + Math.sin(sim.player.facingAngle) * 16;
    const tx = overrideTile ? overrideTile.tx : Math.floor(fx / TILE_SIZE);
    const ty = overrideTile ? overrideTile.ty : Math.floor(fy / TILE_SIZE);
    const dist = Math.hypot((tx + 0.5) * TILE_SIZE - sim.player.x, (ty + 0.5) * TILE_SIZE - sim.player.y);
    return {
      tx,
      ty,
      w: 1,
      h: 1,
      valid: false,
      inRange: dist <= reach + 12,
      mode: 'shovel_dig',
      smartSnapped: false,
    };
  }

  return null;
}

export function toggleSmartCursor(sim: GameSimulation): boolean {
  sim.smartCursor = !sim.smartCursor;
  spawnCallout(
    sim,
    sim.player.x,
    sim.player.y - 18,
    sim.smartCursor ? 'Auto-apuntado ON' : 'Auto-apuntado OFF',
    sim.smartCursor ? '#ffe680' : '#d6c7a9',
  );
  return sim.smartCursor;
}

export function toggleBuildMode(sim: GameSimulation): boolean {
  sim.buildMode = !sim.buildMode;
  sim.buildDragPreview = [];
  if (!sim.buildMode) {
    sim.buildGuide = [];
    sim.buildGuideStrokeSizes = [];
    sim.buildEraseMode = false;
  }
  spawnCallout(
    sim,
    sim.player.x,
    sim.player.y - 18,
    sim.buildMode ? 'Modo Construcción ON' : 'Modo Construcción OFF',
    sim.buildMode ? '#87ecff' : '#d6c7a9',
  );
  return sim.buildMode;
}

export function clearBuildGuide(sim: GameSimulation): void {
  sim.buildGuide = [];
  sim.buildGuideStrokeSizes = [];
  sim.buildDragPreview = [];
}

function resolveAutoGateRotation(sim: GameSimulation, tx: number, ty: number, requestedRot: number): number {
  const l = isWallOrFenceKind(getStructureAtSimTile(sim, tx - 1, ty)?.kind);
  const r = isWallOrFenceKind(getStructureAtSimTile(sim, tx + 1, ty)?.kind);
  const u = isWallOrFenceKind(getStructureAtSimTile(sim, tx, ty - 1)?.kind);
  const d = isWallOrFenceKind(getStructureAtSimTile(sim, tx, ty + 1)?.kind);
  if (u && d && !(l && r)) return 1;
  if (l && r && !(u && d)) return 0;
  if ((u || d) && !(l || r)) return 1;
  if ((l || r) && !(u || d)) return 0;
  return requestedRot;
}

export function computeGuideLineTiles(
  sim: GameSimulation,
  itemId: ItemId,
  start: { tx: number; ty: number },
  end: { tx: number; ty: number },
  rotation?: number,
): GuideTile[] {
  const def = ITEM_DEFINITIONS[itemId];
  if (!def) return [];
  const rot = getEffectivePlacementRotation(sim, itemId, rotation);
  const fp = def.placeKind ? getStructureFootprint(def.placeKind, rot) : { w: 1, h: 1 };

  // Multi-tile structures stay single-target at the cursor/end tile
  if (fp.w > 1 || fp.h > 1 || itemId === 'wheelbarrow') {
    return [{ tx: end.tx, ty: end.ty, itemId, rotation: rot }];
  }

  const rawDx = end.tx - start.tx;
  const rawDy = end.ty - start.ty;
  const absX = Math.abs(rawDx);
  const absY = Math.abs(rawDy);

  if (absX === 0 && absY === 0) {
    return [{ tx: start.tx, ty: start.ty, itemId, rotation: rot }];
  }

  const seen = new Set<string>();
  const tiles: GuideTile[] = [];
  const push = (tx: number, ty: number) => {
    const k = tileKey(tx, ty);
    if (seen.has(k)) return;
    seen.add(k);
    tiles.push({ tx, ty, itemId, rotation: rot });
  };

  if (def.floorKind || def.toolKind === 'hoe' || def.groundKind) {
    // Filled rectangle or line for floors and tilling (capped cleanly at 12x12)
    const clampedEndTx = start.tx + Math.max(-11, Math.min(11, rawDx));
    const clampedEndTy = start.ty + Math.max(-11, Math.min(11, rawDy));
    const stepX = clampedEndTx >= start.tx ? 1 : -1;
    const stepY = clampedEndTy >= start.ty ? 1 : -1;
    for (let ty = start.ty; ty !== clampedEndTy + stepY; ty += stepY) {
      for (let tx = start.tx; tx !== clampedEndTx + stepX; tx += stepX) {
        push(tx, ty);
      }
    }
    return tiles;
  }

  // 1x1 linear structures (walls, fences, gates, torches, pillars, seeds):
  // Snap small 1-tile wobble to crisp straight lines; larger diagonal drags form a 90-degree L-corner
  const maxLen = 24;
  const clampedEndTx = start.tx + Math.max(-maxLen, Math.min(maxLen, rawDx));
  const clampedEndTy = start.ty + Math.max(-maxLen, Math.min(maxLen, rawDy));
  const stepX = clampedEndTx >= start.tx ? 1 : -1;
  const stepY = clampedEndTy >= start.ty ? 1 : -1;

  if (absX >= absY && absY <= 1) {
    for (let tx = start.tx; tx !== clampedEndTx + stepX; tx += stepX) {
      push(tx, start.ty);
    }
  } else if (absY > absX && absX <= 1) {
    for (let ty = start.ty; ty !== clampedEndTy + stepY; ty += stepY) {
      push(start.tx, ty);
    }
  } else {
    for (let tx = start.tx; tx !== clampedEndTx + stepX; tx += stepX) {
      push(tx, start.ty);
    }
    for (let ty = start.ty; ty !== clampedEndTy + stepY; ty += stepY) {
      push(clampedEndTx, ty);
    }
  }
  return tiles;
}

export function commitBuildGuide(sim: GameSimulation, tiles: GuideTile[]): number {
  if (tiles.length === 0) return 0;
  const existingKeys = new Set(sim.buildGuide.map((g) => tileKey(g.tx, g.ty)));
  let added = 0;
  for (const t of tiles) {
    const k = tileKey(t.tx, t.ty);
    if (existingKeys.has(k)) {
      const idx = sim.buildGuide.findIndex((g) => g.tx === t.tx && g.ty === t.ty);
      if (idx >= 0) sim.buildGuide[idx] = { ...t };
    } else if (sim.buildGuide.length < 160) {
      sim.buildGuide.push({ ...t });
      existingKeys.add(k);
      added++;
    }
  }
  if (added > 0) {
    sim.buildGuideStrokeSizes.push(added);
    if (sim.buildGuideStrokeSizes.length > 40) {
      sim.buildGuideStrokeSizes.shift();
    }
  }
  sim.buildQueueTimer = 0;
  return added;
}

export function rotatePlacedStructure(sim: GameSimulation, st: PlacedStructure): boolean {
  if (!isStructureRotatable(st.kind)) return false;
  const prevRot = st.rotation ?? 0;
  const nextRot = (prevRot + 1) % 4;
  const curFp = getStructureFootprint(st.kind, prevRot);
  const nextFp = getStructureFootprint(st.kind, nextRot);

  if (nextFp.w !== curFp.w || nextFp.h !== curFp.h) {
    let canSwap = true;
    const playerTx = Math.floor(sim.player.x / TILE_SIZE);
    const playerTy = Math.floor(sim.player.y / TILE_SIZE);
    for (let dy = 0; dy < nextFp.h && canSwap; dy++) {
      for (let dx = 0; dx < nextFp.w; dx++) {
        const cx = st.tx + dx;
        const cy = st.ty + dy;
        const other = getStructureAtSimTile(sim, cx, cy);
        if (other && other.id !== st.id) {
          canSwap = false;
          break;
        }
        if (st.blocksMovement && cx === playerTx && cy === playerTy) {
          canSwap = false;
          break;
        }
        if (sim.activeZone === 'surface') {
          if (getTileInfo(cx, cy, sim.worldSeed, sim.worldGenConfig).terrain === 'water') {
            canSwap = false;
            break;
          }
        } else if (sim.activeMineLayout) {
          if (getMineTileAt(cx, cy, sim.activeMineLayout, sim.carvedSoftRocks) !== 'cave_floor') {
            canSwap = false;
            break;
          }
        }
      }
    }
    if (canSwap) {
      st.rotation = nextRot;
      st.widthTiles = nextFp.w;
      st.heightTiles = nextFp.h;
      st.x = (st.tx + nextFp.w / 2) * TILE_SIZE;
      st.y = (st.ty + nextFp.h / 2) * TILE_SIZE;
      tileMapSet(sim.structuresByTile, st.tx, st.ty, st);
    } else {
      st.rotation = (prevRot + 2) % 4;
    }
  } else {
    st.rotation = nextRot;
  }
  spawnParticleBurst(sim, st.x, st.y, 4, '#f0d89e', 'dust');
  spawnCallout(sim, st.x, st.y - 12, 'Girado', '#f5e7c4');
  return true;
}

function findNearestRotatableStructure(sim: GameSimulation, maxDist = 44): PlacedStructure | null {
  let best: PlacedStructure | null = null;
  let bestDist = maxDist;
  forEachStructureNear(sim, sim.player.x, sim.player.y, maxDist, (st) => {
    if (!isStructureRotatable(st.kind)) return;
    const d = Math.hypot(st.x - sim.player.x, st.y - sim.player.y);
    if (d <= bestDist) {
      bestDist = d;
      best = st;
    }
  });
  return best;
}

export function rotatePlacementOrNearby(
  sim: GameSimulation,
  overrideTile?: { tx: number; ty: number } | null,
): boolean {
  const selected = sim.player.hotbar[sim.player.activeHotbarIndex];
  const def = selected ? ITEM_DEFINITIONS[selected.itemId] : null;
  if (def?.placeKind && isStructureRotatable(def.placeKind)) {
    sim.placementRotation = (sim.placementRotation + 1) % 4;
    spawnCallout(sim, sim.player.x, sim.player.y - 18, 'Pieza girada', '#ffe99e');
    return true;
  }

  if (overrideTile) {
    const direct = getStructureAtSimTile(sim, overrideTile.tx, overrideTile.ty);
    if (
      direct &&
      isStructureRotatable(direct.kind) &&
      Math.hypot(direct.x - sim.player.x, direct.y - sim.player.y) <= BUILD_RANGE_PX
    ) {
      return rotatePlacedStructure(sim, direct);
    }
  }

  // When actively holding a fixed-front placeable (wall/furnace/campfire/floor), don't accidentally spin a nearby chest
  if (def?.placeKind && !isStructureRotatable(def.placeKind)) {
    return false;
  }

  const nearby = findNearestRotatableStructure(sim, 44);
  if (nearby) {
    return rotatePlacedStructure(sim, nearby);
  }
  return false;
}

export type InteractResult =
  | 'none'
  | 'picked'
  | 'harvested'
  | 'cooked'
  | 'open_chest'
  | 'toggled_gate'
  | 'slept'
  | 'sleep_blocked'
  | 'rotated'
  | 'attached_wheelbarrow'
  | 'detached_wheelbarrow'
  | 'open_campfire'
  | 'open_furnace'
  | 'open_workbench'
  | 'open_anvil'
  | 'open_alchemy'
  | 'open_loom'
  | 'open_arcane'
  | 'open_inventory'
  | 'open_guide'
  | 'inspect_statue'
  | 'attached_tether'
  | 'detached_tether'
  | 'entered_mine'
  | 'changed_mine_floor'
  | 'exited_mine'
  | 'drank_well'
  | 'blessed'
  | 'milled'
  | 'read_sign'
  | 'sheared_sheep'
  | 'fed_fox'
  | 'harvested_honey'
  | 'boss_summon_started'
  | 'pedestal_needs_monolith'
  | 'boss_already_active'
  | 'open_pet'
  | 'tame_step'
  | 'tamed_pet'
  | 'boarded_boat'
  | 'disembarked_boat'
  | 'open_primordial_stone';

function findFoxGuideTarget(sim: GameSimulation, foxX: number, foxY: number): { x: number; y: number } {
  let bestDist = Infinity;
  let best: { x: number; y: number } | null = null;
  for (const st of sim.structuresByTile.values()) {
    if (isContainerStructureKind(st.kind) || st.kind === 'ancient_altar' || st.kind === 'monolith') {
      const d = Math.hypot(st.x - foxX, st.y - foxY);
      if (d > 28 && d < 240 && d < bestDist) {
        bestDist = d;
        best = { x: st.x, y: st.y };
      }
    }
  }
  if (best) return best;

  for (const tufts of sim.tuftsByTile.values()) {
    for (const tuft of tufts) {
      if (!tuft.isCut && (tuft.kind === 'berry_bush' || tuft.kind === 'mushroom')) {
        const d = Math.hypot(tuft.x - foxX, tuft.y - foxY);
        if (d > 24 && d < 220 && d < bestDist) {
          bestDist = d;
          best = { x: tuft.x, y: tuft.y };
        }
      }
    }
  }
  if (best) return best;

  return {
    x: foxX + Math.cos(sim.player.facingAngle) * 110,
    y: foxY + Math.sin(sim.player.facingAngle) * 110,
  };
}

export function tryTameNearbyAnimal(
  sim: GameSimulation,
  events?: SimulationAudioEvents,
): 'none' | 'tame_step' | 'tamed_pet' {
  const p = sim.player;
  const activeSlot = p.hotbar[p.activeHotbarIndex];
  const heldId = activeSlot?.itemId ?? null;
  if (!activeSlot || !heldId || activeSlot.count <= 0) return 'none';

  let bestAnimal: AnimalEntity | null = null;
  let bestDist = 46;
  for (const a of sim.animals) {
    if (!a.active) continue;
    if (!canFoodTameAnimal(a.kind, heldId)) continue;
    const d = Math.hypot(a.x - p.x, a.y - p.y);
    if (d <= bestDist) {
      bestDist = d;
      bestAnimal = a;
    }
  }
  if (!bestAnimal) return 'none';

  activeSlot.count -= 1;
  if (activeSlot.count <= 0) {
    p.hotbar[p.activeHotbarIndex] = null;
  }

  const spec = PET_SPECS[bestAnimal.kind];
  const nextHearts = (bestAnimal.tameHearts ?? 0) + getTameHeartGain(heldId);
  bestAnimal.tameHearts = nextHearts;
  bestAnimal.state = 'idle';
  bestAnimal.stateTimer = 2.2;
  bestAnimal.grazeAmount = 0;
  bestAnimal.vx = 0;
  bestAnimal.vy = 0;
  bestAnimal.facingAngle = Math.atan2(p.y - bestAnimal.y, p.x - bestAnimal.x);

  if (nextHearts >= spec.tameSteps) {
    const petId = `pet_${sim.nextPetId++}`;
    const maxActive = getMaxActivePets(p.accessories, p.equipment);
    const activeCount = countActivePets(sim.pets);
    const pet = createPetFromAnimal(
      bestAnimal,
      petId,
      sim.activeZone,
      activeCount,
      maxActive,
      sim.pets.length,
    );
    bestAnimal.active = false;
    if (sim.tetherTarget?.kind === 'animal' && sim.tetherTarget.animalId === bestAnimal.id) {
      sim.tetherTarget = null;
    }
    sim.pets.push(pet);
    if (events) events.petTamed = true;
    spawnParticleBurst(sim, bestAnimal.x, bestAnimal.y - 6, 14, '#ff8ab8', 'spark');
    spawnCallout(
      sim,
      bestAnimal.x,
      bestAnimal.y - 16,
      pet.mode === 'active'
        ? `¡${ANIMAL_SPECS[pet.kind].label} te sigue!`
        : `¡${ANIMAL_SPECS[pet.kind].label} al Refugio!`,
      '#ffd4eb',
    );
    return 'tamed_pet';
  }

  if (events) events.petTameStep = true;
  spawnParticleBurst(sim, bestAnimal.x, bestAnimal.y - 6, 7, '#ff9ecb', 'spark');
  spawnCallout(
    sim,
    bestAnimal.x,
    bestAnimal.y - 14,
    `${nextHearts}/${spec.tameSteps} ♥`,
    '#ffb8da',
  );
  return 'tame_step';
}

export function getInteractTargetPreview(sim: GameSimulation): InteractTargetPreview | null {
  return resolveInteractTarget(sim)?.preview ?? null;
}

export function canInteractNearby(sim: GameSimulation): boolean {
  return resolveInteractTarget(sim) !== null;
}

export function applyPlayerSlow(sim: GameSimulation, baseDuration: number): void {
  const bonuses = computeTotalGearBonuses(sim.player.equipment, sim.player.accessories);
  const scaled = Math.max(0.15, baseDuration * bonuses.slowDurationMult);
  sim.player.slowTimer = Math.max(sim.player.slowTimer, scaled);
}

export function spawnFlashSentinel(
  sim: GameSimulation,
  x: number,
  y: number,
  events?: SimulationAudioEvents,
): MonsterEntity {
  let slot = sim.monsters.find((m) => !m.active);
  if (!slot) {
    let furthest = sim.monsters[0];
    let bestDist = -1;
    for (const m of sim.monsters) {
      if (m.kind === 'flash_sentinel') continue;
      const d = Math.hypot(m.x - sim.player.x, m.y - sim.player.y);
      if (d > bestDist) {
        bestDist = d;
        furthest = m;
      }
    }
    slot = furthest;
  }
  const spec = MONSTER_SPECS.flash_sentinel;
  slot.active = true;
  slot.id = sim.nextMonsterId++;
  slot.kind = 'flash_sentinel';
  slot.biomeVariant = 'moss';
  slot.x = x;
  slot.y = y - 4;
  slot.vx = 0;
  slot.vy = 0;
  slot.facingAngle = Math.atan2(sim.player.y - slot.y, sim.player.x - slot.x);
  slot.maxHp = spec.baseHp;
  slot.hp = spec.baseHp;
  slot.damageScale = 1;
  slot.state = 'chase';
  slot.stateTimer = 0.6;
  slot.hitFlash = 0.24;
  slot.invulnTimer = 0;
  slot.shieldTimer = 0;
  slot.dyingTimer = 0;
  slot.stunTimer = 0;
  slot.poisonTimer = 0;
  slot.poisonTickTimer = 0;
  slot.burnTimer = 0;
  slot.burnTickTimer = 0;
  slot.slowTimer = 0;
  slot.dayDespawnTimer = 0;
  slot.alerted = true;
  slot.attackAngle = slot.facingAngle;
  slot.variant = 1;
  slot.wanderAngle = slot.facingAngle;
  slot.animPhase = 0;
  slot.walkCycle = 0;
  slot.hopZ = 0;
  slot.hopVz = 0;
  slot.homeSiteId = undefined;
  slot.bossPhase = 1;
  slot.bossAttackIndex = 0;
  slot.bossAttackMode = 'volley';
  slot.bossFlashRadius = 0;

  spawnParticleBurst(sim, slot.x, slot.y - 12, 22, '#9ef7ff', 'spark');
  spawnParticleBurst(sim, slot.x, slot.y - 6, 14, '#ffe878', 'dust');
  triggerScreenShake(sim, 3.8, 0.3);
  spawnCallout(sim, slot.x, slot.y - 32, '¡El Centinela del Destello!', '#9ef7ff');
  if (events) events.bossAwakened = true;
  return slot;
}

function tryActivateBossPedestal(sim: GameSimulation, st: PlacedStructure): InteractResult {
  if (sim.activeZone !== 'surface') return 'none';
  if (sim.bossSummon) {
    spawnCallout(sim, st.x, st.y - 18, 'Invocación en curso...', '#9ef7ff');
    return 'boss_already_active';
  }
  const activeBoss = sim.monsters.find(
    (m) => m.active && m.kind === 'flash_sentinel' && m.dyingTimer <= 0,
  );
  if (activeBoss) {
    spawnCallout(sim, st.x, st.y - 18, '¡El Centinela ya está aquí!', '#ffd980');
    return 'boss_already_active';
  }
  if (!st.slotted) {
    const p = sim.player;
    const wbSlots = getAttachedWheelbarrow(sim)?.slots ?? [];
    if (countItemInInventory(p.hotbar, p.backpack, 'flash_monolith', wbSlots) < 1) {
      spawnCallout(sim, st.x, st.y - 18, 'Requiere Monolito del Destello', '#ffd980');
      return 'pedestal_needs_monolith';
    }
    if (!consumeItemFromInventory(p.hotbar, p.backpack, 'flash_monolith', 1, wbSlots)) {
      spawnCallout(sim, st.x, st.y - 18, 'Requiere Monolito del Destello', '#ffd980');
      return 'pedestal_needs_monolith';
    }
    st.slotted = true;
    st.lightRadius = 54;
  }
  sim.bossSummon = {
    x: st.x,
    y: st.y,
    timer: 2.4,
    duration: 2.4,
    pedestalTx: st.tx,
    pedestalTy: st.ty,
  };
  sim.pendingBossSummonSound = true;
  triggerScreenShake(sim, 2.0, 0.45);
  spawnParticleBurst(sim, st.x, st.y - 8, 16, '#7af5ff', 'spark');
  spawnCallout(sim, st.x, st.y - 20, '¡El Monolito despierta!', '#9ef7ff');
  return 'boss_summon_started';
}

function interactWithStructure(sim: GameSimulation, st: PlacedStructure): InteractResult {
  const p = sim.player;
  if (st.kind === 'primordial_stone') {
    const idx = st.stoneIndex ?? 0;
    sim.readPrimordialStones.add(idx);
    sim.openPrimordialStoneIndex = idx;
    return 'open_primordial_stone';
  }
  if (st.kind === 'monolith_pedestal') {
    return tryActivateBossPedestal(sim, st);
  }
  if (isContainerStructureKind(st.kind)) {
    sim.openChestKey = tileKey(st.tx, st.ty);
    return 'open_chest';
  }
  if (isGateStructureKind(st.kind)) {
    const playerOnGate = Math.floor(p.x / TILE_SIZE) === st.tx && Math.floor(p.y / TILE_SIZE) === st.ty;
    if (st.isOpen && playerOnGate) {
      spawnCallout(sim, st.x, st.y - 12, 'Apártate', '#ffe49e');
      return 'none';
    }
    st.isOpen = !st.isOpen;
    st.blocksMovement = !st.isOpen;
    spawnParticleBurst(sim, st.x, st.y, 4, '#d9b573', 'dust');
    spawnCallout(sim, st.x, st.y - 12, st.isOpen ? 'Abierta' : 'Cerrada', '#f5e7c4');
    return 'toggled_gate';
  }
  if (isBedStructureKind(st.kind)) {
    if (sim.sleepTransitionTimer > 0) {
      return 'none';
    }
    if (getDayPhaseLabel(sim.dayProgress) !== 'Noche') {
      spawnCallout(sim, p.x, p.y - 18, 'Solo puedes dormir de noche', '#ffd98e');
      return 'sleep_blocked';
    }
    sim.dayNumber += 1;
    sim.dayProgress = 0.05;
    const grown = advanceFarmCropsForNewDay(sim);
    p.hp = Math.min(p.maxHp, p.hp + 25);
    p.invulnTimer = Math.max(p.invulnTimer, 2.2);
    if (sim.activeZone === 'surface') {
      for (const m of sim.monsters) {
        if (m.active) {
          m.active = false;
          m.dayDespawnTimer = 0;
        }
      }
    }
    sim.sleepTransitionTimer = SLEEP_TRANSITION_DURATION;
    sim.sleepWakeCallout =
      grown > 0 ? `Día ${sim.dayNumber} · +${grown} Cultivos` : `Amanecer Día ${sim.dayNumber}`;
    spawnParticleBurst(sim, st.x, st.y - 4, 8, '#ffe899', 'spark');
    return 'slept';
  }
  if (st.kind === 'campfire') {
    return 'open_campfire';
  }
  if (st.kind === 'furnace') {
    sim.openFurnaceKey = tileKey(st.tx, st.ty);
    return 'open_furnace';
  }
  if (
    isWorkbenchStructureKind(st.kind) ||
    st.kind === 'anvil' ||
    st.kind === 'alchemy_table' ||
    st.kind === 'loom' ||
    st.kind === 'arcane_table'
  ) {
    sim.openWorkbenchKey = tileKey(st.tx, st.ty);
    if (st.kind === 'anvil') return 'open_anvil';
    if (st.kind === 'alchemy_table') return 'open_alchemy';
    if (st.kind === 'loom') return 'open_loom';
    if (st.kind === 'arcane_table') return 'open_arcane';
    return 'open_workbench';
  }
  if (
    isWoodChairKind(st.kind) ||
    isWoodBenchKind(st.kind) ||
    isPlanterStructureKind(st.kind) ||
    st.kind === 'ceramic_vase' ||
    st.kind === 'fossil_relic'
  ) {
    rotatePlacedStructure(sim, st);
    return 'rotated';
  }
  if (st.kind === 'mine_urn') {
    if (!st.slotted) {
      spawnCallout(sim, st.x, st.y - 12, 'Urna vacía', '#c2b59b');
      return 'none';
    }
    st.slotted = false;
    const wbSlots = getAttachedWheelbarrow(sim)?.slots ?? [];
    const rewards = rollMineCuriosityLoot('mine_urn');
    const labels: string[] = [];
    for (const r of rewards) {
      discoverItem(sim, r.itemId);
      const added = addItemToInventory(p.hotbar, p.backpack, r.itemId, r.count, wbSlots);
      const rem = r.count - added;
      if (rem > 0) {
        spawnWorldDrop(sim, st.x, st.y + 4, r.itemId, rem, 0.25);
      }
      labels.push(`+${r.count} ${ITEM_DEFINITIONS[r.itemId].shortName}`);
    }
    spawnParticleBurst(sim, st.x, st.y - 4, 10, '#ffcf70', 'spark');
    spawnCallout(sim, st.x, st.y - 14, labels.join(' · '), '#ffe69e');
    return 'picked';
  }
  if (isWaterWellKind(st.kind)) {
    const isFountain = st.kind === 'town_fountain';
    const hungerGain = isFountain ? 16 : 12;
    const hpGain = isFountain ? 10 : 8;
    const gainedHunger = Math.min(hungerGain, p.maxHunger - p.hunger);
    const gainedHp = Math.min(hpGain, p.maxHp - p.hp);
    p.hunger = Math.min(p.maxHunger, p.hunger + hungerGain);
    p.hp = Math.min(p.maxHp, p.hp + hpGain);
    spawnParticleBurst(sim, st.x, st.y - 4, isFountain ? 12 : 8, '#78d8ff', 'spark');
    const msg =
      gainedHunger > 0 || gainedHp > 0
        ? `Agua fresca${gainedHp >= 1 ? ` +${Math.round(gainedHp)}♥` : ''}`
        : 'Agua fresca';
    spawnCallout(sim, st.x, st.y - 14, msg, '#9ee8ff');
    return 'drank_well';
  }
  if (st.kind === 'ancient_altar' || st.kind === 'monolith') {
    const isAltar = st.kind === 'ancient_altar';
    const hungerGain = isAltar ? 20 : 14;
    const hpGain = isAltar ? 18 : 14;
    const prevHp = p.hp;
    const prevHunger = p.hunger;
    p.hunger = Math.min(p.maxHunger, p.hunger + hungerGain);
    p.hp = Math.min(p.maxHp, p.hp + hpGain);
    const actualHp = Math.round(p.hp - prevHp);
    const actualHunger = Math.round(p.hunger - prevHunger);
    spawnParticleBurst(sim, st.x, st.y - 6, 14, isAltar ? '#ffd954' : '#75f3ff', 'spark');
    const msg = isAltar
      ? actualHp > 0 || actualHunger > 0
        ? `Bendición Solar +${actualHp}♥`
        : 'Altar Dorado'
      : actualHp > 0 || actualHunger > 0
        ? `Pulso Rúnico +${actualHp}♥`
        : 'Monolito Antiguo';
    spawnCallout(sim, st.x, st.y - 16, msg, isAltar ? '#ffe680' : '#8cf5ff');
    return 'blessed';
  }
  if (st.kind === 'windmill') {
    const wbSlots = getAttachedWheelbarrow(sim)?.slots ?? [];
    if (countItemInInventory(p.hotbar, p.backpack, 'wheat', wbSlots) >= 2) {
      if (consumeItemFromInventory(p.hotbar, p.backpack, 'wheat', 2, wbSlots)) {
        const added = addItemToInventory(p.hotbar, p.backpack, 'bread', 2, wbSlots);
        if (added === 2) {
          sim.itemsCrafted += 1;
          spawnParticleBurst(sim, st.x, st.y - 8, 10, '#f5e4b8', 'dust');
          spawnCallout(sim, st.x, st.y - 16, '+2 Pan (Molino)', '#ffe799');
          return 'milled';
        }
        if (added > 0) {
          consumeItemFromInventory(p.hotbar, p.backpack, 'bread', added, wbSlots);
        }
        addItemToInventory(p.hotbar, p.backpack, 'wheat', 2, wbSlots);
        spawnCallout(sim, st.x, st.y - 16, 'Mochila llena', '#ffd980');
        return 'none';
      }
    }
    spawnParticleBurst(sim, st.x, st.y - 8, 5, '#f5e4b8', 'dust');
    spawnCallout(sim, st.x, st.y - 16, 'Molino: 2 Trigo → 2 Pan', '#f7e6b7');
    return 'milled';
  }
  if (isWoodSignpostKind(st.kind)) {
    const site = getSiteReservationAt(st.tx, st.ty, sim.worldSeed, sim.worldGenConfig);
    const msg =
      site && site.kind !== 'camp' && site.kind !== 'mine'
        ? `${getWorldSiteName(site)} · ${getWorldSiteSubtitle(site)}`
        : 'Camino Real';
    spawnCallout(sim, st.x, st.y - 14, msg, '#ffe89e');
    return 'read_sign';
  }
  return 'none';
}

const DIRECT_INTERACT_STRUCT_KINDS = new Set<StructureKind>([
  'chest',
  'wooden_barrel',
  'miner_crate',
  'mine_urn',
  'fence_gate',
  'cozy_bed',
  'furnace',
  'campfire',
  'workbench',
  'anvil',
  'alchemy_table',
  'loom',
  'arcane_table',
  'monolith_pedestal',
  'primordial_stone',
  'village_well',
  'stone_well',
  'town_fountain',
  'ancient_altar',
  'monolith',
  'windmill',
  'signpost',
  'wood_chair',
  'wood_bench',
  'stone_planter',
]);

function isDirectInteractStructureKind(kind: StructureKind): boolean {
  return (
    DIRECT_INTERACT_STRUCT_KINDS.has(kind) ||
    isGateStructureKind(kind) ||
    isContainerStructureKind(kind) ||
    isBedStructureKind(kind) ||
    isWorkbenchStructureKind(kind) ||
    isWaterWellKind(kind) ||
    isPlanterStructureKind(kind) ||
    isWoodChairKind(kind) ||
    isWoodBenchKind(kind) ||
    isWoodSignpostKind(kind)
  );
}

function getStructureEdgeDistanceToPoint(st: PlacedStructure, px: number, py: number): number {
  const fp = getStructureFootprint(st.kind, st.rotation ?? 0);
  const sw = st.widthTiles ?? fp.w;
  const sh = st.heightTiles ?? fp.h;
  const nx = Math.max(st.tx * TILE_SIZE, Math.min(px, (st.tx + sw) * TILE_SIZE));
  const ny = Math.max(st.ty * TILE_SIZE, Math.min(py, (st.ty + sh) * TILE_SIZE));
  return Math.hypot(nx - px, ny - py);
}

function findNearestDirectInteractiveStructure(
  sim: GameSimulation,
  wx: number,
  wy: number,
  maxTapDist: number,
  maxPlayerReach: number,
): { st: PlacedStructure; tapDist: number } | null {
  const tx = Math.floor(wx / TILE_SIZE);
  const ty = Math.floor(wy / TILE_SIZE);
  const exact = getStructureAtSimTile(sim, tx, ty);
  if (exact && isDirectInteractStructureKind(exact.kind)) {
    if (getStructureEdgeDistanceToPoint(exact, sim.player.x, sim.player.y) <= maxPlayerReach) {
      return { st: exact, tapDist: 0 };
    }
  }
  let best: { st: PlacedStructure; tapDist: number } | null = null;
  forEachStructureNear(sim, wx, wy, maxTapDist + TILE_SIZE * 8, (st) => {
    if (!isDirectInteractStructureKind(st.kind)) return;
    let tapDist = getStructureEdgeDistanceToPoint(st, wx, wy);
    if (st.kind === 'primordial_stone') {
      const fp = getStructureFootprint(st.kind, st.rotation ?? 0);
      const sw = st.widthTiles ?? fp.w;
      const sh = st.heightTiles ?? fp.h;
      const vnx = Math.max(st.tx * TILE_SIZE - 6, Math.min(wx, (st.tx + sw) * TILE_SIZE + 6));
      const vny = Math.max(st.ty * TILE_SIZE - 60, Math.min(wy, (st.ty + sh) * TILE_SIZE + 8));
      tapDist = Math.hypot(vnx - wx, vny - wy);
    }
    if (tapDist > maxTapDist) return;
    const playerDist = getStructureEdgeDistanceToPoint(st, sim.player.x, sim.player.y);
    if (playerDist > maxPlayerReach) return;
    if (!best || tapDist < best.tapDist) {
      best = { st, tapDist };
    }
  });
  return best;
}

interface DirectTapCandidate {
  kind: InteractTargetKind;
  tapDist: number;
  execute: () => InteractResult;
}

function findBestDirectTapCandidate(
  sim: GameSimulation,
  wx: number,
  wy: number,
  isTouch: boolean,
): DirectTapCandidate | null {
  const p = sim.player;
  const tapRadius = isTouch ? 20 : 12;
  const maxReach = isTouch ? 54 : 50;
  let best: DirectTapCandidate | null = null;
  const consider = (cand: DirectTapCandidate) => {
    if (!best || cand.tapDist < best.tapDist) {
      best = cand;
    }
  };

  // 1. Guide NPC (surface, awake or petrified)
  if (sim.activeZone === 'surface') {
    const npcTapRadius = isTouch ? 18 : 13;
    for (const npc of sim.npcs) {
      const tapDist = Math.hypot(npc.x - wx, npc.y - 4 - wy);
      const playerDist = Math.hypot(npc.x - p.x, npc.y - p.y);
      if (tapDist <= npcTapRadius && playerDist <= maxReach) {
        consider({
          kind: 'guide_npc',
          tapDist: Math.max(0, tapDist - 2),
          execute: () => interactWithNpc(sim, npc),
        });
      }
    }
  }

  // 2. Interactive structures (doors, chests, stations, beds, shrines, signs)
  const hitStruct = findNearestDirectInteractiveStructure(sim, wx, wy, isTouch ? 16 : 9, maxReach);
  if (hitStruct) {
    const st = hitStruct.st;
    const kind: InteractTargetKind =
      isGateStructureKind(st.kind)
        ? 'fence_gate'
        : isBedStructureKind(st.kind)
          ? 'bed'
          : st.kind === 'monolith_pedestal'
            ? 'pedestal'
            : st.kind === 'primordial_stone'
              ? 'primordial_stone'
              : isWoodSignpostKind(st.kind)
              ? 'signpost'
              : isWoodChairKind(st.kind) || isWoodBenchKind(st.kind) || isPlanterStructureKind(st.kind)
                ? 'chair'
                : isWaterWellKind(st.kind)
                  ? 'well'
                  : st.kind === 'ancient_altar' || st.kind === 'monolith'
                    ? 'shrine'
                    : st.kind === 'windmill'
                      ? 'windmill'
                      : isContainerStructureKind(st.kind) || st.kind === 'mine_urn'
                        ? 'chest'
                        : 'station';
    consider({
      kind,
      tapDist: hitStruct.tapDist,
      execute: () => interactWithStructure(sim, st),
    });
  }

  // 3. Mine entrance (surface) or Mine ladders (mine)
  if (sim.activeZone === 'surface') {
    const mineSite = findNearestMineSite(wx, wy, isTouch ? 28 : 22, sim.worldSeed, sim.worldGenConfig);
    if (mineSite) {
      const mx = (mineSite.centerTx + 0.5) * TILE_SIZE;
      const my = (mineSite.centerTy + 0.5) * TILE_SIZE;
      const tapDist = Math.hypot(mx - wx, my - wy);
      const playerDist = Math.hypot(mx - p.x, my - p.y);
      if (playerDist <= 46) {
        consider({
          kind: 'mine_enter',
          tapDist,
          execute: () => (enterMineSite(sim, mineSite) ? 'entered_mine' : 'none'),
        });
      }
    }
  } else if (sim.activeMineLayout) {
    const ladderTapR = isTouch ? 24 : 18;
    const up = sim.activeMineLayout.upLadder;
    const upCx = (up.tx + 0.5) * TILE_SIZE;
    const upCy = (up.ty + 0.5) * TILE_SIZE;
    const upTapDist = Math.hypot(upCx - wx, upCy - wy);
    if (upTapDist <= ladderTapR && Math.hypot(upCx - p.x, upCy - p.y) <= 44) {
      consider({
        kind: 'mine_ladder',
        tapDist: upTapDist,
        execute: () => {
          if (sim.mineFloor <= 1) return exitMineToSurface(sim) ? 'exited_mine' : 'none';
          return changeMineFloor(sim, sim.mineFloor - 1) ? 'changed_mine_floor' : 'none';
        },
      });
    }
    const down = sim.activeMineLayout.downLadder;
    if (down) {
      const downCx = (down.tx + 0.5) * TILE_SIZE;
      const downCy = (down.ty + 0.5) * TILE_SIZE;
      const downTapDist = Math.hypot(downCx - wx, downCy - wy);
      if (downTapDist <= ladderTapR && Math.hypot(downCx - p.x, downCy - p.y) <= 44) {
        consider({
          kind: 'mine_ladder',
          tapDist: downTapDist,
          execute: () => (changeMineFloor(sim, sim.mineFloor + 1) ? 'changed_mine_floor' : 'none'),
        });
      }
    }
  }

  // 4. Active / stay pet directly tapped on map (slight +3 tiebreaker so overlapping gate/Guide wins if equidistant)
  const petTapRadius = isTouch ? 18 : 12;
  for (const pet of sim.pets) {
    if (pet.mode === 'home' || pet.zone !== sim.activeZone) continue;
    const tapDist = Math.hypot(pet.x - wx, pet.y - 3 - wy);
    const playerDist = Math.hypot(pet.x - p.x, pet.y - p.y);
    if (tapDist <= petTapRadius && playerDist <= maxReach) {
      consider({
        kind: 'pet',
        tapDist: tapDist + 3,
        execute: () => {
          sim.openPetId = pet.id;
          return 'open_pet';
        },
      });
    }
  }

  // 5. Wheelbarrow
  for (const wb of sim.wheelbarrows) {
    const tapDist = Math.hypot(wb.x - wx, wb.y - wy);
    const playerDist = Math.hypot(wb.x - p.x, wb.y - p.y);
    if (tapDist <= tapRadius && playerDist <= 48) {
      consider({
        kind: 'wheelbarrow',
        tapDist: tapDist + 2,
        execute: () => {
          if (sim.attachedWheelbarrowId === wb.id) {
            sim.attachedWheelbarrowId = null;
            return 'detached_wheelbarrow';
          }
          sim.attachedWheelbarrowId = wb.id;
          spawnParticleBurst(sim, wb.x, wb.y, 4, '#d9b573', 'dust');
          return 'attached_wheelbarrow';
        },
      });
    }
  }

  // 5b. Wooden Boat (board / disembark on surface)
  if (sim.activeZone === 'surface') {
    for (const boat of sim.boats) {
      const tapDist = Math.hypot(boat.x - wx, boat.y - wy);
      const playerDist = Math.hypot(boat.x - p.x, boat.y - p.y);
      if (tapDist <= (isTouch ? 20 : 14) && playerDist <= 48) {
        consider({
          kind: 'boat',
          tapDist: tapDist + 1,
          execute: () => {
            if (sim.ridingBoatId === boat.id) {
              const shore = findBoatDisembarkPoint(sim, boat);
              if (!shore) {
                spawnCallout(sim, p.x, p.y - 14, 'Acércate a la orilla', '#9ceaff');
                return 'none';
              }
              p.x = shore.x;
              p.y = shore.y;
              p.vx = 0;
              p.vy = 0;
              sim.ridingBoatId = null;
              spawnParticleBurst(sim, shore.x, shore.y, 6, '#9ceaff', 'spark');
              spawnCallout(sim, shore.x, shore.y - 14, 'En tierra', '#e4ffd6');
              return 'disembarked_boat';
            }
            if (sim.attachedWheelbarrowId) {
              sim.attachedWheelbarrowId = null;
              spawnCallout(sim, p.x, p.y - 18, 'Carretilla en tierra', '#f5e7c4');
            }
            sim.ridingBoatId = boat.id;
            p.x = boat.x;
            p.y = boat.y;
            p.vx = 0;
            p.vy = 0;
            spawnParticleBurst(sim, boat.x, boat.y, 6, '#9ceaff', 'spark');
            return 'boarded_boat';
          },
        });
      }
    }
  }

  // 6. Tameable animal / shearable sheep / berry fox
  const heldItemId = p.hotbar[p.activeHotbarIndex]?.itemId ?? null;
  const wbSlots = getAttachedWheelbarrow(sim)?.slots ?? [];
  for (const a of sim.animals) {
    if (!a.active) continue;
    const tapDist = Math.hypot(a.x - wx, a.y - wy);
    const playerDist = Math.hypot(a.x - p.x, a.y - p.y);
    if (tapDist > tapRadius || playerDist > 48) continue;
    if (heldItemId && canFoodTameAnimal(a.kind, heldItemId)) {
      consider({
        kind: 'tame_animal',
        tapDist: tapDist + 2,
        execute: () => tryTameNearbyAnimal(sim),
      });
    } else if (a.kind === 'sheep' && !a.sheared) {
      consider({
        kind: 'shear_sheep',
        tapDist: tapDist + 3,
        execute: () => shearWildSheep(sim, a, wbSlots),
      });
    } else if (
      a.kind === 'fox' &&
      a.state !== 'guide' &&
      countItemInInventory(p.hotbar, p.backpack, 'berry', wbSlots) >= 1
    ) {
      consider({
        kind: 'feed_fox',
        tapDist: tapDist + 3,
        execute: () => feedWildFox(sim, a, wbSlots),
      });
    }
  }

  // 7. Mature farm crop
  const tx = Math.floor(wx / TILE_SIZE);
  const ty = Math.floor(wy / TILE_SIZE);
  const plot = sim.farmPlotsByTile.get(tileKey(tx, ty));
  if (plot && plot.cropKind && plot.stage >= 3) {
    const cx = (tx + 0.5) * TILE_SIZE;
    const cy = (ty + 0.5) * TILE_SIZE;
    if (Math.hypot(cx - p.x, cy - p.y) <= 48) {
      consider({
        kind: 'crop',
        tapDist: Math.hypot(cx - wx, cy - wy) + 4,
        execute: () => (harvestCropPlot(sim, plot) ? 'harvested' : 'none'),
      });
    }
  }

  return best;
}

export function canTapInteractPoint(
  sim: GameSimulation,
  wx: number,
  wy: number,
  isTouch: boolean,
  heldItemId: ItemId | null,
): boolean {
  const cand = findBestDirectTapCandidate(sim, wx, wy, isTouch);
  if (!cand) return false;
  if (cand.kind === 'boat') return true;
  const def = heldItemId ? ITEM_DEFINITIONS[heldItemId] : null;
  if (!def) return true;
  if (def.floorKind || def.groundKind) {
    return (
      cand.kind === 'guide_npc' ||
      cand.kind === 'fence_gate' ||
      cand.kind === 'mine_enter' ||
      cand.kind === 'mine_ladder' ||
      cand.kind === 'pet'
    );
  }
  if (def.category === 'placeable' || def.category === 'seed' || def.toolKind === 'hoe') {
    return (
      cand.kind === 'guide_npc' ||
      cand.kind === 'fence_gate' ||
      cand.kind === 'mine_enter' ||
      cand.kind === 'mine_ladder' ||
      cand.kind === 'chest' ||
      cand.kind === 'station' ||
      cand.kind === 'bed' ||
      cand.kind === 'pet'
    );
  }
  if (def.toolKind === 'pick' || def.toolKind === 'hammer' || def.toolKind === 'shovel') {
    return (
      cand.kind === 'guide_npc' ||
      cand.kind === 'mine_enter' ||
      cand.kind === 'mine_ladder' ||
      cand.kind === 'pet'
    );
  }
  return true;
}

export function interactAtPoint(
  sim: GameSimulation,
  wx: number,
  wy: number,
  isTouch = false,
): InteractResult {
  const cand = findBestDirectTapCandidate(sim, wx, wy, isTouch);
  return cand ? cand.execute() : 'none';
}

export function interactAtTile(sim: GameSimulation, tx: number, ty: number): InteractResult {
  const p = sim.player;
  const cx = tx * TILE_SIZE + TILE_SIZE / 2;
  const cy = ty * TILE_SIZE + TILE_SIZE / 2;
  if (Math.hypot(cx - p.x, cy - p.y) > 48) return 'none';

  const key = tileKey(tx, ty);
  const st = getStructureAtSimTile(sim, tx, ty);
  if (st) {
    return interactWithStructure(sim, st);
  }

  if (sim.activeZone === 'surface') {
    const mineSite = findNearestMineSite(cx, cy, 24, sim.worldSeed, sim.worldGenConfig);
    if (mineSite && enterMineSite(sim, mineSite)) {
      return 'entered_mine';
    }
  } else if (sim.activeMineLayout) {
    const up = sim.activeMineLayout.upLadder;
    const down = sim.activeMineLayout.downLadder;
    if (Math.abs(tx - up.tx) <= 1 && Math.abs(ty - up.ty) <= 1) {
      if (sim.mineFloor <= 1) {
        if (exitMineToSurface(sim)) return 'exited_mine';
      } else if (changeMineFloor(sim, sim.mineFloor - 1)) {
        return 'changed_mine_floor';
      }
    }
    if (down && Math.abs(tx - down.tx) <= 1 && Math.abs(ty - down.ty) <= 1) {
      if (changeMineFloor(sim, sim.mineFloor + 1)) {
        return 'changed_mine_floor';
      }
    }
  }

  const plot = sim.farmPlotsByTile.get(key);
  if (plot && plot.cropKind && plot.stage >= 3) {
    if (harvestCropPlot(sim, plot)) return 'harvested';
  }

  return 'none';
}

export function getTetheredTargetLabel(sim: GameSimulation): string | null {
  const t = sim.tetherTarget;
  if (!t || sim.activeZone !== 'surface') return null;
  if (t.kind === 'npc') {
    const npc = sim.npcs.find((n) => n.id === t.npcId);
    if (!npc) return null;
    return npc.petrified ? `Estatua: ${npc.name}` : npc.name;
  }
  const animal = sim.animals.find((a) => a.active && a.id === t.animalId);
  if (!animal) return null;
  return ANIMAL_SPECS[animal.kind].label;
}

function tryUnpetrifyNpc(
  sim: GameSimulation,
  npc: NpcEntity,
  events?: SimulationAudioEvents,
): boolean {
  if (sim.activeZone !== 'surface' || !npc.petrified) return false;
  const ntx = Math.floor(npc.x / TILE_SIZE);
  const nty = Math.floor(npc.y / TILE_SIZE);
  let hasNearbyHouseSignal = false;
  for (const roof of sim.villageRoofsById.values()) {
    if (ntx >= roof.tx1 && ntx <= roof.tx2 && nty >= roof.ty1 && nty <= roof.ty2) {
      hasNearbyHouseSignal = true;
      break;
    }
  }
  if (!hasNearbyHouseSignal) {
    outer: for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        if (
          sim.floorsByTile.has(tileKey(ntx + dx, nty + dy)) ||
          getStructureAtSimTile(sim, ntx + dx, nty + dy) !== null
        ) {
          hasNearbyHouseSignal = true;
          break outer;
        }
      }
    }
  }
  if (!hasNearbyHouseSignal) return false;

  const evalRes = evaluateHouseAtPosition(
    {
      structuresByTile: sim.structuresByTile,
      floorsByTile: sim.floorsByTile,
      worldSeed: sim.worldSeed,
      worldGenConfig: sim.worldGenConfig,
      villageRoofs: sim.villageRoofsById.values(),
    },
    npc.x,
    npc.y,
  );
  if (!evalRes.valid || !evalRes.bounds) return false;

  npc.petrified = false;
  npc.homeBounds = evalRes.bounds;
  npc.state = 'idle';
  npc.stateTimer = 1.4;
  npc.targetX = evalRes.bounds.centerX;
  npc.targetY = evalRes.bounds.centerY;
  npc.unpetrifyFlash = 1.6;
  if (sim.tetherTarget?.kind === 'npc' && sim.tetherTarget.npcId === npc.id) {
    sim.tetherTarget = null;
  }
  spawnParticleBurst(sim, npc.x, npc.y - 4, 16, '#ffe878', 'spark');
  spawnCallout(sim, npc.x, npc.y - 20, `¡${npc.name} ha despertado!`, '#fff3a8');
  if (events) events.unpetrifiedNpc = true;
  return true;
}

export function toggleRopeTetherNearby(sim: GameSimulation): 'attached' | 'detached' | 'none' {
  if (sim.activeZone !== 'surface') return 'none';
  if (sim.tetherTarget) {
    const prevTarget = sim.tetherTarget;
    sim.tetherTarget = null;
    if (prevTarget.kind === 'npc') {
      const npc = sim.npcs.find((n) => n.id === prevTarget.npcId);
      if (npc && npc.petrified) {
        if (tryUnpetrifyNpc(sim, npc)) {
          return 'detached';
        }
        const evalRes = evaluateHouseAtPosition(
          {
            structuresByTile: sim.structuresByTile,
            floorsByTile: sim.floorsByTile,
            worldSeed: sim.worldSeed,
            worldGenConfig: sim.worldGenConfig,
            villageRoofs: sim.villageRoofsById.values(),
          },
          npc.x,
          npc.y,
        );
        if (evalRes.enclosed || evalRes.wallCount > 0 || evalRes.floorCount > 0) {
          spawnCallout(sim, npc.x, npc.y - 18, `${npc.name} · ${evalRes.statusText}`, '#dce6f2');
          return 'detached';
        }
      }
    }
    spawnCallout(sim, sim.player.x, sim.player.y - 16, 'Cuerda suelta', '#f5e7c4');
    return 'detached';
  }
  const p = sim.player;
  let bestDist = 48;
  let bestTarget: TetherTarget | null = null;
  let bestX = 0;
  let bestY = 0;
  let bestLabel = '';

  for (const npc of sim.npcs) {
    if (!npc.petrified) continue;
    const d = Math.hypot(npc.x - p.x, npc.y - p.y);
    if (d <= bestDist) {
      bestDist = d;
      bestTarget = { kind: 'npc', npcId: npc.id };
      bestX = npc.x;
      bestY = npc.y;
      bestLabel = npc.name;
    }
  }
  for (const a of sim.animals) {
    if (!a.active) continue;
    const d = Math.hypot(a.x - p.x, a.y - p.y);
    if (d <= bestDist) {
      bestDist = d;
      bestTarget = { kind: 'animal', animalId: a.id };
      bestX = a.x;
      bestY = a.y;
      bestLabel = ANIMAL_SPECS[a.kind].label;
    }
  }

  if (!bestTarget) return 'none';
  sim.tetherTarget = bestTarget;
  spawnParticleBurst(sim, bestX, bestY - 4, 6, '#e8c987', 'dust');
  spawnCallout(sim, bestX, bestY - 16, `Atado: ${bestLabel}`, '#ffe89e');
  return 'attached';
}

function interactWithNpc(sim: GameSimulation, npc: NpcEntity): InteractResult {
  if (!npc.petrified) {
    sim.openGuideNpcId = npc.id;
    return 'open_guide';
  }
  if (tryUnpetrifyNpc(sim, npc)) {
    return 'inspect_statue';
  }
  const evalRes = evaluateHouseAtPosition(
    {
      structuresByTile: sim.structuresByTile,
      floorsByTile: sim.floorsByTile,
      worldSeed: sim.worldSeed,
      worldGenConfig: sim.worldGenConfig,
      villageRoofs: sim.villageRoofsById.values(),
    },
    npc.x,
    npc.y,
  );
  spawnCallout(
    sim,
    npc.x,
    npc.y - 18,
    `${npc.name} (Petrificado) · ${evalRes.statusText}`,
    '#dce6f2',
  );
  return 'inspect_statue';
}

function shearWildSheep(
  sim: GameSimulation,
  a: AnimalEntity,
  wbSlots: Array<InventorySlot | null>,
): InteractResult {
  const p = sim.player;
  const res = shearSheep(a, sim.dayNumber);
  if (!res.shearedNow) return 'none';
  discoverItem(sim, 'wool');
  const added = addItemToInventory(p.hotbar, p.backpack, 'wool', res.woolCount, wbSlots);
  const rem = res.woolCount - added;
  if (rem > 0) {
    spawnWorldDrop(sim, a.x, a.y, 'wool', rem, 0.35);
  }
  spawnParticleBurst(sim, a.x, a.y - 4, 8, '#fffef5', 'petal');
  spawnCallout(sim, a.x, a.y - 12, `+${res.woolCount} Lana`, '#fffef5');
  return 'sheared_sheep';
}

function feedWildFox(
  sim: GameSimulation,
  a: AnimalEntity,
  wbSlots: Array<InventorySlot | null>,
): InteractResult {
  const p = sim.player;
  if (consumeItemFromInventory(p.hotbar, p.backpack, 'berry', 1, wbSlots)) {
    const target = findFoxGuideTarget(sim, a.x, a.y);
    feedFoxForGuide(a, target.x, target.y);
    spawnParticleBurst(sim, a.x, a.y - 6, 8, '#ffd95e', 'spark');
    spawnCallout(sim, a.x, a.y - 14, '¡El zorro te guía!', '#ffe899');
    return 'fed_fox';
  }
  return 'none';
}

function harvestHerbTuft(
  sim: GameSimulation,
  tuft: GrassTuft,
  herbItemId: ItemId,
  wbSlots: Array<InventorySlot | null>,
): InteractResult {
  const p = sim.player;
  tuft.isCut = true;
  tuft.regrowTimer =
    tuft.kind === 'glow_mushroom' || tuft.kind === 'blue_mushroom'
      ? 90
      : tuft.kind === 'mushroom' ||
          tuft.kind === 'moon_moss' ||
          tuft.kind === 'fire_leaf' ||
          tuft.kind === 'sun_flower' ||
          tuft.kind === 'frost_bloom' ||
          tuft.kind === 'bog_reed' ||
          tuft.kind === 'cactus'
        ? 60
        : 45;
  const count = tuft.kind === 'berry_bush' ? 2 : 1;
  discoverItem(sim, herbItemId);
  const added = addItemToInventory(p.hotbar, p.backpack, herbItemId, count, wbSlots);
  const rem = count - added;
  if (rem > 0) {
    spawnWorldDrop(sim, tuft.x, tuft.y, herbItemId, rem, 0.35);
  }
  const burstColor =
    tuft.kind === 'glow_mushroom'
      ? '#6ef7e0'
      : tuft.kind === 'blue_mushroom'
        ? '#5ca8ff'
        : tuft.kind === 'sun_flower'
          ? '#ffe04d'
          : tuft.kind === 'moon_moss'
            ? '#8ef2d8'
            : tuft.kind === 'fire_leaf'
              ? '#ff7a33'
              : tuft.kind === 'frost_bloom'
                ? '#94ebff'
                : tuft.kind === 'bog_reed'
                  ? '#7ec96e'
                  : tuft.kind === 'cactus'
                    ? '#eb5d75'
                    : tuft.kind === 'mushroom'
                      ? '#d98c5f'
                      : '#eb465f';
  spawnParticleBurst(
    sim,
    tuft.x,
    tuft.y,
    5,
    burstColor,
    tuft.kind === 'glow_mushroom' || tuft.kind === 'blue_mushroom' || tuft.kind === 'frost_bloom'
      ? 'spark'
      : 'petal',
  );
  if (added > 0) {
    spawnCallout(
      sim,
      tuft.x,
      tuft.y - 10,
      `+${added} ${ITEM_DEFINITIONS[herbItemId].shortName}`,
      burstColor,
    );
  }
  return 'harvested';
}

interface ResolvedInteractAction {
  preview: InteractTargetPreview;
  score: number;
  execute: () => InteractResult;
}

function getStationPreviewLabel(kind: StructureKind, hasCookable: boolean): string {
  if (isWorkbenchStructureKind(kind)) return 'Mesa';
  switch (kind) {
    case 'furnace':
      return 'Horno';
    case 'campfire':
      return hasCookable ? 'Cocinar' : 'Hoguera';
    case 'workbench':
      return 'Mesa';
    case 'anvil':
      return 'Yunque';
    case 'alchemy_table':
      return 'Alquimia';
    case 'loom':
      return 'Telar';
    case 'arcane_table':
      return 'Arcana';
    default:
      return 'Estación';
  }
}

function resolveInteractTarget(sim: GameSimulation): ResolvedInteractAction | null {
  const p = sim.player;
  const attachedWb = getAttachedWheelbarrow(sim);
  const wbSlots = attachedWb?.slots ?? [];
  const heldItemId = p.hotbar[p.activeHotbarIndex]?.itemId ?? null;
  const holdingRope = heldItemId === 'rope';

  // Priority 0: Rope tethering overrides when holding rope or already leading a target
  if (holdingRope && sim.activeZone === 'surface') {
    for (const npc of sim.npcs) {
      if (npc.petrified && Math.hypot(npc.x - p.x, npc.y - p.y) <= 44) {
        const evalRes = evaluateHouseAtPosition(
          {
            structuresByTile: sim.structuresByTile,
            floorsByTile: sim.floorsByTile,
            worldSeed: sim.worldSeed,
            worldGenConfig: sim.worldGenConfig,
            villageRoofs: sim.villageRoofsById.values(),
          },
          npc.x,
          npc.y,
        );
        if (evalRes.valid && evalRes.bounds) {
          return {
            preview: { kind: 'guide_npc', label: 'Despertar', wx: npc.x, wy: npc.y },
            score: -100,
            execute: () => {
              tryUnpetrifyNpc(sim, npc);
              return 'inspect_statue';
            },
          };
        }
      }
    }
    if (sim.tetherTarget) {
      const nearGate = findNearestStructure(sim, isGateStructureKind, 34);
      if (nearGate) {
        return {
          preview: {
            kind: 'fence_gate',
            label: nearGate.isOpen ? 'Cerrar puerta' : 'Abrir puerta',
            wx: nearGate.x,
            wy: nearGate.y,
            w: 1,
            h: 1,
          },
          score: -95,
          execute: () => interactWithStructure(sim, nearGate),
        };
      }
      const tetherLbl = getTetheredTargetLabel(sim);
      return {
        preview: {
          kind: 'rope_tether',
          label: tetherLbl ? `Soltar ${tetherLbl}` : 'Soltar cuerda',
          wx: p.x,
          wy: p.y,
        },
        score: -90,
        execute: () => {
          const res = toggleRopeTetherNearby(sim);
          return res === 'detached' ? 'detached_tether' : 'none';
        },
      };
    }
    let bestTetherDist = 48;
    let tetherX = p.x;
    let tetherY = p.y;
    let foundTetherable = false;
    for (const npc of sim.npcs) {
      if (!npc.petrified) continue;
      const d = Math.hypot(npc.x - p.x, npc.y - p.y);
      if (d <= bestTetherDist) {
        bestTetherDist = d;
        tetherX = npc.x;
        tetherY = npc.y;
        foundTetherable = true;
      }
    }
    for (const a of sim.animals) {
      if (!a.active) continue;
      const d = Math.hypot(a.x - p.x, a.y - p.y);
      if (d <= bestTetherDist) {
        bestTetherDist = d;
        tetherX = a.x;
        tetherY = a.y;
        foundTetherable = true;
      }
    }
    if (foundTetherable) {
      return {
        preview: { kind: 'rope_tether', label: 'Atar cuerda', wx: tetherX, wy: tetherY },
        score: -85,
        execute: () => {
          const res = toggleRopeTetherNearby(sim);
          return res === 'attached' ? 'attached_tether' : res === 'detached' ? 'detached_tether' : 'none';
        },
      };
    }
  } else if (sim.tetherTarget) {
    return {
      preview: { kind: 'rope_tether', label: 'Soltar cuerda', wx: p.x, wy: p.y },
      score: -90,
      execute: () => {
        sim.tetherTarget = null;
        spawnCallout(sim, p.x, p.y - 16, 'Cuerda suelta', '#f5e7c4');
        return 'detached_tether';
      },
    };
  }

  const dirBias = (wx: number, wy: number, dist: number): number => {
    if (dist <= 10) return -6;
    const ang = Math.abs(angleDiff(Math.atan2(wy - p.y, wx - p.x), p.facingAngle));
    if (ang <= 0.72) return -8;
    if (ang >= 2.15) return 7;
    return ang * 3;
  };

  let best: ResolvedInteractAction | null = null;
  const offer = (cand: ResolvedInteractAction) => {
    if (!best || cand.score < best.score) {
      best = cand;
    }
  };

  // Priority: Disembark active boat if adjacent shore tile is reachable
  if (sim.activeZone === 'surface' && sim.ridingBoatId) {
    const activeBoat = sim.boats.find((b) => b.id === sim.ridingBoatId);
    if (activeBoat) {
      const shore = findBoatDisembarkPoint(sim, activeBoat);
      if (shore) {
        offer({
          preview: { kind: 'boat', label: 'Bajar a tierra', wx: shore.x, wy: shore.y },
          score: -82,
          execute: () => {
            p.x = shore.x;
            p.y = shore.y;
            p.vx = 0;
            p.vy = 0;
            sim.ridingBoatId = null;
            spawnParticleBurst(sim, shore.x, shore.y, 6, '#9ceaff', 'spark');
            spawnCallout(sim, shore.x, shore.y - 14, 'En tierra', '#e4ffd6');
            return 'disembarked_boat';
          },
        });
      }
    }
  }

  // Tier 1 (0..10): Mine ladders & surface Mine entrance
  if (sim.activeZone === 'surface') {
    const mineSite = findNearestMineSite(p.x, p.y, 40, sim.worldSeed, sim.worldGenConfig);
    if (mineSite) {
      const mx = (mineSite.centerTx + 0.5) * TILE_SIZE;
      const my = (mineSite.centerTy + 0.5) * TILE_SIZE;
      const dist = Math.hypot(mx - p.x, my - p.y);
      offer({
        preview: { kind: 'mine_enter', label: 'Entrar mina', wx: mx, wy: my, w: 2, h: 2 },
        score: dist + dirBias(mx, my, dist),
        execute: () => (enterMineSite(sim, mineSite) ? 'entered_mine' : 'none'),
      });
    }
  } else if (sim.activeMineLayout) {
    const up = sim.activeMineLayout.upLadder;
    const upCx = (up.tx + 0.5) * TILE_SIZE;
    const upCy = (up.ty + 0.5) * TILE_SIZE;
    const upDist = Math.hypot(upCx - p.x, upCy - p.y);
    if (upDist <= 32) {
      const tier = upDist <= 20 ? -8 : 0;
      offer({
        preview: {
          kind: 'mine_ladder',
          label: sim.mineFloor <= 1 ? 'Salir mina' : 'Subir',
          wx: upCx,
          wy: upCy,
          w: 1,
          h: 1,
        },
        score: tier + upDist + dirBias(upCx, upCy, upDist),
        execute: () => {
          if (sim.mineFloor <= 1) return exitMineToSurface(sim) ? 'exited_mine' : 'none';
          return changeMineFloor(sim, sim.mineFloor - 1) ? 'changed_mine_floor' : 'none';
        },
      });
    }
    const down = sim.activeMineLayout.downLadder;
    if (down) {
      const downCx = (down.tx + 0.5) * TILE_SIZE;
      const downCy = (down.ty + 0.5) * TILE_SIZE;
      const downDist = Math.hypot(downCx - p.x, downCy - p.y);
      if (downDist <= 32) {
        const tier = downDist <= 20 ? -8 : 0;
        offer({
          preview: { kind: 'mine_ladder', label: 'Bajar', wx: downCx, wy: downCy, w: 1, h: 1 },
          score: tier + downDist + dirBias(downCx, downCy, downDist),
          execute: () => (changeMineFloor(sim, sim.mineFloor + 1) ? 'changed_mine_floor' : 'none'),
        });
      }
    }
  }

  // Tier 1 (0): Guide NPC (surface)
  if (sim.activeZone === 'surface') {
    for (const npc of sim.npcs) {
      const dist = Math.hypot(npc.x - p.x, npc.y - p.y);
      if (dist <= 44) {
        offer({
          preview: {
            kind: 'guide_npc',
            label: npc.petrified ? 'Estatua' : npc.name,
            wx: npc.x,
            wy: npc.y,
          },
          score: dist - 4 + dirBias(npc.x, npc.y, dist),
          execute: () => interactWithNpc(sim, npc),
        });
      }
    }
  }

  // Tier 1 (0..5): Fence gates, Chests, Beds, Stations, Pedestal, Shrines, Wells, Mills, Signs, Chairs
  const hasCookable =
    countItemInInventory(p.hotbar, p.backpack, 'raw_meat', wbSlots) >= 1 ||
    countItemInInventory(p.hotbar, p.backpack, 'raw_fish', wbSlots) >= 1;

  forEachStructureNear(sim, p.x, p.y, 44, (st) => {
    const edgeDist = getStructureEdgeDistanceToPoint(st, p.x, p.y);
    const fp = getStructureFootprint(st.kind, st.rotation ?? 0);
    const sw = st.widthTiles ?? fp.w;
    const sh = st.heightTiles ?? fp.h;
    const db = dirBias(st.x, st.y, edgeDist);

    if (isGateStructureKind(st.kind) && edgeDist <= 28) {
      offer({
        preview: {
          kind: 'fence_gate',
          label: st.isOpen ? 'Cerrar puerta' : 'Abrir puerta',
          wx: st.x,
          wy: st.y,
          w: sw,
          h: sh,
        },
        score: edgeDist + db,
        execute: () => interactWithStructure(sim, st),
      });
      return;
    }
    if (isContainerStructureKind(st.kind) && edgeDist <= 22) {
      offer({
        preview: {
          kind: 'chest',
          label: st.kind === 'miner_crate' ? 'Caja Minera' : isBarrelStructureKind(st.kind) ? 'Barril' : 'Cofre',
          wx: st.x,
          wy: st.y,
          w: sw,
          h: sh,
        },
        score: 2 + edgeDist + db,
        execute: () => interactWithStructure(sim, st),
      });
      return;
    }
    if (st.kind === 'mine_urn' && st.slotted && edgeDist <= 22) {
      offer({
        preview: { kind: 'chest', label: 'Urna', wx: st.x, wy: st.y, w: sw, h: sh },
        score: 3 + edgeDist + db,
        execute: () => interactWithStructure(sim, st),
      });
      return;
    }
    if (isBedStructureKind(st.kind) && edgeDist <= 18) {
      const canSleepNow = sim.dayProgress >= 0.72 || sim.dayProgress < 0.04;
      offer({
        preview: { kind: 'bed', label: 'Dormir', wx: st.x, wy: st.y, w: sw, h: sh },
        score: (canSleepNow ? 2 : 34) + edgeDist + db,
        execute: () => interactWithStructure(sim, st),
      });
      return;
    }
    if (st.kind === 'monolith_pedestal' && edgeDist <= 34) {
      offer({
        preview: { kind: 'pedestal', label: 'Pedestal', wx: st.x, wy: st.y, w: sw, h: sh },
        score: 2 + edgeDist + db,
        execute: () => interactWithStructure(sim, st),
      });
      return;
    }
    if (st.kind === 'primordial_stone' && edgeDist <= 30) {
      const lore = getPrimordialStoneLore(st.stoneIndex ?? 0);
      offer({
        preview: {
          kind: 'primordial_stone',
          label: `Roca ${lore.roman}`,
          wx: st.x,
          wy: st.y,
          w: sw,
          h: sh,
        },
        score: 3 + edgeDist + db,
        execute: () => interactWithStructure(sim, st),
      });
      return;
    }
    if ((st.kind === 'ancient_altar' || st.kind === 'monolith') && edgeDist <= 30) {
      offer({
        preview: {
          kind: 'shrine',
          label: st.kind === 'ancient_altar' ? 'Altar' : 'Monolito',
          wx: st.x,
          wy: st.y,
          w: sw,
          h: sh,
        },
        score: 4 + edgeDist + db,
        execute: () => interactWithStructure(sim, st),
      });
      return;
    }
    if (isWaterWellKind(st.kind) && edgeDist <= 30) {
      offer({
        preview: {
          kind: 'well',
          label: st.kind === 'town_fountain' ? 'Fuente' : st.kind === 'stone_well' ? 'Pozo Piedra' : 'Pozo',
          wx: st.x,
          wy: st.y,
          w: sw,
          h: sh,
        },
        score: 4 + edgeDist + db,
        execute: () => interactWithStructure(sim, st),
      });
      return;
    }
    if (st.kind === 'windmill' && edgeDist <= 32) {
      offer({
        preview: { kind: 'windmill', label: 'Molino', wx: st.x, wy: st.y, w: sw, h: sh },
        score: 4 + edgeDist + db,
        execute: () => interactWithStructure(sim, st),
      });
      return;
    }
    const stationReach = st.kind === 'campfire' ? (hasCookable ? 24 : 13.5) : 22;
    if (
      (st.kind === 'furnace' ||
        st.kind === 'campfire' ||
        isWorkbenchStructureKind(st.kind) ||
        st.kind === 'anvil' ||
        st.kind === 'alchemy_table' ||
        st.kind === 'loom' ||
        st.kind === 'arcane_table') &&
      edgeDist <= stationReach
    ) {
      const isCampfireCook = st.kind === 'campfire' && hasCookable;
      offer({
        preview: {
          kind: isCampfireCook ? 'campfire_cook' : 'station',
          label: getStationPreviewLabel(st.kind, hasCookable),
          wx: st.x,
          wy: st.y,
          w: sw,
          h: sh,
        },
        score: 4 + edgeDist + db,
        execute: () => {
          if (st.kind === 'campfire') {
            if (countItemInInventory(p.hotbar, p.backpack, 'raw_meat', wbSlots) >= 1) {
              if (consumeItemFromInventory(p.hotbar, p.backpack, 'raw_meat', 1, wbSlots)) {
                const added = addItemToInventory(p.hotbar, p.backpack, 'cooked_meat', 1, wbSlots);
                if (added > 0) {
                  sim.itemsCrafted += 1;
                  discoverItem(sim, 'cooked_meat');
                  spawnParticleBurst(sim, p.x, p.y - 4, 8, '#ff9c3b', 'ember');
                  spawnCallout(sim, p.x, p.y - 16, '+1 Asado', '#ffd285');
                  return 'cooked';
                }
                addItemToInventory(p.hotbar, p.backpack, 'raw_meat', 1, wbSlots);
              }
            }
            if (countItemInInventory(p.hotbar, p.backpack, 'raw_fish', wbSlots) >= 1) {
              if (consumeItemFromInventory(p.hotbar, p.backpack, 'raw_fish', 1, wbSlots)) {
                const added = addItemToInventory(p.hotbar, p.backpack, 'cooked_fish', 1, wbSlots);
                if (added > 0) {
                  sim.itemsCrafted += 1;
                  discoverItem(sim, 'cooked_fish');
                  spawnParticleBurst(sim, p.x, p.y - 4, 8, '#ff9c3b', 'ember');
                  spawnCallout(sim, p.x, p.y - 16, '+1 Pez Asado', '#ffd285');
                  return 'cooked';
                }
                addItemToInventory(p.hotbar, p.backpack, 'raw_fish', 1, wbSlots);
              }
            }
          }
          return interactWithStructure(sim, st);
        },
      });
      return;
    }
    if (isWoodSignpostKind(st.kind) && edgeDist <= 22) {
      offer({
        preview: { kind: 'signpost', label: 'Cartel', wx: st.x, wy: st.y, w: sw, h: sh },
        score: 26 + edgeDist + db,
        execute: () => interactWithStructure(sim, st),
      });
      return;
    }
    if ((isWoodChairKind(st.kind) || isWoodBenchKind(st.kind) || isPlanterStructureKind(st.kind)) && edgeDist <= 22) {
      offer({
        preview: { kind: 'chair', label: 'Girar', wx: st.x, wy: st.y, w: sw, h: sh },
        score: 28 + edgeDist + db,
        execute: () => interactWithStructure(sim, st),
      });
    }
  });

  // Tameable animal when holding matching taming food
  if (heldItemId) {
    for (const a of sim.animals) {
      if (!a.active || !canFoodTameAnimal(a.kind, heldItemId)) continue;
      const dist = Math.hypot(a.x - p.x, a.y - p.y);
      if (dist <= 46) {
        offer({
          preview: { kind: 'tame_animal', label: 'Domesticar', wx: a.x, wy: a.y },
          score: 8 + dist + dirBias(a.x, a.y, dist),
          execute: () => tryTameNearbyAnimal(sim),
        });
      }
    }
  }

  // Tier 1.5 (+18): Nearby world drops (don't hijack closer Guide/Door/Mine)
  let closestDrop: { drop: WorldDrop; dist: number } | null = null;
  for (const drop of sim.drops) {
    if (!drop.active) continue;
    const dist = Math.hypot(drop.x - p.x, drop.y - p.y);
    if (dist <= 44 && (!closestDrop || dist < closestDrop.dist)) {
      closestDrop = { drop, dist };
    }
  }
  if (closestDrop) {
    offer({
      preview: { kind: 'drop', label: 'Recoger', wx: closestDrop.drop.x, wy: closestDrop.drop.y },
      score: 18 + closestDrop.dist,
      execute: () => {
        let pickedAny = false;
        for (const drop of sim.drops) {
          if (!drop.active) continue;
          if (Math.hypot(drop.x - p.x, drop.y - p.y) <= 44) {
            const added = addItemToInventory(p.hotbar, p.backpack, drop.itemId, drop.count, wbSlots);
            if (added > 0) {
              pickedAny = true;
              discoverItem(sim, drop.itemId);
              spawnCallout(
                sim,
                drop.x,
                drop.y - 10,
                `+${added} ${ITEM_DEFINITIONS[drop.itemId].shortName}`,
                '#e4ffd6',
              );
              drop.count -= added;
              if (drop.count <= 0) drop.active = false;
            }
          }
        }
        return pickedAny ? 'picked' : 'none';
      },
    });
  }

  // Tier 2 (+22): Mature farm crops, herbs/mushrooms, beehives, sheep shearing, berry fox, unhitched wheelbarrow
  const ptx = Math.floor(p.x / TILE_SIZE);
  const pty = Math.floor(p.y / TILE_SIZE);
  for (let tx = ptx - 4; tx <= ptx + 4; tx++) {
    for (let ty = pty - 4; ty <= pty + 4; ty++) {
      const k = tileKey(tx, ty);
      const plot = sim.farmPlotsByTile.get(k);
      if (plot && plot.cropKind && plot.stage >= 3) {
        const cx = tx * TILE_SIZE + TILE_SIZE / 2;
        const cy = ty * TILE_SIZE + TILE_SIZE / 2;
        const dist = Math.hypot(cx - p.x, cy - p.y);
        if (dist <= 38) {
          offer({
            preview: { kind: 'crop', label: 'Cosechar', wx: cx, wy: cy, w: 1, h: 1 },
            score: 22 + dist + dirBias(cx, cy, dist),
            execute: () => (harvestCropPlot(sim, plot) ? 'harvested' : 'none'),
          });
        }
      }
      if (sim.activeZone === 'surface') {
        const tree = sim.treesByTile.get(k);
        if (
          tree &&
          !tree.chopped &&
          tree.hasBeehive &&
          sim.harvestedBeehiveDays.get(tree.id) !== sim.dayNumber
        ) {
          const dist = Math.hypot(tree.x - p.x, tree.y - p.y);
          if (dist <= 34) {
            offer({
              preview: { kind: 'beehive', label: 'Miel', wx: tree.x, wy: tree.y },
              score: 24 + dist + dirBias(tree.x, tree.y, dist),
              execute: () => {
                sim.harvestedBeehiveDays.set(tree.id, sim.dayNumber);
                discoverItem(sim, 'honey');
                const added = addItemToInventory(p.hotbar, p.backpack, 'honey', 1, wbSlots);
                if (added === 0) {
                  spawnWorldDrop(sim, tree.x + 4, tree.y + 4, 'honey', 1, 0.35);
                }
                spawnParticleBurst(sim, tree.x + 4, tree.y - 12, 8, '#ffd13b', 'spark');
                spawnCallout(sim, tree.x, tree.y - 18, '+1 Miel', '#ffe066');
                return 'harvested_honey';
              },
            });
          }
        }
      }
      const tufts = sim.tuftsByTile.get(k);
      if (tufts) {
        for (const tuft of tufts) {
          const herbItemId = getHerbItemForTuftKind(tuft.kind);
          if (!tuft.isCut && herbItemId !== null) {
            const dist = Math.hypot(tuft.x - p.x, tuft.y - p.y);
            if (dist <= 30) {
              offer({
                preview: { kind: 'herb', label: 'Recolectar', wx: tuft.x, wy: tuft.y },
                score: 24 + dist + dirBias(tuft.x, tuft.y, dist),
                execute: () => harvestHerbTuft(sim, tuft, herbItemId, wbSlots),
              });
            }
          }
        }
      }
    }
  }

  const hasBerries = countItemInInventory(p.hotbar, p.backpack, 'berry', wbSlots) >= 1;
  for (const a of sim.animals) {
    if (!a.active) continue;
    const dist = Math.hypot(a.x - p.x, a.y - p.y);
    if (a.kind === 'sheep' && !a.sheared && dist <= 38) {
      offer({
        preview: { kind: 'shear_sheep', label: 'Esquilar', wx: a.x, wy: a.y },
        score: 24 + dist + dirBias(a.x, a.y, dist),
        execute: () => shearWildSheep(sim, a, wbSlots),
      });
    } else if (a.kind === 'fox' && a.state !== 'guide' && hasBerries && dist <= 40) {
      offer({
        preview: { kind: 'feed_fox', label: 'Alimentar', wx: a.x, wy: a.y },
        score: 24 + dist + dirBias(a.x, a.y, dist),
        execute: () => feedWildFox(sim, a, wbSlots),
      });
    }
  }

  if (sim.activeZone === 'surface' && !sim.ridingBoatId) {
    let bestBoat: { boat: BoatEntity; dist: number } | null = null;
    for (const boat of sim.boats) {
      const d = Math.hypot(boat.x - p.x, boat.y - p.y);
      if (d <= 44 && (!bestBoat || d < bestBoat.dist)) {
        bestBoat = { boat, dist: d };
      }
    }
    if (bestBoat) {
      const { boat, dist } = bestBoat;
      offer({
        preview: { kind: 'boat', label: 'Subir al bote', wx: boat.x, wy: boat.y },
        score: 10 + dist + dirBias(boat.x, boat.y, dist),
        execute: () => {
          if (sim.attachedWheelbarrowId) {
            sim.attachedWheelbarrowId = null;
            spawnCallout(sim, p.x, p.y - 18, 'Carretilla en tierra', '#f5e7c4');
          }
          sim.ridingBoatId = boat.id;
          p.x = boat.x;
          p.y = boat.y;
          p.vx = 0;
          p.vy = 0;
          spawnParticleBurst(sim, boat.x, boat.y, 6, '#9ceaff', 'spark');
          return 'boarded_boat';
        },
      });
    }
  }

  if (!sim.attachedWheelbarrowId && !sim.ridingBoatId) {
    const nearWb = findNearestWheelbarrow(sim, 32);
    if (nearWb) {
      const dist = Math.hypot(nearWb.x - p.x, nearWb.y - p.y);
      offer({
        preview: { kind: 'wheelbarrow', label: 'Carretilla', wx: nearWb.x, wy: nearWb.y },
        score: 76 + dist + dirBias(nearWb.x, nearWb.y, dist),
        execute: () => {
          sim.attachedWheelbarrowId = nearWb.id;
          spawnParticleBurst(sim, nearWb.x, nearWb.y, 4, '#d9b573', 'dust');
          return 'attached_wheelbarrow';
        },
      });
    }
  }

  // Tier 3 (+72): Active/stay Pet fallback (always yields to Guide, Mine, Doors, Stations, Chests, Crops, Drops)
  for (const pet of sim.pets) {
    if (pet.mode === 'home' || pet.zone !== sim.activeZone) continue;
    const dist = Math.hypot(pet.x - p.x, pet.y - p.y);
    if (dist <= 40) {
      offer({
        preview: { kind: 'pet', label: pet.name, wx: pet.x, wy: pet.y },
        score: 72 + dist,
        execute: () => {
          sim.openPetId = pet.id;
          return 'open_pet';
        },
      });
    }
  }

  // Tier 4 (+105): Detach towed wheelbarrow when nothing else is in range
  if (sim.attachedWheelbarrowId) {
    offer({
      preview: { kind: 'wheelbarrow', label: 'Soltar carro', wx: p.x, wy: p.y },
      score: 105,
      execute: () => {
        sim.attachedWheelbarrowId = null;
        return 'detached_wheelbarrow';
      },
    });
  }

  return best;
}

export function performInteract(sim: GameSimulation): InteractResult {
  const resolved = resolveInteractTarget(sim);
  return resolved ? resolved.execute() : 'none';
}

function markTerrainTileDirty(sim: GameSimulation, tx: number, ty: number): void {
  sim.dirtyTerrainTiles.push({ tx, ty });
}

function markTerrainTileWithNeighborsDirty(sim: GameSimulation, tx: number, ty: number): void {
  sim.dirtyTerrainTiles.push(
    { tx, ty },
    { tx: tx + 1, ty },
    { tx: tx - 1, ty },
    { tx, ty: ty + 1 },
    { tx, ty: ty - 1 },
  );
}

export function triggerHitStop(sim: GameSimulation, durationSeconds: number): void {
  const clamped = Math.max(0.012, Math.min(0.038, durationSeconds * 0.6));
  sim.hitStopTimer = Math.max(sim.hitStopTimer, clamped);
}

export function triggerScreenShake(sim: GameSimulation, intensity: number, duration = 0.14): void {
  sim.screenShakeIntensity = Math.max(sim.screenShakeIntensity, intensity);
  sim.screenShakeDuration = Math.max(sim.screenShakeDuration, duration);
  sim.screenShakeTimer = Math.max(sim.screenShakeTimer, duration);
}

const RECIPES_BY_ID = new Map<string, CraftingRecipe>();
const RECIPES_BY_UNLOCK_ITEM = new Map<ItemId, CraftingRecipe[]>();
const STARTER_RECIPE_IDS: string[] = [];

for (const recipe of CRAFTING_RECIPES) {
  RECIPES_BY_ID.set(recipe.id, recipe);
  if (recipe.starterUnlocked) {
    STARTER_RECIPE_IDS.push(recipe.id);
    continue;
  }
  const keys =
    recipe.unlockItems && recipe.unlockItems.length > 0
      ? recipe.unlockItems
      : recipe.ingredients.map((ing) => ing.itemId);
  for (const key of keys) {
    let list = RECIPES_BY_UNLOCK_ITEM.get(key);
    if (!list) {
      list = [];
      RECIPES_BY_UNLOCK_ITEM.set(key, list);
    }
    if (!list.includes(recipe)) {
      list.push(recipe);
    }
  }
}

function ensureStarterRecipesUnlocked(sim: GameSimulation): void {
  if (sim._startersSynced && sim.unlockedRecipeIds.size >= STARTER_RECIPE_IDS.length) return;
  for (const id of STARTER_RECIPE_IDS) {
    sim.unlockedRecipeIds.add(id);
  }
  sim._startersSynced = true;
}

export function discoverItem(
  sim: GameSimulation,
  itemId: ItemId,
  events?: SimulationAudioEvents,
  silent = false,
): string[] {
  ensureStarterRecipesUnlocked(sim);
  if (!sim._discoveredViaFn) {
    sim._discoveredViaFn = new Set();
  }
  if (sim._discoveredViaFn.has(itemId)) {
    return [];
  }
  sim.discoveredItems.add(itemId);
  sim._discoveredViaFn.add(itemId);

  const newlyUnlocked: string[] = [];
  const candidates = RECIPES_BY_UNLOCK_ITEM.get(itemId);
  if (candidates) {
    for (const recipe of candidates) {
      if (sim.unlockedRecipeIds.has(recipe.id)) continue;
      if (isRecipeUnlocked(recipe, sim.discoveredItems)) {
        sim.unlockedRecipeIds.add(recipe.id);
        if (!recipe.starterUnlocked) {
          newlyUnlocked.push(recipe.id);
        }
      }
    }
  }

  if (!silent && newlyUnlocked.length > 0) {
    const firstRecipe = RECIPES_BY_ID.get(newlyUnlocked[0]);
    if (firstRecipe) {
      const baseName = ITEM_DEFINITIONS[firstRecipe.outputId].name;
      const title = newlyUnlocked.length > 1 ? `${baseName} (+${newlyUnlocked.length - 1})` : baseName;
      sim.recentRecipeUnlock = {
        recipeId: firstRecipe.id,
        title,
        timer: 3.4,
      };
      if (events) events.recipeUnlocked = true;
      else sim.pendingRecipeUnlockSound = true;
    }
  }
  return newlyUnlocked;
}

export function syncDiscoveredFromCarry(
  sim: GameSimulation,
  events?: SimulationAudioEvents,
  silent = false,
): void {
  ensureStarterRecipesUnlocked(sim);
  for (const s of sim.player.hotbar) {
    if (s && !sim._discoveredViaFn?.has(s.itemId)) discoverItem(sim, s.itemId, events, silent);
  }
  for (const s of sim.player.backpack) {
    if (s && !sim._discoveredViaFn?.has(s.itemId)) discoverItem(sim, s.itemId, events, silent);
  }
  for (const s of sim.player.accessories) {
    if (s && !sim._discoveredViaFn?.has(s.itemId)) discoverItem(sim, s.itemId, events, silent);
  }
  for (const s of sim.player.equipment) {
    if (s && !sim._discoveredViaFn?.has(s.itemId)) discoverItem(sim, s.itemId, events, silent);
  }
  for (const wb of sim.wheelbarrows) {
    for (const s of wb.slots) {
      if (s && !sim._discoveredViaFn?.has(s.itemId)) discoverItem(sim, s.itemId, events, silent);
    }
  }
  for (const pet of sim.pets) {
    for (const s of pet.bagSlots) {
      if (s && !sim._discoveredViaFn?.has(s.itemId)) discoverItem(sim, s.itemId, events, silent);
    }
  }
}

function hasActiveBuff(sim: GameSimulation, kind: ActiveBuff['kind']): boolean {
  return sim.player.activeBuffs.some((b) => b.kind === kind && b.remaining > 0);
}

function getBuffPower(sim: GameSimulation, kind: ActiveBuff['kind'], fallback = 1): number {
  let best = fallback;
  for (const b of sim.player.activeBuffs) {
    if (b.kind === kind && b.remaining > 0) {
      best = Math.max(best, b.power);
    }
  }
  return best;
}

export function getMightMultiplier(sim: GameSimulation): number {
  const mightMult = getBuffPower(sim, 'might', 1);
  const furyMult = getBuffPower(sim, 'fury', 1);
  const accBonuses = computeTotalGearBonuses(sim.player.equipment, sim.player.accessories);
  return Math.max(mightMult, furyMult) * accBonuses.mightMult;
}

export function getSpeedMultiplier(sim: GameSimulation): number {
  let foodMult = 1;
  for (const b of sim.player.activeBuffs) {
    if (b.kind === 'speed' && b.remaining > 0) {
      foodMult = Math.max(foodMult, b.power);
    }
  }
  const accBonuses = computeTotalGearBonuses(sim.player.equipment, sim.player.accessories);
  const petBonuses = computeActivePetBonuses(sim.pets, sim.activeZone);
  const slowMult = sim.player.slowTimer > 0 ? 0.72 : 1;
  return foodMult * accBonuses.moveSpeedMult * petBonuses.moveSpeedMult * slowMult;
}

export function getLightBuffBonus(sim: GameSimulation): number {
  let bonus = 0;
  for (const b of sim.player.activeBuffs) {
    if (b.kind === 'light' && b.remaining > 0) {
      bonus = Math.max(bonus, b.power);
    }
  }
  return bonus;
}

export function applyIncomingPlayerDamage(sim: GameSimulation, rawDamage: number): number {
  const accBonuses = computeTotalGearBonuses(sim.player.equipment, sim.player.accessories);
  let defenseBuff = 0;
  for (const b of sim.player.activeBuffs) {
    if (b.kind === 'defense' && b.remaining > 0) {
      defenseBuff = Math.max(defenseBuff, b.power);
    }
  }
  const totalReduction = Math.min(0.78, accBonuses.damageReduction + defenseBuff);
  const reduced = Math.max(1, Math.round(rawDamage * (1 - totalReduction)));
  sim.player.hp = Math.max(0, sim.player.hp - reduced);
  return reduced;
}

function hasStructureOrCarryItem(
  sim: GameSimulation,
  itemId: ItemId,
  structKind?: StructureKind,
  placedKindSet?: Set<StructureKind>,
): boolean {
  if (
    countItemInInventory(
      sim.player.hotbar,
      sim.player.backpack,
      itemId,
      getAttachedWheelbarrow(sim)?.slots ?? [],
    ) > 0
  ) {
    return true;
  }
  if (structKind) {
    if (placedKindSet) {
      return placedKindSet.has(structKind);
    }
    for (const st of sim.structuresByTile.values()) {
      if (st.kind === structKind) return true;
    }
    if (sim.surfaceSnapshot) {
      for (const st of sim.surfaceSnapshot.structuresByTile.values()) {
        if (st.kind === structKind) return true;
      }
    }
  }
  return false;
}

function hasStructureOrCarryPredicate(
  sim: GameSimulation,
  match: (kind: StructureKind) => boolean,
  placedKindSet?: Set<StructureKind>,
): boolean {
  const lists = [sim.player.hotbar, sim.player.backpack, getAttachedWheelbarrow(sim)?.slots ?? []];
  for (const list of lists) {
    for (const slot of list) {
      if (!slot || slot.count <= 0) continue;
      const pk = ITEM_DEFINITIONS[slot.itemId]?.placeKind;
      if (pk && match(pk)) return true;
    }
  }
  if (placedKindSet) {
    for (const kind of placedKindSet) {
      if (match(kind)) return true;
    }
    return false;
  }
  for (const st of sim.structuresByTile.values()) {
    if (match(st.kind)) return true;
  }
  if (sim.surfaceSnapshot) {
    for (const st of sim.surfaceSnapshot.structuresByTile.values()) {
      if (match(st.kind)) return true;
    }
  }
  return false;
}

export function computeCampObjectives(
  sim: GameSimulation,
  placedKindSet?: Set<StructureKind>,
): CampObjective[] {
  const objectives: CampObjective[] = [];
  const wbSlots = getAttachedWheelbarrow(sim)?.slots ?? [];

  // Track 1: Campamento & Construcción
  const hasWorkbench = hasStructureOrCarryPredicate(sim, isWorkbenchStructureKind, placedKindSet);
  const hasShelterItem =
    hasStructureOrCarryPredicate(sim, isBedStructureKind, placedKindSet) ||
    hasStructureOrCarryPredicate(sim, isContainerStructureKind, placedKindSet);
  if (sim.treesChopped < 2 && !hasWorkbench) {
    objectives.push({
      id: 'chop_trees',
      title: 'Tala árboles para conseguir madera',
      progress: Math.min(2, sim.treesChopped),
      target: 2,
    });
  } else if (!hasWorkbench) {
    objectives.push({
      id: 'craft_workbench',
      title: 'Fabrica una Mesa de Trabajo',
      progress: Math.min(
        6,
        countRecipeIngredientInInventory(sim.player.hotbar, sim.player.backpack, 'wood', wbSlots),
      ),
      target: 6,
    });
  } else if (!hasShelterItem) {
    objectives.push({
      id: 'craft_shelter',
      title: 'Crea un Cofre o Cama de Campamento',
      progress: 0,
      target: 1,
    });
  }

  // Track 2: Minería & Forja
  const hasStone = STONE_RAW_ITEM_IDS.some((id) => sim.discoveredItems.has(id));
  const hasCoal = sim.discoveredItems.has('coal');
  const hasFurnace = hasStructureOrCarryItem(sim, 'furnace', 'furnace', placedKindSet);
  const hasIngot =
    sim.discoveredItems.has('copper_ingot') ||
    sim.discoveredItems.has('iron_ingot') ||
    sim.discoveredItems.has('silver_ingot') ||
    sim.discoveredItems.has('gold_ingot') ||
    sim.discoveredItems.has('steel_ingot');
  if (!hasStone || !hasCoal) {
    objectives.push({
      id: 'mine_stone_coal',
      title: 'Pica rocas para obtener piedra y carbón',
      progress: (hasStone ? 1 : 0) + (hasCoal ? 1 : 0),
      target: 2,
    });
  } else if (!hasFurnace) {
    objectives.push({
      id: 'craft_furnace',
      title: 'Construye un Horno de Fundición',
      progress: 0,
      target: 1,
    });
  } else if (!hasIngot) {
    objectives.push({
      id: 'smelt_ingot',
      title: 'Funde lingotes de cobre o hierro en la mina',
      progress: 0,
      target: 1,
    });
  }

  // Track 3: Cocina & Defensa
  let hasCropPlot = false;
  for (const fp of sim.farmPlotsByTile.values()) {
    if (fp.cropKind) {
      hasCropPlot = true;
      break;
    }
  }
  const hasCookedMeal =
    sim.discoveredItems.has('cooked_meat') ||
    sim.discoveredItems.has('bread') ||
    sim.discoveredItems.has('fried_egg') ||
    sim.discoveredItems.has('cooked_fish') ||
    sim.discoveredItems.has('carrot_soup') ||
    sim.discoveredItems.has('mushroom_stew') ||
    sim.discoveredItems.has('honey_bread');

  if (!hasCropPlot && !hasCookedMeal) {
    objectives.push({
      id: 'plant_crop',
      title: 'Prepara tierra con azada y siembra',
      progress: 0,
      target: 1,
    });
  } else if (!hasCookedMeal) {
    objectives.push({
      id: 'cook_meal',
      title: 'Cocina un plato con bono en la Fogata',
      progress: 0,
      target: 1,
    });
  } else if (sim.monstersDefeated < 2) {
    objectives.push({
      id: 'defeat_monsters',
      title: 'Derrota criaturas nocturnas o de mina',
      progress: Math.min(2, sim.monstersDefeated),
      target: 2,
    });
  }

  return objectives.slice(0, 3);
}

const hydratedRoofSitesBySim = new WeakMap<GameSimulation, Set<string>>();

function materializeVisibleVillages(sim: GameSimulation, minTx: number, minTy: number, maxTx: number, maxTy: number): void {
  let hydratedSites = hydratedRoofSitesBySim.get(sim);
  if (!hydratedSites) {
    hydratedSites = new Set<string>();
    hydratedRoofSitesBySim.set(sim, hydratedSites);
  } else if (sim.villageRoofsById.size === 0 && hydratedSites.size > 0) {
    hydratedSites.clear();
  }

  const sites = getWorldSitesInBounds(minTx - 48, minTy - 48, maxTx + 48, maxTy + 48, sim.worldSeed, sim.worldGenConfig, false);
  for (const site of sites) {
    if (
      (site.kind !== 'village' &&
        site.kind !== 'temple' &&
        site.kind !== 'ruin' &&
        site.kind !== 'outpost' &&
        site.kind !== 'shrine') ||
      !site.active
    ) {
      continue;
    }
    if (
      site.centerTx + site.radiusTiles < minTx - 12 ||
      site.centerTx - site.radiusTiles > maxTx + 12 ||
      site.centerTy + site.radiusTiles < minTy - 12 ||
      site.centerTy - site.radiusTiles > maxTy + 12
    ) {
      continue;
    }
    const alreadyRealized = sim.realizedVillageIds.has(site.id);
    if (alreadyRealized && hydratedSites.has(site.id)) continue;

    const layout = generateSiteLayout(sim.worldSeed, site);
    for (const roof of layout.roofs) {
      sim.villageRoofsById.set(roof.id, roof);
    }
    hydratedSites.add(site.id);
    if (alreadyRealized) continue;
    sim.realizedVillageIds.add(site.id);

    for (const fl of layout.floors) {
      const k = tileKey(fl.tx, fl.ty);
      if (!sim.floorsByTile.has(k)) {
        sim.floorsByTile.set(k, { tx: fl.tx, ty: fl.ty, kind: fl.kind, hitFlash: 0 });
        markTerrainTileDirty(sim, fl.tx, fl.ty);
      }
    }
    for (const st of layout.structures) {
      const k = tileKey(st.tx, st.ty);
      if (!sim.structuresByTile.has(k)) {
        sim.structuresByTile.set(
          k,
          createStructureEntity(st.tx, st.ty, st.kind, {
            rotation: st.rotation,
            isOpen: st.isOpen,
            chestSlots: st.chestSlots ? st.chestSlots.map((s) => (s ? { ...s } : null)) : undefined,
          }),
        );
      }
    }
    for (const fp of layout.farms) {
      const k = tileKey(fp.tx, fp.ty);
      if (!sim.farmPlotsByTile.has(k)) {
        sim.farmPlotsByTile.set(k, {
          tx: fp.tx,
          ty: fp.ty,
          cropKind: fp.cropKind,
          stage: fp.stage,
          plantedDay: sim.dayNumber,
          lastGrownDay: sim.dayNumber,
        });
        markTerrainTileDirty(sim, fp.tx, fp.ty);
      }
    }
    if (layout.parkedWheelbarrow) {
      const wbId = `wb_v_${site.regionX}_${site.regionY}`;
      if (!sim.wheelbarrows.some((w) => w.id === wbId)) {
        sim.wheelbarrows.push({
          id: wbId,
          x: layout.parkedWheelbarrow.tx * TILE_SIZE + TILE_SIZE / 2,
          y: layout.parkedWheelbarrow.ty * TILE_SIZE + TILE_SIZE / 2,
          facingAngle: Math.PI,
          slots: createEmptyWheelbarrowSlots(),
          hitFlash: 0,
        });
      }
    }
    if (site.kind === 'village' || site.kind === 'outpost' || site.kind === 'shrine') {
      trySpawnAnimalNearPlayer(sim, 36, 125);
    }
  }
}

function materializeVisiblePrimordialStones(
  sim: GameSimulation,
  minTx: number,
  minTy: number,
  maxTx: number,
  maxTy: number,
): void {
  const sites = getPrimordialStoneSites(sim.worldSeed, sim.worldGenConfig);
  for (const site of sites) {
    if (
      site.tx + site.w < minTx - 16 ||
      site.tx > maxTx + 16 ||
      site.ty + site.h < minTy - 16 ||
      site.ty > maxTy + 16
    ) {
      continue;
    }
    const anchorKey = tileKey(site.tx, site.ty);
    if (sim.brokenPrimordialStones.has(site.index)) {
      const stray = sim.structuresByTile.get(anchorKey);
      if (stray?.kind === 'primordial_stone') {
        sim.structuresByTile.delete(anchorKey);
      }
      continue;
    }
    const existing = sim.structuresByTile.get(anchorKey);
    if (existing?.kind === 'primordial_stone') continue;

    for (let py = site.ty - 9; py <= site.ty + site.h + 2; py++) {
      for (let px = site.tx - 3; px <= site.tx + site.w + 2; px++) {
        tileMapDelete(sim.treesByTile, px, py);
        tileMapDelete(sim.stonesByTile, px, py);
        tileSetAdd(sim.generatedSurfaceTiles, px, py);
        const inPlaza =
          px >= site.tx - 1 && px <= site.tx + site.w && py >= site.ty - 1 && py <= site.ty + site.h;
        if (!inPlaza) continue;
        tileMapDelete(sim.tuftsByTile, px, py);
        const inBase =
          px >= site.tx && px < site.tx + site.w && py >= site.ty && py < site.ty + site.h;
        if (!tileMapHas(sim.floorsByTile, px, py)) {
          tileMapSet(sim.floorsByTile, px, py, {
            tx: px,
            ty: py,
            kind: inBase ? 'temple_floor' : 'mossy_floor',
            hitFlash: 0,
          });
          markTerrainTileDirty(sim, px, py);
        }
      }
    }

    const dmgDealt = sim.primordialStoneDamage.get(site.index) ?? 0;
    const initialHp = Math.max(1, PRIMORDIAL_STONE_MAX_HP - dmgDealt);
    sim.structuresByTile.set(
      anchorKey,
      createStructureEntity(site.tx, site.ty, 'primordial_stone', {
        stoneIndex: site.index,
        hp: initialHp,
      }),
    );
  }
}

function materializeVisibleMineGuardians(
  sim: GameSimulation,
  minTx: number,
  minTy: number,
  maxTx: number,
  maxTy: number,
): void {
  if (sim.activeZone !== 'surface') return;
  const sites = getWorldSitesInBounds(
    minTx - 12,
    minTy - 12,
    maxTx + 12,
    maxTy + 12,
    sim.worldSeed,
    sim.worldGenConfig,
    false,
  );
  for (const site of sites) {
    if (site.kind !== 'mine' || !site.active) continue;
    if (
      site.centerTx < minTx - 8 ||
      site.centerTx > maxTx + 8 ||
      site.centerTy < minTy - 8 ||
      site.centerTy > maxTy + 8
    ) {
      continue;
    }
    if (sim.realizedVillageIds.has(`killed_guard:${site.id}`)) continue;

    const mineX = site.centerTx * TILE_SIZE + TILE_SIZE / 2;
    const mineY = site.centerTy * TILE_SIZE + TILE_SIZE / 2;
    const distFromCamp = Math.hypot(mineX, mineY);
    // Uncommon colossus spawn beside mines (~14% near camp, ~28% in outer regions)
    const guardRoll = seededHash2D(site.centerTx * 31 + 7, site.centerTy * 17 + 13, sim.worldSeed + 991);
    const guardThreshold = distFromCamp < 320 ? 0.14 : 0.28;
    if (guardRoll >= guardThreshold) continue;

    const alreadyPresent = sim.monsters.some(
      (m) =>
        m.active &&
        m.kind === 'elder_golem' &&
        (m.homeSiteId === site.id || Math.hypot(m.x - mineX, m.y - mineY) <= 360),
    );
    if (alreadyPresent) continue;

    const sideOffsets: ReadonlyArray<[number, number]> = [
      [4, 0],
      [-4, 0],
      [5, 0],
      [-5, 0],
      [4, 1],
      [-4, 1],
    ];
    let spawnX: number | null = null;
    let spawnY: number | null = null;
    for (const [ox, oy] of sideOffsets) {
      const cx = (site.centerTx + ox) * TILE_SIZE + TILE_SIZE / 2;
      const cy = (site.centerTy + oy) * TILE_SIZE + TILE_SIZE / 2;
      if (!isSimPointBlocked(sim, cx, cy)) {
        spawnX = cx;
        spawnY = cy;
        break;
      }
    }
    if (spawnX === null || spawnY === null) continue;

    let slot = sim.monsters.find((m) => !m.active);
    if (!slot) {
      // Replace furthest non-boss monster if pool is saturated
      let furthest: MonsterEntity | null = null;
      let bestDist = -1;
      for (const m of sim.monsters) {
        if (m.kind === 'elder_golem') continue;
        const d = Math.hypot(m.x - sim.player.x, m.y - sim.player.y);
        if (d > bestDist) {
          bestDist = d;
          furthest = m;
        }
      }
      slot = furthest ?? undefined;
    }
    if (!slot) continue;

    const spec = MONSTER_SPECS.elder_golem;
    const { hpScale, damageScale } = computeMonsterDifficultyScale({
      dayNumber: sim.dayNumber,
      biome: site.biome,
      zone: 'surface',
      mineFloor: 0,
      distanceFromCampPx: distFromCamp,
    });

    slot.active = true;
    slot.id = sim.nextMonsterId++;
    slot.kind = 'elder_golem';
    slot.biomeVariant = 'mine';
    slot.x = spawnX;
    slot.y = spawnY;
    slot.vx = 0;
    slot.vy = 0;
    slot.facingAngle = spawnX >= mineX ? 0 : Math.PI;
    slot.maxHp = Math.round(spec.baseHp * hpScale);
    slot.hp = slot.maxHp;
    slot.damageScale = damageScale;
    slot.state = 'wander';
    slot.stateTimer = 1.6;
    slot.hitFlash = 0;
    slot.invulnTimer = 0;
    slot.shieldTimer = 0;
    slot.dyingTimer = 0;
    slot.stunTimer = 0;
    slot.poisonTimer = 0;
    slot.poisonTickTimer = 0;
    slot.burnTimer = 0;
    slot.burnTickTimer = 0;
    slot.slowTimer = 0;
    slot.dayDespawnTimer = 0;
    slot.alerted = true;
    slot.attackAngle = slot.facingAngle;
    slot.variant = 1;
    slot.wanderAngle = slot.facingAngle;
    slot.animPhase = 0;
    slot.walkCycle = 0;
    slot.hopZ = 0;
    slot.hopVz = 0;
    slot.homeSiteId = site.id;
  }
}

function materializeVisibleMicroPois(sim: GameSimulation, minTx: number, minTy: number, maxTx: number, maxTy: number): void {
  const pois = getMicroPoisInBounds(minTx - 12, minTy - 12, maxTx + 12, maxTy + 12, sim.worldSeed, sim.worldGenConfig);
  for (const poi of pois) {
    if (
      poi.centerTx + poi.radiusTiles < minTx - 8 ||
      poi.centerTx - poi.radiusTiles > maxTx + 8 ||
      poi.centerTy + poi.radiusTiles < minTy - 8 ||
      poi.centerTy - poi.radiusTiles > maxTy + 8
    ) {
      continue;
    }
    if (sim.realizedVillageIds.has(poi.id)) continue;
    sim.realizedVillageIds.add(poi.id);

    const layout = generateMicroPoiLayout(sim.worldSeed, poi);
    for (const fl of layout.floors) {
      const k = tileKey(fl.tx, fl.ty);
      if (!sim.floorsByTile.has(k)) {
        sim.floorsByTile.set(k, { tx: fl.tx, ty: fl.ty, kind: fl.kind, hitFlash: 0 });
        markTerrainTileDirty(sim, fl.tx, fl.ty);
      }
    }
    for (const st of layout.structures) {
      const k = tileKey(st.tx, st.ty);
      if (!sim.structuresByTile.has(k)) {
        sim.structuresByTile.set(
          k,
          createStructureEntity(st.tx, st.ty, st.kind, {
            rotation: st.rotation,
            isOpen: st.isOpen,
            chestSlots: st.chestSlots ? st.chestSlots.map((s) => (s ? { ...s } : null)) : undefined,
          }),
        );
      }
    }
    for (const tuft of layout.tufts) {
      const k = tileKey(tuft.tx, tuft.ty);
      const existing = sim.tuftsByTile.get(k);
      if (!existing || existing.length === 0) {
        sim.tuftsByTile.set(k, [tuft]);
      }
    }
    for (const stone of layout.stones) {
      const k = tileKey(stone.tx, stone.ty);
      if (!sim.stonesByTile.get(k)) {
        sim.stonesByTile.set(k, stone);
      }
    }
    for (const tree of layout.trees) {
      const k = tileKey(tree.tx, tree.ty);
      if (!sim.treesByTile.get(k)) {
        sim.treesByTile.set(k, tree);
      }
    }
  }
}

export function ensureVisibleTiles(sim: GameSimulation, force = false): void {
  const ctx = Math.floor(sim.player.x / TILE_SIZE);
  const cty = Math.floor(sim.player.y / TILE_SIZE);
  if (!force && sim.lastStreamZone === sim.activeZone && sim.lastStreamTx === ctx && sim.lastStreamTy === cty) {
    return;
  }

  const rx = sim.activeZone === 'mine' ? 42 : 36;
  const ry = sim.activeZone === 'mine' ? 26 : 22;
  const prevCtx = sim.lastStreamTx;
  const prevCty = sim.lastStreamTy;
  const prevZone = sim.lastStreamZone;

  if (sim.activeZone === 'mine') {
    const layout = sim.activeMineLayout;
    if (!layout) return;

    const populateMineTile = (tx: number, ty: number) => {
      if (!tileSetHas(sim.carvedSoftRocks, tx, ty) && !tileMapHas(sim.softRocksByTile, tx, ty)) {
        const rock = generateMineRockForTile(tx, ty, layout.seed, sim.carvedSoftRocks);
        if (rock) {
          tileMapSet(sim.softRocksByTile, tx, ty, rock);
          return;
        }
      }
      if (!tileMapHas(sim.stonesByTile, tx, ty)) {
        const stone = generateMineStoneForTile(tx, ty, layout.seed, sim.depletedMineStoneKeys);
        if (stone) {
          tileMapSet(sim.stonesByTile, tx, ty, stone);
          return;
        }
      }
      if (!tileMapHas(sim.tuftsByTile, tx, ty)) {
        const mush = generateMineMushroomForTile(tx, ty, layout.seed);
        if (mush) {
          tileMapSet(sim.tuftsByTile, tx, ty, [mush]);
          return;
        }
      }
      if (
        !tileSetHas(sim.depletedMineStoneKeys, tx, ty) &&
        !tileMapGet(sim.stonesByTile, tx, ty) &&
        !tileMapHas(sim.tuftsByTile, tx, ty) &&
        !tileMapHas(sim.structuresByTile, tx, ty)
      ) {
        const curiosity = generateMineCuriosityForTile(tx, ty, layout.seed);
        if (curiosity) {
          applyMineCuriositySpawn(sim.structuresByTile, curiosity);
        }
      }
    };

    const dx = ctx - prevCtx;
    const dy = cty - prevCty;
    const isIncremental =
      !force &&
      prevZone === 'mine' &&
      prevCtx !== 999999 &&
      Math.abs(dx) <= 6 &&
      Math.abs(dy) <= 6;

    sim.lastStreamZone = sim.activeZone;
    sim.lastStreamTx = ctx;
    sim.lastStreamTy = cty;

    if (isIncremental) {
      if (dx > 0) {
        for (let tx = prevCtx + rx + 1; tx <= ctx + rx; tx++) {
          for (let ty = cty - ry; ty <= cty + ry; ty++) populateMineTile(tx, ty);
        }
      } else if (dx < 0) {
        for (let tx = ctx - rx; tx <= prevCtx - rx - 1; tx++) {
          for (let ty = cty - ry; ty <= cty + ry; ty++) populateMineTile(tx, ty);
        }
      }
      if (dy > 0) {
        for (let ty = prevCty + ry + 1; ty <= cty + ry; ty++) {
          for (let tx = ctx - rx; tx <= ctx + rx; tx++) populateMineTile(tx, ty);
        }
      } else if (dy < 0) {
        for (let ty = cty - ry; ty <= prevCty - ry - 1; ty++) {
          for (let tx = ctx - rx; tx <= ctx + rx; tx++) populateMineTile(tx, ty);
        }
      }
    } else {
      for (let tx = ctx - rx; tx <= ctx + rx; tx++) {
        for (let ty = cty - ry; ty <= cty + ry; ty++) populateMineTile(tx, ty);
      }
    }

    if (sim.softRocksByTile.size > 11000) {
      let deleted = 0;
      for (const sr of sim.softRocksByTile.values()) {
        if (sr.hp === sr.maxHp && (Math.abs(sr.tx - ctx) > 68 || Math.abs(sr.ty - cty) > 48)) {
          tileMapDelete(sim.softRocksByTile, sr.tx, sr.ty);
          deleted++;
          if (deleted >= 2500) break;
        }
      }
    }
    return;
  }

  const populateTile = (tx: number, ty: number) => {
    if (tileSetHas(sim.generatedSurfaceTiles, tx, ty)) return;
    tileSetAdd(sim.generatedSurfaceTiles, tx, ty);

    if (!tileMapHas(sim.groundByTile, tx, ty) && !tileMapHas(sim.floorsByTile, tx, ty)) {
      if (!tileMapHas(sim.tuftsByTile, tx, ty)) {
        const tufts = generateTuftsForTile(tx, ty, sim.worldSeed, sim.worldGenConfig);
        if (tufts.length > 0) tileMapSet(sim.tuftsByTile, tx, ty, tufts);
      }
      if (!tileMapHas(sim.treesByTile, tx, ty)) {
        const tree = generateTreeForTile(tx, ty, sim.worldSeed, sim.worldGenConfig);
        if (tree) tileMapSet(sim.treesByTile, tx, ty, tree);
      }
      if (!tileMapHas(sim.stonesByTile, tx, ty)) {
        const stone = generateStoneForTile(tx, ty, sim.worldSeed, sim.worldGenConfig);
        if (stone) tileMapSet(sim.stonesByTile, tx, ty, stone);
      }
    }
  };

  const dx = ctx - prevCtx;
  const dy = cty - prevCty;
  const isIncremental =
    !force &&
    prevZone === 'surface' &&
    prevCtx !== 999999 &&
    Math.abs(dx) <= 6 &&
    Math.abs(dy) <= 6;

  sim.lastStreamZone = sim.activeZone;
  sim.lastStreamTx = ctx;
  sim.lastStreamTy = cty;

  if (
    force ||
    prevZone !== 'surface' ||
    prevCtx === 999999 ||
    Math.floor(ctx / 16) !== Math.floor(prevCtx / 16) ||
    Math.floor(cty / 16) !== Math.floor(prevCty / 16)
  ) {
    materializeVisibleVillages(sim, ctx - rx, cty - ry, ctx + rx, cty + ry);
    materializeVisiblePrimordialStones(sim, ctx - rx, cty - ry, ctx + rx, cty + ry);
    materializeVisibleMicroPois(sim, ctx - rx, cty - ry, ctx + rx, cty + ry);
    materializeVisibleMineGuardians(sim, ctx - rx, cty - ry, ctx + rx, cty + ry);
  }

  if (isIncremental) {
    if (dx > 0) {
      for (let tx = prevCtx + rx + 1; tx <= ctx + rx; tx++) {
        for (let ty = cty - ry; ty <= cty + ry; ty++) {
          populateTile(tx, ty);
        }
      }
    } else if (dx < 0) {
      for (let tx = ctx - rx; tx <= prevCtx - rx - 1; tx++) {
        for (let ty = cty - ry; ty <= cty + ry; ty++) {
          populateTile(tx, ty);
        }
      }
    }
    if (dy > 0) {
      for (let ty = prevCty + ry + 1; ty <= cty + ry; ty++) {
        for (let tx = ctx - rx; tx <= ctx + rx; tx++) {
          populateTile(tx, ty);
        }
      }
    } else if (dy < 0) {
      for (let ty = cty - ry; ty <= prevCty - ry - 1; ty++) {
        for (let tx = ctx - rx; tx <= ctx + rx; tx++) {
          populateTile(tx, ty);
        }
      }
    }
  } else {
    for (let tx = ctx - rx; tx <= ctx + rx; tx++) {
      for (let ty = cty - ry; ty <= cty + ry; ty++) {
        populateTile(tx, ty);
      }
    }
  }

  const pruneThreshold = force ? 9000 : 8500;
  if (sim.generatedSurfaceTiles.size > pruneThreshold) {
    const maxDeletes = force ? 2500 : (sim.generatedSurfaceTiles.size > 9200 ? 300 : 160);
    const maxScans = force ? sim.generatedSurfaceTiles.size : 360;
    let deleted = 0;
    let scanned = 0;
    if (sim.generatedSurfaceTiles instanceof TileCoordSet) {
      for (const packed of sim.generatedSurfaceTiles.packedValues()) {
        if (++scanned > maxScans) break;
        const tx = unpackTileKeyTx(packed);
        const ty = unpackTileKeyTy(packed);
        if (Math.abs(tx - ctx) <= 58 && Math.abs(ty - cty) <= 40) continue;

        const tree = tileMapGet(sim.treesByTile, tx, ty);
        const stone = tileMapGet(sim.stonesByTile, tx, ty);
        const tufts = tileMapGet(sim.tuftsByTile, tx, ty);
        const hasModifiedState =
          tileMapHas(sim.groundByTile, tx, ty) ||
          Boolean(tree?.chopped) ||
          Boolean(stone?.depleted) ||
          Boolean(tufts?.some((t) => t.isCut));
        if (hasModifiedState) {
          // Rotate modified far tiles to the tail so future prunes don't re-scan them first
          sim.generatedSurfaceTiles.deletePacked(packed);
          sim.generatedSurfaceTiles.addAt(tx, ty);
          continue;
        }

        sim.generatedSurfaceTiles.deletePacked(packed);
        tileMapDelete(sim.tuftsByTile, tx, ty);
        tileMapDelete(sim.treesByTile, tx, ty);
        tileMapDelete(sim.stonesByTile, tx, ty);
        deleted++;
        if (deleted >= maxDeletes) break;
      }
    } else {
      for (const key of sim.generatedSurfaceTiles) {
        if (++scanned > maxScans) break;
        const commaIdx = key.indexOf(',');
        if (commaIdx <= 0) continue;
        const tx = Number(key.slice(0, commaIdx));
        const ty = Number(key.slice(commaIdx + 1));
        if (Math.abs(tx - ctx) <= 58 && Math.abs(ty - cty) <= 40) continue;

        const tree = sim.treesByTile.get(key);
        const stone = sim.stonesByTile.get(key);
        const tufts = sim.tuftsByTile.get(key);
        const hasModifiedState =
          sim.groundByTile.has(key) ||
          Boolean(tree?.chopped) ||
          Boolean(stone?.depleted) ||
          Boolean(tufts?.some((t) => t.isCut));
        if (hasModifiedState) continue;

        sim.generatedSurfaceTiles.delete(key);
        sim.tuftsByTile.delete(key);
        sim.treesByTile.delete(key);
        sim.stonesByTile.delete(key);
        deleted++;
        if (deleted >= maxDeletes) break;
      }
    }
  }
}

export function spawnParticleBurst(
  sim: GameSimulation,
  x: number,
  y: number,
  count: number,
  color: string,
  kind: ClippingsParticle['kind'],
): void {
  for (let i = 0; i < count; i++) {
    const pt = sim.particles[sim.particleCursor];
    sim.particleCursor = (sim.particleCursor + 1) % PARTICLE_POOL_SIZE;
    const angle = Math.random() * Math.PI * 2;
    const speed = kind === 'ember' ? 6 + Math.random() * 10 : 14 + Math.random() * 24;
    pt.active = true;
    pt.x = x + (Math.random() - 0.5) * 6;
    pt.y = y + (Math.random() - 0.5) * 6;
    pt.z = kind === 'ember' ? 4 : 3 + Math.random() * 5;
    pt.vx = Math.cos(angle) * speed;
    pt.vy = Math.sin(angle) * speed;
    pt.vz = kind === 'ember' ? 24 + Math.random() * 18 : 34 + Math.random() * 26;
    pt.life = kind === 'blade' ? 1.1 : 0.75 + Math.random() * 0.35;
    pt.maxLife = pt.life;
    pt.color = color;
    pt.size = kind === 'blade' || kind === 'spark' ? 2 : 1 + (i % 2);
    pt.kind = kind;
    pt.grounded = false;
  }
}

export function spawnWorldDrop(
  sim: GameSimulation,
  x: number,
  y: number,
  itemId: ItemId,
  count = 1,
  pickupDelay = 0.22,
  throwAngle?: number,
): void {
  const drop = sim.drops[sim.dropCursor];
  sim.dropCursor = (sim.dropCursor + 1) % DROP_POOL_SIZE;
  drop.active = true;
  drop.x = x;
  drop.y = y;
  drop.z = 5;
  const a = throwAngle !== undefined ? throwAngle + (Math.random() - 0.5) * 0.45 : Math.random() * Math.PI * 2;
  const spd = throwAngle !== undefined ? 24 : 16 + Math.random() * 18;
  drop.vx = Math.cos(a) * spd;
  drop.vy = Math.sin(a) * spd;
  drop.vz = 46 + Math.random() * 22;
  drop.itemId = itemId;
  drop.count = count;
  drop.age = 0;
  drop.pickupDelay = pickupDelay;
  drop.bobPhase = Math.random() * Math.PI * 2;
}

export function spawnCallout(
  sim: GameSimulation,
  x: number,
  y: number,
  text: string,
  color: string,
): void {
  let spawnY = y;
  for (let pass = 0; pass < 4; pass++) {
    const collides = sim.callouts.some(
      (existing) =>
        existing.active &&
        Math.abs(existing.x - x) < 42 &&
        Math.abs(existing.y - spawnY) < 11,
    );
    if (!collides) break;
    spawnY -= 11;
  }
  const c = sim.callouts[sim.calloutCursor];
  sim.calloutCursor = (sim.calloutCursor + 1) % CALLOUT_POOL_SIZE;
  c.active = true;
  c.x = x;
  c.y = spawnY;
  c.vy = -16;
  c.text = text;
  c.color = color;
  c.life = 0.95;
  c.maxLife = 0.95;
}

function angleDiff(a: number, b: number): number {
  let d = a - b;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}

function getActivePlayerSwingRatios(
  sim: GameSimulation,
  itemId: ItemId | null,
): Record<Exclude<SwingPhase, 'idle'>, number> {
  const accBonuses = computeTotalGearBonuses(sim.player.equipment, sim.player.accessories);
  const weaponDef = itemId ? ITEM_DEFINITIONS[itemId] : null;
  const duration = getWeaponSwingDuration(
    SWING_TOTAL_SECONDS,
    accBonuses.swingSpeedMult,
    weaponDef,
    hasActiveBuff(sim, 'fury'),
  );
  return getSwingPhaseRatios(duration);
}

function startToolSwing(
  sim: GameSimulation,
  itemId: ItemId | null,
  targetTile?: { tx: number; ty: number } | null,
): void {
  const ratios = getActivePlayerSwingRatios(sim, itemId);
  sim.player.swingPhase = 'windup';
  sim.player.swingTimer = 0;
  sim.player.swingPhaseDuration = ratios.windup;
  sim.player.swingQueued = false;
  sim.player.swingHitIds.clear();
  sim.player.swingSerial += 1;
  sim.player.swingItemId = itemId;
  let resolvedTarget = targetTile ?? null;
  const activeToolKind = itemId ? ITEM_DEFINITIONS[itemId]?.toolKind : undefined;
  if (!resolvedTarget && (activeToolKind === 'pick' || activeToolKind === 'shovel')) {
    const preview = getActionTargetPreview(sim, null);
    if (
      preview &&
      (preview.mode === 'pick_rock' ||
        preview.mode === 'pick_structure' ||
        (preview.mode === 'shovel_dig' && preview.valid))
    ) {
      resolvedTarget = { tx: preview.tx, ty: preview.ty };
    }
  }
  sim.player.swingTargetTile = resolvedTarget;
  sim.player.squashX = 1.09;
  sim.player.squashY = 0.91;
}

function defeatMonster(
  sim: GameSimulation,
  m: MonsterEntity,
  ka: number,
  kb: number,
  events: SimulationAudioEvents,
): void {
  const spec = MONSTER_SPECS[m.kind];
  m.hp = 0;
  m.dyingTimer = 0.24;
  m.vx = Math.cos(ka) * Math.max(60, kb * 1.15);
  m.vy = Math.sin(ka) * Math.max(60, kb * 1.15);
  sim.monstersDefeated += 1;
  events.monsterKilled = true;
  triggerHitStop(sim, 0.044);
  const isColossus =
    m.kind === 'flash_sentinel' ||
    m.kind === 'elder_golem' ||
    m.kind === 'hay_behemoth' ||
    m.kind === 'meadow_wyrm' ||
    m.kind === 'moss_colossus' ||
    m.kind === 'ancient_hydra' ||
    m.kind === 'willow_colossus' ||
    m.kind === 'sylvan_leviathan';
  triggerScreenShake(sim, isColossus ? 4.0 : 2.8, 0.17);
  spawnParticleBurst(sim, m.x, m.y, isColossus ? 20 : 14, spec.deathColor, 'petal');
  if (m.kind === 'flash_sentinel') {
    sim.firstBossDefeated = true;
    m.bossFlashRadius = 0;
    events.bossDefeated = true;
    spawnCallout(sim, m.x, m.y - 28, '¡Centinela del Destello derrotado!', '#ffe878');
  }
  if (
    m.kind === 'spore_cap' ||
    m.kind === 'hollow_pumpkin' ||
    m.kind === 'bloom_treant' ||
    m.kind === 'fungal_warden' ||
    m.kind === 'mycelium_brute'
  ) {
    spawnParticleBurst(
      sim,
      m.x,
      m.y,
      12,
      m.kind === 'hollow_pumpkin'
        ? '#ff8f36'
        : m.kind === 'bloom_treant'
          ? '#ff99cf'
          : m.kind === 'fungal_warden'
            ? '#66f0ff'
            : m.kind === 'mycelium_brute'
              ? '#e88cff'
              : '#df75ff',
      'dust',
    );
  }
  if (m.kind === 'elder_golem') {
    const guardSiteId =
      m.homeSiteId ?? findNearestMineSite(m.x, m.y, 360, sim.worldSeed, sim.worldGenConfig)?.id;
    if (guardSiteId) {
      sim.realizedVillageIds.add(`killed_guard:${guardSiteId}`);
    }
  }
  for (let di = 0; di < spec.drops.length; di++) {
    const dropRule = spec.drops[di];
    const guaranteeMineCrystal =
      m.kind === 'golem' && dropRule.itemId === 'crystal' && sim.mineFloor >= 3;
    if (guaranteeMineCrystal || Math.random() < dropRule.chance) {
      const ox = di === 0 ? 0 : di % 2 === 1 ? -4 : 4;
      const oy = di >= 2 ? 4 : 0;
      spawnWorldDrop(sim, m.x + ox, m.y + oy, dropRule.itemId, dropRule.count);
    }
  }
}

function applyMonsterDamage(
  sim: GameSimulation,
  m: MonsterEntity,
  rawHitDmg: number,
  ka: number,
  baseKb: number,
  events: SimulationAudioEvents,
  opts?: {
    stunDuration?: number;
    poisonDuration?: number;
    burnDuration?: number;
    slowDuration?: number;
    fromPet?: boolean;
  },
): void {
  const spec = MONSTER_SPECS[m.kind];
  if (m.kind === 'scarecrow' && !m.alerted) {
    m.alerted = true;
  }
  const shielded = m.kind === 'thorn_beetle' && m.shieldTimer > 0;
  const dmg = shielded ? Math.max(1, Math.round(rawHitDmg * 0.45)) : Math.max(1, Math.round(rawHitDmg));
  m.hp -= dmg;
  m.hitFlash = 0.16;
  m.invulnTimer = 0.14;
  if (m.kind === 'thorn_beetle' && !shielded && m.hp > 0) {
    m.shieldTimer = 1.45;
  }

  const kb = baseKb * (1 - spec.knockbackResist);
  m.vx = Math.cos(ka) * kb;
  m.vy = Math.sin(ka) * kb;
  if (m.state === 'windup' && spec.knockbackResist < 0.5) {
    m.state = 'recover';
    m.stateTimer = 0.28;
  }

  let stunnedNow = false;
  if (opts?.stunDuration && opts.stunDuration > 0 && m.hp > 0) {
    const dur = opts.stunDuration * (1 - spec.knockbackResist * 0.45);
    m.stunTimer = Math.max(m.stunTimer ?? 0, dur);
    if (m.state === 'windup') {
      m.state = 'recover';
      m.stateTimer = 0.35;
    }
    stunnedNow = true;
  }
  if (opts?.poisonDuration && opts.poisonDuration > 0 && m.hp > 0) {
    m.poisonTimer = Math.max(m.poisonTimer ?? 0, opts.poisonDuration);
  } else if (hasActiveBuff(sim, 'venom') && m.hp > 0) {
    m.poisonTimer = Math.max(m.poisonTimer ?? 0, 4.2);
  }
  if (opts?.burnDuration && opts.burnDuration > 0 && m.hp > 0) {
    m.burnTimer = Math.max(m.burnTimer ?? 0, opts.burnDuration);
  }
  if (opts?.slowDuration && opts.slowDuration > 0 && m.hp > 0) {
    m.slowTimer = Math.max(m.slowTimer ?? 0, opts.slowDuration);
  }

  sim.hitComboCount = sim.hitComboTimer > 0 ? Math.min(8, sim.hitComboCount + 1) : 1;
  sim.hitComboTimer = 1.6;
  events.hitComboCount = sim.hitComboCount;

  spawnParticleBurst(
    sim,
    m.x,
    m.y,
    shielded ? 9 : stunnedNow ? 10 : 7,
    shielded ? '#ffd480' : stunnedNow ? '#ffe56b' : spec.sparkColor,
    'spark',
  );
  spawnCallout(
    sim,
    m.x,
    m.y - 12,
    shielded ? `-${dmg} Blindado` : stunnedNow ? `-${dmg} ¡Aturdido!` : `-${dmg}`,
    shielded ? '#c7d4e6' : stunnedNow ? '#ffd95e' : '#ffe675',
  );

  if (m.hp <= 0) {
    defeatMonster(sim, m, ka, kb, events);
  } else {
    events.monsterHit = true;
    if (!opts?.fromPet) {
      triggerHitStop(sim, stunnedNow ? 0.044 : 0.036);
      triggerScreenShake(sim, stunnedNow ? 2.6 : 1.8, stunnedNow ? 0.16 : 0.12);
    }
  }
}

function performSwingSweep(
  sim: GameSimulation,
  sweepProgress: number,
  events: SimulationAudioEvents,
): void {
  const p = sim.player;
  const def = p.swingItemId ? ITEM_DEFINITIONS[p.swingItemId] : null;
  const toolKind = def?.toolKind ?? 'sword';
  if (toolKind === 'bow' || toolKind === 'staff') {
    return;
  }
  const toolTier = def?.tier ?? 1;
  const mightMult = getMightMultiplier(sim);
  const baseDmg = (def?.damage ?? 7) * mightMult;
  const maxReach = def?.reach ?? 24;
  const coneRad = def?.coneRad ?? 1.5;
  const knockbackMult = def?.knockbackMult ?? 1;
  const currentRadius = 10 + sweepProgress * (maxReach - 10);

  // 1. Hit monsters in 2D arc
  for (const m of sim.monsters) {
    if (!m.active || m.dyingTimer > 0 || m.invulnTimer > 0) continue;
    const hitKey = `mon:${m.id}`;
    if (p.swingHitIds.has(hitKey)) continue;
    const dx = m.x - p.x;
    const dy = m.y - p.y;
    const dist = Math.hypot(dx, dy);
    const hitAllowance =
      m.kind === 'flash_sentinel'
        ? 18
        : m.kind === 'elder_golem'
          ? 12
          : m.kind === 'hay_behemoth' ||
              m.kind === 'meadow_wyrm' ||
              m.kind === 'moss_colossus' ||
              m.kind === 'ancient_hydra' ||
              m.kind === 'willow_colossus' ||
              m.kind === 'sylvan_leviathan'
            ? 11
            : m.kind === 'bloom_treant' ||
                m.kind === 'meadow_centipede' ||
                m.kind === 'fungal_warden' ||
                m.kind === 'ruin_crawler' ||
                m.kind === 'mycelium_brute' ||
                m.kind === 'silk_serpent'
              ? 9
              : 6;
    if (dist > currentRadius + hitAllowance) continue;
    if (dist > 16 && Math.abs(angleDiff(Math.atan2(dy, dx), p.facingAngle)) > coneRad) continue;

    p.swingHitIds.add(hitKey);
    const rawHitDmg = Math.round(toolKind === 'sword' ? baseDmg : baseDmg * 0.75);
    const baseKb = (toolKind === 'sword' ? 132 : 88) * knockbackMult;
    const ka = Math.atan2(dy, dx);
    applyMonsterDamage(sim, m, rawHitDmg, ka, baseKb, events, {
      stunDuration: def?.stunDuration,
    });
  }

  // 1b. Hit or shear animals in 2D arc
  for (const animal of sim.animals) {
    if (!animal.active || animal.invulnTimer > 0) continue;
    const hitKey = `ani:${animal.id}`;
    if (p.swingHitIds.has(hitKey)) continue;
    const dx = animal.x - p.x;
    const dy = animal.y - p.y;
    const dist = Math.hypot(dx, dy);
    if (dist > currentRadius + 6) continue;
    if (dist > 14 && Math.abs(angleDiff(Math.atan2(dy, dx), p.facingAngle)) > 1.5) continue;

    p.swingHitIds.add(hitKey);

    if (animal.kind === 'sheep' && !animal.sheared && toolKind === 'scythe') {
      const res = shearSheep(animal, sim.dayNumber);
      if (res.shearedNow) {
        events.sheepSheared = true;
        spawnParticleBurst(sim, animal.x, animal.y - 4, 8, '#fffef5', 'petal');
        spawnWorldDrop(sim, animal.x, animal.y, 'wool', res.woolCount, 0.3);
        spawnCallout(sim, animal.x, animal.y - 12, `+${res.woolCount} Lana`, '#fffef5');
      }
      continue;
    }

    const dmg = Math.round(toolKind === 'sword' ? baseDmg : baseDmg * 0.8);
    const kb = toolKind === 'sword' ? 98 : 72;
    const outcome = applyAnimalHit(animal, dmg, p.x, p.y, kb);
    spawnParticleBurst(sim, animal.x, animal.y - 3, 6, '#ffe0b2', 'spark');
    spawnCallout(sim, animal.x, animal.y - 12, `-${dmg}`, '#ffe675');

    if (outcome.killed) {
      events.animalKilled = true;
      triggerHitStop(sim, 0.036);
      triggerScreenShake(sim, 1.8, 0.12);
      spawnParticleBurst(sim, animal.x, animal.y, 11, '#ffd49e', 'petal');
      const drops = rollAnimalDrops(animal);
      for (let i = 0; i < drops.length; i++) {
        spawnWorldDrop(sim, animal.x + (i - 0.5) * 5, animal.y, drops[i].itemId, drops[i].count);
      }
    } else {
      events.animalHit = true;
      triggerHitStop(sim, 0.03);
    }
  }

  // 1c. Spar with placed training_dummy structures (non-pick/non-hammer/non-shovel swings pop damage & combo without breaking it)
  if (toolKind !== 'pick' && toolKind !== 'hammer' && toolKind !== 'shovel') {
    forEachStructureNear(sim, p.x, p.y, currentRadius + 16, (st) => {
      if (st.kind !== 'training_dummy') return;
      const hitKey = `dummy:${st.id}`;
      if (p.swingHitIds.has(hitKey)) return;
      const dx = st.x - p.x;
      const dy = st.y - p.y;
      const dist = Math.hypot(dx, dy);
      if (dist > currentRadius + 6) return;
      if (dist > 14 && Math.abs(angleDiff(Math.atan2(dy, dx), p.facingAngle)) > 1.5) return;

      p.swingHitIds.add(hitKey);
      const dmg = Math.max(1, Math.round(toolKind === 'sword' ? baseDmg : baseDmg * 0.75));
      st.hitFlash = 0.16;
      sim.hitComboCount = sim.hitComboTimer > 0 ? Math.min(8, sim.hitComboCount + 1) : 1;
      sim.hitComboTimer = 1.6;
      events.hitComboCount = sim.hitComboCount;
      events.monsterHit = true;
      triggerHitStop(sim, 0.025);
      spawnParticleBurst(sim, st.x, st.y - 5, 6, '#ffe570', 'spark');
      spawnCallout(sim, st.x, st.y - 14, `-${dmg}`, '#ffe675');
    });
  }

  // Hammer: precision single-tile floor dismantling (never damages walls, furniture, crops, or fauna)
  if (toolKind === 'hammer') {
    if (!p.swingHitIds.has('hammer_done')) {
      const fl = resolveHammerFloorTarget(sim, p.swingTargetTile, maxReach);
      if (fl) {
        p.swingHitIds.add('hammer_done');
        const fk = tileKey(fl.tx, fl.ty);
        const fx = fl.tx * TILE_SIZE + TILE_SIZE / 2;
        const fy = fl.ty * TILE_SIZE + TILE_SIZE / 2;
        sim.floorsByTile.delete(fk);
        markTerrainTileDirty(sim, fl.tx, fl.ty);
        spawnWorldDrop(sim, fx, fy, floorKindToItemId(fl.kind), 1);
        spawnParticleBurst(sim, fx, fy, 6, '#d9b573', 'dust');
        events.stoneHit = true;
        triggerHitStop(sim, 0.028);
        triggerScreenShake(sim, 0.9, 0.07);
      }
    }
    return;
  }

  // Shovel: precision single-tile digging into loose dirt (never breaks structures, floors, trees, or planted crops)
  if (toolKind === 'shovel') {
    if (!p.swingHitIds.has('shovel_done')) {
      p.swingHitIds.add('shovel_done');
      const digTarget = resolveShovelTarget(sim, p.swingTargetTile, maxReach);
      if (digTarget && digTileWithShovel(sim, digTarget.tx, digTarget.ty)) {
        events.grassCutCount += 1;
        triggerHitStop(sim, 0.024);
        triggerScreenShake(sim, 0.85, 0.07);
      }
    }
    return;
  }

  // 2. Hit Tiles: Grass/Berries/Mushrooms, Crops (with scythe), Trees, Stones/Ores, Soft Cave Rock, Single-Target Structures (with pick)
  const tileRadius = Math.ceil((maxReach + 16) / TILE_SIZE);
  const ptx = Math.floor(p.x / TILE_SIZE);
  const pty = Math.floor(p.y / TILE_SIZE);

  // If Pickaxe is targeting a placed structure, damage ONLY that single targeted structure (no area destruction!)
  let hitPlacedStructureThisSwing = p.swingHitIds.has('dismantle_done');
  if (toolKind === 'pick' && !hitPlacedStructureThisSwing) {
    const targetedSt = resolvePickStructureTarget(sim, p.swingTargetTile, maxReach);
    if (targetedSt && !p.swingHitIds.has(targetedSt.id)) {
      p.swingHitIds.add('dismantle_done');
      p.swingHitIds.add(targetedSt.id);
      hitPlacedStructureThisSwing = true;
      if (targetedSt.kind === 'monolith_pedestal') {
        targetedSt.hitFlash = 0.12;
        events.stoneHit = true;
        spawnParticleBurst(sim, targetedSt.x, targetedSt.y - 6, 4, '#9ceeff', 'spark');
        spawnCallout(sim, targetedSt.x, targetedSt.y - 16, 'Altar indestructible', '#9ceeff');
      } else if (targetedSt.kind === 'primordial_stone') {
        const stoneIdx = targetedSt.stoneIndex ?? 0;
        const lore = getPrimordialStoneLore(stoneIdx);
        targetedSt.hp -= baseDmg;
        targetedSt.hitFlash = 0.16;
        events.stoneHit = true;
        triggerHitStop(sim, 0.032);
        triggerScreenShake(sim, 1.35, 0.09);
        spawnParticleBurst(sim, targetedSt.x, targetedSt.y - 8, 6, lore.runeHex, 'spark');
        if (targetedSt.hp <= 0) {
          const anchorKey = tileKey(targetedSt.tx, targetedSt.ty);
          sim.structuresByTile.delete(anchorKey);
          sim.primordialStoneDamage.delete(stoneIdx);
          sim.brokenPrimordialStones.add(stoneIdx);
          if (sim.openPrimordialStoneIndex === stoneIdx) {
            sim.openPrimordialStoneIndex = null;
          }
          events.stoneMined = true;
          spawnParticleBurst(sim, targetedSt.x, targetedSt.y - 6, 20, lore.glowHex, 'spark');
          spawnParticleBurst(sim, targetedSt.x, targetedSt.y, 12, '#8b99ab', 'dust');
          triggerScreenShake(sim, 2.8, 0.22);
          spawnWorldDrop(sim, targetedSt.x - 6, targetedSt.y + 4, 'stone', 6, 0.25);
          spawnWorldDrop(sim, targetedSt.x + 6, targetedSt.y + 4, 'crystal', 2, 0.25);

          if (sim.brokenPrimordialStones.size >= PRIMORDIAL_STONE_COUNT && !sim.underworldStaffGranted) {
            sim.underworldStaffGranted = true;
            discoverItem(sim, 'underworld_staff', events);
            const wbSlots = getAttachedWheelbarrow(sim)?.slots ?? [];
            const added = addItemToInventory(
              sim.player.hotbar,
              sim.player.backpack,
              'underworld_staff',
              1,
              wbSlots,
            );
            if (added === 0) {
              spawnWorldDrop(sim, p.x, p.y, 'underworld_staff', 1, 0.25);
            }
            spawnParticleBurst(sim, targetedSt.x, targetedSt.y - 10, 26, '#ff66b2', 'spark');
            spawnCallout(
              sim,
              targetedSt.x,
              targetedSt.y - 24,
              '¡16/16! Báculo del Inframundo obtenido',
              '#ffb3eb',
            );
          } else {
            spawnCallout(
              sim,
              targetedSt.x,
              targetedSt.y - 20,
              `Roca Primogénita ${sim.brokenPrimordialStones.size}/${PRIMORDIAL_STONE_COUNT} destruida`,
              lore.glowHex,
            );
          }
        } else {
          sim.primordialStoneDamage.set(
            stoneIdx,
            Math.max(1, targetedSt.maxHp - Math.max(1, targetedSt.hp)),
          );
        }
      } else {
        targetedSt.hp -= baseDmg;
        targetedSt.hitFlash = 0.14;
        events.stoneHit = true;
        triggerHitStop(sim, 0.03);
        triggerScreenShake(sim, 1.0, 0.08);
        if (targetedSt.hp <= 0) {
          const anchorKey = tileKey(targetedSt.tx, targetedSt.ty);
          sim.structuresByTile.delete(anchorKey);
          if (
            sim.activeZone === 'mine' &&
            (targetedSt.kind === 'mine_urn' ||
              targetedSt.kind === 'miner_crate' ||
              targetedSt.kind === 'fossil_relic')
          ) {
            sim.depletedMineStoneKeys.add(anchorKey);
          }
          if (sim.openChestKey === anchorKey) sim.openChestKey = null;
          if (sim.openFurnaceKey === anchorKey) sim.openFurnaceKey = null;
          if (sim.openWorkbenchKey === anchorKey) sim.openWorkbenchKey = null;
          spawnWorldDrop(sim, targetedSt.x, targetedSt.y, targetedSt.kind, 1);
          if (targetedSt.kind === 'mine_urn' && targetedSt.slotted) {
            for (const reward of rollMineCuriosityLoot('mine_urn')) {
              spawnWorldDrop(sim, targetedSt.x + 2, targetedSt.y + 2, reward.itemId, reward.count);
            }
          }
          if (targetedSt.chestSlots) {
            for (const item of targetedSt.chestSlots) {
              if (item) spawnWorldDrop(sim, targetedSt.x, targetedSt.y, item.itemId, item.count);
            }
          }
          if (targetedSt.furnace) {
            if (targetedSt.furnace.fuel) {
              spawnWorldDrop(sim, targetedSt.x, targetedSt.y, targetedSt.furnace.fuel.itemId, targetedSt.furnace.fuel.count);
            }
            if (targetedSt.furnace.input) {
              spawnWorldDrop(sim, targetedSt.x, targetedSt.y, targetedSt.furnace.input.itemId, targetedSt.furnace.input.count);
            }
            if (targetedSt.furnace.output) {
              spawnWorldDrop(sim, targetedSt.x, targetedSt.y, targetedSt.furnace.output.itemId, targetedSt.furnace.output.count);
            }
          }
          spawnParticleBurst(sim, targetedSt.x, targetedSt.y, 8, '#d9b573', 'dust');
          triggerScreenShake(sim, 1.7, 0.12);
        }
      }
    }
  }

  let minedRockThisSwing = p.swingHitIds.has('rock_done');

  // Dismantle single unattached wheelbarrow with Pickaxe (before shore rocks/ground stone patch)
  if (toolKind === 'pick' && !hitPlacedStructureThisSwing && !minedRockThisSwing) {
    for (let i = sim.wheelbarrows.length - 1; i >= 0; i--) {
      const wb = sim.wheelbarrows[i];
      if (wb.id === sim.attachedWheelbarrowId || p.swingHitIds.has(`wb:${wb.id}`)) continue;
      const dx = wb.x - p.x;
      const dy = wb.y - p.y;
      const dist = Math.hypot(dx, dy);
      if (dist <= currentRadius + 4 && (dist <= 6 || Math.abs(angleDiff(Math.atan2(dy, dx), p.facingAngle)) <= 1.35)) {
        p.swingHitIds.add(`wb:${wb.id}`);
        hitPlacedStructureThisSwing = true;
        sim.wheelbarrows.splice(i, 1);
        spawnWorldDrop(sim, wb.x, wb.y, 'wheelbarrow', 1, 0.35);
        for (const s of wb.slots) {
          if (s) spawnWorldDrop(sim, wb.x, wb.y, s.itemId, s.count, 0.35);
        }
        spawnParticleBurst(sim, wb.x, wb.y, 8, '#d9b573', 'dust');
        events.stoneHit = true;
        break;
      }
    }
  }

  // Dismantle parked empty boat with Pickaxe (before shore rocks/ground stone patch)
  if (sim.activeZone === 'surface' && toolKind === 'pick' && !hitPlacedStructureThisSwing && !minedRockThisSwing) {
    for (let i = sim.boats.length - 1; i >= 0; i--) {
      const boat = sim.boats[i];
      if (boat.id === sim.ridingBoatId || p.swingHitIds.has(`boat:${boat.id}`)) continue;
      const dx = boat.x - p.x;
      const dy = boat.y - p.y;
      const dist = Math.hypot(dx, dy);
      if (dist <= currentRadius + 8 && (dist <= 4 || Math.abs(angleDiff(Math.atan2(dy, dx), p.facingAngle)) <= 1.25)) {
        p.swingHitIds.add(`boat:${boat.id}`);
        hitPlacedStructureThisSwing = true;
        sim.boats.splice(i, 1);
        spawnWorldDrop(sim, boat.x, boat.y, 'wood_boat', 1, 0.35);
        spawnParticleBurst(sim, boat.x, boat.y, 8, '#c98a4f', 'dust');
        events.stoneHit = true;
        break;
      }
    }
  }

  // Single-target Tree chopping when wielding an Axe (never AoE sweeps neighboring trees!)
  if (toolKind === 'axe' && !p.swingHitIds.has('tree_done') && sim.activeZone === 'surface') {
    const targetedTree = resolveAxeTreeTarget(sim, p.swingTargetTile, maxReach);
    if (targetedTree && !p.swingHitIds.has(targetedTree.id)) {
      const dist = Math.hypot(targetedTree.x - p.x, targetedTree.y - p.y);
      if (dist <= currentRadius + 10) {
        p.swingHitIds.add('tree_done');
        p.swingHitIds.add(targetedTree.id);
        const treeDmg = Math.round(baseDmg * 1.4);
        targetedTree.hp -= treeDmg;
        targetedTree.shakeTimer = 0.28;
        targetedTree.hitFlash = 0.12;
        events.treeHit = true;
        triggerHitStop(sim, 0.032);
        triggerScreenShake(sim, 1.1, 0.09);
        spawnParticleBurst(sim, targetedTree.x, targetedTree.y - 4, 5, '#a86e44', 'dust');

        if (targetedTree.hasBeehive && sim.harvestedBeehiveDays.get(targetedTree.id) !== sim.dayNumber) {
          sim.harvestedBeehiveDays.set(targetedTree.id, sim.dayNumber);
          spawnParticleBurst(sim, targetedTree.x + 4, targetedTree.y - 12, 8, '#ffd13b', 'spark');
          spawnWorldDrop(sim, targetedTree.x + 4, targetedTree.y + 4, 'honey', 1);
          spawnCallout(sim, targetedTree.x, targetedTree.y - 18, '+1 Miel', '#ffe066');
        }

        if (targetedTree.hp <= 0) {
          const sizeTier = targetedTree.sizeTier ?? 'normal';
          targetedTree.chopped = true;
          targetedTree.regrowTimer =
            sizeTier === 'tiny'
              ? 55
              : sizeTier === 'small'
                ? 65
                : sizeTier === 'large'
                  ? 90
                  : sizeTier === 'giant'
                    ? 115
                    : 75;
          sim.treesChopped += 1;
          events.treeFelled = true;
          triggerHitStop(sim, sizeTier === 'giant' ? 0.062 : 0.044);
          triggerScreenShake(sim, sizeTier === 'giant' ? 3.2 : 2.4, 0.15);
          spawnParticleBurst(
            sim,
            targetedTree.x,
            targetedTree.y - (sizeTier === 'giant' ? 14 : 8),
            sizeTier === 'giant' ? 18 : sizeTier === 'tiny' ? 8 : 12,
            '#6ec454',
            'petal',
          );
          const baseWood = getTreeWoodDropCount(sizeTier);
          const woodBonus = getAxeTierWoodBonus(toolTier);
          const fiberCount = getTreeFiberDropCount(sizeTier, toolTier);
          const woodItemId = getWoodItemForTreeSpecies(targetedTree.species);
          const woodLabel = ITEM_DEFINITIONS[woodItemId]?.shortName ?? 'Madera';
          spawnWorldDrop(sim, targetedTree.x - 4, targetedTree.y, woodItemId, baseWood + woodBonus);
          spawnWorldDrop(sim, targetedTree.x + 5, targetedTree.y + 3, 'fiber', fiberCount);
          if (sizeTier === 'giant') {
            spawnCallout(sim, targetedTree.x, targetedTree.y - 20, `¡Árbol Gigante! +${baseWood + woodBonus} ${woodLabel}`, '#ffe08a');
          } else if (woodBonus > 0) {
            spawnCallout(sim, targetedTree.x, targetedTree.y - 16, `+${woodBonus} ${woodLabel} Extra`, '#ffe08a');
          }
          if (targetedTree.species === 'apple') {
            spawnWorldDrop(sim, targetedTree.x, targetedTree.y + 6, 'apple', getTreeAppleDropCount(sizeTier));
          }
        }
      }
    }
  } else if (
    toolKind !== 'axe' &&
    !p.swingHitIds.has('tree_warn') &&
    sim.activeZone === 'surface' &&
    p.swingTargetTile
  ) {
    const clickedTree = sim.treesByTile.get(tileKey(p.swingTargetTile.tx, p.swingTargetTile.ty));
    if (clickedTree && !clickedTree.chopped) {
      const dist = Math.hypot(clickedTree.x - p.x, clickedTree.y - p.y);
      if (dist <= currentRadius + 10) {
        p.swingHitIds.add('tree_warn');
        clickedTree.shakeTimer = 0.12;
        clickedTree.hitFlash = 0.08;
        events.treeHit = true;
        spawnParticleBurst(sim, clickedTree.x, clickedTree.y - 4, 2, '#d4b88c', 'spark');
        spawnCallout(sim, clickedTree.x, clickedTree.y - 14, 'Usa Hacha', '#ffd285');
      }
    }
  }

  for (let tx = ptx - tileRadius; tx <= ptx + tileRadius; tx++) {
    for (let ty = pty - tileRadius; ty <= pty + tileRadius; ty++) {
      const key = tileKey(tx, ty);
      const palette = BIOME_PALETTES[getBiomeAt(tx, ty, sim.worldSeed)];

      // Harvest mature crops with scythe or sword sweep
      if (sim.activeZone === 'surface' && (toolKind === 'scythe' || toolKind === 'sword')) {
        const plot = sim.farmPlotsByTile.get(key);
        if (plot && plot.cropKind && plot.stage >= 3 && !p.swingHitIds.has(`crop:${key}`)) {
          const cx = tx * TILE_SIZE + TILE_SIZE / 2;
          const cy = ty * TILE_SIZE + TILE_SIZE / 2;
          if (Math.hypot(cx - p.x, cy - p.y) <= currentRadius + 4) {
            p.swingHitIds.add(`crop:${key}`);
            harvestCropPlot(sim, plot);
          }
        }
      }

      // Grass, Berry bushes & Mushrooms
      const tufts = sim.tuftsByTile.get(key);
      if (tufts) {
        for (const tuft of tufts) {
          if (tuft.isCut || p.swingHitIds.has(tuft.id)) continue;
          const dx = tuft.x - p.x;
          const dy = tuft.y - p.y;
          const dist = Math.hypot(dx, dy);
          if (dist > currentRadius) continue;
          if (dist > 13 && Math.abs(angleDiff(Math.atan2(dy, dx), p.facingAngle)) > 1.45) continue;

          p.swingHitIds.add(tuft.id);
          const grassDmg = toolKind === 'scythe' || toolKind === 'sword' ? baseDmg * 1.4 : baseDmg * 0.9;
          tuft.hp -= grassDmg;
          tuft.bendVx += Math.cos(p.facingAngle) * 14;
          tuft.bendVy += Math.sin(p.facingAngle) * 14;

          if (tuft.hp <= 0) {
            tuft.isCut = true;
            tuft.regrowTimer =
              tuft.kind === 'glow_mushroom' || tuft.kind === 'blue_mushroom'
                ? 90
                : tuft.kind === 'mushroom' ||
                    tuft.kind === 'sun_flower' ||
                    tuft.kind === 'moon_moss' ||
                    tuft.kind === 'fire_leaf' ||
                    tuft.kind === 'frost_bloom' ||
                    tuft.kind === 'bog_reed' ||
                    tuft.kind === 'cactus' ||
                    tuft.kind === 'cave_root'
                  ? 60
                  : 45;
            events.grassCutCount += 1;
            const herbItemId = getHerbItemForTuftKind(tuft.kind);
            const herbColor =
              tuft.kind === 'glow_mushroom'
                ? '#4de8cf'
                : tuft.kind === 'blue_mushroom'
                  ? '#5ca8ff'
                  : tuft.kind === 'cave_root'
                    ? '#5ce6b8'
                    : tuft.kind === 'sun_flower'
                      ? '#ffe04d'
                      : tuft.kind === 'moon_moss'
                        ? '#8ef2d8'
                        : tuft.kind === 'fire_leaf'
                          ? '#ff7a33'
                          : tuft.kind === 'frost_bloom'
                            ? '#94ebff'
                            : tuft.kind === 'bog_reed'
                              ? '#7ec96e'
                              : tuft.kind === 'cactus'
                                ? '#eb5d75'
                                : tuft.kind === 'autumn_fern'
                                  ? '#d97536'
                                  : tuft.kind === 'mushroom'
                                    ? '#d98c5f'
                                    : tuft.kind === 'berry_bush'
                                      ? '#e85168'
                                      : palette.bladeMid;
            const isSparkTuft =
              tuft.kind === 'glow_mushroom' ||
              tuft.kind === 'blue_mushroom' ||
              tuft.kind === 'frost_bloom' ||
              tuft.kind === 'cave_root';
            spawnParticleBurst(
              sim,
              tuft.x,
              tuft.y,
              4,
              herbColor,
              isSparkTuft ? 'spark' : 'blade',
            );
            if (herbItemId) {
              const dropCount = tuft.kind === 'berry_bush' ? 2 : 1;
              spawnWorldDrop(sim, tuft.x, tuft.y, herbItemId, dropCount);
              spawnParticleBurst(
                sim,
                tuft.x,
                tuft.y,
                5,
                herbColor,
                isSparkTuft ? 'spark' : 'petal',
              );
            } else {
              spawnWorldDrop(sim, tuft.x, tuft.y, 'fiber', tuft.kind === 'dense' ? 2 : 1);
              const seedDrop = rollGrassSeedDrop(palette.id);
              if (seedDrop) {
                spawnWorldDrop(sim, tuft.x + 3, tuft.y, seedDrop, 1);
              }
            }
          } else {
            events.grassCutCount += 1;
            spawnParticleBurst(sim, tuft.x, tuft.y, 3, palette.bladeTip, 'blade');
          }
        }
      }

      // Rocks & Ore Veins (only if not busy dismantling a placed building block)
      if (!hitPlacedStructureThisSwing && !minedRockThisSwing) {
        const stone = sim.stonesByTile.get(key);
        if (stone && !stone.depleted && !p.swingHitIds.has(stone.id)) {
          const matchesTarget = !p.swingTargetTile || (p.swingTargetTile.tx === tx && p.swingTargetTile.ty === ty);
          const dx = stone.x - p.x;
          const dy = stone.y - p.y;
          const dist = Math.hypot(dx, dy);
          if (matchesTarget && dist <= currentRadius + 4) {
            if (dist <= 15 || Math.abs(angleDiff(Math.atan2(dy, dx), p.facingAngle)) <= 1.45) {
              p.swingHitIds.add(stone.id);
              p.swingHitIds.add('rock_done');
              minedRockThisSwing = true;
              if (toolKind === 'pick') {
                const reqTier = Math.max(getOreRequiredTier(stone.oreKind), getRockRequiredTier(stone.rockKind));
                if (toolTier < reqTier) {
                  stone.hitFlash = 0.12;
                  events.stoneHit = true;
                  spawnParticleBurst(sim, stone.x, stone.y, 3, '#a8b7cc', 'spark');
                  spawnCallout(
                    sim,
                    stone.x,
                    stone.y - 10,
                    getRequiredPickLabel(reqTier),
                    '#ffd285',
                  );
                } else {
                  const miningMult = getBuffPower(sim, 'mining', 1);
                  const stoneDmg = Math.round(baseDmg * 1.45 * miningMult);
                  stone.hp -= stoneDmg;
                  stone.hitFlash = 0.14;
                  events.stoneHit = true;
                  triggerHitStop(sim, 0.032);
                  triggerScreenShake(sim, 1.1, 0.09);
                  const oreSpec = ORE_DROP_SPECS[stone.oreKind];
                  const sparkColor = oreSpec.sparkColor;
                  spawnParticleBurst(sim, stone.x, stone.y, 5, sparkColor, 'spark');
                  if (stone.hp <= 0) {
                    stone.depleted = true;
                    stone.regrowTimer = sim.activeZone === 'mine' ? 999999 : 90;
                    if (sim.activeZone === 'mine') {
                      sim.depletedMineStoneKeys.add(key);
                    }
                    events.stoneMined = true;
                    triggerHitStop(sim, 0.042);
                    triggerScreenShake(sim, stone.oreKind !== 'stone' || stone.size === 'medium' ? 2.4 : 1.7, 0.14);
                    spawnParticleBurst(sim, stone.x, stone.y, 10, sparkColor, 'dust');
                    const oreBonus = getPickTierOreBonus(toolTier, reqTier);
                    const stoneAmt = (stone.size === 'medium' ? 3 : 2) + (stone.oreKind === 'stone' ? oreBonus : 0);
                    const stoneDropId: ItemId =
                      stone.rockKind && stone.rockKind !== 'stone' ? stone.rockKind : 'stone';
                    spawnWorldDrop(sim, stone.x - 3, stone.y, stoneDropId, stoneAmt);
                    if (oreSpec.dropItemId) {
                      const oreAmt =
                        (stone.size === 'medium' ? oreSpec.mediumStoneCount : oreSpec.smallStoneCount) +
                        oreBonus;
                      spawnWorldDrop(sim, stone.x + 4, stone.y + 3, oreSpec.dropItemId, oreAmt);
                    }
                    if (oreBonus > 0) {
                      spawnCallout(sim, stone.x, stone.y - 14, `+${oreBonus} Extra`, '#ffe08a');
                    }
                  }
                }
              } else {
                stone.hitFlash = 0.12;
                events.stoneHit = true;
                spawnParticleBurst(sim, stone.x, stone.y, 3, '#fff4b8', 'spark');
                spawnCallout(sim, stone.x, stone.y - 10, 'Usa Pico', '#e6eef5');
              }
            }
          }
        }
      }

      // Soft cave wall digging in Mine
      if (sim.activeZone === 'mine' && sim.activeMineLayout && !hitPlacedStructureThisSwing && !minedRockThisSwing) {
        let soft = sim.softRocksByTile.get(key);
        if (!soft && getMineTileAt(tx, ty, sim.activeMineLayout, sim.carvedSoftRocks) === 'soft_rock') {
          const generated = generateMineRockForTile(tx, ty, sim.activeMineLayout.seed, sim.carvedSoftRocks);
          if (generated) {
            sim.softRocksByTile.set(key, generated);
            soft = generated;
          }
        }
        const softHitId = `soft:${key}`;
        if (soft && !p.swingHitIds.has(softHitId)) {
          const matchesTarget = !p.swingTargetTile || (p.swingTargetTile.tx === tx && p.swingTargetTile.ty === ty);
          const sx = soft.tx * TILE_SIZE + TILE_SIZE / 2;
          const sy = soft.ty * TILE_SIZE + TILE_SIZE / 2;
          const dx = sx - p.x;
          const dy = sy - p.y;
          const dist = Math.hypot(dx, dy);
          if (matchesTarget && dist <= currentRadius + 6) {
            if (dist <= 16 || Math.abs(angleDiff(Math.atan2(dy, dx), p.facingAngle)) <= 1.45) {
              p.swingHitIds.add(softHitId);
              p.swingHitIds.add('rock_done');
              minedRockThisSwing = true;
              if (toolKind === 'pick') {
                const veinKind = soft.oreKind ?? 'stone';
                const reqTier = Math.max(getOreRequiredTier(veinKind), getRockRequiredTier(soft.rockKind));
                if (toolTier < reqTier) {
                  soft.hitFlash = 0.12;
                  (sim.flashingSoftRocks ??= new Set()).add(soft);
                  events.stoneHit = true;
                  spawnParticleBurst(sim, sx, sy, 3, '#a8b7cc', 'spark');
                  spawnCallout(
                    sim,
                    sx,
                    sy - 10,
                    getRequiredPickLabel(reqTier),
                    '#ffd285',
                  );
                } else {
                  const miningMult = getBuffPower(sim, 'mining', 1);
                  soft.hp -= Math.round(baseDmg * 1.45 * miningMult);
                  soft.hitFlash = 0.14;
                  (sim.flashingSoftRocks ??= new Set()).add(soft);
                  events.stoneHit = true;
                  triggerHitStop(sim, 0.03);
                  const veinSpec = ORE_DROP_SPECS[veinKind];
                  const sparkColor = veinKind === 'stone' ? '#8c96a8' : veinSpec.sparkColor;
                  spawnParticleBurst(sim, sx, sy, 5, sparkColor, veinKind === 'stone' ? 'dust' : 'spark');
                  if (soft.hp <= 0) {
                    sim.softRocksByTile.delete(key);
                    sim.flashingSoftRocks?.delete(soft);
                    sim.carvedSoftRocks.add(key);
                    markTerrainTileDirty(sim, soft.tx, soft.ty);
                    markTerrainTileDirty(sim, soft.tx + 1, soft.ty);
                    markTerrainTileDirty(sim, soft.tx - 1, soft.ty);
                    markTerrainTileDirty(sim, soft.tx, soft.ty + 1);
                    markTerrainTileDirty(sim, soft.tx, soft.ty - 1);
                    events.stoneMined = true;
                    triggerHitStop(sim, 0.038);
                    triggerScreenShake(sim, veinKind === 'stone' ? 1.6 : 2.1, 0.12);
                    spawnParticleBurst(sim, sx, sy, 9, sparkColor, 'dust');
                    const oreBonus = getPickTierOreBonus(toolTier, reqTier);
                    const softStoneId: ItemId =
                      soft.rockKind && soft.rockKind !== 'stone' ? soft.rockKind : 'stone';
                    spawnWorldDrop(
                      sim,
                      sx,
                      sy,
                      softStoneId,
                      veinKind === 'stone' ? 1 + (Math.random() < 0.45 ? 1 : 0) : 1,
                    );
                    if (veinSpec.dropItemId && veinSpec.softVeinCount > 0) {
                      spawnWorldDrop(sim, sx + 3, sy, veinSpec.dropItemId, veinSpec.softVeinCount + oreBonus);
                    }
                  }
                }
              } else {
                soft.hitFlash = 0.12;
                (sim.flashingSoftRocks ??= new Set()).add(soft);
                events.stoneHit = true;
                spawnCallout(sim, sx, sy - 10, 'Usa Pico', '#e6eef5');
              }
            }
          }
        }
      }

      // Untill empty farm plot when swinging pickaxe directly on empty tilled soil
      if (sim.activeZone === 'surface' && toolKind === 'pick' && !hitPlacedStructureThisSwing && !minedRockThisSwing) {
        const plot = sim.farmPlotsByTile.get(key);
        if (plot && plot.cropKind === null && !p.swingHitIds.has(`untill:${key}`)) {
          const px = plot.tx * TILE_SIZE + TILE_SIZE / 2;
          const py = plot.ty * TILE_SIZE + TILE_SIZE / 2;
          if (Math.hypot(px - p.x, py - p.y) <= currentRadius + 2) {
            p.swingHitIds.add(`untill:${key}`);
            sim.farmPlotsByTile.delete(key);
            markTerrainTileDirty(sim, plot.tx, plot.ty);
            spawnParticleBurst(sim, px, py, 4, '#7a5230', 'dust');
          }
        }
      }
    }
  }


  // Break procedural surface stone patch with Pickaxe when no boulder/structure/vehicle was hit
  if (
    sim.activeZone === 'surface' &&
    toolKind === 'pick' &&
    !hitPlacedStructureThisSwing &&
    !minedRockThisSwing &&
    !p.swingHitIds.has('stone_floor_done')
  ) {
    const stoneFloorTarget = resolvePickStoneFloorTarget(sim, p.swingTargetTile, maxReach);
    if (stoneFloorTarget && breakProceduralStoneTile(sim, stoneFloorTarget.tx, stoneFloorTarget.ty, toolTier, events)) {
      p.swingHitIds.add('stone_floor_done');
      minedRockThisSwing = true;
    }
  }

  // Gentle floor tool hint if swinging pickaxe directly at an empty floor without hitting a structure/rock
  if (
    toolKind === 'pick' &&
    !hitPlacedStructureThisSwing &&
    !minedRockThisSwing &&
    !p.swingHitIds.has('floor_hint_done')
  ) {
    const checkFl = resolveHammerFloorTarget(sim, p.swingTargetTile, maxReach);
    if (checkFl) {
      p.swingHitIds.add('floor_hint_done');
      spawnCallout(
        sim,
        checkFl.tx * TILE_SIZE + TILE_SIZE / 2,
        checkFl.ty * TILE_SIZE - 6,
        'Usa Martillo',
        '#ffd285',
      );
    }
  }
}

function isNearAnyLight(sim: GameSimulation, x: number, y: number): boolean {
  let nearLight = false;
  forEachStructureNear(sim, x, y, 128, (st) => {
    if (st.lightRadius > 0 && Math.hypot(st.x - x, st.y - y) <= st.lightRadius * 0.8) {
      nearLight = true;
      return true;
    }
  });
  if (nearLight) return true;
  if (sim.activeZone === 'mine' && sim.activeMineLayout) {
    const up = sim.activeMineLayout.upLadder;
    if (Math.hypot(up.tx * TILE_SIZE + TILE_SIZE / 2 - x, up.ty * TILE_SIZE + TILE_SIZE / 2 - y) <= 56) {
      return true;
    }
  }
  return false;
}

function spawnEnemyProjectile(
  sim: GameSimulation,
  kind: EnemyProjectileKind,
  x: number,
  y: number,
  vx: number,
  vy: number,
  damage: number,
  color: string,
  maxLife = 1.65,
): void {
  const slot = sim.enemyProjectiles.find((p) => !p.active);
  if (!slot) return;
  slot.active = true;
  slot.kind = kind;
  slot.x = x;
  slot.y = y;
  slot.vx = vx;
  slot.vy = vy;
  slot.damage = damage;
  slot.life = maxLife;
  slot.maxLife = maxLife;
  slot.color = color;
}

function spawnPlayerProjectile(
  sim: GameSimulation,
  opts: {
    kind: PlayerProjectileKind;
    x: number;
    y: number;
    angle: number;
    speed: number;
    damage: number;
    color: string;
    glowColor?: string;
    element?: PlayerProjectile['element'];
    pierceLeft?: number;
    knockback?: number;
    maxLife?: number;
  },
): void {
  const slot = sim.playerProjectiles.find((p) => !p.active);
  if (!slot) return;
  slot.active = true;
  slot.kind = opts.kind;
  slot.x = opts.x;
  slot.y = opts.y;
  slot.angle = opts.angle;
  slot.vx = Math.cos(opts.angle) * opts.speed;
  slot.vy = Math.sin(opts.angle) * opts.speed;
  slot.damage = opts.damage;
  slot.life = opts.maxLife ?? 0.95;
  slot.maxLife = opts.maxLife ?? 0.95;
  slot.color = opts.color;
  slot.glowColor = opts.glowColor;
  slot.element = opts.element;
  slot.pierceLeft = opts.pierceLeft ?? 0;
  slot.knockback = opts.knockback ?? 78;
  slot.hitIds = [];
}

function fireRangedWeapon(
  sim: GameSimulation,
  def: (typeof ITEM_DEFINITIONS)[ItemId],
  events: SimulationAudioEvents,
): void {
  const p = sim.player;
  const wbSlots = getAttachedWheelbarrow(sim)?.slots ?? [];
  const mightMult = getMightMultiplier(sim);
  const startX = p.x + Math.cos(p.facingAngle) * 4;
  const startY = p.y - 4 + Math.sin(p.facingAngle) * 4;

  if (def.toolKind === 'bow') {
    const arrowId = consumeOneAvailableArrow(p.hotbar, p.backpack, wbSlots);
    if (!arrowId) {
      spawnCallout(sim, p.x, p.y - 16, 'Sin flechas', '#ffb3a3');
      return;
    }
    const arrowDef = ITEM_DEFINITIONS[arrowId];
    const elem = arrowDef.arrowElement ?? 'normal';
    const dmg = Math.round(((def.damage ?? 14) + (arrowDef.arrowDamage ?? 16)) * mightMult);
    spawnPlayerProjectile(sim, {
      kind: 'arrow',
      x: startX,
      y: startY,
      angle: p.facingAngle,
      speed: elem === 'crystal' ? 275 : 245,
      damage: dmg,
      color: arrowDef.metalColor ?? '#d9b573',
      glowColor: elem === 'fire' ? '#ff8a2b' : elem === 'crystal' ? '#8ef5ff' : undefined,
      element: elem,
      pierceLeft: elem === 'crystal' ? 1 : 0,
      knockback: 76,
      maxLife: 0.95,
    });
    events.bowShot = true;
    return;
  }

  if (def.toolKind === 'staff') {
    const manaCost = def.manaCost ?? 14;
    if (p.mana < manaCost) {
      spawnCallout(sim, p.x, p.y - 16, 'Sin maná', '#8ad2ff');
      return;
    }
    p.mana = Math.max(0, p.mana - manaCost);
    const elem = def.staffElement ?? 'amethyst';
    const boltColor =
      elem === 'ruby'
        ? '#ff6e4a'
        : elem === 'sapphire'
          ? '#5ec8ff'
          : elem === 'emerald'
            ? '#52e388'
            : '#c978ff';
    const glowColor =
      elem === 'ruby'
        ? '#ffae66'
        : elem === 'sapphire'
          ? '#a8e8ff'
          : elem === 'emerald'
            ? '#a3ffc2'
            : '#e8b8ff';
    const dmg = Math.round((def.damage ?? 55) * mightMult);
    spawnPlayerProjectile(sim, {
      kind: 'magic_bolt',
      x: startX,
      y: startY,
      angle: p.facingAngle,
      speed: 210,
      damage: dmg,
      color: boltColor,
      glowColor,
      element: elem,
      pierceLeft: elem === 'amethyst' ? 1 : 0,
      knockback: 84,
      maxLife: 1.0,
    });
    events.magicCast = true;
    spawnParticleBurst(sim, startX, startY, 5, glowColor, 'spark');
  }
}

function spawnWebPatch(
  sim: GameSimulation,
  x: number,
  y: number,
  radius = 10,
  maxLife = 6.5,
): void {
  // Avoid stacking webs tightly on the same spot
  for (const existing of sim.webPatches) {
    if (existing.active && Math.hypot(existing.x - x, existing.y - y) < 14) {
      return;
    }
  }
  let slot = sim.webPatches.find((w) => !w.active);
  if (!slot) {
    slot = sim.webPatches[0];
    for (const w of sim.webPatches) {
      if (w.life < slot.life) slot = w;
    }
  }
  slot.active = true;
  slot.x = x;
  slot.y = y;
  slot.life = maxLife;
  slot.maxLife = maxLife;
  slot.radius = radius;
}

function trySpawnNightMonster(sim: GameSimulation): number {
  const slot = sim.monsters.find((m) => !m.active);
  const dayPhase = getDayPhaseLabel(sim.dayProgress);
  const ptx = Math.floor(sim.player.x / TILE_SIZE);
  const pty = Math.floor(sim.player.y / TILE_SIZE);
  const playerBiome = getBiomeAt(ptx, pty, sim.worldSeed);
  const basePlan = pickMonsterSpawnPlan({
    zone: sim.activeZone,
    mineFloor: sim.mineFloor,
    biome: playerBiome,
    dayPhase,
    dayNumber: sim.dayNumber,
    worldTimeSec: sim.time,
    distanceFromCampPx: Math.hypot(sim.player.x, sim.player.y),
    nearVillage: false,
    nearLight: false,
  });

  if (!slot) return basePlan.spawnIntervalSec;
  const activeCount = sim.monsters.reduce((acc, m) => acc + (m.active ? 1 : 0), 0);
  if (activeCount >= basePlan.maxActive) return basePlan.spawnIntervalSec;

  for (let tries = 0; tries < 8; tries++) {
    const a = Math.random() * Math.PI * 2;
    const dist = sim.activeZone === 'mine' ? 105 + Math.random() * 70 : 145 + Math.random() * 68;
    const mx = sim.player.x + Math.cos(a) * dist;
    const my = sim.player.y + Math.sin(a) * dist;
    if (isSimPointBlocked(sim, mx, my)) continue;

    const mtx = Math.floor(mx / TILE_SIZE);
    const mty = Math.floor(my / TILE_SIZE);
    const mBiome = sim.activeZone === 'mine' ? playerBiome : getBiomeAt(mtx, mty, sim.worldSeed);
    const site = sim.activeZone === 'surface' ? getSiteReservationAt(mtx, mty, sim.worldSeed, sim.worldGenConfig) : null;
    const nearVillage = Boolean(site && site.kind === 'village');
    const nearLight = isNearAnyLight(sim, mx, my);

    const plan = pickMonsterSpawnPlan({
      zone: sim.activeZone,
      mineFloor: sim.mineFloor,
      biome: mBiome,
      dayPhase,
      dayNumber: sim.dayNumber,
      worldTimeSec: sim.time,
      distanceFromCampPx: Math.hypot(mx, my),
      nearVillage,
      nearLight,
    });
    if (!plan.shouldSpawn || activeCount >= plan.maxActive) continue;
    if (
      plan.kind === 'elder_golem' &&
      (Math.hypot(mx, my) < 320 || sim.monsters.some((m) => m.active && m.kind === 'elder_golem'))
    ) {
      continue;
    }
    if (
      (plan.kind === 'hay_behemoth' ||
        plan.kind === 'meadow_wyrm' ||
        plan.kind === 'moss_colossus' ||
        plan.kind === 'ancient_hydra' ||
        plan.kind === 'willow_colossus' ||
        plan.kind === 'sylvan_leviathan') &&
      (Math.hypot(mx, my) < 220 || sim.monsters.some((m) => m.active && m.kind === plan.kind))
    ) {
      continue;
    }

    let chosenKind = plan.kind;
    let chosenHp = plan.maxHp;
    if (
      sim.activeZone === 'mine' &&
      Math.hypot(mx, my) > 420 &&
      Math.random() < 0.05 &&
      !sim.monsters.some((m) => m.active && m.kind === 'elder_golem')
    ) {
      chosenKind = 'elder_golem';
      chosenHp = Math.round(MONSTER_SPECS.elder_golem.baseHp * 1.1);
    }

    slot.active = true;
    slot.id = sim.nextMonsterId++;
    slot.kind = chosenKind;
    slot.biomeVariant =
      sim.activeZone === 'mine'
        ? 'mine'
        : mBiome === 'mossy_ruins'
          ? 'moss'
          : mBiome === 'twilight_garden'
            ? 'twilight'
            : mBiome === 'golden_terrace'
              ? 'golden'
              : mBiome === 'autumn_maple'
                ? 'autumn'
                : mBiome === 'frost_pine'
                  ? 'frost'
                  : mBiome === 'misty_fen'
                    ? 'fen'
                    : mBiome === 'red_canyon'
                      ? 'canyon'
                      : 'mine';
    slot.x = mx;
    slot.y = my;
    slot.vx = 0;
    slot.vy = 0;
    slot.facingAngle = Math.atan2(sim.player.y - my, sim.player.x - mx);
    slot.maxHp = chosenHp;
    slot.hp = chosenHp;
    slot.damageScale = plan.damageScale;
    slot.state = chosenKind === 'scarecrow' ? 'wander' : 'chase';
    slot.stateTimer = 0;
    slot.hitFlash = 0;
    slot.invulnTimer = 0;
    slot.shieldTimer = 0;
    slot.dyingTimer = 0;
    slot.stunTimer = 0;
    slot.poisonTimer = 0;
    slot.poisonTickTimer = 0;
    slot.burnTimer = 0;
    slot.burnTickTimer = 0;
    slot.slowTimer = 0;
    slot.dayDespawnTimer = 0;
    slot.alerted = plan.kind !== 'scarecrow';
    slot.attackAngle = a;
    slot.variant = Math.random() < 0.5 ? 1 : -1;
    slot.wanderAngle = a;
    slot.walkCycle = 0;
    slot.hopZ = 0;
    slot.hopVz = 0;
    slot.homeSiteId = undefined;
    return plan.spawnIntervalSec;
  }

  return basePlan.spawnIntervalSec;
}

function trySpawnAnimalNearPlayer(sim: GameSimulation, minDist = 115, maxDist = 215): boolean {
  if (sim.activeZone !== 'surface') return false;
  const slot = sim.animals.find((a) => !a.active);
  if (!slot) return false;
  const isNight = sim.dayProgress >= 0.78 || sim.dayProgress < 0.08;
  const maxAnimals = isNight ? 6 : 10;
  const activeCount = sim.animals.reduce((acc, a) => acc + (a.active ? 1 : 0), 0);
  if (activeCount >= maxAnimals) return false;

  for (let tries = 0; tries < 10; tries++) {
    const a = Math.random() * Math.PI * 2;
    const dist = minDist + Math.random() * (maxDist - minDist);
    const ax = sim.player.x + Math.cos(a) * dist;
    const ay = sim.player.y + Math.sin(a) * dist;
    if (isSimPointBlocked(sim, ax, ay)) continue;

    const tx = Math.floor(ax / TILE_SIZE);
    const ty = Math.floor(ay / TILE_SIZE);
    const biome = getBiomeAt(tx, ty, sim.worldSeed);
    const nearWater = isNearWaterTile(tx, ty, 2, sim.worldSeed, sim.worldGenConfig);
    const site = getSiteReservationAt(tx, ty, sim.worldSeed, sim.worldGenConfig);
    const nearSettlement = Boolean(site && site.kind !== 'mine');
    const kind = pickAnimalKindForSpawn(biome, nearWater, Math.random, {
      dayProgress: sim.dayProgress,
      nearSettlement,
    });
    initAnimalEntity(slot, sim.nextAnimalId++, kind, ax, ay, Math.random() * Math.PI * 2);
    return true;
  }
  return false;
}

function trySpawnMicroCritterNearPlayer(sim: GameSimulation, minDist = 45, maxDist = 225): boolean {
  const slot = sim.microCritters.find((c) => !c.active);
  if (!slot) return false;
  const activeCount = sim.microCritters.reduce((acc, c) => acc + (c.active ? 1 : 0), 0);
  if (activeCount >= (sim.activeZone === 'mine' ? 10 : 22)) return false;

  if (sim.activeZone === 'mine') {
    for (let tries = 0; tries < 8; tries++) {
      const a = Math.random() * Math.PI * 2;
      const dist = minDist + Math.random() * (maxDist - minDist);
      const cx = sim.player.x + Math.cos(a) * dist;
      const cy = sim.player.y + Math.sin(a) * dist;
      if (isSimPointBlocked(sim, cx, cy)) continue;
      const scA = Math.random() * Math.PI * 2;
      slot.active = true;
      slot.id = sim.nextCritterId++;
      slot.kind = 'cave_beetle';
      slot.x = cx;
      slot.y = cy;
      slot.z = 0;
      slot.vx = Math.cos(scA) * 16;
      slot.vy = Math.sin(scA) * 16;
      slot.vz = 0;
      slot.state = 'fly';
      slot.phase = Math.random() * Math.PI * 2;
      slot.color = Math.random() < 0.5 ? '#5ae8c8' : '#7ac7e8';
      slot.life = 14 + Math.random() * 10;
      return true;
    }
    return false;
  }

  const isNightOrDusk = sim.dayProgress < 0.09 || sim.dayProgress >= 0.68;

  for (let tries = 0; tries < 8; tries++) {
    const a = Math.random() * Math.PI * 2;
    const dist = minDist + Math.random() * (maxDist - minDist);
    const cx = sim.player.x + Math.cos(a) * dist;
    const cy = sim.player.y + Math.sin(a) * dist;
    const tx = Math.floor(cx / TILE_SIZE);
    const ty = Math.floor(cy / TILE_SIZE);
    const info = getTileInfo(tx, ty, sim.worldSeed, sim.worldGenConfig);

    if (info.terrain === 'water') {
      slot.active = true;
      slot.id = sim.nextCritterId++;
      slot.kind = 'fish';
      slot.x = cx;
      slot.y = cy;
      slot.z = 0;
      const swimA = Math.random() * Math.PI * 2;
      slot.vx = Math.cos(swimA) * 9;
      slot.vy = Math.sin(swimA) * 9;
      slot.vz = 0;
      slot.state = 'swim';
      slot.phase = Math.random() * Math.PI * 2;
      slot.color = Math.random() < 0.5 ? '#ff9d5c' : '#6ed6e8';
      slot.life = 14 + Math.random() * 10;
      return true;
    }

    if (isNightOrDusk) {
      const nearWater = isNearWaterTile(tx, ty, 3, sim.worldSeed, sim.worldGenConfig);
      if (!nearWater && tries < 5 && Math.random() < 0.65) continue;
      slot.active = true;
      slot.id = sim.nextCritterId++;
      slot.kind = 'firefly';
      slot.x = cx;
      slot.y = cy;
      slot.z = 4;
      slot.vx = (Math.random() - 0.5) * 10;
      slot.vy = (Math.random() - 0.5) * 10;
      slot.vz = 0;
      slot.state = 'fly';
      slot.phase = Math.random() * Math.PI * 2;
      slot.color = '#e8ff78';
      slot.life = 12 + Math.random() * 10;
      return true;
    }

    // Bees near beehives or wildflowers during the day
    const key = tileKey(tx, ty);
    const tree = sim.treesByTile.get(key);
    const tufts = sim.tuftsByTile.get(key);
    const hasFlower = tufts?.some((t) => !t.isCut && (t.kind === 'dandelion' || t.kind === 'daisy' || t.kind === 'clover'));
    if ((tree && !tree.chopped && tree.hasBeehive) || (hasFlower && Math.random() < 0.6)) {
      slot.active = true;
      slot.id = sim.nextCritterId++;
      slot.kind = 'bee';
      slot.x = cx;
      slot.y = cy;
      slot.z = 6;
      slot.vx = (Math.random() - 0.5) * 12;
      slot.vy = (Math.random() - 0.5) * 12;
      slot.vz = 0;
      slot.state = 'fly';
      slot.phase = Math.random() * Math.PI * 2;
      slot.color = '#ffd43b';
      slot.life = 12 + Math.random() * 8;
      return true;
    }

    const roll = Math.random();
    if (roll < 0.42) {
      // Spawn small flocks of 2-3 perched birds together
      const birdColors = ['#c95742', '#5287c7', '#e6b84c', '#8f6b4b'];
      const flockSize = 2 + Math.floor(Math.random() * 2);
      for (let b = 0; b < flockSize; b++) {
        const bSlot = b === 0 ? slot : sim.microCritters.find((c) => !c.active);
        if (!bSlot) break;
        bSlot.active = true;
        bSlot.id = sim.nextCritterId++;
        bSlot.kind = 'bird';
        bSlot.x = cx + (Math.random() - 0.5) * 12;
        bSlot.y = cy + (Math.random() - 0.5) * 10;
        bSlot.z = 0;
        bSlot.vx = 0;
        bSlot.vy = 0;
        bSlot.vz = 0;
        bSlot.state = 'perched';
        bSlot.phase = Math.random() * Math.PI * 2;
        bSlot.color = birdColors[Math.floor(Math.random() * birdColors.length)];
        bSlot.life = 18 + Math.random() * 10;
      }
      return true;
    }

    const critterBiome = info.biome;
    const bfColors =
      critterBiome === 'autumn_maple'
        ? ['#ff8547', '#ffd166', '#e6553b', '#f7b267']
        : critterBiome === 'frost_pine'
          ? ['#b8f2ff', '#e8fbff', '#8cd4f5', '#d9e8ff']
          : critterBiome === 'misty_fen'
            ? ['#6be6c1', '#94f799', '#8ce0ff', '#d4f57a']
            : critterBiome === 'red_canyon'
              ? ['#ffd166', '#ff9b54', '#f77f00', '#ffe8a3']
              : ['#ffe566', '#94e6ff', '#ff9ec4', '#fff5d6'];
    slot.active = true;
    slot.id = sim.nextCritterId++;
    slot.kind = 'butterfly';
    slot.x = cx;
    slot.y = cy;
    slot.z = 5;
    slot.vx = (Math.random() - 0.5) * 14;
    slot.vy = (Math.random() - 0.5) * 14;
    slot.vz = 0;
    slot.state = 'fly';
    slot.phase = Math.random() * Math.PI * 2;
    slot.color = bfColors[Math.floor(Math.random() * bfColors.length)];
    slot.life = 12 + Math.random() * 10;
    return true;
  }
  return false;
}

function isFishableTileAt(sim: GameSimulation, tx: number, ty: number): boolean {
  if (sim.activeZone === 'surface') {
    return getTileInfo(tx, ty, sim.worldSeed, sim.worldGenConfig).terrain === 'water';
  }
  if (sim.activeZone === 'mine' && sim.activeMineLayout) {
    return getMineTileAt(tx, ty, sim.activeMineLayout, sim.carvedSoftRocks) === 'cave_water';
  }
  return false;
}

export function tryCastOrReelFishingRod(
  sim: GameSimulation,
  overrideTile?: { tx: number; ty: number } | null,
  events?: SimulationAudioEvents,
): boolean {
  const p = sim.player;
  const wbSlots = getAttachedWheelbarrow(sim)?.slots ?? [];

  if (sim.fishing?.active) {
    if (sim.fishing.biteWindow > 0) {
      const ptx = Math.floor(sim.fishing.bobberX / TILE_SIZE);
      const pty = Math.floor(sim.fishing.bobberY / TILE_SIZE);
      const catchRes = rollFishingCatch({
        zone: sim.activeZone,
        biome: getBiomeAt(ptx, pty, sim.worldSeed),
        dayPhase: getDayPhaseLabel(sim.dayProgress),
        weather: sim.weather,
      });
      discoverItem(sim, catchRes.itemId, events);
      const added = addItemToInventory(p.hotbar, p.backpack, catchRes.itemId, 1, wbSlots);
      if (added === 0) {
        spawnWorldDrop(sim, p.x, p.y, catchRes.itemId, 1, 0.35);
      }
      spawnParticleBurst(sim, sim.fishing.bobberX, sim.fishing.bobberY, 9, catchRes.color, 'spark');
      spawnCallout(sim, p.x, p.y - 16, catchRes.label, catchRes.color);
      if (events) events.fishCaught = true;
    } else {
      spawnCallout(sim, sim.fishing.bobberX, sim.fishing.bobberY - 10, 'Muy pronto', '#ffe6a3');
    }
    sim.fishing = null;
    return true;
  }

  let bobberX: number | null = null;
  let bobberY: number | null = null;

  if (overrideTile) {
    const cx = overrideTile.tx * TILE_SIZE + TILE_SIZE / 2;
    const cy = overrideTile.ty * TILE_SIZE + TILE_SIZE / 2;
    if (isFishableTileAt(sim, overrideTile.tx, overrideTile.ty) && Math.hypot(cx - p.x, cy - p.y) <= 58) {
      bobberX = cx;
      bobberY = cy;
    }
  }

  if (bobberX === null || bobberY === null) {
    for (let d = 18; d <= 46; d += 6) {
      const cx = p.x + Math.cos(p.facingAngle) * d;
      const cy = p.y + Math.sin(p.facingAngle) * d;
      const tx = Math.floor(cx / TILE_SIZE);
      const ty = Math.floor(cy / TILE_SIZE);
      if (isFishableTileAt(sim, tx, ty)) {
        bobberX = cx;
        bobberY = cy;
        break;
      }
    }
  }

  if (bobberX === null || bobberY === null) {
    spawnCallout(sim, p.x, p.y - 16, 'Busca agua', '#b8e8ff');
    return false;
  }

  p.facingAngle = Math.atan2(bobberY - p.y, bobberX - p.x);
  sim.fishing = {
    active: true,
    bobberX,
    bobberY,
    timer: 1.5 + Math.random() * 1.8,
    biteWindow: 0,
  };
  spawnParticleBurst(sim, bobberX, bobberY, 6, '#9ef0ff', 'spark');
  if (events) events.fishCast = true;
  return true;
}

export function seedInitialWildlifeAroundPlayer(sim: GameSimulation): void {
  if (sim.activeZone !== 'surface') return;
  for (let i = 0; i < 6; i++) {
    trySpawnAnimalNearPlayer(sim, 88, 175);
  }
  for (let i = 0; i < 12; i++) {
    trySpawnMicroCritterNearPlayer(sim, 36, 185);
  }
}

function insertItemIntoPetBags(bagSlots: Array<InventorySlot | null>, itemId: ItemId, count: number): number {
  if (bagSlots.length === 0 || count <= 0) return 0;
  const maxStack = ITEM_DEFINITIONS[itemId].maxStack;
  let remaining = count;
  for (let i = 0; i < bagSlots.length && remaining > 0; i++) {
    const slot = bagSlots[i];
    if (slot && slot.itemId === itemId && slot.count < maxStack) {
      const add = Math.min(remaining, maxStack - slot.count);
      slot.count += add;
      remaining -= add;
    }
  }
  for (let i = 0; i < bagSlots.length && remaining > 0; i++) {
    if (!bagSlots[i]) {
      const add = Math.min(remaining, maxStack);
      bagSlots[i] = { itemId, count: add };
      remaining -= add;
    }
  }
  return count - remaining;
}

const PET_FOLLOW_OFFSETS = [
  { x: -22, y: 12 },
  { x: 22, y: 12 },
  { x: -20, y: -14 },
  { x: 20, y: -14 },
];

function stepPets(sim: GameSimulation, dt: number, events: SimulationAudioEvents): void {
  if (sim.pets.length === 0) return;
  const p = sim.player;
  const attachedWbSlots = getAttachedWheelbarrow(sim)?.slots ?? [];
  let activeFollowIdx = 0;

  for (let i = 0; i < sim.pets.length; i++) {
    const pet = sim.pets[i];
    if (pet.hitFlash > 0) pet.hitFlash = Math.max(0, pet.hitFlash - dt);
    if (pet.invulnTimer > 0) pet.invulnTimer = Math.max(0, pet.invulnTimer - dt);
    if (pet.attackCooldown > 0) pet.attackCooldown = Math.max(0, pet.attackCooldown - dt);
    if (pet.lungeTimer > 0) pet.lungeTimer = Math.max(0, pet.lungeTimer - dt);

    if (pet.mode === 'home') {
      pet.knockedOutTimer = 0;
      if (pet.hp < pet.maxHp) {
        pet.hp = Math.min(pet.maxHp, pet.hp + 2.5 * dt);
      }
      continue;
    }

    if (pet.zone !== sim.activeZone) {
      continue;
    }

    const followSlot = pet.mode === 'active' ? activeFollowIdx++ : 0;
    const spec = PET_SPECS[pet.kind];

    if (pet.knockedOutTimer > 0) {
      pet.knockedOutTimer = Math.max(0, pet.knockedOutTimer - dt);
      if (pet.knockedOutTimer <= 0) {
        pet.hp = Math.max(1, Math.round(pet.maxHp * 0.6));
        spawnParticleBurst(sim, pet.x, pet.y - 4, 8, '#a6ffd2', 'spark');
        spawnCallout(sim, pet.x, pet.y - 12, `¡${pet.name} listo!`, '#b8ffe0');
      }
      if (pet.mode === 'active') {
        const off = PET_FOLLOW_OFFSETS[followSlot % PET_FOLLOW_OFFSETS.length];
        const tx = p.x + off.x;
        const ty = p.y + off.y;
        const dist = Math.hypot(tx - pet.x, ty - pet.y);
        if (dist > 260) {
          placePetNearPlayer(sim, pet, followSlot);
        } else if (dist > 14) {
          const ang = Math.atan2(ty - pet.y, tx - pet.x);
          const spd = spec.moveSpeed * 0.65;
          pet.vx = Math.cos(ang) * spd;
          pet.vy = Math.sin(ang) * spd;
          pet.facingAngle = ang;
          const nx = pet.x + pet.vx * dt;
          const ny = pet.y + pet.vy * dt;
          if (!isSimPointBlocked(sim, nx, pet.y)) pet.x = nx;
          if (!isSimPointBlocked(sim, pet.x, ny)) pet.y = ny;
          pet.walkCycle += spd * dt * 0.42;
        }
      }
      continue;
    }

    // Chicken periodic egg laying
    if (pet.kind === 'chicken') {
      pet.eggTimer -= dt;
      if (pet.eggTimer <= 0) {
        pet.eggTimer = 48;
        const stored = insertItemIntoPetBags(pet.bagSlots, 'egg', 1);
        if (stored <= 0) {
          spawnWorldDrop(sim, pet.x, pet.y + 2, 'egg', 1, 0.35);
        } else {
          discoverItem(sim, 'egg', events);
        }
        events.eggLaid = true;
        spawnCallout(sim, pet.x, pet.y - 12, '+1 Huevo', '#fff2b8');
      }
    }

    // Gentle out-of-combat self-regen
    if (pet.hp < pet.maxHp && pet.attackCooldown <= 0) {
      pet.hp = Math.min(pet.maxHp, pet.hp + 0.8 * dt);
    }

    // Check combat engagement
    let desiredX = pet.mode === 'active'
      ? p.x + PET_FOLLOW_OFFSETS[followSlot % PET_FOLLOW_OFFSETS.length].x
      : pet.homeX;
    let desiredY = pet.mode === 'active'
      ? p.y + PET_FOLLOW_OFFSETS[followSlot % PET_FOLLOW_OFFSETS.length].y
      : pet.homeY;
    let moveSpeed = spec.moveSpeed;
    let deadzone = 12;

    const anchorX = pet.mode === 'active' ? p.x : pet.homeX;
    const anchorY = pet.mode === 'active' ? p.y : pet.homeY;
    const combatRadius = pet.mode === 'active' ? 155 : 95;
    const targetMonster = spec.attackDamage > 0
      ? findBestPetTargetMonster(pet, sim.monsters, anchorX, anchorY, combatRadius)
      : null;

    if (targetMonster) {
      desiredX = targetMonster.x;
      desiredY = targetMonster.y;
      moveSpeed = spec.moveSpeed * 1.15;
      deadzone = 14;
      const distToMonster = Math.hypot(targetMonster.x - pet.x, targetMonster.y - pet.y);
      if (distToMonster <= 21 && pet.attackCooldown <= 0) {
        pet.attackCooldown = spec.attackCooldown;
        pet.lungeTimer = 0.16;
        pet.hopVz = 38;
        const ang = Math.atan2(targetMonster.y - pet.y, targetMonster.x - pet.x);
        pet.facingAngle = ang;
        pet.vx = Math.cos(ang) * 75;
        pet.vy = Math.sin(ang) * 75;
        applyMonsterDamage(sim, targetMonster, spec.attackDamage, ang, spec.knockback, events, {
          fromPet: true,
          stunDuration: spec.stunDuration,
          poisonDuration: spec.poisonDuration,
        });
      }
    } else if (spec.pickupRadius > 0 && pet.mode === 'active') {
      const targetDrop = findBestPetTargetDrop(pet, sim.drops, p.x, p.y, spec.pickupRadius);
      if (targetDrop) {
        desiredX = targetDrop.x;
        desiredY = targetDrop.y;
        moveSpeed = spec.moveSpeed * 1.18;
        deadzone = 8;
        const distToDrop = Math.hypot(targetDrop.x - pet.x, targetDrop.y - pet.y);
        if (distToDrop <= 18) {
          let picked = addItemToInventory(
            p.hotbar,
            p.backpack,
            targetDrop.itemId,
            targetDrop.count,
            attachedWbSlots,
          );
          if (picked < targetDrop.count) {
            picked += insertItemIntoPetBags(pet.bagSlots, targetDrop.itemId, targetDrop.count - picked);
          }
          if (picked > 0) {
            events.itemPicked = true;
            discoverItem(sim, targetDrop.itemId, events);
            spawnCallout(
              sim,
              targetDrop.x,
              targetDrop.y - 10,
              `+${picked} ${ITEM_DEFINITIONS[targetDrop.itemId].shortName}`,
              '#d4f2ff',
            );
            targetDrop.count -= picked;
            if (targetDrop.count <= 0) targetDrop.active = false;
          }
        }
      }
    }

    // Combat pets (and attacking owl) can receive contact hits from adjacent monsters
    if (spec.attackDamage > 0 && pet.invulnTimer <= 0) {
      for (const m of sim.monsters) {
        if (!m.active || m.dyingTimer > 0 || m.hp <= 0) continue;
        const mSpec = MONSTER_SPECS[m.kind];
        if (Math.hypot(m.x - pet.x, m.y - pet.y) <= mSpec.hitRadius + 5) {
          const hitDmg = Math.max(2, Math.round(mSpec.baseDamage * m.damageScale * 0.7));
          pet.hp -= hitDmg;
          pet.invulnTimer = 0.75;
          pet.hitFlash = 0.16;
          const ha = Math.atan2(pet.y - m.y, pet.x - m.x);
          pet.vx = Math.cos(ha) * 90;
          pet.vy = Math.sin(ha) * 90;
          events.petHurt = true;
          spawnParticleBurst(sim, pet.x, pet.y - 3, 5, '#ff8e8e', 'spark');
          spawnCallout(sim, pet.x, pet.y - 12, `-${hitDmg}`, '#ff9494');
          if (pet.hp <= 0) {
            pet.hp = 0;
            pet.knockedOutTimer = 18;
            spawnCallout(sim, pet.x, pet.y - 16, `${pet.name} aturdido`, '#ffb899');
          }
          break;
        }
      }
    }

    // Steering & physics integration
    const dx = desiredX - pet.x;
    const dy = desiredY - pet.y;
    const dist = Math.hypot(dx, dy);

    if (pet.mode === 'active' && !targetMonster && dist > 260) {
      placePetNearPlayer(sim, pet, followSlot);
    } else if (dist > deadzone && pet.lungeTimer <= 0) {
      const ang = Math.atan2(dy, dx);
      const scale = Math.min(1, (dist - deadzone) / 14);
      const targetVx = Math.cos(ang) * moveSpeed * Math.max(0.45, scale);
      const targetVy = Math.sin(ang) * moveSpeed * Math.max(0.45, scale);
      pet.vx += (targetVx - pet.vx) * Math.min(1, dt * 11);
      pet.vy += (targetVy - pet.vy) * Math.min(1, dt * 11);
      pet.facingAngle = ang;
    } else {
      pet.vx *= Math.pow(0.05, dt);
      pet.vy *= Math.pow(0.05, dt);
      if (targetMonster) {
        pet.facingAngle = Math.atan2(targetMonster.y - pet.y, targetMonster.x - pet.x);
      }
    }

    const nextX = pet.x + pet.vx * dt;
    if (!isSimPointBlocked(sim, nextX, pet.y)) {
      pet.x = nextX;
    } else {
      pet.vx = 0;
    }
    const nextY = pet.y + pet.vy * dt;
    if (!isSimPointBlocked(sim, pet.x, nextY)) {
      pet.y = nextY;
    } else {
      pet.vy = 0;
    }

    const spd = Math.hypot(pet.vx, pet.vy);
    if (spd > 3) {
      pet.walkCycle += spd * dt * 0.42;
      if ((pet.kind === 'frog' || pet.kind === 'rabbit') && pet.hopZ <= 0.05 && spd > 14) {
        pet.hopVz = 44;
      }
    }
    pet.tailPhase += dt * (spd > 8 ? 7.5 : 3.2);
    if (pet.hopZ > 0 || pet.hopVz > 0) {
      pet.hopVz -= 190 * dt;
      pet.hopZ += pet.hopVz * dt;
      if (pet.hopZ < 0) {
        pet.hopZ = 0;
        pet.hopVz = 0;
      }
    }
  }
}

export function stepSimulation(
  sim: GameSimulation,
  rawDt: number,
  input: InputState,
  ambientOnly = false,
): SimulationAudioEvents {
  const dt = Math.min(Math.max(rawDt, 0), 0.05);
  sim.time += dt;
  if (sim.sleepTransitionTimer > 0) {
    const prevSleep = sim.sleepTransitionTimer;
    sim.sleepTransitionTimer = Math.max(0, sim.sleepTransitionTimer - dt);
    if (prevSleep > 0.68 && sim.sleepTransitionTimer <= 0.68 && sim.sleepWakeCallout) {
      spawnParticleBurst(sim, sim.player.x, sim.player.y - 6, 12, '#ffe899', 'spark');
      spawnCallout(sim, sim.player.x, sim.player.y - 18, sim.sleepWakeCallout, '#fff4b3');
      sim.sleepWakeCallout = null;
    }
    if (sim.sleepTransitionTimer > 0.35) {
      input = { moveX: 0, moveY: 0, actionHeld: false, actionJustPressed: false };
    }
  } else {
    const prevProgress = sim.dayProgress;
    sim.dayProgress = (sim.dayProgress + dt / FULL_DAY_SECONDS) % 1;
    if (sim.dayProgress < prevProgress && !ambientOnly) {
      sim.dayNumber += 1;
      advanceFarmCropsForNewDay(sim);
    }
  }

  const events: SimulationAudioEvents = {
    startedSwing: false,
    grassCutCount: 0,
    treeHit: false,
    treeFelled: false,
    stoneHit: false,
    stoneMined: false,
    placedStructure: false,
    ateFood: false,
    monsterHit: false,
    monsterKilled: false,
    playerHurt: false,
    itemPicked: false,
    stepped: false,
    animalHit: false,
    animalKilled: false,
    sheepSheared: false,
    birdStartled: false,
    eggLaid: false,
    fishCast: false,
    fishBite: false,
    fishCaught: false,
    foxGuided: false,
    honeyHarvested: false,
    dashed: false,
    recipeUnlocked: false,
    buffApplied: false,
    bossSummonStart: false,
    bossAwakened: false,
    bossFlashTelegraph: false,
    bossSlam: false,
    bossDefeated: false,
    starvePulse: false,
    petTameStep: false,
    petTamed: false,
    petHurt: false,
    hitComboCount: 0,
    pickupComboCount: 0,
  };

  if (sim.pendingRecipeUnlockSound) {
    events.recipeUnlocked = true;
    sim.pendingRecipeUnlockSound = false;
  }
  if (sim.pendingBossSummonSound) {
    events.bossSummonStart = true;
    sim.pendingBossSummonSound = false;
  }
  if (sim.screenShakeTimer > 0) {
    sim.screenShakeTimer = Math.max(0, sim.screenShakeTimer - dt);
  }
  if (sim.recentRecipeUnlock) {
    sim.recentRecipeUnlock.timer -= dt;
    if (sim.recentRecipeUnlock.timer <= 0) {
      sim.recentRecipeUnlock = null;
    }
  }
  if (sim.pickupComboTimer > 0) {
    sim.pickupComboTimer = Math.max(0, sim.pickupComboTimer - dt);
    if (sim.pickupComboTimer === 0) sim.pickupComboCount = 0;
  }
  if (sim.hitComboTimer > 0) {
    sim.hitComboTimer = Math.max(0, sim.hitComboTimer - dt);
    if (sim.hitComboTimer === 0) sim.hitComboCount = 0;
  }
  for (const g of sim.dashAfterimages) {
    if (!g.active) continue;
    g.life -= dt;
    if (g.life <= 0) g.active = false;
  }
  if (sim.player.hitFlash > 0) {
    sim.player.hitFlash = Math.max(0, sim.player.hitFlash - dt);
  }

  for (const pol of sim.ambientPollen) {
    const windSpeed = sim.weather === 'breeze' || sim.weather === 'rain' ? 1.85 : 1;
    pol.x = (pol.x + pol.speedX * windSpeed * dt + WORLD_WIDTH) % WORLD_WIDTH;
    pol.y = (pol.y + (pol.speedY + Math.sin(sim.time * 1.4 + pol.phase) * 2.5) * dt + WORLD_HEIGHT) % WORLD_HEIGHT;
  }

  // Campfire embers
  sim.emberAccum += dt;
  if (sim.emberAccum >= 0.28) {
    sim.emberAccum = 0;
    forEachStructureNear(sim, sim.player.x, sim.player.y, 280, (st) => {
      if (st.kind === 'campfire' && Math.hypot(st.x - sim.player.x, st.y - sim.player.y) < 280) {
        spawnParticleBurst(sim, st.x, st.y - 2, 1, '#ff9c3b', 'ember');
      }
    });
  }

  // Update world regrow, tuft bending & flashes using chunk-indexed tile range (zero tileKey allocations)
  const ptx = Math.floor(sim.player.x / TILE_SIZE);
  const pty = Math.floor(sim.player.y / TILE_SIZE);
  const simMinTx = ptx - 32;
  const simMaxTx = ptx + 32;
  const simMinTy = pty - 20;
  const simMaxTy = pty + 20;

  forEachTileMapInRange(sim.tuftsByTile, simMinTx, simMinTy, simMaxTx, simMaxTy, (tufts) => {
    const first = tufts[0];
    if (!first || Math.abs(first.tx - ptx) > 32 || Math.abs(first.ty - pty) > 20) return;
    const tx = first.tx;
    const ty = first.ty;
    const nearPlayer = !ambientOnly && Math.abs(tx - ptx) <= 2 && Math.abs(ty - pty) <= 2;
    for (let i = 0; i < tufts.length; i++) {
      const tuft = tufts[i];
      if (tuft.isCut) {
        if (tuft.regrowTimer > 0) {
          tuft.regrowTimer -= dt;
        }
        if (tuft.regrowTimer <= 0) {
          const existingGround = tileMapGet(sim.groundByTile, tx, ty);
          if (
            !getStructureAtSimTile(sim, tx, ty) &&
            !tileMapHas(sim.floorsByTile, tx, ty) &&
            !tileMapHas(sim.farmPlotsByTile, tx, ty) &&
            (!existingGround || existingGround.kind === 'cleared_meadow')
          ) {
            tuft.isCut = false;
            tuft.hp = tuft.maxHp;
          }
        }
      } else {
        if (
          nearPlayer &&
          Math.abs(sim.player.x - tuft.x) < 10 &&
          Math.abs(sim.player.y - tuft.y) < 10 &&
          Math.hypot(sim.player.x - tuft.x, sim.player.y - tuft.y) < 10
        ) {
          tuft.bendVx += sim.player.vx * 0.35 * dt * 10;
          tuft.bendVy += sim.player.vy * 0.35 * dt * 10;
        }
        if (tuft.bendX !== 0 || tuft.bendY !== 0 || tuft.bendVx !== 0 || tuft.bendVy !== 0) {
          const fx = -tuft.bendX * 26 - tuft.bendVx * 6.5;
          const fy = -tuft.bendY * 26 - tuft.bendVy * 6.5;
          tuft.bendVx += fx * dt;
          tuft.bendVy += fy * dt;
          tuft.bendX = Math.max(-1, Math.min(1, tuft.bendX + tuft.bendVx * dt));
          tuft.bendY = Math.max(-1, Math.min(1, tuft.bendY + tuft.bendVy * dt));
          if (
            Math.abs(tuft.bendX) < 0.002 &&
            Math.abs(tuft.bendY) < 0.002 &&
            Math.abs(tuft.bendVx) < 0.01 &&
            Math.abs(tuft.bendVy) < 0.01
          ) {
            tuft.bendX = 0;
            tuft.bendY = 0;
            tuft.bendVx = 0;
            tuft.bendVy = 0;
          }
        }
      }
    }
  });

  forEachTileMapInRange(sim.treesByTile, simMinTx, simMinTy, simMaxTx, simMaxTy, (tree) => {
    if (!tree || Math.abs(tree.tx - ptx) > 32 || Math.abs(tree.ty - pty) > 20) return;
    if (tree.shakeTimer > 0) tree.shakeTimer = Math.max(0, tree.shakeTimer - dt);
    if (tree.hitFlash > 0) tree.hitFlash = Math.max(0, tree.hitFlash - dt);
    if (tree.chopped) {
      tree.regrowTimer -= dt;
      if (tree.regrowTimer <= 0) {
        if (
          !getStructureAtSimTile(sim, tree.tx, tree.ty) &&
          !tileMapHas(sim.floorsByTile, tree.tx, tree.ty) &&
          !tileMapHas(sim.farmPlotsByTile, tree.tx, tree.ty) &&
          !tileMapHas(sim.groundByTile, tree.tx, tree.ty)
        ) {
          tree.chopped = false;
          tree.hp = tree.maxHp;
        }
      }
    }
  });

  forEachTileMapInRange(sim.stonesByTile, simMinTx, simMinTy, simMaxTx, simMaxTy, (stone) => {
    if (!stone || Math.abs(stone.tx - ptx) > 32 || Math.abs(stone.ty - pty) > 20) return;
    if (stone.hitFlash > 0) stone.hitFlash = Math.max(0, stone.hitFlash - dt);
    if (stone.depleted && sim.activeZone === 'surface') {
      stone.regrowTimer -= dt;
      if (stone.regrowTimer <= 0) {
        if (
          !getStructureAtSimTile(sim, stone.tx, stone.ty) &&
          !tileMapHas(sim.floorsByTile, stone.tx, stone.ty) &&
          !tileMapHas(sim.farmPlotsByTile, stone.tx, stone.ty) &&
          !tileMapHas(sim.groundByTile, stone.tx, stone.ty)
        ) {
          stone.depleted = false;
          stone.hp = stone.maxHp;
        }
      }
    }
  });

  if (sim.activeZone === 'mine' && sim.flashingSoftRocks && sim.flashingSoftRocks.size > 0) {
    for (const soft of sim.flashingSoftRocks) {
      soft.hitFlash = Math.max(0, soft.hitFlash - dt);
      if (soft.hitFlash <= 0) {
        sim.flashingSoftRocks.delete(soft);
      }
    }
  }

  forEachTileMapInRange(sim.structuresByTile, simMinTx, simMinTy, simMaxTx, simMaxTy, (st) => {
    if (st.hitFlash > 0 && Math.abs(st.tx - ptx) <= 32 && Math.abs(st.ty - pty) <= 20) {
      st.hitFlash = Math.max(0, st.hitFlash - dt);
    }
  });

  for (const pt of sim.particles) {
    if (!pt.active) continue;
    pt.life -= dt;
    if (pt.life <= 0) {
      pt.active = false;
      continue;
    }
    if (!pt.grounded) {
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vx *= Math.pow(0.25, dt);
      pt.vy *= Math.pow(0.25, dt);
      if (pt.kind === 'ember') {
        pt.z += pt.vz * dt;
      } else {
        pt.vz -= 130 * dt;
        pt.z += pt.vz * dt;
        if (pt.z <= 0) {
          pt.z = 0;
          pt.vx = 0;
          pt.vy = 0;
          pt.vz = 0;
          pt.grounded = true;
        }
      }
    }
  }

  if (ambientOnly || sim.gameOver) {
    const targetCamX = sim.player.x - WORLD_WIDTH / 2;
    const targetCamY = sim.player.y - 38 - WORLD_HEIGHT / 2;
    const ambientCamAlpha = 1 - Math.exp(-6 * dt);
    sim.cameraX += (targetCamX - sim.cameraX) * ambientCamAlpha;
    sim.cameraY += (targetCamY - sim.cameraY) * ambientCamAlpha;
    return events;
  }

  // Hit-stop: pause gameplay physics & AI briefly (30–45ms) on weighty impacts while flashes & shake keep rendering
  if (sim.hitStopTimer > 0) {
    sim.hitStopTimer = Math.max(0, sim.hitStopTimer - dt);
    return events;
  }

  if (sim.bossSummon && sim.activeZone === 'surface') {
    sim.bossSummon.timer -= dt;
    if (Math.random() < dt * 18) {
      spawnParticleBurst(
        sim,
        sim.bossSummon.x + (Math.random() - 0.5) * 18,
        sim.bossSummon.y - 4,
        1,
        Math.random() < 0.5 ? '#8bf5ff' : '#ffe878',
        'spark',
      );
    }
    if (sim.bossSummon.timer <= 0) {
      const { x, y } = sim.bossSummon;
      sim.bossSummon = null;
      spawnFlashSentinel(sim, x, y, events);
    }
  }

  const p = sim.player;
  for (const s of p.hotbar) {
    if (s && !sim.discoveredItems.has(s.itemId)) discoverItem(sim, s.itemId, events);
  }
  for (const s of p.backpack) {
    if (s && !sim.discoveredItems.has(s.itemId)) discoverItem(sim, s.itemId, events);
  }
  if (p.invulnTimer > 0) p.invulnTimer = Math.max(0, p.invulnTimer - dt);
  if (p.dashCooldown > 0) p.dashCooldown = Math.max(0, p.dashCooldown - dt);
  if (p.slowTimer > 0) p.slowTimer = Math.max(0, p.slowTimer - dt);

  syncPlayerMaxHp(sim);
  const accBonuses = computeTotalGearBonuses(p.equipment, p.accessories);

  for (let i = p.activeBuffs.length - 1; i >= 0; i--) {
    const b = p.activeBuffs[i];
    b.remaining -= dt;
    if (b.kind === 'regen' && p.hp > 0 && p.hp < p.maxHp) {
      p.hp = Math.min(p.maxHp, p.hp + b.power * dt);
    }
    if (b.remaining <= 0) {
      p.activeBuffs.splice(i, 1);
    }
  }

  const petBonuses = computeActivePetBonuses(sim.pets, sim.activeZone);
  if (accBonuses.passiveRegen + petBonuses.passiveRegen > 0 && p.hp > 0 && p.hp < p.maxHp) {
    p.hp = Math.min(p.maxHp, p.hp + (accBonuses.passiveRegen + petBonuses.passiveRegen) * dt);
  }
  if (p.mana < p.maxMana) {
    p.mana = Math.min(p.maxMana, p.mana + (4.5 + accBonuses.manaRegenBonus) * dt);
  }

  const movingMag = Math.hypot(input.moveX, input.moveY);
  const drainRate = (movingMag > 0.15 ? 0.34 : 0.16) * accBonuses.hungerDrainMult;
  p.hunger = Math.max(0, p.hunger - drainRate * dt);
  if (p.hunger <= 0) {
    p.hp = Math.max(0, p.hp - 1.8 * dt);
    if (p.hp > 0) {
      sim.starveCueTimer -= dt;
      if (sim.starveCueTimer <= 0) {
        sim.starveCueTimer = 1.45;
        events.starvePulse = true;
        triggerScreenShake(sim, 0.35, 0.08);
        spawnParticleBurst(sim, p.x, p.y - 6, 3, '#ff6b4a', 'spark');
      }
    }
  } else {
    sim.starveCueTimer = 0;
    if (p.hp < p.maxHp && (p.hunger >= 72 || isNearStation(sim, 'campfire'))) {
      p.hp = Math.min(p.maxHp, p.hp + 1.4 * dt);
    }
  }
  if (p.hp <= 0) {
    p.hp = 0;
    sim.gameOver = true;
    return events;
  }

  const normX = movingMag > 1 ? input.moveX / movingMag : input.moveX;
  const normY = movingMag > 1 ? input.moveY / movingMag : input.moveY;

  if (p.dashTimer <= 0) {
    if (
      typeof input.aimAngle === 'number' &&
      Number.isFinite(input.aimAngle) &&
      (p.swingPhase === 'idle' || p.swingPhase === 'windup' || input.actionHeld)
    ) {
      p.facingAngle = input.aimAngle;
    } else if (movingMag > 0.04 && p.swingPhase === 'idle') {
      p.facingAngle = Math.atan2(normY, normX);
    }
  }

  // Trigger Dash / Esquiva
  if (input.dashJustPressed && p.dashCooldown <= 0 && p.dashTimer <= 0) {
    const dirX = movingMag > 0.12 ? normX / Math.max(0.001, Math.min(1, movingMag)) : Math.cos(p.facingAngle);
    const dirY = movingMag > 0.12 ? normY / Math.max(0.001, Math.min(1, movingMag)) : Math.sin(p.facingAngle);
    const len = Math.hypot(dirX, dirY) || 1;
    p.dashDirX = dirX / len;
    p.dashDirY = dirY / len;
    p.facingAngle = Math.atan2(p.dashDirY, p.dashDirX);
    p.dashTimer = p.dashDuration;
    p.dashCooldown = 0.85 * accBonuses.dashCooldownMult;
    p.invulnTimer = Math.max(p.invulnTimer, 0.24);
    p.slowTimer = 0;
    p.squashX = 1.24;
    p.squashY = 0.78;
    sim.dashTrailAccum = 0;
    const g = sim.dashAfterimages[sim.dashAfterimageCursor];
    sim.dashAfterimageCursor = (sim.dashAfterimageCursor + 1) % sim.dashAfterimages.length;
    g.active = true;
    g.x = p.x;
    g.y = p.y;
    g.facingAngle = p.facingAngle;
    g.life = 0.18;
    g.maxLife = 0.18;
    events.dashed = true;
    spawnParticleBurst(sim, p.x, p.y + 2, 7, '#e8dec1', 'dust');
  }

  // Handle Active Hotbar Item Action!
  const selectedSlot = p.hotbar[p.activeHotbarIndex];
  const selectedDef = selectedSlot ? ITEM_DEFINITIONS[selectedSlot.itemId] : null;

  const consumeOneBuildItem = (itemId: ItemId): boolean => {
    const curSlot = p.hotbar[p.activeHotbarIndex];
    const wbSlots = getAttachedWheelbarrow(sim)?.slots ?? [];
    if (curSlot && curSlot.itemId === itemId && curSlot.count > 0) {
      curSlot.count -= 1;
      if (curSlot.count <= 0) {
        p.hotbar[p.activeHotbarIndex] = null;
        // Auto-restock depleted hotbar slot from backpack or attached wheelbarrow
        let refilled = false;
        for (let bi = 0; bi < p.backpack.length; bi++) {
          const bSlot = p.backpack[bi];
          if (bSlot && bSlot.itemId === itemId && bSlot.count > 0) {
            p.hotbar[p.activeHotbarIndex] = bSlot;
            p.backpack[bi] = null;
            refilled = true;
            break;
          }
        }
        if (!refilled) {
          for (let wi = 0; wi < wbSlots.length; wi++) {
            const wSlot = wbSlots[wi];
            if (wSlot && wSlot.itemId === itemId && wSlot.count > 0) {
              p.hotbar[p.activeHotbarIndex] = wSlot;
              wbSlots[wi] = null;
              break;
            }
          }
        }
      }
      return true;
    }
    return consumeItemFromInventory(p.hotbar, p.backpack, itemId, 1, wbSlots);
  };

  const executeTileBuildAction = (
    tx: number,
    ty: number,
    itemId: ItemId,
    rotation: number,
  ): boolean => {
    const def = ITEM_DEFINITIONS[itemId];
    if (!def) return false;
    const key = tileKey(tx, ty);
    const rot = getEffectivePlacementRotation(sim, itemId, rotation);

    if (def.toolKind === 'hoe') {
      if (!tillTileWithHoe(sim, tx, ty)) return false;
      startToolSwing(sim, itemId);
      events.placedStructure = true;
      return true;
    }

    if (def.category === 'seed' && def.cropKind) {
      if (!consumeOneBuildItem(itemId)) return false;
      if (!plantSeedOnTile(sim, tx, ty, def.cropKind)) {
        addItemToInventory(p.hotbar, p.backpack, itemId, 1, getAttachedWheelbarrow(sim)?.slots ?? []);
        return false;
      }
      events.placedStructure = true;
      return true;
    }

    if (def.groundKind) {
      if (def.groundKind === 'restore_grass') {
        const existingGround = sim.groundByTile.get(key);
        if (!existingGround || existingGround.kind === 'cleared_meadow') return false;
        if (!consumeOneBuildItem(itemId)) return false;
        const tInfo = getTileInfo(tx, ty, sim.worldSeed, sim.worldGenConfig);
        if (isProceduralStonePatch(getSurfaceGroundPatchKind(tx, ty, sim.worldSeed, tInfo))) {
          sim.groundByTile.set(key, { tx, ty, kind: 'cleared_meadow' });
        } else {
          sim.groundByTile.delete(key);
        }
        const tufts = sim.tuftsByTile.get(key);
        if (tufts) {
          for (const t of tufts) {
            if (t.isCut) t.regrowTimer = Math.min(t.regrowTimer, 18);
          }
        }
        markTerrainTileWithNeighborsDirty(sim, tx, ty);
        events.placedStructure = true;
        spawnParticleBurst(sim, tx * TILE_SIZE + TILE_SIZE / 2, ty * TILE_SIZE + TILE_SIZE / 2, 6, '#6ea84b', 'dust');
        return true;
      }
      if (sim.groundByTile.get(key)?.kind === def.groundKind) return false;
      if (!consumeOneBuildItem(itemId)) return false;
      cutTuftsOnTileForGroundChange(sim, tx, ty);
      sim.groundByTile.set(key, { tx, ty, kind: def.groundKind });
      markTerrainTileWithNeighborsDirty(sim, tx, ty);
      events.placedStructure = true;
      spawnParticleBurst(sim, tx * TILE_SIZE + TILE_SIZE / 2, ty * TILE_SIZE + TILE_SIZE / 2, 6, '#b89462', 'dust');
      return true;
    }

    if (def.floorKind) {
      const prevFloor = sim.floorsByTile.get(key);
      if (prevFloor && prevFloor.kind === def.floorKind) return false;
      if (!consumeOneBuildItem(itemId)) return false;
      if (prevFloor) {
        const refundId = floorKindToItemId(prevFloor.kind);
        const wbSlots = getAttachedWheelbarrow(sim)?.slots ?? [];
        const refunded = addItemToInventory(p.hotbar, p.backpack, refundId, 1, wbSlots);
        if (refunded === 0) {
          spawnWorldDrop(sim, tx * TILE_SIZE + TILE_SIZE / 2, ty * TILE_SIZE + TILE_SIZE / 2, refundId, 1, 0.25);
        }
      }
      sim.floorsByTile.set(key, {
        tx,
        ty,
        kind: def.floorKind,
        hitFlash: 0,
      });
      markTerrainTileDirty(sim, tx, ty);
      events.placedStructure = true;
      spawnParticleBurst(sim, tx * TILE_SIZE + TILE_SIZE / 2, ty * TILE_SIZE + TILE_SIZE / 2, 6, '#e3c388', 'dust');
      return true;
    }

    if (itemId === 'wood_boat') {
      if (!consumeOneBuildItem(itemId)) return false;
      const wx = tx * TILE_SIZE + TILE_SIZE / 2;
      const wy = ty * TILE_SIZE + TILE_SIZE / 2;
      const boat: BoatEntity = {
        id: `boat_${sim.nextBoatId++}`,
        x: wx,
        y: wy,
        facingAngle: p.facingAngle,
        hitFlash: 0,
      };
      sim.boats.push(boat);
      events.placedStructure = true;
      spawnParticleBurst(sim, wx, wy, 8, '#9ceaff', 'spark');
      return true;
    }

    if (itemId === 'wheelbarrow') {
      if (!consumeOneBuildItem(itemId)) return false;
      const wx = tx * TILE_SIZE + TILE_SIZE / 2;
      const wy = ty * TILE_SIZE + TILE_SIZE / 2;
      const wb: WheelbarrowEntity = {
        id: `wb_${sim.nextWheelbarrowId++}`,
        x: wx,
        y: wy,
        facingAngle: p.facingAngle + Math.PI,
        slots: createEmptyWheelbarrowSlots(),
        hitFlash: 0,
      };
      sim.wheelbarrows.push(wb);
      events.placedStructure = true;
      spawnParticleBurst(sim, wx, wy, 8, '#e3c388', 'dust');
      return true;
    }

    if (def.placeKind) {
      if (!consumeOneBuildItem(itemId)) return false;
      const placeRot =
        isGateStructureKind(def.placeKind)
          ? resolveAutoGateRotation(sim, tx, ty, rot)
          : rot;
      const struct = createStructureEntity(tx, ty, def.placeKind, {
        rotation: placeRot,
        slotted: def.placeKind === 'monolith_pedestal' ? true : undefined,
      });
      sim.structuresByTile.set(key, struct);
      events.placedStructure = true;
      spawnParticleBurst(sim, struct.x, struct.y, 8, '#e3c388', 'dust');
      return true;
    }

    return false;
  };

  sim.buildHoldTimer = Math.max(0, sim.buildHoldTimer - dt);
  if (!input.actionHeld) {
    sim.lastHoldBuiltKey = null;
  }

  const selectedFp =
    selectedDef?.placeKind && selectedSlot
      ? getStructureFootprint(selectedDef.placeKind, getEffectivePlacementRotation(sim, selectedSlot.itemId))
      : { w: 1, h: 1 };
  const isRepeatableBuilder = Boolean(
    selectedDef &&
      selectedSlot &&
      (selectedDef.toolKind === 'hoe' ||
        selectedDef.category === 'seed' ||
        (selectedDef.category === 'placeable' &&
          selectedFp.w === 1 &&
          selectedFp.h === 1 &&
          selectedSlot.itemId !== 'wheelbarrow' &&
          selectedSlot.itemId !== 'wood_boat' &&
          !isGateStructureKind(selectedDef.placeKind))),
  );

  if (sim.buildMode && sim.buildEraseMode && (input.actionJustPressed || input.actionHeld)) {
    const eraseAct = resolveBuildEraseAction(sim, input.placeTile);
    if (p.swingPhase === 'idle') {
      if (eraseAct) {
        if (eraseAct.toolItemId) {
          startToolSwing(sim, eraseAct.toolItemId, { tx: eraseAct.tx, ty: eraseAct.ty });
          events.startedSwing = true;
        } else if (input.actionJustPressed) {
          spawnCallout(sim, p.x, p.y - 16, eraseAct.missingLabel, '#ffb3a3');
        }
      } else if (input.actionJustPressed) {
        const fallbackTool =
          findBestOwnedToolByKind(sim, 'pick') ??
          findBestOwnedToolByKind(sim, 'hammer') ??
          findBestOwnedToolByKind(sim, 'shovel');
        if (fallbackTool) {
          startToolSwing(sim, fallbackTool, input.placeTile ?? null);
          events.startedSwing = true;
        }
      }
    } else if (p.swingPhase === 'follow' || p.swingPhase === 'recover') {
      p.swingQueued = true;
      if (eraseAct) {
        p.swingTargetTile = { tx: eraseAct.tx, ty: eraseAct.ty };
      } else if (input.placeTile) {
        p.swingTargetTile = input.placeTile;
      }
    }
  } else if (input.actionJustPressed && selectedSlot?.itemId === 'flash_monolith' && p.swingPhase === 'idle') {
    const clickedPedestal = input.placeTile ? getStructureAtSimTile(sim, input.placeTile.tx, input.placeTile.ty) : null;
    const ped =
      clickedPedestal?.kind === 'monolith_pedestal' && Math.hypot(clickedPedestal.x - p.x, clickedPedestal.y - p.y) <= 64
        ? clickedPedestal
        : findNearestStructure(sim, ['monolith_pedestal'], 56);
    if (ped) {
      tryActivateBossPedestal(sim, ped);
    } else {
      spawnCallout(sim, p.x, p.y - 18, 'Úsalo en el Altar Circular en Ruinas', '#9ef7ff');
    }
  } else if (input.actionJustPressed && selectedSlot?.itemId === 'underworld_staff' && p.swingPhase === 'idle') {
    spawnParticleBurst(sim, p.x, p.y - 8, 6, '#e066ff', 'spark');
    spawnCallout(sim, p.x, p.y - 18, 'Su poder aguarda el umbral del Inframundo...', '#f2a6ff');
  } else if (input.actionJustPressed && selectedDef?.usableLoot && p.swingPhase === 'idle') {
    openTreasureCrateFromSlot(sim, 'hotbar', p.activeHotbarIndex, events);
  } else if (input.actionJustPressed && selectedDef?.category === 'food' && p.swingPhase === 'idle') {
    if (tryConsumeFoodFromSlot(sim, 'hotbar', p.activeHotbarIndex, events)) {
      events.ateFood = true;
    }
  } else if (input.actionJustPressed && selectedDef?.toolKind === 'rod' && p.swingPhase === 'idle') {
    tryCastOrReelFishingRod(sim, input.placeTile, events);
  } else if (input.actionJustPressed && selectedDef?.toolKind === 'hoe' && p.swingPhase === 'idle') {
    const target = getPlacementTarget(sim, input.placeTile, undefined, Boolean(input.touchSmart));
    p.facingAngle = Math.atan2(target.ty * TILE_SIZE + TILE_SIZE / 2 - p.y, target.tx * TILE_SIZE + TILE_SIZE / 2 - p.x);
    if (!target.inRange) {
      spawnCallout(sim, p.x, p.y - 16, 'Muy lejos', '#ffd6a3');
    } else if (target.valid && selectedSlot && executeTileBuildAction(target.tx, target.ty, selectedSlot.itemId, 0)) {
      sim.buildHoldTimer = 0.16;
      sim.lastHoldBuiltKey = tileKey(target.tx, target.ty);
    } else {
      startToolSwing(sim, selectedSlot?.itemId ?? null);
      events.startedSwing = true;
    }
  } else if (input.actionJustPressed && selectedDef?.category === 'seed' && p.swingPhase === 'idle') {
    const target = getPlacementTarget(sim, input.placeTile, undefined, Boolean(input.touchSmart));
    if (input.placeTile) {
      p.facingAngle = Math.atan2(target.ty * TILE_SIZE + TILE_SIZE / 2 - p.y, target.tx * TILE_SIZE + TILE_SIZE / 2 - p.x);
    }
    if (!target.inRange) {
      spawnCallout(sim, p.x, p.y - 16, 'Muy lejos', '#ffd6a3');
    } else if (target.valid && selectedDef.cropKind && selectedSlot) {
      if (executeTileBuildAction(target.tx, target.ty, selectedSlot.itemId, 0)) {
        sim.buildHoldTimer = 0.115;
        sim.lastHoldBuiltKey = tileKey(target.tx, target.ty);
      }
    } else {
      const plot = sim.farmPlotsByTile.get(tileKey(target.tx, target.ty));
      spawnCallout(sim, p.x, p.y - 16, plot ? 'Ocupado' : 'Ara primero', '#ffb3a3');
    }
  } else if (input.actionJustPressed && selectedDef?.category === 'placeable' && p.swingPhase === 'idle') {
    const rot = selectedSlot ? getEffectivePlacementRotation(sim, selectedSlot.itemId) : 0;
    const target = getPlacementTarget(sim, input.placeTile, rot, Boolean(input.touchSmart));
    if (input.placeTile) {
      p.facingAngle = Math.atan2((target.ty + target.h / 2) * TILE_SIZE - p.y, (target.tx + target.w / 2) * TILE_SIZE - p.x);
    }
    if (!target.inRange) {
      spawnCallout(sim, p.x, p.y - 16, 'Muy lejos', '#ffd6a3');
    } else if (target.valid && selectedSlot) {
      if (executeTileBuildAction(target.tx, target.ty, selectedSlot.itemId, rot)) {
        sim.buildHoldTimer = 0.115;
        sim.lastHoldBuiltKey = tileKey(target.tx, target.ty);
      }
    } else {
      spawnCallout(sim, p.x, p.y - 16, 'Bloqueado', '#ffb3a3');
    }
  } else if (input.actionHeld && isRepeatableBuilder && selectedSlot && p.swingPhase === 'idle') {
    const rot = getEffectivePlacementRotation(sim, selectedSlot.itemId);
    const target = getPlacementTarget(
      sim,
      input.placeTile,
      rot,
      Boolean(input.touchSmart || input.aimAngle !== undefined),
    );
    if (target.inRange && target.valid) {
      const tKey = tileKey(target.tx, target.ty);
      const movedToNewTile = tKey !== sim.lastHoldBuiltKey && sim.buildHoldTimer <= 0.05;
      if (sim.buildHoldTimer <= 0 || movedToNewTile) {
        p.facingAngle = Math.atan2(
          (target.ty + target.h / 2) * TILE_SIZE - p.y,
          (target.tx + target.w / 2) * TILE_SIZE - p.x,
        );
        if (executeTileBuildAction(target.tx, target.ty, selectedSlot.itemId, rot)) {
          sim.lastHoldBuiltKey = tKey;
          sim.buildHoldTimer = selectedDef?.toolKind === 'hoe' ? 0.16 : 0.115;
        }
      }
    }
  } else if (input.actionJustPressed && selectedSlot?.itemId === 'pet_treat' && p.swingPhase === 'idle') {
    const res = tryTameNearbyAnimal(sim, events);
    if (res === 'none') {
      spawnCallout(sim, p.x, p.y - 16, 'Acércate a un animal para domesticarlo', '#ffd4eb');
    }
  } else if (input.actionJustPressed && selectedSlot?.itemId === 'rope' && p.swingPhase === 'idle') {
    const tr = toggleRopeTetherNearby(sim);
    if (tr !== 'none') {
      events.tetherChanged = true;
    } else {
      spawnCallout(sim, p.x, p.y - 16, 'Acércate a estatua o animal', '#f5e7c4');
    }
  } else if (
    (input.actionJustPressed || input.actionHeld) &&
    selectedSlot?.itemId !== 'rope' &&
    (!selectedDef || selectedDef.category === 'tool' || selectedDef.category === 'weapon' || selectedDef.category === 'resource')
  ) {
    if (p.swingPhase === 'idle') {
      startToolSwing(sim, selectedSlot?.itemId ?? null, input.placeTile ?? null);
      events.startedSwing = true;
    } else if (p.swingPhase === 'follow' || p.swingPhase === 'recover') {
      p.swingQueued = true;
      if (input.placeTile) p.swingTargetTile = input.placeTile;
    }
  }

  // Guide-line Auto-Builder Queue (places queued blocks as player stands/walks into range)
  if (sim.buildQueueTimer > 0) {
    sim.buildQueueTimer = Math.max(0, sim.buildQueueTimer - dt);
  }
  if (
    sim.buildGuide.length > 0 &&
    sim.buildQueueTimer <= 0 &&
    !sim.inventoryOpen &&
    !sim.openChestKey &&
    !sim.openFurnaceKey &&
    !sim.openWorkbenchKey &&
    !sim.openGuideNpcId &&
    sim.openPrimordialStoneIndex === null
  ) {
    const ptx = Math.floor(p.x / TILE_SIZE);
    const pty = Math.floor(p.y / TILE_SIZE);
    const wbSlots = getAttachedWheelbarrow(sim)?.slots ?? [];
    for (let i = 0; i < sim.buildGuide.length; i++) {
      const g = sim.buildGuide[i];
      const gDef = ITEM_DEFINITIONS[g.itemId];
      if (!gDef) {
        sim.buildGuide.splice(i, 1);
        i--;
        continue;
      }
      const key = tileKey(g.tx, g.ty);
      // Remove if already fulfilled
      const alreadyDone =
        (gDef.floorKind && sim.floorsByTile.get(key)?.kind === gDef.floorKind) ||
        (gDef.groundKind === 'restore_grass' && !sim.groundByTile.has(key)) ||
        (gDef.groundKind && gDef.groundKind !== 'restore_grass' && sim.groundByTile.get(key)?.kind === gDef.groundKind) ||
        (gDef.placeKind && getStructureAtSimTile(sim, g.tx, g.ty)?.kind === gDef.placeKind) ||
        (gDef.toolKind === 'hoe' && sim.farmPlotsByTile.has(key));
      if (alreadyDone) {
        sim.buildGuide.splice(i, 1);
        i--;
        continue;
      }

      const check = isValidPlacementAtTile(sim, g.itemId, g.tx, g.ty, g.rotation);
      const cx = (g.tx + check.w / 2) * TILE_SIZE;
      const cy = (g.ty + check.h / 2) * TILE_SIZE;
      const dist = Math.hypot(cx - p.x, cy - p.y);
      if (dist > BUILD_RANGE_PX) continue;

      if (!check.valid) {
        // Keep queued if player is only momentarily standing on a blocking tile; discard if blocked by water/rock/other wall
        const playerBlocking =
          Boolean(gDef.blocksMovement) &&
          ptx >= g.tx &&
          ptx < g.tx + check.w &&
          pty >= g.ty &&
          pty < g.ty + check.h;
        if (!playerBlocking) {
          sim.buildGuide.splice(i, 1);
          i--;
        }
        continue;
      }

      const hasStock =
        gDef.toolKind === 'hoe' ||
        countItemInInventory(p.hotbar, p.backpack, g.itemId, wbSlots) >= 1;
      if (!hasStock) continue;

      if (executeTileBuildAction(g.tx, g.ty, g.itemId, g.rotation)) {
        sim.buildGuide.splice(i, 1);
        sim.buildQueueTimer = gDef.toolKind === 'hoe' ? 0.14 : 0.048;
        break;
      }
    }
  }

  // 4-phase Segmented Swing Progression
  const ratios = getActivePlayerSwingRatios(sim, p.swingItemId);
  const selectedToolKind = selectedDef?.toolKind;
  const isHoldGatherTool =
    selectedToolKind === 'pick' ||
    selectedToolKind === 'axe' ||
    selectedToolKind === 'shovel' ||
    selectedToolKind === 'hammer' ||
    selectedToolKind === 'scythe';
  const activeSwingToolKind = p.swingItemId ? ITEM_DEFINITIONS[p.swingItemId]?.toolKind : undefined;
  const isSwingWorkTool =
    activeSwingToolKind === 'pick' ||
    activeSwingToolKind === 'axe' ||
    activeSwingToolKind === 'shovel' ||
    activeSwingToolKind === 'hammer' ||
    activeSwingToolKind === 'hoe' ||
    activeSwingToolKind === 'scythe';

  const resolveChainSwing = (): { itemId: ItemId | null; target: { tx: number; ty: number } | null } | null => {
    if (sim.buildMode && sim.buildEraseMode) {
      const eraseNext = resolveBuildEraseAction(sim, input.placeTile ?? null);
      if (eraseNext?.toolItemId) {
        return { itemId: eraseNext.toolItemId, target: { tx: eraseNext.tx, ty: eraseNext.ty } };
      }
      return null;
    }
    return {
      itemId: selectedSlot?.itemId ?? null,
      target: p.swingQueued ? (input.placeTile ?? p.swingTargetTile ?? null) : (input.placeTile ?? null),
    };
  };

  if (p.swingPhase !== 'idle') {
    p.swingTimer += dt;
    if (p.swingPhase === 'windup') {
      if (p.swingTimer >= ratios.windup) {
        p.swingPhase = 'sweep';
        p.swingTimer = 0;
        p.swingPhaseDuration = ratios.sweep;
        const swingDef = p.swingItemId ? ITEM_DEFINITIONS[p.swingItemId] : null;
        if (swingDef?.toolKind === 'bow' || swingDef?.toolKind === 'staff') {
          p.vx += Math.cos(p.facingAngle) * 4;
          p.vy += Math.sin(p.facingAngle) * 4;
          fireRangedWeapon(sim, swingDef, events);
        } else if (!isSwingWorkTool) {
          const lunge = swingDef?.weaponStyle === 'spear' ? 24 : 16;
          p.vx += Math.cos(p.facingAngle) * lunge;
          p.vy += Math.sin(p.facingAngle) * lunge;
        }
      }
    } else if (p.swingPhase === 'sweep') {
      const progress = Math.min(1, p.swingTimer / ratios.sweep);
      performSwingSweep(sim, progress, events);
      if (p.swingTimer >= ratios.sweep) {
        performSwingSweep(sim, 1, events);
        p.swingPhase = 'follow';
        p.swingTimer = 0;
        p.swingPhaseDuration = ratios.follow;
      }
    } else if (p.swingPhase === 'follow') {
      if (p.swingTimer >= ratios.follow) {
        const eraseChaining = sim.buildMode && sim.buildEraseMode && (p.swingQueued || input.actionHeld);
        if (eraseChaining || ((p.swingQueued || input.actionHeld) && isHoldGatherTool)) {
          const next = resolveChainSwing();
          if (next) {
            if (typeof input.aimAngle === 'number' && Number.isFinite(input.aimAngle)) {
              p.facingAngle = input.aimAngle;
            }
            startToolSwing(sim, next.itemId, next.target);
            events.startedSwing = true;
          } else {
            p.swingPhase = 'recover';
            p.swingTimer = 0;
            p.swingPhaseDuration = ratios.recover;
          }
        } else {
          p.swingPhase = 'recover';
          p.swingTimer = 0;
          p.swingPhaseDuration = ratios.recover;
        }
      }
    } else if (p.swingPhase === 'recover') {
      if (p.swingTimer >= ratios.recover) {
        if (p.swingQueued || input.actionHeld) {
          const next = resolveChainSwing();
          if (next) {
            if (typeof input.aimAngle === 'number' && Number.isFinite(input.aimAngle)) {
              p.facingAngle = input.aimAngle;
            }
            startToolSwing(sim, next.itemId, next.target);
            events.startedSwing = true;
          } else {
            p.swingPhase = 'idle';
            p.swingTimer = 0;
            p.swingPhaseDuration = 0;
          }
        } else {
          p.swingPhase = 'idle';
          p.swingTimer = 0;
          p.swingPhaseDuration = 0;
        }
      }
    }
  }

  let ridingBoat =
    sim.activeZone === 'surface' && sim.ridingBoatId
      ? sim.boats.find((b) => b.id === sim.ridingBoatId) ?? null
      : null;
  if (sim.ridingBoatId && !ridingBoat) {
    sim.ridingBoatId = null;
  }
  const walkSpeed = (ridingBoat ? 96 : 76) * getSpeedMultiplier(sim);
  const swingScale =
    p.swingPhase === 'idle'
      ? 1
      : isSwingWorkTool
        ? p.swingPhase === 'windup'
          ? 0.82
          : p.swingPhase === 'sweep'
            ? 0.86
            : p.swingPhase === 'follow'
              ? 0.80
              : 0.90
        : p.swingPhase === 'windup'
          ? 0.6
          : p.swingPhase === 'sweep'
            ? 0.72
            : p.swingPhase === 'follow'
              ? 0.55
              : 0.8;

  if (p.dashTimer > 0) {
    p.dashTimer = Math.max(0, p.dashTimer - dt);
    const dashSpeed = 228;
    p.vx = p.dashDirX * dashSpeed;
    p.vy = p.dashDirY * dashSpeed;
    sim.dashTrailAccum += dt;
    if (sim.dashTrailAccum >= 0.032) {
      sim.dashTrailAccum = 0;
      const g = sim.dashAfterimages[sim.dashAfterimageCursor];
      sim.dashAfterimageCursor = (sim.dashAfterimageCursor + 1) % sim.dashAfterimages.length;
      g.active = true;
      g.x = p.x;
      g.y = p.y;
      g.facingAngle = p.facingAngle;
      g.life = 0.18;
      g.maxLife = 0.18;
    }
  } else {
    const targetVx = normX * walkSpeed * swingScale;
    const targetVy = normY * walkSpeed * swingScale;
    const accel = ridingBoat ? (movingMag > 0.1 ? 260 : 180) : movingMag > 0.1 ? 380 : 460;

    p.vx += Math.max(-accel * dt, Math.min(accel * dt, targetVx - p.vx));
    p.vy += Math.max(-accel * dt, Math.min(accel * dt, targetVy - p.vy));
  }

  const isNavBlocked = (cx: number, cy: number): boolean =>
    ridingBoat ? isSimBoatPointBlocked(sim, cx, cy) : isSimPointBlocked(sim, cx, cy);

  const prevX = p.x;
  const prevY = p.y;
  const camTrackStartX = p.x;
  const camTrackStartY = p.y;
  const camTrackZone = sim.activeZone;
  const nextX = p.x + p.vx * dt;
  if (!isNavBlocked(nextX, p.y)) {
    p.x = nextX;
  } else {
    let slid = false;
    if (Math.abs(p.vx) > Math.abs(p.vy) * 1.15 && Math.abs(p.vx) > 4) {
      const nudgeMag = Math.min(1.5, Math.max(0.55, Math.abs(nextX - p.x) * 1.25));
      for (let s = 1; s <= 4; s++) {
        const upFree = !isNavBlocked(nextX, p.y - s) && !isNavBlocked(p.x, p.y - s);
        const downFree = !isNavBlocked(nextX, p.y + s) && !isNavBlocked(p.x, p.y + s);
        if (upFree !== downFree) {
          p.y += upFree ? -Math.min(s, nudgeMag) : Math.min(s, nudgeMag);
          if (!isNavBlocked(nextX, p.y)) p.x = nextX;
          slid = true;
          break;
        }
      }
    }
    if (!slid) p.vx = 0;
  }
  const nextY = p.y + p.vy * dt;
  if (!isNavBlocked(p.x, nextY)) {
    p.y = nextY;
  } else {
    let slid = false;
    if (Math.abs(p.vy) > Math.abs(p.vx) * 1.15 && Math.abs(p.vy) > 4) {
      const nudgeMag = Math.min(1.5, Math.max(0.55, Math.abs(nextY - p.y) * 1.25));
      for (let s = 1; s <= 4; s++) {
        const leftFree = !isNavBlocked(p.x - s, nextY) && !isNavBlocked(p.x - s, p.y);
        const rightFree = !isNavBlocked(p.x + s, nextY) && !isNavBlocked(p.x + s, p.y);
        if (leftFree !== rightFree) {
          p.x += leftFree ? -Math.min(s, nudgeMag) : Math.min(s, nudgeMag);
          if (!isNavBlocked(p.x, nextY)) p.y = nextY;
          slid = true;
          break;
        }
      }
    }
    if (!slid) p.vy = 0;
  }

  const movedDist = Math.hypot(p.x - prevX, p.y - prevY);
  if (movedDist > 0.01) {
    p.walkDistance += movedDist;
    if (!ridingBoat) {
      sim.stepSoundAccum += movedDist;
      if (sim.stepSoundAccum >= 22) {
        sim.stepSoundAccum = 0;
        events.stepped = true;
      }
    }
  }

  for (const b of sim.boats) {
    if (b.hitFlash > 0) b.hitFlash = Math.max(0, b.hitFlash - dt);
  }
  if (ridingBoat) {
    ridingBoat.x = p.x;
    ridingBoat.y = p.y;
    if (movingMag > 0.1 || p.dashTimer > 0) {
      const diff = angleDiff(p.facingAngle, ridingBoat.facingAngle);
      ridingBoat.facingAngle += diff * Math.min(1, dt * 10);
      sim.boatWakeTimer -= dt;
      if (sim.boatWakeTimer <= 0) {
        sim.boatWakeTimer = p.dashTimer > 0 ? 0.05 : 0.14;
        const wakeX = ridingBoat.x - Math.cos(ridingBoat.facingAngle) * 7;
        const wakeY = ridingBoat.y - Math.sin(ridingBoat.facingAngle) * 7 + 2;
        spawnParticleBurst(sim, wakeX, wakeY, p.dashTimer > 0 ? 3 : 1, '#b8f4ff', 'spark');
      }
    } else {
      sim.boatWakeTimer = 0;
    }
  }

  p.squashX += (1 - p.squashX) * Math.min(1, dt * 14);
  p.squashY += (1 - p.squashY) * Math.min(1, dt * 14);

  // Update Wheelbarrows (towed cart follows smoothly behind player)
  for (const wb of sim.wheelbarrows) {
    if (wb.hitFlash > 0) wb.hitFlash = Math.max(0, wb.hitFlash - dt);
  }
  const towedWb = getAttachedWheelbarrow(sim);
  if (towedWb) {
    const dx = towedWb.x - p.x;
    const dy = towedWb.y - p.y;
    const dist = Math.hypot(dx, dy);
    const tether = 17;
    towedWb.facingAngle = Math.atan2(p.y - towedWb.y, p.x - towedWb.x);

    if (dist > tether) {
      const nx = p.x + (dx / Math.max(0.01, dist)) * tether;
      const ny = p.y + (dy / Math.max(0.01, dist)) * tether;
      const stepFactor = Math.min(1, dt * 14);
      const candX = towedWb.x + (nx - towedWb.x) * stepFactor;
      const candY = towedWb.y + (ny - towedWb.y) * stepFactor;
      if (!isSimPointBlocked(sim, candX, towedWb.y)) {
        towedWb.x = candX;
      }
      if (!isSimPointBlocked(sim, towedWb.x, candY)) {
        towedWb.y = candY;
      }
    }
    // If separated too far by obstacles, snap cleanly behind player if clear
    if (Math.hypot(towedWb.x - p.x, towedWb.y - p.y) > 46) {
      const fx = p.x - Math.cos(p.facingAngle) * tether;
      const fy = p.y - Math.sin(p.facingAngle) * tether;
      if (!isSimPointBlocked(sim, fx, fy)) {
        towedWb.x = fx;
        towedWb.y = fy;
      }
    }
  }

  ensureVisibleTiles(sim);

  if (sim.activeZone === 'surface') {
    const enterSite = getSiteReservationAt(
      Math.floor(p.x / TILE_SIZE),
      Math.floor(p.y / TILE_SIZE),
      sim.worldSeed,
      sim.worldGenConfig,
    );
    if (
      enterSite &&
      (enterSite.kind === 'village' ||
        enterSite.kind === 'temple' ||
        enterSite.kind === 'ruin' ||
        enterSite.kind === 'outpost' ||
        enterSite.kind === 'shrine')
    ) {
      if (sim.lastAnnouncedSiteId !== enterSite.id) {
        sim.lastAnnouncedSiteId = enterSite.id;
        spawnCallout(
          sim,
          p.x,
          p.y - 20,
          `${getWorldSiteName(enterSite)} · ${getWorldSiteSubtitle(enterSite)}`,
          '#ffe99e',
        );
      }
    } else {
      const enterPoi = getMicroPoiReservationAt(
        Math.floor(p.x / TILE_SIZE),
        Math.floor(p.y / TILE_SIZE),
        sim.worldSeed,
        sim.worldGenConfig,
      );
      if (enterPoi) {
        if (sim.lastAnnouncedSiteId !== enterPoi.id) {
          sim.lastAnnouncedSiteId = enterPoi.id;
          spawnCallout(sim, p.x, p.y - 20, getMicroPoiTitle(enterPoi), '#e8f5b8');
        }
      } else {
        sim.lastAnnouncedSiteId = null;
      }
    }
  } else {
    sim.lastAnnouncedSiteId = null;
  }

  // Fishing bobber state & bite timer (surface water & underground cave_water)
  if (sim.fishing?.active) {
    if (selectedDef?.toolKind !== 'rod' || movingMag > 0.25) {
      sim.fishing = null;
    } else if (sim.fishing.biteWindow > 0) {
      sim.fishing.biteWindow -= dt;
      if (sim.fishing.biteWindow <= 0) {
        sim.fishing.biteWindow = 0;
        sim.fishing.timer = 1.4 + Math.random() * 1.4;
      }
    } else {
      sim.fishing.timer -= dt;
      if (sim.fishing.timer <= 0) {
        sim.fishing.biteWindow = 2.0;
        events.fishBite = true;
        spawnParticleBurst(sim, sim.fishing.bobberX, sim.fishing.bobberY, 6, '#9ef0ff', 'spark');
        spawnCallout(sim, sim.fishing.bobberX, sim.fishing.bobberY - 12, '¡Pica!', '#fff4a3');
      }
    }
  }

  // Weather cycle & Rain crop growth bonus (surface only)
  if (sim.activeZone === 'surface') {
    sim.weatherTimer -= dt;
    if (sim.weatherTimer <= 0) {
      const nextW = pickNextWeather(
        sim.weather,
        getBiomeAt(Math.floor(p.x / TILE_SIZE), Math.floor(p.y / TILE_SIZE), sim.worldSeed),
        Math.random,
        sim.dayProgress,
      );
      sim.weather = nextW.weather;
      sim.weatherTimer = nextW.duration;
    }

    if (sim.weather === 'rain') {
      for (const plot of sim.farmPlotsByTile.values()) {
        if (plot.cropKind && plot.stage < 3) {
          plot.rainBonusProgress = (plot.rainBonusProgress ?? 0) + dt;
          if (plot.rainBonusProgress >= 18) {
            plot.rainBonusProgress = 0;
            plot.stage = Math.min(3, plot.stage + 1);
            spawnParticleBurst(sim, plot.tx * TILE_SIZE + TILE_SIZE / 2, plot.ty * TILE_SIZE + TILE_SIZE / 2 - 2, 5, '#7de0ff', 'spark');
          }
        }
      }
    }

    // Surface Wildlife (Segmented Animals)
    sim.animalSpawnTimer -= dt;
    if (sim.animalSpawnTimer <= 0) {
      sim.animalSpawnTimer = 2.4;
      trySpawnAnimalNearPlayer(sim);
    }

    const heldItemId = p.hotbar[p.activeHotbarIndex]?.itemId ?? null;
    const isBlockedAnimal = (x: number, y: number) => isSimPointBlocked(sim, x, y);

    // Rope tether pulling (statues & animals) — auto-detaches if rope is unequipped
    if (sim.tetherTarget) {
      if (heldItemId !== 'rope') {
        sim.tetherTarget = null;
      } else if (sim.tetherTarget.kind === 'npc') {
        const tetheredNpcId = sim.tetherTarget.npcId;
        const tNpc = sim.npcs.find((n) => n.id === tetheredNpcId);
        if (!tNpc || !tNpc.petrified || Math.hypot(tNpc.x - p.x, tNpc.y - p.y) > 150) {
          sim.tetherTarget = null;
        } else {
          const dx = tNpc.x - p.x;
          const dy = tNpc.y - p.y;
          const dist = Math.hypot(dx, dy);
          const ropeLen = 20;
          if (dist > ropeLen) {
            const nx = p.x + (dx / Math.max(0.01, dist)) * ropeLen;
            const ny = p.y + (dy / Math.max(0.01, dist)) * ropeLen;
            const stepFactor = Math.min(1, dt * 9.5);
            const candX = tNpc.x + (nx - tNpc.x) * stepFactor;
            const candY = tNpc.y + (ny - tNpc.y) * stepFactor;
            if (!isSimPointBlocked(sim, candX, tNpc.y)) {
              tNpc.x = candX;
            }
            if (!isSimPointBlocked(sim, tNpc.x, candY)) {
              tNpc.y = candY;
            }
            tNpc.targetX = tNpc.x;
            tNpc.targetY = tNpc.y;
          }
        }
      } else {
        const tetheredAnimalId = sim.tetherTarget.animalId;
        const tAnimal = sim.animals.find((a) => a.active && a.id === tetheredAnimalId);
        if (!tAnimal || Math.hypot(tAnimal.x - p.x, tAnimal.y - p.y) > 150) {
          sim.tetherTarget = null;
        } else {
          const dx = tAnimal.x - p.x;
          const dy = tAnimal.y - p.y;
          const dist = Math.hypot(dx, dy);
          const ropeLen = 19;
          tAnimal.facingAngle = Math.atan2(p.y - tAnimal.y, p.x - tAnimal.x);
          tAnimal.grazeAmount = 0;
          if (dist > ropeLen) {
            const nx = p.x + (dx / Math.max(0.01, dist)) * ropeLen;
            const ny = p.y + (dy / Math.max(0.01, dist)) * ropeLen;
            const stepFactor = Math.min(1, dt * 11);
            const candX = tAnimal.x + (nx - tAnimal.x) * stepFactor;
            const candY = tAnimal.y + (ny - tAnimal.y) * stepFactor;
            if (!isSimPointBlocked(sim, candX, tAnimal.y)) {
              tAnimal.x = candX;
            }
            if (!isSimPointBlocked(sim, tAnimal.x, candY)) {
              tAnimal.y = candY;
            }
            tAnimal.walkCycle += dt * 7;
          }
        }
      }
    }

    for (const animal of sim.animals) {
      if (!animal.active) continue;
      const isTethered =
        sim.tetherTarget?.kind === 'animal' && sim.tetherTarget.animalId === animal.id;
      if (!isTethered && Math.hypot(animal.x - p.x, animal.y - p.y) > 330) {
        animal.active = false;
        continue;
      }
      if (isTethered) {
        if (animal.hitFlash > 0) animal.hitFlash = Math.max(0, animal.hitFlash - dt);
        if (animal.invulnTimer > 0) animal.invulnTimer = Math.max(0, animal.invulnTimer - dt);
        continue;
      }
      const stepRes = stepAnimalAI(animal, dt, {
        playerX: p.x,
        playerY: p.y,
        heldItemId,
        dayProgress: sim.dayProgress,
        isBlocked: isBlockedAnimal,
      });
      if (stepRes.laidEgg) {
        events.eggLaid = true;
        spawnWorldDrop(sim, animal.x, animal.y + 2, 'egg', 1, 0.35);
      }
      if (stepRes.boarChargeHit && p.invulnTimer <= 0) {
        const dealt = applyIncomingPlayerDamage(sim, stepRes.boarDamage);
        p.invulnTimer = 0.65;
        p.hitFlash = 0.18;
        const ha = Math.atan2(p.y - animal.y, p.x - animal.x);
        p.vx = Math.cos(ha) * 115;
        p.vy = Math.sin(ha) * 115;
        events.playerHurt = true;
        triggerHitStop(sim, 0.036);
        triggerScreenShake(sim, 2.5, 0.15);
        spawnParticleBurst(sim, p.x, p.y, 8, '#ff8a6b', 'spark');
        spawnCallout(sim, p.x, p.y - 16, `-${dealt}♥`, '#ff7d7d');
        if (p.hp <= 0) {
          sim.gameOver = true;
          return events;
        }
      }
    }

    // Petrified statues unpetrification house evaluation & NPC home routines
    sim.npcHouseCheckTimer -= dt;
    if (sim.npcHouseCheckTimer <= 0) {
      sim.npcHouseCheckTimer = 0.25;
      for (const npc of sim.npcs) {
        if (npc.petrified) {
          tryUnpetrifyNpc(sim, npc, events);
        }
      }
    }
    for (const npc of sim.npcs) {
      stepNpcRoutine(npc, dt, {
        dayProgress: sim.dayProgress,
        isBlocked: (wx, wy) => isSimPointBlocked(sim, wx, wy),
      });
    }
  }

  // Active Furnaces Timed Smelting (surface & mine)
  stepFurnaces(sim, dt);

  // Micro-wildlife (Surface: Birds/Flocks, Butterflies, Bees, Fireflies, Fish · Mine: Cave Beetles)
  sim.critterSpawnTimer -= dt;
  if (sim.critterSpawnTimer <= 0) {
    sim.critterSpawnTimer = sim.activeZone === 'mine' ? 1.4 : 0.85;
    trySpawnMicroCritterNearPlayer(sim);
  }
  const isWaterAt = (wx: number, wy: number) =>
    sim.activeZone === 'surface' &&
    getTileInfo(Math.floor(wx / TILE_SIZE), Math.floor(wy / TILE_SIZE), sim.worldSeed, sim.worldGenConfig).terrain ===
      'water';
  const isMineWalkable =
    sim.activeZone === 'mine' ? (wx: number, wy: number) => !isSimPointBlocked(sim, wx, wy) : undefined;
  for (const c of sim.microCritters) {
    if (!c.active) continue;
    if (stepMicroCritter(c, dt, p.x, p.y, sim.dayProgress, isWaterAt, Math.random, isMineWalkable)) {
      events.birdStartled = true;
    }
  }

  // Tamed Pets (Follow, Stay, Combat, Auto-Pickup & Egg Production)
  stepPets(sim, dt, events);

  // Biome, Night & Subterranean Monsters Spawning & AI
  const dayPhase = getDayPhaseLabel(sim.dayProgress);
  const playerBiome = getBiomeAt(Math.floor(p.x / TILE_SIZE), Math.floor(p.y / TILE_SIZE), sim.worldSeed);
  const canSpawnHere =
    sim.activeZone === 'mine' ||
    dayPhase === 'Atardecer' ||
    dayPhase === 'Noche' ||
    (dayPhase === 'Día' && (playerBiome !== 'dawn_meadow' || Math.hypot(p.x, p.y) >= 480));

  if (canSpawnHere) {
    sim.monsterSpawnTimer -= dt;
    if (sim.monsterSpawnTimer <= 0) {
      sim.monsterSpawnTimer = trySpawnNightMonster(sim);
    }
  }

  let activeWindups = 0;
  for (const m of sim.monsters) {
    if (m.active && m.dyingTimer <= 0 && m.state === 'windup') {
      activeWindups++;
    }
  }

  const isDaylightSurface = sim.activeZone === 'surface' && (dayPhase === 'Amanecer' || dayPhase === 'Día');

  for (const m of sim.monsters) {
    if (!m.active) continue;
    const spec = MONSTER_SPECS[m.kind];
    if (m.hitFlash > 0) m.hitFlash = Math.max(0, m.hitFlash - dt);
    if (m.invulnTimer > 0) m.invulnTimer = Math.max(0, m.invulnTimer - dt);
    if (m.shieldTimer > 0) m.shieldTimer = Math.max(0, m.shieldTimer - dt);
    if ((m.stunTimer ?? 0) > 0) m.stunTimer = Math.max(0, (m.stunTimer ?? 0) - dt);
    if ((m.slowTimer ?? 0) > 0) m.slowTimer = Math.max(0, (m.slowTimer ?? 0) - dt);

    if (m.dyingTimer > 0) {
      m.dyingTimer -= dt;
      m.vx *= Math.pow(0.06, dt);
      m.vy *= Math.pow(0.06, dt);
      const dnx = m.x + m.vx * dt;
      if (!isSimPointBlocked(sim, dnx, m.y)) m.x = dnx;
      const dny = m.y + m.vy * dt;
      if (!isSimPointBlocked(sim, m.x, dny)) m.y = dny;
      if (m.dyingTimer <= 0) {
        m.active = false;
        m.dyingTimer = 0;
        m.dayDespawnTimer = 0;
      }
      continue;
    }

    if (isDaylightSurface) {
      const nearCamp = Math.hypot(m.x, m.y) < 160;
      const shouldDespawnInDay =
        !spec.dayCapable ||
        (m.kind !== 'elder_golem' &&
          m.kind !== 'flash_sentinel' &&
          ((dayPhase === 'Amanecer' && (nearCamp || isNearAnyLight(sim, m.x, m.y))) ||
            (dayPhase === 'Día' && nearCamp)));
      if (shouldDespawnInDay) {
        if ((m.dayDespawnTimer ?? 0) <= 0) {
          m.dayDespawnTimer = 2.8 + (m.id % 5) * 0.35;
          spawnParticleBurst(sim, m.x, m.y - 3, 3, '#ffe49e', 'ember');
        } else {
          const prevSun = m.dayDespawnTimer ?? 0;
          const nextSun = prevSun - dt;
          m.dayDespawnTimer = nextSun;
          if (Math.floor(prevSun / 0.55) !== Math.floor(Math.max(0, nextSun) / 0.55)) {
            m.hitFlash = Math.max(m.hitFlash, 0.08);
            spawnParticleBurst(sim, m.x, m.y - 3, 2, '#ffd980', 'ember');
          }
          if (nextSun <= 0) {
            m.dayDespawnTimer = 0;
            m.dyingTimer = 0.42;
            m.vx *= 0.25;
            m.vy *= 0.25;
            spawnParticleBurst(sim, m.x, m.y, 10, '#fff2b8', 'spark');
            continue;
          }
        }
      } else if ((m.dayDespawnTimer ?? 0) > 0) {
        m.dayDespawnTimer = 0;
      }
    } else if ((m.dayDespawnTimer ?? 0) > 0) {
      m.dayDespawnTimer = 0;
    }

    // Status DOTs (poison / burn)
    if ((m.poisonTimer ?? 0) > 0) {
      m.poisonTimer = Math.max(0, (m.poisonTimer ?? 0) - dt);
      m.poisonTickTimer = (m.poisonTickTimer ?? 0) + dt;
      if (m.poisonTickTimer >= 0.85) {
        m.poisonTickTimer -= 0.85;
        const pDmg = Math.max(3, Math.round(getBuffPower(sim, 'venom', 4)));
        m.hp -= pDmg;
        m.hitFlash = 0.09;
        spawnParticleBurst(sim, m.x, m.y - 4, 4, '#5ef284', 'spark');
        spawnCallout(sim, m.x, m.y - 13, `-${pDmg}`, '#7dff9e');
        if (m.hp <= 0) {
          defeatMonster(sim, m, m.facingAngle + Math.PI, 45, events);
          continue;
        }
      }
    }
    if ((m.burnTimer ?? 0) > 0) {
      m.burnTimer = Math.max(0, (m.burnTimer ?? 0) - dt);
      m.burnTickTimer = (m.burnTickTimer ?? 0) + dt;
      if (m.burnTickTimer >= 0.75) {
        m.burnTickTimer -= 0.75;
        const bDmg = 5;
        m.hp -= bDmg;
        m.hitFlash = 0.09;
        spawnParticleBurst(sim, m.x, m.y - 4, 4, '#ff8a2b', 'ember');
        spawnCallout(sim, m.x, m.y - 13, `-${bDmg}`, '#ffaa4d');
        if (m.hp <= 0) {
          defeatMonster(sim, m, m.facingAngle + Math.PI, 45, events);
          continue;
        }
      }
    }

    m.animPhase +=
      dt *
      (m.kind === 'bat' ||
      m.kind === 'golden_hornet' ||
      m.kind === 'frost_wisp' ||
      m.kind === 'ember_hound' ||
      m.kind === 'burrow_mite' ||
      m.kind === 'meadow_hopper' ||
      m.kind === 'lichen_tick' ||
      m.kind === 'fern_imp' ||
      m.kind === 'twilight_moth' ||
      m.kind === 'fae_sprite'
        ? 8.5
        : m.kind === 'petal_mantis' ||
            m.kind === 'meadow_centipede' ||
            m.kind === 'bark_prowler' ||
            m.kind === 'ruin_crawler' ||
            m.kind === 'moon_lynx' ||
            m.kind === 'silk_serpent'
          ? 6.2
          : 4.2);

    const dx = p.x - m.x;
    const dy = p.y - m.y;
    const dist = Math.hypot(dx, dy);

    const despawnDist =
      m.kind === 'flash_sentinel'
        ? 620
        : m.kind === 'elder_golem'
          ? 560
          : m.kind === 'hay_behemoth' ||
              m.kind === 'meadow_wyrm' ||
              m.kind === 'moss_colossus' ||
              m.kind === 'ancient_hydra' ||
              m.kind === 'willow_colossus' ||
              m.kind === 'sylvan_leviathan'
            ? 460
            : 340;
    if (dist > despawnDist) {
      m.active = false;
      m.homeSiteId = undefined;
      m.bossFlashRadius = 0;
      continue;
    }

    if (m.kind === 'flash_sentinel' && (m.bossPhase ?? 1) === 1 && m.hp <= m.maxHp * 0.5) {
      m.bossPhase = 2;
      m.hitFlash = 0.25;
      triggerScreenShake(sim, 3.2, 0.25);
      spawnParticleBurst(sim, m.x, m.y - 10, 18, '#ffd966', 'spark');
      spawnCallout(sim, m.x, m.y - 28, '¡Fase II: Núcleo Sobrecargado!', '#ffd966');
    }

    let repelX = 0;
    let repelY = 0;
    if (m.kind === 'stalker' || m.kind === 'bat') {
      forEachStructureNear(sim, m.x, m.y, 128, (st) => {
        if (st.lightRadius <= 0) return;
        const sdx = m.x - st.x;
        const sdy = m.y - st.y;
        const maxR = st.lightRadius * 0.88;
        const d2 = sdx * sdx + sdy * sdy;
        if (d2 > 1 && d2 < maxR * maxR) {
          const sdist = Math.sqrt(d2);
          repelX += (sdx / sdist) * 65;
          repelY += (sdy / sdist) * 65;
        }
      });
      if (sim.activeZone === 'mine' && sim.activeMineLayout) {
        const up = sim.activeMineLayout.upLadder;
        const sdx = m.x - (up.tx * TILE_SIZE + TILE_SIZE / 2);
        const sdy = m.y - (up.ty * TILE_SIZE + TILE_SIZE / 2);
        const sdist = Math.hypot(sdx, sdy);
        if (sdist < 62 && sdist > 1) {
          repelX += (sdx / sdist) * 75;
          repelY += (sdy / sdist) * 75;
        }
      }
    }

    if ((m.stunTimer ?? 0) > 0) {
      m.vx *= Math.pow(0.03, dt);
      m.vy *= Math.pow(0.03, dt);
    } else if (repelX !== 0 || repelY !== 0) {
      m.vx += (repelX - m.vx) * Math.min(1, dt * 6);
      m.vy += (repelY - m.vy) * Math.min(1, dt * 6);
      m.state = 'wander';
    } else if (m.kind === 'scarecrow' && !m.alerted) {
      m.vx *= Math.pow(0.05, dt);
      m.vy *= Math.pow(0.05, dt);
      m.state = 'wander';
      if (dist < 108) {
        m.alerted = true;
        m.state = 'chase';
        m.facingAngle = Math.atan2(dy, dx);
        m.hopVz = Math.max(m.hopVz, 54);
        spawnCallout(sim, m.x, m.y - 16, '!', '#ffd866');
        spawnParticleBurst(sim, m.x, m.y - 4, 6, '#e0b055', 'dust');
      }
    } else if (m.state === 'windup') {
      m.stateTimer -= dt;
      m.vx *= Math.pow(0.05, dt);
      m.vy *= Math.pow(0.05, dt);
      m.facingAngle =
        spec.behavior === 'charger' ||
        spec.behavior === 'ranged' ||
        spec.behavior === 'elite_caster' ||
        spec.behavior === 'blind_colossus' ||
        spec.behavior === 'flash_boss'
          ? m.attackAngle
          : Math.atan2(dy, dx);
      if (spec.behavior === 'flash_boss' && m.bossAttackMode === 'flash') {
        const flashDur = (m.bossPhase ?? 1) === 2 ? 0.95 : 1.12;
        const prog = Math.max(0, Math.min(1, 1 - m.stateTimer / flashDur));
        m.bossFlashRadius = Math.round(22 + prog * 110);
      }
      if (m.stateTimer <= 0) {
        const la =
          spec.behavior === 'charger' ||
          spec.behavior === 'ranged' ||
          spec.behavior === 'elite_caster' ||
          spec.behavior === 'blind_colossus' ||
          spec.behavior === 'flash_boss'
            ? m.attackAngle
            : Math.atan2(dy, dx);

        if (spec.behavior === 'flash_boss') {
          const phase = m.bossPhase ?? 1;
          const mode = m.bossAttackMode ?? 'volley';
          m.bossFlashRadius = 0;
          if (mode === 'lunge') {
            const rushSpd = spec.lungeSpeed * (phase === 2 ? 1.18 : 1);
            m.vx = Math.cos(la) * rushSpd;
            m.vy = Math.sin(la) * rushSpd;
            events.bossSlam = true;
            triggerScreenShake(sim, 2.8, 0.16);
            spawnParticleBurst(sim, m.x, m.y, 12, '#8bf5ff', 'dust');
            m.bossAttackIndex = ((m.bossAttackIndex ?? 0) + 1) % 3;
            m.state = 'recover';
            m.stateTimer = phase === 2 ? 0.62 : spec.recoverSec;
          } else if (mode === 'volley') {
            const fan = phase === 2 ? [-0.38, -0.19, 0, 0.19, 0.38] : [-0.26, 0, 0.26];
            const shardDmg = Math.round(spec.baseDamage * (phase === 2 ? 0.92 : 0.82) * m.damageScale);
            const shardSpd = phase === 2 ? 148 : 134;
            for (const off of fan) {
              const ba = la + off;
              spawnEnemyProjectile(
                sim,
                'flash_shard',
                m.x + Math.cos(ba) * 14,
                m.y - 10 + Math.sin(ba) * 14,
                Math.cos(ba) * shardSpd,
                Math.sin(ba) * shardSpd,
                shardDmg,
                phase === 2 ? '#ffd966' : '#8bf5ff',
                1.45,
              );
            }
            spawnParticleBurst(sim, m.x, m.y - 10, 12, phase === 2 ? '#ffd966' : '#8bf5ff', 'spark');
            m.vx = -Math.cos(la) * 24;
            m.vy = -Math.sin(la) * 24;
            m.bossAttackIndex = ((m.bossAttackIndex ?? 0) + 1) % 3;
            m.state = 'recover';
            m.stateTimer = phase === 2 ? 0.56 : 0.72;
          } else {
            const flashRadius = 132;
            triggerScreenShake(sim, 3.6, 0.24);
            spawnParticleBurst(sim, m.x, m.y - 12, 22, '#9ef7ff', 'spark');
            if (dist <= flashRadius) {
              if (p.dashTimer > 0) {
                spawnCallout(sim, p.x, p.y - 18, '¡Esquivado!', '#9ef7ff');
              } else {
                let coveredAt: { x: number; y: number } | null = null;
                if (dist > 18) {
                  const steps = Math.max(2, Math.floor((dist - 8) / 4));
                  for (let si = 1; si <= steps; si++) {
                    const t = si / (steps + 1);
                    const sx = m.x + (p.x - m.x) * t;
                    const sy = m.y + (p.y - m.y) * t;
                    if (Math.hypot(sx - m.x, sy - m.y) < 14) continue;
                    if (isSimProjectileBlocked(sim, sx, sy)) {
                      coveredAt = { x: sx, y: sy };
                      break;
                    }
                  }
                }
                if (coveredAt) {
                  spawnParticleBurst(sim, coveredAt.x, coveredAt.y, 8, '#cceeff', 'spark');
                  spawnCallout(sim, p.x, p.y - 18, '¡Cubierto!', '#b8e8ff');
                } else if (p.invulnTimer <= 0) {
                  const flashDmg = applyIncomingPlayerDamage(
                    sim,
                    Math.round(spec.baseDamage * 1.15 * m.damageScale),
                  );
                  p.invulnTimer = 0.75;
                  p.hitFlash = 0.22;
                  applyPlayerSlow(sim, 2.4);
                  const ha = Math.atan2(p.y - m.y, p.x - m.x);
                  p.vx = Math.cos(ha) * 140;
                  p.vy = Math.sin(ha) * 140;
                  events.playerHurt = true;
                  triggerHitStop(sim, 0.042);
                  spawnCallout(sim, p.x, p.y - 18, `-${flashDmg}♥ ¡Petrificado!`, '#9ef7ff');
                  if (p.hp <= 0) {
                    sim.gameOver = true;
                    return events;
                  }
                }
              }
            }
            m.bossAttackIndex = ((m.bossAttackIndex ?? 0) + 1) % 3;
            m.state = 'recover';
            m.stateTimer = phase === 2 ? 0.72 : 0.88;
          }
        } else if (spec.behavior === 'blind_colossus') {
          if (m.variant > 0) {
            // Hurl a heavy stone boulder along locked blind aim
            const rockDmg = Math.round(spec.baseDamage * 0.85 * m.damageScale);
            spawnEnemyProjectile(
              sim,
              'boulder',
              m.x + Math.cos(la) * 12,
              m.y - 10 + Math.sin(la) * 12,
              Math.cos(la) * 130,
              Math.sin(la) * 130,
              rockDmg,
              '#9cb2c9',
              1.25,
            );
            spawnParticleBurst(sim, m.x + Math.cos(la) * 10, m.y - 8, 9, '#b8c4d4', 'dust');
            triggerScreenShake(sim, 1.9, 0.12);
            m.vx = -Math.cos(la) * 18;
            m.vy = -Math.sin(la) * 18;
            m.variant = -1; // Alternate next attack to violent charge
            m.state = 'recover';
            m.stateTimer = 0.68;
          } else {
            // Violent blind straight-line embestida (bull charge)
            m.vx = Math.cos(la) * spec.lungeSpeed;
            m.vy = Math.sin(la) * spec.lungeSpeed;
            spawnParticleBurst(sim, m.x, m.y, 12, '#d4b483', 'dust');
            triggerScreenShake(sim, 2.5, 0.14);
            m.variant = 1; // Alternate next attack to boulder throw
            m.state = 'recover';
            m.stateTimer = spec.recoverSec;
          }
        } else if (spec.behavior === 'ranged') {
          const projDmg = Math.round(spec.baseDamage * m.damageScale);
          const isFrostWisp = m.kind === 'frost_wisp';
          const isBriar = m.kind === 'briar_sprite';
          const isRelicWisp = m.kind === 'relic_wisp';
          const isPetalWeaver = m.kind === 'petal_weaver';
          const projKind = isFrostWisp
            ? 'frost_shard'
            : isBriar
              ? 'thorn_bolt'
              : isRelicWisp
                ? 'moss_bolt'
                : isPetalWeaver
                  ? 'twilight_bolt'
                  : 'wisp_orb';
          const projSpeed = isFrostWisp ? 126 : isPetalWeaver ? 125 : isRelicWisp ? 124 : isBriar ? 122 : 116;
          const projColor = isFrostWisp
            ? '#8feaff'
            : isRelicWisp
              ? '#5effb8'
              : isPetalWeaver
                ? '#e69cff'
                : isBriar
                  ? '#8ef06e'
                  : '#d99bff';
          spawnEnemyProjectile(
            sim,
            projKind,
            m.x + Math.cos(la) * 8,
            m.y - 4 + Math.sin(la) * 8,
            Math.cos(la) * projSpeed,
            Math.sin(la) * projSpeed,
            projDmg,
            projColor,
          );
          spawnParticleBurst(
            sim,
            m.x,
            m.y - 4,
            6,
            isFrostWisp
              ? '#b8f4ff'
              : isRelicWisp
                ? '#92ffce'
                : isPetalWeaver
                  ? '#f5c2ff'
                  : isBriar
                    ? '#a9f77e'
                    : '#e5b8ff',
            'spark',
          );
          m.vx = -Math.cos(la) * 42;
          m.vy = -Math.sin(la) * 42;
          m.state = 'recover';
          m.stateTimer = spec.recoverSec;
        } else if (spec.behavior === 'elite_caster') {
          const projDmg = Math.round(spec.baseDamage * m.damageScale);
          const isSandWraith = m.kind === 'sand_wraith';
          const isWyrm = m.kind === 'meadow_wyrm';
          const isHydra = m.kind === 'ancient_hydra';
          const isLeviathan = m.kind === 'sylvan_leviathan';
          const offsets = [-0.24, 0, 0.24];
          for (const off of offsets) {
            const ba = la + off;
            spawnEnemyProjectile(
              sim,
              isSandWraith ? 'ember_bolt' : isHydra ? 'moss_bolt' : isLeviathan ? 'twilight_bolt' : 'sun_bolt',
              m.x + Math.cos(ba) * (isWyrm || isHydra || isLeviathan ? 12 : 8),
              m.y - (isWyrm || isHydra || isLeviathan ? 6 : 4) + Math.sin(ba) * 8,
              Math.cos(ba) * (isSandWraith ? 140 : isLeviathan ? 138 : isHydra ? 136 : 134),
              Math.sin(ba) * (isSandWraith ? 140 : isLeviathan ? 138 : isHydra ? 136 : 134),
              projDmg,
              isSandWraith
                ? '#ff8243'
                : isHydra
                  ? '#66ffaa'
                  : isLeviathan
                    ? '#e5a3ff'
                    : isWyrm
                      ? '#ffe066'
                      : '#ffc24d',
              1.45,
            );
          }
          spawnParticleBurst(
            sim,
            m.x,
            m.y - 4,
            10,
            isSandWraith
              ? '#ff9d57'
              : isHydra
                ? '#8fffc2'
                : isLeviathan
                  ? '#f7ccff'
                  : isWyrm
                    ? '#fff08a'
                    : '#ffd466',
            'spark',
          );
          m.vx = Math.cos(la) * spec.lungeSpeed * 0.72;
          m.vy = Math.sin(la) * spec.lungeSpeed * 0.72;
          m.state = 'recover';
          m.stateTimer = spec.recoverSec;
        } else if (spec.behavior === 'spore') {
          spawnParticleBurst(
            sim,
            m.x,
            m.y,
            16,
            m.kind === 'hollow_pumpkin'
              ? '#ff8f36'
              : m.kind === 'bloom_treant'
                ? '#ff99cf'
                : m.kind === 'fungal_warden'
                  ? '#66f0ff'
                  : m.kind === 'mycelium_brute'
                    ? '#e88cff'
                    : '#df75ff',
            'dust',
          );
          m.hopVz = Math.max(
            m.hopVz,
            m.kind === 'bloom_treant' || m.kind === 'fungal_warden' || m.kind === 'mycelium_brute' ? 54 : 66,
          );
          if (
            dist < (m.kind === 'bloom_treant' || m.kind === 'fungal_warden' || m.kind === 'mycelium_brute' ? 38 : 33) &&
            p.invulnTimer <= 0 &&
            p.dashTimer <= 0
          ) {
            const rawSporeDmg = Math.round(spec.baseDamage * m.damageScale);
            const dealt = applyIncomingPlayerDamage(sim, rawSporeDmg);
            p.invulnTimer = 0.65;
            p.hitFlash = 0.18;
            applyPlayerSlow(sim, 1.4);
            const ha = Math.atan2(p.y - m.y, p.x - m.x);
            p.vx = Math.cos(ha) * 125;
            p.vy = Math.sin(ha) * 125;
            events.playerHurt = true;
            triggerHitStop(sim, 0.036);
            triggerScreenShake(sim, 2.6, 0.15);
            spawnCallout(sim, p.x, p.y - 16, `-${dealt}♥`, '#ff7d7d');
            if (p.hp <= 0) {
              sim.gameOver = true;
              return events;
            }
          }
          m.vx = Math.cos(la) * spec.lungeSpeed;
          m.vy = Math.sin(la) * spec.lungeSpeed;
          m.state = 'recover';
          m.stateTimer = spec.recoverSec;
        } else {
          if (m.kind === 'moss_spider' || m.kind === 'fen_stalker') {
            spawnWebPatch(sim, m.x, m.y, 11, 6.5);
          }
          if (m.kind === 'meadow_hopper' || m.kind === 'fern_imp' || m.kind === 'fae_sprite') {
            m.hopVz = Math.max(m.hopVz, m.kind === 'meadow_hopper' ? 66 : 64);
          }
          m.vx = Math.cos(la) * spec.lungeSpeed;
          m.vy = Math.sin(la) * spec.lungeSpeed;
          m.state = 'recover';
          m.stateTimer = spec.recoverSec;
        }
      }
    } else if (m.state === 'recover') {
      m.stateTimer -= dt;
      if (spec.behavior === 'blind_colossus') {
        if (m.variant > 0 && m.stateTimer > 0.36 && Math.hypot(m.vx, m.vy) > 90) {
          // Maintain relentless blind straight-line charge along attackAngle
          m.vx = Math.cos(m.attackAngle) * spec.lungeSpeed;
          m.vy = Math.sin(m.attackAngle) * spec.lungeSpeed;
        } else {
          m.vx *= Math.pow(0.04, dt);
          m.vy *= Math.pow(0.04, dt);
        }
      } else if (spec.behavior === 'charger' && m.stateTimer < spec.recoverSec * 0.55) {
        // Golden hornet darts briefly away after stinging
        const away = Math.atan2(m.y - p.y, m.x - p.x);
        const retreatVx = Math.cos(away) * spec.speed * 0.95 - Math.sin(away) * m.variant * 18;
        const retreatVy = Math.sin(away) * spec.speed * 0.95 + Math.cos(away) * m.variant * 18;
        m.vx += (retreatVx - m.vx) * Math.min(1, dt * 6);
        m.vy += (retreatVy - m.vy) * Math.min(1, dt * 6);
        m.facingAngle = away;
      } else {
        m.vx *= Math.pow(0.08, dt);
        m.vy *= Math.pow(0.08, dt);
      }
      if (m.stateTimer <= 0) {
        m.state = 'chase';
      }
    } else {
      if (dist < spec.chaseRange) {
        m.state = 'chase';
        const ca = Math.atan2(dy, dx);
        const speedMult =
          (m.shieldTimer > 0 ? 0.65 : 1) *
          ((m.slowTimer ?? 0) > 0 ? 0.56 : 1) *
          ((m.dayDespawnTimer ?? 0) > 0 ? 0.68 : 1);
        const spd = spec.speed * speedMult;
        m.facingAngle = ca;

        if (spec.behavior === 'flash_boss') {
          const phase = m.bossPhase ?? 1;
          const bossSpd = spd * (phase === 2 ? 1.18 : 1);
          m.vx += (Math.cos(ca) * bossSpd - m.vx) * Math.min(1, dt * 4.5);
          m.vy += (Math.sin(ca) * bossSpd - m.vy) * Math.min(1, dt * 4.5);
          if (dist <= spec.attackRange && activeWindups < MAX_CONCURRENT_WINDUPS) {
            const cycle: Array<'volley' | 'lunge' | 'flash'> = ['volley', 'lunge', 'flash'];
            const nextMode = cycle[(m.bossAttackIndex ?? 0) % 3];
            m.bossAttackMode = nextMode;
            m.attackAngle = ca;
            m.facingAngle = ca;
            m.state = 'windup';
            m.stateTimer =
              nextMode === 'flash'
                ? phase === 2
                  ? 0.95
                  : 1.12
                : nextMode === 'lunge'
                  ? phase === 2
                    ? 0.58
                    : 0.70
                  : phase === 2
                    ? 0.50
                    : 0.62;
            m.bossFlashRadius = nextMode === 'flash' ? 22 : 0;
            if (nextMode === 'flash') {
              events.bossFlashTelegraph = true;
              spawnCallout(sim, m.x, m.y - 30, '¡Destello Petrificante!', '#9ef7ff');
            }
            activeWindups++;
          }
        } else if (spec.behavior === 'blind_colossus') {
          m.vx += (Math.cos(ca) * spd - m.vx) * Math.min(1, dt * 4);
          m.vy += (Math.sin(ca) * spd - m.vy) * Math.min(1, dt * 4);
          if (dist <= spec.attackRange && activeWindups < MAX_CONCURRENT_WINDUPS) {
            if (dist <= 42) {
              m.variant = -1; // Close range favors violent charge
            }
            const blindJitter = Math.sin(m.animPhase * 4.3 + m.id * 1.7) * 0.24;
            m.attackAngle = ca + blindJitter;
            m.facingAngle = m.attackAngle;
            m.state = 'windup';
            m.stateTimer = spec.windupSec;
            activeWindups++;
          }
        } else if (spec.behavior === 'ranged' || spec.behavior === 'elite_caster') {
          // Orbit & maintain standoff range (twilight_wisp weaves in zigzag)
          const desiredMin = spec.behavior === 'elite_caster' ? 68 : 66;
          const desiredMax = spec.behavior === 'elite_caster' ? 112 : 104;
          let radial = 0;
          if (dist < desiredMin) radial = -spd * 0.9;
          else if (dist > desiredMax) radial = spd;
          const zig = spec.behavior === 'ranged' ? Math.sin(m.animPhase * 2.2) * 22 : 0;
          const orbit = m.variant * spd * 0.72 + zig;
          const targetVx = Math.cos(ca) * radial - Math.sin(ca) * orbit;
          const targetVy = Math.sin(ca) * radial + Math.cos(ca) * orbit;
          m.vx += (targetVx - m.vx) * Math.min(1, dt * 5);
          m.vy += (targetVy - m.vy) * Math.min(1, dt * 5);
          if (dist <= spec.attackRange && dist >= 34 && activeWindups < MAX_CONCURRENT_WINDUPS) {
            m.state = 'windup';
            m.stateTimer = spec.windupSec;
            m.attackAngle = ca;
            activeWindups++;
          }
        } else if (spec.behavior === 'charger') {
          // Circle fast then lock charge line
          const orbit = dist > 56 ? m.variant * 24 : 0;
          const targetVx = Math.cos(ca) * spd - Math.sin(ca) * orbit;
          const targetVy = Math.sin(ca) * spd + Math.cos(ca) * orbit;
          m.vx += (targetVx - m.vx) * Math.min(1, dt * 6);
          m.vy += (targetVy - m.vy) * Math.min(1, dt * 6);
          if (dist < spec.attackRange && activeWindups < MAX_CONCURRENT_WINDUPS) {
            m.state = 'windup';
            m.stateTimer = spec.windupSec;
            m.attackAngle = ca;
            activeWindups++;
          }
        } else {
          const weave =
            spec.behavior === 'flanker'
              ? m.variant * Math.sin(m.animPhase * 1.45) * 22
              : 0;
          const targetVx = Math.cos(ca) * spd - Math.sin(ca) * weave;
          const targetVy = Math.sin(ca) * spd + Math.cos(ca) * weave;
          m.vx += (targetVx - m.vx) * Math.min(1, dt * 5);
          m.vy += (targetVy - m.vy) * Math.min(1, dt * 5);
          if ((m.kind === 'moss_spider' || m.kind === 'fen_stalker') && dist < 110 && Math.sin(m.animPhase * 0.72) > 0.985) {
            spawnWebPatch(sim, m.x, m.y, 11, 6.5);
          }
          if (dist < spec.attackRange && activeWindups < MAX_CONCURRENT_WINDUPS) {
            m.state = 'windup';
            m.stateTimer = spec.windupSec;
            m.attackAngle = ca;
            activeWindups++;
          }
        }
      } else {
        if (spec.behavior === 'blind_colossus' && m.state === 'chase') {
          spawnCallout(sim, m.x, m.y - 26, '?', '#cbd5e1');
        }
        m.state = 'wander';
        m.stateTimer -= dt;
        if (m.stateTimer <= 0) {
          m.stateTimer = 2.2;
          if (spec.behavior === 'blind_colossus') {
            const nearMine = findNearestMineSite(m.x, m.y, 240, sim.worldSeed, sim.worldGenConfig);
            if (nearMine) {
              const postX = nearMine.centerTx * TILE_SIZE + 64;
              const postY = nearMine.centerTy * TILE_SIZE + 8;
              if (Math.hypot(m.x - postX, m.y - postY) > 52) {
                m.wanderAngle = Math.atan2(postY - m.y, postX - m.x);
              } else {
                m.wanderAngle += (Math.random() - 0.5) * 2.2;
              }
            } else {
              m.wanderAngle += (Math.random() - 0.5) * 2.2;
            }
          } else {
            m.wanderAngle += (Math.random() - 0.5) * 2.2;
          }
        }
        const wanderSpd = spec.behavior === 'blind_colossus' ? 10 : 16;
        m.vx += (Math.cos(m.wanderAngle) * wanderSpd - m.vx) * Math.min(1, dt * 3);
        m.vy += (Math.sin(m.wanderAngle) * wanderSpd - m.vy) * Math.min(1, dt * 3);
        if (Math.hypot(m.vx, m.vy) > 4) {
          m.facingAngle = Math.atan2(m.vy, m.vx);
        }
      }
    }

    const wasBlindCharging =
      spec.behavior === 'blind_colossus' &&
      m.state === 'recover' &&
      m.variant > 0 &&
      m.stateTimer > 0.36 &&
      Math.hypot(m.vx, m.vy) > 90;

    let hitWall = false;
    const mnx = m.x + m.vx * dt;
    if (!isSimPointBlocked(sim, mnx, m.y)) m.x = mnx;
    else {
      m.vx = 0;
      hitWall = true;
    }
    const mny = m.y + m.vy * dt;
    if (!isSimPointBlocked(sim, m.x, mny)) m.y = mny;
    else {
      m.vy = 0;
      hitWall = true;
    }

    if (wasBlindCharging && hitWall) {
      // Blind colossus smashes head-first into rock/tree/wall!
      m.vx = -Math.cos(m.attackAngle) * 24;
      m.vy = -Math.sin(m.attackAngle) * 24;
      m.stateTimer = 0.72;
      spawnParticleBurst(sim, m.x, m.y - 8, 12, '#b8c4d4', 'dust');
      triggerScreenShake(sim, 3.2, 0.18);
      spawnCallout(sim, m.x, m.y - 26, '¡Crash!', '#ffd88a');
    }

    // Distance-synced gait & hopping physics for segmented monsters
    const moveSpeed = Math.hypot(m.vx, m.vy);
    if (moveSpeed > 3) {
      const cycleRate =
        m.kind === 'elder_golem' ||
        m.kind === 'hay_behemoth' ||
        m.kind === 'moss_colossus' ||
        m.kind === 'willow_colossus'
          ? 0.28
          : m.kind === 'bloom_treant' || m.kind === 'fungal_warden' || m.kind === 'mycelium_brute'
            ? 0.34
            : m.kind === 'burrow_mite' ||
                m.kind === 'meadow_centipede' ||
                m.kind === 'lichen_tick' ||
                m.kind === 'ruin_crawler' ||
                m.kind === 'twilight_moth' ||
                m.kind === 'silk_serpent'
              ? 0.56
              : 0.42;
      m.walkCycle += moveSpeed * dt * cycleRate;
    }
    if (
      (m.kind === 'spore_cap' ||
        m.kind === 'hollow_pumpkin' ||
        m.kind === 'meadow_hopper' ||
        m.kind === 'fern_imp' ||
        m.kind === 'fae_sprite' ||
        (m.kind === 'scarecrow' && m.alerted)) &&
      moveSpeed > 8 &&
      m.hopZ <= 0.05 &&
      m.state !== 'windup'
    ) {
      m.hopVz =
        m.kind === 'spore_cap' || m.kind === 'hollow_pumpkin'
          ? 62
          : m.kind === 'meadow_hopper' || m.kind === 'fern_imp' || m.kind === 'fae_sprite'
            ? 56
            : 48;
    }
    if (m.hopZ > 0 || m.hopVz > 0) {
      m.hopVz -= 195 * dt;
      m.hopZ += m.hopVz * dt;
      if (m.hopZ < 0) {
        m.hopZ = 0;
        m.hopVz = 0;
      }
    }

    if (p.invulnTimer <= 0 && p.dashTimer <= 0 && Math.hypot(p.x - m.x, p.y - m.y) < spec.hitRadius) {
      const rawDmg = Math.round(spec.baseDamage * m.damageScale);
      const dmg = applyIncomingPlayerDamage(sim, rawDmg);
      p.invulnTimer = 0.7;
      p.hitFlash = 0.18;
      if (
        m.kind === 'moss_spider' ||
        m.kind === 'spore_cap' ||
        m.kind === 'bog_slime' ||
        m.kind === 'fen_stalker' ||
        m.kind === 'frost_wisp' ||
        m.kind === 'bloom_treant' ||
        m.kind === 'briar_sprite' ||
        m.kind === 'relic_wisp' ||
        m.kind === 'fungal_warden' ||
        m.kind === 'petal_weaver' ||
        m.kind === 'mycelium_brute'
      ) {
        applyPlayerSlow(sim, 1.35);
      }
      const ha = Math.atan2(p.y - m.y, p.x - m.x);
      const kbSpeed =
        m.kind === 'flash_sentinel' ||
        m.kind === 'elder_golem' ||
        m.kind === 'ice_golem' ||
        m.kind === 'hay_behemoth' ||
        m.kind === 'moss_colossus' ||
        m.kind === 'willow_colossus'
          ? 152
          : 118;
      p.vx = Math.cos(ha) * kbSpeed;
      p.vy = Math.sin(ha) * kbSpeed;
      events.playerHurt = true;
      triggerHitStop(
        sim,
        m.kind === 'flash_sentinel' ||
          m.kind === 'elder_golem' ||
          m.kind === 'hay_behemoth' ||
          m.kind === 'moss_colossus' ||
          m.kind === 'willow_colossus'
          ? 0.048
          : 0.038,
      );
      triggerScreenShake(
        sim,
        m.kind === 'flash_sentinel' ||
          m.kind === 'elder_golem' ||
          m.kind === 'hay_behemoth' ||
          m.kind === 'moss_colossus' ||
          m.kind === 'willow_colossus'
          ? 3.8
          : 2.8,
        0.16,
      );
      const hitBurstColor =
        m.kind === 'moss_spider' ||
        m.kind === 'bog_slime' ||
        m.kind === 'fen_stalker' ||
        m.kind === 'briar_sprite' ||
        m.kind === 'lichen_tick' ||
        m.kind === 'fern_imp' ||
        m.kind === 'relic_wisp' ||
        m.kind === 'bark_prowler' ||
        m.kind === 'ruin_crawler' ||
        m.kind === 'moss_colossus' ||
        m.kind === 'ancient_hydra'
          ? '#7df2ad'
          : m.kind === 'frost_wisp' ||
              m.kind === 'ice_golem' ||
              m.kind === 'fungal_warden' ||
              m.kind === 'moon_lynx' ||
              m.kind === 'silk_serpent'
            ? '#66f0ff'
            : m.kind === 'bloom_treant' ||
                m.kind === 'petal_mantis' ||
                m.kind === 'twilight_moth' ||
                m.kind === 'fae_sprite' ||
                m.kind === 'petal_weaver' ||
                m.kind === 'mycelium_brute' ||
                m.kind === 'willow_colossus' ||
                m.kind === 'sylvan_leviathan'
              ? '#e89cff'
              : m.kind === 'ember_hound' ||
                  m.kind === 'hollow_pumpkin' ||
                  m.kind === 'sand_wraith' ||
                  m.kind === 'hay_behemoth'
                ? '#ff9248'
                : '#ff6b6b';
      spawnParticleBurst(
        sim,
        p.x,
        p.y,
        8,
        hitBurstColor,
        'spark',
      );
      spawnCallout(sim, p.x, p.y - 16, `-${dmg}♥`, '#ff7d7d');
      if (p.hp <= 0) {
        sim.gameOver = true;
        return events;
      }
    }
  }

  // Moss Spider Web Patches (temporary slowing ground hazards)
  for (const wp of sim.webPatches) {
    if (!wp.active) continue;
    wp.life -= dt;
    if (wp.life <= 0) {
      wp.active = false;
      continue;
    }
    if (p.dashTimer <= 0 && Math.hypot(p.x - wp.x, p.y - wp.y) <= wp.radius) {
      applyPlayerSlow(sim, 0.9);
    }
  }

  // Enemy Projectiles (wisp orbs, solar bolts, thorn bolts & thrown boulders)
  for (const proj of sim.enemyProjectiles) {
    if (!proj.active) continue;
    proj.life -= dt;
    if (proj.life <= 0) {
      proj.active = false;
      if (proj.kind === 'boulder') {
        spawnParticleBurst(sim, proj.x, proj.y, 7, '#9cb2c9', 'dust');
      }
      continue;
    }
    proj.x += proj.vx * dt;
    proj.y += proj.vy * dt;
    if (isSimPointBlocked(sim, proj.x, proj.y)) {
      proj.active = false;
      spawnParticleBurst(
        sim,
        proj.x,
        proj.y,
        proj.kind === 'boulder' ? 9 : 4,
        proj.color,
        proj.kind === 'boulder' ? 'dust' : 'spark',
      );
      if (proj.kind === 'boulder') {
        triggerScreenShake(sim, 1.4, 0.1);
      }
      continue;
    }
    const hitDist = proj.kind === 'boulder' ? 12 : 10;
    if (p.invulnTimer <= 0 && p.dashTimer <= 0 && Math.hypot(p.x - proj.x, p.y - proj.y) < hitDist) {
      proj.active = false;
      const dmg = applyIncomingPlayerDamage(sim, proj.damage);
      p.invulnTimer = 0.65;
      p.hitFlash = 0.18;
      if (proj.kind === 'frost_shard') {
        applyPlayerSlow(sim, 1.35);
      } else if (proj.kind === 'thorn_bolt') {
        applyPlayerSlow(sim, 0.85);
      } else if (proj.kind === 'moss_bolt') {
        applyPlayerSlow(sim, 0.95);
      } else if (proj.kind === 'twilight_bolt') {
        applyPlayerSlow(sim, 0.95);
      }
      const ha = Math.atan2(proj.vy, proj.vx);
      const kb = proj.kind === 'boulder' ? 132 : 95;
      p.vx = Math.cos(ha) * kb;
      p.vy = Math.sin(ha) * kb;
      events.playerHurt = true;
      triggerHitStop(sim, proj.kind === 'boulder' ? 0.045 : 0.035);
      triggerScreenShake(sim, proj.kind === 'boulder' ? 3.2 : 2.4, 0.16);
      spawnParticleBurst(
        sim,
        proj.x,
        proj.y,
        proj.kind === 'boulder' ? 11 : 8,
        proj.color,
        proj.kind === 'boulder' ? 'dust' : 'spark',
      );
      spawnCallout(sim, p.x, p.y - 16, `-${dmg}♥`, '#ff7d7d');
      if (p.hp <= 0) {
        sim.gameOver = true;
        return events;
      }
    }
  }

  // Player Projectiles (arrows & gem staff magic bolts)
  for (const proj of sim.playerProjectiles) {
    if (!proj.active) continue;
    proj.life -= dt;
    if (proj.life <= 0) {
      proj.active = false;
      continue;
    }
    const prevX = proj.x;
    const prevY = proj.y;
    proj.x += proj.vx * dt;
    proj.y += proj.vy * dt;

    // Check training_dummy spar hit along projectile travel segment
    let hitDummy = false;
    forEachStructureNear(sim, proj.x, proj.y, 24, (st) => {
      if (st.kind !== 'training_dummy') return;
      if (segmentToVerticalCapsuleDistSq(prevX, prevY, proj.x, proj.y, st.x, st.y - 16, st.y) <= 11 * 11) {
        st.hitFlash = 0.16;
        sim.hitComboCount = sim.hitComboTimer > 0 ? Math.min(8, sim.hitComboCount + 1) : 1;
        sim.hitComboTimer = 1.6;
        events.hitComboCount = sim.hitComboCount;
        events.monsterHit = true;
        spawnParticleBurst(sim, st.x, st.y - 5, 6, proj.glowColor ?? '#ffe570', 'spark');
        spawnCallout(sim, st.x, st.y - 14, `-${proj.damage}`, '#ffe675');
        proj.active = false;
        hitDummy = true;
        return true;
      }
    });
    if (hitDummy) continue;

    for (const m of sim.monsters) {
      if (!m.active || m.dyingTimer > 0 || proj.hitIds.includes(m.id)) continue;
      const { bodyTop, hitRadius } = getMonsterHitCapsule(m.kind);
      if (
        segmentToVerticalCapsuleDistSq(prevX, prevY, proj.x, proj.y, m.x, m.y - bodyTop, m.y) <=
        hitRadius * hitRadius
      ) {
        proj.hitIds.push(m.id);
        applyMonsterDamage(sim, m, proj.damage, proj.angle, proj.knockback, events, {
          burnDuration: proj.element === 'fire' || proj.element === 'ruby' ? 4.0 : undefined,
          slowDuration: proj.element === 'sapphire' ? 3.5 : undefined,
          poisonDuration: proj.element === 'emerald' ? 4.5 : undefined,
        });
        if (proj.pierceLeft > 0) {
          proj.pierceLeft -= 1;
        } else {
          proj.active = false;
          break;
        }
      }
    }
    if (!proj.active) continue;

    for (const animal of sim.animals) {
      if (!animal.active || animal.invulnTimer > 0 || proj.hitIds.includes(-animal.id)) continue;
      const aniTop =
        animal.kind === 'cow' || animal.kind === 'polar_bear' || animal.kind === 'deer' || animal.kind === 'gazelle'
          ? animal.y - 14
          : animal.y - 10;
      const aniRadius = animal.kind === 'cow' || animal.kind === 'polar_bear' ? 12 : 10;
      if (
        segmentToVerticalCapsuleDistSq(prevX, prevY, proj.x, proj.y, animal.x, aniTop, animal.y) <=
        aniRadius * aniRadius
      ) {
        proj.hitIds.push(-animal.id);
        const dmg = Math.max(1, Math.round(proj.damage));
        const outcome = applyAnimalHit(animal, dmg, prevX, prevY, proj.knockback * 0.85);
        spawnParticleBurst(sim, animal.x, animal.y - 3, 6, proj.glowColor ?? '#ffe0b2', 'spark');
        spawnCallout(sim, animal.x, animal.y - 12, `-${dmg}`, '#ffe675');
        if (outcome.killed) {
          events.animalKilled = true;
          triggerHitStop(sim, 0.036);
          triggerScreenShake(sim, 1.8, 0.12);
          spawnParticleBurst(sim, animal.x, animal.y, 11, '#ffd49e', 'petal');
          const drops = rollAnimalDrops(animal);
          for (let i = 0; i < drops.length; i++) {
            spawnWorldDrop(sim, animal.x + (i - 0.5) * 5, animal.y, drops[i].itemId, drops[i].count);
          }
        } else {
          events.animalHit = true;
          triggerHitStop(sim, 0.03);
        }
        if (proj.pierceLeft > 0) {
          proj.pierceLeft -= 1;
        } else {
          proj.active = false;
          break;
        }
      }
    }
    if (!proj.active) continue;

    if (isSimProjectileBlocked(sim, proj.x, proj.y)) {
      proj.active = false;
      spawnParticleBurst(sim, proj.x, proj.y, 4, proj.glowColor ?? proj.color, 'spark');
      continue;
    }
  }

  const attachedWbSlots = getAttachedWheelbarrow(sim)?.slots ?? [];
  const magnetBuffMult = getBuffPower(sim, 'magnet', 1);
  const pickupMagnetRange = 34 * accBonuses.pickupRadiusMult * petBonuses.pickupRadiusMult * magnetBuffMult;
  for (const drop of sim.drops) {
    if (!drop.active) continue;
    drop.age += dt;
    if (drop.age >= DROP_LIFETIME_SECONDS) {
      drop.active = false;
      continue;
    }

    const dx = p.x - drop.x;
    const dy = p.y - drop.y;
    const dist = Math.hypot(dx, dy);
    const canPickNow = drop.age >= drop.pickupDelay;

    if (canPickNow && dist < pickupMagnetRange && canFitItemInCarryOrCart(sim, drop.itemId)) {
      const pull = 160 + (1 - dist / pickupMagnetRange) * 160;
      drop.vx += (dx / Math.max(1, dist)) * pull * dt;
      drop.vy += (dy / Math.max(1, dist)) * pull * dt;
      drop.vx *= Math.pow(0.08, dt);
      drop.vy *= Math.pow(0.08, dt);
      drop.x += drop.vx * dt;
      drop.y += drop.vy * dt;
      drop.z = Math.max(2, drop.z - 20 * dt);
    } else {
      drop.x += drop.vx * dt;
      drop.y += drop.vy * dt;
      drop.vx *= Math.pow(0.18, dt);
      drop.vy *= Math.pow(0.18, dt);
      drop.vz -= 160 * dt;
      drop.z += drop.vz * dt;
      if (drop.z < 0) {
        drop.z = 0;
        drop.vz = -drop.vz * 0.3;
        if (Math.abs(drop.vz) < 10) drop.vz = 0;
      }
    }

    if (canPickNow && dist < 12) {
      const added = addItemToInventory(p.hotbar, p.backpack, drop.itemId, drop.count, attachedWbSlots);
      if (added > 0) {
        events.itemPicked = true;
        sim.pickupComboCount = sim.pickupComboTimer > 0 ? Math.min(10, sim.pickupComboCount + 1) : 1;
        sim.pickupComboTimer = 1.8;
        events.pickupComboCount = sim.pickupComboCount;
        discoverItem(sim, drop.itemId, events);
        spawnCallout(
          sim,
          drop.x,
          drop.y - 10,
          `+${added} ${ITEM_DEFINITIONS[drop.itemId].shortName}`,
          '#e4ffd6',
        );
        drop.count -= added;
        if (drop.count <= 0) drop.active = false;
      }
    }
  }

  for (const c of sim.callouts) {
    if (!c.active) continue;
    c.life -= dt;
    if (c.life <= 0) {
      c.active = false;
      continue;
    }
    c.y += c.vy * dt;
  }

  const dispX = p.x - camTrackStartX;
  const dispY = p.y - camTrackStartY;
  if (sim.activeZone === camTrackZone && Math.abs(dispX) < 48 && Math.abs(dispY) < 48) {
    sim.cameraX += dispX;
    sim.cameraY += dispY;
  }
  const leadX = Math.cos(p.facingAngle) * 10;
  const leadY = Math.sin(p.facingAngle) * 7;
  const targetCamX = p.x + leadX - WORLD_WIDTH / 2;
  const targetCamY = p.y + leadY - WORLD_HEIGHT / 2;
  const camAlpha = 1 - Math.exp(-9.5 * dt);
  sim.cameraX += (targetCamX - sim.cameraX) * camAlpha;
  sim.cameraY += (targetCamY - sim.cameraY) * camAlpha;

  return events;
}

export function getHudSnapshot(sim: GameSimulation): HudSnapshot {
  const p = sim.player;
  const selected = p.hotbar[p.activeHotbarIndex];
  const ptx = Math.floor(p.x / TILE_SIZE);
  const pty = Math.floor(p.y / TILE_SIZE);
  const biome = getBiomeAt(ptx, pty, sim.worldSeed);
  const currentSite =
    sim.activeZone === 'surface'
      ? getSiteReservationAt(ptx, pty, sim.worldSeed, sim.worldGenConfig)
      : null;
  const currentPoi =
    sim.activeZone === 'surface' && !currentSite
      ? getMicroPoiReservationAt(ptx, pty, sim.worldSeed, sim.worldGenConfig)
      : null;
  const openChest = sim.openChestKey ? sim.structuresByTile.get(sim.openChestKey) : null;
  const openFurnace = sim.openFurnaceKey ? sim.structuresByTile.get(sim.openFurnaceKey) : null;
  const openWorkbench = sim.openWorkbenchKey ? sim.structuresByTile.get(sim.openWorkbenchKey) : null;
  const accessibleWb = getAccessibleWheelbarrow(sim);
  const structSize = sim.structuresByTile.size;
  const surfStructSize =
    sim.activeZone === 'mine' && sim.surfaceSnapshot ? sim.surfaceSnapshot.structuresByTile.size : 0;
  const farmSize = sim.farmPlotsByTile.size;
  const surfFarmSize =
    sim.activeZone === 'mine' && sim.surfaceSnapshot ? sim.surfaceSnapshot.farmPlotsByTile.size : 0;

  let structCache = sim._hudStructCache;
  if (
    !structCache ||
    structCache.zone !== sim.activeZone ||
    structCache.structSize !== structSize ||
    structCache.surfStructSize !== surfStructSize
  ) {
    const placedKindSet = new Set<StructureKind>();
    for (const st of sim.structuresByTile.values()) placedKindSet.add(st.kind);
    if (sim.activeZone === 'mine' && sim.surfaceSnapshot) {
      for (const st of sim.surfaceSnapshot.structuresByTile.values()) placedKindSet.add(st.kind);
    }
    structCache = {
      zone: sim.activeZone,
      structSize,
      surfStructSize,
      farmSize: -1,
      surfFarmSize: -1,
      hasFarmPlot: structCache?.hasFarmPlot ?? false,
      placedKindSet,
      placedStructureKinds: Array.from(placedKindSet),
    };
    sim._hudStructCache = structCache;
  }

  if (
    structCache.farmSize !== farmSize ||
    structCache.surfFarmSize !== surfFarmSize ||
    (!structCache.hasFarmPlot && (farmSize > 0 || surfFarmSize > 0))
  ) {
    let hasFarmPlot = false;
    for (const fp of sim.farmPlotsByTile.values()) {
      if (fp.cropKind) {
        hasFarmPlot = true;
        break;
      }
    }
    if (!hasFarmPlot && sim.activeZone === 'mine' && sim.surfaceSnapshot) {
      for (const fp of sim.surfaceSnapshot.farmPlotsByTile.values()) {
        if (fp.cropKind) {
          hasFarmPlot = true;
          break;
        }
      }
    }
    structCache.farmSize = farmSize;
    structCache.surfFarmSize = surfFarmSize;
    structCache.hasFarmPlot = hasFarmPlot;
  }

  const { placedKindSet, placedStructureKinds, hasFarmPlot } = structCache;

  if (
    !sim._hudCache ||
    sim._hudCache.recipeCount !== sim.unlockedRecipeIds.size ||
    sim._hudCache.itemCount !== sim.discoveredItems.size ||
    sim._hudCache.brokenCount !== sim.brokenPrimordialStones.size ||
    sim._hudCache.readCount !== sim.readPrimordialStones.size
  ) {
    sim._hudCache = {
      recipeCount: sim.unlockedRecipeIds.size,
      itemCount: sim.discoveredItems.size,
      brokenCount: sim.brokenPrimordialStones.size,
      readCount: sim.readPrimordialStones.size,
      unlockedRecipeIds: Array.from(sim.unlockedRecipeIds),
      discoveredItems: Array.from(sim.discoveredItems),
      brokenPrimordialStones: Array.from(sim.brokenPrimordialStones).sort((a, b) => a - b),
      readPrimordialStones: Array.from(sim.readPrimordialStones).sort((a, b) => a - b),
    };
  }
  const nearbyStations = scanNearbyStations(sim);
  return {
    hp: Math.round(p.hp),
    maxHp: p.maxHp,
    mana: Math.round(p.mana),
    maxMana: p.maxMana,
    hunger: Math.round(p.hunger),
    maxHunger: p.maxHunger,
    dayNumber: sim.dayNumber,
    dayPhaseLabel: getDayPhaseLabel(sim.dayProgress),
    weather: sim.weather,
    biomeLabel:
      sim.activeZone === 'mine'
        ? `Mina · Nv. ${sim.mineFloor}`
        : currentSite &&
            (currentSite.kind === 'village' ||
              currentSite.kind === 'temple' ||
              currentSite.kind === 'ruin' ||
              currentSite.kind === 'outpost' ||
              currentSite.kind === 'shrine')
          ? getWorldSiteName(currentSite)
          : currentPoi
            ? `${getMicroPoiTitle(currentPoi)}`
            : BIOME_PALETTES[biome].label,
    activeZone: sim.activeZone,
    mineFloor: sim.mineFloor,
    activeHotbarIndex: p.activeHotbarIndex,
    hotbar: p.hotbar.map((s) => (s ? { ...s } : null)),
    backpack: p.backpack.map((s) => (s ? { ...s } : null)),
    accessories: p.accessories.map((s) => (s ? { ...s } : null)),
    equipment: p.equipment.map((s) => (s ? { ...s } : null)),
    selectedItemId: selected?.itemId ?? null,
    nearWorkbench: nearbyStations.workbench,
    nearCampfire: nearbyStations.campfire,
    nearFurnace: nearbyStations.furnace,
    nearAnvil: nearbyStations.anvil,
    nearAlchemyTable: nearbyStations.alchemy_table,
    nearLoom: nearbyStations.loom,
    nearArcaneTable: nearbyStations.arcane_table,
    nearWater: isNearWater(sim),
    interactTarget: getInteractTargetPreview(sim),
    nearInteractable: canInteractNearby(sim),
    openChestKey: openChest ? sim.openChestKey : null,
    openChestSlots: openChest?.chestSlots ? openChest.chestSlots.map((s) => (s ? { ...s } : null)) : null,
    openFurnaceKey: openFurnace?.kind === 'furnace' ? sim.openFurnaceKey : null,
    openFurnaceState:
      openFurnace?.kind === 'furnace'
        ? (() => {
            const fs = openFurnace.furnace ?? createEmptyFurnaceState();
            return {
              fuel: fs.fuel ? { ...fs.fuel } : null,
              input: fs.input ? { ...fs.input } : null,
              output: fs.output ? { ...fs.output } : null,
              burnTime: fs.burnTime,
              burnDuration: fs.burnDuration,
              smeltProgress: fs.smeltProgress,
              smeltDuration: fs.smeltDuration,
              activeInputId: fs.activeInputId,
            };
          })()
        : null,
    openWorkbenchKey:
      openWorkbench &&
      (isWorkbenchStructureKind(openWorkbench.kind) ||
        openWorkbench.kind === 'anvil' ||
        openWorkbench.kind === 'alchemy_table' ||
        openWorkbench.kind === 'loom' ||
        openWorkbench.kind === 'arcane_table')
        ? sim.openWorkbenchKey
        : null,
    openStationKind:
      openWorkbench &&
      (isWorkbenchStructureKind(openWorkbench.kind) ||
        openWorkbench.kind === 'anvil' ||
        openWorkbench.kind === 'alchemy_table' ||
        openWorkbench.kind === 'loom' ||
        openWorkbench.kind === 'arcane_table')
        ? ((isWorkbenchStructureKind(openWorkbench.kind)
            ? 'workbench'
            : openWorkbench.kind) as ModalCraftStationKind)
        : null,
    openGuideNpcId: (() => {
      const gn =
        sim.openGuideNpcId !== null
          ? sim.npcs.find((n) => n.id === sim.openGuideNpcId && !n.petrified)
          : undefined;
      return gn ? gn.id : null;
    })(),
    openGuideNpc: (() => {
      const gn =
        sim.openGuideNpcId !== null
          ? sim.npcs.find((n) => n.id === sim.openGuideNpcId && !n.petrified)
          : undefined;
      return gn ? { id: gn.id, name: gn.name, role: gn.role } : null;
    })(),
    tetherActive: sim.tetherTarget !== null,
    tetherLabel: getTetheredTargetLabel(sim),
    wheelbarrowSlots: accessibleWb ? accessibleWb.slots.map((s) => (s ? { ...s } : null)) : null,
    hasAttachedWheelbarrow: Boolean(getAttachedWheelbarrow(sim)),
    ridingBoat: Boolean(
      sim.activeZone === 'surface' &&
        sim.ridingBoatId &&
        sim.boats.some((b) => b.id === sim.ridingBoatId),
    ),
    backpackUnlocked: p.backpack.length > 0,
    inventoryOpen: sim.inventoryOpen,
    gameOver: sim.gameOver,
    monstersDefeated: sim.monstersDefeated,
    itemsCrafted: sim.itemsCrafted,
    treesChopped: sim.treesChopped,
    dashCooldownRatio:
      p.dashCooldown > 0
        ? Math.min(1, p.dashCooldown / (0.85 * computeTotalGearBonuses(p.equipment, p.accessories).dashCooldownMult))
        : 0,
    dashActive: p.dashTimer > 0,
    activeBuffs: p.activeBuffs.map((b) => ({ ...b })),
    unlockedRecipeIds: sim._hudCache.unlockedRecipeIds,
    recentRecipeUnlock: sim.recentRecipeUnlock
      ? { recipeId: sim.recentRecipeUnlock.recipeId, title: sim.recentRecipeUnlock.title }
      : null,
    objectives: computeCampObjectives(sim, placedKindSet),
    discoveredItems: sim._hudCache.discoveredItems,
    placedStructureKinds,
    hasFarmPlot,
    smartCursor: sim.smartCursor,
    buildMode: sim.buildMode,
    buildEraseMode: sim.buildEraseMode,
    placementRotation: sim.placementRotation,
    selectedRotatable: Boolean(selected && ITEM_DEFINITIONS[selected.itemId]?.placeKind && isStructureRotatable(ITEM_DEFINITIONS[selected.itemId].placeKind)),
    nearRotatableStructure: Boolean(
      (!selected ||
        !ITEM_DEFINITIONS[selected.itemId]?.placeKind ||
        isStructureRotatable(ITEM_DEFINITIONS[selected.itemId].placeKind)) &&
        findNearestRotatableStructure(sim, 44),
    ),
    buildGuideCount: sim.buildGuide.length,
    selectedStockCount: selected ? getCarryItemStock(sim, selected.itemId) : 0,
    activeBoss: (() => {
      if (sim.activeZone !== 'surface') return null;
      const boss = sim.monsters.find(
        (m) => m.active && m.kind === 'flash_sentinel' && m.dyingTimer <= 0,
      );
      if (!boss) return null;
      return {
        kind: 'flash_sentinel',
        name: 'El Centinela del Destello',
        hp: Math.max(0, Math.round(boss.hp)),
        maxHp: Math.max(1, Math.round(boss.maxHp)),
        phase: boss.bossPhase ?? 1,
        attackCue:
          boss.state === 'windup'
            ? boss.bossAttackMode === 'flash'
              ? '¡Destello Petrificante! Busca cobertura'
              : boss.bossAttackMode === 'lunge'
                ? '¡Embestida Colosal!'
                : '¡Andanada Solar!'
            : null,
      };
    })(),
    bossSummonActive: Boolean(sim.bossSummon && sim.activeZone === 'surface'),
    firstBossDefeated: sim.firstBossDefeated,
    openPetId:
      sim.openPetId && sim.pets.some((pt) => pt.id === sim.openPetId) ? sim.openPetId : null,
    pets: buildHudPetSummaries(sim.pets),
    maxActivePets: getMaxActivePets(p.accessories, p.equipment),
    brokenPrimordialStoneCount: sim.brokenPrimordialStones.size,
    brokenPrimordialStones: sim._hudCache.brokenPrimordialStones,
    readPrimordialStones: sim._hudCache.readPrimordialStones,
    openPrimordialStoneIndex: sim.openPrimordialStoneIndex,
  };
}
