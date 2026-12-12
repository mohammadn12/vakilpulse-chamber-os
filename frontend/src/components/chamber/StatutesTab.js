"use client";

import { useEffect, useState } from "react";

export default function StatutesTab({ apiUrl, token }) {
  const [statutes, setStatutes] = useState([]);
  const [actFilter, setActFilter] = useState("ALL");
  const [search, setSearch] = useState("");
  const [aiQuery, setAiQuery] = useState("");
  const [aiResult, setAiResult] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch(`${apiUrl}/api/statutes/all`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.statutes) setStatutes(d.statutes);
      })
      .catch(() => {});
  }, [apiUrl]);

  async function handleLookup(e) {
    e.preventDefault();
    if (!aiQuery.trim()) return;
    setLoading(true);
    try {
      const res = await fetch(`${apiUrl}/api/bns-lookup`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ query: aiQuery.trim() }),
      });
      if (res.ok) {
        setAiResult(await res.json());
      }
    } finally {
      setLoading(false);
    }
  }

  const filtered = statutes.filter((s) => {
    const matchAct = actFilter === "ALL" || s.act === actFilter;
    const q = search.trim().toLowerCase();
    const matchText =
      !q ||
      s.old_code.toLowerCase().includes(q) ||
      s.new_code.toLowerCase().includes(q) ||
      s.title.toLowerCase().includes(q) ||
      s.tip.toLowerCase().includes(q);
    return matchAct && matchText;
  });

  return (
    <div className="space-y-6">
      {/* Header + Instant Search */}
      <div
        className="rounded-2xl p-6"
        style={{
          backgroundColor: "var(--saas-surface)",
          border: "1px solid var(--saas-border)",
        }}
      >
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <span
              className="text-xs font-bold uppercase tracking-wider"
              style={{ color: "var(--saas-accent)" }}
            >
              100% Verified Bare-Act Reference ({statutes.length} Core Sections)
            </span>
            <h2 className="saas-heading mt-1 text-xl font-bold">
              IPC ↔ BNS · CrPC ↔ BNSS · IEA ↔ BSA Instant Directory
            </h2>
          </div>

          <div className="flex flex-wrap gap-2">
            {["ALL", "IPC -> BNS", "CrPC -> BNSS", "IEA -> BSA"].map((a) => (
              <button
                key={a}
                type="button"
                onClick={() => setActFilter(a)}
                className="rounded-lg px-3 py-1.5 text-xs font-bold"
                style={{
                  backgroundColor:
                    actFilter === a ? "var(--saas-accent)" : "var(--saas-surface-alt)",
                  color: actFilter === a ? "#0b0a09" : "var(--saas-muted)",
                  border: "1px solid var(--saas-border)",
                }}
              >
                {a}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-4 grid gap-3 md:grid-cols-2">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Instant filter verified table (e.g. 420, 318, 498A, 438, 65B, bail, forgery)..."
            className="rounded-xl px-4 py-2.5 text-xs"
            style={{
              backgroundColor: "var(--saas-surface-alt)",
              border: "1px solid var(--saas-border)",
            }}
          />

          <form onSubmit={handleLookup} className="flex flex-col gap-2 sm:flex-row">
            <input
              type="text"
              value={aiQuery}
              onChange={(e) => setAiQuery(e.target.value)}
              placeholder="Lookup any other section (e.g. IPC 417 or CrPC 319)..."
              className="flex-1 rounded-xl px-4 py-2.5 text-xs"
              style={{
                backgroundColor: "var(--saas-surface-alt)",
                border: "1px solid var(--saas-border)",
              }}
            />
            <button
              type="submit"
              disabled={loading}
              className="rounded-xl px-4 py-2.5 text-xs font-bold text-slate-950"
              style={{ backgroundColor: "var(--saas-accent)" }}
            >
              {loading ? "..." : "Deep Lookup"}
            </button>
          </form>
        </div>

        {aiResult && (
          <div
            className="mt-4 rounded-xl p-4"
            style={{
              backgroundColor: "var(--saas-surface-alt)",
              border: "1px solid var(--saas-accent)",
            }}
          >
            <div className="mb-2 flex items-center justify-between text-xs">
              <span className="font-bold" style={{ color: "var(--saas-accent)" }}>
                {aiResult.verified
                  ? "✓ VERIFIED BARE-ACT MATCH"
                  : "⚠ AI-ASSISTED LOOKUP (Verify on India Code before citing)"}
              </span>
              <button
                type="button"
                onClick={() => setAiResult(null)}
                className="text-xs opacity-70 hover:opacity-100"
              >
                Close ✕
              </button>
            </div>
            <div className="whitespace-pre-wrap text-xs leading-relaxed">
              {aiResult.result}
            </div>
          </div>
        )}
      </div>

      {/* Verified Cards Grid */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {filtered.map((s) => (
          <div
            key={`${s.old_code}-${s.new_code}`}
            className="flex flex-col justify-between rounded-2xl p-5"
            style={{
              backgroundColor: "var(--saas-surface)",
              border: "1px solid var(--saas-border)",
            }}
          >
            <div>
              <div className="flex items-center justify-between gap-2">
                <span
                  className="rounded px-2 py-0.5 font-mono text-[11px] font-bold"
                  style={{
                    backgroundColor: "var(--saas-surface-alt)",
                    border: "1px solid var(--saas-border)",
                  }}
                >
                  {s.old_code}
                </span>
                <span className="text-xs font-bold" style={{ color: "var(--saas-accent)" }}>
                  → {s.new_code}
                </span>
              </div>
              <h3 className="mt-2.5 text-sm font-bold">{s.title}</h3>
              <p className="mt-1.5 text-[11px]" style={{ color: "var(--saas-muted)" }}>
                <strong>Nature:</strong> {s.nature}
              </p>
              <p className="mt-1 text-[11px]" style={{ color: "var(--saas-muted)" }}>
                <strong>Punishment / Rule:</strong> {s.punishment}
              </p>
            </div>
            <p
              className="mt-3 rounded-lg p-2.5 text-[11px] leading-relaxed"
              style={{
                backgroundColor: "var(--saas-surface-alt)",
                borderLeft: "3px solid var(--saas-accent)",
              }}
            >
              <strong>Court Tip:</strong> {s.tip}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}
