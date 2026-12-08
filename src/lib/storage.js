/**
 * Storage adapter. All persistence goes through here so the backend
 * (localStorage today) can be swapped for IndexedDB later without touching the UI.
 */
export const storage = {
  get(key) {
    try {
      const raw = localStorage.getItem(key);
      return raw == null ? null : JSON.parse(raw);
    } catch {
      return null;
    }
  },
  set(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (e) {
      console.error('RepLog: failed to save', e);
      return false;
    }
  },
  raw(key) {
    try { return localStorage.getItem(key); } catch { return null; }
  },
  /** Approximate bytes used by RepLog keys */
  usage() {
    let bytes = 0;
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && k.startsWith('replog')) bytes += (localStorage.getItem(k) || '').length * 2;
      }
    } catch { /* ignore */ }
    return bytes;
  }
};
