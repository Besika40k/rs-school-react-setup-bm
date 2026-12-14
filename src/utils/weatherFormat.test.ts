import { expect, test } from 'vitest';
import { formatTemperature, getWeatherDescription } from './weatherFormat';

test('formatTemperature formats rounded Celsius for metric units', () => {
  expect(formatTemperature(20.4, 'metric')).toBe('20°C');
  expect(formatTemperature(-3.6, 'metric')).toBe('-4°C');
});

test('formatTemperature converts and rounds Fahrenheit for imperial units', () => {
  expect(formatTemperature(0, 'imperial')).toBe('32°F');
  expect(formatTemperature(20, 'imperial')).toBe('68°F');
});

test('getWeatherDescription maps known WMO codes and falls back for unknown codes', () => {
  expect(getWeatherDescription(0)).toBe('Clear sky');
  expect(getWeatherDescription(61)).toBe('Slight rain');
  expect(getWeatherDescription(95)).toBe('Thunderstorm');
  expect(getWeatherDescription(999)).toBe('Unknown conditions');
});
