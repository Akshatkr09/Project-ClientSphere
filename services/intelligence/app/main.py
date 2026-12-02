from __future__ import annotations

import csv
import hashlib
import io
import re
from collections import defaultdict
from statistics import mean
from typing import Any

from fastapi import FastAPI, File, HTTPException, UploadFile
from pydantic import BaseModel, Field, field_validator

app = FastAPI(
    title="ClientSphere Intelligence Service",
    version="1.0.0",
    description="Stateless lead processing and sales analytics. PostgreSQL remains the CRM system of record.",
)


class LeadInput(BaseModel):
    firstName: str = Field(min_length=1, max_length=80)
    lastName: str = Field(min_length=1, max_length=80)
    email: str | None = Field(default=None, max_length=254)
    phone: str | None = Field(default=None, max_length=40)
    companyName: str | None = Field(default=None, max_length=160)
    source: str | None = Field(default="IMPORT", max_length=60)

    @field_validator("email")
    @classmethod
    def normalize_email(cls, value: str | None) -> str | None:
        if value is None or not value.strip():
            return None
        normalized = value.strip().lower()
        if not re.fullmatch(r"[^\s@]+@[^\s@]+\.[^\s@]+", normalized):
            raise ValueError("email must be a valid email address")
        return normalized


class PreviewRequest(BaseModel):
    rows: list[dict[str, Any]] = Field(min_length=1, max_length=5000)


class OpportunityInput(BaseModel):
    id: str
    amount: float = Field(ge=0)
    probability: float = Field(ge=0, le=100)
    status: str = "OPEN"


class ForecastRequest(BaseModel):
    opportunities: list[OpportunityInput] = Field(max_length=10000)


class StageObservation(BaseModel):
    stage: str = Field(min_length=1, max_length=80)
    enteredAtDaysAgo: float = Field(ge=0)
    won: bool = False


class VelocityRequest(BaseModel):
    observations: list[StageObservation] = Field(max_length=10000)


def normalize_phone(value: Any) -> str:
    return re.sub(r"\D", "", str(value or ""))


def fingerprint(row: dict[str, Any]) -> str:
    email = str(row.get("email") or "").strip().lower()
    phone = normalize_phone(row.get("phone"))
    name = f"{row.get('firstName', '')} {row.get('lastName', '')}".strip().lower()
    company = str(row.get("companyName") or "").strip().lower()
    key = f"email:{email}" if email else (f"phone:{phone}" if phone else f"name:{name}|company:{company}")
    return hashlib.sha256(key.encode("utf-8")).hexdigest()


def score_lead(row: dict[str, Any]) -> tuple[int, list[str]]:
    score = 0
    reasons: list[str] = []
    if row.get("email"):
        score += 25; reasons.append("Email available (+25)")
    if row.get("phone"):
        score += 15; reasons.append("Phone available (+15)")
    if row.get("companyName"):
        score += 20; reasons.append("Company identified (+20)")
    source = str(row.get("source") or "").strip().lower()
    source_points = {"referral": 25, "website": 15, "linkedin": 15, "event": 12, "import": 5}.get(source, 0)
    if source_points:
        score += source_points; reasons.append(f"Source quality: {source.title()} (+{source_points})")
    if row.get("firstName") and row.get("lastName"):
        score += 15; reasons.append("Full name available (+15)")
    return min(score, 100), reasons


def analyze_rows(rows: list[dict[str, Any]]) -> dict[str, Any]:
    seen: dict[str, int] = {}
    accepted: list[dict[str, Any]] = []
    invalid: list[dict[str, Any]] = []
    duplicates: list[dict[str, Any]] = []
    for index, raw in enumerate(rows, start=1):
        try:
            lead = LeadInput.model_validate(raw).model_dump()
            lead = {k: (v.strip() if isinstance(v, str) else v) for k, v in lead.items()}
            key = fingerprint(lead)
            if key in seen:
                duplicates.append({"row": index, "duplicateOfRow": seen[key], "reason": "Matching normalized email, phone, or name/company", "fingerprint": key})
                continue
            seen[key] = index
            score, reasons = score_lead(lead)
            accepted.append({**lead, "row": index, "fingerprint": key, "score": score, "scoreReasons": reasons})
        except Exception as exc:
            invalid.append({"row": index, "errors": str(exc)[:300]})
    return {"totalRows": len(rows), "validRows": len(accepted), "duplicateRows": len(duplicates), "invalidRows": len(invalid), "accepted": accepted, "duplicates": duplicates, "invalid": invalid}


@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok", "service": "clientsphere-intelligence"}


@app.post("/v1/leads/preview")
def preview_leads(request: PreviewRequest) -> dict[str, Any]:
    return {"data": analyze_rows(request.rows)}


@app.post("/v1/leads/import/preview")
async def preview_csv(file: UploadFile = File(...)) -> dict[str, Any]:
    if not file.filename or not file.filename.lower().endswith(".csv"):
        raise HTTPException(status_code=415, detail="Upload a .csv file")
    content = await file.read(5_000_001)
    if len(content) > 5_000_000:
        raise HTTPException(status_code=413, detail="CSV file exceeds the 5 MB limit")
    try:
        text = content.decode("utf-8-sig")
        reader = csv.DictReader(io.StringIO(text))
        if not reader.fieldnames:
            raise ValueError("CSV header row is required")
        normalized = {name.strip().lower(): name for name in reader.fieldnames if name}
        required = {"firstname", "lastname"}
        if not required.issubset(normalized):
            raise ValueError("CSV must include firstName and lastName columns")
        rows = []
        for row in reader:
            rows.append({
                "firstName": row.get(normalized["firstname"], ""),
                "lastName": row.get(normalized["lastname"], ""),
                "email": row.get(normalized.get("email", ""), "") if "email" in normalized else "",
                "phone": row.get(normalized.get("phone", ""), "") if "phone" in normalized else "",
                "companyName": row.get(normalized.get("companyname", ""), "") if "companyname" in normalized else "",
                "source": row.get(normalized.get("source", ""), "IMPORT") if "source" in normalized else "IMPORT",
            })
            if len(rows) > 5000:
                raise ValueError("CSV contains more than 5,000 data rows")
        return {"data": analyze_rows(rows)}
    except UnicodeDecodeError:
        raise HTTPException(status_code=400, detail="CSV must be UTF-8 encoded")
    except csv.Error:
        raise HTTPException(status_code=400, detail="CSV format is invalid")
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))


@app.post("/v1/analytics/forecast")
def forecast(request: ForecastRequest) -> dict[str, Any]:
    open_items = [item for item in request.opportunities if item.status == "OPEN"]
    total = sum(item.amount for item in open_items)
    weighted = sum(item.amount * item.probability / 100 for item in open_items)
    won = [item for item in request.opportunities if item.status == "WON"]
    return {"data": {"openCount": len(open_items), "openPipeline": round(total, 2), "weightedForecast": round(weighted, 2), "wonValue": round(sum(x.amount for x in won), 2), "method": "sum(amount × stage probability) for OPEN opportunities", "assumptions": ["Probability is supplied by the CRM pipeline stage.", "No time-period or currency conversion adjustment is applied.", "WON opportunities are reported separately and excluded from the open forecast."]}}


@app.post("/v1/analytics/velocity")
def velocity(request: VelocityRequest) -> dict[str, Any]:
    buckets: dict[str, list[float]] = defaultdict(list)
    for item in request.observations:
        buckets[item.stage].append(item.enteredAtDaysAgo)
    result = [{"stage": stage, "sampleSize": len(values), "averageDays": round(mean(values), 2), "medianDays": round(sorted(values)[len(values)//2] if len(values) % 2 else (sorted(values)[len(values)//2-1] + sorted(values)[len(values)//2]) / 2, 2)} for stage, values in sorted(buckets.items())]
    return {"data": {"stages": result, "method": "Descriptive elapsed-time statistics from supplied stage observations; not a causal sales-cycle estimate."}}


@app.post("/v1/analytics/priority")
def priority(request: PreviewRequest) -> dict[str, Any]:
    rows = analyze_rows(request.rows)
    ranked = sorted(rows["accepted"], key=lambda item: (-item["score"], item["row"]))
    return {"data": {"ranked": ranked, "invalid": rows["invalid"], "duplicates": rows["duplicates"], "method": "Deterministic explainable heuristic; scores are not machine-learning predictions."}}
