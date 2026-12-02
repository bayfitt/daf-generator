# Daf Generator

A local, Vilna-inspired daf layout and PDF demonstration. Choose the page size,
margins, Gemara and commentary fonts independently, text sizes, vowels, and
optional facing English/transliteration. The demo anchors a Tosafos opening to
the Gemara page and supports right-bound facing spreads.

## Project status

The Vilna-style demo is preserved as a local reference. It is not the active
reader-format development target. This repository does not ship the separate
three-column reader or its private Sefaria integration.

## Run locally

Requires Python 3.10+ and Node.js 20+.

```sh
npm ci
npx playwright install chromium
npm run build
npm start
```

Open <http://127.0.0.1:8080/daf-generator/>. On Linux, install browser system
dependencies if necessary (`npx playwright install --with-deps chromium`).
Set `PORT` to change the local port or `CHROMIUM_PATH` to an installed,
sandbox-compatible Chromium executable. The server binds only to localhost and
does not provide production authentication. The browser renderer runs with
Chromium's sandbox enabled and does not make network requests during export.

The bundled short Berakhot 2a demo has a traditional Hebrew excerpt and
partial illustrative English/transliteration; it is not a complete Vilna
facsimile or edition. The font preview demonstrates vowel/cantillation glyphs.
No hosted corpus, private data, range printer, or internet deployment is included.

## Sources and notices

The brief Hebrew excerpts reproduce traditional public-domain text from
[Berakhot 2a](https://www.sefaria.org/Berakhot.2a),
[Rashi](https://www.sefaria.org/Rashi_on_Berakhot.2a), and
[Tosafot](https://www.sefaria.org/Tosafot_on_Berakhot.2a); punctuation and
layout here are illustrative. English and romanization here were written
for this demo and do not come from a modern edition.

Noto fonts are distributed under the SIL Open Font License 1.1; see
[the Noto OFL](assets/OFL.txt) and [Debian Noto notices](assets/Noto-Debian-LICENSE.txt).
Playwright is separately licensed by its authors. No additional code license
is declared in this snapshot.
