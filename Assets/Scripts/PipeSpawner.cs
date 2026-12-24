using System.Collections.Generic;
using UnityEngine;

namespace FirstUnity.FlappyBird
{
    public class PipePair : MonoBehaviour
    {
        private float _moveSpeed = 3.2f;
        private float _destroyX = -11f;

        public void Initialize(float moveSpeed, float destroyX)
        {
            _moveSpeed = moveSpeed;
            _destroyX = destroyX;
        }

        private void Update()
        {
            if (GameManager.Instance == null || GameManager.Instance.State != GameState.Playing)
            {
                return;
            }

            transform.position += Vector3.left * (_moveSpeed * Time.deltaTime);

            if (transform.position.x < _destroyX)
            {
                Destroy(gameObject);
            }
        }
    }

    public class PipeSpawner : MonoBehaviour
    {
        [Header("Pipe Settings")]
        [SerializeField] private float spawnInterval = 1.65f;
        [SerializeField] private float moveSpeed = 3.2f;
        [SerializeField] private float gapHeight = 2.85f;
        [SerializeField] private float pipeWidth = 1.2f;
        [SerializeField] private float pipeLength = 9f;
        [SerializeField] private float minGapCenterY = -1.6f;
        [SerializeField] private float maxGapCenterY = 2.2f;
        [SerializeField] private float spawnX = 9.5f;
        [SerializeField] private float destroyX = -10.5f;

        private readonly List<GameObject> _activePipes = new List<GameObject>();
        private Sprite _pipeSprite;
        private Sprite _pipeCapSprite;
        private float _timer;

        public void InitializeSprites(Sprite pipeSprite, Sprite pipeCapSprite)
        {
            _pipeSprite = pipeSprite;
            _pipeCapSprite = pipeCapSprite;
        }

        private void Update()
        {
            if (GameManager.Instance == null || GameManager.Instance.State != GameState.Playing)
            {
                return;
            }

            _timer += Time.deltaTime;
            if (_timer >= spawnInterval)
            {
                _timer = 0f;
                SpawnPipePair();
            }
        }

        public void ClearPipes()
        {
            _timer = spawnInterval * 0.65f;
            for (int i = _activePipes.Count - 1; i >= 0; i--)
            {
                if (_activePipes[i] != null)
                {
                    Destroy(_activePipes[i]);
                }
            }

            _activePipes.Clear();
        }

        private void SpawnPipePair()
        {
            if (_pipeSprite == null)
            {
                _pipeSprite = ProceduralSprites.CreatePipeBodySprite();
            }

            if (_pipeCapSprite == null)
            {
                _pipeCapSprite = ProceduralSprites.CreatePipeCapSprite();
            }

            float gapCenterY = Random.Range(minGapCenterY, maxGapCenterY);

            var pairObj = new GameObject("PipePair");
            pairObj.transform.position = new Vector3(spawnX, gapCenterY, 0f);

            var pipePair = pairObj.AddComponent<PipePair>();
            pipePair.Initialize(moveSpeed, destroyX);

            float halfGap = gapHeight * 0.5f;
            float bodyCenterOffset = halfGap + pipeLength * 0.5f;

            CreatePipeHalf(pairObj.transform, "TopPipe", bodyCenterOffset, halfGap + 0.25f);
            CreatePipeHalf(pairObj.transform, "BottomPipe", -bodyCenterOffset, -(halfGap + 0.25f));

            // Invisible score trigger in the gap
            var scoreObj = new GameObject("ScoreZone");
            scoreObj.transform.SetParent(pairObj.transform, false);
            scoreObj.transform.localPosition = new Vector3(0.25f, 0f, 0f);
            var trigger = scoreObj.AddComponent<BoxCollider2D>();
            trigger.isTrigger = true;
            trigger.size = new Vector2(0.35f, gapHeight + 2f);
            scoreObj.AddComponent<ScoreZone>();

            _activePipes.Add(pairObj);
        }

        private void CreatePipeHalf(Transform parent, string objectName, float bodyY, float capY)
        {
            var body = new GameObject(objectName);
            body.transform.SetParent(parent, false);
            body.transform.localPosition = new Vector3(0f, bodyY, 0f);
            body.transform.localScale = new Vector3(pipeWidth, pipeLength, 1f);

            var sr = body.AddComponent<SpriteRenderer>();
            sr.sprite = _pipeSprite;
            sr.sortingOrder = 2;

            body.AddComponent<BoxCollider2D>();
            body.AddComponent<Obstacle>();

            var cap = new GameObject(objectName + "_Cap");
            cap.transform.SetParent(parent, false);
            cap.transform.localPosition = new Vector3(0f, capY, 0f);
            cap.transform.localScale = new Vector3(pipeWidth * 1.18f, 0.5f, 1f);

            var capSr = cap.AddComponent<SpriteRenderer>();
            capSr.sprite = _pipeCapSprite;
            capSr.sortingOrder = 3;
        }
    }
}
