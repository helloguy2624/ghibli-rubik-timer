import type { PuzzleType } from '../types/rubik';

interface MoveGroup {
  axis: number;
  moves: string[];
}

const MODIFIERS_3 = ['', "'", '2'];

function generateAxisFilteredScramble(groups: MoveGroup[], length: number, modifiers = MODIFIERS_3): string {
  const result: string[] = [];
  let lastAxis = -1;
  let secondLastAxis = -1;
  let lastGroupIdx = -1;

  for (let i = 0; i < length; i++) {
    // Filter valid groups: cannot repeat exact same face, and if last two moves shared axis (opposite faces like R L), cannot return to that axis
    const candidates = groups
      .map((g, idx) => ({ g, idx }))
      .filter(({ g, idx }) => {
        if (idx === lastGroupIdx) return false;
        if (g.axis === lastAxis && lastAxis === secondLastAxis) return false;
        return true;
      });

    const chosen = candidates[Math.floor(Math.random() * candidates.length)];
    const face = chosen.g.moves[Math.floor(Math.random() * chosen.g.moves.length)];
    const mod = modifiers[Math.floor(Math.random() * modifiers.length)];
    result.push(`${face}${mod}`);

    secondLastAxis = lastAxis;
    lastAxis = chosen.g.axis;
    lastGroupIdx = chosen.idx;
  }

  return result.join(' ');
}

const CUBE_3X3_GROUPS: MoveGroup[] = [
  { axis: 0, moves: ['R'] },
  { axis: 0, moves: ['L'] },
  { axis: 1, moves: ['U'] },
  { axis: 1, moves: ['D'] },
  { axis: 2, moves: ['F'] },
  { axis: 2, moves: ['B'] },
];

const CUBE_2X2_GROUPS: MoveGroup[] = [
  { axis: 0, moves: ['R'] },
  { axis: 1, moves: ['U'] },
  { axis: 2, moves: ['F'] },
];

const CUBE_4X4_GROUPS: MoveGroup[] = [
  { axis: 0, moves: ['R'] },
  { axis: 0, moves: ['L'] },
  { axis: 0, moves: ['Rw'] },
  { axis: 1, moves: ['U'] },
  { axis: 1, moves: ['D'] },
  { axis: 1, moves: ['Uw'] },
  { axis: 2, moves: ['F'] },
  { axis: 2, moves: ['B'] },
  { axis: 2, moves: ['Fw'] },
];

const CUBE_5X5_GROUPS: MoveGroup[] = [
  { axis: 0, moves: ['R'] },
  { axis: 0, moves: ['L'] },
  { axis: 0, moves: ['Rw'] },
  { axis: 0, moves: ['Lw'] },
  { axis: 1, moves: ['U'] },
  { axis: 1, moves: ['D'] },
  { axis: 1, moves: ['Uw'] },
  { axis: 1, moves: ['Dw'] },
  { axis: 2, moves: ['F'] },
  { axis: 2, moves: ['B'] },
  { axis: 2, moves: ['Fw'] },
  { axis: 2, moves: ['Bw'] },
];

function generatePyraminxScramble(): string {
  const faces = ['U', 'L', 'R', 'B'];
  const mods = ['', "'"];
  const moves: string[] = [];
  let last = '';
  const len = 8 + Math.floor(Math.random() * 3);

  for (let i = 0; i < len; i++) {
    const avail = faces.filter((f) => f !== last);
    const f = avail[Math.floor(Math.random() * avail.length)];
    const m = mods[Math.floor(Math.random() * mods.length)];
    moves.push(`${f}${m}`);
    last = f;
  }

  // Random tips (0 to 4)
  const tips = ['u', 'l', 'r', 'b'];
  for (const t of tips) {
    const r = Math.floor(Math.random() * 3);
    if (r === 1) moves.push(t);
    else if (r === 2) moves.push(`${t}'`);
  }
  return moves.join(' ');
}

function generateSkewbScramble(): string {
  const faces = ['R', 'L', 'U', 'B'];
  const mods = ['', "'"];
  const moves: string[] = [];
  let last = '';
  for (let i = 0; i < 9; i++) {
    const avail = faces.filter((f) => f !== last);
    const f = avail[Math.floor(Math.random() * avail.length)];
    const m = mods[Math.floor(Math.random() * mods.length)];
    moves.push(`${f}${m}`);
    last = f;
  }
  return moves.join(' ');
}

function generateMegaminxScramble(): string {
  // Standard WCA Pochmann notation (7 lines x 10 R/D moves + U/U')
  const lines: string[] = [];
  for (let row = 0; row < 5; row++) {
    const seq: string[] = [];
    for (let i = 0; i < 10; i++) {
      const face = i % 2 === 0 ? 'R' : 'D';
      const dir = Math.random() < 0.5 ? '++' : '--';
      seq.push(`${face}${dir}`);
    }
    seq.push(Math.random() < 0.5 ? 'U' : "U'");
    lines.push(seq.join(' '));
  }
  return lines.join(' / ');
}

function generateLastLayerScramble(): string {
  // Representative 2-gen / 3-gen LL-preserving setups (R U F combinations using conjugates)
  const setups = [
    "R U R' U R U2 R'",
    "R U2 R' U' R U' R'",
    "F R U R' U' F'",
    "R U R' U' R' F R2 U' R' U' R U R' F'",
    "R' U' F' R U R' U' R' F R2 U' R' U' R U R' U R",
    "M2 U M2 U2 M2 U M2",
    "R U' R U R U R U' R' U' R2",
    "r U R' U' r' F R F'",
    "R2 D R' U2 R D' R' U2 R'",
    "F R U' R' U' R U R' F' R U R' U' R' F R F'",
  ];
  const preU = ['', 'U ', "U' ", 'U2 '][Math.floor(Math.random() * 4)];
  const postU = ['', ' U', " U'", ' U2'][Math.floor(Math.random() * 4)];
  const a = setups[Math.floor(Math.random() * setups.length)];
  const b = setups[Math.floor(Math.random() * setups.length)];
  return `${preU}${a} ${b}${postU}`.trim();
}

export function generateScramble(puzzle: PuzzleType): string {
  switch (puzzle) {
    case '2x2x2':
      return generateAxisFilteredScramble(CUBE_2X2_GROUPS, 9 + Math.floor(Math.random() * 3));
    case '3x3x3':
    case '3x3 OH':
      return generateAxisFilteredScramble(CUBE_3X3_GROUPS, 20);
    case '4x4x4':
      return generateAxisFilteredScramble(CUBE_4X4_GROUPS, 44);
    case '5x5x5':
      return generateAxisFilteredScramble(CUBE_5X5_GROUPS, 60);
    case 'Pyraminx':
      return generatePyraminxScramble();
    case 'Skewb':
      return generateSkewbScramble();
    case 'Megaminx':
      return generateMegaminxScramble();
    case '3x3 Cross/F2L':
      return generateAxisFilteredScramble(CUBE_3X3_GROUPS, 14);
    case '3x3 Last Layer':
      return generateLastLayerScramble();
    default:
      return generateAxisFilteredScramble(CUBE_3X3_GROUPS, 20);
  }
}

export const PUZZLE_LIST: PuzzleType[] = [
  '3x3x3',
  '2x2x2',
  '4x4x4',
  '5x5x5',
  '3x3 OH',
  'Pyraminx',
  'Skewb',
  'Megaminx',
  '3x3 Cross/F2L',
  '3x3 Last Layer',
];
