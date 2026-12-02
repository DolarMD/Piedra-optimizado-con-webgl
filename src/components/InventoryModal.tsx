import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CRAFTING_RECIPES,
  EQUIPMENT_SLOT_LABELS,
  EQUIPMENT_SLOT_ORDER,
  ITEM_DEFINITIONS,
  buildInventoryCountMap,
  canCraftRecipeWithCounts,
  filterCraftingRecipes,
  resolveEquipmentVisuals,
} from '../game/items';
import { formatItemSummary } from '../game/batch3Systems';
import type { CharacterAppearance } from '../game/profiles';
import type {
  CarryArea,
  CraftingRecipe,
  EquipSlotKind,
  InventorySlot,
  ItemDefinition,
  ItemId,
  SlotArea,
} from '../game/types';
import { PREVIEW_DIRECTIONS } from './CharacterPreviewCanvas';
import {
  AccessorySlotIcon,
  BackpackIcon,
  CapeSlotIcon,
  ChestSlotIcon,
  HeadSlotIcon,
  ItemIcon,
  LegsSlotIcon,
  PlayerInventoryPortrait,
  TrashIcon,
} from './PixelIcons';
import { useSlotDrag } from './useSlotDrag';
import {
  CARRY_AREAS,
  buildCraftCategoryTabs,
  getCarrySlot,
  type CraftCategoryTab,
} from './slotUtils';

export type CraftTab = CraftCategoryTab;
export type { SlotArea };

interface InventoryModalProps {
  hotbar: Array<InventorySlot | null>;
  backpack: Array<InventorySlot | null>;
  wheelbarrowSlots: Array<InventorySlot | null> | null;
  equipment: Array<InventorySlot | null>;
  accessories: Array<InventorySlot | null>;
  hasAttachedWheelbarrow: boolean;
  backpackUnlocked: boolean;
  activeItemId: ItemId | null;
  appearance?: CharacterAppearance;
  unlockedRecipeIds: string[];
  nearWorkbench: boolean;
  nearCampfire: boolean;
  nearFurnace: boolean;
  nearAnvil?: boolean;
  nearAlchemyTable?: boolean;
  nearLoom?: boolean;
  nearArcaneTable?: boolean;
  nearWater?: boolean;
  initialTab?: CraftTab;
  onSwapSlots: (
    fromArea: SlotArea,
    fromIndex: number,
    toArea: SlotArea,
    toIndex: number,
  ) => void;
  onEquipGear: (
    fromArea: CarryArea,
    fromIndex: number,
    targetEquipIndex?: number,
  ) => void;
  onUnequipGear: (equipIndex: number) => void;
  onEquipBackpack: (fromArea: CarryArea, fromIndex: number) => void;
  onUnequipBackpack: () => void;
  onEquipAccessory: (
    fromArea: CarryArea,
    fromIndex: number,
    targetAccessoryIndex?: number,
  ) => void;
  onUnequipAccessory: (accessoryIndex: number) => void;
  onConsumeFood: (area: SlotArea, index: number) => void;
  onTrashSlot: (area: SlotArea, index: number) => void;
  onDropSlot: (area: SlotArea, index: number) => void;
  onCraft: (recipeId: string) => void;
  onClose: () => void;
}

type SlotRef = { area: SlotArea; index: number };
type InvDragArea = SlotArea | 'backpack_gear';
type PickerTarget = { area: 'equipment' | 'accessories' | 'backpack_gear'; index: number };
const INV_DRAG_AREAS: readonly InvDragArea[] = [
  ...CARRY_AREAS,
  'equipment',
  'accessories',
  'backpack_gear',
];

const CRAFT_TABS = buildCraftCategoryTabs('Cocina');

function renderEmptyEquipGlyph(kind: EquipSlotKind) {
  switch (kind) {
    case 'head':
      return <HeadSlotIcon className="w-4 h-4 opacity-60 pointer-events-none" />;
    case 'chest':
      return <ChestSlotIcon className="w-4 h-4 opacity-60 pointer-events-none" />;
    case 'boots':
      return <LegsSlotIcon className="w-4 h-4 opacity-60 pointer-events-none" />;
    case 'cape':
      return <CapeSlotIcon className="w-4 h-4 opacity-60 pointer-events-none" />;
  }
}

export const InventoryModal = memo(function InventoryModal({
  hotbar,
  backpack,
  wheelbarrowSlots,
  equipment,
  accessories,
  hasAttachedWheelbarrow,
  backpackUnlocked,
  activeItemId,
  appearance,
  unlockedRecipeIds,
  nearWorkbench,
  nearCampfire,
  nearFurnace,
  nearAnvil = false,
  nearAlchemyTable = false,
  nearLoom = false,
  nearArcaneTable = false,
  nearWater = false,
  initialTab = 'all',
  onSwapSlots,
  onEquipGear,
  onUnequipGear,
  onEquipBackpack,
  onUnequipBackpack,
  onEquipAccessory,
  onUnequipAccessory,
  onConsumeFood,
  onTrashSlot,
  onDropSlot,
  onCraft,
  onClose,
}: InventoryModalProps) {
  const [selected, setSelected] = useState<SlotRef | null>(null);
  const [backpackSelected, setBackpackSelected] = useState(false);
  const [pickerTarget, setPickerTarget] = useState<PickerTarget | null>(null);
  const [portraitDirIdx, setPortraitDirIdx] = useState(0);
  const [leftTab, setLeftTab] = useState<'bag' | 'gear'>('bag');
  const [mobileSection, setMobileSection] = useState<'bag' | 'craft' | 'gear'>(
    initialTab !== 'all' ? 'craft' : 'bag',
  );
  const [activeTab, setActiveTab] = useState<CraftTab>(initialTab);
  const [onlyCraftable, setOnlyCraftable] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedRecipeId, setSelectedRecipeId] = useState<string | null>(null);
  const lastRecipeTapRef = useRef<{ id: string; at: number } | null>(null);

  const getSlotAt = useCallback(
    (area: SlotArea, index: number): InventorySlot | null => {
      if (area === 'equipment') return equipment[index] ?? null;
      if (area === 'accessories') return accessories[index] ?? null;
      return getCarrySlot(area, index, hotbar, backpack, wheelbarrowSlots);
    },
    [accessories, backpack, equipment, hotbar, wheelbarrowSlots],
  );

  const handleDragSwap = useCallback(
    (fromArea: InvDragArea, fromIndex: number, toArea: InvDragArea, toIndex: number) => {
      if (fromArea === 'backpack_gear') {
        if (toArea === 'hotbar' || toArea === 'wheelbarrow') {
          onUnequipBackpack();
        }
        return;
      }
      if (toArea === 'backpack_gear') {
        if (fromArea === 'hotbar' || fromArea === 'wheelbarrow') {
          const src = getSlotAt(fromArea, fromIndex);
          if (src?.itemId === 'traveler_backpack') {
            onEquipBackpack(fromArea, fromIndex);
          }
        }
        return;
      }
      onSwapSlots(fromArea, fromIndex, toArea, toIndex);
    },
    [getSlotAt, onEquipBackpack, onSwapSlots, onUnequipBackpack],
  );

  const handleDragTrash = useCallback(
    (area: InvDragArea, index: number) => {
      if (area === 'backpack_gear') return;
      onTrashSlot(area, index);
    },
    [onTrashSlot],
  );

  const handleDragDropOutside = useCallback(
    (area: InvDragArea, index: number) => {
      if (area === 'backpack_gear') return;
      onDropSlot(area, index);
    },
    [onDropSlot],
  );

  const {
    dragState,
    panelRef,
    trashRef,
    ghostRef,
    initialPosRef,
    suppressClickRef,
    beginSlotPointerDown,
  } = useSlotDrag<InvDragArea>({
    validAreas: INV_DRAG_AREAS,
    onSwap: handleDragSwap,
    onTrash: handleDragTrash,
    onDropOutside: handleDragDropOutside,
    onAfterDrag: () => {
      setSelected(null);
      setBackpackSelected(false);
    },
  });

  const selectedSlot = selected ? getSlotAt(selected.area, selected.index) : null;
  const selectedDef = selectedSlot ? ITEM_DEFINITIONS[selectedSlot.itemId] : null;
  const equippedDef = activeItemId ? ITEM_DEFINITIONS[activeItemId] : null;
  const extraCraftSlots = useMemo(() => wheelbarrowSlots ?? [], [wheelbarrowSlots]);
  const carryCounts = useMemo(
    () => buildInventoryCountMap(hotbar, backpack, extraCraftSlots),
    [hotbar, backpack, extraCraftSlots],
  );

  const equipmentVisuals = useMemo(
    () => resolveEquipmentVisuals(equipment, accessories, backpackUnlocked),
    [equipment, accessories, backpackUnlocked],
  );

  const unlockedSet = useMemo(() => new Set(unlockedRecipeIds), [unlockedRecipeIds]);
  const unlockedRecipes = useMemo(
    () => CRAFTING_RECIPES.filter((r) => unlockedSet.has(r.id)),
    [unlockedSet],
  );

  // In the pocket inventory, hand recipes & nearby campfire recipes are directly craftable.
  // Workstation and furnace recipes must be made inside their dedicated station interfaces.
  const isRecipeCraftableInInventory = useCallback(
    (recipe: CraftingRecipe): boolean => {
      if (recipe.station !== 'hand' && recipe.station !== 'campfire') return false;
      if (recipe.id === 'traveler_backpack' && backpackUnlocked) return false;
      return canCraftRecipeWithCounts(
        recipe,
        carryCounts,
        false,
        nearCampfire,
        false,
        { water: nearWater },
      );
    },
    [backpackUnlocked, carryCounts, nearCampfire, nearWater],
  );

  const visibleRecipes = useMemo(
    () =>
      filterCraftingRecipes(unlockedRecipes, ITEM_DEFINITIONS, {
        tab: activeTab,
        query: searchQuery,
        onlyCraftable,
        isCraftable: isRecipeCraftableInInventory,
      }),
    [activeTab, searchQuery, onlyCraftable, unlockedRecipes, isRecipeCraftableInInventory],
  );

  useEffect(() => {
    if (visibleRecipes.length === 0) {
      setSelectedRecipeId(null);
      return;
    }
    if (!selectedRecipeId || !visibleRecipes.some((r) => r.id === selectedRecipeId)) {
      const firstReady = visibleRecipes.find((r) => isRecipeCraftableInInventory(r));
      setSelectedRecipeId((firstReady ?? visibleRecipes[0]).id);
    }
  }, [visibleRecipes, selectedRecipeId, isRecipeCraftableInInventory]);



  const canSlotAcceptItem = (area: SlotArea, index: number, itemId: ItemId): boolean => {
    const def = ITEM_DEFINITIONS[itemId];
    if (area === 'accessories') return def.category === 'accessory';
    if (area === 'equipment') {
      const expected = EQUIPMENT_SLOT_ORDER[index];
      return def.category === 'clothing' && def.equipSlot === expected;
    }
    return true;
  };

  const handleSlotTap = (area: SlotArea, index: number) => {
    if (suppressClickRef.current) return;

    const isWardrobeSlot = area === 'equipment' || area === 'accessories';

    if (backpackSelected) {
      setBackpackSelected(false);
      if (area === 'hotbar' || area === 'wheelbarrow') {
        onUnequipBackpack();
        setPickerTarget(null);
        return;
      }
    }

    // Completing a cross-slot move when an item was already selected
    if (selected) {
      if (selected.area === area && selected.index === index) {
        setSelected(null);
        if (isWardrobeSlot) {
          setPickerTarget((prev) =>
            prev?.area === area && prev.index === index ? null : { area, index },
          );
        }
        return;
      }

      const selSlot = getSlotAt(selected.area, selected.index);
      const targetSlot = getSlotAt(area, index);
      if (
        selSlot &&
        canSlotAcceptItem(area, index, selSlot.itemId) &&
        (!targetSlot || canSlotAcceptItem(selected.area, selected.index, targetSlot.itemId))
      ) {
        onSwapSlots(selected.area, selected.index, area, index);
        setSelected(null);
        if (isWardrobeSlot) {
          setPickerTarget({ area, index });
        }
        return;
      }

      // Incompatible item selected -> open wardrobe picker if tapping a wardrobe slot, or switch selection
      if (isWardrobeSlot) {
        setPickerTarget({ area, index });
        setSelected(targetSlot ? { area, index } : null);
        return;
      }
      setSelected(targetSlot ? { area, index } : null);
      return;
    }

    // Fresh tap
    if (isWardrobeSlot) {
      const targetSlot = getSlotAt(area, index);
      setPickerTarget((prev) =>
        prev?.area === area && prev.index === index ? null : { area, index },
      );
      setSelected(targetSlot ? { area, index } : null);
      return;
    }

    const slot = getSlotAt(area, index);
    if (slot) setSelected({ area, index });
  };

  const handleBackpackSlotTap = () => {
    if (suppressClickRef.current) return;
    if (selected) {
      const selSlot = getSlotAt(selected.area, selected.index);
      if (
        selSlot?.itemId === 'traveler_backpack' &&
        (selected.area === 'hotbar' || selected.area === 'wheelbarrow')
      ) {
        onEquipBackpack(selected.area, selected.index);
        setSelected(null);
        setBackpackSelected(false);
        setPickerTarget({ area: 'backpack_gear', index: 0 });
        return;
      }
      setSelected(null);
    }
    const opening = !(pickerTarget?.area === 'backpack_gear');
    setPickerTarget(opening ? { area: 'backpack_gear', index: 0 } : null);
    setBackpackSelected(backpackUnlocked && opening);
  };

  const handleBackpackSlotDoubleClick = () => {
    if (!backpackUnlocked) return;
    onUnequipBackpack();
    setSelected(null);
    setBackpackSelected(false);
    setPickerTarget(null);
  };

  const handleSlotDoubleClick = (area: SlotArea, index: number) => {
    const slot = getSlotAt(area, index);
    if (!slot) return;
    const def = ITEM_DEFINITIONS[slot.itemId];
    if (area === 'equipment') {
      onUnequipGear(index);
      setSelected(null);
      return;
    }
    if (area === 'accessories') {
      onUnequipAccessory(index);
      setSelected(null);
      return;
    }
    if (def.id === 'traveler_backpack' && (area === 'hotbar' || area === 'wheelbarrow')) {
      onEquipBackpack(area, index);
      setSelected(null);
      return;
    }
    if (def.category === 'clothing' && def.equipSlot) {
      onEquipGear(area, index);
      setSelected(null);
      return;
    }
    if (def.category === 'accessory') {
      onEquipAccessory(area, index);
      setSelected(null);
    }
  };

  const handleTrashClick = () => {
    if (!selected) return;
    onTrashSlot(selected.area, selected.index);
    setSelected(null);
  };

  const handleRecipeTap = (recipe: CraftingRecipe, craftableNow: boolean) => {
    const now = Date.now();
    const prev = lastRecipeTapRef.current;
    if (prev && prev.id === recipe.id && now - prev.at <= 360) {
      lastRecipeTapRef.current = null;
      if (craftableNow) {
        onCraft(recipe.id);
      }
      return;
    }
    lastRecipeTapRef.current = { id: recipe.id, at: now };
    setSelectedRecipeId(recipe.id);
  };

  const handleRecipeDoubleClick = (recipe: CraftingRecipe, craftableNow: boolean) => {
    lastRecipeTapRef.current = null;
    setSelectedRecipeId(recipe.id);
    if (craftableNow) {
      onCraft(recipe.id);
    }
  };

  // Owned matching items for the active "cuadritos" wardrobe picker
  const pickerOwnedEntries = useMemo(() => {
    if (!pickerTarget) return [] as Array<{ area: CarryArea; index: number; itemId: ItemId }>;
    const out: Array<{ area: CarryArea; index: number; itemId: ItemId }> = [];
    const matches = (itemId: ItemId) => {
      if (pickerTarget.area === 'backpack_gear') {
        return itemId === 'traveler_backpack';
      }
      const def = ITEM_DEFINITIONS[itemId];
      if (pickerTarget.area === 'accessories') {
        return def.category === 'accessory';
      }
      const expected = EQUIPMENT_SLOT_ORDER[pickerTarget.index];
      return def.category === 'clothing' && def.equipSlot === expected;
    };
    hotbar.forEach((slot, idx) => {
      if (slot && matches(slot.itemId)) out.push({ area: 'hotbar', index: idx, itemId: slot.itemId });
    });
    if (backpackUnlocked && pickerTarget.area !== 'backpack_gear') {
      backpack.forEach((slot, idx) => {
        if (slot && matches(slot.itemId)) out.push({ area: 'backpack', index: idx, itemId: slot.itemId });
      });
    }
    wheelbarrowSlots?.forEach((slot, idx) => {
      if (slot && matches(slot.itemId)) out.push({ area: 'wheelbarrow', index: idx, itemId: slot.itemId });
    });
    return out;
  }, [pickerTarget, hotbar, backpack, backpackUnlocked, wheelbarrowSlots]);

  // Catalog of all matching definitions (for craft shortcut cuadritos)
  const pickerCatalogDefs = useMemo(() => {
    if (!pickerTarget) return [] as ItemDefinition[];
    if (pickerTarget.area === 'backpack_gear') {
      return [ITEM_DEFINITIONS.traveler_backpack];
    }
    const all = Object.values(ITEM_DEFINITIONS);
    if (pickerTarget.area === 'accessories') {
      return all.filter((d) => d.category === 'accessory');
    }
    const expected = EQUIPMENT_SLOT_ORDER[pickerTarget.index];
    return all.filter((d) => d.category === 'clothing' && d.equipSlot === expected);
  }, [pickerTarget]);

  const pickerCurrentSlot: InventorySlot | null = pickerTarget
    ? pickerTarget.area === 'backpack_gear'
      ? backpackUnlocked
        ? { itemId: 'traveler_backpack', count: 1 }
        : null
      : pickerTarget.area === 'equipment'
        ? (equipment[pickerTarget.index] ?? null)
        : (accessories[pickerTarget.index] ?? null)
    : null;
  const pickerCurrentDef = pickerCurrentSlot ? ITEM_DEFINITIONS[pickerCurrentSlot.itemId] : null;
  const pickerTitle = pickerTarget
    ? pickerTarget.area === 'backpack_gear'
      ? 'Mochila'
      : pickerTarget.area === 'equipment'
        ? EQUIPMENT_SLOT_LABELS[EQUIPMENT_SLOT_ORDER[pickerTarget.index]]
        : `Accesorio #${pickerTarget.index + 1}`
    : '';

  const jumpToCatalogItemRecipe = (itemId: ItemId) => {
    const recipe = CRAFTING_RECIPES.find((r) => r.outputId === itemId);
    const def = ITEM_DEFINITIONS[itemId];
    setPickerTarget(null);
    setBackpackSelected(false);
    setMobileSection('craft');
    setActiveTab(
      def.id === 'traveler_backpack'
        ? 'base'
        : def.category === 'accessory'
          ? 'accessory'
          : 'clothing',
    );
    if (recipe && unlockedSet.has(recipe.id)) {
      setSelectedRecipeId(recipe.id);
    }
  };

  const renderSlot = (slot: InventorySlot | null, area: SlotArea, idx: number) => {
    const isSel = selected?.area === area && selected.index === idx;
    const isPickerActive = pickerTarget?.area === area && pickerTarget.index === idx;
    const isDraggingSrc = dragState?.area === area && dragState.index === idx;
    const isDropTarget =
      dragState?.overSlot?.area === area &&
      dragState.overSlot.index === idx &&
      !(dragState.area === area && dragState.index === idx);
    const def = slot ? ITEM_DEFINITIONS[slot.itemId] : null;
    const isAccessorySlot = area === 'accessories';
    const isEquipSlot = area === 'equipment';
    const equipKind = isEquipSlot ? EQUIPMENT_SLOT_ORDER[idx] : null;

    return (
      <button
        key={`${area}-${idx}`}
        type="button"
        data-testid={`inv-${area}-${idx}`}
        data-slot-area={area}
        data-slot-index={idx}
        onPointerDown={(e) => beginSlotPointerDown(e, area, idx, slot)}
        onClick={() => handleSlotTap(area, idx)}
        onDoubleClick={() => handleSlotDoubleClick(area, idx)}
        title={
          def
            ? def.accessoryEffect
              ? `${def.name} · ${def.accessoryEffect.summary}`
              : def.name
            : isEquipSlot && equipKind
              ? `${EQUIPMENT_SLOT_LABELS[equipKind]} (toca para elegir)`
              : isAccessorySlot
                ? `Accesorio ${idx + 1} (toca para elegir)`
                : 'Vacío'
        }
        aria-label={
          def
            ? `${def.name}${slot && slot.count > 1 ? ` x${slot.count}` : ''}`
            : isEquipSlot && equipKind
              ? `Ranura ${EQUIPMENT_SLOT_LABELS[equipKind]} vacía`
              : isAccessorySlot
                ? `Ranura de accesorio ${idx + 1} vacía`
                : `Casilla vacía ${area} ${idx + 1}`
        }
        className={`relative flex items-center justify-center border-2 transition-transform touch-manipulation select-none cursor-pointer inv-slot-size ${
          isDropTarget
            ? 'bg-[#d4f2c9] border-[#2e7023] ring-2 ring-[#4d9641]'
            : isSel || isPickerActive
              ? 'bg-[#ffe899] border-[#2b1b10] ring-2 ring-[#e09f24] -translate-y-0.5'
              : slot
                ? isEquipSlot
                  ? 'bg-[#fbf3df] border-[#8f5934] hover:border-[#2b1b10]'
                  : isAccessorySlot
                    ? 'bg-[#fbf3df] border-[#4d9641] hover:border-[#2b1b10]'
                    : 'bg-[#fbf3df] border-[#754f30] hover:border-[#2b1b10]'
                : isEquipSlot || isAccessorySlot
                  ? 'bg-[#e3d0a8]/90 border-dashed border-[#8a6740] text-[#755534] hover:bg-[#ebd8b0]'
                  : 'bg-[#e6d5b1]/85 border-[#99754c]'
        } ${isDraggingSrc ? 'opacity-40' : ''}`}
      >
        {slot ? (
          <ItemIcon
            id={slot.itemId}
            className="inv-slot-icon pointer-events-none"
          />
        ) : isEquipSlot && equipKind ? (
          renderEmptyEquipGlyph(equipKind)
        ) : isAccessorySlot ? (
          <AccessorySlotIcon className="w-4 h-4 opacity-60 pointer-events-none" />
        ) : null}
        {slot && slot.count > 1 && (
          <span className="tabular-nums absolute bottom-0 right-0.5 text-[9px] font-bold leading-none text-[#24160c] bg-[#f4e4bc]/95 px-0.5 pointer-events-none">
            {slot.count}
          </span>
        )}
      </button>
    );
  };

  const selectedDescription = selectedDef
    ? selectedDef.id === 'traveler_backpack' ||
      selectedDef.accessoryEffect ||
      selectedDef.usableLoot ||
      selectedDef.category === 'food' ||
      selectedDef.damage ||
      selectedDef.arrowDamage
      ? formatItemSummary(selectedDef)
      : 'Toca otra casilla para mover'
    : 'Toca un ítem o un cuadrito de equipo.';

  const selectedRecipe = useMemo(
    () => visibleRecipes.find((r) => r.id === selectedRecipeId) ?? visibleRecipes[0] ?? null,
    [visibleRecipes, selectedRecipeId],
  );
  const selectedRecipeReady = selectedRecipe ? isRecipeCraftableInInventory(selectedRecipe) : false;
  const selectedRecipeDef = selectedRecipe ? ITEM_DEFINITIONS[selectedRecipe.outputId] : null;
  const selectedRecipeIsBackpackOwned =
    selectedRecipe?.id === 'traveler_backpack' && backpackUnlocked;

  const getCraftActionLabel = (recipe: CraftingRecipe) => {
    if (recipe.id === 'traveler_backpack' && backpackUnlocked) return 'Equipada';
    if (recipe.station === 'workbench') return 'En Mesa';
    if (recipe.station === 'furnace') return 'En Horno';
    if (recipe.station === 'anvil') return 'En Yunque';
    if (recipe.station === 'alchemy_table') return 'En Alquimia';
    if (recipe.station === 'loom') return 'En Telar';
    if (recipe.station === 'arcane_table') return 'En Arcana';
    if (recipe.station === 'campfire' && !nearCampfire) return 'Fogata';
    if (recipe.requiresWater && !nearWater) return 'Agua';
    return recipe.station === 'campfire' ? 'Cocinar' : 'Crear';
  };

  const nearbyStationLabels: string[] = [];
  if (nearWorkbench) nearbyStationLabels.push('Mesa');
  if (nearCampfire) nearbyStationLabels.push('Fogata');
  if (nearFurnace) nearbyStationLabels.push('Horno');
  if (nearAnvil) nearbyStationLabels.push('Yunque');
  if (nearAlchemyTable) nearbyStationLabels.push('Alquimia');
  if (nearLoom) nearbyStationLabels.push('Telar');
  if (nearArcaneTable) nearbyStationLabels.push('Arcana');
  if (nearWater) nearbyStationLabels.push('Agua');

  const hideLeftOnNarrow = mobileSection === 'craft' || Boolean(pickerTarget);
  const hideRightOnNarrow = mobileSection !== 'craft' && !pickerTarget;

  return (
    <div
      className="absolute inset-0 z-30 flex items-center justify-center bg-[#18110b]/45 p-2 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Mochila y Equipo"
      data-testid="inventory-modal"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={panelRef}
        className="pixel-panel inv-modal-panel flex flex-col p-2 text-[#2b1b10] overflow-hidden"
      >
        {/* Compact Header */}
        <div className="flex items-center justify-between gap-2 pb-1.5 border-b-2 border-[#b8925a] shrink-0">
          <div className="flex items-baseline gap-2 min-w-0">
            <h2 className="text-sm sm:text-base font-bold leading-none whitespace-nowrap">
              Mochila y Equipo
            </h2>
            {nearbyStationLabels.length > 0 && (
              <span className="text-[10px] font-bold text-[#3f6e36] truncate">
                Cerca: {nearbyStationLabels.join(' · ')}
              </span>
            )}
          </div>
          <button
            type="button"
            data-testid="close-inventory"
            onClick={onClose}
            className="pixel-btn bg-[#d9534f] text-[#fffef5] px-2.5 min-h-[32px] text-xs font-bold cursor-pointer shrink-0 whitespace-nowrap"
          >
            Cerrar
          </button>
        </div>

        {/* Mobile Narrow 3-Tab Switcher (< 540px) */}
        <div className="inv-mobile-tabs pt-1.5 shrink-0" role="tablist" aria-label="Secciones de mochila">
          <button
            type="button"
            role="tab"
            aria-selected={mobileSection === 'bag' && !pickerTarget}
            data-testid="inv-tab-bag"
            onClick={() => {
              setPickerTarget(null);
              setBackpackSelected(false);
              setLeftTab('bag');
              setMobileSection('bag');
            }}
            className={`min-h-[30px] text-[11px] font-bold border-2 cursor-pointer whitespace-nowrap ${
              mobileSection === 'bag' && !pickerTarget
                ? 'bg-[#ffe899] border-[#2b1b10] text-[#2b1b10]'
                : 'bg-[#e6d5b1] border-[#8a6740] text-[#5c3e26]'
            }`}
          >
            Bolsa
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mobileSection === 'craft' && !pickerTarget}
            data-testid="inv-tab-craft"
            onClick={() => {
              setPickerTarget(null);
              setBackpackSelected(false);
              setMobileSection('craft');
            }}
            className={`min-h-[30px] text-[11px] font-bold border-2 cursor-pointer whitespace-nowrap ${
              mobileSection === 'craft' && !pickerTarget
                ? 'bg-[#ffe899] border-[#2b1b10] text-[#2b1b10]'
                : 'bg-[#e6d5b1] border-[#8a6740] text-[#5c3e26]'
            }`}
          >
            Fabricar
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mobileSection === 'gear' || Boolean(pickerTarget)}
            data-testid="inv-tab-gear"
            onClick={() => {
              setPickerTarget(null);
              setLeftTab('gear');
              setMobileSection('gear');
            }}
            className={`min-h-[30px] text-[11px] font-bold border-2 cursor-pointer whitespace-nowrap ${
              mobileSection === 'gear' || Boolean(pickerTarget)
                ? 'bg-[#ffe899] border-[#2b1b10] text-[#2b1b10]'
                : 'bg-[#e6d5b1] border-[#8a6740] text-[#5c3e26]'
            }`}
          >
            Equipo
          </button>
        </div>

        {/* Compact 2-Pane (Wide) / Tabbed Single-Pane (Portrait) Body */}
        <div className="inv-unified-grid flex-1 min-h-0 pt-1.5">
          {/* Left Pane: Bag Slots OR Equipment/Accessories + Selection Bar & Trash */}
          <div className={`inv-col-body ${hideLeftOnNarrow ? 'inv-hide-narrow' : ''}`}>
            <div className="inv-wide-tabs shrink-0">
              <button
                type="button"
                onClick={() => {
                  setBackpackSelected(false);
                  setLeftTab('bag');
                  setMobileSection('bag');
                }}
                className={`min-h-[26px] text-[10px] font-bold border-2 cursor-pointer whitespace-nowrap ${
                  leftTab === 'bag'
                    ? 'bg-[#ffe899] border-[#2b1b10] text-[#2b1b10]'
                    : 'bg-[#e6d5b1] border-[#8a6740] text-[#5c3e26]'
                }`}
              >
                Bolsa
              </button>
              <button
                type="button"
                onClick={() => {
                  setLeftTab('gear');
                  setMobileSection('gear');
                }}
                className={`min-h-[26px] text-[10px] font-bold border-2 cursor-pointer whitespace-nowrap ${
                  leftTab === 'gear'
                    ? 'bg-[#ffe899] border-[#2b1b10] text-[#2b1b10]'
                    : 'bg-[#e6d5b1] border-[#8a6740] text-[#5c3e26]'
                }`}
              >
                Equipo
              </button>
            </div>

            {leftTab === 'gear' ? (
              <div
                data-testid="inv-character-panel"
                className="inv-col-scroll bg-[#ebd8b0] border-2 border-[#754f30] p-1 items-center gap-1.5"
              >
                <div className="w-full flex items-center justify-between gap-1 px-0.5 shrink-0">
                  <span className="text-[10px] font-bold text-[#6b492e] leading-none truncate">
                    Superviviente
                  </span>
                  <button
                    type="button"
                    data-testid="inv-rotate-preview"
                    onClick={() => setPortraitDirIdx((d) => (d + 1) % PREVIEW_DIRECTIONS.length)}
                    title={`Girar vista (${PREVIEW_DIRECTIONS[portraitDirIdx].label})`}
                    className="px-1.5 py-0.5 text-[9px] font-bold bg-[#f5e7c4] border border-[#8a6740] text-[#4a311c] hover:bg-[#ffe899] cursor-pointer leading-none"
                  >
                    ↻ {PREVIEW_DIRECTIONS[portraitDirIdx].label.slice(0, 3)}
                  </button>
                </div>

                {/* Portrait flanked by 4 Equippable Clothing/Armor Squares */}
                <div className="flex items-center justify-center gap-1.5 w-full shrink-0">
                  <div className="flex flex-col gap-1" data-testid="inv-equip-left">
                    {renderSlot(equipment[0] ?? null, 'equipment', 0)}
                    {renderSlot(equipment[1] ?? null, 'equipment', 1)}
                  </div>

                  <div className="relative flex flex-col items-center">
                    <PlayerInventoryPortrait
                      activeItemId={activeItemId}
                      appearance={appearance}
                      equipment={equipmentVisuals}
                      backpackUnlocked={backpackUnlocked}
                      directionIndex={portraitDirIdx}
                      className="inv-portrait-size"
                    />
                  </div>

                  <div className="flex flex-col gap-1" data-testid="inv-equip-right">
                    {renderSlot(equipment[2] ?? null, 'equipment', 2)}
                    {renderSlot(equipment[3] ?? null, 'equipment', 3)}
                  </div>
                </div>

                <div className="text-[10px] font-bold text-[#2b1b10] truncate max-w-full text-center leading-none shrink-0">
                  {equippedDef ? equippedDef.shortName : 'Mano libre'}
                </div>

                {/* Interactive Mochila Equipment Slot */}
                <div className="w-full border-t border-[#c4a26d] pt-1 flex items-center justify-center gap-2 shrink-0">
                  <span className="text-[10px] font-bold text-[#6b492e] leading-none">
                    Mochila
                  </span>
                  <button
                    type="button"
                    data-testid="inv-backpack-slot"
                    data-slot-area="backpack_gear"
                    data-slot-index={0}
                    onPointerDown={(e) =>
                      beginSlotPointerDown(
                        e,
                        'backpack_gear',
                        0,
                        backpackUnlocked ? { itemId: 'traveler_backpack', count: 1 } : null,
                      )
                    }
                    onClick={handleBackpackSlotTap}
                    onDoubleClick={handleBackpackSlotDoubleClick}
                    title={
                      backpackUnlocked
                        ? 'Mochila de Viajero · +15 espacios (toca para quitar)'
                        : 'Ranura de mochila vacía (toca para equipar)'
                    }
                    aria-label={
                      backpackUnlocked ? 'Mochila de Viajero equipada' : 'Ranura de mochila vacía'
                    }
                    className={`relative flex items-center justify-center border-2 transition-transform touch-manipulation select-none cursor-pointer inv-slot-size ${
                      dragState?.overSlot?.area === 'backpack_gear'
                        ? 'bg-[#d4f2c9] border-[#2e7023] ring-2 ring-[#4d9641]'
                        : backpackSelected || pickerTarget?.area === 'backpack_gear'
                          ? 'bg-[#ffe899] border-[#2b1b10] ring-2 ring-[#e09f24] -translate-y-0.5'
                          : backpackUnlocked
                            ? 'bg-[#fbf3df] border-[#8f5934] hover:border-[#2b1b10]'
                            : 'bg-[#e3d0a8]/90 border-dashed border-[#8a6740] text-[#755534] hover:bg-[#ebd8b0]'
                    } ${dragState?.area === 'backpack_gear' ? 'opacity-40' : ''}`}
                  >
                    {backpackUnlocked ? (
                      <ItemIcon id="traveler_backpack" className="inv-slot-icon pointer-events-none" />
                    ) : (
                      <BackpackIcon className="w-4 h-4 opacity-60 pointer-events-none" />
                    )}
                  </button>
                  <span className="text-[9px] font-semibold text-[#5c3e26] leading-none">
                    {backpackUnlocked ? '+15 esp.' : 'Vacía'}
                  </span>
                </div>

                {/* 6 Accessory Squares */}
                <div className="w-full border-t border-[#c4a26d] pt-1 flex flex-col items-center gap-0.5 shrink-0">
                  <div className="text-[9px] font-bold text-[#6b492e] leading-none">
                    Accesorios (toca para elegir)
                  </div>
                  <div
                    data-testid="inv-accessories-grid"
                    className="inv-accessories-grid"
                  >
                    {accessories.map((slot, i) => renderSlot(slot, 'accessories', i))}
                  </div>
                </div>
              </div>
            ) : (
              <div className="inv-col-scroll">
                <div className="text-[10px] font-bold text-[#6b492e] leading-none">
                  Barra rápida
                </div>
                <div className="grid grid-cols-5 gap-1 w-fit inv-slot-grid-align">
                  {hotbar.map((slot, i) => renderSlot(slot, 'hotbar', i))}
                </div>

                <div className="text-[10px] font-bold text-[#6b492e] leading-none mt-0.5">
                  Mochila · toca 2 para mover
                </div>
                {backpackUnlocked ? (
                  <div className="grid grid-cols-5 gap-1 w-fit inv-slot-grid-align">
                    {backpack.map((slot, i) => renderSlot(slot, 'backpack', i))}
                  </div>
                ) : (
                  <div
                    data-testid="inv-no-backpack"
                    className="bg-[#e6d5b1]/80 border border-dashed border-[#8a6740] px-2 py-1.5 text-[11px] font-semibold text-[#6b492e] leading-snug"
                  >
                    Sin mochila · fabrica la Mochila de Viajero o usa una carretilla.
                  </div>
                )}

                {wheelbarrowSlots && (
                  <>
                    <div className="text-[10px] font-bold text-[#6b492e] leading-none mt-0.5">
                      Carretilla · {hasAttachedWheelbarrow ? 'Enganchada' : 'Cerca'}
                    </div>
                    <div
                      data-testid="inv-wheelbarrow-grid"
                      className="grid grid-cols-5 gap-1 w-fit inv-slot-grid-align bg-[#dec89c]/65 p-1 border border-[#8a6740]"
                    >
                      {wheelbarrowSlots.map((slot, i) => renderSlot(slot, 'wheelbarrow', i))}
                    </div>
                  </>
                )}
              </div>
            )}

            {/* Bottom Selection Bar + Basurero */}
            <div className="shrink-0 flex items-stretch gap-1.5">
              <div className="flex-1 min-w-0 bg-[#fbf3df] border-2 border-[#754f30] px-2 py-1 min-h-[38px] flex items-center justify-between gap-1.5">
                {backpackSelected && backpackUnlocked ? (
                  <>
                    <div className="min-w-0 flex-1">
                      <div className="text-[11px] font-bold text-[#2b1b10] truncate leading-tight">
                        {ITEM_DEFINITIONS.traveler_backpack.name}
                      </div>
                      <div className="text-[10px] text-[#5c3e26] leading-tight truncate">
                        +15 espacios de carga
                      </div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        data-testid="inv-unequip-btn"
                        onClick={() => {
                          onUnequipBackpack();
                          setBackpackSelected(false);
                          setPickerTarget(null);
                        }}
                        className="pixel-btn bg-[#4d9641] text-[#fffef5] px-2 min-h-[26px] text-[10px] font-bold cursor-pointer whitespace-nowrap"
                      >
                        Quitar
                      </button>
                    </div>
                  </>
                ) : selectedDef && selected ? (
                  <>
                    <div className="min-w-0 flex-1">
                      <div className="text-[11px] font-bold text-[#2b1b10] truncate leading-tight">
                        {selectedDef.name}
                      </div>
                      <div className="text-[10px] text-[#5c3e26] leading-tight truncate">
                        {selectedDescription}
                      </div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      {(selected.area === 'equipment' || selected.area === 'accessories') && (
                        <button
                          type="button"
                          data-testid="inv-unequip-btn"
                          onClick={() => {
                            if (selected.area === 'equipment') {
                              onUnequipGear(selected.index);
                            } else {
                              onUnequipAccessory(selected.index);
                            }
                            setSelected(null);
                          }}
                          className="pixel-btn bg-[#4d9641] text-[#fffef5] px-2 min-h-[26px] text-[10px] font-bold cursor-pointer whitespace-nowrap"
                        >
                          Quitar
                        </button>
                      )}
                      {selected.area !== 'equipment' &&
                        selected.area !== 'accessories' &&
                        selectedDef.id === 'traveler_backpack' &&
                        !backpackUnlocked && (
                          <button
                            type="button"
                            data-testid="inv-equip-btn"
                            onClick={() => {
                              onEquipBackpack(selected.area as CarryArea, selected.index);
                              setSelected(null);
                            }}
                            className="pixel-btn bg-[#4d9641] text-[#fffef5] px-2 min-h-[26px] text-[10px] font-bold cursor-pointer whitespace-nowrap"
                          >
                            Equipar
                          </button>
                        )}
                      {selected.area !== 'equipment' &&
                        selected.area !== 'accessories' &&
                        selectedDef.category === 'clothing' &&
                        selectedDef.equipSlot && (
                          <button
                            type="button"
                            data-testid="inv-equip-btn"
                            onClick={() => {
                              onEquipGear(selected.area as CarryArea, selected.index);
                              setSelected(null);
                            }}
                            className="pixel-btn bg-[#4d9641] text-[#fffef5] px-2 min-h-[26px] text-[10px] font-bold cursor-pointer whitespace-nowrap"
                          >
                            Equipar
                          </button>
                        )}
                      {selected.area !== 'accessories' &&
                        selected.area !== 'equipment' &&
                        selectedDef.category === 'accessory' && (
                          <button
                            type="button"
                            data-testid="inv-equip-btn"
                            onClick={() => {
                              onEquipAccessory(selected.area as CarryArea, selected.index);
                              setSelected(null);
                            }}
                            className="pixel-btn bg-[#4d9641] text-[#fffef5] px-2 min-h-[26px] text-[10px] font-bold cursor-pointer whitespace-nowrap"
                          >
                            Equipar
                          </button>
                        )}
                      {(selectedDef.category === 'food' || selectedDef.usableLoot) && (
                        <button
                          type="button"
                          data-testid="inv-eat-btn"
                          onClick={() => {
                            onConsumeFood(selected.area, selected.index);
                            setSelected(null);
                          }}
                          className="pixel-btn bg-[#4d9641] text-[#fffef5] px-2 min-h-[26px] text-[10px] font-bold cursor-pointer whitespace-nowrap"
                        >
                          {selectedDef.usableLoot ? 'Abrir' : 'Comer'}
                        </button>
                      )}
                      <button
                        type="button"
                        data-testid="inv-drop-btn"
                        onClick={() => {
                          onDropSlot(selected.area, selected.index);
                          setSelected(null);
                        }}
                        className="pixel-btn bg-[#d9a14a] text-[#24160c] px-1.5 min-h-[26px] text-[10px] font-bold cursor-pointer whitespace-nowrap"
                      >
                        Soltar
                      </button>
                    </div>
                  </>
                ) : (
                  <div className="text-[10px] text-[#7a5a3a] leading-tight">
                    {selectedDescription}
                  </div>
                )}
              </div>

              <button
                ref={trashRef}
                type="button"
                data-testid="inv-trash"
                aria-label="Basurero"
                title="Basurero: arrastra aquí o toca un ítem y luego el basurero"
                onClick={handleTrashClick}
                className={`w-10 min-h-[38px] shrink-0 border-2 flex items-center justify-center transition-colors cursor-pointer ${
                  dragState?.overTrash
                    ? 'bg-[#e86b6b] border-[#5e1414] ring-2 ring-[#ff9e9e]'
                    : selected
                      ? 'bg-[#f5d5d5] border-[#a33b3b] hover:bg-[#ebbcbc]'
                      : 'bg-[#e6d5b1] border-[#754f30] hover:bg-[#ebd8b0]'
                }`}
              >
                <TrashIcon className="w-5 h-5 pointer-events-none" />
              </button>
            </div>
          </div>

          {/* Right Pane: Cuadritos Wardrobe Picker OR Visual Recipe Book */}
          {pickerTarget ? (
            <div
              data-testid="wardrobe-picker"
              className={`inv-col-craft bg-[#ebd8b0]/65 border-2 border-[#8f5934] p-1.5 ${
                hideRightOnNarrow ? 'inv-hide-narrow' : ''
              }`}
            >
              <div className="flex items-center justify-between gap-1.5 shrink-0 pb-1 border-b border-[#c4a26d]">
                <div className="min-w-0">
                  <div className="text-[10px] font-bold uppercase text-[#6b492e] leading-none">
                    Elegir · {pickerTitle}
                  </div>
                  <div className="text-[11px] font-bold text-[#2b1b10] truncate leading-tight mt-0.5">
                    {pickerCurrentDef
                      ? `Puesto: ${pickerCurrentDef.name}`
                      : 'Ranura vacía · toca un cuadrito'}
                  </div>
                </div>
                <button
                  type="button"
                  data-testid="wardrobe-close-btn"
                  onClick={() => setPickerTarget(null)}
                  className="pixel-btn bg-[#e6d5b1] text-[#2b1b10] px-2 min-h-[26px] text-[10px] font-bold cursor-pointer shrink-0 whitespace-nowrap"
                >
                  Recetas
                </button>
              </div>

              {/* Scrollable Square "Cuadritos" Selection Area */}
              <div className="inv-recipe-scroll bg-[#e3d0a8]/75 border-2 border-[#8a6740] p-1.5 flex flex-col gap-2">
                <div>
                  <div className="text-[10px] font-bold uppercase text-[#4a311c] mb-1 leading-none">
                    Tus prendas ({pickerOwnedEntries.length})
                  </div>
                  <div className="inv-recipe-cols">
                    {pickerCurrentSlot && (
                      <button
                        type="button"
                        data-testid="wardrobe-unequip-tile"
                        onClick={() => {
                          if (pickerTarget.area === 'backpack_gear') {
                            onUnequipBackpack();
                            setBackpackSelected(false);
                          } else if (pickerTarget.area === 'equipment') {
                            onUnequipGear(pickerTarget.index);
                          } else {
                            onUnequipAccessory(pickerTarget.index);
                          }
                          setSelected(null);
                        }}
                        title="Quitar prenda equipada"
                        className="aspect-square w-full flex flex-col items-center justify-center border-2 border-[#a33b3b] bg-[#f7dede] text-[#692222] hover:bg-[#f0c7c7] cursor-pointer select-none p-0.5"
                      >
                        <span className="text-xs font-bold leading-none">✕</span>
                        <span className="text-[8px] font-bold leading-none mt-0.5">Quitar</span>
                      </button>
                    )}

                    {pickerOwnedEntries.map((entry) => {
                      const def = ITEM_DEFINITIONS[entry.itemId];
                      return (
                        <button
                          key={`${entry.area}-${entry.index}`}
                          type="button"
                          data-testid={`wardrobe-pick-${entry.area}-${entry.index}`}
                          onClick={() => {
                            if (pickerTarget.area === 'backpack_gear') {
                              onEquipBackpack(entry.area, entry.index);
                            } else if (pickerTarget.area === 'equipment') {
                              onEquipGear(entry.area, entry.index, pickerTarget.index);
                            } else {
                              onEquipAccessory(entry.area, entry.index, pickerTarget.index);
                            }
                            setSelected(null);
                            setBackpackSelected(false);
                          }}
                          title={`${def.name}${def.accessoryEffect ? ` · ${def.accessoryEffect.summary}` : ''}`}
                          aria-label={`Equipar ${def.name}`}
                          className="relative aspect-square w-full flex flex-col items-center justify-center border-2 border-[#4d9641] bg-[#fbf3df] hover:bg-[#ffe899] hover:border-[#2b1b10] cursor-pointer select-none transition-transform"
                        >
                          <ItemIcon id={entry.itemId} className="w-6 h-6 lg:w-7 lg:h-7 pointer-events-none" />
                          <span className="w-full text-center text-[8px] font-bold leading-none text-[#2b1b10] truncate px-0.5 mt-0.5">
                            {def.shortName}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                  {pickerOwnedEntries.length === 0 && (
                    <div className="mt-1.5 bg-[#fbf3df]/85 border border-dashed border-[#8a6740] px-2 py-1.5 text-[10px] font-semibold text-[#5c3e26] leading-snug">
                      {pickerTarget.area === 'backpack_gear'
                        ? 'No tienes otra mochila suelta. Toca abajo para ver su receta o quita la actual.'
                        : 'No tienes ninguna en tu mochila. Toca una abajo para ver su receta y crearla.'}
                    </div>
                  )}
                </div>

                {/* Catalog of craftable styles for this slot */}
                <div className="border-t border-[#b8925a] pt-1.5">
                  <div className="text-[10px] font-bold uppercase text-[#6b492e] mb-1 leading-none">
                    Catálogo (toca para fabricar)
                  </div>
                  <div className="inv-recipe-cols">
                    {pickerCatalogDefs.map((def) => {
                      const isEquippedHere = pickerCurrentSlot?.itemId === def.id;
                      const ownedCount = carryCounts.get(def.id) ?? 0;
                      return (
                        <button
                          key={def.id}
                          type="button"
                          data-testid={`wardrobe-catalog-${def.id}`}
                          onClick={() => jumpToCatalogItemRecipe(def.id)}
                          title={`${def.name}${def.accessoryEffect ? ` · ${def.accessoryEffect.summary}` : ''} · Toca para ver receta`}
                          className={`relative aspect-square w-full flex flex-col items-center justify-center border-2 cursor-pointer select-none ${
                            isEquippedHere
                              ? 'bg-[#d4f2c9] border-[#4d9641]'
                              : ownedCount > 0
                                ? 'bg-[#fbf3df] border-[#754f30]'
                                : 'bg-[#dfd0b0] border-[#99754c] opacity-75 hover:opacity-100'
                          }`}
                        >
                          <ItemIcon id={def.id} className="w-6 h-6 pointer-events-none" />
                          <span className="w-full text-center text-[8px] font-bold leading-none text-[#2b1b10] truncate px-0.5 mt-0.5">
                            {def.shortName}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Bottom strip */}
              <div className="shrink-0 bg-[#fbf3df] border-2 border-[#754f30] px-2 py-1 flex items-center justify-between gap-2 min-h-[42px]">
                <div className="min-w-0 flex-1">
                  <div className="text-[11px] font-bold text-[#2b1b10] truncate leading-tight">
                    {pickerCurrentDef ? pickerCurrentDef.name : pickerTitle}
                  </div>
                  <div className="text-[10px] text-[#5c3e26] truncate leading-tight">
                    {pickerCurrentDef?.id === 'traveler_backpack'
                      ? '+15 espacios de carga'
                      : pickerCurrentDef?.accessoryEffect?.summary ?? 'Toca un cuadrito verde para ponerlo'}
                  </div>
                </div>
                <button
                  type="button"
                  data-testid="wardrobe-to-recipes-btn"
                  onClick={() => {
                    setActiveTab(
                      pickerTarget.area === 'backpack_gear'
                        ? 'base'
                        : pickerTarget.area === 'accessories'
                          ? 'accessory'
                          : 'clothing',
                    );
                    setPickerTarget(null);
                  }}
                  className="pixel-btn bg-[#4d9641] text-[#fffef5] px-2 min-h-[30px] text-[10px] font-bold cursor-pointer shrink-0 whitespace-nowrap"
                >
                  {pickerTarget.area === 'backpack_gear'
                    ? 'Ver Mochila'
                    : pickerTarget.area === 'accessories'
                      ? 'Ver Acc.'
                      : 'Ver Ropa'}
                </button>
              </div>
            </div>
          ) : (
            <div className={`inv-col-craft ${hideRightOnNarrow ? 'inv-hide-narrow' : ''}`}>
              {/* Category Tabs */}
              <div
                className="flex items-center gap-1 overflow-x-auto pb-0.5 shrink-0"
                role="tablist"
                aria-label="Categorías de crafteo"
              >
                {CRAFT_TABS.map((tab) => {
                  const active = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      data-testid={`craft-tab-${tab.id}`}
                      onClick={() => setActiveTab(tab.id)}
                      className={`px-1.5 py-0.5 min-h-[24px] text-[10px] sm:text-[11px] font-bold border-2 transition-colors cursor-pointer whitespace-nowrap ${
                        active
                          ? 'bg-[#4d9641] text-[#fffef5] border-[#2b1b10]'
                          : 'bg-[#e6d5b1] text-[#5c3e26] border-[#99754c] hover:bg-[#f2e4c4]'
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>

              {/* Recipe Search Bar + Creables Toggle */}
              <div className="flex items-center gap-1 shrink-0">
                <div className="relative flex-1 min-w-0">
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Buscar receta..."
                    aria-label="Buscar receta"
                    data-testid="inv-recipe-search"
                    className="w-full bg-[#fbf3df] border-2 border-[#754f30] px-2 py-0.5 text-[11px] font-semibold text-[#2b1b10] placeholder:text-[#8a6740] focus:outline-none focus:border-[#2b1b10]"
                  />
                </div>
                {searchQuery.trim().length > 0 && (
                  <button
                    type="button"
                    data-testid="inv-recipe-search-clear"
                    aria-label="Limpiar búsqueda"
                    onClick={() => setSearchQuery('')}
                    className="px-2 py-0.5 min-h-[24px] text-[10px] font-bold border-2 border-[#754f30] bg-[#e6d5b1] text-[#2b1b10] hover:bg-[#f2e4c4] cursor-pointer shrink-0 whitespace-nowrap"
                  >
                    ✕
                  </button>
                )}
                <button
                  type="button"
                  data-testid="craft-filter-craftable"
                  aria-pressed={onlyCraftable}
                  onClick={() => setOnlyCraftable((v) => !v)}
                  className={`px-2 py-0.5 min-h-[24px] text-[10px] font-bold border-2 cursor-pointer shrink-0 whitespace-nowrap transition-colors ${
                    onlyCraftable
                      ? 'bg-[#4d9641] text-[#fffef5] border-[#2b1b10]'
                      : 'bg-[#e6d5b1] text-[#5c3e26] border-[#99754c] hover:bg-[#f2e4c4]'
                  }`}
                >
                  {onlyCraftable ? '✓ Creables' : 'Creables'}
                </button>
              </div>

              {/* Minecraft-Style Visual Icon Grid (double-click to craft!) */}
              <div
                data-testid="inv-recipe-grid"
                className="inv-recipe-scroll bg-[#e3d0a8]/75 border-2 border-[#8a6740] p-1.5"
              >
                {visibleRecipes.length > 0 ? (
                  <div className="inv-recipe-cols">
                    {visibleRecipes.map((recipe) => {
                      const outDef = ITEM_DEFINITIONS[recipe.outputId];
                      const ready = isRecipeCraftableInInventory(recipe);
                      const isSelected = selectedRecipe?.id === recipe.id;
                      const stationMark =
                        recipe.station === 'workbench'
                          ? 'M'
                          : recipe.station === 'furnace'
                            ? 'H'
                            : recipe.station === 'campfire'
                              ? 'F'
                              : recipe.station === 'anvil'
                                ? 'Y'
                                : recipe.station === 'alchemy_table'
                                  ? 'Q'
                                  : recipe.station === 'loom'
                                    ? 'T'
                                    : recipe.station === 'arcane_table'
                                      ? 'A'
                                      : null;
                      const stationMarkBg =
                        recipe.station === 'workbench'
                          ? 'bg-[#8f5934] text-[#fffef5]'
                          : recipe.station === 'furnace'
                            ? 'bg-[#5a6978] text-[#fffef5]'
                            : recipe.station === 'campfire'
                              ? 'bg-[#d96d2b] text-[#fffef5]'
                              : recipe.station === 'anvil'
                                ? 'bg-[#4f5d6b] text-[#fffef5]'
                                : recipe.station === 'alchemy_table'
                                  ? 'bg-[#6b3f8c] text-[#fffef5]'
                                  : recipe.station === 'loom'
                                    ? 'bg-[#a34d3b] text-[#fffef5]'
                                    : 'bg-[#364d94] text-[#fffef5]';

                      return (
                        <button
                          key={recipe.id}
                          type="button"
                          data-testid={`craft-${recipe.id}`}
                          onClick={() => handleRecipeTap(recipe, ready)}
                          onDoubleClick={() => handleRecipeDoubleClick(recipe, ready)}
                          title={`${outDef.name}${recipe.outputCount > 1 ? ` x${recipe.outputCount}` : ''} · Doble clic para crear`}
                          aria-label={`${outDef.name}${ready ? ' (creable)' : ''}`}
                          className={`relative aspect-square w-full flex items-center justify-center border-2 transition-transform cursor-pointer select-none ${
                            isSelected
                              ? 'bg-[#ffe899] border-[#2b1b10] ring-2 ring-[#e09f24] -translate-y-0.5'
                              : ready
                                ? 'bg-[#fbf3df] border-[#4d9641] hover:border-[#2b1b10]'
                                : 'bg-[#dfd0b0] border-[#99754c] opacity-60 hover:opacity-85'
                          }`}
                        >
                          <ItemIcon id={recipe.outputId} className="w-6 h-6 lg:w-7 lg:h-7 pointer-events-none" />
                          {recipe.outputCount > 1 && (
                            <span className="tabular-nums absolute bottom-0 right-0.5 text-[9px] font-bold leading-none text-[#24160c] bg-[#f4e4bc]/95 px-0.5 pointer-events-none">
                              {recipe.outputCount}
                            </span>
                          )}
                          {stationMark && (
                            <span
                              className={`absolute top-0 left-0 text-[8px] font-bold leading-none px-0.5 pointer-events-none ${stationMarkBg}`}
                            >
                              {stationMark}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <div className="p-2 text-[11px] font-semibold text-[#6b492e]">
                    {searchQuery.trim()
                      ? `Sin recetas que coincidan con "${searchQuery.trim()}".`
                      : onlyCraftable
                        ? 'No tienes materiales suficientes para recetas creables en este filtro.'
                        : 'Recolecta nuevos materiales para descubrir recetas en esta categoría.'}
                  </div>
                )}
              </div>

              {/* Compact Selected Recipe Visual Strip */}
              <div className="shrink-0 bg-[#fbf3df] border-2 border-[#754f30] px-2 py-1 flex items-center justify-between gap-2 min-h-[46px]">
                {selectedRecipe && selectedRecipeDef ? (
                  <>
                    <div className="flex items-center gap-2 min-w-0 flex-1">
                      <div className="w-8 h-8 bg-[#f4e4bc] border border-[#754f30] flex items-center justify-center shrink-0">
                        <ItemIcon id={selectedRecipe.outputId} className="w-6 h-6" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span className="text-xs font-bold leading-tight truncate">
                            {selectedRecipeDef.name}
                            {selectedRecipe.outputCount > 1 ? ` x${selectedRecipe.outputCount}` : ''}
                          </span>
                          {(selectedRecipeDef.accessoryEffect ||
                            selectedRecipeDef.category === 'food' ||
                            selectedRecipeDef.damage ||
                            selectedRecipeDef.arrowDamage) && (
                            <span className="text-[10px] font-semibold text-[#316329] truncate hidden sm:inline">
                              · {formatItemSummary(selectedRecipeDef)}
                            </span>
                          )}
                          {selectedRecipe.requiresWater && !nearWater && (
                            <span className="text-[9px] font-bold px-1 bg-[#f7dede] border border-[#b85656] text-[#692222] shrink-0">
                              Requiere agua
                            </span>
                          )}
                        </div>
                        {(selectedRecipeDef.accessoryEffect ||
                          selectedRecipeDef.category === 'food' ||
                          selectedRecipeDef.damage ||
                          selectedRecipeDef.arrowDamage) && (
                          <div className="text-[10px] font-semibold text-[#316329] leading-tight truncate sm:hidden">
                            {formatItemSummary(selectedRecipeDef)}
                          </div>
                        )}
                        <div className="flex flex-wrap items-center gap-1 mt-0.5">
                          {selectedRecipe.ingredients.map((ing) => {
                            const have = carryCounts.get(ing.itemId) ?? 0;
                            const ok = have >= ing.count;
                            return (
                              <span
                                key={ing.itemId}
                                title={ITEM_DEFINITIONS[ing.itemId].name}
                                className={`inline-flex items-center gap-1 tabular-nums text-[10px] font-bold px-1 py-0.5 border ${
                                  ok
                                    ? 'bg-[#dff5d3] border-[#4d9641] text-[#244f1c]'
                                    : 'bg-[#f7dede] border-[#b85656] text-[#692222]'
                                }`}
                              >
                                <ItemIcon id={ing.itemId} className="w-3.5 h-3.5 shrink-0" />
                                <span>
                                  {have}/{ing.count}
                                </span>
                              </span>
                            );
                          })}
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={!selectedRecipeReady || selectedRecipeIsBackpackOwned}
                      data-testid="craft-selected-btn"
                      onClick={() => onCraft(selectedRecipe.id)}
                      className={`pixel-btn px-2.5 min-h-[34px] text-xs font-bold shrink-0 whitespace-nowrap ${
                        selectedRecipeReady && !selectedRecipeIsBackpackOwned
                          ? 'bg-[#4d9641] text-[#fffef5] cursor-pointer'
                          : 'bg-[#b3a080] text-[#594732] opacity-80 cursor-not-allowed'
                      }`}
                    >
                      {getCraftActionLabel(selectedRecipe)}
                    </button>
                  </>
                ) : (
                  <div className="text-[11px] text-[#755534]">
                    Toca una receta para ver sus ingredientes · Doble clic para crear.
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Floating Drag Ghost */}
      {dragState && (
        <div
          ref={ghostRef}
          className={`fixed z-50 pointer-events-none w-10 h-10 flex items-center justify-center border-2 shadow-md ${
            dragState.overTrash
              ? 'bg-[#f7c8c8] border-[#a32c2c]'
              : dragState.outsidePanel
                ? 'bg-[#ffe8b3] border-[#b87324]'
                : 'bg-[#fff6dc] border-[#2b1b10]'
          }`}
          style={{
            left: 0,
            top: 0,
            transform: `translate3d(${initialPosRef.current.x}px, ${initialPosRef.current.y}px, 0) translate(-50%, -50%)`,
          }}
        >
          <ItemIcon id={dragState.itemId} className="w-6 h-6" />
          {dragState.count > 1 && (
            <span className="tabular-nums absolute bottom-0 right-0.5 text-[9px] font-bold leading-none text-[#24160c] bg-[#f4e4bc]/95 px-0.5">
              {dragState.count}
            </span>
          )}
        </div>
      )}
    </div>
  );
});
