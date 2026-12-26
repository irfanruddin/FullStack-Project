import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import {
  cleanSeoDescription,
  DEFAULT_SITE_ROOT,
  getCanonicalUrlForSite,
  getOrganizationSchema,
  getProductSeoMetadata,
  getSiteRoot,
  pageMetadata,
} from "../src/seoMetadata.js";
import { resolveImageUrl } from "../src/imageUrl.js";

const siteRoot = getSiteRoot(process.env.VITE_SITE_URL || DEFAULT_SITE_ROOT);
const apiBase = (
  process.env.SITEMAP_API_URL ||
  process.env.VITE_API_URL ||
  "https://fullstack-project.ethiodeploy.app/api/v1"
).replace(/\/+$/, "");
const distPath = fileURLToPath(new URL("../dist/", import.meta.url));
const templatePath = resolve(distPath, "index.html");
const sitemapPath = resolve(distPath, "sitemap.xml");
const staticRoutes = [
  "/",
  "/products",
  "/about",
  "/help",
  "/contact",
  "/privacy-policy",
  "/terms",
];
const concurrency = 6;

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function replaceHeadElement(html, pattern, replacement) {
  let found = false;
  const updated = html.replace(pattern, () => {
    if (found) return "";
    found = true;
    return replacement;
  });
  if (found) return updated;
  return html.replace("</head>", `  ${replacement}\n  </head>`);
}

function setMeta(html, attribute, key, content) {
  const keyPattern = escapeRegExp(key);
  const pattern = new RegExp(
    `<meta\\b(?=[^>]*\\b${attribute}=["']${keyPattern}["'])[^>]*\\/?>`,
    "gi",
  );
  const tag = `<meta ${attribute}="${escapeHtml(key)}" content="${escapeHtml(content)}" />`;
  return replaceHeadElement(html, pattern, tag);
}

function removeMeta(html, attribute, key) {
  const keyPattern = escapeRegExp(key);
  const pattern = new RegExp(
    `<meta\\b(?=[^>]*\\b${attribute}=["']${keyPattern}["'])[^>]*\\/?>`,
    "gi",
  );
  return html.replace(pattern, "");
}

function setCanonical(html, url) {
  const pattern = /<link\b(?=[^>]*\brel=["']canonical["'])[^>]*\/?>/gi;
  const tag = `<link rel="canonical" href="${escapeHtml(url)}" />`;
  return replaceHeadElement(html, pattern, tag);
}

function removeCanonical(html) {
  return html.replace(
    /<link\b(?=[^>]*\brel=["']canonical["'])[^>]*\/?>/gi,
    "",
  );
}

function setTitle(html, title) {
  const tag = `<title>${escapeHtml(title)}</title>`;
  return replaceHeadElement(html, /<title\b[^>]*>[\s\S]*?<\/title>/gi, tag);
}

function setStructuredData(html, id, data) {
  const idPattern = escapeRegExp(id);
  const pattern = new RegExp(
    `<script\\b(?=[^>]*\\bdata-seo-schema=["']${idPattern}["'])[^>]*>[\\s\\S]*?<\\/script>`,
    "gi",
  );
  const json = JSON.stringify(data).replace(/</g, "\\u003c");
  const tag = `<script type="application/ld+json" data-seo-schema="${escapeHtml(id)}">${json}</script>`;
  return replaceHeadElement(html, pattern, tag);
}

function renderPage(template, metadata) {
  const canonicalUrl = getCanonicalUrlForSite(metadata.path, siteRoot);
  const description = cleanSeoDescription(metadata.description);
  const imageUrl = new URL(metadata.image || "/preview.jpg", `${siteRoot}/`).href;
  const imageAlt = metadata.imageAlt || "UrbanCart online shopping";
  const robots = metadata.robots || "index,follow";
  const title = metadata.title;
  const type = metadata.type || "website";

  let html = setTitle(template, title);
  html = setMeta(html, "name", "description", description);
  html = setMeta(html, "name", "robots", robots);
  html = setCanonical(html, canonicalUrl);
  html = setMeta(html, "property", "og:type", type);
  html = setMeta(html, "property", "og:site_name", "UrbanCart");
  html = setMeta(html, "property", "og:title", title);
  html = setMeta(html, "property", "og:description", description);
  html = setMeta(html, "property", "og:url", canonicalUrl);
  html = setMeta(html, "property", "og:image", imageUrl);
  html = setMeta(html, "property", "og:image:alt", imageAlt);
  html = setMeta(html, "name", "twitter:card", "summary_large_image");
  html = setMeta(html, "name", "twitter:title", title);
  html = setMeta(html, "name", "twitter:description", description);
  html = setMeta(html, "name", "twitter:image", imageUrl);
  html = setMeta(html, "name", "twitter:image:alt", imageAlt);

  if (type === "product") {
    html = removeMeta(html, "property", "og:image:width");
    html = removeMeta(html, "property", "og:image:height");
    html = removeMeta(html, "property", "og:image:type");
  }

  html = setStructuredData(
    html,
    "organization",
    getOrganizationSchema(siteRoot),
  );
  if (metadata.structuredData && metadata.schemaId) {
    html = setStructuredData(
      html,
      metadata.schemaId,
      metadata.structuredData,
    );
  }
  return html;
}

function renderNoindexShell(template) {
  let html = setTitle(template, "UrbanCart");
  html = setMeta(
    html,
    "name",
    "description",
    "This UrbanCart page is not available for search indexing.",
  );
  html = setMeta(html, "name", "robots", "noindex,nofollow");
  html = removeCanonical(html);
  html = removeMeta(html, "property", "og:url");
  return html;
}

async function fetchProduct(productId) {
  const response = await fetch(`${apiBase}/products/${productId}`);
  if (response.status === 404) return null;
  if (!response.ok) {
    throw new Error(
      `Product prerender request for ${productId} failed with HTTP ${response.status}.`,
    );
  }

  const product = await response.json();
  if (
    product?.id !== productId ||
    typeof product.name !== "string" ||
    !product.seller?.shop_name
  ) {
    throw new Error(`Product API returned invalid prerender data for ${productId}.`);
  }
  return product;
}

async function writeRoute(path, html) {
  const outputPath =
    path === "/"
      ? templatePath
      : resolve(distPath, `.${path}`, "index.html");
  await mkdir(dirname(outputPath), { recursive: true });
  await writeFile(outputPath, html, "utf8");
}

const template = await readFile(templatePath, "utf8");
const sitemap = await readFile(sitemapPath, "utf8");
const sitemapUrls = [...sitemap.matchAll(/<loc>(.*?)<\/loc>/gs)].map(
  ([, url]) => url.trim(),
);
const productIds = sitemapUrls
  .map((url) => new URL(url))
  .filter(
    (url) =>
      url.origin === siteRoot &&
      /^\/products\/\d+$/.test(url.pathname),
  )
  .map((url) => Number(url.pathname.split("/").pop()));

await writeFile(
  resolve(distPath, "noindex.html"),
  renderNoindexShell(template),
  "utf8",
);

for (const path of staticRoutes) {
  const metadata = pageMetadata[path];
  if (!metadata) {
    throw new Error(`Missing shared SEO metadata for public route ${path}.`);
  }
  await writeRoute(path, renderPage(template, { ...metadata, path }));
}

const productResults = new Array(productIds.length);
let nextIndex = 0;
async function fetchProductWorker() {
  while (nextIndex < productIds.length) {
    const index = nextIndex;
    nextIndex += 1;
    const id = productIds[index];
    const product = await fetchProduct(id);
    productResults[index] = product ? { id, product } : null;
  }
}

await Promise.all(
  Array.from(
    { length: Math.min(concurrency, productIds.length) },
    fetchProductWorker,
  ),
);

const publicProductUrls = [];
for (const result of productResults) {
  if (!result) continue;

  const { id, product } = result;
  const productImages = (Array.isArray(product.images) ? product.images : [])
    .map((image) => resolveImageUrl(image, apiBase))
    .filter(Boolean);
  const getCanonicalUrl = (path) =>
    getCanonicalUrlForSite(path, siteRoot);
  const metadata = getProductSeoMetadata(
    product,
    productImages,
    getCanonicalUrl,
  );
  await writeRoute(metadata.path, renderPage(template, metadata));
  publicProductUrls.push(`${siteRoot}${metadata.path}`);
}

const publicProductUrlSet = new Set(publicProductUrls);
const retainedUrls = sitemapUrls.filter((url) => {
  if (!url.startsWith(`${siteRoot}/products/`)) return true;
  return publicProductUrlSet.has(url);
});
const uniqueRetainedUrls = [...new Set(retainedUrls)];
const finalSitemap = [
  '<?xml version="1.0" encoding="UTF-8"?>',
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
  ...uniqueRetainedUrls.map((url) => `  <url><loc>${url}</loc></url>`),
  "</urlset>",
  "",
].join("\n");
await writeFile(sitemapPath, finalSitemap, "utf8");

console.log(
  `Prerendered ${staticRoutes.length} static routes and ${publicProductUrls.length} products; updated sitemap retains ${new Set(retainedUrls).size} URLs.`,
);
