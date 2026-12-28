import { useState, type ChangeEvent } from 'react';
import { Link, useParams } from 'react-router';
import { getProductById } from '../data/products';
import { selectItemQuantity, useCartStore } from '../store/cartStore';

function ProductNotFound() {
  return (
    <section className="not-found-section">
      <h1>Product not found</h1>
      <p>We couldn&apos;t find a product with that ID.</p>
      <Link to="/" className="back-link">
        Back to Catalog
      </Link>
    </section>
  );
}

function AddToCartControls({ productId }: { productId: string }) {
  const [quantityToAdd, setQuantityToAdd] = useState(1);
  const inCartQuantity = useCartStore(selectItemQuantity(productId));
  const addItem = useCartStore((state) => state.addItem);

  const handleQuantityChange = (event: ChangeEvent<HTMLInputElement>) => {
    const parsed = Math.trunc(Number(event.target.value));
    setQuantityToAdd(Number.isNaN(parsed) || parsed < 1 ? 1 : parsed);
  };

  const handleAdd = () => {
    addItem(productId, quantityToAdd);
    setQuantityToAdd(1);
  };

  return (
    <>
      <div className="detail-actions">
        <label htmlFor="qty-input" className="qty-label">
          Quantity
        </label>
        <input
          id="qty-input"
          type="number"
          min={1}
          max={99}
          value={quantityToAdd}
          onChange={handleQuantityChange}
          className="qty-input"
        />
        <button type="button" className="primary-button" onClick={handleAdd}>
          Add to Cart
        </button>
      </div>
      {inCartQuantity > 0 && <p className="in-cart-label">Currently in cart: {inCartQuantity}</p>}
    </>
  );
}

export function ProductDetailPage() {
  const { id } = useParams<{ id: string }>();
  const product = id ? getProductById(id) : undefined;

  if (!product) {
    return <ProductNotFound />;
  }

  return (
    <section className="product-detail">
      <Link to="/" className="back-link">
        ← Back to Catalog
      </Link>

      <div className="detail-grid">
        <img src={product.image} alt={product.title} className="detail-image" />

        <div className="detail-info">
          <span className="product-category">{product.category}</span>
          <h1>{product.title}</h1>
          <p className="detail-price">${product.price.toFixed(2)}</p>
          <p className="detail-description">{product.description}</p>
          <AddToCartControls productId={product.id} />
        </div>
      </div>
    </section>
  );
}
