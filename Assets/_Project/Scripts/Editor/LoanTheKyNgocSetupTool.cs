#if UNITY_EDITOR
using System.Collections.Generic;
using System.IO;
using UnityEditor;
using UnityEditor.SceneManagement;
using UnityEngine;
using UnityEngine.SceneManagement;
using LoanTheKyNgoc.Combat;
using LoanTheKyNgoc.Core;
using LoanTheKyNgoc.Data;

namespace LoanTheKyNgoc.Editor
{
    public class LoanTheKyNgocSetupTool : EditorWindow
    {
        private const string DataRoot = "Assets/_Project/Data";
        private const string BattleScenePath = "Assets/_Project/Scenes/02_Battle.unity";

        [MenuItem("Tools/Loan The Ky Ngoc/Generate Starter Assets & Test Scene")]
        public static void OpenWindow()
        {
            GetWindow<LoanTheKyNgocSetupTool>("Loan The Ky Ngoc Setup");
        }

        private void OnGUI()
        {
            GUILayout.Label("Loan The Ky Ngoc - Setup Tool", EditorStyles.boldLabel);
            GUILayout.Space(8);

            if (GUILayout.Button("1. Generate Hero & Stage Data (SO Assets)", GUILayout.Height(38)))
            {
                GenerateStarterAssets();
            }

            GUILayout.Space(6);

            if (GUILayout.Button("2. Build Playable Battle Scene (02_Battle.unity)", GUILayout.Height(38)))
            {
                BuildPlayableBattleScene();
            }

            GUILayout.Space(10);
            EditorGUILayout.HelpBox(
                "Bam nut 1 de tao day du ScriptableObject (5 Danh Tuong, Nhanh Chuyen Chuc, 5 Chuong). Sau do bam nut 2 de dung scene 02_Battle.unity va bam Play de choi thu ngay!",
                MessageType.Info);
        }

        public static (List<HeroDataSO> heroes, List<StageConfigSO> stages) GenerateStarterAssets()
        {
            EnsureDir($"{DataRoot}/Skills");
            EnsureDir($"{DataRoot}/Classes");
            EnsureDir($"{DataRoot}/Heroes");
            EnsureDir($"{DataRoot}/Stages");
            EnsureDir($"{DataRoot}/Enemies");

            var (memHeroes, memStages) = BattleSceneBuilder.CreateInMemoryStarterData();
            var savedHeroes = new List<HeroDataSO>();
            var savedStages = new List<StageConfigSO>();

            foreach (var h in memHeroes)
            {
                SkillDataSO activeAsset = null;
                if (h.ActiveSkill != null)
                {
                    activeAsset = SaveOrReplaceAsset(h.ActiveSkill, $"{DataRoot}/Skills/{h.ActiveSkill.SkillId}.asset");
                }

                var savedBranches = new List<ClassBranchSO>();
                if (h.ClassBranches != null)
                {
                    foreach (var b in h.ClassBranches)
                    {
                        if (b == null) continue;
                        savedBranches.Add(SaveOrReplaceAsset(b, $"{DataRoot}/Classes/{b.BranchId}.asset"));
                    }
                }

                var heroCopy = ScriptableObject.CreateInstance<HeroDataSO>();
                heroCopy.Configure(
                    h.HeroId, h.HeroName, h.Title, h.Element, h.BaseRarity,
                    h.BaseAtk, h.BaseInt, h.BaseDef, h.BaseHp, h.BaseMaxMana,
                    activeAsset, null, savedBranches.ToArray());

                savedHeroes.Add(SaveOrReplaceAsset(heroCopy, $"{DataRoot}/Heroes/{h.HeroId}.asset"));
            }

            foreach (var st in memStages)
            {
                var savedSlots = new List<EnemySpawnSlot>();
                foreach (var slot in st.Enemies)
                {
                    var enemyAsset = SaveOrReplaceAsset(slot.enemyData, $"{DataRoot}/Enemies/{slot.enemyData.EnemyId}.asset");
                    savedSlots.Add(new EnemySpawnSlot
                    {
                        enemyData = enemyAsset,
                        centerColumn = slot.centerColumn,
                        columnWidth = slot.columnWidth
                    });
                }

                var stageCopy = ScriptableObject.CreateInstance<StageConfigSO>();
                stageCopy.Configure(
                    st.ChapterNumber, st.StageId, st.StageName, st.Weather,
                    new List<InitialObstaclePlacement>(st.InitialObstacles),
                    savedSlots,
                    st.PreBattleDialogueId, st.MidBattleDialogueId, st.PostBattleDialogueId);

                savedStages.Add(SaveOrReplaceAsset(stageCopy, $"{DataRoot}/Stages/{st.StageId}.asset"));
            }

            AssetDatabase.SaveAssets();
            AssetDatabase.Refresh();
            Debug.Log($"[LoanTheKyNgoc] Da tao xong {savedHeroes.Count} Tuong va {savedStages.Count} Chuong trong {DataRoot}/");
            return (savedHeroes, savedStages);
        }

        public static void BuildPlayableBattleScene()
        {
            var (heroes, stages) = GenerateStarterAssets();
            EnsureDir("Assets/_Project/Scenes");

            Scene scene = EditorSceneManager.NewScene(NewSceneSetup.EmptyScene, NewSceneMode.Single);
            BattleSceneBuilder.BuildPlayableBattleHierarchy(heroes, stages);
            EditorSceneManager.SaveScene(scene, BattleScenePath);
            AssetDatabase.Refresh();

            Debug.Log($"[LoanTheKyNgoc] Da dung xong scene chien dau tai: {BattleScenePath}. Bam Play de choi thu Chuong 1!");
        }

        private static T SaveOrReplaceAsset<T>(T instance, string path) where T : Object
        {
            if (File.Exists(path))
            {
                AssetDatabase.DeleteAsset(path);
            }

            AssetDatabase.CreateAsset(instance, path);
            return AssetDatabase.LoadAssetAtPath<T>(path);
        }

        private static void EnsureDir(string path)
        {
            if (!Directory.Exists(path))
            {
                Directory.CreateDirectory(path);
            }
        }
    }
}
#endif
