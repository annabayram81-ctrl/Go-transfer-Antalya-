import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const tracking = readFileSync("whatsapp-conversion.js", "utf8");
const publicPages = [
  "index.html",
  "services.html",
  "chauffeur.html",
  "routes.html",
  "route-detail.html",
  "route-placeholder.html",
  "place-placeholder.html",
  "privacy.html",
];

test("uses the supplied Google Ads WhatsApp conversion destination", () => {
  assert.match(tracking, /AW-18353045092\/iyFCCL_p8N4cEOT8tK9E/);
  assert.match(tracking, /window\.gtag\("event", "conversion"/);
});

test("tracks only trusted clicks on WhatsApp destinations", () => {
  assert.match(tracking, /event\.isTrusted/);
  assert.match(tracking, /event\.target\.closest\("a, button"\)/);
  assert.match(tracking, /wa\.me/);
  assert.match(tracking, /whatsapp\.com/);
  assert.doesNotMatch(tracking, /DOMContentLoaded[\s\S]*gtag_report_conversion/);
});

test("loads the single global WhatsApp conversion handler on every public page", () => {
  for (const page of publicPages) {
    const html = readFileSync(page, "utf8");
    assert.equal((html.match(/whatsapp-conversion\.js/g) || []).length, 1, page);
  }
});
