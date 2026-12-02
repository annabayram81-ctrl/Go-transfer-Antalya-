import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

test("blog topic cards link only to published articles", async () => {
  const source = await readFile(new URL("../blog-family.js", import.meta.url), "utf8");

  assert.match(source, /"our-first-car-gotransfer-story", "what-happens-after-booking-transfer"/);
  assert.match(source, /href="\/blog\/\$\{published\[index\]\}\?lang=\$\{language\(\)\}"/);
  assert.doesNotMatch(source, /\/stories\/our-first-car-gotransfer-story/);
  assert.match(source, /class="is-upcoming"/);
  assert.match(source, /current\.soon/);
});

test("the first-arrival welcome story is published in the blog and article page", async () => {
  const [blog, article, story] = await Promise.all([
    readFile(new URL("../blog.html", import.meta.url), "utf8"),
    readFile(new URL("../blog-article.html", import.meta.url), "utf8"),
    readFile(new URL("../first-arrival-welcome-story.js", import.meta.url), "utf8"),
  ]);

  assert.match(blog, /first-arrival-welcome-story\.js/);
  assert.match(article, /first-arrival-welcome-story\.js/);
  assert.match(story, /slug: "how-we-welcome-first-time-guests"/);
  assert.match(story, /Как мы встречаем гостей, которые впервые прилетают в Турцию/);
  assert.match(await readFile(new URL("../blog-family.js", import.meta.url), "utf8"), /"how-we-welcome-first-time-guests"/);
});

test("the family favorite places story is published and linked as the next topic", async () => {
  const [blog, article, family, story] = await Promise.all([
    readFile(new URL("../blog.html", import.meta.url), "utf8"),
    readFile(new URL("../blog-article.html", import.meta.url), "utf8"),
    readFile(new URL("../blog-family.js", import.meta.url), "utf8"),
    readFile(new URL("../family-favorite-places-story.js", import.meta.url), "utf8"),
  ]);

  assert.match(blog, /family-favorite-places-story\.js/);
  assert.match(article, /family-favorite-places-story\.js/);
  assert.match(family, /"places-in-turkey-our-family-loves"/);
  assert.match(story, /Четыре места рядом с Антальей, которые любит наша семья/);
});

test("the privacy-safe real transfer stories are published in every supported language", async () => {
  const [blog, article, family, story, seo] = await Promise.all([
    readFile(new URL("../blog.html", import.meta.url), "utf8"),
    readFile(new URL("../blog-article.html", import.meta.url), "utf8"),
    readFile(new URL("../blog-family.js", import.meta.url), "utf8"),
    readFile(new URL("../real-transfer-stories.js", import.meta.url), "utf8"),
    readFile(new URL("../blog-seo-data.js", import.meta.url), "utf8"),
  ]);

  for (const source of [blog, article]) assert.match(source, /real-transfer-stories\.js/);
  for (const source of [blog, article, family, story, seo]) assert.match(source, /real-transfer-stories-with-guest-privacy/);
  for (const language of ["ru", "en", "tr", "de", "ar"]) assert.match(story, new RegExp(`\\n      ${language}: \\[`));
  assert.match(story, /трансфер из аэропорта Анталии/);
  assert.match(story, /no individual guest can be identified/);
});

test("the Turkey travel checklist is published with multilingual SEO content", async () => {
  const [blog, article, family, story, seo] = await Promise.all([
    readFile(new URL("../blog.html", import.meta.url), "utf8"),
    readFile(new URL("../blog-article.html", import.meta.url), "utf8"),
    readFile(new URL("../blog-family.js", import.meta.url), "utf8"),
    readFile(new URL("../turkey-travel-checklist-story.js", import.meta.url), "utf8"),
    readFile(new URL("../blog-seo-data.js", import.meta.url), "utf8"),
  ]);

  for (const source of [blog, article]) assert.match(source, /turkey-travel-checklist-story\.js/);
  for (const source of [blog, article, family, story, seo]) assert.match(source, /turkey-travel-checklist-before-flight/);
  for (const language of ["ru", "en", "tr", "de", "ar"]) assert.match(story, new RegExp(`\\n      ${language}: \\[`));
  assert.match(story, /Перед поездкой в Турцию: практический чек-лист туриста/);
  assert.match(story, /трансфер из аэропорта Антальи/);
  assert.match(story, /one hour of free Wi-Fi/);
});
