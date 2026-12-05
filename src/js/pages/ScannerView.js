import { esc, spinner, emptyState, errorState } from '../ui/helpers.js';

// button label -> API category id
const CATEGORY_IDS = {
  snacks: 'snacks', beverages: 'beverages', breakfast: 'breakfast-cereals',
  desserts: 'desserts', dairy: 'dairies'
};

export class ScannerView {
  constructor(productService, onLog) {
    this.products = productService;
    this.onLog = onLog;
    this.items = [];
    this.grade = '';

    this.searchInput = document.getElementById('product-search-input');
    this.searchBtn = document.getElementById('search-product-btn');
    this.barcodeInput = document.getElementById('barcode-input');
    this.barcodeBtn = document.getElementById('lookup-barcode-btn');
    this.grid = document.getElementById('products-grid');
    this.count = document.getElementById('products-count');
    this.gradeBtns = document.querySelectorAll('.nutri-score-filter');
    this.categoryBtns = document.querySelectorAll('.product-category-btn');
  }

  init() {
    this.searchBtn?.addEventListener('click', () => this.searchByName());
    this.searchInput?.addEventListener('keydown', e => e.key === 'Enter' && this.searchByName());
    this.barcodeBtn?.addEventListener('click', () => this.lookupBarcode());
    this.barcodeInput?.addEventListener('keydown', e => e.key === 'Enter' && this.lookupBarcode());

    this.gradeBtns.forEach(btn =>
      btn.addEventListener('click', () => {
        this.grade = btn.dataset.grade || '';
        this.gradeBtns.forEach(b => (b.style.opacity = b === btn ? '1' : '0.6'));
        this.render();
      })
    );

    this.categoryBtns.forEach(btn =>
      btn.addEventListener('click', () => {
        const key = btn.textContent.trim().toLowerCase();
        this.run(() => this.products.byCategory(CATEGORY_IDS[key] || key));
      })
    );

    this.grid?.addEventListener('click', e => {
      const card = e.target.closest('[data-index]');
      if (card) this.openModal(this.visible()[Number(card.dataset.index)]);
    });
  }

  searchByName() {
    const q = this.searchInput.value.trim();
    if (q) this.run(() => this.products.search(q));
  }

  async lookupBarcode() {
    const code = this.barcodeInput.value.trim();
    if (!code) return;
    await this.run(async () => {
      const p = await this.products.byBarcode(code);
      return p ? [p] : [];
    });
  }

  async run(fetcher) {
    this.grid.innerHTML = spinner();
    this.count.textContent = 'Loading products...';
    try {
      this.items = await fetcher();
      this.render();
    } catch (e) {
      this.grid.innerHTML = errorState('Could not load products. Please try again.');
      this.count.textContent = 'Error';
    }
  }

  visible() {
    return this.grade ? this.items.filter(p => p.grade === this.grade) : this.items;
  }

  render() {
    const list = this.visible();
    this.count.textContent = `${list.length} products found`;
    if (!list.length) {
      this.grid.innerHTML = emptyState('No products found', 'Try another name, barcode or grade');
      return;
    }
    this.grid.innerHTML = list.map((p, i) => `
      <div data-index="${i}" class="bg-white rounded-xl shadow-sm hover:shadow-lg transition-all cursor-pointer overflow-hidden">
        <div class="h-40 bg-gray-50 flex items-center justify-center p-2">
          ${p.image ? `<img src="${esc(p.image)}" alt="${esc(p.name)}" loading="lazy" class="max-h-full object-contain" />` : '<i class="fa-solid fa-box text-gray-300 text-4xl"></i>'}
        </div>
        <div class="p-4">
          <div class="flex items-center justify-between mb-2">
            <span class="text-xs text-gray-500 truncate">${esc(p.brand)}</span>
            ${p.grade ? `<span class="w-6 h-6 rounded text-white text-xs font-bold flex items-center justify-center uppercase" style="background:${p.gradeColor}">${p.grade}</span>` : ''}
          </div>
          <h3 class="font-bold text-gray-900 text-sm line-clamp-2">${esc(p.name)}</h3>
          <p class="text-xs text-gray-500 mt-2">${p.nutrients.calories ?? '—'} kcal / 100g</p>
        </div>
      </div>`).join('');
  }

  openModal(p) {
    if (!p) return;
    document.getElementById('product-detail-modal')?.remove();
    const n = p.nutrients;
    const fact = (label, v, unit) => `<div class="bg-gray-50 rounded-lg p-2 text-center"><p class="text-xs text-gray-500">${label}</p><p class="font-bold text-gray-900">${v ?? '—'}${v != null ? unit : ''}</p></div>`;

    const modal = document.createElement('div');
    modal.id = 'product-detail-modal';
    modal.className = 'fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4';
    modal.innerHTML = `
      <div class="bg-white rounded-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto p-6">
        <div class="flex justify-between items-start mb-4">
          <div>
            <h2 class="text-xl font-bold text-gray-900">${esc(p.name)}</h2>
            <p class="text-sm text-gray-500">${esc(p.brand)}</p>
          </div>
          <button data-close class="text-gray-400 hover:text-gray-700 text-xl cursor-pointer"><i class="fa-solid fa-xmark"></i></button>
        </div>
        ${p.image ? `<img src="${esc(p.image)}" alt="" class="h-40 mx-auto object-contain mb-4" />` : ''}
        <div class="flex gap-2 mb-4">
          ${p.grade ? `<span class="px-3 py-1 rounded-full text-white text-sm font-bold uppercase" style="background:${p.gradeColor}">Nutri-Score ${p.grade}</span>` : ''}
          ${p.novaGroup ? `<span class="px-3 py-1 rounded-full bg-gray-100 text-gray-700 text-sm font-semibold">NOVA ${p.novaGroup} · ${esc(p.novaLabel)}</span>` : ''}
        </div>
        <h3 class="font-semibold text-gray-800 mb-2">Per 100g</h3>
        <div class="grid grid-cols-4 gap-2 mb-4">
          ${fact('Calories', n.calories, '')}${fact('Protein', n.protein, 'g')}${fact('Carbs', n.carbs, 'g')}${fact('Fat', n.fat, 'g')}
          ${fact('Sugar', n.sugar, 'g')}${fact('Fiber', n.fiber, 'g')}${fact('Salt', n.salt, 'g')}
        </div>
        ${p.ingredients ? `<h3 class="font-semibold text-gray-800 mb-1">Ingredients</h3><p class="text-xs text-gray-600 mb-4">${esc(p.ingredients)}</p>` : ''}
        <div class="flex items-center gap-3 border-t pt-4">
          <input id="product-grams" type="number" min="1" value="100" class="w-24 border rounded-lg px-3 py-2 text-sm" />
          <span class="text-sm text-gray-500">grams</span>
          <button data-log class="ml-auto px-5 py-2.5 bg-emerald-600 text-white rounded-xl font-semibold hover:bg-emerald-700 cursor-pointer">Add to Food Log</button>
        </div>
      </div>`;

    modal.addEventListener('click', e => {
      if (e.target === modal || e.target.closest('[data-close]')) modal.remove();
      if (e.target.closest('[data-log]')) {
        const grams = Number(modal.querySelector('#product-grams').value) || 100;
        this.onLog(p, grams);
        modal.remove();
      }
    });
    document.body.appendChild(modal);
  }
}
