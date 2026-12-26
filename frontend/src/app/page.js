import Link from "next/link";
import NicheShowcase from "../components/NicheShowcase";
import PricingSection from "../components/PricingSection";
import ThemeToggle from "../components/ThemeToggle";

const REAL_PLATFORM_FACTS = [
  { label: "Indian Jurisdictions Covered", value: "25 High Courts + SC" },
  { label: "Verified Old ↔ New Law Mappings", value: "45+ Bare-Act Sections" },
  { label: "Indian Drafting Languages", value: "8 Languages" },
];

const CAPABILITIES = [
  {
    title: "Court Diary, Roznama & Fee Tracker",
    description:
      "Track CNR/case numbers, next hearing dates with Today's Cause List alerts, chronological Roznama order logs, ₹ fees (Agreed/Received/Due), and 1-click WhatsApp client updates.",
  },
  {
    title: "All-India Jurisdiction Command Strip",
    description:
      "Select any Indian State & High Court (or Supreme Court) to instantly adapt pleading headings, Bar Council prefixes, State Court Fee Acts, and 1-click Live Cause List & Display Board links.",
  },
  {
    title: "8-Language Legal Drafter & Instant Court Forms",
    description:
      "Draft court-ready petitions, bail applications, NI Act 138 notices, writs, Vakalatnamas, Affidavits, and BSA Sec 63 certificates in English, Hindi, Marathi, Gujarati, Tamil, Telugu, Kannada, or Bengali — exportable to MS Word (.doc).",
  },
  {
    title: "Real PDF / FIR / Legal Notice Analyzer",
    description:
      "Upload actual text-based .PDF or .TXT legal documents to extract statutory findings, procedural loopholes, case strength assessment, and ready-to-edit reply drafts.",
  },
  {
    title: "Verified IPC ↔ BNS · CrPC ↔ BNSS · IEA ↔ BSA",
    description:
      "Zero-hallucination deterministic Bare-Act reference table with bailability, punishment, triable court, and courtroom practice notes across India's 2023 criminal law transition.",
  },
  {
    title: "Limitation Act & State Court Fee Calculators",
    description:
      "Exact statutory last filing dates for NI Act 138 (30+15+30), Appeals, Arbitration Sec 34 (120-day hard stop), Civil Suits, and State Court Fee estimates with direct e-Challan links.",
  },
];

const PRICING_TIERS = [
  {
    name: "Solo Advocate",
    price: "₹0",
    period: "forever",
    description: "Complete open-source Chamber OS for independent Indian advocates.",
    features: [
      "Court Diary, Roznama & WhatsApp Client Updates",
      "All 25 High Courts + Supreme Court Directory",
      "45+ Verified BNS/BNSS/BSA Reference & Calculators",
      "8-Language AI Drafter (.DOC) & Real PDF Analyzer",
    ],
    cta: "Open Free Chamber",
    highlighted: false,
  },
  {
    name: "Chamber Pro",
    price: "₹999",
    period: "month · or ₹7,999/yr (Save 33%)",
    description: "For busy litigation chambers needing hosted cloud persistence & priority AI.",
    features: [
      "Everything in Solo Advocate",
      "Dedicated India-region PostgreSQL case backup",
      "Priority high-speed AI drafting & PDF audits",
      "e-Filing 3.0 PDF Auto-Builder & Live UPI QR Memos",
    ],
    cta: "Upgrade to Chamber Pro",
    highlighted: true,
  },
  {
    name: "Law Firm",
    price: "₹2,499",
    period: "month · or ₹19,999/yr",
    description: "For multi-advocate chambers handling parallel High Court & tribunal matters.",
    features: [
      "Everything in Chamber Pro",
      "Multi-advocate chamber access",
      "Custom court rule templates & workflows",
      "DPDP Act 2023 Compliance & Priority Support",
    ],
    cta: "Upgrade to Law Firm",
    highlighted: false,
  },
];

export default function LandingPage() {
  return (
    <div
      className="min-h-screen"
      style={{ backgroundColor: "var(--saas-bg)", color: "var(--saas-text)" }}
    >
      {/* Navigation */}
      <header
        className="sticky top-0 z-20 backdrop-blur-md"
        style={{
          backgroundColor: "color-mix(in srgb, var(--saas-bg) 88%, transparent)",
          borderBottom: "1px solid var(--saas-border)",
        }}
      >
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-4 py-3 sm:px-6 sm:py-4">
          <Link href="/" className="flex min-w-0 items-center gap-2.5">
            <img
              src="/vakilpulse-logo.jpg"
              alt="VakilPulse Chamber OS Emblem"
              className="h-9 w-9 shrink-0 rounded-xl border object-cover shadow-lg sm:h-10 sm:w-10"
              style={{ borderColor: "var(--saas-accent)" }}
            />
            <div className="min-w-0">
              <span className="saas-heading block truncate text-base font-bold leading-tight sm:text-lg">
                VakilPulse
              </span>
              <span className="hidden text-[10px] sm:block" style={{ color: "var(--saas-muted)" }}>
                Chamber OS · All-India Digital Law Chamber
              </span>
            </div>
          </Link>

          <nav
            className="hidden items-center gap-8 text-xs font-semibold uppercase tracking-wider md:flex"
            style={{ color: "var(--saas-muted)" }}
          >
            <a href="#capabilities" className="transition hover:text-white">
              Chamber Modules
            </a>
            <a href="#pricing" className="transition hover:text-white">
              Plans
            </a>
            <Link href="/dashboard" className="transition hover:text-white">
              Open Chamber OS
            </Link>
          </nav>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2.5">
            <ThemeToggle />
            <Link
              href="/login"
              className="hidden rounded-lg px-3 py-2 text-xs font-semibold transition hover:opacity-80 sm:inline-block"
              style={{ color: "var(--saas-muted)" }}
            >
              Sign In
            </Link>
            <Link
              href="/login?mode=signup"
              className="chamber-gold-btn whitespace-nowrap rounded-xl px-3 py-2 text-[11px] font-bold sm:px-4 sm:text-xs"
            >
              Open Chamber
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section with Architectural Law Chamber Backdrop */}
      <section className="relative overflow-hidden px-4 pb-16 pt-14 sm:px-6 sm:pb-20 sm:pt-28">
        <div
          className="pointer-events-none absolute inset-0 bg-cover bg-center opacity-30"
          style={{ backgroundImage: "url('/chamber-hero-bg.jpg')" }}
        />
        <div
          className="pointer-events-none absolute inset-0"
          style={{ background: "var(--saas-hero-overlay)" }}
        />
        <div className="relative mx-auto max-w-5xl text-center">
          <span
            className="inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-xs font-semibold"
            style={{
              backgroundColor: "var(--saas-surface)",
              border: "1px solid var(--saas-border)",
              color: "var(--saas-accent)",
            }}
          >
            ⚖ Built for Practising Indian Advocates · Civil · Criminal · Family · Corporate · High Courts
          </span>

          <h1 className="saas-heading mt-7 text-4xl font-bold tracking-tight sm:text-6xl">
            The Digital Chamber Operating System for{" "}
            <span
              className="bg-clip-text text-transparent"
              style={{
                backgroundImage:
                  "linear-gradient(135deg, var(--saas-accent), var(--saas-accent-2))",
              }}
            >
              {" "}Indian Advocates
            </span>
          </h1>

          <p
            className="mx-auto mt-6 max-w-2xl text-base leading-relaxed sm:text-lg"
            style={{ color: "var(--saas-muted)" }}
          >
            Manage daily court diaries, Roznama logs, verified BNS/BNSS/BSA conversions,
            8-language MS Word pleading drafts, real PDF legal audits, and statutory
            deadlines across all 25 Indian High Courts and the Supreme Court of India.
          </p>

          <div className="mt-10 flex flex-col items-center justify-center gap-4 sm:flex-row">
            <Link
              href="/login?mode=signup"
              className="chamber-gold-btn w-full rounded-xl px-8 py-3.5 text-sm font-bold sm:w-auto"
            >
              Start Your Free Chamber
            </Link>
            <Link
              href="/login?mode=demo"
              className="w-full rounded-xl px-8 py-3.5 text-sm font-semibold transition hover:opacity-85 sm:w-auto"
              style={{
                backgroundColor: "var(--saas-surface)",
                border: "1px solid var(--saas-border)",
              }}
            >
              ⚡ Try Live Guest Chamber Demo
            </Link>
          </div>

          {/* 100% Real, Verifiable Platform Facts */}
          <div className="mx-auto mt-14 grid max-w-3xl gap-4 sm:grid-cols-3">
            {REAL_PLATFORM_FACTS.map((item) => (
              <div key={item.label} className="chamber-card rounded-2xl p-5">
                <p
                  className="saas-heading text-xl font-bold"
                  style={{ color: "var(--saas-accent)" }}
                >
                  {item.value}
                </p>
                <p className="mt-1 text-xs" style={{ color: "var(--saas-muted)" }}>
                  {item.label}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Live Verified Bare-Act Interactive Preview */}
      <NicheShowcase />

      {/* Real Capabilities Grid */}
      <section
        id="capabilities"
        className="px-6 py-24"
        style={{ borderTop: "1px solid var(--saas-border)" }}
      >
        <div className="mx-auto max-w-6xl">
          <div className="mx-auto max-w-2xl text-center">
            <span
              className="text-xs font-bold uppercase tracking-wider"
              style={{ color: "var(--saas-accent)" }}
            >
              6 Core Suites · 12 Live Chamber &amp; Bench Modules
            </span>
            <h2 className="saas-heading mt-2 text-3xl font-bold sm:text-4xl">
              Built Around Real Indian Courtroom Workflows
            </h2>
          </div>

          <div className="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {CAPABILITIES.map((cap, idx) => (
              <div key={cap.title} className="chamber-card rounded-2xl p-6">
                <span
                  className="inline-flex h-9 w-9 items-center justify-center rounded-lg font-mono text-xs font-black text-slate-950"
                  style={{ backgroundColor: "var(--saas-accent)" }}
                >
                  0{idx + 1}
                </span>
                <h3 className="saas-heading mt-4 text-lg font-bold">{cap.title}</h3>
                <p
                  className="mt-2 text-xs leading-relaxed"
                  style={{ color: "var(--saas-muted)" }}
                >
                  {cap.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing Section */}
      <PricingSection
        tiers={PRICING_TIERS}
        brandName="VakilPulse Chamber OS"
        subtitle="Free for solo Indian advocates — upgrade only when your chamber needs dedicated cloud scaling."
      />

      {/* Footer */}
      <footer
        className="px-6 py-10 text-center text-xs"
        style={{
          borderTop: "1px solid var(--saas-border)",
          color: "var(--saas-muted)",
        }}
      >
        <p>
          VakilPulse Chamber OS — Built for Indian Advocates. Always verify statutory text &amp; case citations against official law reports before filing. ·{" "}
          <Link href="/privacy" className="font-semibold underline" style={{ color: "var(--saas-accent)" }}>
            DPDP Act 2023 Privacy &amp; Data Erasure Policy
          </Link>
        </p>
      </footer>
    </div>
  );
}
