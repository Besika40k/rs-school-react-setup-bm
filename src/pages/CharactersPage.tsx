import { Outlet } from 'react-router';
import { CharacterList } from '../components/CharacterList';
import { Pagination } from '../components/Pagination';
import { SearchBar } from '../components/SearchBar';
import { useCharacters } from '../hooks/useCharacters';

export function CharactersPage() {
  const { characters, pageInfo, isLoading, error, page, search, setPage, setSearch } =
    useCharacters();

  return (
    <section className="catalog-page">
      <h1>Character Catalog</h1>
      <div className="catalog-workspace">
        <div className="catalog-list-panel">
          <SearchBar key={search} initialValue={search} onSearch={setSearch} />
          {isLoading ? (
            <output className="loading-indicator">Loading characters...</output>
          ) : error ? (
            <p className="error-message" role="alert">
              {error}
            </p>
          ) : (
            <>
              <CharacterList characters={characters} />
              <Pagination page={page} totalPages={pageInfo?.pages ?? 0} onPageChange={setPage} />
            </>
          )}
        </div>
        <Outlet />
      </div>
    </section>
  );
}
