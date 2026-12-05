export class Recipe {
  constructor(d = {}) {
    this.id = String(d.id ?? d.idMeal ?? '');
    this.name = d.name || d.strMeal || 'Unnamed Recipe';
    this.category = d.category || d.strCategory || '';
    this.area = d.area || d.strArea || '';
    this.thumbnail = d.thumbnail || d.image || d.strMealThumb || './src/images/favicon.png';
    this.youtube = d.youtube || d.strYoutube || '';
    this.nutrition = null; // filled after the nutrition analysis call

    const steps = d.instructions ?? d.strInstructions ?? [];
    this.instructions = Array.isArray(steps)
      ? steps
      : String(steps).split(/\r?\n+/).map(s => s.trim()).filter(Boolean);

    this.ingredients = (d.ingredients || []).map(i =>
      typeof i === 'string'
        ? { ingredient: i, measure: '' }
        : { ingredient: i.ingredient || i.name || '', measure: i.measure || '' }
    );

    this.tags = Array.isArray(d.tags) ? d.tags : String(d.tags || '').split(',').map(t => t.trim()).filter(Boolean);
  }

  get embedUrl() {
    const m = this.youtube.match(/[?&]v=([^&]+)|youtu\.be\/([^?]+)/);
    const id = m && (m[1] || m[2]);
    return id ? `https://www.youtube.com/embed/${id}` : '';
  }

  get ingredientLines() {
    return this.ingredients.map(i => `${i.measure} ${i.ingredient}`.trim());
  }
}
