import { beforeEach, expect, test } from 'vitest';
import { savedLocationsReducer } from './savedLocationsReducer';
import type { SavedLocation, SavedLocationsAction } from '../types/weather';

function makeLocation(overrides: Partial<SavedLocation> = {}): SavedLocation {
  return {
    id: '1',
    name: 'London, United Kingdom',
    latitude: 51.5,
    longitude: -0.12,
    units: 'metric',
    weather: { tempC: 18, code: 2, fetchedAt: 1000 },
    status: 'success',
    ...overrides,
  };
}

let initialList: SavedLocation[];

beforeEach(() => {
  initialList = [
    makeLocation({ id: '1', name: 'London' }),
    makeLocation({ id: '2', name: 'Tokyo' }),
  ];
});

test('ADD prepends a new location to the top of the list', () => {
  const paris = makeLocation({ id: '3', name: 'Paris' });
  const next = savedLocationsReducer(initialList, {
    type: 'ADD',
    payload: paris,
  });

  expect(next.map((item) => item.id)).toEqual(['3', '1', '2']);
});

test('ADD replaces duplicate id and moves it to the top', () => {
  const updatedTokyo = makeLocation({
    id: '2',
    name: 'Tokyo',
    units: 'imperial',
  });
  const next = savedLocationsReducer(initialList, {
    type: 'ADD',
    payload: updatedTokyo,
  });

  expect(next).toHaveLength(2);
  expect(next[0].id).toBe('2');
  expect(next[0].units).toBe('imperial');
});

test('REMOVE deletes only the matching location', () => {
  const next = savedLocationsReducer(initialList, {
    type: 'REMOVE',
    payload: { id: '1' },
  });

  expect(next.map((item) => item.id)).toEqual(['2']);
});

test('REFETCH_START marks target loading, clears error, and leaves siblings intact', () => {
  const list = [
    makeLocation({ id: '1', status: 'error', error: 'Timeout' }),
    makeLocation({ id: '2', name: 'Tokyo', status: 'success' }),
  ];
  const next = savedLocationsReducer(list, {
    type: 'REFETCH_START',
    payload: { id: '1' },
  });

  expect(next[0].status).toBe('loading');
  expect(next[0].error).toBeUndefined();
  expect(next[0].weather?.tempC).toBe(18);
  expect(next[1]).toBe(list[1]);
});

test('REFETCH_SUCCESS updates only the matching item weather and status', () => {
  const list = [
    makeLocation({ id: '1', status: 'loading' }),
    makeLocation({ id: '2', name: 'Tokyo', status: 'idle' }),
  ];
  const freshWeather = { tempC: 24, code: 0, fetchedAt: 2000 };
  const next = savedLocationsReducer(list, {
    type: 'REFETCH_SUCCESS',
    payload: { id: '1', weather: freshWeather },
  });

  expect(next[0].status).toBe('success');
  expect(next[0].weather).toEqual(freshWeather);
  expect(next[0].error).toBeUndefined();
  expect(next[1]).toBe(list[1]);
});

test('REFETCH_ERROR stores error while preserving cached weather and siblings', () => {
  const list = [
    makeLocation({ id: '1', status: 'loading' }),
    makeLocation({ id: '2', name: 'Tokyo', status: 'success' }),
  ];
  const next = savedLocationsReducer(list, {
    type: 'REFETCH_ERROR',
    payload: { id: '1', error: 'Service unavailable' },
  });

  expect(next[0].status).toBe('error');
  expect(next[0].error).toBe('Service unavailable');
  expect(next[0].weather?.tempC).toBe(18);
  expect(next[1]).toBe(list[1]);
});

test('returns current state unchanged for an unknown runtime action', () => {
  const unknownAction = { type: 'UNKNOWN' } as unknown as SavedLocationsAction;
  const next = savedLocationsReducer(initialList, unknownAction);

  expect(next).toBe(initialList);
});
