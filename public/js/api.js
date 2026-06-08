const API = (() => {
  const BASE = ''; // same origin

  async function req(method, url, body) {
    const opts = { method, headers: { 'Content-Type': 'application/json' } };
    if (body !== undefined) opts.body = JSON.stringify(body);
    const r = await fetch(BASE + url, opts);
    if (!r.ok) throw new Error(`${method} ${url} failed: ${r.status}`);
    return r.json();
  }

  return {
    // Compatibility shims so existing modules keep working with minimal changes
    open: async () => {}, // no-op now

    parts: {
      getAll: () => req('GET', '/api/parts'),
      get: (id) => req('GET', `/api/parts/${id}`),
      add: (obj) => req('POST', '/api/parts', obj).then(r => r.id),
      put: (obj) => req('PUT', `/api/parts/${obj.id}`, obj),
      delete: (id) => req('DELETE', `/api/parts/${id}`)
    },

    projects: {
      getAll: () => req('GET', '/api/projects'),
      get: (id) => req('GET', `/api/projects/${id}`),
      add: (obj) => req('POST', '/api/projects', obj).then(r => r.id),
      put: (obj) => req('PUT', `/api/projects/${obj.id}`, obj),
      delete: (id) => req('DELETE', `/api/projects/${id}`),

      // Relational helpers
      saveSchematic: (id, data) => req('PUT', `/api/projects/${id}/schematic`, data),
      addComponent: (id, partId, qty) => req('POST', `/api/projects/${id}/components`, { partId, qty }),
      removeComponent: (id, partId) => req('DELETE', `/api/projects/${id}/components/${partId}`),
      addPhoto: (id, dataUrl) => req('POST', `/api/projects/${id}/photos`, { dataUrl }),
      removePhoto: (id, photoId) => req('DELETE', `/api/projects/${id}/photos/${photoId}`)
    },

    exportAll: () => req('GET', '/api/export'),
    importAll: (data) => req('POST', '/api/import', data)
  };
})();

// Keep the old name working so we don't have to edit every file
const DB = API;