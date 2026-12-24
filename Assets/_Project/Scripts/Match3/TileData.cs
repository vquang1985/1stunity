using UnityEngine;
using LoanTheKyNgoc.Core;

namespace LoanTheKyNgoc.Match3
{
    public class TileData
    {
        public int X { get; set; }
        public int Y { get; set; }
        public ElementType GemType { get; set; }
        public SpecialGemType SpecialType { get; set; }
        public ObstacleType ObstacleType { get; set; }
        public int ObstacleHP { get; set; }
        public int CountdownTurns { get; set; }

        public Vector2Int Coord => new Vector2Int(X, Y);

        public TileData(int x, int y, ElementType gemType = ElementType.None)
        {
            X = x;
            Y = y;
            GemType = gemType;
            SpecialType = SpecialGemType.None;
            ObstacleType = ObstacleType.None;
            ObstacleHP = 0;
            CountdownTurns = 0;
        }

        public bool IsEmpty => GemType == ElementType.None && ObstacleType != ObstacleType.WoodCrate;

        public bool CanSwap()
        {
            if (GemType == ElementType.None)
            {
                return false;
            }

            if (ObstacleType == ObstacleType.Ice ||
                ObstacleType == ObstacleType.CrackedEarth ||
                ObstacleType == ObstacleType.WoodCrate)
            {
                return false;
            }

            return true;
        }

        public bool CanMatch()
        {
            if (GemType == ElementType.None)
            {
                return false;
            }

            if (ObstacleType == ObstacleType.WoodCrate || ObstacleType == ObstacleType.CrackedEarth)
            {
                return false;
            }

            return true;
        }

        public bool IsGravityBlocked()
        {
            return ObstacleType == ObstacleType.WoodCrate ||
                   ObstacleType == ObstacleType.CrackedEarth ||
                   ObstacleType == ObstacleType.Ice;
        }

        public void ClearGem()
        {
            GemType = ElementType.None;
            SpecialType = SpecialGemType.None;
        }
    }
}
