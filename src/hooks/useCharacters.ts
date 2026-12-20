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

function useNormalizedPage(isValid: boolean, setSearchParams: SetURLSearchParams): void {
  useEffect(() => {
    if (isValid) {
      return;
    }

    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        next.set('page', '1');
        return next;
      },
      { replace: true },
    );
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

export function useCharacters(): UseCharactersResult {
  const [searchParams, setSearchParams] = useSearchParams();
  const { page, isValid } = parsePageParam(searchParams.get('page'));
  const search = searchParams.get('search') ?? '';
  const requestKey = buildRequestKey(page, search);
  const [state, setState] = useState<CharactersState>(INITIAL_STATE);

  useNormalizedPage(isValid, setSearchParams);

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

  const setPage = useCallback(
    (nextPage: number) => {
      setSearchParams((prev) => {
        const next = new URLSearchParams(prev);
        next.set('page', String(nextPage));
        return next;
      });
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
  };
}
