import { describe, expect, it } from 'vitest';
import { buildPrompt, MAX_TOPIC_LENGTH, normalizeTopic } from './prompt';

describe('normalizeTopic', () => {
  it('collapses whitespace and trims', () => {
    expect(normalizeTopic('  sql   joins \n')).toBe('sql joins');
  });

  it('caps very long input', () => {
    expect(normalizeTopic('a'.repeat(300))).toHaveLength(MAX_TOPIC_LENGTH);
  });
});

describe('buildPrompt', () => {
  it('names the topic, the level and the number of questions', () => {
    const prompt = buildPrompt('TCP handshake', 'hard', 4);
    expect(prompt).toContain('"TCP handshake"');
    expect(prompt).toContain('hard difficulty');
    expect(prompt).toContain('4 practice questions');
  });

  it('never asks for more than ten questions', () => {
    expect(buildPrompt('css grid', 'easy', 50)).toContain('10 practice questions');
  });

  it('states the answer layout the parser depends on', () => {
    const prompt = buildPrompt('closures', 'medium', 3);
    expect(prompt).toContain('Q: <question>');
    expect(prompt).toContain('A: <answer>');
  });

  it('refuses an empty topic and a nonsense count', () => {
    expect(() => buildPrompt('   ', 'easy', 3)).toThrow(/topic/i);
    expect(() => buildPrompt('css', 'easy', 0)).toThrow(/at least one/i);
  });
});
