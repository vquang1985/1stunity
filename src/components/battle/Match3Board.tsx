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

const PRISM_COLORS = ['#fb923c', '#34d399', '#38bdf8', '#fde047', '#c084fc', '#f472b6'];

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
      className={`relative w-full overflow-hidden rounded-2xl bg-gradient-to-b from-slate-900/80 via-slate-950/90 to-black/95 backdrop-blur-md border border-amber-400/40 p-1.5 shadow-[0_12px_32px_rgba(0,0,0,0.72),inset_0_1px_1px_rgba(255,255,255,0.2)] ${
        latestBurst?.tier === 5 ? 'animate-screen-shake ring-2 ring-amber-300/95' : ''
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

      {/* Candy Crush Grade Explosion VFX Layer */}
      <AnimatePresence>
        {boardEffects.map((burst) => {
          const color = ELEMENT_HEX[burst.element] ?? '#fbbf24';
          const origin = burst.originCell ?? { row: 3, col: 3 };
          const oxPct = ((origin.col + 0.5) / BOARD_SIZE) * 100;
          const oyPct = ((origin.row + 0.5) / BOARD_SIZE) * 100;
          const dropletCount = burst.tier === 5 ? 26 : burst.tier === 4 ? 16 : 10;
          const callout = getCandyCallout(burst.kind);

          return (
            <div key={burst.id} className="pointer-events-none absolute inset-0 z-20 overflow-hidden">
              {/* 1. Per-Cell Candy Crush Starburst + Liquid-Glass Ripple Ring + ✦ Sparkles */}
              {burst.cells.slice(0, 24).map((cell, idx) => {
                const leftPct = ((cell.col + 0.5) / BOARD_SIZE) * 100;
                const topPct = ((cell.row + 0.5) / BOARD_SIZE) * 100;
                const cellColor =
                  burst.kind === 'rainbow' || burst.kind === 'megaCombo'
                    ? PRISM_COLORS[idx % PRISM_COLORS.length]
                    : color;

                return (
                  <React.Fragment key={`${burst.id}-c-${idx}`}>
                    {/* White-hot core starburst */}
                    <motion.div
                      initial={{ scale: 0.25, opacity: 1 }}
                      animate={{ scale: burst.tier === 5 ? 2.4 : burst.tier === 4 ? 1.9 : 1.45, opacity: 0 }}
                      transition={{ duration: burst.tier === 5 ? 0.44 : 0.3, ease: 'easeOut' }}
                      style={{
                        left: `${leftPct}%`,
                        top: `${topPct}%`,
                        background: `radial-gradient(circle, #ffffff 0%, ${cellColor} 50%, transparent 100%)`,
                      }}
                      className="absolute -translate-x-1/2 -translate-y-1/2 w-12 h-12 rounded-full"
                    />
                    {/* Liquid-glass expanding pop ring */}
                    <motion.div
                      initial={{ scale: 0.3, opacity: 0.95 }}
                      animate={{ scale: burst.tier >= 4 ? 1.9 : 1.45, opacity: 0 }}
                      transition={{ duration: 0.32, ease: 'easeOut' }}
                      style={{ left: `${leftPct}%`, top: `${topPct}%`, borderColor: cellColor }}
                      className="absolute -translate-x-1/2 -translate-y-1/2 w-10 h-10 rounded-full border-2 shadow-[0_0_10px_rgba(255,255,255,0.75)]"
                    />
                    {/* 4-point star sparkle popping on every cleared gem */}
                    <motion.span
                      initial={{ scale: 0.4, opacity: 1, rotate: 0 }}
                      animate={{ scale: burst.tier >= 4 ? 1.6 : 1.2, opacity: 0, rotate: 75 }}
                      transition={{ duration: 0.34, ease: 'easeOut' }}
                      style={{ left: `${leftPct}%`, top: `${topPct}%`, color: '#ffffff', textShadow: `0 0 10px ${cellColor}` }}
                      className="absolute -translate-x-1/2 -translate-y-1/2 text-base font-black leading-none"
                    >
                      ✦
                    </motion.span>
                  </React.Fragment>
                );
              })}

              {/* 2. Striped Candy Dual Plasma Rockets + Multi-Layer Laser Beam (LineH / LineV / MegaCombo) */}
              {(burst.kind === 'lineH' || burst.kind === 'megaCombo') && (
                <>
                  <motion.div
                    initial={{ scaleY: 2.0, opacity: 1 }}
                    animate={{ scaleY: 0.08, opacity: 0 }}
                    transition={{ duration: 0.38 }}
                    style={{
                      top: `${oyPct}%`,
                      background: `linear-gradient(90deg, transparent, ${color}, #ffffff, ${color}, transparent)`,
                      boxShadow: `0 0 24px 6px ${color}`,
                    }}
                    className={`absolute inset-x-0 -translate-y-1/2 ${
                      burst.kind === 'megaCombo' ? 'h-20' : 'h-6'
                    }`}
                  />
                  {/* Pure white plasma core */}
                  <motion.div
                    initial={{ scaleY: 1.5, opacity: 1 }}
                    animate={{ scaleY: 0, opacity: 0 }}
                    transition={{ duration: 0.28 }}
                    style={{ top: `${oyPct}%` }}
                    className="absolute inset-x-0 -translate-y-1/2 h-2 bg-white/95"
                  />
                  {/* Twin Comet Heads shooting left & right */}
                  <motion.div
                    initial={{ left: `${oxPct}%`, opacity: 1, scale: 1 }}
                    animate={{ left: '-12%', opacity: 0, scale: 1.5 }}
                    transition={{ duration: 0.3, ease: 'easeOut' }}
                    style={{ top: `${oyPct}%`, backgroundColor: '#ffffff', boxShadow: `0 0 22px 8px ${color}` }}
                    className="absolute -translate-y-1/2 w-10 h-3.5 rounded-full"
                  />
                  <motion.div
                    initial={{ left: `${oxPct}%`, opacity: 1, scale: 1 }}
                    animate={{ left: '112%', opacity: 0, scale: 1.5 }}
                    transition={{ duration: 0.3, ease: 'easeOut' }}
                    style={{ top: `${oyPct}%`, backgroundColor: '#ffffff', boxShadow: `0 0 22px 8px ${color}` }}
                    className="absolute -translate-y-1/2 w-10 h-3.5 rounded-full"
                  />
                </>
              )}

              {(burst.kind === 'lineV' || burst.kind === 'megaCombo') && (
                <>
                  <motion.div
                    initial={{ scaleX: 2.0, opacity: 1 }}
                    animate={{ scaleX: 0.08, opacity: 0 }}
                    transition={{ duration: 0.38 }}
                    style={{
                      left: `${oxPct}%`,
                      background: `linear-gradient(180deg, transparent, ${color}, #ffffff, ${color}, transparent)`,
                      boxShadow: `0 0 24px 6px ${color}`,
                    }}
                    className={`absolute inset-y-0 -translate-x-1/2 ${
                      burst.kind === 'megaCombo' ? 'w-20' : 'w-6'
                    }`}
                  />
                  <motion.div
                    initial={{ scaleX: 1.5, opacity: 1 }}
                    animate={{ scaleX: 0, opacity: 0 }}
                    transition={{ duration: 0.28 }}
                    style={{ left: `${oxPct}%` }}
                    className="absolute inset-y-0 -translate-x-1/2 w-2 bg-white/95"
                  />
                  <motion.div
                    initial={{ top: `${oyPct}%`, opacity: 1, scale: 1 }}
                    animate={{ top: '-12%', opacity: 0, scale: 1.5 }}
                    transition={{ duration: 0.3, ease: 'easeOut' }}
                    style={{ left: `${oxPct}%`, backgroundColor: '#ffffff', boxShadow: `0 0 22px 8px ${color}` }}
                    className="absolute -translate-x-1/2 w-3.5 h-10 rounded-full"
                  />
                  <motion.div
                    initial={{ top: `${oyPct}%`, opacity: 1, scale: 1 }}
                    animate={{ top: '112%', opacity: 0, scale: 1.5 }}
                    transition={{ duration: 0.3, ease: 'easeOut' }}
                    style={{ left: `${oxPct}%`, backgroundColor: '#ffffff', boxShadow: `0 0 22px 8px ${color}` }}
                    className="absolute -translate-x-1/2 w-3.5 h-10 rounded-full"
                  />
                </>
              )}

              {/* 3. Wrapped Candy 2-Wave Concussion Blast (Bomb3x3 & MegaCombo) */}
              {(burst.kind === 'bomb' || burst.kind === 'megaCombo') && (
                <>
                  <motion.div
                    initial={{ scale: 0.2, opacity: 1 }}
                    animate={{ scale: burst.kind === 'megaCombo' ? 5.0 : 3.4, opacity: 0 }}
                    transition={{ duration: 0.42 }}
                    style={{
                      left: `${oxPct}%`,
                      top: `${oyPct}%`,
                      background: `radial-gradient(circle, #ffffff 0%, #fde047 32%, ${color} 68%, transparent 100%)`,
                    }}
                    className="absolute -translate-x-1/2 -translate-y-1/2 w-28 h-28 rounded-full"
                  />
                  {/* Wave 1 shockwave */}
                  <motion.div
                    initial={{ scale: 0.2, opacity: 1 }}
                    animate={{ scale: 3.6, opacity: 0 }}
                    transition={{ duration: 0.36 }}
                    style={{ left: `${oxPct}%`, top: `${oyPct}%`, borderColor: '#ffffff' }}
                    className="absolute -translate-x-1/2 -translate-y-1/2 w-24 h-24 rounded-full border-4 shadow-[0_0_28px_rgba(251,191,36,0.95)]"
                  />
                  {/* Wave 2 delayed concussion ring */}
                  <motion.div
                    initial={{ scale: 0.3, opacity: 0.95 }}
                    animate={{ scale: 4.5, opacity: 0 }}
                    transition={{ duration: 0.42, delay: 0.11 }}
                    style={{ left: `${oxPct}%`, top: `${oyPct}%`, borderColor: color }}
                    className="absolute -translate-x-1/2 -translate-y-1/2 w-24 h-24 rounded-full border-[5px]"
                  />
                </>
              )}

              {/* 4. Color Bomb (Rainbow) Central Prism Vortex + Dual-Layer Electric Lightning Web */}
              {(burst.kind === 'rainbow' || burst.kind === 'megaCombo') && (
                <>
                  <motion.div
                    initial={{ scale: 0.3, rotate: 0, opacity: 1 }}
                    animate={{ scale: 2.6, rotate: 180, opacity: 0 }}
                    transition={{ duration: 0.46 }}
                    style={{
                      left: `${oxPct}%`,
                      top: `${oyPct}%`,
                      background: 'conic-gradient(from 0deg, #fb923c, #fde047, #34d399, #38bdf8, #c084fc, #f472b6, #fb923c)',
                    }}
                    className="absolute -translate-x-1/2 -translate-y-1/2 w-20 h-20 rounded-full blur-[2px]"
                  />
                  <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 w-full h-full">
                    {burst.cells.slice(0, 18).map((cell, idx) => {
                      const tx = ((cell.col + 0.5) / BOARD_SIZE) * 100;
                      const ty = ((cell.row + 0.5) / BOARD_SIZE) * 100;
                      const m1x = oxPct + (tx - oxPct) * 0.35 + (idx % 2 === 0 ? 4.5 : -4.5);
                      const m1y = oyPct + (ty - oyPct) * 0.35 + (idx % 3 === 0 ? -4 : 4);
                      const m2x = oxPct + (tx - oxPct) * 0.7 + (idx % 2 === 0 ? -3.5 : 3.5);
                      const m2y = oyPct + (ty - oyPct) * 0.7 + (idx % 3 === 0 ? 3.5 : -3.5);
                      const d = `M ${oxPct} ${oyPct} L ${m1x} ${m1y} L ${m2x} ${m2y} L ${tx} ${ty}`;
                      const boltColor = PRISM_COLORS[idx % PRISM_COLORS.length];

                      return (
                        <g key={`${burst.id}-bolt-${idx}`}>
                          {/* Outer colored neon glow */}
                          <motion.path
                            d={d}
                            fill="none"
                            stroke={boltColor}
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            initial={{ opacity: 0, strokeWidth: 1.2 }}
                            animate={{ opacity: [0, 0.9, 0.75, 0], strokeWidth: [1.2, 3.4, 2.0, 0.4] }}
                            transition={{ duration: 0.44 }}
                          />
                          {/* Crisp pure-white inner lightning core */}
                          <motion.path
                            d={d}
                            fill="none"
                            stroke="#ffffff"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            initial={{ opacity: 0, strokeWidth: 0.4 }}
                            animate={{ opacity: [0, 1, 0.95, 0], strokeWidth: [0.4, 1.3, 0.8, 0.2] }}
                            transition={{ duration: 0.44 }}
                          />
                        </g>
                      );
                    })}
                  </svg>
                </>
              )}

              {/* 5. Tier 5 Full-Board Luminous Prism Flash */}
              {burst.tier === 5 && (
                <motion.div
                  initial={{ opacity: 0.52 }}
                  animate={{ opacity: 0 }}
                  transition={{ duration: 0.44 }}
                  className="absolute inset-0 bg-gradient-to-tr from-amber-300/55 via-white/75 to-fuchsia-400/50"
                />
              )}

              {/* 6. Glossy Liquid-Candy Droplets & Spinning Crystal Shards with Gravity Arc */}
              {Array.from({ length: dropletCount }, (_, i) => {
                const angle = (i / dropletCount) * Math.PI * 2 + (i % 3) * 0.18;
                const dist = burst.tier === 5 ? 136 : burst.tier === 4 ? 92 : 54;
                const tx = Math.cos(angle) * dist;
                const ty = Math.sin(angle) * dist + 24;
                const isPrism = burst.kind === 'rainbow' || burst.kind === 'megaCombo';
                const pColor = isPrism
                  ? PRISM_COLORS[i % PRISM_COLORS.length]
                  : i % 3 === 0
                  ? '#ffffff'
                  : i % 3 === 1
                  ? '#fde047'
                  : color;

                return (
                  <motion.div
                    key={`${burst.id}-drop-${i}`}
                    initial={{ x: 0, y: 0, scale: 1.3, rotate: 0, opacity: 1 }}
                    animate={{
                      x: tx,
                      y: ty,
                      scale: 0.15,
                      rotate: (i % 2 === 0 ? 1 : -1) * 300,
                      opacity: 0,
                    }}
                    transition={{ duration: burst.tier === 5 ? 0.52 : 0.36, ease: 'easeOut' }}
                    style={{
                      left: `${oxPct}%`,
                      top: `${oyPct}%`,
                      backgroundColor: pColor,
                      boxShadow: `0 0 8px ${pColor}`,
                    }}
                    className={`absolute ${
                      i % 2 === 0 ? 'rounded-full' : 'rotate-45 rounded-[2px]'
                    } ${burst.tier === 5 ? 'w-3 h-3' : 'w-2 h-2'}`}
                  />
                );
              })}

              {/* 7. Dramatic Candy Crush Callout Banner */}
              {callout && (
                <motion.div
                  initial={{ scale: 0.4, opacity: 0, y: 20, rotate: -5 }}
                  animate={{ scale: 1.14, opacity: 1, y: 0, rotate: 0 }}
                  exit={{ scale: 1.32, opacity: 0, y: -18 }}
                  transition={{ type: 'spring', stiffness: 420, damping: 18 }}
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
