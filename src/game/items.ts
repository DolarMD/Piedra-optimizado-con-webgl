import { BATCH1_ITEM_DEFINITIONS, BATCH1_RECIPES, BATCH1_SMELT_RECIPES } from './catalog/batch1MineralsAndGems';
import {
  BATCH2_ITEM_DEFINITIONS,
  BATCH2_RECIPES,
  BATCH2_SMELT_RECIPES,
} from './catalog/batch2AlchemyNatureAndDecor';
import {
  BATCH3_ITEM_DEFINITIONS,
  BATCH3_RECIPES,
  BATCH3_SMELT_RECIPES,
} from './catalog/batch3GameplayExpansion';
import { CORE_ITEM_DEFINITIONS, CORE_RECIPES } from './catalog/coreItems';
import {
  type FurnaceSmeltSpec,
  filterCraftingRecipes,
  normalizeSearchText,
} from './catalog/generators';
import {
  type MaterialPalette,
  type MaterialStructureMeta,
  STONE_ARROW_ITEM_IDS,
  STONE_ITEM_DEFINITIONS,
  STONE_RAW_ITEM_IDS,
  STONE_RECIPES,
  STONE_ROCK_BY_ID,
  STONE_ROCK_SPECS,
  WOOD_ARROW_ITEM_IDS,
  WOOD_ITEM_DEFINITIONS,
  WOOD_LOG_ITEM_IDS,
  WOOD_RECIPES,
  WOOD_SPECIES_BY_ID,
  WOOD_SPECIES_SPECS,
  getMaterialFloorMeta,
  getMaterialStructureMaxHp,
  getMaterialStructureMeta,
  getRockBaseHp,
  getRockRequiredTier,
  getWoodItemForTreeSpecies,
  isBarrelStructureKind,
  isBedStructureKind,
  isBookshelfStructureKind,
  isBrazierStructureKind,
  isBrickWallStructureKind,
  isFenceStructureKind,
  isGateStructureKind,
  isPillarStructureKind,
  isPlanterStructureKind,
  isStatueStructureKind,
  isStoneRawItemId,
  isWallStructureKind,
  isWardrobeStructureKind,
  isWoodBenchKind,
  isWoodChairKind,
  isWoodChestKind,
  isWoodLogItemId,
  isWoodSignpostKind,
  isWoodTableKind,
  isWorkbenchStructureKind,
} from './catalog/materialBundles';
import {
  STONE_AND_MINE_ITEM_DEFINITIONS,
  STONE_AND_MINE_RECIPES,
  STONE_AND_MINE_SMELT_RECIPES,
} from './catalog/stoneAndMineExpansion';
import type {
  CraftingRecipe,
  CraftingStationId,
  EquipSlotKind,
  EquipmentVisuals,
  FloorKind,
  FurnaceState,
  InventorySlot,
  ItemDefinition,
  ItemId,
  OreKind,
  StructureFootprint,
  StructureKind,
  TreeEntity,
} from './types';

export {
  STONE_ARROW_ITEM_IDS,
  STONE_RAW_ITEM_IDS,
  STONE_ROCK_BY_ID,
  STONE_ROCK_SPECS,
  WOOD_ARROW_ITEM_IDS,
  WOOD_LOG_ITEM_IDS,
  WOOD_SPECIES_BY_ID,
  WOOD_SPECIES_SPECS,
  filterCraftingRecipes,
  getMaterialFloorMeta,
  getMaterialStructureMaxHp,
  getMaterialStructureMeta,
  getRockBaseHp,
  getRockRequiredTier,
  getWoodItemForTreeSpecies,
  isBarrelStructureKind,
  isBedStructureKind,
  isBookshelfStructureKind,
  isBrazierStructureKind,
  isBrickWallStructureKind,
  isFenceStructureKind,
  isGateStructureKind,
  isPillarStructureKind,
  isPlanterStructureKind,
  isStatueStructureKind,
  isStoneRawItemId,
  isWallStructureKind,
  isWardrobeStructureKind,
  isWoodBenchKind,
  isWoodChairKind,
  isWoodChestKind,
  isWoodLogItemId,
  isWoodSignpostKind,
  isWoodTableKind,
  isWorkbenchStructureKind,
  normalizeSearchText,
};
export type { FurnaceSmeltSpec, MaterialPalette, MaterialStructureMeta };

export const SAVE_STORAGE_KEY = 'pradera_serena_survival_v1';
export const MAX_ITEM_STACK = 999;
export const HOTBAR_SIZE = 5;
export const BACKPACK_SIZE = 0;
export const MAX_BACKPACK_SIZE = 15;
export const ACCESSORY_SIZE = 6;
export const EQUIPMENT_SIZE = 4;
export const EQUIPMENT_SLOT_ORDER: readonly EquipSlotKind[] = ['head', 'chest', 'boots', 'cape'];
export const EQUIPMENT_SLOT_LABELS: Record<EquipSlotKind, string> = {
  head: 'Sombrero / Casco',
  chest: 'Torso / Ropa',
  boots: 'Pantalón / Botas',
  cape: 'Capa',
};
export const CHEST_SIZE = 15;
export const WHEELBARROW_SIZE = 10;

export const ITEM_DEFINITIONS: Record<ItemId, ItemDefinition> = {
  ...CORE_ITEM_DEFINITIONS,
  ...BATCH1_ITEM_DEFINITIONS,
  ...BATCH2_ITEM_DEFINITIONS,
  ...BATCH3_ITEM_DEFINITIONS,
  ...WOOD_ITEM_DEFINITIONS,
  ...STONE_ITEM_DEFINITIONS,
  ...STONE_AND_MINE_ITEM_DEFINITIONS,
} as Record<ItemId, ItemDefinition>;

export const CRAFTING_RECIPES: CraftingRecipe[] = [
  ...CORE_RECIPES,
  ...BATCH1_RECIPES,
  ...BATCH2_RECIPES,
  ...BATCH3_RECIPES,
  ...WOOD_RECIPES,
  ...STONE_RECIPES,
  ...STONE_AND_MINE_RECIPES,
];

function isDiscoveredIngredient(
  itemId: ItemId,
  discoveredItems: ReadonlySet<ItemId>,
): boolean {
  if (discoveredItems.has(itemId)) return true;
  if (itemId === 'wood') {
    return WOOD_LOG_ITEM_IDS.some((id) => discoveredItems.has(id));
  }
  if (itemId === 'stone') {
    return STONE_RAW_ITEM_IDS.some((id) => discoveredItems.has(id));
  }
  return false;
}

export function isRecipeUnlocked(
  recipe: CraftingRecipe,
  discoveredItems: ReadonlySet<ItemId>,
): boolean {
  if (recipe.starterUnlocked) return true;
  if (recipe.unlockItems && recipe.unlockItems.length > 0) {
    return recipe.unlockItems.some((itemId) => isDiscoveredIngredient(itemId, discoveredItems));
  }
  return recipe.ingredients.every((ing) => isDiscoveredIngredient(ing.itemId, discoveredItems));
}

export function createStarterHotbar(): Array<InventorySlot | null> {
  return [
    { itemId: 'wood_axe', count: 1 },
    { itemId: 'wood_pick', count: 1 },
    { itemId: 'scythe', count: 1 },
    { itemId: 'berry', count: 3 },
    { itemId: 'monolith_pedestal', count: 1 },
  ];
}

export function createEmptyBackpack(size = BACKPACK_SIZE): Array<InventorySlot | null> {
  return Array.from({ length: size }, () => null);
}

export function createEmptyAccessorySlots(): Array<InventorySlot | null> {
  return Array.from({ length: ACCESSORY_SIZE }, () => null);
}

export function createEmptyEquipmentSlots(): Array<InventorySlot | null> {
  return Array.from({ length: EQUIPMENT_SIZE }, () => null);
}

export function resolveEquipmentVisuals(
  equipment: Array<InventorySlot | null> | undefined,
  accessories: Array<InventorySlot | null> | undefined,
  backpackUnlocked: boolean,
): EquipmentVisuals {
  const head = equipment?.[0]?.itemId ?? 'none';
  const chest = equipment?.[1]?.itemId ?? 'none';
  const boots = equipment?.[2]?.itemId ?? 'none';
  const cape = equipment?.[3]?.itemId ?? 'none';
  let scarf: ItemId | 'none' = 'none';
  let goggles = false;
  let belt = false;
  if (accessories) {
    for (const s of accessories) {
      if (!s) continue;
      if (scarf === 'none' && (s.itemId === 'red_scarf' || s.itemId === 'blue_scarf' || s.itemId === 'amber_scarf')) {
        scarf = s.itemId;
      } else if (s.itemId === 'adventurer_goggles') {
        goggles = true;
      } else if (s.itemId === 'utility_belt') {
        belt = true;
      }
    }
  }
  return {
    head,
    chest,
    boots,
    cape,
    scarf,
    goggles,
    belt,
    backpack: backpackUnlocked,
  };
}

export interface ComputedAccessoryBonuses {
  moveSpeedMult: number;
  dashCooldownMult: number;
  mightMult: number;
  damageReduction: number;
  bonusMaxHp: number;
  pickupRadiusMult: number;
  lightRadiusBonus: number;
  passiveRegen: number;
  hungerDrainMult: number;
  swingSpeedMult: number;
  manaRegenBonus: number;
  slowDurationMult: number;
  equippedIds: ItemId[];
}

export function computeAccessoryBonuses(
  accessories: Array<InventorySlot | null>,
): ComputedAccessoryBonuses {
  let moveSpeedBonus = 0;
  let dashCooldownMult = 1;
  let mightBonus = 0;
  let damageReduction = 0;
  let bonusMaxHp = 0;
  let pickupRadiusBonus = 0;
  let lightRadiusBonus = 0;
  let passiveRegen = 0;
  let hungerDrainMult = 1;
  let swingSpeedBonus = 0;
  let manaRegenBonus = 0;
  let slowDurationMult = 1;
  const seen = new Set<ItemId>();

  for (const slot of accessories) {
    if (!slot) continue;
    if (seen.has(slot.itemId)) continue;
    const eff = ITEM_DEFINITIONS[slot.itemId]?.accessoryEffect;
    if (!eff) continue;
    seen.add(slot.itemId);
    if (eff.moveSpeedMult) moveSpeedBonus += eff.moveSpeedMult - 1;
    if (eff.dashCooldownMult) dashCooldownMult *= eff.dashCooldownMult;
    if (eff.mightMult) mightBonus += eff.mightMult - 1;
    if (eff.damageReduction) damageReduction += eff.damageReduction;
    if (eff.bonusMaxHp) bonusMaxHp += eff.bonusMaxHp;
    if (eff.pickupRadiusMult) pickupRadiusBonus += eff.pickupRadiusMult - 1;
    if (eff.lightRadiusBonus) lightRadiusBonus += eff.lightRadiusBonus;
    if (eff.passiveRegen) passiveRegen += eff.passiveRegen;
    if (eff.hungerDrainMult) hungerDrainMult *= eff.hungerDrainMult;
    if (eff.swingSpeedMult) swingSpeedBonus += eff.swingSpeedMult - 1;
    if (eff.manaRegenBonus) manaRegenBonus += eff.manaRegenBonus;
    if (eff.slowDurationMult) slowDurationMult *= eff.slowDurationMult;
  }

  return {
    moveSpeedMult: 1 + moveSpeedBonus,
    dashCooldownMult: Math.max(0.4, dashCooldownMult),
    mightMult: 1 + mightBonus,
    damageReduction: Math.min(0.7, damageReduction),
    bonusMaxHp,
    pickupRadiusMult: 1 + pickupRadiusBonus,
    lightRadiusBonus,
    passiveRegen,
    hungerDrainMult: Math.max(0.4, hungerDrainMult),
    swingSpeedMult: 1 + swingSpeedBonus,
    manaRegenBonus,
    slowDurationMult: Math.max(0.15, slowDurationMult),
    equippedIds: Array.from(seen),
  };
}

export function computeTotalGearBonuses(
  equipment: Array<InventorySlot | null>,
  accessories: Array<InventorySlot | null>,
): ComputedAccessoryBonuses {
  return computeAccessoryBonuses([...equipment, ...accessories]);
}

export function createEmptyChestSlots(): Array<InventorySlot | null> {
  return Array.from({ length: CHEST_SIZE }, () => null);
}

export function createEmptyWheelbarrowSlots(): Array<InventorySlot | null> {
  return Array.from({ length: WHEELBARROW_SIZE }, () => null);
}

export function createEmptyFurnaceState(): FurnaceState {
  return {
    fuel: null,
    input: null,
    output: null,
    burnTime: 0,
    burnDuration: 0,
    smeltProgress: 0,
    smeltDuration: 3.5,
    activeInputId: null,
  };
}

export const FURNACE_SMELT_RECIPES: FurnaceSmeltSpec[] = [
  {
    inputId: 'copper_ore',
    inputCount: 2,
    outputId: 'copper_ingot',
    outputCount: 1,
    durationSeconds: 3.8,
  },
  {
    inputId: 'iron_ore',
    inputCount: 3,
    outputId: 'iron_ingot',
    outputCount: 1,
    durationSeconds: 5.0,
  },
  ...BATCH1_SMELT_RECIPES,
  ...BATCH2_SMELT_RECIPES,
  ...BATCH3_SMELT_RECIPES,
  ...STONE_AND_MINE_SMELT_RECIPES,
];

export function getFurnaceSmeltSpec(itemId: ItemId | null | undefined): FurnaceSmeltSpec | null {
  if (!itemId) return null;
  return FURNACE_SMELT_RECIPES.find((spec) => spec.inputId === itemId) ?? null;
}

export function getFurnaceFuelDuration(itemId: ItemId | null | undefined): number {
  if (itemId === 'coal') return 14.0;
  if (isWoodLogItemId(itemId)) return 3.5;
  return 0;
}

export function countItemInInventory(
  hotbar: Array<InventorySlot | null>,
  backpack: Array<InventorySlot | null>,
  itemId: ItemId,
  extraSlots: Array<InventorySlot | null> = [],
): number {
  let total = 0;
  for (const s of hotbar) {
    if (s && s.itemId === itemId) total += s.count;
  }
  for (const s of backpack) {
    if (s && s.itemId === itemId) total += s.count;
  }
  for (const s of extraSlots) {
    if (s && s.itemId === itemId) total += s.count;
  }
  return total;
}

export function addItemToInventory(
  hotbar: Array<InventorySlot | null>,
  backpack: Array<InventorySlot | null>,
  itemId: ItemId,
  amount: number,
  extraSlots: Array<InventorySlot | null> = [],
): number {
  let remaining = amount;
  const maxStack = ITEM_DEFINITIONS[itemId].maxStack;

  for (const s of hotbar) {
    if (remaining <= 0) break;
    if (s && s.itemId === itemId && s.count < maxStack) {
      const add = Math.min(remaining, maxStack - s.count);
      s.count += add;
      remaining -= add;
    }
  }
  for (const s of backpack) {
    if (remaining <= 0) break;
    if (s && s.itemId === itemId && s.count < maxStack) {
      const add = Math.min(remaining, maxStack - s.count);
      s.count += add;
      remaining -= add;
    }
  }
  for (const s of extraSlots) {
    if (remaining <= 0) break;
    if (s && s.itemId === itemId && s.count < maxStack) {
      const add = Math.min(remaining, maxStack - s.count);
      s.count += add;
      remaining -= add;
    }
  }
  for (let i = 0; i < hotbar.length && remaining > 0; i++) {
    if (!hotbar[i]) {
      const add = Math.min(remaining, maxStack);
      hotbar[i] = { itemId, count: add };
      remaining -= add;
    }
  }
  for (let i = 0; i < backpack.length && remaining > 0; i++) {
    if (!backpack[i]) {
      const add = Math.min(remaining, maxStack);
      backpack[i] = { itemId, count: add };
      remaining -= add;
    }
  }
  for (let i = 0; i < extraSlots.length && remaining > 0; i++) {
    if (!extraSlots[i]) {
      const add = Math.min(remaining, maxStack);
      extraSlots[i] = { itemId, count: add };
      remaining -= add;
    }
  }

  return amount - remaining;
}

export function consumeItemFromInventory(
  hotbar: Array<InventorySlot | null>,
  backpack: Array<InventorySlot | null>,
  itemId: ItemId,
  amount: number,
  extraSlots: Array<InventorySlot | null> = [],
): boolean {
  if (countItemInInventory(hotbar, backpack, itemId, extraSlots) < amount) return false;
  let remaining = amount;

  for (let i = extraSlots.length - 1; i >= 0 && remaining > 0; i--) {
    const s = extraSlots[i];
    if (s && s.itemId === itemId) {
      const take = Math.min(remaining, s.count);
      s.count -= take;
      remaining -= take;
      if (s.count <= 0) extraSlots[i] = null;
    }
  }
  for (let i = backpack.length - 1; i >= 0 && remaining > 0; i--) {
    const s = backpack[i];
    if (s && s.itemId === itemId) {
      const take = Math.min(remaining, s.count);
      s.count -= take;
      remaining -= take;
      if (s.count <= 0) backpack[i] = null;
    }
  }
  for (let i = hotbar.length - 1; i >= 0 && remaining > 0; i--) {
    const s = hotbar[i];
    if (s && s.itemId === itemId) {
      const take = Math.min(remaining, s.count);
      s.count -= take;
      remaining -= take;
      if (s.count <= 0) hotbar[i] = null;
    }
  }
  return true;
}

export function buildInventoryCountMap(
  hotbar: Array<InventorySlot | null>,
  backpack: Array<InventorySlot | null>,
  extraSlots: Array<InventorySlot | null> = [],
): Map<ItemId, number> {
  const counts = new Map<ItemId, number>();
  for (const s of hotbar) {
    if (s) counts.set(s.itemId, (counts.get(s.itemId) ?? 0) + s.count);
  }
  for (const s of backpack) {
    if (s) counts.set(s.itemId, (counts.get(s.itemId) ?? 0) + s.count);
  }
  for (const s of extraSlots) {
    if (s) counts.set(s.itemId, (counts.get(s.itemId) ?? 0) + s.count);
  }
  return counts;
}

export function getRecipeIngredientCountFromMap(
  counts: ReadonlyMap<ItemId, number>,
  itemId: ItemId,
): number {
  if (itemId === 'wood') {
    let total = 0;
    for (const woodId of WOOD_LOG_ITEM_IDS) {
      total += counts.get(woodId) ?? 0;
    }
    return total;
  }
  if (itemId === 'stone') {
    let total = 0;
    for (const rockId of STONE_RAW_ITEM_IDS) {
      total += counts.get(rockId) ?? 0;
    }
    return total;
  }
  return counts.get(itemId) ?? 0;
}

export function countRecipeIngredientInInventory(
  hotbar: Array<InventorySlot | null>,
  backpack: Array<InventorySlot | null>,
  itemId: ItemId,
  extraSlots: Array<InventorySlot | null> = [],
): number {
  const matcher =
    itemId === 'wood' ? isWoodLogItemId : itemId === 'stone' ? isStoneRawItemId : null;
  if (!matcher) {
    return countItemInInventory(hotbar, backpack, itemId, extraSlots);
  }
  let total = 0;
  for (const s of hotbar) {
    if (s && matcher(s.itemId)) total += s.count;
  }
  for (const s of backpack) {
    if (s && matcher(s.itemId)) total += s.count;
  }
  for (const s of extraSlots) {
    if (s && matcher(s.itemId)) total += s.count;
  }
  return total;
}

function consumeRecipeIngredient(
  hotbar: Array<InventorySlot | null>,
  backpack: Array<InventorySlot | null>,
  itemId: ItemId,
  amount: number,
  extraSlots: Array<InventorySlot | null> = [],
): Array<{ itemId: ItemId; count: number }> | null {
  const matcher =
    itemId === 'wood' ? isWoodLogItemId : itemId === 'stone' ? isStoneRawItemId : null;
  if (!matcher) {
    if (!consumeItemFromInventory(hotbar, backpack, itemId, amount, extraSlots)) return null;
    return [{ itemId, count: amount }];
  }
  if (countRecipeIngredientInInventory(hotbar, backpack, itemId, extraSlots) < amount) {
    return null;
  }
  let remaining = amount;
  const taken: Array<{ itemId: ItemId; count: number }> = [];
  const takeFromList = (list: Array<InventorySlot | null>) => {
    for (let i = list.length - 1; i >= 0 && remaining > 0; i--) {
      const s = list[i];
      if (s && matcher(s.itemId)) {
        const take = Math.min(remaining, s.count);
        taken.push({ itemId: s.itemId, count: take });
        s.count -= take;
        remaining -= take;
        if (s.count <= 0) list[i] = null;
      }
    }
  };
  takeFromList(extraSlots);
  takeFromList(backpack);
  takeFromList(hotbar);
  return taken;
}

export function canCraftRecipeWithCounts(
  recipe: CraftingRecipe,
  counts: ReadonlyMap<ItemId, number>,
  nearWorkbench: boolean,
  nearCampfire: boolean,
  nearFurnace = false,
  nearbyStations?: Readonly<Partial<Record<CraftingStationId | 'water', boolean>>>,
): boolean {
  if (recipe.station === 'workbench' && !(nearWorkbench || nearbyStations?.workbench)) return false;
  if (recipe.station === 'campfire' && !(nearCampfire || nearbyStations?.campfire)) return false;
  if (recipe.station === 'furnace' && !(nearFurnace || nearbyStations?.furnace)) return false;
  if (
    recipe.station === 'anvil' ||
    recipe.station === 'alchemy_table' ||
    recipe.station === 'loom' ||
    recipe.station === 'arcane_table'
  ) {
    if (!nearbyStations?.[recipe.station]) return false;
  }
  if (recipe.requiresWater && !nearbyStations?.water) return false;
  for (const ing of recipe.ingredients) {
    if (getRecipeIngredientCountFromMap(counts, ing.itemId) < ing.count) return false;
  }
  return true;
}

export function canCraftRecipe(
  recipe: CraftingRecipe,
  hotbar: Array<InventorySlot | null>,
  backpack: Array<InventorySlot | null>,
  nearWorkbench: boolean,
  nearCampfire: boolean,
  extraSlots: Array<InventorySlot | null> = [],
  nearFurnace = false,
  nearbyStations?: Readonly<Partial<Record<CraftingStationId | 'water', boolean>>>,
): boolean {
  if (recipe.station === 'workbench' && !(nearWorkbench || nearbyStations?.workbench)) return false;
  if (recipe.station === 'campfire' && !(nearCampfire || nearbyStations?.campfire)) return false;
  if (recipe.station === 'furnace' && !(nearFurnace || nearbyStations?.furnace)) return false;
  if (
    recipe.station === 'anvil' ||
    recipe.station === 'alchemy_table' ||
    recipe.station === 'loom' ||
    recipe.station === 'arcane_table'
  ) {
    if (!nearbyStations?.[recipe.station]) return false;
  }
  if (recipe.requiresWater && !nearbyStations?.water) return false;
  return recipe.ingredients.every(
    (ing) => countRecipeIngredientInInventory(hotbar, backpack, ing.itemId, extraSlots) >= ing.count,
  );
}

export function craftRecipe(
  recipe: CraftingRecipe,
  hotbar: Array<InventorySlot | null>,
  backpack: Array<InventorySlot | null>,
  nearWorkbench: boolean,
  nearCampfire: boolean,
  extraSlots: Array<InventorySlot | null> = [],
  nearFurnace = false,
  nearbyStations?: Readonly<Partial<Record<CraftingStationId | 'water', boolean>>>,
): boolean {
  if (
    !canCraftRecipe(
      recipe,
      hotbar,
      backpack,
      nearWorkbench,
      nearCampfire,
      extraSlots,
      nearFurnace,
      nearbyStations,
    )
  ) {
    return false;
  }
  const allConsumed: Array<{ itemId: ItemId; count: number }> = [];
  for (const ing of recipe.ingredients) {
    const taken = consumeRecipeIngredient(hotbar, backpack, ing.itemId, ing.count, extraSlots);
    if (taken) {
      allConsumed.push(...taken);
    }
  }
  const added = addItemToInventory(hotbar, backpack, recipe.outputId, recipe.outputCount, extraSlots);
  if (added < recipe.outputCount) {
    if (added > 0) {
      consumeItemFromInventory(hotbar, backpack, recipe.outputId, added, extraSlots);
    }
    for (const slice of allConsumed) {
      addItemToInventory(hotbar, backpack, slice.itemId, slice.count, extraSlots);
    }
    return false;
  }
  return true;
}

export function isContainerStructureKind(kind: string | undefined): boolean {
  if (!kind) return false;
  if (kind === 'chest' || kind === 'wooden_barrel' || kind === 'miner_crate') return true;
  return Boolean(getMaterialStructureMeta(kind)?.isContainer);
}

export function isWaterWellKind(kind: string | undefined): boolean {
  return kind === 'village_well' || kind === 'town_fountain' || kind === 'stone_well';
}

export function isStructureRotatable(kind: StructureKind | undefined): boolean {
  const meta = getMaterialStructureMeta(kind);
  if (meta) return meta.rotatable;
  switch (kind) {
    case 'cozy_bed':
    case 'workbench':
    case 'alchemy_table':
    case 'loom':
    case 'arcane_table':
    case 'bookshelf':
    case 'oak_wardrobe':
    case 'flower_planter':
    case 'stone_planter':
    case 'wood_bench':
    case 'wood_chair':
    case 'chest':
    case 'hay_bale':
    case 'fence_gate':
    case 'ceramic_vase':
    case 'fossil_relic':
      return true;
    default:
      return false;
  }
}

export function isTorchStructureKind(kind: string | undefined): boolean {
  return (
    kind === 'torch' ||
    kind === 'amber_torch' ||
    kind === 'ruby_torch' ||
    kind === 'sapphire_torch' ||
    kind === 'emerald_torch' ||
    kind === 'amethyst_torch' ||
    kind === 'crystal_torch'
  );
}

export function isFloorKind(kind: string | undefined): kind is FloorKind {
  if (getMaterialFloorMeta(kind)) return true;
  return (
    kind === 'wood_floor' ||
    kind === 'stone_floor' ||
    kind === 'temple_floor' ||
    kind === 'mossy_floor' ||
    kind === 'silver_floor' ||
    kind === 'gold_floor' ||
    kind === 'brick_floor' ||
    kind === 'cobble_floor' ||
    kind === 'terracotta_floor' ||
    kind === 'mosaic_floor' ||
    kind === 'jade_mosaic_floor' ||
    kind === 'ceramic_tile_floor' ||
    kind === 'red_carpet' ||
    kind === 'blue_carpet'
  );
}

export function floorKindToItemId(kind: FloorKind): ItemId {
  const matFloor = getMaterialFloorMeta(kind);
  if (matFloor) return matFloor.itemId;
  switch (kind) {
    case 'stone_floor':
      return 'stone_floor';
    case 'temple_floor':
      return 'temple_floor';
    case 'mossy_floor':
      return 'mossy_floor';
    case 'silver_floor':
      return 'silver_floor';
    case 'gold_floor':
      return 'gold_floor';
    case 'brick_floor':
      return 'brick_floor';
    case 'cobble_floor':
      return 'cobble_floor';
    case 'terracotta_floor':
      return 'terracotta_floor';
    case 'mosaic_floor':
      return 'mosaic_floor';
    case 'jade_mosaic_floor':
      return 'jade_mosaic_floor';
    case 'ceramic_tile_floor':
      return 'ceramic_tile_floor';
    case 'red_carpet':
      return 'red_carpet';
    case 'blue_carpet':
      return 'blue_carpet';
    case 'wood_floor':
    default:
      return 'wood_floor';
  }
}

export function getStructureFootprint(kind: StructureKind, rotation = 0): StructureFootprint {
  const oddRot = Math.abs(rotation) % 2 === 1;
  const meta = getMaterialStructureMeta(kind);
  if (meta) {
    if (meta.footprint === '2x1') return oddRot ? { w: 1, h: 2 } : { w: 2, h: 1 };
    if (meta.footprint === '1x2') return oddRot ? { w: 2, h: 1 } : { w: 1, h: 2 };
    if (meta.footprint === '2x2') return { w: 2, h: 2 };
    return { w: 1, h: 1 };
  }
  switch (kind) {
    case 'wood_wall':
    case 'stone_wall':
    case 'silver_wall':
    case 'gold_wall':
    case 'brick_wall':
    case 'terracotta_wall':
    case 'hedge_wall':
    case 'mossy_wall':
    case 'wood_fence':
    case 'iron_fence':
    case 'fence_gate':
    case 'torch':
    case 'amber_torch':
    case 'ruby_torch':
    case 'sapphire_torch':
    case 'emerald_torch':
    case 'amethyst_torch':
    case 'crystal_torch':
    case 'lantern':
    case 'copper_lantern':
    case 'amber_lantern':
    case 'geode_lamp':
    case 'carved_monolith':
    case 'iron_brazier':
    case 'crystal_lamp':
    case 'wooden_barrel':
    case 'ceramic_vase':
    case 'fossil_relic':
    case 'mine_urn':
    case 'miner_crate':
    case 'flower_pot':
    case 'scarecrow_decor':
    case 'training_dummy':
    case 'trophy_pedestal':
    case 'sentinel_trophy':
    case 'signpost':
    case 'wood_chair':
    case 'stone_pillar':
    case 'anvil':
    case 'camp_banner':
    case 'crimson_flag':
    case 'royal_banner':
      return { w: 1, h: 1 };
    case 'chest':
    case 'hay_bale':
    case 'workbench':
    case 'alchemy_table':
    case 'loom':
    case 'arcane_table':
    case 'bookshelf':
    case 'oak_wardrobe':
    case 'flower_planter':
    case 'stone_planter':
    case 'wood_bench':
      return oddRot ? { w: 1, h: 2 } : { w: 2, h: 1 };
    case 'cozy_bed':
      return oddRot ? { w: 2, h: 1 } : { w: 1, h: 2 };
    case 'campfire':
    case 'furnace':
    case 'wood_table':
    case 'village_well':
    case 'stone_well':
    case 'ancient_altar':
    case 'monolith':
    case 'monolith_pedestal':
    case 'stone_statue':
    case 'windmill':
      return { w: 2, h: 2 };
    case 'market_stall':
    case 'town_fountain':
      return { w: 3, h: 2 };
    case 'primordial_stone':
      return { w: 7, h: 5 };
    default:
      return { w: 1, h: 1 };
  }
}

export function getTreeSizeVisualScale(sizeTier: TreeEntity['sizeTier'] = 'normal'): number {
  switch (sizeTier) {
    case 'tiny':
      return 0.56;
    case 'small':
      return 0.78;
    case 'large':
      return 1.38;
    case 'giant':
      return 1.95;
    default:
      return 1;
  }
}

export function getTreeWoodDropCount(sizeTier: TreeEntity['sizeTier'] = 'normal'): number {
  switch (sizeTier) {
    case 'tiny':
      return 2;
    case 'small':
      return 3;
    case 'large':
      return 5;
    case 'giant':
      return 8;
    default:
      return 3;
  }
}

export function getTreeFiberDropCount(
  sizeTier: TreeEntity['sizeTier'] = 'normal',
  toolTier = 1,
): number {
  switch (sizeTier) {
    case 'tiny':
    case 'small':
      return 1;
    case 'large':
      return toolTier >= 4 ? 3 : 2;
    case 'giant':
      return toolTier >= 4 ? 4 : 3;
    default:
      return toolTier >= 4 ? 2 : 1;
  }
}

export function getTreeAppleDropCount(sizeTier: TreeEntity['sizeTier'] = 'normal'): number {
  switch (sizeTier) {
    case 'tiny':
      return 1;
    case 'large':
      return 3;
    case 'giant':
      return 4;
    default:
      return 2;
  }
}

export function getTreeMaxHpForSpecies(
  species: TreeEntity['species'],
  sizeTier: TreeEntity['sizeTier'] = 'normal',
): number {
  let baseHp = 90;
  switch (species) {
    case 'apple':
    case 'birch':
    case 'blossom':
      baseHp = 72;
      break;
    case 'palm':
      baseHp = 82;
      break;
    case 'willow':
    case 'acacia':
      baseHp = 96;
      break;
    case 'oak':
    case 'maple':
      baseHp = 104;
      break;
    case 'pine':
    case 'cypress':
      baseHp = 114;
      break;
    case 'frost_pine':
      baseHp = 122;
      break;
    case 'redwood':
      baseHp = 136;
      break;
  }
  switch (sizeTier) {
    case 'tiny':
      return Math.round(baseHp * 0.58);
    case 'small':
      return Math.round(baseHp * 0.78);
    case 'large':
      return Math.round(baseHp * 1.4);
    case 'giant':
      return Math.round(baseHp * 2.15);
    default:
      return baseHp;
  }
}

export function getOreRequiredTier(oreKind: OreKind): number {
  switch (oreKind) {
    case 'crystal':
    case 'ruby':
      return 6;
    case 'gold':
    case 'sapphire':
    case 'emerald':
      return 5;
    case 'silver':
    case 'amethyst':
      return 4;
    case 'iron':
      return 3;
    case 'copper':
    case 'amber':
    case 'geode':
      return 2;
    case 'clay':
    case 'fossil':
    default:
      return 1;
  }
}

export function getRequiredPickLabel(reqTier: number): string {
  if (reqTier >= 7) return 'Pico Acero+';
  if (reqTier >= 6) return 'Pico Oro+';
  if (reqTier >= 5) return 'Pico Plata+';
  if (reqTier >= 4) return 'Pico Hierro+';
  if (reqTier >= 3) return 'Pico Cobre+';
  return 'Pico Piedra+';
}

export interface OreDropSpec {
  dropItemId: ItemId | null;
  sparkColor: string;
  smallStoneCount: number;
  mediumStoneCount: number;
  softVeinCount: number;
}

export const ORE_DROP_SPECS: Record<OreKind, OreDropSpec> = {
  stone: {
    dropItemId: null,
    sparkColor: '#fff4b8',
    smallStoneCount: 2,
    mediumStoneCount: 3,
    softVeinCount: 0,
  },
  coal: {
    dropItemId: 'coal',
    sparkColor: '#fff4b8',
    smallStoneCount: 1,
    mediumStoneCount: 2,
    softVeinCount: 1,
  },
  copper: {
    dropItemId: 'copper_ore',
    sparkColor: '#f29855',
    smallStoneCount: 1,
    mediumStoneCount: 2,
    softVeinCount: 1,
  },
  iron: {
    dropItemId: 'iron_ore',
    sparkColor: '#c7d8eb',
    smallStoneCount: 1,
    mediumStoneCount: 2,
    softVeinCount: 1,
  },
  silver: {
    dropItemId: 'silver_ore',
    sparkColor: '#e4f0ff',
    smallStoneCount: 1,
    mediumStoneCount: 2,
    softVeinCount: 1,
  },
  gold: {
    dropItemId: 'gold_ore',
    sparkColor: '#ffe066',
    smallStoneCount: 1,
    mediumStoneCount: 2,
    softVeinCount: 1,
  },
  crystal: {
    dropItemId: 'crystal',
    sparkColor: '#75f3ff',
    smallStoneCount: 1,
    mediumStoneCount: 2,
    softVeinCount: 1,
  },
  amethyst: {
    dropItemId: 'amethyst',
    sparkColor: '#cf8aff',
    smallStoneCount: 1,
    mediumStoneCount: 2,
    softVeinCount: 1,
  },
  emerald: {
    dropItemId: 'emerald',
    sparkColor: '#66f28a',
    smallStoneCount: 1,
    mediumStoneCount: 2,
    softVeinCount: 1,
  },
  sapphire: {
    dropItemId: 'sapphire',
    sparkColor: '#6bc4ff',
    smallStoneCount: 1,
    mediumStoneCount: 2,
    softVeinCount: 1,
  },
  ruby: {
    dropItemId: 'ruby',
    sparkColor: '#ff6678',
    smallStoneCount: 1,
    mediumStoneCount: 2,
    softVeinCount: 1,
  },
  clay: {
    dropItemId: 'clay_lump',
    sparkColor: '#d47c55',
    smallStoneCount: 1,
    mediumStoneCount: 2,
    softVeinCount: 2,
  },
  fossil: {
    dropItemId: 'fossil_shard',
    sparkColor: '#e8deb8',
    smallStoneCount: 1,
    mediumStoneCount: 2,
    softVeinCount: 1,
  },
  amber: {
    dropItemId: 'amber_chunk',
    sparkColor: '#ffbf47',
    smallStoneCount: 1,
    mediumStoneCount: 2,
    softVeinCount: 1,
  },
  geode: {
    dropItemId: 'geode',
    sparkColor: '#c285ff',
    smallStoneCount: 1,
    mediumStoneCount: 2,
    softVeinCount: 1,
  },
};

export function getStoneMaxHp(oreKind: OreKind, size: 'small' | 'medium'): number {
  const baseHp =
    oreKind === 'crystal' || oreKind === 'ruby'
      ? 184
      : oreKind === 'gold' || oreKind === 'sapphire'
        ? 168
        : oreKind === 'emerald' || oreKind === 'amethyst'
          ? 150
          : oreKind === 'silver'
            ? 132
            : oreKind === 'iron'
              ? 108
              : oreKind === 'copper'
                ? 80
                : oreKind === 'amber' || oreKind === 'geode'
                  ? 74
                  : oreKind === 'fossil'
                    ? 54
                    : oreKind === 'clay'
                      ? 38
                      : 48;
  const medBonus =
    oreKind === 'crystal' || oreKind === 'ruby'
      ? 62
      : oreKind === 'gold' || oreKind === 'sapphire'
        ? 58
        : oreKind === 'emerald' || oreKind === 'amethyst'
          ? 52
          : oreKind === 'silver'
            ? 48
            : oreKind === 'iron'
              ? 42
              : oreKind === 'copper'
                ? 30
                : oreKind === 'amber' || oreKind === 'geode'
                  ? 28
                  : oreKind === 'clay'
                    ? 20
                    : 26;
  return size === 'medium' ? baseHp + medBonus : baseHp;
}

export function getAxeTierWoodBonus(toolTier: number): number {
  return toolTier >= 3 ? Math.min(4, toolTier - 2) : 0;
}

export function getPickTierOreBonus(toolTier: number, reqTier: number): number {
  return toolTier >= 3 ? Math.min(2, Math.max(0, toolTier - Math.max(2, reqTier))) : 0;
}
