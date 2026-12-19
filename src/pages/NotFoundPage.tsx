import { Link } from 'react-router';

export function NotFoundPage() {
  return (
    <section className="not-found-page">
      <h1>404 — Page Not Found</h1>
      <p>The page you are looking for does not exist.</p>
      <Link to="/characters?page=1">Back to Character Catalog</Link>
    </section>
  );
}
