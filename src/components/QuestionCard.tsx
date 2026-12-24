import { useState } from 'react';
import type { Question } from '../lib/types';

interface QuestionCardProps {
  question: Question;
  index: number;
}

export function QuestionCard({ question, index }: QuestionCardProps) {
  const [revealed, setRevealed] = useState(false);
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    const text = `${question.prompt}\n${question.answer}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      setCopied(false);
    }
  };

  return (
    <li className="card">
      <div className="card__head">
        <span className="card__index">{index + 1}</span>
        <p className="card__prompt">{question.prompt}</p>
      </div>
      <div className="card__actions">
        <button type="button" onClick={() => setRevealed((value) => !value)}>
          {revealed ? 'Hide answer' : 'Show answer'}
        </button>
        <button type="button" onClick={copy}>
          {copied ? 'Copied' : 'Copy'}
        </button>
      </div>
      {revealed && <p className="card__answer">{question.answer}</p>}
    </li>
  );
}
