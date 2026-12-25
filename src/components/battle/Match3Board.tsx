import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { isInBounds, isTileSwappable } from '../../core/boardEngine';
import type { Coord, TileData } from '../../core/types';
import { TileCell } from './TileCell';

interface Match3BoardProps {
  board: TileData[][];
  disabled: boolean;
  comboCount: number;
  highlightedCoords: Coord[];
  onSwap: (a: Coord, b: Coord) => void;
}

export const Match3Board: React.FC<Match3BoardProps> = ({
  board,
  disabled,
  comboCount,
  highlightedCoords,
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

  return (
    <div className="relative w-full rounded-xl bg-slate-950/90 border border-amber-500/35 p-1.5 shadow-xl">
      <div className="grid grid-cols-7 gap-1">
        {board.map((row) =>
          row.map((tile) => {
            const isSel = selected?.row === tile.row && selected?.col === tile.col;
            const isHi = highlightedCoords.some((c) => c.row === tile.row && c.col === tile.col);
            return (
              <TileCell
                key={`${tile.row}-${tile.col}`}
                tile={tile}
                isSelected={isSel}
                isHighlighted={isHi}
                disabled={disabled}
                onSelect={handleSelect}
                onSwipe={handleSwipe}
              />
            );
          })
        )}
      </div>

      <AnimatePresence>
        {comboCount >= 2 && (
          <motion.div
            key={`combo-${comboCount}`}
            initial={{ scale: 0.6, opacity: 0, y: 12 }}
            animate={{ scale: 1.08, opacity: 1, y: 0 }}
            exit={{ scale: 1.2, opacity: 0, y: -12 }}
            className="pointer-events-none absolute inset-x-0 top-1/3 flex justify-center z-20"
          >
            <div className="rounded-full bg-gradient-to-r from-amber-500 via-orange-500 to-red-600 px-4 py-1 text-base font-black tracking-wider text-white shadow-lg border border-amber-200">
              COMBO x{comboCount}!
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
