# QuizForge

Turn a topic into a deck of question cards, then study it as a real deck: flip a card for the answer, drag it right
if you knew it and left if you did not, and let the deck decide when each card comes back.

Built with React, TypeScript and Vite. No backend, no accounts, no analytics. Decks, schedules and settings live in
the browser's `localStorage`.

## What you get

- **A 3D deck.** Cards sit in a stack with a CSS 3D flip (the card turns over, it does not just swap text). A drag
  tilts the card and moves it with the pointer; past about a third of the card's width it flies off the stack.
- **Know / don't know.** Drag right (or press the right arrow) to mark a card known, left to mark it unknown. A card
  marked unknown goes to the back of the current session and comes back once the rest of the deck has been seen.
- **Scheduling that persists.** Every card keeps its own interval, ease, repetition count, lapse count and due date.
  The interval grows 1 day, then 6 days, then interval x ease; "don't know" drops the ease, resets the streak and
  schedules the card again in ten minutes. The exact rules are below.
- **Session stats that mean something.** Seen (distinct cards shown), known (right first time), relearned (missed,
  then answered correctly later in the session), cards left, and when the next card falls due.
- **Keyboard and touch.** Space or Enter flips, the arrow keys mark known or unknown, Escape leaves. On a phone the
  deck fills the width, the card follows a finger, and the buttons are thumb-sized.
- **Generation from a topic**, from a real model or offline:
  - **Demo deck**: a fixed sample deck about JavaScript closures, bundled with the app, no key and no network.
  - **Your endpoint**: any OpenAI-compatible chat completions API (OpenAI, Groq, OpenRouter, local Ollama or LM
    Studio). Base URL, model and an optional key; the key is stored in this browser and sent only to that endpoint.
    A "Test connection" button sends one tiny message first.
- **A local library** of saved decks with Markdown export.

## Running it

```bash
npm install
npm run dev      # http://localhost:5173
npm test         # unit tests (vitest)
npm run build    # type-check + production build into dist/
npm run preview  # serve the built app
```

## How the scheduling works

This is SM-2, the algorithm behind classic spaced-repetition software, with two adjustments that keep a session
usable.

Each card stores `intervalDays`, `ease` (1.3 to 3.0, starting at 2.5), `reps`, `lapses`, `dueAt`, `lastReviewedAt`
and a status of `new`, `learning` or `review`.

- **Known**: ease grows by 0.1 (capped at 3.0) and `reps` goes up by one. The next interval is 1 day for the first
  success, 6 days for the second, and `intervalDays x ease` (rounded, capped at a year) after that.
- **Don't know**: ease drops by 0.2 (floored at 1.3), `reps` resets to zero, `lapses` goes up, the interval goes back
  to 0 and the card is due again in ten minutes.
- **Within a session** the card is also pushed onto a relearn list, so it comes back after the rest of the deck. The
  ten-minute due time is what makes it due again if you come back to the app a little later.
- **Starting a deck** shows the cards that are due now. If nothing is due, it shows the whole deck, because opening a
  deck with no cards is not useful.
- **Ease is a multiplier, not a score.** A card you keep missing gets intervals that grow slowly; one you keep
  answering gets intervals that grow quickly. Nothing is scheduled by a fixed "level".

The scheduler is a pure function (`src/lib/srs.ts`) and the session is a small state machine (`src/lib/session.ts`),
so both are tested without a browser.

## How the code is laid out

- `src/lib/prompt.ts` builds the instruction; the `Q:` / `A:` layout is required because the reply is parsed.
- `src/lib/parse.ts` turns a messy reply into pairs: it tolerates markdown bold, numbering, a chatty preamble and a
  question and answer on the same line, and drops blocks that never got an answer rather than inventing one.
- `src/lib/providers/openai.ts` is the OpenAI-compatible client; it maps HTTP failures to sentences a person can act
  on (wrong key, wrong base URL, rate limit, server error).
- `src/lib/providers/demo.ts` is the offline sample deck.
- `src/lib/srs.ts` and `src/lib/session.ts` are the scheduling and the deck state machine described above.
- `src/lib/store.ts` keeps the saved decks and exports Markdown; corrupt or foreign data in storage is dropped, never
  thrown at the UI.
- `src/components/DeckView.tsx` is the deck: pointer drag, flip, keyboard, stats and the end-of-session summary.

## Tests

`npm test` runs 56 unit tests over the parts that are easy to get wrong:

- scheduling maths: first and second intervals, the ease multiplier, the ease ceiling and floor, lapse behaviour, the
  ten-minute relearn window, due filtering and due phrasing;
- the deck state machine: queue order, the relearn list, counting a card once however often it returns, ending a deck;
- reply parsing, prompt limits, the endpoint client (headers, request shape, response shapes, error mapping,
  unreachable server), settings validation and storage, and the saved-deck library.

There are no component or end-to-end tests in the repo, and nothing in the suite calls a real model: the endpoint
client is tested against a stubbed `fetch`, so the suite runs offline and spends nobody's tokens. The deck itself was
checked by hand in Chrome at 1440x1000 and at 390x844 (flip, drag in both directions, stats, end of session).

## Limitations, stated plainly

- **Answers can be wrong.** These are model outputs. Check anything you plan to teach or publish.
- **No server, so no shared library.** Decks and schedules live in one browser. Clearing site data removes them;
  export first if you care about them.
- **The key is only as safe as the browser.** It sits in `localStorage` on the machine and goes only to the endpoint
  you configured. Do not use this pattern on a shared machine, and never commit a key.
- **Free public text endpoints are not used on purpose.** The obvious keyless option (`text.pollinations.ai`) answers
  browser requests with `403 {"error":"Missing Turnstile token"}`, so a purely client-side app cannot use it. That is
  why the app takes an OpenAI-compatible endpoint you control, plus an offline demo deck.
- **The scheduling is SM-2, not a full SRS.** No fuzz, no leech handling, no per-deck daily limits, and the ten-minute
  relearn window is fixed rather than configurable.
- **No streaming.** Each generation waits for the whole reply.
