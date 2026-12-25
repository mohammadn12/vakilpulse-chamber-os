from datetime import date, timedelta
from typing import Any, Dict, List

# ---------------------------------------------------------------------------
# Verified Bare-Act Reference Database (IPC<->BNS, CrPC<->BNSS, IEA<->BSA)
# ---------------------------------------------------------------------------
VERIFIED_STATUTES: List[Dict[str, Any]] = [
    # ---- IPC 1860 <-> BNS 2023 ----
    {
        "act": "IPC -> BNS",
        "old_code": "IPC 34",
        "new_code": "BNS 3(5)",
        "title": "Acts done by several persons in furtherance of common intention",
        "nature": "Rule of joint criminal liability (read with substantive offence)",
        "punishment": "Same as substantive offence.",
        "tip": "Prosecution must prove prior meeting of minds and active participation; mere presence at scene is insufficient.",
    },
    {
        "act": "IPC -> BNS",
        "old_code": "IPC 120B",
        "new_code": "BNS 61(2)",
        "title": "Punishment of criminal conspiracy",
        "nature": "Cognizable/Non-Cognizable depending on substantive offence",
        "punishment": "Same as abetment of offence (or up to 6 months + fine for other offences).",
        "tip": "Look for lack of independent agreement evidence; mere association with co-accused does not establish conspiracy.",
    },
    {
        "act": "IPC -> BNS",
        "old_code": "IPC 143 / 147",
        "new_code": "BNS 189(2) / 191(2)",
        "title": "Unlawful assembly & Rioting",
        "nature": "Cognizable · Bailable · Triable by any Magistrate",
        "punishment": "Sec 189(2): Up to 6 months + fine; Sec 191(2): Up to 2 years + fine.",
        "tip": "Check whether 5 or more identifiable persons shared a common unlawful object.",
    },
    {
        "act": "IPC -> BNS",
        "old_code": "IPC 279",
        "new_code": "BNS 281",
        "title": "Rash driving or riding on a public way",
        "nature": "Cognizable · Bailable · Triable by any Magistrate",
        "punishment": "Imprisonment up to 6 months, or fine up to ₹1,000, or both.",
        "tip": "Verify spot panchnama, skid marks, and RTO mechanical inspection report.",
    },
    {
        "act": "IPC -> BNS",
        "old_code": "IPC 302",
        "new_code": "BNS 103(1)",
        "title": "Punishment for murder (and 103(2) for mob lynching)",
        "nature": "Cognizable · Non-Bailable · Triable by Court of Session",
        "punishment": "Death or Imprisonment for Life, and fine.",
        "tip": "Scrutinize post-mortem timing, FIR delay, eyewitness contradictions, and recovery u/s 23(2) BSA.",
    },
    {
        "act": "IPC -> BNS",
        "old_code": "IPC 304",
        "new_code": "BNS 105",
        "title": "Culpable homicide not amounting to murder",
        "nature": "Cognizable · Non-Bailable · Triable by Court of Session",
        "punishment": "Life or 5–10 years + fine (Part I); up to 10 years + fine (Part II).",
        "tip": "Distinguish sudden grave provocation or lack of premeditation to bring Sec 103 down to Sec 105 BNS.",
    },
    {
        "act": "IPC -> BNS",
        "old_code": "IPC 304A",
        "new_code": "BNS 106(1) / 106(2)",
        "title": "Causing death by negligence (and Hit-and-Run 106(2))",
        "nature": "Cognizable · Bailable (106(1)) / Non-Bailable (106(2))",
        "punishment": "Up to 5 years + fine (2 years for registered medical practitioner); Hit-and-run up to 10 years.",
        "tip": "For doctors, cite Jacob Mathew v. State of Punjab (gross negligence standard + independent medical board opinion).",
    },
    {
        "act": "IPC -> BNS",
        "old_code": "IPC 304B",
        "new_code": "BNS 80",
        "title": "Dowry death (within 7 years of marriage)",
        "nature": "Cognizable · Non-Bailable · Triable by Court of Session",
        "punishment": "Minimum 7 years, extendable to Imprisonment for Life.",
        "tip": "Check 'soon before death' live-link nexus for dowry cruelty; read with presumption u/s 118 BSA (old 113B IEA).",
    },
    {
        "act": "IPC -> BNS",
        "old_code": "IPC 306",
        "new_code": "BNS 108",
        "title": "Abetment of suicide",
        "nature": "Cognizable · Non-Bailable · Triable by Court of Session",
        "punishment": "Imprisonment up to 10 years and fine.",
        "tip": "Mere harassment or ordinary marital/financial discord without positive instigation proximate to suicide is not abetment.",
    },
    {
        "act": "IPC -> BNS",
        "old_code": "IPC 307",
        "new_code": "BNS 109",
        "title": "Attempt to murder",
        "nature": "Cognizable · Non-Bailable · Triable by Court of Session",
        "punishment": "Up to 10 years + fine; up to Life if hurt is caused.",
        "tip": "Verify medical injury certificate (vital vs non-vital body part, weapon used, nature of injury).",
    },
    {
        "act": "IPC -> BNS",
        "old_code": "IPC 323",
        "new_code": "BNS 115(2)",
        "title": "Voluntarily causing hurt",
        "nature": "Non-Cognizable · Bailable · Compoundable",
        "punishment": "Imprisonment up to 1 year, or fine up to ₹10,000, or both.",
        "tip": "Non-cognizable offence — police cannot register FIR without Magistrate order u/s 174(2) BNSS unless paired with cognizable offence.",
    },
    {
        "act": "IPC -> BNS",
        "old_code": "IPC 324 / 326",
        "new_code": "BNS 118(1) / 118(2)",
        "title": "Voluntarily causing hurt / grievous hurt by dangerous weapons",
        "nature": "Cognizable · Non-Bailable · Triable by Magistrate / Sessions",
        "punishment": "118(1): Up to 3 yrs or ₹20k fine; 118(2): Life or 1–10 yrs + fine.",
        "tip": "Check whether injury actually falls under 'grievous hurt' definition (Sec 116 BNS / old 320 IPC).",
    },
    {
        "act": "IPC -> BNS",
        "old_code": "IPC 354 / 354A / 354D",
        "new_code": "BNS 74 / 75 / 78",
        "title": "Outraging modesty, Sexual harassment, and Stalking",
        "nature": "Cognizable · Non-Bailable (Sec 74) / Bailable (1st offence Sec 78)",
        "punishment": "Sec 74: 1–5 years + fine; Sec 75: up to 3 years; Sec 78: up to 3 years (1st), 5 years (repeat).",
        "tip": "Examine CCTV/CDR location corroboration and delay in reporting.",
    },
    {
        "act": "IPC -> BNS",
        "old_code": "IPC 363",
        "new_code": "BNS 137(2)",
        "title": "Punishment for kidnapping",
        "nature": "Cognizable · Bailable · Triable by Magistrate of First Class",
        "punishment": "Imprisonment up to 7 years and fine.",
        "tip": "Check age proof documents (school leaving / birth certificate) and victim's Sec 183 BNSS (old 164 CrPC) statement.",
    },
    {
        "act": "IPC -> BNS",
        "old_code": "IPC 376",
        "new_code": "BNS 64 (and Sec 69 for deceitful promise)",
        "title": "Punishment for rape (and sexual intercourse by deceitful means Sec 69)",
        "nature": "Cognizable · Non-Bailable · Triable by Court of Session",
        "punishment": "Minimum 10 years, extendable to Life + fine (Sec 69: up to 10 years + fine).",
        "tip": "Note new BNS Section 69 specifically covers false promise of marriage/employment without intention to fulfil.",
    },
    {
        "act": "IPC -> BNS",
        "old_code": "IPC 379 / 380",
        "new_code": "BNS 303(2) / 305",
        "title": "Theft & Theft in dwelling house",
        "nature": "Cognizable · Non-Bailable · Triable by any Magistrate",
        "punishment": "Sec 303(2): Up to 3 years (or community service if <₹5,000 first offence); Sec 305: Up to 7 years + fine.",
        "tip": "BNS introduces Community Service for first-time petty theft under ₹5,000 upon return of property!",
    },
    {
        "act": "IPC -> BNS",
        "old_code": "IPC 384 / 392",
        "new_code": "BNS 308(2) / 309(4)",
        "title": "Extortion & Robbery",
        "nature": "Cognizable · Non-Bailable",
        "punishment": "Extortion: up to 7 years + fine (enhanced from 3 yrs); Robbery: up to 10 years + fine.",
        "tip": "Actual delivery of property/valuable security is mandatory to complete extortion u/s 308(2) BNS.",
    },
    {
        "act": "IPC -> BNS",
        "old_code": "IPC 406",
        "new_code": "BNS 316(2)",
        "title": "Criminal breach of trust",
        "nature": "Cognizable · Non-Bailable · Triable by Magistrate of First Class",
        "punishment": "Imprisonment up to 5 years, or fine, or both (enhanced from 3 years).",
        "tip": "Cite Delhi Race Club (2024): Sec 406 (entrustment) and Sec 420 (deception at inception) cannot both apply to the same transaction.",
    },
    {
        "act": "IPC -> BNS",
        "old_code": "IPC 409",
        "new_code": "BNS 316(5)",
        "title": "Criminal breach of trust by public servant, banker, merchant or agent",
        "nature": "Cognizable · Non-Bailable · Triable by Magistrate of First Class",
        "punishment": "Imprisonment for Life, or up to 10 years + fine.",
        "tip": "Check sanction u/s 218 BNSS (old 197 CrPC) if accused is a public servant.",
    },
    {
        "act": "IPC -> BNS",
        "old_code": "IPC 420",
        "new_code": "BNS 318(4)",
        "title": "Cheating and dishonestly inducing delivery of property",
        "nature": "Cognizable · Non-Bailable · Compoundable with Court permission",
        "punishment": "Imprisonment up to 7 years and fine.",
        "tip": "Mere breach of contract without fraudulent intention at the very inception is a civil dispute, not Sec 420 IPC / Sec 318(4) BNS.",
    },
    {
        "act": "IPC -> BNS",
        "old_code": "IPC 447 / 448",
        "new_code": "BNS 329(3) / 329(4)",
        "title": "Criminal trespass & House-trespass",
        "nature": "Cognizable · Bailable · Compoundable",
        "punishment": "Sec 329(3): Up to 3 months / ₹5,000 fine; Sec 329(4): Up to 1 year / ₹5,000 fine.",
        "tip": "In Mumbai property/tenancy disputes, verify bona fide claim of right / Leave & License possession before criminalizing trespass.",
    },
    {
        "act": "IPC -> BNS",
        "old_code": "IPC 465 / 467 / 468 / 471",
        "new_code": "BNS 336(2) / 338 / 336(3) / 340(2)",
        "title": "Forgery, Forgery of valuable security, Forgery for cheating, Using forged document",
        "nature": "Sec 338 & 336(3): Cognizable · Non-Bailable",
        "punishment": "Sec 338 (Valuable Security): Life or up to 10 years + fine; Sec 336(3): up to 7 years + fine.",
        "tip": "Cite Mohd. Ibrahim v. State of Bihar (2009): Executing a sale deed claiming false title is NOT 'making a false document' unless impersonating another's signature.",
    },
    {
        "act": "IPC -> BNS",
        "old_code": "IPC 498A",
        "new_code": "BNS 85 & 86",
        "title": "Cruelty by husband or relatives of husband",
        "nature": "Cognizable · Non-Bailable · Non-Compoundable",
        "punishment": "Imprisonment up to 3 years and fine.",
        "tip": "Invoke Arnesh Kumar & mandatory Sec 35(3) BNSS notice; challenge omnibus allegations against in-laws via High Court quashing u/s 528 BNSS.",
    },
    {
        "act": "IPC -> BNS",
        "old_code": "IPC 499 / 500",
        "new_code": "BNS 356(1) / 356(2)",
        "title": "Defamation & Punishment for defamation",
        "nature": "Non-Cognizable · Bailable · Compoundable",
        "punishment": "Simple imprisonment up to 2 years, or fine, or both, or Community Service.",
        "tip": "BNS 356(2) adds Community Service as an alternative punishment; verify the 10 statutory exceptions (truth for public good, fair comment).",
    },
    {
        "act": "IPC -> BNS",
        "old_code": "IPC 504 / 506",
        "new_code": "BNS 352 / 351(2)-(3)",
        "title": "Intentional insult & Criminal intimidation",
        "nature": "Non-Cognizable (Cognizable in Maharashtra for Sec 506(II)) · Bailable",
        "punishment": "Sec 352: Up to 2 yrs; Sec 351(2): Up to 2 yrs; Sec 351(3) (death/grievous threat): Up to 7 yrs.",
        "tip": "Mere empty verbal threats without causing real alarm do not constitute criminal intimidation.",
    },
    {
        "act": "IPC -> BNS",
        "old_code": "IPC 509",
        "new_code": "BNS 79",
        "title": "Word, gesture or act intended to insult the modesty of a woman",
        "nature": "Cognizable · Bailable · Compoundable with Court permission",
        "punishment": "Simple imprisonment up to 3 years and fine.",
        "tip": "Check exact words/context and corroboration by independent witnesses or digital record u/s 63 BSA.",
    },
    # ---- CrPC 1973 <-> BNSS 2023 ----
    {
        "act": "CrPC -> BNSS",
        "old_code": "CrPC 41A",
        "new_code": "BNSS 35(3)",
        "title": "Notice of appearance before police officer (for offences <= 7 yrs)",
        "nature": "Mandatory arrest-safeguard procedure",
        "punishment": "Non-compliance entitles accused to immediate bail (Arnesh Kumar / Satender Kumar Antil).",
        "tip": "Always check Station Diary & Case Diary for Sec 35(3) BNSS notice before remand; huge ground for bail in Magistrate courts.",
    },
    {
        "act": "CrPC -> BNSS",
        "old_code": "CrPC 125",
        "new_code": "BNSS 144",
        "title": "Order for maintenance of wives, children and parents",
        "nature": "Summary quasi-civil remedy before Family Court / JMFC",
        "punishment": "Monthly + interim maintenance; recovery warrant.",
        "tip": "File mandatory Assets & Liabilities Affidavit as per Rajnesh v. Neha (2020).",
    },
    {
        "act": "CrPC -> BNSS",
        "old_code": "CrPC 154",
        "new_code": "BNSS 173",
        "title": "Information in cognizable cases (FIR & Zero FIR / e-FIR)",
        "nature": "Statutory right to register FIR (now explicitly includes Zero FIR & electronic FIR)",
        "punishment": "Preliminary enquiry allowed (14 days) for 3–7 yr offences with DSP permission.",
        "tip": "e-FIR must be signed by informant within 3 days u/s 173(1)(ii) BNSS.",
    },
    {
        "act": "CrPC -> BNSS",
        "old_code": "CrPC 156(3)",
        "new_code": "BNSS 175(3)",
        "title": "Magistrate power to order police investigation",
        "nature": "Magisterial direction for FIR & investigation",
        "punishment": "Requires prior application to SP u/s 173(4) BNSS + sworn affidavit (Priyanka Srivastava).",
        "tip": "BNSS 175(3) explicitly mandates considering police submissions before ordering investigation against public servants u/s 175(4).",
    },
    {
        "act": "CrPC -> BNSS",
        "old_code": "CrPC 161 / 164",
        "new_code": "BNSS 180 / 183",
        "title": "Police examination of witnesses & Recording of confessions/statements by Magistrate",
        "nature": "Investigative & judicial statements (audio-video recording enabled)",
        "punishment": "Sec 180 statements usable ONLY for contradiction u/s 148 BSA.",
        "tip": "Highlight omissions & contradictions between Sec 180 BNSS police statement and courtroom deposition during cross-examination.",
    },
    {
        "act": "CrPC -> BNSS",
        "old_code": "CrPC 167(2)",
        "new_code": "BNSS 187(3)",
        "title": "Default / Statutory Bail (60 days / 90 days)",
        "nature": "Indefeasible statutory right if charge-sheet not filed within 60/90 days",
        "punishment": "Mandatory release on bail.",
        "tip": "Note BNSS 187(2) allows 15 days police custody spread across the first 40/60 days — argue against staggered PC unless strong justification exists.",
    },
    {
        "act": "CrPC -> BNSS",
        "old_code": "CrPC 173",
        "new_code": "BNSS 193",
        "title": "Report of police officer on completion of investigation (Charge-sheet)",
        "nature": "Filing of Charge-sheet / Closure Report",
        "punishment": "Police must inform victim/informant of progress within 90 days u/s 193(3)(ii) BNSS.",
        "tip": "Demand electronic copy of charge-sheet & all relied-upon documents u/s 230 BNSS (old 207 CrPC) within 14 days.",
    },
    {
        "act": "CrPC -> BNSS",
        "old_code": "CrPC 200",
        "new_code": "BNSS 223",
        "title": "Examination of complainant (Private Criminal Complaint)",
        "nature": "Private complaint before Magistrate",
        "punishment": "MAJOR CHANGE: Proviso to Sec 223(1) BNSS gives accused a right of hearing BEFORE cognizance!",
        "tip": "Huge BNSS 2023 change: Magistrate cannot take cognizance on a private complaint without giving accused an opportunity of being heard!",
    },
    {
        "act": "CrPC -> BNSS",
        "old_code": "CrPC 227 / 239",
        "new_code": "BNSS 250 / 262",
        "title": "Discharge application (Sessions / Magistrate Warrant Case)",
        "nature": "Pre-charge discharge remedy",
        "punishment": "60-day timeline from committal/supply of docs to file discharge u/s 250/262 BNSS!",
        "tip": "Watch the new 60-day statutory window in BNSS 250/262 for filing Discharge Applications.",
    },
    {
        "act": "CrPC -> BNSS",
        "old_code": "CrPC 313",
        "new_code": "BNSS 351",
        "title": "Power to examine the accused",
        "nature": "Mandatory personal explanation of incriminating circumstances",
        "punishment": "Omission to put incriminating evidence to accused renders it unusable against them.",
        "tip": "File written statement u/s 351(5) BNSS clearly explaining defence & documentary proof.",
    },
    {
        "act": "CrPC -> BNSS",
        "old_code": "CrPC 320",
        "new_code": "BNSS 359",
        "title": "Compounding of offences",
        "nature": "Lawful compromise & acquittal",
        "punishment": "Results in acquittal of accused.",
        "tip": "For non-compoundable offences with genuine settlement, approach the jurisdictional High Court u/s 528 BNSS.",
    },
    {
        "act": "CrPC -> BNSS",
        "old_code": "CrPC 437 / 439",
        "new_code": "BNSS 480 / 483",
        "title": "Regular Bail (Magistrate & Sessions / High Court)",
        "nature": "Post-arrest bail jurisdiction",
        "punishment": "Procedural relief.",
        "tip": "Cite triple test, Satender Kumar Antil, parity, and charge-sheet completion.",
    },
    {
        "act": "CrPC -> BNSS",
        "old_code": "CrPC 438",
        "new_code": "BNSS 482",
        "title": "Anticipatory / Pre-arrest Bail",
        "nature": "Sessions Court or High Court pre-arrest protection",
        "punishment": "Interim + final anticipatory bail.",
        "tip": "Show cooperation with IO, documentary nature of case, and absence of custodial interrogation need.",
    },
    {
        "act": "CrPC -> BNSS",
        "old_code": "CrPC 482",
        "new_code": "BNSS 528",
        "title": "Inherent powers of High Court (Quashing of FIR / Charge-sheet)",
        "nature": "Bombay High Court / State High Court jurisdiction",
        "punishment": "Quashing of criminal proceedings.",
        "tip": "Invoke Bhajan Lal guidelines or Gian Singh (consent quashing for civil/matrimonial disputes).",
    },
    # ---- IEA 1872 <-> BSA 2023 ----
    {
        "act": "IEA -> BSA",
        "old_code": "IEA 25 / 27",
        "new_code": "BSA 23(1) / 23(2)",
        "title": "Confession to police inadmissible & Discovery statement exception",
        "nature": "Core criminal evidence rule",
        "punishment": "Only the distinct fact actually discovered is admissible u/s 23(2) BSA.",
        "tip": "Challenge 'planted recovery' or joint disclosure panchnama where place was already known to police.",
    },
    {
        "act": "IEA -> BSA",
        "old_code": "IEA 32",
        "new_code": "BSA 26",
        "title": "Dying declaration & statements of persons who cannot be called as witness",
        "nature": "Exception to hearsay rule",
        "punishment": "Admissible if voluntary, truthful, and declarant was in fit state of mind.",
        "tip": "Cross-examine doctor on fitness certification and inconsistencies across multiple dying declarations.",
    },
    {
        "act": "IEA -> BSA",
        "old_code": "IEA 45",
        "new_code": "BSA 39",
        "title": "Opinions of experts (Medical, Forensic, Handwriting, Digital)",
        "nature": "Corroborative expert evidence",
        "punishment": "Advisory; not conclusive without corroboration.",
        "tip": "BSA 39(2) explicitly recognizes Examiner of Electronic Evidence u/s 79A IT Act.",
    },
    {
        "act": "IEA -> BSA",
        "old_code": "IEA 65B",
        "new_code": "BSA 63",
        "title": "Admissibility of electronic records (WhatsApp, Email, CCTV, CDR)",
        "nature": "Mandatory statutory certificate in Schedule format (Part A + Part B)",
        "punishment": "Uncertified electronic evidence is inadmissible (Arjun Panditrao Khotkar).",
        "tip": "BSA 63 adds mandatory Hash Value / Algorithm & Expert Part B in the Schedule certificate — check this in every trial!",
    },
    {
        "act": "IEA -> BSA",
        "old_code": "IEA 113B / 114",
        "new_code": "BSA 118 / 119",
        "title": "Presumption as to dowry death & Court's general presumptions",
        "nature": "Statutory evidentiary presumptions",
        "punishment": "Rebuttable presumption.",
        "tip": "Presumption u/s 118 BSA triggers ONLY after prosecution proves foundational cruelty 'soon before death'.",
    },
]


# ---------------------------------------------------------------------------
# Deterministic Indian Limitation Act, 1963 & Special Acts Calculator
# ---------------------------------------------------------------------------
LIMITATION_RULES: Dict[str, Dict[str, Any]] = {
    "civil_money_suit": {
        "label": "Civil Suit for Money Recovery / Breach of Contract",
        "statute": "Limitation Act, 1963 (Art. 19 / 55)",
        "days": 1095,
        "display_period": "3 Years from cause of action / last acknowledgment",
        "note": "Check Section 18 (written acknowledgment) or Section 19 (part payment) for fresh limitation.",
    },
    "specific_performance": {
        "label": "Suit for Specific Performance of Contract",
        "statute": "Limitation Act, 1963 (Art. 54)",
        "days": 1095,
        "display_period": "3 Years from date fixed for performance or refusal",
        "note": "Count from fixed performance date, or if none fixed, when plaintiff had notice of refusal.",
    },
    "ni_138_notice": {
        "label": "NI Act Sec 138 — Send Statutory Demand Notice",
        "statute": "Negotiable Instruments Act, 1881 Sec 138(b)",
        "days": 30,
        "display_period": "30 Days from receipt of Bank Cheque Return Memo",
        "note": "After notice is served, wait 15 days for drawer to pay; then file complaint within next 30 days u/s 142(b).",
    },
    "ni_138_complaint": {
        "label": "NI Act Sec 138 — File Criminal Complaint (after 15-day notice expiry)",
        "statute": "Negotiable Instruments Act, 1881 Sec 142(1)(b)",
        "days": 30,
        "display_period": "30 Days after expiry of 15-day statutory notice period",
        "note": "Enter the date the 15-day payment window expired. Delay condonation possible only on sufficient cause.",
    },
    "hc_appeal_civil": {
        "label": "First Appeal to High Court (Civil Decree / Order)",
        "statute": "Limitation Act, 1963 (Art. 116(a))",
        "days": 90,
        "display_period": "90 Days from date of decree/order",
        "note": "Exclude certified copy preparation time u/s 12(2) Limitation Act. Delay condonation u/s 5.",
    },
    "district_appeal": {
        "label": "Appeal to District / Sessions Court",
        "statute": "Limitation Act, 1963 (Art. 116(b) / 115)",
        "days": 30,
        "display_period": "30 Days from date of decree/order",
        "note": "Exclude certified copy time u/s 12(2) Limitation Act.",
    },
    "slp_supreme_court": {
        "label": "Special Leave Petition (SLP) to Supreme Court of India",
        "statute": "Limitation Act, 1963 (Art. 133)",
        "days": 90,
        "display_period": "90 Days from High Court judgment/order (60 days if HC refused certificate)",
        "note": "Calculate from date of High Court order; exclude time for certified copy.",
    },
    "criminal_revision": {
        "label": "Criminal Revision Petition (Sessions / High Court)",
        "statute": "Limitation Act, 1963 (Art. 131)",
        "days": 90,
        "display_period": "90 Days from date of impugned order",
        "note": "File under Sec 438/442 BNSS (old Sec 397/401 CrPC).",
    },
    "arbitration_34": {
        "label": "Arbitration Award Challenge (Section 34 A&C Act)",
        "statute": "Arbitration & Conciliation Act, 1996 Sec 34(3)",
        "days": 90,
        "display_period": "3 Months (+ strict max 30 days grace; NO Section 5 condonation beyond 120 days!)",
        "note": "CRITICAL: Courts CANNOT condone delay beyond 3 months + 30 days under Sec 34(3)!",
    },
    "consumer_complaint": {
        "label": "Consumer Complaint (District / State / National Commission)",
        "statute": "Consumer Protection Act, 2019 Sec 69",
        "days": 730,
        "display_period": "2 Years from date cause of action arose",
        "note": "Condonation possible on sufficient cause u/s 69(2).",
    },
    "maharera_appeal": {
        "label": "MahaRERA Appellate Tribunal Appeal",
        "statute": "RERA Act, 2016 Sec 44(2)",
        "days": 60,
        "display_period": "60 Days from receipt of MahaRERA order",
        "note": "Promoter appeals require mandatory pre-deposit u/s 43(5) RERA.",
    },
    "review_petition": {
        "label": "Civil Review Petition (Order XLVII CPC)",
        "statute": "Limitation Act, 1963 (Art. 124)",
        "days": 30,
        "display_period": "30 Days from date of decree/order",
        "note": "Maintainable only for error apparent on the face of record or discovery of new evidence.",
    },
    "execution_decree": {
        "label": "Execution of Civil Decree (except mandatory injunction)",
        "statute": "Limitation Act, 1963 (Art. 136)",
        "days": 4380,
        "display_period": "12 Years from when decree becomes enforceable",
        "note": "Mandatory injunction decree execution is 3 years (Art. 135).",
    },
}


def calculate_limitation(rule_id: str, start_date_iso: str) -> Dict[str, Any]:
    rule = LIMITATION_RULES.get(rule_id)
    if not rule:
        raise ValueError(f"Unknown limitation rule: {rule_id}")
    start_dt = date.fromisoformat(start_date_iso)
    deadline_dt = start_dt + timedelta(days=rule["days"])
    today = date.today()
    days_remaining = (deadline_dt - today).days

    extra = {}
    if rule_id == "ni_138_notice":
        extra["estimated_15day_wait_end"] = (deadline_dt + timedelta(days=15)).isoformat()
        extra["estimated_complaint_last_date"] = (deadline_dt + timedelta(days=45)).isoformat()
    elif rule_id == "arbitration_34":
        extra["absolute_hard_stop_120d"] = (start_dt + timedelta(days=120)).isoformat()

    return {
        "rule_id": rule_id,
        "label": rule["label"],
        "statute": rule["statute"],
        "display_period": rule["display_period"],
        "start_date": start_dt.isoformat(),
        "last_filing_date": deadline_dt.isoformat(),
        "days_remaining": days_remaining,
        "status": "EXPIRED" if days_remaining < 0 else ("URGENT" if days_remaining <= 10 else "ACTIVE"),
        "note": rule["note"],
        **extra,
    }


# ---------------------------------------------------------------------------
# Maharashtra / Bombay Court Fees Act Estimator
# ---------------------------------------------------------------------------
def estimate_bombay_court_fee(suit_type: str, claim_value: float) -> Dict[str, Any]:
    val = max(0.0, float(claim_value))
    st = suit_type.lower()

    if st == "injunction_fixed":
        fee = 1000.0
        basis = "Fixed notional valuation / Bombay Court Fees Act Sec 6(iv)(j) (approx.)"
    elif st == "probate":
        # Maharashtra Probate cap is ₹75,000
        fee = min(75000.0, round(val * 0.04, 2))
        basis = "Bombay Court Fees Act Schedule I Art. 10 (capped at ₹75,000 in Maharashtra)"
    elif st == "family_divorce":
        fee = 100.0
        basis = "Fixed court fee for Family Court Matrimonial Petition in Maharashtra"
    elif st == "writ_petition":
        fee = 250.0
        basis = "Bombay High Court Writ Petition (Art. 226/227) fixed court fee"
    else:
        # Ad-valorem progressive slab approximation under Bombay Court Fees Act (capped at ₹3,00,000)
        if val <= 10000:
            fee = val * 0.075
        elif val <= 100000:
            fee = 750 + (val - 10000) * 0.055
        elif val <= 1000000:
            fee = 5700 + (val - 100000) * 0.025
        else:
            fee = 28200 + (val - 1000000) * 0.01
        fee = min(300000.0, round(fee, 0))
        basis = "Maharashtra Court Fees Act Ad-Valorem Schedule I Estimate (capped at ₹3,00,000)"

    return {
        "suit_type": suit_type,
        "claim_value": val,
        "estimated_fee_inr": int(round(fee)),
        "basis": basis,
        "gras_portal": "https://gras.mahakosh.gov.in/echallan/",
        "disclaimer": "Estimate for chamber budgeting only. Confirm exact challan amount with Court Registry / Superintendent before paying on GRAS Maharashtra.",
    }
