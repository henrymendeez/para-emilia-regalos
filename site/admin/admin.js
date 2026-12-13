// Demo of the family's admin page for the "Para Emilia" registry.
// The original had a private backend; this copy has no database. A fake
// login lets anyone in, and every change is saved in this browser only
// (see /demo/store.js), so the registry shows it to this visitor and no one
// else. Styling reuses the original app's own admin classes.

const D = window.ParaEmiliaDemo;
const app = document.getElementById('app');
const logoutBtn = document.getElementById('logout');
const SESSION_KEY = 'para-emilia-demo:session';

const TYPES = [
  ['individual', 'Individual'],
  ['options', 'Con opciones'],
  ['pack', 'Pack'],
];
const STATUSES = [
  ['published', 'Disponible'],
  ['reserved', 'Reservado'],
  ['purchased', 'Comprado'],
  ['hidden', 'Oculto'],
];
const PRIORITIES = ['Esencial', 'Bonito'];
const BASE_CATEGORIES = ['Paseo', 'Cuidado', 'Dormitorio', 'Textil', 'Ropa', 'Otros'];

let state = null;
let tab = 'gifts';
let query = '';
let statusFilter = 'all';
let flashTimer = null;

/* ---------- Small DOM helpers ---------- */
function h(tag, props, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'value') el.value = v;
    else if (v === true) el.setAttribute(k, '');
    else el.setAttribute(k, v);
  }
  for (const kid of kids.flat(Infinity)) {
    if (kid == null || kid === false) continue;
    el.append(kid instanceof Node ? kid : String(kid));
  }
  return el;
}

const ICONS = {
  plus: '<path d="M5 12h14"/><path d="M12 5v14"/>',
  x: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
  pencil: '<path d="M21.17 6.81a1 1 0 0 0-3.99-3.99L3.84 16.17a2 2 0 0 0-.5.83l-1.32 4.35a.5.5 0 0 0 .62.62l4.35-1.32a2 2 0 0 0 .83-.5z"/><path d="m15 5 4 4"/>',
  shield: '<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/><path d="m9 12 2 2 4-4"/>',
  gift: '<rect x="3" y="8" width="18" height="4" rx="1"/><path d="M12 8v13"/><path d="M19 12v7a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-7"/><path d="M7.5 8a2.5 2.5 0 0 1 0-5A4.8 8 0 0 1 12 8a4.8 8 0 0 1 4.5-5 2.5 2.5 0 0 1 0 5"/>',
  package: '<path d="M11 21.73a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73z"/><path d="M12 22V12"/><path d="m3.3 7 7.703 4.734a2 2 0 0 0 1.994 0L20.7 7"/>',
  mail: '<rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/>',
  upload: '<path d="M12 3v12"/><path d="m17 8-5-5-5 5"/><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>',
  star: '<path d="M11.525 2.295a.53.53 0 0 1 .95 0l2.31 4.679a2.12 2.12 0 0 0 1.595 1.16l5.166.756a.53.53 0 0 1 .294.904l-3.736 3.638a2.12 2.12 0 0 0-.611 1.878l.882 5.14a.53.53 0 0 1-.771.56l-4.618-2.428a2.12 2.12 0 0 0-1.973 0L6.396 21.01a.53.53 0 0 1-.77-.56l.881-5.139a2.12 2.12 0 0 0-.611-1.879L2.16 9.795a.53.53 0 0 1 .294-.906l5.165-.755a2.12 2.12 0 0 0 1.597-1.16z"/>',
  arrowLeft: '<path d="m12 19-7-7 7-7"/><path d="M19 12H5"/>',
};
function icon(name, size = 17) {
  const span = document.createElement('span');
  span.className = 'admin-icon';
  span.setAttribute('aria-hidden', 'true');
  span.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${ICONS[name]}</svg>`;
  return span;
}
const baby = () => document.getElementById('baby').content.firstElementChild.cloneNode(true);

function thumb(src, emoji, cls = 'admin-thumb') {
  const box = h('span', { class: cls }, h('span', { class: 'admin-thumb-emoji', 'aria-hidden': 'true' }, emoji || '🎁'));
  if (src) {
    const img = h('img', { src, alt: '', loading: 'lazy', decoding: 'async' });
    img.addEventListener('error', () => img.remove());
    box.append(img);
  }
  return box;
}

/* ---------- Prices (same parsing rules as the original catalogue) ---------- */
function parsePrice(text) {
  const t = String(text || '').replace(/[^0-9,.]/g, '');
  if (!t || !/\d/.test(t)) return null;
  const lc = t.lastIndexOf(','), ld = t.lastIndexOf('.');
  const sep = lc > ld ? ',' : ld > lc ? '.' : '';
  let out = t;
  if (sep) {
    const parts = t.split(sep), n = parts.length - 1, other = sep === ',' ? '.' : ',';
    if (t.includes(other)) {
      const i = t.lastIndexOf(sep);
      out = `${t.slice(0, i).replace(/[,.]/g, '')}.${t.slice(i + 1).replace(/[,.]/g, '')}`;
    } else if (n > 0 && parts.slice(1).every((p) => p.length === 3)) out = t.replace(/[,.]/g, '');
    else if (n > 1) {
      const i = t.lastIndexOf(sep);
      out = `${t.slice(0, i).replace(/[,.]/g, '')}.${t.slice(i + 1)}`;
    } else out = t.replace(sep, '.');
  }
  const num = Number(out);
  return Number.isFinite(num) && num > 0 ? num : null;
}
const money = (n) => `S/ ${Number.isInteger(n) ? n : n.toFixed(2)}`;
function packTotal(items) {
  const prices = items.map((i) => parsePrice(i.price));
  if (!prices.length || prices.some((p) => p === null)) return null;
  return Math.round(prices.reduce((a, b) => a + b, 0) * 100) / 100;
}
const packTitle = (items) => items.map((i) => i.name.trim()).filter(Boolean).join(' + ');

/* ---------- Images: uploads are shrunk so they fit in browser storage ---------- */
function fileToDataUrl(file, max = 900) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
      const w = Math.max(1, Math.round(img.naturalWidth * scale));
      const hgt = Math.max(1, Math.round(img.naturalHeight * scale));
      const canvas = Object.assign(document.createElement('canvas'), { width: w, height: hgt });
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, w, hgt);
      ctx.drawImage(img, 0, 0, w, hgt);
      URL.revokeObjectURL(url);
      resolve(canvas.toDataURL('image/jpeg', 0.82));
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('No pudimos leer esa imagen.'));
    };
    img.src = url;
  });
}

/* ---------- State ---------- */
const session = () => {
  try {
    return JSON.parse(localStorage.getItem(SESSION_KEY));
  } catch {
    return null;
  }
};

async function ensureState() {
  state = D.readState();
  if (state) return;
  // First visit: start from the same list the registry shows this visitor.
  const res = await D.realFetch('/api/family/gifts', { cache: 'no-store' });
  if (!res.ok) throw new Error('No pudimos cargar la lista.');
  const data = await res.json();
  state = { gifts: [...data.gifts].sort((a, b) => a.id - b.id), seededAt: Date.now() };
  persist();
}

function persist() {
  try {
    D.writeState(state);
    return true;
  } catch {
    flash('El navegador ya no tiene espacio para esta demo. Usa una imagen más liviana o un enlace.', true);
    return false;
  }
}

function flash(text, isError = false) {
  const slot = document.getElementById('flash');
  if (!slot) return;
  clearTimeout(flashTimer);
  slot.replaceChildren(h('p', { class: `admin-message${isError ? ' error' : ''}`, role: isError ? 'alert' : 'status' }, text));
  flashTimer = setTimeout(() => slot.replaceChildren(), isError ? 7000 : 3500);
}

const giftName = (g) => g.displayName || g.name || 'Regalo sin nombre';
const statusLabel = (s) => (STATUSES.find(([k]) => k === s) || [s, s])[1];

/* ---------- Login (any input gets in) ---------- */
function renderLogin() {
  logoutBtn.hidden = true;
  const nameInput = h('input', { name: 'name', autocomplete: 'username', placeholder: 'Fátima' });
  const form = h(
    'form',
    {
      class: 'admin-login-form',
      onsubmit: (e) => {
        e.preventDefault();
        const name = nameInput.value.trim().split('@')[0] || 'familia';
        localStorage.setItem(SESSION_KEY, JSON.stringify({ name, at: Date.now() }));
        start();
      },
    },
    h('label', { class: 'form-field' }, 'Nombre o correo', nameInput),
    h('label', { class: 'form-field' }, 'Contraseña', h('input', { name: 'password', type: 'password', autocomplete: 'current-password', placeholder: '••••••••' })),
    h('button', { class: 'primary-button', type: 'submit' }, 'Entrar'),
  );
  app.replaceChildren(
    h(
      'div',
      { class: 'story-state admin-login' },
      baby(),
      h('p', { class: 'eyebrow' }, 'ACCESO FAMILIA'),
      h('h1', { class: 'display-font' }, 'La lista de Emilia'),
      h('p', { class: 'story-state-copy' }, 'Entra para agregar regalos, armar packs, cambiar precios y ver las reservas.'),
      form,
      h('p', { class: 'helper-text admin-demo-note' }, 'Demo: cualquier nombre y contraseña te dejan entrar. Lo que cambies se guarda solo en este navegador.'),
    ),
  );
  nameInput.focus();
}

/* ---------- Admin shell ---------- */
function renderAdmin() {
  logoutBtn.hidden = false;
  const name = (session() || {}).name || 'familia';
  const gifts = state.gifts;
  const available = gifts.filter((g) => g.status === 'published').length;
  const taken = gifts.filter((g) => g.status === 'reserved' || g.status === 'purchased').length;
  const packs = gifts.filter((g) => g.productType === 'pack').length;

  const tabs = [
    ['gifts', 'Regalos', 'gift', gifts.length],
    ['packs', 'Packs', 'package', packs],
    ['reservations', 'Reservas', 'mail', taken],
  ];
  const tabList = h(
    'div',
    { class: 'admin-tab-list', role: 'tablist', 'aria-label': 'Secciones', 'data-slot': 'tabs-list' },
    tabs.map(([key, label, ic, count]) =>
      h(
        'button',
        {
          type: 'button',
          role: 'tab',
          id: `tab-${key}`,
          'data-slot': 'tabs-trigger',
          'data-state': tab === key ? 'active' : 'inactive',
          'aria-selected': String(tab === key),
          'aria-controls': 'tab-panel',
          tabindex: tab === key ? '0' : '-1',
          onclick: () => {
            tab = key;
            renderAdmin();
            document.getElementById(`tab-${key}`).focus();
          },
        },
        icon(ic, 16),
        label,
        h('span', { class: 'admin-tab-count' }, count),
      ),
    ),
  );
  tabList.addEventListener('keydown', (e) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    const i = tabs.findIndex(([k]) => k === tab);
    tab = tabs[(i + (e.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length][0];
    renderAdmin();
    document.getElementById(`tab-${tab}`).focus();
  });

  const panel = h('div', { role: 'tabpanel', id: 'tab-panel', 'data-slot': 'tabs-content', 'aria-labelledby': `tab-${tab}` });
  if (tab === 'gifts') panel.append(...giftsPanel());
  else if (tab === 'packs') panel.append(...packsPanel());
  else panel.append(...reservationsPanel());

  app.replaceChildren(
    h(
      'div',
      { class: 'admin-page' },
      h(
        'section',
        { class: 'admin-welcome' },
        h(
          'div',
          null,
          h('p', { class: 'eyebrow' }, 'PANEL FAMILIAR'),
          h('h1', null, `Hola, ${name}`),
          h('p', null, `${available} disponibles · ${taken} reservados · ${packs} packs`),
        ),
        baby(),
      ),
      h(
        'div',
        { class: 'admin-demo-bar' },
        h('p', null, h('strong', null, 'Modo demo. '), 'Tus cambios aparecen en la lista solo en este navegador. Nadie más los ve y no se envía ningún correo.'),
        resetButton(),
      ),
      h('div', { id: 'flash' }),
      tabList,
      panel,
      h('p', { class: 'admin-privacy' }, icon('shield', 15), 'Sin base de datos: todo vive en tu navegador. Puedes volver al estado original cuando quieras.'),
    ),
  );
}

function resetButton() {
  let armed = false;
  const btn = h('button', { type: 'button', class: 'secondary-button' }, 'Restablecer demo');
  btn.addEventListener('click', async () => {
    if (!armed) {
      armed = true;
      btn.textContent = '¿Borrar mis cambios?';
      setTimeout(() => {
        armed = false;
        btn.textContent = 'Restablecer demo';
      }, 4000);
      return;
    }
    D.clear();
    await D.realFetch('/api/demo/reset', { method: 'POST' }).catch(() => {});
    await ensureState();
    renderAdmin();
    flash('Listo: la lista volvió a su estado original.');
  });
  return btn;
}

/* ---------- Gifts tab ---------- */
function statusSelect(gift) {
  return h(
    'select',
    {
      class: `admin-status is-${gift.status}`,
      'aria-label': `Estado de ${giftName(gift)}`,
      onchange: (e) => {
        gift.status = e.target.value;
        e.target.className = `admin-status is-${gift.status}`;
        if (persist()) flash(`“${giftName(gift)}” ahora está ${statusLabel(gift.status).toLowerCase()}.`);
      },
    },
    STATUSES.map(([k, label]) => h('option', { value: k, selected: gift.status === k }, label)),
  );
}

function giftRow(gift) {
  const type = gift.productType === 'pack' ? 'Pack' : gift.productType === 'options' ? 'Con opciones' : null;
  return h(
    'li',
    null,
    h(
      'article',
      { class: `admin-row${gift.status === 'hidden' ? ' is-hidden' : ''}` },
      thumb(gift.image || gift.gallery?.[0], gift.emoji),
      h(
        'div',
        { class: 'admin-row-info' },
        h('h3', null, giftName(gift)),
        h(
          'p',
          null,
          h('strong', null, gift.price || 'Sin precio'),
          ` · ${gift.category || 'Otros'} · ${gift.priority || 'Bonito'}`,
          type && h('span', { class: 'admin-chip' }, type),
        ),
      ),
      h(
        'div',
        { class: 'admin-row-actions' },
        statusSelect(gift),
        h('button', { type: 'button', class: 'secondary-button', onclick: () => openEditor(gift), 'aria-label': `Editar ${giftName(gift)}` }, icon('pencil', 15), 'Editar'),
      ),
    ),
  );
}

function giftsPanel() {
  const list = h('ul', { class: 'admin-list' });
  const fill = () => {
    const q = query.trim().toLowerCase();
    const rows = state.gifts.filter(
      (g) =>
        (statusFilter === 'all' || g.status === statusFilter || (statusFilter === 'reserved' && g.status === 'purchased')) &&
        (!q || `${giftName(g)} ${g.category} ${g.detail}`.toLowerCase().includes(q)),
    );
    list.replaceChildren(...(rows.length ? rows.map(giftRow) : [h('li', { class: 'admin-empty' }, 'No hay regalos que coincidan.')]));
  };
  fill();
  return [
    h(
      'div',
      { class: 'admin-section-heading' },
      h('h2', null, 'Regalos'),
      h('p', null, 'Agrega regalos, cambia precios, enlaces e imágenes. Lo que guardes aparece al instante en la lista.'),
    ),
    h(
      'div',
      { class: 'admin-toolbar' },
      h('label', { class: 'admin-search' }, h('span', { class: 'sr-only' }, 'Buscar regalo'), h('input', { type: 'search', placeholder: 'Buscar regalo', value: query, oninput: (e) => ((query = e.target.value), fill()) })),
      h(
        'label',
        { class: 'admin-filter' },
        h('span', { class: 'sr-only' }, 'Filtrar por estado'),
        h(
          'select',
          { onchange: (e) => ((statusFilter = e.target.value), fill()) },
          [['all', 'Todos'], ['published', 'Disponibles'], ['reserved', 'Reservados'], ['hidden', 'Ocultos']].map(([k, l]) => h('option', { value: k, selected: statusFilter === k }, l)),
        ),
      ),
      h('button', { type: 'button', class: 'primary-button', onclick: () => openEditor(null, 'individual') }, icon('plus', 16), 'Nuevo regalo'),
    ),
    list,
  ];
}

/* ---------- Packs tab ---------- */
function packsPanel() {
  const packs = state.gifts.filter((g) => g.productType === 'pack');
  return [
    h(
      'div',
      { class: 'admin-section-heading' },
      h('h2', null, 'Packs'),
      h('p', null, 'Junta varios productos en un solo regalo. El título y el total se calculan solos.'),
    ),
    h('div', { class: 'admin-toolbar' }, h('button', { type: 'button', class: 'primary-button', onclick: () => openEditor(null, 'pack') }, icon('plus', 16), 'Nuevo pack')),
    packs.length
      ? h(
          'ul',
          { class: 'admin-pack-grid' },
          packs.map((p) =>
            h(
              'li',
              null,
              h(
                'article',
                { class: `admin-pack${p.status === 'hidden' ? ' is-hidden' : ''}` },
                h('div', { class: 'admin-pack-thumbs' }, p.packItems.slice(0, 4).map((i) => thumb(i.image, p.emoji))),
                h('h3', null, giftName(p)),
                h('p', null, h('strong', null, p.price), ` · ${p.packItems.length} productos`),
                h('div', { class: 'admin-row-actions' }, statusSelect(p), h('button', { type: 'button', class: 'secondary-button', onclick: () => openEditor(p), 'aria-label': `Editar ${giftName(p)}` }, icon('pencil', 15), 'Editar')),
              ),
            ),
          ),
        )
      : h('p', { class: 'admin-empty' }, 'Aún no hay packs. Crea el primero.'),
  ];
}

/* ---------- Reservations tab ---------- */
function release(gift) {
  gift.status = 'published';
  if (persist()) {
    flash(`“${giftName(gift)}” vuelve a estar disponible.`);
    renderAdmin();
  }
}

function reservationsPanel() {
  const log = D.readLog().slice().reverse();
  const fmt = new Intl.DateTimeFormat('es-PE', { dateStyle: 'medium', timeStyle: 'short' });
  const taken = state.gifts.filter((g) => g.status === 'reserved' || g.status === 'purchased');
  return [
    h(
      'div',
      { class: 'admin-section-heading' },
      h('h2', null, 'Reservas'),
      h('p', null, 'Cada reserva hecha en la lista llega aquí. En la versión real también llegaba un correo a Fátima y Henry; en la demo el aviso se simula.'),
    ),
    log.length
      ? h(
          'ul',
          { class: 'admin-list' },
          log.map((r) => {
            const gift = state.gifts.find((g) => g.id === r.giftId);
            const people = [r.requesterName, ...(r.collaboratorNames || [])].filter(Boolean);
            return h(
              'li',
              null,
              h(
                'article',
                { class: 'admin-row admin-reservation' },
                thumb(gift?.image, gift?.emoji),
                h(
                  'div',
                  { class: 'admin-row-info' },
                  h('h3', null, gift ? giftName(gift) : r.giftName || 'Regalo eliminado'),
                  h('p', null, h('strong', null, people.join(', ') || 'Sin nombre'), r.participantCount > 1 ? ` · entre ${r.participantCount} personas` : '', r.selectedOption ? ` · ${r.selectedOption}` : ''),
                  h('p', { class: 'admin-notice' }, icon('mail', 14), `${fmt.format(r.at)} · Aviso por correo: simulado (demo)`),
                ),
                gift && (gift.status === 'reserved' || gift.status === 'purchased')
                  ? h('div', { class: 'admin-row-actions' }, h('button', { type: 'button', class: 'secondary-button', onclick: () => release(gift) }, 'Liberar regalo'))
                  : h('div', { class: 'admin-row-actions' }, h('span', { class: 'admin-chip' }, 'Liberado')),
              ),
            );
          }),
        )
      : h('p', { class: 'admin-empty' }, 'Todavía no hiciste ninguna reserva de prueba. Abre la lista, reserva un regalo y vuelve: aparecerá aquí.'),
    h('div', { class: 'admin-section-heading admin-subheading' }, h('h2', null, `Reservados en la lista (${taken.length})`), h('p', null, 'Libera un regalo para que vuelva a estar disponible.')),
    taken.length
      ? h(
          'ul',
          { class: 'admin-list' },
          taken.map((g) =>
            h(
              'li',
              null,
              h(
                'article',
                { class: 'admin-row' },
                thumb(g.image, g.emoji),
                h('div', { class: 'admin-row-info' }, h('h3', null, giftName(g)), h('p', null, h('strong', null, g.price), ` · ${statusLabel(g.status)}`)),
                h('div', { class: 'admin-row-actions' }, h('button', { type: 'button', class: 'secondary-button', onclick: () => release(g) }, 'Liberar regalo')),
              ),
            ),
          ),
        )
      : h('p', { class: 'admin-empty' }, 'No hay regalos reservados.'),
  ];
}

/* ---------- Editor ---------- */
const blank = (type) => ({
  id: null,
  name: '',
  displayName: '',
  detail: '',
  price: '',
  priority: 'Bonito',
  category: 'Otros',
  emoji: type === 'pack' ? '🎁' : '🎀',
  size: '',
  status: 'published',
  image: '',
  gallery: [],
  links: [],
  reasons: [],
  options: [],
  productType: type,
  packTitleMode: 'auto',
  packItems: [],
});

let dialog = null;
function openEditor(gift, type) {
  const draft = structuredClone(gift || blank(type));
  draft.gallery = draft.gallery?.length ? draft.gallery : draft.image ? [draft.image] : [];
  if (draft.productType === 'pack' && !draft.packItems.length) draft.packItems.push({ name: '', price: '', size: '', image: '', storeUrl: '' });
  if (draft.productType === 'options' && !draft.options.length) draft.options.push({ label: '', price: '', image: '', url: '' }, { label: '', price: '', image: '', url: '' });

  dialog?.remove();
  dialog = h('dialog', { class: 'admin-dialog admin-page', 'aria-labelledby': 'editor-title' });
  dialog.addEventListener('close', () => dialog.remove());
  dialog.addEventListener('click', (e) => {
    if (e.target === dialog) dialog.close();
  });
  document.body.append(dialog);
  renderEditor(draft, gift);
  dialog.showModal();
  dialog.querySelector('input[name="name"]:not([disabled]), input')?.focus();
}

function field(label, input, hint) {
  return h('label', { class: 'form-field' }, label, input, hint && h('span', { class: 'helper-text' }, hint));
}
const bind = (obj, key, { multiline, onupdate, ...attrs } = {}) =>
  h(multiline ? 'textarea' : 'input', { ...attrs, value: obj[key] ?? '', oninput: (e) => ((obj[key] = e.target.value), onupdate?.()) });

function imagePicker(onAdd, label = 'Agregar imagen') {
  const url = h('input', { type: 'url', placeholder: 'https://… enlace de la imagen', 'aria-label': 'Enlace de la imagen' });
  const file = h('input', { type: 'file', accept: 'image/*', class: 'sr-only' });
  file.addEventListener('change', async () => {
    const f = file.files?.[0];
    if (!f) return;
    try {
      onAdd(await fileToDataUrl(f));
    } catch (err) {
      flash(err.message, true);
    }
  });
  return h(
    'div',
    { class: 'admin-image-picker' },
    url,
    h('button', { type: 'button', class: 'secondary-button', onclick: () => url.value.trim() && onAdd(url.value.trim()) }, label),
    h('label', { class: 'secondary-button admin-upload' }, icon('upload', 15), 'Subir foto', file),
  );
}

function renderEditor(draft, original) {
  const rerender = () => {
    const scroll = dialog.querySelector('.admin-dialog-body')?.scrollTop || 0;
    renderEditor(draft, original);
    dialog.querySelector('.admin-dialog-body').scrollTop = scroll;
  };
  const isPack = draft.productType === 'pack';
  const isOptions = draft.productType === 'options';
  const error = h('p', { class: 'form-error', role: 'alert', hidden: true });

  // Pack title and total update as items are typed.
  const autoTitle = h('input', { disabled: true, 'aria-label': 'Título automático' });
  const autoTotal = h('output', { class: 'admin-total' });
  const updatePack = () => {
    if (!isPack) return;
    autoTitle.value = packTitle(draft.packItems) || 'Se arma con los nombres de los productos';
    const t = packTotal(draft.packItems);
    autoTotal.textContent = t === null ? 'Completa los precios para ver el total' : money(t);
  };

  const categories = [...new Set([...BASE_CATEGORIES, ...state.gifts.map((g) => g.category).filter(Boolean)])];

  const typePicker = h(
    'fieldset',
    { class: 'reserve-type' },
    h('legend', null, 'Tipo de regalo'),
    h(
      'div',
      null,
      TYPES.map(([k, label]) =>
        h(
          'label',
          { class: draft.productType === k ? 'active' : '' },
          h('input', {
            type: 'radio',
            name: 'productType',
            value: k,
            checked: draft.productType === k,
            onchange: () => {
              draft.productType = k;
              if (k === 'pack' && !draft.packItems.length) draft.packItems.push({ name: '', price: '', size: '', image: '', storeUrl: '' });
              if (k === 'options' && !draft.options.length) draft.options.push({ label: '', price: '', image: '', url: '' }, { label: '', price: '', image: '', url: '' });
              rerender();
            },
          }),
          label,
        ),
      ),
    ),
  );

  const nameField = isPack
    ? h(
        'div',
        { class: 'admin-span' },
        h(
          'label',
          { class: 'admin-check' },
          h('input', {
            type: 'checkbox',
            checked: draft.packTitleMode !== 'custom',
            onchange: (e) => {
              draft.packTitleMode = e.target.checked ? 'auto' : 'custom';
              if (!e.target.checked && !draft.name) draft.name = packTitle(draft.packItems);
              rerender();
            },
          }),
          'Título automático con los nombres de los productos',
        ),
        draft.packTitleMode !== 'custom' ? field('Título', autoTitle) : field('Título', bind(draft, 'name', { name: 'name', maxlength: 140 })),
      )
    : h('div', { class: 'admin-span' }, field('Nombre', bind(draft, 'name', { name: 'name', maxlength: 140, placeholder: 'Ej.: Coche color beige' })));

  const basics = h(
    'fieldset',
    { class: 'admin-fieldset' },
    h('legend', { class: 'editor-legend' }, 'Datos del regalo'),
    h(
      'div',
      { class: 'admin-grid' },
      nameField,
      h('div', { class: 'admin-span' }, field('Descripción', bind(draft, 'detail', { multiline: true, rows: 2, maxlength: 400, placeholder: 'Una línea que ayude a elegir' }))),
      isPack
        ? field('Total del pack (suma de los productos)', autoTotal)
        : field('Precio', bind(draft, 'price', { name: 'price', inputmode: 'decimal', placeholder: isOptions ? 'S/ 379 o S/ 499' : 'S/ 120' }), isOptions ? 'Si lo dejas vacío, se arma con las opciones.' : null),
      field('Categoría', h('span', null, bind(draft, 'category', { list: 'categories', maxlength: 40 }), h('datalist', { id: 'categories' }, categories.map((c) => h('option', { value: c }))))),
      field('Prioridad', h('select', { onchange: (e) => (draft.priority = e.target.value) }, PRIORITIES.map((p) => h('option', { value: p, selected: draft.priority === p }, p)))),
      field('Estado', h('select', { onchange: (e) => (draft.status = e.target.value) }, STATUSES.map(([k, l]) => h('option', { value: k, selected: draft.status === k }, l)))),
      field('Emoji', bind(draft, 'emoji', { maxlength: 8 })),
      !isPack && field('Talla', bind(draft, 'size', { maxlength: 60, placeholder: 'Opcional' })),
    ),
  );

  const images = !isPack &&
    h(
      'fieldset',
      { class: 'admin-fieldset' },
      h('legend', { class: 'editor-legend' }, 'Imágenes'),
      h('p', { class: 'helper-text' }, 'La primera es la portada. Pega un enlace o sube una foto.'),
      h(
        'ul',
        { class: 'admin-gallery' },
        draft.gallery.map((src, i) =>
          h(
            'li',
            null,
            thumb(src, draft.emoji, 'admin-thumb admin-thumb-lg'),
            i === 0
              ? h('span', { class: 'admin-chip' }, icon('star', 12), 'Portada')
              : h('button', { type: 'button', class: 'admin-link-button', onclick: () => (draft.gallery.unshift(...draft.gallery.splice(i, 1)), rerender()) }, 'Usar de portada'),
            h('button', { type: 'button', class: 'icon-button', 'aria-label': `Quitar imagen ${i + 1}`, onclick: () => (draft.gallery.splice(i, 1), rerender()) }, icon('x', 15)),
          ),
        ),
      ),
      imagePicker((src) => (draft.gallery.push(src), rerender())),
    );

  const linkRows = !isPack &&
    h(
      'fieldset',
      { class: 'admin-fieldset' },
      h('legend', { class: 'editor-legend' }, 'Dónde comprarlo'),
      h(
        'div',
        { class: 'admin-repeat' },
        draft.links.map((l, i) =>
          h(
            'div',
            { class: 'admin-repeat-row' },
            field('Texto', bind(l, 'label', { placeholder: 'Ej.: Falabella' })),
            field('Enlace', bind(l, 'url', { type: 'url', placeholder: 'https://…' })),
            h('button', { type: 'button', class: 'icon-button', 'aria-label': `Quitar enlace ${i + 1}`, onclick: () => (draft.links.splice(i, 1), rerender()) }, icon('x', 15)),
          ),
        ),
      ),
      h('button', { type: 'button', class: 'secondary-button admin-add', onclick: () => (draft.links.push({ label: '', url: '' }), rerender()) }, icon('plus', 15), 'Agregar enlace'),
    );

  const reasonsText = { value: (draft.reasons || []).join('\n') };
  const reasons = !isPack &&
    h(
      'fieldset',
      { class: 'admin-fieldset' },
      h('legend', { class: 'editor-legend' }, 'Por qué lo elegimos'),
      field('Una razón por línea', bind(reasonsText, 'value', { multiline: true, rows: 3, onupdate: () => (draft.reasons = reasonsText.value.split('\n')) })),
    );

  const options = isOptions &&
    h(
      'fieldset',
      { class: 'admin-fieldset' },
      h('legend', { class: 'editor-legend' }, 'Opciones'),
      h('p', { class: 'helper-text' }, 'Quien reserva elige una sola.'),
      h(
        'div',
        { class: 'admin-repeat' },
        draft.options.map((o, i) =>
          h(
            'div',
            { class: 'admin-repeat-card' },
            h(
              'div',
              { class: 'admin-repeat-head' },
              thumb(o.image, draft.emoji),
              h('strong', null, `Opción ${i + 1}`),
              h('button', { type: 'button', class: 'icon-button', 'aria-label': `Quitar opción ${i + 1}`, onclick: () => (draft.options.splice(i, 1), rerender()) }, icon('x', 15)),
            ),
            h(
              'div',
              { class: 'admin-grid' },
              field('Nombre', bind(o, 'label', { placeholder: 'Ej.: Moisés reversible' })),
              field('Precio', bind(o, 'price', { placeholder: 'S/ 379' })),
              field('Imagen (enlace)', bind(o, 'image', { type: 'url', placeholder: 'https://…' })),
              field('Enlace de compra', bind(o, 'url', { type: 'url', placeholder: 'https://…' })),
            ),
          ),
        ),
      ),
      h('button', { type: 'button', class: 'secondary-button admin-add', onclick: () => (draft.options.push({ label: '', price: '', image: '', url: '' }), rerender()) }, icon('plus', 15), 'Agregar opción'),
    );

  const packItems = isPack &&
    h(
      'fieldset',
      { class: 'admin-fieldset' },
      h('legend', { class: 'editor-legend' }, 'Productos del pack'),
      h(
        'div',
        { class: 'admin-repeat' },
        draft.packItems.map((it, i) =>
          h(
            'div',
            { class: 'admin-repeat-card' },
            h(
              'div',
              { class: 'admin-repeat-head' },
              thumb(it.image, draft.emoji),
              h('strong', null, `Producto ${i + 1}`),
              draft.packItems.length > 1 && h('button', { type: 'button', class: 'icon-button', 'aria-label': `Quitar producto ${i + 1}`, onclick: () => (draft.packItems.splice(i, 1), rerender()) }, icon('x', 15)),
            ),
            h(
              'div',
              { class: 'admin-grid' },
              field('Nombre', bind(it, 'name', { placeholder: 'Ej.: Pijama Carters', onupdate: updatePack })),
              field('Precio', bind(it, 'price', { placeholder: 'S/ 59.90', onupdate: updatePack })),
              field('Talla', bind(it, 'size', { placeholder: 'Opcional' })),
              field('Enlace de compra', bind(it, 'storeUrl', { type: 'url', placeholder: 'https://…' })),
              h('div', { class: 'admin-span' }, field('Imagen (enlace)', bind(it, 'image', { type: 'url', placeholder: 'https://…', onupdate: rerenderSoon }))),
            ),
            h('label', { class: 'secondary-button admin-upload admin-upload-inline' }, icon('upload', 15), 'Subir foto', uploadInput((src) => ((it.image = src), rerender()))),
          ),
        ),
      ),
      h('button', { type: 'button', class: 'secondary-button admin-add', onclick: () => (draft.packItems.push({ name: '', price: '', size: '', image: '', storeUrl: '' }), rerender()) }, icon('plus', 15), 'Agregar producto'),
    );

  // Image URLs typed into option/pack rows refresh the preview once typing pauses.
  let soon = null;
  function rerenderSoon() {
    clearTimeout(soon);
    soon = setTimeout(() => {
      const active = document.activeElement;
      const idx = [...dialog.querySelectorAll('input')].indexOf(active);
      const pos = active?.selectionStart;
      rerender();
      const again = dialog.querySelectorAll('input')[idx];
      if (again) {
        again.focus();
        if (pos != null) again.setSelectionRange?.(pos, pos);
      }
    }, 700);
  }

  let deleteArmed = false;
  const deleteBtn =
    original &&
    h('button', {
      type: 'button',
      class: 'admin-link-button admin-danger',
      onclick: (e) => {
        if (!deleteArmed) {
          deleteArmed = true;
          e.currentTarget.textContent = '¿Eliminar de verdad?';
          return;
        }
        state.gifts = state.gifts.filter((g) => g !== original);
        if (persist()) {
          dialog.close();
          renderAdmin();
          flash(`Eliminaste “${giftName(original)}”.`);
        }
      },
    }, 'Eliminar regalo');

  const form = h(
    'form',
    {
      class: 'gift-editor',
      novalidate: true,
      onsubmit: (e) => {
        e.preventDefault();
        const problem = save(draft, original);
        if (problem) {
          error.textContent = problem;
          error.hidden = false;
          error.scrollIntoView({ block: 'nearest' });
        }
      },
    },
    h(
      'div',
      { class: 'admin-dialog-head' },
      h('h2', { id: 'editor-title' }, original ? `Editar ${isPack ? 'pack' : 'regalo'}` : isPack ? 'Nuevo pack' : 'Nuevo regalo'),
      h('button', { type: 'button', class: 'icon-button', 'aria-label': 'Cerrar', onclick: () => dialog.close() }, icon('x')),
    ),
    h('div', { class: 'admin-dialog-body' }, typePicker, basics, packItems, options, images, linkRows, reasons),
    h(
      'div',
      { class: 'admin-dialog-foot' },
      error,
      h(
        'div',
        { class: 'admin-dialog-actions' },
        deleteBtn,
        h('button', { type: 'button', class: 'secondary-button', onclick: () => dialog.close() }, 'Cancelar'),
        h('button', { type: 'submit', class: 'primary-button' }, 'Guardar'),
      ),
    ),
  );
  dialog.replaceChildren(form);
  updatePack();
}

function uploadInput(onAdd) {
  const file = h('input', { type: 'file', accept: 'image/*', class: 'sr-only' });
  file.addEventListener('change', async () => {
    const f = file.files?.[0];
    if (!f) return;
    try {
      onAdd(await fileToDataUrl(f));
    } catch (err) {
      flash(err.message, true);
    }
  });
  return file;
}

const clean = (s) => String(s ?? '').trim();

// Returns an error message, or saves and closes the editor.
function save(draft, original) {
  const g = structuredClone(draft);
  for (const k of ['name', 'detail', 'price', 'category', 'emoji', 'size']) g[k] = clean(g[k]);
  g.category ||= 'Otros';
  g.emoji ||= '🎁';
  g.links = (g.links || []).map((l) => ({ label: clean(l.label) || 'Ver producto', url: clean(l.url) })).filter((l) => l.url);
  g.reasons = (g.reasons || []).map(clean).filter(Boolean);

  if (g.productType === 'pack') {
    g.packItems = g.packItems
      .map((i) => ({ name: clean(i.name), price: clean(i.price), size: clean(i.size), image: clean(i.image), storeUrl: clean(i.storeUrl) }))
      .filter((i) => i.name || i.price || i.image || i.storeUrl);
    if (!g.packItems.length) return 'Agrega al menos un producto al pack.';
    if (g.packItems.some((i) => !i.name)) return 'Cada producto del pack necesita un nombre.';
    const total = packTotal(g.packItems);
    if (total === null) return 'Escribe un precio válido para cada producto (por ejemplo, S/ 59.90).';
    if (g.packTitleMode !== 'custom' || !g.name) g.name = packTitle(g.packItems);
    g.price = money(total);
    g.gallery = g.packItems.map((i) => i.image).filter(Boolean);
    g.links = [];
    g.options = [];
    g.reasons = [];
    g.size = '';
  } else {
    g.packItems = [];
    if (!g.name) return 'Escribe el nombre del regalo.';
    if (g.productType === 'options') {
      g.options = g.options.map((o) => ({ label: clean(o.label), price: clean(o.price), image: clean(o.image), url: clean(o.url) })).filter((o) => o.label || o.price || o.url);
      if (g.options.length < 2) return 'Un regalo con opciones necesita al menos dos opciones.';
      if (g.options.some((o) => !o.label)) return 'Cada opción necesita un nombre.';
      if (!g.price) g.price = g.options.map((o) => o.price).filter(Boolean).join(' o ');
      if (!g.gallery.length) g.gallery = g.options.map((o) => o.image).filter(Boolean).slice(0, 1);
      for (const o of g.options) o.image ||= g.gallery[0] || '';
    } else g.options = [];
    if (!g.price) return 'Escribe un precio de referencia.';
  }
  g.image = g.gallery[0] || '';
  g.displayName = g.name;

  if (original) {
    Object.assign(original, g);
  } else {
    g.id = Math.max(0, ...state.gifts.map((x) => x.id)) + 1;
    state.gifts.unshift(g);
  }
  if (!persist()) return 'No se pudo guardar: el navegador no tiene más espacio. Usa enlaces en vez de fotos subidas.';
  dialog.close();
  renderAdmin();
  flash(original ? `Guardaste “${giftName(g)}”. Ya se ve así en la lista.` : `Agregaste “${giftName(g)}” a la lista.`);
  return null;
}

/* ---------- Boot ---------- */
async function start() {
  if (!session()) return renderLogin();
  app.replaceChildren(h('p', { class: 'admin-empty' }, 'Cargando la lista…'));
  try {
    await ensureState();
    renderAdmin();
  } catch (err) {
    app.replaceChildren(h('p', { class: 'admin-message error', role: 'alert' }, err.message || 'Algo salió mal.'));
  }
}

logoutBtn.addEventListener('click', () => {
  localStorage.removeItem(SESSION_KEY);
  renderLogin();
});

start();
