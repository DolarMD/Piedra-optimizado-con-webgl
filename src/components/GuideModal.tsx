import { useMemo, useRef, useState } from 'react';
import {
  getGuideLoreQuotes,
  lookupItemUsesAndRecipes,
  MAX_WORLD_PETRIFIED_NPCS,
} from '../game/guideAndTether';
import { ITEM_DEFINITIONS, countItemInInventory } from '../game/items';
import type { InventorySlot, ItemId, NpcRole } from '../game/types';
import { ItemIcon } from './PixelIcons';

interface GuideModalProps {
  npc: { id: number; name: string; role: NpcRole };
  hotbar: Array<InventorySlot | null>;
  backpack: Array<InventorySlot | null>;
  wheelbarrowSlots: Array<InventorySlot | null> | null;
  discoveredItems: ItemId[];
  firstBossDefeated?: boolean;
  onClose: () => void;
}

const DEFAULT_SAMPLE_ITEMS: ItemId[] = ['stone', 'wood', 'fiber', 'iron_ore', 'rope'];

export function GuideModal({
  npc,
  hotbar,
  backpack,
  wheelbarrowSlots,
  discoveredItems,
  firstBossDefeated = false,
  onClose,
}: GuideModalProps) {
  const wbSlots = useMemo(() => wheelbarrowSlots ?? [], [wheelbarrowSlots]);

  const carriedItems = useMemo(() => {
    const seen = new Set<ItemId>();
    const list: Array<{ itemId: ItemId; count: number }> = [];
    const addSlots = (slots: Array<InventorySlot | null>) => {
      for (const s of slots) {
        if (!s || seen.has(s.itemId)) continue;
        seen.add(s.itemId);
        list.push({
          itemId: s.itemId,
          count: countItemInInventory(hotbar, backpack, s.itemId, wbSlots),
        });
      }
    };
    addSlots(hotbar);
    addSlots(backpack);
    addSlots(wbSlots);
    return list;
  }, [hotbar, backpack, wbSlots]);

  const [selectedItemId, setSelectedItemId] = useState<ItemId | null>(() => {
    const nonRopeCarry = carriedItems.find((c) => c.itemId !== 'rope');
    return nonRopeCarry?.itemId ?? carriedItems[0]?.itemId ?? 'stone';
  });
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  const lookup = useMemo(
    () => (selectedItemId ? lookupItemUsesAndRecipes(selectedItemId) : null),
    [selectedItemId],
  );

  const stripItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (searchOpen && q) {
      return (Object.keys(ITEM_DEFINITIONS) as ItemId[])
        .filter((id) => ITEM_DEFINITIONS[id].name.toLowerCase().includes(q))
        .slice(0, 24);
    }

    const seen = new Set<ItemId>();
    const combined: ItemId[] = [];
    for (const c of carriedItems) {
      if (!seen.has(c.itemId)) {
        seen.add(c.itemId);
        combined.push(c.itemId);
      }
    }
    if (combined.length < 6) {
      for (const id of DEFAULT_SAMPLE_ITEMS) {
        if (!seen.has(id)) {
          seen.add(id);
          combined.push(id);
        }
      }
      for (const id of discoveredItems) {
        if (!seen.has(id)) {
          seen.add(id);
          combined.push(id);
        }
        if (combined.length >= 16) break;
      }
    }
    return combined;
  }, [carriedItems, discoveredItems, searchOpen, searchQuery]);

  const handleToggleSearch = () => {
    setSearchOpen((prev) => {
      const next = !prev;
      if (!next) {
        setSearchQuery('');
      } else {
        setTimeout(() => searchInputRef.current?.focus(), 0);
      }
      return next;
    });
  };

  const handleSlotClick = () => {
    if (selectedItemId) {
      setSelectedItemId(null);
    } else {
      setSearchOpen(true);
      setTimeout(() => searchInputRef.current?.focus(), 0);
    }
  };

  return (
    <div
      className="absolute inset-0 z-30 flex items-center justify-center bg-[#18110b]/45 p-2.5 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={`Hablando con ${npc.name}`}
      data-testid="guide-modal"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="pixel-panel w-full max-w-[344px] sm:max-w-[396px] max-h-[min(82%,420px)] flex flex-col p-2.5 text-[#2b1b10] overflow-hidden">
        {/* COMPACT HEADER */}
        <div className="flex items-center justify-between gap-2 pb-1 border-b-2 border-[#754f30] shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-7 h-7 shrink-0 bg-[#4e7d4f] border-2 border-[#2b1b10] flex items-center justify-center text-[#fff4c4] font-bold text-xs shadow-[inset_0_2px_0_#76b377]">
              G
            </div>
            <div className="min-w-0 flex items-baseline gap-1.5 flex-wrap">
              <h2 className="text-sm sm:text-base font-bold leading-none truncate">
                {npc.name}
              </h2>
              <span className="text-[11px] font-bold text-[#4e7d4f] whitespace-nowrap shrink-0 tabular-nums">
                El Guía · 1/{MAX_WORLD_PETRIFIED_NPCS}
              </span>
            </div>
          </div>

          <button
            type="button"
            data-testid="btn-close-guide"
            onClick={onClose}
            className="pixel-btn bg-[#d98c3f] text-[#24160c] min-h-[36px] sm:min-h-[38px] px-3 py-1 text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer"
          >
            Cerrar
          </button>
        </div>

        {firstBossDefeated && (
          <div
            data-testid="guide-boss-lore"
            className="mt-1 px-2 py-1 bg-[#f5e7c4] border border-[#b58e4c] text-[10px] leading-snug text-[#452b15] shrink-0"
          >
            “{getGuideLoreQuotes(npc.name, 1, true)[4]}”
          </div>
        )}

        {/* TERRARIA-STYLE ITEM SLOT + SUMMARY + SEARCH TOGGLE */}
        <div className="pt-1.5 pb-1 border-b border-[#c9ae81] shrink-0">
          <div className="flex items-center gap-2">
            <button
              type="button"
              data-testid="guide-slot"
              onClick={handleSlotClick}
              title={selectedItemId ? 'Quitar objeto de la casilla' : 'Buscar objeto para consultar'}
              aria-label={selectedItemId ? 'Quitar objeto de la casilla' : 'Buscar objeto para consultar'}
              className={`w-11 h-11 shrink-0 border-2 flex items-center justify-center cursor-pointer transition-transform active:scale-95 ${
                selectedItemId
                  ? 'bg-[#ffe899] border-[#2b1b10] shadow-[inset_0_2px_0_rgba(255,255,255,0.5)]'
                  : 'bg-[#e6d1a3] border-dashed border-[#754f30]'
              }`}
            >
              {selectedItemId ? (
                <ItemIcon id={selectedItemId} className="w-8 h-8" />
              ) : (
                <span className="text-[10px] font-bold text-[#754f30] leading-none">+</span>
              )}
            </button>

            <div className="min-w-0 flex-1">
              {lookup ? (
                <>
                  <h3
                    className="text-sm font-bold leading-tight truncate"
                    data-testid="guide-item-title"
                  >
                    {lookup.name}
                  </h3>
                  <p className="text-[11px] text-[#5c3c22] leading-snug line-clamp-2 mt-0.5">
                    {lookup.summary}
                  </p>
                  <p className="text-[10px] font-bold text-[#6e4c2e] truncate mt-0.5">
                    {lookup.usageTags.slice(0, 2).join(' · ')}
                  </p>
                </>
              ) : (
                <>
                  <h3
                    className="text-sm font-bold leading-tight text-[#5c3c22]"
                    data-testid="guide-item-title"
                  >
                    Casilla de consulta
                  </h3>
                  <p className="text-[11px] text-[#6e4f34] leading-snug mt-0.5">
                    Toca un objeto de tu barra o búscalo con la lupa.
                  </p>
                </>
              )}
            </div>

            <button
              type="button"
              data-testid="btn-guide-search-toggle"
              onClick={handleToggleSearch}
              aria-label={searchOpen ? 'Ocultar buscador' : 'Buscar otro objeto'}
              aria-expanded={searchOpen}
              title={searchOpen ? 'Ocultar buscador' : 'Buscar otro objeto'}
              className={`min-w-[40px] min-h-[40px] shrink-0 border-2 flex items-center justify-center cursor-pointer transition-colors ${
                searchOpen
                  ? 'bg-[#ffe899] border-[#2b1b10] text-[#2b1b10]'
                  : 'bg-[#efe0bf] border-[#754f30] text-[#5c3c22] hover:bg-[#fbf3df]'
              }`}
            >
              <svg viewBox="0 0 20 20" className="w-4 h-4" fill="none" aria-hidden="true">
                <circle cx="8.5" cy="8.5" r="5" stroke="currentColor" strokeWidth="2.2" />
                <path d="M12.5 12.5L16.5 16.5" stroke="currentColor" strokeWidth="2.4" strokeLinecap="square" />
              </svg>
            </button>
          </div>

          {searchOpen && (
            <div className="mt-1.5 flex items-center gap-1">
              <input
                ref={searchInputRef}
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar objeto (ej. Piedra, Madera)..."
                aria-label="Buscar objeto para consultar al Guía"
                data-testid="guide-search-input"
                className="w-full px-2 py-1 text-xs bg-[#fffaf0] border-2 border-[#754f30] text-[#2b1b10] placeholder:text-[#967758] focus:outline-none focus:border-[#2b1b10]"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Limpiar búsqueda"
                  className="min-w-[32px] min-h-[30px] border-2 border-[#754f30] bg-[#efe0bf] text-xs font-bold text-[#2b1b10] cursor-pointer shrink-0"
                >
                  ×
                </button>
              )}
            </div>
          )}
        </div>

        {/* MINI HORIZONTAL INVENTORY STRIP */}
        <div className="py-1 border-b border-[#c9ae81] shrink-0">
          {stripItems.length === 0 ? (
            <p className="text-[11px] text-[#6e4f34] py-1">
              Sin objetos con ese nombre.
            </p>
          ) : (
            <div
              className="flex items-center gap-1.5 overflow-x-auto pb-0.5"
              data-testid="guide-inventory-strip"
            >
              {stripItems.map((itemId) => {
                const def = ITEM_DEFINITIONS[itemId];
                const owned = countItemInInventory(hotbar, backpack, itemId, wbSlots);
                const active = selectedItemId === itemId;
                return (
                  <button
                    key={itemId}
                    type="button"
                    data-testid={`guide-pick-${itemId}`}
                    title={def.name}
                    aria-label={def.name}
                    onClick={() => setSelectedItemId(itemId)}
                    className={`relative w-10 h-10 shrink-0 flex items-center justify-center border-2 cursor-pointer transition-transform active:scale-95 ${
                      active
                        ? 'bg-[#ffe899] border-[#2b1b10] ring-1 ring-[#fffef5]'
                        : 'bg-[#fbf3df] border-[#754f30] hover:bg-[#fff6dc]'
                    }`}
                  >
                    <ItemIcon id={itemId} className="w-6 h-6" />
                    {owned > 0 && (
                      <span className="absolute bottom-0 right-0.5 text-[9px] font-bold leading-none bg-[#2b1b10] text-[#fff6d6] px-0.5 tabular-nums">
                        {owned}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* SCROLLABLE RECIPE & USE RESULTS */}
        <div className="flex-1 min-h-0 overflow-y-auto pt-1 pr-0.5 space-y-1.5">
          {!lookup ? (
            <p className="text-xs text-[#6e4f34] bg-[#efe0bf]/60 border border-[#c9ae81] p-2">
              Selecciona un objeto de tu inventario arriba para ver todas sus recetas y usos.
            </p>
          ) : (
            <>
              {(lookup.smeltsInto.length > 0 || lookup.campfireCookOutput) && (
                <div className="space-y-1">
                  <div className="text-[11px] font-bold text-[#5c3c22]">
                    Transformación directa
                  </div>
                  {lookup.smeltsInto.map((s) => (
                    <div
                      key={s.outputId}
                      className="flex items-center justify-between gap-2 bg-[#efe0bf] border border-[#9a724a] px-2 py-1 text-xs"
                    >
                      <div className="flex items-center gap-1.5 min-w-0">
                        <ItemIcon id={lookup.itemId} className="w-4 h-4 shrink-0" />
                        <span className="font-bold tabular-nums">x{s.inputCount}</span>
                        <span>→</span>
                        <ItemIcon id={s.outputId} className="w-4 h-4 shrink-0" />
                        <span className="font-bold truncate">
                          {ITEM_DEFINITIONS[s.outputId].name} x{s.outputCount}
                        </span>
                      </div>
                      <span className="text-[10px] font-bold text-[#6b492e] whitespace-nowrap shrink-0 tabular-nums">
                        Horno · {s.durationSeconds}s
                      </span>
                    </div>
                  ))}
                  {lookup.campfireCookOutput && (
                    <div className="flex items-center justify-between gap-2 bg-[#efe0bf] border border-[#9a724a] px-2 py-1 text-xs">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <ItemIcon id={lookup.itemId} className="w-4 h-4 shrink-0" />
                        <span>→</span>
                        <ItemIcon id={lookup.campfireCookOutput} className="w-4 h-4 shrink-0" />
                        <span className="font-bold truncate">
                          {ITEM_DEFINITIONS[lookup.campfireCookOutput].name}
                        </span>
                      </div>
                      <span className="text-[10px] font-bold text-[#8c3d18] whitespace-nowrap shrink-0">
                        Fogata
                      </span>
                    </div>
                  )}
                </div>
              )}

              <div className="space-y-1">
                <div className="text-[11px] font-bold text-[#5c3c22] tabular-nums">
                  Se usa en {lookup.usedInRecipes.length}{' '}
                  {lookup.usedInRecipes.length === 1 ? 'receta' : 'recetas'}
                </div>

                {lookup.usedInRecipes.length === 0 ? (
                  <p className="text-xs text-[#6e4f34] bg-[#efe0bf]/60 border border-[#c9ae81] p-2">
                    No se usa como ingrediente en recetas de fabricación directa.
                  </p>
                ) : (
                  <div className="space-y-1" data-testid="guide-recipes-list">
                    {lookup.usedInRecipes.map((rec) => {
                      const outDef = ITEM_DEFINITIONS[rec.outputId];
                      return (
                        <div
                          key={rec.id}
                          className="bg-[#efe0bf] border border-[#9a724a] px-2 py-1.5"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-1.5 min-w-0">
                              <ItemIcon id={rec.outputId} className="w-4 h-4 shrink-0" />
                              <span className="text-xs font-bold truncate">
                                {outDef.name}
                                {rec.outputCount > 1 ? ` x${rec.outputCount}` : ''}
                              </span>
                            </div>
                            <span className="text-[10px] font-bold text-[#6b492e] whitespace-nowrap shrink-0">
                              {rec.stationLabel}
                              {rec.requiresWater ? ' + Agua' : ''}
                            </span>
                          </div>
                          <div className="flex flex-wrap gap-x-2.5 gap-y-0.5 pl-5 mt-0.5">
                            {rec.ingredients.map((ing) => {
                              const owned = countItemInInventory(
                                hotbar,
                                backpack,
                                ing.itemId,
                                wbSlots,
                              );
                              const hasEnough = owned >= ing.count;
                              return (
                                <span
                                  key={ing.itemId}
                                  className={`inline-flex items-center gap-1 text-[10px] ${
                                    hasEnough
                                      ? 'text-[#21471b] font-bold'
                                      : 'text-[#6b492e]'
                                  }`}
                                >
                                  <ItemIcon id={ing.itemId} className="w-3 h-3 shrink-0" />
                                  <span>{ITEM_DEFINITIONS[ing.itemId].shortName}</span>
                                  <span className="tabular-nums">
                                    {owned}/{ing.count}
                                    {hasEnough ? ' ✓' : ''}
                                  </span>
                                </span>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {lookup.craftedByRecipes.length > 0 && (
                <div className="space-y-1 pt-1.5 border-t border-[#c9ae81]">
                  <div className="text-[11px] font-bold text-[#5c3c22]">
                    Cómo fabricar {lookup.name}
                  </div>
                  {lookup.craftedByRecipes.map((rec) => (
                    <div
                      key={`crafted-${rec.id}`}
                      className="bg-[#f5e9cb] border border-[#a88a5e] px-2 py-1 flex flex-wrap items-center justify-between gap-1 text-[11px]"
                    >
                      <div className="flex flex-wrap items-center gap-2">
                        {rec.ingredients.map((ing) => (
                          <span
                            key={ing.itemId}
                            className="inline-flex items-center gap-0.5 font-bold"
                          >
                            <ItemIcon id={ing.itemId} className="w-3.5 h-3.5 shrink-0" />
                            <span>{ITEM_DEFINITIONS[ing.itemId].shortName}</span>
                            <span className="tabular-nums">x{ing.count}</span>
                          </span>
                        ))}
                      </div>
                      <span className="text-[10px] font-bold text-[#614229] whitespace-nowrap tabular-nums">
                        → x{rec.outputCount} · {rec.stationLabel}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
