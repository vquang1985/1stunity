import React, { useRef } from 'react';
import { motion } from 'framer-motion';
import type { Coord, TileData } from '../../core/types';
import { GemJewel } from './GemJewel';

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

  const handlePointerDown = (e: React.PointerEvent) => {
    if (disabled) return;
    startRef.current = { x: e.clientX, y: e.clientY };
    swipedRef.current = false;
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (disabled || !startRef.current || swipedRef.current) return;
    const dx = e.clientX - startRef.current.x;
    const dy = e.clientY - startRef.current.y;
    if (Math.hypot(dx, dy) < 18) return;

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

  const sheenDelay = `${((tile.row * 7 + tile.col) * 0.47) % 6.4}s`;

  return (
    <div
      data-testid={`tile-${tile.row}-${tile.col}`}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      className={`relative aspect-square select-none touch-none rounded-xl bg-gradient-to-b from-white/[0.08] via-slate-900/75 to-slate-950/90 p-0.5 border shadow-[inset_0_1px_1px_rgba(255,255,255,0.16),inset_0_-2px_5px_rgba(0,0,0,0.65)] backdrop-blur-[2px] transition-colors ${
        isInvalidSwap
          ? 'border-red-400 ring-2 ring-red-500/80 z-20'
          : isSelected
          ? 'border-amber-300 ring-2 ring-amber-400/95 shadow-[0_0_16px_rgba(251,191,36,0.65)] z-10'
          : isHighlighted
          ? 'border-emerald-300 ring-2 ring-emerald-400 animate-pulse z-10'
          : 'border-white/15'
      } ${disabled ? 'cursor-default' : 'cursor-pointer'}`}
    >
      {tile.gem !== 'None' && (
        <motion.div
          key={tile.id}
          layout
          layoutId={tile.id}
          initial={{ y: -24, scale: 0.68, opacity: 0 }}
          animate={{
            y: 0,
            opacity: 1,
            scale: isSelected ? 1.14 : 1,
            rotate: isSelected ? [0, -5, 5, 0] : 0,
          }}
          whileTap={disabled ? undefined : { scale: 0.9 }}
          transition={{
            layout: { type: 'spring', stiffness: 250, damping: 23, mass: 0.95 },
            y: { type: 'spring', stiffness: 260, damping: 22 },
            scale: { type: 'spring', stiffness: 360, damping: 22 },
            opacity: { duration: 0.16 },
          }}
          className={`relative overflow-hidden rounded-xl w-full h-full flex items-center justify-center p-0.5 ${
            tile.special === 'Rainbow' ? 'animate-[spin_8s_linear_infinite]' : ''
          } ${tile.special === 'Bomb3x3' ? 'animate-pulse' : ''}`}
        >
          <GemJewel element={tile.gem} special={tile.special} fogged={fogged} />

          {/* Periodic Liquid-Glass Specular Glint Sweep */}
          {!fogged && (
            <div
              style={{ animationDelay: sheenDelay }}
              className="pointer-events-none absolute inset-y-0 -left-1/2 w-1/2 liquid-sheen-sweep bg-gradient-to-r from-transparent via-white/75 to-transparent"
            />
          )}
        </motion.div>
      )}

      {/* Obstacle Overlays */}
      {tile.obstacle === 'WoodCrate' && (
        <div className="absolute inset-0.5 rounded-lg bg-gradient-to-b from-amber-700 to-amber-950 border-2 border-amber-500 shadow-inner flex items-center justify-center text-[10px] font-black text-amber-100">
          GỖ {tile.obstacleHp}
        </div>
      )}
      {tile.obstacle === 'CrackedEarth' && (
        <div className="absolute inset-0.5 rounded-lg bg-stone-900/85 border-2 border-red-500/85 flex items-center justify-center text-[9px] font-black text-red-200">
          KHÓA
        </div>
      )}
      {tile.obstacle === 'Fog' && (
        <div className="absolute inset-0.5 rounded-lg bg-slate-300/40 border border-slate-200/70 backdrop-blur-[1px] flex items-end justify-end p-0.5 pointer-events-none">
          <span className="text-[8px] font-black text-slate-900 bg-white/85 rounded px-0.5">MÙ</span>
        </div>
      )}
      {tile.obstacle === 'Ice' && (
        <div className="absolute inset-0.5 rounded-lg bg-cyan-300/40 border-2 border-cyan-200 shadow-[inset_0_0_8px_rgba(165,243,252,0.8)] flex items-end justify-center pb-0.5 pointer-events-none">
          <span className="text-[8px] font-extrabold text-cyan-950 bg-cyan-100/90 rounded px-1">BĂNG</span>
        </div>
      )}
      {tile.obstacle === 'CountdownBarrel' && (
        <div className="absolute inset-0.5 rounded-lg bg-red-600/40 border-2 border-orange-300 animate-pulse flex items-end justify-center pb-0.5 pointer-events-none">
          <span className="text-[9px] font-black text-white bg-red-700/95 rounded px-1">
            🛢{tile.countdown}
          </span>
        </div>
      )}
    </div>
  );
};
