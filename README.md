# LOG Transporter Leskovac

Static website in 12 languages. The finished site is in `docs/`, ready for GitHub Pages
(Settings > Pages > Deploy from a branch > `main` / `docs`).

    npm install        # first time only
    npm run build      # rebuilds docs/
    npm run serve      # http://localhost:4173

| To change | Edit |
| --- | --- |
| Phone, email, office address, production coordinates, site URL | `site.config.json` |
| Text | `i18n/*.json` (Serbian Cyrillic is generated from `sr.json`) |
| Photos | replace a file in `photos/`, keeping its name |
| Videos | replace a file in `videos/` and its cover in `photos/`, keeping the names; new names go in `gallery` in `src/template.mjs` |
| Sizes offered in the calculator | `presets` and `field(...)` in `src/template.mjs` |

Do not edit `docs/` by hand: every build recreates it. The domain comes from `url` in
`site.config.json`; the build also writes the `CNAME` file GitHub Pages needs.
