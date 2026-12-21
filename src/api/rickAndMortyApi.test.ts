import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Character, CharactersResponse } from '../types/character';
import { fetchCharacterById, fetchCharacters } from './rickAndMortyApi';

const MOCK_CHARACTER: Character = {
  id: 1,
  name: 'Rick Sanchez',
  status: 'Alive',
  species: 'Human',
  type: '',
  gender: 'Male',
  origin: { name: 'Earth (C-137)', url: '' },
  location: { name: 'Citadel of Ricks', url: '' },
  image: 'https://rickandmortyapi.com/api/character/avatar/1.jpeg',
  episode: ['https://rickandmortyapi.com/api/episode/1'],
};

const MOCK_RESPONSE: CharactersResponse = {
  info: { count: 1, pages: 1, next: null, prev: null },
  results: [MOCK_CHARACTER],
};

function stubFetch(body: unknown, status = 200) {
  const response = new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
  const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(response);
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

afterEach(() => {
  vi.clearAllMocks();
  vi.unstubAllGlobals();
});

describe('fetchCharacters', () => {
  it('fetches by page without name when search is blank', async () => {
    const fetchMock = stubFetch(MOCK_RESPONSE);
    const controller = new AbortController();

    const result = await fetchCharacters(2, '   ', controller.signal);

    expect(fetchMock).toHaveBeenCalledWith('https://rickandmortyapi.com/api/character?page=2', {
      signal: controller.signal,
    });
    expect(result).toEqual(MOCK_RESPONSE);
  });

  it('includes trimmed name search parameter', async () => {
    const fetchMock = stubFetch(MOCK_RESPONSE);

    await fetchCharacters(1, '  Rick Sanchez  ');

    expect(fetchMock).toHaveBeenCalledWith(
      'https://rickandmortyapi.com/api/character?page=1&name=Rick+Sanchez',
      { signal: undefined },
    );
  });

  it('returns an empty response on 404', async () => {
    stubFetch({ error: 'There is nothing here' }, 404);

    const result = await fetchCharacters(1, 'zzzz');

    expect(result).toEqual({
      info: { count: 0, pages: 0, next: null, prev: null },
      results: [],
    });
  });

  it('throws on non-404 failed responses', async () => {
    stubFetch({ error: 'Server error' }, 500);

    await expect(fetchCharacters(1, '')).rejects.toThrow(
      'Failed to load characters (500). Please try again.',
    );
  });
});

describe('fetchCharacterById', () => {
  it('fetches a character with an encoded ID and forwards AbortSignal', async () => {
    const fetchMock = stubFetch(MOCK_CHARACTER);
    const controller = new AbortController();

    const result = await fetchCharacterById('1/extra', controller.signal);

    expect(fetchMock).toHaveBeenCalledWith('https://rickandmortyapi.com/api/character/1%2Fextra', {
      signal: controller.signal,
    });
    expect(result).toEqual(MOCK_CHARACTER);
  });

  it('throws a not-found error on 404', async () => {
    stubFetch({ error: 'Character not found' }, 404);

    await expect(fetchCharacterById('999')).rejects.toThrow('Character #999 was not found.');
  });

  it('throws a generic status error on other non-OK responses', async () => {
    stubFetch({}, 503);

    await expect(fetchCharacterById('1')).rejects.toThrow(
      'Failed to load character details (503). Please try again.',
    );
  });
});
