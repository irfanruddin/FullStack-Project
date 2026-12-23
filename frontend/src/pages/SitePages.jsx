import { Link } from "react-router-dom";

function InfoPage({ title, intro, sections }) {
  return (
    <article className="mx-auto max-w-3xl">
      <h1 className="font-display text-4xl font-bold text-ink">{title}</h1>
      <p className="mt-3 text-muted">{intro}</p>
      <div className="mt-6 space-y-4">
        {sections.map((section) => (
          <section key={section.title} className="card p-6">
            <h2 className="font-display text-2xl">{section.title}</h2>
            {section.paragraphs?.map((paragraph) => (
              <p key={paragraph} className="mt-3 text-body">{paragraph}</p>
            ))}
            {section.contactEmail && (
              <p className="mt-3 text-body">
                {section.contactLabel || "Email"}:{" "}
                <a className="underline" href={`mailto:${section.contactEmail}`}>
                  {section.contactEmail}
                </a>
              </p>
            )}
            {section.items && (
              <ul className="mt-3 list-disc space-y-2 pl-6 text-body">
                {section.items.map((item) => <li key={item}>{item}</li>)}
              </ul>
            )}
          </section>
        ))}
      </div>
    </article>
  );
}

export function AboutPage() {
  return (
    <InfoPage
      title="About UrbanCart"
      intro="UrbanCart is a marketplace-style shopping application connecting customers with approved sellers."
      sections={[
        {
          title: "What you can do",
          items: [
            "Browse and search products, then narrow results by category, price, rating, stock and sort order.",
            "Save products to a wishlist, add products to a cart, and manage delivery addresses.",
            "Place orders, view order status, request eligible cancellations or returns, and download invoices.",
            "Write one product review after the product has been delivered.",
          ],
        },
        {
          title: "How checkout works",
          paragraphs: [
            "A checkout containing products from multiple sellers is split into separate seller orders.",
            "Cash on delivery is available. Online payments currently run in test mode; the app states that no real money is charged.",
          ],
        },
        {
          title: "Store status",
          paragraphs: ["TODO: Confirm whether UrbanCart is a student demo or a live store."],
        },
      ]}
    />
  );
}

export function HelpPage() {
  return (
    <InfoPage
      title="Help"
      intro="Answers based on the features currently available in UrbanCart."
      sections={[
        {
          title: "Payments",
          paragraphs: [
            "You can choose cash on delivery or online payment. Online payment is simulated test mode and does not charge real money.",
          ],
        },
        {
          title: "Orders and cancellations",
          paragraphs: [
            "View order status and tracking from My Orders. An order can be cancelled while its status is placed or confirmed; cancellation is unavailable after it ships.",
          ],
        },
        {
          title: "Returns and refunds",
          paragraphs: [
            "A return request can be submitted for a delivered order during the configured return window (5 days by default). The app records return and refund status; the customer flow does not transfer refund payments.",
          ],
        },
        {
          title: "Product reviews",
          paragraphs: [
            "A customer can review a product after an order containing it is delivered. Each customer can review each product once.",
          ],
        },
        {
          title: "Contact support",
          paragraphs: ["For assistance with accounts, orders or shopping questions, email:"],
          contactEmail: "irfanruddin5@gmail.com",
        },
      ]}
    />
  );
}

export function PrivacyPolicyPage() {
  return (
    <InfoPage
      title="Privacy Policy"
      intro="Draft based on the information the current application uses. TODO items must be confirmed before treating this as a complete policy."
      sections={[
        {
          title: "Information used by the app",
          items: [
            "Account details such as name, email address and phone number.",
            "Delivery details saved to an account and copied to orders.",
            "Cart, wishlist, order, payment-method and return-status information needed for shopping features.",
            "Product ratings and optional review titles and written feedback.",
          ],
        },
        {
          title: "Why the app uses it",
          paragraphs: [
            "The application uses this information to provide account access, shopping, checkout, order tracking, returns and product-review features.",
            "Online payments are currently simulated in test mode. TODO: Confirm whether test payment inputs are retained or logged and document any production payment provider.",
          ],
        },
        {
          title: "Details to complete",
          items: [
            "TODO: Identify the data controller and confirm applicable jurisdiction and user rights.",
            "TODO: Document retention and deletion periods, data-sharing recipients, hosting, analytics and security practices.",
          ],
          contactEmail: "irfanruddin5@gmail.com",
          contactLabel: "Privacy contact email",
        },
      ]}
    />
  );
}

export function TermsPage() {
  return (
    <InfoPage
      title="Terms and Conditions"
      intro="Draft usage information based on current app behavior. TODO: Review and complete the legal and store-specific terms before using this as a binding agreement."
      sections={[
        {
          title: "Using UrbanCart",
          paragraphs: [
            "Customers can browse products from approved sellers, maintain a cart or wishlist, place orders and use the order-management features available in their account.",
            "Product availability and stock are checked during checkout. Orders containing products from different sellers are created as separate orders.",
          ],
        },
        {
          title: "Payments and orders",
          paragraphs: [
            "Cash on delivery is available. Online payment is currently test mode only and does not charge real money.",
          ],
        },
        {
          title: "Cancellations, returns and reviews",
          paragraphs: [
            "The app permits cancellation while an order is placed or confirmed. Return requests are available for delivered orders within the configured return window, which defaults to 5 days. Product reviews are limited to one per customer for a product after delivery.",
          ],
        },
        {
          title: "Terms to complete",
          items: [
            "TODO: Confirm the live-store status, seller/customer responsibilities and final terms of sale.",
            "TODO: Confirm delivery commitments, final return/refund handling, liability terms and dispute/jurisdiction details.",
          ],
        },
      ]}
    />
  );
}

export function ContactPage() {
  return (
    <InfoPage
      title="Contact UrbanCart"
      intro="Contact details supplied for this project:"
      sections={[
        {
          title: "Support",
          paragraphs: ["TODO: Confirm whether this is a student demo or a live store."],
          contactEmail: "irfanruddin5@gmail.com",
        },
      ]}
    />
  );
}

export function NotFoundPage() {
  return (
    <div className="card mx-auto mt-10 max-w-xl p-10 text-center">
      <p className="text-sm font-bold uppercase tracking-wider text-gold-dark">Error 404</p>
      <h1 className="mt-2 font-display text-4xl">Page not found</h1>
      <p className="mt-3 text-muted">That page doesn’t exist or may have moved.</p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <Link to="/" className="btn-gold">Go to home</Link>
        <Link to="/products" className="btn-outline">Browse products</Link>
      </div>
    </div>
  );
}
