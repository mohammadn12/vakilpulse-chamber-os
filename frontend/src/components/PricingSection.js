"use client";

import { useState } from "react";
import Link from "next/link";
import CheckoutModal from "./CheckoutModal";

export default function PricingSection({
  tiers = [],
  brandName = "OpenSaaS",
  subtitle = "Start free and upgrade anytime with global card billing via Lemon Squeezy or Paddle.",
}) {
  const [selectedTier, setSelectedTier] = useState(null);

  function isFreeTier(price) {
    const clean = String(price || "").trim().toLowerCase();
    return clean === "$0" || clean === "0" || clean === "free";
  }

  return (
    <section
      id="pricing"
      className="px-6 py-24"
      style={{ borderTop: "1px solid var(--saas-border)" }}
    >
      <div className="mx-auto max-w-6xl">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="saas-heading text-3xl font-bold tracking-tight sm:text-4xl">
            Simple, Transparent Pricing
          </h2>
          <p className="mt-4 text-sm sm:text-base" style={{ color: "var(--saas-muted)" }}>
            {subtitle}
          </p>
        </div>

        <div className="mt-16 grid gap-8 lg:grid-cols-3">
          {tiers.map((tier) => {
            const free = isFreeTier(tier.price);
            return (
              <div
                key={tier.name}
                className="flex flex-col justify-between rounded-2xl p-8 transition"
                style={{
                  backgroundColor: "var(--saas-surface)",
                  border: tier.highlighted
                    ? "2px solid var(--saas-accent)"
                    : "1px solid var(--saas-border)",
                }}
              >
                <div>
                  <div className="flex items-center justify-between">
                    <h3 className="text-xl font-bold">{tier.name}</h3>
                    {tier.highlighted && (
                      <span
                        className="rounded-full px-3 py-1 text-xs font-bold text-white"
                        style={{ backgroundColor: "var(--saas-accent)" }}
                      >
                        Recommended
                      </span>
                    )}
                  </div>
                  <div className="mt-4 flex items-baseline gap-2">
                    <span className="text-4xl font-extrabold">{tier.price}</span>
                    <span className="text-sm" style={{ color: "var(--saas-muted)" }}>
                      / {tier.period}
                    </span>
                  </div>
                  <p className="mt-3 text-sm" style={{ color: "var(--saas-muted)" }}>
                    {tier.description}
                  </p>
                  <ul className="mt-6 space-y-3 text-sm">
                    {(tier.features || []).map((item) => (
                      <li key={item} className="flex items-start gap-2.5">
                        <span style={{ color: "var(--saas-accent)" }}>✓</span>
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {free ? (
                  <Link
                    href="/login?mode=signup"
                    className="mt-8 block w-full rounded-xl px-4 py-3 text-center text-sm font-semibold transition hover:opacity-90"
                    style={{
                      backgroundColor: "var(--saas-surface-alt)",
                      border: "1px solid var(--saas-border)",
                    }}
                  >
                    {tier.cta || "Start Free"}
                  </Link>
                ) : (
                  <button
                    type="button"
                    onClick={() => setSelectedTier(tier)}
                    className="mt-8 block w-full rounded-xl px-4 py-3 text-center text-sm font-semibold text-white transition hover:opacity-90"
                    style={{
                      background: tier.highlighted
                        ? "linear-gradient(135deg, var(--saas-accent), var(--saas-accent-2))"
                        : "var(--saas-accent)",
                    }}
                  >
                    {tier.cta || `Choose ${tier.name}`}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>

      <CheckoutModal
        tier={selectedTier}
        brandName={brandName}
        onClose={() => setSelectedTier(null)}
      />
    </section>
  );
}
