import { readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

const siteRoot = "https://urbancart-livid.vercel.app";
const apiBase = (
  process.env.SITEMAP_API_URL ||
  process.env.VITE_API_URL ||
  "https://fullstack-project.ethiodeploy.app/api/v1"
).replace(/\/+$/, "");
const publicSitemapPath = fileURLToPath(
  new URL("../public/sitemap.xml", import.meta.url),
);
const outputPath = resolve("dist", "sitemap.xml");
const pageSize = 48;

async function fetchProducts(page) {
  const url = new URL(`${apiBase}/products`);
  url.searchParams.set("page", String(page));
  url.searchParams.set("limit", String(pageSize));

  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(
      `Product sitemap request failed with HTTP ${response.status} for page ${page}.`,
    );
  }

  const data = await response.json();
  if (
    !data ||
    !Array.isArray(data.items) ||
    !Number.isInteger(data.pages) ||
    data.pages < 1
  ) {
    throw new Error(`Product sitemap API returned an invalid response for page ${page}.`);
  }

  return data;
}

function escapeXml(value) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

const sourceSitemap = await readFile(publicSitemapPath, "utf8");
const existingUrls = [...sourceSitemap.matchAll(/<loc>(.*?)<\/loc>/gs)].map(
  ([, url]) => url.trim(),
);
const requiredUrls = [
  `${siteRoot}/`,
  `${siteRoot}/products`,
  `${siteRoot}/about`,
  `${siteRoot}/help`,
  `${siteRoot}/privacy-policy`,
  `${siteRoot}/terms`,
  `${siteRoot}/contact`,
];
for (const url of requiredUrls) {
  if (!existingUrls.includes(url)) {
    throw new Error(`The existing public sitemap is missing ${url}.`);
  }
}

const urls = new Set(existingUrls);
const firstPage = await fetchProducts(1);
const pages = firstPage.pages;
if (pages > 10000) {
  throw new Error(`Product sitemap API returned an unreasonable page count: ${pages}.`);
}

function addProductUrls(data, page) {
  for (const product of data.items) {
    if (!Number.isSafeInteger(product?.id) || product.id < 1) {
      throw new Error(`Product sitemap API returned an invalid product ID on page ${page}.`);
    }
    urls.add(`${siteRoot}/products/${product.id}`);
  }
}

addProductUrls(firstPage, 1);
for (let page = 2; page <= pages; page += 1) {
  const data = await fetchProducts(page);
  if (data.pages !== pages) {
    throw new Error("Product sitemap API pagination changed during generation.");
  }
  addProductUrls(data, page);
}

const sitemap = [
  '<?xml version="1.0" encoding="UTF-8"?>',
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
  ...[...urls].map((url) => `  <url><loc>${escapeXml(url)}</loc></url>`),
  "</urlset>",
  "",
].join("\n");

await writeFile(outputPath, sitemap, "utf8");
console.log(
  `Generated ${outputPath} with ${existingUrls.length} existing URLs and ${
    urls.size - existingUrls.length
  } unique product URLs.`,
);
