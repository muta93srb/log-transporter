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

/* The hero button scrolls slowly so the whole sawing sequence plays; any input takes over */
$('.say0 .btn').addEventListener('click', (e) => {
  if (still || !root.classList.contains('gl')) return;
  e.preventDefault();
  const from = scrollY, to = $('#calc').getBoundingClientRect().top + from - top.offsetHeight;
  const total = 7500 * (to - from) / hero.offsetHeight, stop = new AbortController();
  for (const ev of ['wheel', 'touchstart', 'pointerdown', 'keydown']) addEventListener(ev, () => stop.abort(), { passive: true, signal: stop.signal });
  let t0;
  const step = (ms) => {
    if (stop.signal.aborted) return;
    t0 ??= ms;
    const t = Math.min(1, (ms - t0) / total), a = 0.12; // short ramps, steady in between
    const y = t < a ? t * t / (2 * a) : t > 1 - a ? 1 - a - (1 - t) ** 2 / (2 * a) : t - a / 2;
    scrollTo({ top: from + (to - from) * y / (1 - a), behavior: 'instant' });
    if (t < 1) requestAnimationFrame(step); else { stop.abort(); history.pushState(null, '', '#calc'); }
  };
  requestAnimationFrame(step);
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
const show = (i) => { at = (i + shots.length) % shots.length; const im = $('img', box); im.src = shots[at].href; im.alt = $('img', shots[at]).alt; };
shots.forEach((a, i) => a.addEventListener('click', (e) => { if (e.metaKey || e.ctrlKey) return; e.preventDefault(); show(i); box.showModal(); }));
$('.x', box).addEventListener('click', () => box.close());
$('.pv', box).addEventListener('click', () => show(at - 1));
$('.nx', box).addEventListener('click', () => show(at + 1));
box.addEventListener('click', (e) => { if (e.target === box) box.close(); });
box.addEventListener('keydown', (e) => { if (e.key === 'ArrowLeft') show(at - 1); if (e.key === 'ArrowRight') show(at + 1); });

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
