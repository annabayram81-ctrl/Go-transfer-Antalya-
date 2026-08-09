import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";

const locale = readFileSync("site-locale.js", "utf8");
const pages = readdirSync(".").filter((name) => name.endsWith(".html"));

test("configures the supplied Google Ads tag and WhatsApp conversion", () => {
  assert.match(locale, /AW-18353045092/);
  assert.match(locale, /AW-18353045092\/iyFCCL_p8N4cEOT8tK9E/);
  assert.match(locale, /window\.gtag\("event","conversion"/);
});

test("tracks only trusted user clicks on WhatsApp destinations", () => {
  assert.match(locale, /event\.isTrusted/);
  assert.match(locale, /event\.target\.closest\("a,button"\)/);
  assert.match(locale, /wa\.me/);
  assert.match(locale, /whatsapp\.com/);
  assert.match(locale, /__goTransferWhatsappConversionBound/);
});

test("every public page loads the shared tracking script exactly once", () => {
  for (const page of pages) {
    const html = readFileSync(page, "utf8");
    assert.equal((html.match(/site-locale\.js/g) || []).length, 1, page);
  }
});
