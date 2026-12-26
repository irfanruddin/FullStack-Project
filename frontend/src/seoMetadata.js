export const DEFAULT_SITE_ROOT = "https://urbancart-livid.vercel.app";

export const pageMetadata = {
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
    robots: "noindex,nofollow",
  },
  "/register": {
    title: "Create an account | UrbanCart",
    description: "Create an UrbanCart account to use customer shopping features.",
    robots: "noindex,nofollow",
  },
  "/forgot-password": {
    title: "Reset your password | UrbanCart",
    description: "Request help recovering access to your UrbanCart account.",
    robots: "noindex,nofollow",
  },
  "/cart": {
    title: "Your cart | UrbanCart",
    description: "Review items in your UrbanCart shopping cart.",
    robots: "noindex,nofollow",
  },
  "/checkout": {
    title: "Checkout | UrbanCart",
    description: "Review your order and continue through UrbanCart checkout.",
    robots: "noindex,nofollow",
  },
  "/payment": {
    title: "Payment | UrbanCart",
    description: "Complete or review payment for your UrbanCart order.",
    robots: "noindex,nofollow",
  },
  "/orders": {
    title: "Your orders | UrbanCart",
    description: "View and manage orders placed through your UrbanCart account.",
    robots: "noindex,nofollow",
  },
  "/wishlist": {
    title: "Your wishlist | UrbanCart",
    description: "View products saved to your UrbanCart wishlist.",
    robots: "noindex,nofollow",
  },
  "/order-confirmed": {
    title: "Order confirmation | UrbanCart",
    description: "View the confirmation details for your UrbanCart order.",
    robots: "noindex,nofollow",
  },
};

export function getSiteRoot(siteUrl = DEFAULT_SITE_ROOT) {
  return (siteUrl || DEFAULT_SITE_ROOT).replace(/\/+$/, "");
}

export function getCanonicalUrlForSite(path, siteRoot = DEFAULT_SITE_ROOT) {
  return new URL(path, `${getSiteRoot(siteRoot)}/`).href;
}

export function cleanSeoDescription(description) {
  return description.replace(/\s+/g, " ").trim().slice(0, 160);
}

export function getOrganizationSchema(siteRoot = DEFAULT_SITE_ROOT) {
  const root = getSiteRoot(siteRoot);
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: "UrbanCart",
    url: root,
  };
}

export function getProductSeoMetadata(product, images, getCanonicalUrl) {
  const productUrl = getCanonicalUrl(`/products/${product.id}`);
  const availability = {
    in_stock: "InStock",
    low_stock: "LimitedAvailability",
    out_of_stock: "OutOfStock",
  }[product.stock_status];
  const ratingValue = Number(product.avg_rating);
  const reviewCount = Number(product.review_count);
  const hasAggregateRating =
    Number.isFinite(ratingValue) &&
    ratingValue >= 1 &&
    ratingValue <= 5 &&
    Number.isInteger(reviewCount) &&
    reviewCount > 0;
  const breadcrumbCategory =
    product.parent_category ||
    (product.category_id && product.category
      ? { id: product.category_id, name: product.category }
      : null);
  const productSchema = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Product",
        "@id": `${productUrl}#product`,
        url: productUrl,
        productID: String(product.id),
        name: product.name,
        ...(product.description?.trim()
          ? { description: product.description }
          : {}),
        ...(images.length ? { image: images } : {}),
        ...(hasAggregateRating
          ? {
              aggregateRating: {
                "@type": "AggregateRating",
                ratingValue,
                reviewCount,
              },
            }
          : {}),
        offers: {
          "@type": "Offer",
          url: productUrl,
          priceCurrency: "INR",
          price: Number(product.price),
          seller: {
            "@type": "Organization",
            name: product.seller.shop_name,
          },
          ...(availability
            ? { availability: `https://schema.org/${availability}` }
            : {}),
        },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { name: "Home", url: getCanonicalUrl("/") },
          ...(breadcrumbCategory
            ? [
                {
                  name: breadcrumbCategory.name,
                  url: getCanonicalUrl(`/category/${breadcrumbCategory.id}`),
                },
              ]
            : []),
          { name: product.name, url: productUrl },
        ].map((item, index) => ({
          "@type": "ListItem",
          position: index + 1,
          name: item.name,
          item: item.url,
        })),
      },
    ],
  };

  return {
    title: `${product.name} | Shop online at UrbanCart`,
    description:
      product.description ||
      `View ${product.name} details and shopping information on UrbanCart.`,
    path: `/products/${product.id}`,
    image: images[0],
    imageAlt: product.name,
    type: "product",
    structuredData: productSchema,
    schemaId: "product",
  };
}
