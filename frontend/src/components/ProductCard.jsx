import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { imageUrl } from "../api";
import { useAuth } from "../auth";
import { useWishlist } from "../wishlist";
import { addToCart } from "../cart";
import { Stars } from "./Stars";

const tints = [
  "rgb(var(--uc-sand))",
  "rgb(var(--uc-mist))",
  "rgb(var(--uc-card))",
  "rgb(var(--uc-line))",
];
const tags = {
  in_stock: ["In stock", "text-green-700"],
  low_stock: ["Low stock", "text-red-700"],
  out_of_stock: ["Out of stock", "text-muted"],
};

export function Heart({ filled }) {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill={filled ? "rgb(var(--uc-gold))" : "none"}
      stroke="rgb(var(--uc-ink))"
      strokeWidth="2"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" />
    </svg>
  );
}

export default function ProductCard({ p }) {
  const { user } = useAuth();
  const { ids, toggle } = useWishlist();
  const navigate = useNavigate();
  const [message, setMessage] = useState(null);
  const [adding, setAdding] = useState(false);
  const [wishBusy, setWishBusy] = useState(false);
  const [failedImage, setFailedImage] = useState("");
  const wished = ids.has(p.id);
  const [tagText, tagColor] = p.unavailable
    ? ["Unavailable", "text-muted"]
    : tags[p.stock_status];
  const img = imageUrl(p.image);
  const showImage = img && failedImage !== img;
  const imageContent = showImage ? (
    <img
      src={img}
      alt={p.name}
      onError={() => setFailedImage(img)}
      loading="lazy"
      decoding="async"
      className="h-full w-full object-cover"
    />
  ) : (
    <span className="flex h-full flex-col items-center justify-center gap-2 text-sm text-muted">
      <span className="text-2xl" aria-hidden="true">◇</span>
      <span>Image unavailable</span>
    </span>
  );

  const needLogin = () =>
    navigate("/login", { state: { from: `/products/${p.id}` } });

  async function onHeart() {
    if (!user) return needLogin();
    if (user.role !== "customer" || wishBusy) return;
    setWishBusy(true);
    setMessage(null);
    try {
      await toggle(p.id);
      setMessage({
        kind: "success",
        text: wished ? "Removed from your wishlist." : "Added to your wishlist.",
      });
    } catch (err) {
      setMessage({ kind: "error", text: err.message });
    } finally {
      setWishBusy(false);
    }
  }

  async function onAdd() {
    if (!user) return needLogin();
    if (adding) return;
    setAdding(true);
    setMessage(null);
    try {
      const result = await addToCart(p.id);
      setMessage({
        kind: result.ok ? "success" : "error",
        text: result.message,
      });
    } catch (err) {
      setMessage({ kind: "error", text: err.message });
    } finally {
      setAdding(false);
    }
  }

  return (
    <article className="card flex flex-col p-1.5 transition-all duration-200 hover:shadow-lg hover:-translate-y-1">
      <div
        className="relative aspect-[4/3] overflow-hidden rounded-lg"
        style={{ background: tints[p.id % tints.length] }}
      >
        {p.unavailable ? (
          <div className="absolute inset-0" aria-label={`${p.name} is unavailable`}>
            {imageContent}
          </div>
        ) : (
          <Link
            to={`/products/${p.id}`}
            aria-label={`View ${p.name}`}
            className="absolute inset-0 block focus-visible:outline focus-visible:outline-2 focus-visible:outline-gold"
          >
            {imageContent}
          </Link>
        )}
        <span
          className={`pointer-events-none absolute left-3 top-3 z-10 rounded bg-card px-2 py-0.5 text-xs font-bold ${tagColor}`}
        >
          {tagText}
        </span>
        <button
          type="button"
          onClick={onHeart}
          disabled={wishBusy}
          aria-pressed={wished}
          aria-label={wished ? `Remove ${p.name} from wishlist` : `Add ${p.name} to wishlist`}
          className="absolute right-2 top-2 z-20 flex h-10 w-10 items-center justify-center rounded-full bg-card focus-visible:outline focus-visible:outline-2 focus-visible:outline-gold disabled:cursor-wait disabled:opacity-60"
        >
          <Heart filled={wished} />
        </button>
      </div>
      <div className="flex flex-1 flex-col gap-0.5 p-2">
        {p.unavailable ? (
          <span className="product-card-name font-bold leading-snug">{p.name}</span>
        ) : (
          <Link to={`/products/${p.id}`} className="product-card-name font-bold leading-snug">
            {p.name}
          </Link>
        )}
        <Stars value={p.avg_rating} count={p.review_count} />
        <p className="truncate text-xs text-muted" title={p.seller_name}>Sold by {p.seller_name}</p>
        <p className="mt-0.5 text-xl font-bold">
          ₹ {p.price.toLocaleString("en-IN")}
        </p>
        <button
          onClick={onAdd}
          disabled={p.unavailable || p.stock_status === "out_of_stock" || adding}
          aria-busy={adding}
          className="btn-gold !rounded-full mt-1 w-full"
        >
          {p.unavailable
            ? "Unavailable"
            : p.stock_status === "out_of_stock"
            ? "Out of stock"
            : adding
              ? "Adding..."
              : "Add to cart"}
        </button>
        <div>
          {message && (
            <p
              className={`text-xs ${
                message.kind === "error" ? "text-red-700" : "text-green-700"
              }`}
              role={message.kind === "error" ? "alert" : "status"}
              aria-live={message.kind === "error" ? "assertive" : "polite"}
            >
              {message.text}
            </p>
          )}
        </div>
      </div>
    </article>
  );
}
