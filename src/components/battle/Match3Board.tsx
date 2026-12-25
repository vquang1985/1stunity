import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { BOARD_SIZE, isInBounds, isTileSwappable } from '../../core/boardEngine';
import type { Coord, ElementType, TileData } from '../../core/types';
import type { BoardBurstEffect } from '../../store/useGameStore';
import { TileCell } from './TileCell';

interface Match3BoardProps {
  board: TileData[][];
  disabled: boolean;
  comboCount: number;
  highlightedCoords: Coord[];
  boardEffects: BoardBurstEffect[];
  invalidSwapCoords: Coord[];
  onSwap: (a: Coord, b: Coord) => void;
}

const ELEMENT_HEX: Record<ElementType, string> = {
  Fire: '#fb923c',
  Wood: '#34d399',
  Water: '#38bdf8',
  Light: '#fde047',
  Dark: '#c084fc',
  Heart: '#f472b6',
  None: '#f8fafc',
};

export const Match3Board: React.FC<Match3BoardProps> = ({
  board,
  disabled,
  comboCount,
  highlightedCoords,
  boardEffects,
  invalidSwapCoords,
  onSwap,
}) => {
  const [selected, setSelected] = useState<Coord | null>(null);

  const handleSelect = (coord: Coord) => {
    if (disabled) return;
    const tile = board[coord.row]?.[coord.col];
    if (!tile || !isTileSwappable(tile)) {
      setSelected(null);
      return;
    }

    if (!selected) {
      setSelected(coord);
      return;
    }

    if (selected.row === coord.row && selected.col === coord.col) {
      setSelected(null);
      return;
    }

    const dist = Math.abs(selected.row - coord.row) + Math.abs(selected.col - coord.col);
    if (dist === 1) {
      const from = selected;
      setSelected(null);
      onSwap(from, coord);
    } else {
      setSelected(coord);
    }
  };

  const handleSwipe = (from: Coord, to: Coord) => {
    if (disabled || !isInBounds(to.row, to.col)) return;
    setSelected(null);
    onSwap(from, to);
  };

  const latestBurst = boardEffects[boardEffects.length - 1] ?? null;

  return (
    <div
      className={`relative w-full overflow-hidden rounded-xl bg-slate-950/90 border border-amber-500/35 p-1.5 shadow-xl ${
        latestBurst?.tier === 5 ? 'animate-screen-shake ring-2 ring-amber-400/80' : ''
      }`}
    >
      <div className="grid grid-cols-7 gap-1">
        {board.map((row) =>
          row.map((tile) => {
            const isSel = selected?.row === tile.row && selected?.col === tile.col;
            const isHi = highlightedCoords.some((c) => c.row === tile.row && c.col === tile.col);
            const isInvalid = invalidSwapCoords.some((c) => c.row === tile.row && c.col === tile.col);
            return (
              <TileCell
                key={`${tile.row}-${tile.col}`}
                tile={tile}
                isSelected={isSel}
                isHighlighted={isHi}
                isInvalidSwap={isInvalid}
                disabled={disabled}
                onSelect={handleSelect}
                onSwipe={handleSwipe}
              />
            );
          })
        )}
      </div>

      {/* Tiered Explosion VFX Layer (Tier 3 normal / Tier 4 grand / Tier 5+ mega) */}
      <AnimatePresence>
        {boardEffects.map((burst) => {
          const color = ELEMENT_HEX[burst.element] ?? '#fbbf24';
          const center = burst.cells[Math.floor(burst.cells.length / 2)] ?? { row: 3, col: 3 };
          const cxPct = ((center.col + 0.5) / BOARD_SIZE) * 100;
          const cyPct = ((center.row + 0.5) / BOARD_SIZE) * 100;
          const particleCount = burst.tier === 5 ? 18 : burst.tier === 4 ? 12 : 6;

          return (
            <div key={burst.id} className="pointer-events-none absolute inset-0 z-20 overflow-hidden">
              {/* Per-cell burst glow */}
              {burst.cells.slice(0, 20).map((cell, idx) => {
                const leftPct = ((cell.col + 0.5) / BOARD_SIZE) * 100;
                const topPct = ((cell.row + 0.5) / BOARD_SIZE) * 100;
                return (
                  <motion.div
                    key={`${burst.id}-c-${idx}`}
                    initial={{ scale: 0.35, opacity: 0.95 }}
                    animate={{ scale: burst.tier === 5 ? 2.2 : burst.tier === 4 ? 1.7 : 1.3, opacity: 0 }}
                    transition={{ duration: burst.tier === 5 ? 0.42 : 0.28 }}
                    style={{
                      left: `${leftPct}%`,
                      top: `${topPct}%`,
                      background: `radial-gradient(circle, #ffffff 0%, ${color} 55%, transparent 100%)`,
                    }}
                    className="absolute -translate-x-1/2 -translate-y-1/2 w-12 h-12 rounded-full"
                  />
                );
              })}

              {/* Tier 4+: Shockwave Ring & Energy Laser Beam */}
              {burst.tier >= 4 && (
                <>
                  <motion.div
                    initial={{ scale: 0.2, opacity: 0.95 }}
                    animate={{ scale: burst.tier === 5 ? 4.2 : 2.6, opacity: 0 }}
                    transition={{ duration: burst.tier === 5 ? 0.46 : 0.34 }}
                    style={{ left: `${cxPct}%`, top: `${cyPct}%`, borderColor: color }}
                    className="absolute -translate-x-1/2 -translate-y-1/2 w-24 h-24 rounded-full border-4 shadow-[0_0_24px_rgba(251,191,36,0.9)]"
                  />
                  {/* Horizontal Energy Beam */}
                  <motion.div
                    initial={{ scaleY: 1.4, opacity: 0.95 }}
                    animate={{ scaleY: 0.1, opacity: 0 }}
                    transition={{ duration: 0.34 }}
                    style={{
                      top: `${cyPct}%`,
                      background: `linear-gradient(90deg, transparent, ${color}, #ffffff, ${color}, transparent)`,
                    }}
                    className="absolute inset-x-0 -translate-y-1/2 h-5 blur-[1px]"
                  />
                </>
              )}

              {/* Tier 5+: Full Cross Vertical Beam + Mega Screen Flash */}
              {burst.tier === 5 && (
                <>
                  <motion.div
                    initial={{ scaleX: 1.5, opacity: 0.95 }}
                    animate={{ scaleX: 0.1, opacity: 0 }}
                    transition={{ duration: 0.42 }}
                    style={{
                      left: `${cxPct}%`,
                      background: `linear-gradient(180deg, transparent, ${color}, #ffffff, ${color}, transparent)`,
                    }}
                    className="absolute inset-y-0 -translate-x-1/2 w-6 blur-[1px]"
                  />
                  <motion.div
                    initial={{ opacity: 0.55 }}
                    animate={{ opacity: 0 }}
                    transition={{ duration: 0.42 }}
                    className="absolute inset-0 bg-gradient-to-tr from-amber-300/60 via-white/70 to-orange-400/60"
                  />
                </>
              )}

              {/* Radial Flying Sparks */}
              {Array.from({ length: particleCount }, (_, i) => {
                const angle = (i / particleCount) * Math.PI * 2;
                const dist = burst.tier === 5 ? 110 : burst.tier === 4 ? 72 : 42;
                return (
                  <motion.div
                    key={`${burst.id}-p-${i}`}
                    initial={{ x: 0, y: 0, scale: 1.2, opacity: 1 }}
                    animate={{
                      x: Math.cos(angle) * dist,
                      y: Math.sin(angle) * dist,
                      scale: 0.1,
                      opacity: 0,
                    }}
                    transition={{ duration: burst.tier === 5 ? 0.45 : 0.3, ease: 'easeOut' }}
                    style={{ left: `${cxPct}%`, top: `${cyPct}%`, backgroundColor: i % 2 === 0 ? '#ffffff' : color }}
                    className={`absolute rounded-full shadow ${burst.tier === 5 ? 'w-3 h-3' : 'w-2 h-2'}`}
                  />
                );
              })}

              {/* Tier 4 & Tier 5 Callout Banner */}
              {burst.tier >= 4 && (
                <motion.div
                  initial={{ scale: 0.5, opacity: 0, y: 14 }}
                  animate={{ scale: 1.12, opacity: 1, y: 0 }}
                  exit={{ scale: 1.25, opacity: 0, y: -16 }}
                  transition={{ duration: 0.22 }}
                  className="absolute inset-x-0 top-1/4 flex justify-center"
                >
                  <div
                    className={`rounded-full px-4 py-1 text-sm font-black tracking-wider text-white shadow-2xl border-2 ${
                      burst.tier === 5
                        ? 'bg-gradient-to-r from-red-600 via-amber-500 to-yellow-400 border-white text-base'
                        : 'bg-gradient-to-r from-sky-600 via-indigo-500 to-amber-500 border-amber-200'
                    }`}
                  >
                    {burst.isSpecialCombo
                      ? '🔥 ĐẠI TRẬN PHÁP!'
                      : burst.tier === 5
                      ? '⚡ ĐẠI BẠO NỔ! x5+'
                      : '✨ NỔ HOÀNH TRÁNG! x4'}
                  </div>
                </motion.div>
              )}
            </div>
          );
        })}
      </AnimatePresence>

      {/* Combo Counter */}
      <AnimatePresence>
        {comboCount >= 2 && (
          <motion.div
            key={`combo-${comboCount}`}
            initial={{ scale: 0.6, opacity: 0, y: 12 }}
            animate={{ scale: 1.08, opacity: 1, y: 0 }}
            exit={{ scale: 1.2, opacity: 0, y: -12 }}
            className="pointer-events-none absolute inset-x-0 bottom-1/4 flex justify-center z-30"
          >
            <div className="rounded-full bg-gradient-to-r from-amber-500 via-orange-500 to-red-600 px-4 py-1 text-sm font-black tracking-wider text-white shadow-lg border border-amber-200">
              COMBO x{comboCount}!
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
