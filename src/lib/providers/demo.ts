import type { GenerateRequest, ParsedQuestion } from '../types';

/**
 * Offline sample set. It does not call a model: it exists so the app can be
 * opened, tried and tested with no key and no network.
 */
export const DEMO_TOPIC = 'JavaScript closures';

export const DEMO_QUESTIONS: ParsedQuestion[] = [
  {
    prompt: 'What is a closure in JavaScript?',
    answer:
      'A function together with the scope it was created in, so it can still read variables from an outer function after that function has returned.',
  },
  {
    prompt: 'Why can a loop variable leak into callbacks when you use var?',
    answer:
      'var is function-scoped, so every callback closes over the same variable. let creates a new binding per iteration, which is why it fixes the classic bug.',
  },
  {
    prompt: 'Where do closures show up in everyday code?',
    answer:
      'Event handlers, callbacks, module patterns and anything that keeps private state: a counter, a cache, a debounced function.',
  },
  {
    prompt: 'What is the cost of holding a closure?',
    answer:
      'The variables it captures stay alive as long as the closure does. A long-lived handler that captures a big object keeps that object in memory.',
  },
];

export function generateDemo(request: GenerateRequest): ParsedQuestion[] {
  return DEMO_QUESTIONS.slice(0, Math.max(1, Math.min(request.count, DEMO_QUESTIONS.length)));
}
