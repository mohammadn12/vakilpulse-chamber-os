"use client";

import { useState } from "react";
import Link from "next/link";

const BRAND_NAME = "VakilPulse";
const WORKFLOW_TABS = [
  {
    "id": "draft",
    "label": "Drafting",
    "headline": "From Idea to Writ in Minutes",
    "description": "Leverage AI to transform client facts into court\u2011ready documents with built\u2011in compliance checks.",
    "samplePrompt": "Create a Section 138 cheque bounce notice for a client in Mumbai, referencing recent Supreme Court precedents."
  },
  {
    "id": "research",
    "label": "Research",
    "headline": "Strategic Case Intelligence",
    "description": "Dive deep into statutes, judgments, and procedural nuances specific to Indian law.",
    "samplePrompt": "Summarize key holdings from the last five Bombay High Court rulings on Section 498A defenses."
  },
  {
    "id": "track",
    "label": "Tracking",
    "headline": "Live Matter Management",
    "description": "Monitor filing dates, hearing schedules, and task progress across all active dossiers.",
    "samplePrompt": "Generate a status report for all open RERA cases in my chamber, highlighting upcoming hearings."
  }
];
const SIMULATOR = {
  "title": "Draft Speed Calculator",
  "subtitle": "See how many minutes you save per document",
  "slider_label": "Average words per draft",
  "slider_min": 500,
  "slider_max": 5000,
  "slider_default": 1500,
  "slider_unit": "words",
  "hours_per_item": 0.75,
  "value_per_hour": 150,
  "metric_1_label": "Time saved",
  "metric_2_label": "Cost saved",
  "metric_3_label": "Drafts per day",
  "cta_text": "Run Simulation"
};

export default function NicheShowcase() {
  const [activeId, setActiveId] = useState(WORKFLOW_TABS[0]?.id || "step-1");
  const [volume, setVolume] = useState(SIMULATOR.slider_default || 100);

  const activeTab =
    WORKFLOW_TABS.find((t) => t.id === activeId) || WORKFLOW_TABS[0];

  const hoursSaved = Math.round(volume * (SIMULATOR.hours_per_item || 0.35));
  const monthlyValue = Math.round(hoursSaved * (SIMULATOR.value_per_hour || 60));
  const annualLift = monthlyValue * 12;

  return (
    <section
      className="px-6 py-20"
      style={{ borderTop: "1px solid var(--saas-border)" }}
    >
      <div className="mx-auto max-w-6xl space-y-10">
        {/* Interactive ROI / Impact Simulator */}
        <div
          className="rounded-3xl p-8 sm:p-10 shadow-xl"
          style={{
            backgroundColor: "var(--saas-surface)",
            border: "1px solid var(--saas-border)",
          }}
        >
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <span
                className="text-xs font-bold uppercase tracking-wider"
                style={{ color: "var(--saas-accent)" }}
              >
                Live Interactive Simulator
              </span>
              <h2 className="saas-heading mt-1 text-2xl font-bold sm:text-3xl">
                {SIMULATOR.title}
              </h2>
              <p className="mt-1 text-sm" style={{ color: "var(--saas-muted)" }}>
                {SIMULATOR.subtitle}
              </p>
            </div>
            <Link
              href="/dashboard"
              className="rounded-xl px-5 py-2.5 text-xs font-bold text-white transition hover:opacity-90"
              style={{
                background:
                  "linear-gradient(135deg, var(--saas-accent), var(--saas-accent-2))",
              }}
            >
              {SIMULATOR.cta_text || `Open ${BRAND_NAME}`} →
            </Link>
          </div>

          <div className="mt-8 grid gap-8 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-5">
              <div className="flex items-center justify-between text-sm font-semibold">
                <label htmlFor="sim-slider">{SIMULATOR.slider_label}</label>
                <span
                  className="rounded-lg px-3 py-1 font-mono text-xs font-bold text-white"
                  style={{ backgroundColor: "var(--saas-accent)" }}
                >
                  {volume} {SIMULATOR.slider_unit}
                </span>
              </div>
              <input
                id="sim-slider"
                type="range"
                min={SIMULATOR.slider_min}
                max={SIMULATOR.slider_max}
                value={volume}
                onChange={(e) => setVolume(Number(e.target.value))}
                className="mt-4 h-2 w-full cursor-pointer appearance-none rounded-lg"
                style={{ backgroundColor: "var(--saas-surface-alt)" }}
              />
              <div
                className="mt-2 flex justify-between text-xs"
                style={{ color: "var(--saas-muted)" }}
              >
                <span>{SIMULATOR.slider_min}</span>
                <span>{SIMULATOR.slider_max} {SIMULATOR.slider_unit}</span>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-3 lg:col-span-7">
              <div
                className="rounded-2xl p-5"
                style={{
                  backgroundColor: "var(--saas-surface-alt)",
                  border: "1px solid var(--saas-border)",
                }}
              >
                <p className="text-xs" style={{ color: "var(--saas-muted)" }}>
                  {SIMULATOR.metric_1_label}
                </p>
                <p
                  className="mt-2 text-3xl font-extrabold"
                  style={{ color: "var(--saas-accent)" }}
                >
                  {hoursSaved}h
                </p>
              </div>
              <div
                className="rounded-2xl p-5"
                style={{
                  backgroundColor: "var(--saas-surface-alt)",
                  border: "1px solid var(--saas-border)",
                }}
              >
                <p className="text-xs" style={{ color: "var(--saas-muted)" }}>
                  {SIMULATOR.metric_2_label}
                </p>
                <p className="mt-2 text-3xl font-extrabold">
                  ${monthlyValue.toLocaleString()}
                </p>
              </div>
              <div
                className="rounded-2xl p-5"
                style={{
                  backgroundColor: "var(--saas-surface-alt)",
                  border: "1px solid var(--saas-border)",
                }}
              >
                <p className="text-xs" style={{ color: "var(--saas-muted)" }}>
                  {SIMULATOR.metric_3_label}
                </p>
                <p
                  className="mt-2 text-3xl font-extrabold"
                  style={{ color: "var(--saas-accent-2)" }}
                >
                  ${annualLift.toLocaleString()}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Interactive Workflow Tabs */}
        {activeTab && (
          <div
            className="rounded-3xl p-8"
            style={{
              backgroundColor: "var(--saas-surface)",
              border: "1px solid var(--saas-border)",
            }}
          >
            <div className="flex flex-wrap gap-2">
              {WORKFLOW_TABS.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveId(tab.id)}
                  className="rounded-xl px-4 py-2 text-xs font-semibold transition"
                  style={{
                    backgroundColor:
                      tab.id === activeTab.id
                        ? "var(--saas-accent)"
                        : "var(--saas-surface-alt)",
                    color: tab.id === activeTab.id ? "#ffffff" : "var(--saas-muted)",
                    border: "1px solid var(--saas-border)",
                  }}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="mt-6 grid gap-6 md:grid-cols-2">
              <div>
                <h3 className="saas-heading text-xl font-bold">{activeTab.headline}</h3>
                <p
                  className="mt-2 text-sm leading-relaxed"
                  style={{ color: "var(--saas-muted)" }}
                >
                  {activeTab.description}
                </p>
              </div>
              <div
                className="rounded-2xl p-5"
                style={{
                  backgroundColor: "var(--saas-surface-alt)",
                  border: "1px solid var(--saas-border)",
                }}
              >
                <p
                  className="text-[11px] font-bold uppercase tracking-wider"
                  style={{ color: "var(--saas-accent)" }}
                >
                  Sample {BRAND_NAME} AI Prompt
                </p>
                <p className="mt-2 font-mono text-xs leading-relaxed">
                  &ldquo;{activeTab.samplePrompt}&rdquo;
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
