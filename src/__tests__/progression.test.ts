import { describe, expect, it } from 'vitest';
import { computeHeroRuntime } from '../core/combatEngine';
import {
  createDefaultSaveState,
  grantTestResources,
  levelUpHero,
  promoteHeroClass,
  recruitHeroes,
  starUpHero,
} from '../core/progressionEngine';
import { HERO_MAP } from '../data/heroes';

describe('progressionEngine', () => {
  it('levels up to 40, stars up to 4★ (reducing Mana 7 -> 5), and promotes to Long Ky Tuong', () => {
    let save = grantTestResources(createDefaultSaveState());

    const lvRes = levelUpHero(save, 'trieu_van', 39);
    expect(lvRes.ok).toBe(true);
    save = lvRes.next;
    expect(save.heroes['trieu_van'].level).toBe(40);

    const starRes = starUpHero(save, 'trieu_van');
    expect(starRes.ok).toBe(true);
    save = starRes.next;
    expect(save.heroes['trieu_van'].stars).toBe(4);

    const runtimeBefore = computeHeroRuntime(HERO_MAP['trieu_van'], save.heroes['trieu_van']);
    expect(runtimeBefore.maxMana).toBe(5);

    const promoRes = promoteHeroClass(save, 'trieu_van', 'branch_long_ky');
    expect(promoRes.ok).toBe(true);
    save = promoRes.next;
    expect(save.heroes['trieu_van'].selectedBranchId).toBe('branch_long_ky');

    const runtimeAfter = computeHeroRuntime(HERO_MAP['trieu_van'], save.heroes['trieu_van']);
    expect(runtimeAfter.atk).toBeGreaterThan(runtimeBefore.atk);
    expect(runtimeAfter.activeBranch?.name).toBe('Long Kỵ Tướng');
  });

  it('recruits x10 and converts duplicate heroes into +20 shards', () => {
    const save = grantTestResources(createDefaultSaveState());
    const res = recruitHeroes(save, 10, () => 0.99);
    expect(res.ok).toBe(true);
    expect(res.pulls).toHaveLength(10);
    expect(res.next.resources.recruitScrolls).toBe(save.resources.recruitScrolls - 10);
    const hasDup = res.pulls.some((p) => p.isDuplicate && p.shardsGained === 20);
    expect(hasDup).toBe(true);
  });
});
