"""API and database integration tests for AI disease severity measurement."""
from pathlib import Path
from uuid import uuid4
from fastapi.testclient import TestClient
from PIL import Image
import pytest

from app.main import create_app
from app.database import connect
from app.prediction import TrainedTomatoPredictor
from app.plant_suitability import PlantContentVerifier

FIXTURES = Path(__file__).resolve().parent / "fixtures"
CHECKPOINT = Path(__file__).resolve().parents[2] / "model/checkpoints/tomato_gpu_v2_warmstart_epoch10_run2/best.pt"


@pytest.fixture
def real_app(tmp_path):
    db_path = tmp_path / "test_severity.db"
    uploads_dir = tmp_path / "uploads"
    predictor = TrainedTomatoPredictor(CHECKPOINT)
    verifier = PlantContentVerifier()
    app = create_app(database_path=db_path, upload_dir=uploads_dir,
                     predictor=predictor, plant_verifier=verifier)
    with TestClient(app) as client:
        # Create a tomato plant
        res = client.post("/plants", json={"name": "Test Tomato Plant", "crop_name": "tomato"})
        assert res.status_code == 201
        plant_id = res.json()["id"]
        yield client, plant_id, db_path


def test_health_reports_experimental_severity_capability(real_app):
    client, _, _ = real_app
    health = client.get("/health").json()
    assert health["status"] == "ok"
    assert health["is_mock"] is False
    assert health["capabilities"]["severity_measurement"] is True
    assert "experimental pixel severity measurement" in health["analysis_message"]


def test_predict_endpoint_healthy_leaf_severity(real_app):
    client, _, _ = real_app
    img_bytes = (FIXTURES / "tomato_leaf_healthy.jpg").read_bytes()
    files = {"image": ("healthy.jpg", img_bytes, "image/jpeg")}
    
    res = client.post("/predict", files=files)
    assert res.status_code == 200, res.text
    pred = res.json()
    
    assert pred["is_mock"] is False
    assert "healthy" in pred["disease"].lower()
    assert pred["severity"] == 0.0
    assert pred["severity_source"] == "TomatoSeveritySegmenter"
    assert pred["severity_method"] == "dual_stage_leaf_lesion_ratio"
    assert pred["severity_version"] == "v1-experimental"
    assert pred["severity_scale"] == "percentage_leaf_area"


def test_predict_endpoint_diseased_leaf_severity(real_app):
    client, _, _ = real_app
    img_bytes = (FIXTURES / "tomato_leaf_bacterial_spot.jpg").read_bytes()
    files = {"image": ("bacterial_spot.jpg", img_bytes, "image/jpeg")}
    
    res = client.post("/predict", files=files)
    assert res.status_code == 200, res.text
    pred = res.json()
    
    assert pred["is_mock"] is False
    assert pred["severity"] is not None
    assert 0.0 < pred["severity"] <= 100.0
    assert pred["severity_source"] == "TomatoSeveritySegmenter"
    assert pred["severity_method"] == "dual_stage_leaf_lesion_ratio"
    assert pred["severity_version"] == "v1-experimental"


def test_observation_persistence_with_severity_in_sqlite(real_app):
    client, plant_id, db_path = real_app
    img_bytes = (FIXTURES / "tomato_leaf_bacterial_spot.jpg").read_bytes()
    files = {"image": ("bacterial.jpg", img_bytes, "image/jpeg")}
    data = {
        "request_id": str(uuid4()),
        "temperature": 26.5,
        "humidity": 68.0,
        "soil_condition": "Normal",
    }
    
    # Save observation with real analysis
    res = client.post(f"/plants/{plant_id}/observations", files=files, data=data)
    assert res.status_code == 201, res.text
    obs = res.json()
    
    assert obs["analysis_status"] == "completed"
    assert obs["severity"] is not None
    assert 0.0 < obs["severity"] <= 100.0
    assert obs["severity_source"] == "TomatoSeveritySegmenter"
    assert obs["severity_method"] == "dual_stage_leaf_lesion_ratio"
    assert obs["severity_version"] == "v1-experimental"
    assert obs["severity_scale"] == "percentage_leaf_area"
    
    # Verify persistence directly in SQLite table
    with connect(db_path) as db:
        row = db.execute("SELECT severity, severity_source, severity_method, severity_version, severity_scale FROM observations WHERE id=?",
                         (obs["id"],)).fetchone()
        assert row is not None
        assert row["severity"] == obs["severity"]
        assert row["severity_source"] == "TomatoSeveritySegmenter"
        assert row["severity_method"] == "dual_stage_leaf_lesion_ratio"
        assert row["severity_version"] == "v1-experimental"
        assert row["severity_scale"] == "percentage_leaf_area"


def test_non_plant_rejection_never_saves_severity(real_app):
    client, plant_id, db_path = real_app
    logo_bytes = (FIXTURES / "unrelated_resume_logo.png").read_bytes()
    files = {"image": ("logo.png", logo_bytes, "image/png")}
    data = {
        "request_id": str(uuid4()),
        "soil_condition": "Normal",
    }
    
    res = client.post(f"/plants/{plant_id}/observations", files=files, data=data)
    assert res.status_code == 422
    assert res.json()["detail"]["code"] == "non_plant_image"
    
    # Confirm nothing was saved to database
    with connect(db_path) as db:
        count = db.execute("SELECT COUNT(*) FROM observations").fetchone()[0]
        assert count == 0

