import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import {
  cleanSeoDescription,
  getCanonicalUrlForSite,
  getOrganizationSchema,
  getSiteRoot,
  pageMetadata,
} from "../seoMetadata";

const siteRoot = getSiteRoot(import.meta.env.VITE_SITE_URL);

function routeMetadata(pathname, search) {
  const path = pathname.replace(/\/+$/, "") || "/";
  const params = new URLSearchParams(search);

  if (path === "/products" || path === "/search") {
    const query = params.get("q")?.trim();
    const hasFilters = [...params.keys()].some((key) =>
      [
        "q",
        "category_id",
        "sub_id",
        "min_price",
        "max_price",
        "rating",
        "stock",
        "in_stock",
        "seller_id",
        "sort",
        "page",
      ].includes(key),
    );

    return {
      ...(pageMetadata[path] || pageMetadata["/products"]),
      ...(query
        ? {
            title: `Search results for “${query}” | UrbanCart`,
            description: `Browse UrbanCart products matching “${query}”.`,
          }
        : {}),
      path: "/products",
      robots: path === "/search" || hasFilters ? "noindex,follow" : "index,follow",
    };
  }

  if (/^\/products\/[^/]+\/review$/.test(path)) {
    return {
      title: "Write a product review | UrbanCart",
      description: "Write a review for a product you purchased on UrbanCart.",
      path,
      robots: "noindex,nofollow",
    };
  }

  if (/^\/products\/[^/]+$/.test(path)) {
    return {
      title: "Product details | UrbanCart",
      description: "View product details and shopping information on UrbanCart.",
      path,
    };
  }

  if (/^\/category\/[^/]+$/.test(path)) {
    return {
      title: "Shop this category | UrbanCart",
      description: "Browse products in this UrbanCart category.",
      path,
    };
  }

  if (path === "/account" || path.startsWith("/account/")) {
    let title = "Your account | UrbanCart";
    let description = "Manage your UrbanCart account and customer preferences.";

    if (path.startsWith("/account/addresses")) {
      title = path.endsWith("/new")
        ? "Add a delivery address | UrbanCart"
        : path.endsWith("/edit")
          ? "Edit a delivery address | UrbanCart"
          : "Your delivery addresses | UrbanCart";
      description = "Manage delivery addresses saved to your UrbanCart account.";
    } else if (path.includes("profile")) {
      title = "Your profile | UrbanCart";
      description = "View and update your UrbanCart account profile.";
    }

    return { title, description, path, robots: "noindex,nofollow" };
  }

  if (path === "/admin/login") {
    return {
      title: "Administrator sign in | UrbanCart",
      description: "Sign in to the UrbanCart administration area.",
      path,
      robots: "noindex,nofollow",
    };
  }

  if (path === "/admin" || path.startsWith("/admin/")) {
    const section = path.split("/")[2];
    return {
      title: section
        ? `${section.replace(/-/g, " ").replace(/\b\w/g, (letter) => letter.toUpperCase())} administration | UrbanCart`
        : "Admin dashboard | UrbanCart",
      description: "Manage UrbanCart store operations.",
      path,
      robots: "noindex,nofollow",
    };
  }

  if (path === "/seller" || path.startsWith("/seller/")) {
    const section = path.split("/")[2];
    return {
      title: section
        ? `${section.replace(/-/g, " ").replace(/\b\w/g, (letter) => letter.toUpperCase())} | UrbanCart Seller`
        : "Seller dashboard | UrbanCart",
      description: "Manage seller activities on UrbanCart.",
      path,
      robots: "noindex,nofollow",
    };
  }

  if (path === "/reset-password") {
    return {
      title: "Choose a new password | UrbanCart",
      description: "Set a new password for your UrbanCart account.",
      path,
      robots: "noindex,nofollow",
    };
  }

  if (pageMetadata[path]) {
    return { ...pageMetadata[path], path };
  }

  return {
    title: "Page not found | UrbanCart",
    description: "This page could not be found on UrbanCart.",
    path,
    robots: "noindex,follow",
  };
}

export function getCanonicalUrl(path) {
  return getCanonicalUrlForSite(path, siteRoot);
}

export function Seo({
  title,
  description,
  path,
  robots = "index,follow",
  image,
  imageAlt = "UrbanCart online shopping",
  type = "website",
  structuredData = getOrganizationSchema(siteRoot),
  schemaId = "organization",
}) {
  const canonicalUrl = getCanonicalUrl(path || window.location.pathname);
  const jsonLd = JSON.stringify(structuredData).replace(/</g, "\\u003c");

  useEffect(() => {
    const cleanDescription = cleanSeoDescription(description);
    const imageUrl = new URL(image || "/preview.jpg", `${siteRoot}/`).href;

    document.title = title;

    const setMeta = (attribute, key, content) => {
      let element = document.head.querySelector(`meta[${attribute}="${key}"]`);
      if (!element) {
        element = document.createElement("meta");
        element.setAttribute(attribute, key);
        document.head.appendChild(element);
      }
      element.setAttribute("content", content);
    };

    setMeta("name", "description", cleanDescription);
    setMeta("name", "robots", robots);
    setMeta("property", "og:type", type);
    setMeta("property", "og:site_name", "UrbanCart");
    setMeta("property", "og:title", title);
    setMeta("property", "og:description", cleanDescription);
    setMeta("property", "og:url", canonicalUrl);
    setMeta("property", "og:image", imageUrl);
    setMeta("property", "og:image:alt", imageAlt);
    setMeta("name", "twitter:card", "summary_large_image");
    setMeta("name", "twitter:title", title);
    setMeta("name", "twitter:description", cleanDescription);
    setMeta("name", "twitter:image", imageUrl);
    setMeta("name", "twitter:image:alt", imageAlt);

    let canonical = document.head.querySelector('link[rel="canonical"]');
    if (!canonical) {
      canonical = document.createElement("link");
      canonical.rel = "canonical";
      document.head.appendChild(canonical);
    }
    canonical.href = canonicalUrl;

    let schema = document.head.querySelector(
      `script[data-seo-schema="${schemaId}"]`,
    );
    if (!schema) {
      schema = document.createElement("script");
      schema.type = "application/ld+json";
      schema.setAttribute("data-seo-schema", schemaId);
      document.head.appendChild(schema);
    }
    schema.textContent = jsonLd;

    return () => {
      document.head
        .querySelector(`script[data-seo-schema="${schemaId}"]`)
        ?.remove();
    };
  }, [
    description,
    image,
    imageAlt,
    jsonLd,
    path,
    robots,
    schemaId,
    title,
    type,
    canonicalUrl,
  ]);

  return null;
}

export default function SiteSeo() {
  const location = useLocation();
  const metadata = routeMetadata(location.pathname, location.search);

  return <Seo {...metadata} />;
}
