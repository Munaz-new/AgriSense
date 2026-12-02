"""Image-only trained predictor; mock retained solely for explicit test injection."""
from hashlib import file_digest, sha256
from typing import Protocol
from pydantic import BaseModel, Field, computed_field


class Prediction(BaseModel):
    disease: str
    severity: float | None = Field(default=None, ge=0, le=100)
    confidence: float = Field(ge=0, le=100, description="Legacy field: uncalibrated softmax percentage for real predictions.")
    predictor: str
    is_mock: bool
    severity_source: str | None = None
    severity_method: str | None = None
    severity_version: str | None = None
    severity_scale: str | None = None

    @computed_field
    @property
    def prediction_score(self) -> float | None:
        """Uncalibrated softmax percentage, not a calibrated probability of correctness."""
        return None if self.is_mock else self.confidence


class Predictor(Protocol):
    def predict(self, image: bytes) -> Prediction: ...


class PredictionUnavailableError(RuntimeError):
    """Inference failed; callers must not substitute a result or save an observation."""


class MockPredictor:
    """Synthetic, repeatable demo values. Does NOT diagnose disease or inspect leaves."""
    def predict(self, image: bytes) -> Prediction:
        digest = sha256(image).digest()
        return Prediction(
            disease="Early Blight", severity=10 + digest[0] % 61,
            confidence=85 + digest[1] % 11,
            predictor="development-mock-v1", is_mock=True,
        )


class TrainedTomatoPredictor:
    """Adapter for the evaluated tomato checkpoint; constructed once at application startup.

    Install model dependencies in the backend environment before using this class.
    Missing/untrained checkpoints raise; failures never substitute mock predictions.
    This classifier does not verify plant content and supports TOMATO classes only.
    """
    supports_severity: bool = True

    def __init__(self, checkpoint):
        from pathlib import Path
        checkpoint = Path(checkpoint)
        if not checkpoint.is_file():
            raise FileNotFoundError('No trained tomato checkpoint; tomato analysis is unavailable.')
        # Backend can be launched from backend/ without installing model as a package.
        import sys
        repository = str(Path(__file__).resolve().parents[2])
        if repository not in sys.path:
            sys.path.insert(0, repository)
        from model.agrisense_model.inference import TomatoClassifier
        from model.agrisense_model.config import load_config
        self.classifier = TomatoClassifier(checkpoint, expected_config=load_config())
        # Actual artifact identity, only after guarded loading succeeds. No placeholder ID.
        with checkpoint.open('rb') as source:
            self.checkpoint_id = 'sha256:' + file_digest(source, 'sha256').hexdigest()

    def predict(self, image: bytes) -> Prediction:
        try:
            return Prediction(**self.classifier.predict(image))
        except (ValueError, RuntimeError, OSError) as error:
            raise PredictionUnavailableError('Model inference is unavailable.') from error


class MultiCropPredictor:
    """Adapter for an optional 38-class multi-crop checkpoint (MobileNetV2 or Kaggle CNN_NeuralNet)."""
    supports_severity: bool = True

    def __init__(self, checkpoint):
        from pathlib import Path
        checkpoint = Path(checkpoint)
        if not checkpoint.is_file():
            raise FileNotFoundError('No multi-crop checkpoint found; multi-crop analysis is unavailable.')
        import sys
        repository = str(Path(__file__).resolve().parents[2])
        if repository not in sys.path:
            sys.path.insert(0, repository)
        from model.agrisense_model.multicrop import MultiCropClassifier
        self.classifier = MultiCropClassifier(checkpoint)
        self.supported_crops = tuple(self.classifier.supported_crops)
        with checkpoint.open('rb') as source:
            self.checkpoint_id = 'sha256:' + file_digest(source, 'sha256').hexdigest()

    def predict(self, image: bytes, crop: str | None = None) -> Prediction:
        try:
            return Prediction(**self.classifier.predict(image, crop_filter=crop))
        except (ValueError, RuntimeError, OSError) as error:
            raise PredictionUnavailableError('Multi-crop inference is unavailable.') from error


class FruitPredictor:
    """Adapter for the optional ConvNeXt fruit health/rot checkpoint."""
    supports_severity: bool = False

    def __init__(self, checkpoint):
        from pathlib import Path
        checkpoint = Path(checkpoint)
        if not checkpoint.is_file():
            raise FileNotFoundError('No fruit checkpoint found; fruit analysis is unavailable.')
        import sys
        repository = str(Path(__file__).resolve().parents[2])
        if repository not in sys.path:
            sys.path.insert(0, repository)
        from model.agrisense_model.fruit import FruitClassifier
        self.classifier = FruitClassifier(checkpoint)
        self.supported_fruits = tuple(self.classifier.supported_fruits)
        with checkpoint.open('rb') as source:
            self.checkpoint_id = 'sha256:' + file_digest(source, 'sha256').hexdigest()

    def predict(self, image: bytes, crop: str | None = None) -> Prediction:
        try:
            return Prediction(**self.classifier.predict(image, crop_filter=crop))
        except (ValueError, RuntimeError, OSError) as error:
            raise PredictionUnavailableError('Fruit inference is unavailable.') from error
