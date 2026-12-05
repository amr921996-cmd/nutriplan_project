import { ApiService } from './ApiService.js';
import { ENDPOINTS } from '../config/config.js';
import { Product } from '../models/Product.js';

export class ProductService {
  constructor(api) {
    this.api = api;
  }

  async search(q) {
    const json = await this.api.get(ENDPOINTS.products.search(q));
    return ApiService.toList(json).map(p => new Product(p));
  }

  async byCategory(c) {
    const json = await this.api.get(ENDPOINTS.products.byCategory(c));
    return ApiService.toList(json).map(p => new Product(p));
  }

  // null when the barcode doesn't exist
  async byBarcode(code) {
    try {
      const data = ApiService.toItem(await this.api.get(ENDPOINTS.products.byBarcode(code)));
      return data && (data.name || data.product_name) ? new Product(data) : null;
    } catch (e) {
      if (e.status === 404) return null;
      throw e;
    }
  }
}
