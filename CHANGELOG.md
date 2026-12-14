# Decision log — Weather Dashboard (Task 1)

## 2026-12-10 — Architecture sketch & component/state plan

- **Did:** Sketched the two-column Weather Dashboard UI (`SearchBar`, `CurrentCityWeather`, `SavedCitiesList`, `SavedCityCard`, `ErrorBoundary` in `App`) and mapped state ownership and data flow. No implementation code written yet.
- **Options considered:** Presented `useState` vs `useReducer` for the `SavedLocation[]` collection and per-item fetch lifecycle, with criteria (consistency across add/remove/refetch, per-item lifecycle clarity, unit-testability in isolation) and reading (`docs/hooks.md` → Basic Hooks `useState` & Advanced Hooks `useReducer`).
- **Decision & justification:** Deferred by student — taking a break; revisit `useState` vs `useReducer` at the start of the next session before writing implementation code.
- **Concepts explained:** State lifting to the lowest common ancestor; Error Boundaries catching render-time errors (requiring a render-time throw rather than throwing directly in an event handler).
- **TODO:**
  - `useState` vs `useReducer` for `SavedLocation[]`: Deferred by student — decide first thing next session.
  - Custom-hook boundary (`useLocalStorage`): Unresolved (not student's call) — not reached this session.
  - `useEffect` correctness (fetching & cleanup): Unresolved (not student's call) — not reached this session.
  - Error Boundary design (fallback UI, recovery, logging): Unresolved (not student's call) — not reached this session.
  - Testing strategy (Vitest + RTL, mocking): Unresolved (not student's call) — not reached this session.

## 2026-12-11 — Saved-locations state tool (`useReducer`)

- **Did:** Decided on the state management approach for `SavedLocation[]` and its per-item fetch lifecycle.
- **Options considered:** `useState` (with updater helpers) vs `useReducer` (with typed actions), weighed on consistency across add/remove/refetch, per-item lifecycle clarity (`idle → loading → success / error`), and unit-testability in isolation (`docs/hooks.md` → Basic Hooks `useState` & Advanced Hooks `useReducer`).
- **Decision & justification:** Chose `useReducer` — centralizes all collection actions (add, remove, refetch lifecycle transitions) in one pure `(state, action) => nextState` function, preventing stale-closure overwrites or forgotten field resets (e.g. clearing `error`), and makes every transition directly unit-testable without mounting components.
- **Concepts explained:** —
- **TODO:** Implement types (`SavedLocation`, actions) and `savedLocationsReducer`; cover remaining decisions (`useLocalStorage` custom hook boundary, `useEffect` fetching/cleanup, Error Boundary design, testing strategy) before implementing those slices.

## 2026-12-11 — Types, reducer & custom-hook boundary

- **Did:** Implemented `src/types/weather.ts` and pure `src/reducers/savedLocationsReducer.ts` (newest-first `ADD` with deduplication, `REMOVE`, per-item `REFETCH_START`/`REFETCH_SUCCESS`/`REFETCH_ERROR`, exhaustive `never` check); decided on the custom-hook boundary.
- **Options considered:** Minimal extraction (`useLocalStorage<T>` only, keeping fetch/reducer wiring inline in `App`) vs broader extraction (`useLocalStorage<T>` plus additional domain hooks), weighed on reusability, testability in isolation, and readability/indirection (`docs/hooks.md` → Custom Hooks).
- **Decision & justification:** Chose to extract a generic `useLocalStorage<T>` for reusable persistence plus one domain hook (`useWeatherSearch`) for the `useEffect` fetch/abort lifecycle — keeps `App` readable and makes network cleanup easy to unit-test in isolation without over-abstracting a small app.
- **Concepts explained:** Runtime safety of `satisfies never` fallback in reducers; `no-inline-comments` lint hygiene.
- **TODO:** Implement `useLocalStorage<T>`; decide on `useEffect` fetching & cleanup details before implementing `useWeatherSearch` and per-item refetch; decide Error Boundary design and testing strategy.

## 2026-12-14 — `useLocalStorage` implementation & `useEffect` fetch/cleanup strategy

- **Did:** Implemented generic `src/hooks/useLocalStorage.ts` (lazy initial read, safe `try/catch` persistence, lint & typecheck clean); decided on `useEffect` fetch cleanup and concurrency strategy.
- **Options considered:** `AbortController` only vs boolean `ignore`/`cancelled` flag vs `AbortController` + `signal.aborted` guard, weighed on stale/out-of-order responses, unmount safety, StrictMode/duplicate requests, and independent concurrent per-item refetches (`docs/hooks.md` → Basic Hooks `useEffect`).
- **Decision & justification:** Chose `AbortController` + `signal.aborted` guard — cancels superseded, unmounted, and StrictMode duplicate requests on the network while guaranteeing no stale responses update state and allowing per-item refetches to run independently without cancelling each other.
- **Concepts explained:** Hydrating persisted `SavedLocation` items by normalizing `'loading'` back to `'idle'` on reload.
- **TODO:** Implement Open-Meteo API client, `useWeatherSearch`, and per-item refetch effect; decide Error Boundary design and testing strategy before implementing those slices.

## 2026-12-14 — Open-Meteo API client & `useWeatherSearch` hook

- **Did:** Implemented `src/api/weatherApi.ts` (`fetchWeatherByCoords`, `searchCityWeather`) and `src/hooks/useWeatherSearch.ts` using `AbortController` + `signal.aborted` guard; refactored `useWeatherSearch` to derive `"loading"` from mismatched `requestId` and extract `fetchSearchOutcome` so `oxlint` and `tsc` pass cleanly.
- **Options considered:** N/A (implemented under the `useEffect` fetch/cleanup decision logged earlier today).
- **Decision & justification:** Followed the logged `AbortController` + `signal.aborted` decision.
- **Concepts explained:** Why calling `setState` synchronously inside `useEffect` triggers cascading renders (`react(set-state-in-effect)`) and how deriving `"loading"` from a mismatched `requestId` avoids it (verified in student's own words).
- **TODO:**
  - Build left-column UI (`weatherFormat`, `SearchBar`, `CurrentCityWeather`) and right-column UI (`SavedCityCard`, `SavedCitiesList`).
  - Error Boundary design (fallback UI, recovery, logging, test trigger): Unresolved (not student's call) — not reached this session.
  - Wire everything in `App.tsx` (including per-item refetch `useEffect` and CSS layout).
  - Testing strategy (Vitest + RTL, mocking, coverage): Unresolved (not student's call) — not reached this session.
  - Deploy app and open PR into `functional-components`.

## 2026-12-14 — UI components & Error Boundary design

- **Did:** Implemented `src/utils/weatherFormat.ts`, `src/components/SearchBar.tsx`, `src/components/CurrentCityWeather.tsx`, `src/components/SavedCityCard.tsx`, and `src/components/SavedCitiesList.tsx` (0 lint warnings/errors, `tsc` clean); decided on Error Boundary design.
- **Options considered:** Error Boundary placement (entire app shell vs main content only vs per-column), fallback & recovery ("Try again" reset vs full page reload), logging vs UI surfacing (`console.error` in `componentDidCatch` + friendly UI message vs raw error details), and render-time test trigger placement (`docs/README.md` → React Error Boundary).
- **Decision & justification:** Wrap the entire app shell (header + both columns) so the header's "Trigger Error" button sits inside the boundary and stays easy to find; render a calm, human-readable fallback (`role="alert"`) with a "Try again" button that resets both `hasError` and the `shouldThrow` flag without a full page reload; log `error` and `errorInfo` via `console.error` in `componentDidCatch`.
- **Concepts explained:** Semantic HTML tags (`<output>`, `<fieldset>`) over redundant ARIA roles (`jsx-a11y(prefer-tag-over-role)`); why Error Boundary is a class component (hooks cannot catch render errors).
- **TODO:** Implement `ErrorBoundary.tsx`, wire up `App.tsx` (including per-item refetch `useEffect` and CSS), then decide Testing strategy and write unit tests.

## 2026-12-14 — Error Boundary, `App.tsx` wiring & testing strategy

- **Did:** Implemented class component `src/components/ErrorBoundary.tsx`, wired full dashboard in `src/App.tsx` (search, `useReducer` + `useLocalStorage` persistence, independent per-item refetch `useEffect` with `AbortController` map, `ErrorTrigger` inside boundary) and `src/App.css` (lint & typecheck clean); decided on the testing strategy.
- **Options considered:** Network mocking via Vitest mocks (`vi.spyOn(globalThis, "fetch")` + `vi.mock`) vs MSW; behavior-focused RTL + `userEvent` assertions vs implementation-detail testing; coverage plan across reducer, hooks, API, components, and `ErrorBoundary` (`docs/README.md` → Vitest & React Testing Library).
- **Decision & justification:** Chose Vitest mocks (`vi.spyOn(globalThis, "fetch")` for `weatherApi.test.ts` and `vi.mock` for hook/component tests) — gives direct control over deferred promises and `AbortSignal` cleanup without extra MSW setup. Assert only user-visible behavior (`getByRole`, `getByLabelText`, `userEvent`, persistence, pure reducer/formatter outputs) and avoid internals (state fields, ref maps, CSS classes), resetting mocks and `localStorage` between tests.
- **Concepts explained:** Why `ErrorTrigger` must be a descendant of `ErrorBoundary` (and unmounts/remounts cleanly on reset); explicit generic typing on `useRef<Map<string, AbortController>>` to avoid implicit `any`.
- **TODO:** Write Vitest + RTL unit tests per the coverage plan, verify coverage thresholds (≥80% statements; ≥50% branches/functions/lines), run full lint/format/test/build checks, deploy, and open PR into `functional-components`.

## 2026-12-14 — Unit tests, coverage & full verification

- **Did:** Implemented full Vitest + React Testing Library test suite across `weatherApi.test.ts`, `weatherFormat.test.ts`, `savedLocationsReducer.test.ts`, `useLocalStorage.test.ts`, `useWeatherSearch.test.ts`, `ErrorBoundary.test.tsx`, and `App.test.tsx` (7 files, 32 tests passing); verified coverage (97.8% statements, 90.74% branches, 100% functions, 97.76% lines), `oxlint` (0 warnings, 0 errors), `oxfmt`, and `tsc --noEmit && vite build`.
- **Options considered:** N/A (implemented under the testing strategy decision logged earlier today).
- **Decision & justification:** Followed the logged Vitest mocking and behavior-focused testing strategy.
- **Concepts explained:** `Promise.withResolvers` / scoping for deferred promises in tests; `oxlint` rules (`no-useless-undefined`, `no-promise-executor-return`, `require-unicode-regexp`).
- **TODO:** Deploy the app (e.g. GitHub Pages, Netlify, or Vercel) and open a Pull Request from `functional-components_Besika40k` into `functional-components` with the live link.
