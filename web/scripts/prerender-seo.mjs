import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const SITE = "https://koskidex.martin-trajkovski.it";
const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const DIST = join(ROOT, "dist");
const { meta } = JSON.parse(readFileSync(join(ROOT, "src/locales/en.json"), "utf8"));

const routes = {
  "/": { title: meta.home_title, description: meta.home_desc },
  "/docs": { title: meta.docs_title, description: meta.docs_desc },
};

const esc = (s) =>
  s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

const swap = (html, re, tag) => {
  if (!re.test(html)) throw new Error(`prerender-seo: ${re} not found in dist/index.html`);
  return html.replace(re, () => tag);
};

const metaRe = (attr, name) => new RegExp(`<meta\\s+${attr}="${name}"[^>]*?/?>`);

const render = (html, { title, description, url }) => {
  const t = esc(title);
  const d = esc(description);
  html = swap(html, /<title>[\s\S]*?<\/title>/, `<title>${t}</title>`);
  html = swap(html, metaRe("name", "description"), `<meta name="description" content="${d}" />`);
  html = swap(html, metaRe("property", "og:title"), `<meta property="og:title" content="${t}" />`);
  html = swap(html, metaRe("property", "og:description"), `<meta property="og:description" content="${d}" />`);
  html = swap(html, metaRe("property", "twitter:title"), `<meta property="twitter:title" content="${t}" />`);
  html = swap(html, metaRe("property", "twitter:description"), `<meta property="twitter:description" content="${d}" />`);
  html = swap(html, metaRe("property", "og:url"), url ? `<meta property="og:url" content="${url}" />` : "");
  html = swap(html, metaRe("property", "twitter:url"), url ? `<meta property="twitter:url" content="${url}" />` : "");
  html = swap(
    html,
    /<link\s+rel="canonical"[^>]*?\/?>/,
    url ? `<link rel="canonical" href="${url}" />` : `<meta name="robots" content="noindex" />`,
  );
  return html;
};

const base = readFileSync(join(DIST, "index.html"), "utf8");

for (const [route, { title, description }] of Object.entries(routes)) {
  const outDir = join(DIST, route);
  mkdirSync(outDir, { recursive: true });
  writeFileSync(join(outDir, "index.html"), render(base, { title, description, url: SITE + route }));
  console.log(`prerendered ${route}`);
}

writeFileSync(
  join(DIST, "404.html"),
  render(base, { title: meta.not_found_title, description: meta.not_found_desc }),
);
console.log("prerendered 404.html");
