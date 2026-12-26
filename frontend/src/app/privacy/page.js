"use client";

import { useState } from "react";
import Link from "next/link";
import ThemeToggle from "../../components/ThemeToggle";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

export default function PrivacyPolicyPage() {
  const [statusMsg, setStatusMsg] = useState("");
  const [busy, setBusy] = useState(false);

  async function handleExportData() {
    const token = typeof window !== "undefined" ? localStorage.getItem("saas_token") : "";
    if (!token) {
      setStatusMsg("Please sign in first to export your chamber records.");
      return;
    }
    setBusy(true);
    setStatusMsg("");
    try {
      const res = await fetch(`${API_URL}/api/privacy/export-data`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || "Export failed.");
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "vakilpulse-chamber-data-export.json";
      a.click();
      URL.revokeObjectURL(url);
      setStatusMsg("✓ Complete chamber data exported cleanly (JSON).");
    } catch (err) {
      setStatusMsg(`Error: ${err.message}`);
    } finally {
      setBusy(false);
    }
  }

  async function handleEraseAccount() {
    const token = typeof window !== "undefined" ? localStorage.getItem("saas_token") : "";
    if (!token) {
      setStatusMsg("Please sign in first to erase your private account.");
      return;
    }
    if (!window.confirm("Permanently erase ALL your cases, Roznama, clients, caveats, expenses, and account? This cannot be undone.")) {
      return;
    }
    setBusy(true);
    setStatusMsg("");
    try {
      const res = await fetch(`${API_URL}/api/privacy/erase-account`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || "Erasure failed.");
      localStorage.removeItem("saas_token");
      localStorage.removeItem("saas_user");
      localStorage.removeItem("vp_offline_cases");
      setStatusMsg("✓ Account and all chamber records permanently erased per DPDP Act 2023.");
    } catch (err) {
      setStatusMsg(`Error: ${err.message}`);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="min-h-screen px-6 py-10" style={{ backgroundColor: "var(--saas-bg)", color: "var(--saas-text)" }}>
      <div className="mx-auto max-w-3xl space-y-6">
        <div className="flex items-center justify-between gap-4">
          <Link href="/" className="text-xs font-bold hover:underline" style={{ color: "var(--saas-accent)" }}>
            ← Back to VakilPulse Home
          </Link>
          <ThemeToggle />
        </div>

        <div className="chamber-card rounded-2xl p-8 space-y-5">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider" style={{ color: "var(--saas-accent)" }}>
              India DPDP Act 2023 · Advocate Confidentiality &amp; AI Ethics
            </span>
            <h1 className="saas-heading mt-2 text-3xl font-bold">
              Privacy, Data Security &amp; Right to Erasure
            </h1>
          </div>

          <section className="space-y-2 text-xs leading-relaxed" style={{ color: "var(--saas-muted)" }}>
            <h2 className="text-sm font-bold" style={{ color: "var(--saas-text)" }}>
              1. Advocate-Client Privilege &amp; Data Isolation
            </h2>
            <p>
              All case diaries, Roznama notes, client records, caveats, and disbursement ledgers stored in VakilPulse are strictly scoped to your authenticated chamber account via encrypted JWT sessions and HTTPS/TLS transport. We never sell, share, or train public AI models on your private chamber database.
            </p>
          </section>

          <section className="space-y-2 text-xs leading-relaxed" style={{ color: "var(--saas-muted)" }}>
            <h2 className="text-sm font-bold" style={{ color: "var(--saas-text)" }}>
              2. Deterministic Tools vs. AI Drafting (Supreme Court AI Guidelines)
            </h2>
            <p>
              Core courtroom utilities—BNS/BNSS/BSA Bare-Act Lookup, Limitation &amp; Section 12 Calculators, State Court Fee Estimator, e-Filing 3.0 PDF Checker &amp; Merger, and Cause-List Matcher—execute 100% deterministically with zero hallucination. AI-assisted drafts and Bench Working Notes are strictly drafting aids; Advocates and Judicial Officers must independently verify statutory text and case citations against official law reports (SC e-SCR / Indian Kanoon) before filing or pronouncement.
            </p>
          </section>

          <section className="space-y-2 text-xs leading-relaxed" style={{ color: "var(--saas-muted)" }}>
            <h2 className="text-sm font-bold" style={{ color: "var(--saas-text)" }}>
              3. Your DPDP Act 2023 Rights (Instant Export &amp; Permanent Erasure)
            </h2>
            <p>
              Under India&apos;s Digital Personal Data Protection (DPDP) Act, 2023, you can download a complete machine-readable backup of your chamber records or permanently erase your account and all associated client records at any time below.
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <button
                type="button"
                disabled={busy}
                onClick={handleExportData}
                className="chamber-gold-btn rounded-xl px-4 py-2.5 text-xs font-bold disabled:opacity-60"
              >
                📥 Export My Chamber Data (JSON)
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={handleEraseAccount}
                className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-2.5 text-xs font-bold text-rose-300 hover:bg-rose-500/20 disabled:opacity-60"
              >
                🗑️ Permanently Erase My Account &amp; Data
              </button>
            </div>
            {statusMsg && <p className="pt-2 text-xs font-semibold text-emerald-400">{statusMsg}</p>}
          </section>
        </div>
      </div>
    </div>
  );
}
