import rawProducts from './products.json';
import type { Product } from '../types/product.ts';

export const products: readonly Product[] = rawProducts;

const productsById = new Map<string, Product>(products.map((product) => [product.id, product]));

export function getProductById(id: string): Product | undefined {
  return productsById.get(id);
}
