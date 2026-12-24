using System;
using UnityEngine;
using UnityEngine.EventSystems;
using UnityEngine.UI;
using LoanTheKyNgoc.Core;

namespace LoanTheKyNgoc.Match3
{
    public class TileView : MonoBehaviour, IPointerDownHandler, IDragHandler, IPointerUpHandler
    {
        [SerializeField] private Image cellBackground;
        [SerializeField] private Image gemImage;
        [SerializeField] private Image obstacleOverlay;
        [SerializeField] private Image highlightFrame;
        [SerializeField] private Text badgeText;

        public Vector2Int Coord { get; private set; }
        public RectTransform RectTransform => (RectTransform)transform;

        private Action<Vector2Int> _onClicked;
        private Action<Vector2Int, Vector2Int> _onSwiped;
        private Vector2 _pointerDownPos;
        private bool _dragTriggered;
        private bool _isTutorialHighlighted;
        private float _pulseTime;

        private const float SwipeThresholdPixels = 26f;

        public void Initialize(
            Vector2Int coord,
            Action<Vector2Int> onClicked,
            Action<Vector2Int, Vector2Int> onSwiped)
        {
            Coord = coord;
            _onClicked = onClicked;
            _onSwiped = onSwiped;
            EnsureVisuals();
            SetSelected(false);
            SetTutorialHighlight(false);
        }

        public void SetCoord(Vector2Int coord)
        {
            Coord = coord;
        }

        public void Render(TileData data)
        {
            EnsureVisuals();

            if (data == null)
            {
                gemImage.enabled = false;
                obstacleOverlay.enabled = false;
                badgeText.text = string.Empty;
                return;
            }

            bool fogged = data.ObstacleType == ObstacleType.Fog;

            if (data.GemType == ElementType.None)
            {
                gemImage.enabled = false;
            }
            else
            {
                gemImage.enabled = true;
                gemImage.sprite = data.SpecialType == SpecialGemType.Rainbow
                    ? ProceduralArt.GetDiamondSprite()
                    : ProceduralArt.GetCircleSprite();

                gemImage.color = fogged
                    ? new Color(0.55f, 0.58f, 0.65f, 1f)
                    : (data.SpecialType == SpecialGemType.Rainbow
                        ? Color.white
                        : ElementChart.GetElementColor(data.GemType));
            }

            // Badge for special gems & obstacles
            string label = string.Empty;
            if (!fogged)
            {
                switch (data.SpecialType)
                {
                    case SpecialGemType.LineH: label = "<->"; break;
                    case SpecialGemType.LineV: label = "^v"; break;
                    case SpecialGemType.Bomb3x3: label = "BOM"; break;
                    case SpecialGemType.Rainbow: label = "5*"; break;
                }
            }

            // Obstacle overlay
            if (data.ObstacleType == ObstacleType.None)
            {
                obstacleOverlay.enabled = false;
            }
            else
            {
                obstacleOverlay.enabled = true;
                switch (data.ObstacleType)
                {
                    case ObstacleType.WoodCrate:
                        obstacleOverlay.color = new Color(0.52f, 0.32f, 0.14f, 0.95f);
                        label = $"GO({data.ObstacleHP})";
                        break;
                    case ObstacleType.CrackedEarth:
                        obstacleOverlay.color = new Color(0.32f, 0.24f, 0.20f, 0.85f);
                        label = "KHOA";
                        break;
                    case ObstacleType.Fog:
                        obstacleOverlay.color = new Color(0.75f, 0.80f, 0.88f, 0.82f);
                        label = "MU";
                        break;
                    case ObstacleType.Ice:
                        obstacleOverlay.color = new Color(0.55f, 0.88f, 1.0f, 0.62f);
                        label = $"BANG";
                        break;
                    case ObstacleType.CountdownBarrel:
                        obstacleOverlay.color = new Color(0.85f, 0.22f, 0.12f, 0.72f);
                        label = $"DAU:{data.CountdownTurns}";
                        break;
                }
            }

            badgeText.text = label;
        }

        public void SetSelected(bool selected)
        {
            EnsureVisuals();
            if (!_isTutorialHighlighted)
            {
                highlightFrame.enabled = selected;
                highlightFrame.color = new Color(1f, 0.92f, 0.25f, 0.95f);
            }

            gemImage.rectTransform.localScale = selected ? Vector3.one * 1.12f : Vector3.one;
        }

        public void SetTutorialHighlight(bool active)
        {
            EnsureVisuals();
            _isTutorialHighlighted = active;
            highlightFrame.enabled = active;
            highlightFrame.color = new Color(0.25f, 1f, 0.65f, 0.95f);
        }

        private void Update()
        {
            if (_isTutorialHighlighted && highlightFrame != null)
            {
                _pulseTime += Time.unscaledDeltaTime * 5f;
                float a = 0.55f + 0.45f * Mathf.Sin(_pulseTime);
                highlightFrame.color = new Color(0.25f, 1f, 0.65f, a);
            }
        }

        public void OnPointerDown(PointerEventData eventData)
        {
            _pointerDownPos = eventData.position;
            _dragTriggered = false;
        }

        public void OnDrag(PointerEventData eventData)
        {
            if (_dragTriggered) return;

            Vector2 delta = eventData.position - _pointerDownPos;
            if (delta.magnitude < SwipeThresholdPixels) return;

            _dragTriggered = true;
            Vector2Int dir = Mathf.Abs(delta.x) > Mathf.Abs(delta.y)
                ? (delta.x > 0 ? Vector2Int.right : Vector2Int.left)
                : (delta.y > 0 ? Vector2Int.up : Vector2Int.down);

            _onSwiped?.Invoke(Coord, Coord + dir);
        }

        public void OnPointerUp(PointerEventData eventData)
        {
            if (!_dragTriggered)
            {
                _onClicked?.Invoke(Coord);
            }
        }

        private void EnsureVisuals()
        {
            if (cellBackground != null && gemImage != null && obstacleOverlay != null && highlightFrame != null && badgeText != null)
            {
                return;
            }

            cellBackground = GetComponent<Image>();
            if (cellBackground == null)
            {
                cellBackground = gameObject.AddComponent<Image>();
            }

            cellBackground.sprite = ProceduralArt.GetRoundedRectSprite();
            cellBackground.type = Image.Type.Sliced;
            cellBackground.color = new Color(0.14f, 0.16f, 0.22f, 0.92f);

            gemImage = CreateChildImage("GemImage", 6f);
            gemImage.raycastTarget = false;

            obstacleOverlay = CreateChildImage("ObstacleOverlay", 2f);
            obstacleOverlay.sprite = ProceduralArt.GetRoundedRectSprite();
            obstacleOverlay.type = Image.Type.Sliced;
            obstacleOverlay.raycastTarget = false;
            obstacleOverlay.enabled = false;

            highlightFrame = CreateChildImage("HighlightFrame", 0f);
            highlightFrame.sprite = ProceduralArt.GetRoundedRectSprite();
            highlightFrame.type = Image.Type.Sliced;
            highlightFrame.raycastTarget = false;
            highlightFrame.enabled = false;

            var textObj = new GameObject("BadgeText");
            textObj.transform.SetParent(transform, false);
            var tr = textObj.AddComponent<RectTransform>();
            tr.anchorMin = Vector2.zero;
            tr.anchorMax = Vector2.one;
            tr.offsetMin = Vector2.zero;
            tr.offsetMax = Vector2.zero;

            badgeText = textObj.AddComponent<Text>();
            badgeText.font = ProceduralArt.GetDefaultFont();
            badgeText.fontSize = 16;
            badgeText.fontStyle = FontStyle.Bold;
            badgeText.alignment = TextAnchor.MiddleCenter;
            badgeText.color = Color.white;
            badgeText.raycastTarget = false;

            var outline = textObj.AddComponent<Outline>();
            outline.effectColor = new Color(0f, 0f, 0f, 0.9f);
            outline.effectDistance = new Vector2(1.5f, -1.5f);
        }

        private Image CreateChildImage(string childName, float padding)
        {
            var obj = new GameObject(childName);
            obj.transform.SetParent(transform, false);
            var rect = obj.AddComponent<RectTransform>();
            rect.anchorMin = Vector2.zero;
            rect.anchorMax = Vector2.one;
            rect.offsetMin = new Vector2(padding, padding);
            rect.offsetMax = new Vector2(-padding, -padding);
            return obj.AddComponent<Image>();
        }
    }
}
