const GRADE_COLORS = { a: '#038141', b: '#85bb2f', c: '#fecb02', d: '#ee8100', e: '#e63e11' };
const NOVA_LABELS = { 1: 'Unprocessed', 2: 'Processed ingredients', 3: 'Processed', 4: 'Ultra-processed' };

export class Product {
  constructor(d = {}) {
    const n = d.nutrients || d.nutriments || {};
    const pick = (...keys) => {
      for (const k of keys) {
        const v = n[k] ?? d[k];
        if (v !== undefined && v !== null && v !== '' && !isNaN(Number(v))) return Number(v);
      }
      return null;
    };

    this.barcode = String(d.barcode || d.code || d.id || '');
    this.name = d.name || d.product_name || 'Unnamed product';
    this.brand = d.brand || d.brands || '';
    this.image = d.image || d.image_url || '';
    this.ingredients = d.ingredients || d.ingredients_text || '';
    this.novaGroup = Number(d.novaGroup || d.nova_group) || null;

    const g = String(d.nutritionGrade || d.nutriscore || d.nutriscore_grade || d.nutrition_grade || '').toLowerCase();
    this.grade = g && 'abcde'.includes(g) ? g : '';

    this.nutrients = {
      calories: pick('calories', 'energyKcal', 'energy-kcal_100g'),
      protein: pick('protein', 'proteins', 'proteins_100g'),
      carbs: pick('carbs', 'carbohydrates', 'carbohydrates_100g'),
      fat: pick('fat', 'fat_100g'),
      sugar: pick('sugar', 'sugars', 'sugars_100g'),
      fiber: pick('fiber', 'fiber_100g'),
      salt: pick('salt', 'salt_100g')
    };
  }

  get gradeColor() { return GRADE_COLORS[this.grade] || '#9ca3af'; }
  get novaLabel() { return NOVA_LABELS[this.novaGroup] || 'Unknown'; }

  // Nutrition for a custom amount (values are per 100g)
  forGrams(grams) {
    const f = Number(grams) / 100;
    const out = {};
    ['calories', 'protein', 'carbs', 'fat'].forEach(k => {
      out[k] = Math.round((this.nutrients[k] || 0) * f);
    });
    return out;
  }
}
