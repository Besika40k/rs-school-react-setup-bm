import { NavLink, Outlet } from 'react-router';

function getNavLinkClass({ isActive }: { isActive: boolean }): string {
  return isActive ? 'nav-link nav-link-active' : 'nav-link';
}

export function RootLayout() {
  return (
    <div className="app-layout">
      <header className="app-header">
        <span className="app-brand">Rick & Morty Catalog</span>
        <nav aria-label="Main navigation">
          <NavLink to="/characters?page=1" className={getNavLinkClass}>
            Catalog
          </NavLink>
          <NavLink to="/about" className={getNavLinkClass}>
            About
          </NavLink>
        </nav>
      </header>

      <main className="app-main">
        <Outlet />
      </main>
    </div>
  );
}
