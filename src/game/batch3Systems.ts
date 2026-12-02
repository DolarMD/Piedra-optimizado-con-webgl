import { ITEM_DEFINITIONS, STONE_ARROW_ITEM_IDS, WOOD_ARROW_ITEM_IDS } from './items';
import type {
  ActiveZone,
  BiomeId,
  CropKind,
  DayPhaseLabel,
  FoodBuffSpec,
  InventorySlot,
  ItemDefinition,
  ItemId,
  PlayerState,
  WeatherKind,
} from './types';

export const ARROW_ITEM_IDS: readonly ItemId[] = [
  'crystal_arrow',
  'fire_arrow',
  'iron_arrow',
  'stone_arrow',
  'wood_arrow',
  ...WOOD_ARROW_ITEM_IDS,
  ...STONE_ARROW_ITEM_IDS,
];

export const ALL_CROP_KINDS: readonly CropKind[] = [
  'wheat',
  'carrot',
  'pumpkin',
  'corn',
  'tomato',
  'potato',
  'strawberry',
  'sugarcane',
];

export const ALL_FOOD_BUFF_KINDS = [
  'speed',
  'regen',
  'might',
  'defense',
  'light',
  'mining',
  'magnet',
  'venom',
  'fury',
] as const;

export interface CropHarvestSpec {
  produceId: ItemId;
  produceCount: number;
  seedId: ItemId;
  seedCount: number;
  label: string;
  color: string;
}

export const CROP_HARVEST_SPECS: Record<CropKind, CropHarvestSpec> = {
  wheat: {
    produceId: 'wheat',
    produceCount: 2,
    seedId: 'wheat_seeds',
    seedCount: 2,
    label: 'Trigo',
    color: '#ffe885',
  },
  carrot: {
    produceId: 'carrot',
    produceCount: 2,
    seedId: 'carrot_seeds',
    seedCount: 2,
    label: 'Zanah.',
    color: '#ffb870',
  },
  pumpkin: {
    produceId: 'pumpkin',
    produceCount: 1,
    seedId: 'pumpkin_seeds',
    seedCount: 2,
    label: 'Calab.',
    color: '#ff9d4d',
  },
  corn: {
    produceId: 'corn',
    produceCount: 2,
    seedId: 'corn_seeds',
    seedCount: 2,
    label: 'Maíz',
    color: '#ffe45c',
  },
  tomato: {
    produceId: 'tomato',
    produceCount: 2,
    seedId: 'tomato_seeds',
    seedCount: 2,
    label: 'Tomate',
    color: '#ff6954',
  },
  potato: {
    produceId: 'potato',
    produceCount: 3,
    seedId: 'potato_seeds',
    seedCount: 2,
    label: 'Papa',
    color: '#e0b878',
  },
  strawberry: {
    produceId: 'strawberry',
    produceCount: 3,
    seedId: 'strawberry_seeds',
    seedCount: 2,
    label: 'Fresa',
    color: '#ff7896',
  },
  sugarcane: {
    produceId: 'sugarcane',
    produceCount: 2,
    seedId: 'sugarcane_seeds',
    seedCount: 2,
    label: 'Caña',
    color: '#b8f282',
  },
};

export interface FishingRollContext {
  zone: ActiveZone;
  biome: BiomeId;
  dayPhase: DayPhaseLabel;
  weather: WeatherKind;
  rand?: () => number;
}

export interface FishingCatchResult {
  itemId: ItemId;
  label: string;
  color: string;
  isLoot: boolean;
}

export function rollFishingCatch(ctx: FishingRollContext): FishingCatchResult {
  const rand = ctx.rand ?? Math.random;
  const r = rand();

  if (ctx.zone === 'mine') {
    if (r < 0.44) {
      return { itemId: 'abyssal_mine_fish', label: '+1 Pez Abisal', color: '#8ca8ff', isLoot: false };
    }
    if (r < 0.72) {
      return { itemId: 'raw_fish', label: '+1 Pez', color: '#9ef0ff', isLoot: false };
    }
    if (r < 0.84) {
      return { itemId: 'treasure_crate', label: '+1 Caja Tesoro', color: '#ffd866', isLoot: true };
    }
    if (r < 0.93) {
      return { itemId: 'old_boot', label: '+1 Bota Vieja', color: '#c4a682', isLoot: true };
    }
    return { itemId: 'ancient_relic', label: '+1 Reliquia', color: '#e0b8ff', isLoot: true };
  }

  // Surface fishing: ~22% fished loot, ~78% fish dependent on biome/time/weather
  if (r < 0.11) {
    return { itemId: 'treasure_crate', label: '+1 Caja Tesoro', color: '#ffd866', isLoot: true };
  }
  if (r < 0.19) {
    return { itemId: 'old_boot', label: '+1 Bota Vieja', color: '#c4a682', isLoot: true };
  }
  if (r < 0.22) {
    return { itemId: 'ancient_relic', label: '+1 Reliquia', color: '#e0b8ff', isLoot: true };
  }

  const fishRoll = (r - 0.22) / 0.78;
  if ((ctx.weather === 'rain' || (ctx.biome === 'misty_fen' && ctx.weather === 'mist')) && fishRoll < 0.42) {
    return { itemId: 'rain_lightning_fish', label: '+1 Pez Relámpago', color: '#a3e8ff', isLoot: false };
  }
  if (ctx.biome === 'frost_pine' && fishRoll < 0.16) {
    return { itemId: 'abyssal_mine_fish', label: '+1 Pez Glacial', color: '#8cc8ff', isLoot: false };
  }
  if (
    (ctx.biome === 'golden_terrace' ||
      ctx.biome === 'red_canyon' ||
      (ctx.biome === 'autumn_maple' && fishRoll < 0.25) ||
      ctx.dayPhase === 'Amanecer' ||
      ctx.dayPhase === 'Atardecer') &&
    fishRoll < 0.36
  ) {
    return { itemId: 'golden_carp', label: '+1 Carpa Dorada', color: '#ffe169', isLoot: false };
  }
  if (fishRoll < 0.74) {
    return { itemId: 'river_trout', label: '+1 Trucha de Río', color: '#9ef0ff', isLoot: false };
  }
  return { itemId: 'raw_fish', label: '+1 Pez', color: '#9ef0ff', isLoot: false };
}

export function rollTreasureCrateLoot(
  rand: () => number = Math.random,
): Array<{ itemId: ItemId; count: number }> {
  const metalRoll = rand();
  const metalPool: Array<{ itemId: ItemId; count: number }> = [
    { itemId: 'copper_ingot', count: 3 },
    { itemId: 'iron_ingot', count: 2 },
    { itemId: 'silver_ingot', count: 2 },
    { itemId: 'gold_ingot', count: 2 },
  ];
  const gemRoll = rand();
  const gemPool: ItemId[] = ['ruby', 'sapphire', 'emerald', 'amethyst', 'crystal'];
  const bonusRoll = rand();
  const bonusPool: Array<{ itemId: ItemId; count: number }> = [
    { itemId: 'fire_arrow', count: 6 },
    { itemId: 'iron_arrow', count: 8 },
    { itemId: 'medium_healing_potion', count: 1 },
    { itemId: 'mana_potion', count: 1 },
    { itemId: 'ancient_relic', count: 1 },
  ];

  const rewards: Array<{ itemId: ItemId; count: number }> = [
    metalPool[Math.min(metalPool.length - 1, Math.floor(metalRoll * metalPool.length))],
    {
      itemId: gemPool[Math.min(gemPool.length - 1, Math.floor(gemRoll * gemPool.length))],
      count: 1,
    },
  ];
  if (bonusRoll < 0.85) {
    rewards.push(
      bonusPool[Math.min(bonusPool.length - 1, Math.floor(rand() * bonusPool.length))],
    );
  }
  return rewards;
}

export function rollGeodeLoot(
  rand: () => number = Math.random,
): Array<{ itemId: ItemId; count: number }> {
  const gemRoll = rand();
  const gemId: ItemId =
    gemRoll < 0.30
      ? 'amethyst'
      : gemRoll < 0.56
        ? 'emerald'
        : gemRoll < 0.78
          ? 'sapphire'
          : gemRoll < 0.92
            ? 'crystal'
            : 'ruby';
  const rockPool: ItemId[] = ['marble', 'jadeite', 'granite', 'slate', 'basalt', 'obsidian'];
  const rockId = rockPool[Math.min(rockPool.length - 1, Math.floor(rand() * rockPool.length))];
  const rewards: Array<{ itemId: ItemId; count: number }> = [
    { itemId: gemId, count: rand() < 0.25 ? 2 : 1 },
    { itemId: rockId, count: 2 },
  ];
  if (rand() < 0.45) {
    rewards.push({ itemId: rand() < 0.5 ? 'amber_chunk' : 'fossil_shard', count: 1 });
  }
  return rewards;
}

export function rollMineCuriosityLoot(
  kind: 'mine_urn' | 'miner_crate',
  rand: () => number = Math.random,
): Array<{ itemId: ItemId; count: number }> {
  if (kind === 'mine_urn') {
    const primaryPool: Array<{ itemId: ItemId; count: number }> = [
      { itemId: 'clay_lump', count: 3 },
      { itemId: 'fossil_shard', count: 2 },
      { itemId: 'amber_chunk', count: 2 },
      { itemId: 'geode', count: 1 },
      { itemId: 'cave_root', count: 2 },
    ];
    const extraPool: Array<{ itemId: ItemId; count: number }> = [
      { itemId: 'ceramic_brick', count: 2 },
      { itemId: 'healing_potion', count: 1 },
      { itemId: 'torch', count: 3 },
      { itemId: 'amber_torch', count: 2 },
    ];
    return [
      primaryPool[Math.min(primaryPool.length - 1, Math.floor(rand() * primaryPool.length))],
      extraPool[Math.min(extraPool.length - 1, Math.floor(rand() * extraPool.length))],
    ];
  }
  const cratePool: Array<{ itemId: ItemId; count: number }> = [
    { itemId: 'torch', count: 4 },
    { itemId: 'rope', count: 2 },
    { itemId: 'geode', count: 1 },
    { itemId: 'amber_chunk', count: 2 },
    { itemId: 'clay_lump', count: 3 },
  ];
  const supplyPool: Array<{ itemId: ItemId; count: number }> = [
    { itemId: 'bread', count: 2 },
    { itemId: 'healing_potion', count: 1 },
    { itemId: 'pet_treat', count: 1 },
    { itemId: 'cave_root', count: 2 },
    { itemId: 'mining_potion', count: 1 },
  ];
  return [
    cratePool[Math.min(cratePool.length - 1, Math.floor(rand() * cratePool.length))],
    supplyPool[Math.min(supplyPool.length - 1, Math.floor(rand() * supplyPool.length))],
  ];
}

export function rollGrassSeedDrop(
  biome: BiomeId,
  rand: () => number = Math.random,
): ItemId | null {
  const r = rand();
  if (r >= 0.34) return null;
  const pick = r / 0.34;
  if (biome === 'golden_terrace') {
    if (pick < 0.22) return 'corn_seeds';
    if (pick < 0.42) return 'tomato_seeds';
    if (pick < 0.56) return 'wheat_seeds';
    if (pick < 0.70) return 'sugarcane_seeds';
    if (pick < 0.82) return 'strawberry_seeds';
    if (pick < 0.92) return 'pumpkin_seeds';
    return 'carrot_seeds';
  }
  if (biome === 'mossy_ruins') {
    if (pick < 0.24) return 'potato_seeds';
    if (pick < 0.44) return 'sugarcane_seeds';
    if (pick < 0.62) return 'strawberry_seeds';
    if (pick < 0.78) return 'carrot_seeds';
    if (pick < 0.90) return 'tomato_seeds';
    return 'wheat_seeds';
  }
  if (biome === 'autumn_maple') {
    if (pick < 0.30) return 'pumpkin_seeds';
    if (pick < 0.52) return 'carrot_seeds';
    if (pick < 0.70) return 'wheat_seeds';
    if (pick < 0.86) return 'strawberry_seeds';
    return 'corn_seeds';
  }
  if (biome === 'frost_pine') {
    if (pick < 0.34) return 'potato_seeds';
    if (pick < 0.58) return 'carrot_seeds';
    if (pick < 0.80) return 'wheat_seeds';
    return 'strawberry_seeds';
  }
  if (biome === 'misty_fen') {
    if (pick < 0.34) return 'sugarcane_seeds';
    if (pick < 0.56) return 'corn_seeds';
    if (pick < 0.76) return 'potato_seeds';
    if (pick < 0.90) return 'strawberry_seeds';
    return 'tomato_seeds';
  }
  if (biome === 'red_canyon') {
    if (pick < 0.30) return 'corn_seeds';
    if (pick < 0.56) return 'tomato_seeds';
    if (pick < 0.78) return 'sugarcane_seeds';
    if (pick < 0.92) return 'pumpkin_seeds';
    return 'wheat_seeds';
  }
  if (pick < 0.22) return 'wheat_seeds';
  if (pick < 0.36) return 'carrot_seeds';
  if (pick < 0.48) return 'pumpkin_seeds';
  if (pick < 0.60) return 'corn_seeds';
  if (pick < 0.72) return 'tomato_seeds';
  if (pick < 0.84) return 'potato_seeds';
  if (pick < 0.93) return 'strawberry_seeds';
  return 'sugarcane_seeds';
}

export function isArrowItemId(itemId: ItemId | null | undefined): boolean {
  if (!itemId) return false;
  return ARROW_ITEM_IDS.includes(itemId);
}

export function findArrowSlot(
  hotbar: Array<InventorySlot | null>,
  backpack: Array<InventorySlot | null>,
  wheelbarrowSlots: Array<InventorySlot | null> = [],
): { container: Array<InventorySlot | null>; index: number; itemId: ItemId } | null {
  const lists = [hotbar, backpack, wheelbarrowSlots];
  for (const list of lists) {
    for (let i = 0; i < list.length; i++) {
      const slot = list[i];
      if (slot && slot.count > 0 && isArrowItemId(slot.itemId)) {
        return { container: list, index: i, itemId: slot.itemId };
      }
    }
  }
  return null;
}

export function countTotalArrows(
  hotbar: Array<InventorySlot | null>,
  backpack: Array<InventorySlot | null>,
  wheelbarrowSlots: Array<InventorySlot | null> = [],
): number {
  let total = 0;
  for (const list of [hotbar, backpack, wheelbarrowSlots]) {
    for (const slot of list) {
      if (slot && isArrowItemId(slot.itemId)) {
        total += slot.count;
      }
    }
  }
  return total;
}

export function consumeOneAvailableArrow(
  hotbar: Array<InventorySlot | null>,
  backpack: Array<InventorySlot | null>,
  wheelbarrowSlots: Array<InventorySlot | null> = [],
): ItemId | null {
  const found = findArrowSlot(hotbar, backpack, wheelbarrowSlots);
  if (!found) return null;
  const slot = found.container[found.index];
  if (!slot) return null;
  slot.count -= 1;
  if (slot.count <= 0) {
    found.container[found.index] = null;
  }
  return found.itemId;
}

export function getWeaponSwingDuration(
  baseSwingSec: number,
  gearSwingSpeedMult: number,
  weaponDef: ItemDefinition | null | undefined,
  hasFuryBuff: boolean,
): number {
  const weaponMult = weaponDef?.swingSpeedMult ?? 1;
  const furyMult = hasFuryBuff ? 1.22 : 1;
  const totalMult = Math.max(0.45, gearSwingSpeedMult * weaponMult * furyMult);
  return baseSwingSec / totalMult;
}

export function getConsumableBuffs(def: ItemDefinition): FoodBuffSpec[] {
  const list: FoodBuffSpec[] = [];
  if (def.foodBuff) list.push(def.foodBuff);
  if (def.foodBuffs) {
    for (const b of def.foodBuffs) {
      if (!list.some((existing) => existing.kind === b.kind)) {
        list.push(b);
      }
    }
  }
  return list;
}

export function isConsumableUsableOrNeeded(
  player: Pick<PlayerState, 'hp' | 'maxHp' | 'hunger' | 'maxHunger' | 'mana' | 'maxMana' | 'activeBuffs'>,
  def: ItemDefinition,
): boolean {
  const buffs = getConsumableBuffs(def);
  const needsBuff = buffs.some(
    (buffSpec) =>
      !player.activeBuffs.some(
        (active) => active.kind === buffSpec.kind && active.remaining > buffSpec.duration * 0.65,
      ),
  );
  const needsHunger = (def.foodHunger ?? 0) > 0 && player.hunger < player.maxHunger;
  const needsHp = (def.foodHeal ?? 0) > 0 && player.hp < player.maxHp;
  const needsMana = (def.foodMana ?? 0) > 0 && player.mana < player.maxMana;
  return needsHunger || needsHp || needsMana || needsBuff;
}

export function getHerbItemForTuftKind(kind: string): ItemId | null {
  switch (kind) {
    case 'sun_flower':
      return 'sun_flower';
    case 'moon_moss':
      return 'moon_moss';
    case 'fire_leaf':
      return 'fire_leaf';
    case 'blue_mushroom':
      return 'blue_mushroom';
    case 'glow_mushroom':
      return 'glow_mushroom';
    case 'mushroom':
      return 'mushroom';
    case 'berry_bush':
      return 'berry';
    case 'frost_bloom':
      return 'moon_moss';
    case 'bog_reed':
      return 'sugarcane';
    case 'cactus':
      return 'berry';
    case 'cave_root':
      return 'cave_root';
    default:
      return null;
  }
}

export function formatItemSummary(def: ItemDefinition): string {
  if (def.id === 'traveler_backpack') return '+15 espacios de carga';
  if (def.accessoryEffect) return def.accessoryEffect.summary;
  if (def.id === 'geode') return 'Geoda mineral · abrir para gemas y rocas';
  if (def.usableLoot) return 'Cofre misterioso · abrir para botín';
  if (def.category === 'food') {
    const parts: string[] = [];
    if (def.foodHunger) parts.push(`+${def.foodHunger} Hambre`);
    if (def.foodHeal) parts.push(`+${def.foodHeal} Salud`);
    if (def.foodMana) parts.push(`+${def.foodMana} Maná`);
    for (const b of getConsumableBuffs(def)) {
      parts.push(b.label);
    }
    return parts.join(' · ') || 'Consumible';
  }
  if (def.arrowDamage) {
    const elem =
      def.arrowElement === 'fire'
        ? ' · Fuego'
        : def.arrowElement === 'crystal'
          ? ' · Perforante'
          : '';
    return `Flecha +${def.arrowDamage} Daño${elem}`;
  }
  if (def.toolKind === 'bow') {
    return `Arco · Daño ${def.damage ?? 12} (+flecha)`;
  }
  if (def.toolKind === 'staff') {
    return `Báculo · Daño ${def.damage ?? 55} · ${def.manaCost ?? 14} Maná`;
  }
  if (def.damage) {
    const extras: string[] = [`Daño ${def.damage}`];
    if (def.weaponStyle === 'spear') extras.push('Largo alcance');
    else if (def.weaponStyle === 'dagger') extras.push('Ataque rápido');
    else if (def.stunDuration) extras.push(`Aturde ${def.stunDuration.toFixed(1)}s`);
    return extras.join(' · ');
  }
  if (def.id === 'flash_monolith') {
    return 'Llave rúnica · Insértala en un Altar Circular para invocar al Centinela del Destello';
  }
  if (def.id === 'flash_core') {
    return 'Núcleo antiguo del Centinela · Forja el Amuleto del Despertar y trofeos';
  }
  if (def.id === 'sentinel_trophy') {
    return 'Trofeo conmemorativo luminoso colocable en tu campamento';
  }
  return ITEM_DEFINITIONS[def.id]?.shortName ?? def.name;
}
