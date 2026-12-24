using UnityEngine;
using LoanTheKyNgoc.Core;

namespace LoanTheKyNgoc.Data
{
    [CreateAssetMenu(fileName = "Enemy_", menuName = "LoanTheKyNgoc/Enemy Data")]
    public class EnemyDataSO : ScriptableObject
    {
        [SerializeField] private string enemyId;
        [SerializeField] private string enemyName;
        [SerializeField] private ElementType element = ElementType.Fire;
        [SerializeField] private bool isBoss;
        [SerializeField] private BossArchetype bossArchetype = BossArchetype.None;

        [Header("Combat Stats")]
        [SerializeField] private int maxHp = 1200;
        [SerializeField] private int atk = 110;
        [SerializeField] private int def = 40;
        [SerializeField] private int attackIntervalTurns = 2;

        [Header("Mid-Battle Trigger")]
        [SerializeField] private string midBattleDialogueId;

        public string EnemyId => enemyId;
        public string EnemyName => enemyName;
        public ElementType Element => element;
        public bool IsBoss => isBoss;
        public BossArchetype BossArchetype => bossArchetype;
        public int MaxHp => maxHp;
        public int Atk => atk;
        public int Def => def;
        public int AttackIntervalTurns => attackIntervalTurns;
        public string MidBattleDialogueId => midBattleDialogueId;

        public void Configure(
            string id,
            string nameVal,
            ElementType elem,
            bool boss,
            BossArchetype archetype,
            int hp,
            int attack,
            int defense,
            int intervalTurns,
            string midDialogueId = "")
        {
            enemyId = id;
            enemyName = nameVal;
            element = elem;
            isBoss = boss;
            bossArchetype = archetype;
            maxHp = hp;
            atk = attack;
            def = defense;
            attackIntervalTurns = Mathf.Max(1, intervalTurns);
            midBattleDialogueId = midDialogueId;
        }
    }
}
