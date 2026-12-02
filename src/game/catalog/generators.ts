import type {
  AccessoryEffect,
  ArmorVisualColors,
  CraftingRecipe,
  FloorKind,
  ItemDefinition,
  ItemId,
  RecipeCategory,
  StructureKind,
} from '../types';

export interface FurnaceSmeltSpec {
  inputId: ItemId;
  inputCount: number;
  outputId: ItemId;
  outputCount: number;
  durationSeconds: number;
}

export interface MetalTierSpec {
  key: string;
  label: string;
  shortLabel: string;
  oreId?: ItemId;
  ingotId: ItemId;
  smeltInputId?: ItemId;
  smeltInputCount?: number;
  smeltCoalCount?: number;
  smeltDurationSeconds?: number;
  recipeProfile?: {
    toolIngotCount?: number;
    weaponIngotCount?: number;
    helmIngotCount?: number;
    plateIngotCount?: number;
    greavesIngotCount?: number;
    woodCount?: number;
    leatherCount?: number;
    clothCount?: number;
    alloyIngotId?: ItemId;
    alloyToolCount?: number;
    alloyArmorCount?: number;
    toolExtra?: { itemId: ItemId; count: number };
    weaponExtra?: { itemId: ItemId; count: number };
    armorExtra?: { itemId: ItemId; count: number };
  };
  unlockItems: ItemId[];
  metalColor: string;
  armorColors: ArmorVisualColors;
  toolTier: number;
  swordTier: number;
  hammerTier: number;
  reachBonus?: number;
  pickDamage: number;
  axeDamage: number;
  swordDamage: number;
  hammerDamage: number;
  armor: {
    helmRed: number;
    helmHp: number;
    plateRed: number;
    plateHp: number;
    greavesRed: number;
    greavesHp: number;
    greavesSpeed?: number;
  };
  includeBuildingBlocks?: {
    wallId: ItemId & StructureKind;
    floorId: ItemId & FloorKind;
  };
  ids: {
    pick: ItemId;
    axe: ItemId;
    sword: ItemId;
    hammer: ItemId;
    helm: ItemId;
    plate: ItemId;
    greaves: ItemId;
  };
}

export interface GeneratedCatalogBundle {
  items: Partial<Record<ItemId, ItemDefinition>>;
  recipes: CraftingRecipe[];
  smeltRecipes: FurnaceSmeltSpec[];
}

export function createMetalTierSet(spec: MetalTierSpec): GeneratedCatalogBundle {
  const items: Partial<Record<ItemId, ItemDefinition>> = {};
  const recipes: CraftingRecipe[] = [];
  const smeltRecipes: FurnaceSmeltSpec[] = [];
  const reachBonus = spec.reachBonus ?? 0;

  if (spec.oreId) {
    items[spec.oreId] = {
      id: spec.oreId,
      name: `Mena de ${spec.label}`,
      shortName: `M. ${spec.shortLabel}`,
      category: 'resource',
      maxStack: 999,
    };
  }

  items[spec.ingotId] = {
    id: spec.ingotId,
    name: `Lingote de ${spec.label}`,
    shortName: `L. ${spec.shortLabel}`,
    category: 'resource',
    maxStack: 999,
  };

  if (spec.smeltInputId) {
    const inputCount = spec.smeltInputCount ?? 3;
    const coalCount = spec.smeltCoalCount ?? 2;
    const durationSeconds = spec.smeltDurationSeconds ?? 5.5;
    smeltRecipes.push({
      inputId: spec.smeltInputId,
      inputCount,
      outputId: spec.ingotId,
      outputCount: 1,
      durationSeconds,
    });
    recipes.push({
      id: spec.ingotId,
      outputId: spec.ingotId,
      outputCount: 1,
      ingredients: [
        { itemId: spec.smeltInputId, count: inputCount },
        { itemId: 'coal', count: coalCount },
      ],
      station: 'furnace',
      category: 'mine',
      unlockItems: spec.unlockItems,
    });
  }

  // Tools & Weapon
  items[spec.ids.pick] = {
    id: spec.ids.pick,
    name: `Pico de ${spec.label}`,
    shortName: `Pico ${spec.shortLabel}`,
    category: 'tool',
    maxStack: 1,
    toolKind: 'pick',
    tier: spec.toolTier,
    damage: spec.pickDamage,
    reach: 34 + reachBonus,
    metalColor: spec.metalColor,
  };
  items[spec.ids.axe] = {
    id: spec.ids.axe,
    name: `Hacha de ${spec.label}`,
    shortName: `Hacha ${spec.shortLabel}`,
    category: 'tool',
    maxStack: 1,
    toolKind: 'axe',
    tier: spec.toolTier,
    damage: spec.axeDamage,
    reach: 34 + reachBonus,
    metalColor: spec.metalColor,
  };
  items[spec.ids.sword] = {
    id: spec.ids.sword,
    name: `Espada de ${spec.label}`,
    shortName: `Esp. ${spec.shortLabel}`,
    category: 'weapon',
    maxStack: 1,
    toolKind: 'sword',
    tier: spec.swordTier,
    damage: spec.swordDamage,
    reach: 36 + reachBonus,
    metalColor: spec.metalColor,
  };
  items[spec.ids.hammer] = {
    id: spec.ids.hammer,
    name: `Martillo de ${spec.label}`,
    shortName: `Mart. ${spec.shortLabel}`,
    category: 'tool',
    maxStack: 1,
    toolKind: 'hammer',
    tier: spec.hammerTier,
    damage: spec.hammerDamage,
    reach: 35 + reachBonus,
    metalColor: spec.metalColor,
  };

  const rp = spec.recipeProfile;
  const toolIngotCount = rp?.toolIngotCount ?? 5;
  const weaponIngotCount = rp?.weaponIngotCount ?? 6;
  const woodCount = rp?.woodCount ?? 3;
  const leatherCount = rp?.leatherCount ?? 2;

  const buildToolIngredients = (ingots: number, extra?: { itemId: ItemId; count: number }) => {
    const list: Array<{ itemId: ItemId; count: number }> = [
      { itemId: spec.ingotId, count: ingots },
    ];
    if (rp?.alloyIngotId && (rp.alloyToolCount ?? 0) > 0) {
      list.push({ itemId: rp.alloyIngotId, count: rp.alloyToolCount! });
    }
    list.push({ itemId: 'wood', count: woodCount });
    if (extra) {
      list.push(extra);
    } else if (rp?.toolExtra) {
      list.push(rp.toolExtra);
    } else {
      list.push({ itemId: 'leather', count: leatherCount });
    }
    return list;
  };

  recipes.push(
    {
      id: spec.ids.pick,
      outputId: spec.ids.pick,
      outputCount: 1,
      ingredients: buildToolIngredients(toolIngotCount),
      station: 'anvil',
      category: 'mine',
      unlockItems: spec.unlockItems,
    },
    {
      id: spec.ids.axe,
      outputId: spec.ids.axe,
      outputCount: 1,
      ingredients: buildToolIngredients(toolIngotCount),
      station: 'anvil',
      category: 'mine',
      unlockItems: spec.unlockItems,
    },
    {
      id: spec.ids.sword,
      outputId: spec.ids.sword,
      outputCount: 1,
      ingredients: buildToolIngredients(weaponIngotCount, rp?.weaponExtra),
      station: 'anvil',
      category: 'mine',
      unlockItems: spec.unlockItems,
    },
    {
      id: spec.ids.hammer,
      outputId: spec.ids.hammer,
      outputCount: 1,
      ingredients: buildToolIngredients(toolIngotCount),
      station: 'anvil',
      category: 'base',
      unlockItems: spec.unlockItems,
    },
  );

  // Armor set
  items[spec.ids.helm] = {
    id: spec.ids.helm,
    name: `Yelmo de ${spec.label}`,
    shortName: `Y. ${spec.shortLabel}`,
    category: 'clothing',
    equipSlot: 'head',
    maxStack: 1,
    armorColors: spec.armorColors,
    accessoryEffect: {
      damageReduction: spec.armor.helmRed,
      bonusMaxHp: spec.armor.helmHp,
      summary: `-${Math.round(spec.armor.helmRed * 100)}% daño recibido · +${spec.armor.helmHp} Salud máx.`,
    },
  };
  items[spec.ids.plate] = {
    id: spec.ids.plate,
    name: `Peto de ${spec.label}`,
    shortName: `P. ${spec.shortLabel}`,
    category: 'clothing',
    equipSlot: 'chest',
    maxStack: 1,
    armorColors: spec.armorColors,
    accessoryEffect: {
      damageReduction: spec.armor.plateRed,
      bonusMaxHp: spec.armor.plateHp,
      summary: `-${Math.round(spec.armor.plateRed * 100)}% daño recibido · +${spec.armor.plateHp} Salud máx.`,
    },
  };
  const greavesEffect: AccessoryEffect = spec.armor.greavesSpeed
    ? {
        damageReduction: spec.armor.greavesRed,
        bonusMaxHp: spec.armor.greavesHp,
        moveSpeedMult: spec.armor.greavesSpeed,
        summary: `-${Math.round(spec.armor.greavesRed * 100)}% daño · +${spec.armor.greavesHp} Salud · +${Math.round((spec.armor.greavesSpeed - 1) * 100)}% vel.`,
      }
    : {
        damageReduction: spec.armor.greavesRed,
        bonusMaxHp: spec.armor.greavesHp,
        summary: `-${Math.round(spec.armor.greavesRed * 100)}% daño recibido · +${spec.armor.greavesHp} Salud máx.`,
      };
  items[spec.ids.greaves] = {
    id: spec.ids.greaves,
    name: `Grebas de ${spec.label}`,
    shortName: `G. ${spec.shortLabel}`,
    category: 'clothing',
    equipSlot: 'boots',
    maxStack: 1,
    armorColors: spec.armorColors,
    accessoryEffect: greavesEffect,
  };

  const helmIngotCount = rp?.helmIngotCount ?? 6;
  const plateIngotCount = rp?.plateIngotCount ?? 8;
  const greavesIngotCount = rp?.greavesIngotCount ?? 6;
  const armorClothCount = rp?.clothCount ?? 2;

  const buildArmorIngredients = (ingots: number, leatherAmt: number, clothAmt: number) => {
    const list: Array<{ itemId: ItemId; count: number }> = [
      { itemId: spec.ingotId, count: ingots },
    ];
    if (rp?.alloyIngotId && (rp.alloyArmorCount ?? 0) > 0) {
      list.push({ itemId: rp.alloyIngotId, count: rp.alloyArmorCount! });
    }
    list.push({ itemId: 'leather', count: leatherAmt });
    if (rp?.armorExtra) {
      list.push(rp.armorExtra);
    } else {
      list.push({ itemId: 'cloth', count: clothAmt });
    }
    return list;
  };

  recipes.push(
    {
      id: spec.ids.helm,
      outputId: spec.ids.helm,
      outputCount: 1,
      ingredients: buildArmorIngredients(helmIngotCount, leatherCount, armorClothCount),
      station: 'anvil',
      category: 'clothing',
      unlockItems: spec.unlockItems,
    },
    {
      id: spec.ids.plate,
      outputId: spec.ids.plate,
      outputCount: 1,
      ingredients: buildArmorIngredients(plateIngotCount, leatherCount + 1, armorClothCount + 1),
      station: 'anvil',
      category: 'clothing',
      unlockItems: spec.unlockItems,
    },
    {
      id: spec.ids.greaves,
      outputId: spec.ids.greaves,
      outputCount: 1,
      ingredients: buildArmorIngredients(greavesIngotCount, leatherCount, armorClothCount),
      station: 'anvil',
      category: 'clothing',
      unlockItems: spec.unlockItems,
    },
  );

  // Optional decorative walls & floors
  if (spec.includeBuildingBlocks) {
    const { wallId, floorId } = spec.includeBuildingBlocks;
    items[wallId] = {
      id: wallId,
      name: `Muro de ${spec.label}`,
      shortName: `Muro ${spec.shortLabel}`,
      category: 'placeable',
      maxStack: 999,
      placeKind: wallId,
      blocksMovement: true,
      lightRadius: 0,
    };
    items[floorId] = {
      id: floorId,
      name: `Piso de ${spec.label}`,
      shortName: `Piso ${spec.shortLabel}`,
      category: 'placeable',
      maxStack: 999,
      floorKind: floorId,
      blocksMovement: false,
      lightRadius: 0,
    };
    recipes.push(
      {
        id: wallId,
        outputId: wallId,
        outputCount: 8,
        ingredients: [
          { itemId: 'stone', count: 4 },
          { itemId: spec.ingotId, count: 1 },
        ],
        station: 'workbench',
        category: 'base',
        unlockItems: spec.unlockItems,
      },
      {
        id: floorId,
        outputId: floorId,
        outputCount: 8,
        ingredients: [
          { itemId: 'stone', count: 2 },
          { itemId: spec.ingotId, count: 1 },
        ],
        station: 'workbench',
        category: 'base',
        unlockItems: spec.unlockItems,
      },
    );
  }

  return { items, recipes, smeltRecipes };
}

export interface GemBundleSpec {
  gemId: ItemId;
  name: string;
  shortName: string;
  torchId: ItemId & StructureKind;
  torchName: string;
  torchShortName: string;
  lightColor: string;
  lightRgb: string;
  lightRadius: number;
  ringId: ItemId;
  ringName: string;
  ringShortName: string;
  ringIngotId: ItemId;
  ringIngotCount?: number;
  ringGemCount?: number;
  ringExtraIngredients?: CraftingRecipe['ingredients'];
  ringEffect: AccessoryEffect;
}

export function createGemBundle(spec: GemBundleSpec): GeneratedCatalogBundle {
  const items: Partial<Record<ItemId, ItemDefinition>> = {
    [spec.gemId]: {
      id: spec.gemId,
      name: spec.name,
      shortName: spec.shortName,
      category: 'resource',
      maxStack: 999,
    },
    [spec.torchId]: {
      id: spec.torchId,
      name: spec.torchName,
      shortName: spec.torchShortName,
      category: 'placeable',
      maxStack: 999,
      placeKind: spec.torchId,
      blocksMovement: false,
      lightRadius: spec.lightRadius,
      lightColor: spec.lightColor,
      lightRgb: spec.lightRgb,
    },
    [spec.ringId]: {
      id: spec.ringId,
      name: spec.ringName,
      shortName: spec.ringShortName,
      category: 'accessory',
      maxStack: 1,
      accessoryEffect: spec.ringEffect,
    },
  };

  const recipes: CraftingRecipe[] = [
    {
      id: spec.torchId,
      outputId: spec.torchId,
      outputCount: 4,
      ingredients: [
        { itemId: 'torch', count: 4 },
        { itemId: spec.gemId, count: 1 },
      ],
      station: 'arcane_table',
      category: 'base',
      unlockItems: [spec.gemId],
    },
    {
      id: spec.ringId,
      outputId: spec.ringId,
      outputCount: 1,
      ingredients: [
        { itemId: spec.ringIngotId, count: spec.ringIngotCount ?? 4 },
        { itemId: spec.gemId, count: spec.ringGemCount ?? 3 },
        ...(spec.ringExtraIngredients ?? [
          { itemId: 'crystal', count: 1 },
          { itemId: 'coal', count: 2 },
        ]),
      ],
      station: 'arcane_table',
      category: 'accessory',
      unlockItems: [spec.gemId],
    },
  ];

  return { items, recipes, smeltRecipes: [] };
}

export interface ConsumableEntrySpec {
  id: ItemId;
  name: string;
  shortName: string;
  maxStack?: number;
  foodHunger: number;
  foodHeal: number;
  foodMana?: number;
  foodBuff?: ItemDefinition['foodBuff'];
  foodBuffs?: ItemDefinition['foodBuffs'];
  ingredients: CraftingRecipe['ingredients'];
  station?: CraftingRecipe['station'];
  unlockItems?: ItemId[];
  starterUnlocked?: boolean;
}

export function createConsumableBundle(entries: readonly ConsumableEntrySpec[]): GeneratedCatalogBundle {
  const items: Partial<Record<ItemId, ItemDefinition>> = {};
  const recipes: CraftingRecipe[] = [];
  for (const e of entries) {
    items[e.id] = {
      id: e.id,
      name: e.name,
      shortName: e.shortName,
      category: 'food',
      maxStack: e.maxStack ?? 999,
      foodHunger: e.foodHunger,
      foodHeal: e.foodHeal,
      foodMana: e.foodMana,
      foodBuff: e.foodBuff,
      foodBuffs: e.foodBuffs,
    };
    recipes.push({
      id: e.id,
      outputId: e.id,
      outputCount: 1,
      ingredients: e.ingredients,
      station: e.station ?? 'campfire',
      category: 'cook',
      starterUnlocked: e.starterUnlocked,
      unlockItems: e.unlockItems,
    });
  }
  return { items, recipes, smeltRecipes: [] };
}

export interface PlaceableEntrySpec {
  id: ItemId;
  name: string;
  shortName: string;
  maxStack?: number;
  placeKind?: StructureKind;
  floorKind?: FloorKind;
  blocksMovement?: boolean;
  lightRadius?: number;
  lightColor?: string;
  lightRgb?: string;
  outputCount: number;
  ingredients: CraftingRecipe['ingredients'];
  station?: CraftingRecipe['station'];
  category?: RecipeCategory;
  unlockItems?: ItemId[];
  starterUnlocked?: boolean;
}

export function createPlaceableBundle(entries: readonly PlaceableEntrySpec[]): GeneratedCatalogBundle {
  const items: Partial<Record<ItemId, ItemDefinition>> = {};
  const recipes: CraftingRecipe[] = [];
  for (const e of entries) {
    items[e.id] = {
      id: e.id,
      name: e.name,
      shortName: e.shortName,
      category: 'placeable',
      maxStack: e.maxStack ?? 999,
      placeKind: e.placeKind,
      floorKind: e.floorKind,
      blocksMovement: e.blocksMovement ?? false,
      lightRadius: e.lightRadius ?? 0,
      lightColor: e.lightColor,
      lightRgb: e.lightRgb,
    };
    recipes.push({
      id: e.id,
      outputId: e.id,
      outputCount: e.outputCount,
      ingredients: e.ingredients,
      station: e.station ?? 'workbench',
      category: e.category ?? 'base',
      starterUnlocked: e.starterUnlocked,
      unlockItems: e.unlockItems,
    });
  }
  return { items, recipes, smeltRecipes: [] };
}

export function normalizeSearchText(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

export function filterCraftingRecipes(
  recipes: readonly CraftingRecipe[],
  definitions: Readonly<Record<ItemId, ItemDefinition>>,
  opts: {
    tab: 'all' | RecipeCategory;
    query?: string;
    onlyCraftable?: boolean;
    isCraftable?: (recipe: CraftingRecipe) => boolean;
  },
): CraftingRecipe[] {
  const normQuery = normalizeSearchText(opts.query ?? '');
  return recipes.filter((recipe) => {
    if (opts.tab !== 'all' && recipe.category !== opts.tab) return false;
    if (opts.onlyCraftable && opts.isCraftable && !opts.isCraftable(recipe)) return false;
    if (!normQuery) return true;
    const outDef = definitions[recipe.outputId];
    if (outDef) {
      if (
        normalizeSearchText(outDef.name).includes(normQuery) ||
        normalizeSearchText(outDef.shortName).includes(normQuery) ||
        normalizeSearchText(recipe.outputId).includes(normQuery)
      ) {
        return true;
      }
    }
    return recipe.ingredients.some((ing) => {
      const ingDef = definitions[ing.itemId];
      return (
        ingDef &&
        (normalizeSearchText(ingDef.name).includes(normQuery) ||
          normalizeSearchText(ingDef.shortName).includes(normQuery))
      );
    });
  });
}
