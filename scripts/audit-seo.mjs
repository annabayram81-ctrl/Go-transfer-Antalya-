const origin = process.argv[2] || "https://gotransfer.my";
const sitemapUrl = new URL("/sitemap.xml", origin);
const xml = await (await fetch(sitemapUrl)).text();
const urls = [...xml.matchAll(/<loc>(.*?)<\/loc>/g)].map((match) => match[1]);

const rows = await Promise.all(urls.map(async (url) => {
  try {
    const response = await fetch(url);
    const html = await response.text();
    const canonical = html.match(/<link rel="canonical" href="([^"]+)/)?.[1] || "";
    return { url, status: response.status, canonical, ok: response.status === 200 && canonical === url };
  } catch (error) {
    return { url, status: 0, canonical: "", ok: false, error: error.message };
  }
}));

const failed = rows.filter((row) => !row.ok);
console.log(JSON.stringify({ total: rows.length, passed: rows.length - failed.length, failed }, null, 2));
if (failed.length) process.exitCode = 1;
