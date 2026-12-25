import React, { useState } from 'react';
import { ArrowUpCircle, Crown, Heart, Star, X } from 'lucide-react';
import { computeHeroRuntime } from '../../core/combatEngine';
import { ELEMENT_META } from '../../core/elementChart';
import { getStarUpCost } from '../../core/progressionEngine';
import { HERO_MAP } from '../../data/heroes';
import { useGameStore } from '../../store/useGameStore';

interface HeroRosterModalProps {
  onClose: () => void;
}

export const HeroRosterModal: React.FC<HeroRosterModalProps> = ({ onClose }) => {
  const { save, doLevelUp, doStarUp, doPromoteClass } = useGameStore();
  const ownedIds = Object.keys(save.heroes);
  const [selectedId, setSelectedId] = useState<string>(ownedIds[0] ?? 'trieu_van');

  const inst = save.heroes[selectedId];
  const data = HERO_MAP[selectedId];
  const runtime = inst && data ? computeHeroRuntime(data, inst) : null;
  const starCost = inst ? getStarUpCost(inst.stars) : null;

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/80 p-2">
      <div className="flex flex-col w-full max-w-[464px] max-h-[92vh] rounded-2xl border border-amber-500/45 bg-slate-950 p-4 shadow-2xl overflow-y-auto">
        <div className="flex items-center justify-between pb-2 border-b border-slate-800">
          <h2 className="text-base font-black text-amber-300">⚔️ Danh Tướng & Chuyển Chức</h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-slate-800 hover:bg-slate-700 p-1.5 text-slate-200"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Hero Tabs */}
        <div className="mt-3 flex gap-1.5 overflow-x-auto pb-1">
          {ownedIds.map((id) => {
            const h = HERO_MAP[id];
            const hi = save.heroes[id];
            if (!h || !hi) return null;
            const active = id === selectedId;
            return (
              <button
                key={id}
                type="button"
                data-testid={`roster-tab-${id}`}
                onClick={() => setSelectedId(id)}
                className={`shrink-0 rounded-xl border px-2.5 py-1.5 text-xs font-bold transition-all ${
                  active
                    ? 'border-amber-300 bg-amber-500/20 text-amber-200'
                    : 'border-slate-700 bg-slate-900 text-slate-300'
                }`}
              >
                {h.name} ({hi.stars}★)
              </button>
            );
          })}
        </div>

        {data && inst && runtime && starCost && (
          <div className="mt-3 flex flex-col gap-3">
            {/* Hero Summary */}
            <div className={`rounded-xl bg-gradient-to-br ${data.portraitColor} p-3 border border-amber-400/40`}>
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-lg font-black text-white">
                    {data.name} <span className="text-amber-300 text-sm">{'★'.repeat(inst.stars)}</span>
                  </div>
                  <div className="text-xs text-amber-100/85">
                    {data.title} · Hệ {ELEMENT_META[data.element].label} · Lv.{inst.level}
                  </div>
                  {runtime.activeBranch && (
                    <div className="mt-1 inline-flex items-center gap-1 rounded bg-amber-400/25 border border-amber-300/60 px-2 py-0.5 text-[11px] font-black text-amber-200">
                      <Crown className="w-3 h-3" /> {runtime.activeBranch.name}
                    </div>
                  )}
                </div>
                <div className="text-right text-xs text-amber-100">
                  <div className="inline-flex items-center gap-1 font-bold text-pink-200">
                    <Heart className="w-3.5 h-3.5" /> {inst.affinity}
                  </div>
                  <div className="text-[11px] mt-0.5">Mảnh: {inst.shards}</div>
                </div>
              </div>

              <div className="mt-3 grid grid-cols-5 gap-1.5 text-center bg-black/35 rounded-lg p-2 text-[11px]">
                <div>
                  <div className="text-slate-300">ATK</div>
                  <div className="font-black text-white">{runtime.atk}</div>
                </div>
                <div>
                  <div className="text-slate-300">INT</div>
                  <div className="font-black text-white">{runtime.int}</div>
                </div>
                <div>
                  <div className="text-slate-300">DEF</div>
                  <div className="font-black text-white">{runtime.def}</div>
                </div>
                <div>
                  <div className="text-slate-300">HP</div>
                  <div className="font-black text-white">{runtime.maxHp}</div>
                </div>
                <div>
                  <div className="text-amber-300">Nộ Tối Đa</div>
                  <div data-testid="hero-max-mana" className="font-black text-amber-300">
                    {runtime.maxMana}
                  </div>
                </div>
              </div>
            </div>

            {/* Skill & Passive */}
            <div className="rounded-xl border border-slate-800 bg-slate-900/90 p-2.5 text-xs space-y-1">
              <div>
                <span className="font-bold text-amber-300">Chủ động ({data.activeSkill.name}):</span>{' '}
                <span className="text-slate-200">{data.activeSkill.description}</span>
              </div>
              <div>
                <span className="font-bold text-emerald-300">Nội tại 3★ ({data.passiveName}):</span>{' '}
                <span className="text-slate-300">{data.passiveDescription}</span>
              </div>
            </div>

            {/* Level Up & Star Up Controls */}
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                data-testid="btn-level-up-1"
                onClick={() => doLevelUp(data.id, 1)}
                className="rounded-xl bg-sky-600 hover:bg-sky-500 py-2 px-2 text-xs font-black text-white flex items-center justify-center gap-1"
              >
                <ArrowUpCircle className="w-3.5 h-3.5" /> +1 Cấp
              </button>
              <button
                type="button"
                data-testid="btn-level-up-10"
                onClick={() => doLevelUp(data.id, 10)}
                className="rounded-xl bg-blue-600 hover:bg-blue-500 py-2 px-2 text-xs font-black text-white"
              >
                +10 Cấp
              </button>
              <button
                type="button"
                data-testid="btn-star-up"
                onClick={() => doStarUp(data.id)}
                className="rounded-xl bg-amber-500 hover:bg-amber-400 py-2 px-2 text-xs font-black text-slate-950 flex items-center justify-center gap-1"
              >
                <Star className="w-3.5 h-3.5" /> Lên {Math.min(6, inst.stars + 1)}★
              </button>
            </div>
            <div className="text-[11px] text-slate-400 text-center">
              Lên sao cần: {starCost.shards} Mảnh · {starCost.gems} Ngọc Đột Phá · {starCost.gold} Vàng
              (Mốc 4★ giảm 2 Nộ tối đa)
            </div>

            {/* Class Promotion (Lv >= 40 & Stars >= 4) */}
            <div className="rounded-xl border border-amber-500/35 bg-slate-900/90 p-3">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-black text-amber-300">👑 Chuyển Chức (Cấp ≥ 40 & 4★)</span>
                <span className="text-[11px] text-slate-400">Binh Phù: {save.resources.promotionSeals}</span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {data.classBranches.map((branch) => {
                  const isChosen = inst.selectedBranchId === branch.id;
                  const canPromote = inst.level >= 40 && inst.stars >= 4 && !isChosen;
                  return (
                    <button
                      key={branch.id}
                      type="button"
                      data-testid={`promote-${branch.id}`}
                      onClick={() => doPromoteClass(data.id, branch.id)}
                      className={`rounded-xl border p-2 text-left transition-all ${
                        isChosen
                          ? 'border-emerald-400 bg-emerald-950/60'
                          : canPromote
                          ? 'border-amber-400/70 bg-amber-950/40 hover:bg-amber-900/50'
                          : 'border-slate-700 bg-slate-950/60 opacity-70'
                      }`}
                    >
                      <div className="text-xs font-black text-amber-200">
                        {branch.name} {isChosen ? '✓' : ''}
                      </div>
                      <div className="mt-1 text-[10px] text-slate-300 leading-snug">{branch.description}</div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
