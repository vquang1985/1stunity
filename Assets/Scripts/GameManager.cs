using System;
using UnityEngine;

namespace FirstUnity.FlappyBird
{
    public enum GameState
    {
        Ready,
        Playing,
        GameOver
    }

    public class GameManager : MonoBehaviour
    {
        public static GameManager Instance { get; private set; }

        private const string BestScoreKey = "FlappyBird_BestScore";

        public GameState State { get; private set; } = GameState.Ready;
        public int Score { get; private set; }
        public int BestScore { get; private set; }

        public event Action<GameState> OnStateChanged;
        public event Action<int, int> OnScoreChanged;

        [SerializeField] private BirdController _bird;
        [SerializeField] private PipeSpawner _spawner;

        private void Awake()
        {
            if (Instance != null && Instance != this)
            {
                Destroy(gameObject);
                return;
            }

            Instance = this;
            BestScore = PlayerPrefs.GetInt(BestScoreKey, 0);

            if (_bird == null)
            {
#if UNITY_6000_0_OR_NEWER
                _bird = FindFirstObjectByType<BirdController>();
#else
                _bird = FindObjectOfType<BirdController>();
#endif
            }

            if (_spawner == null)
            {
#if UNITY_6000_0_OR_NEWER
                _spawner = FindFirstObjectByType<PipeSpawner>();
#else
                _spawner = FindObjectOfType<PipeSpawner>();
#endif
            }
        }

        public void RegisterActors(BirdController bird, PipeSpawner spawner)
        {
            _bird = bird;
            _spawner = spawner;
        }

        private float _gameOverTime;
        private const float RestartDelaySeconds = 0.35f;

        private void Start()
        {
            SetState(GameState.Ready);
            OnScoreChanged?.Invoke(Score, BestScore);
        }

        private void Update()
        {
            if (State == GameState.GameOver &&
                Time.unscaledTime - _gameOverTime >= RestartDelaySeconds &&
                InputHelper.IsRestartPressed())
            {
                RestartGame();
            }
        }

        public void StartGame()
        {
            if (State != GameState.Ready)
            {
                return;
            }

            Score = 0;
            OnScoreChanged?.Invoke(Score, BestScore);
            SetState(GameState.Playing);
        }

        public void AddScore(int amount = 1)
        {
            if (State != GameState.Playing)
            {
                return;
            }

            Score += amount;
            if (Score > BestScore)
            {
                BestScore = Score;
                PlayerPrefs.SetInt(BestScoreKey, BestScore);
                PlayerPrefs.Save();
            }

            OnScoreChanged?.Invoke(Score, BestScore);
        }

        public void TriggerGameOver()
        {
            if (State == GameState.GameOver)
            {
                return;
            }

            _gameOverTime = Time.unscaledTime;
            SetState(GameState.GameOver);
        }

        public void RestartGame()
        {
            Score = 0;
            if (_spawner != null)
            {
                _spawner.ClearPipes();
            }

            if (_bird != null)
            {
                _bird.ResetBird();
            }

            OnScoreChanged?.Invoke(Score, BestScore);
            SetState(GameState.Ready);
        }

        private void SetState(GameState newState)
        {
            State = newState;
            OnStateChanged?.Invoke(State);
        }
    }
}
