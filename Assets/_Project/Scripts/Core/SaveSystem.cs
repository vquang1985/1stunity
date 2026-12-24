using System;
using System.IO;
using Newtonsoft.Json;
using UnityEngine;
using LoanTheKyNgoc.Progression;

namespace LoanTheKyNgoc.Core
{
    public static class SaveSystem
    {
        private const string SaveFileName = "savegame.json";

        public static string SavePath => Path.Combine(Application.persistentDataPath, SaveFileName);

        public static void Save(PlayerSaveData data)
        {
            if (data == null) return;

            try
            {
                string json = JsonConvert.SerializeObject(data, Formatting.Indented);
                File.WriteAllText(SavePath, json);
            }
            catch (Exception ex)
            {
                Debug.LogError($"[SaveSystem] Khong the luu file save: {ex.Message}");
            }
        }

        public static PlayerSaveData Load()
        {
            if (!File.Exists(SavePath))
            {
                return CreateDefaultSave();
            }

            try
            {
                string json = File.ReadAllText(SavePath);
                var data = JsonConvert.DeserializeObject<PlayerSaveData>(json);
                return data ?? CreateDefaultSave();
            }
            catch (Exception ex)
            {
                Debug.LogWarning($"[SaveSystem] Loi doc file save, tao du lieu moi: {ex.Message}");
                return CreateDefaultSave();
            }
        }

        public static PlayerSaveData CreateDefaultSave()
        {
            var data = new PlayerSaveData
            {
                gold = 10000,
                strategyBooks = 120,
                breakthroughGems = 60,
                promotionSeals = 3,
                recruitScrolls = 10,
                highestUnlockedChapter = 5
            };

            data.heroes.Add(new HeroInstance { heroId = "hero_trieuvan", level = 1, stars = 3, shards = 40 });
            data.heroes.Add(new HeroInstance { heroId = "hero_giacatluong", level = 1, stars = 3, shards = 20 });
            data.heroes.Add(new HeroInstance { heroId = "hero_lubo", level = 1, stars = 3, shards = 20 });
            data.heroes.Add(new HeroInstance { heroId = "hero_chudu", level = 1, stars = 3, shards = 20 });
            data.heroes.Add(new HeroInstance { heroId = "hero_dieuthuyen", level = 1, stars = 3, shards = 20 });

            return data;
        }
    }
}
