"use client";

import { useCallback, useEffect, useState } from "react";
import { downloadAsWordDoc } from "./docExport";

const PLACEHOLDERS = [
  "{{CLIENT_NAME}}",
  "{{CLIENT_ADDRESS}}",
  "{{CLIENT_PHONE}}",
  "{{OPPOSING_PARTY}}",
  "{{CASE_NUMBER}}",
  "{{COURT_NAME}}",
  "{{JUDGE_NAME}}",
  "{{HEARING_DATE}}",
  "{{AMOUNT}}",
  "{{ADVOCATE_NAME}}",
  "{{DATE}}",
];

function fillTemplateText(body, values) {
  let out = body || "";
  const map = {
    "{{CLIENT_NAME}}": values.client_name || "[Client Name]",
    "{{CLIENT_ADDRESS}}": values.client_address || "[Client Address]",
    "{{CLIENT_PHONE}}": values.client_phone || "[Client Mobile]",
    "{{OPPOSING_PARTY}}": values.opposing_party || "[Opposing Party]",
    "{{CASE_NUMBER}}": values.case_number || "[Case Number]",
    "{{COURT_NAME}}": values.court_name || "[Court Name]",
    "{{JUDGE_NAME}}": values.judge_name || "[Hon'ble Judge / Coram]",
    "{{HEARING_DATE}}": values.hearing_date || "[Hearing Date]",
    "{{AMOUNT}}": values.amount || "[Amount]",
    "{{ADVOCATE_NAME}}": values.advocate_name || "[Advocate Name]",
    "{{DATE}}": new Date().toLocaleDateString("en-IN"),
  };
  for (const [k, v] of Object.entries(map)) {
    out = out.split(k).join(v);
  }
  return out;
}

export default function ClientsAndTemplatesTab({
  apiUrl,
  token,
  cases = [],
  jurisdiction,
  selectedCourt,
  advocateName,
}) {
  const [subTab, setSubTab] = useState("autofill"); // "autofill" | "clients" | "manage_templates"

  // Clients state
  const [clients, setClients] = useState([]);
  const [clientSearch, setClientSearch] = useState("");
  const [clientForm, setClientForm] = useState({
    full_name: "",
    father_spouse_name: "",
    age: "",
    phone: "",
    email: "",
    address: "",
    notes: "",
  });

  // Templates state
  const [templates, setTemplates] = useState([]);
  const [selectedTplId, setSelectedTplId] = useState(null);
  const [newTpl, setNewTpl] = useState({
    title: "",
    category: "Legal Notice",
    body: "",
  });

  // Quick Auto-Fill Form state
  const [fillValues, setFillValues] = useState({
    client_name: "",
    client_address: "",
    client_phone: "",
    opposing_party: "",
    case_number: "",
    court_name: selectedCourt || jurisdiction?.formal_heading || "",
    judge_name: "",
    hearing_date: "",
    amount: "",
    advocate_name: advocateName || "Adv. [Your Name]",
  });
  const [batchItems, setBatchItems] = useState([]);
  const [copied, setCopied] = useState(false);

  const loadData = useCallback(async () => {
    if (!token) return;
    try {
      const [cRes, tRes] = await Promise.all([
        fetch(`${apiUrl}/api/clients`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
        fetch(`${apiUrl}/api/templates`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
      ]);
      if (cRes.ok) {
        const cd = await cRes.json();
        setClients(cd.clients || []);
      }
      if (tRes.ok) {
        const td = await tRes.json();
        const list = td.templates || [];
        setTemplates(list);
        if (list.length > 0) {
          setSelectedTplId((prev) => prev || list[0].id);
        }
      }
    } catch {
      // Ignore
    }
  }, [apiUrl, token]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    setFillValues((prev) => ({
      ...prev,
      court_name: selectedCourt || jurisdiction?.formal_heading || prev.court_name,
      advocate_name: advocateName || prev.advocate_name,
    }));
  }, [selectedCourt, jurisdiction, advocateName]);

  async function handleAddClient(e) {
    e.preventDefault();
    const res = await fetch(`${apiUrl}/api/clients`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(clientForm),
    });
    if (res.ok) {
      setClientForm({
        full_name: "",
        father_spouse_name: "",
        age: "",
        phone: "",
        email: "",
        address: "",
        notes: "",
      });
      await loadData();
    }
  }

  async function handleDeleteClient(id) {
    const res = await fetch(`${apiUrl}/api/clients/${id}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) await loadData();
  }

  async function handleSaveTemplate(e) {
    e.preventDefault();
    const res = await fetch(`${apiUrl}/api/templates`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(newTpl),
    });
    if (res.ok) {
      const created = await res.json();
      setNewTpl({ title: "", category: "Legal Notice", body: "" });
      await loadData();
      setSelectedTplId(created.id);
      setSubTab("autofill");
    }
  }

  async function handleDeleteTemplate(id) {
    const res = await fetch(`${apiUrl}/api/templates/${id}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) {
      if (selectedTplId === id) setSelectedTplId(null);
      await loadData();
    }
  }

  function applyClientToForm(client) {
    setFillValues((prev) => ({
      ...prev,
      client_name: client.full_name,
      client_address: client.address || prev.client_address,
      client_phone: client.phone || prev.client_phone,
    }));
    setSubTab("autofill");
  }

  function applyCaseToForm(c) {
    setFillValues((prev) => ({
      ...prev,
      client_name: c.client_name || prev.client_name,
      client_phone: c.client_phone || prev.client_phone,
      opposing_party: c.opposing_party || prev.opposing_party,
      case_number: c.case_number || prev.case_number,
      court_name: c.court_name || prev.court_name,
      judge_name: c.judge_name || prev.judge_name,
      hearing_date: c.next_hearing_date || prev.hearing_date,
    }));
  }

  const activeTemplate =
    templates.find((t) => t.id === Number(selectedTplId)) || templates[0] || null;
  const renderedPreview = activeTemplate
    ? fillTemplateText(activeTemplate.body, fillValues)
    : "";

  function handleAddToBatch() {
    if (!activeTemplate || !fillValues.client_name.trim()) return;
    setBatchItems((prev) => [
      ...prev,
      {
        id: Date.now(),
        client_name: fillValues.client_name,
        case_number: fillValues.case_number || "Matter",
        template_title: activeTemplate.title,
        text: renderedPreview,
      },
    ]);
    setFillValues((prev) => ({
      ...prev,
      client_name: "",
      client_address: "",
      client_phone: "",
      opposing_party: "",
      case_number: "",
      amount: "",
    }));
  }

  function handleDownloadAllBatch() {
    if (batchItems.length === 0) return;
    const combined = batchItems
      .map(
        (item, idx) =>
          `==================== DOCUMENT ${idx + 1}: ${item.client_name} (${item.case_number}) ====================\n\n${item.text}`
      )
      .join("\n\n\n");
    downloadAsWordDoc(
      `Batch_${batchItems.length}_Clients_${activeTemplate?.category || "Legal"}`,
      "Batch Legal Documents",
      combined
    );
  }

  const filteredClients = clients.filter((c) => {
    const q = clientSearch.trim().toLowerCase();
    return (
      !q ||
      c.full_name.toLowerCase().includes(q) ||
      c.phone.toLowerCase().includes(q) ||
      c.address.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6">
      {/* Sub-Navigation */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          className="flex flex-wrap gap-1 rounded-xl p-1 text-xs font-bold"
          style={{
            backgroundColor: "var(--saas-surface)",
            border: "1px solid var(--saas-border)",
          }}
        >
          {[
            { id: "autofill", label: "⚡ Quick Auto-Fill & Batch Forms" },
            { id: "clients", label: `👥 Client Master Register (${clients.length})` },
            { id: "manage_templates", label: `📂 Manage Templates (${templates.length})` },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setSubTab(t.id)}
              className="rounded-lg px-3.5 py-2 transition"
              style={{
                backgroundColor: subTab === t.id ? "var(--saas-accent)" : "transparent",
                color: subTab === t.id ? "#090806" : "var(--saas-muted)",
              }}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* ===== SUB-TAB 1: QUICK AUTO-FILL & MULTI-CLIENT BATCH ENGINE ===== */}
      {subTab === "autofill" && (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="chamber-card space-y-4 rounded-2xl p-6 lg:col-span-5">
            <div>
              <span
                className="text-xs font-bold uppercase tracking-wider"
                style={{ color: "var(--saas-accent)" }}
              >
                Zero-Wait Form Engine
              </span>
              <h2 className="saas-heading mt-1 text-xl font-bold">
                Reusable Template Auto-Fill
              </h2>
              <p className="mt-1 text-xs" style={{ color: "var(--saas-muted)" }}>
                Same matter for multiple clients? Select a template, auto-fill from a saved Client/Case or type details once, and export `.DOC` instantly.
              </p>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold">
                1. Choose Chamber Template
              </label>
              <select
                value={selectedTplId || ""}
                onChange={(e) => setSelectedTplId(Number(e.target.value))}
                className="w-full rounded-xl px-3.5 py-2.5 text-xs font-semibold"
                style={{
                  backgroundColor: "var(--saas-surface-alt)",
                  border: "1px solid var(--saas-accent)",
                }}
              >
                {templates.map((t) => (
                  <option key={t.id} value={t.id}>
                    [{t.category}] {t.title}
                  </option>
                ))}
              </select>
            </div>

            {/* 1-Click Auto-Fill Pickers */}
            <div className="grid gap-2 sm:grid-cols-2">
              <select
                defaultValue=""
                onChange={(e) => {
                  const found = clients.find((c) => c.id === Number(e.target.value));
                  if (found) applyClientToForm(found);
                }}
                className="rounded-xl px-3 py-2 text-xs"
                style={{
                  backgroundColor: "var(--saas-surface-alt)",
                  border: "1px solid var(--saas-border)",
                }}
              >
                <option value="">↳ Auto-fill from Client...</option>
                {clients.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.full_name} ({c.phone || "No phone"})
                  </option>
                ))}
              </select>

              <select
                defaultValue=""
                onChange={(e) => {
                  const found = cases.find((c) => c.id === Number(e.target.value));
                  if (found) applyCaseToForm(found);
                }}
                className="rounded-xl px-3 py-2 text-xs"
                style={{
                  backgroundColor: "var(--saas-surface-alt)",
                  border: "1px solid var(--saas-border)",
                }}
              >
                <option value="">↳ Auto-fill from Case...</option>
                {cases.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.case_number} — {c.case_title}
                  </option>
                ))}
              </select>
            </div>

            {/* Structured Easy-to-Fill Fields */}
            <div className="grid gap-2.5 sm:grid-cols-2">
              <input
                placeholder="Client Full Name *"
                value={fillValues.client_name}
                onChange={(e) =>
                  setFillValues({ ...fillValues, client_name: e.target.value })
                }
                className="rounded-xl px-3 py-2 text-xs"
                style={{
                  backgroundColor: "var(--saas-surface-alt)",
                  border: "1px solid var(--saas-border)",
                }}
              />
              <input
                placeholder="Client Mobile / WhatsApp"
                value={fillValues.client_phone}
                onChange={(e) =>
                  setFillValues({ ...fillValues, client_phone: e.target.value })
                }
                className="rounded-xl px-3 py-2 text-xs"
                style={{
                  backgroundColor: "var(--saas-surface-alt)",
                  border: "1px solid var(--saas-border)",
                }}
              />
              <input
                placeholder="Client Full Address"
                value={fillValues.client_address}
                onChange={(e) =>
                  setFillValues({ ...fillValues, client_address: e.target.value })
                }
                className="rounded-xl px-3 py-2 text-xs sm:col-span-2"
                style={{
                  backgroundColor: "var(--saas-surface-alt)",
                  border: "1px solid var(--saas-border)",
                }}
              />
              <input
                placeholder="Opposing Party / Respondent"
                value={fillValues.opposing_party}
                onChange={(e) =>
                  setFillValues({ ...fillValues, opposing_party: e.target.value })
                }
                className="rounded-xl px-3 py-2 text-xs"
                style={{
                  backgroundColor: "var(--saas-surface-alt)",
                  border: "1px solid var(--saas-border)",
                }}
              />
              <input
                placeholder="Case / CNR Number"
                value={fillValues.case_number}
                onChange={(e) =>
                  setFillValues({ ...fillValues, case_number: e.target.value })
                }
                className="rounded-xl px-3 py-2 text-xs"
                style={{
                  backgroundColor: "var(--saas-surface-alt)",
                  border: "1px solid var(--saas-border)",
                }}
              />
              <input
                placeholder="Court Name"
                value={fillValues.court_name}
                onChange={(e) =>
                  setFillValues({ ...fillValues, court_name: e.target.value })
                }
                className="rounded-xl px-3 py-2 text-xs"
                style={{
                  backgroundColor: "var(--saas-surface-alt)",
                  border: "1px solid var(--saas-border)",
                }}
              />
              <input
                placeholder="Hon'ble Judge / Coram Name"
                value={fillValues.judge_name}
                onChange={(e) =>
                  setFillValues({ ...fillValues, judge_name: e.target.value })
                }
                className="rounded-xl px-3 py-2 text-xs"
                style={{
                  backgroundColor: "var(--saas-surface-alt)",
                  border: "1px solid var(--saas-border)",
                }}
              />
              <input
                type="date"
                title="Hearing Date"
                value={fillValues.hearing_date}
                onChange={(e) =>
                  setFillValues({ ...fillValues, hearing_date: e.target.value })
                }
                className="rounded-xl px-3 py-2 text-xs"
                style={{
                  backgroundColor: "var(--saas-surface-alt)",
                  border: "1px solid var(--saas-border)",
                }}
              />
              <input
                placeholder="Claim / Cheque Amount (₹)"
                value={fillValues.amount}
                onChange={(e) =>
                  setFillValues({ ...fillValues, amount: e.target.value })
                }
                className="rounded-xl px-3 py-2 text-xs"
                style={{
                  backgroundColor: "var(--saas-surface-alt)",
                  border: "1px solid var(--saas-border)",
                }}
              />
            </div>

            <div className="flex flex-wrap gap-2 pt-1">
              <button
                type="button"
                onClick={handleAddToBatch}
                disabled={!fillValues.client_name.trim()}
                className="chamber-gold-btn flex-1 rounded-xl py-2.5 text-xs font-bold disabled:opacity-40"
              >
                + Add Client to Today&apos;s Batch ({batchItems.length})
              </button>
            </div>

            {batchItems.length > 0 && (
              <div
                className="space-y-2 rounded-xl p-3.5"
                style={{
                  backgroundColor: "var(--saas-surface-alt)",
                  border: "1px solid var(--saas-accent)",
                }}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold" style={{ color: "var(--saas-accent)" }}>
                    Batch Queue ({batchItems.length} Clients Ready)
                  </span>
                  <button
                    type="button"
                    onClick={handleDownloadAllBatch}
                    className="rounded-lg bg-emerald-500/20 px-3 py-1 text-[11px] font-bold text-emerald-300"
                  >
                    Download All ({batchItems.length}) in 1 .DOC →
                  </button>
                </div>
                <ul className="space-y-1 text-xs">
                  {batchItems.map((b) => (
                    <li key={b.id} className="flex items-center justify-between">
                      <span>
                        • {b.client_name} ({b.case_number})
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setBatchItems((p) => p.filter((x) => x.id !== b.id))
                        }
                        className="text-[11px] text-rose-400"
                      >
                        Remove
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          {/* Instant Live Merged Preview */}
          <div className="chamber-card flex flex-col rounded-2xl p-6 lg:col-span-7">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold">
                Instant Live Document Preview (0-Second Fill)
              </h3>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={!renderedPreview}
                  onClick={() =>
                    downloadAsWordDoc(
                      `${activeTemplate?.title || "Document"}_${fillValues.client_name || "Client"}`,
                      activeTemplate?.title || "Document",
                      renderedPreview
                    )
                  }
                  className="chamber-gold-btn rounded-lg px-3 py-1.5 text-xs font-bold disabled:opacity-40"
                >
                  Download MS Word (.doc)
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
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(renderedPreview);
                    setCopied(true);
                    setTimeout(() => setCopied(false), 2000);
                  }}
                  className="rounded-lg px-3 py-1.5 text-xs font-semibold"
                  style={{
                    backgroundColor: "var(--saas-surface-alt)",
                    border: "1px solid var(--saas-border)",
                  }}
                >
                  {copied ? "Copied!" : "Copy"}
                </button>
              </div>
            </div>

            <pre
              className="max-w-full flex-1 overflow-auto whitespace-pre-wrap break-words rounded-xl p-3.5 font-serif text-xs leading-relaxed sm:p-5 sm:text-sm"
              style={{
                backgroundColor: "var(--saas-surface-alt)",
                border: "1px solid var(--saas-border)",
              }}
            >
              {renderedPreview || "Select a template on the left to preview."}
            </pre>
          </div>
        </div>
      )}

      {/* ===== SUB-TAB 2: MANUAL CLIENT MASTER REGISTER ===== */}
      {subTab === "clients" && (
        <div className="grid gap-6 lg:grid-cols-12">
          <form
            onSubmit={handleAddClient}
            className="chamber-card space-y-3 rounded-2xl p-6 lg:col-span-5"
          >
            <h2 className="saas-heading text-xl font-bold">
              Add New Client Record (Manual)
            </h2>
            <p className="text-xs" style={{ color: "var(--saas-muted)" }}>
              Store walk-in or retained clients once and auto-fill their details into any Case, Notice, Vakalatnama, or Template.
            </p>
            <input
              required
              placeholder="Client Full Name *"
              value={clientForm.full_name}
              onChange={(e) =>
                setClientForm({ ...clientForm, full_name: e.target.value })
              }
              className="w-full rounded-xl px-3.5 py-2.5 text-xs"
              style={{
                backgroundColor: "var(--saas-surface-alt)",
                border: "1px solid var(--saas-border)",
              }}
            />
            <div className="grid gap-2 sm:grid-cols-2">
              <input
                placeholder="Father's / Spouse's Name"
                value={clientForm.father_spouse_name}
                onChange={(e) =>
                  setClientForm({ ...clientForm, father_spouse_name: e.target.value })
                }
                className="rounded-xl px-3 py-2 text-xs"
                style={{
                  backgroundColor: "var(--saas-surface-alt)",
                  border: "1px solid var(--saas-border)",
                }}
              />
              <input
                placeholder="Age (e.g. 38 yrs)"
                value={clientForm.age}
                onChange={(e) =>
                  setClientForm({ ...clientForm, age: e.target.value })
                }
                className="rounded-xl px-3 py-2 text-xs"
                style={{
                  backgroundColor: "var(--saas-surface-alt)",
                  border: "1px solid var(--saas-border)",
                }}
              />
              <input
                placeholder="Mobile / WhatsApp"
                value={clientForm.phone}
                onChange={(e) =>
                  setClientForm({ ...clientForm, phone: e.target.value })
                }
                className="rounded-xl px-3 py-2 text-xs"
                style={{
                  backgroundColor: "var(--saas-surface-alt)",
                  border: "1px solid var(--saas-border)",
                }}
              />
              <input
                type="email"
                placeholder="Email (optional)"
                value={clientForm.email}
                onChange={(e) =>
                  setClientForm({ ...clientForm, email: e.target.value })
                }
                className="rounded-xl px-3 py-2 text-xs"
                style={{
                  backgroundColor: "var(--saas-surface-alt)",
                  border: "1px solid var(--saas-border)",
                }}
              />
            </div>
            <textarea
              rows={2}
              placeholder="Full Residential / Business Address"
              value={clientForm.address}
              onChange={(e) =>
                setClientForm({ ...clientForm, address: e.target.value })
              }
              className="w-full rounded-xl px-3.5 py-2 text-xs"
              style={{
                backgroundColor: "var(--saas-surface-alt)",
                border: "1px solid var(--saas-border)",
              }}
            />
            <textarea
              rows={2}
              placeholder="Private Chamber Notes (ID ref, consultation summary...)"
              value={clientForm.notes}
              onChange={(e) =>
                setClientForm({ ...clientForm, notes: e.target.value })
              }
              className="w-full rounded-xl px-3.5 py-2 text-xs"
              style={{
                backgroundColor: "var(--saas-surface-alt)",
                border: "1px solid var(--saas-border)",
              }}
            />
            <button
              type="submit"
              className="chamber-gold-btn w-full rounded-xl py-2.5 text-xs font-bold"
            >
              + Save Client to Master Register
            </button>
          </form>

          <div className="chamber-card space-y-4 rounded-2xl p-6 lg:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <input
                placeholder="Search clients by name, phone, address..."
                value={clientSearch}
                onChange={(e) => setClientSearch(e.target.value)}
                className="flex-1 rounded-xl px-3.5 py-2 text-xs"
                style={{
                  backgroundColor: "var(--saas-surface-alt)",
                  border: "1px solid var(--saas-border)",
                }}
              />
              <button
                type="button"
                onClick={() => window.print()}
                className="rounded-lg px-3 py-2 text-xs font-semibold"
                style={{
                  backgroundColor: "var(--saas-surface-alt)",
                  border: "1px solid var(--saas-border)",
                }}
              >
                Print Register
              </button>
            </div>

            {filteredClients.length === 0 ? (
              <p className="text-xs" style={{ color: "var(--saas-muted)" }}>
                No clients saved yet. Add your first client on the left.
              </p>
            ) : (
              <div className="space-y-3">
                {filteredClients.map((c) => (
                  <div
                    key={c.id}
                    className="rounded-xl p-4 text-xs"
                    style={{
                      backgroundColor: "var(--saas-surface-alt)",
                      border: "1px solid var(--saas-border)",
                    }}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-bold">{c.full_name}</p>
                        {c.father_spouse_name && (
                          <p style={{ color: "var(--saas-muted)" }}>
                            S/o / D/o / W/o: {c.father_spouse_name}{" "}
                            {c.age ? `· Age: ${c.age}` : ""}
                          </p>
                        )}
                      </div>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => applyClientToForm(c)}
                          className="rounded-lg px-2.5 py-1 text-[11px] font-bold text-slate-950"
                          style={{ backgroundColor: "var(--saas-accent)" }}
                        >
                          Use in Template →
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteClient(c.id)}
                          className="text-[11px] text-rose-400"
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                    <p className="mt-2">
                      📞 {c.phone || "—"} {c.email ? `· ✉ ${c.email}` : ""}
                    </p>
                    {c.address && (
                      <p className="mt-1" style={{ color: "var(--saas-muted)" }}>
                        📍 {c.address}
                      </p>
                    )}
                    {c.notes && (
                      <p className="mt-1 italic" style={{ color: "var(--saas-muted)" }}>
                        Note: {c.notes}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ===== SUB-TAB 3: CREATE / MANAGE REUSABLE TEMPLATES ===== */}
      {subTab === "manage_templates" && (
        <div className="grid gap-6 lg:grid-cols-12">
          <form
            onSubmit={handleSaveTemplate}
            className="chamber-card space-y-3 rounded-2xl p-6 lg:col-span-6"
          >
            <h2 className="saas-heading text-xl font-bold">
              Create New Reusable Chamber Template
            </h2>
            <p className="text-xs" style={{ color: "var(--saas-muted)" }}>
              Click any placeholder chip below to insert dynamic fields that auto-fill for every new client:
            </p>
            <div className="flex flex-wrap gap-1.5">
              {PLACEHOLDERS.map((ph) => (
                <button
                  key={ph}
                  type="button"
                  onClick={() =>
                    setNewTpl((p) => ({ ...p, body: `${p.body} ${ph}` }))
                  }
                  className="rounded px-2 py-0.5 font-mono text-[10px] font-bold"
                  style={{
                    backgroundColor: "var(--saas-surface-alt)",
                    border: "1px solid var(--saas-border)",
                    color: "var(--saas-accent)",
                  }}
                >
                  {ph}
                </button>
              ))}
            </div>
            <input
              required
              placeholder="Template Title (e.g. HDFC Bank Sec 138 Notice Format)"
              value={newTpl.title}
              onChange={(e) => setNewTpl({ ...newTpl, title: e.target.value })}
              className="w-full rounded-xl px-3.5 py-2 text-xs"
              style={{
                backgroundColor: "var(--saas-surface-alt)",
                border: "1px solid var(--saas-border)",
              }}
            />
            <input
              placeholder="Category (e.g. NI Act 138, Bail, RERA, Civil)"
              value={newTpl.category}
              onChange={(e) => setNewTpl({ ...newTpl, category: e.target.value })}
              className="w-full rounded-xl px-3.5 py-2 text-xs"
              style={{
                backgroundColor: "var(--saas-surface-alt)",
                border: "1px solid var(--saas-border)",
              }}
            />
            <textarea
              rows={9}
              required
              placeholder="Paste your standard court-approved format using {{CLIENT_NAME}}, {{COURT_NAME}}, {{JUDGE_NAME}}, {{CASE_NUMBER}}, {{HEARING_DATE}}..."
              value={newTpl.body}
              onChange={(e) => setNewTpl({ ...newTpl, body: e.target.value })}
              className="w-full rounded-xl p-3.5 font-serif text-xs leading-relaxed"
              style={{
                backgroundColor: "var(--saas-surface-alt)",
                border: "1px solid var(--saas-border)",
              }}
            />
            <button
              type="submit"
              className="chamber-gold-btn w-full rounded-xl py-2.5 text-xs font-bold"
            >
              Save Reusable Template
            </button>
          </form>

          <div className="chamber-card space-y-3 rounded-2xl p-6 lg:col-span-6">
            <h3 className="text-sm font-bold">Saved Chamber Templates</h3>
            {templates.map((t) => (
              <div
                key={t.id}
                className="rounded-xl p-4 text-xs"
                style={{
                  backgroundColor: "var(--saas-surface-alt)",
                  border: "1px solid var(--saas-border)",
                }}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span
                      className="text-[10px] font-bold uppercase"
                      style={{ color: "var(--saas-accent)" }}
                    >
                      {t.category}
                    </span>
                    <p className="text-sm font-bold">{t.title}</p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedTplId(t.id);
                        setSubTab("autofill");
                      }}
                      className="rounded px-2.5 py-1 text-[11px] font-bold text-slate-950"
                      style={{ backgroundColor: "var(--saas-accent)" }}
                    >
                      Fill →
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteTemplate(t.id)}
                      className="text-[11px] text-rose-400"
                    >
                      Delete
                    </button>
                  </div>
                </div>
                <p className="mt-2 line-clamp-3 font-mono text-[11px]" style={{ color: "var(--saas-muted)" }}>
                  {t.body}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
