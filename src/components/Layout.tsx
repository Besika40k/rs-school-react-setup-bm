import { useCallback, useState } from 'react';
import { Outlet } from 'react-router';
import { Header } from './Header';
import { CartDrawer } from './CartDrawer';

export function Layout() {
  const [isCartOpen, setIsCartOpen] = useState(false);

  const toggleCart = useCallback(() => setIsCartOpen((prev) => !prev), []);
  const closeCart = useCallback(() => setIsCartOpen(false), []);

  return (
    <div className="app-shell">
      <Header isCartOpen={isCartOpen} onToggleCart={toggleCart} />
      <main className="main-content">
        <Outlet />
      </main>
      <CartDrawer isOpen={isCartOpen} onClose={closeCart} />
    </div>
  );
}
