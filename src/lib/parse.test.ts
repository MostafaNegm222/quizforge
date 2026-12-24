import { describe, expect, it } from 'vitest';
import { parseQuestions } from './parse';

describe('parseQuestions', () => {
  it('reads plain question and answer blocks', () => {
    const raw = 'Q: What is a closure?\nA: A function that keeps access to its outer scope.\n\nQ: What is hoisting?\nA: Declarations moving to the top of their scope.';
    expect(parseQuestions(raw)).toEqual([
      { prompt: 'What is a closure?', answer: 'A function that keeps access to its outer scope.' },
      { prompt: 'What is hoisting?', answer: 'Declarations moving to the top of their scope.' },
    ]);
  });

  it('copes with bold markers, numbering and a chatty preamble', () => {
    const raw = [
      'Sure! Here are some questions:',
      '',
      '**Question 1:** What does `Array.prototype.map` return?',
      '**Answer:** A new array of the same length.',
      '',
      '**Question 2:** What does `reduce` need as a second argument?',
      '**Answer:** The starting value of the accumulator.',
    ].join('\n');
    const parsed = parseQuestions(raw);
    expect(parsed).toHaveLength(2);
    expect(parsed[0].prompt).toBe('What does `Array.prototype.map` return?');
    expect(parsed[1].answer).toBe('The starting value of the accumulator.');
  });

  it('splits a question and its answer when they share a line', () => {
    const parsed = parseQuestions('Q: Why index a foreign key? A: So joins stay fast.');
    expect(parsed).toEqual([{ prompt: 'Why index a foreign key?', answer: 'So joins stay fast.' }]);
  });

  it('keeps answers that run over several lines', () => {
    const parsed = parseQuestions('Q: Why index a foreign key?\nA: Joins get faster.\nThe planner can also use it for sorting.');
    expect(parsed[0].answer).toBe('Joins get faster. The planner can also use it for sorting.');
  });

  it('drops blocks that never got an answer', () => {
    const parsed = parseQuestions('Q: First?\nA: Yes.\n\nQ: Second?');
    expect(parsed).toHaveLength(1);
    expect(parsed[0].prompt).toBe('First?');
  });

  it('returns nothing for empty or unusable replies', () => {
    expect(parseQuestions('')).toEqual([]);
    expect(parseQuestions('I cannot help with that request.')).toEqual([]);
  });
});
