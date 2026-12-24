using System;
using System.Collections.Generic;
using UnityEngine;
using LoanTheKyNgoc.Core;
using LoanTheKyNgoc.Data;

namespace LoanTheKyNgoc.Match3
{
    public class BoardModel
    {
        public const int Width = 7;
        public const int Height = 7;

        private static readonly ElementType[] SpawnableElements =
        {
            ElementType.Fire,
            ElementType.Wood,
            ElementType.Water,
            ElementType.Light,
            ElementType.Dark,
            ElementType.Heart
        };

        private readonly TileData[,] _grid = new TileData[Width, Height];
        private readonly System.Random _rng;
        private Vector2Int _lastSwapA = new Vector2Int(-1, -1);
        private Vector2Int _lastSwapB = new Vector2Int(-1, -1);

        public BoardModel(int? seed = null)
        {
            _rng = seed.HasValue ? new System.Random(seed.Value) : new System.Random();
            for (int x = 0; x < Width; x++)
            {
                for (int y = 0; y < Height; y++)
                {
                    _grid[x, y] = new TileData(x, y, ElementType.None);
                }
            }
        }

        public TileData GetTile(int x, int y)
        {
            if (!IsInBounds(x, y))
            {
                return null;
            }

            return _grid[x, y];
        }

        public TileData GetTile(Vector2Int coord) => GetTile(coord.x, coord.y);

        public bool IsInBounds(int x, int y) => x >= 0 && x < Width && y >= 0 && y < Height;

        public void InitializeBoard(StageConfigSO config)
        {
            for (int x = 0; x < Width; x++)
            {
                for (int y = 0; y < Height; y++)
                {
                    var tile = _grid[x, y];
                    tile.SpecialType = SpecialGemType.None;
                    tile.ObstacleType = ObstacleType.None;
                    tile.ObstacleHP = 0;
                    tile.CountdownTurns = 0;
                    tile.GemType = PickNonMatchingElement(x, y);
                }
            }

            if (config != null && config.InitialObstacles != null)
            {
                foreach (var obs in config.InitialObstacles)
                {
                    if (!IsInBounds(obs.position.x, obs.position.y))
                    {
                        continue;
                    }

                    var tile = _grid[obs.position.x, obs.position.y];
                    tile.ObstacleType = obs.obstacleType;
                    tile.ObstacleHP = Math.Max(1, obs.obstacleHp);
                    tile.CountdownTurns = obs.countdownTurns;
                    if (obs.obstacleType == ObstacleType.WoodCrate)
                    {
                        tile.ClearGem();
                    }
                }
            }

            if (!HasValidMoves())
            {
                ShuffleBoard();
            }
        }

        public SwapResult TrySwap(Vector2Int a, Vector2Int b)
        {
            var result = new SwapResult { IsValid = false };
            if (!IsInBounds(a.x, a.y) || !IsInBounds(b.x, b.y))
            {
                return result;
            }

            int manhattan = Math.Abs(a.x - b.x) + Math.Abs(a.y - b.y);
            if (manhattan != 1)
            {
                return result;
            }

            TileData tileA = _grid[a.x, a.y];
            TileData tileB = _grid[b.x, b.y];
            if (!tileA.CanSwap() || !tileB.CanSwap())
            {
                return result;
            }

            _lastSwapA = a;
            _lastSwapB = b;

            // Special + Special (Combo Dai Tran Phap) or Rainbow + any gem
            bool aSpecial = tileA.SpecialType != SpecialGemType.None;
            bool bSpecial = tileB.SpecialType != SpecialGemType.None;
            bool eitherRainbow = tileA.SpecialType == SpecialGemType.Rainbow || tileB.SpecialType == SpecialGemType.Rainbow;

            SwapTileContents(tileA, tileB);

            if ((aSpecial && bSpecial) || eitherRainbow)
            {
                result.IsValid = true;
                result.IsSpecialCombo = true;
                result.DirectOutcome = ResolveSpecialSwapCombo(tileA, tileB);
                return result;
            }

            MatchResult matches = FindAllMatches();
            if (!matches.HasMatches)
            {
                SwapTileContents(tileA, tileB);
                return result;
            }

            result.IsValid = true;
            return result;
        }

        public MatchResult FindAllMatches()
        {
            var result = new MatchResult();
            var hRuns = new List<List<Vector2Int>>();
            var vRuns = new List<List<Vector2Int>>();

            // Horizontal runs
            for (int y = 0; y < Height; y++)
            {
                int x = 0;
                while (x < Width)
                {
                    TileData start = _grid[x, y];
                    if (!start.CanMatch())
                    {
                        x++;
                        continue;
                    }

                    int len = 1;
                    while (x + len < Width && _grid[x + len, y].CanMatch() && _grid[x + len, y].GemType == start.GemType)
                    {
                        len++;
                    }

                    if (len >= 3)
                    {
                        var run = new List<Vector2Int>();
                        for (int k = 0; k < len; k++)
                        {
                            run.Add(new Vector2Int(x + k, y));
                        }

                        hRuns.Add(run);
                    }

                    x += len;
                }
            }

            // Vertical runs
            for (int x = 0; x < Width; x++)
            {
                int y = 0;
                while (y < Height)
                {
                    TileData start = _grid[x, y];
                    if (!start.CanMatch())
                    {
                        y++;
                        continue;
                    }

                    int len = 1;
                    while (y + len < Height && _grid[x, y + len].CanMatch() && _grid[x, y + len].GemType == start.GemType)
                    {
                        len++;
                    }

                    if (len >= 3)
                    {
                        var run = new List<Vector2Int>();
                        for (int k = 0; k < len; k++)
                        {
                            run.Add(new Vector2Int(x, y + k));
                        }

                        vRuns.Add(run);
                    }

                    y += len;
                }
            }

            // Merge intersecting runs of same color into MatchGroups (handles L/T shapes)
            var usedV = new bool[vRuns.Count];
            foreach (var hRun in hRuns)
            {
                ElementType elem = _grid[hRun[0].x, hRun[0].y].GemType;
                var group = new MatchGroup { Element = elem };
                var cellSet = new HashSet<Vector2Int>(hRun);
                bool intersected = false;

                for (int vi = 0; vi < vRuns.Count; vi++)
                {
                    if (usedV[vi]) continue;
                    var vRun = vRuns[vi];
                    if (_grid[vRun[0].x, vRun[0].y].GemType != elem) continue;

                    bool sharesCell = false;
                    foreach (var c in vRun)
                    {
                        if (cellSet.Contains(c))
                        {
                            sharesCell = true;
                            break;
                        }
                    }

                    if (sharesCell)
                    {
                        usedV[vi] = true;
                        intersected = true;
                        foreach (var c in vRun)
                        {
                            cellSet.Add(c);
                        }
                    }
                }

                group.Cells.AddRange(cellSet);
                AssignSpecialSpawn(group, intersected, isHorizontal: true, hRun.Count);
                result.Groups.Add(group);
            }

            for (int vi = 0; vi < vRuns.Count; vi++)
            {
                if (usedV[vi]) continue;
                var vRun = vRuns[vi];
                ElementType elem = _grid[vRun[0].x, vRun[0].y].GemType;
                var group = new MatchGroup { Element = elem };
                group.Cells.AddRange(vRun);
                AssignSpecialSpawn(group, intersected: false, isHorizontal: false, vRun.Count);
                result.Groups.Add(group);
            }

            foreach (var group in result.Groups)
            {
                foreach (var c in group.Cells)
                {
                    if (result.AllMatchedCells.Add(c))
                    {
                        if (!result.CountPerColumn.ContainsKey(c.x))
                        {
                            result.CountPerColumn[c.x] = 0;
                        }

                        result.CountPerColumn[c.x]++;
                    }
                }
            }

            return result;
        }

        public ResolveOutcome ResolveMatches(MatchResult matchResult)
        {
            var outcome = new ResolveOutcome();
            if (matchResult == null || !matchResult.HasMatches)
            {
                return outcome;
            }

            var toClear = new Queue<Vector2Int>();
            var queued = new HashSet<Vector2Int>();
            var spawnMap = new Dictionary<Vector2Int, (ElementType elem, SpecialGemType special)>();

            foreach (var group in matchResult.Groups)
            {
                if (group.Cells.Count > outcome.LargestGroupSize)
                {
                    outcome.LargestGroupSize = group.Cells.Count;
                }

                if (group.SpawnSpecial != SpecialGemType.None && !spawnMap.ContainsKey(group.SpawnCoord))
                {
                    spawnMap[group.SpawnCoord] = (group.Element, group.SpawnSpecial);
                }

                foreach (var c in group.Cells)
                {
                    if (queued.Add(c))
                    {
                        toClear.Enqueue(c);
                    }
                }
            }

            ProcessClearQueue(toClear, queued, outcome, spawnMap);
            return outcome;
        }

        public List<TileMove> ApplyGravityAndRefill()
        {
            var moves = new List<TileMove>();

            for (int x = 0; x < Width; x++)
            {
                int writeY = 0;
                for (int y = 0; y < Height; y++)
                {
                    TileData current = _grid[x, y];
                    if (current.IsGravityBlocked())
                    {
                        writeY = y + 1;
                        continue;
                    }

                    if (current.GemType != ElementType.None)
                    {
                        while (writeY < y && _grid[x, writeY].IsGravityBlocked())
                        {
                            writeY++;
                        }

                        if (writeY != y)
                        {
                            TileData dest = _grid[x, writeY];
                            dest.GemType = current.GemType;
                            dest.SpecialType = current.SpecialType;
                            current.ClearGem();

                            moves.Add(new TileMove
                            {
                                From = new Vector2Int(x, y),
                                To = new Vector2Int(x, writeY),
                                IsNewSpawn = false,
                                GemType = dest.GemType,
                                SpecialType = dest.SpecialType
                            });
                        }

                        writeY++;
                    }
                }

                // Refill empty non-blocked slots from top
                int spawnOffset = 0;
                for (int y = 0; y < Height; y++)
                {
                    TileData tile = _grid[x, y];
                    if (tile.IsGravityBlocked())
                    {
                        continue;
                    }

                    if (tile.GemType == ElementType.None)
                    {
                        tile.GemType = PickRandomElement();
                        tile.SpecialType = SpecialGemType.None;
                        moves.Add(new TileMove
                        {
                            From = new Vector2Int(x, Height + spawnOffset),
                            To = new Vector2Int(x, y),
                            IsNewSpawn = true,
                            GemType = tile.GemType,
                            SpecialType = SpecialGemType.None
                        });
                        spawnOffset++;
                    }
                }
            }

            return moves;
        }

        public bool HasValidMoves()
        {
            for (int x = 0; x < Width; x++)
            {
                for (int y = 0; y < Height; y++)
                {
                    TileData a = _grid[x, y];
                    if (!a.CanSwap()) continue;

                    if (x + 1 < Width && _grid[x + 1, y].CanSwap())
                    {
                        if (WouldSwapCreateMatchOrCombo(a, _grid[x + 1, y]))
                        {
                            return true;
                        }
                    }

                    if (y + 1 < Height && _grid[x, y + 1].CanSwap())
                    {
                        if (WouldSwapCreateMatchOrCombo(a, _grid[x, y + 1]))
                        {
                            return true;
                        }
                    }
                }
            }

            return false;
        }

        public void ShuffleBoard()
        {
            var swappable = new List<TileData>();
            for (int x = 0; x < Width; x++)
            {
                for (int y = 0; y < Height; y++)
                {
                    if (_grid[x, y].CanSwap())
                    {
                        swappable.Add(_grid[x, y]);
                    }
                }
            }

            for (int attempt = 0; attempt < 25; attempt++)
            {
                for (int i = swappable.Count - 1; i > 0; i--)
                {
                    int j = _rng.Next(i + 1);
                    ElementType tmp = swappable[i].GemType;
                    swappable[i].GemType = swappable[j].GemType;
                    swappable[j].GemType = tmp;
                }

                if (!FindAllMatches().HasMatches && HasValidMoves())
                {
                    return;
                }
            }

            // Fallback: guarantee a clean valid board
            for (int x = 0; x < Width; x++)
            {
                for (int y = 0; y < Height; y++)
                {
                    if (_grid[x, y].CanSwap())
                    {
                        _grid[x, y].GemType = PickNonMatchingElement(x, y);
                    }
                }
            }
        }

        public int ConvertRandomGems(ElementType targetElement, int count)
        {
            var candidates = new List<TileData>();
            for (int x = 0; x < Width; x++)
            {
                for (int y = 0; y < Height; y++)
                {
                    var t = _grid[x, y];
                    if (t.CanSwap() && t.GemType != targetElement)
                    {
                        candidates.Add(t);
                    }
                }
            }

            int converted = 0;
            while (converted < count && candidates.Count > 0)
            {
                int idx = _rng.Next(candidates.Count);
                candidates[idx].GemType = targetElement;
                candidates.RemoveAt(idx);
                converted++;
            }

            return converted;
        }

        public int ClearObstacleType(ObstacleType type)
        {
            int cleared = 0;
            for (int x = 0; x < Width; x++)
            {
                for (int y = 0; y < Height; y++)
                {
                    if (_grid[x, y].ObstacleType == type)
                    {
                        _grid[x, y].ObstacleType = ObstacleType.None;
                        _grid[x, y].ObstacleHP = 0;
                        cleared++;
                    }
                }
            }

            return cleared;
        }

        public void ShuffleAndCreateCombo4(ElementType preferredElement)
        {
            ShuffleBoard();
            int row = Height / 2;
            for (int x = 1; x <= 4; x++)
            {
                if (_grid[x, row].CanSwap())
                {
                    _grid[x, row].GemType = preferredElement;
                }
            }
        }

        public ResolveOutcome DetonateAllOfElement(ElementType targetElement)
        {
            var outcome = new ResolveOutcome();
            var toClear = new Queue<Vector2Int>();
            var queued = new HashSet<Vector2Int>();

            for (int x = 0; x < Width; x++)
            {
                for (int y = 0; y < Height; y++)
                {
                    var t = _grid[x, y];
                    if (t.CanMatch() && t.GemType == targetElement)
                    {
                        var c = new Vector2Int(x, y);
                        if (queued.Add(c))
                        {
                            toClear.Enqueue(c);
                        }
                    }
                }
            }

            outcome.LargestGroupSize = Math.Max(3, toClear.Count);
            ProcessClearQueue(toClear, queued, outcome, null);
            return outcome;
        }

        public bool SpawnSpecialAtRandom(SpecialGemType specialType, ElementType preferredElement)
        {
            var candidates = new List<TileData>();
            for (int x = 0; x < Width; x++)
            {
                for (int y = 0; y < Height; y++)
                {
                    var t = _grid[x, y];
                    if (t.CanSwap() && t.SpecialType == SpecialGemType.None)
                    {
                        candidates.Add(t);
                    }
                }
            }

            if (candidates.Count == 0)
            {
                return false;
            }

            TileData chosen = candidates[_rng.Next(candidates.Count)];
            if (preferredElement != ElementType.None)
            {
                chosen.GemType = preferredElement;
            }

            chosen.SpecialType = specialType;
            return true;
        }

        public int ApplyObstacleToRandomTiles(ObstacleType obstacleType, int count, int hp = 1, int countdown = 0)
        {
            var candidates = new List<TileData>();
            for (int x = 0; x < Width; x++)
            {
                for (int y = 0; y < Height; y++)
                {
                    var t = _grid[x, y];
                    if (t.ObstacleType == ObstacleType.None && t.GemType != ElementType.None)
                    {
                        candidates.Add(t);
                    }
                }
            }

            int applied = 0;
            while (applied < count && candidates.Count > 0)
            {
                int idx = _rng.Next(candidates.Count);
                TileData tile = candidates[idx];
                tile.ObstacleType = obstacleType;
                tile.ObstacleHP = Math.Max(1, hp);
                tile.CountdownTurns = countdown;
                candidates.RemoveAt(idx);
                applied++;
            }

            return applied;
        }

        public int TickCountdownBarrels()
        {
            int exploded = 0;
            for (int x = 0; x < Width; x++)
            {
                for (int y = 0; y < Height; y++)
                {
                    var t = _grid[x, y];
                    if (t.ObstacleType == ObstacleType.CountdownBarrel)
                    {
                        t.CountdownTurns--;
                        if (t.CountdownTurns <= 0)
                        {
                            exploded++;
                            t.ObstacleType = ObstacleType.None;
                            t.ObstacleHP = 0;
                            t.CountdownTurns = 0;
                        }
                    }
                }
            }

            return exploded;
        }

        private ResolveOutcome ResolveSpecialSwapCombo(TileData tileA, TileData tileB)
        {
            var outcome = new ResolveOutcome { LargestGroupSize = 5 };
            var toClear = new Queue<Vector2Int>();
            var queued = new HashSet<Vector2Int>();

            bool aRainbow = tileA.SpecialType == SpecialGemType.Rainbow;
            bool bRainbow = tileB.SpecialType == SpecialGemType.Rainbow;

            if (aRainbow && bRainbow)
            {
                for (int x = 0; x < Width; x++)
                    for (int y = 0; y < Height; y++)
                        EnqueueIfValid(new Vector2Int(x, y), toClear, queued);
            }
            else if (aRainbow || bRainbow)
            {
                TileData rainbowTile = aRainbow ? tileA : tileB;
                TileData otherTile = aRainbow ? tileB : tileA;
                ElementType targetColor = otherTile.GemType;

                EnqueueIfValid(rainbowTile.Coord, toClear, queued);
                for (int x = 0; x < Width; x++)
                {
                    for (int y = 0; y < Height; y++)
                    {
                        if (_grid[x, y].GemType == targetColor)
                        {
                            EnqueueIfValid(new Vector2Int(x, y), toClear, queued);
                        }
                    }
                }
            }
            else
            {
                // Line + Line, Bomb + Line, Bomb + Bomb => wide cross or 5x5 blast
                int radius = (tileA.SpecialType == SpecialGemType.Bomb3x3 && tileB.SpecialType == SpecialGemType.Bomb3x3) ? 2 : 1;
                for (int dx = -radius; dx <= radius; dx++)
                {
                    for (int dy = -radius; dy <= radius; dy++)
                    {
                        EnqueueIfValid(new Vector2Int(tileB.X + dx, tileB.Y + dy), toClear, queued);
                    }
                }

                for (int x = 0; x < Width; x++) EnqueueIfValid(new Vector2Int(x, tileB.Y), toClear, queued);
                for (int y = 0; y < Height; y++) EnqueueIfValid(new Vector2Int(tileB.X, y), toClear, queued);
            }

            tileA.SpecialType = SpecialGemType.None;
            tileB.SpecialType = SpecialGemType.None;
            ProcessClearQueue(toClear, queued, outcome, null);
            return outcome;
        }

        private void ProcessClearQueue(
            Queue<Vector2Int> toClear,
            HashSet<Vector2Int> queued,
            ResolveOutcome outcome,
            Dictionary<Vector2Int, (ElementType elem, SpecialGemType special)> spawnMap)
        {
            var initialMatched = new List<Vector2Int>(queued);
            int safety = 0;
            const int maxIterations = Width * Height * 4;

            while (toClear.Count > 0 && safety++ < maxIterations)
            {
                Vector2Int c = toClear.Dequeue();
                TileData tile = GetTile(c);
                if (tile == null) continue;

                // If Ice, crack ice first
                if (tile.ObstacleType == ObstacleType.Ice)
                {
                    tile.ObstacleHP--;
                    if (tile.ObstacleHP <= 0)
                    {
                        tile.ObstacleType = ObstacleType.None;
                    }

                    continue;
                }

                // Clear Fog or CountdownBarrel when matched directly
                if (tile.ObstacleType == ObstacleType.Fog || tile.ObstacleType == ObstacleType.CountdownBarrel)
                {
                    tile.ObstacleType = ObstacleType.None;
                    tile.ObstacleHP = 0;
                    tile.CountdownTurns = 0;
                }

                SpecialGemType existingSpecial = tile.SpecialType;
                ElementType elem = tile.GemType;

                if (existingSpecial != SpecialGemType.None)
                {
                    tile.SpecialType = SpecialGemType.None;
                    TriggerSpecialExplosion(c, existingSpecial, elem, toClear, queued);
                }

                outcome.RecordClear(c, elem);

                if (spawnMap != null && spawnMap.TryGetValue(c, out var spawnInfo))
                {
                    tile.GemType = spawnInfo.elem;
                    tile.SpecialType = spawnInfo.special;
                    outcome.SpawnedSpecials.Add((c, spawnInfo.elem, spawnInfo.special));
                }
                else
                {
                    tile.ClearGem();
                }
            }

            // Damage adjacent WoodCrate & CrackedEarth
            Vector2Int[] dirs = { Vector2Int.up, Vector2Int.down, Vector2Int.left, Vector2Int.right };
            var damagedObstacles = new HashSet<Vector2Int>();

            foreach (var c in initialMatched)
            {
                foreach (var d in dirs)
                {
                    Vector2Int n = c + d;
                    if (!IsInBounds(n.x, n.y) || !damagedObstacles.Add(n)) continue;
                    TileData neighbor = _grid[n.x, n.y];
                    if (neighbor.ObstacleType == ObstacleType.WoodCrate || neighbor.ObstacleType == ObstacleType.CrackedEarth)
                    {
                        neighbor.ObstacleHP--;
                        if (neighbor.ObstacleHP <= 0)
                        {
                            neighbor.ObstacleType = ObstacleType.None;
                            neighbor.ObstacleHP = 0;
                        }
                    }
                }
            }
        }

        private void TriggerSpecialExplosion(
            Vector2Int origin,
            SpecialGemType special,
            ElementType elem,
            Queue<Vector2Int> toClear,
            HashSet<Vector2Int> queued)
        {
            switch (special)
            {
                case SpecialGemType.LineH:
                    for (int x = 0; x < Width; x++) EnqueueIfValid(new Vector2Int(x, origin.y), toClear, queued);
                    break;
                case SpecialGemType.LineV:
                    for (int y = 0; y < Height; y++) EnqueueIfValid(new Vector2Int(origin.x, y), toClear, queued);
                    break;
                case SpecialGemType.Bomb3x3:
                    for (int dx = -1; dx <= 1; dx++)
                        for (int dy = -1; dy <= 1; dy++)
                            EnqueueIfValid(new Vector2Int(origin.x + dx, origin.y + dy), toClear, queued);
                    break;
                case SpecialGemType.Rainbow:
                    for (int x = 0; x < Width; x++)
                        for (int y = 0; y < Height; y++)
                            if (_grid[x, y].GemType == elem)
                                EnqueueIfValid(new Vector2Int(x, y), toClear, queued);
                    break;
            }
        }

        private void EnqueueIfValid(Vector2Int coord, Queue<Vector2Int> queue, HashSet<Vector2Int> seen)
        {
            if (IsInBounds(coord.x, coord.y) && seen.Add(coord))
            {
                queue.Enqueue(coord);
            }
        }

        private void AssignSpecialSpawn(MatchGroup group, bool intersected, bool isHorizontal, int runLength)
        {
            Vector2Int spawnCoord = group.Cells[0];
            if (group.Cells.Contains(_lastSwapB)) spawnCoord = _lastSwapB;
            else if (group.Cells.Contains(_lastSwapA)) spawnCoord = _lastSwapA;

            group.SpawnCoord = spawnCoord;

            if (runLength >= 5)
            {
                group.SpawnSpecial = SpecialGemType.Rainbow;
            }
            else if (intersected)
            {
                group.SpawnSpecial = SpecialGemType.Bomb3x3;
            }
            else if (runLength == 4)
            {
                group.SpawnSpecial = isHorizontal ? SpecialGemType.LineH : SpecialGemType.LineV;
            }
            else
            {
                group.SpawnSpecial = SpecialGemType.None;
            }
        }

        private bool WouldSwapCreateMatchOrCombo(TileData a, TileData b)
        {
            if (a.SpecialType == SpecialGemType.Rainbow || b.SpecialType == SpecialGemType.Rainbow ||
                (a.SpecialType != SpecialGemType.None && b.SpecialType != SpecialGemType.None))
            {
                return true;
            }

            SwapTileContents(a, b);
            bool hasMatch = FindAllMatches().HasMatches;
            SwapTileContents(a, b);
            return hasMatch;
        }

        private void SwapTileContents(TileData a, TileData b)
        {
            ElementType tmpGem = a.GemType;
            SpecialGemType tmpSpec = a.SpecialType;

            a.GemType = b.GemType;
            a.SpecialType = b.SpecialType;

            b.GemType = tmpGem;
            b.SpecialType = tmpSpec;
        }

        private ElementType PickNonMatchingElement(int x, int y)
        {
            var allowed = new List<ElementType>(SpawnableElements);
            if (x >= 2 && _grid[x - 1, y].GemType == _grid[x - 2, y].GemType)
            {
                allowed.Remove(_grid[x - 1, y].GemType);
            }

            if (y >= 2 && _grid[x, y - 1].GemType == _grid[x, y - 2].GemType)
            {
                allowed.Remove(_grid[x, y - 1].GemType);
            }

            return allowed[_rng.Next(allowed.Count)];
        }

        private ElementType PickRandomElement()
        {
            return SpawnableElements[_rng.Next(SpawnableElements.Length)];
        }
    }
}
