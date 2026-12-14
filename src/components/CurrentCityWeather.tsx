import type { CityWeatherResult } from '../api/weatherApi';
import type { Status, Units } from '../types/weather';
import { formatTemperature, getWeatherDescription } from '../utils/weatherFormat';

interface CurrentCityWeatherProps {
  status: Status;
  data: CityWeatherResult | null;
  error: string | null;
  units: Units;
  isSaved?: boolean;
  onSave: () => void;
}

export function CurrentCityWeather({
  status,
  data,
  error,
  units,
  isSaved = false,
  onSave,
}: CurrentCityWeatherProps) {
  if (status === 'idle') {
    return (
      <section aria-label="Current weather">
        <p>Enter a city above to check the current weather.</p>
      </section>
    );
  }

  if (status === 'loading') {
    return (
      <section aria-label="Current weather">
        <output aria-live="polite">Loading weather...</output>
      </section>
    );
  }

  if (status === 'error') {
    return (
      <section aria-label="Current weather">
        <div role="alert">{error ?? 'Failed to load weather data.'}</div>
      </section>
    );
  }

  if (!data) {
    return null;
  }

  return (
    <section aria-label="Current weather">
      <h2>{data.name}</h2>
      <p>{formatTemperature(data.weather.tempC, units)}</p>
      <p>{getWeatherDescription(data.weather.code)}</p>
      <button type="button" onClick={onSave} disabled={isSaved}>
        {isSaved ? 'Saved' : 'Save location'}
      </button>
    </section>
  );
}
