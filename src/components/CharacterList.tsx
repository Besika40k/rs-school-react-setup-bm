import { Link, useLocation, useParams } from 'react-router';
import type { Character } from '../types/character';

interface CharacterListProps {
  characters: Character[];
}

export function CharacterList({ characters }: CharacterListProps) {
  const location = useLocation();
  const { id: selectedId } = useParams<{ id: string }>();

  if (characters.length === 0) {
    return <p className="empty-state">No characters found.</p>;
  }

  return (
    <ul className="character-list">
      {characters.map((character) => {
        const isSelected = selectedId === String(character.id);
        return (
          <li key={character.id} className="character-card">
            <Link
              to={`/characters/${character.id}${location.search}`}
              className={isSelected ? 'character-link character-link-active' : 'character-link'}
              aria-current={isSelected ? 'page' : undefined}
            >
              <img
                src={character.image}
                alt={character.name}
                className="character-thumb"
                loading="lazy"
              />
              <div className="character-meta">
                <h2>{character.name}</h2>
                <p>
                  {character.status} · {character.species}
                </p>
              </div>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
