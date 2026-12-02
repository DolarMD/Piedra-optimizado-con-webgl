import type { ActiveZone, BiomeId, DayPhaseLabel, ItemId, MonsterKind } from './types';

export type MonsterBehavior =
  | 'chaser'
  | 'armored'
  | 'ambush'
  | 'flanker'
  | 'juggernaut'
  | 'ranged'
  | 'spore'
  | 'charger'
  | 'elite_caster'
  | 'blind_colossus'
  | 'flash_boss';

export interface MonsterDropRule {
  itemId: ItemId;
  count: number;
  chance: number;
}

export interface MonsterSpec {
  kind: MonsterKind;
  label: string;
  biomeTier: 1 | 2 | 3 | 4;
  dayCapable: boolean;
  behavior: MonsterBehavior;
  baseHp: number;
  baseDamage: number;
  speed: number;
  chaseRange: number;
  attackRange: number;
  lungeSpeed: number;
  windupSec: number;
  recoverSec: number;
  hitRadius: number;
  knockbackResist: number;
  sparkColor: string;
  deathColor: string;
  drops: MonsterDropRule[];
}

export const MONSTER_POOL_SIZE = 16;
export const ENEMY_PROJECTILE_POOL_SIZE = 24;
export const MAX_CONCURRENT_WINDUPS = 3;

export const MONSTER_SPECS: Record<MonsterKind, MonsterSpec> = {
  slime: {
    kind: 'slime',
    label: 'Slime de Pradera',
    biomeTier: 1,
    dayCapable: false,
    behavior: 'chaser',
    baseHp: 30,
    baseDamage: 12,
    speed: 31,
    chaseRange: 140,
    attackRange: 26,
    lungeSpeed: 98,
    windupSec: 0.36,
    recoverSec: 0.45,
    hitRadius: 12,
    knockbackResist: 0,
    sparkColor: '#a8f070',
    deathColor: '#8ce86b',
    drops: [
      { itemId: 'slime_gel', count: 1, chance: 1 },
      { itemId: 'raw_meat', count: 1, chance: 0.45 },
    ],
  },
  stalker: {
    kind: 'stalker',
    label: 'Acechador Sombrío',
    biomeTier: 2,
    dayCapable: false,
    behavior: 'chaser',
    baseHp: 46,
    baseDamage: 18,
    speed: 41,
    chaseRange: 150,
    attackRange: 27,
    lungeSpeed: 122,
    windupSec: 0.34,
    recoverSec: 0.44,
    hitRadius: 12,
    knockbackResist: 0.1,
    sparkColor: '#c084fc',
    deathColor: '#9f6be0',
    drops: [
      { itemId: 'coal', count: 1, chance: 1 },
      { itemId: 'raw_meat', count: 1, chance: 0.65 },
    ],
  },
  thorn_beetle: {
    kind: 'thorn_beetle',
    label: 'Escarabajo Espinoso',
    biomeTier: 1,
    dayCapable: true,
    behavior: 'armored',
    baseHp: 46,
    baseDamage: 16,
    speed: 34,
    chaseRange: 138,
    attackRange: 25,
    lungeSpeed: 106,
    windupSec: 0.38,
    recoverSec: 0.48,
    hitRadius: 12,
    knockbackResist: 0.35,
    sparkColor: '#d99a5b',
    deathColor: '#c4743d',
    drops: [
      { itemId: 'stone', count: 1, chance: 1 },
      { itemId: 'coal', count: 1, chance: 0.55 },
      { itemId: 'leather', count: 1, chance: 0.4 },
    ],
  },
  scarecrow: {
    kind: 'scarecrow',
    label: 'Espantapájaros Errante',
    biomeTier: 1,
    dayCapable: false,
    behavior: 'ambush',
    baseHp: 56,
    baseDamage: 20,
    speed: 45,
    chaseRange: 148,
    attackRange: 28,
    lungeSpeed: 136,
    windupSec: 0.32,
    recoverSec: 0.46,
    hitRadius: 13,
    knockbackResist: 0.18,
    sparkColor: '#f2c96d',
    deathColor: '#d9a44e',
    drops: [
      { itemId: 'fiber', count: 2, chance: 1 },
      { itemId: 'cloth', count: 1, chance: 0.5 },
      { itemId: 'wheat_seeds', count: 2, chance: 0.55 },
    ],
  },
  moss_spider: {
    kind: 'moss_spider',
    label: 'Araña del Musgo',
    biomeTier: 2,
    dayCapable: true,
    behavior: 'flanker',
    baseHp: 52,
    baseDamage: 19,
    speed: 50,
    chaseRange: 162,
    attackRange: 28,
    lungeSpeed: 144,
    windupSec: 0.3,
    recoverSec: 0.4,
    hitRadius: 12,
    knockbackResist: 0.05,
    sparkColor: '#7be09c',
    deathColor: '#56c281',
    drops: [
      { itemId: 'cloth', count: 1, chance: 0.85 },
      { itemId: 'slime_gel', count: 1, chance: 0.6 },
      { itemId: 'raw_meat', count: 1, chance: 0.45 },
    ],
  },
  stone_sentinel: {
    kind: 'stone_sentinel',
    label: 'Centinela de Piedra',
    biomeTier: 2,
    dayCapable: true,
    behavior: 'juggernaut',
    baseHp: 108,
    baseDamage: 27,
    speed: 25,
    chaseRange: 142,
    attackRange: 26,
    lungeSpeed: 96,
    windupSec: 0.6,
    recoverSec: 0.64,
    hitRadius: 15,
    knockbackResist: 0.68,
    sparkColor: '#90f2be',
    deathColor: '#66d9a8',
    drops: [
      { itemId: 'stone', count: 2, chance: 1 },
      { itemId: 'copper_ore', count: 1, chance: 0.7 },
      { itemId: 'iron_ore', count: 1, chance: 0.5 },
    ],
  },
  twilight_wisp: {
    kind: 'twilight_wisp',
    label: 'Fuego Fatuo',
    biomeTier: 3,
    dayCapable: false,
    behavior: 'ranged',
    baseHp: 54,
    baseDamage: 21,
    speed: 42,
    chaseRange: 175,
    attackRange: 108,
    lungeSpeed: 0,
    windupSec: 0.52,
    recoverSec: 0.75,
    hitRadius: 11,
    knockbackResist: 0.1,
    sparkColor: '#e5b8ff',
    deathColor: '#c785ff',
    drops: [
      { itemId: 'glow_mushroom', count: 1, chance: 0.75 },
      { itemId: 'crystal', count: 1, chance: 0.45 },
      { itemId: 'coal', count: 1, chance: 0.6 },
    ],
  },
  spore_cap: {
    kind: 'spore_cap',
    label: 'Hongo Saltarín',
    biomeTier: 3,
    dayCapable: true,
    behavior: 'spore',
    baseHp: 68,
    baseDamage: 23,
    speed: 36,
    chaseRange: 150,
    attackRange: 30,
    lungeSpeed: 94,
    windupSec: 0.52,
    recoverSec: 0.62,
    hitRadius: 13,
    knockbackResist: 0.22,
    sparkColor: '#e67aff',
    deathColor: '#cc52f2',
    drops: [
      { itemId: 'glow_mushroom', count: 1, chance: 0.85 },
      { itemId: 'mushroom', count: 1, chance: 0.65 },
      { itemId: 'fiber', count: 2, chance: 0.6 },
    ],
  },
  golden_hornet: {
    kind: 'golden_hornet',
    label: 'Avispón Dorado',
    biomeTier: 3,
    dayCapable: true,
    behavior: 'charger',
    baseHp: 62,
    baseDamage: 23,
    speed: 54,
    chaseRange: 178,
    attackRange: 54,
    lungeSpeed: 168,
    windupSec: 0.4,
    recoverSec: 0.56,
    hitRadius: 12,
    knockbackResist: 0.05,
    sparkColor: '#ffe066',
    deathColor: '#f5b83d',
    drops: [
      { itemId: 'honey', count: 1, chance: 0.85 },
      { itemId: 'raw_meat', count: 1, chance: 0.45 },
      { itemId: 'cloth', count: 1, chance: 0.4 },
    ],
  },
  sun_specter: {
    kind: 'sun_specter',
    label: 'Espectro Solar',
    biomeTier: 4,
    dayCapable: false,
    behavior: 'elite_caster',
    baseHp: 116,
    baseDamage: 29,
    speed: 45,
    chaseRange: 185,
    attackRange: 118,
    lungeSpeed: 125,
    windupSec: 0.56,
    recoverSec: 0.72,
    hitRadius: 13,
    knockbackResist: 0.42,
    sparkColor: '#ffae42',
    deathColor: '#ff7b3b',
    drops: [
      { itemId: 'iron_ore', count: 1, chance: 0.85 },
      { itemId: 'crystal', count: 1, chance: 0.65 },
      { itemId: 'copper_ingot', count: 1, chance: 0.4 },
    ],
  },
  ember_hound: {
    kind: 'ember_hound',
    label: 'Sabueso de Brasa',
    biomeTier: 2,
    dayCapable: true,
    behavior: 'flanker',
    baseHp: 56,
    baseDamage: 20,
    speed: 48,
    chaseRange: 170,
    attackRange: 34,
    lungeSpeed: 148,
    windupSec: 0.38,
    recoverSec: 0.54,
    hitRadius: 12,
    knockbackResist: 0.15,
    sparkColor: '#ffad52',
    deathColor: '#e65c2e',
    drops: [
      { itemId: 'raw_meat', count: 1, chance: 0.85 },
      { itemId: 'fire_leaf', count: 1, chance: 0.45 },
      { itemId: 'coal', count: 1, chance: 0.55 },
    ],
  },
  hollow_pumpkin: {
    kind: 'hollow_pumpkin',
    label: 'Calabaza Errante',
    biomeTier: 2,
    dayCapable: false,
    behavior: 'spore',
    baseHp: 64,
    baseDamage: 21,
    speed: 35,
    chaseRange: 152,
    attackRange: 31,
    lungeSpeed: 98,
    windupSec: 0.5,
    recoverSec: 0.62,
    hitRadius: 13,
    knockbackResist: 0.26,
    sparkColor: '#ffb84d',
    deathColor: '#ff772b',
    drops: [
      { itemId: 'pumpkin_seeds', count: 2, chance: 0.85 },
      { itemId: 'pumpkin', count: 1, chance: 0.5 },
      { itemId: 'fiber', count: 2, chance: 0.65 },
    ],
  },
  frost_wisp: {
    kind: 'frost_wisp',
    label: 'Ánima Glacial',
    biomeTier: 3,
    dayCapable: false,
    behavior: 'ranged',
    baseHp: 58,
    baseDamage: 24,
    speed: 44,
    chaseRange: 180,
    attackRange: 112,
    lungeSpeed: 0,
    windupSec: 0.5,
    recoverSec: 0.72,
    hitRadius: 11,
    knockbackResist: 0.12,
    sparkColor: '#a6efff',
    deathColor: '#66d2ff',
    drops: [
      { itemId: 'blue_mushroom', count: 1, chance: 0.65 },
      { itemId: 'crystal', count: 1, chance: 0.5 },
      { itemId: 'sapphire', count: 1, chance: 0.18 },
    ],
  },
  ice_golem: {
    kind: 'ice_golem',
    label: 'Gólem de Escarcha',
    biomeTier: 3,
    dayCapable: true,
    behavior: 'juggernaut',
    baseHp: 94,
    baseDamage: 26,
    speed: 25,
    chaseRange: 148,
    attackRange: 27,
    lungeSpeed: 92,
    windupSec: 0.58,
    recoverSec: 0.68,
    hitRadius: 15,
    knockbackResist: 0.64,
    sparkColor: '#b8f4ff',
    deathColor: '#7bc9eb',
    drops: [
      { itemId: 'stone', count: 2, chance: 0.9 },
      { itemId: 'iron_ore', count: 1, chance: 0.7 },
      { itemId: 'crystal', count: 1, chance: 0.4 },
    ],
  },
  bog_slime: {
    kind: 'bog_slime',
    label: 'Limo del Pantano',
    biomeTier: 3,
    dayCapable: true,
    behavior: 'chaser',
    baseHp: 66,
    baseDamage: 22,
    speed: 33,
    chaseRange: 150,
    attackRange: 26,
    lungeSpeed: 108,
    windupSec: 0.44,
    recoverSec: 0.58,
    hitRadius: 13,
    knockbackResist: 0.25,
    sparkColor: '#98f576',
    deathColor: '#48b566',
    drops: [
      { itemId: 'slime_gel', count: 2, chance: 0.9 },
      { itemId: 'moon_moss', count: 1, chance: 0.45 },
      { itemId: 'coal', count: 1, chance: 0.5 },
    ],
  },
  fen_stalker: {
    kind: 'fen_stalker',
    label: 'Acechador de Niebla',
    biomeTier: 3,
    dayCapable: false,
    behavior: 'flanker',
    baseHp: 74,
    baseDamage: 25,
    speed: 45,
    chaseRange: 174,
    attackRange: 30,
    lungeSpeed: 142,
    windupSec: 0.4,
    recoverSec: 0.56,
    hitRadius: 13,
    knockbackResist: 0.18,
    sparkColor: '#7affd4',
    deathColor: '#369e87',
    drops: [
      { itemId: 'glow_mushroom', count: 1, chance: 0.75 },
      { itemId: 'fiber', count: 2, chance: 0.7 },
      { itemId: 'emerald', count: 1, chance: 0.16 },
    ],
  },
  canyon_scorpion: {
    kind: 'canyon_scorpion',
    label: 'Escorpión Carmesí',
    biomeTier: 4,
    dayCapable: true,
    behavior: 'armored',
    baseHp: 82,
    baseDamage: 27,
    speed: 40,
    chaseRange: 162,
    attackRange: 34,
    lungeSpeed: 138,
    windupSec: 0.44,
    recoverSec: 0.58,
    hitRadius: 13,
    knockbackResist: 0.45,
    sparkColor: '#ff9666',
    deathColor: '#d94b3b',
    drops: [
      { itemId: 'copper_ore', count: 2, chance: 0.85 },
      { itemId: 'fire_leaf', count: 1, chance: 0.55 },
      { itemId: 'ruby', count: 1, chance: 0.16 },
    ],
  },
  sand_wraith: {
    kind: 'sand_wraith',
    label: 'Espectro de Arena',
    biomeTier: 4,
    dayCapable: false,
    behavior: 'elite_caster',
    baseHp: 112,
    baseDamage: 29,
    speed: 44,
    chaseRange: 185,
    attackRange: 118,
    lungeSpeed: 122,
    windupSec: 0.56,
    recoverSec: 0.72,
    hitRadius: 13,
    knockbackResist: 0.4,
    sparkColor: '#ffaa4d',
    deathColor: '#e06236',
    drops: [
      { itemId: 'sun_flower', count: 1, chance: 0.7 },
      { itemId: 'gold_ore', count: 1, chance: 0.35 },
      { itemId: 'crystal', count: 1, chance: 0.55 },
    ],
  },
  bat: {
    kind: 'bat',
    label: 'Murciélago de Cueva',
    biomeTier: 1,
    dayCapable: true,
    behavior: 'flanker',
    baseHp: 26,
    baseDamage: 14,
    speed: 48,
    chaseRange: 158,
    attackRange: 26,
    lungeSpeed: 130,
    windupSec: 0.28,
    recoverSec: 0.42,
    hitRadius: 11,
    knockbackResist: 0,
    sparkColor: '#b388eb',
    deathColor: '#9163cb',
    drops: [
      { itemId: 'coal', count: 1, chance: 0.6 },
      { itemId: 'raw_meat', count: 1, chance: 0.45 },
    ],
  },
  golem: {
    kind: 'golem',
    label: 'Gólem de Caverna',
    biomeTier: 3,
    dayCapable: true,
    behavior: 'juggernaut',
    baseHp: 76,
    baseDamage: 25,
    speed: 24,
    chaseRange: 140,
    attackRange: 25,
    lungeSpeed: 88,
    windupSec: 0.56,
    recoverSec: 0.62,
    hitRadius: 14,
    knockbackResist: 0.6,
    sparkColor: '#9cb2c9',
    deathColor: '#70e8ff',
    drops: [
      { itemId: 'stone', count: 2, chance: 1 },
      { itemId: 'iron_ore', count: 1, chance: 1 },
      { itemId: 'crystal', count: 1, chance: 0.4 },
    ],
  },
  elder_golem: {
    kind: 'elder_golem',
    label: 'Gólem Colosal',
    biomeTier: 4,
    dayCapable: true,
    behavior: 'blind_colossus',
    baseHp: 210,
    baseDamage: 34,
    speed: 22,
    chaseRange: 96,
    attackRange: 92,
    lungeSpeed: 162,
    windupSec: 0.72,
    recoverSec: 0.85,
    hitRadius: 17,
    knockbackResist: 0.88,
    sparkColor: '#ffad5c',
    deathColor: '#9cb2c9',
    drops: [
      { itemId: 'stone', count: 4, chance: 1 },
      { itemId: 'iron_ore', count: 2, chance: 0.9 },
      { itemId: 'copper_ore', count: 2, chance: 0.75 },
      { itemId: 'crystal', count: 1, chance: 0.65 },
    ],
  },
  meadow_hopper: {
    kind: 'meadow_hopper',
    label: 'Saltamontes Gigante',
    biomeTier: 1,
    dayCapable: true,
    behavior: 'charger',
    baseHp: 26,
    baseDamage: 12,
    speed: 50,
    chaseRange: 158,
    attackRange: 52,
    lungeSpeed: 146,
    windupSec: 0.34,
    recoverSec: 0.46,
    hitRadius: 10,
    knockbackResist: 0,
    sparkColor: '#98f576',
    deathColor: '#67c94f',
    drops: [
      { itemId: 'fiber', count: 1, chance: 1 },
      { itemId: 'raw_meat', count: 1, chance: 0.55 },
      { itemId: 'wheat_seeds', count: 1, chance: 0.5 },
    ],
  },
  burrow_mite: {
    kind: 'burrow_mite',
    label: 'Ácaro de Madriguera',
    biomeTier: 1,
    dayCapable: true,
    behavior: 'flanker',
    baseHp: 22,
    baseDamage: 10,
    speed: 52,
    chaseRange: 144,
    attackRange: 24,
    lungeSpeed: 132,
    windupSec: 0.28,
    recoverSec: 0.38,
    hitRadius: 9,
    knockbackResist: 0.1,
    sparkColor: '#e8c47a',
    deathColor: '#b88b4a',
    drops: [
      { itemId: 'slime_gel', count: 1, chance: 0.7 },
      { itemId: 'stone', count: 1, chance: 0.6 },
      { itemId: 'carrot_seeds', count: 1, chance: 0.35 },
    ],
  },
  briar_sprite: {
    kind: 'briar_sprite',
    label: 'Duende de Zarza',
    biomeTier: 1,
    dayCapable: false,
    behavior: 'ranged',
    baseHp: 38,
    baseDamage: 14,
    speed: 40,
    chaseRange: 168,
    attackRange: 102,
    lungeSpeed: 0,
    windupSec: 0.46,
    recoverSec: 0.68,
    hitRadius: 11,
    knockbackResist: 0.08,
    sparkColor: '#8ef06e',
    deathColor: '#4fa83b',
    drops: [
      { itemId: 'fiber', count: 2, chance: 0.9 },
      { itemId: 'berry', count: 1, chance: 0.65 },
      { itemId: 'sun_flower', count: 1, chance: 0.35 },
    ],
  },
  petal_mantis: {
    kind: 'petal_mantis',
    label: 'Mantis Pétalo',
    biomeTier: 1,
    dayCapable: true,
    behavior: 'flanker',
    baseHp: 44,
    baseDamage: 17,
    speed: 46,
    chaseRange: 166,
    attackRange: 30,
    lungeSpeed: 150,
    windupSec: 0.32,
    recoverSec: 0.44,
    hitRadius: 12,
    knockbackResist: 0.12,
    sparkColor: '#ff9ed2',
    deathColor: '#66d17a',
    drops: [
      { itemId: 'fiber', count: 2, chance: 0.85 },
      { itemId: 'raw_meat', count: 1, chance: 0.6 },
      { itemId: 'sun_flower', count: 1, chance: 0.4 },
    ],
  },
  meadow_centipede: {
    kind: 'meadow_centipede',
    label: 'Ciempiés de Pradera',
    biomeTier: 2,
    dayCapable: false,
    behavior: 'chaser',
    baseHp: 68,
    baseDamage: 19,
    speed: 38,
    chaseRange: 164,
    attackRange: 28,
    lungeSpeed: 124,
    windupSec: 0.38,
    recoverSec: 0.5,
    hitRadius: 13,
    knockbackResist: 0.28,
    sparkColor: '#f5b856',
    deathColor: '#6da342',
    drops: [
      { itemId: 'leather', count: 1, chance: 0.8 },
      { itemId: 'raw_meat', count: 1, chance: 0.75 },
      { itemId: 'coal', count: 1, chance: 0.55 },
    ],
  },
  bloom_treant: {
    kind: 'bloom_treant',
    label: 'Treant Floral',
    biomeTier: 2,
    dayCapable: false,
    behavior: 'spore',
    baseHp: 78,
    baseDamage: 20,
    speed: 28,
    chaseRange: 152,
    attackRange: 32,
    lungeSpeed: 96,
    windupSec: 0.54,
    recoverSec: 0.64,
    hitRadius: 14,
    knockbackResist: 0.45,
    sparkColor: '#ff99cf',
    deathColor: '#75b852',
    drops: [
      { itemId: 'wood', count: 3, chance: 1 },
      { itemId: 'apple', count: 1, chance: 0.65 },
      { itemId: 'sun_flower', count: 1, chance: 0.45 },
    ],
  },
  hay_behemoth: {
    kind: 'hay_behemoth',
    label: 'Coloso de Heno',
    biomeTier: 2,
    dayCapable: false,
    behavior: 'juggernaut',
    baseHp: 132,
    baseDamage: 24,
    speed: 24,
    chaseRange: 154,
    attackRange: 30,
    lungeSpeed: 108,
    windupSec: 0.62,
    recoverSec: 0.68,
    hitRadius: 16,
    knockbackResist: 0.72,
    sparkColor: '#ffe073',
    deathColor: '#d99838',
    drops: [
      { itemId: 'wheat', count: 3, chance: 1 },
      { itemId: 'wood', count: 3, chance: 0.9 },
      { itemId: 'pumpkin', count: 1, chance: 0.7 },
      { itemId: 'iron_ore', count: 1, chance: 0.45 },
    ],
  },
  meadow_wyrm: {
    kind: 'meadow_wyrm',
    label: 'Sierpe del Alba',
    biomeTier: 3,
    dayCapable: true,
    behavior: 'elite_caster',
    baseHp: 148,
    baseDamage: 24,
    speed: 37,
    chaseRange: 185,
    attackRange: 114,
    lungeSpeed: 122,
    windupSec: 0.58,
    recoverSec: 0.72,
    hitRadius: 15,
    knockbackResist: 0.58,
    sparkColor: '#ffe066',
    deathColor: '#48b878',
    drops: [
      { itemId: 'leather', count: 2, chance: 1 },
      { itemId: 'raw_meat', count: 2, chance: 0.9 },
      { itemId: 'gold_ore', count: 1, chance: 0.5 },
      { itemId: 'emerald', count: 1, chance: 0.25 },
    ],
  },
  lichen_tick: {
    kind: 'lichen_tick',
    label: 'Garrapata de Liquen',
    biomeTier: 2,
    dayCapable: true,
    behavior: 'flanker',
    baseHp: 28,
    baseDamage: 14,
    speed: 56,
    chaseRange: 150,
    attackRange: 24,
    lungeSpeed: 138,
    windupSec: 0.27,
    recoverSec: 0.36,
    hitRadius: 9,
    knockbackResist: 0.08,
    sparkColor: '#66f2b2',
    deathColor: '#3a9c6d',
    drops: [
      { itemId: 'moon_moss', count: 1, chance: 0.8 },
      { itemId: 'slime_gel', count: 1, chance: 0.7 },
      { itemId: 'fiber', count: 1, chance: 0.6 },
    ],
  },
  fern_imp: {
    kind: 'fern_imp',
    label: 'Diablillo de Helecho',
    biomeTier: 2,
    dayCapable: true,
    behavior: 'charger',
    baseHp: 36,
    baseDamage: 16,
    speed: 52,
    chaseRange: 165,
    attackRange: 50,
    lungeSpeed: 148,
    windupSec: 0.34,
    recoverSec: 0.44,
    hitRadius: 10,
    knockbackResist: 0.1,
    sparkColor: '#88f576',
    deathColor: '#48993b',
    drops: [
      { itemId: 'fiber', count: 2, chance: 0.9 },
      { itemId: 'moon_moss', count: 1, chance: 0.65 },
      { itemId: 'mushroom', count: 1, chance: 0.5 },
    ],
  },
  relic_wisp: {
    kind: 'relic_wisp',
    label: 'Fuego Fatuo de Ruina',
    biomeTier: 2,
    dayCapable: false,
    behavior: 'ranged',
    baseHp: 48,
    baseDamage: 18,
    speed: 42,
    chaseRange: 175,
    attackRange: 106,
    lungeSpeed: 0,
    windupSec: 0.45,
    recoverSec: 0.66,
    hitRadius: 11,
    knockbackResist: 0.12,
    sparkColor: '#5effb8',
    deathColor: '#2ea87a',
    drops: [
      { itemId: 'stone', count: 2, chance: 0.9 },
      { itemId: 'glow_mushroom', count: 1, chance: 0.6 },
      { itemId: 'emerald', count: 1, chance: 0.22 },
    ],
  },
  bark_prowler: {
    kind: 'bark_prowler',
    label: 'Acechador de Corteza',
    biomeTier: 2,
    dayCapable: true,
    behavior: 'flanker',
    baseHp: 58,
    baseDamage: 20,
    speed: 50,
    chaseRange: 174,
    attackRange: 32,
    lungeSpeed: 156,
    windupSec: 0.32,
    recoverSec: 0.44,
    hitRadius: 12,
    knockbackResist: 0.16,
    sparkColor: '#a6e872',
    deathColor: '#598241',
    drops: [
      { itemId: 'leather', count: 1, chance: 0.85 },
      { itemId: 'raw_meat', count: 1, chance: 0.75 },
      { itemId: 'wood', count: 2, chance: 0.65 },
    ],
  },
  ruin_crawler: {
    kind: 'ruin_crawler',
    label: 'Escolopendra Rúnica',
    biomeTier: 2,
    dayCapable: false,
    behavior: 'chaser',
    baseHp: 82,
    baseDamage: 22,
    speed: 40,
    chaseRange: 168,
    attackRange: 30,
    lungeSpeed: 128,
    windupSec: 0.38,
    recoverSec: 0.5,
    hitRadius: 13,
    knockbackResist: 0.34,
    sparkColor: '#6ef7b2',
    deathColor: '#4c7560',
    drops: [
      { itemId: 'stone', count: 3, chance: 1 },
      { itemId: 'copper_ore', count: 1, chance: 0.7 },
      { itemId: 'moon_moss', count: 1, chance: 0.6 },
    ],
  },
  fungal_warden: {
    kind: 'fungal_warden',
    label: 'Guardián Fúngico',
    biomeTier: 2,
    dayCapable: false,
    behavior: 'spore',
    baseHp: 92,
    baseDamage: 22,
    speed: 30,
    chaseRange: 156,
    attackRange: 34,
    lungeSpeed: 100,
    windupSec: 0.52,
    recoverSec: 0.64,
    hitRadius: 14,
    knockbackResist: 0.48,
    sparkColor: '#66f0ff',
    deathColor: '#3f99a3',
    drops: [
      { itemId: 'mushroom', count: 2, chance: 1 },
      { itemId: 'glow_mushroom', count: 1, chance: 0.75 },
      { itemId: 'blue_mushroom', count: 1, chance: 0.5 },
      { itemId: 'wood', count: 2, chance: 0.85 },
    ],
  },
  moss_colossus: {
    kind: 'moss_colossus',
    label: 'Coloso de Musgo',
    biomeTier: 3,
    dayCapable: false,
    behavior: 'juggernaut',
    baseHp: 156,
    baseDamage: 28,
    speed: 25,
    chaseRange: 160,
    attackRange: 32,
    lungeSpeed: 112,
    windupSec: 0.62,
    recoverSec: 0.7,
    hitRadius: 16,
    knockbackResist: 0.76,
    sparkColor: '#75ffb0',
    deathColor: '#4c8062',
    drops: [
      { itemId: 'stone', count: 4, chance: 1 },
      { itemId: 'iron_ore', count: 2, chance: 0.85 },
      { itemId: 'moon_moss', count: 2, chance: 0.75 },
      { itemId: 'emerald', count: 1, chance: 0.35 },
    ],
  },
  ancient_hydra: {
    kind: 'ancient_hydra',
    label: 'Hidra de las Ruinas',
    biomeTier: 3,
    dayCapable: true,
    behavior: 'elite_caster',
    baseHp: 172,
    baseDamage: 26,
    speed: 35,
    chaseRange: 188,
    attackRange: 116,
    lungeSpeed: 118,
    windupSec: 0.58,
    recoverSec: 0.74,
    hitRadius: 15,
    knockbackResist: 0.62,
    sparkColor: '#66ffaa',
    deathColor: '#2d7a59',
    drops: [
      { itemId: 'leather', count: 2, chance: 1 },
      { itemId: 'raw_meat', count: 2, chance: 0.9 },
      { itemId: 'gold_ore', count: 1, chance: 0.5 },
      { itemId: 'emerald', count: 1, chance: 0.35 },
      { itemId: 'crystal', count: 1, chance: 0.3 },
    ],
  },
  twilight_moth: {
    kind: 'twilight_moth',
    label: 'Polilla Crepuscular',
    biomeTier: 3,
    dayCapable: true,
    behavior: 'flanker',
    baseHp: 30,
    baseDamage: 15,
    speed: 58,
    chaseRange: 162,
    attackRange: 25,
    lungeSpeed: 142,
    windupSec: 0.28,
    recoverSec: 0.36,
    hitRadius: 9,
    knockbackResist: 0.05,
    sparkColor: '#f5b8ff',
    deathColor: '#9b66c4',
    drops: [
      { itemId: 'fiber', count: 1, chance: 0.8 },
      { itemId: 'moon_moss', count: 1, chance: 0.7 },
      { itemId: 'glow_mushroom', count: 1, chance: 0.5 },
    ],
  },
  fae_sprite: {
    kind: 'fae_sprite',
    label: 'Duende Silvestre',
    biomeTier: 3,
    dayCapable: true,
    behavior: 'charger',
    baseHp: 40,
    baseDamage: 17,
    speed: 54,
    chaseRange: 170,
    attackRange: 52,
    lungeSpeed: 152,
    windupSec: 0.34,
    recoverSec: 0.44,
    hitRadius: 10,
    knockbackResist: 0.1,
    sparkColor: '#ff9ce6',
    deathColor: '#75b5ab',
    drops: [
      { itemId: 'sun_flower', count: 1, chance: 0.65 },
      { itemId: 'fiber', count: 2, chance: 0.85 },
      { itemId: 'moon_moss', count: 1, chance: 0.65 },
    ],
  },
  petal_weaver: {
    kind: 'petal_weaver',
    label: 'Tejedora de Pétalos',
    biomeTier: 3,
    dayCapable: false,
    behavior: 'ranged',
    baseHp: 54,
    baseDamage: 19,
    speed: 44,
    chaseRange: 180,
    attackRange: 108,
    lungeSpeed: 0,
    windupSec: 0.44,
    recoverSec: 0.65,
    hitRadius: 11,
    knockbackResist: 0.14,
    sparkColor: '#e69cff',
    deathColor: '#8d5ca8',
    drops: [
      { itemId: 'cloth', count: 1, chance: 0.75 },
      { itemId: 'blue_mushroom', count: 1, chance: 0.65 },
      { itemId: 'amethyst', count: 1, chance: 0.24 },
    ],
  },
  moon_lynx: {
    kind: 'moon_lynx',
    label: 'Lince Crepuscular',
    biomeTier: 3,
    dayCapable: true,
    behavior: 'flanker',
    baseHp: 64,
    baseDamage: 22,
    speed: 54,
    chaseRange: 178,
    attackRange: 34,
    lungeSpeed: 162,
    windupSec: 0.3,
    recoverSec: 0.42,
    hitRadius: 12,
    knockbackResist: 0.18,
    sparkColor: '#9cf5ff',
    deathColor: '#5c729e',
    drops: [
      { itemId: 'leather', count: 2, chance: 0.85 },
      { itemId: 'raw_meat', count: 1, chance: 0.8 },
      { itemId: 'amethyst', count: 1, chance: 0.2 },
    ],
  },
  silk_serpent: {
    kind: 'silk_serpent',
    label: 'Sierpe de Seda',
    biomeTier: 3,
    dayCapable: false,
    behavior: 'chaser',
    baseHp: 88,
    baseDamage: 24,
    speed: 42,
    chaseRange: 172,
    attackRange: 30,
    lungeSpeed: 134,
    windupSec: 0.38,
    recoverSec: 0.5,
    hitRadius: 13,
    knockbackResist: 0.34,
    sparkColor: '#99ffe6',
    deathColor: '#48918a',
    drops: [
      { itemId: 'cloth', count: 2, chance: 0.9 },
      { itemId: 'glow_mushroom', count: 1, chance: 0.75 },
      { itemId: 'sapphire', count: 1, chance: 0.22 },
    ],
  },
  mycelium_brute: {
    kind: 'mycelium_brute',
    label: 'Bruto Micelial',
    biomeTier: 3,
    dayCapable: false,
    behavior: 'spore',
    baseHp: 102,
    baseDamage: 24,
    speed: 31,
    chaseRange: 160,
    attackRange: 34,
    lungeSpeed: 102,
    windupSec: 0.52,
    recoverSec: 0.64,
    hitRadius: 14,
    knockbackResist: 0.5,
    sparkColor: '#e88cff',
    deathColor: '#8d51ad',
    drops: [
      { itemId: 'mushroom', count: 2, chance: 1 },
      { itemId: 'glow_mushroom', count: 2, chance: 0.8 },
      { itemId: 'blue_mushroom', count: 1, chance: 0.6 },
      { itemId: 'wood', count: 2, chance: 0.8 },
    ],
  },
  willow_colossus: {
    kind: 'willow_colossus',
    label: 'Coloso de Sauce',
    biomeTier: 4,
    dayCapable: false,
    behavior: 'juggernaut',
    baseHp: 172,
    baseDamage: 30,
    speed: 26,
    chaseRange: 164,
    attackRange: 32,
    lungeSpeed: 116,
    windupSec: 0.62,
    recoverSec: 0.7,
    hitRadius: 16,
    knockbackResist: 0.78,
    sparkColor: '#b59cff',
    deathColor: '#567874',
    drops: [
      { itemId: 'wood', count: 4, chance: 1 },
      { itemId: 'crystal', count: 2, chance: 0.8 },
      { itemId: 'amethyst', count: 1, chance: 0.45 },
      { itemId: 'sapphire', count: 1, chance: 0.3 },
    ],
  },
  sylvan_leviathan: {
    kind: 'sylvan_leviathan',
    label: 'Leviatán Silvestre',
    biomeTier: 4,
    dayCapable: true,
    behavior: 'elite_caster',
    baseHp: 186,
    baseDamage: 28,
    speed: 36,
    chaseRange: 192,
    attackRange: 118,
    lungeSpeed: 120,
    windupSec: 0.58,
    recoverSec: 0.74,
    hitRadius: 15,
    knockbackResist: 0.64,
    sparkColor: '#e5a3ff',
    deathColor: '#5c539e',
    drops: [
      { itemId: 'leather', count: 2, chance: 1 },
      { itemId: 'crystal', count: 2, chance: 0.85 },
      { itemId: 'amethyst', count: 1, chance: 0.5 },
      { itemId: 'sapphire', count: 1, chance: 0.4 },
      { itemId: 'gold_ore', count: 1, chance: 0.55 },
    ],
  },
  flash_sentinel: {
    kind: 'flash_sentinel',
    label: 'Centinela del Destello',
    biomeTier: 3,
    dayCapable: true,
    behavior: 'flash_boss',
    baseHp: 560,
    baseDamage: 24,
    speed: 44,
    chaseRange: 250,
    attackRange: 148,
    lungeSpeed: 184,
    windupSec: 0.72,
    recoverSec: 0.78,
    hitRadius: 18,
    knockbackResist: 0.92,
    sparkColor: '#8bf5ff',
    deathColor: '#ffd966',
    drops: [
      { itemId: 'flash_core', count: 2, chance: 1 },
      { itemId: 'sentinel_trophy', count: 1, chance: 1 },
      { itemId: 'iron_ingot', count: 4, chance: 1 },
      { itemId: 'stone', count: 12, chance: 1 },
    ],
  },
};

export interface WeightedMonsterEntry {
  kind: MonsterKind;
  weight: number;
}

const SURFACE_DAY_TABLES: Record<BiomeId, WeightedMonsterEntry[]> = {
  dawn_meadow: [
    { kind: 'thorn_beetle', weight: 30 },
    { kind: 'meadow_hopper', weight: 30 },
    { kind: 'burrow_mite', weight: 20 },
    { kind: 'petal_mantis', weight: 16 },
    { kind: 'meadow_wyrm', weight: 4 },
  ],
  mossy_ruins: [
    { kind: 'moss_spider', weight: 24 },
    { kind: 'stone_sentinel', weight: 16 },
    { kind: 'lichen_tick', weight: 18 },
    { kind: 'fern_imp', weight: 20 },
    { kind: 'bark_prowler', weight: 15 },
    { kind: 'ancient_hydra', weight: 4 },
    { kind: 'elder_golem', weight: 3 },
  ],
  twilight_garden: [
    { kind: 'spore_cap', weight: 22 },
    { kind: 'moss_spider', weight: 14 },
    { kind: 'twilight_moth', weight: 20 },
    { kind: 'fae_sprite', weight: 20 },
    { kind: 'moon_lynx', weight: 17 },
    { kind: 'sylvan_leviathan', weight: 4 },
    { kind: 'elder_golem', weight: 3 },
  ],
  golden_terrace: [
    { kind: 'golden_hornet', weight: 76 },
    { kind: 'thorn_beetle', weight: 21 },
    { kind: 'elder_golem', weight: 3 },
  ],
  autumn_maple: [
    { kind: 'ember_hound', weight: 72 },
    { kind: 'thorn_beetle', weight: 25 },
    { kind: 'elder_golem', weight: 3 },
  ],
  frost_pine: [
    { kind: 'ice_golem', weight: 74 },
    { kind: 'thorn_beetle', weight: 23 },
    { kind: 'elder_golem', weight: 3 },
  ],
  misty_fen: [
    { kind: 'bog_slime', weight: 74 },
    { kind: 'moss_spider', weight: 23 },
    { kind: 'elder_golem', weight: 3 },
  ],
  red_canyon: [
    { kind: 'canyon_scorpion', weight: 75 },
    { kind: 'golden_hornet', weight: 22 },
    { kind: 'elder_golem', weight: 3 },
  ],
};

const SURFACE_NIGHT_TABLES: Record<BiomeId, WeightedMonsterEntry[]> = {
  dawn_meadow: [
    { kind: 'slime', weight: 14 },
    { kind: 'thorn_beetle', weight: 10 },
    { kind: 'scarecrow', weight: 8 },
    { kind: 'stalker', weight: 6 },
    { kind: 'meadow_hopper', weight: 11 },
    { kind: 'burrow_mite', weight: 10 },
    { kind: 'briar_sprite', weight: 11 },
    { kind: 'petal_mantis', weight: 9 },
    { kind: 'meadow_centipede', weight: 8 },
    { kind: 'bloom_treant', weight: 7 },
    { kind: 'hay_behemoth', weight: 4 },
    { kind: 'meadow_wyrm', weight: 2 },
  ],
  mossy_ruins: [
    { kind: 'moss_spider', weight: 14 },
    { kind: 'stone_sentinel', weight: 10 },
    { kind: 'stalker', weight: 8 },
    { kind: 'slime', weight: 6 },
    { kind: 'lichen_tick', weight: 10 },
    { kind: 'fern_imp', weight: 10 },
    { kind: 'relic_wisp', weight: 10 },
    { kind: 'bark_prowler', weight: 9 },
    { kind: 'ruin_crawler', weight: 8 },
    { kind: 'fungal_warden', weight: 7 },
    { kind: 'moss_colossus', weight: 4 },
    { kind: 'ancient_hydra', weight: 2 },
    { kind: 'elder_golem', weight: 2 },
  ],
  twilight_garden: [
    { kind: 'twilight_wisp', weight: 13 },
    { kind: 'spore_cap', weight: 10 },
    { kind: 'stalker', weight: 9 },
    { kind: 'twilight_moth', weight: 10 },
    { kind: 'fae_sprite', weight: 10 },
    { kind: 'petal_weaver', weight: 10 },
    { kind: 'moon_lynx', weight: 9 },
    { kind: 'silk_serpent', weight: 9 },
    { kind: 'mycelium_brute', weight: 8 },
    { kind: 'willow_colossus', weight: 6 },
    { kind: 'sylvan_leviathan', weight: 3 },
    { kind: 'elder_golem', weight: 3 },
  ],
  golden_terrace: [
    { kind: 'golden_hornet', weight: 36 },
    { kind: 'sun_specter', weight: 31 },
    { kind: 'scarecrow', weight: 17 },
    { kind: 'thorn_beetle', weight: 13 },
    { kind: 'elder_golem', weight: 3 },
  ],
  autumn_maple: [
    { kind: 'ember_hound', weight: 38 },
    { kind: 'hollow_pumpkin', weight: 34 },
    { kind: 'scarecrow', weight: 15 },
    { kind: 'stalker', weight: 10 },
    { kind: 'elder_golem', weight: 3 },
  ],
  frost_pine: [
    { kind: 'frost_wisp', weight: 42 },
    { kind: 'ice_golem', weight: 34 },
    { kind: 'stalker', weight: 21 },
    { kind: 'elder_golem', weight: 3 },
  ],
  misty_fen: [
    { kind: 'bog_slime', weight: 38 },
    { kind: 'fen_stalker', weight: 37 },
    { kind: 'spore_cap', weight: 22 },
    { kind: 'elder_golem', weight: 3 },
  ],
  red_canyon: [
    { kind: 'canyon_scorpion', weight: 41 },
    { kind: 'sand_wraith', weight: 35 },
    { kind: 'golden_hornet', weight: 21 },
    { kind: 'elder_golem', weight: 3 },
  ],
};

export function getBiomeTier(biome: BiomeId): 1 | 2 | 3 | 4 {
  switch (biome) {
    case 'dawn_meadow':
      return 1;
    case 'mossy_ruins':
    case 'autumn_maple':
      return 2;
    case 'twilight_garden':
    case 'frost_pine':
    case 'misty_fen':
      return 3;
    case 'golden_terrace':
    case 'red_canyon':
      return 4;
  }
}

export function computeMonsterDifficultyScale(params: {
  dayNumber: number;
  biome: BiomeId;
  zone: ActiveZone;
  mineFloor: number;
  distanceFromCampPx?: number;
}): { hpScale: number; damageScale: number } {
  const daysPastOne = Math.max(0, params.dayNumber - 1);
  if (params.zone === 'mine') {
    const floorBonus = Math.max(0, params.mineFloor - 1);
    return {
      hpScale: 1 + floorBonus * 0.1 + Math.min(0.25, daysPastOne * 0.03),
      damageScale: 1 + floorBonus * 0.08 + Math.min(0.2, daysPastOne * 0.025),
    };
  }
  const tier = getBiomeTier(params.biome);
  const tierHpBonus = (tier - 1) * 0.08;
  const tierDmgBonus = (tier - 1) * 0.06;
  const distFactor = Math.min(1, Math.max(0, ((params.distanceFromCampPx ?? 0) - 240) / 900));
  return {
    hpScale: 1 + Math.min(0.45, daysPastOne * 0.06) + tierHpBonus + distFactor * 0.1,
    damageScale: 1 + Math.min(0.32, daysPastOne * 0.04) + tierDmgBonus + distFactor * 0.08,
  };
}

function pickWeightedMonster(
  entries: WeightedMonsterEntry[],
  rngValue: number,
): MonsterKind {
  let total = 0;
  for (const e of entries) total += e.weight;
  let roll = Math.max(0, Math.min(0.999999, rngValue)) * total;
  for (const e of entries) {
    roll -= e.weight;
    if (roll < 0) return e.kind;
  }
  return entries[entries.length - 1].kind;
}

export interface MonsterSpawnContext {
  zone: ActiveZone;
  mineFloor: number;
  biome: BiomeId;
  dayPhase: DayPhaseLabel;
  dayNumber: number;
  worldTimeSec: number;
  distanceFromCampPx: number;
  nearVillage: boolean;
  nearLight: boolean;
}

export interface MonsterSpawnPlan {
  shouldSpawn: boolean;
  maxActive: number;
  spawnIntervalSec: number;
  kind: MonsterKind;
  maxHp: number;
  damageScale: number;
}

export function getSurfaceMaxActiveMonsters(
  biome: BiomeId,
  dayPhase: DayPhaseLabel,
  dayNumber: number,
): number {
  const isNight = dayPhase === 'Noche';
  const isDusk = dayPhase === 'Atardecer';
  const dayBonus = dayNumber >= 3 ? 1 : 0;
  if (isNight) {
    const tier = getBiomeTier(biome);
    return Math.min(7, 4 + (tier >= 2 ? 1 : 0) + (tier >= 4 ? 1 : 0) + dayBonus);
  }
  if (isDusk) {
    return Math.min(5, 3 + (getBiomeTier(biome) >= 2 ? 1 : 0) + dayBonus);
  }
  // Daytime wild biome threat (dawn_meadow only in deep wilds)
  if (biome === 'dawn_meadow') return 2;
  if (biome === 'golden_terrace' || biome === 'red_canyon') return Math.min(4, 3 + dayBonus);
  return 3;
}

export function isHostileSpawnAllowedAt(ctx: MonsterSpawnContext): boolean {
  if (ctx.nearLight) return false;
  if (ctx.zone === 'mine') return true;
  if (ctx.nearVillage) return false;
  // Grace period at the very start of day 1 and safe starter clearing
  if (ctx.dayNumber === 1 && ctx.worldTimeSec < 12) return false;
  if (ctx.distanceFromCampPx < 118) return false;

  const isDuskOrNight = ctx.dayPhase === 'Atardecer' || ctx.dayPhase === 'Noche';
  if (isDuskOrNight) return true;

  // Daytime in Dawn Meadow stays peaceful near camp; far wilderness or wild biomes stay dangerous
  if (ctx.biome === 'dawn_meadow') {
    return ctx.dayPhase === 'Día' && ctx.distanceFromCampPx >= 520;
  }
  // Wild Tier 2-4 biomes stay alive with daytime guardians outside camp radius
  return ctx.dayPhase === 'Día' && ctx.distanceFromCampPx >= 290;
}

export function pickMonsterSpawnPlan(
  ctx: MonsterSpawnContext,
  rng: () => number = Math.random,
): MonsterSpawnPlan {
  if (ctx.zone === 'mine') {
    const depthTier = Math.max(ctx.mineFloor, 1 + Math.floor(ctx.distanceFromCampPx / 160));
    const golemChance = depthTier >= 2 ? Math.min(0.45, 0.22 + (depthTier - 2) * 0.08) : 0;
    const roll = rng();
    const kind: MonsterKind = roll < golemChance ? 'golem' : 'bat';
    const baseHp = kind === 'golem' ? 68 + depthTier * 6 : 24 + depthTier * 3;
    const { damageScale } = computeMonsterDifficultyScale({
      dayNumber: ctx.dayNumber,
      biome: ctx.biome,
      zone: 'mine',
      mineFloor: depthTier,
    });
    return {
      shouldSpawn: !ctx.nearLight,
      maxActive: Math.min(6, 3 + depthTier),
      spawnIntervalSec: Math.max(4.0, 8.0 - depthTier * 0.65),
      kind,
      maxHp: baseHp,
      damageScale,
    };
  }

  const allowed = isHostileSpawnAllowedAt(ctx);
  const maxActive = getSurfaceMaxActiveMonsters(ctx.biome, ctx.dayPhase, ctx.dayNumber);
  const isNight = ctx.dayPhase === 'Noche';
  const isDusk = ctx.dayPhase === 'Atardecer';
  const tier = getBiomeTier(ctx.biome);
  const baseInterval = isNight ? 3.8 : isDusk ? 6.2 : 8.5;
  const spawnIntervalSec = Math.max(2.9, baseInterval - (tier - 1) * 0.35 - Math.min(0.8, (ctx.dayNumber - 1) * 0.15));

  const table = isNight || isDusk ? SURFACE_NIGHT_TABLES[ctx.biome] : SURFACE_DAY_TABLES[ctx.biome];
  const filteredTable =
    ctx.dayNumber === 1 && ctx.biome === 'dawn_meadow' && ctx.distanceFromCampPx < 240
      ? table.filter(
          (e) =>
            e.kind === 'slime' ||
            e.kind === 'thorn_beetle' ||
            e.kind === 'meadow_hopper' ||
            e.kind === 'burrow_mite',
        )
      : table;
  const kind = pickWeightedMonster(filteredTable.length > 0 ? filteredTable : table, rng());
  const spec = MONSTER_SPECS[kind];
  const { hpScale, damageScale } = computeMonsterDifficultyScale({
    dayNumber: ctx.dayNumber,
    biome: ctx.biome,
    zone: 'surface',
    mineFloor: 0,
    distanceFromCampPx: ctx.distanceFromCampPx,
  });

  return {
    shouldSpawn: allowed,
    maxActive,
    spawnIntervalSec,
    kind,
    maxHp: Math.round(spec.baseHp * hpScale),
    damageScale,
  };
}

export function getSurfaceBiomeMonsterPool(biome: BiomeId): MonsterKind[] {
  const set = new Set<MonsterKind>();
  for (const e of SURFACE_DAY_TABLES[biome]) set.add(e.kind);
  for (const e of SURFACE_NIGHT_TABLES[biome]) set.add(e.kind);
  return Array.from(set);
}
