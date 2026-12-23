import { useEffect, useState } from "react";
import { Link, useSearchParams, useNavigate, useLocation } from "react-router-dom";
import { api } from "../api";
import ProductCard from "./ProductCard";
import { Seo } from "./Seo";
import Pagination from "./Pagination";
import { ErrorBox } from "./ui";

function priceRangeError(min, max) {
  const minimum = min === "" ? null : Number(min);
  const maximum = max === "" ? null : Number(max);
  if (
    (minimum !== null && (!Number.isFinite(minimum) || minimum < 0)) ||
    (maximum !== null && (!Number.isFinite(maximum) || maximum < 0))
  ) {
    return "Prices must be zero or more.";
  }
  if (minimum !== null && maximum !== null && minimum > maximum) {
    return "Minimum price cannot exceed maximum.";
  }
  return "";
}

function formatPrice(value) {
  return new Intl.NumberFormat("en-IN", { maximumFractionDigits: 2 }).format(
    Number(value),
  );
}

// One listing used by the category page, search results and "all products".
// Filters live in the URL, so the back button and shared links work.
export default function ProductListing({ categoryId }) {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const location = useLocation();
  const [cats, setCats] = useState([]);
  const [sellers, setSellers] = useState([]);
  const [data, setData] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [sellerError, setSellerError] = useState("");
  const [priceError, setPriceError] = useState("");
  const q = params.get("q") || "";
  const catParam = params.get("category_id") || "";
  const selectedCatIds = catParam
    ? catParam
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean)
    : categoryId
      ? [String(categoryId)]
      : [];
  const catId = categoryId || catParam;
  const subId = params.get("sub_id") || "";
  const sellerId = params.get("seller_id") || "";
  const [min, setMin] = useState(params.get("min_price") || "");
  const [max, setMax] = useState(params.get("max_price") || "");
  const [filtersOpen, setFiltersOpen] = useState(false);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, []);

  useEffect(() => {
    api("/categories", { auth: false })
      .then(setCats)
      .catch(() => {});
  }, []);
  useEffect(() => {
    api("/products/sellers", { auth: false })
      .then(setSellers)
      .catch((e) => setSellerError(e.message));
  }, []);

  useEffect(() => {
    setMin(params.get("min_price") || "");
    setMax(params.get("max_price") || "");
  }, [params]);

  useEffect(() => {
    let active = true;
    const minPrice = params.get("min_price") || "";
    const maxPrice = params.get("max_price") || "";
    const validationMessage = priceRangeError(minPrice, maxPrice);
    if (validationMessage) {
      setPriceError(validationMessage);
      setError("");
      setIsLoading(false);
      return () => {
        active = false;
      };
    }

    setPriceError("");
    setError("");
    const qs = new URLSearchParams();
    if (q) qs.set("q", q);
    if (catId) qs.set("category_id", catId);
    [
      "sub_id",
      "min_price",
      "max_price",
      "rating",
      "in_stock",
      "seller_id",
      "sort",
      "page",
    ].forEach((k) => {
      if (params.get(k)) qs.set(k, params.get(k));
    });
    setIsLoading(true);
    api(`/products?${qs}`, { auth: false })
      .then((result) => {
        if (active) setData(result);
      })
      .catch((e) => {
        if (active) setError(e.message);
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [params, categoryId]); // eslint-disable-line

  const set = (changes) => {
    const next = new URLSearchParams(params);
    Object.entries({ page: "", ...changes }).forEach(([k, v]) =>
      v ? next.set(k, v) : next.delete(k),
    );
    setParams(next);
  };

  const toggleCategory = (id) => {
    const idStr = String(id);
    let next;
    if (selectedCatIds.includes(idStr)) {
      next = selectedCatIds.filter((x) => x !== idStr);
    } else {
      next = [...selectedCatIds, idStr];
    }

    if (categoryId) {
      if (next.length === 0) {
        navigate(q ? `/products?q=${encodeURIComponent(q)}` : "/products");
      } else {
        navigate(
          `/products?category_id=${next.join(",")}${q ? `&q=${encodeURIComponent(q)}` : ""}`,
        );
      }
    } else {
      set({ category_id: next.join(","), sub_id: "" });
    }
  };

  const clearCategories = () => {
    setFiltersOpen(false);
    if (categoryId) {
      navigate(q ? `/products?q=${encodeURIComponent(q)}` : "/products");
    } else {
      set({ category_id: "", sub_id: "" });
    }
  };

  const currentCat =
    selectedCatIds.length === 1
      ? cats.find((c) => String(c.id) === String(selectedCatIds[0]))
      : null;

  const categoryHeading =
    data?.heading ||
    currentCat?.name ||
    (selectedCatIds.length > 0
      ? cats
          .filter((c) => selectedCatIds.includes(String(c.id)))
          .map((c) => c.name)
          .join(", ")
      : "");

  const title =
    q && categoryHeading
      ? `“${q}” in ${categoryHeading}`
      : q
        ? `Search results for “${q}”`
        : categoryHeading || "All products";
  const isUnfilteredProducts = !q && selectedCatIds.length === 0;
  const listingTitle = isUnfilteredProducts ? "Searched products" : title;
  const rating = params.get("rating") || "";
  const minPrice = params.get("min_price") || "";
  const maxPrice = params.get("max_price") || "";
  const hasPriceFilter = minPrice !== "" || maxPrice !== "";
  const priceLabel =
    minPrice && maxPrice
      ? `₹${formatPrice(minPrice)} – ₹${formatPrice(maxPrice)}`
      : minPrice
        ? `Above ₹${formatPrice(minPrice)}`
        : `Under ₹${formatPrice(maxPrice)}`;
  const activeFilterCount =
    selectedCatIds.length +
    [subId, rating].filter(Boolean).length +
    (hasPriceFilter ? 1 : 0) +
    (sellerId ? 1 : 0) +
    (params.get("in_stock") === "true" ? 1 : 0);
  const seoTitle = q
    ? `Search results for “${q}”${categoryHeading ? ` in ${categoryHeading}` : ""} | UrbanCart`
    : categoryHeading
      ? `${categoryHeading} products | UrbanCart`
      : "Shop products | UrbanCart";
  const seoDescription = q
    ? `Browse UrbanCart products matching “${q}”${categoryHeading ? ` in ${categoryHeading}` : ""}.`
    : categoryHeading
      ? `Browse products in the ${categoryHeading} category on UrbanCart.`
      : "Browse UrbanCart products by category, price, rating and availability.";

  const clearAllFilters = () => {
    setMin("");
    setMax("");
    setPriceError("");
    setFiltersOpen(false);
    if (categoryId) {
      navigate(q ? `/products?q=${encodeURIComponent(q)}` : "/products");
    } else {
      setParams(q ? { q } : {});
    }
  };

  const clearAll = () => {
    setMin("");
    setMax("");
    setPriceError("");
    setFiltersOpen(false);
    if (categoryId || q) {
      navigate("/products");
    } else {
      setParams({});
    }
  };

  return (
    <div className="-mt-4">
      <Seo
        title={seoTitle}
        description={seoDescription}
        path={categoryId ? `/category/${categoryId}` : "/products"}
        robots={
          params.toString() || location.pathname === "/search"
            ? "noindex,follow"
            : "index,follow"
        }
      />
      <div className="mt-0 grid items-start gap-6 lg:grid-cols-[240px_1fr]">
        <button
          type="button"
          className="btn-outline flex w-full items-center justify-between lg:hidden"
          aria-expanded={filtersOpen}
          aria-controls="product-filter-panel"
          onClick={() => setFiltersOpen((open) => !open)}
        >
          <span>Filters</span>
          <span className="flex items-center gap-2">
            {activeFilterCount > 0 && (
              <span className="rounded-full bg-gold px-2 py-0.5 text-xs font-bold text-ink">
                {activeFilterCount} active
              </span>
            )}
            <span aria-hidden="true">{filtersOpen ? "−" : "+"}</span>
          </span>
        </button>
        <aside
          id="product-filter-panel"
          aria-label="Product filters"
          style={{ left: "max(calc((100vw - 1200px) / 2 + 24px), 24px)" }}
          className={`card hide-scrollbar self-start overflow-y-auto p-4 text-sm lg:p-3 lg:overflow-y-auto ${
            filtersOpen ? "block" : "hidden"
          } lg:fixed lg:top-[88px] lg:bottom-0 lg:z-40 lg:flex lg:h-[calc(100vh-88px)] lg:w-[240px] lg:flex-col lg:justify-between`}
        >
          <div className="mb-4 flex items-center justify-between lg:hidden">
            <h2 className="font-display text-xl font-bold">Filters</h2>
            <button
              type="button"
              onClick={() => setFiltersOpen(false)}
              className="flex h-9 w-9 items-center justify-center rounded-full border border-line text-lg"
              aria-label="Close filters"
            >
              ×
            </button>
          </div>
          <div className="lg:mb-2">
            <label htmlFor="product-sort" className="mb-1.5 block font-bold">
              Sort by
            </label>
            <select
              id="product-sort"
              className="input !min-h-[38px] lg:!min-h-[34px]"
              value={params.get("sort") || (q ? "relevance" : "newest")}
              onChange={(e) => set({ sort: e.target.value })}
            >
              {q && <option value="relevance">Relevance</option>}
              <option value="newest">Newest</option>
              <option value="popularity">Popularity</option>
              <option value="price_low">Price, low to high</option>
              <option value="price_high">Price, high to low</option>
              <option value="rating">Rating</option>
            </select>
          </div>
          <div className="mb-4 lg:mb-2">
            <div className="mb-2.5 flex items-center justify-between lg:mb-1.5">
              <p className="font-bold text-ink">
                Categories{" "}
                {selectedCatIds.length > 0 && (
                  <span className="text-xs font-normal text-gold-dark">
                    ({selectedCatIds.length})
                  </span>
                )}
              </p>
              {selectedCatIds.length > 0 && (
                <button
                  type="button"
                  onClick={clearCategories}
                  className="text-xs text-gold-dark hover:underline font-medium"
                >
                  Clear
                </button>
              )}
            </div>
            <div className="space-y-1 pr-1 lg:space-y-0">
              {cats.map((c) => {
                const isChecked = selectedCatIds.includes(String(c.id));
                return (
                  <label
                    key={c.id}
                    className={`flex items-center gap-2.5 rounded-lg px-2.5 py-1 cursor-pointer transition-colors text-[13px] lg:gap-2 lg:px-2 lg:py-0.5 ${
                      isChecked
                        ? "bg-gold/15 font-semibold text-ink"
                        : "hover:bg-sand/40 text-body"
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={isChecked}
                      onChange={() => toggleCategory(c.id)}
                      className="h-4 w-4 rounded border-line text-gold focus:ring-gold accent-gold cursor-pointer"
                    />
                    <span className="flex-1 truncate">{c.name}</span>
                    {c.children && c.children.length > 0 && (
                      <span className="text-[11px] text-muted">
                        ({c.children.length})
                      </span>
                    )}
                  </label>
                );
              })}
            </div>
          </div>
          <div>
            <p className="mb-2 font-bold">Price</p>
            <div className="mb-4 flex gap-2 lg:mb-2">
              <input
                className="input customer-input !min-h-[38px] !px-2 lg:!min-h-[34px]"
                type="number"
                min="0"
                step="any"
                placeholder="Min ₹"
                value={min}
                onChange={(e) => {
                  setMin(e.target.value);
                  setPriceError("");
                }}
                inputMode="decimal"
              />
              <input
                className="input customer-input !min-h-[38px] !px-2 lg:!min-h-[34px]"
                type="number"
                min="0"
                step="any"
                placeholder="Max ₹"
                value={max}
                onChange={(e) => {
                  setMax(e.target.value);
                  setPriceError("");
                }}
                inputMode="decimal"
              />
            </div>
            {priceError && (
              <p className="-mt-3 mb-4 text-sm text-red-700" role="alert">
                {priceError}
              </p>
            )}
          </div>
          <div>
            <p className="mb-2 font-bold lg:mb-1">Rating</p>
            {[
              ["4", "4 stars and up"],
              ["3", "3 stars and up"],
            ].map(([v, label]) => (
              <label key={v} className="mb-1 flex items-center gap-2 lg:mb-0">
                <input
                  type="checkbox"
                  checked={rating === v}
                  onChange={() => set({ rating: rating === v ? "" : v })}
                />{" "}
                {label}
              </label>
            ))}
          </div>
          <div>
            <p className="mb-2 mt-4 font-bold lg:mb-1 lg:mt-2">Availability</p>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={params.get("in_stock") === "true"}
                onChange={(e) =>
                  set({ in_stock: e.target.checked ? "true" : "" })
                }
              />{" "}
              In stock only
            </label>
          </div>
          <div>
            <p className="mb-2 mt-5 font-bold lg:mb-1 lg:mt-2">Seller</p>
            <select
              className="input !min-h-[38px] lg:!min-h-[34px]"
              value={sellerId}
              onChange={(e) => set({ seller_id: e.target.value })}
              aria-label="Filter by seller"
            >
              <option value="">All sellers</option>
              {sellers.map((seller) => (
                <option key={seller.id} value={seller.id}>
                  {seller.shop_name}
                </option>
              ))}
            </select>
            {sellerError && (
              <p className="mt-2 text-sm text-red-700" role="alert">
                {sellerError}
              </p>
            )}
          </div>
          <div>
            <button
              className="btn-dark !rounded-full mt-4 w-full lg:mt-2 lg:!min-h-[36px]"
              onClick={() => {
                const validationMessage = priceRangeError(min, max);
                setPriceError(validationMessage);
                if (validationMessage) return;
                set({ min_price: min, max_price: max });
                setFiltersOpen(false);
              }}
            >
              Apply filters
            </button>
            <button
              className="link mt-2 block w-full text-center lg:mt-1"
              onClick={clearAllFilters}
            >
              Clear filters
            </button>
          </div>
        </aside>

        <div className="hidden lg:block" aria-hidden="true" />

        <section className="min-w-0">
          {currentCat && (
            <div className="mb-3 flex flex-wrap gap-2">
              <button
                onClick={() => set({ sub_id: "" })}
                className={`rounded-full px-5 py-2 text-sm ${!subId ? "bg-gold font-bold" : "border border-line bg-card"}`}
              >
                All {currentCat.name.toLowerCase()}
              </button>
              {currentCat.children.map((c) => (
                <button
                  key={c.id}
                  onClick={() => set({ sub_id: String(c.id) })}
                  className={`rounded-full px-5 py-2 text-sm ${subId === String(c.id) ? "bg-gold font-bold" : "border border-line bg-card"}`}
                >
                  {c.name}
                </button>
              ))}
            </div>
          )}
          <div className="mb-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
            <div className="flex min-w-0 flex-wrap items-baseline gap-x-2">
              {(q || categoryHeading || isUnfilteredProducts) && (
                <h1 className="font-display text-3xl">{listingTitle}</h1>
              )}
              {data && (
                <span className="text-sm text-muted">
                  {q || categoryHeading || isUnfilteredProducts
                    ? `(${data.total})`
                    : `${data.total} ${data.total === 1 ? "product" : "products"}`}
                </span>
              )}
              {data && isLoading && (
                <span className="text-sm text-muted" role="status">
                  Updating products...
                </span>
              )}
            </div>
          </div>
          {(q ||
            selectedCatIds.length > 0 ||
            subId ||
            rating ||
            params.get("in_stock") ||
            hasPriceFilter ||
            sellerId) && (
            <div className="mb-4 flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold text-muted">
                Active filters:
              </span>
              {q && (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-gold/20 px-3 py-1 text-xs font-medium text-ink">
                  <span>Search: “{q}”</span>
                  <button
                    type="button"
                    onClick={() => {
                      const next = new URLSearchParams(params);
                      next.delete("q");
                      next.delete("page");
                      setParams(next);
                    }}
                    className="ml-1 text-ink/70 hover:text-ink font-bold text-sm leading-none"
                    aria-label="Remove search filter"
                    title="Remove search keyword"
                  >
                    ×
                  </button>
                </span>
              )}
              {selectedCatIds.map((cid) => {
                const c = cats.find((cat) => String(cat.id) === String(cid));
                const name = c ? c.name : `Category ${cid}`;
                return (
                  <span
                    key={cid}
                    className="inline-flex items-center gap-1.5 rounded-full bg-sand px-3 py-1 text-xs font-medium text-ink border border-line"
                  >
                    <span>{name}</span>
                    <button
                      type="button"
                      onClick={() => toggleCategory(cid)}
                      className="ml-1 text-ink/70 hover:text-ink font-bold text-sm leading-none"
                      aria-label={`Remove ${name} filter`}
                      title={`Remove ${name}`}
                    >
                      ×
                    </button>
                  </span>
                );
              })}
              {hasPriceFilter && (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-sand px-3 py-1 text-xs font-medium text-ink border border-line">
                  <span>{priceLabel}</span>
                  <button
                    type="button"
                    onClick={() => {
                      setMin("");
                      setMax("");
                      setPriceError("");
                      set({ min_price: "", max_price: "" });
                    }}
                    className="ml-1 text-ink/70 hover:text-ink font-bold text-sm leading-none"
                    aria-label="Remove price filter"
                    title="Remove price filter"
                  >
                    ×
                  </button>
                </span>
              )}
              {sellerId && (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-sand px-3 py-1 text-xs font-medium text-ink border border-line">
                  <span>
                    {sellers.find((seller) => String(seller.id) === sellerId)
                      ?.shop_name || `Seller ${sellerId}`}
                  </span>
                  <button
                    type="button"
                    onClick={() => set({ seller_id: "" })}
                    className="ml-1 text-ink/70 hover:text-ink font-bold text-sm leading-none"
                    aria-label="Remove seller filter"
                    title="Remove seller filter"
                  >
                    ×
                  </button>
                </span>
              )}
              <button
                type="button"
                onClick={clearAll}
                className="text-xs text-gold-dark hover:underline font-semibold ml-1"
              >
                Clear all
              </button>
            </div>
          )}
          <ErrorBox>{error}</ErrorBox>
          {data === null && isLoading && !error && !priceError && (
            <p className="loading-state text-muted" role="status" aria-live="polite" aria-busy="true">Loading products...</p>
          )}
          {data && data.items.length === 0 && (
            <div className="card p-10 text-center">
              <h2 className="font-display text-3xl">No results found</h2>
              <p className="mt-2 text-muted">
                {q && selectedCatIds.length > 0
                  ? `No products matching “${q}” were found in ${categoryHeading || "the selected categories"}.`
                  : q
                    ? `No products matching “${q}” were found.`
                    : "No products found with the current filters."}
              </p>
              <div className="mt-6 flex flex-wrap justify-center gap-3">
                {q && selectedCatIds.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      const next = new URLSearchParams(params);
                      next.delete("category_id");
                      next.delete("sub_id");
                      next.delete("page");
                      if (categoryId) {
                        navigate(`/products?q=${encodeURIComponent(q)}`);
                      } else {
                        setParams(next);
                      }
                    }}
                    className="btn-gold"
                  >
                    Search “{q}” in all categories
                  </button>
                )}
                {q && (
                  <button
                    type="button"
                    onClick={() => {
                      const next = new URLSearchParams(params);
                      next.delete("q");
                      next.delete("page");
                      setParams(next);
                    }}
                    className="btn-outline"
                  >
                    Browse {categoryHeading || "this category"}
                  </button>
                )}
                <Link to="/products" className="btn-dark">
                  Browse all products
                </Link>
              </div>
            </div>
          )}
          {data && data.items.length > 0 && (
            <>
              <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                {data.items.map((p) => (
                  <ProductCard key={p.id} p={p} />
                ))}
              </div>
              <Pagination
                page={data.page}
                pages={data.pages}
                onPage={(n) => {
                  const next = new URLSearchParams(params);
                  next.set("page", String(n));
                  setParams(next);
                  window.scrollTo(0, 0);
                }}
              />
            </>
          )}
        </section>
      </div>
    </div>
  );
}
