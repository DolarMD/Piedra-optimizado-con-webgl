import type { ItemId, StructureKind } from './types';
import {
  CRAFTING_RECIPES,
  ITEM_DEFINITIONS,
  isBarrelStructureKind,
  isBedStructureKind,
  isStoneRawItemId,
  isWoodChestKind,
  isWoodLogItemId,
  isWorkbenchStructureKind,
} from './items';

export type TechEraId =
  | 'era_1_wood'
  | 'era_2_stone'
  | 'era_3_copper'
  | 'era_4_iron'
  | 'era_5_crystal'
  | 'era_6_future';

export type TechBranchId = 'forja' | 'campo' | 'equipo';

export type TechNodeStatus = 'completed' | 'available' | 'locked' | 'upcoming';

export interface TechEraDefinition {
  id: TechEraId;
  code: string;
  title: string;
  subtitle: string;
  col: number;
  accentHex: string;
}

export interface TechRequirement {
  label: string;
  check: (progress: TechProgressSnapshot) => boolean;
}

export interface TechNodeDefinition {
  id: string;
  eraId: TechEraId;
  branch: TechBranchId;
  col: number;
  row: number;
  title: string;
  summary: string;
  howToUnlock: string;
  iconId: ItemId;
  prereqs: string[];
  featuredItems: ItemId[];
  upcoming?: boolean;
  requirements: TechRequirement[];
}

export interface TechProgressSnapshot {
  discoveredItems: ItemId[];
  placedStructures: StructureKind[];
  unlockedRecipeIds: string[];
  backpackUnlocked: boolean;
  hasFarmPlot: boolean;
  treesChopped: number;
  monstersDefeated: number;
  itemsCrafted: number;
  firstBossDefeated?: boolean;
}

export interface EvaluatedTechRequirement {
  label: string;
  met: boolean;
}

export interface EvaluatedTechNode {
  definition: TechNodeDefinition;
  status: TechNodeStatus;
  prereqsMet: boolean;
  requirements: EvaluatedTechRequirement[];
  discoveredFeaturedCount: number;
}

export const TECH_ERAS: readonly TechEraDefinition[] = [
  {
    id: 'era_1_wood',
    code: 'Era I',
    title: 'Supervivencia',
    subtitle: 'Madera y Campamento',
    col: 0,
    accentHex: '#4f7a32',
  },
  {
    id: 'era_2_stone',
    code: 'Era II',
    title: 'Piedra y Campo',
    subtitle: 'Cantería y Granja',
    col: 1,
    accentHex: '#5b6778',
  },
  {
    id: 'era_3_copper',
    code: 'Era III',
    title: 'Fundición',
    subtitle: 'Carbón y Cobre',
    col: 2,
    accentHex: '#b85c28',
  },
  {
    id: 'era_4_iron',
    code: 'Era IV',
    title: 'Forja Pesada',
    subtitle: 'Hierro y Equipo',
    col: 3,
    accentHex: '#456487',
  },
  {
    id: 'era_5_crystal',
    code: 'Era V',
    title: 'Cristal',
    subtitle: 'Profundidades y Reliquias',
    col: 4,
    accentHex: '#187c94',
  },
  {
    id: 'era_6_future',
    code: 'Era VI',
    title: 'Ingeniería',
    subtitle: 'Próxima expansión',
    col: 5,
    accentHex: '#754f30',
  },
];

export const TECH_BRANCH_LABELS: Record<TechBranchId, string> = {
  forja: 'Minería y Forja',
  campo: 'Granja y Cocina',
  equipo: 'Equipo y Base',
};

const hasItem = (p: TechProgressSnapshot, id: ItemId): boolean => p.discoveredItems.includes(id);
const hasAnyItem = (p: TechProgressSnapshot, ids: ItemId[]): boolean =>
  ids.some((id) => p.discoveredItems.includes(id));
const hasStruct = (p: TechProgressSnapshot, kind: StructureKind): boolean =>
  p.placedStructures.includes(kind);

export const TECH_NODES: readonly TechNodeDefinition[] = [
  // ERA I · SUPERVIVENCIA (col 0)
  {
    id: 'wood_tools',
    eraId: 'era_1_wood',
    branch: 'forja',
    col: 0,
    row: 0,
    title: 'Herramientas de Madera',
    summary: 'Equipo inicial para talar árboles, abrir piedra blanda y defender el claro.',
    howToUnlock: 'Recoge madera al talar árboles alrededor del campamento.',
    iconId: 'wood_axe',
    prereqs: [],
    featuredItems: ['wood', 'wood_axe', 'wood_pick', 'wood_sword', 'wood_hammer'],
    requirements: [
      { label: 'Obtener Madera', check: (p) => p.discoveredItems.some((id) => isWoodLogItemId(id)) },
      { label: 'Talar 2 árboles', check: (p) => p.treesChopped >= 2 },
    ],
  },
  {
    id: 'campfire_basics',
    eraId: 'era_1_wood',
    branch: 'campo',
    col: 0,
    row: 1,
    title: 'Fuego y Alimento',
    summary: 'Hoguera para iluminar la noche, cocinar carne y preparar platos calientes.',
    howToUnlock: 'Usa la Hoguera o fabrica una nueva para cocinar carne o recetas calientes.',
    iconId: 'campfire',
    prereqs: ['wood_tools'],
    featuredItems: ['campfire', 'torch', 'berry', 'cooked_meat'],
    requirements: [
      { label: 'Tener o colocar Hoguera', check: (p) => hasItem(p, 'campfire') || hasStruct(p, 'campfire') },
      {
        label: 'Cocinar un alimento en la Hoguera',
        check: (p) => hasAnyItem(p, ['cooked_meat', 'fried_egg', 'cooked_fish', 'carrot_soup', 'mushroom_stew']),
      },
    ],
  },
  {
    id: 'workbench_craft',
    eraId: 'era_1_wood',
    branch: 'equipo',
    col: 0,
    row: 2,
    title: 'Mesa de Trabajo',
    summary: 'Estación central para construir muros, vallas, muebles y equipo mejorado.',
    howToUnlock: 'Fabrica una Mesa de Trabajo con madera y colócala en tu base.',
    iconId: 'workbench',
    prereqs: ['wood_tools'],
    featuredItems: ['workbench', 'wood_wall', 'wood_floor', 'wood_fence', 'fence_gate'],
    requirements: [
      {
        label: 'Fabricar o colocar Mesa de Trabajo',
        check: (p) =>
          p.discoveredItems.some((id) => isWorkbenchStructureKind(id as StructureKind)) ||
          p.placedStructures.some((k) => isWorkbenchStructureKind(k)),
      },
    ],
  },

  // ERA II · PIEDRA Y CAMPO (col 1)
  {
    id: 'stone_tools',
    eraId: 'era_2_stone',
    branch: 'forja',
    col: 1,
    row: 0,
    title: 'Cantería de Piedra',
    summary: 'Herramientas de nivel 2 para picar vetas de cobre y muros de piedra sólida.',
    howToUnlock: 'Pica piedra en la superficie o mina y forja un Pico o Espada de Piedra.',
    iconId: 'stone_pick',
    prereqs: ['wood_tools', 'workbench_craft'],
    featuredItems: ['stone', 'stone_pick', 'stone_axe', 'stone_sword', 'stone_hammer', 'stone_wall', 'stone_floor'],
    requirements: [
      { label: 'Obtener Piedra', check: (p) => p.discoveredItems.some((id) => isStoneRawItemId(id)) },
      { label: 'Fabricar herramienta o arma de Piedra', check: (p) => hasAnyItem(p, ['stone_pick', 'stone_axe', 'stone_sword', 'stone_hammer']) },
    ],
  },
  {
    id: 'farming_basics',
    eraId: 'era_2_stone',
    branch: 'campo',
    col: 1,
    row: 1,
    title: 'Cultivo y Cosecha',
    summary: 'Azada de granja y siembra de trigo, zanahoria y calabaza para comida sostenible.',
    howToUnlock: 'Prepara tierra con la azada y siembra tus primeras semillas.',
    iconId: 'hoe',
    prereqs: ['campfire_basics', 'workbench_craft'],
    featuredItems: [
      'hoe',
      'wheat_seeds',
      'carrot_seeds',
      'pumpkin_seeds',
      'corn_seeds',
      'tomato_seeds',
      'potato_seeds',
      'strawberry_seeds',
      'sugarcane_seeds',
      'bread',
      'carrot_soup',
    ],
    requirements: [
      { label: 'Tener Azada de Granja', check: (p) => hasItem(p, 'hoe') },
      {
        label: 'Sembrar al menos 1 cultivo',
        check: (p) =>
          p.hasFarmPlot ||
          hasAnyItem(p, ['wheat', 'carrot', 'pumpkin', 'corn', 'tomato', 'potato', 'strawberry', 'sugarcane']),
      },
    ],
  },
  {
    id: 'storage_cart',
    eraId: 'era_2_stone',
    branch: 'equipo',
    col: 1,
    row: 2,
    title: 'Almacén y Carretilla',
    summary: 'Cofres de madera, cama para descansar y carretilla móvil que entra contigo a la mina.',
    howToUnlock: 'Construye un Cofre, Cama o Carretilla desde la Mesa de Trabajo.',
    iconId: 'wheelbarrow',
    prereqs: ['workbench_craft'],
    featuredItems: ['chest', 'wheelbarrow', 'wood_boat', 'cozy_bed', 'signpost', 'wood_table'],
    requirements: [
      {
        label: 'Construir Cofre, Cama o Carretilla',
        check: (p) =>
          hasItem(p, 'wheelbarrow') ||
          p.discoveredItems.some((id) => {
            const k = id as StructureKind;
            return isWoodChestKind(k) || isBarrelStructureKind(k) || isBedStructureKind(k);
          }) ||
          p.placedStructures.some(
            (k) => isWoodChestKind(k) || isBarrelStructureKind(k) || isBedStructureKind(k),
          ),
      },
    ],
  },
  {
    id: 'tailoring_cloth',
    eraId: 'era_2_stone',
    branch: 'equipo',
    col: 1,
    row: 3,
    title: 'Telar y Vestimenta',
    summary: 'Construye un Telar para tejer tela con fibra o lana y confeccionar ropa, estandartes y capas.',
    howToUnlock: 'Fabrica un Telar en la Mesa de Trabajo y teje Tela o una prenda básica.',
    iconId: 'loom',
    prereqs: ['workbench_craft'],
    featuredItems: ['loom', 'fiber', 'wool', 'cloth', 'straw_hat', 'traveler_tunic', 'cloth_pants', 'camp_banner', 'explorer_cape'],
    requirements: [
      { label: 'Fabricar Tela', check: (p) => hasItem(p, 'cloth') },
      { label: 'Confeccionar una prenda', check: (p) => hasAnyItem(p, ['straw_hat', 'beret', 'traveler_tunic', 'wool_sweater', 'cloth_pants', 'field_boots', 'explorer_cape']) },
    ],
  },

  // ERA III · FUNDICIÓN TEMPRANA (col 2)
  {
    id: 'coal_furnace',
    eraId: 'era_3_copper',
    branch: 'forja',
    col: 2,
    row: 0,
    title: 'Carbón y Horno',
    summary: 'Combustible mineral y Horno de Fundición para refinar menas en lingotes.',
    howToUnlock: 'Pica vetas de carbón y coloca un Horno de Fundición.',
    iconId: 'furnace',
    prereqs: ['stone_tools'],
    featuredItems: ['coal', 'furnace', 'lantern'],
    requirements: [
      { label: 'Obtener Carbón', check: (p) => hasItem(p, 'coal') },
      { label: 'Construir Horno de Fundición', check: (p) => hasItem(p, 'furnace') || hasStruct(p, 'furnace') },
    ],
  },
  {
    id: 'copper_smelting',
    eraId: 'era_3_copper',
    branch: 'forja',
    col: 2,
    row: 1,
    title: 'Metalurgia de Cobre',
    summary: 'Lingotes de cobre para forjar herramientas de nivel 3 capaces de picar hierro.',
    howToUnlock: 'Extrae mena de cobre y fúndela con carbón en el Horno.',
    iconId: 'copper_ingot',
    prereqs: ['coal_furnace'],
    featuredItems: ['anvil', 'copper_ore', 'copper_ingot', 'copper_pick', 'copper_axe', 'copper_helm', 'copper_plate', 'copper_greaves'],
    requirements: [
      { label: 'Obtener Mena de Cobre', check: (p) => hasItem(p, 'copper_ore') },
      { label: 'Fundir Lingote de Cobre', check: (p) => hasItem(p, 'copper_ingot') },
      { label: 'Forjar Pico o Hacha de Cobre', check: (p) => hasAnyItem(p, ['copper_pick', 'copper_axe']) },
    ],
  },
  {
    id: 'fishing_apiary',
    eraId: 'era_3_copper',
    branch: 'campo',
    col: 2,
    row: 2,
    title: 'Pesca y Colmenas',
    summary: 'Caña de pescar en ríos, miel de colmenas y huevos para recetas con bonos.',
    howToUnlock: 'Consigue miel, huevo o pesca un pez con la Caña de Pescar.',
    iconId: 'fishing_rod',
    prereqs: ['farming_basics'],
    featuredItems: [
      'fishing_rod',
      'raw_fish',
      'river_trout',
      'golden_carp',
      'abyssal_mine_fish',
      'rain_lightning_fish',
      'treasure_crate',
      'cooked_fish',
      'honey',
      'honey_bread',
      'egg',
      'fried_egg',
    ],
    requirements: [
      {
        label: 'Descubrir Miel, Huevo o Caña',
        check: (p) =>
          hasAnyItem(p, ['honey', 'egg', 'fishing_rod', 'raw_fish', 'river_trout', 'golden_carp', 'abyssal_mine_fish', 'rain_lightning_fish']),
      },
      {
        label: 'Preparar Pan con Miel, Pescado o Huevo',
        check: (p) => hasAnyItem(p, ['cooked_fish', 'honey_bread', 'fried_egg', 'tomato_risotto', 'fish_tacos']),
      },
    ],
  },
  {
    id: 'traveler_pack',
    eraId: 'era_3_copper',
    branch: 'equipo',
    col: 2,
    row: 3,
    title: 'Mochila y Cuero',
    summary: 'Mochila de Viajero (+15 ranuras), casco minero y accesorios iniciales de cobre.',
    howToUnlock: 'Reúne cuero y fibra para coser tu Mochila de Viajero.',
    iconId: 'traveler_backpack',
    prereqs: ['storage_cart', 'tailoring_cloth'],
    featuredItems: ['leather', 'traveler_backpack', 'leather_vest', 'leather_boots', 'miner_helmet', 'copper_bracer', 'wind_anklet'],
    requirements: [
      { label: 'Obtener Cuero', check: (p) => hasItem(p, 'leather') },
      { label: 'Desbloquear Mochila de Viajero', check: (p) => p.backpackUnlocked || hasItem(p, 'traveler_backpack') },
    ],
  },

  // ERA IV · FORJA PESADA (col 3)
  {
    id: 'iron_smelting',
    eraId: 'era_4_iron',
    branch: 'forja',
    col: 3,
    row: 0,
    title: 'Forja de Hierro',
    summary: 'Mina vetas de hierro (Pico de Cobre+) y fúndelas para desbloquear plata y amatista.',
    howToUnlock: 'Excava en la mina infinita para hallar hierro y refínalo en el Horno.',
    iconId: 'iron_ingot',
    prereqs: ['copper_smelting'],
    featuredItems: ['iron_ore', 'iron_ingot', 'iron_pick', 'iron_axe'],
    requirements: [
      { label: 'Obtener Mena de Hierro', check: (p) => hasItem(p, 'iron_ore') },
      { label: 'Fundir Lingote de Hierro', check: (p) => hasItem(p, 'iron_ingot') },
    ],
  },
  {
    id: 'heavy_combat',
    eraId: 'era_4_iron',
    branch: 'forja',
    col: 3,
    row: 1,
    title: 'Armamento Pesado',
    summary: 'Espada de hierro, escudo y armadura completa para enfrentar gólems y bestias.',
    howToUnlock: 'Forja equipo de hierro y vence criaturas en biomas exteriores.',
    iconId: 'iron_sword',
    prereqs: ['iron_smelting'],
    featuredItems: [
      'iron_sword',
      'iron_spear',
      'iron_dagger',
      'iron_warhammer',
      'hunter_bow',
      'iron_arrow',
      'iron_helm',
      'iron_plate',
      'iron_greaves',
      'iron_buckler',
    ],
    requirements: [
      {
        label: 'Forjar arma o armadura de Hierro',
        check: (p) =>
          hasAnyItem(p, [
            'iron_sword',
            'iron_spear',
            'iron_dagger',
            'iron_warhammer',
            'iron_helm',
            'iron_plate',
            'iron_greaves',
            'iron_buckler',
          ]),
      },
      { label: 'Derrotar 5 enemigos', check: (p) => p.monstersDefeated >= 5 },
    ],
  },
  {
    id: 'cave_cuisine',
    eraId: 'era_4_iron',
    branch: 'campo',
    col: 3,
    row: 2,
    title: 'Hongos y Banquetes',
    summary: 'Estofados de hongos de cueva y platillos combinados de granja y pesca con dobles mejoras.',
    howToUnlock: 'Recoge hongos luminosos en cuevas y cocina un estofado o banquete.',
    iconId: 'glow_mushroom',
    prereqs: ['fishing_apiary'],
    featuredItems: [
      'mushroom',
      'glow_mushroom',
      'mushroom_stew',
      'baked_pumpkin',
      'corn_chowder',
      'tomato_risotto',
      'fish_tacos',
      'stuffed_potato',
      'strawberry_tart',
      'glazed_golden_carp',
      'abyssal_storm_feast',
    ],
    requirements: [
      { label: 'Encontrar Hongo Luminoso', check: (p) => hasItem(p, 'glow_mushroom') },
      {
        label: 'Cocinar Estofado o Platillo Combinado',
        check: (p) =>
          hasAnyItem(p, [
            'mushroom_stew',
            'baked_pumpkin',
            'corn_chowder',
            'tomato_risotto',
            'fish_tacos',
            'stuffed_potato',
            'strawberry_tart',
            'glazed_golden_carp',
            'abyssal_storm_feast',
          ]),
      },
    ],
  },
  {
    id: 'deep_gear',
    eraId: 'era_4_iron',
    branch: 'equipo',
    col: 3,
    row: 3,
    title: 'Equipo de Expedición',
    summary: 'Gafas de aventurero, cinturón utilitario, guantes veloces e imán de botín.',
    howToUnlock: 'Combina lingotes, cuero y gemas para accesorios de expedición.',
    iconId: 'adventurer_goggles',
    prereqs: ['traveler_pack', 'copper_smelting'],
    featuredItems: ['adventurer_goggles', 'utility_belt', 'swift_gloves', 'magnet_stone', 'glow_charm'],
    requirements: [
      { label: 'Equipar o fabricar accesorio avanzado', check: (p) => hasAnyItem(p, ['adventurer_goggles', 'utility_belt', 'swift_gloves', 'magnet_stone', 'glow_charm']) },
    ],
  },
  {
    id: 'sentinel_awakening',
    eraId: 'era_4_iron',
    branch: 'forja',
    col: 3,
    row: 4,
    title: 'El Primer Destello',
    summary: 'Forja el Monolito del Destello e insértalo en el Círculo del Destello para despertar al Primer Jefe.',
    howToUnlock: 'Crea un Monolito del Destello en la Mesa de Trabajo, invoca al Centinela del Destello en el altar circular y derrótalo.',
    iconId: 'flash_core',
    prereqs: ['iron_smelting'],
    featuredItems: ['flash_monolith', 'flash_core', 'awakening_charm', 'sentinel_trophy'],
    requirements: [
      { label: 'Forjar Monolito del Destello', check: (p) => hasItem(p, 'flash_monolith') || Boolean(p.firstBossDefeated) },
      { label: 'Derrotar al Centinela del Destello', check: (p) => Boolean(p.firstBossDefeated) || hasItem(p, 'flash_core') },
    ],
  },

  // ERA V · CRISTAL Y BIOMAS (col 4)
  {
    id: 'crystal_mining',
    eraId: 'era_5_crystal',
    branch: 'forja',
    col: 4,
    row: 0,
    title: 'Cristal Subterráneo',
    summary: 'Pica vetas brillantes en cavernas profundas con Pico de Oro o Acero.',
    howToUnlock: 'Avanza por plata y oro en la mina profunda hasta extraer cristal y rubí.',
    iconId: 'crystal',
    prereqs: ['iron_smelting'],
    featuredItems: ['crystal', 'monolith', 'ancient_altar'],
    requirements: [
      { label: 'Extraer Cristal', check: (p) => hasItem(p, 'crystal') },
    ],
  },
  {
    id: 'arcane_relics',
    eraId: 'era_5_crystal',
    branch: 'equipo',
    col: 4,
    row: 1,
    title: 'Reliquias de Cristal',
    summary: 'Mesa Arcana para forjar anillos de gemas, báculos, corazón de cristal y atuendos arcanos.',
    howToUnlock: 'Construye una Mesa Arcana y fabrica una reliquia o atuendo con cristal.',
    iconId: 'arcane_table',
    prereqs: ['crystal_mining', 'heavy_combat'],
    featuredItems: [
      'arcane_table',
      'crystal_heart',
      'amethyst_staff',
      'ruby_staff',
      'sapphire_staff',
      'emerald_staff',
      'crystal_bow',
      'crystal_spear',
      'crystal_dagger',
      'crystal_arrow',
      'wizard_hat',
      'mage_robe',
      'royal_cape',
      'vitality_pendant',
    ],
    requirements: [
      {
        label: 'Fabricar reliquia, báculo o atuendo arcano',
        check: (p) =>
          hasAnyItem(p, [
            'crystal_heart',
            'amethyst_staff',
            'ruby_staff',
            'sapphire_staff',
            'emerald_staff',
            'wizard_hat',
            'mage_robe',
            'royal_cape',
            'vitality_pendant',
          ]),
      },
    ],
  },
  {
    id: 'future_alchemy',
    eraId: 'era_5_crystal',
    branch: 'campo',
    col: 4,
    row: 2,
    title: 'Alquimia y Elixires',
    summary: 'Mesa de Alquimia para llenar frascos con agua y destilar pociones con hierbas de bioma.',
    howToUnlock: 'Llena un Frasco con Agua cerca del agua, construye el Alambique y destila una poción.',
    iconId: 'healing_potion',
    prereqs: ['cave_cuisine', 'crystal_mining'],
    featuredItems: [
      'alchemy_table',
      'glass_vial',
      'water_flask',
      'sun_flower',
      'moon_moss',
      'fire_leaf',
      'blue_mushroom',
      'healing_potion',
      'medium_healing_potion',
      'greater_healing_potion',
      'mining_potion',
      'magnet_potion',
      'venom_potion',
      'mana_potion',
      'vitality_elixir',
      'royal_elixir',
    ],
    requirements: [
      { label: 'Construir o colocar Mesa de Alquimia', check: (p) => hasItem(p, 'alchemy_table') || hasStruct(p, 'alchemy_table') },
      {
        label: 'Preparar una poción o elixir',
        check: (p) =>
          hasAnyItem(p, [
            'healing_potion',
            'medium_healing_potion',
            'greater_healing_potion',
            'mining_potion',
            'magnet_potion',
            'venom_potion',
            'mana_potion',
            'vitality_elixir',
            'swiftness_potion',
            'berserk_potion',
            'ironskin_potion',
            'night_owl_potion',
            'royal_elixir',
          ]),
      },
    ],
  },

  // ERA VI · INGENIERÍA FUTURA (col 5)
  {
    id: 'future_engineering',
    eraId: 'era_6_future',
    branch: 'forja',
    col: 5,
    row: 0,
    title: 'Circuitos y Mecanismos',
    summary: 'Próxima expansión: cableado de señal, placas de presión, puertas automáticas y molinos.',
    howToUnlock: 'Rama reservada para el futuro sistema de mecanismos e ingeniería.',
    iconId: 'windmill',
    prereqs: ['iron_smelting', 'crystal_mining'],
    featuredItems: ['windmill', 'fence_gate', 'lantern'],
    upcoming: true,
    requirements: [],
  },
];

export function evaluateTechTree(progress: TechProgressSnapshot): EvaluatedTechNode[] {
  const rawResults = new Map<string, EvaluatedTechNode>();

  // Evaluate in order of columns (all prereqs always live in same or earlier columns)
  for (const node of TECH_NODES) {
    const reqResults = node.requirements.map((req) => ({
      label: req.label,
      met: req.check(progress),
    }));
    const discoveredFeaturedCount = node.featuredItems.filter((id) =>
      progress.discoveredItems.includes(id),
    ).length;

    const prereqsMet = node.prereqs.every((pid) => {
      const parent = rawResults.get(pid);
      return parent?.status === 'completed';
    });

    let status: TechNodeStatus;
    if (node.upcoming) {
      status = 'upcoming';
    } else if (reqResults.length > 0 && reqResults.every((r) => r.met)) {
      status = 'completed';
    } else if (prereqsMet) {
      status = 'available';
    } else {
      status = 'locked';
    }

    rawResults.set(node.id, {
      definition: node,
      status,
      prereqsMet,
      requirements: reqResults,
      discoveredFeaturedCount,
    });
  }

  return TECH_NODES.map((n) => rawResults.get(n.id)!);
}

export function getTechTreeSummary(evaluated: readonly EvaluatedTechNode[]): {
  completed: number;
  totalActive: number;
  available: number;
} {
  let completed = 0;
  let totalActive = 0;
  let available = 0;
  for (const node of evaluated) {
    if (node.status === 'upcoming') continue;
    totalActive++;
    if (node.status === 'completed') completed++;
    else if (node.status === 'available') available++;
  }
  return { completed, totalActive, available };
}

export function getRecipeInfoForItem(itemId: ItemId): {
  stationLabel: string;
  recipeUnlocked: boolean;
  ingredientsSummary: string;
} | null {
  const recipe = CRAFTING_RECIPES.find((r) => r.outputId === itemId);
  if (!recipe) return null;
  const stationLabel =
    recipe.station === 'furnace'
      ? 'Horno'
      : recipe.station === 'workbench'
        ? 'Mesa de Trabajo'
        : recipe.station === 'campfire'
          ? 'Fogata'
          : recipe.station === 'anvil'
            ? 'Yunque'
            : recipe.station === 'alchemy_table'
              ? 'Mesa de Alquimia'
              : recipe.station === 'loom'
                ? 'Telar'
                : recipe.station === 'arcane_table'
                  ? 'Mesa Arcana'
                  : 'A mano';
  const ingredientsSummary = recipe.ingredients
    .map((ing) => `${ITEM_DEFINITIONS[ing.itemId]?.shortName ?? ing.itemId} x${ing.count}`)
    .join(' + ');
  return {
    stationLabel,
    recipeUnlocked: true,
    ingredientsSummary,
  };
}
