import { describe, expect, it } from 'vitest';
import {
  DEFAULT_EASE,
  dueQuestions,
  formatDue,
  MAX_EASE,
  MIN_EASE,
  newProgress,
  nextDueAt,
  reviewCard,
} from './srs';
import type { CardProgress, Question } from './types';

const now = new Date('2026-12-24T18:00:00.000Z');
const later = (days: number) => new Date(now.getTime() + days * 24 * 60 * 60 * 1000);

function known(progress: CardProgress, at = now) {
  return reviewCard(progress, 'known', at);
}

describe('reviewCard, known', () => {
  it('starts a new card at one day and bumps ease by 0.1', () => {
    const card = known(newProgress(now));
    expect(card.intervalDays).toBe(1);
    expect(card.ease).toBeCloseTo(DEFAULT_EASE + 0.1, 5);
    expect(card.reps).toBe(1);
    expect(card.status).toBe('review');
    expect(card.dueAt).toBe(later(1).toISOString());
  });

  it('moves to six days on the second success', () => {
    const card = known(known(newProgress(now)));
    expect(card.intervalDays).toBe(6);
    expect(card.reps).toBe(2);
  });

  it('multiplies by ease from the third success on', () => {
    const third = known(known(known(newProgress(now))));
    // ease after three successes is 2.8, 6 * 2.8 = 16.8 -> 17
    expect(third.ease).toBeCloseTo(2.8, 5);
    expect(third.intervalDays).toBe(17);
    const fourth = known(third);
    expect(fourth.intervalDays).toBe(Math.round(17 * 2.9));
  });

  it('never lets ease pass the ceiling or the interval pass a year', () => {
    let card = newProgress(now);
    for (let i = 0; i < 12; i += 1) card = known(card);
    expect(card.ease).toBeLessThanOrEqual(MAX_EASE);
    expect(card.intervalDays).toBeLessThanOrEqual(365);
  });
});

describe('reviewCard, unknown', () => {
  it('resets the streak, drops ease and comes back in ten minutes', () => {
    const studied = known(known(newProgress(now)));
    const lapsed = reviewCard(studied, 'unknown', now);
    expect(lapsed.reps).toBe(0);
    expect(lapsed.lapses).toBe(1);
    expect(lapsed.intervalDays).toBe(0);
    expect(lapsed.ease).toBeCloseTo(studied.ease - 0.2, 5);
    expect(lapsed.status).toBe('learning');
    expect(new Date(lapsed.dueAt).getTime() - now.getTime()).toBe(10 * 60 * 1000);
  });

  it('floors ease at 1.3', () => {
    let card = newProgress(now);
    for (let i = 0; i < 10; i += 1) card = reviewCard(card, 'unknown', now);
    expect(card.ease).toBe(MIN_EASE);
    expect(card.lapses).toBe(10);
  });

  it('after a lapse, a success starts again at one day', () => {
    const lapsed = reviewCard(known(newProgress(now)), 'unknown', now);
    const recovered = known(lapsed, later(1));
    expect(recovered.intervalDays).toBe(1);
    expect(recovered.reps).toBe(1);
  });
});

describe('due cards', () => {
  const questions: Question[] = [
    { id: 'a', prompt: 'A?', answer: 'A.' },
    { id: 'b', prompt: 'B?', answer: 'B.' },
    { id: 'c', prompt: 'C?', answer: 'C.' },
  ];

  it('treats unseen cards as due', () => {
    expect(dueQuestions(questions, {}).map((q) => q.id)).toEqual(['a', 'b', 'c']);
  });

  it('leaves scheduled cards out until their time comes', () => {
    const progress = {
      a: known(newProgress(now)), // due tomorrow
      b: reviewCard(newProgress(now), 'unknown', now), // due in ten minutes
    };
    // b only becomes due after its ten minutes, so right now just the unseen card is due
    expect(dueQuestions(questions, progress, now).map((q) => q.id)).toEqual(['c']);
    expect(dueQuestions(questions, progress, later(1)).map((q) => q.id)).toEqual(['a', 'b', 'c']);
  });

  it('reports the soonest future due time', () => {
    const progress = { a: known(newProgress(now)) };
    expect(nextDueAt(questions, progress, now)).toBe(later(1).toISOString());
    expect(nextDueAt(questions, {}, now)).toBeNull();
  });
});

describe('formatDue', () => {
  it('phrases due times in the units that fit', () => {
    expect(formatDue(null, now)).toBe('nothing scheduled');
    expect(formatDue(now.toISOString(), now)).toBe('now');
    expect(formatDue(new Date(now.getTime() + 10 * 60 * 1000).toISOString(), now)).toBe('in 10m');
    expect(formatDue(new Date(now.getTime() + 5 * 60 * 60 * 1000).toISOString(), now)).toBe('in 5h');
    expect(formatDue(later(3).toISOString(), now)).toBe('in 3d');
  });
});
