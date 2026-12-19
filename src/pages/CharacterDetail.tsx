import { useParams } from 'react-router';

export function CharacterDetail() {
  const { id } = useParams<{ id: string }>();

  return (
    <aside className="detail-panel" aria-label="Character details">
      <h2>Character Details</h2>
      <p>Selected character ID: {id}</p>
    </aside>
  );
}
