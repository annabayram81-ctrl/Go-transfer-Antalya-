import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { places } from "../route-data.js";
import { applySeoMetadata } from "./seo-html.js";

const templatePath = join(process.cwd(), "place-placeholder.html");
const placesBySlug = Object.fromEntries(places.map((place) => [place.slug, place]));

export default async function handler(req, res) {
  const requestedSlug = Array.isArray(req.query?.slug) ? req.query.slug[0] : req.query?.slug;
  const slug = typeof requestedSlug === "string" && /^[a-z0-9-]+$/.test(requestedSlug) ? requestedSlug : "";
  const place = placesBySlug[slug];

  if (!place) {
    res.setHeader("Content-Type", "text/html; charset=utf-8");
    res.status(404).send('<!doctype html><html lang="ru"><head><meta name="robots" content="noindex, follow"><title>Место не найдено — GoTransfer</title></head><body>Место не найдено.</body></html>');
    return;
  }

  const canonical = `https://gotransfer.my/places/${place.slug}`;
  const template = await readFile(templatePath, "utf8");
  const html = applySeoMetadata(template, {
    title: `${place.title}: что посмотреть | GoTransfer`,
    description: place.seoDescription,
    robots: "index, follow",
    canonical,
  });

  res.setHeader("Content-Type", "text/html; charset=utf-8");
  res.setHeader("Cache-Control", "public, max-age=0, must-revalidate");
  res.status(200).send(req.method === "HEAD" ? "" : html);
}
