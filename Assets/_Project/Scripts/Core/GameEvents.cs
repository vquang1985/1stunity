using System;
using System.Collections.Generic;
using UnityEngine;

namespace LoanTheKyNgoc.Core
{
    public struct MatchResolvedPayload
    {
        public int ComboStep;
        public Dictionary<ElementType, int> ClearedByElement;
        public Dictionary<int, Dictionary<ElementType, int>> ClearedByColumnAndElement;
        public int TotalClearedCount;
        public int LargestGroupSize;
    }

    public static class GameEvents
    {
        public static event Action<MatchResolvedPayload> OnMatchResolved;
        public static event Action<string, string> OnHeroSkillUsed;
        public static event Action<string, string> OnBossPhaseTriggered;
        public static event Action<string> OnDialogueStarted;
        public static event Action<string> OnDialogueEnded;
        public static event Action<string> OnGameplayTrigger;
        public static event Action<string, string> OnHeroPromoted;
        public static event Action<string, int> OnAffinityChanged;
        public static event Action<BattleState> OnBattleStateChanged;
        public static event Action<string> OnCombatLog;

        public static void RaiseMatchResolved(MatchResolvedPayload payload) => OnMatchResolved?.Invoke(payload);
        public static void RaiseHeroSkillUsed(string heroId, string skillName) => OnHeroSkillUsed?.Invoke(heroId, skillName);
        public static void RaiseBossPhaseTriggered(string bossId, string dialogueSceneId) => OnBossPhaseTriggered?.Invoke(bossId, dialogueSceneId);
        public static void RaiseDialogueStarted(string sceneId) => OnDialogueStarted?.Invoke(sceneId);
        public static void RaiseDialogueEnded(string sceneId) => OnDialogueEnded?.Invoke(sceneId);
        public static void RaiseGameplayTrigger(string triggerKey) => OnGameplayTrigger?.Invoke(triggerKey);
        public static void RaiseHeroPromoted(string heroId, string branchId) => OnHeroPromoted?.Invoke(heroId, branchId);
        public static void RaiseAffinityChanged(string heroId, int delta) => OnAffinityChanged?.Invoke(heroId, delta);
        public static void RaiseBattleStateChanged(BattleState state) => OnBattleStateChanged?.Invoke(state);
        public static void RaiseCombatLog(string message) => OnCombatLog?.Invoke(message);
    }
}
