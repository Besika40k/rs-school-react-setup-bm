import type { WeatherData } from '../types/weather';

interface GeocodingResult {
  id: number;
  name: string;
  country?: string;
  latitude: number;
  longitude: number;
}

interface GeocodingResponse {
  results?: GeocodingResult[];
}

interface ForecastResponse {
  current?: {
    temperature_2m: number;
    weather_code: number;
  };
}

export interface CityWeatherResult {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
  weather: WeatherData;
}

const GEOCODING_URL = 'https://geocoding-api.open-meteo.com/v1/search';
const FORECAST_URL = 'https://api.open-meteo.com/v1/forecast';

export async function fetchWeatherByCoords(
  latitude: number,
  longitude: number,
  signal?: AbortSignal,
): Promise<WeatherData> {
  const url = `${FORECAST_URL}?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,weather_code`;
  const response = await fetch(url, { signal });

  if (!response.ok) {
    throw new Error(`Weather service error (${response.status}). Please try again.`);
  }

  const data = (await response.json()) as ForecastResponse;

  if (!data.current) {
    throw new Error('Weather data is unavailable for this location.');
  }

  return {
    tempC: data.current.temperature_2m,
    code: data.current.weather_code,
    fetchedAt: Date.now(),
  };
}

export async function searchCityWeather(
  city: string,
  signal?: AbortSignal,
): Promise<CityWeatherResult> {
  const trimmedCity = city.trim();

  if (!trimmedCity) {
    throw new Error('Please enter a city name.');
  }

  const geoUrl = `${GEOCODING_URL}?name=${encodeURIComponent(trimmedCity)}&count=1&language=en&format=json`;
  const geoResponse = await fetch(geoUrl, { signal });

  if (!geoResponse.ok) {
    throw new Error(`Location lookup failed (${geoResponse.status}). Please try again.`);
  }

  const geoData = (await geoResponse.json()) as GeocodingResponse;
  const match = geoData.results?.[0];

  if (!match) {
    throw new Error(`No city found matching "${trimmedCity}".`);
  }

  const weather = await fetchWeatherByCoords(match.latitude, match.longitude, signal);
  const displayName = match.country ? `${match.name}, ${match.country}` : match.name;

  return {
    id: String(match.id),
    name: displayName,
    latitude: match.latitude,
    longitude: match.longitude,
    weather,
  };
}
