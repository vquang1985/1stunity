using System.Collections.Generic;
using UnityEngine;
using LoanTheKyNgoc.Core;

namespace LoanTheKyNgoc.Match3
{
    public class MatchGroup
    {
        public ElementType Element { get; set; }
        public List<Vector2Int> Cells { get; } = new List<Vector2Int>();
        public SpecialGemType SpawnSpecial { get; set; } = SpecialGemType.None;
        public Vector2Int SpawnCoord { get; set; }
    }

    public class MatchResult
    {
        public List<MatchGroup> Groups { get; } = new List<MatchGroup>();
        public HashSet<Vector2Int> AllMatchedCells { get; } = new HashSet<Vector2Int>();
        public Dictionary<int, int> CountPerColumn { get; } = new Dictionary<int, int>();

        public bool HasMatches => Groups.Count > 0;
    }

    public struct TileMove
    {
        public Vector2Int From;
        public Vector2Int To;
        public bool IsNewSpawn;
        public ElementType GemType;
        public SpecialGemType SpecialType;
    }

    public class ResolveOutcome
    {
        public HashSet<Vector2Int> ClearedCells { get; } = new HashSet<Vector2Int>();
        public Dictionary<ElementType, int> ClearedByElement { get; } = new Dictionary<ElementType, int>();
        public Dictionary<int, Dictionary<ElementType, int>> ClearedByColumnAndElement { get; } = new Dictionary<int, Dictionary<ElementType, int>>();
        public List<(Vector2Int coord, ElementType elem, SpecialGemType special)> SpawnedSpecials { get; } = new List<(Vector2Int, ElementType, SpecialGemType)>();
        public int LargestGroupSize { get; set; }
        public int ExplodedBarrels { get; set; }

        public void RecordClear(Vector2Int coord, ElementType elem)
        {
            ClearedCells.Add(coord);
            if (elem == ElementType.None)
            {
                return;
            }

            if (!ClearedByElement.ContainsKey(elem))
            {
                ClearedByElement[elem] = 0;
            }

            ClearedByElement[elem]++;

            if (!ClearedByColumnAndElement.TryGetValue(coord.x, out var colMap))
            {
                colMap = new Dictionary<ElementType, int>();
                ClearedByColumnAndElement[coord.x] = colMap;
            }

            if (!colMap.ContainsKey(elem))
            {
                colMap[elem] = 0;
            }

            colMap[elem]++;
        }
    }

    public class SwapResult
    {
        public bool IsValid { get; set; }
        public bool IsSpecialCombo { get; set; }
        public ResolveOutcome DirectOutcome { get; set; }
    }
}
