import { BASE_URL } from './config/config.js';
import { ApiService } from './services/ApiService.js';
import { MealService } from './services/MealService.js';
import { ProductService } from './services/ProductService.js';
import { LogService, toDateKey } from './services/LogService.js';
import { HomeView } from './pages/HomeView.js';
import { MealView } from './pages/MealView.js';
import { LogView } from './pages/LogView.js';
import { ScannerView } from './pages/ScannerView.js';
import { Router } from './router/Router.js';
import { toast } from './ui/helpers.js';

const api = new ApiService(BASE_URL);
const mealService = new MealService(api);
const productService = new ProductService(api);
const logService = new LogService();
const router = new Router();

const $ = id => document.getElementById(id);
const HOME_SECTIONS = ['search-filters-section', 'meal-categories-section', 'all-recipes-section'];
const ALL_SECTIONS = [...HOME_SECTIONS, 'meal-details', 'products-section', 'foodlog-section'];
const VISIBLE = {
  home: HOME_SECTIONS,
  meal: ['meal-details'],
  scanner: ['products-section'],
  foodlog: ['foodlog-section']
};
const NAV_ORDER = ['home', 'scanner', 'foodlog']; // same order as the sidebar links

function show(page) {
  ALL_SECTIONS.forEach(id => $(id)?.classList.add('hidden'));
  VISIBLE[page].forEach(id => $(id)?.classList.remove('hidden'));

  const active = page === 'meal' ? 'home' : page;
  document.querySelectorAll('#sidebar .nav-link').forEach((link, i) => {
    const on = NAV_ORDER[i] === active;
    link.className = `nav-link flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all ${
      on ? 'bg-emerald-50 text-emerald-700 font-semibold' : 'text-gray-600 hover:bg-gray-50'
    }`;
  });

  $('sidebar')?.classList.remove('active');
  $('sidebar-overlay')?.classList.remove('active');
  window.scrollTo({ top: 0 });
}

const go = path => router.navigate(path);

// ----- pages -----
const logView = new LogView(logService, go);
const homeView = new HomeView(mealService, id => go(`/meal/${id}`));
const mealView = new MealView(mealService, () => go('/home'), meal => {
  logService.add({
    itemId: meal.id, name: meal.name, image: meal.thumbnail, type: 'meal',
    quantity: 1, unit: 'serving', nutrition: meal.nutrition || {}
  });
  logView.render();
  toast('success', 'Meal Logged!', `"${meal.name}" was added to your Food Log.`);
});
const scannerView = new ScannerView(productService, (product, grams) => {
  logService.add({
    itemId: product.barcode, name: product.name, image: product.image, type: 'product',
    quantity: grams, unit: 'g', nutrition: product.forGrams(grams)
  });
  logView.render();
  toast('success', 'Product Logged!', `"${product.name}" was added to your Food Log.`);
});

// ----- sidebar -----
document.querySelectorAll('#sidebar .nav-link').forEach((link, i) =>
  link.addEventListener('click', e => {
    e.preventDefault();
    go('/' + NAV_ORDER[i]);
  })
);
$('header-menu-btn')?.addEventListener('click', () => {
  $('sidebar')?.classList.toggle('active');
  $('sidebar-overlay')?.classList.toggle('active');
});
['sidebar-close-btn', 'sidebar-overlay'].forEach(id =>
  $(id)?.addEventListener('click', () => {
    $('sidebar')?.classList.remove('active');
    $('sidebar-overlay')?.classList.remove('active');
  })
);

// ----- start -----
$('app-loading-overlay')?.classList.add('hidden');
homeView.init();
scannerView.init();
logView.init();

router
  .add('/home', () => show('home'))
  .add('/meal/:id', id => {
    show('meal');
    mealView.load(id);
  })
  .add('/scanner', () => show('scanner'))
  .add('/foodlog', () => {
    logView.setDate(toDateKey());
    show('foodlog');
  })
  .start();
