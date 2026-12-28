import { useEffect } from 'react';
import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from './App';
import { Header } from './components/Header';
import { ProductCard } from './components/ProductCard';
import { ThemeProvider } from './context/ThemeContext';
import { getProductById } from './data/products';
import { selectItemQuantity, useCartStore } from './store/cartStore';

function renderApp(initialPath = '/') {
  return render(
    <ThemeProvider>
      <MemoryRouter initialEntries={[initialPath]}>
        <App />
      </MemoryRouter>
    </ThemeProvider>,
  );
}

function QuantityProbe({ productId, onRender }: { productId: string; onRender: () => void }) {
  const quantity = useCartStore(selectItemQuantity(productId));

  useEffect(() => {
    onRender();
  });

  return <span>Probe qty: {quantity}</span>;
}

beforeEach(() => {
  localStorage.clear();
  useCartStore.setState({ items: [] });
  delete document.documentElement.dataset.theme;
});

describe('App catalog and filtering', () => {
  it('renders all 8 products and filters by category', async () => {
    const user = userEvent.setup();
    renderApp('/');

    expect(screen.getByRole('heading', { name: /catalog/iu })).toBeInTheDocument();
    expect(screen.getAllByRole('article')).toHaveLength(8);

    const electronicsBtn = screen.getByRole('button', {
      name: /electronics/iu,
    });
    await user.click(electronicsBtn);

    expect(electronicsBtn).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getAllByRole('article')).toHaveLength(3);
  });

  it('adds a product to the cart and updates the header badge', async () => {
    const user = userEvent.setup();
    renderApp('/');

    const card = screen.getByText('Compact 75% Mechanical Keyboard').closest('article');
    if (!card) throw new Error('Expected keyboard product card');

    await user.click(within(card).getByRole('button', { name: /add to cart/iu }));

    expect(within(card).getByText(/in cart: 1/iu)).toBeInTheDocument();
    expect(screen.getByTestId('cart-badge')).toHaveTextContent('1');
  });
});

describe('App navigation and persistence', () => {
  it('persists cart badge and drawer items across route navigation', async () => {
    const user = userEvent.setup();
    renderApp('/');

    const card = screen.getByText('Compact 75% Mechanical Keyboard').closest('article');
    if (!card) throw new Error('Expected keyboard product card');

    await user.click(within(card).getByRole('button', { name: /add to cart/iu }));
    await user.click(
      within(screen.getByRole('heading', { name: /matte ceramic pour-over mug/iu })).getByRole(
        'link',
      ),
    );

    expect(
      screen.getByRole('heading', { name: /matte ceramic pour-over mug/iu }),
    ).toBeInTheDocument();
    expect(screen.getByTestId('cart-badge')).toHaveTextContent('1');

    await user.click(screen.getByRole('button', { name: /open cart/iu }));
    expect(screen.getByText('Compact 75% Mechanical Keyboard')).toBeInTheDocument();
  });

  it('adds a chosen quantity from the product detail page', async () => {
    const user = userEvent.setup();
    renderApp('/product/ceramic-mug');

    const qtyInput = screen.getByLabelText(/quantity/iu);
    fireEvent.change(qtyInput, { target: { value: '3' } });
    await user.click(screen.getByRole('button', { name: /add to cart/iu }));

    expect(screen.getByText(/currently in cart: 3/iu)).toBeInTheDocument();
    expect(screen.getByTestId('cart-badge')).toHaveTextContent('3');
  });
});

describe('App fallback routes', () => {
  it('renders product not found for an unknown product ID', () => {
    renderApp('/product/does-not-exist');

    expect(screen.getByRole('heading', { name: /product not found/iu })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /back to catalog/iu })).toBeInTheDocument();
  });

  it('renders 404 page for unknown paths while keeping header navigation', () => {
    renderApp('/unknown/route');

    expect(screen.getByRole('heading', { name: /404/iu })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /^catalog$/iu })).toBeInTheDocument();
  });
});

describe('App selective re-render isolation', () => {
  it('does not re-render unrelated product subscribers on cart update', async () => {
    const user = userEvent.setup();
    const onMugRender = vi.fn();
    const keyboard = getProductById('kb-mech-75');
    if (!keyboard) throw new Error('Expected kb-mech-75 in products');

    render(
      <ThemeProvider>
        <MemoryRouter>
          <Header isCartOpen={false} onToggleCart={vi.fn()} />
          <ProductCard product={keyboard} />
          <QuantityProbe productId="ceramic-mug" onRender={onMugRender} />
        </MemoryRouter>
      </ThemeProvider>,
    );

    expect(onMugRender).toHaveBeenCalledTimes(1);
    await user.click(screen.getByRole('button', { name: /add to cart/iu }));

    expect(screen.getByTestId('cart-badge')).toHaveTextContent('1');
    expect(screen.getByText(/in cart: 1/iu)).toBeInTheDocument();
    expect(onMugRender).toHaveBeenCalledTimes(1);
  });
});
