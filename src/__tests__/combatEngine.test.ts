import { describe, expect, it } from 'vitest';
import { createInitialBoard, type MatchStepResult } from '../core/boardEngine';
import {
  MAX_UNIT_SPEED,
  MIN_UNIT_SPEED,
  calculateTileDamage,
  clampUnitSpeed,
  computeAtbSpeedFromSpd,
  computeHeroRuntime,
  executeEnemyTurn,
  executeHeroSkill,
  executeSingleEnemyStrike,
  executeSingleHeroQuickStrike,
  resolveMatchCombat,
} from '../core/combatEngine';
import { getElementMultiplier, getWeatherMultiplier } from '../core/elementChart';
import type { EnemyRuntimeState, HeroRuntimeState } from '../core/types';
import { DIALOGUES } from '../data/dialogues';
import { HEROES, HERO_MAP, getHeroesByFaction } from '../data/heroes';
import { STAGES } from '../data/stages';

function mkTestHero(heroId: string): HeroRuntimeState {
  return computeHeroRuntime(HERO_MAP[heroId], {
    heroId,
    level: 10,
    stars: 4,
    shards: 0,
    selectedBranchId: null,
    affinity: 0,
  });
}

function mkStageEnemies(stageIdx = 0): EnemyRuntimeState[] {
  return STAGES[stageIdx].enemies.slice(0, 3).map((cfg, i) => ({
    config: cfg,
    currentHp: cfg.maxHp,
    spd: clampUnitSpeed(cfg.spd),
    turnsUntilAttack: cfg.attackInterval,
    turnsElapsed: 0,
    halfHpTriggered: false,
    burnTurns: 0,
    burnDamage: 0,
    charmTurns: 0,
    atbProgress: i * 15,
    atbSpeed: computeAtbSpeedFromSpd(cfg.spd),
  }));
}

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
      expect(s.enemies).toHaveLength(3);
      expect(DIALOGUES[s.preBattleDialogueId]).toBeDefined();
      expect(DIALOGUES[s.midBattleDialogueId]).toBeDefined();
      expect(DIALOGUES[s.postBattleDialogueId]).toBeDefined();
    }
  });
});

describe('combatEngine (3v3, AOE >=5, counter-attack & real-time ATB)', () => {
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
    expect(r4.currentHp).toBe(r4.maxHp);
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

  it('hits 1 random alive enemy on <5 gems, and hits ALL 3 enemies (AOE) on >=5 gems', () => {
    const board = createInitialBoard(STAGES[0]);
    const heroes = [mkTestHero('trieu_van'), mkTestHero('gia_cat_luong'), mkTestHero('chu_du')];
    const enemies = mkStageEnemies(0);

    const step3: MatchStepResult = {
      comboStep: 1,
      clearedCells: [
        { row: 0, col: 0 },
        { row: 0, col: 1 },
        { row: 0, col: 2 },
      ],
      clearedByElement: { Water: 3 },
      clearedByColAndElement: {},
      largestGroupSize: 3,
      obstaclesBroken: 0,
      spawnedSpecials: [],
      triggeredSpecials: [],
      preGravitySnapshot: board,
      boardSnapshot: board,
    };

    const singleRes = resolveMatchCombat(step3, heroes, enemies, 0, 'None', false, () => 0.4);
    expect(singleRes.wasAoe).toBe(false);
    const damagedCountSingle = singleRes.enemies.filter((e, i) => e.currentHp < enemies[i].currentHp).length;
    expect(damagedCountSingle).toBe(1);

    const step5: MatchStepResult = {
      ...step3,
      clearedCells: [
        { row: 0, col: 0 },
        { row: 0, col: 1 },
        { row: 0, col: 2 },
        { row: 0, col: 3 },
        { row: 0, col: 4 },
      ],
      clearedByElement: { Water: 5 },
      largestGroupSize: 5,
    };

    const aoeRes = resolveMatchCombat(step5, heroes, enemies, 0, 'None', false, () => 0.4);
    expect(aoeRes.wasAoe).toBe(true);
    const damagedCountAoe = aoeRes.enemies.filter((e, i) => e.currentHp < enemies[i].currentHp).length;
    expect(damagedCountAoe).toBe(3);
  });

  it('deals individual hero damage on invalid-swap counter-attack and real-time ATB strike', () => {
    const heroes = [mkTestHero('trieu_van'), mkTestHero('gia_cat_luong'), mkTestHero('chu_du')];
    const enemies = mkStageEnemies(0);
    enemies[0].atbProgress = 100;

    // Counter-attack on invalid swap
    const counter = executeSingleEnemyStrike(null, heroes, enemies, 0, 'counter', () => 0.0);
    const damagedCounter = counter.heroes.filter((h, i) => h.currentHp < heroes[i].currentHp);
    expect(damagedCounter).toHaveLength(1);
    expect(counter.logs[0]).toContain('Xếp sai cờ');

    // Real-time ATB strike resets attacker ATB to 0
    const rt = executeSingleEnemyStrike(enemies[0].config.id, heroes, enemies, 0, 'realtime', () => 0.5);
    const damagedRt = rt.heroes.filter((h, i) => h.currentHp < heroes[i].currentHp);
    expect(damagedRt).toHaveLength(1);
    expect(rt.enemies[0].atbProgress).toBe(0);
    expect(rt.logs[0]).toContain('đầy thanh thời gian');
  });

  it('executes Trieu Van active skill converting gems to Water and dealing damage', () => {
    const tv = mkTestHero('trieu_van');
    tv.currentMana = tv.maxMana;
    const enemies = mkStageEnemies(0);

    const board = createInitialBoard(STAGES[0]);
    const res = executeHeroSkill('trieu_van', board, [tv], [enemies[0]], 'None');
    expect(res.heroes[0].currentMana).toBe(0);
    expect(res.enemies[0].currentHp).toBeLessThan(STAGES[0].enemies[0].maxHp);
  });

  it('triggers Boss Dong Trac Fog on every 3rd turn', () => {
    const board = createInitialBoard(null);
    const dongTracCfg = STAGES[2].enemies.find((e) => e.bossArchetype === 'DongTrac')!;
    const enemy: EnemyRuntimeState = {
      config: dongTracCfg,
      currentHp: 2000,
      spd: dongTracCfg.spd,
      turnsUntilAttack: 2,
      turnsElapsed: 2,
      halfHpTriggered: false,
      burnTurns: 0,
      burnDamage: 0,
      charmTurns: 0,
      atbProgress: 20,
      atbSpeed: computeAtbSpeedFromSpd(dongTracCfg.spd),
    };
    const out = executeEnemyTurn(board, [mkTestHero('trieu_van')], [enemy], 0, 'None', 1);
    let fogCount = 0;
    out.board.forEach((row) => row.forEach((t) => { if (t.obstacle === 'Fog') fogCount++; }));
    expect(fogCount).toBe(6);
  });

  it('enforces strict 2x max-to-min speed ratio across all 40 heroes and all stage enemies', () => {
    expect(MAX_UNIT_SPEED).toBe(MIN_UNIT_SPEED * 2);
    expect(computeAtbSpeedFromSpd(MAX_UNIT_SPEED)).toBe(computeAtbSpeedFromSpd(MIN_UNIT_SPEED) * 2);

    const allSpeeds: number[] = [];
    for (const h of HEROES) {
      const baseRt = computeHeroRuntime(h, {
        heroId: h.id,
        level: 1,
        stars: h.baseRarity,
        shards: 0,
        selectedBranchId: null,
        affinity: 0,
      });
      const maxedRt = computeHeroRuntime(h, {
        heroId: h.id,
        level: 60,
        stars: 6,
        shards: 0,
        selectedBranchId: h.classBranches[0].id,
        affinity: 50,
      });
      expect(baseRt.spd).toBeGreaterThanOrEqual(MIN_UNIT_SPEED);
      expect(baseRt.spd).toBeLessThanOrEqual(MAX_UNIT_SPEED);
      expect(maxedRt.spd).toBeGreaterThanOrEqual(MIN_UNIT_SPEED);
      expect(maxedRt.spd).toBeLessThanOrEqual(MAX_UNIT_SPEED);
      allSpeeds.push(baseRt.spd, maxedRt.spd);
    }

    for (const stage of STAGES) {
      for (const e of stage.enemies) {
        expect(e.spd).toBeGreaterThanOrEqual(MIN_UNIT_SPEED);
        expect(e.spd).toBeLessThanOrEqual(MAX_UNIT_SPEED);
        allSpeeds.push(e.spd);
      }
    }

    const minSpd = Math.min(...allSpeeds);
    const maxSpd = Math.max(...allSpeeds);
    expect(maxSpd / minSpd).toBeLessThanOrEqual(2.0);
  });

  it('executes hero real-time ATB quick strike, deals damage, adds +1 mana, and resets ATB to 0', () => {
    const tv = mkTestHero('trieu_van');
    tv.atbProgress = 100;
    const enemies = mkStageEnemies(0);
    const out = executeSingleHeroQuickStrike('trieu_van', [tv], enemies, 'None', () => 0.0);
    expect(out.heroes[0].atbProgress).toBe(0);
    expect(out.heroes[0].currentMana).toBe(1);
    expect(out.enemies[0].currentHp).toBeLessThan(enemies[0].currentHp);
    expect(out.logs[0]).toContain('đầy ATB, tốc kích');
  });
});
