export type GameScreenState = 'title' | 'playing' | 'paused' | 'gameover';

export type ItemId =
  | 'wood_axe'
  | 'stone_axe'
  | 'copper_axe'
  | 'iron_axe'
  | 'wood_pick'
  | 'stone_pick'
  | 'copper_pick'
  | 'iron_pick'
  | 'wood_sword'
  | 'stone_sword'
  | 'iron_sword'
  | 'scythe'
  | 'hoe'
  | 'wood_hammer'
  | 'stone_hammer'
  | 'wood_shovel'
  | 'stone_shovel'
  | 'copper_shovel'
  | 'iron_shovel'
  | 'rope'
  | 'dirt'
  | 'dirt_path'
  | 'wood'
  | 'stone'
  | 'fiber'
  | 'coal'
  | 'copper_ore'
  | 'copper_ingot'
  | 'iron_ore'
  | 'iron_ingot'
  | 'crystal'
  | 'berry'
  | 'apple'
  | 'raw_meat'
  | 'cooked_meat'
  | 'slime_gel'
  | 'wheat_seeds'
  | 'carrot_seeds'
  | 'pumpkin_seeds'
  | 'wheat'
  | 'carrot'
  | 'pumpkin'
  | 'bread'
  | 'carrot_soup'
  | 'baked_pumpkin'
  | 'workbench'
  | 'campfire'
  | 'furnace'
  | 'torch'
  | 'wood_wall'
  | 'stone_wall'
  | 'wood_floor'
  | 'stone_floor'
  | 'temple_floor'
  | 'mossy_floor'
  | 'wood_fence'
  | 'fence_gate'
  | 'chest'
  | 'wood_table'
  | 'wood_chair'
  | 'cozy_bed'
  | 'flower_pot'
  | 'lantern'
  | 'hay_bale'
  | 'wheelbarrow'
  | 'wood_boat'
  | 'village_well'
  | 'town_fountain'
  | 'market_stall'
  | 'signpost'
  | 'wood_bench'
  | 'stone_pillar'
  | 'mossy_wall'
  | 'ancient_altar'
  | 'monolith'
  | 'stone_statue'
  | 'windmill'
  | 'leather'
  | 'wool'
  | 'egg'
  | 'honey'
  | 'mushroom'
  | 'fried_egg'
  | 'honey_bread'
  | 'mushroom_stew'
  | 'traveler_backpack'
  | 'glow_mushroom'
  | 'fishing_rod'
  | 'raw_fish'
  | 'cooked_fish'
  | 'wind_anklet'
  | 'copper_bracer'
  | 'iron_buckler'
  | 'magnet_stone'
  | 'glow_charm'
  | 'vitality_pendant'
  | 'swift_gloves'
  | 'crystal_heart'
  | 'cloth'
  | 'straw_hat'
  | 'beret'
  | 'hunter_cap'
  | 'leather_cap'
  | 'flower_crown'
  | 'copper_helm'
  | 'miner_helmet'
  | 'iron_helm'
  | 'wizard_hat'
  | 'traveler_tunic'
  | 'wool_sweater'
  | 'leather_vest'
  | 'copper_plate'
  | 'iron_plate'
  | 'mage_robe'
  | 'cloth_pants'
  | 'field_boots'
  | 'leather_boots'
  | 'copper_greaves'
  | 'iron_greaves'
  | 'explorer_cape'
  | 'leaf_cloak'
  | 'royal_cape'
  | 'red_scarf'
  | 'blue_scarf'
  | 'amber_scarf'
  | 'adventurer_goggles'
  | 'utility_belt'
  // --- BATCH 1: MINERALS, ALLOYS, GEMS, COLORED TORCHES & RINGS ---
  | 'silver_ore'
  | 'silver_ingot'
  | 'silver_pick'
  | 'silver_axe'
  | 'silver_sword'
  | 'silver_hammer'
  | 'silver_helm'
  | 'silver_plate'
  | 'silver_greaves'
  | 'silver_wall'
  | 'silver_floor'
  | 'gold_ore'
  | 'gold_ingot'
  | 'gold_pick'
  | 'gold_axe'
  | 'gold_sword'
  | 'gold_hammer'
  | 'gold_helm'
  | 'gold_plate'
  | 'gold_greaves'
  | 'gold_wall'
  | 'gold_floor'
  | 'steel_ingot'
  | 'steel_pick'
  | 'steel_axe'
  | 'steel_sword'
  | 'steel_hammer'
  | 'steel_helm'
  | 'steel_plate'
  | 'steel_greaves'
  | 'crystal_pick'
  | 'crystal_axe'
  | 'crystal_sword'
  | 'ruby'
  | 'sapphire'
  | 'emerald'
  | 'amethyst'
  | 'ruby_torch'
  | 'sapphire_torch'
  | 'emerald_torch'
  | 'amethyst_torch'
  | 'crystal_torch'
  | 'ruby_ring'
  | 'sapphire_ring'
  | 'emerald_ring'
  | 'amethyst_ring'
  // --- BATCH 2: ALCHEMY, TAVERN FOOD, DECOR, LIGHTING & WEAPONS ---
  | 'glass_vial'
  | 'healing_potion'
  | 'vitality_elixir'
  | 'swiftness_potion'
  | 'berserk_potion'
  | 'ironskin_potion'
  | 'night_owl_potion'
  | 'royal_elixir'
  | 'apple_pie'
  | 'pumpkin_soup'
  | 'fish_stew'
  | 'berry_jam'
  | 'sweet_cake'
  | 'grilled_skewers'
  | 'herbal_tea'
  | 'golden_apple'
  | 'brick_floor'
  | 'cobble_floor'
  | 'red_carpet'
  | 'blue_carpet'
  | 'brick_wall'
  | 'hedge_wall'
  | 'iron_fence'
  | 'copper_lantern'
  | 'iron_brazier'
  | 'crystal_lamp'
  | 'wooden_barrel'
  | 'bookshelf'
  | 'alchemy_table'
  | 'oak_wardrobe'
  | 'flower_planter'
  | 'scarecrow_decor'
  | 'training_dummy'
  | 'trophy_pedestal'
  | 'copper_sword'
  | 'copper_hammer'
  | 'iron_hammer'
  | 'hunter_spear'
  | 'battle_axe'
  | 'sun_blade'
  | 'amethyst_staff'
  | 'lucky_clover'
  | 'bee_charm'
  | 'iron_shield'
  | 'lantern_belt'
  | 'berserker_band'
  | 'alchemist_coat'
  | 'royal_crown'
  | 'shadow_cloak'
  // --- WORKSTATIONS & BANNERS ---
  | 'anvil'
  | 'loom'
  | 'arcane_table'
  | 'camp_banner'
  | 'crimson_flag'
  | 'royal_banner'
  // --- BATCH 3: ALCHEMY HERBS/POTIONS, DISTINCT WEAPONS, FISHING & ADVANCED CROPS/DISHES ---
  | 'water_flask'
  | 'sun_flower'
  | 'moon_moss'
  | 'fire_leaf'
  | 'blue_mushroom'
  | 'medium_healing_potion'
  | 'greater_healing_potion'
  | 'mining_potion'
  | 'magnet_potion'
  | 'venom_potion'
  | 'mana_potion'
  | 'iron_spear'
  | 'crystal_spear'
  | 'copper_dagger'
  | 'iron_dagger'
  | 'crystal_dagger'
  | 'stone_mace'
  | 'iron_warhammer'
  | 'steel_warhammer'
  | 'wood_bow'
  | 'hunter_bow'
  | 'crystal_bow'
  | 'wood_arrow'
  | 'stone_arrow'
  | 'iron_arrow'
  | 'fire_arrow'
  | 'crystal_arrow'
  | 'ruby_staff'
  | 'sapphire_staff'
  | 'emerald_staff'
  | 'river_trout'
  | 'golden_carp'
  | 'abyssal_mine_fish'
  | 'rain_lightning_fish'
  | 'treasure_crate'
  | 'old_boot'
  | 'ancient_relic'
  | 'corn_seeds'
  | 'corn'
  | 'tomato_seeds'
  | 'tomato'
  | 'potato_seeds'
  | 'potato'
  | 'strawberry_seeds'
  | 'strawberry'
  | 'sugarcane_seeds'
  | 'sugarcane'
  | 'corn_chowder'
  | 'tomato_risotto'
  | 'fish_tacos'
  | 'stuffed_potato'
  | 'strawberry_tart'
  | 'glazed_golden_carp'
  | 'abyssal_storm_feast'
  // --- FIRST BOSS: CENTINELA DEL DESTELLO ---
  | 'flash_monolith'
  | 'flash_core'
  | 'awakening_charm'
  | 'sentinel_trophy'
  | 'monolith_pedestal'
  // --- PETS / MASCOTAS ---
  | 'pet_treat'
  | 'beast_charm'
  // --- PRIMORDIAL STONES & DORMANT UNDERWORLD STAFF ---
  | 'underworld_staff'
  // --- BATCH: 12 WOOD SPECIES & DERIVATIVES ---
  | WoodItemId
  // --- BATCH 2: STONES, MASONRY & NON-MINERAL MINE DISCOVERIES ---
  | StoneItemId
  | MineExpansionItemId;

export type WoodSpeciesId =
  | 'oak'
  | 'apple'
  | 'birch'
  | 'pine'
  | 'blossom'
  | 'cypress'
  | 'redwood'
  | 'willow'
  | 'acacia'
  | 'maple'
  | 'frost_pine'
  | 'palm';

export type WoodDerivedBlockSuffix =
  | 'wall'
  | 'fence'
  | 'gate'
  | 'pillar'
  | 'chest'
  | 'table'
  | 'chair'
  | 'bench'
  | 'signpost'
  | 'barrel'
  | 'wardrobe'
  | 'bookshelf'
  | 'planter'
  | 'bed'
  | 'workbench';

export type WoodDerivedToolSuffix =
  | 'axe'
  | 'pick'
  | 'sword'
  | 'hammer'
  | 'shovel'
  | 'bow'
  | 'arrow';

export type WoodLogItemId = `${WoodSpeciesId}_wood`;
export type WoodFloorKind = `${WoodSpeciesId}_floor`;
export type WoodStructureKind = `${WoodSpeciesId}_${WoodDerivedBlockSuffix}`;
export type WoodToolItemId = `${WoodSpeciesId}_${WoodDerivedToolSuffix}`;
export type WoodItemId = WoodLogItemId | WoodFloorKind | WoodStructureKind | WoodToolItemId;

export type StoneRockKind =
  | 'limestone'
  | 'granite'
  | 'slate'
  | 'sandstone'
  | 'travertine'
  | 'marble'
  | 'basalt'
  | 'jadeite'
  | 'quartzite'
  | 'obsidian';

export type StoneDerivedBuildingSuffix =
  | 'wall'
  | 'fence'
  | 'gate'
  | 'pillar'
  | 'brick_wall'
  | 'statue'
  | 'brazier'
  | 'bench'
  | 'table'
  | 'lantern';

export type StoneDerivedFloorSuffix = 'floor' | 'tile_floor';
export type StoneBrickItemId = `${StoneRockKind}_bricks`;
export type StoneFloorKind = `${StoneRockKind}_${StoneDerivedFloorSuffix}`;
export type StoneStructureKind = `${StoneRockKind}_${StoneDerivedBuildingSuffix}`;
export type ObsidianToolItemId = `obsidian_${WoodDerivedToolSuffix}`;
export type StoneItemId =
  | StoneRockKind
  | StoneBrickItemId
  | StoneFloorKind
  | StoneStructureKind
  | ObsidianToolItemId;

export type MineExpansionFloorKind =
  | 'terracotta_floor'
  | 'mosaic_floor'
  | 'jade_mosaic_floor'
  | 'ceramic_tile_floor';
export type MineExpansionStructureKind =
  | 'terracotta_wall'
  | 'ceramic_vase'
  | 'fossil_relic'
  | 'amber_torch'
  | 'amber_lantern'
  | 'mine_urn'
  | 'miner_crate'
  | 'stone_well'
  | 'carved_monolith'
  | 'geode_lamp'
  | 'stone_planter';

export type MineExpansionItemId =
  | 'clay_lump'
  | 'ceramic_brick'
  | 'fossil_shard'
  | 'fossil_blade'
  | 'fossil_shield'
  | 'amber_chunk'
  | 'amber_charm'
  | 'resin_tonic'
  | 'geode'
  | 'cave_root'
  | 'cave_stew'
  | 'roasted_cave_root'
  | 'granite_mace'
  | 'slate_dagger'
  | 'jade_talisman'
  | MineExpansionFloorKind
  | MineExpansionStructureKind;

export type EquipSlotKind = 'head' | 'chest' | 'boots' | 'cape';
export type ItemCategory =
  | 'tool'
  | 'weapon'
  | 'resource'
  | 'food'
  | 'placeable'
  | 'seed'
  | 'accessory'
  | 'clothing';
export type SlotArea = 'hotbar' | 'backpack' | 'wheelbarrow' | 'accessories' | 'equipment';
export type CarryArea = Exclude<SlotArea, 'accessories' | 'equipment'>;
export type ToolKind =
  | 'axe'
  | 'pick'
  | 'sword'
  | 'scythe'
  | 'hoe'
  | 'rod'
  | 'hammer'
  | 'shovel'
  | 'bow'
  | 'staff';
export type WeaponStyle = 'sword' | 'spear' | 'dagger' | 'mace' | 'bow' | 'staff';
export type StaffElement = 'amethyst' | 'ruby' | 'sapphire' | 'emerald';
export type ArrowElement = 'normal' | 'fire' | 'crystal';
export type GroundKind = 'loose_dirt' | 'dirt_path' | 'cleared_meadow';
export type FloorKind =
  | 'wood_floor'
  | 'stone_floor'
  | 'temple_floor'
  | 'mossy_floor'
  | 'silver_floor'
  | 'gold_floor'
  | 'brick_floor'
  | 'cobble_floor'
  | 'red_carpet'
  | 'blue_carpet'
  | WoodFloorKind
  | StoneFloorKind
  | MineExpansionFloorKind;
export type CropKind =
  | 'wheat'
  | 'carrot'
  | 'pumpkin'
  | 'corn'
  | 'tomato'
  | 'potato'
  | 'strawberry'
  | 'sugarcane';
export type StructureKind =
  | 'workbench'
  | 'anvil'
  | 'alchemy_table'
  | 'loom'
  | 'arcane_table'
  | 'camp_banner'
  | 'crimson_flag'
  | 'royal_banner'
  | 'campfire'
  | 'furnace'
  | 'torch'
  | 'ruby_torch'
  | 'sapphire_torch'
  | 'emerald_torch'
  | 'amethyst_torch'
  | 'crystal_torch'
  | 'wood_wall'
  | 'stone_wall'
  | 'silver_wall'
  | 'gold_wall'
  | 'brick_wall'
  | 'hedge_wall'
  | 'wood_fence'
  | 'iron_fence'
  | 'fence_gate'
  | 'chest'
  | 'wooden_barrel'
  | 'wood_table'
  | 'wood_chair'
  | 'cozy_bed'
  | 'bookshelf'
  | 'oak_wardrobe'
  | 'flower_pot'
  | 'flower_planter'
  | 'scarecrow_decor'
  | 'training_dummy'
  | 'trophy_pedestal'
  | 'lantern'
  | 'copper_lantern'
  | 'iron_brazier'
  | 'crystal_lamp'
  | 'hay_bale'
  | 'village_well'
  | 'town_fountain'
  | 'market_stall'
  | 'signpost'
  | 'wood_bench'
  | 'stone_pillar'
  | 'mossy_wall'
  | 'ancient_altar'
  | 'monolith'
  | 'monolith_pedestal'
  | 'sentinel_trophy'
  | 'stone_statue'
  | 'windmill'
  | 'primordial_stone'
  | WoodStructureKind
  | StoneStructureKind
  | MineExpansionStructureKind;

export type FoodBuffKind =
  | 'speed'
  | 'regen'
  | 'might'
  | 'defense'
  | 'light'
  | 'mining'
  | 'magnet'
  | 'venom'
  | 'fury';

export interface FoodBuffSpec {
  kind: FoodBuffKind;
  duration: number;
  power: number;
  label: string;
}

export interface ActiveBuff {
  kind: FoodBuffKind;
  remaining: number;
  duration: number;
  label: string;
  power: number;
}

export interface EquipmentVisuals {
  head: ItemId | 'none';
  chest: ItemId | 'none';
  boots: ItemId | 'none';
  cape?: ItemId | 'none';
  scarf?: ItemId | 'none';
  goggles?: boolean;
  belt?: boolean;
  backpack: boolean;
}

export interface CampObjective {
  id: string;
  title: string;
  progress: number;
  target: number;
}

export interface AccessoryEffect {
  moveSpeedMult?: number;
  dashCooldownMult?: number;
  mightMult?: number;
  damageReduction?: number;
  bonusMaxHp?: number;
  pickupRadiusMult?: number;
  lightRadiusBonus?: number;
  passiveRegen?: number;
  hungerDrainMult?: number;
  swingSpeedMult?: number;
  manaRegenBonus?: number;
  slowDurationMult?: number;
  extraPetSlots?: number;
  summary: string;
}

export interface ArmorVisualColors {
  main: string;
  light: string;
  shade: string;
  trim?: string;
}

export interface ItemDefinition {
  id: ItemId;
  name: string;
  shortName: string;
  category: ItemCategory;
  maxStack: number;
  toolKind?: ToolKind;
  weaponStyle?: WeaponStyle;
  tier?: number;
  damage?: number;
  reach?: number;
  swingSpeedMult?: number;
  knockbackMult?: number;
  stunDuration?: number;
  coneRad?: number;
  manaCost?: number;
  staffElement?: StaffElement;
  arrowDamage?: number;
  arrowElement?: ArrowElement;
  usableLoot?: boolean;
  foodHunger?: number;
  foodHeal?: number;
  foodMana?: number;
  foodBuff?: FoodBuffSpec;
  foodBuffs?: FoodBuffSpec[];
  equipSlot?: EquipSlotKind;
  accessoryEffect?: AccessoryEffect;
  placeKind?: StructureKind;
  floorKind?: FloorKind;
  groundKind?: GroundKind | 'restore_grass';
  cropKind?: CropKind;
  blocksMovement?: boolean;
  lightRadius?: number;
  lightColor?: string;
  lightRgb?: string;
  metalColor?: string;
  armorColors?: ArmorVisualColors;
}

export interface InventorySlot {
  itemId: ItemId;
  count: number;
}

export interface RecipeIngredient {
  itemId: ItemId;
  count: number;
}

export type RecipeCategory = 'base' | 'mine' | 'farm' | 'cook' | 'accessory' | 'clothing';

export type CraftingStationId =
  | 'hand'
  | 'workbench'
  | 'campfire'
  | 'furnace'
  | 'anvil'
  | 'alchemy_table'
  | 'loom'
  | 'arcane_table';

export type ModalCraftStationKind =
  | 'workbench'
  | 'anvil'
  | 'alchemy_table'
  | 'loom'
  | 'arcane_table';

export interface CraftingRecipe {
  id: string;
  outputId: ItemId;
  outputCount: number;
  ingredients: RecipeIngredient[];
  station: CraftingStationId;
  category: RecipeCategory;
  requiresWater?: boolean;
  starterUnlocked?: boolean;
  unlockItems?: ItemId[];
}

export type BiomeId =
  | 'dawn_meadow'
  | 'mossy_ruins'
  | 'twilight_garden'
  | 'golden_terrace'
  | 'autumn_maple'
  | 'frost_pine'
  | 'misty_fen'
  | 'red_canyon';

export interface BiomePalette {
  id: BiomeId;
  label: string;
  groundBase: string;
  groundAlt: string;
  groundTrimmed: string;
  pathColor: string;
  pathEdge: string;
  waterBase: string;
  waterHighlight: string;
  bladeBase: string;
  bladeMid: string;
  bladeTip: string;
  ambientParticle: string;
}

export type PlantKind =
  | 'grass'
  | 'dense'
  | 'berry_bush'
  | 'dandelion'
  | 'daisy'
  | 'clover'
  | 'bramble'
  | 'mushroom'
  | 'glow_mushroom'
  | 'sun_flower'
  | 'moon_moss'
  | 'fire_leaf'
  | 'blue_mushroom'
  | 'autumn_fern'
  | 'frost_bloom'
  | 'bog_reed'
  | 'cactus'
  | 'cave_root';

export interface GrassTuft {
  id: string;
  tx: number;
  ty: number;
  x: number;
  y: number;
  kind: PlantKind;
  hp: number;
  maxHp: number;
  isCut: boolean;
  regrowTimer: number;
  bendX: number;
  bendY: number;
  bendVx: number;
  bendVy: number;
  phaseOffset: number;
}

export type TreeSizeTier = 'tiny' | 'small' | 'normal' | 'large' | 'giant';

export interface TreeEntity {
  id: string;
  tx: number;
  ty: number;
  x: number;
  y: number;
  species: WoodSpeciesId;
  sizeTier?: TreeSizeTier;
  hp: number;
  maxHp: number;
  chopped: boolean;
  regrowTimer: number;
  shakeTimer: number;
  hitFlash: number;
  hasBeehive?: boolean;
}

export type OreKind =
  | 'stone'
  | 'coal'
  | 'copper'
  | 'iron'
  | 'silver'
  | 'gold'
  | 'crystal'
  | 'ruby'
  | 'sapphire'
  | 'emerald'
  | 'amethyst'
  | 'clay'
  | 'fossil'
  | 'amber'
  | 'geode';

export interface StoneEntity {
  id: string;
  tx: number;
  ty: number;
  x: number;
  y: number;
  oreKind: OreKind;
  rockKind?: StoneRockKind | 'stone';
  hp: number;
  maxHp: number;
  depleted: boolean;
  regrowTimer: number;
  hitFlash: number;
  size: 'small' | 'medium';
}

export interface PlacedFloor {
  tx: number;
  ty: number;
  kind: FloorKind;
  hitFlash: number;
}

export interface PlacedGround {
  tx: number;
  ty: number;
  kind: GroundKind;
}

export interface SavedGroundRecord {
  tx: number;
  ty: number;
  kind: GroundKind;
}

export interface FarmPlot {
  tx: number;
  ty: number;
  cropKind: CropKind | null;
  stage: number; // 0 = seed, 1 = sprout, 2 = growing, 3 = mature
  plantedDay: number;
  lastGrownDay: number;
  rainBonusProgress?: number;
}

export interface StructureFootprint {
  w: number;
  h: number;
}

export interface FurnaceState {
  fuel: InventorySlot | null;
  input: InventorySlot | null;
  output: InventorySlot | null;
  burnTime: number;
  burnDuration: number;
  smeltProgress: number;
  smeltDuration: number;
  activeInputId: ItemId | null;
}

export interface PlacedStructure {
  id: string;
  tx: number;
  ty: number;
  x: number;
  y: number;
  kind: StructureKind;
  widthTiles?: number;
  heightTiles?: number;
  hp: number;
  maxHp: number;
  hitFlash: number;
  blocksMovement: boolean;
  lightRadius: number;
  rotation?: number; // 0..3
  isOpen?: boolean; // for fence_gate
  slotted?: boolean; // for monolith_pedestal boss altar
  stoneIndex?: number; // for primordial_stone (0..15)
  chestSlots?: Array<InventorySlot | null>; // for chest (15 slots)
  furnace?: FurnaceState; // for furnace timed smelting
}

export type MonsterKind =
  | 'slime'
  | 'stalker'
  | 'bat'
  | 'golem'
  | 'elder_golem'
  | 'thorn_beetle'
  | 'scarecrow'
  | 'moss_spider'
  | 'stone_sentinel'
  | 'twilight_wisp'
  | 'spore_cap'
  | 'golden_hornet'
  | 'sun_specter'
  | 'ember_hound'
  | 'hollow_pumpkin'
  | 'frost_wisp'
  | 'ice_golem'
  | 'bog_slime'
  | 'fen_stalker'
  | 'canyon_scorpion'
  | 'sand_wraith'
  | 'meadow_hopper'
  | 'burrow_mite'
  | 'briar_sprite'
  | 'petal_mantis'
  | 'meadow_centipede'
  | 'bloom_treant'
  | 'hay_behemoth'
  | 'meadow_wyrm'
  | 'lichen_tick'
  | 'fern_imp'
  | 'relic_wisp'
  | 'bark_prowler'
  | 'ruin_crawler'
  | 'fungal_warden'
  | 'moss_colossus'
  | 'ancient_hydra'
  | 'twilight_moth'
  | 'fae_sprite'
  | 'petal_weaver'
  | 'moon_lynx'
  | 'silk_serpent'
  | 'mycelium_brute'
  | 'willow_colossus'
  | 'sylvan_leviathan'
  | 'flash_sentinel';

export type MonsterState = 'wander' | 'chase' | 'windup' | 'recover';

export type EnemyProjectileKind =
  | 'wisp_orb'
  | 'sun_bolt'
  | 'boulder'
  | 'frost_shard'
  | 'ember_bolt'
  | 'thorn_bolt'
  | 'moss_bolt'
  | 'twilight_bolt'
  | 'flash_shard';

export interface EnemyProjectile {
  active: boolean;
  kind: EnemyProjectileKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  damage: number;
  life: number;
  maxLife: number;
  color: string;
}

export interface WebPatch {
  active: boolean;
  x: number;
  y: number;
  life: number;
  maxLife: number;
  radius: number;
}

export type PlayerProjectileKind = 'arrow' | 'magic_bolt';

export interface PlayerProjectile {
  active: boolean;
  kind: PlayerProjectileKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  damage: number;
  life: number;
  maxLife: number;
  color: string;
  glowColor?: string;
  element?: ArrowElement | StaffElement;
  pierceLeft: number;
  knockback: number;
  hitIds: number[];
}

export interface MonsterEntity {
  active: boolean;
  id: number;
  kind: MonsterKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  facingAngle: number;
  hp: number;
  maxHp: number;
  damageScale: number;
  state: MonsterState;
  stateTimer: number;
  hitFlash: number;
  invulnTimer: number;
  shieldTimer: number;
  dyingTimer: number;
  stunTimer?: number;
  poisonTimer?: number;
  poisonTickTimer?: number;
  burnTimer?: number;
  burnTickTimer?: number;
  slowTimer?: number;
  dayDespawnTimer?: number;
  alerted: boolean;
  attackAngle: number;
  variant: number;
  wanderAngle: number;
  animPhase: number;
  walkCycle: number;
  hopZ: number;
  hopVz: number;
  biomeVariant?: 'mine' | 'moss' | 'twilight' | 'golden' | 'autumn' | 'frost' | 'fen' | 'canyon';
  homeSiteId?: string;
  bossPhase?: 1 | 2;
  bossAttackIndex?: number;
  bossAttackMode?: 'lunge' | 'volley' | 'flash';
  bossFlashRadius?: number;
}

export type AnimalKind =
  | 'rabbit'
  | 'chicken'
  | 'sheep'
  | 'deer'
  | 'boar'
  | 'fox'
  | 'frog'
  | 'cow'
  | 'badger'
  | 'owl'
  | 'gazelle'
  | 'raccoon'
  | 'polar_bear'
  | 'turtle'
  | 'armadillo';
export type AnimalState =
  | 'idle'
  | 'graze'
  | 'wander'
  | 'flee'
  | 'windup'
  | 'charge'
  | 'recover'
  | 'follow_lure'
  | 'guide';

export interface AnimalEntity {
  active: boolean;
  id: number;
  kind: AnimalKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  facingAngle: number;
  hp: number;
  maxHp: number;
  state: AnimalState;
  stateTimer: number;
  hitFlash: number;
  invulnTimer: number;
  walkCycle: number;
  hopZ: number;
  hopVz: number;
  grazeAmount: number;
  tailPhase: number;
  variant: number; // subtle coat / antler variation (0..3)
  sheared: boolean;
  shearedDay: number;
  eggTimer: number;
  provoked: boolean;
  tameHearts?: number;
  guideTargetX?: number;
  guideTargetY?: number;
  guideTimer?: number;
}

export type PetRole = 'combat' | 'pack' | 'utility' | 'support';
export type PetMode = 'active' | 'stay' | 'home';

export interface PetEntity {
  id: string;
  kind: AnimalKind;
  name: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  facingAngle: number;
  hp: number;
  maxHp: number;
  mode: PetMode;
  zone: ActiveZone;
  homeX: number;
  homeY: number;
  variant: number;
  walkCycle: number;
  hopZ: number;
  hopVz: number;
  tailPhase: number;
  hitFlash: number;
  invulnTimer: number;
  attackCooldown: number;
  knockedOutTimer: number;
  lungeTimer: number;
  lungeTargetId: number | null;
  bagSlots: Array<InventorySlot | null>;
  sheared: boolean;
  shearedDay: number;
  eggTimer: number;
  collarColor: string;
}

export interface HudPetSummary {
  id: string;
  kind: AnimalKind;
  name: string;
  role: PetRole;
  roleLabel: string;
  abilitySummary: string;
  hp: number;
  maxHp: number;
  mode: PetMode;
  zone: ActiveZone;
  knockedOut: boolean;
  bagSlots: Array<InventorySlot | null>;
  collarColor: string;
  canShear: boolean;
}

export type MicroCritterKind = 'bird' | 'butterfly' | 'firefly' | 'fish' | 'bee' | 'cave_beetle';

export interface MicroCritter {
  active: boolean;
  id: number;
  kind: MicroCritterKind;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  state: 'perched' | 'fly' | 'swim';
  phase: number;
  color: string;
  life: number;
}

export type WeatherKind = 'clear' | 'breeze' | 'rain' | 'mist';

export type TileTerrain = 'grass' | 'clearing' | 'path' | 'water' | 'bridge';

export type WorldSiteKind = 'camp' | 'village' | 'temple' | 'mine' | 'ruin' | 'outpost' | 'shrine';
export type VillageSize = 'small' | 'medium' | 'large' | 'grand';
export type VillageRoofStyle = 'thatch' | 'terracotta' | 'slate' | 'timber' | 'mossy' | 'temple';
export type VillageBuildingRole = 'cottage' | 'smithy' | 'bakery' | 'hall' | 'store' | 'tavern' | 'tower';
export type SiteVariant =
  | 'sun_temple'
  | 'forest_sanctuary'
  | 'crystal_observatory'
  | 'ruined_keep'
  | 'ruined_cloister'
  | 'stone_henge'
  | 'flash_circle'
  | 'windmill_farm'
  | 'watchtower'
  | 'ranger_cabin'
  | 'wayside_inn'
  | 'traveler_shrine'
  | 'rune_circle'
  | 'sacred_spring';

export interface VillageRoof {
  id: string;
  siteId: string;
  tx1: number;
  ty1: number;
  tx2: number;
  ty2: number;
  style: VillageRoofStyle;
  role?: VillageBuildingRole;
  doorTx?: number;
  doorTy?: number;
  doorWidth?: number;
  doorSide?: 'south' | 'north' | 'east' | 'west';
  roofAxis?: 'ew' | 'ns';
  hasChimney: boolean;
  chimneyTx: number;
  chimneyTy: number;
  wallKeys: string[];
}

export interface VillageLayout {
  siteId: string;
  name: string;
  size: VillageSize;
  centerTx: number;
  centerTy: number;
  floors: Array<{ tx: number; ty: number; kind: FloorKind }>;
  structures: Array<{
    tx: number;
    ty: number;
    kind: StructureKind;
    rotation?: number;
    isOpen?: boolean;
    chestSlots?: Array<InventorySlot | null>;
  }>;
  farms: Array<{ tx: number; ty: number; cropKind: CropKind; stage: number }>;
  roofs: VillageRoof[];
  parkedWheelbarrow?: { tx: number; ty: number };
}

export interface WorldSite {
  id: string;
  kind: WorldSiteKind;
  regionX: number;
  regionY: number;
  centerTx: number;
  centerTy: number;
  radiusTiles: number;
  biome: BiomeId;
  seed: number;
  active: boolean;
  villageSize?: VillageSize;
  variant?: SiteVariant;
}

export interface WorldGenConfig {
  enabledSiteKinds: WorldSiteKind[];
}

export type MicroPoiKind =
  | 'fairy_ring'
  | 'traveler_camp'
  | 'quarry_outcrop'
  | 'apiary_grove'
  | 'roadside_waystone'
  | 'abandoned_ruin'
  | 'lakeside_pier';

export interface MicroPoiSite {
  id: string;
  kind: MicroPoiKind;
  cellX: number;
  cellY: number;
  centerTx: number;
  centerTy: number;
  radiusTiles: number;
  biome: BiomeId;
  seed: number;
}

export interface TileInfo {
  tx: number;
  ty: number;
  terrain: TileTerrain;
  biome: BiomeId;
  elevation: number;
  moisture: number;
  hasPebble: boolean;
  siteReservation: WorldSite | null;
  bridgeAxis?: 'ew' | 'ns';
}

export type ActiveZone = 'surface' | 'mine';

export type MineTileKind = 'cave_floor' | 'soft_rock' | 'cave_water';

export interface MineSoftRock {
  tx: number;
  ty: number;
  hp: number;
  maxHp: number;
  hitFlash: number;
  oreKind?: OreKind;
  rockKind?: StoneRockKind | 'stone';
}

export interface MineCuriositySpawn {
  kind: 'mine_urn' | 'miner_crate' | 'fossil_relic';
  tx: number;
  ty: number;
}

export interface MineLayout {
  mineId: string;
  floor: number;
  seed: number;
  halfW: number;
  halfH: number;
  upLadder: { tx: number; ty: number };
  downLadder: { tx: number; ty: number } | null;
  tiles: Map<string, MineTileKind>;
  initialSoftRocks: Map<string, MineSoftRock>;
  initialStones: Map<string, StoneEntity>;
  initialMushrooms: Map<string, GrassTuft>;
  initialCuriosities: Map<string, MineCuriositySpawn>;
  starterLightTiles: Array<{ tx: number; ty: number }>;
}

export interface FishingState {
  active: boolean;
  bobberX: number;
  bobberY: number;
  timer: number;
  biteWindow: number;
}

export type SwingPhase = 'idle' | 'windup' | 'sweep' | 'follow' | 'recover';

export interface PlayerState {
  x: number;
  y: number;
  vx: number;
  vy: number;
  facingAngle: number;
  walkDistance: number;
  squashX: number;
  squashY: number;
  hp: number;
  maxHp: number;
  mana: number;
  maxMana: number;
  hunger: number;
  maxHunger: number;
  invulnTimer: number;
  activeHotbarIndex: number;
  hotbar: Array<InventorySlot | null>;
  backpack: Array<InventorySlot | null>;
  accessories: Array<InventorySlot | null>;
  equipment: Array<InventorySlot | null>;
  swingPhase: SwingPhase;
  swingTimer: number;
  swingPhaseDuration: number;
  swingQueued: boolean;
  swingHitIds: Set<string>;
  swingSerial: number;
  swingItemId: ItemId | null;
  swingTargetTile?: { tx: number; ty: number } | null;
  dashTimer: number;
  dashCooldown: number;
  dashDuration: number;
  dashDirX: number;
  dashDirY: number;
  activeBuffs: ActiveBuff[];
  hitFlash: number;
  slowTimer: number;
}

export interface WheelbarrowEntity {
  id: string;
  x: number;
  y: number;
  facingAngle: number;
  slots: Array<InventorySlot | null>;
  hitFlash: number;
}

export interface BoatEntity {
  id: string;
  x: number;
  y: number;
  facingAngle: number;
  hitFlash: number;
}

export type NpcRole = 'guide';

export interface NpcHouseBounds {
  minTx: number;
  maxTx: number;
  minTy: number;
  maxTy: number;
  doorTx?: number;
  doorTy?: number;
  centerX: number;
  centerY: number;
}

export interface NpcEntity {
  id: number;
  role: NpcRole;
  name: string;
  petrified: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  facingAngle: number;
  walkDistance: number;
  state: 'petrified' | 'idle' | 'walk';
  stateTimer: number;
  targetX: number;
  targetY: number;
  homeBounds: NpcHouseBounds | null;
  appearanceSeed: number;
  unpetrifyFlash: number;
}

export type TetherTarget =
  | { kind: 'npc'; npcId: number }
  | { kind: 'animal'; animalId: number };

export interface WorldDrop {
  active: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  itemId: ItemId;
  count: number;
  age: number;
  pickupDelay: number;
  bobPhase: number;
}

export interface ClippingsParticle {
  active: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  color: string;
  size: number;
  kind: 'blade' | 'petal' | 'spark' | 'dust' | 'ember';
  grounded: boolean;
}

export interface FloatingCallout {
  active: boolean;
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

export type DayPhaseLabel = 'Amanecer' | 'Día' | 'Atardecer' | 'Noche';

export interface GuideTile {
  tx: number;
  ty: number;
  itemId: ItemId;
  rotation: number;
}

export type InteractTargetKind =
  | 'mine_enter'
  | 'mine_ladder'
  | 'guide_npc'
  | 'fence_gate'
  | 'chest'
  | 'bed'
  | 'station'
  | 'pedestal'
  | 'shrine'
  | 'well'
  | 'windmill'
  | 'wheelbarrow'
  | 'boat'
  | 'signpost'
  | 'chair'
  | 'crop'
  | 'herb'
  | 'beehive'
  | 'campfire_cook'
  | 'tame_animal'
  | 'shear_sheep'
  | 'feed_fox'
  | 'rope_tether'
  | 'drop'
  | 'pet'
  | 'primordial_stone';

export interface InteractTargetPreview {
  kind: InteractTargetKind;
  label: string;
  wx: number;
  wy: number;
  w?: number;
  h?: number;
}

export interface HudSnapshot {
  hp: number;
  maxHp: number;
  mana: number;
  maxMana: number;
  hunger: number;
  maxHunger: number;
  dayNumber: number;
  dayPhaseLabel: DayPhaseLabel;
  weather: WeatherKind;
  biomeLabel: string;
  activeZone: ActiveZone;
  mineFloor: number;
  activeHotbarIndex: number;
  hotbar: Array<InventorySlot | null>;
  backpack: Array<InventorySlot | null>;
  accessories: Array<InventorySlot | null>;
  equipment: Array<InventorySlot | null>;
  selectedItemId: ItemId | null;
  nearWorkbench: boolean;
  nearCampfire: boolean;
  nearFurnace: boolean;
  nearAnvil: boolean;
  nearAlchemyTable: boolean;
  nearLoom: boolean;
  nearArcaneTable: boolean;
  nearWater: boolean;
  nearInteractable: boolean;
  interactTarget: InteractTargetPreview | null;
  openChestKey: string | null;
  openChestSlots: Array<InventorySlot | null> | null;
  openFurnaceKey: string | null;
  openFurnaceState: FurnaceState | null;
  openWorkbenchKey: string | null;
  openStationKind: ModalCraftStationKind | null;
  wheelbarrowSlots: Array<InventorySlot | null> | null;
  hasAttachedWheelbarrow: boolean;
  backpackUnlocked: boolean;
  inventoryOpen: boolean;
  gameOver: boolean;
  monstersDefeated: number;
  itemsCrafted: number;
  treesChopped: number;
  dashCooldownRatio: number;
  dashActive: boolean;
  activeBuffs: ActiveBuff[];
  unlockedRecipeIds: string[];
  recentRecipeUnlock: { recipeId: string; title: string } | null;
  objectives: CampObjective[];
  discoveredItems: ItemId[];
  placedStructureKinds: StructureKind[];
  hasFarmPlot: boolean;
  smartCursor: boolean;
  buildMode: boolean;
  buildEraseMode: boolean;
  placementRotation: number;
  selectedRotatable: boolean;
  nearRotatableStructure: boolean;
  buildGuideCount: number;
  selectedStockCount: number;
  openGuideNpcId: number | null;
  openGuideNpc: { id: number; name: string; role: NpcRole } | null;
  tetherActive: boolean;
  tetherLabel: string | null;
  activeBoss: {
    kind: MonsterKind;
    name: string;
    hp: number;
    maxHp: number;
    phase: 1 | 2;
    attackCue: string | null;
  } | null;
  bossSummonActive: boolean;
  firstBossDefeated: boolean;
  openPetId: string | null;
  pets: HudPetSummary[];
  maxActivePets: number;
  ridingBoat: boolean;
  brokenPrimordialStoneCount: number;
  brokenPrimordialStones: number[];
  readPrimordialStones: number[];
  openPrimordialStoneIndex: number | null;
}

export interface ActionTargetPreview {
  tx: number;
  ty: number;
  w: number;
  h: number;
  valid: boolean;
  inRange: boolean;
  mode:
    | 'place'
    | 'farm'
    | 'pick_structure'
    | 'pick_rock'
    | 'hammer_floor'
    | 'axe_tree'
    | 'shovel_dig';
  smartSnapped: boolean;
  rotation?: number;
}

export interface InputState {
  moveX: number;
  moveY: number;
  actionHeld: boolean;
  actionJustPressed: boolean;
  dashJustPressed?: boolean;
  placeTile?: { tx: number; ty: number } | null;
  touchSmart?: boolean;
  aimAngle?: number;
}

export interface SimulationAudioEvents {
  startedSwing: boolean;
  grassCutCount: number;
  treeHit: boolean;
  treeFelled: boolean;
  stoneHit: boolean;
  stoneMined: boolean;
  placedStructure: boolean;
  ateFood: boolean;
  monsterHit: boolean;
  monsterKilled: boolean;
  playerHurt: boolean;
  itemPicked: boolean;
  stepped: boolean;
  animalHit: boolean;
  animalKilled: boolean;
  sheepSheared: boolean;
  birdStartled: boolean;
  eggLaid: boolean;
  fishCast: boolean;
  fishBite: boolean;
  fishCaught: boolean;
  foxGuided: boolean;
  honeyHarvested: boolean;
  dashed: boolean;
  recipeUnlocked: boolean;
  buffApplied: boolean;
  bowShot?: boolean;
  magicCast?: boolean;
  crateOpened?: boolean;
  unpetrifiedNpc?: boolean;
  tetherChanged?: boolean;
  bossSummonStart?: boolean;
  bossAwakened?: boolean;
  bossFlashTelegraph?: boolean;
  bossSlam?: boolean;
  bossDefeated?: boolean;
  starvePulse?: boolean;
  petTameStep?: boolean;
  petTamed?: boolean;
  petHurt?: boolean;
  hitComboCount: number;
  pickupComboCount: number;
}
