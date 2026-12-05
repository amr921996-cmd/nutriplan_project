import { esc } from '../ui/helpers.js';
import { toDateKey } from '../services/LogService.js';

const MACROS = [
  ['protein', 'Protein', 'g', 'bg-blue-50', 'bg-blue-500'],
  ['carbs', 'Carbs', 'g', 'bg-amber-50', 'bg-amber-500'],
  ['fat', 'Fat', 'g', 'bg-purple-50', 'bg-purple-500']
];

export class LogView {
  constructor(logService, onNavigate) {
    this.log = logService;
    this.onNavigate = onNavigate;
    this.date = toDateKey();

    this.dateLabel = document.getElementById('foodlog-date');
    this.todaySection = document.getElementById('foodlog-today-section');
    this.list = document.getElementById('logged-items-list');
    this.clearBtn = document.getElementById('clear-foodlog');
    this.weekly = document.getElementById('weekly-chart');
  }

  init() {
    this.addDatePicker();
    this.bindEvents();
    this.render();
  }

  addDatePicker() {
    const parent = this.dateLabel?.parentElement;
    if (!parent) return;
    this.picker = document.createElement('input');
    this.picker.type = 'date';
    this.picker.value = this.date;
    this.picker.className = 'mt-2 text-xs text-gray-800 bg-white/90 px-2 py-1 rounded border border-white/50 cursor-pointer block';
    this.picker.addEventListener('change', e => {
      if (e.target.value) this.setDate(e.target.value);
    });
    parent.appendChild(this.picker);
  }

  setDate(date) {
    this.date = date;
    this.render();
  }

  bindEvents() {
    this.clearBtn?.addEventListener('click', () => {
      if (confirm(`Clear all logged foods for ${this.date}?`)) {
        this.log.clearDate(this.date);
        this.render();
      }
    });

    this.list?.addEventListener('click', e => {
      const btn = e.target.closest('[data-delete-id]');
      if (btn) {
        this.log.remove(btn.dataset.deleteId);
        this.render();
      }
    });

    this.weekly?.addEventListener('click', e => {
      const col = e.target.closest('[data-date]');
      if (col) this.setDate(col.dataset.date);
    });

    // the three quick-action cards: browse meals / scan product / custom food
    const quick = document.querySelectorAll('#foodlog-section .quick-log-btn');
    quick[0]?.addEventListener('click', () => this.onNavigate('/home'));
    quick[1]?.addEventListener('click', () => this.onNavigate('/scanner'));
    quick[2]?.addEventListener('click', () => this.addCustomFood());
  }

  render() {
    if (this.picker) this.picker.value = this.date;
    if (this.dateLabel) {
      const [y, m, d] = this.date.split('-').map(Number);
      this.dateLabel.textContent = new Date(y, m - 1, d).toLocaleDateString('en-US', {
        weekday: 'long', month: 'short', day: 'numeric'
      });
    }
    this.renderProgress();
    this.renderItems();
    this.renderWeek();
  }

  renderProgress() {
    const totals = this.log.totals(this.date);
    const targets = this.log.targets;
    const over = totals.calories > targets.calories;
    const pct = (v, t) => Math.min(Math.round((v / t) * 100), 100);
    const grid = this.todaySection?.querySelector('.grid');
    if (!grid) return;

    grid.innerHTML = `
      <div class="${over ? 'bg-red-50 border border-red-200' : 'bg-emerald-50'} rounded-xl p-4">
        <div class="flex justify-between mb-2">
          <span class="text-sm font-semibold text-gray-700">Calories</span>
          <span class="text-sm ${over ? 'text-red-600 font-bold' : 'text-gray-500'}">${totals.calories} / ${targets.calories} kcal</span>
        </div>
        <div class="w-full bg-gray-200 rounded-full h-2.5 overflow-hidden">
          <div class="${over ? 'bg-red-500' : 'bg-emerald-500'} h-2.5 rounded-full transition-all duration-500" style="width:${pct(totals.calories, targets.calories)}%"></div>
        </div>
      </div>
      ${MACROS.map(([key, label, unit, bg, bar]) => `
        <div class="${bg} rounded-xl p-4">
          <div class="flex justify-between mb-2">
            <span class="text-sm font-semibold text-gray-700">${label}</span>
            <span class="text-sm text-gray-500">${totals[key]} / ${targets[key]} ${unit}</span>
          </div>
          <div class="w-full bg-gray-200 rounded-full h-2.5 overflow-hidden">
            <div class="${bar} h-2.5 rounded-full transition-all duration-500" style="width:${pct(totals[key], targets[key])}%"></div>
          </div>
        </div>`).join('')}`;

    let banner = document.getElementById('calorie-warning-banner');
    if (over && !banner) {
      banner = document.createElement('div');
      banner.id = 'calorie-warning-banner';
      banner.className = 'mb-4 p-3 bg-red-100 border border-red-300 text-red-700 rounded-xl text-sm flex items-center gap-2';
      banner.innerHTML = '<i class="fa-solid fa-triangle-exclamation"></i><span><strong>Calorie Warning:</strong> you have exceeded your daily calorie target.</span>';
      grid.before(banner);
    } else if (!over) {
      banner?.remove();
    }
  }

  renderItems() {
    if (!this.list) return;
    const entries = this.log.byDate(this.date);
    const title = this.todaySection?.querySelector('h4');
    if (title) title.textContent = `Logged Items (${entries.length})`;
    if (this.clearBtn) this.clearBtn.style.display = entries.length ? 'inline-block' : 'none';

    if (!entries.length) {
      this.list.innerHTML = `
        <div class="text-center py-8 text-gray-500">
          <i class="fa-solid fa-utensils text-4xl mb-3 text-gray-300"></i>
          <p class="font-medium">No meals logged for this date</p>
          <p class="text-sm">Add meals from the Meals page or scan products</p>
        </div>`;
      return;
    }

    this.list.innerHTML = entries.map(e => `
      <div class="flex items-center justify-between p-3 bg-gray-50 rounded-xl hover:bg-gray-100 transition-colors">
        <div class="flex items-center gap-3">
          ${e.image
            ? `<img src="${esc(e.image)}" alt="" class="w-12 h-12 rounded-lg object-cover" />`
            : `<div class="w-12 h-12 rounded-lg bg-emerald-100 text-emerald-600 flex items-center justify-center"><i class="fa-solid fa-utensils"></i></div>`}
          <div>
            <div class="flex items-center gap-2">
              <h5 class="font-bold text-gray-900 text-sm">${esc(e.name)}</h5>
              <span class="text-[10px] px-2 py-0.5 rounded-full font-semibold uppercase ${e.type === 'meal' ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}">${esc(e.type)}</span>
            </div>
            <p class="text-xs text-gray-500 mt-0.5">${esc(e.quantity)} ${esc(e.unit)}</p>
          </div>
        </div>
        <div class="flex items-center gap-4">
          <div class="text-right">
            <span class="font-bold text-gray-900 text-sm">${e.nutrition.calories} kcal</span>
            <p class="text-[10px] text-gray-500">P: ${e.nutrition.protein}g | C: ${e.nutrition.carbs}g | F: ${e.nutrition.fat}g</p>
          </div>
          <button data-delete-id="${esc(e.id)}" title="Delete" class="text-gray-400 hover:text-red-600 p-2 transition-colors cursor-pointer">
            <i class="fa-solid fa-trash"></i>
          </button>
        </div>
      </div>`).join('');
  }

  renderWeek() {
    if (!this.weekly) return;
    this.weekly.className = 'grid grid-cols-7 gap-2 py-2';
    const today = new Date();
    const days = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() - i);
      const key = toDateKey(d);
      days.push({
        key,
        name: d.toLocaleDateString('en-US', { weekday: 'short' }),
        day: d.getDate(),
        kcal: this.log.totals(key).calories,
        items: this.log.byDate(key).length,
        selected: key === this.date,
        isToday: i === 0
      });
    }

    this.weekly.innerHTML = days.map(d => `
      <div data-date="${d.key}" class="text-center py-4 px-1 rounded-2xl cursor-pointer transition-all ${d.selected ? 'bg-indigo-100/70' : 'hover:bg-gray-50'}">
        <p class="text-xs text-gray-500 mb-1 font-medium">${d.isToday ? 'Today' : d.name}</p>
        <p class="text-sm font-bold text-gray-800">${d.day}</p>
        <div class="mt-2 ${d.kcal ? 'text-emerald-600' : 'text-gray-300'}">
          <p class="text-lg font-bold leading-tight">${d.kcal}</p>
          <p class="text-xs leading-tight">kcal</p>
        </div>
        ${d.items ? `<p class="text-[11px] text-gray-400 mt-1">${d.items} items</p>` : ''}
      </div>`).join('');
  }

  addCustomFood() {
    const name = prompt('Food name:');
    if (!name) return;
    const ask = (label, def) => Number(prompt(label, def)) || 0;
    this.log.add({
      name, type: 'custom',
      nutrition: {
        calories: ask('Calories (kcal):', 250), protein: ask('Protein (g):', 10),
        carbs: ask('Carbs (g):', 25), fat: ask('Fat (g):', 5)
      }
    }, this.date);
    this.render();
  }
}
