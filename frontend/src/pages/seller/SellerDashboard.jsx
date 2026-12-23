import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { api, imageUrl } from "../../api";
import { useAuth } from "../../auth";
import { ErrorBox, NoticeBox } from "../../components/ui";
import { useModal } from "../../components/ModalContext";

const routeTabs = { "/seller/dashboard": "Overview", "/seller/products": "Products", "/seller/orders": "Orders", "/seller/sales": "Sales", "/seller/profile": "Shop profile" };
const money = (n) => `₹${Number(n || 0).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const label = (value) => String(value || "").replaceAll("_", " ");
const dateTime = (value) => value ? new Date(value).toLocaleString() : "—";
const blankProduct = { category_id: "", name: "", description: "", price: "", stock: 0, status: "active" };

function Panel({ title, children, action, stickyTitle = false, compact = false }) {
  return <section className={`card ${compact ? "h-full p-3" : "p-5"}`}><div className={`flex flex-wrap items-center justify-between ${compact ? "mb-4 gap-2" : "mb-4 gap-3"} ${stickyTitle ? "lg:sticky lg:top-0 lg:z-10 -mx-5 -mt-5 rounded-t-xl bg-card px-5 py-4" : ""}`}><h2 className={`${compact ? "text-base" : "text-xl"} font-bold`}>{title}</h2>{action}</div>{children}</section>;
}
function Stat({ label, value }) { return <div className="card p-5"><p className="text-sm text-muted">{label}</p><p className="mt-2 text-2xl font-bold">{value}</p></div>; }

export default function SellerDashboard() {
  const modal = useModal();
  const { user } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const productListPaneRef = useRef(null);
  const tab = routeTabs[location.pathname] || "Overview";
  const [dashboard, setDashboard] = useState(null);
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [returns, setReturns] = useState([]);
  const [categories, setCategories] = useState([]);
  const [profile, setProfile] = useState({ shop_name: "", description: "", category: "", pickup_address: "", city: "", pincode: "" });
  const [report, setReport] = useState(null);
  const [days, setDays] = useState(30);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(blankProduct);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [productToast, setProductToast] = useState(null);

  useEffect(() => {
    if (!productToast) return undefined;
    const timeout = window.setTimeout(() => setProductToast(null), 2000);
    return () => window.clearTimeout(timeout);
  }, [productToast]);

  useEffect(() => {
    const pane = productListPaneRef.current;
    if (tab !== "Products" || !pane) return undefined;
    const handleWheel = (event) => {
      if (event.deltaY === 0 || pane.scrollHeight <= pane.clientHeight) return;
      const lineHeight = Number.parseFloat(window.getComputedStyle(pane).lineHeight) || 16;
      const multiplier = event.deltaMode === 1 ? lineHeight : event.deltaMode === 2 ? pane.clientHeight : 1;
      event.preventDefault();
      pane.scrollTop += event.deltaY * multiplier;
    };
    pane.addEventListener("wheel", handleWheel, { capture: true, passive: false });
    return () => pane.removeEventListener("wheel", handleWheel, true);
  }, [tab]);

  const load = async (section = tab) => {
    setError("");
    try {
      if (section === "Overview") setDashboard(await api("/seller/dashboard"));
      if (section === "Products") { const [p, c] = await Promise.all([api("/seller/products"), api("/seller/categories")]); setProducts(p); setCategories(c); }
      if (section === "Orders") { const [o, r] = await Promise.all([api("/seller/orders"), api("/seller/returns")]); setOrders(o); setReturns(r); }
      if (section === "Returns") setReturns(await api("/seller/returns"));
      if (section === "Shop profile") setProfile(await api("/seller/profile"));
      if (section === "Sales") setReport(await api(`/seller/reports/sales?days=${days}`));
    } catch (e) { setError(e.message || "Could not load seller data."); }
  };
  useEffect(() => { load("Overview"); }, []);
  useEffect(() => { if (tab !== "Overview") load(tab); }, [tab, days]);

  const saveProduct = async (e) => {
    e.preventDefault(); setBusy(true); setError(""); setNotice("");
    try {
      const body = { ...form, category_id: Number(form.category_id), price: Number(form.price), stock: Number(form.stock) };
      const saved = editing ? await api(`/seller/products/${editing}`, { method: "PUT", body }) : await api("/seller/products", { method: "POST", body });
      const files = Array.from(e.target.images?.files || []);
      for (const file of files) { const data = new FormData(); data.append("file", file); await api(`/seller/products/${saved.id}/images`, { method: "POST", body: data, form: true }); }
      setEditing(null); setForm(blankProduct); setProductToast({ message: "Product saved successfully.", target: "form" }); await load("Products");
    } catch (e2) { setError(e2.message || "Could not save product."); }
    finally { setBusy(false); }
  };
  const editProduct = (p) => {
    setEditing(p.id);
    setForm({ category_id: String(p.category_id), name: p.name, description: p.description || "", price: p.price, stock: p.stock, status: p.status });
    if (window.matchMedia("(max-width: 1023px)").matches) window.scrollTo({ top: 0, behavior: "smooth" });
  };
  const removeProduct = async (p) => {
    const ok = await modal.confirm({
      title: "Delete Product",
      message: `Are you sure you want to delete or hide “${p.name}”?`,
      confirmText: "Delete Product",
      type: "danger",
    });
    if (!ok) return;
    try {
      const r = await api(`/seller/products/${p.id}`, { method: "DELETE" });
      setProductToast({ message: r.message || "Product deleted.", target: "list" });
      await load("Products");
    } catch (e) {
      setError(e.message);
    }
  };
  const activeProducts = products.filter((p) => p.status === "active");
  const hiddenProducts = products.filter((p) => p.status === "hidden");
  const renderProducts = (items, emptyMessage) =>
    items.length ? (
      <div className="space-y-3">
        {items.map((p) => (
          <div key={p.id} className="flex flex-wrap items-center gap-3 rounded-lg border border-line p-3">
            {p.images?.[0] && <img src={imageUrl(p.images[0].file_path)} alt="" loading="lazy" decoding="async" className="h-16 w-16 rounded object-cover" />}
            <div className="min-w-0 flex-1">
              <b>{p.name}</b>
              <p className="text-sm text-muted">{p.category_name} · {money(p.price)} · Stock: {p.stock} · {p.status}</p>
            </div>
            <button className="link" onClick={() => editProduct(p)}>Edit</button>
            <button className="text-sm font-bold text-red-700" onClick={() => removeProduct(p)}>Delete / hide</button>
          </div>
        ))}
      </div>
    ) : (
      <p className="text-muted">{emptyMessage}</p>
    );

  const changeOrder = async (o) => {
    const next = ({ placed: "confirmed", confirmed: "shipped", shipped: "delivered" })[o.status];
    if (!next) return;
    const ok = await modal.confirm({
      title: "Update Order Status",
      message: `Mark order #${o.order_number} as ${next}?`,
      confirmText: `Mark as ${next}`,
      type: "info",
    });
    if (!ok) return;
    try {
      await api(`/seller/orders/${o.id}/status`, { method: "PATCH", body: { status: next } });
      setNotice(`Order updated to ${next}.`);
      await load("Orders");
    } catch (e) {
      setError(e.message);
    }
  };

  const decideReturn = async (r, status) => {
    let reject_reason = null;
    if (status === "rejected") {
      const reason = await modal.prompt({
        title: "Reject Return Request",
        message: `Enter reason for rejecting return for item “${r.item}”:`,
        placeholder: "Write reason for rejection...",
        confirmText: "Reject Return",
        type: "danger",
      });
      if (!reason || !reason.trim()) return;
      reject_reason = reason.trim();
    } else {
      const ok = await modal.confirm({
        title: "Approve Return",
        message: `Are you sure you want to approve this return request for “${r.item}”?`,
        confirmText: "Approve Return",
        type: "info",
      });
      if (!ok) return;
    }
    try {
      await api(`/seller/returns/${r.id}`, { method: "PATCH", body: { status, reject_reason } });
      setNotice(`Return ${status}.`);
      await load("Returns");
    } catch (e) {
      setError(e.message);
    }
  };
  const saveProfile = async (e) => { e.preventDefault(); try { await api("/seller/profile", { method: "PUT", body: profile }); setNotice("Shop profile updated."); } catch (e2) { setError(e2.message); } };

  if (user?.seller_status !== "approved") return <main className="mx-auto max-w-4xl px-6 py-16"><NoticeBox>Your seller account status is <b>{user?.seller_status || "pending"}</b>. Seller tools become available after admin approval.</NoticeBox><p className="text-sm text-muted">Please check again after your application has been reviewed.</p></main>;

  return <div className={`seller-dashboard-page${tab === "Products" ? " seller-dashboard-products" : ""}`}>
    <div className={`seller-page-heading flex flex-wrap items-center justify-between gap-4 ${tab === "Products" ? "seller-page-heading-products" : "mb-7"}`}><div><h1 className="font-display text-3xl font-bold">{tab === "Overview" ? (dashboard?.shop_name || "Seller dashboard") : ({Products:"Products", Orders:"Orders", Sales:"Sales report", "Shop profile":"Shop profile"}[tab])}</h1></div>{(tab === "Overview" || tab === "Products") && <button className="btn-gold" onClick={() => { navigate("/seller/products"); setEditing(null); setForm(blankProduct); }}>Add product</button>}</div>
    {tab !== "Products" && <><ErrorBox>{error}</ErrorBox><NoticeBox>{notice}</NoticeBox></>}

    {tab === "Overview" && <>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{[["Products", dashboard?.stats.products], ["Active products", dashboard?.stats.active_products], ["Low stock", dashboard?.stats.low_stock], ["Out of stock", dashboard?.stats.out_of_stock], ["Orders", dashboard?.stats.orders], ["Sales", money(dashboard?.stats.sales)]].map(([l,v]) => <Stat key={l} label={l} value={v ?? "—"} />)}</div>
      <div className="mt-6 grid gap-6 lg:grid-cols-2"><Panel title="Low-stock alerts">{dashboard?.low_stock_products?.length ? dashboard.low_stock_products.map(p => <p key={p.id} className="border-b border-line py-2">{p.name} <b className="float-right">{p.stock} left</b></p>) : <p className="text-muted">No low-stock products.</p>}</Panel><Panel title="Recent orders">{dashboard?.recent_orders?.length ? dashboard.recent_orders.map(o => <p key={o.id} className="border-b border-line py-2">{o.order_number} · {o.status}<b className="float-right">{money(o.total)}</b></p>) : <p className="text-muted">No orders yet.</p>}</Panel></div>
    </>}
    {tab === "Products" && <div className="seller-products-content">
      <ErrorBox>{error}</ErrorBox>
      <div className="seller-products-layout">
      <div className="seller-product-pane seller-product-form-pane">
        {productToast?.target === "form" && <div className="seller-product-toast" role="status" aria-live="polite">{productToast.message}</div>}
        <Panel title={editing ? "Edit product" : "Add product"} compact><form className="seller-compact-form" onSubmit={saveProduct}>
        <label className="label">Product name</label><input className="input mb-3" required minLength="2" value={form.name} onChange={e=>setForm({...form,name:e.target.value})}/>
        <label className="label">Category</label><select className="input mb-3" required value={form.category_id} onChange={e=>setForm({...form,category_id:e.target.value})}><option value="">Select category</option>{categories.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select>
        <label className="label">Description</label><textarea className="input mb-3" rows="2" value={form.description} onChange={e=>setForm({...form,description:e.target.value})}/>
        <div className="grid grid-cols-2 gap-2"><div><label className="label">Price (₹)</label><input className="input mb-3" type="number" min="0.01" step="0.01" required value={form.price} onChange={e=>setForm({...form,price:e.target.value})}/></div><div><label className="label">Stock</label><input className="input mb-3" type="number" min="0" required value={form.stock} onChange={e=>setForm({...form,stock:e.target.value})}/></div></div>
        <label className="label">Visibility</label><select className="input mb-3" value={form.status} onChange={e=>setForm({...form,status:e.target.value})}><option value="active">Active</option><option value="hidden">Hidden</option></select>
        <label className="label">Images (JPG/PNG/WEBP; max 5 MB each)</label><input className="block w-full text-sm" name="images" type="file" accept="image/jpeg,image/png,image/webp" multiple/>
        <button className="btn-gold w-full" disabled={busy}>{busy ? "Saving…" : editing ? "Update product" : "Add product"}</button>{editing && <button type="button" className="btn-outline mt-1 w-full" onClick={()=>{setEditing(null);setForm(blankProduct)}}>Cancel edit</button>}
          </form></Panel>
      </div>
      <div className="seller-product-pane" ref={productListPaneRef}>
        {productToast?.target === "list" && <div className="seller-product-toast" role="status" aria-live="polite">{productToast.message}</div>}
        <div className="seller-product-scroll space-y-6">
        <Panel title={`Active products (${activeProducts.length})`} stickyTitle>
          {renderProducts(activeProducts, "No active products.")}
        </Panel>
        <Panel title={`Hidden products (${hiddenProducts.length})`} stickyTitle>
          <p className="mb-4 text-sm text-muted">
            Products with reviews, order history, or existing customer cart or wishlist entries are hidden instead of permanently removed. Edit a product and set its visibility to Active to relist it.
          </p>
          {renderProducts(hiddenProducts, "No hidden products.")}
        </Panel>
        </div>
      </div>
      </div>
    </div>}
    {tab === "Orders" && (
      <div className="space-y-6">
        <Panel title="Customer orders">
          {orders.length ? (
            <div className="space-y-4">
              {orders.map((o) => {
                const items = o.items || [];
                const itemSummary = items
                  .slice(0, 2)
                  .map((item) => `${item.name} × ${item.quantity}`)
                  .join(", ");
                const remainingItems = items.length - 2;
                const statusAction = {
                  placed: "Confirm order",
                  confirmed: "Mark as shipped",
                  shipped: "Mark as delivered",
                  delivered: "Delivered",
                }[o.status];
                const isDelivered = o.status === "delivered";

                return (
                  <article
                    key={o.id}
                    className="rounded-xl border border-line bg-card p-5 shadow-sm"
                  >
                    <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] sm:items-start">
                      <div>
                        <p className="text-xs text-muted">Order number</p>
                        <h3 className="font-semibold text-ink">
                          {o.order_number}
                        </h3>
                        <p className="mt-1 text-sm text-muted">
                          {o.customer_name} · {dateTime(o.placed_at)}
                        </p>
                      </div>
                      {statusAction && (
                        <button
                          disabled={isDelivered}
                          className="btn-gold justify-self-center"
                          onClick={isDelivered ? undefined : () => changeOrder(o)}
                        >
                          {statusAction}
                        </button>
                      )}
                      <div className="flex flex-col items-start gap-2 sm:items-end">
                        <span className="rounded-full bg-sand px-3 py-1 text-sm font-semibold capitalize text-ink">
                          {label(o.status)}
                        </span>
                        <div className="text-left sm:text-right">
                          <p className="font-semibold text-ink">
                            {money(o.total)}
                          </p>
                          <p className="text-xs text-muted">Order total</p>
                        </div>
                      </div>
                    </div>
                    <div className="mt-4 flex flex-wrap items-end justify-between gap-4 border-t border-line pt-4">
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-semibold text-muted">
                          Items
                        </p>
                        <p className="mt-1 text-sm text-body">
                          {itemSummary || "No item details available"}
                          {remainingItems > 0 && `, +${remainingItems} more`}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setSelectedOrder(o)}
                        className="btn-outline px-4 py-2 text-sm"
                      >
                        View details
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            <p className="text-muted">No orders yet.</p>
          )}
        </Panel>
        <Panel title="Return requests">
          {returns.length ? (
            <div className="space-y-3">
              {returns.map((r) => (
                <div
                  key={r.id}
                  className="rounded-lg border border-line p-4"
                >
                  <b>
                    Return #{r.id} · Order #{r.order_id}
                  </b>
                  <p className="text-sm">
                    Reason: {r.reason} · Quantity: {r.quantity}
                  </p>
                  {r.comment && (
                    <p className="text-sm text-muted">{r.comment}</p>
                  )}
                  <p className="text-sm">
                    Status: <b>{r.status}</b>
                  </p>
                  {r.status === "requested" && (
                    <div className="mt-3 flex gap-2">
                      <button
                        className="btn-gold"
                        onClick={() => decideReturn(r, "approved")}
                      >
                        Approve
                      </button>
                      <button
                        className="btn-outline"
                        onClick={() => decideReturn(r, "rejected")}
                      >
                        Reject
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <p className="text-muted">No return requests.</p>
          )}
        </Panel>
        {selectedOrder && (
          <div
            className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 p-4"
            role="dialog"
            aria-modal="true"
            aria-labelledby={`seller-order-details-title-${selectedOrder.id}`}
            tabIndex={-1}
            onClick={() => setSelectedOrder(null)}
            onKeyDown={(event) => {
              if (event.key === "Escape") setSelectedOrder(null);
            }}
          >
            <div
              className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-line bg-card shadow-2xl"
              onClick={(event) => event.stopPropagation()}
            >
              <header className="sticky top-0 z-10 flex items-center justify-between gap-4 border-b border-line bg-card p-5">
                <div>
                  <p className="text-xs text-muted">
                    {selectedOrder.order_number}
                  </p>
                  <h2
                    id={`seller-order-details-title-${selectedOrder.id}`}
                    className="font-display text-2xl font-bold text-ink"
                  >
                    Order details
                  </h2>
                </div>
                <button
                  type="button"
                  autoFocus
                  onClick={() => setSelectedOrder(null)}
                  aria-label="Close order details"
                  className="rounded-lg border border-line px-3 py-2 text-sm font-semibold text-ink hover:bg-sand"
                >
                  Close
                </button>
              </header>
              <div className="space-y-6 p-5">
                <section className="grid gap-4 rounded-xl border border-line p-4 sm:grid-cols-2">
                  <div>
                    <h3 className="font-semibold text-ink">
                      Order and customer
                    </h3>
                    <p className="mt-2 text-sm text-muted">
                      Status: <span className="capitalize">{label(selectedOrder.status)}</span>
                    </p>
                    <p className="mt-1 text-sm text-muted">
                      Customer: {selectedOrder.customer_name}
                    </p>
                    <p className="mt-1 text-sm text-muted">
                      Phone: {selectedOrder.customer_phone}
                    </p>
                    <p className="mt-1 text-sm text-muted">
                      Placed: {dateTime(selectedOrder.placed_at)}
                    </p>
                  </div>
                  <div>
                    <h3 className="font-semibold text-ink">Payment</h3>
                    <p className="mt-2 text-sm capitalize text-muted">
                      Method: {label(selectedOrder.payment_method)}
                    </p>
                    <p className="mt-1 text-sm capitalize text-muted">
                      Payment status: {label(selectedOrder.payment_status)}
                    </p>
                  </div>
                  <div className="sm:col-span-2">
                    <h3 className="font-semibold text-ink">Shipping address</h3>
                    <p className="mt-2 text-sm text-muted">
                      {selectedOrder.shipping_address || "—"}
                    </p>
                  </div>
                </section>
                <section>
                  <h3 className="mb-3 font-semibold text-ink">Items</h3>
                  <div className="divide-y divide-line rounded-xl border border-line">
                    {(selectedOrder.items || []).map((item) => (
                      <div
                        key={item.id}
                        className="flex flex-wrap items-center justify-between gap-3 p-4"
                      >
                        <div>
                          <p className="font-semibold text-ink">{item.name}</p>
                          <p className="text-sm text-muted">
                            {money(item.price)} × {item.quantity}
                          </p>
                        </div>
                        <p className="font-semibold text-ink">
                          {money(item.price * item.quantity)}
                        </p>
                      </div>
                    ))}
                  </div>
                </section>
                <section className="flex justify-between gap-3 border-t border-line pt-4">
                  <h3 className="font-semibold text-ink">Order total</h3>
                  <p className="font-semibold text-ink">
                    {money(selectedOrder.total)}
                  </p>
                </section>
              </div>
            </div>
          </div>
        )}
      </div>
    )}
    {tab === "Sales" && <Panel title="Sales report" action={<select className="input max-w-40" value={days} onChange={e=>setDays(Number(e.target.value))}><option value="7">Last 7 days</option><option value="30">Last 30 days</option><option value="90">Last 90 days</option><option value="365">Last year</option></select>}><div className="mb-4 grid gap-4 sm:grid-cols-2"><Stat label="Sales total" value={money(report?.sales_total)}/><Stat label="Orders counted" value={report?.order_count ?? "—"}/></div>{report?.orders?.map((o,i)=><p key={i} className="border-b border-line py-2">{o.order_number} · {new Date(o.date).toLocaleDateString()} · {o.status}<b className="float-right">{money(o.total)}</b></p>)}<p className="mt-3 text-xs text-muted">Sales include confirmed, shipped and delivered orders; cancelled and pending-payment orders are excluded. This is an order-value report, not a payment settlement statement.</p></Panel>}
    {tab === "Shop profile" && <Panel title="Shop profile"><form onSubmit={saveProfile} className="max-w-2xl"><label className="label">Shop name</label><input className="input mb-3" required value={profile.shop_name||""} onChange={e=>setProfile({...profile,shop_name:e.target.value})}/><label className="label">Description</label><textarea className="input mb-3" rows="4" value={profile.description||""} onChange={e=>setProfile({...profile,description:e.target.value})}/><label className="label">Business category</label><input className="input mb-3" value={profile.category||""} onChange={e=>setProfile({...profile,category:e.target.value})}/><label className="label">Pickup address</label><input className="input mb-3" value={profile.pickup_address||""} onChange={e=>setProfile({...profile,pickup_address:e.target.value})}/><div className="grid grid-cols-2 gap-3"><div><label className="label">City</label><input className="input mb-3" value={profile.city||""} onChange={e=>setProfile({...profile,city:e.target.value})}/></div><div><label className="label">Pincode</label><input className="input mb-3" value={profile.pincode||""} onChange={e=>setProfile({...profile,pincode:e.target.value})}/></div></div><button className="btn-gold">Save profile</button></form></Panel>}
  </div>;
}
