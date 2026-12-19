import { Outlet } from 'react-router';

export function CharactersPage() {
  return (
    <section className="catalog-page">
      <h1>Character Catalog</h1>
      <div className="catalog-workspace">
        <div className="catalog-list-panel">
          <p>Character list coming soon.</p>
        </div>
        <Outlet />
      </div>
    </section>
  );
}
