import { beforeEach, describe, expect, it } from 'vitest';
import { selectItemQuantity, selectTotalItems, selectTotalPrice, useCartStore } from './cartStore';

beforeEach(() => {
  localStorage.clear();
  useCartStore.setState({ items: [] });
});

describe('cartStore addItem', () => {
  it('adds a new item and increments existing items immutably', () => {
    const initial = useCartStore.getState().items;
    useCartStore.getState().addItem('kb-mech-75');
    const afterAdd = useCartStore.getState().items;
    useCartStore.getState().addItem('kb-mech-75', 2);
    const afterIncrement = useCartStore.getState().items;

    expect(afterAdd).not.toBe(initial);
    expect(afterIncrement).not.toBe(afterAdd);
    expect(afterIncrement[0]).not.toBe(afterAdd[0]);
    expect(afterIncrement).toEqual([{ productId: 'kb-mech-75', quantity: 3 }]);
  });

  it('ignores non-positive quantities', () => {
    useCartStore.getState().addItem('ceramic-mug', 0);
    useCartStore.getState().addItem('ceramic-mug', -2);

    expect(useCartStore.getState().items).toEqual([]);
  });
});

describe('cartStore update, remove, and clear', () => {
  it('updates quantity and removes items when quantity is <= 0', () => {
    const { addItem, updateQuantity } = useCartStore.getState();
    addItem('ceramic-mug', 2);
    updateQuantity('ceramic-mug', 5);
    expect(useCartStore.getState().items).toEqual([{ productId: 'ceramic-mug', quantity: 5 }]);

    updateQuantity('ceramic-mug', 0);
    expect(useCartStore.getState().items).toEqual([]);
  });

  it('removes a targeted item and clears the cart', () => {
    const { addItem, removeItem, clearCart } = useCartStore.getState();
    addItem('ceramic-mug', 1);
    addItem('desk-lamp', 1);
    removeItem('ceramic-mug');
    expect(useCartStore.getState().items).toEqual([{ productId: 'desk-lamp', quantity: 1 }]);

    clearCart();
    expect(useCartStore.getState().items).toEqual([]);
  });
});

describe('cartStore selectors', () => {
  it('returns total items and per-product quantity', () => {
    const { addItem } = useCartStore.getState();
    addItem('kb-mech-75', 2);
    addItem('ceramic-mug', 3);

    const state = useCartStore.getState();
    expect(selectTotalItems(state)).toBe(5);
    expect(selectItemQuantity('kb-mech-75')(state)).toBe(2);
    expect(selectItemQuantity('desk-lamp')(state)).toBe(0);
  });

  it('rounds floating-point totals to two decimals', () => {
    useCartStore.getState().addItem('kb-mech-75', 3);
    expect(selectTotalPrice(useCartStore.getState())).toBe(359.97);

    useCartStore.getState().clearCart();
    useCartStore.getState().addItem('kb-mech-75', 1);
    useCartStore.getState().addItem('desk-lamp', 1);
    expect(selectTotalPrice(useCartStore.getState())).toBe(184.98);
  });

  it('skips unknown product IDs when calculating total price', () => {
    useCartStore.getState().addItem('ghost-product', 2);
    useCartStore.getState().addItem('ceramic-mug', 1);

    expect(selectTotalPrice(useCartStore.getState())).toBe(24);
  });
});

describe('cartStore persistence', () => {
  it('persists only the items slice to localStorage', () => {
    useCartStore.getState().addItem('ceramic-mug', 2);

    const raw = localStorage.getItem('cart-storage');
    expect(raw).not.toBeNull();
    const parsed = JSON.parse(raw ?? '{}') as { state: unknown };
    expect(parsed.state).toEqual({
      items: [{ productId: 'ceramic-mug', quantity: 2 }],
    });
  });

  it('rehydrates items from seeded localStorage', async () => {
    localStorage.setItem(
      'cart-storage',
      JSON.stringify({
        state: { items: [{ productId: 'canvas-tote', quantity: 3 }] },
        version: 0,
      }),
    );

    await useCartStore.persist.rehydrate();
    expect(useCartStore.getState().items).toEqual([{ productId: 'canvas-tote', quantity: 3 }]);
  });
});
