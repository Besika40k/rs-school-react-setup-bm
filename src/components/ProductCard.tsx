import { Link } from 'react-router';
import type { Product } from '../types/product';
import { selectItemQuantity, useCartStore } from '../store/cartStore';

interface ProductCardProps {
  product: Product;
}

export function ProductCard({ product }: ProductCardProps) {
  const quantity = useCartStore(selectItemQuantity(product.id));
  const addItem = useCartStore((state) => state.addItem);

  return (
    <article className="product-card">
      <Link to={`/product/${product.id}`} className="product-image-link">
        <img src={product.image} alt={product.title} className="product-image" />
      </Link>

      <div className="product-body">
        <span className="product-category">{product.category}</span>
        <h2 className="product-title">
          <Link to={`/product/${product.id}`}>{product.title}</Link>
        </h2>
        <p className="product-price">${product.price.toFixed(2)}</p>

        <div className="product-footer">
          <button type="button" className="primary-button" onClick={() => addItem(product.id)}>
            Add to Cart
          </button>
          {quantity > 0 && <span className="in-cart-label">In cart: {quantity}</span>}
        </div>
      </div>
    </article>
  );
}
