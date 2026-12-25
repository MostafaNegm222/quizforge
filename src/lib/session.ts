import type { Grade } from './srs';

/**
 * The deck is a small state machine so the rules stay testable without a browser:
 * every card is presented once from the queue; a card marked "don't know" goes to the
 * back of a relearn list and is shown again after the rest of the queue has been seen.
 * The session ends when the queue and the relearn list are both empty.
 */
export interface SessionStats {
  seen: number;
  known: number;
  relearned: number;
  again: number;
}

export interface DeckState {
  queue: string[];
  index: number;
  relearn: string[];
  firstGrade: Record<string, Grade>;
  stats: SessionStats;
  done: boolean;
}

export function startSession(cardIds: string[]): DeckState {
  return {
    queue: [...cardIds],
    index: 0,
    relearn: [],
    firstGrade: {},
    stats: { seen: 0, known: 0, relearned: 0, again: 0 },
    done: cardIds.length === 0,
  };
}

export function currentCardId(state: DeckState): string | null {
  if (state.done) return null;
  return state.queue[state.index] ?? null;
}

export function remaining(state: DeckState): number {
  if (state.done) return 0;
  return state.queue.length - state.index + state.relearn.length;
}

export function gradeCard(state: DeckState, id: string, grade: Grade): DeckState {
  if (state.done) return state;

  const firstGrade = state.firstGrade[id] ?? grade;
  const stats: SessionStats = { ...state.stats, seen: state.stats.seen + (state.firstGrade[id] ? 0 : 1) };

  if (grade === 'known') {
    if (!state.firstGrade[id]) stats.known += 1;
    else if (state.firstGrade[id] === 'unknown') stats.relearned += 1;
  } else {
    stats.again += 1;
  }

  const relearn = grade === 'unknown' ? [...state.relearn, id] : state.relearn;
  const nextIndex = state.index + 1;
  const finishedQueue = nextIndex >= state.queue.length;

  if (finishedQueue && relearn.length === 0) {
    return {
      queue: state.queue,
      index: state.queue.length,
      relearn: [],
      firstGrade: { ...state.firstGrade, [id]: firstGrade },
      stats,
      done: true,
    };
  }

  if (finishedQueue) {
    return {
      queue: relearn,
      index: 0,
      relearn: [],
      firstGrade: { ...state.firstGrade, [id]: firstGrade },
      stats,
      done: false,
    };
  }

  return {
    queue: state.queue,
    index: nextIndex,
    relearn,
    firstGrade: { ...state.firstGrade, [id]: firstGrade },
    stats,
    done: false,
  };
}
