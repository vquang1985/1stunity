using UnityEngine;

namespace FirstUnity.FlappyBird
{
    [RequireComponent(typeof(Rigidbody2D), typeof(CircleCollider2D))]
    public class BirdController : MonoBehaviour
    {
        [Header("Flight Settings")]
        [SerializeField] private float flapVelocity = 7.2f;
        [SerializeField] private float gravityScale = 2.6f;
        [SerializeField] private float maxFallSpeed = -12f;
        [SerializeField] private float topBoundaryY = 4.6f;
        [SerializeField] private float bottomBoundaryY = -3.8f;

        [Header("Visual Tilt")]
        [SerializeField] private float maxUpAngle = 28f;
        [SerializeField] private float maxDownAngle = -75f;
        [SerializeField] private float tiltSpeed = 8f;

        private Rigidbody2D _rb;
        private Vector3 _startPosition;
        private float _idleTime;

        private void Awake()
        {
            _rb = GetComponent<Rigidbody2D>();
            _startPosition = transform.position;

            var sr = GetComponent<SpriteRenderer>();
            if (sr != null && sr.sprite == null)
            {
                sr.sprite = ProceduralSprites.CreateBirdSprite();
            }

            ConfigureRigidbody();
        }

        private void ConfigureRigidbody()
        {
            _rb.gravityScale = 0f;
            _rb.freezeRotation = true;
            _rb.collisionDetectionMode = CollisionDetectionMode2D.Continuous;
            SetVelocity(Vector2.zero);
        }

        public void ResetBird()
        {
            transform.position = _startPosition;
            transform.rotation = Quaternion.identity;
            _rb.gravityScale = 0f;
            SetVelocity(Vector2.zero);
            _idleTime = 0f;
        }

        private void Update()
        {
            var gm = GameManager.Instance;
            if (gm == null)
            {
                return;
            }

            if (gm.State == GameState.Ready)
            {
                _idleTime += Time.deltaTime;
                float bob = Mathf.Sin(_idleTime * 4.5f) * 0.18f;
                transform.position = _startPosition + new Vector3(0f, bob, 0f);
                transform.rotation = Quaternion.identity;

                if (InputHelper.IsFlapPressed())
                {
                    gm.StartGame();
                    _rb.gravityScale = gravityScale;
                    Flap();
                }

                return;
            }

            if (gm.State == GameState.Playing)
            {
                if (InputHelper.IsFlapPressed())
                {
                    Flap();
                }

                ClampVelocityAndBounds();
                UpdateTilt();
            }
        }

        private void Flap()
        {
            SetVelocity(new Vector2(0f, flapVelocity));
        }

        private void ClampVelocityAndBounds()
        {
            Vector2 vel = GetVelocity();
            if (vel.y < maxFallSpeed)
            {
                vel.y = maxFallSpeed;
                SetVelocity(vel);
            }

            if (transform.position.y > topBoundaryY)
            {
                transform.position = new Vector3(transform.position.x, topBoundaryY, transform.position.z);
                if (vel.y > 0f)
                {
                    SetVelocity(new Vector2(0f, 0f));
                }
            }
            else if (transform.position.y < bottomBoundaryY)
            {
                Die();
            }
        }

        private void UpdateTilt()
        {
            float vy = GetVelocity().y;
            float t = Mathf.InverseLerp(maxFallSpeed, flapVelocity, vy);
            float targetAngle = Mathf.Lerp(maxDownAngle, maxUpAngle, t);
            Quaternion targetRot = Quaternion.Euler(0f, 0f, targetAngle);
            transform.rotation = Quaternion.Lerp(transform.rotation, targetRot, Time.deltaTime * tiltSpeed);
        }

        private void OnCollisionEnter2D(Collision2D collision)
        {
            if (collision.collider.GetComponent<Obstacle>() != null)
            {
                Die();
            }
        }

        private void OnTriggerEnter2D(Collider2D other)
        {
            if (GameManager.Instance == null || GameManager.Instance.State != GameState.Playing)
            {
                return;
            }

            var zone = other.GetComponent<ScoreZone>();
            if (zone != null && zone.TryConsume())
            {
                GameManager.Instance.AddScore(1);
            }
        }

        private void Die()
        {
            if (GameManager.Instance != null)
            {
                GameManager.Instance.TriggerGameOver();
            }

            _rb.gravityScale = 0f;
            SetVelocity(Vector2.zero);
        }

        private Vector2 GetVelocity()
        {
#if UNITY_6000_0_OR_NEWER
            return _rb.linearVelocity;
#else
            return _rb.velocity;
#endif
        }

        private void SetVelocity(Vector2 velocity)
        {
#if UNITY_6000_0_OR_NEWER
            _rb.linearVelocity = velocity;
#else
            _rb.velocity = velocity;
#endif
        }
    }
}
