import React from 'react';
import { Sparkles } from 'lucide-react';
import type { HeroRuntimeState } from '../../core/types';
import { HeroAvatar } from '../common/HeroAvatar';

interface HeroSkillBarProps {
  heroes: HeroRuntimeState[];
  highlightedHeroId: string | null;
  disabled: boolean;
  onCastSkill: (heroId: string) => void;
}

export const HeroSkillBar: React.FC<HeroSkillBarProps> = ({
  heroes,
  highlightedHeroId,
  disabled,
  onCastSkill,
}) => {
  return (
    <div className="grid grid-cols-5 gap-1.5 w-full">
      {heroes.map((hero) => {
        const ready = hero.currentMana >= hero.maxMana;
        const manaPct = Math.min(100, (hero.currentMana / hero.maxMana) * 100);
        const isHighlighted = highlightedHeroId === hero.heroId;

        return (
          <button
            key={hero.heroId}
            type="button"
            data-testid={`hero-skill-${hero.heroId}`}
            disabled={disabled}
            onClick={() => onCastSkill(hero.heroId)}
            title={`${hero.data.activeSkill.name}: ${hero.data.activeSkill.description}`}
            className={`relative flex flex-col items-center rounded-xl border p-1 transition-all ${
              ready || isHighlighted
                ? 'border-amber-300 bg-gradient-to-b from-amber-900/75 to-slate-950 ring-2 ring-amber-400/85 shadow-lg shadow-amber-500/30 -translate-y-0.5'
                : 'border-slate-700/80 bg-slate-900/90 opacity-95'
            }`}
          >
            <HeroAvatar
              hero={hero.data}
              rarity={hero.instance.stars}
              size="sm"
              showBadges
              className="w-full aspect-square h-auto"
            />

            <div className="mt-1 text-[10px] font-bold text-white truncate w-full text-center leading-tight">
              {hero.data.name}
            </div>

            <div className="mt-1 h-1.5 w-full rounded-full bg-slate-800 overflow-hidden border border-slate-700">
              <div
                className={`h-full transition-all duration-300 ${
                  ready ? 'bg-gradient-to-r from-amber-300 to-yellow-500' : 'bg-sky-500'
                }`}
                style={{ width: `${manaPct}%` }}
              />
            </div>

            <div className="mt-0.5 flex items-center justify-between w-full text-[9px] font-bold px-0.5">
              <span className={ready ? 'text-amber-300' : 'text-slate-400'}>
                {hero.currentMana}/{hero.maxMana}
              </span>
              {ready && <Sparkles className="w-2.5 h-2.5 text-amber-300 animate-pulse" />}
            </div>
          </button>
        );
      })}
    </div>
  );
};
