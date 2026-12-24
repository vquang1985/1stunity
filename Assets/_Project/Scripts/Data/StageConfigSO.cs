using System;
using System.Collections.Generic;
using UnityEngine;
using LoanTheKyNgoc.Core;

namespace LoanTheKyNgoc.Data
{
    [Serializable]
    public struct InitialObstaclePlacement
    {
        public Vector2Int position;
        public ObstacleType obstacleType;
        public int obstacleHp;
        public int countdownTurns;
    }

    [Serializable]
    public struct EnemySpawnSlot
    {
        public EnemyDataSO enemyData;
        [Range(0, 6)] public int centerColumn;
        [Range(1, 5)] public int columnWidth;
    }

    [CreateAssetMenu(fileName = "Stage_", menuName = "LoanTheKyNgoc/Stage Config")]
    public class StageConfigSO : ScriptableObject
    {
        [Header("Stage Info")]
        [SerializeField] private int chapterNumber = 1;
        [SerializeField] private string stageId = "Ch1_Stage1";
        [SerializeField] private string stageName = "Chuong 1: Khan Vang Noi Day";
        [SerializeField] private WeatherType weather = WeatherType.None;

        [Header("Board Obstacles")]
        [SerializeField] private List<InitialObstaclePlacement> initialObstacles = new List<InitialObstaclePlacement>();

        [Header("Enemies")]
        [SerializeField] private List<EnemySpawnSlot> enemies = new List<EnemySpawnSlot>();

        [Header("Dialogue Scene IDs")]
        [SerializeField] private string preBattleDialogueId;
        [SerializeField] private string midBattleDialogueId;
        [SerializeField] private string postBattleDialogueId;

        public int ChapterNumber => chapterNumber;
        public string StageId => stageId;
        public string StageName => stageName;
        public WeatherType Weather => weather;
        public IReadOnlyList<InitialObstaclePlacement> InitialObstacles => initialObstacles;
        public IReadOnlyList<EnemySpawnSlot> Enemies => enemies;
        public string PreBattleDialogueId => preBattleDialogueId;
        public string MidBattleDialogueId => midBattleDialogueId;
        public string PostBattleDialogueId => postBattleDialogueId;

        public void Configure(
            int chapter,
            string id,
            string nameVal,
            WeatherType stageWeather,
            List<InitialObstaclePlacement> obstacles,
            List<EnemySpawnSlot> enemySlots,
            string preDialogue,
            string midDialogue,
            string postDialogue)
        {
            chapterNumber = chapter;
            stageId = id;
            stageName = nameVal;
            weather = stageWeather;
            initialObstacles = obstacles ?? new List<InitialObstaclePlacement>();
            enemies = enemySlots ?? new List<EnemySpawnSlot>();
            preBattleDialogueId = preDialogue;
            midBattleDialogueId = midDialogue;
            postBattleDialogueId = postDialogue;
        }
    }
}
