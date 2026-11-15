"""API and database integration tests for Phase 7 disease progression tracking."""
from pathlib import Path
from uuid import uuid4
from fastapi.testclient import TestClient
import pytest

from app.main import create_app
from app.database import connect
from app.prediction import TrainedTomatoPredictor
from app.plant_suitability import PlantContentVerifier
from app.progression import DEFAULT_PROGRESSION_POLICY

FIXTURES = Path(__file__).resolve().parent / "fixtures"
CHECKPOINT = Path(__file__).resolve().parents[2] / "model/checkpoints/tomato_gpu_v2_warmstart_epoch10_run2/best.pt"


@pytest.fixture
def real_progression_app(tmp_path):
    db_path = tmp_path / "test_progression.db"
    uploads_dir = tmp_path / "uploads"
    uploads_dir.mkdir(parents=True, exist_ok=True)
    predictor = TrainedTomatoPredictor(CHECKPOINT)
    verifier = PlantContentVerifier()
    app = create_app(database_path=db_path, upload_dir=uploads_dir,
                     predictor=predictor, plant_verifier=verifier)
    with TestClient(app) as client:
        res = client.post("/plants", json={"name": "Test Tomato", "crop_name": "tomato"})
        assert res.status_code == 201
        plant_id = res.json()["id"]
        yield client, plant_id, db_path


def test_health_reports_health_progression_capability(real_progression_app):
    client, _, _ = real_progression_app
    health = client.get("/health").json()
    assert health["status"] == "ok"
    assert health["capabilities"]["severity_measurement"] is True
    assert health["capabilities"]["health_progression"] is True


def test_progression_requires_tracking_reference(real_progression_app):
    client, plant_id, db_path = real_progression_app
    # Insert two observations without tracking_ref
    with connect(db_path) as db:
        db.execute(
            """INSERT INTO observations 
               (id, plant_id, image_path, image_sha256, created_at, observed_at, disease, severity, 
                severity_source, severity_method, severity_version, severity_scale, is_mock, analysis_status)
               VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 'completed')""",
            (str(uuid4()), plant_id, "/img1.jpg", "sha256-1", "2026-05-01T10:00:00Z", "2026-05-01T10:00:00Z",
             "Tomato___Bacterial_spot", 10.0, "TomatoSeveritySegmenter", "dual_stage_leaf_lesion_ratio",
             "v1-experimental", "percentage_leaf_area")
        )
        db.execute(
            """INSERT INTO observations 
               (id, plant_id, image_path, image_sha256, created_at, observed_at, disease, severity, 
                severity_source, severity_method, severity_version, severity_scale, is_mock, analysis_status)
               VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 'completed')""",
            (str(uuid4()), plant_id, "/img2.jpg", "sha256-2", "2026-05-02T10:00:00Z", "2026-05-02T10:00:00Z",
             "Tomato___Bacterial_spot", 15.0, "TomatoSeveritySegmenter", "dual_stage_leaf_lesion_ratio",
             "v1-experimental", "percentage_leaf_area")
        )

    res = client.get(f"/plants/{plant_id}/progression")
    assert res.status_code == 200
    data = res.json()
    assert data["status"] == "unavailable"
    assert data["reason"] == "tracking_reference_required"


def test_progression_worsening_trend(real_progression_app):
    client, plant_id, db_path = real_progression_app
    leaf_ref = "leaf-north-01"
    obs1_id = str(uuid4())
    obs2_id = str(uuid4())

    with connect(db_path) as db:
        db.execute(
            """INSERT INTO observations 
               (id, plant_id, image_path, image_sha256, created_at, observed_at, tracking_ref, disease, severity, 
                severity_source, severity_method, severity_version, severity_scale, is_mock, analysis_status)
               VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 'completed')""",
            (obs1_id, plant_id, "/img1.jpg", "sha256-1", "2026-05-01T10:00:00Z", "2026-05-01T10:00:00Z",
             leaf_ref, "Tomato___Bacterial_spot", 5.0, "TomatoSeveritySegmenter", "dual_stage_leaf_lesion_ratio",
             "v1-experimental", "percentage_leaf_area")
        )
        db.execute(
            """INSERT INTO observations 
               (id, plant_id, image_path, image_sha256, created_at, observed_at, tracking_ref, disease, severity, 
                severity_source, severity_method, severity_version, severity_scale, is_mock, analysis_status)
               VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 'completed')""",
            (obs2_id, plant_id, "/img2.jpg", "sha256-2", "2026-05-03T10:00:00Z", "2026-05-03T10:00:00Z",
             leaf_ref, "Tomato___Bacterial_spot", 12.5, "TomatoSeveritySegmenter", "dual_stage_leaf_lesion_ratio",
             "v1-experimental", "percentage_leaf_area")
        )

    res = client.get(f"/plants/{plant_id}/progression?tracking_ref={leaf_ref}")
    assert res.status_code == 200
    prog = res.json()
    assert prog["status"] == "worsening"
    assert prog["delta"] == 7.5
    assert prog["abs_change"] == 7.5
    assert prog["previous_severity"] == 5.0
    assert prog["latest_severity"] == 12.5
    assert prog["previous_id"] == obs1_id
    assert prog["latest_id"] == obs2_id
    assert prog["policy_version"] == DEFAULT_PROGRESSION_POLICY.version
    assert len(prog["timeline"]) == 2
    assert "increased by 7.5 percentage points" in prog["message"]


def test_progression_improving_trend(real_progression_app):
    client, plant_id, db_path = real_progression_app
    leaf_ref = "leaf-south-02"
    obs1_id = str(uuid4())
    obs2_id = str(uuid4())

    with connect(db_path) as db:
        db.execute(
            """INSERT INTO observations 
               (id, plant_id, image_path, image_sha256, created_at, observed_at, tracking_ref, disease, severity, 
                severity_source, severity_method, severity_version, severity_scale, is_mock, analysis_status)
               VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 'completed')""",
            (obs1_id, plant_id, "/img1.jpg", "sha256-10", "2026-05-01T10:00:00Z", "2026-05-01T10:00:00Z",
             leaf_ref, "Tomato___Early_blight", 20.0, "TomatoSeveritySegmenter", "dual_stage_leaf_lesion_ratio",
             "v1-experimental", "percentage_leaf_area")
        )
        db.execute(
            """INSERT INTO observations 
               (id, plant_id, image_path, image_sha256, created_at, observed_at, tracking_ref, disease, severity, 
                severity_source, severity_method, severity_version, severity_scale, is_mock, analysis_status)
               VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 'completed')""",
            (obs2_id, plant_id, "/img2.jpg", "sha256-20", "2026-05-05T10:00:00Z", "2026-05-05T10:00:00Z",
             leaf_ref, "Tomato___Early_blight", 11.5, "TomatoSeveritySegmenter", "dual_stage_leaf_lesion_ratio",
             "v1-experimental", "percentage_leaf_area")
        )

    res = client.get(f"/plants/{plant_id}/progression?tracking_ref={leaf_ref}")
    assert res.status_code == 200
    prog = res.json()
    assert prog["status"] == "improving"
    assert prog["delta"] == -8.5
    assert prog["abs_change"] == 8.5
    assert prog["previous_severity"] == 20.0
    assert prog["latest_severity"] == 11.5
    assert "decreased by 8.5 percentage points" in prog["message"]


def test_progression_stable_trend(real_progression_app):
    client, plant_id, db_path = real_progression_app
    leaf_ref = "leaf-stable-01"

    with connect(db_path) as db:
        db.execute(
            """INSERT INTO observations 
               (id, plant_id, image_path, image_sha256, created_at, observed_at, tracking_ref, disease, severity, 
                severity_source, severity_method, severity_version, severity_scale, is_mock, analysis_status)
               VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 'completed')""",
            (str(uuid4()), plant_id, "/img1.jpg", "sha256-s1", "2026-05-01T10:00:00Z", "2026-05-01T10:00:00Z",
             leaf_ref, "Tomato___Early_blight", 10.0, "TomatoSeveritySegmenter", "dual_stage_leaf_lesion_ratio",
             "v1-experimental", "percentage_leaf_area")
        )
        db.execute(
            """INSERT INTO observations 
               (id, plant_id, image_path, image_sha256, created_at, observed_at, tracking_ref, disease, severity, 
                severity_source, severity_method, severity_version, severity_scale, is_mock, analysis_status)
               VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 'completed')""",
            (str(uuid4()), plant_id, "/img2.jpg", "sha256-s2", "2026-05-03T10:00:00Z", "2026-05-03T10:00:00Z",
             leaf_ref, "Tomato___Early_blight", 10.4, "TomatoSeveritySegmenter", "dual_stage_leaf_lesion_ratio",
             "v1-experimental", "percentage_leaf_area")
        )

    res = client.get(f"/plants/{plant_id}/progression?tracking_ref={leaf_ref}")
    assert res.status_code == 200
    prog = res.json()
    assert prog["status"] == "stable"
    assert prog["delta"] == 0.4
    assert prog["abs_change"] == 0.4
    assert "stable" in prog["message"]


def test_progression_rejects_synthetic_records(real_progression_app):
    client, plant_id, db_path = real_progression_app
    leaf_ref = "leaf-mock"

    with connect(db_path) as db:
        db.execute(
            """INSERT INTO observations 
               (id, plant_id, image_path, image_sha256, created_at, observed_at, tracking_ref, disease, severity, 
                severity_source, severity_method, severity_version, severity_scale, is_mock, analysis_status)
               VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, 'completed')""",
            (str(uuid4()), plant_id, "/img1.jpg", "sha256-m1", "2026-05-01T10:00:00Z", "2026-05-01T10:00:00Z",
             leaf_ref, "Tomato___Early_blight", 10.0, "TomatoSeveritySegmenter", "dual_stage_leaf_lesion_ratio",
             "v1-experimental", "percentage_leaf_area")
        )
        db.execute(
            """INSERT INTO observations 
               (id, plant_id, image_path, image_sha256, created_at, observed_at, tracking_ref, disease, severity, 
                severity_source, severity_method, severity_version, severity_scale, is_mock, analysis_status)
               VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, 'completed')""",
            (str(uuid4()), plant_id, "/img2.jpg", "sha256-m2", "2026-05-03T10:00:00Z", "2026-05-03T10:00:00Z",
             leaf_ref, "Tomato___Early_blight", 20.0, "TomatoSeveritySegmenter", "dual_stage_leaf_lesion_ratio",
             "v1-experimental", "percentage_leaf_area")
        )

    res = client.get(f"/plants/{plant_id}/progression?tracking_ref={leaf_ref}")
    assert res.status_code == 200
    prog = res.json()
    assert prog["status"] == "unavailable"
    assert prog["reason"] == "synthetic_observations"

