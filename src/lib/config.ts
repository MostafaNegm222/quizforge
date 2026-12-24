import type { StorageLike } from './store';
import type { EndpointConfig, ProviderId } from './types';

export const CONFIG_KEY = 'quizforge.provider.v1';

export interface ProviderSettings {
  provider: ProviderId;
  endpoint: EndpointConfig;
}

export const DEFAULT_SETTINGS: ProviderSettings = {
  provider: 'demo',
  endpoint: { baseUrl: '', model: '', apiKey: '' },
};

function defaultStorage(): StorageLike | null {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}

function clean(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value.trim() : fallback;
}

/** A usable endpoint needs an http(s) base URL and a model name. The key may be empty (local servers). */
export function validateEndpoint(endpoint: EndpointConfig): string | null {
  if (!endpoint.baseUrl) return 'Add the endpoint URL, for example https://api.openai.com/v1';
  let parsed: URL;
  try {
    parsed = new URL(endpoint.baseUrl);
  } catch {
    return 'That endpoint URL is not a valid address.';
  }
  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return 'The endpoint URL must start with http:// or https://.';
  if (!endpoint.model) return 'Add the model name the endpoint expects.';
  return null;
}

export function loadSettings(storage: StorageLike | null = defaultStorage()): ProviderSettings {
  if (!storage) return DEFAULT_SETTINGS;
  const raw = storage.getItem(CONFIG_KEY);
  if (!raw) return DEFAULT_SETTINGS;
  try {
    const parsed = JSON.parse(raw) as Partial<ProviderSettings>;
    const endpoint = parsed.endpoint ?? DEFAULT_SETTINGS.endpoint;
    return {
      provider: parsed.provider === 'endpoint' ? 'endpoint' : 'demo',
      endpoint: {
        baseUrl: clean(endpoint.baseUrl),
        model: clean(endpoint.model),
        apiKey: clean(endpoint.apiKey),
      },
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: ProviderSettings, storage: StorageLike | null = defaultStorage()): void {
  if (!storage) return;
  try {
    storage.setItem(
      CONFIG_KEY,
      JSON.stringify({
        provider: settings.provider,
        endpoint: {
          baseUrl: clean(settings.endpoint.baseUrl),
          model: clean(settings.endpoint.model),
          apiKey: clean(settings.endpoint.apiKey),
        },
      }),
    );
  } catch {
    // Private mode or a full quota: the app still works for this session.
  }
}
