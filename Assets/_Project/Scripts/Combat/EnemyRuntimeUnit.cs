using UnityEngine;
using LoanTheKyNgoc.Core;
using LoanTheKyNgoc.Data;

namespace LoanTheKyNgoc.Combat
{
    public class EnemyRuntimeUnit
    {
        public EnemyDataSO Data { get; }
        public int CenterColumn { get; }
        public int ColumnWidth { get; }

        public int MaxHp { get; }
        public int CurrentHp { get; private set; }
        public int TurnsUntilAttack { get; private set; }
        public int TurnsElapsed { get; private set; }

        public bool HasTriggeredHalfHpPhase { get; set; }
        public int BurnTurns { get; set; }
        public int BurnDamagePerTurn { get; set; }
        public int CharmTurns { get; set; }

        public bool IsDead => CurrentHp <= 0;
        public float HpRatio => MaxHp > 0 ? (float)CurrentHp / MaxHp : 0f;

        public EnemyRuntimeUnit(EnemyDataSO data, int centerColumn, int columnWidth)
        {
            Data = data;
            CenterColumn = Mathf.Clamp(centerColumn, 0, 6);
            ColumnWidth = Mathf.Clamp(columnWidth, 1, 5);
            MaxHp = Mathf.Max(1, data.MaxHp);
            CurrentHp = MaxHp;
            TurnsUntilAttack = Mathf.Max(1, data.AttackIntervalTurns);
        }

        public bool OccupiesColumn(int col)
        {
            int half = ColumnWidth / 2;
            int minCol = CenterColumn - half;
            int maxCol = minCol + ColumnWidth - 1;
            return col >= minCol && col <= maxCol;
        }

        public int TakeDamage(int rawAmount)
        {
            int dmg = Mathf.Max(1, rawAmount);
            CurrentHp = Mathf.Max(0, CurrentHp - dmg);
            return dmg;
        }

        public int TickBurn()
        {
            if (IsDead || BurnTurns <= 0) return 0;
            BurnTurns--;
            return TakeDamage(BurnDamagePerTurn);
        }

        public bool TickAttackCountdown()
        {
            if (IsDead) return false;

            TurnsElapsed++;
            if (CharmTurns > 0)
            {
                CharmTurns--;
                return false;
            }

            TurnsUntilAttack--;
            if (TurnsUntilAttack <= 0)
            {
                TurnsUntilAttack = Mathf.Max(1, Data.AttackIntervalTurns);
                return true;
            }

            return false;
        }
    }
}
