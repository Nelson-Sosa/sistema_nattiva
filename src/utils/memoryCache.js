/**
 * Crea un caché en memoria con TTL y deduplicación de promesas en curso.
 * Evita lecturas repetidas a Firestore al navegar entre pestañas.
 */
export function createMemoryCache(ttlMs = 3 * 60 * 1000) {
  let entry = null; // { value, expiresAt }
  let inflight = null;

  async function get(fetcher, { forceRefresh = false } = {}) {
    const now = Date.now();
    if (!forceRefresh && entry && entry.expiresAt > now) {
      return entry.value;
    }

    if (!forceRefresh && inflight) {
      return inflight;
    }

    inflight = Promise.resolve()
      .then(() => fetcher())
      .then((value) => {
        entry = { value, expiresAt: Date.now() + ttlMs };
        return value;
      })
      .finally(() => {
        inflight = null;
      });

    return inflight;
  }

  function invalidate() {
    entry = null;
  }

  return { get, invalidate };
}
