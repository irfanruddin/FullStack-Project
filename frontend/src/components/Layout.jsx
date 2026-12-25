import { useEffect, useState } from "react";
import { Link, Outlet, useNavigate, Navigate, useLocation, useSearchParams } from "react-router-dom";
import { api } from "../api";
import { useCart } from "../cartContext";
import { useAuth } from "../auth";
import LogoutConfirmModal from "./LogoutConfirmModal";

function NavIcon({ name }) {
  const paths = {
    home: (
      <>
        <path d="m3 10 9-7 9 7" />
        <path d="M5 9v11h14V9M9 20v-6h6v6" />
      </>
    ),
    wishlist: (
      <path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21l7.8-7.5 1.1-1.1a5.5 5.5 0 0 0-.1-7.8Z" />
    ),
    cart: (
      <>
        <path d="M3 3h2l2.2 11.2a2 2 0 0 0 2 1.6h8.5a2 2 0 0 0 1.9-1.4L22 7H6" />
        <circle cx="10" cy="20" r="1" />
        <circle cx="18" cy="20" r="1" />
      </>
    ),
    account: (
      <>
        <circle cx="12" cy="8" r="3.5" />
        <path d="M5 21a7 7 0 0 1 14 0" />
      </>
    ),
    dashboard: (
      <>
        <rect x="3" y="3" width="8" height="8" rx="1" />
        <rect x="13" y="3" width="8" height="5" rx="1" />
        <rect x="13" y="10" width="8" height="11" rx="1" />
        <rect x="3" y="13" width="8" height="8" rx="1" />
      </>
    ),
    orders: (
      <>
        <path d="M6 3h12a2 2 0 0 1 2 2v16H4V5a2 2 0 0 1 2-2Z" />
        <path d="M8 8h8M8 12h8M8 16h5" />
      </>
    ),
    store: (
      <>
        <path d="M3 10h18l-1.5-6h-15L3 10Z" />
        <path d="M5 10v10h14V10M9 20v-6h6v6" />
      </>
    ),
    login: (
      <>
        <path d="M14 8l4 4-4 4M18 12H8" />
        <path d="M12 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h7" />
      </>
    ),
    logout: (
      <>
        <path d="m10 8-4 4 4 4M6 12h10" />
        <path d="M12 3h7a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-7" />
      </>
    ),
  };

  return (
    <svg
      className="h-4 w-4 shrink-0"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {paths[name]}
    </svg>
  );
}

function Header() {
  const { user, logout } = useAuth();
  const { count } = useCart();
  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const urlQ = searchParams.get("q") || "";
  const [searchVal, setSearchVal] = useState(urlQ);
  const [suggestions, setSuggestions] = useState([]);
  const [suggestionIndex, setSuggestionIndex] = useState(-1);
  const [suggestionsOpen, setSuggestionsOpen] = useState(false);
  const [suggestionError, setSuggestionError] = useState("");
  const [suggestionsEnabled, setSuggestionsEnabled] = useState(true);

  useEffect(() => {
    setSearchVal(urlQ);
  }, [urlQ]);

  useEffect(() => {
    let active = true;
    const query = searchVal.trim();
    if (!suggestionsEnabled) {
      setSuggestionsOpen(false);
      setSuggestionError("");
      return () => { active = false; };
    }
    if (query.length < 2) {
      setSuggestions([]);
      setSuggestionsOpen(false);
      setSuggestionIndex(-1);
      setSuggestionError("");
      return () => { active = false; };
    }

    const timer = setTimeout(() => {
      api(`/products/suggestions?q=${encodeURIComponent(query)}`, { auth: false })
        .then((items) => {
          if (!active) return;
          setSuggestions(items);
          setSuggestionsOpen(items.length > 0);
          setSuggestionIndex(-1);
          setSuggestionError("");
        })
        .catch((error) => {
          if (!active) return;
          setSuggestions([]);
          setSuggestionsOpen(true);
          setSuggestionError(error.message || "Suggestions could not be loaded.");
        });
    }, 300);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [searchVal, suggestionsEnabled]);

  const submitSearch = (searchText) => {
    const query = searchText.trim();
    const next = new URLSearchParams();
    if (query) next.set("q", query);

    // Keep active listing filters, but start the new search on the first page.
    ["category_id", "sub_id", "min_price", "max_price", "rating", "in_stock", "sort", "seller_id"].forEach((key) => {
      const value = searchParams.get(key);
      if (value) next.set(key, value);
    });

    setSuggestionsOpen(false);
    setSuggestionIndex(-1);
    setSuggestionsEnabled(false);
    const qs = next.toString();
    navigate(qs ? `/products?${qs}` : "/products");
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    submitSearch(searchVal);
  };

  const handleSearchKeyDown = (e) => {
    if (e.key === "Escape") {
      setSuggestionsOpen(false);
      setSuggestionIndex(-1);
      setSuggestionsEnabled(false);
    } else if (suggestionsOpen && suggestions.length > 0 && e.key === "ArrowDown") {
      e.preventDefault();
      setSuggestionIndex((index) => (index + 1) % suggestions.length);
    } else if (suggestionsOpen && suggestions.length > 0 && e.key === "ArrowUp") {
      e.preventDefault();
      setSuggestionIndex((index) => (index <= 0 ? suggestions.length - 1 : index - 1));
    } else if (suggestionsOpen && suggestionIndex >= 0 && e.key === "Enter") {
      e.preventDefault();
      submitSearch(suggestions[suggestionIndex].name);
    }
  };

  const home =
    user?.role === "seller"
      ? "/seller/dashboard"
      : user?.role === "admin"
        ? "/admin"
        : "/account";

  useEffect(() => {
    if (!mobileMenuOpen) return undefined;
    const previousOverflow = document.body.style.overflow;
    const closeOnEscape = (event) => {
      if (event.key === "Escape") setMobileMenuOpen(false);
    };
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", closeOnEscape);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", closeOnEscape);
    };
  }, [mobileMenuOpen]);

  const closeMobileMenu = () => setMobileMenuOpen(false);
  const confirmMobileLogout = () => {
    closeMobileMenu();
    setShowLogoutModal(true);
  };

  return (
    <>
      <header className="sticky top-0 z-50 bg-ink text-mist shadow-md">
        <div className="header-inner mx-auto max-w-[1200px] flex flex-wrap items-center gap-x-8 gap-y-3 px-6 py-4">
          <Link to="/" className="header-brand font-display text-3xl font-bold hover:text-gold transition-colors">
            <img
              src="/urban-cart-header.jpg"
              alt="UrbanCart"
              className="h-12 w-auto max-w-[220px] object-contain"
            />
          </Link>
          <button
            type="button"
            className="header-mobile-toggle"
            aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
            aria-expanded={mobileMenuOpen}
            aria-controls="mobile-navigation"
            onClick={() => setMobileMenuOpen((open) => !open)}
          >
            <span />
            <span />
            <span />
          </button>
          <form
            className="header-search relative flex-1 min-w-[240px]"
            onSubmit={handleSearchSubmit}
          >
            <input
              type="text"
              name="product-search"
              autoComplete="off"
              value={searchVal}
              onChange={(e) => {
                setSearchVal(e.target.value);
                setSuggestionsEnabled(true);
              }}
              onFocus={() => setSuggestionsEnabled(true)}
              onKeyDown={handleSearchKeyDown}
              role="combobox"
              aria-autocomplete="list"
              aria-label="Search products, categories and sellers"
              aria-expanded={suggestionsOpen && (suggestions.length > 0 || Boolean(suggestionError))}
              aria-controls="search-suggestions"
              aria-activedescendant={suggestionIndex >= 0 ? `search-suggestion-${suggestions[suggestionIndex].id}` : undefined}
              className="customer-input search-input w-full rounded-lg bg-card text-body px-5 pr-20 min-h-[40px] text-sm outline-none"
              placeholder="Search products, categories and sellers"
            />
            {searchVal && (
              <button
                type="button"
                onClick={() => {
                  setSearchVal("");
                  const next = new URLSearchParams(searchParams);
                  next.delete("q");
                  next.delete("page");
                  const qs = next.toString();
                  navigate(qs ? `/products?${qs}` : "/products");
                }}
                className="absolute right-11 top-1/2 -translate-y-1/2 text-muted hover:text-ink text-lg px-1 font-bold leading-none"
                title="Clear search"
                aria-label="Clear search"
              >
                ×
              </button>
            )}
            <button
              type="submit"
              className="absolute right-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-md text-muted hover:text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-gold"
              aria-label="Search"
            >
              <svg
                aria-hidden="true"
                className="h-5 w-5"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <circle cx="11" cy="11" r="7" />
                <path d="m20 20-4-4" />
              </svg>
            </button>
            {suggestionsOpen && (suggestions.length > 0 || suggestionError) && (
              <div
                id="search-suggestions"
                role={suggestionError ? "status" : "listbox"}
                className="absolute left-0 right-0 top-full z-50 mt-1 overflow-hidden rounded-lg border border-line bg-card text-body shadow-lg"
              >
                {suggestionError
                  ? <p className="px-4 py-3 text-sm text-muted" role="alert">{suggestionError}</p>
                  : suggestions.map((item, index) => (
                    <button
                      key={item.id}
                      id={`search-suggestion-${item.id}`}
                      type="button"
                      role="option"
                      aria-selected={index === suggestionIndex}
                      onMouseDown={(e) => e.preventDefault()}
                      onMouseEnter={() => setSuggestionIndex(index)}
                      onClick={() => {
                        setSearchVal(item.name);
                        submitSearch(item.name);
                      }}
                      className={`block w-full px-4 py-3 text-left text-sm ${
                        index === suggestionIndex ? "bg-gold/20" : "hover:bg-sand/50"
                      }`}
                    >
                      {item.name}
                    </button>
                  ))}
              </div>
            )}
          </form>
          <nav className="header-desktop-nav flex flex-wrap items-center gap-x-6 gap-y-2 text-sm font-medium">
            {user?.role === "seller" ? (
              <>
                <Link to="/seller/dashboard" className="header-nav-link gap-1.5"><NavIcon name="store" />Seller workspace</Link>
                <button onClick={() => setShowLogoutModal(true)} className="header-nav-link gap-1.5"><NavIcon name="logout" />Logout</button>
              </>
            ) : (
              <>
                <Link to="/" className="header-nav-link gap-1.5"><NavIcon name="home" />Home</Link>
                <Link to="/wishlist" className="header-nav-link gap-1.5"><NavIcon name="wishlist" />Wishlist</Link>
                <Link to="/cart" className="header-nav-link gap-1.5"><NavIcon name="cart" />Cart{count > 0 && <span className="ml-1 rounded-full bg-gold px-2 py-0.5 text-xs font-bold text-ink">{count}</span>}</Link>
                {user ? <>
                  <Link to={home} className="header-nav-link gap-1.5"><NavIcon name={user.role === "customer" ? "account" : "dashboard"} />{user.role === "customer" ? "My account" : "Dashboard"}</Link>
                  {user.role === "customer" && <Link to="/orders" className="header-nav-link gap-1.5"><NavIcon name="orders" />My orders</Link>}
                  <button onClick={() => setShowLogoutModal(true)} className="header-nav-link gap-1.5"><NavIcon name="logout" />Logout</button>
                </> : <Link to="/login" className="header-nav-link gap-1.5"><NavIcon name="login" />Log in</Link>}
              </>
            )}
          </nav>
        </div>
        <button
          type="button"
          className={`mobile-menu-overlay${mobileMenuOpen ? " is-open" : ""}`}
          aria-label="Close menu"
          aria-hidden={!mobileMenuOpen}
          tabIndex={mobileMenuOpen ? 0 : -1}
          onClick={closeMobileMenu}
        />
        <aside
          id="mobile-navigation"
          className={`mobile-menu-panel${mobileMenuOpen ? " is-open" : ""}`}
          aria-label="Main navigation"
          aria-hidden={!mobileMenuOpen}
        >
          <Link to="/" className="mobile-menu-brand" onClick={closeMobileMenu}>
            <img src="/urban-cart-header.jpg" alt="UrbanCart" />
          </Link>
          <nav className="mobile-menu-nav">
            {user?.role === "seller" ? (
              <>
                <Link to="/seller/dashboard" className="mobile-menu-link" onClick={closeMobileMenu}><span className="mobile-menu-icon"><NavIcon name="store" /></span>Seller workspace</Link>
                <button type="button" onClick={confirmMobileLogout} className="mobile-menu-link"><span className="mobile-menu-icon"><NavIcon name="logout" /></span>Logout</button>
              </>
            ) : (
              <>
                <Link to="/" className="mobile-menu-link" onClick={closeMobileMenu}><span className="mobile-menu-icon"><NavIcon name="home" /></span>Home</Link>
                <Link to="/wishlist" className="mobile-menu-link" onClick={closeMobileMenu}><span className="mobile-menu-icon"><NavIcon name="wishlist" /></span>Wishlist</Link>
                <Link to="/cart" className="mobile-menu-link" onClick={closeMobileMenu}><span className="mobile-menu-icon"><NavIcon name="cart" /></span>Cart{count > 0 && <span className="ml-auto rounded-full bg-gold px-2 py-0.5 text-xs font-bold text-ink">{count}</span>}</Link>
                {user ? <>
                  <Link to={home} className="mobile-menu-link" onClick={closeMobileMenu}><span className="mobile-menu-icon"><NavIcon name={user.role === "customer" ? "account" : "dashboard"} /></span>{user.role === "customer" ? "My account" : "Dashboard"}</Link>
                  {user.role === "customer" && <Link to="/orders" className="mobile-menu-link" onClick={closeMobileMenu}><span className="mobile-menu-icon"><NavIcon name="orders" /></span>My orders</Link>}
                  <button type="button" onClick={confirmMobileLogout} className="mobile-menu-link"><span className="mobile-menu-icon"><NavIcon name="logout" /></span>Logout</button>
                </> : <Link to="/login" className="mobile-menu-link" onClick={closeMobileMenu}><span className="mobile-menu-icon"><NavIcon name="login" /></span>Log in</Link>}
              </>
            )}
          </nav>
        </aside>
      </header>
      <LogoutConfirmModal
        isOpen={showLogoutModal}
        onCancel={() => setShowLogoutModal(false)}
        onConfirm={() => {
          setShowLogoutModal(false);
          logout();
        }}
      />
    </>
  );
}

const TICKER_CATEGORIES = [
  {
    displayName: "Mobiles & Tablets",
    parentName: "Electronics",
    subName: "Mobiles",
  },
  {
    displayName: "Electronics & Accessories",
    parentName: "Electronics",
  },
  {
    displayName: "Fashion & Apparel",
    parentName: "Fashion",
  },
  {
    displayName: "Home & Kitchen",
    parentName: "Home and kitchen",
  },
  {
    displayName: "Beauty",
    parentName: "Beauty",
  },
  {
    displayName: "Toys",
    parentName: "Toys",
  },
  {
    displayName: "Grocery & Daily Essentials",
    parentName: "Grocery",
  },
  {
    displayName: "Sports, Fitness & Outdoor",
    parentName: "Sports",
  },
  {
    displayName: "Books",
    parentName: "Books",
  },
];

function CategoryStrip() {
  const [cats, setCats] = useState([]);
  useEffect(() => {
    api("/categories", { auth: false })
      .then((data) => {
        if (Array.isArray(data)) setCats(data);
      })
      .catch(() => {});
  }, []);

  const tickerItems = TICKER_CATEGORIES.map((item) => {
    const parent = cats.find(
      (c) => c.name.toLowerCase() === item.parentName.toLowerCase()
    );
    if (!parent) return null;

    if (item.subName) {
      const sub = parent.children?.find(
        (s) => s.name.toLowerCase() === item.subName.toLowerCase()
      );
      if (!sub) return null;
      return {
        displayName: item.displayName,
        to: `/category/${parent.id}?sub_id=${sub.id}`,
        id: `${parent.id}-sub-${sub.id}`,
      };
    }

    return {
      displayName: item.displayName,
      to: `/category/${parent.id}`,
      id: `${parent.id}`,
    };
  }).filter(Boolean);

  if (tickerItems.length === 0) {
    return (
      <div
        className="category-ticker-wrapper min-h-[46px]"
        aria-hidden="true"
      />
    );
  }

  const renderGroup = (keyPrefix, isClone = false) => (
    <div
      key={keyPrefix}
      className="category-ticker-group"
      aria-hidden={isClone ? "true" : undefined}
    >
      {tickerItems.map((item, index) => (
        <Link
          key={`${keyPrefix}-${item.id}-${index}`}
          to={item.to}
          tabIndex={isClone ? -1 : undefined}
          className="category-ticker-item"
        >
          <span>{item.displayName}</span>
          <span className="category-ticker-separator" aria-hidden="true" />
        </Link>
      ))}
    </div>
  );

  return (
    <div
      className="category-ticker-wrapper"
      aria-label="Category navigation ticker"
      role="region"
    >
      <nav className="category-ticker-track" aria-label="Categories">
        {renderGroup("group-primary", false)}
        {renderGroup("group-clone-1", true)}
        {renderGroup("group-clone-2", true)}
        {renderGroup("group-clone-3", true)}
      </nav>
    </div>
  );
}

function Footer({ className = "" }) {
  return (
    <footer className={`bg-ink text-mist mt-16 border-t border-white/10 ${className}`}>
      <div className="mx-auto max-w-[1200px] flex flex-wrap items-center justify-between gap-x-8 gap-y-3 px-6 py-4 text-sm">
        <Link to="/" className="font-display text-3xl font-bold text-mist hover:text-gold transition-colors">
          <img
            src="/urban-cart-footer.jpg"
            alt="UrbanCart"
            className="h-12 w-auto max-w-[240px] object-contain"
          />
        </Link>
        <nav className="flex items-center gap-6 text-sm font-medium">
          <Link to="/about" className="header-nav-link">About</Link>
          <Link to="/help" className="header-nav-link">Help</Link>
          <Link to="/seller/apply" className="header-nav-link">Sell on UrbanCart</Link>
          <Link to="/privacy-policy" className="header-nav-link">Privacy Policy</Link>
          <Link to="/terms" className="header-nav-link">Terms and Conditions</Link>
          <Link to="/contact" className="header-nav-link">Contact</Link>
        </nav>
      </div>
    </footer>
  );
}

export default function Layout() {
  const { user, loading } = useAuth();
  const location = useLocation();
  const isHomePage = location.pathname === "/";
  const isProductListingPage =
    location.pathname === "/search" ||
    location.pathname === "/products" ||
    location.pathname.startsWith("/category/");

  if (loading) {
    return (
      <main className="min-h-screen bg-mist p-6">
        <p className="loading-state text-muted" role="status" aria-live="polite" aria-busy="true">
          Loading your account...
        </p>
      </main>
    );
  }
  // A seller who opens a customer-store URL is returned to the separate seller workspace.
  if (user?.role === "seller") return <Navigate to={user.seller_status === "approved" ? "/seller/dashboard" : "/seller/application"} replace />;
  return (
    <div className="min-h-screen flex flex-col overflow-x-clip bg-mist">
      <Header />
      {isHomePage && <CategoryStrip />}
      <main className="flex-1 mx-auto w-full max-w-[1200px] px-6 py-8">
        <Outlet />
      </main>
      <Footer className={isProductListingPage ? "relative z-50" : ""} />
    </div>
  );
}
