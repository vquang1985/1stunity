using System;
using System.Collections.Generic;
using UnityEngine;
using LoanTheKyNgoc.Core;
using LoanTheKyNgoc.Data;

namespace LoanTheKyNgoc.Progression
{
    public class ProgressionManager
    {
        private readonly PlayerSaveData _saveData;
        private readonly Dictionary<string, HeroDataSO> _heroCatalog = new Dictionary<string, HeroDataSO>();
        private readonly System.Random _rng = new System.Random();

        public PlayerSaveData SaveData => _saveData;

        public ProgressionManager(PlayerSaveData saveData, IEnumerable<HeroDataSO> catalog)
        {
            _saveData = saveData ?? SaveSystem.CreateDefaultSave();
            if (catalog != null)
            {
                foreach (var h in catalog)
                {
                    if (h != null && !string.IsNullOrEmpty(h.HeroId))
                    {
                        _heroCatalog[h.HeroId] = h;
                    }
                }
            }
        }

        public bool LevelUpHero(string heroId, int levels = 1)
        {
            var inst = _saveData.GetHero(heroId);
            if (inst == null || levels <= 0) return false;

            int bookCost = levels * 2;
            if (_saveData.strategyBooks < bookCost)
            {
                return false;
            }

            _saveData.strategyBooks -= bookCost;
            inst.level = Mathf.Min(100, inst.level + levels);
            SaveSystem.Save(_saveData);
            return true;
        }

        public bool StarUpHero(string heroId)
        {
            var inst = _saveData.GetHero(heroId);
            if (inst == null || inst.stars >= 6) return false;

            int shardCost = inst.stars * 10;
            int gemCost = inst.stars * 5;
            if (inst.shards < shardCost || _saveData.breakthroughGems < gemCost)
            {
                return false;
            }

            inst.shards -= shardCost;
            _saveData.breakthroughGems -= gemCost;
            inst.stars++;
            SaveSystem.Save(_saveData);
            return true;
        }

        public bool PromoteHeroClass(string heroId, string branchId)
        {
            var inst = _saveData.GetHero(heroId);
            if (inst == null) return false;

            if (inst.level < 40 || inst.stars < 4)
            {
                return false;
            }

            if (_saveData.promotionSeals < 1)
            {
                return false;
            }

            if (_heroCatalog.TryGetValue(heroId, out var heroData) && heroData.ClassBranches != null)
            {
                bool found = false;
                foreach (var b in heroData.ClassBranches)
                {
                    if (b != null && b.BranchId == branchId)
                    {
                        found = true;
                        break;
                    }
                }

                if (!found) return false;
            }

            _saveData.promotionSeals -= 1;
            inst.selectedBranchId = branchId;
            SaveSystem.Save(_saveData);
            GameEvents.RaiseHeroPromoted(heroId, branchId);
            return true;
        }

        public void AddAffinity(string heroId, int delta)
        {
            var inst = _saveData.GetHero(heroId);
            if (inst == null) return;

            inst.affinity += delta;
            SaveSystem.Save(_saveData);
            GameEvents.RaiseAffinityChanged(heroId, delta);
        }

        public List<string> RecruitHero(int pullCount)
        {
            var results = new List<string>();
            if (pullCount <= 0 || _saveData.recruitScrolls < pullCount || _heroCatalog.Count == 0)
            {
                return results;
            }

            var pool = new List<HeroDataSO>(_heroCatalog.Values);
            _saveData.recruitScrolls -= pullCount;

            for (int i = 0; i < pullCount; i++)
            {
                int roll = _rng.Next(100);
                int targetRarity = roll < 10 ? 5 : (roll < 40 ? 4 : 3);
                var filtered = pool.FindAll(h => h.BaseRarity == targetRarity);
                if (filtered.Count == 0) filtered = pool;

                HeroDataSO picked = filtered[_rng.Next(filtered.Count)];
                var existing = _saveData.GetHero(picked.HeroId);
                if (existing != null)
                {
                    int bonusShards = targetRarity * 10;
                    existing.shards += bonusShards;
                    results.Add($"{picked.HeroName} (Trung -> +{bonusShards} Manh)");
                }
                else
                {
                    _saveData.heroes.Add(new HeroInstance
                    {
                        heroId = picked.HeroId,
                        level = 1,
                        stars = picked.BaseRarity,
                        shards = 0
                    });
                    results.Add($"{picked.HeroName} ({picked.BaseRarity}*) - MOI!");
                }
            }

            SaveSystem.Save(_saveData);
            return results;
        }
    }
}
