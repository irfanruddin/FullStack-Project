import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api";
import { useModal } from "../components/ModalContext";

const money = (value) => `₹${Number(value || 0).toFixed(2)}`;
const label = (value) => String(value || "").replaceAll("_", " ");
const dateTime = (value) => value ? new Date(value).toLocaleString() : "—";
const shortDate = (value) => value
  ? new Date(value).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })
  : "—";

export default function Orders() {
  const modal = useModal();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState("");
  const [notice, setNotice] = useState("");
  const [selectedOrder, setSelectedOrder] = useState(null);

  async function loadOrders() {
    setLoading(true);
    setError("");
    try {
      const loadedOrders = await api("/orders");
      setOrders(loadedOrders);
      return loadedOrders;
    } catch (err) {
      setError(err.message || "Could not load your orders.");
      return null;
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadOrders();
  }, []);

  async function cancelOrder(order) {
    const reason = await modal.prompt({
      title: "Cancel Order",
      message: `Please enter a reason for cancelling order #${order.order_number}:`,
      placeholder: "Reason for cancellation (at least 3 characters)...",
      confirmText: "Cancel Order",
      type: "danger",
      customerInput: true,
    });
    if (!reason || reason.trim().length < 3) return;
    setBusy(`cancel-${order.id}`);
    setNotice("");
    try {
      await api(`/orders/${order.id}/cancel`, {
        method: "POST",
        body: { reason: reason.trim() },
      });
      setNotice(`Order ${order.order_number} was cancelled.`);
      await loadOrders();
    } catch (err) {
      setError(err.message || "Cancellation failed.");
    } finally {
      setBusy("");
    }
  }

  async function returnItem(order, item) {
    const reason = await modal.prompt({
      title: "Return Item",
      message: `Why are you returning "${item.name}"?`,
      placeholder: "Reason for return (at least 3 characters)...",
      confirmText: "Next",
      type: "warning",
      customerInput: true,
    });
    if (!reason || reason.trim().length < 3) return;
    const comment = await modal.prompt({
      title: "Additional Details",
      message: "Any additional details about the return? (optional)",
      placeholder: "Additional details...",
      confirmText: "Submit Return",
      type: "info",
      customerInput: true,
    }) || "";
    setBusy(`return-${item.id}`);
    setNotice("");
    try {
      await api(`/orders/${order.id}/returns`, {
        method: "POST",
        body: {
          order_item_id: item.id,
          reason: reason.trim(),
          comment: comment.trim(),
        },
      });
      setNotice(`Return request submitted for ${item.name}.`);
      const loadedOrders = await loadOrders();
      const updatedOrder = loadedOrders?.find((entry) => entry.id === order.id);
      if (updatedOrder) setSelectedOrder(updatedOrder);
    } catch (err) {
      setError(err.message || "Return request failed.");
    } finally {
      setBusy("");
    }
  }

  if (loading)
    return <p className="loading-state py-10 text-center text-body" role="status" aria-live="polite" aria-busy="true">Loading your orders…</p>;
  return (
    <section className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold text-ink">My orders</h1>
        <p className="mt-1 text-sm text-muted">
          View order history, track progress, request cancellations and returns.
        </p>
      </div>
      {notice && (
        <div
          role="status"
          className="rounded-lg bg-green-50 p-3 text-sm text-green-800"
        >
          {notice}
        </div>
      )}
      {error && (
        <div
          role="alert"
          className="rounded-lg bg-red-50 p-3 text-sm text-red-700"
        >
          {error}
        </div>
      )}
      {!orders.length && !error && (
        <div className="rounded-xl border border-line bg-card p-8 text-center text-muted">
          You haven't placed any orders yet.
        </div>
      )}

      {orders.map((order) => {
        const itemSummary = order.items
          .slice(0, 2)
          .map((item) => `${item.name} × ${item.quantity}`)
          .join(", ");
        const remainingItems = order.items.length - 2;
        const canCancel = ["placed", "confirmed"].includes(order.status);
        const nextReviewItem =
          order.status === "delivered"
            ? order.items.find((item) => !item.has_reviewed)
            : null;

        return (
          <article
            key={order.id}
            className="order-card rounded-xl border border-line bg-card p-5 shadow-sm"
          >
            <div className="order-card-header flex flex-wrap items-start justify-between gap-4">
              <div className="order-card-identity">
                <p className="text-xs text-muted">Order number</p>
                <h2 className="font-semibold text-ink">{order.order_number}</h2>
                <p className="mt-1 text-sm text-muted">
                  <span className="order-seller-name">{order.seller_name || "Seller"}</span>
                  <span className="order-placed-date-desktop"> · {dateTime(order.placed_at)}</span>
                  <span className="order-placed-date-mobile">{shortDate(order.placed_at)}</span>
                </p>
              </div>
              <div className="order-card-summary text-right">
                <span className="rounded-full bg-sand px-3 py-1 text-sm font-semibold capitalize text-ink">
                  {label(order.status)}
                </span>
                <p className="mt-2 font-semibold text-ink">
                  {money(order.total)}
                </p>
                <p className="order-total-label text-xs text-muted">Order total</p>
              </div>
            </div>

            <div className="order-card-content mt-4 flex flex-wrap items-end justify-between gap-4 border-t border-line pt-4">
              <div className="order-card-items min-w-0 flex-1">
                <p className="order-items-label text-xs font-semibold text-muted">Items</p>
                <p className="order-items-description mt-1 text-sm text-body">
                  {itemSummary || "No item details available"}
                  {remainingItems > 0 && `, +${remainingItems} more`}
                </p>
              </div>
              <div className="order-card-actions flex flex-wrap gap-2">
                {canCancel && (
                  <button
                    disabled={busy === `cancel-${order.id}`}
                    onClick={() => cancelOrder(order)}
                    className="rounded-lg border border-red-300 px-4 py-2 text-sm font-semibold text-red-700 disabled:opacity-50"
                  >
                    {busy === `cancel-${order.id}`
                      ? "Cancelling…"
                      : "Cancel order"}
                  </button>
                )}
                {nextReviewItem && (
                  <Link
                    to={`/products/${nextReviewItem.product_id}/review`}
                    className="btn-outline px-4 py-2 text-sm"
                  >
                    Write a review
                  </Link>
                )}
                <button
                  type="button"
                  onClick={() => setSelectedOrder(order)}
                  className="btn-gold px-4 py-2 text-sm"
                >
                  View details
                </button>
              </div>
            </div>
          </article>
        );
      })}

      {selectedOrder && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby={`order-details-title-${selectedOrder.id}`}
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
                <p className="text-xs text-muted">{selectedOrder.order_number}</p>
                <h2
                  id={`order-details-title-${selectedOrder.id}`}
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
              {notice && (
                <div
                  role="status"
                  className="rounded-lg bg-green-50 p-3 text-sm text-green-800"
                >
                  {notice}
                </div>
              )}
              {error && (
                <div
                  role="alert"
                  className="rounded-lg bg-red-50 p-3 text-sm text-red-700"
                >
                  {error}
                </div>
              )}

              <section className="grid gap-4 rounded-xl border border-line p-4 sm:grid-cols-2">
                <div>
                  <h3 className="font-semibold text-ink">Order information</h3>
                  <p className="mt-2 text-sm text-muted">
                    Seller: {selectedOrder.seller_name || "—"}
                  </p>
                  <p className="mt-1 text-sm text-muted">
                    Placed: {dateTime(selectedOrder.placed_at)}
                  </p>
                  {selectedOrder.delivered_at && (
                    <p className="mt-1 text-sm text-muted">
                      Delivered: {dateTime(selectedOrder.delivered_at)}
                    </p>
                  )}
                  {selectedOrder.cancel_reason && (
                    <p className="mt-1 text-sm text-muted">
                      Cancellation reason: {selectedOrder.cancel_reason}
                    </p>
                  )}
                </div>
                <div>
                  <h3 className="font-semibold text-ink">Payment</h3>
                  <p className="mt-2 text-sm capitalize text-muted">
                    Method: {label(selectedOrder.payment_method)}
                  </p>
                  <p className="mt-1 text-sm capitalize text-muted">
                    Payment status: {label(selectedOrder.payment_status)}
                  </p>
                  <p className="mt-1 text-sm capitalize text-muted">
                    Refund status: {label(selectedOrder.refund_status)}
                  </p>
                </div>
              </section>

              <section>
                <h3 className="mb-3 font-semibold text-ink">Items</h3>
                <div className="divide-y divide-line rounded-xl border border-line">
                  {selectedOrder.items.map((item) => {
                    const existingReturn = (selectedOrder.returns || []).find(
                      (entry) => entry.order_item_id === item.id,
                    );
                    return (
                      <div
                        key={item.id}
                        className="flex flex-wrap items-center justify-between gap-3 p-4"
                      >
                        <div>
                          <p className="font-semibold text-ink">{item.name}</p>
                          <p className="text-sm text-muted">
                            {money(item.price)} × {item.quantity}
                          </p>
                          {existingReturn && (
                            <p className="mt-1 text-xs capitalize text-muted">
                              Return: {label(existingReturn.status)}
                            </p>
                          )}
                        </div>
                        <div className="flex flex-wrap items-center justify-end gap-3">
                          <p className="font-semibold text-ink">
                            {money(item.price * item.quantity)}
                          </p>
                          {selectedOrder.status === "delivered" &&
                            (item.has_reviewed ? (
                              <span className="text-sm font-semibold text-green-700">
                                Reviewed
                              </span>
                            ) : (
                              <Link
                                to={`/products/${item.product_id}/review`}
                                className="btn-gold px-3 py-2 text-sm"
                              >
                                Write a review
                              </Link>
                            ))}
                          {selectedOrder.status === "delivered" &&
                            !existingReturn && (
                              <button
                                disabled={busy === `return-${item.id}`}
                                onClick={() => returnItem(selectedOrder, item)}
                                className="text-sm font-semibold text-ink underline disabled:opacity-50"
                              >
                                {busy === `return-${item.id}`
                                  ? "Submitting…"
                                  : "Request return"}
                              </button>
                            )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>

              <section className="grid gap-6 sm:grid-cols-2">
                <div>
                  <h3 className="mb-3 font-semibold text-ink">
                    Order tracking
                  </h3>
                  {selectedOrder.tracking.length ? (
                    <ol className="space-y-3">
                      {selectedOrder.tracking.map((entry, index) => (
                        <li
                          key={`${entry.status}-${index}`}
                          className="flex gap-2 text-sm"
                        >
                          <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-gold" />
                          <span className="capitalize text-body">
                            {label(entry.status)}
                            <span className="block text-xs text-muted">
                              {dateTime(entry.changed_at)}
                            </span>
                          </span>
                        </li>
                      ))}
                    </ol>
                  ) : (
                    <p className="text-sm text-muted">
                      No tracking updates yet.
                    </p>
                  )}
                </div>
                <div>
                  <h3 className="mb-3 font-semibold text-ink">Order total</h3>
                  <dl className="space-y-2 text-sm">
                    <div className="flex justify-between gap-3">
                      <dt className="text-muted">Subtotal</dt>
                      <dd className="text-ink">
                        {money(selectedOrder.subtotal)}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-3">
                      <dt className="text-muted">Tax</dt>
                      <dd className="text-ink">{money(selectedOrder.tax)}</dd>
                    </div>
                    <div className="flex justify-between gap-3">
                      <dt className="text-muted">Delivery</dt>
                      <dd className="text-ink">
                        {money(selectedOrder.delivery_charge)}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-3 border-t border-line pt-2 font-bold">
                      <dt className="text-ink">Total</dt>
                      <dd className="text-ink">{money(selectedOrder.total)}</dd>
                    </div>
                  </dl>
                </div>
              </section>

              <section>
                <h3 className="mb-3 font-semibold text-ink">Returns</h3>
                {selectedOrder.returns?.length ? (
                  <div className="space-y-3">
                    {selectedOrder.returns.map((returnRequest) => {
                      const item = selectedOrder.items.find(
                        (entry) => entry.id === returnRequest.order_item_id,
                      );
                      return (
                        <div
                          key={returnRequest.id}
                          className="rounded-xl border border-line p-4 text-sm"
                        >
                          <p className="font-semibold text-ink">
                            {item?.name || "Order item"} · Qty{" "}
                            {returnRequest.quantity}
                          </p>
                          <p className="mt-1 capitalize text-muted">
                            Status: {label(returnRequest.status)}
                          </p>
                          <p className="mt-1 text-muted">
                            Reason: {returnRequest.reason}
                          </p>
                          {returnRequest.comment && (
                            <p className="mt-1 text-muted">
                              Details: {returnRequest.comment}
                            </p>
                          )}
                          {returnRequest.reject_reason && (
                            <p className="mt-1 text-muted">
                              Rejection reason: {returnRequest.reject_reason}
                            </p>
                          )}
                          {returnRequest.refund_amount != null && (
                            <p className="mt-1 text-muted">
                              Refund amount: {money(returnRequest.refund_amount)}
                            </p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <p className="text-sm text-muted">No return requests.</p>
                )}
              </section>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
