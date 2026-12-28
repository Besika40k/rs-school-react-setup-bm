import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useCartStore } from '../store/cartStore';
import { CartDrawer } from './CartDrawer';

function renderOpenDrawer(onClose = vi.fn()) {
  render(<CartDrawer isOpen onClose={onClose} />);
  return onClose;
}

beforeEach(() => {
  localStorage.clear();
  useCartStore.setState({ items: [] });
});

describe('CartDrawer visibility and closing', () => {
  it('renders nothing when closed', () => {
    render(<CartDrawer isOpen={false} onClose={vi.fn()} />);

    expect(
      screen.queryByRole('complementary', { name: /shopping cart/iu }),
    ).not.toBeInTheDocument();
  });

  it('shows empty state when cart has no items', () => {
    renderOpenDrawer();

    expect(screen.getByText(/your cart is empty/iu)).toBeInTheDocument();
  });

  it('closes via close button, backdrop click, and Escape key', async () => {
    const user = userEvent.setup();
    const onClose = renderOpenDrawer();

    await user.click(screen.getByRole('button', { name: /^close cart$/iu }));
    await user.click(screen.getByRole('button', { name: /close shopping cart/iu }));
    await user.keyboard('{Escape}');

    expect(onClose).toHaveBeenCalledTimes(3);
  });
});

describe('CartDrawer item display', () => {
  it('renders line items, line subtotals, and formatted total', () => {
    useCartStore.getState().addItem('kb-mech-75', 2);
    useCartStore.getState().addItem('ceramic-mug', 1);
    renderOpenDrawer();

    expect(screen.getByText('Compact 75% Mechanical Keyboard')).toBeInTheDocument();
    expect(screen.getByText('$239.98')).toBeInTheDocument();
    expect(screen.getByText('Total (3 items)')).toBeInTheDocument();
    expect(screen.getByText('$263.98')).toBeInTheDocument();
  });
});

describe('CartDrawer quantity and clear actions', () => {
  it('increments and decrements quantity, removing the item at zero', async () => {
    const user = userEvent.setup();
    useCartStore.getState().addItem('kb-mech-75', 1);
    renderOpenDrawer();

    await user.click(
      screen.getByRole('button', {
        name: /increase quantity of compact 75% mechanical keyboard/iu,
      }),
    );
    expect(screen.getByText('Total (2 items)')).toBeInTheDocument();
    expect(screen.getAllByText('$239.98')).toHaveLength(2);

    const decreaseBtn = screen.getByRole('button', {
      name: /decrease quantity of compact 75% mechanical keyboard/iu,
    });
    await user.click(decreaseBtn);
    await user.click(decreaseBtn);

    expect(screen.getByText(/your cart is empty/iu)).toBeInTheDocument();
  });

  it('removes a single item and clears the entire cart', async () => {
    const user = userEvent.setup();
    useCartStore.getState().addItem('kb-mech-75', 1);
    useCartStore.getState().addItem('ceramic-mug', 1);
    renderOpenDrawer();

    const removeButtons = screen.getAllByRole('button', { name: /remove/iu });
    await user.click(removeButtons[0]);
    expect(screen.queryByText('Compact 75% Mechanical Keyboard')).not.toBeInTheDocument();
    expect(screen.getByText('Matte Ceramic Pour-Over Mug')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /clear cart/iu }));
    expect(screen.getByText(/your cart is empty/iu)).toBeInTheDocument();
  });
});
