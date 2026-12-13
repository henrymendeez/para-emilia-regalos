// Portfolio copy of the "Para Emilia" gift registry.
// The original app is served unchanged from ./site. Only the two API calls it
// makes are answered here, as a demo: nothing is sent to anyone, and a
// visitor's reservations live in a cookie on their own browser only.

const COOKIE = 'demo_reserved';

function reservedIds(request) {
  const raw = request.headers.get('cookie') || '';
  const match = raw.match(new RegExp(`(?:^|;\\s*)${COOKIE}=([0-9.]*)`));
  return match && match[1] ? match[1].split('.').filter(Boolean).map(Number) : [];
}

function cookieFor(ids) {
  return `${COOKIE}=${ids.join('.')}; Path=/; Max-Age=86400; SameSite=Lax; Secure; HttpOnly`;
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === '/api/reservation-requests' && request.method === 'POST') {
      const body = await request.json().catch(() => ({}));
      const ids = reservedIds(request);
      const id = Number(body.giftId);
      if (Number.isInteger(id) && !ids.includes(id)) ids.push(id);
      return Response.json(
        { ok: true, demo: true, confirmed: true, emailStatus: 'sent' },
        { headers: { 'set-cookie': cookieFor(ids.slice(-50)) } },
      );
    }

    // "Restablecer demo" in /admin: forget this visitor's demo reservations.
    if (url.pathname === '/api/demo/reset' && request.method === 'POST') {
      return Response.json({ ok: true }, { headers: { 'set-cookie': `${COOKIE}=; Path=/; Max-Age=0; SameSite=Lax; Secure; HttpOnly` } });
    }

    if (url.pathname === '/api/family/gifts') {
      const res = await env.ASSETS.fetch(new Request(new URL('/api/family/gifts', url)));
      const data = await res.json();
      const ids = reservedIds(request);
      if (ids.length) {
        for (const gift of data.gifts) {
          if (ids.includes(gift.id)) gift.status = 'reserved';
        }
        const reserved = data.gifts.filter((g) => g.status === 'reserved').length;
        const total = data.gifts.length;
        data.progress = { reserved, total, percent: Math.round((reserved / total) * 100) };
      }
      // Available gifts first, so guests see what they can still choose.
      // Stable sort: the original order holds within each group.
      const rank = (g) => (g.status === 'published' ? 0 : g.status === 'pending_reservation' ? 1 : 2);
      data.gifts = data.gifts.map((g, i) => [g, i]).sort((a, b) => rank(a[0]) - rank(b[0]) || a[1] - b[1]).map(([g]) => g);
      return Response.json(data, { headers: { 'cache-control': 'no-store' } });
    }

    return env.ASSETS.fetch(request);
  },
};
