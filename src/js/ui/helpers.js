export const esc = s =>
  String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export const spinner = () => `
  <div class="flex items-center justify-center py-12 col-span-full">
    <div class="animate-spin rounded-full h-12 w-12 border-b-2 border-emerald-600"></div>
  </div>`;

export const emptyState = (title = 'No results', sub = '') => `
  <div class="flex flex-col items-center justify-center py-12 text-center col-span-full">
    <div class="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mb-4">
      <i class="fa-solid fa-search text-gray-400 text-2xl"></i>
    </div>
    <p class="text-gray-500 text-lg">${esc(title)}</p>
    <p class="text-gray-400 text-sm mt-2">${esc(sub)}</p>
  </div>`;

export const errorState = (msg = 'Failed to load data') => `
  <div class="flex flex-col items-center justify-center py-12 text-center col-span-full">
    <div class="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mb-4">
      <i class="fa-solid fa-triangle-exclamation text-red-500 text-2xl"></i>
    </div>
    <p class="text-gray-700 text-lg font-semibold">Oops! Something went wrong</p>
    <p class="text-gray-500 text-sm mt-2">${esc(msg)}</p>
  </div>`;

export function toast(icon, title, text) {
  if (typeof Swal !== 'undefined') {
    Swal.fire({ icon, title, text, confirmButtonColor: '#10b981', timer: 2000 });
  } else {
    alert(`${title}\n${text}`);
  }
}
