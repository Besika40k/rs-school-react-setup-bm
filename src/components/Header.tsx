import { Link } from 'react-router';
import { useTheme } from '../context/ThemeContext';
import { selectTotalItems, useCartStore } from '../store/cartStore';

interface HeaderProps {
  isCartOpen: boolean;
  onToggleCart: () => void;
}

export function Header({ isCartOpen, onToggleCart }: HeaderProps) {
  const { theme, toggleTheme } = useTheme();
  const totalItems = useCartStore(selectTotalItems);

  return (
    <header className="site-header">
      <nav className="header-nav" aria-label="Main navigation">
        <Link to="/" className="brand-link">
          Shop Demo
        </Link>
        <Link to="/" className="nav-link">
          Catalog
        </Link>
      </nav>

      <div className="header-actions">
        <button
          type="button"
          className="icon-button"
          onClick={toggleTheme}
          aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} theme`}
        >
          {theme === 'light' ? 'Dark Mode' : 'Light Mode'}
        </button>

        <button
          type="button"
          className="cart-button"
          onClick={onToggleCart}
          aria-expanded={isCartOpen}
          aria-label={`Open cart, ${totalItems} items`}
        >
          Cart
          <span className="cart-badge" data-testid="cart-badge">
            {totalItems}
          </span>
        </button>
      </div>
    </header>
  );
}
