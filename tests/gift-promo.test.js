import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";

const promo = readFileSync("gift-promo.js", "utf8");
const locale = readFileSync("site-locale.js", "utf8");

test("gift wheel keeps the intended ten-sector distribution", () => {
  const match = promo.match(/const sectors = \[([^\]]+)\]/);
  assert.ok(match);
  const sectors = match[1].split(",").map((value) => Number(value.trim()));
  assert.deepEqual(
    Object.fromEntries([5, 10, 15, 20].map((discount) => [discount, sectors.filter((value) => value === discount).length])),
    { 5: 4, 10: 3, 15: 2, 20: 1 },
  );
});

test("gift promotion loads once on every public page without Google tag", () => {
  assert.equal((locale.match(/gift-promo\.js/g) || []).length, 1);
  assert.doesNotMatch(locale, /googletagmanager|AW-18353045092/);
  for (const page of readdirSync(".").filter((name) => name.endsWith(".html"))) {
    assert.equal((readFileSync(page, "utf8").match(/site-locale\.js/g) || []).length, 1, page);
  }
});

test("coupon persists and WhatsApp receives the won discount", () => {
  assert.match(promo, /localStorage\.setItem\(STORAGE_KEY/);
  assert.match(promo, /document\.cookie =/);
  assert.match(promo, /wa\.me/);
});
