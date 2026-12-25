import { describe, expect, it } from 'vitest';
import { currentCardId, gradeCard, remaining, startSession } from './session';

describe('deck session', () => {
  it('walks the queue in order', () => {
    let state = startSession(['a', 'b', 'c']);
    expect(currentCardId(state)).toBe('a');
    state = gradeCard(state, 'a', 'known');
    expect(currentCardId(state)).toBe('b');
    state = gradeCard(state, 'b', 'known');
    state = gradeCard(state, 'c', 'known');
    expect(state.done).toBe(true);
    expect(currentCardId(state)).toBeNull();
    expect(state.stats).toEqual({ seen: 3, known: 3, relearned: 0, again: 0 });
  });

  it('sends a "don\'t know" card to the back of the session', () => {
    let state = startSession(['a', 'b']);
    state = gradeCard(state, 'a', 'unknown');
    expect(currentCardId(state)).toBe('b');
    // b is still waiting and a has to come back: two presentations left
    expect(remaining(state)).toBe(2);
    state = gradeCard(state, 'b', 'known');
    // the relearn list becomes the new queue
    expect(currentCardId(state)).toBe('a');
    expect(state.done).toBe(false);
    state = gradeCard(state, 'a', 'known');
    expect(state.done).toBe(true);
    expect(state.stats).toEqual({ seen: 2, known: 1, relearned: 1, again: 1 });
  });

  it('counts a card once however many times it comes back', () => {
    let state = startSession(['a']);
    state = gradeCard(state, 'a', 'unknown');
    state = gradeCard(state, 'a', 'unknown');
    expect(state.stats.seen).toBe(1);
    expect(state.stats.again).toBe(2);
    expect(currentCardId(state)).toBe('a');
    state = gradeCard(state, 'a', 'known');
    expect(state.stats.relearned).toBe(1);
    expect(state.done).toBe(true);
  });

  it('ends an empty deck immediately', () => {
    const state = startSession([]);
    expect(state.done).toBe(true);
    expect(remaining(state)).toBe(0);
  });

  it('ignores a grade once the deck is finished', () => {
    let state = startSession(['a']);
    state = gradeCard(state, 'a', 'known');
    const after = gradeCard(state, 'a', 'known');
    expect(after).toBe(state);
  });
});
