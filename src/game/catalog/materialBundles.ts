import type {
  CraftingRecipe,
  CraftingStationId,
  FloorKind,
  ItemDefinition,
  ItemId,
  StoneRockKind,
  StructureKind,
  WoodLogItemId,
  WoodSpeciesId,
} from '../types';
import type { GeneratedCatalogBundle } from './generators';

export interface MaterialPalette {
  border: string;
  light: string;
  mid: string;
  dark: string;
  bark: string;
  ring: string;
  accent: string;
}

export type MaterialStructureArchetype =
  | 'wall'
  | 'brick_wall'
  | 'fence'
  | 'gate'
  | 'pillar'
  | 'statue'
  | 'brazier'
  | 'chest'
  | 'barrel'
  | 'wardrobe'
  | 'bookshelf'
  | 'planter'
  | 'bed'
  | 'workbench'
  | 'table'
  | 'chair'
  | 'bench'
  | 'lantern'
  | 'signpost';

export interface MaterialStructureMeta {
  kind: StructureKind;
  archetype: MaterialStructureArchetype;
  materialKey: string;
  materialGroup?: 'wood' | 'stone';
  label: string;
  palette: MaterialPalette;
  hp: number;
  rotatable: boolean;
  blocksMovement: boolean;
  isContainer: boolean;
  footprint: '1x1' | '2x1' | '1x2' | '2x2';
}

export interface MaterialFloorMeta {
  kind: FloorKind;
  itemId: ItemId;
  materialKey: string;
  label: string;
  palette: MaterialPalette;
  floorVariant?: 'plank' | 'stone' | 'tile';
}

export interface MaterialBuildingSpec {
  prefix: string;
  materialItemId: ItemId;
  label: string;
  shortLabel: string;
  palette: MaterialPalette;
  floorVariant?: 'plank' | 'stone' | 'tile';
  wallHp?: number;
  pillarHp?: number;
  fenceHp?: number;
  gateHp?: number;
  furnitureHp?: number;
  station?: CraftingStationId;
  unlockItems?: ItemId[];
  includeFurniture?: boolean;
}

export interface StoneMasonrySpec {
  prefix: string;
  materialItemId: ItemId;
  label: string;
  shortLabel: string;
  palette: MaterialPalette;
  wallHp?: number;
  statueHp?: number;
  brazierHp?: number;
  station?: CraftingStationId;
  unlockItems?: ItemId[];
}

export interface StoneRockSpec extends MaterialBuildingSpec {
  rockKind: StoneRockKind;
  prefix: StoneRockKind;
  requiredTier: number;
  baseHp: number;
  includeObsidianTools?: boolean;
}

export interface MaterialToolsSpec {
  prefix: string;
  materialItemId: ItemId;
  label: string;
  shortLabel: string;
  palette: MaterialPalette;
  tier?: number;
  damageBonus?: number;
  arrowDamage?: number;
  arrowElement?: 'normal' | 'fire' | 'crystal';
  arrowOutputCount?: number;
  station?: CraftingStationId;
  bowStation?: CraftingStationId;
  unlockItems?: ItemId[];
  bindItemId?: ItemId;
  hammerSupportItemId?: ItemId;
}

export interface WoodSpeciesSpec extends MaterialBuildingSpec {
  species: WoodSpeciesId;
  woodItemId: WoodLogItemId;
  prefix: WoodSpeciesId;
}

export interface MaterialBundleResult extends GeneratedCatalogBundle {
  structures: MaterialStructureMeta[];
  floors: MaterialFloorMeta[];
}

export function createMaterialBuildingBundle(spec: MaterialBuildingSpec): MaterialBundleResult {
  const items: Partial<Record<ItemId, ItemDefinition>> = {};
  const recipes: CraftingRecipe[] = [];
  const structures: MaterialStructureMeta[] = [];
  const floors: MaterialFloorMeta[] = [];

  const station = spec.station ?? 'hand';
  const unlockItems = spec.unlockItems ?? [spec.materialItemId];
  const matId = spec.materialItemId;
  const pal = spec.palette;

  const wallHp = spec.wallHp ?? 46;
  const pillarHp = spec.pillarHp ?? wallHp + 10;
  const fenceHp = spec.fenceHp ?? 32;
  const gateHp = spec.gateHp ?? 34;
  const furnitureHp = spec.furnitureHp ?? 28;

  const wallId = `${spec.prefix}_wall` as ItemId & StructureKind;
  const floorId = `${spec.prefix}_floor` as ItemId & FloorKind;
  const fenceId = `${spec.prefix}_fence` as ItemId & StructureKind;
  const gateId = `${spec.prefix}_gate` as ItemId & StructureKind;
  const pillarId = `${spec.prefix}_pillar` as ItemId & StructureKind;

  const addPlaceable = (
    id: ItemId,
    name: string,
    shortName: string,
    outputCount: number,
    ingredients: CraftingRecipe['ingredients'],
    opts: {
      placeKind?: StructureKind;
      floorKind?: FloorKind;
      blocksMovement?: boolean;
      recipeStation?: CraftingStationId;
    },
  ) => {
    items[id] = {
      id,
      name,
      shortName,
      category: 'placeable',
      maxStack: 999,
      placeKind: opts.placeKind,
      floorKind: opts.floorKind,
      blocksMovement: opts.blocksMovement ?? false,
      lightRadius: 0,
    };
    recipes.push({
      id,
      outputId: id,
      outputCount,
      ingredients,
      station: opts.recipeStation ?? station,
      category: 'base',
      unlockItems,
    });
  };

  const materialGroup: 'wood' | 'stone' = spec.floorVariant === 'stone' ? 'stone' : 'wood';

  // Core containment & building blocks
  addPlaceable(wallId, `Muro de ${spec.label}`, `M. ${spec.shortLabel}`, 6, [{ itemId: matId, count: 3 }], {
    placeKind: wallId,
    blocksMovement: true,
  });
  structures.push({
    kind: wallId,
    archetype: 'wall',
    materialKey: spec.prefix,
    materialGroup,
    label: spec.label,
    palette: pal,
    hp: wallHp,
    rotatable: false,
    blocksMovement: true,
    isContainer: false,
    footprint: '1x1',
  });

  addPlaceable(floorId, `Piso de ${spec.label}`, `P. ${spec.shortLabel}`, 8, [{ itemId: matId, count: 2 }], {
    floorKind: floorId,
    blocksMovement: false,
  });
  floors.push({
    kind: floorId,
    itemId: floorId,
    materialKey: spec.prefix,
    label: spec.label,
    palette: pal,
    floorVariant: spec.floorVariant ?? 'plank',
  });

  addPlaceable(fenceId, `Valla de ${spec.label}`, `V. ${spec.shortLabel}`, 8, [{ itemId: matId, count: 2 }], {
    placeKind: fenceId,
    blocksMovement: true,
  });
  structures.push({
    kind: fenceId,
    archetype: 'fence',
    materialKey: spec.prefix,
    materialGroup,
    label: spec.label,
    palette: pal,
    hp: fenceHp,
    rotatable: false,
    blocksMovement: true,
    isContainer: false,
    footprint: '1x1',
  });

  addPlaceable(gateId, `Puerta de ${spec.label}`, `Pt. ${spec.shortLabel}`, 2, [{ itemId: matId, count: 3 }], {
    placeKind: gateId,
    blocksMovement: true,
  });
  structures.push({
    kind: gateId,
    archetype: 'gate',
    materialKey: spec.prefix,
    materialGroup,
    label: spec.label,
    palette: pal,
    hp: gateHp,
    rotatable: true,
    blocksMovement: true,
    isContainer: false,
    footprint: '1x1',
  });

  addPlaceable(pillarId, `Pilar de ${spec.label}`, `Pl. ${spec.shortLabel}`, 4, [{ itemId: matId, count: 3 }], {
    placeKind: pillarId,
    blocksMovement: true,
  });
  structures.push({
    kind: pillarId,
    archetype: 'pillar',
    materialKey: spec.prefix,
    materialGroup,
    label: spec.label,
    palette: pal,
    hp: pillarHp,
    rotatable: false,
    blocksMovement: true,
    isContainer: false,
    footprint: '1x1',
  });

  // Optional wooden furniture, storage & utility derivatives
  if (spec.includeFurniture) {
    const chestId = `${spec.prefix}_chest` as ItemId & StructureKind;
    const barrelId = `${spec.prefix}_barrel` as ItemId & StructureKind;
    const wardrobeId = `${spec.prefix}_wardrobe` as ItemId & StructureKind;
    const bookshelfId = `${spec.prefix}_bookshelf` as ItemId & StructureKind;
    const planterId = `${spec.prefix}_planter` as ItemId & StructureKind;
    const bedId = `${spec.prefix}_bed` as ItemId & StructureKind;
    const workbenchId = `${spec.prefix}_workbench` as ItemId & StructureKind;
    const tableId = `${spec.prefix}_table` as ItemId & StructureKind;
    const chairId = `${spec.prefix}_chair` as ItemId & StructureKind;
    const benchId = `${spec.prefix}_bench` as ItemId & StructureKind;
    const signpostId = `${spec.prefix}_signpost` as ItemId & StructureKind;

    addPlaceable(
      chestId,
      `Cofre de ${spec.label}`,
      `Cf. ${spec.shortLabel}`,
      1,
      [
        { itemId: matId, count: 8 },
        { itemId: 'fiber', count: 2 },
      ],
      { placeKind: chestId, blocksMovement: true },
    );
    structures.push({
      kind: chestId,
      archetype: 'chest',
      materialKey: spec.prefix,
      label: spec.label,
      palette: pal,
      hp: furnitureHp + 4,
      rotatable: true,
      blocksMovement: true,
      isContainer: true,
      footprint: '2x1',
    });

    addPlaceable(
      barrelId,
      `Barril de ${spec.label}`,
      `Br. ${spec.shortLabel}`,
      1,
      [
        { itemId: matId, count: 6 },
        { itemId: 'copper_ingot', count: 1 },
      ],
      { placeKind: barrelId, blocksMovement: true, recipeStation: 'workbench' },
    );
    structures.push({
      kind: barrelId,
      archetype: 'barrel',
      materialKey: spec.prefix,
      label: spec.label,
      palette: pal,
      hp: furnitureHp + 4,
      rotatable: false,
      blocksMovement: true,
      isContainer: true,
      footprint: '1x1',
    });

    addPlaceable(
      wardrobeId,
      `Armario de ${spec.label}`,
      `Ar. ${spec.shortLabel}`,
      1,
      [
        { itemId: matId, count: 8 },
        { itemId: 'copper_ingot', count: 1 },
      ],
      { placeKind: wardrobeId, blocksMovement: true, recipeStation: 'workbench' },
    );
    structures.push({
      kind: wardrobeId,
      archetype: 'wardrobe',
      materialKey: spec.prefix,
      label: spec.label,
      palette: pal,
      hp: furnitureHp,
      rotatable: true,
      blocksMovement: true,
      isContainer: false,
      footprint: '2x1',
    });

    addPlaceable(
      bookshelfId,
      `Estantería de ${spec.label}`,
      `Es. ${spec.shortLabel}`,
      1,
      [
        { itemId: matId, count: 6 },
        { itemId: 'cloth', count: 2 },
        { itemId: 'leather', count: 1 },
      ],
      { placeKind: bookshelfId, blocksMovement: true, recipeStation: 'workbench' },
    );
    structures.push({
      kind: bookshelfId,
      archetype: 'bookshelf',
      materialKey: spec.prefix,
      label: spec.label,
      palette: pal,
      hp: furnitureHp,
      rotatable: true,
      blocksMovement: true,
      isContainer: false,
      footprint: '2x1',
    });

    addPlaceable(
      planterId,
      `Jardinera de ${spec.label}`,
      `Jd. ${spec.shortLabel}`,
      1,
      [
        { itemId: matId, count: 4 },
        { itemId: 'fiber', count: 3 },
        { itemId: 'berry', count: 1 },
      ],
      { placeKind: planterId, blocksMovement: false },
    );
    structures.push({
      kind: planterId,
      archetype: 'planter',
      materialKey: spec.prefix,
      label: spec.label,
      palette: pal,
      hp: furnitureHp - 4,
      rotatable: true,
      blocksMovement: false,
      isContainer: false,
      footprint: '2x1',
    });

    addPlaceable(
      bedId,
      `Cama de ${spec.label}`,
      `Cm. ${spec.shortLabel}`,
      1,
      [
        { itemId: matId, count: 4 },
        { itemId: 'fiber', count: 4 },
      ],
      { placeKind: bedId, blocksMovement: true, recipeStation: 'loom' },
    );
    structures.push({
      kind: bedId,
      archetype: 'bed',
      materialKey: spec.prefix,
      label: spec.label,
      palette: pal,
      hp: furnitureHp,
      rotatable: true,
      blocksMovement: true,
      isContainer: false,
      footprint: '1x2',
    });

    addPlaceable(
      workbenchId,
      `Mesa Trabajo de ${spec.label}`,
      `MT. ${spec.shortLabel}`,
      1,
      [{ itemId: matId, count: 6 }],
      { placeKind: workbenchId, blocksMovement: true },
    );
    structures.push({
      kind: workbenchId,
      archetype: 'workbench',
      materialKey: spec.prefix,
      label: spec.label,
      palette: pal,
      hp: furnitureHp + 4,
      rotatable: true,
      blocksMovement: true,
      isContainer: false,
      footprint: '2x1',
    });

    addPlaceable(tableId, `Mesa de ${spec.label}`, `Ms. ${spec.shortLabel}`, 1, [{ itemId: matId, count: 4 }], {
      placeKind: tableId,
      blocksMovement: true,
    });
    structures.push({
      kind: tableId,
      archetype: 'table',
      materialKey: spec.prefix,
      label: spec.label,
      palette: pal,
      hp: furnitureHp,
      rotatable: false,
      blocksMovement: true,
      isContainer: false,
      footprint: '2x2',
    });

    addPlaceable(chairId, `Silla de ${spec.label}`, `Sl. ${spec.shortLabel}`, 2, [{ itemId: matId, count: 3 }], {
      placeKind: chairId,
      blocksMovement: false,
    });
    structures.push({
      kind: chairId,
      archetype: 'chair',
      materialKey: spec.prefix,
      label: spec.label,
      palette: pal,
      hp: furnitureHp - 4,
      rotatable: true,
      blocksMovement: false,
      isContainer: false,
      footprint: '1x1',
    });

    addPlaceable(benchId, `Banco de ${spec.label}`, `Bc. ${spec.shortLabel}`, 2, [{ itemId: matId, count: 4 }], {
      placeKind: benchId,
      blocksMovement: false,
    });
    structures.push({
      kind: benchId,
      archetype: 'bench',
      materialKey: spec.prefix,
      label: spec.label,
      palette: pal,
      hp: furnitureHp - 4,
      rotatable: true,
      blocksMovement: false,
      isContainer: false,
      footprint: '2x1',
    });

    addPlaceable(
      signpostId,
      `Cartel de ${spec.label}`,
      `Ct. ${spec.shortLabel}`,
      1,
      [{ itemId: matId, count: 2 }],
      { placeKind: signpostId, blocksMovement: true },
    );
    structures.push({
      kind: signpostId,
      archetype: 'signpost',
      materialKey: spec.prefix,
      label: spec.label,
      palette: pal,
      hp: furnitureHp - 4,
      rotatable: false,
      blocksMovement: true,
      isContainer: false,
      footprint: '1x1',
    });
  }

  return { items, recipes, smeltRecipes: [], structures, floors };
}

export function createMaterialToolsBundle(spec: MaterialToolsSpec): GeneratedCatalogBundle {
  const items: Partial<Record<ItemId, ItemDefinition>> = {};
  const recipes: CraftingRecipe[] = [];

  const matId = spec.materialItemId;
  const pal = spec.palette;
  const tier = spec.tier ?? 1;
  const damageBonus = spec.damageBonus ?? 0;
  const arrowDamage = spec.arrowDamage ?? 18;
  const arrowElement = spec.arrowElement ?? 'normal';
  const arrowOutputCount = spec.arrowOutputCount ?? 8;
  const station = spec.station ?? 'hand';
  const bowStation = spec.bowStation ?? 'workbench';
  const unlockItems = spec.unlockItems ?? [matId];
  const bindItemId = spec.bindItemId ?? 'fiber';
  const hammerSupportItemId = spec.hammerSupportItemId ?? 'stone';
  const reachBonus = Math.min(8, Math.max(0, (tier - 1) * 2));

  const axeId = `${spec.prefix}_axe` as ItemId;
  const pickId = `${spec.prefix}_pick` as ItemId;
  const swordId = `${spec.prefix}_sword` as ItemId;
  const hammerId = `${spec.prefix}_hammer` as ItemId;
  const shovelId = `${spec.prefix}_shovel` as ItemId;
  const bowId = `${spec.prefix}_bow` as ItemId;
  const arrowId = `${spec.prefix}_arrow` as ItemId;

  const addToolOrWeapon = (
    id: ItemId,
    def: ItemDefinition,
    ingredients: CraftingRecipe['ingredients'],
    recipeStation: CraftingStationId,
    outputCount = 1,
  ) => {
    items[id] = def;
    recipes.push({
      id,
      outputId: id,
      outputCount,
      ingredients,
      station: recipeStation,
      category: 'base',
      unlockItems,
    });
  };

  addToolOrWeapon(
    axeId,
    {
      id: axeId,
      name: `Hacha de ${spec.label}`,
      shortName: `H. ${spec.shortLabel}`,
      category: 'tool',
      maxStack: 1,
      toolKind: 'axe',
      tier,
      damage: 16 + damageBonus,
      reach: 28 + reachBonus,
      metalColor: pal.light,
    },
    [
      { itemId: matId, count: 3 },
      { itemId: bindItemId, count: 2 },
    ],
    station,
  );

  addToolOrWeapon(
    pickId,
    {
      id: pickId,
      name: `Pico de ${spec.label}`,
      shortName: `Pc. ${spec.shortLabel}`,
      category: 'tool',
      maxStack: 1,
      toolKind: 'pick',
      tier,
      damage: 12 + damageBonus,
      reach: 28 + reachBonus,
      metalColor: pal.light,
    },
    [
      { itemId: matId, count: 3 },
      { itemId: bindItemId, count: 2 },
    ],
    station,
  );

  addToolOrWeapon(
    swordId,
    {
      id: swordId,
      name: `Espada de ${spec.label}`,
      shortName: `Ep. ${spec.shortLabel}`,
      category: 'weapon',
      maxStack: 1,
      toolKind: 'sword',
      tier,
      damage: 22 + damageBonus,
      reach: 32 + reachBonus,
      metalColor: pal.light,
    },
    [
      { itemId: matId, count: 4 },
      { itemId: bindItemId, count: 3 },
    ],
    station,
  );

  addToolOrWeapon(
    hammerId,
    {
      id: hammerId,
      name: `Martillo de ${spec.label}`,
      shortName: `Mt. ${spec.shortLabel}`,
      category: 'tool',
      maxStack: 1,
      toolKind: 'hammer',
      tier,
      damage: 10 + damageBonus,
      reach: 30 + reachBonus,
      metalColor: pal.light,
    },
    [
      { itemId: matId, count: 3 },
      { itemId: hammerSupportItemId, count: 2 },
    ],
    station,
  );

  addToolOrWeapon(
    shovelId,
    {
      id: shovelId,
      name: `Pala de ${spec.label}`,
      shortName: `Pl. ${spec.shortLabel}`,
      category: 'tool',
      maxStack: 1,
      toolKind: 'shovel',
      tier,
      damage: 10 + damageBonus,
      reach: 30 + reachBonus,
      metalColor: pal.light,
    },
    [
      { itemId: matId, count: 3 },
      { itemId: bindItemId, count: 2 },
    ],
    station,
  );

  addToolOrWeapon(
    bowId,
    {
      id: bowId,
      name: `Arco de ${spec.label}`,
      shortName: `Ac. ${spec.shortLabel}`,
      category: 'weapon',
      maxStack: 1,
      toolKind: 'bow',
      weaponStyle: 'bow',
      tier,
      damage: 14 + Math.round(damageBonus * 0.7),
      reach: 96 + Math.min(32, Math.max(0, (tier - 1) * 8)),
      swingSpeedMult: 1.1,
      metalColor: pal.light,
    },
    [
      { itemId: matId, count: 6 },
      { itemId: bindItemId, count: 6 },
    ],
    bowStation,
  );

  addToolOrWeapon(
    arrowId,
    {
      id: arrowId,
      name: `Flecha de ${spec.label}`,
      shortName: `Fl. ${spec.shortLabel}`,
      category: 'resource',
      maxStack: 999,
      arrowDamage,
      arrowElement,
      metalColor: pal.light,
    },
    [
      { itemId: matId, count: 2 },
      { itemId: bindItemId, count: 2 },
    ],
    station,
    arrowOutputCount,
  );

  return { items, recipes, smeltRecipes: [] };
}

export function createWoodSpeciesBundle(spec: WoodSpeciesSpec): MaterialBundleResult {
  const bundle = createMaterialBuildingBundle({
    ...spec,
    includeFurniture: spec.includeFurniture ?? true,
  });

  const toolsBundle = createMaterialToolsBundle({
    prefix: spec.prefix,
    materialItemId: spec.woodItemId,
    label: spec.label,
    shortLabel: spec.shortLabel,
    palette: spec.palette,
    tier: 1,
    station: 'hand',
    bowStation: 'workbench',
    unlockItems: [spec.woodItemId],
  });

  Object.assign(bundle.items, toolsBundle.items);
  bundle.recipes.push(...toolsBundle.recipes);

  bundle.items[spec.woodItemId] = {
    id: spec.woodItemId,
    name: `Madera de ${spec.label}`,
    shortName: `M. ${spec.shortLabel}`,
    category: 'resource',
    maxStack: 999,
  };

  return bundle;
}

export function createStoneMasonryBundle(spec: StoneMasonrySpec): MaterialBundleResult {
  const items: Partial<Record<ItemId, ItemDefinition>> = {};
  const recipes: CraftingRecipe[] = [];
  const structures: MaterialStructureMeta[] = [];
  const floors: MaterialFloorMeta[] = [];

  const station = spec.station ?? 'workbench';
  const unlockItems = spec.unlockItems ?? [spec.materialItemId];
  const matId = spec.materialItemId;
  const pal = spec.palette;
  const wallHp = spec.wallHp ?? 84;
  const statueHp = spec.statueHp ?? 70;
  const brazierHp = spec.brazierHp ?? 48;

  const bricksId = `${spec.prefix}_bricks` as ItemId;
  const brickWallId = `${spec.prefix}_brick_wall` as ItemId & StructureKind;
  const tileFloorId = `${spec.prefix}_tile_floor` as ItemId & FloorKind;
  const statueId = `${spec.prefix}_statue` as ItemId & StructureKind;
  const brazierId = `${spec.prefix}_brazier` as ItemId & StructureKind;
  const benchId = `${spec.prefix}_bench` as ItemId & StructureKind;
  const tableId = `${spec.prefix}_table` as ItemId & StructureKind;
  const lanternId = `${spec.prefix}_lantern` as ItemId & StructureKind;

  items[bricksId] = {
    id: bricksId,
    name: `Ladrillo de ${spec.label}`,
    shortName: `Ld. ${spec.shortLabel}`,
    category: 'resource',
    maxStack: 999,
  };
  recipes.push({
    id: bricksId,
    outputId: bricksId,
    outputCount: 4,
    ingredients: [{ itemId: matId, count: 2 }],
    station,
    category: 'base',
    unlockItems,
  });

  items[brickWallId] = {
    id: brickWallId,
    name: `Muro Ladrillo ${spec.label}`,
    shortName: `ML. ${spec.shortLabel}`,
    category: 'placeable',
    maxStack: 999,
    placeKind: brickWallId,
    blocksMovement: true,
    lightRadius: 0,
  };
  recipes.push({
    id: brickWallId,
    outputId: brickWallId,
    outputCount: 6,
    ingredients: [{ itemId: bricksId, count: 3 }],
    station,
    category: 'base',
    unlockItems,
  });
  structures.push({
    kind: brickWallId,
    archetype: 'brick_wall',
    materialKey: spec.prefix,
    materialGroup: 'stone',
    label: spec.label,
    palette: pal,
    hp: wallHp,
    rotatable: false,
    blocksMovement: true,
    isContainer: false,
    footprint: '1x1',
  });

  items[tileFloorId] = {
    id: tileFloorId,
    name: `Baldosa de ${spec.label}`,
    shortName: `Bd. ${spec.shortLabel}`,
    category: 'placeable',
    maxStack: 999,
    floorKind: tileFloorId,
    blocksMovement: false,
    lightRadius: 0,
  };
  recipes.push({
    id: tileFloorId,
    outputId: tileFloorId,
    outputCount: 8,
    ingredients: [{ itemId: bricksId, count: 2 }],
    station,
    category: 'base',
    unlockItems,
  });
  floors.push({
    kind: tileFloorId,
    itemId: tileFloorId,
    materialKey: spec.prefix,
    label: spec.label,
    palette: pal,
    floorVariant: 'tile',
  });

  items[statueId] = {
    id: statueId,
    name: `Estatua de ${spec.label}`,
    shortName: `Et. ${spec.shortLabel}`,
    category: 'placeable',
    maxStack: 999,
    placeKind: statueId,
    blocksMovement: true,
    lightRadius: 0,
  };
  recipes.push({
    id: statueId,
    outputId: statueId,
    outputCount: 1,
    ingredients: [
      { itemId: bricksId, count: 6 },
      { itemId: matId, count: 2 },
    ],
    station,
    category: 'base',
    unlockItems,
  });
  structures.push({
    kind: statueId,
    archetype: 'statue',
    materialKey: spec.prefix,
    materialGroup: 'stone',
    label: spec.label,
    palette: pal,
    hp: statueHp,
    rotatable: true,
    blocksMovement: true,
    isContainer: false,
    footprint: '2x2',
  });

  items[brazierId] = {
    id: brazierId,
    name: `Brasero de ${spec.label}`,
    shortName: `Br. ${spec.shortLabel}`,
    category: 'placeable',
    maxStack: 999,
    placeKind: brazierId,
    blocksMovement: true,
    lightRadius: 48,
    lightColor: '#ffb85c',
    lightRgb: '255, 184, 92',
  };
  recipes.push({
    id: brazierId,
    outputId: brazierId,
    outputCount: 1,
    ingredients: [
      { itemId: matId, count: 4 },
      { itemId: 'coal', count: 2 },
      { itemId: 'torch', count: 1 },
    ],
    station,
    category: 'base',
    unlockItems,
  });
  structures.push({
    kind: brazierId,
    archetype: 'brazier',
    materialKey: spec.prefix,
    materialGroup: 'stone',
    label: spec.label,
    palette: pal,
    hp: brazierHp,
    rotatable: false,
    blocksMovement: true,
    isContainer: false,
    footprint: '1x1',
  });

  items[benchId] = {
    id: benchId,
    name: `Banco de ${spec.label}`,
    shortName: `Bn. ${spec.shortLabel}`,
    category: 'placeable',
    maxStack: 999,
    placeKind: benchId,
    blocksMovement: true,
    lightRadius: 0,
  };
  recipes.push({
    id: benchId,
    outputId: benchId,
    outputCount: 1,
    ingredients: [{ itemId: bricksId, count: 4 }],
    station,
    category: 'base',
    unlockItems,
  });
  structures.push({
    kind: benchId,
    archetype: 'bench',
    materialKey: spec.prefix,
    materialGroup: 'stone',
    label: spec.label,
    palette: pal,
    hp: Math.round(wallHp * 0.72),
    rotatable: true,
    blocksMovement: true,
    isContainer: false,
    footprint: '2x1',
  });

  items[tableId] = {
    id: tableId,
    name: `Mesa de ${spec.label}`,
    shortName: `Ms. ${spec.shortLabel}`,
    category: 'placeable',
    maxStack: 999,
    placeKind: tableId,
    blocksMovement: true,
    lightRadius: 0,
  };
  recipes.push({
    id: tableId,
    outputId: tableId,
    outputCount: 1,
    ingredients: [
      { itemId: bricksId, count: 5 },
      { itemId: matId, count: 2 },
    ],
    station,
    category: 'base',
    unlockItems,
  });
  structures.push({
    kind: tableId,
    archetype: 'table',
    materialKey: spec.prefix,
    materialGroup: 'stone',
    label: spec.label,
    palette: pal,
    hp: Math.round(wallHp * 0.8),
    rotatable: false,
    blocksMovement: true,
    isContainer: false,
    footprint: '2x2',
  });

  items[lanternId] = {
    id: lanternId,
    name: `Farol de ${spec.label}`,
    shortName: `Fr. ${spec.shortLabel}`,
    category: 'placeable',
    maxStack: 999,
    placeKind: lanternId,
    blocksMovement: true,
    lightRadius: 58,
    lightColor: '#ffd485',
    lightRgb: '255, 212, 133',
  };
  recipes.push({
    id: lanternId,
    outputId: lanternId,
    outputCount: 1,
    ingredients: [
      { itemId: matId, count: 3 },
      { itemId: 'torch', count: 1 },
    ],
    station,
    category: 'base',
    unlockItems,
  });
  structures.push({
    kind: lanternId,
    archetype: 'lantern',
    materialKey: spec.prefix,
    materialGroup: 'stone',
    label: spec.label,
    palette: pal,
    hp: brazierHp,
    rotatable: false,
    blocksMovement: true,
    isContainer: false,
    footprint: '1x1',
  });

  return { items, recipes, smeltRecipes: [], structures, floors };
}

export function createStoneRockBundle(spec: StoneRockSpec): MaterialBundleResult {
  const base = createMaterialBuildingBundle({
    ...spec,
    floorVariant: 'stone',
    station: spec.station ?? 'workbench',
    includeFurniture: false,
  });

  const masonry = createStoneMasonryBundle({
    prefix: spec.prefix,
    materialItemId: spec.materialItemId,
    label: spec.label,
    shortLabel: spec.shortLabel,
    palette: spec.palette,
    wallHp: (spec.wallHp ?? 68) + 14,
    statueHp: (spec.wallHp ?? 68) + 8,
    brazierHp: 48,
    station: spec.station ?? 'workbench',
    unlockItems: [spec.materialItemId],
  });

  Object.assign(base.items, masonry.items);
  base.recipes.push(...masonry.recipes);
  base.structures.push(...masonry.structures);
  base.floors.push(...masonry.floors);

  if (spec.includeObsidianTools) {
    const toolsBundle = createMaterialToolsBundle({
      prefix: spec.prefix,
      materialItemId: spec.materialItemId,
      label: spec.label,
      shortLabel: spec.shortLabel,
      palette: spec.palette,
      tier: 4,
      damageBonus: 18,
      arrowDamage: 26,
      arrowElement: 'fire',
      arrowOutputCount: 10,
      station: 'workbench',
      bowStation: 'workbench',
      unlockItems: [spec.materialItemId],
      bindItemId: 'iron_ingot',
      hammerSupportItemId: 'iron_ingot',
    });
    Object.assign(base.items, toolsBundle.items);
    base.recipes.push(...toolsBundle.recipes);
  }

  base.items[spec.materialItemId] = {
    id: spec.materialItemId,
    name: spec.label === 'Caliza' ? 'Piedra Caliza' : spec.label,
    shortName: spec.shortLabel,
    category: 'resource',
    maxStack: 999,
  };

  return base;
}

export const WOOD_SPECIES_SPECS: readonly WoodSpeciesSpec[] = [
  {
    species: 'oak',
    prefix: 'oak',
    woodItemId: 'oak_wood',
    materialItemId: 'oak_wood',
    label: 'Roble',
    shortLabel: 'Roble',
    wallHp: 44,
    pillarHp: 52,
    palette: {
      border: '#2b1b10',
      light: '#cfa16b',
      mid: '#a66f3f',
      dark: '#6e4221',
      bark: '#593318',
      ring: '#ebbf86',
      accent: '#f2c94c',
    },
  },
  {
    species: 'apple',
    prefix: 'apple',
    woodItemId: 'apple_wood',
    materialItemId: 'apple_wood',
    label: 'Manzano',
    shortLabel: 'Manz.',
    wallHp: 42,
    pillarHp: 50,
    palette: {
      border: '#331c10',
      light: '#e8b36b',
      mid: '#c4833d',
      dark: '#854e1d',
      bark: '#663a15',
      ring: '#f7d58b',
      accent: '#e05348',
    },
  },
  {
    species: 'birch',
    prefix: 'birch',
    woodItemId: 'birch_wood',
    materialItemId: 'birch_wood',
    label: 'Abedul',
    shortLabel: 'Abed.',
    wallHp: 42,
    pillarHp: 50,
    palette: {
      border: '#38332b',
      light: '#f5efe0',
      mid: '#dfd5be',
      dark: '#ada189',
      bark: '#d4cfc3',
      ring: '#fff9eb',
      accent: '#4f4a42',
    },
  },
  {
    species: 'pine',
    prefix: 'pine',
    woodItemId: 'pine_wood',
    materialItemId: 'pine_wood',
    label: 'Pino',
    shortLabel: 'Pino',
    wallHp: 48,
    pillarHp: 56,
    palette: {
      border: '#29150b',
      light: '#d18e58',
      mid: '#a35d31',
      dark: '#693416',
      bark: '#4d2b18',
      ring: '#f0b67d',
      accent: '#598f46',
    },
  },
  {
    species: 'blossom',
    prefix: 'blossom',
    woodItemId: 'blossom_wood',
    materialItemId: 'blossom_wood',
    label: 'Cerezo',
    shortLabel: 'Cerezo',
    wallHp: 44,
    pillarHp: 52,
    palette: {
      border: '#30162b',
      light: '#e6a5c7',
      mid: '#bd759c',
      dark: '#7d4467',
      bark: '#52344f',
      ring: '#ffd6ee',
      accent: '#ff9ee0',
    },
  },
  {
    species: 'cypress',
    prefix: 'cypress',
    woodItemId: 'cypress_wood',
    materialItemId: 'cypress_wood',
    label: 'Ciprés',
    shortLabel: 'Ciprés',
    wallHp: 48,
    pillarHp: 56,
    palette: {
      border: '#262411',
      light: '#cfd17b',
      mid: '#9ea349',
      dark: '#656b26',
      bark: '#6e4a28',
      ring: '#ebf0a8',
      accent: '#85ad4a',
    },
  },
  {
    species: 'redwood',
    prefix: 'redwood',
    woodItemId: 'redwood_wood',
    materialItemId: 'redwood_wood',
    label: 'Secuoya',
    shortLabel: 'Secuoya',
    wallHp: 54,
    pillarHp: 64,
    palette: {
      border: '#290e0a',
      light: '#c95c44',
      mid: '#963826',
      dark: '#5c1c12',
      bark: '#6b2f21',
      ring: '#eb896e',
      accent: '#e0b34d',
    },
  },
  {
    species: 'willow',
    prefix: 'willow',
    woodItemId: 'willow_wood',
    materialItemId: 'willow_wood',
    label: 'Sauce',
    shortLabel: 'Sauce',
    wallHp: 44,
    pillarHp: 52,
    palette: {
      border: '#1f2926',
      light: '#9ec4b4',
      mid: '#6e9687',
      dark: '#426157',
      bark: '#594d54',
      ring: '#cde8dc',
      accent: '#73bfa6',
    },
  },
  {
    species: 'acacia',
    prefix: 'acacia',
    woodItemId: 'acacia_wood',
    materialItemId: 'acacia_wood',
    label: 'Acacia',
    shortLabel: 'Acacia',
    wallHp: 48,
    pillarHp: 56,
    palette: {
      border: '#361909',
      light: '#eb9749',
      mid: '#c76824',
      dark: '#823b11',
      bark: '#7a5330',
      ring: '#ffc17a',
      accent: '#e3b23c',
    },
  },
  {
    species: 'maple',
    prefix: 'maple',
    woodItemId: 'maple_wood',
    materialItemId: 'maple_wood',
    label: 'Arce',
    shortLabel: 'Arce',
    wallHp: 48,
    pillarHp: 56,
    palette: {
      border: '#33140b',
      light: '#e0894a',
      mid: '#b85a27',
      dark: '#783012',
      bark: '#5e3920',
      ring: '#ffba7d',
      accent: '#f28730',
    },
  },
  {
    species: 'frost_pine',
    prefix: 'frost_pine',
    woodItemId: 'frost_pine_wood',
    materialItemId: 'frost_pine_wood',
    label: 'Abeto Gélido',
    shortLabel: 'Abeto',
    wallHp: 52,
    pillarHp: 62,
    palette: {
      border: '#182433',
      light: '#b5d2eb',
      mid: '#7b9ec2',
      dark: '#466282',
      bark: '#455466',
      ring: '#e3f2ff',
      accent: '#7de0ff',
    },
  },
  {
    species: 'palm',
    prefix: 'palm',
    woodItemId: 'palm_wood',
    materialItemId: 'palm_wood',
    label: 'Palma',
    shortLabel: 'Palma',
    wallHp: 44,
    pillarHp: 52,
    palette: {
      border: '#36230d',
      light: '#ebd088',
      mid: '#c7a24f',
      dark: '#856426',
      bark: '#7d5432',
      ring: '#fff0b8',
      accent: '#63b848',
    },
  },
];

export const STONE_ROCK_SPECS: readonly StoneRockSpec[] = [
  {
    rockKind: 'limestone',
    prefix: 'limestone',
    materialItemId: 'limestone',
    label: 'Caliza',
    shortLabel: 'Caliza',
    requiredTier: 1,
    baseHp: 46,
    wallHp: 68,
    pillarHp: 74,
    fenceHp: 46,
    gateHp: 48,
    palette: {
      border: '#4f4636',
      light: '#ece2c8',
      mid: '#cfc09d',
      dark: '#9b8b68',
      bark: '#7a6c4e',
      ring: '#f7f1df',
      accent: '#e3c478',
    },
  },
  {
    rockKind: 'granite',
    prefix: 'granite',
    materialItemId: 'granite',
    label: 'Granito',
    shortLabel: 'Granito',
    requiredTier: 1,
    baseHp: 56,
    wallHp: 74,
    pillarHp: 80,
    fenceHp: 52,
    gateHp: 54,
    palette: {
      border: '#3b201b',
      light: '#dfa99b',
      mid: '#b87668',
      dark: '#7f493e',
      bark: '#5e322a',
      ring: '#f5cfc4',
      accent: '#e08955',
    },
  },
  {
    rockKind: 'slate',
    prefix: 'slate',
    materialItemId: 'slate',
    label: 'Pizarra',
    shortLabel: 'Pizarra',
    requiredTier: 1,
    baseHp: 58,
    wallHp: 76,
    pillarHp: 82,
    fenceHp: 52,
    gateHp: 54,
    palette: {
      border: '#1c232e',
      light: '#899cb3',
      mid: '#5a6b82',
      dark: '#384457',
      bark: '#262f3d',
      ring: '#b8cae0',
      accent: '#78b0d9',
    },
  },
  {
    rockKind: 'sandstone',
    prefix: 'sandstone',
    materialItemId: 'sandstone',
    label: 'Arenisca',
    shortLabel: 'Arenis.',
    requiredTier: 1,
    baseHp: 48,
    wallHp: 66,
    pillarHp: 72,
    fenceHp: 44,
    gateHp: 46,
    palette: {
      border: '#472b12',
      light: '#f0c478',
      mid: '#cb9143',
      dark: '#8d5b20',
      bark: '#6b4213',
      ring: '#fae0a8',
      accent: '#eb793b',
    },
  },
  {
    rockKind: 'travertine',
    prefix: 'travertine',
    materialItemId: 'travertine',
    label: 'Travertino',
    shortLabel: 'Travert.',
    requiredTier: 1,
    baseHp: 52,
    wallHp: 72,
    pillarHp: 78,
    fenceHp: 48,
    gateHp: 50,
    palette: {
      border: '#4a3723',
      light: '#efe2c4',
      mid: '#d1b484',
      dark: '#997b4f',
      bark: '#735a35',
      ring: '#faf3df',
      accent: '#d98743',
    },
  },
  {
    rockKind: 'marble',
    prefix: 'marble',
    materialItemId: 'marble',
    label: 'Mármol',
    shortLabel: 'Mármol',
    requiredTier: 2,
    baseHp: 76,
    wallHp: 88,
    pillarHp: 96,
    fenceHp: 62,
    gateHp: 64,
    palette: {
      border: '#445063',
      light: '#f7f9fc',
      mid: '#d5dfeb',
      dark: '#96a6ba',
      bark: '#6c7c91',
      ring: '#ffffff',
      accent: '#f0c659',
    },
  },
  {
    rockKind: 'basalt',
    prefix: 'basalt',
    materialItemId: 'basalt',
    label: 'Basalto',
    shortLabel: 'Basalto',
    requiredTier: 2,
    baseHp: 86,
    wallHp: 92,
    pillarHp: 100,
    fenceHp: 64,
    gateHp: 66,
    palette: {
      border: '#14171c',
      light: '#646d7d',
      mid: '#424854',
      dark: '#282c36',
      bark: '#1b1e26',
      ring: '#8f9aad',
      accent: '#eb7a34',
    },
  },
  {
    rockKind: 'jadeite',
    prefix: 'jadeite',
    materialItemId: 'jadeite',
    label: 'Jadeíta',
    shortLabel: 'Jadeíta',
    requiredTier: 2,
    baseHp: 82,
    wallHp: 86,
    pillarHp: 94,
    fenceHp: 60,
    gateHp: 62,
    palette: {
      border: '#153023',
      light: '#86cca4',
      mid: '#4f9671',
      dark: '#2c5e44',
      bark: '#1d422f',
      ring: '#bcf2d2',
      accent: '#78f5c7',
    },
  },
  {
    rockKind: 'quartzite',
    prefix: 'quartzite',
    materialItemId: 'quartzite',
    label: 'Cuarcita',
    shortLabel: 'Cuarc.',
    requiredTier: 2,
    baseHp: 80,
    wallHp: 90,
    pillarHp: 98,
    fenceHp: 62,
    gateHp: 64,
    palette: {
      border: '#42354a',
      light: '#f5e8f2',
      mid: '#d9bfd4',
      dark: '#9e7e99',
      bark: '#735870',
      ring: '#ffffff',
      accent: '#ff9ee0',
    },
  },
  {
    rockKind: 'obsidian',
    prefix: 'obsidian',
    materialItemId: 'obsidian',
    label: 'Obsidiana',
    shortLabel: 'Obsid.',
    requiredTier: 3,
    baseHp: 124,
    wallHp: 118,
    pillarHp: 126,
    fenceHp: 82,
    gateHp: 84,
    includeObsidianTools: true,
    palette: {
      border: '#120b1f',
      light: '#8b6eb8',
      mid: '#4a3569',
      dark: '#261a3b',
      bark: '#1a1129',
      ring: '#c2a6f0',
      accent: '#ff704d',
    },
  },
];

const generatedWoodBundles = WOOD_SPECIES_SPECS.map(createWoodSpeciesBundle);
const generatedStoneBundles = STONE_ROCK_SPECS.map(createStoneRockBundle);
const allMaterialBundles = [...generatedWoodBundles, ...generatedStoneBundles];

export const WOOD_ITEM_DEFINITIONS: Partial<Record<ItemId, ItemDefinition>> = Object.assign(
  {},
  ...generatedWoodBundles.map((b) => b.items),
);

export const WOOD_RECIPES: CraftingRecipe[] = generatedWoodBundles.flatMap((b) => b.recipes);

export const STONE_ITEM_DEFINITIONS: Partial<Record<ItemId, ItemDefinition>> = Object.assign(
  {},
  ...generatedStoneBundles.map((b) => b.items),
);

export const STONE_RECIPES: CraftingRecipe[] = generatedStoneBundles.flatMap((b) => b.recipes);

export const WOOD_LOG_ITEM_IDS: readonly ItemId[] = [
  'wood',
  ...WOOD_SPECIES_SPECS.map((spec) => spec.woodItemId),
];

export const STONE_RAW_ITEM_IDS: readonly ItemId[] = [
  'stone',
  ...STONE_ROCK_SPECS.map((spec) => spec.materialItemId),
];

export const WOOD_ARROW_ITEM_IDS: readonly ItemId[] = WOOD_SPECIES_SPECS.map(
  (spec) => `${spec.prefix}_arrow` as ItemId,
);

export const STONE_ARROW_ITEM_IDS: readonly ItemId[] = ['obsidian_arrow'];

const WOOD_LOG_ITEM_SET = new Set<ItemId>(WOOD_LOG_ITEM_IDS);
const STONE_RAW_ITEM_SET = new Set<ItemId>(STONE_RAW_ITEM_IDS);

export const TREE_SPECIES_TO_WOOD_ID: Record<WoodSpeciesId, WoodLogItemId> = Object.fromEntries(
  WOOD_SPECIES_SPECS.map((spec) => [spec.species, spec.woodItemId]),
) as Record<WoodSpeciesId, WoodLogItemId>;

export const WOOD_SPECIES_BY_ID: Record<WoodSpeciesId, WoodSpeciesSpec> = Object.fromEntries(
  WOOD_SPECIES_SPECS.map((spec) => [spec.species, spec]),
) as Record<WoodSpeciesId, WoodSpeciesSpec>;

export const STONE_ROCK_BY_ID: Record<StoneRockKind, StoneRockSpec> = Object.fromEntries(
  STONE_ROCK_SPECS.map((spec) => [spec.rockKind, spec]),
) as Record<StoneRockKind, StoneRockSpec>;

export const MATERIAL_STRUCTURE_META = new Map<StructureKind, MaterialStructureMeta>(
  allMaterialBundles.flatMap((b) => b.structures).map((m) => [m.kind, m]),
);

export const MATERIAL_FLOOR_META = new Map<FloorKind, MaterialFloorMeta>(
  allMaterialBundles.flatMap((b) => b.floors).map((m) => [m.kind, m]),
);

export function isWoodLogItemId(itemId: ItemId | null | undefined): boolean {
  return Boolean(itemId && WOOD_LOG_ITEM_SET.has(itemId));
}

export function isStoneRawItemId(itemId: ItemId | null | undefined): boolean {
  return Boolean(itemId && STONE_RAW_ITEM_SET.has(itemId));
}

export function getRockRequiredTier(rockKind: StoneRockKind | 'stone' | undefined): number {
  if (!rockKind || rockKind === 'stone') return 1;
  return STONE_ROCK_BY_ID[rockKind]?.requiredTier ?? 1;
}

export function getRockBaseHp(rockKind: StoneRockKind | 'stone' | undefined): number {
  if (!rockKind || rockKind === 'stone') return 48;
  return STONE_ROCK_BY_ID[rockKind]?.baseHp ?? 48;
}

export function getWoodItemForTreeSpecies(species: WoodSpeciesId): WoodLogItemId {
  return TREE_SPECIES_TO_WOOD_ID[species] ?? 'oak_wood';
}

export function getMaterialStructureMeta(kind: StructureKind | string | undefined): MaterialStructureMeta | undefined {
  if (!kind) return undefined;
  return MATERIAL_STRUCTURE_META.get(kind as StructureKind);
}

export function getMaterialFloorMeta(kind: FloorKind | string | undefined): MaterialFloorMeta | undefined {
  if (!kind) return undefined;
  return MATERIAL_FLOOR_META.get(kind as FloorKind);
}

export function getMaterialStructureMaxHp(kind: StructureKind | undefined): number | undefined {
  return getMaterialStructureMeta(kind)?.hp;
}

export function isWallStructureKind(kind: StructureKind | undefined): boolean {
  if (!kind) return false;
  if (
    kind === 'wood_wall' ||
    kind === 'stone_wall' ||
    kind === 'silver_wall' ||
    kind === 'gold_wall' ||
    kind === 'brick_wall' ||
    kind === 'mossy_wall' ||
    kind === 'hedge_wall' ||
    kind === 'terracotta_wall'
  ) {
    return true;
  }
  const arch = getMaterialStructureMeta(kind)?.archetype;
  return arch === 'wall' || arch === 'brick_wall';
}

export function isBrickWallStructureKind(kind: StructureKind | undefined): boolean {
  if (!kind) return false;
  if (kind === 'brick_wall') return true;
  return getMaterialStructureMeta(kind)?.archetype === 'brick_wall';
}

export function isStatueStructureKind(kind: StructureKind | undefined): boolean {
  if (!kind) return false;
  if (kind === 'stone_statue' || kind === 'fossil_relic') return true;
  return getMaterialStructureMeta(kind)?.archetype === 'statue';
}

export function isBrazierStructureKind(kind: StructureKind | undefined): boolean {
  if (!kind) return false;
  if (kind === 'iron_brazier') return true;
  return getMaterialStructureMeta(kind)?.archetype === 'brazier';
}

export function isFenceStructureKind(kind: StructureKind | undefined): boolean {
  if (!kind) return false;
  if (kind === 'wood_fence' || kind === 'iron_fence') return true;
  return getMaterialStructureMeta(kind)?.archetype === 'fence';
}

export function isGateStructureKind(kind: StructureKind | undefined): boolean {
  if (!kind) return false;
  if (kind === 'fence_gate') return true;
  return getMaterialStructureMeta(kind)?.archetype === 'gate';
}

export function isPillarStructureKind(kind: StructureKind | undefined): boolean {
  if (!kind) return false;
  if (kind === 'stone_pillar') return true;
  return getMaterialStructureMeta(kind)?.archetype === 'pillar';
}

export function isBarrelStructureKind(kind: StructureKind | undefined): boolean {
  if (!kind) return false;
  if (kind === 'wooden_barrel') return true;
  return getMaterialStructureMeta(kind)?.archetype === 'barrel';
}

export function isBedStructureKind(kind: StructureKind | undefined): boolean {
  if (!kind) return false;
  if (kind === 'cozy_bed') return true;
  return getMaterialStructureMeta(kind)?.archetype === 'bed';
}

export function isWorkbenchStructureKind(kind: StructureKind | undefined): boolean {
  if (!kind) return false;
  if (kind === 'workbench') return true;
  return getMaterialStructureMeta(kind)?.archetype === 'workbench';
}

export function isWardrobeStructureKind(kind: StructureKind | undefined): boolean {
  if (!kind) return false;
  if (kind === 'oak_wardrobe') return true;
  return getMaterialStructureMeta(kind)?.archetype === 'wardrobe';
}

export function isBookshelfStructureKind(kind: StructureKind | undefined): boolean {
  if (!kind) return false;
  if (kind === 'bookshelf') return true;
  return getMaterialStructureMeta(kind)?.archetype === 'bookshelf';
}

export function isPlanterStructureKind(kind: StructureKind | undefined): boolean {
  if (!kind) return false;
  if (kind === 'flower_planter' || kind === 'stone_planter') return true;
  return getMaterialStructureMeta(kind)?.archetype === 'planter';
}

export function isWoodChestKind(kind: StructureKind | undefined): boolean {
  if (!kind) return false;
  if (kind === 'chest' || kind === 'wooden_barrel') return true;
  const arch = getMaterialStructureMeta(kind)?.archetype;
  return arch === 'chest' || arch === 'barrel';
}

export function isWoodTableKind(kind: StructureKind | undefined): boolean {
  if (!kind) return false;
  if (kind === 'wood_table') return true;
  return getMaterialStructureMeta(kind)?.archetype === 'table';
}

export function isWoodChairKind(kind: StructureKind | undefined): boolean {
  if (!kind) return false;
  if (kind === 'wood_chair') return true;
  return getMaterialStructureMeta(kind)?.archetype === 'chair';
}

export function isWoodBenchKind(kind: StructureKind | undefined): boolean {
  if (!kind) return false;
  if (kind === 'wood_bench') return true;
  return getMaterialStructureMeta(kind)?.archetype === 'bench';
}

export function isWoodSignpostKind(kind: StructureKind | undefined): boolean {
  if (!kind) return false;
  if (kind === 'signpost') return true;
  return getMaterialStructureMeta(kind)?.archetype === 'signpost';
}
