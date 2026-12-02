import { ITEM_DEFINITIONS } from './items';
import type {
  ActiveZone,
  AnimalEntity,
  AnimalKind,
  HudPetSummary,
  InventorySlot,
  ItemId,
  MonsterEntity,
  PetEntity,
  PetMode,
  PetRole,
  WorldDrop,
} from './types';
import { ANIMAL_SPECS } from './wildlife';

export interface PetSpec {
  kind: AnimalKind;
  role: PetRole;
  roleLabel: string;
  abilitySummary: string;
  maxHp: number;
  moveSpeed: number;
  attackDamage: number;
  attackCooldown: number;
  knockback: number;
  stunDuration?: number;
  poisonDuration?: number;
  bagCapacity: number;
  tameSteps: number;
  tameFoods: readonly ItemId[];
  lightRadius: number;
  pickupRadius: number;
  moveSpeedAura: number;
  passiveHealPerSec: number;
  defaultCollar: string;
}

export const PET_COLLAR_PALETTE: readonly string[] = [
  '#d9483b',
  '#3e8ed0',
  '#e6a32e',
  '#4ea854',
  '#9b5de5',
  '#e86a92',
];

export const PET_SPECS: Record<AnimalKind, PetSpec> = {
  polar_bear: {
    kind: 'polar_bear',
    role: 'combat',
    roleLabel: 'Combate',
    abilitySummary: 'Guardián pesado · Gran resistencia, empuje y 14 de daño cuerpo a cuerpo.',
    maxHp: 96,
    moveSpeed: 76,
    attackDamage: 14,
    attackCooldown: 0.92,
    knockback: 105,
    bagCapacity: 0,
    tameSteps: 3,
    tameFoods: ['raw_fish', 'river_trout', 'cooked_fish', 'raw_meat', 'pet_treat'],
    lightRadius: 0,
    pickupRadius: 0,
    moveSpeedAura: 0,
    passiveHealPerSec: 0,
    defaultCollar: '#3e8ed0',
  },
  boar: {
    kind: 'boar',
    role: 'combat',
    roleLabel: 'Combate',
    abilitySummary: 'Embestida aturdidora · 10 de daño y aturde enemigos 0.9s al golpear.',
    maxHp: 74,
    moveSpeed: 88,
    attackDamage: 10,
    attackCooldown: 0.95,
    knockback: 92,
    stunDuration: 0.9,
    bagCapacity: 0,
    tameSteps: 3,
    tameFoods: ['carrot', 'mushroom', 'apple', 'raw_meat', 'pet_treat'],
    lightRadius: 0,
    pickupRadius: 0,
    moveSpeedAura: 0,
    passiveHealPerSec: 0,
    defaultCollar: '#d9483b',
  },
  badger: {
    kind: 'badger',
    role: 'combat',
    roleLabel: 'Combate',
    abilitySummary: 'Zarpazo tóxico · 8 de daño rápido y aplica veneno durante 3s.',
    maxHp: 64,
    moveSpeed: 86,
    attackDamage: 8,
    attackCooldown: 0.72,
    knockback: 66,
    poisonDuration: 3.0,
    bagCapacity: 0,
    tameSteps: 2,
    tameFoods: ['mushroom', 'glow_mushroom', 'raw_meat', 'pet_treat'],
    lightRadius: 0,
    pickupRadius: 0,
    moveSpeedAura: 0,
    passiveHealPerSec: 0,
    defaultCollar: '#e6a32e',
  },
  fox: {
    kind: 'fox',
    role: 'combat',
    roleLabel: 'Combate',
    abilitySummary: 'Cazador ágil · 7 de daño muy veloz e intercepta enemigos cercanos.',
    maxHp: 50,
    moveSpeed: 104,
    attackDamage: 7,
    attackCooldown: 0.56,
    knockback: 54,
    bagCapacity: 0,
    tameSteps: 2,
    tameFoods: ['berry', 'raw_meat', 'cooked_meat', 'pet_treat'],
    lightRadius: 0,
    pickupRadius: 0,
    moveSpeedAura: 0,
    passiveHealPerSec: 0,
    defaultCollar: '#d9483b',
  },
  cow: {
    kind: 'cow',
    role: 'pack',
    roleLabel: 'Baúl',
    abilitySummary: 'Baúl caminante · 12 espacios de alforjas móviles que te siguen a todas partes.',
    maxHp: 88,
    moveSpeed: 68,
    attackDamage: 0,
    attackCooldown: 1,
    knockback: 0,
    bagCapacity: 12,
    tameSteps: 2,
    tameFoods: ['wheat', 'corn', 'carrot', 'pet_treat'],
    lightRadius: 0,
    pickupRadius: 0,
    moveSpeedAura: 0,
    passiveHealPerSec: 0,
    defaultCollar: '#4ea854',
  },
  sheep: {
    kind: 'sheep',
    role: 'pack',
    roleLabel: 'Baúl',
    abilitySummary: 'Baúl lanar · 9 espacios de carga y produce lana esquilable cada día.',
    maxHp: 66,
    moveSpeed: 72,
    attackDamage: 0,
    attackCooldown: 1,
    knockback: 0,
    bagCapacity: 9,
    tameSteps: 2,
    tameFoods: ['wheat', 'carrot', 'pet_treat'],
    lightRadius: 0,
    pickupRadius: 0,
    moveSpeedAura: 0,
    passiveHealPerSec: 0,
    defaultCollar: '#3e8ed0',
  },
  turtle: {
    kind: 'turtle',
    role: 'pack',
    roleLabel: 'Baúl',
    abilitySummary: 'Caparazón-baúl · 9 espacios de alforja y gran aguante en exploración.',
    maxHp: 92,
    moveSpeed: 62,
    attackDamage: 0,
    attackCooldown: 1,
    knockback: 0,
    bagCapacity: 9,
    tameSteps: 2,
    tameFoods: ['sugarcane', 'carrot', 'strawberry', 'pet_treat'],
    lightRadius: 0,
    pickupRadius: 0,
    moveSpeedAura: 0,
    passiveHealPerSec: 0,
    defaultCollar: '#4ea854',
  },
  armadillo: {
    kind: 'armadillo',
    role: 'pack',
    roleLabel: 'Baúl',
    abilitySummary: 'Carga acorazada · 9 espacios rápidos ideales para expediciones y mina.',
    maxHp: 74,
    moveSpeed: 78,
    attackDamage: 0,
    attackCooldown: 1,
    knockback: 0,
    bagCapacity: 9,
    tameSteps: 2,
    tameFoods: ['berry', 'carrot', 'mushroom', 'pet_treat'],
    lightRadius: 0,
    pickupRadius: 0,
    moveSpeedAura: 0,
    passiveHealPerSec: 0,
    defaultCollar: '#e6a32e',
  },
  owl: {
    kind: 'owl',
    role: 'utility',
    roleLabel: 'Exploración',
    abilitySummary: 'Linterna viva · Ilumina oscuridad y minas (radio 54) y picotea amenazas.',
    maxHp: 46,
    moveSpeed: 96,
    attackDamage: 4,
    attackCooldown: 0.85,
    knockback: 38,
    bagCapacity: 0,
    tameSteps: 2,
    tameFoods: ['berry', 'glow_mushroom', 'raw_fish', 'pet_treat'],
    lightRadius: 54,
    pickupRadius: 0,
    moveSpeedAura: 0,
    passiveHealPerSec: 0,
    defaultCollar: '#e6a32e',
  },
  raccoon: {
    kind: 'raccoon',
    role: 'utility',
    roleLabel: 'Exploración',
    abilitySummary: 'Recolector automático · Recoge ítems caídos cercanos hacia tu bolsa o sus 4 slots.',
    maxHp: 52,
    moveSpeed: 98,
    attackDamage: 0,
    attackCooldown: 1,
    knockback: 0,
    bagCapacity: 4,
    tameSteps: 2,
    tameFoods: ['apple', 'berry', 'corn', 'pet_treat'],
    lightRadius: 0,
    pickupRadius: 112,
    moveSpeedAura: 0,
    passiveHealPerSec: 0,
    defaultCollar: '#9b5de5',
  },
  deer: {
    kind: 'deer',
    role: 'support',
    roleLabel: 'Apoyo',
    abilitySummary: 'Guía del bosque · 6 espacios de alforja y +6% velocidad al viajar contigo.',
    maxHp: 68,
    moveSpeed: 88,
    attackDamage: 0,
    attackCooldown: 1,
    knockback: 0,
    bagCapacity: 6,
    tameSteps: 2,
    tameFoods: ['wheat', 'carrot', 'apple', 'pet_treat'],
    lightRadius: 0,
    pickupRadius: 0,
    moveSpeedAura: 0.06,
    passiveHealPerSec: 0,
    defaultCollar: '#4ea854',
  },
  gazelle: {
    kind: 'gazelle',
    role: 'support',
    roleLabel: 'Apoyo',
    abilitySummary: 'Paso ligero · 6 espacios de alforja y +10% velocidad de movimiento.',
    maxHp: 62,
    moveSpeed: 98,
    attackDamage: 0,
    attackCooldown: 1,
    knockback: 0,
    bagCapacity: 6,
    tameSteps: 2,
    tameFoods: ['wheat', 'sun_flower', 'apple', 'pet_treat'],
    lightRadius: 0,
    pickupRadius: 0,
    moveSpeedAura: 0.1,
    passiveHealPerSec: 0,
    defaultCollar: '#e6a32e',
  },
  chicken: {
    kind: 'chicken',
    role: 'support',
    roleLabel: 'Apoyo',
    abilitySummary: 'Granja portátil · Pone huevos periódicamente en sus 4 espacios de alforja.',
    maxHp: 38,
    moveSpeed: 76,
    attackDamage: 0,
    attackCooldown: 1,
    knockback: 0,
    bagCapacity: 4,
    tameSteps: 1,
    tameFoods: ['wheat_seeds', 'wheat', 'corn', 'pet_treat'],
    lightRadius: 0,
    pickupRadius: 0,
    moveSpeedAura: 0,
    passiveHealPerSec: 0,
    defaultCollar: '#d9483b',
  },
  rabbit: {
    kind: 'rabbit',
    role: 'support',
    roleLabel: 'Apoyo',
    abilitySummary: 'Imán campestre · 4 espacios de bolsa y +20% alcance al atraer objetos.',
    maxHp: 40,
    moveSpeed: 90,
    attackDamage: 0,
    attackCooldown: 1,
    knockback: 0,
    bagCapacity: 4,
    tameSteps: 1,
    tameFoods: ['carrot', 'berry', 'pet_treat'],
    lightRadius: 0,
    pickupRadius: 0,
    moveSpeedAura: 0.03,
    passiveHealPerSec: 0,
    defaultCollar: '#e86a92',
  },
  frog: {
    kind: 'frog',
    role: 'support',
    roleLabel: 'Apoyo',
    abilitySummary: 'Compañía serena · 4 espacios y regeneración suave (+0.7 HP/s) mientras te sigue.',
    maxHp: 36,
    moveSpeed: 80,
    attackDamage: 0,
    attackCooldown: 1,
    knockback: 0,
    bagCapacity: 4,
    tameSteps: 1,
    tameFoods: ['slime_gel', 'berry', 'glow_mushroom', 'pet_treat'],
    lightRadius: 0,
    pickupRadius: 0,
    moveSpeedAura: 0,
    passiveHealPerSec: 0.7,
    defaultCollar: '#4ea854',
  },
};

export function canFoodTameAnimal(kind: AnimalKind, itemId: ItemId | null | undefined): boolean {
  if (!itemId) return false;
  if (itemId === 'pet_treat') return true;
  return PET_SPECS[kind].tameFoods.includes(itemId);
}

export function getTameHeartGain(itemId: ItemId): number {
  return itemId === 'pet_treat' ? 2 : 1;
}

export function getMaxActivePets(
  accessories: Array<InventorySlot | null> | undefined,
  equipment?: Array<InventorySlot | null> | undefined,
): number {
  let extra = 0;
  const seen = new Set<ItemId>();
  const scan = (slots?: Array<InventorySlot | null>) => {
    if (!slots) return;
    for (const slot of slots) {
      if (!slot || seen.has(slot.itemId)) continue;
      seen.add(slot.itemId);
      const eff = ITEM_DEFINITIONS[slot.itemId]?.accessoryEffect;
      if (eff?.extraPetSlots) {
        extra += eff.extraPetSlots;
      }
    }
  };
  scan(equipment);
  scan(accessories);
  return 1 + extra;
}

export function countActivePets(pets: readonly PetEntity[]): number {
  let n = 0;
  for (const p of pets) {
    if (p.mode === 'active') n += 1;
  }
  return n;
}

export function createPetFromAnimal(
  animal: AnimalEntity,
  id: string,
  zone: ActiveZone,
  activeCount: number,
  maxActive: number,
  existingPetCount = 0,
): PetEntity {
  const spec = PET_SPECS[animal.kind];
  const label = ANIMAL_SPECS[animal.kind].label;
  const collarColor =
    PET_COLLAR_PALETTE[existingPetCount % PET_COLLAR_PALETTE.length] ?? spec.defaultCollar;
  const mode: PetMode = activeCount < maxActive ? 'active' : 'home';
  return {
    id,
    kind: animal.kind,
    name: label,
    x: animal.x,
    y: animal.y,
    vx: 0,
    vy: 0,
    facingAngle: animal.facingAngle,
    hp: spec.maxHp,
    maxHp: spec.maxHp,
    mode,
    zone,
    homeX: animal.x,
    homeY: animal.y,
    variant: animal.variant,
    walkCycle: animal.walkCycle,
    hopZ: 0,
    hopVz: 0,
    tailPhase: animal.tailPhase,
    hitFlash: 0,
    invulnTimer: 0,
    attackCooldown: 0,
    knockedOutTimer: 0,
    lungeTimer: 0,
    lungeTargetId: null,
    bagSlots: Array.from({ length: spec.bagCapacity }, () => null),
    sheared: animal.sheared,
    shearedDay: animal.shearedDay,
    eggTimer: animal.kind === 'chicken' ? 28 : 0,
    collarColor,
  };
}

export interface ActivePetBonuses {
  moveSpeedMult: number;
  passiveRegen: number;
  pickupRadiusMult: number;
  lightRadius: number;
  lightX: number;
  lightY: number;
}

export function computeActivePetBonuses(
  pets: readonly PetEntity[],
  activeZone: ActiveZone,
): ActivePetBonuses {
  let speedBonus = 0;
  let passiveRegen = 0;
  let pickupBoost = 0;
  let lightRadius = 0;
  let lightX = 0;
  let lightY = 0;

  for (const pet of pets) {
    if (pet.mode !== 'active' || pet.zone !== activeZone || pet.knockedOutTimer > 0) continue;
    const spec = PET_SPECS[pet.kind];
    if (spec.moveSpeedAura > 0) speedBonus += spec.moveSpeedAura;
    if (spec.passiveHealPerSec > 0) passiveRegen += spec.passiveHealPerSec;
    if (pet.kind === 'rabbit') pickupBoost += 0.2;
    if (spec.lightRadius > lightRadius) {
      lightRadius = spec.lightRadius;
      lightX = pet.x;
      lightY = pet.y;
    }
  }

  return {
    moveSpeedMult: 1 + Math.min(0.25, speedBonus),
    passiveRegen,
    pickupRadiusMult: 1 + Math.min(0.45, pickupBoost),
    lightRadius,
    lightX,
    lightY,
  };
}

export function findBestPetTargetMonster(
  pet: PetEntity,
  monsters: readonly MonsterEntity[],
  anchorX: number,
  anchorY: number,
  maxRadius: number,
): MonsterEntity | null {
  const spec = PET_SPECS[pet.kind];
  if (spec.attackDamage <= 0 || pet.knockedOutTimer > 0) return null;
  let best: MonsterEntity | null = null;
  let bestScore = Infinity;

  for (const m of monsters) {
    if (!m.active || m.dyingTimer > 0 || m.hp <= 0) continue;
    const distToAnchor = Math.hypot(m.x - anchorX, m.y - anchorY);
    if (distToAnchor > maxRadius) continue;
    const distToPet = Math.hypot(m.x - pet.x, m.y - pet.y);
    const score = distToPet + distToAnchor * 0.35;
    if (score < bestScore) {
      bestScore = score;
      best = m;
    }
  }
  return best;
}

export function findBestPetTargetDrop(
  pet: PetEntity,
  drops: readonly WorldDrop[],
  playerX: number,
  playerY: number,
  maxRadius: number,
): WorldDrop | null {
  const spec = PET_SPECS[pet.kind];
  if (spec.pickupRadius <= 0 || pet.mode !== 'active' || pet.knockedOutTimer > 0) return null;
  let best: WorldDrop | null = null;
  let bestDist = maxRadius;

  for (const d of drops) {
    if (!d.active || d.age < d.pickupDelay) continue;
    const distToPlayer = Math.hypot(d.x - playerX, d.y - playerY);
    if (distToPlayer > maxRadius) continue;
    const distToPet = Math.hypot(d.x - pet.x, d.y - pet.y);
    if (distToPet < bestDist) {
      bestDist = distToPet;
      best = d;
    }
  }
  return best;
}

export function buildHudPetSummaries(pets: readonly PetEntity[]): HudPetSummary[] {
  return pets.map((pet) => {
    const spec = PET_SPECS[pet.kind];
    return {
      id: pet.id,
      kind: pet.kind,
      name: pet.name,
      role: spec.role,
      roleLabel: spec.roleLabel,
      abilitySummary: spec.abilitySummary,
      hp: Math.ceil(pet.hp),
      maxHp: pet.maxHp,
      mode: pet.mode,
      zone: pet.zone,
      knockedOut: pet.knockedOutTimer > 0,
      bagSlots: pet.bagSlots.map((s) => (s ? { ...s } : null)),
      collarColor: pet.collarColor,
      canShear: pet.kind === 'sheep' && !pet.sheared,
    };
  });
}
