// Polish layer over the original registry app (plan rounds 1 to 4).
// The compiled app is untouched: this script only adds attributes, a row of
// category chips and a demo note around what the app renders.

const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const CAT_ORDER = ['Paseo', 'Cuidado', 'Dormitorio', 'Textil', 'Ropa', 'Otros'];
let categories = new Map(); // gift id -> category
let activeCat = 'all';
let chips = null;

/* ---------- Gift data for categories ---------- */
fetch('/api/family/gifts', { cache: 'no-store' })
  .then((r) => (r.ok ? r.json() : { gifts: [] }))
  .then((data) => {
    categories = new Map((data.gifts || []).map((g) => [String(g.id), g.category || 'Otros']));
    schedule();
  })
  .catch(() => {});

const giftId = (card) => (card.getAttribute('aria-labelledby') || '').replace('gift-', '');

/* ---------- Category chips ---------- */
function buildChips(filters) {
  chips = document.createElement('div');
  chips.className = 'gift-filters gift-cats';
  chips.setAttribute('role', 'group');
  chips.setAttribute('aria-label', 'Filtrar por categoría');
  chips.addEventListener('click', (e) => {
    const toggle = e.target.closest('.avail-toggle');
    if (toggle) {
      // Drive the app's own status buttons (hidden), so its logic stays in charge.
      const [all, avail] = statusButtons();
      (isAvailOnly() ? all : avail)?.click();
      requestAnimationFrame(() => { schedule(); keepGridInView(); });
      return;
    }
    const btn = e.target.closest('button[data-cat]');
    if (!btn || btn.disabled) return;
    activeCat = btn.dataset.cat;
    applyCategory();
    keepGridInView();
  });
  filters.after(chips);
}

const statusButtons = () => [...document.querySelectorAll('.gift-filters:not(.gift-cats) button')];
const isAvailOnly = () => statusButtons()[1]?.getAttribute('aria-pressed') === 'true';

function renderChips(cards) {
  const counts = new Map();
  for (const card of cards) {
    const cat = categories.get(giftId(card));
    if (cat) counts.set(cat, (counts.get(cat) || 0) + 1);
  }
  const cats = [...new Set(categories.values())].sort(
    (a, b) => (CAT_ORDER.indexOf(a) + 1 || 99) - (CAT_ORDER.indexOf(b) + 1 || 99),
  );
  const items = [['all', 'Todas', cards.length], ...cats.map((c) => [c, c, counts.get(c) || 0])];
  const availCount = statusButtons()[1]?.querySelector('span')?.textContent || '';
  const html = `<button type="button" class="avail-toggle" aria-pressed="${isAvailOnly()}"><i aria-hidden="true"></i>Solo disponibles <span>${availCount}</span></button><span class="cat-sep" aria-hidden="true"></span>` + items
    .map(
      ([key, label, n]) =>
        `<button type="button" data-cat="${key}" aria-pressed="${key === activeCat}"${n || key === 'all' ? '' : ' disabled'}>${label} <span>${n}</span></button>`,
    )
    .join('');
  // Rebuild when the counts change, or if the buttons were ever cleared
  // (seen on staging after hydration); they come back on the next render.
  if (chips.dataset.html !== html || chips.childElementCount !== items.length + 2) {
    chips.innerHTML = html;
    chips.dataset.html = html;
  }
}

function applyCategory() {
  const grid = document.querySelector('.gift-grid');
  const cards = grid ? [...grid.querySelectorAll('.gift-card')] : [];
  if (chips && categories.size) renderChips(cards);
  let shown = 0;
  for (const card of cards) {
    const hide = activeCat !== 'all' && categories.get(giftId(card)) !== activeCat;
    if (hide) card.setAttribute('data-cat-hidden', '');
    else {
      card.removeAttribute('data-cat-hidden');
      shown += 1;
    }
  }
  let empty = document.querySelector('.gift-cats-empty');
  if (grid && cards.length && !shown) {
    if (!empty) {
      empty = document.createElement('p');
      empty.className = 'gift-cats-empty';
      empty.setAttribute('role', 'status');
      grid.before(empty);
    }
    empty.textContent = 'No hay regalos de esta categoría con este filtro.';
  } else {
    empty?.remove();
  }
}

function keepGridInView() {
  // Bring the top of the list back under the sticky bar after a filter change.
  const anchor = chips?.previousElementSibling?.dataset.stickySentinel ? chips.previousElementSibling : chips;
  if (!anchor) return;
  const top = anchor.getBoundingClientRect().top;
  if (top < 0) window.scrollTo({ top: Math.max(0, window.scrollY + top - 4), behavior: reduceMotion ? 'auto' : 'smooth' });
}

/* ---------- Galleries: keyboard reachable, unique labels ---------- */
function labelGalleries() {
  const seen = new Map();
  document.querySelectorAll('.gift-card').forEach((card) => {
    const name = card.querySelector('h3')?.textContent.trim() || 'regalo';
    const n = (seen.get(name) || 0) + 1;
    seen.set(name, n);
    const label = n > 1 ? `Fotos de ${name} (${n})` : `Fotos de ${name}`;
    const gallery = card.querySelector('.media-gallery');
    const track = card.querySelector('.gallery-track');
    if (gallery && gallery.getAttribute('aria-label') !== label) gallery.setAttribute('aria-label', label);
    if (track && track.scrollWidth > track.clientWidth + 2 && !track.hasAttribute('tabindex')) {
      track.setAttribute('tabindex', '0');
      track.setAttribute('role', 'group');
      track.setAttribute('aria-label', `${label}. Usa las flechas para ver más.`);
    }
  });
}

/* ---------- Cards settle in as they scroll into view ---------- */
const io =
  !reduceMotion && 'IntersectionObserver' in window
    ? new IntersectionObserver(
        (entries) => {
          let i = 0;
          for (const e of entries) {
            if (!e.isIntersecting) continue;
            e.target.style.setProperty('--i', String(i++ % 4));
            e.target.dataset.reveal = 'in';
            io.unobserve(e.target);
          }
        },
        { rootMargin: '0px 0px -6% 0px', threshold: 0.08 },
      )
    : null;
function watchCards() {
  if (!io) return;
  document.querySelectorAll('.gift-card:not([data-reveal])').forEach((card) => {
    const r = card.getBoundingClientRect();
    if (r.top < innerHeight && r.bottom > 0) {
      card.dataset.reveal = 'in';
      return;
    }
    card.dataset.reveal = 'wait';
    io.observe(card);
  });
}

/* ---------- Progress baby hops when the bar moves ---------- */
let lastProgress = null;
function watchProgress() {
  const track = document.querySelector('.gift-progress-track');
  const baby = document.querySelector('.gift-progress-baby');
  if (!track || !baby) return;
  const now = track.getAttribute('aria-valuenow') || track.textContent;
  // The idle glint runs only along the filled part of the road.
  track.style.setProperty('--gp', String(Math.max(10, Number(track.getAttribute('aria-valuenow')) || 0)));
  if (lastProgress !== null && now !== lastProgress && !reduceMotion) {
    baby.removeAttribute('data-hop');
    void baby.offsetWidth;
    baby.setAttribute('data-hop', '');
    setTimeout(() => baby.removeAttribute('data-hop'), 800);
  }
  lastProgress = now;
}

/* ---------- Demo note on the reservation sheet ---------- */
function noteSheet() {
  const footer = document.querySelector('.reservation-sheet .sheet-footer');
  if (!footer || footer.querySelector('.demo-note')) return;
  const p = document.createElement('p');
  p.className = 'demo-note';
  p.innerHTML = '<b>Demo</b><span>Nadie recibe un aviso: la reserva solo queda en este navegador.</span>';
  footer.append(p);
}

/* ---------- Sticky filter shadow ---------- */
function watchSticky() {
  const filters = chips;
  if (!filters || filters.dataset.sticky) return;
  filters.dataset.sticky = 'true';
  const sentinel = document.createElement('span');
  sentinel.setAttribute('aria-hidden', 'true');
  sentinel.dataset.stickySentinel = 'true';
  sentinel.style.cssText = 'display:block;height:1px;margin-bottom:-1px';
  filters.before(sentinel);
  new IntersectionObserver(([e]) => filters.classList.toggle('is-stuck', !e.isIntersecting && e.boundingClientRect.top < 0)).observe(sentinel);
  filters.addEventListener('click', (e) => {
    if (e.target.closest('button')) requestAnimationFrame(keepGridInView);
  });
}

/* ---------- Run after each render ---------- */
let queued = false;
function schedule() {
  if (queued) return;
  queued = true;
  requestAnimationFrame(() => {
    queued = false;
    // Touch nothing until the app has hydrated and loaded the gifts, so React
    // never finds a node it did not render.
    if (!document.querySelector('.gift-grid .gift-card')) return;
    const filters = document.querySelector('.gift-filters:not(.gift-cats)');
    if (filters && !chips?.isConnected && categories.size) buildChips(filters);
    // Accessible name for the banner title (drawn in CSS); attribute only, after hydration.
    const title = document.getElementById('welcome-title');
    if (title && !title.hasAttribute('aria-label')) title.setAttribute('aria-label', 'Lista de regalos para Emilia');
    watchSticky();
    applyCategory();
    labelGalleries();
    watchCards();
    watchProgress();
    noteSheet();
  });
}
new MutationObserver(schedule).observe(document.body, {
  childList: true,
  subtree: true,
  attributes: true,
  attributeFilter: ['aria-valuenow', 'class'],
});
schedule();
