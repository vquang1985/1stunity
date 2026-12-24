using UnityEngine;
using LoanTheKyNgoc.Core;

namespace LoanTheKyNgoc.Data
{
    [CreateAssetMenu(fileName = "Hero_", menuName = "LoanTheKyNgoc/Hero Data")]
    public class HeroDataSO : ScriptableObject
    {
        [Header("Identity")]
        [SerializeField] private string heroId;
        [SerializeField] private string heroName;
        [SerializeField] private string title;
        [SerializeField] private ElementType element = ElementType.Water;
        [SerializeField] private int baseRarity = 3;

        [Header("Base Stats (Level 1)")]
        [SerializeField] private int baseAtk = 120;
        [SerializeField] private int baseInt = 100;
        [SerializeField] private int baseDef = 60;
        [SerializeField] private int baseHp = 900;
        [SerializeField] private int baseMaxMana = 7;

        [Header("Skills & Promotion")]
        [SerializeField] private SkillDataSO activeSkill;
        [SerializeField] private SkillDataSO passiveSkill;
        [SerializeField] private ClassBranchSO[] classBranches = new ClassBranchSO[2];

        public string HeroId => heroId;
        public string HeroName => heroName;
        public string Title => title;
        public ElementType Element => element;
        public int BaseRarity => baseRarity;
        public int BaseAtk => baseAtk;
        public int BaseInt => baseInt;
        public int BaseDef => baseDef;
        public int BaseHp => baseHp;
        public int BaseMaxMana => baseMaxMana;
        public SkillDataSO ActiveSkill => activeSkill;
        public SkillDataSO PassiveSkill => passiveSkill;
        public ClassBranchSO[] ClassBranches => classBranches;

        public void Configure(
            string id,
            string nameVal,
            string heroTitle,
            ElementType elem,
            int rarity,
            int atk,
            int intel,
            int def,
            int hp,
            int maxMana,
            SkillDataSO active,
            SkillDataSO passive,
            ClassBranchSO[] branches)
        {
            heroId = id;
            heroName = nameVal;
            title = heroTitle;
            element = elem;
            baseRarity = rarity;
            baseAtk = atk;
            baseInt = intel;
            baseDef = def;
            baseHp = hp;
            baseMaxMana = maxMana;
            activeSkill = active;
            passiveSkill = passive;
            classBranches = branches ?? new ClassBranchSO[0];
        }
    }
}
