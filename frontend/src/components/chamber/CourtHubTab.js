"use client";

import { useState } from "react";

export default function CourtHubTab({ apiUrl, token, jurisdiction, selectedCourt }) {
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [loading, setLoading] = useState(false);

  if (!jurisdiction) return null;

  const quickQuestions = [
    `What are the key filing rules & mandatory annexures for ${jurisdiction.high_court}?`,
    `Explain Original vs Appellate jurisdiction & pecuniary limits in ${jurisdiction.state}.`,
    `What are the Bail & Quashing courtroom practices in ${jurisdiction.high_court}?`,
    `How is court fee paid & verified for civil suits in ${jurisdiction.state}?`,
  ];

  async function askCourtIntel(qText) {
    const q = (qText || question).trim();
    if (!q) return;
    setQuestion(q);
    setLoading(true);
    try {
      const res = await fetch(`${apiUrl}/api/court-intel`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          state_id: jurisdiction.id,
          court_name: selectedCourt || jurisdiction.high_court,
          question: q,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        setAnswer(data.answer || "");
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      {/* Left: Selected Court Official Real-Time Links & Jurisdiction Profile */}
      <div
        className="space-y-5 rounded-2xl p-6 lg:col-span-5"
        style={{
          backgroundColor: "var(--saas-surface)",
          border: "1px solid var(--saas-border)",
        }}
      >
        <div>
          <span
            className="text-xs font-bold uppercase tracking-wider"
            style={{ color: "var(--saas-accent)" }}
          >
            Active Jurisdiction · {jurisdiction.state}
          </span>
          <h2 className="saas-heading mt-1 text-xl font-bold">
            {selectedCourt || jurisdiction.high_court}
          </h2>
          <p className="mt-1 text-xs" style={{ color: "var(--saas-muted)" }}>
            Principal Seat / Benches: {(jurisdiction.benches || []).join(" · ")}
          </p>
        </div>

        <div
          className="space-y-2 rounded-xl p-4 text-xs"
          style={{
            backgroundColor: "var(--saas-surface-alt)",
            border: "1px solid var(--saas-border)",
          }}
        >
          <p>
            <strong style={{ color: "var(--saas-accent)" }}>Formal Pleading Heading:</strong>{" "}
            {jurisdiction.formal_heading}
          </p>
          <p>
            <strong style={{ color: "var(--saas-accent)" }}>Court Fees Statute:</strong>{" "}
            {jurisdiction.fee_act}
          </p>
          <p>
            <strong style={{ color: "var(--saas-accent)" }}>Bar Enrollment Format:</strong>{" "}
            <span className="font-mono">{jurisdiction.bar_prefix}</span>
          </p>
        </div>

        <div>
          <p className="mb-2.5 text-xs font-bold uppercase tracking-wider">
            Official Real-Time Court Portals
          </p>
          <div className="grid gap-2 sm:grid-cols-2">
            {[
              { label: "Live Cause List ↗", url: jurisdiction.portals.cause_list },
              { label: "Court Display Board ↗", url: jurisdiction.portals.display_board },
              { label: "eCourts Case Status ↗", url: jurisdiction.portals.case_status },
              { label: `${jurisdiction.portals.court_fee_name} ↗`, url: jurisdiction.portals.court_fee },
              { label: "State RERA Portal ↗", url: jurisdiction.portals.rera },
              { label: "Indian Kanoon Search ↗", url: "https://indiankanoon.org/" },
              { label: "India Code Bare Acts ↗", url: "https://www.indiacode.nic.in/" },
              { label: "NCLT All-India Bench ↗", url: "https://nclt.gov.in/" },
            ].map((link) => (
              <a
                key={link.label}
                href={link.url}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-xl px-3.5 py-2.5 text-xs font-semibold transition hover:opacity-85"
                style={{
                  backgroundColor: "var(--saas-surface-alt)",
                  border: "1px solid var(--saas-border)",
                  color: "var(--saas-accent)",
                }}
              >
                {link.label}
              </a>
            ))}
          </div>
          <p className="mt-3 text-[11px]" style={{ color: "var(--saas-muted)" }}>
            Note: Official Indian Court registries require CAPTCHA verification, so VakilPulse links you directly to your selected Court&apos;s live Cause List, Display Board, Judge Roster, and eCourts CNR portal in 1 click.
          </p>
        </div>
      </div>

      {/* Right: Jurisdiction-Specific Court Rules & Practice Intelligence */}
      <div
        className="space-y-4 rounded-2xl p-6 lg:col-span-7"
        style={{
          backgroundColor: "var(--saas-surface)",
          border: "1px solid var(--saas-border)",
        }}
      >
        <div>
          <span
            className="text-xs font-bold uppercase tracking-wider"
            style={{ color: "var(--saas-accent)" }}
          >
            Court Intelligence Assistant
          </span>
          <h3 className="saas-heading mt-1 text-xl font-bold">
            Ask About {selectedCourt || jurisdiction.high_court} Rules &amp; Procedure
          </h3>
          <p className="mt-1 text-xs" style={{ color: "var(--saas-muted)" }}>
            Get practical guidance on filing formats, High Court Rules, state amendments, limitation, and courtroom procedure for {jurisdiction.state}.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {quickQuestions.map((qq) => (
            <button
              key={qq}
              type="button"
              onClick={() => askCourtIntel(qq)}
              className="rounded-lg px-3 py-1.5 text-left text-[11px] font-medium transition hover:opacity-85"
              style={{
                backgroundColor: "var(--saas-surface-alt)",
                border: "1px solid var(--saas-border)",
              }}
            >
              {qq}
            </button>
          ))}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            askCourtIntel(question);
          }}
          className="flex flex-col gap-2 sm:flex-row"
        >
          <input
            required
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder={`Ask about filing procedure, court rules, or practice in ${jurisdiction.state}...`}
            className="flex-1 rounded-xl px-4 py-3 text-xs"
            style={{
              backgroundColor: "var(--saas-surface-alt)",
              border: "1px solid var(--saas-border)",
            }}
          />
          <button
            type="submit"
            disabled={loading}
            className="rounded-xl px-5 py-3 text-xs font-bold text-slate-950 disabled:opacity-50"
            style={{ backgroundColor: "var(--saas-accent)" }}
          >
            {loading ? "Checking..." : "Ask Chamber AI"}
          </button>
        </form>

        {answer && (
          <div
            className="whitespace-pre-wrap rounded-2xl p-5 text-xs leading-relaxed"
            style={{
              backgroundColor: "var(--saas-surface-alt)",
              border: "1px solid var(--saas-border)",
            }}
          >
            {answer}
          </div>
        )}
      </div>
    </div>
  );
}
