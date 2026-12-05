import { DAILY_TARGETS } from '../config/config.js';

const KEY = 'nutriplan_food_log';

// Local date as YYYY-MM-DD (toISOString would shift the day in some timezones)
export function toDateKey(d = new Date()) {
  const p = n => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

export class LogService {
  constructor() {
    this.targets = { ...DAILY_TARGETS };
  }

  #load() {
    try {
      return JSON.parse(localStorage.getItem(KEY)) || [];
    } catch {
      return [];
    }
  }

  #save(list) {
    localStorage.setItem(KEY, JSON.stringify(list));
  }

  add({ itemId = '', name, image = '', type, quantity = 1, unit = 'serving', nutrition = {} }, date = toDateKey()) {
    const list = this.#load();
    const n = k => Math.round(Number(nutrition[k]) || 0);
    const entry = {
      id: `entry_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
      itemId, name, image, type, quantity, unit, date,
      nutrition: { calories: n('calories'), protein: n('protein'), carbs: n('carbs'), fat: n('fat') }
    };
    list.push(entry);
    this.#save(list);
    return entry;
  }

  byDate(date) { return this.#load().filter(e => e.date === date); }
  remove(id) { this.#save(this.#load().filter(e => e.id !== id)); }
  clearDate(date) { this.#save(this.#load().filter(e => e.date !== date)); }

  totals(date) {
    return this.byDate(date).reduce(
      (t, e) => ({
        calories: t.calories + e.nutrition.calories,
        protein: t.protein + e.nutrition.protein,
        carbs: t.carbs + e.nutrition.carbs,
        fat: t.fat + e.nutrition.fat
      }),
      { calories: 0, protein: 0, carbs: 0, fat: 0 }
    );
  }
}
