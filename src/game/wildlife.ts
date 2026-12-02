import type {
  AnimalEntity,
  AnimalKind,
  BiomeId,
  ItemId,
  MicroCritter,
  WeatherKind,
} from './types';

export interface AnimalSpec {
  kind: AnimalKind;
  label: string;
  maxHp: number;
  wanderSpeed: number;
  fleeSpeed: number;
  chargeSpeed: number;
  skittishRadius: number;
  retaliates: boolean;
  hopHeight: number;
  drops: Array<{ itemId: ItemId; min: number; max: number; chance?: number }>;
}

export const ANIMAL_SPECS: Record<AnimalKind, AnimalSpec> = {
  rabbit: {
    kind: 'rabbit',
    label: 'Conejo',
    maxHp: 14,
    wanderSpeed: 22,
    fleeSpeed: 64,
    chargeSpeed: 0,
    skittishRadius: 40,
    retaliates: false,
    hopHeight: 5.5,
    drops: [
      { itemId: 'raw_meat', min: 1, max: 1 },
      { itemId: 'leather', min: 1, max: 1, chance: 0.7 },
    ],
  },
  chicken: {
    kind: 'chicken',
    label: 'Gallina',
    maxHp: 12,
    wanderSpeed: 18,
    fleeSpeed: 48,
    chargeSpeed: 0,
    skittishRadius: 24,
    retaliates: false,
    hopHeight: 2.5,
    drops: [
      { itemId: 'raw_meat', min: 1, max: 1 },
      { itemId: 'egg', min: 1, max: 1, chance: 0.65 },
    ],
  },
  sheep: {
    kind: 'sheep',
    label: 'Oveja',
    maxHp: 24,
    wanderSpeed: 15,
    fleeSpeed: 42,
    chargeSpeed: 0,
    skittishRadius: 0,
    retaliates: false,
    hopHeight: 1.5,
    drops: [
      { itemId: 'raw_meat', min: 1, max: 2 },
      { itemId: 'wool', min: 1, max: 2 },
    ],
  },
  deer: {
    kind: 'deer',
    label: 'Ciervo',
    maxHp: 28,
    wanderSpeed: 24,
    fleeSpeed: 76,
    chargeSpeed: 0,
    skittishRadius: 50,
    retaliates: false,
    hopHeight: 3.5,
    drops: [
      { itemId: 'raw_meat', min: 2, max: 2 },
      { itemId: 'leather', min: 1, max: 2 },
    ],
  },
  boar: {
    kind: 'boar',
    label: 'Jabalí',
    maxHp: 38,
    wanderSpeed: 19,
    fleeSpeed: 38,
    chargeSpeed: 98,
    skittishRadius: 0,
    retaliates: true,
    hopHeight: 2,
    drops: [
      { itemId: 'raw_meat', min: 2, max: 3 },
      { itemId: 'leather', min: 2, max: 2 },
    ],
  },
  fox: {
    kind: 'fox',
    label: 'Zorro',
    maxHp: 20,
    wanderSpeed: 25,
    fleeSpeed: 68,
    chargeSpeed: 0,
    skittishRadius: 34,
    retaliates: false,
    hopHeight: 3,
    drops: [
      { itemId: 'leather', min: 1, max: 2 },
      { itemId: 'raw_meat', min: 1, max: 1, chance: 0.6 },
    ],
  },
  frog: {
    kind: 'frog',
    label: 'Rana',
    maxHp: 10,
    wanderSpeed: 14,
    fleeSpeed: 46,
    chargeSpeed: 0,
    skittishRadius: 30,
    retaliates: false,
    hopHeight: 6.5,
    drops: [{ itemId: 'slime_gel', min: 1, max: 1, chance: 0.6 }],
  },
  cow: {
    kind: 'cow',
    label: 'Vaca',
    maxHp: 36,
    wanderSpeed: 14,
    fleeSpeed: 38,
    chargeSpeed: 0,
    skittishRadius: 0,
    retaliates: false,
    hopHeight: 1.2,
    drops: [
      { itemId: 'raw_meat', min: 2, max: 3 },
      { itemId: 'leather', min: 2, max: 2 },
    ],
  },
  badger: {
    kind: 'badger',
    label: 'Tejón',
    maxHp: 30,
    wanderSpeed: 18,
    fleeSpeed: 40,
    chargeSpeed: 84,
    skittishRadius: 0,
    retaliates: true,
    hopHeight: 2,
    drops: [
      { itemId: 'leather', min: 1, max: 2 },
      { itemId: 'raw_meat', min: 1, max: 2 },
      { itemId: 'mushroom', min: 1, max: 1, chance: 0.55 },
    ],
  },
  owl: {
    kind: 'owl',
    label: 'Búho',
    maxHp: 14,
    wanderSpeed: 16,
    fleeSpeed: 74,
    chargeSpeed: 0,
    skittishRadius: 36,
    retaliates: false,
    hopHeight: 5.5,
    drops: [
      { itemId: 'raw_meat', min: 1, max: 1 },
      { itemId: 'glow_mushroom', min: 1, max: 1, chance: 0.45 },
    ],
  },
  gazelle: {
    kind: 'gazelle',
    label: 'Gacela',
    maxHp: 26,
    wanderSpeed: 28,
    fleeSpeed: 88,
    chargeSpeed: 0,
    skittishRadius: 56,
    retaliates: false,
    hopHeight: 4.5,
    drops: [
      { itemId: 'raw_meat', min: 2, max: 2 },
      { itemId: 'leather', min: 1, max: 2 },
    ],
  },
  raccoon: {
    kind: 'raccoon',
    label: 'Mapache',
    maxHp: 18,
    wanderSpeed: 23,
    fleeSpeed: 64,
    chargeSpeed: 0,
    skittishRadius: 30,
    retaliates: false,
    hopHeight: 3.5,
    drops: [
      { itemId: 'leather', min: 1, max: 2 },
      { itemId: 'raw_meat', min: 1, max: 1 },
      { itemId: 'apple', min: 1, max: 1, chance: 0.45 },
    ],
  },
  polar_bear: {
    kind: 'polar_bear',
    label: 'Oso Polar',
    maxHp: 48,
    wanderSpeed: 17,
    fleeSpeed: 34,
    chargeSpeed: 94,
    skittishRadius: 0,
    retaliates: true,
    hopHeight: 1.8,
    drops: [
      { itemId: 'raw_meat', min: 2, max: 3 },
      { itemId: 'leather', min: 2, max: 3 },
    ],
  },
  turtle: {
    kind: 'turtle',
    label: 'Tortuga',
    maxHp: 34,
    wanderSpeed: 10,
    fleeSpeed: 20,
    chargeSpeed: 0,
    skittishRadius: 18,
    retaliates: false,
    hopHeight: 1,
    drops: [
      { itemId: 'raw_meat', min: 1, max: 1 },
      { itemId: 'leather', min: 1, max: 1, chance: 0.6 },
      { itemId: 'moon_moss', min: 1, max: 1, chance: 0.55 },
    ],
  },
  armadillo: {
    kind: 'armadillo',
    label: 'Armadillo',
    maxHp: 24,
    wanderSpeed: 22,
    fleeSpeed: 68,
    chargeSpeed: 0,
    skittishRadius: 36,
    retaliates: false,
    hopHeight: 3,
    drops: [
      { itemId: 'leather', min: 2, max: 2 },
      { itemId: 'raw_meat', min: 1, max: 1 },
    ],
  },
};

const BIOME_SPAWN_TABLES: Record<BiomeId, Array<{ kind: AnimalKind; weight: number }>> = {
  dawn_meadow: [
    { kind: 'cow', weight: 22 },
    { kind: 'rabbit', weight: 22 },
    { kind: 'chicken', weight: 20 },
    { kind: 'sheep', weight: 18 },
    { kind: 'deer', weight: 10 },
    { kind: 'fox', weight: 8 },
  ],
  mossy_ruins: [
    { kind: 'badger', weight: 24 },
    { kind: 'deer', weight: 22 },
    { kind: 'boar', weight: 18 },
    { kind: 'fox', weight: 18 },
    { kind: 'rabbit', weight: 12 },
    { kind: 'raccoon', weight: 6 },
  ],
  twilight_garden: [
    { kind: 'owl', weight: 26 },
    { kind: 'fox', weight: 24 },
    { kind: 'deer', weight: 22 },
    { kind: 'rabbit', weight: 18 },
    { kind: 'badger', weight: 10 },
  ],
  golden_terrace: [
    { kind: 'gazelle', weight: 28 },
    { kind: 'sheep', weight: 24 },
    { kind: 'chicken', weight: 18 },
    { kind: 'boar', weight: 14 },
    { kind: 'cow', weight: 8 },
    { kind: 'fox', weight: 8 },
  ],
  autumn_maple: [
    { kind: 'raccoon', weight: 28 },
    { kind: 'fox', weight: 24 },
    { kind: 'deer', weight: 20 },
    { kind: 'boar', weight: 14 },
    { kind: 'badger', weight: 8 },
    { kind: 'rabbit', weight: 6 },
  ],
  frost_pine: [
    { kind: 'polar_bear', weight: 24 },
    { kind: 'rabbit', weight: 24 },
    { kind: 'fox', weight: 20 },
    { kind: 'deer', weight: 20 },
    { kind: 'owl', weight: 12 },
  ],
  misty_fen: [
    { kind: 'turtle', weight: 26 },
    { kind: 'frog', weight: 26 },
    { kind: 'boar', weight: 18 },
    { kind: 'deer', weight: 14 },
    { kind: 'fox', weight: 8 },
    { kind: 'raccoon', weight: 8 },
  ],
  red_canyon: [
    { kind: 'armadillo', weight: 28 },
    { kind: 'boar', weight: 22 },
    { kind: 'gazelle', weight: 18 },
    { kind: 'rabbit', weight: 16 },
    { kind: 'sheep', weight: 10 },
    { kind: 'fox', weight: 6 },
  ],
};

export interface SpawnAnimalOptions {
  dayProgress?: number;
  nearSettlement?: boolean;
}

export function pickAnimalKindForSpawn(
  biome: BiomeId,
  nearWater: boolean,
  rng: () => number = Math.random,
  opts?: SpawnAnimalOptions,
): AnimalKind {
  if (nearWater && rng() < (biome === 'misty_fen' ? 0.68 : 0.42)) {
    const waterRoll = rng();
    if (biome === 'misty_fen') return waterRoll < 0.54 ? 'frog' : 'turtle';
    if (biome === 'frost_pine') return waterRoll < 0.65 ? 'frog' : 'polar_bear';
    return waterRoll < 0.68 ? 'frog' : 'turtle';
  }
  if (opts?.nearSettlement && rng() < 0.72) {
    const farmRoll = rng();
    if (farmRoll < 0.30) return 'chicken';
    if (farmRoll < 0.58) return 'sheep';
    if (farmRoll < 0.78) return 'cow';
    if (farmRoll < 0.90) return 'rabbit';
    return farmRoll < 0.95 ? 'raccoon' : 'fox';
  }
  const isNight = opts?.dayProgress !== undefined && (opts.dayProgress >= 0.78 || opts.dayProgress < 0.08);
  if (isNight && rng() < 0.42) {
    const nightRoll = rng();
    if (biome === 'twilight_garden' || biome === 'frost_pine' || biome === 'mossy_ruins') {
      if (nightRoll < 0.42) return 'owl';
      if (nightRoll < 0.72) return 'fox';
      if (nightRoll < 0.88) return 'raccoon';
      return 'badger';
    }
    if (nightRoll < 0.46) return 'fox';
    if (nightRoll < 0.74) return 'owl';
    return 'rabbit';
  }
  const table = BIOME_SPAWN_TABLES[biome];
  const total = table.reduce((acc, entry) => acc + entry.weight, 0);
  let roll = rng() * total;
  for (const entry of table) {
    roll -= entry.weight;
    if (roll <= 0) return entry.kind;
  }
  return table[0].kind;
}

export function initAnimalEntity(
  target: AnimalEntity,
  id: number,
  kind: AnimalKind,
  x: number,
  y: number,
  facingAngle: number,
  rng: () => number = Math.random,
): AnimalEntity {
  const spec = ANIMAL_SPECS[kind];
  target.active = true;
  target.id = id;
  target.kind = kind;
  target.x = x;
  target.y = y;
  target.vx = 0;
  target.vy = 0;
  target.facingAngle = facingAngle;
  target.hp = spec.maxHp;
  target.maxHp = spec.maxHp;
  target.state = rng() < 0.55 ? 'wander' : 'graze';
  target.stateTimer = 1.2 + rng() * 2.4;
  target.hitFlash = 0;
  target.invulnTimer = 0;
  target.walkCycle = rng() * Math.PI * 2;
  target.hopZ = 0;
  target.hopVz = 0;
  target.grazeAmount = target.state === 'graze' ? 1 : 0;
  target.tailPhase = rng() * Math.PI * 2;
  target.variant = Math.floor(rng() * 4);
  target.sheared = false;
  target.shearedDay = 0;
  target.eggTimer = kind === 'chicken' ? 24 + rng() * 24 : 0;
  target.provoked = false;
  target.tameHearts = 0;
  target.guideTargetX = undefined;
  target.guideTargetY = undefined;
  target.guideTimer = 0;
  return target;
}

export function feedFoxForGuide(
  animal: AnimalEntity,
  targetX: number,
  targetY: number,
): boolean {
  if (!animal.active || animal.kind !== 'fox') return false;
  animal.state = 'guide';
  animal.guideTargetX = targetX;
  animal.guideTargetY = targetY;
  animal.guideTimer = 11;
  animal.hopVz = Math.max(animal.hopVz, 44);
  animal.grazeAmount = 0;
  animal.facingAngle = Math.atan2(targetY - animal.y, targetX - animal.x);
  return true;
}

export function rollAnimalDrops(
  animal: AnimalEntity,
  rng: () => number = Math.random,
): Array<{ itemId: ItemId; count: number }> {
  const spec = ANIMAL_SPECS[animal.kind];
  const out: Array<{ itemId: ItemId; count: number }> = [];
  for (const d of spec.drops) {
    if (animal.kind === 'sheep' && animal.sheared && d.itemId === 'wool') {
      continue;
    }
    if (d.chance !== undefined && rng() > d.chance) continue;
    const count = d.min + Math.floor(rng() * (d.max - d.min + 1));
    if (count > 0) out.push({ itemId: d.itemId, count });
  }
  return out;
}

export function shearSheep(
  animal: AnimalEntity,
  currentDay: number,
): { shearedNow: boolean; woolCount: number } {
  if (!animal.active || animal.kind !== 'sheep' || animal.sheared) {
    return { shearedNow: false, woolCount: 0 };
  }
  animal.sheared = true;
  animal.shearedDay = currentDay;
  animal.hopVz = Math.max(animal.hopVz, 38);
  animal.hitFlash = 0.08;
  return { shearedNow: true, woolCount: 2 };
}

export function regrowAnimalsForNewDay(animals: AnimalEntity[], currentDay: number): number {
  let regrown = 0;
  for (const a of animals) {
    if (a.active && a.kind === 'sheep' && a.sheared && currentDay > a.shearedDay) {
      a.sheared = false;
      regrown += 1;
    }
  }
  return regrown;
}

export interface AnimalHitOutcome {
  killed: boolean;
  knockbackX: number;
  knockbackY: number;
}

export function applyAnimalHit(
  animal: AnimalEntity,
  damage: number,
  attackerX: number,
  attackerY: number,
  knockbackForce: number,
): AnimalHitOutcome {
  const dx = animal.x - attackerX;
  const dy = animal.y - attackerY;
  const angle = Math.atan2(dy, dx);
  const kx = Math.cos(angle) * knockbackForce;
  const ky = Math.sin(angle) * knockbackForce;

  animal.hp -= damage;
  animal.hitFlash = 0.16;
  animal.invulnTimer = 0.18;
  animal.vx = kx;
  animal.vy = ky;
  animal.hopVz = Math.max(animal.hopVz, 42);
  animal.grazeAmount = 0;

  if (animal.hp <= 0) {
    animal.hp = 0;
    animal.active = false;
    return { killed: true, knockbackX: kx, knockbackY: ky };
  }

  const spec = ANIMAL_SPECS[animal.kind];
  if (spec.retaliates) {
    animal.provoked = true;
    animal.facingAngle = Math.atan2(-dy, -dx);
    animal.state = 'windup';
    animal.stateTimer = 0.36;
  } else {
    animal.facingAngle = angle;
    animal.state = 'flee';
    animal.stateTimer = 2.6;
  }

  return { killed: false, knockbackX: kx, knockbackY: ky };
}

export interface AnimalStepContext {
  playerX: number;
  playerY: number;
  heldItemId: ItemId | null;
  dayProgress: number;
  isBlocked: (x: number, y: number) => boolean;
  rng?: () => number;
}

export interface AnimalStepEvents {
  laidEgg: boolean;
  boarChargeHit: boolean;
  boarDamage: number;
}

export function stepAnimalAI(
  animal: AnimalEntity,
  dt: number,
  ctx: AnimalStepContext,
): AnimalStepEvents {
  const events: AnimalStepEvents = {
    laidEgg: false,
    boarChargeHit: false,
    boarDamage: 0,
  };
  if (!animal.active) return events;

  const rng = ctx.rng ?? Math.random;
  const spec = ANIMAL_SPECS[animal.kind];

  if (animal.hitFlash > 0) animal.hitFlash = Math.max(0, animal.hitFlash - dt);
  if (animal.invulnTimer > 0) animal.invulnTimer = Math.max(0, animal.invulnTimer - dt);
  animal.tailPhase += dt * (animal.state === 'flee' || animal.state === 'charge' ? 11 : 4.2);

  const dxToPlayer = ctx.playerX - animal.x;
  const dyToPlayer = ctx.playerY - animal.y;
  const distToPlayer = Math.hypot(dxToPlayer, dyToPlayer);

  // Periodic egg laying for happy daytime chickens
  if (animal.kind === 'chicken' && ctx.dayProgress < 0.78) {
    animal.eggTimer -= dt;
    if (animal.eggTimer <= 0) {
      animal.eggTimer = 38 + rng() * 24;
      animal.hopVz = Math.max(animal.hopVz, 32);
      events.laidEgg = true;
    }
  }

  // Skittish flee trigger
  const lureItem =
    ctx.heldItemId === 'pet_treat' ||
    ((animal.kind === 'sheep' || animal.kind === 'cow') && ctx.heldItemId === 'wheat') ||
    (animal.kind === 'chicken' && (ctx.heldItemId === 'wheat_seeds' || ctx.heldItemId === 'wheat')) ||
    (animal.kind === 'fox' && (ctx.heldItemId === 'berry' || ctx.heldItemId === 'raw_meat')) ||
    (animal.kind === 'rabbit' && ctx.heldItemId === 'carrot') ||
    (animal.kind === 'badger' && (ctx.heldItemId === 'mushroom' || ctx.heldItemId === 'glow_mushroom')) ||
    (animal.kind === 'owl' && (ctx.heldItemId === 'berry' || ctx.heldItemId === 'glow_mushroom')) ||
    (animal.kind === 'gazelle' && (ctx.heldItemId === 'wheat' || ctx.heldItemId === 'sun_flower')) ||
    (animal.kind === 'raccoon' &&
      (ctx.heldItemId === 'apple' || ctx.heldItemId === 'berry' || ctx.heldItemId === 'corn')) ||
    (animal.kind === 'polar_bear' &&
      (ctx.heldItemId === 'raw_fish' || ctx.heldItemId === 'river_trout' || ctx.heldItemId === 'raw_meat')) ||
    (animal.kind === 'turtle' &&
      (ctx.heldItemId === 'sugarcane' || ctx.heldItemId === 'carrot' || ctx.heldItemId === 'strawberry')) ||
    (animal.kind === 'armadillo' && (ctx.heldItemId === 'berry' || ctx.heldItemId === 'carrot'));

  if (
    animal.state !== 'flee' &&
    animal.state !== 'windup' &&
    animal.state !== 'charge' &&
    animal.state !== 'guide' &&
    spec.skittishRadius > 0 &&
    !lureItem &&
    distToPlayer < spec.skittishRadius
  ) {
    animal.state = 'flee';
    animal.stateTimer = 2.1 + rng() * 1.1;
    animal.facingAngle = Math.atan2(-dyToPlayer, -dxToPlayer);
    animal.grazeAmount = 0;
  }

  // Boars, polar bears & badgers become territorial if player crowds very close
  const territorialDist =
    animal.kind === 'polar_bear' ? 28 : animal.kind === 'boar' ? 25 : animal.kind === 'badger' ? 18 : 0;
  if (
    territorialDist > 0 &&
    !lureItem &&
    animal.state !== 'windup' &&
    animal.state !== 'charge' &&
    animal.state !== 'recover' &&
    distToPlayer < territorialDist
  ) {
    animal.provoked = true;
    animal.state = 'windup';
    animal.stateTimer = animal.kind === 'polar_bear' ? 0.58 : 0.54;
    animal.facingAngle = Math.atan2(dyToPlayer, dxToPlayer);
    animal.grazeAmount = 0;
  }

  // Lure interest when player holds favorite snack nearby
  if (
    lureItem &&
    animal.state !== 'flee' &&
    animal.state !== 'windup' &&
    animal.state !== 'charge' &&
    animal.state !== 'guide' &&
    distToPlayer > 22 &&
    distToPlayer < 96
  ) {
    animal.state = 'follow_lure';
    animal.stateTimer = 0.5;
  } else if (animal.state === 'follow_lure' && (!lureItem || distToPlayer <= 20 || distToPlayer >= 110)) {
    animal.state = 'idle';
    animal.stateTimer = 1.0;
  }

  let targetVx = 0;
  let targetVy = 0;

  if (animal.state === 'guide') {
    animal.guideTimer = (animal.guideTimer ?? 0) - dt;
    const tx = animal.guideTargetX ?? animal.x;
    const ty = animal.guideTargetY ?? animal.y;
    const distToTarget = Math.hypot(tx - animal.x, ty - animal.y);
    if ((animal.guideTimer ?? 0) <= 0 || distToTarget < 18) {
      animal.state = 'idle';
      animal.stateTimer = 1.6;
      animal.guideTargetX = undefined;
      animal.guideTargetY = undefined;
      animal.guideTimer = 0;
    } else if (distToPlayer > 68) {
      animal.facingAngle = Math.atan2(dyToPlayer, dxToPlayer);
      targetVx = 0;
      targetVy = 0;
    } else {
      const towardTarget = Math.atan2(ty - animal.y, tx - animal.x);
      animal.facingAngle = towardTarget;
      const spd = spec.wanderSpeed * 1.45;
      targetVx = Math.cos(towardTarget) * spd;
      targetVy = Math.sin(towardTarget) * spd;
    }
  } else if (animal.state === 'windup') {
    animal.stateTimer -= dt;
    animal.facingAngle = Math.atan2(dyToPlayer, dxToPlayer);
    targetVx = 0;
    targetVy = 0;
    if (animal.stateTimer <= 0) {
      animal.state = 'charge';
      animal.stateTimer = 0.48;
      animal.vx = Math.cos(animal.facingAngle) * spec.chargeSpeed;
      animal.vy = Math.sin(animal.facingAngle) * spec.chargeSpeed;
      animal.hopVz = Math.max(animal.hopVz, 34);
    }
  } else if (animal.state === 'charge') {
    animal.stateTimer -= dt;
    targetVx = Math.cos(animal.facingAngle) * spec.chargeSpeed;
    targetVy = Math.sin(animal.facingAngle) * spec.chargeSpeed;
    if (distToPlayer < 13) {
      events.boarChargeHit = true;
      events.boarDamage = animal.kind === 'polar_bear' ? 14 : animal.kind === 'badger' ? 7 : 10;
      animal.state = 'recover';
      animal.stateTimer = 0.85;
    } else if (animal.stateTimer <= 0) {
      animal.state = 'recover';
      animal.stateTimer = 0.7;
    }
  } else if (animal.state === 'recover') {
    animal.stateTimer -= dt;
    targetVx = 0;
    targetVy = 0;
    if (animal.stateTimer <= 0) {
      if (animal.provoked && distToPlayer < 110) {
        animal.state = 'windup';
        animal.stateTimer = 0.42;
      } else {
        animal.provoked = false;
        animal.state = 'wander';
        animal.stateTimer = 2.0;
      }
    }
  } else if (animal.state === 'flee') {
    animal.stateTimer -= dt;
    const awayAngle = Math.atan2(-dyToPlayer, -dxToPlayer);
    animal.facingAngle = awayAngle;
    targetVx = Math.cos(awayAngle) * spec.fleeSpeed;
    targetVy = Math.sin(awayAngle) * spec.fleeSpeed;
    if (animal.stateTimer <= 0 && distToPlayer > spec.skittishRadius + 24) {
      animal.state = 'idle';
      animal.stateTimer = 1.4 + rng() * 1.5;
    }
  } else if (animal.state === 'follow_lure') {
    const towardAngle = Math.atan2(dyToPlayer, dxToPlayer);
    animal.facingAngle = towardAngle;
    const spd = spec.wanderSpeed * 1.2;
    targetVx = Math.cos(towardAngle) * spd;
    targetVy = Math.sin(towardAngle) * spd;
  } else if (animal.state === 'wander') {
    animal.stateTimer -= dt;
    targetVx = Math.cos(animal.facingAngle) * spec.wanderSpeed;
    targetVy = Math.sin(animal.facingAngle) * spec.wanderSpeed;
    if (animal.stateTimer <= 0) {
      const roll = rng();
      if (roll < 0.48) {
        animal.state = 'graze';
        animal.stateTimer = 1.6 + rng() * 2.2;
      } else if (roll < 0.78) {
        animal.state = 'idle';
        animal.stateTimer = 1.0 + rng() * 1.4;
      } else {
        animal.facingAngle += (rng() - 0.5) * 2.2;
        animal.stateTimer = 1.4 + rng() * 2.2;
      }
    }
  } else if (animal.state === 'graze') {
    animal.stateTimer -= dt;
    if (animal.stateTimer <= 0) {
      animal.state = 'wander';
      animal.facingAngle += (rng() - 0.5) * 2.6;
      animal.stateTimer = 1.5 + rng() * 2.4;
    }
  } else {
    // idle
    animal.stateTimer -= dt;
    if (animal.stateTimer <= 0) {
      if (rng() < 0.6) {
        animal.state = 'wander';
        animal.facingAngle = rng() * Math.PI * 2;
        animal.stateTimer = 1.6 + rng() * 2.4;
      } else {
        animal.state = 'graze';
        animal.stateTimer = 1.5 + rng() * 2.0;
      }
    }
  }

  const desiredGraze = animal.state === 'graze' ? 1 : 0;
  animal.grazeAmount += (desiredGraze - animal.grazeAmount) * Math.min(1, dt * 8);

  const steerRate = animal.state === 'charge' ? 10 : animal.state === 'flee' ? 8 : 5;
  animal.vx += (targetVx - animal.vx) * Math.min(1, dt * steerRate);
  animal.vy += (targetVy - animal.vy) * Math.min(1, dt * steerRate);

  const nx = animal.x + animal.vx * dt;
  let blocked = false;
  if (!ctx.isBlocked(nx, animal.y)) {
    animal.x = nx;
  } else {
    animal.vx = 0;
    blocked = true;
  }
  const ny = animal.y + animal.vy * dt;
  if (!ctx.isBlocked(animal.x, ny)) {
    animal.y = ny;
  } else {
    animal.vy = 0;
    blocked = true;
  }

  if (blocked && (animal.state === 'wander' || animal.state === 'flee')) {
    animal.facingAngle += Math.PI * 0.65 + (rng() - 0.5) * 0.6;
  }

  const moveSpeed = Math.hypot(animal.vx, animal.vy);
  if (moveSpeed > 3) {
    animal.walkCycle += moveSpeed * dt * 0.42;
  }

  // Hopping / bounding physics for rabbits, frogs, owls, and startled gazelles
  if ((animal.kind === 'rabbit' || animal.kind === 'frog') && moveSpeed > 6 && animal.hopZ <= 0.05) {
    animal.hopVz = animal.kind === 'frog' ? 68 : 54;
  } else if (animal.kind === 'owl' && moveSpeed > 18 && animal.hopZ <= 0.05) {
    animal.hopVz = 50;
  } else if (animal.kind === 'gazelle' && animal.state === 'flee' && moveSpeed > 44 && animal.hopZ <= 0.05) {
    animal.hopVz = 60;
  }
  if (animal.hopZ > 0 || animal.hopVz > 0) {
    animal.hopVz -= 190 * dt;
    animal.hopZ += animal.hopVz * dt;
    if (animal.hopZ < 0) {
      animal.hopZ = 0;
      animal.hopVz = 0;
    }
  }

  return events;
}

export function isWeatherValid(raw: unknown): raw is WeatherKind {
  return raw === 'clear' || raw === 'breeze' || raw === 'rain' || raw === 'mist';
}

export function pickNextWeather(
  current: WeatherKind,
  biome: BiomeId,
  rng: () => number = Math.random,
  dayProgress?: number,
): { weather: WeatherKind; duration: number } {
  const weights: Record<WeatherKind, number> =
    biome === 'mossy_ruins'
      ? { clear: 36, breeze: 24, rain: 22, mist: 18 }
      : biome === 'twilight_garden'
        ? { clear: 32, breeze: 24, rain: 16, mist: 28 }
        : biome === 'golden_terrace'
          ? { clear: 44, breeze: 32, rain: 16, mist: 8 }
          : biome === 'autumn_maple'
            ? { clear: 34, breeze: 36, rain: 18, mist: 12 }
            : biome === 'frost_pine'
              ? { clear: 30, breeze: 34, rain: 10, mist: 26 }
              : biome === 'misty_fen'
                ? { clear: 18, breeze: 16, rain: 30, mist: 36 }
                : biome === 'red_canyon'
                  ? { clear: 56, breeze: 32, rain: 8, mist: 4 }
                  : { clear: 42, breeze: 28, rain: 20, mist: 10 };

  if (dayProgress !== undefined && dayProgress < 0.14) {
    weights.mist += 26;
  }

  // Avoid immediately repeating identical special weather
  const candidates = (Object.keys(weights) as WeatherKind[]).map((w) => ({
    weather: w,
    weight: w === current && w !== 'clear' ? Math.round(weights[w] * 0.25) : weights[w],
  }));
  const total = candidates.reduce((acc, c) => acc + c.weight, 0);
  let roll = rng() * total;
  let picked: WeatherKind = 'clear';
  for (const c of candidates) {
    roll -= c.weight;
    if (roll <= 0) {
      picked = c.weather;
      break;
    }
  }
  const duration = picked === 'clear' ? 55 + rng() * 35 : 38 + rng() * 28;
  return { weather: picked, duration };
}

export function stepMicroCritter(
  c: MicroCritter,
  dt: number,
  playerX: number,
  playerY: number,
  dayProgress: number,
  isWaterAt: (wx: number, wy: number) => boolean,
  rng: () => number = Math.random,
  isMineWalkable?: (wx: number, wy: number) => boolean,
): boolean {
  if (!c.active) return false;
  c.life -= dt;
  c.phase += dt * (c.kind === 'butterfly' ? 8 : c.kind === 'bee' ? 14 : c.kind === 'bird' ? 11 : 3.8);
  if (c.life <= 0 || Math.hypot(c.x - playerX, c.y - playerY) > 310) {
    c.active = false;
    return false;
  }

  let startledBird = false;

  if (c.kind === 'bird') {
    const dist = Math.hypot(c.x - playerX, c.y - playerY);
    if (c.state === 'perched') {
      if (dist < 42) {
        c.state = 'fly';
        const fleeAng = Math.atan2(c.y - playerY, c.x - playerX) + (rng() - 0.5) * 0.7;
        c.vx = Math.cos(fleeAng) * 68;
        c.vy = Math.sin(fleeAng) * 68;
        c.vz = 32;
        c.life = Math.min(c.life, 3.6);
        startledBird = true;
      }
    } else {
      c.x += c.vx * dt;
      c.y += c.vy * dt;
      c.z += c.vz * dt;
      c.vz = Math.max(-4, c.vz - 12 * dt);
    }
    return startledBird;
  }

  if (c.kind === 'butterfly') {
    if (dayProgress >= 0.74) {
      c.active = false;
      return false;
    }
    const flutterX = Math.cos(c.phase * 0.45) * 16;
    const flutterY = Math.sin(c.phase * 0.7) * 12;
    c.x += (c.vx + flutterX) * dt;
    c.y += (c.vy + flutterY) * dt;
    c.z = 5 + Math.sin(c.phase * 1.5) * 2.5;
    return false;
  }

  if (c.kind === 'bee') {
    if (dayProgress >= 0.74) {
      c.active = false;
      return false;
    }
    const orbitX = Math.cos(c.phase * 0.55) * 14;
    const orbitY = Math.sin(c.phase * 0.8) * 11;
    c.x += (c.vx + orbitX) * dt;
    c.y += (c.vy + orbitY) * dt;
    c.z = 6 + Math.sin(c.phase * 2.1) * 2;
    return false;
  }

  if (c.kind === 'firefly') {
    if (dayProgress > 0.09 && dayProgress < 0.68) {
      c.active = false;
      return false;
    }
    c.x += (c.vx + Math.sin(c.phase * 0.8) * 7) * dt;
    c.y += (c.vy + Math.cos(c.phase * 0.6) * 6) * dt;
    c.z = 4 + Math.sin(c.phase * 1.1) * 3;
    return false;
  }

  if (c.kind === 'cave_beetle') {
    const dist = Math.hypot(c.x - playerX, c.y - playerY);
    let spdScale = 1;
    if (dist < 34 && dist > 1) {
      const fleeAng = Math.atan2(c.y - playerY, c.x - playerX);
      c.vx = Math.cos(fleeAng) * 34;
      c.vy = Math.sin(fleeAng) * 34;
      spdScale = 1.25;
    } else if (rng() < dt * 0.9) {
      const a = Math.atan2(c.vy, c.vx) + (rng() - 0.5) * 1.8;
      c.vx = Math.cos(a) * 16;
      c.vy = Math.sin(a) * 16;
    }
    const nx = c.x + c.vx * spdScale * dt;
    const ny = c.y + c.vy * spdScale * dt;
    if (!isMineWalkable || isMineWalkable(nx, ny)) {
      c.x = nx;
      c.y = ny;
    } else {
      c.vx = -c.vx;
      c.vy = -c.vy;
    }
    return false;
  }

  // Fish strictly stay within water tiles
  const nx = c.x + c.vx * dt;
  const ny = c.y + c.vy * dt;
  if (isWaterAt(nx, ny)) {
    c.x = nx;
    c.y = ny;
  } else {
    c.vx = -c.vx;
    c.vy = -c.vy;
  }
  return false;
}
