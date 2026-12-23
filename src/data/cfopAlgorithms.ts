// Complete 3x3 CFOP Algorithm Dataset (41 F2L + 57 OLL + 21 PLL = 119 cases)
// Base dataset sourced from lukejacksonn/cube (MIT) & enriched with popular SpeedCubeDB / CubeSpeed fingertrick variants.

export type CfopCategory = 'f2l' | 'oll' | 'pll';

export interface CfopCase {
  id: string;
  name: string;
  title: string;
  type: CfopCategory;
  group: string;
  probability?: number;
  isTwoLook?: boolean;
  moves: string[];
}

export function stripParens(alg: string): string {
  return alg.replace(/[()]/g, ' ').replace(/\s+/g, ' ').trim();
}

export function countMoves(alg: string): number {
  const tokens = stripParens(alg).split(' ').filter(Boolean);
  // Exclude cube rotations x, y, z from turn count
  return tokens.filter((t) => !/^[xyz]/.test(t)).length;
}

export function invertAlgorithm(alg: string): string {
  const tokens = stripParens(alg).split(' ').filter(Boolean);
  return tokens
    .reverse()
    .map((tok) => {
      if (tok.endsWith("2'")) return tok.slice(0, -1); // U2' -> U2
      if (tok.endsWith('2')) return tok;
      if (tok.endsWith('3')) return tok.slice(0, -1); // R3 -> R (inverse of R')
      if (tok.endsWith("'")) return tok.slice(0, -1);
      return `${tok}'`;
    })
    .join(' ');
}

export const CFOP_CASES: CfopCase[] = [
  {
    "id": "f2l-1",
    "name": "1",
    "title": "F2L #1",
    "type": "f2l",
    "group": "Basic Insert",
    "isTwoLook": true,
    "moves": [
      "U (R U' R')"
    ]
  },
  {
    "id": "f2l-2",
    "name": "2",
    "title": "F2L #2",
    "type": "f2l",
    "group": "Basic Insert",
    "isTwoLook": true,
    "moves": [
      "y' U' (R' U R)",
      "y U' (L' U L)"
    ]
  },
  {
    "id": "f2l-3",
    "name": "3",
    "title": "F2L #3",
    "type": "f2l",
    "group": "Basic Insert",
    "isTwoLook": true,
    "moves": [
      "y' (R' U' R)",
      "y (L' U' L)"
    ]
  },
  {
    "id": "f2l-4",
    "name": "4",
    "title": "F2L #4",
    "type": "f2l",
    "group": "Basic Insert",
    "isTwoLook": true,
    "moves": [
      "(R U R')"
    ]
  },
  {
    "id": "f2l-5",
    "name": "5",
    "title": "F2L #5",
    "type": "f2l",
    "group": "Different Facing Up",
    "isTwoLook": false,
    "moves": [
      "U' (R U' R' U) y' (R' U' R)",
      "y' U (R' U' R U') (R' U' R)"
    ]
  },
  {
    "id": "f2l-6",
    "name": "6",
    "title": "F2L #6",
    "type": "f2l",
    "group": "Different Facing Up",
    "isTwoLook": false,
    "moves": [
      "U' (R U R' U) (R U R')"
    ]
  },
  {
    "id": "f2l-7",
    "name": "7",
    "title": "F2L #7",
    "type": "f2l",
    "group": "Different Facing Up",
    "isTwoLook": false,
    "moves": [
      "U' (R U2' R' U) y' (R' U' R)",
      "U' (R U2' R') d (R' U' R)"
    ]
  },
  {
    "id": "f2l-8",
    "name": "8",
    "title": "F2L #8",
    "type": "f2l",
    "group": "Different Facing Up",
    "isTwoLook": false,
    "moves": [
      "R' U2' R2 U R2' U R",
      "y' U (R' U2 R) U' y (R U R')",
      "(R U' R' U) (R U' R') U2 (R U' R')"
    ]
  },
  {
    "id": "f2l-9",
    "name": "9",
    "title": "F2L #9",
    "type": "f2l",
    "group": "Different Facing Up",
    "isTwoLook": false,
    "moves": [
      "y' U (R' U R U') (R' U' R)"
    ]
  },
  {
    "id": "f2l-10",
    "name": "10",
    "title": "F2L #10",
    "type": "f2l",
    "group": "Different Facing Up",
    "isTwoLook": false,
    "moves": [
      "U' (R U' R' U) (R U R')"
    ]
  },
  {
    "id": "f2l-11",
    "name": "11",
    "title": "F2L #11",
    "type": "f2l",
    "group": "Same Facing Up",
    "isTwoLook": false,
    "moves": [
      "(U' R U R') U2 (R U' R')"
    ]
  },
  {
    "id": "f2l-12",
    "name": "12",
    "title": "F2L #12",
    "type": "f2l",
    "group": "Same Facing Up",
    "isTwoLook": false,
    "moves": [
      "y' (U R' U' R) U2' (R' U R)",
      "d (R' U' R) U2' (R' U R)"
    ]
  },
  {
    "id": "f2l-13",
    "name": "13",
    "title": "F2L #13",
    "type": "f2l",
    "group": "Same Facing Up",
    "isTwoLook": false,
    "moves": [
      "U' (R U2' R') U2 (R U' R')"
    ]
  },
  {
    "id": "f2l-14",
    "name": "14",
    "title": "F2L #14",
    "type": "f2l",
    "group": "Same Facing Up",
    "isTwoLook": false,
    "moves": [
      "y' U (R' U2 R) U2' (R' U R)",
      "d (R' U2 R) U2' (R' U R)"
    ]
  },
  {
    "id": "f2l-15",
    "name": "15",
    "title": "F2L #15",
    "type": "f2l",
    "group": "White Facing Up",
    "isTwoLook": false,
    "moves": [
      "U (R U2 R') U (R U' R')"
    ]
  },
  {
    "id": "f2l-16",
    "name": "16",
    "title": "F2L #16",
    "type": "f2l",
    "group": "White Facing Up",
    "isTwoLook": false,
    "moves": [
      "y' U' (R' U2 R) U' (R' U R)"
    ]
  },
  {
    "id": "f2l-17",
    "name": "17",
    "title": "F2L #17",
    "type": "f2l",
    "group": "White Facing Up",
    "isTwoLook": false,
    "moves": [
      "U2 (R U R' U) (R U' R')",
      "(R U' R') U2 (R U R')"
    ]
  },
  {
    "id": "f2l-18",
    "name": "18",
    "title": "F2L #18",
    "type": "f2l",
    "group": "White Facing Up",
    "isTwoLook": false,
    "moves": [
      "y' U2 (R' U' R) U' (R' U R)"
    ]
  },
  {
    "id": "f2l-19",
    "name": "19",
    "title": "F2L #19",
    "type": "f2l",
    "group": "Incorrectly Connected",
    "isTwoLook": false,
    "moves": [
      "y' (R' U R) U2' y (R U R')",
      "(R U R') U2 (R U' R' U) (R U' R')"
    ]
  },
  {
    "id": "f2l-20",
    "name": "20",
    "title": "F2L #20",
    "type": "f2l",
    "group": "Incorrectly Connected",
    "isTwoLook": false,
    "moves": [
      "(R U' R' U2) y' (R' U' R)",
      "U F (R U R' U') F' (U R U' R')"
    ]
  },
  {
    "id": "f2l-21",
    "name": "21",
    "title": "F2L #21",
    "type": "f2l",
    "group": "Incorrectly Connected",
    "isTwoLook": false,
    "moves": [
      "(R U2 R') U' (R U R')"
    ]
  },
  {
    "id": "f2l-22",
    "name": "22",
    "title": "F2L #22",
    "type": "f2l",
    "group": "Incorrectly Connected",
    "isTwoLook": false,
    "moves": [
      "y' (R' U2 R) U (R' U' R)"
    ]
  },
  {
    "id": "f2l-23",
    "name": "23",
    "title": "F2L #23",
    "type": "f2l",
    "group": "Incorrectly Connected",
    "isTwoLook": false,
    "moves": [
      "U (R U' R' U') (R U' R' U) (R U' R')",
      "(R U R' U2') (R U R' U') (R U R')"
    ]
  },
  {
    "id": "f2l-24",
    "name": "24",
    "title": "F2L #24",
    "type": "f2l",
    "group": "Incorrectly Connected",
    "isTwoLook": false,
    "moves": [
      "y' U' (R' U R U) (R' U R U') (R' U R)",
      "F (U R U' R') F' (R U' R')"
    ]
  },
  {
    "id": "f2l-25",
    "name": "25",
    "title": "F2L #25",
    "type": "f2l",
    "group": "Corner In Edge Out",
    "isTwoLook": false,
    "moves": [
      "U' F' (R U R' U') R' F R",
      "R' F' R U (R U' R') F"
    ]
  },
  {
    "id": "f2l-26",
    "name": "26",
    "title": "F2L #26",
    "type": "f2l",
    "group": "Corner In Edge Out",
    "isTwoLook": false,
    "moves": [
      "U (R U' R') U' (F' U F)",
      "U (R U' R') (F R' F' R)"
    ]
  },
  {
    "id": "f2l-27",
    "name": "27",
    "title": "F2L #27",
    "type": "f2l",
    "group": "Corner In Edge Out",
    "isTwoLook": false,
    "moves": [
      "(R U' R' U) (R U' R')"
    ]
  },
  {
    "id": "f2l-28",
    "name": "28",
    "title": "F2L #28",
    "type": "f2l",
    "group": "Corner In Edge Out",
    "isTwoLook": false,
    "moves": [
      "y' (R' U R U') (R' U R)"
    ]
  },
  {
    "id": "f2l-29",
    "name": "29",
    "title": "F2L #29",
    "type": "f2l",
    "group": "Corner In Edge Out",
    "isTwoLook": false,
    "moves": [
      "y' (R' U' R U) (R' U' R)",
      "(R' F R F') U (R U' R')"
    ]
  },
  {
    "id": "f2l-30",
    "name": "30",
    "title": "F2L #30",
    "type": "f2l",
    "group": "Corner In Edge Out",
    "isTwoLook": false,
    "moves": [
      "(R U R' U') (R U R')"
    ]
  },
  {
    "id": "f2l-31",
    "name": "31",
    "title": "F2L #31",
    "type": "f2l",
    "group": "Edge In Corner Out",
    "isTwoLook": false,
    "moves": [
      "(R U' R' U) y' (R' U R)",
      "U' (R' F R F') (R U' R')"
    ]
  },
  {
    "id": "f2l-32",
    "name": "32",
    "title": "F2L #32",
    "type": "f2l",
    "group": "Edge In Corner Out",
    "isTwoLook": false,
    "moves": [
      "(U R U' R') (U R U' R') (U R U' R')"
    ]
  },
  {
    "id": "f2l-33",
    "name": "33",
    "title": "F2L #33",
    "type": "f2l",
    "group": "Edge In Corner Out",
    "isTwoLook": false,
    "moves": [
      "(U' R U' R') U2 (R U' R')"
    ]
  },
  {
    "id": "f2l-34",
    "name": "34",
    "title": "F2L #34",
    "type": "f2l",
    "group": "Edge In Corner Out",
    "isTwoLook": false,
    "moves": [
      "U (R U R') U2 (R U R')"
    ]
  },
  {
    "id": "f2l-35",
    "name": "35",
    "title": "F2L #35",
    "type": "f2l",
    "group": "Edge In Corner Out",
    "isTwoLook": false,
    "moves": [
      "(U' R U R') U y' (R' U' R)"
    ]
  },
  {
    "id": "f2l-36",
    "name": "36",
    "title": "F2L #36",
    "type": "f2l",
    "group": "Edge In Corner Out",
    "isTwoLook": false,
    "moves": [
      "U (F' U' F) U' (R U R')"
    ]
  },
  {
    "id": "f2l-37",
    "name": "37",
    "title": "F2L #37",
    "type": "f2l",
    "group": "Both In Slot",
    "isTwoLook": false,
    "moves": [
      "(R U' R') d (R' U2 R) U2' (R' U R)"
    ]
  },
  {
    "id": "f2l-38",
    "name": "38",
    "title": "F2L #38",
    "type": "f2l",
    "group": "Both In Slot",
    "isTwoLook": false,
    "moves": [
      "(R U' R' U') R U R' U2 (R U' R')",
      "(R U R' U') R U2 R' U' (R U R')"
    ]
  },
  {
    "id": "f2l-39",
    "name": "39",
    "title": "F2L #39",
    "type": "f2l",
    "group": "Both In Slot",
    "isTwoLook": false,
    "moves": [
      "(R U' R' U) (R U2' R') U (R U' R')",
      "(R U R') U2' (R U' R' U) (R U R')"
    ]
  },
  {
    "id": "f2l-40",
    "name": "40",
    "title": "F2L #40",
    "type": "f2l",
    "group": "Both In Slot",
    "isTwoLook": false,
    "moves": [
      "(F' U F) U2 (R U R' U) (R U' R')",
      "(R U' R') F (R U R' U') F' (R U' R')"
    ]
  },
  {
    "id": "f2l-41",
    "name": "41",
    "title": "F2L #41",
    "type": "f2l",
    "group": "Both In Slot",
    "isTwoLook": false,
    "moves": [
      "(R U R' U') (R U' R') U2 y' (R' U' R)"
    ]
  },
  {
    "id": "oll-1",
    "name": "1",
    "title": "OLL 1 (Runway (Chấm))",
    "type": "oll",
    "group": "Dot",
    "probability": 2,
    "isTwoLook": false,
    "moves": [
      "R U2 R' R' F R F' U2 R' F R F'"
    ]
  },
  {
    "id": "oll-2",
    "name": "2",
    "title": "OLL 2 (Zamboni)",
    "type": "oll",
    "group": "Dot",
    "probability": 4,
    "isTwoLook": false,
    "moves": [
      "r U r' U2 r U2 R' U2 R U' r'",
      "y' F R U R' U' F' f R U R' U' f'",
      "y' F R U R' U' S R U R' U' f'"
    ]
  },
  {
    "id": "oll-3",
    "name": "3",
    "title": "OLL 3 (Anti-Mouse)",
    "type": "oll",
    "group": "Dot",
    "probability": 4,
    "isTwoLook": false,
    "moves": [
      "r' R2 U R' U r U2 r' U M'",
      "y F U R U' R' F' U F R U R' U' F'",
      "y' f R U R' U' f' U' F R U R' U' F'"
    ]
  },
  {
    "id": "oll-4",
    "name": "4",
    "title": "OLL 4 (Mouse)",
    "type": "oll",
    "group": "Dot",
    "probability": 4,
    "isTwoLook": false,
    "moves": [
      "M U' r U2 r' U' R U' R' M'",
      "y F U R U' R' F' U' F R U R' U' F'",
      "y' f R U R' U' f' U F R U R' U' F'"
    ]
  },
  {
    "id": "oll-5",
    "name": "5",
    "title": "OLL 5 (Left Square)",
    "type": "oll",
    "group": "Square Shape",
    "probability": 4,
    "isTwoLook": false,
    "moves": [
      "l' U2 L U L' U l",
      "y2 r' U2 R U R' U r"
    ]
  },
  {
    "id": "oll-6",
    "name": "6",
    "title": "OLL 6 (Right Square)",
    "type": "oll",
    "group": "Square Shape",
    "probability": 4,
    "isTwoLook": false,
    "moves": [
      "r U2 R' U' R U' r'"
    ]
  },
  {
    "id": "oll-7",
    "name": "7",
    "title": "OLL 7 (Wide Sune / Lightning)",
    "type": "oll",
    "group": "Small Lightning Bolt",
    "probability": 4,
    "isTwoLook": false,
    "moves": [
      "r U R' U R U2 r'"
    ]
  },
  {
    "id": "oll-8",
    "name": "8",
    "title": "OLL 8 (Left Wide Sune)",
    "type": "oll",
    "group": "Small Lightning Bolt",
    "probability": 4,
    "isTwoLook": false,
    "moves": [
      "l' U' L U' L' U2 l",
      "R U2 R' U2 R' F R F'",
      "y2 r' U' R U' R' U2 r"
    ]
  },
  {
    "id": "oll-9",
    "name": "9",
    "title": "OLL 9 (Kite)",
    "type": "oll",
    "group": "Fish Shape",
    "probability": 4,
    "isTwoLook": false,
    "moves": [
      "R U R' U' R' F R2 U R' U' F'"
    ]
  },
  {
    "id": "oll-10",
    "name": "10",
    "title": "OLL 10 (Anti-Kite)",
    "type": "oll",
    "group": "Fish Shape",
    "probability": 4,
    "isTwoLook": false,
    "moves": [
      "R U R' U R' F R F' R U2 R'",
      "y2 r U R' U R U' R' U' r' R (U R U' R')"
    ]
  },
  {
    "id": "oll-11",
    "name": "11",
    "title": "OLL 11 (Downstairs)",
    "type": "oll",
    "group": "Small Lightning Bolt",
    "probability": 4,
    "isTwoLook": false,
    "moves": [
      "r U R' U R' F R F' R U2 r'",
      "y2 r' R2 U R' U R U2 R' U M'"
    ]
  },
  {
    "id": "oll-12",
    "name": "12",
    "title": "OLL 12 (Upstairs)",
    "type": "oll",
    "group": "Small Lightning Bolt",
    "probability": 4,
    "isTwoLook": false,
    "moves": [
      "M' R' U' R U' R' U2 R U' R r'"
    ]
  },
  {
    "id": "oll-13",
    "name": "13",
    "title": "OLL 13 (Gun)",
    "type": "oll",
    "group": "Knight Move Shape",
    "probability": 4,
    "isTwoLook": false,
    "moves": [
      "F U R U' R2 F' R U R U' R'",
      "r U' r' U' r U r' y' R' U R"
    ]
  },
  {
    "id": "oll-14",
    "name": "14",
    "title": "OLL 14 (Anti-Gun)",
    "type": "oll",
    "group": "Knight Move Shape",
    "probability": 4,
    "isTwoLook": false,
    "moves": [
      "R' F R U R' F' R F U' F'"
    ]
  },
  {
    "id": "oll-15",
    "name": "15",
    "title": "OLL 15 (Squeegee)",
    "type": "oll",
    "group": "Knight Move Shape",
    "probability": 4,
    "isTwoLook": false,
    "moves": [
      "l' U' l L' U' L U l' U l",
      "y2 r' U' r R' U' R U r' U r"
    ]
  },
  {
    "id": "oll-16",
    "name": "16",
    "title": "OLL 16 (Anti-Squeegee)",
    "type": "oll",
    "group": "Knight Move Shape",
    "probability": 4,
    "isTwoLook": false,
    "moves": [
      "r U r' R U R' U' r U' r'"
    ]
  },
  {
    "id": "oll-17",
    "name": "17",
    "title": "OLL 17 (Slash / Diagonal)",
    "type": "oll",
    "group": "Dot",
    "probability": 4,
    "isTwoLook": false,
    "moves": [
      "F R' F' R2 r' U R U' R' U' M'",
      "y2 R U R' U R' F R F' U2 R' F R F'"
    ]
  },
  {
    "id": "oll-18",
    "name": "18",
    "title": "OLL 18 (Crown)",
    "type": "oll",
    "group": "Dot",
    "probability": 4,
    "isTwoLook": false,
    "moves": [
      "r U R' U R U2 r' r' U' R U' R' U2 r",
      "y R U2 R' R' F R F' U2 M' (U R U' r')"
    ]
  },
  {
    "id": "oll-19",
    "name": "19",
    "title": "OLL 19 (Bunny)",
    "type": "oll",
    "group": "Dot",
    "probability": 4,
    "isTwoLook": false,
    "moves": [
      "r' R U R U R' U' M' R' F R F'"
    ]
  },
  {
    "id": "oll-20",
    "name": "20",
    "title": "OLL 20 (X-Checkers)",
    "type": "oll",
    "group": "Dot",
    "probability": 1,
    "isTwoLook": false,
    "moves": [
      "r U R' U' M2 U R U' R' U' M'",
      "r' R U (R U R' U') M2 U R U' r'"
    ]
  },
  {
    "id": "oll-21",
    "name": "21",
    "title": "OLL 21 (H (Double Headlights))",
    "type": "oll",
    "group": "Cross",
    "probability": 2,
    "isTwoLook": true,
    "moves": [
      "R U2 R' U' R U R' U' R U' R'",
      "y R U R' U R U' R' U R U2 R'",
      "R U R' U R U' R' U R U2 R'"
    ]
  },
  {
    "id": "oll-22",
    "name": "22",
    "title": "OLL 22 (Pi (Bruno))",
    "type": "oll",
    "group": "Cross",
    "probability": 4,
    "isTwoLook": true,
    "moves": [
      "R U2 (R2 U' R2 U' R2) U2 R"
    ]
  },
  {
    "id": "oll-23",
    "name": "23",
    "title": "OLL 23 (Headlights (U))",
    "type": "oll",
    "group": "Cross",
    "probability": 4,
    "isTwoLook": true,
    "moves": [
      "R2 D' R U2 R' D R U2 R",
      "y2 R2 D R' U2 R D' R' U2 R'",
      "R2 D R' U2 R D' R' U2 R'"
    ]
  },
  {
    "id": "oll-24",
    "name": "24",
    "title": "OLL 24 (Hammerhead (T))",
    "type": "oll",
    "group": "Cross",
    "probability": 4,
    "isTwoLook": true,
    "moves": [
      "r U R' U' r' F R F'",
      "y R U R D R' U' R D' R2"
    ]
  },
  {
    "id": "oll-25",
    "name": "25",
    "title": "OLL 25 (Bowtie (L))",
    "type": "oll",
    "group": "Cross",
    "probability": 4,
    "isTwoLook": true,
    "moves": [
      "F' r U R' U' r' F R",
      "y' R' F R B' R' F' R B"
    ]
  },
  {
    "id": "oll-26",
    "name": "26",
    "title": "OLL 26 (Anti-Sune)",
    "type": "oll",
    "group": "Cross",
    "probability": 4,
    "isTwoLook": true,
    "moves": [
      "(R U2 R') U' R U' R'",
      "y' R' U' R U' R' U2 R"
    ]
  },
  {
    "id": "oll-27",
    "name": "27",
    "title": "OLL 27 (Sune)",
    "type": "oll",
    "group": "Cross",
    "probability": 4,
    "isTwoLook": true,
    "moves": [
      "R U R' U R U2 R'",
      "y' R' U2 (R U R' U) R"
    ]
  },
  {
    "id": "oll-28",
    "name": "28",
    "title": "OLL 28 (Stealth / Arrow)",
    "type": "oll",
    "group": "Corners Oriented",
    "probability": 4,
    "isTwoLook": false,
    "moves": [
      "r U R' U' r' R U R U' R'"
    ]
  },
  {
    "id": "oll-29",
    "name": "29",
    "title": "OLL 29 (Spotted Chameleon)",
    "type": "oll",
    "group": "Awkward Shape",
    "probability": 4,
    "isTwoLook": false,
    "moves": [
      "R U R' U' R U' R' F' U' F R U R'"
    ]
  },
  {
    "id": "oll-30",
    "name": "30",
    "title": "OLL 30 (Anti-Spotted Chameleon)",
    "type": "oll",
    "group": "Awkward Shape",
    "probability": 4,
    "isTwoLook": false,
    "moves": [
      "F R' F R2 U' R' U' R U R' F2",
      "F U (R U2 R' U') R U2 R' U' F'"
    ]
  },
  {
    "id": "oll-31",
    "name": "31",
    "title": "OLL 31 (Couch)",
    "type": "oll",
    "group": "P Shape",
    "probability": 4,
    "isTwoLook": false,
    "moves": [
      "R' U' F U R U' R' F' R"
    ]
  },
  {
    "id": "oll-32",
    "name": "32",
    "title": "OLL 32 (Anti-Couch)",
    "type": "oll",
    "group": "P Shape",
    "probability": 4,
    "isTwoLook": false,
    "moves": [
      "L U F' U' L' U L F L'",
      "y2 S R U R' U' R F R f'"
    ]
  },
  {
    "id": "oll-33",
    "name": "33",
    "title": "OLL 33 (Sexy Sledge (Key))",
    "type": "oll",
    "group": "T Shape",
    "probability": 4,
    "isTwoLook": false,
    "moves": [
      "R U R' U' R' F R F'"
    ]
  },
  {
    "id": "oll-34",
    "name": "34",
    "title": "OLL 34 (City)",
    "type": "oll",
    "group": "C Shape",
    "probability": 4,
    "isTwoLook": false,
    "moves": [
      "R U R2 U' R' F R U R U' F'",
      "R U R' U' B' R' F R F' B"
    ]
  },
  {
    "id": "oll-35",
    "name": "35",
    "title": "OLL 35 (Fish Salad)",
    "type": "oll",
    "group": "Fish Shape",
    "probability": 4,
    "isTwoLook": false,
    "moves": [
      "R U2 R' R' F R F' R U2 R'"
    ]
  },
  {
    "id": "oll-36",
    "name": "36",
    "title": "OLL 36 (Sea Mew (W))",
    "type": "oll",
    "group": "W Shape",
    "probability": 4,
    "isTwoLook": false,
    "moves": [
      "L' U' L U' L' U L U L F' L' F",
      "y2 R' U' R U' R' U R U R B' R' B"
    ]
  },
  {
    "id": "oll-37",
    "name": "37",
    "title": "OLL 37 (Mounted Fish)",
    "type": "oll",
    "group": "Fish Shape",
    "probability": 4,
    "isTwoLook": false,
    "moves": [
      "F R' F' R U R U' R'",
      "F R U' R' U' R U R' F'"
    ]
  },
  {
    "id": "oll-38",
    "name": "38",
    "title": "OLL 38 (Mario (W))",
    "type": "oll",
    "group": "W Shape",
    "probability": 4,
    "isTwoLook": false,
    "moves": [
      "R U R' U R U' R' U' R' F R F'"
    ]
  },
  {
    "id": "oll-39",
    "name": "39",
    "title": "OLL 39 (Fung / Big Lightning)",
    "type": "oll",
    "group": "Big Lightning Bolt",
    "probability": 4,
    "isTwoLook": false,
    "moves": [
      "L F' L' U' L U F U' L'",
      "y2 R B' R' U' R U B U' R'"
    ]
  },
  {
    "id": "oll-40",
    "name": "40",
    "title": "OLL 40 (Anti-Fung)",
    "type": "oll",
    "group": "Big Lightning Bolt",
    "probability": 4,
    "isTwoLook": false,
    "moves": [
      "R' F R U R' U' F' U R"
    ]
  },
  {
    "id": "oll-41",
    "name": "41",
    "title": "OLL 41 (Awkward Dalmation)",
    "type": "oll",
    "group": "Awkward Shape",
    "probability": 4,
    "isTwoLook": false,
    "moves": [
      "R U R' U R U2 R' F R U R' U' F'"
    ]
  },
  {
    "id": "oll-42",
    "name": "42",
    "title": "OLL 42 (Left Dalmation)",
    "type": "oll",
    "group": "Awkward Shape",
    "probability": 4,
    "isTwoLook": false,
    "moves": [
      "R' U' R U' R' U2 R F R U R' U' F'"
    ]
  },
  {
    "id": "oll-43",
    "name": "43",
    "title": "OLL 43 (Anti-P)",
    "type": "oll",
    "group": "P Shape",
    "probability": 4,
    "isTwoLook": false,
    "moves": [
      "F' U' L' U L F",
      "R' U' F R' F' R U R"
    ]
  },
  {
    "id": "oll-44",
    "name": "44",
    "title": "OLL 44 (P-Shape)",
    "type": "oll",
    "group": "P Shape",
    "probability": 4,
    "isTwoLook": true,
    "moves": [
      "F U R U' R' F'",
      "y2 f R U R' U' f'"
    ]
  },
  {
    "id": "oll-45",
    "name": "45",
    "title": "OLL 45 (T-Shape (Suit Up))",
    "type": "oll",
    "group": "T Shape",
    "probability": 4,
    "isTwoLook": true,
    "moves": [
      "F R U R' U' F'"
    ]
  },
  {
    "id": "oll-46",
    "name": "46",
    "title": "OLL 46 (Seein Headlights)",
    "type": "oll",
    "group": "C Shape",
    "probability": 4,
    "isTwoLook": false,
    "moves": [
      "R' U' R' F R F' U R"
    ]
  },
  {
    "id": "oll-47",
    "name": "47",
    "title": "OLL 47 (Anti-Breakneck)",
    "type": "oll",
    "group": "Small L Shape",
    "probability": 4,
    "isTwoLook": false,
    "moves": [
      "R' U' R' F R F' R' F R F' U R",
      "F' L' U' L U L' U' L U F",
      "y' F U R U' R' F' R U R' U R U2 R'"
    ]
  },
  {
    "id": "oll-48",
    "name": "48",
    "title": "OLL 48 (Breakneck)",
    "type": "oll",
    "group": "Small L Shape",
    "probability": 4,
    "isTwoLook": false,
    "moves": [
      "F R U R' U' R U R' U' F'"
    ]
  },
  {
    "id": "oll-49",
    "name": "49",
    "title": "OLL 49 (Right Back Squeezy)",
    "type": "oll",
    "group": "Small L Shape",
    "probability": 4,
    "isTwoLook": false,
    "moves": [
      "r U' r2 U r2 U r2 U' r"
    ]
  },
  {
    "id": "oll-50",
    "name": "50",
    "title": "OLL 50 (Right Front Squeezy)",
    "type": "oll",
    "group": "Small L Shape",
    "probability": 4,
    "isTwoLook": false,
    "moves": [
      "r' U r2 U' r2 U' r2 U r'"
    ]
  },
  {
    "id": "oll-51",
    "name": "51",
    "title": "OLL 51 (Bottlecap (Line))",
    "type": "oll",
    "group": "I Shape",
    "probability": 4,
    "isTwoLook": true,
    "moves": [
      "F U R U' R' U R U' R' F'",
      "y2 f R U R' U' R U R' U' f'"
    ]
  },
  {
    "id": "oll-52",
    "name": "52",
    "title": "OLL 52 (Rice Cooker)",
    "type": "oll",
    "group": "I Shape",
    "probability": 4,
    "isTwoLook": false,
    "moves": [
      "R U R' U R U' B U' B' R'",
      "R' F' U' F U' (R U R' U) R",
      "R U R' U R U' y R U' R' F'"
    ]
  },
  {
    "id": "oll-53",
    "name": "53",
    "title": "OLL 53 (Frying Pan)",
    "type": "oll",
    "group": "Small L Shape",
    "probability": 4,
    "isTwoLook": false,
    "moves": [
      "l' U2 L U L' U' L U L' U l",
      "y2 r' U2 (R U R' U') R U R' U r",
      "y r' U' R U' R' U R U' R' U2 r"
    ]
  },
  {
    "id": "oll-54",
    "name": "54",
    "title": "OLL 54 (Anti-Frying Pan)",
    "type": "oll",
    "group": "Small L Shape",
    "probability": 4,
    "isTwoLook": false,
    "moves": [
      "(r U2 R' U') R U R' U' R U' r'",
      "y r U R' U R U' R' U R U2 r'"
    ]
  },
  {
    "id": "oll-55",
    "name": "55",
    "title": "OLL 55 (Highway)",
    "type": "oll",
    "group": "I Shape",
    "probability": 2,
    "isTwoLook": false,
    "moves": [
      "R' F R U R U' R2 F' R2 U' R' U R U R'",
      "y R U2 R2 U' R U' R' U2 F R F'",
      "R U2 R2 U' R U' R' U2 F R F'"
    ]
  },
  {
    "id": "oll-56",
    "name": "56",
    "title": "OLL 56 (Streetlights)",
    "type": "oll",
    "group": "I Shape",
    "probability": 2,
    "isTwoLook": false,
    "moves": [
      "(r' U' r) U' R' U R U' R' U R r' U r",
      "(r U r') U R U' R' U R U' R' (r U' r')",
      "(r U r') U R U' R' U R U' M' U' r'"
    ]
  },
  {
    "id": "oll-57",
    "name": "57",
    "title": "OLL 57 (H-Shape (Mummy))",
    "type": "oll",
    "group": "Corners Oriented",
    "probability": 2,
    "isTwoLook": false,
    "moves": [
      "R U R' U' M' U R U' r'"
    ]
  },
  {
    "id": "pll-H",
    "name": "H",
    "title": "PLL H-Perm",
    "type": "pll",
    "group": "Edges Only",
    "probability": 1,
    "isTwoLook": true,
    "moves": [
      "M2 U M2 U2 M2 U M2",
      "M2 U' M2 U2 M2 U' M2"
    ]
  },
  {
    "id": "pll-Z",
    "name": "Z",
    "title": "PLL Z-Perm",
    "type": "pll",
    "group": "Edges Only",
    "probability": 2,
    "isTwoLook": true,
    "moves": [
      "M' U M2 U M2 U M' U2 M2",
      "y M' U' M2 U' M2 U' M' U2 M2",
      "y M2 U M2 U M' U2 M2 U2 M'",
      "M2 U' M2 U' M' U2 M2 U2 M'",
      "M2 U M2 U M' U2 M2 U2 M'",
      "M' U' M2 U' M2 U' M' U2 M2"
    ]
  },
  {
    "id": "pll-Ua",
    "name": "Ua",
    "title": "PLL Ua-Perm",
    "type": "pll",
    "group": "Edges Only",
    "probability": 4,
    "isTwoLook": true,
    "moves": [
      "M2 U M U2 M' U M2",
      "R U' R U R U R U' R' U' R2",
      "y2 R2 U' R' U' R U R U R U' R"
    ]
  },
  {
    "id": "pll-Ub",
    "name": "Ub",
    "title": "PLL Ub-Perm",
    "type": "pll",
    "group": "Edges Only",
    "probability": 4,
    "isTwoLook": true,
    "moves": [
      "M2 U' M U2 M' U' M2",
      "R2 U (R U R' U') R' U' R' U R'",
      "y2 R' U R' U' R' U' (R' U R U) R2",
      "y2 R' U R' U' R3 U' (R' U R U) R2"
    ]
  },
  {
    "id": "pll-Aa",
    "name": "Aa",
    "title": "PLL Aa-Perm",
    "type": "pll",
    "group": "Adjacent Corner Swap",
    "probability": 4,
    "isTwoLook": true,
    "moves": [
      "x L2 D2 L' U' L D2 L' U L'",
      "y' x' L' U L' D2 L U' L' D2 L2",
      "y x R' U R' D2 R U' R' D2 R2",
      "y2 x' R2 D2 R' U' R D2 R' U R'"
    ]
  },
  {
    "id": "pll-Ab",
    "name": "Ab",
    "title": "PLL Ab-Perm",
    "type": "pll",
    "group": "Adjacent Corner Swap",
    "probability": 4,
    "isTwoLook": false,
    "moves": [
      "x' L2 D2 L U L' D2 L U' L",
      "y x L U' L D2 L' U L D2 L2",
      "y2 x R2 D2 R U R' D2 R U' R",
      "y' x' R U' R D2 R' U R D2 R2"
    ]
  },
  {
    "id": "pll-E",
    "name": "E",
    "title": "PLL E-Perm",
    "type": "pll",
    "group": "Diagonal Corner Swap",
    "probability": 2,
    "isTwoLook": true,
    "moves": [
      "x' L' U L D' L' U' L D L' U' L D' L' U L D",
      "x' R U' R' D R U R' D' R U R' D R U' R' D'"
    ]
  },
  {
    "id": "pll-F",
    "name": "F",
    "title": "PLL F-Perm",
    "type": "pll",
    "group": "Adjacent Corner Swap",
    "probability": 4,
    "isTwoLook": false,
    "moves": [
      "R' U' F' R U R' U' R' F R2 U' R' U' R U R' U R"
    ]
  },
  {
    "id": "pll-Ja",
    "name": "Ja",
    "title": "PLL Ja-Perm",
    "type": "pll",
    "group": "Adjacent Corner Swap",
    "probability": 4,
    "isTwoLook": false,
    "moves": [
      "x R2 F R F' R U2 r' U r U2",
      "y2 L' U' L F L' U' L U L F' L2 U L",
      "y' R' U L' U2 R U' R' U2 R L",
      "x R2 F R F' R U2 r' U r U2 x'",
      "L' U' L F L' U' L U L F' L2 U L"
    ]
  },
  {
    "id": "pll-Jb",
    "name": "Jb",
    "title": "PLL Jb-Perm",
    "type": "pll",
    "group": "Adjacent Corner Swap",
    "probability": 4,
    "isTwoLook": false,
    "moves": [
      "R U R' F' R U R' U' R' F R2 U' R'",
      "R U2 R' U' R U2 L' U R' U' L"
    ]
  },
  {
    "id": "pll-Ra",
    "name": "Ra",
    "title": "PLL Ra-Perm",
    "type": "pll",
    "group": "Adjacent Corner Swap",
    "probability": 4,
    "isTwoLook": false,
    "moves": [
      "R U' R' U' R U R D R' U' R D' R' U2 R'",
      "R U R' F' R U2 R' U2 R' F R U R U2 R'",
      "y' L U2 L' U2 L F' L' U' L U L F L2"
    ]
  },
  {
    "id": "pll-Rb",
    "name": "Rb",
    "title": "PLL Rb-Perm",
    "type": "pll",
    "group": "Adjacent Corner Swap",
    "probability": 4,
    "isTwoLook": false,
    "moves": [
      "R2 F R U R U' R' F' R U2 R' U2 R",
      "y' R' U2 R U2 R' F R U R' U' R' F' R2",
      "R' U2 R' D' R U' R' D R U R U' R' U' R",
      "R' U2 R U2 R' F R U R' U' R' F' R2"
    ]
  },
  {
    "id": "pll-T",
    "name": "T",
    "title": "PLL T-Perm",
    "type": "pll",
    "group": "Adjacent Corner Swap",
    "probability": 4,
    "isTwoLook": true,
    "moves": [
      "R U R' U' R' F R2 U' R' U' (R U R') F'"
    ]
  },
  {
    "id": "pll-Y",
    "name": "Y",
    "title": "PLL Y-Perm",
    "type": "pll",
    "group": "Diagonal Corner Swap",
    "probability": 4,
    "isTwoLook": true,
    "moves": [
      "F R U' R' U' R U R' F' R U R' U' R' F R F'",
      "F R' F R2 U' R' U' R U R' F' R U R' U' F'"
    ]
  },
  {
    "id": "pll-V",
    "name": "V",
    "title": "PLL V-Perm",
    "type": "pll",
    "group": "Diagonal Corner Swap",
    "probability": 4,
    "isTwoLook": false,
    "moves": [
      "R' U R' U' y R' F' R2 U' R' U R' F R F",
      "R' U R' U' R D' R' D R' U D' R2 U' R2 D R2",
      "z D' R2 D R2 U R' D' R U' R U R' D R U' z'",
      "R U2 R' D R U' R U' R U R2 D R' U' R D2",
      "x' R' F R F' U R U2 R' U' R U' R' U2 R U R' U'",
      "R' U R' d' R' F' R2 U' R' U R' F R F"
    ]
  },
  {
    "id": "pll-Na",
    "name": "Na",
    "title": "PLL Na-Perm",
    "type": "pll",
    "group": "Diagonal Corner Swap",
    "probability": 1,
    "isTwoLook": false,
    "moves": [
      "R U R' U R U R' F' R U R' U' R' F R2 U' R' U2 R U' R'",
      "z U R' D R2 U' R D' U R' D R2 U' R D'"
    ]
  },
  {
    "id": "pll-Nb",
    "name": "Nb",
    "title": "PLL Nb-Perm",
    "type": "pll",
    "group": "Diagonal Corner Swap",
    "probability": 1,
    "isTwoLook": false,
    "moves": [
      "R' (U R U' R') F' U' F R U R' F R' F' R U' R",
      "z D' R U' R2 D R' U D' R U' R2 D R' U"
    ]
  },
  {
    "id": "pll-Ga",
    "name": "Ga",
    "title": "PLL Ga-Perm",
    "type": "pll",
    "group": "Adjacent Corner Swap",
    "probability": 4,
    "isTwoLook": false,
    "moves": [
      "R2 U R' U R' U' R U' R2 (U' D) R' U R D'",
      "R2 u R' U R' U' R u' R2 y' R' U R"
    ]
  },
  {
    "id": "pll-Gb",
    "name": "Gb",
    "title": "PLL Gb-Perm",
    "type": "pll",
    "group": "Adjacent Corner Swap",
    "probability": 4,
    "isTwoLook": false,
    "moves": [
      "R' U' R (U D') R2 U R' U R U' R U' R2 D",
      "y F' U' F R2 u R' U R U' R u' R2"
    ]
  },
  {
    "id": "pll-Gc",
    "name": "Gc",
    "title": "PLL Gc-Perm",
    "type": "pll",
    "group": "Adjacent Corner Swap",
    "probability": 4,
    "isTwoLook": false,
    "moves": [
      "R2 U' R U' R U R' U R2 (U D') R U' R' D",
      "y2 R2 F2 R U2 R U2 R' F R U R' U' R' F R2",
      "R2 u' R U' R U R' u R2 y R U' R'"
    ]
  },
  {
    "id": "pll-Gd",
    "name": "Gd",
    "title": "PLL Gd-Perm",
    "type": "pll",
    "group": "Adjacent Corner Swap",
    "probability": 4,
    "isTwoLook": false,
    "moves": [
      "R U R' (U' D) R2 U' R U' R' U R' U R2 D'",
      "R U R' y' R2 u' R U' R' U R' u R2"
    ]
  }
];
