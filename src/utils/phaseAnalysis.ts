import type { Solve } from '../types/rubik';

export interface PhaseStepStat {
  index: number;
  name: string;
  ms: number;
  pct: number;
  targetPct: number;
  deltaPct: number;
  color: string;
}

export interface SinglePhaseReport {
  steps: PhaseStepStat[];
  totalMs: number;
  longestStep: PhaseStepStat;
  weakestStep: PhaseStepStat;
  advice: string;
}

export interface SessionPhaseSummary {
  phasesCount: 2 | 4;
  sampleCount: number;
  steps: {
    index: number;
    name: string;
    avgMs: number;
    bestMs: number;
    avgPct: number;
    targetPct: number;
    deltaPct: number;
    color: string;
  }[];
  longestStepName: string;
  weakestStepName: string;
  weakestDeltaPct: number;
  coachingTitle: string;
  coachingAdvice: string;
}

export const PHASE_COLORS = ['#8FB6C4', '#6E8F6A', '#E9C46A', '#E09F7D'];

export function getPhaseNames(count: number): string[] {
  if (count === 4) return ['Cross', 'F2L', 'OLL', 'PLL'];
  if (count === 2) return ['Cross + F2L', 'Last Layer'];
  return Array.from({ length: count }, (_, i) => `Bước ${i + 1}`);
}

export function getTargetRatios(count: number): number[] {
  if (count === 4) return [12, 50, 16, 22]; // Standard CFOP % benchmarks
  if (count === 2) return [62, 38];
  return Array.from({ length: count }, () => Math.round(100 / count));
}

function getStepTrainingAdvice(stepName: string): string {
  switch (stepName) {
    case 'Cross':
      return 'Cross đang chiếm tỷ lệ cao hơn chuẩn (~12%). Hãy luyện lên kế hoạch toàn bộ 4 cạnh Cross (dưới 8 bước) trong 15s quan sát và tập giải Cross không nhìn.';
    case 'F2L':
    case 'Cross + F2L':
      return 'F2L là phần chiếm nhiều thời gian nhất và đang vượt ngưỡng chuẩn (~50%). Hãy tập giảm pause khi chuyển cặp và Look-ahead mượt thay vì xoay vội.';
    case 'OLL':
      return 'OLL đang chậm hơn mức cân bằng (~16%). Hãy ôn nhận diện nhanh từ 2 mặt cạnh và tối ưu fingertrick cho các case OLL thường bị khựng.';
    case 'PLL':
    case 'Last Layer':
      return 'PLL đang chiếm tỷ lệ cao hơn chuẩn (~22%). Hãy luyện nhận diện PLL 2 mặt, ghép AUF (U/U\'/U2) mượt và dùng Metronome tăng TPS.';
    default:
      return 'Hãy tập trung luyện thêm bước chiếm nhiều thời gian nhất ở trên để cân bằng lại toàn bộ lượt giải.';
  }
}

export function analyzeSingleSolvePhases(phases: number[]): SinglePhaseReport | null {
  if (!phases || phases.length < 2) return null;
  const totalMs = phases.reduce((a, b) => a + b, 0);
  if (totalMs <= 0) return null;

  const names = getPhaseNames(phases.length);
  const targets = getTargetRatios(phases.length);

  const steps: PhaseStepStat[] = phases.map((ms, idx) => {
    const pct = (ms / totalMs) * 100;
    const targetPct = targets[idx] ?? Math.round(100 / phases.length);
    return {
      index: idx,
      name: names[idx] ?? `Bước ${idx + 1}`,
      ms,
      pct,
      targetPct,
      deltaPct: pct - targetPct,
      color: PHASE_COLORS[idx % PHASE_COLORS.length],
    };
  });

  const longestStep = steps.reduce((a, b) => (b.ms > a.ms ? b : a), steps[0]);
  const weakestStep = steps.reduce((a, b) => (b.deltaPct > a.deltaPct ? b : a), steps[0]);

  return {
    steps,
    totalMs,
    longestStep,
    weakestStep,
    advice: getStepTrainingAdvice(weakestStep.name),
  };
}

export function analyzeSessionPhases(solves: Solve[]): SessionPhaseSummary | null {
  const getSplits = (s: Solve) => s.splits ?? s.phases;
  const fourPhaseSolves = solves.filter((s) => s.penalty !== 'DNF' && getSplits(s)?.length === 4);
  const twoPhaseSolves = solves.filter((s) => s.penalty !== 'DNF' && getSplits(s)?.length === 2);

  // Prefer 4-step CFOP if available, otherwise 2-step
  const chosen =
    fourPhaseSolves.length >= twoPhaseSolves.length && fourPhaseSolves.length > 0
      ? { count: 4 as const, list: fourPhaseSolves }
      : twoPhaseSolves.length > 0
      ? { count: 2 as const, list: twoPhaseSolves }
      : null;

  if (!chosen) return null;

  const names = getPhaseNames(chosen.count);
  const targets = getTargetRatios(chosen.count);
  const sums = Array<number>(chosen.count).fill(0);
  const bests = Array<number>(chosen.count).fill(Infinity);
  let totalAllMs = 0;

  for (const s of chosen.list) {
    const ph = getSplits(s)!;
    for (let i = 0; i < chosen.count; i++) {
      sums[i] += ph[i];
      totalAllMs += ph[i];
      if (ph[i] < bests[i]) bests[i] = ph[i];
    }
  }

  const steps = names.map((name, i) => {
    const avgMs = sums[i] / chosen.list.length;
    const avgPct = totalAllMs > 0 ? (sums[i] / totalAllMs) * 100 : 0;
    const targetPct = targets[i];
    return {
      index: i,
      name,
      avgMs,
      bestMs: bests[i],
      avgPct,
      targetPct,
      deltaPct: avgPct - targetPct,
      color: PHASE_COLORS[i % PHASE_COLORS.length],
    };
  });

  const longest = steps.reduce((a, b) => (b.avgMs > a.avgMs ? b : a), steps[0]);
  const weakest = steps.reduce((a, b) => (b.deltaPct > a.deltaPct ? b : a), steps[0]);

  return {
    phasesCount: chosen.count,
    sampleCount: chosen.list.length,
    steps,
    longestStepName: longest.name,
    weakestStepName: weakest.name,
    weakestDeltaPct: weakest.deltaPct,
    coachingTitle:
      weakest.deltaPct > 1.5
        ? `Điểm yếu nổi bật nhất: ${weakest.name} (+${weakest.deltaPct.toFixed(1)}% so với chuẩn)`
        : `Tỷ lệ các bước khá cân bằng — bước tốn nhiều thời gian nhất là ${longest.name}`,
    coachingAdvice: getStepTrainingAdvice(
      weakest.deltaPct > 1.5 ? weakest.name : longest.name
    ),
  };
}
