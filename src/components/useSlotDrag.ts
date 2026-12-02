import { useCallback, useEffect, useRef, useState } from 'react';
import type { InventorySlot, ItemId } from '../game/types';

export interface SlotDragTarget<TArea extends string> {
  area: TArea;
  index: number;
}

export interface SlotDragState<TArea extends string> {
  area: TArea;
  index: number;
  itemId: ItemId;
  count: number;
  overSlot: SlotDragTarget<TArea> | null;
  overTrash: boolean;
  outsidePanel: boolean;
}

interface UseSlotDragOptions<TArea extends string> {
  validAreas: readonly TArea[];
  canDropSlot?: (fromArea: TArea, fromIndex: number, toArea: TArea, toIndex: number) => boolean;
  onSwap: (fromArea: TArea, fromIndex: number, toArea: TArea, toIndex: number) => void;
  onTrash: (area: TArea, index: number) => void;
  onDropOutside: (area: TArea, index: number) => void;
  onAfterDrag?: () => void;
}

export function useSlotDrag<TArea extends string>({
  validAreas,
  canDropSlot,
  onSwap,
  onTrash,
  onDropOutside,
  onAfterDrag,
}: UseSlotDragOptions<TArea>) {
  const [dragState, setDragState] = useState<SlotDragState<TArea> | null>(null);
  const panelRef = useRef<HTMLDivElement | null>(null);
  const trashRef = useRef<HTMLButtonElement | null>(null);
  const ghostRef = useRef<HTMLDivElement | null>(null);
  const suppressClickRef = useRef(false);

  const initialPosRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const dragStateRef = useRef<SlotDragState<TArea> | null>(null);
  const candidateRef = useRef<{
    area: TArea;
    index: number;
    itemId: ItemId;
    count: number;
    startX: number;
    startY: number;
    pointerType: string;
  } | null>(null);

  const validAreasRef = useRef(validAreas);
  validAreasRef.current = validAreas;
  const canDropRef = useRef(canDropSlot);
  canDropRef.current = canDropSlot;
  const onSwapRef = useRef(onSwap);
  onSwapRef.current = onSwap;
  const onTrashRef = useRef(onTrash);
  onTrashRef.current = onTrash;
  const onDropOutsideRef = useRef(onDropOutside);
  onDropOutsideRef.current = onDropOutside;
  const onAfterDragRef = useRef(onAfterDrag);
  onAfterDragRef.current = onAfterDrag;

  useEffect(() => {
    const resolveDropTarget = (
      clientX: number,
      clientY: number,
      srcArea: TArea,
      srcIndex: number,
    ) => {
      const elements = document.elementsFromPoint(clientX, clientY);
      let overSlot: SlotDragTarget<TArea> | null = null;
      let overTrash = false;
      const areas = validAreasRef.current;

      for (const el of elements) {
        if (trashRef.current && (el === trashRef.current || trashRef.current.contains(el))) {
          overTrash = true;
          break;
        }
        const slotEl = (el as HTMLElement).closest?.('[data-slot-area][data-slot-index]') as HTMLElement | null;
        if (slotEl) {
          const rawArea = slotEl.dataset.slotArea as TArea | undefined;
          const idx = Number(slotEl.dataset.slotIndex);
          if (rawArea && areas.includes(rawArea) && Number.isInteger(idx)) {
            if (!canDropRef.current || canDropRef.current(srcArea, srcIndex, rawArea, idx)) {
              overSlot = { area: rawArea, index: idx };
            }
            break;
          }
        }
      }

      const panelRect = panelRef.current?.getBoundingClientRect();
      const outsidePanel = Boolean(
        panelRect &&
          (clientX < panelRect.left ||
            clientX > panelRect.right ||
            clientY < panelRect.top ||
            clientY > panelRect.bottom),
      );

      return { overSlot, overTrash, outsidePanel };
    };

    const syncGhostPos = (clientX: number, clientY: number) => {
      initialPosRef.current = { x: clientX, y: clientY };
      if (ghostRef.current) {
        ghostRef.current.style.transform = `translate3d(${clientX}px, ${clientY}px, 0) translate(-50%, -50%)`;
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      const cand = candidateRef.current;
      if (!cand) return;
      const localDx = e.clientX - cand.startX;
      const localDy = e.clientY - cand.startY;
      const dist = Math.hypot(localDx, localDy);
      if (!dragStateRef.current) {
        if (cand.pointerType !== 'mouse') {
          if (Math.abs(localDy) > 5 && Math.abs(localDy) >= Math.abs(localDx) * 0.85) {
            candidateRef.current = null;
            return;
          }
          if (Math.abs(localDx) <= 12 || Math.abs(localDx) <= Math.abs(localDy) * 1.5) {
            return;
          }
        } else if (dist <= 6) {
          return;
        }
      }

      syncGhostPos(e.clientX, e.clientY);
      const target = resolveDropTarget(e.clientX, e.clientY, cand.area, cand.index);
      const prev = dragStateRef.current;
      const sameTarget =
        prev !== null &&
        prev.area === cand.area &&
        prev.index === cand.index &&
        prev.overTrash === target.overTrash &&
        prev.outsidePanel === target.outsidePanel &&
        (prev.overSlot?.area ?? null) === (target.overSlot?.area ?? null) &&
        (prev.overSlot?.index ?? -1) === (target.overSlot?.index ?? -1);

      if (!sameTarget) {
        const next: SlotDragState<TArea> = {
          area: cand.area,
          index: cand.index,
          itemId: cand.itemId,
          count: cand.count,
          overSlot: target.overSlot,
          overTrash: target.overTrash,
          outsidePanel: target.outsidePanel,
        };
        dragStateRef.current = next;
        setDragState(next);
      }
    };

    const onPointerCancel = () => {
      candidateRef.current = null;
      if (dragStateRef.current) {
        dragStateRef.current = null;
        setDragState(null);
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      const cand = candidateRef.current;
      candidateRef.current = null;
      if (!cand) {
        if (dragStateRef.current) {
          dragStateRef.current = null;
          setDragState(null);
        }
        return;
      }

      if (dragStateRef.current) {
        suppressClickRef.current = true;
        window.setTimeout(() => {
          suppressClickRef.current = false;
        }, 0);

        const target = resolveDropTarget(e.clientX, e.clientY, cand.area, cand.index);
        if (target.overTrash) {
          onTrashRef.current(cand.area, cand.index);
        } else if (target.overSlot) {
          if (target.overSlot.area !== cand.area || target.overSlot.index !== cand.index) {
            onSwapRef.current(cand.area, cand.index, target.overSlot.area, target.overSlot.index);
          }
        } else if (target.outsidePanel) {
          onDropOutsideRef.current(cand.area, cand.index);
        }
        onAfterDragRef.current?.();
        dragStateRef.current = null;
        setDragState(null);
      }
    };

    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerCancel);
    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerCancel);
    };
  }, []);

  const beginSlotPointerDown = useCallback(
    (e: React.PointerEvent, area: TArea, index: number, slot: InventorySlot | null) => {
      if (!slot || e.button !== 0) return;
      suppressClickRef.current = false;
      candidateRef.current = {
        area,
        index,
        itemId: slot.itemId,
        count: slot.count,
        startX: e.clientX,
        startY: e.clientY,
        pointerType: e.pointerType || 'mouse',
      };
    },
    [],
  );

  return {
    dragState,
    panelRef,
    trashRef,
    ghostRef,
    initialPosRef,
    suppressClickRef,
    beginSlotPointerDown,
  };
}
