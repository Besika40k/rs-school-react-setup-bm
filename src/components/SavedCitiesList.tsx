import type { SavedLocation } from '../types/weather';
import { SavedCityCard } from './SavedCityCard';

interface SavedCitiesListProps {
  locations: SavedLocation[];
  onRefetch: (id: string) => void;
  onRemove: (id: string) => void;
}

export function SavedCitiesList({ locations, onRefetch, onRemove }: SavedCitiesListProps) {
  if (locations.length === 0) {
    return (
      <section aria-label="Saved locations">
        <h2>Saved Locations</h2>
        <p>No saved locations yet. Search for a city and click Save.</p>
      </section>
    );
  }

  return (
    <section aria-label="Saved locations">
      <h2>Saved Locations</h2>
      <ul>
        {locations.map((location) => (
          <li key={location.id}>
            <SavedCityCard location={location} onRefetch={onRefetch} onRemove={onRemove} />
          </li>
        ))}
      </ul>
    </section>
  );
}
