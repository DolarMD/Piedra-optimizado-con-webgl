import { useRef, useState } from 'react';
import {
  type ControlWidgetLayout,
  type GameSettings,
  HUD_CONTROL_LABELS,
  type HudControlId,
  clampWidgetLayout,
  resetControlLayouts,
} from '../game/profiles';
import { BackpackIcon, DashIcon, HandFistIcon, InteractIcon, ItemIcon } from './PixelIcons';

interface ControlCustomizerOverlayProps {
  settings: GameSettings;
  onSave: (next: GameSettings) => void;
  onCancel: () => void;
}

const CONTROL_IDS: HudControlId[] = ['joystick', 'hotbar', 'interactBtn', 'dashBtn', 'actionBtn'];

export function ControlCustomizerOverlay({
  settings,
  onSave,
  onCancel,
}: ControlCustomizerOverlayProps) {
  const [draft, setDraft] = useState<GameSettings>(() => ({
    ...settings,
    controls: {
      joystick: { ...settings.controls.joystick },
      hotbar: { ...settings.controls.hotbar },
      interactBtn: { ...settings.controls.interactBtn },
      dashBtn: { ...settings.controls.dashBtn },
      actionBtn: { ...settings.controls.actionBtn },
    },
  }));
  const [selectedId, setSelectedId] = useState<HudControlId>('joystick');

  const dragRef = useRef<{
    id: HudControlId;
    pointerId: number;
    startClientX: number;
    startClientY: number;
    origX: number;
    origY: number;
  } | null>(null);

  const selectedLayout = draft.controls[selectedId];

  const updateSelected = (patch: Partial<ControlWidgetLayout>) => {
    setDraft((prev) => ({
      ...prev,
      controls: {
        ...prev.controls,
        [selectedId]: clampWidgetLayout({
          ...prev.controls[selectedId],
          ...patch,
        }),
      },
    }));
  };

  const handleWidgetPointerDown = (
    id: HudControlId,
    e: React.PointerEvent<HTMLDivElement>,
  ) => {
    e.stopPropagation();
    setSelectedId(id);
    e.currentTarget.setPointerCapture(e.pointerId);
    const cur = draft.controls[id];
    dragRef.current = {
      id,
      pointerId: e.pointerId,
      startClientX: e.clientX,
      startClientY: e.clientY,
      origX: cur.x,
      origY: cur.y,
    };
  };

  const handleWidgetPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;
    const dx = e.clientX - drag.startClientX;
    const dy = e.clientY - drag.startClientY;

    setDraft((prev) => ({
      ...prev,
      controls: {
        ...prev.controls,
        [drag.id]: clampWidgetLayout({
          ...prev.controls[drag.id],
          x: drag.origX + dx,
          y: drag.origY + dy,
        }),
      },
    }));
  };

  const handleWidgetPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragRef.current?.pointerId === e.pointerId) {
      dragRef.current = null;
    }
  };

  const widgetStyle = (id: HudControlId, origin: string) => {
    const c = draft.controls[id];
    return {
      transform: `translate(${c.x}px, ${c.y}px) scale(${c.scale})`,
      opacity: c.opacity,
      transformOrigin: origin,
    };
  };

  return (
    <div
      className="absolute inset-0 z-40 flex flex-col justify-between bg-[#140e09]/55 px-3.5 py-3 sm:px-6 sm:py-4 select-none touch-none"
      role="dialog"
      aria-modal="true"
      aria-label="Personalizar controles"
      data-testid="controls-customizer"
    >
      {/* TOP INSPECTOR PANEL */}
      <div className="pixel-panel p-3 sm:p-4 text-[#2b1b10] max-w-2xl w-full mx-auto">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
          <div>
            <h2 className="text-base sm:text-xl font-bold leading-none">
              Personalizar Controles
            </h2>
            <p className="text-[11px] text-[#6b492e] mt-0.5">
              Arrastra cualquier control abajo o usa los deslizadores
            </p>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              data-testid="btn-controls-reset"
              onClick={() => setDraft((prev) => resetControlLayouts(prev))}
              className="pixel-btn bg-[#e3d2ae] text-[#2b1b10] px-2.5 py-1 text-xs font-bold cursor-pointer"
            >
              Restablecer
            </button>
            <button
              type="button"
              data-testid="btn-controls-cancel"
              onClick={onCancel}
              className="pixel-btn bg-[#d98c3f] text-[#24160c] px-2.5 py-1 text-xs font-bold cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="button"
              data-testid="btn-controls-save"
              onClick={() => onSave(draft)}
              className="pixel-btn bg-[#4d9641] text-[#fffef5] px-3.5 py-1 text-xs sm:text-sm font-bold cursor-pointer"
            >
              Guardar
            </button>
          </div>
        </div>

        {/* Widget Tabs */}
        <div className="flex flex-wrap gap-1.5 mb-2.5">
          {CONTROL_IDS.map((id) => {
            const active = selectedId === id;
            return (
              <button
                key={id}
                type="button"
                data-testid={`select-control-${id}`}
                onClick={() => setSelectedId(id)}
                className={`px-2.5 py-1 text-xs font-bold border-2 cursor-pointer ${
                  active
                    ? 'bg-[#4d9641] text-[#fffef5] border-[#24160c]'
                    : 'bg-[#ead8b1] text-[#2b1b10] border-[#754f30] hover:bg-[#f7eccd]'
                }`}
              >
                {HUD_CONTROL_LABELS[id]}
              </button>
            );
          })}
        </div>

        {/* Sliders & Position Controls */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 bg-[#fbf3df] border-2 border-[#754f30] p-2.5">
          <label className="flex flex-col gap-1 text-xs">
            <div className="flex justify-between font-bold">
              <span>Tamaño</span>
              <span className="tabular-nums" data-testid="control-scale-val">
                {Math.round(selectedLayout.scale * 100)}%
              </span>
            </div>
            <input
              type="range"
              min={0.65}
              max={1.6}
              step={0.05}
              aria-label="Tamaño del control"
              data-testid="slider-control-scale"
              value={selectedLayout.scale}
              onChange={(e) => updateSelected({ scale: Number(e.target.value) })}
              className="accent-[#4d9641] cursor-pointer"
            />
          </label>

          <label className="flex flex-col gap-1 text-xs">
            <div className="flex justify-between font-bold">
              <span>Opacidad</span>
              <span className="tabular-nums" data-testid="control-opacity-val">
                {Math.round(selectedLayout.opacity * 100)}%
              </span>
            </div>
            <input
              type="range"
              min={0.35}
              max={1}
              step={0.05}
              aria-label="Opacidad del control"
              data-testid="slider-control-opacity"
              value={selectedLayout.opacity}
              onChange={(e) => updateSelected({ opacity: Number(e.target.value) })}
              className="accent-[#4d9641] cursor-pointer"
            />
          </label>

          <div className="flex flex-col gap-1 text-xs">
            <div className="flex justify-between font-bold">
              <span>Posición (X, Y)</span>
              <span className="tabular-nums text-[#5c3e26]" data-testid="control-pos-val">
                {selectedLayout.x}, {selectedLayout.y}
              </span>
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                aria-label="Mover izquierda"
                data-testid="nudge-left"
                onClick={() => updateSelected({ x: selectedLayout.x - 16 })}
                className="flex-1 bg-[#e3d2ae] border border-[#754f30] py-0.5 font-bold cursor-pointer hover:bg-[#f2e4c2]"
              >
                ←
              </button>
              <button
                type="button"
                aria-label="Mover arriba"
                data-testid="nudge-up"
                onClick={() => updateSelected({ y: selectedLayout.y - 16 })}
                className="flex-1 bg-[#e3d2ae] border border-[#754f30] py-0.5 font-bold cursor-pointer hover:bg-[#f2e4c2]"
              >
                ↑
              </button>
              <button
                type="button"
                aria-label="Mover abajo"
                data-testid="nudge-down"
                onClick={() => updateSelected({ y: selectedLayout.y + 16 })}
                className="flex-1 bg-[#e3d2ae] border border-[#754f30] py-0.5 font-bold cursor-pointer hover:bg-[#f2e4c2]"
              >
                ↓
              </button>
              <button
                type="button"
                aria-label="Mover derecha"
                data-testid="nudge-right"
                onClick={() => updateSelected({ x: selectedLayout.x + 16 })}
                className="flex-1 bg-[#e3d2ae] border border-[#754f30] py-0.5 font-bold cursor-pointer hover:bg-[#f2e4c2]"
              >
                →
              </button>
              <button
                type="button"
                aria-label="Centrar control"
                data-testid="nudge-center"
                onClick={() => updateSelected({ x: 0, y: 0 })}
                className="px-2 bg-[#d98c3f] border border-[#24160c] py-0.5 font-bold cursor-pointer"
              >
                0,0
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* LIVE DRAGGABLE HUD STAGE */}
      <div className="flex items-end justify-between gap-1 sm:gap-2">
        {/* Draggable Joystick */}
        <div
          data-testid="drag-widget-joystick"
          onPointerDown={(e) => handleWidgetPointerDown('joystick', e)}
          onPointerMove={handleWidgetPointerMove}
          onPointerUp={handleWidgetPointerUp}
          onPointerCancel={handleWidgetPointerUp}
          style={widgetStyle('joystick', 'bottom left')}
          className={`relative p-1 cursor-move touch-none ${
            selectedId === 'joystick'
              ? 'ring-2 ring-[#ffe985] bg-[#ffe985]/15'
              : 'ring-1 ring-dashed ring-[#f5e7c4]/45'
          }`}
        >
          <div className="relative w-14 h-14 sm:w-22 sm:h-22 shrink-0 rounded-full border-3 border-[#2b1b10] bg-[#3d281b]/75 shadow-[0_3px_0_#1e120a] flex items-center justify-center pointer-events-none">
            <div className="absolute inset-1.5 rounded-full border-2 border-dashed border-[#c7ab7c]/35" />
            <div className="w-5 h-5 sm:w-8 sm:h-8 rounded-full border-2 border-[#2b1b10] bg-[#e3c388]" />
          </div>
        </div>

        {/* Draggable Hotbar */}
        <div
          data-testid="drag-widget-hotbar"
          onPointerDown={(e) => handleWidgetPointerDown('hotbar', e)}
          onPointerMove={handleWidgetPointerMove}
          onPointerUp={handleWidgetPointerUp}
          onPointerCancel={handleWidgetPointerUp}
          style={widgetStyle('hotbar', 'bottom center')}
          className={`relative p-1 cursor-move touch-none ${
            selectedId === 'hotbar'
              ? 'ring-2 ring-[#ffe985] bg-[#ffe985]/15'
              : 'ring-1 ring-dashed ring-[#f5e7c4]/45'
          }`}
        >
          <div className="pixel-panel-dark p-0.5 sm:p-1 flex items-center gap-0.5 sm:gap-1 shrink-0 pointer-events-none">
            {(['wood_axe', 'wood_pick', 'scythe', 'berry', null] as const).map((item, idx) => (
              <div
                key={idx}
                className={`w-8 h-8 sm:w-11 sm:h-11 flex items-center justify-center border-2 ${
                  idx === 0 ? 'bg-[#ffe899] border-[#fffef5]' : 'bg-[#543723]/90 border-[#2b1b10]'
                }`}
              >
                {item && <ItemIcon id={item} className="w-5 h-5 sm:w-7 sm:h-7" />}
              </div>
            ))}
            <div className="w-px h-6 sm:h-7 bg-[#8c643f] mx-0.5" />
            <div className="w-8 h-8 sm:w-11 sm:h-11 flex items-center justify-center border-2 bg-[#4d9641] border-[#2b1b10]">
              <BackpackIcon className="w-5 h-5 sm:w-6 sm:h-6" />
            </div>
          </div>
        </div>

        {/* Draggable Right Action Buttons */}
        <div className="flex flex-col items-end gap-1.5 sm:gap-2.5 shrink-0">
          <div
            data-testid="drag-widget-interactBtn"
            onPointerDown={(e) => handleWidgetPointerDown('interactBtn', e)}
            onPointerMove={handleWidgetPointerMove}
            onPointerUp={handleWidgetPointerUp}
            onPointerCancel={handleWidgetPointerUp}
            style={widgetStyle('interactBtn', 'bottom right')}
            className={`relative p-1 cursor-move touch-none ${
              selectedId === 'interactBtn'
                ? 'ring-2 ring-[#ffe985] bg-[#ffe985]/15'
                : 'ring-1 ring-dashed ring-[#f5e7c4]/45'
            }`}
          >
            <div className="w-11 h-11 sm:w-12 sm:h-12 shrink-0 rounded-full border-3 border-[#2b1b10] bg-[#d9be8c]/90 shadow-[inset_0_2px_0_#fff4cf,0_3px_0_#1e120a] flex items-center justify-center pointer-events-none">
              <InteractIcon className="w-5 h-5 sm:w-6 sm:h-6" />
            </div>
          </div>

          <div
            data-testid="drag-widget-dashBtn"
            onPointerDown={(e) => handleWidgetPointerDown('dashBtn', e)}
            onPointerMove={handleWidgetPointerMove}
            onPointerUp={handleWidgetPointerUp}
            onPointerCancel={handleWidgetPointerUp}
            style={widgetStyle('dashBtn', 'bottom right')}
            className={`relative p-1 cursor-move touch-none ${
              selectedId === 'dashBtn'
                ? 'ring-2 ring-[#ffe985] bg-[#ffe985]/15'
                : 'ring-1 ring-dashed ring-[#f5e7c4]/45'
            }`}
          >
            <div className="w-10 h-10 sm:w-12 sm:h-12 shrink-0 rounded-full border-3 border-[#2b1b10] bg-[#7bc4e8] shadow-[inset_0_2px_0_#effaff,0_3px_0_#1e120a] flex items-center justify-center pointer-events-none">
              <DashIcon className="w-5 h-5 sm:w-6 sm:h-6" />
            </div>
          </div>

          <div
            data-testid="drag-widget-actionBtn"
            onPointerDown={(e) => handleWidgetPointerDown('actionBtn', e)}
            onPointerMove={handleWidgetPointerMove}
            onPointerUp={handleWidgetPointerUp}
            onPointerCancel={handleWidgetPointerUp}
            style={widgetStyle('actionBtn', 'bottom right')}
            className={`relative p-1 cursor-move touch-none ${
              selectedId === 'actionBtn'
                ? 'ring-2 ring-[#ffe985] bg-[#ffe985]/15'
                : 'ring-1 ring-dashed ring-[#f5e7c4]/45'
            }`}
          >
            <div className="w-12 h-12 sm:w-16 sm:h-16 shrink-0 rounded-full border-3 border-[#2b1b10] bg-[#e3c388] shadow-[inset_0_3px_0_#fff4cf,0_4px_0_#1e120a] flex items-center justify-center pointer-events-none">
              <HandFistIcon className="w-6 h-6 sm:w-8 sm:h-8" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
