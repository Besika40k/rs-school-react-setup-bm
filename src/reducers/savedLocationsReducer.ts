import type { SavedLocation, SavedLocationsAction } from '../types/weather';

export function savedLocationsReducer(
  state: SavedLocation[],
  action: SavedLocationsAction,
): SavedLocation[] {
  switch (action.type) {
    case 'ADD': {
      const withoutExisting = state.filter((loc) => loc.id !== action.payload.id);
      return [action.payload, ...withoutExisting];
    }
    case 'REMOVE': {
      return state.filter((loc) => loc.id !== action.payload.id);
    }
    case 'REFETCH_START': {
      return state.map((loc) =>
        loc.id === action.payload.id ? { ...loc, status: 'loading', error: undefined } : loc,
      );
    }
    case 'REFETCH_SUCCESS': {
      return state.map((loc) =>
        loc.id === action.payload.id
          ? {
              ...loc,
              status: 'success',
              weather: action.payload.weather,
              error: undefined,
            }
          : loc,
      );
    }
    case 'REFETCH_ERROR': {
      return state.map((loc) =>
        loc.id === action.payload.id
          ? { ...loc, status: 'error', error: action.payload.error }
          : loc,
      );
    }
    default: {
      void (action satisfies never);
      return state;
    }
  }
}
