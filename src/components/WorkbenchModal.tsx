import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CRAFTING_RECIPES,
  ITEM_DEFINITIONS,
  buildInventoryCountMap,
  canCraftRecipeWithCounts,
  filterCraftingRecipes,
  getRecipeIngredientCountFromMap,
} from '../game/items';
import { formatItemSummary } from '../game/batch3Systems';
import type {
  CarryArea,
  CraftingRecipe,
  InventorySlot,
  ModalCraftStationKind,
} from '../game/types';
import { ItemIcon, TrashIcon } from './PixelIcons';
import { useSlotDrag } from './useSlotDrag';
import {
  CARRY_AREAS,
  buildCraftCategoryTabs,
  getCarrySlot as readCarrySlot,
  type CraftCategoryTab,
} from './slotUtils';

type WorkbenchTab = CraftCategoryTab;
type CarrySlotRef = { area: CarryArea; index: number };

interface WorkbenchModalProps {
  stationKind?: ModalCraftStationKind;
  hotbar: Array<InventorySlot | null>;
  backpack: Array<InventorySlot | null>;
  wheelbarrowSlots: Array<InventorySlot | null> | null;
  backpackUnlocked: boolean;
  unlockedRecipeIds: string[];
  nearWater?: boolean;
  onSwapSlots: (
    fromArea: CarryArea,
    fromIndex: number,
    toArea: CarryArea,
    toIndex: number,
  ) => void;
  onTrashSlot: (area: CarryArea, index: number) => void;
  onDropSlot: (area: CarryArea, index: number) => void;
  onConsumeFood: (area: CarryArea, index: number) => void;
  onCraft: (recipeId: string) => void;
  onClose: () => void;
}

const STATION_META: Record<
  ModalCraftStationKind,
  {
    title: string;
    badge: string;
    badgeBg: string;
    mark: string;
    recipeLabel: string;
    emptyText: string;
  }
> = {
  workbench: {
    title: 'Mesa de Trabajo',
    badge: 'Taller activo',
    badgeBg: 'bg-[#8f5934]',
    mark: 'M',
    recipeLabel: 'Receta de Mesa',
    emptyText: 'Selecciona una receta abajo para colocarla en la mesa.',
  },
  anvil: {
    title: 'Yunque de Forja',
    badge: 'Forja metálica',
    badgeBg: 'bg-[#4f5d6b]',
    mark: 'Y',
    recipeLabel: 'Forja en Yunque',
    emptyText: 'Selecciona armas, herramientas o armaduras metálicas para forjar.',
  },
  alchemy_table: {
    title: 'Mesa de Alquimia',
    badge: 'Alquimia activa',
    badgeBg: 'bg-[#6b3f8c]',
    mark: 'Q',
    recipeLabel: 'Destilado alquímico',
    emptyText: 'Selecciona pociones o elixires para preparar en la mesa de alquimia.',
  },
  loom: {
    title: 'Telar Artesanal',
    badge: 'Costura y telas',
    badgeBg: 'bg-[#a34d3b]',
    mark: 'T',
    recipeLabel: 'Tejido en Telar',
    emptyText: 'Selecciona telas, ropa, capas, alfombras o estandartes.',
  },
  arcane_table: {
    title: 'Mesa Arcana',
    badge: 'Encantamiento',
    badgeBg: 'bg-[#364d94]',
    mark: 'A',
    recipeLabel: 'Forja arcana',
    emptyText: 'Selecciona anillos, talismanes, báculos, lámparas o reliquias.',
  },
};

const ALL_STATION_TABS = buildCraftCategoryTabs('Pociones');

export const WorkbenchModal = memo(function WorkbenchModal({
  stationKind = 'workbench',
  hotbar,
  backpack,
  wheelbarrowSlots,
  backpackUnlocked,
  unlockedRecipeIds,
  nearWater = false,
  onSwapSlots,
  onTrashSlot,
  onDropSlot,
  onConsumeFood,
  onCraft,
  onClose,
}: WorkbenchModalProps) {
  const [activeTab, setActiveTab] = useState<WorkbenchTab>('all');
  const [onlyCraftable, setOnlyCraftable] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedRecipeId, setSelectedRecipeId] = useState<string | null>(null);
  const [selectedCarry, setSelectedCarry] = useState<CarrySlotRef | null>(null);
  const lastTapRef = useRef<{ id: string; at: number } | null>(null);

  const {
    dragState,
    panelRef,
    trashRef,
    ghostRef,
    initialPosRef,
    suppressClickRef,
    beginSlotPointerDown,
  } = useSlotDrag<CarryArea>({
    validAreas: CARRY_AREAS,
    onSwap: onSwapSlots,
    onTrash: onTrashSlot,
    onDropOutside: onDropSlot,
    onAfterDrag: () => setSelectedCarry(null),
  });

  const meta = STATION_META[stationKind];
  const extraSlots = useMemo(() => wheelbarrowSlots ?? [], [wheelbarrowSlots]);
  const carryCounts = useMemo(
    () => buildInventoryCountMap(hotbar, backpack, extraSlots),
    [hotbar, backpack, extraSlots],
  );
  const unlockedSet = useMemo(() => new Set(unlockedRecipeIds), [unlockedRecipeIds]);

  const getCarrySlot = (area: CarryArea, index: number): InventorySlot | null =>
    readCarrySlot(area, index, hotbar, backpack, wheelbarrowSlots);

  const selectedCarrySlot = selectedCarry
    ? getCarrySlot(selectedCarry.area, selectedCarry.index)
    : null;
  const selectedCarryDef = selectedCarrySlot ? ITEM_DEFINITIONS[selectedCarrySlot.itemId] : null;

  // For workbench show workbench + hand recipes; specialized stations show strictly their own recipes.
  const stationRecipes = useMemo(() => {
    const list = CRAFTING_RECIPES.filter((r) => {
      if (!unlockedSet.has(r.id)) return false;
      if (stationKind === 'workbench') {
        return r.station === 'workbench' || r.station === 'hand';
      }
      return r.station === stationKind;
    });
    return list.sort((a, b) => {
      if (a.station === b.station) return 0;
      return a.station === stationKind ? -1 : 1;
    });
  }, [unlockedSet, stationKind]);

  const visibleTabs = useMemo(() => {
    const categories = new Set(stationRecipes.map((r) => r.category));
    return ALL_STATION_TABS.filter((tab) => tab.id === 'all' || categories.has(tab.id));
  }, [stationRecipes]);

  useEffect(() => {
    if (!visibleTabs.some((t) => t.id === activeTab)) {
      setActiveTab('all');
    }
  }, [visibleTabs, activeTab]);

  const nearbyStations = useMemo(
    () => ({
      hand: true,
      [stationKind]: true,
      water: nearWater,
    }),
    [stationKind, nearWater],
  );

  const isCraftable = useCallback(
    (recipe: CraftingRecipe) => {
      if (recipe.id === 'traveler_backpack' && backpackUnlocked) return false;
      return canCraftRecipeWithCounts(
        recipe,
        carryCounts,
        stationKind === 'workbench',
        false,
        false,
        nearbyStations,
      );
    },
    [backpackUnlocked, carryCounts, nearbyStations, stationKind],
  );

  const visibleRecipes = useMemo(
    () =>
      filterCraftingRecipes(stationRecipes, ITEM_DEFINITIONS, {
        tab: activeTab,
        query: searchQuery,
        onlyCraftable,
        isCraftable,
      }),
    [activeTab, searchQuery, onlyCraftable, stationRecipes, isCraftable],
  );

  useEffect(() => {
    if (visibleRecipes.length === 0) {
      setSelectedRecipeId(null);
      return;
    }
    if (!selectedRecipeId || !visibleRecipes.some((r) => r.id === selectedRecipeId)) {
      const firstReady = visibleRecipes.find((r) => isCraftable(r));
      setSelectedRecipeId((firstReady ?? visibleRecipes[0]).id);
    }
  }, [visibleRecipes, selectedRecipeId, isCraftable]);

  const selectedRecipe = useMemo(
    () => visibleRecipes.find((r) => r.id === selectedRecipeId) ?? visibleRecipes[0] ?? null,
    [visibleRecipes, selectedRecipeId],
  );
  const selectedReady = selectedRecipe ? isCraftable(selectedRecipe) : false;
  const selectedOutDef = selectedRecipe ? ITEM_DEFINITIONS[selectedRecipe.outputId] : null;
  const selectedOwnedBackpack =
    selectedRecipe?.id === 'traveler_backpack' && backpackUnlocked;

  const handleCarryTap = (area: CarryArea, index: number) => {
    if (suppressClickRef.current) return;
    if (!selectedCarry) {
      if (getCarrySlot(area, index)) {
        setSelectedCarry({ area, index });
      }
      return;
    }
    if (selectedCarry.area === area && selectedCarry.index === index) {
      setSelectedCarry(null);
      return;
    }
    onSwapSlots(selectedCarry.area, selectedCarry.index, area, index);
    setSelectedCarry(null);
  };

  const handleTrashSelected = () => {
    if (!selectedCarry) return;
    onTrashSlot(selectedCarry.area, selectedCarry.index);
    setSelectedCarry(null);
  };

  const handleRecipeClick = (recipe: CraftingRecipe, ready: boolean) => {
    const now = Date.now();
    const prev = lastTapRef.current;
    if (prev && prev.id === recipe.id && now - prev.at <= 360) {
      lastTapRef.current = null;
      if (ready) onCraft(recipe.id);
      return;
    }
    lastTapRef.current = { id: recipe.id, at: now };
    setSelectedRecipeId(recipe.id);
  };

  const handleRecipeDoubleClick = (recipe: CraftingRecipe, ready: boolean) => {
    lastTapRef.current = null;
    setSelectedRecipeId(recipe.id);
    if (ready) onCraft(recipe.id);
  };

  const renderCarrySlot = (slot: InventorySlot | null, area: CarryArea, idx: number) => {
    const isSel = selectedCarry?.area === area && selectedCarry.index === idx;
    const isDraggingSrc = dragState?.area === area && dragState.index === idx;
    const isDropTarget =
      dragState?.overSlot?.area === area &&
      dragState.overSlot.index === idx &&
      !(dragState.area === area && dragState.index === idx);
    const def = slot ? ITEM_DEFINITIONS[slot.itemId] : null;
    return (
      <button
        key={`${area}-${idx}`}
        type="button"
        data-testid={`wb-${area}-${idx}`}
        data-slot-area={area}
        data-slot-index={idx}
        onPointerDown={(e) => beginSlotPointerDown(e, area, idx, slot)}
        onClick={() => handleCarryTap(area, idx)}
        title={def ? `${def.name}${slot && slot.count > 1 ? ` x${slot.count}` : ''}` : 'Vacío'}
        className={`relative inv-slot-size flex items-center justify-center border-2 transition-transform touch-manipulation select-none cursor-pointer ${
          isDropTarget
            ? 'bg-[#d4f2c9] border-[#2e7023] ring-2 ring-[#4d9641]'
            : isSel
              ? 'bg-[#ffe899] border-[#2b1b10] ring-2 ring-[#e09f24] -translate-y-0.5'
              : slot
                ? 'bg-[#fbf3df] border-[#754f30] hover:border-[#2b1b10]'
                : 'bg-[#e6d5b1]/85 border-[#99754c]'
        } ${isDraggingSrc ? 'opacity-40' : ''}`}
      >
        {slot && <ItemIcon id={slot.itemId} className="inv-slot-icon pointer-events-none" />}
        {slot && slot.count > 1 && (
          <span className="tabular-nums absolute bottom-0 right-0.5 text-[9px] font-bold leading-none text-[#24160c] bg-[#f4e4bc]/95 px-0.5 pointer-events-none">
            {slot.count}
          </span>
        )}
      </button>
    );
  };

  const selectedSubtitle = selectedRecipe && selectedOutDef
    ? `${selectedRecipe.requiresWater && !nearWater ? 'Requiere agua · ' : ''}${
        selectedOutDef.accessoryEffect ||
        selectedOutDef.category === 'food' ||
        selectedOutDef.damage ||
        selectedOutDef.arrowDamage
          ? formatItemSummary(selectedOutDef)
          : selectedRecipe.station === 'hand'
            ? 'Receta básica'
            : meta.recipeLabel
      }`
    : '';

  return (
    <div
      className="absolute inset-0 z-30 flex items-center justify-center bg-[#18110b]/72 p-1.5 sm:p-3"
      role="dialog"
      aria-modal="true"
      aria-label={meta.title}
      data-testid="workbench-modal"
      data-station={stationKind}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={panelRef}
        className="pixel-panel wb-modal-panel flex flex-col p-2 text-[#2b1b10] overflow-hidden"
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-2 pb-1.5 border-b-2 border-[#b8925a] shrink-0">
          <div className="flex items-center gap-2 min-w-0 flex-wrap">
            <h2 className="text-sm sm:text-base font-bold leading-none truncate">
              {meta.title}
            </h2>
            <span className={`px-1.5 py-0.5 ${meta.badgeBg} text-[#fffef5] text-[10px] font-bold border border-[#2b1b10] whitespace-nowrap`}>
              {meta.badge}
            </span>
            {nearWater && (
              <span className="px-1.5 py-0.5 bg-[#2e85b8] text-[#fffef5] text-[10px] font-bold border border-[#2b1b10] whitespace-nowrap">
                Agua cerca
              </span>
            )}
          </div>
          <button
            type="button"
            data-testid="close-workbench"
            onClick={onClose}
            className="pixel-btn bg-[#d9534f] text-[#fffef5] px-2.5 min-h-[30px] text-xs font-bold cursor-pointer shrink-0"
          >
            Cerrar
          </button>
        </div>

        {/* Body */}
        <div className="wb-body-grid pt-2 flex-1 min-h-0">
          {/* Left: Player Materials + Move / Drop / Trash Controls */}
          <div className="wb-col-left">
            <div className="wb-col-scroll">
              <div className="text-[10px] font-bold uppercase text-[#6b492e] leading-none">
                Barra rápida
              </div>
              <div className="grid grid-cols-5 gap-1 w-fit inv-slot-grid-align">
                {hotbar.map((slot, i) => renderCarrySlot(slot, 'hotbar', i))}
              </div>

              {backpackUnlocked && (
                <>
                  <div className="text-[10px] font-bold uppercase text-[#6b492e] leading-none mt-0.5">
                    Mochila · toca o arrastra
                  </div>
                  <div className="grid grid-cols-5 gap-1 w-fit inv-slot-grid-align">
                    {backpack.map((slot, i) => renderCarrySlot(slot, 'backpack', i))}
                  </div>
                </>
              )}

              {wheelbarrowSlots && (
                <>
                  <div className="text-[10px] font-bold uppercase text-[#6b492e] leading-none mt-0.5">
                    Carretilla
                  </div>
                  <div className="grid grid-cols-5 gap-1 w-fit inv-slot-grid-align bg-[#dec89c]/65 p-1 border border-[#8a6740]">
                    {wheelbarrowSlots.map((slot, i) => renderCarrySlot(slot, 'wheelbarrow', i))}
                  </div>
                </>
              )}
            </div>

            <div className="shrink-0 flex items-stretch gap-1">
              <div className="flex-1 min-w-0 bg-[#fbf3df] border-2 border-[#754f30] px-1.5 py-1 min-h-[36px] flex items-center justify-between gap-1">
                {selectedCarryDef && selectedCarry ? (
                  <>
                    <div className="min-w-0 flex-1">
                      <div className="text-[10px] font-bold text-[#2b1b10] truncate leading-tight">
                        {selectedCarryDef.name}
                        {selectedCarrySlot && selectedCarrySlot.count > 1 ? ` x${selectedCarrySlot.count}` : ''}
                      </div>
                      <div className="text-[9px] text-[#5c3e26] leading-tight truncate">
                        Toca casilla para mover
                      </div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      {(selectedCarryDef.category === 'food' || selectedCarryDef.usableLoot) && (
                        <button
                          type="button"
                          data-testid="wb-eat-btn"
                          onClick={() => {
                            onConsumeFood(selectedCarry.area, selectedCarry.index);
                            setSelectedCarry(null);
                          }}
                          className="pixel-btn bg-[#4d9641] text-[#fffef5] px-1.5 min-h-[24px] text-[10px] font-bold cursor-pointer whitespace-nowrap"
                        >
                          {selectedCarryDef.usableLoot ? 'Abrir' : 'Comer'}
                        </button>
                      )}
                      <button
                        type="button"
                        data-testid="wb-drop-btn"
                        onClick={() => {
                          onDropSlot(selectedCarry.area, selectedCarry.index);
                          setSelectedCarry(null);
                        }}
                        className="pixel-btn bg-[#d9a14a] text-[#24160c] px-1.5 min-h-[24px] text-[10px] font-bold cursor-pointer whitespace-nowrap"
                      >
                        Soltar
                      </button>
                    </div>
                  </>
                ) : (
                  <div className="text-[10px] font-semibold text-[#6b492e] leading-tight">
                    Arrastra para mover o toca un ítem para soltar / borrar.
                  </div>
                )}
              </div>

              <button
                ref={trashRef}
                type="button"
                data-testid="wb-trash"
                aria-label="Basurero"
                title="Basurero: arrastra aquí o selecciona un ítem y pulsa borrar"
                onClick={handleTrashSelected}
                className={`w-9 min-h-[36px] shrink-0 border-2 flex items-center justify-center transition-colors cursor-pointer ${
                  dragState?.overTrash
                    ? 'bg-[#e86b6b] border-[#5e1414] ring-2 ring-[#ff9e9e]'
                    : selectedCarry
                      ? 'bg-[#f5d5d5] border-[#a33b3b] hover:bg-[#ebbcbc]'
                      : 'bg-[#e6d5b1] border-[#754f30] hover:bg-[#ebd8b0]'
                }`}
              >
                <TrashIcon className="w-4 h-4 pointer-events-none" />
              </button>
            </div>
          </div>

          {/* Right: Crafting Station Assembly Tray + Visual Recipe Grid */}
          <div className="wb-col-right">
            <div className="shrink-0 bg-[#dec89c] border-2 border-[#754f30] p-2 flex items-center justify-between gap-2">
              {selectedRecipe && selectedOutDef ? (
                <>
                  <div className="flex items-center gap-1.5 min-w-0 flex-1 flex-wrap">
                    {selectedRecipe.ingredients.map((ing, idx) => {
                      const have = getRecipeIngredientCountFromMap(carryCounts, ing.itemId);
                      const ok = have >= ing.count;
                      return (
                        <div key={ing.itemId} className="flex items-center gap-1 shrink-0">
                          {idx > 0 && (
                            <span className="text-xs font-bold text-[#6b492e]">+</span>
                          )}
                          <div
                            title={`${ITEM_DEFINITIONS[ing.itemId].name}${ing.itemId === 'wood' ? ' (cualquier madera)' : ''}`}
                            className={`relative min-w-[38px] px-1 h-9 flex flex-col items-center justify-center border-2 ${
                              ok
                                ? 'bg-[#fbf3df] border-[#4d9641]'
                                : 'bg-[#f7dede] border-[#b85656]'
                            }`}
                          >
                            <ItemIcon id={ing.itemId} className="w-5 h-5" />
                            <span
                              className={`tabular-nums text-[8px] font-bold leading-none ${
                                ok ? 'text-[#244f1c]' : 'text-[#731c1c]'
                              }`}
                            >
                              {have}/{ing.count}
                            </span>
                          </div>
                        </div>
                      );
                    })}

                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className="text-sm font-bold text-[#5c3e26] px-0.5 shrink-0">→</span>

                      <button
                        type="button"
                        disabled={!selectedReady || selectedOwnedBackpack}
                        data-testid="workbench-output-slot"
                        onClick={() => onCraft(selectedRecipe.id)}
                        title={`Fabricar ${selectedOutDef.name}`}
                        className={`relative w-10 h-10 flex items-center justify-center border-2 cursor-pointer shrink-0 ${
                          selectedReady && !selectedOwnedBackpack
                            ? 'bg-[#fff3cf] border-[#4d9641] ring-2 ring-[#88cc66]'
                            : 'bg-[#e6d5b1] border-[#8a6740] opacity-75'
                        }`}
                      >
                        <ItemIcon id={selectedRecipe.outputId} className="w-7 h-7" />
                        {selectedRecipe.outputCount > 1 && (
                          <span className="tabular-nums absolute bottom-0 right-0.5 text-[9px] font-bold leading-none text-[#24160c] bg-[#f4e4bc]/95 px-0.5">
                            {selectedRecipe.outputCount}
                          </span>
                        )}
                      </button>

                      <div className="min-w-0 ml-0.5">
                        <div className="text-xs font-bold leading-tight truncate">
                          {selectedOutDef.name}
                        </div>
                        <div className="text-[10px] text-[#5c3e26] leading-tight truncate">
                          {selectedSubtitle}
                        </div>
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={!selectedReady || selectedOwnedBackpack}
                    data-testid="workbench-craft-btn"
                    onClick={() => onCraft(selectedRecipe.id)}
                    className={`pixel-btn px-2.5 min-h-[34px] text-xs font-bold shrink-0 whitespace-nowrap ${
                      selectedReady && !selectedOwnedBackpack
                        ? 'bg-[#4d9641] text-[#fffef5] cursor-pointer'
                        : 'bg-[#b3a080] text-[#594732] opacity-80 cursor-not-allowed'
                    }`}
                  >
                    {selectedOwnedBackpack ? 'Equipada' : 'Fabricar'}
                  </button>
                </>
              ) : (
                <div className="text-[11px] font-semibold text-[#5c3e26]">
                  {meta.emptyText}
                </div>
              )}
            </div>

            {/* Category Filters + Creables Toggle */}
            <div className="flex items-center justify-between gap-1.5 flex-wrap shrink-0">
              <div className="flex flex-wrap items-center gap-1" role="tablist">
                {visibleTabs.map((tab) => {
                  const active = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      data-testid={`wb-tab-${tab.id}`}
                      onClick={() => setActiveTab(tab.id)}
                      className={`px-1.5 py-0.5 min-h-[24px] text-[10px] sm:text-[11px] font-bold border-2 cursor-pointer whitespace-nowrap ${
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

              <button
                type="button"
                data-testid="wb-filter-craftable"
                aria-pressed={onlyCraftable}
                onClick={() => setOnlyCraftable((v) => !v)}
                className={`px-2 py-0.5 text-[10px] font-bold border-2 cursor-pointer whitespace-nowrap ${
                  onlyCraftable
                    ? 'bg-[#4d9641] text-[#fffef5] border-[#2b1b10]'
                    : 'bg-[#e6d5b1] text-[#5c3e26] border-[#99754c] hover:bg-[#f2e4c4]'
                }`}
              >
                {onlyCraftable ? '✓ Creables' : 'Solo creables'}
              </button>
            </div>

            {/* Recipe Search Bar */}
            <div className="flex items-center gap-1 shrink-0">
              <div className="relative flex-1 min-w-0">
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Buscar receta o material..."
                  aria-label={`Buscar receta en ${meta.title}`}
                  data-testid="wb-recipe-search"
                  className="w-full bg-[#fbf3df] border-2 border-[#754f30] px-2 py-0.5 text-[11px] font-semibold text-[#2b1b10] placeholder:text-[#8a6740] focus:outline-none focus:border-[#2b1b10]"
                />
              </div>
              {searchQuery.trim().length > 0 && (
                <button
                  type="button"
                  data-testid="wb-recipe-search-clear"
                  aria-label="Limpiar búsqueda"
                  onClick={() => setSearchQuery('')}
                  className="px-2 py-0.5 min-h-[24px] text-[10px] font-bold border-2 border-[#754f30] bg-[#e6d5b1] text-[#2b1b10] hover:bg-[#f2e4c4] cursor-pointer shrink-0 whitespace-nowrap"
                >
                  ✕
                </button>
              )}
            </div>

            {/* Visual Recipe Grid */}
            <div
              data-testid="workbench-recipe-grid"
              className="wb-recipe-scroll bg-[#e3d0a8]/75 border-2 border-[#8a6740] p-1.5"
            >
              {visibleRecipes.length > 0 ? (
                <div className="wb-recipe-cols">
                  {visibleRecipes.map((recipe) => {
                    const outDef = ITEM_DEFINITIONS[recipe.outputId];
                    const ready = isCraftable(recipe);
                    const isSelected = selectedRecipe?.id === recipe.id;
                    return (
                      <button
                        key={recipe.id}
                        type="button"
                        data-testid={`wb-craft-${recipe.id}`}
                        onClick={() => handleRecipeClick(recipe, ready)}
                        onDoubleClick={() => handleRecipeDoubleClick(recipe, ready)}
                        title={`${outDef.name}${recipe.outputCount > 1 ? ` x${recipe.outputCount}` : ''} · Doble clic para fabricar`}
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
                        {recipe.station === stationKind && (
                          <span className={`absolute top-0 left-0 text-[8px] font-bold leading-none px-0.5 ${meta.badgeBg} text-[#fffef5] pointer-events-none`}>
                            {meta.mark}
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
                    : stationRecipes.length === 0
                      ? 'Descubre nuevos materiales para desbloquear recetas en esta estación.'
                      : 'No tienes materiales suficientes para recetas creables en este filtro.'}
                </div>
              )}
            </div>
          </div>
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
