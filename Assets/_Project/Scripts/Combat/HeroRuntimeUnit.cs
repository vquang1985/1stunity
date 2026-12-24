using UnityEngine;
using LoanTheKyNgoc.Core;
using LoanTheKyNgoc.Data;
using LoanTheKyNgoc.Progression;

namespace LoanTheKyNgoc.Combat
{
    public class HeroRuntimeUnit
    {
        public HeroDataSO Data { get; }
        public HeroInstance Instance { get; }
        public ClassBranchSO ActiveBranch { get; private set; }

        public int MaxHp { get; private set; }
        public int Atk { get; private set; }
        public int Int { get; private set; }
        public int Def { get; private set; }
        public int MaxMana { get; private set; }
        public int CurrentMana { get; private set; }

        public float AtkBuffMultiplier { get; set; } = 1.0f;
        public int AtkBuffTurns { get; set; }
        public bool ImmuneToControl { get; set; }

        public bool IsManaFull => CurrentMana >= MaxMana;

        public HeroRuntimeUnit(HeroDataSO data, HeroInstance instance)
        {
            Data = data;
            Instance = instance ?? new HeroInstance { heroId = data.HeroId, level = 1, stars = data.BaseRarity };
            RecalculateStats();
            CurrentMana = 0;
        }

        public void RecalculateStats()
        {
            float levelFactor = 1f + (Instance.level - 1) * 0.06f;
            float starFactor = 1f + (Instance.stars - 1) * 0.15f;

            ActiveBranch = null;
            float atkPct = 0f, intPct = 0f, defPct = 0f, hpPct = 0f;

            if (!string.IsNullOrEmpty(Instance.selectedBranchId) && Data.ClassBranches != null)
            {
                foreach (var b in Data.ClassBranches)
                {
                    if (b != null && b.BranchId == Instance.selectedBranchId)
                    {
                        ActiveBranch = b;
                        atkPct = b.AtkBonusPercent;
                        intPct = b.IntBonusPercent;
                        defPct = b.DefBonusPercent;
                        hpPct = b.HpBonusPercent;
                        break;
                    }
                }
            }

            MaxHp = Mathf.RoundToInt(Data.BaseHp * levelFactor * starFactor * (1f + hpPct));
            Atk = Mathf.RoundToInt(Data.BaseAtk * levelFactor * starFactor * (1f + atkPct));
            Int = Mathf.RoundToInt(Data.BaseInt * levelFactor * starFactor * (1f + intPct));
            Def = Mathf.RoundToInt(Data.BaseDef * levelFactor * starFactor * (1f + defPct));

            // 4-star automatically reduces MaxMana by 2 gems (min 3)
            MaxMana = Mathf.Max(3, Data.BaseMaxMana - Instance.ManaDiscount);
            CurrentMana = Mathf.Min(CurrentMana, MaxMana);
        }

        public bool AddMana(int amount)
        {
            if (amount <= 0) return false;
            bool wasFull = IsManaFull;
            CurrentMana = Mathf.Min(MaxMana, CurrentMana + amount);
            return !wasFull && IsManaFull;
        }

        public void ConsumeMana()
        {
            CurrentMana = 0;
        }

        public void TickTurnBuffs()
        {
            if (AtkBuffTurns > 0)
            {
                AtkBuffTurns--;
                if (AtkBuffTurns <= 0)
                {
                    AtkBuffMultiplier = 1.0f;
                }
            }
        }
    }
}
