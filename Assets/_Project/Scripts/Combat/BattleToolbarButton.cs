using UnityEngine;
using UnityEngine.UI;

namespace LoanTheKyNgoc.Combat
{
    [RequireComponent(typeof(Button))]
    public class BattleToolbarButton : MonoBehaviour
    {
        [SerializeField] private BattleManager battleManager;
        [SerializeField] private int stageIndex;
        [SerializeField] private bool isPromoteTestButton;

        public void ConfigureStage(BattleManager manager, int index)
        {
            battleManager = manager;
            stageIndex = index;
            isPromoteTestButton = false;
        }

        public void ConfigurePromoteTest(BattleManager manager)
        {
            battleManager = manager;
            isPromoteTestButton = true;
        }

        private void Awake()
        {
            var btn = GetComponent<Button>();
            if (btn != null)
            {
                btn.onClick.AddListener(HandleClick);
            }
        }

        private void HandleClick()
        {
            if (battleManager == null) return;
            if (isPromoteTestButton)
            {
                battleManager.QuickTestStarUpAndPromoteTrieuVan();
            }
            else
            {
                battleManager.LoadStage(stageIndex);
            }
        }
    }
}
