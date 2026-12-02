"""Structured botanical and disease diagnosis metadata with sidecar storage."""
import json
from pathlib import Path
from typing import Literal
from pydantic import BaseModel, Field


class DiagnosisDetails(BaseModel):
    plant_common_name: str
    plant_scientific_name: str | None = None
    plant_part: Literal['leaf', 'fruit', 'stem', 'whole_plant', 'other'] = 'leaf'
    condition_name: str
    is_healthy: bool = False
    causal_agent: str | None = None
    summary: str
    symptoms: list[str] = Field(default_factory=list)
    treatment_steps: list[str] = Field(default_factory=list)
    prevention_steps: list[str] = Field(default_factory=list)
    analysis_engine: str


def _safe_diagnosis_path(upload_dir: Path, observation_id: str) -> Path | None:
    safe_id = ''.join(ch for ch in (observation_id or '') if ch.isalnum() or ch in ('-', '_'))
    if not safe_id:
        return None
    diag_dir = (upload_dir / 'diagnoses').resolve()
    target = (diag_dir / f'{safe_id}.json').resolve()
    if target.parent != diag_dir:
        return None
    return target


def save_diagnosis(upload_dir: Path, observation_id: str, details: DiagnosisDetails | dict | None) -> None:
    if details is None:
        return
    target = _safe_diagnosis_path(upload_dir, observation_id)
    if target is None:
        return
    payload = details.model_dump() if isinstance(details, DiagnosisDetails) else DiagnosisDetails(**details).model_dump()
    target.parent.mkdir(parents=True, exist_ok=True)
    tmp = target.with_suffix('.tmp')
    tmp.write_text(json.dumps(payload, ensure_ascii=False, indent=2), encoding='utf-8')
    tmp.replace(target)


def load_diagnosis(upload_dir: Path, observation_id: str) -> DiagnosisDetails | None:
    target = _safe_diagnosis_path(upload_dir, observation_id)
    if target is None or not target.is_file():
        return None
    try:
        data = json.loads(target.read_text(encoding='utf-8'))
        return DiagnosisDetails(**data)
    except Exception:
        return None


def delete_diagnosis(upload_dir: Path, observation_id: str) -> None:
    target = _safe_diagnosis_path(upload_dir, observation_id)
    if target is not None:
        target.unlink(missing_ok=True)
