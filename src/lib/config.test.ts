import { describe, expect, it } from 'vitest';
import { CONFIG_KEY, DEFAULT_SETTINGS, loadSettings, saveSettings, validateEndpoint } from './config';

class MemoryStorage {
  private data = new Map<string, string>();

  getItem(key: string): string | null {
    const value = this.data.get(key);
    return value === undefined ? null : value;
  }

  setItem(key: string, value: string): void {
    this.data.set(key, value);
  }

  removeItem(key: string): void {
    this.data.delete(key);
  }
}

describe('validateEndpoint', () => {
  it('asks for a URL first', () => {
    expect(validateEndpoint({ baseUrl: '', model: 'x', apiKey: '' })).toMatch(/endpoint url/i);
  });

  it('rejects a malformed or non-http address', () => {
    expect(validateEndpoint({ baseUrl: 'not a url', model: 'x', apiKey: '' })).toMatch(/valid address/i);
    expect(validateEndpoint({ baseUrl: 'ftp://example.com', model: 'x', apiKey: '' })).toMatch(/http/i);
  });

  it('requires a model name', () => {
    expect(validateEndpoint({ baseUrl: 'https://api.example.com/v1', model: '', apiKey: '' })).toMatch(/model/i);
  });

  it('accepts a complete endpoint with or without a key', () => {
    expect(validateEndpoint({ baseUrl: 'https://api.example.com/v1', model: 'm', apiKey: '' })).toBeNull();
    expect(validateEndpoint({ baseUrl: 'http://localhost:11434/v1', model: 'llama3', apiKey: 'k' })).toBeNull();
  });
});

describe('settings storage', () => {
  it('falls back to the demo provider on nothing or junk', () => {
    const storage = new MemoryStorage();
    expect(loadSettings(storage)).toEqual(DEFAULT_SETTINGS);
    storage.setItem(CONFIG_KEY, '{"provider":');
    expect(loadSettings(storage)).toEqual(DEFAULT_SETTINGS);
    storage.setItem(CONFIG_KEY, JSON.stringify({ provider: 'nonsense', endpoint: { baseUrl: 5 } }));
    expect(loadSettings(storage).provider).toBe('demo');
    expect(loadSettings(storage).endpoint.baseUrl).toBe('');
  });

  it('round-trips settings and trims whitespace', () => {
    const storage = new MemoryStorage();
    saveSettings({ provider: 'endpoint', endpoint: { baseUrl: ' https://api.example.com/v1 ', model: ' m ', apiKey: ' k ' } }, storage);
    expect(loadSettings(storage)).toEqual({
      provider: 'endpoint',
      endpoint: { baseUrl: 'https://api.example.com/v1', model: 'm', apiKey: 'k' },
    });
  });

  it('does not throw without storage', () => {
    expect(loadSettings(null)).toEqual(DEFAULT_SETTINGS);
    expect(() => saveSettings(DEFAULT_SETTINGS, null)).not.toThrow();
  });
});
