import type {
  Coord,
  ElementType,
  ObstacleType,
  SpecialGemType,
  StageConfig,
  TileData,
} from './types';

export const BOARD_SIZE = 7;

export const SPAWNABLE_ELEMENTS: Exclude<ElementType, 'None'>[] = [
  'Fire',
  'Wood',
  'Water',
  'Light',
  'Dark',
  'Heart',
];

let nextTileId = 1;
export function genTileId(): string {
  return `tile_${nextTileId++}`;
}

export type RngFn = () => number;

export interface MatchGroup {
  element: ElementType;
  cells: Coord[];
  spawnSpecial: SpecialGemType;
  spawnCoord: Coord;
}

export interface MatchStepResult {
  comboStep: number;
  clearedCells: Coord[];
  clearedByElement: Partial<Record<ElementType, number>>;
  clearedByColAndElement: Record<number, Partial<Record<ElementType, number>>>;
  largestGroupSize: number;
  obstaclesBroken: number;
  triggeredSpecials: SpecialGemType[];
  spawnedSpecials: SpecialGemType[];
  preGravitySnapshot: TileData[][];
  boardSnapshot: TileData[][];
}

export interface SwapResolveResult {
  valid: boolean;
  wasSpecialCombo: boolean;
  steps: MatchStepResult[];
  finalBoard: TileData[][];
  shuffledAfter: boolean;
}

export function cloneBoard(board: TileData[][]): TileData[][] {
  return board.map((row) => row.map((cell) => ({ ...cell })));
}

export function isInBounds(row: number, col: number): boolean {
  return row >= 0 && row < BOARD_SIZE && col >= 0 && col < BOARD_SIZE;
}

export function isTileSwappable(tile: TileData): boolean {
  if (tile.gem === 'None') return false;
  if (tile.obstacle === 'Ice' || tile.obstacle === 'CrackedEarth' || tile.obstacle === 'WoodCrate') {
    return false;
  }
  return true;
}

export function isTileMatchable(tile: TileData): boolean {
  if (tile.gem === 'None') return false;
  if (tile.obstacle === 'WoodCrate' || tile.obstacle === 'CrackedEarth') return false;
  return true;
}

export function isGravityBlocked(tile: TileData): boolean {
  return tile.obstacle === 'WoodCrate' || tile.obstacle === 'CrackedEarth' || tile.obstacle === 'Ice';
}

export function canSwap(board: TileData[][], a: Coord, b: Coord): boolean {
  if (!isInBounds(a.row, a.col) || !isInBounds(b.row, b.col)) return false;
  const dist = Math.abs(a.row - b.row) + Math.abs(a.col - b.col);
  if (dist !== 1) return false;
  return isTileSwappable(board[a.row][a.col]) && isTileSwappable(board[b.row][b.col]);
}

function pickNonMatchingElement(board: TileData[][], row: number, col: number, rng: RngFn): ElementType {
  const candidates = SPAWNABLE_ELEMENTS.filter((el) => {
    if (col >= 2 && board[row][col - 1].gem === el && board[row][col - 2].gem === el) return false;
    if (row >= 2 && board[row - 1][col].gem === el && board[row - 2][col].gem === el) return false;
    return true;
  });
  const pool = candidates.length > 0 ? candidates : SPAWNABLE_ELEMENTS;
  return pool[Math.floor(rng() * pool.length)];
}

export function createInitialBoard(stageConfig?: StageConfig | null, rng: RngFn = Math.random): TileData[][] {
  const board: TileData[][] = Array.from({ length: BOARD_SIZE }, (_, row) =>
    Array.from({ length: BOARD_SIZE }, (_, col) => ({
      id: genTileId(),
      row,
      col,
      gem: 'None' as ElementType,
      special: 'None' as SpecialGemType,
      obstacle: 'None' as ObstacleType,
      obstacleHp: 0,
      countdown: 0,
    }))
  );

  for (let r = 0; r < BOARD_SIZE; r++) {
    for (let c = 0; c < BOARD_SIZE; c++) {
      board[r][c].gem = pickNonMatchingElement(board, r, c, rng);
    }
  }

  if (stageConfig?.initialObstacles) {
    for (const obs of stageConfig.initialObstacles) {
      if (!isInBounds(obs.row, obs.col)) continue;
      const tile = board[obs.row][obs.col];
      tile.obstacle = obs.obstacle;
      tile.obstacleHp = Math.max(1, obs.obstacleHp);
      tile.countdown = obs.countdown ?? 0;
      if (obs.obstacle === 'WoodCrate') {
        tile.gem = 'None';
        tile.special = 'None';
      }
    }
  }

  if (!hasValidMoves(board)) {
    return shuffleBoard(board, rng);
  }
  return board;
}

export function findMatches(board: TileData[][], preferredCoords: Coord[] = []): MatchGroup[] {
  const hRuns: Coord[][] = [];
  const vRuns: Coord[][] = [];

  for (let r = 0; r < BOARD_SIZE; r++) {
    let c = 0;
    while (c < BOARD_SIZE) {
      const start = board[r][c];
      if (!isTileMatchable(start)) {
        c++;
        continue;
      }
      let len = 1;
      while (c + len < BOARD_SIZE && isTileMatchable(board[r][c + len]) && board[r][c + len].gem === start.gem) {
        len++;
      }
      if (len >= 3) {
        hRuns.push(Array.from({ length: len }, (_, k) => ({ row: r, col: c + k })));
      }
      c += len;
    }
  }

  for (let c = 0; c < BOARD_SIZE; c++) {
    let r = 0;
    while (r < BOARD_SIZE) {
      const start = board[r][c];
      if (!isTileMatchable(start)) {
        r++;
        continue;
      }
      let len = 1;
      while (r + len < BOARD_SIZE && isTileMatchable(board[r + len][c]) && board[r + len][c].gem === start.gem) {
        len++;
      }
      if (len >= 3) {
        vRuns.push(Array.from({ length: len }, (_, k) => ({ row: r + k, col: c })));
      }
      r += len;
    }
  }

  const usedV = new Array<boolean>(vRuns.length).fill(false);
  const groups: MatchGroup[] = [];

  const pickSpawnCoord = (cells: Coord[]): Coord => {
    for (const pref of preferredCoords) {
      if (cells.some((x) => x.row === pref.row && x.col === pref.col)) return pref;
    }
    return cells[0];
  };

  for (const hRun of hRuns) {
    const elem = board[hRun[0].row][hRun[0].col].gem;
    const keyMap = new Map<string, Coord>();
    hRun.forEach((p) => keyMap.set(`${p.row},${p.col}`, p));
    let intersected = false;

    for (let vi = 0; vi < vRuns.length; vi++) {
      if (usedV[vi]) continue;
      const vRun = vRuns[vi];
      if (board[vRun[0].row][vRun[0].col].gem !== elem) continue;
      if (vRun.some((p) => keyMap.has(`${p.row},${p.col}`))) {
        usedV[vi] = true;
        intersected = true;
        vRun.forEach((p) => keyMap.set(`${p.row},${p.col}`, p));
      }
    }

    const cells = Array.from(keyMap.values());
    let spawnSpecial: SpecialGemType = 'None';
    if (hRun.length >= 5) spawnSpecial = 'Rainbow';
    else if (intersected) spawnSpecial = 'Bomb3x3';
    else if (hRun.length === 4) spawnSpecial = 'LineH';

    groups.push({ element: elem, cells, spawnSpecial, spawnCoord: pickSpawnCoord(cells) });
  }

  for (let vi = 0; vi < vRuns.length; vi++) {
    if (usedV[vi]) continue;
    const vRun = vRuns[vi];
    const elem = board[vRun[0].row][vRun[0].col].gem;
    let spawnSpecial: SpecialGemType = 'None';
    if (vRun.length >= 5) spawnSpecial = 'Rainbow';
    else if (vRun.length === 4) spawnSpecial = 'LineV';

    groups.push({ element: elem, cells: vRun, spawnSpecial, spawnCoord: pickSpawnCoord(vRun) });
  }

  return groups;
}

function swapTilePayloads(a: TileData, b: TileData): void {
  const tmpId = a.id;
  const tmpGem = a.gem;
  const tmpSpec = a.special;
  a.id = b.id;
  a.gem = b.gem;
  a.special = b.special;
  b.id = tmpId;
  b.gem = tmpGem;
  b.special = tmpSpec;
}

export function swapTilesVisual(inputBoard: TileData[][], a: Coord, b: Coord): TileData[][] {
  const next = cloneBoard(inputBoard);
  if (isInBounds(a.row, a.col) && isInBounds(b.row, b.col)) {
    swapTilePayloads(next[a.row][a.col], next[b.row][b.col]);
  }
  return next;
}

function resolveClearQueue(
  board: TileData[][],
  initialCoords: Coord[],
  spawnMap: Map<string, { gem: ElementType; special: SpecialGemType }>,
  comboStep: number,
  largestGroupSize: number
): MatchStepResult {
  const queue: Coord[] = [];
  const seen = new Set<string>();
  const enqueue = (r: number, c: number) => {
    if (!isInBounds(r, c)) return;
    const key = `${r},${c}`;
    if (!seen.has(key)) {
      seen.add(key);
      queue.push({ row: r, col: c });
    }
  };

  initialCoords.forEach((p) => enqueue(p.row, p.col));

  const clearedCells: Coord[] = [];
  const clearedByElement: Partial<Record<ElementType, number>> = {};
  const clearedByColAndElement: Record<number, Partial<Record<ElementType, number>>> = {};
  const triggeredSpecials: SpecialGemType[] = [];
  const spawnedSpecials: SpecialGemType[] = [];
  let obstaclesBroken = 0;

  let safety = 0;
  const maxIter = BOARD_SIZE * BOARD_SIZE * 4;

  while (queue.length > 0 && safety++ < maxIter) {
    const cur = queue.shift()!;
    const tile = board[cur.row][cur.col];

    if (tile.obstacle === 'Ice') {
      tile.obstacleHp -= 1;
      if (tile.obstacleHp <= 0) {
        tile.obstacle = 'None';
        tile.obstacleHp = 0;
        obstaclesBroken++;
      }
      continue;
    }

    if (tile.obstacle === 'Fog' || tile.obstacle === 'CountdownBarrel') {
      tile.obstacle = 'None';
      tile.obstacleHp = 0;
      tile.countdown = 0;
      obstaclesBroken++;
    }

    const elem = tile.gem;
    const spec = tile.special;
    tile.special = 'None';

    if (spec !== 'None') {
      triggeredSpecials.push(spec);
    }

    if (spec === 'LineH') {
      for (let c = 0; c < BOARD_SIZE; c++) enqueue(cur.row, c);
    } else if (spec === 'LineV') {
      for (let r = 0; r < BOARD_SIZE; r++) enqueue(r, cur.col);
    } else if (spec === 'Bomb3x3') {
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          enqueue(cur.row + dr, cur.col + dc);
        }
      }
    } else if (spec === 'Rainbow') {
      for (let r = 0; r < BOARD_SIZE; r++) {
        for (let c = 0; c < BOARD_SIZE; c++) {
          if (board[r][c].gem === elem) enqueue(r, c);
        }
      }
    }

    clearedCells.push(cur);
    if (elem !== 'None') {
      clearedByElement[elem] = (clearedByElement[elem] ?? 0) + 1;
      if (!clearedByColAndElement[cur.col]) clearedByColAndElement[cur.col] = {};
      clearedByColAndElement[cur.col][elem] = (clearedByColAndElement[cur.col][elem] ?? 0) + 1;
    }

    const spawnKey = `${cur.row},${cur.col}`;
    const spawn = spawnMap.get(spawnKey);
    if (spawn) {
      tile.gem = spawn.gem;
      tile.special = spawn.special;
      spawnedSpecials.push(spawn.special);
    } else {
      tile.gem = 'None';
      tile.special = 'None';
    }
  }

  // Damage adjacent WoodCrate & CrackedEarth
  const dirs: Coord[] = [
    { row: -1, col: 0 },
    { row: 1, col: 0 },
    { row: 0, col: -1 },
    { row: 0, col: 1 },
  ];
  const damagedObs = new Set<string>();
  for (const p of initialCoords) {
    for (const d of dirs) {
      const nr = p.row + d.row;
      const nc = p.col + d.col;
      const k = `${nr},${nc}`;
      if (!isInBounds(nr, nc) || damagedObs.has(k)) continue;
      damagedObs.add(k);
      const neighbor = board[nr][nc];
      if (neighbor.obstacle === 'WoodCrate' || neighbor.obstacle === 'CrackedEarth') {
        neighbor.obstacleHp -= 1;
        if (neighbor.obstacleHp <= 0) {
          neighbor.obstacle = 'None';
          neighbor.obstacleHp = 0;
          obstaclesBroken++;
        }
      }
    }
  }

  const snap = cloneBoard(board);
  return {
    comboStep,
    clearedCells,
    clearedByElement,
    clearedByColAndElement,
    largestGroupSize,
    obstaclesBroken,
    triggeredSpecials,
    spawnedSpecials,
    preGravitySnapshot: snap,
    boardSnapshot: snap,
  };
}

export function applyGravityAndRefill(board: TileData[][], rng: RngFn = Math.random): TileData[][] {
  const next = cloneBoard(board);

  for (let c = 0; c < BOARD_SIZE; c++) {
    // Row 0 is top, row BOARD_SIZE - 1 is bottom -> gems fall downward (increasing row)
    let writeRow = BOARD_SIZE - 1;
    for (let r = BOARD_SIZE - 1; r >= 0; r--) {
      const cur = next[r][c];
      if (isGravityBlocked(cur)) {
        writeRow = r - 1;
        continue;
      }

      if (cur.gem !== 'None') {
        while (writeRow > r && isGravityBlocked(next[writeRow][c])) {
          writeRow--;
        }
        if (writeRow !== r && writeRow >= 0) {
          const dest = next[writeRow][c];
          dest.id = cur.id;
          dest.gem = cur.gem;
          dest.special = cur.special;
          cur.gem = 'None';
          cur.special = 'None';
        }
        writeRow--;
      }
    }

    for (let r = BOARD_SIZE - 1; r >= 0; r--) {
      const cell = next[r][c];
      if (isGravityBlocked(cell)) continue;
      if (cell.gem === 'None') {
        cell.id = genTileId();
        cell.gem = SPAWNABLE_ELEMENTS[Math.floor(rng() * SPAWNABLE_ELEMENTS.length)];
        cell.special = 'None';
      }
    }
  }

  return next;
}

export function swapAndResolve(
  inputBoard: TileData[][],
  a: Coord,
  b: Coord,
  rng: RngFn = Math.random
): SwapResolveResult {
  if (!canSwap(inputBoard, a, b)) {
    return { valid: false, wasSpecialCombo: false, steps: [], finalBoard: inputBoard, shuffledAfter: false };
  }

  let board = cloneBoard(inputBoard);
  const tileA = board[a.row][a.col];
  const tileB = board[b.row][b.col];

  const aSpecial = tileA.special !== 'None';
  const bSpecial = tileB.special !== 'None';
  const eitherRainbow = tileA.special === 'Rainbow' || tileB.special === 'Rainbow';

  swapTilePayloads(tileA, tileB);

  const steps: MatchStepResult[] = [];
  let comboStep = 0;
  let wasSpecialCombo = false;

  if ((aSpecial && bSpecial) || eitherRainbow) {
    wasSpecialCombo = true;
    comboStep++;
    const blastCoords: Coord[] = [];

    if (tileA.special === 'Rainbow' && tileB.special === 'Rainbow') {
      for (let r = 0; r < BOARD_SIZE; r++) {
        for (let c = 0; c < BOARD_SIZE; c++) blastCoords.push({ row: r, col: c });
      }
    } else if (eitherRainbow) {
      const other = tileA.special === 'Rainbow' ? tileB : tileA;
      const targetColor = other.gem;
      blastCoords.push(a, b);
      for (let r = 0; r < BOARD_SIZE; r++) {
        for (let c = 0; c < BOARD_SIZE; c++) {
          if (board[r][c].gem === targetColor) blastCoords.push({ row: r, col: c });
        }
      }
    } else {
      // Combo Đại Trận Pháp: 3-row x 3-col cross blast centered at b
      for (let dr = -1; dr <= 1; dr++) {
        for (let c = 0; c < BOARD_SIZE; c++) {
          if (isInBounds(b.row + dr, c)) blastCoords.push({ row: b.row + dr, col: c });
        }
      }
      for (let dc = -1; dc <= 1; dc++) {
        for (let r = 0; r < BOARD_SIZE; r++) {
          if (isInBounds(r, b.col + dc)) blastCoords.push({ row: r, col: b.col + dc });
        }
      }
    }

    tileA.special = 'None';
    tileB.special = 'None';
    const stepRes = resolveClearQueue(board, blastCoords, new Map(), comboStep, 5);
    board = applyGravityAndRefill(board, rng);
    stepRes.boardSnapshot = cloneBoard(board);
    steps.push(stepRes);
  } else {
    const initialMatches = findMatches(board, [b, a]);
    if (initialMatches.length === 0) {
      return { valid: false, wasSpecialCombo: false, steps: [], finalBoard: inputBoard, shuffledAfter: false };
    }
  }

  let safety = 0;
  while (safety++ < 18) {
    const groups = findMatches(board, safety === 1 ? [b, a] : []);
    if (groups.length === 0) break;

    comboStep++;
    const spawnMap = new Map<string, { gem: ElementType; special: SpecialGemType }>();
    const allCells: Coord[] = [];
    let largest = 3;

    for (const g of groups) {
      if (g.cells.length > largest) largest = g.cells.length;
      if (g.spawnSpecial !== 'None') {
        const key = `${g.spawnCoord.row},${g.spawnCoord.col}`;
        if (!spawnMap.has(key)) {
          spawnMap.set(key, { gem: g.element, special: g.spawnSpecial });
        }
      }
      allCells.push(...g.cells);
    }

    const stepRes = resolveClearQueue(board, allCells, spawnMap, comboStep, largest);
    board = applyGravityAndRefill(board, rng);
    stepRes.boardSnapshot = cloneBoard(board);
    steps.push(stepRes);
  }

  let shuffledAfter = false;
  if (!hasValidMoves(board)) {
    board = shuffleBoard(board, rng);
    shuffledAfter = true;
  }

  return { valid: true, wasSpecialCombo, steps, finalBoard: board, shuffledAfter };
}

export function hasValidMoves(board: TileData[][]): boolean {
  const testBoard = cloneBoard(board);
  for (let r = 0; r < BOARD_SIZE; r++) {
    for (let c = 0; c < BOARD_SIZE; c++) {
      const cur = testBoard[r][c];
      if (!isTileSwappable(cur)) continue;

      const neighbors: Coord[] = [
        { row: r, col: c + 1 },
        { row: r + 1, col: c },
      ];
      for (const n of neighbors) {
        if (!isInBounds(n.row, n.col)) continue;
        const other = testBoard[n.row][n.col];
        if (!isTileSwappable(other)) continue;

        if (
          cur.special === 'Rainbow' ||
          other.special === 'Rainbow' ||
          (cur.special !== 'None' && other.special !== 'None')
        ) {
          return true;
        }

        swapTilePayloads(cur, other);
        const matched = findMatches(testBoard).length > 0;
        swapTilePayloads(cur, other);
        if (matched) return true;
      }
    }
  }
  return false;
}

export function shuffleBoard(inputBoard: TileData[][], rng: RngFn = Math.random): TileData[][] {
  const board = cloneBoard(inputBoard);
  const swappable: TileData[] = [];
  for (let r = 0; r < BOARD_SIZE; r++) {
    for (let c = 0; c < BOARD_SIZE; c++) {
      if (isTileSwappable(board[r][c])) swappable.push(board[r][c]);
    }
  }

  for (let attempt = 0; attempt < 25; attempt++) {
    for (let i = swappable.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      const tmp = swappable[i].gem;
      swappable[i].gem = swappable[j].gem;
      swappable[j].gem = tmp;
    }
    if (findMatches(board).length === 0 && hasValidMoves(board)) {
      return board;
    }
  }

  for (let r = 0; r < BOARD_SIZE; r++) {
    for (let c = 0; c < BOARD_SIZE; c++) {
      if (isTileSwappable(board[r][c])) {
        board[r][c].gem = pickNonMatchingElement(board, r, c, rng);
      }
    }
  }
  return board;
}

export function convertRandomGems(
  inputBoard: TileData[][],
  targetElement: ElementType,
  count: number,
  rng: RngFn = Math.random
): { board: TileData[][]; converted: number } {
  const board = cloneBoard(inputBoard);
  const pool: TileData[] = [];
  for (let r = 0; r < BOARD_SIZE; r++) {
    for (let c = 0; c < BOARD_SIZE; c++) {
      const t = board[r][c];
      if (isTileSwappable(t) && t.gem !== targetElement) pool.push(t);
    }
  }

  let converted = 0;
  while (converted < count && pool.length > 0) {
    const idx = Math.floor(rng() * pool.length);
    pool[idx].gem = targetElement;
    pool.splice(idx, 1);
    converted++;
  }
  return { board, converted };
}

export function clearObstacleType(
  inputBoard: TileData[][],
  obstacle: ObstacleType
): { board: TileData[][]; cleared: number } {
  const board = cloneBoard(inputBoard);
  let cleared = 0;
  for (let r = 0; r < BOARD_SIZE; r++) {
    for (let c = 0; c < BOARD_SIZE; c++) {
      if (board[r][c].obstacle === obstacle) {
        board[r][c].obstacle = 'None';
        board[r][c].obstacleHp = 0;
        cleared++;
      }
    }
  }
  return { board, cleared };
}

export function shuffleAndCreateCombo4(
  inputBoard: TileData[][],
  element: ElementType,
  rng: RngFn = Math.random
): TileData[][] {
  const board = shuffleBoard(inputBoard, rng);
  const row = 3;
  // Arrange [X, X, _, X] and put X below the gap so player has an instant 4-in-a-row swap
  for (const col of [1, 2, 4]) {
    if (isTileSwappable(board[row][col])) board[row][col].gem = element;
  }
  if (isTileSwappable(board[row + 1][3])) board[row + 1][3].gem = element;
  return board;
}

export function detonateElementGems(
  inputBoard: TileData[][],
  element: ElementType,
  rng: RngFn = Math.random
): { board: TileData[][]; step: MatchStepResult } {
  let board = cloneBoard(inputBoard);
  const targets: Coord[] = [];
  for (let r = 0; r < BOARD_SIZE; r++) {
    for (let c = 0; c < BOARD_SIZE; c++) {
      if (isTileMatchable(board[r][c]) && board[r][c].gem === element) {
        targets.push({ row: r, col: c });
      }
    }
  }
  const step = resolveClearQueue(board, targets, new Map(), 1, Math.max(3, targets.length));
  board = applyGravityAndRefill(board, rng);
  step.boardSnapshot = cloneBoard(board);
  return { board, step };
}

export function spawnSpecialGem(
  inputBoard: TileData[][],
  special: SpecialGemType,
  element: ElementType,
  rng: RngFn = Math.random
): TileData[][] {
  const board = cloneBoard(inputBoard);
  const pool: TileData[] = [];
  for (let r = 0; r < BOARD_SIZE; r++) {
    for (let c = 0; c < BOARD_SIZE; c++) {
      if (isTileSwappable(board[r][c]) && board[r][c].special === 'None') pool.push(board[r][c]);
    }
  }
  if (pool.length > 0) {
    const picked = pool[Math.floor(rng() * pool.length)];
    picked.gem = element;
    picked.special = special;
  }
  return board;
}

export function applyObstacleToRandomTiles(
  inputBoard: TileData[][],
  obstacle: ObstacleType,
  count: number,
  hp = 1,
  countdown = 0,
  rng: RngFn = Math.random
): { board: TileData[][]; applied: number } {
  const board = cloneBoard(inputBoard);
  const pool: TileData[] = [];
  for (let r = 0; r < BOARD_SIZE; r++) {
    for (let c = 0; c < BOARD_SIZE; c++) {
      if (board[r][c].obstacle === 'None' && board[r][c].gem !== 'None') pool.push(board[r][c]);
    }
  }

  let applied = 0;
  while (applied < count && pool.length > 0) {
    const idx = Math.floor(rng() * pool.length);
    pool[idx].obstacle = obstacle;
    pool[idx].obstacleHp = Math.max(1, hp);
    pool[idx].countdown = countdown;
    pool.splice(idx, 1);
    applied++;
  }
  return { board, applied };
}

export function tickCountdownBarrels(inputBoard: TileData[][]): { board: TileData[][]; exploded: number } {
  const board = cloneBoard(inputBoard);
  let exploded = 0;
  for (let r = 0; r < BOARD_SIZE; r++) {
    for (let c = 0; c < BOARD_SIZE; c++) {
      const t = board[r][c];
      if (t.obstacle === 'CountdownBarrel') {
        t.countdown -= 1;
        if (t.countdown <= 0) {
          exploded++;
          t.obstacle = 'None';
          t.obstacleHp = 0;
          t.countdown = 0;
        }
      }
    }
  }
  return { board, exploded };
}
