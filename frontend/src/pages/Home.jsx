import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api, imageUrl } from "../api";
import ProductCard from "../components/ProductCard";

const LOCAL_HERO_IMAGES = {
  1: "/hero/shopping.webp",
  2: "/hero/fashion.webp",
  3: "/hero/study.webp",
  4: "/hero/small-business.webp",
};

const CATEGORY_ICONS = {
  fashion: (
    <>
      <path d="M8 6a4 4 0 0 1 8 0c0 2-1.6 3.2-4 4.5L4 16v2h16v-2l-8-5.5" />
      <path d="M8 6h.01M16 6h.01" />
    </>
  ),
  electronics: (
    <>
      <rect x="7" y="2" width="10" height="20" rx="2" />
      <path d="M10 5h4M11 19h2" />
    </>
  ),
  "home-and-kitchen": (
    <>
      <path d="m3 10 9-7 9 7v10H3z" />
      <path d="M9 20v-6h6v6" />
    </>
  ),
  books: (
    <>
      <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v17H6.5A2.5 2.5 0 0 1 4 17.5z" />
      <path d="M4 17.5A2.5 2.5 0 0 1 6.5 15H20M8 7h8" />
    </>
  ),
  sports: (
    <>
      <path d="M6 9v6M3 10v4M18 9v6M21 10v4M6 12h12" />
    </>
  ),
  beauty: (
    <>
      <path d="m12 3 1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z" />
      <path d="m19 16 .8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8z" />
    </>
  ),
  toys: (
    <>
      <path d="M4 9h7v11H4zM13 4h7v7h-7zM13 13h7v7h-7z" />
      <path d="M7.5 9V6.5h2A2.5 2.5 0 0 0 7 4h-.5" />
    </>
  ),
  grocery: (
    <>
      <path d="m4 9 2 11h12l2-11zM3 9h18M8 9l2 11M16 9l-2 11M9 6l3-3 3 3" />
    </>
  ),
};

function CategoryArtwork({ name }) {
  const type = name.toLowerCase().replace(/\s+/g, "-");
  return (
    <div className={`category-icon category-icon-${type}`} aria-hidden="true">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
        {CATEGORY_ICONS[type] || <circle cx="12" cy="12" r="8" />}
      </svg>
    </div>
  );
}

function Banner({ slides }) {
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const go = (n) => setI((n + slides.length) % slides.length);

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const updateMotionPreference = () => setReducedMotion(media.matches);
    updateMotionPreference();
    media.addEventListener("change", updateMotionPreference);
    return () => media.removeEventListener("change", updateMotionPreference);
  }, []);

  useEffect(() => {
    if (paused || reducedMotion || slides.length < 2) return undefined;
    const timer = setInterval(() => setI((x) => (x + 1) % slides.length), 10000);
    return () => clearInterval(timer);
  }, [paused, reducedMotion, slides.length]);

  const s = slides[i];
  const bg = s.image ? imageUrl(s.image) : LOCAL_HERO_IMAGES[s.id];
  return (
    <section
      className="hero-section relative left-1/2 -mt-8 w-screen -translate-x-1/2"
      aria-roledescription="carousel"
      aria-label="Featured promotions"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setPaused(false);
      }}
      onKeyDown={(e) => {
        if (e.key === "ArrowLeft") go(i - 1);
        if (e.key === "ArrowRight") go(i + 1);
      }}
      tabIndex="0"
      style={bg ? { "--hero-image": `url(${bg})` } : undefined}
    >
      <div className={`hero-slide hero-slide-${s.id}`} aria-live="polite">
        {bg && <div className="hero-photo" aria-hidden="true" />}
        <div className="hero-overlay" aria-hidden="true" />
        <div className="hero-content">
          <div className="hero-copy">
            <p className="hero-kicker">UrbanCart collections</p>
            <h1>{s.title}</h1>
            <p className="hero-subtitle">{s.subtitle}</p>
            <Link to={s.link} className="btn-gold hero-cta">
              {s.cta}
              <span aria-hidden="true">→</span>
            </Link>
          </div>

          {!bg && (
            <div className="hero-art" aria-hidden="true">
              <span className="hero-art-ring" />
              <span className="hero-art-card hero-art-card-main">
                <span className="hero-art-box" />
                <span className="hero-art-bag" />
              </span>
              <span className="hero-art-card hero-art-card-small">
                <span className="hero-art-star">★</span>
              </span>
              <span className="hero-art-dot hero-art-dot-one" />
              <span className="hero-art-dot hero-art-dot-two" />
            </div>
          )}
        </div>
      </div>

      <button onClick={() => go(i - 1)} aria-label="Previous slide" className="hero-arrow hero-arrow-left">‹</button>
      <button onClick={() => go(i + 1)} aria-label="Next slide" className="hero-arrow hero-arrow-right">›</button>
      <div className="hero-controls">
        <div className="hero-dots" aria-label="Choose promotion">
        {slides.map((x, n) => (
          <button key={x.id} onClick={() => setI(n)} aria-label={`Slide ${n + 1}`}
            aria-current={n === i ? "true" : undefined}
            className={`hero-dot ${n === i ? "hero-dot-active" : ""}`} />
        ))}
        </div>
        {!reducedMotion && (
          <button
            type="button"
            className="hero-pause"
            onClick={() => setPaused((value) => !value)}
            aria-label={paused ? "Play promotional carousel" : "Pause promotional carousel"}
          >
            {paused ? "▶" : "Ⅱ"}
          </button>
        )}
      </div>
    </section>
  );
}

function Row({ title, items, link }) {
  if (!items.length) return null;
  return (
    <section className="mt-12">
      <div className="mb-5 flex items-baseline justify-between">
        <h2 className="font-display text-3xl">{title}</h2>
        <Link to={link} className="link text-sm">View all</Link>
      </div>
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">{items.map((p) => <ProductCard key={p.id} p={p} />)}</div>
    </section>
  );
}

function BenefitIcon({ index }) {
  const paths = [
    <>
      <path d="M3 7h11v10H3z" />
      <path d="M14 10h4l3 3v4h-7z" />
      <circle cx="7.5" cy="18" r="1.5" />
      <circle cx="17.5" cy="18" r="1.5" />
    </>,
    <>
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <path d="M3 10h18M7 15h4" />
    </>,
    <>
      <path d="M4 7v5h5" />
      <path d="M5.5 12a7 7 0 1 0 1.8-4.7L4 12" />
      <path d="m10 13 2 2 4-4" />
    </>,
    <>
      <path d="M12 3 19 6v5c0 4.5-3 7.8-7 10-4-2.2-7-5.5-7-10V6z" />
      <path d="m9 12 2 2 4-4" />
    </>,
  ];

  return (
    <svg
      aria-hidden="true"
      className="h-6 w-6"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {paths[index] || paths[0]}
    </svg>
  );
}

export default function Home() {
  const [data, setData] = useState(null);
  const [cats, setCats] = useState([]);
  const [showAllCategories, setShowAllCategories] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    api("/home", { auth: false }).then(setData).catch((e) => setError(e.message));
    api("/categories", { auth: false }).then(setCats).catch(() => {});
  }, []);

  if (error) return <div className="card p-10 text-center text-red-800" role="alert">{error}</div>;
  if (!data) return <p className="loading-state text-muted" role="status" aria-live="polite" aria-busy="true">Loading storefront...</p>;

  const visibleCategories = showAllCategories ? cats : cats.slice(0, 4);

  return (
    <div>
      <Banner slides={data.banners} />
      <div className="relative mt-5 grid grid-cols-2 gap-3 sm:gap-4 lg:-mt-12 lg:grid-cols-4 lg:gap-5">
        {data.offers.map((o, index) => (
          <article
            key={o.title}
            className="group flex min-h-[112px] items-center gap-3 rounded-2xl border border-line/80 bg-card p-3 shadow-md shadow-black/5 transition duration-200 hover:-translate-y-1 hover:border-gold/60 hover:shadow-lg sm:gap-4 sm:p-5 lg:min-h-[120px]"
          >
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-sand text-gold-dark transition-colors group-hover:bg-gold group-hover:text-ink">
              <BenefitIcon index={index} />
            </span>
            <div className="min-w-0">
              <h2 className="font-display text-base font-semibold leading-tight sm:text-lg">{o.title}</h2>
              <p className="mt-1 text-xs leading-snug text-muted sm:text-sm">{o.text}</p>
            </div>
          </article>
        ))}
      </div>

      <section className="mt-14">
        <div className="mb-5 flex items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl">Shop by category</h2>
            <div className="mt-1 h-1 w-12 rounded-full bg-gold" />
          </div>
          {cats.length > 4 && (
            <button
              type="button"
              className="category-view-more"
              aria-expanded={showAllCategories}
              aria-controls="homepage-category-grid"
              onClick={() => setShowAllCategories((current) => !current)}
            >
              <span>{showAllCategories ? "Show less" : "View more"}</span>
              <span className={`category-view-more-icon ${showAllCategories ? "expanded" : ""}`} aria-hidden="true">⌄</span>
            </button>
          )}
        </div>

        <div id="homepage-category-grid" className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {visibleCategories.map((c) => (
            <article
              key={c.id}
              className="customer-category-card group flex h-full flex-col rounded-2xl border border-line bg-card p-4 shadow-sm"
            >
              <div className="flex min-w-0 items-center gap-3">
                <CategoryArtwork name={c.name} />
                <div className="category-card-title min-w-0">
                  <Link
                    to={`/category/${c.id}`}
                    className="inline-block rounded font-display text-lg font-bold leading-tight text-ink transition-colors group-hover:text-gold-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold sm:text-xl"
                  >
                    {c.name}
                  </Link>
                  <p className="mt-0.5 text-[11px] text-muted">
                    {c.children.length} subcategories
                  </p>
                </div>
                <Link
                  to={`/category/${c.id}`}
                  className="category-shop-link category-shop-link-mobile"
                >
                  <span>Browse all</span>
                  <span className="category-shop-arrow" aria-hidden="true">→</span>
                </Link>
              </div>

              <div className="category-subcategories mt-3">
                {c.children.map((s) => (
                  <Link
                    key={s.id}
                    to={`/category/${c.id}?sub_id=${s.id}`}
                    className="category-subcategory"
                  >
                    {s.name}
                  </Link>
                ))}
              </div>

              <div className="category-shop-footer mt-auto pt-3">
                <Link
                  to={`/category/${c.id}`}
                  className="category-shop-link category-shop-link-desktop"
                >
                  <span>Browse all</span>
                  <span className="category-shop-arrow" aria-hidden="true">→</span>
                </Link>
              </div>
            </article>
          ))}
        </div>
      </section>

      <Row title="Trending now" items={data.trending} link="/products?sort=popularity" />
      <Row title="Top rated" items={data.top_rated} link="/products?sort=rating" />
      <Row title="New arrivals" items={data.new_arrivals} link="/products?sort=newest" />
    </div>
  );
}
