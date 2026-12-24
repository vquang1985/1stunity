using System.Collections;
using System.Collections.Generic;
using UnityEngine;
using UnityEngine.UI;
using LoanTheKyNgoc.Core;
using LoanTheKyNgoc.Data;
using LoanTheKyNgoc.Dialogue;
using LoanTheKyNgoc.Match3;
using LoanTheKyNgoc.Progression;

namespace LoanTheKyNgoc.Combat
{
    public class BattleManager : MonoBehaviour
    {
        [Header("Scene References")]
        [SerializeField] private BoardView boardView;
        [SerializeField] private DialogueManager dialogueManager;
        [SerializeField] private Transform enemyContainer;
        [SerializeField] private Transform heroBarContainer;
        [SerializeField] private Text stageHeaderText;
        [SerializeField] private Text teamHpText;
        [SerializeField] private Text combatLogText;
        [SerializeField] private GameObject resultOverlay;
        [SerializeField] private Text resultTitleText;
        [SerializeField] private Button restartStageButton;

        [Header("Data Assets")]
        [SerializeField] private List<HeroDataSO> heroTeamData = new List<HeroDataSO>();
        [SerializeField] private List<StageConfigSO> availableStages = new List<StageConfigSO>();
        [SerializeField] private int currentStageIndex = 0;

        public BattleState State { get; private set; } = BattleState.DialoguePause;
        public WeatherType ActiveWeather { get; private set; } = WeatherType.None;
        public ProgressionManager Progression { get; private set; }

        private readonly List<HeroRuntimeUnit> _heroes = new List<HeroRuntimeUnit>();
        private readonly List<EnemyRuntimeUnit> _enemies = new List<EnemyRuntimeUnit>();
        private readonly List<Text> _enemyStatusTexts = new List<Text>();
        private readonly List<Image> _enemyHpBars = new List<Image>();
        private readonly List<Text> _heroCardTexts = new List<Text>();
        private readonly List<Image> _heroManaBars = new List<Image>();
        private readonly List<Button> _heroButtons = new List<Button>();

        private int _teamMaxHp;
        private int _teamCurrentHp;
        private bool _midBattleHeroDialogueShown;
        private StageConfigSO _currentStage;
        private string _highlightedHeroId;

        public void ConfigureReferences(
            BoardView board,
            DialogueManager dialogue,
            Transform enemyRoot,
            Transform heroRoot,
            Text headerTxt,
            Text hpTxt,
            Text logTxt,
            GameObject resOverlay,
            Text resTitle,
            Button restartBtn,
            List<HeroDataSO> heroes,
            List<StageConfigSO> stages)
        {
            if (boardView != null)
            {
                boardView.OnPlayerTurnSequenceCompleted -= HandlePlayerTurnSequenceCompleted;
            }

            boardView = board;
            if (boardView != null && isActiveAndEnabled)
            {
                boardView.OnPlayerTurnSequenceCompleted += HandlePlayerTurnSequenceCompleted;
            }

            dialogueManager = dialogue;
            enemyContainer = enemyRoot;
            heroBarContainer = heroRoot;
            stageHeaderText = headerTxt;
            teamHpText = hpTxt;
            combatLogText = logTxt;
            resultOverlay = resOverlay;
            resultTitleText = resTitle;
            restartStageButton = restartBtn;
            heroTeamData = heroes ?? new List<HeroDataSO>();
            availableStages = stages ?? new List<StageConfigSO>();
        }

        private void OnEnable()
        {
            GameEvents.OnMatchResolved += HandleMatchResolved;
            GameEvents.OnGameplayTrigger += HandleGameplayTrigger;
            GameEvents.OnAffinityChanged += HandleAffinityChanged;
            GameEvents.OnCombatLog += HandleCombatLog;
            if (boardView != null)
            {
                boardView.OnPlayerTurnSequenceCompleted += HandlePlayerTurnSequenceCompleted;
            }
        }

        private void OnDisable()
        {
            GameEvents.OnMatchResolved -= HandleMatchResolved;
            GameEvents.OnGameplayTrigger -= HandleGameplayTrigger;
            GameEvents.OnAffinityChanged -= HandleAffinityChanged;
            GameEvents.OnCombatLog -= HandleCombatLog;
            if (boardView != null)
            {
                boardView.OnPlayerTurnSequenceCompleted -= HandlePlayerTurnSequenceCompleted;
            }
        }

        private void Start()
        {
            if (restartStageButton != null)
            {
                restartStageButton.onClick.AddListener(() => LoadStage(currentStageIndex));
            }

            PlayerSaveData save = SaveSystem.Load();
            Progression = new ProgressionManager(save, heroTeamData);
            LoadStage(currentStageIndex);
        }

        public void LoadStage(int stageIndex)
        {
            if (availableStages == null || availableStages.Count == 0)
            {
                Debug.LogWarning("[BattleManager] Chua co StageConfigSO nao duoc gan.");
                return;
            }

            currentStageIndex = Mathf.Clamp(stageIndex, 0, availableStages.Count - 1);
            _currentStage = availableStages[currentStageIndex];
            ActiveWeather = _currentStage.Weather;
            _midBattleHeroDialogueShown = false;
            _highlightedHeroId = string.Empty;

            if (resultOverlay != null)
            {
                resultOverlay.SetActive(false);
            }

            BuildTeamRuntime();
            BuildEnemyRuntime();
            if (boardView != null)
            {
                boardView.InitializeBoard(_currentStage);
            }

            BuildBattleUI();
            RefreshAllUI();

            if (!string.IsNullOrEmpty(_currentStage.PreBattleDialogueId) && dialogueManager != null)
            {
                SetBattleState(BattleState.DialoguePause);
                dialogueManager.PlayScene(_currentStage.PreBattleDialogueId, () =>
                {
                    SetBattleState(BattleState.PlayerInput);
                });
            }
            else
            {
                SetBattleState(BattleState.PlayerInput);
            }
        }

        public void QuickTestStarUpAndPromoteTrieuVan()
        {
            if (Progression == null) return;
            var inst = Progression.SaveData.GetHero("hero_trieuvan");
            if (inst == null) return;

            if (inst.stars < 4)
            {
                inst.shards = Mathf.Max(inst.shards, 50);
                Progression.StarUpHero("hero_trieuvan");
                HandleCombatLog($"[TEST] Nang Trieu Van len {inst.stars}*! MaxMana giam con {Mathf.Max(3, _heroes[0].Data.BaseMaxMana - inst.ManaDiscount)}!");
            }
            else if (string.IsNullOrEmpty(inst.selectedBranchId))
            {
                inst.level = Mathf.Max(inst.level, 40);
                Progression.PromoteHeroClass("hero_trieuvan", "branch_longky");
                HandleCombatLog("[TEST] Chuyen chuc Trieu Van -> Long Ky Tuong (Lv40, 4*) & da luu Save!");
            }

            foreach (var h in _heroes)
            {
                h.RecalculateStats();
            }

            RefreshAllUI();
        }

        private void BuildTeamRuntime()
        {
            _heroes.Clear();
            _teamMaxHp = 0;

            foreach (var heroData in heroTeamData)
            {
                if (heroData == null) continue;
                var inst = Progression.SaveData.GetHero(heroData.HeroId);
                if (inst == null)
                {
                    inst = new HeroInstance { heroId = heroData.HeroId, level = 1, stars = heroData.BaseRarity };
                    Progression.SaveData.heroes.Add(inst);
                }

                var unit = new HeroRuntimeUnit(heroData, inst);
                _heroes.Add(unit);
                _teamMaxHp += unit.MaxHp;
            }

            _teamMaxHp = Mathf.Max(500, _teamMaxHp);
            _teamCurrentHp = _teamMaxHp;
        }

        private void BuildEnemyRuntime()
        {
            _enemies.Clear();
            if (_currentStage == null || _currentStage.Enemies == null) return;

            foreach (var slot in _currentStage.Enemies)
            {
                if (slot.enemyData == null) continue;
                _enemies.Add(new EnemyRuntimeUnit(slot.enemyData, slot.centerColumn, slot.columnWidth));
            }
        }

        private void HandleMatchResolved(MatchResolvedPayload payload)
        {
            if (State == BattleState.Victory || State == BattleState.Defeat) return;

            float comboFactor = 1.0f + Mathf.Max(0, payload.ComboStep - 1) * 0.15f;

            // 1. Heal from Heart gems
            if (payload.ClearedByElement != null && payload.ClearedByElement.TryGetValue(ElementType.Heart, out int heartCount) && heartCount > 0)
            {
                int heal = Mathf.RoundToInt(heartCount * 65 * comboFactor);
                HealTeam(heal);
                HandleCombatLog($"An {heartCount} ngoc Tam (Combo x{payload.ComboStep}) -> Hoi {heal} HP!");
            }

            // 2. Column-based damage & Mana gain (with Ghost Tile x2 Mana!)
            if (payload.ClearedByColumnAndElement != null)
            {
                foreach (var colEntry in payload.ClearedByColumnAndElement)
                {
                    int col = colEntry.Key;
                    foreach (var elemEntry in colEntry.Value)
                    {
                        ElementType elem = elemEntry.Key;
                        int count = elemEntry.Value;
                        if (elem == ElementType.Heart || elem == ElementType.None || count <= 0) continue;

                        HeroRuntimeUnit attacker = FindHeroByElement(elem);
                        if (attacker == null) continue;

                        EnemyRuntimeUnit directTarget = FindAliveEnemyInColumn(col);
                        bool isGhostTile = directTarget == null;
                        EnemyRuntimeUnit target = directTarget ?? FindNearestAliveEnemy(col);

                        int manaGain = isGhostTile ? count * 2 : count;
                        bool justFilled = attacker.AddMana(manaGain);

                        if (justFilled && attacker.Data.HeroId == "hero_trieuvan" && !_midBattleHeroDialogueShown &&
                            _currentStage != null && !string.IsNullOrEmpty(_currentStage.MidBattleDialogueId) &&
                            _currentStage.ChapterNumber == 1)
                        {
                            _midBattleHeroDialogueShown = true;
                            TriggerMidBattleDialogue(_currentStage.MidBattleDialogueId);
                        }

                        if (target != null)
                        {
                            float baseGemFactor = 1.0f + Mathf.Max(0, payload.LargestGroupSize - 3) * 0.25f;
                            float elemFactor = ElementChart.GetMultiplier(elem, target.Data.Element);
                            float weatherFactor = ElementChart.GetWeatherMultiplier(elem, ActiveWeather);

                            float raw = (attacker.Atk * attacker.AtkBuffMultiplier * baseGemFactor * comboFactor * elemFactor * weatherFactor) - (target.Data.Def * 0.5f);
                            int finalDmg = Mathf.Max(10, Mathf.RoundToInt(raw * (count / 3f)));
                            target.TakeDamage(finalDmg);

                            string advTag = elemFactor > 1.05f ? " [KHAC HE 1.5x!]" : (elemFactor < 0.95f ? " [bi khac 0.75x]" : "");
                            string ghostTag = isGhostTile ? " [Ghost x2 Mana]" : "";
                            HandleCombatLog($"{attacker.Data.HeroName} ban cot {col + 1} -> {target.Data.EnemyName} -{finalDmg} HP{advTag}{ghostTag}");
                        }
                    }
                }
            }

            CheckBossHalfHpPhases();
            RefreshAllUI();
        }

        private void HandlePlayerTurnSequenceCompleted(int finalCombo)
        {
            StartCoroutine(PostPlayerTurnRoutine(finalCombo));
        }

        private IEnumerator PostPlayerTurnRoutine(int finalCombo)
        {
            SetBattleState(BattleState.HeroAction);

            // Check class promotion passive: Long Ky Tuong follow-up on combo >= 4
            foreach (var h in _heroes)
            {
                if (h.ActiveBranch != null && h.ActiveBranch.FollowUpMinCombo > 0 && finalCombo >= h.ActiveBranch.FollowUpMinCombo)
                {
                    var target = FindNearestAliveEnemy(3);
                    if (target != null)
                    {
                        int bonusDmg = Mathf.Max(20, Mathf.RoundToInt(h.Atk * h.ActiveBranch.FollowUpAtkMultiplier));
                        target.TakeDamage(bonusDmg);
                        HandleCombatLog($"[Noi tai {h.ActiveBranch.BranchName}] {h.Data.HeroName} truy kich {target.Data.EnemyName} -{bonusDmg} HP!");
                    }
                }

                h.TickTurnBuffs();
            }

            RefreshAllUI();
            if (CheckVictoryOrDefeat()) yield break;

            // Wait if a mid-battle dialogue is currently open
            while (dialogueManager != null && dialogueManager.IsPlaying)
            {
                yield return null;
            }

            yield return ExecuteEnemyTurnRoutine();
        }

        private IEnumerator ExecuteEnemyTurnRoutine()
        {
            SetBattleState(BattleState.EnemyTurn);
            yield return new WaitForSeconds(0.25f);

            // Tick CountdownBarrels (Chapter 4 O Sao)
            if (boardView != null && boardView.Model != null)
            {
                int explodedBarrels = boardView.Model.TickCountdownBarrels();
                if (explodedBarrels > 0)
                {
                    int barrelDmg = explodedBarrels * 180;
                    DamageTeam(barrelDmg);
                    HandleCombatLog($"[O Sao] {explodedBarrels} Thung Dau phat no! Toan doi -{barrelDmg} HP!");
                    boardView.RefreshAllViews();
                }
            }

            foreach (var enemy in _enemies)
            {
                if (enemy.IsDead) continue;

                int burnDmg = enemy.TickBurn();
                if (burnDmg > 0)
                {
                    HandleCombatLog($"{enemy.Data.EnemyName} chiu {burnDmg} sat thuong Thieu Dot!");
                    if (enemy.IsDead) continue;
                }

                // Boss periodic mechanics
                if (enemy.Data.IsBoss && enemy.Data.BossArchetype == BossArchetype.DongTrac_TruongAn &&
                    enemy.TurnsElapsed > 0 && enemy.TurnsElapsed % 3 == 0 && boardView != null && boardView.Model != null)
                {
                    int fogged = boardView.Model.ApplyObstacleToRandomTiles(ObstacleType.Fog, 6);
                    boardView.RefreshAllViews();
                    HandleCombatLog($"[Boss Dong Trac] Tha May Mu che {fogged} o ngoc!");
                }
                else if (enemy.Data.IsBoss && enemy.Data.BossArchetype == BossArchetype.XichBich_Boss &&
                         ActiveWeather != WeatherType.SoutheastWind)
                {
                    ActiveWeather = WeatherType.SoutheastWind;
                    HandleCombatLog("[Xich Bich] Gio Dong Nam noi len! Sat thuong he Hoa +30%!");
                }

                bool attacksNow = enemy.TickAttackCountdown();
                if (attacksNow)
                {
                    int avgDef = GetAverageTeamDef();
                    int dmg = Mathf.Max(25, Mathf.RoundToInt(enemy.Data.Atk - avgDef * 0.35f));
                    DamageTeam(dmg);
                    HandleCombatLog($"{enemy.Data.EnemyName} tan cong! Doi ban -{dmg} HP!");
                    RefreshAllUI();
                    yield return new WaitForSeconds(0.2f);
                }
            }

            RefreshAllUI();
            if (!CheckVictoryOrDefeat())
            {
                SetBattleState(BattleState.PlayerInput);
            }
        }

        private void CheckBossHalfHpPhases()
        {
            foreach (var enemy in _enemies)
            {
                if (enemy.IsDead || !enemy.Data.IsBoss || enemy.HasTriggeredHalfHpPhase) continue;

                if (enemy.HpRatio <= 0.5f)
                {
                    enemy.HasTriggeredHalfHpPhase = true;
                    if (enemy.Data.BossArchetype == BossArchetype.LuBo_HoLaoQuan && boardView != null && boardView.Model != null)
                    {
                        int locked = boardView.Model.ApplyObstacleToRandomTiles(ObstacleType.CrackedEarth, 4, 1);
                        boardView.RefreshAllViews();
                        HandleCombatLog($"[Boss Lu Bo <= 50% HP] Dap Dat Nut khoa {locked} o!");
                    }

                    string sceneId = !string.IsNullOrEmpty(enemy.Data.MidBattleDialogueId)
                        ? enemy.Data.MidBattleDialogueId
                        : (_currentStage != null ? _currentStage.MidBattleDialogueId : string.Empty);

                    if (!string.IsNullOrEmpty(sceneId))
                    {
                        GameEvents.RaiseBossPhaseTriggered(enemy.Data.EnemyId, sceneId);
                        TriggerMidBattleDialogue(sceneId);
                    }
                }
            }
        }

        private void TriggerMidBattleDialogue(string sceneId)
        {
            if (dialogueManager == null || dialogueManager.IsPlaying) return;
            SetBattleState(BattleState.DialoguePause);
            dialogueManager.PlayScene(sceneId, () =>
            {
                if (State != BattleState.Victory && State != BattleState.Defeat)
                {
                    SetBattleState(BattleState.PlayerInput);
                }
            });
        }

        private bool CheckVictoryOrDefeat()
        {
            SetBattleState(BattleState.CheckEndCondition);

            if (_teamCurrentHp <= 0)
            {
                SetBattleState(BattleState.Defeat);
                ShowResult("THAT BAI - THU LAI NHE!");
                return true;
            }

            bool anyAlive = false;
            foreach (var e in _enemies)
            {
                if (!e.IsDead)
                {
                    anyAlive = true;
                    break;
                }
            }

            if (!anyAlive)
            {
                SetBattleState(BattleState.Victory);
                if (_currentStage != null && !string.IsNullOrEmpty(_currentStage.PostBattleDialogueId) && dialogueManager != null)
                {
                    dialogueManager.PlayScene(_currentStage.PostBattleDialogueId, () =>
                    {
                        ShowResult("CHIEN THANG!");
                    });
                }
                else
                {
                    ShowResult("CHIEN THANG!");
                }

                return true;
            }

            return false;
        }

        private void OnHeroCardClicked(int index)
        {
            if (State != BattleState.PlayerInput || index < 0 || index >= _heroes.Count) return;

            HeroRuntimeUnit hero = _heroes[index];
            if (!hero.IsManaFull)
            {
                HandleCombatLog($"{hero.Data.HeroName} chua du No Khi ({hero.CurrentMana}/{hero.MaxMana}).");
                return;
            }

            _highlightedHeroId = string.Empty;
            var ctx = new SkillExecutionContext
            {
                Caster = hero,
                Team = _heroes,
                Enemies = _enemies,
                BoardView = boardView,
                Weather = ActiveWeather,
                HealTeamAction = HealTeam
            };

            SkillExecutor.ExecuteActiveSkill(ctx);
            CheckBossHalfHpPhases();
            RefreshAllUI();
            CheckVictoryOrDefeat();
        }

        private void HandleGameplayTrigger(string triggerKey)
        {
            if (triggerKey == "HighlightTutorialMatch" && boardView != null)
            {
                boardView.HighlightTiles(new List<Vector2Int> { new Vector2Int(2, 3), new Vector2Int(3, 3), new Vector2Int(4, 3) });
            }
            else if (triggerKey == "HighlightSkill_TrieuVan")
            {
                _highlightedHeroId = "hero_trieuvan";
                RefreshAllUI();
            }
        }

        private void HandleAffinityChanged(string heroId, int delta)
        {
            Progression?.AddAffinity(heroId, delta);
        }

        private void HandleCombatLog(string msg)
        {
            if (combatLogText != null)
            {
                combatLogText.text = msg;
            }
        }

        private void SetBattleState(BattleState next)
        {
            State = next;
            if (boardView != null)
            {
                boardView.InputEnabled = (next == BattleState.PlayerInput);
            }

            GameEvents.RaiseBattleStateChanged(next);
        }

        private void HealTeam(int amount)
        {
            _teamCurrentHp = Mathf.Min(_teamMaxHp, _teamCurrentHp + Mathf.Max(0, amount));
        }

        private void DamageTeam(int amount)
        {
            _teamCurrentHp = Mathf.Max(0, _teamCurrentHp - Mathf.Max(0, amount));
        }

        private int GetAverageTeamDef()
        {
            if (_heroes.Count == 0) return 40;
            int sum = 0;
            foreach (var h in _heroes) sum += h.Def;
            return sum / _heroes.Count;
        }

        private HeroRuntimeUnit FindHeroByElement(ElementType elem)
        {
            for (int i = 0; i < _heroes.Count; i++)
            {
                if (_heroes[i].Data.Element == elem) return _heroes[i];
            }

            return _heroes.Count > 0 ? _heroes[0] : null;
        }

        private EnemyRuntimeUnit FindAliveEnemyInColumn(int col)
        {
            for (int i = 0; i < _enemies.Count; i++)
            {
                if (!_enemies[i].IsDead && _enemies[i].OccupiesColumn(col))
                {
                    return _enemies[i];
                }
            }

            return null;
        }

        private EnemyRuntimeUnit FindNearestAliveEnemy(int col)
        {
            EnemyRuntimeUnit best = null;
            int bestDist = int.MaxValue;
            foreach (var e in _enemies)
            {
                if (e.IsDead) continue;
                int d = Mathf.Abs(e.CenterColumn - col);
                if (d < bestDist)
                {
                    bestDist = d;
                    best = e;
                }
            }

            return best;
        }

        private void ShowResult(string title)
        {
            if (resultOverlay != null) resultOverlay.SetActive(true);
            if (resultTitleText != null) resultTitleText.text = title;
        }

        private void BuildBattleUI()
        {
            _enemyStatusTexts.Clear();
            _enemyHpBars.Clear();
            if (enemyContainer != null)
            {
                for (int i = enemyContainer.childCount - 1; i >= 0; i--)
                {
                    Destroy(enemyContainer.GetChild(i).gameObject);
                }

                foreach (var enemy in _enemies)
                {
                    var card = new GameObject("Enemy_" + enemy.Data.EnemyId);
                    card.transform.SetParent(enemyContainer, false);
                    var rect = card.AddComponent<RectTransform>();
                    rect.sizeDelta = new Vector2(210f, 120f);

                    var bg = card.AddComponent<Image>();
                    bg.sprite = ProceduralArt.GetRoundedRectSprite();
                    bg.type = Image.Type.Sliced;
                    bg.color = Color.Lerp(ElementChart.GetElementColor(enemy.Data.Element), new Color(0.12f, 0.12f, 0.16f, 1f), 0.55f);

                    var barBg = new GameObject("HpBarBg");
                    barBg.transform.SetParent(card.transform, false);
                    var bgr = barBg.AddComponent<RectTransform>();
                    bgr.anchorMin = new Vector2(0.08f, 0.1f);
                    bgr.anchorMax = new Vector2(0.92f, 0.24f);
                    bgr.offsetMin = Vector2.zero;
                    bgr.offsetMax = Vector2.zero;
                    barBg.AddComponent<Image>().color = new Color(0f, 0f, 0f, 0.65f);

                    var barFill = new GameObject("HpFill");
                    barFill.transform.SetParent(barBg.transform, false);
                    var fr = barFill.AddComponent<RectTransform>();
                    fr.anchorMin = Vector2.zero;
                    fr.anchorMax = Vector2.one;
                    fr.offsetMin = Vector2.zero;
                    fr.offsetMax = Vector2.zero;
                    var fillImg = barFill.AddComponent<Image>();
                    fillImg.color = new Color(0.92f, 0.25f, 0.25f, 1f);
                    fillImg.type = Image.Type.Filled;
                    fillImg.fillMethod = Image.FillMethod.Horizontal;
                    _enemyHpBars.Add(fillImg);

                    var txtObj = new GameObject("Info");
                    txtObj.transform.SetParent(card.transform, false);
                    var tr = txtObj.AddComponent<RectTransform>();
                    tr.anchorMin = new Vector2(0.05f, 0.25f);
                    tr.anchorMax = new Vector2(0.95f, 0.95f);
                    tr.offsetMin = Vector2.zero;
                    tr.offsetMax = Vector2.zero;
                    var txt = txtObj.AddComponent<Text>();
                    txt.font = ProceduralArt.GetDefaultFont();
                    txt.fontSize = 15;
                    txt.fontStyle = FontStyle.Bold;
                    txt.alignment = TextAnchor.MiddleCenter;
                    txt.color = Color.white;
                    _enemyStatusTexts.Add(txt);
                }
            }

            _heroCardTexts.Clear();
            _heroManaBars.Clear();
            _heroButtons.Clear();
            if (heroBarContainer != null)
            {
                for (int i = heroBarContainer.childCount - 1; i >= 0; i--)
                {
                    Destroy(heroBarContainer.GetChild(i).gameObject);
                }

                for (int i = 0; i < _heroes.Count; i++)
                {
                    var hero = _heroes[i];
                    var card = new GameObject("Hero_" + hero.Data.HeroId);
                    card.transform.SetParent(heroBarContainer, false);
                    var rect = card.AddComponent<RectTransform>();
                    rect.sizeDelta = new Vector2(124f, 92f);

                    var bg = card.AddComponent<Image>();
                    bg.sprite = ProceduralArt.GetRoundedRectSprite();
                    bg.type = Image.Type.Sliced;
                    bg.color = Color.Lerp(ElementChart.GetElementColor(hero.Data.Element), new Color(0.10f, 0.12f, 0.18f, 1f), 0.45f);

                    var btn = card.AddComponent<Button>();
                    int capturedIdx = i;
                    btn.onClick.AddListener(() => OnHeroCardClicked(capturedIdx));
                    _heroButtons.Add(btn);

                    var manaBg = new GameObject("ManaBg");
                    manaBg.transform.SetParent(card.transform, false);
                    var mgr = manaBg.AddComponent<RectTransform>();
                    mgr.anchorMin = new Vector2(0.06f, 0.08f);
                    mgr.anchorMax = new Vector2(0.94f, 0.22f);
                    mgr.offsetMin = Vector2.zero;
                    mgr.offsetMax = Vector2.zero;
                    manaBg.AddComponent<Image>().color = new Color(0f, 0f, 0f, 0.65f);

                    var manaFill = new GameObject("ManaFill");
                    manaFill.transform.SetParent(manaBg.transform, false);
                    var mfr = manaFill.AddComponent<RectTransform>();
                    mfr.anchorMin = Vector2.zero;
                    mfr.anchorMax = Vector2.one;
                    mfr.offsetMin = Vector2.zero;
                    mfr.offsetMax = Vector2.zero;
                    var mImg = manaFill.AddComponent<Image>();
                    mImg.color = new Color(0.25f, 0.78f, 1f, 1f);
                    mImg.type = Image.Type.Filled;
                    mImg.fillMethod = Image.FillMethod.Horizontal;
                    _heroManaBars.Add(mImg);

                    var txtObj = new GameObject("HeroInfo");
                    txtObj.transform.SetParent(card.transform, false);
                    var tr = txtObj.AddComponent<RectTransform>();
                    tr.anchorMin = new Vector2(0.04f, 0.22f);
                    tr.anchorMax = new Vector2(0.96f, 0.96f);
                    tr.offsetMin = Vector2.zero;
                    tr.offsetMax = Vector2.zero;
                    var txt = txtObj.AddComponent<Text>();
                    txt.font = ProceduralArt.GetDefaultFont();
                    txt.fontSize = 13;
                    txt.fontStyle = FontStyle.Bold;
                    txt.alignment = TextAnchor.MiddleCenter;
                    txt.color = Color.white;
                    _heroCardTexts.Add(txt);
                }
            }
        }

        private void RefreshAllUI()
        {
            if (stageHeaderText != null && _currentStage != null)
            {
                string weatherStr = ActiveWeather == WeatherType.SoutheastWind ? " | Gio Dong Nam (+30% Hoa)" : "";
                stageHeaderText.text = $"{_currentStage.StageName}{weatherStr}";
            }

            if (teamHpText != null)
            {
                teamHpText.text = $"HP Doi: {_teamCurrentHp} / {_teamMaxHp}";
            }

            for (int i = 0; i < _enemies.Count && i < _enemyStatusTexts.Count; i++)
            {
                var e = _enemies[i];
                _enemyHpBars[i].fillAmount = e.HpRatio;
                string status = e.IsDead ? "[DA HA]" : $"Luot danh: {e.TurnsUntilAttack}";
                if (e.BurnTurns > 0) status += $" | Chay({e.BurnTurns})";
                if (e.CharmTurns > 0) status += $" | Me({e.CharmTurns})";
                _enemyStatusTexts[i].text = $"{e.Data.EnemyName} [{ElementChart.GetElementLabel(e.Data.Element)}]\nHP: {e.CurrentHp}/{e.MaxHp}\n{status}";
            }

            for (int i = 0; i < _heroes.Count && i < _heroCardTexts.Count; i++)
            {
                var h = _heroes[i];
                _heroManaBars[i].fillAmount = h.MaxMana > 0 ? (float)h.CurrentMana / h.MaxMana : 0f;
                string readyTag = h.IsManaFull ? " [SAN SANG!]" : "";
                string branchTag = h.ActiveBranch != null ? $"\n{h.ActiveBranch.BranchName}" : "";
                _heroCardTexts[i].text = $"{h.Data.HeroName} ({h.Instance.stars}*)\n[{ElementChart.GetElementLabel(h.Data.Element)}] {h.CurrentMana}/{h.MaxMana}{readyTag}{branchTag}";

                if (_heroButtons[i] != null)
                {
                    var img = _heroButtons[i].GetComponent<Image>();
                    bool glow = h.IsManaFull || h.Data.HeroId == _highlightedHeroId;
                    img.color = glow
                        ? Color.Lerp(ElementChart.GetElementColor(h.Data.Element), Color.white, 0.35f)
                        : Color.Lerp(ElementChart.GetElementColor(h.Data.Element), new Color(0.10f, 0.12f, 0.18f, 1f), 0.55f);
                }
            }
        }
    }
}
