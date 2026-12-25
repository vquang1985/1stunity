import { describe, expect, it } from 'vitest';
import { createInitialBoard } from '../core/boardEngine';
import {
  calculateTileDamage,
  computeHeroRuntime,
  executeEnemyTurn,
  executeHeroSkill,
} from '../core/combatEngine';
import { getElementMultiplier, getWeatherMultiplier } from '../core/elementChart';
import { DIALOGUES } from '../data/dialogues';
import { HEROES, HERO_MAP, getHeroesByFaction } from '../data/heroes';
import { STAGES } from '../data/stages';

describe('elementChart & data integrity', () => {
  it('computes Five-Element advantage and SoutheastWind weather correctly', () => {
    expect(getElementMultiplier('Fire', 'Wood')).toBe(1.5);
    expect(getElementMultiplier('Wood', 'Water')).toBe(1.5);
    expect(getElementMultiplier('Water', 'Fire')).toBe(1.5);
    expect(getElementMultiplier('Fire', 'Water')).toBe(0.75);
    expect(getElementMultiplier('Light', 'Dark')).toBe(1.5);
    expect(getElementMultiplier('Dark', 'Light')).toBe(1.5);
    expect(getWeatherMultiplier('Fire', 'SoutheastWind')).toBe(1.3);
    expect(getWeatherMultiplier('Water', 'SoutheastWind')).toBe(1.0);
  });

  it('has 40 heroes across 5 factions (10 Thuc, 10 Nguy, 10 Ngo, 5 DongTrac, 5 KhanVang), 5 stages, and 15 dialogues', () => {
    expect(HEROES).toHaveLength(40);
    expect(getHeroesByFaction('Thuc')).toHaveLength(10);
    expect(getHeroesByFaction('Nguy')).toHaveLength(10);
    expect(getHeroesByFaction('Ngo')).toHaveLength(10);
    expect(getHeroesByFaction('DongTrac')).toHaveLength(5);
    expect(getHeroesByFaction('KhanVang')).toHaveLength(5);
    expect(new Set(HEROES.map((h) => h.id)).size).toBe(40);
    for (const h of HEROES) {
      expect(h.avatar.headgear).toBeTruthy();
      expect(h.avatar.weapon).toBeTruthy();
    }

    expect(STAGES).toHaveLength(5);
    expect(Object.keys(DIALOGUES)).toHaveLength(15);
    for (const s of STAGES) {
      expect(DIALOGUES[s.preBattleDialogueId]).toBeDefined();
      expect(DIALOGUES[s.midBattleDialogueId]).toBeDefined();
      expect(DIALOGUES[s.postBattleDialogueId]).toBeDefined();
    }
  });
});

describe('combatEngine', () => {
  it('reduces MaxMana by 2 when hero reaches 4★ (Trieu Van 7 -> 5)', () => {
    const tv = HERO_MAP['trieu_van'];
    const r3 = computeHeroRuntime(tv, {
      heroId: tv.id,
      level: 1,
      stars: 3,
      shards: 0,
      selectedBranchId: null,
      affinity: 0,
    });
    const r4 = computeHeroRuntime(tv, {
      heroId: tv.id,
      level: 1,
      stars: 4,
      shards: 0,
      selectedBranchId: null,
      affinity: 0,
    });
    expect(r3.maxMana).toBe(7);
    expect(r4.maxMana).toBe(5);
  });

  it('applies elemental advantage and SoutheastWind in damage formula', () => {
    const base = calculateTileDamage({
      heroAtk: 200,
      heroStars: 3,
      gemCountInCol: 3,
      largestGroupSize: 3,
      comboStep: 1,
      attackerElement: 'Fire',
      defenderElement: 'Wood',
      enemyDef: 40,
      weather: 'None',
    });
    const wind = calculateTileDamage({
      heroAtk: 200,
      heroStars: 3,
      gemCountInCol: 3,
      largestGroupSize: 3,
      comboStep: 1,
      attackerElement: 'Fire',
      defenderElement: 'Wood',
      enemyDef: 40,
      weather: 'SoutheastWind',
    });
    expect(base.elementFactor).toBe(1.5);
    expect(wind.damage).toBeGreaterThan(base.damage);
  });

  it('executes Trieu Van active skill converting gems to Water and dealing damage', () => {
    const tv = computeHeroRuntime(HERO_MAP['trieu_van'], {
      heroId: 'trieu_van',
      level: 10,
      stars: 4,
      shards: 0,
      selectedBranchId: null,
      affinity: 0,
    });
    tv.currentMana = tv.maxMana;

    const enemy = {
      config: STAGES[0].enemies[0],
      currentHp: STAGES[0].enemies[0].maxHp,
      turnsUntilAttack: 2,
      turnsElapsed: 0,
      halfHpTriggered: false,
      burnTurns: 0,
      burnDamage: 0,
      charmTurns: 0,
    };

    const board = createInitialBoard(STAGES[0]);
    const res = executeHeroSkill('trieu_van', board, [tv], [enemy], 1000, 1000, 'None');
    expect(res.heroes[0].currentMana).toBe(0);
    expect(res.enemies[0].currentHp).toBeLessThan(STAGES[0].enemies[0].maxHp);
  });

  it('triggers Boss Dong Trac Fog on every 3rd turn', () => {
    const board = createInitialBoard(null);
    const dongTracCfg = STAGES[2].enemies.find((e) => e.bossArchetype === 'DongTrac')!;
    const enemy = {
      config: dongTracCfg,
      currentHp: 2000,
      turnsUntilAttack: 2,
      turnsElapsed: 2,
      halfHpTriggered: false,
      burnTurns: 0,
      burnDamage: 0,
      charmTurns: 0,
    };
    const out = executeEnemyTurn(board, [], [enemy], 2000, 0, 'None', 1);
    let fogCount = 0;
    out.board.forEach((row) => row.forEach((t) => { if (t.obstacle === 'Fog') fogCount++; }));
    expect(fogCount).toBe(6);
  });
});
