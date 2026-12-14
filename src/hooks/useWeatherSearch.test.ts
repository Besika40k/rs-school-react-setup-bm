import { act, renderHook, waitFor } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import { searchCityWeather } from '../api/weatherApi';
import type { CityWeatherResult } from '../api/weatherApi';
import { useWeatherSearch } from './useWeatherSearch';
import type { SearchRequest } from './useWeatherSearch';

vi.mock('../api/weatherApi', () => ({
  searchCityWeather: vi.fn(),
}));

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
const SAMPLE_RESULT: CityWeatherResult = {
  id: '10',
  name: 'Rome, Italy',
  latitude: 41.9,
  longitude: 12.5,
  weather: { tempC: 22, code: 0, fetchedAt: 1000 },
};

afterEach(() => {
  vi.clearAllMocks();
});

test('returns idle state when request is null', () => {
  const { result } = renderHook(() => useWeatherSearch(null));

  expect(result.current.status).toBe('idle');
  expect(result.current.data).toBeNull();
});

test('transitions from loading to success when search resolves', async () => {
  const deferred = createDeferred<CityWeatherResult>();
  vi.mocked(searchCityWeather).mockReturnValueOnce(deferred.promise);

  const req: SearchRequest = { city: 'Rome', units: 'metric', requestId: 1 };
  const { result } = renderHook(() => useWeatherSearch(req));

  expect(result.current.status).toBe('loading');

  await act(async () => {
    deferred.resolve(SAMPLE_RESULT);
    await deferred.promise;
  });

  expect(result.current.status).toBe('success');
  expect(result.current.data).toEqual(SAMPLE_RESULT);
});

test('handles Error and non-Error rejections cleanly', async () => {
  vi.mocked(searchCityWeather)
    .mockRejectedValueOnce(new Error('No city found matching "Xyz".'))
    .mockRejectedValueOnce('unexpected');

  const { result, rerender } = renderHook(
    ({ req }: { req: SearchRequest }) => useWeatherSearch(req),
    { initialProps: { req: { city: 'Xyz', units: 'imperial', requestId: 1 } } },
  );

  await waitFor(() => expect(result.current.status).toBe('error'));
  expect(result.current.error).toBe('No city found matching "Xyz".');

  rerender({ req: { city: 'Xyz', units: 'metric', requestId: 2 } });

  await waitFor(() => expect(result.current.status).toBe('error'));
  expect(result.current.error).toBe('Something went wrong while fetching weather.');
});

test('ignores AbortError and aborts in-flight requests on supersede or unmount', async () => {
  const signals: AbortSignal[] = [];
  vi.mocked(searchCityWeather).mockImplementation((_city, signal) => {
    if (signal) {
      signals.push(signal);
    }
    if (signals.length === 1) {
      return Promise.reject(new DOMException('Aborted', 'AbortError'));
    }
    return new Promise<CityWeatherResult>(() => {});
  });

  const { result, rerender, unmount } = renderHook(
    ({ req }: { req: SearchRequest }) => useWeatherSearch(req),
    { initialProps: { req: { city: 'A', units: 'metric', requestId: 1 } } },
  );

  await act(async () => {
    await Promise.resolve();
  });
  expect(result.current.status).toBe('loading');

  rerender({ req: { city: 'B', units: 'metric', requestId: 2 } });
  expect(signals[0]?.aborted).toBe(true);

  unmount();
  expect(signals[1]?.aborted).toBe(true);
});
