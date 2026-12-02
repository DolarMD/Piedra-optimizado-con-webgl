import {
  PRIMORDIAL_STONE_COUNT,
  PRIMORDIAL_STONE_LORE,
  getPrimordialStoneLore,
} from '../game/primordialStones';
import { BIOME_PALETTES } from '../game/world';

interface PrimordialStoneModalProps {
  stoneIndex: number;
  brokenStones: number[];
  readStones: number[];
  onClose: () => void;
}

export function PrimordialStoneModal({
  stoneIndex,
  brokenStones,
  readStones,
  onClose,
}: PrimordialStoneModalProps) {
  const lore = getPrimordialStoneLore(stoneIndex);
  const biomeLabel = BIOME_PALETTES[lore.biome]?.label ?? 'Mundo Antiguo';
  const brokenSet = new Set(brokenStones);
  const readSet = new Set(readStones);
  const brokenCount = brokenStones.length;
  const isThisBroken = brokenSet.has(lore.index);

  return (
    <div
      className="absolute inset-0 z-30 flex items-center justify-center bg-[#0b1014]/65 p-2.5 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={`Roca Primogénita ${lore.roman}: ${lore.title}`}
      data-testid="primordial-stone-modal"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-[404px] max-h-[min(92%,430px)] flex flex-col bg-[#222933] border-[3px] border-[#0f141a] shadow-[0_6px_0_#0f141a,inset_0_2px_0_#4c5b6e] p-2 sm:p-3 text-[#e7eef5] overflow-hidden">
        {/* STONE TABLET HEADER */}
        <div className="flex items-center justify-between gap-2 pb-1.5 border-b-2 border-[#394554] shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <div
              className="w-7 h-7 sm:w-8 sm:h-8 shrink-0 border-2 border-[#0f141a] bg-[#161c24] flex items-center justify-center font-bold text-xs shadow-[inset_0_1px_0_rgba(255,255,255,0.16)]"
              style={{ color: lore.runeHex, textShadow: `0 0 8px ${lore.glowHex}` }}
            >
              {lore.roman}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 flex-wrap">
                <span
                  className="text-[10px] font-bold uppercase tracking-wide"
                  style={{ color: lore.runeHex }}
                >
                  Roca Primogénita {lore.roman} / XVI
                </span>
                <span className="text-[10px] font-bold text-[#9fb2c7] truncate">
                  · {biomeLabel}
                </span>
              </div>
              <h2
                className="text-sm sm:text-base font-bold leading-tight text-[#f7fbff] truncate"
                data-testid="primordial-stone-title"
              >
                {lore.title}
              </h2>
            </div>
          </div>

          <button
            type="button"
            data-testid="btn-close-primordial-stone"
            onClick={onClose}
            className="pixel-btn bg-[#3d4d5e] hover:bg-[#4a5d70] text-[#f2f7fc] border-[#0f141a] min-h-[34px] sm:min-h-[36px] px-3 py-1 text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer"
          >
            Cerrar
          </button>
        </div>

        {/* CARVED INSCRIPTION BODY */}
        <div className="flex-1 min-h-0 overflow-y-auto py-1.5 space-y-1.5 sm:space-y-2 pr-0.5">
          <div className="bg-[#161c24] border-2 border-[#34404f] p-2 sm:p-2.5 shadow-[inset_0_2px_6px_rgba(0,0,0,0.45)]">
            <div className="flex items-center justify-between gap-2 pb-1 mb-1.5 border-b border-[#293340]">
              <span className="text-[10px] font-bold tracking-wider uppercase text-[#88a0b8]">
                Relieve Tallado en Piedra Viva
              </span>
              <span
                className="w-2.5 h-2.5 inline-block border border-[#0f141a]"
                style={{ backgroundColor: lore.runeHex }}
                aria-hidden="true"
              />
            </div>

            <p
              className="text-xs sm:text-[13px] leading-snug sm:leading-relaxed text-[#e6eff7]"
              data-testid="primordial-stone-inscription"
            >
              “{lore.inscription}”
            </p>
          </div>

          {/* 16-STONE SANCTUARY TRACKER */}
          <div className="bg-[#1a2029] border border-[#323d4c] p-1.5 sm:p-2 space-y-1">
            <div className="flex items-center justify-between gap-2 text-[11px] font-bold">
              <span className="text-[#b8cadc]">Rocas Primogénitas destruidas</span>
              <span
                className="tabular-nums"
                data-testid="primordial-stone-progress"
                style={{ color: brokenCount >= PRIMORDIAL_STONE_COUNT ? '#ffe278' : lore.runeHex }}
              >
                {brokenCount} / {PRIMORDIAL_STONE_COUNT}
              </span>
            </div>

            <div className="grid grid-cols-8 gap-1">
              {PRIMORDIAL_STONE_LORE.map((entry) => {
                const broken = brokenSet.has(entry.index);
                const read = readSet.has(entry.index);
                const current = entry.index === lore.index;
                return (
                  <div
                    key={entry.index}
                    title={`${entry.roman}: ${entry.title}${broken ? ' (Destruida)' : read ? ' (Leída)' : ''}`}
                    className={`h-4 sm:h-5 border text-[9px] font-bold flex items-center justify-center tabular-nums ${
                      broken
                        ? 'bg-[#2e2418] border-[#d99b38] text-[#ffe278]'
                        : current
                          ? 'bg-[#1f3632] border-[#66f7c6] text-[#d6fff0]'
                          : read
                            ? 'bg-[#25313d] border-[#5b718a] text-[#cfe0f2]'
                            : 'bg-[#12171e] border-[#262f3b] text-[#5e6e80]'
                    }`}
                  >
                    {entry.roman}
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* FOOTER HINT */}
        <div className="pt-1.5 border-t border-[#34404f] text-[10px] sm:text-[11px] leading-snug text-[#a5b9cf] shrink-0">
          {brokenCount >= PRIMORDIAL_STONE_COUNT ? (
            <span className="text-[#ffe278] font-bold">
              Las 16 Rocas Primogénitas han caído. Has obtenido el Báculo del Inframundo.
            </span>
          ) : isThisBroken ? (
            <span>Esta estela ya fue quebrada. Busca las rocas restantes por los ocho biomas.</span>
          ) : (
            <span>
              Su estructura milenaria resiste el desgaste común, pero los golpes constantes de un pico pueden revelar su vitalidad oculta y derribarla.
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
