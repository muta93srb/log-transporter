// Builds the static site into docs/ (served by GitHub Pages).
import { cp, readFile, writeFile, mkdir, rm, readdir, copyFile, stat } from 'node:fs/promises';
import { build } from 'esbuild';
import sharp from 'sharp';
import { siWhatsapp, siViber, siFacebook } from 'simple-icons';
import { page } from './src/template.mjs';

const cfg = JSON.parse(await readFile('site.config.json', 'utf8'));
const OUT = 'docs';
await rm(OUT, { recursive: true, force: true });
await mkdir(`${OUT}/assets/fonts`, { recursive: true });
await mkdir(`${OUT}/img`, { recursive: true });
await mkdir('.cache', { recursive: true });

export const LANGS = [
  ['sr', '', 'sr-Latn', 'Srpski'], ['sr-cyrl', 'sr-cyrl/', 'sr-Cyrl', 'Српски'],
  ['en', 'en/', 'en', 'English'], ['de', 'de/', 'de', 'Deutsch'], ['ru', 'ru/', 'ru', 'Русский'],
  ['it', 'it/', 'it', 'Italiano'], ['es', 'es/', 'es', 'Español'], ['el', 'el/', 'el', 'Ελληνικά'],
  ['tr', 'tr/', 'tr', 'Türkçe'], ['mk', 'mk/', 'mk', 'Македонски'], ['bg', 'bg/', 'bg', 'Български'],
  ['ro', 'ro/', 'ro', 'Română'],
].map(([file, path, code, name]) => ({ file, path, code, name }));

// Serbian Cyrillic is transliterated from sr.json, so both scripts always match.
const KEEP = /(\{\w+\}|LOG Transporter|SMS|m³|\bcm\b|(?<=\{l\} )m\b)/;
const DI = { lj: 'љ', nj: 'њ', dž: 'џ' };
const L = 'abvgdđežzijklmnoprstćufhcčš', C = 'абвгдђежзијклмнопрстћуфхцчш';
const cyr = (s) => s.split(KEEP).map((part, i) => i % 2 ? part : part
  .replace(/lj|nj|dž/gi, (m) => { const c = DI[m.toLowerCase()]; return m[0] === m[0].toLowerCase() ? c : c.toUpperCase(); })
  .replace(/\p{L}/gu, (ch) => { const i = L.indexOf(ch.toLowerCase()); return i < 0 ? ch : ch === ch.toLowerCase() ? C[i] : C[i].toUpperCase(); })).join('');

// Photos: every file in photos/ becomes WebP in two widths. Replace a file and rebuild to update it.
const images = {};
for (const f of await readdir('photos')) {
  const name = f.replace(/\.\w+$/, ''), src = `photos/${f}`, at = Math.round((await stat(src)).mtimeMs);
  const meta = await sharp(src).rotate().toBuffer({ resolveWithObject: true });
  const { width, height } = meta.info, widths = [...new Set([Math.min(720, width), Math.min(1800, width)])];
  for (const w of widths) {
    const cache = `.cache/${name}-${w}-${at}.webp`;
    await stat(cache).catch(() => sharp(meta.data).resize(w).webp({ quality: 78 }).toFile(cache));
    await copyFile(cache, `${OUT}/img/${name}-${w}.webp`);
  }
  images[name] = { width, height, widths };
}
await cp('videos', `${OUT}/video`, { recursive: true }); // each clip's cover is the photo with the same name
await copyFile('src/share.png', `${OUT}/img/share.png`); // link preview in WhatsApp, Viber, Facebook

let fontCss = '';
for (const pkg of ['sofia-sans', 'sofia-sans-extra-condensed']) {
  const dir = `node_modules/@fontsource-variable/${pkg}`;
  fontCss += (await readFile(`${dir}/index.css`, 'utf8')).replaceAll('./files/', 'fonts/');
  for (const f of await readdir(`${dir}/files`)) if (f.endsWith('normal.woff2')) await copyFile(`${dir}/files/${f}`, `${OUT}/assets/fonts/${f}`);
}
const { code } = await (await import('esbuild')).transform(fontCss + await readFile('src/style.css', 'utf8'), { loader: 'css', minify: true });
await writeFile(`${OUT}/assets/style.css`, code);
await build({ entryPoints: ['src/main.js'], bundle: true, minify: true, splitting: true, format: 'esm', target: 'es2022', outdir: `${OUT}/assets`, chunkNames: '[name]-[hash]' });

const logo = (await readFile('src/logo.svg', 'utf8')).trim();
await writeFile(`${OUT}/favicon.svg`, logo.replace('viewBox="380 118 966 740"', 'xmlns="http://www.w3.org/2000/svg" viewBox="320 -55 1086 1086"')
  .replace('fill="currentColor"', 'fill="#f6e3b4"').replace('><path', '><circle cx="863" cy="488" r="543" fill="#0d4a40"/><path'));
// Logo icons: round for browser tabs and Google, full square for phone home screens (phones round the corners themselves).
const round = Buffer.from(await readFile(`${OUT}/favicon.svg`, 'utf8'));
const square = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 1000"><rect width="1000" height="1000" fill="#0d4a40"/>${logo.replace('<svg ', '<svg x="170" y="247" width="660" height="506" ').replaceAll('currentColor', '#f6e3b4')}</svg>`);
await sharp(round, { density: 300 }).resize(96).png().toFile(`${OUT}/favicon-96.png`);
for (const s of [180, 192, 512]) await sharp(square, { density: 300 }).resize(s).png().toFile(`${OUT}/icon-${s}.png`);
await writeFile(`${OUT}/site.webmanifest`, JSON.stringify({
  name: 'LOG Transporter Leskovac', short_name: 'LOG Transporter', start_url: './', display: 'browser', theme_color: '#0d4a40', background_color: '#0d4a40',
  icons: [192, 512].map((s) => ({ src: `icon-${s}.png`, sizes: `${s}x${s}`, type: 'image/png', purpose: 'any maskable' })),
}));
const icons = { whatsapp: siWhatsapp.path, viber: siViber.path, facebook: siFacebook.path };
const v = Date.now().toString(36);
for (const lang of LANGS) {
  let t = JSON.parse(await readFile(`i18n/${lang.file === 'sr-cyrl' ? 'sr' : lang.file}.json`, 'utf8'));
  const c = { ...cfg };
  if (lang.file === 'sr-cyrl') {
    t = Object.fromEntries(Object.entries(t).map(([k, s]) => [k, cyr(s)]));
    c.street = cyr(c.street); c.city = cyr(c.city);
    c.production = { ...c.production, place: cyr(c.production.place) };
  }
  await mkdir(`${OUT}/${lang.path}`, { recursive: true });
  await writeFile(`${OUT}/${lang.path}index.html`, page({ t, lang, langs: LANGS, cfg: c, images, logo, icons, v }));
}
await writeFile(`${OUT}/sitemap.xml`, `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${LANGS.map((l) => `<url><loc>${cfg.url}${l.path}</loc></url>`).join('\n')}\n</urlset>\n`);
await writeFile(`${OUT}/robots.txt`, `User-agent: *\nAllow: /\nSitemap: ${cfg.url}sitemap.xml\n`);
await writeFile(`${OUT}/.nojekyll`, '');
const host = new URL(cfg.url).hostname;
if (!host.endsWith('github.io')) await writeFile(`${OUT}/CNAME`, `${host}\n`); // custom domain for GitHub Pages
console.log(`Built ${LANGS.length} languages, ${Object.keys(images).length} photos -> ${OUT}/`);
