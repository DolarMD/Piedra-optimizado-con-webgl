import React from 'react';
import { ITEM_DEFINITIONS } from '../../game/items';
import type { GameSettings } from '../../game/profiles';
import type { HudSnapshot, ItemId } from '../../game/types';
import {
  BackpackIcon,
  BuildModeIcon,
  ClearGuideIcon,
  DashIcon,
  HandFistIcon,
  HeartIcon,
  HungerIcon,
  InteractIcon,
  ItemIcon,
  PauseGlyph,
  PetPawIcon,
  RotatePieceIcon,
  SmartCursorIcon,
  SoundIcon,
  WeatherHudIcon,
} from '../PixelIcons';

interface HudVitalsClusterProps {
  hp: number;
  maxHp: number;
  hunger: number;
  maxHunger: number;
  mana: number;
  maxMana: number;
  activeZone: HudSnapshot['activeZone'];
  mineFloor: number;
  dayNumber: number;
  weather: HudSnapshot['weather'];
  activeBuffs: HudSnapshot['activeBuffs'];
}

function buffsEqual(a: HudSnapshot['activeBuffs'], b: HudSnapshot['activeBuffs']): boolean {
  if (a === b) return true;
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) {
    if (
      a[i].kind !== b[i].kind ||
      a[i].label !== b[i].label ||
      Math.max(1, Math.ceil(a[i].remaining)) !== Math.max(1, Math.ceil(b[i].remaining))
    ) {
      return false;
    }
  }
  return true;
}

export const HudVitalsCluster = React.memo(
  function HudVitalsCluster({
    hp,
    maxHp,
    hunger,
    maxHunger,
    mana,
    maxMana,
    activeZone,
    mineFloor,
    dayNumber,
    weather,
    activeBuffs,
  }: HudVitalsClusterProps) {
    const hpPct = Math.max(0, Math.min(100, Math.round((hp / maxHp) * 100)));
    const hungerPct = Math.max(0, Math.min(100, Math.round((hunger / maxHunger) * 100)));
    const manaPct = Math.max(0, Math.min(100, Math.round((mana / Math.max(1, maxMana)) * 100)));

    return (
      <div className="flex flex-col items-start gap-1 pointer-events-auto shrink-0">
        <div
          className={`bg-[#1c110a]/72 border-2 rounded-sm px-2 py-1.5 shadow-[0_2px_0_rgba(16,9,5,0.6)] flex flex-col gap-1 transition-colors ${
            hunger <= 0
              ? 'border-[#d63e32] ring-1 ring-[#ff5a47]/65'
              : 'border-[#2b1b10]/90'
          }`}
        >
          <div className="flex items-center gap-1.5">
            <HeartIcon
              className={`w-3.5 h-3.5 shrink-0 ${hunger <= 0 ? 'animate-pulse' : ''}`}
            />
            <div className="w-20 sm:w-24 h-2 bg-[#1e120a] border border-[#4a311e] overflow-hidden">
              <div
                className={`h-full transition-all duration-100 ${
                  hunger <= 0 || hpPct <= 25 ? 'bg-[#ff4757]' : 'bg-[#e84a5f]'
                }`}
                style={{ width: `${hpPct}%` }}
              />
            </div>
            <span
              data-testid="hud-hp"
              className="w-6 text-right text-[10px] font-bold text-[#ffd6dc] tabular-nums leading-none"
            >
              {hp}
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <HungerIcon
              className={`w-3.5 h-3.5 shrink-0 ${hunger <= 15 ? 'animate-pulse' : ''}`}
            />
            <div className="w-20 sm:w-24 h-1.5 bg-[#1e120a] border border-[#4a311e] overflow-hidden">
              <div
                className={`h-full transition-all duration-100 ${
                  hunger <= 0
                    ? 'bg-[#ff473d] animate-pulse'
                    : hunger <= 20
                      ? 'bg-[#f06529]'
                      : 'bg-[#e08b3b]'
                }`}
                style={{ width: `${hungerPct}%` }}
              />
            </div>
            <span
              data-testid="hud-hunger"
              className={`w-6 text-right text-[10px] font-bold tabular-nums leading-none ${
                hunger <= 0
                  ? 'text-[#ff8577]'
                  : hunger <= 20
                    ? 'text-[#ffbe78]'
                    : 'text-[#ffe2bd]'
              }`}
            >
              {hunger}
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <svg viewBox="0 0 16 16" className="w-3.5 h-3.5 shrink-0" aria-hidden="true">
              <polygon points="8,1 14,8 8,15 2,8" fill="#182a42" />
              <polygon points="8,2.5 12.5,8 8,13.5 3.5,8" fill="#4cb5ff" />
              <polygon points="8,4 10,8 8,9 6,7" fill="#d4f4ff" />
            </svg>
            <div className="w-20 sm:w-24 h-1.5 bg-[#151e2b] border border-[#354c6b] overflow-hidden">
              <div
                className="h-full bg-[#4cb5ff] transition-all duration-100"
                style={{ width: `${manaPct}%` }}
              />
            </div>
            <span
              data-testid="hud-mana"
              className="w-6 text-right text-[10px] font-bold text-[#bde8ff] tabular-nums leading-none"
            >
              {mana}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 px-0.5 text-[10px] sm:text-[11px] font-bold text-[#f4e6c3]/95 leading-none drop-shadow-[1px_1px_0_#120b06]">
          <span data-testid="hud-day">
            {activeZone === 'mine' ? `Mina -${mineFloor}` : `Día ${dayNumber}`}
          </span>
          {activeZone !== 'mine' && (
            <span data-testid="hud-weather" className="inline-flex items-center">
              <WeatherHudIcon weather={weather} className="w-3.5 h-3.5 shrink-0" />
            </span>
          )}
          {activeBuffs.map((buff) => (
            <span
              key={buff.kind}
              data-testid={`hud-buff-${buff.kind}`}
              className={`bg-[#1c110a]/65 border border-[#3c281a]/70 rounded-sm px-1 py-0.5 text-[10px] font-bold leading-none tabular-nums ${
                buff.kind === 'might' || buff.kind === 'fury'
                  ? 'text-[#ffbe85]'
                  : buff.kind === 'speed'
                    ? 'text-[#9ceeff]'
                    : buff.kind === 'defense'
                      ? 'text-[#b8d8ff]'
                      : buff.kind === 'light'
                        ? 'text-[#fff19c]'
                        : buff.kind === 'mining'
                          ? 'text-[#ffd873]'
                          : buff.kind === 'magnet'
                            ? 'text-[#d8b8ff]'
                            : buff.kind === 'venom'
                              ? 'text-[#9eff7a]'
                              : 'text-[#a3f7a8]'
              }`}
            >
              {buff.label} {Math.max(1, Math.ceil(buff.remaining))}s
            </span>
          ))}
        </div>
      </div>
    );
  },
  (prev, next) =>
    prev.hp === next.hp &&
    prev.maxHp === next.maxHp &&
    prev.hunger === next.hunger &&
    prev.maxHunger === next.maxHunger &&
    prev.mana === next.mana &&
    prev.maxMana === next.maxMana &&
    prev.activeZone === next.activeZone &&
    prev.mineFloor === next.mineFloor &&
    prev.dayNumber === next.dayNumber &&
    prev.weather === next.weather &&
    buffsEqual(prev.activeBuffs, next.activeBuffs),
);

interface HudTopUtilityBarProps {
  buildGuideCount: number;
  buildMode: boolean;
  smartCursor: boolean;
  petMenuOpen: boolean;
  openPetId: string | null;
  petCount: number;
  activePetCount: number;
  maxActivePets: number;
  techBookOpen: boolean;
  soundEnabled: boolean;
  onClearGuide: () => void;
  onToggleBuildMode: () => void;
  onToggleSmartCursor: () => void;
  onTogglePets: () => void;
  onToggleTechBook: () => void;
  onToggleMute: () => void;
  onPause: () => void;
}

export const HudTopUtilityBar = React.memo(function HudTopUtilityBar({
  buildGuideCount,
  buildMode,
  smartCursor,
  petMenuOpen,
  openPetId,
  petCount,
  activePetCount,
  maxActivePets,
  techBookOpen,
  soundEnabled,
  onClearGuide,
  onToggleBuildMode,
  onToggleSmartCursor,
  onTogglePets,
  onToggleTechBook,
  onToggleMute,
  onPause,
}: HudTopUtilityBarProps) {
  const petsExpanded = petMenuOpen || openPetId !== null;
  return (
    <div className="flex flex-wrap items-center justify-end gap-1 sm:gap-1.5 pointer-events-auto flex-1 min-w-0">
      {buildGuideCount > 0 && (
        <button
          type="button"
          tabIndex={-1}
          data-testid="btn-clear-guide"
          aria-label={`Limpiar línea de guía (${buildGuideCount})`}
          title="Limpiar guía de construcción (C)"
          onClick={(e) => {
            e.currentTarget.blur();
            onClearGuide();
          }}
          className="pixel-btn px-1.5 h-8 bg-[#b8443d] text-[#fff6e6] text-[10px] font-bold flex items-center gap-1 shrink-0 cursor-pointer tabular-nums"
        >
          <ClearGuideIcon className="w-3.5 h-3.5" />
          <span>{buildGuideCount}</span>
        </button>
      )}

      <button
        type="button"
        tabIndex={-1}
        data-testid="btn-build-mode"
        aria-pressed={buildMode}
        aria-label={
          buildMode
            ? 'Modo Construcción activado (B)'
            : 'Modo Construcción desactivado (B)'
        }
        title={
          buildMode
            ? 'Modo Construcción: Líneas de guía activas (B)'
            : 'Modo Construcción: Dibujar guías (B)'
        }
        onClick={(e) => {
          e.currentTarget.blur();
          onToggleBuildMode();
        }}
        className={`pixel-btn w-8 h-8 flex items-center justify-center shrink-0 cursor-pointer ${
          buildMode
            ? 'bg-[#75d9e8] text-[#142229]'
            : 'bg-[#3d281b]/90 text-[#f5e7c4]'
        }`}
      >
        <BuildModeIcon active={buildMode} className="w-4 h-4" />
      </button>

      <button
        type="button"
        tabIndex={-1}
        data-testid="btn-smart-cursor"
        aria-pressed={smartCursor}
        aria-label={
          smartCursor
            ? 'Auto-apuntado inteligente activado (Q)'
            : 'Auto-apuntado inteligente desactivado (Q)'
        }
        title={
          smartCursor
            ? 'Auto-apuntado inteligente: Activo (Q)'
            : 'Auto-apuntado inteligente: Manual (Q)'
        }
        onClick={(e) => {
          e.currentTarget.blur();
          onToggleSmartCursor();
        }}
        className={`pixel-btn w-8 h-8 flex items-center justify-center shrink-0 cursor-pointer ${
          smartCursor
            ? 'bg-[#e3a83b] text-[#24160c]'
            : 'bg-[#3d281b]/90 text-[#f5e7c4]'
        }`}
      >
        <SmartCursorIcon active={smartCursor} className="w-4 h-4" />
      </button>

      <button
        type="button"
        tabIndex={-1}
        data-testid="btn-pets"
        aria-expanded={petsExpanded}
        aria-label="Abrir mascotas y compañeros (K)"
        title="Mascotas (K)"
        onClick={(e) => {
          e.currentTarget.blur();
          onTogglePets();
        }}
        className={`pixel-btn px-1.5 sm:px-2 h-8 text-[11px] font-bold flex items-center gap-1 shrink-0 cursor-pointer ${
          petsExpanded
            ? 'bg-[#e3a83b] text-[#24160c]'
            : 'bg-[#3d281b]/90 text-[#f5e7c4]'
        }`}
      >
        <PetPawIcon className="w-4 h-4 shrink-0" />
        <span className="hidden sm:inline">Mascotas</span>
        {petCount > 0 && (
          <span
            data-testid="btn-pets-badge"
            className="tabular-nums text-[9px] px-1 py-0.2 bg-[#1c110a]/80 text-[#ffe899] border border-[#8c643f]/70 leading-tight"
          >
            {activePetCount}/{maxActivePets}
          </span>
        )}
      </button>

      <button
        type="button"
        tabIndex={-1}
        data-testid="btn-journal-toggle"
        aria-expanded={techBookOpen}
        aria-label={techBookOpen ? 'Cerrar libro de tecnología' : 'Abrir libro de tecnología'}
        onClick={(e) => {
          e.currentTarget.blur();
          onToggleTechBook();
        }}
        className={`pixel-btn px-2 h-8 text-[11px] font-bold flex items-center justify-center shrink-0 cursor-pointer ${
          techBookOpen
            ? 'bg-[#e3a83b] text-[#24160c]'
            : 'bg-[#3d281b]/90 text-[#f5e7c4]'
        }`}
      >
        Diario
      </button>

      <button
        type="button"
        tabIndex={-1}
        aria-label={!soundEnabled ? 'Activar sonido' : 'Silenciar sonido'}
        onClick={(e) => {
          e.currentTarget.blur();
          onToggleMute();
        }}
        className="pixel-btn bg-[#3d281b]/90 text-[#f5e7c4] w-8 h-8 flex items-center justify-center shrink-0 cursor-pointer"
      >
        <SoundIcon muted={!soundEnabled} className="w-4 h-4" />
      </button>

      <button
        type="button"
        tabIndex={-1}
        aria-label="Pausar juego"
        onClick={(e) => {
          e.currentTarget.blur();
          onPause();
        }}
        className="pixel-btn bg-[#3d281b]/90 text-[#f5e7c4] w-8 h-8 flex items-center justify-center shrink-0 cursor-pointer"
      >
        <PauseGlyph className="w-4 h-4" />
      </button>
    </div>
  );
});

interface HudCampJournalProps {
  journalOpen: boolean;
  objectives: HudSnapshot['objectives'];
}

export const HudCampJournal = React.memo(
  function HudCampJournal({ journalOpen, objectives }: HudCampJournalProps) {
    if (!journalOpen || objectives.length === 0) return null;
    return (
      <aside
        data-testid="camp-journal"
        aria-label="Diario de campamento"
        className="pointer-events-auto flex flex-col gap-1.5 pixel-panel-dark px-2.5 py-2 w-[min(248px,calc(100vw-28px))] sm:w-[276px] text-[#f4e6c3]"
      >
        <div className="text-[10px] font-bold uppercase tracking-wide text-[#ffd985] leading-none">
          Diario de campamento
        </div>
        {objectives.slice(0, 3).map((obj) => (
          <div
            key={obj.id}
            className="flex items-start justify-between gap-2 text-[11px] leading-snug"
          >
            <span>{obj.title}</span>
            <span className="tabular-nums font-bold text-[#ffe899] shrink-0">
              {obj.progress}/{obj.target}
            </span>
          </div>
        ))}
      </aside>
    );
  },
  (prev, next) => {
    if (!prev.journalOpen && !next.journalOpen) return true;
    if (prev.journalOpen !== next.journalOpen) return false;
    const pa = prev.objectives;
    const pb = next.objectives;
    if (pa === pb) return true;
    const lenA = Math.min(3, pa.length);
    const lenB = Math.min(3, pb.length);
    if (lenA !== lenB) return false;
    for (let i = 0; i < lenA; i++) {
      if (
        pa[i].id !== pb[i].id ||
        pa[i].title !== pb[i].title ||
        pa[i].progress !== pb[i].progress ||
        pa[i].target !== pb[i].target
      ) {
        return false;
      }
    }
    return true;
  },
);

interface HudStatusBannersProps {
  bossSummonActive: boolean;
  hasActiveBoss: boolean;
  recentRecipeTitle: string | null;
  tetherActive: boolean;
  tetherLabel: string | null;
}

export const HudStatusBanners = React.memo(function HudStatusBanners({
  bossSummonActive,
  hasActiveBoss,
  recentRecipeTitle,
  tetherActive,
  tetherLabel,
}: HudStatusBannersProps) {
  return (
    <>
      {bossSummonActive && !hasActiveBoss && (
        <div
          data-testid="boss-summon-banner"
          role="status"
          className="self-center pixel-panel-dark px-3.5 py-1.5 text-center border border-[#7af5ff]/60 shadow-md"
        >
          <div className="text-[11px] font-bold uppercase tracking-wider text-[#9ef7ff] leading-tight">
            Despertando al Centinela del Destello...
          </div>
        </div>
      )}

      {recentRecipeTitle && (
        <div
          data-testid="recipe-unlock-toast"
          role="status"
          className="self-center pixel-panel px-3 py-1.5 text-center text-[#2b1b10] shadow-md"
        >
          <div className="text-[10px] font-bold uppercase tracking-wide text-[#2d6923] leading-none">
            ¡Nueva receta desbloqueada!
          </div>
          <div className="text-xs sm:text-sm font-bold leading-tight mt-0.5">
            {recentRecipeTitle}
          </div>
        </div>
      )}

      {tetherActive && tetherLabel && (
        <div
          data-testid="tether-badge"
          className="self-center pixel-panel-dark px-2.5 py-1 text-[11px] font-bold text-[#ffe899]"
        >
          Cuerda atada: {tetherLabel} · [Click / F] Soltar
        </div>
      )}
    </>
  );
});

interface HudVirtualJoystickProps {
  showTouchControls: boolean;
  posX: number;
  posY: number;
  scale: number;
  opacity: number;
  joystickBaseRef: React.RefObject<HTMLDivElement | null>;
  joystickFloatRef: React.RefObject<HTMLDivElement | null>;
  joystickRingRef: React.RefObject<HTMLDivElement | null>;
  joystickKnobRef: React.RefObject<HTMLDivElement | null>;
  onPointerDown: (e: React.PointerEvent<HTMLDivElement>) => void;
  onPointerMove: (e: React.PointerEvent<HTMLDivElement>) => void;
  onPointerUp: (e: React.PointerEvent<HTMLDivElement>) => void;
  onPointerCancel: (e: React.PointerEvent<HTMLDivElement>) => void;
}

export const HudVirtualJoystick = React.memo(function HudVirtualJoystick({
  showTouchControls,
  posX,
  posY,
  scale,
  opacity,
  joystickBaseRef,
  joystickFloatRef,
  joystickRingRef,
  joystickKnobRef,
  onPointerDown,
  onPointerMove,
  onPointerUp,
  onPointerCancel,
}: HudVirtualJoystickProps) {
  if (!showTouchControls) {
    return <div className="w-1" />;
  }
  return (
    <div
      ref={joystickBaseRef}
      role="application"
      aria-label="Joystick de movimiento 360 grados"
      data-testid="virtual-joystick"
      style={{
        transform: `translate(${posX}px, ${posY}px) scale(${scale})`,
        opacity,
        transformOrigin: 'bottom left',
      }}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerCancel}
      className="relative w-14 h-14 sm:w-22 sm:h-22 shrink-0 touch-none select-none cursor-grab active:cursor-grabbing"
    >
      <div className="absolute -inset-5 sm:-inset-4 rounded-full" aria-hidden="true" />
      <div
        ref={joystickFloatRef}
        className="w-full h-full rounded-full border-3 border-[#2b1b10] bg-[#3d281b]/75 shadow-[0_3px_0_#1e120a] flex items-center justify-center pointer-events-none transition-transform duration-75"
      >
        <div
          ref={joystickRingRef}
          className="absolute inset-2 rounded-full border-2 border-dashed border-[#c7ab7c]/35 pointer-events-none"
        />
        <div
          ref={joystickKnobRef}
          className="w-5 h-5 sm:w-8 sm:h-8 rounded-full border-2 border-[#2b1b10] bg-[#e3c388] shadow-[inset_0_2px_0_#fff4cf,0_2px_0_#1e120a] pointer-events-none"
        />
      </div>
    </div>
  );
});

interface HudHotbarProps {
  hotbar: HudSnapshot['hotbar'];
  activeHotbarIndex: number;
  inventoryOpen: boolean;
  posX: number;
  posY: number;
  scale: number;
  opacity: number;
  onSelectHotbar: (index: number) => void;
  onToggleInventory: () => void;
}

function hotbarSlotsEqual(a: HudSnapshot['hotbar'], b: HudSnapshot['hotbar']): boolean {
  if (a === b) return true;
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) {
    const sa = a[i];
    const sb = b[i];
    if ((sa?.itemId ?? null) !== (sb?.itemId ?? null) || (sa?.count ?? 0) !== (sb?.count ?? 0)) {
      return false;
    }
  }
  return true;
}

export const HudHotbar = React.memo(
  function HudHotbar({
    hotbar,
    activeHotbarIndex,
    inventoryOpen,
    posX,
    posY,
    scale,
    opacity,
    onSelectHotbar,
    onToggleInventory,
  }: HudHotbarProps) {
    return (
      <div
        data-testid="hud-hotbar"
        style={{
          transform: `translate(${posX}px, ${posY}px) scale(${scale})`,
          opacity,
          transformOrigin: 'bottom center',
        }}
        className="pixel-panel-dark p-0.5 sm:p-1 flex items-center gap-0.5 sm:gap-1 shrink-0"
      >
        {hotbar.map((slot, i) => {
          const active = activeHotbarIndex === i;
          return (
            <button
              key={i}
              type="button"
              data-testid={`hotbar-slot-${i}`}
              aria-label={
                slot ? `${ITEM_DEFINITIONS[slot.itemId].name}` : `Casilla ${i + 1}`
              }
              onClick={() => onSelectHotbar(i)}
              className={`relative w-8 h-8 sm:w-11 sm:h-11 flex items-center justify-center border-2 transition-transform cursor-pointer ${
                active
                  ? 'bg-[#ffe899] border-[#fffef5] -translate-y-0.5'
                  : 'bg-[#543723]/90 border-[#2b1b10] hover:bg-[#69462d]'
              }`}
            >
              {slot && <ItemIcon id={slot.itemId} className="w-5 h-5 sm:w-7 sm:h-7" />}
              {slot && slot.count > 1 && (
                <span className="absolute bottom-0 right-0.5 text-[8px] sm:text-[10px] font-bold leading-none text-[#24160c] bg-[#f4e4bc]/95 px-0.5">
                  {slot.count}
                </span>
              )}
            </button>
          );
        })}

        <div className="w-px h-6 sm:h-7 bg-[#8c643f] mx-0.5" aria-hidden="true" />

        <button
          type="button"
          data-testid="btn-inventory"
          aria-label="Abrir mochila y crafteo"
          title="Mochila y Crafteo"
          onClick={onToggleInventory}
          className={`relative w-8 h-8 sm:w-11 sm:h-11 flex items-center justify-center border-2 cursor-pointer ${
            inventoryOpen
              ? 'bg-[#e3a83b] border-[#fffef5]'
              : 'bg-[#4d9641] border-[#2b1b10] hover:bg-[#5aad4d]'
          }`}
        >
          <BackpackIcon className="w-5 h-5 sm:w-6 sm:h-6" />
        </button>
      </div>
    );
  },
  (prev, next) =>
    prev.activeHotbarIndex === next.activeHotbarIndex &&
    prev.inventoryOpen === next.inventoryOpen &&
    prev.posX === next.posX &&
    prev.posY === next.posY &&
    prev.scale === next.scale &&
    prev.opacity === next.opacity &&
    prev.onSelectHotbar === next.onSelectHotbar &&
    prev.onToggleInventory === next.onToggleInventory &&
    hotbarSlotsEqual(prev.hotbar, next.hotbar),
);

interface HudRotateButtonProps {
  visible: boolean;
  posX: number;
  posY: number;
  scale: number;
  opacity: number;
  onRotate: () => void;
}

export const HudRotateButton = React.memo(function HudRotateButton({
  visible,
  posX,
  posY,
  scale,
  opacity,
  onRotate,
}: HudRotateButtonProps) {
  if (!visible) return null;
  return (
    <button
      type="button"
      tabIndex={-1}
      data-testid="btn-rotate-piece"
      aria-label="Girar pieza o mueble (R)"
      title="Girar (R)"
      style={{
        transform: `translate(${posX}px, ${posY}px) scale(${scale})`,
        opacity,
        transformOrigin: 'bottom right',
      }}
      onClick={(e) => {
        e.currentTarget.blur();
        onRotate();
      }}
      className="relative w-10 h-10 sm:w-12 sm:h-12 shrink-0 rounded-full border-3 border-[#2b1b10] bg-[#f4d47c] hover:bg-[#ffe191] shadow-[inset_0_2px_0_#fff9db,0_3px_0_#1e120a] active:translate-y-0.5 flex items-center justify-center touch-none cursor-pointer"
    >
      <RotatePieceIcon className="w-5 h-5 sm:w-6 sm:h-6" />
    </button>
  );
});

interface HudInteractButtonProps {
  nearInteractable: boolean;
  interactTargetLabel: string | null;
  posX: number;
  posY: number;
  scale: number;
  opacity: number;
  onInteract: () => void;
}

export const HudInteractButton = React.memo(function HudInteractButton({
  nearInteractable,
  interactTargetLabel,
  posX,
  posY,
  scale,
  opacity,
  onInteract,
}: HudInteractButtonProps) {
  return (
    <button
      type="button"
      data-testid="btn-interact"
      aria-label={interactTargetLabel ? `Interactuar: ${interactTargetLabel}` : 'Interactuar'}
      title={interactTargetLabel ? `${interactTargetLabel} (F)` : 'Interactuar (F)'}
      style={{
        transform: `translate(${posX}px, ${posY}px) scale(${scale})`,
        opacity,
        transformOrigin: 'bottom right',
      }}
      onClick={(e) => {
        e.currentTarget.blur();
        onInteract();
      }}
      className={`relative w-11 h-11 sm:w-12 sm:h-12 shrink-0 rounded-full border-3 border-[#2b1b10] shadow-[inset_0_2px_0_#fff4cf,0_3px_0_#1e120a] active:translate-y-0.5 flex items-center justify-center touch-none cursor-pointer ${
        nearInteractable
          ? 'bg-[#f5be4f] ring-2 ring-[#fff7c2]'
          : 'bg-[#d9be8c]/90'
      }`}
    >
      {interactTargetLabel && (
        <span
          data-testid="interact-target-label"
          className="pointer-events-none absolute -top-6 left-1/2 -translate-x-1/2 whitespace-nowrap max-w-[96px] truncate px-2 py-0.5 rounded bg-[#21150d]/95 border border-[#f5be4f]/80 text-[#fff4cf] text-[10px] font-bold leading-none shadow-sm"
        >
          {interactTargetLabel}
        </span>
      )}
      <InteractIcon className="w-5 h-5 sm:w-6 sm:h-6" />
    </button>
  );
});

interface HudDashButtonProps {
  dashActive: boolean;
  dashCooldownPct: number;
  posX: number;
  posY: number;
  scale: number;
  opacity: number;
  onDashPointerDown: (e: React.PointerEvent<HTMLButtonElement>) => void;
}

export const HudDashButton = React.memo(function HudDashButton({
  dashActive,
  dashCooldownPct,
  posX,
  posY,
  scale,
  opacity,
  onDashPointerDown,
}: HudDashButtonProps) {
  const cooling = dashCooldownPct > 0 && !dashActive;
  return (
    <button
      type="button"
      data-testid="btn-dash"
      aria-label="Esquivar (Shift)"
      title="Esquivar (Shift)"
      disabled={cooling}
      style={{
        transform: `translate(${posX}px, ${posY}px) scale(${scale})`,
        opacity,
        transformOrigin: 'bottom right',
      }}
      onPointerDown={onDashPointerDown}
      className={`relative w-10 h-10 sm:w-12 sm:h-12 shrink-0 rounded-full border-3 border-[#2b1b10] shadow-[inset_0_2px_0_#effaff,0_3px_0_#1e120a] active:translate-y-0.5 flex items-center justify-center touch-none overflow-hidden cursor-pointer ${
        dashActive
          ? 'bg-[#b3f0ff] ring-2 ring-[#ffffff]'
          : dashCooldownPct > 0
            ? 'bg-[#466170] opacity-75 cursor-not-allowed'
            : 'bg-[#7bc4e8] hover:bg-[#93d3f2]'
      }`}
    >
      {cooling && (
        <span
          aria-hidden="true"
          className="absolute inset-x-0 bottom-0 bg-[#1a2933]/65 pointer-events-none"
          style={{ height: `${dashCooldownPct}%` }}
        />
      )}
      <DashIcon className="relative z-10 w-5 h-5 sm:w-6 sm:h-6 pointer-events-none" />
    </button>
  );
});

interface HudActionButtonProps {
  activeItemId: ItemId | null;
  activeItemCount: number;
  totalArrows: number;
  touchPreviewActive: boolean;
  posX: number;
  posY: number;
  scale: number;
  opacity: number;
  actionAimPipRef: React.RefObject<HTMLDivElement | null>;
  onPointerDown: (e: React.PointerEvent<HTMLButtonElement>) => void;
  onPointerMove: (e: React.PointerEvent<HTMLButtonElement>) => void;
  onPointerUp: (e: React.PointerEvent<HTMLButtonElement>) => void;
  onPointerCancel: (e: React.PointerEvent<HTMLButtonElement>) => void;
}

export const HudActionButton = React.memo(function HudActionButton({
  activeItemId,
  activeItemCount,
  totalArrows,
  touchPreviewActive,
  posX,
  posY,
  scale,
  opacity,
  actionAimPipRef,
  onPointerDown,
  onPointerMove,
  onPointerUp,
  onPointerCancel,
}: HudActionButtonProps) {
  const activeDef = activeItemId ? ITEM_DEFINITIONS[activeItemId] : null;
  return (
    <button
      type="button"
      data-testid="btn-action"
      aria-label={activeDef ? `Usar ${activeDef.name}` : 'Usar mano'}
      style={{
        transform: `translate(${posX}px, ${posY}px) scale(${scale})`,
        opacity,
        transformOrigin: 'bottom right',
      }}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerCancel}
      className={`relative w-12 h-12 sm:w-16 sm:h-16 shrink-0 rounded-full border-3 border-[#2b1b10] shadow-[inset_0_3px_0_#fff4cf,0_4px_0_#1e120a] active:translate-y-0.5 flex items-center justify-center touch-none cursor-pointer ${
        touchPreviewActive
          ? 'bg-[#c5ea92] ring-2 ring-[#fff9cf]'
          : 'bg-[#e3c388]'
      }`}
    >
      {touchPreviewActive && (
        <span
          data-testid="touch-place-confirm-label"
          className="pointer-events-none absolute -top-6 left-1/2 -translate-x-1/2 whitespace-nowrap px-2 py-0.5 rounded bg-[#1d3118]/95 border border-[#a9eb82]/85 text-[#f2ffe4] text-[10px] font-bold leading-none shadow-sm"
        >
          Colocar
        </span>
      )}
      <div
        ref={actionAimPipRef}
        aria-hidden="true"
        style={{ opacity: 0 }}
        className="absolute w-2.5 h-2.5 rounded-full bg-[#ffe680] border border-[#2b1b10] pointer-events-none transition-opacity duration-75"
      />
      {activeItemId ? (
        <ItemIcon id={activeItemId} className="w-7 h-7 sm:w-10 sm:h-10" />
      ) : (
        <HandFistIcon className="w-6 h-6 sm:w-8 sm:h-8" />
      )}

      {activeDef?.toolKind === 'bow' ? (
        <span
          data-testid="hud-bow-ammo"
          className={`absolute -top-1 -right-1 px-1 py-0.5 bg-[#2b1b10] text-[9px] sm:text-[10px] font-bold leading-none border border-[#e3c388] tabular-nums ${
            totalArrows > 0 ? 'text-[#ffe985]' : 'text-[#ff8585]'
          }`}
        >
          {totalArrows}
        </span>
      ) : (
        activeItemId &&
        activeItemCount > 1 && (
          <span className="absolute -top-1 -right-1 px-1 py-0.5 bg-[#2b1b10] text-[#ffe985] text-[9px] sm:text-[10px] font-bold leading-none border border-[#e3c388]">
            x{activeItemCount}
          </span>
        )
      )}
    </button>
  );
});

export interface GameHudProps {
  hud: HudSnapshot;
  settings: GameSettings;
  petMenuOpen: boolean;
  techBookOpen: boolean;
  journalOpen: boolean;
  touchPreviewActive: boolean;
  totalArrows: number;
  joystickBaseRef: React.RefObject<HTMLDivElement | null>;
  joystickFloatRef: React.RefObject<HTMLDivElement | null>;
  joystickRingRef: React.RefObject<HTMLDivElement | null>;
  joystickKnobRef: React.RefObject<HTMLDivElement | null>;
  actionAimPipRef: React.RefObject<HTMLDivElement | null>;
  onClearGuide: () => void;
  onToggleBuildMode: () => void;
  onToggleSmartCursor: () => void;
  onTogglePets: () => void;
  onToggleTechBook: () => void;
  onToggleMute: () => void;
  onPause: () => void;
  onSelectHotbar: (index: number) => void;
  onToggleInventory: () => void;
  onRotatePiece: () => void;
  onInteract: () => void;
  onDashPointerDown: (e: React.PointerEvent<HTMLButtonElement>) => void;
  onJoystickPointerDown: (e: React.PointerEvent<HTMLDivElement>) => void;
  onJoystickPointerMove: (e: React.PointerEvent<HTMLDivElement>) => void;
  onJoystickPointerUp: (e: React.PointerEvent<HTMLDivElement>) => void;
  onJoystickPointerCancel: (e: React.PointerEvent<HTMLDivElement>) => void;
  onActionPointerDown: (e: React.PointerEvent<HTMLButtonElement>) => void;
  onActionPointerMove: (e: React.PointerEvent<HTMLButtonElement>) => void;
  onActionPointerUp: (e: React.PointerEvent<HTMLButtonElement>) => void;
  onActionPointerCancel: (e: React.PointerEvent<HTMLButtonElement>) => void;
}

export const GameHud = React.memo(function GameHud({
  hud,
  settings,
  petMenuOpen,
  techBookOpen,
  journalOpen,
  touchPreviewActive,
  totalArrows,
  joystickBaseRef,
  joystickFloatRef,
  joystickRingRef,
  joystickKnobRef,
  actionAimPipRef,
  onClearGuide,
  onToggleBuildMode,
  onToggleSmartCursor,
  onTogglePets,
  onToggleTechBook,
  onToggleMute,
  onPause,
  onSelectHotbar,
  onToggleInventory,
  onRotatePiece,
  onInteract,
  onDashPointerDown,
  onJoystickPointerDown,
  onJoystickPointerMove,
  onJoystickPointerUp,
  onJoystickPointerCancel,
  onActionPointerDown,
  onActionPointerMove,
  onActionPointerUp,
  onActionPointerCancel,
}: GameHudProps) {
  let activePetCount = 0;
  for (let i = 0; i < hud.pets.length; i++) {
    if (hud.pets[i].mode === 'active') activePetCount++;
  }
  const activeSlot = hud.hotbar[hud.activeHotbarIndex];
  const dashCooldownPct = Math.round(hud.dashCooldownRatio * 100);
  const rotateVisible = hud.selectedRotatable || (hud.buildMode && hud.nearRotatableStructure);

  return (
    <div className="absolute inset-0 z-10 pointer-events-none flex flex-col justify-between px-3.5 py-3 sm:px-6 sm:py-4">
      <div className="flex flex-col items-end gap-1.5">
        <div className="w-full flex items-start justify-between gap-2">
          <HudVitalsCluster
            hp={hud.hp}
            maxHp={hud.maxHp}
            hunger={hud.hunger}
            maxHunger={hud.maxHunger}
            mana={hud.mana}
            maxMana={hud.maxMana}
            activeZone={hud.activeZone}
            mineFloor={hud.mineFloor}
            dayNumber={hud.dayNumber}
            weather={hud.weather}
            activeBuffs={hud.activeBuffs}
          />

          <HudTopUtilityBar
            buildGuideCount={hud.buildGuideCount}
            buildMode={hud.buildMode}
            smartCursor={hud.smartCursor}
            petMenuOpen={petMenuOpen}
            openPetId={hud.openPetId}
            petCount={hud.pets.length}
            activePetCount={activePetCount}
            maxActivePets={hud.maxActivePets}
            techBookOpen={techBookOpen}
            soundEnabled={settings.soundEnabled}
            onClearGuide={onClearGuide}
            onToggleBuildMode={onToggleBuildMode}
            onToggleSmartCursor={onToggleSmartCursor}
            onTogglePets={onTogglePets}
            onToggleTechBook={onToggleTechBook}
            onToggleMute={onToggleMute}
            onPause={onPause}
          />
        </div>

        <HudCampJournal journalOpen={journalOpen} objectives={hud.objectives} />
      </div>

      <HudStatusBanners
        bossSummonActive={hud.bossSummonActive}
        hasActiveBoss={Boolean(hud.activeBoss)}
        recentRecipeTitle={hud.recentRecipeUnlock?.title ?? null}
        tetherActive={hud.tetherActive}
        tetherLabel={hud.tetherLabel}
      />

      <div className="flex items-end justify-between gap-1 sm:gap-2 pointer-events-auto">
        <HudVirtualJoystick
          showTouchControls={settings.showTouchControls}
          posX={settings.controls.joystick.x}
          posY={settings.controls.joystick.y}
          scale={settings.controls.joystick.scale}
          opacity={settings.controls.joystick.opacity}
          joystickBaseRef={joystickBaseRef}
          joystickFloatRef={joystickFloatRef}
          joystickRingRef={joystickRingRef}
          joystickKnobRef={joystickKnobRef}
          onPointerDown={onJoystickPointerDown}
          onPointerMove={onJoystickPointerMove}
          onPointerUp={onJoystickPointerUp}
          onPointerCancel={onJoystickPointerCancel}
        />

        <HudHotbar
          hotbar={hud.hotbar}
          activeHotbarIndex={hud.activeHotbarIndex}
          inventoryOpen={hud.inventoryOpen}
          posX={settings.controls.hotbar.x}
          posY={settings.controls.hotbar.y}
          scale={settings.controls.hotbar.scale}
          opacity={settings.controls.hotbar.opacity}
          onSelectHotbar={onSelectHotbar}
          onToggleInventory={onToggleInventory}
        />

        {settings.showTouchControls ? (
          <div className="flex flex-col items-end gap-1.5 sm:gap-2.5 shrink-0">
            <HudRotateButton
              visible={rotateVisible}
              posX={settings.controls.interactBtn.x}
              posY={settings.controls.interactBtn.y}
              scale={settings.controls.interactBtn.scale}
              opacity={settings.controls.interactBtn.opacity}
              onRotate={onRotatePiece}
            />

            <HudInteractButton
              nearInteractable={hud.nearInteractable}
              interactTargetLabel={hud.interactTarget?.label ?? null}
              posX={settings.controls.interactBtn.x}
              posY={settings.controls.interactBtn.y}
              scale={settings.controls.interactBtn.scale}
              opacity={settings.controls.interactBtn.opacity}
              onInteract={onInteract}
            />

            <HudDashButton
              dashActive={hud.dashActive}
              dashCooldownPct={dashCooldownPct}
              posX={settings.controls.dashBtn.x}
              posY={settings.controls.dashBtn.y}
              scale={settings.controls.dashBtn.scale}
              opacity={settings.controls.dashBtn.opacity}
              onDashPointerDown={onDashPointerDown}
            />

            <HudActionButton
              activeItemId={activeSlot?.itemId ?? null}
              activeItemCount={activeSlot?.count ?? 0}
              totalArrows={totalArrows}
              touchPreviewActive={touchPreviewActive}
              posX={settings.controls.actionBtn.x}
              posY={settings.controls.actionBtn.y}
              scale={settings.controls.actionBtn.scale}
              opacity={settings.controls.actionBtn.opacity}
              actionAimPipRef={actionAimPipRef}
              onPointerDown={onActionPointerDown}
              onPointerMove={onActionPointerMove}
              onPointerUp={onActionPointerUp}
              onPointerCancel={onActionPointerCancel}
            />
          </div>
        ) : (
          <div className="w-1" />
        )}
      </div>
    </div>
  );
});
