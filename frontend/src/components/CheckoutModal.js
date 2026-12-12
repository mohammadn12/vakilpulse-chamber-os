"use client";

import { useState } from "react";

const DEFAULT_CHECKOUT_URL = process.env.NEXT_PUBLIC_CHECKOUT_URL || "";
const BILLING_PROVIDER =
  process.env.NEXT_PUBLIC_BILLING_PROVIDER || "Lemon Squeezy / Paddle";

export default function CheckoutModal({ tier, brandName = "VakilPulse", onClose }) {
  const [customerEmail, setCustomerEmail] = useState("");
  const [copied, setCopied] = useState(false);

  if (!tier) return null;

  const baseUrl = tier.checkoutUrl || DEFAULT_CHECKOUT_URL;

  function buildCheckoutHref() {
    if (!baseUrl) return "";
    try {
      const url = new URL(baseUrl);
      if (customerEmail.trim()) {
        url.searchParams.set("checkout[email]", customerEmail.trim());
        url.searchParams.set("email", customerEmail.trim());
      }
      url.searchParams.set("plan", tier.name.toLowerCase().replace(/\s+/g, "-"));
      return url.toString();
    } catch {
      return baseUrl;
    }
  }

  const checkoutHref = buildCheckoutHref();

  function handleProceed(e) {
    e.preventDefault();
    if (!checkoutHref) return;
    window.open(checkoutHref, "_blank", "noopener,noreferrer");
  }

  function handleCopyEnv() {
    navigator.clipboard?.writeText(
      "NEXT_PUBLIC_CHECKOUT_URL=https://your-store.lemonsqueezy.com/checkout/buy/your-variant-id"
    );
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 px-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="checkout-modal-title"
    >
      <div className="chamber-card relative w-full max-w-md rounded-2xl p-6">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close billing modal"
          className="absolute right-4 top-4 rounded-lg px-2 py-1 text-xs opacity-70 hover:opacity-100"
        >
          ✕
        </button>

        <span
          className="inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-bold"
          style={{
            backgroundColor: "var(--saas-surface-alt)",
            border: "1px solid var(--saas-border)",
            color: "var(--saas-accent)",
          }}
        >
          Secure Card Checkout · {BILLING_PROVIDER}
        </span>

        <h3 id="checkout-modal-title" className="saas-heading mt-3 text-xl font-bold">
          Upgrade to {brandName} {tier.name}
        </h3>
        <div className="mt-1 flex items-baseline gap-2">
          <span className="text-3xl font-extrabold" style={{ color: "var(--saas-accent)" }}>
            {tier.price}
          </span>
          <span className="text-sm" style={{ color: "var(--saas-muted)" }}>
            / {tier.period}
          </span>
        </div>
        <p className="mt-2 text-xs" style={{ color: "var(--saas-muted)" }}>
          {tier.description}
        </p>

        <ul
          className="mt-4 space-y-1.5 rounded-xl p-3.5 text-xs"
          style={{
            backgroundColor: "var(--saas-surface-alt)",
            border: "1px solid var(--saas-border)",
          }}
        >
          {(tier.features || []).map((item) => (
            <li key={item} className="flex items-start gap-2">
              <span style={{ color: "var(--saas-accent)" }}>✓</span>
              <span>{item}</span>
            </li>
          ))}
        </ul>

        <form onSubmit={handleProceed} className="mt-5 space-y-4">
          <div>
            <label
              htmlFor="billing-email"
              className="mb-1.5 block text-xs font-semibold"
              style={{ color: "var(--saas-muted)" }}
            >
              Billing Email
            </label>
            <input
              id="billing-email"
              type="email"
              required
              value={customerEmail}
              onChange={(e) => setCustomerEmail(e.target.value)}
              placeholder="counsel@chamber.in"
              className="w-full rounded-xl px-3.5 py-2.5 text-sm focus:outline-none"
              style={{
                backgroundColor: "var(--saas-surface-alt)",
                border: "1px solid var(--saas-border)",
              }}
            />
          </div>

          {checkoutHref ? (
            <button
              type="submit"
              className="chamber-gold-btn w-full rounded-xl px-4 py-3 text-sm font-bold"
            >
              Continue to Card Checkout →
            </button>
          ) : (
            <div
              className="rounded-xl p-3.5 text-xs"
              style={{
                backgroundColor: "rgba(212, 175, 55, 0.08)",
                border: "1px solid var(--saas-border)",
              }}
            >
              <p className="font-bold" style={{ color: "var(--saas-accent)" }}>
                Payment link not configured yet
              </p>
              <p className="mt-1" style={{ color: "var(--saas-muted)" }}>
                Set <code className="font-mono">NEXT_PUBLIC_CHECKOUT_URL</code> in Vercel
                Environment Variables to activate live Lemon Squeezy / Paddle checkout.
              </p>
              <button
                type="button"
                onClick={handleCopyEnv}
                className="mt-2.5 rounded-lg px-3 py-1.5 text-[11px] font-bold"
                style={{
                  backgroundColor: "var(--saas-surface-alt)",
                  border: "1px solid var(--saas-border)",
                }}
              >
                {copied ? "Copied!" : "Copy Env Variable Name"}
              </button>
            </div>
          )}
        </form>
      </div>
    </div>
  );
}
