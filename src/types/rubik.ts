export type Penalty = 'OK' | '+2' | 'DNF';

export type PuzzleType =
  | '3x3x3'
  | '2x2x2'
  | '4x4x4'
  | '5x5x5'
  | '3x3 OH'
  | 'Pyraminx'
  | 'Skewb'
  | 'Megaminx'
  | '3x3 Cross/F2L'
  | '3x3 Last Layer';

export interface Solve {
  id: string;
  /** Raw solve time in milliseconds (excluding +2 penalty) */
  timeMs: number;
  penalty: Penalty;
  scramble: string;
  puzzle: PuzzleType;
  timestamp: number;
  comment?: string;
  /** Optional split durations in ms for multi-phase solving */
  phases?: number[];
  /** Explicit alias for CFOP splits [crossMs, f2lMs, ollMs, pllMs] */
  splits?: number[];
}

export interface Session {
  id: string;
  name: string;
  puzzle: PuzzleType;
  solves: Solve[];
  createdAt: number;
}

export type TimerTheme = 'day' | 'night';

export type TimerInputMode = 'timer' | 'typing';

export interface TimerSettings {
  theme: TimerTheme;
  holdDelayMs: number; // 0, 300, 400, 500
  inspectionEnabled: boolean;
  inspectionAudio: boolean;
  precision: 2 | 3;
  hideWhileSolving: boolean;
  inputMode: TimerInputMode;
  phasesCount: 1 | 2 | 4; // 1 = normal, 2 = F2L+LL, 4 = Cross+F2L+OLL+PLL
  soundEffects: boolean;
  scrambleFontSize: 'sm' | 'md' | 'lg';
  showScramblePreview: boolean;
  previewMode: '2d' | '3d';
  floatingParticles: boolean;
}

export interface AverageStat {
  current: number | null; // null = not enough solves, Infinity = DNF
  best: number | null;
}

export interface BpaWpaResult {
  ao5: { bpa: number | null; wpa: number | null; targetToBeatPb: number | null };
  ao12: { bpa: number | null; wpa: number | null; targetToBeatPb: number | null };
}

export interface OutlierInfo {
  solve: Solve;
  effectiveMs: number;
  type: 'breakthrough' | 'lockup';
  zScore: number;
  indexInSession: number;
}

export interface InsightReport {
  progressPct: number | null; // positive = faster, negative = slower
  progressWindowLabel: string;
  consistencyScore: number | null; // 0..100
  consistencyLabel: string;
  consistencyAdvice: string;
  outliers: OutlierInfo[];
  nextMilestone: {
    targetSec: number;
    currentMeanSec: number;
    estimatedSolvesNeeded: number | null;
    trendDirection: 'improving' | 'plateau' | 'slowing';
    message: string;
  } | null;
}

export interface WcaSummary {
  totalCount: number;
  validCount: number;
  pb: number | null;
  pbSolveId: string | null;
  worst: number | null;
  mean: number | null;
  sd: number | null;
  mo3: AverageStat;
  ao5: AverageStat;
  ao12: AverageStat;
  ao50: AverageStat;
  ao100: AverageStat;
  bpaWpa: BpaWpaResult;
}
