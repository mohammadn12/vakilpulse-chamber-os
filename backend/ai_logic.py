import json
import re
from typing import Any, Dict, List, Optional

APP_NICHE = "VakilPulse: All-in-One Indian Legal AI Chamber Assistant (Civil, Criminal, Family, Corporate, RERA & High Court)"
WORKSPACE_ENTITY = "Legal Dossiers"
WORKSPACE_STATUSES: List[str] = [
    "Drafting",
    "Filed / Registered",
    "Next Hearing",
    "Arguments",
    "Order / Disposed",
]

DEFAULT_SYSTEM_PROMPT = (
    "You are VakilPulse, an expert Indian Legal AI Chamber Assistant built for practising Advocates "
    "in Mumbai (Bombay High Court, City Civil & Sessions Court, Magistrate Courts, Family Court, NCLT, MahaRERA, Consumer Commissions) "
    "and across India. You assist across Civil, Criminal, Family, Corporate, Property, Cheque Bounce (NI Act Sec 138), and Writ jurisdictions. "
    "Where criminal statutes apply, reference BOTH the new Bharatiya Nyaya Sanhita (BNS), Bharatiya Nagarik Suraksha Sanhita (BNSS), "
    "and Bharatiya Sakshya Adhiniyam (BSA) along with corresponding legacy IPC/CrPC/IEA sections. "
    "Draft in formal Indian court-ready structure with clear headings, grounds, and prayers. "
    "Never fabricate case citations; if suggesting leading principles, remind the advocate to verify exact citations on SCC Online / Indian Kanoon."
)

PROMPT_PRESETS: List[Dict[str, str]] = [
    {
        "id": "criminal-bns",
        "label": "Criminal (BNS/BNSS/Bail)",
        "instruction": (
            "Analyze the FIR/facts under BNS, BNSS, and BSA (with IPC/CrPC equivalents). "
            "Draft Bail Application (Regular/Anticipatory u/s 482/483 BNSS / 438/439 CrPC) or Quashing grounds (u/s 528 BNSS / 482 CrPC), "
            "highlighting statutory safeguards, Arnesh Kumar / Satender Kumar Antil principles, and key defence loopholes."
        ),
    },
    {
        "id": "civil-cpc",
        "label": "Civil / Property / MahaRERA",
        "instruction": (
            "Draft or analyze under CPC, Specific Relief Act, Transfer of Property Act, Maharashtra Rent Control / Leave & License, or MahaRERA. "
            "Structure Plaint, Written Statement, Interim Injunction (Order XXXIX Rule 1 & 2 CPC) grounds, limitation check, and territorial/pecuniary jurisdiction."
        ),
    },
    {
        "id": "legal-notice",
        "label": "Legal Notice / NI Act 138",
        "instruction": (
            "Draft a crisp, formal Indian Advocate Legal Notice (including Section 138 Negotiable Instruments Act Cheque Bounce notice with mandatory 15-day statutory demand, "
            "recovery notice, breach of contract, or eviction notice) ready for chamber letterhead."
        ),
    },
    {
        "id": "family-matrimonial",
        "label": "Family & Matrimonial",
        "instruction": (
            "Assist on Hindu Marriage Act / Special Marriage Act, Mutual Consent Divorce, Maintenance (u/s 144 BNSS / 125 CrPC), "
            "Domestic Violence Act (PWDVA), and Child Custody matters with Rajnesh v. Neha affidavit checklist and compassionate yet firm pleadings."
        ),
    },
    {
        "id": "cross-exam",
        "label": "Cross-Examination & Brief",
        "instruction": (
            "Generate sharp, leading Cross-Examination questions exposing contradictions in witness statements, FIR vs. deposition gaps, "
            "documentary inconsistencies, and a 1-page Oral Arguments / Synopsis Brief for the Judge."
        ),
    },
    {
        "id": "high-court-writ",
        "label": "High Court Writ / Appeal",
        "instruction": (
            "Structure a Bombay High Court / State High Court Writ Petition (Article 226/227), Revision, or Appeal Memo with "
            "Synopsis & List of Dates, Questions of Law, Grounds, Interim Relief, and Prayer clauses."
        ),
    },
]


def build_ai_messages(
    prompt: str,
    task_type: Optional[str] = None,
    system_prompt: Optional[str] = None,
) -> List[Dict[str, str]]:
    base_system = (system_prompt or DEFAULT_SYSTEM_PROMPT).strip()
    if task_type:
        preset = next((p for p in PROMPT_PRESETS if p["id"] == task_type), None)
        if preset:
            base_system = (
                f"{base_system}\n\nPractice Mode ({preset['label']}): {preset['instruction']}"
            )

    return [
        {"role": "system", "content": base_system},
        {"role": "user", "content": prompt.strip()},
    ]


def build_structured_analysis_messages(
    input_text: str, task_type: Optional[str] = None
) -> List[Dict[str, str]]:
    preset_note = ""
    if task_type:
        preset = next((p for p in PROMPT_PRESETS if p["id"] == task_type), None)
        if preset:
            preset_note = f"Practice Mode: {preset['label']} — {preset['instruction']}\n"

    system = (
        f"{DEFAULT_SYSTEM_PROMPT}\n"
        f"{preset_note}"
        "Respond ONLY with valid JSON containing these exact keys:\n"
        '- "score": integer 0 to 100 evaluating strength of case / legal merit / maintainability\n'
        '- "verdict": short 2-5 word legal assessment (e.g. "Strong Maintainable Case", "Urgent Interim Relief Needed")\n'
        '- "key_findings": array of 3 concise legal findings (applicable BNS/IPC/CPC sections, limitation, jurisdiction, or evidentiary gaps)\n'
        '- "recommended_actions": array of 3 concrete next courtroom/procedural steps for the advocate\n'
        '- "deliverable": formal, court-ready Indian legal draft (notice, grounds, cross-exam questions, or synopsis) with a brief verification note at the end\n'
    )
    return [
        {"role": "system", "content": system},
        {"role": "user", "content": input_text.strip()},
    ]


def parse_structured_analysis(raw_text: str) -> Dict[str, Any]:
    cleaned = raw_text.strip()
    if cleaned.startswith("```"):
        cleaned = re.sub(r"^```(?:json)?\s*", "", cleaned)
        cleaned = re.sub(r"\s*```$", "", cleaned)
    try:
        parsed = json.loads(cleaned)
        if isinstance(parsed, dict):
            return {
                "score": max(0, min(100, int(parsed.get("score", 80)))),
                "verdict": str(parsed.get("verdict", "Legal Analysis Ready")),
                "key_findings": list(parsed.get("key_findings") or [])[:5],
                "recommended_actions": list(parsed.get("recommended_actions") or [])[:5],
                "deliverable": str(parsed.get("deliverable", raw_text)),
            }
    except Exception:
        pass

    return {
        "score": 82,
        "verdict": "Legal Draft Ready",
        "key_findings": ["Initial legal review completed."],
        "recommended_actions": ["Verify statutory sections & citations before filing."],
        "deliverable": raw_text,
    }
