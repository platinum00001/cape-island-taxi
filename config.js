// Cape Island Transport — public site settings. This file is committed and safe to publish:
// Square *payment links* are public URLs. NEVER put Square access tokens, secrets or API keys here.
//
// To turn on online payment, paste each Square payment link (https://square.link/u/... or
// https://checkout.square.site/...) between the quotes, commit, and push. Buttons and QR codes appear automatically.
window.CIT_CONFIG = {
  SQUARE_LINKS: {
    pack3: '',    // Square payment link for the 3-rides-per-week prepaid pack
    pack5: '',    // ... 5-rides-per-week pack
    pack10: '',   // ... 10-rides-per-week pack
    payRide: ''   // ... pay for a single ride online
  },
  SITE_URL: 'https://platinum00001.github.io/cape-island-taxi/', // used for the "Scan to book" QR; change when a custom domain is live
  EMAIL: 'falmouthmataxi@gmail.com',
  PHONE: '(774) 247-5263',  // shown as a tap-to-call link (tel:+17742475263)
  WEEKLY_DISCOUNT_PCT: 10   // prepaid weekly packs only
};
