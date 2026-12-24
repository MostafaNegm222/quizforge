# QuizForge

Turn a topic into practice questions with answers, then keep and export the sets worth reusing.

Built with React, TypeScript and Vite. No backend, no accounts, no analytics. Sets and provider settings live in the
browser's `localStorage`.

## What it does

- Type a topic, pick a difficulty and a question count, and get question/answer pairs.
- Reveal answers one card at a time, copy a single pair, or export the whole set as Markdown.
- Save sets to a local library (newest first, capped at 25) and reopen or delete them later.
- Two sources of questions:
  - **Demo set**: a fixed sample set about JavaScript closures, bundled with the app. It never touches the network, so
    the app is usable and testable with no key at all.
  - **Your endpoint**: any OpenAI-compatible chat completions API — OpenAI, Groq, OpenRouter, a local Ollama or LM
    Studio server, and so on. You give the base URL, the model and (optionally) a key. The key is stored in this
    browser only and is sent only to that endpoint. A "Test connection" button sends one tiny message so you know the
    settings work before generating anything.

## Running it

```bash
npm install
npm run dev      # http://localhost:5173
npm test         # unit tests (vitest)
npm run build    # type-check + production build into dist/
npm run preview  # serve the built app
```

## How it works

- `src/lib/prompt.ts` builds the instruction. The required `Q:` / `A:` layout is spelled out in the prompt because the
  reply is parsed, not displayed raw.
- `src/lib/parse.ts` turns a messy model reply into pairs: it tolerates markdown bold, numbering and a chatty preamble,
  drops blocks without an answer, and returns nothing rather than inventing questions.
- `src/lib/providers/openai.ts` is the OpenAI-compatible client. It maps HTTP failures to sentences a person can act on
  (wrong key, wrong base URL, rate limit, server error) instead of showing a bare status code.
- `src/lib/providers/demo.ts` is the offline sample set.
- `src/lib/store.ts` keeps the saved library and exports Markdown. Corrupt or foreign data in storage is dropped, never
  thrown at the UI.
- `src/lib/config.ts` validates and stores the provider settings.

## Tests

`npm test` runs 40 unit tests over the parts that are easy to get wrong: reply parsing (bold markers, numbering,
multi-line answers, missing answers), prompt building and its limits, the endpoint client (headers, request shape,
response shapes, error mapping, unreachable server), settings validation and storage, and the saved-set library.

There are no component tests yet, and nothing calls a real model in the test suite: the endpoint client is tested
against a stubbed `fetch`, so the suite runs offline and never spends anyone's tokens.

## Limitations, stated plainly

- **Answers can be wrong.** These are model outputs. Anything you plan to teach or publish needs a human check.
- **No server, so no shared library.** Sets live in one browser. Clearing site data removes them; export first if you
  care about them.
- **The key is only as safe as the browser.** It sits in `localStorage` on your machine and goes only to the endpoint
  you configured. Do not use this pattern for a shared or public machine, and do not commit a key to a repo.
- **Free public text endpoints are not used here on purpose.** The obvious keyless option
  (`text.pollinations.ai`) answers browser requests with `403 {"error":"Missing Turnstile token"}`, so a purely
  client-side app cannot use it. Rather than ship something that fails in the browser, this app takes an
  OpenAI-compatible endpoint you control, plus an offline demo mode.
- **No streaming.** Each request waits for the whole reply.
