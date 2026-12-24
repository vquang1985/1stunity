using System.Collections.Generic;
using UnityEngine;
using LoanTheKyNgoc.Core;
using LoanTheKyNgoc.Data;
using LoanTheKyNgoc.Match3;

namespace LoanTheKyNgoc.Combat
{
    public class SkillExecutionContext
    {
        public HeroRuntimeUnit Caster;
        public List<HeroRuntimeUnit> Team;
        public List<EnemyRuntimeUnit> Enemies;
        public BoardView BoardView;
        public WeatherType Weather;
        public System.Action<int> HealTeamAction;
    }

    public static class SkillExecutor
    {
        public static void ExecuteActiveSkill(SkillExecutionContext ctx)
        {
            if (ctx == null || ctx.Caster == null || ctx.Caster.Data == null || ctx.Caster.Data.ActiveSkill == null)
            {
                return;
            }

            SkillDataSO skill = ctx.Caster.Data.ActiveSkill;
            ctx.Caster.ConsumeMana();
            GameEvents.RaiseHeroSkillUsed(ctx.Caster.Data.HeroId, skill.SkillName);
            GameEvents.RaiseCombatLog($"[{ctx.Caster.Data.HeroName}] tung tuyet chieu: {skill.SkillName}!");

            var board = ctx.BoardView != null ? ctx.BoardView.Model : null;

            foreach (var effect in skill.Effects)
            {
                switch (effect.effectType)
                {
                    case SkillEffectType.DealSingleDamage:
                    {
                        var target = FindFirstAliveEnemy(ctx.Enemies);
                        if (target != null)
                        {
                            int dmg = ComputeSkillDamage(ctx.Caster, target, effect.powerMultiplier, ctx.Weather);
                            target.TakeDamage(dmg);
                            GameEvents.RaiseCombatLog($"  -> Gay {dmg} sat thuong len {target.Data.EnemyName}!");
                        }
                        break;
                    }

                    case SkillEffectType.DealAllDamage:
                    {
                        foreach (var e in ctx.Enemies)
                        {
                            if (e.IsDead) continue;
                            int dmg = ComputeSkillDamage(ctx.Caster, e, effect.powerMultiplier, ctx.Weather);
                            e.TakeDamage(dmg);
                            GameEvents.RaiseCombatLog($"  -> Gay {dmg} sat thuong dien rong len {e.Data.EnemyName}!");
                        }
                        break;
                    }

                    case SkillEffectType.ConvertGemColor:
                    {
                        if (board != null)
                        {
                            int count = board.ConvertRandomGems(effect.targetElement, Mathf.Max(1, effect.count));
                            ctx.BoardView.RefreshAllViews();
                            GameEvents.RaiseCombatLog($"  -> Bien {count} o ngoc thanh he {ElementChart.GetElementLabel(effect.targetElement)}!");
                        }
                        break;
                    }

                    case SkillEffectType.ClearObstacle:
                    {
                        if (board != null)
                        {
                            int cleared = board.ClearObstacleType(effect.targetObstacle);
                            ctx.BoardView.RefreshAllViews();
                            GameEvents.RaiseCombatLog($"  -> Xoa {cleared} chuong ngai vat {effect.targetObstacle}!");
                        }
                        break;
                    }

                    case SkillEffectType.ShuffleAndCreateCombo4:
                    {
                        if (board != null)
                        {
                            ElementType elem = effect.targetElement != ElementType.None ? effect.targetElement : ctx.Caster.Data.Element;
                            board.ShuffleAndCreateCombo4(elem);
                            ctx.BoardView.RefreshAllViews();
                            GameEvents.RaiseCombatLog($"  -> Xao ban co va bay san Combo 4 ngoc {ElementChart.GetElementLabel(elem)}!");
                        }
                        break;
                    }

                    case SkillEffectType.DetonateElementGems:
                    {
                        if (board != null)
                        {
                            ElementType elem = effect.targetElement != ElementType.None ? effect.targetElement : ctx.Caster.Data.Element;
                            ResolveOutcome outcome = board.DetonateAllOfElement(elem);
                            ctx.BoardView.TriggerSkillOutcomeCascade(outcome);
                            GameEvents.RaiseCombatLog($"  -> Kich no toan bo {outcome.ClearedCells.Count} ngoc {ElementChart.GetElementLabel(elem)}!");
                        }
                        break;
                    }

                    case SkillEffectType.ApplyBurn:
                    {
                        int burnDmg = Mathf.Max(20, Mathf.RoundToInt(ctx.Caster.Int * effect.powerMultiplier));
                        foreach (var e in ctx.Enemies)
                        {
                            if (e.IsDead) continue;
                            e.BurnTurns = Mathf.Max(e.BurnTurns, Mathf.Max(1, effect.durationTurns));
                            e.BurnDamagePerTurn = burnDmg;
                        }
                        GameEvents.RaiseCombatLog($"  -> Thieu dot ke dich trong {effect.durationTurns} luot ({burnDmg} dmg/luot)!");
                        break;
                    }

                    case SkillEffectType.SpawnBomb3x3:
                    {
                        if (board != null)
                        {
                            board.SpawnSpecialAtRandom(SpecialGemType.Bomb3x3, effect.targetElement);
                            ctx.BoardView.RefreshAllViews();
                            GameEvents.RaiseCombatLog("  -> Tao 1 vien Bom 3x3 tren ban co!");
                        }
                        break;
                    }

                    case SkillEffectType.HealTeam:
                    {
                        int lightGems = CountGemsOfElement(board, effect.targetElement);
                        int healAmount = Mathf.RoundToInt(ctx.Caster.Int * effect.powerMultiplier + lightGems * 35);
                        ctx.HealTeamAction?.Invoke(healAmount);
                        GameEvents.RaiseCombatLog($"  -> Hoi {healAmount} HP cho toan doi (tu {lightGems} ngoc {ElementChart.GetElementLabel(effect.targetElement)})!");
                        break;
                    }

                    case SkillEffectType.ApplyCharm:
                    {
                        var target = FindFirstAliveEnemy(ctx.Enemies);
                        if (target != null)
                        {
                            target.CharmTurns = Mathf.Max(target.CharmTurns, Mathf.Max(1, effect.durationTurns));
                            GameEvents.RaiseCombatLog($"  -> Me Hoac {target.Data.EnemyName} trong {effect.durationTurns} luot!");
                        }
                        break;
                    }

                    case SkillEffectType.BuffTeamAtk:
                    {
                        foreach (var h in ctx.Team)
                        {
                            h.AtkBuffMultiplier = Mathf.Max(h.AtkBuffMultiplier, effect.powerMultiplier);
                            h.AtkBuffTurns = Mathf.Max(h.AtkBuffTurns, Mathf.Max(1, effect.durationTurns));
                        }
                        GameEvents.RaiseCombatLog($"  -> Tang sat thuong toan doi trong {effect.durationTurns} luot!");
                        break;
                    }
                }
            }
        }

        private static int ComputeSkillDamage(HeroRuntimeUnit caster, EnemyRuntimeUnit target, float powerMult, WeatherType weather)
        {
            float elemMult = ElementChart.GetMultiplier(caster.Data.Element, target.Data.Element);
            float weatherMult = ElementChart.GetWeatherMultiplier(caster.Data.Element, weather);
            float raw = (caster.Atk * caster.AtkBuffMultiplier * Mathf.Max(0.5f, powerMult) * elemMult * weatherMult) - (target.Data.Def * 0.5f);
            return Mathf.Max(10, Mathf.RoundToInt(raw));
        }

        private static EnemyRuntimeUnit FindFirstAliveEnemy(List<EnemyRuntimeUnit> enemies)
        {
            if (enemies == null) return null;
            for (int i = 0; i < enemies.Count; i++)
            {
                if (!enemies[i].IsDead) return enemies[i];
            }

            return null;
        }

        private static int CountGemsOfElement(BoardModel board, ElementType elem)
        {
            if (board == null || elem == ElementType.None) return 0;
            int count = 0;
            for (int x = 0; x < BoardModel.Width; x++)
            {
                for (int y = 0; y < BoardModel.Height; y++)
                {
                    if (board.GetTile(x, y).GemType == elem)
                    {
                        count++;
                    }
                }
            }

            return count;
        }
    }
}
