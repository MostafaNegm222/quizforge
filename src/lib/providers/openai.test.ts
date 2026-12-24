import { describe, expect, it, vi } from 'vitest';
import { EndpointError, generateWithEndpoint, testEndpoint } from './openai';
import type { EndpointConfig } from '../types';

const config: EndpointConfig = { baseUrl: 'https://api.example.com/v1/', model: 'small-model', apiKey: 'secret-key' };
const request = { topic: 'SQL joins', difficulty: 'medium' as const, count: 2 };

function reply(content: unknown, status = 200) {
  return new Response(JSON.stringify({ choices: [{ message: { content } }] }), { status });
}

describe('generateWithEndpoint', () => {
  it('posts to the chat completions path with the key and the prompt', async () => {
    const fetchImpl = vi.fn(async () => reply('Q: What is an inner join?\nA: Rows that match in both tables.'));
    const questions = await generateWithEndpoint(config, request, fetchImpl as unknown as typeof fetch);

    expect(questions).toHaveLength(1);
    const [url, init] = fetchImpl.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe('https://api.example.com/v1/chat/completions');
    expect((init.headers as Record<string, string>).Authorization).toBe('Bearer secret-key');
    const body = JSON.parse(String(init.body));
    expect(body.model).toBe('small-model');
    expect(body.messages[0].content).toContain('SQL joins');
  });

  it('leaves the Authorization header off when there is no key', async () => {
    const fetchImpl = vi.fn(async () => reply('Q: One?\nA: Two.'));
    await generateWithEndpoint({ ...config, apiKey: '' }, request, fetchImpl as unknown as typeof fetch);
    const [, init] = fetchImpl.mock.calls[0] as unknown as [string, RequestInit];
    expect((init.headers as Record<string, string>).Authorization).toBeUndefined();
  });

  it('reads content that arrives as parts', async () => {
    const fetchImpl = vi.fn(async () => reply([{ type: 'text', text: 'Q: Why index?' }, { type: 'text', text: 'A: Speed.' }]));
    const questions = await generateWithEndpoint(config, request, fetchImpl as unknown as typeof fetch);
    expect(questions[0].prompt).toBe('Why index?');
  });

  it('names the likely cause for a rejected key', async () => {
    const fetchImpl = vi.fn(async () => new Response('{}', { status: 401 }));
    await expect(generateWithEndpoint(config, request, fetchImpl as unknown as typeof fetch)).rejects.toThrow(/key/i);
  });

  it('points at the base URL for a 404', async () => {
    const fetchImpl = vi.fn(async () => new Response('{}', { status: 404 }));
    await expect(generateWithEndpoint(config, request, fetchImpl as unknown as typeof fetch)).rejects.toThrow(/base url/i);
  });

  it('rejects a body that is not JSON', async () => {
    const fetchImpl = vi.fn(async () => new Response('<html>nope</html>', { status: 200 }));
    await expect(generateWithEndpoint(config, request, fetchImpl as unknown as typeof fetch)).rejects.toThrow(/json/i);
  });

  it('rejects a reply with no question pairs', async () => {
    const fetchImpl = vi.fn(async () => reply('I am not sure what you mean.'));
    await expect(generateWithEndpoint(config, request, fetchImpl as unknown as typeof fetch)).rejects.toBeInstanceOf(EndpointError);
  });

  it('reports an unreachable server in plain words', async () => {
    const fetchImpl = vi.fn(async () => {
      throw new TypeError('Failed to fetch');
    });
    await expect(generateWithEndpoint(config, request, fetchImpl as unknown as typeof fetch)).rejects.toThrow(/could not reach/i);
  });
});

describe('testEndpoint', () => {
  it('returns the short reply', async () => {
    const fetchImpl = vi.fn(async () => reply('  ready  '));
    await expect(testEndpoint(config, fetchImpl as unknown as typeof fetch)).resolves.toBe('ready');
  });

  it('says when the endpoint answered with an empty message', async () => {
    const fetchImpl = vi.fn(async () => reply(''));
    await expect(testEndpoint(config, fetchImpl as unknown as typeof fetch)).resolves.toMatch(/empty/i);
  });
});
