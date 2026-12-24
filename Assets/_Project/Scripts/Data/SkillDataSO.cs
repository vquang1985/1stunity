using System;
using System.Collections.Generic;
using UnityEngine;
using LoanTheKyNgoc.Core;

namespace LoanTheKyNgoc.Data
{
    [Serializable]
    public struct SkillEffectEntry
    {
        public SkillEffectType effectType;
        public float powerMultiplier;
        public int count;
        public int durationTurns;
        public ElementType targetElement;
        public ObstacleType targetObstacle;
    }

    [CreateAssetMenu(fileName = "Skill_", menuName = "LoanTheKyNgoc/Skill Data")]
    public class SkillDataSO : ScriptableObject
    {
        [SerializeField] private string skillId;
        [SerializeField] private string skillName;
        [TextArea] [SerializeField] private string description;
        [SerializeField] private bool isPassive;
        [SerializeField] private List<SkillEffectEntry> effects = new List<SkillEffectEntry>();

        public string SkillId => skillId;
        public string SkillName => skillName;
        public string Description => description;
        public bool IsPassive => isPassive;
        public IReadOnlyList<SkillEffectEntry> Effects => effects;

        public void Configure(string id, string nameVal, string desc, bool passive, List<SkillEffectEntry> effectList)
        {
            skillId = id;
            skillName = nameVal;
            description = desc;
            isPassive = passive;
            effects = effectList ?? new List<SkillEffectEntry>();
        }
    }
}
