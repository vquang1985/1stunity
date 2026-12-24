using UnityEngine;
using UnityEngine.UI;

namespace FirstUnity.FlappyBird
{
    public static class FlappyBootstrap
    {
        [RuntimeInitializeOnLoadMethod(RuntimeInitializeLoadType.AfterSceneLoad)]
        private static void AutoInitializeOnPlay()
        {
            if (FindGameManager() != null)
            {
                return;
            }

            BuildFlappyScene();
        }

        public static void BuildFlappyScene()
        {
            SetupCamera();

            var gmObj = new GameObject("GameManager");
            var gm = gmObj.AddComponent<GameManager>();

            var birdObj = CreateBird();
            var bird = birdObj.GetComponent<BirdController>();

            var spawnerObj = new GameObject("PipeSpawner");
            var spawner = spawnerObj.AddComponent<PipeSpawner>();
            spawner.InitializeSprites(
                ProceduralSprites.CreatePipeBodySprite(),
                ProceduralSprites.CreatePipeCapSprite());

            CreateGround();
            CreateHUD();

            gm.RegisterActors(bird, spawner);
        }

        private static GameManager FindGameManager()
        {
#if UNITY_6000_0_OR_NEWER
            return Object.FindFirstObjectByType<GameManager>();
#else
            return Object.FindObjectOfType<GameManager>();
#endif
        }

        private static void SetupCamera()
        {
            Camera cam = Camera.main;
            if (cam == null)
            {
                var camObj = new GameObject("Main Camera");
                camObj.tag = "MainCamera";
                cam = camObj.AddComponent<Camera>();
                camObj.AddComponent<AudioListener>();
            }

            cam.orthographic = true;
            cam.orthographicSize = 5f;
            cam.transform.position = new Vector3(0f, 0f, -10f);
            cam.clearFlags = CameraClearFlags.SolidColor;
            cam.backgroundColor = new Color(0.42f, 0.78f, 0.96f, 1f);
        }

        private static GameObject CreateBird()
        {
            var birdObj = new GameObject("Bird");
            birdObj.transform.position = new Vector3(-2.5f, 0.5f, 0f);
            birdObj.transform.localScale = new Vector3(0.9f, 0.9f, 1f);

            var sr = birdObj.AddComponent<SpriteRenderer>();
            sr.sprite = ProceduralSprites.CreateBirdSprite();
            sr.sortingOrder = 5;

            var collider = birdObj.AddComponent<CircleCollider2D>();
            collider.radius = 0.34f;

            birdObj.AddComponent<Rigidbody2D>();
            birdObj.AddComponent<BirdController>();

            return birdObj;
        }

        private static void CreateGround()
        {
            var groundObj = new GameObject("Ground");
            groundObj.transform.position = new Vector3(0f, -4.45f, 0f);
            groundObj.transform.localScale = Vector3.one;

            var sr = groundObj.AddComponent<SpriteRenderer>();
            sr.sprite = ProceduralSprites.CreateGroundSprite();
            sr.drawMode = SpriteDrawMode.Tiled;
            sr.size = new Vector2(48f, 1.4f);
            sr.sortingOrder = 4;

            var col = groundObj.AddComponent<BoxCollider2D>();
            col.size = new Vector2(48f, 1.35f);

            groundObj.AddComponent<Obstacle>();
            groundObj.AddComponent<GroundScroller>();
        }

        private static void CreateHUD()
        {
            var canvasObj = new GameObject("HUDCanvas");
            var canvas = canvasObj.AddComponent<Canvas>();
            canvas.renderMode = RenderMode.ScreenSpaceOverlay;
            canvas.sortingOrder = 10;

            var scaler = canvasObj.AddComponent<CanvasScaler>();
            scaler.uiScaleMode = CanvasScaler.ScaleMode.ScaleWithScreenSize;
            scaler.referenceResolution = new Vector2(1280f, 720f);
            scaler.matchWidthOrHeight = 0.5f;

            canvasObj.AddComponent<GraphicRaycaster>();

            Font font = LoadBuiltinFont();

            Text scoreText = CreateText(
                canvasObj.transform,
                "ScoreText",
                font,
                64,
                TextAnchor.UpperCenter,
                new Vector2(0.5f, 1f),
                new Vector2(0.5f, 1f),
                new Vector2(0f, -40f),
                new Vector2(400f, 100f));
            scoreText.text = "0";

            Text statusText = CreateText(
                canvasObj.transform,
                "StatusText",
                font,
                34,
                TextAnchor.MiddleCenter,
                new Vector2(0.5f, 0.5f),
                new Vector2(0.5f, 0.5f),
                new Vector2(0f, 20f),
                new Vector2(960f, 240f));

            var hud = canvasObj.AddComponent<HUDController>();
            hud.Initialize(scoreText, statusText);
        }

        private static Font LoadBuiltinFont()
        {
            Font font = Resources.GetBuiltinResource<Font>("LegacyRuntime.ttf");
            if (font == null)
            {
                font = Resources.GetBuiltinResource<Font>("Arial.ttf");
            }

            return font;
        }

        private static Text CreateText(
            Transform parent,
            string objectName,
            Font font,
            int fontSize,
            TextAnchor alignment,
            Vector2 anchorMin,
            Vector2 anchorMax,
            Vector2 anchoredPosition,
            Vector2 sizeDelta)
        {
            var textObj = new GameObject(objectName);
            textObj.transform.SetParent(parent, false);

            var rect = textObj.AddComponent<RectTransform>();
            rect.anchorMin = anchorMin;
            rect.anchorMax = anchorMax;
            rect.anchoredPosition = anchoredPosition;
            rect.sizeDelta = sizeDelta;

            var text = textObj.AddComponent<Text>();
            text.font = font;
            text.fontSize = fontSize;
            text.fontStyle = FontStyle.Bold;
            text.alignment = alignment;
            text.color = Color.white;
            text.horizontalOverflow = HorizontalWrapMode.Overflow;
            text.verticalOverflow = VerticalWrapMode.Overflow;

            var outline = textObj.AddComponent<Outline>();
            outline.effectColor = new Color(0f, 0f, 0f, 0.85f);
            outline.effectDistance = new Vector2(2f, -2f);

            return text;
        }
    }
}
