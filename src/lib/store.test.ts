import { beforeEach, describe, expect, it } from 'vitest';
import { exportMarkdown, loadSets, MAX_SETS, removeSet, STORAGE_KEY, upsertSet } from './store';
import type { QuestionSet } from './types';

class MemoryStorage {
  private data = new Map<string, string>();

  getItem(key: string): string | null {
    const value = this.data.get(key);
    return value === undefined ? null : value;
  }

  setItem(key: string, value: string): void {
    this.data.set(key, value);
  }

  removeItem(key: string): void {
    this.data.delete(key);
  }
}

function makeSet(id: string, topic = 'closures'): QuestionSet {
  return {
    id,
    topic,
    difficulty: 'medium',
    createdAt: '2026-12-24T00:00:00.000Z',
    questions: [{ id: `${id}-q1`, prompt: 'What is a closure?', answer: 'A function with its scope.' }],
  };
}

describe('set storage', () => {
  let storage: MemoryStorage;

  beforeEach(() => {
    storage = new MemoryStorage();
  });

  it('writes the newest set to the front and persists it', () => {
    let sets = upsertSet([], makeSet('a'), storage);
    sets = upsertSet(sets, makeSet('b'), storage);
    expect(sets.map((set) => set.id)).toEqual(['b', 'a']);
    expect(loadSets(storage).map((set) => set.id)).toEqual(['b', 'a']);
  });

  it('replaces a set with the same id instead of duplicating it', () => {
    const sets = upsertSet([makeSet('a')], { ...makeSet('a'), topic: 'updated' }, storage);
    expect(sets).toHaveLength(1);
    expect(sets[0].topic).toBe('updated');
  });

  it('keeps the library bounded', () => {
    let sets: QuestionSet[] = [];
    for (let index = 0; index < MAX_SETS + 5; index += 1) {
      sets = upsertSet(sets, makeSet(`set-${index}`), storage);
    }
    expect(sets).toHaveLength(MAX_SETS);
    expect(loadSets(storage)).toHaveLength(MAX_SETS);
  });

  it('removes a set', () => {
    const sets = removeSet([makeSet('a'), makeSet('b')], 'a', storage);
    expect(sets.map((set) => set.id)).toEqual(['b']);
    expect(loadSets(storage).map((set) => set.id)).toEqual(['b']);
  });

  it('survives corrupted or foreign data', () => {
    storage.setItem(STORAGE_KEY, '{not json');
    expect(loadSets(storage)).toEqual([]);

    storage.setItem(STORAGE_KEY, JSON.stringify([{ id: 1 }, null, 'nope']));
    expect(loadSets(storage)).toEqual([]);
  });

  it('does nothing without storage', () => {
    expect(loadSets(null)).toEqual([]);
    expect(() => upsertSet([], makeSet('a'), null)).not.toThrow();
  });
});

describe('exportMarkdown', () => {
  it('writes a readable study sheet', () => {
    const markdown = exportMarkdown(makeSet('a'));
    expect(markdown).toContain('# closures');
    expect(markdown).toContain('medium difficulty · 1 questions');
    expect(markdown).toContain('1. What is a closure?');
    expect(markdown).toContain('A function with its scope.');
  });
});
