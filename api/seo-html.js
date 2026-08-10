const escapeHtml = (value) =>
  String(value)
    .replaceAll("&", "&amp;")
    .replaceAll('"', "&quot;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");

export function applySeoMetadata(template, { title, description, robots, canonical }) {
  let html = template
    .replace(/<title>[\s\S]*?<\/title>/i, `<title>${escapeHtml(title)}</title>`)
    .replace(
      /<meta\s+name="description"\s+content="[^"]*"\s*\/?>/i,
      `<meta name="description" content="${escapeHtml(description)}" />`,
    );

  const robotsTag = `<meta name="robots" content="${escapeHtml(robots)}" />`;
  html = /<meta\s+name="robots"[^>]*>/i.test(html)
    ? html.replace(/<meta\s+name="robots"[^>]*>/i, robotsTag)
    : html.replace(/(<meta\s+name="description"[^>]*>)/i, `${robotsTag}\n    $1`);

  const currentCanonical = html.match(/<link[^>]+rel="canonical"[^>]*>/i)?.[0] || "";
  const canonicalId = currentCanonical.match(/\sid="([^"]+)"/i)?.[1];
  const canonicalTag = `<link${canonicalId ? ` id="${escapeHtml(canonicalId)}"` : ""} rel="canonical" href="${escapeHtml(canonical)}" />`;
  html = /<link[^>]+rel="canonical"[^>]*>/i.test(html)
    ? html.replace(/<link[^>]+rel="canonical"[^>]*>/i, canonicalTag)
    : html.replace(/(<\/title>)/i, `$1\n    ${canonicalTag}`);

  return html;
}
