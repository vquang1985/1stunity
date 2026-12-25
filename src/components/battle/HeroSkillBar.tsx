import React from 'react';
import { Sparkles } from 'lucide-react';
import { ELEMENT_META } from '../../core/elementChart';
import type { HeroRuntimeState } from '../../core/types';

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
        const meta = ELEMENT_META[hero.data.element];
        const isHighlighted = highlightedHeroId === hero.heroId;

        return (
          <button
            key={hero.heroId}
            type="button"
            data-testid={`hero-skill-${hero.heroId}`}
            disabled={disabled}
            onClick={() => onCastSkill(hero.heroId)}
            title={`${hero.data.activeSkill.name}: ${hero.data.activeSkill.description}`}
            className={`relative rounded-xl border p-1.5 text-left transition-all ${
              ready || isHighlighted
                ? 'border-amber-300 bg-gradient-to-b from-amber-900/70 to-slate-900 ring-2 ring-amber-400/80 shadow-lg shadow-amber-500/25 -translate-y-0.5'
                : 'border-slate-700 bg-slate-900/90 opacity-90'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className={`text-[10px] font-black ${meta.text}`}>{meta.symbol}</span>
              <span className="text-[9px] text-amber-300 font-bold">{hero.instance.stars}★</span>
            </div>

            <div className="mt-0.5 text-[11px] font-bold text-white truncate leading-tight">
              {hero.data.name}
            </div>
            <div className="text-[9px] text-amber-200/80 truncate">
              {hero.activeBranch ? hero.activeBranch.name : `Lv.${hero.instance.level}`}
            </div>

            <div className="mt-1.5 h-2 w-full rounded-full bg-slate-800 overflow-hidden border border-slate-700">
              <div
                className={`h-full transition-all duration-300 ${
                  ready ? 'bg-gradient-to-r from-amber-300 to-yellow-500' : 'bg-sky-500'
                }`}
                style={{ width: `${manaPct}%` }}
              />
            </div>

            <div className="mt-0.5 flex items-center justify-between text-[9px] font-bold">
              <span className={ready ? 'text-amber-300' : 'text-slate-400'}>
                {hero.currentMana}/{hero.maxMana}
              </span>
              {ready && <Sparkles className="w-3 h-3 text-amber-300 animate-pulse" />}
            </div>
          </button>
        );
      })}
    </div>
  );
};
