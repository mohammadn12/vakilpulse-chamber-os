"use client";

import { useEffect, useState } from "react";

const SUIT_TYPES = [
  { id: "money_recovery", label: "Money Recovery / Damages / Commercial Suit (Ad-Valorem)" },
  { id: "probate", label: "Probate / Letters of Administration" },
  { id: "injunction_fixed", label: "Injunction / Declaration Suit (Notional Fixed)" },
  { id: "writ_petition", label: "High Court / Supreme Court Writ Petition (Art. 226/227/32)" },
  { id: "family_divorce", label: "Family Court Matrimonial / Divorce Petition" },
];

export default function CalculatorsTab({ apiUrl, jurisdiction }) {
  const [rules, setRules] = useState([]);
  const [ruleId, setRuleId] = useState("ni_138_notice");
  const [startDate, setStartDate] = useState(new Date().toISOString().slice(0, 10));
  const [limResult, setLimResult] = useState(null);

  const [suitType, setSuitType] = useState("money_recovery");
  const [claimValue, setClaimValue] = useState("500000");
  const [feeResult, setFeeResult] = useState(null);

  useEffect(() => {
    fetch(`${apiUrl}/api/tools/limitation-rules`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.rules) setRules(d.rules);
      })
      .catch(() => {});
  }, [apiUrl]);

  useEffect(() => {
    setFeeResult(null);
  }, [jurisdiction?.id]);

  async function handleCalcLimitation(e) {
    e.preventDefault();
    const res = await fetch(`${apiUrl}/api/tools/limitation`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ rule_id: ruleId, start_date: startDate }),
    });
    if (res.ok) setLimResult(await res.json());
  }

  async function handleCalcFee(e) {
    e.preventDefault();
    const res = await fetch(`${apiUrl}/api/tools/court-fee`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        state_id: jurisdiction?.id || "maharashtra",
        suit_type: suitType,
        claim_value: Number(claimValue) || 0,
      }),
    });
    if (res.ok) setFeeResult(await res.json());
  }

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      {/* Limitation Act & Statutory Deadline Calculator */}
      <div
        className="space-y-4 rounded-2xl p-6"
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
            All-India Limitation Act, 1963 &amp; Special Statutes
          </span>
          <h2 className="saas-heading mt-1 text-xl font-bold">
            Statutory Filing Deadline Calculator
          </h2>
          <p className="mt-1 text-xs" style={{ color: "var(--saas-muted)" }}>
            Calculate exact last filing dates for NI Act 138, Appeals, Arbitration Sec 34, Civil Suits, Consumer, and RERA.
          </p>
        </div>

        <form onSubmit={handleCalcLimitation} className="space-y-3">
          <div>
            <label className="mb-1 block text-xs font-semibold">
              Proceeding / Case Category
            </label>
            <select
              value={ruleId}
              onChange={(e) => setRuleId(e.target.value)}
              className="w-full rounded-xl px-3.5 py-2.5 text-xs"
              style={{
                backgroundColor: "var(--saas-surface-alt)",
                border: "1px solid var(--saas-border)",
              }}
            >
              {rules.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.label} ({r.display_period})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold">
              Cause of Action / Impugned Order / Cheque Return Memo Date
            </label>
            <input
              type="date"
              required
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full rounded-xl px-3.5 py-2.5 text-xs"
              style={{
                backgroundColor: "var(--saas-surface-alt)",
                border: "1px solid var(--saas-border)",
              }}
            />
          </div>

          <button
            type="submit"
            className="w-full rounded-xl py-3 text-xs font-bold text-slate-950"
            style={{ backgroundColor: "var(--saas-accent)" }}
          >
            Calculate Last Filing Date
          </button>
        </form>

        {limResult && (
          <div
            className="space-y-2 rounded-2xl p-5"
            style={{
              backgroundColor: "var(--saas-surface-alt)",
              border: "1px solid var(--saas-accent)",
            }}
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold">{limResult.statute}</span>
              <span
                className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                  limResult.status === "EXPIRED"
                    ? "bg-rose-500/20 text-rose-300"
                    : limResult.status === "URGENT"
                    ? "bg-amber-500/20 text-amber-300"
                    : "bg-emerald-500/20 text-emerald-300"
                }`}
              >
                {limResult.status} ({limResult.days_remaining} days left)
              </span>
            </div>
            <p className="text-sm">
              Last Date of Filing:{" "}
              <strong style={{ color: "var(--saas-accent)" }}>
                {limResult.last_filing_date}
              </strong>
            </p>
            {limResult.estimated_complaint_last_date && (
              <p className="text-xs" style={{ color: "var(--saas-muted)" }}>
                NI Act 138 Timeline: Notice by <strong>{limResult.last_filing_date}</strong> →
                15-day payment wait ends ~<strong>{limResult.estimated_15day_wait_end}</strong> →
                Complaint filing deadline ~<strong>{limResult.estimated_complaint_last_date}</strong>.
              </p>
            )}
            {limResult.absolute_hard_stop_120d && (
              <p className="text-xs text-rose-300">
                Strict 120-Day Hard Stop (No condonation after):{" "}
                <strong>{limResult.absolute_hard_stop_120d}</strong>
              </p>
            )}
            <p className="text-xs" style={{ color: "var(--saas-muted)" }}>
              {limResult.note}
            </p>
          </div>
        )}
      </div>

      {/* State-Specific Indian Court Fees Estimator */}
      <div
        className="space-y-4 rounded-2xl p-6"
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
            {jurisdiction?.state || "All-India"} Court Fees Estimator
          </span>
          <h2 className="saas-heading mt-1 text-xl font-bold">
            State Court Fee Estimator &amp; e-Challan
          </h2>
          <p className="mt-1 text-xs" style={{ color: "var(--saas-muted)" }}>
            Applicable Act: {jurisdiction?.fee_act || "Court Fees Act, 1870"}
          </p>
        </div>

        <form onSubmit={handleCalcFee} className="space-y-3">
          <div>
            <label className="mb-1 block text-xs font-semibold">Suit / Petition Type</label>
            <select
              value={suitType}
              onChange={(e) => setSuitType(e.target.value)}
              className="w-full rounded-xl px-3.5 py-2.5 text-xs"
              style={{
                backgroundColor: "var(--saas-surface-alt)",
                border: "1px solid var(--saas-border)",
              }}
            >
              {SUIT_TYPES.map((st) => (
                <option key={st.id} value={st.id}>
                  {st.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold">
              Suit Claim Valuation (₹ INR)
            </label>
            <input
              type="number"
              min={0}
              value={claimValue}
              onChange={(e) => setClaimValue(e.target.value)}
              className="w-full rounded-xl px-3.5 py-2.5 text-xs"
              style={{
                backgroundColor: "var(--saas-surface-alt)",
                border: "1px solid var(--saas-border)",
              }}
            />
          </div>

          <button
            type="submit"
            className="w-full rounded-xl py-3 text-xs font-bold text-slate-950"
            style={{ backgroundColor: "var(--saas-accent)" }}
          >
            Estimate {jurisdiction?.state || "State"} Court Fee (₹)
          </button>
        </form>

        {feeResult && (
          <div
            className="space-y-2 rounded-2xl p-5"
            style={{
              backgroundColor: "var(--saas-surface-alt)",
              border: "1px solid var(--saas-accent)",
            }}
          >
            <p className="text-xs" style={{ color: "var(--saas-muted)" }}>
              Estimated Court Fee ({feeResult.state})
            </p>
            <p
              className="text-3xl font-extrabold"
              style={{ color: "var(--saas-accent)" }}
            >
              ₹{feeResult.estimated_fee_inr.toLocaleString("en-IN")}
            </p>
            <p className="text-xs">{feeResult.basis}</p>
            <p className="text-[11px]" style={{ color: "var(--saas-muted)" }}>
              {feeResult.disclaimer}
            </p>
            <a
              href={feeResult.payment_portal}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-2 inline-block rounded-lg bg-emerald-500/20 px-3 py-1.5 text-xs font-bold text-emerald-300"
            >
              Pay on {feeResult.payment_portal_name} →
            </a>
          </div>
        )}
      </div>
    </div>
  );
}
