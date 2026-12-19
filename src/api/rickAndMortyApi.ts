import type { Character, CharactersResponse } from '../types/character';

const API_BASE_URL = 'https://rickandmortyapi.com/api';

function createEmptyResponse(): CharactersResponse {
  return {
    info: {
      count: 0,
      pages: 0,
      next: null,
      prev: null,
    },
    results: [],
  };
}

export async function fetchCharacters(
  page: number,
  search: string,
  signal?: AbortSignal,
): Promise<CharactersResponse> {
  const params = new URLSearchParams({ page: String(page) });
  const trimmedSearch = search.trim();

  if (trimmedSearch) {
    params.set('name', trimmedSearch);
  }

  const response = await fetch(`${API_BASE_URL}/character?${params.toString()}`, { signal });

  if (response.status === 404) {
    return createEmptyResponse();
  }

  if (!response.ok) {
    throw new Error(`Failed to load characters (${response.status}). Please try again.`);
  }

  return (await response.json()) as CharactersResponse;
}

export async function fetchCharacterById(id: string, signal?: AbortSignal): Promise<Character> {
  const response = await fetch(`${API_BASE_URL}/character/${encodeURIComponent(id)}`, { signal });

  if (response.status === 404) {
    throw new Error(`Character #${id} was not found.`);
  }

  if (!response.ok) {
    throw new Error(`Failed to load character details (${response.status}). Please try again.`);
  }

  return (await response.json()) as Character;
}
