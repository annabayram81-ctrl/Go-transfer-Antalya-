import { readFile } from "node:fs/promises";
import { join } from "node:path";

const templatePath = join(process.cwd(), "place-placeholder.html");
const canonicalPattern = /(<link id="placeCanonical" rel="canonical" href=")[^"]+(" \/>)/;

export default async function handler(req, res) {
  const requestedSlug = Array.isArray(req.query?.slug) ? req.query.slug[0] : req.query?.slug;
  const slug = typeof requestedSlug === "string" && /^[a-z0-9-]+$/.test(requestedSlug)
    ? requestedSlug
    : "lower-duden";
  const canonical = `https://gotransfer.my/places/${slug}`;
  const template = await readFile(templatePath, "utf8");
  const html = template.replace(canonicalPattern, `$1${canonical}$2`);

  res.setHeader("Content-Type", "text/html; charset=utf-8");
  res.setHeader("Cache-Control", "public, max-age=0, must-revalidate");
  res.status(200).send(req.method === "HEAD" ? "" : html);
}
