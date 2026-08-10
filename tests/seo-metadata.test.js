import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import routeHandler from "../api/route-page.js";
import placeHandler from "../api/place-page.js";

function render(handler, slug) {
  return new Promise((resolve) => {
    const result = { statusCode: 200, headers: {} };
    const res = {
      setHeader(name, value) { result.headers[name] = value; },
      status(code) { result.statusCode = code; return this; },
      send(body) { result.body = body; resolve(result); },
    };
    handler({ query: { slug }, method: "GET" }, res);
  });
}

function metadata(html) {
  return {
    title: html.match(/<title>(.*?)<\/title>/s)?.[1],
    description: html.match(/<meta[^>]*name="description"[^>]*content="([^"]*)"/s)?.[1],
    robots: html.match(/<meta[^>]*name="robots"[^>]*content="([^"]*)"/s)?.[1],
    canonical: html.match(/<link(?: id="[^"]+")? rel="canonical" href="([^"]*)"/s)?.[1],
  };
}

test("route responses contain unique server-rendered SEO metadata", async () => {
  const belek = metadata((await render(routeHandler, "belek")).body);
  const kemer = metadata((await render(routeHandler, "kemer")).body);
  assert.match(belek.title, /Белек/);
  assert.match(kemer.title, /Кемер/);
  assert.notEqual(belek.title, kemer.title);
  assert.notEqual(belek.description, kemer.description);
  assert.equal(belek.robots, "index, follow");
  assert.equal(belek.canonical, "https://gotransfer.my/routes/belek");
  assert.equal(kemer.canonical, "https://gotransfer.my/routes/kemer");
});

test("place responses contain unique server-rendered SEO metadata", async () => {
  const duden = metadata((await render(placeHandler, "lower-duden")).body);
  const perge = metadata((await render(placeHandler, "perge")).body);
  assert.match(duden.title, /Нижний Дюден/);
  assert.match(perge.title, /Перге/);
  assert.notEqual(duden.description, perge.description);
  assert.equal(duden.robots, "index, follow");
  assert.equal(duden.canonical, "https://gotransfer.my/places/lower-duden");
  assert.equal(perge.canonical, "https://gotransfer.my/places/perge");
});

test("unknown dynamic slugs return a noindex 404", async () => {
  const route = await render(routeHandler, "not-a-route");
  const place = await render(placeHandler, "not-a-place");
  assert.equal(route.statusCode, 404);
  assert.equal(place.statusCode, 404);
  assert.match(route.body, /noindex, follow/);
  assert.match(place.body, /noindex, follow/);
});

test("homepage has descriptive static SEO metadata", () => {
  const home = readFileSync("index.html", "utf8");
  const seo = metadata(home);
  assert.equal(seo.title, "Трансфер из аэропорта Антальи — GoTransfer");
  assert.match(seo.description, /Белек/);
  assert.equal(seo.robots, "index, follow");
  assert.equal(seo.canonical, "https://gotransfer.my/");
});
