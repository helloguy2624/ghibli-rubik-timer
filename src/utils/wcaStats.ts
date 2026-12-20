import type {
  AverageStat,
  BpaWpaResult,
  InsightReport,
  OutlierInfo,
  Solve,
  WcaSummary,
} from '../types/rubik';

export function getEffectiveTime(solve: Solve): number {
  if (solve.penalty === 'DNF') return Infinity;
  if (solve.penalty === '+2') return solve.timeMs + 2000;
  return solve.timeMs;
}

export function formatTime(ms: number | null | undefined, precision: 2 | 3 = 2): string {
  if (ms === null || ms === undefined) return '—';
  if (!Number.isFinite(ms)) return 'DNF';

  const totalSeconds = ms / 1000;
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds - minutes * 60;

  const fixed = seconds.toFixed(precision);
  if (minutes > 0) {
    const padded = seconds < 10 ? `0${fixed}` : fixed;
    return `${minutes}:${padded}`;
  }
  return fixed;
}

export function computeTrimmedAverage(times: number[]): number {
  const n = times.length;
  if (n === 0) return Infinity;
  if (n === 3) {
    // Mo3: no trim
    if (times.some((t) => !Number.isFinite(t))) return Infinity;
    return (times[0] + times[1] + times[2]) / 3;
  }
  const trim = Math.ceil(n * 0.05);
  const sorted = [...times].sort((a, b) => a - b);
  const dnfCount = sorted.filter((t) => !Number.isFinite(t)).length;
  if (dnfCount > trim) return Infinity;

  const middle = sorted.slice(trim, n - trim);
  const sum = middle.reduce((acc, v) => acc + v, 0);
  return sum / middle.length;
}

function computeSeriesAverage(effectiveTimes: number[], windowSize: number): { stat: AverageStat; series: (number | null)[] } {
  const series: (number | null)[] = Array(effectiveTimes.length).fill(null);
  if (effectiveTimes.length < windowSize) {
    return { stat: { current: null, best: null }, series };
  }

  let best = Infinity;
  let hasFiniteBest = false;

  for (let i = windowSize - 1; i < effectiveTimes.length; i++) {
    const window = effectiveTimes.slice(i - windowSize + 1, i + 1);
    const avg = computeTrimmedAverage(window);
    series[i] = avg;
    if (Number.isFinite(avg)) {
      hasFiniteBest = true;
      if (avg < best) best = avg;
    }
  }

  const current = series[series.length - 1];
  return {
    stat: {
      current,
      best: hasFiniteBest ? best : current !== null ? Infinity : null,
    },
    series,
  };
}

function computeBpaWpaForWindow(
  effectiveTimes: number[],
  windowSize: number,
  bestAvg: number | null
): { bpa: number | null; wpa: number | null; targetToBeatPb: number | null } {
  if (effectiveTimes.length < windowSize - 1) {
    return { bpa: null, wpa: null, targetToBeatPb: null };
  }

  const lastNMinus1 = effectiveTimes.slice(-(windowSize - 1));
  const bpa = computeTrimmedAverage([...lastNMinus1, 0]);
  const wpa = computeTrimmedAverage([...lastNMinus1, Infinity]);

  let targetToBeatPb: number | null = null;
  if (bestAvg !== null && Number.isFinite(bestAvg)) {
    const sorted = [...lastNMinus1].sort((a, b) => a - b);
    // For Ao5 (trim 1) and Ao12 (trim 1)
    if (!Number.isFinite(bpa) || bpa >= bestAvg) {
      targetToBeatPb = null; // Impossible to beat PB on next solve
    } else if (Number.isFinite(wpa) && wpa < bestAvg) {
      targetToBeatPb = Infinity; // Guaranteed to beat PB as long as not DNF
    } else {
      const middleWithoutNew = sorted.slice(1, sorted.length - 1);
      const middleSum = middleWithoutNew.reduce((acc, v) => acc + v, 0);
      if (Number.isFinite(middleSum)) {
        const needed = bestAvg * (windowSize - 2) - middleSum - 10; // beat strictly by 0.01s
        targetToBeatPb = needed > 0 ? needed : null;
      }
    }
  }

  return { bpa, wpa, targetToBeatPb };
}

export function computeWcaSummary(solves: Solve[]): WcaSummary {
  // solves are stored oldest -> newest
  const effective = solves.map(getEffectiveTime);
  const validEntries = solves
    .map((s) => ({ id: s.id, t: getEffectiveTime(s) }))
    .filter((x) => Number.isFinite(x.t));

  let pb: number | null = null;
  let pbSolveId: string | null = null;
  let worst: number | null = null;
  let sum = 0;

  for (const item of validEntries) {
    sum += item.t;
    if (pb === null || item.t < pb) {
      pb = item.t;
      pbSolveId = item.id;
    }
    if (worst === null || item.t > worst) {
      worst = item.t;
    }
  }

  const mean = validEntries.length > 0 ? sum / validEntries.length : null;
  let sd: number | null = null;
  if (mean !== null && validEntries.length > 1) {
    const variance =
      validEntries.reduce((acc, x) => acc + (x.t - mean) ** 2, 0) / (validEntries.length - 1);
    sd = Math.sqrt(variance);
  }

  const mo3 = computeSeriesAverage(effective, 3).stat;
  const ao5 = computeSeriesAverage(effective, 5).stat;
  const ao12 = computeSeriesAverage(effective, 12).stat;
  const ao50 = computeSeriesAverage(effective, 50).stat;
  const ao100 = computeSeriesAverage(effective, 100).stat;

  const bpaWpa: BpaWpaResult = {
    ao5: computeBpaWpaForWindow(effective, 5, ao5.best),
    ao12: computeBpaWpaForWindow(effective, 12, ao12.best),
  };

  return {
    totalCount: solves.length,
    validCount: validEntries.length,
    pb,
    pbSolveId,
    worst,
    mean,
    sd,
    mo3,
    ao5,
    ao12,
    ao50,
    ao100,
    bpaWpa,
  };
}

export function computeChartSeries(solves: Solve[]) {
  const effective = solves.map(getEffectiveTime);
  const ao5Series = computeSeriesAverage(effective, 5).series;
  const ao12Series = computeSeriesAverage(effective, 12).series;

  return solves.map((s, idx) => {
    const t = effective[idx];
    const a5 = ao5Series[idx];
    const a12 = ao12Series[idx];
    return {
      index: idx + 1,
      id: s.id,
      rawSec: Number.isFinite(t) ? Number((t / 1000).toFixed(2)) : null,
      ao5Sec: a5 !== null && Number.isFinite(a5) ? Number((a5 / 1000).toFixed(2)) : null,
      ao12Sec: a12 !== null && Number.isFinite(a12) ? Number((a12 / 1000).toFixed(2)) : null,
      isDnf: !Number.isFinite(t),
      penalty: s.penalty,
    };
  });
}

export function computeHistogramData(solves: Solve[]) {
  const validSecs = solves
    .map(getEffectiveTime)
    .filter(Number.isFinite)
    .map((ms) => ms / 1000);

  if (validSecs.length === 0) return [];

  const min = Math.floor(Math.min(...validSecs));
  const max = Math.ceil(Math.max(...validSecs));
  const span = Math.max(1, max - min);
  const step = span <= 8 ? 1 : span <= 20 ? 2 : span <= 45 ? 5 : 10;

  const start = Math.floor(min / step) * step;
  const end = Math.ceil(max / step) * step;

  const buckets: { label: string; count: number; from: number; to: number }[] = [];
  for (let b = start; b < end; b += step) {
    buckets.push({
      label: `${b}-${b + step}s`,
      count: 0,
      from: b,
      to: b + step,
    });
  }
  if (buckets.length === 0) {
    buckets.push({ label: `${start}-${start + step}s`, count: 0, from: start, to: start + step });
  }

  for (const s of validSecs) {
    const idx = Math.min(buckets.length - 1, Math.max(0, Math.floor((s - start) / step)));
    buckets[idx].count += 1;
  }

  return buckets;
}

export function generateInsightReport(solves: Solve[], summary: WcaSummary): InsightReport {
  const validIndexed = solves
    .map((s, idx) => ({ solve: s, t: getEffectiveTime(s), idx }))
    .filter((x) => Number.isFinite(x.t));

  // 1. Progress Percentage
  let progressPct: number | null = null;
  let progressWindowLabel = 'Chưa đủ dữ liệu';

  if (validIndexed.length >= 100) {
    const prev = validIndexed.slice(-100, -50);
    const curr = validIndexed.slice(-50);
    const prevMean = prev.reduce((a, b) => a + b.t, 0) / prev.length;
    const currMean = curr.reduce((a, b) => a + b.t, 0) / curr.length;
    progressPct = ((prevMean - currMean) / prevMean) * 100;
    progressWindowLabel = '50 lần giải gần nhất vs 50 lần trước đó';
  } else if (validIndexed.length >= 24) {
    const prev = validIndexed.slice(-24, -12);
    const curr = validIndexed.slice(-12);
    const prevMean = prev.reduce((a, b) => a + b.t, 0) / prev.length;
    const currMean = curr.reduce((a, b) => a + b.t, 0) / curr.length;
    progressPct = ((prevMean - currMean) / prevMean) * 100;
    progressWindowLabel = '12 lần giải gần nhất vs 12 lần trước đó';
  } else if (validIndexed.length >= 6) {
    const half = Math.floor(validIndexed.length / 2);
    const prev = validIndexed.slice(0, half);
    const curr = validIndexed.slice(-half);
    const prevMean = prev.reduce((a, b) => a + b.t, 0) / prev.length;
    const currMean = curr.reduce((a, b) => a + b.t, 0) / curr.length;
    progressPct = ((prevMean - currMean) / prevMean) * 100;
    progressWindowLabel = `${half} lần gần nhất vs ${half} lần đầu`;
  }

  // 2. Consistency Score (0 - 100)
  let consistencyScore: number | null = null;
  let consistencyLabel = 'Đang thu thập dữ liệu';
  let consistencyAdvice = 'Hãy hoàn thành ít nhất 5 lần giải hợp lệ để Chuyên gia đánh giá độ ổn định.';

  if (summary.mean !== null && summary.sd !== null && validIndexed.length >= 5) {
    const cv = summary.sd / summary.mean; // Coefficient of Variation
    consistencyScore = Math.max(15, Math.min(99, Math.round(100 - cv * 290)));

    if (consistencyScore >= 85) {
      consistencyLabel = 'Ổn định như dòng suối mùa thu';
      consistencyAdvice =
        'Nhịp độ Look-ahead và TPS của bạn cực kỳ vững vàng. Bạn đã sẵn sàng thử thách tăng nhẹ tốc độ xoay (TPS) ở giai đoạn F2L.';
    } else if (consistencyScore >= 70) {
      consistencyLabel = 'Phong độ hài hòa, tiến triển tốt';
      consistencyAdvice =
        'Độ lệch chuẩn nằm trong vùng lành mạnh. Hãy chú ý giữ Cross dưới 8 bước để giảm sự phụ thuộc vào may mắn ở cặp F2L đầu tiên.';
    } else if (consistencyScore >= 52) {
      consistencyLabel = 'Đang dao động nhẹ theo từng nhịp';
      consistencyAdvice =
        'Có sự chênh lệch giữa các lần giải mượt và các lần bị khựng. Gợi ý: Bật Metronome 150-180 BPM để luyện xoay đều tay và nhìn trước F2L.';
    } else {
      consistencyLabel = 'Gió mùa thổi mạnh — biến động cao';
      consistencyAdvice =
        'Thời gian giải còn dao động khá rộng do lockup hoặc dừng tìm mảnh lâu. Hãy ưu tiên giảm pause giữa các bước thay vì cố xoay thật nhanh.';
    }
  }

  // 3. Outlier Detection (Z-score on valid solves)
  const outliers: OutlierInfo[] = [];
  if (summary.mean !== null && summary.sd !== null && summary.sd > 0 && validIndexed.length >= 6) {
    for (const item of validIndexed) {
      const z = (item.t - summary.mean) / summary.sd;
      if (z <= -1.55) {
        outliers.push({
          solve: item.solve,
          effectiveMs: item.t,
          type: 'breakthrough',
          zScore: z,
          indexInSession: item.idx + 1,
        });
      } else if (z >= 1.65) {
        outliers.push({
          solve: item.solve,
          effectiveMs: item.t,
          type: 'lockup',
          zScore: z,
          indexInSession: item.idx + 1,
        });
      }
    }
  }
  outliers.sort((a, b) => Math.abs(b.zScore) - Math.abs(a.zScore));

  // 4. Next Milestone Prediction (Linear Regression on last 30 valid solves)
  let nextMilestone: InsightReport['nextMilestone'] = null;
  if (validIndexed.length >= 6 && summary.mean !== null) {
    const recent = validIndexed.slice(-30);
    const n = recent.length;
    const recentMeanMs = recent.reduce((acc, v) => acc + v.t, 0) / n;
    const currentMeanSec = recentMeanMs / 1000;

    // Choose realistic Sub-X target
    const targetSec =
      currentMeanSec > 30
        ? Math.floor(currentMeanSec / 5) * 5
        : Math.max(5, Math.floor(currentMeanSec));
    const targetMs = targetSec * 1000;

    // Linear regression: x = 0..n-1, y = t
    let sumX = 0;
    let sumY = 0;
    let sumXY = 0;
    let sumXX = 0;
    for (let i = 0; i < n; i++) {
      const x = i;
      const y = recent[i].t;
      sumX += x;
      sumY += y;
      sumXY += x * y;
      sumXX += x * x;
    }
    const denom = n * sumXX - sumX * sumX;
    const slope = denom !== 0 ? (n * sumXY - sumX * sumY) / denom : 0; // ms per solve
    const intercept = (sumY - slope * sumX) / n;
    const predictedCurrent = intercept + slope * (n - 1);

    if (slope < -12) {
      const msLeft = Math.max(0, predictedCurrent - targetMs);
      const solvesNeeded = Math.max(1, Math.ceil(msLeft / Math.abs(slope)));
      nextMilestone = {
        targetSec,
        currentMeanSec,
        estimatedSolvesNeeded: solvesNeeded,
        trendDirection: 'improving',
        message: `Với đà nhanh hơn ~${Math.abs(slope / 1000).toFixed(2)}s mỗi lần giải, bạn có thể chạm mốc Sub-${targetSec} sau khoảng ${solvesNeeded} lần giải nữa!`,
      };
    } else if (slope <= 15) {
      nextMilestone = {
        targetSec,
        currentMeanSec,
        estimatedSolvesNeeded: null,
        trendDirection: 'plateau',
        message: `Tốc độ đang đi ngang quanh ${currentMeanSec.toFixed(2)}s. Để bứt phá sang Sub-${targetSec}, hãy tập trung tối ưu Cross + 1 cặp F2L khi quan sát 15s.`,
      };
    } else {
      nextMilestone = {
        targetSec,
        currentMeanSec,
        estimatedSolvesNeeded: null,
        trendDirection: 'slowing',
        message: `Nhịp giải gần đây hơi chậm lại (có thể do mỏi tay hoặc thử công thức mới). Hãy nghỉ ngắn hoặc chạy vài lượt chậm rãi để lấy lại cảm giác.`,
      };
    }
  }

  return {
    progressPct,
    progressWindowLabel,
    consistencyScore,
    consistencyLabel,
    consistencyAdvice,
    outliers: outliers.slice(0, 6),
    nextMilestone,
  };
}
