using UnityEngine;

namespace LoanTheKyNgoc.Core
{
    public static class ProceduralArt
    {
        private static Sprite _roundedRectSprite;
        private static Sprite _circleSprite;
        private static Sprite _diamondSprite;
        private static Font _defaultFont;

        public static Font GetDefaultFont()
        {
            if (_defaultFont == null)
            {
                _defaultFont = Resources.GetBuiltinResource<Font>("LegacyRuntime.ttf");
                if (_defaultFont == null)
                {
                    _defaultFont = Resources.GetBuiltinResource<Font>("Arial.ttf");
                }
            }

            return _defaultFont;
        }

        public static Sprite GetRoundedRectSprite()
        {
            if (_roundedRectSprite != null) return _roundedRectSprite;

            const int size = 64;
            const int radius = 12;
            var tex = new Texture2D(size, size, TextureFormat.RGBA32, false)
            {
                filterMode = FilterMode.Bilinear,
                wrapMode = TextureWrapMode.Clamp
            };

            for (int y = 0; y < size; y++)
            {
                for (int x = 0; x < size; x++)
                {
                    bool inside = IsInsideRoundedRect(x, y, size, size, radius);
                    if (!inside)
                    {
                        tex.SetPixel(x, y, Color.clear);
                    }
                    else
                    {
                        bool edge = !IsInsideRoundedRect(x - 2, y, size, size, radius) ||
                                    !IsInsideRoundedRect(x + 2, y, size, size, radius) ||
                                    !IsInsideRoundedRect(x, y - 2, size, size, radius) ||
                                    !IsInsideRoundedRect(x, y + 2, size, size, radius);
                        float shade = edge ? 0.78f : Mathf.Lerp(0.88f, 1.05f, (float)y / size);
                        tex.SetPixel(x, y, new Color(shade, shade, shade, 1f));
                    }
                }
            }

            tex.Apply();
            _roundedRectSprite = Sprite.Create(tex, new Rect(0, 0, size, size), new Vector2(0.5f, 0.5f), 64f, 0, SpriteMeshType.FullRect, new Vector4(radius, radius, radius, radius));
            return _roundedRectSprite;
        }

        public static Sprite GetCircleSprite()
        {
            if (_circleSprite != null) return _circleSprite;

            const int size = 64;
            var tex = new Texture2D(size, size, TextureFormat.RGBA32, false)
            {
                filterMode = FilterMode.Bilinear,
                wrapMode = TextureWrapMode.Clamp
            };

            float half = (size - 1) * 0.5f;
            float r = half - 2f;

            for (int y = 0; y < size; y++)
            {
                for (int x = 0; x < size; x++)
                {
                    float dx = x - half;
                    float dy = y - half;
                    float d = Mathf.Sqrt(dx * dx + dy * dy);
                    if (d > r)
                    {
                        tex.SetPixel(x, y, Color.clear);
                    }
                    else
                    {
                        float highlight = (dx < 0 && dy > 0 && d < r * 0.65f) ? 1.12f : 1.0f;
                        float rim = d > r - 3f ? 0.72f : 1.0f;
                        float v = Mathf.Clamp01(highlight * rim);
                        tex.SetPixel(x, y, new Color(v, v, v, 1f));
                    }
                }
            }

            tex.Apply();
            _circleSprite = Sprite.Create(tex, new Rect(0, 0, size, size), new Vector2(0.5f, 0.5f), 64f);
            return _circleSprite;
        }

        public static Sprite GetDiamondSprite()
        {
            if (_diamondSprite != null) return _diamondSprite;

            const int size = 64;
            var tex = new Texture2D(size, size, TextureFormat.RGBA32, false)
            {
                filterMode = FilterMode.Bilinear,
                wrapMode = TextureWrapMode.Clamp
            };

            float half = (size - 1) * 0.5f;
            for (int y = 0; y < size; y++)
            {
                for (int x = 0; x < size; x++)
                {
                    float dist = Mathf.Abs(x - half) + Mathf.Abs(y - half);
                    if (dist > half - 3f)
                    {
                        tex.SetPixel(x, y, Color.clear);
                    }
                    else
                    {
                        float rim = dist > half - 6f ? 0.75f : 1.0f;
                        tex.SetPixel(x, y, new Color(rim, rim, rim, 1f));
                    }
                }
            }

            tex.Apply();
            _diamondSprite = Sprite.Create(tex, new Rect(0, 0, size, size), new Vector2(0.5f, 0.5f), 64f);
            return _diamondSprite;
        }

        private static bool IsInsideRoundedRect(int x, int y, int w, int h, int r)
        {
            if (x < 0 || y < 0 || x >= w || y >= h) return false;
            int cx = Mathf.Clamp(x, r, w - 1 - r);
            int cy = Mathf.Clamp(y, r, h - 1 - r);
            int dx = x - cx;
            int dy = y - cy;
            return dx * dx + dy * dy <= r * r;
        }
    }
}
