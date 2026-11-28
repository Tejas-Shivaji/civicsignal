import base64
import hmac
import os
import threading
import time
from collections import defaultdict
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Optional

from dotenv import load_dotenv
from fastapi import Depends, FastAPI, File, Form, Header, HTTPException, Query, Request, Response, UploadFile, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from starlette.concurrency import run_in_threadpool

from app.gemini_service import (
    AudioValidationError,
    GeminiUnavailableError,
    ImageValidationError,
    MAX_AUDIO_BYTES,
    MAX_IMAGE_BYTES,
    analyze_civic_issue,
    validate_and_strip_image,
    verify_resolution_with_gemini,
)
from app.schemas import (
    AnalyzeResponse,
    Category,
    CivicAnalysis,
    CreateComplaintRequest,
    DashboardMetrics,
    DashboardSummary,
    DuplicatePreview,
    PipelineTrace,
    ReviewStatus,
    Ticket,
    TicketListResponse,
    TicketStatus,
    UpdateStatusRequest,
)
from app.storage import (
    InvalidStatusTransition,
    SessionAlreadyUsedError,
    SessionExpiredError,
    SessionNotFoundError,
    StorageBackend,
    get_storage,
)

load_dotenv(Path(__file__).resolve().parent.parent / ".env")

RATE_LIMIT_MAX = int(os.getenv("RATE_LIMIT_PER_HOUR", "60"))
RATE_LIMIT_WINDOW_SECONDS = 3600
DAILY_GEMINI_CAP = int(os.getenv("DAILY_GEMINI_CAP", "300"))


class DailyGeminiQuotaLimiter:
    """Thread-safe UTC daily cap across Gemini-backed endpoints on this instance."""

    def __init__(self, max_requests: int = DAILY_GEMINI_CAP) -> None:
        self.max_requests = max_requests
        self._day: Optional[str] = None
        self._count: int = 0
        self._lock = threading.Lock()

    def check_and_record(self) -> None:
        today = datetime.now(timezone.utc).date().isoformat()
        with self._lock:
            if self._day != today:
                self._day = today
                self._count = 0
            if self._count >= self.max_requests:
                raise HTTPException(
                    status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                    detail=(
                        f"Daily Gemini quota limit reached (max {self.max_requests} requests per UTC day). "
                        "Please retry after UTC midnight."
                    ),
                    headers={"Retry-After": "3600"},
                )
            self._count += 1

    def reset(self) -> None:
        with self._lock:
            self._day = None
            self._count = 0


class AnalyzeRateLimiter:
    """In-memory per-IP sliding window rate limiter."""

    def __init__(self, max_requests: int = RATE_LIMIT_MAX, window_seconds: int = RATE_LIMIT_WINDOW_SECONDS) -> None:
        self.max_requests = max_requests
        self.window_seconds = window_seconds
        self._hits: dict[str, list[float]] = defaultdict(list)
        self._lock = threading.Lock()

    def check_and_record(self, client_ip: str) -> None:
        now = time.monotonic()
        cutoff = now - self.window_seconds
        with self._lock:
            recent = [t for t in self._hits[client_ip] if t > cutoff]
            if len(recent) >= self.max_requests:
                self._hits[client_ip] = recent
                raise HTTPException(
                    status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                    detail=f"Rate limit exceeded: max {self.max_requests} /analyze requests per hour per IP.",
                )
            recent.append(now)
            self._hits[client_ip] = recent

    def reset(self) -> None:
        with self._lock:
            self._hits.clear()


rate_limiter = AnalyzeRateLimiter()
daily_quota_limiter = DailyGeminiQuotaLimiter()
_storage_instance: Optional[StorageBackend] = None


def get_storage_dep() -> StorageBackend:
    global _storage_instance
    if _storage_instance is None:
        _storage_instance = get_storage()
    return _storage_instance


def set_storage_for_testing(storage: Optional[StorageBackend]) -> None:
    global _storage_instance
    _storage_instance = storage


app = FastAPI(title="CivicSignal API", version="1.0.0")

_allowed_origins_raw = (
    os.getenv("CORS_ORIGINS")
    or os.getenv("ALLOWED_ORIGINS")
    or "http://localhost:5173"
)
_allowed_origins = [origin.strip() for origin in _allowed_origins_raw.split(",") if origin.strip()]

app.add_middleware(
    CORSMiddleware,
    allow_origins=_allowed_origins,
    allow_credentials=False,
    allow_methods=["GET", "POST", "PATCH", "OPTIONS"],
    allow_headers=["Content-Type", "X-Demo-Token"],
)


def _compute_metrics(tickets: list[dict]) -> DashboardMetrics:
    by_status: dict[str, int] = {s.value: 0 for s in TicketStatus}
    by_category: dict[str, int] = {}
    by_severity: dict[str, int] = {}
    by_department: dict[str, int] = {}
    duplicate_count = 0
    resolved_count = 0

    for t in tickets:
        st = t["status"]
        by_status[st] = by_status.get(st, 0) + 1
        cat = t["category"]
        by_category[cat] = by_category.get(cat, 0) + 1
        sev = t["severity"]
        by_severity[sev] = by_severity.get(sev, 0) + 1
        dept = t["department"]
        by_department[dept] = by_department.get(dept, 0) + 1
        if t.get("duplicate_flag"):
            duplicate_count += 1
        if st == TicketStatus.RESOLVED.value:
            resolved_count += 1

    return DashboardMetrics(
        total=len(tickets),
        by_status=by_status,
        by_category=by_category,
        by_severity=by_severity,
        by_department=by_department,
        duplicate_count=duplicate_count,
        resolved_count=resolved_count,
    )


@app.get("/health")
def health() -> dict[str, Any]:
    fallbacks = [
        m.strip()
        for m in os.getenv("GEMINI_FALLBACK_MODELS", "").split(",")
        if m.strip()
    ]
    decision_model = os.getenv("GEMINI_DECISION_MODEL", "").strip()
    return {
        "status": "ok",
        "storage_backend": os.getenv("STORAGE_BACKEND", "local"),
        "gemini_model": os.getenv("GEMINI_MODEL", ""),
        "gemini_fallback_models": fallbacks,
        "stage1_gate_enabled": bool(decision_model),
        "stage1_gate_model": decision_model or None,
    }


async def _read_upload_limited(upload: UploadFile, max_bytes: int, label: str) -> bytes:
    """Stream-read an UploadFile in 64KB chunks, aborting with 413 if it exceeds max_bytes."""
    chunks: list[bytes] = []
    total = 0
    while True:
        chunk = await upload.read(65536)
        if not chunk:
            break
        total += len(chunk)
        if total > max_bytes:
            raise HTTPException(
                status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
                detail=f"{label} exceeds {max_bytes // (1024 * 1024)}MB upload limit.",
            )
        chunks.append(chunk)
    return b"".join(chunks)


@app.post("/analyze", response_model=AnalyzeResponse)
@app.post("/api/analyze", response_model=AnalyzeResponse, include_in_schema=False)
async def analyze_endpoint(
    request: Request,
    photo: UploadFile = File(...),
    audio: Optional[UploadFile] = File(default=None),
    citizen_text: Optional[str] = Form(default=None),
    category_hint: Optional[str] = Form(default=None),
    lat: Optional[float] = Form(default=None, ge=-90.0, le=90.0),
    lng: Optional[float] = Form(default=None, ge=-180.0, le=180.0),
    readable_address: Optional[str] = Form(default=None),
    location_label: Optional[str] = Form(default=None),
    storage: StorageBackend = Depends(get_storage_dep),
) -> AnalyzeResponse:
    client_ip = request.client.host if request.client else "unknown"
    rate_limiter.check_and_record(client_ip)
    daily_quota_limiter.check_and_record()
    t_req_start = time.perf_counter()

    clean_citizen_text = citizen_text.strip() if citizen_text and citizen_text.strip() else None
    clean_category_hint = category_hint.strip() if category_hint and category_hint.strip() else None
    clean_location_label = (location_label or readable_address or "").strip() or None

    raw_bytes = await _read_upload_limited(photo, MAX_IMAGE_BYTES, "Image")
    raw_audio = await _read_upload_limited(audio, MAX_AUDIO_BYTES, "Audio") if audio is not None else None
    audio_ct = audio.content_type if audio is not None else None
    try:
        analysis, clean_bytes, mime_type, ext = await run_in_threadpool(
            analyze_civic_issue,
            raw_bytes,
            citizen_text=clean_citizen_text,
            category_hint=clean_category_hint,
            audio_bytes=raw_audio,
            audio_content_type=audio_ct,
            image_content_type=photo.content_type,
        )
    except (ImageValidationError, AudioValidationError) as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)) from exc
    except GeminiUnavailableError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=str(exc),
            headers={"Retry-After": "30"},
        ) from exc

    session_id = storage.create_session(
        analysis=analysis.model_dump(mode="json"),
        photo_bytes=clean_bytes,
        mime_type=mime_type,
        ext=ext,
        citizen_text=clean_citizen_text,
    )

    duplicates_preview: list[DuplicatePreview] = []
    spatial_checked = lat is not None and lng is not None and analysis.can_submit
    if spatial_checked:
        dups = storage.find_duplicates(
            analysis.category.value, lat, lng, location_label=clean_location_label
        )
        duplicates_preview = [DuplicatePreview(**d) for d in dups]
    possible_duplicate_of = duplicates_preview[0].ticket_id if duplicates_preview else None

    total_ms = int((time.perf_counter() - t_req_start) * 1000)
    if analysis.pipeline_trace is not None:
        trace = analysis.pipeline_trace.model_copy(
            update={
                "total_latency_ms": total_ms,
                "spatial_dedup_checked": spatial_checked,
                "nearby_duplicates_found": len(duplicates_preview),
            }
        )
    else:
        modalities = ["image"]
        if raw_audio:
            modalities.append("audio")
        if citizen_text and citizen_text.strip():
            modalities.append("text")
        decision_model = os.getenv("GEMINI_DECISION_MODEL", "").strip()
        trace = PipelineTrace(
            total_latency_ms=total_ms,
            exif_stripped=True,
            stage1_gate_model=decision_model or "none",
            stage1_status="EXECUTED" if analysis.decision_gated else ("SKIPPED" if not decision_model else "UNAVAILABLE"),
            stage1_verdict=("CIVIC_PASS" if analysis.is_civic_issue else "NOT_CIVIC")
            if analysis.decision_gated
            else ("SKIPPED" if not decision_model else "FALLBACK_USED"),
            stage1_latency_ms=0,
            stage2_triage_model=analysis.model_used or os.getenv("GEMINI_MODEL", ""),
            stage2_latency_ms=total_ms,
            modalities_used=modalities,
            department_routing_mode="deterministic_python_mapping",
            spatial_dedup_checked=spatial_checked,
            nearby_duplicates_found=len(duplicates_preview),
        )

    return AnalyzeResponse(
        session_id=session_id,
        analysis=analysis,
        duplicates_preview=duplicates_preview,
        nearby_duplicates=duplicates_preview,
        possible_duplicate_of=possible_duplicate_of,
        pipeline_trace=trace,
    )


@app.post("/complaints", response_model=Ticket, status_code=status.HTTP_201_CREATED)
def create_complaint(
    payload: CreateComplaintRequest,
    storage: StorageBackend = Depends(get_storage_dep),
) -> Ticket:
    if not payload.confirmed:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Complaint submission requires confirmed=true.",
        )

    try:
        session = storage.consume_session(payload.session_id)
    except SessionNotFoundError as exc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(exc)) from exc
    except SessionExpiredError as exc:
        raise HTTPException(status_code=status.HTTP_410_GONE, detail=str(exc)) from exc
    except SessionAlreadyUsedError as exc:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail=str(exc)) from exc

    analysis = CivicAnalysis.model_validate(session["analysis"])
    if not analysis.can_submit or analysis.review_status not in (ReviewStatus.OK, ReviewStatus.CONFIRM):
        storage.release_session(payload.session_id)
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=f"Analysis status '{analysis.review_status.value}' cannot be submitted.",
        )

    try:
        dups = storage.find_duplicates(
            analysis.category.value,
            payload.lat,
            payload.lng,
            location_label=payload.readable_address,
        )
        possible_ids = [d["ticket_id"] for d in dups]
        possible_duplicate_of = possible_ids[0] if possible_ids else None
        now_iso = datetime.now(timezone.utc).isoformat()
        photo_bytes = base64.b64decode(session["photo_b64"])

        ticket_data = {
            "category": analysis.category.value,
            "severity": analysis.severity.value,
            "department": analysis.department,
            "summary_en": analysis.summary_en,
            "detected_language": analysis.detected_language.value,
            "review_status": analysis.review_status.value,
            "confidence": analysis.confidence,
            "status": TicketStatus.SUBMITTED.value,
            "ward": "Unassigned",
            "is_sample": False,
            "lat": payload.lat,
            "lng": payload.lng,
            "location_source": payload.location_source,
            "readable_address": payload.readable_address,
            "citizen_text": session.get("citizen_text"),
            "duplicate_flag": len(possible_ids) > 0,
            "possible_duplicate_of": possible_duplicate_of,
            "possible_duplicate_ids": possible_ids,
            "created_at": now_iso,
            "updated_at": now_iso,
            "resolved_at": None,
        }
        created = storage.create_ticket(ticket_data, photo_bytes=photo_bytes, ext=session["ext"])
    except Exception:
        storage.release_session(payload.session_id)
        raise
    return Ticket.model_validate(created)


@app.get("/complaints", response_model=TicketListResponse)
def list_complaints(
    limit: int = Query(default=20, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
    ticket_status: Optional[TicketStatus] = Query(default=None, alias="status"),
    category: Optional[Category] = Query(default=None),
    ward: Optional[str] = Query(default=None),
    is_sample: Optional[bool] = Query(default=None),
    storage: StorageBackend = Depends(get_storage_dep),
) -> TicketListResponse:
    items, total = storage.list_tickets(
        limit=limit,
        offset=offset,
        status=ticket_status.value if ticket_status else None,
        category=category.value if category else None,
        ward=ward,
        is_sample=is_sample,
    )
    return TicketListResponse(
        items=[Ticket.model_validate(item) for item in items],
        total=total,
        limit=limit,
        offset=offset,
    )


@app.get("/complaints/{ticket_id}", response_model=Ticket)
def get_complaint(
    ticket_id: str,
    storage: StorageBackend = Depends(get_storage_dep),
) -> Ticket:
    ticket = storage.get_ticket(ticket_id)
    if ticket is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Ticket not found.")
    return Ticket.model_validate(ticket)


@app.get("/complaints/{ticket_id}/photo")
def get_complaint_photo(
    ticket_id: str,
    storage: StorageBackend = Depends(get_storage_dep),
) -> Response:
    result = storage.get_photo(ticket_id)
    if result is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Photo not found.")
    photo_bytes, mime_type = result
    return Response(content=photo_bytes, media_type=mime_type)


_INSECURE_DEMO_TOKENS = {
    "changeme",
    "changeme-demo-token",
    "demo-token-123456",
    "local-demo-token-123456",
    "replace-with-random-token",
    "your-demo-token-here",
    "0123456789abcdef",
}


def _require_demo_token(x_demo_token: Optional[str]) -> None:
    expected_token = os.getenv("DEMO_TOKEN", "").strip()
    if len(expected_token) < 16 or expected_token.lower() in _INSECURE_DEMO_TOKENS:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Server DEMO_TOKEN must be configured with a non-default token of at least 16 characters.",
        )
    if not x_demo_token or not hmac.compare_digest(x_demo_token, expected_token):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or missing X-Demo-Token.",
        )


@app.get("/complaints/{ticket_id}/after-photo")
def get_complaint_after_photo(
    ticket_id: str,
    storage: StorageBackend = Depends(get_storage_dep),
) -> Response:
    result = storage.get_after_photo(ticket_id)
    if result is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="After photo not found.")
    photo_bytes, mime_type = result
    return Response(content=photo_bytes, media_type=mime_type)


@app.patch("/complaints/{ticket_id}/status", response_model=Ticket)
def update_complaint_status(
    ticket_id: str,
    payload: UpdateStatusRequest,
    x_demo_token: Optional[str] = Header(default=None, alias="X-Demo-Token"),
    storage: StorageBackend = Depends(get_storage_dep),
) -> Ticket:
    _require_demo_token(x_demo_token)

    try:
        updated = storage.update_ticket_status(ticket_id, payload.status.value)
    except InvalidStatusTransition as exc:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail=str(exc)) from exc
    if updated is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Ticket not found.")
    return Ticket.model_validate(updated)


@app.post("/api/reports/{report_id}/verify-resolution", response_model=Ticket)
async def verify_resolution_endpoint(
    report_id: str,
    after_image: UploadFile = File(...),
    x_demo_token: Optional[str] = Header(default=None, alias="X-Demo-Token"),
    storage: StorageBackend = Depends(get_storage_dep),
) -> Ticket:
    _require_demo_token(x_demo_token)

    ticket = storage.get_ticket(report_id)
    if ticket is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Ticket not found.")

    before_photo = storage.get_photo(report_id)
    if before_photo is None:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Original before photo not found for this ticket.",
        )
    before_bytes, before_mime = before_photo

    raw_after = await _read_upload_limited(after_image, MAX_IMAGE_BYTES, "After image")
    try:
        after_bytes, after_mime, after_ext = validate_and_strip_image(
            raw_after, declared_content_type=after_image.content_type
        )
    except ImageValidationError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)) from exc

    daily_quota_limiter.check_and_record()

    try:
        verification, _ = await run_in_threadpool(
            verify_resolution_with_gemini,
            before_bytes=before_bytes,
            before_mime=before_mime,
            after_bytes=after_bytes,
            after_mime=after_mime,
            issue_summary=ticket.get("summary_en", ""),
        )
    except GeminiUnavailableError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=str(exc),
            headers={"Retry-After": "30"},
        ) from exc

    updated = storage.save_resolution_verification(
        ticket_id=report_id,
        after_bytes=after_bytes,
        ext=after_ext,
        verdict=verification.verdict.value,
        confidence=verification.confidence,
        summary=verification.summary,
    )
    if updated is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Ticket not found.")
    return Ticket.model_validate(updated)


@app.get("/dashboard/summary", response_model=DashboardSummary)
def dashboard_summary(
    storage: StorageBackend = Depends(get_storage_dep),
) -> DashboardSummary:
    real_tickets, _ = storage.list_tickets(limit=10000, offset=0, is_sample=False)
    sample_tickets, _ = storage.list_tickets(limit=10000, offset=0, is_sample=True)
    return DashboardSummary(
        real=_compute_metrics(real_tickets),
        sample=_compute_metrics(sample_tickets),
    )


_API_RESERVED_PREFIXES = ("api", "health", "analyze", "complaints", "dashboard", "docs", "redoc", "openapi.json")


def resolve_static_dir() -> Optional[Path]:
    """Resolve the built frontend static directory from STATIC_DIR or standard local paths."""
    env_dir = os.getenv("STATIC_DIR")
    candidates = [
        Path(env_dir) if env_dir else None,
        Path(__file__).resolve().parent.parent / "static",
        Path(__file__).resolve().parent.parent.parent / "frontend" / "dist",
    ]
    for candidate in candidates:
        if candidate and candidate.is_dir() and (candidate / "index.html").is_file():
            return candidate.resolve()
    return None


def mount_spa(target_app: FastAPI, static_dir: Path) -> None:
    """Mount built frontend assets and register SPA fallback without shadowing API/doc routes."""
    resolved_root = static_dir.resolve()
    assets_dir = resolved_root / "assets"
    if assets_dir.is_dir():
        target_app.mount("/assets", StaticFiles(directory=str(assets_dir)), name="spa-assets")

    @target_app.get("/{full_path:path}", include_in_schema=False)
    def serve_spa(full_path: str) -> FileResponse:
        clean_path = full_path.lstrip("/")
        first_segment = clean_path.split("/", 1)[0]
        if first_segment in _API_RESERVED_PREFIXES:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Not found.")

        if clean_path:
            candidate = (resolved_root / clean_path).resolve()
            if candidate.is_relative_to(resolved_root) and candidate.is_file():
                return FileResponse(candidate)

        return FileResponse(resolved_root / "index.html")


_static_dir = resolve_static_dir()
if _static_dir is not None:
    mount_spa(app, _static_dir)
