import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { ChevronRight } from 'lucide-react';
import { useGameStore } from '../../store/useGameStore';
import { HeroAvatar, resolvePortraitHeroId } from '../common/HeroAvatar';

export const DialogueOverlay: React.FC = () => {
  const { activeDialogue, dialogueLineIndex, advanceDialogue, selectDialogueChoice } = useGameStore();
  const [visibleChars, setVisibleChars] = useState(0);

  const currentLine = activeDialogue?.lines[dialogueLineIndex] ?? null;
  const fullText = currentLine?.text ?? '';
  const isTyping = visibleChars < fullText.length;

  useEffect(() => {
    setVisibleChars(0);
    if (!fullText) return;
    const timer = window.setInterval(() => {
      setVisibleChars((prev) => {
        if (prev >= fullText.length) {
          window.clearInterval(timer);
          return prev;
        }
        return prev + 2;
      });
    }, 18);
    return () => window.clearInterval(timer);
  }, [activeDialogue?.sceneId, dialogueLineIndex, fullText]);

  if (!activeDialogue || !currentLine) return null;

  const hasChoices = Boolean(currentLine.choices && currentLine.choices.length > 0);
  const vfx = currentLine.vfx ?? '';
  const { heroId: portraitHeroId, rarity: portraitRarity } = resolvePortraitHeroId(currentLine.portraitId);

  const handleBoxClick = () => {
    if (isTyping) {
      setVisibleChars(fullText.length);
      return;
    }
    if (!hasChoices) {
      advanceDialogue();
    }
  };

  return (
    <div
      data-testid="dialogue-overlay"
      className={`fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-2 ${
        vfx === 'ScreenShake' ? 'animate-screen-shake' : ''
      } ${vfx === 'GlitchEffect' ? 'animate-glitch' : ''}`}
    >
      <div className="relative flex flex-col justify-between w-full max-w-[464px] h-[94vh] max-h-[820px] rounded-2xl overflow-hidden border border-amber-500/40 bg-gradient-to-b from-slate-900/95 via-slate-950/95 to-black p-4 shadow-2xl">
        {/* VFX Tint Layer */}
        {vfx === 'RedFlash' && <div className="pointer-events-none absolute inset-0 bg-red-600/20 animate-pulse" />}
        {vfx === 'FlashWhite' && <div className="pointer-events-none absolute inset-0 bg-white/15 animate-pulse" />}
        {vfx === 'FireStorm_FullScreen' && (
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-orange-600/25 via-transparent to-red-600/15" />
        )}

        {/* Scene Badge */}
        <div className="relative z-10 flex items-center justify-between text-[11px] text-amber-300/90 font-bold">
          <span>📜 {activeDialogue.sceneId}</span>
          <span className="text-slate-400">
            {dialogueLineIndex + 1} / {activeDialogue.lines.length}
          </span>
        </div>

        {/* 3 Portrait Positions: Left / Center / Right */}
        <div className="relative z-10 grid grid-cols-3 items-end gap-2 my-auto py-4">
          {(['Left', 'Center', 'Right'] as const).map((pos) => {
            const isActive = currentLine.position === pos;
            return (
              <motion.div
                key={pos}
                animate={{ scale: isActive ? 1.06 : 0.85, opacity: isActive ? 1 : 0.2 }}
                className="flex flex-col items-center"
              >
                {isActive ? (
                  <>
                    <HeroAvatar heroId={portraitHeroId} rarity={portraitRarity} size="xl" className="shadow-2xl" />
                    <span className="mt-1.5 px-2 py-0.5 rounded-full bg-amber-500/20 border border-amber-400/50 text-[10px] font-extrabold text-amber-200 truncate max-w-full">
                      {currentLine.speaker}
                    </span>
                  </>
                ) : (
                  <div className="w-24 h-24 rounded-2xl border border-slate-800 bg-slate-900/60 flex items-center justify-center text-slate-700 text-xl font-black">
                    •
                  </div>
                )}
              </motion.div>
            );
          })}
        </div>

        {/* Choices */}
        {hasChoices && !isTyping && (
          <div className="relative z-20 flex flex-col gap-2 mb-3">
            {currentLine.choices!.map((choice, idx) => (
              <button
                key={choice.label}
                type="button"
                data-testid={`dialogue-choice-${idx}`}
                onClick={() => selectDialogueChoice(idx)}
                className="w-full rounded-xl border border-amber-400/70 bg-gradient-to-r from-amber-900/80 to-red-950/90 hover:from-amber-700/80 hover:to-red-900 px-3 py-2.5 text-left text-xs font-bold text-amber-50 shadow-lg transition-all"
              >
                {choice.label}
              </button>
            ))}
          </div>
        )}

        {/* Dialogue Box */}
        <div
          onClick={handleBoxClick}
          className="relative z-10 cursor-pointer rounded-2xl border border-amber-500/50 bg-slate-950/95 p-4 shadow-xl"
        >
          <div className="inline-block rounded-md bg-amber-500/20 border border-amber-400/50 px-2.5 py-0.5 text-xs font-extrabold text-amber-300 mb-2">
            {currentLine.speaker}
          </div>
          <p className="min-h-[68px] text-sm leading-relaxed text-amber-50">
            {fullText.slice(0, visibleChars)}
          </p>

          {!hasChoices && (
            <div className="mt-2 flex justify-end">
              <button
                type="button"
                data-testid="dialogue-continue-btn"
                onClick={(e) => {
                  e.stopPropagation();
                  handleBoxClick();
                }}
                className="inline-flex items-center gap-1 rounded-lg bg-amber-500 hover:bg-amber-400 px-3 py-1.5 text-xs font-black text-slate-950"
              >
                {isTyping ? 'Hiện hết' : 'Tiếp tục'} <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
