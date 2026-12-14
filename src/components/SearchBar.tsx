import { useState } from 'react';
import type { FormEvent } from 'react';
import type { Units } from '../types/weather';

interface SearchBarProps {
  onSearch: (city: string, units: Units) => void;
  isLoading?: boolean;
}

export function SearchBar({ onSearch, isLoading = false }: SearchBarProps) {
  const [city, setCity] = useState('');
  const [units, setUnits] = useState<Units>('metric');

  function handleSubmit(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    const trimmed = city.trim();
    if (!trimmed) {
      return;
    }
    onSearch(trimmed, units);
  }

  return (
    <form onSubmit={handleSubmit} aria-label="City weather search">
      <label htmlFor="city-search-input">City</label>
      <input
        id="city-search-input"
        type="text"
        value={city}
        onChange={(event) => setCity(event.target.value)}
        placeholder="Enter city name..."
      />

      <fieldset>
        <legend>Temperature units</legend>
        <button type="button" aria-pressed={units === 'metric'} onClick={() => setUnits('metric')}>
          Metric (°C)
        </button>
        <button
          type="button"
          aria-pressed={units === 'imperial'}
          onClick={() => setUnits('imperial')}
        >
          Imperial (°F)
        </button>
      </fieldset>

      <button type="submit" disabled={isLoading}>
        Search
      </button>
    </form>
  );
}
