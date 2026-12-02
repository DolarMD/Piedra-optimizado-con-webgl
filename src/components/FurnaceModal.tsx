import { memo, useCallback, useState } from 'react';
import {
  ITEM_DEFINITIONS,
  getFurnaceFuelDuration,
  getFurnaceSmeltSpec,
} from '../game/items';
import type { FurnaceModalArea } from '../game/simulation';
import type { CarryArea, FurnaceState, InventorySlot } from '../game/types';
import { ItemIcon, TrashIcon } from './PixelIcons';
import { useSlotDrag } from './useSlotDrag';
import { CARRY_AREAS, getCarrySlot } from './slotUtils';

interface FurnaceModalProps {
  furnace: FurnaceState;
  hotbar: Array<InventorySlot | null>;
  backpack: Array<InventorySlot | null>;
  wheelbarrowSlots: Array<InventorySlot | null> | null;
  backpackUnlocked: boolean;
  onSwapSlot: (
    fromArea: FurnaceModalArea,
    fromIndex: number,
    toArea: FurnaceModalArea,
    toIndex: number,
  ) => void;
  onQuickMove: (area: CarryArea, index: number) => void;
  onCollectOutput: () => void;
  onTrashSlot: (area: FurnaceModalArea, index: number) => void;
  onDropSlot: (area: FurnaceModalArea, index: number) => void;
  onConsumeFood: (area: CarryArea, index: number) => void;
  onClose: () => void;
}

type FurnaceSlotRef = { area: FurnaceModalArea; index: number };
const FURNACE_DRAG_AREAS: readonly FurnaceModalArea[] = ['fuel', 'input', 'output', ...CARRY_AREAS];

export const FurnaceModal = memo(function FurnaceModal({
  furnace,
  hotbar,
  backpack,
  wheelbarrowSlots,
  backpackUnlocked,
  onSwapSlot,
  onQuickMove,
  onCollectOutput,
  onTrashSlot,
  onDropSlot,
  onConsumeFood,
  onClose,
}: FurnaceModalProps) {
  const [selected, setSelected] = useState<FurnaceSlotRef | null>(null);

  const getSlot = useCallback(
    (area: FurnaceModalArea, index: number): InventorySlot | null => {
      if (area === 'fuel') return furnace.fuel;
      if (area === 'input') return furnace.input;
      if (area === 'output') return furnace.output;
      return getCarrySlot(area, index, hotbar, backpack, wheelbarrowSlots);
    },
    [furnace.fuel, furnace.input, furnace.output, hotbar, backpack, wheelbarrowSlots],
  );

  const canDropSlot = useCallback(
    (fromArea: FurnaceModalArea, fromIndex: number, toArea: FurnaceModalArea, toIndex: number) => {
      if (fromArea === toArea && fromIndex === toIndex) return true;
      if (toArea === 'output') return false;
      const src = getSlot(fromArea, fromIndex);
      const dst = getSlot(toArea, toIndex);
      if (!src) return false;
      if (toArea === 'fuel' && getFurnaceFuelDuration(src.itemId) <= 0) return false;
      if (toArea === 'input' && !getFurnaceSmeltSpec(src.itemId)) return false;
      if (fromArea === 'output' && dst && dst.itemId !== src.itemId) return false;
      if (fromArea === 'fuel' && dst && getFurnaceFuelDuration(dst.itemId) <= 0) return false;
      if (fromArea === 'input' && dst && !getFurnaceSmeltSpec(dst.itemId)) return false;
      return true;
    },
    [getSlot],
  );

  const {
    dragState,
    panelRef,
    trashRef,
    ghostRef,
    initialPosRef,
    suppressClickRef,
    beginSlotPointerDown,
  } = useSlotDrag<FurnaceModalArea>({
    validAreas: FURNACE_DRAG_AREAS,
    canDropSlot,
    onSwap: onSwapSlot,
    onTrash: onTrashSlot,
    onDropOutside: onDropSlot,
    onAfterDrag: () => setSelected(null),
  });

  const handleTap = (area: FurnaceModalArea, index: number) => {
    if (suppressClickRef.current) return;

    // Tapping output with nothing selected immediately collects output to inventory
    if (!selected && area === 'output') {
      if (furnace.output) {
        onCollectOutput();
      }
      return;
    }

    if (!selected) {
      if (getSlot(area, index)) {
        setSelected({ area, index });
      }
      return;
    }

    if (selected.area === area && selected.index === index) {
      setSelected(null);
      return;
    }

    // Cannot place player items into output
    if (area === 'output') {
      if (furnace.output) {
        setSelected({ area: 'output', index: 0 });
      } else {
        setSelected(null);
      }
      return;
    }

    const src = getSlot(selected.area, selected.index);
    if (src) {
      if (area === 'fuel' && getFurnaceFuelDuration(src.itemId) <= 0) {
        const dst = getSlot(area, index);
        setSelected(dst ? { area, index } : null);
        return;
      }
      if (area === 'input' && !getFurnaceSmeltSpec(src.itemId)) {
        const dst = getSlot(area, index);
        setSelected(dst ? { area, index } : null);
        return;
      }
    }

    onSwapSlot(selected.area, selected.index, area, index);
    setSelected(null);
  };

  const handleDoubleClickCarry = (
    area: 'hotbar' | 'backpack' | 'wheelbarrow',
    index: number,
  ) => {
    const slot = getSlot(area, index);
    if (!slot) return;
    if (getFurnaceSmeltSpec(slot.itemId) || getFurnaceFuelDuration(slot.itemId) > 0) {
      onQuickMove(area, index);
      setSelected(null);
    }
  };

  const handleTrashClick = () => {
    if (!selected) return;
    onTrashSlot(selected.area, selected.index);
    setSelected(null);
  };

  const burnRatio =
    furnace.burnDuration > 0 ? Math.max(0, Math.min(1, furnace.burnTime / furnace.burnDuration)) : 0;
  const smeltRatio =
    furnace.smeltDuration > 0
      ? Math.max(0, Math.min(1, furnace.smeltProgress / furnace.smeltDuration))
      : 0;
  const isBurning = furnace.burnTime > 0;
  const isSmelting = isBurning && Boolean(furnace.input);

  const selectedSlot = selected ? getSlot(selected.area, selected.index) : null;
  const selectedDef = selectedSlot ? ITEM_DEFINITIONS[selectedSlot.itemId] : null;
  const isSelectedCarry = Boolean(
    selected &&
      (selected.area === 'hotbar' ||
        selected.area === 'backpack' ||
        selected.area === 'wheelbarrow'),
  );
  const canQuickLoadSelected = Boolean(
    isSelectedCarry &&
      selectedSlot &&
      (getFurnaceSmeltSpec(selectedSlot.itemId) || getFurnaceFuelDuration(selectedSlot.itemId) > 0),
  );

  const renderCarrySlot = (
    slot: InventorySlot | null,
    area: 'hotbar' | 'backpack' | 'wheelbarrow',
    idx: number,
  ) => {
    const isSel = selected?.area === area && selected.index === idx;
    const isDraggingSrc = dragState?.area === area && dragState.index === idx;
    const isDropTarget =
      dragState?.overSlot?.area === area &&
      dragState.overSlot.index === idx &&
      !(dragState.area === area && dragState.index === idx);
    const def = slot ? ITEM_DEFINITIONS[slot.itemId] : null;
    const isFuelOrOre = Boolean(
      slot && (getFurnaceSmeltSpec(slot.itemId) || getFurnaceFuelDuration(slot.itemId) > 0),
    );
    return (
      <button
        key={`${area}-${idx}`}
        type="button"
        data-testid={`furnace-modal-${area}-${idx}`}
        data-slot-area={area}
        data-slot-index={idx}
        onPointerDown={(e) => beginSlotPointerDown(e, area, idx, slot)}
        onClick={() => handleTap(area, idx)}
        onDoubleClick={() => handleDoubleClickCarry(area, idx)}
        title={def ? def.name : 'Vacío'}
        className={`relative inv-slot-size flex items-center justify-center border-2 transition-transform touch-manipulation select-none cursor-pointer ${
          isDropTarget
            ? 'bg-[#d4f2c9] border-[#2e7023] ring-2 ring-[#4d9641]'
            : isSel
              ? 'bg-[#ffe899] border-[#2b1b10] ring-2 ring-[#e09f24] -translate-y-0.5'
              : slot
                ? isFuelOrOre
                  ? 'bg-[#fbf3df] border-[#4d9641] hover:border-[#2b1b10]'
                  : 'bg-[#fbf3df] border-[#754f30] hover:border-[#2b1b10]'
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

  return (
    <div
      className="absolute inset-0 z-30 flex items-center justify-center bg-[#18110b]/72 p-1.5 sm:p-3"
      role="dialog"
      aria-modal="true"
      aria-label="Horno de Fundición"
      data-testid="furnace-modal"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={panelRef}
        className="pixel-panel furnace-modal-panel flex flex-col p-2 sm:p-3 text-[#2b1b10] overflow-hidden"
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-2 pb-1.5 border-b-2 border-[#b8925a] shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <h2 className="text-sm sm:text-base font-bold leading-none truncate">
              Horno de Fundición
            </h2>
            <span
              data-testid="furnace-status-badge"
              className={`px-1.5 py-0.5 text-[10px] font-bold border border-[#2b1b10] whitespace-nowrap ${
                isSmelting
                  ? 'bg-[#e06a26] text-[#fffef5]'
                  : isBurning
                    ? 'bg-[#d98c3f] text-[#24160c]'
                    : 'bg-[#d8c49a] text-[#5c3e26]'
              }`}
            >
              {isSmelting ? 'Fundiendo...' : isBurning ? 'Caliente' : 'Apagado'}
            </span>
          </div>
          <button
            type="button"
            data-testid="close-furnace"
            onClick={onClose}
            className="pixel-btn bg-[#d9534f] text-[#fffef5] px-2.5 min-h-[30px] text-xs font-bold cursor-pointer shrink-0"
          >
            Cerrar
          </button>
        </div>

        {/* Body */}
        <div className="furnace-body-grid pt-2 flex-1 min-h-0">
          {/* Left: Smelting Chamber + Actions & Trash */}
          <div className="flex flex-col gap-2 min-h-0 justify-between">
            <div className="bg-[#dec89c] border-2 border-[#754f30] p-2.5 flex items-center justify-between gap-2">
              {/* Mineral (Top) + Flame + Carbón (Bottom) */}
              <div className="flex flex-col items-center gap-1.5">
                <span className="text-[9px] font-bold uppercase text-[#5c3e26] leading-none">
                  Mineral
                </span>
                <button
                  type="button"
                  data-testid="furnace-slot-input"
                  data-slot-area="input"
                  data-slot-index={0}
                  onPointerDown={(e) => beginSlotPointerDown(e, 'input', 0, furnace.input)}
                  onClick={() => handleTap('input', 0)}
                  title="Mineral a fundir (Cobre, Hierro, Plata, Oro o Acero)"
                  className={`relative w-11 h-11 flex items-center justify-center border-2 transition-transform touch-manipulation select-none cursor-pointer ${
                    dragState?.overSlot?.area === 'input'
                      ? 'bg-[#d4f2c9] border-[#2e7023] ring-2 ring-[#4d9641]'
                      : selected?.area === 'input'
                        ? 'bg-[#ffe899] border-[#2b1b10] ring-2 ring-[#e09f24]'
                        : furnace.input
                          ? 'bg-[#fbf3df] border-[#754f30]'
                          : 'bg-[#cfb788] border-dashed border-[#8a6740]'
                  } ${dragState?.area === 'input' ? 'opacity-40' : ''}`}
                >
                  {furnace.input ? (
                    <ItemIcon id={furnace.input.itemId} className="w-7 h-7 pointer-events-none" />
                  ) : (
                    <span className="text-[9px] font-bold text-[#755534]">Mena</span>
                  )}
                  {furnace.input && furnace.input.count > 1 && (
                    <span className="tabular-nums absolute bottom-0 right-0.5 text-[9px] font-bold leading-none text-[#24160c] bg-[#f4e4bc]/95 px-0.5 pointer-events-none">
                      {furnace.input.count}
                    </span>
                  )}
                </button>

                {/* Flame Bar */}
                <div className="flex items-center gap-1.5 my-0.5">
                  <svg viewBox="0 0 12 12" className="w-4 h-4 shrink-0" shapeRendering="crispEdges">
                    <rect x="4" y="1" width="4" height="2" fill={isBurning ? '#ff6a21' : '#8a6d52'} />
                    <rect x="3" y="3" width="6" height="4" fill={isBurning ? '#ff8b2b' : '#735840'} />
                    <rect x="2" y="6" width="8" height="4" fill={isBurning ? '#ff551a' : '#5e4733'} />
                    <rect x="4" y="5" width="4" height="5" fill={isBurning ? '#ffe66d' : '#8a6d52'} />
                  </svg>
                  <div className="w-10 h-2 bg-[#4a321f] border border-[#24160c] overflow-hidden">
                    <div
                      data-testid="furnace-burn-bar"
                      className="h-full bg-[#ff842b] transition-all duration-100"
                      style={{ width: `${Math.round(burnRatio * 100)}%` }}
                    />
                  </div>
                </div>

                <button
                  type="button"
                  data-testid="furnace-slot-fuel"
                  data-slot-area="fuel"
                  data-slot-index={0}
                  onPointerDown={(e) => beginSlotPointerDown(e, 'fuel', 0, furnace.fuel)}
                  onClick={() => handleTap('fuel', 0)}
                  title="Combustible (Carbón o Madera)"
                  className={`relative w-11 h-11 flex items-center justify-center border-2 transition-transform touch-manipulation select-none cursor-pointer ${
                    dragState?.overSlot?.area === 'fuel'
                      ? 'bg-[#d4f2c9] border-[#2e7023] ring-2 ring-[#4d9641]'
                      : selected?.area === 'fuel'
                        ? 'bg-[#ffe899] border-[#2b1b10] ring-2 ring-[#e09f24]'
                        : furnace.fuel
                          ? 'bg-[#fbf3df] border-[#754f30]'
                          : 'bg-[#cfb788] border-dashed border-[#8a6740]'
                  } ${dragState?.area === 'fuel' ? 'opacity-40' : ''}`}
                >
                  {furnace.fuel ? (
                    <ItemIcon id={furnace.fuel.itemId} className="w-7 h-7 pointer-events-none" />
                  ) : (
                    <span className="text-[9px] font-bold text-[#755534]">Carbón</span>
                  )}
                  {furnace.fuel && furnace.fuel.count > 1 && (
                    <span className="tabular-nums absolute bottom-0 right-0.5 text-[9px] font-bold leading-none text-[#24160c] bg-[#f4e4bc]/95 px-0.5 pointer-events-none">
                      {furnace.fuel.count}
                    </span>
                  )}
                </button>
                <span className="text-[9px] font-bold uppercase text-[#5c3e26] leading-none">
                  Combustible
                </span>
              </div>

              {/* Progress Gauge Arrow */}
              <div className="flex flex-col items-center gap-1 flex-1 px-1">
                <div className="w-full h-3 bg-[#4a321f] border-2 border-[#24160c] overflow-hidden relative">
                  <div
                    data-testid="furnace-progress-bar"
                    className="h-full bg-gradient-to-r from-[#ff7a24] to-[#ffd15c] transition-all duration-100"
                    style={{ width: `${Math.round(smeltRatio * 100)}%` }}
                  />
                </div>
                <span className="tabular-nums text-[10px] font-bold text-[#4a311c]">
                  {Math.round(smeltRatio * 100)}%
                </span>
              </div>

              {/* Output Slot */}
              <div className="flex flex-col items-center gap-1.5">
                <span className="text-[9px] font-bold uppercase text-[#5c3e26] leading-none">
                  Resultado
                </span>
                <button
                  type="button"
                  data-testid="furnace-slot-output"
                  data-slot-area="output"
                  data-slot-index={0}
                  onPointerDown={(e) => beginSlotPointerDown(e, 'output', 0, furnace.output)}
                  onClick={() => handleTap('output', 0)}
                  title="Lingote fundido (toca para recoger)"
                  className={`relative w-12 h-12 flex items-center justify-center border-2 transition-transform touch-manipulation select-none cursor-pointer ${
                    furnace.output
                      ? 'bg-[#fff3cf] border-[#4d9641] ring-2 ring-[#88cc66]'
                      : 'bg-[#cfb788] border-[#8a6740]'
                  } ${dragState?.area === 'output' ? 'opacity-40' : ''}`}
                >
                  {furnace.output ? (
                    <ItemIcon id={furnace.output.itemId} className="w-8 h-8 pointer-events-none" />
                  ) : (
                    <span className="text-[9px] font-bold text-[#755534]">Lingote</span>
                  )}
                  {furnace.output && furnace.output.count > 1 && (
                    <span className="tabular-nums absolute bottom-0 right-0.5 text-[10px] font-bold leading-none text-[#24160c] bg-[#f4e4bc]/95 px-0.5 pointer-events-none">
                      {furnace.output.count}
                    </span>
                  )}
                </button>
                {furnace.output && (
                  <button
                    type="button"
                    data-testid="furnace-collect-btn"
                    onClick={onCollectOutput}
                    className="pixel-btn bg-[#4d9641] text-[#fffef5] px-2 py-0.5 text-[10px] font-bold cursor-pointer"
                  >
                    Recoger
                  </button>
                )}
              </div>
            </div>

            {/* Action / Hint Bar + Trash */}
            <div className="shrink-0 flex items-stretch gap-1.5">
              <div className="flex-1 min-w-0 bg-[#fbf3df] border-2 border-[#754f30] px-2 py-1 min-h-[40px] flex items-center justify-between gap-1.5">
                {selectedDef && selected ? (
                  <>
                    <div className="min-w-0 flex-1 text-[10px] font-bold text-[#2b1b10] leading-tight truncate">
                      {selectedDef.name}
                      {selectedSlot && selectedSlot.count > 1 ? ` x${selectedSlot.count}` : ''}
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      {canQuickLoadSelected && (
                        <button
                          type="button"
                          data-testid="furnace-quickload-btn"
                          onClick={() => {
                            onQuickMove(
                              selected.area as 'hotbar' | 'backpack' | 'wheelbarrow',
                              selected.index,
                            );
                            setSelected(null);
                          }}
                          className="pixel-btn bg-[#4d9641] text-[#fffef5] px-2 min-h-[26px] text-[10px] font-bold cursor-pointer whitespace-nowrap"
                        >
                          Cargar
                        </button>
                      )}
                      {isSelectedCarry &&
                        (selectedDef.category === 'food' || selectedDef.usableLoot) && (
                          <button
                            type="button"
                            data-testid="furnace-eat-btn"
                            onClick={() => {
                              onConsumeFood(
                                selected.area as 'hotbar' | 'backpack' | 'wheelbarrow',
                                selected.index,
                              );
                              setSelected(null);
                            }}
                            className="pixel-btn bg-[#4d9641] text-[#fffef5] px-2 min-h-[26px] text-[10px] font-bold cursor-pointer whitespace-nowrap"
                          >
                            {selectedDef.usableLoot ? 'Abrir' : 'Comer'}
                          </button>
                        )}
                      <button
                        type="button"
                        data-testid="furnace-drop-btn"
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
                  <div className="text-[10px] font-semibold text-[#5c3e26] leading-tight">
                    Arrastra o toca 2 veces un carbón/mineral; usa el basurero para borrar.
                  </div>
                )}
              </div>

              <button
                ref={trashRef}
                type="button"
                data-testid="furnace-trash"
                aria-label="Basurero"
                title="Basurero: arrastra aquí o selecciona un ítem y pulsa borrar"
                onClick={handleTrashClick}
                className={`w-10 min-h-[40px] shrink-0 border-2 flex items-center justify-center transition-colors cursor-pointer ${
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

          {/* Right: Player Carry Slots */}
          <div className="flex flex-col gap-1.5 min-h-0 overflow-y-auto pr-0.5">
            <div className="text-[10px] font-bold uppercase text-[#6b492e] leading-none">
              En mano
            </div>
            <div className="grid grid-cols-5 gap-1 w-fit inv-slot-grid-align">
              {hotbar.map((slot, i) => renderCarrySlot(slot, 'hotbar', i))}
            </div>

            {backpackUnlocked && (
              <>
                <div className="text-[10px] font-bold uppercase text-[#6b492e] leading-none mt-0.5">
                  Mochila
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
