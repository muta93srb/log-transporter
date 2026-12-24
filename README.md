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
| Sizes offered in the calculator | `presets` and `field(...)` in `src/template.mjs` |

Do not edit `docs/` by hand: every build recreates it. After moving to a custom domain, set the new `url`
in `site.config.json` and rebuild. Add the `CNAME` file from `build.mjs`, because `docs/` is wiped each time.
