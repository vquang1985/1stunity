import {
  applyObstacleToRandomTiles,
  clearObstacleType,
  convertRandomGems,
  detonateElementGems,
  shuffleAndCreateCombo4,
  spawnSpecialGem,
  tickCountdownBarrels,
  type MatchStepResult,
} from './boardEngine';
import { getElementMultiplier, getWeatherMultiplier } from './elementChart';
import type {
  ClassBranch,
  ElementType,
  EnemyRuntimeState,
  FloatingDamage,
  HeroData,
  HeroInstance,
  HeroRuntimeState,
  TileData,
  WeatherType,
} from './types';

let dmgSeq = 1;
function mkFloat(targetEnemyId: string | 'TEAM', text: string, color: string): FloatingDamage {
  return { id: `dmg_${dmgSeq++}`, targetEnemyId, text, color };
}

export const MIN_UNIT_SPEED = 80;
export const MAX_UNIT_SPEED = 160; // Giới hạn tối đa đúng bằng 2x tướng chậm nhất (160 = 2 * 80)
export const BASE_ATB_RATE_PER_SEC = 8.0; // %/giây ở mức SPD = 80 -> SPD = 160 chạy 16.0%/giây (đúng 2x)

export function clampUnitSpeed(rawSpd: number): number {
  return Math.max(MIN_UNIT_SPEED, Math.min(MAX_UNIT_SPEED, Math.round(rawSpd)));
}

export function computeAtbSpeedFromSpd(spd: number): number {
  const clamped = clampUnitSpeed(spd);
  return Number(((clamped / MIN_UNIT_SPEED) * BASE_ATB_RATE_PER_SEC).toFixed(2));
}

export function computeHeroRuntime(data: HeroData, instance: HeroInstance): HeroRuntimeState {
  const levelFactor = 1 + (instance.level - 1) * 0.06;
  const starFactor = 1 + (instance.stars - 1) * 0.15;

  let activeBranch: ClassBranch | null = null;
  if (instance.selectedBranchId) {
    activeBranch = data.classBranches.find((b) => b.id === instance.selectedBranchId) ?? null;
  }

  const atkPct = activeBranch?.atkBonusPct ?? 0;
  const intPct = activeBranch?.intBonusPct ?? 0;
  const defPct = activeBranch?.defBonusPct ?? 0;
  const hpPct = activeBranch?.hpBonusPct ?? 0;

  // 4★ tự động giảm MaxMana đi 2 viên
  const manaDiscount = instance.stars >= 4 ? 2 : 0;
  const maxHp = Math.round(data.baseHp * levelFactor * starFactor * (1 + hpPct));
  const starSpdBonus = Math.max(0, instance.stars - data.baseRarity) * 3;
  const branchSpdBonus = activeBranch?.passiveKey === 'FollowUpCombo4' ? 8 : 0;
  const spd = clampUnitSpeed(data.baseSpd + starSpdBonus + branchSpdBonus);

  return {
    heroId: data.id,
    data,
    instance,
    atk: Math.round(data.baseAtk * levelFactor * starFactor * (1 + atkPct)),
    int: Math.round(data.baseInt * levelFactor * starFactor * (1 + intPct)),
    def: Math.round(data.baseDef * levelFactor * starFactor * (1 + defPct)),
    spd,
    maxHp,
    currentHp: maxHp,
    maxMana: Math.max(3, data.baseMaxMana - manaDiscount),
    currentMana: 0,
    atbProgress: 0,
    atbSpeed: computeAtbSpeedFromSpd(spd),
    activeBranch,
  };
}

export function calculateTileDamage(params: {
  heroAtk: number;
  heroStars: number;
  gemCountInCol: number;
  largestGroupSize: number;
  comboStep: number;
  attackerElement: ElementType;
  defenderElement: ElementType;
  enemyDef: number;
  weather: WeatherType;
}): { damage: number; elementFactor: number } {
  const baseGemFactor = 1.0 + Math.max(0, params.largestGroupSize - 3) * 0.25;
  const comboFactor = 1.0 + Math.max(0, params.comboStep - 1) * 0.15;
  let elementFactor = getElementMultiplier(params.attackerElement, params.defenderElement);
  // 6★ cộng thêm +15% sát thương khắc hệ
  if (params.heroStars >= 6 && elementFactor > 1.0) {
    elementFactor += 0.15;
  }
  const weatherFactor = getWeatherMultiplier(params.attackerElement, params.weather);
  const colScale = Math.max(0.55, params.gemCountInCol / 3);

  const raw =
    params.heroAtk * baseGemFactor * comboFactor * elementFactor * weatherFactor * colScale -
    params.enemyDef * 0.5;

  return { damage: Math.max(1, Math.round(raw)), elementFactor };
}

export function applyDamageToRandomHero(
  heroes: HeroRuntimeState[],
  rawDamage: number,
  teamShieldIn: number,
  labelPrefix: string,
  rng: () => number = Math.random
): { heroes: HeroRuntimeState[]; teamShield: number; hitHeroName: string | null; netDamage: number; floatDmg: FloatingDamage | null } {
  const alive = heroes.filter((h) => h.currentHp > 0);
  if (alive.length === 0) {
    return { heroes, teamShield: teamShieldIn, hitHeroName: null, netDamage: 0, floatDmg: null };
  }

  const target = alive[Math.floor(rng() * alive.length)];
  const reduced = Math.max(30, Math.round(rawDamage - target.def * 0.3));
  const absorbed = Math.min(teamShieldIn, reduced);
  const teamShield = teamShieldIn - absorbed;
  const netDamage = reduced - absorbed;

  target.currentHp = Math.max(0, target.currentHp - netDamage);
  const floatDmg = mkFloat(`HERO:${target.heroId}`, `-${netDamage}${labelPrefix}`, 'text-red-400');

  return { heroes, teamShield, hitHeroName: target.data.name, netDamage, floatDmg };
}

export interface MatchCombatOutcome {
  heroes: HeroRuntimeState[];
  enemies: EnemyRuntimeState[];
  teamHp: number;
  teamShield: number;
  logs: string[];
  floatingDamages: FloatingDamage[];
  newlyFullManaHeroIds: string[];
  bossHalfHpTriggeredIds: string[];
  wasAoe: boolean;
}

export function resolveMatchCombat(
  step: MatchStepResult,
  heroesIn: HeroRuntimeState[],
  enemiesIn: EnemyRuntimeState[],
  teamShieldIn: number,
  weather: WeatherType,
  wasSpecialCombo = false,
  rng: () => number = Math.random
): MatchCombatOutcome {
  const heroes = heroesIn.map((h) => ({ ...h }));
  const enemies = enemiesIn.map((e) => ({ ...e }));
  let teamShield = teamShieldIn;
  const logs: string[] = [];
  const floatingDamages: FloatingDamage[] = [];
  const newlyFullManaHeroIds: string[] = [];
  const bossHalfHpTriggeredIds: string[] = [];

  const aliveHeroes = heroes.filter((h) => h.currentHp > 0);

  // Hổ Vệ Tướng: tạo Khiên khi phá chướng ngại vật
  if (step.obstaclesBroken > 0) {
    const hasHoVe = aliveHeroes.some((h) => h.activeBranch?.passiveKey === 'ObstacleShield');
    if (hasHoVe) {
      const shieldGain = step.obstaclesBroken * 90;
      teamShield += shieldGain;
      logs.push(`🛡️ Hổ Vệ Tướng tạo +${shieldGain} Khiên khi phá chướng ngại!`);
    }
  }

  // Ngọc Tâm (Heart): hồi máu cho từng tướng còn sống
  const heartCount = step.clearedByElement.Heart ?? 0;
  if (heartCount > 0 && aliveHeroes.length > 0) {
    const comboFactor = 1 + Math.max(0, step.comboStep - 1) * 0.15;
    const hasDieuThuyen = aliveHeroes.some((h) => h.heroId === 'dieu_thuyen' && h.instance.stars >= 3);
    const healPerHero = Math.round(heartCount * 52 * comboFactor * (hasDieuThuyen ? 1.2 : 1.0));
    for (const h of aliveHeroes) {
      h.currentHp = Math.min(h.maxHp, h.currentHp + healPerHero);
      floatingDamages.push(mkFloat(`HERO:${h.heroId}`, `+${healPerHero} HP`, 'text-emerald-300'));
    }
    logs.push(`💖 Ăn ${heartCount} ngọc Tâm → Hồi +${healPerHero} HP cho mỗi tướng!`);
  }

  // Xếp từ 5 quân cờ trở lên (hoặc Special Combo) -> AOE toàn bộ địch; dưới 5 -> đánh 1 địch ngẫu nhiên!
  const isAoeAttack = wasSpecialCombo || step.largestGroupSize >= 5 || step.clearedCells.length >= 5;

  for (const [elKey, count] of Object.entries(step.clearedByElement)) {
    const elem = elKey as ElementType;
    if (!count || elem === 'Heart' || elem === 'None') continue;

    // Chọn tướng tấn công cùng hệ (hoặc tướng còn sống mạnh nhất)
    const attacker =
      aliveHeroes.find((h) => h.data.element === elem) ??
      aliveHeroes[0];
    if (!attacker) continue;

    // Nạp Nộ cho tướng hệ tương ứng (nếu còn sống)
    const wasFull = attacker.currentMana >= attacker.maxMana;
    attacker.currentMana = Math.min(attacker.maxMana, attacker.currentMana + count);
    if (!wasFull && attacker.currentMana >= attacker.maxMana) {
      newlyFullManaHeroIds.push(attacker.heroId);
    }

    const aliveEnemies = enemies.filter((e) => e.currentHp > 0);
    if (aliveEnemies.length === 0) continue;

    const targets = isAoeAttack
      ? aliveEnemies
      : [aliveEnemies[Math.floor(rng() * aliveEnemies.length)]];

    for (const target of targets) {
      const { damage, elementFactor } = calculateTileDamage({
        heroAtk: attacker.atk,
        heroStars: attacker.instance.stars,
        gemCountInCol: isAoeAttack ? Math.max(3, Math.round(count * 0.85)) : count,
        largestGroupSize: step.largestGroupSize,
        comboStep: step.comboStep,
        attackerElement: elem,
        defenderElement: target.config.element,
        enemyDef: target.config.def,
        weather,
      });

      target.currentHp = Math.max(0, target.currentHp - damage);
      const aoeTag = isAoeAttack ? ' AOE!' : '';
      const advTag = elementFactor > 1.05 ? ' KHẮC HỆ!' : elementFactor < 0.95 ? ' (Kháng)' : '';
      floatingDamages.push(
        mkFloat(
          target.config.id,
          `-${damage}${aoeTag}${advTag}`,
          isAoeAttack ? 'text-amber-300' : elementFactor > 1.05 ? 'text-yellow-200' : 'text-white'
        )
      );
    }

    if (isAoeAttack) {
      logs.push(`⚡ ${attacker.data.name} (≥5 ngọc) tung đòn AOE đánh toàn bộ ${targets.length} tướng địch!`);
    } else {
      logs.push(`⚔️ ${attacker.data.name} đánh trúng ${targets[0].config.name}!`);
    }
  }

  for (const enemy of enemies) {
    if (enemy.config.isBoss && !enemy.halfHpTriggered && enemy.currentHp > 0 && enemy.currentHp <= enemy.config.maxHp * 0.5) {
      enemy.halfHpTriggered = true;
      bossHalfHpTriggeredIds.push(enemy.config.id);
    }
  }

  const teamHp = heroes.reduce((sum, h) => sum + h.currentHp, 0);

  return {
    heroes,
    enemies,
    teamHp,
    teamShield,
    logs,
    floatingDamages,
    newlyFullManaHeroIds,
    bossHalfHpTriggeredIds,
    wasAoe: isAoeAttack,
  };
}

export interface EnemyStrikeOutcome {
  heroes: HeroRuntimeState[];
  enemies: EnemyRuntimeState[];
  teamHp: number;
  teamShield: number;
  logs: string[];
  floatingDamages: FloatingDamage[];
}

export function executeSingleEnemyStrike(
  attackerEnemyId: string | null,
  heroesIn: HeroRuntimeState[],
  enemiesIn: EnemyRuntimeState[],
  teamShieldIn: number,
  reason: 'counter' | 'realtime',
  rng: () => number = Math.random
): EnemyStrikeOutcome {
  const heroes = heroesIn.map((h) => ({ ...h }));
  const enemies = enemiesIn.map((e) => ({ ...e }));
  const logs: string[] = [];
  const floatingDamages: FloatingDamage[] = [];

  const aliveEnemies = enemies.filter((e) => e.currentHp > 0 && e.charmTurns <= 0);
  if (aliveEnemies.length === 0) {
    return {
      heroes,
      enemies,
      teamHp: heroes.reduce((s, h) => s + h.currentHp, 0),
      teamShield: teamShieldIn,
      logs,
      floatingDamages,
    };
  }

  const attacker =
    (attackerEnemyId ? aliveEnemies.find((e) => e.config.id === attackerEnemyId) : undefined) ??
    aliveEnemies[Math.floor(rng() * aliveEnemies.length)];

  const enrage = attacker.config.isBoss && attacker.halfHpTriggered ? 1.25 : 1.0;
  const scale = reason === 'counter' ? 0.85 : 1.0;
  const rawDmg = Math.round(attacker.config.atk * enrage * scale);

  const strike = applyDamageToRandomHero(
    heroes,
    rawDmg,
    teamShieldIn,
    reason === 'counter' ? ' PHẢN ĐÒN!' : ' ĐÁNH NHANH!',
    rng
  );

  if (strike.floatDmg) floatingDamages.push(strike.floatDmg);
  if (strike.hitHeroName) {
    logs.push(
      reason === 'counter'
        ? `⚠️ Xếp sai cờ! ${attacker.config.name} lập tức đánh ${strike.hitHeroName} -${strike.netDamage} HP!`
        : `⏱️ ${attacker.config.name} đầy thanh thời gian, tập kích ${strike.hitHeroName} -${strike.netDamage} HP!`
    );
  }

  if (reason === 'realtime') {
    attacker.atbProgress = 0;
  }

  return {
    heroes: strike.heroes,
    enemies,
    teamHp: strike.heroes.reduce((s, h) => s + h.currentHp, 0),
    teamShield: strike.teamShield,
    logs,
    floatingDamages,
  };
}

export interface HeroQuickStrikeOutcome {
  heroes: HeroRuntimeState[];
  enemies: EnemyRuntimeState[];
  logs: string[];
  floatingDamages: FloatingDamage[];
  bossHalfHpTriggeredIds: string[];
}

export function executeSingleHeroQuickStrike(
  heroId: string,
  heroesIn: HeroRuntimeState[],
  enemiesIn: EnemyRuntimeState[],
  weather: WeatherType,
  rng: () => number = Math.random
): HeroQuickStrikeOutcome {
  const heroes = heroesIn.map((h) => ({ ...h }));
  const enemies = enemiesIn.map((e) => ({ ...e }));
  const logs: string[] = [];
  const floatingDamages: FloatingDamage[] = [];
  const bossHalfHpTriggeredIds: string[] = [];

  const attacker = heroes.find((h) => h.heroId === heroId && h.currentHp > 0);
  const aliveEnemies = enemies.filter((e) => e.currentHp > 0);
  if (!attacker || aliveEnemies.length === 0) {
    return { heroes, enemies, logs, floatingDamages, bossHalfHpTriggeredIds };
  }

  attacker.atbProgress = 0;
  attacker.currentMana = Math.min(attacker.maxMana, attacker.currentMana + 1);

  const target = aliveEnemies[Math.floor(rng() * aliveEnemies.length)];
  const elemMult = getElementMultiplier(attacker.data.element, target.config.element);
  const weatherMult = getWeatherMultiplier(attacker.data.element, weather);
  const dmg = Math.max(
    20,
    Math.round(attacker.atk * 0.72 * elemMult * weatherMult - target.config.def * 0.4)
  );

  target.currentHp = Math.max(0, target.currentHp - dmg);
  floatingDamages.push(mkFloat(target.config.id, `-${dmg} TỐC KÍCH!`, 'text-cyan-300'));
  logs.push(`⚡ ${attacker.data.name} (SPD ${attacker.spd}) đầy ATB, tốc kích ${target.config.name} -${dmg} HP (+1 Nộ)!`);

  if (
    target.config.isBoss &&
    !target.halfHpTriggered &&
    target.currentHp > 0 &&
    target.currentHp <= target.config.maxHp * 0.5
  ) {
    target.halfHpTriggered = true;
    bossHalfHpTriggeredIds.push(target.config.id);
  }

  return { heroes, enemies, logs, floatingDamages, bossHalfHpTriggeredIds };
}

export interface SkillExecutionResult {
  board: TileData[][];
  heroes: HeroRuntimeState[];
  enemies: EnemyRuntimeState[];
  teamHp: number;
  logs: string[];
  floatingDamages: FloatingDamage[];
  bossHalfHpTriggeredIds: string[];
}

export function executeHeroSkill(
  heroId: string,
  boardIn: TileData[][],
  heroesIn: HeroRuntimeState[],
  enemiesIn: EnemyRuntimeState[],
  weather: WeatherType
): SkillExecutionResult {
  let board = boardIn;
  const heroes = heroesIn.map((h) => ({ ...h }));
  const enemies = enemiesIn.map((e) => ({ ...e }));
  const logs: string[] = [];
  const floatingDamages: FloatingDamage[] = [];
  const bossHalfHpTriggeredIds: string[] = [];

  const caster = heroes.find((h) => h.heroId === heroId);
  if (!caster || caster.currentHp <= 0 || caster.currentMana < caster.maxMana) {
    return {
      board,
      heroes,
      enemies,
      teamHp: heroes.reduce((s, h) => s + h.currentHp, 0),
      logs,
      floatingDamages,
      bossHalfHpTriggeredIds,
    };
  }

  caster.currentMana = 0;
  logs.push(`⚡ ${caster.data.name} tung tuyệt chiêu [${caster.data.activeSkill.name}]!`);

  const aliveEnemies = enemies.filter((e) => e.currentHp > 0);
  const firstEnemy = aliveEnemies[0];

  switch (caster.data.activeSkill.skillKey) {
    case 'TrieuVan': {
      const conv = convertRandomGems(board, 'Water', caster.instance.stars >= 5 ? 4 : 3);
      board = conv.board;
      if (firstEnemy) {
        const mult = getElementMultiplier('Water', firstEnemy.config.element);
        const dmg = Math.max(25, Math.round(caster.atk * 2.2 * mult - firstEnemy.config.def * 0.5));
        firstEnemy.currentHp = Math.max(0, firstEnemy.currentHp - dmg);
        floatingDamages.push(mkFloat(firstEnemy.config.id, `-${dmg} THỦY!`, 'text-sky-300'));
        logs.push(`Đổi ${conv.converted} ngọc sang Thủy & gây ${dmg} sát thương lên ${firstEnemy.config.name}!`);
      }
      break;
    }
    case 'GiaCatLuong': {
      const fogRes = clearObstacleType(board, 'Fog');
      board = shuffleAndCreateCombo4(fogRes.board, 'Wood');
      logs.push(`Xóa ${fogRes.cleared} ô Mây Mù & bày sẵn Bát Quái Combo 4 hệ Mộc!`);
      break;
    }
    case 'LuBo': {
      const det = detonateElementGems(board, 'Dark');
      board = det.board;
      const bonus = det.step.clearedCells.length * 45;
      for (const e of aliveEnemies) {
        const mult = getElementMultiplier('Dark', e.config.element);
        const dmg = Math.max(30, Math.round((caster.atk * 1.9 + bonus) * mult - e.config.def * 0.5));
        e.currentHp = Math.max(0, e.currentHp - dmg);
        floatingDamages.push(mkFloat(e.config.id, `-${dmg} AOE ÁM!`, 'text-purple-300'));
      }
      logs.push(`Kích nổ ${det.step.clearedCells.length} ngọc Ám, càn quét toàn bộ địch!`);
      break;
    }
    case 'ChuDu': {
      board = spawnSpecialGem(board, 'Bomb3x3', 'Fire');
      const weatherMult = getWeatherMultiplier('Fire', weather);
      const burnDmg = Math.round(caster.int * 0.85 * weatherMult);
      for (const e of aliveEnemies) {
        e.burnTurns = Math.max(e.burnTurns, 3);
        e.burnDamage = burnDmg;
      }
      logs.push(`Thiêu đốt địch 3 lượt (${burnDmg}/lượt) & tạo 1 Bom 3x3 hệ Hỏa!`);
      break;
    }
    case 'DieuThuyen': {
      let lightCount = 0;
      board.forEach((row) => row.forEach((t) => { if (t.gem === 'Light') lightCount++; }));
      const healEach = Math.round(caster.int * 1.2 + lightCount * 28);
      for (const h of heroes) {
        if (h.currentHp > 0) {
          h.currentHp = Math.min(h.maxHp, h.currentHp + healEach);
          floatingDamages.push(mkFloat(`HERO:${h.heroId}`, `+${healEach} HP`, 'text-amber-200'));
        }
      }
      if (firstEnemy) {
        firstEnemy.charmTurns = Math.max(firstEnemy.charmTurns, 1);
        firstEnemy.atbProgress = 0;
      }
      logs.push(`Hồi +${healEach} HP mỗi tướng & Mê Hoặc (reset ATB) ${firstEnemy?.config.name ?? 'địch'}!`);
      break;
    }
  }

  if (caster.activeBranch?.passiveKey === 'ExtraBomb') {
    board = spawnSpecialGem(board, 'Bomb3x3', caster.data.element);
    logs.push(`[Thiên Sư] Tạo thêm 1 Bom 3x3 trên bàn cờ!`);
  }

  if (caster.activeBranch?.passiveKey === 'ShareMana20') {
    for (const ally of heroes) {
      if (ally.heroId !== caster.heroId && ally.currentHp > 0) {
        ally.currentMana = Math.min(ally.maxMana, ally.currentMana + Math.max(1, Math.round(ally.maxMana * 0.2)));
      }
    }
    logs.push(`[Quốc Sĩ] Chia sẻ 20% Nộ Khí cho đồng minh!`);
  }

  for (const enemy of enemies) {
    if (enemy.config.isBoss && !enemy.halfHpTriggered && enemy.currentHp > 0 && enemy.currentHp <= enemy.config.maxHp * 0.5) {
      enemy.halfHpTriggered = true;
      bossHalfHpTriggeredIds.push(enemy.config.id);
    }
  }

  return {
    board,
    heroes,
    enemies,
    teamHp: heroes.reduce((s, h) => s + h.currentHp, 0),
    logs,
    floatingDamages,
    bossHalfHpTriggeredIds,
  };
}

export interface EnemyTurnOutcome {
  board: TileData[][];
  heroes: HeroRuntimeState[];
  enemies: EnemyRuntimeState[];
  teamHp: number;
  teamShield: number;
  weather: WeatherType;
  logs: string[];
  floatingDamages: FloatingDamage[];
}

export function executeEnemyTurn(
  boardIn: TileData[][],
  heroesIn: HeroRuntimeState[],
  enemiesIn: EnemyRuntimeState[],
  teamShieldIn: number,
  weatherIn: WeatherType,
  maxComboThisTurn: number,
  rng: () => number = Math.random
): EnemyTurnOutcome {
  let board = boardIn;
  const heroes = heroesIn.map((h) => ({ ...h }));
  const enemies = enemiesIn.map((e) => ({ ...e }));
  let teamShield = teamShieldIn;
  let weather = weatherIn;
  const logs: string[] = [];
  const floatingDamages: FloatingDamage[] = [];

  // Long Kỵ Tướng: đánh truy kích khi combo >= 4
  if (maxComboThisTurn >= 4) {
    for (const h of heroes) {
      if (h.currentHp > 0 && h.activeBranch?.passiveKey === 'FollowUpCombo4') {
        const target = enemies.find((e) => e.currentHp > 0);
        if (target) {
          const bonus = Math.max(25, Math.round(h.atk * 0.75));
          target.currentHp = Math.max(0, target.currentHp - bonus);
          floatingDamages.push(mkFloat(target.config.id, `-${bonus} TRUY KÍCH!`, 'text-cyan-300'));
          logs.push(`[Long Kỵ Tướng] ${h.data.name} truy kích (Combo x${maxComboThisTurn}) → -${bonus} HP!`);
        }
      }
    }
  }

  // Thùng dầu đếm ngược Ô Sào (đánh AOE cả 3 tướng)
  const barrelRes = tickCountdownBarrels(board);
  board = barrelRes.board;
  if (barrelRes.exploded > 0) {
    const barrelDmg = barrelRes.exploded * 170;
    for (const h of heroes) {
      if (h.currentHp <= 0) continue;
      const absorbed = Math.min(teamShield, barrelDmg);
      teamShield -= absorbed;
      const net = barrelDmg - absorbed;
      h.currentHp = Math.max(0, h.currentHp - net);
      floatingDamages.push(mkFloat(`HERO:${h.heroId}`, `-${net} THÙNG DẦU!`, 'text-orange-400'));
    }
    logs.push(`🔥 ${barrelRes.exploded} Thùng Dầu Ô Sào phát nổ gây ${barrelDmg} sát thương lên toàn đội!`);
  }

  for (const enemy of enemies) {
    if (enemy.currentHp <= 0) continue;

    // Thiêu đốt
    if (enemy.burnTurns > 0) {
      enemy.burnTurns -= 1;
      enemy.currentHp = Math.max(0, enemy.currentHp - enemy.burnDamage);
      floatingDamages.push(mkFloat(enemy.config.id, `-${enemy.burnDamage} CHÁY`, 'text-orange-300'));
      logs.push(`${enemy.config.name} chịu ${enemy.burnDamage} sát thương Thiêu Đốt!`);
      if (enemy.currentHp <= 0) continue;
    }

    enemy.turnsElapsed += 1;

    // Boss Đổng Trác: mỗi 3 lượt phủ Fog lên 6 ô và tự hồi 280 HP
    if (enemy.config.bossArchetype === 'DongTrac' && enemy.turnsElapsed % 3 === 0) {
      const fog = applyObstacleToRandomTiles(board, 'Fog', 6, 1);
      board = fog.board;
      enemy.currentHp = Math.min(enemy.config.maxHp, enemy.currentHp + 280);
      logs.push(`☁️ Boss Đổng Trác tung Mây Mù che ${fog.applied} ô & hồi 280 HP!`);
    }

    // Boss Ô Sào: mỗi 3 lượt ném thêm 2 Thùng Dầu đếm ngược 3 lượt
    if (enemy.config.bossArchetype === 'OSao' && enemy.turnsElapsed % 3 === 0) {
      const barrels = applyObstacleToRandomTiles(board, 'CountdownBarrel', 2, 1, 3);
      board = barrels.board;
      logs.push(`🛢️ Boss Ô Sào ném thêm ${barrels.applied} Thùng Dầu đếm ngược!`);
    }

    // Boss Xích Bích: đảm bảo Gió Đông Nam & mỗi 3 lượt đóng băng 3 ô + tung Xích Bích Liên Hoàn AOE
    if (enemy.config.bossArchetype === 'XichBich') {
      if (weather !== 'SoutheastWind') {
        weather = 'SoutheastWind';
        logs.push('🌪️ Gió Đông Nam nổi lên (+30% sát thương Hỏa)!');
      }
      if (enemy.turnsElapsed % 3 === 0) {
        const ice = applyObstacleToRandomTiles(board, 'Ice', 3, 1);
        board = ice.board;
        const aoeRaw = Math.round(enemy.config.atk * (enemy.halfHpTriggered ? 0.9 : 0.72));
        for (const h of heroes) {
          if (h.currentHp <= 0) continue;
          const reduced = Math.max(40, Math.round(aoeRaw - h.def * 0.25));
          const absorbed = Math.min(teamShield, reduced);
          teamShield -= absorbed;
          const net = reduced - absorbed;
          h.currentHp = Math.max(0, h.currentHp - net);
          floatingDamages.push(mkFloat(`HERO:${h.heroId}`, `-${net} LIÊN HOÀN!`, 'text-rose-400'));
        }
        logs.push(`❄️🔥 Boss Tào Tháo đóng băng ${ice.applied} ô & tung Xích Bích Liên Hoàn AOE!`);
      }
    }

    if (enemy.charmTurns > 0) {
      enemy.charmTurns -= 1;
      logs.push(`💫 ${enemy.config.name} bị Mê Hoặc, bỏ qua lượt tấn công!`);
      continue;
    }

    enemy.turnsUntilAttack -= 1;
    if (enemy.turnsUntilAttack <= 0) {
      enemy.turnsUntilAttack = enemy.config.attackInterval;
      enemy.atbProgress = 0;
      const enrageBonus = enemy.config.isBoss && enemy.halfHpTriggered ? 1.25 : 1.0;
      const strike = applyDamageToRandomHero(
        heroes,
        Math.round(enemy.config.atk * enrageBonus),
        teamShield,
        enrageBonus > 1 ? ' CUỒNG BẠO!' : '',
        rng
      );
      teamShield = strike.teamShield;
      if (strike.floatDmg) floatingDamages.push(strike.floatDmg);
      if (strike.hitHeroName) {
        logs.push(`⚔️ ${enemy.config.name} tấn công ${strike.hitHeroName} -${strike.netDamage} HP!`);
      }
    }
  }

  return {
    board,
    heroes,
    enemies,
    teamHp: heroes.reduce((s, h) => s + h.currentHp, 0),
    teamShield,
    weather,
    logs,
    floatingDamages,
  };
}
