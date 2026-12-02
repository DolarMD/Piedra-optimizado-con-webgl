import { ACCESSORY_SIZE, EQUIPMENT_SLOT_ORDER, ITEM_DEFINITIONS, resolveEquipmentVisuals } from './items';
import type { EquipmentVisuals, InventorySlot, ItemId } from './types';

export type HudControlId = 'joystick' | 'hotbar' | 'actionBtn' | 'interactBtn' | 'dashBtn';

export type BodyBuild = 'standard' | 'athletic' | 'compact';
export type BaseOutfitStyle = 'tunic' | 'overalls' | 'vest' | 'simple';
export type HairStyle = 'short' | 'long' | 'ponytail' | 'curly' | 'spiky' | 'bob' | 'mohawk' | 'bald';
export type EyeStyle = 'classic' | 'round' | 'sharp' | 'happy';
export type FacialHairStyle = 'none' | 'stubble' | 'mustache' | 'goatee' | 'full_beard';
export type FaceDetailStyle = 'none' | 'freckles' | 'blush' | 'scar';
export type StarterHatStyle = 'none' | 'straw' | 'cap' | 'bandana';

export interface CharacterStarterGear {
  head: ItemId | null;
  chest: ItemId | null;
  boots: ItemId | null;
  cape: ItemId | null;
  accessories: ItemId[];
}

export interface CharacterAppearance {
  hatColor: string;
  hatBandColor: string;
  shirtColor: string;
  skinColor: string;
  eyeStyle: EyeStyle;
  eyeColor: string;
  hairStyle: HairStyle;
  hairColor: string;
  facialHair: FacialHairStyle;
  faceDetail: FaceDetailStyle;
  bodyBuild: BodyBuild;
  baseOutfitStyle: BaseOutfitStyle;
  pantsColor: string;
  bootColor: string;
  starterHat: StarterHatStyle;
}

export interface CharacterProfile {
  id: string;
  name: string;
  title: string;
  createdAt: number;
  appearance: CharacterAppearance;
  starterGear: CharacterStarterGear;
}

export interface WorldProfile {
  id: string;
  name: string;
  seed: number;
  presetLabel: string;
  createdAt: number;
  lastPlayedAt: number;
  dayNumber: number;
}

export interface ProfilesState {
  characters: CharacterProfile[];
  selectedCharacterId: string;
  worlds: WorldProfile[];
  selectedWorldId: string;
}

export interface ControlWidgetLayout {
  x: number;
  y: number;
  scale: number;
  opacity: number;
}

export interface GameSettings {
  soundEnabled: boolean;
  soundVolume: number;
  showTouchControls: boolean;
  controlsLayoutVersion?: number;
  controls: Record<HudControlId, ControlWidgetLayout>;
}

export const PROFILES_STORAGE_KEY = 'pradera_serena_profiles_v1';
export const SETTINGS_STORAGE_KEY = 'pradera_serena_settings_v1';
export const DEFAULT_PROFILE_WORLD_SEED = 424242;
export const MAX_CHARACTER_SLOTS = 6;

export const HUD_CONTROL_LABELS: Record<HudControlId, string> = {
  joystick: 'Joystick',
  hotbar: 'Barra rápida',
  interactBtn: 'Interactuar',
  dashBtn: 'Esquiva (Dash)',
  actionBtn: 'Botón Usar',
};

export const SKIN_TONES: Array<{ label: string; hex: string }> = [
  { label: 'Porcelana', hex: '#fde0c8' },
  { label: 'Durazno', hex: '#f5cfa0' },
  { label: 'Trigueño', hex: '#e2b282' },
  { label: 'Oliva', hex: '#d4a373' },
  { label: 'Canela', hex: '#b97d50' },
  { label: 'Caramelo', hex: '#995f39' },
  { label: 'Cacao', hex: '#734427' },
  { label: 'Ébano', hex: '#4f2c19' },
];

export const EYE_COLORS: Array<{ label: string; hex: string }> = [
  { label: 'Carbón', hex: '#24160c' },
  { label: 'Avellana', hex: '#6e4223' },
  { label: 'Ámbar', hex: '#c77c26' },
  { label: 'Esmeralda', hex: '#348a4f' },
  { label: 'Zafiro', hex: '#2f6db3' },
  { label: 'Celeste', hex: '#52a7d4' },
  { label: 'Violeta', hex: '#7c4da8' },
  { label: 'Rubí', hex: '#b33b42' },
];

export const HAIR_COLORS: Array<{ label: string; hex: string }> = [
  { label: 'Castaño', hex: '#573620' },
  { label: 'Negro', hex: '#221c1d' },
  { label: 'Chocolate', hex: '#3d2518' },
  { label: 'Rubio', hex: '#e0b853' },
  { label: 'Miel', hex: '#b87f35' },
  { label: 'Pelirrojo', hex: '#bd4d2a' },
  { label: 'Plata', hex: '#bfc7d1' },
  { label: 'Blanco', hex: '#eef2f5' },
  { label: 'Musgo', hex: '#3d824b' },
  { label: 'Índigo', hex: '#39559e' },
  { label: 'Rosa', hex: '#c95f89' },
  { label: 'Lavanda', hex: '#8865ba' },
];

export const SHIRT_COLORS: Array<{ label: string; hex: string }> = [
  { label: 'Cobalto', hex: '#3d6ea6' },
  { label: 'Bosque', hex: '#3e7d47' },
  { label: 'Terracota', hex: '#b34b3b' },
  { label: 'Mostaza', hex: '#cc9135' },
  { label: 'Ciruela', hex: '#73448a' },
  { label: 'Turquesa', hex: '#358a8a' },
  { label: 'Lino', hex: '#d9ccb2' },
  { label: 'Pizarra', hex: '#49525e' },
  { label: 'Coral', hex: '#d16856' },
  { label: 'Olivo', hex: '#6c7a3b' },
];

export const PANTS_COLORS: Array<{ label: string; hex: string }> = [
  { label: 'Índigo', hex: '#3a4a63' },
  { label: 'Tierra', hex: '#5e432c' },
  { label: 'Carbón', hex: '#2f343b' },
  { label: 'Musgo', hex: '#3d573a' },
  { label: 'Arena', hex: '#9e845c' },
  { label: 'Borgoña', hex: '#693239' },
  { label: 'Gris', hex: '#6e7680' },
  { label: 'Ocre', hex: '#8a5d2e' },
];

export const BOOT_COLORS: Array<{ label: string; hex: string }> = [
  { label: 'Cuero', hex: '#54321c' },
  { label: 'Roble', hex: '#784828' },
  { label: 'Negro', hex: '#282529' },
  { label: 'Arena', hex: '#9c784c' },
  { label: 'Rojizo', hex: '#75332a' },
  { label: 'Musgo', hex: '#3c5238' },
];

export const HAT_COLORS: Array<{ label: string; hex: string }> = [
  { label: 'Paja', hex: '#ebd078' },
  { label: 'Cuero', hex: '#9c5f34' },
  { label: 'Bosque', hex: '#437a45' },
  { label: 'Cobalto', hex: '#3e6699' },
  { label: 'Carmesí', hex: '#a63c3c' },
  { label: 'Lino', hex: '#e0d6bc' },
  { label: 'Carbón', hex: '#3a3f47' },
  { label: 'Ciruela', hex: '#704585' },
];

export const HAT_BAND_COLORS: Array<{ label: string; hex: string }> = [
  { label: 'Terracota', hex: '#a64d36' },
  { label: 'Dorado', hex: '#e0a938' },
  { label: 'Esmeralda', hex: '#3c8549' },
  { label: 'Marino', hex: '#2e4e7a' },
  { label: 'Cuero', hex: '#573520' },
  { label: 'Crema', hex: '#ede2c7' },
];

export const HAIR_STYLES: Array<{ id: HairStyle; label: string }> = [
  { id: 'short', label: 'Corto' },
  { id: 'long', label: 'Largo' },
  { id: 'ponytail', label: 'Coleta' },
  { id: 'curly', label: 'Rizado' },
  { id: 'spiky', label: 'Puntas' },
  { id: 'bob', label: 'Melena' },
  { id: 'mohawk', label: 'Cresta' },
  { id: 'bald', label: 'Calvo' },
];

export const EYE_STYLES: Array<{ id: EyeStyle; label: string }> = [
  { id: 'classic', label: 'Clásicos' },
  { id: 'round', label: 'Grandes' },
  { id: 'sharp', label: 'Decididos' },
  { id: 'happy', label: 'Alegres' },
];

export const FACIAL_HAIR_STYLES: Array<{ id: FacialHairStyle; label: string }> = [
  { id: 'none', label: 'Sin vello' },
  { id: 'stubble', label: 'Sombra' },
  { id: 'mustache', label: 'Bigote' },
  { id: 'goatee', label: 'Perilla' },
  { id: 'full_beard', label: 'Barba' },
];

export const FACE_DETAIL_STYLES: Array<{ id: FaceDetailStyle; label: string }> = [
  { id: 'none', label: 'Ninguno' },
  { id: 'freckles', label: 'Pecas' },
  { id: 'blush', label: 'Rubor' },
  { id: 'scar', label: 'Cicatriz' },
];

export const BODY_BUILDS: Array<{ id: BodyBuild; label: string }> = [
  { id: 'compact', label: 'Ligero' },
  { id: 'standard', label: 'Estándar' },
  { id: 'athletic', label: 'Robusto' },
];

export const BASE_OUTFIT_STYLES: Array<{ id: BaseOutfitStyle; label: string }> = [
  { id: 'tunic', label: 'Túnica' },
  { id: 'overalls', label: 'Peto' },
  { id: 'vest', label: 'Chaleco' },
  { id: 'simple', label: 'Sencillo' },
];

export const STARTER_HAT_STYLES: Array<{ id: StarterHatStyle; label: string }> = [
  { id: 'none', label: 'Sin gorro' },
  { id: 'straw', label: 'Sombrero' },
  { id: 'cap', label: 'Gorra' },
  { id: 'bandana', label: 'Pañuelo' },
];

export const CHARACTER_TITLES: string[] = [
  'Aventurero del Alba',
  'Explorador de Pradera',
  'Minero Intrépido',
  'Guardián del Bosque',
  'Granjero Sereno',
  'Artesano Errante',
];

const VALID_EYE_STYLES = new Set<EyeStyle>(EYE_STYLES.map((s) => s.id));
const VALID_HAIR_STYLES = new Set<HairStyle>(HAIR_STYLES.map((s) => s.id));
const VALID_FACIAL_HAIR = new Set<FacialHairStyle>(FACIAL_HAIR_STYLES.map((s) => s.id));
const VALID_FACE_DETAILS = new Set<FaceDetailStyle>(FACE_DETAIL_STYLES.map((s) => s.id));
const VALID_BODY_BUILDS = new Set<BodyBuild>(BODY_BUILDS.map((s) => s.id));
const VALID_OUTFIT_STYLES = new Set<BaseOutfitStyle>(BASE_OUTFIT_STYLES.map((s) => s.id));
const VALID_STARTER_HATS = new Set<StarterHatStyle>(STARTER_HAT_STYLES.map((s) => s.id));

function safeHex(val: unknown, fallback: string): string {
  if (typeof val === 'string' && /^#[0-9a-fA-F]{6}$/.test(val.trim())) {
    return val.trim();
  }
  return fallback;
}

export function createDefaultAppearance(): CharacterAppearance {
  return {
    hatColor: '#ebd078',
    hatBandColor: '#a64d36',
    shirtColor: '#3d6ea6',
    skinColor: '#f5cfa0',
    eyeStyle: 'classic',
    eyeColor: '#24160c',
    hairStyle: 'short',
    hairColor: '#573620',
    facialHair: 'none',
    faceDetail: 'none',
    bodyBuild: 'standard',
    baseOutfitStyle: 'tunic',
    pantsColor: '#3a4a63',
    bootColor: '#54321c',
    starterHat: 'straw',
  };
}

export function normalizeCharacterAppearance(raw?: Partial<CharacterAppearance> | null): CharacterAppearance {
  const def = createDefaultAppearance();
  if (!raw) return def;
  return {
    hatColor: safeHex(raw.hatColor, def.hatColor),
    hatBandColor: safeHex(raw.hatBandColor, def.hatBandColor),
    shirtColor: safeHex(raw.shirtColor, def.shirtColor),
    skinColor: safeHex(raw.skinColor, def.skinColor),
    eyeStyle: VALID_EYE_STYLES.has(raw.eyeStyle as EyeStyle) ? (raw.eyeStyle as EyeStyle) : def.eyeStyle,
    eyeColor: safeHex(raw.eyeColor, def.eyeColor),
    hairStyle: VALID_HAIR_STYLES.has(raw.hairStyle as HairStyle) ? (raw.hairStyle as HairStyle) : def.hairStyle,
    hairColor: safeHex(raw.hairColor, def.hairColor),
    facialHair: VALID_FACIAL_HAIR.has(raw.facialHair as FacialHairStyle)
      ? (raw.facialHair as FacialHairStyle)
      : def.facialHair,
    faceDetail: VALID_FACE_DETAILS.has(raw.faceDetail as FaceDetailStyle)
      ? (raw.faceDetail as FaceDetailStyle)
      : def.faceDetail,
    bodyBuild: VALID_BODY_BUILDS.has(raw.bodyBuild as BodyBuild) ? (raw.bodyBuild as BodyBuild) : def.bodyBuild,
    baseOutfitStyle: VALID_OUTFIT_STYLES.has(raw.baseOutfitStyle as BaseOutfitStyle)
      ? (raw.baseOutfitStyle as BaseOutfitStyle)
      : def.baseOutfitStyle,
    pantsColor: safeHex(raw.pantsColor, def.pantsColor),
    bootColor: safeHex(raw.bootColor, def.bootColor),
    starterHat: VALID_STARTER_HATS.has(raw.starterHat as StarterHatStyle)
      ? (raw.starterHat as StarterHatStyle)
      : def.starterHat,
  };
}

export function randomizeCharacterAppearance(): CharacterAppearance {
  const pick = <T,>(arr: T[]): T => arr[Math.floor(Math.random() * arr.length)];
  return {
    skinColor: pick(SKIN_TONES).hex,
    eyeStyle: pick(EYE_STYLES).id,
    eyeColor: pick(EYE_COLORS).hex,
    hairStyle: pick(HAIR_STYLES).id,
    hairColor: pick(HAIR_COLORS).hex,
    facialHair: Math.random() < 0.38 ? pick(FACIAL_HAIR_STYLES).id : 'none',
    faceDetail: Math.random() < 0.42 ? pick(FACE_DETAIL_STYLES).id : 'none',
    bodyBuild: pick(BODY_BUILDS).id,
    baseOutfitStyle: pick(BASE_OUTFIT_STYLES).id,
    shirtColor: pick(SHIRT_COLORS).hex,
    pantsColor: pick(PANTS_COLORS).hex,
    bootColor: pick(BOOT_COLORS).hex,
    starterHat: Math.random() < 0.45 ? pick(STARTER_HAT_STYLES).id : 'none',
    hatColor: pick(HAT_COLORS).hex,
    hatBandColor: pick(HAT_BAND_COLORS).hex,
  };
}

export function createDefaultStarterGear(): CharacterStarterGear {
  return {
    head: null,
    chest: null,
    boots: null,
    cape: null,
    accessories: [],
  };
}

function sanitizeClothingItemId(raw: unknown, expectedSlot: 'head' | 'chest' | 'boots' | 'cape'): ItemId | null {
  if (typeof raw !== 'string' || !(raw in ITEM_DEFINITIONS)) return null;
  const def = ITEM_DEFINITIONS[raw as ItemId];
  if (def.category !== 'clothing' || def.equipSlot !== expectedSlot) return null;
  return def.id;
}

export function normalizeCharacterStarterGear(
  raw?: Partial<CharacterStarterGear> | null,
): CharacterStarterGear {
  if (!raw || typeof raw !== 'object') return createDefaultStarterGear();
  const accessories: ItemId[] = [];
  const seenAcc = new Set<ItemId>();
  if (Array.isArray(raw.accessories)) {
    for (const id of raw.accessories) {
      if (typeof id !== 'string' || !(id in ITEM_DEFINITIONS)) continue;
      const def = ITEM_DEFINITIONS[id as ItemId];
      if (def.category !== 'accessory' || seenAcc.has(def.id)) continue;
      seenAcc.add(def.id);
      accessories.push(def.id);
      if (accessories.length >= ACCESSORY_SIZE) break;
    }
  }
  return {
    head: sanitizeClothingItemId(raw.head, 'head'),
    chest: sanitizeClothingItemId(raw.chest, 'chest'),
    boots: sanitizeClothingItemId(raw.boots, 'boots'),
    cape: sanitizeClothingItemId(raw.cape, 'cape'),
    accessories,
  };
}

export function isStarterGearEmpty(gear?: Partial<CharacterStarterGear> | null): boolean {
  const norm = normalizeCharacterStarterGear(gear);
  return !norm.head && !norm.chest && !norm.boots && !norm.cape && norm.accessories.length === 0;
}

export function getStarterGearSignature(gear?: Partial<CharacterStarterGear> | null): string {
  const norm = normalizeCharacterStarterGear(gear);
  return JSON.stringify(norm);
}

export function starterGearToSlots(gear?: Partial<CharacterStarterGear> | null): {
  equipment: Array<InventorySlot | null>;
  accessories: Array<InventorySlot | null>;
} {
  const norm = normalizeCharacterStarterGear(gear);
  const equipment = EQUIPMENT_SLOT_ORDER.map((slotKind) => {
    const id = norm[slotKind];
    return id ? { itemId: id, count: 1 } : null;
  });
  const accessories = Array.from({ length: ACCESSORY_SIZE }, (_, idx) => {
    const id = norm.accessories[idx];
    return id ? { itemId: id, count: 1 } : null;
  });
  return { equipment, accessories };
}

export function resolveStarterGearVisuals(
  gear?: Partial<CharacterStarterGear> | null,
  backpackUnlocked = false,
): EquipmentVisuals {
  const { equipment, accessories } = starterGearToSlots(gear);
  return resolveEquipmentVisuals(equipment, accessories, backpackUnlocked);
}

export function createDefaultCharacter(): CharacterProfile {
  return {
    id: 'char-1',
    name: 'Explorador',
    title: 'Aventurero del Alba',
    createdAt: 1,
    appearance: createDefaultAppearance(),
    starterGear: createDefaultStarterGear(),
  };
}

export function createDefaultWorld(seed = DEFAULT_PROFILE_WORLD_SEED): WorldProfile {
  return {
    id: 'world-default',
    name: 'Pradera Serena',
    seed,
    presetLabel: 'Mundo Predeterminado',
    createdAt: 1,
    lastPlayedAt: 1,
    dayNumber: 1,
  };
}

export function createDefaultProfilesState(): ProfilesState {
  const starterChar = createDefaultCharacter();
  const starterWorld = createDefaultWorld();
  return {
    characters: [starterChar],
    selectedCharacterId: starterChar.id,
    worlds: [starterWorld],
    selectedWorldId: starterWorld.id,
  };
}

export function getWorldSaveStorageKey(worldId: string): string {
  return `pradera_serena_world_${worldId}`;
}

export function createDefaultControlLayouts(): Record<HudControlId, ControlWidgetLayout> {
  return {
    joystick: { x: 40, y: -48, scale: 1.45, opacity: 1 },
    hotbar: { x: 20, y: 0, scale: 1, opacity: 1 },
    interactBtn: { x: -70, y: -9, scale: 0.85, opacity: 1 },
    dashBtn: { x: -30, y: -9, scale: 0.85, opacity: 1 },
    actionBtn: { x: -84, y: -38, scale: 1.25, opacity: 1 },
  };
}

export function createDefaultSettings(): GameSettings {
  return {
    soundEnabled: true,
    soundVolume: 0.85,
    showTouchControls: true,
    controlsLayoutVersion: 2,
    controls: createDefaultControlLayouts(),
  };
}

export function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

export function clampWidgetLayout(raw: Partial<ControlWidgetLayout> | undefined): ControlWidgetLayout {
  const x = typeof raw?.x === 'number' && Number.isFinite(raw.x) ? Math.round(clamp(raw.x, -360, 360)) : 0;
  const y = typeof raw?.y === 'number' && Number.isFinite(raw.y) ? Math.round(clamp(raw.y, -300, 180)) : 0;
  const scale =
    typeof raw?.scale === 'number' && Number.isFinite(raw.scale)
      ? Math.round(clamp(raw.scale, 0.65, 1.6) * 100) / 100
      : 1;
  const opacity =
    typeof raw?.opacity === 'number' && Number.isFinite(raw.opacity)
      ? Math.round(clamp(raw.opacity, 0.35, 1) * 100) / 100
      : 1;
  return { x, y, scale, opacity };
}

export function parseProfilesState(raw: string | null): ProfilesState {
  const fallback = createDefaultProfilesState();
  if (!raw) return fallback;
  try {
    const data = JSON.parse(raw) as Partial<ProfilesState>;
    const characters = Array.isArray(data.characters)
      ? data.characters
          .filter((c): c is CharacterProfile => Boolean(c && typeof c.id === 'string' && typeof c.name === 'string'))
          .slice(0, MAX_CHARACTER_SLOTS)
          .map((c) => ({
            id: c.id,
            name: c.name.trim().slice(0, 24) || 'Explorador',
            title: typeof c.title === 'string' && c.title.trim() ? c.title.trim().slice(0, 32) : 'Aventurero',
            createdAt: typeof c.createdAt === 'number' ? c.createdAt : 1,
            appearance: normalizeCharacterAppearance(c.appearance),
            starterGear: normalizeCharacterStarterGear(c.starterGear),
          }))
      : [];
    const safeCharacters = characters.length > 0 ? characters : fallback.characters;
    const selectedCharacterId = safeCharacters.some((c) => c.id === data.selectedCharacterId)
      ? data.selectedCharacterId!
      : safeCharacters[0].id;

    const worlds = Array.isArray(data.worlds)
      ? data.worlds
          .filter((w): w is WorldProfile => Boolean(w && typeof w.id === 'string' && typeof w.name === 'string'))
          .map((w) => ({
            id: w.id,
            name: w.name.slice(0, 28) || 'Pradera Serena',
            seed: typeof w.seed === 'number' && Number.isFinite(w.seed) ? Math.floor(w.seed) : DEFAULT_PROFILE_WORLD_SEED,
            presetLabel: typeof w.presetLabel === 'string' ? w.presetLabel.slice(0, 32) : 'Mundo Predeterminado',
            createdAt: typeof w.createdAt === 'number' ? w.createdAt : 1,
            lastPlayedAt: typeof w.lastPlayedAt === 'number' ? w.lastPlayedAt : 1,
            dayNumber: typeof w.dayNumber === 'number' && w.dayNumber >= 1 ? Math.floor(w.dayNumber) : 1,
          }))
      : [];
    const safeWorlds = worlds.length > 0 ? worlds : fallback.worlds;
    const selectedWorldId = safeWorlds.some((w) => w.id === data.selectedWorldId)
      ? data.selectedWorldId!
      : safeWorlds[0].id;

    return {
      characters: safeCharacters,
      selectedCharacterId,
      worlds: safeWorlds,
      selectedWorldId,
    };
  } catch {
    return fallback;
  }
}

export function serializeProfilesState(state: ProfilesState): string {
  return JSON.stringify(state);
}

export function addCharacterProfile(
  state: ProfilesState,
  name: string,
  appearance?: Partial<CharacterAppearance>,
  title?: string,
  starterGear?: Partial<CharacterStarterGear>,
): ProfilesState {
  if (state.characters.length >= MAX_CHARACTER_SLOTS) {
    return state;
  }
  const cleanName = name.trim().slice(0, 24) || `Aventurero ${state.characters.length + 1}`;
  const cleanTitle = (title ?? 'Aventurero').trim().slice(0, 32) || 'Aventurero';
  const id = `char-${Date.now()}-${Math.floor(Math.random() * 10000)}`;
  const nextChar: CharacterProfile = {
    id,
    name: cleanName,
    title: cleanTitle,
    createdAt: Date.now(),
    appearance: normalizeCharacterAppearance(appearance),
    starterGear: normalizeCharacterStarterGear(starterGear),
  };
  return {
    ...state,
    characters: [...state.characters, nextChar],
    selectedCharacterId: nextChar.id,
  };
}

export function updateCharacterProfile(
  state: ProfilesState,
  characterId: string,
  updates: {
    name?: string;
    title?: string;
    appearance?: Partial<CharacterAppearance>;
    starterGear?: Partial<CharacterStarterGear>;
  },
): ProfilesState {
  let updated = false;
  const characters = state.characters.map((c) => {
    if (c.id !== characterId) return c;
    updated = true;
    return {
      ...c,
      name: updates.name !== undefined ? updates.name.trim().slice(0, 24) || c.name : c.name,
      title: updates.title !== undefined ? updates.title.trim().slice(0, 32) || 'Aventurero' : c.title,
      appearance: updates.appearance
        ? normalizeCharacterAppearance({ ...c.appearance, ...updates.appearance })
        : c.appearance,
      starterGear: updates.starterGear
        ? normalizeCharacterStarterGear({ ...c.starterGear, ...updates.starterGear })
        : c.starterGear,
    };
  });
  return updated ? { ...state, characters } : state;
}

export function deleteCharacterProfile(state: ProfilesState, characterId: string): ProfilesState {
  if (state.characters.length <= 1) {
    return state;
  }
  const remaining = state.characters.filter((c) => c.id !== characterId);
  if (remaining.length === state.characters.length || remaining.length === 0) {
    return state;
  }
  const selectedStillExists = remaining.some((c) => c.id === state.selectedCharacterId);
  return {
    ...state,
    characters: remaining,
    selectedCharacterId: selectedStillExists ? state.selectedCharacterId : remaining[0].id,
  };
}

export function addWorldProfile(
  state: ProfilesState,
  name: string,
  seed = Math.floor(100000 + Math.random() * 899999),
): ProfilesState {
  const id = `world-${state.worlds.length + 1}-${Math.abs(seed) % 100000}`;
  const nextWorld: WorldProfile = {
    id,
    name: name.trim().slice(0, 28) || `Mundo ${state.worlds.length + 1}`,
    seed,
    presetLabel: 'Supervivencia Estándar',
    createdAt: Date.now(),
    lastPlayedAt: Date.now(),
    dayNumber: 1,
  };
  return {
    ...state,
    worlds: [...state.worlds, nextWorld],
    selectedWorldId: nextWorld.id,
  };
}

function isLegacyZeroControlLayout(raw: Partial<ControlWidgetLayout> | undefined): boolean {
  if (!raw) return true;
  const x = typeof raw.x === 'number' ? raw.x : 0;
  const y = typeof raw.y === 'number' ? raw.y : 0;
  const scale = typeof raw.scale === 'number' ? raw.scale : 1;
  const opacity = typeof raw.opacity === 'number' ? raw.opacity : 1;
  return x === 0 && y === 0 && scale === 1 && opacity === 1;
}

export function parseGameSettings(raw: string | null): GameSettings {
  const fallback = createDefaultSettings();
  if (!raw) return fallback;
  try {
    const data = JSON.parse(raw) as Partial<GameSettings>;
    const defaults = createDefaultControlLayouts();
    const rawControls = (data.controls ?? {}) as Partial<Record<HudControlId, Partial<ControlWidgetLayout>>>;
    const isLegacyUntouchedDefaults =
      data.controlsLayoutVersion !== 2 &&
      isLegacyZeroControlLayout(rawControls.joystick) &&
      isLegacyZeroControlLayout(rawControls.hotbar) &&
      isLegacyZeroControlLayout(rawControls.interactBtn) &&
      isLegacyZeroControlLayout(rawControls.dashBtn) &&
      isLegacyZeroControlLayout(rawControls.actionBtn);
    return {
      soundEnabled: typeof data.soundEnabled === 'boolean' ? data.soundEnabled : fallback.soundEnabled,
      soundVolume:
        typeof data.soundVolume === 'number' && Number.isFinite(data.soundVolume)
          ? Math.round(clamp(data.soundVolume, 0, 1) * 100) / 100
          : fallback.soundVolume,
      showTouchControls:
        typeof data.showTouchControls === 'boolean' ? data.showTouchControls : fallback.showTouchControls,
      controlsLayoutVersion: 2,
      controls: isLegacyUntouchedDefaults
        ? defaults
        : {
            joystick: clampWidgetLayout(rawControls.joystick ?? defaults.joystick),
            hotbar: clampWidgetLayout(rawControls.hotbar ?? defaults.hotbar),
            interactBtn: clampWidgetLayout(rawControls.interactBtn ?? defaults.interactBtn),
            dashBtn: clampWidgetLayout(rawControls.dashBtn ?? defaults.dashBtn),
            actionBtn: clampWidgetLayout(rawControls.actionBtn ?? defaults.actionBtn),
          },
    };
  } catch {
    return fallback;
  }
}

export function serializeGameSettings(settings: GameSettings): string {
  return JSON.stringify(settings);
}

export function resetControlLayouts(settings: GameSettings): GameSettings {
  return {
    ...settings,
    controlsLayoutVersion: 2,
    controls: createDefaultControlLayouts(),
  };
}
