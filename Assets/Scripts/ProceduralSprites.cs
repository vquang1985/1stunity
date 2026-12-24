using UnityEngine;

namespace FirstUnity.FlappyBird
{
    public static class ProceduralSprites
    {
        public static Sprite CreateBirdSprite()
        {
            const int size = 32;
            var tex = new Texture2D(size, size, TextureFormat.RGBA32, false)
            {
                filterMode = FilterMode.Point,
                wrapMode = TextureWrapMode.Clamp
            };

            Color clear = new Color(0f, 0f, 0f, 0f);
            Color body = new Color(0.98f, 0.80f, 0.14f, 1f);
            Color belly = new Color(1.00f, 0.92f, 0.45f, 1f);
            Color outline = new Color(0.22f, 0.16f, 0.08f, 1f);
            Color wing = new Color(1.00f, 0.96f, 0.82f, 1f);
            Color eyeWhite = Color.white;
            Color pupil = new Color(0.10f, 0.10f, 0.12f, 1f);
            Color beak = new Color(0.95f, 0.38f, 0.12f, 1f);

            for (int y = 0; y < size; y++)
            {
                for (int x = 0; x < size; x++)
                {
                    tex.SetPixel(x, y, clear);
                }
            }

            Vector2 center = new Vector2(14.5f, 15.5f);
            for (int y = 0; y < size; y++)
            {
                for (int x = 0; x < size; x++)
                {
                    float dx = (x - center.x) / 10.5f;
                    float dy = (y - center.y) / 8.5f;
                    float dist = dx * dx + dy * dy;

                    if (dist <= 1.0f)
                    {
                        if (dist > 0.78f)
                        {
                            tex.SetPixel(x, y, outline);
                        }
                        else if (y < 13)
                        {
                            tex.SetPixel(x, y, belly);
                        }
                        else
                        {
                            tex.SetPixel(x, y, body);
                        }
                    }
                }
            }

            // Wing
            for (int y = 11; y <= 17; y++)
            {
                for (int x = 7; x <= 15; x++)
                {
                    float dx = (x - 11f) / 4.2f;
                    float dy = (y - 14f) / 3.0f;
                    if (dx * dx + dy * dy <= 1.0f)
                    {
                        tex.SetPixel(x, y, wing);
                    }
                }
            }

            // Eye
            for (int y = 16; y <= 22; y++)
            {
                for (int x = 16; x <= 22; x++)
                {
                    float dx = x - 19f;
                    float dy = y - 19f;
                    if (dx * dx + dy * dy <= 9.5f)
                    {
                        tex.SetPixel(x, y, eyeWhite);
                    }
                }
            }

            // Pupil
            for (int y = 18; y <= 20; y++)
            {
                for (int x = 19; x <= 21; x++)
                {
                    tex.SetPixel(x, y, pupil);
                }
            }

            // Beak
            for (int y = 12; y <= 17; y++)
            {
                for (int x = 23; x <= 29; x++)
                {
                    if ((y == 12 || y == 17) && x > 27)
                    {
                        continue;
                    }

                    tex.SetPixel(x, y, beak);
                }
            }

            tex.Apply();
            return Sprite.Create(tex, new Rect(0, 0, size, size), new Vector2(0.5f, 0.5f), 32f);
        }

        public static Sprite CreatePipeBodySprite()
        {
            const int width = 32;
            const int height = 32;
            var tex = new Texture2D(width, height, TextureFormat.RGBA32, false)
            {
                filterMode = FilterMode.Point,
                wrapMode = TextureWrapMode.Clamp
            };

            Color border = new Color(0.12f, 0.34f, 0.14f, 1f);
            Color mid = new Color(0.24f, 0.68f, 0.25f, 1f);
            Color highlight = new Color(0.47f, 0.86f, 0.38f, 1f);
            Color shadow = new Color(0.17f, 0.50f, 0.19f, 1f);

            for (int y = 0; y < height; y++)
            {
                for (int x = 0; x < width; x++)
                {
                    Color c = mid;
                    if (x <= 1 || x >= width - 2)
                    {
                        c = border;
                    }
                    else if (x >= 4 && x <= 9)
                    {
                        c = highlight;
                    }
                    else if (x >= width - 8)
                    {
                        c = shadow;
                    }

                    tex.SetPixel(x, y, c);
                }
            }

            tex.Apply();
            return Sprite.Create(tex, new Rect(0, 0, width, height), new Vector2(0.5f, 0.5f), width);
        }

        public static Sprite CreatePipeCapSprite()
        {
            const int width = 32;
            const int height = 32;
            var tex = new Texture2D(width, height, TextureFormat.RGBA32, false)
            {
                filterMode = FilterMode.Point,
                wrapMode = TextureWrapMode.Clamp
            };

            Color border = new Color(0.10f, 0.30f, 0.12f, 1f);
            Color mid = new Color(0.27f, 0.72f, 0.28f, 1f);
            Color highlight = new Color(0.54f, 0.90f, 0.44f, 1f);
            Color shadow = new Color(0.16f, 0.47f, 0.18f, 1f);

            for (int y = 0; y < height; y++)
            {
                for (int x = 0; x < width; x++)
                {
                    Color c = mid;
                    if (x <= 1 || x >= width - 2 || y <= 2 || y >= height - 3)
                    {
                        c = border;
                    }
                    else if (x >= 4 && x <= 10)
                    {
                        c = highlight;
                    }
                    else if (x >= width - 9)
                    {
                        c = shadow;
                    }

                    tex.SetPixel(x, y, c);
                }
            }

            tex.Apply();
            return Sprite.Create(tex, new Rect(0, 0, width, height), new Vector2(0.5f, 0.5f), width);
        }

        public static Sprite CreateGroundSprite()
        {
            const int width = 64;
            const int height = 32;
            var tex = new Texture2D(width, height, TextureFormat.RGBA32, false)
            {
                filterMode = FilterMode.Point,
                wrapMode = TextureWrapMode.Repeat
            };

            Color dirt = new Color(0.86f, 0.78f, 0.52f, 1f);
            Color dirtDark = new Color(0.78f, 0.69f, 0.43f, 1f);
            Color grass = new Color(0.36f, 0.76f, 0.24f, 1f);
            Color grassLight = new Color(0.50f, 0.86f, 0.32f, 1f);
            Color border = new Color(0.20f, 0.44f, 0.14f, 1f);

            for (int y = 0; y < height; y++)
            {
                for (int x = 0; x < width; x++)
                {
                    Color c;
                    if (y >= height - 2)
                    {
                        c = border;
                    }
                    else if (y >= height - 9)
                    {
                        bool stripe = ((x + y) / 6) % 2 == 0;
                        c = stripe ? grassLight : grass;
                    }
                    else if (y == height - 10)
                    {
                        c = border;
                    }
                    else
                    {
                        bool speckle = ((x * 7 + y * 13) % 19) == 0;
                        c = speckle ? dirtDark : dirt;
                    }

                    tex.SetPixel(x, y, c);
                }
            }

            tex.Apply();
            return Sprite.Create(tex, new Rect(0, 0, width, height), new Vector2(0.5f, 0.5f), 32f);
        }
    }
}
