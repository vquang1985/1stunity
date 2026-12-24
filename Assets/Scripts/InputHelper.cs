using UnityEngine;
#if ENABLE_INPUT_SYSTEM
using UnityEngine.InputSystem;
#endif

namespace FirstUnity.FlappyBird
{
    public static class InputHelper
    {
        public static bool IsFlapPressed()
        {
#if ENABLE_INPUT_SYSTEM
            bool key = Keyboard.current != null &&
                       (Keyboard.current.spaceKey.wasPressedThisFrame ||
                        Keyboard.current.upArrowKey.wasPressedThisFrame ||
                        Keyboard.current.wKey.wasPressedThisFrame);
            bool mouse = Mouse.current != null && Mouse.current.leftButton.wasPressedThisFrame;
            bool touch = Touchscreen.current != null && Touchscreen.current.primaryTouch.press.wasPressedThisFrame;
            return key || mouse || touch;
#else
            bool key = Input.GetKeyDown(KeyCode.Space) ||
                       Input.GetKeyDown(KeyCode.UpArrow) ||
                       Input.GetKeyDown(KeyCode.W);
            bool mouse = Input.GetMouseButtonDown(0);
            bool touch = Input.touchCount > 0 && Input.GetTouch(0).phase == TouchPhase.Began;
            return key || mouse || touch;
#endif
        }

        public static bool IsRestartPressed()
        {
#if ENABLE_INPUT_SYSTEM
            bool rKey = Keyboard.current != null && Keyboard.current.rKey.wasPressedThisFrame;
            return rKey || IsFlapPressed();
#else
            return Input.GetKeyDown(KeyCode.R) || IsFlapPressed();
#endif
        }
    }
}
