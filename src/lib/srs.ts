import type { CardProgress, Question } from './types';

/**
 * Scheduling is SM-2 with the rough edges sanded off:
 * - "known" bumps ease by 0.1 (capped at 3.0) and grows the interval 1 day, 6 days, then interval × ease.
 * - "unknown" drops ease by 0.2 (floored at 1.3), resets the repetition count and makes the card due again
 *   in ten minutes, which is what puts it back into the current session's queue.
 * The interval and ease live on the card, so the next session starts where this one stopped.
 */
export const DEFAULT_EASE = 2.5;
export const MIN_EASE = 1.3;
export const MAX_EASE = 3;
export const MAX_INTERVAL_DAYS = 365;
export const RELEARN_MINUTES = 10;

const MINUTE = 60 * 1000;
const DAY = 24 * 60 * MINUTE;

export type Grade = 'known' | 'unknown';

export function newProgress(now: Date = new Date()): CardProgress {
  return {
    intervalDays: 0,
    ease: DEFAULT_EASE,
    reps: 0,
    lapses: 0,
    dueAt: now.toISOString(),
    lastReviewedAt: null,
    status: 'new',
  };
}

function addDays(now: Date, days: number): string {
  return new Date(now.getTime() + days * DAY).toISOString();
}

export function reviewCard(progress: CardProgress, grade: Grade, now: Date = new Date()): CardProgress {
  if (grade === 'known') {
    const ease = Math.min(MAX_EASE, progress.ease + 0.1);
    const reps = progress.reps + 1;
    const intervalDays =
      reps === 1 ? 1 : reps === 2 ? 6 : Math.min(MAX_INTERVAL_DAYS, Math.round(Math.max(progress.intervalDays, 1) * ease));
    return {
      intervalDays,
      ease,
      reps,
      lapses: progress.lapses,
      dueAt: addDays(now, intervalDays),
      lastReviewedAt: now.toISOString(),
      status: 'review',
    };
  }

  return {
    intervalDays: 0,
    ease: Math.max(MIN_EASE, progress.ease - 0.2),
    reps: 0,
    lapses: progress.lapses + 1,
    dueAt: new Date(now.getTime() + RELEARN_MINUTES * MINUTE).toISOString(),
    lastReviewedAt: now.toISOString(),
    status: 'learning',
  };
}

export function progressFor(
  progress: Record<string, CardProgress>,
  id: string,
  now: Date = new Date(),
): CardProgress {
  return progress[id] ?? newProgress(now);
}

/** Cards that are new or whose due time has passed. */
export function dueQuestions(
  questions: Question[],
  progress: Record<string, CardProgress>,
  now: Date = new Date(),
): Question[] {
  return questions.filter((question) => {
    const card = progress[question.id];
    if (!card) return true;
    return new Date(card.dueAt).getTime() <= now.getTime();
  });
}

export function nextDueAt(
  questions: Question[],
  progress: Record<string, CardProgress>,
  now: Date = new Date(),
): string | null {
  const times = questions
    .map((question) => progress[question.id]?.dueAt)
    .filter((value): value is string => typeof value === 'string')
    .map((value) => new Date(value).getTime())
    .filter((value) => Number.isFinite(value) && value > now.getTime());
  if (times.length === 0) return null;
  return new Date(Math.min(...times)).toISOString();
}

/** Short, human phrasing for a due date: "now", "in 10m", "in 3d". */
export function formatDue(dueAt: string | null, now: Date = new Date()): string {
  if (!dueAt) return 'nothing scheduled';
  const delta = new Date(dueAt).getTime() - now.getTime();
  if (!Number.isFinite(delta)) return 'nothing scheduled';
  if (delta <= 0) return 'now';
  const minutes = Math.round(delta / MINUTE);
  if (minutes < 60) return `in ${Math.max(1, minutes)}m`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `in ${hours}h`;
  const days = Math.round(hours / 24);
  return `in ${days}d`;
}
