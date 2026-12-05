// Base URL + every endpoint in one place. If the API docs differ, fix it here only.
const enc = encodeURIComponent;

export const BASE_URL = 'https://nutriplan-api.vercel.app/api';

export const ENDPOINTS = {
  meals: {
    all: () => ['/meals?limit=25', '/meals/search?q=&limit=25'],
    search: q => [`/meals/search?q=${enc(q)}&limit=25`],
    byCategory: c => [`/meals/filter?category=${enc(c)}&limit=25`, `/meals/category/${enc(c)}`],
    byArea: a => [`/meals/filter?area=${enc(a)}&limit=25`, `/meals/area/${enc(a)}`],
    categories: () => ['/meals/categories'],
    areas: () => ['/meals/areas'],
    byId: id => [`/meals/${enc(id)}`]
  },
  nutrition: { analyze: () => ['/nutrition/analyze'] },
  products: {
    search: q => [`/products/search?q=${enc(q)}&limit=24`],
    byBarcode: code => [`/products/barcode/${enc(code)}`],
    byCategory: c => [`/products/category/${enc(c)}?limit=24`]
  }
};

export const DAILY_TARGETS = { calories: 2000, protein: 150, carbs: 250, fat: 65 };
