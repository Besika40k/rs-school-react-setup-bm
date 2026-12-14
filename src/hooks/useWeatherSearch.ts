import { useEffect, useState } from 'react';
import { searchCityWeather } from '../api/weatherApi';
import type { CityWeatherResult } from '../api/weatherApi';
import type { Status, Units } from '../types/weather';

export interface SearchRequest {
  city: string;
  units: Units;
  requestId: number;
}

export interface WeatherSearchState {
  status: Status;
  data: CityWeatherResult | null;
  error: string | null;
  units: Units;
}

interface SettledResult {
  requestId: number;
  status: 'success' | 'error';
  data: CityWeatherResult | null;
  error: string | null;
}

const IDLE_STATE: WeatherSearchState = {
  status: 'idle',
  data: null,
  error: null,
  units: 'metric',
};

function isAbortError(error: unknown): boolean {
  const isErrorLike = error instanceof DOMException || error instanceof Error;
  return isErrorLike && error.name === 'AbortError';
}

function getErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'Something went wrong while fetching weather.';
}

async function fetchSearchOutcome(
  request: SearchRequest,
  signal: AbortSignal,
): Promise<SettledResult | null> {
  try {
    const result = await searchCityWeather(request.city, signal);
    if (signal.aborted) {
      return null;
    }
    return {
      requestId: request.requestId,
      status: 'success',
      data: result,
      error: null,
    };
  } catch (err: unknown) {
    if (signal.aborted || isAbortError(err)) {
      return null;
    }
    return {
      requestId: request.requestId,
      status: 'error',
      data: null,
      error: getErrorMessage(err),
    };
  }
}

export function useWeatherSearch(request: SearchRequest | null): WeatherSearchState {
  const [settled, setSettled] = useState<SettledResult | null>(null);

  useEffect(() => {
    if (!request) {
      return;
    }

    const controller = new AbortController();

    void fetchSearchOutcome(request, controller.signal).then((outcome) => {
      if (outcome) {
        setSettled(outcome);
      }
    });

    return () => {
      controller.abort();
    };
  }, [request]);

  if (!request) {
    return IDLE_STATE;
  }

  if (settled?.requestId !== request.requestId) {
    return {
      status: 'loading',
      data: null,
      error: null,
      units: request.units,
    };
  }

  return {
    status: settled.status,
    data: settled.data,
    error: settled.error,
    units: request.units,
  };
}
