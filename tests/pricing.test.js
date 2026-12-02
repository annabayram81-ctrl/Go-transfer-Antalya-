import test from "node:test";
import assert from "node:assert/strict";

await import("../pricing.js");

const {
  LONG_DISTANCE_RATE,
  LONG_DISTANCE_THRESHOLD_KM,
  CITY_FARE_DISTANCE_KM,
  OUTER_CITY_MINIMUM_PRICE,
  OUTER_CITY_SURCHARGE,
  MINIMUM_TRANSFER_PRICE,
  calculateDistanceSubtotal,
  calculateTransferPrice,
} = globalThis.GoTransferPricing;

const standardTier = { min: 1, max: 3, base: 24.13, perKm: 0.49 };

test("uses 35 euros only for short city trips and 40 euros beyond them", () => {
  assert.equal(MINIMUM_TRANSFER_PRICE, 35);
  assert.equal(CITY_FARE_DISTANCE_KM, 16);
  assert.equal(OUTER_CITY_MINIMUM_PRICE, 40);
  assert.equal(OUTER_CITY_SURCHARGE, 5);
  assert.equal(calculateTransferPrice(standardTier, 0, 2), 35);
  assert.equal(calculateTransferPrice(standardTier, 16, 2), 35);
  assert.equal(calculateTransferPrice(standardTier, 17.1, 2), 40);
});

test("uses the existing calculation through 100 km", () => {
  assert.equal(LONG_DISTANCE_THRESHOLD_KM, 100);

  for (const distanceKm of [0, 50, 80, 100]) {
    assert.equal(
      calculateDistanceSubtotal(standardTier, distanceKm),
      standardTier.base + distanceKm * standardTier.perKm,
    );
  }
});

test("charges only kilometres above 100 km at the long-distance rate", () => {
  assert.equal(LONG_DISTANCE_RATE, 1.25);
  assert.equal(calculateDistanceSubtotal(standardTier, 120), 24.13 + 100 * 0.49 + 20 * 1.25);
  assert.equal(calculateDistanceSubtotal(standardTier, 150), 24.13 + 100 * 0.49 + 50 * 1.25);
});

test("keeps the 100 km boundary continuous", () => {
  const atThreshold = calculateDistanceSubtotal(standardTier, 100);
  const oneKmAfter = calculateDistanceSubtotal(standardTier, 101);

  assert.equal(oneKmAfter - atThreshold, LONG_DISTANCE_RATE);
  assert.equal(calculateTransferPrice(standardTier, 100, 2), 75);
  assert.equal(calculateTransferPrice(standardTier, 101, 2), 75);
});

test("adds the outer-city surcharge to the Antalya Airport to Kaş price", () => {
  assert.equal(calculateTransferPrice(standardTier, 203.5, 2), 205);
});

test("preserves tariff multipliers and large-group passenger coefficients", () => {
  const multipliedTier = { base: 32.57, perKm: 0.515, multiplier: 1.1, extraPassengerRate: 0.2 };
  const subtotal = calculateDistanceSubtotal(multipliedTier, 120);
  const expected = Math.max(OUTER_CITY_MINIMUM_PRICE, Math.ceil((subtotal * 1.1 * 1.6) / 5) * 5);

  assert.equal(calculateTransferPrice(multipliedTier, 120, 12), expected);
});
