import { esc, spinner, emptyState, errorState } from '../ui/helpers.js';

// icon + colour for each meal type card
const CATEGORY_STYLE = {
  Beef: ['fa-drumstick-bite', '#f43f5e'], Chicken: ['fa-drumstick-bite', '#f59e0b'],
  Dessert: ['fa-cake-candles', '#ec4899'], Lamb: ['fa-drumstick-bite', '#f97316'],
  Miscellaneous: ['fa-bowl-food', '#64748b'], Pasta: ['fa-bowl-food', '#eab308'],
  Pork: ['fa-bacon', '#ef4444'], Seafood: ['fa-fish', '#0ea5e9'],
  Side: ['fa-bowl-rice', '#10b981'], Starter: ['fa-utensils', '#06b6d4'],
  Vegan: ['fa-leaf', '#22c55e'], Vegetarian: ['fa-seedling', '#84cc16']
};

const PILL_ON = 'bg-emerald-600 text-white';
const PILL_OFF = 'bg-gray-100 text-gray-700 hover:bg-gray-200';

export class HomeView {
  constructor(mealService, onSelectMeal) {
    this.meals = mealService;
    this.onSelectMeal = onSelectMeal;
    this.state = { category: '', area: '', query: '', list: false };

    this.grid = document.getElementById('recipes-grid');
    this.count = document.getElementById('recipes-count');
    this.categoriesBox = document.getElementById('categories-grid');
    this.search = document.getElementById('search-input');
    this.gridBtn = document.getElementById('grid-view-btn');
    this.listBtn = document.getElementById('list-view-btn');
    this.areasBox = document.querySelector('#search-filters-section .overflow-x-auto');
    this.loadToken = 0; // ignore responses from outdated requests
  }

  init() {
    this.bindEvents();
    this.loadCategories();
    this.loadAreas();
    this.loadMeals();
  }

  bindEvents() {
    let timer;
    this.search?.addEventListener('input', e => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        this.state.query = e.target.value.trim();
        this.loadMeals();
      }, 400);
    });

    this.gridBtn?.addEventListener('click', () => this.setView(false));
    this.listBtn?.addEventListener('click', () => this.setView(true));

    this.grid?.addEventListener('click', e => {
      const card = e.target.closest('[data-meal-id]');
      if (card) this.onSelectMeal(card.dataset.mealId);
    });

    this.categoriesBox?.addEventListener('click', e => {
      const card = e.target.closest('[data-category]');
      if (!card) return;
      const name = card.dataset.category;
      this.pickFilter({ category: this.state.category === name ? '' : name, area: '' });
    });

    this.areasBox?.addEventListener('click', e => {
      const pill = e.target.closest('[data-area]');
      if (pill) this.pickFilter({ area: pill.dataset.area, category: '' });
    });
  }

  pickFilter(filter) {
    Object.assign(this.state, filter, { query: '' });
    if (this.search) this.search.value = '';
    this.paintCategories();
    this.paintAreas();
    this.loadMeals();
  }

  // ---------- categories & areas ----------
  async loadCategories() {
    try {
      this.categories = await this.meals.getCategories();
      this.paintCategories();
    } catch (e) {
      console.error('categories failed', e);
    }
  }

  paintCategories() {
    if (!this.categoriesBox || !this.categories) return;
    this.categoriesBox.innerHTML = this.categories.map(name => {
      const [icon, color] = CATEGORY_STYLE[name] || ['fa-utensils', '#10b981'];
      const active = this.state.category === name;
      return `
        <div data-category="${esc(name)}" class="rounded-xl p-3 border cursor-pointer transition-all hover:shadow-md group"
          style="background:${color}14;border-color:${color}${active ? '' : '40'};${active ? `box-shadow:0 0 0 2px ${color}` : ''}">
          <div class="flex items-center gap-2.5">
            <div class="w-9 h-9 rounded-lg flex items-center justify-center text-white shadow-sm group-hover:scale-110 transition-transform" style="background:${color}">
              <i class="fa-solid ${icon}"></i>
            </div>
            <h3 class="text-sm font-bold text-gray-900">${esc(name)}</h3>
          </div>
        </div>`;
    }).join('');
  }

  async loadAreas() {
    try {
      this.areas = await this.meals.getAreas();
      this.paintAreas();
    } catch (e) {
      console.error('areas failed', e);
    }
  }

  paintAreas() {
    if (!this.areasBox || !this.areas) return;
    const pill = (label, value) => `
      <button data-area="${esc(value)}" class="px-4 py-2 rounded-full font-medium text-sm whitespace-nowrap transition-all cursor-pointer ${this.state.area === value ? PILL_ON : PILL_OFF}">
        ${esc(label)}
      </button>`;
    this.areasBox.innerHTML = pill('All Cuisines', '') + this.areas.map(a => pill(a, a)).join('');
  }

  // ---------- meals ----------
  setView(list) {
    this.state.list = list;
    this.grid.className = list
      ? 'grid grid-cols-1 gap-4'
      : 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5';
    this.listBtn?.classList.toggle('bg-white', list);
    this.listBtn?.classList.toggle('shadow-sm', list);
    this.gridBtn?.classList.toggle('bg-white', !list);
    this.gridBtn?.classList.toggle('shadow-sm', !list);
    if (this.current) this.renderMeals(this.current);
  }

  async loadMeals() {
    const token = ++this.loadToken;
    const { query, category, area } = this.state;
    this.grid.innerHTML = spinner();
    this.count.textContent = 'Loading recipes...';

    try {
      let list;
      if (query) list = await this.meals.search(query);
      else if (category) list = await this.meals.byCategory(category);
      else if (area) list = await this.meals.byArea(area);
      else list = await this.meals.getAll();

      if (token !== this.loadToken) return;
      this.current = list;
      this.renderMeals(list);
    } catch (e) {
      if (token !== this.loadToken) return;
      this.grid.innerHTML = errorState(e.message);
      this.count.textContent = 'Error loading recipes';
    }
  }

  renderMeals(list) {
    const label = this.state.category || this.state.area;
    this.count.textContent = `Showing ${list.length} ${label ? label + ' ' : ''}recipes`;

    if (!list.length) {
      this.grid.innerHTML = emptyState('No recipes found', 'Try adjusting your search or filter');
      return;
    }
    this.grid.innerHTML = list.map(m => (this.state.list ? this.listCard(m) : this.gridCard(m))).join('');
  }

  gridCard(m) {
    return `
      <div data-meal-id="${esc(m.id)}" class="bg-white rounded-xl overflow-hidden shadow-sm hover:shadow-lg transition-all cursor-pointer group">
        <div class="relative h-48 overflow-hidden">
          <img src="${esc(m.thumbnail)}" alt="${esc(m.name)}" loading="lazy" class="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500" />
          <div class="absolute bottom-3 left-3 flex gap-2">
            <span class="px-2 py-1 bg-white/90 text-xs font-semibold rounded-full text-gray-700">${esc(m.category)}</span>
            <span class="px-2 py-1 bg-emerald-500 text-xs font-semibold rounded-full text-white">${esc(m.area)}</span>
          </div>
        </div>
        <div class="p-4">
          <h3 class="text-base font-bold text-gray-900 group-hover:text-emerald-600 transition-colors line-clamp-1">${esc(m.name)}</h3>
          <p class="text-xs text-gray-500 mt-1">${m.ingredients.length ? m.ingredients.length + ' ingredients' : 'Tap to see the full recipe'}</p>
        </div>
      </div>`;
  }

  listCard(m) {
    return `
      <div data-meal-id="${esc(m.id)}" class="bg-white rounded-xl shadow-sm hover:shadow-lg transition-all cursor-pointer group flex items-center p-3 gap-4">
        <img src="${esc(m.thumbnail)}" alt="${esc(m.name)}" loading="lazy" class="w-32 h-24 shrink-0 rounded-lg object-cover" />
        <div class="flex-1 min-w-0">
          <div class="flex gap-2 mb-1">
            <span class="px-2 py-0.5 bg-gray-100 text-xs font-semibold rounded-full text-gray-700">${esc(m.category)}</span>
            <span class="px-2 py-0.5 bg-emerald-500 text-xs font-semibold rounded-full text-white">${esc(m.area)}</span>
          </div>
          <h3 class="font-bold text-gray-900 group-hover:text-emerald-600 truncate">${esc(m.name)}</h3>
        </div>
        <i class="fa-solid fa-chevron-right text-gray-400 mr-2"></i>
      </div>`;
  }
}
