import { useEffect, useState } from 'react';
import type { Dispatch, SetStateAction } from 'react';
import { useParams } from 'react-router';
import { fetchCharacterById } from '../api/rickAndMortyApi';
import type { Character } from '../types/character';

interface CharacterDetailState {
  loadedId: string | null;
  character: Character | null;
  error: string | null;
}

export interface UseCharacterDetailResult {
  character: Character | null;
  isLoading: boolean;
  error: string | null;
}

const INITIAL_STATE: CharacterDetailState = {
  loadedId: null,
  character: null,
  error: null,
};

function isAbortError(error: unknown): boolean {
  const isErrorLike = error instanceof DOMException || error instanceof Error;
  return isErrorLike && error.name === 'AbortError';
}

async function runCharacterDetailFetch(
  id: string,
  signal: AbortSignal,
  setState: Dispatch<SetStateAction<CharacterDetailState>>,
): Promise<void> {
  try {
    const character = await fetchCharacterById(id, signal);
    if (!signal.aborted) {
      setState({
        loadedId: id,
        character,
        error: null,
      });
    }
  } catch (err: unknown) {
    if (!signal.aborted && !isAbortError(err)) {
      const message =
        err instanceof Error
          ? err.message
          : 'Something went wrong while loading character details.';
      setState({
        loadedId: id,
        character: null,
        error: message,
      });
    }
  }
}

export function useCharacterDetail(): UseCharacterDetailResult {
  const { id } = useParams<{ id: string }>();
  const [state, setState] = useState<CharacterDetailState>(INITIAL_STATE);

  useEffect(() => {
    if (!id) {
      return;
    }

    const controller = new AbortController();
    void runCharacterDetailFetch(id, controller.signal, setState);

    return () => {
      controller.abort();
    };
  }, [id]);

  if (!id) {
    return {
      character: null,
      isLoading: false,
      error: 'Invalid character ID.',
    };
  }

  const isCurrent = state.loadedId === id;

  return {
    character: isCurrent ? state.character : null,
    isLoading: !isCurrent,
    error: isCurrent ? state.error : null,
  };
}
