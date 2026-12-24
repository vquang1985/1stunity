using UnityEngine;

namespace LoanTheKyNgoc.Core
{
    public static class ElementChart
    {
        public static float GetMultiplier(ElementType attacker, ElementType defender)
        {
            if (attacker == ElementType.None || defender == ElementType.None ||
                attacker == ElementType.Heart || defender == ElementType.Heart)
            {
                return 1.0f;
            }

            // Fire > Wood > Water > Fire
            if (attacker == ElementType.Fire && defender == ElementType.Wood) return 1.5f;
            if (attacker == ElementType.Wood && defender == ElementType.Water) return 1.5f;
            if (attacker == ElementType.Water && defender == ElementType.Fire) return 1.5f;

            if (attacker == ElementType.Wood && defender == ElementType.Fire) return 0.75f;
            if (attacker == ElementType.Water && defender == ElementType.Wood) return 0.75f;
            if (attacker == ElementType.Fire && defender == ElementType.Water) return 0.75f;

            // Light <-> Dark both deal 1.5x to each other
            if ((attacker == ElementType.Light && defender == ElementType.Dark) ||
                (attacker == ElementType.Dark && defender == ElementType.Light))
            {
                return 1.5f;
            }

            return 1.0f;
        }

        public static float GetWeatherMultiplier(ElementType attacker, WeatherType weather)
        {
            if (weather == WeatherType.SoutheastWind && attacker == ElementType.Fire)
            {
                return 1.3f;
            }

            return 1.0f;
        }

        public static Color GetElementColor(ElementType element)
        {
            switch (element)
            {
                case ElementType.Fire: return new Color(0.92f, 0.27f, 0.22f, 1f);
                case ElementType.Wood: return new Color(0.24f, 0.72f, 0.34f, 1f);
                case ElementType.Water: return new Color(0.20f, 0.56f, 0.94f, 1f);
                case ElementType.Light: return new Color(0.97f, 0.82f, 0.22f, 1f);
                case ElementType.Dark: return new Color(0.56f, 0.28f, 0.80f, 1f);
                case ElementType.Heart: return new Color(0.95f, 0.42f, 0.65f, 1f);
                default: return new Color(0.45f, 0.45f, 0.50f, 1f);
            }
        }

        public static string GetElementLabel(ElementType element)
        {
            switch (element)
            {
                case ElementType.Fire: return "Hoa";
                case ElementType.Wood: return "Moc";
                case ElementType.Water: return "Thuy";
                case ElementType.Light: return "Quang";
                case ElementType.Dark: return "Am";
                case ElementType.Heart: return "Tam";
                default: return "-";
            }
        }
    }
}
