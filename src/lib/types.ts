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

/** What the scheduler remembers about one card. */
export interface CardProgress {
  /** Days until the card is due again; 0 while it is still being relearned. */
  intervalDays: number;
  /** SM-2 ease factor, 1.3 to 3.0. */
  ease: number;
  /** Successful repetitions in a row; reset by a "don't know". */
  reps: number;
  lapses: number;
  dueAt: string;
  lastReviewedAt: string | null;
  status: 'new' | 'learning' | 'review';
}

export interface QuestionSet {
  id: string;
  topic: string;
  difficulty: Difficulty;
  createdAt: string;
  questions: Question[];
  /** Keyed by question id. Missing means the card has never been studied. */
  progress?: Record<string, CardProgress>;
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
