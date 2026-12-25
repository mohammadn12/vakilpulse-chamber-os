"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import StatutesTab from "../../components/chamber/StatutesTab";
import CalculatorsTab from "../../components/chamber/CalculatorsTab";
import BillingAndResearchTab from "../../components/chamber/BillingAndResearchTab";
import CourtHubTab from "../../components/chamber/CourtHubTab";
import ClientsAndTemplatesTab from "../../components/chamber/ClientsAndTemplatesTab";
import ScannerConverterTab from "../../components/chamber/ScannerConverterTab";
import ChamberV4Tools, { VoiceMicButton } from "../../components/ChamberV4Tools";
import ThemeToggle from "../../components/ThemeToggle";
import {
  buildWhatsAppUrl,
  downloadAsWordDoc,
} from "../../components/chamber/docExport";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

const PRACTICE_AREAS = [
  "All",
  "Criminal",
  "Civil / Property",
  "Family / Matrimonial",
  "NI Act 138 (Cheque Bounce)",
  "RERA / Real Estate",
  "Corporate / NCLT / IBC",
  "Labour & Employment",
  "Consumer Protection",
  "Arbitration & Commercial",
  "Tax / GST",
  "IP / Trademark",
  "High Court Writ / SLP",
];

const CASE_STAGES = [
  "Notice / Pre-Litigation",
  "Filing / Registration",
  "Summons / Appearance",
  "Bail / Interim Relief",
  "Written Statement / Reply",
  "Issues / Framing of Charge",
  "Evidence / Cross-Exam",
  "Final Arguments",
  "Reserved for Order",
  "Order / Disposed",
];

const DOCUMENT_TYPES = [
  "Section 138 NI Act Cheque Bounce Legal Notice",
  "Legal Notice (Recovery / Breach / Eviction / Defamation)",
  "Regular Bail Application (u/s 483 BNSS / 439 CrPC)",
  "Anticipatory Bail Application (u/s 482 BNSS / 438 CrPC)",
  "FIR Quashing Petition (u/s 528 BNSS / 482 CrPC)",
  "Civil Plaint with Interim Injunction (Order XXXIX CPC)",
  "Written Statement / Counter-Affidavit / Reply",
  "High Court Writ Petition (Article 226 / 227)",
  "Supreme Court Special Leave Petition (SLP) Synopsis & Grounds",
  "Family Court Divorce / Maintenance (u/s 144 BNSS / HMA)",
  "RERA Complaint (Delay Possession / Refund + Interest)",
  "NCLT IBC Section 7 / Section 9 Demand Notice & Petition",
  "Arbitration Notice (Sec 21) / Sec 9 Interim Relief / Sec 34 Challenge",
  "Consumer Complaint (Deficiency in Service / Unfair Trade Practice)",
  "Labour / Wrongful Termination Notice & Industrial Dispute Claim",
  "GST Show Cause Notice (SCN) Reply / Tax Appeal Grounds",
  "Trademark / Copyright Cease & Desist Notice",
  "Cross-Examination Questionnaire & Judge Synopsis",
];

const DRAFT_LANGUAGES = [
  "English",
  "Hindi (हिन्दी)",
  "Marathi (मराठी)",
  "Gujarati (ગુજરાતી)",
  "Tamil (தமிழ்)",
  "Telugu (తెలుగు)",
  "Kannada (ಕನ್ನಡ)",
  "Bengali (বাংলা)",
];

const CHAMBER_FORMS = [
  { id: "vakalatnama", label: "Vakalatnama (High Court / District Court)" },
  { id: "affidavit", label: "Affidavit + Verification Clause" },
  { id: "bsa_63", label: "BSA Sec 63 Electronic Evidence Certificate (Part A & B)" },
  { id: "memo_appearance", label: "Memo of Appearance" },
  { id: "list_of_dates", label: "Synopsis & Chronological List of Dates" },
];

const ANALYZER_MODES = [
  { id: "criminal-bns", label: "Criminal (BNS/BNSS/Bail)" },
  { id: "civil-cpc", label: "Civil / Property / RERA" },
  { id: "legal-notice", label: "Legal Notice / NI Act 138" },
  { id: "family-matrimonial", label: "Family & Matrimonial" },
  { id: "cross-exam", label: "Cross-Examination & Brief" },
  { id: "high-court-writ", label: "High Court Writ / Appeal" },
];

export default function AdvocateChamberDashboard() {
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [token, setToken] = useState("");
  const [activeTab, setActiveTab] = useState("cases");
  const [istClock, setIstClock] = useState("");
  const [engineHealth, setEngineHealth] = useState(null);

  // All-India Dynamic Jurisdiction State
  const [jurisdictions, setJurisdictions] = useState([]);
  const [selectedStateId, setSelectedStateId] = useState("maharashtra");
  const [selectedCourt, setSelectedCourt] = useState("");

  const activeJurisdiction =
    jurisdictions.find((j) => j.id === selectedStateId) || jurisdictions[0] || null;
  const availableCourts = activeJurisdiction?.courts || [
    "High Court",
    "District & Sessions Court",
  ];

  // Tab 1: Court Diary, Cases & Roznama
  const [cases, setCases] = useState([]);
  const [feeStats, setFeeStats] = useState({ agreed: 0, received: 0, pending: 0 });
  const [filterArea, setFilterArea] = useState("All");
  const [onlyToday, setOnlyToday] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [showAddCase, setShowAddCase] = useState(false);
  const [caseForm, setCaseForm] = useState({
    case_number: "",
    case_title: "",
    court_name: "",
    practice_area: "Criminal",
    client_name: "",
    client_phone: "",
    opposing_party: "",
    judge_name: "",
    next_hearing_date: "",
    stage: CASE_STAGES[1],
    fee_agreed: "",
    fee_received: "",
    notes: "",
  });
  const [caseBusy, setCaseBusy] = useState(false);
  const [openRoznamaCaseId, setOpenRoznamaCaseId] = useState(null);
  const [roznamaMap, setRoznamaMap] = useState({});
  const [roznamaForm, setRoznamaForm] = useState({
    hearing_date: new Date().toISOString().slice(0, 10),
    coram_bench: "",
    proceedings: "",
    next_date: "",
  });

  // Tab 3: Drafter & Instant Court Forms
  const [drafterSubMode, setDrafterSubMode] = useState("ai");
  const [draftForm, setDraftForm] = useState({
    document_type: DOCUMENT_TYPES[0],
    court_name: "IN THE HIGH COURT OF JUDICATURE AT BOMBAY",
    language: "English",
    petitioner: "",
    respondent: "",
    facts: "",
    relief_sought: "",
    advocate_name: "Advocate for Petitioner / Complainant",
  });
  const [chamberForm, setChamberForm] = useState({
    form_type: "vakalatnama",
    court_name: "IN THE HIGH COURT OF JUDICATURE AT BOMBAY",
    case_number: "______ OF 2026",
    petitioner: "",
    respondent: "",
    client_name: "",
    client_address: "India",
    advocate_name: "Adv. [Your Name]",
    enrollment_no: "MAH/____/20__",
    device_details: "Mobile Phone / Laptop (Specify Make, Model & Serial No.)",
  });
  const [draftOutput, setDraftOutput] = useState("");
  const [draftLoading, setDraftLoading] = useState(false);
  const [draftError, setDraftError] = useState("");
  const [copiedDraft, setCopiedDraft] = useState(false);

  // Tab 4: Real PDF / Text Analyzer
  const [analyzerMode, setAnalyzerMode] = useState(ANALYZER_MODES[0].id);
  const [analyzerInput, setAnalyzerInput] = useState("");
  const [uploadedFile, setUploadedFile] = useState(null);
  const [analysisResult, setAnalysisResult] = useState(null);
  const [analyzerLoading, setAnalyzerLoading] = useState(false);
  const [analyzerError, setAnalyzerError] = useState("");

  // Live Real-Time IST Chamber Clock + Live Backend Health Pulse
  useEffect(() => {
    function updateClock() {
      try {
        const now = new Date();
        const formatted = now.toLocaleString("en-IN", {
          timeZone: "Asia/Kolkata",
          day: "2-digit",
          month: "short",
          year: "numeric",
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
          hour12: true,
        });
        setIstClock(`${formatted} IST`);
      } catch {
        setIstClock(new Date().toLocaleTimeString());
      }
    }
    updateClock();
    const timer = setInterval(updateClock, 1000);

    function checkHealth() {
      fetch(`${API_URL}/health`)
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => setEngineHealth(d ? { online: true, provider: d.ai_provider } : { online: false }))
        .catch(() => setEngineHealth({ online: false }));
    }
    checkHealth();
    const hTimer = setInterval(checkHealth, 30000);

    return () => {
      clearInterval(timer);
      clearInterval(hTimer);
    };
  }, []);

  // Load All-India Jurisdictions once
  useEffect(() => {
    const savedState = localStorage.getItem("vp_state_id");
    const savedCourt = localStorage.getItem("vp_court_name");
    if (savedState) setSelectedStateId(savedState);

    fetch(`${API_URL}/api/jurisdictions`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.jurisdictions?.length) {
          setJurisdictions(d.jurisdictions);
          const initJ =
            d.jurisdictions.find((x) => x.id === (savedState || "maharashtra")) ||
            d.jurisdictions[0];
          const initCourt =
            savedCourt && initJ.courts.includes(savedCourt)
              ? savedCourt
              : initJ.courts[0];
          setSelectedCourt(initCourt);
        }
      })
      .catch(() => {});
  }, []);

  // Sync Drafter, Forms, and Case Form whenever State or Court changes
  useEffect(() => {
    if (!activeJurisdiction) return;
    localStorage.setItem("vp_state_id", activeJurisdiction.id);
    const activeCrt =
      selectedCourt && activeJurisdiction.courts.includes(selectedCourt)
        ? selectedCourt
        : activeJurisdiction.courts[0];
    if (activeCrt !== selectedCourt) {
      setSelectedCourt(activeCrt);
    }
    if (activeCrt) {
      localStorage.setItem("vp_court_name", activeCrt);
    }

    setCaseForm((p) => ({ ...p, court_name: activeCrt }));
    setDraftForm((p) => ({ ...p, court_name: activeJurisdiction.formal_heading }));
    setChamberForm((p) => ({
      ...p,
      court_name: activeJurisdiction.formal_heading,
      client_address: `${activeJurisdiction.city}, ${activeJurisdiction.state}`,
      enrollment_no: activeJurisdiction.bar_prefix,
    }));
  }, [activeJurisdiction, selectedCourt]);

  const fetchCases = useCallback(
    async (authToken) => {
      try {
        const res = await fetch(`${API_URL}/api/cases`, {
          headers: { Authorization: `Bearer ${authToken}` },
        });
        if (res.status === 401) {
          localStorage.removeItem("saas_token");
          router.push("/login");
          return;
        }
        if (res.ok) {
          const data = await res.json();
          const nextCases = data.cases || [];
          const nextFees = {
            agreed: data.total_fee_agreed || 0,
            received: data.total_fee_received || 0,
            pending: data.total_fee_pending || 0,
          };
          setCases(nextCases);
          setFeeStats(nextFees);
          // Offline Courtroom Mode cache (zero-signal support)
          try {
            localStorage.setItem(
              "vp_offline_cases",
              JSON.stringify({ cases: nextCases, feeStats: nextFees })
            );
          } catch {}
        }
      } catch {
        // Fallback to Offline Courtroom Cache when courtroom signal is dead
        try {
          const cached = JSON.parse(localStorage.getItem("vp_offline_cases") || "null");
          if (cached?.cases) {
            setCases(cached.cases);
            if (cached.feeStats) setFeeStats(cached.feeStats);
          }
        } catch {}
      }
    },
    [router]
  );

  useEffect(() => {
    const savedToken = localStorage.getItem("saas_token");
    const savedUser = localStorage.getItem("saas_user");
    if (!savedToken) {
      router.push("/login");
      return;
    }
    setToken(savedToken);
    if (savedUser) {
      try {
        const u = JSON.parse(savedUser);
        setUser(u);
        if (u?.full_name) {
          setDraftForm((p) => ({ ...p, advocate_name: u.full_name }));
          setChamberForm((p) => ({ ...p, advocate_name: u.full_name }));
        }
      } catch {
        setUser(null);
      }
    }
    fetchCases(savedToken);
  }, [router, fetchCases]);

  function handleLogout() {
    localStorage.removeItem("saas_token");
    localStorage.removeItem("saas_user");
    router.push("/login");
  }

  async function handleCreateCase(e) {
    e.preventDefault();
    setCaseBusy(true);
    try {
      const res = await fetch(`${API_URL}/api/cases`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          ...caseForm,
          court_name: caseForm.court_name || selectedCourt || "High Court",
          fee_agreed: Number(caseForm.fee_agreed) || 0,
          fee_received: Number(caseForm.fee_received) || 0,
        }),
      });
      if (res.ok) {
        setCaseForm({
          case_number: "",
          case_title: "",
          court_name: selectedCourt || availableCourts[0],
          practice_area: "Criminal",
          client_name: "",
          client_phone: "",
          opposing_party: "",
          next_hearing_date: "",
          stage: CASE_STAGES[1],
          fee_agreed: "",
          fee_received: "",
          notes: "",
        });
        setShowAddCase(false);
        await fetchCases(token);
      }
    } finally {
      setCaseBusy(false);
    }
  }

  async function handleUpdateCase(caseId, patch) {
    const res = await fetch(`${API_URL}/api/cases/${caseId}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(patch),
    });
    if (res.ok) await fetchCases(token);
  }

  async function handleDeleteCase(caseId) {
    const res = await fetch(`${API_URL}/api/cases/${caseId}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) await fetchCases(token);
  }

  async function toggleRoznama(caseId) {
    if (openRoznamaCaseId === caseId) {
      setOpenRoznamaCaseId(null);
      return;
    }
    setOpenRoznamaCaseId(caseId);
    const res = await fetch(`${API_URL}/api/cases/${caseId}/roznama`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) {
      const data = await res.json();
      setRoznamaMap((prev) => ({ ...prev, [caseId]: data.entries || [] }));
    }
  }

  async function handleAddRoznama(e, caseId) {
    e.preventDefault();
    if (!roznamaForm.proceedings.trim()) return;
    const res = await fetch(`${API_URL}/api/cases/${caseId}/roznama`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(roznamaForm),
    });
    if (res.ok) {
      const created = await res.json();
      setRoznamaMap((prev) => ({
        ...prev,
        [caseId]: [created, ...(prev[caseId] || [])],
      }));
      setRoznamaForm({
        hearing_date: new Date().toISOString().slice(0, 10),
        coram_bench: "",
        proceedings: "",
        next_date: "",
      });
      await fetchCases(token);
    }
  }

  async function handleGenerateDraft(e) {
    e.preventDefault();
    setDraftLoading(true);
    setDraftError("");
    try {
      const res = await fetch(`${API_URL}/api/draft-document`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          ...draftForm,
          city: activeJurisdiction?.city || "India",
          state: activeJurisdiction?.state || "India",
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || "Drafting failed.");
      setDraftOutput(data.draft_text || "");
    } catch (err) {
      setDraftError(err.message || "Unable to generate draft.");
    } finally {
      setDraftLoading(false);
    }
  }

  async function handleGenerateChamberForm(e) {
    e.preventDefault();
    setDraftLoading(true);
    setDraftError("");
    try {
      const res = await fetch(`${API_URL}/api/draft-chamber-form`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          ...chamberForm,
          city: activeJurisdiction?.city || "India",
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || "Could not generate form.");
      setDraftOutput(data.draft_text || "");
    } catch (err) {
      setDraftError(err.message || "Form generation failed.");
    } finally {
      setDraftLoading(false);
    }
  }

  async function handleAnalyzeSubmit(e) {
    e.preventDefault();
    setAnalyzerLoading(true);
    setAnalyzerError("");
    try {
      let res;
      if (uploadedFile) {
        const fd = new FormData();
        fd.append("file", uploadedFile);
        fd.append("task_type", analyzerMode);
        res = await fetch(`${API_URL}/api/analyze-pdf`, {
          method: "POST",
          headers: { Authorization: `Bearer ${token}` },
          body: fd,
        });
      } else {
        if (!analyzerInput.trim()) {
          throw new Error("Please upload a PDF/TXT file or paste text.");
        }
        res = await fetch(`${API_URL}/api/niche-analyze`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            input_text: analyzerInput.trim(),
            task_type: analyzerMode,
          }),
        });
      }
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || "Analysis failed.");
      setAnalysisResult(data);
    } catch (err) {
      setAnalyzerError(err.message || "Could not analyze document.");
    } finally {
      setAnalyzerLoading(false);
    }
  }

  const todayStr = new Date().toISOString().slice(0, 10);
  const todaysCount = cases.filter((c) => c.next_hearing_date === todayStr).length;
  const upcomingCount = cases.filter(
    (c) => c.next_hearing_date && c.next_hearing_date >= todayStr
  ).length;

  const filteredCases = cases.filter((c) => {
    if (onlyToday && c.next_hearing_date !== todayStr) return false;
    const matchesArea =
      filterArea === "All" ||
      c.practice_area.toLowerCase().includes(filterArea.toLowerCase().split(" ")[0]);
    const q = searchTerm.trim().toLowerCase();
    const matchesSearch =
      !q ||
      c.case_number.toLowerCase().includes(q) ||
      c.case_title.toLowerCase().includes(q) ||
      c.client_name.toLowerCase().includes(q) ||
      c.court_name.toLowerCase().includes(q);
    return matchesArea && matchesSearch;
  });

  return (
    <div
      className="min-h-screen"
      style={{ backgroundColor: "var(--saas-bg)", color: "var(--saas-text)" }}
    >
      {/* Bespoke Indian Law Chamber Top Bar */}
      <header
        style={{
          backgroundColor: "var(--saas-surface)",
          borderBottom: "1px solid var(--saas-border)",
        }}
      >
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2.5 px-3 py-3 sm:px-6 sm:py-4">
          <Link href="/" className="flex min-w-0 items-center gap-2.5">
            <img
              src="/vakilpulse-logo.jpg"
              alt="VakilPulse Chamber OS"
              className="h-9 w-9 shrink-0 rounded-xl border object-cover shadow-lg sm:h-10 sm:w-10"
              style={{ borderColor: "var(--saas-accent)" }}
            />
            <div className="min-w-0">
              <span className="saas-heading block truncate text-base font-bold tracking-tight sm:text-lg">
                VakilPulse Chamber OS
              </span>
              <span
                className="hidden text-[11px] sm:block"
                style={{ color: "var(--saas-muted)" }}
              >
                All-India Digital Law Chamber · Supreme Court · High Courts · District Courts · Tribunals
              </span>
            </div>
          </Link>

          <div className="flex flex-wrap items-center gap-3">
            {istClock && (
              <span
                className="hidden rounded-lg px-3 py-1.5 font-mono text-[11px] lg:inline-block"
                style={{
                  backgroundColor: "var(--saas-surface-alt)",
                  border: "1px solid var(--saas-border)",
                  color: "var(--saas-muted)",
                }}
              >
                {istClock}
              </span>
            )}
            {engineHealth && (
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                  engineHealth.online
                    ? "bg-emerald-500/15 text-emerald-300"
                    : "bg-rose-500/15 text-rose-300"
                }`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    engineHealth.online ? "bg-emerald-400" : "bg-rose-400"
                  }`}
                />
                {engineHealth.online
                  ? `Live · ${engineHealth.provider || "API"}`
                  : "Engine Offline"}
              </span>
            )}
            {user && (
              <div className="hidden text-right sm:block">
                <p className="text-xs font-bold">{user.full_name || user.email}</p>
                <p className="text-[10px]" style={{ color: "var(--saas-accent)" }}>
                  {activeJurisdiction?.state || "All-India"} Bar Desk
                </p>
              </div>
            )}
            <ThemeToggle />
            <button
              onClick={handleLogout}
              className="rounded-lg px-3.5 py-1.5 text-xs font-semibold transition hover:opacity-80"
              style={{
                backgroundColor: "var(--saas-surface-alt)",
                border: "1px solid var(--saas-border)",
              }}
            >
              Sign Out
            </button>
          </div>
        </div>

        {/* All-India Jurisdiction & Live Court Command Strip */}
        <div
          className="px-3 py-2.5 sm:px-6 sm:py-3"
          style={{
            backgroundColor: "var(--saas-surface-alt)",
            borderTop: "1px solid var(--saas-border)",
            borderBottom: "1px solid var(--saas-border)",
          }}
        >
          <div className="mx-auto flex max-w-7xl flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between">
            <div className="grid grid-cols-1 gap-2 sm:flex sm:flex-wrap sm:items-center">
              <span
                className="hidden text-[11px] font-bold uppercase tracking-wider sm:inline"
                style={{ color: "var(--saas-accent)" }}
              >
                Jurisdiction:
              </span>
              <select
                aria-label="Select State / High Court"
                value={selectedStateId}
                onChange={(e) => {
                  const nextId = e.target.value;
                  setSelectedStateId(nextId);
                  const found = jurisdictions.find((j) => j.id === nextId);
                  if (found?.courts?.[0]) setSelectedCourt(found.courts[0]);
                }}
                className="w-full rounded-lg px-3 py-1.5 text-xs font-semibold sm:w-auto"
                style={{
                  backgroundColor: "var(--saas-surface)",
                  border: "1px solid var(--saas-accent)",
                }}
              >
                {jurisdictions.map((j) => (
                  <option key={j.id} value={j.id}>
                    {j.state}
                  </option>
                ))}
              </select>

              <select
                aria-label="Select Court"
                value={selectedCourt}
                onChange={(e) => setSelectedCourt(e.target.value)}
                className="w-full truncate rounded-lg px-3 py-1.5 text-xs sm:max-w-xs"
                style={{
                  backgroundColor: "var(--saas-surface)",
                  border: "1px solid var(--saas-border)",
                }}
              >
                {availableCourts.map((crt) => (
                  <option key={crt} value={crt}>
                    {crt}
                  </option>
                ))}
              </select>
            </div>

            {activeJurisdiction && (
              <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto text-[11px] font-semibold">
                <a
                  href={activeJurisdiction.portals.cause_list}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="shrink-0 rounded-lg px-2.5 py-1 transition hover:opacity-80"
                  style={{
                    backgroundColor: "var(--saas-surface)",
                    border: "1px solid var(--saas-border)",
                    color: "var(--saas-accent)",
                  }}
                >
                  Cause List ↗
                </a>
                <a
                  href={activeJurisdiction.portals.display_board}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="shrink-0 rounded-lg px-2.5 py-1 transition hover:opacity-80"
                  style={{
                    backgroundColor: "var(--saas-surface)",
                    border: "1px solid var(--saas-border)",
                    color: "var(--saas-accent)",
                  }}
                >
                  Display Board ↗
                </a>
                <a
                  href={activeJurisdiction.portals.case_status}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="shrink-0 rounded-lg px-2.5 py-1 transition hover:opacity-80"
                  style={{
                    backgroundColor: "var(--saas-surface)",
                    border: "1px solid var(--saas-border)",
                    color: "var(--saas-accent)",
                  }}
                >
                  eCourts ↗
                </a>
                <a
                  href={activeJurisdiction.portals.court_fee}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="shrink-0 rounded-lg px-2.5 py-1 transition hover:opacity-80"
                  style={{
                    backgroundColor: "var(--saas-surface)",
                    border: "1px solid var(--saas-border)",
                    color: "var(--saas-accent)",
                  }}
                >
                  e-Court Fee ↗
                </a>
              </div>
            )}
          </div>
        </div>

        {/* 9-Module Chamber Navigation Ribbon (Wraps cleanly on Desktop so zero tabs clip; Touch Scroll on Mobile) */}
        <div className="no-scrollbar mx-auto flex max-w-7xl gap-1.5 overflow-x-auto px-3 py-2.5 sm:gap-2 sm:px-6 sm:py-3 md:flex-wrap md:overflow-visible">
          {[
            { id: "cases", label: `📅 Court Diary & Roznama (${cases.length})` },
            { id: "clients_templates", label: "👥 Clients & Auto-Fill Forms" },
            { id: "scanner", label: "📷 Scanner & Converter" },
            { id: "court_hub", label: "🏛️ Live Court Hub & Rules" },
            { id: "drafter", label: "📝 AI Drafter & Court Forms (.DOC)" },
            { id: "analyzer", label: "📄 PDF / FIR / Notice Analyzer" },
            { id: "statutes", label: "⚖️ Old ↔ New Laws (45+)" },
            { id: "calculators", label: "🧮 Limitation & Court Fees" },
            { id: "billing", label: "🧾 Fee Memo & Receipt" },
            { id: "efiling_v4", label: "🛡️ e-Filing 3.0 & Tribunals" },
            { id: "caveats_munshi", label: "📜 Caveats, Sec-12 & Munshi" },
            { id: "bench_mode", label: "⚖️ Bench / Judge Mode" },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className="shrink-0 rounded-xl px-3.5 py-2 text-xs font-bold transition"
              style={{
                backgroundColor:
                  activeTab === tab.id ? "var(--saas-accent)" : "var(--saas-surface-alt)",
                color: activeTab === tab.id ? "#0b0a09" : "var(--saas-muted)",
                border: "1px solid var(--saas-border)",
              }}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </header>

      <main className="mx-auto max-w-7xl overflow-x-hidden px-3 py-5 sm:px-6 sm:py-8">
        {/* ================= TAB 1: COURT DIARY, ROZNAMA & CASES ================= */}
        {activeTab === "cases" && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
              {[
                { label: "Active Chamber Matters", value: cases.length },
                { label: "Today / Upcoming Hearings", value: `${todaysCount} / ${upcomingCount}` },
                {
                  label: "Professional Fees Received",
                  value: `₹${feeStats.received.toLocaleString("en-IN")}`,
                },
                {
                  label: "Pending Fee Balance",
                  value: `₹${feeStats.pending.toLocaleString("en-IN")}`,
                },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="rounded-2xl p-5"
                  style={{
                    backgroundColor: "var(--saas-surface)",
                    border: "1px solid var(--saas-border)",
                  }}
                >
                  <p className="text-xs" style={{ color: "var(--saas-muted)" }}>
                    {stat.label}
                  </p>
                  <p
                    className="mt-1.5 text-2xl font-extrabold"
                    style={{ color: "var(--saas-accent)" }}
                  >
                    {stat.value}
                  </p>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <input
                  id="case-search"
                  name="case_search"
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Search CNR / case no., client, court..."
                  className="min-w-[240px] rounded-xl px-3.5 py-2 text-xs focus:outline-none sm:w-64"
                  style={{
                    backgroundColor: "var(--saas-surface)",
                    border: "1px solid var(--saas-border)",
                  }}
                />
                <select
                  value={filterArea}
                  onChange={(e) => setFilterArea(e.target.value)}
                  className="rounded-xl px-3 py-2 text-xs"
                  style={{
                    backgroundColor: "var(--saas-surface)",
                    border: "1px solid var(--saas-border)",
                  }}
                >
                  {PRACTICE_AREAS.map((area) => (
                    <option key={area} value={area}>
                      {area}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => setOnlyToday((v) => !v)}
                  className="rounded-xl px-3 py-2 text-xs font-bold"
                  style={{
                    backgroundColor: onlyToday
                      ? "var(--saas-accent)"
                      : "var(--saas-surface)",
                    color: onlyToday ? "#0b0a09" : "var(--saas-muted)",
                    border: "1px solid var(--saas-border)",
                  }}
                >
                  Today&apos;s Cause List ({todaysCount})
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="rounded-xl px-3.5 py-2.5 text-xs font-semibold"
                  style={{
                    backgroundColor: "var(--saas-surface)",
                    border: "1px solid var(--saas-border)",
                  }}
                >
                  🖨 Print Cause List
                </button>
                <button
                  type="button"
                  onClick={() => setShowAddCase((v) => !v)}
                  className="chamber-gold-btn rounded-xl px-4 py-2.5 text-xs font-bold"
                >
                  {showAddCase ? "Close Form" : "+ Add New Case / Matter"}
                </button>
              </div>
            </div>

            {showAddCase && (
              <form
                onSubmit={handleCreateCase}
                className="grid gap-4 rounded-2xl p-6 md:grid-cols-3"
                style={{
                  backgroundColor: "var(--saas-surface)",
                  border: "1px solid var(--saas-accent)",
                }}
              >
                <input
                  required
                  placeholder="Case / 16-Digit CNR No. (e.g. W.P.(C) 4120/2026)"
                  value={caseForm.case_number}
                  onChange={(e) =>
                    setCaseForm({ ...caseForm, case_number: e.target.value })
                  }
                  className="rounded-xl px-3.5 py-2.5 text-xs"
                  style={{
                    backgroundColor: "var(--saas-surface-alt)",
                    border: "1px solid var(--saas-border)",
                  }}
                />
                <input
                  required
                  placeholder="Case Title (e.g. Verma vs. State / Union of India)"
                  value={caseForm.case_title}
                  onChange={(e) =>
                    setCaseForm({ ...caseForm, case_title: e.target.value })
                  }
                  className="rounded-xl px-3.5 py-2.5 text-xs md:col-span-2"
                  style={{
                    backgroundColor: "var(--saas-surface-alt)",
                    border: "1px solid var(--saas-border)",
                  }}
                />
                <select
                  value={caseForm.court_name}
                  onChange={(e) =>
                    setCaseForm({ ...caseForm, court_name: e.target.value })
                  }
                  className="rounded-xl px-3.5 py-2.5 text-xs"
                  style={{
                    backgroundColor: "var(--saas-surface-alt)",
                    border: "1px solid var(--saas-border)",
                  }}
                >
                  {availableCourts.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
                <select
                  value={caseForm.practice_area}
                  onChange={(e) =>
                    setCaseForm({ ...caseForm, practice_area: e.target.value })
                  }
                  className="rounded-xl px-3.5 py-2.5 text-xs"
                  style={{
                    backgroundColor: "var(--saas-surface-alt)",
                    border: "1px solid var(--saas-border)",
                  }}
                >
                  {PRACTICE_AREAS.filter((a) => a !== "All").map((a) => (
                    <option key={a} value={a}>
                      {a}
                    </option>
                  ))}
                </select>
                <select
                  value={caseForm.stage}
                  onChange={(e) =>
                    setCaseForm({ ...caseForm, stage: e.target.value })
                  }
                  className="rounded-xl px-3.5 py-2.5 text-xs"
                  style={{
                    backgroundColor: "var(--saas-surface-alt)",
                    border: "1px solid var(--saas-border)",
                  }}
                >
                  {CASE_STAGES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
                <input
                  placeholder="Client Name"
                  value={caseForm.client_name}
                  onChange={(e) =>
                    setCaseForm({ ...caseForm, client_name: e.target.value })
                  }
                  className="rounded-xl px-3.5 py-2.5 text-xs"
                  style={{
                    backgroundColor: "var(--saas-surface-alt)",
                    border: "1px solid var(--saas-border)",
                  }}
                />
                <input
                  placeholder="Client WhatsApp (10 digits)"
                  value={caseForm.client_phone}
                  onChange={(e) =>
                    setCaseForm({ ...caseForm, client_phone: e.target.value })
                  }
                  className="rounded-xl px-3.5 py-2.5 text-xs"
                  style={{
                    backgroundColor: "var(--saas-surface-alt)",
                    border: "1px solid var(--saas-border)",
                  }}
                />
                <input
                  type="date"
                  value={caseForm.next_hearing_date}
                  onChange={(e) =>
                    setCaseForm({ ...caseForm, next_hearing_date: e.target.value })
                  }
                  className="rounded-xl px-3.5 py-2.5 text-xs"
                  style={{
                    backgroundColor: "var(--saas-surface-alt)",
                    border: "1px solid var(--saas-border)",
                  }}
                />
                <input
                  placeholder="Opposing Party / Counsel"
                  value={caseForm.opposing_party}
                  onChange={(e) =>
                    setCaseForm({ ...caseForm, opposing_party: e.target.value })
                  }
                  className="rounded-xl px-3.5 py-2.5 text-xs"
                  style={{
                    backgroundColor: "var(--saas-surface-alt)",
                    border: "1px solid var(--saas-border)",
                  }}
                />
                <input
                  placeholder="Hon'ble Judge / Coram Name"
                  value={caseForm.judge_name}
                  onChange={(e) =>
                    setCaseForm({ ...caseForm, judge_name: e.target.value })
                  }
                  className="rounded-xl px-3.5 py-2.5 text-xs"
                  style={{
                    backgroundColor: "var(--saas-surface-alt)",
                    border: "1px solid var(--saas-border)",
                  }}
                />
                <input
                  type="number"
                  min={0}
                  placeholder="Fee Agreed (₹)"
                  value={caseForm.fee_agreed}
                  onChange={(e) =>
                    setCaseForm({ ...caseForm, fee_agreed: e.target.value })
                  }
                  className="rounded-xl px-3.5 py-2.5 text-xs"
                  style={{
                    backgroundColor: "var(--saas-surface-alt)",
                    border: "1px solid var(--saas-border)",
                  }}
                />
                <input
                  type="number"
                  min={0}
                  placeholder="Fee Received (₹)"
                  value={caseForm.fee_received}
                  onChange={(e) =>
                    setCaseForm({ ...caseForm, fee_received: e.target.value })
                  }
                  className="rounded-xl px-3.5 py-2.5 text-xs"
                  style={{
                    backgroundColor: "var(--saas-surface-alt)",
                    border: "1px solid var(--saas-border)",
                  }}
                />
                <textarea
                  rows={2}
                  placeholder="Initial matter notes or pending documents..."
                  value={caseForm.notes}
                  onChange={(e) =>
                    setCaseForm({ ...caseForm, notes: e.target.value })
                  }
                  className="rounded-xl px-3.5 py-2.5 text-xs md:col-span-3"
                  style={{
                    backgroundColor: "var(--saas-surface-alt)",
                    border: "1px solid var(--saas-border)",
                  }}
                />
                <div className="md:col-span-3">
                  <button
                    type="submit"
                    disabled={caseBusy}
                    className="rounded-xl px-6 py-2.5 text-xs font-bold text-slate-950"
                    style={{ backgroundColor: "var(--saas-accent)" }}
                  >
                    {caseBusy ? "Saving Matter..." : "Save to Court Diary"}
                  </button>
                </div>
              </form>
            )}

            {filteredCases.length === 0 ? (
              <div
                className="rounded-2xl p-10 text-center"
                style={{
                  backgroundColor: "var(--saas-surface)",
                  border: "1px dashed var(--saas-border)",
                }}
              >
                <p className="text-sm font-semibold">No matching cases in your Court Diary.</p>
                <p className="mt-1 text-xs" style={{ color: "var(--saas-muted)" }}>
                  Add a case to track hearings, Roznama proceedings, ₹ fees, and WhatsApp client updates.
                </p>
              </div>
            ) : (
              <div className="grid gap-4 lg:grid-cols-2">
                {filteredCases.map((c) => {
                  const isToday = c.next_hearing_date === todayStr;
                  const isRozOpen = openRoznamaCaseId === c.id;
                  const rozEntries = roznamaMap[c.id] || [];
                  return (
                    <div
                      key={c.id}
                      className="rounded-2xl p-5"
                      style={{
                        backgroundColor: "var(--saas-surface)",
                        border: isToday
                          ? "2px solid var(--saas-accent)"
                          : "1px solid var(--saas-border)",
                      }}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span
                              className="rounded px-2 py-0.5 font-mono text-[11px] font-bold text-slate-950"
                              style={{ backgroundColor: "var(--saas-accent)" }}
                            >
                              {c.case_number}
                            </span>
                            <span
                              className="rounded px-2 py-0.5 text-[11px]"
                              style={{
                                backgroundColor: "var(--saas-surface-alt)",
                                border: "1px solid var(--saas-border)",
                              }}
                            >
                              {c.practice_area}
                            </span>
                            {isToday && (
                              <span className="rounded bg-rose-500/20 px-2 py-0.5 text-[11px] font-bold text-rose-300">
                                HEARING TODAY
                              </span>
                            )}
                          </div>
                          <h3 className="mt-2 text-base font-bold">{c.case_title}</h3>
                          <p className="text-xs" style={{ color: "var(--saas-muted)" }}>
                            {c.court_name}
                            {c.judge_name ? ` · Hon'ble ${c.judge_name}` : ""}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleDeleteCase(c.id)}
                          className="text-xs text-rose-400 hover:underline"
                        >
                          Delete
                        </button>
                      </div>

                      <div className="mt-4 grid gap-2 text-xs sm:grid-cols-2">
                        <div>
                          <span style={{ color: "var(--saas-muted)" }}>Client: </span>
                          <span className="font-semibold">{c.client_name || "—"}</span>
                        </div>
                        <div>
                          <span style={{ color: "var(--saas-muted)" }}>Opposing: </span>
                          <span>{c.opposing_party || "—"}</span>
                        </div>
                        <div>
                          <span style={{ color: "var(--saas-muted)" }}>Fees: </span>
                          <span>
                            ₹{c.fee_received.toLocaleString("en-IN")} / ₹
                            {c.fee_agreed.toLocaleString("en-IN")}
                          </span>
                          {c.fee_pending > 0 && (
                            <span className="ml-1.5 font-semibold text-amber-400">
                              (Due: ₹{c.fee_pending.toLocaleString("en-IN")})
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-1.5">
                          <span style={{ color: "var(--saas-muted)" }}>Next Date:</span>
                          <input
                            type="date"
                            value={c.next_hearing_date || ""}
                            onChange={(e) =>
                              handleUpdateCase(c.id, {
                                next_hearing_date: e.target.value,
                              })
                            }
                            className="rounded px-2 py-0.5 text-xs"
                            style={{
                              backgroundColor: "var(--saas-surface-alt)",
                              border: "1px solid var(--saas-border)",
                            }}
                          />
                        </div>
                      </div>

                      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 pt-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <select
                            value={c.stage}
                            onChange={(e) =>
                              handleUpdateCase(c.id, { stage: e.target.value })
                            }
                            className="rounded-lg px-2 py-1.5 text-xs font-medium"
                            style={{
                              backgroundColor: "var(--saas-surface-alt)",
                              border: "1px solid var(--saas-border)",
                            }}
                          >
                            {CASE_STAGES.map((st) => (
                              <option key={st} value={st}>
                                {st}
                              </option>
                            ))}
                          </select>
                          <button
                            type="button"
                            onClick={() => toggleRoznama(c.id)}
                            className="rounded-lg px-2.5 py-1.5 text-xs font-semibold"
                            style={{
                              backgroundColor: isRozOpen
                                ? "var(--saas-accent)"
                                : "var(--saas-surface-alt)",
                              color: isRozOpen ? "#0b0a09" : "var(--saas-text)",
                              border: "1px solid var(--saas-border)",
                            }}
                          >
                            {isRozOpen ? "Hide Roznama" : "Roznama Log"}
                          </button>
                          <a
                            href={
                              activeJurisdiction?.portals?.case_status ||
                              "https://services.ecourts.gov.in/ecourtindia_v6/"
                            }
                            target="_blank"
                            rel="noopener noreferrer"
                            className="rounded-lg px-2.5 py-1.5 text-xs font-medium"
                            style={{
                              backgroundColor: "var(--saas-surface-alt)",
                              border: "1px solid var(--saas-border)",
                            }}
                          >
                            eCourts ↗
                          </a>
                        </div>

                        <a
                          href={buildWhatsAppUrl(c)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="rounded-lg bg-emerald-500/20 px-3 py-1.5 text-xs font-semibold text-emerald-300"
                        >
                          WhatsApp Client →
                        </a>
                      </div>

                      {isRozOpen && (
                        <div
                          className="mt-4 space-y-3 rounded-xl p-4"
                          style={{
                            backgroundColor: "var(--saas-surface-alt)",
                            border: "1px solid var(--saas-border)",
                          }}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <p
                              className="text-xs font-bold uppercase"
                              style={{ color: "var(--saas-accent)" }}
                            >
                              Roznama &amp; Courtroom Order History
                            </p>
                            {rozEntries.length > 0 && (
                              <button
                                type="button"
                                onClick={() => {
                                  const txt =
                                    `ROZNAMA / ORDER HISTORY\nCase: ${c.case_title} (${c.case_number})\nCourt: ${c.court_name}\n\n` +
                                    rozEntries
                                      .map(
                                        (r) =>
                                          `Date: ${r.hearing_date} | Bench: ${r.coram_bench || "Court"}\nProceedings: ${r.proceedings}\nNext Date: ${r.next_date || "—"}\n`
                                      )
                                      .join("\n");
                                  downloadAsWordDoc(`Roznama_${c.case_number}`, "Roznama", txt);
                                }}
                                className="rounded px-2.5 py-1 text-[10px] font-bold text-slate-950"
                                style={{ backgroundColor: "var(--saas-accent)" }}
                              >
                                Download Roznama .DOC
                              </button>
                            )}
                          </div>
                          <form
                            onSubmit={(e) => handleAddRoznama(e, c.id)}
                            className="grid gap-2 sm:grid-cols-2"
                          >
                            <input
                              type="date"
                              required
                              value={roznamaForm.hearing_date}
                              onChange={(e) =>
                                setRoznamaForm({
                                  ...roznamaForm,
                                  hearing_date: e.target.value,
                                })
                              }
                              className="rounded-lg px-2.5 py-1.5 text-xs"
                              style={{
                                backgroundColor: "var(--saas-surface)",
                                border: "1px solid var(--saas-border)",
                              }}
                            />
                            <input
                              placeholder="Hon'ble Coram / Courtroom No."
                              value={roznamaForm.coram_bench}
                              onChange={(e) =>
                                setRoznamaForm({
                                  ...roznamaForm,
                                  coram_bench: e.target.value,
                                })
                              }
                              className="rounded-lg px-2.5 py-1.5 text-xs"
                              style={{
                                backgroundColor: "var(--saas-surface)",
                                border: "1px solid var(--saas-border)",
                              }}
                            />
                            <input
                              required
                              placeholder="Order / Proceedings summary..."
                              value={roznamaForm.proceedings}
                              onChange={(e) =>
                                setRoznamaForm({
                                  ...roznamaForm,
                                  proceedings: e.target.value,
                                })
                              }
                              className="rounded-lg px-2.5 py-1.5 text-xs sm:col-span-2"
                              style={{
                                backgroundColor: "var(--saas-surface)",
                                border: "1px solid var(--saas-border)",
                              }}
                            />
                            <input
                              type="date"
                              value={roznamaForm.next_date}
                              onChange={(e) =>
                                setRoznamaForm({
                                  ...roznamaForm,
                                  next_date: e.target.value,
                                })
                              }
                              className="rounded-lg px-2.5 py-1.5 text-xs"
                              style={{
                                backgroundColor: "var(--saas-surface)",
                                border: "1px solid var(--saas-border)",
                              }}
                            />
                            <button
                              type="submit"
                              className="rounded-lg px-3 py-1.5 text-xs font-bold text-slate-950"
                              style={{ backgroundColor: "var(--saas-accent)" }}
                            >
                              + Log Roznama Entry
                            </button>
                          </form>

                          {rozEntries.length === 0 ? (
                            <p className="text-[11px]" style={{ color: "var(--saas-muted)" }}>
                              No Roznama entries logged yet.
                            </p>
                          ) : (
                            <div className="space-y-2">
                              {rozEntries.map((r) => (
                                <div
                                  key={r.id}
                                  className="rounded-lg p-2.5 text-xs"
                                  style={{ backgroundColor: "var(--saas-surface)" }}
                                >
                                  <div className="flex justify-between font-mono text-[11px]">
                                    <strong style={{ color: "var(--saas-accent)" }}>
                                      {r.hearing_date}
                                    </strong>
                                    <span style={{ color: "var(--saas-muted)" }}>
                                      {r.coram_bench || "Court"}
                                    </span>
                                  </div>
                                  <p className="mt-1">{r.proceedings}</p>
                                  {r.next_date && (
                                    <p className="mt-1 text-[11px] text-emerald-300">
                                      Next Date Fixed: {r.next_date}
                                    </p>
                                  )}
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ================= TAB: CLIENTS & AUTO-FILL FORMS ================= */}
        {activeTab === "clients_templates" && (
          <ClientsAndTemplatesTab
            apiUrl={API_URL}
            token={token}
            cases={cases}
            jurisdiction={activeJurisdiction}
            selectedCourt={selectedCourt}
            advocateName={user?.full_name}
          />
        )}

        {/* ================= TAB: MOBILE CAMERA SCANNER & CONVERTER ================= */}
        {activeTab === "scanner" && (
          <ScannerConverterTab apiUrl={API_URL} token={token} />
        )}

        {/* ================= TAB 2: LIVE COURT HUB & RULES ================= */}
        {activeTab === "court_hub" && (
          <CourtHubTab
            apiUrl={API_URL}
            token={token}
            jurisdiction={activeJurisdiction}
            selectedCourt={selectedCourt}
          />
        )}

        {/* ================= TAB 3: UNIVERSAL DRAFTER & COURT FORMS ================= */}
        {activeTab === "drafter" && (
          <div className="grid gap-6 lg:grid-cols-12">
            <div
              className="space-y-4 rounded-2xl p-6 lg:col-span-5"
              style={{
                backgroundColor: "var(--saas-surface)",
                border: "1px solid var(--saas-border)",
              }}
            >
              <div
                className="flex rounded-xl p-1 text-xs font-bold"
                style={{ backgroundColor: "var(--saas-surface-alt)" }}
              >
                <button
                  type="button"
                  onClick={() => setDrafterSubMode("ai")}
                  className="flex-1 rounded-lg py-2"
                  style={{
                    backgroundColor:
                      drafterSubMode === "ai" ? "var(--saas-accent)" : "transparent",
                    color: drafterSubMode === "ai" ? "#0b0a09" : "var(--saas-muted)",
                  }}
                >
                  AI Pleading &amp; Notice Drafter
                </button>
                <button
                  type="button"
                  onClick={() => setDrafterSubMode("forms")}
                  className="flex-1 rounded-lg py-2"
                  style={{
                    backgroundColor:
                      drafterSubMode === "forms" ? "var(--saas-accent)" : "transparent",
                    color: drafterSubMode === "forms" ? "#0b0a09" : "var(--saas-muted)",
                  }}
                >
                  Instant Court Forms
                </button>
              </div>

              {drafterSubMode === "ai" ? (
                <form onSubmit={handleGenerateDraft} className="space-y-3">
                  <select
                    value={draftForm.document_type}
                    onChange={(e) =>
                      setDraftForm({ ...draftForm, document_type: e.target.value })
                    }
                    className="w-full rounded-xl px-3.5 py-2.5 text-xs"
                    style={{
                      backgroundColor: "var(--saas-surface-alt)",
                      border: "1px solid var(--saas-border)",
                    }}
                  >
                    {DOCUMENT_TYPES.map((dt) => (
                      <option key={dt} value={dt}>
                        {dt}
                      </option>
                    ))}
                  </select>
                  <div className="grid gap-2 sm:grid-cols-2">
                    <select
                      aria-label="Draft Language"
                      value={draftForm.language}
                      onChange={(e) =>
                        setDraftForm({ ...draftForm, language: e.target.value })
                      }
                      className="rounded-xl px-3 py-2 text-xs font-semibold"
                      style={{
                        backgroundColor: "var(--saas-surface-alt)",
                        border: "1px solid var(--saas-accent)",
                      }}
                    >
                      {DRAFT_LANGUAGES.map((lang) => (
                        <option key={lang} value={lang}>
                          Language: {lang}
                        </option>
                      ))}
                    </select>
                    <input
                      value={draftForm.court_name}
                      onChange={(e) =>
                        setDraftForm({ ...draftForm, court_name: e.target.value })
                      }
                      className="rounded-xl px-3 py-2 text-xs"
                      style={{
                        backgroundColor: "var(--saas-surface-alt)",
                        border: "1px solid var(--saas-border)",
                      }}
                    />
                  </div>
                  <div className="grid gap-2 sm:grid-cols-2">
                    <input
                      required
                      placeholder="Petitioner / Complainant"
                      value={draftForm.petitioner}
                      onChange={(e) =>
                        setDraftForm({ ...draftForm, petitioner: e.target.value })
                      }
                      className="rounded-xl px-3 py-2 text-xs"
                      style={{
                        backgroundColor: "var(--saas-surface-alt)",
                        border: "1px solid var(--saas-border)",
                      }}
                    />
                    <input
                      required
                      placeholder="Respondent / Accused"
                      value={draftForm.respondent}
                      onChange={(e) =>
                        setDraftForm({ ...draftForm, respondent: e.target.value })
                      }
                      className="rounded-xl px-3 py-2 text-xs"
                      style={{
                        backgroundColor: "var(--saas-surface-alt)",
                        border: "1px solid var(--saas-border)",
                      }}
                    />
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold" style={{ color: "var(--saas-muted)" }}>
                      Facts &amp; Grounds (Type or Dictate in EN / हिन्दी / मराठी)
                    </span>
                    <VoiceMicButton
                      onTranscript={(chunk) =>
                        setDraftForm((p) => ({
                          ...p,
                          facts: p.facts ? `${p.facts} ${chunk}` : chunk,
                        }))
                      }
                    />
                  </div>
                  <textarea
                    rows={5}
                    required
                    placeholder="Key facts, dates, amounts, FIR/agreement details..."
                    value={draftForm.facts}
                    onChange={(e) =>
                      setDraftForm({ ...draftForm, facts: e.target.value })
                    }
                    className="w-full rounded-xl px-3.5 py-2.5 text-xs"
                    style={{
                      backgroundColor: "var(--saas-surface-alt)",
                      border: "1px solid var(--saas-border)",
                    }}
                  />
                  <input
                    placeholder="Specific Relief / Prayer Sought (optional)"
                    value={draftForm.relief_sought}
                    onChange={(e) =>
                      setDraftForm({ ...draftForm, relief_sought: e.target.value })
                    }
                    className="w-full rounded-xl px-3.5 py-2 text-xs"
                    style={{
                      backgroundColor: "var(--saas-surface-alt)",
                      border: "1px solid var(--saas-border)",
                    }}
                  />
                  <button
                    type="submit"
                    disabled={draftLoading}
                    className="w-full rounded-xl py-3 text-xs font-bold text-slate-950"
                    style={{ backgroundColor: "var(--saas-accent)" }}
                  >
                    {draftLoading ? "Drafting..." : "Generate Court-Ready Draft"}
                  </button>
                </form>
              ) : (
                <form onSubmit={handleGenerateChamberForm} className="space-y-3">
                  <select
                    value={chamberForm.form_type}
                    onChange={(e) =>
                      setChamberForm({ ...chamberForm, form_type: e.target.value })
                    }
                    className="w-full rounded-xl px-3.5 py-2.5 text-xs"
                    style={{
                      backgroundColor: "var(--saas-surface-alt)",
                      border: "1px solid var(--saas-border)",
                    }}
                  >
                    {CHAMBER_FORMS.map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.label}
                      </option>
                    ))}
                  </select>
                  <input
                    placeholder="Court Heading"
                    value={chamberForm.court_name}
                    onChange={(e) =>
                      setChamberForm({ ...chamberForm, court_name: e.target.value })
                    }
                    className="w-full rounded-xl px-3 py-2 text-xs"
                    style={{
                      backgroundColor: "var(--saas-surface-alt)",
                      border: "1px solid var(--saas-border)",
                    }}
                  />
                  <div className="grid gap-2 sm:grid-cols-2">
                    <input
                      placeholder="Case Number"
                      value={chamberForm.case_number}
                      onChange={(e) =>
                        setChamberForm({ ...chamberForm, case_number: e.target.value })
                      }
                      className="rounded-xl px-3 py-2 text-xs"
                      style={{
                        backgroundColor: "var(--saas-surface-alt)",
                        border: "1px solid var(--saas-border)",
                      }}
                    />
                    <input
                      placeholder="Bar Enrollment No."
                      value={chamberForm.enrollment_no}
                      onChange={(e) =>
                        setChamberForm({ ...chamberForm, enrollment_no: e.target.value })
                      }
                      className="rounded-xl px-3 py-2 text-xs"
                      style={{
                        backgroundColor: "var(--saas-surface-alt)",
                        border: "1px solid var(--saas-border)",
                      }}
                    />
                    <input
                      placeholder="Petitioner / Plaintiff"
                      value={chamberForm.petitioner}
                      onChange={(e) =>
                        setChamberForm({ ...chamberForm, petitioner: e.target.value })
                      }
                      className="rounded-xl px-3 py-2 text-xs"
                      style={{
                        backgroundColor: "var(--saas-surface-alt)",
                        border: "1px solid var(--saas-border)",
                      }}
                    />
                    <input
                      placeholder="Respondent / Accused"
                      value={chamberForm.respondent}
                      onChange={(e) =>
                        setChamberForm({ ...chamberForm, respondent: e.target.value })
                      }
                      className="rounded-xl px-3 py-2 text-xs"
                      style={{
                        backgroundColor: "var(--saas-surface-alt)",
                        border: "1px solid var(--saas-border)",
                      }}
                    />
                    <input
                      placeholder="Client / Deponent Full Name"
                      value={chamberForm.client_name}
                      onChange={(e) =>
                        setChamberForm({ ...chamberForm, client_name: e.target.value })
                      }
                      className="rounded-xl px-3 py-2 text-xs"
                      style={{
                        backgroundColor: "var(--saas-surface-alt)",
                        border: "1px solid var(--saas-border)",
                      }}
                    />
                    <input
                      placeholder="Advocate Name"
                      value={chamberForm.advocate_name}
                      onChange={(e) =>
                        setChamberForm({ ...chamberForm, advocate_name: e.target.value })
                      }
                      className="rounded-xl px-3 py-2 text-xs"
                      style={{
                        backgroundColor: "var(--saas-surface-alt)",
                        border: "1px solid var(--saas-border)",
                      }}
                    />
                  </div>
                  {chamberForm.form_type === "bsa_63" && (
                    <input
                      placeholder="Device Make / Model / IMEI / Serial No."
                      value={chamberForm.device_details}
                      onChange={(e) =>
                        setChamberForm({ ...chamberForm, device_details: e.target.value })
                      }
                      className="w-full rounded-xl px-3 py-2 text-xs"
                      style={{
                        backgroundColor: "var(--saas-surface-alt)",
                        border: "1px solid var(--saas-border)",
                      }}
                    />
                  )}
                  <button
                    type="submit"
                    disabled={draftLoading}
                    className="w-full rounded-xl py-3 text-xs font-bold text-slate-950"
                    style={{ backgroundColor: "var(--saas-accent)" }}
                  >
                    Generate Instant Court Form (.DOC Ready)
                  </button>
                </form>
              )}

              {draftError && <p className="text-xs text-rose-400">{draftError}</p>}
            </div>

            <div
              className="flex flex-col rounded-2xl p-6 lg:col-span-7"
              style={{
                backgroundColor: "var(--saas-surface)",
                border: "1px solid var(--saas-border)",
              }}
            >
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-bold">Editable Draft Preview</h3>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={!draftOutput}
                    onClick={() =>
                      downloadAsWordDoc(
                        drafterSubMode === "ai"
                          ? draftForm.document_type
                          : chamberForm.form_type,
                        "VakilPulse Draft",
                        draftOutput
                      )
                    }
                    className="rounded-lg px-3 py-1.5 text-xs font-bold text-slate-950 disabled:opacity-40"
                    style={{ backgroundColor: "var(--saas-accent)" }}
                  >
                    Download MS Word (.doc)
                  </button>
                  <button
                    type="button"
                    disabled={!draftOutput}
                    onClick={() => window.print()}
                    className="rounded-lg px-3 py-1.5 text-xs font-semibold disabled:opacity-40"
                    style={{
                      backgroundColor: "var(--saas-surface-alt)",
                      border: "1px solid var(--saas-border)",
                    }}
                  >
                    Print / PDF
                  </button>
                  <button
                    type="button"
                    disabled={!draftOutput}
                    onClick={() => {
                      navigator.clipboard?.writeText(draftOutput);
                      setCopiedDraft(true);
                      setTimeout(() => setCopiedDraft(false), 2000);
                    }}
                    className="rounded-lg px-3 py-1.5 text-xs font-semibold disabled:opacity-40"
                    style={{
                      backgroundColor: "var(--saas-surface-alt)",
                      border: "1px solid var(--saas-border)",
                    }}
                  >
                    {copiedDraft ? "Copied!" : "Copy"}
                  </button>
                </div>
              </div>

              <textarea
                rows={19}
                value={draftOutput}
                onChange={(e) => setDraftOutput(e.target.value)}
                placeholder="Your court-ready pleading, Vakalatnama, Affidavit, or BSA Section 63 certificate will appear here..."
                className="flex-1 rounded-xl p-4 font-serif text-sm leading-relaxed focus:outline-none"
                style={{
                  backgroundColor: "var(--saas-surface-alt)",
                  border: "1px solid var(--saas-border)",
                }}
              />

              <div
                className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg px-3 py-2 text-[11px]"
                style={{
                  backgroundColor: "var(--saas-surface-alt)",
                  color: "var(--saas-muted)",
                }}
              >
                <span>
                  ⚠ Always verify case citations &amp; statutory text before filing in Court.
                </span>
                <a
                  href="https://indiankanoon.org/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-bold underline"
                  style={{ color: "var(--saas-accent)" }}
                >
                  Verify on Indian Kanoon ↗
                </a>
              </div>
            </div>
          </div>
        )}

        {/* ================= TAB 4: REAL PDF / FIR / NOTICE ANALYZER ================= */}
        {activeTab === "analyzer" && (
          <div className="grid gap-6 lg:grid-cols-12">
            <form
              onSubmit={handleAnalyzeSubmit}
              className="space-y-4 rounded-2xl p-6 lg:col-span-6"
              style={{
                backgroundColor: "var(--saas-surface)",
                border: "1px solid var(--saas-border)",
              }}
            >
              <div>
                <h2 className="saas-heading text-xl font-bold">
                  Real PDF, FIR, Notice &amp; Agreement Analyzer
                </h2>
                <p className="mt-1 text-xs" style={{ color: "var(--saas-muted)" }}>
                  Upload any text-based <strong>.PDF</strong> or <strong>.TXT</strong> file (FIR, Court Order, Legal Notice, Agreement) or paste text below.
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                {ANALYZER_MODES.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setAnalyzerMode(m.id)}
                    className="rounded-lg px-3 py-1.5 text-xs font-semibold"
                    style={{
                      backgroundColor:
                        analyzerMode === m.id
                          ? "var(--saas-accent)"
                          : "var(--saas-surface-alt)",
                      color: analyzerMode === m.id ? "#0b0a09" : "var(--saas-muted)",
                      border: "1px solid var(--saas-border)",
                    }}
                  >
                    {m.label}
                  </button>
                ))}
              </div>

              <div
                className="rounded-xl p-4"
                style={{
                  backgroundColor: "var(--saas-surface-alt)",
                  border: "1px dashed var(--saas-accent)",
                }}
              >
                <label className="mb-1.5 block text-xs font-bold">
                  Upload Real PDF or Text Document (.pdf / .txt)
                </label>
                <input
                  type="file"
                  accept=".pdf,.txt,.md"
                  onChange={(e) => setUploadedFile(e.target.files?.[0] || null)}
                  className="text-xs"
                />
                {uploadedFile && (
                  <div className="mt-2 flex items-center justify-between text-xs text-emerald-300">
                    <span>Selected: {uploadedFile.name}</span>
                    <button
                      type="button"
                      onClick={() => setUploadedFile(null)}
                      className="text-rose-400 underline"
                    >
                      Clear
                    </button>
                  </div>
                )}
              </div>

              <textarea
                rows={7}
                value={analyzerInput}
                onChange={(e) => setAnalyzerInput(e.target.value)}
                placeholder="Or paste FIR, opposing notice, witness statement, or contract clause directly..."
                className="w-full rounded-xl p-4 text-xs leading-relaxed"
                style={{
                  backgroundColor: "var(--saas-surface-alt)",
                  border: "1px solid var(--saas-border)",
                }}
              />

              <button
                type="submit"
                disabled={analyzerLoading}
                className="w-full rounded-xl py-3 text-xs font-bold text-slate-950 disabled:opacity-50"
                style={{ backgroundColor: "var(--saas-accent)" }}
              >
                {analyzerLoading ? "Extracting & Analyzing..." : "Run Legal Audit & Find Loopholes"}
              </button>

              {analyzerError && <p className="text-xs text-rose-400">{analyzerError}</p>}
            </form>

            <div
              className="rounded-2xl p-6 lg:col-span-6"
              style={{
                backgroundColor: "var(--saas-surface)",
                border: "1px solid var(--saas-border)",
              }}
            >
              <h3 className="text-sm font-bold">Case Strength &amp; Legal Audit Report</h3>
              {!analysisResult ? (
                <p className="mt-4 text-xs" style={{ color: "var(--saas-muted)" }}>
                  Upload a PDF/TXT or paste text to inspect Case Strength Score (0–100), Statutory Findings, Procedural Steps, and a Draft Reply.
                </p>
              ) : (
                <div className="mt-4 space-y-4">
                  <div
                    className="flex items-center justify-between rounded-xl p-4"
                    style={{ backgroundColor: "var(--saas-surface-alt)" }}
                  >
                    <div>
                      <p className="text-[11px] uppercase" style={{ color: "var(--saas-accent)" }}>
                        Legal Assessment {analysisResult.filename ? `· ${analysisResult.filename}` : ""}
                      </p>
                      <p className="text-base font-bold">{analysisResult.verdict}</p>
                    </div>
                    <p className="text-3xl font-extrabold" style={{ color: "var(--saas-accent)" }}>
                      {analysisResult.score}/100
                    </p>
                  </div>

                  <div>
                    <p className="text-xs font-bold uppercase">Key Statutory Findings &amp; Loopholes</p>
                    <ul className="mt-2 space-y-1.5 text-xs" style={{ color: "var(--saas-muted)" }}>
                      {(analysisResult.key_findings || []).map((f, i) => (
                        <li key={i}>• {f}</li>
                      ))}
                    </ul>
                  </div>

                  <div>
                    <p className="text-xs font-bold uppercase">Recommended Courtroom Steps</p>
                    <ul className="mt-2 space-y-1.5 text-xs" style={{ color: "var(--saas-muted)" }}>
                      {(analysisResult.recommended_actions || []).map((a, i) => (
                        <li key={i}>✓ {a}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="rounded-xl p-4" style={{ backgroundColor: "var(--saas-surface-alt)" }}>
                    <div className="mb-2 flex items-center justify-between">
                      <p className="text-xs font-bold uppercase" style={{ color: "var(--saas-accent)" }}>
                        Draft Reply / Brief
                      </p>
                      <button
                        type="button"
                        onClick={() =>
                          downloadAsWordDoc(
                            "VakilPulse_Legal_Audit",
                            "Legal Audit",
                            analysisResult.deliverable || ""
                          )
                        }
                        className="rounded px-2.5 py-1 text-[11px] font-bold text-slate-950"
                        style={{ backgroundColor: "var(--saas-accent)" }}
                      >
                        Download .DOC
                      </button>
                    </div>
                    <div className="whitespace-pre-wrap text-xs leading-relaxed">
                      {analysisResult.deliverable}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ================= TAB 5: VERIFIED OLD <-> NEW LAWS ================= */}
        {activeTab === "statutes" && <StatutesTab apiUrl={API_URL} token={token} />}

        {/* ================= TAB 6: LIMITATION & STATE COURT FEES ================= */}
        {activeTab === "calculators" && (
          <CalculatorsTab apiUrl={API_URL} jurisdiction={activeJurisdiction} />
        )}

        {/* ================= TAB 7: FEE MEMO & RECEIPT ================= */}
        {activeTab === "billing" && (
          <BillingAndResearchTab
            advocateName={user?.full_name}
            jurisdiction={activeJurisdiction}
          />
        )}

        {/* ================= TABS 10-12: VAKILPULSE v4.5 SUPERPOWERS ================= */}
        {(activeTab === "efiling_v4" ||
          activeTab === "caveats_munshi" ||
          activeTab === "bench_mode") && (
          <ChamberV4Tools
            activeTab={activeTab}
            token={token}
            user={user}
            selectedCourt={selectedCourt}
            cases={cases}
          />
        )}
      </main>
    </div>
  );
}
