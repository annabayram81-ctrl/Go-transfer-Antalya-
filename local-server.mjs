import { createReadStream, existsSync, readFileSync, statSync } from "node:fs";
import { extname, join, normalize } from "node:path";
import { createServer } from "node:http";
import { routes, places } from "./route-data.js";
import { applySeoMetadata } from "./api/seo-html.js";

const root = process.cwd();
const port = Number(process.env.PORT || 4173);
const host = process.env.HOST || "127.0.0.1";
const placesBySlug = Object.fromEntries(places.map((place) => [place.slug, place]));

const contentTypes = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".svg": "image/svg+xml",
};

createServer((request, response) => {
  const url = new URL(request.url || "/", `http://localhost:${port}`);
  const routeMatch = url.pathname.match(/^\/routes\/([a-z0-9-]+)$/);
  const placeMatch = url.pathname.match(/^\/places\/([a-z0-9-]+)$/);

  if (routeMatch || placeMatch) {
    const item = routeMatch ? routes[routeMatch[1]] : placesBySlug[placeMatch[1]];
    if (!item) {
      response.writeHead(404, { "content-type": "text/html; charset=utf-8" });
      response.end('<!doctype html><html lang="ru"><head><meta name="robots" content="noindex, follow"><title>Страница не найдена — GoTransfer</title></head><body>Страница не найдена.</body></html>');
      return;
    }

    const type = routeMatch ? "routes" : "places";
    const templateName = routeMatch ? "route-detail.html" : "place-placeholder.html";
    const title = routeMatch ? `${item.title} | GoTransfer` : `${item.title}: что посмотреть | GoTransfer`;
    const html = applySeoMetadata(readFileSync(join(root, templateName), "utf8"), {
      title,
      description: item.seoDescription,
      robots: "index, follow",
      canonical: `https://gotransfer.my/${type}/${item.slug}`,
    });
    response.writeHead(200, { "content-type": "text/html; charset=utf-8" });
    response.end(request.method === "HEAD" ? "" : html);
    return;
  }

  const requestedPath =
    url.pathname === "/"
      ? "/index.html"
      : url.pathname.startsWith("/images/")
        ? `/public${url.pathname}`
        : url.pathname;
  const filePath = normalize(join(root, requestedPath));

  if (!filePath.startsWith(root) || !existsSync(filePath) || !statSync(filePath).isFile()) {
    response.writeHead(404, { "content-type": "text/plain; charset=utf-8" });
    response.end("Not found");
    return;
  }

  response.writeHead(200, {
    "content-type": contentTypes[extname(filePath)] || "application/octet-stream",
  });
  createReadStream(filePath).pipe(response);
}).listen(port, host, () => {
  console.log(`GoTransfer is running at http://${host}:${port}`);
});
