export type Difficulty = 'easy' | 'medium' | 'hard';

export type ProviderId = 'demo' | 'endpoint';

/** A question straight out of a provider, before it is stored. */
export interface ParsedQuestion {
  prompt: string;
  answer: string;
}

export interface Question extends ParsedQuestion {
  id: string;
}

export interface QuestionSet {
  id: string;
  topic: string;
  difficulty: Difficulty;
  createdAt: string;
  questions: Question[];
}

/** Settings for an OpenAI-compatible endpoint (OpenAI, Groq, OpenRouter, Ollama, LM Studio…). */
export interface EndpointConfig {
  baseUrl: string;
  model: string;
  apiKey: string;
}

export interface GenerateRequest {
  topic: string;
  difficulty: Difficulty;
  count: number;
  signal?: AbortSignal;
}
