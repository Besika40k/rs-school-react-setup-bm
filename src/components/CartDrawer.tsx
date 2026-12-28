import { useEffect } from 'react';
import { getProductById } from '../data/products';
import {
  selectTotalItems,
  selectTotalPrice,
  useCartStore,
  type CartItem,
} from '../store/cartStore';

interface CartDrawerProps {
  isOpen: boolean;
  onClose: () => void;
}

interface QuantityStepperProps {
  title: string;
  quantity: number;
  onDecrease: () => void;
  onIncrease: () => void;
}

interface CartDrawerItemProps {
  item: CartItem;
  onUpdateQuantity: (productId: string, quantity: number) => void;
  onRemove: (productId: string) => void;
}

interface CartDrawerBodyProps {
  items: CartItem[];
  onUpdateQuantity: (productId: string, quantity: number) => void;
  onRemove: (productId: string) => void;
}

function useEscapeKey(onEscape: () => void) {
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onEscape();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onEscape]);
}

function QuantityStepper({ title, quantity, onDecrease, onIncrease }: QuantityStepperProps) {
  return (
    <div className="qty-stepper">
      <button
        type="button"
        className="qty-button"
        aria-label={`Decrease quantity of ${title}`}
        onClick={onDecrease}
      >
        −
      </button>
      <span className="qty-value">{quantity}</span>
      <button
        type="button"
        className="qty-button"
        aria-label={`Increase quantity of ${title}`}
        onClick={onIncrease}
      >
        +
      </button>
    </div>
  );
}

function CartDrawerItem({ item, onUpdateQuantity, onRemove }: CartDrawerItemProps) {
  const product = getProductById(item.productId);
  if (!product) return null;

  const lineSubtotal = (product.price * item.quantity).toFixed(2);

  return (
    <li className="drawer-item">
      <img src={product.image} alt={product.title} className="drawer-item-image" />
      <div className="drawer-item-info">
        <p className="drawer-item-title">{product.title}</p>
        <p className="drawer-item-subtotal">${lineSubtotal}</p>
        <div className="drawer-item-controls">
          <QuantityStepper
            title={product.title}
            quantity={item.quantity}
            onDecrease={() => onUpdateQuantity(item.productId, item.quantity - 1)}
            onIncrease={() => onUpdateQuantity(item.productId, item.quantity + 1)}
          />
          <button type="button" className="remove-button" onClick={() => onRemove(item.productId)}>
            Remove
          </button>
        </div>
      </div>
    </li>
  );
}

function CartDrawerBody({ items, onUpdateQuantity, onRemove }: CartDrawerBodyProps) {
  if (items.length === 0) {
    return (
      <div className="drawer-body">
        <p className="drawer-empty">Your cart is empty.</p>
      </div>
    );
  }

  return (
    <div className="drawer-body">
      <ul className="drawer-list">
        {items.map((item) => (
          <CartDrawerItem
            key={item.productId}
            item={item}
            onUpdateQuantity={onUpdateQuantity}
            onRemove={onRemove}
          />
        ))}
      </ul>
    </div>
  );
}

function CartDrawerFooter() {
  const totalItems = useCartStore(selectTotalItems);
  const totalPrice = useCartStore(selectTotalPrice);
  const clearCart = useCartStore((state) => state.clearCart);

  return (
    <footer className="drawer-footer">
      <div className="drawer-summary">
        <span>Total ({totalItems} items)</span>
        <strong>${totalPrice.toFixed(2)}</strong>
      </div>
      <button type="button" className="secondary-button" onClick={clearCart}>
        Clear Cart
      </button>
    </footer>
  );
}

function CartDrawerContent({ onClose }: { onClose: () => void }) {
  const items = useCartStore((state) => state.items);
  const updateQuantity = useCartStore((state) => state.updateQuantity);
  const removeItem = useCartStore((state) => state.removeItem);

  useEscapeKey(onClose);

  return (
    <div className="drawer-layer">
      <button
        type="button"
        className="drawer-backdrop"
        aria-label="Close shopping cart"
        onClick={onClose}
      />
      <aside className="cart-drawer" aria-label="Shopping cart">
        <div className="drawer-header">
          <h2>Shopping Cart</h2>
          <button type="button" className="icon-button" aria-label="Close cart" onClick={onClose}>
            ✕
          </button>
        </div>
        <CartDrawerBody items={items} onUpdateQuantity={updateQuantity} onRemove={removeItem} />
        {items.length > 0 && <CartDrawerFooter />}
      </aside>
    </div>
  );
}

export function CartDrawer({ isOpen, onClose }: CartDrawerProps) {
  if (!isOpen) return null;

  return <CartDrawerContent onClose={onClose} />;
}
