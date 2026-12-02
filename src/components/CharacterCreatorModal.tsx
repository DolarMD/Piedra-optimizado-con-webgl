import { useEffect, useMemo, useState } from 'react';
import { ACCESSORY_SIZE, EQUIPMENT_SLOT_LABELS, ITEM_DEFINITIONS } from '../game/items';
import {
  BASE_OUTFIT_STYLES,
  BODY_BUILDS,
  BOOT_COLORS,
  CHARACTER_TITLES,
  type CharacterAppearance,
  type CharacterProfile,
  type CharacterStarterGear,
  EYE_COLORS,
  EYE_STYLES,
  FACE_DETAIL_STYLES,
  FACIAL_HAIR_STYLES,
  HAIR_COLORS,
  HAIR_STYLES,
  HAT_BAND_COLORS,
  HAT_COLORS,
  PANTS_COLORS,
  SHIRT_COLORS,
  SKIN_TONES,
  STARTER_HAT_STYLES,
  createDefaultStarterGear,
  isStarterGearEmpty,
  normalizeCharacterAppearance,
  normalizeCharacterStarterGear,
  randomizeCharacterAppearance,
  resolveStarterGearVisuals,
} from '../game/profiles';
import type { EquipSlotKind, ItemDefinition, ItemId } from '../game/types';
import { CharacterPreviewCanvas, PREVIEW_DIRECTIONS } from './CharacterPreviewCanvas';
import {
  AccessorySlotIcon,
  CapeSlotIcon,
  ChestSlotIcon,
  HeadSlotIcon,
  ItemIcon,
  LegsSlotIcon,
} from './PixelIcons';

type CreatorTab = 'body' | 'hair' | 'face' | 'gear' | 'outfit' | 'hat';
type GearSlotTab = EquipSlotKind | 'accessories';

const CREATOR_TABS: Array<{ id: CreatorTab; label: string }> = [
  { id: 'body', label: 'Cuerpo' },
  { id: 'hair', label: 'Pelo' },
  { id: 'face', label: 'Rostro' },
  { id: 'gear', label: 'Ropa' },
  { id: 'outfit', label: 'Base' },
  { id: 'hat', label: 'Gorro' },
];

const GEAR_SLOT_TABS: Array<{ id: GearSlotTab; shortLabel: string; label: string }> = [
  { id: 'head', shortLabel: 'Sombrero', label: EQUIPMENT_SLOT_LABELS.head },
  { id: 'chest', shortLabel: 'Torso', label: EQUIPMENT_SLOT_LABELS.chest },
  { id: 'boots', shortLabel: 'Botas', label: EQUIPMENT_SLOT_LABELS.boots },
  { id: 'cape', shortLabel: 'Capa', label: EQUIPMENT_SLOT_LABELS.cape },
  { id: 'accessories', shortLabel: 'Accesorios', label: 'Bufandas, gafas y accesorios' },
];

const VISUAL_ACCESSORY_PRIORITY: ItemId[] = [
  'red_scarf',
  'blue_scarf',
  'amber_scarf',
  'adventurer_goggles',
  'utility_belt',
];

interface SwatchPickerProps {
  label: string;
  colors: Array<{ label: string; hex: string }>;
  value: string;
  onChange: (hex: string) => void;
  testIdPrefix: string;
}

function ColorSwatchPicker({
  label,
  colors,
  value,
  onChange,
  testIdPrefix,
}: SwatchPickerProps) {
  const normalizedValue = value.toLowerCase();
  return (
    <div className="flex flex-col gap-1">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-bold text-[#5c3e26]">{label}</span>
        <span className="text-[10px] font-semibold text-[#7d5838] tabular-nums uppercase">
          {colors.find((c) => c.hex.toLowerCase() === normalizedValue)?.label ?? value}
        </span>
      </div>
      <div className="flex flex-wrap items-center gap-1.5">
        {colors.map((swatch, idx) => {
          const active = swatch.hex.toLowerCase() === normalizedValue;
          return (
            <button
              key={swatch.hex}
              type="button"
              data-testid={`${testIdPrefix}-${idx}`}
              title={swatch.label}
              aria-label={`${label}: ${swatch.label}`}
              aria-pressed={active}
              onClick={() => onChange(swatch.hex)}
              className={`w-7 h-7 sm:w-8 sm:h-8 border-2 cursor-pointer transition-transform ${
                active
                  ? 'border-[#24160c] ring-2 ring-[#4d9641] scale-105'
                  : 'border-[#5c3e26] hover:scale-105'
              }`}
              style={{ backgroundColor: swatch.hex }}
            />
          );
        })}
        <label
          title="Color personalizado"
          className="w-7 h-7 sm:w-8 sm:h-8 border-2 border-dashed border-[#6b492e] bg-[#f4e7c8] flex items-center justify-center text-xs font-bold text-[#4a301c] cursor-pointer hover:bg-[#fff4d9]"
        >
          <span>+</span>
          <input
            type="color"
            aria-label={`${label}: color personalizado`}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            className="sr-only"
          />
        </label>
      </div>
    </div>
  );
}

interface StyleOptionPickerProps<T extends string> {
  label: string;
  options: Array<{ id: T; label: string }>;
  value: T;
  onChange: (id: T) => void;
  testIdPrefix: string;
}

function StyleOptionPicker<T extends string>({
  label,
  options,
  value,
  onChange,
  testIdPrefix,
}: StyleOptionPickerProps<T>) {
  return (
    <div className="flex flex-col gap-1">
      <span className="text-[11px] font-bold text-[#5c3e26]">{label}</span>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
        {options.map((opt) => {
          const active = opt.id === value;
          return (
            <button
              key={opt.id}
              type="button"
              data-testid={`${testIdPrefix}-${opt.id}`}
              aria-pressed={active}
              onClick={() => onChange(opt.id)}
              className={`min-h-[34px] px-2 py-1 text-xs font-bold border-2 cursor-pointer whitespace-nowrap truncate transition-colors ${
                active
                  ? 'bg-[#4d9641] text-[#fffef5] border-[#24160c]'
                  : 'bg-[#ead8b1] text-[#2b1b10] border-[#754f30] hover:bg-[#f4e7c8]'
              }`}
            >
              {opt.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

interface CharacterCreatorModalProps {
  mode: 'create' | 'edit';
  initialProfile?: CharacterProfile;
  defaultSlotNumber: number;
  onSave: (payload: {
    name: string;
    title: string;
    appearance: CharacterAppearance;
    starterGear: CharacterStarterGear;
  }) => void;
  onCancel: () => void;
}

export function CharacterCreatorModal({
  mode,
  initialProfile,
  defaultSlotNumber,
  onSave,
  onCancel,
}: CharacterCreatorModalProps) {
  const [name, setName] = useState(() =>
    initialProfile ? initialProfile.name : `Aventurero ${defaultSlotNumber}`,
  );
  const [title, setTitle] = useState(() =>
    initialProfile ? initialProfile.title : CHARACTER_TITLES[0],
  );
  const [appearance, setAppearance] = useState<CharacterAppearance>(() =>
    normalizeCharacterAppearance(initialProfile?.appearance),
  );
  const [starterGear, setStarterGear] = useState<CharacterStarterGear>(() =>
    normalizeCharacterStarterGear(initialProfile?.starterGear),
  );
  const [activeTab, setActiveTab] = useState<CreatorTab>('body');
  const [gearSlotTab, setGearSlotTab] = useState<GearSlotTab>('head');
  const [focusedGearItemId, setFocusedGearItemId] = useState<ItemId | null>(null);
  const [dirIndex, setDirIndex] = useState(0);
  const [walking, setWalking] = useState(true);
  const [autoSpin, setAutoSpin] = useState(false);

  const previewEquipment = useMemo(
    () => resolveStarterGearVisuals(starterGear, false),
    [starterGear],
  );

  const gearItemsByTab = useMemo(() => {
    const all = Object.values(ITEM_DEFINITIONS);
    if (gearSlotTab === 'accessories') {
      const prioritySet = new Set<ItemId>(VISUAL_ACCESSORY_PRIORITY);
      const priority = VISUAL_ACCESSORY_PRIORITY.map((id) => ITEM_DEFINITIONS[id]);
      const rest = all.filter((d) => d.category === 'accessory' && !prioritySet.has(d.id));
      return [...priority, ...rest];
    }
    return all.filter((d) => d.category === 'clothing' && d.equipSlot === gearSlotTab);
  }, [gearSlotTab]);

  useEffect(() => {
    if (!autoSpin) return;
    const id = window.setInterval(() => {
      setDirIndex((prev) => (prev + 1) % 4);
    }, 1050);
    return () => window.clearInterval(id);
  }, [autoSpin]);

  const updateAppearance = <K extends keyof CharacterAppearance>(
    key: K,
    val: CharacterAppearance[K],
  ) => {
    setAppearance((prev) => ({ ...prev, [key]: val }));
  };

  const handleToggleGearItem = (def: ItemDefinition) => {
    setFocusedGearItemId(def.id);
    if (def.category === 'accessory') {
      setStarterGear((prev) => {
        const exists = prev.accessories.includes(def.id);
        if (exists) {
          return { ...prev, accessories: prev.accessories.filter((id) => id !== def.id) };
        }
        const next = [...prev.accessories, def.id];
        if (next.length > ACCESSORY_SIZE) next.shift();
        return { ...prev, accessories: next };
      });
      return;
    }
    if (def.category === 'clothing' && def.equipSlot) {
      const slot = def.equipSlot;
      setStarterGear((prev) => ({
        ...prev,
        [slot]: prev[slot] === def.id ? null : def.id,
      }));
    }
  };

  const handleClearGearSlot = (slot: GearSlotTab) => {
    setStarterGear((prev) => {
      if (slot === 'accessories') return { ...prev, accessories: [] };
      return { ...prev, [slot]: null };
    });
  };

  const handleRandomize = () => {
    setAppearance(randomizeCharacterAppearance());
  };

  const handleCycleTitle = () => {
    const idx = CHARACTER_TITLES.indexOf(title);
    const next = CHARACTER_TITLES[(idx + 1) % CHARACTER_TITLES.length];
    setTitle(next);
  };

  const handleSubmit = () => {
    const finalName = name.trim().slice(0, 24) || `Aventurero ${defaultSlotNumber}`;
    const finalTitle = title.trim().slice(0, 32) || CHARACTER_TITLES[0];
    onSave({
      name: finalName,
      title: finalTitle,
      appearance,
      starterGear: normalizeCharacterStarterGear(starterGear),
    });
  };

  return (
    <div
      className="absolute inset-0 z-30 flex items-center justify-center bg-[#18110b]/75 p-2 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={mode === 'create' ? 'Crear personaje' : 'Editar personaje'}
      data-testid="character-creator-modal"
    >
      <div className="pixel-panel w-full max-w-[780px] h-full max-h-[95%] flex flex-col p-2.5 sm:p-3.5 text-[#2b1b10]">
        {/* Header Bar */}
        <div className="flex items-center justify-between gap-2 pb-2 border-b-2 border-[#c89d66] shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <h2 className="text-base sm:text-xl font-bold leading-none truncate">
              {mode === 'create' ? 'Crear Personaje' : 'Editar Personaje'}
            </h2>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              data-testid="btn-creator-random"
              onClick={handleRandomize}
              className="pixel-btn bg-[#e3a83b] text-[#24160c] px-2.5 py-1 text-xs font-bold cursor-pointer whitespace-nowrap shrink-0"
            >
              Aleatorio
            </button>
            <button
              type="button"
              data-testid="btn-creator-cancel"
              onClick={onCancel}
              className="pixel-btn bg-[#e3d2ae] text-[#2b1b10] px-2.5 py-1 text-xs font-bold cursor-pointer whitespace-nowrap shrink-0"
            >
              Cancelar
            </button>
            <button
              type="button"
              data-testid="btn-creator-save"
              onClick={handleSubmit}
              className="pixel-btn bg-[#4d9641] text-[#fffef5] px-3.5 py-1 text-xs sm:text-sm font-bold cursor-pointer whitespace-nowrap shrink-0"
            >
              Guardar
            </button>
          </div>
        </div>

        {/* Main Workspace: Left Live Preview + Right Terraria Tabs */}
        <div className="char-creator-grid flex-1 min-h-0 pt-2">
          {/* Left Stage: Animated Preview + Name/Title */}
          <div className="bg-[#ebd8b0] border-2 border-[#754f30] p-2 flex flex-col justify-between gap-1.5 min-h-0 overflow-y-auto">
            <div className="flex flex-col items-center gap-1">
              <div className="char-preview-box relative w-[152px] h-[152px] sm:w-[168px] sm:h-[168px] bg-[#3d281b] border-2 border-[#24160c] flex items-center justify-center overflow-hidden shrink-0">
                <CharacterPreviewCanvas
                  appearance={appearance}
                  equipment={previewEquipment}
                  directionIndex={dirIndex}
                  walking={walking}
                  autoSpin={false}
                  showPedestal={true}
                  className="w-full h-full object-contain"
                />
                <span className="absolute top-1 left-1 bg-[#24160c]/80 text-[#f4e6c3] text-[10px] font-bold px-1.5 py-0.5 leading-none">
                  {PREVIEW_DIRECTIONS[dirIndex].label}
                </span>
              </div>

              {/* Preview Controls */}
              <div className="flex items-center justify-center gap-1 w-full">
                <button
                  type="button"
                  data-testid="btn-preview-turn-left"
                  aria-label="Girar a la izquierda"
                  onClick={() => {
                    setAutoSpin(false);
                    setDirIndex((d) => (d + 3) % 4);
                  }}
                  className="pixel-btn bg-[#f4e7c8] text-[#2b1b10] w-8 h-7 text-xs font-bold cursor-pointer shrink-0"
                >
                  ◀
                </button>
                <button
                  type="button"
                  data-testid="btn-preview-walk"
                  aria-pressed={walking}
                  onClick={() => setWalking((w) => !w)}
                  className={`pixel-btn px-2 h-7 text-[11px] font-bold cursor-pointer whitespace-nowrap shrink-0 ${
                    walking ? 'bg-[#4d9641] text-[#fffef5]' : 'bg-[#e3d2ae] text-[#2b1b10]'
                  }`}
                >
                  {walking ? 'Caminar' : 'Quieto'}
                </button>
                <button
                  type="button"
                  data-testid="btn-preview-spin"
                  aria-pressed={autoSpin}
                  onClick={() => setAutoSpin((s) => !s)}
                  className={`pixel-btn px-2 h-7 text-[11px] font-bold cursor-pointer whitespace-nowrap shrink-0 ${
                    autoSpin ? 'bg-[#d98c3f] text-[#24160c]' : 'bg-[#e3d2ae] text-[#2b1b10]'
                  }`}
                >
                  Girar
                </button>
                <button
                  type="button"
                  data-testid="btn-preview-turn-right"
                  aria-label="Girar a la derecha"
                  onClick={() => {
                    setAutoSpin(false);
                    setDirIndex((d) => (d + 1) % 4);
                  }}
                  className="pixel-btn bg-[#f4e7c8] text-[#2b1b10] w-8 h-7 text-xs font-bold cursor-pointer shrink-0"
                >
                  ▶
                </button>
              </div>
            </div>

            {/* Name & Title */}
            <div className="flex flex-col gap-1">
              <label className="flex flex-col gap-0.5">
                <span className="text-[10px] font-bold uppercase text-[#5c3e26] leading-none">
                  Nombre
                </span>
                <input
                  type="text"
                  data-testid="input-char-name"
                  maxLength={24}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Tu nombre"
                  className="w-full bg-[#fffaf0] border-2 border-[#754f30] px-2 py-1 text-xs font-bold text-[#2b1b10] focus:outline-none focus:border-[#24160c]"
                />
              </label>

              <div className="flex flex-col gap-0.5">
                <span className="text-[10px] font-bold uppercase text-[#5c3e26] leading-none">
                  Título
                </span>
                <div className="flex items-center gap-1">
                  <input
                    type="text"
                    data-testid="input-char-title"
                    maxLength={32}
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Aventurero"
                    className="min-w-0 flex-1 bg-[#fffaf0] border-2 border-[#754f30] px-2 py-1 text-[11px] font-semibold text-[#2b1b10] focus:outline-none focus:border-[#24160c]"
                  />
                  <button
                    type="button"
                    data-testid="btn-cycle-title"
                    title="Cambiar título sugerido"
                    aria-label="Cambiar título sugerido"
                    onClick={handleCycleTitle}
                    className="pixel-btn bg-[#e3c388] text-[#2b1b10] px-2 py-1 text-xs font-bold cursor-pointer shrink-0"
                  >
                    ↻
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Right Column: Category Tabs + Trait Controls */}
          <div className="flex flex-col min-h-0 gap-1.5">
            {/* Category Tabs */}
            <div className="flex items-center gap-1 overflow-x-auto pb-0.5 shrink-0" role="tablist">
              {CREATOR_TABS.map((tab) => {
                const active = tab.id === activeTab;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    data-testid={`creator-tab-${tab.id}`}
                    onClick={() => setActiveTab(tab.id)}
                    className={`px-2.5 sm:px-3 py-1.5 text-xs font-bold border-2 cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
                      active
                        ? 'bg-[#3d281b] text-[#ffe99e] border-[#1f130c]'
                        : 'bg-[#ead8b1] text-[#2b1b10] border-[#754f30] hover:bg-[#f4e7c8]'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            {/* Trait Options Scrollable Content */}
            <div className="flex-1 min-h-0 overflow-y-auto bg-[#fbf3df] border-2 border-[#754f30] p-2.5 flex flex-col gap-3">
              {activeTab === 'body' && (
                <>
                  <StyleOptionPicker
                    label="Complexión del cuerpo"
                    options={BODY_BUILDS}
                    value={appearance.bodyBuild}
                    onChange={(v) => updateAppearance('bodyBuild', v)}
                    testIdPrefix="opt-build"
                  />
                  <ColorSwatchPicker
                    label="Tono de piel"
                    colors={SKIN_TONES}
                    value={appearance.skinColor}
                    onChange={(v) => updateAppearance('skinColor', v)}
                    testIdPrefix="swatch-skin"
                  />
                </>
              )}

              {activeTab === 'hair' && (
                <>
                  <StyleOptionPicker
                    label="Peinado"
                    options={HAIR_STYLES}
                    value={appearance.hairStyle}
                    onChange={(v) => updateAppearance('hairStyle', v)}
                    testIdPrefix="opt-hair"
                  />
                  <ColorSwatchPicker
                    label="Color de pelo"
                    colors={HAIR_COLORS}
                    value={appearance.hairColor}
                    onChange={(v) => updateAppearance('hairColor', v)}
                    testIdPrefix="swatch-hair"
                  />
                </>
              )}

              {activeTab === 'face' && (
                <>
                  <StyleOptionPicker
                    label="Forma de ojos"
                    options={EYE_STYLES}
                    value={appearance.eyeStyle}
                    onChange={(v) => updateAppearance('eyeStyle', v)}
                    testIdPrefix="opt-eyes"
                  />
                  <ColorSwatchPicker
                    label="Color de ojos"
                    colors={EYE_COLORS}
                    value={appearance.eyeColor}
                    onChange={(v) => updateAppearance('eyeColor', v)}
                    testIdPrefix="swatch-eyes"
                  />
                  <StyleOptionPicker
                    label="Vello facial y barbas"
                    options={FACIAL_HAIR_STYLES}
                    value={appearance.facialHair}
                    onChange={(v) => updateAppearance('facialHair', v)}
                    testIdPrefix="opt-beard"
                  />
                  <StyleOptionPicker
                    label="Detalles del rostro"
                    options={FACE_DETAIL_STYLES}
                    value={appearance.faceDetail}
                    onChange={(v) => updateAppearance('faceDetail', v)}
                    testIdPrefix="opt-detail"
                  />
                </>
              )}

              {activeTab === 'gear' && (
                <div className="flex flex-col gap-2" data-testid="creator-gear-panel">
                  {/* 5 Equipped Slot Cuadritos */}
                  <div className="grid grid-cols-5 gap-1.5">
                    {GEAR_SLOT_TABS.map((slot) => {
                      const active = gearSlotTab === slot.id;
                      const equippedId =
                        slot.id === 'accessories'
                          ? (starterGear.accessories[0] ?? null)
                          : starterGear[slot.id];
                      const emptyGlyph =
                        slot.id === 'head' ? (
                          <HeadSlotIcon className="w-5 h-5 opacity-55" />
                        ) : slot.id === 'chest' ? (
                          <ChestSlotIcon className="w-5 h-5 opacity-55" />
                        ) : slot.id === 'boots' ? (
                          <LegsSlotIcon className="w-5 h-5 opacity-55" />
                        ) : slot.id === 'cape' ? (
                          <CapeSlotIcon className="w-5 h-5 opacity-55" />
                        ) : (
                          <AccessorySlotIcon className="w-5 h-5 opacity-55" />
                        );
                      return (
                        <button
                          key={slot.id}
                          type="button"
                          data-testid={`creator-gear-slot-${slot.id}`}
                          onClick={() => setGearSlotTab(slot.id)}
                          title={slot.label}
                          className={`relative flex flex-col items-center justify-center p-1 border-2 cursor-pointer transition-colors ${
                            active
                              ? 'bg-[#ffe899] border-[#24160c] ring-2 ring-[#4d9641]'
                              : equippedId
                                ? 'bg-[#e8f5df] border-[#4d9641] hover:bg-[#f5e7c4]'
                                : 'bg-[#ead8b1] border-[#8a6740] hover:bg-[#f4e7c8]'
                          }`}
                        >
                          <div className="w-6 h-6 flex items-center justify-center">
                            {equippedId ? (
                              <ItemIcon id={equippedId} className="w-6 h-6 pointer-events-none" />
                            ) : (
                              emptyGlyph
                            )}
                          </div>
                          <span className="text-[9px] font-bold leading-none text-[#2b1b10] truncate max-w-full mt-0.5">
                            {slot.shortLabel}
                          </span>
                          {slot.id === 'accessories' && starterGear.accessories.length > 0 && (
                            <span className="absolute top-0 right-0.5 text-[8px] font-bold leading-none text-[#244f1c] bg-[#dff5d3] px-0.5">
                              {starterGear.accessories.length}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>

                  {/* Cuadritos Grid for the Active Slot */}
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="text-[11px] font-bold text-[#5c3e26]">
                        {GEAR_SLOT_TABS.find((s) => s.id === gearSlotTab)?.label}
                      </span>
                      {!isStarterGearEmpty(starterGear) && (
                        <button
                          type="button"
                          data-testid="creator-gear-clear-all"
                          onClick={() => setStarterGear(createDefaultStarterGear())}
                          className="text-[10px] font-bold text-[#8c2d2d] underline cursor-pointer"
                        >
                          Quitar todo
                        </button>
                      )}
                    </div>

                    <div className="grid grid-cols-4 sm:grid-cols-5 gap-1.5" data-testid="creator-gear-grid">
                      {(gearSlotTab === 'accessories'
                        ? starterGear.accessories.length > 0
                        : Boolean(starterGear[gearSlotTab])) && (
                        <button
                          type="button"
                          data-testid="creator-gear-clear-slot"
                          onClick={() => handleClearGearSlot(gearSlotTab)}
                          className="aspect-square flex flex-col items-center justify-center border-2 border-[#a33b3b] bg-[#f7dede] text-[#692222] hover:bg-[#f0c7c7] cursor-pointer p-1"
                        >
                          <span className="text-xs font-bold leading-none">✕</span>
                          <span className="text-[9px] font-bold leading-none mt-1">Quitar</span>
                        </button>
                      )}

                      {gearItemsByTab.map((def) => {
                        const equipped =
                          gearSlotTab === 'accessories'
                            ? starterGear.accessories.includes(def.id)
                            : starterGear[gearSlotTab] === def.id;
                        return (
                          <button
                            key={def.id}
                            type="button"
                            data-testid={`creator-gear-item-${def.id}`}
                            aria-pressed={equipped}
                            onClick={() => handleToggleGearItem(def)}
                            title={`${def.name}${def.accessoryEffect ? ` · ${def.accessoryEffect.summary}` : ''}`}
                            className={`relative aspect-square flex flex-col items-center justify-center border-2 p-1 cursor-pointer select-none transition-transform ${
                              equipped
                                ? 'bg-[#d4f2c9] border-[#2e7023] ring-2 ring-[#4d9641] -translate-y-0.5'
                                : 'bg-[#f6ead0] border-[#8a6740] hover:bg-[#ffe899] hover:border-[#24160c]'
                            }`}
                          >
                            <ItemIcon id={def.id} className="w-7 h-7 pointer-events-none" />
                            <span className="w-full text-center text-[8px] font-bold leading-none text-[#2b1b10] truncate mt-0.5">
                              {def.shortName}
                            </span>
                            {equipped && (
                              <span className="absolute top-0.5 right-0.5 w-2 h-2 bg-[#2e7023]" />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Active Item Details Strip */}
                  {(() => {
                    const activeId =
                      gearSlotTab === 'accessories'
                        ? (focusedGearItemId && ITEM_DEFINITIONS[focusedGearItemId].category === 'accessory'
                            ? focusedGearItemId
                            : starterGear.accessories[starterGear.accessories.length - 1] ?? null)
                        : (starterGear[gearSlotTab] ?? focusedGearItemId);
                    const infoDef = activeId ? ITEM_DEFINITIONS[activeId] : null;
                    return (
                      <div className="bg-[#ead8b1] border border-[#8c643f] px-2 py-1.5 text-[11px] text-[#3d281b] leading-tight">
                        {infoDef ? (
                          <span>
                            <strong className="font-bold">{infoDef.name}</strong>
                            {infoDef.accessoryEffect ? ` · ${infoDef.accessoryEffect.summary}` : ''}
                          </span>
                        ) : (
                          <span>Toca cualquier cuadrito para equiparlo desde el inicio de tu aventura.</span>
                        )}
                      </div>
                    );
                  })()}
                </div>
              )}

              {activeTab === 'outfit' && (
                <>
                  <StyleOptionPicker
                    label="Estilo de ropa base"
                    options={BASE_OUTFIT_STYLES}
                    value={appearance.baseOutfitStyle}
                    onChange={(v) => updateAppearance('baseOutfitStyle', v)}
                    testIdPrefix="opt-outfit"
                  />
                  <ColorSwatchPicker
                    label="Color de camisa / torso"
                    colors={SHIRT_COLORS}
                    value={appearance.shirtColor}
                    onChange={(v) => updateAppearance('shirtColor', v)}
                    testIdPrefix="swatch-shirt"
                  />
                  <ColorSwatchPicker
                    label="Color de pantalón"
                    colors={PANTS_COLORS}
                    value={appearance.pantsColor}
                    onChange={(v) => updateAppearance('pantsColor', v)}
                    testIdPrefix="swatch-pants"
                  />
                  <ColorSwatchPicker
                    label="Color de calzado"
                    colors={BOOT_COLORS}
                    value={appearance.bootColor}
                    onChange={(v) => updateAppearance('bootColor', v)}
                    testIdPrefix="swatch-boots"
                  />
                </>
              )}

              {activeTab === 'hat' && (
                <>
                  <StyleOptionPicker
                    label="Gorro inicial"
                    options={STARTER_HAT_STYLES}
                    value={appearance.starterHat}
                    onChange={(v) => updateAppearance('starterHat', v)}
                    testIdPrefix="opt-hat"
                  />
                  {appearance.starterHat !== 'none' ? (
                    <>
                      <ColorSwatchPicker
                        label="Color del gorro"
                        colors={HAT_COLORS}
                        value={appearance.hatColor}
                        onChange={(v) => updateAppearance('hatColor', v)}
                        testIdPrefix="swatch-hat"
                      />
                      <ColorSwatchPicker
                        label="Color de cinta / detalle"
                        colors={HAT_BAND_COLORS}
                        value={appearance.hatBandColor}
                        onChange={(v) => updateAppearance('hatBandColor', v)}
                        testIdPrefix="swatch-hatband"
                      />
                    </>
                  ) : (
                    <div className="bg-[#ead8b1] border border-[#8c643f] p-2 text-xs text-[#5c3e26]">
                      Sin gorro inicial: tu peinado quedará totalmente visible. Podrás fabricar y equipar sombreros dentro de la partida.
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
