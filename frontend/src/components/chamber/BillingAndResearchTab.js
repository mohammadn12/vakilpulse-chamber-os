"use client";

import { useEffect, useState } from "react";
import { downloadAsWordDoc } from "./docExport";

export default function BillingAndResearchTab({ advocateName, jurisdiction }) {
  const [inv, setInv] = useState({
    chamber_name: "Chambers of " + (advocateName || "Adv. [Your Name]"),
    enrollment_no: jurisdiction?.bar_prefix || "BAR/____/20__",
    city_state: jurisdiction
      ? `${jurisdiction.city}, ${jurisdiction.state}`
      : "India",
    client_name: "",
    case_ref: "",
    appearance_fee: "15000",
    drafting_fee: "10000",
    clerkage_misc: "2000",
    paid_amount: "10000",
    payment_mode: "UPI / NEFT / Bank Transfer",
  });

  useEffect(() => {
    if (jurisdiction) {
      setInv((prev) => ({
        ...prev,
        enrollment_no: jurisdiction.bar_prefix,
        city_state: `${jurisdiction.city}, ${jurisdiction.state}`,
      }));
    }
  }, [jurisdiction]);

  const total =
    (Number(inv.appearance_fee) || 0) +
    (Number(inv.drafting_fee) || 0) +
    (Number(inv.clerkage_misc) || 0);
  const paid = Number(inv.paid_amount) || 0;
  const balance = Math.max(0, total - paid);
  const today = new Date().toLocaleDateString("en-IN");

  const receiptText = `PROFESSIONAL FEE MEMO & RECEIPT
================================================================
${inv.chamber_name}
Bar Council Enrollment No.: ${inv.enrollment_no}
Place: ${inv.city_state} | Date: ${today}
================================================================

CLIENT NAME:    ${inv.client_name || "[Client Name]"}
MATTER / CASE:  ${inv.case_ref || "[Case No. & Court Name]"}

PARTICULARS OF PROFESSIONAL FEES:
1. Court Appearance / Conference Fees:   Rs. ${(Number(inv.appearance_fee) || 0).toLocaleString("en-IN")}
2. Legal Drafting / Research Fees:       Rs. ${(Number(inv.drafting_fee) || 0).toLocaleString("en-IN")}
3. Clerkage, Filing & Misc. Expenses:    Rs. ${(Number(inv.clerkage_misc) || 0).toLocaleString("en-IN")}
----------------------------------------------------------------
TOTAL PROFESSIONAL FEES:                 Rs. ${total.toLocaleString("en-IN")}
AMOUNT RECEIVED (${inv.payment_mode}):   Rs. ${paid.toLocaleString("en-IN")}
BALANCE DUE:                             Rs. ${balance.toLocaleString("en-IN")}
----------------------------------------------------------------

Note: Legal services provided by an individual advocate are subject to Reverse Charge Mechanism (RCM) where applicable under GST laws.

Authorized Signatory:
${inv.chamber_name} (${inv.enrollment_no})
`;

  return (
    <div className="mx-auto max-w-4xl">
      <div
        className="space-y-4 rounded-2xl p-6"
        style={{
          backgroundColor: "var(--saas-surface)",
          border: "1px solid var(--saas-border)",
        }}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <span
              className="text-xs font-bold uppercase tracking-wider"
              style={{ color: "var(--saas-accent)" }}
            >
              Chamber Accounting · {inv.city_state}
            </span>
            <h2 className="saas-heading mt-1 text-xl font-bold">
              Professional Fee Memo &amp; Receipt Generator
            </h2>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() =>
                downloadAsWordDoc(
                  `Fee_Memo_${inv.client_name || "Client"}`,
                  "Advocate Fee Memo",
                  receiptText
                )
              }
              className="rounded-lg px-3 py-1.5 text-xs font-bold text-slate-950"
              style={{ backgroundColor: "var(--saas-accent)" }}
            >
              Download .DOC
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="rounded-lg px-3 py-1.5 text-xs font-semibold"
              style={{
                backgroundColor: "var(--saas-surface-alt)",
                border: "1px solid var(--saas-border)",
              }}
            >
              Print / PDF
            </button>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <input
            placeholder="Chamber / Advocate Name"
            value={inv.chamber_name}
            onChange={(e) => setInv({ ...inv, chamber_name: e.target.value })}
            className="rounded-xl px-3.5 py-2 text-xs"
            style={{
              backgroundColor: "var(--saas-surface-alt)",
              border: "1px solid var(--saas-border)",
            }}
          />
          <input
            placeholder="Bar Council Enrollment No."
            value={inv.enrollment_no}
            onChange={(e) => setInv({ ...inv, enrollment_no: e.target.value })}
            className="rounded-xl px-3.5 py-2 text-xs"
            style={{
              backgroundColor: "var(--saas-surface-alt)",
              border: "1px solid var(--saas-border)",
            }}
          />
          <input
            placeholder="Client Name"
            value={inv.client_name}
            onChange={(e) => setInv({ ...inv, client_name: e.target.value })}
            className="rounded-xl px-3.5 py-2 text-xs"
            style={{
              backgroundColor: "var(--saas-surface-alt)",
              border: "1px solid var(--saas-border)",
            }}
          />
          <input
            placeholder="Case No. & Court Ref"
            value={inv.case_ref}
            onChange={(e) => setInv({ ...inv, case_ref: e.target.value })}
            className="rounded-xl px-3.5 py-2 text-xs"
            style={{
              backgroundColor: "var(--saas-surface-alt)",
              border: "1px solid var(--saas-border)",
            }}
          />
          <input
            type="number"
            placeholder="Appearance Fees (₹)"
            value={inv.appearance_fee}
            onChange={(e) => setInv({ ...inv, appearance_fee: e.target.value })}
            className="rounded-xl px-3.5 py-2 text-xs"
            style={{
              backgroundColor: "var(--saas-surface-alt)",
              border: "1px solid var(--saas-border)",
            }}
          />
          <input
            type="number"
            placeholder="Drafting / Research Fees (₹)"
            value={inv.drafting_fee}
            onChange={(e) => setInv({ ...inv, drafting_fee: e.target.value })}
            className="rounded-xl px-3.5 py-2 text-xs"
            style={{
              backgroundColor: "var(--saas-surface-alt)",
              border: "1px solid var(--saas-border)",
            }}
          />
          <input
            type="number"
            placeholder="Clerkage & Filing Misc. (₹)"
            value={inv.clerkage_misc}
            onChange={(e) => setInv({ ...inv, clerkage_misc: e.target.value })}
            className="rounded-xl px-3.5 py-2 text-xs"
            style={{
              backgroundColor: "var(--saas-surface-alt)",
              border: "1px solid var(--saas-border)",
            }}
          />
          <input
            type="number"
            placeholder="Amount Received (₹)"
            value={inv.paid_amount}
            onChange={(e) => setInv({ ...inv, paid_amount: e.target.value })}
            className="rounded-xl px-3.5 py-2 text-xs"
            style={{
              backgroundColor: "var(--saas-surface-alt)",
              border: "1px solid var(--saas-border)",
            }}
          />
        </div>

        <pre
          className="max-w-full overflow-x-auto whitespace-pre-wrap break-words rounded-xl p-3 font-mono text-[11px] leading-relaxed sm:p-4 sm:text-xs"
          style={{
            backgroundColor: "var(--saas-surface-alt)",
            border: "1px solid var(--saas-border)",
          }}
        >
          {receiptText}
        </pre>
      </div>
    </div>
  );
}
