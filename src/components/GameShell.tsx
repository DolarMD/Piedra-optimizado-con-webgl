import { useCallback, useEffect, useRef, useState } from 'react';
import { CozyAudioEngine } from '../game/audio';
import {
  ITEM_DEFINITIONS,
  getStructureFootprint,
  isGateStructureKind,
  isStructureRotatable,
} from '../game/items';
import { countTotalArrows } from '../game/batch3Systems';
import { PrimordialStoneModal } from './PrimordialStoneModal';
import { RENDER_SCALE } from '../game/renderer';
import { PixiGameRenderer } from '../game/render/pixiApp';
import {
  type GameSimulation,
  type InteractResult,
  type FurnaceModalArea,
  type PetBagArea,
  SAVE_STORAGE_KEY,
  applyCharacterProfileToSimulation,
  canTapInteractPoint,
  clearBuildGuide,
  collectFurnaceOutput,
  commitBuildGuide,
  computeGuideLineTiles,
  createSimulation,
  dropChestSlotToWorld,
  dropFurnaceSlotToWorld,
  dropInventorySlotToWorld,
  dropPetBagSlotToWorld,
  equipAccessoryFromSlot,
  equipBackpackFromSlot,
  equipGearFromSlot,
  feedPetFromInventory,
  getActionTargetPreview,
  getHudSnapshot,
  interactAtPoint,
  interactAtTile,
  performInteract,
  quickMoveChestSlot,
  quickMovePetBagSlot,
  quickMoveToFurnace,
  releasePet,
  renamePet,
  resetSurvivalWorld,
  respawnPlayerAtCamp,
  rotatePlacementOrNearby,
  selectHotbarSlot,
  serializeSurvivalData,
  setPetMode,
  shearSheepPet,
  stepFurnaces,
  stepSimulation,
  swapChestSlot,
  swapFurnaceSlot,
  swapPetBagSlot,
  swapSlots,
  toggleBuildMode,
  toggleSmartCursor,
  toggleWheelbarrowAttachment,
  trashChestSlot,
  trashFurnaceSlot,
  trashInventorySlot,
  trashPetBagSlot,
  tryConsumeFoodFromSlot,
  tryCraftById,
  unequipAccessorySlot,
  unequipBackpack,
  unequipGearSlot,
} from '../game/simulation';
import {
  type CharacterAppearance,
  type CharacterStarterGear,
  type GameSettings,
  PROFILES_STORAGE_KEY,
  type ProfilesState,
  SETTINGS_STORAGE_KEY,
  addCharacterProfile,
  deleteCharacterProfile,
  getWorldSaveStorageKey,
  parseGameSettings,
  parseProfilesState,
  serializeGameSettings,
  serializeProfilesState,
  updateCharacterProfile,
} from '../game/profiles';
import {
  computeActionButtonAimAngle,
  computeFloatingAnchorOffset,
  computeVirtualJoystickVector,
} from '../game/touchControls';
import type { GameScreenState, HudSnapshot, InputState, ItemId } from '../game/types';
import { TILE_SIZE, WORLD_HEIGHT, WORLD_WIDTH, tileKey } from '../game/world';
import { CharacterCreatorModal } from './CharacterCreatorModal';
import { ChestModal, type ChestModalArea } from './ChestModal';
import { ControlCustomizerOverlay } from './ControlCustomizerOverlay';
import { FurnaceModal } from './FurnaceModal';
import { GuideModal } from './GuideModal';
import { InventoryModal, type CraftTab, type SlotArea } from './InventoryModal';
import { PetModal } from './PetModal';
import { TechBookModal } from './TechBookModal';
import { WorkbenchModal } from './WorkbenchModal';
import {
  CharacterSelectModal,
  SettingsModal,
  WorldSelectModal,
} from './MenuOverlays';
import { GameHud } from './hud/GameHud';
import { TitleEmblemSvg } from './PixelIcons';

type TitleMenuView = 'main' | 'character' | 'character_creator' | 'world' | 'settings' | 'controls_editor';
type PauseSubView = 'none' | 'settings' | 'controls_editor';

function readStorageItem(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeStorageItem(key: string, raw: string): void {
  try {
    window.localStorage.setItem(key, raw);
  } catch {
    // Ignore storage quota errors
  }
}

function readWorldSaveRaw(worldId: string): string | null {
  const key = getWorldSaveStorageKey(worldId);
  const direct = readStorageItem(key);
  if (direct !== null) return direct;
  if (worldId === 'world-default') {
    return readStorageItem(SAVE_STORAGE_KEY);
  }
  return null;
}

function writeWorldSaveRaw(worldId: string, raw: string): void {
  writeStorageItem(getWorldSaveStorageKey(worldId), raw);
  if (worldId === 'world-default') {
    writeStorageItem(SAVE_STORAGE_KEY, raw);
  }
}

function slotsChanged(a: HudSnapshot['hotbar'] | null, b: HudSnapshot['hotbar'] | null): boolean {
  if (Boolean(a) !== Boolean(b)) return true;
  if (!a || !b) return false;
  if (a.length !== b.length) return true;
  for (let i = 0; i < a.length; i++) {
    const sa = a[i];
    const sb = b[i];
    if ((sa?.itemId ?? null) !== (sb?.itemId ?? null) || (sa?.count ?? 0) !== (sb?.count ?? 0)) {
      return true;
    }
  }
  return false;
}

function hudChanged(a: HudSnapshot, b: HudSnapshot): boolean {
  if (
    a.hp !== b.hp ||
    a.maxHp !== b.maxHp ||
    a.hunger !== b.hunger ||
    a.mana !== b.mana ||
    a.maxMana !== b.maxMana ||
    a.dayNumber !== b.dayNumber ||
    a.dayPhaseLabel !== b.dayPhaseLabel ||
    a.weather !== b.weather ||
    a.biomeLabel !== b.biomeLabel ||
    a.activeZone !== b.activeZone ||
    a.mineFloor !== b.mineFloor ||
    a.activeHotbarIndex !== b.activeHotbarIndex ||
    a.selectedItemId !== b.selectedItemId ||
    a.nearWorkbench !== b.nearWorkbench ||
    a.nearCampfire !== b.nearCampfire ||
    a.nearFurnace !== b.nearFurnace ||
    a.nearAnvil !== b.nearAnvil ||
    a.nearAlchemyTable !== b.nearAlchemyTable ||
    a.nearLoom !== b.nearLoom ||
    a.nearArcaneTable !== b.nearArcaneTable ||
    a.nearWater !== b.nearWater ||
    a.nearInteractable !== b.nearInteractable ||
    (a.interactTarget?.kind ?? null) !== (b.interactTarget?.kind ?? null) ||
    (a.interactTarget?.label ?? null) !== (b.interactTarget?.label ?? null) ||
    a.openChestKey !== b.openChestKey ||
    a.openFurnaceKey !== b.openFurnaceKey ||
    a.openWorkbenchKey !== b.openWorkbenchKey ||
    a.openStationKind !== b.openStationKind ||
    a.openGuideNpcId !== b.openGuideNpcId ||
    a.openPrimordialStoneIndex !== b.openPrimordialStoneIndex ||
    a.brokenPrimordialStoneCount !== b.brokenPrimordialStoneCount ||
    a.readPrimordialStones.length !== b.readPrimordialStones.length ||
    a.openPetId !== b.openPetId ||
    a.maxActivePets !== b.maxActivePets ||
    a.pets.length !== b.pets.length ||
    a.tetherActive !== b.tetherActive ||
    a.tetherLabel !== b.tetherLabel ||
    a.hasAttachedWheelbarrow !== b.hasAttachedWheelbarrow ||
    a.ridingBoat !== b.ridingBoat ||
    a.backpackUnlocked !== b.backpackUnlocked ||
    a.inventoryOpen !== b.inventoryOpen ||
    a.gameOver !== b.gameOver ||
    a.dashActive !== b.dashActive ||
    a.smartCursor !== b.smartCursor ||
    a.buildMode !== b.buildMode ||
    a.placementRotation !== b.placementRotation ||
    a.selectedRotatable !== b.selectedRotatable ||
    a.nearRotatableStructure !== b.nearRotatableStructure ||
    a.buildGuideCount !== b.buildGuideCount ||
    Math.round(a.dashCooldownRatio * 12) !== Math.round(b.dashCooldownRatio * 12) ||
    a.unlockedRecipeIds.length !== b.unlockedRecipeIds.length ||
    a.discoveredItems.length !== b.discoveredItems.length ||
    a.placedStructureKinds.length !== b.placedStructureKinds.length ||
    a.hasFarmPlot !== b.hasFarmPlot ||
    (a.recentRecipeUnlock?.recipeId ?? null) !== (b.recentRecipeUnlock?.recipeId ?? null) ||
    a.bossSummonActive !== b.bossSummonActive ||
    a.firstBossDefeated !== b.firstBossDefeated ||
    (a.activeBoss?.kind ?? null) !== (b.activeBoss?.kind ?? null) ||
    (a.activeBoss?.hp ?? 0) !== (b.activeBoss?.hp ?? 0) ||
    (a.activeBoss?.maxHp ?? 0) !== (b.activeBoss?.maxHp ?? 0) ||
    (a.activeBoss?.phase ?? 1) !== (b.activeBoss?.phase ?? 1) ||
    (a.activeBoss?.attackCue ?? null) !== (b.activeBoss?.attackCue ?? null)
  ) {
    return true;
  }
  if (Boolean(a.openFurnaceState) !== Boolean(b.openFurnaceState)) return true;
  if (a.openFurnaceState && b.openFurnaceState) {
    const fa = a.openFurnaceState;
    const fb = b.openFurnaceState;
    if (
      (fa.fuel?.itemId ?? null) !== (fb.fuel?.itemId ?? null) ||
      (fa.fuel?.count ?? 0) !== (fb.fuel?.count ?? 0) ||
      (fa.input?.itemId ?? null) !== (fb.input?.itemId ?? null) ||
      (fa.input?.count ?? 0) !== (fb.input?.count ?? 0) ||
      (fa.output?.itemId ?? null) !== (fb.output?.itemId ?? null) ||
      (fa.output?.count ?? 0) !== (fb.output?.count ?? 0) ||
      Math.round(fa.burnTime * 20) !== Math.round(fb.burnTime * 20) ||
      Math.round(fa.smeltProgress * 20) !== Math.round(fb.smeltProgress * 20)
    ) {
      return true;
    }
  }
  for (let i = 0; i < a.pets.length; i++) {
    const pa = a.pets[i];
    const pb = b.pets[i];
    if (
      pa.id !== pb.id ||
      pa.name !== pb.name ||
      pa.hp !== pb.hp ||
      pa.maxHp !== pb.maxHp ||
      pa.mode !== pb.mode ||
      pa.knockedOut !== pb.knockedOut ||
      pa.canShear !== pb.canShear ||
      pa.zone !== pb.zone ||
      slotsChanged(pa.bagSlots, pb.bagSlots)
    ) {
      return true;
    }
  }
  if (a.activeBuffs.length !== b.activeBuffs.length) return true;
  for (let i = 0; i < a.activeBuffs.length; i++) {
    if (
      a.activeBuffs[i].kind !== b.activeBuffs[i].kind ||
      Math.ceil(a.activeBuffs[i].remaining) !== Math.ceil(b.activeBuffs[i].remaining)
    ) {
      return true;
    }
  }
  if (a.objectives.length !== b.objectives.length) return true;
  for (let i = 0; i < a.objectives.length; i++) {
    if (
      a.objectives[i].id !== b.objectives[i].id ||
      a.objectives[i].progress !== b.objectives[i].progress
    ) {
      return true;
    }
  }
  if (slotsChanged(a.hotbar, b.hotbar)) return true;
  if (slotsChanged(a.backpack, b.backpack)) return true;
  if (slotsChanged(a.wheelbarrowSlots, b.wheelbarrowSlots)) return true;
  if (slotsChanged(a.equipment, b.equipment)) return true;
  if (slotsChanged(a.accessories, b.accessories)) return true;
  if (slotsChanged(a.openChestSlots, b.openChestSlots)) return true;
  return false;
}

export function GameShell() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pixiRendererRef = useRef<PixiGameRenderer | null>(null);
  const canvasRenderScaleRef = useRef<number>(RENDER_SCALE);
  const simRef = useRef<GameSimulation | null>(null);
  const audioRef = useRef<CozyAudioEngine | null>(null);

  const initialProfilesRef = useRef<ProfilesState | null>(null);
  if (!initialProfilesRef.current) {
    initialProfilesRef.current = parseProfilesState(
      typeof window !== 'undefined' ? readStorageItem(PROFILES_STORAGE_KEY) : null,
    );
  }
  const initialSettingsRef = useRef<GameSettings | null>(null);
  if (!initialSettingsRef.current) {
    initialSettingsRef.current = parseGameSettings(
      typeof window !== 'undefined' ? readStorageItem(SETTINGS_STORAGE_KEY) : null,
    );
  }

  const [profiles, setProfiles] = useState<ProfilesState>(() => initialProfilesRef.current!);
  const profilesRef = useRef<ProfilesState>(profiles);
  profilesRef.current = profiles;

  const [settings, setSettings] = useState<GameSettings>(() => initialSettingsRef.current!);
  const settingsRef = useRef<GameSettings>(settings);
  settingsRef.current = settings;

  const activeWorldIdRef = useRef<string>(initialProfilesRef.current.selectedWorldId);
  const urlOverrideRef = useRef<boolean>(false);

  if (!simRef.current) {
    const params = typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null;
    const seedParam = params?.get('seed');
    const hasSeedOverride = seedParam !== null && seedParam !== '' && Number.isFinite(Number(seedParam));
    const activeWorld =
      initialProfilesRef.current.worlds.find((w) => w.id === initialProfilesRef.current!.selectedWorldId) ??
      initialProfilesRef.current.worlds[0];
    const seedOverride = hasSeedOverride ? Number(seedParam) : activeWorld?.seed;
    const savedRaw =
      typeof window !== 'undefined' && !hasSeedOverride ? readWorldSaveRaw(activeWorld.id) : null;
    const sim = createSimulation(savedRaw, seedOverride);
    if (params) {
      const spawnParam = params.get('spawn');
      if (spawnParam) {
        urlOverrideRef.current = true;
        const [txStr, tyStr] = spawnParam.split(',');
        const tx = Number(txStr);
        const ty = Number(tyStr);
        if (Number.isFinite(tx) && Number.isFinite(ty)) {
          sim.player.x = tx * TILE_SIZE + TILE_SIZE / 2;
          sim.player.y = ty * TILE_SIZE + TILE_SIZE / 2;
          sim.cameraX = sim.player.x - WORLD_WIDTH / 2;
          sim.cameraY = sim.player.y - WORLD_HEIGHT / 2;
          stepSimulation(sim, 0.016, { moveX: 0, moveY: 0, actionHeld: false, actionJustPressed: false });
        }
      }
      if (hasSeedOverride) {
        urlOverrideRef.current = true;
      }
      const phaseParam = params.get('phase');
      if (phaseParam !== null) {
        const phase = Number(phaseParam);
        if (Number.isFinite(phase)) {
          sim.dayProgress = ((phase % 1) + 1) % 1;
        }
      }
    }
    const selectedChar =
      initialProfilesRef.current.characters.find(
        (c) => c.id === initialProfilesRef.current!.selectedCharacterId,
      ) ?? initialProfilesRef.current.characters[0];
    if (selectedChar) {
      applyCharacterProfileToSimulation(sim, selectedChar);
    }
    simRef.current = sim;
  }
  if (!audioRef.current) {
    const engine = new CozyAudioEngine();
    engine.setMuted(!initialSettingsRef.current.soundEnabled);
    engine.setVolume(initialSettingsRef.current.soundVolume);
    audioRef.current = engine;
  }

  const initialAutoStart =
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('autostart') === '1';

  const [screenState, setScreenState] = useState<GameScreenState>(
    initialAutoStart ? 'playing' : 'title',
  );
  useEffect(() => {
    if (!initialAutoStart) return;
    const win = window as unknown as { __PRADERA_SIM__?: GameSimulation | null };
    win.__PRADERA_SIM__ = simRef.current;
    return () => {
      delete win.__PRADERA_SIM__;
    };
  }, [initialAutoStart]);
  const screenStateRef = useRef<GameScreenState>(screenState);
  screenStateRef.current = screenState;

  const [titleMenuView, setTitleMenuView] = useState<TitleMenuView>('main');
  const titleMenuViewRef = useRef<TitleMenuView>(titleMenuView);
  titleMenuViewRef.current = titleMenuView;
  const [editingCharacterId, setEditingCharacterId] = useState<string | 'new' | null>(null);

  const [pauseSubView, setPauseSubView] = useState<PauseSubView>('none');
  const pauseSubViewRef = useRef<PauseSubView>(pauseSubView);
  pauseSubViewRef.current = pauseSubView;

  const [controlsReturnTo, setControlsReturnTo] = useState<'main' | 'settings'>('main');
  const [canvasRenderScale, setCanvasRenderScale] = useState(() => {
    if (typeof window === 'undefined') return RENDER_SCALE;
    const isCoarse =
      typeof window.matchMedia === 'function' &&
      (window.matchMedia('(pointer: coarse)').matches || window.matchMedia('(any-pointer: coarse)').matches);
    const hasTouch = typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0;
    const isCompactViewport = Math.min(window.innerWidth, window.innerHeight) <= 540;
    return isCoarse || hasTouch || isCompactViewport ? 1 : RENDER_SCALE;
  });
  canvasRenderScaleRef.current = canvasRenderScale;
  const [inventoryTab, setInventoryTab] = useState<CraftTab>('all');
  const [journalOpen, setJournalOpen] = useState(false);
  const [techBookOpen, setTechBookOpen] = useState(false);
  const techBookOpenRef = useRef(techBookOpen);
  techBookOpenRef.current = techBookOpen;
  const [petMenuOpen, setPetMenuOpen] = useState(false);
  const petMenuOpenRef = useRef(petMenuOpen);
  petMenuOpenRef.current = petMenuOpen;

  const initialHud = getHudSnapshot(simRef.current!);
  const [hud, setHud] = useState<HudSnapshot>(initialHud);
  const lastHudRef = useRef<HudSnapshot>(initialHud);

  const keysHeldRef = useRef<Set<string>>(new Set());
  const mouseDownRef = useRef(false);
  const hoverTileRef = useRef<{ tx: number; ty: number } | null>(null);
  const lastPointerIsTouchRef = useRef(false);
  const touchPreviewRef = useRef<{ tx: number; ty: number; itemId: ItemId } | null>(null);
  const [touchPreviewActive, setTouchPreviewActive] = useState(false);
  const buildDragRef = useRef<{
    pointerId: number;
    isTouch: boolean;
    startTile: { tx: number; ty: number };
    lastTile: { tx: number; ty: number };
    moved: boolean;
    paintedStart: boolean;
    lastPaintKey: string;
    itemId: ItemId;
  } | null>(null);
  const dragPaintQueueRef = useRef<Array<{ tx: number; ty: number; touchSmart: boolean }>>([]);
  const joystickBaseRef = useRef<HTMLDivElement | null>(null);
  const joystickFloatRef = useRef<HTMLDivElement | null>(null);
  const joystickRingRef = useRef<HTMLDivElement | null>(null);
  const joystickKnobRef = useRef<HTMLDivElement | null>(null);
  const joystickPointerIdRef = useRef<number | null>(null);
  const joystickAnchorClientRef = useRef<{ x: number; y: number } | null>(null);
  const actionPointerIdRef = useRef<number | null>(null);
  const actionOriginClientRef = useRef<{ x: number; y: number } | null>(null);
  const actionAimAngleRef = useRef<number | undefined>(undefined);
  const actionAimPipRef = useRef<HTMLDivElement | null>(null);
  const canvasToolHoldRef = useRef(false);
  const mouseAimAngleRef = useRef<number | undefined>(undefined);
  const touchInputRef = useRef<{
    moveX: number;
    moveY: number;
    action: boolean;
    aimAngle?: number;
  }>({
    moveX: 0,
    moveY: 0,
    action: false,
    aimAngle: undefined,
  });
  const edgeRef = useRef<{
    actionJustPressed: boolean;
    dashJustPressed: boolean;
    placeTile: { tx: number; ty: number } | null;
    touchSmart: boolean;
    aimAngle?: number;
  }>({
    actionJustPressed: false,
    dashJustPressed: false,
    placeTile: null,
    touchSmart: false,
    aimAngle: undefined,
  });

  const syncHudFromSim = useCallback(() => {
    if (!simRef.current) return;
    const next = getHudSnapshot(simRef.current);
    lastHudRef.current = next;
    setHud(next);
  }, []);

  const persistTimerRef = useRef<number | null>(null);
  const idleSaveRef = useRef<number | null>(null);
  const pendingPersistRef = useRef(false);
  const lastProfileMetaSyncRef = useRef<{ worldId: string; dayNumber: number; at: number }>({
    worldId: '',
    dayNumber: 0,
    at: 0,
  });

  const persistProgress = useCallback(() => {
    const sim = simRef.current;
    if (!sim) return;
    if (persistTimerRef.current !== null) {
      window.clearTimeout(persistTimerRef.current);
      persistTimerRef.current = null;
    }
    pendingPersistRef.current = false;
    const worldId = activeWorldIdRef.current;
    writeWorldSaveRaw(worldId, serializeSurvivalData(sim));
    const now = Date.now();
    const lastMeta = lastProfileMetaSyncRef.current;
    if (
      lastMeta.worldId !== worldId ||
      lastMeta.dayNumber !== sim.dayNumber ||
      now - lastMeta.at >= 30000
    ) {
      lastProfileMetaSyncRef.current = { worldId, dayNumber: sim.dayNumber, at: now };
      setProfiles((prev) => {
        const next: ProfilesState = {
          ...prev,
          worlds: prev.worlds.map((w) =>
            w.id === worldId ? { ...w, dayNumber: sim.dayNumber, lastPlayedAt: now } : w,
          ),
        };
        writeStorageItem(PROFILES_STORAGE_KEY, serializeProfilesState(next));
        return next;
      });
    }
  }, []);

  const schedulePersistProgress = useCallback(() => {
    pendingPersistRef.current = true;
    if (persistTimerRef.current !== null) {
      window.clearTimeout(persistTimerRef.current);
    }
    persistTimerRef.current = window.setTimeout(() => {
      persistTimerRef.current = null;
      persistProgress();
    }, 650);
  }, [persistProgress]);

  const flushPendingPersist = useCallback(() => {
    if (pendingPersistRef.current) {
      persistProgress();
    }
  }, [persistProgress]);

  const clearInputs = useCallback(() => {
    keysHeldRef.current.clear();
    mouseDownRef.current = false;
    canvasToolHoldRef.current = false;
    mouseAimAngleRef.current = undefined;
    buildDragRef.current = null;
    dragPaintQueueRef.current = [];
    if (simRef.current) {
      simRef.current.buildDragPreview = [];
    }
    joystickPointerIdRef.current = null;
    joystickAnchorClientRef.current = null;
    if (joystickFloatRef.current) {
      joystickFloatRef.current.style.transform = 'translate(0px, 0px)';
    }
    if (joystickKnobRef.current) {
      joystickKnobRef.current.style.transform = 'translate(0px, 0px)';
    }
    if (joystickRingRef.current) {
      joystickRingRef.current.style.borderColor = '';
    }
    actionPointerIdRef.current = null;
    actionOriginClientRef.current = null;
    actionAimAngleRef.current = undefined;
    if (actionAimPipRef.current) {
      actionAimPipRef.current.style.opacity = '0';
    }
    touchInputRef.current = { moveX: 0, moveY: 0, action: false, aimAngle: undefined };
    edgeRef.current = {
      actionJustPressed: false,
      dashJustPressed: false,
      placeTile: null,
      touchSmart: false,
      aimAngle: undefined,
    };
  }, []);

  const transitionScreen = useCallback(
    (next: GameScreenState) => {
      clearInputs();
      screenStateRef.current = next;
      setScreenState(next);
      if (next === 'title') {
        setTitleMenuView('main');
        setPauseSubView('none');
      } else if (next === 'playing') {
        setPauseSubView('none');
      }
      document.body.dataset.state = next;
    },
    [clearInputs],
  );

  useEffect(() => {
    document.body.dataset.state = screenState;
  }, [screenState]);

  const handleUpdateSettings = useCallback((next: GameSettings) => {
    setSettings(next);
    settingsRef.current = next;
    writeStorageItem(SETTINGS_STORAGE_KEY, serializeGameSettings(next));
    if (audioRef.current) {
      audioRef.current.setMuted(!next.soundEnabled);
      audioRef.current.setVolume(next.soundVolume);
    }
  }, []);

  const handleSelectCharacter = useCallback((characterId: string) => {
    setProfiles((prev) => {
      const next = { ...prev, selectedCharacterId: characterId };
      writeStorageItem(PROFILES_STORAGE_KEY, serializeProfilesState(next));
      const chosen = next.characters.find((c) => c.id === characterId);
      if (chosen && simRef.current) {
        if (applyCharacterProfileToSimulation(simRef.current, chosen)) {
          syncHudFromSim();
        }
      }
      return next;
    });
  }, [syncHudFromSim]);

  const handleSaveCharacter = useCallback(
    (payload: {
      name: string;
      title: string;
      appearance: CharacterAppearance;
      starterGear: CharacterStarterGear;
    }) => {
      setProfiles((prev) => {
        const next =
          editingCharacterId === 'new' || !editingCharacterId
            ? addCharacterProfile(
                prev,
                payload.name,
                payload.appearance,
                payload.title,
                payload.starterGear,
              )
            : updateCharacterProfile(prev, editingCharacterId, {
                name: payload.name,
                title: payload.title,
                appearance: payload.appearance,
                starterGear: payload.starterGear,
              });
        writeStorageItem(PROFILES_STORAGE_KEY, serializeProfilesState(next));
        const activeChar = next.characters.find((c) => c.id === next.selectedCharacterId);
        if (activeChar && simRef.current) {
          if (applyCharacterProfileToSimulation(simRef.current, activeChar)) {
            syncHudFromSim();
          }
        }
        return next;
      });
      setEditingCharacterId(null);
      setTitleMenuView('character');
    },
    [editingCharacterId, syncHudFromSim],
  );

  const handleDeleteCharacter = useCallback((characterId: string) => {
    setProfiles((prev) => {
      const next = deleteCharacterProfile(prev, characterId);
      writeStorageItem(PROFILES_STORAGE_KEY, serializeProfilesState(next));
      const activeChar = next.characters.find((c) => c.id === next.selectedCharacterId);
      if (activeChar && simRef.current) {
        if (applyCharacterProfileToSimulation(simRef.current, activeChar)) {
          syncHudFromSim();
        }
      }
      return next;
    });
  }, [syncHudFromSim]);

  const handleSelectWorld = useCallback((worldId: string) => {
    setProfiles((prev) => {
      const next = { ...prev, selectedWorldId: worldId };
      writeStorageItem(PROFILES_STORAGE_KEY, serializeProfilesState(next));
      return next;
    });
  }, []);

  const handleStartGame = useCallback(() => {
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    audioRef.current?.warmUp();
    setTitleMenuView('character');
  }, []);

  const handleEnterSelectedWorld = useCallback(() => {
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    audioRef.current?.warmUp();
    const currentProfiles = profilesRef.current;
    const chosenWorld =
      currentProfiles.worlds.find((w) => w.id === currentProfiles.selectedWorldId) ??
      currentProfiles.worlds[0];
    if (chosenWorld && !urlOverrideRef.current) {
      if (activeWorldIdRef.current !== chosenWorld.id || !simRef.current) {
        activeWorldIdRef.current = chosenWorld.id;
        simRef.current = createSimulation(readWorldSaveRaw(chosenWorld.id), chosenWorld.seed);
      }
    }
    const chosenChar =
      currentProfiles.characters.find((c) => c.id === currentProfiles.selectedCharacterId) ??
      currentProfiles.characters[0];
    if (chosenChar && simRef.current) {
      if (applyCharacterProfileToSimulation(simRef.current, chosenChar) && !urlOverrideRef.current) {
        writeWorldSaveRaw(activeWorldIdRef.current, serializeSurvivalData(simRef.current));
      }
    }
    syncHudFromSim();
    transitionScreen('playing');
  }, [syncHudFromSim, transitionScreen]);

  const handleToggleInventory = useCallback(() => {
    const sim = simRef.current;
    if (!sim || screenStateRef.current !== 'playing' || sim.gameOver) return;
    if (techBookOpenRef.current) {
      setTechBookOpen(false);
    }
    if (petMenuOpenRef.current) {
      setPetMenuOpen(false);
    }
    if (
      sim.openChestKey ||
      sim.openFurnaceKey ||
      sim.openWorkbenchKey ||
      sim.openGuideNpcId !== null ||
      sim.openPrimordialStoneIndex !== null ||
      sim.openPetId !== null
    ) {
      sim.openChestKey = null;
      sim.openFurnaceKey = null;
      sim.openWorkbenchKey = null;
      sim.openGuideNpcId = null;
      sim.openPrimordialStoneIndex = null;
      sim.openPetId = null;
      clearInputs();
      syncHudFromSim();
      return;
    }
    sim.inventoryOpen = !sim.inventoryOpen;
    if (sim.inventoryOpen) {
      setInventoryTab('all');
      audioRef.current?.playUiOpen();
    }
    clearInputs();
    syncHudFromSim();
  }, [clearInputs, syncHudFromSim]);

  const handleTogglePets = useCallback(() => {
    const sim = simRef.current;
    if (!sim || screenStateRef.current !== 'playing' || sim.gameOver) return;
    const currentlyOpen = sim.openPetId !== null || petMenuOpenRef.current;
    if (currentlyOpen) {
      sim.openPetId = null;
      setPetMenuOpen(false);
      clearInputs();
      syncHudFromSim();
      return;
    }
    if (techBookOpenRef.current) {
      setTechBookOpen(false);
    }
    sim.inventoryOpen = false;
    sim.openChestKey = null;
    sim.openFurnaceKey = null;
    sim.openWorkbenchKey = null;
    sim.openGuideNpcId = null;
    sim.openPrimordialStoneIndex = null;
    setPetMenuOpen(true);
    audioRef.current?.playUiOpen();
    clearInputs();
    syncHudFromSim();
  }, [clearInputs, syncHudFromSim]);

  const handleCloseChest = useCallback(() => {
    const sim = simRef.current;
    if (!sim) return;
    sim.openChestKey = null;
    clearInputs();
    schedulePersistProgress();
    syncHudFromSim();
  }, [clearInputs, schedulePersistProgress, syncHudFromSim]);

  const handleCloseFurnace = useCallback(() => {
    const sim = simRef.current;
    if (!sim) return;
    sim.openFurnaceKey = null;
    clearInputs();
    schedulePersistProgress();
    syncHudFromSim();
  }, [clearInputs, schedulePersistProgress, syncHudFromSim]);

  const handleCloseWorkbench = useCallback(() => {
    const sim = simRef.current;
    if (!sim) return;
    sim.openWorkbenchKey = null;
    clearInputs();
    schedulePersistProgress();
    syncHudFromSim();
  }, [clearInputs, schedulePersistProgress, syncHudFromSim]);

  const handleCloseGuide = useCallback(() => {
    const sim = simRef.current;
    if (!sim) return;
    sim.openGuideNpcId = null;
    clearInputs();
    schedulePersistProgress();
    syncHudFromSim();
  }, [clearInputs, schedulePersistProgress, syncHudFromSim]);

  const handleClosePrimordialStone = useCallback(() => {
    const sim = simRef.current;
    if (!sim) return;
    sim.openPrimordialStoneIndex = null;
    clearInputs();
    schedulePersistProgress();
    syncHudFromSim();
  }, [clearInputs, schedulePersistProgress, syncHudFromSim]);

  const handleClosePet = useCallback(() => {
    const sim = simRef.current;
    if (sim) {
      sim.openPetId = null;
    }
    setPetMenuOpen(false);
    clearInputs();
    schedulePersistProgress();
    syncHudFromSim();
  }, [clearInputs, schedulePersistProgress, syncHudFromSim]);

  const applyInteractResult = useCallback(
    (res: InteractResult) => {
      const sim = simRef.current;
      if (!sim || res === 'none') return;
      if (res === 'open_inventory' || res === 'open_campfire') {
        setInventoryTab(res === 'open_campfire' ? 'cook' : 'all');
        sim.inventoryOpen = true;
        audioRef.current?.playUiOpen();
        clearInputs();
      } else if (res === 'open_pet') {
        setPetMenuOpen(true);
        audioRef.current?.playUiOpen();
        clearInputs();
      } else if (
        res === 'open_chest' ||
        res === 'open_furnace' ||
        res === 'open_workbench' ||
        res === 'open_anvil' ||
        res === 'open_alchemy' ||
        res === 'open_loom' ||
        res === 'open_arcane' ||
        res === 'open_guide' ||
        res === 'open_primordial_stone'
      ) {
        audioRef.current?.playUiOpen();
        clearInputs();
      } else if (res === 'cooked') {
        audioRef.current?.playCraftSuccess();
        schedulePersistProgress();
      } else if (res === 'fed_fox') {
        audioRef.current?.playFoxGuide();
        schedulePersistProgress();
      } else if (res === 'tame_step') {
        audioRef.current?.playPetTameStep();
        schedulePersistProgress();
      } else if (res === 'tamed_pet') {
        audioRef.current?.playPetTamed();
        schedulePersistProgress();
      } else if (res === 'harvested_honey') {
        audioRef.current?.playHoneyHarvest();
        schedulePersistProgress();
      } else if (res === 'boss_summon_started') {
        schedulePersistProgress();
      } else if (
        res === 'harvested' ||
        res === 'picked' ||
        res === 'toggled_gate' ||
        res === 'slept' ||
        res === 'rotated' ||
        res === 'attached_wheelbarrow' ||
        res === 'detached_wheelbarrow' ||
        res === 'attached_tether' ||
        res === 'detached_tether' ||
        res === 'inspect_statue' ||
        res === 'entered_mine' ||
        res === 'changed_mine_floor' ||
        res === 'exited_mine' ||
        res === 'drank_well' ||
        res === 'blessed' ||
        res === 'milled' ||
        res === 'sheared_sheep' ||
        res === 'read_sign' ||
        res === 'boarded_boat' ||
        res === 'disembarked_boat'
      ) {
        audioRef.current?.playPlaceStructure();
        if (res === 'entered_mine' || res === 'changed_mine_floor' || res === 'exited_mine') {
          clearInputs();
        }
        schedulePersistProgress();
      }
      syncHudFromSim();
    },
    [clearInputs, schedulePersistProgress, syncHudFromSim],
  );

  const handleInteract = useCallback(() => {
    const sim = simRef.current;
    if (
      !sim ||
      screenStateRef.current !== 'playing' ||
      techBookOpenRef.current ||
      petMenuOpenRef.current ||
      sim.inventoryOpen ||
      sim.openChestKey ||
      sim.openFurnaceKey ||
      sim.openWorkbenchKey ||
      sim.openGuideNpcId !== null ||
      sim.openPrimordialStoneIndex !== null ||
      sim.openPetId !== null ||
      sim.gameOver
    ) {
      return;
    }
    applyInteractResult(performInteract(sim));
  }, [applyInteractResult]);

  const handleToggleWheelbarrow = useCallback(() => {
    const sim = simRef.current;
    if (
      !sim ||
      screenStateRef.current !== 'playing' ||
      techBookOpenRef.current ||
      petMenuOpenRef.current ||
      sim.inventoryOpen ||
      sim.openChestKey ||
      sim.openFurnaceKey ||
      sim.openWorkbenchKey ||
      sim.openGuideNpcId !== null ||
      sim.openPrimordialStoneIndex !== null ||
      sim.openPetId !== null ||
      sim.gameOver
    ) {
      return;
    }
    applyInteractResult(toggleWheelbarrowAttachment(sim));
  }, [applyInteractResult]);

  const clearTouchPreview = useCallback(() => {
    touchPreviewRef.current = null;
    setTouchPreviewActive(false);
    if (lastPointerIsTouchRef.current) {
      hoverTileRef.current = null;
    }
  }, []);

  const handleSelectHotbar = useCallback(
    (index: number) => {
      const sim = simRef.current;
      if (!sim || screenStateRef.current !== 'playing') return;
      selectHotbarSlot(sim, index);
      clearTouchPreview();
      syncHudFromSim();
    },
    [clearTouchPreview, syncHudFromSim],
  );

  const handleSwapSlots = useCallback(
    (
      fromArea: SlotArea,
      fromIndex: number,
      toArea: SlotArea,
      toIndex: number,
    ) => {
      const sim = simRef.current;
      if (!sim) return;
      swapSlots(sim, fromArea, fromIndex, toArea, toIndex);
      schedulePersistProgress();
      syncHudFromSim();
    },
    [schedulePersistProgress, syncHudFromSim],
  );

  const handleSwapChestSlot = useCallback(
    (
      fromArea: ChestModalArea,
      fromIndex: number,
      toArea: ChestModalArea,
      toIndex: number,
    ) => {
      const sim = simRef.current;
      if (!sim || !sim.openChestKey) return;
      swapChestSlot(sim, sim.openChestKey, fromArea, fromIndex, toArea, toIndex);
      schedulePersistProgress();
      syncHudFromSim();
    },
    [schedulePersistProgress, syncHudFromSim],
  );

  const handleQuickMoveChest = useCallback(
    (area: ChestModalArea, index: number) => {
      const sim = simRef.current;
      if (!sim || !sim.openChestKey) return;
      if (quickMoveChestSlot(sim, sim.openChestKey, area, index)) {
        audioRef.current?.playPlaceStructure();
        schedulePersistProgress();
        syncHudFromSim();
      }
    },
    [schedulePersistProgress, syncHudFromSim],
  );

  const handleTrashChestSlot = useCallback(
    (area: ChestModalArea, index: number) => {
      const sim = simRef.current;
      if (!sim || !sim.openChestKey) return;
      if (trashChestSlot(sim, sim.openChestKey, area, index)) {
        schedulePersistProgress();
        syncHudFromSim();
      }
    },
    [schedulePersistProgress, syncHudFromSim],
  );

  const handleDropChestSlot = useCallback(
    (area: ChestModalArea, index: number) => {
      const sim = simRef.current;
      if (!sim || !sim.openChestKey) return;
      if (dropChestSlotToWorld(sim, sim.openChestKey, area, index)) {
        audioRef.current?.playPlaceStructure();
        schedulePersistProgress();
        syncHudFromSim();
      }
    },
    [schedulePersistProgress, syncHudFromSim],
  );

  const handleSwapFurnaceSlot = useCallback(
    (
      fromArea: FurnaceModalArea,
      fromIndex: number,
      toArea: FurnaceModalArea,
      toIndex: number,
    ) => {
      const sim = simRef.current;
      if (!sim || !sim.openFurnaceKey) return;
      if (swapFurnaceSlot(sim, sim.openFurnaceKey, fromArea, fromIndex, toArea, toIndex)) {
        audioRef.current?.playPlaceStructure();
      }
      schedulePersistProgress();
      syncHudFromSim();
    },
    [schedulePersistProgress, syncHudFromSim],
  );

  const handleQuickMoveFurnace = useCallback(
    (area: 'hotbar' | 'backpack' | 'wheelbarrow', index: number) => {
      const sim = simRef.current;
      if (!sim || !sim.openFurnaceKey) return;
      if (quickMoveToFurnace(sim, sim.openFurnaceKey, area, index)) {
        audioRef.current?.playPlaceStructure();
        schedulePersistProgress();
        syncHudFromSim();
      }
    },
    [schedulePersistProgress, syncHudFromSim],
  );

  const handleCollectFurnaceOutput = useCallback(() => {
    const sim = simRef.current;
    if (!sim || !sim.openFurnaceKey) return;
    if (collectFurnaceOutput(sim, sim.openFurnaceKey)) {
      audioRef.current?.playCraftSuccess();
      schedulePersistProgress();
      syncHudFromSim();
    }
  }, [schedulePersistProgress, syncHudFromSim]);

  const handleTrashFurnaceSlot = useCallback(
    (area: FurnaceModalArea, index: number) => {
      const sim = simRef.current;
      if (!sim || !sim.openFurnaceKey) return;
      if (trashFurnaceSlot(sim, sim.openFurnaceKey, area, index)) {
        schedulePersistProgress();
        syncHudFromSim();
      }
    },
    [schedulePersistProgress, syncHudFromSim],
  );

  const handleDropFurnaceSlot = useCallback(
    (area: FurnaceModalArea, index: number) => {
      const sim = simRef.current;
      if (!sim || !sim.openFurnaceKey) return;
      if (dropFurnaceSlotToWorld(sim, sim.openFurnaceKey, area, index)) {
        audioRef.current?.playPlaceStructure();
        schedulePersistProgress();
        syncHudFromSim();
      }
    },
    [schedulePersistProgress, syncHudFromSim],
  );

  const handleSelectPetMode = useCallback(
    (petId: string, mode: 'active' | 'stay' | 'home') => {
      const sim = simRef.current;
      if (!sim) return;
      if (setPetMode(sim, petId, mode)) {
        audioRef.current?.playPlaceStructure();
        schedulePersistProgress();
        syncHudFromSim();
      }
    },
    [schedulePersistProgress, syncHudFromSim],
  );

  const handleRenamePet = useCallback(
    (petId: string, name: string) => {
      const sim = simRef.current;
      if (!sim) return;
      if (renamePet(sim, petId, name)) {
        schedulePersistProgress();
        syncHudFromSim();
      }
    },
    [schedulePersistProgress, syncHudFromSim],
  );

  const handleFeedPet = useCallback(
    (petId: string) => {
      const sim = simRef.current;
      if (!sim) return;
      if (feedPetFromInventory(sim, petId)) {
        audioRef.current?.playEatFood();
        schedulePersistProgress();
        syncHudFromSim();
      }
    },
    [schedulePersistProgress, syncHudFromSim],
  );

  const handleShearPet = useCallback(
    (petId: string) => {
      const sim = simRef.current;
      if (!sim) return;
      if (shearSheepPet(sim, petId)) {
        audioRef.current?.playPlaceStructure();
        schedulePersistProgress();
        syncHudFromSim();
      }
    },
    [schedulePersistProgress, syncHudFromSim],
  );

  const handleReleasePet = useCallback(
    (petId: string) => {
      const sim = simRef.current;
      if (!sim) return;
      if (releasePet(sim, petId)) {
        if (sim.openPetId === petId) {
          sim.openPetId = null;
        }
        audioRef.current?.playPlaceStructure();
        schedulePersistProgress();
        syncHudFromSim();
      }
    },
    [schedulePersistProgress, syncHudFromSim],
  );

  const handleSwapPetBagSlot = useCallback(
    (petId: string, fromArea: PetBagArea, fromIndex: number, toArea: PetBagArea, toIndex: number) => {
      const sim = simRef.current;
      if (!sim) return;
      if (swapPetBagSlot(sim, petId, fromArea, fromIndex, toArea, toIndex)) {
        schedulePersistProgress();
        syncHudFromSim();
      }
    },
    [schedulePersistProgress, syncHudFromSim],
  );

  const handleQuickMovePetBagSlot = useCallback(
    (petId: string, area: PetBagArea, index: number) => {
      const sim = simRef.current;
      if (!sim) return;
      if (quickMovePetBagSlot(sim, petId, area, index)) {
        audioRef.current?.playPlaceStructure();
        schedulePersistProgress();
        syncHudFromSim();
      }
    },
    [schedulePersistProgress, syncHudFromSim],
  );

  const handleTrashPetBagSlot = useCallback(
    (petId: string, area: PetBagArea, index: number) => {
      const sim = simRef.current;
      if (!sim) return;
      if (trashPetBagSlot(sim, petId, area, index)) {
        schedulePersistProgress();
        syncHudFromSim();
      }
    },
    [schedulePersistProgress, syncHudFromSim],
  );

  const handleDropPetBagSlot = useCallback(
    (petId: string, area: PetBagArea, index: number) => {
      const sim = simRef.current;
      if (!sim) return;
      if (dropPetBagSlotToWorld(sim, petId, area, index)) {
        audioRef.current?.playPlaceStructure();
        schedulePersistProgress();
        syncHudFromSim();
      }
    },
    [schedulePersistProgress, syncHudFromSim],
  );

  const handleConsumeFood = useCallback(
    (area: SlotArea, index: number) => {
      const sim = simRef.current;
      if (!sim) return;
      if (tryConsumeFoodFromSlot(sim, area, index)) {
        audioRef.current?.playEatFood();
        schedulePersistProgress();
        syncHudFromSim();
      }
    },
    [schedulePersistProgress, syncHudFromSim],
  );

  const handleTrashSlot = useCallback(
    (area: SlotArea, index: number) => {
      const sim = simRef.current;
      if (!sim) return;
      if (trashInventorySlot(sim, area, index)) {
        schedulePersistProgress();
        syncHudFromSim();
      }
    },
    [schedulePersistProgress, syncHudFromSim],
  );

  const handleDropSlot = useCallback(
    (area: SlotArea, index: number) => {
      const sim = simRef.current;
      if (!sim) return;
      if (dropInventorySlotToWorld(sim, area, index)) {
        audioRef.current?.playPlaceStructure();
        schedulePersistProgress();
        syncHudFromSim();
      }
    },
    [schedulePersistProgress, syncHudFromSim],
  );

  const handleCraft = useCallback(
    (recipeId: string) => {
      const sim = simRef.current;
      if (!sim) return;
      if (tryCraftById(sim, recipeId)) {
        audioRef.current?.playCraftSuccess();
        schedulePersistProgress();
        syncHudFromSim();
      }
    },
    [schedulePersistProgress, syncHudFromSim],
  );

  const handleEquipGear = useCallback(
    (
      fromArea: 'hotbar' | 'backpack' | 'wheelbarrow',
      fromIndex: number,
      targetEquipIndex?: number,
    ) => {
      const sim = simRef.current;
      if (!sim) return;
      if (equipGearFromSlot(sim, fromArea, fromIndex, targetEquipIndex)) {
        audioRef.current?.playPlaceStructure();
        schedulePersistProgress();
        syncHudFromSim();
      } else {
        syncHudFromSim();
      }
    },
    [schedulePersistProgress, syncHudFromSim],
  );

  const handleUnequipGear = useCallback(
    (equipIndex: number) => {
      const sim = simRef.current;
      if (!sim) return;
      if (unequipGearSlot(sim, equipIndex)) {
        audioRef.current?.playPlaceStructure();
        schedulePersistProgress();
        syncHudFromSim();
      } else {
        syncHudFromSim();
      }
    },
    [schedulePersistProgress, syncHudFromSim],
  );

  const handleEquipBackpack = useCallback(
    (fromArea: 'hotbar' | 'backpack' | 'wheelbarrow', fromIndex: number) => {
      const sim = simRef.current;
      if (!sim) return;
      if (equipBackpackFromSlot(sim, fromArea, fromIndex)) {
        audioRef.current?.playPlaceStructure();
        schedulePersistProgress();
        syncHudFromSim();
      } else {
        syncHudFromSim();
      }
    },
    [schedulePersistProgress, syncHudFromSim],
  );

  const handleUnequipBackpack = useCallback(() => {
    const sim = simRef.current;
    if (!sim) return;
    if (unequipBackpack(sim)) {
      audioRef.current?.playPlaceStructure();
      schedulePersistProgress();
      syncHudFromSim();
    } else {
      syncHudFromSim();
    }
  }, [schedulePersistProgress, syncHudFromSim]);

  const handleEquipAccessory = useCallback(
    (
      fromArea: 'hotbar' | 'backpack' | 'wheelbarrow',
      fromIndex: number,
      targetAccessoryIndex?: number,
    ) => {
      const sim = simRef.current;
      if (!sim) return;
      if (equipAccessoryFromSlot(sim, fromArea, fromIndex, targetAccessoryIndex)) {
        audioRef.current?.playPlaceStructure();
        schedulePersistProgress();
        syncHudFromSim();
      } else {
        syncHudFromSim();
      }
    },
    [schedulePersistProgress, syncHudFromSim],
  );

  const handleUnequipAccessory = useCallback(
    (accessoryIndex: number) => {
      const sim = simRef.current;
      if (!sim) return;
      if (unequipAccessorySlot(sim, accessoryIndex)) {
        audioRef.current?.playPlaceStructure();
        schedulePersistProgress();
        syncHudFromSim();
      } else {
        syncHudFromSim();
      }
    },
    [schedulePersistProgress, syncHudFromSim],
  );

  const handleRespawn = useCallback(() => {
    const sim = simRef.current;
    if (!sim) return;
    respawnPlayerAtCamp(sim);
    persistProgress();
    syncHudFromSim();
    transitionScreen('playing');
  }, [persistProgress, syncHudFromSim, transitionScreen]);

  const handleResetWorld = useCallback(() => {
    const sim = simRef.current;
    if (!sim) return;
    resetSurvivalWorld(sim);
    const currentProfiles = profilesRef.current;
    const chosenChar =
      currentProfiles.characters.find((c) => c.id === currentProfiles.selectedCharacterId) ??
      currentProfiles.characters[0];
    if (chosenChar) {
      applyCharacterProfileToSimulation(sim, chosenChar, { forceStarterGear: true });
    }
    persistProgress();
    syncHudFromSim();
    transitionScreen('playing');
  }, [persistProgress, syncHudFromSim, transitionScreen]);

  const handleToggleMute = useCallback(() => {
    const cur = settingsRef.current;
    handleUpdateSettings({
      ...cur,
      soundEnabled: !cur.soundEnabled,
    });
  }, [handleUpdateSettings]);

  const handleClearGuide = useCallback(() => {
    const sim = simRef.current;
    if (!sim) return;
    clearBuildGuide(sim);
    syncHudFromSim();
  }, [syncHudFromSim]);

  const handleToggleBuildMode = useCallback(() => {
    const sim = simRef.current;
    if (!sim) return;
    toggleBuildMode(sim);
    syncHudFromSim();
  }, [syncHudFromSim]);

  const handleToggleSmartCursor = useCallback(() => {
    const sim = simRef.current;
    if (!sim) return;
    toggleSmartCursor(sim);
    syncHudFromSim();
  }, [syncHudFromSim]);

  const handleToggleTechBook = useCallback(() => {
    const sim = simRef.current;
    if (sim) {
      sim.inventoryOpen = false;
      sim.openChestKey = null;
      sim.openFurnaceKey = null;
      sim.openWorkbenchKey = null;
      sim.openGuideNpcId = null;
      sim.openPrimordialStoneIndex = null;
      sim.openPetId = null;
    }
    setPetMenuOpen(false);
    clearInputs();
    setTechBookOpen((v) => {
      const next = !v;
      if (next) audioRef.current?.playUiOpen();
      return next;
    });
    syncHudFromSim();
  }, [clearInputs, syncHudFromSim]);

  const handlePauseGame = useCallback(() => {
    persistProgress();
    transitionScreen('paused');
  }, [persistProgress, transitionScreen]);

  const handleRotatePiece = useCallback(() => {
    const sim = simRef.current;
    if (!sim) return;
    if (rotatePlacementOrNearby(sim, hoverTileRef.current)) {
      audioRef.current?.playPlaceStructure();
      persistProgress();
      syncHudFromSim();
    }
  }, [persistProgress, syncHudFromSim]);

  const handleDashPointerDown = useCallback((e: React.PointerEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    e.currentTarget.blur();
    edgeRef.current.dashJustPressed = true;
  }, []);

  useEffect(() => {
    const syncViewportScale = () => {
      const isCoarse =
        typeof window.matchMedia === 'function' &&
        (window.matchMedia('(pointer: coarse)').matches || window.matchMedia('(any-pointer: coarse)').matches);
      const hasTouch = typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0;
      const isCompactViewport = Math.min(window.innerWidth, window.innerHeight) <= 540;
      setCanvasRenderScale(isCoarse || hasTouch || isCompactViewport ? 1 : RENDER_SCALE);
    };
    syncViewportScale();
    window.addEventListener('resize', syncViewportScale);
    window.addEventListener('orientationchange', syncViewportScale);
    return () => {
      window.removeEventListener('resize', syncViewportScale);
      window.removeEventListener('orientationchange', syncViewportScale);
    };
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const targetEl = e.target as HTMLElement | null;
      if (
        targetEl &&
        (targetEl.tagName === 'INPUT' || targetEl.tagName === 'TEXTAREA' || targetEl.isContentEditable)
      ) {
        return;
      }
      const code = e.code;

      if (screenStateRef.current === 'title') {
        if (code === 'Escape') {
          e.preventDefault();
          const view = titleMenuViewRef.current;
          if (view === 'character_creator') {
            setEditingCharacterId(null);
            setTitleMenuView('character');
          } else if (view === 'world') setTitleMenuView('character');
          else if (view === 'character' || view === 'settings') setTitleMenuView('main');
          else if (view === 'controls_editor') setTitleMenuView('main');
          return;
        }
        if ((code === 'Enter' || code === 'Space') && titleMenuViewRef.current === 'main') {
          e.preventDefault();
          handleStartGame();
        }
        return;
      }

      if (code === 'KeyM') {
        e.preventDefault();
        handleToggleMute();
        return;
      }

      if (code === 'Escape' || code === 'KeyP') {
        e.preventDefault();
        const sim = simRef.current;
        if (screenStateRef.current === 'playing' && techBookOpenRef.current) {
          setTechBookOpen(false);
          clearInputs();
        } else if (screenStateRef.current === 'playing' && (sim?.openPetId !== null || petMenuOpenRef.current)) {
          if (sim) sim.openPetId = null;
          setPetMenuOpen(false);
          clearInputs();
          syncHudFromSim();
        } else if (screenStateRef.current === 'playing' && sim?.openChestKey) {
          sim.openChestKey = null;
          clearInputs();
          syncHudFromSim();
        } else if (screenStateRef.current === 'playing' && sim?.openFurnaceKey) {
          sim.openFurnaceKey = null;
          clearInputs();
          syncHudFromSim();
        } else if (screenStateRef.current === 'playing' && sim?.openWorkbenchKey) {
          sim.openWorkbenchKey = null;
          clearInputs();
          syncHudFromSim();
        } else if (screenStateRef.current === 'playing' && sim?.openGuideNpcId !== null) {
          if (sim) sim.openGuideNpcId = null;
          clearInputs();
          syncHudFromSim();
        } else if (screenStateRef.current === 'playing' && sim?.openPrimordialStoneIndex !== null) {
          if (sim) sim.openPrimordialStoneIndex = null;
          clearInputs();
          syncHudFromSim();
        } else if (screenStateRef.current === 'playing' && sim?.inventoryOpen) {
          sim.inventoryOpen = false;
          clearInputs();
          syncHudFromSim();
        } else if (screenStateRef.current === 'playing' && !sim?.gameOver) {
          persistProgress();
          transitionScreen('paused');
        } else if (screenStateRef.current === 'paused') {
          if (pauseSubViewRef.current !== 'none') {
            setPauseSubView('none');
          } else {
            transitionScreen('playing');
          }
        }
        return;
      }

      if (screenStateRef.current !== 'playing') return;
      const sim = simRef.current;
      if (!sim || sim.gameOver) return;

      if (code === 'KeyE' || code === 'KeyI') {
        e.preventDefault();
        handleToggleInventory();
        return;
      }

      if (code === 'KeyK') {
        e.preventDefault();
        handleTogglePets();
        return;
      }

      if (code === 'KeyF') {
        e.preventDefault();
        handleInteract();
        return;
      }

      if (code === 'KeyG') {
        e.preventDefault();
        handleToggleWheelbarrow();
        return;
      }

      if (code.startsWith('Digit') && code.length === 6) {
        const idx = Number(code[5]) - 1;
        if (idx >= 0 && idx < 5) {
          e.preventDefault();
          handleSelectHotbar(idx);
          return;
        }
      }

      if (
        techBookOpenRef.current ||
        petMenuOpenRef.current ||
        sim.inventoryOpen ||
        sim.openChestKey ||
        sim.openFurnaceKey ||
        sim.openWorkbenchKey ||
        sim.openGuideNpcId !== null ||
        sim.openPrimordialStoneIndex !== null ||
        sim.openPetId !== null
      ) {
        return;
      }

      if (code === 'KeyQ') {
        e.preventDefault();
        toggleSmartCursor(sim);
        syncHudFromSim();
        return;
      }

      if (code === 'KeyB') {
        e.preventDefault();
        toggleBuildMode(sim);
        syncHudFromSim();
        return;
      }

      if (code === 'KeyR') {
        e.preventDefault();
        if (rotatePlacementOrNearby(sim, hoverTileRef.current)) {
          audioRef.current?.playPlaceStructure();
          schedulePersistProgress();
          syncHudFromSim();
        }
        return;
      }

      if (code === 'KeyC' && sim.buildGuide.length > 0) {
        e.preventDefault();
        clearBuildGuide(sim);
        syncHudFromSim();
        return;
      }

      if (code === 'Space' || code === 'KeyJ') {
        e.preventDefault();
        if (!keysHeldRef.current.has(code)) {
          edgeRef.current.actionJustPressed = true;
          edgeRef.current.placeTile = null;
        }
      }
      if (code === 'ShiftLeft' || code === 'ShiftRight') {
        e.preventDefault();
        if (!keysHeldRef.current.has(code)) {
          edgeRef.current.dashJustPressed = true;
        }
      }
      if (code === 'ArrowUp' || code === 'ArrowDown' || code === 'ArrowLeft' || code === 'ArrowRight') {
        e.preventDefault();
      }

      keysHeldRef.current.add(code);
    };

    const onKeyUp = (e: KeyboardEvent) => {
      keysHeldRef.current.delete(e.code);
    };

    const onVisibilityChange = () => {
      clearInputs();
      if (document.visibilityState === 'hidden') {
        flushPendingPersist();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', clearInputs);
    window.addEventListener('pagehide', flushPendingPersist);
    document.addEventListener('visibilitychange', onVisibilityChange);

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', clearInputs);
      window.removeEventListener('pagehide', flushPendingPersist);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [
    clearInputs,
    flushPendingPersist,
    handleInteract,
    handleSelectHotbar,
    handleStartGame,
    handleToggleInventory,
    handleToggleMute,
    handleTogglePets,
    handleToggleWheelbarrow,
    persistProgress,
    schedulePersistProgress,
    syncHudFromSim,
    transitionScreen,
  ]);

  useEffect(() => {
    pixiRendererRef.current?.setRenderScale(canvasRenderScale);
  }, [canvasRenderScale]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    let rafId = 0;
    let lastTs = performance.now();
    let hudTickAccum = 0;
    let saveAccum = 0;
    let frozenDrawn = false;

    const pixiRenderer = new PixiGameRenderer({
      canvas,
      renderScale: canvasRenderScaleRef.current,
      onReady: () => {
        frozenDrawn = false;
      },
    });
    pixiRendererRef.current = pixiRenderer;
    void pixiRenderer.init();

    const frame = (ts: number) => {
      const rawDt = (ts - lastTs) / 1000;
      lastTs = ts;

      const sim = simRef.current!;
      const mode = screenStateRef.current;

      if (
        mode === 'paused' ||
        (mode === 'playing' &&
          (techBookOpenRef.current ||
            petMenuOpenRef.current ||
            sim.inventoryOpen ||
            sim.openChestKey ||
            sim.openFurnaceKey ||
            sim.openWorkbenchKey ||
            sim.openGuideNpcId !== null ||
            sim.openPrimordialStoneIndex !== null ||
            sim.openPetId !== null ||
            sim.gameOver))
      ) {
        audioRef.current?.updateWeatherAudio(sim.weather, false);
        let furnaceCompleted = false;
        if (mode === 'playing' && sim.openFurnaceKey && !sim.gameOver) {
          const dtFurnace = Math.min(0.05, Math.max(0, rawDt));
          furnaceCompleted = stepFurnaces(sim, dtFurnace);
          if (furnaceCompleted) {
            audioRef.current?.playCraftSuccess();
          }
          hudTickAccum += rawDt;
          if (hudTickAccum >= 0.05 || furnaceCompleted) {
            hudTickAccum = 0;
            const next = getHudSnapshot(sim);
            if (hudChanged(next, lastHudRef.current)) {
              lastHudRef.current = next;
              setHud(next);
            }
          }
        }
        if (!frozenDrawn || furnaceCompleted) {
          const rendered = pixiRenderer.renderFrame(
            sim,
            mode === 'playing' && !sim.gameOver,
            hoverTileRef.current,
            lastPointerIsTouchRef.current,
          );
          if (rendered) {
            frozenDrawn = true;
          }
        }
        rafId = requestAnimationFrame(frame);
        return;
      }
      frozenDrawn = false;

      if (mode === 'title') {
        stepSimulation(
          sim,
          rawDt,
          { moveX: 0, moveY: 0, actionHeld: false, actionJustPressed: false },
          true,
        );
      } else if (mode === 'playing') {
        const held = keysHeldRef.current;
        const touch = touchInputRef.current;
        const keyX =
          (held.has('ArrowRight') || held.has('KeyD') ? 1 : 0) -
          (held.has('ArrowLeft') || held.has('KeyA') ? 1 : 0);
        const keyY =
          (held.has('ArrowDown') || held.has('KeyS') ? 1 : 0) -
          (held.has('ArrowUp') || held.has('KeyW') ? 1 : 0);

        const moveX = keyX !== 0 || keyY !== 0 ? keyX : touch.moveX;
        const moveY = keyX !== 0 || keyY !== 0 ? keyY : touch.moveY;

        let actionJustPressed = edgeRef.current.actionJustPressed;
        let placeTile = edgeRef.current.placeTile;
        let touchSmart = edgeRef.current.touchSmart;
        if (!actionJustPressed && dragPaintQueueRef.current.length > 0) {
          const nextPaint = dragPaintQueueRef.current.shift()!;
          actionJustPressed = true;
          placeTile = { tx: nextPaint.tx, ty: nextPaint.ty };
          touchSmart = nextPaint.touchSmart;
        }

        const activeSlot = sim.player.hotbar[sim.player.activeHotbarIndex];
        const activeToolKind = activeSlot ? ITEM_DEFINITIONS[activeSlot.itemId]?.toolKind : undefined;
        const isHeldWorkTool =
          activeToolKind === 'pick' ||
          activeToolKind === 'axe' ||
          activeToolKind === 'shovel' ||
          activeToolKind === 'hammer' ||
          activeToolKind === 'scythe';
        if (!placeTile && mouseDownRef.current && canvasToolHoldRef.current && isHeldWorkTool && hoverTileRef.current) {
          placeTile = { tx: hoverTileRef.current.tx, ty: hoverTileRef.current.ty };
        }

        const effectiveAimAngle =
          actionAimAngleRef.current !== undefined
            ? actionAimAngleRef.current
            : edgeRef.current.aimAngle !== undefined
              ? edgeRef.current.aimAngle
              : mouseDownRef.current && mouseAimAngleRef.current !== undefined
                ? mouseAimAngleRef.current
                : keyX === 0 && keyY === 0 && !mouseDownRef.current
                  ? touch.aimAngle
                  : undefined;

        const input: InputState = {
          moveX,
          moveY,
          actionHeld: held.has('Space') || held.has('KeyJ') || mouseDownRef.current || touch.action,
          actionJustPressed,
          dashJustPressed: edgeRef.current.dashJustPressed,
          placeTile,
          touchSmart,
          aimAngle: effectiveAimAngle,
        };
        edgeRef.current.actionJustPressed = false;
        edgeRef.current.dashJustPressed = false;
        edgeRef.current.placeTile = null;
        edgeRef.current.touchSmart = false;
        edgeRef.current.aimAngle = undefined;

        const audioEvents = stepSimulation(sim, rawDt, input, false);
        audioRef.current?.playEvents(audioEvents);
        audioRef.current?.updateWeatherAudio(sim.weather, sim.activeZone === 'surface');

        hudTickAccum += rawDt;
        if (hudTickAccum >= 0.1 || sim.gameOver) {
          hudTickAccum = 0;
          if (touchPreviewRef.current) {
            const curId = sim.player.hotbar[sim.player.activeHotbarIndex]?.itemId ?? null;
            if (
              curId !== touchPreviewRef.current.itemId ||
              sim.buildMode ||
              sim.inventoryOpen ||
              sim.openChestKey ||
              sim.openFurnaceKey ||
              sim.openWorkbenchKey ||
              sim.openGuideNpcId !== null ||
              sim.openPrimordialStoneIndex !== null ||
              sim.openPetId !== null ||
              sim.gameOver
            ) {
              touchPreviewRef.current = null;
              setTouchPreviewActive(false);
              if (lastPointerIsTouchRef.current) hoverTileRef.current = null;
            }
          }
          const next = getHudSnapshot(sim);
          if (hudChanged(next, lastHudRef.current)) {
            lastHudRef.current = next;
            setHud(next);
          }
        }

        saveAccum += rawDt;
        if (saveAccum >= 18.0) {
          saveAccum = 0;
          if (idleSaveRef.current === null) {
            const scheduleIdle =
              typeof window.requestIdleCallback === 'function'
                ? (cb: () => void) => window.requestIdleCallback(cb, { timeout: 4000 })
                : (cb: () => void) => window.setTimeout(cb, 0);
            idleSaveRef.current = scheduleIdle(() => {
              idleSaveRef.current = null;
              if (simRef.current) {
                writeWorldSaveRaw(activeWorldIdRef.current, serializeSurvivalData(simRef.current));
              }
            });
          }
        }
      }

      pixiRenderer.renderFrame(sim, mode === 'playing', hoverTileRef.current, lastPointerIsTouchRef.current);
      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(rafId);
      if (idleSaveRef.current !== null) {
        if (typeof window.cancelIdleCallback === 'function') {
          window.cancelIdleCallback(idleSaveRef.current);
        } else {
          window.clearTimeout(idleSaveRef.current);
        }
        idleSaveRef.current = null;
      }
      persistProgress();
      if (pixiRendererRef.current === pixiRenderer) {
        pixiRendererRef.current = null;
      }
      pixiRenderer.destroy();
    };
  }, [persistProgress]);

  const clientToWorld = (clientX: number, clientY: number): { wx: number; wy: number; tx: number; ty: number } | null => {
    const canvas = canvasRef.current;
    const sim = simRef.current;
    if (!canvas || !sim) return null;

    const rect = canvas.getBoundingClientRect();
    const scale = Math.max(rect.width / WORLD_WIDTH, rect.height / WORLD_HEIGHT);
    const drawW = WORLD_WIDTH * scale;
    const drawH = WORLD_HEIGHT * scale;
    const offX = (rect.width - drawW) / 2;
    const offY = (rect.height - drawH) / 2;
    const nx = (clientX - rect.left - offX) / drawW;
    const ny = (clientY - rect.top - offY) / drawH;

    const wx = sim.cameraX + nx * WORLD_WIDTH;
    const wy = sim.cameraY + ny * WORLD_HEIGHT;
    return {
      wx,
      wy,
      tx: Math.floor(wx / TILE_SIZE),
      ty: Math.floor(wy / TILE_SIZE),
    };
  };

  const updateJoystickFromPointer = useCallback((clientX: number, clientY: number) => {
    const base = joystickBaseRef.current;
    if (!base) return;
    const rect = base.getBoundingClientRect();
    const anchor = joystickAnchorClientRef.current;
    const cx = anchor ? anchor.x : rect.left + rect.width / 2;
    const cy = anchor ? anchor.y : rect.top + rect.height / 2;
    const joyScale = settingsRef.current.controls.joystick.scale || 1;
    const maxR = Math.max(24, rect.width * 0.44);
    const dx = clientX - cx;
    const dy = clientY - cy;
    const out = computeVirtualJoystickVector(dx, dy, maxR, 0.1, 0.22);

    touchInputRef.current.moveX = out.moveX;
    touchInputRef.current.moveY = out.moveY;
    touchInputRef.current.aimAngle = out.aimAngle;
    if (joystickKnobRef.current) {
      joystickKnobRef.current.style.transform = `translate(${(out.knobX / joyScale).toFixed(1)}px, ${(out.knobY / joyScale).toFixed(1)}px)`;
    }
    if (joystickRingRef.current) {
      joystickRingRef.current.style.borderColor = out.lookOnly ? '#ffe680' : '';
    }
  }, []);

  const startJoystickFromPointer = useCallback((clientX: number, clientY: number) => {
    const base = joystickBaseRef.current;
    if (!base) return;
    const rect = base.getBoundingClientRect();
    const restCx = rect.left + rect.width / 2;
    const restCy = rect.top + rect.height / 2;
    const joyScale = settingsRef.current.controls.joystick.scale || 1;
    const { anchorX, anchorY } = computeFloatingAnchorOffset(clientX - restCx, clientY - restCy, 20 * joyScale);
    const anchorClientX = restCx + anchorX;
    const anchorClientY = restCy + anchorY;
    joystickAnchorClientRef.current = { x: anchorClientX, y: anchorClientY };
    if (joystickFloatRef.current) {
      joystickFloatRef.current.style.transform = `translate(${(anchorX / joyScale).toFixed(1)}px, ${(anchorY / joyScale).toFixed(1)}px)`;
    }
    updateJoystickFromPointer(clientX, clientY);
  }, [updateJoystickFromPointer]);

  const resetJoystick = useCallback(() => {
    joystickPointerIdRef.current = null;
    joystickAnchorClientRef.current = null;
    touchInputRef.current.moveX = 0;
    touchInputRef.current.moveY = 0;
    touchInputRef.current.aimAngle = undefined;
    if (joystickFloatRef.current) {
      joystickFloatRef.current.style.transform = 'translate(0px, 0px)';
    }
    if (joystickKnobRef.current) {
      joystickKnobRef.current.style.transform = 'translate(0px, 0px)';
    }
    if (joystickRingRef.current) {
      joystickRingRef.current.style.borderColor = '';
    }
  }, []);

  const handleJoystickPointerDown = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    joystickPointerIdRef.current = e.pointerId;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore unsupported synthetic pointer captures
    }
    startJoystickFromPointer(e.clientX, e.clientY);
  }, [startJoystickFromPointer]);

  const handleJoystickPointerMove = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    if (joystickPointerIdRef.current === e.pointerId) {
      updateJoystickFromPointer(e.clientX, e.clientY);
    }
  }, [updateJoystickFromPointer]);

  const handleJoystickPointerUp = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    if (joystickPointerIdRef.current === e.pointerId) {
      try {
        if (e.currentTarget.hasPointerCapture?.(e.pointerId)) {
          e.currentTarget.releasePointerCapture(e.pointerId);
        }
      } catch {
        // ignore
      }
      resetJoystick();
    }
  }, [resetJoystick]);

  const handleJoystickPointerCancel = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    if (joystickPointerIdRef.current === e.pointerId) {
      resetJoystick();
    }
  }, [resetJoystick]);

  const handleActionPointerDown = useCallback((e: React.PointerEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    actionPointerIdRef.current = e.pointerId;
    actionOriginClientRef.current = { x: e.clientX, y: e.clientY };
    actionAimAngleRef.current = undefined;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore unsupported synthetic pointer captures
    }
    touchInputRef.current.action = true;
    const previewSnap = touchPreviewRef.current;
    if (previewSnap && simRef.current?.player.hotbar[simRef.current.player.activeHotbarIndex]?.itemId === previewSnap.itemId) {
      edgeRef.current.placeTile = { tx: previewSnap.tx, ty: previewSnap.ty };
      edgeRef.current.touchSmart = true;
      clearTouchPreview();
    } else {
      edgeRef.current.placeTile = null;
    }
    edgeRef.current.actionJustPressed = true;
  }, [clearTouchPreview]);

  const handleActionPointerMove = useCallback((e: React.PointerEvent<HTMLButtonElement>) => {
    if (actionPointerIdRef.current !== e.pointerId || !actionOriginClientRef.current) return;
    const aim = computeActionButtonAimAngle(
      e.clientX - actionOriginClientRef.current.x,
      e.clientY - actionOriginClientRef.current.y,
      false,
      10,
    );
    actionAimAngleRef.current = aim;
    if (actionAimPipRef.current) {
      if (aim !== undefined) {
        const r = 18;
        actionAimPipRef.current.style.opacity = '1';
        actionAimPipRef.current.style.transform = `translate(${(Math.cos(aim) * r).toFixed(1)}px, ${(Math.sin(aim) * r).toFixed(1)}px)`;
      } else {
        actionAimPipRef.current.style.opacity = '0';
      }
    }
  }, []);

  const handleActionPointerUp = useCallback((e: React.PointerEvent<HTMLButtonElement>) => {
    if (actionPointerIdRef.current === e.pointerId) {
      try {
        if (e.currentTarget.hasPointerCapture?.(e.pointerId)) {
          e.currentTarget.releasePointerCapture(e.pointerId);
        }
      } catch {
        // ignore
      }
      actionPointerIdRef.current = null;
      actionOriginClientRef.current = null;
      actionAimAngleRef.current = undefined;
      if (actionAimPipRef.current) actionAimPipRef.current.style.opacity = '0';
      touchInputRef.current.action = false;
    }
  }, []);

  const handleActionPointerCancel = useCallback((e: React.PointerEvent<HTMLButtonElement>) => {
    if (actionPointerIdRef.current === e.pointerId) {
      actionPointerIdRef.current = null;
      actionOriginClientRef.current = null;
      actionAimAngleRef.current = undefined;
      if (actionAimPipRef.current) actionAimPipRef.current.style.opacity = '0';
      touchInputRef.current.action = false;
    }
  }, []);

  const handleCanvasPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const sim = simRef.current;
    if (
      screenStateRef.current !== 'playing' ||
      !sim ||
      techBookOpenRef.current ||
      petMenuOpenRef.current ||
      sim.inventoryOpen ||
      sim.openChestKey ||
      sim.openFurnaceKey ||
      sim.openWorkbenchKey ||
      sim.openGuideNpcId !== null ||
      sim.openPrimordialStoneIndex !== null ||
      sim.openPetId !== null ||
      sim.gameOver
    ) {
      hoverTileRef.current = null;
      return;
    }
    const worldPt = clientToWorld(e.clientX, e.clientY);
    hoverTileRef.current = worldPt ? { tx: worldPt.tx, ty: worldPt.ty } : null;

    if (mouseDownRef.current && worldPt && !buildDragRef.current) {
      const moveSlot = sim.player.hotbar[sim.player.activeHotbarIndex];
      const moveDef = moveSlot ? ITEM_DEFINITIONS[moveSlot.itemId] : null;
      const aimOriginY =
        moveDef?.toolKind === 'bow' || moveDef?.toolKind === 'staff' ? sim.player.y - 4 : sim.player.y;
      const nextAim = Math.atan2(worldPt.wy - aimOriginY, worldPt.wx - sim.player.x);
      mouseAimAngleRef.current = nextAim;
      if (
        (canvasToolHoldRef.current ||
          moveDef?.toolKind === 'bow' ||
          moveDef?.toolKind === 'staff' ||
          moveDef?.toolKind === 'sword') &&
        sim.player.swingPhase === 'idle'
      ) {
        sim.player.facingAngle = nextAim;
      }
    }

    const drag = buildDragRef.current;
    if (!drag || drag.pointerId !== e.pointerId || !worldPt) return;

    if (worldPt.tx !== drag.lastTile.tx || worldPt.ty !== drag.lastTile.ty) {
      if (worldPt.tx !== drag.startTile.tx || worldPt.ty !== drag.startTile.ty) {
        drag.moved = true;
      }
      drag.lastTile = { tx: worldPt.tx, ty: worldPt.ty };
      sim.player.facingAngle = Math.atan2(worldPt.wy - sim.player.y, worldPt.wx - sim.player.x);

      if (sim.buildMode) {
        sim.buildDragPreview = computeGuideLineTiles(
          sim,
          drag.itemId,
          drag.startTile,
          drag.lastTile,
          sim.placementRotation,
        );
      } else if (drag.moved) {
        const def = ITEM_DEFINITIONS[drag.itemId];
        const fp = def?.placeKind ? getStructureFootprint(def.placeKind, sim.placementRotation) : { w: 1, h: 1 };
        const needsPreviewFirst =
          drag.isTouch &&
          def?.category === 'placeable' &&
          !def.floorKind &&
          !def.groundKind &&
          (isGateStructureKind(def.placeKind) ||
            isStructureRotatable(def.placeKind) ||
            fp.w > 1 ||
            fp.h > 1);
        const isLinear1x1 =
          !needsPreviewFirst &&
          fp.w === 1 &&
          fp.h === 1 &&
          drag.itemId !== 'wheelbarrow' &&
          drag.itemId !== 'wood_boat';
        if (isLinear1x1) {
          if (!drag.paintedStart) {
            drag.paintedStart = true;
            const sk = tileKey(drag.startTile.tx, drag.startTile.ty);
            drag.lastPaintKey = sk;
            dragPaintQueueRef.current.push({ tx: drag.startTile.tx, ty: drag.startTile.ty, touchSmart: drag.isTouch });
          }
          const nk = tileKey(worldPt.tx, worldPt.ty);
          if (nk !== drag.lastPaintKey) {
            drag.lastPaintKey = nk;
            dragPaintQueueRef.current.push({ tx: worldPt.tx, ty: worldPt.ty, touchSmart: drag.isTouch });
          }
        }
      }
    }
  };

  const handleCanvasPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const sim = simRef.current;
    if (
      screenStateRef.current !== 'playing' ||
      !sim ||
      techBookOpenRef.current ||
      petMenuOpenRef.current ||
      sim.inventoryOpen ||
      sim.openChestKey ||
      sim.openFurnaceKey ||
      sim.openWorkbenchKey ||
      sim.openGuideNpcId !== null ||
      sim.openPrimordialStoneIndex !== null ||
      sim.openPetId !== null ||
      sim.gameOver
    ) {
      return;
    }
    const isTouch = e.pointerType !== 'mouse';
    lastPointerIsTouchRef.current = isTouch;
    const worldPt = clientToWorld(e.clientX, e.clientY);
    const activeSlot = sim.player.hotbar[sim.player.activeHotbarIndex];
    const activeDef = activeSlot ? ITEM_DEFINITIONS[activeSlot.itemId] : null;
    const isClickTileMode =
      activeDef?.category === 'placeable' ||
      activeDef?.category === 'seed' ||
      activeDef?.toolKind === 'hoe' ||
      activeDef?.toolKind === 'rod';

    // Direct canvas tap on Guide, existing Fence Gate, Mine Portal/Ladder, Pet, Chest, or Station
    if (worldPt && canTapInteractPoint(sim, worldPt.wx, worldPt.wy, isTouch, activeSlot?.itemId ?? null)) {
      clearTouchPreview();
      const tapRes = interactAtPoint(sim, worldPt.wx, worldPt.wy, isTouch);
      if (tapRes !== 'none') {
        applyInteractResult(tapRes);
        return;
      }
    }

    if (worldPt && isClickTileMode && activeSlot) {
      hoverTileRef.current = { tx: worldPt.tx, ty: worldPt.ty };
      const useDragOrPreview = (isTouch || sim.buildMode) && activeDef?.toolKind !== 'rod';
      if (useDragOrPreview) {
        sim.player.facingAngle = Math.atan2(worldPt.wy - sim.player.y, worldPt.wx - sim.player.x);
        buildDragRef.current = {
          pointerId: e.pointerId,
          isTouch,
          startTile: { tx: worldPt.tx, ty: worldPt.ty },
          lastTile: { tx: worldPt.tx, ty: worldPt.ty },
          moved: false,
          paintedStart: false,
          lastPaintKey: '',
          itemId: activeSlot.itemId,
        };
        try {
          e.currentTarget.setPointerCapture(e.pointerId);
        } catch {
          // ignore unsupported synthetic pointer captures
        }
        if (sim.buildMode) {
          sim.buildDragPreview = computeGuideLineTiles(
            sim,
            activeSlot.itemId,
            worldPt,
            worldPt,
            sim.placementRotation,
          );
        }
        return;
      }

      edgeRef.current.placeTile = { tx: worldPt.tx, ty: worldPt.ty };
      edgeRef.current.touchSmart = isTouch;
      edgeRef.current.actionJustPressed = true;
      return;
    }

    const isPreciseTool =
      activeDef?.toolKind === 'pick' ||
      activeDef?.toolKind === 'hammer' ||
      activeDef?.toolKind === 'shovel';

    if (worldPt && !isPreciseTool) {
      const pointRes = interactAtPoint(sim, worldPt.wx, worldPt.wy, isTouch);
      if (pointRes !== 'none') {
        applyInteractResult(pointRes);
        return;
      }
      const tileRes = interactAtTile(sim, worldPt.tx, worldPt.ty);
      if (tileRes !== 'none') {
        applyInteractResult(tileRes);
        return;
      }
    }

    if (worldPt && isPreciseTool) {
      hoverTileRef.current = { tx: worldPt.tx, ty: worldPt.ty };
    }
    const isRangedWeapon = activeDef?.toolKind === 'bow' || activeDef?.toolKind === 'staff';
    let clickAimAngle: number | undefined;
    if (worldPt) {
      const aimOriginY = isRangedWeapon ? sim.player.y - 4 : sim.player.y;
      clickAimAngle = Math.atan2(worldPt.wy - aimOriginY, worldPt.wx - sim.player.x);
      mouseAimAngleRef.current = clickAimAngle;
      if (sim.player.swingPhase === 'idle') {
        sim.player.facingAngle = clickAimAngle;
      }
    } else {
      mouseAimAngleRef.current = undefined;
    }
    mouseDownRef.current = true;
    canvasToolHoldRef.current =
      isPreciseTool ||
      activeDef?.toolKind === 'axe' ||
      activeDef?.toolKind === 'scythe';
    edgeRef.current.placeTile = isPreciseTool && worldPt ? { tx: worldPt.tx, ty: worldPt.ty } : null;
    edgeRef.current.touchSmart = false;
    edgeRef.current.aimAngle = clickAimAngle;
    edgeRef.current.actionJustPressed = true;
  };

  const handleCanvasPointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    mouseDownRef.current = false;
    canvasToolHoldRef.current = false;
    mouseAimAngleRef.current = undefined;
    const sim = simRef.current;
    const drag = buildDragRef.current;
    if (drag && drag.pointerId === e.pointerId) {
      buildDragRef.current = null;
      try {
        if (e.currentTarget.hasPointerCapture?.(e.pointerId)) {
          e.currentTarget.releasePointerCapture(e.pointerId);
        }
      } catch {
        // ignore
      }
      if (sim && e.type !== 'pointercancel' && e.type !== 'pointerleave') {
        if (sim.buildMode) {
          const guide =
            sim.buildDragPreview.length > 0
              ? sim.buildDragPreview
              : computeGuideLineTiles(sim, drag.itemId, drag.startTile, drag.lastTile, sim.placementRotation);
          sim.buildDragPreview = [];
          if (guide.length <= 1) {
            edgeRef.current.placeTile = { tx: drag.lastTile.tx, ty: drag.lastTile.ty };
            edgeRef.current.touchSmart = drag.isTouch;
            edgeRef.current.actionJustPressed = true;
          } else {
            commitBuildGuide(sim, guide);
            syncHudFromSim();
          }
        } else {
          const def = ITEM_DEFINITIONS[drag.itemId];
          const fp = def?.placeKind ? getStructureFootprint(def.placeKind, sim.placementRotation) : { w: 1, h: 1 };
          const needsPreviewFirst =
            drag.isTouch &&
            def?.category === 'placeable' &&
            !def.floorKind &&
            !def.groundKind &&
            (isGateStructureKind(def.placeKind) ||
              isStructureRotatable(def.placeKind) ||
              fp.w > 1 ||
              fp.h > 1);
          if (needsPreviewFirst) {
            const preview = getActionTargetPreview(sim, { tx: drag.lastTile.tx, ty: drag.lastTile.ty }, true);
            const prev = touchPreviewRef.current;
            if (
              prev &&
              prev.itemId === drag.itemId &&
              preview &&
              preview.valid &&
              preview.inRange &&
              Math.hypot(preview.tx - prev.tx, preview.ty - prev.ty) <= 1.25
            ) {
              edgeRef.current.placeTile = { tx: preview.tx, ty: preview.ty };
              edgeRef.current.touchSmart = true;
              edgeRef.current.actionJustPressed = true;
              touchPreviewRef.current = null;
              setTouchPreviewActive(false);
              hoverTileRef.current = null;
              return;
            }
            if (preview && preview.inRange) {
              touchPreviewRef.current = { tx: preview.tx, ty: preview.ty, itemId: drag.itemId };
              setTouchPreviewActive(true);
              hoverTileRef.current = { tx: preview.tx, ty: preview.ty };
              return;
            }
            clearTouchPreview();
            return;
          }
          const isLinear1x1 =
            fp.w === 1 &&
            fp.h === 1 &&
            drag.itemId !== 'wheelbarrow' &&
            drag.itemId !== 'wood_boat';
          if (!drag.moved || !isLinear1x1) {
            edgeRef.current.placeTile = { tx: drag.lastTile.tx, ty: drag.lastTile.ty };
            edgeRef.current.touchSmart = drag.isTouch;
            edgeRef.current.actionJustPressed = true;
          }
        }
      } else if (sim) {
        sim.buildDragPreview = [];
      }
    }
    if (e.pointerType !== 'mouse' && !touchPreviewRef.current) {
      hoverTileRef.current = null;
    }
  };

  const activeSlot = hud.hotbar[hud.activeHotbarIndex];
  const activeDef = activeSlot ? ITEM_DEFINITIONS[activeSlot.itemId] : null;
  const totalArrows =
    activeDef?.toolKind === 'bow'
      ? countTotalArrows(hud.hotbar, hud.backpack, hud.wheelbarrowSlots ?? [])
      : 0;

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#1e2d24]">
      <div
        data-landscape-mode="native"
        className="game-shell-container relative w-full h-full overflow-hidden bg-[#1e2d24] flex items-center justify-center touch-manipulation"
      >
        <canvas
          ref={canvasRef}
          data-testid="game-canvas"
          onPointerMove={handleCanvasPointerMove}
          onPointerDown={handleCanvasPointerDown}
          onPointerUp={handleCanvasPointerUp}
          onPointerCancel={handleCanvasPointerUp}
          onPointerLeave={(e) => {
            hoverTileRef.current = null;
            handleCanvasPointerUp(e);
          }}
          className="pixel-canvas w-full h-full object-cover block touch-none"
        />

        {/* TITLE SCREEN */}
        {screenState === 'title' && (
          <>
            {titleMenuView === 'main' && (
              <div
                className="absolute inset-0 z-20 flex flex-col items-center justify-between py-3 sm:py-5 px-5 pointer-events-none"
                aria-label="Pantalla de inicio"
              >

                <div className="flex flex-col items-center gap-2 sm:gap-3 mt-0 sm:mt-1 pointer-events-auto">
                  <div className="w-[240px] sm:w-[310px] lg:w-[370px]">
                    <TitleEmblemSvg />
                  </div>

                  <div className="flex flex-col items-stretch gap-2 w-[264px] sm:w-[300px] mt-1">
                    <button
                      type="button"
                      data-start="true"
                      data-testid="btn-menu-play"
                      onClick={handleStartGame}
                      className="pixel-btn bg-[#4d9641] text-[#fffef5] px-6 py-2 text-base sm:text-xl font-bold tracking-wide whitespace-nowrap cursor-pointer"
                    >
                      Jugar
                    </button>
                    <button
                      type="button"
                      data-testid="btn-menu-settings"
                      onClick={() => setTitleMenuView('settings')}
                      className="pixel-btn bg-[#d98c3f] text-[#24160c] px-5 py-1.5 text-sm sm:text-base font-bold tracking-wide whitespace-nowrap cursor-pointer"
                    >
                      Configuración
                    </button>
                    <button
                      type="button"
                      data-testid="btn-menu-controls"
                      onClick={() => {
                        setControlsReturnTo('main');
                        setTitleMenuView('controls_editor');
                      }}
                      className="pixel-btn bg-[#f4e7c8] text-[#2b1b10] px-4 py-1.5 text-sm sm:text-base font-bold tracking-wide whitespace-nowrap cursor-pointer"
                    >
                      Personalizar Controles
                    </button>
                  </div>
                </div>

                <div className="pixel-panel-dark px-3.5 py-1.5 text-[11px] sm:text-sm text-[#f4e4bc] tracking-wide text-center">
                  Tala árboles · Mina piedra · Explora aldeas y templos · Sobrevive a la noche
                </div>
              </div>
            )}

            {titleMenuView === 'character' && (
              <CharacterSelectModal
                characters={profiles.characters}
                selectedCharacterId={profiles.selectedCharacterId}
                onSelectCharacter={handleSelectCharacter}
                onCreateNew={() => {
                  setEditingCharacterId('new');
                  setTitleMenuView('character_creator');
                }}
                onEditCharacter={(id) => {
                  setEditingCharacterId(id);
                  setTitleMenuView('character_creator');
                }}
                onDeleteCharacter={handleDeleteCharacter}
                onContinue={() => setTitleMenuView('world')}
                onBack={() => setTitleMenuView('main')}
              />
            )}

            {titleMenuView === 'character_creator' && (
              <CharacterCreatorModal
                mode={editingCharacterId === 'new' || !editingCharacterId ? 'create' : 'edit'}
                initialProfile={
                  editingCharacterId && editingCharacterId !== 'new'
                    ? profiles.characters.find((c) => c.id === editingCharacterId)
                    : undefined
                }
                defaultSlotNumber={profiles.characters.length + 1}
                onSave={handleSaveCharacter}
                onCancel={() => {
                  setEditingCharacterId(null);
                  setTitleMenuView('character');
                }}
              />
            )}

            {titleMenuView === 'world' && (
              <WorldSelectModal
                character={
                  profiles.characters.find((c) => c.id === profiles.selectedCharacterId) ??
                  profiles.characters[0]
                }
                worlds={profiles.worlds}
                selectedWorldId={profiles.selectedWorldId}
                onSelectWorld={handleSelectWorld}
                onEnterWorld={handleEnterSelectedWorld}
                onBack={() => setTitleMenuView('character')}
              />
            )}

            {titleMenuView === 'settings' && (
              <SettingsModal
                settings={settings}
                onUpdateSettings={handleUpdateSettings}
                onOpenControlsEditor={() => {
                  setControlsReturnTo('settings');
                  setTitleMenuView('controls_editor');
                }}
                onClose={() => setTitleMenuView('main')}
              />
            )}

            {titleMenuView === 'controls_editor' && (
              <ControlCustomizerOverlay
                settings={settings}
                onSave={(next) => {
                  handleUpdateSettings(next);
                  setTitleMenuView(controlsReturnTo);
                }}
                onCancel={() => setTitleMenuView(controlsReturnTo)}
              />
            )}
          </>
        )}

        {/* MINIMALIST SURVIVAL HUD WITH COMFORTABLE INSETS */}
        {screenState === 'playing' && (
          <GameHud
            hud={hud}
            settings={settings}
            petMenuOpen={petMenuOpen}
            techBookOpen={techBookOpen}
            journalOpen={journalOpen}
            touchPreviewActive={touchPreviewActive}
            totalArrows={totalArrows}
            joystickBaseRef={joystickBaseRef}
            joystickFloatRef={joystickFloatRef}
            joystickRingRef={joystickRingRef}
            joystickKnobRef={joystickKnobRef}
            actionAimPipRef={actionAimPipRef}
            onClearGuide={handleClearGuide}
            onToggleBuildMode={handleToggleBuildMode}
            onToggleSmartCursor={handleToggleSmartCursor}
            onTogglePets={handleTogglePets}
            onToggleTechBook={handleToggleTechBook}
            onToggleMute={handleToggleMute}
            onPause={handlePauseGame}
            onSelectHotbar={handleSelectHotbar}
            onToggleInventory={handleToggleInventory}
            onRotatePiece={handleRotatePiece}
            onInteract={handleInteract}
            onDashPointerDown={handleDashPointerDown}
            onJoystickPointerDown={handleJoystickPointerDown}
            onJoystickPointerMove={handleJoystickPointerMove}
            onJoystickPointerUp={handleJoystickPointerUp}
            onJoystickPointerCancel={handleJoystickPointerCancel}
            onActionPointerDown={handleActionPointerDown}
            onActionPointerMove={handleActionPointerMove}
            onActionPointerUp={handleActionPointerUp}
            onActionPointerCancel={handleActionPointerCancel}
          />
        )}

        {/* INVENTORY & CRAFTING MODAL */}
        {screenState === 'playing' &&
          hud.inventoryOpen &&
          !hud.openChestKey &&
          !hud.openFurnaceKey &&
          !hud.openWorkbenchKey &&
          hud.openGuideNpcId === null &&
          hud.openPrimordialStoneIndex === null &&
          hud.openPetId === null &&
          !petMenuOpen &&
          !hud.gameOver && (
          <InventoryModal
            hotbar={hud.hotbar}
            backpack={hud.backpack}
            wheelbarrowSlots={hud.wheelbarrowSlots}
            equipment={hud.equipment}
            accessories={hud.accessories}
            hasAttachedWheelbarrow={hud.hasAttachedWheelbarrow}
            backpackUnlocked={hud.backpackUnlocked}
            activeItemId={hud.selectedItemId}
            appearance={
              (
                profiles.characters.find((c) => c.id === profiles.selectedCharacterId) ??
                profiles.characters[0]
              )?.appearance
            }
            unlockedRecipeIds={hud.unlockedRecipeIds}
            nearWorkbench={hud.nearWorkbench}
            nearCampfire={hud.nearCampfire}
            nearFurnace={hud.nearFurnace}
            nearAnvil={hud.nearAnvil}
            nearAlchemyTable={hud.nearAlchemyTable}
            nearLoom={hud.nearLoom}
            nearArcaneTable={hud.nearArcaneTable}
            nearWater={hud.nearWater}
            initialTab={inventoryTab}
            onSwapSlots={handleSwapSlots}
            onEquipGear={handleEquipGear}
            onUnequipGear={handleUnequipGear}
            onEquipBackpack={handleEquipBackpack}
            onUnequipBackpack={handleUnequipBackpack}
            onEquipAccessory={handleEquipAccessory}
            onUnequipAccessory={handleUnequipAccessory}
            onConsumeFood={handleConsumeFood}
            onTrashSlot={handleTrashSlot}
            onDropSlot={handleDropSlot}
            onCraft={handleCraft}
            onClose={handleToggleInventory}
          />
        )}

        {/* CHEST MODAL */}
        {screenState === 'playing' && hud.openChestKey && hud.openChestSlots && !hud.gameOver && (
          <ChestModal
            chestSlots={hud.openChestSlots}
            hotbar={hud.hotbar}
            backpack={hud.backpack}
            wheelbarrowSlots={hud.wheelbarrowSlots}
            backpackUnlocked={hud.backpackUnlocked}
            onSwapChestSlot={handleSwapChestSlot}
            onQuickMove={handleQuickMoveChest}
            onTrashSlot={handleTrashChestSlot}
            onDropSlot={handleDropChestSlot}
            onConsumeFood={handleConsumeFood}
            onClose={handleCloseChest}
          />
        )}

        {/* FURNACE MODAL */}
        {screenState === 'playing' && hud.openFurnaceKey && hud.openFurnaceState && !hud.gameOver && (
          <FurnaceModal
            furnace={hud.openFurnaceState}
            hotbar={hud.hotbar}
            backpack={hud.backpack}
            wheelbarrowSlots={hud.wheelbarrowSlots}
            backpackUnlocked={hud.backpackUnlocked}
            onSwapSlot={handleSwapFurnaceSlot}
            onQuickMove={handleQuickMoveFurnace}
            onCollectOutput={handleCollectFurnaceOutput}
            onTrashSlot={handleTrashFurnaceSlot}
            onDropSlot={handleDropFurnaceSlot}
            onConsumeFood={handleConsumeFood}
            onClose={handleCloseFurnace}
          />
        )}

        {/* WORKBENCH / STATION CRAFTING MODAL */}
        {screenState === 'playing' && hud.openWorkbenchKey && !hud.gameOver && (
          <WorkbenchModal
            stationKind={hud.openStationKind ?? 'workbench'}
            hotbar={hud.hotbar}
            backpack={hud.backpack}
            wheelbarrowSlots={hud.wheelbarrowSlots}
            backpackUnlocked={hud.backpackUnlocked}
            unlockedRecipeIds={hud.unlockedRecipeIds}
            nearWater={hud.nearWater}
            onSwapSlots={handleSwapSlots}
            onTrashSlot={handleTrashSlot}
            onDropSlot={handleDropSlot}
            onConsumeFood={handleConsumeFood}
            onCraft={handleCraft}
            onClose={handleCloseWorkbench}
          />
        )}

        {/* GUIDE NPC DIALOGUE & ITEM RECIPE LOOKUP MODAL */}
        {screenState === 'playing' && hud.openGuideNpcId !== null && hud.openGuideNpc && !hud.gameOver && (
          <GuideModal
            npc={hud.openGuideNpc}
            hotbar={hud.hotbar}
            backpack={hud.backpack}
            wheelbarrowSlots={hud.wheelbarrowSlots}
            discoveredItems={hud.discoveredItems}
            firstBossDefeated={hud.firstBossDefeated}
            onClose={handleCloseGuide}
          />
        )}

        {/* PRIMORDIAL STONE LORE TABLET MODAL */}
        {screenState === 'playing' && hud.openPrimordialStoneIndex !== null && !hud.gameOver && (
          <PrimordialStoneModal
            stoneIndex={hud.openPrimordialStoneIndex}
            brokenStones={hud.brokenPrimordialStones}
            readStones={hud.readPrimordialStones}
            onClose={handleClosePrimordialStone}
          />
        )}

        {/* PET COMPANION & SADDLEBAG MODAL */}
        {screenState === 'playing' &&
          (hud.openPetId !== null || petMenuOpen) &&
          !hud.openChestKey &&
          !hud.openFurnaceKey &&
          !hud.openWorkbenchKey &&
          hud.openGuideNpcId === null &&
          hud.openPrimordialStoneIndex === null &&
          !hud.gameOver && (
            <PetModal
              pets={hud.pets}
              initialPetId={hud.openPetId}
              maxActivePets={hud.maxActivePets}
              hotbar={hud.hotbar}
              backpack={hud.backpack}
              wheelbarrowSlots={hud.wheelbarrowSlots}
              backpackUnlocked={hud.backpackUnlocked}
              onSelectMode={handleSelectPetMode}
              onRenamePet={handleRenamePet}
              onFeedPet={handleFeedPet}
              onShearPet={handleShearPet}
              onReleasePet={handleReleasePet}
              onSwapBagSlot={handleSwapPetBagSlot}
              onQuickMoveBagSlot={handleQuickMovePetBagSlot}
              onTrashBagSlot={handleTrashPetBagSlot}
              onDropBagSlot={handleDropPetBagSlot}
              onClose={handleClosePet}
            />
          )}

        {/* TECH BOOK MODAL */}
        {screenState === 'playing' &&
          techBookOpen &&
          !hud.inventoryOpen &&
          !hud.openChestKey &&
          !hud.openFurnaceKey &&
          !hud.openWorkbenchKey &&
          hud.openGuideNpcId === null &&
          hud.openPrimordialStoneIndex === null &&
          hud.openPetId === null &&
          !petMenuOpen &&
          !hud.gameOver && (
            <TechBookModal
              progress={{
                discoveredItems: hud.discoveredItems,
                placedStructures: hud.placedStructureKinds,
                unlockedRecipeIds: hud.unlockedRecipeIds,
                backpackUnlocked: hud.backpackUnlocked,
                hasFarmPlot: hud.hasFarmPlot,
                treesChopped: hud.treesChopped,
                monstersDefeated: hud.monstersDefeated,
                itemsCrafted: hud.itemsCrafted,
                firstBossDefeated: hud.firstBossDefeated,
              }}
              objectives={hud.objectives}
              hudTrackerPinned={journalOpen}
              onToggleHudTracker={() => setJournalOpen((v) => !v)}
              onClose={() => {
                setTechBookOpen(false);
                clearInputs();
              }}
            />
          )}

        {/* GAME OVER MODAL */}
        {screenState === 'playing' && hud.gameOver && (
          <div
            className="absolute inset-0 z-30 flex items-center justify-center bg-[#180d0b]/80 p-4"
            role="dialog"
            aria-modal="true"
            aria-label="Fin de la partida"
            data-testid="gameover-modal"
          >
            <div className="pixel-panel w-full max-w-sm p-5 text-[#2b1b10] text-center">
              <h2 className="text-2xl sm:text-3xl font-bold text-[#a32c2c]">¡Has caído!</h2>
              <p className="text-xs sm:text-sm text-[#5c3e26] mt-1 mb-4">
                Sobreviviste hasta el Día {hud.dayNumber} · {hud.treesChopped} árboles ·{' '}
                {hud.monstersDefeated} enemigos
              </p>
              <div className="flex flex-col gap-2">
                <button
                  type="button"
                  data-testid="btn-respawn"
                  onClick={handleRespawn}
                  className="pixel-btn bg-[#4d9641] text-[#fffef5] py-2 text-base font-bold cursor-pointer"
                >
                  Revivir en campamento
                </button>
                <button
                  type="button"
                  data-testid="btn-new-world"
                  onClick={handleResetWorld}
                  className="pixel-btn bg-[#d98c3f] text-[#24160c] py-2 text-sm font-bold cursor-pointer"
                >
                  Nuevo mundo
                </button>
              </div>
            </div>
          </div>
        )}

        {/* PAUSE MODAL */}
        {screenState === 'paused' && pauseSubView === 'none' && (
          <div
            className="absolute inset-0 z-30 flex items-center justify-center bg-[#18110b]/70 p-4"
            role="dialog"
            aria-modal="true"
            aria-label="Juego en pausa"
          >
            <div className="pixel-panel w-full max-w-sm p-5 text-[#2b1b10]">
              <h2 className="text-2xl font-bold text-center">Pausa</h2>

              <div className="grid grid-cols-3 gap-2 my-3">
                <div className="bg-[#fbf3df] border-2 border-[#754f30] p-2 text-center">
                  <div className="text-[11px] text-[#6b492e]">Día</div>
                  <div className="text-base font-bold tabular-nums">{hud.dayNumber}</div>
                </div>
                <div className="bg-[#fbf3df] border-2 border-[#754f30] p-2 text-center">
                  <div className="text-[11px] text-[#6b492e]">Árboles</div>
                  <div className="text-base font-bold tabular-nums">{hud.treesChopped}</div>
                </div>
                <div className="bg-[#fbf3df] border-2 border-[#754f30] p-2 text-center">
                  <div className="text-[11px] text-[#6b492e]">Crafteos</div>
                  <div className="text-base font-bold tabular-nums">{hud.itemsCrafted}</div>
                </div>
              </div>

              <div className="flex flex-col gap-2">
                <button
                  type="button"
                  onClick={() => transitionScreen('playing')}
                  className="pixel-btn bg-[#4d9641] text-[#fffef5] py-2 text-base font-bold cursor-pointer"
                >
                  Continuar
                </button>
                <button
                  type="button"
                  data-testid="btn-pause-settings"
                  onClick={() => setPauseSubView('settings')}
                  className="pixel-btn bg-[#e8c682] text-[#2b1b10] py-2 text-sm font-bold cursor-pointer"
                >
                  Configuración
                </button>
                <button
                  type="button"
                  data-testid="btn-pause-controls"
                  onClick={() => setPauseSubView('controls_editor')}
                  className="pixel-btn bg-[#d98c3f] text-[#24160c] py-2 text-sm font-bold cursor-pointer"
                >
                  Personalizar Controles
                </button>
                <button
                  type="button"
                  onClick={handleResetWorld}
                  className="pixel-btn bg-[#e3d2ae] text-[#2b1b10] py-2 text-sm font-bold cursor-pointer"
                >
                  Reiniciar mundo
                </button>
                <button
                  type="button"
                  onClick={() => transitionScreen('title')}
                  className="pixel-btn bg-[#e3d2ae] text-[#2b1b10] py-2 text-sm font-bold cursor-pointer"
                >
                  Volver al inicio
                </button>
              </div>
            </div>
          </div>
        )}

        {screenState === 'paused' && pauseSubView === 'settings' && (
          <SettingsModal
            settings={settings}
            onUpdateSettings={handleUpdateSettings}
            onOpenControlsEditor={() => setPauseSubView('controls_editor')}
            onClose={() => setPauseSubView('none')}
          />
        )}

        {screenState === 'paused' && pauseSubView === 'controls_editor' && (
          <ControlCustomizerOverlay
            settings={settings}
            onSave={(next) => {
              handleUpdateSettings(next);
              setPauseSubView('none');
            }}
            onCancel={() => setPauseSubView('none')}
          />
        )}

      </div>
    </div>
  );
}
