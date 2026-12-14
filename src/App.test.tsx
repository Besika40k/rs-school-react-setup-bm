import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import App from './App';
import { fetchWeatherByCoords, searchCityWeather } from './api/weatherApi';
import type { CityWeatherResult } from './api/weatherApi';
import type { SavedLocation, WeatherData } from './types/weather';

vi.mock('./api/weatherApi', () => ({
  searchCityWeather: vi.fn(),
  fetchWeatherByCoords: vi.fn(),
}));

function noop(): void {}

function createDeferred<T>() {
  let resolve: (value: T) => void = noop;
  const promise = new Promise<T>((res) => {
    resolve = res;
  });
  return { promise, resolve };
}

beforeEach(() => {
  window.localStorage.clear();
  vi.clearAllMocks();
});

afterEach(() => {
  vi.restoreAllMocks();
});

test('ignores blank input and supports imperial and metric searches with loading state', async () => {
  const user = userEvent.setup();
  const deferred = createDeferred<CityWeatherResult>();
  vi.mocked(searchCityWeather)
    .mockReturnValueOnce(deferred.promise)
    .mockResolvedValueOnce({
      id: '1850147',
      name: 'Tokyo, Japan',
      latitude: 35.68,
      longitude: 139.76,
      weather: { tempC: 20, code: 0, fetchedAt: 2000 },
    });

  render(<App />);

  await user.click(screen.getByRole('button', { name: 'Search' }));
  expect(searchCityWeather).not.toHaveBeenCalled();

  await user.type(screen.getByLabelText('City'), 'Tokyo');
  await user.click(screen.getByRole('button', { name: /imperial/iu }));
  await user.click(screen.getByRole('button', { name: 'Search' }));

  expect(screen.getByRole('status')).toHaveTextContent('Loading weather...');

  await act(async () => {
    deferred.resolve({
      id: '1850147',
      name: 'Tokyo, Japan',
      latitude: 35.68,
      longitude: 139.76,
      weather: { tempC: 20, code: 0, fetchedAt: 1000 },
    });
    await deferred.promise;
  });

  expect(screen.getByText('Tokyo, Japan')).toBeInTheDocument();
  expect(screen.getByText('68°F')).toBeInTheDocument();

  await user.click(screen.getByRole('button', { name: /metric/iu }));
  await user.click(screen.getByRole('button', { name: 'Search' }));
  expect(await screen.findByText('20°C')).toBeInTheDocument();
});

test('shows readable search error while keeping the console clean', async () => {
  const user = userEvent.setup();
  const consoleErrorSpy = vi.spyOn(console, 'error');
  vi.mocked(searchCityWeather).mockRejectedValueOnce(
    new Error('No city found matching "Nowhere".'),
  );

  render(<App />);

  await user.type(screen.getByLabelText('City'), 'Nowhere');
  await user.click(screen.getByRole('button', { name: 'Search' }));

  expect(await screen.findByRole('alert')).toHaveTextContent('No city found matching "Nowhere".');
  expect(consoleErrorSpy).not.toHaveBeenCalled();
});

test('saves searched city and persists across remounts', async () => {
  const user = userEvent.setup();
  vi.mocked(searchCityWeather).mockResolvedValueOnce({
    id: '2643743',
    name: 'London, United Kingdom',
    latitude: 51.5,
    longitude: -0.12,
    weather: { tempC: 18, code: 2, fetchedAt: 1000 },
  });

  const { unmount } = render(<App />);

  await user.type(screen.getByLabelText('City'), 'London');
  await user.click(screen.getByRole('button', { name: 'Search' }));
  await user.click(await screen.findByRole('button', { name: 'Save location' }));

  expect(screen.getByRole('button', { name: 'Saved' })).toBeDisabled();
  unmount();

  render(<App />);
  const card = screen.getByLabelText('London, United Kingdom');
  expect(within(card).getByText('18°C')).toBeInTheDocument();
});

test('refetches saved items independently and preserves cached data on refetch error', async () => {
  const user = userEvent.setup();
  const seeded: SavedLocation[] = [
    {
      id: '1',
      name: 'London, United Kingdom',
      latitude: 51.5,
      longitude: -0.12,
      units: 'metric',
      weather: { tempC: 15, code: 2, fetchedAt: 1000 },
      status: 'loading',
    },
    {
      id: '2',
      name: 'New York, United States',
      latitude: 40.71,
      longitude: -74.0,
      units: 'imperial',
      weather: { tempC: 20, code: 0, fetchedAt: 1000 },
      status: 'success',
    },
  ];
  window.localStorage.setItem('weather_saved_locations', JSON.stringify(seeded));
  vi.mocked(fetchWeatherByCoords)
    .mockResolvedValueOnce({ tempC: 25, code: 0, fetchedAt: 2000 })
    .mockRejectedValueOnce(new Error('Weather service error (500).'));

  render(<App />);

  await user.click(screen.getByRole('button', { name: 'Refetch London, United Kingdom' }));
  expect(await screen.findByText('25°C')).toBeInTheDocument();

  await user.click(screen.getByRole('button', { name: 'Refetch New York, United States' }));
  const nyCard = screen.getByLabelText('New York, United States');
  expect(await within(nyCard).findByRole('alert')).toHaveTextContent(
    'Weather service error (500).',
  );
  expect(within(nyCard).getByText('68°F')).toBeInTheDocument();
});

test('aborts in-flight refetch when a saved location is removed', async () => {
  const user = userEvent.setup();
  let capturedSignal: AbortSignal | undefined;
  const seeded: SavedLocation[] = [
    {
      id: '1',
      name: 'Paris, France',
      latitude: 48.85,
      longitude: 2.35,
      units: 'metric',
      weather: { tempC: 17, code: 1, fetchedAt: 1000 },
      status: 'success',
    },
  ];
  window.localStorage.setItem('weather_saved_locations', JSON.stringify(seeded));
  vi.mocked(fetchWeatherByCoords).mockImplementation((_lat, _lon, signal) => {
    capturedSignal = signal;
    return new Promise<WeatherData>(() => {});
  });

  render(<App />);

  const refetchBtn = screen.getByRole('button', {
    name: 'Refetch Paris, France',
  });
  await user.click(refetchBtn);
  expect(refetchBtn).toBeDisabled();
  expect(screen.getByRole('status')).toHaveTextContent('Refreshing weather...');

  await user.click(screen.getByRole('button', { name: 'Remove Paris, France' }));
  expect(screen.queryByLabelText('Paris, France')).not.toBeInTheDocument();
  expect(capturedSignal?.aborted).toBe(true);
});

test('Trigger Error activates ErrorBoundary fallback and Try again recovers', async () => {
  const user = userEvent.setup();
  const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

  render(<App />);

  await user.click(screen.getByRole('button', { name: 'Trigger Error' }));
  expect(screen.getByRole('alert')).toHaveTextContent('Something went wrong');
  expect(errorSpy).toHaveBeenCalled();

  await user.click(screen.getByRole('button', { name: 'Try again' }));
  expect(screen.getByRole('heading', { name: 'Weather Dashboard' })).toBeInTheDocument();
});
