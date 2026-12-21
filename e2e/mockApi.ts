import type { Page, Route } from '@playwright/test';
import type { Character, CharactersResponse } from '../src/types/character';

const PLACEHOLDER_AVATAR =
  'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64"><rect width="64" height="64" fill="%230f766e"/></svg>';

const PAGE_SIZE = 2;

const MOCK_CHARACTERS: Character[] = [
  {
    id: 1,
    name: 'Rick Sanchez',
    status: 'Alive',
    species: 'Human',
    type: '',
    gender: 'Male',
    origin: { name: 'Earth (C-137)', url: '' },
    location: { name: 'Citadel of Ricks', url: '' },
    image: PLACEHOLDER_AVATAR,
    episode: ['ep-1', 'ep-2', 'ep-3'],
  },
  {
    id: 2,
    name: 'Morty Smith',
    status: 'Alive',
    species: 'Human',
    type: '',
    gender: 'Male',
    origin: { name: 'unknown', url: '' },
    location: { name: 'Citadel of Ricks', url: '' },
    image: PLACEHOLDER_AVATAR,
    episode: ['ep-1', 'ep-2'],
  },
  {
    id: 3,
    name: 'Summer Smith',
    status: 'Alive',
    species: 'Human',
    type: '',
    gender: 'Female',
    origin: { name: 'Earth (Replacement Dimension)', url: '' },
    location: { name: 'Earth (Replacement Dimension)', url: '' },
    image: PLACEHOLDER_AVATAR,
    episode: ['ep-1', 'ep-2', 'ep-3', 'ep-4'],
  },
  {
    id: 4,
    name: 'Beth Smith',
    status: 'Alive',
    species: 'Human',
    type: '',
    gender: 'Female',
    origin: { name: 'Earth (Replacement Dimension)', url: '' },
    location: { name: 'Earth (Replacement Dimension)', url: '' },
    image: PLACEHOLDER_AVATAR,
    episode: ['ep-1'],
  },
];

function buildListResponse(pageNumber: number, nameQuery: string): CharactersResponse | null {
  const normalized = nameQuery.trim().toLowerCase();
  const filtered = normalized
    ? MOCK_CHARACTERS.filter((item) => item.name.toLowerCase().includes(normalized))
    : MOCK_CHARACTERS;

  const totalPages = Math.ceil(filtered.length / PAGE_SIZE);
  if (filtered.length === 0 || pageNumber < 1 || pageNumber > totalPages) {
    return null;
  }

  const startIndex = (pageNumber - 1) * PAGE_SIZE;
  return {
    info: {
      count: filtered.length,
      pages: totalPages,
      next: pageNumber < totalPages ? 'next' : null,
      prev: pageNumber > 1 ? 'prev' : null,
    },
    results: filtered.slice(startIndex, startIndex + PAGE_SIZE),
  };
}

async function fulfillJson(route: Route, body: unknown, status = 200): Promise<void> {
  await route.fulfill({
    status,
    contentType: 'application/json',
    body: JSON.stringify(body),
  });
}

async function handleCharacterRoute(route: Route): Promise<void> {
  const url = new URL(route.request().url());
  const detailMatch = /\/api\/character\/([^/]+)$/u.exec(url.pathname);

  if (detailMatch) {
    const id = Number(decodeURIComponent(detailMatch[1]));
    const character = MOCK_CHARACTERS.find((item) => item.id === id);
    if (!character) {
      await fulfillJson(route, { error: 'Character not found' }, 404);
      return;
    }
    await fulfillJson(route, character);
    return;
  }

  const pageNumber = Number(url.searchParams.get('page') ?? '1');
  const nameQuery = url.searchParams.get('name') ?? '';
  const listResponse = buildListResponse(pageNumber, nameQuery);

  if (!listResponse) {
    await fulfillJson(route, { error: 'There is nothing here' }, 404);
    return;
  }

  await fulfillJson(route, listResponse);
}

export async function mockRickAndMortyApi(page: Page): Promise<void> {
  await page.route('https://rickandmortyapi.com/api/character**', handleCharacterRoute);
}
