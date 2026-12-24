namespace LoanTheKyNgoc.Core
{
    public enum ElementType
    {
        None = 0,
        Fire = 1,
        Wood = 2,
        Water = 3,
        Light = 4,
        Dark = 5,
        Heart = 6
    }

    public enum SpecialGemType
    {
        None = 0,
        LineH = 1,
        LineV = 2,
        Bomb3x3 = 3,
        Rainbow = 4
    }

    public enum ObstacleType
    {
        None = 0,
        WoodCrate = 1,
        CrackedEarth = 2,
        Fog = 3,
        Ice = 4,
        CountdownBarrel = 5
    }

    public enum WeatherType
    {
        None = 0,
        SoutheastWind = 1
    }

    public enum BattleState
    {
        DialoguePause = 0,
        PlayerInput = 1,
        Swapping = 2,
        ResolvingMatches = 3,
        CascadingGravity = 4,
        HeroAction = 5,
        EnemyTurn = 6,
        CheckEndCondition = 7,
        Victory = 8,
        Defeat = 9
    }

    public enum PortraitPosition
    {
        Left = 0,
        Center = 1,
        Right = 2
    }

    public enum BossArchetype
    {
        None = 0,
        LuBo_HoLaoQuan = 1,
        DongTrac_TruongAn = 2,
        OSao_QuanDo = 3,
        XichBich_Boss = 4
    }

    public enum SkillEffectType
    {
        DealSingleDamage = 0,
        DealAllDamage = 1,
        HealTeam = 2,
        ConvertGemColor = 3,
        ClearObstacle = 4,
        ShuffleAndCreateCombo4 = 5,
        DetonateElementGems = 6,
        ApplyBurn = 7,
        SpawnBomb3x3 = 8,
        ApplyCharm = 9,
        BuffTeamAtk = 10
    }
}
