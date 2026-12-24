import type { QuestionSet } from './types';

export const STORAGE_KEY = 'quizforge.sets.v1';
export const MAX_SETS = 25;

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

function defaultStorage(): StorageLike | null {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}

export function newId(): string {
  const webCrypto = globalThis.crypto;
  if (webCrypto && typeof webCrypto.randomUUID === 'function') return webCrypto.randomUUID();
  return `id-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

function isQuestionSet(value: unknown): value is QuestionSet {
  if (typeof value !== 'object' || value === null) return false;
  const candidate = value as Partial<QuestionSet>;
  return (
    typeof candidate.id === 'string' &&
    typeof candidate.topic === 'string' &&
    typeof candidate.createdAt === 'string' &&
    Array.isArray(candidate.questions)
  );
}

/** Read the saved library. Bad or half-written data is dropped, never thrown at the UI. */
export function loadSets(storage: StorageLike | null = defaultStorage()): QuestionSet[] {
  if (!storage) return [];
  const raw = storage.getItem(STORAGE_KEY);
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isQuestionSet);
  } catch {
    return [];
  }
}

export function saveSets(sets: QuestionSet[], storage: StorageLike | null = defaultStorage()): void {
  if (!storage) return;
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(sets.slice(0, MAX_SETS)));
  } catch {
    // A full or blocked storage must not take the page down with it.
  }
}

/** Add a set to the front of the library, keeping the newest MAX_SETS. */
export function upsertSet(
  sets: QuestionSet[],
  set: QuestionSet,
  storage: StorageLike | null = defaultStorage(),
): QuestionSet[] {
  const next = [set, ...sets.filter((existing) => existing.id !== set.id)].slice(0, MAX_SETS);
  saveSets(next, storage);
  return next;
}

export function removeSet(
  sets: QuestionSet[],
  id: string,
  storage: StorageLike | null = defaultStorage(),
): QuestionSet[] {
  const next = sets.filter((set) => set.id !== id);
  saveSets(next, storage);
  return next;
}

export function exportMarkdown(set: QuestionSet): string {
  const lines = [`# ${set.topic}`, '', `${set.difficulty} difficulty · ${set.questions.length} questions`, ''];
  set.questions.forEach((question, index) => {
    lines.push(`${index + 1}. ${question.prompt}`);
    lines.push(`   ${question.answer}`);
    lines.push('');
  });
  return lines.join('\n').trimEnd() + '\n';
}
