import { useMemo, useState } from 'react';
import { ITEM_DEFINITIONS } from '../game/items';
import {
  TECH_BRANCH_LABELS,
  TECH_ERAS,
  evaluateTechTree,
  getRecipeInfoForItem,
  getTechTreeSummary,
  type EvaluatedTechNode,
  type TechBranchId,
  type TechNodeStatus,
  type TechProgressSnapshot,
} from '../game/techTree';
import type { CampObjective, ItemId } from '../game/types';
import { ItemIcon } from './PixelIcons';

export type TechBookTab = 'tree' | 'objectives';

interface TechBookModalProps {
  progress: TechProgressSnapshot;
  objectives: CampObjective[];
  hudTrackerPinned: boolean;
  onToggleHudTracker: () => void;
  onClose: () => void;
}

const COL_W = 190;
const COL_GAP = 34;
const ROW_H = 80;
const ROW_GAP = 14;
const GRID_PAD_X = 14;
const HEADER_H = 44;
const GRID_PAD_BOTTOM = 14;

function getNodePos(col: number, row: number): { x: number; y: number } {
  return {
    x: GRID_PAD_X + col * (COL_W + COL_GAP),
    y: HEADER_H + row * (ROW_H + ROW_GAP),
  };
}

function getStatusLabel(status: TechNodeStatus): string {
  if (status === 'completed') return '✓ Completado';
  if (status === 'available') return 'Disponible';
  if (status === 'upcoming') return 'Próximamente';
  return 'Bloqueado';
}

function getStatusTextClass(status: TechNodeStatus): string {
  if (status === 'completed') return 'text-[#285e1e]';
  if (status === 'available') return 'text-[#8c4c12]';
  if (status === 'upcoming') return 'text-[#664b34]';
  return 'text-[#6e5c44]';
}

function getCardSurfaceClass(status: TechNodeStatus, selected: boolean): string {
  const ring = selected ? 'ring-2 ring-[#24160c] shadow-[0_3px_0_#24160c]' : '';
  if (status === 'completed') {
    return `bg-[#f6ebc6] border-[#a8701d] hover:border-[#24160c] ${ring}`;
  }
  if (status === 'available') {
    return `bg-[#fbf3df] border-[#4f7a32] hover:border-[#24160c] ${ring}`;
  }
  if (status === 'upcoming') {
    return `bg-[#e5d8bc]/80 border-[#8f7858] border-dashed hover:border-[#3c281a] ${ring}`;
  }
  return `bg-[#dfd1b2]/85 border-[#998262] hover:border-[#4f3825] ${ring}`;
}

export function TechBookModal({
  progress,
  objectives,
  hudTrackerPinned,
  onToggleHudTracker,
  onClose,
}: TechBookModalProps) {
  const [activeTab, setActiveTab] = useState<TechBookTab>('tree');
  const [branchFilter, setBranchFilter] = useState<'all' | TechBranchId>('all');

  const evaluatedNodes = useMemo(() => evaluateTechTree(progress), [progress]);
  const summary = useMemo(() => getTechTreeSummary(evaluatedNodes), [evaluatedNodes]);

  const defaultSelectedId = useMemo(() => {
    const firstAvail = evaluatedNodes.find((n) => n.status === 'available');
    return firstAvail?.definition.id ?? evaluatedNodes[0]?.definition.id ?? 'wood_tools';
  }, [evaluatedNodes]);

  const [selectedNodeId, setSelectedNodeId] = useState<string>(defaultSelectedId);
  const [selectedItemId, setSelectedItemId] = useState<ItemId | null>(null);

  const nodeMap = useMemo(() => {
    const map = new Map<string, EvaluatedTechNode>();
    for (const n of evaluatedNodes) map.set(n.definition.id, n);
    return map;
  }, [evaluatedNodes]);

  const selectedNode = nodeMap.get(selectedNodeId) ?? evaluatedNodes[0];
  const selectedEra = TECH_ERAS.find((e) => e.id === selectedNode.definition.eraId) ?? TECH_ERAS[0];

  const inspectedItemId =
    selectedItemId && selectedNode.definition.featuredItems.includes(selectedItemId)
      ? selectedItemId
      : selectedNode.definition.featuredItems[0] ?? selectedNode.definition.iconId;
  const inspectedItemDef = ITEM_DEFINITIONS[inspectedItemId];
  const inspectedRecipeInfo = getRecipeInfoForItem(inspectedItemId);
  const inspectedDiscovered = progress.discoveredItems.includes(inspectedItemId);

  const canvasWidth = GRID_PAD_X * 2 + TECH_ERAS.length * COL_W + (TECH_ERAS.length - 1) * COL_GAP;
  const canvasHeight = HEADER_H + 4 * ROW_H + 3 * ROW_GAP + GRID_PAD_BOTTOM;

  const edges = useMemo(() => {
    const list: Array<{
      id: string;
      path: string;
      stroke: string;
      dashed: boolean;
      dimmed: boolean;
    }> = [];

    for (const child of evaluatedNodes) {
      const childPos = getNodePos(child.definition.col, child.definition.row);

      for (const pid of child.definition.prereqs) {
        const parent = nodeMap.get(pid);
        if (!parent) continue;
        const parentPos = getNodePos(parent.definition.col, parent.definition.row);

        let path: string;
        if (parent.definition.col === child.definition.col) {
          const rowDiff = Math.abs(child.definition.row - parent.definition.row);
          if (rowDiff <= 1) {
            const topPos = parent.definition.row < child.definition.row ? parentPos : childPos;
            const botPos = parent.definition.row < child.definition.row ? childPos : parentPos;
            const cx = topPos.x + COL_W / 2;
            path = `M ${cx} ${topPos.y + ROW_H} L ${cx} ${botPos.y}`;
          } else {
            // Route skip-row same-column dependency cleanly in the right gutter so it never crosses intermediate cards
            const gutterX = parentPos.x + COL_W + 10;
            const y1 = parentPos.y + ROW_H / 2;
            const y2 = childPos.y + ROW_H / 2;
            path = `M ${parentPos.x + COL_W} ${y1} L ${gutterX} ${y1} L ${gutterX} ${y2} L ${childPos.x + COL_W} ${y2}`;
          }
        } else {
          const x1 = parentPos.x + COL_W;
          const y1 = parentPos.y + ROW_H / 2;
          const x2 = childPos.x;
          const y2 = childPos.y + ROW_H / 2;
          const midX = Math.round((x1 + x2) / 2);
          path = `M ${x1} ${y1} L ${midX} ${y1} L ${midX} ${y2} L ${x2} ${y2}`;
        }

        const bothDone = parent.status === 'completed' && child.status === 'completed';
        const openNext = parent.status === 'completed' && child.status === 'available';
        const stroke = bothDone ? '#b8761c' : openNext ? '#4f7a32' : '#9c8665';
        const dashed = child.status === 'locked' || child.status === 'upcoming';
        const dimmed =
          branchFilter !== 'all' &&
          child.definition.branch !== branchFilter &&
          parent.definition.branch !== branchFilter;

        list.push({
          id: `${pid}->${child.definition.id}`,
          path,
          stroke,
          dashed,
          dimmed,
        });
      }
    }
    return list;
  }, [evaluatedNodes, nodeMap, branchFilter]);

  return (
    <div
      className="absolute inset-0 z-30 flex items-center justify-center bg-[#18110b]/78 p-1.5 sm:p-3"
      role="dialog"
      aria-modal="true"
      aria-label="Libro de Tecnología"
      data-testid="tech-book-modal"
    >
      <div className="pixel-panel w-full max-w-6xl h-full max-h-[820px] flex flex-col p-2.5 sm:p-3 text-[#2b1b10] overflow-hidden">
        {/* Book Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b-2 border-[#b8925a] shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 bg-[#3d281b] border-2 border-[#24160c] flex items-center justify-center shrink-0">
              <ItemIcon id="workbench" className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-bold leading-tight text-[#24160c] truncate">
                Libro de Tecnología
              </h2>
              <div className="flex items-center gap-1.5 text-[11px] text-[#5c3e26] tabular-nums">
                <span>
                  {summary.completed}/{summary.totalActive} hitos completados
                </span>
                <span aria-hidden="true">·</span>
                <span>{summary.available} disponibles</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 flex-wrap">
            <div className="flex items-center gap-1 bg-[#dec89c] p-0.5 border-2 border-[#754f30]">
              <button
                type="button"
                data-testid="tech-tab-tree"
                onClick={() => setActiveTab('tree')}
                className={`px-2.5 min-h-[34px] text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  activeTab === 'tree'
                    ? 'bg-[#3d281b] text-[#fffef5]'
                    : 'text-[#3d281b] hover:bg-[#ecdcb8]'
                }`}
              >
                Árbol de Tecnología
              </button>
              <button
                type="button"
                data-testid="tech-tab-objectives"
                onClick={() => setActiveTab('objectives')}
                className={`px-2.5 min-h-[34px] text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  activeTab === 'objectives'
                    ? 'bg-[#3d281b] text-[#fffef5]'
                    : 'text-[#3d281b] hover:bg-[#ecdcb8]'
                }`}
              >
                Objetivos ({objectives.length})
              </button>
            </div>

            <button
              type="button"
              data-testid="close-tech-book"
              onClick={onClose}
              className="pixel-btn bg-[#d9534f] text-[#fffef5] px-3 min-h-[38px] text-xs font-bold cursor-pointer whitespace-nowrap shrink-0"
            >
              Cerrar
            </button>
          </div>
        </div>

        {/* Body */}
        {activeTab === 'tree' ? (
          <div className="flex-1 min-h-0 flex flex-col gap-2 pt-2 overflow-hidden">
            {/* Branch Filter Strip */}
            <div className="flex items-center justify-between gap-2 flex-wrap shrink-0">
              <div className="flex items-center gap-1 flex-wrap">
                {(
                  [
                    { id: 'all', label: 'Todas las ramas' },
                    { id: 'forja', label: TECH_BRANCH_LABELS.forja },
                    { id: 'campo', label: TECH_BRANCH_LABELS.campo },
                    { id: 'equipo', label: TECH_BRANCH_LABELS.equipo },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    data-testid={`tech-branch-${tab.id}`}
                    onClick={() => setBranchFilter(tab.id)}
                    className={`px-2.5 min-h-[32px] text-[11px] font-bold border-2 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                      branchFilter === tab.id
                        ? 'bg-[#e3a83b] border-[#24160c] text-[#24160c]'
                        : 'bg-[#fbf3df] border-[#8a6740] text-[#5c3e26] hover:border-[#3c281a]'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <div className="text-[11px] text-[#5c3e26] hidden sm:block">
                Desplaza horizontalmente para explorar las 6 Eras
              </div>
            </div>

            {/* Split View: Tech Tree Map (Left/Top) + Inspector Page (Right/Bottom) */}
            <div className="flex-1 min-h-0 grid grid-cols-1 grid-rows-[minmax(195px,1fr)_minmax(215px,1.05fr)] lg:grid-rows-1 lg:grid-cols-[minmax(0,1fr)_330px] gap-2.5 overflow-hidden">
              {/* Interactive Scrollable Schematic Canvas */}
              <div
                data-testid="tech-tree-scroll"
                className="min-h-0 overflow-auto bg-[#ead7b0] border-2 border-[#754f30] shadow-inner"
              >
                <div
                  className="relative"
                  style={{ width: `${canvasWidth}px`, height: `${canvasHeight}px` }}
                >
                  {/* Subtle Era Column Columns */}
                  {TECH_ERAS.map((era) => {
                    const colX = GRID_PAD_X + era.col * (COL_W + COL_GAP);
                    const eraNodes = evaluatedNodes.filter((n) => n.definition.eraId === era.id);
                    const eraDone = eraNodes.filter((n) => n.status === 'completed').length;
                    const eraActive = eraNodes.filter((n) => n.status !== 'upcoming').length;

                    return (
                      <div
                        key={era.id}
                        className="absolute top-0 bottom-0 border-r border-[#c8ae82]/65 last:border-r-0"
                        style={{
                          left: `${colX - COL_GAP / 2}px`,
                          width: `${COL_W + COL_GAP}px`,
                        }}
                      >
                        <div className="px-3 pt-2 pb-1 flex items-baseline justify-between gap-1">
                          <div className="min-w-0">
                            <div
                              className="text-[11px] font-bold leading-none"
                              style={{ color: era.accentHex }}
                            >
                              {era.code} · {era.title}
                            </div>
                            <div className="text-[10px] text-[#6b4f34] truncate mt-0.5">
                              {era.subtitle}
                            </div>
                          </div>
                          {eraActive > 0 && (
                            <span className="tabular-nums text-[10px] font-bold text-[#4a3220] shrink-0">
                              {eraDone}/{eraActive}
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}

                  {/* Orthogonal Connector Lines */}
                  <svg
                    className="absolute inset-0 pointer-events-none"
                    width={canvasWidth}
                    height={canvasHeight}
                    aria-hidden="true"
                  >
                    {edges.map((edge) => (
                      <path
                        key={edge.id}
                        d={edge.path}
                        fill="none"
                        stroke={edge.stroke}
                        strokeWidth={3}
                        strokeDasharray={edge.dashed ? '6 4' : undefined}
                        opacity={edge.dimmed ? 0.25 : 0.92}
                      />
                    ))}
                  </svg>

                  {/* Tech Nodes */}
                  {evaluatedNodes.map((node) => {
                    const { definition, status } = node;
                    const pos = getNodePos(definition.col, definition.row);
                    const isSelected = selectedNode.definition.id === definition.id;
                    const dimmed =
                      branchFilter !== 'all' && definition.branch !== branchFilter;

                    return (
                      <button
                        key={definition.id}
                        type="button"
                        data-testid={`tech-node-${definition.id}`}
                        onClick={() => {
                          setSelectedNodeId(definition.id);
                          setSelectedItemId(definition.featuredItems[0] ?? null);
                        }}
                        style={{
                          left: `${pos.x}px`,
                          top: `${pos.y}px`,
                          width: `${COL_W}px`,
                          height: `${ROW_H}px`,
                        }}
                        className={`absolute p-2 border-2 flex items-center gap-2 text-left cursor-pointer transition-opacity ${getCardSurfaceClass(
                          status,
                          isSelected,
                        )} ${dimmed ? 'opacity-35' : 'opacity-100'}`}
                      >
                        <div
                          className={`w-10 h-10 shrink-0 border-2 flex items-center justify-center ${
                            status === 'completed'
                              ? 'bg-[#fff7dc] border-[#b8761c]'
                              : status === 'available'
                                ? 'bg-[#fbf3df] border-[#4f7a32]'
                                : 'bg-[#d8c7a3] border-[#8a7355]'
                          }`}
                        >
                          <ItemIcon
                            id={definition.iconId}
                            className={`w-7 h-7 ${
                              status === 'locked' || status === 'upcoming' ? 'opacity-65' : ''
                            }`}
                          />
                        </div>

                        <div className="min-w-0 flex-1 flex flex-col justify-between h-full py-0.5">
                          <div className="text-[11px] font-bold leading-tight text-[#24160c] line-clamp-2">
                            {definition.title}
                          </div>
                          <div className="flex items-center justify-between gap-1 text-[10px] font-bold leading-none">
                            <span className={getStatusTextClass(status)}>
                              {getStatusLabel(status)}
                            </span>
                            {!definition.upcoming && (
                              <span className="tabular-nums text-[#6b4f34]">
                                {node.discoveredFeaturedCount}/{definition.featuredItems.length}
                              </span>
                            )}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Right Page: Selected Milestone Inspector */}
              <aside
                data-testid="tech-inspector"
                className="bg-[#fbf3df] border-2 border-[#754f30] p-2.5 pb-3.5 flex flex-col gap-2.5 overflow-y-auto min-h-[200px]"
              >
                <div className="flex items-start gap-2.5 pb-2 border-b border-[#d4bd93]">
                  <div className="w-12 h-12 shrink-0 bg-[#f4e7c8] border-2 border-[#754f30] flex items-center justify-center">
                    <ItemIcon id={selectedNode.definition.iconId} className="w-9 h-9" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-[11px] font-bold text-[#6b492e]">
                      {selectedEra.code} · {TECH_BRANCH_LABELS[selectedNode.definition.branch]}
                    </div>
                    <h3 className="text-sm sm:text-base font-bold leading-tight text-[#24160c] mt-0.5">
                      {selectedNode.definition.title}
                    </h3>
                    <div
                      className={`text-[11px] font-bold mt-0.5 ${getStatusTextClass(
                        selectedNode.status,
                      )}`}
                    >
                      {getStatusLabel(selectedNode.status)}
                    </div>
                  </div>
                </div>

                <p className="text-xs leading-relaxed text-[#3d281b]">
                  {selectedNode.definition.summary}
                </p>

                <div>
                  <div className="text-[11px] font-bold text-[#5c3e26] mb-1">
                    Cómo desbloquear
                  </div>
                  <p className="text-xs leading-snug text-[#2b1b10] mb-1.5">
                    {selectedNode.definition.howToUnlock}
                  </p>
                  {selectedNode.requirements.length > 0 && (
                    <ul className="flex flex-col gap-1">
                      {selectedNode.requirements.map((req) => (
                        <li
                          key={req.label}
                          className={`text-xs flex items-center gap-1.5 ${
                            req.met ? 'text-[#285e1e] font-bold' : 'text-[#5c3e26]'
                          }`}
                        >
                          <span aria-hidden="true">{req.met ? '✓' : '○'}</span>
                          <span>{req.label}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                <div className="pt-1 border-t border-[#d4bd93]">
                  <div className="flex items-center justify-between text-[11px] font-bold text-[#5c3e26] mb-1.5">
                    <span>Lote de ítems y recetas</span>
                    <span className="tabular-nums">
                      {selectedNode.discoveredFeaturedCount}/
                      {selectedNode.definition.featuredItems.length} descubiertos
                    </span>
                  </div>

                  <div className="grid grid-cols-5 gap-1.5">
                    {selectedNode.definition.featuredItems.map((itemId) => {
                      const def = ITEM_DEFINITIONS[itemId];
                      const discovered = progress.discoveredItems.includes(itemId);
                      const isPicked = inspectedItemId === itemId;
                      return (
                        <button
                          key={itemId}
                          type="button"
                          title={def.name}
                          onClick={() => setSelectedItemId(itemId)}
                          className={`h-10 border-2 flex items-center justify-center cursor-pointer transition-colors ${
                            isPicked
                              ? 'bg-[#fff7dc] border-[#24160c]'
                              : discovered
                                ? 'bg-[#f4e7c8] border-[#6a8f45] hover:border-[#24160c]'
                                : 'bg-[#e6d5b1]/80 border-[#9c8665] hover:border-[#3c281a]'
                          }`}
                        >
                          <ItemIcon
                            id={itemId}
                            className={`w-6 h-6 ${discovered ? '' : 'opacity-50'}`}
                          />
                        </button>
                      );
                    })}
                  </div>

                  {/* Selected Item Detail Readout */}
                  <div className="mt-2 bg-[#f4e7c8] border border-[#b8925a] p-2 text-xs">
                    <div className="flex items-center justify-between gap-2 font-bold text-[#24160c]">
                      <span>{inspectedItemDef.name}</span>
                      <span
                        className={`text-[10px] shrink-0 ${
                          inspectedDiscovered ? 'text-[#285e1e]' : 'text-[#6b492e]'
                        }`}
                      >
                        {inspectedDiscovered ? 'Descubierto ✓' : 'Sin descubrir'}
                      </span>
                    </div>
                    {inspectedRecipeInfo ? (
                      <div className="text-[11px] text-[#4a3220] mt-1 leading-snug">
                        <span>{inspectedRecipeInfo.stationLabel}</span>
                        <span aria-hidden="true"> · </span>
                        <span>{inspectedRecipeInfo.ingredientsSummary}</span>
                      </div>
                    ) : (
                      <div className="text-[11px] text-[#5c3e26] mt-1">
                        Recurso recolectable en el mundo o minas.
                      </div>
                    )}
                  </div>
                </div>
              </aside>
            </div>
          </div>
        ) : (
          /* Objectives Tab */
          <div
            data-testid="tech-objectives-panel"
            className="flex-1 min-h-0 overflow-y-auto pt-3 flex flex-col gap-3 max-w-2xl w-full mx-auto"
          >
            <div className="flex items-center justify-between gap-3 flex-wrap bg-[#fbf3df] border-2 border-[#754f30] p-3">
              <div>
                <div className="text-sm font-bold text-[#24160c]">
                  Guía rápida en pantalla
                </div>
                <div className="text-xs text-[#5c3e26]">
                  Muestra hasta 3 metas activas en la esquina superior mientras juegas.
                </div>
              </div>
              <button
                type="button"
                data-testid="btn-toggle-hud-tracker"
                onClick={onToggleHudTracker}
                className={`pixel-btn px-3 min-h-[38px] text-xs font-bold cursor-pointer whitespace-nowrap shrink-0 ${
                  hudTrackerPinned
                    ? 'bg-[#4d9641] text-[#fffef5]'
                    : 'bg-[#dec89c] text-[#24160c]'
                }`}
              >
                {hudTrackerPinned ? 'Visible en pantalla' : 'Oculta en pantalla'}
              </button>
            </div>

            <div className="flex flex-col gap-2">
              {objectives.length > 0 ? (
                objectives.map((obj) => {
                  const pct = Math.min(100, Math.round((obj.progress / Math.max(1, obj.target)) * 100));
                  return (
                    <div
                      key={obj.id}
                      className="bg-[#fbf3df] border-2 border-[#754f30] p-3 flex flex-col gap-1.5"
                    >
                      <div className="flex items-center justify-between gap-2 text-sm font-bold text-[#24160c]">
                        <span>{obj.title}</span>
                        <span className="tabular-nums text-[#5c3e26] shrink-0">
                          {obj.progress}/{obj.target}
                        </span>
                      </div>
                      <div className="h-2 bg-[#dec89c] border border-[#8a6740]">
                        <div
                          className="h-full bg-[#4f7a32]"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })
              ) : (
                <div className="bg-[#fbf3df] border-2 border-[#754f30] p-4 text-sm text-[#4a3220]">
                  ¡Has completado todas las metas iniciales del campamento! Explora el Árbol de Tecnología para seguir avanzando hacia el Hierro y el Cristal.
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
