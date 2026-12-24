import type { ParsedQuestion } from './types';

const QUESTION_START = /^\s*(?:[-*]\s*)?(?:#{1,6}\s*)?(?:\*\*)?Q(?:uestion)?\s*\d*\s*[:.)-]/i;
const ANSWER_START = /^\s*(?:[-*]\s*)?(?:\*\*)?A(?:nswer)?\s*\d*\s*[:.)-]/i;

function strip(line: string, marker: RegExp): string {
  return line
    .replace(marker, '')
    .replace(/\*\*/g, '')
    .replace(/^\s*[-*]\s*/, '')
    .trim();
}

const INLINE_ANSWER = /\s(?:A|Answer)\s*\d*\s*[:.)-]\s+/i;

/** Some replies put the answer on the question's own line: split that out. */
function splitInline(text: string): { question: string; answer: string | null } {
  const match = INLINE_ANSWER.exec(text);
  if (!match || match.index === undefined) return { question: text, answer: null };
  return {
    question: text.slice(0, match.index).trim(),
    answer: text.slice(match.index + match[0].length).trim(),
  };
}

/**
 * Turn a free-form model reply into question/answer pairs.
 * Models drift: they bold the markers, number them, or open with a sentence.
 * Anything before the first question is dropped, and blocks missing an answer
 * are discarded rather than guessed at.
 */
export function parseQuestions(raw: string): ParsedQuestion[] {
  if (!raw) return [];
  const out: ParsedQuestion[] = [];
  let prompt: string[] | null = null;
  let answer: string[] = [];

  const flush = () => {
    if (!prompt) return;
    const question = prompt.join(' ').replace(/\s+/g, ' ').trim();
    const response = answer.join(' ').replace(/\s+/g, ' ').trim();
    if (question && response) out.push({ prompt: question, answer: response });
    prompt = null;
    answer = [];
  };

  for (const line of raw.replace(/\r\n?/g, '\n').split('\n')) {
    if (QUESTION_START.test(line)) {
      flush();
      const inline = splitInline(strip(line, QUESTION_START));
      prompt = [inline.question];
      if (inline.answer) answer = [inline.answer];
      continue;
    }
    if (prompt && ANSWER_START.test(line)) {
      answer.push(strip(line, ANSWER_START));
      continue;
    }
    if (!prompt || !line.trim()) continue;
    if (answer.length > 0) answer.push(line.trim());
    else prompt.push(line.trim());
  }
  flush();
  return out;
}
