import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { blogArticles } from "../blog-seo-data.js";

const origin = "https://gotransfer.my";
const templatePath = join(process.cwd(), "blog-article.html");

function first(value) { return Array.isArray(value) ? value[0] : value; }
function escapeHtml(value) {
  return String(value ?? "").replaceAll("&", "&amp;").replaceAll('"', "&quot;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
}

export default async function handler(req, res) {
  const slug = /^[a-z0-9-]+$/.test(first(req.query?.slug) || "") ? first(req.query.slug) : "";
  const article = blogArticles[slug];
  if (!article) {
    res.setHeader("Content-Type", "text/html; charset=utf-8");
    res.status(404).send("<!doctype html><html lang=\"ru\"><head><meta name=\"robots\" content=\"noindex\"><title>Статья не найдена</title></head><body><h1>Статья не найдена</h1><a href=\"/blog?lang=ru\">Вернуться в блог</a></body></html>");
    return;
  }

  const canonical = `${origin}/blog/${slug}`;
  const template = await readFile(templatePath, "utf8");
  const html = template
    .replace(/<title>.*?<\/title>/s, `<title>${escapeHtml(article.title)} | Go Transfer Antalya</title>`)
    .replace(/(<meta\s+(?:[^>]*?\s)?name="description"\s+content=")[^"]*("[^>]*>)/s, `$1${escapeHtml(article.description)}$2`)
    .replace(/<link rel="canonical" href="[^"]+"\s*\/?>/, `<link rel="canonical" href="${canonical}">`)
    .replace("</head>", `    <meta name="robots" content="index, follow">\n    <meta property="og:type" content="article">\n    <meta property="og:title" content="${escapeHtml(article.title)}">\n    <meta property="og:description" content="${escapeHtml(article.description)}">\n    <meta property="og:url" content="${canonical}">\n  </head>`);

  res.setHeader("Content-Type", "text/html; charset=utf-8");
  res.setHeader("Cache-Control", "public, s-maxage=3600, stale-while-revalidate=86400");
  if (req.method === "HEAD") res.status(200).send("");
  else res.status(200).send(html);
}
