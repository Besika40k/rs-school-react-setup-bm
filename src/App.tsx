import { useEffect, useReducer, useRef, useState } from 'react';
import type { Dispatch } from 'react';
import './App.css';
import { fetchWeatherByCoords } from './api/weatherApi';
import type { CityWeatherResult } from './api/weatherApi';
import { CurrentCityWeather } from './components/CurrentCityWeather';
import { ErrorBoundary } from './components/ErrorBoundary';
import { SavedCitiesList } from './components/SavedCitiesList';
import { SearchBar } from './components/SearchBar';
import { useLocalStorage } from './hooks/useLocalStorage';
import { useWeatherSearch } from './hooks/useWeatherSearch';
import type { SearchRequest, WeatherSearchState } from './hooks/useWeatherSearch';
import { savedLocationsReducer } from './reducers/savedLocationsReducer';
import type { SavedLocation, SavedLocationsAction, Units } from './types/weather';

const STORAGE_KEY = 'weather_saved_locations';

function isAbortError(error: unknown): boolean {
  const isErrorLike = error instanceof DOMException || error instanceof Error;
  return isErrorLike && error.name === 'AbortError';
}

function normalizeInitialLocations(items: SavedLocation[]): SavedLocation[] {
  return items.map((item) =>
    item.status === 'loading' ? { ...item, status: 'idle', error: undefined } : item,
  );
}

async function startItemRefetch(
  location: SavedLocation,
  controllers: Map<string, AbortController>,
  dispatch: Dispatch<SavedLocationsAction>,
): Promise<void> {
  const controller = new AbortController();
  controllers.set(location.id, controller);

  try {
    const weather = await fetchWeatherByCoords(
      location.latitude,
      location.longitude,
      controller.signal,
    );
    if (!controller.signal.aborted) {
      dispatch({
        type: 'REFETCH_SUCCESS',
        payload: { id: location.id, weather },
      });
    }
  } catch (err: unknown) {
    if (!controller.signal.aborted && !isAbortError(err)) {
      const message = err instanceof Error ? err.message : 'Failed to refresh weather.';
      dispatch({
        type: 'REFETCH_ERROR',
        payload: { id: location.id, error: message },
      });
    }
  } finally {
    if (controllers.get(location.id) === controller) {
      controllers.delete(location.id);
    }
  }
}

function useSavedLocationsRefetch(
  locations: SavedLocation[],
  dispatch: Dispatch<SavedLocationsAction>,
): void {
  const controllersRef = useRef<Map<string, AbortController>>(new Map());

  useEffect(() => {
    const controllers = controllersRef.current;
    const activeIds = new Set(locations.map((item) => item.id));

    for (const [id, controller] of controllers.entries()) {
      if (!activeIds.has(id)) {
        controller.abort();
        controllers.delete(id);
      }
    }

    for (const item of locations) {
      if (item.status === 'loading' && !controllers.has(item.id)) {
        void startItemRefetch(item, controllers, dispatch);
      }
    }
  }, [locations, dispatch]);

  useEffect(() => {
    const controllers = controllersRef.current;
    return () => {
      for (const controller of controllers.values()) {
        controller.abort();
      }
      controllers.clear();
    };
  }, []);
}

function usePersistedLocations() {
  const [storedLocations, setStoredLocations] = useLocalStorage<SavedLocation[]>(STORAGE_KEY, []);
  const [locations, dispatch] = useReducer(
    savedLocationsReducer,
    storedLocations,
    normalizeInitialLocations,
  );

  useEffect(() => {
    setStoredLocations(locations);
  }, [locations, setStoredLocations]);

  useSavedLocationsRefetch(locations, dispatch);

  return [locations, dispatch] as const;
}

function ErrorTrigger() {
  const [shouldThrow, setShouldThrow] = useState(false);

  if (shouldThrow) {
    throw new Error('Test error triggered from dashboard header.');
  }

  return (
    <button type="button" className="error-trigger-btn" onClick={() => setShouldThrow(true)}>
      Trigger Error
    </button>
  );
}

interface DashboardWorkspaceProps {
  searchState: WeatherSearchState;
  locations: SavedLocation[];
  isSaved: boolean;
  onSearch: (city: string, units: Units) => void;
  onSave: () => void;
  onRefetch: (id: string) => void;
  onRemove: (id: string) => void;
}

function DashboardWorkspace({
  searchState,
  locations,
  isSaved,
  onSearch,
  onSave,
  onRefetch,
  onRemove,
}: DashboardWorkspaceProps) {
  return (
    <div className="app-shell">
      <header className="app-header">
        <h1>Weather Dashboard</h1>
        <ErrorTrigger />
      </header>
      <main className="dashboard-grid">
        <div className="left-column">
          <SearchBar onSearch={onSearch} isLoading={searchState.status === 'loading'} />
          <CurrentCityWeather
            status={searchState.status}
            data={searchState.data}
            error={searchState.error}
            units={searchState.units}
            isSaved={isSaved}
            onSave={onSave}
          />
        </div>
        <div className="right-column">
          <SavedCitiesList locations={locations} onRefetch={onRefetch} onRemove={onRemove} />
        </div>
      </main>
    </div>
  );
}

function toSavedLocation(data: CityWeatherResult, units: Units): SavedLocation {
  return {
    id: data.id,
    name: data.name,
    latitude: data.latitude,
    longitude: data.longitude,
    units,
    weather: data.weather,
    status: 'success',
  };
}

export function App() {
  const [searchRequest, setSearchRequest] = useState<SearchRequest | null>(null);
  const requestCounterRef = useRef(0);
  const searchState = useWeatherSearch(searchRequest);
  const [locations, dispatch] = usePersistedLocations();

  function handleSearch(city: string, units: Units): void {
    requestCounterRef.current += 1;
    setSearchRequest({ city, units, requestId: requestCounterRef.current });
  }

  function handleSave(): void {
    if (!searchState.data) {
      return;
    }
    dispatch({
      type: 'ADD',
      payload: toSavedLocation(searchState.data, searchState.units),
    });
  }

  const isSaved = Boolean(
    searchState.data &&
    locations.some((item) => item.id === searchState.data?.id && item.units === searchState.units),
  );

  return (
    <ErrorBoundary>
      <DashboardWorkspace
        searchState={searchState}
        locations={locations}
        isSaved={isSaved}
        onSearch={handleSearch}
        onSave={handleSave}
        onRefetch={(id) => dispatch({ type: 'REFETCH_START', payload: { id } })}
        onRemove={(id) => dispatch({ type: 'REMOVE', payload: { id } })}
      />
    </ErrorBoundary>
  );
}

export default App;
