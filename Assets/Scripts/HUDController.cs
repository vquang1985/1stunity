using UnityEngine;
using UnityEngine.UI;

namespace FirstUnity.FlappyBird
{
    public class HUDController : MonoBehaviour
    {
        [SerializeField] private Text _scoreText;
        [SerializeField] private Text _statusText;

        public void Initialize(Text scoreText, Text statusText)
        {
            _scoreText = scoreText;
            _statusText = statusText;
        }

        private void OnEnable()
        {
            Subscribe();
        }

        private void Start()
        {
            Subscribe();
            Refresh();
        }

        private void OnDisable()
        {
            if (GameManager.Instance != null)
            {
                GameManager.Instance.OnScoreChanged -= HandleScoreChanged;
                GameManager.Instance.OnStateChanged -= HandleStateChanged;
            }
        }

        private void Subscribe()
        {
            if (GameManager.Instance == null)
            {
                return;
            }

            GameManager.Instance.OnScoreChanged -= HandleScoreChanged;
            GameManager.Instance.OnStateChanged -= HandleStateChanged;
            GameManager.Instance.OnScoreChanged += HandleScoreChanged;
            GameManager.Instance.OnStateChanged += HandleStateChanged;
        }

        private void Refresh()
        {
            if (GameManager.Instance == null)
            {
                return;
            }

            HandleScoreChanged(GameManager.Instance.Score, GameManager.Instance.BestScore);
            HandleStateChanged(GameManager.Instance.State);
        }

        private void HandleScoreChanged(int score, int bestScore)
        {
            if (_scoreText != null)
            {
                _scoreText.text = score.ToString();
            }

            if (GameManager.Instance != null && GameManager.Instance.State == GameState.GameOver)
            {
                UpdateStatusText(GameState.GameOver, score, bestScore);
            }
        }

        private void HandleStateChanged(GameState state)
        {
            int score = GameManager.Instance != null ? GameManager.Instance.Score : 0;
            int best = GameManager.Instance != null ? GameManager.Instance.BestScore : 0;
            UpdateStatusText(state, score, best);
        }

        private void UpdateStatusText(GameState state, int score, int bestScore)
        {
            if (_statusText == null)
            {
                return;
            }

            switch (state)
            {
                case GameState.Ready:
                    _statusText.gameObject.SetActive(true);
                    _statusText.text = "FLAPPY UNITY\nNhan SPACE hoac CLICK de bay";
                    break;
                case GameState.Playing:
                    _statusText.gameObject.SetActive(false);
                    break;
                case GameState.GameOver:
                    _statusText.gameObject.SetActive(true);
                    _statusText.text = $"GAME OVER\nDiem: {score}  |  Ky luc: {bestScore}\nNhan SPACE / R hoac CLICK de choi lai";
                    break;
            }
        }
    }
}
