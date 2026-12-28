# Decision log — Mini-shop (Task 3)

## 2026-12-26 — Project setup, state library, and initial app sketch

- **Did:** Created working branch `state-management_Besika40k` from `state-management`, installed `pnpm@12.4.1`, ran `pnpm install`, and added `zustand`.
- **Options considered:**
  - State library: Redux Toolkit vs Zustand (criteria: structure vs boilerplate, selective subscriptions / partial updates, immutability model, DevTools & persistence middleware, testing & store reset, Task 4 query library pairing; reading: `docs/state-management.md` → _Theory_ and _Questions to weigh_).
  - Product data source: FakeStore API vs local `products.json`.
- **Decision & justification:**
  - Chose **Zustand** — minimal boilerplate for client state like a cart, built-in `persist` middleware, and pairs cleanly with TanStack Query in Task 4.
  - Chose a **local `products.json`** for fast, reliable development now, leaving real API fetching for Task 4.
  - Initial sketch: shared Header (navigation, theme toggle via Context, cart badge), Catalog page (`/`) with product cards, slide-out Cart drawer, and Product Detail page (`/product/:id`) so cart persistence across navigation is meaningful.
- **Concepts explained:** None yet (initial setup & library selection).
- **TODO:** Decide router library, store shape / slices & selectors, Context vs store rationale, cart persistence setup, and testing / E2E strategy.

## 2026-12-26 — Router, Zustand store shape, and cart persistence

- **Did:** Installed `react-router` and locked in the routing layout, Zustand store shape/selector strategy, and persistence mechanism before implementation.
- **Options considered:**
  - Router: React Router vs TanStack Router vs no router (criteria: what cart persistence across navigation requires, setup cost vs Task 2 familiarity, stack fit; reading: `docs/router.md`).
  - Store shape & selectors: products in store vs static data module; normalized cart items (`{ productId, quantity }`) vs product snapshots; derived vs stored totals; granular selectors for partial updates (reading: `docs/state-management.md` → _Zustand Path_).
  - Persistence: Zustand's built-in `persist` middleware vs custom hook / `store.subscribe` syncing to `localStorage` (criteria: where sync logic lives, rehydration on load, test reset ergonomics; reading: `docs/state-management.md` → _Zustand Path_).
- **Decision & justification:**
  - **Router:** Chose **React Router** (`/` catalog and `/product/:id` detail inside a shared Layout with `<Outlet />`) — real URLs prove cart persistence across navigation, and it matches what was already used in Task 2 with minimal setup.
  - **Store shape & selectors:** Keep static products outside the store in a data module and store only mutable cart state (`items: { productId, quantity }[]` + actions); derive `totalItems` and `totalPrice` with selectors rather than storing them; use narrow per-component selectors (Header badge → total count, each `ProductCard` → only its own item quantity + stable `addItem` action, Theme toggle → Context only).
  - **Cart persistence:** Chose Zustand's built-in **`persist` middleware** (using `partialize` to persist only `items`) — keeps sync logic in the store, hydrates immediately on load, and resets cleanly in Vitest via `localStorage.clear()` + `setState`.
- **Concepts explained:** None yet.
- **TODO:** Build Step 1 (product data module + Zustand cart store with selectors & persistence), then decide Context-vs-store rationale before ThemeContext, followed by Router shell/UI, unit tests, and E2E scope & strategy.

## 2026-12-26 — Product data module and Zustand cart store

- **Did:** Created static product types and catalog data (`src/types/product.ts`, `src/data/products.json`, `src/data/products.ts`), and student implemented `src/store/cartStore.ts` with immutable actions (`addItem`, `removeItem`, `updateQuantity`, `clearCart`), `persist` middleware (`partialize` on `items`), and primitive-returning selectors (`selectTotalItems`, `selectTotalPrice`, `selectItemQuantity`).
- **Options considered:** Covered in prior store shape & persistence decision (`docs/state-management.md`).
- **Decision & justification:** Implemented per logged design — `updateQuantity` removes items when `quantity <= 0`, `addItem` updates/appends immutably without mutating existing arrays or objects, and selectors return primitives so Zustand's strict equality check prevents unrelated re-renders.
- **Concepts explained:** Immutable array/object updates in Zustand `set`, referential equality vs primitive return values in selectors for partial updates.
- **TODO:** Lock in Context-vs-store rationale and theme persistence/DOM details, then implement `ThemeContext`.

## 2026-12-26 — End-of-session wrap-up

- **Did:** Student added 2-decimal rounding (`Math.round(rawTotal * 100) / 100`) to `selectTotalPrice` in `src/store/cartStore.ts`; verified `lint`, `format`, and `build` pass before pausing for the day.
- **Options considered:**
  - Context vs store (theme vs cart): frequency of change, consumer fan-out, and Context lacking selective subscriptions (`docs/context-api.md` → _Understanding Context API_).
  - Unit testing strategy (`docs/README.md` → Vitest / RTL links) and Playwright E2E scope & structure (`docs/README.md` → Playwright links).
- **Decision & justification:**
  - Context vs store (theme vs cart): **Deferred by student** — paused for the day; revisit first thing next session before implementing `ThemeContext`.
  - Unit testing strategy: **Unresolved (not student's call)** — not reached this session; will decide before Step 5.
  - E2E scope & structure: **Unresolved (not student's call)** — not reached this session; will decide before Step 6.
- **Concepts explained:** Floating-point precision rounding in derived price totals.
- **TODO:** Start next session with the Context-vs-store rationale and `ThemeContext`, then Router/pages, Cart drawer + CSS, unit tests, and Playwright E2E tests.

## 2026-12-27 — Context vs store rationale and ThemeContext design

- **Did:** Locked in the Context-vs-store rationale (Feature 6) and `ThemeContext` initialization, persistence, and DOM sync strategy before implementing `ThemeContext`.
- **Options considered:**
  - Context vs store (theme vs cart): frequency of updates, consumer scope, and Context lacking selective subscriptions (`docs/context-api.md` → _Understanding Context API_).
  - Initial theme & persistence: fixed `'light'` default vs `localStorage` persistence vs `prefers-color-scheme` fallback.
  - DOM integration: `data-theme` attribute on `document.documentElement` (`<html>`) synced in `useEffect` with CSS custom properties vs other styling approaches.
- **Decision & justification:**
  - **Context vs store rationale:** Theme rarely changes, and when it does the entire app needs to update anyway, so React Context re-rendering all consumers is fine. Cart state changes often during normal browsing, and updating one item should only re-render the badge, drawer, and that specific product card rather than unrelated UI. Because React Context has no selective subscriptions and notifies every consumer on any update, the cart belongs in Zustand where narrow selectors keep re-renders scoped to what actually changed.
  - **Initial theme & persistence:** Check `localStorage` first, fall back to `prefers-color-scheme` (defaulting to `'light'` if unavailable), and persist toggles to `localStorage`.
  - **DOM integration:** Sync `data-theme` on `document.documentElement` (`<html>`) inside a `useEffect` and style light/dark modes with CSS custom properties.
- **Concepts explained:** None yet.
- **TODO:** Implement `src/context/ThemeContext.tsx` (provider + custom `useTheme` hook), then build Router shell/pages, Cart drawer + CSS, unit tests, and E2E tests.

## 2026-12-27 — ThemeContext implementation

- **Did:** Student implemented `src/context/ThemeContext.tsx` with `ThemeProvider` (lazy `localStorage` → `prefers-color-scheme` → `'light'` initialization, `useEffect` syncing `document.documentElement.dataset.theme` and `localStorage`, memoized context value) and fail-fast `useTheme` hook.
- **Options considered:** Covered in prior Context-vs-store & `ThemeContext` design entry (`docs/context-api.md`).
- **Decision & justification:** Implemented per logged design — lazy initializer avoids repeated storage/media-query reads on re-renders, and `useTheme` throws when called outside `ThemeProvider` to fail fast instead of hiding missing provider bugs behind silent defaults.
- **Concepts explained:** Lazy `useState` initialization vs calling an initializer on every render, fail-fast Context hooks, memoizing Context values.
- **TODO:** Wire React Router shell (`BrowserRouter`, `Layout`, `Header`, `CatalogPage`, `ProductDetailPage`), then Cart drawer + light/dark CSS, unit tests, and Playwright E2E tests.

## 2026-12-27 — Cart drawer state placement and fallback routing

- **Did:** Decided drawer open/closed state placement and fallback route behavior before implementing the router shell and pages.
- **Options considered:**
  - Cart drawer `isOpen` state: local `useState` in `Layout` vs global boolean in `useCartStore` (criteria: which components open/close it, and whether transient UI state belongs in global domain state).
  - Fallback handling for invalid product IDs (`/product/:id`) and unknown URLs (`*`).
- **Decision & justification:**
  - **Drawer state:** Keep `isCartOpen` in local `useState` inside `Layout` (passed to `Header` and `CartDrawer`) — only the header button and drawer toggle it, and panel open/closed state is temporary UI state rather than domain data for the global cart store.
  - **Fallback routes:** Show a friendly "Product not found" message with a link back to `/` inside `ProductDetailPage` for unknown IDs, and render a `NotFoundPage` inside `Layout` for `*` so the header, theme toggle, and cart badge remain accessible.
- **Concepts explained:** Keeping `<BrowserRouter>` in `src/main.tsx` outside `<App />` so Vitest can render `<App />` inside `<MemoryRouter initialEntries={...}>` with isolated route state per test.
- **TODO:** Implement Step 3 (`main.tsx`, `App.tsx`, `Layout`, `Header`, `ProductCard`, `CatalogPage`, `ProductDetailPage`, `NotFoundPage`), then Step 4 (Cart drawer + CSS), unit tests, and Playwright E2E tests.

## 2026-12-27 — Router shell, shared Layout/Header, and Catalog/Detail pages

- **Did:** Student wired `<ThemeProvider>` and `<BrowserRouter basename={import.meta.env.BASE_URL}>` in `src/main.tsx`, defined declarative routes in `src/App.tsx`, and built `Layout`, `Header`, `ProductCard`, `CatalogPage` (with category filters), `ProductDetailPage` (split into `ProductNotFound` + `AddToCartControls`), `NotFoundPage`, and updated the smoke test in `src/App.test.tsx`.
- **Options considered:** Covered in prior Router and drawer state placement decisions (`docs/router.md`).
- **Decision & justification:** Implemented per logged design — `Layout` owns local `isCartOpen` state, `Header` subscribes only to `selectTotalItems`, and `ProductCard` / `AddToCartControls` subscribe narrowly to `selectItemQuantity(id)` + `addItem` so sibling cards and static detail info stay isolated from unrelated cart updates.
- **Concepts explained:** Extracting `AddToCartControls` keeps cart store subscriptions scoped to the interactive control rather than re-rendering the entire detail view.
- **TODO:** Build Step 4 (`CartDrawer` + plain CSS light/dark styling), then decide unit testing strategy (Step 5) and Playwright E2E scope & structure (Step 6).

## 2026-12-27 — End-of-session wrap-up

- **Did:** Verified Step 3 passes `verify:harness`, `vitest run`, `oxfmt`, and `tsc --noEmit && vite build` (1 minor lint warning remaining in `src/App.test.tsx` for the regex `u` flag); paused before Step 4 for the day.
- **Options considered:**
  - Unit testing strategy (`docs/README.md` → Vitest / RTL links) and Playwright E2E scope & structure (`docs/README.md` → Playwright links).
- **Decision & justification:**
  - Unit testing strategy: **Unresolved (not student's call)** — not reached this session; will decide before Step 5.
  - E2E scope & structure: **Unresolved (not student's call)** — not reached this session; will decide before Step 6.
- **Concepts explained:** None new in wrap-up.
- **TODO:** Start next session with Step 4 (`CartDrawer` + `src/index.css` + fix `/catalog/iu` warning), then Step 5 (unit testing strategy + Vitest/RTL tests) and Step 6 (E2E strategy + Playwright tests + deploy).

## 2026-12-28 — CartDrawer, Layout integration, and light/dark CSS

- **Did:** Student implemented `src/components/CartDrawer.tsx` (line items with quantity stepper, remove, clear cart, totals, empty state, backdrop button, and `Escape` key handler with cleanup), wired `<CartDrawer />` into `src/components/Layout.tsx` with `useCallback` handlers, added full light/dark CSS custom property styling in `src/index.css`, and fixed the regex `u` flag warning in `src/App.test.tsx`.
- **Options considered:** Covered in prior drawer state placement and `ThemeContext` CSS custom properties decisions.
- **Decision & justification:** Implemented per logged design — `CartDrawer` stays mounted inside `Layout` across route changes, and `Escape` listener cleans up on close/unmount to prevent stacked listeners and memory leaks.
- **Concepts explained:** `useEffect` cleanup for `window` event listeners, stabilizing `onClose` with `useCallback`, and splitting `CartDrawer` so closed drawers avoid unnecessary store subscriptions.
- **TODO:** Clear the two `max-lines-per-function` warnings in `src/components/CartDrawer.tsx`, decide unit testing strategy (Step 5), write Vitest + RTL tests (≥ 80% statement coverage), then decide E2E strategy and write Playwright specs (Step 6).

## 2026-12-28 — CartDrawer refactor and unit testing strategy

- **Did:** Student refactored `src/components/CartDrawer.tsx` (`useEscapeKey`, `QuantityStepper`, `CartDrawerBody`, `CartDrawerFooter`, and early `if (!isOpen) return null` before `CartDrawerContent`), clearing all Oxlint warnings (0 warnings, 0 errors), and locked in the Vitest + RTL unit testing strategy.
- **Options considered:** Unit testing scope (direct store & context tests vs component/integration tests), state/DOM isolation between tests, and testing user-visible behavior vs implementation details (`docs/README.md` → Vitest / RTL links, `docs/state-management.md` → _Zustand Testing_).
- **Decision & justification:**
  - **Store vs component scope:** Test `useCartStore` directly (`cartStore.test.ts`) for actions, `quantity <= 0` edge cases, selectors (`selectTotalItems`, `selectItemQuantity`, rounded `selectTotalPrice`), immutability, and `'cart-storage'` persistence/rehydration; test user flows via RTL across `CatalogPage`, `ProductCard`, `ProductDetailPage`, `CartDrawer`, and `App` routing (`/`, `/product/:id`, unknown product ID, `*` 404).
  - **`ThemeContext` coverage:** Verify `localStorage` priority over `prefers-color-scheme`, invalid stored value fallback, `matchMedia` dark/light/`undefined` fallbacks, initial `data-theme` + `localStorage` sync, toggle persistence, and throwing outside `ThemeProvider`.
  - **Test isolation:** Reset `localStorage.clear()`, `useCartStore.setState({ items: [] })`, and `delete document.documentElement.dataset.theme` in `beforeEach`; restore `matchMedia`/`console.error` mocks in `afterEach`; use `useCartStore.persist.rehydrate()` for rehydration tests.
  - **Behavior over internals:** Prefer semantic RTL role/label queries and `userEvent.setup()` over CSS selectors, plus a focused render-counter test confirming adding `kb-mech-75` does not re-render an unrelated `ceramic-mug` card or theme-only component.
- **Concepts explained:** None new.
- **TODO:** Implement the Vitest + RTL test files and verify `pnpm coverage` meets thresholds (statements/lines ≥ 80%), then decide Playwright E2E scope & structure (Step 6).

## 2026-12-28 — Unit and component tests (Vitest + RTL)

- **Did:** Student wrote 27 unit and component tests across `src/store/cartStore.test.ts`, `src/context/ThemeContext.test.tsx`, `src/components/CartDrawer.test.tsx`, and `src/App.test.tsx` (including a selective re-render isolation test). All 27 tests pass with **98.56% statements / 84.48% branches / 98.57% functions / 100% lines** coverage; `verify:harness`, `oxlint` (0 warnings/errors), `oxfmt`, and `build` all pass.
- **Options considered:** Covered in prior unit testing strategy entry (`docs/README.md` → Vitest / RTL links).
- **Decision & justification:** Implemented per logged strategy — direct store and context unit tests paired with semantic RTL user-flow tests and scoped `within` / anchored queries to avoid ambiguous multiple-element matches.
- **Concepts explained:** Disambiguating multiple RTL role/text matches with `within` and exact regex anchors, avoiding `undefined` stub warnings (`vi.stubGlobal('matchMedia', null)`).
- **TODO:** Decide Playwright E2E scope & structure, install Chromium if needed, write E2E specs in `e2e/`, verify `pnpm e2e` passes against the production build, and push for CI + GitHub Pages deployment.

## 2026-12-28 — Mid-day pause before Step 6

- **Did:** Paused with all app features and all 27 unit/component tests passing (98.56% statements / 100% lines coverage).
- **Options considered:** Playwright E2E scope & structure (journeys, inline locators vs Page Object helper, `localStorage` isolation, network determinism; reading: `docs/README.md` → Playwright links).
- **Decision & justification:** E2E scope & structure: **Deferred by student** — returning later today to decide and finish Step 6.
- **Concepts explained:** None new.
- **TODO:** Lock in Playwright E2E scope & structure, install Chromium, write `e2e/` specs, verify `pnpm e2e`, and push for CI + GitHub Pages deploy.

## 2026-12-28 — Playwright E2E scope and structure

- **Did:** Locked in the Playwright E2E testing strategy (journeys, spec organization, isolation, and network determinism) and began installing Playwright's Chromium binary.
- **Options considered:**
  - User journeys: core flows to verify against the production build (`pnpm build && pnpm preview`).
  - Spec organization: inline role-based locators vs Page Object helper class (criteria: readability, reuse, suite size; reading: `docs/README.md` → Playwright links).
  - Test isolation: fresh browser context per test + explicit `colorScheme` vs manual storage resets.
  - Network handling: `page.route` API stubbing vs bundled local data (criteria: CI reliability, what the E2E suite proves).
- **Decision & justification:**
  - **User journeys:** Cover catalog filtering, adding to cart from `/` and `/product/:id` (with custom quantity), drawer updates (`+`/`−`, Remove, Clear Cart, close via `Escape`), cart persistence across route navigation and `page.reload()`, light/dark theme toggle persisting across reload, and the unknown product fallback route — proves every core flow of the built app works.
  - **Spec organization:** Use inline role-based locators directly in the spec (no Page Object class) — small test suite, so self-contained tests are easier to read and maintain without extra boilerplate.
  - **Test isolation:** Rely on Playwright's fresh browser context per test so `localStorage` starts clean automatically, plus `test.use({ colorScheme: 'light' })` so the starting theme is predictable locally and in CI.
  - **Network & determinism:** No `page.route` stubbing — product data and SVG images are bundled locally, so CI is already deterministic and proves real-browser routing, persistence, theming, and interactive UI.
- **Concepts explained:** None new.
- **TODO:** Replace starter smoke spec in `e2e/` with real user-journey specs, verify `pnpm e2e` passes against the built app, commit, push, and verify CI + GitHub Pages deploy.

## 2026-12-28 — Playwright E2E tests completed

- **Did:** Installed Playwright Chromium, replaced the starter smoke test in `e2e/example.spec.ts` with 7 full user-journey specs (catalog filtering, add from catalog + route navigation persistence, custom quantity on detail page + reload persistence, drawer quantity steppers + `Escape` close, remove single item + Clear Cart + reload, light/dark theme toggle + reload, and unknown product fallback), and verified all checks pass (`verify:harness`, `oxlint` 0 warnings/0 errors, `oxfmt`, `vitest --coverage` 27/27 at 98.56% statements / 100% lines, `tsc --noEmit && vite build`, and `playwright test` 7/7 passed in 5.1s against `pnpm build && pnpm preview`).
- **Options considered:** Covered in prior Playwright E2E scope & structure decision (`docs/README.md` → Playwright links).
- **Decision & justification:** Implemented per logged strategy — inline semantic role-based locators, fresh browser context per test, `test.use({ colorScheme: 'light' })`, and bundled local data for deterministic CI execution.
- **Concepts explained:** None new.
- **TODO:** Commit E2E spec and final `CHANGELOG.md`, push `state-management_Besika40k`, verify CI + GitHub Pages deployment, and open PR into `state-management`.
