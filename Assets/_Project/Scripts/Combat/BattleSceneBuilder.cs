using System.Collections.Generic;
using UnityEngine;
using UnityEngine.EventSystems;
using UnityEngine.UI;
using LoanTheKyNgoc.Core;
using LoanTheKyNgoc.Data;
using LoanTheKyNgoc.Dialogue;
using LoanTheKyNgoc.Match3;

namespace LoanTheKyNgoc.Combat
{
    public static class BattleSceneBuilder
    {
        [RuntimeInitializeOnLoadMethod(RuntimeInitializeLoadType.AfterSceneLoad)]
        private static void AutoBootstrapIfEmptyScene()
        {
#if UNITY_6000_0_OR_NEWER
            if (Object.FindFirstObjectByType<BattleManager>() != null) return;
#else
            if (Object.FindObjectOfType<BattleManager>() != null) return;
#endif
            var (heroes, stages) = CreateInMemoryStarterData();
            BuildPlayableBattleHierarchy(heroes, stages);
        }

        public static BattleManager BuildPlayableBattleHierarchy(List<HeroDataSO> heroes, List<StageConfigSO> stages)
        {
            EnsureCameraAndEventSystem();

            var canvasObj = new GameObject("BattleCanvas");
            var canvas = canvasObj.AddComponent<Canvas>();
            canvas.renderMode = RenderMode.ScreenSpaceOverlay;
            canvas.sortingOrder = 0;

            var scaler = canvasObj.AddComponent<CanvasScaler>();
            scaler.uiScaleMode = CanvasScaler.ScaleMode.ScaleWithScreenSize;
            scaler.referenceResolution = new Vector2(720f, 1280f);
            scaler.matchWidthOrHeight = 1.0f;

            canvasObj.AddComponent<GraphicRaycaster>();

            // Root Background
            var bgPanel = CreatePanel(canvasObj.transform, "Background", Vector2.zero, Vector2.one, new Color(0.08f, 0.10f, 0.15f, 1f));
            bgPanel.GetComponent<Image>().raycastTarget = false;

            // Top Header & Quick Chapter Switcher
            var topBar = CreatePanel(canvasObj.transform, "TopBar", new Vector2(0f, 0.90f), new Vector2(1f, 1f), new Color(0.11f, 0.14f, 0.22f, 0.95f));
            Text stageHeaderText = CreateText(topBar.transform, "StageHeader", "Chuong 1: Khan Vang Noi Day", 20, TextAnchor.UpperCenter, new Vector2(0f, 0.48f), new Vector2(1f, 0.96f));

            var chapterBar = new GameObject("ChapterButtons");
            chapterBar.transform.SetParent(topBar.transform, false);
            var cbRect = chapterBar.AddComponent<RectTransform>();
            cbRect.anchorMin = new Vector2(0.02f, 0.04f);
            cbRect.anchorMax = new Vector2(0.98f, 0.46f);
            cbRect.offsetMin = Vector2.zero;
            cbRect.offsetMax = Vector2.zero;
            var cbLayout = chapterBar.AddComponent<HorizontalLayoutGroup>();
            cbLayout.spacing = 6f;
            cbLayout.childAlignment = TextAnchor.MiddleCenter;
            cbLayout.childForceExpandWidth = true;
            cbLayout.childForceExpandHeight = true;

            // Battle Area (Upper Half)
            var battleArea = CreatePanel(canvasObj.transform, "BattleArea", new Vector2(0.02f, 0.66f), new Vector2(0.98f, 0.89f), new Color(0.12f, 0.16f, 0.24f, 0.85f));
            var enemyContainer = new GameObject("EnemyContainer");
            enemyContainer.transform.SetParent(battleArea.transform, false);
            var ecRect = enemyContainer.AddComponent<RectTransform>();
            ecRect.anchorMin = new Vector2(0.02f, 0.30f);
            ecRect.anchorMax = new Vector2(0.98f, 0.96f);
            ecRect.offsetMin = Vector2.zero;
            ecRect.offsetMax = Vector2.zero;
            var ecLayout = enemyContainer.AddComponent<HorizontalLayoutGroup>();
            ecLayout.spacing = 12f;
            ecLayout.childAlignment = TextAnchor.MiddleCenter;
            ecLayout.childControlWidth = false;
            ecLayout.childControlHeight = false;

            Text teamHpText = CreateText(battleArea.transform, "TeamHpText", "HP Doi: 4500 / 4500", 18, TextAnchor.MiddleLeft, new Vector2(0.03f, 0.15f), new Vector2(0.45f, 0.30f));
            teamHpText.color = new Color(0.45f, 0.98f, 0.55f, 1f);

            Text combatLogText = CreateText(battleArea.transform, "CombatLogText", "Ghep 3 vien ngoc cung mau de tan cong!", 15, TextAnchor.MiddleLeft, new Vector2(0.03f, 0.02f), new Vector2(0.97f, 0.16f));
            combatLogText.color = new Color(1f, 0.94f, 0.65f, 1f);

            // Hero Bar (Middle)
            var heroBar = CreatePanel(canvasObj.transform, "HeroBar", new Vector2(0.02f, 0.55f), new Vector2(0.98f, 0.65f), new Color(0.10f, 0.13f, 0.20f, 0.92f));
            var hbLayout = heroBar.AddComponent<HorizontalLayoutGroup>();
            hbLayout.spacing = 8f;
            hbLayout.padding = new RectOffset(8, 8, 6, 6);
            hbLayout.childAlignment = TextAnchor.MiddleCenter;
            hbLayout.childControlWidth = false;
            hbLayout.childControlHeight = false;

            // Match-3 Board (Lower Half)
            var boardPanel = CreatePanel(canvasObj.transform, "Match3Board", new Vector2(0.04f, 0.02f), new Vector2(0.96f, 0.54f), new Color(0.06f, 0.08f, 0.12f, 0.96f));
            var boardView = boardPanel.AddComponent<BoardView>();
            boardView.ConfigureContainer(boardPanel.GetComponent<RectTransform>(), 78f, 6f);

            // Dialogue Overlay
            var dialogueOverlay = CreatePanel(canvasObj.transform, "DialogueOverlay", Vector2.zero, Vector2.one, new Color(0.04f, 0.05f, 0.09f, 0.80f));
            Image dlgBg = dialogueOverlay.GetComponent<Image>();

            Image leftPortrait = CreatePortrait(dialogueOverlay.transform, "LeftPortrait", new Vector2(0.05f, 0.34f), new Vector2(0.32f, 0.72f));
            Image centerPortrait = CreatePortrait(dialogueOverlay.transform, "CenterPortrait", new Vector2(0.36f, 0.34f), new Vector2(0.64f, 0.72f));
            centerPortrait.gameObject.SetActive(false);
            Image rightPortrait = CreatePortrait(dialogueOverlay.transform, "RightPortrait", new Vector2(0.68f, 0.34f), new Vector2(0.95f, 0.72f));

            var dlgBox = CreatePanel(dialogueOverlay.transform, "DialogueBox", new Vector2(0.04f, 0.04f), new Vector2(0.96f, 0.32f), new Color(0.10f, 0.12f, 0.18f, 0.96f));
            Text speakerText = CreateText(dlgBox.transform, "SpeakerText", "Trieu Van", 24, TextAnchor.UpperLeft, new Vector2(0.04f, 0.74f), new Vector2(0.96f, 0.95f));
            speakerText.color = new Color(1f, 0.86f, 0.32f, 1f);
            Text bodyText = CreateText(dlgBox.transform, "BodyText", "...", 21, TextAnchor.UpperLeft, new Vector2(0.04f, 0.22f), new Vector2(0.96f, 0.72f));

            Button continueBtn = CreateButton(dlgBox.transform, "ContinueButton", "Tiep tuc >>", new Vector2(0.68f, 0.05f), new Vector2(0.96f, 0.22f), new Color(0.20f, 0.52f, 0.86f, 1f));

            var choiceContainer = new GameObject("ChoiceContainer");
            choiceContainer.transform.SetParent(dialogueOverlay.transform, false);
            var ccRect = choiceContainer.AddComponent<RectTransform>();
            ccRect.anchorMin = new Vector2(0.08f, 0.36f);
            ccRect.anchorMax = new Vector2(0.92f, 0.62f);
            ccRect.offsetMin = Vector2.zero;
            ccRect.offsetMax = Vector2.zero;
            var ccLayout = choiceContainer.AddComponent<VerticalLayoutGroup>();
            ccLayout.spacing = 12f;
            ccLayout.childAlignment = TextAnchor.MiddleCenter;
            ccLayout.childControlWidth = false;
            ccLayout.childControlHeight = false;

            var dialogueManager = canvasObj.AddComponent<DialogueManager>();
            dialogueManager.ConfigureUI(dialogueOverlay, dlgBg, leftPortrait, centerPortrait, rightPortrait, speakerText, bodyText, continueBtn, choiceContainer.transform);

            // Result Overlay
            var resultOverlay = CreatePanel(canvasObj.transform, "ResultOverlay", new Vector2(0.12f, 0.36f), new Vector2(0.88f, 0.64f), new Color(0.09f, 0.11f, 0.17f, 0.97f));
            Text resultTitle = CreateText(resultOverlay.transform, "ResultTitle", "CHIEN THANG!", 34, TextAnchor.MiddleCenter, new Vector2(0.05f, 0.45f), new Vector2(0.95f, 0.90f));
            resultTitle.color = new Color(1f, 0.88f, 0.28f, 1f);
            Button restartBtn = CreateButton(resultOverlay.transform, "RestartButton", "Choi Lai Man Nay", new Vector2(0.20f, 0.12f), new Vector2(0.80f, 0.36f), new Color(0.22f, 0.66f, 0.34f, 1f));
            resultOverlay.SetActive(false);

            // BattleManager
            var battleManager = canvasObj.AddComponent<BattleManager>();
            battleManager.ConfigureReferences(
                boardView,
                dialogueManager,
                enemyContainer.transform,
                heroBar.transform,
                stageHeaderText,
                teamHpText,
                combatLogText,
                resultOverlay,
                resultTitle,
                restartBtn,
                heroes,
                stages);

            // Wire Chapter switcher + Quick 4*/Promote smoke test button (serializable across saved scenes)
            for (int i = 0; i < stages.Count; i++)
            {
                Button chBtn = CreateLayoutButton(chapterBar.transform, $"Ch{i + 1}", new Color(0.20f, 0.26f, 0.38f, 1f));
                var hook = chBtn.gameObject.AddComponent<BattleToolbarButton>();
                hook.ConfigureStage(battleManager, i);
            }

            Button testPromoteBtn = CreateLayoutButton(chapterBar.transform, "4*/ChuyenChuc", new Color(0.56f, 0.32f, 0.16f, 1f));
            var promoteHook = testPromoteBtn.gameObject.AddComponent<BattleToolbarButton>();
            promoteHook.ConfigurePromoteTest(battleManager);

            return battleManager;
        }

        public static (List<HeroDataSO> heroes, List<StageConfigSO> stages) CreateInMemoryStarterData()
        {
            var skills = new Dictionary<string, SkillDataSO>();
            skills["trieuvan"] = CreateSkill("skill_trieuvan", "Long Dam Thuong", "Bien 3 ngoc thanh Thuy + sat thuong don.", false, new List<SkillEffectEntry>
            {
                new SkillEffectEntry { effectType = SkillEffectType.ConvertGemColor, targetElement = ElementType.Water, count = 3 },
                new SkillEffectEntry { effectType = SkillEffectType.DealSingleDamage, powerMultiplier = 2.2f }
            });
            skills["giacat"] = CreateSkill("skill_giacat", "Bat Quai Tran", "Xao ban co tao combo 4 + xoa May Mu.", false, new List<SkillEffectEntry>
            {
                new SkillEffectEntry { effectType = SkillEffectType.ClearObstacle, targetObstacle = ObstacleType.Fog },
                new SkillEffectEntry { effectType = SkillEffectType.ShuffleAndCreateCombo4, targetElement = ElementType.Wood }
            });
            skills["lubo"] = CreateSkill("skill_lubo", "Thien Ha Vo Song", "Kich no toan bo ngoc Am + sat thuong lon.", false, new List<SkillEffectEntry>
            {
                new SkillEffectEntry { effectType = SkillEffectType.DetonateElementGems, targetElement = ElementType.Dark },
                new SkillEffectEntry { effectType = SkillEffectType.DealAllDamage, powerMultiplier = 1.8f }
            });
            skills["chudu"] = CreateSkill("skill_chudu", "Hoa Thieu Xich Bich", "Thieu dot 3 luot + tao 1 Bom 3x3 he Hoa.", false, new List<SkillEffectEntry>
            {
                new SkillEffectEntry { effectType = SkillEffectType.ApplyBurn, powerMultiplier = 0.8f, durationTurns = 3 },
                new SkillEffectEntry { effectType = SkillEffectType.SpawnBomb3x3, targetElement = ElementType.Fire }
            });
            skills["dieuthuyen"] = CreateSkill("skill_dieuthuyen", "Be Nguyet Tu Hoa", "Hoi mau theo ngoc Quang + Me Hoac dich.", false, new List<SkillEffectEntry>
            {
                new SkillEffectEntry { effectType = SkillEffectType.HealTeam, powerMultiplier = 1.8f, targetElement = ElementType.Light },
                new SkillEffectEntry { effectType = SkillEffectType.ApplyCharm, durationTurns = 1 }
            });

            var bLongKy = ScriptableObject.CreateInstance<ClassBranchSO>();
            bLongKy.Configure("branch_longky", "Long Ky Tuong", "Tu dong truy kich khi Combo >= 4.", 0.25f, 0.10f, 0.10f, 0.15f, 4, 0.65f);
            var bHoVe = ScriptableObject.CreateInstance<ClassBranchSO>();
            bHoVe.Configure("branch_hove", "Ho Ve Tuong", "Tang DEF va HP vuot troi.", 0.10f, 0.05f, 0.30f, 0.25f);

            var bNgoaLong = ScriptableObject.CreateInstance<ClassBranchSO>();
            bNgoaLong.Configure("branch_ngoalong", "Ngoa Long Quan Su", "Tang INT va kha nang ho tro.", 0.10f, 0.30f, 0.10f, 0.15f);
            var bKyMon = ScriptableObject.CreateInstance<ClassBranchSO>();
            bKyMon.Configure("branch_kymon", "Ky Mon Thien Su", "Tang ATK va kha nang pha tran.", 0.20f, 0.22f, 0.10f, 0.10f);

            var heroes = new List<HeroDataSO>
            {
                CreateHero("hero_trieuvan", "Trieu Van", "Thuong Son Tu Long", ElementType.Water, 4, 150, 110, 80, 1100, 7, skills["trieuvan"], null, new[] { bLongKy, bHoVe }),
                CreateHero("hero_giacatluong", "Gia Cat Luong", "Ngoa Long Tien Sinh", ElementType.Wood, 5, 130, 180, 70, 980, 10, skills["giacat"], null, new[] { bNgoaLong, bKyMon }),
                CreateHero("hero_lubo", "Lu Bo", "Chien Than", ElementType.Dark, 5, 195, 80, 85, 1200, 13, skills["lubo"], null, null),
                CreateHero("hero_chudu", "Chu Du", "Dai Do Doc", ElementType.Fire, 5, 165, 165, 72, 1020, 10, skills["chudu"], null, null),
                CreateHero("hero_dieuthuyen", "Dieu Thuyen", "Tuyet The Giai Nhan", ElementType.Light, 4, 115, 175, 68, 950, 7, skills["dieuthuyen"], null, null)
            };

            var eKhanVang = CreateEnemy("enemy_khanvang", "Tuong Khan Vang", ElementType.Fire, false, BossArchetype.None, 950, 110, 30, 2);
            var eLuBo = CreateEnemy("boss_lubo", "Boss Lu Bo", ElementType.Dark, true, BossArchetype.LuBo_HoLaoQuan, 2400, 180, 55, 2, "Ch2_MidBattle_LuBo50HP");
            var eDongTrac = CreateEnemy("boss_dongtrac", "Boss Dong Trac", ElementType.Wood, true, BossArchetype.DongTrac_TruongAn, 2600, 170, 60, 2);
            var eOSao = CreateEnemy("boss_osao", "Tuong Giu Kho O Sao", ElementType.Fire, true, BossArchetype.OSao_QuanDo, 2800, 165, 50, 2);
            var eXichBich = CreateEnemy("boss_xichbich", "Thuy Quan Tao Thao", ElementType.Wood, true, BossArchetype.XichBich_Boss, 3200, 195, 65, 2);

            var stages = new List<StageConfigSO>
            {
                CreateStage(1, "Ch1_Stage1", "Chuong 1: Khan Vang Noi Day", WeatherType.None,
                    new List<InitialObstaclePlacement>
                    {
                        new InitialObstaclePlacement { position = new Vector2Int(1, 2), obstacleType = ObstacleType.WoodCrate, obstacleHp = 1 },
                        new InitialObstaclePlacement { position = new Vector2Int(5, 2), obstacleType = ObstacleType.WoodCrate, obstacleHp = 1 }
                    },
                    new List<EnemySpawnSlot> { new EnemySpawnSlot { enemyData = eKhanVang, centerColumn = 3, columnWidth = 3 } },
                    "Ch1_Scene1", "Ch1_MidBattle", "Ch1_PostBattle"),

                CreateStage(2, "Ch2_Stage1", "Chuong 2: Ho Lao Quan (Lu Bo)", WeatherType.None,
                    new List<InitialObstaclePlacement>(),
                    new List<EnemySpawnSlot> { new EnemySpawnSlot { enemyData = eLuBo, centerColumn = 3, columnWidth = 3 } },
                    "", "Ch2_MidBattle_LuBo50HP", ""),

                CreateStage(3, "Ch3_Stage1", "Chuong 3: Truong An (Dong Trac)", WeatherType.None,
                    new List<InitialObstaclePlacement>
                    {
                        new InitialObstaclePlacement { position = new Vector2Int(2, 3), obstacleType = ObstacleType.Fog, obstacleHp = 1 },
                        new InitialObstaclePlacement { position = new Vector2Int(3, 3), obstacleType = ObstacleType.Fog, obstacleHp = 1 },
                        new InitialObstaclePlacement { position = new Vector2Int(4, 3), obstacleType = ObstacleType.Fog, obstacleHp = 1 }
                    },
                    new List<EnemySpawnSlot> { new EnemySpawnSlot { enemyData = eDongTrac, centerColumn = 3, columnWidth = 3 } },
                    "", "", ""),

                CreateStage(4, "Ch4_Stage1", "Chuong 4: Quan Do - O Sao", WeatherType.None,
                    new List<InitialObstaclePlacement>
                    {
                        new InitialObstaclePlacement { position = new Vector2Int(1, 4), obstacleType = ObstacleType.Ice, obstacleHp = 1 },
                        new InitialObstaclePlacement { position = new Vector2Int(5, 4), obstacleType = ObstacleType.Ice, obstacleHp = 1 },
                        new InitialObstaclePlacement { position = new Vector2Int(3, 5), obstacleType = ObstacleType.CountdownBarrel, obstacleHp = 1, countdownTurns = 4 }
                    },
                    new List<EnemySpawnSlot> { new EnemySpawnSlot { enemyData = eOSao, centerColumn = 3, columnWidth = 3 } },
                    "", "", ""),

                CreateStage(5, "Ch5_Stage1", "Chuong 5: Dai Chien Xich Bich", WeatherType.SoutheastWind,
                    new List<InitialObstaclePlacement>
                    {
                        new InitialObstaclePlacement { position = new Vector2Int(2, 2), obstacleType = ObstacleType.WoodCrate, obstacleHp = 2 },
                        new InitialObstaclePlacement { position = new Vector2Int(4, 2), obstacleType = ObstacleType.WoodCrate, obstacleHp = 2 }
                    },
                    new List<EnemySpawnSlot> { new EnemySpawnSlot { enemyData = eXichBich, centerColumn = 3, columnWidth = 5 } },
                    "", "", "")
            };

            return (heroes, stages);
        }

        private static SkillDataSO CreateSkill(string id, string name, string desc, bool passive, List<SkillEffectEntry> effects)
        {
            var so = ScriptableObject.CreateInstance<SkillDataSO>();
            so.Configure(id, name, desc, passive, effects);
            return so;
        }

        private static HeroDataSO CreateHero(string id, string name, string title, ElementType elem, int rarity, int atk, int intel, int def, int hp, int mana, SkillDataSO active, SkillDataSO passive, ClassBranchSO[] branches)
        {
            var so = ScriptableObject.CreateInstance<HeroDataSO>();
            so.Configure(id, name, title, elem, rarity, atk, intel, def, hp, mana, active, passive, branches);
            return so;
        }

        private static EnemyDataSO CreateEnemy(string id, string name, ElementType elem, bool boss, BossArchetype arch, int hp, int atk, int def, int interval, string midDlg = "")
        {
            var so = ScriptableObject.CreateInstance<EnemyDataSO>();
            so.Configure(id, name, elem, boss, arch, hp, atk, def, interval, midDlg);
            return so;
        }

        private static StageConfigSO CreateStage(int ch, string id, string name, WeatherType weather, List<InitialObstaclePlacement> obs, List<EnemySpawnSlot> enemies, string pre, string mid, string post)
        {
            var so = ScriptableObject.CreateInstance<StageConfigSO>();
            so.Configure(ch, id, name, weather, obs, enemies, pre, mid, post);
            return so;
        }

        private static void EnsureCameraAndEventSystem()
        {
            if (Camera.main == null)
            {
                var camObj = new GameObject("Main Camera");
                camObj.tag = "MainCamera";
                var cam = camObj.AddComponent<Camera>();
                cam.orthographic = true;
                cam.clearFlags = CameraClearFlags.SolidColor;
                cam.backgroundColor = new Color(0.07f, 0.09f, 0.14f, 1f);
                camObj.AddComponent<AudioListener>();
            }

#if UNITY_6000_0_OR_NEWER
            EventSystem es = Object.FindFirstObjectByType<EventSystem>();
#else
            EventSystem es = Object.FindObjectOfType<EventSystem>();
#endif
            if (es == null)
            {
                var esObj = new GameObject("EventSystem");
                es = esObj.AddComponent<EventSystem>();
            }

            if (es.GetComponent<BaseInputModule>() == null)
            {
#if ENABLE_INPUT_SYSTEM
                es.gameObject.AddComponent<UnityEngine.InputSystem.UI.InputSystemUIInputModule>();
#else
                es.gameObject.AddComponent<StandaloneInputModule>();
#endif
            }
        }

        private static GameObject CreatePanel(Transform parent, string name, Vector2 anchorMin, Vector2 anchorMax, Color color)
        {
            var obj = new GameObject(name);
            obj.transform.SetParent(parent, false);
            var rect = obj.AddComponent<RectTransform>();
            rect.anchorMin = anchorMin;
            rect.anchorMax = anchorMax;
            rect.offsetMin = Vector2.zero;
            rect.offsetMax = Vector2.zero;

            var img = obj.AddComponent<Image>();
            img.sprite = ProceduralArt.GetRoundedRectSprite();
            img.type = Image.Type.Sliced;
            img.color = color;
            return obj;
        }

        private static Image CreatePortrait(Transform parent, string name, Vector2 anchorMin, Vector2 anchorMax)
        {
            var obj = CreatePanel(parent, name, anchorMin, anchorMax, new Color(0.45f, 0.65f, 0.85f, 0.95f));
            obj.GetComponent<Image>().raycastTarget = false;
            return obj.GetComponent<Image>();
        }

        private static Text CreateText(Transform parent, string name, string content, int fontSize, TextAnchor alignment, Vector2 anchorMin, Vector2 anchorMax)
        {
            var obj = new GameObject(name);
            obj.transform.SetParent(parent, false);
            var rect = obj.AddComponent<RectTransform>();
            rect.anchorMin = anchorMin;
            rect.anchorMax = anchorMax;
            rect.offsetMin = Vector2.zero;
            rect.offsetMax = Vector2.zero;

            var txt = obj.AddComponent<Text>();
            txt.font = ProceduralArt.GetDefaultFont();
            txt.fontSize = fontSize;
            txt.fontStyle = FontStyle.Bold;
            txt.alignment = alignment;
            txt.color = Color.white;
            txt.text = content;
            txt.raycastTarget = false;
            return txt;
        }

        private static Button CreateButton(Transform parent, string name, string label, Vector2 anchorMin, Vector2 anchorMax, Color color)
        {
            var obj = CreatePanel(parent, name, anchorMin, anchorMax, color);
            var btn = obj.AddComponent<Button>();
            CreateText(obj.transform, "Label", label, 18, TextAnchor.MiddleCenter, Vector2.zero, Vector2.one);
            return btn;
        }

        private static Button CreateLayoutButton(Transform parent, string label, Color color)
        {
            var obj = new GameObject("Btn_" + label);
            obj.transform.SetParent(parent, false);
            obj.AddComponent<RectTransform>();
            var img = obj.AddComponent<Image>();
            img.sprite = ProceduralArt.GetRoundedRectSprite();
            img.type = Image.Type.Sliced;
            img.color = color;
            var btn = obj.AddComponent<Button>();
            CreateText(obj.transform, "Label", label, 15, TextAnchor.MiddleCenter, Vector2.zero, Vector2.one);
            return btn;
        }
    }
}
