using UnityEngine;

namespace LoanTheKyNgoc.Data
{
    [CreateAssetMenu(fileName = "Class_", menuName = "LoanTheKyNgoc/Class Branch")]
    public class ClassBranchSO : ScriptableObject
    {
        [SerializeField] private string branchId;
        [SerializeField] private string branchName;
        [TextArea] [SerializeField] private string passiveDescription;
        [SerializeField] private float atkBonusPercent;
        [SerializeField] private float intBonusPercent;
        [SerializeField] private float defBonusPercent;
        [SerializeField] private float hpBonusPercent;
        [SerializeField] private int followUpMinCombo = 0;
        [SerializeField] private float followUpAtkMultiplier = 0.5f;

        public string BranchId => branchId;
        public string BranchName => branchName;
        public string PassiveDescription => passiveDescription;
        public float AtkBonusPercent => atkBonusPercent;
        public float IntBonusPercent => intBonusPercent;
        public float DefBonusPercent => defBonusPercent;
        public float HpBonusPercent => hpBonusPercent;
        public int FollowUpMinCombo => followUpMinCombo;
        public float FollowUpAtkMultiplier => followUpAtkMultiplier;

        public void Configure(
            string id,
            string nameVal,
            string desc,
            float atkPct,
            float intPct,
            float defPct,
            float hpPct,
            int followUpCombo = 0,
            float followUpMult = 0.5f)
        {
            branchId = id;
            branchName = nameVal;
            passiveDescription = desc;
            atkBonusPercent = atkPct;
            intBonusPercent = intPct;
            defBonusPercent = defPct;
            hpBonusPercent = hpPct;
            followUpMinCombo = followUpCombo;
            followUpAtkMultiplier = followUpMult;
        }
    }
}
