import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const promo = readFileSync("gift-promo.js", "utf8");
const promoCss = readFileSync("gift-promo.css", "utf8");

test("wheel has the requested ten-sector probability distribution", () => {
  const match = promo.match(/const sectors = \[([^\]]+)\]/);
  assert.ok(match, "sector configuration is present");
  const sectors = match[1].split(",").map((value) => Number(value.trim()));
  assert.equal(sectors.length, 10);
  assert.deepEqual(
    Object.fromEntries([5, 10, 15, 20].map((discount) => [discount, sectors.filter((value) => value === discount).length])),
    { 5: 4, 10: 3, 15: 2, 20: 1 },
  );
});

test("coupon is persisted and all requested analytics events are emitted", () => {
  assert.match(promo, /localStorage\.setItem\(STORAGE_KEY/);
  assert.match(promo, /document\.cookie =/);
  assert.match(promo, /const lockedCoupon = readCoupon\(\);[\s\S]*const index = randomSectorIndex\(\)/);
  assert.match(promo, /saveCoupon\(value\);[\s\S]*spinButton\.hidden = true/);
  assert.match(promo, /addEventListener\("storage"/);
  for (const eventName of ["gift_open", "wheel_spin", "coupon_won", "coupon_whatsapp_click"]) {
    assert.match(promo, new RegExp(`track\\("${eventName}"`));
  }
});

test("wheel rotation uses the selected sector and the topbar offer is responsive", () => {
  assert.match(promo, /index \* 36/);
  assert.match(promo, /rotationFor\(index, true\)/);
  assert.match(promoCss, /@media\(max-width:620px\)/);
  assert.match(promo, /querySelector\("\.quick-links"\)/);
  assert.doesNotMatch(promoCss, /\.gift-promo__teaser\{position:fixed/);
});

test("gift copy and WhatsApp message follow the selected site language", () => {
  assert.match(promo, /const LANGUAGE_KEY = "gotransfer-language"/);
  for (const language of ["ru", "tr", "en"]) assert.match(promo, new RegExp(`${language}: \\{`));
  assert.match(promo, /encodeURIComponent\(text\.message\(value\)\)/);
});

test("every public page loads the promotion once", () => {
  const pages = [
    "index.html",
    "routes.html",
    "services.html",
    "route-detail.html",
    "route-placeholder.html",
    "place-placeholder.html",
    "privacy.html",
  ];
  for (const page of pages) {
    const html = readFileSync(page, "utf8");
    assert.equal((html.match(/gift-promo\.js/g) || []).length, 1, page);
  }
  const chauffeur = readFileSync("chauffeur.js", "utf8");
  assert.equal((chauffeur.match(/gift-promo\.js/g) || []).length, 1);
});
