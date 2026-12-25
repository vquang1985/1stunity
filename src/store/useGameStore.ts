import { create } from 'zustand';
import {
  applyObstacleToRandomTiles,
  canSwap,
  createInitialBoard,
  swapAndResolve,
  swapTilesVisual,
} from '../core/boardEngine';
import {
  clampUnitSpeed,
  computeAtbSpeedFromSpd,
  computeHeroRuntime,
  executeEnemyTurn,
  executeHeroSkill,
  executeSingleEnemyStrike,
  executeSingleHeroQuickStrike,
  resolveMatchCombat,
} from '../core/combatEngine';
import {
  createDefaultSaveState,
  grantTestResources,
  levelUpHero,
  promoteHeroClass,
  recruitHeroes,
  starUpHero,
  type GachaPullItem,
} from '../core/progressionEngine';
import { soundSynth } from '../core/soundSynth';
import type {
  Coord,
  DialogueSceneData,
  EnemyRuntimeState,
  FloatingDamage,
  HeroRuntimeState,
  SaveStateData,
  StageConfig,
  TileData,
  WeatherType,
} from '../core/types';
import { DIALOGUES } from '../data/dialogues';
import { HERO_MAP } from '../data/heroes';
import { STAGE_MAP, STAGES } from '../data/stages';

const SAVE_STORAGE_KEY = 'loan_the_ky_ngoc_save_v1';

function loadSaveFromStorage(): SaveStateData {
  if (typeof window === 'undefined') return createDefaultSaveState();
  try {
    const raw = window.localStorage.getItem(SAVE_STORAGE_KEY);
    if (!raw) return createDefaultSaveState();
    const parsed = JSON.parse(raw) as SaveStateData;
    if (!parsed || !parsed.heroes || !parsed.resources) return createDefaultSaveState();
    if (Array.isArray(parsed.teamIds) && parsed.teamIds.length > 3) {
      parsed.teamIds = parsed.teamIds.slice(0, 3);
    }
    soundSynth.enabled = parsed.soundEnabled ?? true;
    return parsed;
  } catch {
    return createDefaultSaveState();
  }
}

function persistSave(save: SaveStateData): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(SAVE_STORAGE_KEY, JSON.stringify(save));
  } catch {
    // Ignore storage quota issues
  }
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export type CandyBurstKind = 'normal' | 'lineH' | 'lineV' | 'bomb' | 'rainbow' | 'megaCombo';

export interface BoardBurstEffect {
  id: string;
  tier: 3 | 4 | 5;
  kind: CandyBurstKind;
  originCell: Coord;
  cells: Coord[];
  element: import('../core/types').ElementType;
  isSpecialCombo: boolean;
  comboStep: number;
}

export interface GameStoreState {
  screen: 'lobby' | 'battle';
  save: SaveStateData;
  toastMessage: string | null;

  // Battle State
  activeStage: StageConfig | null;
  turnsLeft: number;
  weather: WeatherType;
  board: TileData[][];
  heroes: HeroRuntimeState[];
  enemies: EnemyRuntimeState[];
  teamHp: number;
  teamMaxHp: number;
  teamShield: number;
  isBusy: boolean;
  boardPaused: boolean;
  comboCount: number;
  combatLogs: string[];
  floatingDamages: FloatingDamage[];
  boardEffects: BoardBurstEffect[];
  invalidSwapCoords: Coord[];
  highlightedSkillHeroId: string | null;
  highlightedCoords: Coord[];
  battleOutcome: 'none' | 'victory' | 'defeat';
  ch1MidDialogueTriggered: boolean;
  activeVfx: string;

  // Dialogue Overlay
  activeDialogue: DialogueSceneData | null;
  dialogueLineIndex: number;

  // Gacha
  lastGachaPulls: GachaPullItem[];

  // Actions
  setToast: (msg: string | null) => void;
  startCampaignStage: (stageId: string) => void;
  enterLobby: () => void;
  attemptSwap: (a: Coord, b: Coord) => Promise<void>;
  castHeroSkill: (heroId: string) => void;
  tickRealTimeEnemies: (deltaSec: number) => void;

  // Dialogue Actions
  openDialogue: (sceneId: string) => void;
  advanceDialogue: () => void;
  selectDialogueChoice: (choiceIndex: number) => void;
  applyGameplayTrigger: (trigger: string) => void;

  // Progression Actions
  doLevelUp: (heroId: string, levels?: number) => void;
  doStarUp: (heroId: string) => void;
  doPromoteClass: (heroId: string, branchId: string) => void;
  doRecruit: (pullCount: 1 | 10) => void;
  toggleTeamMember: (heroId: string) => void;
  doGrantTestResources: () => void;
  toggleSound: () => void;
  resetSaveData: () => void;
}

function buildStageBattleState(stage: StageConfig, save: SaveStateData) {
  const teamHeroIds = save.teamIds.length > 0 ? save.teamIds.slice(0, 3) : Object.keys(save.heroes).slice(0, 3);
  const heroes: HeroRuntimeState[] = teamHeroIds
    .map((id, idx) => {
      const data = HERO_MAP[id];
      const inst = save.heroes[id];
      if (!data || !inst) return null;
      const rt = computeHeroRuntime(data, inst);
      return { ...rt, atbProgress: idx * 10 };
    })
    .filter((x): x is HeroRuntimeState => x !== null);

  const teamMaxHp = Math.max(1000, heroes.reduce((sum, h) => sum + h.maxHp, 0));
  const enemies: EnemyRuntimeState[] = stage.enemies.slice(0, 3).map((cfg, idx) => {
    const spd = clampUnitSpeed(cfg.spd);
    return {
      config: cfg,
      currentHp: cfg.maxHp,
      spd,
      turnsUntilAttack: cfg.attackInterval,
      turnsElapsed: 0,
      halfHpTriggered: false,
      burnTurns: 0,
      burnDamage: 0,
      charmTurns: 0,
      atbProgress: idx * 12,
      atbSpeed: computeAtbSpeedFromSpd(spd),
    };
  });

  const board = createInitialBoard(stage);
  return { heroes, enemies, teamMaxHp, board };
}

export const useGameStore = create<GameStoreState>((set, get) => ({
  screen: 'lobby',
  save: loadSaveFromStorage(),
  toastMessage: null,

  activeStage: null,
  turnsLeft: 20,
  weather: 'None',
  board: [],
  heroes: [],
  enemies: [],
  teamHp: 1000,
  teamMaxHp: 1000,
  teamShield: 0,
  isBusy: false,
  boardPaused: false,
  comboCount: 0,
  combatLogs: [],
  floatingDamages: [],
  boardEffects: [],
  invalidSwapCoords: [],
  highlightedSkillHeroId: null,
  highlightedCoords: [],
  battleOutcome: 'none',
  ch1MidDialogueTriggered: false,
  activeVfx: '',

  activeDialogue: null,
  dialogueLineIndex: 0,
  lastGachaPulls: [],

  setToast: (msg) => set({ toastMessage: msg }),

  startCampaignStage: (stageId) => {
    const stage = STAGE_MAP[stageId] ?? STAGES[0];
    const { save } = get();
    const { heroes, enemies, teamMaxHp, board } = buildStageBattleState(stage, save);
    const preDlg = DIALOGUES[stage.preBattleDialogueId] ?? null;

    set({
      screen: 'battle',
      activeStage: stage,
      turnsLeft: stage.turnLimit,
      weather: stage.weather,
      board,
      heroes,
      enemies,
      teamHp: teamMaxHp,
      teamMaxHp,
      teamShield: 0,
      isBusy: false,
      boardPaused: Boolean(preDlg),
      comboCount: 0,
      combatLogs: [`Bắt đầu ${stage.name}! Ghép 3 ngọc cùng màu để tấn công.`],
      floatingDamages: [],
      highlightedSkillHeroId: null,
      highlightedCoords: [],
      battleOutcome: 'none',
      ch1MidDialogueTriggered: false,
      activeVfx: '',
      activeDialogue: preDlg,
      dialogueLineIndex: 0,
    });
  },

  enterLobby: () => {
    set({
      screen: 'lobby',
      activeDialogue: null,
      dialogueLineIndex: 0,
      battleOutcome: 'none',
      highlightedSkillHeroId: null,
      highlightedCoords: [],
      isBusy: false,
      boardPaused: false,
    });
  },

  openDialogue: (sceneId) => {
    const dlg = DIALOGUES[sceneId];
    if (!dlg) return;
    set({
      activeDialogue: dlg,
      dialogueLineIndex: 0,
      boardPaused: true,
    });
  },

  advanceDialogue: () => {
    const { activeDialogue, dialogueLineIndex } = get();
    if (!activeDialogue) return;

    const currentLine = activeDialogue.lines[dialogueLineIndex];
    if (currentLine?.choices && currentLine.choices.length > 0) {
      return;
    }

    if (currentLine?.triggerGameplay) {
      get().applyGameplayTrigger(currentLine.triggerGameplay);
      // Quy tắc rẽ nhánh Choice: kết thúc cảnh ngay nếu dòng hiện tại chứa StartStage: hoặc Reward:
      if (
        currentLine.triggerGameplay.startsWith('StartStage:') ||
        currentLine.triggerGameplay.startsWith('Reward:') ||
        currentLine.triggerGameplay.startsWith('UnlockFeature:')
      ) {
        set({ activeDialogue: null, dialogueLineIndex: 0, boardPaused: false });
        return;
      }
    }

    const nextIdx = dialogueLineIndex + 1;
    if (nextIdx >= activeDialogue.lines.length) {
      set({ activeDialogue: null, dialogueLineIndex: 0, boardPaused: false });
    } else {
      set({ dialogueLineIndex: nextIdx });
    }
  },

  selectDialogueChoice: (choiceIndex) => {
    const { activeDialogue, dialogueLineIndex, save } = get();
    if (!activeDialogue) return;
    const line = activeDialogue.lines[dialogueLineIndex];
    const choice = line?.choices?.[choiceIndex];
    if (!choice) return;

    soundSynth.playClick();

    let nextSave = save;
    if (choice.affinityHeroId && choice.affinityDelta) {
      const heroInst = save.heroes[choice.affinityHeroId];
      if (heroInst) {
        nextSave = {
          ...save,
          heroes: {
            ...save.heroes,
            [choice.affinityHeroId]: {
              ...heroInst,
              affinity: heroInst.affinity + choice.affinityDelta,
            },
          },
        };
        persistSave(nextSave);
        const heroName = HERO_MAP[choice.affinityHeroId]?.name ?? choice.affinityHeroId;
        set({
          save: nextSave,
          toastMessage: `❤️ Hảo cảm ${heroName} +${choice.affinityDelta}!`,
        });
      }
    }

    const targetIdx = choice.nextLineIndex !== undefined ? choice.nextLineIndex : dialogueLineIndex + 1;
    if (targetIdx >= activeDialogue.lines.length) {
      set({ activeDialogue: null, dialogueLineIndex: 0, boardPaused: false });
    } else {
      set({ dialogueLineIndex: targetIdx });
    }
  },

  applyGameplayTrigger: (trigger) => {
    if (!trigger) return;
    const state = get();

    if (trigger.startsWith('StartStage:')) {
      set({ boardPaused: false });
      return;
    }

    if (trigger === 'PauseBoard') {
      set({ boardPaused: true });
      return;
    }

    if (trigger === 'ResumeBoard') {
      set({ boardPaused: false });
      return;
    }

    if (trigger.startsWith('HighlightSkillButton:')) {
      const heroId = trigger.split(':')[1];
      set({ highlightedSkillHeroId: heroId, boardPaused: false });
      return;
    }

    if (trigger === 'HighlightCountdownTiles') {
      const coords: Coord[] = [];
      state.board.forEach((row) =>
        row.forEach((tile) => {
          if (tile.obstacle === 'CountdownBarrel') coords.push({ row: tile.row, col: tile.col });
        })
      );
      set({ highlightedCoords: coords });
      return;
    }

    if (trigger === 'BossAction:Lock4Tiles_CrackedEarth') {
      const locked = applyObstacleToRandomTiles(state.board, 'CrackedEarth', 4, 1);
      set({
        board: locked.board,
        activeVfx: 'ScreenShake',
        combatLogs: [...state.combatLogs.slice(-4), `💥 Boss Lữ Bố khóa ${locked.applied} ô bằng Đất Nứt!`],
      });
      return;
    }

    if (trigger.startsWith('Reward:UnlockHero:')) {
      const heroId = trigger.split(':')[2];
      const data = HERO_MAP[heroId];
      if (!data) return;

      const curSave = get().save;
      const existing = curSave.heroes[heroId];
      const nextHeroes = { ...curSave.heroes };
      const nextTeam = [...curSave.teamIds];
      let msg = '';

      if (existing) {
        nextHeroes[heroId] = { ...existing, shards: existing.shards + 20 };
        msg = `🎁 Nhận thêm +20 Mảnh Tướng ${data.name}!`;
      } else {
        nextHeroes[heroId] = {
          heroId,
          level: 1,
          stars: data.baseRarity,
          shards: 0,
          selectedBranchId: null,
          affinity: 0,
        };
        if (nextTeam.length < 3) nextTeam.push(heroId);
        msg = `🎉 Chiêu mộ thành công danh tướng ${data.name} (${data.baseRarity}★)!`;
      }

      const nextSave: SaveStateData = {
        ...curSave,
        heroes: nextHeroes,
        teamIds: nextTeam,
      };
      persistSave(nextSave);
      set({ save: nextSave, toastMessage: msg });
      return;
    }

    if (trigger.startsWith('UnlockFeature:')) {
      const feat = trigger.split(':')[1];
      const curSave = get().save;
      if (!curSave.unlockedFeatures.includes(feat)) {
        const nextSave: SaveStateData = {
          ...curSave,
          unlockedFeatures: [...curSave.unlockedFeatures, feat],
        };
        persistSave(nextSave);
        set({ save: nextSave, toastMessage: `✨ Đã mở khóa tính năng: ${feat}!` });
      }
    }
  },

  attemptSwap: async (a, b) => {
    const state = get();
    if (state.isBusy || state.boardPaused || state.battleOutcome !== 'none') return;
    if (!canSwap(state.board, a, b)) return;

    const originalBoard = state.board;
    const result = swapAndResolve(originalBoard, a, b);

    // Phase 1: Deliberate visible tile swap glide (both tiles smoothly exchange slots!)
    soundSynth.playSwap();
    set({
      isBusy: true,
      board: swapTilesVisual(originalBoard, a, b),
      highlightedCoords: [],
      comboCount: 0,
      boardEffects: [],
      activeVfx: '',
    });
    await sleep(230);

    // Invalid swap: smoothly glide both tiles BACK and trigger immediate enemy counter-attack!
    if (!result.valid) {
      soundSynth.playInvalidSwap();
      set({ board: originalBoard, invalidSwapCoords: [a, b] });
      await sleep(240);

      const cur = get();
      const counter = executeSingleEnemyStrike(
        null,
        cur.heroes,
        cur.enemies,
        cur.teamShield,
        'counter'
      );
      if (counter.teamHp < cur.teamHp) {
        soundSynth.playHit();
      }

      const defeated = counter.teamHp <= 0;
      set((prev) => ({
        heroes: counter.heroes,
        enemies: counter.enemies,
        teamHp: counter.teamHp,
        teamShield: counter.teamShield,
        floatingDamages: counter.floatingDamages,
        combatLogs: [...prev.combatLogs, ...counter.logs].slice(-5),
        activeVfx: counter.floatingDamages.length > 0 ? 'ScreenShake' : '',
        invalidSwapCoords: [],
        isBusy: false,
        battleOutcome: defeated ? 'defeat' : prev.battleOutcome,
        boardPaused: defeated ? true : prev.boardPaused,
      }));
      if (counter.floatingDamages.length > 0) {
        await sleep(320);
        set({ activeVfx: '' });
      }
      return;
    }

    const nextTurnsLeft = Math.max(0, state.turnsLeft - 1);
    set({ turnsLeft: nextTurnsLeft });

    let curHeroes = state.heroes;
    let curEnemies = state.enemies;
    let curTeamHp = state.teamHp;
    let curShield = state.teamShield;
    let maxCombo = 0;
    let triggeredCh1Mid = state.ch1MidDialogueTriggered;
    let pendingMidDialogue: string | null = null;

    for (const step of result.steps) {
      maxCombo = Math.max(maxCombo, step.comboStep);
      const specials = [...step.triggeredSpecials, ...step.spawnedSpecials];
      let kind: CandyBurstKind = 'normal';
      if (result.wasSpecialCombo && step.comboStep === 1) kind = 'megaCombo';
      else if (specials.includes('Rainbow') || step.largestGroupSize >= 5) kind = 'rainbow';
      else if (specials.includes('Bomb3x3')) kind = 'bomb';
      else if (specials.includes('LineH')) kind = 'lineH';
      else if (specials.includes('LineV')) kind = 'lineV';
      else if (step.clearedCells.length >= 4) kind = 'lineH';

      const tier: 3 | 4 | 5 =
        kind === 'megaCombo' || kind === 'rainbow' || kind === 'bomb' || step.clearedCells.length >= 6
          ? 5
          : kind === 'lineH' || kind === 'lineV' || step.clearedCells.length >= 4
          ? 4
          : 3;

      soundSynth.playMatchTier(step.comboStep, tier);

      const primaryElement =
        (Object.entries(step.clearedByElement).sort((x, y) => (y[1] ?? 0) - (x[1] ?? 0))[0]?.[0] as
          | import('../core/types').ElementType
          | undefined) ?? 'Fire';

      const originCell =
        step.comboStep === 1
          ? b
          : step.clearedCells[Math.floor(step.clearedCells.length / 2)] ?? { row: 3, col: 3 };

      const burst: BoardBurstEffect = {
        id: `burst_${Date.now()}_${step.comboStep}_${Math.random()}`,
        tier,
        kind,
        originCell,
        cells: step.clearedCells,
        element: primaryElement,
        isSpecialCombo: result.wasSpecialCombo && step.comboStep === 1,
        comboStep: step.comboStep,
      };

      const combat = resolveMatchCombat(
        step,
        curHeroes,
        curEnemies,
        curShield,
        state.weather,
        result.wasSpecialCombo && step.comboStep === 1
      );

      curHeroes = combat.heroes;
      curEnemies = combat.enemies;
      curTeamHp = combat.teamHp;
      curShield = combat.teamShield;

      if (
        !triggeredCh1Mid &&
        state.activeStage?.chapter === 1 &&
        combat.newlyFullManaHeroIds.includes('trieu_van')
      ) {
        triggeredCh1Mid = true;
        pendingMidDialogue = state.activeStage.midBattleDialogueId;
      }

      if (combat.bossHalfHpTriggeredIds.length > 0 && state.activeStage?.midBattleDialogueId) {
        pendingMidDialogue = state.activeStage.midBattleDialogueId;
      }

      // Phase 2: Pop matched tiles (pre-gravity) + fire Candy Crush explosion VFX!
      set((prev) => ({
        board: step.preGravitySnapshot,
        heroes: curHeroes,
        enemies: curEnemies,
        teamHp: curTeamHp,
        teamShield: curShield,
        comboCount: step.comboStep,
        floatingDamages: combat.floatingDamages,
        boardEffects: [burst],
        activeVfx: tier === 5 || combat.wasAoe ? 'ScreenShake' : '',
        combatLogs: [...prev.combatLogs, ...combat.logs].slice(-5),
        ch1MidDialogueTriggered: triggeredCh1Mid,
      }));

      await sleep(tier === 5 ? 360 : tier === 4 ? 290 : 210);

      // Phase 3: Gravity drop & new gems cascade smoothly down!
      set({ board: step.boardSnapshot });
      await sleep(270);
    }

    set({ boardEffects: [], activeVfx: '' });

    if (result.shuffledAfter) {
      set((prev) => ({
        board: result.finalBoard,
        combatLogs: [...prev.combatLogs, '🔄 Không còn nước đi — tự động xáo lại bàn cờ!'].slice(-5),
      }));
    } else {
      set({ board: result.finalBoard });
    }

    // Check victory right after player cascades
    const allDead = curEnemies.every((e) => e.currentHp <= 0);
    if (allDead) {
      handleVictory(get, set);
      return;
    }

    // If a mid-battle dialogue triggered (e.g. Trieu Van full mana or Lu Bo <= 50% HP), show it now!
    if (pendingMidDialogue && DIALOGUES[pendingMidDialogue]) {
      set({
        isBusy: false,
        comboCount: 0,
        floatingDamages: [],
        activeDialogue: DIALOGUES[pendingMidDialogue],
        dialogueLineIndex: 0,
        boardPaused: true,
      });
      return;
    }

    // Enemy Turn
    await sleep(220);
    const enemyRes = executeEnemyTurn(
      get().board,
      curHeroes,
      curEnemies,
      curShield,
      get().weather,
      maxCombo
    );

    if (enemyRes.teamHp < curTeamHp) {
      soundSynth.playHit();
    }

    set((prev) => ({
      board: enemyRes.board,
      heroes: enemyRes.heroes,
      enemies: enemyRes.enemies,
      teamHp: enemyRes.teamHp,
      teamShield: enemyRes.teamShield,
      weather: enemyRes.weather,
      floatingDamages: enemyRes.floatingDamages,
      combatLogs: [...prev.combatLogs, ...enemyRes.logs].slice(-5),
      comboCount: 0,
      isBusy: false,
    }));

    if (enemyRes.enemies.every((e) => e.currentHp <= 0)) {
      handleVictory(get, set);
    } else if (enemyRes.teamHp <= 0 || nextTurnsLeft <= 0) {
      set({
        battleOutcome: 'defeat',
        boardPaused: true,
        combatLogs: [
          ...get().combatLogs,
          nextTurnsLeft <= 0 ? '⏳ Hết lượt xuất chiến! Thất bại!' : '💀 Toàn bộ 3 tướng đã gục ngã!',
        ].slice(-5),
      });
    }
  },

  castHeroSkill: (heroId) => {
    const state = get();
    if (state.isBusy || state.boardPaused || state.battleOutcome !== 'none') return;

    const hero = state.heroes.find((h) => h.heroId === heroId);
    if (!hero || hero.currentHp <= 0) {
      set({ toastMessage: `${hero?.data.name ?? 'Tướng'} đã gục ngã!` });
      return;
    }
    if (hero.currentMana < hero.maxMana) {
      set({ toastMessage: `${hero.data.name} chưa đủ Nộ Khí!` });
      return;
    }

    soundSynth.playSkill();
    const res = executeHeroSkill(
      heroId,
      state.board,
      state.heroes,
      state.enemies,
      state.weather
    );

    set((prev) => ({
      board: res.board,
      heroes: res.heroes,
      enemies: res.enemies,
      teamHp: res.teamHp,
      highlightedSkillHeroId: prev.highlightedSkillHeroId === heroId ? null : prev.highlightedSkillHeroId,
      floatingDamages: res.floatingDamages,
      combatLogs: [...prev.combatLogs, ...res.logs].slice(-5),
    }));

    if (res.enemies.every((e) => e.currentHp <= 0)) {
      handleVictory(get, set);
      return;
    }

    if (res.bossHalfHpTriggeredIds.length > 0 && state.activeStage?.midBattleDialogueId) {
      const dlg = DIALOGUES[state.activeStage.midBattleDialogueId];
      if (dlg) {
        set({ activeDialogue: dlg, dialogueLineIndex: 0, boardPaused: true });
      }
    }
  },

  tickRealTimeEnemies: (deltaSec) => {
    const state = get();
    if (
      state.screen !== 'battle' ||
      state.isBusy ||
      state.boardPaused ||
      state.activeDialogue !== null ||
      state.battleOutcome !== 'none'
    ) {
      return;
    }

    let readyHeroId: string | null = null;
    const nextHeroes = state.heroes.map((h) => {
      if (h.currentHp <= 0) return h;
      const nextAtb = Math.min(100, h.atbProgress + h.atbSpeed * deltaSec);
      if (nextAtb >= 100 && !readyHeroId) {
        readyHeroId = h.heroId;
      }
      return { ...h, atbProgress: nextAtb };
    });

    let readyEnemyId: string | null = null;
    const nextEnemies = state.enemies.map((e) => {
      if (e.currentHp <= 0 || e.charmTurns > 0) return e;
      const nextAtb = Math.min(100, e.atbProgress + e.atbSpeed * deltaSec);
      if (nextAtb >= 100 && !readyEnemyId) {
        readyEnemyId = e.config.id;
      }
      return { ...e, atbProgress: nextAtb };
    });

    // Ưu tiên tướng phe ta tốc kích nếu đầy ATB trước hoặc cùng lúc
    if (readyHeroId) {
      const heroStrike = executeSingleHeroQuickStrike(
        readyHeroId,
        nextHeroes,
        nextEnemies,
        state.weather
      );
      soundSynth.playSwap();
      set((prev) => ({
        heroes: heroStrike.heroes,
        enemies: heroStrike.enemies,
        floatingDamages: heroStrike.floatingDamages,
        combatLogs: [...prev.combatLogs, ...heroStrike.logs].slice(-5),
      }));

      if (heroStrike.enemies.every((e) => e.currentHp <= 0)) {
        handleVictory(get, set);
      }
      return;
    }

    if (!readyEnemyId) {
      set({ heroes: nextHeroes, enemies: nextEnemies });
      return;
    }

    const strike = executeSingleEnemyStrike(
      readyEnemyId,
      nextHeroes,
      nextEnemies,
      state.teamShield,
      'realtime'
    );
    if (strike.teamHp < state.teamHp) {
      soundSynth.playHit();
    }

    const defeated = strike.teamHp <= 0;
    set((prev) => ({
      heroes: strike.heroes,
      enemies: strike.enemies,
      teamHp: strike.teamHp,
      teamShield: strike.teamShield,
      floatingDamages: strike.floatingDamages,
      combatLogs: [...prev.combatLogs, ...strike.logs].slice(-5),
      activeVfx: 'ScreenShake',
      battleOutcome: defeated ? 'defeat' : prev.battleOutcome,
      boardPaused: defeated ? true : prev.boardPaused,
    }));

    setTimeout(() => {
      if (get().activeVfx === 'ScreenShake') {
        set({ activeVfx: '' });
      }
    }, 320);
  },

  doLevelUp: (heroId, levels = 1) => {
    const res = levelUpHero(get().save, heroId, levels);
    if (!res.ok) {
      set({ toastMessage: res.reason ?? 'Không thể nâng cấp.' });
      return;
    }
    soundSynth.playClick();
    persistSave(res.next);
    set({ save: res.next, toastMessage: `⬆️ Đã nâng cấp ${HERO_MAP[heroId]?.name ?? heroId} lên Lv.${res.next.heroes[heroId].level}!` });
  },

  doStarUp: (heroId) => {
    const res = starUpHero(get().save, heroId);
    if (!res.ok) {
      set({ toastMessage: res.reason ?? 'Không thể lên sao.' });
      return;
    }
    soundSynth.playSkill();
    persistSave(res.next);
    const stars = res.next.heroes[heroId].stars;
    const bonusNote = stars === 4 ? ' (Giảm 2 Nộ Khí tối đa!)' : '';
    set({ save: res.next, toastMessage: `⭐ ${HERO_MAP[heroId]?.name ?? heroId} đột phá ${stars}★${bonusNote}` });
  },

  doPromoteClass: (heroId, branchId) => {
    const res = promoteHeroClass(get().save, heroId, branchId);
    if (!res.ok) {
      set({ toastMessage: res.reason ?? 'Chưa đủ điều kiện Chuyển Chức.' });
      return;
    }
    soundSynth.playVictory();
    persistSave(res.next);
    const branch = HERO_MAP[heroId]?.classBranches.find((b) => b.id === branchId);
    set({ save: res.next, toastMessage: `👑 Chuyển Chức thành công: ${branch?.name ?? branchId}!` });
  },

  doRecruit: (pullCount) => {
    const res = recruitHeroes(get().save, pullCount);
    if (!res.ok) {
      set({ toastMessage: res.reason ?? 'Không đủ Chiêu Hiền Lệnh.' });
      return;
    }
    soundSynth.playSkill();
    persistSave(res.next);
    set({
      save: res.next,
      lastGachaPulls: res.pulls,
      toastMessage: `🎴 Điểm Tướng Đài x${pullCount} hoàn tất!`,
    });
  },

  toggleTeamMember: (heroId) => {
    const cur = get().save;
    if (!cur.heroes[heroId]) {
      set({ toastMessage: 'Bạn chưa chiêu mộ danh tướng này!' });
      return;
    }

    const inTeam = cur.teamIds.includes(heroId);
    let nextTeam: string[];
    if (inTeam) {
      if (cur.teamIds.length <= 1) {
        set({ toastMessage: 'Đội hình phải có ít nhất 1 danh tướng!' });
        return;
      }
      nextTeam = cur.teamIds.filter((id) => id !== heroId);
    } else {
      if (cur.teamIds.length >= 3) {
        set({ toastMessage: 'Đội hình 3v3 đã đủ 3 tướng — hãy bỏ bớt 1 tướng trước!' });
        return;
      }
      nextTeam = [...cur.teamIds, heroId];
    }

    const nextSave: SaveStateData = { ...cur, teamIds: nextTeam };
    persistSave(nextSave);
    set({
      save: nextSave,
      toastMessage: inTeam
        ? `Đã rút ${HERO_MAP[heroId]?.name ?? heroId} khỏi đội hình.`
        : `⚔️ Đã đưa ${HERO_MAP[heroId]?.name ?? heroId} vào đội hình xuất chiến!`,
    });
  },

  doGrantTestResources: () => {
    const next = grantTestResources(get().save);
    persistSave(next);
    soundSynth.playVictory();
    set({
      save: next,
      toastMessage: '🎁 Đã tặng tài nguyên test (Vàng, Sách, Ngọc, Binh Phù, Chiêu Hiền Lệnh, Mảnh Tướng & mở đủ 5 Chương)!',
    });
  },

  toggleSound: () => {
    const cur = get().save;
    const next = { ...cur, soundEnabled: !cur.soundEnabled };
    soundSynth.enabled = next.soundEnabled;
    persistSave(next);
    set({ save: next });
  },

  resetSaveData: () => {
    const fresh = createDefaultSaveState();
    persistSave(fresh);
    set({ save: fresh, screen: 'lobby', lastGachaPulls: [], toastMessage: '🔄 Đã đặt lại dữ liệu lưu mới!' });
  },
}));

function handleVictory(
  get: () => GameStoreState,
  set: (partial: Partial<GameStoreState>) => void
) {
  soundSynth.playVictory();
  const { activeStage, save } = get();
  let nextSave = save;

  if (activeStage) {
    const cleared = save.clearedStageIds.includes(activeStage.id)
      ? save.clearedStageIds
      : [...save.clearedStageIds, activeStage.id];

    const unlockedFeat =
      activeStage.unlockFeature && !save.unlockedFeatures.includes(activeStage.unlockFeature)
        ? [...save.unlockedFeatures, activeStage.unlockFeature]
        : save.unlockedFeatures;

    nextSave = {
      ...save,
      highestUnlockedChapter: Math.min(5, Math.max(save.highestUnlockedChapter, activeStage.chapter + 1)),
      clearedStageIds: cleared,
      unlockedFeatures: unlockedFeat,
      resources: {
        ...save.resources,
        gold: save.resources.gold + 1500,
        strategyBooks: save.resources.strategyBooks + 12,
        breakthroughGems: save.resources.breakthroughGems + 8,
        recruitScrolls: save.resources.recruitScrolls + 2,
      },
    };
    persistSave(nextSave);
  }

  const postDlg = activeStage ? DIALOGUES[activeStage.postBattleDialogueId] ?? null : null;
  set({
    save: nextSave,
    isBusy: false,
    comboCount: 0,
    battleOutcome: 'victory',
    boardPaused: true,
    activeDialogue: postDlg,
    dialogueLineIndex: 0,
  });
}
