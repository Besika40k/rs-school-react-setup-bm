import type { SavedLocation } from '../types/weather';
import { formatTemperature, getWeatherDescription } from '../utils/weatherFormat';

interface SavedCityCardProps {
  location: SavedLocation;
  onRefetch: (id: string) => void;
  onRemove: (id: string) => void;
}

export function SavedCityCard({ location, onRefetch, onRemove }: SavedCityCardProps) {
  const { id, name, units, weather, status, error } = location;
  const isLoading = status === 'loading';

  return (
    <article aria-label={name}>
      <div>
        <h3>{name}</h3>
        <span>{units}</span>
      </div>

      {weather && (
        <div>
          <p>{formatTemperature(weather.tempC, units)}</p>
          <p>{getWeatherDescription(weather.code)}</p>
        </div>
      )}

      {isLoading && <output aria-live="polite">Refreshing weather...</output>}

      {status === 'error' && <div role="alert">{error ?? 'Failed to refresh weather.'}</div>}

      <div>
        <button
          type="button"
          onClick={() => onRefetch(id)}
          disabled={isLoading}
          aria-label={`Refetch ${name}`}
        >
          Refetch
        </button>
        <button type="button" onClick={() => onRemove(id)} aria-label={`Remove ${name}`}>
          Remove
        </button>
      </div>
    </article>
  );
}
