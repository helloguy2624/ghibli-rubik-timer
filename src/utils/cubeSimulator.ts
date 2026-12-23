// Exact WCA-oriented NxN Cube Sticker State Simulator (2x2, 3x3, 4x4, 5x5)
// Standard WCA Orientation: White on U (Top), Green on F (Front), Red on R, Orange on L, Yellow on D, Blue on B

export type FaceName = 'U' | 'R' | 'F' | 'D' | 'L' | 'B';

export type CubeState = Record<FaceName, FaceName[]>;

export function createSolvedCube(n: number): CubeState {
  const faces: FaceName[] = ['U', 'R', 'F', 'D', 'L', 'B'];
  const state = {} as CubeState;
  for (const f of faces) {
    state[f] = Array(n * n).fill(f);
  }
  return state;
}

function rotateFaceCW(arr: FaceName[], n: number): FaceName[] {
  const res = Array<FaceName>(n * n);
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      res[c * n + (n - 1 - r)] = arr[r * n + c];
    }
  }
  return res;
}

function getRow(face: FaceName[], n: number, r: number): FaceName[] {
  return face.slice(r * n, (r + 1) * n);
}

function setRow(face: FaceName[], n: number, r: number, vals: FaceName[]) {
  for (let c = 0; c < n; c++) face[r * n + c] = vals[c];
}

function getCol(face: FaceName[], n: number, c: number): FaceName[] {
  const out: FaceName[] = [];
  for (let r = 0; r < n; r++) out.push(face[r * n + c]);
  return out;
}

function setCol(face: FaceName[], n: number, c: number, vals: FaceName[]) {
  for (let r = 0; r < n; r++) face[r * n + c] = vals[r];
}

function applySingleLayerMove(state: CubeState, n: number, baseFace: FaceName, wideDepth: number) {
  // Rotate the outer face clockwise
  state[baseFace] = rotateFaceCW(state[baseFace], n);

  for (let d = 0; d < wideDepth; d++) {
    if (baseFace === 'U') {
      const f = getRow(state.F, n, d);
      const l = getRow(state.L, n, d);
      const b = getRow(state.B, n, d);
      const r = getRow(state.R, n, d);
      setRow(state.F, n, d, r);
      setRow(state.L, n, d, f);
      setRow(state.B, n, d, l);
      setRow(state.R, n, d, b);
    } else if (baseFace === 'D') {
      const row = n - 1 - d;
      const f = getRow(state.F, n, row);
      const r = getRow(state.R, n, row);
      const b = getRow(state.B, n, row);
      const l = getRow(state.L, n, row);
      setRow(state.F, n, row, l);
      setRow(state.R, n, row, f);
      setRow(state.B, n, row, r);
      setRow(state.L, n, row, b);
    } else if (baseFace === 'R') {
      const col = n - 1 - d;
      const bCol = d;
      const u = getCol(state.U, n, col);
      const b = getCol(state.B, n, bCol);
      const dCol = getCol(state.D, n, col);
      const f = getCol(state.F, n, col);
      setCol(state.U, n, col, f);
      setCol(state.B, n, bCol, [...u].reverse());
      setCol(state.D, n, col, [...b].reverse());
      setCol(state.F, n, col, dCol);
    } else if (baseFace === 'L') {
      const col = d;
      const bCol = n - 1 - d;
      const u = getCol(state.U, n, col);
      const f = getCol(state.F, n, col);
      const dCol = getCol(state.D, n, col);
      const b = getCol(state.B, n, bCol);
      setCol(state.U, n, col, [...b].reverse());
      setCol(state.F, n, col, u);
      setCol(state.D, n, col, f);
      setCol(state.B, n, bCol, [...dCol].reverse());
    } else if (baseFace === 'F') {
      const u = getRow(state.U, n, n - 1 - d);
      const r = getCol(state.R, n, d);
      const dRow = getRow(state.D, n, d);
      const l = getCol(state.L, n, n - 1 - d);
      setRow(state.U, n, n - 1 - d, [...l].reverse());
      setCol(state.R, n, d, u);
      setRow(state.D, n, d, [...r].reverse());
      setCol(state.L, n, n - 1 - d, dRow);
    } else if (baseFace === 'B') {
      const u = getRow(state.U, n, d);
      const l = getCol(state.L, n, d);
      const dRow = getRow(state.D, n, n - 1 - d);
      const r = getCol(state.R, n, n - 1 - d);
      setRow(state.U, n, d, r);
      setCol(state.L, n, d, [...u].reverse());
      setRow(state.D, n, n - 1 - d, l);
      setCol(state.R, n, n - 1 - d, [...dRow].reverse());
    }
  }
}

function applyMiddleSlice(state: CubeState, slice: 'M' | 'E' | 'S') {
  if (slice === 'M') {
    const u = getCol(state.U, 3, 1);
    const f = getCol(state.F, 3, 1);
    const d = getCol(state.D, 3, 1);
    const b = getCol(state.B, 3, 1);
    setCol(state.U, 3, 1, [...b].reverse());
    setCol(state.F, 3, 1, u);
    setCol(state.D, 3, 1, f);
    setCol(state.B, 3, 1, [...d].reverse());
  } else if (slice === 'E') {
    // Follows D direction
    const f = getRow(state.F, 3, 1);
    const r = getRow(state.R, 3, 1);
    const b = getRow(state.B, 3, 1);
    const l = getRow(state.L, 3, 1);
    setRow(state.F, 3, 1, l);
    setRow(state.R, 3, 1, f);
    setRow(state.B, 3, 1, r);
    setRow(state.L, 3, 1, b);
  } else {
    // S follows F direction
    const u = getRow(state.U, 3, 1);
    const r = getCol(state.R, 3, 1);
    const d = getRow(state.D, 3, 1);
    const l = getCol(state.L, 3, 1);
    setRow(state.U, 3, 1, [...l].reverse());
    setCol(state.R, 3, 1, u);
    setRow(state.D, 3, 1, [...r].reverse());
    setCol(state.L, 3, 1, d);
  }
}

export function simulateNxNScramble(n: number, scramble: string): CubeState {
  const state = createSolvedCube(n);
  const tokens = scramble
    .replace(/[()]/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  for (const token of tokens) {
    let working = token;
    // Normalize 2' (e.g. U2' -> U2)
    if (working.endsWith("2'")) {
      working = `${working.slice(0, -1)}`;
    }

    const turnsFromMod = (mod: string) =>
      mod === '2' ? 2 : mod === "'" || mod === '3' ? 3 : 1;

    // Middle slices M, E, S (for 3x3)
    const sliceMatch = working.match(/^([MES])(2|3|')?$/);
    if (sliceMatch && n === 3) {
      const slice = sliceMatch[1] as 'M' | 'E' | 'S';
      const turns = turnsFromMod(sliceMatch[2] || '');
      for (let t = 0; t < turns; t++) applyMiddleSlice(state, slice);
      continue;
    }

    // Cube rotations x, y, z (for 3x3)
    const rotMatch = working.match(/^([xyz])(2|3|')?$/);
    if (rotMatch && n === 3) {
      const axis = rotMatch[1] as 'x' | 'y' | 'z';
      const turns = turnsFromMod(rotMatch[2] || '');
      for (let t = 0; t < turns; t++) {
        if (axis === 'x') {
          applySingleLayerMove(state, 3, 'R', 1);
          for (let k = 0; k < 3; k++) applyMiddleSlice(state, 'M');
          for (let k = 0; k < 3; k++) applySingleLayerMove(state, 3, 'L', 1);
        } else if (axis === 'y') {
          applySingleLayerMove(state, 3, 'U', 1);
          for (let k = 0; k < 3; k++) applyMiddleSlice(state, 'E');
          for (let k = 0; k < 3; k++) applySingleLayerMove(state, 3, 'D', 1);
        } else {
          applySingleLayerMove(state, 3, 'F', 1);
          applyMiddleSlice(state, 'S');
          for (let k = 0; k < 3; k++) applySingleLayerMove(state, 3, 'B', 1);
        }
      }
      continue;
    }

    // Lowercase wide moves like r, u, f (common in OLL/PLL)
    const lowerMatch = working.match(/^([rufldb])(2|3|')?$/);
    if (lowerMatch) {
      working = `${lowerMatch[1].toUpperCase()}w${lowerMatch[2] ?? ''}`;
    }

    const match = working.match(/^([URFDLB])(w)?(2|3|')?$/);
    if (!match) continue;

    const face = match[1] as FaceName;
    const isWide = Boolean(match[2]);
    const mod = match[3] || '';
    const turns = turnsFromMod(mod);
    const depth = isWide ? Math.min(2, n - 1) : 1;

    for (let t = 0; t < turns; t++) {
      applySingleLayerMove(state, n, face, depth);
    }
  }

  return state;
}

// Lightweight deterministic visual hash state for Pyraminx / Skewb / Megaminx when exact polyhedron cycles are verbose
// For Pyraminx & Skewb we also support genuine face-color cycling so the 2D net reacts coherently to every scramble.
export type PyraFace = 'F' | 'L' | 'R' | 'D';
export type PyraState = Record<PyraFace, PyraFace[]>; // 9 triangles per face

export function simulatePyraminxScramble(scramble: string): PyraState {
  const state: PyraState = {
    F: Array(9).fill('F'),
    L: Array(9).fill('L'),
    R: Array(9).fill('R'),
    D: Array(9).fill('D'),
  };
  // Triangle index layout per face (top=0, middle row=1,2,3, bottom row=4,5,6,7,8):
  // 0 = top tip, 4 = left tip, 8 = right tip
  const tokens = scramble.trim().split(/\s+/).filter(Boolean);
  for (const token of tokens) {
    const m = token.match(/^([ULRBulrb])(')?$/);
    if (!m) continue;
    const letter = m[1];
    const ccw = Boolean(m[2]);
    const turns = ccw ? 2 : 1;

    for (let t = 0; t < turns; t++) {
      if (letter === 'u' || letter === 'U') {
        const f0 = state.F[0];
        state.F[0] = state.R[0];
        state.R[0] = state.L[0];
        state.L[0] = f0;
        if (letter === 'U') {
          for (const idx of [1, 2, 3]) {
            const tmp = state.F[idx];
            state.F[idx] = state.R[idx];
            state.R[idx] = state.L[idx];
            state.L[idx] = tmp;
          }
        }
      } else if (letter === 'l' || letter === 'L') {
        const f = state.F[4];
        state.F[4] = state.L[8];
        state.L[8] = state.D[4];
        state.D[4] = f;
        if (letter === 'L') {
          const pairs: [number, number, number][] = [
            [1, 6, 1],
            [5, 7, 5],
            [6, 3, 6],
          ];
          for (const [a, b, c] of pairs) {
            const tmp = state.F[a];
            state.F[a] = state.L[b];
            state.L[b] = state.D[c];
            state.D[c] = tmp;
          }
        }
      } else if (letter === 'r' || letter === 'R') {
        const f = state.F[8];
        state.F[8] = state.D[8];
        state.D[8] = state.R[4];
        state.R[4] = f;
        if (letter === 'R') {
          const pairs: [number, number, number][] = [
            [3, 3, 6],
            [7, 7, 5],
            [6, 6, 1],
          ];
          for (const [a, b, c] of pairs) {
            const tmp = state.F[a];
            state.F[a] = state.D[b];
            state.D[b] = state.R[c];
            state.R[c] = tmp;
          }
        }
      } else if (letter === 'b' || letter === 'B') {
        const l = state.L[4];
        state.L[4] = state.R[8];
        state.R[8] = state.D[0];
        state.D[0] = l;
        if (letter === 'B') {
          const pairs: [number, number, number][] = [
            [1, 7, 3],
            [5, 6, 2],
            [6, 3, 1],
          ];
          for (const [a, b, c] of pairs) {
            const tmp = state.L[a];
            state.L[a] = state.R[b];
            state.R[b] = state.D[c];
            state.D[c] = tmp;
          }
        }
      }
    }
  }
  return state;
}

// Skewb 5-sticker face representation: [center, TL, TR, BR, BL]
export type SkewbState = Record<FaceName, FaceName[]>;

export function simulateSkewbScramble(scramble: string): SkewbState {
  const state: SkewbState = {
    U: Array(5).fill('U'),
    R: Array(5).fill('R'),
    F: Array(5).fill('F'),
    D: Array(5).fill('D'),
    L: Array(5).fill('L'),
    B: Array(5).fill('B'),
  };
  const tokens = scramble.trim().split(/\s+/).filter(Boolean);
  for (const token of tokens) {
    const m = token.match(/^([RLUB])(')?$/);
    if (!m) continue;
    const f = m[1];
    const turns = m[2] ? 2 : 1;
    for (let t = 0; t < turns; t++) {
      if (f === 'R') {
        // R corner (F-R-D-B cluster): cycles centers R->B->D->R and corners
        const c = state.R[0];
        state.R[0] = state.D[0];
        state.D[0] = state.B[0];
        state.B[0] = c;
        const c2 = state.F[3];
        state.F[3] = state.U[3];
        state.U[3] = state.L[4];
        state.L[4] = c2;
      } else if (f === 'L') {
        const c = state.L[0];
        state.L[0] = state.B[0];
        state.B[0] = state.D[0];
        state.D[0] = c;
        const c2 = state.F[4];
        state.F[4] = state.U[4];
        state.U[4] = state.R[3];
        state.R[3] = c2;
      } else if (f === 'U') {
        const c = state.U[0];
        state.U[0] = state.L[0];
        state.L[0] = state.B[0];
        state.B[0] = c;
        const c2 = state.F[1];
        state.F[1] = state.R[1];
        state.R[1] = state.D[4];
        state.D[4] = c2;
      } else if (f === 'B') {
        const c = state.B[0];
        state.B[0] = state.R[0];
        state.R[0] = state.D[0];
        state.D[0] = c;
        const c2 = state.U[2];
        state.U[2] = state.L[1];
        state.L[1] = state.F[2];
        state.F[2] = c2;
      }
    }
  }
  return state;
}
