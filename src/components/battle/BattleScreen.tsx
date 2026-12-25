import React, { useEffect } from 'react';
import { ArrowLeft, Flame, RotateCcw, Shield } from 'lucide-react';
import { useGameStore } from '../../store/useGameStore';
import { EnemyRow } from './EnemyRow';
import { HeroSkillBar } from './HeroSkillBar';
import { Match3Board } from './Match3Board';

export const BattleScreen: React.FC = () => {
  const {
    activeStage,
    turnsLeft,
    weather,
    board,
    heroes,
    enemies,
    teamHp,
    teamMaxHp,
    teamShield,
    isBusy,
    boardPaused,
    comboCount,
    combatLogs,
    floatingDamages,
    boardEffects,
    invalidSwapCoords,
    highlightedSkillHeroId,
    highlightedCoords,
    battleOutcome,
    activeDialogue,
    activeVfx,
    attemptSwap,
    castHeroSkill,
    tickRealTimeEnemies,
    startCampaignStage,
    enterLobby,
  } = useGameStore();

  // Địch tấn công theo thời gian thực (ATB Gauge) khi bàn cờ đang hoạt động
  useEffect(() => {
    const timer = window.setInterval(() => {
      tickRealTimeEnemies(0.1);
    }, 100);
    return () => window.clearInterval(timer);
  }, [tickRealTimeEnemies]);

  if (!activeStage) return null;

  const hpPct = Math.max(0, Math.min(100, (teamHp / teamMaxHp) * 100));
  const lastLog = combatLogs[combatLogs.length - 1] ?? '';
  const lowTurns = turnsLeft <= 5;

  return (
    <div
      className={`relative flex flex-col justify-between min-h-screen w-full bg-gradient-to-b ${activeStage.bgGradient} p-2.5 gap-2 ${
        activeVfx === 'ScreenShake' ? 'animate-screen-shake' : ''
      }`}
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-2 rounded-xl bg-slate-950/80 border border-amber-500/35 px-2.5 py-2">
        <button
          type="button"
          onClick={enterLobby}
          className="flex items-center gap-1 rounded-lg bg-slate-800 hover:bg-slate-700 px-2 py-1 text-xs font-bold text-amber-100 shrink-0"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Sảnh
        </button>

        <div className="text-center min-w-0 flex-1">
          <div className="text-xs font-extrabold text-amber-300 truncate">{activeStage.name}</div>
          <div className="flex items-center justify-center gap-1.5 mt-0.5 flex-wrap">
            <span
              data-testid="turns-left-badge"
              className={`rounded-full px-2 py-0.2 text-[10px] font-black border ${
                lowTurns
                  ? 'bg-red-600/90 text-white border-red-200 animate-pulse'
                  : 'bg-slate-800 text-amber-200 border-amber-500/40'
              }`}
            >
              ⏳ Còn {turnsLeft} lượt
            </span>
            <span className="rounded-full bg-amber-950/80 border border-amber-400/40 px-1.5 text-[9px] font-bold text-amber-200">
              3v3 · ≥5 Ngọc AOE
            </span>
            {weather === 'SoutheastWind' && (
              <span className="inline-flex items-center gap-0.5 text-[10px] font-bold text-orange-300">
                <Flame className="w-3 h-3" /> +30% Hỏa
              </span>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={() => startCampaignStage(activeStage.id)}
          className="rounded-lg bg-slate-800 hover:bg-slate-700 p-1.5 text-amber-200 shrink-0"
          title="Đánh lại màn này"
        >
          <RotateCcw className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Upper Battle Arena */}
      <div className="rounded-xl bg-slate-950/55 border border-amber-500/20 p-2 flex flex-col gap-1.5">
        <EnemyRow enemies={enemies} floatingDamages={floatingDamages} />

        {/* Total Squad HP & Shield Summary */}
        <div className="flex items-center gap-2">
          <div className="flex-1 h-2.5 rounded-full bg-slate-800 overflow-hidden border border-slate-700">
            <div
              className="h-full bg-gradient-to-r from-emerald-600 to-emerald-400 transition-all duration-300"
              style={{ width: `${hpPct}%` }}
            />
          </div>
          <span className="text-[10px] font-bold text-emerald-300 shrink-0">
            Tổng HP {teamHp}/{teamMaxHp}
          </span>
          {teamShield > 0 && (
            <span className="inline-flex items-center gap-0.5 text-[10px] font-bold text-cyan-300 shrink-0">
              <Shield className="w-3 h-3" /> {teamShield}
            </span>
          )}
        </div>

        <div
          data-testid="combat-log-bar"
          className="text-[11px] text-amber-100/90 bg-slate-900/80 rounded-lg px-2 py-1 truncate border border-slate-800"
        >
          {lastLog}
        </div>
      </div>

      {/* Hero Skill Bar (3v3 Individual HP + Mana) */}
      <HeroSkillBar
        heroes={heroes}
        floatingDamages={floatingDamages}
        highlightedHeroId={highlightedSkillHeroId}
        disabled={isBusy || boardPaused || battleOutcome !== 'none'}
        onCastSkill={castHeroSkill}
      />

      {/* Match-3 Board */}
      <Match3Board
        board={board}
        disabled={isBusy || boardPaused || battleOutcome !== 'none'}
        comboCount={comboCount}
        highlightedCoords={highlightedCoords}
        boardEffects={boardEffects}
        invalidSwapCoords={invalidSwapCoords}
        onSwap={(a, b) => {
          void attemptSwap(a, b);
        }}
      />

      {/* Victory / Defeat Modal (shown once post-battle dialogue finishes) */}
      {battleOutcome !== 'none' && !activeDialogue && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-black/75 p-4">
          <div className="w-full max-w-xs rounded-2xl border-2 border-amber-400 bg-slate-950 p-5 text-center shadow-2xl">
            <div className="text-2xl font-black text-amber-300">
              {battleOutcome === 'victory' ? '🏆 CHIẾN THẮNG!' : '💀 THẤT BẠI'}
            </div>
            <p className="mt-2 text-xs text-slate-300">
              {battleOutcome === 'victory'
                ? 'Nhận thưởng Vàng, Sách Binh Pháp, Ngọc Đột Phá & mở khóa chương tiếp theo!'
                : 'Đội hình đã kiệt sức. Hãy nâng cấp tướng hoặc thử lại chiến thuật khác!'}
            </p>
            <div className="mt-4 flex gap-2">
              <button
                type="button"
                onClick={enterLobby}
                className="flex-1 rounded-xl bg-amber-500 hover:bg-amber-400 py-2 text-sm font-black text-slate-950"
              >
                Về Sảnh Chính
              </button>
              <button
                type="button"
                onClick={() => startCampaignStage(activeStage.id)}
                className="rounded-xl bg-slate-800 hover:bg-slate-700 px-3 py-2 text-sm font-bold text-white"
              >
                Đánh Lại
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
