import { Link, useLocation } from 'react-router';
import { useCharacterDetail } from '../hooks/useCharacterDetail';
import type { Character } from '../types/character';

function CharacterProfile({ character }: { character: Character }) {
  return (
    <div className="detail-body">
      <img src={character.image} alt={character.name} className="detail-avatar" />
      <dl className="detail-facts">
        <dt>Status</dt>
        <dd>{character.status}</dd>
        <dt>Species</dt>
        <dd>{character.species}</dd>
        <dt>Gender</dt>
        <dd>{character.gender}</dd>
        <dt>Origin</dt>
        <dd>{character.origin.name}</dd>
        <dt>Location</dt>
        <dd>{character.location.name}</dd>
        <dt>Episodes</dt>
        <dd>{character.episode.length}</dd>
      </dl>
    </div>
  );
}

export function CharacterDetail() {
  const location = useLocation();
  const { character, isLoading, error } = useCharacterDetail();

  return (
    <aside className="detail-panel" aria-label="Character details">
      <div className="detail-header">
        <h2>{character ? character.name : 'Character Details'}</h2>
        <Link to={`/characters${location.search}`} className="detail-close-link">
          Close
        </Link>
      </div>

      {isLoading ? (
        <output className="loading-indicator">Loading character details...</output>
      ) : error ? (
        <p className="error-message" role="alert">
          {error}
        </p>
      ) : character ? (
        <CharacterProfile character={character} />
      ) : null}
    </aside>
  );
}
