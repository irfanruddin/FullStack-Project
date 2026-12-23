import { useEffect } from "react";
import { useLocation } from "react-router-dom";

const pageMetadata = {
  "/": {
    title: "UrbanCart | Discover and shop online",
    description:
      "Discover products on UrbanCart, browse categories, compare options and shop from the storefront.",
  },
  "/products": {
    title: "Shop products | UrbanCart",
    description:
      "Browse UrbanCart products by category, price, rating and availability.",
  },
  "/search": {
    title: "Search products | UrbanCart",
    description: "Search UrbanCart products and browse matching results.",
  },
  "/about": {
    title: "About UrbanCart",
    description:
      "Learn about UrbanCart, its online shopping experience and the features available in the storefront.",
  },
  "/help": {
    title: "Help and support | UrbanCart",
    description:
      "Find help with UrbanCart accounts, orders, shopping, payments and reviews.",
  },
  "/privacy-policy": {
    title: "Privacy Policy | UrbanCart",
    description:
      "Read how UrbanCart handles information used by its accounts, shopping and order features.",
  },
  "/terms": {
    title: "Terms and Conditions | UrbanCart",
    description:
      "Read the terms that apply when using the UrbanCart storefront and its shopping features.",
  },
  "/contact": {
    title: "Contact UrbanCart",
    description:
      "Find UrbanCart contact information and guidance for questions about accounts and orders.",
  },
  "/login": {
    title: "Sign in | UrbanCart",
    description: "Sign in to your UrbanCart account.",
  },
  "/register": {
    title: "Create an account | UrbanCart",
    description: "Create an UrbanCart account to use customer shopping features.",
  },
  "/forgot-password": {
    title: "Reset your password | UrbanCart",
    description: "Request help recovering access to your UrbanCart account.",
  },
  "/cart": {
    title: "Your cart | UrbanCart",
    description: "Review items in your UrbanCart shopping cart.",
    robots: "noindex,follow",
  },
  "/checkout": {
    title: "Checkout | UrbanCart",
    description: "Review your order and continue through UrbanCart checkout.",
    robots: "noindex,follow",
  },
  "/payment": {
    title: "Payment | UrbanCart",
    description: "Complete or review payment for your UrbanCart order.",
    robots: "noindex,follow",
  },
  "/orders": {
    title: "Your orders | UrbanCart",
    description: "View and manage orders placed through your UrbanCart account.",
    robots: "noindex,follow",
  },
  "/wishlist": {
    title: "Your wishlist | UrbanCart",
    description: "View products saved to your UrbanCart wishlist.",
    robots: "noindex,follow",
  },
  "/order-confirmed": {
    title: "Order confirmation | UrbanCart",
    description: "View the confirmation details for your UrbanCart order.",
    robots: "noindex,follow",
  },
};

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
      robots: "noindex,follow",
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

    return { title, description, path, robots: "noindex,follow" };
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
      robots: "noindex,follow",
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

export function Seo({ title, description, path, robots = "index,follow" }) {
  useEffect(() => {
    const siteRoot = (
      import.meta.env.VITE_SITE_URL || window.location.origin
    ).replace(/\/+$/, "");
    const cleanDescription = description.replace(/\s+/g, " ").trim().slice(0, 160);
    const canonicalUrl = new URL(path || window.location.pathname, `${siteRoot}/`).href;
    const imageUrl = new URL("/og-image.png", `${siteRoot}/`).href;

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
    setMeta("property", "og:type", "website");
    setMeta("property", "og:site_name", "UrbanCart");
    setMeta("property", "og:title", title);
    setMeta("property", "og:description", cleanDescription);
    setMeta("property", "og:url", canonicalUrl);
    setMeta("property", "og:image", imageUrl);
    setMeta("property", "og:image:alt", "UrbanCart storefront in Soft Mist and Amber");
    setMeta("name", "twitter:card", "summary_large_image");
    setMeta("name", "twitter:title", title);
    setMeta("name", "twitter:description", cleanDescription);
    setMeta("name", "twitter:image", imageUrl);

    let canonical = document.head.querySelector('link[rel="canonical"]');
    if (!canonical) {
      canonical = document.createElement("link");
      canonical.rel = "canonical";
      document.head.appendChild(canonical);
    }
    canonical.href = canonicalUrl;
  }, [description, path, robots, title]);

  return null;
}

export default function SiteSeo() {
  const location = useLocation();
  const metadata = routeMetadata(location.pathname, location.search);

  return <Seo {...metadata} />;
}
