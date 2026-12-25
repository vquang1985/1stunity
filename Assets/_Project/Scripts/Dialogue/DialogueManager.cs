using System;
using System.Collections;
using System.Collections.Generic;
using Newtonsoft.Json;
using UnityEngine;
using UnityEngine.UI;
using LoanTheKyNgoc.Core;

namespace LoanTheKyNgoc.Dialogue
{
    public class DialogueManager : MonoBehaviour
    {
        [Header("UI References")]
        [SerializeField] private GameObject overlayRoot;
        [SerializeField] private Image backgroundImage;
        [SerializeField] private Image leftPortrait;
        [SerializeField] private Image centerPortrait;
        [SerializeField] private Image rightPortrait;
        [SerializeField] private Text speakerText;
        [SerializeField] private Text bodyText;
        [SerializeField] private Button continueButton;
        [SerializeField] private Transform choiceContainer;

        [Header("Typewriter")]
        [SerializeField] private float charsPerSecond = 45f;

        public bool IsPlaying { get; private set; }

        private DialogueSceneData _currentScene;
        private int _lineIndex;
        private bool _isTyping;
        private bool _waitingForChoice;
        private string _currentFullText;
        private Coroutine _typingCoroutine;
        private Action _onSceneComplete;

        public void ConfigureUI(
            GameObject root,
            Image bg,
            Image left,
            Image center,
            Image right,
            Text speaker,
            Text body,
            Button nextBtn,
            Transform choicesRoot)
        {
            if (continueButton != null)
            {
                continueButton.onClick.RemoveListener(OnContinueClicked);
            }

            overlayRoot = root;
            backgroundImage = bg;
            leftPortrait = left;
            centerPortrait = center;
            rightPortrait = right;
            speakerText = speaker;
            bodyText = body;
            continueButton = nextBtn;
            choiceContainer = choicesRoot;

            if (continueButton != null)
            {
                continueButton.onClick.AddListener(OnContinueClicked);
            }

            if (overlayRoot != null && !IsPlaying)
            {
                overlayRoot.SetActive(false);
            }
        }

        private void Awake()
        {
            WireContinueButton();
            if (overlayRoot != null && !IsPlaying)
            {
                overlayRoot.SetActive(false);
            }
        }

        private void Start()
        {
            WireContinueButton();
        }

        private void WireContinueButton()
        {
            if (continueButton != null)
            {
                continueButton.onClick.RemoveListener(OnContinueClicked);
                continueButton.onClick.AddListener(OnContinueClicked);
            }
        }

        private void Update()
        {
            if (!IsPlaying) return;

            if (_waitingForChoice)
            {
                if (_currentScene != null && _lineIndex >= 0 && _lineIndex < _currentScene.lines.Count)
                {
                    var choices = _currentScene.lines[_lineIndex].choices;
                    if (choices != null)
                    {
                        if (choices.Count >= 1 && IsKeyPressed(KeyCode.Alpha1)) SelectChoice(choices[0]);
                        else if (choices.Count >= 2 && IsKeyPressed(KeyCode.Alpha2)) SelectChoice(choices[1]);
                    }
                }

                return;
            }

            if (IsKeyPressed(KeyCode.Space) || IsKeyPressed(KeyCode.Return) || IsKeyPressed(KeyCode.KeypadEnter))
            {
                OnContinueClicked();
            }
        }

        private static bool IsKeyPressed(KeyCode key)
        {
#if ENABLE_INPUT_SYSTEM
            var kb = UnityEngine.InputSystem.Keyboard.current;
            if (kb == null) return false;
            switch (key)
            {
                case KeyCode.Space: return kb.spaceKey.wasPressedThisFrame;
                case KeyCode.Return: return kb.enterKey.wasPressedThisFrame;
                case KeyCode.KeypadEnter: return kb.numpadEnterKey.wasPressedThisFrame;
                case KeyCode.Alpha1: return kb.digit1Key.wasPressedThisFrame;
                case KeyCode.Alpha2: return kb.digit2Key.wasPressedThisFrame;
                default: return false;
            }
#else
            return Input.GetKeyDown(key);
#endif
        }

        public bool PlayScene(string sceneId, Action onComplete = null)
        {
            if (string.IsNullOrEmpty(sceneId))
            {
                onComplete?.Invoke();
                return false;
            }

            TextAsset asset = Resources.Load<TextAsset>($"Dialogues/{sceneId}");
            if (asset == null)
            {
                Debug.LogWarning($"[DialogueManager] Khong tim thay file Resources/Dialogues/{sceneId}.json");
                onComplete?.Invoke();
                return false;
            }

            _currentScene = JsonConvert.DeserializeObject<DialogueSceneData>(asset.text);
            if (_currentScene == null || _currentScene.lines == null || _currentScene.lines.Count == 0)
            {
                onComplete?.Invoke();
                return false;
            }

            _onSceneComplete = onComplete;
            _lineIndex = 0;
            IsPlaying = true;

            if (overlayRoot != null)
            {
                overlayRoot.SetActive(true);
            }

            ApplyBackgroundTint(_currentScene.backgroundId);
            GameEvents.RaiseDialogueStarted(sceneId);
            ShowLine(_lineIndex);
            return true;
        }

        private void ShowLine(int index)
        {
            ClearChoices();
            _waitingForChoice = false;

            if (_currentScene == null || index < 0 || index >= _currentScene.lines.Count)
            {
                EndScene();
                return;
            }

            DialogueLine line = _currentScene.lines[index];
            if (speakerText != null)
            {
                speakerText.text = string.IsNullOrEmpty(line.speaker) ? "" : line.speaker;
            }

            UpdatePortraits(line.position, line.portraitId);

            if (!string.IsNullOrEmpty(line.triggerGameplay))
            {
                GameEvents.RaiseGameplayTrigger(line.triggerGameplay);
            }

            if (_typingCoroutine != null)
            {
                StopCoroutine(_typingCoroutine);
            }

            _currentFullText = line.text ?? string.Empty;
            _typingCoroutine = StartCoroutine(TypeTextRoutine(_currentFullText, line.choices));
        }

        private IEnumerator TypeTextRoutine(string fullText, List<DialogueChoice> choices)
        {
            _isTyping = true;
            if (bodyText != null)
            {
                bodyText.text = string.Empty;
            }

            float delay = charsPerSecond > 0f ? 1f / charsPerSecond : 0.02f;
            int len = fullText.Length;
            for (int i = 1; i <= len; i++)
            {
                if (bodyText != null)
                {
                    bodyText.text = fullText.Substring(0, i);
                }

                yield return new WaitForSecondsRealtime(delay);
            }

            _isTyping = false;
            ShowChoicesIfAny(choices);
        }

        private void OnContinueClicked()
        {
            if (!IsPlaying || _waitingForChoice) return;

            if (_isTyping)
            {
                if (_typingCoroutine != null)
                {
                    StopCoroutine(_typingCoroutine);
                }

                _isTyping = false;
                if (bodyText != null)
                {
                    bodyText.text = _currentFullText;
                }

                DialogueLine current = _currentScene.lines[_lineIndex];
                ShowChoicesIfAny(current.choices);
                return;
            }

            _lineIndex++;
            ShowLine(_lineIndex);
        }

        private void ShowChoicesIfAny(List<DialogueChoice> choices)
        {
            if (choices == null || choices.Count == 0 || choiceContainer == null)
            {
                return;
            }

            _waitingForChoice = true;
            foreach (var choice in choices)
            {
                var btnObj = new GameObject("ChoiceButton");
                btnObj.transform.SetParent(choiceContainer, false);

                var rect = btnObj.AddComponent<RectTransform>();
                rect.sizeDelta = new Vector2(560f, 52f);

                var img = btnObj.AddComponent<Image>();
                img.sprite = ProceduralArt.GetRoundedRectSprite();
                img.type = Image.Type.Sliced;
                img.color = new Color(0.18f, 0.34f, 0.56f, 0.96f);

                var btn = btnObj.AddComponent<Button>();
                var captured = choice;
                btn.onClick.AddListener(() => SelectChoice(captured));

                var lblObj = new GameObject("Label");
                lblObj.transform.SetParent(btnObj.transform, false);
                var lr = lblObj.AddComponent<RectTransform>();
                lr.anchorMin = Vector2.zero;
                lr.anchorMax = Vector2.one;
                lr.offsetMin = new Vector2(14f, 4f);
                lr.offsetMax = new Vector2(-14f, -4f);

                var txt = lblObj.AddComponent<Text>();
                txt.font = ProceduralArt.GetDefaultFont();
                txt.fontSize = 20;
                txt.fontStyle = FontStyle.Bold;
                txt.alignment = TextAnchor.MiddleCenter;
                txt.color = Color.white;
                txt.text = choice.label;
            }
        }

        private void SelectChoice(DialogueChoice choice)
        {
            if (!string.IsNullOrEmpty(choice.affinityHeroId) && choice.affinityDelta != 0)
            {
                GameEvents.RaiseAffinityChanged(choice.affinityHeroId, choice.affinityDelta);
                GameEvents.RaiseCombatLog($"Hao cam [{choice.affinityHeroId}] {(choice.affinityDelta > 0 ? "+" : "")}{choice.affinityDelta}");
            }

            _waitingForChoice = false;
            ClearChoices();

            if (choice.nextLineIndex >= 0)
            {
                _lineIndex = choice.nextLineIndex;
            }
            else
            {
                _lineIndex++;
            }

            ShowLine(_lineIndex);
        }

        private void ClearChoices()
        {
            if (choiceContainer == null) return;
            for (int i = choiceContainer.childCount - 1; i >= 0; i--)
            {
                Destroy(choiceContainer.GetChild(i).gameObject);
            }
        }

        private void UpdatePortraits(PortraitPosition activePos, string portraitId)
        {
            Color activeColor = Color.white;
            Color dimColor = new Color(0.45f, 0.45f, 0.48f, 0.7f);

            if (leftPortrait != null)
            {
                leftPortrait.color = activePos == PortraitPosition.Left ? PickPortraitTint(portraitId, activeColor) : dimColor;
            }

            if (centerPortrait != null)
            {
                centerPortrait.gameObject.SetActive(activePos == PortraitPosition.Center);
                centerPortrait.color = PickPortraitTint(portraitId, activeColor);
            }

            if (rightPortrait != null)
            {
                rightPortrait.color = activePos == PortraitPosition.Right ? PickPortraitTint(portraitId, activeColor) : dimColor;
            }
        }

        private Color PickPortraitTint(string portraitId, Color fallback)
        {
            if (string.IsNullOrEmpty(portraitId)) return fallback;
            if (portraitId.Contains("TrieuVan")) return new Color(0.35f, 0.72f, 1.0f, 1f);
            if (portraitId.Contains("LuBo")) return new Color(0.76f, 0.32f, 0.90f, 1f);
            if (portraitId.Contains("KhanVang")) return new Color(0.95f, 0.65f, 0.22f, 1f);
            return new Color(0.85f, 0.90f, 0.96f, 1f);
        }

        private void ApplyBackgroundTint(string backgroundId)
        {
            if (backgroundImage == null) return;
            if (!string.IsNullOrEmpty(backgroundId) && backgroundId.Contains("XichBich"))
            {
                backgroundImage.color = new Color(0.28f, 0.12f, 0.10f, 0.78f);
            }
            else
            {
                backgroundImage.color = new Color(0.06f, 0.08f, 0.14f, 0.78f);
            }
        }

        private void EndScene()
        {
            string endedId = _currentScene != null ? _currentScene.sceneId : string.Empty;
            IsPlaying = false;
            _currentScene = null;
            ClearChoices();

            if (overlayRoot != null)
            {
                overlayRoot.SetActive(false);
            }

            GameEvents.RaiseDialogueEnded(endedId);
            var cb = _onSceneComplete;
            _onSceneComplete = null;
            cb?.Invoke();
        }
    }
}
