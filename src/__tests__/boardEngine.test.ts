import { describe, expect, it } from 'vitest';
import {
  BOARD_SIZE,
  applyGravityAndRefill,
  canSwap,
  createInitialBoard,
  findMatches,
  hasValidMoves,
  shuffleBoard,
  swapAndResolve,
  tickCountdownBarrels,
} from '../core/boardEngine';
import type { ElementType, TileData } from '../core/types';
import { STAGES } from '../data/stages';

function makeCheckerBoard(): TileData[][] {
  const palette: ElementType[] = ['Fire', 'Wood', 'Water', 'Light', 'Dark', 'Heart'];
  return Array.from({ length: BOARD_SIZE }, (_, row) =>
    Array.from({ length: BOARD_SIZE }, (_, col) => ({
      id: `t_${row}_${col}`,
      row,
      col,
      gem: palette[(row * 2 + col) % palette.length],
      special: 'None',
      obstacle: 'None',
      obstacleHp: 0,
      countdown: 0,
    }))
  );
}

describe('boardEngine', () => {
  it('initializes 7x7 board with no pre-existing matches and at least one valid move', () => {
    for (let i = 0; i < 10; i++) {
      const board = createInitialBoard(STAGES[0]);
      expect(board).toHaveLength(7);
      expect(board[0]).toHaveLength(7);
      expect(findMatches(board)).toHaveLength(0);
      expect(hasValidMoves(board)).toBe(true);
    }
  });

  it('blocks swap on Ice, CrackedEarth, and WoodCrate, but allows Fog and CountdownBarrel', () => {
    const board = makeCheckerBoard();
    expect(canSwap(board, { row: 0, col: 0 }, { row: 0, col: 1 })).toBe(true);

    board[0][0].obstacle = 'Ice';
    expect(canSwap(board, { row: 0, col: 0 }, { row: 0, col: 1 })).toBe(false);

    board[0][0].obstacle = 'CrackedEarth';
    expect(canSwap(board, { row: 0, col: 0 }, { row: 0, col: 1 })).toBe(false);

    board[0][0].obstacle = 'Fog';
    expect(canSwap(board, { row: 0, col: 0 }, { row: 0, col: 1 })).toBe(true);

    board[0][0].obstacle = 'CountdownBarrel';
    expect(canSwap(board, { row: 0, col: 0 }, { row: 0, col: 1 })).toBe(true);
  });

  it('detects match-4 (LineH), L-shape (Bomb3x3), and match-5 (Rainbow)', () => {
    const b4 = makeCheckerBoard();
    for (let c = 1; c <= 4; c++) b4[3][c].gem = 'Water';
    const g4 = findMatches(b4);
    expect(g4).toHaveLength(1);
    expect(g4[0].spawnSpecial).toBe('LineH');

    const bL = makeCheckerBoard();
    bL[2][2].gem = 'Dark';
    bL[2][3].gem = 'Dark';
    bL[2][4].gem = 'Dark';
    bL[3][2].gem = 'Dark';
    bL[4][2].gem = 'Dark';
    const gL = findMatches(bL);
    expect(gL).toHaveLength(1);
    expect(gL[0].spawnSpecial).toBe('Bomb3x3');

    const b5 = makeCheckerBoard();
    for (let c = 0; c < 5; c++) b5[1][c].gem = 'Fire';
    const g5 = findMatches(b5);
    expect(g5).toHaveLength(1);
    expect(g5[0].spawnSpecial).toBe('Rainbow');
  });

  it('resolves special+special Combo Đại Trận Pháp and refills with zero empty gems', () => {
    const board = makeCheckerBoard();
    board[3][3].special = 'LineH';
    board[3][4].special = 'Bomb3x3';

    const res = swapAndResolve(board, { row: 3, col: 3 }, { row: 3, col: 4 });
    expect(res.valid).toBe(true);
    expect(res.wasSpecialCombo).toBe(true);
    expect(res.steps[0].clearedCells.length).toBeGreaterThan(15);

    for (let r = 0; r < BOARD_SIZE; r++) {
      for (let c = 0; c < BOARD_SIZE; c++) {
        expect(res.finalBoard[r][c].gem).not.toBe('None');
      }
    }
  });

  it('breaks adjacent WoodCrate and melts Ice on match', () => {
    const board = makeCheckerBoard();
    // Create swap at (2,0)<->(2,1) forming 3 Water at (2,1),(2,2),(2,3)
    board[2][0].gem = 'Water';
    board[2][1].gem = 'Fire';
    board[2][2].gem = 'Water';
    board[2][3].gem = 'Water';
    board[2][3].obstacle = 'Ice';
    board[2][3].obstacleHp = 1;

    board[1][2].gem = 'None';
    board[1][2].obstacle = 'WoodCrate';
    board[1][2].obstacleHp = 1;

    const res = swapAndResolve(board, { row: 2, col: 0 }, { row: 2, col: 1 });
    expect(res.valid).toBe(true);
    expect(res.steps[0].obstaclesBroken).toBeGreaterThanOrEqual(2);
    expect(res.finalBoard[1][2].obstacle).toBe('None');
    expect(res.finalBoard[2][3].obstacle).toBe('None');
  });

  it('preserves tile id on gravity fall and shuffles deadlock cleanly', () => {
    const board = makeCheckerBoard();
    const topId = board[0][0].id;
    board[6][0].gem = 'None';
    const after = applyGravityAndRefill(board);
    expect(after[1][0].id).toBe(topId);

    const shuffled = shuffleBoard(board);
    expect(hasValidMoves(shuffled)).toBe(true);
  });

  it('ticks and explodes CountdownBarrel', () => {
    const board = makeCheckerBoard();
    board[3][3].obstacle = 'CountdownBarrel';
    board[3][3].countdown = 2;

    const t1 = tickCountdownBarrels(board);
    expect(t1.exploded).toBe(0);
    expect(t1.board[3][3].countdown).toBe(1);

    const t2 = tickCountdownBarrels(t1.board);
    expect(t2.exploded).toBe(1);
    expect(t2.board[3][3].obstacle).toBe('None');
  });
});
