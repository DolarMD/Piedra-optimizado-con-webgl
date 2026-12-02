import { memo, useState } from 'react';
import { ITEM_DEFINITIONS } from '../game/items';
import type { CarryArea, InventorySlot } from '../game/types';
import { ItemIcon, TrashIcon } from './PixelIcons';
import { useSlotDrag } from './useSlotDrag';
import { CARRY_AREAS, getCarrySlot } from './slotUtils';

export type ChestModalArea = 'chest' | CarryArea;

const CHEST_DRAG_AREAS: readonly ChestModalArea[] = ['chest', ...CARRY_AREAS];

interface ChestModalProps {
  chestSlots: Array<InventorySlot | null>;
  hotbar: Array<InventorySlot | null>;
  backpack: Array<InventorySlot | null>;
  wheelbarrowSlots: Array<InventorySlot | null> | null;
  backpackUnlocked: boolean;
  onSwapChestSlot: (
    fromArea: ChestModalArea,
    fromIndex: number,
    toArea: ChestModalArea,
    toIndex: number,
  ) => void;
  onQuickMove: (area: ChestModalArea, index: number) => void;
  onTrashSlot: (area: ChestModalArea, index: number) => void;
  onDropSlot: (area: ChestModalArea, index: number) => void;
  onConsumeFood: (area: CarryArea, index: number) => void;
  onClose: () => void;
}

type ChestSlotRef = { area: ChestModalArea; index: number };

export const ChestModal = memo(function ChestModal({
  chestSlots,
  hotbar,
  backpack,
  wheelbarrowSlots,
  backpackUnlocked,
  onSwapChestSlot,
  onQuickMove,
  onTrashSlot,
  onDropSlot,
  onConsumeFood,
  onClose,
}: ChestModalProps) {
  const [selected, setSelected] = useState<ChestSlotRef | null>(null);

  const {
    dragState,
    panelRef,
    trashRef,
    ghostRef,
    initialPosRef,
    suppressClickRef,
    beginSlotPointerDown,
  } = useSlotDrag<ChestModalArea>({
    validAreas: CHEST_DRAG_AREAS,
    onSwap: onSwapChestSlot,
    onTrash: onTrashSlot,
    onDropOutside: onDropSlot,
    onAfterDrag: () => setSelected(null),
  });

  const getSlot = (area: ChestModalArea, index: number) => {
    if (area === 'chest') return chestSlots[index] ?? null;
    return getCarrySlot(area, index, hotbar, backpack, wheelbarrowSlots);
  };

  const handleTap = (area: ChestModalArea, index: number) => {
    if (suppressClickRef.current) return;
    if (!selected) {
      if (getSlot(area, index)) setSelected({ area, index });
      return;
    }
    if (selected.area === area && selected.index === index) {
      setSelected(null);
      return;
    }
    onSwapChestSlot(selected.area, selected.index, area, index);
    setSelected(null);
  };

  const handleDoubleClick = (area: ChestModalArea, index: number) => {
    if (!getSlot(area, index)) return;
    onQuickMove(area, index);
    setSelected(null);
  };

  const handleTrashClick = () => {
    if (!selected) return;
    onTrashSlot(selected.area, selected.index);
    setSelected(null);
  };

  const renderSlot = (slot: InventorySlot | null, area: ChestModalArea, idx: number) => {
    const isSel = selected?.area === area && selected.index === idx;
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
        data-testid={`chest-modal-${area}-${idx}`}
        data-slot-area={area}
        data-slot-index={idx}
        onPointerDown={(e) => beginSlotPointerDown(e, area, idx, slot)}
        onClick={() => handleTap(area, idx)}
        onDoubleClick={() => handleDoubleClick(area, idx)}
        title={def ? `${def.name} · Doble clic para transferir rápido` : 'Vacío'}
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

  const selectedSlot = selected ? getSlot(selected.area, selected.index) : null;
  const selectedDef = selectedSlot ? ITEM_DEFINITIONS[selectedSlot.itemId] : null;
  const isSelectedCarry = Boolean(
    selected &&
      (selected.area === 'hotbar' ||
        selected.area === 'backpack' ||
        selected.area === 'wheelbarrow'),
  );

  return (
    <div
      className="absolute inset-0 z-30 flex items-center justify-center bg-[#18110b]/72 p-1.5 sm:p-3"
      role="dialog"
      aria-modal="true"
      aria-label="Cofre de almacenamiento"
      data-testid="chest-modal"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={panelRef}
        className="pixel-panel chest-modal-panel flex flex-col p-2 sm:p-3 text-[#2b1b10] overflow-hidden"
      >
        <div className="flex items-center justify-between gap-2 pb-1.5 border-b-2 border-[#b8925a] shrink-0">
          <h2 className="text-sm sm:text-base font-bold leading-none">Cofre de Aldea</h2>
          <button
            type="button"
            data-testid="close-chest"
            onClick={onClose}
            className="pixel-btn bg-[#d9534f] text-[#fffef5] px-2.5 min-h-[30px] text-xs font-bold cursor-pointer shrink-0"
          >
            Cerrar
          </button>
        </div>

        <div className="chest-body-grid pt-2 flex-1 min-h-0">
          <div className="flex flex-col gap-2 min-h-0 justify-between">
            <div className="flex flex-col gap-1.5 min-h-0 overflow-y-auto pr-0.5">
              <div className="text-[10px] font-bold uppercase text-[#6b492e] leading-none">
                Interior del Cofre · doble clic transfiere
              </div>
              <div className="grid grid-cols-5 gap-1 w-fit inv-slot-grid-align bg-[#dec89c] p-1.5 border-2 border-[#754f30]">
                {chestSlots.map((slot, i) => renderSlot(slot, 'chest', i))}
              </div>
            </div>

            <div className="shrink-0 flex items-stretch gap-1.5">
              <div className="flex-1 min-w-0 bg-[#fbf3df] border-2 border-[#754f30] px-2 py-1 min-h-[40px] flex items-center justify-between gap-1.5">
                {selectedDef && selected ? (
                  <>
                    <div className="min-w-0 flex-1 text-[10px] font-bold text-[#2b1b10] leading-tight truncate">
                      {selectedDef.name}
                      {selectedSlot && selectedSlot.count > 1 ? ` x${selectedSlot.count}` : ''}
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        data-testid="chest-quickmove-btn"
                        onClick={() => {
                          onQuickMove(selected.area, selected.index);
                          setSelected(null);
                        }}
                        className="pixel-btn bg-[#4d9641] text-[#fffef5] px-2 min-h-[26px] text-[10px] font-bold cursor-pointer whitespace-nowrap"
                      >
                        {selected.area === 'chest' ? 'Tomar' : 'Guardar'}
                      </button>
                      {isSelectedCarry &&
                        (selectedDef.category === 'food' || selectedDef.usableLoot) && (
                          <button
                            type="button"
                            data-testid="chest-eat-btn"
                            onClick={() => {
                              onConsumeFood(
                                selected.area as 'hotbar' | 'backpack' | 'wheelbarrow',
                                selected.index,
                              );
                              setSelected(null);
                            }}
                            className="pixel-btn bg-[#4d9641] text-[#fffef5] px-1.5 min-h-[26px] text-[10px] font-bold cursor-pointer whitespace-nowrap"
                          >
                            {selectedDef.usableLoot ? 'Abrir' : 'Comer'}
                          </button>
                        )}
                      <button
                        type="button"
                        data-testid="chest-drop-btn"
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
                    Arrastra, toca 2 casillas para mover o usa el basurero para borrar.
                  </div>
                )}
              </div>

              <button
                ref={trashRef}
                type="button"
                data-testid="chest-trash"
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

          <div className="flex flex-col gap-1.5 min-h-0 overflow-y-auto pr-0.5">
            <div className="text-[10px] font-bold uppercase text-[#6b492e] leading-none">
              En mano
            </div>
            <div className="grid grid-cols-5 gap-1 w-fit inv-slot-grid-align">
              {hotbar.map((slot, i) => renderSlot(slot, 'hotbar', i))}
            </div>

            {backpackUnlocked && (
              <>
                <div className="text-[10px] font-bold uppercase text-[#6b492e] leading-none mt-0.5">
                  Tu Mochila
                </div>
                <div className="grid grid-cols-5 gap-1 w-fit inv-slot-grid-align">
                  {backpack.map((slot, i) => renderSlot(slot, 'backpack', i))}
                </div>
              </>
            )}

            {wheelbarrowSlots && (
              <>
                <div className="text-[10px] font-bold uppercase text-[#6b492e] leading-none mt-0.5">
                  Carretilla
                </div>
                <div className="grid grid-cols-5 gap-1 w-fit inv-slot-grid-align bg-[#dec89c]/65 p-1 border border-[#8a6740]">
                  {wheelbarrowSlots.map((slot, i) => renderSlot(slot, 'wheelbarrow', i))}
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
