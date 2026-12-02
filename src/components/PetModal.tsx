import { memo, useEffect, useState } from 'react';
import { ITEM_DEFINITIONS } from '../game/items';
import { PET_SPECS } from '../game/pets';
import type { PetBagArea } from '../game/simulation';
import type { HudPetSummary, InventorySlot } from '../game/types';
import { ItemIcon, PetPawIcon, TrashIcon } from './PixelIcons';
import { useSlotDrag } from './useSlotDrag';
import { CARRY_AREAS, getCarrySlot } from './slotUtils';

const PET_BAG_DRAG_AREAS: readonly PetBagArea[] = ['pet', ...CARRY_AREAS];

interface PetModalProps {
  pets: HudPetSummary[];
  initialPetId: string | null;
  maxActivePets: number;
  hotbar: Array<InventorySlot | null>;
  backpack: Array<InventorySlot | null>;
  wheelbarrowSlots: Array<InventorySlot | null> | null;
  backpackUnlocked: boolean;
  onSelectMode: (petId: string, mode: 'active' | 'stay' | 'home') => void;
  onRenamePet: (petId: string, name: string) => void;
  onFeedPet: (petId: string) => void;
  onShearPet: (petId: string) => void;
  onReleasePet: (petId: string) => void;
  onSwapBagSlot: (
    petId: string,
    fromArea: PetBagArea,
    fromIndex: number,
    toArea: PetBagArea,
    toIndex: number,
  ) => void;
  onQuickMoveBagSlot: (petId: string, area: PetBagArea, index: number) => void;
  onTrashBagSlot: (petId: string, area: PetBagArea, index: number) => void;
  onDropBagSlot: (petId: string, area: PetBagArea, index: number) => void;
  onClose: () => void;
}

type PetSlotRef = { area: PetBagArea; index: number };

const MODE_LABELS: Record<'active' | 'stay' | 'home', string> = {
  active: 'Seguir',
  stay: 'Esperar',
  home: 'Refugio',
};

export const PetModal = memo(function PetModal({
  pets,
  initialPetId,
  maxActivePets,
  hotbar,
  backpack,
  wheelbarrowSlots,
  backpackUnlocked,
  onSelectMode,
  onRenamePet,
  onFeedPet,
  onShearPet,
  onReleasePet,
  onSwapBagSlot,
  onQuickMoveBagSlot,
  onTrashBagSlot,
  onDropBagSlot,
  onClose,
}: PetModalProps) {
  const [selectedPetId, setSelectedPetId] = useState<string | null>(initialPetId ?? pets[0]?.id ?? null);
  const [selectedSlotRef, setSelectedSlotRef] = useState<PetSlotRef | null>(null);
  const [editingName, setEditingName] = useState(false);
  const [draftName, setDraftName] = useState('');
  const [confirmRelease, setConfirmRelease] = useState(false);

  const activePet =
    pets.find((p) => p.id === selectedPetId) ??
    pets.find((p) => p.id === initialPetId) ??
    pets[0] ??
    null;

  useEffect(() => {
    if (initialPetId && pets.some((p) => p.id === initialPetId)) {
      setSelectedPetId(initialPetId);
    } else if (pets.length > 0 && !pets.some((p) => p.id === selectedPetId)) {
      setSelectedPetId(pets[0].id);
    }
    setSelectedSlotRef(null);
    setConfirmRelease(false);
    setEditingName(false);
  }, [initialPetId, pets.length]);

  const currentPetId = activePet?.id ?? '';

  const {
    dragState,
    panelRef,
    trashRef,
    ghostRef,
    initialPosRef,
    suppressClickRef,
    beginSlotPointerDown,
  } = useSlotDrag<PetBagArea>({
    validAreas: PET_BAG_DRAG_AREAS,
    onSwap: (fromArea, fromIndex, toArea, toIndex) => {
      if (!currentPetId) return;
      onSwapBagSlot(currentPetId, fromArea, fromIndex, toArea, toIndex);
    },
    onTrash: (area, index) => {
      if (!currentPetId) return;
      onTrashBagSlot(currentPetId, area, index);
    },
    onDropOutside: (area, index) => {
      if (!currentPetId) return;
      onDropBagSlot(currentPetId, area, index);
    },
    onAfterDrag: () => setSelectedSlotRef(null),
  });

  const getSlot = (area: PetBagArea, index: number): InventorySlot | null => {
    if (area === 'pet') return activePet?.bagSlots[index] ?? null;
    return getCarrySlot(area, index, hotbar, backpack, wheelbarrowSlots);
  };

  const handleTap = (area: PetBagArea, index: number) => {
    if (!currentPetId || suppressClickRef.current) return;
    if (!selectedSlotRef) {
      if (getSlot(area, index)) setSelectedSlotRef({ area, index });
      return;
    }
    if (selectedSlotRef.area === area && selectedSlotRef.index === index) {
      setSelectedSlotRef(null);
      return;
    }
    onSwapBagSlot(currentPetId, selectedSlotRef.area, selectedSlotRef.index, area, index);
    setSelectedSlotRef(null);
  };

  const handleDoubleClick = (area: PetBagArea, index: number) => {
    if (!currentPetId || !getSlot(area, index)) return;
    onQuickMoveBagSlot(currentPetId, area, index);
    setSelectedSlotRef(null);
  };

  const renderSlot = (slot: InventorySlot | null, area: PetBagArea, idx: number) => {
    const isSel = selectedSlotRef?.area === area && selectedSlotRef.index === idx;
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
        data-testid={`pet-modal-${area}-${idx}`}
        data-slot-area={area}
        data-slot-index={idx}
        onPointerDown={(e) => beginSlotPointerDown(e, area, idx, slot)}
        onClick={() => handleTap(area, idx)}
        onDoubleClick={() => handleDoubleClick(area, idx)}
        title={def ? `${def.name} · Doble clic para transferir` : 'Vacío'}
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

  const activeCount = pets.filter((p) => p.mode === 'active').length;
  const spec = activePet ? PET_SPECS[activePet.kind] : null;
  const selectedSlot = selectedSlotRef ? getSlot(selectedSlotRef.area, selectedSlotRef.index) : null;
  const selectedDef = selectedSlot ? ITEM_DEFINITIONS[selectedSlot.itemId] : null;
  const bagColsClass =
    activePet && activePet.bagSlots.length >= 12
      ? 'grid-cols-4'
      : activePet && activePet.bagSlots.length >= 6
        ? 'grid-cols-3'
        : 'grid-cols-4';

  return (
    <div
      className="absolute inset-0 z-30 flex items-center justify-center bg-[#18110b]/72 p-1.5 sm:p-3"
      role="dialog"
      aria-modal="true"
      aria-label="Mascotas y Compañeros"
      data-testid="pet-modal"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={panelRef}
        className="pixel-panel chest-modal-panel flex flex-col p-2 sm:p-3 text-[#2b1b10] overflow-hidden"
      >
        <div className="flex items-center justify-between gap-2 pb-1.5 border-b-2 border-[#b8925a] shrink-0">
          <div className="flex items-center gap-1.5 min-w-0">
            <PetPawIcon className="w-5 h-5 shrink-0" />
            <h2 className="text-sm sm:text-base font-bold leading-none truncate">
              Mascotas · Activas {activeCount}/{maxActivePets}
            </h2>
          </div>
          <button
            type="button"
            data-testid="close-pet"
            onClick={onClose}
            className="pixel-btn bg-[#d9534f] text-[#fffef5] px-2.5 min-h-[30px] text-xs font-bold cursor-pointer shrink-0"
          >
            Cerrar
          </button>
        </div>

        {pets.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center text-center p-4 gap-2">
            <PetPawIcon className="w-10 h-10 opacity-85" />
            <div className="text-sm font-bold text-[#2b1b10]">Aún no tienes mascotas</div>
            <p className="text-xs font-medium text-[#5c3e26] max-w-sm leading-relaxed">
              Acércate a cualquier animal silvestre sosteniendo su comida favorita o una{' '}
              <strong>Galleta de Doma</strong> en la mano y pulsa <strong>Interactuar (F)</strong> para
              domesticarlo.
            </p>
            <div className="text-[11px] font-bold text-[#4a3019] bg-[#e6d5b1] border-2 border-[#754f30] px-2.5 py-1.5">
              Receta: 2 Bayas + 1 Fibra → 2 Galletas de Doma
            </div>
          </div>
        ) : (
          <div className="flex flex-col flex-1 min-h-0 pt-2 gap-2">
            {/* Roster selector */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 shrink-0">
              {pets.map((p) => {
                const isCurr = p.id === activePet?.id;
                const modeBorder =
                  p.mode === 'active'
                    ? 'border-[#3d7c33]'
                    : p.mode === 'stay'
                      ? 'border-[#b37820]'
                      : 'border-[#8a6740]';
                return (
                  <button
                    key={p.id}
                    type="button"
                    data-testid={`pet-roster-${p.id}`}
                    onClick={() => {
                      setSelectedPetId(p.id);
                      setSelectedSlotRef(null);
                      setConfirmRelease(false);
                      setEditingName(false);
                    }}
                    className={`flex items-center gap-1.5 px-2 py-1 border-2 text-left shrink-0 cursor-pointer transition-colors ${
                      isCurr
                        ? 'bg-[#ffe899] border-[#2b1b10] ring-1 ring-[#e09f24]'
                        : `bg-[#fbf3df] ${modeBorder} hover:bg-[#f4e4bc]`
                    }`}
                  >
                    <span
                      className="w-2.5 h-2.5 border border-[#2b1b10] shrink-0"
                      style={{ backgroundColor: p.collarColor }}
                    />
                    <span className="text-xs font-bold leading-none">{p.name}</span>
                    <span className="text-[10px] font-bold px-1 bg-[#dec89c] text-[#4a3019]">
                      {p.mode === 'active' ? 'Siguiendo' : p.mode === 'stay' ? 'Espera' : 'Refugio'}
                    </span>
                  </button>
                );
              })}
            </div>

            {activePet && spec && (
              <div className="pet-body-grid flex-1 min-h-0">
                {/* Left Column: Pet profile, modes, care & Alforjas */}
                <div className="flex flex-col gap-2 min-h-0 overflow-y-auto pr-0.5">
                  <div className="bg-[#fbf3df] border-2 border-[#754f30] p-2 flex flex-col gap-1.5">
                    <div className="flex items-center justify-between gap-2">
                      {editingName ? (
                        <form
                          className="flex items-center gap-1 flex-1 min-w-0"
                          onSubmit={(e) => {
                            e.preventDefault();
                            if (draftName.trim()) {
                              onRenamePet(activePet.id, draftName);
                            }
                            setEditingName(false);
                          }}
                        >
                          <input
                            type="text"
                            maxLength={22}
                            value={draftName}
                            onChange={(e) => setDraftName(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Escape') {
                                e.preventDefault();
                                setEditingName(false);
                              }
                            }}
                            data-testid="pet-rename-input"
                            className="flex-1 min-w-0 bg-[#fffaf0] border-2 border-[#2b1b10] px-1.5 py-0.5 text-xs font-bold focus:outline-none"
                            autoFocus
                          />
                          <button
                            type="submit"
                            className="pixel-btn bg-[#4d9641] text-[#fffef5] px-2 py-0.5 text-[10px] font-bold cursor-pointer"
                          >
                            OK
                          </button>
                        </form>
                      ) : (
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span
                            className="w-3 h-3 border border-[#2b1b10] shrink-0"
                            style={{ backgroundColor: activePet.collarColor }}
                          />
                          <span className="text-sm font-bold truncate">{activePet.name}</span>
                          <button
                            type="button"
                            data-testid="pet-rename-btn"
                            onClick={() => {
                              setDraftName(activePet.name);
                              setEditingName(true);
                            }}
                            className="text-[10px] font-bold px-1.5 py-0.5 bg-[#e6d5b1] border border-[#754f30] cursor-pointer hover:bg-[#dec89c]"
                          >
                            Editar
                          </button>
                        </div>
                      )}
                      <span className="text-[10px] font-bold uppercase px-1.5 py-0.5 bg-[#dec89c] border border-[#754f30] shrink-0">
                        {activePet.roleLabel}
                      </span>
                    </div>

                    {/* HP bar */}
                    <div className="flex items-center gap-2">
                      <div className="flex-1 h-3 bg-[#362216] border border-[#2b1b10] relative overflow-hidden">
                        <div
                          className={`h-full transition-all ${
                            activePet.knockedOut ? 'bg-[#e6a32e]' : 'bg-[#5bb850]'
                          }`}
                          style={{
                            width: `${Math.max(0, Math.min(100, (activePet.hp / activePet.maxHp) * 100))}%`,
                          }}
                        />
                      </div>
                      <span className="text-[11px] font-bold tabular-nums shrink-0">
                        {activePet.knockedOut
                          ? 'Aturdida'
                          : `${activePet.hp}/${activePet.maxHp} HP`}
                      </span>
                    </div>

                    <div className="text-[11px] font-medium text-[#4a3019] leading-snug">
                      {activePet.abilitySummary}
                    </div>

                    {/* Mode Controls */}
                    <div className="grid grid-cols-3 gap-1 pt-0.5">
                      {(['active', 'stay', 'home'] as const).map((m) => (
                        <button
                          key={m}
                          type="button"
                          data-testid={`pet-mode-${m}`}
                          onClick={() => onSelectMode(activePet.id, m)}
                          className={`pixel-btn px-2 min-h-[28px] text-[11px] font-bold cursor-pointer ${
                            activePet.mode === m
                              ? 'bg-[#4d9641] text-[#fffef5]'
                              : 'bg-[#e6d5b1] text-[#2b1b10] hover:bg-[#f2e2be]'
                          }`}
                        >
                          {MODE_LABELS[m]}
                        </button>
                      ))}
                    </div>

                    {/* Care / Shear / Release */}
                    <div className="flex items-center flex-wrap gap-1.5 pt-0.5">
                      {(activePet.hp < activePet.maxHp || activePet.knockedOut) && (
                        <button
                          type="button"
                          data-testid="pet-feed-btn"
                          onClick={() => onFeedPet(activePet.id)}
                          className="pixel-btn bg-[#4d9641] text-[#fffef5] px-2.5 min-h-[28px] text-[11px] font-bold cursor-pointer"
                        >
                          Curar con comida
                        </button>
                      )}
                      {activePet.canShear && (
                        <button
                          type="button"
                          data-testid="pet-shear-btn"
                          onClick={() => onShearPet(activePet.id)}
                          className="pixel-btn bg-[#d9a14a] text-[#24160c] px-2.5 min-h-[28px] text-[11px] font-bold cursor-pointer"
                        >
                          Esquilar lana
                        </button>
                      )}
                      <div className="ml-auto flex items-center gap-1">
                        {confirmRelease ? (
                          <>
                            <button
                              type="button"
                              data-testid="pet-release-confirm"
                              onClick={() => {
                                onReleasePet(activePet.id);
                                setConfirmRelease(false);
                              }}
                              className="pixel-btn bg-[#d9534f] text-[#fffef5] px-2 min-h-[28px] text-[11px] font-bold cursor-pointer"
                            >
                              ¿Liberar?
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmRelease(false)}
                              className="pixel-btn bg-[#e6d5b1] text-[#2b1b10] px-2 min-h-[28px] text-[11px] font-bold cursor-pointer"
                            >
                              No
                            </button>
                          </>
                        ) : (
                          <button
                            type="button"
                            data-testid="pet-release-btn"
                            onClick={() => setConfirmRelease(true)}
                            className="pixel-btn bg-[#ebd8b0] text-[#752626] px-2 min-h-[28px] text-[11px] font-bold cursor-pointer"
                          >
                            Liberar
                          </button>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Alforjas Grid if this pet has bag slots */}
                  {activePet.bagSlots.length > 0 && (
                    <div className="flex flex-col gap-1.5">
                      <div className="text-[10px] font-bold uppercase text-[#6b492e] leading-none">
                        Alforjas ({activePet.bagSlots.length} espacios) · doble clic transfiere
                      </div>
                      <div
                        className={`grid ${bagColsClass} gap-1 w-fit inv-slot-grid-align bg-[#dec89c] p-1.5 border-2 border-[#754f30]`}
                      >
                        {activePet.bagSlots.map((slot, i) => renderSlot(slot, 'pet', i))}
                      </div>

                      <div className="flex items-stretch gap-1.5">
                        <div className="flex-1 min-w-0 bg-[#fbf3df] border-2 border-[#754f30] px-2 py-1 min-h-[38px] flex items-center justify-between gap-1.5">
                          {selectedDef && selectedSlotRef ? (
                            <>
                              <div className="min-w-0 flex-1 text-[10px] font-bold text-[#2b1b10] leading-tight truncate">
                                {selectedDef.name}
                                {selectedSlot && selectedSlot.count > 1 ? ` x${selectedSlot.count}` : ''}
                              </div>
                              <div className="flex items-center gap-1 shrink-0">
                                <button
                                  type="button"
                                  data-testid="pet-quickmove-btn"
                                  onClick={() => {
                                    onQuickMoveBagSlot(activePet.id, selectedSlotRef.area, selectedSlotRef.index);
                                    setSelectedSlotRef(null);
                                  }}
                                  className="pixel-btn bg-[#4d9641] text-[#fffef5] px-2 min-h-[26px] text-[10px] font-bold cursor-pointer"
                                >
                                  {selectedSlotRef.area === 'pet' ? 'Tomar' : 'Guardar'}
                                </button>
                                <button
                                  type="button"
                                  data-testid="pet-drop-btn"
                                  onClick={() => {
                                    onDropBagSlot(activePet.id, selectedSlotRef.area, selectedSlotRef.index);
                                    setSelectedSlotRef(null);
                                  }}
                                  className="pixel-btn bg-[#d9a14a] text-[#24160c] px-1.5 min-h-[26px] text-[10px] font-bold cursor-pointer"
                                >
                                  Soltar
                                </button>
                              </div>
                            </>
                          ) : (
                            <div className="text-[10px] font-semibold text-[#5c3e26] leading-tight">
                              Arrastra o toca dos casillas para mover objetos con sus alforjas.
                            </div>
                          )}
                        </div>
                        <button
                          ref={trashRef}
                          type="button"
                          data-testid="pet-trash"
                          aria-label="Basurero"
                          onClick={() => {
                            if (!selectedSlotRef) return;
                            onTrashBagSlot(activePet.id, selectedSlotRef.area, selectedSlotRef.index);
                            setSelectedSlotRef(null);
                          }}
                          className={`w-10 min-h-[38px] shrink-0 border-2 flex items-center justify-center cursor-pointer ${
                            dragState?.overTrash
                              ? 'bg-[#e86b6b] border-[#5e1414]'
                              : selectedSlotRef
                                ? 'bg-[#f5d5d5] border-[#a33b3b]'
                                : 'bg-[#e6d5b1] border-[#754f30]'
                          }`}
                        >
                          <TrashIcon className="w-5 h-5 pointer-events-none" />
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                {/* Right Column: Carry Inventory (for pack pets) OR Pet details/favorite foods */}
                {activePet.bagSlots.length > 0 ? (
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
                ) : (
                  <div className="flex flex-col gap-2 min-h-0 overflow-y-auto pr-0.5">
                    <div className="bg-[#fbf3df] border-2 border-[#754f30] p-2.5 flex flex-col gap-1.5">
                      <div className="text-[11px] font-bold uppercase text-[#6b492e]">
                        Detalles del Compañero
                      </div>
                      <div className="grid grid-cols-2 gap-1.5 text-xs">
                        <div className="bg-[#dec89c]/60 px-2 py-1 border border-[#8a6740]">
                          <div className="text-[10px] font-bold text-[#6b492e]">Ataque</div>
                          <div className="font-bold">
                            {spec.attackDamage > 0 ? `${spec.attackDamage} daño` : 'Pacífico'}
                          </div>
                        </div>
                        <div className="bg-[#dec89c]/60 px-2 py-1 border border-[#8a6740]">
                          <div className="text-[10px] font-bold text-[#6b492e]">Zona</div>
                          <div className="font-bold">
                            {activePet.zone === 'mine' ? 'En la Mina' : 'Superficie'}
                          </div>
                        </div>
                      </div>
                      <div className="text-[11px] font-bold text-[#6b492e] pt-1">
                        Comidas favoritas
                      </div>
                      <div className="flex items-center flex-wrap gap-1.5">
                        {spec.tameFoods.map((fid) => (
                          <div
                            key={fid}
                            className="flex items-center gap-1 bg-[#e6d5b1] border border-[#754f30] px-1.5 py-0.5 text-[10px] font-bold"
                          >
                            <ItemIcon id={fid} className="w-4 h-4" />
                            <span>{ITEM_DEFINITIONS[fid].shortName}</span>
                          </div>
                        ))}
                      </div>
                      <p className="text-[11px] text-[#5c3e26] leading-snug pt-1">
                        {activePet.role === 'combat'
                          ? 'Ataca monstruos cercanos automáticamente. Si queda aturdida, se recupera sola o al curarla.'
                          : 'Emite luz cálida en la noche y minas mientras te acompaña.'}
                      </p>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>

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
