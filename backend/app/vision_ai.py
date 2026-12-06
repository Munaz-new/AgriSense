"""Open-world plant & disease vision analyzer powered by Google Gemini Vision API."""
import base64
from dataclasses import dataclass
from io import BytesIO
import json
import logging
import os
from pathlib import Path
from threading import Lock

import httpx
from PIL import Image, ImageOps

DEFAULT_GEMINI_MODEL = 'gemini-2.5-flash'
_ENDPOINT_TEMPLATE = 'https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent'

_RESPONSE_SCHEMA = {
    'type': 'OBJECT',
    'properties': {
        'is_plant': {'type': 'BOOLEAN', 'description': 'True if the photo contains a plant, leaf, stem, flower, or fruit.'},
        'plant_common_name': {'type': 'STRING', 'description': 'Accurate common name of the specific plant species shown, e.g. Black Pepper, Bell Pepper, Tomato, Mango, Rose.'},
        'plant_scientific_name': {'type': 'STRING', 'description': 'Botanical Latin binomial name, e.g. Piper nigrum.'},
        'plant_part': {'type': 'STRING', 'enum': ['leaf', 'fruit', 'stem', 'whole_plant', 'other']},
        'is_healthy': {'type': 'BOOLEAN', 'description': 'True only if no clear disease, pest infestation, or nutrient deficiency is visible.'},
        'condition_name': {'type': 'STRING', 'description': 'Concise name of the disease, pest issue, deficiency, or Healthy.'},
        'causal_agent': {'type': 'STRING', 'description': 'Pathogen, pest, nutrient deficiency, environmental cause, or None if healthy.'},
        'confidence': {'type': 'NUMBER', 'description': 'Estimated diagnostic confidence between 0 and 100.'},
        'summary': {'type': 'STRING', 'description': '2-3 plain-English sentences explaining what plant was identified, what condition is visible, and the visual evidence in the photo.'},
        'symptoms': {
            'type': 'ARRAY',
            'items': {'type': 'STRING'},
            'description': '2 to 4 concise visible symptoms seen directly in the uploaded image.',
        },
        'treatment_steps': {
            'type': 'ARRAY',
            'items': {'type': 'STRING'},
            'description': '3 to 5 clear, actionable, crop-specific organic, cultural, and safe management steps.',
        },
        'prevention_steps': {
            'type': 'ARRAY',
            'items': {'type': 'STRING'},
            'description': '2 to 3 preventive practices to stop recurrence on this plant.',
        },
    },
    'required': [
        'is_plant',
        'plant_common_name',
        'plant_scientific_name',
        'plant_part',
        'is_healthy',
        'condition_name',
        'causal_agent',
        'confidence',
        'summary',
        'symptoms',
        'treatment_steps',
        'prevention_steps',
    ],
}


class VisionAIError(RuntimeError):
    """Raised when the external Vision AI call fails cleanly without leaking credentials."""


@dataclass(frozen=True)
class VisionAnalysisResult:
    is_plant: bool
    plant_common_name: str
    plant_scientific_name: str | None
    plant_part: str
    is_healthy: bool
    condition_name: str
    causal_agent: str | None
    confidence: float
    summary: str
    symptoms: list[str]
    treatment_steps: list[str]
    prevention_steps: list[str]
    model: str


def _prepare_jpeg(image: bytes, max_side: int = 1280) -> bytes:
    with Image.open(BytesIO(image)) as decoded:
        rgb = ImageOps.exif_transpose(decoded).convert('RGB')
        if max(rgb.size) > max_side:
            rgb.thumbnail((max_side, max_side), Image.Resampling.LANCZOS)
        buf = BytesIO()
        rgb.save(buf, format='JPEG', quality=88, optimize=True)
        return buf.getvalue()


class GeminiVisionAnalyzer:
    """Thread-safe Gemini multimodal plant & disease analyzer with file/env API key resolution."""

    def __init__(self, config_path: Path | None = None):
        self._config_path = config_path
        self._lock = Lock()
        self._runtime_key: str = ''
        self._runtime_model: str = DEFAULT_GEMINI_MODEL
        self._load_persisted()

    def _load_persisted(self) -> None:
        if self._config_path and self._config_path.is_file():
            try:
                data = json.loads(self._config_path.read_text(encoding='utf-8'))
                if isinstance(data, dict):
                    self._runtime_key = str(data.get('api_key') or '').strip()
                    model = str(data.get('model') or '').strip()
                    if model:
                        self._runtime_model = model
            except Exception:
                pass

    def _resolve_credentials(self) -> tuple[str, str]:
        with self._lock:
            runtime_key = self._runtime_key
            runtime_model = self._runtime_model
        env_key = (os.getenv('GEMINI_API_KEY') or os.getenv('GOOGLE_API_KEY') or '').strip()
        env_model = (os.getenv('AGRISENSE_GEMINI_MODEL') or '').strip()
        key = runtime_key or env_key
        model = env_model or runtime_model or DEFAULT_GEMINI_MODEL
        return key, model

    def is_configured(self) -> bool:
        key, _ = self._resolve_credentials()
        return bool(key)

    def status(self) -> dict:
        key, model = self._resolve_credentials()
        hint = f'...{key[-4:]}' if len(key) >= 4 else None
        return {
            'configured': bool(key),
            'provider': 'gemini' if key else None,
            'model': model,
            'key_hint': hint,
        }

    def update_config(self, api_key: str, model: str | None = None) -> dict:
        cleaned_key = (api_key or '').strip()
        cleaned_model = (model or '').strip() or DEFAULT_GEMINI_MODEL
        with self._lock:
            self._runtime_key = cleaned_key
            self._runtime_model = cleaned_model
            if self._config_path is not None:
                self._config_path.parent.mkdir(parents=True, exist_ok=True)
                if not cleaned_key:
                    self._config_path.unlink(missing_ok=True)
                else:
                    tmp = self._config_path.with_suffix('.tmp')
                    tmp.write_text(
                        json.dumps({'api_key': cleaned_key, 'model': cleaned_model}, indent=2),
                        encoding='utf-8',
                    )
                    try:
                        os.chmod(tmp, 0o600)
                    except OSError:
                        pass
                    tmp.replace(self._config_path)
        return self.status()

    def analyze(
        self,
        image: bytes,
        crop_hint: str | None = None,
        scan_type: str = 'auto',
    ) -> VisionAnalysisResult:
        key, model = self._resolve_credentials()
        if not key:
            raise VisionAIError('Gemini Vision API key is not configured.')

        jpeg_bytes = _prepare_jpeg(image)
        b64 = base64.b64encode(jpeg_bytes).decode('ascii')
        hint_line = f'User optional crop hint: "{crop_hint}". ' if crop_hint else ''
        mode_line = f'Scan mode: "{scan_type}". ' if scan_type != 'auto' else ''
        prompt = (
            'You are an expert botanist and plant pathologist inspecting a user photo from a farm or home garden. '
            'Carefully identify the ACTUAL plant species shown — never default to tomato or PlantVillage crops unless '
            'the visual morphology truly matches. Distinguish closely confused plants carefully (for example: '
            'Black Pepper Piper nigrum ovate cordate curved-vein leaves vs Capsicum bell/chili pepper vs Tomato lobed '
            'compound leaves vs Strawberry trifoliate serrated leaves vs Mango/Hibiscus/Rose/Rice). '
            f'{hint_line}{mode_line}'
            'Ignore text watermarks if present, inspect the actual leaf/fruit lesions, venation, chlorosis, fungal spots, '
            'mildew, rust, bacterial halos, pest stippling, or rot carefully. Return accurate JSON matching the schema. '
            'If healthy, set is_healthy=true and condition_name="Healthy". Never invent pesticides dosages.'
        )

        payload = {
            'contents': [{
                'parts': [
                    {'inlineData': {'mimeType': 'image/jpeg', 'data': b64}},
                    {'text': prompt},
                ],
            }],
            'generationConfig': {
                'temperature': 0.1,
                'responseMimeType': 'application/json',
                'responseSchema': _RESPONSE_SCHEMA,
            },
        }
        url = _ENDPOINT_TEMPLATE.format(model=model)
        try:
            with httpx.Client(timeout=22.0) as client:
                resp = client.post(url, params={'key': key}, json=payload)
        except Exception as exc:
            logging.getLogger(__name__).warning('Gemini Vision request transport error: %s', type(exc).__name__)
            raise VisionAIError('Vision AI network request failed.') from None

        if resp.status_code != 200:
            logging.getLogger(__name__).warning('Gemini Vision returned HTTP %s', resp.status_code)
            raise VisionAIError(f'Vision AI rejected request (HTTP {resp.status_code}).')

        try:
            body = resp.json()
            text = body['candidates'][0]['content']['parts'][0]['text']
            parsed = json.loads(text)
            conf = max(0.0, min(100.0, float(parsed.get('confidence', 80.0))))
            part = str(parsed.get('plant_part') or 'leaf').strip().lower()
            if part not in {'leaf', 'fruit', 'stem', 'whole_plant', 'other'}:
                part = 'leaf'
            return VisionAnalysisResult(
                is_plant=bool(parsed.get('is_plant', True)),
                plant_common_name=str(parsed.get('plant_common_name') or 'Unknown Plant').strip(),
                plant_scientific_name=str(parsed.get('plant_scientific_name') or '').strip() or None,
                plant_part=part,
                is_healthy=bool(parsed.get('is_healthy', False)),
                condition_name=str(parsed.get('condition_name') or 'Leaf Stress').strip(),
                causal_agent=str(parsed.get('causal_agent') or '').strip() or None,
                confidence=conf,
                summary=str(parsed.get('summary') or '').strip(),
                symptoms=[str(s).strip() for s in (parsed.get('symptoms') or []) if str(s).strip()],
                treatment_steps=[str(s).strip() for s in (parsed.get('treatment_steps') or []) if str(s).strip()],
                prevention_steps=[str(s).strip() for s in (parsed.get('prevention_steps') or []) if str(s).strip()],
                model=model,
            )
        except Exception as exc:
            logging.getLogger(__name__).warning('Gemini Vision parse error: %s', type(exc).__name__)
            raise VisionAIError('Vision AI returned an unreadable response.') from None
