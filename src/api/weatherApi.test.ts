import { afterEach, expect, test, vi } from 'vitest';
import { fetchWeatherByCoords, searchCityWeather } from './weatherApi';

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

afterEach(() => {
  vi.restoreAllMocks();
});

test('searchCityWeather geocodes city, forwards signal, and fetches forecast', async () => {
  const controller = new AbortController();
  const fetchSpy = vi
    .spyOn(globalThis, 'fetch')
    .mockResolvedValueOnce(
      jsonResponse({
        results: [
          {
            id: 2643743,
            name: 'London',
            country: 'United Kingdom',
            latitude: 51.5,
            longitude: -0.12,
          },
        ],
      }),
    )
    .mockResolvedValueOnce(jsonResponse({ current: { temperature_2m: 19.2, weather_code: 2 } }));

  const result = await searchCityWeather('London', controller.signal);

  expect(fetchSpy).toHaveBeenCalledTimes(2);
  expect(fetchSpy).toHaveBeenNthCalledWith(1, expect.stringContaining('name=London'), {
    signal: controller.signal,
  });
  expect(result.name).toBe('London, United Kingdom');
  expect(result.weather.tempC).toBe(19.2);
});

test('searchCityWeather omits country suffix when geocoding returns no country', async () => {
  vi.spyOn(globalThis, 'fetch')
    .mockResolvedValueOnce(
      jsonResponse({
        results: [{ id: 1, name: 'Monaco', latitude: 43.73, longitude: 7.42 }],
      }),
    )
    .mockResolvedValueOnce(jsonResponse({ current: { temperature_2m: 21, weather_code: 0 } }));

  const result = await searchCityWeather('Monaco');

  expect(result.name).toBe('Monaco');
});

test('searchCityWeather rejects blank input without calling fetch', async () => {
  const fetchSpy = vi.spyOn(globalThis, 'fetch');

  await expect(searchCityWeather('   ')).rejects.toThrow('Please enter a city name.');
  expect(fetchSpy).not.toHaveBeenCalled();
});

test('searchCityWeather throws readable errors on missing city or HTTP failure', async () => {
  vi.spyOn(globalThis, 'fetch')
    .mockResolvedValueOnce(jsonResponse({ results: [] }))
    .mockResolvedValueOnce(jsonResponse({}, 503));

  await expect(searchCityWeather('Atlantis')).rejects.toThrow('No city found matching "Atlantis".');
  await expect(searchCityWeather('Berlin')).rejects.toThrow(
    'Location lookup failed (503). Please try again.',
  );
});

test('fetchWeatherByCoords throws on HTTP error or missing forecast payload', async () => {
  vi.spyOn(globalThis, 'fetch')
    .mockResolvedValueOnce(jsonResponse({}, 500))
    .mockResolvedValueOnce(jsonResponse({}));

  await expect(fetchWeatherByCoords(10, 20)).rejects.toThrow(
    'Weather service error (500). Please try again.',
  );
  await expect(fetchWeatherByCoords(10, 20)).rejects.toThrow(
    'Weather data is unavailable for this location.',
  );
});
