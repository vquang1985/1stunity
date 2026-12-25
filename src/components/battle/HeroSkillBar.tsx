import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Sparkles } from 'lucide-react';
import type { FloatingDamage, HeroRuntimeState } from '../../core/types';
import { HeroAvatar } from '../common/HeroAvatar';

interface HeroSkillBarProps {
  heroes: HeroRuntimeState[];
  floatingDamages: FloatingDamage[];
  highlightedHeroId: string | null;
  disabled: boolean;
  onCastSkill: (heroId: string) => void;
}

export const HeroSkillBar: React.FC<HeroSkillBarProps> = ({
  heroes,
  floatingDamages,
  highlightedHeroId,
  disabled,
  onCastSkill,
}) => {
  return (
    <div className="grid grid-cols-3 gap-1.5 w-full">
      {heroes.map((hero) => {
        const dead = hero.currentHp <= 0;
        const hpPct = Math.max(0, Math.min(100, (hero.currentHp / hero.maxHp) * 100));
        const ready = !dead && hero.currentMana >= hero.maxMana;
        const manaPct = Math.min(100, (hero.currentMana / hero.maxMana) * 100);
        const isHighlighted = !dead && highlightedHeroId === hero.heroId;
        const heroFloats = floatingDamages.filter((f) => f.targetEnemyId === `HERO:${hero.heroId}`);

        return (
          <button
            key={hero.heroId}
            type="button"
            data-testid={`hero-skill-${hero.heroId}`}
            disabled={disabled || dead}
            onClick={() => onCastSkill(hero.heroId)}
            title={`${hero.data.activeSkill.name}: ${hero.data.activeSkill.description}`}
            className={`relative flex flex-col rounded-xl border p-1.5 text-left transition-all ${
              dead
                ? 'border-slate-800 bg-slate-950/80 opacity-45 grayscale'
                : ready || isHighlighted
                ? 'border-amber-300 bg-gradient-to-b from-amber-900/75 to-slate-950 ring-2 ring-amber-400/85 shadow-lg shadow-amber-500/30 -translate-y-0.5'
                : 'border-slate-700/80 bg-slate-900/90 hover:border-slate-600'
            }`}
          >
            <div className="flex items-center gap-1.5 w-full">
              <HeroAvatar
                hero={hero.data}
                rarity={hero.instance.stars}
                size="xs"
                showBadges
                className="shrink-0"
              />
              <div className="min-w-0 flex-1">
                <div className="text-[11px] font-extrabold text-white truncate leading-tight">
                  {hero.data.name}
                </div>
                <div className="text-[9px] font-bold truncate mt-0.5">
                  {dead ? (
                    <span className="text-red-400">💀 ĐÃ GỤC</span>
                  ) : ready ? (
                    <span className="text-amber-300 inline-flex items-center gap-0.5 animate-pulse">
                      <Sparkles className="w-2.5 h-2.5" /> CHIÊU SẴN SÀNG
                    </span>
                  ) : (
                    <span className="text-sky-300 truncate">{hero.data.activeSkill.name}</span>
                  )}
                </div>
              </div>
            </div>

            {/* Individual Hero HP Bar */}
            <div className="mt-1.5 w-full">
              <div className="h-2 w-full rounded-full bg-slate-800 overflow-hidden border border-slate-700">
                <div
                  className={`h-full transition-all duration-300 ${
                    hpPct <= 30
                      ? 'bg-gradient-to-r from-red-600 to-rose-400'
                      : 'bg-gradient-to-r from-emerald-600 to-emerald-400'
                  }`}
                  style={{ width: `${hpPct}%` }}
                />
              </div>
              <div className="mt-0.5 flex items-center justify-between text-[9px] font-bold">
                <span className="text-emerald-300">
                  HP {hero.currentHp}/{hero.maxHp}
                </span>
                <span className={ready ? 'text-amber-300' : 'text-sky-300'}>
                  Nộ {hero.currentMana}/{hero.maxMana}
                </span>
              </div>
            </div>

            {/* Individual Hero Mana Bar */}
            <div className="mt-0.5 h-1.5 w-full rounded-full bg-slate-800 overflow-hidden border border-slate-700">
              <div
                className={`h-full transition-all duration-300 ${
                  ready ? 'bg-gradient-to-r from-amber-300 to-yellow-500' : 'bg-sky-500'
                }`}
                style={{ width: `${manaPct}%` }}
              />
            </div>

            <AnimatePresence>
              {heroFloats.map((fd, idx) => (
                <motion.div
                  key={fd.id}
                  initial={{ opacity: 1, y: 0, scale: 0.85 }}
                  animate={{ opacity: 0, y: -32 - idx * 13, scale: 1.15 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.8 }}
                  className={`pointer-events-none absolute left-1/2 -translate-x-1/2 -top-1 text-xs font-black drop-shadow-[0_2px_3px_rgba(0,0,0,0.95)] whitespace-nowrap z-20 ${fd.color}`}
                >
                  {fd.text}
                </motion.div>
              ))}
            </AnimatePresence>
          </button>
        );
      })}
    </div>
  );
};
