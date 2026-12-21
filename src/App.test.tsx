import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, useLocation } from 'react-router';
import { afterEach, expect, test, vi } from 'vitest';
import { fetchCharacters } from './api/rickAndMortyApi';
import { App } from './App';
import type { Character, CharactersResponse } from './types/character';

vi.mock('./api/rickAndMortyApi', () => ({
  fetchCharacters: vi.fn(),
  fetchCharacterById: vi.fn(),
}));

const mockedFetchCharacters = vi.mocked(fetchCharacters);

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

function createPageResponse(results: Character[], pages = 1): CharactersResponse {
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

function renderApp(initialEntries: string[] = ['/']) {
  return render(
    <MemoryRouter initialEntries={initialEntries}>
      <App />
      <LocationDisplay />
    </MemoryRouter>,
  );
}

afterEach(() => {
  vi.clearAllMocks();
  vi.unstubAllGlobals();
});

test('redirects root to /characters?page=1 and renders loaded characters', async () => {
  mockedFetchCharacters.mockResolvedValue(createPageResponse([RICK], 2));

  renderApp(['/']);

  expect(screen.getByTestId('location-display')).toHaveTextContent('/characters?page=1');
  expect(await screen.findByText('Rick Sanchez')).toBeInTheDocument();
  expect(mockedFetchCharacters).toHaveBeenCalledWith(1, '', expect.any(AbortSignal));
});

test('normalizes invalid page params to page=1 while keeping search', async () => {
  mockedFetchCharacters.mockResolvedValue(createPageResponse([RICK], 1));

  renderApp(['/characters?page=abc&search=rick']);

  expect(await screen.findByText('Rick Sanchez')).toBeInTheDocument();
  expect(screen.getByTestId('location-display')).toHaveTextContent(
    '/characters?page=1&search=rick',
  );
  expect(mockedFetchCharacters).toHaveBeenCalledWith(1, 'rick', expect.any(AbortSignal));
});

test('navigates to the About page from the header', async () => {
  const user = userEvent.setup();
  mockedFetchCharacters.mockResolvedValue(createPageResponse([RICK], 1));

  renderApp(['/characters?page=1']);
  await screen.findByText('Rick Sanchez');

  await user.click(screen.getByRole('link', { name: /about/iu }));

  expect(screen.getByTestId('location-display')).toHaveTextContent('/about');
  expect(screen.getByRole('heading', { name: /^about$/iu })).toBeInTheDocument();
  expect(screen.getByText(/besik meskhia/iu)).toBeInTheDocument();
  expect(screen.getByRole('link', { name: /rs school react course/iu })).toHaveAttribute(
    'href',
    'https://rs.school/courses/reactjs',
  );
});

test('shows 404 page on unknown routes and links back to the catalog', async () => {
  const user = userEvent.setup();
  mockedFetchCharacters.mockResolvedValue(createPageResponse([RICK], 1));

  renderApp(['/does-not-exist']);

  expect(screen.getByRole('heading', { name: /404/iu })).toBeInTheDocument();

  await user.click(screen.getByRole('link', { name: /back to character catalog/iu }));

  expect(screen.getByTestId('location-display')).toHaveTextContent('/characters?page=1');
  expect(await screen.findByText('Rick Sanchez')).toBeInTheDocument();
});
