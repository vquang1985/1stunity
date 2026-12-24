#if UNITY_EDITOR
using UnityEditor;
using UnityEditor.SceneManagement;
using UnityEngine;
using UnityEngine.SceneManagement;

namespace FirstUnity.FlappyBird.Editor
{
    public static class FlappySceneCreator
    {
        private const string ScenePath = "Assets/Scenes/FlappyBird.unity";

        [MenuItem("Tools/1stunity/Setup Flappy Bird Scene")]
        public static void CreateFlappyBirdScene()
        {
            Scene scene = EditorSceneManager.NewScene(NewSceneSetup.EmptyScene, NewSceneMode.Single);
            FlappyBootstrap.BuildFlappyScene();

            EditorSceneManager.SaveScene(scene, ScenePath);
            AssetDatabase.Refresh();
            Debug.Log("[1stunity] Da tao scene Flappy Bird tai: " + ScenePath);
        }
    }
}
#endif
