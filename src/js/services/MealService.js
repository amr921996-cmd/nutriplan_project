import { ApiService } from './ApiService.js';
import { ENDPOINTS } from '../config/config.js';
import { Recipe } from '../models/Recipe.js';

export class MealService {
  constructor(api) {
    this.api = api;
  }

  async #recipes(paths) {
    const json = await this.api.get(paths);
    return ApiService.toList(json).map(m => new Recipe(m));
  }

  getAll() { return this.#recipes(ENDPOINTS.meals.all()); }
  search(q) { return this.#recipes(ENDPOINTS.meals.search(q)); }
  byCategory(c) { return this.#recipes(ENDPOINTS.meals.byCategory(c)); }
  byArea(a) { return this.#recipes(ENDPOINTS.meals.byArea(a)); }

  async #names(paths) {
    const json = await this.api.get(paths);
    return ApiService.toList(json)
      .map(x => (typeof x === 'string' ? x : x.name || x.strCategory || x.strArea || x.area || x.category))
      .filter(Boolean);
  }

  getCategories() { return this.#names(ENDPOINTS.meals.categories()); }
  getAreas() { return this.#names(ENDPOINTS.meals.areas()); }

  async getById(id) {
    const data = ApiService.toItem(await this.api.get(ENDPOINTS.meals.byId(id)));
    return data ? new Recipe(data) : null;
  }

  // Returns { servings, perServing, totals } or null if the API can't analyze it
  async analyze(recipe) {
    try {
      const json = await this.api.post(ENDPOINTS.nutrition.analyze(), {
        recipeName: recipe.name,
        ingredients: recipe.ingredientLines
      });
      const data = ApiService.toItem(json);
      return data?.perServing ? data : null;
    } catch {
      return null;
    }
  }
}
