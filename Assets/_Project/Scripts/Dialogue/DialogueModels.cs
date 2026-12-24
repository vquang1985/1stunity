using System;
using System.Collections.Generic;
using LoanTheKyNgoc.Core;

namespace LoanTheKyNgoc.Dialogue
{
    [Serializable]
    public class DialogueChoice
    {
        public string label;
        public string affinityHeroId;
        public int affinityDelta;
        public int nextLineIndex = -1;
    }

    [Serializable]
    public class DialogueLine
    {
        public string speaker;
        public string portraitId;
        public PortraitPosition position = PortraitPosition.Left;
        public string text;
        public string vfx;
        public string sfx;
        public string triggerGameplay;
        public List<DialogueChoice> choices;
    }

    [Serializable]
    public class DialogueSceneData
    {
        public string sceneId;
        public string backgroundId;
        public List<DialogueLine> lines = new List<DialogueLine>();
    }
}
