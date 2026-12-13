// Demo admin store, shared by the registry page and /admin.
// There is no database: the family's edits live in this browser's
// localStorage only, so every visitor gets a private copy of the list.
// On the registry page this script answers GET /api/family/gifts from that
// copy (when one exists) and notes each demo reservation, so changes made in
// /admin show up in the list for this visitor and nobody else.
// Loaded as a classic script before the app, so it is in place before the
// app's first fetch. It never touches the DOM.
(() => {
  const STATE_KEY = 'para-emilia-demo:catalog:v1';
  const LOG_KEY = 'para-emilia-demo:reservations:v1';
  const realFetch = window.fetch.bind(window);

  const load = (key, fallback) => {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  };
  // Throws on a full storage (QuotaExceededError): callers show the error.
  const save = (key, value) => localStorage.setItem(key, JSON.stringify(value));

  const readState = () => {
    const state = load(STATE_KEY, null);
    return state && Array.isArray(state.gifts) ? state : null;
  };
  const writeState = (state) => save(STATE_KEY, { ...state, updatedAt: Date.now() });
  const readLog = () => load(LOG_KEY, []);
  const writeLog = (log) => save(LOG_KEY, log.slice(-100));

  const TAKEN = new Set(['reserved', 'purchased']);
  const rank = (g) => (g.status === 'published' ? 0 : g.status === 'pending_reservation' ? 1 : 2);

  // What the registry sees: hidden gifts left out, available first (stable),
  // and the progress bar recomputed, as the Worker does for the snapshot.
  function publicView(state) {
    const gifts = state.gifts
      .filter((g) => g.status !== 'hidden')
      .map((g, i) => [g, i])
      .sort((a, b) => rank(a[0]) - rank(b[0]) || a[1] - b[1])
      .map(([g]) => g);
    const reserved = gifts.filter((g) => TAKEN.has(g.status)).length;
    const total = gifts.length;
    return { gifts, progress: { reserved, total, percent: total ? Math.round((reserved / total) * 100) : 0 } };
  }

  function requestInfo(input, init) {
    const url = new URL(typeof input === 'string' || input instanceof URL ? String(input) : input.url, location.href);
    const method = String((init && init.method) || (input instanceof Request ? input.method : 'GET')).toUpperCase();
    return { url, method };
  }

  window.fetch = async function demoFetch(input, init) {
    let info;
    try {
      info = requestInfo(input, init);
    } catch {
      return realFetch(input, init);
    }
    if (info.url.origin !== location.origin) return realFetch(input, init);

    if (info.url.pathname === '/api/family/gifts' && info.method === 'GET') {
      const state = readState();
      if (state) {
        return new Response(JSON.stringify(publicView(state)), {
          headers: { 'content-type': 'application/json', 'cache-control': 'no-store' },
        });
      }
    }

    if (info.url.pathname === '/api/reservation-requests' && info.method === 'POST') {
      const res = await realFetch(input, init);
      if (res.ok) {
        try {
          const body = JSON.parse((init && init.body) || '{}');
          const id = Number(body.giftId);
          const state = readState();
          const gift = state && state.gifts.find((g) => g.id === id);
          if (gift) {
            gift.status = 'reserved';
            writeState(state);
          }
          const log = readLog();
          log.push({
            giftId: id,
            giftName: gift ? gift.displayName || gift.name : null,
            requesterName: String(body.requesterName || '').slice(0, 120),
            participantCount: Number(body.participantCount) || 1,
            collaboratorNames: Array.isArray(body.collaboratorNames) ? body.collaboratorNames.map(String).slice(0, 5) : [],
            selectedOption: body.selectedOption ? String(body.selectedOption) : '',
            at: Date.now(),
          });
          writeLog(log);
        } catch {
          // The reservation itself already succeeded; the log is a nicety.
        }
      }
      return res;
    }

    return realFetch(input, init);
  };

  window.ParaEmiliaDemo = {
    readState,
    writeState,
    readLog,
    writeLog,
    publicView,
    realFetch,
    clear() {
      localStorage.removeItem(STATE_KEY);
      localStorage.removeItem(LOG_KEY);
    },
  };
})();
