import { useCallback, useEffect, useState } from 'react';
import type { Dispatch, SetStateAction } from 'react';
import { useSearchParams } from 'react-router';
import type { SetURLSearchParams } from 'react-router';
import { fetchCharacters } from '../api/rickAndMortyApi';
import type { Character, PageInfo } from '../types/character';

const POSITIVE_INT_PATTERN = /^[1-9]\d*$/u;

interface CharactersState {
  loadedKey: string | null;
  characters: Character[];
  pageInfo: PageInfo | null;
  error: string | null;
}

export interface UseCharactersResult {
  characters: Character[];
  pageInfo: PageInfo | null;
  isLoading: boolean;
  error: string | null;
  page: number;
  search: string;
  setPage: (nextPage: number) => void;
  setSearch: (nextSearch: string) => void;
}

const INITIAL_STATE: CharactersState = {
  loadedKey: null,
  characters: [],
  pageInfo: null,
  error: null,
};

function buildRequestKey(page: number, search: string): string {
  return `${page}:${search}`;
}

function isAbortError(error: unknown): boolean {
  const isErrorLike = error instanceof DOMException || error instanceof Error;
  return isErrorLike && error.name === 'AbortError';
}

function parsePageParam(rawPage: string | null): {
  page: number;
  isValid: boolean;
} {
  if (!rawPage || !POSITIVE_INT_PATTERN.test(rawPage)) {
    return { page: 1, isValid: false };
  }
  return { page: Number(rawPage), isValid: true };
}

function updatePageParam(prev: URLSearchParams, nextPage: number): URLSearchParams {
  const next = new URLSearchParams(prev);
  next.set('page', String(nextPage));
  return next;
}

function updateSearchParam(prev: URLSearchParams, nextSearch: string): URLSearchParams {
  const next = new URLSearchParams(prev);
  const trimmed = nextSearch.trim();

  if (trimmed) {
    next.set('search', trimmed);
  } else {
    next.delete('search');
  }

  next.set('page', '1');
  return next;
}

function useNormalizedPage(isValid: boolean, setSearchParams: SetURLSearchParams): void {
  useEffect(() => {
    if (isValid) {
      return;
    }

    setSearchParams((prev) => updatePageParam(prev, 1), { replace: true });
  }, [isValid, setSearchParams]);
}

async function runCharactersFetch(
  page: number,
  search: string,
  signal: AbortSignal,
  setState: Dispatch<SetStateAction<CharactersState>>,
): Promise<void> {
  const requestKey = buildRequestKey(page, search);

  try {
    const data = await fetchCharacters(page, search, signal);
    if (!signal.aborted) {
      setState({
        loadedKey: requestKey,
        characters: data.results,
        pageInfo: data.info,
        error: null,
      });
    }
  } catch (err: unknown) {
    if (!signal.aborted && !isAbortError(err)) {
      const message =
        err instanceof Error ? err.message : 'Something went wrong while loading characters.';
      setState({
        loadedKey: requestKey,
        characters: [],
        pageInfo: null,
        error: message,
      });
    }
  }
}

function useFetchCharacters(isValid: boolean, page: number, search: string): CharactersState {
  const [state, setState] = useState<CharactersState>(INITIAL_STATE);

  useEffect(() => {
    if (!isValid) {
      return;
    }

    const controller = new AbortController();
    void runCharactersFetch(page, search, controller.signal, setState);

    return () => {
      controller.abort();
    };
  }, [isValid, page, search]);

  return state;
}

export function useCharacters(): UseCharactersResult {
  const [searchParams, setSearchParams] = useSearchParams();
  const { page, isValid } = parsePageParam(searchParams.get('page'));
  const search = searchParams.get('search') ?? '';
  const requestKey = buildRequestKey(page, search);

  useNormalizedPage(isValid, setSearchParams);
  const state = useFetchCharacters(isValid, page, search);

  const setPage = useCallback(
    (nextPage: number) => {
      setSearchParams((prev) => updatePageParam(prev, nextPage));
    },
    [setSearchParams],
  );

  const setSearch = useCallback(
    (nextSearch: string) => {
      setSearchParams((prev) => updateSearchParam(prev, nextSearch));
    },
    [setSearchParams],
  );

  const isCurrent = isValid && state.loadedKey === requestKey;

  return {
    characters: isCurrent ? state.characters : [],
    pageInfo: isCurrent ? state.pageInfo : null,
    isLoading: !isCurrent,
    error: isCurrent ? state.error : null,
    page,
    search,
    setPage,
    setSearch,
  };
}
