import React, { useEffect } from 'react';
import { BattleScreen } from './components/battle/BattleScreen';
import { DialogueOverlay } from './components/dialogue/DialogueOverlay';
import { LobbyScreen } from './components/lobby/LobbyScreen';
import { useGameStore } from './store/useGameStore';

export const App: React.FC = () => {
  const { screen, toastMessage, setToast } = useGameStore();

  useEffect(() => {
    if (!toastMessage) return;
    const t = window.setTimeout(() => setToast(null), 2800);
    return () => window.clearTimeout(t);
  }, [toastMessage, setToast]);

  return (
    <div className="min-h-screen w-full bg-[#07060b] flex justify-center">
      <main className="relative w-full max-w-[480px] min-h-screen overflow-x-hidden shadow-2xl shadow-black border-x border-amber-500/15">
        {screen === 'lobby' ? <LobbyScreen /> : <BattleScreen />}
        <DialogueOverlay />

        {toastMessage && (
          <div
            data-testid="toast-banner"
            className="fixed top-3 left-1/2 -translate-x-1/2 z-[60] max-w-[440px] w-[92%] rounded-xl border border-amber-300/70 bg-slate-950/95 px-3.5 py-2 text-center text-xs font-bold text-amber-200 shadow-2xl"
          >
            {toastMessage}
          </div>
        )}
      </main>
    </div>
  );
};

export default App;
