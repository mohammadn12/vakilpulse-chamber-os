import Link from "next/link";
import NicheShowcase from "../components/NicheShowcase";
import PricingSection from "../components/PricingSection";

const BRAND_NAME = "VakilPulse";
const BRAND_INITIALS = "VA";
const BADGE_TEXT = "AI Chamber";
const HERO_HEADLINE = "Instant";
const HERO_HIGHLIGHT = "Legal Drafts";
const HERO_SUBHEADLINE = "Generate court\u2011ready writs, notices and strategy briefs in seconds, powered by India\u2011specific statutes and case law.";
const SIGNATURE_CAPABILITY = "Dynamic Precedent Mapping";
const DESIGN_VIBE = "noir jurisprudence";
const LAYOUT_STYLE = "terminal-grid";

const HERO_STATS = [
  {
    "label": "Drafts per minute",
    "value": "27"
  },
  {
    "label": "Case win uplift",
    "value": "+23%"
  },
  {
    "label": "Hours saved weekly",
    "value": "12h"
  }
];
const FEATURES = [
  {
    "title": "AI Writ Generator",
    "description": "Auto\u2011compose Bombay High Court writs, RERA notices, and IPC petitions with jurisdiction\u2011aware clauses."
  },
  {
    "title": "Statute Cross\u2011Reference Engine",
    "description": "Instantly surface relevant sections of BNS, BNSS, CrPC, and NI Act with contextual annotations."
  },
  {
    "title": "Court Calendar Sync",
    "description": "Bidirectional sync with Mumbai courts\u2019 e\u2011filing calendars, reminders, and filing deadlines."
  },
  {
    "title": "Cross\u2011Examination Coach",
    "description": "Generate probing questions and objection suggestions tailored to opposing counsel\u2019s prior filings."
  },
  {
    "title": "Litigation Cost Optimizer",
    "description": "Predict fees, court costs, and settlement ranges using historic Indian case data."
  },
  {
    "title": "Multi\u2011Jurisdiction Tracker",
    "description": "Track parallel proceedings across state, central, and tribunal courts in a single pane."
  }
];
const PRICING_TIERS = [
  {
    "name": "Free",
    "price": "$0",
    "period": "month",
    "description": "Starter kit for solo advocates",
    "features": [
      "5 drafts/mo",
      "Basic case lookup",
      "Email support",
      "Community forum"
    ],
    "cta": "Start Free",
    "highlighted": false
  },
  {
    "name": "Pro",
    "price": "$29",
    "period": "month",
    "description": "Full\u2011fledged chamber suite",
    "features": [
      "Unlimited drafts",
      "Advanced precedent map",
      "Calendar sync",
      "Priority chat"
    ],
    "cta": "Go Pro",
    "highlighted": true
  },
  {
    "name": "Scale",
    "price": "$99",
    "period": "month",
    "description": "Enterprise for large law firms",
    "features": [
      "Team admin panel",
      "Custom integrations",
      "Dedicated account manager",
      "SLAs & audit logs"
    ],
    "cta": "Upgrade to Scale",
    "highlighted": false
  }
];

export default function LandingPage() {
  const isSplit = LAYOUT_STYLE === "split-hero";
  const isBento = LAYOUT_STYLE === "bento";
  const isEditorial = LAYOUT_STYLE === "editorial";

  return (
    <div
      className="min-h-screen"
      style={{ backgroundColor: "var(--saas-bg)", color: "var(--saas-text)" }}
    >
      {/* Navigation */}
      <header
        className="sticky top-0 z-20 backdrop-blur"
        style={{
          backgroundColor: "color-mix(in srgb, var(--saas-bg) 88%, transparent)",
          borderBottom: "1px solid var(--saas-border)",
        }}
      >
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <Link href="/" className="flex items-center gap-2.5 text-lg font-bold tracking-tight">
            <span
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl text-xs font-black text-white shadow"
              style={{
                background:
                  "linear-gradient(135deg, var(--saas-accent), var(--saas-accent-2))",
              }}
            >
              {BRAND_INITIALS}
            </span>
            <span className="saas-heading">{BRAND_NAME}</span>
          </Link>

          <nav
            className="hidden items-center gap-8 text-sm font-medium md:flex"
            style={{ color: "var(--saas-muted)" }}
          >
            <a href="#features" className="transition hover:opacity-80">
              Capabilities
            </a>
            <a href="#pricing" className="transition hover:opacity-80">
              Pricing
            </a>
            <Link href="/dashboard" className="transition hover:opacity-80">
              Workspace
            </Link>
          </nav>

          <div className="flex items-center gap-3">
            <Link
              href="/login"
              className="rounded-lg px-4 py-2 text-sm font-medium transition hover:opacity-80"
              style={{ color: "var(--saas-muted)" }}
            >
              Sign In
            </Link>
            <Link
              href="/login?mode=signup"
              className="rounded-xl px-4 py-2 text-sm font-semibold text-white transition hover:opacity-90"
              style={{ backgroundColor: "var(--saas-accent)" }}
            >
              Get Started
            </Link>
          </div>
        </div>
      </header>

      {/* Adaptive Hero Architecture */}
      <section className="relative overflow-hidden px-6 pb-20 pt-16 sm:pt-24">
        <div
          className={`mx-auto max-w-6xl ${
            isSplit ? "grid items-center gap-12 lg:grid-cols-12" : "max-w-4xl text-center"
          }`}
        >
          <div className={isSplit ? "lg:col-span-7 text-left" : ""}>
            <span
              className="inline-flex items-center gap-2 rounded-full px-3.5 py-1 text-xs font-semibold"
              style={{
                backgroundColor: "var(--saas-surface)",
                border: "1px solid var(--saas-border)",
                color: "var(--saas-accent)",
              }}
            >
              ● {BADGE_TEXT}
            </span>

            <h1 className="saas-heading mt-6 text-4xl font-extrabold tracking-tight sm:text-6xl">
              {HERO_HEADLINE}{" "}
              <span
                className="bg-clip-text text-transparent"
                style={{
                  backgroundImage:
                    "linear-gradient(135deg, var(--saas-accent), var(--saas-accent-2))",
                }}
              >
                {HERO_HIGHLIGHT}
              </span>
            </h1>

            <p
              className={`mt-6 text-lg leading-relaxed ${
                isSplit ? "max-w-xl" : "mx-auto max-w-2xl"
              }`}
              style={{ color: "var(--saas-muted)" }}
            >
              {HERO_SUBHEADLINE}
            </p>

            <div
              className={`mt-9 flex flex-col gap-3 sm:flex-row ${
                isSplit ? "items-start" : "items-center justify-center"
              }`}
            >
              <Link
                href="/login?mode=signup"
                className="w-full rounded-xl px-7 py-3.5 text-center text-sm font-bold text-white shadow-lg transition hover:opacity-90 sm:w-auto"
                style={{
                  background:
                    "linear-gradient(135deg, var(--saas-accent), var(--saas-accent-2))",
                }}
              >
                Start Free Workspace
              </Link>
              <Link
                href="/dashboard"
                className="w-full rounded-xl px-7 py-3.5 text-center text-sm font-semibold transition hover:opacity-80 sm:w-auto"
                style={{
                  backgroundColor: "var(--saas-surface)",
                  border: "1px solid var(--saas-border)",
                }}
              >
                Open AI Analyzer
              </Link>
            </div>
          </div>

          {/* Split-Hero Live Capability Card OR Horizontal Stats Bar */}
          {isSplit ? (
            <div
              className="rounded-3xl p-7 shadow-2xl lg:col-span-5"
              style={{
                backgroundColor: "var(--saas-surface)",
                border: "1px solid var(--saas-border)",
              }}
            >
              <p
                className="text-xs font-bold uppercase tracking-wider"
                style={{ color: "var(--saas-accent)" }}
              >
                Signature Capability · {DESIGN_VIBE}
              </p>
              <h2 className="saas-heading mt-2 text-xl font-bold">
                {SIGNATURE_CAPABILITY}
              </h2>
              <div className="mt-6 grid gap-3">
                {HERO_STATS.map((stat) => (
                  <div
                    key={stat.label}
                    className="flex items-center justify-between rounded-2xl px-4 py-3.5"
                    style={{
                      backgroundColor: "var(--saas-surface-alt)",
                      border: "1px solid var(--saas-border)",
                    }}
                  >
                    <span className="text-xs font-medium" style={{ color: "var(--saas-muted)" }}>
                      {stat.label}
                    </span>
                    <span
                      className="text-lg font-extrabold"
                      style={{ color: "var(--saas-accent)" }}
                    >
                      {stat.value}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="mx-auto mt-14 grid max-w-3xl gap-4 sm:grid-cols-3">
              {HERO_STATS.map((stat) => (
                <div
                  key={stat.label}
                  className="rounded-2xl p-5"
                  style={{
                    backgroundColor: "var(--saas-surface)",
                    border: "1px solid var(--saas-border)",
                  }}
                >
                  <p
                    className="text-2xl font-extrabold"
                    style={{ color: "var(--saas-accent)" }}
                  >
                    {stat.value}
                  </p>
                  <p className="mt-1 text-xs" style={{ color: "var(--saas-muted)" }}>
                    {stat.label}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Interactive Simulator + Workflow Component */}
      <NicheShowcase />

      {/* Adaptive Capabilities Section */}
      <section
        id="features"
        className="px-6 py-24"
        style={{ borderTop: "1px solid var(--saas-border)" }}
      >
        <div className="mx-auto max-w-6xl">
          <div className="mx-auto max-w-2xl text-center">
            <span
              className="text-xs font-bold uppercase tracking-wider"
              style={{ color: "var(--saas-accent)" }}
            >
              {SIGNATURE_CAPABILITY}
            </span>
            <h2 className="saas-heading mt-2 text-3xl font-bold tracking-tight sm:text-4xl">
              Engineered Specifically for {BRAND_NAME}
            </h2>
          </div>

          {isEditorial ? (
            <div className="mt-14 divide-y" style={{ borderColor: "var(--saas-border)" }}>
              {FEATURES.map((feature, idx) => (
                <div
                  key={feature.title}
                  className="grid gap-4 py-7 md:grid-cols-12 md:items-center"
                >
                  <span
                    className="font-mono text-sm font-bold md:col-span-1"
                    style={{ color: "var(--saas-accent)" }}
                  >
                    0{idx + 1}
                  </span>
                  <h3 className="saas-heading text-xl font-bold md:col-span-4">
                    {feature.title}
                  </h3>
                  <p
                    className="text-sm leading-relaxed md:col-span-7"
                    style={{ color: "var(--saas-muted)" }}
                  >
                    {feature.description}
                  </p>
                </div>
              ))}
            </div>
          ) : (
            <div className="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {FEATURES.map((feature, idx) => (
                <div
                  key={feature.title}
                  className={`rounded-2xl p-6 transition ${
                    isBento && (idx === 0 || idx === 3) ? "lg:col-span-2" : ""
                  }`}
                  style={{
                    backgroundColor: "var(--saas-surface)",
                    border: "1px solid var(--saas-border)",
                  }}
                >
                  <div
                    className="mb-4 inline-flex h-10 w-10 items-center justify-center rounded-xl text-sm font-bold text-white"
                    style={{ backgroundColor: "var(--saas-accent)" }}
                  >
                    0{idx + 1}
                  </div>
                  <h3 className="saas-heading text-lg font-bold">{feature.title}</h3>
                  <p
                    className="mt-2 text-sm leading-relaxed"
                    style={{ color: "var(--saas-muted)" }}
                  >
                    {feature.description}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Pricing Section with Global Card Checkout Modal */}
      <PricingSection
        tiers={PRICING_TIERS}
        brandName={BRAND_NAME}
        subtitle={`Start free with ${BRAND_NAME} and upgrade anytime with global card billing.`}
      />

      {/* Footer */}
      <footer
        className="px-6 py-10 text-center text-sm"
        style={{
          borderTop: "1px solid var(--saas-border)",
          color: "var(--saas-muted)",
        }}
      >
        <p>{BRAND_NAME} · {DESIGN_VIBE} · Built with Autonomous SaaS Factory v2.0</p>
      </footer>
    </div>
  );
}
