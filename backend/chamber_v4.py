"""
VakilPulse v4.5 — All-India Chamber & Bench Superpowers Engine
100% Deterministic Zero-AI Utilities + Judicial Bench Mode Prompt Builders:
1. e-Filing 3.0 PDF Pre-Scrutiny & Registry Defect Checker (pypdf)
2. Daily / Supplementary Cause-List PDF Auto-Matcher (pypdf)
3. Section 12 Limitation Act (Certified Copy Exclusion) Calculator
4. All-India Specialized Tribunals Directory (NCLT, NCLAT, DRT, RERA, NCDRC, CAT, ITAT)
5. Judicial Officer / Law Clerk Bench Mode Prompt Builder
"""

from __future__ import annotations

import io
import re
from datetime import date, timedelta
from typing import Any, Dict, List, Optional

from pypdf import PdfReader, PdfWriter


# ---------------------------------------------------------------------------
# 1. e-Filing 3.0 PDF Pre-Scrutiny & Registry Defect Checker
# ---------------------------------------------------------------------------
def analyze_efiling_pdf(pdf_bytes: bytes, filename: str = "filing.pdf") -> Dict[str, Any]:
    size_bytes = len(pdf_bytes)
    size_mb = round(size_bytes / (1024 * 1024), 2)
    findings: List[Dict[str, str]] = []

    if size_bytes == 0:
        return {
            "filename": filename,
            "size_mb": 0.0,
            "page_count": 0,
            "searchable_pages": 0,
            "has_bookmarks": False,
            "readiness_score": 0,
            "verdict": "REJECTED_EMPTY_FILE",
            "findings": [{"severity": "CRITICAL", "rule": "EF-000", "issue": "Uploaded PDF is empty (0 bytes).", "fix": "Export a valid PDF before uploading."}],
        }

    try:
        reader = PdfReader(io.BytesIO(pdf_bytes))
    except Exception as exc:
        return {
            "filename": filename,
            "size_mb": size_mb,
            "page_count": 0,
            "searchable_pages": 0,
            "has_bookmarks": False,
            "readiness_score": 0,
            "verdict": "CORRUPTED_PDF",
            "findings": [{"severity": "CRITICAL", "rule": "EF-001", "issue": f"PDF cannot be parsed: {exc}", "fix": "Re-export or repair the PDF via Adobe/LibreOffice Print-to-PDF."}],
        }

    is_encrypted = bool(reader.is_encrypted)
    if is_encrypted:
        findings.append({
            "severity": "CRITICAL",
            "rule": "EF-002",
            "issue": "PDF is password-protected / encrypted — e-Filing 3.0 registries automatically reject locked PDFs.",
            "fix": "Remove password protection and save an unlocked PDF/A copy.",
        })

    page_count = len(reader.pages)
    if size_mb > 20.0:
        findings.append({
            "severity": "CRITICAL",
            "rule": "EF-003",
            "issue": f"File size is {size_mb} MB — exceeds the standard 20 MB per-part e-Filing 3.0 upload cap.",
            "fix": "Compress at 150–200 DPI grayscale or split into Volume I / Volume II parts under 20 MB each.",
        })
    elif size_mb > 15.0:
        findings.append({
            "severity": "MEDIUM",
            "rule": "EF-003",
            "issue": f"File size is {size_mb} MB — close to the 20 MB portal timeout threshold.",
            "fix": "Optimize PDF size to stay comfortably under 15 MB.",
        })

    searchable_pages = 0
    all_text_sample = ""
    if not is_encrypted:
        for idx, page in enumerate(reader.pages):
            try:
                txt = (page.extract_text() or "").strip()
            except Exception:
                txt = ""
            if len(txt) >= 25:
                searchable_pages += 1
                if idx < 5:
                    all_text_sample += " " + txt[:1000]

    ocr_ratio = round((searchable_pages / max(1, page_count)) * 100, 1)
    if page_count > 0 and ocr_ratio < 60.0:
        findings.append({
            "severity": "CRITICAL",
            "rule": "EF-004",
            "issue": f"Only {searchable_pages}/{page_count} pages ({ocr_ratio}%) contain searchable OCR text — most High Courts & SC mandate OCR-searchable PDFs.",
            "fix": "Run OCR (Adobe Acrobat / OCRmyPDF / e-Sewa Kendra scanner) so judges can search & copy text.",
        })

    # Check bookmarks / outline
    try:
        outline = reader.outline
        has_bookmarks = bool(outline and len(outline) > 0)
    except Exception:
        has_bookmarks = False

    if page_count >= 5 and not has_bookmarks:
        findings.append({
            "severity": "HIGH",
            "rule": "EF-005",
            "issue": f"Multi-page filing ({page_count} pages) has ZERO PDF Bookmarks — registries frequently raise scrutiny defects for missing bookmarks.",
            "fix": "Add clickable PDF bookmarks for Index, Synopsis, Petition/Plaint, Affidavit, Annexures (P-1, P-2...), and Vakalatnama.",
        })

    # Check standard Indian court filing sections in first 5 pages
    low_sample = all_text_sample.lower()
    missing_sections = []
    for sec_label, pat in [
        ("Index", r"\bindex\b"),
        ("Memo of Parties / Cause Title", r"(?:memo of parties|versus|\bvs\.?\b|petitioner|plaintiff)"),
        ("Prayer / Relief Clause", r"(?:\bprayer\b|most respectfully prayed|relief claimed)"),
    ]:
        if all_text_sample and not re.search(pat, low_sample):
            missing_sections.append(sec_label)
    if missing_sections:
        findings.append({
            "severity": "MEDIUM",
            "rule": "EF-006",
            "issue": f"Opening pages appear to be missing standard filing headings: {', '.join(missing_sections)}.",
            "fix": "Verify Index, Memo of Parties, Verification/Affidavit, and Prayer clauses before submitting to registry scrutiny.",
        })

    penalties = {"CRITICAL": 30, "HIGH": 16, "MEDIUM": 8}
    score = max(0, 100 - sum(penalties.get(f["severity"], 8) for f in findings))
    verdict = (
        "EFILING_3_READY"
        if score >= 85 and not any(f["severity"] == "CRITICAL" for f in findings)
        else ("SCRUTINY_OBJECTION_RISK" if score >= 55 else "LIKELY_REGISTRY_REJECTION")
    )

    return {
        "filename": filename,
        "size_mb": size_mb,
        "page_count": page_count,
        "searchable_pages": searchable_pages,
        "ocr_coverage_pct": ocr_ratio,
        "has_bookmarks": has_bookmarks,
        "is_encrypted": is_encrypted,
        "readiness_score": score,
        "verdict": verdict,
        "findings": findings,
    }


# ---------------------------------------------------------------------------
# 2. Daily / Supplementary Cause-List PDF Auto-Matcher
# ---------------------------------------------------------------------------
def match_cause_list_pdf(
    pdf_bytes: bytes,
    saved_cases: List[Dict[str, Any]],
    advocate_name: str = "",
    filename: str = "causelist.pdf",
) -> Dict[str, Any]:
    try:
        reader = PdfReader(io.BytesIO(pdf_bytes))
    except Exception as exc:
        return {"error": f"Unable to parse cause-list PDF: {exc}", "matches": []}

    matches: List[Dict[str, Any]] = []
    adv_clean = advocate_name.strip().lower()
    adv_tokens = [t for t in re.split(r"\s+", adv_clean) if len(t) >= 3 and t not in {"adv", "adv.", "mr.", "ms.", "mrs."}]

    for page_idx, page in enumerate(reader.pages, 1):
        try:
            text = page.extract_text() or ""
        except Exception:
            text = ""
        if not text.strip():
            continue

        lines = [ln.strip() for ln in text.splitlines() if ln.strip()]
        low_page = text.lower()

        # Match saved Case Numbers or Case Titles
        for c in saved_cases:
            cno = (c.get("case_number") or "").strip()
            ctitle = (c.get("case_title") or "").strip()
            matched_by = ""
            snippet = ""

            if cno and len(cno) >= 4 and cno.lower() in low_page:
                matched_by = f"Case No: {cno}"
                for ln in lines:
                    if cno.lower() in ln.lower():
                        snippet = ln[:220]
                        break
            elif ctitle:
                # Try matching first party surname (>=5 chars)
                party = re.split(r"\bvs\.?\b|\bversus\b", ctitle, flags=re.IGNORECASE)[0].strip()
                if len(party) >= 5 and party.lower() in low_page:
                    matched_by = f"Party: {party}"
                    for ln in lines:
                        if party.lower() in ln.lower():
                            snippet = ln[:220]
                            break

            if matched_by:
                matches.append({
                    "page": page_idx,
                    "match_type": matched_by,
                    "case_number": cno,
                    "case_title": ctitle,
                    "court_name": c.get("court_name", ""),
                    "snippet": snippet or text[:200],
                })

        # Also match Advocate Name directly if provided
        if adv_tokens:
            for ln in lines:
                low_ln = ln.lower()
                if all(tok in low_ln for tok in adv_tokens[:2]):
                    matches.append({
                        "page": page_idx,
                        "match_type": f"Advocate: {advocate_name.strip()}",
                        "case_number": "Detected on Cause List",
                        "case_title": ln[:120],
                        "court_name": filename,
                        "snippet": ln[:220],
                    })

    # Deduplicate by (page, snippet)
    seen = set()
    unique_matches = []
    for m in matches:
        key = (m["page"], m["snippet"][:80])
        if key not in seen:
            seen.add(key)
            unique_matches.append(m)

    return {
        "filename": filename,
        "pages_scanned": len(reader.pages),
        "saved_cases_checked": len(saved_cases),
        "matches_found": len(unique_matches),
        "matches": unique_matches[:50],
    }


# ---------------------------------------------------------------------------
# 3. Section 12 Limitation Act (Certified Copy Exclusion) Calculator
# ---------------------------------------------------------------------------
def calculate_sec12_exclusion(
    order_date: str,
    limitation_days: int,
    cc_applied_date: Optional[str] = None,
    cc_ready_date: Optional[str] = None,
) -> Dict[str, Any]:
    od = date.fromisoformat(order_date)
    base_deadline = od + timedelta(days=limitation_days)
    excluded_days = 0
    note = "No certified-copy exclusion applied (enter Applied & Ready dates to exclude time u/s 12(2) Limitation Act, 1963)."

    if cc_applied_date and cc_ready_date:
        app_d = date.fromisoformat(cc_applied_date)
        rdy_d = date.fromisoformat(cc_ready_date)
        if rdy_d >= app_d:
            # Sec 12(2): both day of application and day copy is ready are typically excluded (inclusive count)
            excluded_days = (rdy_d - app_d).days + 1
            note = f"Excluded {excluded_days} day(s) under Section 12(2) Limitation Act, 1963 (time requisite for obtaining certified copy)."

    adjusted_deadline = base_deadline + timedelta(days=excluded_days)
    days_remaining = (adjusted_deadline - date.today()).days

    if days_remaining < 0:
        urgency = "EXPIRED — Condonation of Delay Application (Sec 5) Required"
    elif days_remaining <= 7:
        urgency = "URGENT — File Immediately"
    elif days_remaining <= 20:
        urgency = "UPCOMING — Prepare Final Draft"
    else:
        urgency = "ACTIVE — Within Statutory Window"

    return {
        "order_date": od.isoformat(),
        "base_limitation_days": limitation_days,
        "base_deadline": base_deadline.isoformat(),
        "excluded_cc_days": excluded_days,
        "adjusted_last_filing_date": adjusted_deadline.isoformat(),
        "days_remaining": days_remaining,
        "urgency": urgency,
        "legal_note": note,
    }


# ---------------------------------------------------------------------------
# 4. All-India Specialized Tribunals Directory (7 National Forums)
# ---------------------------------------------------------------------------
ALL_INDIA_TRIBUNALS: List[Dict[str, Any]] = [
    {
        "id": "nclt",
        "name": "NCLT (National Company Law Tribunal)",
        "jurisdiction": "Insolvency & Bankruptcy (IBC 2016), Oppression & Mismanagement (Sec 241-242), Mergers",
        "key_timelines": "IBC Sec 7/9 CIRP: 180 days (max 330 days); Appeal to NCLAT: 30 days (+15 days condonable).",
        "efiling_url": "https://efiling.nclt.gov.in/",
        "causelist_url": "https://nclt.gov.in/all-couse-list",
        "case_status_url": "https://efiling.nclt.gov.in/caseHistoryoptional.drt",
        "filing_tip": "Mandatory NeSL Information Utility default record (Form C/D) for Financial Creditors u/s 7 IBC.",
    },
    {
        "id": "nclat",
        "name": "NCLAT (National Company Law Appellate Tribunal)",
        "jurisdiction": "Appeals from NCLT, CCI (Competition Commission), and NFRA — Principal Bench New Delhi & Chennai",
        "key_timelines": "Strict 30+15 = 45 days hard stop u/s 61 IBC (no condonation beyond 45 days — Safire Technologies).",
        "efiling_url": "https://efiling.nclat.gov.in/",
        "causelist_url": "https://nclat.nic.in/display-board/cause-list",
        "case_status_url": "https://efiling.nclat.gov.in/nclat/case_status.php",
        "filing_tip": "Apply for Certified Copy on Day 1 to claim Sec 12 Limitation Act exclusion u/s 61 IBC.",
    },
    {
        "id": "drt",
        "name": "DRT & DRAT (Debt Recovery Tribunal)",
        "jurisdiction": "SARFAESI Act Sec 17 Secularization Applications, Bank Recovery OA (>₹20 Lakh)",
        "key_timelines": "Sec 17 SARFAESI SA: Strict 45 days from possession/auction measure; DRAT Appeal: 30 days + pre-deposit (25%-50%).",
        "efiling_url": "https://drt.gov.in/",
        "causelist_url": "https://drt.gov.in/front/cause_list.php",
        "case_status_url": "https://drt.gov.in/front/case_status.php",
        "filing_tip": "Attach Sec 13(2) demand notice, Sec 13(4) possession notice, and CERSAI registration details.",
    },
    {
        "id": "rera",
        "name": "RERA / MahaRERA & State Real Estate Tribunals",
        "jurisdiction": "Delayed Possession Interest (Sec 18), Refund, Structural Defects, Builder-Buyer Disputes",
        "key_timelines": "REAT Appeal: 60 days from RERA order (Promoter must pre-deposit >=30% penalty/amount u/s 43(5)).",
        "efiling_url": "https://maharerait.maharashtra.gov.in/",
        "causelist_url": "https://maharera.maharashtra.gov.in/",
        "case_status_url": "https://maharera.maharashtra.gov.in/projects-search-result",
        "filing_tip": "Always attach registered Agreement for Sale, payment receipts ledger, and RERA Project Registration No.",
    },
    {
        "id": "consumer",
        "name": "NCDRC / State & District Consumer Commissions (e-Daakhil)",
        "jurisdiction": "Consumer Protection Act 2019 — District (<=₹50L), State (₹50L–₹2Cr), National (>₹2Cr)",
        "key_timelines": "Complaint: 2 years from cause of action; Appeal to SCDRC: 45 days; Appeal to NCDRC: 30 days (50% statutory deposit).",
        "efiling_url": "https://edaakhil.nic.in/",
        "causelist_url": "https://cms.nic.in/ncdrcusersWeb/login.do?method=caseStatus",
        "case_status_url": "https://confonet.nic.in/",
        "filing_tip": "Pecuniary jurisdiction under CPA 2019 is based on 'consideration PAID', not total compensation claimed.",
    },
    {
        "id": "cat",
        "name": "CAT (Central Administrative Tribunal)",
        "jurisdiction": "Central Government Service Matters — Promotions, Transfers, Disciplinary Enquiries, Pensions",
        "key_timelines": "Original Application (OA): 1 year from final departmental order (or 6 months after unanswered representation).",
        "efiling_url": "https://cgat.gov.in/",
        "causelist_url": "https://cgat.gov.in/#/cause-list",
        "case_status_url": "https://cgat.gov.in/#/case-status",
        "filing_tip": "Exhaust statutory departmental appeal/representation u/s 20 Administrative Tribunals Act before filing OA.",
    },
    {
        "id": "itat",
        "name": "ITAT (Income Tax Appellate Tribunal)",
        "jurisdiction": "Appeals against CIT(A) / NFAC / DRP Income Tax Assessment & Penalty Orders",
        "key_timelines": "Appeal (Form 36): 60 days from communication of CIT(A) order; Cross-Objection (Form 36A): 30 days.",
        "efiling_url": "https://itat.gov.in/",
        "causelist_url": "https://itat.gov.in/judicial/causelist",
        "case_status_url": "https://itat.gov.in/judicial/tribunalorders",
        "filing_tip": "File indexed Paper Book in duplicate at least 1 week before hearing with Rule 18 certification.",
    },
]


# ---------------------------------------------------------------------------
# 5. Judicial Officer / Law Clerk Bench Mode AI Prompt Builder
# ---------------------------------------------------------------------------
BENCH_TASKS = {
    "case_brief_summary": (
        "Act as a neutral Judicial Law Clerk (SUPACE-style). Produce a crisp, strictly impartial Bench Brief with: "
        "(1) Core Parties & Procedural Posture, (2) Chronological List of Dates, (3) Petitioner/Prosecution Submissions, "
        "(4) Respondent/Defence Submissions, (5) Applicable Statutory Provisions (BNS/BNSS/BSA + IPC/CrPC/IEA equivalents), and "
        "(6) Key Questions for Determination by the Bench. Do NOT take sides or fabricate citations."
    ),
    "issue_framing": (
        "Act as a Civil Judge / Law Clerk under Order XIV Rule 1 CPC. Draft precise, legally sound Issues of Fact and Issues of Law "
        "arising from the pleadings, indicating the Burden of Proof (Onus Probandi) under Bharatiya Sakshya Adhiniyam (BSA) for each issue."
    ),
    "bail_order_assist": (
        "Act as a Judicial Research Assistant for Bail Matters (BNSS Sec 480/482/483; old CrPC 437/438/439). "
        "Produce a structured Neutral Bail Evaluation Matrix covering: Offence Gravity & Statutory Bar, Flight Risk / Tampering Risk (Triple Test), "
        "Arnesh Kumar / Satender Kumar Antil compliance, Custody Period & Charge-sheet status, and Standard Bail Conditions checklist (if granted)."
    ),
    "interim_order_assist": (
        "Act as a Judicial Stenographer / Law Clerk. Draft a clean, formal, neutral Daily / Interim Order skeleton "
        "(Presence of Counsel, Brief Submissions Noted, Prima Facie / Balance of Convenience / Irreparable Injury framework for Order XXXIX CPC, "
        "Operative Directions, Next Date of Hearing)."
    ),
}


def build_bench_assist_messages(task: str, facts: str, court_name: str = "High Court") -> List[Dict[str, str]]:
    instruction = BENCH_TASKS.get(task) or BENCH_TASKS["case_brief_summary"]
    system = (
        f"You are VakilPulse Bench Assistant, a neutral, confidential judicial drafting & case-summarization aid for Indian Judges, "
        f"Magistrates, Tribunal Members, and Judicial Law Clerks sitting at {court_name}. "
        f"{instruction}\n"
        "Always end with: 'Note: AI-assisted bench working note — Judicial Officer must independently verify record & official law reports.'"
    )
    return [
        {"role": "system", "content": system},
        {"role": "user", "content": facts.strip()},
    ]


# ---------------------------------------------------------------------------
# 6. VakilPulse v5.0 — e-Filing 3.0 PDF Auto-Builder (Merge + Clickable Bookmarks)
# ---------------------------------------------------------------------------
def merge_efiling_pdfs(files: List[tuple[str, bytes]]) -> bytes:
    """Merge multiple PDFs in court order and attach clickable PDF bookmarks for registry scrutiny."""
    writer = PdfWriter()
    current_page = 0
    for idx, (fname, raw_bytes) in enumerate(files, 1):
        reader = PdfReader(io.BytesIO(raw_bytes))
        if reader.is_encrypted:
            raise ValueError(f"'{fname}' is password-protected. Unlock it before merging.")
        clean_title = re.sub(r"\.pdf$", "", fname, flags=re.IGNORECASE).replace("_", " ").replace("-", " ").strip()
        bookmark_label = f"{idx}. {clean_title or f'Document {idx}'}"
        for page in reader.pages:
            writer.add_page(page)
        writer.add_outline_item(bookmark_label, current_page)
        current_page += len(reader.pages)

    out = io.BytesIO()
    writer.write(out)
    return out.getvalue()


# ---------------------------------------------------------------------------
# 7. VakilPulse v5.0 — Evidence & FIR Contradiction Finder + Cross-Exam Traps
# ---------------------------------------------------------------------------
def build_contradiction_messages(doc_a_label: str, doc_a: str, doc_b_label: str, doc_b: str) -> List[Dict[str, str]]:
    system = (
        "You are an elite Indian Trial Advocate specializing in Criminal & Civil Cross-Examination under "
        "Bharatiya Sakshya Adhiniyam (BSA 2023) and Indian Evidence Act. Compare Document A and Document B strictly "
        "on the provided text. Output:\n"
        "1. **Side-by-Side Contradiction Matrix** (Dates/Timings, Locations, Amounts/Weapons, Names, Sequence of Events, Material Omissions).\n"
        "2. **Top 8 Leading Cross-Examination Trap Questions** (closed yes/no courtroom questions to confront the witness u/s 148 BSA / 145 IEA).\n"
        "3. **Legal Implication & Relevant Statutory Sections** (BNS/BNSS/BSA).\n"
        "Never fabricate facts not present in the texts."
    )
    user = f"=== DOCUMENT A ({doc_a_label}) ===\n{doc_a.strip()}\n\n=== DOCUMENT B ({doc_b_label}) ===\n{doc_b.strip()}"
    return [
        {"role": "system", "content": system},
        {"role": "user", "content": user},
    ]
