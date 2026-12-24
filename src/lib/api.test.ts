import { describe, expect, it, vi } from 'vitest';
import { GenerateError, generateQuestions } from './api';
import { DEMO_QUESTIONS } from './providers/demo';
import type { EndpointConfig } from './types';

const endpoint: EndpointConfig = { baseUrl: 'https://api.example.com/v1', model: 'test-model', apiKey: 'k' };

function chatResponse(content: string, status = 200) {
  return new Response(JSON.stringify({ choices: [{ message: { content } }] }), { status });
}

describe('generateQuestions', () => {
  it('serves the offline demo set without touching the network', async () => {
    const fetchImpl = vi.fn();
    const questions = await generateQuestions({
      provider: 'demo',
      endpoint,
      topic: 'closures',
      difficulty: 'easy',
      count: 2,
      fetchImpl: fetchImpl as unknown as typeof fetch,
    });
    expect(questions).toHaveLength(2);
    expect(questions[0].prompt).toBe(DEMO_QUESTIONS[0].prompt);
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it('stops before the network when the endpoint settings are incomplete', async () => {
    const fetchImpl = vi.fn();
    await expect(
      generateQuestions({
        provider: 'endpoint',
        endpoint: { baseUrl: '', model: '', apiKey: '' },
        topic: 'closures',
        difficulty: 'easy',
        count: 2,
        fetchImpl: fetchImpl as unknown as typeof fetch,
      }),
    ).rejects.toBeInstanceOf(GenerateError);
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it('returns parsed questions from the endpoint', async () => {
    const fetchImpl = vi.fn(async () => chatResponse('Q: What is a closure?\nA: A function with its scope.'));
    const questions = await generateQuestions({
      provider: 'endpoint',
      endpoint,
      topic: 'closures',
      difficulty: 'easy',
      count: 3,
      fetchImpl: fetchImpl as unknown as typeof fetch,
    });
    expect(questions).toEqual([{ prompt: 'What is a closure?', answer: 'A function with its scope.' }]);
  });

  it('passes the endpoint status through on failure', async () => {
    const fetchImpl = vi.fn(async () => new Response('nope', { status: 401 }));
    await expect(
      generateQuestions({
        provider: 'endpoint',
        endpoint,
        topic: 'closures',
        difficulty: 'easy',
        count: 2,
        fetchImpl: fetchImpl as unknown as typeof fetch,
      }),
    ).rejects.toMatchObject({ name: 'GenerateError', status: 401 });
  });
});
