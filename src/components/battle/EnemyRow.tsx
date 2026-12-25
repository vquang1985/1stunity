import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ELEMENT_META } from '../../core/elementChart';
import type { EnemyRuntimeState, FloatingDamage } from '../../core/types';
import { HeroAvatar, resolveEnemyHeroId } from '../common/HeroAvatar';

interface EnemyRowProps {
  enemies: EnemyRuntimeState[];
  floatingDamages: FloatingDamage[];
}

export const EnemyRow: React.FC<EnemyRowProps> = ({ enemies, floatingDamages }) => {
  return (
    <div className="grid grid-cols-3 gap-1.5 w-full py-0.5">
      {enemies.map((enemy) => {
        const hpPct = Math.max(0, Math.min(100, (enemy.currentHp / enemy.config.maxHp) * 100));
        const meta = ELEMENT_META[enemy.config.element];
        const enemyFloats = floatingDamages.filter((f) => f.targetEnemyId === enemy.config.id);
        const dead = enemy.currentHp <= 0;
        const atbPct = Math.max(0, Math.min(100, Math.round(enemy.atbProgress)));
        const imminentAttack = !dead && (enemy.turnsUntilAttack <= 1 || atbPct >= 75) && enemy.charmTurns <= 0;

        return (
          <div
            key={enemy.config.id}
            data-testid={`enemy-card-${enemy.config.id}`}
            className={`relative rounded-xl border p-1.5 shadow-lg transition-all ${
              dead
                ? 'opacity-35 bg-slate-900 border-slate-800'
                : imminentAttack
                ? 'bg-gradient-to-b from-red-950/95 to-slate-950 border-red-400 ring-1 ring-red-500/80'
                : enemy.config.isBoss
                ? 'bg-gradient-to-b from-amber-950/75 to-slate-950 border-amber-400/70'
                : 'bg-gradient-to-b from-slate-900/95 to-slate-950/95 border-slate-700'
            }`}
          >
            <div className="flex items-center gap-1.5">
              <HeroAvatar
                heroId={resolveEnemyHeroId(enemy.config.id)}
                rarity={enemy.config.isBoss ? 5 : 4}
                element={enemy.config.element}
                size="xs"
                showBadges
              />
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-0.5">
                  {enemy.config.isBoss && (
                    <span className="text-[7px] font-black bg-red-600 text-white px-1 rounded shrink-0">
                      BOSS
                    </span>
                  )}
                  <span className="text-[10px] font-extrabold text-amber-100 truncate">
                    {enemy.config.name}
                  </span>
                </div>
                <div className="text-[9px] font-bold mt-0.5">
                  {dead ? (
                    <span className="text-slate-400">ĐÃ HẠ</span>
                  ) : imminentAttack ? (
                    <span className="text-red-300 animate-pulse">⚠️ SẮP ĐÁNH!</span>
                  ) : (
                    <span className="text-amber-300">Đánh: {enemy.turnsUntilAttack} lượt</span>
                  )}
                </div>
              </div>
            </div>

            <div className="mt-1.5 h-2.5 w-full rounded-full bg-slate-800 overflow-hidden border border-slate-700">
              <div
                className={`h-full transition-all duration-300 ${
                  enemy.config.isBoss
                    ? 'bg-gradient-to-r from-red-600 via-orange-500 to-amber-400'
                    : 'bg-gradient-to-r from-red-600 to-rose-400'
                }`}
                style={{ width: `${hpPct}%` }}
              />
            </div>

            {/* Real-time ATB Attack Bar */}
            {!dead && (
              <div className="mt-1 flex items-center gap-1">
                <span className="text-[8px] font-black text-amber-300 shrink-0">⏱️</span>
                <div className="flex-1 h-1.5 rounded-full bg-slate-900 overflow-hidden border border-slate-700/80">
                  <div
                    data-testid={`enemy-atb-${enemy.config.id}`}
                    className={`h-full transition-all duration-100 ${
                      atbPct >= 75
                        ? 'bg-gradient-to-r from-orange-500 to-red-500'
                        : 'bg-gradient-to-r from-amber-500 to-yellow-300'
                    }`}
                    style={{ width: `${atbPct}%` }}
                  />
                </div>
                <span className="text-[8px] font-bold text-slate-300 w-6 text-right shrink-0">
                  {atbPct}%
                </span>
              </div>
            )}

            <div className="mt-0.5 flex items-center justify-between text-[8px] text-slate-300 font-semibold">
              <span className={meta.text}>
                {meta.label} · <span className="text-amber-300">⚡{enemy.spd}</span>
              </span>
              <span>
                {enemy.currentHp}/{enemy.config.maxHp}
              </span>
            </div>

            {(enemy.burnTurns > 0 || enemy.charmTurns > 0) && !dead && (
              <div className="mt-0.5 flex gap-1 text-[9px] font-bold">
                {enemy.burnTurns > 0 && <span className="text-orange-400">🔥{enemy.burnTurns}</span>}
                {enemy.charmTurns > 0 && <span className="text-pink-300">💫Mê</span>}
              </div>
            )}

            <AnimatePresence>
              {enemyFloats.map((fd, idx) => (
                <motion.div
                  key={fd.id}
                  initial={{ opacity: 1, y: 0, scale: 0.85 }}
                  animate={{ opacity: 0, y: -34 - idx * 14, scale: 1.18 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.78 }}
                  className={`pointer-events-none absolute left-1/2 -translate-x-1/2 top-0 text-xs font-black drop-shadow-[0_2px_3px_rgba(0,0,0,0.95)] whitespace-nowrap ${fd.color}`}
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
