import { HEROES, HERO_MAP } from '../data/heroes';
import type { HeroInstance, PlayerResources, SaveStateData } from './types';

export function createDefaultSaveState(): SaveStateData {
  const initialHeroes: Record<string, HeroInstance> = {
    trieu_van: {
      heroId: 'trieu_van',
      level: 1,
      stars: 3,
      shards: 20,
      selectedBranchId: null,
      affinity: 0,
    },
    chu_du: {
      heroId: 'chu_du',
      level: 1,
      stars: 3,
      shards: 0,
      selectedBranchId: null,
      affinity: 0,
    },
    lu_bo: {
      heroId: 'lu_bo',
      level: 1,
      stars: 3,
      shards: 0,
      selectedBranchId: null,
      affinity: 0,
    },
  };

  return {
    highestUnlockedChapter: 1,
    clearedStageIds: [],
    unlockedFeatures: [],
    resources: {
      gold: 5000,
      strategyBooks: 30,
      breakthroughGems: 15,
      promotionSeals: 1,
      recruitScrolls: 5,
    },
    heroes: initialHeroes,
    teamIds: ['trieu_van', 'chu_du', 'lu_bo'],
    soundEnabled: true,
  };
}

export function getLevelUpCost(levels: number): { books: number; gold: number } {
  return { books: levels * 2, gold: levels * 120 };
}

export function getStarUpCost(currentStars: number): { shards: number; gems: number; gold: number } {
  return {
    shards: currentStars * 10,
    gems: currentStars * 5,
    gold: currentStars * 500,
  };
}

export function levelUpHero(
  save: SaveStateData,
  heroId: string,
  levels = 1
): { ok: boolean; reason?: string; next: SaveStateData } {
  const inst = save.heroes[heroId];
  if (!inst) return { ok: false, reason: 'Chưa sở hữu tướng này.', next: save };
  if (inst.level >= 100) return { ok: false, reason: 'Đã đạt cấp tối đa.', next: save };

  const actualLevels = Math.min(levels, 100 - inst.level);
  const cost = getLevelUpCost(actualLevels);
  if (save.resources.strategyBooks < cost.books || save.resources.gold < cost.gold) {
    return { ok: false, reason: 'Không đủ Sách Binh Pháp hoặc Vàng.', next: save };
  }

  return {
    ok: true,
    next: {
      ...save,
      resources: {
        ...save.resources,
        strategyBooks: save.resources.strategyBooks - cost.books,
        gold: save.resources.gold - cost.gold,
      },
      heroes: {
        ...save.heroes,
        [heroId]: { ...inst, level: inst.level + actualLevels },
      },
    },
  };
}

export function starUpHero(
  save: SaveStateData,
  heroId: string
): { ok: boolean; reason?: string; next: SaveStateData } {
  const inst = save.heroes[heroId];
  if (!inst) return { ok: false, reason: 'Chưa sở hữu tướng này.', next: save };
  if (inst.stars >= 6) return { ok: false, reason: 'Đã đạt 6★ Thần Tướng.', next: save };

  const cost = getStarUpCost(inst.stars);
  if (
    inst.shards < cost.shards ||
    save.resources.breakthroughGems < cost.gems ||
    save.resources.gold < cost.gold
  ) {
    return { ok: false, reason: `Cần ${cost.shards} Mảnh, ${cost.gems} Ngọc Đột Phá, ${cost.gold} Vàng.`, next: save };
  }

  return {
    ok: true,
    next: {
      ...save,
      resources: {
        ...save.resources,
        breakthroughGems: save.resources.breakthroughGems - cost.gems,
        gold: save.resources.gold - cost.gold,
      },
      heroes: {
        ...save.heroes,
        [heroId]: {
          ...inst,
          stars: inst.stars + 1,
          shards: inst.shards - cost.shards,
        },
      },
    },
  };
}

export function promoteHeroClass(
  save: SaveStateData,
  heroId: string,
  branchId: string
): { ok: boolean; reason?: string; next: SaveStateData } {
  const inst = save.heroes[heroId];
  const data = HERO_MAP[heroId];
  if (!inst || !data) return { ok: false, reason: 'Không tìm thấy tướng.', next: save };
  if (inst.level < 40 || inst.stars < 4) {
    return { ok: false, reason: 'Cần đạt Cấp ≥ 40 và 4★ để Chuyển Chức.', next: save };
  }
  if (save.resources.promotionSeals < 1) {
    return { ok: false, reason: 'Thiếu 1 Binh Phù Chuyển Chức.', next: save };
  }
  if (!data.classBranches.some((b) => b.id === branchId)) {
    return { ok: false, reason: 'Nhánh chuyển chức không hợp lệ.', next: save };
  }

  return {
    ok: true,
    next: {
      ...save,
      resources: {
        ...save.resources,
        promotionSeals: save.resources.promotionSeals - 1,
      },
      heroes: {
        ...save.heroes,
        [heroId]: { ...inst, selectedBranchId: branchId },
      },
    },
  };
}

export interface GachaPullItem {
  heroId: string;
  heroName: string;
  rarity: number;
  isDuplicate: boolean;
  shardsGained: number;
}

export function recruitHeroes(
  save: SaveStateData,
  pullCount: 1 | 10,
  rng: () => number = Math.random
): { ok: boolean; reason?: string; pulls: GachaPullItem[]; next: SaveStateData } {
  if (save.resources.recruitScrolls < pullCount) {
    return { ok: false, reason: `Cần ${pullCount} Chiêu Hiền Lệnh.`, pulls: [], next: save };
  }

  const nextHeroes: Record<string, HeroInstance> = {};
  for (const [k, v] of Object.entries(save.heroes)) {
    nextHeroes[k] = { ...v };
  }
  const nextTeam = [...save.teamIds];
  const pulls: GachaPullItem[] = [];

  for (let i = 0; i < pullCount; i++) {
    const roll = rng();
    const targetRarity = roll < 0.15 ? 5 : roll < 0.45 ? 4 : 3;
    const pool = HEROES.filter((h) => h.baseRarity === targetRarity);
    const chosenPool = pool.length > 0 ? pool : HEROES;
    const picked = chosenPool[Math.floor(rng() * chosenPool.length)];

    if (nextHeroes[picked.id]) {
      // Tướng trùng tự đổi thành 20 Mảnh Tướng
      nextHeroes[picked.id].shards += 20;
      pulls.push({
        heroId: picked.id,
        heroName: picked.name,
        rarity: picked.baseRarity,
        isDuplicate: true,
        shardsGained: 20,
      });
    } else {
      nextHeroes[picked.id] = {
        heroId: picked.id,
        level: 1,
        stars: picked.baseRarity,
        shards: 0,
        selectedBranchId: null,
        affinity: 0,
      };
      if (nextTeam.length < 5) nextTeam.push(picked.id);
      pulls.push({
        heroId: picked.id,
        heroName: picked.name,
        rarity: picked.baseRarity,
        isDuplicate: false,
        shardsGained: 0,
      });
    }
  }

  return {
    ok: true,
    pulls,
    next: {
      ...save,
      resources: {
        ...save.resources,
        recruitScrolls: save.resources.recruitScrolls - pullCount,
      },
      heroes: nextHeroes,
      teamIds: nextTeam,
    },
  };
}

export function grantTestResources(save: SaveStateData): SaveStateData {
  const nextResources: PlayerResources = {
    gold: save.resources.gold + 100000,
    strategyBooks: save.resources.strategyBooks + 250,
    breakthroughGems: save.resources.breakthroughGems + 100,
    promotionSeals: save.resources.promotionSeals + 10,
    recruitScrolls: save.resources.recruitScrolls + 30,
  };

  const nextHeroes: Record<string, HeroInstance> = {};
  for (const [k, v] of Object.entries(save.heroes)) {
    nextHeroes[k] = { ...v, shards: v.shards + 120 };
  }

  return {
    ...save,
    highestUnlockedChapter: 5,
    unlockedFeatures: Array.from(new Set([...save.unlockedFeatures, 'StarUp', 'Gacha', 'ClassPromotion'])),
    resources: nextResources,
    heroes: nextHeroes,
  };
}
