import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { routes } from "../route-data.js";
import { applySeoMetadata } from "./seo-html.js";

const templatePath = join(process.cwd(), "route-detail.html");

export default async function handler(req, res) {
  const requestedSlug = Array.isArray(req.query?.slug) ? req.query.slug[0] : req.query?.slug;
  const slug = typeof requestedSlug === "string" && /^[a-z0-9-]+$/.test(requestedSlug)
    ? requestedSlug
    : "";
  const route = routes[slug];

  if (!route) {
    res.setHeader("Content-Type", "text/html; charset=utf-8");
    res.status(404).send('<!doctype html><html lang="ru"><head><meta name="robots" content="noindex, follow"><title>Маршрут не найден — GoTransfer</title></head><body>Маршрут не найден.</body></html>');
    return;
  }

  const canonical = `https://gotransfer.my/routes/${route.slug}`;
  const template = await readFile(templatePath, "utf8");
  const html = applySeoMetadata(template, {
    title: `${route.title} | GoTransfer`,
    description: route.seoDescription,
    robots: "index, follow",
    canonical,
  });

  res.setHeader("Content-Type", "text/html; charset=utf-8");
  res.setHeader("Cache-Control", "public, max-age=0, must-revalidate");
  res.status(200).send(req.method === "HEAD" ? "" : html);
}
