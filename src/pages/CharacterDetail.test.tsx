import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router';
import { afterEach, expect, test, vi } from 'vitest';
import { fetchCharacterById, fetchCharacters } from '../api/rickAndMortyApi';
import { App } from '../App';
import type { Character, CharactersResponse } from '../types/character';
import { CharacterDetail } from './CharacterDetail';

vi.mock('../api/rickAndMortyApi', () => ({
  fetchCharacters: vi.fn(),
  fetchCharacterById: vi.fn(),
}));

const mockedFetchCharacters = vi.mocked(fetchCharacters);
const mockedFetchCharacterById = vi.mocked(fetchCharacterById);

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

const LIST_RESPONSE: CharactersResponse = {
  info: { count: 1, pages: 3, next: 'next', prev: null },
  results: [RICK],
};

function LocationDisplay() {
  const location = useLocation();
  return <div data-testid="location-display">{`${location.pathname}${location.search}`}</div>;
}

function renderWithApp(initialEntry: string) {
  return render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <App />
      <LocationDisplay />
    </MemoryRouter>,
  );
}

afterEach(() => {
  vi.clearAllMocks();
});

test('opens detail panel via Outlet, shows loading, and preserves params on close', async () => {
  const user = userEvent.setup();
  const deferred = createDeferred<Character>();
  mockedFetchCharacters.mockResolvedValue(LIST_RESPONSE);
  mockedFetchCharacterById.mockReturnValue(deferred.promise);

  renderWithApp('/characters?page=2&search=rick');
  await screen.findByText('Rick Sanchez');
  expect(screen.queryByRole('complementary')).not.toBeInTheDocument();

  await user.click(screen.getByRole('link', { name: /rick sanchez/iu }));

  expect(screen.getByTestId('location-display')).toHaveTextContent(
    '/characters/1?page=2&search=rick',
  );
  const panel = screen.getByRole('complementary', {
    name: /character details/iu,
  });
  expect(within(panel).getByText(/loading character/iu)).toBeInTheDocument();

  deferred.resolve(RICK);

  expect(await within(panel).findByRole('heading', { name: 'Rick Sanchez' })).toBeInTheDocument();
  expect(within(panel).getByText('Earth (C-137)')).toBeInTheDocument();
  expect(within(panel).getByText('3')).toBeInTheDocument();
  expect(screen.getByRole('link', { name: /rick sanchez/iu })).toHaveAttribute(
    'aria-current',
    'page',
  );

  await user.click(within(panel).getByRole('link', { name: /close/iu }));

  expect(screen.getByTestId('location-display')).toHaveTextContent(
    '/characters?page=2&search=rick',
  );
  expect(screen.queryByRole('complementary')).not.toBeInTheDocument();
});

test('shows an error alert in the detail panel when loading a character fails', async () => {
  mockedFetchCharacters.mockResolvedValue(LIST_RESPONSE);
  mockedFetchCharacterById.mockRejectedValueOnce(new Error('Character #999 was not found.'));

  renderWithApp('/characters/999?page=1');

  const panel = screen.getByRole('complementary', {
    name: /character details/iu,
  });
  expect(await within(panel).findByRole('alert')).toHaveTextContent(
    'Character #999 was not found.',
  );
});

test('shows an invalid ID alert when rendered without an :id route param', () => {
  render(
    <MemoryRouter initialEntries={['/characters']}>
      <CharacterDetail />
    </MemoryRouter>,
  );

  expect(screen.getByRole('alert')).toHaveTextContent('Invalid character ID.');
  expect(mockedFetchCharacterById).not.toHaveBeenCalled();
});

test('falls back to a generic alert on non-Error rejection', async () => {
  mockedFetchCharacterById.mockRejectedValueOnce('unexpected failure');

  render(
    <MemoryRouter initialEntries={['/characters/42']}>
      <Routes>
        <Route path="/characters/:id" element={<CharacterDetail />} />
      </Routes>
    </MemoryRouter>,
  );

  expect(await screen.findByRole('alert')).toHaveTextContent(
    'Something went wrong while loading character details.',
  );
});

test('ignores AbortError without showing an alert', async () => {
  mockedFetchCharacterById.mockRejectedValueOnce(new DOMException('Aborted', 'AbortError'));

  render(
    <MemoryRouter initialEntries={['/characters/42']}>
      <Routes>
        <Route path="/characters/:id" element={<CharacterDetail />} />
      </Routes>
    </MemoryRouter>,
  );

  await Promise.resolve();

  expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  expect(screen.getByText(/loading character details/iu)).toBeInTheDocument();
});
