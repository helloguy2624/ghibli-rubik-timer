export type SrsRating = 1 | 2 | 3; // 1 = Quên, 2 = Hơi khựng, 3 = Mượt

export interface SrsCardState {
  interval: number; // days (0 = due same day / 10 mins)
  easeFactor: number;
  nextReview: number; // epoch ms
  reps: number;
  lastRatedAt: number;
}

const DAY_MS = 24 * 60 * 60 * 1000;
const TEN_MIN_MS = 10 * 60 * 1000;

export function rateSrsCard(
  prev: SrsCardState | undefined,
  rating: SrsRating,
  now = Date.now()
): SrsCardState {
  const baseEf = prev?.easeFactor ?? 2.5;
  const prevInterval = prev?.interval ?? 0;
  const prevReps = prev?.reps ?? 0;

  if (rating === 1) {
    // Quên (Forgot): reset reps, re-queue in 10 minutes
    return {
      interval: 0,
      easeFactor: Math.max(1.3, Number((baseEf - 0.2).toFixed(2))),
      nextReview: now + TEN_MIN_MS,
      reps: 0,
      lastRatedAt: now,
    };
  }

  if (rating === 2) {
    // Hơi khựng (Hard): modest growth
    const nextInterval = prevReps === 0 ? 1 : Math.max(1, Math.round(prevInterval * 1.25));
    return {
      interval: nextInterval,
      easeFactor: Math.max(1.3, Number((baseEf - 0.05).toFixed(2))),
      nextReview: now + nextInterval * DAY_MS,
      reps: prevReps + 1,
      lastRatedAt: now,
    };
  }

  // 3 = Mượt (Easy/Good): SM-2 exponential spacing
  const nextInterval =
    prevReps === 0 ? 1 : prevReps === 1 ? 4 : Math.max(2, Math.round(prevInterval * baseEf));
  return {
    interval: nextInterval,
    easeFactor: Math.min(3.2, Number((baseEf + 0.1).toFixed(2))),
    nextReview: now + nextInterval * DAY_MS,
    reps: prevReps + 1,
    lastRatedAt: now,
  };
}

export function isDueForReview(card: SrsCardState | undefined, now = Date.now()): boolean {
  if (!card) return true; // New / unreviewed case
  return card.nextReview <= now;
}

export function formatNextReviewLabel(card: SrsCardState | undefined, now = Date.now()): string {
  if (!card) return 'Chưa học';
  const diff = card.nextReview - now;
  if (diff <= 0) return 'Đến hạn ôn ngay';
  if (diff < 60 * 60 * 1000) return `Ôn sau ${Math.max(1, Math.ceil(diff / 60000))} phút`;
  if (diff < DAY_MS) return `Ôn sau ${Math.ceil(diff / (60 * 60 * 1000))} giờ`;
  return `Ôn sau ${card.interval} ngày`;
}
