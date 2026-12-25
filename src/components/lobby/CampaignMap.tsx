import React from 'react';
import { CheckCircle2, Flame, Lock, Swords } from 'lucide-react';
import { STAGES } from '../../data/stages';
import { useGameStore } from '../../store/useGameStore';

export const CampaignMap: React.FC = () => {
  const { save, startCampaignStage } = useGameStore();

  return (
    <div className="flex flex-col gap-2.5">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-black uppercase tracking-wider text-amber-300">
          🗺️ Chiến Dịch Tam Quốc (5 Chương)
        </h2>
        <span className="text-[11px] text-slate-400">
          Đã mở: Chương {save.highestUnlockedChapter}/5
        </span>
      </div>

      {STAGES.map((stage) => {
        const unlocked = stage.chapter <= save.highestUnlockedChapter;
        const cleared = save.clearedStageIds.includes(stage.id);

        return (
          <button
            key={stage.id}
            type="button"
            data-testid={`stage-btn-${stage.chapter}`}
            disabled={!unlocked}
            onClick={() => startCampaignStage(stage.id)}
            className={`w-full rounded-xl border p-3 text-left transition-all ${
              unlocked
                ? `bg-gradient-to-r ${stage.bgGradient} border-amber-500/45 hover:border-amber-300 shadow-lg`
                : 'bg-slate-900/70 border-slate-800 opacity-55 cursor-not-allowed'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="text-[10px] font-black bg-amber-500/20 text-amber-300 border border-amber-400/40 rounded px-1.5 py-0.5">
                    Năm {stage.year}
                  </span>
                  {stage.weather === 'SoutheastWind' && (
                    <span className="inline-flex items-center gap-0.5 text-[10px] font-bold text-orange-300">
                      <Flame className="w-3 h-3" /> Gió Đông Nam
                    </span>
                  )}
                </div>
                <div className="mt-1 text-sm font-extrabold text-white truncate">{stage.name}</div>
                <div className="text-[11px] text-slate-300 truncate">{stage.subtitle}</div>
              </div>

              <div className="shrink-0">
                {!unlocked ? (
                  <Lock className="w-5 h-5 text-slate-500" />
                ) : cleared ? (
                  <CheckCircle2 className="w-6 h-6 text-emerald-400" />
                ) : (
                  <div className="rounded-lg bg-amber-500 px-2.5 py-1.5 text-xs font-black text-slate-950 inline-flex items-center gap-1">
                    <Swords className="w-3.5 h-3.5" /> Xuất Chiến
                  </div>
                )}
              </div>
            </div>
          </button>
        );
      })}
    </div>
  );
};
