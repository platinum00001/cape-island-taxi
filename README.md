# Cape Island Transport

Booking site for **Cape Island Transport** — local taxi service in Falmouth, East Falmouth and Woods Hole, MA.
Live: https://platinum00001.github.io/cape-island-taxi/ (GitHub Pages, `main` branch, repo root). Contact: falmouthmataxi@gmail.com.

Static, no build step: `index.html` + `styles.css` + `app.js` + `config.js`. Clean white design with navy (#0b2545 / #13315c) and teal (#0d9488 / #0ea5a4) accents on white / off-white #f6f9fb surfaces; Plus Jakarta Sans + Inter, mobile-first, with a two-column hero + booking card on desktop.

## What it does
- Booking card with Leaflet/OpenStreetMap map, GPS "My location", Nominatim address lookup, up to 3 stops, Ride now / Reserve / Weekly modes.
- **Fare estimator:** the rider enters pickup, optional stops and destination; addresses are geocoded with Nominatim and the distance is **road miles from the public OSRM server** (`router.project-osrm.org`), falling back to straight-line miles × 1.25 if OSRM is unavailable. If an address can't be found, the rider can type trip miles manually. Estimate = Town tariff on those miles (rates are in `app.js`, never shown on screen). A **Transportation insecurity discount (25% off)** checkbox shows the original crossed out and the discounted price. In Weekly mode it shows per-ride × rides; with "I've prepaid" the discounts stack — 25% first (if checked), then the prepaid 10%. Only dollar results are shown, with "Estimate only; final fare by meter." Example: 4.0 miles = $18.00, with 25% off $13.50.
- Senior / disability / veteran / wheelchair flags go to dispatch only — they never change the estimate. Town 25% COA / MassRehab / MCB card discount is explained in Info.
- Ferry drop-off & pickup for Martha's Vineyard messaging; Info & FAQ panel (returns to your request if opened mid-trip).
- **Weekly prepaid packs** (3 / 5 / 10 rides per week, `WEEKLY_DISCOUNT_PCT` = 10% off, prepaid only).
- **Square payment links + QR codes** (below).
- Requests are saved in the visitor's browser and can be emailed to dispatch with one tap. **There is no booking backend yet** — wire one (e.g. Supabase) before relying on the site for live bookings.

## Square payment links (paste here)
Edit **`config.js`** (committed, public-safe) and paste each Square payment link between the quotes:

```js
SQUARE_LINKS: {
  pack3: '',   // 3-rides/week prepaid pack
  pack5: '',   // 5-rides/week prepaid pack
  pack10: '',  // 10-rides/week prepaid pack
  payRide: ''  // single ride
}
```

Commit and push; Pages redeploys in about a minute. Then:
- Each pack's **Prepay** button opens its link in a new tab.
- **Scan to pay** buttons and the "Scan to pay" section render a QR code for each configured link in the browser (bundled `assets/vendor/qrcode.js`, qrcode-generator, MIT — no CDN needed).
- Any link left empty shows "Online payment coming soon. Pay your driver by card or cash." instead of a broken link.
- Only `https://` URLs are accepted. Never put Square access tokens or secrets in this repo — payment links are public URLs.

If `config.js` were ever missing, the page falls back to the same defaults built into `app.js`.

## QR codes
- Site QR is generated live in the page ("Scan to book").
- Printable PNGs: `assets/qr/scan-to-book.png` (1000px, navy on white) and `assets/qr/scan-to-book-card.png` (1200×1600 flyer card) — both encode https://platinum00001.github.io/cape-island-taxi/ . Regenerate them if the URL changes (custom domain): set `SITE_URL` in `config.js` for the on-page QR and re-make the PNGs.

## Image credits
All photos are from Wikimedia Commons, cropped/resized and overlaid for readability:
| Use | File | Author | License |
|---|---|---|---|
| Hero, social image | [Nobska Light Blue Hour](https://commons.wikimedia.org/wiki/File:Nobska_Light_Blue_Hour.jpg) | Alex Sherwin | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) |
| Harbor band | [Boats in Falmouth Inner Harbor](https://commons.wikimedia.org/wiki/File:Boats_in_Falmouth_Inner_Harbor.jpg) | Chris Rycroft | [CC BY 2.0](https://creativecommons.org/licenses/by/2.0) |
| Ferry section | [Martha's Vineyard Ferry deck](https://commons.wikimedia.org/wiki/File:Martha%27s_Vineyard_Ferry_deck_(14058061334).jpg) | m01229 | [CC BY 2.0](https://creativecommons.org/licenses/by/2.0) |

The hero and social images are adaptations of a CC BY-SA 4.0 photo and carry the same license. Map data © OpenStreetMap contributors.

## Run locally
`python3 -m http.server` and open http://localhost:8000.

## Not wired yet
Booking backend / dispatch, SMS and calls, live Square links, custom domain.

## Rebrand: Cape Island Transport (2026-12-18)
- Brand renamed to **Cape Island Transport**. The repo name and URL (cape-island-taxi) are unchanged so existing links and QR codes keep working.
- Phone: **(774) 247-5263**, tap-to-call tel:+17742475263. Set in config.js (PHONE) and in the page markup.
- Design: clean white / off-white (#f6f9fb) surfaces, navy and teal accents, Plus Jakarta Sans headings.

### Logo
The header uses `assets/logo.svg`, a placeholder navy & teal wave/road mark (no official flyer logo file was available).
To use the official logo:
- **SVG:** save it as `assets/logo.svg`, replacing the placeholder. The header picks it up.
- **PNG:** save it as assets/logo.png and change the header image src in index.html from `assets/logo.svg` to assets/logo.png.

The favicon (assets/favicon.svg, assets/favicon-32.png), assets/apple-touch-icon.png and assets/icon-192.png / icon-512.png are rendered from the same mark; regenerate them if the logo changes.
