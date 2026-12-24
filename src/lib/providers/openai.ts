import { parseQuestions } from '../parse';
import { buildPrompt } from '../prompt';
import type { EndpointConfig, GenerateRequest, ParsedQuestion } from '../types';

export class EndpointError extends Error {
  readonly status?: number;

  constructor(message: string, status?: number) {
    super(message);
    this.name = 'EndpointError';
    this.status = status;
  }
}

interface ChatCompletionResponse {
  choices?: Array<{ message?: { content?: string | Array<{ type?: string; text?: string }> } }>;
}

function readContent(data: unknown): string {
  const response = data as ChatCompletionResponse;
  const content = response?.choices?.[0]?.message?.content;
  if (typeof content === 'string') return content;
  if (Array.isArray(content)) {
    return content
      .map((part) => (typeof part?.text === 'string' ? part.text : ''))
      .join(' ')
      .trim();
  }
  return '';
}

function explainStatus(status: number): string {
  if (status === 401 || status === 403) return `The endpoint rejected the key (${status}). Check the key and the account behind it.`;
  if (status === 404) return 'The endpoint answered 404. Check the base URL (it usually ends in /v1) and the model name.';
  if (status === 429) return 'The endpoint is rate limiting you (429). Wait a moment, or pick a smaller model.';
  if (status >= 500) return `The endpoint failed on its side (${status}). Try again shortly.`;
  return `The endpoint answered ${status}.`;
}

export async function generateWithEndpoint(
  config: EndpointConfig,
  request: GenerateRequest,
  fetchImpl: typeof fetch = globalThis.fetch,
): Promise<ParsedQuestion[]> {
  const base = config.baseUrl.replace(/\/+$/, '');
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (config.apiKey) headers.Authorization = `Bearer ${config.apiKey}`;

  const body = {
    model: config.model,
    temperature: 0.4,
    messages: [{ role: 'user', content: buildPrompt(request.topic, request.difficulty, request.count) }],
  };

  let response: Response;
  try {
    response = await fetchImpl(`${base}/chat/completions`, {
      method: 'POST',
      headers,
      body: JSON.stringify(body),
      signal: request.signal,
    });
  } catch (error) {
    if (error instanceof Error && error.name === 'AbortError') throw error;
    throw new EndpointError('Could not reach that endpoint. Check the URL, the network and whether the server is running.');
  }

  if (!response.ok) throw new EndpointError(explainStatus(response.status), response.status);

  let data: unknown;
  try {
    data = await response.json();
  } catch {
    throw new EndpointError('The endpoint answered with something that is not JSON. Is the base URL pointing at an OpenAI-compatible API?');
  }

  const questions = parseQuestions(readContent(data));
  if (questions.length === 0) {
    throw new EndpointError('The model replied, but the reply held no question/answer pairs. Try a different model.');
  }
  return questions.slice(0, request.count);
}

/** One tiny round trip so the settings form can say whether the endpoint answers. */
export async function testEndpoint(config: EndpointConfig, fetchImpl: typeof fetch = globalThis.fetch): Promise<string> {
  const base = config.baseUrl.replace(/\/+$/, '');
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (config.apiKey) headers.Authorization = `Bearer ${config.apiKey}`;
  let response: Response;
  try {
    response = await fetchImpl(`${base}/chat/completions`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ model: config.model, messages: [{ role: 'user', content: 'Reply with the single word: ready' }] }),
    });
  } catch {
    throw new EndpointError('Could not reach that endpoint. Check the URL and the network.');
  }
  if (!response.ok) throw new EndpointError(explainStatus(response.status), response.status);
  const data: unknown = await response.json().catch(() => null);
  const content = readContent(data).trim();
  return content ? content.slice(0, 80) : 'The endpoint answered, but with an empty message.';
}
