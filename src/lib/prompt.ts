import type { Difficulty } from './types';

export const MAX_TOPIC_LENGTH = 120;

/** Trim and bound a topic so a stray paste cannot blow up the request URL. */
export function normalizeTopic(topic: string): string {
  return topic.replace(/\s+/g, ' ').trim().slice(0, MAX_TOPIC_LENGTH);
}

/**
 * Build the instruction sent to the model. The format is spelled out because the
 * app parses the reply: loose prose would be thrown away by parseQuestions.
 */
export function buildPrompt(topic: string, difficulty: Difficulty, count: number): string {
  const clean = normalizeTopic(topic);
  if (!clean) throw new Error('A topic is required.');
  if (!Number.isFinite(count) || count < 1) throw new Error('Ask for at least one question.');
  const total = Math.min(Math.floor(count), 10);
  return [
    `Write ${total} practice questions about "${clean}" at ${difficulty} difficulty.`,
    'Use exactly this layout, one block per question, with nothing before the first block:',
    'Q: <question>',
    'A: <answer>',
    'Keep each question to one or two sentences and each answer under 60 words.',
    'Do not number the questions, do not add commentary, and do not use markdown headings.',
  ].join('\n');
}
