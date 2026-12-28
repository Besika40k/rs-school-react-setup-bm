import { useState } from 'react';
import { products } from '../data/products';
import { ProductCard } from '../components/ProductCard';

const categories = ['All', ...new Set(products.map((product) => product.category))];

export function CatalogPage() {
  const [selectedCategory, setSelectedCategory] = useState('All');

  const visibleProducts =
    selectedCategory === 'All'
      ? products
      : products.filter((product) => product.category === selectedCategory);

  return (
    <section className="catalog-page">
      <div className="catalog-header">
        <h1>Catalog</h1>
        <nav className="category-filters" aria-label="Filter by category">
          {categories.map((category) => (
            <button
              key={category}
              type="button"
              className={category === selectedCategory ? 'filter-button active' : 'filter-button'}
              aria-pressed={category === selectedCategory}
              onClick={() => setSelectedCategory(category)}
            >
              {category}
            </button>
          ))}
        </nav>
      </div>

      <div className="product-grid">
        {visibleProducts.map((product) => (
          <ProductCard key={product.id} product={product} />
        ))}
      </div>
    </section>
  );
}
