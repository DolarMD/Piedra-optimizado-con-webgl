import { useEffect, useState } from 'react';
import {
  BODY_BUILDS,
  type CharacterProfile,
  type GameSettings,
  HAIR_STYLES,
  MAX_CHARACTER_SLOTS,
  type WorldProfile,
  resolveStarterGearVisuals,
} from '../game/profiles';
import { CharacterPreviewCanvas, PREVIEW_DIRECTIONS } from './CharacterPreviewCanvas';
import { SoundIcon } from './PixelIcons';

interface CharacterSelectModalProps {
  characters: CharacterProfile[];
  selectedCharacterId: string;
  onSelectCharacter: (id: string) => void;
  onCreateNew: () => void;
  onEditCharacter: (id: string) => void;
  onDeleteCharacter: (id: string) => void;
  onContinue: () => void;
  onBack: () => void;
}

export function CharacterSelectModal({
  characters,
  selectedCharacterId,
  onSelectCharacter,
  onCreateNew,
  onEditCharacter,
  onDeleteCharacter,
  onContinue,
  onBack,
}: CharacterSelectModalProps) {
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [previewDir, setPreviewDir] = useState(0);
  const [autoSpin, setAutoSpin] = useState(true);

  useEffect(() => {
    if (!autoSpin) return;
    const id = window.setInterval(() => {
      setPreviewDir((prev) => (prev + 1) % 4);
    }, 1150);
    return () => window.clearInterval(id);
  }, [autoSpin]);

  const selectedChar =
    characters.find((c) => c.id === selectedCharacterId) ?? characters[0];
  const canDelete = characters.length > 1;
  const canCreate = characters.length < MAX_CHARACTER_SLOTS;

  const hairLabel =
    HAIR_STYLES.find((h) => h.id === selectedChar.appearance.hairStyle)?.label ?? 'Corto';
  const buildLabel =
    BODY_BUILDS.find((b) => b.id === selectedChar.appearance.bodyBuild)?.label ?? 'Estándar';

  return (
    <div
      className="absolute inset-0 z-30 flex items-center justify-center bg-[#18110b]/75 p-2 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Seleccionar personaje"
      data-testid="character-select-modal"
    >
      <div className="pixel-panel w-full max-w-[740px] h-full max-h-[95%] flex flex-col p-2.5 sm:p-4 text-[#2b1b10]">
        {/* Top Header */}
        <div className="flex items-center justify-between gap-2 pb-2 border-b-2 border-[#c89d66] shrink-0">
          <div className="flex items-baseline gap-2.5 min-w-0">
            <h2 className="text-lg sm:text-2xl font-bold leading-tight truncate">
              Elegir Personaje
            </h2>
            <span className="text-xs font-semibold text-[#6b492e] tabular-nums whitespace-nowrap shrink-0">
              {characters.length} / {MAX_CHARACTER_SLOTS} ranuras
            </span>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              data-testid="btn-char-back"
              onClick={onBack}
              className="pixel-btn bg-[#e3d2ae] text-[#2b1b10] px-3 py-1 text-xs sm:text-sm font-bold cursor-pointer whitespace-nowrap"
            >
              Volver
            </button>
            <button
              type="button"
              data-testid="btn-char-new"
              disabled={!canCreate}
              onClick={onCreateNew}
              className={`pixel-btn px-3 py-1 text-xs sm:text-sm font-bold whitespace-nowrap cursor-pointer ${
                canCreate
                  ? 'bg-[#e3a83b] text-[#24160c]'
                  : 'bg-[#d6c5a3] text-[#7a6148]'
              }`}
            >
              + Nuevo
            </button>
          </div>
        </div>

        {/* 2-Column Body: Slots List (Left) + Live Preview Stage (Right in landscape) */}
        <div className="char-select-grid flex-1 min-h-0 pt-2">
          {/* Left Column: Character Slots */}
          <div className="flex flex-col min-h-0 gap-2 overflow-y-auto pr-0.5">
            {characters.map((char) => {
              const active = char.id === selectedChar.id;
              const confirmingDelete = confirmDeleteId === char.id;
              return (
                <div
                  key={char.id}
                  data-testid={`character-card-${char.id}`}
                  className={`border-3 p-2 flex items-center gap-2.5 transition-colors ${
                    active
                      ? 'bg-[#fff7dc] border-[#2b1b10] ring-2 ring-[#4d9641]'
                      : 'bg-[#ead8b1] border-[#754f30] hover:bg-[#f5e9ca]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      setConfirmDeleteId(null);
                      onSelectCharacter(char.id);
                    }}
                    className="flex items-center gap-2.5 min-w-0 flex-1 text-left cursor-pointer"
                  >
                    <div className="w-12 h-12 shrink-0 bg-[#3d281b] border-2 border-[#24160c] flex items-center justify-center overflow-hidden">
                      <CharacterPreviewCanvas
                        appearance={char.appearance}
                        equipment={resolveStarterGearVisuals(char.starterGear)}
                        directionIndex={0}
                        walking={active}
                        autoSpin={false}
                        showPedestal={false}
                        className="w-11 h-11 object-contain"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <span className="text-sm sm:text-base font-bold truncate">
                          {char.name}
                        </span>
                        {active && (
                          <span className="text-[10px] font-bold text-[#357a2b] whitespace-nowrap shrink-0">
                            · Activo
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-[#6b492e] truncate">
                        {char.title}
                      </div>
                    </div>
                  </button>

                  {/* Slot Actions: Edit / Delete */}
                  <div className="flex items-center gap-1 shrink-0">
                    {confirmingDelete ? (
                      <>
                        <button
                          type="button"
                          data-testid={`btn-char-confirm-delete-${char.id}`}
                          onClick={() => {
                            setConfirmDeleteId(null);
                            onDeleteCharacter(char.id);
                          }}
                          className="pixel-btn bg-[#b84b3e] text-[#fffef5] px-2 py-1 text-[11px] font-bold cursor-pointer whitespace-nowrap"
                        >
                          Borrar
                        </button>
                        <button
                          type="button"
                          data-testid={`btn-char-cancel-delete-${char.id}`}
                          onClick={() => setConfirmDeleteId(null)}
                          className="pixel-btn bg-[#e3d2ae] text-[#2b1b10] px-2 py-1 text-[11px] font-bold cursor-pointer whitespace-nowrap"
                        >
                          No
                        </button>
                      </>
                    ) : (
                      <>
                        <button
                          type="button"
                          data-testid={`btn-char-edit-${char.id}`}
                          onClick={() => {
                            setConfirmDeleteId(null);
                            onEditCharacter(char.id);
                          }}
                          className="pixel-btn bg-[#e3c388] text-[#2b1b10] px-2.5 py-1 text-[11px] font-bold cursor-pointer whitespace-nowrap"
                        >
                          Editar
                        </button>
                        {canDelete && (
                          <button
                            type="button"
                            data-testid={`btn-char-delete-${char.id}`}
                            aria-label={`Borrar ${char.name}`}
                            title={`Borrar ${char.name}`}
                            onClick={() => setConfirmDeleteId(char.id)}
                            className="pixel-btn bg-[#d96c5b] text-[#fffef5] px-2 py-1 text-[11px] font-bold cursor-pointer whitespace-nowrap"
                          >
                            ✕
                          </button>
                        )}
                      </>
                    )}
                  </div>
                </div>
              );
            })}

            {canCreate && (
              <button
                type="button"
                data-testid="btn-char-create-card"
                onClick={onCreateNew}
                className="w-full text-left p-2.5 border-2 border-dashed border-[#754f30] bg-[#efe1be]/75 hover:bg-[#f7eccf] text-[#4a301c] flex items-center justify-between gap-2 cursor-pointer transition-colors"
              >
                <div>
                  <div className="text-xs sm:text-sm font-bold">+ Crear nuevo personaje</div>
                  <div className="text-[11px] text-[#6b492e]">
                    Personaliza rostro, peinado, cuerpo y vestimenta inicial
                  </div>
                </div>
                <span className="pixel-btn bg-[#e3a83b] text-[#24160c] px-2.5 py-1 text-[11px] font-bold shrink-0">
                  Crear
                </span>
              </button>
            )}
          </div>

          {/* Right Column: Live Animated Preview & Primary Play CTA */}
          <div className="bg-[#ebd8b0] border-2 border-[#754f30] p-2 sm:p-2.5 flex flex-col justify-between gap-1.5 min-h-0 overflow-y-auto">
            <div className="flex flex-col items-center gap-1">
              <div className="char-preview-box relative w-[148px] h-[148px] sm:w-[164px] sm:h-[164px] bg-[#3d281b] border-2 border-[#24160c] flex items-center justify-center overflow-hidden shrink-0">
                <CharacterPreviewCanvas
                  appearance={selectedChar.appearance}
                  equipment={resolveStarterGearVisuals(selectedChar.starterGear)}
                  directionIndex={previewDir}
                  walking={true}
                  autoSpin={false}
                  showPedestal={true}
                  className="w-full h-full object-contain"
                />
                <span className="absolute top-1 left-1 bg-[#24160c]/80 text-[#f4e6c3] text-[10px] font-bold px-1.5 py-0.5 leading-none">
                  {PREVIEW_DIRECTIONS[previewDir].label}
                </span>
              </div>

              <div className="flex items-center justify-center gap-1 w-full">
                <button
                  type="button"
                  aria-label="Girar izquierda"
                  onClick={() => {
                    setAutoSpin(false);
                    setPreviewDir((d) => (d + 3) % 4);
                  }}
                  className="pixel-btn bg-[#f4e7c8] text-[#2b1b10] w-8 h-7 text-xs font-bold cursor-pointer"
                >
                  ◀
                </button>
                <button
                  type="button"
                  aria-pressed={autoSpin}
                  onClick={() => setAutoSpin((s) => !s)}
                  className={`pixel-btn px-2.5 h-7 text-[11px] font-bold cursor-pointer whitespace-nowrap ${
                    autoSpin ? 'bg-[#d98c3f] text-[#24160c]' : 'bg-[#e3d2ae] text-[#2b1b10]'
                  }`}
                >
                  {autoSpin ? 'Girando' : 'Girar'}
                </button>
                <button
                  type="button"
                  aria-label="Girar derecha"
                  onClick={() => {
                    setAutoSpin(false);
                    setPreviewDir((d) => (d + 1) % 4);
                  }}
                  className="pixel-btn bg-[#f4e7c8] text-[#2b1b10] w-8 h-7 text-xs font-bold cursor-pointer"
                >
                  ▶
                </button>
              </div>
            </div>

            <div className="text-center border-t border-[#c89d66] pt-1.5">
              <div className="text-sm sm:text-base font-bold truncate">{selectedChar.name}</div>
              <div className="text-[11px] text-[#6b492e] truncate">
                {selectedChar.title} · {buildLabel} · Pelo {hairLabel}
              </div>
            </div>

            <button
              type="button"
              data-testid="btn-char-continue"
              onClick={onContinue}
              className="pixel-btn bg-[#4d9641] text-[#fffef5] w-full py-1.5 sm:py-2 text-sm sm:text-base font-bold cursor-pointer whitespace-nowrap shrink-0"
            >
              Continuar
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

interface WorldSelectModalProps {
  character: CharacterProfile;
  worlds: WorldProfile[];
  selectedWorldId: string;
  onSelectWorld: (id: string) => void;
  onEnterWorld: () => void;
  onBack: () => void;
}

export function WorldSelectModal({
  character,
  worlds,
  selectedWorldId,
  onSelectWorld,
  onEnterWorld,
  onBack,
}: WorldSelectModalProps) {
  return (
    <div
      className="absolute inset-0 z-30 flex items-center justify-center bg-[#18110b]/70 p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label="Seleccionar mundo"
      data-testid="world-select-modal"
    >
      <div className="pixel-panel w-full max-w-md p-4 sm:p-5 text-[#2b1b10] max-h-[94%] overflow-y-auto">
        <div className="flex items-center justify-between gap-2 mb-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-11 h-11 shrink-0 bg-[#3d281b] border-2 border-[#24160c] flex items-center justify-center overflow-hidden">
              <CharacterPreviewCanvas
                appearance={character.appearance}
                equipment={resolveStarterGearVisuals(character.starterGear)}
                directionIndex={0}
                walking={true}
                showPedestal={false}
                className="w-10 h-10 object-contain"
              />
            </div>
            <div className="min-w-0">
              <h2 className="text-xl sm:text-2xl font-bold leading-tight">Elegir Mundo</h2>
              <p className="text-xs text-[#6b492e] truncate">
                Jugando como <span className="font-bold text-[#2b1b10]">{character.name}</span>
              </p>
            </div>
          </div>
          <span className="bg-[#e3c388] border-2 border-[#754f30] px-2 py-0.5 text-[11px] font-bold shrink-0">
            {worlds.length} {worlds.length === 1 ? 'mundo' : 'mundos'}
          </span>
        </div>

        <div className="flex flex-col gap-2.5 my-3">
          {worlds.map((world) => {
            const active = world.id === selectedWorldId;
            return (
              <button
                key={world.id}
                type="button"
                data-testid={`world-card-${world.id}`}
                onClick={() => onSelectWorld(world.id)}
                className={`w-full text-left p-3 border-3 transition-transform cursor-pointer ${
                  active
                    ? 'bg-[#fff7dc] border-[#2b1b10] ring-2 ring-[#4d9641]'
                    : 'bg-[#ead8b1] border-[#754f30] hover:bg-[#f5e9ca]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-base sm:text-lg font-bold truncate">{world.name}</span>
                  {active && (
                    <span className="bg-[#4d9641] text-[#fffef5] text-[10px] font-bold px-2 py-0.5 border border-[#24160c]">
                      Activo
                    </span>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-2 mt-1 text-xs text-[#6b492e]">
                  <span>{world.presetLabel}</span>
                  <span>·</span>
                  <span className="tabular-nums">Día {world.dayNumber}</span>
                  <span>·</span>
                  <span className="tabular-nums">Semilla {world.seed}</span>
                </div>
              </button>
            );
          })}

          <div
            className="p-3 border-2 border-dashed border-[#8c643f] bg-[#efe1be]/65 text-[#6b492e] flex items-center justify-between gap-2"
            data-testid="world-config-soon"
          >
            <div>
              <div className="text-xs sm:text-sm font-bold">+ Crear mundo personalizado</div>
              <div className="text-[11px]">Semilla, biomas y reglas personalizadas próximamente</div>
            </div>
            <span className="text-[10px] font-bold bg-[#dcc392] border border-[#8c643f] px-2 py-0.5 shrink-0">
              Próximo
            </span>
          </div>
        </div>

        <div className="flex items-center justify-between gap-2 pt-2 border-t-2 border-[#c89d66]">
          <button
            type="button"
            data-testid="btn-world-back"
            onClick={onBack}
            className="pixel-btn bg-[#e3d2ae] text-[#2b1b10] px-4 py-2 text-sm font-bold cursor-pointer"
          >
            Atrás
          </button>
          <button
            type="button"
            data-testid="btn-world-enter"
            onClick={onEnterWorld}
            className="pixel-btn bg-[#4d9641] text-[#fffef5] px-5 py-2 text-sm sm:text-base font-bold cursor-pointer"
          >
            Entrar al Mundo
          </button>
        </div>
      </div>
    </div>
  );
}

interface SettingsModalProps {
  settings: GameSettings;
  onUpdateSettings: (next: GameSettings) => void;
  onOpenControlsEditor: () => void;
  onClose: () => void;
}

export function SettingsModal({
  settings,
  onUpdateSettings,
  onOpenControlsEditor,
  onClose,
}: SettingsModalProps) {
  return (
    <div
      className="absolute inset-0 z-30 flex items-center justify-center bg-[#18110b]/70 p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label="Configuración"
      data-testid="settings-modal"
    >
      <div className="pixel-panel w-full max-w-md p-4 sm:p-5 text-[#2b1b10] max-h-[94%] overflow-y-auto">
        <div className="flex items-center justify-between gap-2 mb-3">
          <h2 className="text-xl sm:text-2xl font-bold">Configuración</h2>
          <button
            type="button"
            data-testid="btn-settings-close-x"
            aria-label="Cerrar configuración"
            onClick={onClose}
            className="pixel-btn bg-[#e3d2ae] text-[#2b1b10] w-8 h-8 text-sm font-bold cursor-pointer"
          >
            ✕
          </button>
        </div>

        <div className="flex flex-col gap-3">
          {/* Audio section */}
          <div className="bg-[#fbf3df] border-2 border-[#754f30] p-3">
            <div className="flex items-center justify-between gap-2 mb-2">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 bg-[#3d281b] border border-[#24160c] flex items-center justify-center">
                  <SoundIcon muted={!settings.soundEnabled} className="w-4 h-4" />
                </div>
                <span className="text-sm font-bold">Efectos de sonido</span>
              </div>
              <button
                type="button"
                data-testid="btn-settings-sound"
                onClick={() =>
                  onUpdateSettings({
                    ...settings,
                    soundEnabled: !settings.soundEnabled,
                  })
                }
                className={`pixel-btn px-3 py-1 text-xs font-bold cursor-pointer ${
                  settings.soundEnabled
                    ? 'bg-[#4d9641] text-[#fffef5]'
                    : 'bg-[#b84b3e] text-[#fffef5]'
                }`}
              >
                {settings.soundEnabled ? 'Activado' : 'Silenciado'}
              </button>
            </div>

            <label className="flex items-center justify-between gap-3 text-xs text-[#5c3e26]">
              <span>Volumen</span>
              <div className="flex items-center gap-2 flex-1 max-w-[200px]">
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  aria-label="Volumen de sonido"
                  data-testid="slider-volume"
                  value={settings.soundVolume}
                  onChange={(e) =>
                    onUpdateSettings({
                      ...settings,
                      soundVolume: Number(e.target.value),
                    })
                  }
                  className="w-full accent-[#4d9641] cursor-pointer"
                />
                <span className="w-9 text-right font-bold tabular-nums text-[#2b1b10]">
                  {Math.round(settings.soundVolume * 100)}%
                </span>
              </div>
            </label>
          </div>

          {/* Display & Touch Controls Visibility */}
          <div className="bg-[#fbf3df] border-2 border-[#754f30] p-3 flex flex-col gap-2.5">
            <div className="flex items-center justify-between gap-2">
              <div>
                <div className="text-sm font-bold">Controles en pantalla</div>
                <div className="text-[11px] text-[#6b492e]">
                  Joystick y botones táctiles de acción
                </div>
              </div>
              <button
                type="button"
                data-testid="btn-settings-touch"
                onClick={() =>
                  onUpdateSettings({
                    ...settings,
                    showTouchControls: !settings.showTouchControls,
                  })
                }
                className={`pixel-btn px-3 py-1 text-xs font-bold cursor-pointer ${
                  settings.showTouchControls
                    ? 'bg-[#4d9641] text-[#fffef5]'
                    : 'bg-[#e3d2ae] text-[#2b1b10]'
                }`}
              >
                {settings.showTouchControls ? 'Visibles' : 'Ocultos'}
              </button>
            </div>

          </div>

          {/* Controls Customizer Launch */}
          <div className="bg-[#fbf3df] border-2 border-[#754f30] p-3 flex flex-col gap-2">
            <div>
              <div className="text-sm font-bold">Personalizar controles</div>
              <div className="text-[11px] text-[#6b492e]">
                Ajusta el tamaño, la opacidad y arrastra la posición del joystick, barra rápida y botones.
              </div>
            </div>
            <button
              type="button"
              data-testid="btn-open-controls-editor"
              onClick={onOpenControlsEditor}
              className="pixel-btn bg-[#d98c3f] text-[#24160c] py-2 px-4 text-sm font-bold cursor-pointer"
            >
              Editar Tamaño y Posición
            </button>
          </div>
        </div>

        <div className="mt-4 flex justify-end">
          <button
            type="button"
            data-testid="btn-settings-done"
            onClick={onClose}
            className="pixel-btn bg-[#4d9641] text-[#fffef5] px-5 py-2 text-sm font-bold cursor-pointer"
          >
            Listo
          </button>
        </div>
      </div>
    </div>
  );
}
