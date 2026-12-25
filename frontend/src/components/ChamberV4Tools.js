"use client";

import { useEffect, useRef, useState } from "react";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

export function VoiceMicButton({ onTranscript, className = "" }) {
  const [listening, setListening] = useState(false);
  const [lang, setLang] = useState("en-IN");
  const [supported, setSupported] = useState(true);
  const recRef = useRef(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) setSupported(false);
  }, []);

  function toggleMic() {
    if (typeof window === "undefined") return;
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) {
      alert("Voice dictation requires Chrome / Edge browser.");
      return;
    }
    if (listening && recRef.current) {
      recRef.current.stop();
      setListening(false);
      return;
    }
    const rec = new SR();
    rec.lang = lang;
    rec.continuous = true;
    rec.interimResults = false;
    rec.onresult = (evt) => {
      let chunk = "";
      for (let i = evt.resultIndex; i < evt.results.length; i++) {
        if (evt.results[i].isFinal) {
          chunk += evt.results[i][0].transcript + " ";
        }
      }
      if (chunk.trim() && onTranscript) {
        onTranscript(chunk.trim());
      }
    };
    rec.onerror = () => setListening(false);
    rec.onend = () => setListening(false);
    recRef.current = rec;
    rec.start();
    setListening(true);
  }

  if (!supported) return null;

  return (
    <div className={`inline-flex items-center gap-1.5 ${className}`}>
      <select
        aria-label="Dictation Language"
        value={lang}
        onChange={(e) => setLang(e.target.value)}
        className="rounded-lg px-2 py-1.5 text-[11px]"
        style={{
          backgroundColor: "var(--saas-surface-alt)",
          border: "1px solid var(--saas-border)",
          color: "var(--saas-text)",
        }}
      >
        <option value="en-IN">EN-IN</option>
        <option value="hi-IN">हिन्दी</option>
        <option value="mr-IN">मराठी</option>
      </select>
      <button
        type="button"
        onClick={toggleMic}
        className="rounded-lg px-3 py-1.5 text-xs font-bold transition"
        style={{
          backgroundColor: listening ? "#dc2626" : "var(--saas-surface-alt)",
          color: listening ? "#ffffff" : "var(--saas-accent)",
          border: "1px solid var(--saas-border)",
        }}
      >
        {listening ? "⏹ Stop Dictation" : "🎙️ Voice Dictate"}
      </button>
    </div>
  );
}

export default function ChamberV4Tools({
  activeTab,
  token,
  user,
  selectedCourt,
  cases = [],
}) {
  // --- Tab 10: e-Filing 3.0, Cause-List Matcher & 7 Tribunals ---
  const [efilingBusy, setEfilingBusy] = useState(false);
  const [efilingReport, setEfilingReport] = useState(null);
  const [mergeBusy, setMergeBusy] = useState(false);
  const [mergeMsg, setMergeMsg] = useState("");
  const [clBusy, setClBusy] = useState(false);
  const [clAdvName, setClAdvName] = useState(user?.full_name || "");
  const [clReport, setClReport] = useState(null);
  const [tribunals, setTribunals] = useState([]);

  // --- Tab 11: Caveats, Sec 12 Exclusion, Munshi Ledger & Live UPI QR ---
  const [upiId, setUpiId] = useState("");
  const [upiAmount, setUpiAmount] = useState("");
  const [caveats, setCaveats] = useState([]);
  const [caveatForm, setCaveatForm] = useState({
    record_type: "Caveat (Sec 148A CPC)",
    party_name: "",
    opponent_name: "",
    court_name: selectedCourt || "High Court",
    filed_date: new Date().toISOString().slice(0, 10),
    notes: "",
  });
  const [sec12Form, setSec12Form] = useState({
    order_date: new Date().toISOString().slice(0, 10),
    limitation_days: 30,
    cc_applied_date: "",
    cc_ready_date: "",
  });
  const [sec12Result, setSec12Result] = useState(null);

  const [expenses, setExpenses] = useState([]);
  const [totalExpenses, setTotalExpenses] = useState(0);
  const [expForm, setExpForm] = useState({
    case_title: "",
    category: "Court Fee / Stamp",
    amount: "",
    expense_date: new Date().toISOString().slice(0, 10),
    notes: "",
  });

  // --- Tab 12: Bench / Judge Mode & Evidence Contradiction Finder ---
  const [benchSubMode, setBenchSubMode] = useState("bench"); // "bench" | "contradictions"
  const [benchTask, setBenchTask] = useState("case_brief_summary");
  const [benchFacts, setBenchFacts] = useState("");
  const [benchBusy, setBenchBusy] = useState(false);
  const [benchResult, setBenchResult] = useState("");
  const [benchError, setBenchError] = useState("");

  const [docALabel, setDocALabel] = useState("FIR / Plaint");
  const [docAText, setDocAText] = useState("");
  const [docBLabel, setDocBLabel] = useState("Witness Deposition / Reply");
  const [docBText, setDocBText] = useState("");
  const [contraBusy, setContraBusy] = useState(false);
  const [contraResult, setContraResult] = useState("");
  const [contraError, setContraError] = useState("");

  useEffect(() => {
    if (user?.full_name && !clAdvName) setClAdvName(user.full_name);
    if (typeof window !== "undefined") {
      const savedUpi = localStorage.getItem("vp_upi_id");
      if (savedUpi) setUpiId(savedUpi);
    }
  }, [user, clAdvName]);

  useEffect(() => {
    fetch(`${API_URL}/api/v4/tribunals`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.tribunals) setTribunals(d.tribunals);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!token) return;
    if (activeTab === "caveats_munshi") {
      fetch(`${API_URL}/api/v4/caveats`, {
        headers: { Authorization: `Bearer ${token}` },
      })
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => {
          if (d?.caveats) setCaveats(d.caveats);
        })
        .catch(() => {});

      fetch(`${API_URL}/api/v4/expenses`, {
        headers: { Authorization: `Bearer ${token}` },
      })
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => {
          if (d?.expenses) {
            setExpenses(d.expenses);
            setTotalExpenses(d.total_amount || 0);
          }
        })
        .catch(() => {});
    }
  }, [activeTab, token]);

  async function handleEfilingUpload(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setEfilingBusy(true);
    setEfilingReport(null);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch(`${API_URL}/api/v4/efiling-check`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        body: fd,
      });
      if (res.ok) setEfilingReport(await res.json());
    } finally {
      setEfilingBusy(false);
    }
  }

  async function handleEfilingMerge(e) {
    const fileList = Array.from(e.target.files || []);
    if (fileList.length < 2) {
      setMergeMsg("Select at least 2 PDF files (e.g. Index.pdf + Petition.pdf) to merge.");
      return;
    }
    setMergeBusy(true);
    setMergeMsg("");
    try {
      const fd = new FormData();
      fileList.forEach((f) => fd.append("files", f));
      const res = await fetch(`${API_URL}/api/v4/efiling-merge`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        body: fd,
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.detail || "Merge failed.");
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "VakilPulse-eFiling-Ready-Bundle.pdf";
      a.click();
      URL.revokeObjectURL(url);
      setMergeMsg(`✓ Merged ${fileList.length} PDFs with clickable PDF Bookmarks!`);
    } catch (err) {
      setMergeMsg(`Error: ${err.message}`);
    } finally {
      setMergeBusy(false);
    }
  }

  async function handleContradictionSubmit(e) {
    e.preventDefault();
    setContraBusy(true);
    setContraError("");
    setContraResult("");
    try {
      const res = await fetch(`${API_URL}/api/v4/contradiction-finder`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          doc_a_label: docALabel,
          doc_a_text: docAText,
          doc_b_label: docBLabel,
          doc_b_text: docBText,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || "Contradiction analysis failed.");
      setContraResult(data.result || "");
    } catch (err) {
      setContraError(err.message || "Failed to analyze contradictions.");
    } finally {
      setContraBusy(false);
    }
  }

  function extractVerifyTerms(text) {
    if (!text) return [];
    const found = new Set();
    const rx = /\b(?:Section\s+\d+[A-Z]?(?:\(\d+\))?\s+(?:BNS|BNSS|BSA|IPC|CrPC|CPC|NI Act)|[A-Z][a-zA-Z]+\s+v\.?\s+[A-Z][a-zA-Z]+)\b/g;
    let m;
    while ((m = rx.exec(text)) !== null && found.size < 6) {
      found.add(m[0].trim());
    }
    return Array.from(found);
  }

  async function handleCauseListUpload(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setClBusy(true);
    setClReport(null);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("advocate_name", clAdvName);
      const res = await fetch(`${API_URL}/api/v4/causelist-match`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        body: fd,
      });
      if (res.ok) setClReport(await res.json());
    } finally {
      setClBusy(false);
    }
  }

  async function handleAddCaveat(e) {
    e.preventDefault();
    const res = await fetch(`${API_URL}/api/v4/caveats`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(caveatForm),
    });
    if (res.ok) {
      setCaveatForm((p) => ({ ...p, party_name: "", opponent_name: "", notes: "" }));
      const list = await fetch(`${API_URL}/api/v4/caveats`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (list.ok) setCaveats((await list.json()).caveats || []);
    }
  }

  async function handleDeleteCaveat(id) {
    await fetch(`${API_URL}/api/v4/caveats/${id}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${token}` },
    });
    setCaveats((prev) => prev.filter((x) => x.id !== id));
  }

  async function handleSec12Calc(e) {
    e.preventDefault();
    const res = await fetch(`${API_URL}/api/v4/sec12-limitation`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        order_date: sec12Form.order_date,
        limitation_days: Number(sec12Form.limitation_days) || 30,
        cc_applied_date: sec12Form.cc_applied_date || null,
        cc_ready_date: sec12Form.cc_ready_date || null,
      }),
    });
    if (res.ok) setSec12Result(await res.json());
  }

  async function handleAddExpense(e) {
    e.preventDefault();
    const res = await fetch(`${API_URL}/api/v4/expenses`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        ...expForm,
        amount: Number(expForm.amount) || 0,
      }),
    });
    if (res.ok) {
      setExpForm((p) => ({ ...p, amount: "", notes: "" }));
      const list = await fetch(`${API_URL}/api/v4/expenses`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (list.ok) {
        const d = await list.json();
        setExpenses(d.expenses || []);
        setTotalExpenses(d.total_amount || 0);
      }
    }
  }

  async function handleDeleteExpense(id) {
    await fetch(`${API_URL}/api/v4/expenses/${id}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${token}` },
    });
    setExpenses((prev) => {
      const next = prev.filter((x) => x.id !== id);
      setTotalExpenses(next.reduce((s, x) => s + (x.amount || 0), 0));
      return next;
    });
  }

  async function handleBenchSubmit(e) {
    e.preventDefault();
    setBenchBusy(true);
    setBenchError("");
    setBenchResult("");
    try {
      const res = await fetch(`${API_URL}/api/v4/bench-assist`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          task: benchTask,
          court_name: selectedCourt || "High Court",
          facts: benchFacts,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || "Bench assistant error.");
      setBenchResult(data.result || "");
    } catch (err) {
      setBenchError(err.message || "Failed to generate Bench Brief.");
    } finally {
      setBenchBusy(false);
    }
  }

  // =========================================================================
  // TAB 10: e-Filing 3.0 PDF Checker + Cause-List Matcher + 7 Tribunals
  // =========================================================================
  if (activeTab === "efiling_v4") {
    return (
      <div className="space-y-6">
        <div className="grid gap-6 lg:grid-cols-2">
          {/* e-Filing 3.0 PDF Pre-Scrutiny Checker */}
          <div
            className="rounded-2xl p-6"
            style={{
              backgroundColor: "var(--saas-surface)",
              border: "1px solid var(--saas-border)",
            }}
          >
            <span className="text-[11px] font-bold uppercase tracking-wider" style={{ color: "var(--saas-accent)" }}>
              Zero-Rejection Registry Tool · 100% Deterministic
            </span>
            <h2 className="saas-heading mt-1 text-xl font-bold">
              🛡️ e-Filing 3.0 PDF Pre-Scrutiny Checker
            </h2>
            <p className="mt-1 text-xs" style={{ color: "var(--saas-muted)" }}>
              Checks 20 MB upload cap, OCR searchable text coverage, PDF bookmarks, encryption lock, and Index/Prayer headings before court registry scrutiny.
            </p>

            <label
              className="mt-4 flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed p-5 text-center transition hover:opacity-85"
              style={{ borderColor: "var(--saas-accent)", backgroundColor: "var(--saas-surface-alt)" }}
            >
              <span className="text-xs font-bold">
                {efilingBusy ? "Inspecting PDF for e-Filing 3.0 rules..." : "📄 Click to Upload Filing PDF (.pdf)"}
              </span>
              <input type="file" accept=".pdf" onChange={handleEfilingUpload} className="hidden" />
            </label>

            {/* v5.0 e-Filing 3.0 PDF Auto-Builder (Merge + Clickable Bookmarks) */}
            <div className="mt-4 rounded-xl p-3.5 text-xs" style={{ backgroundColor: "var(--saas-surface-alt)", border: "1px solid var(--saas-border)" }}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="font-bold" style={{ color: "var(--saas-accent)" }}>📚 e-Filing 3.0 PDF Auto-Builder (Merge + Bookmarks)</p>
                  <p className="text-[11px]" style={{ color: "var(--saas-muted)" }}>
                    Select 2+ PDFs (Index, Petition, Affidavit, Annexures) → auto-merges with clickable PDF Bookmarks!
                  </p>
                </div>
                <label className="chamber-gold-btn cursor-pointer rounded-lg px-3 py-1.5 text-[11px] font-bold">
                  {mergeBusy ? "Merging..." : "+ Select 2+ PDFs"}
                  <input type="file" accept=".pdf" multiple onChange={handleEfilingMerge} className="hidden" />
                </label>
              </div>
              {mergeMsg && <p className="mt-2 text-[11px] font-semibold text-emerald-400">{mergeMsg}</p>}
            </div>

            {efilingReport && (
              <div className="mt-4 space-y-3 rounded-xl p-4 text-xs" style={{ backgroundColor: "var(--saas-surface-alt)", border: "1px solid var(--saas-border)" }}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-bold">{efilingReport.filename}</span>
                  <span
                    className="rounded-full px-2.5 py-0.5 font-bold"
                    style={{
                      backgroundColor: efilingReport.readiness_score >= 85 ? "#065f46" : "#991b1b",
                      color: "#ffffff",
                    }}
                  >
                    {efilingReport.readiness_score}/100 · {efilingReport.verdict}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  <div>Pages: <strong>{efilingReport.page_count}</strong></div>
                  <div>Size: <strong>{efilingReport.size_mb} MB</strong></div>
                  <div>OCR Text: <strong>{efilingReport.ocr_coverage_pct}%</strong></div>
                  <div>Bookmarks: <strong>{efilingReport.has_bookmarks ? "Yes ✓" : "Missing ✗"}</strong></div>
                </div>
                {efilingReport.findings?.length > 0 ? (
                  <ul className="space-y-1.5 pt-1">
                    {efilingReport.findings.map((f, idx) => (
                      <li key={idx} className="rounded-lg p-2" style={{ backgroundColor: "var(--saas-surface)" }}>
                        <span className="font-bold text-amber-400">[{f.severity}] {f.rule}:</span> {f.issue}
                        <p className="mt-0.5 text-[11px]" style={{ color: "var(--saas-muted)" }}>Fix: {f.fix}</p>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="font-semibold text-emerald-400">✓ Zero registry scrutiny defects detected!</p>
                )}
              </div>
            )}
          </div>

          {/* Daily Cause-List PDF Auto-Matcher */}
          <div
            className="rounded-2xl p-6"
            style={{
              backgroundColor: "var(--saas-surface)",
              border: "1px solid var(--saas-border)",
            }}
          >
            <span className="text-[11px] font-bold uppercase tracking-wider" style={{ color: "var(--saas-accent)" }}>
              Morning Courtroom Sheet · Auto-Matches {cases.length} Saved Cases
            </span>
            <h2 className="saas-heading mt-1 text-xl font-bold">
              📋 Cause-List PDF Auto-Matcher
            </h2>
            <p className="mt-1 text-xs" style={{ color: "var(--saas-muted)" }}>
              Upload any High Court or District Court daily/supplementary Cause List PDF to instantly highlight your chamber&apos;s listed matters.
            </p>

            <div className="mt-3 space-y-2.5">
              <input
                type="text"
                value={clAdvName}
                onChange={(e) => setClAdvName(e.target.value)}
                placeholder="Advocate Name to highlight (optional)"
                className="w-full rounded-xl px-3.5 py-2 text-xs"
                style={{ backgroundColor: "var(--saas-surface-alt)", border: "1px solid var(--saas-border)" }}
              />
              <label
                className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed p-5 text-center transition hover:opacity-85"
                style={{ borderColor: "var(--saas-border)", backgroundColor: "var(--saas-surface-alt)" }}
              >
                <span className="text-xs font-bold">
                  {clBusy ? "Scanning Cause List PDF..." : "📑 Upload Daily / Supplementary Cause List (.pdf)"}
                </span>
                <input type="file" accept=".pdf" onChange={handleCauseListUpload} className="hidden" />
              </label>
            </div>

            {clReport && (
              <div className="mt-4 space-y-2 rounded-xl p-4 text-xs" style={{ backgroundColor: "var(--saas-surface-alt)", border: "1px solid var(--saas-border)" }}>
                <div className="flex items-center justify-between">
                  <span>Scanned <strong>{clReport.pages_scanned}</strong> pages · Found <strong>{clReport.matches_found}</strong> match(es)</span>
                  <button type="button" onClick={() => window.print()} className="rounded-lg px-2.5 py-1 text-[11px] font-bold" style={{ backgroundColor: "var(--saas-accent)", color: "#0b0a09" }}>
                    🖨 Print Sheet
                  </button>
                </div>
                {clReport.matches?.length > 0 ? (
                  <div className="max-h-56 space-y-1.5 overflow-y-auto pt-1">
                    {clReport.matches.map((m, i) => (
                      <div key={i} className="rounded-lg p-2" style={{ backgroundColor: "var(--saas-surface)" }}>
                        <div className="flex justify-between font-bold">
                          <span style={{ color: "var(--saas-accent)" }}>{m.match_type}</span>
                          <span>Page {m.page}</span>
                        </div>
                        <p className="mt-0.5 text-[11px]" style={{ color: "var(--saas-muted)" }}>{m.snippet}</p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p style={{ color: "var(--saas-muted)" }}>No matching case numbers or advocate name found in this PDF.</p>
                )}
              </div>
            )}
          </div>
        </div>

        {/* All-India Specialized Tribunals Directory */}
        <div
          className="rounded-2xl p-6"
          style={{
            backgroundColor: "var(--saas-surface)",
            border: "1px solid var(--saas-border)",
          }}
        >
          <span className="text-[11px] font-bold uppercase tracking-wider" style={{ color: "var(--saas-accent)" }}>
            All-India National Forums · Direct Portals &amp; Timelines
          </span>
          <h2 className="saas-heading mt-1 text-xl font-bold">
            🏛️ All-India Specialized Tribunals Hub ({tribunals.length} National Tribunals)
          </h2>
          <div className="mt-4 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {tribunals.map((t) => (
              <div
                key={t.id}
                className="flex flex-col justify-between rounded-xl p-4 text-xs"
                style={{ backgroundColor: "var(--saas-surface-alt)", border: "1px solid var(--saas-border)" }}
              >
                <div>
                  <h3 className="font-bold text-sm" style={{ color: "var(--saas-accent)" }}>{t.name}</h3>
                  <p className="mt-1 text-[11px]" style={{ color: "var(--saas-text)" }}>{t.jurisdiction}</p>
                  <p className="mt-1.5 text-[11px]" style={{ color: "var(--saas-muted)" }}>
                    <strong>Timelines:</strong> {t.key_timelines}
                  </p>
                  <p className="mt-1 text-[11px] text-emerald-400">💡 {t.filing_tip}</p>
                </div>
                <div className="mt-3 flex flex-wrap gap-1.5 pt-2" style={{ borderTop: "1px solid var(--saas-border)" }}>
                  <a href={t.efiling_url} target="_blank" rel="noopener noreferrer" className="rounded px-2 py-1 text-[10px] font-bold" style={{ backgroundColor: "var(--saas-surface)", color: "var(--saas-accent)" }}>e-Filing ↗</a>
                  <a href={t.causelist_url} target="_blank" rel="noopener noreferrer" className="rounded px-2 py-1 text-[10px] font-bold" style={{ backgroundColor: "var(--saas-surface)", color: "var(--saas-accent)" }}>Cause List ↗</a>
                  <a href={t.case_status_url} target="_blank" rel="noopener noreferrer" className="rounded px-2 py-1 text-[10px] font-bold" style={{ backgroundColor: "var(--saas-surface)", color: "var(--saas-accent)" }}>Case Status ↗</a>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // TAB 11: Caveat (90-Day) Tracker + Sec 12 Limitation + Munshi Ledger
  // =========================================================================
  if (activeTab === "caveats_munshi") {
    return (
      <div className="space-y-6">
        <div className="grid gap-6 lg:grid-cols-2">
          {/* Sec 12 Certified Copy Exclusion Calculator */}
          <div className="rounded-2xl p-6" style={{ backgroundColor: "var(--saas-surface)", border: "1px solid var(--saas-border)" }}>
            <span className="text-[11px] font-bold uppercase tracking-wider" style={{ color: "var(--saas-accent)" }}>
              Limitation Act, 1963 · Section 12(2)
            </span>
            <h2 className="saas-heading mt-1 text-xl font-bold">
              ⏳ Certified Copy Exclusion Calculator
            </h2>
            <p className="mt-1 text-xs" style={{ color: "var(--saas-muted)" }}>
              Automatically excludes time requisite for obtaining a Certified Copy from your Appeal / Revision limitation deadline.
            </p>
            <form onSubmit={handleSec12Calc} className="mt-4 grid gap-3 sm:grid-cols-2 text-xs">
              <div>
                <label className="mb-1 block font-semibold">Date of Order / Judgment</label>
                <input type="date" required value={sec12Form.order_date} onChange={(e) => setSec12Form({ ...sec12Form, order_date: e.target.value })} className="w-full rounded-xl px-3 py-2" style={{ backgroundColor: "var(--saas-surface-alt)", border: "1px solid var(--saas-border)" }} />
              </div>
              <div>
                <label className="mb-1 block font-semibold">Statutory Limitation (Days)</label>
                <input type="number" min={1} max={3650} required value={sec12Form.limitation_days} onChange={(e) => setSec12Form({ ...sec12Form, limitation_days: e.target.value })} className="w-full rounded-xl px-3 py-2" style={{ backgroundColor: "var(--saas-surface-alt)", border: "1px solid var(--saas-border)" }} />
              </div>
              <div>
                <label className="mb-1 block font-semibold">Certified Copy Applied Date</label>
                <input type="date" value={sec12Form.cc_applied_date} onChange={(e) => setSec12Form({ ...sec12Form, cc_applied_date: e.target.value })} className="w-full rounded-xl px-3 py-2" style={{ backgroundColor: "var(--saas-surface-alt)", border: "1px solid var(--saas-border)" }} />
              </div>
              <div>
                <label className="mb-1 block font-semibold">Certified Copy Ready Date</label>
                <input type="date" value={sec12Form.cc_ready_date} onChange={(e) => setSec12Form({ ...sec12Form, cc_ready_date: e.target.value })} className="w-full rounded-xl px-3 py-2" style={{ backgroundColor: "var(--saas-surface-alt)", border: "1px solid var(--saas-border)" }} />
              </div>
              <button type="submit" className="chamber-gold-btn sm:col-span-2 rounded-xl py-2.5 text-xs font-bold">
                Calculate Adjusted Last Filing Date
              </button>
            </form>

            {sec12Result && (
              <div className="mt-4 space-y-1.5 rounded-xl p-4 text-xs" style={{ backgroundColor: "var(--saas-surface-alt)", border: "1px solid var(--saas-accent)" }}>
                <div className="flex justify-between"><span>Base Deadline:</span> <strong>{sec12Result.base_deadline}</strong></div>
                <div className="flex justify-between"><span>Excluded CC Days (Sec 12):</span> <strong className="text-emerald-400">+{sec12Result.excluded_cc_days} days</strong></div>
                <div className="flex justify-between text-sm"><span>Adjusted Last Date:</span> <strong style={{ color: "var(--saas-accent)" }}>{sec12Result.adjusted_last_filing_date}</strong></div>
                <p className="pt-1 text-[11px] font-semibold">{sec12Result.urgency} ({sec12Result.days_remaining} days left)</p>
                <p className="text-[11px]" style={{ color: "var(--saas-muted)" }}>{sec12Result.legal_note}</p>
              </div>
            )}
          </div>

          {/* 90-Day Caveat (Sec 148A CPC) & Certified Copy Register */}
          <div className="rounded-2xl p-6" style={{ backgroundColor: "var(--saas-surface)", border: "1px solid var(--saas-border)" }}>
            <span className="text-[11px] font-bold uppercase tracking-wider" style={{ color: "var(--saas-accent)" }}>
              Prevent Ex-Parte Stay Orders · 90-Day Countdown
            </span>
            <h2 className="saas-heading mt-1 text-xl font-bold">
              📜 Caveat (Sec 148A CPC) &amp; CC Register
            </h2>
            <form onSubmit={handleAddCaveat} className="mt-3 grid gap-2.5 sm:grid-cols-2 text-xs">
              <select value={caveatForm.record_type} onChange={(e) => setCaveatForm({ ...caveatForm, record_type: e.target.value })} className="rounded-xl px-3 py-2" style={{ backgroundColor: "var(--saas-surface-alt)", border: "1px solid var(--saas-border)" }}>
                <option value="Caveat (Sec 148A CPC)">Caveat (Sec 148A CPC — 90 Days)</option>
                <option value="Certified Copy Application">Certified Copy Application</option>
              </select>
              <input type="date" required value={caveatForm.filed_date} onChange={(e) => setCaveatForm({ ...caveatForm, filed_date: e.target.value })} className="rounded-xl px-3 py-2" style={{ backgroundColor: "var(--saas-surface-alt)", border: "1px solid var(--saas-border)" }} />
              <input required placeholder="Caveator / Client Name" value={caveatForm.party_name} onChange={(e) => setCaveatForm({ ...caveatForm, party_name: e.target.value })} className="rounded-xl px-3 py-2" style={{ backgroundColor: "var(--saas-surface-alt)", border: "1px solid var(--saas-border)" }} />
              <input placeholder="Expected Opponent / Respondent" value={caveatForm.opponent_name} onChange={(e) => setCaveatForm({ ...caveatForm, opponent_name: e.target.value })} className="rounded-xl px-3 py-2" style={{ backgroundColor: "var(--saas-surface-alt)", border: "1px solid var(--saas-border)" }} />
              <button type="submit" className="chamber-gold-btn sm:col-span-2 rounded-xl py-2 font-bold">
                + Track Caveat / Certified Copy
              </button>
            </form>

            <div className="mt-4 max-h-52 space-y-2 overflow-y-auto text-xs">
              {caveats.map((c) => (
                <div key={c.id} className="flex items-center justify-between gap-2 rounded-xl p-3" style={{ backgroundColor: "var(--saas-surface-alt)", border: "1px solid var(--saas-border)" }}>
                  <div className="min-w-0">
                    <p className="truncate font-bold">{c.party_name} {c.opponent_name ? `vs ${c.opponent_name}` : ""}</p>
                    <p className="text-[11px]" style={{ color: "var(--saas-muted)" }}>
                      {c.record_type} · Filed: {c.filed_date} {c.expiry_date ? `· Expires: ${c.expiry_date} (${c.days_left}d)` : ""}
                    </p>
                  </div>
                  <button type="button" onClick={() => handleDeleteCaveat(c.id)} className="shrink-0 rounded px-2 py-1 text-[10px] font-bold text-rose-400 hover:bg-rose-500/10">✕</button>
                </div>
              ))}
              {caveats.length === 0 && <p className="text-xs" style={{ color: "var(--saas-muted)" }}>No active Caveats or Certified Copy applications tracked yet.</p>}
            </div>
          </div>
        </div>

        {/* Munshi Out-of-Pocket Expense Ledger + SAC 998211 RCM Legal Invoice */}
        <div className="rounded-2xl p-6" style={{ backgroundColor: "var(--saas-surface)", border: "1px solid var(--saas-border)" }}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider" style={{ color: "var(--saas-accent)" }}>
                Stop Clerk Expense Leakage · GST SAC 998211 (RCM)
              </span>
              <h2 className="saas-heading mt-1 text-xl font-bold">
                🧾 Munshi Expense &amp; Disbursement Ledger (Total: ₹{totalExpenses.toLocaleString("en-IN")})
              </h2>
            </div>
            <button type="button" onClick={() => window.print()} className="chamber-gold-btn rounded-xl px-4 py-2 text-xs font-bold">
              🖨 Print RCM Reimbursement Memo (SAC 998211)
            </button>
          </div>

          <form onSubmit={handleAddExpense} className="mt-4 grid gap-2.5 sm:grid-cols-5 text-xs">
            <input required placeholder="Case / Client Name" value={expForm.case_title} onChange={(e) => setExpForm({ ...expForm, case_title: e.target.value })} className="rounded-xl px-3 py-2 sm:col-span-2" style={{ backgroundColor: "var(--saas-surface-alt)", border: "1px solid var(--saas-border)" }} />
            <select value={expForm.category} onChange={(e) => setExpForm({ ...expForm, category: e.target.value })} className="rounded-xl px-3 py-2" style={{ backgroundColor: "var(--saas-surface-alt)", border: "1px solid var(--saas-border)" }}>
              <option>Court Fee / Stamp</option>
              <option>Printing &amp; Paper-Book Binding</option>
              <option>Certified Copy / Notary</option>
              <option>Munshi Conveyance / Filing</option>
              <option>Process Fee / RPAD Notice</option>
            </select>
            <input required type="number" min={1} placeholder="Amount (₹)" value={expForm.amount} onChange={(e) => setExpForm({ ...expForm, amount: e.target.value })} className="rounded-xl px-3 py-2" style={{ backgroundColor: "var(--saas-surface-alt)", border: "1px solid var(--saas-border)" }} />
            <button type="submit" className="chamber-gold-btn rounded-xl py-2 font-bold">+ Log Expense</button>
          </form>

          <div className="mt-4 space-y-2 text-xs">
            {expenses.map((ex) => (
              <div key={ex.id} className="flex items-center justify-between gap-2 rounded-xl px-4 py-2.5" style={{ backgroundColor: "var(--saas-surface-alt)", border: "1px solid var(--saas-border)" }}>
                <div>
                  <span className="font-bold">{ex.case_title}</span> · <span style={{ color: "var(--saas-muted)" }}>{ex.category} ({ex.expense_date})</span>
                </div>
                <div className="flex items-center gap-3">
                  <strong style={{ color: "var(--saas-accent)" }}>₹{(ex.amount || 0).toLocaleString("en-IN")}</strong>
                  <button type="button" onClick={() => handleDeleteExpense(ex.id)} className="text-rose-400 hover:underline">✕</button>
                </div>
              </div>
            ))}
            <p className="pt-2 text-[11px]" style={{ color: "var(--saas-muted)" }}>
              <strong>GST Compliance Note (SAC 998211):</strong> Legal services by an individual Advocate / Senior Advocate to a business entity are taxable under Reverse Charge Mechanism (RCM) vide Notification No. 13/2017-Central Tax (Rate). Pure agent court-fee reimbursements are excluded from taxable value.
            </p>
          </div>

          {/* v5.0 Instant UPI QR Code Generator (0% Gateway Fee) */}
          <div className="mt-5 rounded-xl p-4 text-xs" style={{ backgroundColor: "var(--saas-surface-alt)", border: "1px solid var(--saas-accent)" }}>
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="min-w-0 flex-1 space-y-2">
                <p className="font-bold" style={{ color: "var(--saas-accent)" }}>
                  📲 Instant Client UPI Payment QR (GPay / PhonePe / Paytm · 0% Fee)
                </p>
                <div className="grid gap-2 sm:grid-cols-2">
                  <input
                    type="text"
                    placeholder="Your Chamber UPI ID (e.g. adv.sharma@okhdfcbank)"
                    value={upiId}
                    onChange={(e) => {
                      setUpiId(e.target.value);
                      if (typeof window !== "undefined") localStorage.setItem("vp_upi_id", e.target.value);
                    }}
                    className="rounded-xl px-3 py-2 text-xs"
                    style={{ backgroundColor: "var(--saas-surface)", border: "1px solid var(--saas-border)" }}
                  />
                  <input
                    type="number"
                    min={1}
                    placeholder={`Amount ₹ (default: ${totalExpenses || 5000})`}
                    value={upiAmount}
                    onChange={(e) => setUpiAmount(e.target.value)}
                    className="rounded-xl px-3 py-2 text-xs"
                    style={{ backgroundColor: "var(--saas-surface)", border: "1px solid var(--saas-border)" }}
                  />
                </div>
                {upiId.trim() && (
                  <div className="flex flex-wrap gap-2 pt-1">
                    <a
                      href={`https://wa.me/?text=${encodeURIComponent(
                        `Namaste, sharing Chamber Fee / Reimbursement Memo from ${user?.full_name || "Advocate Chambers"}.\nAmount: ₹${Number(upiAmount || totalExpenses || 5000).toLocaleString("en-IN")}\nUPI ID: ${upiId.trim()}\nPay directly via GPay/PhonePe/Paytm: upi://pay?pa=${upiId.trim()}&pn=${encodeURIComponent(user?.full_name || "Advocate")}&am=${Number(upiAmount || totalExpenses || 5000)}&cu=INR`
                      )}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="rounded-lg bg-emerald-600 px-3 py-1.5 text-[11px] font-bold text-white hover:bg-emerald-500"
                    >
                      💬 Send UPI Payment Request on WhatsApp
                    </a>
                  </div>
                )}
              </div>
              {upiId.trim() && (
                <div className="shrink-0 rounded-xl bg-white p-2 text-center">
                  <img
                    src={`https://api.qrserver.com/v1/create-qr-code/?size=130x130&data=${encodeURIComponent(
                      `upi://pay?pa=${upiId.trim()}&pn=${user?.full_name || "Advocate"}&am=${Number(upiAmount || totalExpenses || 5000)}&cu=INR&tn=VakilPulse+Legal+Fee`
                    )}`}
                    alt="Chamber UPI Payment QR"
                    className="h-28 w-28"
                  />
                  <p className="mt-1 text-[10px] font-bold text-slate-900">
                    Scan ₹{Number(upiAmount || totalExpenses || 5000).toLocaleString("en-IN")}
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // TAB 12: Judicial Officer Bench Mode + Evidence Contradiction Finder
  // =========================================================================
  if (activeTab === "bench_mode") {
    const verifyLinks = extractVerifyTerms(benchSubMode === "bench" ? benchResult : contraResult);
    return (
      <div className="rounded-2xl p-6" style={{ backgroundColor: "var(--saas-surface)", border: "1px solid var(--saas-border)" }}>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex rounded-xl p-1" style={{ backgroundColor: "var(--saas-surface-alt)", border: "1px solid var(--saas-border)" }}>
            <button
              type="button"
              onClick={() => setBenchSubMode("bench")}
              className="rounded-lg px-3.5 py-2 text-xs font-bold transition"
              style={{
                backgroundColor: benchSubMode === "bench" ? "var(--saas-accent)" : "transparent",
                color: benchSubMode === "bench" ? "#0b0a09" : "var(--saas-muted)",
              }}
            >
              ⚖️ Bench / Judge Mode ({selectedCourt || "High Court"})
            </button>
            <button
              type="button"
              onClick={() => setBenchSubMode("contradictions")}
              className="rounded-lg px-3.5 py-2 text-xs font-bold transition"
              style={{
                backgroundColor: benchSubMode === "contradictions" ? "var(--saas-accent)" : "transparent",
                color: benchSubMode === "contradictions" ? "#0b0a09" : "var(--saas-muted)",
              }}
            >
              ⚔️ FIR &amp; Evidence Contradiction Finder
            </button>
          </div>
          {benchSubMode === "bench" && (
            <VoiceMicButton
              onTranscript={(chunk) =>
                setBenchFacts((prev) => (prev ? `${prev} ${chunk}` : chunk))
              }
            />
          )}
        </div>

        {benchSubMode === "bench" ? (
          <>
            <form onSubmit={handleBenchSubmit} className="space-y-4 text-xs">
              <div className="grid gap-2 sm:grid-cols-4">
                {[
                  { id: "case_brief_summary", label: "📑 Neutral Case Brief" },
                  { id: "issue_framing", label: "⚖️ Order XIV Issue Framing" },
                  { id: "bail_order_assist", label: "🔓 BNSS Bail Evaluation" },
                  { id: "interim_order_assist", label: "📝 Daily / Interim Order" },
                ].map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setBenchTask(item.id)}
                    className="rounded-xl px-3 py-2.5 font-bold transition"
                    style={{
                      backgroundColor: benchTask === item.id ? "var(--saas-accent)" : "var(--saas-surface-alt)",
                      color: benchTask === item.id ? "#0b0a09" : "var(--saas-text)",
                      border: "1px solid var(--saas-border)",
                    }}
                  >
                    {item.label}
                  </button>
                ))}
              </div>

              <textarea
                rows={6}
                required
                value={benchFacts}
                onChange={(e) => setBenchFacts(e.target.value)}
                placeholder="Paste petition summary, FIR gist, pleadings, or click 🎙️ Voice Dictate to dictate facts & submissions..."
                className="w-full rounded-xl p-4 text-xs focus:outline-none"
                style={{ backgroundColor: "var(--saas-surface-alt)", border: "1px solid var(--saas-border)" }}
              />

              <button type="submit" disabled={benchBusy} className="chamber-gold-btn rounded-xl px-6 py-3 text-xs font-bold disabled:opacity-60">
                {benchBusy ? "Generating Neutral Bench Working Note..." : "⚖️ Generate Neutral Bench Working Note"}
              </button>
            </form>

            {benchError && (
              <div className="mt-4 rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-300">
                {benchError}
              </div>
            )}

            {benchResult && (
              <div className="mt-5 rounded-xl p-5" style={{ backgroundColor: "var(--saas-surface-alt)", border: "1px solid var(--saas-accent)" }}>
                <div className="mb-3 flex items-center justify-between">
                  <strong className="text-xs uppercase tracking-wider" style={{ color: "var(--saas-accent)" }}>
                    Neutral Bench Output
                  </strong>
                  <button
                    type="button"
                    onClick={() => navigator.clipboard?.writeText(benchResult)}
                    className="rounded-lg px-3 py-1 text-[11px] font-bold"
                    style={{ backgroundColor: "var(--saas-surface)", border: "1px solid var(--saas-border)" }}
                  >
                    📋 Copy Note
                  </button>
                </div>
                <pre className="whitespace-pre-wrap font-sans text-xs leading-relaxed">{benchResult}</pre>
              </div>
            )}
          </>
        ) : (
          <>
            <p className="mb-3 text-xs" style={{ color: "var(--saas-muted)" }}>
              Compare an FIR / Plaint against a Witness Deposition / Reply to expose timeline, amount, and factual contradictions plus 8 killer Cross-Examination trap questions (u/s 148 BSA / 145 IEA).
            </p>
            <form onSubmit={handleContradictionSubmit} className="space-y-3 text-xs">
              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-1.5">
                  <input value={docALabel} onChange={(e) => setDocALabel(e.target.value)} className="w-full rounded-lg px-3 py-1.5 font-bold" style={{ backgroundColor: "var(--saas-surface-alt)", border: "1px solid var(--saas-border)" }} />
                  <textarea rows={6} required value={docAText} onChange={(e) => setDocAText(e.target.value)} placeholder="Paste Document A text (e.g. FIR / Plaint / Legal Notice)..." className="w-full rounded-xl p-3 focus:outline-none" style={{ backgroundColor: "var(--saas-surface-alt)", border: "1px solid var(--saas-border)" }} />
                </div>
                <div className="space-y-1.5">
                  <input value={docBLabel} onChange={(e) => setDocBLabel(e.target.value)} className="w-full rounded-lg px-3 py-1.5 font-bold" style={{ backgroundColor: "var(--saas-surface-alt)", border: "1px solid var(--saas-border)" }} />
                  <textarea rows={6} required value={docBText} onChange={(e) => setDocBText(e.target.value)} placeholder="Paste Document B text (e.g. Witness Statement / Written Statement / Medical Report)..." className="w-full rounded-xl p-3 focus:outline-none" style={{ backgroundColor: "var(--saas-surface-alt)", border: "1px solid var(--saas-border)" }} />
                </div>
              </div>
              <button type="submit" disabled={contraBusy} className="chamber-gold-btn rounded-xl px-6 py-3 text-xs font-bold disabled:opacity-60">
                {contraBusy ? "Exposing Contradictions..." : "⚔️ Find Contradictions & Generate Cross-Exam Traps"}
              </button>
            </form>

            {contraError && (
              <div className="mt-4 rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-300">{contraError}</div>
            )}
            {contraResult && (
              <div className="mt-5 rounded-xl p-5" style={{ backgroundColor: "var(--saas-surface-alt)", border: "1px solid var(--saas-accent)" }}>
                <div className="mb-3 flex items-center justify-between">
                  <strong className="text-xs uppercase tracking-wider" style={{ color: "var(--saas-accent)" }}>
                    Contradiction Matrix &amp; Cross-Exam Traps
                  </strong>
                  <button type="button" onClick={() => navigator.clipboard?.writeText(contraResult)} className="rounded-lg px-3 py-1 text-[11px] font-bold" style={{ backgroundColor: "var(--saas-surface)", border: "1px solid var(--saas-border)" }}>
                    📋 Copy Matrix
                  </button>
                </div>
                <pre className="whitespace-pre-wrap font-sans text-xs leading-relaxed">{contraResult}</pre>
              </div>
            )}
          </>
        )}

        {/* Anti-Hallucination Citation Verifier Shield */}
        {verifyLinks.length > 0 && (
          <div className="mt-4 rounded-xl p-3.5 text-xs" style={{ backgroundColor: "var(--saas-surface-alt)", border: "1px solid var(--saas-border)" }}>
            <p className="mb-2 font-bold text-emerald-400">
              🛡️ Anti-Hallucination Citation Verifier — Click to Verify on Official Sources:
            </p>
            <div className="flex flex-wrap gap-2">
              {verifyLinks.map((term) => (
                <a
                  key={term}
                  href={`https://indiankanoon.org/search/?formInput=${encodeURIComponent(term)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-lg px-2.5 py-1 text-[11px] font-semibold transition hover:opacity-80"
                  style={{ backgroundColor: "var(--saas-surface)", border: "1px solid var(--saas-accent)", color: "var(--saas-accent)" }}
                >
                  🔍 {term} (Indian Kanoon ↗)
                </a>
              ))}
              <a
                href="https://digiscr.sci.gov.in/"
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-lg px-2.5 py-1 text-[11px] font-semibold text-emerald-300"
                style={{ backgroundColor: "var(--saas-surface)", border: "1px solid var(--saas-border)" }}
              >
                ⚖️ Official SC e-SCR ↗
              </a>
            </div>
          </div>
        )}
      </div>
    );
  }

  return null;
}
