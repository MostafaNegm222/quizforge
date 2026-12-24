import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { QuestionCard } from './components/QuestionCard';
import { Settings } from './components/Settings';
import { generateQuestions } from './lib/api';
import { loadSettings, saveSettings, validateEndpoint } from './lib/config';
import type { ProviderSettings } from './lib/config';
import { DEMO_TOPIC } from './lib/providers/demo';
import { testEndpoint } from './lib/providers/openai';
import { normalizeTopic } from './lib/prompt';
import { exportMarkdown, loadSets, newId, removeSet, upsertSet } from './lib/store';
import type { Difficulty, Question, QuestionSet } from './lib/types';

const DIFFICULTIES: Difficulty[] = ['easy', 'medium', 'hard'];
const COUNTS = [3, 5, 8, 10];

function download(name: string, text: string) {
  const blob = new Blob([text], { type: 'text/markdown;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  URL.revokeObjectURL(url);
}

function slug(value: string) {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'questions';
}

export default function App() {
  const [settings, setSettings] = useState<ProviderSettings>(() => loadSettings());
  const [topic, setTopic] = useState('');
  const [difficulty, setDifficulty] = useState<Difficulty>('medium');
  const [count, setCount] = useState(5);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [sets, setSets] = useState<QuestionSet[]>([]);
  const [activeSetId, setActiveSetId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testMessage, setTestMessage] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);

  useEffect(() => {
    setSets(loadSets());
  }, []);

  const updateSettings = (next: ProviderSettings) => {
    setSettings(next);
    saveSettings(next);
    setTestMessage(null);
  };

  const runTest = async () => {
    const problem = validateEndpoint(settings.endpoint);
    if (problem) {
      setTestMessage({ kind: 'error', text: problem });
      return;
    }
    setTesting(true);
    setTestMessage(null);
    try {
      const reply = await testEndpoint(settings.endpoint);
      setTestMessage({ kind: 'ok', text: `Endpoint answered: "${reply}"` });
    } catch (problemCaught) {
      setTestMessage({ kind: 'error', text: problemCaught instanceof Error ? problemCaught.message : 'The test failed.' });
    } finally {
      setTesting(false);
    }
  };

  const generate = async (event: FormEvent) => {
    event.preventDefault();
    const clean = normalizeTopic(topic);
    if (!clean) {
      setError('Type a topic first.');
      return;
    }
    if (settings.provider === 'endpoint') {
      const problem = validateEndpoint(settings.endpoint);
      if (problem) {
        setError(problem);
        return;
      }
    }
    setLoading(true);
    setError(null);
    setNote(null);
    setActiveSetId(null);
    try {
      const parsed = await generateQuestions({
        provider: settings.provider,
        endpoint: settings.endpoint,
        topic: clean,
        difficulty,
        count,
      });
      setQuestions(parsed.map((question) => ({ ...question, id: newId() })));
    } catch (problemCaught) {
      setQuestions([]);
      setError(problemCaught instanceof Error ? problemCaught.message : 'Something went wrong.');
    } finally {
      setLoading(false);
    }
  };

  const save = () => {
    if (questions.length === 0) return;
    const set: QuestionSet = {
      id: newId(),
      topic: normalizeTopic(topic),
      difficulty,
      createdAt: new Date().toISOString(),
      questions,
    };
    setSets(upsertSet(sets, set));
    setActiveSetId(set.id);
    setNote(`Saved "${set.topic}" in this browser.`);
  };

  const open = (set: QuestionSet) => {
    setTopic(set.topic);
    setDifficulty(set.difficulty);
    setQuestions(set.questions);
    setActiveSetId(set.id);
    setError(null);
    setNote(null);
  };

  const drop = (id: string) => {
    setSets(removeSet(sets, id));
    if (activeSetId === id) setActiveSetId(null);
  };

  return (
    <div className="page">
      <header className="masthead">
        <h1>QuizForge</h1>
        <p>Turn a topic into practice questions with answers, then keep and export the sets worth reusing.</p>
      </header>

      <main className="layout">
        <div className="column">
          <section className="panel">
            <form className="form" onSubmit={generate}>
              <label htmlFor="topic">Topic</label>
              <input
                id="topic"
                value={topic}
                maxLength={120}
                placeholder="e.g. JavaScript closures, TCP handshake, SQL joins"
                onChange={(event) => setTopic(event.target.value)}
              />

              <div className="row">
                <div className="field">
                  <label htmlFor="difficulty">Difficulty</label>
                  <select
                    id="difficulty"
                    value={difficulty}
                    onChange={(event) => setDifficulty(event.target.value as Difficulty)}
                  >
                    {DIFFICULTIES.map((level) => (
                      <option key={level} value={level}>
                        {level}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="field">
                  <label htmlFor="count">Questions</label>
                  <select id="count" value={count} onChange={(event) => setCount(Number(event.target.value))}>
                    {COUNTS.map((value) => (
                      <option key={value} value={value}>
                        {value}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <button className="primary" type="submit" disabled={loading}>
                {loading ? 'Asking…' : 'Generate questions'}
              </button>
            </form>

            {settings.provider === 'demo' && (
              <p className="muted">
                Demo mode returns the same sample set about {DEMO_TOPIC}. Choose “Your endpoint” to ask a real model.
              </p>
            )}
            {error && (
              <p className="error" role="alert">
                {error}
              </p>
            )}
            {note && <p className="note">{note}</p>}

            {questions.length > 0 && (
              <div className="results">
                <div className="results__head">
                  <h2>
                    {normalizeTopic(topic)} <span>{questions.length} questions</span>
                  </h2>
                  <div className="results__actions">
                    <button type="button" onClick={save}>
                      Save set
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        download(
                          `${slug(topic)}.md`,
                          exportMarkdown({
                            id: 'export',
                            topic: normalizeTopic(topic),
                            difficulty,
                            createdAt: new Date().toISOString(),
                            questions,
                          }),
                        )
                      }
                    >
                      Export .md
                    </button>
                  </div>
                </div>
                <ul className="cards">
                  {questions.map((question, index) => (
                    <QuestionCard key={question.id} question={question} index={index} />
                  ))}
                </ul>
              </div>
            )}
          </section>

          <Settings
            settings={settings}
            onChange={updateSettings}
            onTest={runTest}
            testing={testing}
            message={testMessage}
          />
        </div>

        <aside className="panel panel--side">
          <h2>Saved sets</h2>
          {sets.length === 0 ? (
            <p className="muted">Nothing saved yet. Sets you keep stay in this browser until you delete them.</p>
          ) : (
            <ul className="library">
              {sets.map((set) => (
                <li key={set.id} className={set.id === activeSetId ? 'library__item is-active' : 'library__item'}>
                  <button type="button" className="library__open" onClick={() => open(set)}>
                    <strong>{set.topic}</strong>
                    <span>
                      {set.difficulty} · {set.questions.length} questions · {new Date(set.createdAt).toLocaleDateString()}
                    </span>
                  </button>
                  <div className="library__actions">
                    <button type="button" onClick={() => download(`${slug(set.topic)}.md`, exportMarkdown(set))}>
                      Export
                    </button>
                    <button type="button" onClick={() => drop(set.id)}>
                      Delete
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </aside>
      </main>

      <footer className="foot">
        <p>
          Model answers can be wrong. Check anything you plan to teach or publish. Sets and settings live in this browser
          only: there is no account and no server in this project.
        </p>
      </footer>
    </div>
  );
}
