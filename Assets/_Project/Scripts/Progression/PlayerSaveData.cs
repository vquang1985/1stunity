using System;
using System.Collections.Generic;

namespace LoanTheKyNgoc.Progression
{
    [Serializable]
    public class HeroInstance
    {
        public string heroId;
        public int level = 1;
        public int stars = 3;
        public int shards = 0;
        public string selectedBranchId = string.Empty;
        public int affinity = 0;

        public bool IsPassiveUnlocked => stars >= 3;
        public int ManaDiscount => stars >= 4 ? 2 : 0;
    }

    [Serializable]
    public class PlayerSaveData
    {
        public int gold = 10000;
        public int strategyBooks = 100;       // Sach Binh Phap
        public int breakthroughGems = 50;     // Ngoc Dot Pha
        public int promotionSeals = 5;        // Binh Phu Chuyen Chuc
        public int recruitScrolls = 10;       // Chieu Hien Lenh
        public int highestUnlockedChapter = 1;
        public List<HeroInstance> heroes = new List<HeroInstance>();

        public HeroInstance GetHero(string heroId)
        {
            for (int i = 0; i < heroes.Count; i++)
            {
                if (heroes[i].heroId == heroId)
                {
                    return heroes[i];
                }
            }

            return null;
        }
    }
}
