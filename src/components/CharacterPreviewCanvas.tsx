import { useEffect, useRef } from 'react';
import { drawCharacterModel } from '../game/characterSprite';
import type { CharacterAppearance } from '../game/profiles';
import type { EquipmentVisuals } from '../game/types';

export const PREVIEW_DIRECTIONS: Array<{ angle: number; label: string }> = [
  { angle: Math.PI / 2, label: 'Frente' },
  { angle: 0, label: 'Derecha' },
  { angle: -Math.PI / 2, label: 'Espalda' },
  { angle: Math.PI, label: 'Izquierda' },
];

interface CharacterPreviewCanvasProps {
  appearance: Partial<CharacterAppearance>;
  equipment?: Partial<EquipmentVisuals>;
  directionIndex?: number;
  walking?: boolean;
  autoSpin?: boolean;
  backpackUnlocked?: boolean;
  showPedestal?: boolean;
  className?: string;
  onDirectionChange?: (nextIdx: number) => void;
}

const LOGICAL_W = 32;
const LOGICAL_H = 34;

export function CharacterPreviewCanvas({
  appearance,
  equipment,
  directionIndex = 0,
  walking = false,
  autoSpin = false,
  backpackUnlocked = false,
  showPedestal = false,
  className = 'w-14 h-14',
}: CharacterPreviewCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stateRef = useRef({
    appearance,
    equipment,
    directionIndex,
    walking,
    autoSpin,
    backpackUnlocked,
    showPedestal,
  });
  stateRef.current = {
    appearance,
    equipment,
    directionIndex,
    walking,
    autoSpin,
    backpackUnlocked,
    showPedestal,
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.imageSmoothingEnabled = false;

    let rafId = 0;
    let startTs = performance.now();

    const drawFrame = (now: number) => {
      const s = stateRef.current;
      const elapsed = (now - startTs) / 1000;
      ctx.clearRect(0, 0, LOGICAL_W, LOGICAL_H);

      if (s.showPedestal) {
        // Cozy pixel meadow backdrop + grass pedestal
        ctx.fillStyle = '#87c9e8';
        ctx.fillRect(0, 0, LOGICAL_W, 20);
        ctx.fillStyle = '#a8dcf2';
        ctx.fillRect(0, 12, LOGICAL_W, 8);
        // Distant hills
        ctx.fillStyle = '#6da859';
        ctx.fillRect(0, 18, LOGICAL_W, 4);
        ctx.fillRect(4, 16, 10, 2);
        ctx.fillRect(19, 17, 11, 2);
        // Meadow ground
        ctx.fillStyle = '#73b853';
        ctx.fillRect(0, 21, LOGICAL_W, LOGICAL_H - 21);
        ctx.fillStyle = '#5da142';
        ctx.fillRect(0, 27, LOGICAL_W, LOGICAL_H - 27);
        // Grass blades & flowers
        ctx.fillStyle = '#97db72';
        ctx.fillRect(3, 24, 1, 2);
        ctx.fillRect(27, 25, 1, 2);
        ctx.fillRect(7, 30, 2, 1);
        ctx.fillStyle = '#fff5b8';
        ctx.fillRect(5, 29, 1, 1);
        ctx.fillRect(25, 28, 1, 1);
      }

      const dirIdx = s.autoSpin
        ? (s.directionIndex + Math.floor(elapsed / 1.1)) % 4
        : ((s.directionIndex % 4) + 4) % 4;
      const angle = PREVIEW_DIRECTIONS[dirIdx].angle;
      const walkDist = s.walking ? elapsed * 24 : 0;

      drawCharacterModel(ctx, 16, s.showPedestal ? 28 : 29, {
        appearance: s.appearance,
        equipment: s.equipment,
        facingAngle: angle,
        walkDistance: walkDist,
        backpackUnlocked: s.backpackUnlocked,
        snapFn: (v) => Math.round(v),
      });

      if (s.walking || s.autoSpin) {
        rafId = requestAnimationFrame(drawFrame);
      }
    };

    startTs = performance.now();
    drawFrame(startTs);

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [appearance, equipment, directionIndex, walking, autoSpin, backpackUnlocked, showPedestal]);

  return (
    <canvas
      ref={canvasRef}
      width={LOGICAL_W}
      height={LOGICAL_H}
      className={`pixel-canvas block ${className}`}
      aria-label="Vista previa del personaje"
    />
  );
}
