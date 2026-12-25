import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ELEMENT_META } from '../../core/elementChart';
import type { EnemyRuntimeState, FloatingDamage } from '../../core/types';
import { HeroAvatar, resolveEnemyVisual } from '../common/HeroAvatar';

interface EnemyRowProps {
  enemies: EnemyRuntimeState[];
  floatingDamages: FloatingDamage[];
}

export const EnemyRow: React.FC<EnemyRowProps> = ({ enemies, floatingDamages }) => {
  return (
    <div className="flex items-center justify-center gap-2 w-full py-1">
      {enemies.map((enemy) => {
        const hpPct = Math.max(0, Math.min(100, (enemy.currentHp / enemy.config.maxHp) * 100));
        const meta = ELEMENT_META[enemy.config.element];
        const enemyFloats = floatingDamages.filter((f) => f.targetEnemyId === enemy.config.id);
        const dead = enemy.currentHp <= 0;

        return (
          <div
            key={enemy.config.id}
            className={`relative flex-1 max-w-[300px] rounded-xl border p-2 shadow-lg transition-opacity ${
              dead
                ? 'opacity-40 bg-slate-900 border-slate-700'
                : 'bg-gradient-to-b from-slate-900/95 to-slate-950/95 border-amber-500/40'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <HeroAvatar
                  visual={resolveEnemyVisual(enemy.config.id)}
                  rarity={enemy.config.isBoss ? 5 : 4}
                  element={enemy.config.element}
                  size="sm"
                  showBadges
                />
                <div className="min-w-0">
                  <div className="flex items-center gap-1">
                    {enemy.config.isBoss && (
                      <span className="text-[9px] font-black bg-red-600 text-white px-1 rounded">BOSS</span>
                    )}
                    <span className="text-sm font-bold text-amber-100 truncate">{enemy.config.name}</span>
                  </div>
                  <div className="text-[10px] text-slate-300 truncate">{enemy.config.title}</div>
                </div>
              </div>

              <div className="text-right shrink-0">
                <div className="text-[10px] font-bold text-amber-300">
                  {dead ? 'ĐÃ HẠ' : `Đánh: ${enemy.turnsUntilAttack} lượt`}
                </div>
                <div className="text-[10px] text-slate-300">
                  {enemy.burnTurns > 0 && <span className="text-orange-400 mr-1">🔥{enemy.burnTurns}</span>}
                  {enemy.charmTurns > 0 && <span className="text-pink-300">💫Mê</span>}
                </div>
              </div>
            </div>

            <div className="mt-2 h-3 w-full rounded-full bg-slate-800 overflow-hidden border border-slate-700">
              <div
                className="h-full bg-gradient-to-r from-red-600 to-rose-400 transition-all duration-300"
                style={{ width: `${hpPct}%` }}
              />
            </div>
            <div className="mt-0.5 flex justify-between text-[10px] text-slate-300 font-semibold">
              <span>Hệ {meta.label}</span>
              <span>
                HP {enemy.currentHp} / {enemy.config.maxHp}
              </span>
            </div>

            <AnimatePresence>
              {enemyFloats.map((fd, idx) => (
                <motion.div
                  key={fd.id}
                  initial={{ opacity: 1, y: 0, scale: 0.9 }}
                  animate={{ opacity: 0, y: -34 - idx * 14, scale: 1.15 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.75 }}
                  className={`pointer-events-none absolute left-1/2 -translate-x-1/2 top-0 text-sm font-black drop-shadow-[0_2px_3px_rgba(0,0,0,0.95)] whitespace-nowrap ${fd.color}`}
                >
                  {fd.text}
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        );
      })}
    </div>
  );
};
