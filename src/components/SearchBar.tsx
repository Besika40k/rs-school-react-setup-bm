import { useId, useState } from 'react';
import type { FormEvent } from 'react';

interface SearchBarProps {
  initialValue: string;
  onSearch: (nextSearch: string) => void;
}

export function SearchBar({ initialValue, onSearch }: SearchBarProps) {
  const inputId = useId();
  const [query, setQuery] = useState(initialValue);

  function handleSubmit(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    onSearch(query);
  }

  function handleClear(): void {
    setQuery('');
    onSearch('');
  }

  const showClear = query.length > 0 || initialValue.length > 0;

  return (
    <search>
      <form className="search-bar" onSubmit={handleSubmit}>
        <label htmlFor={inputId}>Search characters</label>
        <div className="search-controls">
          <input
            id={inputId}
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="e.g. Rick, Morty, Summer..."
          />
          <button type="submit">Search</button>
          {showClear ? (
            <button type="button" onClick={handleClear}>
              Clear
            </button>
          ) : null}
        </div>
      </form>
    </search>
  );
}
