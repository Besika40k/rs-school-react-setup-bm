import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, useLocation } from 'react-router';
import { afterEach, expect, test, vi } from 'vitest';
import { fetchCharacters } from '../api/rickAndMortyApi';
import { App } from '../App';
import type { Character, CharactersResponse } from '../types/character';

vi.mock('../api/rickAndMortyApi', () => ({
  fetchCharacters: vi.fn(),
  fetchCharacterById: vi.fn(),
}));

const mockedFetchCharacters = vi.mocked(fetchCharacters);

function noop(): void {}

function createDeferred<T>() {
  let resolve: (value: T) => void = noop;
  let reject: (reason?: unknown) => void = noop;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

const RICK: Character = {
  id: 1,
  name: 'Rick Sanchez',
  status: 'Alive',
  species: 'Human',
  type: '',
  gender: 'Male',
  origin: { name: 'Earth (C-137)', url: '' },
  location: { name: 'Citadel of Ricks', url: '' },
  image: 'https://rickandmortyapi.com/api/character/avatar/1.jpeg',
  episode: ['ep-1', 'ep-2', 'ep-3'],
};

const MORTY: Character = {
  id: 2,
  name: 'Morty Smith',
  status: 'Alive',
  species: 'Human',
  type: '',
  gender: 'Male',
  origin: { name: 'unknown', url: '' },
  location: { name: 'Citadel of Ricks', url: '' },
  image: 'https://rickandmortyapi.com/api/character/avatar/2.jpeg',
  episode: ['ep-1'],
};

function createPageResponse(results: Character[], pages = 3): CharactersResponse {
  return {
    info: {
      count: results.length * pages,
      pages,
      next: pages > 1 ? 'next' : null,
      prev: null,
    },
    results,
  };
}

function LocationDisplay() {
  const location = useLocation();
  return <div data-testid="location-display">{`${location.pathname}${location.search}`}</div>;
}

function renderCatalog(initialEntry: string) {
  return render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <App />
      <LocationDisplay />
    </MemoryRouter>,
  );
}

afterEach(() => {
  vi.clearAllMocks();
  vi.unstubAllGlobals();
});

test('shows loading indicator first and reveals pagination only after data loads', async () => {
  const deferred = createDeferred<CharactersResponse>();
  mockedFetchCharacters.mockReturnValue(deferred.promise);

  renderCatalog('/characters?page=1');

  expect(screen.getByText(/loading characters/iu)).toBeInTheDocument();
  expect(screen.queryByRole('navigation', { name: /pagination/iu })).not.toBeInTheDocument();

  deferred.resolve(createPageResponse([RICK], 2));

  expect(await screen.findByText('Rick Sanchez')).toBeInTheDocument();
  expect(screen.getByText('Page 1 of 2')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: /previous/iu })).toBeDisabled();
  expect(screen.getByRole('button', { name: /next/iu })).toBeEnabled();
});

test('updates the URL when clicking Next and Previous', async () => {
  const user = userEvent.setup();
  mockedFetchCharacters
    .mockResolvedValueOnce(createPageResponse([RICK], 2))
    .mockResolvedValueOnce(createPageResponse([MORTY], 2))
    .mockResolvedValueOnce(createPageResponse([RICK], 2));

  renderCatalog('/characters?page=1');
  await screen.findByText('Rick Sanchez');

  await user.click(screen.getByRole('button', { name: /next/iu }));

  expect(screen.getByTestId('location-display')).toHaveTextContent('/characters?page=2');
  expect(await screen.findByText('Morty Smith')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: /next/iu })).toBeDisabled();

  await user.click(screen.getByRole('button', { name: /previous/iu }));

  expect(screen.getByTestId('location-display')).toHaveTextContent('/characters?page=1');
  expect(await screen.findByText('Rick Sanchez')).toBeInTheDocument();
});

test('renders an empty state and hides pagination when no characters match', async () => {
  mockedFetchCharacters.mockResolvedValue({
    info: { count: 0, pages: 0, next: null, prev: null },
    results: [],
  });

  renderCatalog('/characters?page=1&search=zzzz');

  expect(await screen.findByText(/no characters found/iu)).toBeInTheDocument();
  expect(screen.queryByRole('navigation', { name: /pagination/iu })).not.toBeInTheDocument();
});

test('displays an alert when character fetching fails', async () => {
  mockedFetchCharacters.mockRejectedValueOnce(new Error('API unavailable'));

  renderCatalog('/characters?page=1');

  expect(await screen.findByRole('alert')).toHaveTextContent('API unavailable');
});

test('falls back to a generic alert message on non-Error rejection', async () => {
  mockedFetchCharacters.mockRejectedValueOnce('network down');

  renderCatalog('/characters?page=1');

  expect(await screen.findByRole('alert')).toHaveTextContent(
    'Something went wrong while loading characters.',
  );
});

test('ignores AbortError without displaying an error alert', async () => {
  mockedFetchCharacters.mockRejectedValueOnce(new DOMException('Request aborted', 'AbortError'));

  renderCatalog('/characters?page=1');
  await Promise.resolve();

  expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  expect(screen.getByText(/loading characters/iu)).toBeInTheDocument();
});

test('submits trimmed search, resets page to 1, and clears back to page 1', async () => {
  const user = userEvent.setup();
  mockedFetchCharacters
    .mockResolvedValueOnce(createPageResponse([MORTY], 3))
    .mockResolvedValueOnce(createPageResponse([RICK], 2))
    .mockResolvedValueOnce(createPageResponse([RICK, MORTY], 3));

  renderCatalog('/characters?page=2');
  await screen.findByText('Morty Smith');

  const searchInput = screen.getByRole('searchbox', {
    name: /search characters/iu,
  });
  await user.type(searchInput, '  rick  ');
  await user.click(screen.getByRole('button', { name: /^search$/iu }));

  expect(screen.getByTestId('location-display')).toHaveTextContent(
    '/characters?page=1&search=rick',
  );
  expect(await screen.findByText('Rick Sanchez')).toBeInTheDocument();

  await user.click(screen.getByRole('button', { name: /^clear$/iu }));

  expect(screen.getByTestId('location-display')).toHaveTextContent('/characters?page=1');
  expect(await screen.findByText('Morty Smith')).toBeInTheDocument();
});

test('preserves the active search param while paginating', async () => {
  const user = userEvent.setup();
  mockedFetchCharacters
    .mockResolvedValueOnce(createPageResponse([RICK], 2))
    .mockResolvedValueOnce(createPageResponse([MORTY], 2));

  renderCatalog('/characters?page=1&search=smith');
  await screen.findByText('Rick Sanchez');

  await user.click(screen.getByRole('button', { name: /next/iu }));

  expect(screen.getByTestId('location-display')).toHaveTextContent(
    '/characters?page=2&search=smith',
  );
  expect(await screen.findByText('Morty Smith')).toBeInTheDocument();
});
