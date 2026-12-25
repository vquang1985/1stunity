import React, { useState } from 'react';
import { Gift, Settings, Sparkles, Users, Volume2, VolumeX } from 'lucide-react';
import { HEROES, HERO_MAP } from '../../data/heroes';
import { useGameStore } from '../../store/useGameStore';
import { HeroAvatar } from '../common/HeroAvatar';
import { CampaignMap } from './CampaignMap';
import { GachaModal } from './GachaModal';
import { HeroRosterModal } from './HeroRosterModal';

export const LobbyScreen: React.FC = () => {
  const { save, doGrantTestResources, toggleSound, resetSaveData } = useGameStore();
  const [modal, setModal] = useState<'none' | 'roster' | 'gacha' | 'settings'>('none');

  return (
    <div className="min-h-screen w-full bg-gradient-to-b from-[#170f1e] via-[#100d18] to-[#08070d] p-3 flex flex-col gap-3">
      {/* Imperial Header */}
      <div className="rounded-2xl border border-amber-500/40 bg-gradient-to-r from-red-950/90 via-slate-950 to-amber-950/70 p-3.5 shadow-xl">
        <div className="flex items-center justify-between">
          <div>
            <div className="text-[10px] font-bold uppercase tracking-widest text-amber-400">
              Tam Quốc Match-3 RPG
            </div>
            <h1 className="text-xl font-black tracking-tight text-amber-100">LOẠN THẾ KỲ NGỌC</h1>
          </div>

          <button
            type="button"
            data-testid="btn-settings"
            onClick={() => setModal('settings')}
            className="rounded-xl border border-amber-500/40 bg-slate-900/90 hover:bg-slate-800 p-2 text-amber-300"
            title="Cài đặt & Tặng tài nguyên test"
          >
            <Settings className="w-4 h-4" />
          </button>
        </div>

        {/* Resource Bar */}
        <div className="mt-3 grid grid-cols-5 gap-1 text-center text-[10px] bg-black/40 rounded-xl p-2 border border-amber-500/20">
          <div>
            <div className="text-amber-300 font-black">{save.resources.gold}</div>
            <div className="text-slate-400">Vàng</div>
          </div>
          <div>
            <div className="text-sky-300 font-black">{save.resources.strategyBooks}</div>
            <div className="text-slate-400">Sách</div>
          </div>
          <div>
            <div className="text-emerald-300 font-black">{save.resources.breakthroughGems}</div>
            <div className="text-slate-400">Đột Phá</div>
          </div>
          <div>
            <div className="text-purple-300 font-black">{save.resources.promotionSeals}</div>
            <div className="text-slate-400">Binh Phù</div>
          </div>
          <div>
            <div className="text-rose-300 font-black">{save.resources.recruitScrolls}</div>
            <div className="text-slate-400">Chiêu Hiền</div>
          </div>
        </div>
      </div>

      {/* Active Squad Avatar Strip (3v3) */}
      <div className="rounded-xl border border-amber-500/30 bg-slate-950/80 p-2.5">
        <div className="flex items-center justify-between mb-2">
          <span className="text-[11px] font-black text-amber-300">🛡️ Đội Hình Xuất Chiến 3v3 ({Math.min(3, save.teamIds.length)}/3)</span>
          <button
            type="button"
            onClick={() => setModal('roster')}
            className="text-[10px] font-bold text-sky-300 hover:text-sky-200"
          >
            Đổi đội hình →
          </button>
        </div>
        <div className="grid grid-cols-3 gap-2">
          {Array.from({ length: 3 }, (_, idx) => {
            const id = save.teamIds[idx];
            const hero = id ? HERO_MAP[id] : undefined;
            const inst = id ? save.heroes[id] : undefined;
            return hero && inst ? (
              <button
                key={id}
                type="button"
                onClick={() => setModal('roster')}
                className="flex flex-col items-center rounded-xl border border-amber-500/25 bg-slate-900/70 p-1.5"
              >
                <HeroAvatar hero={hero} rarity={inst.stars} size="md" showBadges />
                <span className="mt-1 text-[10px] font-extrabold text-amber-100 truncate w-full text-center">
                  {hero.name}
                </span>
                <span className="text-[9px] text-sky-300 truncate w-full text-center">
                  {hero.activeSkill.name}
                </span>
              </button>
            ) : (
              <button
                key={`empty-${idx}`}
                type="button"
                onClick={() => setModal('roster')}
                className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-700 bg-slate-900/50 min-h-[84px] text-[10px] text-slate-500 font-bold"
              >
                + Chọn tướng
              </button>
            );
          })}
        </div>
      </div>

      {/* Quick Navigation */}
      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          data-testid="btn-open-roster"
          onClick={() => setModal('roster')}
          className="rounded-xl border border-amber-400/50 bg-gradient-to-r from-slate-900 to-indigo-950 hover:border-amber-300 py-2.5 px-3 text-xs font-black text-amber-100 flex items-center justify-center gap-1.5 shadow"
        >
          <Users className="w-4 h-4 text-amber-300" /> Danh Tướng ({Object.keys(save.heroes).length}/{HEROES.length})
        </button>
        <button
          type="button"
          data-testid="btn-open-gacha"
          onClick={() => setModal('gacha')}
          className="rounded-xl border border-amber-400/50 bg-gradient-to-r from-red-950 to-amber-950 hover:border-amber-300 py-2.5 px-3 text-xs font-black text-amber-100 flex items-center justify-center gap-1.5 shadow"
        >
          <Sparkles className="w-4 h-4 text-amber-300" /> Điểm Tướng Đài
        </button>
      </div>

      {/* 5 Chapters Campaign Map */}
      <CampaignMap />

      {/* Modals */}
      {modal === 'roster' && <HeroRosterModal onClose={() => setModal('none')} />}
      {modal === 'gacha' && <GachaModal onClose={() => setModal('none')} />}

      {modal === 'settings' && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/80 p-3">
          <div className="w-full max-w-xs rounded-2xl border border-amber-500/45 bg-slate-950 p-4 space-y-3 shadow-2xl">
            <h2 className="text-base font-black text-amber-300">⚙️ Cài Đặt & Kiểm Thử</h2>

            <button
              type="button"
              data-testid="btn-grant-test-resources"
              onClick={() => {
                doGrantTestResources();
                setModal('none');
              }}
              className="w-full rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 py-2.5 px-3 text-xs font-black text-slate-950 flex items-center justify-center gap-1.5"
            >
              <Gift className="w-4 h-4" /> Tặng tài nguyên test
            </button>

            <button
              type="button"
              onClick={toggleSound}
              className="w-full rounded-xl bg-slate-800 hover:bg-slate-700 py-2 px-3 text-xs font-bold text-white flex items-center justify-center gap-1.5"
            >
              {save.soundEnabled ? <Volume2 className="w-4 h-4 text-emerald-400" /> : <VolumeX className="w-4 h-4 text-slate-400" />}
              Âm thanh: {save.soundEnabled ? 'Đang bật' : 'Đã tắt'}
            </button>

            <button
              type="button"
              onClick={() => {
                resetSaveData();
                setModal('none');
              }}
              className="w-full rounded-xl bg-red-950 hover:bg-red-900 border border-red-700/60 py-2 px-3 text-xs font-bold text-red-200"
            >
              Đặt lại dữ liệu lưu (Reset Save)
            </button>

            <button
              type="button"
              onClick={() => setModal('none')}
              className="w-full rounded-xl bg-slate-900 hover:bg-slate-800 py-2 text-xs font-bold text-slate-300"
            >
              Đóng
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
