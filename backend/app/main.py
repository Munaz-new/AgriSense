from contextlib import asynccontextmanager
from datetime import datetime, timezone
import os
import logging
from urllib.parse import urlsplit
from threading import Lock
from pathlib import Path
from typing import Annotated, Literal
from uuid import NAMESPACE_URL, uuid4, uuid5

from fastapi import FastAPI, File, Form, HTTPException, Query, Response, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from starlette.middleware.trustedhost import TrustedHostMiddleware
from pydantic import BaseModel, ConfigDict, Field, computed_field
from starlette.concurrency import run_in_threadpool

from .database import connect, initialize
from .records import (
    ObservationNotFoundError,
    PlantNotFoundError,
    RequestConflict,
    delete_observation,
    save_record,
)
from .progression import progression, DEFAULT_PROGRESSION_POLICY
from .prediction import (
    FruitPredictor,
    MockPredictor,
    MultiCropPredictor,
    Prediction,
    PredictionUnavailableError,
    Predictor,
    TrainedTomatoPredictor,
)
from .image_validation import (MAX_IMAGE_BYTES, PlantImageValidator, TechnicalPlantImageValidator,
                               ValidationResult, image_extension)
from .plant_suitability import PlantContentVerifier, Suitability
from .startup import startup_stage
from .treatment_videos import get_or_create_observation_video, get_or_create_treatment_video
from .lesion_overlay import get_or_create_lesion_overlay
from .diagnosis_schema import DiagnosisDetails, delete_diagnosis, load_diagnosis, save_diagnosis
from .vision_ai import GeminiVisionAnalyzer, VisionAIError
from .request_limits import LocalRequestBoundary
from .diagnostics import RequestDiagnostics, event, stage
from .demo_access import AccessVerifier, DemoAccessBoundary
from .deployment import verify_production_files

ROOT = Path(__file__).resolve().parents[2]


class PlantInput(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)
    name: str = Field(min_length=1, max_length=100)
    crop_name: str | None = Field(default=None, min_length=1, max_length=100)


class Plant(PlantInput):
    id: str
    created_at: str


class PlantCreate(PlantInput):
    request_id: str | None = Field(default=None, min_length=8, max_length=100, pattern=r'^[A-Za-z0-9_-]+$')


class PlantCropUpdate(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)
    crop_name: str | None = Field(default=None, min_length=1, max_length=100)


class Observation(BaseModel):
    id: str
    plant_id: str
    image_path: str
    created_at: str
    disease: str | None = None
    severity: float | None = Field(default=None, ge=0, le=100)
    confidence: float | None = Field(default=None, ge=0, le=100)
    predictor: str | None = None
    is_mock: bool
    analysis_status: Literal['not_requested', 'completed', 'legacy_unknown'] = 'legacy_unknown'
    observed_at: str | None = None
    observed_timezone: str | None = None
    tracking_ref: str | None = None
    notes: str | None = None
    image_sha256: str | None = None
    request_id: str | None = None
    duplicate_of: str | None = None
    checkpoint_id: str | None = None
    severity_source: str | None = None
    severity_method: str | None = None
    severity_version: str | None = None
    severity_scale: str | None = None
    @computed_field
    @property
    def prediction_score(self) -> float | None:
        """Uncalibrated softmax percentage for real analyses; no score for mock records."""
        return self.confidence if not self.is_mock and self.analysis_status == 'completed' else None
    temperature: float | None = None
    humidity: float | None = None
    soil_type: str | None = None
    soil_condition: Literal["Dry", "Normal", "Wet"] | None = None
    diagnosis: DiagnosisDetails | None = None


class QuickScanResult(BaseModel):
    plant: Plant
    observation: Observation
    detected_crop: str
    created_plant: bool


class VisionConfigInput(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)
    api_key: str = Field(default='', max_length=256)
    model: str | None = Field(default=None, max_length=100)


def now() -> str:
    return datetime.now(timezone.utc).isoformat()


async def read_image(upload: UploadFile) -> bytes:
    try:
        return await upload.read(MAX_IMAGE_BYTES + 1)
    finally:
        await upload.close()


def normalize_crop_label(value: str | None) -> str:
    cleaned = (value or '').strip().lower()
    aliases = {
        'bell pepper': 'pepper',
        'pepper,_bell': 'pepper',
        'corn_(maize)': 'corn',
        'maize': 'corn',
        'cherry_(including_sour)': 'cherry',
        'citrus': 'orange',
    }
    return aliases.get(cleaned, cleaned)


def create_app(database_path: Path | None = None, upload_dir: Path | None = None,
               predictor: Predictor | None = None,
               validator: PlantImageValidator | None = None,
               checkpoint_path: Path | None = None,
               plant_verifier: PlantContentVerifier | None = None,
               multicrop_checkpoint_path: Path | None = None,
               multicrop_predictor: MultiCropPredictor | None = None,
               fruit_checkpoint_path: Path | None = None,
               fruit_predictor: FruitPredictor | None = None,
               openworld_classifier=None,
               vision_analyzer: GeminiVisionAnalyzer | None = None) -> FastAPI:
    production = os.getenv('AGRISENSE_ENV', 'development').strip().lower() == 'production'
    if os.getenv('RAILWAY_ENVIRONMENT_ID') and not production:
        raise RuntimeError('Railway must run with AGRISENSE_ENV=production.')
    database_path = database_path or Path(os.getenv("AGRISENSE_DB_PATH", ROOT / "database/agrisense.db"))
    upload_dir = upload_dir or Path(os.getenv("AGRISENSE_UPLOAD_DIR", ROOT / "backend/uploads"))
    configured_hosts = []
    if production:
        configured_hosts = [host.strip() for host in os.getenv('AGRISENSE_ALLOWED_HOSTS', '').split(',') if host.strip()]
        if not configured_hosts or any('*' in host for host in configured_hosts):
            raise RuntimeError('Production requires explicit AGRISENSE_ALLOWED_HOSTS; wildcard hosts are forbidden.')
        for name, path in (('AGRISENSE_DB_PATH', database_path), ('AGRISENSE_UPLOAD_DIR', upload_dir)):
            resolved_path = path.resolve()
            if not path.is_absolute() or resolved_path == ROOT.resolve() or ROOT.resolve() in resolved_path.parents:
                raise RuntimeError(f'Production requires {name} to be an absolute persistent path outside the source tree.')
        configured_origins = [origin.strip() for origin in os.getenv('AGRISENSE_CORS_ORIGINS', '').split(',') if origin.strip()]
        if any(
            origin == '*' or
            (parsed := urlsplit(origin)).scheme != 'https' or not parsed.hostname or
            parsed.path != '' or '*' in origin or parsed.query or parsed.fragment or parsed.username or parsed.password
            for origin in configured_origins
        ):
            raise RuntimeError('Production browser CORS origins must be exact HTTPS origins; native apps need no CORS entry.')
        for name in ('AGRISENSE_CHECKPOINT_PATH', 'AGRISENSE_PLANT_VERIFIER_WEIGHTS'):
            artifact = Path(os.getenv(name, ''))
            if not artifact.is_absolute() or not artifact.is_file():
                raise RuntimeError(f'Production requires an existing absolute {name}; model downloads are disabled.')
        access_verifier = AccessVerifier()
        verify_production_files(database_path, upload_dir)
    configured_checkpoint = checkpoint_path or Path(os.getenv(
        "AGRISENSE_CHECKPOINT_PATH", ROOT / "model/checkpoints/tomato_gpu_v2_warmstart_epoch10_run2/best.pt"))
    if not configured_checkpoint.is_absolute():
        configured_checkpoint = ROOT / configured_checkpoint
    configured_multicrop = multicrop_checkpoint_path or Path(os.getenv(
        "AGRISENSE_MULTICROP_CHECKPOINT_PATH", ROOT / "model/checkpoints/plant_diseases_38.pt"))
    if not configured_multicrop.is_absolute():
        configured_multicrop = ROOT / configured_multicrop
    configured_fruit = fruit_checkpoint_path or Path(os.getenv(
        "AGRISENSE_FRUIT_CHECKPOINT_PATH", ROOT / "model/checkpoints/fruit_freshness_16.pt"))
    if not configured_fruit.is_absolute():
        configured_fruit = ROOT / configured_fruit
    allow_default_multicrop = multicrop_checkpoint_path is not None or (
        predictor is None and checkpoint_path is None and plant_verifier is None
    )
    allow_default_fruit = fruit_checkpoint_path is not None or (
        predictor is None and checkpoint_path is None and plant_verifier is None
    )
    allow_default_openworld = openworld_classifier is None and (
        predictor is None and checkpoint_path is None and multicrop_checkpoint_path is None and plant_verifier is None
    )
    vision_analyzer = vision_analyzer or GeminiVisionAnalyzer(config_path=upload_dir.parent / 'vision_config.json')
    inference_lock = Lock()
    validator = validator or TechnicalPlantImageValidator()
    upload_dir.mkdir(parents=True, exist_ok=True)

    @asynccontextmanager
    async def lifespan(app: FastAPI):
        nonlocal predictor, plant_verifier, multicrop_predictor, fruit_predictor, openworld_classifier
        with startup_stage('database'):
            if not production:
                initialize(database_path)
        if predictor is None:
            try:
                with startup_stage('tomato_checkpoint'):
                    predictor = await run_in_threadpool(TrainedTomatoPredictor, configured_checkpoint)
            except Exception:
                if production:
                    raise RuntimeError('Production tomato model initialization failed.') from None
                logging.getLogger('uvicorn.error').warning('Tomato analysis unavailable; record-only saving remains enabled.')
        if multicrop_predictor is None and allow_default_multicrop and configured_multicrop.is_file():
            try:
                with startup_stage('multicrop_checkpoint'):
                    multicrop_predictor = await run_in_threadpool(MultiCropPredictor, configured_multicrop)
            except Exception:
                logging.getLogger('uvicorn.error').warning('Multi-crop checkpoint failed to load; continuing without multi-crop analysis.')
        if fruit_predictor is None and allow_default_fruit and configured_fruit.is_file():
            try:
                with startup_stage('fruit_checkpoint'):
                    fruit_predictor = await run_in_threadpool(FruitPredictor, configured_fruit)
            except Exception:
                logging.getLogger('uvicorn.error').warning('Fruit checkpoint failed to load; continuing without fruit analysis.')
        if openworld_classifier is None and allow_default_openworld:
            try:
                import sys
                if str(ROOT) not in sys.path:
                    sys.path.insert(0, str(ROOT))
                from model.agrisense_model.openworld import OpenWorldPlantClassifier
                if OpenWorldPlantClassifier._find_cached_weights() is not None:
                    with startup_stage('openworld_bioclip'):
                        openworld_classifier = await run_in_threadpool(OpenWorldPlantClassifier)
            except Exception:
                logging.getLogger('uvicorn.error').warning('BioCLIP open-world botanical classifier unavailable; continuing without it.')
        if plant_verifier is None and (isinstance(predictor, TrainedTomatoPredictor) or multicrop_predictor is not None or fruit_predictor is not None):
            try:
                with startup_stage('plant_suitability'):
                    plant_verifier = await run_in_threadpool(PlantContentVerifier)
            except Exception:
                if production:
                    raise RuntimeError('Production plant screening initialization failed.') from None
                logging.getLogger('uvicorn.error').warning('Plant screening unavailable; tomato analysis remains disabled.')
        if production and (not isinstance(predictor, TrainedTomatoPredictor) or plant_verifier is None):
            raise RuntimeError('Production requires both trained model components.')
        app.state.predictor = predictor
        app.state.multicrop_predictor = multicrop_predictor
        app.state.fruit_predictor = fruit_predictor
        app.state.openworld_classifier = openworld_classifier
        app.state.vision_analyzer = vision_analyzer
        app.state.plant_verifier = plant_verifier
        logging.getLogger('uvicorn.error').info(
            'AgriSense startup state=ready record_only=true tomato_analysis=%s multi_crop_analysis=%s fruit_analysis=%s open_world=%s vision_ai=%s',
            isinstance(predictor, TrainedTomatoPredictor) and plant_verifier is not None,
            multicrop_predictor is not None and plant_verifier is not None,
            fruit_predictor is not None and plant_verifier is not None,
            openworld_classifier is not None,
            vision_analyzer.is_configured(),
        )
        yield

    app = FastAPI(title="AgriSense: Plant Disease Detection and Health Monitoring Using Hybrid CNN-Transformer Architecture", lifespan=lifespan,
                  description="Local plant observation journal. Record-only saving requires no model.",
                  docs_url=None if production else '/docs', redoc_url=None if production else '/redoc',
                  openapi_url=None if production else '/openapi.json')
    origins = [origin.strip() for origin in os.getenv(
        'AGRISENSE_CORS_ORIGINS', '' if production else 'http://localhost:8081,http://127.0.0.1:8081').split(',') if origin.strip()]
    if production:
        app.add_middleware(DemoAccessBoundary, verifier=access_verifier)
    app.add_middleware(LocalRequestBoundary, allowed_origins=origins)
    app.add_middleware(
        CORSMiddleware,
        allow_origins=origins,
        allow_methods=["GET", "POST", "PATCH", "DELETE"], allow_headers=["Content-Type"],
    )
    app.add_middleware(RequestDiagnostics)
    if production:
        app.add_middleware(TrustedHostMiddleware, allowed_hosts=configured_hosts)
    # In production the whole mount is behind signed identity verification.
    # Every invited demonstrator shares this journal; there are no separate tenants.
    app.mount("/uploads", StaticFiles(directory=upload_dir), name="uploads")
    video_dir = upload_dir.parent / "treatment_videos"
    overlay_dir = upload_dir.parent / "overlays"

    @app.get("/treatment-videos/{disease_key}.mp4")
    async def treatment_video(disease_key: str):
        path = await run_in_threadpool(get_or_create_treatment_video, video_dir, disease_key)
        if path is None:
            raise HTTPException(404, detail={"code": "video_not_found", "message": "No treatment video clip is available for this label."})
        return FileResponse(path, media_type="video/mp4")

    @app.get("/observations/{observation_id}/treatment-video.mp4")
    async def observation_treatment_video(observation_id: str):
        with connect(database_path) as db:
            row = db.execute(
                "SELECT id, disease, analysis_status FROM observations WHERE id = ?",
                (observation_id,),
            ).fetchone()
        if row is None or row["analysis_status"] != "completed" or not row["disease"]:
            raise HTTPException(404, detail={"code": "video_not_found", "message": "No treatment video clip is available for this observation."})
        diag = load_diagnosis(upload_dir, row["id"])
        if diag is not None and diag.treatment_steps:
            path = await run_in_threadpool(
                get_or_create_observation_video,
                video_dir,
                row["id"],
                row["disease"],
                diag.summary,
                diag.treatment_steps,
            )
        else:
            path = await run_in_threadpool(get_or_create_treatment_video, video_dir, row["disease"])
        if path is None:
            raise HTTPException(404, detail={"code": "video_not_found", "message": "No treatment video clip is available for this label."})
        return FileResponse(path, media_type="video/mp4")

    @app.get("/observations/{observation_id}/overlay.png")
    async def observation_overlay(observation_id: str):
        with connect(database_path) as db:
            row = db.execute(
                "SELECT id, image_path, disease, severity, analysis_status FROM observations WHERE id = ?",
                (observation_id,),
            ).fetchone()
        if row is None or row["analysis_status"] != "completed" or row["severity"] is None:
            raise HTTPException(404, detail={"code": "overlay_not_found", "message": "No lesion spot highlight is available for this observation."})
        path = await run_in_threadpool(
            get_or_create_lesion_overlay,
            overlay_dir,
            upload_dir,
            row["id"],
            row["image_path"],
            row["disease"],
        )
        if path is None:
            raise HTTPException(404, detail={"code": "overlay_not_found", "message": "Source image for lesion highlight could not be found."})
        return FileResponse(path, media_type="image/png")

    def require_plant(plant_id: str):
        with connect(database_path) as db:
            plant = db.execute("SELECT * FROM plants WHERE id = ?", (plant_id,)).fetchone()
        if plant is None:
            raise HTTPException(404, "Plant not found.")
        return dict(plant)

    def available_crops() -> list[str]:
        crops: set[str] = set()
        if isinstance(predictor, TrainedTomatoPredictor):
            if plant_verifier is not None:
                crops.add('tomato')
        elif predictor is not None:
            crops.add('tomato')
        if multicrop_predictor is not None and plant_verifier is not None:
            crops.update(getattr(multicrop_predictor, 'supported_crops', ()))
        return sorted(crops)

    @app.get("/health")
    def health():
        ready = isinstance(predictor, TrainedTomatoPredictor)
        screening_ready = plant_verifier is not None
        multi_ready = multicrop_predictor is not None and screening_ready
        fruit_ready = fruit_predictor is not None and screening_ready
        vision_status = vision_analyzer.status()
        open_world_ready = (openworld_classifier is not None) or bool(vision_status['configured'])
        crops = available_crops()
        fruits = sorted(getattr(fruit_predictor, 'supported_fruits', ())) if fruit_ready else []
        severity_ready = screening_ready and (
            (ready and getattr(predictor, 'supports_severity', False))
            or (multi_ready and getattr(multicrop_predictor, 'supports_severity', False))
        )
        return {"status": "ok", "prediction_mode": "real tomato model" if ready else ("multi-crop model" if multi_ready else "unavailable"),
                "is_mock": isinstance(predictor, MockPredictor),
                "supported_crops": crops,
                "supported_fruits": fruits,
                "apple_analysis": 'apple' in crops,
                "multi_crop_analysis": multi_ready,
                "fruit_analysis": fruit_ready,
                "open_world_analysis": open_world_ready,
                "vision_ai_configured": bool(vision_status['configured']),
                "vision_provider": vision_status['provider'],
                "vision_model": vision_status['model'],
                "vision_key_hint": vision_status['key_hint'],
                "capabilities": {"record_only": True, "technical_image_validation": True,
                                 "plant_content_screening": screening_ready,
                                 "tomato_analysis": ready and screening_ready,
                                 "severity_measurement": severity_ready, "health_progression": severity_ready},
                "analysis_message": (
                    f"Open-world Vision AI ({vision_status['model']}) + BioCLIP + local leaf & fruit models active for any plant."
                    if vision_status['configured'] else
                    f"Open-world BioCLIP + leaf ({len(crops)} PlantVillage crops) & fruit ({len(fruits)} fruits) screening active. Add a free Gemini API key in Settings for expert any-plant diagnosis."
                    if (open_world_ready and ready and screening_ready and multi_ready and fruit_ready) else
                    f"Leaf analysis ({len(crops)} crops) and fruit screening ({len(fruits)} fruits: {', '.join(f.title() for f in fruits)}) available. Scores and leaf severity are uncalibrated; results remain uncertain."
                    if (ready and screening_ready and multi_ready and fruit_ready) else
                    f"Tomato and multi-crop leaf analysis available ({len(crops)} crops: {', '.join(c.title() for c in crops)}). Scores and tomato severity are uncalibrated; results remain uncertain."
                    if (ready and screening_ready and multi_ready) else
                    "Tomato classification and experimental pixel severity measurement available. Scores and severity are uncalibrated; plant content screening enabled; results remain uncertain."
                    if ready and screening_ready else
                    "Tomato analysis unavailable because the tomato model or plant-content screening is unavailable. You can still save without analysis."
                    if ready else
                    "Tomato analysis unavailable. You can still save without analysis.")}

    @app.post("/vision-config")
    def update_vision_config(body: VisionConfigInput):
        if '\n' in body.api_key or '\r' in body.api_key:
            raise HTTPException(422, detail={"code": "invalid_api_key", "message": "API key must be a single line."})
        return vision_analyzer.update_config(body.api_key, body.model)

    @app.get('/ready')
    def ready():
        model_ready = (isinstance(predictor, TrainedTomatoPredictor) or multicrop_predictor is not None) and plant_verifier is not None
        try:
            with connect(database_path) as db:
                db.execute('SELECT id FROM plants LIMIT 1')
            database_ready = True
        except Exception:
            database_ready = False
        if not database_ready or not model_ready:
            return Response(content='Not ready', status_code=503, media_type='text/plain')
        return {'status': 'ready'}


    @app.post("/plants", response_model=Plant, status_code=201)
    def add_plant(body: PlantCreate, response: Response):
        # Optional client identity makes a lost-response retry safe without changing
        # existing journals or conflating different plants with the same name.
        plant_id = uuid5(NAMESPACE_URL, 'agrisense:plant:' + body.request_id) if body.request_id else uuid4()
        plant = {"id": str(plant_id), "name": body.name, "created_at": now(), "crop_name": body.crop_name}
        with connect(database_path) as db:
            db.execute('BEGIN IMMEDIATE')
            existing = db.execute('SELECT * FROM plants WHERE id = ?', (plant['id'],)).fetchone()
            if existing is not None:
                if existing['name'] != body.name or existing['crop_name'] != body.crop_name:
                    raise HTTPException(409, 'This plant request ID was already used with different details.')
                response.status_code = 200
                return dict(existing)
            db.execute("INSERT INTO plants (id, name, created_at, crop_name) VALUES (:id, :name, :created_at, :crop_name)", plant)
        return plant

    @app.get("/plants", response_model=list[Plant])
    def list_plants():
        with connect(database_path) as db:
            return [dict(row) for row in db.execute("SELECT * FROM plants ORDER BY created_at DESC")]

    @app.get("/plants/{plant_id}", response_model=Plant)
    def get_plant(plant_id: str):
        return require_plant(plant_id)

    @app.patch("/plants/{plant_id}", response_model=Plant)
    def update_plant_crop(plant_id: str, body: PlantCropUpdate):
        # Crop labels are explicit user-supplied metadata; never infer them from a name.
        require_plant(plant_id)
        with connect(database_path) as db:
            db.execute("UPDATE plants SET crop_name = ? WHERE id = ?", (body.crop_name, plant_id))
            return dict(db.execute("SELECT * FROM plants WHERE id = ?", (plant_id,)).fetchone())

    @app.delete("/plants/{plant_id}")
    def delete_plant(plant_id: str):
        # Preserve observation history and uploaded photos. Plants with records
        # require the documented offline backup workflow before deletion.
        with connect(database_path) as db:
            db.execute('BEGIN IMMEDIATE')
            plant = db.execute("SELECT id, name FROM plants WHERE id = ?", (plant_id,)).fetchone()
            if plant is None:
                raise HTTPException(404, detail={"code": "plant_not_found", "message": "Plant not found."})
            count = db.execute("SELECT COUNT(*) FROM observations WHERE plant_id = ?", (plant_id,)).fetchone()[0]
            if count:
                raise HTTPException(409, detail={
                    "code": "plant_has_observations",
                    "message": f"{plant['name']} has {count} saved observation(s). Its history and photos were preserved. Use the private backup and offline deletion workflow to delete a plant with history.",
                })
            db.execute("DELETE FROM plants WHERE id = ?", (plant_id,))
        return {"deleted": True, "plant_id": plant_id, "name": plant['name']}

    @app.get("/plants/{plant_id}/observations", response_model=list[Observation])
    def observations(plant_id: str):
        require_plant(plant_id)
        with connect(database_path) as db:
            rows = [dict(row) for row in db.execute(
                "SELECT * FROM observations WHERE plant_id = ? ORDER BY COALESCE(observed_at, created_at), created_at, id", (plant_id,))]
        for row in rows:
            row['diagnosis'] = load_diagnosis(upload_dir, row['id'])
        return rows

    @app.delete("/plants/{plant_id}/observations/{observation_id}")
    def remove_observation(plant_id: str, observation_id: str):
        try:
            result = delete_observation(database_path, upload_dir, plant_id, observation_id)
            safe_id = ''.join(ch for ch in observation_id if ch.isalnum() or ch in ('-', '_'))
            if safe_id:
                (overlay_dir / f'{safe_id}.png').unlink(missing_ok=True)
                (video_dir / 'observations' / f'{safe_id}.mp4').unlink(missing_ok=True)
            delete_diagnosis(upload_dir, observation_id)
            return result
        except PlantNotFoundError as error:
            raise HTTPException(404, detail={"code": "plant_not_found", "message": str(error)}) from None
        except ObservationNotFoundError as error:
            raise HTTPException(404, detail={"code": "observation_not_found", "message": str(error)}) from None

    @app.get('/plants/{plant_id}/progression')
    def plant_progression(plant_id: str, tracking_ref: Annotated[str | None, Query(max_length=100)] = None):
        ready = isinstance(predictor, TrainedTomatoPredictor)
        multi_ready = multicrop_predictor is not None
        severity_ready = (
            (ready and getattr(predictor, 'supports_severity', False))
            or (multi_ready and getattr(multicrop_predictor, 'supports_severity', False))
        )
        active_policy = DEFAULT_PROGRESSION_POLICY if severity_ready else None
        return progression(
            observations(plant_id),
            tracking_ref.strip() if tracking_ref else None,
            policy=active_policy,
        )

    async def validated_image(upload: UploadFile) -> tuple[bytes, ValidationResult]:
        with stage('upload_read'):
            data = await read_image(upload)
        event('upload_received', bytes=len(data))
        with stage('image_validation'):
            validation = await run_in_threadpool(validator.validate, data)
        if not validation.is_valid:
            event('image_rejected', reason=validation.reason)
            status = 413 if validation.reason == "image_too_large" else (
                415 if validation.reason in {"unsupported_format", "invalid_image"} else 422)
            raise HTTPException(status, detail=validation.model_dump())
        return data, validation

    def check_suitability(data: bytes):
        if plant_verifier is None:
            raise HTTPException(503, detail={"code": "plant_screening_unavailable", "message":
                "Plant suitability screening is unavailable. No analysis or save was performed. Refresh model status and retry."})
        try:
            with stage('plant_screening'):
                suitability = plant_verifier.verify(data)
        except Exception as error:
            logging.getLogger(__name__).error('Plant-content screening failed: %s', type(error).__name__)
            raise HTTPException(503, detail={"code": "plant_screening_unavailable", "message":
                "Plant suitability screening failed. No analysis or save was performed. Refresh model status and retry."}) from error
        event('screening_result', outcome=suitability.outcome.value,
              plant_similarity=suitability.plant_similarity, unrelated_similarity=suitability.unrelated_similarity)
        if suitability.outcome == Suitability.NON_PLANT:
            raise HTTPException(422, detail={"code": "non_plant_image", "message": suitability.message})
        if suitability.outcome != Suitability.PLANT:
            raise HTTPException(422, detail={"code": "plant_content_uncertain", "message": suitability.message})
        return {"outcome": "plant", "message": suitability.message}

    @app.post('/check-plant-suitability')
    async def check_plant_suitability(image: Annotated[UploadFile, File()]):
        data, _ = await validated_image(image)
        def check():
            with inference_lock:
                return check_suitability(data)
        return await run_in_threadpool(check)

    def predict_image(data: bytes, crop: str | None = None) -> tuple[Prediction, str | None]:
        normalized = normalize_crop_label(crop)
        try:
            with inference_lock:
                if normalized and normalized != 'tomato':
                    if multicrop_predictor is None or normalized not in getattr(multicrop_predictor, 'supported_crops', ()):
                        raise HTTPException(422, detail={"code": "unsupported_crop", "message":
                            "Analysis supports tomato plants only. Select a plant known to be tomato, or save without analysis. The image screen does not identify species."})
                    check_suitability(data)
                    with stage('multicrop_inference'):
                        return multicrop_predictor.predict(data, crop=normalized), getattr(multicrop_predictor, 'checkpoint_id', None)
                if predictor is None:
                    raise HTTPException(503, detail={"code": "model_unavailable", "message":
                        "Tomato model is unavailable. No observation was saved. Refresh model status before retrying."})
                if plant_verifier is not None or isinstance(predictor, TrainedTomatoPredictor):
                    check_suitability(data)
                with stage('tomato_inference'):
                    return predictor.predict(data), getattr(predictor, 'checkpoint_id', None)
        except PredictionUnavailableError as error:
            # Do not leak model paths/errors, substitute a mock, or persist a failed scan.
            raise HTTPException(503, detail={"code": "inference_failed", "message":
                "Disease inference failed. No observation was saved. Check backend logs, refresh model status and retry."}) from error

    @app.post("/validate-image", response_model=ValidationResult)
    async def validate_image(image: Annotated[UploadFile, File()]):
        _, validation = await validated_image(image)
        return validation

    @app.post("/predict", response_model=Prediction)
    async def predict(image: Annotated[UploadFile, File()], crop: Annotated[str | None, Form()] = None):
        data, _ = await validated_image(image)
        # Suitability is assessed separately from technical file validation and
        # disease inference. Rejection/abstention never produces or saves a label.
        def run_predict():
            result, _ = predict_image(data, crop=crop)
            return result
        return await run_in_threadpool(run_predict)

    @app.post('/plants/{plant_id}/records', response_model=Observation, status_code=201)
    async def add_record(
        plant_id: str, response: Response,
        image: Annotated[UploadFile, File()],
        request_id: Annotated[str, Form(min_length=8, max_length=100, pattern=r'^[A-Za-z0-9_-]+$')],
        soil_condition: Annotated[Literal['Dry', 'Normal', 'Wet'], Form()],
        # Manually recorded context only; it is not sent to the disease model.
        # Supported temperature range is -50 to 70 °C, suitable for realistic
        # outdoor/greenhouse observations while rejecting likely unit mistakes.
        temperature: Annotated[float | None, Form(ge=-50, le=70, allow_inf_nan=False)] = None,
        humidity: Annotated[float | None, Form(ge=0, le=100, allow_inf_nan=False)] = None,
        soil_type: Annotated[str | None, Form(min_length=1, max_length=100)] = None,
        observed_at: Annotated[datetime | None, Form()] = None,
        observed_timezone: Annotated[str | None, Form(max_length=100)] = None,
        tracking_ref: Annotated[str | None, Form(max_length=100)] = None,
        notes: Annotated[str | None, Form(max_length=2000)] = None,
    ):
        require_plant(plant_id)
        soil_type = soil_type.strip() if soil_type is not None else None
        if soil_type == "":
            raise HTTPException(422, 'Soil type cannot be blank.')
        if observed_at is not None and (observed_at.tzinfo is None or observed_at > datetime.now(timezone.utc)):
            raise HTTPException(422, 'Observation time must include a timezone and must not be in the future.')
        fields = dict(request_id=request_id, observed_timezone=observed_timezone, temperature=temperature, humidity=humidity,
                      soil_type=soil_type, soil_condition=soil_condition,
                      observed_at=observed_at.astimezone(timezone.utc).isoformat() if observed_at else None,
                      tracking_ref=tracking_ref.strip() or None if tracking_ref else None,
                      notes=notes.strip() or None if notes else None)
        data, _ = await validated_image(image)
        try:
            saved, replay = await run_in_threadpool(
                save_record, database_path, upload_dir, plant_id, data,
                image_extension(data), fields, now())
        except RequestConflict as error:
            raise HTTPException(409, str(error)) from error
        if replay:
            response.status_code = 200
        return saved

    @app.post("/plants/{plant_id}/observations", response_model=Observation, status_code=201)
    async def add_observation(
        plant_id: str, response: Response,
        image: Annotated[UploadFile, File()],
        request_id: Annotated[str, Form(min_length=8, max_length=100, pattern=r'^[A-Za-z0-9_-]+$')],
        temperature: Annotated[float | None, Form(ge=-50, le=70, allow_inf_nan=False)] = None,
        humidity: Annotated[float | None, Form(ge=0, le=100, allow_inf_nan=False)] = None,
        soil_type: Annotated[str | None, Form(min_length=1, max_length=100)] = None,
        soil_condition: Annotated[Literal["Dry", "Normal", "Wet"] | None, Form()] = None,
        observed_at: Annotated[datetime | None, Form()] = None,
        observed_timezone: Annotated[str | None, Form(max_length=100)] = None,
        tracking_ref: Annotated[str | None, Form(max_length=100)] = None,
        notes: Annotated[str | None, Form(max_length=2000)] = None,
    ):
        plant = require_plant(plant_id)
        plant_crop = normalize_crop_label(plant['crop_name'])
        supported = available_crops()
        if not plant_crop or (plant_crop != 'tomato' and plant_crop not in supported):
            if plant_crop == 'apple' and multicrop_predictor is None:
                raise HTTPException(422, detail={"code": "unsupported_crop", "message":
                    "Analysis supports tomato plants only right now because the multi-crop checkpoint (model/checkpoints/plant_diseases_38.pt) is not installed yet. Save this Apple leaf without analysis, or add plant_diseases_38.pt to enable Apple disease detection."})
            raise HTTPException(422, detail={"code": "unsupported_crop", "message":
                "Analysis supports tomato plants only. Select a plant known to be tomato, or save without analysis. The image screen does not identify species."})
        soil_type = soil_type.strip() if soil_type is not None else None
        if soil_type == "":
            raise HTTPException(422, "Soil type cannot be blank.")
        if observed_at is not None and (observed_at.tzinfo is None or observed_at > datetime.now(timezone.utc)):
            raise HTTPException(422, 'Observation time must include a timezone and must not be in the future.')
        fields = dict(request_id=request_id, observed_timezone=observed_timezone, temperature=temperature, humidity=humidity,
                      soil_type=soil_type, soil_condition=soil_condition,
                      observed_at=observed_at.astimezone(timezone.utc).isoformat() if observed_at else None,
                      tracking_ref=tracking_ref.strip() or None if tracking_ref else None,
                      notes=notes.strip() or None if notes else None)
        data, _ = await validated_image(image)
        # Only image bytes cross the predictor boundary. Persistence handles replay before inference.
        def analysis():
            result, used_checkpoint_id = predict_image(data, crop=plant_crop)
            return dict(**result.model_dump(exclude={'prediction_score'}),
                        checkpoint_id=used_checkpoint_id)
        try:
            saved, replay = await run_in_threadpool(
                save_record, database_path, upload_dir, plant_id, data,
                image_extension(data), fields, now(), analysis)
        except RequestConflict as error:
            raise HTTPException(409, str(error)) from error
        if replay:
            response.status_code = 200
        event('observation_saved', replay=replay)
        return saved

    @app.post("/quick-scan", response_model=QuickScanResult, status_code=201)
    async def quick_scan(
        response: Response,
        image: Annotated[UploadFile, File()],
        request_id: Annotated[str, Form(min_length=8, max_length=100, pattern=r'^[A-Za-z0-9_-]+$')],
        crop: Annotated[str | None, Form(max_length=100)] = None,
        scan_type: Annotated[Literal['auto', 'leaf', 'fruit'], Form()] = 'auto',
        observed_at: Annotated[datetime | None, Form()] = None,
        observed_timezone: Annotated[str | None, Form(max_length=100)] = None,
        notes: Annotated[str | None, Form(max_length=2000)] = None,
    ):
        if observed_at is not None and (observed_at.tzinfo is None or observed_at > datetime.now(timezone.utc)):
            raise HTTPException(422, 'Observation time must include a timezone and must not be in the future.')
        fields = dict(
            request_id=request_id,
            observed_timezone=observed_timezone,
            temperature=None,
            humidity=None,
            soil_type=None,
            soil_condition=None,
            observed_at=observed_at.astimezone(timezone.utc).isoformat() if observed_at else None,
            tracking_ref=None,
            notes=notes.strip() or None if notes else None,
        )
        data, _ = await validated_image(image)

        requested_crop = normalize_crop_label(crop)
        if requested_crop == 'auto':
            requested_crop = ''

        def _measure_leaf_severity(image_bytes: bytes, disease_hint: str) -> tuple[float | None, str | None, str | None, str | None, str | None]:
            seg = getattr(getattr(multicrop_predictor, 'classifier', None), 'segmenter', None) or getattr(
                getattr(predictor, 'classifier', None), 'segmenter', None
            )
            if seg is None:
                return None, None, None, None, None
            try:
                from io import BytesIO
                from PIL import Image, ImageOps
                with Image.open(BytesIO(image_bytes)) as decoded:
                    pil_img = ImageOps.exif_transpose(decoded).convert('RGB')
                meas = seg.measure(pil_img, disease=disease_hint)
                if meas.is_valid:
                    return (
                        meas.severity,
                        'TomatoSeveritySegmenter',
                        'dual_stage_leaf_lesion_ratio',
                        'v1-experimental',
                        'percentage_leaf_area',
                    )
            except Exception:
                pass
            return None, None, None, None, None

        def run_auto_scan():
            with connect(database_path) as db:
                existing_obs = db.execute(
                    'SELECT * FROM observations WHERE request_id = ? ORDER BY created_at, id LIMIT 1',
                    (request_id,),
                ).fetchone()
                if existing_obs is not None:
                    existing_dict = dict(existing_obs)
                    existing_dict['diagnosis'] = load_diagnosis(upload_dir, existing_dict['id'])
                    existing_plant = dict(db.execute('SELECT * FROM plants WHERE id = ?', (existing_obs['plant_id'],)).fetchone())
                    return existing_plant, existing_dict, normalize_crop_label(existing_plant.get('crop_name')) or 'tomato', False, True

            diagnosis_details: DiagnosisDetails | None = None
            with inference_lock:
                # Re-check inside lock so concurrent slow-network retries never double-run AI inference.
                with connect(database_path) as db:
                    existing_obs = db.execute(
                        'SELECT * FROM observations WHERE request_id = ? ORDER BY created_at, id LIMIT 1',
                        (request_id,),
                    ).fetchone()
                    if existing_obs is not None:
                        existing_dict = dict(existing_obs)
                        existing_dict['diagnosis'] = load_diagnosis(upload_dir, existing_dict['id'])
                        existing_plant = dict(db.execute('SELECT * FROM plants WHERE id = ?', (existing_obs['plant_id'],)).fetchone())
                        return existing_plant, existing_dict, normalize_crop_label(existing_plant.get('crop_name')) or 'tomato', False, True
                supported_fruits = set(getattr(fruit_predictor, 'supported_fruits', ())) if fruit_predictor is not None else set()
                if scan_type == 'fruit' and not vision_analyzer.is_configured() and (
                    fruit_predictor is None or (requested_crop and requested_crop not in supported_fruits)
                ):
                    raise HTTPException(422, detail={"code": "unsupported_crop", "message":
                        "Fruit analysis is unavailable for the selected fruit. Try Leaf mode or select one of the supported fruits."})

                # Allow Vision AI to inspect inconclusive plant framing while still rejecting clearly non-plant photos.
                if plant_verifier is not None or isinstance(predictor, TrainedTomatoPredictor):
                    if requested_crop == '' and vision_analyzer.is_configured() and plant_verifier is not None:
                        suitability = plant_verifier.verify(data)
                        if suitability.outcome == Suitability.NON_PLANT:
                            raise HTTPException(422, detail={"code": "non_plant_image", "message": suitability.message})
                    else:
                        check_suitability(data)

                used_vision = False
                if requested_crop == '' and vision_analyzer.is_configured():
                    try:
                        with stage('vision_ai_inference'):
                            v_res = vision_analyzer.analyze(data, crop_hint=None, scan_type=scan_type)
                        if not v_res.is_plant:
                            raise HTTPException(422, detail={"code": "non_plant_image", "message":
                                "This image appears unrelated to a plant, leaf, or fruit. Choose a clear plant photo before analysis."})
                        detected_crop = normalize_crop_label(v_res.plant_common_name) or v_res.plant_common_name.strip().lower()
                        cond_display = 'Healthy' if v_res.is_healthy else v_res.condition_name
                        disease_label = f"{v_res.plant_common_name} — {cond_display}"
                        sev_val, sev_src, sev_method, sev_ver, sev_scale = (
                            _measure_leaf_severity(data, v_res.condition_name)
                            if v_res.plant_part in {'leaf', 'whole_plant', 'other'} and scan_type != 'fruit'
                            else (None, None, None, None, None)
                        )
                        result = Prediction(
                            disease=disease_label,
                            severity=sev_val,
                            confidence=round(v_res.confidence, 2),
                            predictor=f'gemini-vision:{v_res.model}',
                            is_mock=False,
                            severity_source=sev_src,
                            severity_method=sev_method,
                            severity_version=sev_ver,
                            severity_scale=sev_scale,
                        )
                        diagnosis_details = DiagnosisDetails(
                            plant_common_name=v_res.plant_common_name,
                            plant_scientific_name=v_res.plant_scientific_name,
                            plant_part=v_res.plant_part if v_res.plant_part in {'leaf', 'fruit', 'stem', 'whole_plant', 'other'} else 'leaf',
                            condition_name=cond_display,
                            is_healthy=v_res.is_healthy,
                            causal_agent=v_res.causal_agent,
                            summary=v_res.summary,
                            symptoms=v_res.symptoms,
                            treatment_steps=v_res.treatment_steps,
                            prevention_steps=v_res.prevention_steps,
                            analysis_engine=f'gemini-vision:{v_res.model}',
                        )
                        used_checkpoint_id = f'gemini:{v_res.model}'
                        log_suffix = 'Fruit Log' if v_res.plant_part == 'fruit' else 'Field Log'
                        used_vision = True
                    except VisionAIError as err:
                        logging.getLogger(__name__).warning('Vision AI unavailable (%s); falling back to local BioCLIP/CNN models.', type(err).__name__)

                if not used_vision:
                    detected_part = scan_type
                    if detected_part == 'auto':
                        if fruit_predictor is not None and (not requested_crop or requested_crop in supported_fruits) and hasattr(plant_verifier, 'classify_part'):
                            detected_part = plant_verifier.classify_part(data)
                        else:
                            detected_part = 'leaf'

                    if detected_part == 'fruit' and fruit_predictor is not None and (not requested_crop or requested_crop in supported_fruits):
                        with stage('fruit_inference'):
                            result = fruit_predictor.predict(data, crop=requested_crop or None)
                        used_checkpoint_id = getattr(fruit_predictor, 'checkpoint_id', None)
                        detected_crop = result.disease.split('_', 1)[1] if '_' in result.disease else (requested_crop or 'fruit')
                        log_suffix = 'Fruit Log'
                    elif requested_crop and requested_crop != 'tomato':
                        if multicrop_predictor is None or requested_crop not in getattr(multicrop_predictor, 'supported_crops', ()):
                            raise HTTPException(422, detail={"code": "unsupported_crop", "message":
                                f"Crop '{crop}' is not supported by the installed model checkpoints."})
                        with stage('multicrop_inference'):
                            result = multicrop_predictor.predict(data, crop=requested_crop)
                        used_checkpoint_id = getattr(multicrop_predictor, 'checkpoint_id', None)
                        detected_crop = requested_crop
                        log_suffix = 'Field Log'
                    elif requested_crop == 'tomato' and predictor is not None:
                        with stage('tomato_inference'):
                            result = predictor.predict(data)
                        used_checkpoint_id = getattr(predictor, 'checkpoint_id', None)
                        detected_crop = 'tomato'
                        log_suffix = 'Field Log'
                    elif multicrop_predictor is not None:
                        with stage('multicrop_inference'):
                            mc_result = multicrop_predictor.predict(data, crop=requested_crop or None)
                        used_checkpoint_id = getattr(multicrop_predictor, 'checkpoint_id', None)
                        pv_crop = normalize_crop_label(mc_result.disease.split('___', 1)[0]) if '___' in mc_result.disease else 'tomato'

                        bio_override = False
                        if requested_crop == '' and openworld_classifier is not None:
                            from model.agrisense_model.openworld import (
                                build_offline_diagnosis,
                                lookup_crop_entry,
                                map_multicrop_disease_family,
                            )
                            with stage('openworld_bioclip_inference'):
                                candidates = openworld_classifier.identify_species(data, top_k=5)
                            if candidates:
                                top_sp = candidates[0]
                                pv_match = next((c for c in candidates if normalize_crop_label(c.slug) == pv_crop), None)
                                pv_sim = pv_match.similarity if pv_match else -1.0
                                # Reject PlantVillage crop hallucination if BioCLIP prefers a non-PV plant or strongly disagrees.
                                if (not top_sp.in_plantvillage and (top_sp.similarity - pv_sim) >= 0.02) or (
                                    not top_sp.in_plantvillage and pv_match is None
                                ):
                                    crop_entry = lookup_crop_entry(top_sp.slug)
                                    if crop_entry is not None:
                                        family = map_multicrop_disease_family(mc_result.disease, mc_result.severity)
                                        disease_label, raw_diag = build_offline_diagnosis(
                                            crop_entry,
                                            family,
                                            mc_result.severity,
                                            analysis_engine='bioclip-openworld-fusion-v1',
                                        )
                                        confidence = round(min(94.0, max(52.0, 50.0 + (top_sp.similarity * 130.0))), 1)
                                        result = Prediction(
                                            disease=disease_label,
                                            severity=mc_result.severity,
                                            confidence=confidence,
                                            predictor='bioclip-openworld-fusion-v1',
                                            is_mock=False,
                                            severity_source=mc_result.severity_source,
                                            severity_method=mc_result.severity_method,
                                            severity_version=mc_result.severity_version,
                                            severity_scale=mc_result.severity_scale,
                                        )
                                        diagnosis_details = DiagnosisDetails(**raw_diag)
                                        detected_crop = crop_entry.slug
                                        log_suffix = 'Field Log'
                                        bio_override = True

                        if not bio_override:
                            result = mc_result
                            detected_crop = pv_crop
                            if detected_crop == 'tomato' and isinstance(predictor, TrainedTomatoPredictor):
                                with stage('tomato_inference'):
                                    result = predictor.predict(data)
                                used_checkpoint_id = getattr(predictor, 'checkpoint_id', None)
                            log_suffix = 'Field Log'
                    elif predictor is not None:
                        with stage('tomato_inference'):
                            result = predictor.predict(data)
                        used_checkpoint_id = getattr(predictor, 'checkpoint_id', None)
                        detected_crop = 'tomato'
                        log_suffix = 'Field Log'
                    else:
                        raise HTTPException(503, detail={"code": "model_unavailable", "message":
                            "No plant disease model is available. Refresh model status before retrying."})

            created_plant = False
            with connect(database_path) as db:
                db.execute('BEGIN IMMEDIATE')
                plant_name = f"{detected_crop.title()} {log_suffix}"
                plant_row = db.execute(
                    'SELECT * FROM plants WHERE lower(crop_name) = ? AND name = ? ORDER BY created_at, id LIMIT 1',
                    (detected_crop, plant_name),
                ).fetchone()
                if plant_row is None:
                    created_plant = True
                    plant_id = str(uuid4())
                    created_at = now()
                    db.execute(
                        'INSERT INTO plants (id, name, created_at, crop_name) VALUES (?, ?, ?, ?)',
                        (plant_id, plant_name, created_at, detected_crop),
                    )
                    plant_row = db.execute('SELECT * FROM plants WHERE id = ?', (plant_id,)).fetchone()
                plant_dict = dict(plant_row)

            def analysis():
                return dict(**result.model_dump(exclude={'prediction_score'}), checkpoint_id=used_checkpoint_id)

            saved, replay = save_record(
                database_path, upload_dir, plant_dict['id'], data,
                image_extension(data), fields, now(), analysis,
            )
            if not replay and diagnosis_details is not None:
                save_diagnosis(upload_dir, saved['id'], diagnosis_details)
            saved['diagnosis'] = load_diagnosis(upload_dir, saved['id']) or diagnosis_details
            return plant_dict, saved, detected_crop, created_plant, replay

        try:
            plant_dict, saved, detected_crop, created_plant, replay = await run_in_threadpool(run_auto_scan)
        except PredictionUnavailableError as error:
            raise HTTPException(503, detail={"code": "inference_failed", "message":
                "Disease inference failed. No observation was saved. Check backend logs, refresh model status and retry."}) from error
        except RequestConflict as error:
            raise HTTPException(409, str(error)) from error
        if replay:
            response.status_code = 200
        event('quick_scan_saved', replay=replay, detected_crop=detected_crop, created_plant=created_plant)
        return QuickScanResult(plant=Plant(**plant_dict), observation=Observation(**saved),
                               detected_crop=detected_crop, created_plant=created_plant)

    return app


app = create_app()
