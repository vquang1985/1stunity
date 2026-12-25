import React from 'react';
import { motion } from 'framer-motion';
import { Sparkles, X } from 'lucide-react';
import { FACTION_META, HEROES, HERO_MAP } from '../../data/heroes';
import { useGameStore } from '../../store/useGameStore';
import { HeroAvatar } from '../common/HeroAvatar';

interface GachaModalProps {
  onClose: () => void;
}

export const GachaModal: React.FC<GachaModalProps> = ({ onClose }) => {
  const { save, lastGachaPulls, doRecruit } = useGameStore();

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/80 p-2">
      <div className="flex flex-col w-full max-w-[464px] max-h-[92vh] rounded-2xl border border-amber-500/45 bg-slate-950 p-4 shadow-2xl overflow-y-auto">
        <div className="flex items-center justify-between pb-2 border-b border-slate-800">
          <h2 className="text-base font-black text-amber-300">🎴 Điểm Tướng Đài ({HEROES.length} Tướng)</h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-slate-800 hover:bg-slate-700 p-1.5 text-slate-200"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="mt-3 rounded-xl bg-gradient-to-r from-red-950 via-amber-950 to-slate-900 border border-amber-500/40 p-3 text-center">
          <div className="text-xs font-bold text-amber-200">
            Chiêu Hiền Lệnh hiện có: <span className="text-lg font-black text-amber-300">{save.resources.recruitScrolls}</span>
          </div>
          <p className="text-[11px] text-slate-300 mt-1">
            Triệu hồi từ đủ 40 danh tướng 5 phe (Thục · Ngụy · Ngô · Đổng Trác · Khăn Vàng)
          </p>
        </div>

        <div className="mt-3 grid grid-cols-2 gap-2">
          <button
            type="button"
            data-testid="gacha-pull-1"
            onClick={() => doRecruit(1)}
            className="rounded-xl bg-slate-800 hover:bg-slate-700 border border-amber-400/50 py-2.5 text-sm font-black text-amber-200"
          >
            Chiêu Mộ x1
          </button>
          <button
            type="button"
            data-testid="gacha-pull-10"
            onClick={() => doRecruit(10)}
            className="rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 py-2.5 text-sm font-black text-slate-950 inline-flex items-center justify-center gap-1"
          >
            <Sparkles className="w-4 h-4" /> Chiêu Mộ x10
          </button>
        </div>

        {lastGachaPulls.length > 0 && (
          <div className="mt-4">
            <div className="text-xs font-bold text-amber-300 mb-2">Kết quả chiêu mộ:</div>
            <div className="grid grid-cols-2 gap-2">
              {lastGachaPulls.map((item, idx) => {
                const hero = HERO_MAP[item.heroId];
                return (
                  <motion.div
                    key={`${item.heroId}-${idx}`}
                    initial={{ rotateY: 90, opacity: 0 }}
                    animate={{ rotateY: 0, opacity: 1 }}
                    transition={{ delay: idx * 0.04, duration: 0.25 }}
                    className={`flex items-center gap-2 rounded-xl border p-1.5 text-xs ${
                      item.rarity >= 5
                        ? 'border-amber-300 bg-amber-950/60'
                        : item.rarity === 4
                        ? 'border-purple-400 bg-purple-950/50'
                        : 'border-slate-700 bg-slate-900'
                    }`}
                  >
                    {hero && <HeroAvatar hero={hero} rarity={item.rarity} size="sm" />}
                    <div className="min-w-0">
                      <div className="font-black text-white truncate">
                        {item.heroName} <span className="text-amber-300">{item.rarity}★</span>
                      </div>
                      {hero && (
                        <div className="text-[9px] text-amber-200/80">{FACTION_META[hero.faction].label}</div>
                      )}
                      <div className="text-[10px] text-slate-300 mt-0.5 truncate">
                        {item.isDuplicate ? `Trùng → +${item.shardsGained} Mảnh` : '🎉 Tướng mới!'}
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
