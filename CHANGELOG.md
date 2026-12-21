# Decision log — Character Catalog (Task 2)

## 2026-12-19 — Project setup, router library, and API choice

- **Did:** Created working branch `routing_Besika40k` from `routing`, installed project dependencies, and added `react-router`.
- **Options considered:** React Router vs TanStack Router (criteria: API for nested layouts/params/search params, data-loading & TypeScript ergonomics, learning curve/footprint, and long-term stack pairing; reading: `docs/router.md` → Getting Started / API Reference, TanStack Router docs). API: Rick & Morty API vs any key-free paginated API.
- **Decision & justification:** Chose **React Router** because it has a lighter setup and gentler learning curve for a small SPA, handles nested layouts (`Outlet`), dynamic params, and URL search params cleanly without extra route-tree codegen, and stays widely familiar across React codebases while pairing smoothly with later state/fetching libraries. Chose **Rick & Morty API** because the student likes the series.
- **Concepts explained:** None yet (initial tooling & library selection).
- **TODO:** Decide React Router mode (data vs declarative), URL schema for pagination/search/details, component & route plan, and testing/E2E strategy.

## 2026-12-19 — React Router mode & URL schema

- **Did:** Decided on React Router's declarative mode and the URL schema for pagination, search, and master-detail routing (no feature code written yet).
- **Options considered:**
  - Router mode: Data mode (`createBrowserRouter` + `RouterProvider`) vs Declarative mode (`BrowserRouter` + `<Routes>` / `<Route>`) — criteria: app size, where loading/error states live, testability; reading: `docs/router.md` → Getting Started / API Reference.
  - URL schema: Search params for list state + nested path param for detail (e.g. `/?page=1&search=rick` and `/character/:id?page=1&search=rick`) vs path params for page & detail + search param for search — criteria: shareable/bookmarkable links, Back/Forward history behavior, keeping URL & UI strictly in sync; reading: `docs/router.md` → Basic Routing (URL values), Navigation and Outlet, Hooks (`useSearchParams`, `useParams`).
- **Decision & justification:**
  - Chose **Declarative mode** because it is the most straightforward and easiest to implement and manage for a small-scale application, and makes Vitest + RTL tests easy with `MemoryRouter`.
  - Chose **search params for list state (`page`, `search` in `useSearchParams`) + nested path param (`:id`) for the detail view** because it keeps links bookmarkable, preserves a clean browser history when opening/closing details, and provides a single source of truth when resetting page to 1 on search.
- **Concepts explained:** None yet.
- **TODO:** Sketch route tree and component plan, build the app in small steps (shell + routing, API + list/pagination/search, master-detail `Outlet`, About & 404), then decide unit & E2E testing strategy.

## 2026-12-19 — Router setup & shared layout shell

- **Did:** Wrapped `<App />` in `<BrowserRouter>` in `src/main.tsx`, wired the two-level nested `<Routes>` tree in `src/App.tsx`, created `RootLayout` (`<NavLink>`s + `<Outlet />`), `CharactersPage` (with nested `<Outlet />`), `CharacterDetail` (`useParams`), `AboutPage`, `NotFoundPage`, and updated the smoke test in `src/App.test.tsx` to use `<MemoryRouter>`.
- **Options considered:** Implemented the previously logged declarative React Router mode and route/URL blueprint (`/` → `<Navigate replace to="/characters?page=1" />`, `/characters`, `/characters/:id`, `/about`, `*`).
- **Decision & justification:** Kept `<BrowserRouter>` in `src/main.tsx` so `<App />` can be tested with `<MemoryRouter>` in isolation without mutating `window.location` or leaking URL state between tests.
- **Concepts explained:** Why `<Routes>` requires a `<Router>` context above it and how `<MemoryRouter initialEntries={[...]}>` isolates route state in Vitest tests.
- **TODO:** Build the Rick & Morty API layer (`src/api/rickAndMortyApi.ts`) and TypeScript types (Commit 2).

## 2026-12-19 — Rick & Morty API layer and character types

- **Did:** Added TypeScript interfaces (`Character`, `CharacterLocationRef`, `PageInfo`, `CharactersResponse`) in `src/types/character.ts` and implemented `fetchCharacters` and `fetchCharacterById` with `AbortSignal` support in `src/api/rickAndMortyApi.ts`.
- **Options considered:** Distinct 404 handling for list queries vs. single-character lookups, and keeping fetch logic isolated from React components.
- **Decision & justification:** Handled 404 on the list endpoint as a normal empty `CharactersResponse` ("No characters found") while throwing errors on actual network failures or 404s on `/characters/:id`, and accepted `signal?: AbortSignal` so `useEffect` cleanup can cancel superseded requests and prevent race conditions when paginating or switching characters quickly.
- **Concepts explained:** Using `AbortSignal` in `fetch` to avoid stale-response race conditions and keep UI in sync with the URL.
- **TODO:** Implement `useCharacters`, `CharacterList`, `Pagination`, and URL-synced pagination in `CharactersPage` (Commit 3).

## 2026-12-20 — Character list & URL-synced pagination

- **Did:** Added `useCharacters` hook (`src/hooks/useCharacters.ts`), `CharacterList` (`src/components/CharacterList.tsx`), `Pagination` (`src/components/Pagination.tsx`), and wired them into `CharactersPage` (`src/pages/CharactersPage.tsx`).
- **Options considered:** Storing `isLoading` as a boolean set synchronously in `useEffect` vs. deriving loading/current state from a `requestKey` (`${page}:${search}`) compared against `loadedKey`.
- **Decision & justification:** Derived `isLoading` (`!isCurrent`) from `loadedKey === requestKey` to avoid synchronous `setState` inside `useEffect` (preventing cascading renders and satisfying `react/set-state-in-effect`), normalized missing/invalid `page` params to `1` with `{ replace: true }`, preserved `location.search` on character links, and rendered pagination only after data loads.
- **Concepts explained:** Why synchronous `setState` inside `useEffect` triggers cascading renders and how deriving loading state from a request key avoids it.
- **TODO:** Add search input synced to URL (`?search=...`) resetting page to `1` (Commit 4).

## 2026-12-20 — Search synced to the URL

- **Did:** Added `setSearch` to `useCharacters` (`src/hooks/useCharacters.ts`), created `SearchBar` (`src/components/SearchBar.tsx`) using the semantic `<search>` landmark and `useId()`, and wired `<SearchBar key={search} />` into `CharactersPage` (`src/pages/CharactersPage.tsx`).
- **Options considered:** Syncing the search input with URL changes (e.g. Back/Forward navigation) via `useEffect` vs. keying `<SearchBar key={search} />` to reset local input state cleanly from `initialValue`.
- **Decision & justification:** Keyed `<SearchBar>` on the URL `search` param so the input stays synced with Back/Forward navigation without calling `setState` in an effect, and updated `setSearch` to trim the query, remove `search` when empty, and always reset `page` to `1`.
- **Concepts explained:** Using semantic `<search>` instead of `<form role="search">` (`jsx-a11y/prefer-tag-over-role`) and resetting controlled input state via React `key` instead of an effect.
- **TODO:** Implement master-detail view via nested `Outlet` (`useCharacterDetail` + `CharacterDetail` with loading indicator, error state, and Close control) (Commit 5).

## 2026-12-20 — Master-detail view via nested Outlet

- **Did:** Added `useCharacterDetail` (`src/hooks/useCharacterDetail.ts`) with `AbortController` cleanup and derived loading state (`loadedId === id`), and implemented `CharacterDetail` (`src/pages/CharacterDetail.tsx`) with loading indicator, error display, character profile facts, and a Close `<Link>` preserving `location.search`.
- **Options considered:** Closing via programmatic `useNavigate` vs. a declarative `<Link to={\`/characters\${location.search}\`}>`.
- **Decision & justification:** Used a declarative `<Link>` appending `location.search` so closing the detail panel preserves active `page` and `search` query params and keeps navigation accessible and semantic.
- **Concepts explained:** None (applied the same derived-loading `loadedId === id` and `AbortController` patterns cleanly).
- **TODO:** Add plain-CSS styling and polish About & 404 pages (Commit 6), then decide unit testing & E2E testing strategies (Commits 7 & 8).

## 2026-12-20 — Plain-CSS styling & responsive master-detail layout

- **Did:** Added `src/index.css` and imported it in `src/main.tsx`, styling the header/nav, search bar, character card grid with active selection state, pagination, sticky side-by-side detail panel (with responsive stacking below `900px`), loading/error/empty states, and About/404 pages.
- **Options considered:** Plain CSS with custom properties vs. CSS Modules or preprocessors (component libraries excluded).
- **Decision & justification:** Used a single plain CSS stylesheet (`src/index.css`) with CSS custom properties, `:focus-visible` outlines, and media queries to keep styling lightweight, accessible, and easy to maintain for a small SPA.
- **Concepts explained:** None.
- **TODO:** Decide unit testing strategy & network mocking (Commit 7) and Playwright E2E scope & structure (Commit 8), then configure SPA deployment (Commit 9).

## 2026-12-20 — Unit testing strategy & network mocking

- **Did:** Decided unit/component testing scope and network mocking approach, and implemented Vitest + RTL tests across `src/api/rickAndMortyApi.test.ts`, `src/App.test.tsx`, `src/pages/CharactersPage.test.tsx`, and `src/pages/CharacterDetail.test.tsx` (24 passing tests; 100% statement/function/line coverage, 95.55% branch coverage, 0 lint warnings).
- **Options considered:** Stubbing `globalThis.fetch` everywhere vs. mocking `src/api/rickAndMortyApi.ts` (`vi.mock`) in component/routing tests + unit-testing `rickAndMortyApi.ts` with `vi.stubGlobal('fetch')` vs. MSW (criteria: setup weight vs. realism, coverage of real fetch/routing edge cases, focusing RTL tests on user-visible behavior; reading: `docs/README.md` → Vitest & RTL links).
- **Decision & justification:** Chose to **mock `src/api/rickAndMortyApi.ts` with `vi.mock` in component/routing tests and unit-test `rickAndMortyApi.ts` directly with `vi.stubGlobal('fetch')`** — splitting fast unit/RTL tests (API edge cases, redirects, invalid page normalization, pagination, search reset, master-detail loading/error/close, About/404) from real-browser Playwright E2E journeys — because it avoids MSW setup overhead while still testing real fetch edge cases in isolation and keeping UI/routing tests focused on user behavior without repetitive `Response` mocks.
- **Concepts explained:** None.
- **TODO:** Decide Playwright E2E scope & spec structure and write E2E tests in `e2e/` (Commit 8), then configure SPA deployment (Commit 9).

## 2026-12-21 — Playwright E2E scope & structure

- **Did:** Decided Playwright E2E spec organization, network handling, and covered user journeys, replaced `e2e/example.spec.ts` with `e2e/catalog.spec.ts` and `e2e/mockApi.ts`, and verified all 4 Playwright E2E specs pass headlessly against `pnpm build && pnpm preview` (`3.8s`, 0 lint warnings).
- **Options considered:** Spec structure: inline role-based locators vs. Page-Object helper(s); Network in E2E: `page.route(...)` deterministic fixtures vs. hitting the live Rick & Morty API (criteria: journeys covered, readability vs. reuse, reliability & CI stability, user-visible behavior; reading: `docs/README.md` → Playwright Intro, Page Object Models, Mock APIs).
- **Decision & justification:** Chose **inline role-based locators (`getByRole`, `getByLabel`) directly in the spec file(s)** and **intercepting Rick & Morty API calls with `page.route(...)`** — covering initial redirect to `/characters?page=1`, pagination with URL updates, searching (resetting page to 1) & clearing, opening/closing character details with preserved query params, `/about`, and 404 + link back — because inline accessible locators avoid unnecessary Page Object boilerplate for a small SPA, while `page.route(...)` keeps headless runs fast, deterministic, and safe from live API rate limits or network flakiness.
- **Concepts explained:** None.
- **TODO:** Configure SPA fallback for deployment, run full verification, deploy, and open PR into `routing` (Commit 9).

## 2026-12-21 — GitHub Pages SPA deployment & final verification

- **Did:** Configured conditional `base` (`VITE_BASE_PATH || '/'`) via `loadEnv` in `vite.config.ts`, passed `basename={import.meta.env.BASE_URL}` to `<BrowserRouter>` in `src/main.tsx`, and added `.github/workflows/deploy.yml` for GitHub Pages with `VITE_BASE_PATH=/rs-school-react-setup-bm/` and `cp dist/index.html dist/404.html` SPA fallback.
- **Options considered:** Netlify (`_redirects`), Vercel (`vercel.json`), or GitHub Pages (subpath `base` + `BrowserRouter` `basename` + `404.html` fallback). Also gating `base` on `GITHUB_ACTIONS` vs. an explicit deploy-only `VITE_BASE_PATH` env var.
- **Decision & justification:** Chose **GitHub Pages** (matching Task 1's deployment setup) with an explicit deploy-only `VITE_BASE_PATH` env var so local preview and GitHub Actions CI E2E tests stay at `/` while the deployed GitHub Pages build resolves `/rs-school-react-setup-bm/` and serves `404.html` for deep links and page reloads.
- **Concepts explained:** Why `GITHUB_ACTIONS` would affect `ci.yml`'s Playwright E2E job and how `VITE_BASE_PATH` + `basename={import.meta.env.BASE_URL}` + `dist/404.html` handle SPA routing under a GitHub Pages subpath.
- **TODO:** Open Pull Request from `routing_Besika40k` into `routing` with live GitHub Pages URL.

## 2026-12-21 — Visual polish: Rick & Morty dark portal & snowy Christmas theme

- **Did:** Restyled `src/index.css` into an Interdimensional Portal dark theme with frosted-glass surfaces, solid portal-green header brand, spinning glowing portal SVG background (`src/assets/portal.svg`), and pure-CSS parallax snowfall & festive winter accents (all respecting `prefers-reduced-motion`).
- **Options considered:** Interdimensional Portal Dark Theme vs. Citadel Lab / Comic Pop; pure-CSS pseudo-element snowfall & SVG portal vs. adding extra DOM nodes or libraries.
- **Decision & justification:** Chose the dark portal theme with pure-CSS snowfall and a Vite-bundled `src/assets/portal.svg` so the app reflects the Rick & Morty + holiday aesthetic with zero functionality/DOM changes, accessible contrast, and automatic GitHub Pages base-path resolution.
- **Concepts explained:** Using `isolation: isolate` for negative `z-index` pseudo-elements, referencing assets in `src/assets/` for Vite base-path rewriting, and respecting `prefers-reduced-motion`.
- **TODO:** Push visual polish to `routing_Besika40k` so GitHub Pages redeploys, and keep PR targeting `routing` updated.
