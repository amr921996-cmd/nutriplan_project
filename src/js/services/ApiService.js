// Thin wrapper around fetch. Tries each candidate path until one works.
export class ApiService {
  constructor(baseUrl) {
    this.baseUrl = baseUrl;
  }

  async request(path, options) {
    const res = await fetch(this.baseUrl + path, options);
    if (!res.ok) {
      const err = new Error(`Request failed (${res.status})`);
      err.status = res.status;
      throw err;
    }
    return res.json();
  }

  async get(paths, options) {
    let lastError;
    for (const path of paths) {
      try {
        return await this.request(path, options);
      } catch (e) {
        lastError = e;
      }
    }
    throw lastError;
  }

  post(paths, body) {
    return this.get(paths, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    });
  }

  // The API may wrap arrays as {results:[]}, {data:[]} ... find the array wherever it is.
  static toList(json) {
    if (Array.isArray(json)) return json;
    if (!json || typeof json !== 'object') return [];
    for (const k of ['results', 'data', 'meals', 'products', 'categories', 'areas', 'items']) {
      const v = json[k];
      if (Array.isArray(v)) return v;
      if (v && typeof v === 'object') {
        const inner = ApiService.toList(v);
        if (inner.length) return inner;
      }
    }
    return Object.values(json).find(Array.isArray) || [];
  }

  static toItem(json) {
    let v = json?.result ?? json?.data ?? json?.meal ?? json?.product ?? json;
    if (Array.isArray(v)) v = v[0];
    return v || null;
  }
}
