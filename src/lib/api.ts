import { validateEndpoint } from './config';
import { generateDemo } from './providers/demo';
import { EndpointError, generateWithEndpoint } from './providers/openai';
import type { EndpointConfig, GenerateRequest, ParsedQuestion, ProviderId } from './types';

export class GenerateError extends Error {
  readonly status?: number;

  constructor(message: string, status?: number) {
    super(message);
    this.name = 'GenerateError';
    this.status = status;
  }
}

export interface GenerateOptions extends GenerateRequest {
  provider: ProviderId;
  endpoint: EndpointConfig;
  fetchImpl?: typeof fetch;
}

/** Pick the provider, run it, and turn any failure into one sentence a person can act on. */
export async function generateQuestions(options: GenerateOptions): Promise<ParsedQuestion[]> {
  if (options.provider === 'demo') return generateDemo(options);

  const problem = validateEndpoint(options.endpoint);
  if (problem) throw new GenerateError(problem);

  try {
    return await generateWithEndpoint(options.endpoint, options, options.fetchImpl);
  } catch (error) {
    if (error instanceof EndpointError) throw new GenerateError(error.message, error.status);
    throw error;
  }
}
