const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)];
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const root = document.documentElement;

/* Header, language menu */
const top = $('.top'), hero = $('.hero'), langs = $('.langs');
const onScroll = () => top.classList.toggle('solid', scrollY > hero.offsetHeight - 110);
addEventListener('scroll', onScroll, { passive: true }); onScroll();
document.addEventListener('click', (e) => { if (!langs.contains(e.target) || e.target === langs) langs.open = false; });
// Switching language keeps the visitor at the same place on the page.
const parts = $$('main > section');
$$('a', langs).forEach((a) => a.addEventListener('click', () => {
  const i = parts.findLastIndex((s) => s.getBoundingClientRect().top <= 90), r = parts[Math.max(0, i)].getBoundingClientRect();
  try { sessionStorage.setItem('place', JSON.stringify([Math.max(0, i), -r.top / r.height])); } catch {}
}));
let place = null;
try { place = JSON.parse(sessionStorage.getItem('place')); sessionStorage.removeItem('place'); } catch {}
const restore = () => { if (place) { const r = parts[place[0]].getBoundingClientRect(); scrollTo({ top: scrollY + r.top + place[1] * r.height, behavior: 'instant' }); } };
restore();
for (const ev of ['wheel', 'touchstart', 'keydown']) addEventListener(ev, () => { place = null; }, { passive: true, once: true });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && langs.open) { langs.open = false; $('summary', langs).focus(); } });

/* Opening sequence: each scroll or swipe down plays one whole step, and further ones wait until it ends.
   Scrolling up, a key press or a click hands control back at once. */
const PACE = matchMedia('(pointer: coarse)').matches ? 1 : 1.4; // computers play it 40% faster than phones
const CUT_MS = 4000 / PACE, STACK_MS = 1600 / PACE, LEAVE_MS = 900 / PACE; // how long sawing and stacking take
let glide = null, restUntil = 0;
const calcTop = () => $('#calc').getBoundingClientRect().top + scrollY - top.offsetHeight;
const release = () => { glide?.abort(); glide = null; };
const guided = () => !still && root.classList.contains('gl') && !langs.open && !$('.box').open && (visualViewport?.scale ?? 1) < 1.05;
function glideTo(to, total, done) {
  release();
  const mine = glide = new AbortController(), from = scrollY, a = 0.12; // short ramps, steady in between
  let t0;
  const step = (ms) => {
    if (mine.signal.aborted) return;
    t0 ??= ms;
    const t = Math.min(1, (ms - t0) / total);
    const y = t < a ? t * t / (2 * a) : t > 1 - a ? 1 - a - (1 - t) ** 2 / (2 * a) : t - a / 2;
    scrollTo({ top: from + (to - from) * y / (1 - a), behavior: 'instant' });
    if (t < 1) requestAnimationFrame(step); else { glide = null; restUntil = performance.now() + 500; done?.(); }
  };
  requestAnimationFrame(step);
}
// Returns true when the page handles this downward scroll itself. One scroll plays one step:
// `fresh` is false while the same spin or swipe that started the last step is still going.
function advance(done, fresh = true) {
  if (glide || performance.now() < restUntil) return true;
  const range = hero.offsetHeight - innerHeight;
  const stops = [[0, 0, 0], [range * 0.69, CUT_MS], [range, STACK_MS], [calcTop(), LEAVE_MS]];
  const n = stops.findIndex(([y], i) => i && y > scrollY + 4);
  if (n < 0) return false;
  if (!fresh) return true;
  const part = (stops[n][0] - scrollY) / (stops[n][0] - stops[n - 1][0]);
  glideTo(stops[n][0], Math.max(600, stops[n][1] * part), done);
  return true;
}
let lastWheel = 0;
addEventListener('wheel', (e) => {
  // A new scroll starts after a short pause; after 1.5 s of waiting any scroll counts, so nobody gets stuck.
  const now = performance.now(), fresh = now - lastWheel > 160 || now > restUntil + 1500;
  lastWheel = now;
  if (e.ctrlKey || !guided() || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
  if (e.deltaY < 0) release(); else if (e.deltaY > 0 && advance(undefined, fresh)) e.preventDefault();
}, { passive: false });
let touchY = 0, newSwipe = false;
addEventListener('touchstart', (e) => { touchY = e.touches[0].clientY; newSwipe = !glide; }, { passive: true });
addEventListener('touchmove', (e) => {
  if (e.touches.length > 1 || !e.cancelable || !guided()) return;
  const d = touchY - e.touches[0].clientY;
  if (d < 0) release(); else if (d > 0 && advance(undefined, newSwipe)) { newSwipe = false; e.preventDefault(); }
}, { passive: false });
addEventListener('keydown', release);
document.addEventListener('click', release, true);
$('.say0 .btn').addEventListener('click', (e) => {
  if (!guided()) return;
  e.preventDefault();
  const next = () => { restUntil = 0; if (scrollY < calcTop() - 4) advance(next); else history.pushState(null, '', '#calc'); };
  next();
});

/* Services: a stack of planks, one pulled open at a time */
const planks = $$('.plank');
const openPlank = (p) => planks.forEach((q) => { q.classList.toggle('open', q === p); $('button', q).setAttribute('aria-expanded', q === p); });
planks.forEach((p) => p.addEventListener('click', () => openPlank(p)));

/* Cut-to-size request */
const form = $('.calc-form'), F = ['t', 'w', 'l', 'n'], val = {};
const fmt = (n, d = 1) => new Intl.NumberFormat(form.dataset.locale, { maximumFractionDigits: d }).format(n);
let beam;
function update() {
  for (const k of F) {
    const el = $('#' + k), n = parseFloat(el.value);
    if (Number.isFinite(n)) val[k] = Math.min(+el.max, Math.max(+el.min, n));
  }
  const vol = val.t * val.w * val.l * val.n / 1e4;
  $('#vol').textContent = fmt(vol, vol < 1 ? 3 : 2) + ' m³';
  $('#dia').textContent = Math.ceil(Math.hypot(val.t, val.w)) + ' cm';
  $('#d-t').textContent = fmt(val.t) + ' cm'; $('#d-w').textContent = fmt(val.w) + ' cm'; $('#d-l').textContent = fmt(val.l) + ' m';
  $$('.presets button').forEach((b) => b.setAttribute('aria-pressed', +b.dataset.t === val.t && +b.dataset.w === val.w));
  const text = form.dataset.msg.replace('{n}', fmt(val.n)).replace('{t}', fmt(val.t)).replace('{w}', fmt(val.w)).replace('{l}', fmt(val.l)).replace('{v}', fmt(vol, vol < 1 ? 3 : 2));
  const q = encodeURIComponent(text), num = form.dataset.phone.slice(1);
  $('#s-wa').href = `https://wa.me/${num}?text=${q}`;
  $('#s-vb').href = `viber://chat?number=%2B${num}&draft=${q}`;
  $('#s-sms').href = `sms:+${num}?&body=${q}`;
  $('#s-em').href = `mailto:${form.dataset.email}?subject=${encodeURIComponent('LOG Transporter')}&body=${q}`;
  beam?.set({ t: val.t, w: val.w, l: val.l });
}
for (const k of F) {
  const n = $('#' + k), r = $(`#${k}-r`);
  r.addEventListener('input', () => { n.value = r.value; update(); });
  n.addEventListener('input', () => { r.value = n.value; update(); });
  n.addEventListener('change', () => { n.value = val[k]; r.value = val[k]; update(); });
}
$$('.presets button').forEach((b) => b.addEventListener('click', () => {
  for (const k of ['t', 'w', 'l']) { $('#' + k).value = b.dataset[k]; $(`#${k}-r`).value = b.dataset[k]; }
  update();
}));
form.addEventListener('submit', (e) => e.preventDefault());
update();

/* Photo viewer */
const box = $('.box'), shots = $$('.wall a'); let at = 0;
const stop = () => { const v = $('video', box); v.pause(); if (v.hasAttribute('src')) { v.removeAttribute('src'); v.load(); } }; // also ends the download
const show = (i) => { at = (i + shots.length) % shots.length; const im = $('img', box), vid = $('video', box), a = shots[at], thumb = $('img', a), clip = a.classList.contains('clip');
  im.hidden = clip; vid.hidden = !clip; stop();
  if (clip) { vid.poster = thumb.currentSrc || thumb.src; vid.setAttribute('aria-label', thumb.alt); vid.src = a.href; vid.play().catch(() => {}); }
  else { im.src = a.href; im.alt = thumb.alt; }
};
box.addEventListener('close', () => stop());
shots.forEach((a, i) => a.addEventListener('click', (e) => { if (e.metaKey || e.ctrlKey) return; e.preventDefault(); box.showModal(); show(i); }));
$('.x', box).addEventListener('click', () => box.close());
$('.pv', box).addEventListener('click', () => show(at - 1));
$('.nx', box).addEventListener('click', () => show(at + 1));
box.addEventListener('click', (e) => { if (e.target === box) box.close(); });
box.addEventListener('keydown', (e) => { if (e.target.tagName === 'VIDEO') return; if (e.key === 'ArrowLeft') show(at - 1); if (e.key === 'ArrowRight') show(at + 1); });

/* 3D: loaded after the text is on screen; the photo stays if WebGL is missing */
const near = (el, cb) => new IntersectionObserver((es) => cb(es.at(-1).isIntersecting), { rootMargin: '150px' }).observe(el);

async function startSaw() {
  const { createSaw } = await import('./saw.js');
  const saw = createSaw($('#saw'));
  const says = $$('.say');
  let last = 0, busy = true, p = -1, mx = 0, my = 0, sx = 0, sy = 0, on = false;
  const goal = () => { const r = hero.getBoundingClientRect(); return Math.min(1, Math.max(0, -r.top / (r.height - innerHeight))); };
  const stage = (v) => { const s = v < 0.1 ? 0 : v < 0.7 ? 1 : 2; says.forEach((el, i) => { el.classList.toggle('on', i === s); el.inert = i !== s; }); };
  root.classList.add('gl'); restore();
  if (still) { const draw = () => { saw.resize(); saw.render(0.4, 0); }; root.classList.add('still'); draw(); addEventListener('resize', draw); return; }
  addEventListener('pointermove', (e) => { mx = e.clientX / innerWidth * 2 - 1; my = e.clientY / innerHeight * 2 - 1; }, { passive: true });
  const frame = (ms) => {
    if (!on) return;
    const dt = Math.min(0.25, (ms - last) / 1000), k = 1 - Math.exp(-dt * 8), g = goal(); last = ms;
    // Draw only while something moves, to spare phone batteries.
    if (busy || Math.abs(g - p) > 1e-4 || Math.abs(mx - sx) + Math.abs(my - sy) > 0.002) {
      p = p < 0 ? g : p + (g - p) * k; sx += (mx - sx) * k * 0.4; sy += (my - sy) * k * 0.4;
      stage(p); busy = saw.render(p, ms / 1000, sx, sy);
    }
    requestAnimationFrame(frame);
  };
  addEventListener('resize', () => { saw.resize(); busy = true; });
  near(hero, (v) => { if (v && !on) { on = busy = true; requestAnimationFrame(frame); } else if (!v) on = false; });
}
async function startBeam() {
  const { createBeam } = await import('./beam.js');
  const view = $('.calc-view');
  beam = createBeam($('#beam'), [$('#d-t'), $('#d-w'), $('#d-l')]);
  update(); view.classList.add('ready');
  let on = false;
  const frame = () => { if (!on) return; beam.render(still); requestAnimationFrame(frame); };
  addEventListener('resize', beam.resize);
  near(view, (v) => { if (v && !on) { on = true; requestAnimationFrame(frame); } else if (!v) on = false; });
}
startSaw().catch((e) => { console.warn('3D hero unavailable', e); root.classList.remove('gl'); }).then(startBeam).catch((e) => { console.warn('3D beam unavailable', e); $('.calc-view').hidden = true; });
