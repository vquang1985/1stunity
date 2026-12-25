import React, { useRef } from 'react';
import { motion } from 'framer-motion';
import { ELEMENT_META } from '../../core/elementChart';
import type { Coord, TileData } from '../../core/types';

interface TileCellProps {
  tile: TileData;
  isSelected: boolean;
  isHighlighted: boolean;
  isInvalidSwap: boolean;
  disabled: boolean;
  onSelect: (coord: Coord) => void;
  onSwipe: (from: Coord, to: Coord) => void;
}

export const TileCell: React.FC<TileCellProps> = ({
  tile,
  isSelected,
  isHighlighted,
  isInvalidSwap,
  disabled,
  onSelect,
  onSwipe,
}) => {
  const startRef = useRef<{ x: number; y: number } | null>(null);
  const swipedRef = useRef(false);

  const fogged = tile.obstacle === 'Fog';
  const meta = ELEMENT_META[tile.gem];

  const handlePointerDown = (e: React.PointerEvent) => {
    if (disabled) return;
    startRef.current = { x: e.clientX, y: e.clientY };
    swipedRef.current = false;
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (disabled || !startRef.current || swipedRef.current) return;
    const dx = e.clientX - startRef.current.x;
    const dy = e.clientY - startRef.current.y;
    if (Math.hypot(dx, dy) < 20) return;

    swipedRef.current = true;
    const target: Coord =
      Math.abs(dx) > Math.abs(dy)
        ? { row: tile.row, col: tile.col + (dx > 0 ? 1 : -1) }
        : { row: tile.row + (dy > 0 ? 1 : -1), col: tile.col };
    onSwipe({ row: tile.row, col: tile.col }, target);
  };

  const handlePointerUp = () => {
    if (disabled) return;
    if (!swipedRef.current) {
      onSelect({ row: tile.row, col: tile.col });
    }
    startRef.current = null;
  };

  let specialBadge = '';
  if (!fogged) {
    if (tile.special === 'LineH') specialBadge = '↔';
    else if (tile.special === 'LineV') specialBadge = '↕';
    else if (tile.special === 'Bomb3x3') specialBadge = '💥';
    else if (tile.special === 'Rainbow') specialBadge = '★';
  }

  return (
    <div
      data-testid={`tile-${tile.row}-${tile.col}`}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      className={`relative aspect-square select-none touch-none rounded-lg bg-slate-900/90 p-0.5 border transition-colors ${
        isInvalidSwap
          ? 'border-red-400 ring-2 ring-red-500/80 z-20'
          : isSelected
          ? 'border-amber-300 ring-2 ring-amber-400/90 shadow-lg shadow-amber-400/40 z-10'
          : isHighlighted
          ? 'border-emerald-300 ring-2 ring-emerald-400 animate-pulse z-10'
          : 'border-slate-700/70'
      } ${disabled ? 'cursor-default' : 'cursor-pointer'}`}
    >
      {tile.gem !== 'None' && (
        <motion.div
          layoutId={tile.id}
          animate={
            isInvalidSwap
              ? { x: [0, -5, 5, -4, 4, 0], scale: 1 }
              : isSelected
              ? { scale: 1.15, rotate: [0, -5, 5, 0] }
              : { scale: 1, x: 0, rotate: 0 }
          }
          whileTap={disabled ? undefined : { scale: 0.9 }}
          transition={{ type: 'spring', stiffness: 520, damping: 26 }}
          className={`relative overflow-hidden w-full h-full flex items-center justify-center border shadow-inner ${
            tile.special === 'Rainbow'
              ? 'rounded-full bg-gradient-to-br from-amber-300 via-fuchsia-500 to-cyan-400 border-2 border-white shadow-[0_0_12px_rgba(232,121,249,0.9)]'
              : tile.special === 'Bomb3x3'
              ? `rounded-xl bg-gradient-to-br ${meta.bg} border-2 border-amber-200 ring-2 ring-amber-400/80 shadow-[0_0_12px_rgba(251,191,36,0.85)] animate-pulse`
              : fogged
              ? 'rounded-full bg-gradient-to-br from-slate-500 to-slate-700 border-slate-400'
              : `rounded-full bg-gradient-to-br ${meta.bg} ${meta.border} ${meta.glow}`
          }`}
        >
          {/* Candy Crush Glossy Jewel Specular Highlight */}
          {!fogged && (
            <div className="pointer-events-none absolute top-0.5 left-1.5 w-3.5 h-1.5 rounded-full bg-white/45 rotate-[-18deg]" />
          )}

          {/* Striped Horizontal Candy Overlay */}
          {!fogged && tile.special === 'LineH' && (
            <div
              className="pointer-events-none absolute inset-0 opacity-65"
              style={{
                backgroundImage:
                  'repeating-linear-gradient(0deg, rgba(255,255,255,0.85) 0px, rgba(255,255,255,0.85) 3px, transparent 3px, transparent 8px)',
              }}
            />
          )}

          {/* Striped Vertical Candy Overlay */}
          {!fogged && tile.special === 'LineV' && (
            <div
              className="pointer-events-none absolute inset-0 opacity-65"
              style={{
                backgroundImage:
                  'repeating-linear-gradient(90deg, rgba(255,255,255,0.85) 0px, rgba(255,255,255,0.85) 3px, transparent 3px, transparent 8px)',
              }}
            />
          )}

          {/* Spinning Color Bomb Ring */}
          {!fogged && tile.special === 'Rainbow' && (
            <div className="pointer-events-none absolute inset-0.5 rounded-full border-2 border-dashed border-white/90 animate-spin" />
          )}

          <span className="relative z-10 text-sm font-black text-white drop-shadow-[0_1px_3px_rgba(0,0,0,0.95)] leading-none">
            {fogged ? '?' : specialBadge || meta.symbol}
          </span>
        </motion.div>
      )}

      {/* Obstacle Overlays */}
      {tile.obstacle === 'WoodCrate' && (
        <div className="absolute inset-0.5 rounded-md bg-amber-900/95 border-2 border-amber-600 flex items-center justify-center text-[10px] font-bold text-amber-100">
          GỖ {tile.obstacleHp}
        </div>
      )}
      {tile.obstacle === 'CrackedEarth' && (
        <div className="absolute inset-0.5 rounded-md bg-stone-800/80 border-2 border-red-500/80 flex items-center justify-center text-[9px] font-bold text-red-200">
          KHÓA
        </div>
      )}
      {tile.obstacle === 'Fog' && (
        <div className="absolute inset-0.5 rounded-md bg-slate-300/45 border border-slate-200/70 backdrop-blur-[1px] flex items-end justify-end p-0.5 pointer-events-none">
          <span className="text-[8px] font-bold text-slate-900 bg-white/75 rounded px-0.5">MÙ</span>
        </div>
      )}
      {tile.obstacle === 'Ice' && (
        <div className="absolute inset-0.5 rounded-md bg-cyan-300/45 border-2 border-cyan-200 flex items-end justify-center pb-0.5 pointer-events-none">
          <span className="text-[8px] font-extrabold text-cyan-950 bg-cyan-100/85 rounded px-1">BĂNG</span>
        </div>
      )}
      {tile.obstacle === 'CountdownBarrel' && (
        <div className="absolute inset-0.5 rounded-md bg-red-600/45 border-2 border-orange-300 animate-pulse flex items-end justify-center pb-0.5 pointer-events-none">
          <span className="text-[9px] font-black text-white bg-red-700/95 rounded px-1">
            🛢{tile.countdown}
          </span>
        </div>
      )}
    </div>
  );
};
