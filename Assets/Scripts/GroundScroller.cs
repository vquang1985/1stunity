using UnityEngine;

namespace FirstUnity.FlappyBird
{
    public class GroundScroller : MonoBehaviour
    {
        [SerializeField] private float scrollSpeed = 3.2f;
        [SerializeField] private float repeatDistance = 2f;

        private Vector3 _startPos;

        private void Awake()
        {
            _startPos = transform.position;
            var sr = GetComponent<SpriteRenderer>();
            if (sr != null && sr.sprite == null)
            {
                sr.sprite = ProceduralSprites.CreateGroundSprite();
            }
        }

        private void Update()
        {
            if (GameManager.Instance == null || GameManager.Instance.State == GameState.GameOver)
            {
                return;
            }

            transform.position += Vector3.left * (scrollSpeed * Time.deltaTime);
            if (transform.position.x <= _startPos.x - repeatDistance)
            {
                transform.position = _startPos;
            }
        }
    }
}
