import React, { useState } from 'react';
import { ArrowUpCircle, Check, Crown, Heart, Lock, Star, Swords, X } from 'lucide-react';
import { computeHeroRuntime } from '../../core/combatEngine';
import { ELEMENT_META } from '../../core/elementChart';
import { getStarUpCost } from '../../core/progressionEngine';
import type { FactionType } from '../../core/types';
import { FACTION_META, HEROES, HERO_MAP, getHeroesByFaction } from '../../data/heroes';
import { useGameStore } from '../../store/useGameStore';
import { HeroAvatar } from '../common/HeroAvatar';

interface HeroRosterModalProps {
  onClose: () => void;
}

const FACTION_TABS: Array<{ key: FactionType | 'All'; label: string }> = [
  { key: 'All', label: 'Tất cả (40)' },
  { key: 'Thuc', label: 'Thục (10)' },
  { key: 'Nguy', label: 'Ngụy (10)' },
  { key: 'Ngo', label: 'Ngô (10)' },
  { key: 'DongTrac', label: 'Đổng Trác (5)' },
  { key: 'KhanVang', label: 'Khăn Vàng (5)' },
];

export const HeroRosterModal: React.FC<HeroRosterModalProps> = ({ onClose }) => {
  const { save, doLevelUp, doStarUp, doPromoteClass, toggleTeamMember } = useGameStore();
  const [factionFilter, setFactionFilter] = useState<FactionType | 'All'>('All');
  const [selectedId, setSelectedId] = useState<string>('trieu_van');

  const filteredHeroes = getHeroesByFaction(factionFilter);
  const data = HERO_MAP[selectedId] ?? HEROES[0];
  const inst = save.heroes[data.id] ?? null;
  const previewInst = inst ?? {
    heroId: data.id,
    level: 1,
    stars: data.baseRarity,
    shards: 0,
    selectedBranchId: null,
    affinity: 0,
  };
  const runtime = computeHeroRuntime(data, previewInst);
  const starCost = getStarUpCost(previewInst.stars);
  const inTeam = save.teamIds.includes(data.id);

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/85 p-2">
      <div className="flex flex-col w-full max-w-[464px] max-h-[94vh] rounded-2xl border border-amber-500/45 bg-slate-950 p-3.5 shadow-2xl overflow-y-auto">
        <div className="flex items-center justify-between pb-2 border-b border-slate-800">
          <div>
            <h2 className="text-base font-black text-amber-300">⚔️ Đồ Giám & Danh Tướng</h2>
            <p className="text-[10px] text-slate-400">
              Sở hữu: {Object.keys(save.heroes).length}/{HEROES.length} danh tướng · Đội hình 3v3: {Math.min(3, save.teamIds.length)}/3
            </p>
          </div>
          <button
            type="button"
            data-testid="btn-close-roster"
            onClick={onClose}
            className="rounded-lg bg-slate-800 hover:bg-slate-700 p-1.5 text-slate-200"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Faction Filter Tabs */}
        <div className="mt-2.5 flex gap-1.5 overflow-x-auto pb-1">
          {FACTION_TABS.map((tab) => {
            const active = factionFilter === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                data-testid={`faction-tab-${tab.key}`}
                onClick={() => {
                  setFactionFilter(tab.key);
                  const list = getHeroesByFaction(tab.key);
                  if (list.length > 0 && !list.some((h) => h.id === selectedId)) {
                    setSelectedId(list[0].id);
                  }
                }}
                className={`shrink-0 rounded-lg border px-2.5 py-1 text-[11px] font-bold transition-all ${
                  active
                    ? 'border-amber-300 bg-amber-500/25 text-amber-200'
                    : 'border-slate-700 bg-slate-900 text-slate-400 hover:text-slate-200'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Visual Avatar Grid */}
        <div className="mt-2 grid grid-cols-5 gap-1.5 max-h-[188px] overflow-y-auto rounded-xl bg-slate-900/75 border border-slate-800 p-1.5">
          {filteredHeroes.map((h) => {
            const owned = Boolean(save.heroes[h.id]);
            const isSel = h.id === data.id;
            const isDeployed = save.teamIds.includes(h.id);
            return (
              <button
                key={h.id}
                type="button"
                data-testid={`roster-tab-${h.id}`}
                onClick={() => setSelectedId(h.id)}
                className={`relative flex flex-col items-center rounded-xl p-1 border transition-all ${
                  isSel
                    ? 'border-amber-300 bg-amber-500/20 ring-1 ring-amber-400'
                    : 'border-slate-800 bg-slate-950/80 hover:border-slate-600'
                } ${owned ? '' : 'opacity-60'}`}
              >
                <div className="relative">
                  <HeroAvatar hero={h} rarity={save.heroes[h.id]?.stars ?? h.baseRarity} size="sm" showBadges />
                  {!owned && (
                    <div className="absolute inset-0 rounded-xl bg-black/45 flex items-center justify-center">
                      <Lock className="w-3.5 h-3.5 text-slate-200" />
                    </div>
                  )}
                  {isDeployed && (
                    <span className="absolute -top-1 -right-1 rounded-full bg-emerald-500 text-slate-950 p-0.5 shadow">
                      <Check className="w-2.5 h-2.5 stroke-[3]" />
                    </span>
                  )}
                </div>
                <span className="mt-0.5 text-[9px] font-bold text-amber-50 truncate w-full text-center">
                  {h.name}
                </span>
              </button>
            );
          })}
        </div>

        {/* Selected Hero Detail Card */}
        <div className="mt-3 flex flex-col gap-2.5">
          <div className={`rounded-xl bg-gradient-to-br ${data.portraitColor} p-3 border border-amber-400/45 shadow-lg`}>
            <div className="flex items-start gap-3">
              <HeroAvatar
                hero={data}
                rarity={previewInst.stars}
                size="lg"
                showBadges
                className="shadow-xl"
              />
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className={`text-[9px] font-black px-1.5 py-0.5 rounded border ${FACTION_META[data.faction].badgeClass}`}>
                    {FACTION_META[data.faction].label}
                  </span>
                  <span className="text-[10px] font-bold text-amber-200">
                    {data.role === 'Warrior' ? 'Võ Tướng' : 'Mưu Sĩ'}
                  </span>
                </div>
                <div className="mt-1 text-base font-black text-white leading-tight">
                  {data.name}{' '}
                  <span className="text-amber-300 text-xs">{'★'.repeat(previewInst.stars)}</span>
                </div>
                <div className="text-[11px] text-amber-100/85 truncate">
                  {data.title} · Hệ {ELEMENT_META[data.element].label} · Lv.{previewInst.level}
                </div>

                {runtime.activeBranch && (
                  <div className="mt-1 inline-flex items-center gap-1 rounded bg-amber-400/25 border border-amber-300/60 px-2 py-0.5 text-[10px] font-black text-amber-200">
                    <Crown className="w-3 h-3" /> {runtime.activeBranch.name}
                  </div>
                )}

                <div className="mt-1.5 flex items-center justify-between text-[11px] text-amber-100">
                  <span className="inline-flex items-center gap-1 font-bold text-pink-200">
                    <Heart className="w-3 h-3" /> Hảo cảm: {previewInst.affinity}
                  </span>
                  <span className="font-bold">Mảnh: {previewInst.shards}</span>
                </div>
              </div>
            </div>

            <div className="mt-2.5 grid grid-cols-6 gap-1 text-center bg-black/40 rounded-lg p-1.5 text-[10px]">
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
                <div className="text-cyan-300">SPD</div>
                <div data-testid="hero-spd-stat" className="font-black text-cyan-300">
                  {runtime.spd}
                </div>
              </div>
              <div>
                <div className="text-amber-300">Nộ</div>
                <div data-testid="hero-max-mana" className="font-black text-amber-300">
                  {runtime.maxMana}
                </div>
              </div>
            </div>
          </div>

          {/* Skill & Passive */}
          <div className="rounded-xl border border-slate-800 bg-slate-900/90 p-2.5 text-[11px] space-y-1">
            <div>
              <span className="font-bold text-amber-300">Chủ động ({data.activeSkill.name}):</span>{' '}
              <span className="text-slate-200">{data.activeSkill.description}</span>
            </div>
            <div>
              <span className="font-bold text-emerald-300">Nội tại 3★ ({data.passiveName}):</span>{' '}
              <span className="text-slate-300">{data.passiveDescription}</span>
            </div>
          </div>

          {inst ? (
            <>
              {/* Deploy + Level Up + Star Up */}
              <div className="grid grid-cols-4 gap-1.5">
                <button
                  type="button"
                  data-testid="btn-toggle-team"
                  onClick={() => toggleTeamMember(data.id)}
                  className={`rounded-xl py-2 px-1.5 text-[11px] font-black flex items-center justify-center gap-1 ${
                    inTeam
                      ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
                      : 'bg-slate-800 hover:bg-slate-700 text-amber-200 border border-amber-500/40'
                  }`}
                >
                  <Swords className="w-3 h-3" /> {inTeam ? 'Đang trận' : 'Ra trận'}
                </button>
                <button
                  type="button"
                  data-testid="btn-level-up-1"
                  onClick={() => doLevelUp(data.id, 1)}
                  className="rounded-xl bg-sky-600 hover:bg-sky-500 py-2 px-1.5 text-[11px] font-black text-white flex items-center justify-center gap-0.5"
                >
                  <ArrowUpCircle className="w-3 h-3" /> +1 Cấp
                </button>
                <button
                  type="button"
                  data-testid="btn-level-up-10"
                  onClick={() => doLevelUp(data.id, 10)}
                  className="rounded-xl bg-blue-600 hover:bg-blue-500 py-2 px-1.5 text-[11px] font-black text-white"
                >
                  +10 Cấp
                </button>
                <button
                  type="button"
                  data-testid="btn-star-up"
                  onClick={() => doStarUp(data.id)}
                  className="rounded-xl bg-amber-500 hover:bg-amber-400 py-2 px-1.5 text-[11px] font-black text-slate-950 flex items-center justify-center gap-0.5"
                >
                  <Star className="w-3 h-3" /> Lên {Math.min(6, inst.stars + 1)}★
                </button>
              </div>
              <div className="text-[10px] text-slate-400 text-center">
                Lên sao cần: {starCost.shards} Mảnh · {starCost.gems} Ngọc Đột Phá · {starCost.gold} Vàng (4★ giảm 2 Nộ)
              </div>

              {/* Class Promotion */}
              <div className="rounded-xl border border-amber-500/35 bg-slate-900/90 p-2.5">
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-[11px] font-black text-amber-300">👑 Chuyển Chức (Cấp ≥ 40 & 4★)</span>
                  <span className="text-[10px] text-slate-400">Binh Phù: {save.resources.promotionSeals}</span>
                </div>
                <div className="grid grid-cols-2 gap-1.5">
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
                        <div className="text-[11px] font-black text-amber-200">
                          {branch.name} {isChosen ? '✓' : ''}
                        </div>
                        <div className="mt-0.5 text-[10px] text-slate-300 leading-snug">{branch.description}</div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </>
          ) : (
            <div className="rounded-xl border border-amber-500/30 bg-amber-950/25 p-3 text-center text-xs text-amber-200">
              🔒 Chưa chiêu mộ <strong>{data.name}</strong>. Hãy quay <strong>Điểm Tướng Đài</strong> để sở hữu!
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
