using System;
using System.Collections;
using System.Collections.Generic;
using UnityEngine;
using UnityEngine.UI;
using LoanTheKyNgoc.Core;
using LoanTheKyNgoc.Data;

namespace LoanTheKyNgoc.Match3
{
    public class BoardView : MonoBehaviour
    {
        [Header("Layout")]
        [SerializeField] private RectTransform gridContainer;
        [SerializeField] private float cellSize = 72f;
        [SerializeField] private float cellSpacing = 6f;

        [Header("Animation Timings")]
        [SerializeField] private float swapDuration = 0.16f;
        [SerializeField] private float resolvePause = 0.18f;
        [SerializeField] private float fallDuration = 0.18f;

        public BoardModel Model { get; private set; }
        public bool InputEnabled { get; set; }

        public event Action<int> OnPlayerTurnSequenceCompleted;

        private readonly TileView[,] _views = new TileView[BoardModel.Width, BoardModel.Height];
        private Vector2Int? _selectedCoord;
        private bool _isBusy;

        public void ConfigureContainer(RectTransform container, float size = 72f, float spacing = 6f)
        {
            gridContainer = container;
            cellSize = size;
            cellSpacing = spacing;
        }

        public void InitializeBoard(StageConfigSO stageConfig)
        {
            if (gridContainer == null)
            {
                gridContainer = GetComponent<RectTransform>();
            }

            Model = new BoardModel();
            Model.InitializeBoard(stageConfig);
            BuildGridViews();
            RefreshAllViews();
            _selectedCoord = null;
            _isBusy = false;
        }

        public void RefreshAllViews()
        {
            if (Model == null) return;

            for (int x = 0; x < BoardModel.Width; x++)
            {
                for (int y = 0; y < BoardModel.Height; y++)
                {
                    if (_views[x, y] != null)
                    {
                        _views[x, y].RectTransform.anchoredPosition = CoordToAnchoredPos(x, y);
                        _views[x, y].Render(Model.GetTile(x, y));
                    }
                }
            }
        }

        public void HighlightTiles(List<Vector2Int> coords)
        {
            for (int x = 0; x < BoardModel.Width; x++)
            {
                for (int y = 0; y < BoardModel.Height; y++)
                {
                    if (_views[x, y] != null)
                    {
                        _views[x, y].SetTutorialHighlight(false);
                    }
                }
            }

            if (coords == null) return;
            foreach (var c in coords)
            {
                if (Model != null && Model.IsInBounds(c.x, c.y) && _views[c.x, c.y] != null)
                {
                    _views[c.x, c.y].SetTutorialHighlight(true);
                }
            }
        }

        public void TriggerSkillOutcomeCascade(ResolveOutcome skillOutcome)
        {
            if (_isBusy || Model == null) return;
            StartCoroutine(ResolveExternalOutcomeRoutine(skillOutcome));
        }

        private void BuildGridViews()
        {
            for (int i = gridContainer.childCount - 1; i >= 0; i--)
            {
                Destroy(gridContainer.GetChild(i).gameObject);
            }

            for (int x = 0; x < BoardModel.Width; x++)
            {
                for (int y = 0; y < BoardModel.Height; y++)
                {
                    var tileObj = new GameObject($"Tile_{x}_{y}");
                    tileObj.transform.SetParent(gridContainer, false);
                    var rect = tileObj.AddComponent<RectTransform>();
                    rect.sizeDelta = new Vector2(cellSize, cellSize);
                    rect.anchorMin = new Vector2(0.5f, 0.5f);
                    rect.anchorMax = new Vector2(0.5f, 0.5f);
                    rect.anchoredPosition = CoordToAnchoredPos(x, y);

                    var view = tileObj.AddComponent<TileView>();
                    view.Initialize(new Vector2Int(x, y), HandleTileClicked, HandleTileSwiped);
                    _views[x, y] = view;
                }
            }
        }

        private Vector2 CoordToAnchoredPos(int x, int y)
        {
            float step = cellSize + cellSpacing;
            float offsetX = (BoardModel.Width - 1) * 0.5f * step;
            float offsetY = (BoardModel.Height - 1) * 0.5f * step;
            return new Vector2(x * step - offsetX, y * step - offsetY);
        }

        private void HandleTileClicked(Vector2Int coord)
        {
            if (!InputEnabled || _isBusy || Model == null) return;

            if (!_selectedCoord.HasValue)
            {
                if (Model.GetTile(coord).CanSwap())
                {
                    _selectedCoord = coord;
                    _views[coord.x, coord.y].SetSelected(true);
                }

                return;
            }

            Vector2Int prev = _selectedCoord.Value;
            _views[prev.x, prev.y].SetSelected(false);
            _selectedCoord = null;

            if (prev == coord) return;

            int dist = Mathf.Abs(prev.x - coord.x) + Mathf.Abs(prev.y - coord.y);
            if (dist == 1)
            {
                StartCoroutine(SwapAndResolveRoutine(prev, coord));
            }
            else if (Model.GetTile(coord).CanSwap())
            {
                _selectedCoord = coord;
                _views[coord.x, coord.y].SetSelected(true);
            }
        }

        private void HandleTileSwiped(Vector2Int from, Vector2Int to)
        {
            if (!InputEnabled || _isBusy || Model == null) return;
            if (!Model.IsInBounds(to.x, to.y)) return;

            if (_selectedCoord.HasValue)
            {
                var prev = _selectedCoord.Value;
                _views[prev.x, prev.y].SetSelected(false);
                _selectedCoord = null;
            }

            StartCoroutine(SwapAndResolveRoutine(from, to));
        }

        private IEnumerator SwapAndResolveRoutine(Vector2Int a, Vector2Int b)
        {
            _isBusy = true;
            HighlightTiles(null);
            GameEvents.RaiseBattleStateChanged(BattleState.Swapping);

            yield return AnimateSwap(a, b);

            SwapResult swapResult = Model.TrySwap(a, b);
            if (!swapResult.IsValid)
            {
                // Revert visual swap
                yield return AnimateSwap(b, a);
                RefreshAllViews();
                _isBusy = false;
                GameEvents.RaiseBattleStateChanged(BattleState.PlayerInput);
                yield break;
            }

            int comboStep = 0;

            if (swapResult.IsSpecialCombo && swapResult.DirectOutcome != null)
            {
                comboStep++;
                RefreshAllViews();
                EmitMatchEvent(swapResult.DirectOutcome, comboStep);
                yield return new WaitForSeconds(resolvePause);
                yield return ApplyGravityRoutine();
            }

            yield return RunCascadeLoop(comboStep, finalCombo =>
            {
                comboStep = finalCombo;
            });

            if (!Model.HasValidMoves())
            {
                GameEvents.RaiseCombatLog("Ban co bi ket! Tu dong xao lai ban co...");
                Model.ShuffleBoard();
                RefreshAllViews();
                yield return new WaitForSeconds(0.25f);
            }

            _isBusy = false;
            OnPlayerTurnSequenceCompleted?.Invoke(comboStep);
        }

        private IEnumerator ResolveExternalOutcomeRoutine(ResolveOutcome outcome)
        {
            _isBusy = true;
            RefreshAllViews();
            if (outcome != null && outcome.ClearedCells.Count > 0)
            {
                EmitMatchEvent(outcome, 1);
                yield return new WaitForSeconds(resolvePause);
                yield return ApplyGravityRoutine();
            }

            int combo = 1;
            yield return RunCascadeLoop(combo, c => combo = c);
            RefreshAllViews();
            _isBusy = false;
        }

        private IEnumerator RunCascadeLoop(int startingCombo, Action<int> onDone)
        {
            int comboStep = startingCombo;
            int safety = 0;
            const int maxCascades = 20;

            while (safety++ < maxCascades)
            {
                MatchResult matches = Model.FindAllMatches();
                if (!matches.HasMatches)
                {
                    break;
                }

                comboStep++;
                GameEvents.RaiseBattleStateChanged(BattleState.ResolvingMatches);
                ResolveOutcome outcome = Model.ResolveMatches(matches);
                RefreshAllViews();
                EmitMatchEvent(outcome, comboStep);

                yield return new WaitForSeconds(resolvePause);
                yield return ApplyGravityRoutine();
            }

            onDone?.Invoke(comboStep);
        }

        private IEnumerator ApplyGravityRoutine()
        {
            GameEvents.RaiseBattleStateChanged(BattleState.CascadingGravity);
            List<TileMove> moves = Model.ApplyGravityAndRefill();
            RefreshAllViews();

            if (moves.Count == 0)
            {
                yield break;
            }

            // Animate moving tiles from their start positions to final positions
            var startPositions = new Dictionary<TileView, Vector2>();
            var endPositions = new Dictionary<TileView, Vector2>();

            foreach (var move in moves)
            {
                TileView view = _views[move.To.x, move.To.y];
                if (view == null) continue;

                Vector2 fromPos = CoordToAnchoredPos(move.From.x, move.From.y);
                Vector2 toPos = CoordToAnchoredPos(move.To.x, move.To.y);
                startPositions[view] = fromPos;
                endPositions[view] = toPos;
                view.RectTransform.anchoredPosition = fromPos;
            }

            float elapsed = 0f;
            while (elapsed < fallDuration)
            {
                elapsed += Time.deltaTime;
                float t = Mathf.Clamp01(elapsed / fallDuration);
                float eased = 1f - Mathf.Pow(1f - t, 3f);

                foreach (var kv in startPositions)
                {
                    kv.Key.RectTransform.anchoredPosition = Vector2.Lerp(kv.Value, endPositions[kv.Key], eased);
                }

                yield return null;
            }

            foreach (var kv in endPositions)
            {
                kv.Key.RectTransform.anchoredPosition = kv.Value;
            }
        }

        private IEnumerator AnimateSwap(Vector2Int a, Vector2Int b)
        {
            TileView viewA = _views[a.x, a.y];
            TileView viewB = _views[b.x, b.y];
            if (viewA == null || viewB == null) yield break;

            Vector2 posA = CoordToAnchoredPos(a.x, a.y);
            Vector2 posB = CoordToAnchoredPos(b.x, b.y);

            float elapsed = 0f;
            while (elapsed < swapDuration)
            {
                elapsed += Time.deltaTime;
                float t = Mathf.Clamp01(elapsed / swapDuration);
                viewA.RectTransform.anchoredPosition = Vector2.Lerp(posA, posB, t);
                viewB.RectTransform.anchoredPosition = Vector2.Lerp(posB, posA, t);
                yield return null;
            }

            viewA.RectTransform.anchoredPosition = posA;
            viewB.RectTransform.anchoredPosition = posB;
        }

        private void EmitMatchEvent(ResolveOutcome outcome, int comboStep)
        {
            if (outcome == null || outcome.ClearedCells.Count == 0) return;

            var payload = new MatchResolvedPayload
            {
                ComboStep = comboStep,
                ClearedByElement = outcome.ClearedByElement,
                ClearedByColumnAndElement = outcome.ClearedByColumnAndElement,
                TotalClearedCount = outcome.ClearedCells.Count,
                LargestGroupSize = outcome.LargestGroupSize
            };

            GameEvents.RaiseMatchResolved(payload);
        }
    }
}
