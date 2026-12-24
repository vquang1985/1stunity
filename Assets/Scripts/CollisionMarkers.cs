using UnityEngine;

namespace FirstUnity.FlappyBird
{
    public class Obstacle : MonoBehaviour { }

    public class ScoreZone : MonoBehaviour
    {
        private bool _scored;

        public bool TryConsume()
        {
            if (_scored)
            {
                return false;
            }

            _scored = true;
            return true;
        }
    }
}
