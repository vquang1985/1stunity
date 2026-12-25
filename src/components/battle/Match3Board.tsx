import React, { useState } from 'react';
import { AnimatePresence, LayoutGroup, motion } from 'framer-motion';
import { BOARD_SIZE, isInBounds, isTileSwappable } from '../../core/boardEngine';
import type { Coord, ElementType, TileData } from '../../core/types';
import type { BoardBurstEffect, CandyBurstKind } from '../../store/useGameStore';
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

function getCandyCallout(kind: CandyBurstKind): { text: string; grad: string } | null {
  switch (kind) {
    case 'megaCombo':
      return { text: '🔥 ĐẠI TRẬN PHÁP! (SUGAR CRUSH!)', grad: 'from-red-600 via-amber-500 to-yellow-300 border-white' };
    case 'rainbow':
      return { text: '🌈 KỲ NGỌC THIÊN LÔI! (COLOR BOMB)', grad: 'from-fuchsia-600 via-amber-400 to-cyan-400 border-white' };
    case 'bomb':
      return { text: '💥 BẠO PHÁ! (DIVINE)', grad: 'from-orange-600 via-red-500 to-amber-400 border-amber-100' };
    case 'lineH':
    case 'lineV':
      return { text: '✨ TUYỆT ĐỈNH! (TASTY x4)', grad: 'from-sky-500 via-indigo-500 to-amber-400 border-sky-100' };
    default:
      return null;
  }
}

function getComboPraise(combo: number): string {
  if (combo >= 5) return `VÔ SONG THIÊN HẠ! x${combo}`;
  if (combo === 4) return `THẦN THÁNH! x${combo}`;
  if (combo === 3) return `BÙNG NỔ! x${combo}`;
  return `NGỌT NGÀO! x${combo}`;
}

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
        latestBurst?.tier === 5 ? 'animate-screen-shake ring-2 ring-amber-400/90' : ''
      }`}
    >
      <LayoutGroup id="match3-board">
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
      </LayoutGroup>

      {/* Candy Crush Style Special Explosion VFX Layer */}
      <AnimatePresence>
        {boardEffects.map((burst) => {
          const color = ELEMENT_HEX[burst.element] ?? '#fbbf24';
          const origin = burst.originCell ?? { row: 3, col: 3 };
          const oxPct = ((origin.col + 0.5) / BOARD_SIZE) * 100;
          const oyPct = ((origin.row + 0.5) / BOARD_SIZE) * 100;
          const shardCount = burst.tier === 5 ? 24 : burst.tier === 4 ? 14 : 8;
          const callout = getCandyCallout(burst.kind);

          return (
            <div key={burst.id} className="pointer-events-none absolute inset-0 z-20 overflow-hidden">
              {/* 1. Per-Cell Candy Pop Glow */}
              {burst.cells.slice(0, 28).map((cell, idx) => {
                const leftPct = ((cell.col + 0.5) / BOARD_SIZE) * 100;
                const topPct = ((cell.row + 0.5) / BOARD_SIZE) * 100;
                return (
                  <motion.div
                    key={`${burst.id}-c-${idx}`}
                    initial={{ scale: 0.3, opacity: 1 }}
                    animate={{ scale: burst.tier === 5 ? 2.4 : burst.tier === 4 ? 1.85 : 1.35, opacity: 0 }}
                    transition={{ duration: burst.tier === 5 ? 0.48 : 0.3 }}
                    style={{
                      left: `${leftPct}%`,
                      top: `${topPct}%`,
                      background: `radial-gradient(circle, #ffffff 0%, ${color} 55%, transparent 100%)`,
                    }}
                    className="absolute -translate-x-1/2 -translate-y-1/2 w-12 h-12 rounded-full"
                  />
                );
              })}

              {/* 2. Striped Candy Dual Energy Rockets + Blazing Laser Beam (LineH / LineV / MegaCombo) */}
              {(burst.kind === 'lineH' || burst.kind === 'megaCombo') && (
                <>
                  <motion.div
                    initial={{ scaleY: 1.8, opacity: 1 }}
                    animate={{ scaleY: 0.1, opacity: 0 }}
                    transition={{ duration: 0.38 }}
                    style={{
                      top: `${oyPct}%`,
                      background: `linear-gradient(90deg, transparent, ${color}, #ffffff, ${color}, transparent)`,
                    }}
                    className={`absolute inset-x-0 -translate-y-1/2 blur-[1px] ${
                      burst.kind === 'megaCombo' ? 'h-20' : 'h-6'
                    }`}
                  />
                  {/* Twin Horizontal Rockets shooting left & right */}
                  <motion.div
                    initial={{ left: `${oxPct}%`, opacity: 1, scale: 1 }}
                    animate={{ left: '-10%', opacity: 0, scale: 1.4 }}
                    transition={{ duration: 0.32, ease: 'easeOut' }}
                    style={{ top: `${oyPct}%`, backgroundColor: '#ffffff', boxShadow: `0 0 18px 6px ${color}` }}
                    className="absolute -translate-y-1/2 w-8 h-3 rounded-full"
                  />
                  <motion.div
                    initial={{ left: `${oxPct}%`, opacity: 1, scale: 1 }}
                    animate={{ left: '110%', opacity: 0, scale: 1.4 }}
                    transition={{ duration: 0.32, ease: 'easeOut' }}
                    style={{ top: `${oyPct}%`, backgroundColor: '#ffffff', boxShadow: `0 0 18px 6px ${color}` }}
                    className="absolute -translate-y-1/2 w-8 h-3 rounded-full"
                  />
                </>
              )}

              {(burst.kind === 'lineV' || burst.kind === 'megaCombo') && (
                <>
                  <motion.div
                    initial={{ scaleX: 1.8, opacity: 1 }}
                    animate={{ scaleX: 0.1, opacity: 0 }}
                    transition={{ duration: 0.38 }}
                    style={{
                      left: `${oxPct}%`,
                      background: `linear-gradient(180deg, transparent, ${color}, #ffffff, ${color}, transparent)`,
                    }}
                    className={`absolute inset-y-0 -translate-x-1/2 blur-[1px] ${
                      burst.kind === 'megaCombo' ? 'w-20' : 'w-6'
                    }`}
                  />
                  <motion.div
                    initial={{ top: `${oyPct}%`, opacity: 1, scale: 1 }}
                    animate={{ top: '-10%', opacity: 0, scale: 1.4 }}
                    transition={{ duration: 0.32, ease: 'easeOut' }}
                    style={{ left: `${oxPct}%`, backgroundColor: '#ffffff', boxShadow: `0 0 18px 6px ${color}` }}
                    className="absolute -translate-x-1/2 w-3 h-8 rounded-full"
                  />
                  <motion.div
                    initial={{ top: `${oyPct}%`, opacity: 1, scale: 1 }}
                    animate={{ top: '110%', opacity: 0, scale: 1.4 }}
                    transition={{ duration: 0.32, ease: 'easeOut' }}
                    style={{ left: `${oxPct}%`, backgroundColor: '#ffffff', boxShadow: `0 0 18px 6px ${color}` }}
                    className="absolute -translate-x-1/2 w-3 h-8 rounded-full"
                  />
                </>
              )}

              {/* 3. Wrapped Candy Double-Detonation Dome (Bomb3x3 & MegaCombo) */}
              {(burst.kind === 'bomb' || burst.kind === 'megaCombo') && (
                <>
                  <motion.div
                    initial={{ scale: 0.25, opacity: 0.95 }}
                    animate={{ scale: burst.kind === 'megaCombo' ? 4.8 : 3.2, opacity: 0 }}
                    transition={{ duration: 0.48 }}
                    style={{
                      left: `${oxPct}%`,
                      top: `${oyPct}%`,
                      background: `radial-gradient(circle, #ffffff 0%, #fde047 35%, ${color} 68%, transparent 100%)`,
                    }}
                    className="absolute -translate-x-1/2 -translate-y-1/2 w-28 h-28 rounded-full"
                  />
                  <motion.div
                    initial={{ scale: 0.2, opacity: 1 }}
                    animate={{ scale: 3.8, opacity: 0 }}
                    transition={{ duration: 0.42, delay: 0.08 }}
                    style={{ left: `${oxPct}%`, top: `${oyPct}%`, borderColor: '#fde047' }}
                    className="absolute -translate-x-1/2 -translate-y-1/2 w-24 h-24 rounded-full border-4 shadow-[0_0_26px_rgba(251,191,36,0.95)]"
                  />
                </>
              )}

              {/* 4. Color Bomb (Rainbow) Chain Lightning Zaps to Every Cleared Tile! */}
              {(burst.kind === 'rainbow' || burst.kind === 'megaCombo') && (
                <svg
                  viewBox="0 0 100 100"
                  preserveAspectRatio="none"
                  className="absolute inset-0 w-full h-full"
                >
                  {burst.cells.slice(0, 18).map((cell, idx) => {
                    const tx = ((cell.col + 0.5) / BOARD_SIZE) * 100;
                    const ty = ((cell.row + 0.5) / BOARD_SIZE) * 100;
                    const mx = (oxPct + tx) / 2 + (idx % 2 === 0 ? 4 : -4);
                    const my = (oyPct + ty) / 2 + (idx % 3 === 0 ? -4 : 4);
                    return (
                      <motion.path
                        key={`${burst.id}-bolt-${idx}`}
                        d={`M ${oxPct} ${oyPct} L ${mx} ${my} L ${tx} ${ty}`}
                        fill="none"
                        stroke={idx % 2 === 0 ? '#ffffff' : color}
                        strokeLinecap="round"
                        initial={{ opacity: 0, strokeWidth: 0.4 }}
                        animate={{
                          opacity: [0, 1, 0.9, 0],
                          strokeWidth: burst.kind === 'megaCombo' ? [0.6, 2.4, 1.4, 0.2] : [0.4, 1.8, 1.0, 0.2],
                        }}
                        transition={{ duration: 0.44 }}
                      />
                    );
                  })}
                </svg>
              )}

              {/* 5. Tier 5 Full-Board Screen Flash */}
              {burst.tier === 5 && (
                <motion.div
                  initial={{ opacity: 0.55 }}
                  animate={{ opacity: 0 }}
                  transition={{ duration: 0.45 }}
                  className="absolute inset-0 bg-gradient-to-tr from-amber-300/60 via-white/75 to-fuchsia-400/55"
                />
              )}

              {/* 6. Spinning Candy-Crystal Shards with Gravity Arc */}
              {Array.from({ length: shardCount }, (_, i) => {
                const angle = (i / shardCount) * Math.PI * 2 + (i % 3) * 0.2;
                const dist = burst.tier === 5 ? 128 : burst.tier === 4 ? 86 : 48;
                const tx = Math.cos(angle) * dist;
                const ty = Math.sin(angle) * dist + 18; // gravity pull
                return (
                  <motion.div
                    key={`${burst.id}-shard-${i}`}
                    initial={{ x: 0, y: 0, scale: 1.25, rotate: 0, opacity: 1 }}
                    animate={{ x: tx, y: ty, scale: 0.2, rotate: (i % 2 === 0 ? 1 : -1) * 260, opacity: 0 }}
                    transition={{ duration: burst.tier === 5 ? 0.5 : 0.34, ease: 'easeOut' }}
                    style={{
                      left: `${oxPct}%`,
                      top: `${oyPct}%`,
                      backgroundColor: i % 3 === 0 ? '#ffffff' : i % 3 === 1 ? '#fde047' : color,
                    }}
                    className={`absolute rotate-45 shadow ${
                      burst.tier === 5 ? 'w-3 h-3 rounded-sm' : 'w-2 h-2 rounded-[2px]'
                    }`}
                  />
                );
              })}

              {/* 7. Dramatic Candy Crush Callout Banner */}
              {callout && (
                <motion.div
                  initial={{ scale: 0.45, opacity: 0, y: 18, rotate: -4 }}
                  animate={{ scale: 1.12, opacity: 1, y: 0, rotate: 0 }}
                  exit={{ scale: 1.3, opacity: 0, y: -18 }}
                  transition={{ type: 'spring', stiffness: 420, damping: 20 }}
                  className="absolute inset-x-0 top-1/4 flex justify-center px-2"
                >
                  <div
                    className={`rounded-full bg-gradient-to-r ${callout.grad} px-4 py-1 text-xs font-black tracking-wider text-white shadow-2xl border-2 drop-shadow`}
                  >
                    {callout.text}
                  </div>
                </motion.div>
              )}
            </div>
          );
        })}
      </AnimatePresence>

      {/* Candy Crush Combo Praise Banner */}
      <AnimatePresence>
        {comboCount >= 2 && (
          <motion.div
            key={`combo-${comboCount}`}
            initial={{ scale: 0.55, opacity: 0, y: 12 }}
            animate={{ scale: 1.1, opacity: 1, y: 0 }}
            exit={{ scale: 1.25, opacity: 0, y: -12 }}
            className="pointer-events-none absolute inset-x-0 bottom-1/4 flex justify-center z-30"
          >
            <div className="rounded-full bg-gradient-to-r from-amber-500 via-orange-500 to-red-600 px-4 py-1 text-sm font-black tracking-wider text-white shadow-lg border-2 border-amber-200">
              {getComboPraise(comboCount)}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
