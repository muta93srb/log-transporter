const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const ui = {
  phone: '<path d="M6.6 10.8a15 15 0 0 0 6.6 6.6l2.2-2.2a1 1 0 0 1 1-.25 11.4 11.4 0 0 0 3.6.57 1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.25.2 2.45.57 3.57a1 1 0 0 1-.25 1z"/>',
  sms: '<path d="M4 3h16a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H9l-5 4v-4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zm3 6v2h2V9zm4 0v2h2V9zm4 0v2h2V9z"/>',
  email: '<path d="M4 4h16a2 2 0 0 1 2 2v.4l-10 6.2L2 6.4V6a2 2 0 0 1 2-2zm18 4.7V18a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8.700l10 6.200z"/>',
};

export function page({ t, lang, langs, cfg, images, logo, icons, v }) {
  const up = lang.path ? '../' : '';
  const icon = (n) => `<svg class="i" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">${ui[n] || `<path d="${icons[n]}"/>`}</svg>`;
  const img = (name, alt, sizes, extra = 'loading="lazy"') => {
    const m = images[name];
    return `<img src="${up}img/${name}-${m.widths.at(-1)}.webp" srcset="${m.widths.map((w) => `${up}img/${name}-${w}.webp ${w}w`).join(', ')}" sizes="${sizes}" width="${m.width}" height="${m.height}" alt="${esc(alt)}" ${extra}>`;
  };
  const sr = lang.code.startsWith('sr'); // <html lang> is plain "sr": Chrome ignores "sr-Latn" and guesses Bosnian or Croatian
  const phone = sr ? cfg.phoneLocal : cfg.phoneIntl;
  const num = cfg.phone.slice(1);
  const links = {
    call: `tel:${cfg.phone}`, whatsapp: `https://wa.me/${num}`, viber: `viber://chat?number=%2B${num}`,
    sms: `sms:${cfg.phone}`, email: `mailto:${cfg.email}`,
  };
  const map = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent('Karađorđeva 43, 16000 Leskovac, Serbia')}`;
  const mapProd = `https://www.google.com/maps/search/?api=1&query=${cfg.production.lat}%2C${cfg.production.lng}`;
  const quick = (cls) => `<ul class="${cls}">
      <li><a href="${links.call}">${icon('phone')}<span>${t.call}</span></a></li>
      <li><a href="${links.whatsapp}" rel="noopener">${icon('whatsapp')}<span>WhatsApp</span></a></li>
      <li><a href="${links.viber}">${icon('viber')}<span>Viber</span></a></li>
      <li><a href="${links.sms}">${icon('sms')}<span>${t.sms}</span></a></li>
      <li><a href="${links.email}">${icon('email')}<span>${t.email}</span></a></li>
    </ul>`;
  const services = [['sawing', t.v1, t.v1p, t.a_saw], ['crane-grab', t.v2, t.v2p, t.a_crane], ['stacks', t.v3, t.v3p, t.a_board], ['firewood-crates', t.v4, t.v4p, t.a_fire]];
  const gallery = [['crane-lift', t.a_crane], ['video-log', t.a_mill], ['mill-panel', t.a_mill], ['logs-sun', t.a_log], ['firewood-yard', t.a_fire], ['planks', t.a_board], ['mill-beam', t.a_mill], ['log-face', t.a_log], ['video-plank', t.a_mill], ['log-forklift', t.a_fork], ['boards-tall', t.a_board], ['load', t.a_log], ['firewood-packing', t.a_fire], ['video-chainsaw', t.a_cut], ['forklift', t.a_fork], ['slabs', t.a_board], ['chainsaw', t.a_chain], ['firewood-pair', t.a_fire], ['video-face', t.a_mill], ['crane-yard', t.a_crane], ['crane-tall', t.a_crane], ['board-tape', t.a_tape], ['yard', t.a_log], ['video-beam', t.a_mill], ['firewood-pile', t.a_fire], ['truck', t.a_crane], ['logs-ends', t.a_log], ['firewood-shed', t.a_fire]];
  const presets = [['p_beam', 14, 14, 4], ['p_plank', 5, 20, 4], ['p_board', 2.4, 15, 4], ['p_batten', 3, 5, 4]];
  const field = (id, label, unit, min, max, step, val) => `<div class="field"><label for="${id}">${label}</label><input type="range" id="${id}-r" min="${min}" max="${max}" step="${step}" value="${val}" aria-label="${esc(label)}"><span class="num"><input type="number" inputmode="decimal" id="${id}" min="${min}" max="${max}" step="${step}" value="${val}">${unit ? `<span>${unit}</span>` : ''}</span></div>`;
  const ld = {
    '@context': 'https://schema.org', '@type': 'LocalBusiness', name: 'LOG Transporter Leskovac', legalName: cfg.owner, description: t.desc,
    url: cfg.url + lang.path, image: cfg.url + 'img/share.png', logo: cfg.url + 'icon-512.png', telephone: cfg.phone, email: cfg.email, foundingDate: '2012-02-07', taxID: cfg.pib,
    address: { '@type': 'PostalAddress', streetAddress: cfg.street, postalCode: cfg.postcode, addressLocality: cfg.city, addressCountry: 'RS' }, sameAs: [cfg.facebook],
    location: { '@type': 'Place', name: `LOG Transporter, ${t.prod}`, geo: { '@type': 'GeoCoordinates', latitude: +cfg.production.lat, longitude: +cfg.production.lng } },
  };
  return `<!doctype html>
<html lang="${sr ? 'sr' : lang.code}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(t.title)}</title>
<meta name="description" content="${esc(t.desc)}">
<meta name="theme-color" content="#0d4a40">
<link rel="canonical" href="${cfg.url}${lang.path}">
${langs.map((l) => `<link rel="alternate" hreflang="${l.code}" href="${cfg.url}${l.path}">`).join('\n')}
<link rel="alternate" hreflang="x-default" href="${cfg.url}en/">
<meta property="og:type" content="website">
<meta property="og:title" content="${esc(t.title)}">
<meta property="og:description" content="${esc(t.desc)}">
<meta property="og:url" content="${cfg.url}${lang.path}">
<meta property="og:image" content="${cfg.url}img/share.png">
<meta property="og:image:type" content="image/png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="LOG Transporter Leskovac">
<meta property="og:site_name" content="LOG Transporter Leskovac">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:image" content="${cfg.url}img/share.png">
<meta name="twitter:image:alt" content="LOG Transporter Leskovac">
<link rel="icon" href="${up}favicon-96.png" type="image/png" sizes="96x96">
<link rel="apple-touch-icon" href="${up}icon-180.png">
<link rel="manifest" href="${up}site.webmanifest">
<link rel="icon" href="${up}favicon.svg" type="image/svg+xml">
<link rel="stylesheet" href="${up}assets/style.css?v=${v}">
<script>document.documentElement.classList.add('js')</script>
<script type="module" src="${up}assets/main.js?v=${v}"></script>
<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>
</head>
<body>
<a class="skip" href="#main">${t.skip}</a>
<header class="top">
  <a class="brand" href="#main" aria-label="LOG Transporter Leskovac">${logo}<span>LOG Transporter</span></a>
  <nav>
    <a href="#calc">${t.n_calc}</a><a href="#services">${t.n_serv}</a><a href="#gallery">${t.n_gal}</a><a href="#contact">${t.n_con}</a>
  </nav>
  <details class="langs">
    <summary aria-label="${esc(t.lang)}: ${lang.name}"><svg class="i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="12" cy="12" r="9.500"/><path d="M2.500 12h19M12 2.500c5 5.500 5 13.500 0 19M12 2.500c-5 5.500-5 13.500 0 19"/></svg><span>${lang.name}</span><svg class="chev" viewBox="0 0 12 8" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M1 1.500l5 5 5-5"/></svg></summary>
    <div class="langs-panel"><p>${t.lang}</p><ul>${langs.map((l) => `<li><a href="${up}${l.path || (up ? '' : './')}" lang="${l.code}" hreflang="${l.code}"${l === lang ? ' aria-current="page"' : ''}>${l.name}</a></li>`).join('')}</ul></div>
  </details>
  <a class="btn top-call" href="${links.call}">${icon('phone')}<span>${phone}</span></a>
</header>
<main id="main">
  <section class="hero" aria-label="LOG Transporter">
    <div class="pin">
      ${img('logs-sun', '', '100vw', 'class="hero-photo" fetchpriority="high"')}
      <canvas id="saw" aria-hidden="true"></canvas>
      <div class="say say0">
        <h1>${t.h1}</h1>
        <p>${t.lead}</p>
        <a class="btn" href="#calc">${t.cta}</a>
      </div>
      <p class="say say1">${t.s1}</p>
      <p class="say say2">${t.s2}</p>
    </div>
  </section>

  <section class="calc" id="calc">
    <div class="calc-view"><div class="stick"><canvas id="beam" aria-hidden="true"></canvas><output class="dim" id="d-t"></output><output class="dim" id="d-w"></output><output class="dim" id="d-l"></output></div></div>
    <form class="calc-form" data-locale="${lang.code}" data-msg="${esc(t.msg)}" data-phone="${cfg.phone}" data-email="${cfg.email}">
      <h2>${t.c_h}</h2>
      <p>${t.c_p}</p>
      <div class="presets">${presets.map(([k, a, b, l], i) => `<button type="button" data-t="${a}" data-w="${b}" data-l="${l}" aria-pressed="${i === 0}">${t[k]}</button>`).join('')}</div>
      ${field('t', t.thick, 'cm', 1, 40, 0.1, 14)}
      ${field('w', t.width, 'cm', 2, 50, 0.1, 14)}
      ${field('l', t.length, 'm', 0.5, 8, 0.1, 4)}
      ${field('n', t.qty, '', 1, 300, 1, 20)}
      <dl><div><dt>${t.vol}</dt><dd id="vol"></dd></div><div><dt>${t.dia}</dt><dd id="dia"></dd></div></dl>
      <h3>${t.send}</h3>
      <div class="send">
        <a id="s-wa" href="${links.whatsapp}" rel="noopener">${icon('whatsapp')}WhatsApp</a><a id="s-vb" href="${links.viber}">${icon('viber')}Viber</a><a id="s-sms" href="${links.sms}">${icon('sms')}${t.sms}</a><a id="s-em" href="${links.email}">${icon('email')}${t.email}</a>
      </div>
      <p class="note">${t.c_note}</p>
    </form>
  </section>

  <section class="services" id="services">
    <h2>${t.v_h}</h2>
    <div class="stack">
      ${services.map(([im, h, p, alt], i) => `<article class="plank${i ? '' : ' open'}">${img(im, alt, '100vw')}<div><h3><button type="button" aria-expanded="${!i}" aria-controls="sv${i}">${h}</button></h3><p id="sv${i}">${p}</p></div></article>`).join('\n      ')}
    </div>
  </section>

  <section class="about">
    ${img('boards-gold', t.a_board, '(min-width: 900px) 55vw, 100vw')}
    <div><h2>${t.b_h}</h2><p>${t.b_p}</p></div>
  </section>

  <section class="gallery" id="gallery">
    <h2>${t.g_h}</h2>
    <p>${t.g_p}</p>
    <div class="wall">
      ${gallery.map(([n, alt]) => { const r = images[n].width / images[n].height; const clip = n.startsWith('video-'); return `<a href="${up}${clip ? `video/${n}.mp4` : `img/${n}-${images[n].widths.at(-1)}.webp`}"${clip ? ' class="clip"' : ''} style="--r:${r.toFixed(3)}">${img(n, clip ? `${t.video}: ${alt}` : alt, '(min-width: 900px) 33vw, 100vw')}</a>`; }).join('\n      ')}
    </div>
  </section>

  <section class="export">
    ${img('crane-lift', '', '100vw')}
    <div><h2>${t.e_h}</h2><p>${t.e_p}</p></div>
  </section>

  <section class="contact" id="contact">
    <h2>${t.k_h}</h2>
    <p>${t.k_p}</p>
    <a class="big" href="${links.call}">${phone}</a>
    ${quick('quick')}
    <address>
      <div><h3>${t.prod}</h3><p>${cfg.production.place}, ${cfg.city}, ${t.country}</p><a href="${esc(mapProd)}" rel="noopener" aria-label="${esc(`${t.map}: ${t.prod}`)}">${t.map}</a></div>
      <div><h3>${t.office}</h3><p>${cfg.street}, ${cfg.postcode} ${cfg.city}, ${t.country}</p><a href="${esc(map)}" rel="noopener" aria-label="${esc(`${t.map}: ${t.office}`)}">${t.map}</a></div>
      <div class="online"><a href="${links.email}">${cfg.email}</a><a href="${cfg.facebook}" rel="noopener">Facebook</a></div>
    </address>
  </section>
</main>
<footer>${logo}<p>${cfg.owner}<br>PIB ${cfg.pib}, MB ${cfg.mb}</p></footer>
${quick('bar')}
<dialog class="box" aria-label="${esc(t.n_gal)}"><img alt=""><video controls muted loop playsinline hidden></video><button type="button" class="x" autofocus aria-label="${esc(t.close)}">&times;</button><button type="button" class="pv" aria-label="${esc(t.prev)}">&#8249;</button><button type="button" class="nx" aria-label="${esc(t.next)}">&#8250;</button></dialog>
</body>
</html>
`;
}
