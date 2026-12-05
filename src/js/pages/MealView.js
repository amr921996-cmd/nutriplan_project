import { esc, spinner, errorState } from '../ui/helpers.js';

const BARS = [
  ['protein', 'Protein', 'bg-emerald-500', 50], ['carbs', 'Carbs', 'bg-blue-500', 300],
  ['fat', 'Fat', 'bg-purple-500', 65], ['fiber', 'Fiber', 'bg-orange-500', 25], ['sugar', 'Sugar', 'bg-pink-500', 50]
];

export class MealView {
  constructor(mealService, onBack, onLog) {
    this.meals = mealService;
    this.onBack = onBack;
    this.onLog = onLog;
    this.container = document.querySelector('#meal-details .max-w-7xl');
    this.meal = null;
    this.nutritionReady = Promise.resolve();
  }

  backButton() {
    return `
      <button id="back-to-meals-btn" class="flex items-center gap-2 text-gray-600 hover:text-emerald-600 font-medium mb-6 transition-colors cursor-pointer">
        <i class="fa-solid fa-arrow-left"></i><span>Back to Recipes</span>
      </button>`;
  }

  async load(id) {
    if (!this.container) return;
    this.container.innerHTML = this.backButton() + spinner();
    this.bindBack();

    try {
      const meal = await this.meals.getById(id);
      if (!meal) throw new Error('Recipe not found.');
      this.meal = meal;
      this.render(meal);
      this.nutritionReady = this.loadNutrition(meal);
    } catch (e) {
      this.container.innerHTML = this.backButton() + errorState(e.message);
      this.bindBack();
    }
  }

  bindBack() {
    document.getElementById('back-to-meals-btn')?.addEventListener('click', () => this.onBack());
  }

  async loadNutrition(meal) {
    const box = document.getElementById('nutrition-facts-container');
    const data = await this.meals.analyze(meal);
    if (!box || this.meal !== meal) return;

    if (!data) {
      box.innerHTML = `<p class="text-center py-8 text-gray-500">Nutrition data is not available for this recipe.</p>`;
      document.getElementById('hero-calories').textContent = 'No nutrition data';
      return;
    }

    const per = data.perServing;
    const servings = data.servings || 1;
    meal.nutrition = {
      calories: per.calories, protein: per.protein, carbs: per.carbs, fat: per.fat
    };
    document.getElementById('hero-servings').textContent = `${servings} servings`;
    document.getElementById('hero-calories').textContent = `${Math.round(per.calories)} cal/serving`;

    box.innerHTML = `
      <p class="text-sm text-gray-500 mb-4">Per serving (${servings} servings)</p>
      <div class="text-center py-4 mb-4 bg-emerald-50 rounded-xl">
        <p class="text-sm text-gray-600">Calories per serving</p>
        <p class="text-4xl font-bold text-emerald-600">${Math.round(per.calories)}</p>
        ${data.totals ? `<p class="text-xs text-gray-500 mt-1">Total recipe: ${Math.round(data.totals.calories)} cal</p>` : ''}
      </div>
      <div class="space-y-4">
        ${BARS.map(([key, label, color, max]) => {
          const v = Math.round(per[key] || 0);
          return `
            <div>
              <div class="flex justify-between mb-1">
                <span class="flex items-center gap-2 text-gray-700"><span class="w-3 h-3 rounded-full ${color}"></span>${label}</span>
                <span class="font-bold text-gray-900">${v}g</span>
              </div>
              <div class="w-full bg-gray-100 rounded-full h-2">
                <div class="${color} h-2 rounded-full" style="width:${Math.min(v / max * 100, 100)}%"></div>
              </div>
            </div>`;
        }).join('')}
      </div>`;
  }

  render(m) {
    const video = m.embedUrl;
    this.container.innerHTML = `
      ${this.backButton()}
      <div class="bg-white rounded-2xl shadow-lg overflow-hidden mb-8">
        <div class="relative h-80 md:h-96">
          <img src="${esc(m.thumbnail)}" alt="${esc(m.name)}" class="w-full h-full object-cover" />
          <div class="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent"></div>
          <div class="absolute bottom-0 left-0 right-0 p-8">
            <div class="flex items-center gap-3 mb-3 flex-wrap">
              <span class="px-3 py-1 bg-emerald-500 text-white text-sm font-semibold rounded-full">${esc(m.category)}</span>
              <span class="px-3 py-1 bg-blue-500 text-white text-sm font-semibold rounded-full">${esc(m.area)}</span>
              ${m.tags.map(t => `<span class="px-3 py-1 bg-purple-500 text-white text-sm font-semibold rounded-full">${esc(t)}</span>`).join('')}
            </div>
            <h1 class="text-3xl md:text-4xl font-bold text-white mb-2">${esc(m.name)}</h1>
            <div class="flex items-center gap-6 text-white/90">
              <span class="flex items-center gap-2"><i class="fa-solid fa-utensils"></i><span id="hero-servings">${m.ingredients.length} ingredients</span></span>
              <span class="flex items-center gap-2"><i class="fa-solid fa-fire"></i><span id="hero-calories">Calculating nutrition...</span></span>
            </div>
          </div>
        </div>
      </div>

      <div class="flex flex-wrap gap-3 mb-8">
        <button id="log-meal-btn" class="flex items-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-xl font-semibold hover:bg-blue-700 transition-all cursor-pointer shadow-sm">
          <i class="fa-solid fa-clipboard-list"></i><span>Log This Meal</span>
        </button>
      </div>

      <div class="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div class="lg:col-span-2 space-y-8">
          <div class="bg-white rounded-2xl shadow-lg p-6">
            <h2 class="text-xl font-bold text-gray-900 mb-4 flex items-center gap-2">
              <i class="fa-solid fa-list-check text-emerald-600"></i>Ingredients
              <span class="text-sm font-normal text-gray-500 ml-auto">${m.ingredients.length} items</span>
            </h2>
            <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
              ${m.ingredients.map(i => `
                <label class="flex items-center gap-3 p-3 bg-gray-50 rounded-xl hover:bg-emerald-50 transition-colors cursor-pointer">
                  <input type="checkbox" class="w-5 h-5 rounded border-gray-300" />
                  <span class="text-gray-700"><span class="font-medium text-gray-900">${esc(i.measure)}</span> ${esc(i.ingredient)}</span>
                </label>`).join('')}
            </div>
          </div>

          <div class="bg-white rounded-2xl shadow-lg p-6">
            <h2 class="text-xl font-bold text-gray-900 mb-4 flex items-center gap-2"><i class="fa-solid fa-shoe-prints text-emerald-600"></i>Instructions</h2>
            <div class="space-y-4">
              ${m.instructions.map((s, i) => `
                <div class="flex gap-4 p-4 rounded-xl hover:bg-gray-50 transition-colors">
                  <div class="w-10 h-10 rounded-full bg-emerald-600 text-white flex items-center justify-center font-bold shrink-0">${i + 1}</div>
                  <p class="text-gray-700 leading-relaxed pt-2">${esc(s)}</p>
                </div>`).join('')}
            </div>
          </div>

          ${video ? `
            <div class="bg-white rounded-2xl shadow-lg p-6">
              <h2 class="text-xl font-bold text-gray-900 mb-4 flex items-center gap-2"><i class="fa-solid fa-video text-red-500"></i>Video Tutorial</h2>
              <div class="relative aspect-video rounded-xl overflow-hidden bg-gray-100">
                <iframe src="${esc(video)}" class="absolute inset-0 w-full h-full" frameborder="0" allowfullscreen></iframe>
              </div>
            </div>` : ''}
        </div>

        <div>
          <div class="bg-white rounded-2xl shadow-lg p-6 sticky top-24">
            <h2 class="text-xl font-bold text-gray-900 mb-4 flex items-center gap-2"><i class="fa-solid fa-chart-pie text-emerald-600"></i>Nutrition Facts</h2>
            <div id="nutrition-facts-container">
              <div class="text-center py-8 text-gray-500">
                <i class="fa-solid fa-spinner animate-spin text-emerald-600 text-2xl mb-2"></i>
                <p class="text-sm">Calculating nutrition facts...</p>
              </div>
            </div>
          </div>
        </div>
      </div>`;

    this.bindBack();
    document.getElementById('log-meal-btn').addEventListener('click', async () => {
      await this.nutritionReady; // make sure calories are known before logging
      this.onLog(this.meal);
    });
  }
}
