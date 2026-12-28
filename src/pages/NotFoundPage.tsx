import { Link } from 'react-router';

export function NotFoundPage() {
  return (
    <section className="not-found-section">
      <h1>404 — Page not found</h1>
      <p>The page you requested doesn&apos;t exist.</p>
      <Link to="/" className="back-link">
        Back to Catalog
      </Link>
    </section>
  );
}
