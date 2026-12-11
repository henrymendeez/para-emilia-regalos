import { gsap } from 'gsap';

const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = <T extends Element>(s: string, r: ParentNode = document) => r.querySelector<T>(s);
const $$ = <T extends Element>(s: string, r: ParentNode = document) => [...r.querySelectorAll<T>(s)];

/* Pasito a pasito: Emilia crawls along the path to the current progress. */
function placeCrawler(t: number) {
  const track = $<SVGPathElement>('[data-track]');
  const crawler = $<HTMLElement>('[data-crawler]');
  const wrap = crawler?.parentElement;
  const svg = track?.ownerSVGElement;
  if (!track || !crawler || !wrap || !svg) return;
  const len = track.getTotalLength();
  const p = track.getPointAtLength((len * t) / 100);
  const scale = wrap.clientWidth / svg.viewBox.baseVal.width;
  crawler.style.left = `${p.x * scale}px`;
  crawler.style.top = `${p.y * scale}px`;
  track.style.strokeDasharray = `${t} 100`;
}

function intro() {
  const ring = $<SVGCircleElement>('[data-ring]');
  const label = $<HTMLElement>('[data-pct-label]');
  const pct = Number(ring?.dataset.pct ?? 0);
  const c = Number(ring?.dataset.c ?? 0);
  const state = { t: reduce ? pct : 0 };
  const draw = () => {
    placeCrawler(state.t);
    if (ring) ring.style.strokeDashoffset = String(c * (1 - state.t / 100));
    if (label) label.textContent = `${Math.round(state.t)}%`;
  };
  draw();
  if (reduce) return;
  gsap.to(state, { t: pct, duration: 2.2, ease: 'power2.inOut', delay: 0.5, onUpdate: draw });
  gsap.from('.welcome-art > *', { y: 30, opacity: 0, duration: 0.9, ease: 'back.out(1.8)', stagger: 0.09, delay: 0.1 });
  gsap.from('.bubble', { scale: 0.4, rotate: -12, opacity: 0, duration: 0.7, ease: 'back.out(2.4)', delay: 0.6 });
  // Arya wags now and then.
  gsap
    .timeline({ repeat: -1, repeatDelay: 3.2, delay: 1.4 })
    .to('.art-dog .tail', { rotate: 14, transformOrigin: '0% 60%', duration: 0.18, yoyo: true, repeat: 5, ease: 'sine.inOut' });
}

/* Find fast: category chips + search, combined. */
function finder() {
  const chips = $$<HTMLButtonElement>('.chip');
  const cards = $$<HTMLLIElement>('[data-grid] .card');
  const input = $<HTMLInputElement>('[data-search]');
  const empty = $<HTMLElement>('[data-empty]');
  let cat = 'all';
  const norm = (s: string) => s.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();

  const apply = () => {
    const q = norm(input?.value.trim() ?? '');
    const shown: HTMLElement[] = [];
    for (const card of cards) {
      const ok = (cat === 'all' || card.dataset.cat === cat) && (!q || norm(card.dataset.name ?? '').includes(q));
      card.hidden = !ok;
      if (ok) shown.push(card);
    }
    if (empty) empty.hidden = shown.length > 0;
    if (!reduce && shown.length) {
      gsap.fromTo(shown.slice(0, 8), { y: 14, opacity: 0 }, { y: 0, opacity: 1, duration: 0.45, ease: 'back.out(1.6)', stagger: 0.035 });
    }
  };

  chips.forEach((chip) =>
    chip.addEventListener('click', () => {
      chips.forEach((c) => {
        c.classList.toggle('is-on', c === chip);
        c.setAttribute('aria-selected', String(c === chip));
      });
      cat = chip.dataset.cat ?? 'all';
      chip.scrollIntoView({ inline: 'center', block: 'nearest', behavior: reduce ? 'auto' : 'smooth' });
      apply();
    }),
  );
  input?.addEventListener('input', apply);
}

/* Reserve: the full flow arrives with the next screen; for now, a playful nudge. */
function reserveNudge() {
  const toast = $<HTMLElement>('[data-toast]');
  let timer = 0;
  $$<HTMLButtonElement>('[data-reserve]').forEach((btn) =>
    btn.addEventListener('click', () => {
      if (!reduce) gsap.fromTo(btn, { scale: 0.7 }, { scale: 1, duration: 0.6, ease: 'elastic.out(1.2, 0.4)' });
      if (!toast) return;
      toast.textContent = 'Demo: la hoja de reserva llega en la siguiente pantalla';
      toast.classList.add('is-on');
      clearTimeout(timer);
      timer = window.setTimeout(() => toast.classList.remove('is-on'), 2200);
    }),
  );
}

intro();
finder();
reserveNudge();
window.addEventListener('resize', () => {
  const ring = $<SVGCircleElement>('[data-ring]');
  placeCrawler(Number(ring?.dataset.pct ?? 0));
});
