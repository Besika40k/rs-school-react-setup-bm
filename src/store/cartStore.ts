import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { getProductById } from '../data/products';

export interface CartItem {
  productId: string;
  quantity: number;
}

export interface CartState {
  items: CartItem[];
  addItem: (productId: string, quantity?: number) => void;
  removeItem: (productId: string) => void;
  updateQuantity: (productId: string, quantity: number) => void;
  clearCart: () => void;
}

export const useCartStore = create<CartState>()(
  persist(
    (set) => ({
      items: [],

      addItem: (productId, quantity = 1) => {
        if (quantity <= 0) return;

        set((state) => {
          const exists = state.items.some((item) => item.productId === productId);

          if (exists) {
            return {
              items: state.items.map((item) =>
                item.productId === productId
                  ? { ...item, quantity: item.quantity + quantity }
                  : item,
              ),
            };
          }

          return {
            items: [...state.items, { productId, quantity }],
          };
        });
      },

      removeItem: (productId) =>
        set((state) => ({
          items: state.items.filter((item) => item.productId !== productId),
        })),

      updateQuantity: (productId, quantity) =>
        set((state) => {
          if (quantity <= 0) {
            return {
              items: state.items.filter((item) => item.productId !== productId),
            };
          }

          return {
            items: state.items.map((item) =>
              item.productId === productId ? { ...item, quantity } : item,
            ),
          };
        }),

      clearCart: () => set({ items: [] }),
    }),
    {
      name: 'cart-storage',
      partialize: (state) => ({ items: state.items }),
    },
  ),
);

export const selectTotalItems = (state: CartState): number =>
  state.items.reduce((total, item) => total + item.quantity, 0);

export const selectTotalPrice = (state: CartState): number => {
  const rawTotal = state.items.reduce((total, item) => {
    const product = getProductById(item.productId);
    return product ? total + product.price * item.quantity : total;
  }, 0);

  return Math.round(rawTotal * 100) / 100;
};

export const selectItemQuantity =
  (productId: string) =>
  (state: CartState): number =>
    state.items.find((item) => item.productId === productId)?.quantity ?? 0;
