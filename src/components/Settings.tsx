import type { ProviderSettings } from '../lib/config';

interface SettingsProps {
  settings: ProviderSettings;
  onChange: (next: ProviderSettings) => void;
  onTest: () => void;
  testing: boolean;
  message: { kind: 'ok' | 'error'; text: string } | null;
}

export function Settings({ settings, onChange, onTest, testing, message }: SettingsProps) {
  const { provider, endpoint } = settings;

  const update = (patch: Partial<ProviderSettings['endpoint']>) =>
    onChange({ ...settings, endpoint: { ...endpoint, ...patch } });

  return (
    <section className="panel panel--settings">
      <h2>Where the questions come from</h2>

      <div className="choices" role="radiogroup" aria-label="Provider">
        <label className={provider === 'demo' ? 'choice is-on' : 'choice'}>
          <input
            type="radio"
            name="provider"
            value="demo"
            checked={provider === 'demo'}
            onChange={() => onChange({ ...settings, provider: 'demo' })}
          />
          <span>
            <strong>Demo set</strong>
            <small>Offline sample questions, no key, no network</small>
          </span>
        </label>
        <label className={provider === 'endpoint' ? 'choice is-on' : 'choice'}>
          <input
            type="radio"
            name="provider"
            value="endpoint"
            checked={provider === 'endpoint'}
            onChange={() => onChange({ ...settings, provider: 'endpoint' })}
          />
          <span>
            <strong>Your endpoint</strong>
            <small>Any OpenAI-compatible API: OpenAI, Groq, OpenRouter, Ollama, LM Studio</small>
          </span>
        </label>
      </div>

      {provider === 'endpoint' && (
        <div className="endpoint">
          <div className="field">
            <label htmlFor="baseUrl">Base URL</label>
            <input
              id="baseUrl"
              value={endpoint.baseUrl}
              placeholder="https://api.openai.com/v1"
              onChange={(event) => update({ baseUrl: event.target.value })}
            />
          </div>
          <div className="row">
            <div className="field">
              <label htmlFor="model">Model</label>
              <input
                id="model"
                value={endpoint.model}
                placeholder="gpt-4o-mini"
                onChange={(event) => update({ model: event.target.value })}
              />
            </div>
            <div className="field">
              <label htmlFor="apiKey">Key (optional)</label>
              <input
                id="apiKey"
                type="password"
                value={endpoint.apiKey}
                placeholder="sk-…"
                onChange={(event) => update({ apiKey: event.target.value })}
              />
            </div>
          </div>
          <div className="test-row">
            <button type="button" onClick={onTest} disabled={testing}>
              {testing ? 'Testing…' : 'Test connection'}
            </button>
            <p className="muted">
              The key stays in this browser and goes only to the endpoint you type above. Nothing is sent anywhere else.
            </p>
          </div>
          {message && <p className={message.kind === 'ok' ? 'note' : 'error'}>{message.text}</p>}
        </div>
      )}
    </section>
  );
}
