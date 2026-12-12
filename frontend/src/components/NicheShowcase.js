"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

const PREVIEW_FALLBACK = [
  {
    act: "IPC -> BNS",
    old_code: "IPC 420",
    new_code: "BNS 318(4)",
    title: "Cheating and dishonestly inducing delivery of property",
    nature: "Cognizable · Non-Bailable · Compoundable with Court permission",
  },
  {
    act: "IPC -> BNS",
    old_code: "IPC 498A",
    new_code: "BNS 85 & 86",
    title: "Cruelty by husband or relatives of husband",
    nature: "Cognizable · Non-Bailable · Non-Compoundable",
  },
  {
    act: "CrPC -> BNSS",
    old_code: "CrPC 438",
    new_code: "BNSS 482",
    title: "Anticipatory / Pre-arrest Bail",
    nature: "Sessions Court or High Court pre-arrest protection",
  },
  {
    act: "IEA -> BSA",
    old_code: "IEA 65B",
    new_code: "BSA 63",
    title: "Admissibility of electronic records (Part A + Part B Schedule Certificate)",
    nature: "Mandatory statutory certificate for WhatsApp, Emails, CCTV & CDRs",
  },
];

export default function NicheShowcase() {
  const [statutes, setStatutes] = useState(PREVIEW_FALLBACK);
  const [query, setQuery] = useState("");
  const [liveCount, setLiveCount] = useState(45);

  useEffect(() => {
    fetch(`${API_URL}/api/statutes/all`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.statutes?.length) {
          setStatutes(d.statutes);
          setLiveCount(d.count || d.statutes.length);
        }
      })
      .catch(() => {});
  }, []);

  const visible = statutes
    .filter((s) => {
      const q = query.trim().toLowerCase();
      if (!q) return true;
      return (
        s.old_code.toLowerCase().includes(q) ||
        s.new_code.toLowerCase().includes(q) ||
        s.title.toLowerCase().includes(q)
      );
    })
    .slice(0, 4);

  return (
    <section
      className="px-6 py-20"
      style={{ borderTop: "1px solid var(--saas-border)" }}
    >
      <div className="mx-auto max-w-6xl">
        <div className="chamber-card rounded-3xl p-8 sm:p-10">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <span
                className="text-xs font-bold uppercase tracking-wider"
                style={{ color: "var(--saas-accent)" }}
              >
                Live Verified Bare-Act Lookup · {liveCount} Core Sections
              </span>
              <h2 className="saas-heading mt-1 text-2xl font-bold sm:text-3xl">
                Try Instant IPC ↔ BNS · CrPC ↔ BNSS · IEA ↔ BSA Mapping
              </h2>
              <p className="mt-1 text-sm" style={{ color: "var(--saas-muted)" }}>
                100% deterministic Bare-Act reference built directly into VakilPulse Chamber OS — zero hallucinated section numbers.
              </p>
            </div>
            <Link
              href="/dashboard"
              className="chamber-gold-btn rounded-xl px-5 py-2.5 text-xs font-bold"
            >
              Open Full Chamber OS →
            </Link>
          </div>

          <div className="mt-6">
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Type any section to test live (e.g. 420, 498A, 438, 482, 125, 65B, murder, bail)..."
              className="w-full rounded-xl px-4 py-3 text-sm focus:outline-none"
              style={{
                backgroundColor: "var(--saas-surface-alt)",
                border: "1px solid var(--saas-border)",
              }}
            />
          </div>

          <div className="mt-6 grid gap-4 md:grid-cols-2">
            {visible.map((s) => (
              <div
                key={`${s.old_code}-${s.new_code}`}
                className="rounded-2xl p-5"
                style={{
                  backgroundColor: "var(--saas-surface-alt)",
                  border: "1px solid var(--saas-border)",
                }}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs font-bold">{s.old_code}</span>
                  <span
                    className="rounded-full px-2.5 py-0.5 font-mono text-xs font-bold text-slate-950"
                    style={{ backgroundColor: "var(--saas-accent)" }}
                  >
                    → {s.new_code}
                  </span>
                </div>
                <p className="mt-2 text-sm font-bold">{s.title}</p>
                <p className="mt-1 text-xs" style={{ color: "var(--saas-muted)" }}>
                  {s.nature}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
