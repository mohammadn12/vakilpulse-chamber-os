import io
import os
import time
from collections import defaultdict
from datetime import date, datetime, timedelta, timezone
from pathlib import Path
from typing import Any, Dict, List, Optional

import httpx
import jwt
from dotenv import load_dotenv
from fastapi import Depends, FastAPI, File, Form, HTTPException, UploadFile, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import Response
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from passlib.context import CryptContext
from pydantic import BaseModel, Field
from pypdf import PdfReader
from sqlalchemy import Column, DateTime, ForeignKey, Integer, String, Text, create_engine
from sqlalchemy.orm import Session, declarative_base, sessionmaker

from ai_logic import (
    APP_NICHE,
    DEFAULT_SYSTEM_PROMPT,
    PROMPT_PRESETS,
    WORKSPACE_ENTITY,
    WORKSPACE_STATUSES,
    build_ai_messages,
    build_structured_analysis_messages,
    parse_structured_analysis,
)
from statutes_db import (
    LIMITATION_RULES,
    VERIFIED_STATUTES,
    calculate_limitation,
)
from india_courts_db import (
    INDIA_JURISDICTIONS,
    estimate_state_court_fee,
    get_jurisdiction,
)
from chamber_v4 import (
    ALL_INDIA_TRIBUNALS,
    analyze_efiling_pdf,
    build_bench_assist_messages,
    build_contradiction_messages,
    calculate_sec12_exclusion,
    match_cause_list_pdf,
    merge_efiling_pdfs,
)

load_dotenv(Path(__file__).resolve().parent / ".env")

# ---------------------------------------------------------------------------
# Configuration
# ---------------------------------------------------------------------------
DATABASE_URL = os.getenv("DATABASE_URL", "sqlite:///./saas_app.db")
JWT_SECRET = os.getenv(
    "JWT_SECRET", "dev-secret-key-change-me-in-production-32bytes-min"
)
JWT_ALGORITHM = os.getenv("JWT_ALGORITHM", "HS256")
JWT_EXPIRE_MINUTES = int(os.getenv("JWT_EXPIRE_MINUTES", "1440"))

GROQ_API_KEY = os.getenv("GROQ_API_KEY", "").strip()
GROQ_MODEL = os.getenv("GROQ_MODEL", "openai/gpt-oss-120b").strip()

if GROQ_API_KEY:
    AI_BASE_URL = "https://api.groq.com/openai/v1"
    AI_API_KEY = GROQ_API_KEY
    AI_MODEL = GROQ_MODEL
    AI_PROVIDER = "groq"
else:
    AI_BASE_URL = os.getenv("AI_BASE_URL", "http://localhost:11434/v1").rstrip("/")
    AI_API_KEY = os.getenv("AI_API_KEY", "ollama")
    AI_MODEL = os.getenv("AI_MODEL", "llama3.2")
    AI_PROVIDER = "ollama-compatible"

CORS_ORIGINS = [
    origin.strip().rstrip("/")
    for origin in os.getenv(
        "CORS_ORIGINS",
        "http://localhost:3000,http://localhost:3002,http://127.0.0.1:3000,http://127.0.0.1:3002,https://vakilpulse-chamber-os.vercel.app",
    ).split(",")
    if origin.strip()
]

# ---------------------------------------------------------------------------
# Database Setup (SQLAlchemy + SQLite / PostgreSQL)
# ---------------------------------------------------------------------------
connect_args = {"check_same_thread": False} if DATABASE_URL.startswith("sqlite") else {}
engine = create_engine(DATABASE_URL, connect_args=connect_args, pool_pre_ping=True)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    email = Column(String, unique=True, index=True, nullable=False)
    full_name = Column(String, default="", nullable=False)
    hashed_password = Column(String, nullable=False)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))


class WorkspaceRecord(Base):
    __tablename__ = "workspace_records"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), index=True, nullable=False)
    title = Column(String(200), nullable=False)
    status = Column(String(60), default=WORKSPACE_STATUSES[0], nullable=False)
    score = Column(Integer, default=0, nullable=False)
    summary = Column(Text, default="", nullable=False)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))


class CaseMatter(Base):
    __tablename__ = "case_matters"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), index=True, nullable=False)
    case_number = Column(String(100), nullable=False)
    case_title = Column(String(250), nullable=False)
    court_name = Column(String(200), default="Bombay High Court", nullable=False)
    practice_area = Column(String(80), default="Civil", nullable=False)
    client_name = Column(String(150), default="", nullable=False)
    client_phone = Column(String(30), default="", nullable=False)
    opposing_party = Column(String(200), default="", nullable=False)
    judge_name = Column(String(200), default="", nullable=False)
    next_hearing_date = Column(String(20), default="", nullable=False)
    stage = Column(String(80), default="Filing", nullable=False)
    fee_agreed = Column(Integer, default=0, nullable=False)
    fee_received = Column(Integer, default=0, nullable=False)
    notes = Column(Text, default="", nullable=False)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))


class RoznamaEntry(Base):
    __tablename__ = "roznama_entries"

    id = Column(Integer, primary_key=True, index=True)
    case_id = Column(Integer, ForeignKey("case_matters.id"), index=True, nullable=False)
    user_id = Column(Integer, ForeignKey("users.id"), index=True, nullable=False)
    hearing_date = Column(String(20), nullable=False)
    coram_bench = Column(String(200), default="", nullable=False)
    proceedings = Column(Text, nullable=False)
    next_date = Column(String(20), default="", nullable=False)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))


class ClientRecord(Base):
    __tablename__ = "client_records"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), index=True, nullable=False)
    full_name = Column(String(180), nullable=False)
    father_spouse_name = Column(String(180), default="", nullable=False)
    age = Column(String(20), default="", nullable=False)
    phone = Column(String(30), default="", nullable=False)
    email = Column(String(150), default="", nullable=False)
    address = Column(Text, default="", nullable=False)
    notes = Column(Text, default="", nullable=False)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))


class ChamberTemplate(Base):
    __tablename__ = "chamber_templates"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), index=True, nullable=False)
    title = Column(String(200), nullable=False)
    category = Column(String(80), default="Legal Notice", nullable=False)
    body = Column(Text, nullable=False)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))


class CaveatRecord(Base):
    __tablename__ = "caveat_records"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), index=True, nullable=False)
    record_type = Column(String(40), default="Caveat (Sec 148A CPC)", nullable=False)
    party_name = Column(String(200), nullable=False)
    opponent_name = Column(String(200), default="", nullable=False)
    court_name = Column(String(200), default="High Court", nullable=False)
    filed_date = Column(String(20), nullable=False)
    expiry_date = Column(String(20), default="", nullable=False)
    notes = Column(Text, default="", nullable=False)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))


class CaseExpense(Base):
    __tablename__ = "case_expenses"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), index=True, nullable=False)
    case_title = Column(String(220), nullable=False)
    category = Column(String(80), default="Court Fee / Stamp", nullable=False)
    amount = Column(Integer, default=0, nullable=False)
    expense_date = Column(String(20), default="", nullable=False)
    notes = Column(Text, default="", nullable=False)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))


Base.metadata.create_all(bind=engine)

# Safe lightweight column migration for existing SQLite databases
if DATABASE_URL.startswith("sqlite"):
    with engine.connect() as _conn:
        try:
            _cols = [
                row[1]
                for row in _conn.exec_driver_sql("PRAGMA table_info(case_matters)").fetchall()
            ]
            if "judge_name" not in _cols:
                _conn.exec_driver_sql(
                    "ALTER TABLE case_matters ADD COLUMN judge_name VARCHAR(200) DEFAULT '' NOT NULL"
                )
                _conn.commit()
        except Exception:
            pass


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


# ---------------------------------------------------------------------------
# Security Helpers
# ---------------------------------------------------------------------------
pwd_context = CryptContext(schemes=["pbkdf2_sha256"], deprecated="auto")
bearer_scheme = HTTPBearer(auto_error=False)


def hash_password(password: str) -> str:
    return pwd_context.hash(password)


def verify_password(plain_password: str, hashed_password: str) -> bool:
    return pwd_context.verify(plain_password, hashed_password)


def create_access_token(user_id: int, email: str) -> str:
    expire = datetime.now(timezone.utc) + timedelta(minutes=JWT_EXPIRE_MINUTES)
    payload = {"sub": str(user_id), "email": email, "exp": expire}
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)


def get_current_user(
    credentials: Optional[HTTPAuthorizationCredentials] = Depends(bearer_scheme),
    db: Session = Depends(get_db),
) -> User:
    if credentials is None or not credentials.credentials:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication credentials were not provided.",
        )

    token = credentials.credentials
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        user_id = int(payload.get("sub", 0))
    except (jwt.PyJWTError, ValueError):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired token.",
        )

    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="User not found.",
        )
    return user


# ---------------------------------------------------------------------------
# Pydantic Schemas
# ---------------------------------------------------------------------------
class RegisterRequest(BaseModel):
    email: str = Field(..., min_length=3, max_length=255)
    password: str = Field(..., min_length=6, max_length=128)
    full_name: str = Field(default="", max_length=120)


class LoginRequest(BaseModel):
    email: str
    password: str


class UserResponse(BaseModel):
    id: int
    email: str
    full_name: str


class AuthResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserResponse


class AITaskRequest(BaseModel):
    prompt: str = Field(..., min_length=1)
    task_type: Optional[str] = None
    system_prompt: Optional[str] = Field(default=DEFAULT_SYSTEM_PROMPT)
    model: Optional[str] = None
    temperature: Optional[float] = Field(default=0.5, ge=0.0, le=2.0)


class AITaskResponse(BaseModel):
    model: str
    result: str
    provider_url: str
    provider: str


class NicheAnalyzeRequest(BaseModel):
    input_text: str = Field(..., min_length=3)
    task_type: Optional[str] = None
    model: Optional[str] = None


class RecordCreateRequest(BaseModel):
    title: str = Field(..., min_length=1, max_length=200)
    status: Optional[str] = None
    score: int = Field(default=0, ge=0, le=100)
    summary: str = Field(default="")


class RecordUpdateRequest(BaseModel):
    status: str = Field(..., min_length=1, max_length=60)


class CaseCreateRequest(BaseModel):
    case_number: str = Field(..., min_length=1, max_length=100)
    case_title: str = Field(..., min_length=2, max_length=250)
    court_name: str = Field(default="Bombay High Court", max_length=200)
    practice_area: str = Field(default="Civil", max_length=80)
    client_name: str = Field(default="", max_length=150)
    client_phone: str = Field(default="", max_length=30)
    opposing_party: str = Field(default="", max_length=200)
    judge_name: str = Field(default="", max_length=200)
    next_hearing_date: str = Field(default="", max_length=20)
    stage: str = Field(default="Filing", max_length=80)
    fee_agreed: int = Field(default=0, ge=0)
    fee_received: int = Field(default=0, ge=0)
    notes: str = Field(default="")


class CaseUpdateRequest(BaseModel):
    next_hearing_date: Optional[str] = None
    judge_name: Optional[str] = None
    stage: Optional[str] = None
    fee_received: Optional[int] = Field(default=None, ge=0)
    notes: Optional[str] = None


class ClientCreateRequest(BaseModel):
    full_name: str = Field(..., min_length=2, max_length=180)
    father_spouse_name: str = Field(default="", max_length=180)
    age: str = Field(default="", max_length=20)
    phone: str = Field(default="", max_length=30)
    email: str = Field(default="", max_length=150)
    address: str = Field(default="")
    notes: str = Field(default="")


class TemplateCreateRequest(BaseModel):
    title: str = Field(..., min_length=2, max_length=200)
    category: str = Field(default="Legal Notice", max_length=80)
    body: str = Field(..., min_length=10)


class RoznamaCreateRequest(BaseModel):
    hearing_date: str = Field(..., min_length=4, max_length=20)
    coram_bench: str = Field(default="", max_length=200)
    proceedings: str = Field(..., min_length=3)
    next_date: str = Field(default="", max_length=20)


class DraftDocumentRequest(BaseModel):
    document_type: str = Field(..., min_length=2, max_length=120)
    court_name: str = Field(default="IN THE HIGH COURT OF JUDICATURE AT BOMBAY")
    city: str = Field(default="Mumbai", max_length=100)
    state: str = Field(default="Maharashtra", max_length=100)
    language: str = Field(default="English", max_length=60)
    petitioner: str = Field(..., min_length=1, max_length=200)
    respondent: str = Field(..., min_length=1, max_length=200)
    facts: str = Field(..., min_length=10)
    relief_sought: str = Field(default="")
    advocate_name: str = Field(default="Advocate for Petitioner/Applicant")


class ChamberFormRequest(BaseModel):
    form_type: str = Field(..., min_length=2, max_length=60)
    court_name: str = Field(default="IN THE HIGH COURT OF JUDICATURE AT BOMBAY")
    city: str = Field(default="Mumbai", max_length=100)
    case_number: str = Field(default="______ OF 2026")
    petitioner: str = Field(default="[Petitioner / Plaintiff Name]")
    respondent: str = Field(default="[Respondent / Defendant Name]")
    client_name: str = Field(default="[Client / Deponent Full Name]")
    client_address: str = Field(default="India")
    advocate_name: str = Field(default="Adv. [Your Name]")
    enrollment_no: str = Field(default="BAR/____/20__")
    device_details: str = Field(default="Mobile Phone / Laptop (Specify Make, Model, Serial No.)")


class BnsLookupRequest(BaseModel):
    query: str = Field(..., min_length=2, max_length=300)


class LimitationRequest(BaseModel):
    rule_id: str
    start_date: str


class CourtFeeRequest(BaseModel):
    state_id: str = Field(default="maharashtra")
    suit_type: str
    claim_value: float = Field(default=0.0, ge=0.0)


class CourtIntelRequest(BaseModel):
    state_id: str = Field(default="maharashtra")
    court_name: str = Field(default="")
    question: str = Field(..., min_length=3, max_length=500)


# ---------------------------------------------------------------------------
# FastAPI Application
# ---------------------------------------------------------------------------
app = FastAPI(
    title="VakilPulse Chamber & Bench OS API",
    version="5.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=CORS_ORIGINS,
    allow_origin_regex=r"https://.*\.vercel\.app",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# In-memory sliding-window AI rate limiter (protects Groq quota from abuse)
AI_RATE_LIMIT_PER_MIN = int(os.getenv("AI_RATE_LIMIT_PER_MIN", "20"))
_ai_request_log: Dict[str, List[float]] = defaultdict(list)


def _enforce_ai_rate_limit(bucket: str = "global") -> None:
    now = time.monotonic()
    window = [ts for ts in _ai_request_log[bucket] if now - ts < 60.0]
    if len(window) >= AI_RATE_LIMIT_PER_MIN:
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail=f"AI rate limit exceeded ({AI_RATE_LIMIT_PER_MIN} requests/min). Please wait a moment and try again.",
        )
    window.append(now)
    _ai_request_log[bucket] = window


async def _call_llm(
    messages: List[Dict[str, str]],
    target_model: str,
    temperature: float = 0.4,
    json_mode: bool = False,
) -> str:
    _enforce_ai_rate_limit("ai-global")
    endpoint = f"{AI_BASE_URL}/chat/completions"
    headers = {"Content-Type": "application/json"}
    if AI_API_KEY:
        headers["Authorization"] = f"Bearer {AI_API_KEY}"

    request_body: Dict[str, Any] = {
        "model": target_model,
        "messages": messages,
        "temperature": temperature,
    }
    if json_mode and AI_PROVIDER == "groq":
        request_body["response_format"] = {"type": "json_object"}

    try:
        async with httpx.AsyncClient(timeout=60.0) as client:
            response = await client.post(endpoint, json=request_body, headers=headers)
            response.raise_for_status()
            data = response.json()
    except httpx.ConnectError:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=(
                f"Could not connect to AI provider ({AI_PROVIDER}) at {AI_BASE_URL}. "
                "Set GROQ_API_KEY or start local Ollama."
            ),
        )
    except httpx.HTTPStatusError as exc:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=f"AI provider returned {exc.response.status_code}: {exc.response.text}",
        )
    except httpx.HTTPError as exc:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=f"AI request failed: {str(exc)}",
        )

    choices = data.get("choices") or []
    if choices and isinstance(choices[0], dict):
        message = choices[0].get("message") or {}
        return message.get("content", "")
    return ""


def _serialize_case(c: CaseMatter) -> Dict[str, Any]:
    return {
        "id": c.id,
        "case_number": c.case_number,
        "case_title": c.case_title,
        "court_name": c.court_name,
        "practice_area": c.practice_area,
        "client_name": c.client_name,
        "client_phone": c.client_phone,
        "opposing_party": c.opposing_party,
        "judge_name": getattr(c, "judge_name", "") or "",
        "next_hearing_date": c.next_hearing_date,
        "stage": c.stage,
        "fee_agreed": c.fee_agreed,
        "fee_received": c.fee_received,
        "fee_pending": max(0, (c.fee_agreed or 0) - (c.fee_received or 0)),
        "notes": c.notes,
        "created_at": c.created_at.isoformat() if c.created_at else "",
    }


@app.get("/")
def root():
    return {
        "service": app.title,
        "niche": APP_NICHE,
        "status": "running",
        "docs": "/docs",
        "health": "/health",
        "ai_provider": AI_PROVIDER,
        "ai_model": AI_MODEL,
    }


@app.get("/health")
def health_check():
    return {
        "status": "ok",
        "service": "vakilpulse-chamber-api",
        "niche": APP_NICHE,
        "ai_provider": AI_PROVIDER,
        "ai_base_url": AI_BASE_URL,
        "ai_model": AI_MODEL,
    }


@app.get("/api/ai-presets")
def list_ai_presets() -> Dict[str, Any]:
    return {
        "niche": APP_NICHE,
        "workspace_entity": WORKSPACE_ENTITY,
        "statuses": WORKSPACE_STATUSES,
        "presets": PROMPT_PRESETS,
    }


@app.post("/register", response_model=AuthResponse, status_code=status.HTTP_201_CREATED)
def register(payload: RegisterRequest, db: Session = Depends(get_db)):
    normalized_email = payload.email.strip().lower()
    if "@" not in normalized_email:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Please provide a valid email address.",
        )

    existing = db.query(User).filter(User.email == normalized_email).first()
    if existing:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An account with this email already exists.",
        )

    user = User(
        email=normalized_email,
        full_name=payload.full_name.strip(),
        hashed_password=hash_password(payload.password),
    )
    db.add(user)
    db.commit()
    db.refresh(user)

    token = create_access_token(user.id, user.email)
    return AuthResponse(
        access_token=token,
        user=UserResponse(id=user.id, email=user.email, full_name=user.full_name),
    )


@app.post("/login", response_model=AuthResponse)
def login(payload: LoginRequest, db: Session = Depends(get_db)):
    normalized_email = payload.email.strip().lower()
    user = db.query(User).filter(User.email == normalized_email).first()
    if not user or not verify_password(payload.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password.",
        )

    token = create_access_token(user.id, user.email)
    return AuthResponse(
        access_token=token,
        user=UserResponse(id=user.id, email=user.email, full_name=user.full_name),
    )


@app.post("/guest-demo", response_model=AuthResponse)
def guest_demo_login(db: Session = Depends(get_db)):
    """1-click Guest Chamber Demo with pre-loaded realistic Indian court matters."""
    demo_email = "demo@vakilpulse.in"
    user = db.query(User).filter(User.email == demo_email).first()
    if not user:
        user = User(
            email=demo_email,
            full_name="Adv. Vikram Deshmukh (Demo)",
            hashed_password=hash_password("VakilPulseDemo#2026"),
        )
        db.add(user)
        db.commit()
        db.refresh(user)

    # Seed realistic starter cases if demo chamber is empty
    existing_cases = db.query(CaseMatter).filter(CaseMatter.user_id == user.id).count()
    if existing_cases == 0:
        today_str = date.today().isoformat()
        next_week_str = (date.today() + timedelta(days=7)).isoformat()
        c1 = CaseMatter(
            user_id=user.id,
            case_number="WP(L)/4821/2026",
            case_title="Mehta Infra Developers vs. Municipal Corporation",
            court_name="Bombay High Court",
            practice_area="Writ / Constitutional",
            client_name="Rajesh Mehta",
            client_phone="9820011223",
            opposing_party="Municipal Corporation of Greater Mumbai",
            judge_name="Justice G.S. Kulkarni",
            next_hearing_date=today_str,
            stage="Arguments",
            fee_agreed=75000,
            fee_received=50000,
            notes="Urgent interim stay against demolition notice u/s 351 MMC Act.",
        )
        c2 = CaseMatter(
            user_id=user.id,
            case_number="CC/1924/SS/2026",
            case_title="Apex Precision Tools vs. Orion Logistics Pvt Ltd",
            court_name="Metropolitan Magistrate Court, Ballard Pier",
            practice_area="Cheque Bounce (NI Act 138)",
            client_name="Suresh Kulkarni",
            client_phone="9820044556",
            opposing_party="Orion Logistics Pvt Ltd",
            judge_name="Ld. MM 33rd Court",
            next_hearing_date=next_week_str,
            stage="Evidence / Cross-Exam",
            fee_agreed=35000,
            fee_received=35000,
            notes="Dishonoured cheque of Rs. 4,50,000; statutory 15-day notice served.",
        )
        db.add_all([c1, c2])
        db.commit()
        db.refresh(c1)
        db.add(
            RoznamaEntry(
                case_id=c1.id,
                user_id=user.id,
                hearing_date=today_str,
                coram_bench="Hon'ble Justice G.S. Kulkarni & Bench",
                proceedings="Ad-interim protection granted until next date; Respondent to file Reply Affidavit within 7 days.",
                next_date=next_week_str,
            )
        )
        db.commit()

    token = create_access_token(user.id, user.email)
    return AuthResponse(
        access_token=token,
        user=UserResponse(id=user.id, email=user.email, full_name=user.full_name),
    )


@app.get("/me", response_model=UserResponse)
def get_me(current_user: User = Depends(get_current_user)):
    return UserResponse(
        id=current_user.id,
        email=current_user.email,
        full_name=current_user.full_name,
    )


# ---------------------------------------------------------------------------
# Case Diary & Roznama History Endpoints
# ---------------------------------------------------------------------------
@app.get("/api/cases")
def list_cases(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> Dict[str, Any]:
    rows = (
        db.query(CaseMatter)
        .filter(CaseMatter.user_id == current_user.id)
        .order_by(CaseMatter.next_hearing_date.asc(), CaseMatter.id.desc())
        .all()
    )
    cases = [_serialize_case(r) for r in rows]
    total_agreed = sum(c["fee_agreed"] for c in cases)
    total_received = sum(c["fee_received"] for c in cases)
    return {
        "count": len(cases),
        "total_fee_agreed": total_agreed,
        "total_fee_received": total_received,
        "total_fee_pending": max(0, total_agreed - total_received),
        "cases": cases,
    }


@app.post("/api/cases", status_code=status.HTTP_201_CREATED)
def create_case(
    payload: CaseCreateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> Dict[str, Any]:
    case = CaseMatter(
        user_id=current_user.id,
        case_number=payload.case_number.strip(),
        case_title=payload.case_title.strip(),
        court_name=payload.court_name.strip(),
        practice_area=payload.practice_area.strip(),
        client_name=payload.client_name.strip(),
        client_phone=payload.client_phone.strip(),
        opposing_party=payload.opposing_party.strip(),
        judge_name=payload.judge_name.strip(),
        next_hearing_date=payload.next_hearing_date.strip(),
        stage=payload.stage.strip(),
        fee_agreed=payload.fee_agreed,
        fee_received=payload.fee_received,
        notes=payload.notes.strip(),
    )
    db.add(case)
    db.commit()
    db.refresh(case)
    return _serialize_case(case)


@app.patch("/api/cases/{case_id}")
def update_case(
    case_id: int,
    payload: CaseUpdateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> Dict[str, Any]:
    case = (
        db.query(CaseMatter)
        .filter(CaseMatter.id == case_id, CaseMatter.user_id == current_user.id)
        .first()
    )
    if not case:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Case not found."
        )
    if payload.next_hearing_date is not None:
        case.next_hearing_date = payload.next_hearing_date.strip()
    if payload.judge_name is not None:
        case.judge_name = payload.judge_name.strip()
    if payload.stage is not None:
        case.stage = payload.stage.strip()
    if payload.fee_received is not None:
        case.fee_received = payload.fee_received
    if payload.notes is not None:
        case.notes = payload.notes.strip()

    db.commit()
    db.refresh(case)
    return _serialize_case(case)


@app.delete("/api/cases/{case_id}")
def delete_case(
    case_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> Dict[str, Any]:
    case = (
        db.query(CaseMatter)
        .filter(CaseMatter.id == case_id, CaseMatter.user_id == current_user.id)
        .first()
    )
    if not case:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Case not found."
        )
    db.query(RoznamaEntry).filter(RoznamaEntry.case_id == case_id).delete()
    db.delete(case)
    db.commit()
    return {"deleted": True, "id": case_id}


@app.get("/api/cases/{case_id}/roznama")
def list_roznama(
    case_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> Dict[str, Any]:
    entries = (
        db.query(RoznamaEntry)
        .filter(
            RoznamaEntry.case_id == case_id,
            RoznamaEntry.user_id == current_user.id,
        )
        .order_by(RoznamaEntry.hearing_date.desc(), RoznamaEntry.id.desc())
        .all()
    )
    return {
        "case_id": case_id,
        "entries": [
            {
                "id": e.id,
                "hearing_date": e.hearing_date,
                "coram_bench": e.coram_bench,
                "proceedings": e.proceedings,
                "next_date": e.next_date,
            }
            for e in entries
        ],
    }


@app.post("/api/cases/{case_id}/roznama", status_code=status.HTTP_201_CREATED)
def add_roznama(
    case_id: int,
    payload: RoznamaCreateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> Dict[str, Any]:
    case = (
        db.query(CaseMatter)
        .filter(CaseMatter.id == case_id, CaseMatter.user_id == current_user.id)
        .first()
    )
    if not case:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Case not found."
        )

    entry = RoznamaEntry(
        case_id=case_id,
        user_id=current_user.id,
        hearing_date=payload.hearing_date.strip(),
        coram_bench=payload.coram_bench.strip(),
        proceedings=payload.proceedings.strip(),
        next_date=payload.next_date.strip(),
    )
    db.add(entry)
    if payload.next_date.strip():
        case.next_hearing_date = payload.next_date.strip()
    db.commit()
    db.refresh(entry)
    return {
        "id": entry.id,
        "hearing_date": entry.hearing_date,
        "coram_bench": entry.coram_bench,
        "proceedings": entry.proceedings,
        "next_date": entry.next_date,
    }


# ---------------------------------------------------------------------------
# Universal Legal Document Drafter & Instant Chamber Forms
# ---------------------------------------------------------------------------
@app.post("/api/draft-document")
async def draft_legal_document(
    payload: DraftDocumentRequest,
    current_user: User = Depends(get_current_user),
) -> Dict[str, Any]:
    lang_instruction = (
        f"Draft the ENTIRE legal document in formal courtroom **{payload.language}** "
        "(keeping Indian statutory section numbers like BNS/BNSS/IPC/CPC/NI Act clear)."
        if payload.language.strip().lower() != "english"
        else "Draft in formal Indian courtroom English."
    )
    user_prompt = (
        f"Draft a complete, formal, Indian court-ready {payload.document_type}.\n"
        f"Language Requirement: {lang_instruction}\n\n"
        f"Jurisdiction State / City: {payload.state} ({payload.city})\n"
        f"Court / Forum: {payload.court_name}\n"
        f"Petitioner / Complainant / Plaintiff: {payload.petitioner}\n"
        f"Respondent / Accused / Defendant: {payload.respondent}\n"
        f"Key Facts & Chronology:\n{payload.facts}\n\n"
        f"Specific Relief / Prayer Sought: {payload.relief_sought or 'Appropriate legal relief under applicable Indian law'}\n"
        f"Advocate Signature Block: {payload.advocate_name} (Place: {payload.city})\n\n"
        "Format strictly in formal Indian legal pleading style following the High Court Rules of this State with:\n"
        "1. Proper Court Heading & Cause Title\n"
        "2. Brief Synopsis (if petition/bail/writ/appeal)\n"
        "3. Numbered Paragraphs (Facts, Jurisdiction, Limitation, Grounds with accurate BNS/BNSS/IPC/CrPC/CPC/NI Act/RERA/Arbitration sections)\n"
        "4. Formal PRAYER clause\n"
        "5. Verification & Advocate signature block\n"
        "Output plain clean text suitable for MS Word (.doc) export (no markdown asterisks)."
    )
    messages = [
        {"role": "system", "content": DEFAULT_SYSTEM_PROMPT},
        {"role": "user", "content": user_prompt},
    ]
    draft = await _call_llm(messages=messages, target_model=AI_MODEL, temperature=0.35)
    return {
        "document_type": payload.document_type,
        "court_name": payload.court_name,
        "draft_text": draft,
        "model": AI_MODEL,
    }


@app.post("/api/draft-chamber-form")
def draft_chamber_form(
    payload: ChamberFormRequest,
    current_user: User = Depends(get_current_user),
) -> Dict[str, Any]:
    today = date.today().strftime("%d/%m/%Y")
    ft = payload.form_type.lower()

    if ft == "vakalatnama":
        text = f"""{payload.court_name.upper()}
CASE / MATTER NO.: {payload.case_number}

IN THE MATTER OF:
{payload.petitioner}   ... Petitioner / Plaintiff / Applicant
        VERSUS
{payload.respondent}   ... Respondent / Defendant / Opposite Party

VAKALATNAMA

I/We, {payload.client_name}, residing at {payload.client_address}, the above-named Petitioner / Respondent in the above matter, do hereby appoint and retain:

{payload.advocate_name}
Advocate (Bar Council Enrollment No.: {payload.enrollment_no})

to act, appear, and plead for me/us in the above-mentioned matter, to sign and file plaints, written statements, petitions, affidavits, applications, appeals, revisions, and vakalatnamas, to compromise or withdraw the matter on my/our instructions, to receive monies/documents from Court, and to do all other lawful acts necessary for the proper conduct of the said matter.

I/We hereby agree to ratify and confirm all acts done by the said Advocate(s) in pursuance of this authority.

Dated this {today} at {payload.city}.

ACCEPTED:                                      EXECUTANT / CLIENT:

___________________________                    ___________________________
{payload.advocate_name}                        {payload.client_name}
Enrollment No.: {payload.enrollment_no}        Signature / Thumb Impression
"""
    elif ft == "bsa_63":
        text = f"""{payload.court_name.upper()}
CASE / MATTER NO.: {payload.case_number}

{payload.petitioner}   ... Petitioner / Complainant
        VERSUS
{payload.respondent}   ... Respondent / Accused

CERTIFICATE UNDER SECTION 63(4)(c) OF THE BHARATIYA SAKSHYA ADHINIYAM, 2023
(Corresponding to erstwhile Section 65B(4) of the Indian Evidence Act, 1872)

PART A — TO BE FILLED BY THE PARTY / CUSTODIAN OF ELECTRONIC RECORD

I, {payload.client_name}, residing at {payload.client_address}, do hereby solemnly affirm and state as under:

1. I have produced the electronic record(s) (WhatsApp chats / Emails / Call Records / PDF / Audio-Video / Photographs) annexed herewith as Exhibit ______.
2. The said electronic record was produced by the computer / communication device described below:
   Device Details (Make / Model / Serial / IMEI): {payload.device_details}
3. During the relevant period, the said device was regularly used to create, store, and process electronic information in the ordinary course of activities, and I had lawful control over its use.
4. The device was operating properly at all material times, and no malfunction occurred that could affect the accuracy or integrity of the electronic record.
5. The printout / soft copy produced herewith faithfully reproduces the information fed into / stored on the said device.
6. Hash Value (SHA-256 / MD5, if generated): [Insert Hash Value / Algorithm]

Date: {today}   Place: {payload.city}
                                               ___________________________
                                               Signature of Deponent ({payload.client_name})

PART B — TO BE FILLED BY THE EXPERT (WHERE APPLICABLE UNDER BSA SCHEDULE)

I, [Name of Expert / Examiner of Electronic Evidence], hereby certify that the electronic record produced from the device specified above has been verified and its hash value matches the source record.

Date: {today}   Place: {payload.city}
                                               ___________________________
                                               Signature of Expert
"""
    elif ft == "affidavit":
        text = f"""{payload.court_name.upper()}
CASE / MATTER NO.: {payload.case_number}

{payload.petitioner}   ... Petitioner / Applicant
        VERSUS
{payload.respondent}   ... Respondent

AFFIDAVIT

I, {payload.client_name}, Indian Inhabitant, residing at {payload.client_address}, do hereby solemnly affirm and state on oath as follows:

1. I am the [Petitioner / Applicant / Respondent] in the above-mentioned matter and am fully conversant with the facts and circumstances of the case, and am competent to swear this Affidavit.
2. I say that the statements made in the accompanying [Petition / Application / Written Statement] are true and correct to the best of my knowledge, information, and belief.
3. I say that the annexures / exhibits filed herewith are true copies of their respective originals.

VERIFICATION

I, {payload.client_name}, the Deponent above-named, do hereby solemnly declare and verify that what is stated in paragraphs 1 to 3 above is true to my own knowledge and belief, and nothing material has been concealed therefrom.

Solemnly affirmed at {payload.city} )
this {today}                )                  ___________________________
                                               DEPONENT ({payload.client_name})

Identified by me:
___________________________
{payload.advocate_name} ({payload.enrollment_no})
BEFORE ME (Notary Public / Oath Commissioner)
"""
    elif ft == "memo_appearance":
        text = f"""{payload.court_name.upper()}
CASE / MATTER NO.: {payload.case_number}

{payload.petitioner}   ... Petitioner / Complainant
        VERSUS
{payload.respondent}   ... Respondent / Accused

MEMO OF APPEARANCE

MAY IT PLEASE YOUR HONOUR,

The undersigned Advocate hereby enters appearance on behalf of {payload.client_name} in the above-mentioned matter and undertakes to file a duly executed Vakalatnama on or before the next date of hearing.

Dated this {today} at {payload.city}.

                                               ___________________________
                                               {payload.advocate_name}
                                               Advocate ({payload.enrollment_no})
"""
    else:
        text = f"""{payload.court_name.upper()}
CASE / MATTER NO.: {payload.case_number}

{payload.petitioner}   ... Petitioner
        VERSUS
{payload.respondent}   ... Respondent

SYNOPSIS AND CHRONOLOGICAL LIST OF DATES & EVENTS

DATE          | EVENT / PARTICULARS                                    | PAGE NO.
--------------|--------------------------------------------------------|---------
DD/MM/YYYY    | [Transaction / Agreement / Incident / FIR Date]        | 1 - 5
DD/MM/YYYY    | [Legal Notice / Impugned Order Date]                   | 6 - 10
{today}    | Present Petition / Application filed before Hon'ble Court| 11 - 25

BRIEF SYNOPSIS:
1. This Petition/Application is filed by {payload.petitioner} against {payload.respondent} seeking appropriate relief.
2. [Summarize core legal issue and urgency in 3–4 crisp sentences for the Hon'ble Bench.]

Place: {payload.city}   Date: {today}
                                               ___________________________
                                               {payload.advocate_name} ({payload.enrollment_no})
"""

    return {"form_type": payload.form_type, "draft_text": text}


# ---------------------------------------------------------------------------
# Real PDF / TXT Document Upload & Legal Analyzer (/api/analyze-pdf)
# ---------------------------------------------------------------------------
@app.post("/api/analyze-pdf")
async def analyze_uploaded_document(
    file: UploadFile = File(...),
    task_type: str = Form(default="criminal-bns"),
    current_user: User = Depends(get_current_user),
) -> Dict[str, Any]:
    raw_bytes = await file.read()
    filename = (file.filename or "document").lower()

    extracted_text = ""
    if filename.endswith(".pdf"):
        try:
            reader = PdfReader(io.BytesIO(raw_bytes))
            pages_text = [page.extract_text() or "" for page in reader.pages[:25]]
            extracted_text = "\n".join(pages_text).strip()
        except Exception as exc:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Failed to read PDF: {exc}",
            )
    else:
        extracted_text = raw_bytes.decode("utf-8", errors="ignore").strip()

    if len(extracted_text) < 10:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Could not extract readable text from this file (if it is a scanned image PDF, please OCR or paste the text).",
        )

    truncated = extracted_text[:12000]
    messages = build_structured_analysis_messages(
        input_text=truncated, task_type=task_type
    )
    raw = await _call_llm(
        messages=messages, target_model=AI_MODEL, temperature=0.35, json_mode=True
    )
    parsed = parse_structured_analysis(raw)
    return {
        "filename": file.filename,
        "extracted_chars": len(extracted_text),
        "model": AI_MODEL,
        "provider": AI_PROVIDER,
        **parsed,
    }


# ---------------------------------------------------------------------------
# Verified Bare-Act Reference & Lookup (/api/statutes/all, /api/bns-lookup)
# ---------------------------------------------------------------------------
@app.get("/api/statutes/all")
def list_all_verified_statutes() -> Dict[str, Any]:
    return {"count": len(VERIFIED_STATUTES), "statutes": VERIFIED_STATUTES}


@app.post("/api/bns-lookup")
async def bns_ipc_lookup(
    payload: BnsLookupRequest,
    current_user: User = Depends(get_current_user),
) -> Dict[str, Any]:
    q = payload.query.strip().lower()
    matched = [
        s
        for s in VERIFIED_STATUTES
        if q in s["old_code"].lower()
        or q in s["new_code"].lower()
        or q in s["title"].lower()
        or any(tok in s["old_code"].lower() or tok in s["new_code"].lower() for tok in q.split() if len(tok) >= 2 and any(ch.isdigit() for ch in tok))
    ]
    if matched:
        blocks = []
        for s in matched[:5]:
            blocks.append(
                f"VERIFIED BARE-ACT MAPPING ({s['act']})\n"
                f"--------------------------------------------------\n"
                f"Old Law:        {s['old_code']}\n"
                f"New Law (2023): {s['new_code']}\n"
                f"Title:          {s['title']}\n"
                f"Classification: {s['nature']}\n"
                f"Punishment:     {s['punishment']}\n"
                f"Courtroom Tip:  {s['tip']}\n"
                f"--------------------------------------------------"
            )
        return {
            "query": payload.query,
            "verified": True,
            "result": "\n\n".join(blocks),
            "model": "verified-bare-act-table",
        }

    prompt = (
        f"Indian Criminal Law Statutory Mapping Request: {payload.query}\n\n"
        "IMPORTANT: BNS 2023 has only 358 sections (IPC 420 = BNS 318(4), IPC 498A = BNS 85/86, CrPC 438 = BNSS 482, CrPC 482 = BNSS 528, IEA 65B = BSA 63). "
        "NEVER fabricate a section number if unsure; advise verifying against the India Code Bare Act Gazette.\n"
        "Provide Old Section, New Equivalent Section (2023), Classification/Punishment, and Courtroom Tip."
    )
    messages = [
        {"role": "system", "content": DEFAULT_SYSTEM_PROMPT},
        {"role": "user", "content": prompt},
    ]
    result = await _call_llm(messages=messages, target_model=AI_MODEL, temperature=0.1)
    return {"query": payload.query, "verified": False, "result": result, "model": AI_MODEL}


# ---------------------------------------------------------------------------
# Limitation Act & Bombay Court Fee Calculators
# ---------------------------------------------------------------------------
@app.get("/api/tools/limitation-rules")
def list_limitation_rules() -> Dict[str, Any]:
    return {
        "rules": [
            {"id": k, "label": v["label"], "statute": v["statute"], "display_period": v["display_period"]}
            for k, v in LIMITATION_RULES.items()
        ]
    }


@app.post("/api/tools/limitation")
def api_calculate_limitation(payload: LimitationRequest) -> Dict[str, Any]:
    try:
        return calculate_limitation(payload.rule_id, payload.start_date)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))


@app.get("/api/jurisdictions")
def list_india_jurisdictions() -> Dict[str, Any]:
    return {"count": len(INDIA_JURISDICTIONS), "jurisdictions": INDIA_JURISDICTIONS}


@app.post("/api/court-intel")
async def query_court_intelligence(
    payload: CourtIntelRequest,
    current_user: User = Depends(get_current_user),
) -> Dict[str, Any]:
    j = get_jurisdiction(payload.state_id)
    target_court = payload.court_name.strip() or j["high_court"]
    prompt = (
        f"Indian Legal Chamber Intelligence Query for {target_court} ({j['state']}):\n"
        f"Advocate's Question: {payload.question}\n\n"
        "Provide practical, accurate guidance specific to this Indian High Court / State jurisdiction "
        "(filing procedure, High Court Original/Appellate Rules, limitation, stamp/court fee practice, or courtroom protocol). "
        "NOTE: If asked for live today's judge roster, item number, or real-time case status, remind the advocate to click the official "
        f"Live Display Board / Cause List portal ({j['portals']['cause_list']}) for real-time registry updates."
    )
    messages = [
        {"role": "system", "content": DEFAULT_SYSTEM_PROMPT},
        {"role": "user", "content": prompt},
    ]
    answer = await _call_llm(messages=messages, target_model=AI_MODEL, temperature=0.25)
    return {
        "state": j["state"],
        "court": target_court,
        "answer": answer,
        "portals": j["portals"],
    }


@app.post("/api/tools/court-fee")
def api_estimate_court_fee(payload: CourtFeeRequest) -> Dict[str, Any]:
    return estimate_state_court_fee(
        payload.state_id, payload.suit_type, payload.claim_value
    )


# ---------------------------------------------------------------------------
# AI Task, Structured Analyzer & Legacy Records
# ---------------------------------------------------------------------------
@app.post("/api/ai-task", response_model=AITaskResponse)
async def run_ai_task(
    payload: AITaskRequest,
    current_user: User = Depends(get_current_user),
):
    target_model = payload.model or AI_MODEL
    messages = build_ai_messages(
        prompt=payload.prompt,
        task_type=payload.task_type,
        system_prompt=payload.system_prompt,
    )
    content = await _call_llm(
        messages=messages,
        target_model=target_model,
        temperature=payload.temperature if payload.temperature is not None else 0.5,
    )
    return AITaskResponse(
        model=target_model,
        result=content,
        provider_url=AI_BASE_URL,
        provider=AI_PROVIDER,
    )


@app.post("/api/niche-analyze")
async def run_niche_analyze(
    payload: NicheAnalyzeRequest,
    current_user: User = Depends(get_current_user),
) -> Dict[str, Any]:
    target_model = payload.model or AI_MODEL
    messages = build_structured_analysis_messages(
        input_text=payload.input_text,
        task_type=payload.task_type,
    )
    raw = await _call_llm(
        messages=messages,
        target_model=target_model,
        temperature=0.35,
        json_mode=True,
    )
    parsed = parse_structured_analysis(raw)
    return {"model": target_model, "provider": AI_PROVIDER, **parsed}


# ---------------------------------------------------------------------------
# Client Master Register (/api/clients) & Reusable Chamber Templates (/api/templates)
# ---------------------------------------------------------------------------
DEFAULT_CHAMBER_TEMPLATES = [
    {
        "title": "NI Act Section 138 — Cheque Bounce Demand Notice",
        "category": "NI Act 138",
        "body": (
            "REGISTERED A.D. / SPEED POST / EMAIL / WHATSAPP\n"
            "Date: {{DATE}}\n\n"
            "TO,\n{{OPPOSING_PARTY}}\n\n"
            "SUBJECT: STATUTORY DEMAND NOTICE UNDER SECTION 138 OF THE NEGOTIABLE INSTRUMENTS ACT, 1881\n\n"
            "Sir / Madam,\n\n"
            "Under instructions from and on behalf of my client, {{CLIENT_NAME}}, residing at {{CLIENT_ADDRESS}} (Mobile: {{CLIENT_PHONE}}), I hereby serve upon you this statutory notice as under:\n\n"
            "1. That towards discharge of your legally enforceable debt/liability of Rs. {{AMOUNT}}/-, you issued a cheque in favour of my client.\n"
            "2. That upon presentation, the said cheque was returned dishonoured by the banker.\n"
            "3. You are hereby called upon to make payment of the cheque amount of Rs. {{AMOUNT}}/- within 15 (fifteen) days from the receipt of this notice, failing which my client shall be constrained to initiate criminal prosecution under Section 138 of the Negotiable Instruments Act, 1881 before the competent Court at {{COURT_NAME}} entirely at your risk, cost, and consequences.\n\n"
            "Yours faithfully,\n{{ADVOCATE_NAME}}\nAdvocate for {{CLIENT_NAME}}"
        ),
    },
    {
        "title": "Standard Bail / Adjournment Application (Reusable)",
        "category": "Criminal / Court Application",
        "body": (
            "{{COURT_NAME}}\n"
            "BEFORE HON'BLE {{JUDGE_NAME}}\n"
            "CASE NO.: {{CASE_NUMBER}}\n"
            "NEXT DATE / HEARING DATE: {{HEARING_DATE}}\n\n"
            "{{CLIENT_NAME}}   ... Applicant / Petitioner\n"
            "        VERSUS\n"
            "{{OPPOSING_PARTY}}   ... Respondent / State\n\n"
            "MOST RESPECTFULLY SHOWETH:\n\n"
            "1. That the Applicant {{CLIENT_NAME}}, residing at {{CLIENT_ADDRESS}} (Contact: {{CLIENT_PHONE}}), is a law-abiding citizen and is appearing before this Hon'ble Court.\n"
            "2. That the Applicant undertakes to abide by all terms and conditions imposed by this Hon'ble Court and shall remain present on every date of hearing.\n\n"
            "PRAYER:\n"
            "It is therefore most respectfully prayed that this Hon'ble Court may graciously be pleased to grant the relief sought in the interest of justice.\n\n"
            "Date: {{DATE}}\n"
            "Advocate for Applicant: {{ADVOCATE_NAME}}"
        ),
    },
    {
        "title": "General Legal Recovery / Breach Notice (Reusable)",
        "category": "Civil / Recovery",
        "body": (
            "LEGAL NOTICE\n"
            "Date: {{DATE}}\n\n"
            "TO,\n{{OPPOSING_PARTY}}\n\n"
            "Under instructions from my client {{CLIENT_NAME}}, residing at {{CLIENT_ADDRESS}} (Mobile: {{CLIENT_PHONE}}), I hereby notify you as follows:\n\n"
            "1. That despite repeated requests and reminders, you have failed to settle the outstanding sum of Rs. {{AMOUNT}}/- due to my client.\n"
            "2. You are hereby given 15 days from receipt of this notice to clear the aforesaid dues of Rs. {{AMOUNT}}/- along with applicable interest, failing which my client will file appropriate civil and/or criminal proceedings before {{COURT_NAME}} (Case Ref: {{CASE_NUMBER}}) at your sole risk and cost.\n\n"
            "Yours faithfully,\n{{ADVOCATE_NAME}}"
        ),
    },
]


@app.get("/api/clients")
def list_clients(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> Dict[str, Any]:
    rows = (
        db.query(ClientRecord)
        .filter(ClientRecord.user_id == current_user.id)
        .order_by(ClientRecord.id.desc())
        .all()
    )
    return {
        "count": len(rows),
        "clients": [
            {
                "id": r.id,
                "full_name": r.full_name,
                "father_spouse_name": r.father_spouse_name,
                "age": r.age,
                "phone": r.phone,
                "email": r.email,
                "address": r.address,
                "notes": r.notes,
                "created_at": r.created_at.isoformat() if r.created_at else "",
            }
            for r in rows
        ],
    }


@app.post("/api/clients", status_code=status.HTTP_201_CREATED)
def create_client(
    payload: ClientCreateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> Dict[str, Any]:
    c = ClientRecord(
        user_id=current_user.id,
        full_name=payload.full_name.strip(),
        father_spouse_name=payload.father_spouse_name.strip(),
        age=payload.age.strip(),
        phone=payload.phone.strip(),
        email=payload.email.strip(),
        address=payload.address.strip(),
        notes=payload.notes.strip(),
    )
    db.add(c)
    db.commit()
    db.refresh(c)
    return {
        "id": c.id,
        "full_name": c.full_name,
        "father_spouse_name": c.father_spouse_name,
        "age": c.age,
        "phone": c.phone,
        "email": c.email,
        "address": c.address,
        "notes": c.notes,
        "created_at": c.created_at.isoformat() if c.created_at else "",
    }


@app.delete("/api/clients/{client_id}")
def delete_client(
    client_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> Dict[str, Any]:
    c = (
        db.query(ClientRecord)
        .filter(ClientRecord.id == client_id, ClientRecord.user_id == current_user.id)
        .first()
    )
    if not c:
        raise HTTPException(status_code=404, detail="Client not found.")
    db.delete(c)
    db.commit()
    return {"deleted": True, "id": client_id}


@app.get("/api/templates")
def list_templates(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> Dict[str, Any]:
    rows = (
        db.query(ChamberTemplate)
        .filter(ChamberTemplate.user_id == current_user.id)
        .order_by(ChamberTemplate.id.desc())
        .all()
    )
    if not rows:
        for tpl in DEFAULT_CHAMBER_TEMPLATES:
            db.add(
                ChamberTemplate(
                    user_id=current_user.id,
                    title=tpl["title"],
                    category=tpl["category"],
                    body=tpl["body"],
                )
            )
        db.commit()
        rows = (
            db.query(ChamberTemplate)
            .filter(ChamberTemplate.user_id == current_user.id)
            .order_by(ChamberTemplate.id.desc())
            .all()
        )
    return {
        "count": len(rows),
        "templates": [
            {
                "id": t.id,
                "title": t.title,
                "category": t.category,
                "body": t.body,
            }
            for t in rows
        ],
    }


@app.post("/api/templates", status_code=status.HTTP_201_CREATED)
def create_template(
    payload: TemplateCreateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> Dict[str, Any]:
    t = ChamberTemplate(
        user_id=current_user.id,
        title=payload.title.strip(),
        category=payload.category.strip(),
        body=payload.body.strip(),
    )
    db.add(t)
    db.commit()
    db.refresh(t)
    return {"id": t.id, "title": t.title, "category": t.category, "body": t.body}


@app.delete("/api/templates/{template_id}")
def delete_template(
    template_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> Dict[str, Any]:
    t = (
        db.query(ChamberTemplate)
        .filter(
            ChamberTemplate.id == template_id,
            ChamberTemplate.user_id == current_user.id,
        )
        .first()
    )
    if not t:
        raise HTTPException(status_code=404, detail="Template not found.")
    db.delete(t)
    db.commit()
    return {"deleted": True, "id": template_id}


@app.post("/api/convert/pdf-to-text")
async def convert_pdf_to_text(
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user),
) -> Dict[str, Any]:
    raw_bytes = await file.read()
    try:
        reader = PdfReader(io.BytesIO(raw_bytes))
        pages = [page.extract_text() or "" for page in reader.pages[:50]]
        text = "\n\n--- Page Break ---\n\n".join(pages).strip()
    except Exception as exc:
        raise HTTPException(status_code=400, detail=f"Could not read PDF: {exc}")

    return {
        "filename": file.filename,
        "page_count": len(reader.pages),
        "text": text,
    }


@app.get("/api/records")
def list_records(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> Dict[str, Any]:
    rows = (
        db.query(WorkspaceRecord)
        .filter(WorkspaceRecord.user_id == current_user.id)
        .order_by(WorkspaceRecord.id.desc())
        .all()
    )
    return {
        "entity": WORKSPACE_ENTITY,
        "statuses": WORKSPACE_STATUSES,
        "records": [
            {
                "id": r.id,
                "title": r.title,
                "status": r.status,
                "score": r.score,
                "summary": r.summary,
                "created_at": r.created_at.isoformat() if r.created_at else "",
            }
            for r in rows
        ],
    }


@app.post("/api/records", status_code=status.HTTP_201_CREATED)
def create_record(
    payload: RecordCreateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> Dict[str, Any]:
    record = WorkspaceRecord(
        user_id=current_user.id,
        title=payload.title.strip(),
        status=(payload.status or WORKSPACE_STATUSES[0]).strip(),
        score=payload.score,
        summary=payload.summary.strip(),
    )
    db.add(record)
    db.commit()
    db.refresh(record)
    return {
        "id": record.id,
        "title": record.title,
        "status": record.status,
        "score": record.score,
        "summary": record.summary,
        "created_at": record.created_at.isoformat() if record.created_at else "",
    }


@app.patch("/api/records/{record_id}")
def update_record_status(
    record_id: int,
    payload: RecordUpdateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> Dict[str, Any]:
    record = (
        db.query(WorkspaceRecord)
        .filter(
            WorkspaceRecord.id == record_id,
            WorkspaceRecord.user_id == current_user.id,
        )
        .first()
    )
    if not record:
        raise HTTPException(status_code=404, detail="Record not found.")
    record.status = payload.status.strip()
    db.commit()
    db.refresh(record)
    return {"id": record.id, "status": record.status}


@app.delete("/api/records/{record_id}")
def delete_record(
    record_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> Dict[str, Any]:
    record = (
        db.query(WorkspaceRecord)
        .filter(
            WorkspaceRecord.id == record_id,
            WorkspaceRecord.user_id == current_user.id,
        )
        .first()
    )
    if not record:
        raise HTTPException(status_code=404, detail="Record not found.")
    db.delete(record)
    db.commit()
    return {"deleted": True, "id": record_id}


# ---------------------------------------------------------------------------
# VakilPulse v4.5 — e-Filing 3.0, Cause-List Matcher, Sec 12, Tribunals,
# Caveat Tracker, Munshi Expense Ledger & Judicial Bench Mode
# ---------------------------------------------------------------------------
class Sec12LimitationRequest(BaseModel):
    order_date: str
    limitation_days: int = Field(default=30, ge=1, le=3650)
    cc_applied_date: Optional[str] = None
    cc_ready_date: Optional[str] = None


class CaveatCreateRequest(BaseModel):
    record_type: str = Field(default="Caveat (Sec 148A CPC)", max_length=60)
    party_name: str = Field(..., min_length=2, max_length=200)
    opponent_name: str = Field(default="", max_length=200)
    court_name: str = Field(default="High Court", max_length=200)
    filed_date: str
    notes: str = Field(default="", max_length=500)


class ExpenseCreateRequest(BaseModel):
    case_title: str = Field(..., min_length=2, max_length=220)
    category: str = Field(default="Court Fee / Stamp", max_length=80)
    amount: int = Field(..., ge=1, le=50000000)
    expense_date: str = Field(default="")
    notes: str = Field(default="", max_length=500)


class BenchAssistRequest(BaseModel):
    task: str = Field(default="case_brief_summary")
    court_name: str = Field(default="High Court")
    facts: str = Field(..., min_length=10, max_length=15000)


@app.post("/api/v4/efiling-check")
async def api_v4_efiling_check(
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user),
) -> Dict[str, Any]:
    raw_bytes = await file.read()
    return analyze_efiling_pdf(raw_bytes, filename=file.filename or "filing.pdf")


@app.post("/api/v4/causelist-match")
async def api_v4_causelist_match(
    file: UploadFile = File(...),
    advocate_name: str = Form(default=""),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> Dict[str, Any]:
    raw_bytes = await file.read()
    rows = db.query(CaseMatter).filter(CaseMatter.user_id == current_user.id).all()
    saved = [_serialize_case(r) for r in rows]
    return match_cause_list_pdf(
        raw_bytes,
        saved_cases=saved,
        advocate_name=advocate_name or current_user.full_name,
        filename=file.filename or "causelist.pdf",
    )


@app.post("/api/v4/sec12-limitation")
def api_v4_sec12_limitation(
    payload: Sec12LimitationRequest,
    current_user: User = Depends(get_current_user),
) -> Dict[str, Any]:
    try:
        return calculate_sec12_exclusion(
            order_date=payload.order_date,
            limitation_days=payload.limitation_days,
            cc_applied_date=payload.cc_applied_date or None,
            cc_ready_date=payload.cc_ready_date or None,
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=f"Invalid date format (use YYYY-MM-DD): {exc}")


@app.get("/api/v4/tribunals")
def api_v4_tribunals() -> Dict[str, Any]:
    return {"count": len(ALL_INDIA_TRIBUNALS), "tribunals": ALL_INDIA_TRIBUNALS}


@app.get("/api/v4/caveats")
def api_v4_list_caveats(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> Dict[str, Any]:
    rows = (
        db.query(CaveatRecord)
        .filter(CaveatRecord.user_id == current_user.id)
        .order_by(CaveatRecord.id.desc())
        .all()
    )
    today = date.today()
    items = []
    for r in rows:
        days_left = None
        status_lbl = "TRACKING"
        if r.expiry_date:
            try:
                dl = (date.fromisoformat(r.expiry_date) - today).days
                days_left = dl
                status_lbl = "EXPIRED" if dl < 0 else ("EXPIRING_SOON" if dl <= 15 else "ACTIVE")
            except ValueError:
                pass
        items.append({
            "id": r.id,
            "record_type": r.record_type,
            "party_name": r.party_name,
            "opponent_name": r.opponent_name,
            "court_name": r.court_name,
            "filed_date": r.filed_date,
            "expiry_date": r.expiry_date,
            "days_left": days_left,
            "status": status_lbl,
            "notes": r.notes,
        })
    return {"count": len(items), "caveats": items}


@app.post("/api/v4/caveats", status_code=status.HTTP_201_CREATED)
def api_v4_create_caveat(
    payload: CaveatCreateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> Dict[str, Any]:
    expiry = ""
    if "caveat" in payload.record_type.lower():
        try:
            expiry = (date.fromisoformat(payload.filed_date) + timedelta(days=90)).isoformat()
        except ValueError:
            raise HTTPException(status_code=400, detail="filed_date must be YYYY-MM-DD.")
    rec = CaveatRecord(
        user_id=current_user.id,
        record_type=payload.record_type.strip(),
        party_name=payload.party_name.strip(),
        opponent_name=payload.opponent_name.strip(),
        court_name=payload.court_name.strip(),
        filed_date=payload.filed_date.strip(),
        expiry_date=expiry,
        notes=payload.notes.strip(),
    )
    db.add(rec)
    db.commit()
    db.refresh(rec)
    return {
        "id": rec.id,
        "record_type": rec.record_type,
        "party_name": rec.party_name,
        "expiry_date": rec.expiry_date,
    }


@app.delete("/api/v4/caveats/{caveat_id}")
def api_v4_delete_caveat(
    caveat_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> Dict[str, Any]:
    rec = db.query(CaveatRecord).filter(CaveatRecord.id == caveat_id, CaveatRecord.user_id == current_user.id).first()
    if not rec:
        raise HTTPException(status_code=404, detail="Caveat / CC record not found.")
    db.delete(rec)
    db.commit()
    return {"deleted": True, "id": caveat_id}


@app.get("/api/v4/expenses")
def api_v4_list_expenses(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> Dict[str, Any]:
    rows = (
        db.query(CaseExpense)
        .filter(CaseExpense.user_id == current_user.id)
        .order_by(CaseExpense.id.desc())
        .all()
    )
    items = [
        {
            "id": r.id,
            "case_title": r.case_title,
            "category": r.category,
            "amount": r.amount,
            "expense_date": r.expense_date,
            "notes": r.notes,
        }
        for r in rows
    ]
    return {"count": len(items), "total_amount": sum(x["amount"] for x in items), "expenses": items}


@app.post("/api/v4/expenses", status_code=status.HTTP_201_CREATED)
def api_v4_create_expense(
    payload: ExpenseCreateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> Dict[str, Any]:
    exp = CaseExpense(
        user_id=current_user.id,
        case_title=payload.case_title.strip(),
        category=payload.category.strip(),
        amount=payload.amount,
        expense_date=payload.expense_date.strip() or date.today().isoformat(),
        notes=payload.notes.strip(),
    )
    db.add(exp)
    db.commit()
    db.refresh(exp)
    return {"id": exp.id, "case_title": exp.case_title, "amount": exp.amount}


@app.delete("/api/v4/expenses/{expense_id}")
def api_v4_delete_expense(
    expense_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> Dict[str, Any]:
    exp = db.query(CaseExpense).filter(CaseExpense.id == expense_id, CaseExpense.user_id == current_user.id).first()
    if not exp:
        raise HTTPException(status_code=404, detail="Expense record not found.")
    db.delete(exp)
    db.commit()
    return {"deleted": True, "id": expense_id}


@app.post("/api/v4/bench-assist")
async def api_v4_bench_assist(
    payload: BenchAssistRequest,
    current_user: User = Depends(get_current_user),
) -> Dict[str, Any]:
    messages = build_bench_assist_messages(
        task=payload.task,
        facts=payload.facts,
        court_name=payload.court_name,
    )
    result = await _call_llm(messages=messages, target_model=AI_MODEL, temperature=0.25)
    return {
        "task": payload.task,
        "court_name": payload.court_name,
        "provider": AI_PROVIDER,
        "model": AI_MODEL,
        "result": result,
    }


class ContradictionRequest(BaseModel):
    doc_a_label: str = Field(default="FIR / Plaint", max_length=120)
    doc_a_text: str = Field(..., min_length=15, max_length=12000)
    doc_b_label: str = Field(default="Witness Deposition / Reply", max_length=120)
    doc_b_text: str = Field(..., min_length=15, max_length=12000)


@app.post("/api/v4/efiling-merge")
async def api_v4_efiling_merge(
    files: List[UploadFile] = File(...),
    current_user: User = Depends(get_current_user),
):
    if not files or len(files) < 2:
        raise HTTPException(status_code=400, detail="Upload at least 2 PDF files to merge with bookmarks.")
    loaded: List[tuple[str, bytes]] = []
    for f in files[:15]:
        data = await f.read()
        if data:
            loaded.append((f.filename or "document.pdf", data))
    try:
        merged = merge_efiling_pdfs(loaded)
    except Exception as exc:
        raise HTTPException(status_code=400, detail=f"PDF merge failed: {exc}")
    return Response(
        content=merged,
        media_type="application/pdf",
        headers={"Content-Disposition": 'attachment; filename="VakilPulse-eFiling-Ready-Bundle.pdf"'},
    )


@app.post("/api/v4/contradiction-finder")
async def api_v4_contradiction_finder(
    payload: ContradictionRequest,
    current_user: User = Depends(get_current_user),
) -> Dict[str, Any]:
    messages = build_contradiction_messages(
        doc_a_label=payload.doc_a_label,
        doc_a=payload.doc_a_text,
        doc_b_label=payload.doc_b_label,
        doc_b=payload.doc_b_text,
    )
    result = await _call_llm(messages=messages, target_model=AI_MODEL, temperature=0.25)
    return {
        "provider": AI_PROVIDER,
        "model": AI_MODEL,
        "result": result,
    }


# ---------------------------------------------------------------------------
# DPDP Act 2023 Compliance — Data Portability (Export) & Right to Erasure
# ---------------------------------------------------------------------------
@app.get("/api/privacy/export-data")
def api_privacy_export_data(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> Dict[str, Any]:
    cases = [_serialize_case(c) for c in db.query(CaseMatter).filter(CaseMatter.user_id == current_user.id).all()]
    clients = [
        {"id": cl.id, "full_name": cl.full_name, "phone": cl.phone, "email": cl.email, "address": cl.address}
        for cl in db.query(ClientRecord).filter(ClientRecord.user_id == current_user.id).all()
    ]
    caveats = [
        {"id": cv.id, "record_type": cv.record_type, "party_name": cv.party_name, "filed_date": cv.filed_date, "expiry_date": cv.expiry_date}
        for cv in db.query(CaveatRecord).filter(CaveatRecord.user_id == current_user.id).all()
    ]
    expenses = [
        {"id": ex.id, "case_title": ex.case_title, "category": ex.category, "amount": ex.amount, "expense_date": ex.expense_date}
        for ex in db.query(CaseExpense).filter(CaseExpense.user_id == current_user.id).all()
    ]
    return {
        "exported_at": datetime.now(timezone.utc).isoformat(),
        "compliance_standard": "India DPDP Act 2023 — Data Principal Export",
        "advocate": {"id": current_user.id, "email": current_user.email, "full_name": current_user.full_name},
        "cases": cases,
        "clients": clients,
        "caveats": caveats,
        "expenses": expenses,
    }


@app.delete("/api/privacy/erase-account")
def api_privacy_erase_account(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> Dict[str, Any]:
    if current_user.email == "demo@vakilpulse.in":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="The shared Guest Demo account cannot be erased. Create your own private chamber account to manage personal data.",
        )
    uid = current_user.id
    db.query(RoznamaEntry).filter(RoznamaEntry.user_id == uid).delete()
    db.query(CaseMatter).filter(CaseMatter.user_id == uid).delete()
    db.query(ClientRecord).filter(ClientRecord.user_id == uid).delete()
    db.query(ChamberTemplate).filter(ChamberTemplate.user_id == uid).delete()
    db.query(CaveatRecord).filter(CaveatRecord.user_id == uid).delete()
    db.query(CaseExpense).filter(CaseExpense.user_id == uid).delete()
    db.query(WorkspaceRecord).filter(WorkspaceRecord.user_id == uid).delete()
    db.query(User).filter(User.id == uid).delete()
    db.commit()
    return {"erased": True, "message": "All chamber records and account credentials permanently erased per DPDP Act 2023."}
