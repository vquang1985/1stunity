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

  return {
    heroId: data.id,
    data,
    instance,
    atk: Math.round(data.baseAtk * levelFactor * starFactor * (1 + atkPct)),
    int: Math.round(data.baseInt * levelFactor * starFactor * (1 + intPct)),
    def: Math.round(data.baseDef * levelFactor * starFactor * (1 + defPct)),
    maxHp: Math.round(data.baseHp * levelFactor * starFactor * (1 + hpPct)),
    maxMana: Math.max(3, data.baseMaxMana - manaDiscount),
    currentMana: 0,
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
  const colScale = Math.max(0.5, params.gemCountInCol / 3);

  const raw =
    params.heroAtk * baseGemFactor * comboFactor * elementFactor * weatherFactor * colScale -
    params.enemyDef * 0.5;

  return { damage: Math.max(1, Math.round(raw)), elementFactor };
}

export function enemyOccupiesCol(enemy: EnemyRuntimeState, col: number): boolean {
  const half = Math.floor(enemy.config.colWidth / 2);
  const minCol = enemy.config.centerCol - half;
  const maxCol = minCol + enemy.config.colWidth - 1;
  return col >= minCol && col <= maxCol;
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
}

export function resolveMatchCombat(
  step: MatchStepResult,
  heroesIn: HeroRuntimeState[],
  enemiesIn: EnemyRuntimeState[],
  teamHpIn: number,
  teamMaxHp: number,
  teamShieldIn: number,
  weather: WeatherType
): MatchCombatOutcome {
  const heroes = heroesIn.map((h) => ({ ...h }));
  const enemies = enemiesIn.map((e) => ({ ...e }));
  let teamHp = teamHpIn;
  let teamShield = teamShieldIn;
  const logs: string[] = [];
  const floatingDamages: FloatingDamage[] = [];
  const newlyFullManaHeroIds: string[] = [];
  const bossHalfHpTriggeredIds: string[] = [];

  // Hổ Vệ Tướng: tạo Khiên khi phá chướng ngại vật
  if (step.obstaclesBroken > 0) {
    const hasHoVe = heroes.some((h) => h.activeBranch?.passiveKey === 'ObstacleShield');
    if (hasHoVe) {
      const shieldGain = step.obstaclesBroken * 90;
      teamShield += shieldGain;
      logs.push(`Hổ Vệ Tướng tạo +${shieldGain} Khiên khi phá chướng ngại vật!`);
    }
  }

  // Hồi máu từ ngọc Tâm (Heart)
  const heartCount = step.clearedByElement.Heart ?? 0;
  if (heartCount > 0) {
    const comboFactor = 1 + Math.max(0, step.comboStep - 1) * 0.15;
    const hasDieuThuyen = heroes.some((h) => h.heroId === 'dieu_thuyen' && h.instance.stars >= 3);
    const heal = Math.round(heartCount * 68 * comboFactor * (hasDieuThuyen ? 1.2 : 1.0));
    teamHp = Math.min(teamMaxHp, teamHp + heal);
    logs.push(`Ăn ${heartCount} ngọc Tâm → Hồi +${heal} HP!`);
    floatingDamages.push(mkFloat('TEAM', `+${heal} HP`, 'text-emerald-300'));
  }

  // Sát thương theo cột dọc + nạp Nộ (Ghost Tile x2 Nộ)
  for (const [colStr, elemMap] of Object.entries(step.clearedByColAndElement)) {
    const col = Number(colStr);
    for (const [elKey, count] of Object.entries(elemMap)) {
      const elem = elKey as ElementType;
      if (!count || elem === 'Heart' || elem === 'None') continue;

      const attacker = heroes.find((h) => h.data.element === elem) ?? heroes[0];
      if (!attacker) continue;

      const directTarget = enemies.find((e) => e.currentHp > 0 && enemyOccupiesCol(e, col));
      const isGhost = !directTarget;
      const target =
        directTarget ??
        enemies
          .filter((e) => e.currentHp > 0)
          .sort((a, b) => Math.abs(a.config.centerCol - col) - Math.abs(b.config.centerCol - col))[0];

      const wasFull = attacker.currentMana >= attacker.maxMana;
      const manaGain = isGhost ? count * 2 : count;
      attacker.currentMana = Math.min(attacker.maxMana, attacker.currentMana + manaGain);
      if (!wasFull && attacker.currentMana >= attacker.maxMana) {
        newlyFullManaHeroIds.push(attacker.heroId);
      }

      if (target) {
        const { damage, elementFactor } = calculateTileDamage({
          heroAtk: attacker.atk,
          heroStars: attacker.instance.stars,
          gemCountInCol: count,
          largestGroupSize: step.largestGroupSize,
          comboStep: step.comboStep,
          attackerElement: elem,
          defenderElement: target.config.element,
          enemyDef: target.config.def,
          weather,
        });

        target.currentHp = Math.max(0, target.currentHp - damage);
        const tag = elementFactor > 1.05 ? ' KHẮC HỆ!' : elementFactor < 0.95 ? ' (Kháng)' : '';
        floatingDamages.push(
          mkFloat(
            target.config.id,
            `-${damage}${tag}`,
            elementFactor > 1.05 ? 'text-amber-300' : 'text-white'
          )
        );
        logs.push(
          `${attacker.data.name} bắn cột ${col + 1} → ${target.config.name} -${damage}${tag}${
            isGhost ? ' [Ghost x2 Nộ]' : ''
          }`
        );
      }
    }
  }

  for (const enemy of enemies) {
    if (enemy.config.isBoss && !enemy.halfHpTriggered && enemy.currentHp > 0 && enemy.currentHp <= enemy.config.maxHp * 0.5) {
      enemy.halfHpTriggered = true;
      bossHalfHpTriggeredIds.push(enemy.config.id);
    }
  }

  return {
    heroes,
    enemies,
    teamHp,
    teamShield,
    logs,
    floatingDamages,
    newlyFullManaHeroIds,
    bossHalfHpTriggeredIds,
  };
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
  teamHpIn: number,
  teamMaxHp: number,
  weather: WeatherType
): SkillExecutionResult {
  let board = boardIn;
  const heroes = heroesIn.map((h) => ({ ...h }));
  const enemies = enemiesIn.map((e) => ({ ...e }));
  let teamHp = teamHpIn;
  const logs: string[] = [];
  const floatingDamages: FloatingDamage[] = [];
  const bossHalfHpTriggeredIds: string[] = [];

  const caster = heroes.find((h) => h.heroId === heroId);
  if (!caster || caster.currentMana < caster.maxMana) {
    return { board, heroes, enemies, teamHp, logs, floatingDamages, bossHalfHpTriggeredIds };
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
        const dmg = Math.max(20, Math.round(caster.atk * 2.2 * mult - firstEnemy.config.def * 0.5));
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
        floatingDamages.push(mkFloat(e.config.id, `-${dmg} ÁM!`, 'text-purple-300'));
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
      const heal = Math.round(caster.int * 1.8 + lightCount * 42);
      teamHp = Math.min(teamMaxHp, teamHp + heal);
      floatingDamages.push(mkFloat('TEAM', `+${heal} HP`, 'text-amber-200'));
      if (firstEnemy) {
        firstEnemy.charmTurns = Math.max(firstEnemy.charmTurns, 1);
      }
      logs.push(`Hồi +${heal} HP theo ${lightCount} ngọc Quang & Mê Hoặc địch 1 lượt!`);
      break;
    }
  }

  // 5★ cường hóa tạo thêm ngọc đặc biệt / Nhánh Thiên Sư tạo thêm Bom
  if (caster.activeBranch?.passiveKey === 'ExtraBomb') {
    board = spawnSpecialGem(board, 'Bomb3x3', caster.data.element);
    logs.push(`[Thiên Sư] Tạo thêm 1 Bom 3x3 trên bàn cờ!`);
  }

  // Nhánh Quốc Sĩ chia sẻ 20% Nộ Khí cho đồng minh
  if (caster.activeBranch?.passiveKey === 'ShareMana20') {
    for (const ally of heroes) {
      if (ally.heroId !== caster.heroId) {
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

  return { board, heroes, enemies, teamHp, logs, floatingDamages, bossHalfHpTriggeredIds };
}

export interface EnemyTurnOutcome {
  board: TileData[][];
  enemies: EnemyRuntimeState[];
  teamHp: number;
  teamShield: number;
  weather: WeatherType;
  logs: string[];
  floatingDamages: FloatingDamage[];
}

export function executeEnemyTurn(
  boardIn: TileData[][],
  heroes: HeroRuntimeState[],
  enemiesIn: EnemyRuntimeState[],
  teamHpIn: number,
  teamShieldIn: number,
  weatherIn: WeatherType,
  maxComboThisTurn: number
): EnemyTurnOutcome {
  let board = boardIn;
  const enemies = enemiesIn.map((e) => ({ ...e }));
  let teamHp = teamHpIn;
  let teamShield = teamShieldIn;
  let weather = weatherIn;
  const logs: string[] = [];
  const floatingDamages: FloatingDamage[] = [];

  // Long Kỵ Tướng: đánh truy kích khi combo >= 4
  if (maxComboThisTurn >= 4) {
    for (const h of heroes) {
      if (h.activeBranch?.passiveKey === 'FollowUpCombo4') {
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

  // Thùng dầu đếm ngược Ô Sào
  const barrelRes = tickCountdownBarrels(board);
  board = barrelRes.board;
  if (barrelRes.exploded > 0) {
    const barrelDmg = barrelRes.exploded * 320;
    const absorbed = Math.min(teamShield, barrelDmg);
    teamShield -= absorbed;
    teamHp = Math.max(0, teamHp - (barrelDmg - absorbed));
    floatingDamages.push(mkFloat('TEAM', `-${barrelDmg} THÙNG DẦU!`, 'text-orange-400'));
    logs.push(`🔥 ${barrelRes.exploded} Thùng Dầu Ô Sào phát nổ gây ${barrelDmg} sát thương!`);
  }

  const avgDef =
    heroes.length > 0 ? heroes.reduce((sum, h) => sum + h.def, 0) / heroes.length : 50;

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

    // Boss Xích Bích: đảm bảo Gió Đông Nam & mỗi 3 lượt đóng băng 3 ô
    if (enemy.config.bossArchetype === 'XichBich') {
      if (weather !== 'SoutheastWind') {
        weather = 'SoutheastWind';
        logs.push('🌪️ Gió Đông Nam nổi lên (+30% sát thương Hỏa)!');
      }
      if (enemy.turnsElapsed % 3 === 0) {
        const ice = applyObstacleToRandomTiles(board, 'Ice', 3, 1);
        board = ice.board;
        logs.push(`❄️ Thủy Quân Tào Tháo đóng băng ${ice.applied} ô ngọc!`);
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
      const enrageBonus = enemy.config.isBoss && enemy.halfHpTriggered ? 1.25 : 1.0;
      const rawDmg = Math.max(45, Math.round(enemy.config.atk * enrageBonus - avgDef * 0.3));
      const absorbed = Math.min(teamShield, rawDmg);
      teamShield -= absorbed;
      const netDmg = rawDmg - absorbed;
      teamHp = Math.max(0, teamHp - netDmg);
      floatingDamages.push(
        mkFloat('TEAM', `-${netDmg}${enrageBonus > 1 ? ' CUỒNG BẠO!' : ''}`, 'text-red-400')
      );
      logs.push(`⚔️ ${enemy.config.name} tấn công gây ${netDmg} sát thương!`);
    }
  }

  return { board, enemies, teamHp, teamShield, weather, logs, floatingDamages };
}
