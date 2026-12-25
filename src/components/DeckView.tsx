import { useEffect, useMemo, useRef, useState } from 'react';
import { currentCardId, gradeCard, remaining, startSession } from '../lib/session';
import type { DeckState } from '../lib/session';
import { dueQuestions, formatDue, nextDueAt } from '../lib/srs';
import type { Grade } from '../lib/srs';
import type { Question, QuestionSet } from '../lib/types';

const SWIPE_THRESHOLD = 110;
const LEAVE_MS = 240;

interface DeckViewProps {
  set: QuestionSet;
  onGrade: (questionId: string, grade: Grade) => void;
  onExit: () => void;
}

export function DeckView({ set, onGrade, onExit }: DeckViewProps) {
  const due = useMemo(() => {
    const dueCards = dueQuestions(set.questions, set.progress ?? {});
    return dueCards.length > 0 ? dueCards : set.questions;
  }, [set]);

  const byId = useMemo(() => {
    const map = new Map<string, Question>();
    set.questions.forEach((question) => map.set(question.id, question));
    return map;
  }, [set.questions]);

  const [state, setState] = useState<DeckState>(() => startSession(due.map((question) => question.id)));
  const [flipped, setFlipped] = useState(false);
  const [drag, setDrag] = useState({ dx: 0, dy: 0, active: false });
  const [leaving, setLeaving] = useState<'left' | 'right' | null>(null);
  const pointer = useRef<{ x: number; y: number; moved: boolean } | null>(null);
  const timer = useRef<number | null>(null);

  useEffect(() => () => {
    if (timer.current !== null) window.clearTimeout(timer.current);
  }, []);

  const cardId = currentCardId(state);
  const card = cardId ? byId.get(cardId) : null;

  const commit = (grade: Grade) => {
    if (!cardId || leaving) return;
    const direction = grade === 'known' ? 'right' : 'left';
    setLeaving(direction);
    timer.current = window.setTimeout(() => {
      onGrade(cardId, grade);
      setState((current) => gradeCard(current, cardId, grade));
      setFlipped(false);
      setDrag({ dx: 0, dy: 0, active: false });
      setLeaving(null);
    }, LEAVE_MS);
  };

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.target instanceof HTMLElement && ['INPUT', 'TEXTAREA', 'SELECT'].includes(event.target.tagName)) return;
      if (event.key === 'ArrowRight') {
        event.preventDefault();
        commit('known');
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault();
        commit('unknown');
      } else if (event.key === ' ' || event.key === 'Enter') {
        event.preventDefault();
        setFlipped((value) => !value);
      } else if (event.key === 'Escape') {
        onExit();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const onPointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (leaving) return;
    pointer.current = { x: event.clientX, y: event.clientY, moved: false };
    setDrag({ dx: 0, dy: 0, active: true });
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const onPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const start = pointer.current;
    if (!start) return;
    const dx = event.clientX - start.x;
    const dy = event.clientY - start.y;
    if (Math.abs(dx) > 6 || Math.abs(dy) > 6) start.moved = true;
    setDrag({ dx, dy, active: true });
  };

  const onPointerUp = () => {
    const start = pointer.current;
    pointer.current = null;
    if (!start) return;
    if (!start.moved) {
      setFlipped((value) => !value);
      setDrag({ dx: 0, dy: 0, active: false });
      return;
    }
    if (drag.dx > SWIPE_THRESHOLD) {
      commit('known');
      return;
    }
    if (drag.dx < -SWIPE_THRESHOLD) {
      commit('unknown');
      return;
    }
    setDrag({ dx: 0, dy: 0, active: false });
  };

  const upcoming = state.queue.slice(state.index + 1, state.index + 3);
  const nextDue = nextDueAt(set.questions, set.progress ?? {});
  const strength = Math.min(1, Math.abs(drag.dx) / SWIPE_THRESHOLD);

  if (state.done) {
    return (
      <section className="study">
        <div className="study__summary">
          <p className="study__eyebrow">Session complete</p>
          <h2>{set.topic}</h2>
          <dl className="scoreboard">
            <div>
              <dt>Seen</dt>
              <dd>{state.stats.seen}</dd>
            </div>
            <div>
              <dt>Known</dt>
              <dd>{state.stats.known}</dd>
            </div>
            <div>
              <dt>Relearned</dt>
              <dd>{state.stats.relearned}</dd>
            </div>
            <div>
              <dt>Next due</dt>
              <dd>{formatDue(nextDue)}</dd>
            </div>
          </dl>
          <p className="study__hint">
            Cards you marked “don’t know” come back in ten minutes, then one day, then six, and after that by the ease
            each card earned.
          </p>
          <div className="study__actions">
            <button
              type="button"
              className="primary"
              onClick={() => {
                setState(startSession(due.map((question) => question.id)));
                setFlipped(false);
              }}
            >
              Study again
            </button>
            <button type="button" onClick={onExit}>
              Back to library
            </button>
          </div>
        </div>
      </section>
    );
  }

  const topTransform = leaving
    ? `translate3d(${leaving === 'right' ? 900 : -900}px, ${drag.dy * 0.2}px, 0) rotate(${leaving === 'right' ? 24 : -24}deg)`
    : `translate3d(${drag.dx}px, ${drag.dy * 0.35}px, 0) rotate(${drag.dx / 24}deg)`;

  return (
    <section className="study">
      <header className="study__bar">
        <button type="button" className="ghost" onClick={onExit}>
          ← Library
        </button>
        <div className="study__topic">
          <strong>{set.topic}</strong>
          <span>
            {remaining(state)} left · next due {formatDue(nextDue)}
          </span>
        </div>
        <dl className="study__counters">
          <div>
            <dt>Seen</dt>
            <dd>{state.stats.seen}</dd>
          </div>
          <div>
            <dt>Known</dt>
            <dd>{state.stats.known}</dd>
          </div>
          <div>
            <dt>Relearned</dt>
            <dd>{state.stats.relearned}</dd>
          </div>
        </dl>
      </header>

      <div className="deck" aria-live="polite">
        {upcoming
          .slice()
          .reverse()
          .map((id, depth) => {
            const behind = byId.get(id);
            if (!behind) return null;
            return (
              <article
                key={`behind-${id}`}
                className="card3d card3d--behind"
                style={{ transform: `translate3d(0, ${(depth + 1) * 16}px, 0) scale(${1 - (depth + 1) * 0.03})` }}
              >
                <div className="card3d__inner">
                  <div className="card3d__face card3d__face--front">
                    <p className="card3d__prompt">{behind.prompt}</p>
                  </div>
                </div>
              </article>
            );
          })}

        {card && (
          <article
            className={`card3d card3d--top${flipped ? ' is-flipped' : ''}${leaving ? ' is-leaving' : ''}`}
            style={{ transform: topTransform, transition: drag.active && !leaving ? 'none' : undefined }}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={onPointerUp}
            data-testid="deck-top-card"
          >
            <div className="card3d__inner">
              <div className="card3d__face card3d__face--front">
                <p className="card3d__eyebrow">Question</p>
                <p className="card3d__prompt">{card.prompt}</p>
                <p className="card3d__hint">Tap to flip · drag right if you know it · left if you don’t</p>
              </div>
              <div className="card3d__face card3d__face--back">
                <p className="card3d__eyebrow">Answer</p>
                <p className="card3d__answer">{card.answer}</p>
              </div>
            </div>
            <span className="swipe-badge swipe-badge--know" style={{ opacity: drag.dx > 0 ? strength : 0 }}>
              Know
            </span>
            <span className="swipe-badge swipe-badge--again" style={{ opacity: drag.dx < 0 ? strength : 0 }}>
              Again
            </span>
          </article>
        )}
      </div>

      <div className="study__controls">
        <button type="button" className="judge judge--again" onClick={() => commit('unknown')}>
          Don’t know <kbd>←</kbd>
        </button>
        <button type="button" className="judge judge--flip" onClick={() => setFlipped((value) => !value)}>
          Flip <kbd>space</kbd>
        </button>
        <button type="button" className="judge judge--know" onClick={() => commit('known')}>
          Know <kbd>→</kbd>
        </button>
      </div>
    </section>
  );
}
